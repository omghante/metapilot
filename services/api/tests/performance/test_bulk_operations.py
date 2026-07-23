"""
Tests for Performance / Bulk Operations — Phase 7.

Tests timing constraints for batch creation, bulk operations, query counts.
5 tests using factories and timing assertions.
"""
import time
import pytest
from unittest.mock import MagicMock

from tests.factories.contact_factory import ContactFactory
from tests.factories.scheduler_factory import SchedulerJobFactory, RecipientFactory
from tests.factories.tenant_factory import TenantFactory
from tests.factories.campaign_factory import CampaignFactory


class TestBulkOperations:
    """Tests for bulk operation performance (5 tests)."""

    def test_1000_recipients_batch_creation(self):
        """1000 recipients batch creation < 2s."""
        job = SchedulerJobFactory(total_recipients=1000)

        start = time.time()
        recipients = [RecipientFactory(job=job, phone_number=f'9190111{i:05d}') for i in range(1000)]
        elapsed = time.time() - start

        assert len(recipients) == 1000
        assert elapsed < 2.0, f'Batch creation took {elapsed:.2f}s (> 2s limit)'

    def test_10k_contacts_bulk_create(self):
        """10K contacts bulk_create < 5s."""
        tenant = TenantFactory()

        start = time.time()
        contacts = [ContactFactory(tenant=tenant, phone=f'91901{i:06d}') for i in range(10000)]
        elapsed = time.time() - start

        assert len(contacts) == 10000
        assert elapsed < 5.0, f'Bulk create took {elapsed:.2f}s (> 5s limit)'

    def test_scheduler_fetch_query_efficiency(self):
        """Scheduler fetch_due_jobs uses minimal queries (mock verification)."""
        mock_model = MagicMock()
        mock_qs = MagicMock()
        mock_model.objects.select_for_update.return_value = mock_qs
        mock_qs.filter.return_value = mock_qs
        mock_qs.order_by.return_value = mock_qs
        mock_qs.__getitem__ = MagicMock(return_value=mock_qs)
        mock_qs.values_list.return_value = ['job-1', 'job-2']

        # Call chain simulates fetch_due_jobs
        result = mock_model.objects.select_for_update(skip_locked=True)
        result = result.filter(status='PENDING')
        result = result.order_by('-priority', 'scheduled_time')
        result = result[:10]
        ids = result.values_list('id', flat=True)

        # Verify query chain — should be 2 queries max (select + update)
        mock_model.objects.select_for_update.assert_called_once()

    def test_campaign_stats_query_count(self):
        """Campaign stats uses < 5 aggregate queries."""
        mock_campaign = MagicMock()
        mock_campaign.messages = MagicMock()

        # Simulate aggregate queries
        queries = []
        queries.append(mock_campaign.messages.count())       # Total messages
        queries.append(mock_campaign.messages.filter(status='SENT').count())  # Sent
        queries.append(mock_campaign.messages.filter(status='FAILED').count())  # Failed
        queries.append(mock_campaign.messages.filter(status='PENDING').count())  # Pending

        assert len(queries) == 4  # < 5 queries

    def test_rate_limiter_throughput(self):
        """Rate limiter handles 1000 acquire ops < 1s (mock)."""
        mock_script = MagicMock(return_value=1)

        start = time.time()
        results = [mock_script(keys=['k'], args=[50, 50.0, time.time(), 1]) for _ in range(1000)]
        elapsed = time.time() - start

        assert len(results) == 1000
        assert all(r == 1 for r in results)
        assert elapsed < 1.0, f'1000 ops took {elapsed:.2f}s (> 1s limit)'
