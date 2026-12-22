// "Copy link" for a saved design (/d/<shareId>). The clipboard is missing on plain-http pages (a
// phone test on the home Wi-Fi) and can be refused: then the link appears in a field, already
// selected, to be copied by hand. `field`: show that field from the start. `name`: what the link is
// for, said to screen readers, so that several "Copy link" buttons can be told apart.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Button from './Button.jsx';

export default function ShareLink({ shareId, field = false, label = 'Copy link', name, className = '' }) {
  const input = useRef(null);
  const [state, setState] = useState(null); // null, 'done' or 'failed'
  const url = `${window.location.origin}/d/${shareId}`;

  useEffect(() => {
    if (state !== 'done') return;
    const later = setTimeout(() => setState(null), 2400);
    return () => clearTimeout(later);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setState('done');
    } catch {
      // Selected here, not in an effect: a second failed click must select it again.
      flushSync(() => setState('failed'));
      input.current.focus();
      input.current.select();
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${className}`}>
      {(field || state === 'failed') && (
        <input
          ref={input}
          readOnly
          value={url}
          aria-label={name ? `Share link for ${name}` : 'Share link'}
          onFocus={(e) => e.target.select()}
          className="h-11 w-full min-w-0 border-2 border-fg bg-surface px-3 text-caption text-fg"
        />
      )}
      <Button quiet onClick={copy}>
        <span className="block overflow-hidden">
          <span key={state ?? 'idle'} className={`block ${state ? 'count-in-up' : ''}`}>
            {state === 'done' ? 'Link copied' : state === 'failed' ? 'Copy the selected link' : label}
            {name && <span className="sr-only"> for {name}</span>}
          </span>
        </span>
      </Button>
      <span className="sr-only" role="status">
        {state === 'done' ? 'Link copied.' : state === 'failed' ? 'Could not copy. The link is selected: copy it by hand.' : ''}
      </span>
    </div>
  );
}
