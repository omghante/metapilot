"""
Scheduler factories for MetaPilot tests.

Creates mock SchedulerJob and SchedulerJobRecipient objects.
"""
import uuid
from dataclasses import dataclass, field
from typing import Optional, List


def _extract_id(obj, default=None):
    if not obj:
        return default
    if isinstance(obj, str):
        return obj
    if isinstance(obj, dict):
        return obj.get('id', default)
    return getattr(obj, 'id', default)


@dataclass
class SchedulerJobFactory:
    """
    Creates mock SchedulerJob instances.

    Usage:
        job = SchedulerJobFactory(tenant_id='tenant-001')
        job = SchedulerJobFactory(status='PROCESSING', retry_count=1)
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    tenant: Optional[object] = None
    tenant_id: Optional[str] = None
    campaign: Optional[object] = None
    campaign_id: Optional[str] = None
    template_id: Optional[str] = None
    template_name: str = 'hello_world'
    language_code: str = 'en_US'
    header_image_url: str = ''
    body_params: list = field(default_factory=list)
    button_params: list = field(default_factory=list)
    template_type: str = 'standard'
    header_data: dict = field(default_factory=dict)
    cards_json: list = field(default_factory=list)
    scheduled_time: str = '2026-07-15T10:00:00Z'
    job_hash: str = ''
    status: str = 'PENDING'
    processing_started_at: Optional[str] = None
    completed_at: Optional[str] = None
    error_message: str = ''
    claimed_by: str = ''
    claimed_at: Optional[str] = None
    retry_count: int = 0
    max_retries: int = 3
    next_retry_at: Optional[str] = None
    celery_task_id: str = ''
    total_recipients: int = 0
    sent_count: int = 0
    failed_count: int = 0
    priority: int = 5
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    # Mock related manager
    _recipients: list = field(default_factory=list)

    def __post_init__(self):
        if self.tenant:
            self.tenant_id = _extract_id(self.tenant)
        elif not self.tenant_id:
            self.tenant_id = 'tenant-001'
        if self.campaign and not self.campaign_id:
            self.campaign_id = _extract_id(self.campaign)
        if not self.job_hash:
            self.job_hash = uuid.uuid4().hex
        # Initialize recipients as a MagicMock manager
        from unittest.mock import MagicMock
        self.recipients = MagicMock()
        self.recipients.filter.return_value = MagicMock(count=MagicMock(return_value=0))

    @property
    def success_rate(self):
        if self.total_recipients == 0:
            return 0.0
        return (self.sent_count / self.total_recipients) * 100

    def save(self, *args, **kwargs):
        """Mock save method."""
        pass

    def __str__(self):
        return f"Job {self.id} - {self.template_name} @ {self.scheduled_time}"


@dataclass
class RecipientFactory:
    """
    Creates mock SchedulerJobRecipient instances.

    Usage:
        recipient = RecipientFactory(job_id='job-001', phone_number='919011156314')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    job: Optional[object] = None
    job_id: str = ''
    contact_id: Optional[str] = None
    phone_number: str = '919011156314'
    contact_name: str = ''
    custom_body_params: list = field(default_factory=list)
    status: str = 'PENDING'
    whatsapp_message_id: str = ''
    error_code: str = ''
    error_message: str = ''
    retry_count: int = 0
    sent_at: Optional[str] = None
    created_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if self.job and not self.job_id:
            self.job_id = _extract_id(self.job)
        if not self.contact_name:
            self.contact_name = f'Contact-{self.phone_number[-4:]}'

    def save(self, *args, **kwargs):
        """Mock save method."""
        pass

    def __str__(self):
        return f"{self.phone_number} - {self.status}"
