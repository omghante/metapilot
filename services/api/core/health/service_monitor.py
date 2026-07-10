"""
ROLLBACKX — Service Health Monitor.

Multi-layer service health monitoring with dependency-aware failure detection.
Pings all critical MetaPilot services (Redis, PostgreSQL, Celery, HTTP endpoints)
and produces a unified HealthReport.

Each service ping is isolated — one service failure doesn't block others.
Results are cached in Redis for dashboard consumption.

Adapted from: ROLLBACKX Algorithm (Dependency-Aware Rollback & Health Monitor)
Original: Java — rollbackx.api.DeploymentEngine.healthCheck()
Ported to: Python — for MetaPilot infrastructure monitoring

Usage:
    from core.health import ServiceHealthMonitor

    monitor = ServiceHealthMonitor()
    report = monitor.check_health()

    print(report.overall_status)  # HEALTHY / DEGRADED / CRITICAL
    for svc in report.services:
        print(f"  {svc.name}: {svc.status} ({svc.latency_ms:.0f}ms)")
"""

import logging
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from typing import Dict, List, Optional

from django.conf import settings
from django.utils import timezone

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────
#  Data Classes
# ──────────────────────────────────────────────────────

@dataclass
class ServiceHealth:
    """Health status of a single service."""
    name: str
    status: str             # HEALTHY | DEGRADED | DOWN | UNKNOWN
    latency_ms: float = 0.0
    detail: str = ''
    checked_at: str = ''

    def to_dict(self) -> dict:
        return {
            'name': self.name,
            'status': self.status,
            'latency_ms': round(self.latency_ms, 2),
            'detail': self.detail,
            'checked_at': self.checked_at,
        }


@dataclass
class HealthReport:
    """Aggregated health report for all services."""
    overall_status: str                     # HEALTHY | DEGRADED | CRITICAL
    services: List[ServiceHealth] = field(default_factory=list)
    failed_services: List[str] = field(default_factory=list)
    healthy_count: int = 0
    degraded_count: int = 0
    down_count: int = 0
    total_check_ms: float = 0.0
    checked_at: str = ''
    blast_radius: List[str] = field(default_factory=list)
    recovery_order: List[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            'overall_status': self.overall_status,
            'services': [s.to_dict() for s in self.services],
            'failed_services': self.failed_services,
            'healthy_count': self.healthy_count,
            'degraded_count': self.degraded_count,
            'down_count': self.down_count,
            'total_check_ms': round(self.total_check_ms, 2),
            'checked_at': self.checked_at,
            'blast_radius': self.blast_radius,
            'recovery_order': self.recovery_order,
        }


# ──────────────────────────────────────────────────────
#  Service Health Monitor
# ──────────────────────────────────────────────────────

# Latency threshold (ms) — above this, service is DEGRADED
DEGRADED_THRESHOLD_MS = 500.0

# Service dependency graph (used by BlastRadiusEngine)
# Format: service → list of services it depends on
DEPENDENCY_GRAPH = {
    'api': ['redis', 'postgres'],
    'celery_worker': ['redis', 'postgres'],
    'celery_beat': ['redis'],
    'websocket': ['redis'],
    'whatsapp_webhook': ['api', 'redis'],
}


