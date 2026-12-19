/* ==========================================================
   Six figures of dots, one per project. Every figure is a list of patches:
   a patch is a surface f(u, v) -> [x, y, z] with u, v in 0..1 and a colour.
   Dots are spread evenly over the area, so a figure needs no model file.
   Units: the figure is about 640 high; x right, y DOWN, z towards the viewer.
   DotsFigures[name](N) -> the data of a shape for engine.js (see the top of that file).
   The file runs in a worker, so building a figure never stops the page:
   postMessage({ name, N }) -> { name, s }. It also works as a plain script.
   ========================================================== */
self.DotsFigures = (() => {
  "use strict";
  const LIT = 192, GLOW = 64, RAIN = 1, TURN = 2, BALL = 3, BLINK = 4, RUN = 5, ORBIT = 8;
  const { PI, sin, cos, abs, max, min, hypot, sqrt, floor, pow, sign } = Math, TAU = PI * 2;
  const mix = (a, b, t) => a + (b - a) * t, blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hash = (a, b, c = 0) => { const x = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - floor(x); };
  // smooth curve through key frames [[t, a, b, ...], ...]
  const keys = (list) => (t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const a = list[i], b = list[i + 1]; let k = clamp((t - a[0]) / (b[0] - a[0])); k = k * k * (3 - 2 * k); return a.slice(1).map((x, j) => mix(x, b[j + 1], k)); };

  /* ---------- patches ----------
     c: [r, g, b] or (u, v, p) -> [r, g, b, kind?, motion?] or null for a hole
     d: density, out: a point inside the body (normals look away from it), two: both sides are seen */
  const patch = (f, c, o = {}) => ({ f, c, d: 1, k: LIT, m: 0, ...o });
  function box(x, y, z, w, h, d, c, o = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2, at = o.at || ((p) => p), q = (f) => patch((u, v) => { const p = f(u * 2 - 1, v * 2 - 1); return at([x + p[0] * X, y + p[1] * Y, z + p[2] * Z]); }, c, { out: () => at([x, y, z]), ...o });
    return [[(u, v) => [u, v, 1]], [(u, v) => [u, v, -1]], [(u, v) => [1, v, u]], [(u, v) => [-1, v, u]], [(u, v) => [u, -1, v]], [(u, v) => [u, 1, v]]].map((a, i) => ({ ...q(a[0]), side: i })).filter((_, i) => !(o.skip || []).includes(i));
  }
  const ball = (x, y, z, r, c, o = {}) => patch((u, v) => { const a = u * TAU, b = v * PI; return [x + r * sin(b) * cos(a), y - r * cos(b), z + r * sin(b) * sin(a)]; }, c, { out: () => [x, y, z], ...o });
  const tube = (path, r, c, o = {}) => patch((u, v) => {
    const p = path(u), q = path(u + .004), t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l;
    const up = abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let n = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const k = hypot(...n); n = n.map((x) => x / k);
    const b = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], a = v * TAU, R = typeof r === "function" ? r(u) : r;
    return [0, 1, 2].map((i) => p[i] + R * (n[i] * cos(a) + b[i] * sin(a)));
  }, c, { out: (u) => path(u), ...o });
  const line = (a, b, r, c, o) => tube((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], r, c, o);
  // flat ring across the z axis; hub and wheel sides
  const ring = (x, y, z, r0, r1, c, o = {}) => patch((u, v) => { const r = sqrt(mix(r0 * r0, r1 * r1, v)), a = u * TAU; return [x + r * cos(a), y + r * sin(a), z]; }, c, { out: () => [x, y, z - (o.face || 1) * 9], ...o });
  const drum = (x, y, z0, z1, r, c, o = {}) => patch((u, v) => { const a = u * TAU; return [x + r * cos(a), y + r * sin(a), mix(z0, z1, v)]; }, c, { out: (u, v) => [x, y, mix(z0, z1, v)], ...o });
  const free = (list, o) => ({ list, ...o }); // ready dots: [x, y, z, r, g, b, kind, motion]

  /* ---------- dots over the patches ---------- */
  function build(N, parts, o) {
    parts = parts.flat(9); const s = { p: new Float32Array(N * 3), c: new Uint8Array(N * 4), n: new Int8Array(N * 4), flow: 0, deep: true, ...o }, E = 1e-3;
    const slope = (f, u, v) => { const p = f(u, v), a = f(u + E, v), b = f(u, v + E), x = (a[0] - p[0]) / E, y = (a[1] - p[1]) / E, z = (a[2] - p[2]) / E, X = (b[0] - p[0]) / E, Y = (b[1] - p[1]) / E, Z = (b[2] - p[2]) / E; const n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; return { p, n, j: hypot(n[0], n[1], n[2]) }; };
    let total = 0, loose = 0;
    for (const a of parts) {
      if (a.list) { loose += a.list.length; continue; }
      const G = a.g || 12; a.top = 0; let sum = 0;
      for (let i = 0; i < G; i++) for (let k = 0; k < G; k++) { const u = (i + .5) / G, v = (k + .5) / G, h = slope(a.f, u, v); if (h.j > a.top) a.top = h.j; if (typeof a.c !== "function" || a.c(u, v, h.p)) sum += h.j; }
      a.area = sum / G / G * a.d; a.top *= 1.06; total += a.area;
    }
    let i = 0; const room = N - min(loose, N * .5), put = (p, n, c, k, m) => { if (i >= N) return; s.p.set(p, 3 * i); s.c[4 * i] = c[0]; s.c[4 * i + 1] = c[1]; s.c[4 * i + 2] = c[2]; s.c[4 * i + 3] = k; s.n[4 * i] = n[0] * 127; s.n[4 * i + 1] = n[1] * 127; s.n[4 * i + 2] = n[2] * 127; s.n[4 * i + 3] = m; i++; };
    for (const a of parts) if (a.list) for (const q of a.list) put(q, q[8] || [0, 0, 0], q.slice(3, 6), q[6], q[7]);
    for (const a of parts) {
      if (a.list) continue;
      const want = Math.round(a.area / total * room); let got = 0, side = 1, u = rnd(), v = rnd();
      for (let t = 0; got < want && t < want * 40 + 400; t++) {
        u += .7548776662; u -= floor(u); v += .5698402910; v -= floor(v); const h = slope(a.f, u, v); if (h.j < a.top * rnd()) continue;
        const c = typeof a.c === "function" ? a.c(u, v, h.p) : a.c; if (!c) continue;
        let n = h.n.map((x) => x / (h.j || 1)); if (a.out) { const q = a.out(u, v), w = n[0] * (h.p[0] - q[0]) + n[1] * (h.p[1] - q[1]) + n[2] * (h.p[2] - q[2]); if (w < 0) n = n.map((x) => -x); }
        if (a.two) { if (side < 0) n = n.map((x) => -x); side = -side; }
        put(h.p, a.k === GLOW && !a.hide ? [0, 0, 0] : n, c, c[3] || a.k, c[4] || a.m); got++;
      }
    }
    for (let k = 0, M = i; i < N; k++) { const j = (k * 7919) % M, q = [s.p[3 * j] + rnd() * 3 - 1.5, s.p[3 * j + 1] + rnd() * 3 - 1.5, s.p[3 * j + 2]]; put(q, [s.n[4 * j] / 127, s.n[4 * j + 1] / 127, s.n[4 * j + 2] / 127], s.c.slice(4 * j, 4 * j + 3), s.c[4 * j + 3], s.n[4 * j + 3]); }
    // random order: neighbours arrive at different moments
    for (let a = N - 1; a > 0; a--) { const b = (Math.random() * (a + 1)) | 0; for (const [arr, w] of [[s.p, 3], [s.c, 4], [s.n, 4]]) for (let q = 0; q < w; q++) { const x = arr[w * a + q]; arr[w * a + q] = arr[w * b + q]; arr[w * b + q] = x; } }
    s.rad = sqrt(total / room) * (o.thick || .5);
    return s;
  }

  /* ---------- CiniPhille: a film reel ---------- */
  function reel(N) {
    const X = -150, R = 285, T = 46, steel = [118, 127, 148], bright = [176, 184, 202], film = [44, 33, 44], red = [240, 42, 62], o = { m: TURN };
    const holes = Array.from({ length: 5 }, (_, i) => [X + 168 * cos(i / 5 * TAU - PI / 2), 168 * sin(i / 5 * TAU - PI / 2)]), open = (p) => holes.some((h) => hypot(p[0] - h[0], p[1] - h[1]) < 68);
    const parts = [];
    for (const f of [1, -1]) {
      parts.push(ring(X, 0, f * T, 62, R, (u, v, p) => open(p) ? null : steel, { ...o, face: f, d: 1.15 }), ring(X, 0, f * (T + 4), 20, 62, red, { ...o, face: f, d: 1.5 }));
      parts.push(tube((t) => [X + R * cos(t * TAU), R * sin(t * TAU), f * T], 10, bright, { ...o, d: 1.2 }), tube((t) => [X + 62 * cos(t * TAU), 62 * sin(t * TAU), f * (T + 4)], 5, bright, { ...o, d: 1.4 }));
      for (const h of holes) parts.push(tube((t) => [h[0] + 68 * cos(t * TAU), h[1] + 68 * sin(t * TAU), f * T], 5, bright, { ...o, d: 1.3 }));
      parts.push(ring(X, 0, f * (T - 9), 62, 236, (u, v, p) => { const r = hypot(p[0] - X, p[1]); return !open(p) ? null : (r / 9 | 0) % 2 ? film : [104, 66, 62]; }, { ...o, face: f }));
    }
    parts.push(drum(X, 0, -T + 9, T - 9, 236, (u, v) => (v < .17 || v > .83) && (u * 84 % 1) < .5 ? [226, 228, 236] : film, o));
    // the film that runs off the reel and turns its frames to the viewer
    const path = (t) => [X + 690 * t, 236 + 20 * sin(t * 6) - 250 * t * t * t, 54 * sin(t * 4.4) * t], wide = (t) => { const a = min(1, t * 2.4) * PI * .46; return [0, sin(a), cos(a)]; };
    const tint = [[255, 64, 78], [255, 140, 46], [255, 202, 60], [64, 148, 255], [140, 92, 255]];
    parts.push(patch((u, v) => { const p = path(u), w = wide(u), k = (v - .5) * mix(2 * T - 18, 128, min(1, u * 2)); return [p[0] + w[0] * k, p[1] + w[1] * k, p[2] + w[2] * k]; }, (u, v) => {
      const e = abs(v - .5), f = u * 8, i = floor(f), x = f - i;
      if (e > .34) return e < .45 && (u * 40 % 1) < .5 ? null : film;
      return x < .08 || x > .92 ? film : [...blend(tint[i % 5], tint[(i + 1) % 5], clamp(v * 1.6 - .4) * .7), GLOW];
    }, { two: true, hide: true, d: 1.7, g: 30 }));
    return build(N, parts, { size: [930, 640], spin: [X, X, 0, .55], yaw: -.8, tilt: .16, speed: .34, thick: .54 });
  }

  /* ---------- Cyberpunk 2077: a neon city ---------- */
  function city(N) {
    seed = 77; const base = 190, gap = 112, neon = [[0, 226, 255], [255, 44, 146], [252, 226, 12]], body = [50, 52, 96], parts = [];
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
      const d = hypot(i, k), w = 70 + rnd() * 16, e = 70 + rnd() * 16, h = i || k ? 70 + 300 * Math.exp(-d * d * .34) * (.55 + rnd() * .6) : 400, x = i * gap + (rnd() - .5) * 10, z = k * gap + (rnd() - .5) * 10, col = neon[(rnd() * 3) | 0], id = i * 9 + k;
      const wall = (across, side) => (u, v) => {
        const X = u * across, Y = v * h; if (min(X, across - X) < 3.4 || Y < 4) return [...col, GLOW];
        const a = floor(X / 13), b = floor(Y / 15), fx = X / 13 - a, fy = Y / 15 - b, q = hash(a + side * 31, b, id);
        return q < .4 && fx > .12 && fx < .88 && fy > .2 && fy < .8 ? [...(q < .28 ? col : neon[(q * 97 | 0) % 3]), GLOW, q < .12 ? BLINK : 0] : body;
      };
      box(x, base - h / 2, z, w, h, e, null, { hide: true, g: 8 }).forEach((s) => { if (s.side === 5) return; s.c = s.side === 4 ? (u, v) => min(u, 1 - u) * w < 4 || min(v, 1 - v) * e < 4 ? [...col, GLOW] : [66, 68, 116] : wall(s.side < 2 ? w : e, s.side); s.d = s.side === 4 ? .8 : 1.1; parts.push(s); });
      if (d > 0 && d < 2 && rnd() < .5) parts.push(line([x, base - h, z], [x, base - h - 46, z], 2.2, [...neon[1], GLOW], { d: 2.2 }));
    }
    // the tower: antenna, two rings and a yellow sign
    parts.push(line([0, base - 400, 0], [0, base - 520, 0], 3, [252, 226, 12, GLOW], { d: 2.4 }), box(48, base - 250, 0, 12, 190, 60, (u, v) => (v * 7 % 1) < .62 && abs(u - .5) < .36 ? [20, 18, 30, GLOW] : [252, 226, 12, GLOW], { hide: true, d: 1.8 }));
    for (const [y, r] of [[base - 416, 74], [base - 446, 52]]) parts.push(tube((t) => [r * cos(t * TAU), y, r * sin(t * TAU)], 3, [0, 226, 255, GLOW], { d: 2 }));
    // streets and traffic
    parts.push(patch((u, v) => { const r = sqrt(v) * 345, a = u * TAU; return [r * cos(a), base + 1, r * sin(a)]; }, (u, v, p) => { const g = (x) => abs(x - gap * Math.round(x / gap - .5) - gap / 2); return v > .965 ? [0, 226, 255, GLOW] : g(p[0]) < 3 || g(p[2]) < 3 ? [255, 44, 146, GLOW] : [34, 36, 64]; }, { out: () => [0, base + 60, 0], hide: true, d: .75 }));
    const cars = []; for (let i = 0; i < N * .012; i++) { const l = (rnd() * 4 | 0) - 1.5, a = rnd() < .5, car = rnd() * 18 | 0; cars.push([-300 + (car / 18 + rnd() * .035) * 600, base - 5 - rnd() * 4, l * gap + (a ? 9 : -9) + rnd() * 5, ...(a ? [255, 250, 220] : [255, 48, 70]), GLOW, RUN]); }
    for (let i = 0; i < N * .006; i++) { const car = rnd() * 5 | 0; cars.push([-300 + (car / 5 + rnd() * .05) * 600, base - 300 - car % 3 * 46 + rnd() * 5, 190 * (car % 2 ? 1 : -1) + rnd() * 8, 0, 226, 255, GLOW, RUN]); }
    return build(N, [parts, free(cars)], { size: [780, 720], mv: [-300, 600, .16, 0], yaw: -.55, tilt: .4, speed: .3, thick: .5, dy: 66 });
  }

  /* ---------- Ping Pong: a bat and a ball ---------- */
  function bat(N) {
    const A = -.62, ca = cos(A), sa = sin(A), at = (p) => { const y = p[1] + 40; return [p[0] * ca - y * sa, p[0] * sa + y * ca, p[2]]; }, wood = [222, 170, 104], red = [232, 34, 54], black = [46, 48, 62], T = 13;
    const edge = (a) => [218 * cos(a), -62 + 226 * sin(a)], out = (u, v) => at([0, -62, 0]), parts = [];
    for (const f of [1, -1]) parts.push(patch((u, v) => { const a = u * TAU, r = sqrt(v), e = edge(a); return at([e[0] * r, -62 + (e[1] + 62) * r, f * T]); }, (u, v, p) => {
      const y = (-p[0] * sa + p[1] * ca) - 40, x = p[0] * ca + p[1] * sa; // back in the bat's own frame
      if (y > 98 - x * x * .0006) return wood; const k = hypot(x, y + 62); return f > 0 && k > 66 && k < 74 ? [255, 236, 236] : f > 0 ? red : black;
    }, { out: () => at([0, -62, -f * 40]), d: 1.1 }));
    parts.push(patch((u, v) => { const e = edge(u * TAU); return at([e[0], e[1], (v - .5) * 2 * T]); }, (u, v) => abs(v - .5) < .2 ? [250, 214, 150] : v > .5 ? red : black, { out, d: 1.5 }));
    // handle: a rounded bar with three stripes
    const bar = keys([[0, 40, 17], [.25, 27, 19], [.8, 29, 20], [1, 34, 21]]);
    parts.push(patch((u, v) => { const [w, d] = bar(u), a = v * TAU, q = (c) => sign(c) * pow(abs(c), .6); return at([w * q(cos(a)), mix(146, 318, u), d * q(sin(a))]); }, (u, v) => { const x = cos(v * TAU); return abs(x) < .2 ? [246, 246, 250] : abs(x) < .5 ? [42, 70, 236] : wood; }, { out: (u) => at([0, mix(146, 318, u), 0]), d: 1.3 }),
      patch((u, v) => { const a = u * TAU, r = sqrt(v), q = (c) => sign(c) * pow(abs(c), .6); return at([34 * r * q(cos(a)), 318, 21 * r * q(sin(a))]); }, wood, { out: () => at([0, 300, 0]), d: 1.3 }));
    const c = at([0, -62, 0]); parts.push(ball(c[0], c[1], T + 47, 46, [255, 142, 34], { m: BALL, d: 1.6 }));
    return build(N, parts, { size: [690, 690], mv: [300, 1, 2.3, 0], yaw: -1.15, tilt: .12, speed: .36, thick: .52, dy: -12 });
  }

  /* ---------- SHA Weather: sun, cloud, rain and lightning ---------- */
  function cloud(N) {
    seed = 5; const puffs = [[-205, 10, 0, 106], [-104, -62, 24, 132], [48, -92, -14, 154], [196, -6, 8, 118], [70, 22, 78, 122], [-70, 34, -60, 116], [-118, 34, 78, 92], [120, 30, -74, 104]], floorY = 92, parts = [];
    puffs.forEach((b, i) => parts.push(ball(...b, (u, v, p) => p[1] > floorY || puffs.some((q, k) => k !== i && hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < q[3] - 1) ? null : blend([206, 222, 255], [66, 98, 206], clamp((p[1] + 200) / 290)))));
    parts.push(patch((u, v) => [mix(-290, 300, u), floorY, mix(-160, 190, v)], (u, v, p) => puffs.some((q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < q[3]) ? [58, 86, 190] : null, { out: () => [0, 0, 0], g: 24 }));
    const S = [196, -176, -150], sun = [255, 178, 30];
    parts.push(ball(...S, 96, (u, v, p) => [...blend([255, 224, 92], [255, 138, 20], clamp((p[1] - S[1]) / 190 + .5)), GLOW], { hide: true, d: 1.2 }));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, f = (r) => [S[0] + r * cos(a), S[1] + r * sin(a), S[2]]; parts.push(line(f(118), f(i % 2 ? 146 : 166), 7, [...sun, GLOW], { m: TURN, d: 1.4 })); }
    const z = [[34, 84], [-34, 190], [8, 190], [-26, 300], [72, 160], [26, 160], [78, 84]], inside = (x, y) => { let c = false; for (let i = 0, j = z.length - 1; i < z.length; j = i++) if (z[i][1] > y !== z[j][1] > y && x < (z[j][0] - z[i][0]) * (y - z[i][1]) / (z[j][1] - z[i][1]) + z[i][0]) c = !c; return c; };
    for (const f of [1, -1]) parts.push(patch((u, v) => [mix(-40, 84, u) - 60, mix(84, 300, v), 50 + f * 9], (u, v, p) => inside(p[0] + 60, p[1]) ? [255, 200, 0, GLOW, BLINK] : null, { g: 26, d: 2.6 }));
    const drops = []; for (let i = 0; i < N * .085 / 7; i++) { const x = mix(-280, 290, rnd()), q = mix(-150, 170, rnd()) * sqrt(max(0, 1 - pow(x / 310, 2))), y = rnd() * 230, b = rnd(); for (let k = 0; k < 7; k++) drops.push([x, 96 + (y + k * 5) % 230, q, ...blend([34, 92, 255], [70, 190, 255], b), GLOW, RAIN]); }
    return build(N, [parts, free(drops)], { size: [720, 660], mv: [96, 230, 1.5, 0], spin: [S[0], S[0], S[1], .35], yaw: -.45, tilt: .14, speed: .3, thick: .6, dy: -8 });
  }

  /* ---------- F1 Maps: a race car in the colours of the site's own car ---------- */
  function car(N) {
    const M = 158, H = 80, P = (x, h, z) => [x * M, H - h * M, z * M], navy = [40, 58, 190], red = [242, 34, 56], yellow = [255, 206, 0], carbon = [46, 48, 60], tyre = [38, 38, 46], parts = [];
    // body: rounded sections along the car. Keys: x, half width, height of the centre, half height
    const hull = (list, p, c, o = {}) => { const a = list[0][0], b = list[list.length - 1][0], k = keys(list.map((r) => [(r[0] - a) / (b - a), ...r.slice(1)])), q = (v) => sign(v) * pow(abs(v), 2 / p); return patch((u, v) => { const [w, y, h, z = 0] = k(u), t = v * TAU; return P(mix(a, b, u), y + h * q(sin(t)), z + w * q(cos(t))); }, c, { out: (u) => { const [, y, , z = 0] = k(u); return P(mix(a, b, u), y, z); }, g: 16, ...o }); };
    const meters = (p) => [p[0] / M, (H - p[1]) / M, p[2] / M];
    parts.push(hull([[2.78, .07, .2, .04], [2.5, .12, .23, .07], [1.7, .18, .33, .13], [1.05, .26, .42, .2], [.45, .34, .46, .24], [-.5, .37, .47, .27], [-1.2, .27, .44, .24], [-1.9, .15, .39, .17], [-2.42, .07, .36, .09]], 3.2, (u, v, p) => {
      const [x, h, z] = meters(p); if (x > -.12 && x < .74 && abs(z) < .2 && h > .55) return null; // cockpit
      return x > 2.3 ? red : abs(h - (.3 + (2.6 - x) * .045)) < .026 && x > -.6 ? yellow : x < 2.3 && x > 2.22 ? [250, 250, 255] : navy;
    }, { d: 1.25 }));
    parts.push(hull([[-.2, .12, .82, .12], [-.6, .14, .76, .19], [-1.2, .1, .66, .2], [-1.8, .05, .56, .15], [-2.2, .03, .5, .1]], 2.6, (u, v, p) => meters(p)[0] > -.34 ? yellow : navy, { d: 1.3 }));
    parts.push(box(...P(-1.35, .78, 0), .9 * M, .3 * M, 3, (u, v) => v < .16 ? red : navy, { d: 1.1, at: (p) => [p[0], p[1] - (p[0] + 1.35 * M) * .16, p[2]] }));
    for (const f of [1, -1]) {
      parts.push(hull([[.5, .15, .43, .13, f * .5], [.15, .24, .42, .19, f * .54], [-.6, .25, .37, .18, f * .54], [-1.2, .15, .29, .12, f * .42], [-1.75, .06, .22, .06, f * .3]], 3.4, (u, v, p) => { const h = meters(p)[1]; return u < .03 ? carbon : abs(h - .36) < .028 ? red : navy; }, { d: 1.2 }));
      parts.push(box(...P(.5, .72, f * .46), .05 * M, .1 * M, .22 * M, navy), line(P(.5, .66, f * .3), P(.5, .7, f * .4), 3, carbon));
      // wheels: tyre, stripe, rim with spokes
      for (const [x, w] of [[1.75, .3], [-1.75, .38]]) {
        const z = f * .83, c = P(x, .36, z), R = .365 * M, half = w / 2 * M;
        parts.push(patch((u, v) => { const a = u * TAU, t = (v - .5) * PI, q = (s) => sign(s) * pow(abs(s), .34), r = R - .07 * M * (1 - q(cos(t))); return [c[0] + r * cos(a), c[1] + r * sin(a), c[2] + half * q(sin(t))]; }, (u, v) => (u * 14 % 1) < .08 && abs(v - .5) < .3 ? [92, 92, 106] : tyre, { out: () => c, m: TURN, g: 18 }));
        parts.push(ring(c[0], c[1], c[2] + f * half, 5, R - .05 * M, (u, v, p) => { const r = hypot(p[0] - c[0], p[1] - c[1]) / R; return r > .84 ? tyre : r > .72 ? yellow : r > .62 ? tyre : (u * 7 % 1) < .34 || r < .16 || r > .56 ? [196, 202, 216] : [30, 30, 38]; }, { m: TURN, face: f, d: 1.7 }));
        parts.push(ring(c[0], c[1], c[2] - f * half, 5, R - .05 * M, tyre, { m: TURN, face: -f, d: .7 }));
        const inner = f * (x > 0 ? .2 : .16); for (const [dx, h] of [[.34, .5], [-.34, .5], [.3, .26], [-.3, .26]]) parts.push(line(P(x + dx, h, inner), P(x, h * .6 + .16, z - f * w / 2), 3.4, [92, 96, 114], { d: 1.4 }));
      }
      parts.push(box(...P(2.58, .2, f * .97), .46 * M, .26 * M, 4, red, { d: 1.3 }), box(...P(-2.28, .76, f * .5), .5 * M, .58 * M, 4, (u, v) => v > .42 && v < .52 ? yellow : red, { d: 1.3 }));
    }
    const wing = (x, h, span, chord, c, lift = 0) => box(...P(x, h, 0), chord * M, 5, span * 2 * M, c, { d: 1.3, at: (p) => [p[0], p[1] + (p[0] - x * M) * .34 - pow(abs(p[2]) / (span * M), 2) * lift * M, p[2]] });
    parts.push(wing(2.74, .11, .96, .22, red, .03), wing(2.56, .17, .96, .18, [250, 250, 255], .05), wing(2.41, .24, .96, .16, red, .07));
    parts.push(wing(-2.26, .9, .5, .3, red), wing(-2.44, 1, .5, .18, yellow), wing(-2.34, .52, .46, .16, carbon), box(...P(-2.2, .7, 0), .1 * M, .42 * M, 5, carbon), box(...P(-2.5, .4, 0), 5, .12 * M, .12 * M, [255, 30, 50, GLOW, BLINK], { d: 2 }));
    const plan = keys([[0, .22], [.28, .5], [.4, .78], [.85, .76], [1, .5]]); parts.push(patch((u, v) => P(mix(1.2, -2.2, u), .07, (v * 2 - 1) * plan(u)[0]), carbon, { out: () => P(0, .3, 0), d: .5 }), patch((u, v) => P(mix(1.2, -2.2, u), .1, (v * 2 - 1) * plan(u)[0]), (u, v) => abs(v - .5) > .47 ? red : carbon, { out: () => P(0, -.3, 0), d: .9 }));
    parts.push(tube((t) => { const a = mix(-2.25, 2.25, t); return P(.02 + .62 * cos(a), .84 - .05 * cos(a), .3 * sin(a)); }, 5.4, carbon, { d: 1.5 }), line(P(.64, .79, 0), P(.82, .58, 0), 4.4, carbon, { d: 1.5 }));
    parts.push(ball(...P(.12, .72, 0), .145 * M, (u, v, p) => { const [x, h] = meters(p); return x > .17 && h > .69 && h < .78 ? [24, 24, 34] : abs(h - .83) < .016 ? red : yellow; }, { d: 1.8 }));
    const road = []; for (let i = 0; i < N * .05; i++) { const f = rnd() < .5 ? 1 : -1, curb = rnd() < .62, x = rnd(), k = floor(x * 20) % 2; road.push([(-3.3 + x * 6.6) * M, H + 2, f * (curb ? 1.32 + rnd() * .14 : 1.08 + rnd() * .02) * M, ...(curb ? (k ? [242, 34, 56] : [196, 200, 214]) : [110, 124, 255]), GLOW, RUN]); }
    return build(N, [parts, free(road)], { size: [1010, 470], mv: [-3.3 * M, 6.6 * M, .62, 0], spin: [-1.75 * M, 1.75 * M, H - .36 * M, -9], yaw: -1.05, tilt: .24, speed: .3, thick: .54, dy: 10 });
  }

  /* ---------- Monexarch: a star and its planets ---------- */
  function star(N) {
    seed = 21; const parts = [], loose = [], push = (x, y, z, c, m) => loose.push([x, y, z, ...c, GLOW, m]);
    parts.push(ball(0, 0, 0, 92, (u, v, p) => { const g = sin(p[0] * .07 + sin(p[1] * .09) * 2) * sin(p[1] * .08 + p[2] * .06) * .5 + .5; return [...blend([255, 138, 18], [255, 226, 112], g), GLOW, g > .7 ? BLINK : 0]; }, { hide: true, d: 2.2 }));
    for (let i = 0; i < N * .05; i++) { const a = rnd() * TAU, b = Math.acos(rnd() * 2 - 1), r = 98 + 120 * pow(rnd(), 2.6), k = (r - 98) / 120; push(r * sin(b) * cos(a), r * cos(b), r * sin(b) * sin(a), blend([255, 190, 60], [255, 92, 40], k), BLINK); }
    for (let i = 0; i < N * .03; i++) { const j = i % 4, a = j * PI / 2 + .5, long = j % 2 ? 176 : 250, r = 92 + long * pow(rnd(), 1.5), w = (1 - (r - 92) / long) * 7; push(r * cos(a) + (rnd() - .5) * w, r * sin(a) + (rnd() - .5) * w, (rnd() - .5) * w, [255, 186, 66], 0); }
    // light comes from the star, so the bright side of a planet is baked in
    const planet = (i, r, size, a, light, dark, mark) => {
      const c = [r * cos(a), 0, r * sin(a)], l = [-cos(a), 0, -sin(a)];
      parts.push(ball(...c, size, (u, v, p) => { const s = ((p[0] - c[0]) * l[0] + (p[2] - c[2]) * l[2]) / size, b = mark ? mark((p[1] - c[1]) / size) : 0; return [...blend(dark, blend(light, [255, 255, 255], b), clamp(s * .75 + .5)), GLOW]; }, { hide: true, m: ORBIT + i, d: 2.4 }));
      const line = []; for (let k = 0, n = N * .0085 * (.7 + r / 460); k < n; k++) { const t = k / n * TAU, f = ((t - a) / TAU % 1 + 1) % 1; line.push([r * cos(t), 0, r * sin(t), ...blend([126, 112, 255], light, pow(f, 5)), GLOW, ORBIT + i]); } loose.push(...line);
      return c;
    };
    planet(0, 186, 17, .4, [255, 150, 92], [120, 44, 40]); planet(1, 262, 26, 2.5, [96, 170, 255], [26, 42, 130], (y) => sin(y * 9) > .55 ? .4 : 0); planet(2, 350, 22, 4.4, [255, 92, 98], [110, 20, 50]);
    const s = planet(3, 462, 40, 5.75, [240, 190, 120], [110, 64, 60], (y) => sin(y * 14) > .2 ? .28 : 0);
    parts.push(patch((u, v) => { const r = mix(54, 84, v), a = u * TAU; return [s[0] + r * cos(a), r * sin(a) * .42, s[2] + r * sin(a) * .9]; }, (u, v) => abs(v - .56) < .07 ? null : blend([196, 140, 255], [255, 206, 150], v), { k: GLOW, m: ORBIT + 3, d: 2 }));
    for (let i = 0; i < N * .03; i++) { const a = rnd() * TAU, r = 404 + (rnd() + rnd() - 1) * 24; push(r * cos(a), (rnd() - .5) * 16, r * sin(a), blend([150, 130, 200], [214, 190, 255], rnd()), ORBIT + 2); }
    return build(N, [parts, free(loose)], { size: [1060, 600], yaw: 0, tilt: .44, speed: .12, thick: .4 });
  }
  return { reel, city, bat, cloud, car, star };
})();
if (typeof window === "undefined") self.onmessage = (e) => { const s = self.DotsFigures[e.data.name](e.data.N); self.postMessage({ name: e.data.name, s }, [s.p.buffer, s.c.buffer, s.n.buffer]); };
