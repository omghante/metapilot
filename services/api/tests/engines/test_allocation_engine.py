"""
Tests for CampaignAllocator (RAPID) — Phase 5.

Tests cover: propagation reduction, forced assignment, load balance,
greedy solve, and empty workers fallback.
"""
import pytest

from campaigns.services.allocation_engine import (
    CampaignAllocator, AllocatorConfig, WorkerSnapshot,
)


class TestCampaignAllocator:
    """Test suite for CampaignAllocator (5 tests)."""

    def _make_allocator(self, **config_overrides):
        config = AllocatorConfig(**config_overrides) if config_overrides else None
        return CampaignAllocator(config=config)

    def _make_workers(self, specs):
        """Create workers from list of (name, active, concurrency) tuples."""
        return [
            WorkerSnapshot(name=n, active_tasks=a, max_concurrency=c)
            for n, a, c in specs
        ]

    # ── Test 1: Propagation eliminates overloaded workers ──
    def test_propagation_reduction(self):
        """Overloaded workers (>85% load) should be eliminated."""
        allocator = self._make_allocator(max_worker_load=0.85)
        workers = self._make_workers([
            ('w1', 2, 10),   # 20% load — OK
            ('w2', 9, 10),   # 90% load — ELIMINATED
            ('w3', 5, 10),   # 50% load — OK
        ])
        result = allocator.allocate(
            total_recipients=3000,
            batch_size=1000,
            workers=workers,
        )
        # w2 should not receive any batches
        assigned_workers = {a.worker for a in result.assignments}
        assert 'w2' not in assigned_workers
        assert result.reduction_from_propagation == 1

    # ── Test 2: Forced assignment detection ──
    def test_forced_assignment(self):
        """When only 1 worker available, assignments should be forced."""
        allocator = self._make_allocator()
        workers = self._make_workers([
            ('w1', 1, 10),  # Only available worker
        ])
        result = allocator.allocate(
            total_recipients=3000,
            batch_size=1000,
            workers=workers,
        )
        assert result.forced_count == 3  # All 3 batches forced
        assert all(a.forced for a in result.assignments)

    # ── Test 3: Load balancing ──
    def test_load_balance(self):
        """Batches should be distributed evenly across workers."""
        allocator = self._make_allocator()
        workers = self._make_workers([
            ('w1', 0, 10),
            ('w2', 0, 10),
            ('w3', 0, 10),
        ])
        result = allocator.allocate(
            total_recipients=6000,
            batch_size=1000,
            workers=workers,
        )
        # 6 batches across 3 workers → 2 each
        assert result.total_batches == 6
        assert result.workers_used == 3
        assert result.load_variance < 0.1  # Should be perfectly balanced

    # ── Test 4: Greedy least-loaded solve ──
    def test_greedy_least_loaded(self):
        """Worker with lowest load should get the first batch."""
        allocator = self._make_allocator()
        workers = self._make_workers([
            ('w1', 8, 10),   # 80% load
            ('w2', 2, 10),   # 20% load — least loaded
        ])
        result = allocator.allocate(
            total_recipients=1000,
            batch_size=1000,
            workers=workers,
        )
        assert result.assignments[0].worker == 'w2'

    # ── Test 5: Empty workers → fallback ──
    def test_empty_workers_fallback(self):
        """When no workers detected, should use fallback allocation."""
        allocator = self._make_allocator()
        result = allocator.allocate(
            total_recipients=5000,
            batch_size=1000,
            workers=[],  # No workers
        )
        assert result.total_batches == 5
        assert result.workers_used == 1
        assert result.assignments[0].queue == 'jobs'  # Default queue
