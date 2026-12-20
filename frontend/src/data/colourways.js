// The colours of every shoe by name: COLOURWAYS.kesar.upper. They are written in products.json, a
// colour for each of the nine parts. See src/three/shoe/ShoeModel.jsx.
import products from './products.json';

export const COLOURWAYS = Object.fromEntries(products.map(({ slug, regionColours }) => [slug, regionColours]));
