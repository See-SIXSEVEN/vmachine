/**
 * Smart Vending Machine Logic Simulator - Express & Socket.IO Server
 */

const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const setupSocketIO = require('./server/socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Serve static assets from public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/host', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'host.html'));
});

app.get('/student', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'student.html'));
});

// Setup Socket.IO real-time handlers
setupSocketIO(io);

// Start Server
server.listen(PORT, () => {
  console.log('====================================================');
  console.log(`🤖 Smart Vending Machine Logic Simulator Running`);
  console.log(`🌐 Local Host URL: http://localhost:${PORT}`);
  console.log(`👨‍🏫 Teacher Host Dashboard: http://localhost:${PORT}/host`);
  console.log(`📱 Student Mobile Interface: http://localhost:${PORT}/student`);
  console.log('====================================================');
});
