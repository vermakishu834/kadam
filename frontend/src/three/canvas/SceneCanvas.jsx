// The one 3D canvas of the site. It lives in the shell, in front of the page but invisible to the
// mouse, and stays alive while pages change, so the shoe is only ever loaded once.
import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { MathUtils, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { REDUCED } from '../../motion/gsap.js';
import Glow from '../effects/Glow.jsx';
import { LandingDust, Motes } from '../effects/Particles.jsx';
import Letters from '../scenes/Letters.jsx';
import ShoeModel from '../shoe/ShoeModel.jsx';
import StudioLight from '../StudioLight.jsx';
import { TIERS, lowerTier } from './quality.js';
import { CAMERA, LENS, SOLE, stage, useStage, view } from './stage.js';
import { warmUp } from './warmUp.js';

const { damp } = MathUtils;

// A browser can know WebGL and still refuse it. Then the page shows a picture instead.
function createRenderer(defaults) {
  try {
    return new WebGLRenderer({ ...defaults, alpha: true, powerPreference: 'high-performance' });
  } catch {
    useStage.setState({ supported: false }); // the shell removes this canvas
    return new Promise(() => {});
  }
}

// Flies around the middle of the world. Plain angles instead of positions, so a move between two
// shots follows a curve around the shoe and never cuts through it.
function CameraRig({ frame }) {
  const left = useRef(0);

  useFrame(({ camera, size }) => {
    // When the pinned section scrolls away, the whole picture leaves with it.
    if (left.current !== stage.scrolled) {
      left.current = stage.scrolled;
      frame.current.style.transform = `translateY(${-100 * stage.scrolled}%)`;
    }
    const { turn, tilt, distance, x, y, roll, air } = stage.camera;
    const back = 1 + air * Math.max(0, (1.65 * size.height) / size.width - 1);
    camera.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(distance * back);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(roll);
    // Slides the finished picture, like a shift lens: the shoe moves but keeps its shape.
    camera.setViewOffset(size.width, size.height, -x * size.width, y * size.height, size.width, size.height);
  });
  return null;
}

// One shoe type. Mounted only once its model has loaded (Suspense), so the warm-up compiles it.
// A new type mounts a new one: `ready` is false in between and the page keeps its picture.
function Dressed({ model, ...props }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    warmUp(gl, scene, camera).then(() => alive && useStage.setState({ ready: true, readyModel: model }));
    return () => {
      alive = false;
      useStage.setState({ ready: false, readyModel: null });
    };
  }, [gl, scene, camera, model]);
  return <ShoeModel model={model} {...props} />;
}

