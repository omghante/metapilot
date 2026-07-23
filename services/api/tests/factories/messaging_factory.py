"""
Messaging factories for MetaPilot tests.

Creates mock Conversation and Message objects.
"""
import uuid
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class ConversationFactory:
    """
    Creates mock Conversation instances.

    Usage:
        conv = ConversationFactory(contact=contact)
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    contact: Optional[object] = None
    wa_conversation_id: str = ''
    status: str = 'ACTIVE'
    assigned_to: Optional[object] = None
    last_message_at: Optional[str] = None
    created_at: str = '2026-01-01T00:00:00Z'
    updated_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if not self.wa_conversation_id:
            self.wa_conversation_id = f'wamid-conv-{self.id[:8]}'

    @property
    def tenant(self):
        if self.contact:
            return getattr(self.contact, 'tenant', None)
        return None

    def __str__(self):
        phone = getattr(self.contact, 'phone', 'Unknown') if self.contact else 'Unknown'
        return f"Conversation with {phone}"


@dataclass
class MessageFactory:
    """
    Creates mock Message instances.

    Usage:
        msg = MessageFactory(conversation=conv, direction='OUTBOUND')
    """
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    conversation: Optional[object] = None
    wa_message_id: str = ''
    direction: str = 'OUTBOUND'
    message_type: str = 'TEXT'
    status: str = 'PENDING'
    content: str = 'Test message'
    payload: dict = field(default_factory=dict)
    media_url: str = ''
    media_mime_type: str = ''
    error_code: str = ''
    error_message: str = ''
    sent_at: Optional[str] = None
    delivered_at: Optional[str] = None
    read_at: Optional[str] = None
    created_at: str = '2026-01-01T00:00:00Z'

    def __post_init__(self):
        if not self.wa_message_id:
            self.wa_message_id = f'wamid-{self.id[:12]}'

    @property
    def tenant(self):
        if self.conversation:
            contact = getattr(self.conversation, 'contact', None)
            if contact:
                return getattr(contact, 'tenant', None)
        return None

    def save(self, *args, **kwargs):
        """Mock save method."""
        pass

    def __str__(self):
        return f"{self.direction} - {self.message_type} ({self.status})"
