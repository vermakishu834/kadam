// The shoe in daylight and at night. `progress.current` goes from 0 (day) to 1 (night).
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import ShoeModel from '../../../three/shoe/ShoeModel.jsx';
import StudioLight from '../../../three/StudioLight.jsx';
import { DIRECTIONS } from '../design/directions.js';

const { lerp, damp } = MathUtils;
const KESAR = DIRECTIONS.find((d) => d.id === 'kesar').shoe;
const SOLE = 0.51; // from the shoe's centre to the ground

function Scene({ progress, stand }) {
  const shoe = useRef(null);
  const key = useRef(null);
  const rim = useRef(null);
  const fill = useRef(null);
  const p = useRef(progress.current);

  useFrame(({ scene, viewport, size }, delta) => {
    const t = (p.current = damp(p.current, progress.current, 6, delta));
    const phone = size.width < size.height;
    const scale = lerp(phone ? 0.58 : 1.16, phone ? 0.68 : 1.5, t);

    scene.environmentIntensity = lerp(0.8, 0.14, t);
    key.current.intensity = lerp(2.6, 0.5, t);
    rim.current.intensity = lerp(0, 11, t);
    fill.current.intensity = lerp(0.6, 6, t);

    // Day: standing on the clay step. Night: floating in the middle of the screen.
    const ground = (0.5 - stand(phone)) * viewport.height + SOLE * scale;
    shoe.current.position.set(
      lerp(phone ? 0.05 : 0.195, phone ? 0 : 0.17, t) * viewport.width,
      lerp(ground, phone ? 0.2 : 0, t),
      0,
    );
    shoe.current.rotation.set(lerp(0.06, 0.22, t), lerp(-0.42, 0.62, t), lerp(0, 0.2, t));
    shoe.current.scale.setScalar(scale);
  });

  return (
    <>
      <StudioLight />
      <directionalLight ref={key} position={[2, 4, 4]} color="#fff1d8" />
      <directionalLight ref={rim} position={[-4, 2.5, -3]} color="#f9a11b" />
      <directionalLight ref={fill} position={[4, 1.5, -2]} color="#6f78ff" />
      <group ref={shoe}>
        <ShoeModel palette={KESAR} />
      </group>
    </>
  );
}

export default function DayNightShoe(props) {
  return (
    <Canvas style={{ pointerEvents: 'none' }} dpr={[1, 2]} gl={{ alpha: true }} camera={{ position: [0, 0, 6], fov: 30 }}>
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  );
}
