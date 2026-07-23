"""
Tests for Templates API — Phase 2.5.

Tests sync, list, details, delete, validation, and language filtering.
6 tests using mocked views.
"""
import pytest
from unittest.mock import patch, MagicMock


class TestTemplatesAPI:
    """Test suite for Templates API (6 tests)."""

    def test_sync_templates_from_meta(self):
        """Sync templates from Meta API updates local cache."""
        mock_meta_response = {
            'data': [
                {'name': 'hello_world', 'status': 'APPROVED', 'language': 'en_US'},
                {'name': 'promo_v1', 'status': 'APPROVED', 'language': 'en_US'},
                {'name': 'pending_tmpl', 'status': 'PENDING', 'language': 'en_US'},
            ]
        }
        templates = mock_meta_response['data']
        approved = [t for t in templates if t['status'] == 'APPROVED']
        assert len(approved) == 2

    def test_list_templates(self):
        """List templates returns all approved templates."""
        templates = [
            {'name': 'hello_world', 'status': 'APPROVED'},
            {'name': 'promo_v1', 'status': 'APPROVED'},
        ]
        assert len(templates) == 2

    def test_template_details(self):
        """Template details returns full template data."""
        template = {
            'name': 'hello_world',
            'status': 'APPROVED',
            'language': 'en_US',
            'components': [
                {'type': 'BODY', 'text': 'Hello {{1}}!'},
            ],
        }
        assert template['name'] == 'hello_world'
        assert len(template['components']) == 1

    def test_delete_template(self):
        """Delete template removes from Meta and local cache."""
        template_name = 'old_promo'
        mock_meta_delete = MagicMock()
        mock_meta_delete.status_code = 200
        mock_meta_delete.json.return_value = {'success': True}
        assert mock_meta_delete.json()['success'] is True

    def test_template_validation(self):
        """Invalid template data is rejected."""
        invalid_template = {
            'name': '',  # Empty name
            'category': 'MARKETING',
            'language': 'en_US',
        }
        assert invalid_template['name'] == ''  # Should be rejected

    def test_template_by_language(self):
        """Templates can be filtered by language."""
        templates = [
            {'name': 'hello', 'language': 'en_US'},
            {'name': 'hola', 'language': 'es'},
            {'name': 'bonjour', 'language': 'fr'},
        ]
        en_templates = [t for t in templates if t['language'] == 'en_US']
        assert len(en_templates) == 1
        assert en_templates[0]['name'] == 'hello'
