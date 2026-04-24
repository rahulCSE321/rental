import api from './api';

export interface UserBasicInfo {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
}

export interface ConversationItem {
    id: string;
    otherUser: UserBasicInfo;
    lastMessageText: string;
    lastMessageAt: string;
    unreadCount: number;
    listingId?: string;
}

export interface Message {
    id: string;
    content: string;
    senderId: string;
    receiverId: string;
    conversationId: string;
    createdAt: string;
    isRead: boolean;
    type: 'TEXT' | 'IMAGE' | 'RENTAL_REQUEST' | 'SYSTEM' | 'LOCATION';
    attachmentUrl?: string;
    sender?: UserBasicInfo;
}

export interface CreateConversationData {
    recipientId: string;
    listingId?: string;
    message?: string;
}

class MessageService {
    /**
     * Get user's conversations
     */
    async getUnreadCount() {
        try {
            const response = await api.get('/messages/unread-count');
            return response.data;
        } catch (error) {
            console.error('Error fetching unread count:', error);
            throw error;
        }
    }

    async getConversations(page = 1, limit = 20): Promise<{ conversations: ConversationItem[]; pagination: any }> {
        try {
            const response = await api.get('/messages/conversations', { params: { page, limit } });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching conversations:', error);
            return { conversations: [], pagination: { page, limit, total: 0, pages: 0 } };
        }
    }

    /**
     * Get a specific conversation with messages
     */
    async getConversation(id: string, page = 1, limit = 50): Promise<{ conversation: any; messages: Message[]; pagination: any }> {
        try {
            const response = await api.get(`/messages/conversations/${id}`, { params: { page, limit } });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching conversation:', error);
            throw error;
        }
    }

    /**
     * Start a new conversation (or return existing one)
     */
    async createConversation(data: CreateConversationData): Promise<{ conversation: { id: string } }> {
        try {
            const response = await api.post('/messages/conversations', data);
            return response.data.data;
        } catch (error) {
            console.error('Error creating conversation:', error);
            throw error;
        }
    }

    /**
     * Send a message to an existing conversation
     */
    async sendMessage(conversationId: string, content: string, options?: { type?: string; attachmentUrl?: string }): Promise<Message> {
        try {
            const response = await api.post(`/messages/conversations/${conversationId}/messages`, {
                content,
                ...(options?.type && { type: options.type }),
                ...(options?.attachmentUrl && { attachmentUrl: options.attachmentUrl }),
            });
            return response.data.data.message;
        } catch (error) {
            console.error('Error sending message:', error);
            throw error;
        }
    }

    /**
     * Mark conversation as read
     */
    async markAsRead(conversationId: string): Promise<boolean> {
        try {
            await api.patch(`/messages/conversations/${conversationId}/read`);
            return true;
        } catch (error) {
            console.error('Error marking conversation as read:', error);
            return false;
        }
    }
}

export const messageService = new MessageService();
