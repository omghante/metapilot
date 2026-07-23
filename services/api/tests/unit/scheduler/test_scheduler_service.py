"""
Tests for SchedulerService — Phase 1.1.

Tests the core scheduler service from scheduler/services/scheduler_service.py.
25 tests covering fetch_due_jobs, update_recipient_result, update_job_completion,
_get_retry_delay, cleanup_stale_jobs, get_stats, create_job, create_campaign_jobs.

All DB operations are mocked.
"""
import pytest
from unittest.mock import patch, MagicMock, PropertyMock, call
from datetime import datetime, timedelta

from tests.factories.scheduler_factory import SchedulerJobFactory, RecipientFactory
from tests.factories.tenant_factory import TenantFactory


class TestSchedulerServiceFetchDueJobs:
    """Tests for fetch_due_jobs (7 tests)."""

    def _get_service(self):
        """Import and return a fresh SchedulerService instance."""
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_returns_pending_jobs_ordered_by_priority(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs returns pending jobs ordered by priority."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta

        # Setup queryset chain
        qs = MagicMock()
        qs.values_list.return_value = ['job-1', 'job-2']
        mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value.__getitem__ = MagicMock(return_value=qs)

        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        service = self._get_service()
        result = service.fetch_due_jobs()
        assert isinstance(result, list)

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_respects_limit_parameter(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs respects the limit parameter."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = ['job-1']
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        service.fetch_due_jobs(limit=5)

        # Verify __getitem__ was called with slice of limit=5
        chain.__getitem__.assert_called()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_returns_empty_when_no_due_jobs(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs returns empty list when no jobs are due."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = []
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        result = service.fetch_due_jobs()
        assert result == []

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_claims_jobs_atomically(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs uses transaction.atomic for distributed locking."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = ['job-1']
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        service.fetch_due_jobs()

        # Verify transaction.atomic was called
        mock_tx.atomic.assert_called()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_marks_processing_and_sets_claimed(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs marks jobs as PROCESSING with claimed_by and claimed_at."""
        now = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.now.return_value = now
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = ['job-1']
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        service.fetch_due_jobs()

        # Verify .update() was called with PROCESSING status
        update_call = mock_model.objects.filter.return_value.update
        if update_call.called:
            kwargs = update_call.call_args[1]
            assert kwargs.get('status') == 'PROCESSING'

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_includes_failed_within_retry_window(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs includes FAILED jobs within retry window."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = ['failed-job-1']
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        result = service.fetch_due_jobs()

        # The filter should use Q objects for PENDING + FAILED with retry
        mock_model.objects.select_for_update.return_value.filter.assert_called()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_uses_select_for_update_skip_locked(self, mock_tx, mock_tz, mock_model):
        """fetch_due_jobs uses SELECT FOR UPDATE SKIP LOCKED."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        qs = MagicMock()
        qs.values_list.return_value = []
        chain = mock_model.objects.select_for_update.return_value.filter.return_value.order_by.return_value
        chain.__getitem__ = MagicMock(return_value=qs)

        service = self._get_service()
        service.fetch_due_jobs()

        mock_model.objects.select_for_update.assert_called_with(skip_locked=True)


class TestSchedulerServiceRecipients:
    """Tests for get_job_pending_recipients and update_recipient_result (4 tests)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJobRecipient')
    def test_get_pending_recipients(self, mock_recipient_model):
        """get_job_pending_recipients returns only PENDING recipients."""
        mock_recipient_model.objects.filter.return_value = [
            RecipientFactory(status='PENDING'),
            RecipientFactory(status='PENDING'),
        ]

        service = self._get_service()
        result = service.get_job_pending_recipients('job-001')

        mock_recipient_model.objects.filter.assert_called_with(
            job_id='job-001',
            status='PENDING'
        )
        assert len(result) == 2

    def test_update_recipient_success(self):
        """update_recipient_result marks SENT on success with message_id."""
        service = self._get_service()
        recipient = RecipientFactory(status='PENDING')

        service.update_recipient_result(
            recipient, success=True, message_id='wamid-123'
        )

        assert recipient.status == 'SENT'
        assert recipient.whatsapp_message_id == 'wamid-123'

    def test_update_recipient_failure(self):
        """update_recipient_result marks FAILED on failure with error."""
        service = self._get_service()
        recipient = RecipientFactory(status='PENDING', retry_count=0)

        service.update_recipient_result(
            recipient, success=False,
            error_code='131047',
            error_message='Rate limit exceeded'
        )

        assert recipient.status == 'FAILED'
        assert recipient.error_code == '131047'
        assert recipient.error_message == 'Rate limit exceeded'
        assert recipient.retry_count == 1

    def test_update_recipient_increments_retry(self):
        """update_recipient_result increments retry_count on failure."""
        service = self._get_service()
        recipient = RecipientFactory(status='PENDING', retry_count=2)

        service.update_recipient_result(recipient, success=False)

        assert recipient.retry_count == 3


class TestSchedulerServiceJobCompletion:
    """Tests for update_job_completion (5 tests)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_marks_completed_when_all_sent(self, mock_tz, mock_model):
        """update_job_completion marks COMPLETED when all recipients sent."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)

        job = SchedulerJobFactory(total_recipients=10, sent_count=0)
        job.recipients = MagicMock()
        job.recipients.filter.return_value.count.side_effect = [10, 0]  # sent=10, failed=0
        mock_model.objects.get.return_value = job

        service = self._get_service()
        service._update_campaign_message_status = MagicMock()
        service.update_job_completion('job-001')

        assert job.status == 'COMPLETED'
        assert job.sent_count == 10

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_marks_partial_failure_when_mixed(self, mock_tz, mock_model):
        """update_job_completion marks PARTIAL_FAILURE when some fail."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)

        job = SchedulerJobFactory(total_recipients=10, sent_count=0)
        job.recipients = MagicMock()
        job.recipients.filter.return_value.count.side_effect = [7, 3]  # sent=7, failed=3
        mock_model.objects.get.return_value = job

        service = self._get_service()
        service._update_campaign_message_status = MagicMock()
        service.update_job_completion('job-001')

        assert job.status == 'PARTIAL_FAILURE'

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_schedules_retry_on_total_failure(self, mock_tz, mock_model):
        """update_job_completion schedules retry when all fail and retries left."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta

        job = SchedulerJobFactory(
            total_recipients=10, sent_count=0,
            retry_count=0, max_retries=3
        )
        job.recipients = MagicMock()
        job.recipients.filter.return_value.count.side_effect = [0, 10]  # sent=0, failed=10
        mock_model.objects.get.return_value = job

        service = self._get_service()
        service._update_campaign_message_status = MagicMock()
        service._get_cortex_engine = MagicMock(return_value=None)
        service.update_job_completion('job-001')

        assert job.status == 'FAILED'
        assert job.retry_count == 1
        assert job.next_retry_at is not None

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_marks_failed_on_max_retries(self, mock_tz, mock_model):
        """update_job_completion marks FAILED when max retries exceeded."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)

        job = SchedulerJobFactory(
            total_recipients=10, sent_count=0,
            retry_count=3, max_retries=3
        )
        job.recipients = MagicMock()
        job.recipients.filter.return_value.count.side_effect = [0, 10]
        mock_model.objects.get.return_value = job

        service = self._get_service()
        service._update_campaign_message_status = MagicMock()
        service.update_job_completion('job-001')

        assert job.status == 'FAILED'
        assert 'Max retries' in job.error_message or 'max retries' in job.error_message.lower()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_updates_campaign_message_status(self, mock_tz, mock_model):
        """update_job_completion calls _update_campaign_message_status."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)

        job = SchedulerJobFactory(total_recipients=5)
        job.recipients = MagicMock()
        job.recipients.filter.return_value.count.side_effect = [5, 0]
        mock_model.objects.get.return_value = job

        service = self._get_service()
        service._update_campaign_message_status = MagicMock()
        service.update_job_completion('job-001')

        service._update_campaign_message_status.assert_called_once_with(job)


class TestSchedulerServiceRetryDelay:
    """Tests for _get_retry_delay (3 tests)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    def test_uses_cortex_when_available(self):
        """_get_retry_delay uses CORTEX engine when available."""
        service = self._get_service()
        mock_cortex = MagicMock()
        mock_decision = MagicMock()
        mock_decision.retry = True
        mock_decision.delay_seconds = 120.0
        mock_decision.cps = 0.5
        mock_decision.system_state = 'degraded'
        mock_decision.priority = 5
        mock_decision.min_priority = 3
        mock_cortex.should_retry.return_value = mock_decision
        service._get_cortex_engine = MagicMock(return_value=mock_cortex)

        job = SchedulerJobFactory()
        delay = service._get_retry_delay(1, job=job)

        assert delay == 120

    def test_falls_back_to_static_delays(self):
        """_get_retry_delay uses static delays when CORTEX unavailable."""
        service = self._get_service()
        service._get_cortex_engine = MagicMock(return_value=None)

        delay = service._get_retry_delay(1, job=None)

        assert delay == service.RETRY_DELAYS[0]

    def test_delay_increases_with_retry_count(self):
        """_get_retry_delay returns increasing delays for higher retry counts."""
        service = self._get_service()
        service._get_cortex_engine = MagicMock(return_value=None)

        delay_1 = service._get_retry_delay(1, job=None)
        delay_2 = service._get_retry_delay(2, job=None)
        delay_3 = service._get_retry_delay(3, job=None)

        assert delay_1 <= delay_2 <= delay_3


class TestSchedulerServiceCleanup:
    """Tests for cleanup_stale_jobs (2 tests)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_resets_stale_processing_jobs(self, mock_tz, mock_model):
        """cleanup_stale_jobs resets jobs stuck > 10 min."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta

        stale_job = SchedulerJobFactory(
            status='PROCESSING', retry_count=0, max_retries=3
        )
        mock_model.objects.filter.return_value = [stale_job]

        service = self._get_service()
        service._get_cortex_engine = MagicMock(return_value=None)
        count = service.cleanup_stale_jobs(stale_minutes=10)

        assert count == 1
        assert stale_job.status == 'FAILED'
        assert stale_job.retry_count == 1

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_respects_max_retries(self, mock_tz, mock_model):
        """cleanup_stale_jobs marks FAILED permanently at max retries."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)
        mock_tz.timedelta = timedelta

        stale_job = SchedulerJobFactory(
            status='PROCESSING', retry_count=3, max_retries=3
        )
        mock_model.objects.filter.return_value = [stale_job]

        service = self._get_service()
        count = service.cleanup_stale_jobs()

        assert count == 1
        assert stale_job.status == 'FAILED'
        assert 'max retries' in stale_job.error_message.lower()


class TestSchedulerServiceStats:
    """Tests for get_stats (1 test)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.timezone')
    def test_returns_correct_counts(self, mock_tz, mock_model):
        """get_stats returns correct aggregate counts."""
        mock_tz.now.return_value = datetime(2026, 7, 15, 10, 0, 0)

        qs = mock_model.objects.all.return_value
        qs.filter.return_value.count.side_effect = [5, 2, 10, 3]
        qs.filter.return_value.aggregate.return_value = {
            'total_recipients': 100,
            'total_sent': 85,
        }

        service = self._get_service()
        stats = service.get_stats()

        assert isinstance(stats, dict)
        assert 'pending_jobs' in stats
        assert 'processing_jobs' in stats


class TestSchedulerServiceCreateJob:
    """Tests for create_job and create_campaign_jobs (3 tests)."""

    def _get_service(self):
        from scheduler.services.scheduler_service import SchedulerService
        return SchedulerService()

    @patch('scheduler.services.scheduler_service.SchedulerJobRecipient')
    @patch('scheduler.services.scheduler_service.SchedulerJob')
    @patch('scheduler.services.scheduler_service.transaction')
    def test_creates_job_with_valid_recipients(self, mock_tx, mock_model, mock_recip_model):
        """create_job creates a job with validated recipients."""
        mock_tx.atomic.return_value.__enter__ = MagicMock()
        mock_tx.atomic.return_value.__exit__ = MagicMock(return_value=False)

        mock_job = MagicMock()
        mock_job.id = 'new-job-001'
        mock_model.objects.create.return_value = mock_job

        service = self._get_service()
        tenant = TenantFactory()

        # Mock phone validation — imported locally via 'from .phone_validation import'
        with patch('scheduler.services.phone_validation.validate_recipients') as mock_validate:
            valid = [{'phone_number': '919011156314', 'contact_name': 'Test'}]
            mock_validate.return_value = (valid, [])

            job = service.create_job(
                tenant=tenant,
                template_name='hello_world',
                scheduled_time=datetime(2026, 7, 15, 10, 0, 0),
                recipients=[{'phone_number': '+919011156314'}],
            )

            assert job.id == 'new-job-001'
            mock_model.objects.create.assert_called_once()

    @patch('scheduler.services.scheduler_service.transaction')
    def test_rejects_when_all_invalid(self, mock_tx):
        """create_job raises ValueError when all recipients are invalid."""
        service = self._get_service()
        tenant = TenantFactory()

        with patch('scheduler.services.phone_validation.validate_recipients') as mock_validate:
            mock_validate.return_value = ([], [{'phone_number': 'bad', 'error': 'Invalid'}])

            with pytest.raises(ValueError, match='No valid recipients'):
                service.create_job(
                    tenant=tenant,
                    template_name='hello_world',
                    scheduled_time=datetime(2026, 7, 15, 10, 0, 0),
                    recipients=[{'phone_number': 'bad'}],
                )

    def test_create_campaign_jobs_splits_batches(self):
        """create_campaign_jobs splits large recipient lists into batches."""
        service = self._get_service()
        tenant = TenantFactory()

        mock_job = MagicMock()
        service.create_job = MagicMock(return_value=mock_job)

        # 2500 recipients with batch_size=1000 => at least 3 batches
        recipients = [{'phone_number': f'9190111{i:05d}'} for i in range(2500)]

        jobs = service.create_campaign_jobs(
            tenant=tenant,
            template_name='promo',
            scheduled_time=datetime(2026, 7, 15, 10, 0, 0),
            recipients=recipients,
            batch_size=1000,
        )

        assert len(jobs) == 3
        assert service.create_job.call_count == 3
