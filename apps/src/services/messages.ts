import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { Message, PaginatedResponse } from '@/types';

export interface SendMessageRequest {
  contact_id: string;
  content: string;
  media_url?: string;
}

export const messagesService = {
  // Get messages (can filter by contact)
  getMessages: async (contactId?: string, page = 1): Promise<PaginatedResponse<Message>> => {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      if (contactId) params.append('contact_id', contactId);

      const response = await api.get(`/messages/?${params.toString()}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch messages', error);
      throw error;
    }
  },

  // Send a message
  sendMessage: async (data: SendMessageRequest): Promise<Message> => {
    try {
      const response = await api.post('/messages/', data);
      return response.data;
    } catch (error) {
      logger.error('Failed to send message', error);
      throw error;
    }
  },

  // Get single message
  getMessage: async (id: string): Promise<Message> => {
    const response = await api.get(`/messages/${id}/`);
    return response.data;
  }
};

// Conversations service (chat inbox)
export const conversationsService = {
  // Get all conversations
  getConversations: async (page = 1): Promise<any> => {
    const response = await api.get(`/conversations/?page=${page}`);
    return response.data;
  },

  // Get single conversation
  getConversation: async (id: string): Promise<any> => {
    const response = await api.get(`/conversations/${id}/`);
    return response.data;
  },

  // Get messages in a conversation
  getConversationMessages: async (id: string): Promise<Message[]> => {
    const response = await api.get(`/conversations/${id}/messages/`);
    return response.data;
  },

  // Mark conversation as read
  markAsRead: async (id: string): Promise<void> => {
    await api.post(`/conversations/${id}/read/`);
  }
};
