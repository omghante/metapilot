"""
CORTEX — COordinated Retry Throttling and EXecution Engine.

Adaptive retry engine that computes a single Composite Pressure Score (CPS)
from 5 signals to make unified retry decisions. Replaces simple exponential
backoff with intelligent, pressure-aware retry logic.

Prevents retry storms by:
  - Computing CPS from failure rate, latency deviation, queue pressure,
    budget burn rate, and circuit state
  - Priority-based load shedding (OTP > TRANSACTIONAL > MARKETING > ANALYTICS)
  - CPS-modulated exponential backoff (delays scale with pressure)
  - Emergency mode: force circuit OPEN when CPS >= 0.75

Gracefully degrades to simple exponential backoff if CPS computation fails.

Adapted from: CORTEX Algorithm (COordinated Retry Throttling and EXecution)
Original: Java — cortex.api.Cortex / cortex.core.CPSEngine
Ported to: Python — for MetaPilot scheduler integration

Usage:
    from scheduler.services.cortex_retry import CortexRetryEngine

    cortex = CortexRetryEngine(redis_client=redis_conn)

    # After a request fails — should we retry?
    decision = cortex.should_retry(job, attempt=1)
    if decision.retry:
        schedule_retry_after(decision.delay_seconds)
    else:
        mark_job_failed(decision.reason)

    # Feed outcomes back into CPS
    cortex.record_success(latency_ms=45)
    cortex.record_failure(latency_ms=5000)
"""

import logging
import random
import time
from dataclasses import dataclass, field
from typing import Optional

from django.conf import settings

from core.algorithms.sliding_window import SlidingWindow
from core.algorithms.circuit_breaker import CircuitBreaker
from core.algorithms.retry_budget import RetryBudget

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────
#  Configuration
# ──────────────────────────────────────────────────────

@dataclass
class CortexConfig:
    """
    Configuration for the CORTEX retry engine.

    CPS Weights must sum to ~1.0 for normalized scoring.
    """
    # CPS signal weights
    w_failure: float = 0.30      # Weight for failure rate signal
    w_latency: float = 0.25      # Weight for latency deviation signal
    w_queue: float = 0.15        # Weight for queue pressure signal
    w_budget: float = 0.15       # Weight for budget burn rate signal
    w_circuit: float = 0.15      # Weight for circuit state signal

    # CPS thresholds
    emergency_threshold: float = 0.75   # CPS >= this → force circuit OPEN

    # Retry limits
    max_retry_attempts: int = 3

    # Backoff configuration
    backoff_base_ms: int = 1000         # 1 second base delay
    backoff_max_ms: int = 30_000        # 30 second max delay

    # Sliding window
    window_seconds: int = 60            # 60-second rolling window

    # Circuit breaker
    circuit_failure_threshold: float = 0.60     # 60% failure → trip
    circuit_cooldown_seconds: int = 15
    circuit_min_requests: int = 10
    circuit_sustained_seconds: int = 10

    # Token bucket (retry budget)
    budget_capacity: int = 500
    budget_refill_rate: float = 100.0   # tokens/sec
    budget_success_bonus: int = 5

    # Queue pressure
    max_queue_capacity: int = 1000      # Max pending jobs for pressure calc


# ──────────────────────────────────────────────────────
#  Priority Mapping
# ──────────────────────────────────────────────────────

# Maps campaign/message types to priority levels (1-10)
# Higher = more important, survives load shedding longer
PRIORITY_MAP = {
    'otp': 9,
    'transactional': 8,
    'template_sync': 6,
    'marketing': 5,
    'chatbot_reply': 4,
    'bulk': 3,
    'analytics': 1,
}

# Default priority for unmapped types
DEFAULT_PRIORITY = 5


# ──────────────────────────────────────────────────────
#  Return Types
# ──────────────────────────────────────────────────────

