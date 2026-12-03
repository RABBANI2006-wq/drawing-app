const mongoose = require('mongoose');

// One document per room. Each stroke: { id, userId, tool, color, size, points:[{x,y}] }
// Coordinates are normalized (0..1) so every screen size renders the same drawing.
const boardSchema = new mongoose.Schema(
  {
    room: { type: String, required: true, unique: true, index: true },
    strokes: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Board', boardSchema);
