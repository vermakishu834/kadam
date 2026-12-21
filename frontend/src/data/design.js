// A design from the customizer, written as a short code for its link: /customize/kesar?c=..m......
// One letter per part, in the order of the model's parts: "." keeps the colour we made, a to p is
// one of the sixteen swatches. The code holds nothing but colours, so a shared link can only ever
// show a design: no price, no person, nothing to trust.
import { SWATCHES } from './swatches.js';
import { MODELS } from '../three/shoe/models.js';

const KEEP = '.';
const letter = (i) => String.fromCharCode(97 + i);

export const partsOf = (product) => MODELS[product.type].regions;

// The colours of a design: the product's own colours with the code's changes on top.
// A code of the wrong length or with other letters is ignored as a whole.
export function readDesign(product, code) {
  const parts = partsOf(product);
  const colours = { ...product.regionColours };
  const valid = new RegExp(`^[a-${letter(SWATCHES.length - 1)}${KEEP}]{${parts.length}}$`);
  if (!code || !valid.test(code)) return colours;
  parts.forEach(({ id }, i) => {
    if (code[i] !== KEEP) colours[id] = SWATCHES[code.charCodeAt(i) - 97].hex;
  });
  return colours;
}

// The code of a design, or null when nothing differs from the product.
export function writeDesign(product, colours) {
  const code = partsOf(product)
    .map(({ id }) => {
      const at = SWATCHES.findIndex(({ hex }) => hex === colours[id]);
      return colours[id] === product.regionColours[id] || at < 0 ? KEEP : letter(at);
    })
    .join('');
  return code.replaceAll(KEEP, '') ? code : null;
}
