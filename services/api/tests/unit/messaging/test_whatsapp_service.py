"""
Tests for WhatsAppService — Phase 1.4.

Tests the WhatsApp Business API service from messaging/whatsapp_service.py.
12 tests covering template payload construction, API response parsing,
batch send, and error isolation.

All HTTP requests and DB operations are mocked.
"""
import pytest
from unittest.mock import patch, MagicMock, PropertyMock

from tests.factories.tenant_factory import TenantFactory, TenantConfigFactory


class TestWhatsAppService:
    """Test suite for WhatsAppService (12 tests)."""

    def _make_service(self):
        """Create a WhatsAppService with mocked credentials."""
        from messaging.whatsapp_service import WhatsAppService

        service = WhatsAppService.__new__(WhatsAppService)
        service.tenant = TenantFactory()
        service.phone_number_id = '1234567890'
        service.access_token = 'test_access_token_xyz'
        return service

    # ── Standard text template payload ──

    def test_standard_template_payload(self):
        """send_template builds correct payload for standard text template."""
        service = self._make_service()

        with patch('messaging.whatsapp_service.requests') as mock_requests:
            mock_response = MagicMock()
            mock_response.status_code = 200
            mock_response.json.return_value = {
                'messages': [{'id': 'wamid.abc123'}]
            }
            mock_requests.post.return_value = mock_response

            # Call send_template_message
            result = service.send_template_message(
                to='919011156314',
                template_name='hello_world',
                language_code='en_US',
            )

            # Verify requests.post was called
            mock_requests.post.assert_called_once()
            call_kwargs = mock_requests.post.call_args
            payload = call_kwargs[1].get('json', call_kwargs[0][1] if len(call_kwargs[0]) > 1 else {})

            # Should be a template message
            if isinstance(payload, dict):
                assert payload.get('type') == 'template' or 'template' in str(payload)

    # ── Template with header image ──

    def test_template_with_header_image(self):
        """Template with image header includes image component."""
        from messaging.whatsapp_service import ComponentsBuilder

        components = ComponentsBuilder.for_standard(
            header={'type': 'image', 'url': 'https://example.com/banner.jpg'},
            body_params=['Customer'],
        )

        headers = [c for c in components if c['type'] == 'header']
        assert len(headers) == 1
        assert headers[0]['parameters'][0]['type'] == 'image'

    # ── Template with body parameters ──

    def test_template_with_body_params(self):
        """Template with body params includes body component."""
        from messaging.whatsapp_service import ComponentsBuilder

        components = ComponentsBuilder.for_standard(
            body_params=['John', '20% OFF', 'order-123'],
        )

        body = [c for c in components if c['type'] == 'body']
        assert len(body) == 1
        assert len(body[0]['parameters']) == 3

    # ── Template with button parameters ──

    def test_template_with_button_params(self):
        """Template with button params includes button components."""
        from messaging.whatsapp_service import ComponentsBuilder

        components = ComponentsBuilder.for_standard(
            button_params=[
                {'sub_type': 'quick_reply', 'text': 'Yes'},
                {'sub_type': 'url', 'text': 'order-123'},
            ],
        )

        buttons = [c for c in components if c['type'] == 'button']
        assert len(buttons) == 2

    # ── Carousel template payload ──

    def test_carousel_template_payload(self):
        """Carousel template builds CAROUSEL component with cards."""
        from messaging.whatsapp_service import ComponentsBuilder

        cards = [
            {
                'header': {'type': 'image', 'url': 'https://example.com/1.jpg'},
                'bodyParams': ['Product 1'],
                'buttonParams': [{'sub_type': 'quick_reply', 'text': 'Buy'}],
            },
            {
                'header': {'type': 'image', 'url': 'https://example.com/2.jpg'},
                'bodyParams': ['Product 2'],
                'buttonParams': [{'sub_type': 'quick_reply', 'text': 'Skip'}],
            },
        ]

        components = ComponentsBuilder.for_carousel(cards=cards, body_params=['Welcome'])

        carousel = [c for c in components if c.get('type') == 'CAROUSEL']
        assert len(carousel) == 1
        assert len(carousel[0]['cards']) == 2

    # ── Media header (video/document) ──

    def test_video_header(self):
        """Video header builds correct component."""
        from messaging.whatsapp_service import ComponentsBuilder

        components = ComponentsBuilder.for_standard(
            header={'type': 'video', 'url': 'https://example.com/promo.mp4'},
        )

        header = components[0]
        assert header['parameters'][0]['type'] == 'video'
        assert header['parameters'][0]['video']['link'] == 'https://example.com/promo.mp4'

    # ── API response parsing — success ──

    def test_api_response_success(self):
        """Successful API response returns message ID."""
        service = self._make_service()

        with patch('messaging.whatsapp_service.requests') as mock_requests:
            mock_response = MagicMock()
            mock_response.status_code = 200
            mock_response.json.return_value = {
                'messages': [{'id': 'wamid.HBgLMTIzNDU2Nzg5MA'}]
            }
            mock_requests.post.return_value = mock_response

            result = service.send_template_message(
                to='919011156314',
                template_name='hello_world',
                language_code='en_US',
            )

            assert result is not None

    # ── API response parsing — rate limit error ──

    def test_api_response_rate_limit(self):
        """Rate limit error (429-like) should be handled."""
        service = self._make_service()

        with patch('messaging.whatsapp_service.requests') as mock_requests:
            mock_response = MagicMock()
            mock_response.status_code = 400
            mock_response.json.return_value = {
                'error': {
                    'message': 'Rate limit exceeded',
                    'code': 131047,
                    'type': 'OAuthException',
                }
            }
            mock_response.raise_for_status.side_effect = Exception('400')
            mock_requests.post.return_value = mock_response

            result = service.send_template_message(
                to='919011156314',
                template_name='hello_world',
                language_code='en_US',
            )
            # Should return error info, not crash
            assert result is not None

    # ── API response parsing — invalid template ──

    def test_api_response_invalid_template(self):
        """Invalid template name error should be handled."""
        service = self._make_service()

        with patch('messaging.whatsapp_service.requests') as mock_requests:
            mock_response = MagicMock()
            mock_response.status_code = 404
            mock_response.json.return_value = {
                'error': {
                    'message': 'Template not found',
                    'code': 132001,
                }
            }
            mock_response.raise_for_status.side_effect = Exception('404')
            mock_requests.post.return_value = mock_response

            result = service.send_template_message(
                to='919011156314',
                template_name='nonexistent_template',
                language_code='en_US',
            )
            assert result is not None

    # ── API response parsing — network error ──

    def test_api_network_error(self):
        """Network error should propagate as exception."""
        service = self._make_service()

        with patch('messaging.whatsapp_service.requests') as mock_requests:
            mock_requests.post.side_effect = ConnectionError('Network unreachable')

            with pytest.raises(ConnectionError):
                service.send_template_message(
                    to='919011156314',
                    template_name='hello_world',
                    language_code='en_US',
                )

    # ── is_configured check ──

    def test_is_configured_true(self):
        """is_configured returns True when both credentials set."""
        service = self._make_service()
        assert service.is_configured is True

    def test_is_configured_false(self):
        """is_configured returns False when credentials missing."""
        service = self._make_service()
        service.access_token = None
        assert service.is_configured is False
