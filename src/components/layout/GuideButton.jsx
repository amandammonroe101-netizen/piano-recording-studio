/* ─────────────────────────────────────────────────────────────
   GuideButton — a header button that runs an interactive,
   step-by-step coach tour for the current page. Each step points at
   a real section of the UI (via a CSS selector), spotlighting it and
   showing a tip card anchored next to it.

   If a step's target isn't on screen (e.g. a panel that only appears
   once a project is open), that step falls back to a centered card so
   the tour never breaks.
   ───────────────────────────────────────────────────────────── */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './GuideButton.css';

const CARD_W = 330;
const MARGIN = 14;
const GAP = 14;

export default function GuideButton({ title, steps = [] }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);             // target element rect (or null)
  const [pos, setPos] = useState({ top: 0, left: 0 }); // tip-card position
  const cardRef = useRef(null);

  const start = () => { setI(0); setOpen(true); };
  const close = () => setOpen(false);
  const next = () => setI((n) => Math.min(n + 1, steps.length - 1));
  const back = () => setI((n) => Math.max(n - 1, 0));

  /* Locate (and scroll to) the current step's target, then track it. */
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const measure = () => {
      const sel = steps[i]?.selector;
      const el = sel ? document.querySelector(sel) : null;
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      } else {
        setRect(null);
      }
    };
    const el = steps[i]?.selector ? document.querySelector(steps[i].selector) : null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    // Let any scroll settle, then measure.
    raf = requestAnimationFrame(() => setTimeout(measure, 180));
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, i, steps]);

  /* Position the tip card next to the target (clamped to the viewport
     so it's never cut off at the top or edges). Centered when no target. */
  useLayoutEffect(() => {
    if (!open) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardH = cardRef.current?.offsetHeight || 220;

    if (!rect) {
      setPos({ top: Math.max(MARGIN, (vh - cardH) / 2), left: Math.max(MARGIN, (vw - CARD_W) / 2) });
      return;
    }
    // Prefer below the target; flip above if it doesn't fit.
    let top = rect.top + rect.height + GAP;
    if (top + cardH > vh - MARGIN) {
      const above = rect.top - cardH - GAP;
      top = above >= MARGIN ? above : Math.max(MARGIN, vh - cardH - MARGIN);
    }
    top = Math.min(Math.max(top, MARGIN), vh - cardH - MARGIN);

    // Align card's left with the target, clamped on-screen.
    let left = rect.left;
    left = Math.min(Math.max(left, MARGIN), vw - CARD_W - MARGIN);

    setPos({ top, left });
  }, [open, rect, i]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') back();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const step = steps[i] || {};
  const isLast = i === steps.length - 1;

  return (
    <>
      <button
        className="guide-btn"
        onClick={start}
        title="Step-by-step directions for this page"
      >
        ❓ Guide
      </button>

      {open && (
        <div className="coach-root">
          {/* Dimmer + spotlight hole over the current target. */}
          {rect ? (
            <div
              className="coach-spotlight"
              style={{
                top: rect.top - 6,
                left: rect.left - 6,
                width: rect.width + 12,
                height: rect.height + 12,
              }}
            />
          ) : (
            <div className="coach-dim" />
          )}

          {/* Tip card. */}
          <div className="coach-card" ref={cardRef} style={{ top: pos.top, left: pos.left, width: CARD_W }}>
            <div className="coach-card-head">
              <span className="coach-card-eyebrow">{title}</span>
              <button className="coach-card-close" onClick={close} aria-label="Close guide">✕</button>
            </div>
            <div className="coach-step-num">Step {i + 1} of {steps.length}</div>
            {step.title && <div className="coach-step-title">{step.title}</div>}
            <div className="coach-step-text">{step.text}</div>

            <div className="coach-actions">
              <button className="coach-btn ghost" onClick={close}>Skip</button>
              <div className="coach-actions-right">
                <button className="coach-btn ghost" onClick={back} disabled={i === 0}>Back</button>
                {isLast ? (
                  <button className="coach-btn primary" onClick={close}>Done</button>
                ) : (
                  <button className="coach-btn primary" onClick={next}>Next</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
