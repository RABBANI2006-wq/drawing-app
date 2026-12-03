const mongoose = require('mongoose');
const Board = require('./models/Board');

// Falls back to in-memory storage if MongoDB isn't reachable, so the app still runs.
const memory = new Map();
let useMongo = false;

async function connect(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    useMongo = true;
    console.log('MongoDB connected');
  } catch (err) {
    console.warn('MongoDB unavailable, using in-memory store:', err.message);
  }
}

async function getStrokes(room) {
  if (!useMongo) return memory.get(room) || [];
  const board = await Board.findOne({ room }).lean();
  return board ? board.strokes : [];
}

async function addStroke(room, stroke) {
  if (!useMongo) {
    const list = memory.get(room) || [];
    list.push(stroke);
    memory.set(room, list);
    return;
  }
  await Board.updateOne({ room }, { $push: { strokes: stroke } }, { upsert: true });
}

async function removeStroke(room, id) {
  if (!useMongo) {
    memory.set(room, (memory.get(room) || []).filter((s) => s.id !== id));
    return;
  }
  await Board.updateOne({ room }, { $pull: { strokes: { id } } });
}

async function clear(room) {
  if (!useMongo) return memory.set(room, []);
  await Board.updateOne({ room }, { $set: { strokes: [] } }, { upsert: true });
}

module.exports = { connect, getStrokes, addStroke, removeStroke, clear };
