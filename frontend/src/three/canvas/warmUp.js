// Gets the graphics card ready while the intro is playing. Building a shader can take a second on
// a phone. If the first drawing has to wait for that, the whole page freezes, so everything is
// built in the background here, and nothing is drawn before it is done.
import { BufferGeometry, HalfFloatType, Mesh, PMREMGenerator, WebGLRenderTarget } from 'three';

export const REFLECTIONS = 256; // size of the studio light picture, see StudioLight.jsx

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// Runs `build` as if we were drawing into a texture, which needs its own version of each shader.
function offscreen(gl, target, build) {
  gl.setRenderTarget(target);
  const result = build();
  gl.setRenderTarget(null);
  return result;
}

// three.js blurs the studio light for rough and smooth materials with a very large shader, and it
// waits for that shader. Building the same one first means it finds it ready.
// This uses inner parts of three.js 0.183; if they change, we only lose the head start.
async function prepareReflections(gl, camera) {
  const blur = new PMREMGenerator(gl);
  if (!blur._setSize || !blur._allocateTargets) return () => {};
  blur._setSize(REFLECTIONS);
  const target = blur._allocateTargets();
  await offscreen(gl, target, () => {
    blur.compileCubemapShader();
    const materials = [blur._cubemapMaterial, blur._ggxMaterial].filter(Boolean);
    return Promise.all(materials.map((material) => gl.compileAsync(new Mesh(new BufferGeometry(), material), camera)));
  });
  return () => {
    target.dispose();
    blur.dispose();
  };
}

export async function warmUp(gl, scene, camera) {
  const release = await prepareReflections(gl, camera);
  await gl.compileAsync(scene, camera); // for the screen
  release();
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  await offscreen(gl, target, () => gl.compileAsync(scene, camera)); // for the glow
  target.dispose();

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
