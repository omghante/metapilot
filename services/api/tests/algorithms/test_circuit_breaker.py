"""
Tests for CircuitBreaker — Phase 0 shared primitive.

Tests cover: initial closed state, trip on threshold, cooldown,
half-open transition, force open, reset, state transitions, and fallback.
"""
import time
import pytest

from core.algorithms.circuit_breaker import CircuitBreaker


class TestCircuitBreaker:
    """Test suite for CircuitBreaker (8 tests)."""

    def _make_cb(self, redis_client=None, failure_threshold=0.6,
                 cooldown_seconds=2, min_requests=2):
        return CircuitBreaker(
            redis_client=redis_client,
            name='test_cb',
            failure_threshold=failure_threshold,
            cooldown_seconds=cooldown_seconds,
            min_requests=min_requests,
            sustained_duration_seconds=0,  # Trip immediately for tests
        )

    # ── Test 1: Initial closed state ──
    def test_initial_closed(self):
        """Fresh circuit breaker should be CLOSED (not open)."""
        cb = self._make_cb()
        assert cb.is_open() is False
        assert cb.is_closed() is True

    # ── Test 2: Trip on failure rate ──
    def test_trip_on_threshold(self):
        """Circuit should OPEN when failure rate exceeds threshold."""
        cb = self._make_cb(failure_threshold=0.5, min_requests=2)
        # 3 failures, 0 successes → 100% failure rate > 50% threshold
        cb.record_failure()
        cb.record_failure()
        cb.record_failure()
        assert cb.is_open() is True

    # ── Test 3: Success resets toward closed ──
    def test_success_resets_failures(self):
        """Successes should keep failure rate below threshold."""
        cb = self._make_cb(failure_threshold=0.5, min_requests=2)
        cb.record_failure()
        cb.record_success()
        cb.record_success()
        cb.record_success()
        # 1 fail / 4 total = 25% < 50% threshold
        assert cb.is_open() is False

    # ── Test 4: Cooldown auto-transition ──
    def test_cooldown_transition(self):
        """After cooldown, circuit should transition to HALF_OPEN."""
        cb = self._make_cb(failure_threshold=0.5, cooldown_seconds=1, min_requests=2)
        cb.record_failure()
        cb.record_failure()
        cb.record_failure()
        assert cb.is_open() is True

        # Wait for cooldown
        time.sleep(1.1)
        # After cooldown, state transitions to HALF_OPEN
        assert cb.is_half_open() is True

    # ── Test 5: Half-open state ──
    def test_half_open_state(self):
        """After cooldown, circuit should be in HALF_OPEN."""
        cb = self._make_cb(failure_threshold=0.5, cooldown_seconds=1, min_requests=2)
        cb.record_failure()
        cb.record_failure()
        cb.record_failure()
        time.sleep(1.1)
        assert cb.is_half_open() is True

    # ── Test 6: Force open ──
    def test_force_open(self):
        """force_open() should immediately open the circuit."""
        cb = self._make_cb()
        assert cb.is_open() is False
        cb.force_open()
        assert cb.is_open() is True

    # ── Test 7: Reset ──
    def test_reset(self):
        """reset() should return circuit to CLOSED state."""
        cb = self._make_cb(failure_threshold=0.5, min_requests=2)
        cb.record_failure()
        cb.record_failure()
        cb.record_failure()
        assert cb.is_open() is True
        cb.reset()
        assert cb.is_closed() is True

    # ── Test 8: In-memory fallback ──
    def test_fallback_without_redis(self):
        """Should work with in-memory state when no Redis."""
        cb = self._make_cb(redis_client=None, failure_threshold=0.5, min_requests=2)
        cb.record_failure()
        cb.record_failure()
        cb.record_failure()
        assert cb.is_open() is True
        cb.reset()
        assert cb.is_closed() is True
