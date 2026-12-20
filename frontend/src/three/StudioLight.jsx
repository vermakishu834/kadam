import { Environment, Lightformer } from '@react-three/drei';
import { REFLECTIONS } from './canvas/warmUp.js';

// Soft studio lighting drawn in code, so there is no HDRI to download.
export default function StudioLight({ intensity = 1 }) {
  return (
    <Environment resolution={REFLECTIONS} environmentIntensity={intensity}>
      <Lightformer intensity={3} position={[0, 4, 2]} rotation-x={-Math.PI / 2} scale={[6, 4, 1]} />
      <Lightformer intensity={2} position={[-4, 1, 3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={1.6} position={[4, 1, -3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={0.7} position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
    </Environment>
  );
}
