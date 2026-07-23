/**
 * Chat Inbox Service – calls new /inbox/ backend endpoints.
 * Completely isolated from the existing messagesService / conversationsService.
 *
 * Base URL:
 *   The backend mounts inbox at /inbox/ (not under /api/).
 *   We derive the root origin from NEXT_PUBLIC_API_URL by stripping the /api suffix.
 *   Optionally set NEXT_PUBLIC_INBOX_API_URL to override explicitly.
 *
 * Auth:
 *   Reuses the existing Axios `api` instance (includes JWT interceptors).
 *   For the inbox we create a second Axios instance with a different baseURL
 *   that still goes through the token interceptors by sharing the logic.
 */

import axios from 'axios';
import type {
  InboxConversation,
  InboxMessage,
  PaginatedInboxResponse,
  SendMessagePayload,
} from '@/modules/inbox/types';

// ── Base URL ──────────────────────────────────────────────────────────────────

function inboxBaseURL(): string {
  const explicit = process.env.NEXT_PUBLIC_INBOX_API_URL;
  if (explicit) return explicit.replace(/\/$/, '');

  const apiURL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';
  // Strip trailing /api or /api/ to get the root origin
  return apiURL.replace(/\/api\/?$/, '');
}

const inboxClient = axios.create({
  baseURL: inboxBaseURL(),
  headers: { 'Content-Type': 'application/json' },
});

// Mirror JWT attach + refresh logic from the main api client
inboxClient.interceptors.request.use((config) => {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

inboxClient.interceptors.response.use(
  (r) => r,
  async (error) => {
    const orig = error.config;
    if (
      error.response?.status === 401 &&
      !orig._retry
    ) {
      orig._retry = true;
      const refresh = localStorage.getItem('refreshToken');
      if (refresh) {
        try {
          const apiBase = process.env.NEXT_PUBLIC_API_URL ?? '';
          const res = await axios.post(`${apiBase}/auth/refresh/`, { refresh });
          const { access } = res.data;
          localStorage.setItem('accessToken', access);
          orig.headers.Authorization = `Bearer ${access}`;
          return inboxClient(orig);
        } catch {
          /* fall through to reject */
        }
      }
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login')) {
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Service ───────────────────────────────────────────────────────────────────

export const inboxService = {
  /**
   * GET /inbox/conversations/
   */
  getConversations: async (
    search?: string,
    page = 1
  ): Promise<PaginatedInboxResponse<InboxConversation>> => {
    const params: Record<string, string> = { page: String(page) };
    if (search?.trim()) params.search = search.trim();
    const res = await inboxClient.get<PaginatedInboxResponse<InboxConversation>>(
      '/inbox/conversations/',
      { params }
    );
    return res.data;
  },

  /**
   * GET /inbox/conversations/{id}/
   */
  getConversation: async (id: string): Promise<InboxConversation> => {
    const res = await inboxClient.get<InboxConversation>(
      `/inbox/conversations/${id}/`
    );
    return res.data;
  },

  /**
   * POST /inbox/conversations/{id}/mark-read/
   */
  markAsRead: async (id: string): Promise<void> => {
    await inboxClient.post(`/inbox/conversations/${id}/mark-read/`);
  },

  /**
   * GET /inbox/conversations/{id}/messages/
   */
  getMessages: async (
    conversationId: string,
    page = 1
  ): Promise<PaginatedInboxResponse<InboxMessage>> => {
    const res = await inboxClient.get<PaginatedInboxResponse<InboxMessage>>(
      `/inbox/conversations/${conversationId}/messages/`,
      { params: { page } }
    );
    return res.data;
  },

  /**
   * POST /inbox/messages/
   */
  sendMessage: async (payload: SendMessagePayload): Promise<InboxMessage> => {
    const res = await inboxClient.post<InboxMessage>(
      '/inbox/messages/',
      payload
    );
    return res.data;
  },
};

export default inboxService;
