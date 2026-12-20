// Bloom for a see-through canvas. The usual way sends the whole picture through the effect, which
// leaves pale fringes where the shoe meets the page. Here the scene is drawn normally, and only the
// glow is added on top: a small copy of the scene, keep the brightest parts, blur, add.
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BloomEffect } from 'postprocessing';
import { AddEquation, CustomBlending, HalfFloatType, Mesh, OneFactor, OrthographicCamera, PlaneGeometry, ShaderMaterial, Vector2, WebGLRenderTarget, ZeroFactor } from 'three';
import { stage } from '../canvas/stage.js';

const SIZE = 0.5; // the copy needs only half the width and height
const buffer = new Vector2();

export default function Glow() {
  const { gl, size, viewport } = useThree();

  const fx = useMemo(() => {
    const copy = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 0 });
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, radius: 0.7, levels: 6 });
    bloom.initialize(gl, true, HalfFloatType);
    const material = new ShaderMaterial({
      uniforms: { uMap: { value: null }, uStrength: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uStrength;
        void main() { gl_FragColor = vec4(min(texture2D(uMap, vUv).rgb * uStrength, 1.0), 1.0); }`,
      // Add the light but leave the transparency of the canvas alone.
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    return { copy, bloom, material, quad, camera: new OrthographicCamera() };
  }, [gl]);

  useEffect(() => {
    gl.getDrawingBufferSize(buffer);
    const width = Math.max(1, Math.round(buffer.x * SIZE));
    const height = Math.max(1, Math.round(buffer.y * SIZE));
    fx.copy.setSize(width, height);
    fx.bloom.setSize(width, height);
    fx.bloom.update(gl, fx.copy, 0); // one empty run builds its shaders now instead of later
    gl.setRenderTarget(null);
  }, [gl, fx, size.width, size.height, viewport.dpr]);

  useEffect(
    () => () => {
      fx.copy.dispose();
      fx.bloom.dispose();
      fx.material.dispose();
      fx.quad.geometry.dispose();
    },
    [fx],
  );

  // A priority above 0 means: this component now draws the frame, React Three Fiber does not.
  useFrame(({ scene, camera }, delta) => {
    if (stage.glow > 0.01) {
      gl.setRenderTarget(fx.copy);
      gl.clear();
      gl.render(scene, camera);
      fx.bloom.update(gl, fx.copy, delta);
      gl.setRenderTarget(null);
    }
    gl.render(scene, camera);
    if (stage.glow > 0.01) {
      fx.material.uniforms.uMap.value = fx.bloom.texture;
      fx.material.uniforms.uStrength.value = stage.glow;
      gl.autoClear = false;
      gl.render(fx.quad, fx.camera);
      gl.autoClear = true;
    }
  }, 1);

  return null;
}
