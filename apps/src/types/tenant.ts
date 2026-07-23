export interface Tenant {
    id: string;
    name: string;
    slug?: string;
    domain?: string;
    agency?: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
    plan_type: string;
    business_type?: string;
    api_rate_limit: number;
    monthly_message_limit?: number;
    webhook_url?: string;
    webhook_token?: string;
    campaigns_count?: number;
    contacts_count?: number;    // Meta
    user_count?: number;
    media_count?: number;
    created_at: string;
    updated_at: string;
}

export interface TenantCreateRequest {
    name: string;
    email: string;
    password?: string;
    plan_type?: string;
    agency_id?: string;
}
