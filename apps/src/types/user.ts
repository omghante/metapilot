export type UserRole = 'SUPER_ADMIN' | 'AGENCY_ADMIN' | 'TENANT_ADMIN' | 'TENANT_USER';

export interface User {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    full_name: string;
    phone?: string;
    role: UserRole;
    tenant: string | null;
    tenant_id: string | null;
    tenant_name: string | null;
    agency: string | null;
    agency_id: string | null;
    agency_name: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}
