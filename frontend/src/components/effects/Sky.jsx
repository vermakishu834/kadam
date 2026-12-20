// A living sky, drawn by a small GPU program (shaders/sky.frag.glsl).
// Every block on screen is one flat colour, so the canvas is tiny (one pixel per block, around
// 6,000 in total) and CSS enlarges it without smoothing. Plain WebGL: no Three.js needed.
import { useEffect, useRef } from 'react';
import { gsap, REDUCED } from '../../motion/gsap.js';
import fragment from '../../three/shaders/sky.frag.glsl?raw';

const BLOCK = { width: 16, height: 12 }; // the 4:3 step of the logo, in CSS pixels
const vertex = 'attribute vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }';

// From the far sky to the sun. Indigo text stays readable on all of them.
const DAY = ['#f9a11b', '#fbac30', '#fdb845', '#fec65f', '#ffdc93'];
const DUSK = ['#f0851f', '#f39228', '#f6a034', '#f9b045', '#ffcb6b'];
const toRgb = (colours) => colours.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

// The browser compiles in the background. Asking for anything else too early would freeze the page
// until it is done, so ask only this question, once per frame.
function whenLinked(gl, program, start) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let frame = 0;
  const check = () => {
    if (gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      frame = requestAnimationFrame(check);
      return;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(`Sky shader: ${gl.getProgramInfoLog(program)}`);
    else start();
  };
  check();
  return () => cancelAnimationFrame(frame);
}

// state: a ref to { evening, sunX, sunY, sunSize, hidden }. GSAP changes it, this component only reads it.
export default function Sky({ state, className = '' }) {
  const root = useRef(null);

  useEffect(() => {
    // Start two frames later, so this work does not pile up on top of the page being built.
    let stop = () => {};
    let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => (stop = startSky(root.current, state) ?? stop))));
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [state]);

  return <div ref={root} className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true" />;
}

// Returns a function that stops everything and frees the memory.
function startSky(holder, state) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return; // the flat saffron behind it is a fine sky too
  canvas.style.cssText = 'position:absolute;top:0;left:0;width:0;image-rendering:pixelated'; // no size until the first drawing
  holder.append(canvas);

  const program = createProgram(gl);
  let stop = () => {};
  const cancel = whenLinked(gl, program, () => {
    gl.useProgram(program);
    // One triangle larger than the screen covers every pixel.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const at = (name) => gl.getUniformLocation(program, name);
    const uniforms = { grid: at('uGrid'), aspect: at('uAspect'), time: at('uTime'), evening: at('uEvening'), sun: at('uSun'), pointer: at('uPointer') };
    gl.uniform3fv(at('uDay'), toRgb(DAY));
    gl.uniform3fv(at('uDusk'), toRgb(DUSK));

    const pointer = { x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, heat: 0 };
    let time = 20;

    const draw = () => {
      const s = state.current;
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.evening, s.evening);
      gl.uniform3f(uniforms.sun, s.sunX, s.sunY, s.sunSize);
      gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.heat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (_, ms) => {
      if (state.current.hidden) return; // covered by the night
      const dt = Math.min(ms, 100) / 1000;
      time += dt;
      const k = 1 - Math.exp(-dt * 5);
      pointer.x += (pointer.toX - pointer.x) * k;
      pointer.y += (pointer.toY - pointer.y) * k;
      pointer.heat *= Math.exp(-dt * 0.9); // cools down when the mouse rests
      draw();
    };

    const resize = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      canvas.width = Math.max(1, Math.ceil(width / BLOCK.width));
      canvas.height = Math.max(1, Math.ceil(height / BLOCK.height));
      canvas.style.width = `${canvas.width * BLOCK.width}px`;
      canvas.style.height = `${canvas.height * BLOCK.height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.grid, canvas.width, canvas.height);
      gl.uniform1f(uniforms.aspect, (canvas.width * BLOCK.width) / (canvas.height * BLOCK.height));
      draw();
    });
    resize.observe(holder);

    const move = (e) => {
      const box = holder.getBoundingClientRect();
      pointer.toX = (e.clientX - box.left) / box.width;
      pointer.toY = (e.clientY - box.top) / box.height;
      pointer.heat = Math.min(1, pointer.heat + Math.hypot(e.movementX, e.movementY) / 260);
    };

    // Runs only while the sky is on screen. With reduced motion it is a still picture.
    const still = window.matchMedia(REDUCED).matches;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      gsap.ticker.remove(tick);
      if (isIntersecting) gsap.ticker.add(tick);
    });
    if (!still) {
      watch.observe(holder);
      window.addEventListener('pointermove', move, { passive: true });
    }

    stop = () => {
      gsap.ticker.remove(tick);
      watch.disconnect();
      resize.disconnect();
      window.removeEventListener('pointermove', move);
    };
  });

  return () => {
    cancel();
    stop();
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few contexts
    canvas.remove();
  };
}
