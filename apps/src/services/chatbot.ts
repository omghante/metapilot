/**
 * Chatbot Service
 * Handles communication with the SnoozeScript AI chatbot backend
 */

import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';

export interface ChatbotMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export interface ChatbotResponse {
    success: boolean;
    question: string;
    answer: string;
    tenant_name?: string;
    error?: string;
}

export interface QuickAction {
    id: string;
    label: string;
    message: string;
}

// Pre-defined quick action suggestions
export const quickActions: QuickAction[] = [
    {
        id: '1',
        label: 'How do I create a campaign?',
        message: 'How do I create a new campaign?',
    },
    {
        id: '2',
        label: 'What is WhatsApp API setup?',
        message: 'How do I setup WhatsApp Business API?',
    },
    {
        id: '3',
        label: 'How do I manage contacts?',
        message: 'How can I manage my contacts?',
    },
];

class ChatbotService {
    /**
     * Send a message to the chatbot and get a response
     */
    async sendMessage(message: string): Promise<ChatbotResponse> {
        try {
            const response = await api.post('/chatbot/test/', {
                message: message.trim(),
            });

            return {
                success: response.data.success ?? true,
                question: response.data.question || message,
                answer: response.data.answer || 'I received your message but could not generate a response.',
                tenant_name: response.data.tenant_name,
            };
        } catch (error: unknown) {
            logger.error('Chatbot API error:', error);

            // Handle specific error cases
            if (error && typeof error === 'object' && 'response' in error) {
                const axiosError = error as { response?: { status: number; data?: { error?: string } } };
                if (axiosError.response?.status === 401) {
                    return {
                        success: false,
                        question: message,
                        answer: 'Please log in to use the chatbot.',
                        error: 'Unauthorized',
                    };
                }
                if (axiosError.response?.status === 400) {
                    return {
                        success: false,
                        question: message,
                        answer: axiosError.response.data?.error || 'Invalid request. Please try again.',
                        error: 'Bad Request',
                    };
                }
            }

            return {
                success: false,
                question: message,
                answer: 'I\'m having trouble connecting right now. Please try again in a moment.',
                error: 'Connection Error',
            };
        }
    }

    /**
     * Check if a message is a platform-related question
     */
    async checkMessage(message: string): Promise<boolean> {
        try {
            const response = await api.post('/chatbot/check/', {
                message: message.trim(),
            });
            return response.data.is_platform_question ?? false;
        } catch (error) {
            logger.error('Chatbot check error:', error);
            return false;
        }
    }

    /**
     * Generate a unique message ID
     */
    generateMessageId(): string {
        return `msg_${Date.now()}_${crypto.randomUUID()}`;
    }

    /**
     * Create a new user message object
     */
    createUserMessage(content: string): ChatbotMessage {
        return {
            id: this.generateMessageId(),
            role: 'user',
            content,
            timestamp: new Date(),
        };
    }

    /**
     * Create a new assistant message object
     */
    createAssistantMessage(content: string): ChatbotMessage {
        return {
            id: this.generateMessageId(),
            role: 'assistant',
            content,
            timestamp: new Date(),
        };
    }
}

export const chatbotService = new ChatbotService();
export default chatbotService;
