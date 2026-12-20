// Palette and type sample. Every direction shows the same facts in its own clothes.
export default function Specimen({ direction, displayClass, ring }) {
  return (
    <div className="grid content-between gap-10">
      <ul className="grid grid-cols-5">
        {direction.colors.map(([name, hex]) => (
          <li key={hex} className="swatch">
            <span className="block h-24 md:h-32" style={{ background: hex, boxShadow: `inset 0 0 0 1px ${ring}` }} />
            <span className="mt-2 block text-sm font-semibold">{name}</span>
            <span className="block text-xs tabular-nums opacity-75">{hex}</span>
          </li>
        ))}
      </ul>
      <div className="type-sample">
        <p className={`${displayClass} text-6xl leading-none md:text-8xl`}>Aa ₹ 0123</p>
        <p className="mt-4 max-w-md">
          {direction.fonts[0] === direction.fonts[1]
            ? `${direction.fonts[0]} does everything: very wide and heavy for headlines, normal width for reading.`
            : `${direction.fonts[0]} speaks loudly in headlines. ${direction.fonts[1]} stays quiet and readable everywhere else.`}
        </p>
      </div>
    </div>
  );
}
