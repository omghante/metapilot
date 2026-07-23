export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface AuditLog {
    id: string;
    user_id: string;
    action: string;
    target_type?: string;
    target_id?: string;
    details?: Record<string, unknown>;
    created_at: string;
}

export interface ContactImport {
    id: string;
    tenant: string;
    uploaded_by: string;
    uploaded_by_email?: string;
    name?: string;
    file_name: string;
    file_type: string;
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    total_rows: number;
    imported_count: number;
    duplicate_count: number;
    error_count: number;
    errors?: Array<{ row?: number; error: string }>;
    apply_tags?: string[];
    started_at?: string;
    completed_at?: string;
    created_at: string;
}
