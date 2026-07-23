export interface Contact {
    id: string;
    phone_number?: string;
    phone?: string;
    name?: string;
    email?: string;
    tags?: string[];
    is_subscribed?: boolean;
    created_at: string;
    updated_at: string;
}
