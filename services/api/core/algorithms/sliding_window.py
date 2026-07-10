"""
SlidingWindow — Time-windowed metrics for distributed systems.

Tracks success/failure events and latency within a configurable time window
using Redis Sorted Sets. Used by the CORTEX retry engine to compute:
  - Signal F: Failure rate (fraction of failures in window)
  - Signal L: Latency deviation (normalized deviation from rolling average)

Gracefully degrades to an in-memory deque when Redis is unavailable.

Adapted from: CORTEX Algorithm (COordinated Retry Throttling and EXecution)
Original: Java — cortex.resilience.SlidingWindow
Ported to: Python — for MetaPilot scheduler integration

Usage:
    from core.algorithms import SlidingWindow

    window = SlidingWindow(redis_client=redis_conn, key_prefix='meta_api')
    window.record_success(latency_ms=45)
    window.record_failure(latency_ms=5000)

    print(window.failure_rate())       # 0.5
    print(window.latency_deviation())  # ~0.99 (5000ms is way above 45ms avg)
"""

import json
import logging
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Optional

logger = logging.getLogger(__name__)


@dataclass
class WindowEntry:
    """Single data point in the sliding window."""
    timestamp: float
    latency_ms: float
    success: bool


class SlidingWindow:
    """
    Redis-backed time-windowed metrics using Sorted Sets.

    Stores events with timestamp as score for efficient range queries.
    Automatically evicts entries older than window_seconds.

    Falls back to an in-memory deque if Redis is unavailable,
    providing per-worker isolation instead of cross-worker visibility.
    """

    def __init__(
        self,
        redis_client=None,
        key_prefix: str = 'sliding_window',
        window_seconds: int = 60,
        max_memory_entries: int = 1000,
    ):
        """
        Initialize sliding window.

        Args:
            redis_client: Redis connection instance. If None, uses in-memory fallback.
            key_prefix: Redis key prefix for namespacing.
            window_seconds: Size of the sliding window in seconds.
            max_memory_entries: Max entries for in-memory fallback deque.
        """
        self.redis = redis_client
        self.key_prefix = key_prefix
        self.window_seconds = window_seconds
        self.max_memory_entries = max_memory_entries

        # In-memory fallback
        self._memory_buffer: deque = deque(maxlen=max_memory_entries)

        # Redis keys
        self._events_key = f'{key_prefix}:events'
        self._degraded = False

    # ──────────────────────────────────────────────
    #  Recording
    # ──────────────────────────────────────────────

    def record_success(self, latency_ms: float) -> None:
        """Record a successful event with its latency."""
        self._record(latency_ms=latency_ms, success=True)

    def record_failure(self, latency_ms: float) -> None:
        """Record a failed event with its latency."""
        self._record(latency_ms=latency_ms, success=False)

    def _record(self, latency_ms: float, success: bool) -> None:
        """Internal: record an event to Redis or in-memory fallback."""
        now = time.time()
        entry = WindowEntry(timestamp=now, latency_ms=latency_ms, success=success)

        if self.redis and not self._degraded:
            try:
                data = json.dumps({
                    'latency_ms': latency_ms,
                    'success': success,
                    'ts': now,
                })
                pipe = self.redis.pipeline()
                pipe.zadd(self._events_key, {data: now})
                # Evict old entries
                pipe.zremrangebyscore(self._events_key, 0, now - self.window_seconds)
                # Auto-expire the key if no writes for 2x window
                pipe.expire(self._events_key, self.window_seconds * 2)
                pipe.execute()
                return
            except Exception as e:
                logger.warning(
                    'SlidingWindow Redis write failed, degrading to in-memory: %s', e
                )
                self._degraded = True

        # In-memory fallback
        self._memory_buffer.append(entry)

    # ──────────────────────────────────────────────
    #  Metrics
    # ──────────────────────────────────────────────

    def failure_rate(self) -> float:
        """
        Fraction of failures in the current window.

        Returns:
            float: Value between 0.0 (all success) and 1.0 (all failures).
                   Returns 0.0 if the window is empty.
        """
        entries = self._get_entries()
        if not entries:
            return 0.0
        failures = sum(1 for e in entries if not e.success)
        return failures / len(entries)

    def success_rate(self) -> float:
        """Fraction of successes in the current window."""
        return 1.0 - self.failure_rate()

    def latency_deviation(self) -> float:
        """
        Normalized deviation of recent latency from the rolling average.

        Computes how much the most recent latency deviates from the
        window average, normalized to 0.0-1.0.

        Returns:
            float: 0.0 = recent latency matches average.
                   1.0 = recent latency is 2x or more above average.
                   Returns 0.0 if insufficient data.
        """
        entries = self._get_entries()
        if len(entries) < 2:
            return 0.0

        latencies = [e.latency_ms for e in entries]
        avg = sum(latencies) / len(latencies)
        recent = latencies[-1]

        if avg <= 0:
            return 0.0

        # Normalize: 0.0 when recent==avg, 1.0 when recent >= 2*avg
        deviation = (recent - avg) / max(avg, 1.0)
        return min(1.0, max(0.0, deviation))

    def p99_latency(self) -> float:
        """
        99th percentile latency in the current window.

        Returns:
            float: p99 latency in milliseconds. 0.0 if window is empty.
        """
        entries = self._get_entries()
        if not entries:
            return 0.0

        latencies = sorted(e.latency_ms for e in entries)
        idx = max(0, int(len(latencies) * 0.99) - 1)
        return latencies[idx]

    def average_latency(self) -> float:
        """Average latency in the current window."""
        entries = self._get_entries()
        if not entries:
            return 0.0
        return sum(e.latency_ms for e in entries) / len(entries)

    def request_count(self) -> int:
        """Total number of events in the current window."""
        return len(self._get_entries())

    # ──────────────────────────────────────────────
    #  Internal: Data Retrieval
    # ──────────────────────────────────────────────

    def _get_entries(self) -> list:
        """Get all entries within the current time window."""
        now = time.time()
        cutoff = now - self.window_seconds

        if self.redis and not self._degraded:
            try:
                raw = self.redis.zrangebyscore(
                    self._events_key, cutoff, now
                )
                entries = []
                for item in raw:
                    data = json.loads(item)
                    entries.append(WindowEntry(
                        timestamp=data['ts'],
                        latency_ms=data['latency_ms'],
                        success=data['success'],
                    ))
                return entries
            except Exception as e:
                logger.warning(
                    'SlidingWindow Redis read failed, using in-memory: %s', e
                )
                self._degraded = True

        # In-memory fallback: filter by time window
        return [e for e in self._memory_buffer if e.timestamp >= cutoff]

    # ──────────────────────────────────────────────
    #  Utilities
    # ──────────────────────────────────────────────

    def reset(self) -> None:
        """Clear all entries from the window."""
        if self.redis and not self._degraded:
            try:
                self.redis.delete(self._events_key)
            except Exception:
                pass
        self._memory_buffer.clear()

    def recover_redis(self) -> bool:
        """
        Attempt to reconnect to Redis after degradation.

        Returns:
            True if Redis is available again, False otherwise.
        """
        if not self.redis:
            return False
        try:
            self.redis.ping()
            self._degraded = False
            logger.info('SlidingWindow Redis connection recovered')
            return True
        except Exception:
            return False

    def get_stats(self) -> dict:
        """Get a snapshot of all window metrics."""
        return {
            'failure_rate': round(self.failure_rate(), 4),
            'success_rate': round(self.success_rate(), 4),
            'average_latency_ms': round(self.average_latency(), 2),
            'p99_latency_ms': round(self.p99_latency(), 2),
            'latency_deviation': round(self.latency_deviation(), 4),
            'request_count': self.request_count(),
            'window_seconds': self.window_seconds,
            'degraded': self._degraded,
        }

    def __repr__(self) -> str:
        mode = 'redis' if (self.redis and not self._degraded) else 'memory'
        return (
            f'SlidingWindow(prefix={self.key_prefix!r}, '
            f'window={self.window_seconds}s, '
            f'mode={mode}, '
            f'entries={self.request_count()})'
        )
