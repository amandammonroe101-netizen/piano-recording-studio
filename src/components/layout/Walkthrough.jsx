/* ─────────────────────────────────────────────────────────────
   Walkthrough — a one-time, step-through welcome guide shown the
   first time the app is opened on a device.

   "First time per device" is tracked with localStorage (the flag is
   never synced anywhere — this app is fully offline and per-machine),
   so opening the app on another computer shows the walkthrough again
   there, exactly once.
   ───────────────────────────────────────────────────────────── */

import { useEffect, useState } from 'react';
import './Walkthrough.css';

const ONBOARD_KEY = 'prs:onboarded:v1';

const STEPS = [
  {
    emoji: '🎹',
    title: 'Welcome to Piano & Recording Studio',
    text: 'A fully offline desktop studio. Everything you make is saved to a local database on this computer — no account, no internet needed. This quick tour shows you around.',
  },
  {
    emoji: '🎛️',
    title: 'Two screens, one dropdown',
    text: 'Use the dropdown at the top-left to switch between the Piano and the Recording Studio. You can jump between them at any time.',
  },
  {
    emoji: '🎙️',
    title: 'Play & record on the Piano',
    text: 'Pick a voice, play with your mouse or computer keys, then record a take. Every take is saved automatically and can be added to a song — or sent straight into a Recording Studio project as a track.',
  },
  {
    emoji: '🎚️',
    title: 'Layer & mix in the Recording Studio',
    text: 'Create a project, add tracks, record overdubs to a tempo grid, edit and trim clips, add effects, then mix down to a single audio file.',
  },
  {
    emoji: '❓',
    title: 'Need a refresher?',
    text: 'Each screen has a “Guide” button in the top-right with step-by-step directions for that page. You can reopen them any time. That’s it — enjoy!',
  },
];

export default function Walkthrough() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  // Show only on first launch for this device.
  useEffect(() => {
    let seen = null;
    try { seen = localStorage.getItem(ONBOARD_KEY); } catch { /* ignore */ }
    if (!seen) setOpen(true);
  }, []);

  const finish = () => {
    try { localStorage.setItem(ONBOARD_KEY, new Date().toISOString()); } catch { /* ignore */ }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') finish();
      else if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, STEPS.length - 1));
      else if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const step = STEPS[i];
  const isLast = i === STEPS.length - 1;
  const isFirst = i === 0;

  return (
    <div className="wt-overlay">
      <div className="wt-card" role="dialog" aria-modal="true" aria-label="Welcome tour">
        <button className="wt-skip" onClick={finish}>Skip</button>

        <div className="wt-emoji" aria-hidden="true">{step.emoji}</div>
        <h2 className="wt-title">{step.title}</h2>
        <p className="wt-text">{step.text}</p>

        <div className="wt-dots" aria-hidden="true">
          {STEPS.map((_, n) => (
            <span
              key={n}
              className={`wt-dot ${n === i ? 'is-on' : ''}`}
              onClick={() => setI(n)}
            />
          ))}
        </div>

        <div className="wt-actions">
          <button
            className="wt-btn ghost"
            onClick={() => setI((n) => Math.max(n - 1, 0))}
            disabled={isFirst}
          >
            Back
          </button>
          <span className="wt-count">{i + 1} / {STEPS.length}</span>
          {isLast ? (
            <button className="wt-btn primary" onClick={finish}>Get started</button>
          ) : (
            <button className="wt-btn primary" onClick={() => setI((n) => Math.min(n + 1, STEPS.length - 1))}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
