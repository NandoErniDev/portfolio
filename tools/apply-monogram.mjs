import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';

const root = process.env.REPO_ROOT || path.resolve(import.meta.dirname, '..');
const p = (f) => path.join(root, f);
const read = (f) => fs.readFileSync(p(f), 'utf8');

function swap(name, from, to) {
  const src = read(name);
  if (!src.includes(from)) throw new Error(`apply-monogram: pattern missing in ${name}`);
  fs.writeFileSync(p(name), src.replace(from, to));
}

swap('index.html', '<symbol id="ne" viewBox="0 0 34.2 30">', '<symbol id="ne" viewBox="0 0 36.1 30">');
swap('index.html',
  'd="M19 2h15.2v5.6h-8.49l1.56 5.8h4.53v5.2h-3.13l.97 3.6H34.2V28H26Z"',
  'd="M20.9 2h15.2v5.4H26.3v4.9h7.5v5.4h-7.5v4.9h9.8V28H20.9Z"');
swap('styles.css', '.wordmark svg { width: 33px; height: 29px; }', '.wordmark svg { width: 35px; height: 29px; }');
swap('constellation.js',
  `  /* Both letters are drawn on a 34.2 x 30 grid, then centred on the origin.
     The N stands upright; the E keeps the 15 degree stem of the wordmark.
     Keep this outline in sync with the #ne symbol in the HTML. */`,
  `  /* Both letters are drawn on a 36.1 x 30 grid, then centred on the origin.
     One stroke weight and one upright grid carry the mark; the E's middle arm
     stops short of the outer two, as in the wordmark. Keep this outline in
     sync with the #ne symbol in the HTML. */`);
swap('constellation.js',
  `    [[19,2],[34.2,2],[34.2,7.6],[25.71,7.6],[27.27,13.4],[31.8,13.4],[31.8,18.6],
     [28.67,18.6],[29.64,22.2],[34.2,22.2],[34.2,28],[26,28]]
  ].map(poly => poly.map(([x, y]) => [(x - 17.1) / 15, (y - 15) / 15]));`,
  `    [[20.9,2],[36.1,2],[36.1,7.4],[26.3,7.4],[26.3,12.3],[33.8,12.3],[33.8,17.7],
     [26.3,17.7],[26.3,22.6],[36.1,22.6],[36.1,28],[20.9,28]]
  ].map(poly => poly.map(([x, y]) => [(x - 18.05) / 15, (y - 15) / 15]));`);

fs.writeFileSync(p('assets/monogram.svg'),
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="9" fill="#0a0a0a"/><path transform="translate(5.95 9)" fill="#fff" d="M0 28V2h5.4l6.7 15V2h5.4v26h-5.4L5.4 13v15Z"/><path transform="translate(5.95 9)" fill="#fff" d="M20.9 2h15.2v5.4H26.3v4.9h7.5v5.4h-7.5v4.9h9.8V28H20.9Z"/></svg>\n');

// The poster is the same point cloud at rest, so it is rendered from the
// renderer itself and can never drift from the animated mark.
const source = read('constellation.js');
const createConstellation = new Function(source + '\nreturn createConstellation;')();
const main = createCanvas(1, 1);
const scene = createConstellation(main, (w, h) => createCanvas(w, h));
if (!scene) throw new Error('apply-monogram: renderer unavailable');

function poster(name, w, h) {
  scene.resize(w, h, 2);
  scene.draw(0, 0, 0, 0);
  const out = createCanvas(w, h);
  out.getContext('2d').drawImage(main, 0, 0, main.width, main.height, 0, 0, w, h);
  fs.writeFileSync(p(name), out.toBuffer('image/webp', 92));
  console.log(name, fs.statSync(p(name)).size, 'bytes');
}

poster('assets/initial.webp', 1400, 900);
poster('assets/initial-mobile.webp', 690, 1500);

for (const f of ['.github/workflows/monogram.yml', 'tools/apply-monogram.mjs']) fs.rmSync(p(f), { force: true });
