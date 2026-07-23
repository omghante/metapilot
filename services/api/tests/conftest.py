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
_sched_models.SchedulerJobStatus.PROCESSING = 'PROCESSING'
_sched_models.SchedulerJobStatus.COMPLETED = 'COMPLETED'
_sched_models.SchedulerJobStatus.FAILED = 'FAILED'
_sched_models.SchedulerJobStatus.PARTIAL_FAILURE = 'PARTIAL_FAILURE'
_sched_models.SchedulerJobStatus.CANCELLED = 'CANCELLED'
_sched_models.RecipientStatus = MagicMock()
_sched_models.RecipientStatus.PENDING = 'PENDING'
_sched_models.RecipientStatus.SENT = 'SENT'
_sched_models.RecipientStatus.FAILED = 'FAILED'
sys.modules['scheduler.models'] = _sched_models

# Mock messaging.models (for REFLUX webhook cross-referencing)
_msg = types.ModuleType('messaging')
_msg.__path__ = [os.path.join(os.path.dirname(__file__), '..', 'messaging')]
_msg.__package__ = 'messaging'
_msg_models = types.ModuleType('messaging.models')
_msg_models.Message = MagicMock()
_msg_models.MessageStatus = MagicMock()
_msg_models.MessageStatus.PENDING = 'PENDING'
_msg_models.MessageStatus.SENT = 'SENT'
_msg_models.MessageStatus.DELIVERED = 'DELIVERED'
_msg_models.MessageStatus.READ = 'READ'
_msg_models.MessageStatus.FAILED = 'FAILED'
_msg_models.MessageType = MagicMock()
_msg_models.MessageType.TEXT = 'TEXT'
_msg_models.MessageType.TEMPLATE = 'TEMPLATE'
_msg_models.Contact = MagicMock()
_msg_models.Conversation = MagicMock()
_msg_models.MessageDirection = MagicMock()
_msg_models.MessageDirection.INBOUND = 'INBOUND'
_msg_models.MessageDirection.OUTBOUND = 'OUTBOUND'
_msg_models.ConversationStatus = MagicMock()
_msg_models.ConversationStatus.ACTIVE = 'ACTIVE'
sys.modules['messaging'] = _msg
sys.modules['messaging.models'] = _msg_models

# Mock campaigns.models (for scheduler_service imports)
_camp = types.ModuleType('campaigns')
_camp_models = types.ModuleType('campaigns.models')
_camp_models.Campaign = MagicMock()
_camp_models.CampaignMessage = MagicMock()
_camp_models.CampaignMessageStatus = MagicMock()
_camp_models.CampaignMessageStatus.PENDING = 'PENDING'
_camp_models.CampaignMessageStatus.PROCESSING = 'PROCESSING'
_camp_models.CampaignMessageStatus.SENT = 'SENT'
_camp_models.CampaignMessageStatus.FAILED = 'FAILED'
_camp_models.CampaignMessageStatus.CANCELLED = 'CANCELLED'
_camp_models.CampaignStatus = MagicMock()
_camp_models.CampaignStatus.DRAFT = 'DRAFT'
_camp_models.CampaignStatus.SCHEDULED = 'SCHEDULED'
_camp_models.CampaignStatus.ACTIVE = 'ACTIVE'
_camp_models.CampaignStatus.COMPLETED = 'COMPLETED'
_camp_models.CampaignStatus.CANCELLED = 'CANCELLED'
sys.modules['campaigns'] = _camp
sys.modules['campaigns.models'] = _camp_models

# Mock campaigns.services subpackage (for allocation_engine tests)
_camp_services = types.ModuleType('campaigns.services')
_camp_services.__path__ = [os.path.join(os.path.dirname(__file__), '..', 'campaigns', 'services')]
_camp_services.__package__ = 'campaigns.services'
sys.modules['campaigns.services'] = _camp_services

# Mock tenants.models (for tests that import tenant models)
_tenants = types.ModuleType('tenants')
_tenants_models = types.ModuleType('tenants.models')
_tenants_models.Tenant = MagicMock()
_tenants_models.Agency = MagicMock()
_tenants_models.TenantConfig = MagicMock()
_tenants_models.ConfigProvider = MagicMock()
_tenants_models.ConfigProvider.META_WHATSAPP = 'META_WHATSAPP'
_tenants_models.AuditLog = MagicMock()
_tenants_models.FeatureFlag = MagicMock()
_tenants_models.TenantStatus = MagicMock()
_tenants_models.TenantStatus.ACTIVE = 'ACTIVE'
_tenants_models.TenantStatus.SUSPENDED = 'SUSPENDED'
sys.modules.setdefault('tenants', _tenants)
sys.modules.setdefault('tenants.models', _tenants_models)

# Mock users.models
_users = types.ModuleType('users')
_users_models = types.ModuleType('users.models')
_users_models.User = MagicMock()
_users_models.UserRole = MagicMock()
_users_models.UserRole.SUPER_ADMIN = 'SUPER_ADMIN'
_users_models.UserRole.AGENCY_ADMIN = 'AGENCY_ADMIN'
_users_models.UserRole.TENANT_ADMIN = 'TENANT_ADMIN'
_users_models.UserRole.TENANT_USER = 'TENANT_USER'
sys.modules.setdefault('users', _users)
sys.modules.setdefault('users.models', _users_models)
sys.modules.setdefault('users.serializers', MagicMock())

