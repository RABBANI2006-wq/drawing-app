# Live Draw – real-time drawing app (MERN + Socket.IO)

## Run
1. Start MongoDB locally (or set `MONGO_URI` in `server/.env` to Atlas). If Mongo isn't reachable the server falls back to in-memory storage.
2. From this folder:
   ```
   npm run install-all
   npm run dev
   ```
3. Open http://localhost:5173 – share the `?room=...` link, open it in another tab/browser and draw.

## How it works
- **Live strokes:** `draw` events are broadcast segment-by-segment while drawing (not stored).
- **Persistence:** on pointer-up the whole stroke is sent via `stroke:end`, saved in MongoDB (`Board` per room) and broadcast as `stroke:add`.
- **Late joiners:** on `join` the server sends `init` with all saved strokes.
- **Undo** removes your own last stroke for everyone; **Clear** wipes the room.
- Coordinates are normalized 0–1, so the drawing is identical on any screen size.
- Live cursors for other users; online-user count per room.

## Structure
```
server/  index.js (Express + Socket.IO), store.js, models/Board.js
client/  src/App.jsx, components/Canvas.jsx, components/Toolbar.jsx
```

## 3D UI/UX
- **three.js background:** floating glossy shapes + particle field with mouse parallax (`client/src/components/Background3D.jsx`).
- **Tilting 3D drawing board** that follows your mouse (pointer mapping uses local coordinates, so drawing stays accurate while tilted).
- **CSS 3D rotating cube logo**, glassmorphism toolbar, pressable 3D buttons, sphere-shaded color swatches, staggered entrance animations.
- Respects `prefers-reduced-motion`.
