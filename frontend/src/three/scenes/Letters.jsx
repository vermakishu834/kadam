// The word KADAM as a 3D staircase. The letters come from our logo drawing, pulled into the third
// dimension. `stage.letters` says what they do; the scroll timeline in pages/home/letters.js moves it.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, ExtrudeGeometry, MeshStandardMaterial } from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { LETTERS, STEP, middleAt } from '../../data/letterStairs.js';
import { stage, view } from '../canvas/stage.js';

const DEPTH = 0.55; // in letter heights
const PILLAR = 6; // long enough to always leave the screen

function letterGeometry({ path, middle }) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`);
  const geometry = new ExtrudeGeometry(SVGLoader.createShapes(paths[0]), {
    depth: DEPTH * 100,
    bevelSize: 1.2,
    bevelThickness: 1.2,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // SVG counts downwards, 3D upwards. A half turn (not a mirror) keeps the surface facing out.
  geometry.rotateX(Math.PI);
  geometry.translate(-middle * 100, 100, (DEPTH * 100) / 2);
  return geometry.scale(0.01, 0.01, 0.01);
}

export default function Letters() {
  const group = useRef(null);
  const stairs = useRef([]);
  const letters = useRef([]);

  const { shapes, pillars, clay, saffron } = useMemo(
    () => ({
      shapes: LETTERS.map(letterGeometry),
      pillars: LETTERS.map(({ left, right, middle }, i) => {
        // Every pillar reaches halfway to its neighbours, so there is no gap between the stairs.
        const from = i ? (LETTERS[i - 1].right + left) / 2 : left - 0.06;
        const to = i < LETTERS.length - 1 ? (right + LETTERS[i + 1].left) / 2 : right + 0.06;
        return new BoxGeometry(to - from, PILLAR, DEPTH * 1.5).translate((from + to) / 2 - middle, -PILLAR / 2, 0);
      }),
      clay: new MeshStandardMaterial({ color: '#b8452a', roughness: 0.42 }),
      saffron: new MeshStandardMaterial({ color: '#f9a11b', roughness: 0.6 }),
    }),
    [],
  );
  useEffect(() => () => [...shapes, ...pillars, clay, saffron].forEach((part) => part.dispose()), [shapes, pillars, clay, saffron]);

  useFrame(({ size }) => {
    const { on, at, size: part, rise, press } = stage.letters;
    group.current.visible = on > 0;
    if (!on) return;
    const { width, height } = view(size);
    const scale = part * height;
    // The stairs move under the shoe: the letter at position `at` always meets its sole.
    group.current.scale.setScalar(scale);
    group.current.position.set(stage.shoe.x * width - middleAt(at) * scale, (0.5 - stage.shoe.ground) * height - (1 + at * STEP) * scale, 0);
    LETTERS.forEach((_, i) => {
      const up = rise[i];
      stairs.current[i].position.y = i * STEP - (1 - up) * 3.2;
      letters.current[i].scale.set(1, 1 - press[i], 0.06 + 0.94 * up); // squashed by the landing
      letters.current[i].rotation.y = (1 - up) * -1.1;
    });
  });

  return (
    <group ref={group} visible={false}>
      {LETTERS.map(({ middle }, i) => (
        <group key={middle} ref={(el) => (stairs.current[i] = el)} position-x={middle}>
          <mesh ref={(el) => (letters.current[i] = el)} geometry={shapes[i]} material={clay} />
          <mesh geometry={pillars[i]} material={saffron} />
        </group>
      ))}
    </group>
  );
}
