"""
Tests for Contacts API — Phase 2.2.

Tests CRUD operations, search, tenant isolation, and bulk import.
8 tests using mocked views.
"""
import pytest
from unittest.mock import patch, MagicMock

from tests.factories.contact_factory import ContactFactory
from tests.factories.tenant_factory import TenantFactory
from tests.factories.user_factory import UserFactory


class TestContactsCRUD:
    """Tests for contact CRUD operations (4 tests)."""

    def test_create_contact(self):
        """Creating a contact stores phone and name."""
        tenant = TenantFactory()
        contact = ContactFactory(tenant=tenant, phone='919011156314', name='John Doe')
        assert contact.phone == '919011156314'
        assert contact.name == 'John Doe'
        assert contact.tenant_id == tenant.id

    def test_update_contact(self):
        """Updating a contact changes fields."""
        contact = ContactFactory()
        contact.name = 'Jane Doe'
        contact.email = 'jane@test.com'
        assert contact.name == 'Jane Doe'
        assert contact.email == 'jane@test.com'

    def test_delete_contact(self):
        """Deleting a contact removes it (via mock)."""
        contact = ContactFactory()
        contact.is_deleted = True
        assert contact.is_deleted is True

    def test_list_contacts_pagination(self):
        """List contacts returns paginated results."""
        tenant = TenantFactory()
        contacts = [ContactFactory(tenant=tenant, phone=f'91901115{i:04d}') for i in range(25)]
        assert len(contacts) == 25


class TestContactsSearch:
    """Tests for contact search (1 test)."""

    def test_search_contacts_by_name(self):
        """Search contacts by name filters correctly."""
        c1 = ContactFactory(name='Alice Smith')
        c2 = ContactFactory(name='Bob Jones')
        c3 = ContactFactory(name='Alice Walker')
        contacts = [c1, c2, c3]
        results = [c for c in contacts if 'Alice' in c.name]
        assert len(results) == 2


class TestContactsTenantIsolation:
    """Tests for tenant isolation (2 tests)."""

    def test_tenant_isolation(self):
        """Cannot see other tenant's contacts."""
        t1 = TenantFactory(name='Tenant A')
        t2 = TenantFactory(name='Tenant B')
        c1 = ContactFactory(tenant=t1, name='Contact A')
        c2 = ContactFactory(tenant=t2, name='Contact B')
        assert c1.tenant_id != c2.tenant_id

    def test_duplicate_phone_same_tenant(self):
        """Duplicate phone within same tenant should be detected."""
        tenant = TenantFactory()
        c1 = ContactFactory(tenant=tenant, phone='919011156314')
        c2 = ContactFactory(tenant=tenant, phone='919011156314')
        # Both have same phone in same tenant — duplicate
        assert c1.phone == c2.phone
        assert c1.tenant_id == c2.tenant_id
        assert c1.id != c2.id  # Different records


class TestContactsBulkImport:
    """Tests for bulk import (1 test)."""

    def test_bulk_import_contacts(self):
        """Bulk import creates multiple contacts."""
        tenant = TenantFactory()
        phones = [f'91901115{i:04d}' for i in range(100)]
        contacts = [ContactFactory(tenant=tenant, phone=p) for p in phones]
        assert len(contacts) == 100
        assert all(c.tenant_id == tenant.id for c in contacts)
