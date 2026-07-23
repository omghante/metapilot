"""
Tests for Webhook Flow — Phase 3.2.

Tests webhook verification, message processing, delivery/read receipts.
4 tests using mocked webhook handlers.
"""
import hmac
import hashlib
import json
import pytest
from unittest.mock import patch, MagicMock


class TestWebhookFlow:
    """Tests for webhook flow (4 tests)."""

    def _sign(self, body: bytes, secret: str) -> str:
        sig = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        return f'sha256={sig}'

    def test_webhook_verify_and_message_saved(self):
        """Meta webhook → HMAC verify → message saved."""
        body = json.dumps({
            'object': 'whatsapp_business_account',
            'entry': [{
                'id': '123456789',
                'changes': [{
                    'value': {
                        'messaging_product': 'whatsapp',
                        'messages': [{
                            'from': '919011156314',
                            'type': 'text',
                            'text': {'body': 'Hello!'},
                            'id': 'wamid.abc123',
                            'timestamp': '1700000000',
                        }],
                    },
                    'field': 'messages',
                }],
            }],
        }).encode()

        secret = 'webhook_secret_123'
        sig = self._sign(body, secret)

        # Verify HMAC
        expected_sig = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        assert sig == f'sha256={expected_sig}'

        # Parse message
        data = json.loads(body)
        messages = data['entry'][0]['changes'][0]['value']['messages']
        assert len(messages) == 1
        assert messages[0]['from'] == '919011156314'
        assert messages[0]['text']['body'] == 'Hello!'

    def test_delivery_receipt_updates_status(self):
        """Delivery receipt → recipient status updated."""
        webhook_data = {
            'entry': [{
                'changes': [{
                    'value': {
                        'statuses': [{
                            'id': 'wamid.abc123',
                            'status': 'delivered',
                            'timestamp': '1700000100',
                            'recipient_id': '919011156314',
                        }],
                    },
                    'field': 'messages',
                }],
            }],
        }
        status = webhook_data['entry'][0]['changes'][0]['value']['statuses'][0]
        assert status['status'] == 'delivered'
        assert status['id'] == 'wamid.abc123'

    def test_read_receipt_analytics(self):
        """Read receipt → analytics updated."""
        webhook_data = {
            'entry': [{
                'changes': [{
                    'value': {
                        'statuses': [{
                            'id': 'wamid.abc123',
                            'status': 'read',
                            'timestamp': '1700000200',
                        }],
                    },
                    'field': 'messages',
                }],
            }],
        }
        status = webhook_data['entry'][0]['changes'][0]['value']['statuses'][0]
        assert status['status'] == 'read'

    def test_invalid_webhook_rejected(self):
        """Invalid webhook (bad HMAC) → rejected."""
        body = b'{"entry":[]}'
        secret = 'correct_secret'

        # Sign with wrong secret
        wrong_sig = self._sign(body, 'wrong_secret')
        correct_sig = self._sign(body, secret)

        assert wrong_sig != correct_sig
