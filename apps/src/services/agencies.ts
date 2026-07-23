import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { PaginatedResponse, Agency } from '@/types';

// Request type matching API spec
export interface AgencyCreateRequest {
  name: string;
  slug: string;
  contact_email: string;
  admin_email: string;
  admin_password: string;
  admin_first_name?: string;
  admin_last_name?: string;
  plan_type?: string;
  website_url?: string;
  phone?: string;
  commission_percent?: number;
}

export const agenciesService = {
  getAgencies: async (page = 1): Promise<PaginatedResponse<Agency>> => {
    try {
      const response = await api.get(`/agencies/?page=${page}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch agencies', error);
      throw error;
    }
  },

  getAgency: async (id: string): Promise<Agency> => {
    try {
      const response = await api.get(`/agencies/${id}/`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch agency ${id}`, error);
      throw error;
    }
  },

  createAgency: async (data: AgencyCreateRequest): Promise<Agency> => {
    const response = await api.post('/agencies/', data);
    return response.data;
  },

  updateAgency: async (id: string, data: Partial<Agency>): Promise<Agency> => {
    const response = await api.patch(`/agencies/${id}/`, data);
    return response.data;
  },

  suspendAgency: async (id: string): Promise<Agency> => {
    const response = await api.post(`/agencies/${id}/suspend/`);
    return response.data;
  },

  activateAgency: async (id: string): Promise<Agency> => {
    const response = await api.post(`/agencies/${id}/activate/`);
    return response.data;
  },

  deleteAgency: async (id: string): Promise<void> => {
    await api.delete(`/agencies/${id}/`);
  },

  getAgencyUsers: async (agencyId: string): Promise<any[]> => {
    try {
      const response = await api.get(`/agencies/${agencyId}/users/`);
      return response.data.results || response.data || [];
    } catch (error: any) {
      if (error.response?.status !== 404) {
        logger.error(`Failed to fetch users for agency ${agencyId}`, error);
      }
      return [];
    }
  },
};