// Specks of dust floating in the sunlight. The graphics card works out every position from a
// few random numbers and the time, so JavaScript never touches the thousands of specks.
attribute vec4 aSeed;    // four random numbers from 0 to 1

uniform float uTime;
uniform vec2 uView;      // size of the visible area, in world units
uniform vec3 uPointer;   // x, y in world units, and strength
uniform vec3 uShoe;      // x, y and size: specks are brightest around the shoe
uniform float uTravel;   // how many stairs the shoe has climbed
uniform float uScrolled; // how far the section has left the screen
uniform float uPixel;    // device pixels per CSS pixel
uniform float uAmount;   // 0 hides them all

varying float vLight;

void main() {
  float depth = aSeed.z; // 0 is far away, 1 is close to the eye
  float far = mix(1.35, 0.75, depth);

  // Drift slowly upwards. fract() brings a speck that leaves one side back on the other.
  float x = fract(aSeed.x - uTravel * mix(0.1, 0.32, depth) + sin(uTime * 0.11 + aSeed.w * 40.0) * 0.02);
  float y = fract(aSeed.y - uTravel * mix(0.04, 0.12, depth) + uTime * mix(0.006, 0.02, aSeed.w));
  vec3 p = vec3((x - 0.5) * uView.x * far * 1.1, (y - 0.5) * uView.y * far * 1.1, mix(-2.0, 1.5, depth));
  p.x += sin(uTime * 0.5 + aSeed.w * 60.0) * 0.06;
  p.y += uScrolled * uView.y;

  // Part around the pointer: the closer, the further it is pushed.
  vec2 away = p.xy - uPointer.xy;
  float distance2 = dot(away, away);
  p.xy += normalize(away + 0.0001) * exp(-distance2 * 2.6) * 0.75 * uPointer.z;

  // A speck turning in the light: mostly dim, sometimes a bright flash.
  float flash = pow(0.5 + 0.5 * sin(uTime * mix(0.5, 1.6, aSeed.x) + aSeed.w * 90.0), 6.0);
  float near = exp(-dot(p.xy - uShoe.xy, p.xy - uShoe.xy) / (uShoe.z * uShoe.z));
  near *= smoothstep(-0.28, -0.1, (p.y - uShoe.y) / uView.y); // none below the ground
  // Dim specks are not drawn at all (see block.frag), so the air stays clear away from the shoe.
  vLight = uAmount * near * (0.12 + flash) * 1.1;

  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  // Most are tiny, a few are large.
  gl_PointSize = uPixel * mix(2.5, 9.0, pow(aSeed.w, 9.0)) * (6.0 / -view.z);
}
