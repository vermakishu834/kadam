// The page part of the letter stairs: background and words. How it moves is in letters.js.
import Logo from '../../components/brand/Logo.jsx';
import logo from '../../data/logo.json';

const COLUMNS = ['left-0 w-[calc(33%+1px)]', 'left-[33%] w-[calc(33%+1px)]', 'left-[66%] w-[34%]'];

// `still`: no 3D letters, so the flat logo takes their place.
export default function Letters({ still = false }) {
  const words = (
    <>
      <h2 className="max-w-[10ch] font-display text-scene-headline font-extrabold">Take it one step at a time</h2>
      <p className="mt-3 max-w-[17rem] text-lead text-soft short:mt-1 short:text-caption">Kadam means step. Here are five of them.</p>
    </>
  );
  if (still) {
    return (
      <section className="on-rice bg-surface px-gutter py-section">
        {words}
        <Logo drawing={logo.wordmark} label="KADAM" className="mt-12 w-full text-mark" />
      </section>
    );
  }
  return (
    <section className="on-rice pointer-events-none absolute inset-0 z-10">
      <div className="absolute inset-0" aria-hidden="true">
        {COLUMNS.map((column) => (
          <div key={column} className={`letters-column absolute inset-y-0 bg-surface ${column}`} />
        ))}
      </div>
      <div className="letters-words relative px-gutter pt-[9svh] landscape:pt-[11svh]">{words}</div>
    </section>
  );
}
