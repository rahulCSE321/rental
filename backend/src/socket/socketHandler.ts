import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';

interface AuthenticatedSocket extends Socket {
    userId?: string;
}

// Store connected users: userId -> socketId
const connectedUsers = new Map<string, string>();

export const initializeSocket = (io: SocketServer) => {
    // Authentication middleware
    io.use((socket: AuthenticatedSocket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication required'));
        }

        try {
            const decoded = jwt.verify(token, jwtConfig.accessToken.secret) as { userId: string };
            socket.userId = decoded.userId;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
        const userId = socket.userId!;
        console.log(`User connected: ${userId}`);

        // Store user connection
        connectedUsers.set(userId, socket.id);

        // Join personal room
        socket.join(`user:${userId}`);

        // Handle joining conversation rooms
        socket.on('join:conversation', (conversationId: string) => {
            socket.join(`conversation:${conversationId}`);
            console.log(`User ${userId} joined conversation ${conversationId}`);
        });

        // Handle leaving conversation rooms
        socket.on('leave:conversation', (conversationId: string) => {
            socket.leave(`conversation:${conversationId}`);
        });

        // Handle new message
        socket.on('message:send', (data: { conversationId: string; message: any }) => {
            // Broadcast to conversation room (excluding sender)
            socket.to(`conversation:${data.conversationId}`).emit('message:new', data.message);
        });

        // Handle typing indicator
        socket.on('typing:start', (conversationId: string) => {
            socket.to(`conversation:${conversationId}`).emit('typing:start', { userId });
        });

        socket.on('typing:stop', (conversationId: string) => {
            socket.to(`conversation:${conversationId}`).emit('typing:stop', { userId });
        });

        // Handle disconnection
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${userId}`);
            connectedUsers.delete(userId);
        });
    });

    // Helper functions for server-side emissions
    return {
        // Emit to a specific user
        emitToUser: (userId: string, event: string, data: any) => {
            io.to(`user:${userId}`).emit(event, data);
        },

        // Emit to a conversation
        emitToConversation: (conversationId: string, event: string, data: any) => {
            io.to(`conversation:${conversationId}`).emit(event, data);
        },

        // Check if user is online
        isUserOnline: (userId: string) => connectedUsers.has(userId),
    };
};
