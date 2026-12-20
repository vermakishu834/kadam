// The ripple on the product pictures. One small WebGL canvas is shared by all cards: it moves into the
// card under the pointer, draws the same picture, and lets a wave change it into the second one.
import { coverScreen, createProgram, whenLinked } from '../../lib/webgl.js';
import { gsap } from '../../motion/gsap.js';
import fragment from '../../three/shaders/ripple.frag.glsl?raw';

const UNIFORMS = ['uSide', 'uPose', 'uSize', 'uOrigin', 'uPointer', 'uProgress', 'uForce', 'uTime'];

// Returns null without WebGL 2. Then the cards use a simple fade.
export function createRipple() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { depth: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';

  const program = createProgram(gl, fragment);
  const uniforms = {};
  let linked = false;
  const cancel = whenLinked(gl, program, () => {
    coverScreen(gl, program);
    for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
    gl.uniform1i(uniforms.uPose, 1);
    linked = true;
  });

  const textures = new Map();
  const load = (url) => {
    if (!textures.has(url)) {
      const image = new Image();
      image.src = url;
      const loading = image.decode().then(() => {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE2); // 0 and 1 belong to the two pictures on screen
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D); // smooth when the picture is drawn smaller
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return texture;
      });
      loading.catch(() => textures.delete(url)); // try again at the next hover
      textures.set(url, loading);
    }
    return textures.get(url);
  };

  const state = { progress: 0, force: 0, time: 0, x: 0.5, y: 0.5 };
  let box = null; // the picture box under the pointer
  let drawnIn = null; // the box that holds the canvas

  const draw = (_, ms = 16) => {
    const dt = Math.min(ms, 100) / 1000;
    state.time += dt;
    state.force *= Math.exp(-dt * 3.5);
    gl.uniform2f(uniforms.uPointer, state.x, state.y);
    gl.uniform1f(uniforms.uProgress, state.progress);
    gl.uniform1f(uniforms.uForce, state.force);
    gl.uniform1f(uniforms.uTime, state.time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const follow = ({ clientX, clientY }) => {
    const r = box.getBoundingClientRect();
    state.x = (clientX - r.left) / r.width;
    state.y = (clientY - r.top) / r.height;
  };

  // Puts the normal picture back.
  const release = () => {
    gsap.ticker.remove(draw);
    gsap.killTweensOf(state);
    if (drawnIn) delete drawnIn.dataset.ripple; // CSS fades the picture in again
    canvas.remove();
    drawnIn = null;
  };

  return {
    load,
    async show(target, [side, pose], event) {
      box = target;
      follow(event);
      let pictures;
      try {
        pictures = await Promise.all([load(side), load(pose)]);
      } catch {
        return;
      }
      if (box !== target || !linked || gl.isContextLost()) return; // the pointer has moved on
      if (drawnIn !== target) {
        release();
        const ratio = Math.min(window.devicePixelRatio, 2);
        canvas.width = Math.round(target.offsetWidth * ratio);
        canvas.height = Math.round(target.offsetHeight * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniforms.uSize, canvas.width, canvas.height);
        pictures.forEach((texture, unit) => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, texture);
        });
        gl.uniform2f(uniforms.uOrigin, state.x, state.y);
        Object.assign(state, { progress: 0, force: 0 });
        draw(); // the first frame looks exactly like the picture it replaces
        target.append(canvas);
        target.dataset.ripple = '';
        drawnIn = target;
        gsap.ticker.add(draw);
      }
      gsap.to(state, { progress: 1, duration: 0.9, ease: 'sine.inOut', overwrite: true });
    },
    move(event) {
      if (!box) return;
      follow(event);
      state.force = Math.min(1, state.force + Math.hypot(event.movementX, event.movementY) / 120);
    },
    // The same wave runs back to where it came from.
    hide() {
      box = null;
      if (drawnIn) gsap.to(state, { progress: 0, duration: 0.7, ease: 'sine.inOut', overwrite: true, onComplete: release });
    },
    destroy() {
      cancel();
      box = null;
      release();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