@dataclass
class RetryDecision:
    """
    Result of a CORTEX retry decision.

    Contains the action (retry or reject), delay, and full diagnostic
    context for logging/observability.
    """
    retry: bool
    delay_seconds: float = 0.0
    reason: str = ''
    cps: float = 0.0
    system_state: str = 'HEALTHY'
    priority: int = 0
    min_priority: int = 0
    attempt: int = 0
    budget_available: int = 0
    fallback_mode: bool = False

    def __repr__(self) -> str:
        action = 'RETRY' if self.retry else 'REJECT'
        delay_str = f', delay={self.delay_seconds:.1f}s' if self.retry else ''
        return (
            f'RetryDecision[{action}{delay_str}, '
            f'CPS={self.cps:.4f}, state={self.system_state}, '
            f'priority={self.priority}/{self.min_priority}, '
            f'reason={self.reason}]'
        )


# ──────────────────────────────────────────────────────
#  CPS System States
# ──────────────────────────────────────────────────────

CPS_STATES = {
    'HEALTHY':   (0.00, 0.25),
    'DEGRADED':  (0.25, 0.50),
    'CRITICAL':  (0.50, 0.75),
    'EMERGENCY': (0.75, 1.00),
}


# ──────────────────────────────────────────────────────
#  CORTEX Engine
# ──────────────────────────────────────────────────────

