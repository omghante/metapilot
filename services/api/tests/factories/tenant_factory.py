"""
Tenant factories for MetaPilot tests.

Creates mock Tenant, Agency, and TenantConfig objects.
"""
import uuid
import secrets
from dataclasses import dataclass, field
from typing import Optional, List


@dataclass
class AgencyFactory:
    """
    Creates mock Agency instances.

    Usage:
        agency = AgencyFactory()
        agency = AgencyFactory(name='Acme Marketing')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ''
    slug: str = ''
    contact_email: str = ''
    phone: str = ''
    status: str = 'ACTIVE'
    commission_percent: float = 10.0
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if not self.name:
            self.name = f'Agency-{self.id[:8]}'
        if not self.slug:
            self.slug = self.name.lower().replace(' ', '-')
        if not self.contact_email:
            self.contact_email = f'{self.slug}@agency.test'

    @property
    def client_count(self):
        return 0

    def __str__(self):
        return self.name


@dataclass
class TenantFactory:
    """
    Creates mock Tenant instances.

    Usage:
        tenant = TenantFactory()
        tenant = TenantFactory(name='Acme Corp', plan_type='PRO')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ''
    slug: str = ''
    business_type: str = 'OTHER'
    agency: Optional[object] = None
    agency_id: Optional[str] = None
    status: str = 'ACTIVE'
    plan_type: str = 'FREE'
    monthly_message_limit: int = 1000
    active_users_limit: int = 5
    api_rate_limit: int = 60
    timezone: str = 'UTC'
    domain: str = ''
    webhook_token: str = ''
    whatsapp_enabled: bool = True
    campaigns_enabled: bool = True
    webhooks_enabled: bool = True
    ai_features_enabled: bool = False
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if not self.name:
            self.name = f'Tenant-{self.id[:8]}'
        if not self.slug:
            self.slug = self.name.lower().replace(' ', '-')
        if not self.webhook_token:
            self.webhook_token = secrets.token_urlsafe(32)
        if self.agency:
            self.agency_id = self.agency.id

    @property
    def is_active(self):
        return self.status == 'ACTIVE'

    @property
    def user_count(self):
        return 0

    def __str__(self):
        return self.name


@dataclass
class TenantConfigFactory:
    """
    Creates mock TenantConfig instances.

    Usage:
        config = TenantConfigFactory(tenant=tenant, key_name='access_token', plain_value='my-token')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    tenant: Optional[object] = None
    tenant_id: Optional[str] = None
    provider: str = 'META_WHATSAPP'
    key_name: str = 'access_token'
    encrypted_value: str = ''
    plain_value: str = ''  # Helper: will be "encrypted" in __post_init__
    is_active: bool = True
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if self.tenant:
            self.tenant_id = self.tenant.id
        if self.plain_value and not self.encrypted_value:
            # Store the plain value — tests that need real Fernet can override
            self._plain_value = self.plain_value
            self.encrypted_value = f'encrypted:{self.plain_value}'
        else:
            self._plain_value = self.plain_value or ''

    def get_value(self):
        """Decrypt and return the stored value (mock version)."""
        return self._plain_value

    def set_value(self, plain_value: str):
        """Encrypt and store a value (mock version)."""
        self._plain_value = plain_value
        self.encrypted_value = f'encrypted:{plain_value}'

    def __str__(self):
        tenant_name = self.tenant.name if self.tenant else 'Unknown'
        return f"{tenant_name} - {self.provider} - {self.key_name}"
