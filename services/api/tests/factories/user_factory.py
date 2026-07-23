"""
User factory for MetaPilot tests.

Creates mock User objects with realistic defaults.
No factory_boy dependency — uses dataclasses + MagicMock.
"""
import uuid
from dataclasses import dataclass, field
from typing import Optional
from unittest.mock import MagicMock


@dataclass
class UserFactory:
    """
    Creates mock User instances for testing.

    Usage:
        user = UserFactory()
        admin = UserFactory(role='SUPER_ADMIN', is_staff=True, is_superuser=True)
        tenant_user = UserFactory(role='TENANT_USER', tenant_id='tenant-001')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    email: str = ''
    first_name: str = 'Test'
    last_name: str = 'User'
    phone: str = ''
    role: str = 'TENANT_USER'
    tenant_id: Optional[str] = None
    tenant: Optional[object] = None
    agency_id: Optional[str] = None
    agency: Optional[object] = None
    is_active: bool = True
    is_staff: bool = False
    is_superuser: bool = False
    password: str = 'testpass123'

    def __post_init__(self):
        if not self.email:
            self.email = f'user-{self.id[:8]}@test.com'

        # Set role-based properties
        self._is_super_admin = self.role == 'SUPER_ADMIN'
        self._is_agency_admin = self.role == 'AGENCY_ADMIN'
        self._is_tenant_admin = self.role == 'TENANT_ADMIN'

    @property
    def is_super_admin(self):
        return self._is_super_admin

    @property
    def is_agency_admin(self):
        return self._is_agency_admin

    @property
    def is_tenant_admin(self):
        return self._is_tenant_admin

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email

    @property
    def is_authenticated(self):
        return True

    def check_password(self, raw_password):
        return raw_password == self.password

    def set_password(self, raw_password):
        self.password = raw_password

    @classmethod
    def super_admin(cls, **kwargs):
        """Convenience: create a super admin user."""
        defaults = {
            'role': 'SUPER_ADMIN',
            'is_staff': True,
            'is_superuser': True,
            'email': 'superadmin@metapilot.test',
            'first_name': 'Super',
            'last_name': 'Admin',
        }
        defaults.update(kwargs)
        return cls(**defaults)

    @classmethod
    def agency_admin(cls, agency=None, **kwargs):
        """Convenience: create an agency admin user."""
        from tests.factories.tenant_factory import AgencyFactory
        agency = agency or AgencyFactory()
        defaults = {
            'role': 'AGENCY_ADMIN',
            'agency': agency,
            'agency_id': agency.id,
            'email': f'agency-admin-{str(uuid.uuid4())[:8]}@metapilot.test',
            'first_name': 'Agency',
            'last_name': 'Admin',
        }
        defaults.update(kwargs)
        return cls(**defaults)

    @classmethod
    def tenant_admin(cls, tenant=None, **kwargs):
        """Convenience: create a tenant admin user."""
        from tests.factories.tenant_factory import TenantFactory
        tenant = tenant or TenantFactory()
        defaults = {
            'role': 'TENANT_ADMIN',
            'tenant': tenant,
            'tenant_id': tenant.id,
            'email': f'tenant-admin-{str(uuid.uuid4())[:8]}@metapilot.test',
            'first_name': 'Tenant',
            'last_name': 'Admin',
        }
        defaults.update(kwargs)
        return cls(**defaults)

    @classmethod
    def tenant_user(cls, tenant=None, **kwargs):
        """Convenience: create a tenant user."""
        from tests.factories.tenant_factory import TenantFactory
        tenant = tenant or TenantFactory()
        defaults = {
            'role': 'TENANT_USER',
            'tenant': tenant,
            'tenant_id': tenant.id,
            'email': f'tenant-user-{str(uuid.uuid4())[:8]}@metapilot.test',
        }
        defaults.update(kwargs)
        return cls(**defaults)
