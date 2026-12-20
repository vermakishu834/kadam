// The night story without 3D or without motion: the same shots as pictures.
import { useRef } from 'react';
import { gsap, useGSAP } from '../../motion/gsap.js';
import { OPENING, SHOTS } from './shots.js';

export default function StoryStills() {
  const root = useRef(null);

  // Only a soft fade, so it also suits visitors who asked for less motion.
  useGSAP(
    () => {
      gsap.utils.toArray('.still').forEach((still) => gsap.from(still, { autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: still, start: 'top 85%', once: true } }));
    },
    { scope: root },
  );

  return (
    <section ref={root} className="on-night bg-surface px-gutter py-section" aria-label="The shoe at night">
      <p lang="hi" className="font-display text-title font-bold text-mark">
        {OPENING.hindi}
      </p>
      <h2 className="font-display text-display font-extrabold">{OPENING.title}</h2>
      <ul className="mt-12 grid gap-x-10 gap-y-16 md:grid-cols-2">
        {SHOTS.map(({ id, hindi, title, text }) => (
          <li key={id} className="still">
            <img src={`/story/${id}.webp`} width="720" height="540" alt="" loading="lazy" className="w-full" />
            <p lang="hi" className="mt-4 font-display text-lead font-bold text-mark">
              {hindi}
            </p>
            <h3 className="font-display text-title font-bold">{title}</h3>
            <p className="mt-1 max-w-md text-soft">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
