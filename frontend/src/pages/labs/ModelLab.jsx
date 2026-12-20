// Development page: check every region of the shoe and the colour presets.
import { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { gsap, useGSAP, FULL_MOTION } from '../../motion/gsap.js';
import ShoeModel from '../../three/shoe/ShoeModel.jsx';
import { PRESETS, REGIONS } from '../../three/shoe/regionMaterial.js';

const TEST = {
  upper: '#e4572e', accents: '#ffc914', laces: '#ffffff', tabs: '#17bebb', lining: '#76428a',
  midsole: '#f2efe6', outsole: '#b5713a', heel: '#2e8b57', eyelets: '#ff4fa3',
};
// Narrow screens see less from side to side, so the camera starts further away.
const START = window.innerWidth < 768 ? [2.7, 1.3, 4.5] : [1.9, 0.9, 3.2];
const PALETTES = { ...PRESETS, test: TEST };

export default function ModelLab() {
  const root = useRef(null);
  const [palette, setPalette] = useState(PRESETS.midnight);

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
        <Canvas dpr={[1, 2]} camera={{ position: START, fov: 32 }}>
          <color attach="background" args={['#1b1b1f']} />
          <Suspense fallback={null}>
            <ShoeModel palette={palette} />
            {/* Lights drawn in code: no HDRI download and no CDN. */}
            <Environment resolution={256}>
              <Lightformer intensity={2.5} position={[0, 4, 2]} rotation-x={-Math.PI / 2} scale={[6, 4, 1]} />
              <Lightformer intensity={1.6} position={[-4, 1, 3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
              <Lightformer intensity={1.2} position={[4, 1, -3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
              <Lightformer intensity={0.5} position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
            </Environment>
            <ContactShadows position={[0, -0.53, 0]} opacity={0.6} blur={2.2} scale={5} far={1.2} frames={1} />
          </Suspense>
          <OrbitControls makeDefault enablePan={false} minDistance={1.6} maxDistance={6} />
        </Canvas>
      </div>

      <aside className="grid max-h-[45svh] shrink-0 content-start gap-4 overflow-y-auto p-6 md:max-h-none md:w-72">
        <h1 className="control text-xl font-bold">Model lab</h1>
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
        {REGIONS.map(({ id, label }) => (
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
        <p className="control text-xs text-dusk">Shoe model © 2021 Shopify, CC BY 4.0, modified.</p>
      </aside>
    </main>
  );
}
