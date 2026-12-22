// "Are you sure?" as a native <dialog> opened with showModal(): the browser keeps the keyboard inside,
// Escape closes it and the focus returns to the button that opened it. It starts on the safe choice.
// The motion is CSS (.confirm in index.css); the script only says which way the opening button is.
import { useEffect, useId, useRef } from 'react';
import Button from './Button.jsx';

const REACH = 0.12; // how far towards the button the dialog starts, as a part of the distance

export default function ConfirmDialog({ open, title, confirm, keep, busy = false, error = '', onConfirm, onClose, children }) {
  const dialog = useRef(null);
  const safe = useRef(null);
  const id = useId();

  useEffect(() => {
    const el = dialog.current;
    if (!open) return;
    const from = document.activeElement?.getBoundingClientRect();
    if (from) {
      el.style.setProperty('--from-x', `${(from.left + from.width / 2 - window.innerWidth / 2) * REACH}px`);
      el.style.setProperty('--from-y', `${(from.top + from.height / 2 - window.innerHeight / 2) * REACH}px`);
    }
    el.showModal();
    safe.current.querySelector('button').focus();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      el.close();
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}t`}
      aria-describedby={`${id}d`}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault(); // Escape: let React close it, and not while it is saving
        if (!busy) onClose();
      }}
      // The browser closes a dialog by itself on a second Escape: open it again while it is saving,
      // otherwise keep our state in step.
      onClose={() => open && (busy ? dialog.current.showModal() : onClose())}
      onClick={(event) => event.target === event.currentTarget && !busy && onClose()}
      className="confirm on-rice w-[min(28rem,calc(100vw-2rem))] border-2 border-fg bg-surface p-0 text-fg"
    >
      <div className="p-6 sm:p-8">
        <h2 id={`${id}t`} className="font-display text-title leading-tight font-bold break-words">
          {title}
        </h2>
        <p id={`${id}d`} className="mt-3 text-body text-soft">
          {children}
        </p>
        {error && (
          <p role="alert" className="mt-4 font-semibold text-alert">
            {error}
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <span ref={safe}>
            <Button quiet onClick={() => !busy && onClose()}>
              {keep}
            </Button>
          </span>
          <Button busy={busy} onClick={onConfirm}>
            {confirm}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
