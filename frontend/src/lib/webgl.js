// The few lines of plain WebGL that our small shaders share (the sky, the picture ripple).
const vertex = 'attribute vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }';

export function createProgram(gl, fragment) {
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
export function whenLinked(gl, program, start) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let frame = 0;
  const check = () => {
    if (gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      frame = requestAnimationFrame(check);
      return;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(`Shader: ${gl.getProgramInfoLog(program)}`);
    else start();
  };
  check();
  return () => cancelAnimationFrame(frame);
}

// One triangle larger than the canvas covers every pixel. Draw it with gl.drawArrays(gl.TRIANGLES, 0, 3).
export function coverScreen(gl, program) {
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
}
