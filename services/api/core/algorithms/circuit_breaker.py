"""
CircuitBreaker — 3-state failure isolation for external services.

Prevents cascading failures by cutting off calls to a failing downstream
service, allowing it time to recover before sending traffic again.

States:
    CLOSED    → Normal operation. Requests flow through.
    OPEN      → Service is dead. All requests fail-fast immediately.
    HALF_OPEN → Cooldown expired. Allow ONE probe request to test recovery.
                If probe succeeds → CLOSED. If probe fails → OPEN again.

Backed by Redis for cross-worker state sharing. Falls back to in-memory
state if Redis is unavailable (per-worker circuit isolation).

Adapted from: CORTEX Algorithm (COordinated Retry Throttling and EXecution)
Original: Java — cortex.resilience.CircuitBreaker
Ported to: Python — for MetaPilot scheduler integration

Usage:
    from core.algorithms import CircuitBreaker

    cb = CircuitBreaker(redis_client=redis_conn, name='meta_whatsapp_api')

    if cb.is_open():
        return "Service unavailable (circuit open)"

    try:
        result = call_meta_api()
        cb.record_success()
    except Exception:
        cb.record_failure()
"""

import logging
import time
from typing import Optional

logger = logging.getLogger(__name__)


class CircuitBreaker:
    """
    Redis-backed 3-state circuit breaker.

    Trips to OPEN when the failure rate within a sliding window exceeds
    the configured threshold. After a cooldown period, transitions to
    HALF_OPEN and allows a single probe request. If the probe succeeds,
    the circuit closes. If it fails, the circuit opens again.

    All state is stored in Redis for cross-worker visibility. If Redis
    is unavailable, falls back to in-memory state (per-worker isolation).
    """

    # States
    CLOSED = 'CLOSED'
    OPEN = 'OPEN'
    HALF_OPEN = 'HALF_OPEN'

    def __init__(
        self,
        redis_client=None,
        name: str = 'default',
        failure_threshold: float = 0.60,
        cooldown_seconds: int = 15,
        min_requests: int = 10,
        sustained_duration_seconds: int = 10,
    ):
        """
        Initialize circuit breaker.

        Args:
            redis_client: Redis connection. If None, uses in-memory state.
            name: Unique name for this circuit (e.g., 'meta_whatsapp_api').
            failure_threshold: Failure rate (0.0-1.0) that trips the circuit.
            cooldown_seconds: How long to wait in OPEN before allowing a probe.
            min_requests: Minimum requests before evaluating failure rate.
            sustained_duration_seconds: Failures must sustain for this long to trip.
        """
        self.redis = redis_client
        self.name = name
        self.failure_threshold = failure_threshold
        self.cooldown_seconds = cooldown_seconds
        self.min_requests = min_requests
        self.sustained_duration_seconds = sustained_duration_seconds

        # Redis key
        self._key = f'circuit:{name}'

        # In-memory fallback state
        self._mem_state = self.CLOSED
        self._mem_failures = 0
        self._mem_successes = 0
        self._mem_opened_at: Optional[float] = None
        self._mem_first_failure_at: Optional[float] = None

        self._degraded = False

    # ──────────────────────────────────────────────
    #  Public API
    # ──────────────────────────────────────────────

    def record_success(self) -> None:
        """Record a successful request. Resets circuit if in HALF_OPEN."""
        if self.redis and not self._degraded:
            try:
                pipe = self.redis.pipeline()
                pipe.hincrby(self._key, 'successes', 1)

                state = self._get_state_from_redis()
                if state == self.HALF_OPEN:
                    # Probe succeeded — close the circuit
                    pipe.hset(self._key, 'state', self.CLOSED)
                    pipe.hset(self._key, 'failures', 0)
                    pipe.hset(self._key, 'successes', 0)
                    pipe.hdel(self._key, 'opened_at', 'first_failure_at')
                    logger.info('CircuitBreaker [%s]: HALF_OPEN → CLOSED (probe succeeded)', self.name)

                pipe.expire(self._key, self.cooldown_seconds * 10)
                pipe.execute()
                return
            except Exception as e:
                logger.warning('CircuitBreaker Redis failed, using in-memory: %s', e)
                self._degraded = True

        # In-memory fallback
        self._mem_successes += 1
        if self._mem_state == self.HALF_OPEN:
            self._mem_state = self.CLOSED
            self._mem_failures = 0
            self._mem_successes = 0
            self._mem_opened_at = None
            self._mem_first_failure_at = None
            logger.info('CircuitBreaker [%s]: HALF_OPEN → CLOSED (probe succeeded, in-memory)', self.name)

    def record_failure(self) -> None:
        """Record a failed request. May trip the circuit to OPEN."""
        now = time.time()

        if self.redis and not self._degraded:
            try:
                pipe = self.redis.pipeline()
                pipe.hincrby(self._key, 'failures', 1)
                pipe.expire(self._key, self.cooldown_seconds * 10)
                pipe.execute()

                state = self._get_state_from_redis()
                if state == self.HALF_OPEN:
                    # Probe failed — reopen
                    self.redis.hset(self._key, 'state', self.OPEN)
                    self.redis.hset(self._key, 'opened_at', str(now))
                    logger.info('CircuitBreaker [%s]: HALF_OPEN → OPEN (probe failed)', self.name)
                    return

                # Check if we should trip
                self._evaluate_trip_redis(now)
                return
            except Exception as e:
                logger.warning('CircuitBreaker Redis failed, using in-memory: %s', e)
                self._degraded = True

        # In-memory fallback
        self._mem_failures += 1
        if self._mem_first_failure_at is None:
            self._mem_first_failure_at = now

        if self._mem_state == self.HALF_OPEN:
            self._mem_state = self.OPEN
            self._mem_opened_at = now
            logger.info('CircuitBreaker [%s]: HALF_OPEN → OPEN (probe failed, in-memory)', self.name)
            return

        self._evaluate_trip_memory(now)

    def is_open(self) -> bool:
        """
        Check if the circuit is OPEN (should fail-fast).

        Also handles automatic transition from OPEN → HALF_OPEN
        after cooldown expires.

        Returns:
            True if circuit is OPEN and requests should be rejected.
            False if CLOSED or HALF_OPEN (probe allowed).
        """
        state = self.state()
        return state == self.OPEN

    def is_half_open(self) -> bool:
        """Check if circuit is in HALF_OPEN state (probe allowed)."""
        return self.state() == self.HALF_OPEN

    def is_closed(self) -> bool:
        """Check if circuit is CLOSED (normal operation)."""
        return self.state() == self.CLOSED

    def state(self) -> str:
        """
        Get current circuit state, handling OPEN → HALF_OPEN transition.

        Returns:
            One of: CLOSED, OPEN, HALF_OPEN
        """
        if self.redis and not self._degraded:
            try:
                return self._get_state_with_transition_redis()
            except Exception as e:
                logger.warning('CircuitBreaker Redis read failed: %s', e)
                self._degraded = True

        # In-memory fallback
        return self._get_state_with_transition_memory()

    def force_open(self) -> None:
        """
        Force the circuit to OPEN state immediately.
        Used by CORTEX emergency mode when CPS >= 0.75.
        """
        now = time.time()

        if self.redis and not self._degraded:
            try:
                self.redis.hmset(self._key, {
                    'state': self.OPEN,
                    'opened_at': str(now),
                })
                self.redis.expire(self._key, self.cooldown_seconds * 10)
                logger.warning('CircuitBreaker [%s]: FORCE OPEN (emergency)', self.name)
                return
            except Exception:
                self._degraded = True

        self._mem_state = self.OPEN
        self._mem_opened_at = now
        logger.warning('CircuitBreaker [%s]: FORCE OPEN (emergency, in-memory)', self.name)

    def reset(self) -> None:
        """Reset circuit to CLOSED with zero counters."""
        if self.redis and not self._degraded:
            try:
                self.redis.delete(self._key)
            except Exception:
                pass

        self._mem_state = self.CLOSED
        self._mem_failures = 0
        self._mem_successes = 0
        self._mem_opened_at = None
        self._mem_first_failure_at = None

    # ──────────────────────────────────────────────
    #  Internal: Redis State Management
    # ──────────────────────────────────────────────

    def _get_state_from_redis(self) -> str:
        """Read raw state from Redis without transition logic."""
        raw = self.redis.hget(self._key, 'state')
        if raw is None:
            return self.CLOSED
        return raw.decode() if isinstance(raw, bytes) else str(raw)

    def _get_state_with_transition_redis(self) -> str:
        """Read state and handle OPEN → HALF_OPEN cooldown transition."""
        state = self._get_state_from_redis()

        if state == self.OPEN:
            opened_at_raw = self.redis.hget(self._key, 'opened_at')
            if opened_at_raw:
                opened_at = float(opened_at_raw)
                if time.time() - opened_at >= self.cooldown_seconds:
                    self.redis.hset(self._key, 'state', self.HALF_OPEN)
                    logger.info(
                        'CircuitBreaker [%s]: OPEN → HALF_OPEN (cooldown expired)',
                        self.name
                    )
                    return self.HALF_OPEN
        return state

    def _evaluate_trip_redis(self, now: float) -> None:
        """Check if failure conditions warrant tripping the circuit."""
        data = self.redis.hgetall(self._key)
        failures = int(data.get(b'failures', data.get('failures', 0)))
        successes = int(data.get(b'successes', data.get('successes', 0)))
        total = failures + successes

        if total < self.min_requests:
            return

        failure_rate = failures / total
        if failure_rate < self.failure_threshold:
            return

        # Check sustained duration
        first_failure_raw = data.get(b'first_failure_at', data.get('first_failure_at'))
        if first_failure_raw is None:
            self.redis.hset(self._key, 'first_failure_at', str(now))
            return

        first_failure_at = float(first_failure_raw)
        if now - first_failure_at >= self.sustained_duration_seconds:
            self.redis.hmset(self._key, {
                'state': self.OPEN,
                'opened_at': str(now),
            })
            logger.warning(
                'CircuitBreaker [%s]: CLOSED → OPEN '
                '(failure_rate=%.2f >= %.2f, sustained for %.0fs)',
                self.name, failure_rate, self.failure_threshold,
                now - first_failure_at
            )

    # ──────────────────────────────────────────────
    #  Internal: In-Memory State Management
    # ──────────────────────────────────────────────

    def _get_state_with_transition_memory(self) -> str:
        """In-memory: handle OPEN → HALF_OPEN transition."""
        if self._mem_state == self.OPEN and self._mem_opened_at:
            if time.time() - self._mem_opened_at >= self.cooldown_seconds:
                self._mem_state = self.HALF_OPEN
                logger.info(
                    'CircuitBreaker [%s]: OPEN → HALF_OPEN (cooldown expired, in-memory)',
                    self.name
                )
        return self._mem_state

    def _evaluate_trip_memory(self, now: float) -> None:
        """In-memory: check if failure conditions warrant tripping."""
        total = self._mem_failures + self._mem_successes
        if total < self.min_requests:
            return

        failure_rate = self._mem_failures / total
        if failure_rate < self.failure_threshold:
            return

        if self._mem_first_failure_at is None:
            self._mem_first_failure_at = now
            return

        if now - self._mem_first_failure_at >= self.sustained_duration_seconds:
            self._mem_state = self.OPEN
            self._mem_opened_at = now
            logger.warning(
                'CircuitBreaker [%s]: CLOSED → OPEN '
                '(failure_rate=%.2f, in-memory)',
                self.name, failure_rate
            )

    # ──────────────────────────────────────────────
    #  Utilities
    # ──────────────────────────────────────────────

    def recover_redis(self) -> bool:
        """Attempt to reconnect to Redis after degradation."""
        if not self.redis:
            return False
        try:
            self.redis.ping()
            self._degraded = False
            logger.info('CircuitBreaker [%s] Redis connection recovered', self.name)
            return True
        except Exception:
            return False

    def get_stats(self) -> dict:
        """Get current circuit breaker metrics."""
        current_state = self.state()

        if self.redis and not self._degraded:
            try:
                data = self.redis.hgetall(self._key)
                failures = int(data.get(b'failures', data.get('failures', 0)))
                successes = int(data.get(b'successes', data.get('successes', 0)))
                total = failures + successes
                return {
                    'name': self.name,
                    'state': current_state,
                    'failures': failures,
                    'successes': successes,
                    'total': total,
                    'failure_rate': round(failures / total, 4) if total > 0 else 0.0,
                    'threshold': self.failure_threshold,
                    'cooldown_seconds': self.cooldown_seconds,
                    'degraded': False,
                }
            except Exception:
                pass

        # In-memory stats
        total = self._mem_failures + self._mem_successes
        return {
            'name': self.name,
            'state': current_state,
            'failures': self._mem_failures,
            'successes': self._mem_successes,
            'total': total,
            'failure_rate': round(self._mem_failures / total, 4) if total > 0 else 0.0,
            'threshold': self.failure_threshold,
            'cooldown_seconds': self.cooldown_seconds,
            'degraded': True,
        }

    def __repr__(self) -> str:
        return (
            f'CircuitBreaker(name={self.name!r}, '
            f'state={self.state()}, '
            f'threshold={self.failure_threshold})'
        )
