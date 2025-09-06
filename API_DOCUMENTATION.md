# EcoFinds Backend API Documentation

## Base URL
```
http://localhost:3001/api
```

## Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 🔐 Authentication Endpoints

### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "username": "johndoe",
  "fullName": "John Doe",
  "phone": "+1234567890",
  "address": "123 Main St"
}
```

### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Get User Profile
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Update User Profile
```http
PUT /api/auth/me
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "newusername",
  "fullName": "New Name",
  "phone": "+1234567890",
  "address": "456 New St"
}
```

---

## 📦 Product Management

### Create Product
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "iPhone 13 Pro",
  "description": "Excellent condition, barely used",
  "price": 800,
  "categoryId": 1,
  "condition": "like_new",
  "imageUrls": ["https://example.com/image1.jpg"]
}
```

### Get All Products (with search/filters)
```http
GET /api/products?q=laptop&category=1&minPrice=100&maxPrice=1000&condition=good&sortBy=price&sortOrder=asc&page=1&limit=20
```

**Query Parameters:**
- `q` - Search query (searches title and description)
- `category` - Category ID filter
- `minPrice`, `maxPrice` - Price range filter
- `condition` - Product condition (new, like_new, good, fair, poor)
- `sortBy` - Sort by 'price', 'date', or 'relevance'
- `sortOrder` - 'asc' or 'desc'
- `page`, `limit` - Pagination

### Get Single Product
```http
GET /api/products/:id
```

### Update Product
```http
PUT /api/products/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "price": 750
}
```

### Delete Product
```http
DELETE /api/products/:id
Authorization: Bearer <token>
```

### Get User's Products
```http
GET /api/products/my-products?page=1&limit=20
Authorization: Bearer <token>
```

---

## 🏷️ Categories

### Get All Categories
```http
GET /api/categories
```

---

## 🛒 Shopping Cart

### Add Item to Cart
```http
POST /api/cart/add
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": 1,
  "quantity": 2
}
```

### Get Cart Items
```http
GET /api/cart
Authorization: Bearer <token>
```

### Update Cart Item Quantity
```http
PUT /api/cart/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "quantity": 3
}
```

### Remove Item from Cart
```http
DELETE /api/cart/:id
Authorization: Bearer <token>
```

### Clear Entire Cart
```http
DELETE /api/cart
Authorization: Bearer <token>
```

---

## 📋 Orders

### Checkout Cart
```http
POST /api/orders/checkout
Authorization: Bearer <token>
Content-Type: application/json

{
  "shippingAddress": "123 Delivery St, City, State"
}
```

### Get User's Orders
```http
GET /api/orders?page=1&limit=20
Authorization: Bearer <token>
```

### Get Specific Order
```http
GET /api/orders/:id
Authorization: Bearer <token>
```

### Get Sales History (for sellers)
```http
GET /api/orders/sales?page=1&limit=20
Authorization: Bearer <token>
```

---

## 💬 Real-time Chat

### Start New Conversation
```http
POST /api/chat/conversations
Authorization: Bearer <token>
Content-Type: application/json

{
  "sellerId": 2,
  "productId": 1
}
```

### Get User's Conversations
```http
GET /api/chat/conversations
Authorization: Bearer <token>
```

### Get Specific Conversation
```http
GET /api/chat/conversations/:id
Authorization: Bearer <token>
```

### Send Message (REST API)


```http
POST /api/chat/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "conversationId": 1,
  "content": "Hello, is this item still available?",
  "messageType": "text"
}
```

---

## 🔔 Notifications

### Get User Notifications
```http
GET /api/notifications?page=1&limit=20
Authorization: Bearer <token>
```

### Mark Notification as Read
```http
PUT /api/notifications/:id/read
Authorization: Bearer <token>
```

### Mark All Notifications as Read
```http
PUT /api/notifications/read-all
Authorization: Bearer <token>
```

---

## 🔌 Socket.io Events

### Connection
```javascript
const socket = io('http://localhost:3001', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

### Client to Server Events

#### Join Conversation Room
```javascript
socket.emit('join_conversation', conversationId);
```

#### Send Message
```javascript
socket.emit('send_message', {
  conversationId: 123,
  content: 'Hello!',
  messageType: 'text' // optional: 'text', 'image', 'offer'
});
```

#### Typing Indicators
```javascript
socket.emit('typing_start', conversationId);
socket.emit('typing_stop', conversationId);
```

#### Mark Messages as Read
```javascript
socket.emit('mark_messages_read', conversationId);
```

### Server to Client Events

#### New Message
```javascript
socket.on('new_message', (message) => {
  console.log('New message:', message);
  // message structure:
  // {
  //   id: 123,
  //   conversationId: 1,
  //   senderId: 2,
  //   content: 'Hello!',
  //   messageType: 'text',
  //   isRead: false,
  //   createdAt: '2025-09-06T05:37:27.357Z',
  //   sender: { id: 2, username: 'johndoe' }
  // }
});
```

#### User Typing
```javascript
socket.on('user_typing', ({ userId, username }) => {
  console.log(`${username} is typing...`);
});
```

#### User Stopped Typing
```javascript
socket.on('user_stop_typing', ({ userId }) => {
  console.log('User stopped typing');
});
```

#### Messages Marked as Read
```javascript
socket.on('messages_read', ({ conversationId, readById }) => {
  console.log('Messages marked as read');
});
```

#### New Notification
```javascript
socket.on('new_notification', (notification) => {
  console.log('New notification:', notification);
  // notification structure:
  // {
  //   title: 'New Message',
  //   message: 'johndoe sent you a message about "iPhone 13 Pro"',
  //   type: 'message',
  //   conversationId: 1
  // }
});
```

#### Connection Error
```javascript
socket.on('error', ({ message }) => {
  console.error('Socket error:', message);
});
```

---

## 📊 Response Formats

### Success Response
```json
{
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response
```json
{
  "error": "Error message",
  "details": [] // Optional validation details
}
```

### Pagination Response
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## 🚦 HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request / Validation Error
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

---

## 🧪 Testing the API

### Health Check
```bash
curl http://localhost:3001/api/health
```

### Test Categories
```bash
curl http://localhost:3001/api/categories
```

### Test Socket.io Connection
```javascript
// In browser console or Node.js
const io = require('socket.io-client');
const socket = io('http://localhost:3001', {
  auth: { token: 'your-jwt-token' }
});

socket.on('connect', () => {
  console.log('Connected to Socket.io server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from Socket.io server');
});
```
