// server.js
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

// simple in-memory users map: socketId -> username
const users = new Map();

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  socket.on('join', (username) => {
    users.set(socket.id, username || `User-${socket.id.slice(0,4)}`);
    socket.broadcast.emit('system', `${users.get(socket.id)} joined`);
  });

  socket.on('typing', (isTyping) => {
    const name = users.get(socket.id) || 'Someone';
    socket.broadcast.emit('typing', { name, isTyping });
  });

  socket.on('message', (msg) => {
    const name = users.get(socket.id) || 'Anonymous';
    const payload = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2,8),
      user: name,
      text: msg.text,
      time: new Date().toISOString(),
      color: msg.color || null
    };
    io.emit('message', payload);
  });

  socket.on('disconnect', () => {
    const name = users.get(socket.id);
    if (name) {
      socket.broadcast.emit('system', `${name} left`);
    }
    users.delete(socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
