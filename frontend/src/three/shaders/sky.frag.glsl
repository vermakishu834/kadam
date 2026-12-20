// The sky behind the hero. This program runs once for every block and answers one question:
// which of the five colours is this block?
precision highp float;

uniform vec2 uGrid;      // blocks across and down
uniform float uAspect;   // screen width divided by height
uniform float uTime;     // seconds
uniform float uEvening;  // 0 = noon, 1 = evening, from the scroll position
uniform vec3 uSun;       // x, y (0 to 1 from the top left) and radius in screen heights
uniform vec3 uPointer;   // x, y and strength
uniform vec3 uDay[5];    // from the far sky to the sun itself
uniform vec3 uDusk[5];

// A repeatable random number for a grid point.
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Value noise: random numbers on a grid, blended smoothly in between. Looks like soft hills.
float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  // Centre of this block, measured in screen heights so a circle stays round.
  vec2 uv = vec2(gl_FragCoord.x, uGrid.y - gl_FragCoord.y) / uGrid;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float toSun = distance(p, vec2(uSun.x * uAspect, uSun.y));

  // Warm air: two layers of noise drifting upwards at different speeds bend the rings.
  float air = noise(p * 3.2 + vec2(uTime * 0.05, uTime * 0.16)) * 0.65
            + noise(p * 7.5 + vec2(-uTime * 0.07, uTime * 0.3)) * 0.35;
  float edge = smoothstep(uSun.z * 0.8, uSun.z * 2.2, toSun); // the sun itself stays calm
  float d = toSun - uSun.z + (air - 0.5) * mix(0.03, 0.34, edge);

  // The pointer heats the air around it.
  float near = distance(p, vec2(uPointer.x * uAspect, uPointer.y));
  d -= uPointer.z * 0.3 * exp(-near * near * 26.0);

  // Cut the smooth distance into steps: 4 is the sun, 0 the far sky.
  float level = d < 0.0 ? 4.0 : 3.0 - min(floor(d / 0.17), 3.0);

  vec3 colour = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    if (float(i) == level) colour = mix(uDay[i], uDusk[i], uEvening);
  }
  gl_FragColor = vec4(colour, 1.0);
}
