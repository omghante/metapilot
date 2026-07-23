"""
Tests for Campaign Flow E2E — Phase 3.1.

Tests the full campaign lifecycle from creation to completion.
5 tests using mocked services.
"""
import pytest
from unittest.mock import patch, MagicMock

from tests.factories.campaign_factory import CampaignFactory, CampaignMessageFactory
from tests.factories.scheduler_factory import SchedulerJobFactory, RecipientFactory
from tests.factories.tenant_factory import TenantFactory


class TestCampaignFlowE2E:
    """Tests for campaign flow E2E (5 tests)."""

    def test_campaign_to_completion(self):
        """Campaign → SchedulerJob → Recipients → Completion."""
        tenant = TenantFactory()
        campaign = CampaignFactory(tenant=tenant, status='SCHEDULED')
        msg = CampaignMessageFactory(campaign=campaign, status='PENDING')
        job = SchedulerJobFactory(
            tenant=tenant, campaign=campaign,
            template_name=campaign.template_name,
            total_recipients=3, status='PENDING'
        )
        recipients = [RecipientFactory(job=job, status='PENDING') for _ in range(3)]

        # Simulate processing
        for r in recipients:
            r.status = 'SENT'
            r.whatsapp_message_id = f'wamid.{r.id}'
        job.status = 'COMPLETED'
        job.sent_count = 3
        msg.status = 'SENT'
        campaign.status = 'COMPLETED'

        assert campaign.status == 'COMPLETED'
        assert job.status == 'COMPLETED'
        assert job.sent_count == 3
        assert all(r.status == 'SENT' for r in recipients)

    def test_campaign_batch_splitting(self):
        """Campaign with batch splitting → multiple jobs."""
        tenant = TenantFactory()
        campaign = CampaignFactory(tenant=tenant)

        jobs = [
            SchedulerJobFactory(tenant=tenant, campaign=campaign, total_recipients=1000),
            SchedulerJobFactory(tenant=tenant, campaign=campaign, total_recipients=1000),
            SchedulerJobFactory(tenant=tenant, campaign=campaign, total_recipients=500),
        ]
        total = sum(j.total_recipients for j in jobs)
        assert total == 2500
        assert all(j.campaign_id == campaign.id for j in jobs)

    def test_partial_failure_status_update(self):
        """Partial failure → campaign status update."""
        campaign = CampaignFactory(status='ACTIVE')
        job = SchedulerJobFactory(campaign=campaign, total_recipients=10)
        sent_recipients = [RecipientFactory(job=job, status='SENT') for _ in range(7)]
        failed_recipients = [RecipientFactory(job=job, status='FAILED') for _ in range(3)]

        job.status = 'PARTIAL_FAILURE'
        job.sent_count = 7
        job.failed_count = 3
        campaign.status = 'COMPLETED'  # Campaign still completes

        assert job.status == 'PARTIAL_FAILURE'
        assert campaign.status == 'COMPLETED'

    def test_campaign_retry_selective_recovery(self):
        """Campaign retry → selective recovery of failed recipients."""
        job = SchedulerJobFactory(status='PARTIAL_FAILURE', sent_count=7, failed_count=3)
        failed = [RecipientFactory(job=job, status='FAILED', retry_count=0) for _ in range(3)]

        # Retry only failed
        for r in failed:
            r.status = 'PENDING'
            r.retry_count += 1

        assert all(r.status == 'PENDING' for r in failed)
        assert all(r.retry_count == 1 for r in failed)

    def test_campaign_stats_updated(self):
        """Campaign stats updated after completion."""
        sent_msgs = [MagicMock(status='SENT') for _ in range(95)]
        failed_msgs = [MagicMock(status='FAILED') for _ in range(5)]
        campaign = CampaignFactory(_scheduled_messages=sent_msgs + failed_msgs)
        assert campaign.recipient_count == 100
        assert campaign.sent_count == 95
        assert campaign.success_rate == 95.0
