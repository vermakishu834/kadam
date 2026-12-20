// How much work the 3D scene may do on this device.
// `shoe` is the model file: the 1K version is a third of the size.
export const TIERS = {
  high: { dpr: 2, shoe: 'high', particles: 4000, effects: 'full' },
  medium: { dpr: 1.5, shoe: 'low', particles: 1500, effects: 'bloom' },
  low: { dpr: 1, shoe: 'low', particles: 300, effects: 'none' },
};
const ORDER = ['high', 'medium', 'low'];

export const lowerTier = (tier) => ORDER[Math.min(ORDER.indexOf(tier) + 1, ORDER.length - 1)];

// A first guess. The scene measures the real frame rate afterwards and steps down if needed.
export function pickTier() {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = navigator.deviceMemory ?? 8; // Safari and Firefox do not tell
  const phone = window.matchMedia('(pointer: coarse)').matches;
  if (navigator.connection?.saveData || cores <= 2 || memory <= 2) return 'low';
  if (phone || cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export function hasWebGL() {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext(); // give the test context back
    return Boolean(context);
  } catch {
    return false;
  }
}
