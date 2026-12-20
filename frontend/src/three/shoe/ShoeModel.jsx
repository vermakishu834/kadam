import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, MathUtils } from 'three';
import { stage } from '../canvas/stage.js';
import { REGIONS, addRegionColors, createRegionColors } from './regionMaterial.js';

export const SHOE_URL = { high: '/models/shoe-2k.glb', low: '/models/shoe-1k.glb' };

const target = new Color();

// Reports the real download progress to the intro loader. drei offers no callback for it, so the
// loader's own `load` is wrapped once.
const SIZE = { high: 1607272, low: 563112 }; // bytes, used when the server does not say
function reportProgress(loader) {
  if (loader.userData?.reports) return;
  loader.userData = { reports: true };
  const load = loader.load.bind(loader);
  loader.load = (url, done, _, failed) =>
    load(url, done, (e) => (stage.loaded = Math.min(1, e.loaded / (e.total || SIZE[url === SHOE_URL.high ? 'high' : 'low']))), failed);
}

// palette: { upper: '#...', laces: '#...', ... }. When it changes, the colours glide to it.
// The source shoe is about 0.3 units long (real metres), so it is scaled to about 2 units.
export default function ShoeModel({ palette, quality = 'high', ...props }) {
  const { scene } = useGLTF(SHOE_URL[quality], false, true, reportProgress);

  const { object, colors, material } = useMemo(() => {
    const object = scene.clone();
    const colors = createRegionColors(palette);
    let material;
    object.traverse((child) => {
      if (!child.isMesh) return;
      material = addRegionColors(child.material.clone(), colors);
      child.material = material;
    });
    return { object, colors, material };
    // The first palette only sets the starting colours; useFrame handles later changes.
  }, [scene]);

  // Textures and geometry are shared through the useGLTF cache, so only the material is ours.
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const atOnce = stage.recolour === palette;
    if (atOnce) stage.recolour = null;
    const step = atOnce ? 1 : 1 - Math.exp(-6 * Math.min(delta, 0.1));
    REGIONS.forEach(({ id }, i) => {
      target.set(palette[id]);
      // Pointing at a label lights up one part and dims the others.
      if (stage.highlight) target.multiplyScalar(id === stage.highlight ? 1.7 : 0.35);
      colors[i].r = MathUtils.lerp(colors[i].r, target.r, step);
      colors[i].g = MathUtils.lerp(colors[i].g, target.g, step);
      colors[i].b = MathUtils.lerp(colors[i].b, target.b, step);
    });
  });

  return (
    <group {...props}>
      <primitive object={object} scale={6.7} position={[0, -0.5, 0]} />
    </group>
  );
}
