/* ==========================================================
   ОПЕНИНГ · clip
   The opening: 42 seconds, 160 beats a minute, a bar is 1.5 s. Nothing is recorded, every frame is a function
   of the time of the music: CLIP.at(12.5) always draws the same picture.
   The sky is painted by the canvas of the page (sky.js), people and titles are drawn here, above it.
   ========================================================== */
(function () {
  "use strict";
  const { TAU, clamp, mix, smooth, rng, shape, pen, fill, line, circle, poly } = window.INK, H3 = window.HERO, P = window.PROPS, CAST = window.CAST, LOOK = CAST.LOOK;
  const BAR = 1.5, B = BAR / 4, LAST = 26 * BAR, END = 42.4;
  const F = { big: "'Dela Gothic One'", min: "'Zen Old Mincho'", ant: "'Zen Antique'", reg: "'Reggae One'", maru: "'Zen Maru Gothic'", dot: "'DotGothic16'", ui: "'M PLUS Rounded 1c'" };
  const INK = "#16082a", HOT = "#ff3148";
  let g, W, H, u, tall, dpr, T = 0, F12 = 0, list = [], M = [0, 0], tr, calm = false;

  /* ---------- tools ---------- */
  const out = (x) => 1 - Math.pow(1 - clamp(x), 3), out5 = (x) => 1 - Math.pow(1 - clamp(x), 6), pop = (x) => { x = clamp(x); return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
  const beat = (t) => Math.exp(-((t % B) / B) * 5), noise = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const shake = (a) => { if (calm) return [0, 0]; const f = Math.floor(T * 24); return [(noise(f) - 0.5) * a * u, (noise(f + 77) - 0.5) * a * u]; };
  const sky = (scene, o = {}) => { const z = o.zoom || 1; list.push({ scene, top: (o.y || 0) - H * (z - 1) * 0.5, h: H * z, cut: [-9, -9, H + 9, H + 9], s: o.s || 0, k: o.k || 0, cx: o.cx, cy: o.cy }); if (o.m) M = o.m; };
  /* puts a drawing so that its point (lx, ly) stands on the screen at (x, y); k is its size. foot: the drawing must reach the lower edge */
  const put = (lx, ly, x, y, k, fn, o = {}) => { k *= u; if (o.foot) k = Math.max(k, (H * 1.03 - y) / (o.foot - ly)); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(o.flip ? -k : k, k); g.translate(-lx, -ly); fn(); g.restore(); };
  const txt = (s, x, y, size, o = {}) => {
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.skew) g.transform(1, 0, -o.skew, 1, 0, 0); if (o.sc != null) g.scale(o.sc, o.sc); if (o.a != null) g.globalAlpha = clamp(o.a);
    g.font = `${o.w || 400} ${size}px ${o.f || F.big}, sans-serif`; g.textAlign = o.al || "left"; if ("letterSpacing" in g) g.letterSpacing = (o.ls || 0) * size + "px"; g.lineJoin = "round";
    if (o.max) { const m = g.measureText(s).width; if (m > o.max) g.scale(o.max / m, o.max / m); }
    if (o.sh) { const d = (o.sd || 0.05) * size; g.save(); g.translate(d, d * 1.2); g.fillStyle = g.strokeStyle = o.sh; if (o.line) { g.lineWidth = (o.lw || 0.16) * size; g.strokeText(s, 0, 0); } g.fillText(s, 0, 0); g.restore(); }
    if (o.line) { g.strokeStyle = o.line; g.lineWidth = (o.lw || 0.16) * size; g.strokeText(s, 0, 0); }
    if (o.gold) { const q = g.createLinearGradient(0, -size * 0.78, 0, size * 0.06); q.addColorStop(0.46, "#fff"); q.addColorStop(0.47, "#ffefb8"); q.addColorStop(1, "#ffce45"); g.fillStyle = q; } else g.fillStyle = o.c || "#fff";
    if (o.c !== "none") g.fillText(s, 0, 0); if (o.thin) { g.strokeStyle = o.thin; g.lineWidth = o.tw || 3; g.strokeText(s, 0, 0); } g.restore();
  };
  const vert = (s, x, y, size, o = {}) => [...s].forEach((ch, i) => txt(ch, x, y + i * size * 1.16, size, { ...o, al: "center" }));
  /* a credit: a small line with the job, a big one with the name */
  const credit = (role, name, x, y, s, o = {}) => { const a = out(s * 5) * clamp((o.till || 99) - s, 0, 0.12) / 0.12, dx = (1 - out(s * 3)) * 60 * u * (o.al === "right" ? 1 : -1), k = tall ? 1.35 : 1.28; if (o.up) { txt(name, x + dx * 1.7, y, 74 * u * k, { a, line: INK, lw: 0.2 }); txt(role, x + dx, y + 46 * u * k, 27 * u * k, { w: 800, f: F.ui, a, line: INK, lw: 0.24, c: "#ffd9a0" }); return; } txt(role, x + dx, y, 25 * u * k, { w: 800, f: F.ui, a, line: o.line || INK, lw: 0.24, c: o.c || "#ffd9a0", al: o.al, max: W * 0.86 }); txt(name, x + dx * 1.7, y + 52 * u * k, 44 * u * k, { a, line: o.line || INK, lw: 0.2, al: o.al, max: W * 0.86 }); };
  const rays = (cx, cy, n, seed, inner, col, wid = 1) => { const r = rng(seed * 7 + Math.floor(T * 12) % 5 * 31 + 3), R = Math.hypot(W, H); g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = r() * TAU, w = (0.002 + r() * 0.014) * wid, q = inner * (0.75 + r() * 0.7); g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); } g.fill(); };
  const streaks = (n, seed, sp, col, y0 = 0, y1 = 1, th = 5) => { const r = rng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) { const y = mix(y0, y1, r()) * H, l = (0.15 + r() * 0.5) * W, x = ((r() * 2 + T * sp * (0.6 + r() * 0.8)) % 2) * (W + l) - l, h = (0.3 + r()) * th * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - h / 2); g.lineTo(x + l, y + h / 2); g.fill(); } };
  const cover = (col, a = 1) => { g.globalAlpha = clamp(a); g.fillStyle = col; g.fillRect(-40, -40, W + 80, H + 80); g.globalAlpha = 1; };
  const flash = (s, v = 0.85, col = "#fff") => { if (!calm && s >= 0 && s < 0.6) cover(col, v * Math.exp(-s * 9)); };
  const petals = (n, col, sp = 1, size = 1) => { const r = rng(91); for (let i = 0; i < n; i++) { const z = 0.5 + r() * 1.1, x = ((r() + F12 * 0.10 * sp * z) % 1.2) * W * 1.1 - W * 0.1, y = ((r() + F12 * 0.07 * sp * z) % 1.2) * H - H * 0.1, a = r() * 6 + F12 * (1 + r() * 2), s = 13 * z * u * size; g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45 + 0.4 * Math.sin(a * 1.7)); fill(g, shape([[-s, 0, 1], [0, -s * 0.62], [s, -s * 0.12, 0.6], [s * 0.8, s * 0.2, 0.6], [0, s * 0.5]]), col); g.restore(); } };
  const kana = (n, s, size, o = {}) => { const r = rng(5), K = "あかさたなはまやらわきつふしけこ"; for (let i = 0; i < n; i++) { const z = 0.45 + r() * 1.2, x = W * 1.15 - ((r() * 1.3 + s * 0.42 * z) % 1.35) * W * 1.2, y = (0.06 + r() * 0.72) * H + Math.sin(s * 3 + i) * 26 * u; txt(K[i % K.length], x, y, size * z * u, { w: 900, f: F.maru, line: "#0d3f86", lw: 0.13, al: "center", rot: Math.sin(s * 2 + i * 2) * 0.35, ...o }); } };
  const logo = (x, y, size, s, o = {}) => { const S = "SHAHRIYOR", al = { skew: 0.16 }; g.save(); g.translate(x, y); g.rotate(-0.045); g.font = `400 ${size}px ${F.big}, sans-serif`; if ("letterSpacing" in g) g.letterSpacing = "0px"; const full = g.measureText(S).width, k = o.max && full > o.max ? o.max / full : 1; g.scale(k, k); if (o.mid) g.translate(-full / 2, 0);
    for (const pass of [0, 1, 2]) for (let i = 0; i < S.length; i++) { g.font = `400 ${size}px ${F.big}, sans-serif`; const px = g.measureText(S.slice(0, i)).width, q = clamp((s - i * 0.035) * 6), e = out5(q), sc = mix(2.6, 1, e), a = clamp(q * 4); if (!a) continue; const at = { ...al, sc, a }; if (pass === 0) txt(S[i], px + size * 0.055 * 1, size * 0.07, size, { ...at, c: HOT, line: HOT, lw: 0.17 }); else if (pass === 1) txt(S[i], px, 0, size, { ...at, c: INK, line: INK, lw: 0.17 }); else txt(S[i], px, 0, size, { ...at, gold: true }); }
    const e2 = out(s * 4 - 1); txt("ABROROV", size * 0.12, -size * 0.92, size * 0.5, { skew: 0.16, a: e2, line: INK, lw: 0.26, sh: HOT, sd: 0.08 }); g.restore(); };
  const roof = (y, lit) => { /* the edge of a roof: an antenna, a tank, a box of an air conditioner */
    const X = (v) => W * v, c = "#140a2b"; fill(g, poly(-20, y, W + 20, y - 8 * u, W + 20, H + 60, -20, H + 60), c); g.strokeStyle = lit; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(-20, y); g.lineTo(W + 20, y - 8 * u); g.stroke();
    fill(g, poly(X(0.06), y, X(0.06), y - 92 * u, X(0.06) + 190 * u, y - 92 * u, X(0.06) + 190 * u, y), c); line(g, poly(X(0.06), y, X(0.06), y - 92 * u, X(0.06) + 190 * u, y - 92 * u, X(0.06) + 190 * u, y), lit, 3 * u); g.beginPath(); g.arc(X(0.06) + 62 * u, y - 46 * u, 32 * u, 0, TAU); g.stroke(); g.save(); g.translate(X(0.06) + 62 * u, y - 46 * u); g.rotate(T * 7); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(26 * u, 8 * u); g.stroke(); } g.restore();
    const ax = X(0.87); g.lineWidth = 8 * u; g.strokeStyle = c; for (const [a, b, d, e] of [[0, 0, 0, -330], [-88, -270, 88, -270], [-62, -220, 62, -220], [-40, -170, 40, -170], [-88, -270, -88, -300], [88, -270, 88, -300]]) { g.beginPath(); g.moveTo(ax + a * u, y + b * u); g.lineTo(ax + d * u, y + e * u); g.stroke(); } if (Math.floor(T * 1.4) % 2) { g.fillStyle = HOT; g.beginPath(); g.arc(ax, y - 338 * u, 7 * u, 0, TAU); g.fill(); }
    g.strokeStyle = c; g.lineWidth = 3 * u; for (const d of [0, 34, 70]) { g.beginPath(); g.moveTo(-10, y - (470 + d) * u); g.quadraticCurveTo(W * 0.45, y - (330 + d * 0.7) * u, ax, y - (270 + d) * u); g.stroke(); } };
  const ep = (n, s, o = {}) => { const jp = "一二三四五六"[n - 1], size = 34 * u * (tall ? 1.25 : 1), x = (o.x == null ? 0.05 : o.x) * W, y = (o.y == null ? 0.12 : tall && o.y < 0.2 ? 0.13 : o.y) * H, e = out(s * 4); g.save(); g.beginPath(); g.rect(x - 10, y - size * 1.4, W * e, size * 2.4); g.clip(); g.font = `400 ${size}px ${F.big}, sans-serif`; if ("letterSpacing" in g) g.letterSpacing = "0px"; const a = `第${jp}話`, b = tr("o.e" + n), wa = g.measureText(a).width + size * 1.1, wb = g.measureText(b).width + size * 1.1; if (wa + wb > W * 0.9) { const k = (W * 0.9) / (wa + wb); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); } g.fillStyle = o.ac || HOT; g.fillRect(x, y - size * 1.12, wa, size * 1.75); g.fillStyle = "#0b0712"; g.fillRect(x + wa, y - size * 1.12, wb, size * 1.75); txt(a, x + size * 0.55, y + size * 0.1, size, { c: o.on || "#fff" }); txt(b, x + wa + size * 0.55, y + size * 0.1, size); g.restore(); };
  /* the ball: far (0) .. at the bat (1) */
  const ball = (x, y, r) => { g.save(); g.shadowColor = "#053a5566"; g.shadowBlur = r * 0.6; fill(g, circle(x, y, r), "#fff"); g.restore(); fill(g, shape([[x - r * 0.2, y + r * 0.97], [x + r * 0.75, y + r * 0.6], [x + r * 0.98, y - r * 0.1], [x + r * 0.5, y + r * 0.5]]), "#c9dbe6"); line(g, circle(x, y, r), "#053a55", Math.max(2, r * 0.12)); };

  /* ---------- the shots: [from bar, to bar, draw(s seconds from the start, p 0..1)] ---------- */
  const bg = { x: 0.5, y: 0.5 };
  const SHOTS = [
    /* the roof before sunrise */
    [0, 2, (s, p) => {
      sky("dawn", { s: 0.02 + p * 0.22, y: -H * 0.05 * p, zoom: 1.08, m: [p * 3, 0] }); roof(H * (0.87 + p * 0.02), "#ff9d7a"); const k = 0.43 + 0.05 * smooth(p);
      put(500, 1000, W * (tall ? 0.5 : 0.56), H * 0.62, k, () => H3.back(g, { t: F12, wind: 1.3, pal: LOOK.night, tilt: Math.sin(s * 0.9) * 0.02 }), { foot: 1850 });
      const x = W * (tall ? 0.07 : 0.09), y = H * 0.3; if (s < 1.5) credit(tr("o.c1"), "SHA", x, y, s - 0.35, { till: 1.1, up: true }); else credit(tr("o.c2"), tr("o.kick"), x, y, s - 1.5, { till: 1.45 }); cover("#05030c", 1 - s * 1.6);
    }],
    /* the profile: he listens to the wind */
    [2, 3, (s, p) => {
      sky("dawn", { s: 0.3 + p * 0.12, zoom: 1.5, y: -H * 0.1, m: [-p * 5, 0] }); put(560, 640, W * (tall ? 0.56 : 0.64) + (0.5 - p) * 70 * u, H * 0.58, 0.95, () => H3.side(g, { t: F12, wind: 1.9, open: 0, pal: LOOK.dawn, tilt: 0.05 }), { foot: 1600 }); petals(9, "#ffd9a0", 2.4, 0.8);
      credit(tr("o.c3"), tr("o.name"), W * 0.06, H * (tall ? 0.14 : 0.42), s - 0.1);
    }],
    /* the eyes. They open on the roll of the drum */
    [3, 4, (s, p) => {
      cover("#05030c"); const hb = H * mix(0.10, 0.2, out(s * 1.5)) * (s > 1.02 ? 1 + 0.35 * out((s - 1.02) * 4) : 1), cy = H * 0.5, op = s < 1.02 ? 0 : clamp((s - 1.02) * 7), k = (tall ? 1.7 : 2.5) * (1 + p * 0.1);
      g.save(); g.beginPath(); g.moveTo(-10, cy - hb + 26 * u); g.lineTo(W + 10, cy - hb - 26 * u); g.lineTo(W + 10, cy + hb - 26 * u); g.lineTo(-10, cy + hb + 26 * u); g.clip(); cover(op ? "#e8175d" : "#5b2a6e"); if (op) rays(W * 0.4, cy, 90, 4, 260 * u, "#ffb02e", 1.4);
      put(490, 604, W * 0.47 - p * 30 * u, cy, k, () => H3.three(g, { t: F12, wind: 2, open: op, look: [0, 0], brow: op ? 1 : -0.1, mouth: "calm", pal: op ? { iris: "#7a3a10", irisLit: "#ffb03a", rim: "#7ff0ee" } : LOOK.night })); g.restore();
      if (op) { const e = clamp((s - 1.05) * 6); g.fillStyle = "#fff"; for (const x of [0.39, 0.63]) { g.save(); g.translate(W * x, cy - 26 * u); g.rotate(0.3); const L = 230 * u * Math.sin(e * Math.PI), w = 7 * u; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.moveTo(0, -L); g.lineTo(w, 0); g.lineTo(0, L); g.lineTo(-w, 0); g.fill(); g.restore(); } }
      if (s > 1.41) cover("#05030c");
    }],
    /* the first hit: the title */
    [4, 6, (s, p) => {
      const [dx, dy] = shake(46 * Math.exp(-s * 6) + 9 * beat(s)), cx = tall ? 0.5 : 0.66; sky("burst", { cx: cx + dx / W, cy: 0.42 + dy / H, k: beat(s) });
      put(560, 640, W * (cx + 0.01) + dx, H * (tall ? 0.42 : 0.47) + dy, 0.62 * (1 + 0.7 * Math.exp(-s * 10)) * (1 + p * 0.07), () => H3.three(g, { t: F12, wind: 2.4, mouth: s < 0.94 ? "shout" : "smirk", brow: 1, open: 1, pal: LOOK.star }), { foot: 1620 });
      rays(W * cx, H * 0.45, 46, 9, H * 0.62, "#fff7e6", 1.2); logo(tall ? W * 0.5 : W * 0.055, H * (tall ? 0.8 : 0.83), 168 * u, s - 0.02, { max: W * (tall ? 0.9 : 0.62), mid: tall }); flash(s);
    }],
    /* what he does: a word on every beat, he stands in front of it */
    [6, 8, (s) => {
      const WORDS = ["FULL", "STACK", "JS", "VUE", "THREE.JS", "PYTHON", "AI", "ML"], i = Math.min(7, Math.floor(s / B)), q = s - i * B, side = Math.floor(s / BAR) % 2, [dx, dy] = shake(16 * beat(s)); sky("burst", { cx: 0.5, cy: 0.44, k: beat(s) });
      const size = 470 * u * (tall ? 1.3 : 1); txt(WORDS[i], W * 0.5 + dx, H * (tall ? 0.36 : 0.6), size, { al: "center", skew: 0.16, sc: 1 + 0.22 * Math.exp(-q * 16), max: W * 0.96, line: INK, lw: 0.1, sh: HOT, c: "#fff", rot: -0.05 });
      put(560, 700, W * 0.5 + (side ? -1 : 1) * 40 * u + dx, H * 0.62 + dy, 0.66 + 0.02 * beat(s), () => H3.three(g, { t: F12, wind: 2, mouth: i > 5 ? "shout" : "smirk", brow: 0.9, open: 1, pal: LOOK.star }), { foot: 1620, flip: side });
    }],
    /* he runs, the town runs with him */
    [8, 9, (s, p) => {
      sky("dawn", { s: 0.8 + p * 0.1, y: -H * 0.10, m: [-s * 26, 0] }); const y = H * 0.9; fill(g, poly(-10, y - 60 * u, W + 10, y - 60 * u, W + 10, H + 40, -10, H + 40), "#2a1a3e"); g.fillStyle = "#ffd9a0"; g.fillRect(-10, y - 64 * u, W + 20, 5 * u); for (let i = 0; i < 9; i++) { const x = ((i / 9 + s * 0.95) % 1) * (W + 300 * u) - 150 * u; fill(g, poly(x, y + 26 * u, x + 130 * u, y + 26 * u, x + 100 * u, y + 40 * u, x - 40 * u, y + 40 * u), "#6a4a72"); }
      for (let i = 0; i < 3; i++) { const x = ((i / 3 + s * 1.25) % 1) * (W + 400 * u) - 200 * u; g.fillStyle = "#1a0f2c"; g.fillRect(x, y - 520 * u, 16 * u, 480 * u); g.fillRect(x - 70 * u, y - 520 * u, 86 * u, 12 * u); }
      g.fillStyle = "#1a0f2c88"; g.beginPath(); g.ellipse(W * 0.6, y + 6 * u, 210 * u, 17 * u, 0, 0, TAU); g.fill(); put(350, 1000, W * 0.6 - p * 60 * u, y, 0.68, () => H3.run(g, { t: F12, ph: (s * 1.6) % 1 })); streaks(12, 5, 1.7, "#fff6e0cc", 0.2, 0.85, 4); credit(tr("o.r1"), "Vue · Three.js", W * 0.06, H * 0.2, s - 0.06);
    }],
    [9, 10, (s, p) => {
      sky("dawn", { s: 1, zoom: 1.7, y: -H * 0.12, m: [-s * 44, 0] }); const bob = -Math.abs(Math.sin(s * 1.6 * TAU)) * 30 * u; streaks(16, 8, 2, "#ffffffcc", 0, 1, 8); put(560, 660, W * (tall ? 0.5 : 0.36) + p * 40 * u, H * 0.58 + bob, 0.98, () => H3.side(g, { t: F12, wind: 3, mouth: "open", brow: 0.5, open: 1, tilt: 0.05 }), { foot: 1560 }); streaks(8, 18, 2.6, "#ffffff", 0, 1, 10); credit(tr("o.r2"), "Python · API", W * 0.94, H * (tall ? 0.16 : 0.76), s - 0.06, { al: "right" });
    }],
    [10, 11, (s, p) => {
      sky("summer", { s: 0.2, m: [-s * 20, 0] }); g.save(); g.translate(0, H * 0.72); P.grass(g, { t: F12 * 2, w: W, h: 150 * u, n: 90, seed: 4, colors: ["#2f8a48", "#49a850", "#63c05a"] }); g.restore(); put(350, 1000, W * (0.86 - p * 0.4), H * 0.9, 0.5, () => H3.run(g, { t: F12, ph: (s * 1.6) % 1 }));
      g.save(); g.translate(-((s * 1500 * u) % (W * 0.4)) * 0, H - 210 * u); P.grass(g, { t: F12 * 3, w: W, h: 250 * u, n: 80, seed: 9, colors: ["#1f6a39", "#2a7d43", "#3c9a4e"] }); g.restore(); petals(14, "#fff", 2.6); streaks(6, 3, 1.5, "#ffffffbb", 0.05, 0.6, 5); credit(tr("o.r3"), "AI / ML · TSUE", W * 0.06, H * 0.2, s - 0.06, { line: "#0d3f86", c: "#fff27a" });
    }],
    [11, 12, (s, p) => {
      const w = clamp((s - 1.12) / 0.38), ox = w * w * W * 1.2; sky("neon", { s: 0.2, m: [-s * 20 - w * 30, 0] }); const y = H * 0.94; fill(g, poly(-10, y - 80 * u, W + 10, y - 80 * u, W + 10, H + 40, -10, H + 40), "#0d0622"); g.fillStyle = "#24f0ff"; g.fillRect(-10, y - 84 * u, W + 20, 4 * u);
      g.save(); g.globalAlpha = 0.28; g.translate(0, y * 2 - 6 * u); g.scale(1, -1); put(350, 1000, W * 0.42 + ox, y, 0.78, () => H3.run(g, { t: F12, ph: (s * 1.6) % 1, pal: LOOK.neon })); g.restore(); put(350, 1000, W * 0.42 + ox, y - 8 * u, 0.78, () => H3.run(g, { t: F12, ph: (s * 1.6) % 1, pal: LOOK.neon })); streaks(14 + w * 60, 12, 2.2 + w, w > 0.3 ? "#fff" : "#ff8ad0", 0, 1, 5 + w * 26); credit(tr("o.r4"), "Kanatabi", W * 0.94 + ox, H * 0.22, s - 0.06, { al: "right" }); if (w > 0.75) cover("#fff", (w - 0.75) * 4);
    }],

    /* 1. racing */
    [12, 13, (s, p) => {
      const z = 0.1 + 0.8 * out(s * 0.95), vx = W * 0.5, vy = H * 0.455, [dx, dy] = shake(12); sky("road", { cx: 0.5, s: 0.6 }); txt("F1 MAPS", mix(W * 1.5, W * 0.5, out5(s * 1.5)), H * (tall ? 0.33 : 0.36), 250 * u, { skew: 0.25, al: "center", max: W * 0.9, line: INK, lw: 0.08, sh: HOT, sd: 0.04 });
      put(600, 735, vx + dx * z, vy + (H * 0.97 - vy) * z + dy * z, z * (tall ? 0.66 : 1), () => P.car(g, { t: F12, open: 1 })); ep(1, s - 0.15, { y: 0.11 });
    }],
    [13, 14, (s) => {
      const e = clamp((s - 1.1) / 0.4), z = (tall ? 1.35 : 2.1) * (1 + s * 0.12) * (1 + e * e * 5), [dx, dy] = shake(20 + e * 60); sky("road", { cx: 0.5, s: 1, zoom: 1.5, y: H * 0.1 }); rays(W * 0.5, H * 0.45, 70, 3, 420 * u, "#fff3e0cc", 1.2); put(600, 350, W * 0.5 + dx, H * (0.46 + e * 0.3) + dy, z, () => P.car(g, { t: F12, open: s < 0.3 ? 0.5 : 1, shake: 1.5, look: [0, 0] })); if (e > 0.8) cover("#0b0a10", (e - 0.8) * 5);
    }],
    /* 2. rain, then the sun */
    [14, 15, (s, p) => {
      sky("rainy", { s: 0.05, m: [p * 6, 0] }); put(520, 700, W * (tall ? 0.6 : 0.68) - p * 40 * u, H * 0.66, 0.56, () => CAST.rain.draw(g, F12, { s: 0, open: s < 0.8 ? 0 : 1 }), { foot: 1600 }); [..."SHA Weather"].forEach((c, i, a) => { const sz = tall ? W * 0.152 : 150 * u; g.font = `700 ${sz}px ${F.min}, serif`; if ("letterSpacing" in g) g.letterSpacing = "0px"; const x = W * 0.06 + g.measureText(a.slice(0, i).join("")).width; txt(c, x, H * (tall ? 0.24 : 0.42) - (1 - out(s * 1.6 - i * 0.07)) * 26 * u, sz, { w: 700, f: F.min, a: out(s * 1.6 - i * 0.07), line: "#22386e88", lw: 0.08 }); });
      ep(2, s, { y: 0.11, ac: "#dfe8f7", on: "#1c2b52" });
    }],
    [15, 16, (s, p) => {
      sky("rainy", { s: 0.42 + p * 0.6, m: [6 + p * 4, 0] }); put(560, 640, W * (tall ? 0.56 : 0.62) - p * 40 * u, H * 0.6 - p * 20 * u, 0.86, () => H3.side(g, { t: F12, wind: 1.6, open: clamp((s - 0.35) * 5), mouth: s > 0.7 ? "smirk" : "calm", tilt: mix(0, 0.12, smooth(p * 1.4)), look: [0, -0.4], pal: s > 0.45 ? LOOK.day : LOOK.rain }), { foot: 1600 }); if (s > 0.4) petals(22, "#ffc4d6", 2);
      vert("雨のち、晴れ", W * (tall ? 0.12 : 0.13), H * 0.2, 74 * u, { f: F.min, w: 700, a: out(s * 2), line: "#1c2b52aa", lw: 0.12 });
    }],
    /* 3. the last showing */
    [16, 17, (s, p) => {
      sky("cinema", { cx: tall ? 1 : 0 }); const x0 = W * (tall ? 0.05 : 0.055), y0 = H * (tall ? 0.13 : 0.135), w = W * (tall ? 0.9 : 0.545), h = H * (tall ? 0.27 : 0.565), cx = x0 + w / 2, cy = y0 + h / 2, n = Math.floor(s / B);
      g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); if (n < 2) { const a = (s % B) / B; g.fillStyle = "#b9b1a1"; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, W, -TAU / 4, -TAU / 4 + a * TAU); g.fill(); g.strokeStyle = "#17131a"; g.lineWidth = 3; for (const r of [0.36, 0.42]) { g.beginPath(); g.arc(cx, cy, h * r, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(x0, cy); g.lineTo(x0 + w, cy); g.moveTo(cx, y0); g.lineTo(cx, y0 + h); g.stroke(); txt(String(2 - n), cx, cy + h * 0.2, h * 0.58, { f: F.ant, c: "#17131a", al: "center" }); } else { txt("CiniPhille", cx, cy + h * 0.08, h * 0.3, { f: F.ant, c: "#17131a", al: "center", max: w * 0.86 }); g.fillStyle = "#c4142f"; g.fillRect(cx - w * 0.2 * out((s - 0.75) * 4), cy + h * 0.2, w * 0.4 * out((s - 0.75) * 4), 5 * u); } g.restore();
      put(500, 800, W * (tall ? 0.62 : 0.8), H * (tall ? 0.72 : 0.66), 0.55, () => CAST.film.draw(g, F12, { open: 1, mouth: "calm" }), { foot: 1640 }); ep(3, s, { y: tall ? 0.52 : 0.86, x: 0.055, ac: "#c4142f" });
    }],
    [17, 18, (s, p) => {
      cover("#0b0a0c"); const fl = 0.82 + 0.18 * noise(Math.floor(T * 12)), q = g.createLinearGradient(0, 0, W, H * 0.5); q.addColorStop(0, `rgba(240,230,205,${0.55 * fl})`); q.addColorStop(0.6, "rgba(240,230,205,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); put(500, 640, W * (tall ? 0.5 : 0.56) + p * 26 * u, H * 0.52, 1.05 + p * 0.05, () => H3.three(g, { t: F12, wind: 0.2, pal: LOOK.film, look: [-0.7, -0.2], open: s > 0.6 && s < 0.72 ? 0 : 1, brow: -0.4, mouth: s > 0.72 ? "smirk" : "calm" }), { foot: 1600 }); cover("#000", (1 - fl) * 0.9);
      const r = rng(Math.floor(T * 12) + 5); g.fillStyle = "#efe6d466"; for (let i = 0; i < 26; i++) g.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3); g.fillRect(r() * W, 0, 1.5, H); vert("最終上映", W * (tall ? 0.88 : 0.92), H * 0.2, 88 * u, { f: F.ant, c: "#d11a37", a: out(s * 3) }); txt(tr("o.e3"), W * 0.5, H * 0.92, 46 * u, { w: 800, f: F.ui, al: "center", line: "#0a090b", lw: 0.2, a: clamp((s - 0.35) * 8), max: W * 0.9 });
    }],
    /* 4. the town does not sleep */
    [18, 19, (s, p) => {
      sky("neon", { s: 0.1 + p * 0.3, m: [p * 8, 0] }); put(560, 640, W * (tall ? 0.42 : 0.26), H * 0.52, 0.66, () => CAST.neon.draw(g, F12, { open: 1 }), { foot: 1620, flip: true }); const gl = (n, y, size, o) => { const f = Math.floor(T * 12), x = W * (tall ? 0.06 : 0.44), wild = s < 0.35 || (f % 9) < 2; for (let i = 0; i < 6; i++) { g.save(); g.beginPath(); const h = size * 1.2 / 6; g.rect(0, y - size + i * h, W, h + 0.5); g.clip(); const d = wild ? (noise(f * 7 + i) - 0.5) * 90 * u : 0; if (wild) { txt(n, x + d + 9 * u, y, size, { ...o, c: "#ff2a9a", max: W * (tall ? 0.88 : 0.52) }); txt(n, x + d - 9 * u, y, size, { ...o, c: "#24f0ff", max: W * (tall ? 0.88 : 0.52) }); } txt(n, x + d, y, size, { ...o, max: W * (tall ? 0.88 : 0.52) }); g.restore(); } };
      gl("CYBERPUNK", H * (tall ? 0.24 : 0.36), 150 * u, { c: "#fff" }); if (s > B) gl("2077", H * (tall ? 0.36 : 0.58), 205 * u, { c: "#ffe53b" }); ep(4, s, { x: tall ? 0.05 : 0.44, y: tall ? 0.11 : 0.15, ac: "#24f0ff", on: "#0b0626" });
    }],
    [19, 20, (s, p) => {
      sky("neon", { s: 0.6, zoom: 1.8, y: -H * 0.2, m: [10 + p * 6, 0] });  put(600, 640, W * 0.5 - p * 30 * u, H * 0.52, (tall ? 1.2 : 1.6) + p * 0.08, () => CAST.neon.draw(g, F12, { open: s < 0.18 ? 0 : 1, look: [-0.2, 0] }), { flip: true, foot: 1500 }); vert("眠らない街", W * (tall ? 0.88 : 0.9), H * 0.2, 118 * u, { f: F.dot, c: "#ff2a9a", line: "#0b0626", lw: 0.16, a: out(s * 5) }); g.fillStyle = "#0b062638"; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2); const f = Math.floor(T * 12); if (f % 7 < 2 || s > 1.3) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#24f0ffaa" : "#ff2a9aaa"; g.fillRect(noise(f + i) * W * 0.7, noise(f + i * 3) * H, W * 0.5, (4 + noise(f * 3 + i) * 26) * u); }
    }],
    /* 5. match point */
    [20, 21, (s) => {
      const i = Math.floor(s / B), q = (s % B) / B, cx = tall ? 0.6 : 0.68, hit = i % 2 === 0 ? Math.exp(-q * 5) : 0, bx = W * cx - 230 * u, by = H * (tall ? 0.78 : 0.66), fx = W * 0.14, fy = H * 0.3, a = i % 2 === 0 ? 1 - q : q, x = mix(fx, bx, a), y = mix(fy, by, a) - Math.sin(a * Math.PI) * 190 * u; sky("sport", { cx, cy: 0.42, k: beat(s) });
      const words = () => { txt("PING", W * (tall ? 0.06 : 0.05), H * (tall ? 0.25 : 0.42), 250 * u, { f: F.reg, rot: -0.1, line: "#053a55", lw: 0.13, sh: HOT, sc: 1 + 0.5 * Math.exp(-s * 12), max: W * 0.5 }); if (i >= 1) txt("PONG", W * (tall ? 0.2 : 0.12), H * (tall ? 0.36 : 0.7), 250 * u, { f: F.reg, rot: -0.1, line: "#053a55", lw: 0.13, sh: HOT, sc: 1 + 0.5 * Math.exp(-(s - B) * 12), max: W * 0.5 }); }; if (!tall) words();
      put(560, 640, W * cx, H * (tall ? 0.62 : 0.5), 0.63, () => CAST.pong.draw(g, F12, { k: hit, open: 1 }), { foot: 1640 }); if (tall) words(); g.strokeStyle = "#fff"; g.globalAlpha = 0.7; g.lineWidth = 12 * u; g.beginPath(); for (let k = 0; k < 9; k++) { const b = clamp(a - (i % 2 ? 1 : -1) * k * 0.035), X = mix(fx, bx, b), Y = mix(fy, by, b) - Math.sin(b * Math.PI) * 190 * u; k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.globalAlpha = 1; ball(x, y, mix(13, 34, a) * u); ep(5, s, { y: 0.11, ac: "#ffd21f", on: "#053a55" });
    }],
    [21, 22, (s) => {
      const t0 = B * 1.5, a = s - t0, cx = 0.55, bx = W * cx - 380 * u, by = H * 0.8, [dx, dy] = shake(a > 0 ? 60 * Math.exp(-a * 5) : 6); sky("sport", { cx: a > 0 ? 0.38 : 0.5, cy: a > 0 ? 0.6 : 0.4, k: a > 0 ? Math.exp(-a * 4) * 2 : 0 });
      if (a > 0) rays(bx, by - 100 * u, 80, 6, 260 * u, "#fff", 1.6); put(560, 700, W * cx + dx, H * 0.46 + dy, 0.95, () => CAST.pong.draw(g, F12, { k: a > 0 ? Math.exp(-a * 3) : -clamp(s / t0) * 0.7, open: 1, look: [-0.6, 0.4] }), { foot: 1640 });
      if (a < 0) { const q = clamp(s / t0); ball(mix(W * 0.02, bx, q), mix(H * 0.12, by - 100 * u, q), mix(12, 70, q * q) * u); } else { const q = clamp(a / 0.72), r = mix(70 * u, Math.hypot(W, H) * 0.75, q * q * q); if (q < 0.9) txt("ドンッ！", W * 0.5, H * 0.4, 330 * u, { f: F.reg, al: "center", rot: -0.16, c: "#ffd21f", line: "#053a55", lw: 0.1, sc: 1 + 0.6 * Math.exp(-a * 14), max: W * 0.92 }); ball(mix(bx, W * 0.5, q), mix(by - 100 * u, H * 0.5, q), r); if (q > 0.96) cover("#fff"); }
    }],
    /* 6. the journey */
    [22, 23, (s, p) => {
      sky("summer", { s: 0.3 - p * 0.2, m: [p * 6, 0] }); put(500, 1100, W * (tall ? 0.6 : 0.68), H * 0.72, 0.42 + p * 0.03, () => H3.back(g, { t: F12, wind: 2, pack: true }), { foot: 1840 }); g.save(); g.translate(0, H - 190 * u); P.grass(g, { t: F12, w: W, h: 220 * u, n: 100, seed: 9, colors: ["#1f6a39", "#2a7d43", "#3c9a4e", "#58b85a"] }); g.restore();
      const e = pop(s * 2.4), M9 = { w: 900, f: F.maru, line: "#0d3f86", sh: "#ff5a4e" }; txt("かなたび", W * 0.07, H * (tall ? 0.24 : 0.34), 66 * u, { ...M9, sh: null, lw: 0.2, ls: 0.3, a: out(s * 4 - 0.4) }); txt("Kanatabi", W * 0.055, H * (tall ? 0.33 : 0.56), 225 * u, { ...M9, lw: 0.13, sc: e, max: W * (tall ? 0.9 : 0.58), ls: -0.03 }); kana(9, s, 60); ep(6, s, { y: 0.11, ac: "#ff5a4e" }); cover("#fff", 1 - s * 3.2);
    }],
    [23, 24, (s, p) => {
      sky("summer", { s: 0.9, zoom: 1.4, y: -H * 0.05, m: [8 + p * 8, 0] }); kana(10, s + 2, 90); put(560, 640, W * (tall ? 0.52 : 0.58), H * 0.55 - p * 14 * u, 0.78 + p * 0.05, () => H3.three(g, { t: F12, wind: 2.4, mouth: s > 0.5 ? "open" : "smirk", brow: -0.1, look: [-0.4, -0.8], open: 1 }), { foot: 1620 }); kana(5, s * 1.5 + 5, 190); petals(16, "#fff", 2.6);
    }],

    /* the rush: a picture on every beat, everything we have seen */
    [24, 26, (s, p) => {
      const i = Math.min(7, Math.floor(s / B)), q = s - i * B, z = 1 + q * 0.35, X = W * 0.5, Y = H * 0.52, [dx, dy] = shake(18); const R = [
        () => { sky("road", { cx: 0.5, s: 1 }); put(600, 420, X + dx, Y + dy, (tall ? 0.95 : 1.35) * z, () => P.car(g, { t: F12, open: 1 })); },
        () => { sky("rainy", { s: 1 }); put(560, 640, X, Y, 0.95 * z, () => H3.side(g, { t: F12, wind: 2, mouth: "smirk", open: 1 }), { foot: 1560 }); },
        () => { sky("cinema", { cx: tall ? 1 : 0 }); put(500, 620, X, Y, 1.0 * z, () => H3.three(g, { t: F12, wind: 1, pal: LOOK.film, mouth: "shout", brow: 1, open: 1 }), { foot: 1560 }); },
        () => { sky("neon", { s: 0.4 }); put(560, 640, X, Y, 1.0 * z, () => CAST.neon.draw(g, F12, { open: 1, mouth: "shout" }), { foot: 1560, flip: true }); },
        () => { sky("sport", { cx: 0.4, cy: 0.5, k: 1 }); put(400, 860, X, Y, 0.85 * z, () => CAST.pong.draw(g, F12, { k: Math.exp(-q * 6), open: 1 }), { foot: 1640 }); },
        () => { sky("summer", { s: 0.5, m: [-s * 20, 0] }); put(350, 620, X, Y, 0.95 * z, () => H3.run(g, { t: F12, ph: (s * 1.6) % 1 })); streaks(14, 4, 2, "#fff", 0, 1, 9); },
        () => { sky("burst", { cx: 0.5, cy: 0.5, k: 1 }); put(490, 604, X, Y, (tall ? 1.5 : 2.2) * z, () => H3.three(g, { t: F12, wind: 2, brow: 1, open: 1, mouth: "calm", pal: LOOK.star })); },
        () => { cover("#05030c"); txt("SHA", X, H * 0.5 + 170 * u, 480 * u * z, { al: "center", skew: 0.16, c: q < 0.19 ? "#fff" : HOT, max: W * 0.9 }); },
      ]; R[i](); if (i < 7) rays(X, Y, 56, i + 2, H * 0.56, i % 2 ? "#ffffffdd" : "#16082add", 1.3);
    }],
    /* the last hit: here the page itself takes the stage */
    [26, 40, (s) => { rays(W * (tall ? 0.45 : 0.69), H * 0.45, Math.round(50 * clamp(1 - s * 0.9)), 9, H * (0.6 + s * 0.4), "#fff7e6", 1.3); flash(s, 0.9); }],
  ];

  /* ---------- playing ---------- */
  const el = document.getElementById("clip"), cv = document.getElementById("clipArt"), bar = document.getElementById("clipLine"), root = document.documentElement;
  const CLIP = (window.CLIP = { on: false, last: false, len: END, BAR, SHOTS, init, start, stop, frame, at });
  let S = null, raw = null, buf = null, src = null, vol = null, t0 = 0, p0 = 0, clock = 0, wait = false, awake = 0;

  function init(o) { S = o; tr = o.tr; g = cv.getContext("2d"); calm = o.calm; CLIP.load = load; }
  function size() { W = root.clientWidth; H = window.innerHeight; tall = W / H < 0.9; u = tall ? Math.min(H / 1000, W / 640) : Math.min(H / 1000, W / 1500); dpr = Math.min(window.devicePixelRatio || 1, tall ? 1.75 : 1.5); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  /* the file is asked for once, when it is likely to be needed */
  function load() { return (raw = raw || fetch("theme.mp3").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).catch(() => { raw = null; return null; })); }
  async function decode() { const ctx = S.ctx(); if (buf || !ctx) return buf; const a = await load(); if (!a) return null; try { buf = await ctx.decodeAudioData(a.slice(0)); } catch (e) { buf = null; } return buf; }
  function play() { const ctx = S.ctx(); if (!ctx || !buf || src || !CLIP.on) return; if (ctx.state !== "running") { ctx.resume().then(play, () => {}); return; } if (!vol) { vol = ctx.createGain(); vol.connect(ctx.destination); } vol.gain.cancelScheduledValues(0); vol.gain.value = S.isOn() ? 0.8 : 0; src = ctx.createBufferSource(); src.buffer = buf; src.connect(vol); const now = clock; src.start(ctx.currentTime + 0.02, Math.max(0, now)); t0 = ctx.currentTime + 0.02 - now; }
  function hush(fade) { if (!src) return; const s = src, ctx = S.ctx(); src = null; try { if (fade && vol) { vol.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); s.stop(ctx.currentTime + fade); } else s.stop(); } catch (e) { /* it has ended */ } }
  const sync = () => { const ctx = S.ctx(); if (src && ctx && ctx.state === "running") { clock = Math.max(0, ctx.currentTime - t0); p0 = performance.now() - clock * 1000; } else clock = (performance.now() - p0) / 1000; };

  async function start() {
    if (CLIP.on) return; CLIP.on = true; CLIP.last = false; wait = true; clock = 0; size(); el.hidden = false; root.classList.add("is-clip"); root.classList.remove("is-last"); cover0(); S.before(); wake(); document.getElementById("clipSkip").focus({ preventScroll: true });
    if (S.isOn()) await Promise.race([decode(), new Promise((r) => setTimeout(r, 2500))]);
    if (!CLIP.on) return; wait = false; p0 = performance.now(); clock = 0; play(); if (S.isOn() && !src) decode().then(() => { sync(); play(); });
  }
  function cover0() { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#05030c"; g.fillRect(0, 0, cv.width, cv.height); }
  function release() { if (CLIP.last) return; CLIP.last = true; root.classList.add("is-last"); S.reveal(); }
  function stop(done) { if (!CLIP.on) return; release(); CLIP.on = false; CLIP.last = false; el.hidden = true; root.classList.remove("is-clip", "is-last"); hush(done ? 0 : 0.7); S.after(!!done); }
  /* draws the moment t. Returns the list of skies for sky.js */
  function draw(t) {
    T = t; F12 = Math.floor(t * 12) / 12; list = []; M = [0, 0]; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); const b = t / BAR + 1e-6; for (const [a, z, fn] of SHOTS) if (b >= a && b < z) { fn(t - a * BAR, (b - a) / (z - a)); break; } bar.style.transform = `scaleX(${clamp(t / END)})`; return list;
  }
  function frame() { if (wait) { return; } sync(); const t = clock; if (t >= END) return stop(true); if (t >= LAST) release(); if (awake && performance.now() > awake) { awake = 0; el.classList.remove("is-awake"); } const l = draw(t); if (!CLIP.last) S.sky(l, t, M, W, H); }
  /* one still picture: for checks and for the picture in the menu */
  function at(t) { size(); el.hidden = false; root.classList.add("is-clip"); root.classList.toggle("is-last", t >= LAST); CLIP.hold = true; const l = draw(t); if (t < LAST) S.sky(l, t, M, W, H); }
  function wake() { awake = performance.now() + 2200; el.classList.add("is-awake"); }

  addEventListener("resize", () => { if (CLIP.on) size(); });
  document.getElementById("clipSkip").addEventListener("click", () => stop(false));
  addEventListener("keydown", (e) => { if (CLIP.on && e.key === "Escape") { e.preventDefault(); stop(false); } });
  ["pointermove", "pointerdown"].forEach((n) => el.addEventListener(n, wake, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!CLIP.on || wait) return; if (document.hidden) { sync(); hush(); } else { p0 = performance.now() - clock * 1000; play(); } });
  CLIP.sound = (on) => { if (!CLIP.on || wait) return; if (vol && S.ctx()) vol.gain.setTargetAtTime(on ? 0.8 : 0, S.ctx().currentTime, 0.05); if (on && !src) decode().then(() => { sync(); play(); }); };
})();
