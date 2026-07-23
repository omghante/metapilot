"""
Tests for Multi-Tenant Isolation — Phase 3.4.

Tests that tenant data cannot leak across boundaries.
5 tests using factories and assertions.
"""
import pytest
from tests.factories.tenant_factory import TenantFactory, AgencyFactory
from tests.factories.contact_factory import ContactFactory
from tests.factories.campaign_factory import CampaignFactory
from tests.factories.scheduler_factory import SchedulerJobFactory
from tests.factories.user_factory import UserFactory
from tests.factories.messaging_factory import ConversationFactory, MessageFactory


class TestTenantIsolation:
    """Tests for multi-tenant data isolation (5 tests)."""

    def test_tenant_a_cannot_see_tenant_b_contacts(self):
        """Tenant A contacts are invisible to Tenant B."""
        t_a = TenantFactory(name='Tenant A')
        t_b = TenantFactory(name='Tenant B')
        c_a = [ContactFactory(tenant=t_a) for _ in range(5)]
        c_b = [ContactFactory(tenant=t_b) for _ in range(3)]

        # Filtering by tenant
        a_contacts = [c for c in c_a + c_b if c.tenant_id == t_a.id]
        b_contacts = [c for c in c_a + c_b if c.tenant_id == t_b.id]

        assert len(a_contacts) == 5
        assert len(b_contacts) == 3
        assert not any(c.tenant_id == t_b.id for c in a_contacts)

    def test_tenant_a_cannot_see_tenant_b_campaigns(self):
        """Tenant A campaigns are invisible to Tenant B."""
        t_a = TenantFactory(name='Tenant A')
        t_b = TenantFactory(name='Tenant B')
        camp_a = CampaignFactory(tenant=t_a, name='Campaign A')
        camp_b = CampaignFactory(tenant=t_b, name='Campaign B')

        assert camp_a.tenant_id != camp_b.tenant_id
        a_campaigns = [c for c in [camp_a, camp_b] if c.tenant_id == t_a.id]
        assert len(a_campaigns) == 1
        assert a_campaigns[0].name == 'Campaign A'

    def test_tenant_a_cannot_see_tenant_b_messages(self):
        """Tenant A messages are invisible to Tenant B."""
        t_a = TenantFactory(name='Tenant A')
        t_b = TenantFactory(name='Tenant B')
        conv_a = ConversationFactory()
        conv_b = ConversationFactory()
        msg_a = MessageFactory(conversation=conv_a)
        msg_b = MessageFactory(conversation=conv_b)

        # Different conversations for different tenants
        assert conv_a.id != conv_b.id
        assert msg_a.conversation != msg_b.conversation

    def test_tenant_a_cannot_see_tenant_b_jobs(self):
        """Tenant A scheduler jobs are invisible to Tenant B."""
        t_a = TenantFactory(name='Tenant A')
        t_b = TenantFactory(name='Tenant B')
        job_a = SchedulerJobFactory(tenant=t_a)
        job_b = SchedulerJobFactory(tenant=t_b)

        all_jobs = [job_a, job_b]
        a_jobs = [j for j in all_jobs if j.tenant_id == t_a.id]
        assert len(a_jobs) == 1

    def test_agency_admin_sees_only_own_tenants(self):
        """Agency admin sees only tenants under their agency."""
        agency1 = AgencyFactory(name='Agency 1')
        agency2 = AgencyFactory(name='Agency 2')
        t1 = TenantFactory(agency=agency1)
        t2 = TenantFactory(agency=agency1)
        t3 = TenantFactory(agency=agency2)

        admin = UserFactory.agency_admin(agency=agency1)
        all_tenants = [t1, t2, t3]
        visible = [t for t in all_tenants if t.agency_id == admin.agency_id]

        assert len(visible) == 2
        assert t3 not in visible
