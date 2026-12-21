import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, MathUtils, Vector2 } from 'three';
import { stage } from '../canvas/stage.js';
import { MODELS } from './models.js';
import { addRegionColors, createRegionColors } from './regionMaterial.js';

export const SHOE_URL = MODELS.sneaker.url;

const target = new Color();
const buffer = new Vector2();

// Moves one colour a step towards a hex value. A lit part (stage.highlight) shines, the rest dims.
function glide(color, hex, id, step) {
  target.set(hex);
  if (stage.highlight) target.multiplyScalar(id === stage.highlight ? 1.7 : 0.35);
  color.r = MathUtils.lerp(color.r, target.r, step);
  color.g = MathUtils.lerp(color.g, target.g, step);
  color.b = MathUtils.lerp(color.b, target.b, step);
}

// Reports the real download progress to the intro loader. drei offers no callback for it, so the
// loader's own `load` is wrapped once.
const SIZE = Object.fromEntries(
  Object.values(MODELS).flatMap(({ url, bytes }) => [[url.high, bytes.high], [url.low, bytes.low]]),
);
function reportProgress(loader) {
  if (loader.userData?.reports) return;
  loader.userData = { reports: true };
  const load = loader.load.bind(loader);
  loader.load = (url, done, _, failed) =>
    load(url, done, (e) => (stage.loaded = Math.min(1, e.loaded / (e.total || SIZE[url] || 1))), failed);
}

// model: 'sneaker', 'chelsea' or 'loafer' (see models.js).
// palette: { upper: '#...', laces: '#...', ... } with the model's parts. When it changes, the
// colours glide to it. Every model is about 0.3 units long (real metres), scaled to about 2 units.
// With stage.seam set (the customizer), the part of the screen right of the seam shows stage.yours.
export default function ShoeModel({ model = 'sneaker', palette, quality = 'high', ...props }) {
  const type = MODELS[model];
  const { scene } = useGLTF(type.url[quality], false, true, reportProgress);

  const { object, colors, yours, material } = useMemo(() => {
    const object = scene.clone();
    const colors = createRegionColors(palette, type.regions);
    const yours = createRegionColors(stage.yours ?? palette, type.regions);
    const seam = { value: 1e9 };
    let material;
    object.traverse((child) => {
      if (!child.isMesh) return;
      material = addRegionColors(child.material.clone(), colors, type, yours, seam);
      child.material = material;
      // The seam is a part of the width, but the shader compares pixels: and the glow draws this
      // shoe a second time into a smaller picture. So it is turned into pixels just before each draw.
      child.onBeforeRender = (renderer) => {
        const into = renderer.getRenderTarget();
        const width = into ? into.width : renderer.getDrawingBufferSize(buffer).x;
        seam.value = stage.seam === null ? 1e9 : stage.seam * width;
      };
    });
    return { object, colors, yours, material };
    // The first palette only sets the starting colours; useFrame handles later changes.
  }, [scene]);

  // Textures and geometry are shared through the useGLTF cache, so only the material is ours.
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const atOnce = stage.recolour === palette;
    if (atOnce) stage.recolour = null;
    const step = atOnce ? 1 : 1 - Math.exp(-6 * Math.min(delta, 0.1));
    type.regions.forEach(({ id }, i) => {
      glide(colors[i], palette[id], id, step);
      glide(yours[i], stage.yours?.[id] ?? palette[id], id, step);
    });
  });

  return (
    <group {...props}>
      <primitive object={object} scale={6.7} position={[0, -0.5, 0]} />
    </group>
  );
}
