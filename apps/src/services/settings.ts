import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { User } from '@/types';

// Profile update request
export interface ProfileUpdateRequest {
    first_name?: string;
    last_name?: string;
}

// Password change request with old password
export interface PasswordChangeRequest {
    old_password: string;
    new_password: string;
    confirm_password: string;
}

// Quota type
export interface Quota {
    id: string;
    tenant: string;
    tenant_name?: string;
    daily_limit: number;
    monthly_limit: number;
    daily_used: number;
    monthly_used: number;
    reset_date?: string;
}

// Default quota settings (for super admin)
export interface DefaultQuotaSettings {
    default_daily_limit: number;
    default_monthly_limit: number;
}

export const settingsService = {
    // GET /api/auth/me/ - Get current user profile
    getProfile: async (): Promise<User> => {
        try {
            const response = await api.get('/auth/me/');
            return response.data;
        } catch (error) {
            logger.error('Failed to fetch profile', error);
            throw error;
        }
    },

    // PATCH /api/auth/me/ - Update current user profile
    updateProfile: async (data: ProfileUpdateRequest): Promise<User> => {
        const response = await api.patch('/auth/me/', data);
        return response.data;
    },

    // POST /api/users/{id}/change-password/ - Change password (with old password)
    changePassword: async (userId: string, data: PasswordChangeRequest): Promise<void> => {
        await api.post(`/users/${userId}/change-password/`, data);
    },

    // POST /api/auth/logout/ - Logout (invalidate token)
    logout: async (): Promise<void> => {
        try {
            await api.post('/auth/logout/');
        } catch (error) {
            // Even if API fails, we still want to clear local storage
            logger.warn('Logout API call failed:', error);
        }
    },

    // GET /api/quotas/ - Get all quotas (Super Admin)
    getQuotas: async (): Promise<Quota[]> => {
        const response = await api.get('/quotas/');
        return response.data.results || response.data || [];
    },

    // PATCH /api/quotas/{id}/ - Update quota
    updateQuota: async (id: string, data: Partial<Quota>): Promise<Quota> => {
        const response = await api.patch(`/quotas/${id}/`, data);
        return response.data;
    },

    // Helper to get quota usage percentage
    getQuotaUsagePercent: (used: number, limit: number): number => {
        if (limit === 0) return 0;
        return Math.min(100, Math.round((used / limit) * 100));
    },

    // GET /api/auth/my-tenant/ - Get current user's tenant details (for TENANT_ADMIN/TENANT_USER)
    getMyTenant: async (): Promise<any> => {
        try {
            const response = await api.get('/auth/my-tenant/');
            return response.data;
        } catch (error: any) {
            // Quietly handle 404 - user may not belong to a tenant
            if (error.response?.status !== 404) {
                logger.error('Failed to fetch my tenant', error);
            }
            return null;
        }
    },
};
