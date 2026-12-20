// The page part of the night story. The 3D part is in story.js.
import { OPENING } from './shots.js';

// The night rises in these three columns, the right one first. They overlap by 1px so no seam shows.
const COLUMNS = ['left-[66%] w-[34%]', 'left-[33%] w-[calc(33%+1px)]', 'left-0 w-[calc(33%+1px)]'];

export default function Story() {
  return (
    <section className="on-night pointer-events-none absolute inset-0" aria-label="The shoe at night">
      <div className="absolute inset-0" aria-hidden="true">
        {COLUMNS.map((column) => (
          <div key={column} className={`night-column absolute inset-y-0 bg-surface ${column}`} />
        ))}
      </div>
      <div className="night-title relative px-gutter pt-[14svh] md:pt-[24svh]">
        <p lang="hi" className="font-display text-title font-bold text-mark">
          {OPENING.hindi}
        </p>
        <h2 className="max-w-[9ch] font-display text-scene-display font-extrabold">{OPENING.title}</h2>
      </div>
    </section>
  );
}
