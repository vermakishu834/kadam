import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { REDUCED } from '../../motion/gsap.js';
import { CAMERA, stage, view } from '../canvas/stage.js';
import blockFragment from '../shaders/block.frag.glsl?raw';
import motesVertex from '../shaders/motes.vert.glsl?raw';
import puffVertex from '../shaders/puff.vert.glsl?raw';

const RICE = '#fff3dc';

// Points with four random numbers each. The vertex shader turns them into positions.
function usePoints(count, vertexShader, uniforms, extend) {
  const parts = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aSeed', new BufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));
    extend?.(geometry);
    const material = new ShaderMaterial({ vertexShader, fragmentShader: blockFragment, uniforms: uniforms(), transparent: true, depthWrite: false });
    return { geometry, material };
    // The count is fixed for the whole visit: fewer points are drawn with setDrawRange.
  }, []);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );
  return parts;
}

// Dust in the sunlight. It drifts, slides past during the climb and parts around the pointer.
export function Motes({ count }) {
  const [most] = useState(count);
  const still = useRef(window.matchMedia(REDUCED).matches);
  const { geometry, material } = usePoints(most, motesVertex, () => ({
    uTime: { value: 40 },
    uView: { value: new Vector2() },
    uPointer: { value: new Vector3() },
    uShoe: { value: new Vector3() },
    uTravel: { value: 0 },
    uPixel: { value: 1 },
    uAmount: { value: 0 },
    uColor: { value: new Color(RICE) },
    uGlow: { value: 1.5 },
  }));

  // A narrow phone screen needs fewer specks to look just as full as a wide one.
  const narrow = useThree(({ size }) => Math.min(1, size.width / size.height / 1.6));
  useEffect(() => geometry.setDrawRange(0, Math.round(Math.min(count, most) * narrow)), [geometry, count, most, narrow]);

  const points = useRef(null);

  useFrame(({ size, camera, gl }, delta) => {
    const u = material.uniforms;
    // The dust always fills the screen: it turns with the camera and grows when the camera is far.
    points.current.quaternion.copy(camera.quaternion);
    const { distance, x: shiftX, y: shiftY } = stage.camera;
    const zoom = distance / CAMERA.distance;
    const { width, height } = view(size);
    const { x, ground, scale } = stage.shoe;
    const p = stage.pointer;
    const k = 1 - Math.exp(-6 * Math.min(delta, 0.1));
    if (!still.current) u.uTime.value += Math.min(delta, 0.1);
    u.uView.value.set(width * zoom * (1 + Math.abs(shiftX) * 2), height * zoom * (1 + Math.abs(shiftY) * 2));
    u.uShoe.value.set(x * width, (0.62 - ground) * height, scale);
    u.uPointer.value.x += ((p.x / 2 - shiftX) * width * zoom - u.uPointer.value.x) * k;
    u.uPointer.value.y += ((-p.y / 2 - shiftY - stage.scrolled) * height * zoom - u.uPointer.value.y) * k;
    u.uPointer.value.z += (p.inside - u.uPointer.value.z) * k;
    u.uTravel.value = stage.travel;
    // Smaller specks on a low screen, where the shoe is small too.
    u.uPixel.value = gl.getPixelRatio() * Math.min(1, Math.max(0.55, size.height / 700));
    u.uAmount.value = stage.dust;
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}

const BURSTS = 3; // a new landing may start while older dust is still in the air
const SPECKS = 90;
const LIFETIME = 0.95; // seconds

// Watches the shoe and throws up dust whenever it touches the ground, in either scroll direction.
export function LandingDust() {
  const last = useRef({ lift: 0, next: 0 });
  const { geometry, material } = usePoints(
    BURSTS * SPECKS,
    puffVertex,
    () => ({
      uBurst: { value: Array.from({ length: BURSTS }, () => new Vector4(0, 0, 1, 0)) },
      uScale: { value: 1 },
      uPixel: { value: 1 },
      uColor: { value: new Color(RICE) },
      uGlow: { value: 1.1 },
    }),
    (g) => g.setAttribute('aBurst', new BufferAttribute(Float32Array.from({ length: BURSTS * SPECKS }, (_, i) => Math.floor(i / SPECKS)), 1)),
  );

  useFrame(({ size, gl }, delta) => {
    const u = material.uniforms;
    const { x, ground, scale } = stage.shoe;
    const lift = stage.shoe.lift + stage.hop;
    const { width, height } = view(size);
    const dt = Math.min(delta, 0.1);
    for (const burst of u.uBurst.value) burst.z = Math.min(1, burst.z + dt / LIFETIME);

    const landed = last.current.lift > 0.004 && lift <= 0.004;
    if (landed) {
      const speed = (last.current.lift - lift) / Math.max(dt, 0.008); // screen heights per second
      const strength = Math.min(1, 0.35 + speed * 0.4);
      u.uBurst.value[last.current.next].set(x * width, (0.5 - ground) * height, 0.001, strength);
      last.current.next = (last.current.next + 1) % BURSTS;
    }
    last.current.lift = lift;
    u.uScale.value = scale;
    u.uPixel.value = gl.getPixelRatio();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
