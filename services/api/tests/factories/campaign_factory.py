"""
Campaign factories for MetaPilot tests.

Creates mock Campaign and CampaignMessage objects.
"""
import uuid
from dataclasses import dataclass, field
from typing import Optional, List


@dataclass
class CampaignFactory:
    """
    Creates mock Campaign instances.

    Usage:
        campaign = CampaignFactory(tenant=tenant)
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    tenant: Optional[object] = None
    tenant_id: Optional[str] = None
    created_by: Optional[object] = None
    name: str = ''
    description: str = ''
    campaign_type: str = 'announcement'
    message_template: str = ''
    template_name: str = 'hello_world'
    template_params: list = field(default_factory=list)
    template_type: str = 'standard'
    header_data: Optional[dict] = None
    cards_json: Optional[list] = None
    status: str = 'DRAFT'
    scheduled_at: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    target_tags: list = field(default_factory=list)
    target_all: bool = False
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    # Mock related managers
    _scheduled_messages: list = field(default_factory=list)

    def __post_init__(self):
        if not self.name:
            self.name = f'Campaign-{self.id[:8]}'
        if self.tenant:
            self.tenant_id = getattr(self.tenant, 'id', None)

    @property
    def recipient_count(self):
        return len(self._scheduled_messages)

    @property
    def sent_count(self):
        return sum(1 for m in self._scheduled_messages if m.status == 'SENT')

    @property
    def success_rate(self):
        if self.recipient_count == 0:
            return 0.0
        return (self.sent_count / self.recipient_count) * 100

    def __str__(self):
        tenant_name = getattr(self.tenant, 'name', 'Unknown') if self.tenant else 'Unknown'
        return f"{self.name} ({tenant_name})"


@dataclass
class CampaignMessageFactory:
    """
    Creates mock CampaignMessage instances.

    Usage:
        msg = CampaignMessageFactory(campaign=campaign)
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    campaign: Optional[object] = None
    name: str = ''
    scheduled_at: Optional[str] = None
    status: str = 'PENDING'
    sent_count: int = 0
    failed_count: int = 0
    contact_group_id: Optional[str] = None
    target_all: bool = True

    def __post_init__(self):
        if not self.name:
            self.name = f'Message-{self.id[:8]}'

    @property
    def is_editable(self):
        return self.status == 'PENDING'

    def save(self):
        """Mock save method."""
        pass

    def __str__(self):
        campaign_name = getattr(self.campaign, 'name', 'Unknown') if self.campaign else 'Unknown'
        return f"{self.name} ({campaign_name})"
