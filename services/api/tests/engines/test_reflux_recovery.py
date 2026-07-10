"""
Tests for SelectiveRecoveryEngine (REFLUX) — Phase 3.

Tests cover: full recovery, selective recovery, receipt cross-check,
reduction calculation, and correctness verification.
"""
import pytest
from unittest.mock import MagicMock, patch, PropertyMock
from dataclasses import dataclass

from scheduler.services.reflux_recovery import (
    SelectiveRecoveryEngine, RecoveryPlan,
)


@dataclass
class MockRecipient:
    """Minimal mock of SchedulerJobRecipient."""
    id: str
    phone_number: str
    status: str
    retry_count: int = 0
    job_id: str = 'job-001'


class TestRefluxRecovery:
    """Test suite for SelectiveRecoveryEngine (5 tests)."""

    def _make_engine(self):
        return SelectiveRecoveryEngine()

    def _make_job(self, recipients):
        job = MagicMock()
        job.id = 'job-001'
        job.recipients.all.return_value = recipients
        return job

    # ── Test 1: All failed → full recovery ──
    def test_full_recovery(self):
        """If all recipients failed, recovery_count == total."""
        engine = self._make_engine()
        recipients = [
            MockRecipient(id=f'r{i}', phone_number=f'+91900000000{i}', status='FAILED')
            for i in range(5)
        ]
        job = self._make_job(recipients)
        plan = engine.recover(job)

        assert plan.total_recipients == 5
        assert plan.recovery_count == 5
        assert plan.skip_count == 0
        assert plan.reduction_percent == 0.0
        assert plan.has_work is True

    # ── Test 2: All sent → zero recovery ──
    def test_all_sent_no_recovery(self):
        """If all recipients sent, no recovery needed."""
        engine = self._make_engine()
        recipients = [
            MockRecipient(id=f'r{i}', phone_number=f'+91900000000{i}', status='SENT')
            for i in range(5)
        ]
        job = self._make_job(recipients)
        plan = engine.recover(job)

        assert plan.total_recipients == 5
        assert plan.recovery_count == 0
        assert plan.skip_count == 5
        assert plan.reduction_percent == 100.0
        assert plan.has_work is False

    # ── Test 3: Selective recovery ──
    def test_selective_recovery(self):
        """Mixed results should produce selective recovery plan."""
        engine = self._make_engine()
        recipients = [
            MockRecipient(id='r1', phone_number='+919000000001', status='SENT'),
            MockRecipient(id='r2', phone_number='+919000000002', status='SENT'),
            MockRecipient(id='r3', phone_number='+919000000003', status='SENT'),
            MockRecipient(id='r4', phone_number='+919000000004', status='FAILED'),
            MockRecipient(id='r5', phone_number='+919000000005', status='PENDING'),
        ]
        job = self._make_job(recipients)
        plan = engine.recover(job)

        assert plan.total_recipients == 5
        assert plan.skip_count == 3  # 3 already SENT
        assert plan.recovery_count == 2  # 1 FAILED + 1 PENDING
        assert plan.reduction_percent == 60.0  # 3/5 = 60% saved

    # ── Test 4: Empty job ──
    def test_empty_job(self):
        """Empty job should produce zero-work plan."""
        engine = self._make_engine()
        job = self._make_job([])
        plan = engine.recover(job)

        assert plan.total_recipients == 0
        assert plan.recovery_count == 0
        assert plan.has_work is False

    # ── Test 5: Stats tracking ──
    def test_stats_accumulation(self):
        """Stats should accumulate across multiple recoveries."""
        engine = self._make_engine()

        # Recovery 1: 3 sent, 2 failed
        r1 = [
            MockRecipient(id='a1', phone_number='+91001', status='SENT'),
            MockRecipient(id='a2', phone_number='+91002', status='SENT'),
            MockRecipient(id='a3', phone_number='+91003', status='SENT'),
            MockRecipient(id='a4', phone_number='+91004', status='FAILED'),
            MockRecipient(id='a5', phone_number='+91005', status='FAILED'),
        ]
        engine.recover(self._make_job(r1))

        # Recovery 2: all failed
        r2 = [
            MockRecipient(id='b1', phone_number='+91006', status='FAILED'),
            MockRecipient(id='b2', phone_number='+91007', status='FAILED'),
        ]
        engine.recover(self._make_job(r2))

        stats = engine.get_stats()
        assert stats['engine'] == 'REFLUX'
        assert stats['total_recoveries'] == 2
        assert stats['total_recipients_analyzed'] == 7
        assert stats['total_skipped'] == 3
        assert stats['total_recovered'] == 4
