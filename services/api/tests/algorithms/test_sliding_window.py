"""
Tests for SlidingWindow — Phase 0 shared primitive.

Tests cover: initial state, record success, record failure,
failure rate calculation, window expiry, and in-memory fallback.
"""
import time
import pytest
from unittest.mock import MagicMock, patch

from core.algorithms.sliding_window import SlidingWindow


class TestSlidingWindow:
    """Test suite for SlidingWindow (6 tests)."""

    def _make_window(self, redis_client=None, window_seconds=60):
        return SlidingWindow(
            redis_client=redis_client,
            key_prefix='test:sw',
            window_seconds=window_seconds,
        )

    # ── Test 1: Initial state ──
    def test_initial_state(self):
        """Fresh window should have 0 failure rate and 0 latency."""
        sw = self._make_window()
        assert sw.failure_rate() == 0.0
        assert sw.latency_deviation() == 0.0
        assert sw.p99_latency() == 0.0

    # ── Test 2: Record success ──
    def test_record_success(self):
        """Recording success should keep failure rate at 0."""
        sw = self._make_window()
        sw.record_success(100.0)
        sw.record_success(200.0)
        sw.record_success(150.0)
        assert sw.failure_rate() == 0.0

    # ── Test 3: Record failure ──
    def test_record_failure(self):
        """Recording failure should increase failure rate."""
        sw = self._make_window()
        sw.record_failure(500.0)
        assert sw.failure_rate() == 1.0  # 1 failure, 0 success

    # ── Test 4: Failure rate calculation ──
    def test_failure_rate_mixed(self):
        """Mixed results should give correct failure rate."""
        sw = self._make_window()
        # 3 successes, 2 failures → 40% failure rate
        sw.record_success(100.0)
        sw.record_success(100.0)
        sw.record_success(100.0)
        sw.record_failure(500.0)
        sw.record_failure(500.0)
        rate = sw.failure_rate()
        assert 0.35 <= rate <= 0.45  # ~0.40

    # ── Test 5: Window expiry ──
    def test_window_expiry(self):
        """Events older than window_seconds should be excluded."""
        sw = self._make_window(window_seconds=1)
        sw.record_failure(500.0)
        assert sw.failure_rate() == 1.0

        # Wait for window to expire
        time.sleep(1.1)
        # After expiry, rate should drop back
        rate = sw.failure_rate()
        assert rate == 0.0

    # ── Test 6: In-memory fallback ──
    def test_fallback_without_redis(self):
        """Should work with in-memory storage when no Redis."""
        sw = self._make_window(redis_client=None)
        sw.record_success(100.0)
        sw.record_failure(500.0)
        rate = sw.failure_rate()
        assert 0.45 <= rate <= 0.55  # ~0.50
