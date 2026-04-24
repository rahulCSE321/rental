import { prisma } from '../config/database';
import { Notification, NotificationType } from '@prisma/client';

interface CreateNotificationParams {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    data?: Record<string, any>;
}

/**
 * Create a notification
 */
export const createNotification = async (params: CreateNotificationParams): Promise<Notification> => {
    const notification = await prisma.notification.create({
        data: params,
    });

    // TODO: Send push notification via Firebase or similar
    // await sendPushNotification(params.userId, params.title, params.body);

    return notification;
};

/**
 * Get user's notifications
 */
export const getUserNotifications = async (
    userId: string,
    page = 1,
    limit = 20
) => {
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        }),
        prisma.notification.count({ where: { userId } }),
        prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
        notifications,
        unreadCount,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
        },
    };
};

/**
 * Mark notification as read
 */
export const markNotificationAsRead = async (notificationId: string, userId: string) => {
    return prisma.notification.updateMany({
        where: { id: notificationId, userId },
        data: { isRead: true, readAt: new Date() },
    });
};

/**
 * Mark all notifications as read
 */
export const markAllNotificationsAsRead = async (userId: string) => {
    return prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true, readAt: new Date() },
    });
};

// Notification helper functions for common events
export const notifyRentalRequest = async (
    ownerId: string,
    renterName: string,
    listingTitle: string,
    rentalId: string
) => {
    return createNotification({
        userId: ownerId,
        type: 'RENTAL_REQUEST',
        title: 'New Rental Request',
        body: `${renterName} wants to rent "${listingTitle}"`,
        data: { rentalId },
    });
};

export const notifyRentalConfirmed = async (
    renterId: string,
    listingTitle: string,
    rentalId: string
) => {
    return createNotification({
        userId: renterId,
        type: 'RENTAL_CONFIRMED',
        title: 'Rental Confirmed!',
        body: `Your rental for "${listingTitle}" has been confirmed`,
        data: { rentalId },
    });
};

export const notifyNewMessage = async (
    receiverId: string,
    senderName: string,
    conversationId: string
) => {
    return createNotification({
        userId: receiverId,
        type: 'NEW_MESSAGE',
        title: 'New Message',
        body: `${senderName} sent you a message`,
        data: { conversationId },
    });
};

export const notifyNewReview = async (
    ownerId: string,
    reviewerName: string,
    rating: number,
    listingId: string
) => {
    return createNotification({
        userId: ownerId,
        type: 'NEW_REVIEW',
        title: 'New Review',
        body: `${reviewerName} left a ${rating}-star review`,
        data: { listingId },
    });
};
