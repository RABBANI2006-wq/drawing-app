const COLORS = ['#111827', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

export default function Toolbar({ tool, setTool, color, setColor, size, setSize, onUndo, onClear, onDownload }) {
  return (
    <div className="toolbar glass">
      <div className="group">
        <button className={`btn3d ${tool === 'pen' ? 'active' : ''}`} onClick={() => setTool('pen')}>✏️ Pen</button>
        <button className={`btn3d ${tool === 'eraser' ? 'active' : ''}`} onClick={() => setTool('eraser')}>🧽 Eraser</button>
      </div>
      <div className="group">
        {COLORS.map((c) => (
          <button
            key={c}
            className={`swatch ${color === c && tool === 'pen' ? 'active' : ''}`}
            style={{ '--c': c }}
            onClick={() => { setColor(c); setTool('pen'); }}
            aria-label={c}
          />
        ))}
        <input type="color" value={color} onChange={(e) => { setColor(e.target.value); setTool('pen'); }} />
      </div>
      <div className="group">
        <label>Size {size}</label>
        <input type="range" min="1" max="40" value={size} onChange={(e) => setSize(+e.target.value)} />
      </div>
      <div className="group">
        <button className="btn3d" onClick={onUndo}>↩️ Undo</button>
        <button className="btn3d" onClick={onClear}>🗑️ Clear</button>
        <button className="btn3d" onClick={onDownload}>⬇️ PNG</button>
      </div>
    </div>
  );
}
