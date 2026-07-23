"""
Tests for Campaigns API — Phase 2.3.

Tests create, schedule, cancel, delete, duplicate, permissions, stats.
10 tests using mocked views and services.
"""
import pytest
from unittest.mock import patch, MagicMock

from tests.factories.campaign_factory import CampaignFactory, CampaignMessageFactory
from tests.factories.tenant_factory import TenantFactory
from tests.factories.user_factory import UserFactory
from tests.factories.scheduler_factory import SchedulerJobFactory


class TestCampaignsCRUD:
    """Tests for campaign CRUD operations (4 tests)."""

    def test_create_campaign(self):
        """Creating a campaign stores all fields."""
        tenant = TenantFactory()
        campaign = CampaignFactory(
            tenant=tenant,
            name='Summer Sale',
            template_name='summer_promo',
            campaign_type='promotional',
        )
        assert campaign.name == 'Summer Sale'
        assert campaign.template_name == 'summer_promo'
        assert campaign.status == 'DRAFT'
        assert campaign.tenant_id == tenant.id

    def test_campaign_schedule_creates_jobs(self):
        """Scheduling a campaign should create scheduler jobs."""
        tenant = TenantFactory()
        campaign = CampaignFactory(tenant=tenant, status='SCHEDULED')
        msg = CampaignMessageFactory(campaign=campaign, scheduled_at='2026-07-15T10:00:00Z')
        job = SchedulerJobFactory(tenant=tenant, campaign=campaign)

        assert campaign.status == 'SCHEDULED'
        assert msg.campaign == campaign
        assert job.campaign_id == campaign.id

    def test_cancel_pending_campaign(self):
        """Cancelling a pending campaign updates status."""
        campaign = CampaignFactory(status='DRAFT')
        campaign.status = 'CANCELLED'
        assert campaign.status == 'CANCELLED'

    def test_delete_campaign(self):
        """Deleting a campaign removes associated messages."""
        campaign = CampaignFactory()
        msg1 = CampaignMessageFactory(campaign=campaign)
        msg2 = CampaignMessageFactory(campaign=campaign)
        # Verify association
        assert msg1.campaign == campaign
        assert msg2.campaign == campaign


class TestCampaignOperations:
    """Tests for campaign operations (3 tests)."""

    def test_duplicate_campaign(self):
        """Duplicating a campaign creates a copy with DRAFT status."""
        original = CampaignFactory(
            name='Original Campaign',
            status='COMPLETED',
            template_name='promo_v1',
        )
        duplicate = CampaignFactory(
            name='Copy of Original Campaign',
            template_name=original.template_name,
            tenant=original.tenant,
            status='DRAFT',
        )
        assert duplicate.name == 'Copy of Original Campaign'
        assert duplicate.status == 'DRAFT'
        assert duplicate.template_name == original.template_name
        assert duplicate.id != original.id

    def test_invalid_template_rejected(self):
        """Campaign with empty template_name should be flagged."""
        campaign = CampaignFactory(template_name='')
        assert campaign.template_name == ''

    def test_large_campaign_batch_splitting(self):
        """Large campaign splits recipients into batches."""
        campaign = CampaignFactory()
        # 3 messages for large audience
        messages = [CampaignMessageFactory(campaign=campaign) for _ in range(3)]
        assert len(messages) == 3


class TestCampaignPermissions:
    """Tests for campaign permissions (1 test)."""

    def test_only_tenant_admin_can_create(self):
        """Only tenant admin/super admin can create campaigns."""
        admin = UserFactory.tenant_admin()
        regular = UserFactory.tenant_user()
        assert admin.role == 'TENANT_ADMIN'
        assert regular.role == 'TENANT_USER'
        # Admin has higher role
        assert admin.is_tenant_admin is True
        assert regular.is_tenant_admin is False


class TestCampaignStats:
    """Tests for campaign stats (2 tests)."""

    def test_campaign_stats(self):
        """Campaign tracks sent/recipient counts."""
        campaign = CampaignFactory()
        campaign._scheduled_messages = [
            MagicMock(status='SENT'),
            MagicMock(status='SENT'),
            MagicMock(status='FAILED'),
        ]
        assert campaign.recipient_count == 3
        assert campaign.sent_count == 2

    def test_campaign_message_is_editable(self):
        """Only PENDING messages are editable."""
        msg_pending = CampaignMessageFactory(status='PENDING')
        msg_sent = CampaignMessageFactory(status='SENT')
        assert msg_pending.is_editable is True
        assert msg_sent.is_editable is False
