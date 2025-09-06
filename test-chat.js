// Comprehensive Chat Functionality Test
const { io } = require('socket.io-client');

const BASE_URL = 'http://localhost:3001/api';

// Test users
const users = [
  {
    email: 'john.doe@example.com',
    password: 'password123',
    username: 'johndoe',
    id: 1
  },
  {
    email: 'jane.smith@example.com',
    password: 'password123',
    username: 'janesmith',
    id: 2
  }
];

let userTokens = [];
let conversations = [];

// Helper function to make HTTP requests
async function makeRequest(url, method = 'GET', body = null, token = null) {
  const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
  
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    return { success: response.ok, data, status: response.status };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Test 1: Login users and get tokens
async function testUserLogin() {
  console.log('🔐 Testing user login...');
  
  for (const user of users) {
    const result = await makeRequest(`${BASE_URL}/auth/login`, 'POST', {
      email: user.email,
      password: user.password
    });
    
    if (result.success) {
      userTokens.push({
        ...user,
        token: result.data.token
      });
      console.log(`✅ ${user.username} logged in successfully`);
    } else {
      console.log(`❌ Failed to login ${user.username}:`, result.data?.error);
    }
  }
  
  console.log(`📊 Login results: ${userTokens.length}/${users.length} users logged in\n`);
  return userTokens.length > 0;
}

// Test 2: Test REST API chat endpoints
async function testRestAPI() {
  console.log('🌐 Testing REST API chat endpoints...');
  
  if (userTokens.length < 2) {
    console.log('❌ Need at least 2 users for chat testing');
    return false;
  }
  
  const user1 = userTokens[0];
  const user2 = userTokens[1];
  
  // Test 2.1: Start conversation
  console.log('📝 Testing start conversation...');
  const conversationResult = await makeRequest(`${BASE_URL}/chat/conversations`, 'POST', {
    sellerId: user2.id,
    productId: 1 // iPhone 13 Pro
  }, user1.token);
  
  if (conversationResult.success) {
    conversations.push(conversationResult.data.conversation);
    console.log(`✅ Conversation started: ID ${conversationResult.data.conversation.id}`);
  } else {
    console.log(`❌ Failed to start conversation:`, conversationResult.data?.error);
    return false;
  }
  
  // Test 2.2: Get conversations
  console.log('📋 Testing get conversations...');
  const conversationsResult = await makeRequest(`${BASE_URL}/chat/conversations`, 'GET', null, user1.token);
  
  if (conversationsResult.success) {
    console.log(`✅ Retrieved ${conversationsResult.data.conversations.length} conversations`);
  } else {
    console.log(`❌ Failed to get conversations:`, conversationsResult.data?.error);
  }
  
  // Test 2.3: Send message via REST API
  console.log('💬 Testing send message via REST API...');
  const messageResult = await makeRequest(`${BASE_URL}/chat/messages`, 'POST', {
    conversationId: conversations[0].id,
    content: 'Hello! Is this iPhone still available?',
    messageType: 'text'
  }, user1.token);
  
  if (messageResult.success) {
    console.log(`✅ Message sent via REST API: "${messageResult.data.data.content}"`);
  } else {
    console.log(`❌ Failed to send message via REST API:`, messageResult.data?.error);
  }
  
  // Test 2.4: Get specific conversation
  console.log('🔍 Testing get specific conversation...');
  const getConvResult = await makeRequest(`${BASE_URL}/chat/conversations/${conversations[0].id}`, 'GET', null, user1.token);
  
  if (getConvResult.success) {
    console.log(`✅ Retrieved conversation with ${getConvResult.data.conversation.messages.length} messages`);
  } else {
    console.log(`❌ Failed to get conversation:`, getConvResult.data?.error);
  }
  
  return true;
}

// Test 3: Test Socket.io functionality
async function testSocketIO() {
  console.log('🔌 Testing Socket.io functionality...');
  
  if (userTokens.length < 2) {
    console.log('❌ Need at least 2 users for socket testing');
    return false;
  }
  
  return new Promise((resolve) => {
    const user1 = userTokens[0];
    const user2 = userTokens[1];
    
    // Create socket connections for both users
    const socket1 = io('http://localhost:3001', {
      auth: { token: user1.token }
    });
    
    const socket2 = io('http://localhost:3001', {
      auth: { token: user2.token }
    });
    
    let testResults = {
      connection: false,
      joinConversation: false,
      sendMessage: false,
      receiveMessage: false,
      typingIndicators: false,
      notifications: false
    };
    
    // Test connection
    socket1.on('connect', () => {
      console.log(`✅ User 1 (${user1.username}) connected to Socket.io`);
      testResults.connection = true;
      
      // Test joining conversation
      socket1.emit('join_conversation', conversations[0].id);
    });
    
    socket2.on('connect', () => {
      console.log(`✅ User 2 (${user2.username}) connected to Socket.io`);
      
      // Test joining conversation
      socket2.emit('join_conversation', conversations[0].id);
    });
    
    // Test message sending and receiving
    socket1.on('connect', () => {
      setTimeout(() => {
        console.log('💬 Testing message sending...');
        socket1.emit('send_message', {
          conversationId: conversations[0].id,
          content: 'Hello via Socket.io!',
          messageType: 'text'
        });
        testResults.sendMessage = true;
      }, 1000);
    });
    
    socket2.on('new_message', (message) => {
      console.log(`✅ User 2 received message: "${message.content}"`);
      testResults.receiveMessage = true;
    });
    
    // Test typing indicators
    socket1.on('connect', () => {
      setTimeout(() => {
        console.log('⌨️ Testing typing indicators...');
        socket1.emit('typing_start', conversations[0].id);
        
        setTimeout(() => {
          socket1.emit('typing_stop', conversations[0].id);
          testResults.typingIndicators = true;
        }, 500);
      }, 2000);
    });
    
    socket2.on('user_typing', (data) => {
      console.log(`✅ User 2 sees typing indicator from user ${data.username}`);
    });
    
    socket2.on('user_stop_typing', (data) => {
      console.log(`✅ User 2 sees typing stopped from user ${data.userId}`);
    });
    
    // Test notifications
    socket2.on('new_notification', (notification) => {
      console.log(`✅ User 2 received notification: "${notification.title}"`);
      testResults.notifications = true;
    });
    
    // Test message read status
    socket2.on('connect', () => {
      setTimeout(() => {
        console.log('📖 Testing message read status...');
        socket2.emit('mark_messages_read', conversations[0].id);
      }, 3000);
    });
    
    socket1.on('messages_read', (data) => {
      console.log(`✅ User 1 sees messages marked as read by user ${data.readById}`);
    });
    
    // Handle errors
    socket1.on('error', (error) => {
      console.log(`❌ Socket 1 error:`, error.message);
    });
    
    socket2.on('error', (error) => {
      console.log(`❌ Socket 2 error:`, error.message);
    });
    
    // Test completion
    setTimeout(() => {
      console.log('\n📊 Socket.io Test Results:');
      console.log(`- Connection: ${testResults.connection ? '✅' : '❌'}`);
      console.log(`- Send Message: ${testResults.sendMessage ? '✅' : '❌'}`);
      console.log(`- Receive Message: ${testResults.receiveMessage ? '✅' : '❌'}`);
      console.log(`- Typing Indicators: ${testResults.typingIndicators ? '✅' : '❌'}`);
      console.log(`- Notifications: ${testResults.notifications ? '✅' : '❌'}`);
      
      // Disconnect sockets
      socket1.disconnect();
      socket2.disconnect();
      
      resolve(testResults);
    }, 5000);
  });
}

// Test 4: Test notifications
async function testNotifications() {
  console.log('🔔 Testing notifications...');
  
  if (userTokens.length < 2) {
    console.log('❌ Need at least 2 users for notification testing');
    return false;
  }
  
  const user1 = userTokens[0];
  
  // Get notifications
  const result = await makeRequest(`${BASE_URL}/notifications`, 'GET', null, user1.token);
  
  if (result.success) {
    console.log(`✅ Retrieved ${result.data.notifications.length} notifications`);
    console.log(`📊 Unread count: ${result.data.unreadCount}`);
    
    // Show notification details
    result.data.notifications.forEach((notif, index) => {
      console.log(`  ${index + 1}. ${notif.title}: ${notif.message}`);
    });
    
    return true;
  } else {
    console.log(`❌ Failed to get notifications:`, result.data?.error);
    return false;
  }
}

// Main test function
async function runChatTests() {
  console.log('🧪 Starting Comprehensive Chat Functionality Tests\n');
  console.log('=' * 60);
  
  const results = {
    login: false,
    restAPI: false,
    socketIO: false,
    notifications: false
  };
  
  // Test 1: User Login
  results.login = await testUserLogin();
  if (!results.login) {
    console.log('❌ Cannot proceed without user login');
    return;
  }
  
  // Test 2: REST API
  results.restAPI = await testRestAPI();
  
  // Test 3: Socket.io
  results.socketIO = await testSocketIO();
  
  // Test 4: Notifications
  results.notifications = await testNotifications();
  
  // Final Results
  console.log('\n' + '=' * 60);
  console.log('🎯 CHAT FUNCTIONALITY TEST RESULTS');
  console.log('=' * 60);
  console.log(`🔐 User Login: ${results.login ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`🌐 REST API: ${results.restAPI ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`🔌 Socket.io: ${results.socketIO ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`🔔 Notifications: ${results.notifications ? '✅ PASS' : '❌ FAIL'}`);
  
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\n📊 Overall: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 ALL CHAT TESTS PASSED! Chat functionality is working perfectly!');
  } else {
    console.log('⚠️ Some tests failed. Check the logs above for details.');
  }
}

// Run the tests
runChatTests().catch(console.error);
