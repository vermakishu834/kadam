// Development page for the AR files (public/models/ar/, made by `cd scripts && npm run ar`).
//   /lab/ar?shoe=raat            shows the baked file, to compare it with the live shoe (&turn=-1.3: heel)
//   /lab/ar?shoe=raat&export=1   also turns it into an iPhone file (USDZ); the script saves it
// Plain three.js on purpose: this is exactly what an AR app receives, without our shader.
import { useEffect, useRef, useState } from 'react';
import { ACESFilmicToneMapping, AmbientLight, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { strToU8, unzipSync, zipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { PRODUCTS, findProduct } from '../../data/catalogue.js';

const base64 = (buffer) => {
  let text = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
};

// three's exporter saves textures as PNG (about 6 MB per shoe). Quick Look also reads JPEG, a quarter
// of the size, so the textures are re-encoded and the file is zipped again. USDZ needs every file's
// data to start at a multiple of 64 bytes: an "extra" field of the right length pads each header.
async function smaller(usdz) {
  const files = unzipSync(new Uint8Array(usdz));
  const out = {};
  let model = new TextDecoder().decode(files['model.usda']);
  for (const [name, data] of Object.entries(files)) {
    if (!name.endsWith('.png')) continue;
    const bitmap = await createImageBitmap(new Blob([data], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    const jpeg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
    out[name.replace('.png', '.jpg')] = new Uint8Array(await jpeg.arrayBuffer());
    model = model.replaceAll(name, name.replace('.png', '.jpg'));
  }
  for (const [name, data] of Object.entries(files)) if (!name.endsWith('.png')) out[name] = data;
  out['model.usda'] = strToU8(model);
  // model.usda must stay the first file.
  const ordered = Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a === 'model.usda' ? -1 : b === 'model.usda' ? 1 : 0)));
  let offset = 0;
  for (const [name, data] of Object.entries(ordered)) {
    const header = 30 + name.length + 4; // local header + name + extra field's id and length
    const pad = (64 - ((offset + header) % 64)) % 64;
    ordered[name] = [data, { extra: { 12345: new Uint8Array(pad) } }];
    offset += header + pad + data.length;
  }
  return zipSync(ordered, { level: 0 });
}

export default function ArLab() {
  const query = new URLSearchParams(window.location.search);
  const product = findProduct(query.get('shoe')) ?? PRODUCTS[0];
  const exporting = query.has('export');
  const holder = useRef(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    let alive = true;
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.setSize(720, 480);
    holder.current.append(renderer.domElement);
    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 720 / 480, 0.01, 10);
    const turn = Number(query.get('turn') ?? 0); // ?turn=-1.3 shows the heel
    camera.position.set(Math.sin(turn) * 0.75, 0.12, Math.cos(turn) * 0.75);
    camera.lookAt(0, 0.06, 0);
    const sun = new DirectionalLight('#fff1d8', 2.6);
    sun.position.set(0.5, 1, 1);
    scene.add(new AmbientLight('#ffffff', 1.2), sun);

    new GLTFLoader().load(`/models/ar/${product.slug}.glb`, async ({ scene: shoe }) => {
      if (!alive) return;
      scene.add(shoe);
      renderer.render(scene, camera);
      if (exporting) {
        const usdz = await smaller(await new USDZExporter().parseAsync(shoe, { quickLookCompatible: true }));
        window.__usdz = base64(usdz);
        setSize(Math.round(usdz.byteLength / 1024));
      }
      document.documentElement.dataset.ready = 'true';
    });
    return () => {
      alive = false;
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [product.slug, exporting]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="on-rice min-h-svh bg-surface p-8">
      <title>AR files, KADAM lab</title>
      <h1 className="font-display text-headline font-extrabold">AR file: {product.name}</h1>
      <p className="mt-2 text-caption">The colours are baked into the texture. Compare with /lab/products.{size && ` USDZ: ${size} KB.`}</p>
      <nav className="mt-4 flex flex-wrap gap-4 text-caption font-semibold">
        {PRODUCTS.map(({ slug, name }) => (
          <a key={slug} href={`/lab/ar?shoe=${slug}`} className="underline underline-offset-4">
            {name}
          </a>
        ))}
      </nav>
      <div ref={holder} className="mt-6" />
    </main>
  );
}
