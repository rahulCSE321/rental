import api from './api';

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    body: string;
    data?: Record<string, any>;
    isRead: boolean;
    readAt?: string;
    createdAt: string;
}

class NotificationService {
    async getNotifications(page = 1, limit = 20): Promise<{ notifications: NotificationItem[]; unreadCount: number; pagination: any }> {
        try {
            const response = await api.get('/notifications', { params: { page, limit } });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching notifications:', error);
            return { notifications: [], unreadCount: 0, pagination: { page, limit, total: 0, pages: 0 } };
        }
    }

    async markAsRead(id: string): Promise<boolean> {
        try {
            await api.patch(`/notifications/${id}/read`);
            return true;
        } catch (error) {
            console.error('Error marking notification as read:', error);
            return false;
        }
    }

    async markAllAsRead(): Promise<boolean> {
        try {
            await api.patch('/notifications/read-all');
            return true;
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
            return false;
        }
    }
}

export const notificationService = new NotificationService();
