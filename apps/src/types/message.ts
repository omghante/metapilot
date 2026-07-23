export interface Message {
    id: string;
    contact_id: string;
    content: string;
    direction: 'INBOUND' | 'OUTBOUND';
    status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
    created_at: string;
}
