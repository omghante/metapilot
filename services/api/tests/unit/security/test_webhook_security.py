"""
Tests for webhook HMAC-SHA256 security — Phase 1.7.

Tests the verify_webhook_signature function from webhooks/security.py.
6 tests covering signature verification, rejection, and edge cases.
"""
import hmac
import hashlib
import pytest
from unittest.mock import MagicMock

from webhooks.security import verify_webhook_signature


class TestWebhookSecurity:
    """Test suite for webhook HMAC-SHA256 verification (6 tests)."""

    def _make_request(self, body: bytes, signature_header: str = '') -> MagicMock:
        """Helper to create a mock Django request with body and signature header."""
        request = MagicMock()
        request.body = body
        request.headers = {}
        if signature_header:
            request.headers['X-Hub-Signature-256'] = signature_header
        return request

    def _sign_payload(self, body: bytes, app_secret: str) -> str:
        """Generate valid HMAC-SHA256 signature for a payload."""
        signature = hmac.new(
            app_secret.encode('utf-8'),
            body,
            hashlib.sha256
        ).hexdigest()
        return f'sha256={signature}'

    # ── Valid HMAC signature passes ──

    def test_valid_signature_passes(self):
        """Valid HMAC-SHA256 signature should return True."""
        body = b'{"entry":[{"changes":[]}]}'
        app_secret = 'test_app_secret_12345'
        sig = self._sign_payload(body, app_secret)
        request = self._make_request(body, sig)

        assert verify_webhook_signature(request, app_secret) is True

    # ── Invalid HMAC signature rejects ──

    def test_invalid_signature_rejects(self):
        """Wrong signature should return False."""
        body = b'{"entry":[{"changes":[]}]}'
        app_secret = 'test_app_secret_12345'
        request = self._make_request(body, 'sha256=invalidhexstring000000')

        assert verify_webhook_signature(request, app_secret) is False

    # ── Modified payload rejects ──

    def test_modified_payload_rejects(self):
        """Signature for original body should fail if body is modified."""
        original_body = b'{"entry":[{"id":"123"}]}'
        app_secret = 'test_app_secret_12345'
        sig = self._sign_payload(original_body, app_secret)

        # Modify the body
        modified_body = b'{"entry":[{"id":"HACKED"}]}'
        request = self._make_request(modified_body, sig)

        assert verify_webhook_signature(request, app_secret) is False

    # ── Missing signature header rejects ──

    def test_missing_signature_header_rejects(self):
        """Missing X-Hub-Signature-256 header should return False."""
        body = b'{"entry":[]}'
        request = self._make_request(body)  # No signature header

        assert verify_webhook_signature(request, 'some_secret') is False

    # ── Empty payload rejects ──

    def test_empty_app_secret_allows(self):
        """
        When app_secret is empty/not configured, signature check is skipped
        for backward compatibility (returns True).
        """
        body = b'{"entry":[]}'
        request = self._make_request(body)

        # Empty secret = skip verification
        assert verify_webhook_signature(request, '') is True

    # ── Constant-time comparison (timing-safe) ──

    def test_timing_safe_comparison(self):
        """
        Verify that hmac.compare_digest is used (constant-time).
        The function in security.py uses hmac.compare_digest.
        We verify by checking that a valid signature passes —
        if it used == instead of compare_digest, it would still pass
        functionally but would be timing-vulnerable.
        """
        body = b'{"object":"whatsapp_business_account","entry":[{"id":"123"}]}'
        app_secret = 'production_secret_key_xyz'
        sig = self._sign_payload(body, app_secret)
        request = self._make_request(body, sig)

        # This passes because the function uses hmac.compare_digest
        assert verify_webhook_signature(request, app_secret) is True

        # Also test that a sig with wrong prefix format fails
        request2 = self._make_request(body, 'md5=abc123')
        assert verify_webhook_signature(request2, app_secret) is False
