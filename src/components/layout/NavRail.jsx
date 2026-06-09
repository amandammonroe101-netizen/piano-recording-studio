/* Minimal app nav for the standalone Piano + Recording Studio app.
   Rendered as a dropdown: a floating trigger that shows the current
   screen and opens a small menu to switch between the two screens. */

import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './NavRail.css';

const LINKS = [
  { path: '/',          label: 'Piano',            emoji: '🎹', color: 'var(--accent-purple)' },
  { path: '/recording', label: 'Recording Studio', emoji: '🎛️', color: 'var(--accent-teal)' },
];

export default function NavRail() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const ref = useRef(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (path) => {
    navigate(path);
    setOpen(false);
  };

  const current = LINKS.find((l) => l.path === location.pathname) || LINKS[0];

  return (
    <div className="prs-nav" ref={ref}>
      <button
        className={`prs-nav-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch screen"
      >
        <span className="prs-nav-trigger-emoji">{current.emoji}</span>
        <span className="prs-nav-trigger-label">{current.label}</span>
        <span className="prs-nav-trigger-caret" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="prs-nav-menu" role="menu">
          {LINKS.map((l) => {
            const active = location.pathname === l.path;
            return (
              <button
                key={l.path}
                role="menuitem"
                className={`prs-nav-item ${active ? 'is-active' : ''}`}
                style={{ '--link-color': l.color }}
                onClick={() => go(l.path)}
              >
                <span className="prs-nav-item-emoji">{l.emoji}</span>
                <span>{l.label}</span>
              </button>
            );
          })}
          <div className="prs-nav-foot">Local · offline · saved on this device</div>
        </div>
      )}
    </div>
  );
}
