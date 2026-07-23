'use client';
/**
 * useInbox – primary state manager for the chat inbox.
 *
 * Manages:
 *   - conversations list (with search + pagination)
 *   - selected conversation
 *   - messages for the selected conversation
 *   - send message flow
 *   - real-time updates via WebSocket events
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '@/context/auth';
import { inboxService } from '@/services/inbox';
import { useWebSocket, type WSStatus } from './useWebSocket';
import type {
  InboxConversation,
  InboxMessage,
  WSEvent,
  InboxMessageStatus,
} from '../types';
import { logger } from '@/lib/utils/logger';

export function useInbox() {
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? null;

  // ── Conversations ─────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [convsLoading, setConvsLoading] = useState(false);
  const [convsError, setConvsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [convsPage, setConvsPage] = useState(1);
  const [convsHasMore, setConvsHasMore] = useState(false);

  // ── Selected conversation & messages ──────────────────────────────────────
  const [selectedConv, setSelectedConv] = useState<InboxConversation | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [msgsLoading, setMsgsLoading] = useState(false);

  // ── Sending ───────────────────────────────────────────────────────────────
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // ── WebSocket ─────────────────────────────────────────────────────────────
  const [wsStatus, setWsStatus] = useState<WSStatus>('closed');

  // ── Fetch conversations ───────────────────────────────────────────────────
  const fetchConversations = useCallback(
    async (searchVal?: string, page = 1, append = false) => {
      setConvsLoading(true);
      setConvsError(null);
      try {
        const data = await inboxService.getConversations(
          searchVal ?? search,
          page
        );
        setConversations((prev) =>
          append ? [...prev, ...data.results] : data.results
        );
        setConvsPage(page);
        setConvsHasMore(!!data.next);
      } catch (err) {
        logger.error('[Inbox] Failed to fetch conversations', err);
        setConvsError('Could not load conversations.');
      } finally {
        setConvsLoading(false);
      }
    },
    [search]
  );

  // Initial load
  useEffect(() => {
    if (tenantId) fetchConversations(search, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  // Search handler with debounce
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSearchChange = useCallback(
    (val: string) => {
      setSearch(val);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(
        () => fetchConversations(val, 1),
        350
      );
    },
    [fetchConversations]
  );

  const loadMoreConversations = useCallback(() => {
    if (convsHasMore && !convsLoading)
      fetchConversations(search, convsPage + 1, true);
  }, [convsHasMore, convsLoading, search, convsPage, fetchConversations]);

  // ── Select conversation ───────────────────────────────────────────────────
  const selectConversation = useCallback(async (conv: InboxConversation) => {
    setSelectedConv(conv);
    setMessages([]);
    setMsgsLoading(true);
    setSendError(null);
    try {
      const data = await inboxService.getMessages(conv.id);
      setMessages(data.results);

      // Optimistically clear unread badge
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unread_count: 0 } : c))
      );
      // Persist on server (non-blocking)
      inboxService.markAsRead(conv.id).catch(() => {});
    } catch (err) {
      logger.error('[Inbox] Failed to load messages', err);
    } finally {
      setMsgsLoading(false);
    }
  }, []);

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      if (!selectedConv || !text.trim()) return false;
      setSending(true);
      setSendError(null);
      try {
        const sent = await inboxService.sendMessage({
          conversation_id: selectedConv.id,
          type: 'TEXT',
          text: text.trim(),
        });
        setMessages((prev) => [...prev, sent]);
        // Update conversation preview
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedConv.id
              ? { ...c, last_message: text.trim(), last_message_time: sent.created_at }
              : c
          )
        );
        return true;
      } catch (err) {
        logger.error('[Inbox] Failed to send message', err);
        setSendError('Failed to send. Please try again.');
        return false;
      } finally {
        setSending(false);
      }
    },
    [selectedConv]
  );

  // ── WebSocket event handler ───────────────────────────────────────────────
  const handleWSEvent = useCallback(
    (event: WSEvent) => {
      if (event.type === 'new_message') {
        const msg = event.data as InboxMessage;
        const convId = msg.conversation_id;

        // Append to messages if this conversation is currently open
        setSelectedConv((current) => {
          if (current?.id === convId) {
            setMessages((prev) => {
              // Deduplicate
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
          }
          return current;
        });

        // Update conversation list snapshot
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== convId) return c;
            const isOpen = selectedConv?.id === convId;
            return {
              ...c,
              last_message:
                msg.type === 'TEXT'
                  ? (msg.content_json as { text?: string }).text ?? ''
                  : `[${msg.type.toLowerCase()}]`,
              last_message_time: msg.created_at,
              unread_count: isOpen ? 0 : c.unread_count + 1,
            };
          })
        );
      }

      if (event.type === 'status_update') {
        const { meta_message_id, status } = event.data as {
          meta_message_id: string;
          status: InboxMessageStatus;
        };
        setMessages((prev) =>
          prev.map((m) =>
            m.meta_message_id === meta_message_id ? { ...m, status } : m
          )
        );
      }

      if (event.type === 'conversation_update') {
        const updated = event.data as InboxConversation;
        setConversations((prev) =>
          prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
        );
      }
    },
    [selectedConv]
  );

  useWebSocket({
    tenantId,
    onEvent: handleWSEvent,
    onStatusChange: setWsStatus,
  });

  return {
    // Conversations
    conversations,
    convsLoading,
    convsError,
    convsHasMore,
    search,
    handleSearchChange,
    fetchConversations,
    loadMoreConversations,
    // Selected
    selectedConv,
    selectConversation,
    // Messages
    messages,
    msgsLoading,
    // Send
    sending,
    sendError,
    sendMessage,
    // WS
    wsStatus,
  };
}
