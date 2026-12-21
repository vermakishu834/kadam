import { Color } from 'three';
import { MODELS } from './models.js';

// The sneaker's parts, used by the pages that only show the sneaker.
export const REGIONS = MODELS.sneaker.regions;
export const PRESETS = MODELS.sneaker.presets;

export const createRegionColors = (palette, regions = REGIONS) => regions.map(({ id }) => new Color(palette[id]));

// Adds one step to three's normal PBR shader: final colour = fabric detail x colour of this part.
// Lights, shadows and reflections keep working because the rest of the shader is untouched.
// The KADAM mark takes the colour of the model's `mark` part.
// `yours` and `seam` belong to the customizer: right of the seam (in pixels of whatever is being
// drawn, see ShoeModel) the shoe wears the second colouring. Every page has them, so there is only
// one shader to compile.
export function addRegionColors(material, colors, model = MODELS.sneaker, yours = colors, seam = { value: 1e9 }) {
  const { regions } = model;
  const markColor = regions.findIndex(({ id }) => id === model.mark);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRegionColors = { value: colors };
    shader.uniforms.uYours = { value: yours };
    shader.uniforms.uSeam = seam;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _region;\nvarying float vRegion;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = _region;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uRegionColors[${regions.length}];\nuniform vec3 uYours[${regions.length}];\nuniform float uSeam;\nvarying float vRegion;`,
      )
      // The detail texture is stored at half brightness, so it is doubled here.
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        int part = int(vRegion + 0.5);
        bool yours = gl_FragCoord.x > uSeam;
        vec3 partColor = yours ? uYours[part] : uRegionColors[part];
        // The mark is a distance field in the alpha channel. Its edge sits at 0.625, and
        // fwidth() keeps that edge about one screen pixel wide at any zoom.
        float field = sampledDiffuseColor.a;
        float soft = max(fwidth(field), 0.001);
        float mark = 1.0 - smoothstep(0.625 - soft, 0.625 + soft, field);
        partColor = mix(partColor, yours ? uYours[${markColor}] : uRegionColors[${markColor}], mark);
        diffuseColor.rgb *= 2.0 * partColor;
        // Seen from behind (inside a boot with no insole) a surface reads as shadow, not tread.
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.18;`,
      );
  };
  material.customProgramCacheKey = () => `kadam-regions-${regions.length}-${markColor}`;
  return material;
}
