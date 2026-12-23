// Shown when a page fails to load or throws while drawing. Deliberately plain: no GSAP, no router
// hooks and no shared components, because any of those may be what broke.
export default function Crash() {
  return (
    <main className="on-saffron flex min-h-svh flex-col items-start justify-center bg-surface px-gutter">
      <title>Something broke, KADAM</title>
      <h1 className="font-display text-headline font-extrabold">Something broke.</h1>
      <p role="alert" className="mt-4 text-lead">
        Reload the page.
      </p>
      <button type="button" onClick={() => window.location.reload()} className="stepped mt-8 cursor-pointer bg-accent px-8 pt-4.5 pb-3.5 text-body font-bold text-on-accent active:translate-y-0.5">
        Reload
      </button>
      {/* A plain link on purpose: the router may be what broke. */}
      <a href="/" className="mt-4 py-3 text-body font-bold underline underline-offset-4 hover:text-mark">
        Back home
      </a>
    </main>
  );
}
