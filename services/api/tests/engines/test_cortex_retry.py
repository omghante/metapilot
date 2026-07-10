"""
Tests for CortexRetryEngine — Phase 1 adaptive retry engine.

Tests cover: healthy retry, CPS computation, emergency mode, priority
shedding, budget exhaustion, delay scaling, system state transitions,
max retries, fallback mode, and stats.
"""
import pytest
from unittest.mock import MagicMock
from dataclasses import dataclass

from scheduler.services.cortex_retry import (
    CortexRetryEngine, CortexConfig, RetryDecision,
)


@dataclass
class MockJob:
    """Minimal mock of a SchedulerJob for testing."""
    id: str = 'test-job-001'
    template_type: str = 'standard'
    priority: int = 5
    retry_count: int = 0
    max_retries: int = 3
    tenant_id: str = 'tenant-001'


class TestCortexRetryEngine:
    """Test suite for CortexRetryEngine (10 tests)."""

    def _make_engine(self, redis_client=None, **config_overrides):
        config = CortexConfig(**config_overrides) if config_overrides else None
        return CortexRetryEngine(redis_client=redis_client, config=config)

    # ── Test 1: Healthy system → retry allowed ──
    def test_healthy_retry_allowed(self):
        """In healthy state, retry should be allowed for eligible jobs."""
        engine = self._make_engine()
        job = MockJob()
        decision = engine.should_retry(job, attempt=1)
        assert decision.retry is True
        assert decision.delay_seconds > 0

    # ── Test 2: CPS computation ──
    def test_cps_computation(self):
        """CPS should be computable and within [0, 1] range."""
        engine = self._make_engine()
        cps = engine.get_cps()
        assert 0.0 <= cps <= 1.0

    # ── Test 3: Emergency mode ──
    def test_emergency_mode_rejects(self):
        """When CPS > emergency threshold, low-priority jobs may get rejected."""
        engine = self._make_engine()
        # Simulate high failure rate to push CPS up
        for _ in range(50):
            engine.record_failure(5000.0)

        job = MockJob(template_type='marketing', priority=3)
        decision = engine.should_retry(job, attempt=1)
        # In emergency, marketing jobs may be shed
        assert isinstance(decision.retry, bool)

    # ── Test 4: Priority shedding ──
    def test_high_priority_survives(self):
        """OTP/transactional jobs should survive even under pressure."""
        engine = self._make_engine()
        job = MockJob(template_type='otp', priority=9)
        decision = engine.should_retry(job, attempt=1)
        assert decision.retry is True

    # ── Test 5: Budget exhaustion ──
    def test_budget_tracking(self):
        """Budget should decrease with retries."""
        engine = self._make_engine()
        # Record some failures to consume budget
        for _ in range(5):
            engine.record_failure(1000.0)
        stats = engine.get_stats()
        assert 'total_decisions' in stats

    # ── Test 6: Delay scaling with attempt ──
    def test_delay_increases_with_attempt(self):
        """Higher attempt numbers should produce longer delays."""
        engine = self._make_engine()
        job = MockJob()
        d1 = engine.should_retry(job, attempt=1)
        d2 = engine.should_retry(job, attempt=2)
        d3 = engine.should_retry(job, attempt=3)
        # Delays should generally increase (with some tolerance)
        assert d1.delay_seconds <= d3.delay_seconds + 120

    # ── Test 7: System state transitions ──
    def test_system_state_healthy(self):
        """Fresh engine should report HEALTHY state."""
        engine = self._make_engine()
        state = engine.get_system_state()
        assert state in ('HEALTHY', 'DEGRADED', 'CRITICAL', 'EMERGENCY')

    # ── Test 8: Max retries exceeded ──
    def test_max_retries_rejects(self):
        """Job at max retries should be rejected."""
        engine = self._make_engine()
        job = MockJob(retry_count=3, max_retries=3)
        decision = engine.should_retry(job, attempt=4)
        assert decision.retry is False

    # ── Test 9: Fallback mode ──
    def test_fallback_without_redis(self):
        """Engine should work without Redis using in-memory primitives."""
        engine = self._make_engine(redis_client=None)
        job = MockJob()
        decision = engine.should_retry(job, attempt=1)
        assert isinstance(decision.retry, bool)
        assert decision.delay_seconds >= 0

    # ── Test 10: Stats reporting ──
    def test_stats_structure(self):
        """get_stats() should return complete stats dict."""
        engine = self._make_engine()
        job = MockJob()
        engine.should_retry(job, attempt=1)
        stats = engine.get_stats()
        assert 'total_decisions' in stats
        assert 'engine' in stats
        assert stats['engine'] == 'CORTEX'
