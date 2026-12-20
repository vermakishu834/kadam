// The dust that jumps up when the shoe lands. Its whole flight is one formula of its age.
attribute vec4 aSeed;
attribute float aBurst;  // which of the three bursts this speck belongs to

uniform vec4 uBurst[3];  // x, y of the landing, age (0 to 1), strength
uniform float uScale;    // size of the shoe
uniform float uScrolled; // in world units
uniform float uPixel;

varying float vLight;

void main() {
  vec4 burst = uBurst[int(aBurst + 0.5)];
  float age = burst.z;
  float out1 = 1.0 - exp(-age * 5.0); // fast at first, then the air slows it down

  // Start under the sole, then fly away from its middle.
  float along = aSeed.x * 2.0 - 1.0;
  vec3 p = vec3(burst.x + along * uScale, burst.y, (aSeed.z - 0.5) * 0.9 * uScale);
  p.x += (sign(along) * mix(0.1, 0.75, aSeed.y) + along * 0.35) * out1 * burst.w * uScale;
  p.y += mix(0.06, 0.8, aSeed.w * aSeed.w) * (out1 - age * age * 0.75) * burst.w * uScale;
  p.y = max(p.y, burst.y) + uScrolled + 0.02;

  vLight = step(0.001, age) * step(age, 0.999) * step(0.001, burst.w);

  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  float size = mix(5.0, 22.0, aSeed.y * aSeed.w) * (1.0 - age * age);
  gl_PointSize = vLight * uPixel * size * uScale * (6.0 / -view.z);
}
