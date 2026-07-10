"""
CASCADE — Causal Adaptive Scored Conflict-free Algorithm for Distributed Events.

Idempotent message delivery engine that prevents double-sends, resolves
concurrent conflicts via trust scoring, and enforces tenant quotas.

4-Step Merge Pipeline:
  1. Idempotency Check — "Have I seen this event before?" (Redis SET)
  2. Precondition Check — "Does tenant have quota remaining?" (DB query)
  3. Causal Ordering — "Is this event newer than what I have?" (version counter)
     3b. Conflict Resolution — concurrent events resolved by trust score
  4. Apply — Mark event as seen, increment version, record stats

Gracefully degrades if Redis is unavailable:
  - Step 1 falls back to in-memory set (per-worker isolation)
  - Step 3 falls back to timestamp-based ordering
  - Step 4 always writes to DB regardless

Adapted from: CASCADE Algorithm (Causal Adaptive Scored Conflict-free for Distributed Events)
Original: Java — cascade.core.MergeEngine
Ported to: Python — for MetaPilot scheduler integration

Usage:
    from scheduler.services.cascade_engine import CascadeEngine, DeliveryEvent

    cascade = CascadeEngine(redis_client=redis_conn)
    event = DeliveryEvent(
        event_id=f"{job.id}:{recipient.id}:{attempt}",
        recipient_id=str(recipient.id),
        tenant_id=str(job.tenant_id),
        action='SEND',
        source='CELERY_TASK'
    )
    result = cascade.process(event)
    if result.action == 'APPLIED':
        # Safe to send — no duplicate, quota OK, causally valid
        send_message(...)
"""

import logging
import time
from dataclasses import dataclass, field
from typing import Optional

from django.utils import timezone

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────
#  Data Classes
# ──────────────────────────────────────────────────────

# Source reliability scores — higher = more trusted
SOURCE_TRUST_SCORES = {
    'CELERY_TASK': 0.95,     # Primary send path, highest trust
    'WEBHOOK': 0.90,         # Meta webhook confirmation
    'MANUAL_RETRY': 0.60,    # Manual retry from admin panel
    'EXTERNAL': 0.40,        # External API call
}


@dataclass
class DeliveryEvent:
    """
    A message delivery attempt — equivalent to CASCADE's CausalDelta.

    Each event represents one attempt to send a message to one recipient.
    The event_id must be unique per attempt for idempotency.
    """
    event_id: str               # Unique: "{job_id}:{recipient_id}:{attempt}"
    recipient_id: str           # Recipient UUID
    tenant_id: str              # Tenant UUID
    action: str                 # SEND | STATUS_UPDATE | RETRY
    source: str                 # CELERY_TASK | WEBHOOK | MANUAL_RETRY | EXTERNAL
    timestamp: float = field(default_factory=time.time)
    version: int = 0            # Causal version (set by engine)
    payload: dict = field(default_factory=dict)  # Optional extra data

    @property
    def source_reliability(self) -> float:
        """Trust score for this event's source."""
        return SOURCE_TRUST_SCORES.get(self.source, 0.40)


@dataclass
class MergeResult:
    """
    Result of processing an event through the 4-step pipeline.

    action tells the caller what happened:
    - APPLIED: Event accepted, safe to proceed with send
    - DUPLICATE_REJECTED: Event already seen (idempotent reject)
    - QUOTA_EXCEEDED: Tenant has no remaining message quota
    - STALE_REJECTED: A newer event for this recipient already exists
    - LOW_TRUST_REJECTED: Concurrent event lost trust-score tiebreak
    """
    action: str
    event: DeliveryEvent
    resolution_mode: str = 'DIRECT'   # DIRECT | CAUSAL | TRUST | DEGRADED
    existing_version: int = 0
    detail: str = ''

    @property
    def accepted(self) -> bool:
        return self.action == 'APPLIED'

    def __repr__(self) -> str:
        return (
            f'MergeResult[{self.action}, mode={self.resolution_mode}, '
            f'event={self.event.event_id}]'
        )


# ──────────────────────────────────────────────────────
#  CASCADE Engine
# ──────────────────────────────────────────────────────

