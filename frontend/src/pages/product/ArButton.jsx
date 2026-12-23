// "See it on your floor": puts the shoe into the visitor's room at its real size (30 cm).
// Phones open their own AR app with a file made by `cd scripts && npm run ar`:
//   iPhone and iPad: Quick Look reads public/models/ar/<slug>.usdz
//   Android: Google's Scene Viewer reads public/models/ar/<slug>.glb
// Computers have no camera to place things with, so they show a QR code that opens this page on a phone.
// The popover is a native [popover]: the browser puts it in the top layer (above the 3D canvas) and
// closes it with Escape or a click outside. Its motion is plain CSS (.ar-pop in index.css).
// The keyboard goes into it when it opens; when the focus leaves it, it closes, so it never stays over
// the buttons it covers.
import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';

function arKind() {
  const ua = navigator.userAgent;
  // iPads say they are Macs; a Mac has no touch points. Safari on a Mac also knows rel="ar", but
  // there it only opens a 3D preview, so Macs get the QR code.
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (apple && document.createElement('a').relList.supports?.('ar')) return 'quicklook';
  if (/Android/.test(ua)) return 'sceneviewer';
  return matchMedia('(hover: none) and (pointer: coarse)').matches ? 'none' : 'qr';
}

function launch(kind, slug, name) {
  const page = window.location.href;
  if (kind === 'quicklook') {
    // Quick Look opens when a link with rel="ar" holding an image is clicked.
    // allowsContentScaling=0 keeps the shoe at its real size.
    const link = document.createElement('a');
    link.rel = 'ar';
    link.href = `/models/ar/${slug}.usdz#allowsContentScaling=0`;
    link.append(document.createElement('img'));
    link.click();
    return;
  }
  // Android: an "intent" link opens Scene Viewer inside the Google app; without it, the page reloads.
  const params = new URLSearchParams({
    file: new URL(`/models/ar/${slug}.glb`, page).href,
    mode: 'ar_preferred',
    title: `${name}, KADAM`,
    link: page,
    resizable: 'false',
  });
  window.location.href = `intent://arvr.google.com/scene-viewer/1.2?${params}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(page)};end;`;
}

// The QR code as one SVG path: each run of dark squares in a row becomes one rectangle.
function QrCode({ text }) {
  const [code, setCode] = useState(null);
  useEffect(() => {
    let alive = true;
    import('uqr').then(({ encode }) => alive && setCode(encode(text, { ecc: 'M', border: 0 })));
    return () => {
      alive = false;
    };
  }, [text]);
  if (!code) return <div className="aspect-square" />;

  let path = '';
  code.data.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let run = 1;
      while (row[x + run]) run++;
      path += `M${x} ${y}h${run}v1h-${run}z`;
      x += run - 1;
    }
  });
  const quiet = 3; // scanners need an empty border around the code
  return (
    <svg viewBox={`${-quiet} ${-quiet} ${code.size + 2 * quiet} ${code.size + 2 * quiet}`} className="ar-code block aspect-square w-full" shapeRendering="crispEdges" role="img" aria-label="QR code that opens this page">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

const WIDTH = 352; // the popover's width (w-88)
const HEIGHT = 290; // a little more than it needs, to decide between below and above

export default function ArButton({ slug, name }) {
  const [kind] = useState(arKind);
  const [wanted, setWanted] = useState(false);
  const anchor = useRef(null);
  const pop = useRef(null);
  const id = useId();
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  // Before it opens: place it under the button (or above, if there is no room) and let it grow
  // from the button, not from its own centre.
  useEffect(() => {
    const el = pop.current;
    if (!el) return undefined;
    const place = (event) => {
      if (event.newState !== 'open') return;
      setWanted(true);
      const box = anchor.current.getBoundingClientRect();
      const left = Math.min(Math.max(box.left, 16), window.innerWidth - WIDTH - 16);
      const below = window.innerHeight - box.bottom > HEIGHT;
      Object.assign(el.style, {
        left: `${left}px`,
        top: below ? `${box.bottom + 10}px` : 'auto',
        bottom: below ? 'auto' : `${window.innerHeight - box.top + 10}px`,
        transformOrigin: `${box.left + box.width / 2 - left}px ${below ? '0' : '100%'}`,
      });
      el.toggleAttribute('data-above', !below);
    };
    const moveFocus = (event) => {
      if (event.newState === 'open') el.focus({ preventScroll: true });
      else if (document.activeElement === document.body) anchor.current?.querySelector('button').focus({ preventScroll: true });
    };
    // Its button is inside `anchor` too: a click there is left to the browser, which closes it.
    const leave = ({ relatedTarget }) => {
      if (relatedTarget && !anchor.current.contains(relatedTarget) && el.matches(':popover-open')) el.hidePopover();
    };
    // Shift+Tab would go back to the button and leave the popover open over the page: close it instead.
    const back = (event) => {
      if (event.key !== 'Tab' || !event.shiftKey || event.target !== el) return;
      event.preventDefault();
      el.hidePopover();
      anchor.current.querySelector('button').focus({ preventScroll: true });
    };
    el.addEventListener('keydown', back);
    el.addEventListener('beforetoggle', place);
    el.addEventListener('toggle', moveFocus);
    el.addEventListener('focusout', leave);
    return () => {
      el.removeEventListener('keydown', back);
      el.removeEventListener('beforetoggle', place);
      el.removeEventListener('toggle', moveFocus);
      el.removeEventListener('focusout', leave);
    };
  }, []);

  const phone = kind === 'quicklook' || kind === 'sceneviewer';

  return (
    <span ref={anchor} className="inline-block">
      <Button
        quiet
        className="max-sm:text-caption short:text-caption"
        {...(phone ? { onClick: () => launch(kind, slug, name) } : { popoverTarget: id })}
        onPointerEnter={() => setWanted(true)}
      >
        See it on your floor
      </Button>
      {!phone && (
        <div ref={pop} id={id} popover="auto" role="dialog" tabIndex={-1} className="ar-pop fixed w-88 max-w-[calc(100vw-2rem)] overflow-visible border-0 bg-transparent p-0 drop-shadow-lift" aria-labelledby={`${id}-title`}>
          <div className="stepped on-rice bg-surface p-5 text-fg [--notch:12px]">
            {kind === 'qr' ? (
              <>
                <p id={`${id}-title`} className="font-display text-title leading-tight font-extrabold">
                  Scan to place it
                </p>
                <div className="mt-3 grid grid-cols-[7.5rem_1fr] items-start gap-4">
                  <div className="-m-1.5 text-fg">{wanted && <QrCode text={window.location.href} />}</div>
                  <div className="text-caption text-soft">
                    <p>The shoe lands in your room at its real size: 30&nbsp;cm from toe to heel.</p>
                    <p className="mt-2">Works in Safari on iPhone and Chrome on Android.</p>
                  </div>
                </div>
                {local && <p className="mt-2 text-caption font-semibold text-mark">This code points to localhost. Run npm run phone and open its Network address.</p>}
              </>
            ) : (
              <>
                <p id={`${id}-title`} className="font-display text-title leading-tight font-extrabold">
                  AR needs another browser
                </p>
                <p className="mt-2 text-caption text-soft">Open this page in Safari on iPhone or Chrome on Android to see the shoe in your room.</p>
              </>
            )}
          </div>
        </div>
      )}
    </span>
  );
}
