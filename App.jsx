import { useEffect, useRef, useState } from 'react';
import { socket } from './socket';
import Canvas from './components/Canvas.jsx';
import Toolbar from './components/Toolbar.jsx';
import Background3D from './components/Background3D.jsx';

function getRoom() {
  const params = new URLSearchParams(window.location.search);
  let room = params.get('room');
  if (!room) {
    room = Math.random().toString(36).slice(2, 8);
    params.set('room', room);
    window.history.replaceState(null, '', `?${params.toString()}`);
  }
  return room;
}

export default function App() {
  const [room] = useState(getRoom);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState(1);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#111827');
  const [size, setSize] = useState(4);
  const [copied, setCopied] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const canvas = useRef(null);

  useEffect(() => {
    socket.on('connect', () => { setConnected(true); socket.emit('join', room); });
    socket.on('disconnect', () => setConnected(false));
    socket.on('presence', setOnline);
    socket.connect();
    return () => { socket.off('connect'); socket.off('disconnect'); socket.off('presence'); socket.disconnect(); };
  }, [room]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // subtle 3D tilt of the drawing board following the mouse
  const onTilt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: -py * 8, y: px * 10 });
  };

  return (
    <>
      <Background3D />
      <div className="app">
        <header className="rise" style={{ animationDelay: '0s' }}>
          <div className="brand">
            <div className="cube">
              <i className="f front" /><i className="f back" /><i className="f left" />
              <i className="f right" /><i className="f top" /><i className="f bottom" />
            </div>
            <h1>Live&nbsp;Draw</h1>
          </div>
          <div className="meta">
            <span className={`dot ${connected ? 'on' : ''}`} /> {connected ? 'Connected' : 'Connecting…'}
            <span className="pill">👥 {online}</span>
            <span className="pill">room: {room}</span>
            <button className="btn3d" onClick={copyLink}>{copied ? 'Copied!' : '🔗 Share link'}</button>
          </div>
        </header>

        <div className="rise" style={{ animationDelay: '.15s' }}>
          <Toolbar
            {...{ tool, setTool, color, setColor, size, setSize }}
            onUndo={() => canvas.current.undo()}
            onClear={() => canvas.current.clear()}
            onDownload={() => canvas.current.download()}
          />
        </div>

        <div
          className="tilt rise"
          style={{ animationDelay: '.3s' }}
          onMouseMove={onTilt}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div className="tilt-inner" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}>
            <Canvas ref={canvas} room={room} tool={tool} color={color} size={size} />
          </div>
        </div>
      </div>
    </>
  );
}
