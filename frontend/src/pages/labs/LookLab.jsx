// Development page: one lookbook picture, a posed pair of our own shoes on a transparent background.
// scripts/products/looks.mjs opens it for every look and saves what it sees. Open /lab/look?look=subah
import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import ShoeModel from '../../three/shoe/ShoeModel.jsx';
import StudioLight from '../../three/StudioLight.jsx';
import { findProduct } from '../../data/catalogue.js';
import { LIGHTS, LOOKS } from '../../data/looks.js';

const DISTANCE = 12; // far away with a long lens, like /lab/render
const SOLE = -0.5;
const AIM = { sneaker: 0.05, chelsea: 0.35, loafer: 0 };

function Camera({ turn, tilt, fov = 17, aim }) {
  const frames = useRef(0);
  useFrame(({ camera }) => {
    camera.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(DISTANCE);
    camera.position.y += aim;
    camera.lookAt(0, aim, 0);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    frames.current += 1;
    if (frames.current === 30) document.documentElement.dataset.ready = 'true';
  });
  return null;
}

// Two steps in the logo's proportion (24 across, 18 up), in the colour of rice stone.
function Stairs() {
  return (
    <group position={[0, SOLE, 0]}>
      <mesh position={[0.7, 0.25, 0]}>
        <boxGeometry args={[2.6, 0.5, 2.2]} />
        <meshStandardMaterial color="#e9dcc2" roughness={0.9} />
      </mesh>
      <mesh position={[-1.4, -0.25, 0]}>
        <boxGeometry args={[1.6, 0.5, 2.2]} />
        <meshStandardMaterial color="#e9dcc2" roughness={0.9} />
      </mesh>
    </group>
  );
}

export default function LookLab() {
  const query = new URLSearchParams(window.location.search);
  const look = LOOKS.find(({ id }) => id === query.get('look')) ?? LOOKS[0];
  const { regionColours, type } = findProduct(look.shoe);
  const [key, keyPower, rim, rimPower] = LIGHTS[look.light];

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    return () => document.documentElement.style.removeProperty('background');
  }, []);

  return (
    <div className="h-svh">
      <Canvas dpr={2} gl={{ alpha: true, preserveDrawingBuffer: true }} camera={{ position: [0, 0, DISTANCE], fov: 17 }}>
        <Suspense fallback={null}>
          {look.scene.map(({ x, y, z, rx = 0, ry = 0, rz = 0, left }, i) => (
            <group key={i} position={[x, y, z]} rotation={[rx, ry, rz]} scale={[1, 1, left ? -1 : 1]}>
              <ShoeModel model={type} palette={regionColours} />
            </group>
          ))}
          {look.stairs && <Stairs />}
          <ContactShadows position={[0, look.stairs ? SOLE - 0.5 : SOLE - 0.005, 0]} opacity={0.55} blur={2.4} scale={9} far={1.6} resolution={1024} frames={1} />
          <StudioLight intensity={0.8} />
          <directionalLight position={[3, 5, 4]} intensity={keyPower} color={key} />
          <directionalLight position={[-5, 2.5, -4]} intensity={rimPower} color={rim} />
          <Camera {...look.camera} aim={AIM[type]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
