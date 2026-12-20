// Every speck is a small flat block with the 4:3 shape of the logo step.
uniform vec3 uColor;
uniform float uGlow; // above 1 the colour is brighter than white, which the glow pass picks up

varying float vLight;

void main() {
  if (vLight < 0.1 || abs(gl_PointCoord.y - 0.5) > 0.375) discard;
  gl_FragColor = vec4(uColor * uGlow, min(vLight, 1.0));
  #include <colorspace_fragment>
}
