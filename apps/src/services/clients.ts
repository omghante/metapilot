import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { Tenant, PaginatedResponse } from '@/types';

// Request type matching API spec (TenantCreateRequest)
export interface ClientCreateRequest {
  // Required
  name: string;
  slug: string;
  admin_email: string;
  admin_password: string;
  // Optional
  admin_first_name?: string;
  admin_last_name?: string;
  admin_phone?: string;
  plan_type?: string;
  agency?: string; // agency UUID
  business_type?: string;
  monthly_message_limit?: number;
  // WhatsApp Config (Optional)
  wa_access_token?: string;
  wa_phone_number_id?: string;
  wa_business_account_id?: string;
  wa_webhook_verify_token?: string;
  wa_app_id?: string;
}

// NOTE: The API uses "clients" not "tenants" in the URL path
export const clientsService = {
  // Get all clients (Super Admin sees all, Agency Admin sees theirs)
  getClients: async (page = 1): Promise<PaginatedResponse<Tenant>> => {
    try {
      const response = await api.get(`/clients/?page=${page}`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error('Failed to fetch clients', error);
      }
      throw error;
    }
  },

  // Get single client
  getClient: async (id: string): Promise<Tenant> => {
    try {
      const response = await api.get(`/clients/${id}/`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error(`Failed to fetch client ${id}`, error);
      }
      throw error;
    }
  },

  // Create new client
  createClient: async (data: ClientCreateRequest): Promise<Tenant> => {
    try {
      const response = await api.post('/clients/', data);
      return response.data;
    } catch (error) {
      logger.error('Failed to create client', error);
      throw error;
    }
  },

  // Update client
  updateClient: async (id: string, data: Partial<Tenant>): Promise<Tenant> => {
    const response = await api.patch(`/clients/${id}/`, data);
    return response.data;
  },

  // Suspend client
  suspendClient: async (id: string): Promise<Tenant> => {
    const response = await api.post(`/clients/${id}/suspend/`);
    return response.data;
  },

  // Activate client
  activateClient: async (id: string): Promise<Tenant> => {
    const response = await api.post(`/clients/${id}/activate/`);
    return response.data;
  },

  // Delete client
  deleteClient: async (id: string): Promise<void> => {
    await api.delete(`/clients/${id}/`);
  },

  // Get client stats
  getClientStats: async (id: string): Promise<any> => {
    try {
      const response = await api.get(`/clients/${id}/stats/`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error(`Failed to fetch stats for client ${id}`, error);
      }
      return null;
    }
  },

  // Get client users
  getClientUsers: async (id: string): Promise<any> => {
    try {
      const response = await api.get(`/clients/${id}/users/`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error(`Failed to fetch users for client ${id}`, error);
      }
      return [];
    }
  },

  // Get client configs (WhatsApp API keys)
  getClientConfigs: async (id: string): Promise<any> => {
    try {
      const response = await api.get(`/clients/${id}/configs/`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error(`Failed to fetch configs for client ${id}`, error);
      }
      return [];
    }
  },

  // Add API config to client
  addClientConfig: async (id: string, config: any): Promise<any> => {
    const response = await api.post(`/clients/${id}/add-config/`, config);
    return response.data;
  },

  // Get/Update client quota
  getClientQuota: async (id: string): Promise<any> => {
    try {
      const response = await api.get(`/clients/${id}/quota/`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 403 && error.response?.status !== 404) {
        logger.error(`Failed to fetch quota for client ${id}`, error);
      }
      return null;
    }
  },

  updateClientQuota: async (id: string, quota: any): Promise<any> => {
    const response = await api.patch(`/clients/${id}/quota/`, quota);
    return response.data;
  }
};

// For Agency Admins - their clients only
export const agencyClientsService = {
  getClients: async (): Promise<any> => {
    const response = await api.get('/agency/clients/');
    return response.data;
  },

  getClient: async (clientId: string): Promise<any> => {
    const response = await api.get(`/agency/clients/${clientId}/`);
    return response.data;
  },

  createClient: async (data: any): Promise<any> => {
    const response = await api.post('/agency/clients/', data);
    return response.data;
  },

  updateClient: async (clientId: string, data: any): Promise<any> => {
    const response = await api.patch(`/agency/clients/${clientId}/`, data);
    return response.data;
  },

  suspendClient: async (clientId: string): Promise<any> => {
    const response = await api.post(`/agency/clients/${clientId}/suspend/`);
    return response.data;
  },

  activateClient: async (clientId: string): Promise<any> => {
    const response = await api.post(`/agency/clients/${clientId}/activate/`);
    return response.data;
  },

  deleteClient: async (clientId: string): Promise<void> => {
    await api.delete(`/agency/clients/${clientId}/`);
  },
};