# Mock notifications
sys.modules.setdefault('notifications', MagicMock())
sys.modules.setdefault('notifications.services', MagicMock())

# Mock analytics
sys.modules.setdefault('analytics', MagicMock())
sys.modules.setdefault('analytics.views', MagicMock())

# Mock templates
sys.modules.setdefault('templates', MagicMock())
sys.modules.setdefault('templates.views', MagicMock())

# Mock tenants middleware and serializers
sys.modules.setdefault('tenants.middleware', MagicMock())
sys.modules.setdefault('tenants.serializers', MagicMock())

# Mock api module
sys.modules.setdefault('api.permissions', MagicMock())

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
sys.modules.setdefault('rest_framework.views', MagicMock())
sys.modules.setdefault('rest_framework.generics', MagicMock())
sys.modules.setdefault('rest_framework.status', MagicMock())
sys.modules.setdefault('rest_framework_simplejwt', MagicMock())
sys.modules.setdefault('rest_framework_simplejwt.tokens', MagicMock())
sys.modules.setdefault('rest_framework_simplejwt.views', MagicMock())
sys.modules.setdefault('django_filters', MagicMock())
sys.modules.setdefault('django_filters.rest_framework', MagicMock())

# Mock channels (for WebSocket tests)
sys.modules.setdefault('channels', MagicMock())
sys.modules.setdefault('channels.generic', MagicMock())
sys.modules.setdefault('channels.generic.websocket', MagicMock())
sys.modules.setdefault('channels.layers', MagicMock())
sys.modules.setdefault('asgiref', MagicMock())
sys.modules.setdefault('asgiref.sync', MagicMock())


# ──────────────────────────────────────────────────────
#  Fixtures — Existing (Algorithm Tests)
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
    client.hgetall.return_value = {}
    client.hincrby.return_value = 1
    client.delete.return_value = True
    pipe = MagicMock()
    pipe.__enter__ = MagicMock(return_value=pipe)
    pipe.__exit__ = MagicMock(return_value=False)
    pipe.execute.return_value = [True, True, 1, True, 1, True]
    client.pipeline.return_value = pipe
    # Script registration for rate limiter
    script_mock = MagicMock(return_value=1)
    client.register_script.return_value = script_mock
    return client


@pytest.fixture
def mock_job():
    """Provides a minimal mock SchedulerJob for tests."""
    from tests.factories.scheduler_factory import SchedulerJobFactory
    return SchedulerJobFactory()


# ──────────────────────────────────────────────────────
#  Fixtures — New (Phase 0+)
# ──────────────────────────────────────────────────────

@pytest.fixture
def tenant():
    """Provides a default test tenant."""
    from tests.factories.tenant_factory import TenantFactory
    return TenantFactory(name='Test Tenant', status='ACTIVE')


@pytest.fixture
def tenant_b():
    """Provides a second tenant for isolation tests."""
    from tests.factories.tenant_factory import TenantFactory
    return TenantFactory(name='Other Tenant', status='ACTIVE')


@pytest.fixture
def agency():
    """Provides a default test agency."""
    from tests.factories.tenant_factory import AgencyFactory
    return AgencyFactory(name='Test Agency')


@pytest.fixture
def user(tenant):
    """Provides a default tenant user."""
    from tests.factories.user_factory import UserFactory
    return UserFactory.tenant_user(tenant=tenant)


@pytest.fixture
def admin_user(tenant):
    """Provides a tenant admin user."""
    from tests.factories.user_factory import UserFactory
    return UserFactory.tenant_admin(tenant=tenant)


@pytest.fixture
def super_admin():
    """Provides a super admin user."""
    from tests.factories.user_factory import UserFactory
    return UserFactory.super_admin()


@pytest.fixture
def agency_admin(agency):
    """Provides an agency admin user."""
    from tests.factories.user_factory import UserFactory
    return UserFactory.agency_admin(agency=agency)


@pytest.fixture
def campaign(tenant):
    """Provides a default test campaign."""
    from tests.factories.campaign_factory import CampaignFactory
    return CampaignFactory(tenant=tenant)


@pytest.fixture
def contact(tenant):
    """Provides a default test contact."""
    from tests.factories.contact_factory import ContactFactory
    return ContactFactory(tenant=tenant, phone='919011156314', name='Test Contact')


@pytest.fixture
def scheduler_job(tenant):
    """Provides a default scheduler job."""
    from tests.factories.scheduler_factory import SchedulerJobFactory
    return SchedulerJobFactory(tenant=tenant)


@pytest.fixture
def recipient(scheduler_job):
    """Provides a default recipient."""
    from tests.factories.scheduler_factory import RecipientFactory
    return RecipientFactory(job=scheduler_job)


@pytest.fixture
def mock_request():
    """Provides a mock Django HTTP request object."""
    request = MagicMock()
    request.headers = {}
    request.META = {
        'REMOTE_ADDR': '127.0.0.1',
        'HTTP_USER_AGENT': 'TestAgent/1.0',
    }
    request.body = b''
    request.data = {}
    request.query_params = {}
    request.user = MagicMock()
    request.user.is_authenticated = True
    return request
