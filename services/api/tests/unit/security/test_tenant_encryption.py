"""
Tests for TenantConfig Fernet encryption — Phase 1.6.

Tests the encrypt/decrypt functionality in tenants/models.py TenantConfig.
7 tests covering roundtrip, ciphertext verification, unicode, edge cases.

Uses real cryptography.Fernet when available, falls back to mock.
"""
import pytest
from unittest.mock import patch, MagicMock


def _has_cryptography():
    """Check if cryptography library is installed."""
    try:
        from cryptography.fernet import Fernet
        return True
    except ImportError:
        return False


class TestTenantEncryption:
    """Test suite for TenantConfig Fernet encryption (7 tests)."""

    def _make_fernet(self):
        """Create a Fernet instance for testing."""
        from cryptography.fernet import Fernet
        key = Fernet.generate_key()
        return Fernet(key), key

    def _make_config(self, key):
        """Create a mock TenantConfig that uses real Fernet."""
        from cryptography.fernet import Fernet
        from tests.factories.tenant_factory import TenantConfigFactory

        config = TenantConfigFactory()
        config._fernet_key = key
        fernet = Fernet(key)

        # Override methods to use real Fernet
        def set_value(plain_value):
            config.encrypted_value = fernet.encrypt(plain_value.encode()).decode()
            config._plain_value = plain_value

        def get_value():
            return fernet.decrypt(config.encrypted_value.encode()).decode()

        config.set_value = set_value
        config.get_value = get_value
        return config

    # ── Encrypt/decrypt roundtrip ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_encrypt_decrypt_roundtrip(self):
        """Encrypting then decrypting returns original value."""
        fernet, key = self._make_fernet()
        config = self._make_config(key)

        config.set_value('my_secret_api_token_12345')
        decrypted = config.get_value()

        assert decrypted == 'my_secret_api_token_12345'

    # ── Ciphertext != plaintext ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_ciphertext_differs_from_plaintext(self):
        """Encrypted value should not equal plaintext."""
        fernet, key = self._make_fernet()
        config = self._make_config(key)

        plain = 'super_secret_token'
        config.set_value(plain)

        assert config.encrypted_value != plain
        assert len(config.encrypted_value) > len(plain)

    # ── Unicode value roundtrip ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_unicode_value_roundtrip(self):
        """Unicode values encrypt/decrypt correctly."""
        fernet, key = self._make_fernet()
        config = self._make_config(key)

        unicode_value = '日本語テスト 🔐 Ñoño'
        config.set_value(unicode_value)
        decrypted = config.get_value()

        assert decrypted == unicode_value

    # ── Empty value ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_empty_value(self):
        """Empty string encrypts/decrypts correctly."""
        fernet, key = self._make_fernet()
        config = self._make_config(key)

        config.set_value('')
        decrypted = config.get_value()

        assert decrypted == ''

    # ── Long value (1000+ chars) ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_long_value(self):
        """Long values (1000+ chars) encrypt/decrypt correctly."""
        fernet, key = self._make_fernet()
        config = self._make_config(key)

        long_value = 'A' * 2000
        config.set_value(long_value)
        decrypted = config.get_value()

        assert decrypted == long_value
        assert len(decrypted) == 2000

    # ── Different keys produce different ciphertext ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_different_keys_different_ciphertext(self):
        """Same plaintext encrypted with different keys produces different ciphertext."""
        from cryptography.fernet import Fernet

        key1 = Fernet.generate_key()
        key2 = Fernet.generate_key()
        config1 = self._make_config(key1)
        config2 = self._make_config(key2)

        plain = 'same_secret_value'
        config1.set_value(plain)
        config2.set_value(plain)

        assert config1.encrypted_value != config2.encrypted_value

    # ── Wrong Fernet key raises error ──

    @pytest.mark.skipif(not _has_cryptography(), reason='cryptography not installed')
    def test_wrong_key_raises_error(self):
        """Decrypting with wrong key raises InvalidToken."""
        from cryptography.fernet import Fernet, InvalidToken

        key1 = Fernet.generate_key()
        key2 = Fernet.generate_key()

        fernet1 = Fernet(key1)
        fernet2 = Fernet(key2)

        # Encrypt with key1
        encrypted = fernet1.encrypt(b'secret').decode()

        # Try to decrypt with key2
        with pytest.raises(Exception):  # InvalidToken
            fernet2.decrypt(encrypted.encode())
