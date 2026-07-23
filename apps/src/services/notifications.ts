import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';

// Notification types matching backend API
export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
    id: string;
    title: string;
    message: string;
    type: NotificationType;
    time: Date;
    read: boolean;
    link?: string;
    icon?: string;
}

// Backend API response type
interface BackendNotification {
    id: string;
    notification_type: string;
    priority: string;
    title: string;
    message: string;
    metadata: Record<string, any>;
    is_read: boolean;
    action_url: string;
    created_at: string;
    read_at?: string;
}

// Map backend notification type to frontend type
const mapNotificationType = (backendType: string, priority: string): NotificationType => {
    // Map based on priority
    switch (priority) {
        case 'URGENT':
        case 'HIGH':
            return 'error';
        case 'MEDIUM':
            return 'warning';
        case 'LOW':
        default:
            // Map based on notification type for low/medium priority
            if (backendType.includes('COMPLETED') || backendType.includes('SUCCESS')) {
                return 'success';
            } else if (backendType.includes('WARNING') || backendType.includes('LIMIT')) {
                return 'warning';
            } else if (backendType.includes('FAILED') || backendType.includes('ERROR')) {
                return 'error';
            }
            return 'info';
    }
};

// Transform backend notification to frontend format
const transformNotification = (backend: BackendNotification): Notification => ({
    id: backend.id,
    title: backend.title,
    message: backend.message,
    type: mapNotificationType(backend.notification_type, backend.priority),
    time: new Date(backend.created_at),
    read: backend.is_read,
    link: backend.action_url || undefined,
});

// Helper to format time ago
export const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
};

// Get notification type color
export const getNotificationColor = (type: NotificationType): { bg: string; text: string; icon: string } => {
    switch (type) {
        case 'info':
            return { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'bg-blue-500' };
        case 'success':
            return { bg: 'bg-emerald-100', text: 'text-emerald-600', icon: 'bg-emerald-500' };
        case 'warning':
            return { bg: 'bg-amber-100', text: 'text-amber-600', icon: 'bg-amber-500' };
        case 'error':
            return { bg: 'bg-red-100', text: 'text-red-600', icon: 'bg-red-500' };
    }
};

// Cache for unread count
let cachedUnreadCount = 0;

export const notificationService = {
    // Get all notifications from API
    getNotifications: async (): Promise<Notification[]> => {
        try {
            const response = await api.get('/notifications/');
            const backendNotifications: BackendNotification[] = response.data.results || response.data;

            const notifications = backendNotifications.map(transformNotification);

            // Update cached unread count
            cachedUnreadCount = notifications.filter(n => !n.read).length;

            return notifications.sort((a, b) => b.time.getTime() - a.time.getTime());
        } catch (error) {
            logger.error('Failed to fetch notifications:', error);
            return [];
        }
    },

    // Get unread count from API
    getUnreadCount: async (): Promise<number> => {
        try {
            const response = await api.get('/notifications/unread-count/');
            cachedUnreadCount = response.data.count || 0;
            return cachedUnreadCount;
        } catch (error) {
            logger.error('Failed to fetch unread count:', error);
            return cachedUnreadCount; // Return cached value on error
        }
    },

    // Get cached unread count (synchronous)
    getCachedUnreadCount: (): number => {
        return cachedUnreadCount;
    },

    // Mark notification as read
    markAsRead: async (id: string): Promise<void> => {
        try {
            await api.put(`/notifications/${id}/mark-read/`);
            cachedUnreadCount = Math.max(0, cachedUnreadCount - 1);
        } catch (error) {
            logger.error('Failed to mark notification as read:', error);
            throw error;
        }
    },

    // Mark all as read
    markAllAsRead: async (): Promise<void> => {
        try {
            await api.post('/notifications/mark-all-read/');
            cachedUnreadCount = 0;
        } catch (error) {
            logger.error('Failed to mark all as read:', error);
            throw error;
        }
    },

    // Delete notification
    deleteNotification: async (id: string): Promise<void> => {
        try {
            await api.delete(`/notifications/${id}/`);
        } catch (error) {
            logger.error('Failed to delete notification:', error);
            throw error;
        }
    },
};
