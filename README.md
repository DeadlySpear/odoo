# EcoFinds Backend - Second-Hand Marketplace with Real-time Chat

A complete TypeScript backend for a second-hand marketplace with real-time chat functionality using Express.js, Prisma, PostgreSQL, and Socket.io.

## 🚀 Features

### Core Marketplace Features
- **User Authentication** - JWT-based registration, login, and profile management
- **Product Management** - CRUD operations for product listings with images
- **Advanced Search** - Full-text search with filtering by category, price, condition
- **Shopping Cart** - Add, update, remove items with persistence
- **Order Management** - Complete checkout process and order tracking
- **Purchase History** - View past orders and sales analytics

### Real-time Chat System
- **Live Messaging** - Real-time chat between buyers and sellers
- **Conversation Management** - Organized conversations per product/seller
- **Typing Indicators** - Live typing status for better UX
- **Message Status** - Read/unread message tracking
- **Notifications** - Real-time notifications for new messages and orders

### Additional Features
- **Category System** - Organized product categorization
- **Notification System** - In-app notifications for orders and messages
- **User Dashboard** - Profile management and activity tracking
- **Data Validation** - Comprehensive input validation and error handling

## 🛠 Technology Stack

- **Backend**: Node.js with Express.js & TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.io for live chat and notifications
- **Authentication**: JWT tokens with bcrypt password hashing
- **Validation**: express-validator for input validation
- **Security**: Helmet, CORS, and sanitized inputs

## 📦 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### 1. Clone and Install Dependencies
```bash
git clone <repository-url>
cd ecofinds-backend
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/ecofinds"
JWT_SECRET="your-super-secret-jwt-key-here"
PORT=3001
NODE_ENV=development
```

### 3. Database Setup
```bash
# Push database schema
npx prisma db push

# Seed initial data (categories)
npx prisma db seed
```

### 4. Development
```bash
# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 📚 API Documentation

### Authentication Endpoints
```
POST   /api/auth/register     - User registration
POST   /api/auth/login        - User login
GET    /api/auth/me           - Get current user profile
PUT    /api/auth/me           - Update user profile
```

### Product Management
```
POST   /api/products          - Create new product listing
GET    /api/products          - Get all products (with search/filters)
GET    /api/products/:id      - Get single product details
PUT    /api/products/:id      - Update product (seller only)
DELETE /api/products/:id      - Delete product (seller only)
GET    /api/products/my-products - Get current user's products
```

### Categories
```
GET    /api/categories        - Get all categories
```

### Shopping Cart
```
POST   /api/cart/add          - Add item to cart
GET    /api/cart              - Get cart items
PUT    /api/cart/:id          - Update cart item quantity
DELETE /api/cart/:id          - Remove item from cart
DELETE /api/cart              - Clear entire cart
```

### Orders
```
POST   /api/orders/checkout   - Process cart checkout
GET    /api/orders            - Get user's order history
GET    /api/orders/:id        - Get specific order details
GET    /api/orders/sales      - Get sales history (seller)
```

### Real-time Chat
```
POST   /api/chat/conversations     - Start new conversation
GET    /api/chat/conversations     - Get user's conversations
GET    /api/chat/conversations/:id - Get conversation details
POST   /api/chat/messages          - Send message (also via Socket.io)
```

### Notifications
```
GET    /api/notifications     - Get user notifications
PUT    /api/notifications/:id/read - Mark notification as read
PUT    /api/notifications/read-all - Mark all as read
```

## 🔌 Socket.io Events

### Client to Server Events
```javascript
// Join conversation room
socket.emit('join_conversation', conversationId);

// Send message
socket.emit('send_message', {
  conversationId: 123,
  content: 'Hello!',
  messageType: 'text' // optional
});

// Typing indicators
socket.emit('typing_start', conversationId);
socket.emit('typing_stop', conversationId);

// Mark messages as read
socket.emit('mark_messages_read', conversationId);
```

### Server to Client Events
```javascript
// New message received
socket.on('new_message', (message) => {
  // Handle new message
});

// User typing
socket.on('user_typing', ({ userId, username }) => {
  // Show typing indicator
});

// User stopped typing
socket.on('user_stop_typing', ({ userId }) => {
  // Hide typing indicator
});

// Messages marked as read
socket.on('messages_read', ({ conversationId, readById }) => {
  // Update message read status
});

// New notification
socket.on('new_notification', (notification) => {
  // Show notification
});

// Connection error
socket.on('error', ({ message }) => {
  // Handle error
});
```

## 🔒 Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

Socket.io connections also require authentication:
```javascript
const socket = io('http://localhost:3001', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

## 🔍 Search & Filtering

The product search endpoint supports multiple parameters:

```
GET /api/products?q=laptop&category=1&minPrice=100&maxPrice=1000&condition=good&sortBy=price&sortOrder=asc&page=1&limit=20
```

Parameters:
- `q` - Search query (searches title and description)
- `category` - Category ID filter
- `minPrice`, `maxPrice` - Price range filter
- `condition` - Product condition filter
- `sortBy` - Sort by 'price', 'date', or 'relevance'
- `sortOrder` - 'asc' or 'desc'
- `page`, `limit` - Pagination

## 📝 Database Schema

The system uses the following main entities:
- **Users** - User accounts with authentication
- **Products** - Product listings with seller info
- **Categories** - Product categorization
- **CartItems** - Shopping cart management
- **Orders & OrderItems** - Purchase tracking
- **Conversations & Messages** - Chat system
- **Notifications** - User notifications

## 🚦 Error Handling

The API uses consistent error response format:
```json
{
  "error": "Error message",
  "details": [] // Optional validation details
}
```

HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request / Validation Error
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## 🎯 Usage Examples

### Frontend Integration Example (JavaScript)

```javascript
// Initialize Socket.io connection
const socket = io('http://localhost:3001', {
  auth: { token: localStorage.getItem('authToken') }
});

// Join conversation
socket.emit('join_conversation', conversationId);

// Send message
socket.emit('send_message', {
  conversationId: 123,
  content: 'Hello, is this item still available?'
});

// Listen for new messages
socket.on('new_message', (message) => {
  displayMessage(message);
});

// API calls
const response = await fetch('/api/products', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const { products } = await response.json();
```

## ⚡ Performance Considerations

- Database indexes for search performance
- Pagination on all list endpoints
- JWT token-based stateless authentication
- Efficient database queries with Prisma
- Connection pooling for database connections
- Real-time event optimization with Socket.io rooms

## 🔐 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- CORS protection
- Helmet security headers
- Authorization checks for all protected routes
- SQL injection protection via Prisma

## 🎉 Ready for Production

This backend is designed as a fully functional prototype that can be extended for production use. To deploy:

1. Set up PostgreSQL database
2. Configure environment variables
3. Run database migrations
4. Deploy to your preferred platform (Heroku, AWS, etc.)
5. Set up SSL/TLS for secure connections
6. Configure proper CORS origins for production domains

## 🤝 Contributing

This is a hackathon prototype built for rapid development. The codebase is organized for easy extension and modification.

## 📄 License

This project is built for educational and hackathon purposes.
