export interface Campaign {
    id: string;
    name: string;
    description?: string;
    campaign_type?: string;
    message_template?: string;
    template_name?: string;
    status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
    scheduled_at?: string;
    start_date?: string;
    end_date?: string;
    started_at?: string;
    completed_at?: string;
    target_tags?: string[];
    target_all?: boolean;
    recipient_count?: number;
    sent_count?: number;
    created_at: string;
    updated_at: string;
    regenerate_jobs?: boolean;
}
