import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';

export interface MediaAsset {
  id: string;
  tenant?: string;
  uploaded_by?: string;
  uploaded_by_email?: string;
  name: string;
  asset_type: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  file_url: string;
  file_name: string;
  file_size?: number;
  mime_type?: string;
  description?: string;
  tags?: string[];
  created_at: string;
}

export interface PaginatedMediaResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: MediaAsset[];
}

export const mediaService = {
  // Get all media assets (filtered by tenant automatically, or by tenant_id for agency admins)
  getMedia: async (page = 1, tenantId?: string): Promise<PaginatedMediaResponse> => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (tenantId) params.append('tenant_id', tenantId);
      const response = await api.get(`/media/?${params}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch media assets', error);
      throw error;
    }
  },

  // Get single media asset
  getMediaAsset: async (id: string): Promise<MediaAsset> => {
    try {
      const response = await api.get(`/media/${id}/`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch media asset ${id}`, error);
      throw error;
    }
  },

  // Upload new media
  uploadMedia: async (formData: FormData): Promise<MediaAsset> => {
    const response = await api.post('/media/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Update media asset
  updateMedia: async (id: string, data: Partial<MediaAsset>): Promise<MediaAsset> => {
    const response = await api.patch(`/media/${id}/`, data);
    return response.data;
  },

  // Delete media asset
  deleteMedia: async (id: string): Promise<void> => {
    await api.delete(`/media/${id}/`);
  },
};
