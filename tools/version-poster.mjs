import fs from 'node:fs';
import path from 'node:path';

const root = process.env.REPO_ROOT || path.resolve(import.meta.dirname, '..');
const p = (f) => path.join(root, f);
const read = (f) => fs.readFileSync(p(f), 'utf8');

function swap(name, from, to) {
  const src = read(name);
  if (!src.includes(from)) throw new Error(`version-poster: pattern missing in ${name}`);
  fs.writeFileSync(p(name), src.replace(from, to));
}

// The poster is the same URL on every build, so a redraw has to carry the
// ?v= cache-buster the build script already applies to CSS and JS.
swap('index.html', 'srcset="assets/initial-mobile.webp"', 'srcset="assets/initial-mobile.webp?v=1"');
swap('index.html', 'src="assets/initial.webp"', 'src="assets/initial.webp?v=1"');

for (const f of ['.github/workflows/monogram.yml', 'tools/version-poster.mjs']) fs.rmSync(p(f), { force: true });
