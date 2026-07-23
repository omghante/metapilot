/**
 * Chat Inbox – TypeScript type definitions.
 * Isolated from existing messaging types.
 */

export interface InboxConversation {
  id: string;
  tenant_id: string;
  customer_phone: string;
  customer_name: string;
  last_message: string;
  last_message_time: string | null;
  unread_count: number;
  updated_at: string;
}

export type InboxMessageDirection = 'INBOUND' | 'OUTBOUND';

export type InboxMessageType =
  | 'TEXT'
  | 'IMAGE'
  | 'DOCUMENT'
  | 'AUDIO'
  | 'VIDEO'
  | 'STICKER'
  | 'LOCATION'
  | 'CONTACTS'
  | 'INTERACTIVE'
  | 'REACTION'
  | 'TEMPLATE'
  | 'UNSUPPORTED';

export type InboxMessageStatus =
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED';

export interface InboxMessage {
  id: string;
  tenant_id: string;
  conversation_id: string;
  meta_message_id: string;
  direction: InboxMessageDirection;
  type: InboxMessageType;
  content_json: Record<string, unknown>;
  status: InboxMessageStatus;
  timestamp: number | null;
  error_code: string;
  error_message: string;
  created_at: string;
}

export interface SendMessagePayload {
  conversation_id: string;
  type: InboxMessageType;
  text?: string;
  content_json?: Record<string, unknown>;
}

export interface PaginatedInboxResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// WebSocket event types
export type WSEventType =
  | 'new_message'
  | 'status_update'
  | 'conversation_update';

export interface WSNewMessageEvent {
  type: 'new_message';
  data: InboxMessage;
}

export interface WSStatusUpdateEvent {
  type: 'status_update';
  data: { meta_message_id: string; status: InboxMessageStatus };
}

export interface WSConversationUpdateEvent {
  type: 'conversation_update';
  data: InboxConversation;
}

export type WSEvent =
  | WSNewMessageEvent
  | WSStatusUpdateEvent
  | WSConversationUpdateEvent;
