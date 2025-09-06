import { Response } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/database';
import { AuthRequest } from '../types';

export const startConversationValidation = [
  body('sellerId').isInt({ min: 1 }),
  body('productId').optional().isInt({ min: 1 })
];

export const sendMessageValidation = [
  body('conversationId').isInt({ min: 1 }),
  body('content').isLength({ min: 1 }).trim(),
  body('messageType').optional().isIn(['text', 'image', 'offer'])
];

export const startConversation = async (req: AuthRequest, res: Response) => {
  try {
    const { sellerId, productId } = req.body;

    if (sellerId === req.user!.id) {
      return res.status(400).json({ error: 'Cannot start conversation with yourself' });
    }

    // Check if seller exists
    const seller = await prisma.user.findUnique({
      where: { id: sellerId }
    });

    if (!seller) {
      return res.status(404).json({ error: 'Seller not found' });
    }

    // Check if product exists (if provided)
    if (productId) {
      const product = await prisma.product.findUnique({
        where: { id: productId }
      });

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      if (product.sellerId !== sellerId) {
        return res.status(400).json({ error: 'Product does not belong to this seller' });
      }
    }

    // Check if conversation already exists
    const existingConversation = await prisma.conversation.findUnique({
      where: {
        buyerId_sellerId_productId: {
          buyerId: req.user!.id,
          sellerId,
          productId: productId || null
        }
      },
      include: {
        buyer: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        seller: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            imageUrls: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: {
              select: {
                id: true,
                username: true
              }
            }
          }
        }
      }
    });

    if (existingConversation) {
      return res.json({
        message: 'Conversation already exists',
        conversation: existingConversation
      });
    }

    // Create new conversation
    const conversation = await prisma.conversation.create({
      data: {
        buyerId: req.user!.id,
        sellerId,
        productId: productId || null
      },
      include: {
        buyer: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        seller: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            imageUrls: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: {
              select: {
                id: true,
                username: true
              }
            }
          }
        }
      }
    });

    // Create notification for seller
    await prisma.notification.create({
      data: {
        userId: sellerId,
        title: 'New Message',
        message: `${req.user!.username} started a conversation with you${productId ? ` about "${conversation.product?.title}"` : ''}`,
        type: 'message'
      }
    });

    res.status(201).json({
      message: 'Conversation started successfully',
      conversation
    });
  } catch (error) {
    console.error('Start conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getConversations = async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { buyerId: req.user!.id },
          { sellerId: req.user!.id }
        ]
      },
      include: {
        buyer: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        seller: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            imageUrls: true
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                username: true
              }
            }
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    // Add unread message count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: req.user!.id },
            isRead: false
          }
        });

        return {
          ...conv,
          unreadCount,
          lastMessage: conv.messages[0] || null
        };
      })
    );

    res.json({ conversations: conversationsWithUnread });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getConversation = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const conversation = await prisma.conversation.findUnique({
      where: { id: parseInt(id) },
      include: {
        buyer: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        seller: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        },
        product: {
          select: {
            id: true,
            title: true,
            price: true,
            imageUrls: true,
            status: true
          }
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: {
              select: {
                id: true,
                username: true
              }
            }
          }
        }
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Check if user is part of this conversation
    if (conversation.buyerId !== req.user!.id && conversation.sellerId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to access this conversation' });
    }

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        conversationId: conversation.id,
        senderId: { not: req.user!.id },
        isRead: false
      },
      data: { isRead: true }
    });

    res.json({ conversation });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { conversationId, content, messageType = 'text' } = req.body;

    // Check if conversation exists and user is part of it
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        buyer: { select: { id: true, username: true } },
        seller: { select: { id: true, username: true } },
        product: { select: { id: true, title: true } }
      }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (conversation.buyerId !== req.user!.id && conversation.sellerId !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to send message in this conversation' });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user!.id,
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

    // Create notification for the other user
    const recipientId = conversation.buyerId === req.user!.id ? conversation.sellerId : conversation.buyerId;
    const recipientUsername = conversation.buyerId === req.user!.id ? conversation.seller.username : conversation.buyer.username;

    await prisma.notification.create({
      data: {
        userId: recipientId,
        title: 'New Message',
        message: `${req.user!.username} sent you a message${conversation.product ? ` about "${conversation.product.title}"` : ''}`,
        type: 'message'
      }
    });

    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
