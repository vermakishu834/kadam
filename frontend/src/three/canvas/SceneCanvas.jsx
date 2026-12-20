// The one 3D canvas of the site. It lives in the shell, in front of the page but invisible to the
// mouse, and stays alive while pages change, so the shoe is only ever loaded once.
import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { HalfFloatType, MathUtils, WebGLRenderTarget } from 'three';
import { REDUCED } from '../../motion/gsap.js';
import Glow from '../effects/Glow.jsx';
import { LandingDust, Motes } from '../effects/Particles.jsx';
import ShoeModel from '../shoe/ShoeModel.jsx';
import StudioLight from '../StudioLight.jsx';
import { TIERS, lowerTier } from './quality.js';
import { stage, useStage } from './stage.js';

const { damp } = MathUtils;
const SOLE = 0.51; // from the shoe's centre to the ground, before scaling

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// Gets the graphics card ready before anything is shown. Without this the first frames would
// freeze for about a second, right when the hero opens.
async function warmUp(gl, scene, camera) {
  await gl.compileAsync(scene, camera);
  // Drawing into a texture, as the glow does, needs its own version of every shader.
  const offscreen = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  gl.setRenderTarget(offscreen);
  const compiled = gl.compileAsync(scene, camera);
  gl.setRenderTarget(null);
  await compiled;
  offscreen.dispose();

  // Send the textures over one by one, with a frame in between, so the intro keeps moving.
  const textures = new Set();
  scene.traverse(({ material }) => {
    for (const value of Object.values(material ?? {})) if (value?.isTexture) textures.add(value);
  });
  for (const texture of textures) {
    gl.initTexture(texture);
    await nextFrame();
  }
}

function Shoe() {
  const group = useRef(null);
  const turn = useRef({ x: 0, y: 0 });
  const colourway = useStage((s) => s.colourway);
  const [quality] = useState(() => TIERS[useStage.getState().tier].shoe); // never reload mid-visit
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let alive = true;
    warmUp(gl, scene, camera).then(() => alive && useStage.setState({ ready: true }));
    return () => {
      alive = false;
      useStage.setState({ ready: false });
    };
  }, [gl, scene, camera]);

  useFrame(({ viewport }, delta) => {
    const { x, ground, lift, scale, rx, ry, rz } = stage.shoe;
    const t = turn.current;
    const dt = Math.min(delta, 0.1);
    t.x = damp(t.x, stage.pointer.y * 0.07 * stage.follow, 4, dt);
    t.y = damp(t.y, stage.pointer.x * 0.24 * stage.follow, 4, dt);

    const height = viewport.height;
    group.current.position.set(x * viewport.width, (0.5 - ground + lift + stage.scrolled) * height + SOLE * scale, 0);
    group.current.rotation.set(rx + t.x, ry + t.y, rz);
    group.current.scale.setScalar(scale);
  });

  return (
    <group ref={group}>
      <ShoeModel palette={colourway} quality={quality} />
    </group>
  );
}

function Lights() {
  const key = useRef(null);
  const rim = useRef(null);
  const fill = useRef(null);

  useFrame(({ scene }) => {
    scene.environmentIntensity = stage.light.env;
    key.current.intensity = stage.light.key;
    rim.current.intensity = stage.light.rim;
    fill.current.intensity = stage.light.fill;
  });

  return (
    <>
      <StudioLight />
      <directionalLight ref={key} position={[2, 4, 4]} color="#fff1d8" />
      <directionalLight ref={rim} position={[-4, 2.5, -3]} color="#f9a11b" />
      <directionalLight ref={fill} position={[4, 1.5, -2]} color="#6f78ff" />
    </>
  );
}

// If the 3D scene fails for any reason, the page shows a picture instead.
class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useStage.setState({ supported: false });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function SceneCanvas() {
  const active = useStage((s) => s.active);
  const ready = useStage((s) => s.ready);
  const tier = useStage((s) => s.tier);
  const [tabVisible, setTabVisible] = useState(!document.hidden);

  useEffect(() => {
    const update = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // One listener for everything in the scene that reacts to the mouse.
  useEffect(() => {
    if (window.matchMedia(REDUCED).matches) return;
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      stage.pointer.inside = 1;
    };
    const leave = () => (stage.pointer.inside = 0);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div className={`pointer-events-none fixed inset-x-0 top-0 z-10 h-svh ${active ? '' : 'invisible'}`} aria-hidden="true">
      <Boundary>
        <Canvas
          style={{ pointerEvents: 'none' }}
          // Nothing to see, nothing to draw: saves battery.
          frameloop={active && ready && tabVisible ? 'always' : 'never'}
          dpr={[1, TIERS[tier].dpr]}
          gl={{ alpha: true, powerPreference: 'high-performance' }}
          camera={{ position: [0, 0, 6], fov: 30 }}
        >
          <PerformanceMonitor onDecline={() => useStage.setState({ tier: lowerTier(tier) })} />
          <Suspense fallback={null}>
            <Shoe />
            <Lights />
            <Motes count={TIERS[tier].particles} />
            <LandingDust />
            {TIERS[tier].effects !== 'none' && <Glow />}
          </Suspense>
        </Canvas>
      </Boundary>
    </div>
  );
}
