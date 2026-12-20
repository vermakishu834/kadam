// One transparent canvas in front of the page. The shoe attaches itself to whichever hero is
// on screen and takes that direction's colours, light and pose.
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { MathUtils } from 'three';
import { REDUCED } from '../../../motion/gsap.js';
import ShoeModel from '../../../three/shoe/ShoeModel.jsx';
import StudioLight from '../../../three/StudioLight.jsx';
import { DIRECTIONS } from './directions.js';

const { damp } = MathUtils;
const SOLE = 0.51; // distance from the shoe's centre to the ground, before scaling

function Shoe({ heroes }) {
  const anchor = useRef(null);
  const spinner = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const enter = useRef(0);
  const [active, setActive] = useState(0);
  const direction = DIRECTIONS[active];
  const reduced = window.matchMedia(REDUCED).matches;

  useEffect(() => {
    const move = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useFrame(({ size, viewport, clock }, delta) => {
    const visible = heroes.current.map((el) => {
      const r = el.getBoundingClientRect();
      return Math.max(0, Math.min(r.bottom, size.height) - Math.max(r.top, 0));
    });
    const next = visible.indexOf(Math.max(...visible));
    anchor.current.visible = visible[next] > 0;
    if (next !== active && visible[next] > 0) {
      enter.current = 0;
      setActive(next);
      return;
    }

    const rect = heroes.current[active].getBoundingClientRect();
    const unit = viewport.height / size.height; // world units per CSS pixel
    const pose = size.width < size.height ? { ...direction.pose, ...direction.portrait } : direction.pose;
    const scrolled = MathUtils.clamp(-rect.top / rect.height, -1, 1);
    const t = reduced ? 0 : clock.elapsedTime;

    enter.current = reduced ? 1 : damp(enter.current, 1, 3.2, delta);
    const rest = 1 - enter.current;
    const heroY = (size.height / 2 - rect.top - rect.height / 2) * unit;
    const y = pose.stand === undefined ? pose.y * viewport.height : (0.5 - pose.stand) * viewport.height + SOLE * pose.scale;
    // Standing shoes land on their step; the others hover.
    const hover = pose.stand === undefined ? Math.sin(t * 1.1) * 0.035 : 0;
    anchor.current.position.set(pose.x * viewport.width + rest * 0.5, heroY + y + hover + rest * 0.7, 0);
    anchor.current.scale.setScalar(pose.scale * (1 - rest * 0.15));

    const [rx, ry, rz] = pose.rotation;
    const s = spinner.current.rotation;
    const tilt = reduced ? 0 : 1;
    s.x = damp(s.x, rx + pointer.current.y * 0.08 * tilt, 4, delta);
    s.y = damp(s.y, ry + pointer.current.x * 0.22 * tilt + Math.max(0, scrolled) * pose.turn * tilt - rest * 1.8, 5, delta);
    s.z = damp(s.z, rz, 4, delta);
  });

  const { light, shadow } = direction;
  return (
    <>
      <StudioLight intensity={light.env} />
      <directionalLight position={[2, 4, 4]} color={light.key[0]} intensity={light.key[1]} />
      <directionalLight position={[-4, 2.5, -3]} color={light.rim[0]} intensity={light.rim[1]} />
      <directionalLight position={[4, 1, -3]} color={light.fill[0]} intensity={light.fill[1]} />
      <group ref={anchor}>
        <group ref={spinner}>
          <ShoeModel palette={direction.shoe} />
          {shadow ? (
            <ContactShadows position={[0, -SOLE - 0.01, 0]} opacity={shadow} blur={2} scale={3.4} far={0.9} resolution={256} />
          ) : null}
        </group>
      </group>
    </>
  );
}

export default function ShoeStage({ heroes }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10" aria-hidden="true">
      {/* Canvas turns pointer events back on by itself, which would block the page underneath. */}
      <Canvas style={{ pointerEvents: 'none' }} dpr={[1, 2]} gl={{ alpha: true }} camera={{ position: [0, 0, 6], fov: 30 }}>
        <Suspense fallback={null}>
          <Shoe heroes={heroes} />
        </Suspense>
      </Canvas>
    </div>
  );
}
