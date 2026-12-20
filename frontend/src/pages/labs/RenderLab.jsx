// Development page: a transparent, still render of the shoe, used to make product images.
// Open /lab/render?shoe=night
import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import ShoeModel from '../../three/shoe/ShoeModel.jsx';
import StudioLight from '../../three/StudioLight.jsx';
import { DIRECTIONS } from './design/directions.js';

export default function RenderLab() {
  const id = new URLSearchParams(window.location.search).get('shoe');
  const { shoe } = DIRECTIONS.find((d) => d.id === id) ?? DIRECTIONS[0];

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    return () => document.documentElement.style.removeProperty('background');
  }, []);

  return (
    <div className="h-svh">
      <Canvas dpr={1} gl={{ alpha: true }} camera={{ position: [1.15, 0.55, 3.6], fov: 34 }}>
        <Suspense fallback={null}>
          <ShoeModel palette={shoe} rotation={[0, 0, 0.12]} />
          <StudioLight intensity={0.9} />
          <directionalLight position={[2, 4, 3]} intensity={1.8} />
        </Suspense>
      </Canvas>
    </div>
  );
}
