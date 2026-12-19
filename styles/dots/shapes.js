/* ==========================================================
   Dots: everything the dots can turn into. Each function returns a shape
   (or a promise of one) for engine.js; main.js decides which one is shown.
   N: number of dots, order(): dot indices, the ones that leave first come first.
   ========================================================== */
window.DotsShapes = function (N, order) {
  "use strict";
  const rnd = Math.random, cache = {}, keep = (key, make) => cache[key] || (cache[key] = make());
  const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; });
  function raster(w, h, paint) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; paint(g); return g.getImageData(0, 0, w, h).data;
  }
  const shuffle = (n) => { const o = Uint32Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, v = o[i]; o[i] = o[j]; o[j] = v; } return o; };
  const blank = () => ({ p: new Float32Array(N * 3), c: new Uint8Array(N * 4), n: new Int8Array(N * 4), flow: 1, rad: 1 });
  const centre = (r, k) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, k });

  // portraits (bake.py): ink by day, two coloured lights by night; k: 0 ink, 1 first accent, 2 second accent, 3 faint
  const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), PAINT = [[0, 0, 0, 0], [255, 0, 0, 0], [255, 0, 0, 32], [0, 190, 190, 0]];
  const CHIN = { "front-light": 675, "front-dark": 675, "turn-light": 710, "turn-dark": 685, "side-light": 665, "side-dark": 665 };
  const face = (name, mode) => keep(`${name}-${mode}`, () => fetch(`data/${name}-${mode}-${N / 1000}.json`).then((r) => { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); }).then((j) => {
    const xy = new Uint16Array(bytes(j.xy).buffer), z = bytes(j.z), k = j.k ? bytes(j.k) : null, s = blank(), still = name === "front"; // looks straight ahead and never turns, so it is kept flat and true to the photo
    for (let i = 0; i < N; i++) { s.p[3 * i] = xy[2 * i] / 65.535 - 500; s.p[3 * i + 1] = xy[2 * i + 1] / 65.535 - 1000; s.p[3 * i + 2] = (z[i] / 255 - .55) * (still ? 24 : 190); s.c.set(PAINT[k ? k[i] : 0], 4 * i);
      if (still && !k) { const u = (s.p[3 * i] + 17) / 205, v = (s.p[3 * i + 1] + 530) / 235, q = Math.max(0, Math.min(1, (1.25 - Math.hypot(u, v)) / .3)); s.c[4 * i + 3] = q ? 33 + 14 * q : 0; } } // 33..47: skin, the colour wave goes round it
    s.face = true; s.neck = CHIN[`${name}-${mode}`] - 1000; s.turn = still ? 0 : .4; s.rad = N > 3e4 ? 1.24 : 1.68; s.flow = mode === "light" ? (still ? .42 : .26) : .6;
    s.fit = (r) => ({ x: r.left + r.width / 2, y: r.bottom, k: Math.min(r.height / 955, r.width / (innerWidth <= 900 ? 820 : 900)) });
    return s;
  }));

  // a project shot: one dot per cell
  const shot = (src) => keep(src, () => load(src).then((im) => {
    const s = blank(), gw = Math.floor(Math.sqrt(N * 1.6)), gh = Math.floor(N / gw), q = Math.max(gw / im.width, gh / im.height), px = raster(gw, gh, (g) => g.drawImage(im, (gw - im.width * q) / 2, 0, im.width * q, im.height * q)), o = shuffle(gw * gh);
    for (let i = 0; i < N; i++) { const a = o[i % o.length], x = a % gw, y = (a / gw) | 0; s.p[3 * i] = (x + .5) / gw * 1600 - 800; s.p[3 * i + 1] = (y + .5) / gh * 1000 - 500; for (let k = 0; k < 3; k++) s.c[4 * i + k] = px[4 * a + k]; s.c[4 * i + 3] = 128; }
    s.rad = 1600 / gw * .56; s.flow = .3; s.fit = (r) => centre(r, r.width / 1600); return s;
  }));

  /* ---------- 3D figures, built by figures.js in a worker ---------- */
  let worker = null, plain = null; const jobs = {};
  const onPage = () => plain || (plain = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "figures.js"; s.onload = () => ok(window.DotsFigures); s.onerror = () => no(new Error("figures.js")); document.head.append(s); }));
  const build = (name) => new Promise((ok, no) => {
    const self = () => onPage().then((F) => ok(F[name](N))).catch(no);
    if (worker === false) { self(); return; }
    try {
      if (!worker) { worker = new Worker("figures.js"); worker.onmessage = (e) => jobs[e.data.name].ok(e.data.s); worker.onerror = () => { worker = false; Object.values(jobs).forEach((j) => j.self()); }; }
      jobs[name] = { ok, self }; worker.postMessage({ name, N });
    } catch (e) { worker = false; self(); }
  });
  const figure = (name) => keep("3d " + name, () => build(name).then((s) => {
    s.figure = true;
    s.fit = (r) => { const wide = innerWidth > 900, k = Math.min(r.width / s.size[0], r.height / s.size[1]) * 1.05, o = centre(r, k); o.y += (s.dy || 0) * k - r.height * (wide ? .1 : .06); return o; };
    return s;
  }));

  /* ---------- flat shapes: whatever paint() draws, filled with a honeycomb of dots ---------- */
  function ink(w, h, paint, count = N) {
    const q = Math.min(1, 1000 / Math.max(w, h)), pw = Math.ceil(w * q), ph = Math.ceil(h * q), px = raster(pw, ph, (g) => { g.scale(q, q); paint(g); });
    let area = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 128) area++;
    let step = Math.sqrt(area / count) * .995, at; // never more places than dots, otherwise the missing ones show up as cracks
    for (;; step *= 1.004) {
      at = []; let row = 0; for (let y = step / 2; y < ph; y += step, row++) for (let x = row % 2 ? step : step / 2; x < pw; x += step) { const a = 4 * ((y | 0) * pw + (x | 0)); if (px[a + 3] > 128) at.push([x / q - w / 2, y / q - h / 2, px[a], px[a + 1], px[a + 2]]); }
      if (at.length <= count) break;
    }
    return { at, step: step / q };
  }
  const put = (s, i, x, y, c) => { s.p[3 * i] = x; s.p[3 * i + 1] = y; s.c.set(c, 4 * i); };

  const kana = (ch) => keep(ch, () => document.fonts.load("700 60px Kana", ch).then(() => {
    const s = blank(), n = 600, { at, step } = ink(n, n, (g) => { g.font = '700 552px Kana,"Yu Gothic","Hiragino Sans",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, n / 2, n / 2 + 16); }), o = shuffle(at.length);
    for (let i = 0; i < N; i++) { const a = at[o[i % o.length]]; put(s, i, a[0], a[1], [rnd() < .05 ? 255 : 0, 0, 0, 0]); }
    s.kana = ch; s.c0 = s.c.slice(); s.rad = step * .52; s.flow = .9; s.fit = (r) => centre(r, Math.min(r.width, r.height) / n); return s;
  }));

  // the name of the site as a signature: written from left to right, with a stroke under it
  const sign = (w, h) => keep(`sign ${w}x${h}`, () => document.fonts.load('800 60px "Unbounded"', "SHA").then(() => {
    const s = blank(), skew = .16; let base = 0;
    const { at, step } = ink(w, h, (g) => {
      g.font = '800 100px "Unbounded"'; const m = g.measureText("SHA"), iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, cap = m.actualBoundingBoxAscent; let sx = w * .9 / iw, sy = sx;
      for (let i = 0; i < 4; i++) { sy = Math.max(sx, Math.min(sx * (w < 700 ? 3.3 : 2.5), h * .74 / cap)); if (cap * sy > h * .8) sx = sy = h * .8 / cap; sx = Math.min((w * .97 - skew * cap * sy) / iw, sy); }
      const full = iw * sx + skew * cap * sy; base = h * .44 + cap * sy / 2;
      g.transform(sx, 0, -skew * sy, sy, (w - full) / 2 + m.actualBoundingBoxLeft * sx, base); g.fillText("SHA", 0, 0);
    }, Math.floor(N * .95));
    // the stroke: rows of dots that follow the curve
    const y = base + Math.min(h * .1, w * .05), q = [[w * .02, y + h * .02], [w * .34, y - h * .05], [w * .6, y + h * .07], [w * .985, y - h * .035]], R = Math.max(2.4, Math.min(h * .013, w * .007)), on = (t, k) => { const u = 1 - t; return u * u * u * q[0][k] + 3 * u * u * t * q[1][k] + 3 * u * t * t * q[2][k] + t * t * t * q[3][k]; };
    for (let d = step, sw; ; d *= 1.05) { sw = []; for (let x = 0; x <= w * .965; x += d) { const t = x / (w * .965), wide = R * (.15 + .85 * Math.pow(Math.sin(Math.PI * t), .7)), m = Math.ceil(R / d); for (let j = -m; j <= m; j++) sw.push([on(t, 0) - w / 2 + (j & 1 ? d / 2 : 0), on(t, 1) - h / 2 + j / m * wide, 0, 255, 0]); } if (at.length + sw.length <= N) { at.push(...sw); break; } }
    at.sort((a, b) => a[0] + a[1] * .16 - b[0] - b[1] * .16); const turn = order();
    for (let j = 0; j < N; j++) { const a = at[Math.min(at.length - 1, Math.floor(j * at.length / N))]; put(s, turn[j], a[0], a[1], [a[3] > a[2] || rnd() < .03 ? 255 : 0, 0, 0, 0]); }
    s.rad = step * .52; s.fit = (r) => centre(r, r.width / w); return s;
  }));

  const word = (text, w, h) => keep(`word ${text} ${w}x${h}`, () => document.fonts.load('800 60px "Unbounded"', text).then(() => {
    const s = blank(), { at, step } = ink(w, h, (g) => { g.font = '800 100px "Unbounded"'; const m = g.measureText(text), k = Math.min(w * .94 / m.width, h * .5 / 100); g.translate(w / 2, h / 2); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 0); }), o = shuffle(at.length);
    for (let i = 0; i < N; i++) { const a = at[o[i % o.length]]; put(s, i, a[0], a[1], [255, 0, 0, 0]); }
    s.rad = step * .5; s.flow = .9; s.fit = (r) => centre(r, r.width / w); return s;
  }));

  // a paper plane with a dashed trail behind it; main.js moves it
  const plane = () => keep("plane", () => {
    const s = blank(), M = Math.floor(N * .84), tri = (g, c, p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); g.fill(); };
    const { at, step } = ink(1000, 760, (g) => { tri(g, "#1a2fb8", [[370, 440], [930, 120], [470, 500], [395, 665]]); tri(g, "#93a4ff", [[930, 120], [60, 330], [370, 440]]); tri(g, "#4a63ff", [[930, 120], [470, 500], [640, 700]]); }, M), o = shuffle(at.length);
    for (let i = 0; i < N; i++) {
      if (i < M) { const a = at[o[i % o.length]]; put(s, i, a[0], a[1], [a[2], a[3], a[4], 128]); continue; }
      let t; do t = rnd(); while (t * 22 % 1 > .58); put(s, i, -150 - 1500 * t + rnd() * 8, 250 + 130 * Math.sin(t * 7) * (t + .12) + 90 * t + rnd() * 8, [255, t * 210, t * 210, 0]);
    }
    s.rad = step * .56; s.flow = 0; return s;
  });

  /* ---------- the constellation of skills ----------
     nodes: [{ x, y (0..1), r (px), type: skill | work | learn }], links: [[a, b]]. group[i]: node, 100 + link or -1 for dust */
  const sky = (w, h, nodes, links) => keep(`sky ${w}x${h}`, () => {
    const s = blank(), group = s.group = new Int16Array(N).fill(-1), at = (q) => [q.x * w - w / 2, q.y * h - h / 2]; let i = 0;
    const each = (share, f) => { for (let n = Math.floor(N * share); n > 0 && i < N; n--, i++) f(); };
    nodes.forEach((q, k) => each(q.type === "work" ? .022 : .062, () => {
      const [x, y] = at(q), a = rnd() * 6.2832, u = rnd(), halo = u > .8, r = halo ? q.r * (1 + .8 * Math.pow(rnd(), 2.2)) : q.type === "learn" ? q.r * (.8 + .2 * rnd()) : q.r * Math.sqrt(rnd());
      put(s, i, x + r * Math.cos(a), y + r * Math.sin(a), [halo && rnd() < .5 ? 90 : 255, halo ? 90 : 0, 0, q.type === "work" ? 32 : 0]); group[i] = k;
    }));
    links.forEach(([a, b], k) => { const A = at(nodes[a]), B = at(nodes[b]), l = Math.hypot(B[0] - A[0], B[1] - A[1]), f = nodes[a].r * 1.5 / l, g = 1 - nodes[b].r * 1.7 / l; each(.016, () => { const t = f + (g - f) * rnd(), bow = Math.sin(t * Math.PI) * l * .05, j = (rnd() + rnd() - 1) * 2.2; put(s, i, A[0] + (B[0] - A[0]) * t - (B[1] - A[1]) / l * (bow + j), A[1] + (B[1] - A[1]) * t + (B[0] - A[0]) / l * (bow + j), [0, 110, 110, 0]); group[i] = 100 + k; }); });
    for (; i < N; i++) { // dust: a soft band across the sky and a few lonely stars
      const u = rnd(), lone = rnd() < .3, x = (rnd() - .5) * w * 1.15, v = (rnd() + rnd() + rnd() - 1.5) * h * .34, y = lone ? (rnd() - .5) * h * 1.1 : -x * h / w * .55 + v + Math.sin(x / w * 7) * h * .05; put(s, i, x, y, [u < .16 ? 255 : 0, 196 + rnd() * 44, 0, u < .05 ? 32 : 0]);
    }
    for (let j = 0; j < N; j++) s.c[4 * j + 2] = s.c[4 * j + 1];
    s.c0 = s.c.slice(); s.links = links; s.rad = N > 3e4 ? 1.25 : 1.15; s.flow = 0; s.fit = (r) => centre(r, r.width / w); return s;
  });

  return { load, face, shot, figure, kana, sign, word, plane, sky };
};
