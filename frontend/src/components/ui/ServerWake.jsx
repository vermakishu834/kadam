// A small indigo notice that says the free server is waking up. It shows only while a visitor's call
// is actually waiting for it (a quiet warm-up on the home page never shows it), says "Ready." for a
// moment when the server answers, then leaves. Motion is CSS (index.css, .wake-note), so the shell
// downloads nothing extra for it. It steps aside while the focused control lies under it (WCAG 2.4.11);
// the words for screen readers stay.
import { useEffect, useRef, useState } from 'react';
import { useServer } from '../../lib/wake.js';

const STEPS = [6, 12, 18]; // heights of the three steps, like the logo's stair

export default function ServerWake() {
  const { status, waiting } = useServer();
  const waitingNow = status === 'waking' && waiting > 0;
  const [ready, setReady] = useState(false);
  const wasShown = useRef(false);

  useEffect(() => {
    if (waitingNow) {
      wasShown.current = true;
      return;
    }
    if (status === 'up' && wasShown.current) {
      wasShown.current = false;
      setReady(true);
      const hide = setTimeout(() => setReady(false), 1600);
      return () => clearTimeout(hide);
    }
  }, [waitingNow, status]);

  const show = waitingNow || ready;
  const awake = ready || status === 'up'; // keeps "Ready." on the notice while it slides away
  const message = awake ? 'Ready.' : 'Waking the server. Up to a minute.';

  // Would the note hide the control that has the focus? Its resting place is read from offset*,
  // which the slide (a transform) does not change.
  const note = useRef(null);
  const [covering, setCovering] = useState(false);
  useEffect(() => {
    if (!show) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { offsetLeft: left, offsetTop: top, offsetWidth, offsetHeight } = note.current;
        const focused = document.activeElement;
        const box = focused !== document.body && focused?.getBoundingClientRect();
        const air = 8; // the focus ring
        setCovering(Boolean(box) && box.right > left - air && box.left < left + offsetWidth + air && box.bottom > top - air && box.top < top + offsetHeight + air);
      });
    };
    check();
    const events = ['focusin', 'focusout', 'scroll', 'resize'];
    events.forEach((name) => addEventListener(name, check, { capture: true, passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((name) => removeEventListener(name, check, { capture: true }));
    };
  }, [show]);

  return (
    <>
      {/* Screen readers hear the words when they change; the visible notice is drawn for the eyes. */}
      <p role="status" className="sr-only">
        {show ? message : ''}
      </p>
      <div
        ref={note}
        aria-hidden="true"
        data-show={show && !covering ? '' : undefined}
        data-ready={ready ? '' : undefined}
        className="wake-note on-indigo stepped pointer-events-none fixed inset-x-3 top-3 z-40 flex items-center gap-4 bg-surface px-5 py-4 [--notch:10px] sm:inset-x-auto sm:top-auto sm:bottom-6 sm:left-6 sm:max-w-sm"
      >
        <span className="flex h-[18px] shrink-0 items-end gap-0.5">
          {STEPS.map((h) => (
            <span key={h} className="wake-step block w-2 bg-saffron" style={{ height: h }} />
          ))}
        </span>
        <span className="text-caption">
          {awake ? (
            <span className="font-bold">Ready.</span>
          ) : (
            <>
              <span className="block font-bold">Waking the server…</span>
              <span className="block text-soft">This demo runs on free hosting that sleeps when nobody visits. Up to a minute.</span>
            </>
          )}
        </span>
      </div>
    </>
  );
}