class ServiceHealthMonitor:
    """
    Multi-layer service health monitor.

    Pings each critical MetaPilot service independently and produces
    a unified HealthReport. Integrates with BlastRadiusEngine to
    identify downstream impact of any failures.
    """

    def __init__(self, redis_client=None):
        """
        Initialize health monitor.

        Args:
            redis_client: Redis connection for caching reports.
        """
        self.redis = redis_client
        self._cache_key = 'rollbackx:health:latest'
        self._cache_ttl = 120  # Cache for 2 minutes

    # ──────────────────────────────────────────────
    #  Main API: check_health()
    # ──────────────────────────────────────────────

    def check_health(self) -> HealthReport:
        """
        Run health checks on all services and produce a report.

        Each check is isolated — one failure doesn't block others.
        Results are cached in Redis for dashboard consumption.

        Returns:
            HealthReport with per-service status and blast radius.
        """
        start = time.time()
        now = timezone.now().isoformat()

        services = []
        failed = []

        # Run all health checks
        checks = OrderedDict([
            ('redis', self._ping_redis),
            ('postgres', self._ping_postgres),
            ('celery_worker', self._ping_celery),
        ])

        for name, check_fn in checks.items():
            health = self._ping_service(name, check_fn)
            services.append(health)
            if health.status == 'DOWN':
                failed.append(name)

        # Count statuses
        healthy = sum(1 for s in services if s.status == 'HEALTHY')
        degraded = sum(1 for s in services if s.status == 'DEGRADED')
        down = sum(1 for s in services if s.status == 'DOWN')

        # Overall status
        if down > 0:
            overall = 'CRITICAL'
        elif degraded > 0:
            overall = 'DEGRADED'
        else:
            overall = 'HEALTHY'

        # Blast radius analysis (if any failures)
        blast_radius = []
        recovery_order = []
        if failed:
            from .blast_radius import BlastRadiusEngine
            engine = BlastRadiusEngine()
            blast_radius = sorted(engine.compute(set(failed)))
            recovery_order = engine.topological_recovery_order(set(blast_radius))

        total_ms = (time.time() - start) * 1000

        report = HealthReport(
            overall_status=overall,
            services=services,
            failed_services=failed,
            healthy_count=healthy,
            degraded_count=degraded,
            down_count=down,
            total_check_ms=total_ms,
            checked_at=now,
            blast_radius=blast_radius,
            recovery_order=recovery_order,
        )

        # Cache in Redis
        self._cache_report(report)

        logger.info(
            'ROLLBACKX health check: %s (%d healthy, %d degraded, %d down) '
            'in %.0fms. Blast radius: %s',
            overall, healthy, degraded, down, total_ms, blast_radius or 'none'
        )

        return report

    # ──────────────────────────────────────────────
    #  Service Ping Wrappers
    # ──────────────────────────────────────────────

    def _ping_service(self, name: str, check_fn) -> ServiceHealth:
        """
        Safely execute a health check with latency timing.

        Each check is isolated — exceptions are caught and reported
        as DOWN status without affecting other checks.
        """
        start = time.time()
        checked_at = timezone.now().isoformat()

        try:
            detail = check_fn()
            latency_ms = (time.time() - start) * 1000

            if latency_ms > DEGRADED_THRESHOLD_MS:
                status = 'DEGRADED'
                detail = f'{detail} (slow: {latency_ms:.0f}ms)'
            else:
                status = 'HEALTHY'

            return ServiceHealth(
                name=name,
                status=status,
                latency_ms=latency_ms,
                detail=detail,
                checked_at=checked_at,
            )
        except Exception as e:
            latency_ms = (time.time() - start) * 1000
            return ServiceHealth(
                name=name,
                status='DOWN',
                latency_ms=latency_ms,
                detail=str(e),
                checked_at=checked_at,
            )

    # ──────────────────────────────────────────────
    #  Individual Service Checks
    # ──────────────────────────────────────────────

    def _ping_redis(self) -> str:
        """Ping Redis via PING command."""
        import redis as redis_lib
        url = getattr(settings, 'CELERY_BROKER_URL', 'redis://localhost:6379/0')
        client = redis_lib.from_url(url, socket_timeout=3)
        result = client.ping()
        if not result:
            raise ConnectionError('Redis PING returned False')
        info = client.info('server')
        version = info.get('redis_version', 'unknown')
        return f'Redis {version} OK'

    def _ping_postgres(self) -> str:
        """Ping PostgreSQL via SELECT 1."""
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            result = cursor.fetchone()
            if result != (1,):
                raise ConnectionError('Postgres SELECT 1 failed')
        return 'PostgreSQL OK'

    def _ping_celery(self) -> str:
        """Ping Celery workers via inspect.ping()."""
        from celery import current_app
        inspector = current_app.control.inspect(timeout=3)
        ping_result = inspector.ping()
        if not ping_result:
            raise ConnectionError('No Celery workers responding')
        worker_count = len(ping_result)
        return f'{worker_count} Celery worker(s) OK'

    # ──────────────────────────────────────────────
    #  Redis Cache
    # ──────────────────────────────────────────────

    def _cache_report(self, report: HealthReport) -> None:
        """Cache the latest health report in Redis for dashboard API."""
        if not self.redis:
            # Try to create a Redis client
            try:
                import redis as redis_lib
                url = getattr(settings, 'CELERY_BROKER_URL', 'redis://localhost:6379/0')
                self.redis = redis_lib.from_url(url, socket_timeout=3)
            except Exception:
                return

        try:
            import json
            self.redis.setex(
                self._cache_key,
                self._cache_ttl,
                json.dumps(report.to_dict())
            )
        except Exception as e:
            logger.debug('Failed to cache health report: %s', e)

    def get_cached_report(self) -> Optional[dict]:
        """Get the latest cached health report from Redis."""
        if not self.redis:
            try:
                import redis as redis_lib
                url = getattr(settings, 'CELERY_BROKER_URL', 'redis://localhost:6379/0')
                self.redis = redis_lib.from_url(url, socket_timeout=3)
            except Exception:
                return None

        try:
            import json
            data = self.redis.get(self._cache_key)
            if data:
                return json.loads(data)
        except Exception:
            pass
        return None

    def __repr__(self) -> str:
        return 'ServiceHealthMonitor(services=redis,postgres,celery)'
