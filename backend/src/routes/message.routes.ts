import { Router } from 'express';
import {
    getConversations,
    getConversation,
    createConversation,
    sendMessage,
    markAsRead,
    getUnreadCount,
} from '../controllers/message.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(authenticate);

router.get('/unread-count', getUnreadCount);
router.get('/conversations', getConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:id', getConversation);
router.post('/conversations/:id/messages', sendMessage);
router.patch('/conversations/:id/read', markAsRead);

export default router;
