// Draws a logo from path data. Each shape is its own <path> so GSAP can move it. Colour comes from CSS.
export default function Logo({ drawing, label, className = '', ...rest }) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg viewBox={drawing.viewBox} className={`overflow-visible ${className}`} fill="currentColor" fillRule="evenodd" {...a11y} {...rest}>
      {drawing.paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
