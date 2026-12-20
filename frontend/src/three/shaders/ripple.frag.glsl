// Changes one picture into another with a wave that starts at the pointer.
// The edge between the two pictures is cut into blocks, like the steps of the logo.
precision highp float;

uniform sampler2D uSide; // 900 x 518
uniform sampler2D uPose; // 900 x 675, the shape of the canvas
uniform vec2 uSize; // canvas, in pixels
uniform vec2 uOrigin; // where the wave started, 0 to 1 from the top left
uniform vec2 uPointer;
uniform float uProgress; // 0 side, 1 pose
uniform float uForce; // how fast the pointer is moving
uniform float uTime;

const vec2 SHAPE = vec2(4.0 / 3.0, 1.0);
const vec2 BLOCK = vec2(4.0, 3.0) / 72.0;
const float WIDTH = 0.16;

vec4 look(sampler2D picture, vec2 uv) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture2D(picture, uv) * inside.x * inside.y;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
  vec2 p = uv * SHAPE;
  vec2 origin = uOrigin * SHAPE;

  // The wave front travels from the pointer to the farthest corner.
  float farthest = length(max(origin, SHAPE - origin));
  float front = mix(-WIDTH * 2.5, farthest + WIDTH * 2.5, uProgress);
  vec2 away = p - origin;
  float ring = exp(-pow((length(away) - front) / WIDTH, 2.0));
  vec2 push = normalize(away + 1e-4) * ring * 0.1;

  // Small rings around the moving pointer.
  vec2 near = p - uPointer * SHAPE;
  float d = length(near);
  push += normalize(near + 1e-4) * sin(d * 34.0 - uTime * 9.0) * exp(-d * 5.0) * uForce * 0.02;

  vec2 from = uv - push / SHAPE;
  vec2 block = (floor(p / BLOCK) + 0.5) * BLOCK;
  float changed = step(distance(block, origin), front);
  vec4 side = look(uSide, vec2(from.x, (from.y - 0.5) * 675.0 / 518.0 + 0.5));
  gl_FragColor = mix(side, look(uPose, from), changed);
}
