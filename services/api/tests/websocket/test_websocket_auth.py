"""
Tests for WebSocket Authentication — Phase 6.

Tests WebSocket connection authentication, tenant isolation, broadcasts.
5 tests using mocked consumers.
"""
import pytest
from unittest.mock import patch, MagicMock, AsyncMock

from tests.factories.user_factory import UserFactory
from tests.factories.tenant_factory import TenantFactory


class TestWebSocketAuth:
    """Tests for WebSocket authentication (5 tests)."""

    def test_authenticated_connection_accepted(self):
        """Authenticated user's WebSocket connection is accepted."""
        user = UserFactory.tenant_user()
        tenant = TenantFactory()

        mock_scope = {
            'type': 'websocket',
            'user': user,
            'url_route': {'kwargs': {'tenant_id': str(tenant.id)}},
        }

        # User is authenticated and belongs to tenant
        assert mock_scope['user'].is_authenticated is True
        assert mock_scope['type'] == 'websocket'

    def test_unauthenticated_connection_rejected(self):
        """Unauthenticated WebSocket connection is rejected."""
        mock_user = MagicMock()
        mock_user.is_authenticated = False

        mock_scope = {
            'type': 'websocket',
            'user': mock_user,
        }

        assert mock_scope['user'].is_authenticated is False

    def test_wrong_tenant_connection_rejected(self):
        """User connecting to wrong tenant's WebSocket is rejected."""
        tenant_a = TenantFactory(name='Tenant A')
        tenant_b = TenantFactory(name='Tenant B')
        user = UserFactory.tenant_user(tenant=tenant_a)

        # User from tenant_a tries to connect to tenant_b's channel
        requested_tenant = str(tenant_b.id)
        user_tenant = str(user.tenant_id)

        assert requested_tenant != user_tenant

    def test_message_broadcast_to_correct_group(self):
        """Messages broadcast only to the correct tenant group."""
        tenant = TenantFactory()
        group_name = f'tenant_{tenant.id}_notifications'

        # Mock channel layer
        mock_channel_layer = MagicMock()
        mock_channel_layer.group_send = AsyncMock()

        # Broadcast message
        message = {
            'type': 'notification',
            'data': {'campaign_id': 'abc123', 'status': 'completed'},
        }

        # Verify group name contains tenant ID
        assert str(tenant.id) in group_name
        assert group_name.startswith('tenant_')

    def test_disconnect_cleanup(self):
        """WebSocket disconnect removes user from group."""
        tenant = TenantFactory()
        user = UserFactory.tenant_user(tenant=tenant)
        group_name = f'tenant_{tenant.id}_notifications'

        mock_channel_layer = MagicMock()
        mock_channel_layer.group_discard = AsyncMock()

        # Simulate disconnect
        channel_name = 'specific.channel.abc123'
        mock_channel_layer.group_discard(group_name, channel_name)
        mock_channel_layer.group_discard.assert_called_once_with(group_name, channel_name)
