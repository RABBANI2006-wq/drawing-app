require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const store = require('./store');

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/boards/:room', async (req, res) => {
  res.json({ room: req.params.room, strokes: await store.getStrokes(req.params.room) });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_URL } });

const sanitizeRoom = (r) => String(r || 'lobby').slice(0, 40).replace(/[^\w-]/g, '');

async function broadcastPresence(room) {
  const sockets = await io.in(room).fetchSockets();
  io.to(room).emit('presence', sockets.length);
}

io.on('connection', (socket) => {
  let room = null;

  socket.on('join', async (roomName) => {
    room = sanitizeRoom(roomName);
    socket.join(room);
    socket.emit('init', await store.getStrokes(room));
    broadcastPresence(room);
  });

  // Live segments while someone is mid-stroke (not persisted)
  socket.on('draw', (seg) => room && socket.to(room).emit('draw', seg));

  // Finished stroke: persist + tell everyone else
  socket.on('stroke:end', async (stroke) => {
    if (!room || !stroke || !Array.isArray(stroke.points)) return;
    await store.addStroke(room, stroke);
    socket.to(room).emit('stroke:add', stroke);
  });

  socket.on('stroke:undo', async (id) => {
    if (!room) return;
    await store.removeStroke(room, id);
    socket.to(room).emit('stroke:remove', id);
  });

  socket.on('clear', async () => {
    if (!room) return;
    await store.clear(room);
    socket.to(room).emit('clear');
  });

  // Live cursors
  socket.on('cursor', (pos) => room && socket.to(room).volatile.emit('cursor', { id: socket.id, ...pos }));

  socket.on('disconnect', () => {
    if (!room) return;
    socket.to(room).emit('cursor:leave', socket.id);
    broadcastPresence(room);
  });
});

store.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/drawing-app').finally(() => {
  server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
