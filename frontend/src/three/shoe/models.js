// The three shoe types. Each model stands the same way (toe +x, sole on y = 0, 29.8 cm long),
// so every page can show any of them. Parts and colours come from the model scripts:
// shoe.json from `npm run model`, chelsea.json and loafer.json from `npm run types`.
import sneaker from '../../data/shoe.json';
import chelsea from '../../data/chelsea.json';
import loafer from '../../data/loafer.json';

export const MODELS = {
  sneaker: {
    label: 'Sneaker',
    url: { high: '/models/shoe-2k.glb', low: '/models/shoe-1k.glb' },
    bytes: { high: 1607272, low: 563112 }, // used when the server does not send a size
    regions: sneaker.regions,
    presets: sneaker.presets,
    mark: 'accents',
    credit: 'Shoe model © 2021 Shopify, CC BY 4.0, modified.',
  },
  chelsea: {
    label: 'Chelsea boot',
    url: { high: '/models/chelsea-2k.glb', low: '/models/chelsea-1k.glb' },
    bytes: { high: 1337156, low: 471484 },
    regions: chelsea.regions,
    presets: chelsea.presets,
    mark: chelsea.mark,
    credit: `${chelsea.credit}.`,
  },
  loafer: {
    label: 'Loafer',
    url: { high: '/models/loafer-2k.glb', low: '/models/loafer-1k.glb' },
    bytes: { high: 1519300, low: 589852 },
    regions: loafer.regions,
    presets: loafer.presets,
    mark: loafer.mark,
    credit: `${loafer.credit}.`,
  },
};
