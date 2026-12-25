/* ==========================================================
   OPEN WORLD: the plan of the city, in metres. No drawing here: roads, blocks, houses, the route,
   mission places, traffic loops and the road graph. The 3D scene (world.js), the driving and both maps read it.
   x grows to the east, z grows to the south. A made-up Tashkent: the places are real in spirit, not in position.
   ========================================================== */
(function () {
  "use strict";
  let seed = 41;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = (a) => a[Math.floor(rnd() * a.length)], span = (a, b) => a + rnd() * (b - a);

  /* ---------- roads: [centre, width] ---------- */
  const X0 = -520, X1 = 540, Z0 = -680, Z1 = 480, RING = 82, PARK = 57;
  const VR = [[-400, 16], [-230, 30], [0, 30], [170, 16], [400, 30]], HR = [[-560, 16], [-400, 30], [-200, 16], [0, 30], [200, 16], [360, 30]];
  const canal = (z) => 285 + 14 * Math.sin(z / 130), CW = 9;

  /* ---------- places ---------- */
  const HOTEL = { x: -112, z: -98, r: 66, yaw: Math.PI / 4 }, TOWER = { x: -150, z: -500, r: 50 };
  const CIN = { x0: 416, x1: 526, z0: -384, z1: -222 }, COURT = { x0: 304, x1: 386, z0: 232, z1: 330 }, GARDEN = { x0: 15, x1: 162, z0: 230, z1: 345 };
  const UNI = { x0: -392, x1: -245, z0: 208, z1: 345 }, OLD = { x0: -392, x1: -245, z0: 15, z1: 150 }, WX = { x0: -104, x1: -15, z0: -385, z1: -324 }, TRACK = { x0: -46, x1: 46, z0: -324, z1: -210 };
  const inside = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
  const reserved = (x, z) => Math.hypot(x, z) < 112 || Math.hypot(x - HOTEL.x, z - HOTEL.z) < HOTEL.r || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r || Math.abs(x - canal(z)) < CW + 7
    || [CIN, COURT, GARDEN, UNI, OLD, WX, TRACK].some((r) => inside(r, x, z))
    || x > 20 && x < 130 && z > 20 && z < 130 // open corner: the first camera stands here
    || x < -190 && x > -222 && z > 236 && z < 322; // open view of the university

  /* ---------- blocks between the roads ---------- */
  const cols = [[X0, -408], [-392, -245], [-215, -15], [15, 162], [178, "a"], ["b", 385], [415, X1]], rows = [[Z0, -568], [-552, -415], [-385, -208], [-192, -15], [15, 192], [208, 345], [375, Z1]];
  const blocks = [];
  for (const [a, b] of cols) for (const [z0, z1] of rows) {
    const p = [], corner = (cx, cz) => Math.hypot(cx, cz) < RING;
    if (b === "a") { p.push([a, z0]); for (let z = z0; z < z1; z += 12) p.push([canal(z) - CW, z]); p.push([canal(z1) - CW, z1], [a, z1]); }
    else if (a === "b") { p.push([b, z0], [b, z1]); for (let z = z1; z > z0; z -= 12) p.push([canal(z) + CW, z]); p.push([canal(z0) + CW, z0]); }
    else for (const [x, z] of [[a, z0], [b, z0], [b, z1], [a, z1]]) {
      if (!corner(x, z)) { p.push([x, z]); continue; }
      const k = Math.sqrt(RING * RING - 225), sx = Math.sign(x), sz = Math.sign(z), t0 = Math.atan2(sz * k, sx * 15), t1 = Math.atan2(sz * 15, sx * k), arc = []; // the ring road cuts this corner
      for (let i = 0; i <= 8; i++) { const t = t0 + (t1 - t0) * i / 8; arc.push([Math.cos(t) * RING, Math.sin(t) * RING]); }
      p.push(...(sx * sz < 0 ? arc.reverse() : arc));
    }
    const xa = a === "b" ? canal((z0 + z1) / 2) + CW : a, xb = b === "a" ? canal((z0 + z1) / 2) - CW : b;
    blocks.push({ x0: xa, x1: xb, z0, z1, poly: p });
  }

  /* ---------- houses: axis-aligned boxes. kind: 1 panels, 2 sun-screens, 3 glass, 4 old town ---------- */
  const houses = [];
  const free = (x, z, w, d) => { for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (reserved(x + (i / 4 - 0.5) * (w + 5), z + (j / 4 - 0.5) * (d + 5))) return false; return !houses.some((h) => Math.abs(h.x - x) < (h.w + w) / 2 + 2 && Math.abs(h.z - z) < (h.d + d) / 2 + 2); };
  const TINT = { 1: ["#cbbfae", "#c4b7a8", "#d6cab6", "#b9b3ad"], 2: ["#d9ccb8", "#cfc6bb", "#c2b7ac"], 3: ["#5a6b8c", "#4b5a7c", "#6a7898"], 4: ["#c9a889", "#d3b596", "#b9977c"] };
  function put(x, z, w, d, h, kind, front) {
    if (!free(x, z, w, d)) return null;
    const o = { x, z, w, d, h, kind, front, seed: rnd(), c: pick(TINT[kind]), mosaic: kind === 1 && h > 11 && rnd() < 0.75, shop: kind !== 4 && front && rnd() < 0.72 };
    houses.push(o); return o;
  }
  const zoneOf = (x, z) => x > 330 && z > -205 && z < 5 ? "neon" : x < -245 && z > -200 && z < 200 ? "old" : Math.abs(x) < 240 && z > -400 && z < 200 ? "centre" : "yard";
  for (const b of blocks) {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, zone = zoneOf(cx, cz), W = b.x1 - b.x0, D = b.z1 - b.z0;
    if (zone === "old") { // clay houses of a mahalla, small and dense
      for (let z = b.z0 + 12; z < b.z1 - 8; z += span(15, 19)) for (let x = b.x0 + 12; x < b.x1 - 8; x += span(15, 21)) put(x + span(-2, 2), z + span(-2, 2), span(10, 15), span(9, 13), rnd() < 0.7 ? span(3.6, 4.4) : span(6.6, 7.6), 4);
      continue;
    }
    const high = () => zone === "neon" ? [3, span(46, 118)] : zone === "centre" ? (rnd() < 0.5 ? [2, 3.3 * Math.round(span(4, 9))] : rnd() < 0.72 ? [1, 3 * Math.round(span(4, 6))] : [3, 3.6 * Math.round(span(7, 14))]) : rnd() < 0.62 ? [1, 3 * (rnd() < 0.5 ? 9 : 5)] : [2, 3.3 * Math.round(span(4, 7))];
    const dep = zone === "neon" ? 25 : 15, inset = zone === "neon" ? 6 + dep / 2 : 8.5 + dep / 2, gap = zone === "neon" ? [5, 9] : [7, 15];
    for (const side of [0, 1, 2, 3]) { // a front along each street
      const along = side < 2 ? W : D; let t = 9;
      while (t < along - 24) {
        const [k, h] = high(), len = Math.min(zone === "neon" ? span(24, 32) : span(26, 54), along - t - 9); if (len < 16) break;
        const c = t + len / 2; let ok;
        if (side === 0) ok = put(b.x0 + c, b.z0 + inset, len, dep, h, k, "n"); else if (side === 1) ok = put(b.x0 + c, b.z1 - inset, len, dep, h, k, "s");
        else if (side === 2) ok = put(b.x0 + inset, b.z0 + c, dep, len, h, k, "w"); else ok = put(b.x1 - inset, b.z0 + c, dep, len, h, k, "e");
        t += ok ? len + span(...gap) : 9;
      }
    }
    if (W > 90 && D > 90) for (let z = b.z0 + 48; z < b.z1 - 40; z += 33) for (let x = b.x0 + 55; x < b.x1 - 50; x += 58) put(x, z, span(34, 46), 12, 3 * pick([4, 5, 5, 9]), 1); // yards
  }

  /* ---------- trees, lamps ---------- */
  const trees = [], lamps = [], nearSite = (x, z) => [CIN, COURT, UNI, WX].some((r) => inside(r, x, z, 2)) || x > 14 && x < 162 && z > 326 && z < 382 || x > -30 && x < 16 && z > -400 && z < -320 || inside(TRACK, x, z, -4) || x > 14 && x < 110 && z > 14 && z < 110 || x > -262 && x < -190 && z > 236 && z < 322;
  const crossV = (z, m) => HR.some(([c, w]) => Math.abs(z - c) < w / 2 + m), crossH = (x, m) => VR.some(([c, w]) => Math.abs(x - c) < w / 2 + m) || Math.abs(x - 285) < 26;
  const tree = (x, z, s, kind = 0) => trees.push({ x, z, s, kind, r: rnd() * 6.28 });
  for (const [c, w] of VR) for (let z = Z0 + 6; z < Z1; z += 11.5) {
    if (crossV(z, 5) || Math.hypot(c, z) < RING + 6) continue;
    for (const s of [-1, 1]) { const x = c + s * (w / 2 + 3.4); if (!nearSite(x, z)) tree(x + span(-0.4, 0.4), z + span(-1, 1), span(0.85, 1.25)); }
    if (w > 20 && Math.round(z / 11.5) % 2 === 0 && !(c === 0 && z > -350 && z < -205) && !(c === 400 && (z > -190 && z < -10 || z > 236 && z < 326)) && !nearSite(c, z)) tree(c, z, span(0.5, 0.7), 1);
  }
  for (const [c, w] of HR) for (let x = X0 + 6; x < X1; x += 11.5) {
    if (crossH(x, 5) || Math.hypot(x, c) < RING + 6) continue;
    for (const s of [-1, 1]) { const z = c + s * (w / 2 + 3.4); if (!nearSite(x, z)) tree(x + span(-1, 1), z + span(-0.4, 0.4), span(0.85, 1.25)); }
    if (w > 20 && Math.round(x / 11.5) % 2 === 0 && !nearSite(x, c)) tree(x, c, span(0.5, 0.7), 1);
  }
  for (const [c, w] of VR) for (let z = Z0 + 12; z < Z1; z += 34) if (!crossV(z, 6) && Math.hypot(c, z) > RING + 8) for (const s of [-1, 1]) if (!(c === 0 && s < 0 && z < -226 && z > -386)) lamps.push({ x: c + s * (w / 2 + 1.1), z, a: s > 0 ? Math.PI : 0 });
  for (const [c, w] of HR) for (let x = X0 + 14; x < X1; x += 34) if (!crossH(x, 6) && Math.hypot(x, c) > RING + 8) for (const s of [-1, 1]) if (!(c === 360 && s > 0 && x > 60 && x < 140)) lamps.push({ x, z: c + s * (w / 2 + 1.1), a: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 6.283; if (a > 0.5 && a < 1.3) continue; lamps.push({ x: Math.cos(a) * (PARK + 1), z: Math.sin(a) * (PARK + 1), a: Math.PI - a }); }
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = span(24, PARK - 7); if (!(a > 0.35 && a < 1.25 && r > 20) && !(a > 3.5 && a < 4.35)) tree(Math.cos(a) * r, Math.sin(a) * r, span(0.75, 1.1)); }
  for (let z = Z0; z < Z1; z += 13) if (!crossV(z, 6) && !inside(COURT, 306, z, 6)) { tree(canal(z) - CW - 4, z, span(0.8, 1.2)); tree(canal(z) + CW + 4, z + 6, span(0.8, 1.2)); }
  for (const b of blocks) for (let i = 0; i < 26; i++) { const x = span(b.x0 + 14, b.x1 - 14), z = span(b.z0 + 14, b.z1 - 14); if (!reserved(x, z) && !houses.some((h) => Math.abs(h.x - x) < h.w / 2 + 3 && Math.abs(h.z - z) < h.d / 2 + 3)) tree(x, z, span(0.7, 1.3), rnd() < 0.25 ? 1 : 0); }

  /* ---------- a line through points with round corners → samples every metre ---------- */
  function line(pts, closed) {
    const raw = [], n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], r = p[2] || 0; if (!r || !closed && (i === 0 || i === n - 1)) { raw.push([p[0], p[1]]); return; }
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2), A = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], B = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k];
      for (let j = 0; j <= 12; j++) { const t = j / 12, u = 1 - t; raw.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
    });
    if (closed) raw.push(raw[0]);
    const out = []; let left = 0;
    for (let i = 0; i < raw.length - 1; i++) { const [ax, az] = raw[i], [bx, bz] = raw[i + 1], l = Math.hypot(bx - ax, bz - az); let t = left; while (t < l) { out.push([ax + (bx - ax) * t / l, az + (bz - az) * t / l]); t += 1; } left = t - l; }
    out.push(raw[raw.length - 1]);
    const L = out.length - 1, at = (s) => { s = closed ? ((s % L) + L) % L : Math.min(Math.max(s, 0), L); const i = Math.max(0, Math.min(Math.floor(s), L - 1)), f = s - i, a = out[i], b = out[i + 1] || a; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    return { pts: out, len: L, at, near(x, z, from = 0, to = L) { let m = 1e9, k = 0; for (let i = Math.floor(from); i <= to; i++) { const q = out[i], e = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (e < m) { m = e; k = i; } } return k; } };
  }

  /* ---------- the route of the story ---------- */
  const arc = []; for (let a = 0.82; a > -1.40; a -= 0.12) arc.push([Math.cos(a) * 70, Math.sin(a) * 70]);
  const route = line([...arc, [7, -96, 12], [6, -394, 13], [394, -394, 13], [394, -302, 9], [482, -302, 9], [482, -262, 9], [394, -262, 9], [394, 262, 9], [346, 262, 9], [346, 300, 9], [394, 300, 9], [394, 354, 13], [126, 354, 14], [112, 346, 14], [70, 346, 14], [56, 354, 14], [-224, 354, 13], [-224, -6, 13], [-338, -6]]);
  // screen: centre, yaw (0 looks to the south, +z), width; stop: a point of the route
  const M = [
    { id: "f1", stop: [6, -246], scr: [-25, 11.4, -284, 0.55, 27], pin: [6, -236] },
    { id: "weather", stop: [6, -341], scr: [-27, 11.2, -352, 1.12, 27], pin: [6, -350] },
    { id: "cinema", stop: [460, -302], scr: [518, 14.8, -302, -Math.PI / 2, 38], pin: [446, -302] },
    { id: "night", stop: [394, -118], scr: [400, 13.4, -62, Math.PI, 25], pin: [394, -112] },
    { id: "pong", stop: [346, 281], scr: [310, 15.6, 285, Math.PI / 2, 29], pin: [346, 281] },
    { id: "kana", stop: [92, 346], scr: [86, 10.8, 312, 0, 25], pin: [92, 346] },
  ];
  let from = 0;
  const PLACES = [...M, { id: "about", stop: [-224, 280], pin: [-224, 280] }, { id: "contact", stop: [-326, -6], pin: [-322, -6] }];
  for (const p of PLACES) { p.s = route.near(...p.stop, from); from = p.s; }

  /* ---------- traffic: closed loops, cars keep to the outer lane ---------- */
  const box = (x0, z0, x1, z1, cw) => { const p = [[x0, z0, 12], [x1, z0, 12], [x1, z1, 12], [x0, z1, 12]]; return line(cw ? p : p.reverse(), true); };
  const loops = [box(-219, -389, 159, 349, true), box(-241, -411, 411, 371, false), box(-396, -556, 389, 196, true), box(11, -189, 389, 349, true), box(-404, -204, 166, 371, false), box(174, -564, 411, 204, false), box(-219, 11, -11, 349, true)];

  /* ---------- road graph for the GPS while driving ---------- */
  const nodes = [], key = {}; VR.forEach(([x], i) => HR.forEach(([z], j) => { if (x || z) { key[i + "," + j] = nodes.length; nodes.push([x, z]); } }));
  const ring = [[0, 70], [70, 0], [0, -70], [-70, 0]].map((p) => nodes.push(p) - 1), edges = nodes.map(() => []);
  const join = (a, b) => { if (a == null || b == null) return; const l = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); edges[a].push([b, l]); edges[b].push([a, l]); };
  VR.forEach((v, i) => HR.forEach((h, j) => { if (i + 1 < VR.length) join(key[i + "," + j], key[i + 1 + "," + j]); if (j + 1 < HR.length) join(key[i + "," + j], key[i + "," + (j + 1)]); }));
  ring.forEach((a, i) => join(a, ring[(i + 1) % 4])); join(ring[0], key["2,4"]); join(ring[1], key["3,3"]); join(ring[2], key["2,2"]); join(ring[3], key["1,3"]);
  // the closest point of the network, then the shortest way
  function hook(x, z) {
    let best = null; edges.forEach((list, a) => list.forEach(([b]) => { if (b < a) return; const [ax, az] = nodes[a], [bx, bz] = nodes[b], l2 = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)), px = ax + (bx - ax) * t, pz = az + (bz - az) * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { d, a, b, p: [px, pz] }; }));
    return best;
  }
  function way(x, z, tx, tz) {
    const A = hook(x, z), B = hook(tx, tz); if (A.a === B.a && A.b === B.b) return [[x, z], A.p, B.p, [tx, tz]];
    const dist = nodes.map(() => 1e9), prev = {}, done = {}, d2 = (n, p) => Math.hypot(nodes[n][0] - p[0], nodes[n][1] - p[1]); dist[A.a] = d2(A.a, A.p); dist[A.b] = d2(A.b, A.p);
    for (;;) { let u = -1; dist.forEach((d, i) => { if (!done[i] && d < 1e9 && (u < 0 || d < dist[u])) u = i; }); if (u < 0) break; done[u] = 1; for (const [v, l] of edges[u]) if (dist[u] + l < dist[v]) { dist[v] = dist[u] + l; prev[v] = u; } }
    let end = dist[B.a] + d2(B.a, B.p) < dist[B.b] + d2(B.b, B.p) ? B.a : B.b; const mid = []; for (let n = end; n != null; n = prev[n]) mid.unshift(nodes[n]);
    return [[x, z], A.p, ...mid, B.p, [tx, tz]];
  }

  /* ---------- what a car cannot drive through ---------- */
  const solids = houses.map((h) => [h.x - h.w / 2, h.z - h.d / 2, h.x + h.w / 2, h.z + h.d / 2]);
  const grid = {}, G = 40, cell = (v) => Math.floor(v / G);
  const add = (r) => { for (let i = cell(r[0] - 3); i <= cell(r[2] + 3); i++) for (let j = cell(r[1] - 3); j <= cell(r[3] + 3); j++) (grid[i + "," + j] = grid[i + "," + j] || []).push(r); };
  // the canal is a wall except under the bridges
  for (let z = Z0; z < Z1; z += 6) if (!HR.some(([c, w]) => Math.abs(z + 3 - c) < w / 2 + 2)) solids.push([canal(z + 3) - CW, z, canal(z + 3) + CW, z + 6]);
  solids.push([508, -330, 530, -274], [304, 262, 314, 298], [-378, 214, -268, 340], [-384, 30, -254, 146], [70, 300, 106, 316], [-34, -364, -20, -340], [-37, -292, -16, -276], [22, -274, 35, -214]);
  solids.forEach(add);
  const rounds = [[0, 0, 13], [HOTEL.x, HOTEL.z, 40], [TOWER.x, TOWER.z, 26]];
  const block = (x, z, r) => { for (let i = cell(x - r - 3); i <= cell(x + r + 3); i++) for (let j = cell(z - r - 3); j <= cell(z + r + 3); j++) (small[i + "," + j] = small[i + "," + j] || []).push([x, z, r]); }, small = {}; // parked cars, posts
  function push(x, z, r) { // → corrected position and the normal of the wall that was hit
    let nx = 0, nz = 0, hit = false;
    const near = grid[cell(x) + "," + cell(z)] || [];
    for (const b of near) { const px = Math.min(Math.max(x, b[0]), b[2]), pz = Math.min(Math.max(z, b[1]), b[3]); let dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d >= r) continue; hit = true; if (d < 1e-4) { const e = [x - b[0], b[2] - x, z - b[1], b[3] - z], k = e.indexOf(Math.min(...e)); dx = k === 0 ? -1 : k === 1 ? 1 : 0; dz = k === 2 ? -1 : k === 3 ? 1 : 0; d = -Math.min(...e); } else { dx /= d; dz /= d; } x += dx * (r - d); z += dz * (r - d); nx += dx; nz += dz; }
    for (const [cx, cz, cr] of rounds.concat(small[cell(x) + "," + cell(z)] || [])) { const d = Math.hypot(x - cx, z - cz); if (d < cr + r) { hit = true; const ux = (x - cx) / (d || 1), uz = (z - cz) / (d || 1); x = cx + ux * (cr + r); z = cz + uz * (cr + r); nx += ux; nz += uz; } }
    const m = 8; if (x < X0 + m) { x = X0 + m; nx += 1; hit = true; } if (x > X1 - m) { x = X1 - m; nx -= 1; hit = true; } if (z < Z0 + m) { z = Z0 + m; nz += 1; hit = true; } if (z > Z1 - m) { z = Z1 - m; nz -= 1; hit = true; }
    const l = Math.hypot(nx, nz) || 1; return { x, z, hit, nx: nx / l, nz: nz / l };
  }

  window.CITY = { X0, X1, Z0, Z1, RING, PARK, VR, HR, CW, canal, blocks, houses, trees, lamps, route, line, missions: M, places: PLACES, loops, way, push, block, HOTEL, TOWER, CIN, COURT, GARDEN, UNI, OLD, WX, TRACK, rnd, span, pick, zoneOf };
})();
