import { Color } from 'three';
import { MODELS } from './models.js';

// The sneaker's parts, used by the pages that only show the sneaker.
export const REGIONS = MODELS.sneaker.regions;
export const PRESETS = MODELS.sneaker.presets;

export const createRegionColors = (palette, regions = REGIONS) => regions.map(({ id }) => new Color(palette[id]));

// Adds one step to three's normal PBR shader: final colour = fabric detail x colour of this part.
// Lights, shadows and reflections keep working because the rest of the shader is untouched.
// The KADAM mark takes the colour of the model's `mark` part.
export function addRegionColors(material, colors, model = MODELS.sneaker) {
  const { regions } = model;
  const markColor = regions.findIndex(({ id }) => id === model.mark);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRegionColors = { value: colors };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _region;\nvarying float vRegion;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = _region;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uRegionColors[${regions.length}];\nvarying float vRegion;`,
      )
      // The detail texture is stored at half brightness, so it is doubled here.
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 partColor = uRegionColors[int(vRegion + 0.5)];
        // The mark is a distance field in the alpha channel. Its edge sits at 0.625, and
        // fwidth() keeps that edge about one screen pixel wide at any zoom.
        float field = sampledDiffuseColor.a;
        float soft = max(fwidth(field), 0.001);
        float mark = 1.0 - smoothstep(0.625 - soft, 0.625 + soft, field);
        partColor = mix(partColor, uRegionColors[${markColor}], mark);
        diffuseColor.rgb *= 2.0 * partColor;
        // Seen from behind (inside a boot with no insole) a surface reads as shadow, not tread.
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.18;`,
      );
  };
  material.customProgramCacheKey = () => `kadam-regions-${regions.length}-${markColor}`;
  return material;
}
