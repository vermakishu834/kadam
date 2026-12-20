import { Color } from 'three';
import shoe from '../../data/shoe.json';

export const REGIONS = shoe.regions;
export const PRESETS = shoe.presets;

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
        '#include <map_fragment>\ndiffuseColor.rgb *= 2.0 * uRegionColors[int(vRegion + 0.5)];',
      );
  };
  material.customProgramCacheKey = () => `kadam-regions-${REGIONS.length}`;
  return material;
}
