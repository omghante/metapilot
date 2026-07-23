/**
 * Application Route Constants
 * Centralized route definitions for type-safe navigation
 */

export const ROUTES = {
    // Public routes
    HOME: '/',
    LOGIN: '/login',

    // Dashboard routes (shared)
    DASHBOARD: '/dashboard',
    ANALYTICS: '/dashboard/analytics',
    CAMPAIGNS: '/dashboard/campaigns',
    CONTACTS: '/dashboard/contacts',
    TEMPLATES: '/dashboard/templates',
    MEDIA: '/dashboard/media',
    INBOX: '/dashboard/inbox',
    SETTINGS: '/dashboard/settings',
    CHATBOT_KNOWLEDGE: '/dashboard/chatbot-knowledge',

    // Admin routes (Super Admin only)
    ADMIN: {
        AGENCIES: '/dashboard/agencies',
        CLIENTS: '/dashboard/clients',
        USERS: '/dashboard/users',
        AUDIT_LOGS: '/dashboard/audit-logs',
    },

    // Agency routes (Agency Admin only)
    AGENCY: {
        MY_CLIENTS: '/dashboard/my-clients',
    },
} as const;

export type RouteKey = keyof typeof ROUTES;
export type Route = Extract<(typeof ROUTES)[RouteKey], string>;
