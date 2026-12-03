import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { socket } from '../socket';

export const W = 1280;
export const H = 720;

function drawSegment(ctx, a, b, color, size) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x * W, a.y * H);
  ctx.lineTo(b.x * W, b.y * H);
  ctx.stroke();
}

function drawStroke(ctx, s) {
  if (s.points.length === 1) {
    const p = s.points[0];
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(p.x * W, p.y * H, s.size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (let i = 1; i < s.points.length; i++) drawSegment(ctx, s.points[i - 1], s.points[i], s.color, s.size);
}

const Canvas = forwardRef(function Canvas({ room, tool, color, size }, ref) {
  const canvasRef = useRef(null);
  const strokes = useRef([]); // all committed strokes
  const current = useRef(null); // stroke being drawn locally
  const [cursors, setCursors] = useState({});

  const ctx = () => canvasRef.current.getContext('2d');

  const redraw = () => {
    const c = ctx();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    strokes.current.forEach((s) => drawStroke(c, s));
  };

  useImperativeHandle(ref, () => ({
    undo() {
      const mine = [...strokes.current].reverse().find((s) => s.userId === socket.id);
      if (!mine) return;
      strokes.current = strokes.current.filter((s) => s.id !== mine.id);
      redraw();
      socket.emit('stroke:undo', mine.id);
    },
    clear() {
      strokes.current = [];
      redraw();
      socket.emit('clear');
    },
    download() {
      const a = document.createElement('a');
      a.download = `drawing-${room}.png`;
      a.href = canvasRef.current.toDataURL('image/png');
      a.click();
    },
  }));

  // socket wiring
  useEffect(() => {
    redraw();
    const live = {}; // in-progress remote strokes: id -> last point

    socket.on('init', (list) => { strokes.current = list; redraw(); });
    socket.on('draw', ({ id, from, to, color: c, size: s }) => {
      drawSegment(ctx(), from, to, c, s);
      live[id] = to;
    });
    socket.on('stroke:add', (stroke) => {
      strokes.current.push(stroke);
      redraw();
    });
    socket.on('stroke:remove', (id) => {
      strokes.current = strokes.current.filter((s) => s.id !== id);
      redraw();
    });
    socket.on('clear', () => { strokes.current = []; redraw(); });
    socket.on('cursor', ({ id, x, y }) => setCursors((c) => ({ ...c, [id]: { x, y } })));
    socket.on('cursor:leave', (id) => setCursors((c) => { const n = { ...c }; delete n[id]; return n; }));

    return () => {
      ['init', 'draw', 'stroke:add', 'stroke:remove', 'clear', 'cursor', 'cursor:leave'].forEach((e) => socket.off(e));
    };
    // eslint-disable-next-line
  }, []);

  // offsetX/Y are in the canvas's own coordinate space, so they stay correct even when the stage is 3D-tilted
  const getPoint = (e) => {
    const c = canvasRef.current;
    const clamp = (v) => Math.min(1, Math.max(0, v));
    return { x: clamp(e.nativeEvent.offsetX / c.clientWidth), y: clamp(e.nativeEvent.offsetY / c.clientHeight) };
  };

  const strokeColor = () => (tool === 'eraser' ? '#ffffff' : color);
  const strokeSize = () => (tool === 'eraser' ? size * 3 : size);

  const onDown = (e) => {
    canvasRef.current.setPointerCapture(e.pointerId);
    const p = getPoint(e);
    current.current = {
      id: `${socket.id}-${Date.now()}`,
      userId: socket.id,
      tool,
      color: strokeColor(),
      size: strokeSize(),
      points: [p],
    };
    drawStroke(ctx(), current.current); // dot for single clicks
  };

  const onMove = (e) => {
    const p = getPoint(e);
    socket.volatile.emit('cursor', p);
    const s = current.current;
    if (!s) return;
    const last = s.points[s.points.length - 1];
    s.points.push(p);
    drawSegment(ctx(), last, p, s.color, s.size);
    socket.emit('draw', { id: s.id, from: last, to: p, color: s.color, size: s.size });
  };

  const onUp = () => {
    const s = current.current;
    if (!s) return;
    current.current = null;
    strokes.current.push(s);
    socket.emit('stroke:end', s);
  };

  return (
    <div className="stage">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      {Object.entries(cursors).map(([id, c]) => (
        <span key={id} className="cursor" style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }} />
      ))}
    </div>
  );
});

export default Canvas;