function Shoe() {
  const group = useRef(null);
  const turn = useRef({ x: 0, y: 0 });
  const colourway = useStage((s) => s.guest ?? s.colourway);
  const model = useStage((s) => (s.guest ? s.model : 'sneaker'));
  const [quality] = useState(() => TIERS[useStage.getState().tier].shoe); // never reload mid-visit

  const point = useRef(new Vector3());
  const normal = useRef(new Vector3());
  const towards = useRef(new Vector3());
  const { camera, size } = useThree();

  // Which part of the shoe is under a point of the screen: a ray from the camera through that point.
  // The parts are numbered per corner (the _region attribute), so the first corner of the hit
  // triangle says which. Used by the customizer to pick a part with a click.
  useEffect(() => {
    const ray = new Raycaster();
    const at = new Vector2();
    stage.pick = (clientX, clientY) => {
      if (!group.current) return null;
      // The canvas slides up with stage.scrolled.
      const y = clientY + stage.scrolled * size.height;
      at.set((clientX / size.width) * 2 - 1, 1 - (y / size.height) * 2);
      ray.setFromCamera(at, camera);
      const [hit] = ray.intersectObject(group.current, true);
      const parts = hit?.object.geometry.getAttribute('_region');
      return parts ? Math.round(parts.getX(hit.face.a)) : null;
    };
    return () => (stage.pick = null);
  }, [camera, size]);

  useFrame(({ size, camera }, delta) => {
    const { x, ground, lift, rx, ry, rz } = stage.shoe;
    const { turn: spun, tilt, zoom } = stage.view;
    const scale = stage.shoe.scale * zoom; // zoom grows the shoe from its sole, so it stays on its block
    const t = turn.current;
    const dt = Math.min(delta, 0.1);
    t.x = damp(t.x, stage.pointer.y * 0.07 * stage.follow, 4, dt);
    t.y = damp(t.y, stage.pointer.x * 0.24 * stage.follow, 4, dt);

    const { width, height } = view(size);
    // The size panel comes from the right on wide screens and from below on narrow ones.
    const wide = size.width > size.height;
    const aside = wide ? -0.22 * stage.panel : 0;
    const up = wide ? 0 : 0.3 * stage.panel;
    group.current.position.set((x + aside) * width, (0.5 - ground + up + lift + stage.hop) * height + SOLE * scale, 0);
    group.current.rotation.set(rx + t.x + tilt, ry + t.y + stage.spin + spun, rz);
    group.current.scale.setScalar(scale);

    // Tell the page where points of the shoe are on the screen, in this same frame.
    if (!stage.onPins) return;
    group.current.updateMatrixWorld();
    camera.updateMatrixWorld();
    // With a normal (the way the surface faces) it also tells how much the point faces the camera: 1 straight
    // at it, 0 sideways, below 0 behind the shoe.
    stage.onPins((position, out, facing) => {
      const p = point.current.set(...position).applyMatrix4(group.current.matrixWorld);
      if (facing) {
        const n = normal.current.set(...facing).transformDirection(group.current.matrixWorld);
        out.facing = n.dot(towards.current.copy(camera.position).sub(p).normalize());
      }
      p.project(camera);
      out.x = (0.5 + p.x / 2) * size.width;
      out.y = (0.5 - p.y / 2) * size.height;
    });
  });

  return (
    <group ref={group}>
      <Suspense fallback={null}>
        <Dressed key={model} model={model} palette={colourway} quality={quality} />
      </Suspense>
    </group>
  );
}

function Lights() {
  const rig = useRef(null);
  const key = useRef(null);
  const rim = useRef(null);
  const fill = useRef(null);

  const seek = useRef(0);

  useFrame(({ scene, camera }, delta) => {
    // The lamps travel with the camera, so every shot gets its bright edge from behind.
    rig.current.quaternion.copy(camera.quaternion);
    scene.environmentIntensity = stage.light.env;
    key.current.intensity = stage.light.key;
    rim.current.intensity = stage.light.rim;
    fill.current.intensity = stage.light.fill;

    const { pointer } = stage;
    seek.current = damp(seek.current, stage.light.seek * pointer.inside, 4, Math.min(delta, 0.1));
    const mix = (rest, target) => MathUtils.lerp(rest, target, seek.current);
    key.current.position.set(mix(2, pointer.x * 5), mix(4, 1.5 - pointer.y * 4), mix(4, 3));
  });

  return (
    <>
      <StudioLight />
      <group ref={rig}>
        <directionalLight ref={key} position={[2, 4, 4]} color="#fff1d8" />
        <directionalLight ref={rim} position={[-4, 2.5, -3]} color="#f9a11b" />
        <directionalLight ref={fill} position={[4, 1.5, -2]} color="#6f78ff" />
      </group>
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
  const frame = useRef(null);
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
    <div ref={frame} className={`pointer-events-none fixed inset-x-0 top-0 z-10 h-svh ${active ? '' : 'invisible'}`} aria-hidden="true">
      <Boundary>
        <Canvas
          style={{ pointerEvents: 'none' }}
          // Nothing to see, nothing to draw: saves battery.
          frameloop={active && ready && tabVisible ? 'always' : 'never'}
          dpr={[1, TIERS[tier].dpr]}
          gl={createRenderer}
          camera={{ position: [0, 0, CAMERA.distance], fov: LENS }}
        >
          <PerformanceMonitor onDecline={() => useStage.setState({ tier: lowerTier(tier) })} />
          <CameraRig frame={frame} />
          <Suspense fallback={null}>
            <Shoe />
            <Lights />
            <Letters />
            <Motes count={TIERS[tier].particles} />
            <LandingDust />
            {TIERS[tier].effects !== 'none' && <Glow />}
          </Suspense>
        </Canvas>
      </Boundary>
    </div>
  );
}
