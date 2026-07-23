import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { User, PaginatedResponse, UserRole } from '@/types';

// Request type for creating a new user
export interface UserCreateRequest {
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  role: UserRole;
  tenant?: string; // tenant_id for TENANT_ADMIN/USER roles
}

// Request type for updating a user
export interface UserUpdateRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role?: UserRole;
  tenant?: string;
  is_active?: boolean;
}

// Request type for changing password
export interface ChangePasswordRequest {
  new_password: string;
  confirm_password: string;
}

export const usersService = {
  // GET /api/users/ - List all users (paginated)
  getUsers: async (page = 1): Promise<PaginatedResponse<User>> => {
    try {
      const response = await api.get(`/users/?page=${page}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch users', error);
      throw error;
    }
  },

  // GET /api/users/{id}/ - Get single user details
  getUser: async (id: string): Promise<User> => {
    try {
      const response = await api.get(`/users/${id}/`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch user ${id}`, error);
      throw error;
    }
  },

  // POST /api/users/ - Create new user
  createUser: async (data: UserCreateRequest): Promise<User> => {
    const response = await api.post('/users/', data);
    return response.data;
  },

  // PATCH /api/users/{id}/ - Update user
  updateUser: async (id: string, data: UserUpdateRequest): Promise<User> => {
    const response = await api.patch(`/users/${id}/`, data);
    return response.data;
  },

  // DELETE /api/users/{id}/ - Delete user
  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}/`);
  },

  // POST /api/users/{id}/change-password/ - Change user password
  changePassword: async (id: string, data: ChangePasswordRequest): Promise<void> => {
    await api.post(`/users/${id}/change-password/`, data);
  },

  // Helper: Activate user (set is_active to true)
  activateUser: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}/`, { is_active: true });
    return response.data;
  },

  // Helper: Deactivate user (set is_active to false)
  deactivateUser: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}/`, { is_active: false });
    return response.data;
  },
};
