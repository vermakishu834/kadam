// Trims the two brand fonts to what the site needs. Run: npm run fonts
// Run it again after adding Hindi words to the site: only letters found in the source are kept.
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const OUT = new URL('../../frontend/src/assets/fonts/', import.meta.url);
const SOURCE = new URL('../../frontend/src/', import.meta.url);
const font = (name, file) => new URL(`../node_modules/@fontsource-variable/${name}/files/${file}.woff2`, import.meta.url);

// English letters, digits and the punctuation we use.
const LATIN = `${String.fromCodePoint(...Array.from({ length: 95 }, (_, i) => i + 32))}\u00a0©·×°–—‘’“”•…→`;

let used = '';
for (const f of await readdir(SOURCE, { recursive: true })) {
  if (/\.(jsx?|json)$/.test(f)) used += await readFile(new URL(f.replaceAll('\\', '/'), SOURCE), 'utf8');
}
const HINDI = [...new Set(used.match(/[\u0900-\u097f]/g) ?? [])].sort().join('');

// Fixed width and a shorter weight range: fewer outlines to store.
const anek = { wdth: 88, wght: { min: 500, max: 800 } };
const figtree = { wght: { min: 400, max: 700 } };

const jobs = [
  ['anek-latin', font('anek-devanagari', 'anek-devanagari-latin-wdth-normal'), LATIN, anek],
  ['anek-hindi', font('anek-devanagari', 'anek-devanagari-devanagari-wdth-normal'), `${HINDI}\u200c\u200d`, anek],
  ['anek-rupee', font('anek-devanagari', 'anek-devanagari-latin-ext-wdth-normal'), '₹', anek],
  ['figtree-latin', font('figtree', 'figtree-latin-wght-normal'), LATIN, figtree],
  ['figtree-rupee', font('figtree', 'figtree-latin-ext-wght-normal'), '₹', figtree],
];

await mkdir(OUT, { recursive: true });
for (const [name, file, text, variationAxes] of jobs) {
  const input = await readFile(file);
  const output = await subsetFont(input, text, { targetFormat: 'woff2', variationAxes });
  await writeFile(new URL(`${name}.woff2`, OUT), output);
  console.log(name.padEnd(14), `${(input.length / 1024).toFixed(0)} KB -> ${(output.length / 1024).toFixed(1)} KB`);
}
// The Open Font License must travel with the fonts.
for (const name of ['anek-devanagari', 'figtree']) {
  await copyFile(new URL(`../node_modules/@fontsource-variable/${name}/LICENSE`, import.meta.url), new URL(`${name}-OFL.txt`, OUT));
}
console.log(`Hindi letters kept: ${HINDI}`);
