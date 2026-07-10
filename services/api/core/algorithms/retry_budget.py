"""
RetryBudget — Self-regulating token bucket for retry budget management.

Controls the total number of retries allowed per time period using an
atomic Redis Lua script. Tokens are consumed on each retry attempt and
refilled at a steady rate + bonus tokens on successful requests.

This ensures the system never spends more retries than its budget allows,
even under heavy failure conditions.

Adapted from: CORTEX Algorithm (COordinated Retry Throttling and EXecution)
Original: Java — cortex.resilience.TokenBucket
Ported to: Python — for MetaPilot scheduler integration

Usage:
    from core.algorithms import RetryBudget

    budget = RetryBudget(redis_client=redis_conn, name='meta_api_retries')

    if budget.try_consume():
        # Retry the request
        ...
    else:
        # Budget exhausted — reject the retry
        ...

    # On success, reward the budget
    budget.refill_bonus(5)
"""

import logging
import time
from typing import Optional

logger = logging.getLogger(__name__)


class RetryBudget:
    """
    Redis-backed self-regulating token bucket for retry budget management.

    Uses an atomic Lua script for thread-safe token operations across
    multiple Celery workers. Falls back to in-memory tracking if Redis
    is unavailable.

    The budget is "self-regulating" because:
    - Tokens refill at a steady rate (time-based)
    - Successful requests add bonus tokens (reward healthy behavior)
    - Failed retries consume tokens (punish retry storms)
    - When tokens hit zero, all retries are blocked
    """

    # Atomic Lua script: consume tokens if available, refill based on elapsed time
    CONSUME_SCRIPT = """
    local key = KEYS[1]
    local capacity = tonumber(ARGV[1])
    local refill_rate = tonumber(ARGV[2])
    local now = tonumber(ARGV[3])
    local requested = tonumber(ARGV[4])

    local data = redis.call('HMGET', key, 'tokens', 'last_refill', 'total_consumed', 'total_rejected')
    local tokens = tonumber(data[1]) or capacity
    local last_refill = tonumber(data[2]) or now
    local total_consumed = tonumber(data[3]) or 0
    local total_rejected = tonumber(data[4]) or 0

    -- Refill based on elapsed time
    local elapsed = now - last_refill
    tokens = math.min(capacity, tokens + elapsed * refill_rate)

    if tokens >= requested then
        tokens = tokens - requested
        redis.call('HMSET', key,
            'tokens', tokens,
            'last_refill', now,
            'total_consumed', total_consumed + requested)
        redis.call('EXPIRE', key, 300)
        return 1
    end

    -- Not enough tokens — update refill time but don't consume
    redis.call('HMSET', key,
        'tokens', tokens,
        'last_refill', now,
        'total_rejected', total_rejected + 1)
    redis.call('EXPIRE', key, 300)
    return 0
    """

    # Atomic Lua script: add bonus tokens (capped at capacity)
    REFILL_SCRIPT = """
    local key = KEYS[1]
    local capacity = tonumber(ARGV[1])
    local bonus = tonumber(ARGV[2])
    local now = tonumber(ARGV[3])
    local refill_rate = tonumber(ARGV[4])

    local data = redis.call('HMGET', key, 'tokens', 'last_refill')
    local tokens = tonumber(data[1]) or capacity
    local last_refill = tonumber(data[2]) or now

    -- Apply time-based refill first
    local elapsed = now - last_refill
    tokens = math.min(capacity, tokens + elapsed * refill_rate)

    -- Then add bonus
    tokens = math.min(capacity, tokens + bonus)

    redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now)
    redis.call('EXPIRE', key, 300)
    return tokens
    """

    def __init__(
        self,
        redis_client=None,
        name: str = 'retry_budget',
        capacity: int = 500,
        refill_rate: float = 100.0,
        success_bonus: int = 5,
    ):
        """
        Initialize retry budget.

        Args:
            redis_client: Redis connection. If None, uses in-memory.
            name: Unique name for this budget.
            capacity: Maximum tokens in the bucket.
            refill_rate: Tokens refilled per second.
            success_bonus: Bonus tokens awarded per successful request.
        """
        self.redis = redis_client
        self.name = name
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.success_bonus = success_bonus

        # Redis key
        self._key = f'budget:{name}'

        # Registered Lua scripts
        self._consume_script = None
        self._refill_script = None

        # In-memory fallback
        self._mem_tokens = float(capacity)
        self._mem_last_refill = time.time()
        self._mem_total_consumed = 0
        self._mem_total_rejected = 0

        self._degraded = False

    # ──────────────────────────────────────────────
    #  Public API
    # ──────────────────────────────────────────────

    def try_consume(self, count: int = 1) -> bool:
        """
        Try to consume tokens from the budget.

        Args:
            count: Number of tokens to consume.

        Returns:
            True if tokens were available and consumed.
            False if budget is exhausted.
        """
        if self.redis and not self._degraded:
            try:
                if self._consume_script is None:
                    self._consume_script = self.redis.register_script(self.CONSUME_SCRIPT)
                result = self._consume_script(
                    keys=[self._key],
                    args=[self.capacity, self.refill_rate, time.time(), count]
                )
                return result == 1
            except Exception as e:
                logger.warning('RetryBudget Redis failed, using in-memory: %s', e)
                self._degraded = True

        # In-memory fallback
        return self._consume_memory(count)

    def refill_bonus(self, count: Optional[int] = None) -> None:
        """
        Add bonus tokens for a successful request.

        Args:
            count: Number of bonus tokens. Defaults to self.success_bonus.
        """
        bonus = count if count is not None else self.success_bonus

        if self.redis and not self._degraded:
            try:
                if self._refill_script is None:
                    self._refill_script = self.redis.register_script(self.REFILL_SCRIPT)
                self._refill_script(
                    keys=[self._key],
                    args=[self.capacity, bonus, time.time(), self.refill_rate]
                )
                return
            except Exception as e:
                logger.warning('RetryBudget Redis refill failed: %s', e)
                self._degraded = True

        # In-memory fallback
        self._refill_memory()
        self._mem_tokens = min(self.capacity, self._mem_tokens + bonus)

    def burn_rate(self) -> float:
        """
        Compute how fast the budget is being consumed.

        Returns:
            float: Value between 0.0 (budget full) and 1.0 (budget empty).
        """
        available = self.available()
        return 1.0 - (available / self.capacity) if self.capacity > 0 else 1.0

    def available(self) -> int:
        """
        Get number of tokens currently available.

        Returns:
            int: Available tokens (0 to capacity).
        """
        if self.redis and not self._degraded:
            try:
                data = self.redis.hgetall(self._key)
                if not data:
                    return self.capacity

                tokens = float(data.get(b'tokens', data.get('tokens', self.capacity)))
                last_refill = float(data.get(b'last_refill', data.get('last_refill', time.time())))

                # Apply time-based refill
                elapsed = time.time() - last_refill
                tokens = min(self.capacity, tokens + elapsed * self.refill_rate)
                return int(tokens)
            except Exception:
                self._degraded = True

        # In-memory fallback
        self._refill_memory()
        return int(self._mem_tokens)

    # ──────────────────────────────────────────────
    #  Internal: In-Memory Fallback
    # ──────────────────────────────────────────────

    def _consume_memory(self, count: int) -> bool:
        """In-memory: consume tokens with time-based refill."""
        self._refill_memory()

        if self._mem_tokens >= count:
            self._mem_tokens -= count
            self._mem_total_consumed += count
            return True

        self._mem_total_rejected += 1
        return False

    def _refill_memory(self) -> None:
        """In-memory: refill tokens based on elapsed time."""
        now = time.time()
        elapsed = now - self._mem_last_refill
        self._mem_tokens = min(
            self.capacity,
            self._mem_tokens + elapsed * self.refill_rate
        )
        self._mem_last_refill = now

    # ──────────────────────────────────────────────
    #  Utilities
    # ──────────────────────────────────────────────

    def reset(self) -> None:
        """Reset budget to full capacity."""
        if self.redis and not self._degraded:
            try:
                self.redis.delete(self._key)
            except Exception:
                pass

        self._mem_tokens = float(self.capacity)
        self._mem_last_refill = time.time()
        self._mem_total_consumed = 0
        self._mem_total_rejected = 0

    def recover_redis(self) -> bool:
        """Attempt to reconnect to Redis after degradation."""
        if not self.redis:
            return False
        try:
            self.redis.ping()
            self._degraded = False
            logger.info('RetryBudget [%s] Redis connection recovered', self.name)
            return True
        except Exception:
            return False

    def get_stats(self) -> dict:
        """Get current budget metrics."""
        if self.redis and not self._degraded:
            try:
                data = self.redis.hgetall(self._key)
                if data:
                    return {
                        'name': self.name,
                        'available': self.available(),
                        'capacity': self.capacity,
                        'burn_rate': round(self.burn_rate(), 4),
                        'refill_rate': self.refill_rate,
                        'success_bonus': self.success_bonus,
                        'total_consumed': int(data.get(b'total_consumed', data.get('total_consumed', 0))),
                        'total_rejected': int(data.get(b'total_rejected', data.get('total_rejected', 0))),
                        'degraded': False,
                    }
            except Exception:
                pass

        return {
            'name': self.name,
            'available': int(self._mem_tokens),
            'capacity': self.capacity,
            'burn_rate': round(self.burn_rate(), 4),
            'refill_rate': self.refill_rate,
            'success_bonus': self.success_bonus,
            'total_consumed': self._mem_total_consumed,
            'total_rejected': self._mem_total_rejected,
            'degraded': True,
        }

    def __repr__(self) -> str:
        return (
            f'RetryBudget(name={self.name!r}, '
            f'available={self.available()}/{self.capacity}, '
            f'burn_rate={self.burn_rate():.2f})'
        )
