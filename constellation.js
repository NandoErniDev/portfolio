'use strict';
/* Nando's NE monogram is one point cloud: the resting mark and its
   reversible flight share the same 3D coordinates. */
function createConstellation(canvas, makeCanvas) {

  const tau = Math.PI * 2;
  let seed = 20261207;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function normal() {
    return Math.sqrt(-2 * Math.log(Math.max(.00001, random()))) * Math.cos(tau * random());
  }

  /* Both letters are drawn on a 36.1 x 30 grid, then centred on the origin.
     One stroke weight and one upright grid carry the mark; the E's middle arm
     stops short of the outer two, as in the wordmark. Keep this outline in
     sync with the #ne symbol in the HTML. */
  const glyphs = [
    [[0,28],[0,2],[5.4,2],[12.1,17],[12.1,2],[17.5,2],[17.5,28],[12.1,28],[5.4,13],[5.4,28]],
    [[20.9,2],[36.1,2],[36.1,7.4],[26.3,7.4],[26.3,12.3],[33.8,12.3],[33.8,17.7],
     [26.3,17.7],[26.3,22.6],[36.1,22.6],[36.1,28],[20.9,28]]
  ].map(poly => poly.map(([x, y]) => [(x - 18.05) / 15, (y - 15) / 15]));

  const cap = -0.8667, baseline = 0.8667;
  const mix = (a, b, t) => a + (b - a) * t;

  function inside(x, y) {
    let hit = false;
    for (const poly of glyphs) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
      }
    }
    return hit;
  }

  function edgeDistance(x, y) {
    let best = 9;
    for (const poly of glyphs) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [x1, y1] = poly[j], [x2, y2] = poly[i];
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
        if (d < best) best = d;
      }
    }
    return best;
  }

  const dust = [], sky = [];
  const texture = makeCanvas(192, 64);
  const tex = texture.getContext('2d');
  function brush(index, stops) {
    const cx = 32 + 64 * index;
    const g = tex.createRadialGradient(cx, 32, 0, cx, 32, 32);
    for (const [offset, alpha] of stops) g.addColorStop(offset, 'rgba(255,255,255,' + alpha + ')');
    tex.fillStyle = g; tex.fillRect(cx - 32, 0, 64, 64);
  }
  brush(0, [[0,1],[.31,.99],[.5,.85],[.72,.30],[1,0]]);
  brush(1, [[0,1],[.13,1],[.24,.60],[.45,.17],[.72,.036],[1,0]]);
  brush(2, [[0,.92],[.18,.75],[.48,.39],[.78,.10],[1,0]]);

  function grain(x, y, z, kind, alpha, size) {
    const angle = Math.atan2(y + .04, x - .02) + normal() * .14;
    dust.push({ x, y, z, kind, alpha, size, phase: random() * tau, drift: .6 + random() * .75,
                angle, speed: .50 + random() * .34 + .33 * (z + .20) });
  }

  /* Silver grains over the faces: light pools across the middle of the mark
     and falls away towards every cut edge. */
  for (let i = 0; i < 8000;) {
    const y = mix(cap, baseline, random());
    const x = mix(-1.44, 1.40, random());
    if (!inside(x, y)) continue;
    i++;
    const glow = .72 + .28 * Math.exp(-((y + .26) ** 2) / .50);
    const form = .60 + .40 * Math.min(1, edgeDistance(x, y) / .11);
    const value = (.56 + .34 * random()) * glow * form;
    const size = .82 + random() ** 3.4 * 3.0;
    grain(x, y, .080 + .055 * glow + normal() * .012, size > 2.65 ? 1 : 0, value, size);
  }

  /* Low, broad light connects the individual grains. */
  for (let placed = 0; placed < 160;) {
    const y = mix(cap + .03, baseline - .03, random());
    const x = mix(-1.36, 1.32, random());
    if (!inside(x, y)) continue;
    placed++;
    grain(x, y, .10, 2, .038 + random() * .040, 10 + random() * 27);
  }

  /* Every bevel shares one extrusion vector, so the mark reads as cut
     metal with edge-on pinpricks and a dimmer return face. */
  for (const loop of glyphs) {
    for (let i = 0; i < loop.length; i++) {
      const [x0, y0] = loop[i], [x1, y1] = loop[(i + 1) % loop.length];
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      const edgeLight = .40 + .58 * Math.max(0, (-dy + dx * .3) / len);
      for (let j = 0; j < Math.ceil(len * 150); j++) {
        const along = random(), bevel = random() ** 1.7, jitter = normal() * .0045;
        const x = mix(x0, x1, along) + .070 * bevel - dy / len * jitter;
        const y = mix(y0, y1, along) - .038 * bevel + dx / len * jitter;
        const z = .070 - .23 * bevel;
        const size = .70 + random() ** 3 * 2.35;
        grain(x, y, z, size > 2.15 ? 1 : 0, (.33 + .65 * random()) * edgeLight * (1 - .4 * bevel), size);
      }
    }
  }

  /* Small asymmetric pools let the tips and the joins read at phone size.
     Each one is checked against the outline so nothing lights up off the mark. */
  for (const [x, y, spread, power] of [[-1.02, -.74, .026, 1.05], [-.92, .52, .040, .86],
    [-.44, .42, .034, .92], [-.16, -.58, .030, .78], [.55, -.68, .038, 1.02],
    [.82, .06, .030, .74], [.86, .62, .034, .95]]) {
    if (!inside(x, y)) continue;
    for (let i = 0; i < 56; i++) {
      const u = normal() * spread, v = normal() * spread;
      grain(x + u, y + v, .11 + normal() * .036, i % 5 === 0 ? 1 : 0, .22 + .66 * random(), (.7 + random() ** 4 * 3.7) * power);
    }
    grain(x, y, .11, 2, .16 * power, 26 * power);
    grain(x, y, .11, 1, .72, 7 * power);
  }

  const sorted = dust.sort((a, b) => (a.kind === 2 ? 0 : 1) - (b.kind === 2 ? 0 : 1) || a.z - b.z);
  for (let n = 0; n < 760; n++) sky.push({ x: random(), y: random(), r: .3 + random() ** 5 * 1.4, a: .07 + random() ** 2 * .54 });

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  let w = 0, h = 0, scale = 0, unit = 0, skyLayer;

  function resize(width, height, dpr = 1) {
    w = width; h = height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ratioX = canvas.width / w, ratioY = canvas.height / h;
    scale = w < 700 ? Math.min(w * .345, h * .245) : Math.min(w * .225, h * .36);
    unit = Math.min(1.6, scale / 262);
    skyLayer = makeCanvas(canvas.width, canvas.height);
    const b = skyLayer.getContext('2d', { alpha: false });
    b.scale(ratioX, ratioY);
    b.fillStyle = '#08090a'; b.fillRect(0, 0, w, h);
    for (const star of sky.slice(0, Math.min(sky.length, Math.max(160, w * h / 1700)))) {
      b.globalAlpha = star.a; b.fillStyle = '#f0f0f0'; b.beginPath(); b.arc(star.x * w, star.y * h, star.r, 0, tau); b.fill();
    }
  }

  function draw(progress, seconds, pointerX = 0, pointerY = 0) {
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(skyLayer, 0, 0, skyLayer.width, skyLayer.height, 0, 0, w, h);
    if (progress >= .999) return;
    const p = Math.max(0, progress), flight = p * p * (1.65 - .65 * p);
    const yaw = .07 * Math.sin(seconds * .25) + pointerX * .14 - p * .53;
    const pitch = .035 * Math.sin(seconds * .185) + pointerY * .09 + p * .24;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sx = Math.sin(pitch), cx = Math.cos(pitch);
    const spin = p * .36, co = Math.cos(spin), si = Math.sin(spin);
    const originX = w * .5, originY = h * (w < 700 ? .484 : .515);
    const travel = Math.hypot(w, h) * 1.18;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#f4f4f4';
    for (const d of sorted) {
      const side = d.x * cy + d.z * sy, depth = -d.x * sy + d.z * cy;
      const up = d.y * cx - depth * sx, z = d.y * sx + depth * cx;
      const perspective = 1 / (1 - z * .22);
      const size = scale * perspective * (1 + p * (.20 + z * .12));
      const angle = d.angle + p * (.50 + d.speed * .24);
      const x = originX + (side * co - up * si) * size + Math.cos(angle) * flight * travel * d.speed;
      const y = originY + (side * si + up * co) * size + Math.sin(angle) * flight * travel * d.speed;
      const r = d.size * unit * perspective * (1 + flight * (.9 + d.speed));
      if (x < -r || x > w + r || y < -r || y > h + r) continue;
      const twinkle = d.kind === 2 ? 1 : .85 + .15 * Math.sin(seconds * d.drift + d.phase);
      ctx.globalAlpha = Math.min(1, d.alpha * twinkle);
      if (d.kind === 0 && r < 1.40) {
        ctx.fillRect(x - r * .49, y - r * .49, r, r);
      } else {
        ctx.drawImage(texture, d.kind * 64, 0, 64, 64, x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  return { resize, draw };
}
