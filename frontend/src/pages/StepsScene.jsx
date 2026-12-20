import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { REDUCED } from '../motion/gsap.js';

const STEPS = 9;

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);
  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

function Steps({ progress }) {
  const group = useRef(null);
  const reduced = useReducedMotion();

  useFrame(({ camera, clock, size }, delta) => {
    const p = progress.current;
    const portrait = size.width < size.height;
    group.current.children.forEach((step, i) => {
      // Each step waits a little longer than the one before it: that is a stagger.
      const rise = reduced ? 1 : MathUtils.smoothstep(clock.elapsedTime, 0.3 + i * 0.09, 1.3 + i * 0.09);
      const wave = reduced ? 0 : Math.sin(clock.elapsedTime * 0.9 - i * 0.5) * 0.06;
      step.position.y = i * 0.34 - 1.9 - (1 - rise) * 4 + wave;
    });
    // damp() moves towards a target smoothly at any frame rate.
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, -0.7 + p * 2.2, 5, delta);
    camera.position.y = MathUtils.damp(camera.position.y, 1.2 + p * 3.4, 5, delta);
    // Narrow screens: step back and aim lower, which lifts the steps clear of the text.
    camera.position.z = portrait ? 15 : 8.5;
    camera.lookAt(0, portrait ? -0.9 : 0.3, 0);
  });

  return (
    <group ref={group}>
      {Array.from({ length: STEPS }, (_, i) => (
        <mesh key={i} position={[(i - (STEPS - 1) / 2) * 0.62, -6, 0]}>
          <boxGeometry args={[0.6, 0.3, 2.4]} />
          <meshStandardMaterial color="#d9d6cf" roughness={0.45} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

export default function StepsScene({ progress }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.2, 8.5], fov: 38 }}>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 3]} intensity={2.4} />
      <directionalLight position={[-6, 2, -4]} intensity={1.6} color="#9db4ff" />
      <Steps progress={progress} />
    </Canvas>
  );
}
