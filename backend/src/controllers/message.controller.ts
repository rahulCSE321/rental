import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';

/**
 * Get total unread message count
 */
export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const count = await prisma.conversationParticipant.count({
            where: {
                userId: req.userId,
                unreadCount: { gt: 0 },
            },
        });

        res.json({
            success: true,
            data: { count },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user's conversations
 */
export const getConversations = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;

        const [conversations, total] = await Promise.all([
            prisma.conversationParticipant.findMany({
                where: { userId: req.userId },
                include: {
                    conversation: {
                        include: {
                            participants: {
                                where: { userId: { not: req.userId } },
                                include: {
                                    user: {
                                        select: { id: true, firstName: true, lastName: true, avatar: true },
                                    },
                                },
                            },
                        },
                    },
                },
                orderBy: {
                    conversation: { lastMessageAt: 'desc' },
                },
                skip,
                take: limit,
            }),
            prisma.conversationParticipant.count({
                where: { userId: req.userId },
            }),
        ]);

        const formattedConversations = conversations.map((cp) => ({
            id: cp.conversation.id,
            otherUser: cp.conversation.participants[0]?.user,
            lastMessageText: cp.conversation.lastMessageText,
            lastMessageAt: cp.conversation.lastMessageAt,
            unreadCount: cp.unreadCount,
            listingId: cp.conversation.listingId,
        }));

        res.json({
            success: true,
            data: {
                conversations: formattedConversations,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get conversation with messages
 */
export const getConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const skip = (page - 1) * limit;

        // Verify user is participant
        const participant = await prisma.conversationParticipant.findUnique({
            where: {
                conversationId_userId: {
                    conversationId: id,
                    userId: req.userId!,
                },
            },
        });

        if (!participant) {
            throw NotFoundError('Conversation not found');
        }

        // Get the conversation to find the other participant
        const conversation = await prisma.conversation.findUnique({
            where: { id },
            include: {
                participants: {
                    include: {
                        user: {
                            select: { id: true, firstName: true, lastName: true, avatar: true },
                        },
                    },
                },
            },
        });

        // Find ALL conversation IDs between these two users
        const otherUserId = conversation?.participants.find(p => p.userId !== req.userId)?.userId;
        let allConversationIds = [id];
        if (otherUserId) {
            const allParticipations = await prisma.conversationParticipant.findMany({
                where: {
                    userId: req.userId,
                    conversation: {
                        participants: {
                            some: { userId: otherUserId },
                        },
                    },
                },
                select: { conversationId: true },
            });
            allConversationIds = allParticipations.map(p => p.conversationId);
        }

        // Load messages from ALL conversations with this user
        const [messages, total] = await Promise.all([
            prisma.message.findMany({
                where: { conversationId: { in: allConversationIds } },
                include: {
                    sender: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.message.count({ where: { conversationId: { in: allConversationIds } } }),
        ]);

        res.json({
            success: true,
            data: {
                conversation: {
                    id: conversation?.id,
                    participants: conversation?.participants.map((p) => p.user),
                    listingId: conversation?.listingId,
                },
                messages: messages.reverse(), // Return in chronological order
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new conversation
 */
export const createConversation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { recipientId, listingId, message } = req.body;

        if (!recipientId) {
            throw BadRequestError('Recipient is required');
        }

        if (recipientId === req.userId) {
            throw BadRequestError('Cannot start conversation with yourself');
        }

        // Check if conversation already exists between these two users (ignore listingId)
        const existingParticipation = await prisma.conversationParticipant.findFirst({
            where: {
                userId: req.userId,
                conversation: {
                    participants: {
                        some: { userId: recipientId },
                    },
                },
            },
            include: { conversation: true },
        });

        if (existingParticipation) {
            // Return existing conversation
            return res.json({
                success: true,
                data: { conversation: { id: existingParticipation.conversationId } },
            });
        }

        // Create new conversation
        const conversation = await prisma.conversation.create({
            data: {
                listingId,
                participants: {
                    create: [
                        { userId: req.userId! },
                        { userId: recipientId },
                    ],
                },
            },
        });

        // Send initial message if provided
        if (message) {
            await prisma.message.create({
                data: {
                    conversationId: conversation.id,
                    senderId: req.userId!,
                    receiverId: recipientId,
                    content: message,
                },
            });

            // Update conversation
            await prisma.conversation.update({
                where: { id: conversation.id },
                data: {
                    lastMessageAt: new Date(),
                    lastMessageText: message,
                },
            });

            // Update unread count for recipient
            await prisma.conversationParticipant.update({
                where: {
                    conversationId_userId: {
                        conversationId: conversation.id,
                        userId: recipientId,
                    },
                },
                data: { unreadCount: { increment: 1 } },
            });
        }

        res.status(201).json({
            success: true,
            data: { conversation: { id: conversation.id } },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Send a message in a conversation
 */
export const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id: conversationId } = req.params;
        const { content, type = 'TEXT', attachmentUrl } = req.body;

        // Verify user is participant
        const participant = await prisma.conversationParticipant.findUnique({
            where: {
                conversationId_userId: {
                    conversationId,
                    userId: req.userId!,
                },
            },
        });

        if (!participant) {
            throw NotFoundError('Conversation not found');
        }

        // Get recipient
        const otherParticipant = await prisma.conversationParticipant.findFirst({
            where: {
                conversationId,
                userId: { not: req.userId },
            },
        });

        if (!otherParticipant) {
            throw BadRequestError('No recipient found');
        }

        // Create message
        const message = await prisma.message.create({
            data: {
                conversationId,
                senderId: req.userId!,
                receiverId: otherParticipant.userId,
                content,
                type,
                attachmentUrl,
            },
            include: {
                sender: {
                    select: { id: true, firstName: true, lastName: true, avatar: true },
                },
            },
        });

        // Update conversation
        await prisma.conversation.update({
            where: { id: conversationId },
            data: {
                lastMessageAt: new Date(),
                lastMessageText: content.substring(0, 100),
            },
        });

        // Update unread count for recipient
        await prisma.conversationParticipant.update({
            where: {
                conversationId_userId: {
                    conversationId,
                    userId: otherParticipant.userId,
                },
            },
            data: { unreadCount: { increment: 1 } },
        });

        // TODO: Emit socket event for real-time messaging
        // TODO: Send push notification

        res.status(201).json({
            success: true,
            data: { message },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark conversation as read
 */
export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id: conversationId } = req.params;

        // Find the other participant's user ID
        const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
            include: { participants: true },
        });

        const otherUserId = conversation?.participants.find(p => p.userId !== req.userId)?.userId;
        let allConversationIds = [conversationId];

        if (otherUserId) {
            const allParticipations = await prisma.conversationParticipant.findMany({
                where: {
                    userId: req.userId,
                    conversation: {
                        participants: {
                            some: { userId: otherUserId },
                        },
                    },
                },
                select: { conversationId: true },
            });
            allConversationIds = allParticipations.map(p => p.conversationId);
        }

        // Update all related participant records to unread count 0
        await prisma.conversationParticipant.updateMany({
            where: {
                userId: req.userId!,
                conversationId: { in: allConversationIds },
            },
            data: {
                unreadCount: 0,
                lastReadAt: new Date(),
            },
        });

        // Mark all related messages as read
        await prisma.message.updateMany({
            where: {
                conversationId: { in: allConversationIds },
                receiverId: req.userId,
                isRead: false,
            },
            data: {
                isRead: true,
                readAt: new Date(),
            },
        });

        res.json({
            success: true,
            message: 'Marked as read',
        });
    } catch (error) {
        next(error);
    }
};
