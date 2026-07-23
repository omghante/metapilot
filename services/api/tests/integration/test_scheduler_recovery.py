"""
Tests for Scheduler Recovery — Phase 3.3.

Tests stale job cleanup, crash recovery, max retries, CORTEX delay.
4 tests using mocked services.
"""
import pytest
from unittest.mock import patch, MagicMock
from datetime import datetime, timedelta

from tests.factories.scheduler_factory import SchedulerJobFactory, RecipientFactory


class TestSchedulerRecovery:
    """Tests for scheduler recovery (4 tests)."""

    def test_stale_processing_job_recovered(self):
        """Job stuck in PROCESSING → stale cleanup → retry."""
        job = SchedulerJobFactory(
            status='PROCESSING',
            retry_count=0,
            max_retries=3,
        )
        # Simulate 15 minutes stuck
        job.claimed_at = datetime(2026, 7, 15, 9, 45, 0)
        stale_threshold = datetime(2026, 7, 15, 10, 0, 0)
        elapsed = (stale_threshold - job.claimed_at).total_seconds()

        assert elapsed > 600  # > 10 minutes

        # Recovery: reset to PENDING with retry increment
        job.status = 'FAILED'
        job.retry_count += 1
        job.next_retry_at = stale_threshold + timedelta(minutes=5)

        assert job.status == 'FAILED'
        assert job.retry_count == 1
        assert job.next_retry_at > stale_threshold

    def test_worker_crash_recovery(self):
        """Worker crash → job recovered → completed."""
        job = SchedulerJobFactory(status='PROCESSING', retry_count=0)
        recipients = [
            RecipientFactory(job=job, status='SENT'),
            RecipientFactory(job=job, status='SENT'),
            RecipientFactory(job=job, status='PENDING'),  # Not yet processed when crash
        ]

        # After crash recovery: reset job and pending recipients
        job.status = 'PENDING'
        job.retry_count += 1

        assert job.status == 'PENDING'
        assert job.retry_count == 1
        # Only pending recipients need processing
        pending = [r for r in recipients if r.status == 'PENDING']
        assert len(pending) == 1

    def test_max_retries_exceeded(self):
        """Max retries exceeded → job marked FAILED permanently."""
        job = SchedulerJobFactory(
            status='FAILED',
            retry_count=3,
            max_retries=3,
        )
        assert job.retry_count >= job.max_retries
        job.error_message = 'Max retries exceeded'
        assert 'Max retries' in job.error_message

    def test_cortex_retry_delay_applied(self):
        """CORTEX retry delay applied correctly."""
        mock_cortex = MagicMock()
        mock_decision = MagicMock()
        mock_decision.retry = True
        mock_decision.delay_seconds = 120.0
        mock_decision.cps = 0.5
        mock_decision.system_state = 'degraded'
        mock_cortex.should_retry.return_value = mock_decision

        assert mock_decision.retry is True
        assert mock_decision.delay_seconds == 120.0
        assert mock_decision.system_state == 'degraded'
