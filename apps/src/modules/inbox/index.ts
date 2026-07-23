/**
 * Inbox module barrel export.
 */
export { default as ConversationList } from './components/ConversationList';
export { default as ConversationItem } from './components/ConversationItem';
export { default as ChatWindow } from './components/ChatWindow';
export { default as MessageBubble } from './components/MessageBubble';
export { default as MessageInput } from './components/MessageInput';
export { useInbox } from './hooks/useInbox';
export { useWebSocket } from './hooks/useWebSocket';
export type * from './types';
