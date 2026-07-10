"""
Shared test fixtures for MetaPilot algorithm tests.

Handles Django/Celery bootstrapping so tests can run standalone
without a full Django server or Docker environment.

Usage:
    pytest tests/ -v
    pytest tests/algorithms/ -v
    pytest tests/engines/test_cortex_retry.py -v
"""
import os
import sys
import types
import pytest
from unittest.mock import MagicMock

# ──────────────────────────────────────────────────────
#  Bootstrap: Mock heavy dependencies before any import
# ──────────────────────────────────────────────────────

# 1. Set Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

# 2. Mock celery BEFORE core.__init__ imports it
_celery_mock = types.ModuleType('celery')
_celery_mock.Celery = MagicMock(return_value=MagicMock())
_celery_mock.shared_task = lambda *a, **kw: (lambda fn: fn) if not a else a[0]
_celery_mock.current_app = MagicMock()
sys.modules['celery'] = _celery_mock
sys.modules['celery.result'] = MagicMock()

# 3. Setup Django with minimal settings
import django
from django.conf import settings
if not settings.configured:
    settings.configure(
        DATABASES={
            'default': {
                'ENGINE': 'django.db.backends.sqlite3',
                'NAME': ':memory:',
            }
        },
        INSTALLED_APPS=[
            'django.contrib.contenttypes',
            'django.contrib.auth',
        ],
        DEFAULT_AUTO_FIELD='django.db.models.BigAutoField',
        CELERY_BROKER_URL='redis://localhost:6379/0',
        SERVER_ID='test_server',
        SCHEDULER_RETRY_DELAYS=[60, 300, 900],
        SCHEDULER_BATCH_SIZE=20,
    )
    django.setup()

# 4. Now mock the specific heavy modules that import Django models
#    We create proper module objects so submodule imports work

# Mock scheduler.models (has Django ORM models)
_sched_models = types.ModuleType('scheduler.models')
_sched_models.SchedulerJob = MagicMock()
_sched_models.SchedulerJobRecipient = MagicMock()
_sched_models.SchedulerJobStatus = MagicMock()
_sched_models.SchedulerJobStatus.PENDING = 'PENDING'
_sched_models.SchedulerJobStatus.FAILED = 'FAILED'
_sched_models.SchedulerJobStatus.PARTIAL_FAILURE = 'PARTIAL_FAILURE'
_sched_models.RecipientStatus = MagicMock()
_sched_models.RecipientStatus.PENDING = 'PENDING'
sys.modules['scheduler.models'] = _sched_models

# Mock messaging.models (for REFLUX webhook cross-referencing)
_msg = types.ModuleType('messaging')
_msg_models = types.ModuleType('messaging.models')
_msg_models.Message = MagicMock()
_msg_models.MessageStatus = MagicMock()
_msg_models.MessageStatus.DELIVERED = 'DELIVERED'
_msg_models.MessageStatus.READ = 'READ'
sys.modules['messaging'] = _msg
sys.modules['messaging.models'] = _msg_models

# Mock campaigns.models (for scheduler_service imports)
_camp = types.ModuleType('campaigns')
_camp_models = types.ModuleType('campaigns.models')
_camp_models.CampaignMessage = MagicMock()
_camp_models.CampaignMessageStatus = MagicMock()
sys.modules['campaigns.models'] = _camp_models

# Mock async_whatsapp and rate_limiter (scheduler.services.__init__ imports them)
_async_wa = types.ModuleType('scheduler.services.async_whatsapp')
_async_wa.AsyncWhatsAppClient = MagicMock()
sys.modules['scheduler.services.async_whatsapp'] = _async_wa

_rate_lim = types.ModuleType('scheduler.services.rate_limiter')
_rate_lim.RateLimiter = MagicMock()
sys.modules['scheduler.services.rate_limiter'] = _rate_lim

# Mock django_celery_beat
sys.modules['django_celery_beat'] = MagicMock()
sys.modules['django_celery_beat.schedulers'] = MagicMock()

# Mock drf_spectacular
sys.modules['drf_spectacular'] = MagicMock()
sys.modules['drf_spectacular.utils'] = MagicMock()
sys.modules['drf_spectacular.types'] = MagicMock()

# Mock rest_framework
sys.modules.setdefault('rest_framework', MagicMock())
sys.modules.setdefault('rest_framework.decorators', MagicMock())
sys.modules.setdefault('rest_framework.response', MagicMock())
sys.modules.setdefault('rest_framework.viewsets', MagicMock())
sys.modules.setdefault('rest_framework.permissions', MagicMock())
sys.modules.setdefault('rest_framework.serializers', MagicMock())
sys.modules.setdefault('rest_framework.routers', MagicMock())
sys.modules.setdefault('rest_framework.pagination', MagicMock())
sys.modules.setdefault('rest_framework.filters', MagicMock())
sys.modules.setdefault('django_filters', MagicMock())
sys.modules.setdefault('django_filters.rest_framework', MagicMock())


# ──────────────────────────────────────────────────────
#  Fixtures
# ──────────────────────────────────────────────────────

@pytest.fixture
def mock_redis():
    """
    Provides a MagicMock Redis client for tests that need Redis
    without requiring a live Redis connection.
    """
    client = MagicMock()
    client.ping.return_value = True
    client.get.return_value = None
    client.set.return_value = True
    client.setex.return_value = True
    client.sismember.return_value = False
    client.sadd.return_value = 1
    client.hget.return_value = None
    client.hincrby.return_value = 1
    pipe = MagicMock()
    pipe.__enter__ = MagicMock(return_value=pipe)
    pipe.__exit__ = MagicMock(return_value=False)
    pipe.execute.return_value = [True, True, 1, True, 1, True]
    client.pipeline.return_value = pipe
    return client


@pytest.fixture
def mock_job():
    """Provides a minimal mock SchedulerJob for tests."""
    from dataclasses import dataclass

    @dataclass
    class MockSchedulerJob:
        id: str = 'test-job-001'
        template_type: str = 'standard'
        priority: int = 5
        retry_count: int = 0
        max_retries: int = 3
        tenant_id: str = 'tenant-001'

    return MockSchedulerJob()
