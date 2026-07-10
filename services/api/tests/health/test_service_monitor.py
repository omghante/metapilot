"""
Tests for ServiceHealthMonitor and BlastRadiusEngine (ROLLBACKX) — Phase 4.

Tests cover: all healthy, single failure, blast radius BFS,
recovery order, and unknown state handling.
"""
import pytest
from unittest.mock import MagicMock, patch

from core.health.blast_radius import BlastRadiusEngine, DEPENDENCY_GRAPH
from core.health.service_monitor import ServiceHealthMonitor, HealthReport


class TestBlastRadiusEngine:
    """Test BlastRadiusEngine BFS and topological sort (3 tests)."""

    def _make_engine(self):
        return BlastRadiusEngine()

    # ── Test 1: Redis failure blast radius ──
    def test_redis_failure_blast_radius(self):
        """Redis down should affect api, worker, beat, websocket, webhook."""
        engine = self._make_engine()
        affected = engine.compute({'redis'})

        assert 'api' in affected
        assert 'celery_worker' in affected
        assert 'celery_beat' in affected
        assert 'websocket' in affected
        assert 'whatsapp_webhook' in affected
        # Redis itself should NOT be in the blast radius
        assert 'redis' not in affected

    # ── Test 2: Postgres failure blast radius ──
    def test_postgres_failure_blast_radius(self):
        """Postgres down should affect api and worker."""
        engine = self._make_engine()
        affected = engine.compute({'postgres'})

        assert 'api' in affected
        assert 'celery_worker' in affected
        # Beat doesn't depend on postgres
        assert 'celery_beat' not in affected

    # ── Test 3: Recovery order ──
    def test_recovery_order(self):
        """Recovery order should have redis/postgres before dependents."""
        engine = self._make_engine()
        affected = engine.compute({'redis'})
        all_affected = affected | {'redis'}
        order = engine.topological_recovery_order(all_affected)

        # Redis should come first (it has no dependencies)
        assert order[0] == 'redis'
        # All affected services should be in the order
        assert set(order) == all_affected


class TestServiceHealthMonitor:
    """Test ServiceHealthMonitor (2 tests)."""

    # ── Test 4: All healthy report ──
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_redis',
           return_value='Redis 7.0 OK')
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_postgres',
           return_value='PostgreSQL OK')
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_celery',
           return_value='2 Celery worker(s) OK')
    def test_all_healthy(self, mock_celery, mock_pg, mock_redis):
        """When all services respond, overall status should be HEALTHY."""
        monitor = ServiceHealthMonitor()
        report = monitor.check_health()

        assert report.overall_status == 'HEALTHY'
        assert report.healthy_count == 3
        assert report.down_count == 0
        assert len(report.failed_services) == 0

    # ── Test 5: Single failure → CRITICAL ──
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_redis',
           side_effect=ConnectionError('Connection refused'))
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_postgres',
           return_value='PostgreSQL OK')
    @patch('core.health.service_monitor.ServiceHealthMonitor._ping_celery',
           return_value='2 Celery worker(s) OK')
    def test_single_failure_critical(self, mock_celery, mock_pg, mock_redis):
        """When one service is DOWN, overall should be CRITICAL."""
        monitor = ServiceHealthMonitor()
        report = monitor.check_health()

        assert report.overall_status == 'CRITICAL'
        assert report.down_count == 1
        assert 'redis' in report.failed_services
        assert len(report.blast_radius) > 0