class CortexRetryEngine:
    """
    CPS-driven adaptive retry engine.

    Computes a single Composite Pressure Score (0.0-1.0) from 5 signals
    and uses it to make unified retry decisions. Replaces independent
    mechanisms (backoff, circuit breaker, rate limiter, retry budget)
    with a single coordinated decision function.

    Thread-safe via Redis. Falls back to simple exponential backoff
    if CPS computation fails for any reason.
    """

    def __init__(self, redis_client=None, config: Optional[CortexConfig] = None):
        """
        Initialize CORTEX retry engine.

        Args:
            redis_client: Redis connection for shared state.
            config: Engine configuration. Uses defaults if None.
        """
        self.config = config or CortexConfig()
        self.redis = redis_client

        # Initialize primitives
        self.sliding_window = SlidingWindow(
            redis_client=redis_client,
            key_prefix='cortex:window:meta_api',
            window_seconds=self.config.window_seconds,
        )

        self.circuit_breaker = CircuitBreaker(
            redis_client=redis_client,
            name='meta_whatsapp_api',
            failure_threshold=self.config.circuit_failure_threshold,
            cooldown_seconds=self.config.circuit_cooldown_seconds,
            min_requests=self.config.circuit_min_requests,
            sustained_duration_seconds=self.config.circuit_sustained_seconds,
        )

        self.retry_budget = RetryBudget(
            redis_client=redis_client,
            name='meta_api_retries',
            capacity=self.config.budget_capacity,
            refill_rate=self.config.budget_refill_rate,
            success_bonus=self.config.budget_success_bonus,
        )

        # Fallback retry delays (matches current MetaPilot behavior)
        self._fallback_delays = getattr(
            settings, 'SCHEDULER_RETRY_DELAYS', [60, 300, 900]
        )

        # Stats counters (in-memory, per-worker)
        self._stats = {
            'total_decisions': 0,
            'retries_allowed': 0,
            'retries_rejected': 0,
            'emergency_triggers': 0,
            'circuit_open_rejects': 0,
            'priority_shed': 0,
            'budget_exhausted': 0,
            'max_retries_exceeded': 0,
            'fallback_decisions': 0,
        }

    # ──────────────────────────────────────────────
    #  Main API: should_retry()
    # ──────────────────────────────────────────────

    def should_retry(self, job, attempt: int) -> RetryDecision:
        """
        Main entry point — should this job be retried?

        Computes CPS from 5 signals and makes a unified decision.
        Falls back to simple exponential backoff if CPS computation fails.

        Args:
            job: SchedulerJob instance (or any object with priority field).
            attempt: Current retry attempt number (0-based).

        Returns:
            RetryDecision with action, delay, and diagnostic context.
        """
        self._stats['total_decisions'] += 1
        priority = self._get_priority(job)

        # Check 1: Max retries exceeded
        max_retries = getattr(job, 'max_retries', self.config.max_retry_attempts)
        if attempt >= max_retries:
            self._stats['max_retries_exceeded'] += 1
            return RetryDecision(
                retry=False,
                reason='MAX_RETRIES_EXCEEDED',
                priority=priority,
                attempt=attempt,
            )

        # Check 2-5: CPS-driven unified decision
        try:
            return self._compute_unified_decision(priority, attempt)
        except Exception as e:
            # Fallback: if CPS computation fails, use simple exponential backoff
            logger.warning('CORTEX CPS computation failed, using fallback: %s', e)
            return self._compute_fallback_decision(priority, attempt, str(e))

    # ──────────────────────────────────────────────
    #  Signal Recording
    # ──────────────────────────────────────────────

    def record_success(self, latency_ms: float) -> None:
        """
        Record a successful Meta API call.

        Updates all 5 signals positively:
        - Sliding window: adds success entry
        - Circuit breaker: records success (may close half-open)
        - Token bucket: awards bonus tokens
        """
        self.sliding_window.record_success(latency_ms)
        self.circuit_breaker.record_success()
        self.retry_budget.refill_bonus()

    def record_failure(self, latency_ms: float) -> None:
        """
        Record a failed Meta API call.

        Updates all 5 signals negatively:
        - Sliding window: adds failure entry
        - Circuit breaker: records failure (may trip circuit)
        """
        self.sliding_window.record_failure(latency_ms)
        self.circuit_breaker.record_failure()

    # ──────────────────────────────────────────────
    #  CPS Computation
    # ──────────────────────────────────────────────

    def _compute_unified_decision(self, priority: int, attempt: int) -> RetryDecision:
        """CPS-driven unified retry decision."""
        cps = self._compute_cps()
        system_state = self._cps_to_state(cps)
        budget_available = self.retry_budget.available()

        # Check 2: Emergency mode — CPS >= 0.75
        if cps >= self.config.emergency_threshold:
            self.circuit_breaker.force_open()
            self._stats['emergency_triggers'] += 1
            self._stats['retries_rejected'] += 1
            logger.warning(
                'CORTEX EMERGENCY: CPS=%.4f >= %.2f — forcing circuit OPEN',
                cps, self.config.emergency_threshold
            )
            return RetryDecision(
                retry=False,
                reason='EMERGENCY',
                cps=cps,
                system_state=system_state,
                priority=priority,
                attempt=attempt,
                budget_available=budget_available,
            )

        # Check 3: Circuit breaker — already open
        if self.circuit_breaker.is_open():
            self._stats['circuit_open_rejects'] += 1
            self._stats['retries_rejected'] += 1
            return RetryDecision(
                retry=False,
                reason='CIRCUIT_OPEN',
                cps=cps,
                system_state=system_state,
                priority=priority,
                attempt=attempt,
                budget_available=budget_available,
            )

        # Check 4: Priority-based shedding
        min_priority = int(cps * 10)
        if priority < min_priority:
            self._stats['priority_shed'] += 1
            self._stats['retries_rejected'] += 1
            return RetryDecision(
                retry=False,
                reason='PRIORITY_SHED',
                cps=cps,
                system_state=system_state,
                priority=priority,
                min_priority=min_priority,
                attempt=attempt,
                budget_available=budget_available,
            )

        # Check 5: Budget check
        if not self.retry_budget.try_consume():
            self._stats['budget_exhausted'] += 1
            self._stats['retries_rejected'] += 1
            return RetryDecision(
                retry=False,
                reason='BUDGET_EXHAUSTED',
                cps=cps,
                system_state=system_state,
                priority=priority,
                min_priority=min_priority,
                attempt=attempt,
                budget_available=0,
            )

        # All checks passed — compute CPS-modulated delay
        delay_seconds = self._compute_delay(attempt, cps)
        self._stats['retries_allowed'] += 1

        return RetryDecision(
            retry=True,
            delay_seconds=delay_seconds,
            reason='RETRY',
            cps=cps,
            system_state=system_state,
            priority=priority,
            min_priority=min_priority,
            attempt=attempt,
            budget_available=self.retry_budget.available(),
        )

    def _compute_cps(self) -> float:
        """
        Compute the Composite Pressure Score.

        CPS = w1*F + w2*L + w3*Q + w4*B + w5*C

        Where:
            F = failure rate (0.0-1.0)
            L = latency deviation (0.0-1.0)
            Q = queue pressure (0.0-1.0)
            B = budget burn rate (0.0-1.0)
            C = circuit state (0.0 or 1.0)

        Returns:
            float: CPS value between 0.0 and 1.0
        """
        f = self.sliding_window.failure_rate()
        l = self.sliding_window.latency_deviation()
        q = self._queue_pressure()
        b = self.retry_budget.burn_rate()
        c = 1.0 if self.circuit_breaker.is_open() else 0.0

        cps = (
            self.config.w_failure * f +
            self.config.w_latency * l +
            self.config.w_queue * q +
            self.config.w_budget * b +
            self.config.w_circuit * c
        )

        # Clamp to [0.0, 1.0]
        return max(0.0, min(1.0, cps))

    def _compute_delay(self, attempt: int, cps: float) -> float:
        """
        Compute CPS-modulated exponential backoff delay.

        delay = random(0, base * 2^attempt * (1 + CPS * 10))

        The CPS multiplier stretches delays under pressure:
        - CPS 0.0 → normal delays
        - CPS 0.5 → delays are 6x longer
        - CPS 0.7 → delays are 8x longer

        Args:
            attempt: Retry attempt number (0-based).
            cps: Current Composite Pressure Score.

        Returns:
            float: Delay in seconds.
        """
        base_ms = self.config.backoff_base_ms
        max_ms = self.config.backoff_max_ms

        # Exponential backoff: base * 2^attempt
        exp_delay = base_ms * (2 ** attempt)

        # CPS multiplier: stretches delay with pressure
        cps_multiplier = 1.0 + (cps * 10.0)

        # Full jitter: random(0, exp_delay * cps_multiplier)
        max_delay = min(exp_delay * cps_multiplier, max_ms)
        delay_ms = random.uniform(0, max_delay)

        return delay_ms / 1000.0  # Convert to seconds

    # ──────────────────────────────────────────────
    #  Fallback Decision
    # ──────────────────────────────────────────────

    def _compute_fallback_decision(
        self, priority: int, attempt: int, error: str
    ) -> RetryDecision:
        """
        Fallback to simple exponential backoff when CPS fails.

        Uses the existing MetaPilot RETRY_DELAYS array.
        CORTEX's worst case = MetaPilot's current normal case.
        """
        self._stats['fallback_decisions'] += 1

        index = min(attempt, len(self._fallback_delays) - 1)
        delay_seconds = float(self._fallback_delays[index])

        return RetryDecision(
            retry=True,
            delay_seconds=delay_seconds,
            reason=f'FALLBACK ({error})',
            priority=priority,
            attempt=attempt,
            fallback_mode=True,
        )

    # ──────────────────────────────────────────────
    #  Signal Helpers
    # ──────────────────────────────────────────────

    def _queue_pressure(self) -> float:
        """
        Compute queue pressure signal.

        Signal Q = pending_jobs / max_capacity

        Returns:
            float: Queue pressure between 0.0 (empty) and 1.0 (full).
        """
        try:
            from scheduler.models import SchedulerJob, SchedulerJobStatus
            pending = SchedulerJob.objects.filter(
                status__in=[
                    SchedulerJobStatus.PENDING,
                    SchedulerJobStatus.PROCESSING,
                ]
            ).count()
            return min(1.0, pending / max(self.config.max_queue_capacity, 1))
        except Exception:
            return 0.0

    def _get_priority(self, job) -> int:
        """
        Map a job to a priority level (1-10).

        Checks job.priority first, then tries to infer from template type.
        Higher number = higher priority = survives load shedding longer.

        Args:
            job: SchedulerJob instance or object with priority/template_type fields.

        Returns:
            int: Priority level 1-10.
        """
        # Direct priority from job (MetaPilot stores priority 1-10)
        # Note: MetaPilot's priority field is 1=highest, 10=lowest
        # CORTEX needs 1=lowest, 10=highest — so we invert
        job_priority = getattr(job, 'priority', None)
        if job_priority is not None:
            return max(1, min(10, 11 - job_priority))  # Invert: 1→10, 10→1

        # Infer from template type
        template_type = getattr(job, 'template_type', 'standard')
        if template_type:
            return PRIORITY_MAP.get(template_type.lower(), DEFAULT_PRIORITY)

        return DEFAULT_PRIORITY

    # ──────────────────────────────────────────────
    #  State & Stats
    # ──────────────────────────────────────────────

    def get_system_state(self) -> str:
        """
        Get current system state based on CPS.

        Returns:
            str: One of HEALTHY, DEGRADED, CRITICAL, EMERGENCY.
        """
        try:
            cps = self._compute_cps()
            return self._cps_to_state(cps)
        except Exception:
            return 'UNKNOWN'

    @staticmethod
    def _cps_to_state(cps: float) -> str:
        """Map a CPS value to a system state string."""
        if cps < 0.25:
            return 'HEALTHY'
        elif cps < 0.50:
            return 'DEGRADED'
        elif cps < 0.75:
            return 'CRITICAL'
        else:
            return 'EMERGENCY'

    def get_cps(self) -> float:
        """Get current CPS value. Returns 0.0 if computation fails."""
        try:
            return self._compute_cps()
        except Exception:
            return 0.0

    def get_stats(self) -> dict:
        """
        Get comprehensive CORTEX engine statistics.

        Returns dict with:
        - Decision counters
        - Current CPS and system state
        - Signal values
        - Component stats (window, circuit, budget)
        """
        try:
            cps = self._compute_cps()
            system_state = self._cps_to_state(cps)
        except Exception:
            cps = -1.0
            system_state = 'UNKNOWN'

        return {
            'engine': 'CORTEX',
            'cps': round(cps, 4),
            'system_state': system_state,

            # Decision counters
            'total_decisions': self._stats['total_decisions'],
            'retries_allowed': self._stats['retries_allowed'],
            'retries_rejected': self._stats['retries_rejected'],
            'emergency_triggers': self._stats['emergency_triggers'],
            'circuit_open_rejects': self._stats['circuit_open_rejects'],
            'priority_shed': self._stats['priority_shed'],
            'budget_exhausted': self._stats['budget_exhausted'],
            'max_retries_exceeded': self._stats['max_retries_exceeded'],
            'fallback_decisions': self._stats['fallback_decisions'],

            # Signal values
            'signals': {
                'failure_rate': round(self.sliding_window.failure_rate(), 4),
                'latency_deviation': round(self.sliding_window.latency_deviation(), 4),
                'queue_pressure': round(self._queue_pressure(), 4),
                'budget_burn_rate': round(self.retry_budget.burn_rate(), 4),
                'circuit_state': self.circuit_breaker.state(),
            },

            # Component stats
            'sliding_window': self.sliding_window.get_stats(),
            'circuit_breaker': self.circuit_breaker.get_stats(),
            'retry_budget': self.retry_budget.get_stats(),
        }

    def reset(self) -> None:
        """Reset all engine state. Used for testing."""
        self.sliding_window.reset()
        self.circuit_breaker.reset()
        self.retry_budget.reset()
        for key in self._stats:
            self._stats[key] = 0

    def __repr__(self) -> str:
        try:
            cps = self._compute_cps()
            state = self._cps_to_state(cps)
        except Exception:
            cps = -1.0
            state = 'UNKNOWN'
        return (
            f'CortexRetryEngine(CPS={cps:.4f}, state={state}, '
            f'decisions={self._stats["total_decisions"]})'
        )