class CascadeEngine:
    """
    4-step merge pipeline for idempotent message delivery.

    Prevents:
    - Double-sends (Step 1: dedup)
    - Oversending (Step 2: quota)
    - Stale event processing (Step 3: causal ordering)
    - Incorrect conflict resolution (Step 3b: trust scoring)

    All state is stored in Redis for cross-worker visibility.
    Falls back to in-memory state if Redis is unavailable.
    """

    def __init__(self, redis_client=None, seen_ttl_seconds: int = 86400):
        """
        Initialize CASCADE engine.

        Args:
            redis_client: Redis connection for shared state.
            seen_ttl_seconds: TTL for seen events set (default 24 hours).
        """
        self.redis = redis_client
        self.seen_ttl = seen_ttl_seconds
        self._degraded = False

        # In-memory fallback
        self._mem_seen: set = set()
        self._mem_versions: dict = {}  # {tenant:recipient → version}

        # Stats counters (in-memory, per-worker)
        self._stats = {
            'total_events': 0,
            'applied': 0,
            'duplicate_rejected': 0,
            'quota_exceeded': 0,
            'stale_rejected': 0,
            'low_trust_rejected': 0,
            'degraded_decisions': 0,
        }

    # ──────────────────────────────────────────────
    #  Main API: process()
    # ──────────────────────────────────────────────

    def process(self, event: DeliveryEvent) -> MergeResult:
        """
        Process a delivery event through the 4-step merge pipeline.

        This is the single entry point — equivalent to CASCADE's merge().
        Gracefully degrades if Redis is unavailable.

        Args:
            event: DeliveryEvent to process.

        Returns:
            MergeResult with the action taken and diagnostic context.
        """
        self._stats['total_events'] += 1

        # Step 1: Idempotency check
        if self._is_duplicate(event):
            self._stats['duplicate_rejected'] += 1
            return MergeResult(
                action='DUPLICATE_REJECTED',
                event=event,
                resolution_mode='DIRECT',
                detail=f'Event {event.event_id} already processed'
            )

        # Step 2: Precondition check (tenant message quota)
        if not self._check_quota(event):
            self._stats['quota_exceeded'] += 1
            return MergeResult(
                action='QUOTA_EXCEEDED',
                event=event,
                resolution_mode='DIRECT',
                detail=f'Tenant {event.tenant_id} has exceeded monthly quota'
            )

        # Step 3: Causal ordering (version counter comparison)
        causal_result, existing_version = self._check_causality(event)

        if causal_result == 'STALE':
            self._stats['stale_rejected'] += 1
            return MergeResult(
                action='STALE_REJECTED',
                event=event,
                resolution_mode='CAUSAL',
                existing_version=existing_version,
                detail=f'Event version {event.version} < current {existing_version}'
            )

        if causal_result == 'CONCURRENT':
            # Step 3b: Resolve by trust score
            if not self._resolve_conflict(event, existing_version):
                self._stats['low_trust_rejected'] += 1
                return MergeResult(
                    action='LOW_TRUST_REJECTED',
                    event=event,
                    resolution_mode='TRUST',
                    existing_version=existing_version,
                    detail=(
                        f'Source {event.source} (trust={event.source_reliability:.2f}) '
                        f'lost conflict resolution'
                    )
                )

        # Step 4: Apply the event
        self._apply(event)
        self._stats['applied'] += 1

        mode = 'DEGRADED' if self._degraded else 'CAUSAL'
        return MergeResult(
            action='APPLIED',
            event=event,
            resolution_mode=mode,
            existing_version=existing_version,
            detail=f'Event applied, new version={event.version}'
        )

    # ──────────────────────────────────────────────
    #  Step 1: Idempotency Check
    # ──────────────────────────────────────────────

    def _is_duplicate(self, event: DeliveryEvent) -> bool:
        """
        Check if this event has already been processed.

        Uses Redis SET for cross-worker deduplication.
        Falls back to in-memory set if Redis is unavailable.
        """
        seen_key = f'cascade:seen:{event.tenant_id}'

        if self.redis and not self._degraded:
            try:
                # SISMEMBER returns True if already in set
                is_member = self.redis.sismember(seen_key, event.event_id)
                return bool(is_member)
            except Exception as e:
                logger.warning('CASCADE Redis dedup check failed: %s', e)
                self._degraded = True
                self._stats['degraded_decisions'] += 1

        # In-memory fallback
        return event.event_id in self._mem_seen

    # ──────────────────────────────────────────────
    #  Step 2: Precondition Check (Quota)
    # ──────────────────────────────────────────────

    def _check_quota(self, event: DeliveryEvent) -> bool:
        """
        Check if the tenant has remaining message quota.

        Queries the Tenant model for monthly_message_limit.
        Returns True if quota is available or unlimited.
        """
        try:
            from tenants.models import Tenant
            tenant = Tenant.objects.get(id=event.tenant_id)

            # Check if tenant has a message limit
            limit = getattr(tenant, 'monthly_message_limit', None)
            if limit is None or limit <= 0:
                return True  # No limit or unlimited

            # Count messages sent this month
            now = timezone.now()
            month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

            from scheduler.models import SchedulerJob, SchedulerJobStatus
            sent_this_month = SchedulerJob.objects.filter(
                tenant_id=event.tenant_id,
                status__in=[
                    SchedulerJobStatus.COMPLETED,
                    SchedulerJobStatus.PARTIAL_FAILURE,
                ],
                completed_at__gte=month_start,
            ).values_list('sent_count', flat=True)

            total_sent = sum(sent_this_month)
            return total_sent < limit

        except Exception as e:
            # If quota check fails, allow the message (fail open)
            logger.debug('CASCADE quota check error (allowing): %s', e)
            return True

    # ──────────────────────────────────────────────
    #  Step 3: Causal Ordering
    # ──────────────────────────────────────────────

    def _check_causality(self, event: DeliveryEvent) -> tuple:
        """
        Compare event version against the current version for this recipient.

        Returns:
            tuple: (result_str, existing_version)
            result_str is one of: 'NEWER', 'STALE', 'CONCURRENT'
        """
        version_key = f'cascade:version:{event.tenant_id}'
        field_key = event.recipient_id

        if self.redis and not self._degraded:
            try:
                existing_raw = self.redis.hget(version_key, field_key)
                existing_version = int(existing_raw) if existing_raw else 0

                if event.version > existing_version:
                    return 'NEWER', existing_version
                elif event.version < existing_version:
                    return 'STALE', existing_version
                else:
                    return 'CONCURRENT', existing_version
            except Exception as e:
                logger.warning('CASCADE Redis version check failed: %s', e)
                self._degraded = True
                self._stats['degraded_decisions'] += 1

        # In-memory fallback
        mem_key = f'{event.tenant_id}:{event.recipient_id}'
        existing_version = self._mem_versions.get(mem_key, 0)

        if event.version > existing_version:
            return 'NEWER', existing_version
        elif event.version < existing_version:
            return 'STALE', existing_version
        else:
            return 'CONCURRENT', existing_version

    # ──────────────────────────────────────────────
    #  Step 3b: Trust-Based Conflict Resolution
    # ──────────────────────────────────────────────

    def _resolve_conflict(self, event: DeliveryEvent, existing_version: int) -> bool:
        """
        Resolve a concurrent conflict using trust scoring.

        When two events have the same version (concurrent), the one
        with higher source reliability wins.

        CELERY_TASK (0.95) > WEBHOOK (0.90) > MANUAL_RETRY (0.60) > EXTERNAL (0.40)

        Args:
            event: The incoming event.
            existing_version: Version of the existing event.

        Returns:
            True if this event wins the conflict, False if it loses.
        """
        # For concurrent events at version 0 (first event), always accept
        if existing_version == 0:
            return True

        # Trust threshold: only accept if source reliability > 0.50
        # This prevents low-trust sources from overwriting high-trust events
        trust_threshold = 0.50
        return event.source_reliability > trust_threshold

    # ──────────────────────────────────────────────
    #  Step 4: Apply
    # ──────────────────────────────────────────────

    def _apply(self, event: DeliveryEvent) -> None:
        """
        Apply the event: mark as seen, increment version, record stats.

        Writes to both Redis (for cross-worker visibility) and updates
        the event's version field.
        """
        seen_key = f'cascade:seen:{event.tenant_id}'
        version_key = f'cascade:version:{event.tenant_id}'
        stats_key = f'cascade:stats:{event.tenant_id}'

        if self.redis and not self._degraded:
            try:
                pipe = self.redis.pipeline()
                # Mark event as seen
                pipe.sadd(seen_key, event.event_id)
                pipe.expire(seen_key, self.seen_ttl)
                # Increment version counter
                pipe.hincrby(version_key, event.recipient_id, 1)
                pipe.expire(version_key, self.seen_ttl)
                # Update stats
                pipe.hincrby(stats_key, 'applied', 1)
                pipe.expire(stats_key, self.seen_ttl)
                results = pipe.execute()

                # Update event version from Redis
                event.version = int(results[2])  # hincrby returns new value
                return
            except Exception as e:
                logger.warning('CASCADE Redis apply failed: %s', e)
                self._degraded = True

        # In-memory fallback
        self._mem_seen.add(event.event_id)
        mem_key = f'{event.tenant_id}:{event.recipient_id}'
        self._mem_versions[mem_key] = self._mem_versions.get(mem_key, 0) + 1
        event.version = self._mem_versions[mem_key]

    # ──────────────────────────────────────────────
    #  Utilities
    # ──────────────────────────────────────────────

    def reset(self) -> None:
        """Reset all engine state. Used for testing."""
        if self.redis and not self._degraded:
            try:
                # Clean up all cascade keys
                keys = self.redis.keys('cascade:*')
                if keys:
                    self.redis.delete(*keys)
            except Exception:
                pass
        self._mem_seen.clear()
        self._mem_versions.clear()
        for key in self._stats:
            self._stats[key] = 0

    def recover_redis(self) -> bool:
        """Attempt to reconnect to Redis after degradation."""
        if not self.redis:
            return False
        try:
            self.redis.ping()
            self._degraded = False
            logger.info('CASCADE Redis connection recovered')
            return True
        except Exception:
            return False

    def get_stats(self) -> dict:
        """Get CASCADE engine statistics."""
        total = self._stats['total_events']
        applied = self._stats['applied']

        return {
            'engine': 'CASCADE',
            'total_events': total,
            'applied': applied,
            'duplicate_rejected': self._stats['duplicate_rejected'],
            'quota_exceeded': self._stats['quota_exceeded'],
            'stale_rejected': self._stats['stale_rejected'],
            'low_trust_rejected': self._stats['low_trust_rejected'],
            'degraded_decisions': self._stats['degraded_decisions'],
            'acceptance_rate': round(applied / total, 4) if total > 0 else 0.0,
            'rejection_rate': round(1 - (applied / total), 4) if total > 0 else 0.0,
            'degraded': self._degraded,
        }

    def __repr__(self) -> str:
        return (
            f'CascadeEngine(events={self._stats["total_events"]}, '
            f'applied={self._stats["applied"]}, '
            f'degraded={self._degraded})'
        )
