import { Color } from 'three';
import shoe from '../../data/shoe.json';

export const REGIONS = shoe.regions;
export const PRESETS = shoe.presets;

// The KADAM mark on the heel uses the same colour as the side panels.
const MARK_COLOR = REGIONS.findIndex(({ id }) => id === 'accents');

export const createRegionColors = (palette) => REGIONS.map(({ id }) => new Color(palette[id]));

// Adds one step to three's normal PBR shader: final colour = fabric detail x colour of this part.
// Lights, shadows and reflections keep working because the rest of the shader is untouched.
export function addRegionColors(material, colors) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRegionColors = { value: colors };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _region;\nvarying float vRegion;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = _region;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uRegionColors[${REGIONS.length}];\nvarying float vRegion;`,
      )
      // The detail texture is stored at half brightness, so it is doubled here.
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 partColor = uRegionColors[int(vRegion + 0.5)];
        // The heel mark is a distance field in the alpha channel. Its edge sits at 0.625, and
        // fwidth() keeps that edge about one screen pixel wide at any zoom.
        float field = sampledDiffuseColor.a;
        float soft = max(fwidth(field), 0.001);
        float mark = 1.0 - smoothstep(0.625 - soft, 0.625 + soft, field);
        partColor = mix(partColor, uRegionColors[${MARK_COLOR}], mark);
        diffuseColor.rgb *= 2.0 * partColor;`,
      );
  };
  material.customProgramCacheKey = () => `kadam-regions-${REGIONS.length}`;
  return material;
}
