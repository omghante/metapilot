/**
 * WhatsApp Chatbot Knowledge API Service
 * CRUD operations for tenant knowledge base entries
 */
import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';

export interface KnowledgeEntry {
    id: string;
    keywords: string[];
    english_response: string;
    marathi_response: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface KnowledgeEntryCreate {
    keywords: string[];
    english_response: string;
    marathi_response?: string;
    is_active?: boolean;
}

export interface KnowledgeStats {
    total_entries: number;
    active_entries: number;
    inactive_entries: number;
}

export interface PaginatedKnowledgeEntries {
    count: number;
    next: string | null;
    previous: string | null;
    results: KnowledgeEntry[];
}

export const waChatbotService = {
    /**
     * Get paginated list of knowledge entries for the tenant
     */
    getKnowledgeEntries: async (page: number = 1): Promise<PaginatedKnowledgeEntries> => {
        try {
            const params = new URLSearchParams({ page: String(page) });
            const response = await api.get(`/wa-chatbot/knowledge/?${params}`);
            return response.data;
        } catch (error) {
            logger.error('Failed to get knowledge entries', error);
            throw error;
        }
    },

    /**
     * Get a single knowledge entry by ID
     */
    getKnowledgeEntry: async (id: string): Promise<KnowledgeEntry> => {
        try {
            const response = await api.get(`/wa-chatbot/knowledge/${id}/`);
            return response.data;
        } catch (error) {
            logger.error(`Failed to get knowledge entry ${id}`, error);
            throw error;
        }
    },

    /**
     * Create a new knowledge entry
     */
    createKnowledgeEntry: async (data: KnowledgeEntryCreate): Promise<KnowledgeEntry> => {
        try {
            const response = await api.post('/wa-chatbot/knowledge/', data);
            return response.data;
        } catch (error) {
            logger.error('Failed to create knowledge entry', error);
            throw error;
        }
    },

    /**
     * Update an existing knowledge entry
     */
    updateKnowledgeEntry: async (id: string, data: Partial<KnowledgeEntryCreate>): Promise<KnowledgeEntry> => {
        try {
            const response = await api.put(`/wa-chatbot/knowledge/${id}/`, data);
            return response.data;
        } catch (error) {
            logger.error(`Failed to update knowledge entry ${id}`, error);
            throw error;
        }
    },

    /**
     * Delete a knowledge entry
     */
    deleteKnowledgeEntry: async (id: string): Promise<void> => {
        try {
            await api.delete(`/wa-chatbot/knowledge/${id}/`);
        } catch (error) {
            logger.error(`Failed to delete knowledge entry ${id}`, error);
            throw error;
        }
    },

    /**
     * Get knowledge base statistics
     */
    getKnowledgeStats: async (): Promise<KnowledgeStats> => {
        try {
            const response = await api.get('/wa-chatbot/knowledge/stats/');
            return response.data;
        } catch (error) {
            logger.error('Failed to get knowledge stats', error);
            throw error;
        }
    },

    /**
     * Test the chatbot with a message
     */
    testChatbot: async (message: string, phone?: string): Promise<{ success: boolean; input: string; response: string; tenant: string | null }> => {
        const response = await api.post('/wa-chatbot/test/', {
            message,
            phone: phone || '+919999999999'
        });
        return response.data;
    },

    /**
     * Clear conversation history for a phone number
     */
    clearHistory: async (phone: string): Promise<{ success: boolean; message: string }> => {
        const response = await api.post('/wa-chatbot/clear/', { phone });
        return response.data;
    },

    // ============================================
    // Agency Admin functions (with tenant context)
    // ============================================

    /**
     * Get knowledge entries for a specific client (Agency Admin)
     */
    getKnowledgeEntriesForClient: async (clientId: string, page: number = 1): Promise<PaginatedKnowledgeEntries> => {
        try {
            const params = new URLSearchParams({ tenant: clientId, page: String(page) });
            const response = await api.get(`/wa-chatbot/knowledge/?${params}`);
            return response.data;
        } catch (error: any) {
            // Return empty results on 403 (agency access not yet enabled on backend)
            if (error?.response?.status === 403) {
                return { count: 0, next: null, previous: null, results: [] };
            }
            logger.error(`Failed to get knowledge entries for client ${clientId}`, error);
            throw error;
        }
    },

    /**
     * Create knowledge entry for a specific client (Agency Admin)
     */
    createKnowledgeEntryForClient: async (clientId: string, data: KnowledgeEntryCreate): Promise<KnowledgeEntry> => {
        try {
            const response = await api.post(`/wa-chatbot/knowledge/?tenant=${clientId}`, data);
            return response.data;
        } catch (error) {
            logger.error(`Failed to create knowledge entry for client ${clientId}`, error);
            throw error;
        }
    },

    /**
     * Update knowledge entry for a specific client (Agency Admin)
     */
    updateKnowledgeEntryForClient: async (clientId: string, id: string, data: Partial<KnowledgeEntryCreate>): Promise<KnowledgeEntry> => {
        const response = await api.put(`/wa-chatbot/knowledge/${id}/?tenant=${clientId}`, data);
        return response.data;
    },

    /**
     * Delete knowledge entry for a specific client (Agency Admin)
     */
    deleteKnowledgeEntryForClient: async (clientId: string, id: string): Promise<void> => {
        await api.delete(`/wa-chatbot/knowledge/${id}/?tenant=${clientId}`);
    },

    /**
     * Get knowledge stats for a specific client (Agency Admin)
     */
    getKnowledgeStatsForClient: async (clientId: string): Promise<KnowledgeStats> => {
        try {
            const params = new URLSearchParams({ tenant: clientId });
            const response = await api.get(`/wa-chatbot/knowledge/stats/?${params}`);
            return response.data;
        } catch (error: any) {
            // Return default stats on 403 (agency access not yet enabled on backend)
            if (error?.response?.status === 403) {
                return { total_entries: 0, active_entries: 0, inactive_entries: 0 };
            }
            logger.error(`Failed to get knowledge stats for client ${clientId}`, error);
            throw error;
        }
    },
};
