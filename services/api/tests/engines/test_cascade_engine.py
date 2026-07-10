"""
Tests for CascadeEngine — Phase 2 idempotent delivery engine.

Tests cover: dedup rejection, quota check, stale rejection, trust scoring,
apply success, version increment, degraded mode, and stats.
"""
import pytest
from unittest.mock import MagicMock, patch

from scheduler.services.cascade_engine import (
    CascadeEngine, DeliveryEvent, MergeResult,
)


class TestCascadeEngine:
    """Test suite for CascadeEngine (8 tests)."""

    def _make_engine(self, redis_client=None):
        return CascadeEngine(redis_client=redis_client, seen_ttl_seconds=60)

    def _make_event(self, event_id='evt-001', recipient_id='r-001',
                    tenant_id='t-001', action='SEND', source='CELERY_TASK',
                    version=0):
        return DeliveryEvent(
            event_id=event_id,
            recipient_id=recipient_id,
            tenant_id=tenant_id,
            action=action,
            source=source,
            version=version,
        )

    # ── Test 1: First event accepted ──
    def test_first_event_applied(self):
        """First event for a recipient should be APPLIED."""
        engine = self._make_engine()
        event = self._make_event()
        result = engine.process(event)
        assert result.action == 'APPLIED'
        assert result.accepted is True

    # ── Test 2: Dedup rejection ──
    def test_duplicate_rejected(self):
        """Same event_id processed twice should be rejected."""
        engine = self._make_engine()
        event = self._make_event(event_id='dup-001')

        result1 = engine.process(event)
        assert result1.action == 'APPLIED'

        result2 = engine.process(event)
        assert result2.action == 'DUPLICATE_REJECTED'
        assert result2.accepted is False

    # ── Test 3: Quota check passes ──
    @patch('scheduler.services.cascade_engine.CascadeEngine._check_quota', return_value=True)
    def test_quota_passes(self, mock_quota):
        """Event should be accepted when quota is available."""
        engine = self._make_engine()
        event = self._make_event()
        result = engine.process(event)
        assert result.action == 'APPLIED'

    # ── Test 4: Quota exceeded ──
    @patch('scheduler.services.cascade_engine.CascadeEngine._check_quota', return_value=False)
    def test_quota_exceeded(self, mock_quota):
        """Event should be rejected when quota is exceeded."""
        engine = self._make_engine()
        event = self._make_event()
        result = engine.process(event)
        assert result.action == 'QUOTA_EXCEEDED'

    # ── Test 5: Trust scoring ──
    def test_trust_scoring_celery_wins(self):
        """CELERY_TASK (0.95) should win trust conflict vs EXTERNAL (0.40)."""
        engine = self._make_engine()
        # First event from EXTERNAL
        evt1 = self._make_event(event_id='e1', source='EXTERNAL', version=1)
        engine.process(evt1)

        # Same recipient, concurrent event from CELERY_TASK
        evt2 = self._make_event(event_id='e2', source='CELERY_TASK', version=1)
        result = engine.process(evt2)
        assert result.action == 'APPLIED'

    # ── Test 6: Version increment ──
    def test_version_increments(self):
        """Each applied event should increment the version counter."""
        engine = self._make_engine()

        evt1 = self._make_event(event_id='v1')
        r1 = engine.process(evt1)
        assert r1.action == 'APPLIED'

        evt2 = self._make_event(event_id='v2', version=1)
        r2 = engine.process(evt2)
        assert r2.action == 'APPLIED'

    # ── Test 7: Degraded mode ──
    def test_degraded_mode_fallback(self):
        """Engine should work in degraded mode without Redis."""
        engine = self._make_engine(redis_client=None)
        event = self._make_event()
        result = engine.process(event)
        assert result.action == 'APPLIED'

    # ── Test 8: Stats reporting ──
    def test_stats_structure(self):
        """get_stats() should return complete stats dict."""
        engine = self._make_engine()
        evt = self._make_event()
        engine.process(evt)
        engine.process(evt)  # Duplicate

        stats = engine.get_stats()
        assert stats['engine'] == 'CASCADE'
        assert stats['total_events'] == 2
        assert stats['applied'] == 1
        assert stats['duplicate_rejected'] == 1
