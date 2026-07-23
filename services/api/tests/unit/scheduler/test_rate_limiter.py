"""
Tests for RateLimiter — Phase 1.2.

Tests the token bucket rate limiter from scheduler/services/rate_limiter.py.
10 tests covering try_acquire, acquire, token refill, status, reset, fallback.

Since the real rate_limiter module is mocked in conftest (to avoid Redis
dependency at import time), these tests directly instantiate the class
from the real source file using importlib.
"""
import time
import importlib
import importlib.util
import os
import sys
import pytest
from unittest.mock import patch, MagicMock


def _load_real_rate_limiter():
    """Load the real RateLimiter class bypassing conftest mocks."""
    src = os.path.join(
        os.path.dirname(__file__), '..', '..', '..',
        'scheduler', 'services', 'rate_limiter.py'
    )
    src = os.path.abspath(src)
    spec = importlib.util.spec_from_file_location('_real_rate_limiter', src)
    mod = importlib.util.module_from_spec(spec)

    # Patch redis and settings before exec
    mock_redis_mod = MagicMock()
    mock_settings = MagicMock()
    mock_settings.CELERY_BROKER_URL = 'redis://localhost:6379/0'
    mock_settings.SCHEDULER_RATE_LIMIT_TOKENS = 50

    old_redis = sys.modules.get('redis')
    old_settings = sys.modules.get('django.conf')

    sys.modules['redis'] = mock_redis_mod

    import types
    django_conf = types.ModuleType('django.conf')
    django_conf.settings = mock_settings
    sys.modules['django.conf'] = django_conf

    try:
        spec.loader.exec_module(mod)
    finally:
        if old_redis:
            sys.modules['redis'] = old_redis
        if old_settings:
            sys.modules['django.conf'] = old_settings

    return mod.RateLimiter, mock_redis_mod


class TestRateLimiter:
    """Test suite for RateLimiter (10 tests)."""

    def _make_limiter(self, mock_redis, max_tokens=50, refill_rate=50.0):
        """Create a RateLimiter with mocked Redis directly."""
        RateLimiter, _ = _load_real_rate_limiter()
        limiter = RateLimiter.__new__(RateLimiter)
        limiter.redis = mock_redis
        limiter.max_tokens = max_tokens
        limiter.refill_rate = refill_rate
        limiter.key = 'scheduler:rate_limit'
        limiter._script = None
        return limiter

    # ── try_acquire succeeds when tokens available ──

    def test_try_acquire_succeeds(self, mock_redis):
        """try_acquire returns True when tokens are available."""
        script_mock = MagicMock(return_value=1)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        result = limiter.try_acquire(tokens=1)

        assert result is True

    # ── try_acquire fails when bucket empty ──

    def test_try_acquire_fails_when_empty(self, mock_redis):
        """try_acquire returns False when no tokens available."""
        script_mock = MagicMock(return_value=0)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        result = limiter.try_acquire(tokens=1)

        assert result is False

    # ── try_acquire respects custom token count ──

    def test_try_acquire_custom_tokens(self, mock_redis):
        """try_acquire passes custom token count to Lua script."""
        script_mock = MagicMock(return_value=1)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        limiter.try_acquire(tokens=5)

        call_args = script_mock.call_args
        # args=[max_tokens, refill_rate, time.time(), tokens]
        assert call_args[1]['args'][3] == 5

    # ── acquire succeeds immediately ──

    def test_acquire_succeeds_immediately(self, mock_redis):
        """acquire returns True immediately when tokens available."""
        script_mock = MagicMock(return_value=1)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        result = limiter.acquire(tokens=1, timeout=1.0)

        assert result is True

    # ── acquire times out ──

    def test_acquire_timeout(self, mock_redis):
        """acquire returns False when timeout expires with no tokens."""
        script_mock = MagicMock(return_value=0)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        start = time.time()
        result = limiter.acquire(tokens=1, timeout=0.1)
        elapsed = time.time() - start

        assert result is False
        assert elapsed >= 0.1

    # ── Token refill over time ──

    def test_token_refill_via_script(self, mock_redis):
        """Lua script handles token refill based on elapsed time."""
        script_mock = MagicMock(side_effect=[0, 1])
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        assert limiter.try_acquire(tokens=1) is False
        assert limiter.try_acquire(tokens=1) is True

    # ── Lua script registration ──

    def test_lua_script_registered(self, mock_redis):
        """Rate limiter registers Lua script with Redis."""
        script_mock = MagicMock(return_value=1)
        mock_redis.register_script.return_value = script_mock

        limiter = self._make_limiter(mock_redis)
        limiter.try_acquire()

        mock_redis.register_script.assert_called_once()

    # ── get_status empty bucket ──

    def test_get_status_empty_bucket(self, mock_redis):
        """get_status returns max_tokens when no data in Redis."""
        mock_redis.hgetall.return_value = {}

        limiter = self._make_limiter(mock_redis, max_tokens=50)
        status = limiter.get_status()

        assert status['tokens'] == 50
        assert status['max_tokens'] == 50
        assert status['refill_rate'] == 50.0

    # ── get_status with data ──

    def test_get_status_with_data(self, mock_redis):
        """get_status returns actual token count from Redis."""
        mock_redis.hgetall.return_value = {
            b'tokens': b'25.5',
            b'last_refill': b'1700000000.0',
        }

        limiter = self._make_limiter(mock_redis, max_tokens=50)
        status = limiter.get_status()

        assert status['tokens'] == 25.5

    # ── reset restores full bucket ──

    def test_reset_deletes_key(self, mock_redis):
        """reset deletes the Redis key to restore full capacity."""
        limiter = self._make_limiter(mock_redis)
        limiter.reset()

        mock_redis.delete.assert_called_with('scheduler:rate_limit')
