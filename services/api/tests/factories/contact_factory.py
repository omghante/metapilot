"""
Contact factory for MetaPilot tests.

Creates mock Contact objects for messaging tests.
"""
import uuid
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class ContactFactory:
    """
    Creates mock Contact instances.

    Usage:
        contact = ContactFactory(tenant=tenant, phone='919011156314')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    tenant: Optional[object] = None
    tenant_id: str = 'tenant-001'
    phone: str = '919011156314'
    name: str = ''
    email: str = ''
    tags: list = field(default_factory=list)
    metadata: dict = field(default_factory=dict)
    is_subscribed: bool = True
    is_blocked: bool = False
    import_source: Optional[object] = None
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if self.tenant:
            self.tenant_id = getattr(self.tenant, 'id', 'tenant-001')
        if not self.name:
            self.name = f'Contact-{self.phone[-4:]}'

    def save(self, *args, **kwargs):
        """Mock save method."""
        pass

    def __str__(self):
        tenant_name = getattr(self.tenant, 'name', 'Unknown') if self.tenant else 'Unknown'
        return f"{self.name or self.phone} ({tenant_name})"
