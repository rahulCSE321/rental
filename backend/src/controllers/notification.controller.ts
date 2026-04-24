import { Request, Response, NextFunction } from 'express';
import {
    getUserNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
} from '../services/notification.service';

/**
 * Get user's notifications
 */
export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await getUserNotifications(req.userId!, page, limit);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark a notification as read
 */
export const markRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        await markNotificationAsRead(id, req.userId!);

        res.json({
            success: true,
            message: 'Notification marked as read',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark all notifications as read
 */
export const markAllRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
        await markAllNotificationsAsRead(req.userId!);

        res.json({
            success: true,
            message: 'All notifications marked as read',
        });
    } catch (error) {
        next(error);
    }
};
