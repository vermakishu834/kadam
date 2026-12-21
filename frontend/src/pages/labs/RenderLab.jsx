// Development page: one transparent, still picture of the shoe. scripts/products/render.mjs opens it
// for every product and saves what it sees. Open /lab/render?shoe=raat&pose=heel
import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import ShoeModel from '../../three/shoe/ShoeModel.jsx';
import StudioLight from '../../three/StudioLight.jsx';
import { PRODUCTS, findProduct } from '../../data/catalogue.js';

// Where the camera stands: angles around the shoe, and how far the shoe leans.
const POSES = {
  side: { turn: 0, tilt: 0.05 },
  quarter: { turn: 0.75, tilt: 0.3 },
  heel: { turn: -0.95, tilt: 0.22 },
  top: { turn: 0.35, tilt: 1.05, roll: 0.3 },
  sole: { turn: 0.3, tilt: -0.75, roll: -0.35 },
  leap: { turn: 0.28, tilt: 0.02, roll: -0.42 },
};
const DISTANCE = 8; // far away with a long lens, so the shoe keeps its true shape
// The camera looks at the middle of the shoe's height: a boot is 27 cm tall and would leave the frame.
const AIM = { sneaker: 0, chelsea: 0.4, loafer: 0 };

function Camera({ turn, tilt, roll = 0, aim }) {
  const frames = useRef(0);
  useFrame(({ camera }) => {
    camera.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(DISTANCE);
    camera.position.y += aim;
    camera.lookAt(0, aim, 0);
    camera.rotateZ(roll);
    frames.current += 1;
    if (frames.current === 20) document.documentElement.dataset.ready = 'true'; // reflections are drawn by now
  });
  return null;
}

export default function RenderLab() {
  const query = new URLSearchParams(window.location.search);
  const { regionColours, type } = findProduct(query.get('shoe')) ?? PRODUCTS[0];
  const pose = POSES[query.get('pose')] ?? POSES.side;

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    return () => document.documentElement.style.removeProperty('background');
  }, []);

  return (
    <div className="h-svh">
      <Canvas dpr={2} gl={{ alpha: true }} camera={{ position: [0, 0, DISTANCE], fov: 18 }}>
        <Suspense fallback={null}>
          <ShoeModel model={type} palette={regionColours} />
          <StudioLight intensity={0.9} />
          <directionalLight position={[2, 4, 3]} intensity={1.8} />
          <Camera {...pose} aim={AIM[type]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
