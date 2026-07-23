"""
Tests for ComponentsBuilder — Phase 1.5.

Tests the Meta WhatsApp Cloud API component building for:
- Standard templates (header, body, buttons)
- Carousel templates (cards)
- All header types (image, video, document, text)
- Button types (quick_reply, url, copy_code)
- Variable substitution

15 tests total — pure logic, no mocking needed.
"""
import pytest
import sys
from unittest.mock import MagicMock

# We need to import ComponentsBuilder from whatsapp_service.
# The module imports Django models, so we mock those first.
# conftest.py handles most mocks, but whatsapp_service also directly
# imports from tenants.models and messaging.models at module level.

# Import after conftest has run (pytest auto-loads conftest.py)
from messaging.whatsapp_service import ComponentsBuilder


class TestComponentsBuilder:
    """Test suite for ComponentsBuilder (15 tests)."""

    # ── Standard template — body only ──

    def test_standard_body_only(self):
        """Standard template with body parameters only."""
        components = ComponentsBuilder.for_standard(
            body_params=['John', '20% OFF']
        )
        assert len(components) == 1
        body = components[0]
        assert body['type'] == 'body'
        assert len(body['parameters']) == 2
        assert body['parameters'][0] == {'type': 'text', 'text': 'John'}
        assert body['parameters'][1] == {'type': 'text', 'text': '20% OFF'}

    # ── Standard template — body + buttons ──

    def test_standard_body_and_buttons(self):
        """Standard template with body and button parameters."""
        components = ComponentsBuilder.for_standard(
            body_params=['Welcome'],
            button_params=[
                {'sub_type': 'quick_reply', 'text': 'Yes'},
                {'sub_type': 'quick_reply', 'text': 'No'},
            ]
        )
        assert len(components) == 3  # body + 2 buttons
        assert components[0]['type'] == 'body'
        assert components[1]['type'] == 'button'
        assert components[2]['type'] == 'button'
        assert components[1]['index'] == '0'
        assert components[2]['index'] == '1'

    # ── Image header component ──

    def test_image_header_component(self):
        """Image header generates correct Meta structure."""
        components = ComponentsBuilder.for_standard(
            header={'type': 'image', 'url': 'https://example.com/banner.jpg'}
        )
        assert len(components) == 1
        header = components[0]
        assert header['type'] == 'header'
        assert header['parameters'][0]['type'] == 'image'
        assert header['parameters'][0]['image']['link'] == 'https://example.com/banner.jpg'

    # ── Video header component ──

    def test_video_header_component(self):
        """Video header generates correct Meta structure."""
        components = ComponentsBuilder.for_standard(
            header={'type': 'video', 'url': 'https://example.com/promo.mp4'}
        )
        assert len(components) == 1
        header = components[0]
        assert header['type'] == 'header'
        assert header['parameters'][0]['type'] == 'video'
        assert header['parameters'][0]['video']['link'] == 'https://example.com/promo.mp4'

    # ── Document header component ──

    def test_document_header_component(self):
        """Document header includes filename."""
        components = ComponentsBuilder.for_standard(
            header={'type': 'document', 'url': 'https://example.com/invoice.pdf', 'filename': 'invoice.pdf'}
        )
        assert len(components) == 1
        header = components[0]
        assert header['parameters'][0]['type'] == 'document'
        assert header['parameters'][0]['document']['link'] == 'https://example.com/invoice.pdf'
        assert header['parameters'][0]['document']['filename'] == 'invoice.pdf'

    # ── Location header returns None (handled differently by Meta) ──

    def test_location_header_returns_none(self):
        """Product/location headers return None — handled at template level by Meta."""
        components = ComponentsBuilder.for_standard(
            header={'type': 'product'}
        )
        assert len(components) == 0  # No header component generated

    # ── Quick reply buttons ──

    def test_quick_reply_buttons(self):
        """Quick reply buttons use 'payload' parameter type."""
        components = ComponentsBuilder.for_standard(
            button_params=[
                {'sub_type': 'quick_reply', 'text': 'Interested'},
            ]
        )
        assert len(components) == 1
        btn = components[0]
        assert btn['type'] == 'button'
        assert btn['sub_type'] == 'quick_reply'
        assert btn['parameters'][0]['type'] == 'payload'
        assert btn['parameters'][0]['payload'] == 'Interested'

    # ── CTA URL buttons ──

    def test_cta_url_buttons(self):
        """URL buttons use 'text' parameter type."""
        components = ComponentsBuilder.for_standard(
            button_params=[
                {'sub_type': 'url', 'text': 'order-12345'},
            ]
        )
        btn = components[0]
        assert btn['sub_type'] == 'url'
        assert btn['parameters'][0]['type'] == 'text'
        assert btn['parameters'][0]['text'] == 'order-12345'

    # ── Carousel cards ──

    def test_carousel_cards(self):
        """Carousel template builds CAROUSEL component with card indices."""
        cards = [
            {
                'header': {'type': 'image', 'url': 'https://example.com/card1.jpg'},
                'bodyParams': ['Card 1 text'],
                'buttonParams': [{'sub_type': 'quick_reply', 'text': 'Buy'}]
            },
            {
                'header': {'type': 'image', 'url': 'https://example.com/card2.jpg'},
                'bodyParams': ['Card 2 text'],
                'buttonParams': [{'sub_type': 'quick_reply', 'text': 'Skip'}]
            },
        ]
        components = ComponentsBuilder.for_carousel(cards=cards)
        # Should have a CAROUSEL component
        carousel = [c for c in components if c.get('type') == 'CAROUSEL']
        assert len(carousel) == 1
        assert len(carousel[0]['cards']) == 2
        assert carousel[0]['cards'][0]['card_index'] == 0
        assert carousel[0]['cards'][1]['card_index'] == 1

    # ── Header + body + buttons combined ──

    def test_header_body_buttons_combined(self):
        """Full standard template with all components."""
        components = ComponentsBuilder.for_standard(
            header={'type': 'image', 'url': 'https://example.com/img.jpg'},
            body_params=['Hello', 'World'],
            button_params=[{'sub_type': 'quick_reply', 'text': 'OK'}]
        )
        types_found = [c['type'] for c in components]
        assert 'header' in types_found
        assert 'body' in types_found
        assert 'button' in types_found

    # ── Empty body params ──

    def test_empty_body_params(self):
        """Empty body params produces no body component."""
        components = ComponentsBuilder.for_standard(body_params=[])
        assert len(components) == 0

    # ── Single variable substitution ──

    def test_single_variable_substitution(self):
        """Single body parameter creates single text parameter."""
        components = ComponentsBuilder.for_standard(body_params=['CustomerName'])
        assert len(components) == 1
        assert len(components[0]['parameters']) == 1
        assert components[0]['parameters'][0]['text'] == 'CustomerName'

    # ── Multiple variable substitution ──

    def test_multiple_variable_substitution(self):
        """Multiple body parameters create ordered text parameters."""
        params = ['Name', 'OrderID', 'Amount', 'Date']
        components = ComponentsBuilder.for_standard(body_params=params)
        assert len(components[0]['parameters']) == 4
        for i, p in enumerate(params):
            assert components[0]['parameters'][i]['text'] == p

    # ── Handles None params gracefully ──

    def test_handles_none_params_gracefully(self):
        """None values for all params produces empty component list."""
        components = ComponentsBuilder.for_standard(
            header=None,
            body_params=None,
            button_params=None
        )
        assert components == []

    # ── Returns valid Meta API format ──

    def test_for_template_type_standard(self):
        """for_template_type factory method dispatches correctly for standard."""
        components = ComponentsBuilder.for_template_type(
            template_type='standard',
            body_params=['Test'],
        )
        assert len(components) == 1
        assert components[0]['type'] == 'body'

    def test_for_template_type_carousel(self):
        """for_template_type factory method dispatches correctly for carousel."""
        cards = [{'header': {'type': 'image', 'url': 'https://x.com/a.jpg'}, 'bodyParams': ['A']}]
        components = ComponentsBuilder.for_template_type(
            template_type='carousel',
            cards=cards,
        )
        carousel = [c for c in components if c.get('type') == 'CAROUSEL']
        assert len(carousel) == 1
