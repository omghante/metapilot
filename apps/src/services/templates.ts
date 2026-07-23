import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { Template, PaginatedResponse } from '@/types';

export const templatesService = {
    // Get templates assigned to logged-in tenant - TENANT USERS
    getClientTemplates: async (): Promise<PaginatedResponse<Template>> => {
        const response = await api.get('/templates/client/');
        return response.data;
    },

    // Get templates assigned to a specific client (for Agency Admin)
    getTemplatesForClient: async (clientId: string): Promise<PaginatedResponse<Template>> => {
        const params = new URLSearchParams({ tenant: clientId });
        const response = await api.get(`/templates/client/?${params}`);
        return response.data;
    },

    // ============================================
    // TEMPLATE LIBRARY (Meta Graph API - cached)
    // ============================================

    // Get cached templates with filters, counts, and pagination
    getTemplateLibrary: async (options?: TemplateLibraryOptions): Promise<TemplateLibraryResponse> => {
        const params = new URLSearchParams();
        if (options?.search) params.set('search', options.search);
        if (options?.category) params.set('category', options.category);
        if (options?.status) params.set('status', options.status);
        if (options?.industry) params.set('industry', options.industry);
        if (options?.feature_group) params.set('feature_group', options.feature_group);
        if (options?.use_case) params.set('use_case', options.use_case);
        if (options?.language) params.set('language', options.language);
        if (options?.has_header !== undefined) params.set('has_header', String(options.has_header));
        if (options?.has_buttons !== undefined) params.set('has_buttons', String(options.has_buttons));
        if (options?.page) params.set('page', String(options.page));
        if (options?.page_size) params.set('page_size', String(options.page_size));
        if (options?.tenant) params.set('tenant', options.tenant);

        const response = await api.get(`/templates/meta/?${params}`);
        return response.data;
    },

    // Trigger sync from Meta Graph API
    syncTemplateLibrary: async (tenantId?: string): Promise<TemplateLibrarySyncResponse> => {
        const payload: any = {};
        if (tenantId) payload.tenant = tenantId;
        const response = await api.post('/templates/meta/sync/', payload);
        return response.data;
    },

    // Get WhatsApp Business Profile (profile picture, about, etc.)
    getBusinessProfile: async (tenantId?: string): Promise<WhatsAppBusinessProfileResponse> => {
        const params = new URLSearchParams();
        if (tenantId) params.set('tenant', tenantId);
        const response = await api.get(`/templates/meta/business-profile/?${params}`);
        return response.data;
    },

    // ============================================
    // META TEMPLATE CREATION (Graph API)
    // ============================================

    // Create a new template on Meta (with optional media upload)
    createMetaTemplate: async (data: MetaTemplateCreateRequest): Promise<MetaTemplateCreateResponse> => {
        // Use FormData if there are media files, otherwise JSON
        const hasMedia = data.header_media || Object.keys(data.card_media_files || {}).length > 0;

        if (hasMedia) {
            const formData = new FormData();
            formData.append('name', data.name);
            formData.append('language', data.language);
            formData.append('category', data.category);
            formData.append('components', JSON.stringify(data.components));
            if (data.allow_category_change !== undefined) {
                formData.append('allow_category_change', String(data.allow_category_change));
            }
            if (data.tenant) {
                formData.append('tenant', data.tenant);
            }

            // Header media file
            if (data.header_media) {
                formData.append('header_media', data.header_media);
            }

            // Carousel card media files
            if (data.card_media_files) {
                Object.entries(data.card_media_files).forEach(([key, file]: [string, File]) => {
                    formData.append(key, file); // e.g., card_0_media, card_1_media
                });
            }

            const response = await api.post('/templates/meta/create/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000, // 2 min for uploads
            });
            return response.data;
        } else {
            const response = await api.post('/templates/meta/create/', {
                name: data.name,
                language: data.language,
                category: data.category,
                components: data.components,
                allow_category_change: data.allow_category_change ?? true,
                tenant: data.tenant,
            });
            return response.data;
        }
    },

    // Get template approval status
    getTemplateStatus: async (templateName: string, tenantId?: string): Promise<MetaTemplateStatusResponse> => {
        const params = new URLSearchParams();
        if (tenantId) params.set('tenant', tenantId);
        const response = await api.get(`/templates/meta/status/${templateName}/?${params}`);
        return response.data;
    },

    // Delete a template from Meta
    deleteMetaTemplate: async (templateName: string, tenantId?: string): Promise<{ success: boolean; message?: string; error?: string }> => {
        const params = new URLSearchParams();
        if (tenantId) params.set('tenant', tenantId);
        const response = await api.delete(`/templates/meta/delete/${templateName}/?${params}`);
        return response.data;
    },
};

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface TemplateLibraryOptions {
    search?: string;
    category?: string;
    status?: string;
    industry?: string;
    feature_group?: string;
    use_case?: string;
    language?: string;
    has_header?: boolean;
    has_buttons?: boolean;
    page?: number;
    page_size?: number;
    tenant?: string;
}

