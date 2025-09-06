import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { verifyToken } from '../utils/auth';
import { prisma } from '../config/database';
import { SocketUser } from '../types';

interface AuthSocket extends Socket {
  user?: SocketUser;
}

export const initializeSocket = (server: HttpServer) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000', 'http://localhost:5173'],
      methods: ['GET', 'POST']
    }
  });

  // Authentication middleware for socket connections
  io.use(async (socket: any, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          username: true,
          email: true
        }
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const authSocket = socket as AuthSocket;
    console.log(`User ${authSocket.user?.username} connected to chat`);

    // Join user to their personal room for notifications
    authSocket.join(`user_${authSocket.user?.id}`);

    // Join conversation rooms
    authSocket.on('join_conversation', async (conversationId: number) => {
      try {
        // Verify user is part of this conversation
        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId }
        });

        if (conversation && (conversation.buyerId === authSocket.user?.id || conversation.sellerId === authSocket.user?.id)) {
          authSocket.join(`conversation_${conversationId}`);
          console.log(`User ${authSocket.user?.username} joined conversation ${conversationId}`);
        }
      } catch (error) {
        console.error('Error joining conversation:', error);
      }
    });

    // Handle sending messages
    authSocket.on('send_message', async (data: {
      conversationId: number;
      content: string;
      messageType?: string;
    }) => {
      try {
        const { conversationId, content, messageType = 'text' } = data;

        // Verify conversation exists and user is part of it
        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            buyer: { select: { id: true, username: true } },
            seller: { select: { id: true, username: true } },
            product: { select: { id: true, title: true } }
          }
        });

        if (!conversation) {
          authSocket.emit('error', { message: 'Conversation not found' });
          return;
        }

        if (conversation.buyerId !== authSocket.user?.id && conversation.sellerId !== authSocket.user?.id) {
          authSocket.emit('error', { message: 'Not authorized to send message in this conversation' });
          return;
        }

        // Create message in database
        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: authSocket.user!.id,
            content,
            messageType
          },
          include: {
            sender: {
              select: {
                id: true,
                username: true
              }
            }
          }
        });

        // Update conversation timestamp
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() }
        });

        // Emit message to conversation room
        io.to(`conversation_${conversationId}`).emit('new_message', {
          id: message.id,
          conversationId: message.conversationId,
          senderId: message.senderId,
          content: message.content,
          messageType: message.messageType,
          isRead: message.isRead,
          createdAt: message.createdAt,
          sender: message.sender
        });

        // Create notification for the other user
        const recipientId = conversation.buyerId === authSocket.user?.id ? conversation.sellerId : conversation.buyerId;
        
        await prisma.notification.create({
          data: {
            userId: recipientId,
            title: 'New Message',
            message: `${authSocket.user?.username} sent you a message${conversation.product ? ` about "${conversation.product.title}"` : ''}`,
            type: 'message'
          }
        });

        // Send notification to recipient
        io.to(`user_${recipientId}`).emit('new_notification', {
          title: 'New Message',
          message: `${authSocket.user?.username} sent you a message${conversation.product ? ` about "${conversation.product.title}"` : ''}`,
          type: 'message',
          conversationId: conversationId
        });

      } catch (error) {
        console.error('Error sending message:', error);
        authSocket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    authSocket.on('typing_start', (conversationId: number) => {
      authSocket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId: authSocket.user?.id,
        username: authSocket.user?.username
      });
    });

    authSocket.on('typing_stop', (conversationId: number) => {
      authSocket.to(`conversation_${conversationId}`).emit('user_stop_typing', {
        userId: authSocket.user?.id
      });
    });

    // Handle message read status
    authSocket.on('mark_messages_read', async (conversationId: number) => {
      try {
        await prisma.message.updateMany({
          where: {
            conversationId,
            senderId: { not: authSocket.user!.id },
            isRead: false
          },
          data: { isRead: true }
        });

        // Notify other users in conversation that messages were read
        authSocket.to(`conversation_${conversationId}`).emit('messages_read', {
          conversationId,
          readById: authSocket.user?.id
        });
      } catch (error) {
        console.error('Error marking messages as read:', error);
      }
    });

    authSocket.on('disconnect', () => {
      console.log(`User ${authSocket.user?.username} disconnected from chat`);
    });
  });

  return io;
};
