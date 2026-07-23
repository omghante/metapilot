import api from '@/lib/api';
import { AuditLog } from '@/types';
import { logger } from '@/lib/utils/logger';

// ============================================
// Super Admin Dashboard Types
// ============================================

export interface DashboardOverview {
  total_agencies: number;
  active_agencies: number;
  total_clients: number;
  active_clients: number;
  suspended_clients: number;
  total_users: number;
  active_users: number;
  total_api_configs: number;
  total_campaigns?: number;
  total_messages?: number;
  messages_sent?: number;
  messages_failed?: number;
}

export interface DashboardToday {
  new_clients: number;
  new_users: number;
}

export interface PlanDistribution {
  plan_type: string;
  count: number;
}

export interface RecentActivity {
  id: string;
  action: string;
  performed_by: string;
  tenant?: string;
  agency?: string;
  timestamp: string;
}

export interface SuperAdminDashboardResponse {
  overview: DashboardOverview;
  today: DashboardToday;
  clients_by_plan: PlanDistribution[];
  recent_activity: RecentActivity[];
}

// Dummy/fallback data for when API fails or returns empty
export const DUMMY_DASHBOARD_DATA: SuperAdminDashboardResponse = {
  overview: {
    total_agencies: 12,
    active_agencies: 10,
    total_clients: 156,
    active_clients: 142,
    suspended_clients: 8,
    total_users: 1250,
    active_users: 1180,
    total_api_configs: 89,
  },
  today: {
    new_clients: 5,
    new_users: 12,
  },
  clients_by_plan: [
    { plan_type: 'FREE', count: 45 },
    { plan_type: 'STARTER', count: 52 },
    { plan_type: 'PRO', count: 38 },
    { plan_type: 'ENTERPRISE', count: 21 },
  ],
  recent_activity: [
    {
      id: 'demo-1',
      action: 'tenant.created',
      performed_by: 'admin@metapilot.tech',
      tenant: 'Acme Corp',
      agency: 'Marketing Solutions',
      timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 mins ago
    },
    {
      id: 'demo-2',
      action: 'user.created',
      performed_by: 'john@agency.com',
      tenant: 'TechStart Inc',
      agency: 'Digital First',
      timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 hour ago
    },
    {
      id: 'demo-3',
      action: 'agency.activated',
      performed_by: 'admin@metapilot.tech',
      agency: 'Growth Partners',
      timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    },
    {
      id: 'demo-4',
      action: 'config.created',
      performed_by: 'sarah@techstart.com',
      tenant: 'TechStart Inc',
      timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago
    },
    {
      id: 'demo-5',
      action: 'tenant.suspended',
      performed_by: 'admin@metapilot.tech',
      tenant: 'OldCorp LLC',
      agency: 'Marketing Solutions',
      timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
    },
  ],
};

// ============================================
// Super Admin Dashboard Service
// ============================================

// ============================================
// Analytics Service
// ============================================

export interface DashboardAnalyticsResponse {
  range: string;
  data: { time: string; count: number }[];
  summary: {
    peak_volume: number;
    peak_time: string | null;
    total_volume: number;
  };
}

export const dashboardService = {
  // Get platform-wide stats (Super Admin) - Returns full dashboard data
  getStats: async (): Promise<SuperAdminDashboardResponse> => {
    try {
      const response = await api.get('/dashboard/');
      return response.data;
    } catch (error) {
      logger.error('Dashboard API failed, using fallback data:', error);
      throw error;
    }
  },

  // Get Analytics Data
  getAnalytics: async (range: 'day' | 'week' | 'month'): Promise<DashboardAnalyticsResponse> => {
    try {
      const response = await api.get(`/dashboard/analytics/?range=${range}`);
      return response.data;
    } catch (error) {
      logger.error('Dashboard Analytics API failed', error);
      return {
        range,
        data: [],
        summary: { peak_volume: 0, peak_time: null, total_volume: 0 }
      };
    }
  },

  // Get with fallback - tries API first, falls back to dummy data
  getStatsWithFallback: async (): Promise<{ data: SuperAdminDashboardResponse; isReal: boolean }> => {
    try {
      const response = await api.get('/dashboard/');
      const data = response.data as SuperAdminDashboardResponse;

      // Check if data is valid (has overview)
      if (data && data.overview && typeof data.overview.total_agencies === 'number') {
        return { data, isReal: true };
      }

      // Data structure invalid, use fallback
      return { data: DUMMY_DASHBOARD_DATA, isReal: false };
    } catch (error) {
      logger.warn('Dashboard API failed, using fallback data');
      return { data: DUMMY_DASHBOARD_DATA, isReal: false };
    }
  },
};

// ============================================
// Agency Dashboard Service
// ============================================

export interface AgencyDashboardStats {
  total_clients: number;
  active_clients: number;
  total_users: number;
  total_messages?: number;
}

export const agencyDashboardService = {
  getStats: async (): Promise<AgencyDashboardStats> => {
    const response = await api.get('/agency/dashboard/');
    return response.data;
  },

  getClients: async (): Promise<any> => {
    const response = await api.get('/agency/clients/');
    return response.data;
  },

  getClient: async (clientId: string): Promise<any> => {
    const response = await api.get(`/agency/clients/${clientId}/`);
    return response.data;
  }
};

// ============================================
// Audit Logs Service
// ============================================

export interface AuditLogEntry {
  id: string;
  action: string;
  performed_by: string;
  tenant?: string;
  tenant_id?: string;
  agency?: string;
  agency_id?: string;
  metadata?: Record<string, unknown>;
  ip_address?: string;
  timestamp: string;
}

export interface AuditLogsResponse {
  count: number;
  results: AuditLogEntry[];
}

export const auditLogsService = {
  getLogs: async (filters?: {
    tenant_id?: string;
    agency_id?: string;
    action?: string;
    limit?: number;
  }): Promise<AuditLogEntry[] | AuditLogsResponse> => {
    const params = new URLSearchParams();
    if (filters?.tenant_id) params.append('tenant_id', filters.tenant_id);
    if (filters?.agency_id) params.append('agency_id', filters.agency_id);
    if (filters?.action) params.append('action', filters.action);
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await api.get(`/audit-logs/?${params.toString()}`);
    return response.data;
  }
};

// ============================================
// Tenant Dashboard Service (Client Analytics)
// ============================================

export interface TenantDashboardMessages {
  total: number;
  pending: number;
  sent: number;
  failed: number;
  delivered?: number;
}

export interface TenantDashboardCampaigns {
  total: number;
  draft: number;
  scheduled: number;
  active: number;
  paused: number;
  completed: number;
  cancelled: number;
}

export interface TenantRecentCampaign {
  id: string;
  name: string;
  status: string;
  created_at: string | null;
  recipient_count: number;
  sent_count: number;
}

export interface TenantDashboardResponse {
  messages: TenantDashboardMessages;
  campaigns: TenantDashboardCampaigns;
  recent_campaigns: TenantRecentCampaign[];
  message_trend: { date: string; count: number }[];
}

export const tenantDashboardService = {
  // Get tenant dashboard stats (for TENANT_ADMIN and TENANT_USER)
  getMyDashboard: async (): Promise<TenantDashboardResponse | null> => {
    try {
      const response = await api.get('/my-dashboard/');
      return response.data;
    } catch (error: any) {
      // Quietly handle 404 - user may not belong to a tenant
      if (error.response?.status !== 404) {
        logger.error('Tenant Dashboard API failed', error);
      }
      return null;
    }
  },
};