export interface CachedTemplate {
    id: string;
    meta_template_id: string;
    name: string;
    status: string;
    category: string;
    language: string;
    components: MetaTemplateComponent[];
    quality_score: string;
    rejected_reason: string;
    industry: string;
    feature_group: string;
    use_case: string;
    has_header: boolean;
    header_format: string;
    has_buttons: boolean;
    button_count: number;
    body_text: string;
    last_synced_at: string | null;
}

export interface FilterCounts {
    category: Record<string, number>;
    status: Record<string, number>;
    industry: Record<string, number>;
    feature_group: Record<string, number>;
    language: Record<string, number>;
    feature_use_cases: Record<string, Record<string, number>>;
    total: number;
}

export interface TemplateLibraryResponse {
    templates: CachedTemplate[];
    filters: FilterCounts;
    pagination: {
        page: number;
        page_size: number;
        total: number;
        total_pages: number;
    };
    sync_error?: string;
}

export interface TemplateLibrarySyncResponse {
    success: boolean;
    created: number;
    updated: number;
    removed: number;
    total: number;
    error?: string;
    errors?: string[];
}

export interface MetaTemplateComponent {
    type: string;
    format?: string;
    text?: string;
    example?: any;
    buttons?: Array<{
        type: string;
        text: string;
        url?: string;
        phone_number?: string;
    }>;
    cards?: Array<{
        components: MetaTemplateComponent[];
    }>;
}

export interface WhatsAppBusinessProfile {
    profile_picture_url: string;
    about: string;
    address: string;
    description: string;
    email: string;
    websites: string[];
    vertical: string;
}

export interface WhatsAppBusinessProfileResponse {
    success: boolean;
    profile: WhatsAppBusinessProfile | null;
    tenant_name?: string;
    error?: string;
}

// ============================================
// TEMPLATE CREATION TYPES
// ============================================

export interface MetaTemplateCreateRequest {
    name: string;
    language: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    components: MetaTemplateComponent[];
    header_media?: File;
    card_media_files?: Record<string, File>; // e.g., { card_0_media: File, card_1_media: File }
    allow_category_change?: boolean;
    tenant?: string;
}

export interface MetaTemplateCreateResponse {
    success: boolean;
    template_id?: string;
    name?: string;
    category?: string;
    status?: string;
    language?: string;
    error?: string;
    meta_error?: string;
    code?: string;
    validation_errors?: Array<{ field: string; error: string }>;
}

export interface TemplateStatusEntry {
    template_id: string;
    name: string;
    status: string;
    category: string;
    language: string;
    quality_score: string;
    rejected_reason: string;
}

export interface MetaTemplateStatusResponse {
    success: boolean;
    found?: boolean;
    templates?: TemplateStatusEntry[];
    count?: number;
    message?: string;
    error?: string;
}
