export interface Agency {
    id: string;
    name: string;
    logo?: string;
    website_url?: string;
    contact_email?: string;
    phone?: string;
    is_active: boolean;
    is_suspended: boolean;
    plan_type: 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
    created_at: string;
    updated_at: string;
    owner_email?: string;
    client_count?: number;
}

export interface AgencyCreateRequest {
    name: string;
    email: string;
    password?: string;
    plan_type: string;
    website_url?: string;
}
