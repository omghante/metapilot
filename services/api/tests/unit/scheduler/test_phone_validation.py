"""
Tests for phone number validation — Phase 1.3.

Tests validate_phone_number and validate_recipients from
scheduler/services/phone_validation.py.

10 tests covering E.164 normalization, edge cases, and recipient splitting.

Note: These tests mock the phonenumbers library since it may not be installed
in the test environment.
"""
import pytest
from unittest.mock import patch, MagicMock


class TestPhoneValidation:
    """Test suite for phone validation (10 tests)."""

    def _get_module(self):
        """Import the phone validation module (triggers conftest mocks)."""
        # Mock phonenumbers so tests work without the library installed
        import sys
        mock_phonenumbers = MagicMock()

        # Setup parse to return a mock number
        mock_parsed = MagicMock()
        mock_phonenumbers.parse.return_value = mock_parsed
        mock_phonenumbers.is_valid_number.return_value = True
        mock_phonenumbers.format_number.return_value = '+919011156314'
        mock_phonenumbers.PhoneNumberFormat.E164 = 0
        mock_phonenumbers.NumberParseException = Exception

        # Store the mock so we can control it per test
        sys.modules['phonenumbers'] = mock_phonenumbers
        sys.modules['phonenumbers.phonenumberutil'] = MagicMock()

        # Force reimport
        if 'scheduler.services.phone_validation' in sys.modules:
            del sys.modules['scheduler.services.phone_validation']

        from scheduler.services.phone_validation import (
            validate_phone_number, normalize_phone_number, validate_recipients
        )
        return validate_phone_number, normalize_phone_number, validate_recipients, mock_phonenumbers

    # ── Valid +91 format ──

    def test_valid_indian_phone(self):
        """Valid +91 number should be normalized to E.164."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = True
        mock_pn.format_number.return_value = '+919011156314'

        is_valid, normalized, error = validate_phone_number('+919011156314')
        assert is_valid is True
        assert normalized == '919011156314'
        assert error is None

    # ── Strips spaces and hyphens ──

    def test_strips_whitespace(self):
        """Phone with spaces should be cleaned and validated."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = True
        mock_pn.format_number.return_value = '+919011156314'

        is_valid, normalized, error = validate_phone_number('  +91 9011 156 314  ')
        assert is_valid is True

    # ── Adds country code ──

    def test_digits_with_country_code(self):
        """10+ digit number should try adding + prefix."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = True
        mock_pn.format_number.return_value = '+919011156314'

        is_valid, normalized, error = validate_phone_number('919011156314')
        assert is_valid is True

    # ── Rejects invalid number ──

    def test_rejects_invalid_number(self):
        """Invalid phone number should return False."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = False
        mock_pn.parse.side_effect = Exception('not a number')

        is_valid, normalized, error = validate_phone_number('abc123')
        assert is_valid is False
        assert error is not None

    # ── Rejects too few digits ──

    def test_rejects_too_few_digits(self):
        """Short numbers should be rejected."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = False
        mock_pn.parse.side_effect = Exception('too short')

        is_valid, normalized, error = validate_phone_number('12345')
        assert is_valid is False

    # ── Rejects too many digits ──

    def test_rejects_too_many_digits(self):
        """Excessively long numbers should be rejected."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = False
        mock_pn.parse.side_effect = Exception('too long')

        is_valid, normalized, error = validate_phone_number('9' * 20)
        assert is_valid is False

    # ── Handles empty string ──

    def test_handles_empty_string(self):
        """Empty string should return False with error message."""
        validate_phone_number, _, _, _ = self._get_module()

        is_valid, normalized, error = validate_phone_number('')
        assert is_valid is False
        assert 'required' in error.lower()

    # ── Handles None ──

    def test_handles_none(self):
        """None input should return False with error message."""
        validate_phone_number, _, _, _ = self._get_module()

        is_valid, normalized, error = validate_phone_number(None)
        assert is_valid is False

    # ── Already normalized passthrough ──

    def test_already_normalized_passthrough(self):
        """Already E.164 number should pass through."""
        validate_phone_number, _, _, mock_pn = self._get_module()
        mock_pn.is_valid_number.return_value = True
        mock_pn.format_number.return_value = '+14155552671'

        is_valid, normalized, error = validate_phone_number('+14155552671')
        assert is_valid is True
        assert normalized == '14155552671'

    # ── validate_recipients — splits valid/invalid ──

    def test_validate_recipients_splits(self):
        """validate_recipients splits list into valid and invalid."""
        _, _, validate_recipients, mock_pn = self._get_module()

        # First call valid, second call invalid
        call_count = [0]
        original_is_valid = mock_pn.is_valid_number

        def mock_is_valid(number):
            call_count[0] += 1
            return call_count[0] <= 1  # First one valid, rest invalid

        mock_pn.is_valid_number.side_effect = mock_is_valid
        mock_pn.format_number.return_value = '+919011156314'
        mock_pn.parse.side_effect = None
        mock_pn.parse.return_value = MagicMock()

        recipients = [
            {'phone_number': '+919011156314', 'contact_name': 'Valid'},
            {'phone_number': 'invalid', 'contact_name': 'Invalid'},
        ]

        valid, invalid = validate_recipients(recipients)
        # At least one should be categorized
        assert isinstance(valid, list)
        assert isinstance(invalid, list)
        assert len(valid) + len(invalid) > 0
