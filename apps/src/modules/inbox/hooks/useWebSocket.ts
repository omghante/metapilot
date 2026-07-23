'use client';
/**
 * useWebSocket – manages a tenant-scoped WebSocket connection to the inbox.
 *
 * Connection URL:
 *   ws://<host>/ws/inbox/<tenantId>/?token=<jwt>
 *
 * Set NEXT_PUBLIC_WS_URL (e.g. ws://localhost:8000) explicitly, or it will be
 * derived from NEXT_PUBLIC_API_URL by swapping the protocol and stripping /api.
 *
 * Events received from server:
 *   { type: 'new_message',          data: InboxMessage }
 *   { type: 'status_update',        data: { meta_message_id, status } }
 *   { type: 'conversation_update',  data: InboxConversation }
 */

import { useEffect, useRef, useCallback } from 'react';
import type { WSEvent } from '../types';

export type WSStatus = 'connecting' | 'open' | 'closed' | 'error';

interface UseWebSocketOptions {
  tenantId: string | null;
  onEvent: (event: WSEvent) => void;
  onStatusChange?: (status: WSStatus) => void;
  /** Reconnect delay in ms on unexpected close (default 3000) */
  reconnectDelay?: number;
  /** Max reconnect attempts before giving up (default 5) */
  maxRetries?: number;
}

function buildWsURL(tenantId: string): string {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('accessToken') ?? '' : '';

  let wsBase = process.env.NEXT_PUBLIC_WS_URL;
  if (!wsBase) {
    const apiURL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';
    // Remove /api suffix and replace http(s) with ws(s)
    wsBase = apiURL
      .replace(/\/api\/?$/, '')
      .replace(/^https:\/\//, 'wss://')
      .replace(/^http:\/\//, 'ws://');
  }

  return `${wsBase.replace(/\/$/, '')}/ws/inbox/${tenantId}/?token=${encodeURIComponent(token)}`;
}

export function useWebSocket({
  tenantId,
  onEvent,
  onStatusChange,
  reconnectDelay = 3000,
  maxRetries = 5,
}: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  // Stable callback refs so reconnect closure doesn't stale
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  const connect = useCallback(() => {
    if (!tenantId || unmountedRef.current) return;

    const url = buildWsURL(tenantId);
    onStatusRef.current?.('connecting');

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retryCountRef.current = 0;
      onStatusRef.current?.('open');
    };

    ws.onmessage = (evt) => {
      try {
        const event = JSON.parse(evt.data) as WSEvent;
        onEventRef.current(event);
      } catch {
        /* ignore malformed frames */
      }
    };

    ws.onclose = (evt) => {
      if (unmountedRef.current) return;
      onStatusRef.current?.('closed');
      // 4001 = auth rejected, do not retry
      if (evt.code === 4001) return;

      if (retryCountRef.current < maxRetries) {
        retryCountRef.current++;
        retryTimerRef.current = setTimeout(connect, reconnectDelay);
      }
    };

    ws.onerror = () => {
      onStatusRef.current?.('error');
    };
  }, [tenantId, maxRetries, reconnectDelay]);

  useEffect(() => {
    unmountedRef.current = false;
    if (tenantId) connect();

    return () => {
      unmountedRef.current = true;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      wsRef.current?.close(1000, 'component unmounted');
      wsRef.current = null;
    };
  }, [tenantId, connect]);

  const disconnect = useCallback(() => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    unmountedRef.current = true;
    wsRef.current?.close(1000, 'manual disconnect');
    wsRef.current = null;
  }, []);

  return { disconnect };
}
