import { useRef } from 'react';
import { Link } from 'react-router';
import { useMagnetic } from '../../motion/usePointerMotion.js';

// The main button. It takes its colours from the surface it sits on (on-rice, on-night, ...).
// `to` opens a page of this site; `href` is for files and other sites.
// `quiet` is the second choice beside it: text with an underline that redraws itself.
// Three layers, so nothing fights: GSAP pulls the outer one towards the pointer,
// CSS lifts the middle one, and CSS rolls the label inside.
// `busy`: the button is sending something. It stays at full strength (a dimmed button reads as
// "not allowed"), ignores clicks, and three small steps climb at its right edge until the answer comes.
export default function Button({ to, href, quiet, busy = false, children, className = '', onClick, ...props }) {
  const ref = useRef(null);
  useMagnetic(ref, 0.25);
  const Tag = to ? Link : href ? 'a' : 'button';

  return (
    <Tag
      ref={ref}
      {...(to ? { to } : href ? { href } : { type: 'button' })}
      {...props}
      {...(busy && { 'aria-busy': true, 'aria-disabled': true })}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      className={`group inline-block cursor-pointer text-body font-bold disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {quiet ? (
        <span className="relative block py-3">
          {children}
          <span className="absolute inset-x-0 bottom-2 h-0.5 origin-right bg-current transition-transform duration-300 ease-push group-hover:scale-x-0 motion-reduce:transition-none" />
          <span className="absolute inset-x-0 bottom-2 h-0.5 origin-left scale-x-0 bg-mark transition-transform delay-150 duration-300 ease-push group-hover:scale-x-100 motion-reduce:transition-none" />
        </span>
      ) : (
        <span className={`stepped relative block bg-accent px-8 pt-4.5 pb-3.5 text-on-accent transition-transform duration-300 ease-spring group-hover:-translate-y-1 group-active:translate-y-0.5 group-active:duration-150 group-disabled:translate-y-0 motion-reduce:transition-none ${busy ? 'pr-12' : ''}`}>
          <span className="relative block overflow-hidden">
            <span className="block transition-transform duration-500 ease-stride group-hover:-translate-y-full motion-reduce:transform-none">{children}</span>
            <span aria-hidden="true" className="absolute inset-0 translate-y-full transition-transform duration-500 ease-stride group-hover:translate-y-0 motion-reduce:hidden">
              {children}
            </span>
          </span>
          {busy && (
            <span aria-hidden="true" className="steps-wait absolute top-1/2 right-5 flex h-3 -translate-y-1/2 items-end gap-px">
              {[4, 8, 12].map((h) => (
                <span key={h} className="block w-1 bg-current" style={{ height: h }} />
              ))}
            </span>
          )}
        </span>
      )}
    </Tag>
  );
}
