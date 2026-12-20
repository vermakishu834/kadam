// The three design directions. Everything that differs between them, as data.
export const DIRECTIONS = [
  {
    id: 'night',
    name: 'Night Run',
    idea: 'A shoe caught in neon at 2 am. Black space, one red light, tall condensed type.',
    product: { name: 'Kadam Raat', price: 6499, line: 'Reflective mesh, made for empty roads' },
    colors: [
      ['Black', '#0a0a0c'],
      ['Asphalt', '#17171b'],
      ['Steel', '#9aa3ad'],
      ['Lamp', '#f2f4f6'],
      ['Neon', '#ff3355'],
    ],
    fonts: ['Anybody', 'Instrument Sans'],
    shoe: {
      upper: '#1a1a1f', accents: '#ff3355', laces: '#dfe3e8', tabs: '#ff3355', lining: '#101014',
      midsole: '#2a2a30', outsole: '#ff3355', heel: '#0d0d10', eyelets: '#7b828b',
    },
    // x and y are fractions of the screen from its centre; turn is added while scrolling.
    pose: { x: 0.04, y: -0.04, scale: 1.45, rotation: [0.1, -0.5, 0.06], turn: 1.6 },
    portrait: { x: 0, y: 0, scale: 0.68 },
    light: { env: 0.22, key: ['#cdd8e6', 1.1], rim: ['#ff3355', 9], fill: ['#4d7dff', 4] },
  },
  {
    id: 'daylight',
    name: 'Daylight',
    idea: 'A magazine page. White space, one huge sentence, and blue only where you act.',
    product: { name: 'Kadam Aero', price: 5999, line: 'Our lightest daily shoe' },
    colors: [
      ['Paper', '#f3f4f5'],
      ['Mist', '#e1e4e8'],
      ['Stone', '#6a7079'],
      ['Ink', '#0d0d0f'],
      ['Cobalt', '#1f4dff'],
    ],
    fonts: ['Archivo', 'Archivo'],
    shoe: {
      upper: '#eceff2', accents: '#1f4dff', laces: '#ffffff', tabs: '#1f4dff', lining: '#aeb5bf',
      midsole: '#ffffff', outsole: '#1f4dff', heel: '#15161a', eyelets: '#c3c9d1',
    },
    pose: { x: 0.22, y: -0.18, scale: 1.3, rotation: [0.16, -0.35, 0], turn: 1.1 },
    portrait: { x: 0, y: -0.08, scale: 0.64 },
    light: { env: 0.95, key: ['#ffffff', 2.2], rim: ['#ffffff', 1], fill: ['#dfe8ff', 0.6] },
    shadow: 0.35,
  },
  {
    id: 'kesar',
    name: 'Kesar',
    idea: 'The colours of an Indian street at noon, cut into the steps of our own logo.',
    product: { name: 'Kadam Kesar', price: 6299, line: 'Indigo mesh with a saffron stride', hindi: 'केसर' },
    colors: [
      ['Saffron', '#f9a11b'],
      ['Indigo', '#23256b'],
      ['Clay', '#b8452a'],
      ['Rice', '#fff3dc'],
      ['Midnight', '#14153f'],
    ],
    fonts: ['Anek Devanagari', 'Hanken Grotesk'],
    shoe: {
      upper: '#2b2e86', accents: '#f9a11b', laces: '#fff3dc', tabs: '#c94f2f', lining: '#b8452a',
      midsole: '#fff3dc', outsole: '#b8452a', heel: '#1a1b52', eyelets: '#f9a11b',
    },
    pose: { x: 0.195, stand: 0.64, scale: 1.16, rotation: [0.06, -0.42, 0], turn: 0.9 },
    portrait: { x: 0.05, stand: 0.58, scale: 0.58 },
    light: { env: 0.8, key: ['#fff1d8', 2.6], rim: ['#ffcf7a', 2], fill: ['#8d90ff', 0.8] },
    shadow: 0.45,
  },
];

export const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
