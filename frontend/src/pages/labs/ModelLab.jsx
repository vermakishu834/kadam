// Development page: check every part of each shoe type and the colour presets.
// /lab/model?type=chelsea opens the boot, ?type=loafer the loafer.
import { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import ShoeModel from '../../three/shoe/ShoeModel.jsx';
import { MODELS } from '../../three/shoe/models.js';

const TEST = {
  upper: '#e4572e', accents: '#ffc914', laces: '#ffffff', tabs: '#17bebb', lining: '#76428a',
  midsole: '#f2efe6', outsole: '#b5713a', heel: '#2e8b57', eyelets: '#ff4fa3',
};
// Narrow screens see less from side to side, so the camera starts further away.
const START = window.innerWidth < 768 ? [2.7, 1.3, 4.5] : [1.9, 0.9, 3.2];
// The boot is almost twice as tall as the others: aim higher and step back.
const AIM = { chelsea: { target: [0, 0.35, 0], far: 1.35 } };
const cameraFor = (type) => START.map((v, i) => v * (AIM[type]?.far ?? 1) + (i === 1 ? (AIM[type]?.target[1] ?? 0) : 0));
const BRIGHT = ['#e4572e', '#ffc914', '#17bebb', '#76428a', '#f2efe6', '#2e8b57', '#ff4fa3', '#3d5afe', '#b5713a'];
const palettesOf = (type) => ({
  ...MODELS[type].presets,
  test: type === 'sneaker' ? TEST : Object.fromEntries(MODELS[type].regions.map(({ id }, i) => [id, BRIGHT[i]])),
});
const firstType = () => {
  const type = new URLSearchParams(window.location.search).get('type');
  return MODELS[type] ? type : 'sneaker';
};

export default function ModelLab() {
  const root = useRef(null);
  const [type, setType] = useState(firstType);
  const [palette, setPalette] = useState(() => {
    const t = firstType();
    return t === 'sneaker' ? MODELS.sneaker.presets.midnight : palettesOf(t).test;
  });
  const PALETTES = palettesOf(type);
  const choose = (next) => {
    setType(next);
    setPalette(palettesOf(next).test);
    window.history.replaceState(null, '', `?type=${next}`);
  };

  useGSAP(
    () => {
      gsap.matchMedia().add(FULL_MOTION, () => {
        gsap.from('.control', { x: 24, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'stride' });
      });
    },
    { scope: root },
  );

  return (
    <main ref={root} data-lenis-prevent className="on-night bg-surface flex h-svh flex-col md:flex-row">
      <div className="min-h-0 flex-1">
        <Canvas key={type} dpr={[1, 2]} camera={{ position: cameraFor(type), fov: 32 }}>
          <color attach="background" args={['#1b1b1f']} />
          <Suspense fallback={null}>
            <ShoeModel key={type} model={type} palette={palette} />
            {/* Lights drawn in code: no HDRI download and no CDN. */}
            <Environment resolution={256}>
              <Lightformer intensity={2.5} position={[0, 4, 2]} rotation-x={-Math.PI / 2} scale={[6, 4, 1]} />
              <Lightformer intensity={1.6} position={[-4, 1, 3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
              <Lightformer intensity={1.2} position={[4, 1, -3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
              <Lightformer intensity={0.5} position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
            </Environment>
            <ContactShadows position={[0, -0.53, 0]} opacity={0.6} blur={2.2} scale={5} far={1.2} frames={1} />
          </Suspense>
          <OrbitControls makeDefault target={AIM[type]?.target ?? [0, 0, 0]} enablePan={false} minDistance={1.6} maxDistance={7} />
        </Canvas>
      </div>

      <aside className="grid max-h-[45svh] shrink-0 content-start gap-4 overflow-y-auto p-6 md:max-h-none md:w-72">
        <h1 className="control text-xl font-bold">Model lab</h1>
        <div className="control flex flex-wrap gap-2">
          {Object.entries(MODELS).map(([id, { label }]) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === type}
              onClick={() => choose(id)}
              className="cursor-pointer border border-rice/30 px-3 py-1 text-sm aria-pressed:bg-accent aria-pressed:text-on-accent"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="control flex flex-wrap gap-2">
          {Object.keys(PALETTES).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setPalette(PALETTES[name])}
              className="cursor-pointer rounded-full border border-rice/30 px-3 py-1 text-sm capitalize transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              {name}
            </button>
          ))}
        </div>
        {MODELS[type].regions.map(({ id, label }) => (
          <label key={id} className="control flex cursor-pointer items-center justify-between text-sm">
            {label}
            <input
              type="color"
              value={palette[id]}
              onChange={(e) => setPalette((p) => ({ ...p, [id]: e.target.value }))}
              className="h-7 w-12 cursor-pointer bg-transparent"
            />
          </label>
        ))}
        <p className="control text-xs text-dusk">{MODELS[type].credit}</p>
      </aside>
    </main>
  );
}
