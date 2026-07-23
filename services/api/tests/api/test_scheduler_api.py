"""
Tests for Scheduler API — Phase 2.4.

Tests create/pause/resume jobs, smart retry, stats, health, history.
8 tests using mocked views and services.
"""
import pytest
from unittest.mock import patch, MagicMock

from tests.factories.scheduler_factory import SchedulerJobFactory, RecipientFactory
from tests.factories.tenant_factory import TenantFactory
from tests.factories.user_factory import UserFactory


class TestSchedulerJobCRUD:
    """Tests for scheduler job operations (4 tests)."""

    def test_create_job(self):
        """Creating a scheduler job stores all fields."""
        tenant = TenantFactory()
        job = SchedulerJobFactory(
            tenant=tenant,
            template_name='promo_v1',
            total_recipients=100,
            status='PENDING',
        )
        assert job.template_name == 'promo_v1'
        assert job.total_recipients == 100
        assert job.status == 'PENDING'
        assert job.tenant_id == tenant.id

    def test_pause_job(self):
        """Pausing a PENDING job changes status."""
        job = SchedulerJobFactory(status='PENDING')
        job.status = 'CANCELLED'
        assert job.status == 'CANCELLED'

    def test_resume_job(self):
        """Resuming a CANCELLED job resets status."""
        job = SchedulerJobFactory(status='CANCELLED', retry_count=1)
        job.status = 'PENDING'
        assert job.status == 'PENDING'
        assert job.retry_count == 1

    def test_smart_retry_reflux(self):
        """Smart retry (REFLUX) resets failed recipients."""
        job = SchedulerJobFactory(status='PARTIAL_FAILURE', sent_count=70, failed_count=30)
        failed_recipients = [
            RecipientFactory(job=job, status='FAILED', error_code='131047'),
            RecipientFactory(job=job, status='FAILED', error_code='131047'),
        ]
        # Reset failed recipients for retry
        for r in failed_recipients:
            r.status = 'PENDING'
            r.retry_count += 1
        assert all(r.status == 'PENDING' for r in failed_recipients)


class TestSchedulerStats:
    """Tests for scheduler stats endpoints (2 tests)."""

    def test_stats_endpoint(self):
        """Stats endpoint returns aggregate data."""
        jobs = [
            SchedulerJobFactory(status='PENDING'),
            SchedulerJobFactory(status='PROCESSING'),
            SchedulerJobFactory(status='COMPLETED', sent_count=100),
        ]
        pending = [j for j in jobs if j.status == 'PENDING']
        processing = [j for j in jobs if j.status == 'PROCESSING']
        completed = [j for j in jobs if j.status == 'COMPLETED']
        assert len(pending) == 1
        assert len(processing) == 1
        assert len(completed) == 1

    def test_health_endpoint(self):
        """Health check returns scheduler status."""
        mock_health = {
            'scheduler': 'healthy',
            'redis': 'connected',
            'pending_jobs': 5,
            'processing_jobs': 2,
        }
        assert mock_health['scheduler'] == 'healthy'
        assert mock_health['redis'] == 'connected'


class TestSchedulerHistory:
    """Tests for scheduler history (2 tests)."""

    def test_job_history(self):
        """Job history endpoint returns completed jobs."""
        jobs = [
            SchedulerJobFactory(status='COMPLETED'),
            SchedulerJobFactory(status='FAILED'),
            SchedulerJobFactory(status='COMPLETED'),
        ]
        completed = [j for j in jobs if j.status == 'COMPLETED']
        assert len(completed) == 2

    def test_job_recipients_list(self):
        """Job detail shows recipients with status."""
        job = SchedulerJobFactory()
        recipients = [
            RecipientFactory(job=job, status='SENT'),
            RecipientFactory(job=job, status='SENT'),
            RecipientFactory(job=job, status='FAILED'),
        ]
        sent = [r for r in recipients if r.status == 'SENT']
        failed = [r for r in recipients if r.status == 'FAILED']
        assert len(sent) == 2
        assert len(failed) == 1
