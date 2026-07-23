import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { Campaign, PaginatedResponse } from '@/types';

export interface CampaignCreateRequest {
  name: string;
  description?: string;
  campaign_type?: string;
  message_template?: string;
  template_name?: string;  // For scheduler integration
  start_date?: string;
  end_date?: string;
  scheduled_at?: string;
  target_tags?: string[];
  target_all?: boolean;
  tenant_id?: string;  // For agency admins to create campaigns for clients
}

export const campaignsService = {
  // Get all campaigns (supports tenant_id filter for agency admins)
  getCampaigns: async (page = 1, tenantId?: string): Promise<PaginatedResponse<Campaign>> => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (tenantId) params.append('tenant_id', tenantId);
      const response = await api.get(`/campaigns/?${params}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch campaigns', error);
      throw error;
    }
  },

  // Get single campaign
  getCampaign: async (id: string): Promise<Campaign> => {
    try {
      const response = await api.get(`/campaigns/${id}/`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch campaign ${id}`, error);
      throw error;
    }
  },

  // Create campaign (supports tenant_id for agency admins)
  createCampaign: async (data: CampaignCreateRequest): Promise<Campaign> => {
    const response = await api.post('/campaigns/', data);
    return response.data;
  },

  // Update campaign
  updateCampaign: async (id: string, data: Partial<Campaign>): Promise<Campaign> => {
    const response = await api.patch(`/campaigns/${id}/`, data);
    return response.data;
  },

  // Delete campaign
  deleteCampaign: async (id: string): Promise<void> => {
    await api.delete(`/campaigns/${id}/`);
  },

  // Schedule campaign
  scheduleCampaign: async (id: string, scheduledAt: string): Promise<Campaign> => {
    const response = await api.post(`/campaigns/${id}/schedule/`, { scheduled_at: scheduledAt });
    return response.data;
  },

  // Start campaign immediately
  startCampaign: async (id: string): Promise<Campaign> => {
    const response = await api.post(`/campaigns/${id}/start/`);
    return response.data;
  },

  // Pause campaign
  pauseCampaign: async (id: string): Promise<Campaign> => {
    const response = await api.post(`/campaigns/${id}/pause/`);
    return response.data;
  },

  // Cancel campaign
  cancelCampaign: async (id: string): Promise<Campaign> => {
    const response = await api.post(`/campaigns/${id}/cancel/`);
    return response.data;
  },

  // Get campaign stats
  getCampaignStats: async (id: string): Promise<any> => {
    const response = await api.get(`/campaigns/${id}/stats/`);
    return response.data;
  },

  // Get campaign recipients
  getCampaignRecipients: async (id: string): Promise<any> => {
    const response = await api.get(`/campaigns/${id}/recipients/`);
    return response.data;
  },

  // ============================================
  // Campaign Messages (Per-Message Scheduling)
  // ============================================

  // Get all messages for a campaign
  getCampaignMessages: async (campaignId: string, tenantId?: string): Promise<CampaignMessage[]> => {
    try {
      const params = tenantId ? `?tenant_id=${tenantId}` : '';
      const response = await api.get(`/campaigns/${campaignId}/messages/${params}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch messages for campaign ${campaignId}`, error);
      throw error;
    }
  },

  // Create a new message for a campaign
  createCampaignMessage: async (campaignId: string, data: CampaignMessageCreateRequest, tenantId?: string): Promise<CampaignMessage> => {
    const params = tenantId ? `?tenant_id=${tenantId}` : '';
    const response = await api.post(`/campaigns/${campaignId}/messages/${params}`, data);
    return response.data;
  },

  // Update a campaign message
  updateCampaignMessage: async (campaignId: string, messageId: string, data: Partial<CampaignMessageCreateRequest>, tenantId?: string): Promise<CampaignMessage> => {
    const params = tenantId ? `?tenant_id=${tenantId}` : '';
    const response = await api.patch(`/campaigns/${campaignId}/messages/${messageId}/${params}`, data);
    return response.data;
  },

  // Delete a campaign message
  deleteCampaignMessage: async (campaignId: string, messageId: string, tenantId?: string): Promise<void> => {
    const params = tenantId ? `?tenant_id=${tenantId}` : '';
    await api.delete(`/campaigns/${campaignId}/messages/${messageId}/${params}`);
  },

  // Get message recipients with delivery status (paginated)
  getMessageRecipients: async (campaignId: string, messageId: string, page = 1, tenantId?: string): Promise<{ count: number; next: string | null; previous: string | null; results: ScheduledMessageRecipient[] }> => {
    const params = new URLSearchParams({ page: String(page) });
    if (tenantId) params.append('tenant_id', tenantId);
    const response = await api.get(`/campaigns/${campaignId}/messages/${messageId}/recipients/?${params}`);
    return response.data;
  }
};

// Scheduled message recipient type
export interface ScheduledMessageRecipient {
  id: string;
  campaign: string;
  contact: string;
  contact_phone: string;
  contact_name: string;
  scheduled_at: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'CANCELLED';
  display_status: 'Pending' | 'Sent' | 'Failed' | 'Cancelled';
  error_code: string | null;
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
}
// Campaign Message types
export interface CampaignMessage {
  id: string;
  campaign: string;
  name: string;
  template_name: string;
  template_params: string[];
  template_type?: string;
  header_data?: { type: string; url: string } | null;
  cards_json?: any[] | null;
  content: string;
  scheduled_at: string;
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'CANCELLED';
  display_status: 'delivered' | 'upcoming' | 'failed' | 'processing' | 'pending' | 'cancelled';
  sent_count: number;
  failed_count: number;
  contact_group_id: string | null;
  target_all: boolean;
  is_editable: boolean;
  created_at: string;
  updated_at: string;
}

export interface CampaignMessageCreateRequest {
  name: string;
  template_name?: string;
  template_params?: string[];
  content?: string;
  scheduled_at: string;
  contact_group_id?: string;
  target_all?: boolean;
  template_type?: string;
  header_data?: { type: string; url: string } | null;
  cards_json?: any[] | null;
}
