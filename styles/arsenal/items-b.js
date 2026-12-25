/* ==========================================================
   ARSENAL, items B: an umbrella with a thunderstorm inside (SHA Weather), a film camera (CiniPhille), a folding fan (Kanatabi).
   buildItem(THREE, id) -> {
     group, update(t)   lies in the XY plane, faces +z, centred, longest side 2; update(0) is the pose in the nest
     outline            [[x, y] ...] counter-clockwise, 0.03 wider than the silhouette; counted on first use
     show               the angles (XYZ) from which the thing looks best
     storm(k)           umbrella: 0 dry, 1 thunderstorm
     act(k)             fan: 0 folded, 1 open. fan.auto = true lets update(t) fold and open it by itself
     depth              [back, front] in z
   }
   userData: finish (takes the pattern, UVs ready), inside (the same pattern seen through the cloth), counter (the little display), live (vertices move). Runs in node too.
   ========================================================== */
import { kit } from "./geo.js?v=1d454f09";

const TAU = Math.PI * 2, { sin, cos, min, max, abs, hypot, floor, ceil, round, sqrt, atan2, asin, acos, exp } = Math;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

/* ---------- flat shapes: arrays of [x, y], counter-clockwise ---------- */
const ring = (r, n, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + cos(a0 + i / n * TAU) * r, cy + sin(a0 + i / n * TAU) * r]);
const rect = (w, h, cx = 0, cy = 0) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
/* rounds the corners of a line; a point may bring its own radius: [x, y, r] */
function soft(pts, r, n = 4, closed = true) {
  const out = [], m = pts.length;
  pts.forEach((p, i) => {
    if (!closed && (i === 0 || i === m - 1)) return out.push([p[0], p[1]]);
    const a = pts[(i - 1 + m) % m], b = pts[(i + 1) % m], la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), ux = (a[0] - p[0]) / la, uy = (a[1] - p[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb;
    const half = acos(clamp(ux * vx + uy * vy, -1, 1)) / 2, R = p[2] ?? r, d = min(R / Math.tan(half), la * 0.49, lb * 0.49); if (R <= 0 || half > 1.54) return out.push([p[0], p[1]]);
    for (let k = 0; k <= n; k++) { const t = k / n, A = (1 - t) * (1 - t) * d, B = t * t * d; out.push([p[0] + ux * A + vx * B, p[1] + uy * A + vy * B]); }
  });
  return out;
}
const rrect = (w, h, r, n = 4, cx = 0, cy = 0) => soft(rect(w, h, cx, cy), r, n);
/* a plate around two discs, like a link of a chain */
function link(ax, ay, ra, bx, by, rb, n = 10) {
  const L = hypot(bx - ax, by - ay), a = atan2(by - ay, bx - ax), k = acos((ra - rb) / L), out = [];
  for (let i = 0; i <= n; i++) { const t = a + k + (TAU - 2 * k) * i / n; out.push([ax + cos(t) * ra, ay + sin(t) * ra]); }
  for (let i = 0; i <= n; i++) { const t = a - k + 2 * k * i / n; out.push([bx + cos(t) * rb, by + sin(t) * rb]); } return out;
}
const flute = (r, n, d, per = 3) => Array.from({ length: n * per }, (_, i) => { const a = i / (n * per) * TAU, q = r - d * (0.5 - 0.5 * cos(a * n)) ** 2; return [cos(a) * q, sin(a) * q]; });
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/* normals of a line, weighted by length: flat stays flat, bevels stay smooth, real corners are split */
function rim(pts, closed, crease = 0.72) {
  const m = pts.length, seg = [], out = [], k = closed ? m : m - 1; let s = 0;
  for (let i = 0; i < k; i++) { const a = pts[i], b = pts[(i + 1) % m], x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1e-9; seg.push([y / l, -x / l, l]); }
  for (let i = 0; i < m + (closed ? 1 : 0); i++) {
    const p = pts[i % m], a = i > 0 ? seg[i - 1] : closed ? seg[m - 1] : seg[0], b = i < k ? seg[i] : closed ? seg[0] : seg[k - 1]; if (i > 0) s += seg[i - 1][2];
    if (a[0] * b[0] + a[1] * b[1] > crease) { let x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2]; const l = hypot(x, y) || 1; out.push({ x: p[0], y: p[1], nx: x / l, ny: y / l, s }); }
    else { if (i > 0) out.push({ x: p[0], y: p[1], nx: a[0], ny: a[1], s, cut: true }); if (closed ? i < m : i < m - 1) out.push({ x: p[0], y: p[1], nx: b[0], ny: b[1], s }); }
  }
  return out;
}
/* a smooth line through points of any size */
function curve(pts, n, closed = false) {
  const m = pts.length, out = [], N = closed ? m : m - 1, at = (i) => pts[closed ? (i + m) % m : clamp(i, 0, m - 1)];
  for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) { const t = k / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  if (!closed) out.push(at(m - 1).slice()); return out;
}
/* a belt over rollers: d = 1 turns counter-clockwise, -1 clockwise */
function belt(c, step = 0.16) {
  const out = [], T = [];
  for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], X = b.x - a.x, Y = b.y - a.y, L = hypot(X, Y), s1 = a.r * a.d, s2 = b.r * b.d, u = atan2(Y, X) - asin((s2 - s1) / L), nx = -sin(u), ny = cos(u); T.push([[a.x - s1 * nx, a.y - s1 * ny], [b.x - s2 * nx, b.y - s2 * ny]]); }
  out.push(T[0][0]);
  for (let i = 1; i < c.length - 1; i++) {
    const o = c[i], p = T[i - 1][1], q = T[i][0], a0 = atan2(p[1] - o.y, p[0] - o.x); let da = atan2(q[1] - o.y, q[0] - o.x) - a0; while (da * o.d < -1e-6) da += TAU * o.d; const n = max(1, ceil(abs(da) / step)); const l = out[out.length - 1], g = max(1, ceil(hypot(p[0] - l[0], p[1] - l[1]) / 0.05));
    for (let k = 1; k <= g; k++) out.push([mix(l[0], p[0], k / g), mix(l[1], p[1], k / g)]); for (let k = 1; k <= n; k++) out.push([o.x + cos(a0 + da * k / n) * o.r, o.y + sin(a0 + da * k / n) * o.r]);
  }
  const l = out[out.length - 1], e = T[T.length - 1][1]; for (let k = 1; k <= 5; k++) out.push([mix(l[0], e[0], k / 5), mix(l[1], e[1], k / 5)]); return out;
}

/* ---------- matter: colour, metal, roughness, texture, lacquer, opacity ---------- */
const M = {
  steel: ["#c9ccd2", 1, 0.23], chrome: ["#e6e8ec", 1, 0.09], alu: ["#b4b7be", 1, 0.32, "brushed"], gun: ["#4a4c52", 1, 0.32], brass: ["#cda24a", 1, 0.25],
  black: ["#1a1b1e", 0.25, 0.42, "", 0.25], crinkle: ["#1e2023", 0.1, 0.52, "rubber"], hide: ["#2b1b14", 0, 0.5, "leather"], rubber: ["#141416", 0, 0.8, "rubber"], pit: ["#070708", 0, 0.9], film: ["#2e1710", 0, 0.2, "", 0.7], ivory: ["#e8e2d2", 0, 0.5],
  paint: ["#b9bcc2", 0.6, 0.35, "", 0.6], glass: ["#0c1018", 0, 0.04, "", 1, 0.16], lining: ["#1d2430", 0, 0.62, "fabric"], cloth: ["#2f5f9e", 0, 0.5, "fabric"], ebony: ["#38200f", 0, 0.34, "wood", 0.9],
  urushi: ["#0d0b0c", 0, 0.2, "", 1], bamboo: ["#4a2213", 0, 0.4, "wood", 0.6], washi: ["#e9e0cc", 0, 0.86, "paper"], silk: ["#a01c22", 0, 0.55, "fabric"], cream: ["#cfcabb", 0, 0.42, "", 0.3], lcd: ["#8b9a7c", 0, 0.4],
};

/* ---------- a piece that moves as a whole: surfaces sorted by matter ---------- */
class Part {
  constructor(item, node) { this.item = item; this.node = node; this.bins = new Map(); this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st = []; this.mat("steel"); }
  save() { this.st.push(this.m.slice()); return this; }
  back() { this.m = this.st.pop(); return this; }
  mul(b) { const a = this.m, r = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 3; i++) r.push(a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2] + (c === 3 ? a[9 + i] : 0)); this.m = r; return this; }
  move(x, y, z = 0) { return this.mul([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]); }
  rx(a) { const c = cos(a), s = sin(a); return this.mul([1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]); }
  ry(a) { const c = cos(a), s = sin(a); return this.mul([c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]); }
  rz(a) { const c = cos(a), s = sin(a); return this.mul([c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]); }
  /* local z looks along d, local y stays close to up */
  aim(o, d, up = [0, 1, 0]) { const l = hypot(...d), z = d.map((v) => v / l); let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const q = hypot(...x) || 1; x = x.map((v) => v / q); return this.mul([...x, z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0], ...z, ...o]); }
  /* flag: "finish" | "counter" */
  mat(name, flag = "") { const k = name + "|" + flag; let b = this.bins.get(k); if (!b) this.bins.set(k, (b = { name, flag, P: [], N: [], U: [], I: [] })); this.b = b; return this; }
  v(x, y, z, a, b, c, u = 0, w = 0) {
    const m = this.m, o = this.b; o.P.push(m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]);
    o.N.push(m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c); o.U.push(u, w); return o.P.length / 3 - 1;
  }
  tri(a, b, c) { const P = this.b.P, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]; if (abs(uy * vz - uz * vy) + abs(uz * vx - ux * vz) + abs(ux * vy - uy * vx) > 1e-9) this.b.I.push(a, b, c); }
  /* rows of vertices become a surface; its front is where the normals look. cut[j]: no faces after column j */
  sheet(rows, wrap = false, cut = null) {
    const { P, N, I } = this.b, i0 = I.length, w = rows[0].length; let sum = 0;
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - (wrap ? 0 : 1); i++) { if (cut && cut[i]) continue; const n = (i + 1) % w; if ((i + j) & 1) { this.tri(rows[j][i], rows[j][n], rows[j + 1][n]); this.tri(rows[j][i], rows[j + 1][n], rows[j + 1][i]); } else { this.tri(rows[j][i], rows[j][n], rows[j + 1][i]); this.tri(rows[j][n], rows[j + 1][n], rows[j + 1][i]); } }
    for (let q = i0; q < I.length; q += 3) { const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; sum += (uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2]; }
    if (sum < 0) for (let q = i0; q < I.length; q += 3) { const b = I[q + 1]; I[q + 1] = I[q + 2]; I[q + 2] = b; } return this;
  }
  /* a surface given by a function f(i, j) -> [x, y, z] on a grid; normals are taken from the neighbours */
  skin(f, n, m, uv, side = 1) { const e = 0.02, rows = []; for (let j = 0; j <= m; j++) { const row = []; for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, p = f(u, v), a = f(max(u - e, 0), v), b = f(min(u + e, 1), v), c = f(u, max(v - e, 0)), d = f(u, min(v + e, 1)), x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = d[0] - c[0], Y = d[1] - c[1], Z = d[2] - c[2]; let N = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; const l = (hypot(...N) || 1) * side; N = N.map((q) => q / l); row.push(this.v(...p, ...N, ...(uv ? uv(u, v) : []))); } rows.push(row); } return this.sheet(rows); }
  /* a turned part around local z: profile [[radius, z] ...] from the bottom centre outwards and up */
  lathe(prof, seg = 28, o = {}) {
    const long = []; prof.forEach((p, i) => { long.push(p); const q = prof[i + 1]; if (q && !o.coarse) { const n = floor(hypot(q[0] - p[0], q[1] - p[1]) / 0.08); for (let k = 1; k <= n; k++) long.push([mix(p[0], q[0], k / (n + 1)), mix(p[1], q[1], k / (n + 1))]); } });
    const p = rim(long, false, o.crease ?? 0.72), a0 = o.a0 || 0, a1 = o.a1 ?? TAU, w = o.wave, rows = p.map((q) => { const row = []; for (let i = 0; i <= seg; i++) { const a = mix(a0, a1, i / seg), c = cos(a), s = sin(a), r = w ? q.x * w(a, q.x, q.y) : q.x; row.push(this.v(c * r, s * r, q.y, c * q.nx, s * q.nx, q.ny)); } return row; });
    for (let j = 0, a = 0; j < p.length; j++) if (p[j].cut || j === p.length - 1) { this.sheet(rows.slice(a, j + 1)); a = j + 1; } return this;
  }
  /* a plate with rounded edges between z0 and z1. o.edge: other matter on the front bevel, o.holes, o.flat: sharp at the back, o.open / o.hollow: no back / no front face */
  plate(pts, z0, z1, o = {}) {
    const b = o.bevel ?? 0.006, q = o.seg ?? 2, loops = [pts, ...(o.holes || [])].map((l, i) => (area(l) > 0) === (i === 0) ? l : l.slice().reverse()), main = this.b, st = [], caps = [[], []];
    if (o.flat) st.push([0, z0, 1, 0]); else for (let j = q; j >= 0; j--) { const f = j / q * TAU / 4; st.push([b * (1 - cos(f)), z0 + b - b * sin(f), cos(f), -sin(f)]); }
    const n0 = floor((z1 - z0) / 0.08); for (let k = 1; k <= n0; k++) st.push([0, mix(z0 + b, z1 - b, k / (n0 + 1)), 1, 0]); const edge = st.length; for (let j = 0; j <= q; j++) { const f = j / q * TAU / 4; st.push([b * (1 - cos(f)), z1 - b + b * sin(f), cos(f), sin(f)]); }
    for (const l of loops) {
      const n = l.length, R = l.map((p, i) => { const a = l[(i - 1 + n) % n], c = l[(i + 1) % n], x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = c[0] - p[0], y2 = c[1] - p[1], l1 = hypot(x1, y1) || 1, l2 = hypot(x2, y2) || 1, mx = y1 / l1 + y2 / l2, my = -x1 / l1 - x2 / l2, ml = hypot(mx, my) || 1, s = 1 / max(0.45, (mx * y1 - my * x1) / l1 / ml), X = y1 + y2, Y = -x1 - x2, L = hypot(X, Y) || 1; return { x: p[0], y: p[1], ox: mx / ml * s, oy: my / ml * s, nx: X / L, ny: Y / L }; });
      const row = (e) => R.map((r) => this.v(r.x - r.ox * e[0], r.y - r.oy * e[0], e[1], r.nx * e[2], r.ny * e[2], e[3]));
      if (o.edge) { this.sheet(st.slice(0, edge + 1).map(row), true); this.mat(o.edge); this.sheet(st.slice(edge).map(row), true); this.b = main; } else this.sheet(st.map(row), true);
      for (const [f, e] of [[0, st[0]], [1, st[st.length - 1]]]) caps[f].push(R.map((r) => [r.x - r.ox * e[0], r.y - r.oy * e[0]]));
    }
    for (const f of [1, 0]) { if (f ? o.hollow : o.open) continue; const [P, F] = this.item.G.cap(caps[f][0], caps[f].slice(1), (f ? o.max : o.maxBack ?? o.max) ?? 0.085), id = P.map((p) => this.v(p[0], p[1], f ? z1 : z0, 0, 0, f ? 1 : -1)); for (let i = 0; i < F.length; i += 3) f ? this.b.I.push(id[F[i]], id[F[i + 1]], id[F[i + 2]]) : this.b.I.push(id[F[i]], id[F[i + 2]], id[F[i + 1]]); }
    return this;
  }
  /* a block with round edges, centre in zero */
  box(w, h, d, b = 0.006, o = {}) { return this.plate(rrect(w, h, o.r ?? b * 1.6, o.n ?? 2), -d / 2, d / 2, { bevel: b, seg: b < 0.0045 ? 1 : 2, ...o }); }
  /* a section pulled along a path. o.cap: "round" | "flat", o.scale(t), o.up: where the section's y looks at the start */
  sweep(path, sec, o = {}) {
    const E = rim(sec, true, 0.6), n = path.length, st = []; let up = o.up || [0, 0, 1]; const R = max(...sec.map((p) => hypot(p[0], p[1])));
    for (let i = 0; i < n; i++) {
      const a = path[o.closed ? (i - 1 + n) % n : max(i - 1, 0)], b = path[o.closed ? (i + 1) % n : min(i + 1, n - 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, t = d.map((v) => v / l), k = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; let y = up.map((v, j) => v - t[j] * k); const yl = hypot(...y) || 1; y = y.map((v) => v / yl); up = y; let x = [y[1] * t[2] - y[2] * t[1], y[2] * t[0] - y[0] * t[2], y[0] * t[1] - y[1] * t[0]];
      if (o.twist) { const w = o.twist(i / (n - 1)), c = cos(w), s = sin(w), X = x.map((v, j) => v * c + y[j] * s); y = y.map((v, j) => v * c - x[j] * s); x = X; } st.push({ p: path[i], t, x, y, s: o.scale ? o.scale(i / (n - 1)) : 1, w: 0 });
    }
    if (o.closed) st.push(st[0]);
    if (o.cap === "round") { const end = (e, g) => [1, 2, 3].map((j) => { const f = j / 3 * TAU / 4, q = R * e.s * sin(f) * g * (o.dome ?? 1); return { ...e, p: e.p.map((v, i) => v + e.t[i] * q), s: max(e.s * cos(f), 1e-4), w: sin(f) * g }; }), A = st[0], B = st[st.length - 1]; st.unshift(...end(A, -1).reverse()); st.push(...end(B, 1)); }
    this.sheet(st.map((e) => { const c = sqrt(1 - e.w * e.w); return E.map((q) => { const a = q.x * e.s, b = q.y * e.s; return this.v(e.p[0] + e.x[0] * a + e.y[0] * b, e.p[1] + e.x[1] * a + e.y[1] * b, e.p[2] + e.x[2] * a + e.y[2] * b, (e.x[0] * q.nx + e.y[0] * q.ny) * c + e.t[0] * e.w, (e.x[1] * q.nx + e.y[1] * q.ny) * c + e.t[1] * e.w, (e.x[2] * q.nx + e.y[2] * q.ny) * c + e.t[2] * e.w); }); }), false, E.map((q) => q.cut));
    if (o.cap === "flat") for (const [e, g] of [[st[0], -1], [st[st.length - 1], 1]]) { const N = e.t.map((v) => v * g), c = this.v(...e.p, ...N), r = sec.map((q) => this.v(e.p[0] + (e.x[0] * q[0] + e.y[0] * q[1]) * e.s, e.p[1] + (e.x[1] * q[0] + e.y[1] * q[1]) * e.s, e.p[2] + (e.x[2] * q[0] + e.y[2] * q[1]) * e.s, ...N)); this.sheet([r.map(() => c), r], true); }
    return this;
  }
  tube(path, r, n = 8, o = {}) { return this.sweep(path, ring(r, n), { cap: "round", ...o }); }
  /* fasteners stand on local z = 0 and keep the current matter for what follows */
  at(x, y, z, a, f) { const b = this.b; this.save().move(x, y, z).rz(a); f(); this.back(); this.b = b; return this; }
  screw(x, y, z, r = 0.012, a = 0) { return this.at(x, y, z, a, () => { this.mat("pit").lathe([[r * 1.3, 0], [r * 1.22, r * 0.12], [r * 0.95, r * 0.14]], 11, { crease: 0.3 }).lathe([[r * 0.95, r * 0.3], [0, r * 0.3]], 7).mat("steel"); for (const s of [0, 1]) { this.save().rz(s * Math.PI); const g = 0.17, h = []; for (let i = 0; i <= 6; i++) { const f = mix(g, Math.PI - g, i / 6); h.push([cos(f) * r, sin(f) * r]); } this.plate(h, 0, r * 0.62, { bevel: r * 0.16, seg: 1, flat: true, open: true }); this.back(); } }); }
  bolt(x, y, z, r = 0.012, a = 0) { return this.at(x, y, z, a, () => { this.mat("gun").plate(ring(r, 13), 0, r * 0.85, { bevel: r * 0.2, seg: 1, flat: true, open: true, holes: [ring(r * 0.52, 6)] }).mat("pit").lathe([[r * 0.62, r * 0.3], [0, r * 0.3]], 6); }); }
  /* the little display: frame w x h outside, screen 3 : 1 */
  counter(w, frame = "steel", m = 0.026) { const h = w / 3, b = this.b; this.mat(frame).plate(rrect(w + m, h + m, m * 0.46, 3), -0.004, 0.011, { bevel: m * 0.16, holes: [rrect(w, h, 0.004, 2)] }); this.mat("lcd", "counter"); const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => this.v(x * w / 2, y * h / 2, 0.003, 0, 0, 1, x * 0.5 + 0.5, y * 0.5 + 0.5)); this.b.I.push(q[0], q[1], q[2], q[0], q[2], q[3]); this.b = b; return this; }
}

/* ---------- a whole thing ---------- */
class Item {
  constructor(T, id) { this.T = T; this.G = kit(T); this.group = new T.Group(); this.group.name = id; this.parts = []; this.mats = new Map(); this.main = this.part(); }
  /* a moving piece gets its own group with the origin on its axis */
  part(x, y, z) { let n = this.group; if (x !== undefined) { n = new this.T.Group(); n.position.set(x, y, z); this.group.add(n); } const p = new Part(this, n); this.parts.push(p); return p; }
  stuff(name) { let m = this.mats.get(name); if (!m) { const [color, metalness, roughness, tex, coat, alpha] = M[name]; m = new this.T.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: coat || 0 }); m.name = name; if (tex) m.userData.tex = tex; if (alpha) { m.transparent = true; m.opacity = alpha; m.depthWrite = false; } this.mats.set(name, m); } return m; }
  /* size 2, centre in zero; o.mirror turns left into right, o.planar: finish UVs straight from x and y */
  seal(o = {}) { // o.extra: points of what is added later
    const T = this.T, k = o.mirror ? -1 : 1, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], R = (v) => round(v * 1e4) / 1e4; for (const p of this.parts) { const q = p.node.position, c = [q.x, q.y, q.z]; for (const { P } of p.bins.values()) for (let i = 0; i < P.length; i++) { const a = i % 3, v = P[i] + c[a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } } for (const e of o.extra || []) e.forEach((v, a) => { lo[a] = min(lo[a], v); hi[a] = max(hi[a], v); });
    const s = 2 / max(hi[0] - lo[0], hi[1] - lo[1]), mid = lo.map((v, i) => (v + hi[i]) / 2); this.k = s; this.to = (x, y, z) => [(x - mid[0]) * s * k, (y - mid[1]) * s, (z - mid[2]) * s]; this.depth = [-(hi[2] - lo[2]) / 2 * s, (hi[2] - lo[2]) / 2 * s];
    for (const p of this.parts) {
      const n = p.node, own = n !== this.group; if (own) n.position.set(...this.to(n.position.x, n.position.y, n.position.z)); const at = own ? n.position : { x: -mid[0] * s * k, y: -mid[1] * s, z: -mid[2] * s };
      for (const { name, flag, P, N, U, I } of p.bins.values()) {
        if (!I.length) continue; const g = new T.BufferGeometry(), a = new Float32Array(P.length), b = new Float32Array(N), u = new Float32Array(U), add = own ? { x: 0, y: 0, z: 0 } : at; for (let i = 0; i < P.length; i += 3) { a[i] = R(P[i] * s * k + add.x); a[i + 1] = R(P[i + 1] * s + add.y); a[i + 2] = R(P[i + 2] * s + add.z); const l = hypot(b[i], b[i + 1], b[i + 2]) || 1; b[i] = b[i] / l * k; b[i + 1] /= l; b[i + 2] /= l; }
        if (flag === "finish" && o.planar) for (let i = 0, j = 0; i < P.length; i += 3, j += 2) { u[j] = (a[i] + (own ? at.x : 0)) * 0.5 + 0.5; u[j + 1] = (a[i + 1] + (own ? at.y : 0)) * 0.5 + 0.5; } if (flag === "counter" && k < 0) for (let j = 0; j < u.length; j += 2) u[j] = 1 - u[j];
        const x = P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I); if (k < 0) for (let i = 0; i < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; }
        g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("normal", new T.BufferAttribute(b, 3)); g.setAttribute("uv", new T.BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(x, 1)); const m = new T.Mesh(g, this.stuff(name)); m.name = name; if (flag) m.userData[flag] = true; m.castShadow = m.receiveShadow = true; n.add(m);
      }
      p.bins = null;
    } return this;
  }
  api(more) {
    const g = this.group; let line = null; g.updateMatrixWorld(true); const sets = () => { const out = [], v = new this.T.Vector3(); more.update(0); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); g.traverse((o) => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const p = o.geometry.attributes.position, x = new Float32Array(p.count), y = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); x[i] = v.x; y[i] = v.y; } out.push({ x, y, I: o.geometry.index.array }); }); return out; };
    const api = { group: g, depth: this.depth, get outline() { return line || (line = outlineOf(sets())); }, ...more }; Object.defineProperty(api, "outline", { get() { return line || (line = outlineOf(sets())); }, enumerable: true }); return api;
  }
}

/* ---------- the nest: silhouette, wider by gap, narrow cracks closed, one smooth loop ---------- */
function outlineOf(sets, gap = 0.03, close = 0.07) {
  const c = 0.0055, pad = gap + close + 0.05; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const { x, y } of sets) for (let i = 0; i < x.length; i++) { x0 = min(x0, x[i]); x1 = max(x1, x[i]); y0 = min(y0, y[i]); y1 = max(y1, y[i]); } x0 -= pad; y0 -= pad;
  const W = ceil((x1 + pad - x0) / c), H = ceil((y1 + pad - y0) / c), S = new Uint8Array(W * H);
  for (const { x, y, I } of sets) for (let q = 0; q < I.length; q += 3) {
    const ax = (x[I[q]] - x0) / c, ay = (y[I[q]] - y0) / c, bx = (x[I[q + 1]] - x0) / c, by = (y[I[q + 1]] - y0) / c, dx = (x[I[q + 2]] - x0) / c, dy = (y[I[q + 2]] - y0) / c; S[floor(ay) * W + floor(ax)] = S[floor(by) * W + floor(bx)] = S[floor(dy) * W + floor(dx)] = 1;
    const a = ceil(min(ay, by, dy) - 0.5), b = floor(max(ay, by, dy) - 0.5); for (let r = a; r <= b; r++) { const Y = r + 0.5; let l = 1e9, h = -1e9; const cut = (px, py, qx, qy) => { if ((py <= Y) !== (qy <= Y)) { const X = px + (Y - py) / (qy - py) * (qx - px); if (X < l) l = X; if (X > h) h = X; } }; cut(ax, ay, bx, by); cut(bx, by, dx, dy); cut(dx, dy, ax, ay); for (let i = max(0, ceil(l - 0.5)), e = floor(h - 0.5); i <= e; i++) S[r * W + i] = 1; }
  }
  /* exact distance to the marked cells */
  const far = (f) => { const n = max(W, H), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n), line = (o, st, m) => { for (let i = 0; i < m; i++) g[i] = f[o + i * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < m; q++) { let s; do { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; f[o + q * st] = (q - v[k]) ** 2 + g[v[k]]; } }; for (let i = 0; i < W; i++) line(i, W, H); for (let j = 0; j < H; j++) line(j * W, 1, W); return f; };
  const d = far(Float32Array.from(S, (v) => (v ? 0 : 1e6))), R = (gap + close) / c, e = far(Float32Array.from(d, (v) => (sqrt(v) > R ? 0 : 1e6))), k0 = close / c, f = (i) => sqrt(e[i]) - k0;
  /* walk along the edge of the widest patch */
  const next = new Map(), at = new Map(), pt = (a, b) => { const A = f(a), B = f(b), t = A / (A - B), ax = a % W, ay = floor(a / W), bx = b % W, by = floor(b / W); return [x0 + (mix(ax, bx, t) + 0.5) * c, y0 + (mix(ay, by, t) + 0.5) * c]; }, N = W * H, key = (a, b) => min(a, b) * 2 + (abs(a - b) === 1 ? 0 : 1);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, q = [a, a + 1, a + 1 + W, a + W], s = q.map((i) => f(i) > 0); if (s[0] === s[1] && s[1] === s[2] && s[2] === s[3]) continue; const out = [], inn = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (s[i] !== s[j]) { const k = key(q[i], q[j]); if (!at.has(k)) at.set(k, pt(q[i], q[j])); (s[i] ? out : inn).push(k); } } inn.forEach((k, i) => next.set(k, out[i])); }
  let best = null, big = 0; const seen = new Set(); for (const k of next.keys()) { if (seen.has(k)) continue; const l = []; let p = k; while (p !== undefined && !seen.has(p)) { seen.add(p); l.push(at.get(p)); p = next.get(p); } const s = abs(area(l)); if (s > big) { big = s; best = l; } }
  /* even steps, light smoothing, then only the points that matter */
  let len = 0; const L = [0]; for (let i = 0; i < best.length; i++) { const a = best[i], b = best[(i + 1) % best.length]; len += hypot(b[0] - a[0], b[1] - a[1]); L.push(len); } const n = round(len / 0.012); let P = [], j = 0; for (let i = 0; i < n; i++) { const s = i / n * len; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1), a = best[j], b = best[(j + 1) % best.length]; P.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  for (let r = 0; r < 5; r++) P = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
  const keep = new Uint8Array(n), stack = [[0, n >> 1], [n >> 1, n]]; keep[0] = keep[n >> 1] = 1; while (stack.length) { const [a, b] = stack.pop(), A = P[a], B = P[b % n], x = B[0] - A[0], y = B[1] - A[1], l = hypot(x, y) || 1; let w = 0, m = -1; for (let i = a + 1; i < b; i++) { const v = abs((P[i][0] - A[0]) * y - (P[i][1] - A[1]) * x) / l; if (v > w) { w = v; m = i; } } if (w > 0.0011) { keep[m] = 1; stack.push([a, m], [m, b]); } }
  P = P.filter((_, i) => keep[i]); return area(P) > 0 ? P : P.reverse();
}

/* ================= SHA Weather: an umbrella, 1.6 units wide before scaling, axis y, crown in zero =================
   storm: a cloud (ray marched), rain and lightning live between the ribs, see STORM below */
const UM = { A: 1.05, RO: 0.8 / sin(1.05), RUN: -0.335, JOIN: 0.52, SHAFT: 0.0165 };
const STEP = TAU / 8;
/* the cover between two ribs: x across -1..1, s down 0..1. Cloth is pulled straight between the ribs, sags a little, puckers along the seams, the edge is cut in an arc */
function cover(p, x, s, inset = 0) { const a = UM.A * s * (1 - 0.085 * (1 - x * x) * smooth(0, 1, s)), r = UM.RO * sin(a), y = UM.RO * (cos(a) - 1), th = (p + x * 0.5) * STEP, f = mix(1, cos(STEP / 2) / cos(x * STEP / 2), smooth(0.02, 0.55, s)) - 0.016 * (1 - x * x) * sin(s * 2.7), q = abs(x), e = inset + 0.0022 * (1 - cos(s * 46 + p * 2)) * smooth(0.5, 0.83, q) * (1 - smooth(0.83, 1, q)) * smooth(0.1, 0.4, s); const R = r * f - e * sin(a) - inset * 0.3; return [cos(th) * R, y - e * cos(a), sin(th) * R]; }
const ribAt = (k, s, d = 0) => { const a = UM.A * s, th = (k + 0.5) * STEP, r = (UM.RO - d) * sin(a); return [cos(th) * r, (UM.RO - d) * cos(a) - UM.RO, sin(th) * r]; };

function umbrella(T) {
  const it = new Item(T, "weather"), g = it.main, up = (y) => g.save().aim([0, y, 0], [0, 1, 0], [0, 0, 1]);
  /* cover: painted outside, dark inside, seams over the ribs, a corded edge */
  const uv = (p, x, r) => { const a = (p + x * 0.5 - 0.5) * STEP; return [0.5 + 0.5 * r * cos(a), 0.5 + 0.5 * r * sin(a)]; };
  for (let p = 0; p < 8; p++) {
    g.mat("cloth", "finish").skin((u, v) => cover(p, u * 2 - 1, mix(0.03, 1, v)), 12, 32, (u, v) => uv(p, u * 2 - 1, mix(0.03, 1, v)));
    g.mat("lining", "inside").skin((u, v) => cover(p, u * 2 - 1, mix(0.03, 1, v), 0.005), 12, 18, (u, v) => uv(p, u * 2 - 1, mix(0.03, 1, v)), -1);
    const hem = []; for (let i = 0; i <= 14; i++) hem.push(cover(p, i / 7 - 1, 1, 0.0025)); g.mat("lining").sweep(hem, ring(0.0052, 6), { up: [0, 1, 0] });
    /* thread along the edge, a narrow gap apart */
    g.mat("ivory"); for (let i = 0; i < 26; i++) { const x = (i + 0.5) / 13 - 1, a = cover(p, x - 0.021, 0.968, -0.0012), b = cover(p, x + 0.021, 0.968, -0.0012), n = [a[0], a[1] + UM.RO, a[2]]; stitch(g, a, b, n, 0.0021); }
  }
  for (let k = 0; k < 8; k++) {
    const seam = [], q = []; for (let i = 0; i <= 16; i++) { seam.push(ribAt(k, mix(0.07, 0.995, i / 16), -0.0005)); q.push(mix(0.07, 0.995, i / 16)); }
    g.mat("cloth", "finish"); const n0 = g.b.P.length / 3; g.sweep(seam, [[-0.0085, -0.002], [0.0085, -0.002], [0.007, 0.0016], [0.0022, 0.0028], [-0.0022, 0.0028], [-0.007, 0.0016]], { up: [0, 1, 0] }); const per = (g.b.P.length / 3 - n0) / 17; for (let i = 0; i < 17; i++) for (let j = 0; j < per; j++) { const c = uv(k + 1, -1 + (j / per - 0.5) * 0.02, q[i]), m = (n0 + i * per + j) * 2; g.b.U[m] = c[0]; g.b.U[m + 1] = c[1]; }
    /* a rib: a steel channel open to the inside, a ball on the tip */
    const w = 0.0062, path = []; for (let i = 0; i <= 18; i++) path.push(ribAt(k, mix(0.05, 1.035, i / 18), 0.0135)); g.mat("steel").sweep(path, [[-w, -w], [w, -w], [w, w], [w * 0.55, w], [w * 0.55, -w * 0.3], [-w * 0.55, -w * 0.3], [-w * 0.55, w], [-w, w]], { up: [0, -1, 0], cap: "flat" });
    const e = ribAt(k, 1.03, 0.0125), f = ribAt(k, 1.06, 0.0125), d = [f[0] - e[0], f[1] - e[1], f[2] - e[2]]; g.save().aim(e, d).lathe([[0.0085, -0.03], [0.0105, -0.026], [0.0105, 0], [0.0075, 0.004], [0.0075, 0.007], [0.0125, 0.014], [0.0135, 0.021], [0.0115, 0.029], [0.006, 0.034], [0, 0.0355]], 14).back();
    /* a stretcher from the runner to the rib, rivets on both ends */
    const th = (k + 0.5) * STEP, c = cos(th), s = sin(th), A = [c * 0.044, UM.RUN, s * 0.044], B = ribAt(k, UM.JOIN, 0.026), h = 0.0066, bar = []; for (let i = 0; i <= 6; i++) { const t = i / 6; bar.push([mix(A[0], B[0], t), mix(A[1], B[1], t) + 0.008 * sin(t * Math.PI), mix(A[2], B[2], t)]); }
    g.mat("gun").sweep(bar, [[-h, -h * 0.8], [h, -h * 0.8], [h, h * 0.8], [h * 0.5, h * 0.8], [h * 0.5, -h * 0.2], [-h * 0.5, -h * 0.2], [-h * 0.5, h * 0.8], [-h, h * 0.8]], { up: [0, 1, 0], cap: "flat" });
    for (const [q0, r, l] of [[A, 0.006, 0.0125], [B, 0.0062, 0.0125]]) g.save().aim(q0, [-s, 0, c]).mat("steel").lathe([[0, -l - 0.003], [r * 0.8, -l - 0.0022], [r, -l], [r, l], [r * 0.8, l + 0.0022], [0, l + 0.003]], 10).back();
    const t = ribAt(k, UM.JOIN + 0.018, 0.0225), t2 = ribAt(k, UM.JOIN - 0.018, 0.0225); for (const side of [-1, 1]) { const o = side * 0.0088; g.mat("steel").sweep([[t[0] - s * o, t[1], t[2] + c * o], [t2[0] - s * o, t2[1], t2[2] + c * o]], [[-0.0016, -0.012], [0.0016, -0.012], [0.0016, 0.009], [-0.0016, 0.009]], { up: [0, 1, 0], cap: "flat" }); }
  }
  /* crown: rosette, washers, the point */
  const petal = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * TAU, r = 0.074 + 0.012 * abs(cos(a * 4)); return [cos(a) * r, sin(a) * r]; }); up(0.0005).mat("lining").plate(petal, -0.002, 0.0075, { bevel: 0.0035, open: true }); g.mat("steel").lathe([[0.046, 0.006], [0.046, 0.011], [0.042, 0.0145], [0.029, 0.0165], [0.027, 0.02], [0.027, 0.044], [0.0235, 0.049], [0.0175, 0.051], [0.0165, 0.056], [0.0125, 0.118], [0.0145, 0.121], [0.0145, 0.129]], 28).mat("black").lathe([[0.0145, 0.129], [0.0145, 0.149], [0.0115, 0.1565], [0, 0.158]], 22); g.back();
  up(0).mat("black").plate(flute(0.036, 8, 0.012, 6), -0.052, -0.022, { bevel: 0.003 }).mat("steel").lathe([[0.0225, -0.068], [0.0225, -0.05], [0.0165, -0.048]], 20); g.back();
  /* shaft in two tubes, springs that hold the runner */
  up(0).mat("steel").lathe([[0.0165, -0.80], [0.0165, 0.01]], 22).mat("gun").lathe([[0.0192, -1.31], [0.0192, -0.828], [0.0208, -0.8255], [0.0208, -0.803], [0.0165, -0.7995]], 22); g.back();
  for (const [y, z] of [[-0.475, 0.0165], [-1.205, 0.0192]]) g.save().move(0, y, z).mat("steel").rx(-0.13).box(0.011, 0.062, 0.007, 0.002).back();
  /* the runner: crown with eight slots, sleeve with grooves for the fingers */
  up(UM.RUN).mat("black").plate(flute(0.056, 8, 0.02, 6), -0.012, 0.012, { bevel: 0.003, holes: [ring(0.0178, 16)] }).lathe([[0.034, -0.012], [0.034, -0.02], [0.031, -0.024], [0.031, -0.045], [0.0285, -0.049], [0.031, -0.053], [0.031, -0.058], [0.0285, -0.062], [0.031, -0.066], [0.031, -0.071], [0.0285, -0.075], [0.031, -0.079], [0.031, -0.098], [0.0345, -0.102], [0.0345, -0.11], [0.0305, -0.114], [0.0166, -0.114]].reverse(), 30).mat("steel").lathe([[0.0312, -0.0285], [0.0322, -0.03], [0.0322, -0.036], [0.0312, -0.0375]].reverse(), 30); g.back();
  /* collar, wooden crook with a steel nose */
  up(0).mat("steel").lathe([[0.0195, -1.262], [0.0235, -1.266], [0.0275, -1.29], [0.0345, -1.296], [0.0345, -1.302], [0.0325, -1.304], [0.0325, -1.308], [0.0355, -1.311], [0.0355, -1.33], [0.033, -1.333]].reverse(), 32); g.back();
  const R = 0.112, hook = [[0, -1.327, 0], [0, -1.38, 0], [0, -1.44, 0], [0, -1.50, 0], [0, -1.545, 0]]; for (let i = 1; i <= 30; i++) { const a = Math.PI + i / 30 * 3.35; hook.push([R + cos(a) * R, -1.545 + sin(a) * R, 0]); } const l = hook[hook.length - 1], m = hook[hook.length - 2], d = hypot(l[0] - m[0], l[1] - m[1]), n = [(l[0] - m[0]) / d, (l[1] - m[1]) / d, 0];
  g.mat("ebony").sweep(hook, ring(0.0345, 22), { up: [0, 0, 1], scale: (t) => 0.92 + 0.1 * sin(t * 2.6) + 0.03 * sin(t * Math.PI * 3) }); const e = l.map((v, i) => v + n[i] * 0.001);
  g.save().aim(e, n, [0, 0, 1]).mat("steel").lathe([[0.0325, -0.006], [0.0355, -0.004], [0.0355, 0.014], [0.0335, 0.016], [0.0335, 0.02], [0.0355, 0.022], [0.034, 0.034], [0.026, 0.043], [0.012, 0.047], [0, 0.0475]], 26).back();
  /* a saddle with the display, screwed to the handle */
  g.save().move(0, -1.428, 0.03).mat("gun").plate(soft([[-0.036, -0.088], [0.036, -0.088], [0.036, 0.088], [-0.036, 0.088]], 0.02, 4), -0.026, 0.014, { bevel: 0.006, edge: "steel" }); for (const y of [-1, 1]) g.bolt(0, y * 0.0765, 0.0135, 0.0062, y); g.move(0, 0, 0.0135).rz(Math.PI / 2).counter(0.108); g.back();
  it.seal();
  const st = storm(T, it); let k = 0;
  return it.api({ show: [-0.92, 0.32, 0.24], storm(v) { k = clamp(v); st.set(k); }, update(t) { if (k > 0) st.update(t); }, flash: st.flash });
}
/* one visible stitch lying on a surface */
function stitch(g, a, b, n, r) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d); g.save().aim([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], d, n).sheet([-0.36, 0, 0.36].map((t, i) => [-1, 0, 1].map((x) => g.v(x * r, i === 1 && x === 0 ? r * 0.9 : 0, t * l, x * 0.8, 0.6, (i - 1) * 0.6)))); return g.back(); }

/* ---------- the thunderstorm ---------- */
const CLOUD = { x: 0.55, y0: -0.47, y1: -0.03 };
/* a small tiling noise and the body of the cloud: r = density, g = light that comes from above */
function cloudMaps(T) {
  const n = 32, R = rng(5), c = 4, F = []; for (const cells of [c, 8]) { const p = Float32Array.from({ length: cells ** 3 * 3 }, () => R()), f = new Float32Array(n ** 3); for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / n * cells, Y = y / n * cells, Z = z / n * cells, a = floor(X), b = floor(Y), e = floor(Z); let d = 9; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) for (let s = -1; s < 2; s++) { const k = ((((e + q + cells) % cells) * cells + (b + r + cells) % cells) * cells + (a + s + cells) % cells) * 3, u = a + s + p[k] - X, v = b + r + p[k + 1] - Y, w = e + q + p[k + 2] - Z, D = u * u + v * v + w * w; if (D < d) d = D; } f[i] = 1 - sqrt(d); } F.push(f); }
  const noise = new Uint8Array(n ** 3); for (let i = 0; i < noise.length; i++) noise[i] = clamp((F[0][i] * 0.6 + F[1][i] * 0.4) * 1.15) * 255;
  const at = (x, y, z) => { const X = ((x % n) + n) % n, Y = ((y % n) + n) % n, Z = ((z % n) + n) % n, i = floor(X), j = floor(Y), k = floor(Z), u = X - i, v = Y - j, w = Z - k, q = (a, b, e) => noise[((k + e) % n * n + (j + b) % n) * n + (i + a) % n]; return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w) / 255; };
  const W = 52, H = 24, D = 52, out = new Uint8Array(W * H * D * 2), P = [[0, -0.2, 0, 0.27, 0.15], [0.2, -0.25, 0.1, 0.2, 0.12], [-0.21, -0.24, 0.09, 0.2, 0.13], [0.05, -0.27, 0.24, 0.19, 0.11], [-0.07, -0.26, -0.24, 0.2, 0.12], [0.2, -0.27, -0.17, 0.17, 0.1], [-0.27, -0.28, -0.13, 0.15, 0.09], [0.32, -0.29, -0.02, 0.13, 0.08], [-0.13, -0.29, 0.28, 0.13, 0.08]];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { let shade = 0; for (let y = H - 1; y >= 0; y--) { const X = mix(-CLOUD.x, CLOUD.x, (x + 0.5) / W), Y = mix(CLOUD.y0, CLOUD.y1, (y + 0.5) / H), Z = mix(-CLOUD.x, CLOUD.x, (z + 0.5) / D); let f = -1; for (const p of P) { const q = 1 - hypot((X - p[0]) / p[3], (Y - p[1]) / p[4], (Z - p[2]) / p[3]); if (q > f) f = q; } let e = 0; if (f > -0.7) e = clamp(0.5 + f * 0.62 + (at(X * 58 + 9, Y * 58, Z * 58) - 0.56) * 0.62 - smooth(-0.325, -0.375, Y) * 0.5); const i = ((z * H + y) * W + x) * 2; out[i] = e * 255; out[i + 1] = exp(-shade * 0.55) * 255; shade += smooth(0.5, 0.66, e); } }
  const tex = (d, a, b, e, f, wrap) => { const t = new T.Data3DTexture(d, a, b, e); t.format = f; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; if (wrap) t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; return t; }; return [tex(out, W, H, D, T.RGFormat), tex(noise, n, n, n, T.RedFormat, true)];
}
const LOCAL = "varying vec3 vP, vEye; vec3 eyeOf() { return (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; }\n";
const CLOUD_FS = () => { const V = (p) => `vec3(${p.map((v) => v.toFixed(4)).join()})`, A = [], B = []; for (let k = 0; k < 8; k++) { const th = (k + 0.5) * STEP; A.push(V([cos(th) * 0.044, UM.RUN, sin(th) * 0.044])); B.push(V(ribAt(k, UM.JOIN, 0.026))); } return `precision highp float; precision highp sampler3D; varying vec3 vP, vEye, vKey; uniform sampler3D uBody, uNoise; uniform float uTime, uK, uFlash; uniform vec3 uFrom;
const vec3 A[8] = vec3[8](${A}); const vec3 B[8] = vec3[8](${B});
vec3 room(vec3 p) { return vec3(p.x / ${(CLOUD.x * 2).toFixed(2)} + .5, (p.y - ${CLOUD.y0.toFixed(2)}) / ${(CLOUD.y1 - CLOUD.y0).toFixed(2)}, p.z / ${(CLOUD.x * 2).toFixed(2)} + .5); }
float post(vec3 o, vec3 d, float r, float y0, float y1) { float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - r * r, h = b * b - a * c; if (h < 0.) return 9.; float t = (-b - sqrt(h)) / a, y = o.y + d.y * t; return t > 0. && y > y0 && y < y1 ? t : 9.; }
float rod(vec3 o, vec3 d, vec3 a, vec3 b, float r) { vec3 u = b - a, w = o - a; float uu = dot(u, u), ud = dot(u, d), uw = dot(u, w), dw = dot(d, w), D = uu - ud * ud, s = clamp((uw - ud * dw) / D, 0., 1.), t = max(s * ud - dw, 0.); return length(w + d * t - u * s) < r ? t - r : 9.; }
void main() {
  vec3 o = vP, d = normalize(vP - vEye), c = vec3(0., -.24, 0.), e = vec3(.55, .215, .55), q = (o - c) / e, w = d / e; float a = dot(w, w), b = dot(q, w), h = b * b - a * (dot(q, q) - 1.); if (h < 0.) discard; h = sqrt(h); float t = max((-b - h) / a, 0.), end = (-b + h) / a; if (end <= t) discard;
  end = min(end, min(post(o, d, ${UM.SHAFT}, -9., 9.), post(o, d, .034, ${(UM.RUN - 0.115).toFixed(3)}, ${(UM.RUN + 0.012).toFixed(3)}))); for (int i = 0; i < 8; i++) end = min(end, rod(o, d, A[i], B[i], .0085)); if (end <= t) discard;
  const int N = 30; float ds = (end - t) / float(N), T = 1.; t += ds * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 C = vec3(0.); float sn = sin(uTime * .05), cs = cos(uTime * .05); mat2 R = mat2(cs, sn, -sn, cs);
  for (int i = 0; i < N; i++) { vec3 p = o + d * t; t += ds; vec3 r = p; r.xz = R * r.xz; vec2 m = texture(uBody, room(r)).rg; if (m.r < .30) continue;
    float n = texture(uNoise, r * 3.4 + vec3(uTime * .02, -uTime * .035, 0.)).r, k = smoothstep(.5, .60, m.r + (n - .58) * .34 - (1. - uK) * .42) * 46.; if (k <= 0.) continue;
    vec3 k2 = vKey; k2.xz = R * k2.xz; float f = exp(-length(p - uFrom) * 8.) * uFlash, far = texture(uBody, room(r + k2 * .075)).r, lit = clamp((m.r - far) * 3.2 + .40, 0., 1.); lit *= lit; vec3 l = mix(vec3(.030, .037, .056), vec3(.66, .71, .80), lit * (.35 + .65 * m.g)) * (.35 + 1.0 * n); l += vec3(.55, .70, 1.) * f * 4.4; float s = exp(-k * ds); C += T * (1. - s) * l; T *= s; if (T < .02) break; }
  float al = 1. - T; if (al < .004) discard; C /= al; gl_FragColor = vec4(pow(clamp(C / (1. + .25 * C), 0., 1.), vec3(.4545)) * al, al);
}`; };
const RAIN_VS = `attribute vec4 aDrop; uniform float uTime, uK; varying vec3 vN, vV; varying float vA; void main() { float k = fract(aDrop.z + uTime * aDrop.w), s = smoothstep(0., .10, k) * (1. - smoothstep(.82, 1., k)) * step(fract(aDrop.z * 7.31), uK); vec3 p = position * s + vec3(aDrop.x, mix(-.30, -1.06, k * (.72 + .28 * k)), aDrop.y); vA = s; vec4 w = modelMatrix * vec4(p, 1.); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RAIN_FS = `precision highp float; varying vec3 vN, vV; varying float vA; uniform float uFlash; void main() { vec3 N = normalize(vN), V = normalize(vV), R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.), f = pow(1. - nv, 2.2); float key = smoothstep(.80, .97, dot(R, normalize(vec3(-.42, .58, .70)))), low = smoothstep(.25, .8, -N.y * .3 + dot(N, normalize(vec3(.5, -.6, .3)))); vec3 c = vec3(.55, .68, .84) * (.25 + .9 * f) + vec3(.75, .85, 1.) * low * .45 + vec3(1.) * key * 1.2 + vec3(.6, .75, 1.) * uFlash * .9; float a = clamp(.22 + .55 * f + key + low * .35 + uFlash * .3, 0., 1.) * smoothstep(0., .2, vA); gl_FragColor = vec4(pow(min(c, 1.), vec3(.6)) * a, a); }`;
/* one program for the bolts (ribbons that face the eye) and for their light on the lining and the ribs */
const BOLT_VS = `${LOCAL}attribute vec4 aDir; attribute vec2 aBolt; uniform float uBolt; varying vec3 vI; void main() { vEye = eyeOf(); vP = position; vI = vec3(aBolt, 0.); vec3 p = position; if (aBolt.x < 0.) vI.z = 0.; else { vec3 s = normalize(cross(aDir.xyz, vEye - position)); p += s * aDir.w * step(abs(aBolt.x - uBolt), .1); vI.z = sign(aDir.w); } gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const BOLT_FS = `precision highp float; varying vec3 vP, vEye, vI; uniform float uFlash, uGrow; uniform vec3 uFrom; void main() { vec3 c; float a = 0.; if (vI.x < 0.) { vec3 d = uFrom + vec3(0., -.12, 0.) - vP; float r = dot(d, d); c = vec3(.34, .50, 1.) * uFlash * .10 / (.07 + r * 1.5); c += vec3(.25) * c * c; } else { if (vI.y > uGrow) discard; float x = abs(vI.z), k = smoothstep(.17, .07, x), h = exp(-x * x * 9.) - .00012; float f = min(uFlash * 1.6, 1.); c = vec3(.45, .62, 1.) * h * f * .75 + vec3(1.) * k * f; a = k * f; } gl_FragColor = vec4(min(c, 1.), a); }`;

function storm(T, it) {
  const g = new T.Group(), R = rng(42), U = { uTime: { value: 0 }, uK: { value: 0 }, uFlash: { value: 0 }, uFrom: { value: new T.Vector3(0, -0.3, 0) }, uBolt: { value: 0 }, uGrow: { value: 1 } }; g.name = "storm"; g.position.set(...it.to(0, 0, 0)); g.scale.setScalar(it.k); it.group.add(g);
  const mat = (vs, fs, more) => new T.ShaderMaterial({ uniforms: { ...U, ...more }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), all = [], add = (geo, m, order, name) => { const x = new T.Mesh(geo, m); x.renderOrder = order; x.name = name; x.frustumCulled = false; x.visible = false; g.add(x); all.push(x); return x; };
  /* the room of the cloud: the inside of the cover, a little smaller */
  const prof = [[0, -0.452], [0.6, -0.452]]; for (let i = 0; i <= 10; i++) { const a = UM.A * mix(0.9, 0.06, i / 10); prof.push([(UM.RO * sin(a) - 0.03) * 0.92, UM.RO * (cos(a) - 1) - 0.024]); } prof.push([0, -0.03]); const room = new T.LatheGeometry(prof.map((p) => new T.Vector2(max(p[0], 0), p[1])), 28), [body, noise] = cloudMaps(T);
  add(room, mat(`${LOCAL}varying vec3 vKey; void main() { vKey = normalize(vec3(-.42, .58, .70) * mat3(modelMatrix)); vEye = eyeOf(); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, CLOUD_FS(), { uBody: { value: body }, uNoise: { value: noise } }), 2, "cloud");
  /* drops: long tears of water */
  const P = [], N = [], D = [], I = [], tear = [[0, -1], [0.55, -0.8], [0.95, -0.35], [0.72, 0.25], [0, 1]]; for (let q = 0; q < 150; q++) { const a = R() * TAU, r = 0.47 * sqrt(R()), s = 0.0034 + R() * 0.0028, h = s * (4.2 + R() * 2.4), i0 = P.length / 3, d = [cos(a) * r, sin(a) * r, R(), 0.62 + R() * 0.2]; for (const [x, y] of tear) for (let j = 0; j < 6; j++) { const b = j / 6 * TAU; P.push(cos(b) * x * s, y * h, sin(b) * x * s); N.push(cos(b) * max(x, 0.05), y * 0.55, sin(b) * max(x, 0.05)); D.push(...d); } for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) { const u = i0 + k * 6 + j, v = i0 + k * 6 + (j + 1) % 6; if (k) I.push(u, u + 6, v); if (k < 3) I.push(v, u + 6, v + 6); } }
  for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } const rain = new T.BufferGeometry(); rain.setAttribute("position", new T.Float32BufferAttribute(P, 3)); rain.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); rain.setAttribute("aDrop", new T.Float32BufferAttribute(D, 4)); rain.setIndex(I); add(rain, mat(RAIN_VS, RAIN_FS), 3, "rain");
  /* six bolts with branches, and the lining once more to catch their light */
  const bp = [], bd = [], bb = [], bi = [], from = [], ribbon = (pts, id, w, t0, t1) => { pts.forEach((p, i) => { const a = pts[max(i - 1, 0)], b = pts[min(i + 1, pts.length - 1)], k = i / (pts.length - 1); for (const s of [-1, 1]) { bp.push(...p); bd.push(b[0] - a[0], b[1] - a[1], b[2] - a[2], s * w * mix(1, 0.35, k)); bb.push(id, mix(t0, t1, k)); } if (i) { const j = bp.length / 3; bi.push(j - 4, j - 3, j - 2, j - 3, j - 1, j - 2); } }); };
  const path = (a, b, rough, n) => { let p = [a, b]; for (let q = 0; q < n; q++) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const u = p[i - 1], v = p[i], l = hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) * rough; o.push([(u[0] + v[0]) / 2 + (R() - 0.5) * l, (u[1] + v[1]) / 2 + (R() - 0.5) * l * 0.4, (u[2] + v[2]) / 2 + (R() - 0.5) * l], v); } p = o; } return p; };
  for (let id = 0; id < 6; id++) { const a = id / 6 * TAU + 0.5, r = 0.10 + R() * 0.16, A = [cos(a) * r, -0.31, sin(a) * r], B = [cos(a + 0.5) * (r + 0.13), -0.93 - R() * 0.1, sin(a + 0.5) * (r + 0.13)], main = path(A, B, 0.5, 5); from.push(new T.Vector3(...A)); ribbon(main, id, 0.058, 0, 1); for (let b = 0; b < 4; b++) { const i = 5 + floor(R() * 19), s = main[i], c = R() * TAU, l = 0.12 + R() * 0.16; ribbon(path(s, [s[0] + cos(c) * l * 0.8, s[1] - l, s[2] + sin(c) * l * 0.8], 0.62, 4), id, 0.032, i / 32, min(i / 32 + 0.4, 1)); } }
  for (let p = 0; p < 8; p++) { const i0 = bp.length / 3; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 6; i++) { bp.push(...cover(p, i / 3 - 1, mix(0.05, 0.99, j / 8), 0.009)); bd.push(0, 0, 0, 0); bb.push(-1, 0); } for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const a = i0 + j * 7 + i; bi.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); } }
  const bolt = new T.BufferGeometry(); bolt.setAttribute("position", new T.Float32BufferAttribute(bp, 3)); bolt.setAttribute("aDir", new T.Float32BufferAttribute(bd, 4)); bolt.setAttribute("aBolt", new T.Float32BufferAttribute(bb, 2)); bolt.setIndex(bi); const bm = mat(BOLT_VS, BOLT_FS); bm.side = T.DoubleSide; add(bolt, bm, 1, "bolt");
  const beat = 2.9, puls = (x) => (x < 0 ? 0 : x < 0.035 ? x / 0.035 : exp(-(x - 0.035) * 9.5)); let shown = 0;
  return { flash: U.uFlash, set(k) { shown = k; U.uK.value = k; for (const m of all) m.visible = k > 0; },
    /* a strike and its echo 0.55 s later: never more than two flashes a second */
    update(t) { const n = floor(t / beat), x = t - n * beat - 0.35 - hash(n) * 0.9, f = max(puls(x), 0.62 * puls(x - 0.55)) * smooth(0.45, 0.9, shown); U.uTime.value = t; U.uFlash.value = f; U.uBolt.value = floor(hash(n + 0.5) * 5.999); U.uGrow.value = x < 0.5 ? clamp(x / 0.05) * 1.01 : 1.01; U.uFrom.value.copy(from[U.uBolt.value]); all[2].visible = f > 0.004; } };
}

/* ================= CiniPhille: a film camera. Modelled with the lens to +x, turned round at the end; the film runs in the plane z = 0 ================= */
const CAM = { F: [0.235, 0.5], T: [-0.43, 0.5], R: 0.32, RF: 0.255, RT: 0.165, S: [0.02, -0.19], C: [-0.32, -0.245], OPT: -0.19 };
const grow = (pts, d) => pts.map((p, i) => { const n = pts.length, a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n], x = c[1] - a[1], y = a[0] - c[0], l = hypot(x, y) || 1; return [p[0] + x / l * d, p[1] + y / l * d]; });

function camera(T) {
  const it = new Item(T, "cinema"), g = it.main, body = soft([[-0.46, -0.5, 0.05], [0.3, -0.5, 0.03], [0.3, 0.05, 0.035], [0.215, 0.14, 0.05], [-0.395, 0.14, 0.09], [-0.46, 0.06, 0.07]], 0.04, 6), room = rrect(0.4, 0.5, 0.04, 4, 0.055, -0.2);
  /* housing: two cast halves with a steel line between them, a room for the film */
  g.mat("crinkle").plate(body, -0.17, -0.049, { bevel: 0.014, seg: 3, hollow: true, maxBack: 0.16 }).plate(body, -0.041, 0.1, { bevel: 0.014, seg: 3, holes: [room], open: true, max: 0.1 }).mat("steel").plate(grow(body, 0.0035), -0.0485, -0.0415, { bevel: 0.002, seg: 1, open: true, hollow: true }).mat("cream").plate(rrect(0.41, 0.51, 0.02, 2, 0.055, -0.2), -0.0415, -0.036, { bevel: 0.001, seg: 1, open: true, max: 0.07 });
  /* side door with a window: the big painted part */
  const door = rrect(0.47, 0.565, 0.05, 6, 0.05, -0.1875), win = rrect(0.33, 0.375, 0.055, 6, 0.055, -0.19);
  g.mat("paint", "finish").plate(door, 0.099, 0.122, { bevel: 0.007, seg: 3, holes: [win], max: 0.07, open: true }); g.mat("steel").plate(rrect(0.362, 0.407, 0.066, 6, 0.055, -0.19), 0.118, 0.131, { bevel: 0.0045, holes: [rrect(0.312, 0.357, 0.045, 6, 0.055, -0.19)], open: true });
  g.mat("glass").plate(rrect(0.32, 0.365, 0.048, 4, 0.055, -0.19), 0.1175, 0.1215, { bevel: 0.0015, seg: 1, open: true, max: 0.2 }); for (const [x, y, a] of [[-0.158, 0.068, 0.4], [0.258, 0.068, 1.3], [0.258, -0.443, 2.2], [-0.158, -0.443, 0.9]]) g.screw(x, y, 0.1215, 0.0125, a);
  for (const y of [-0.33, -0.05]) g.save().aim([0.2875, y, 0.102], [0, 1, 0], [0, 0, 1]).mat("steel").lathe([[0, -0.036], [0.0095, -0.034], [0.0095, -0.012], [0.0085, -0.0112], [0.0085, -0.0105], [0.0095, -0.0095], [0.0095, 0.0095], [0.0085, 0.0105], [0.0085, 0.0112], [0.0095, 0.012], [0.0095, 0.034], [0, 0.036]], 10).back();
  /* leather at the back, the display, a speed dial, the base of the crank */
  g.mat("hide").plate(soft([[-0.442, -0.482, 0.036], [-0.2, -0.482, 0.012], [-0.2, 0.122, 0.012], [-0.389, 0.122, 0.074], [-0.442, 0.053, 0.056]], 0.02, 5), 0.097, 0.107, { bevel: 0.004, open: true, max: 0.075 });
  g.save().move(-0.314, 0.022, 0.107).counter(0.146).back(); for (const x of [-0.41, -0.218]) g.screw(x, 0.022, 0.106, 0.0085, x * 40);
  const cx = CAM.C[0], cy = CAM.C[1]; g.save().move(cx, cy, 0.105).mat("steel").lathe([[0.071, 0], [0.071, 0.006], [0.067, 0.0095], [0.054, 0.0095], [0.052, 0.012], [0.052, 0.019], [0.049, 0.022], [0.02, 0.022]], 44).mat("brass").plate(flute(0.047, 30, 0.004), 0.018, 0.03, { bevel: 0.0018, seg: 1, flat: true, open: true }); for (let i = 0; i < 6; i++) g.screw(cos(i * TAU / 6 + 0.26) * 0.0605, sin(i * TAU / 6 + 0.26) * 0.0605, 0.009, 0.0052, i); g.back();
  g.save().move(-0.405, -0.437, 0.107).mat("black").plate(flute(0.027, 16, 0.0035), 0, 0.017, { bevel: 0.003, seg: 1, flat: true, open: true }).mat("steel").lathe([[0.017, 0.0165], [0.017, 0.0185], [0, 0.0185]], 18).mat("ivory").box(0.003, 0.02, 0.003, 0.0008, { r: 0.001 }).back(); g.save().move(-0.405, -0.437, 0.1245).mat("ivory").box(0.0028, 0.016, 0.0025, 0.0007, { r: 0.001 }).back();

  /* turret with three lenses */
  const front = (x, y, z) => g.save().aim([x, y, z], [1, 0, 0]), ty = CAM.OPT - 0.105; front(0.299, ty, 0); g.mat("black").lathe([[0, 0], [0.19, 0], [0.194, 0.004], [0.194, 0.011], [0.188, 0.014]], 44).mat("alu").plate(flute(0.186, 60, 0.005), 0.012, 0.031, { bevel: 0.0025, seg: 1, open: true, flat: true, max: 0.08 }).mat("steel").lathe([[0.047, 0.03], [0.047, 0.036], [0.043, 0.041], [0.031, 0.043], [0.031, 0.051], [0.028, 0.055], [0, 0.056]], 30); for (let i = 0; i < 3; i++) g.bolt(cos(i * TAU / 3 + 0.52) * 0.143, sin(i * TAU / 3 - 0.52) * 0.143, 0.0305, 0.0085, i); g.back();
  const glass = (z, r, sag, back = 0) => { const p = []; for (let i = 0; i <= 4; i++) { const t = 1 - i / 4; p.push([r * t, z + sag * (1 - t * t)]); } g.mat("glass").lathe([[r, z - 0.006], ...p], 24, { crease: 0.5 }); if (back) { const q = []; for (let i = 0; i <= 3; i++) { const t = 1 - i / 3; q.push([r * 0.92 * t, z - 0.02 - back * (1 - t * t)]); } g.lathe(q, 20, { crease: 0.5 }); } };
  const ticks = (r, z, n, l, big, a0 = 0, a1 = TAU, m = "ivory") => { g.mat(m); for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), h = i % big ? l * 0.55 : l, w = 0.0011; g.save().rz(a).move(r, 0, z).ry(TAU / 4); g.sheet([0, 1].map((j) => [-1, 1].map((k) => g.v(-j * h, k * w, 0.0004, 0, 0, 1)))); g.back(); } };
  /* the taking lens: rings with grips and scales, a deep barrel, iris, glass */
  front(0.329, CAM.OPT, 0); g.mat("steel").lathe([[0.088, 0], [0.088, 0.012], [0.084, 0.016], [0.076, 0.018], [0.076, 0.03]], 38).mat("black").lathe([[0.076, 0.03], [0.081, 0.032], [0.081, 0.066]], 38).plate(flute(0.0865, 34, 0.0045), 0.066, 0.094, { bevel: 0.002, seg: 1, holes: [ring(0.076, 16)] }).lathe([[0.0775, 0.094], [0.0775, 0.136], [0.08, 0.139]], 38).mat("brass").lathe([[0.08, 0.139], [0.0835, 0.1405], [0.0835, 0.1475], [0.08, 0.149]], 38).mat("black").plate(flute(0.09, 26, 0.007, 4), 0.149, 0.196, { bevel: 0.003, seg: 1, holes: [ring(0.078, 16)] }).lathe([[0.0815, 0.196], [0.0815, 0.238], [0.0865, 0.245], [0.0865, 0.292]], 38).mat("steel").lathe([[0.0865, 0.292], [0.088, 0.2935], [0.088, 0.303], [0.0855, 0.306], [0.079, 0.306], [0.0775, 0.303]], 38);
  const inner = []; for (let i = 0; i < 7; i++) { const z = 0.303 - i * 0.015, r = 0.0775 - i * 0.0041; inner.push([r, z], [r - 0.0024, z - 0.0035]); } g.mat("pit").lathe(inner, 24, { coarse: true }).lathe([[0.052, 0.13], [0, 0.13]], 20); ticks(0.0812, 0.061, 40, 0.012, 5); ticks(0.0777, 0.13, 30, 0.012, 3); ticks(0.0817, 0.232, 48, 0.011, 4, 0, TAU, "ivory");
  g.mat("gun"); const blades = 9; for (let i = 0; i < blades; i++) { g.save().rz(i / blades * TAU); const z = 0.2, p = [[0.0225, -0.012], [0.058, -0.03], [0.06, 0.004], [0.045, 0.026], [0.0195, 0.0165]].map(([x, y], q) => g.v(x, y, z + (q === 2 || q === 3 ? 0.004 : 0), 0.1, 0.12, 0.98)); g.tri(p[0], p[1], p[2]); g.tri(p[0], p[2], p[3]); g.tri(p[0], p[3], p[4]); g.back(); } glass(0.287, 0.0765, 0.016, 0.01); g.back();
  /* two spare lenses on the turret */
  for (const [a, len, r] of [[-0.5236, 0.125, 0.051], [3.6652, 0.092, 0.056]]) { front(0.329, ty + sin(a) * 0.105, -cos(a) * 0.105); g.mat("steel").lathe([[r + 0.007, 0], [r + 0.007, 0.009], [r, 0.012], [r, 0.02]], 28).mat("black").lathe([[r, 0.02], [r - 0.004, 0.022], [r - 0.004, 0.034]], 28).plate(flute(r + 0.001, 26, 0.004), 0.034, len * 0.62, { bevel: 0.002, seg: 1, holes: [ring(r - 0.007, 12)] }).lathe([[r - 0.004, len * 0.62], [r - 0.004, len * 0.86]], 28).mat("steel").lathe([[r - 0.004, len * 0.86], [r - 0.002, len * 0.88], [r - 0.002, len], [r - 0.006, len + 0.002], [r - 0.011, len], [r - 0.013, len - 0.004]], 28).mat("pit").lathe([[r - 0.013, len - 0.004], [r - 0.018, len - 0.03], [r - 0.03, len - 0.032], [r - 0.034, len - 0.05], [0, len - 0.05]], 24); ticks(r - 0.0038, len * 0.8, 24, 0.009, 4); glass(len - 0.012, r - 0.0135, 0.008); g.back(); }

  /* matte box: plate, hood with baffles inside, French flag, two wings, on two rods */
  const mb = 0.605, face = (w, h, r, x, n = 5) => rrect(w, h, r, n).map(([a, b]) => [x, b, a]); front(mb, CAM.OPT, 0); g.mat("black").plate(rrect(0.275, 0.25, 0.022, 5), 0, 0.016, { bevel: 0.004, seg: 1, max: 0.14, holes: [ring(0.0915, 30)] }).mat("steel").lathe([[0.0915, -0.004], [0.099, -0.004], [0.1, -0.002], [0.1, 0.001]], 40); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.bolt(x * 0.119, y * 0.107, 0.0155, 0.0075, x); g.back();
  const hood = (list, side) => { const rows = list.map(([x, w, h, r]) => face(w, h, r, x)); const n = rows[0].length; const P = rows.map((q, j) => q.map((p, i) => { const a = q[(i - 1 + n) % n], b = q[(i + 1) % n], c = rows[max(j - 1, 0)][i], d = rows[min(j + 1, rows.length - 1)][i], u = [0, b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const s = Math.sign(N[1] * p[1] + N[2] * p[2]) * side || 1, l = hypot(...N) || 1; N = N.map((q) => q / l * s); return g.v(p[0], p[1] + CAM.OPT, p[2], ...N); })); g.sheet(P, true); };
  const at = (t, d = 0) => [mb + 0.016 + t * 0.235, mix(0.262, 0.43, t) - d, mix(0.238, 0.33, t) - d, 0.02]; g.mat("black"); hood([0, 0.25, 0.5, 0.75, 1].map((t) => at(t)), 1); g.mat("pit"); for (let i = 0; i < 7; i++) { const t = i / 7, a = at(t, 0.014), b = at((i + 1) / 7, 0.014), c = at((i + 1) / 7, 0.03); hood([a, [b[0] - 0.003, c[1], c[2], 0.016]], -1); hood([[b[0] - 0.003, c[1], c[2], 0.016], b], -1); }
  g.mat("steel"); const e0 = at(1), lip = (d, x) => face(e0[1] - d, e0[2] - d, 0.02, e0[0] + x); { const q = [lip(-0.004, -0.008), lip(-0.004, 0.001), lip(0, 0.004), lip(0.011, 0.004), lip(0.015, 0.001), lip(0.015, -0.01)], N = [[0, 1], [0.3, 0.95], [0.9, 0.4], [0.9, -0.4], [0.3, -0.95], [0, -1]]; g.sheet(q.map((r, j) => r.map((p) => { const l = hypot(p[1] * 1.2, p[2]) || 1; return g.v(p[0], p[1] + CAM.OPT, p[2], N[j][0], p[1] * 1.2 / l * N[j][1], p[2] / l * N[j][1]); })), true); }
   const hx = e0[0], ht = CAM.OPT + e0[2] / 2 + 0.006, hz = e0[1] / 2 + 0.006; /* wings: local x goes out, local y along the hinge */
  const wing = (o, X, Y, w, l) => { const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; g.save().mul([...X, ...Y, ...Z, ...o]).mat("black").plate(soft([[0, -w / 2, 0.004], [l, -w * 0.45, 0.018], [l, w * 0.45, 0.018], [0, w / 2, 0.004]], 0.01, 3), -0.0032, 0.0032, { bevel: 0.0022, seg: 1, max: 0.17 }).mat("steel"); for (const s of [-0.32, 0.32]) { g.save().aim([-0.002, s * w, 0], [0, 1, 0], [0, 0, 1]).lathe([[0, -0.024], [0.0072, -0.0225], [0.0072, -0.0085], [0.006, -0.008], [0.006, 0.008], [0.0072, 0.0085], [0.0072, 0.0225], [0, 0.024]], 9).back(); g.save().move(0.017, s * w, 0.0035).box(0.024, 0.03, 0.003, 0.001, { r: 0.004 }).back(); } g.back(); };
  wing([hx, ht, 0], [0.94, 0.342, 0], [0, 0, 1], e0[1] - 0.02, 0.155); for (const s of [-1, 1]) wing([hx, CAM.OPT, s * hz], [0.905, 0, s * 0.425], [0, 1, 0], e0[2] - 0.03, 0.115);
  for (const z of [-0.08, 0.08]) { front(0.27, 0.012, z); g.mat("steel").lathe([[0.0125, 0], [0.0125, 0.47], [0.0105, 0.474], [0, 0.474]], 14).mat("black").lathe([[0.021, 0.022], [0.021, 0.036], [0.018, 0.039], [0.0125, 0.039]], 22); g.back(); }
  g.save().move(mb + 0.012, -0.022, 0).mat("crinkle").plate(soft([[-0.03, -0.05, 0.006], [0.03, -0.05, 0.006], [0.03, 0.055, 0.012], [-0.03, 0.055, 0.012]], 0.01, 3), -0.115, 0.115, { bevel: 0.006 }).back(); g.save().aim([mb + 0.012, 0.034, 0], [0, 1, 0], [0, 0, 1]).mat("steel").lathe([[0.01, 0], [0.01, 0.008]], 14).mat("brass").plate(flute(0.022, 16, 0.003), 0.008, 0.021, { bevel: 0.002, seg: 1 }).back(); g.bolt(mb + 0.012, 0.012, 0.1145, 0.0095, 0.3);

  /* finder along the top edge: bell, tube, rubber cup */
  const fy = 0.104, fz = 0.148; front(0, fy, fz); g.mat("black").lathe([[0.0315, -0.5], [0.0315, 0.255], [0.034, 0.262], [0.043, 0.305], [0.043, 0.34]], 28).mat("steel").lathe([[0.043, 0.34], [0.0445, 0.342], [0.0445, 0.352], [0.042, 0.355], [0.037, 0.355], [0.036, 0.35]], 28).mat("pit").lathe([[0.036, 0.35], [0.03, 0.315], [0, 0.315]], 24); glass(0.342, 0.0365, 0.007); for (const z of [-0.33, 0.13]) g.mat("steel").lathe([[0.0315, z - 0.02], [0.0365, z - 0.0185], [0.0365, z + 0.0185], [0.0315, z + 0.02]], 30);
  g.mat("steel").lathe([[0.0315, -0.5], [0.037, -0.502], [0.037, -0.518], [0.0345, -0.521]].reverse(), 34).mat("black").plate(flute(0.0405, 28, 0.003), -0.562, -0.521, { bevel: 0.002, seg: 1, holes: [ring(0.034, 12)] }).mat("rubber").lathe([[0.024, -0.76], [0.052, -0.785], [0.0595, -0.783], [0.061, -0.776], [0.052, -0.735], [0.0455, -0.728], [0.05, -0.716], [0.043, -0.703], [0.0475, -0.69], [0.0405, -0.677], [0.044, -0.664], [0.037, -0.65], [0.037, -0.562]], 28, { crease: 0.2 }).mat("pit").lathe([[0, -0.735], [0.024, -0.735], [0.024, -0.76]], 22); g.back();
  for (const x of [-0.33, 0.13]) { g.save().move(x, fy - 0.004, 0.112).mat("steel").box(0.036, 0.05, 0.028, 0.004).back(); g.bolt(x, fy + 0.0005, fz + 0.0355, 0.0075, x); }

  /* arms behind the reels, light traps where the film goes in */
  for (const [x, y] of [CAM.F, CAM.T]) { const bx = mix(-0.09, x, 0.3); g.mat("crinkle").plate(link(bx, 0.12, 0.078, x, y, 0.052, 9), -0.092, -0.062, { bevel: 0.005, seg: 1, max: 0.17, holes: [0.36, 0.56, 0.74].map((t, i) => ring(0.036 - i * 0.007, 16, mix(bx, x, t), mix(0.12, y, t))) }); g.save().move(x, y, -0.062).mat("steel").lathe([[0.036, 0], [0.036, 0.004], [0.02, 0.009], [0.02, 0.018], [0.013, 0.018], [0.013, 0.11], [0.011, 0.113], [0, 0.113]], 24).back(); g.save().move(x, y, -0.092).ry(Math.PI).mat("black").plate(flute(0.034, 14, 0.004), 0, 0.02, { bevel: 0.003, seg: 1, flat: true, open: true }).back(); }
  for (const x of [-0.045, -0.212]) { g.save().move(x, 0.147, 0).mat("steel").box(0.062, 0.05, 0.098, 0.007).back(); g.save().aim([x, 0.171, 0], [0, 1, 0], [0, 0, 1]).mat("pit").box(0.02, 0.066, 0.004, 0.001, { r: 0.004 }).back(); }

  /* works behind the window: gate, claw, rollers */
  const roll = (x, y, r) => g.save().move(x, y, 0).mat("steel").lathe([[r + 0.005, -0.036], [r + 0.005, -0.031], [r, -0.029], [r, 0.029], [r + 0.005, 0.031], [r + 0.005, 0.036], [r * 0.55, 0.038], [r * 0.55, 0.043], [0, 0.043]], 18).back();
  roll(-0.075, -0.072, 0.0185); roll(-0.098, -0.262, 0.0185); g.save().move(0.2345, CAM.OPT, 0).mat("steel").plate(soft([[-0.012, -0.135], [0.018, -0.135], [0.018, 0.135], [-0.012, 0.135]], 0.006, 2), -0.042, 0.042, { bevel: 0.003 }).back(); g.save().move(0.205, CAM.OPT, 0).mat("brass").plate(soft([[-0.004, -0.075, 0.003], [0.004, -0.09, 0.003], [0.004, 0.09, 0.003], [-0.004, 0.075, 0.003]], 0.004, 2), -0.034, 0.034, { bevel: 0.0015, seg: 1 }).mat("steel").save().aim([-0.004, 0, 0], [-1, 0, 0]).lathe([[0.012, 0], [0.012, 0.006], [0.0065, 0.008], [0.0065, 0.03], [0, 0.03]], 16).back().back();
  g.save().move(0.13, CAM.OPT, -0.036).mat("gun").plate(link(0, 0, 0.026, 0.055, -0.03, 0.012, 8), 0, 0.012, { bevel: 0.002, seg: 1, open: true }).bolt(0, 0, 0.0115, 0.0105).back(); for (const [x, y] of [[0.225, 0.02], [-0.105, 0.02], [0.225, -0.41], [-0.105, -0.41]]) g.screw(x, y, -0.036, 0.009, x * 30);

  /* grip with a trigger */
  g.save().move(-0.04, -0.517, 0).mat("steel").save().aim([0, 0, 0], [0, -1, 0], [0, 0, 1]).plate(rrect(0.24, 0.37, 0.03, 4).map(([x, y]) => [y, x]).reverse(), -0.017, 0.012, { bevel: 0.005, max: 0.2 }).back().back();
  g.save().aim([-0.035, -0.525, 0], [-0.13, -1, 0], [0, 0, 1]).mat("black").lathe([[0.086, 0], [0.086, 0.018], [0.08, 0.026], [0.071, 0.03]], 40).mat("steel").lathe([[0.071, 0.03], [0.0735, 0.032], [0.0735, 0.04], [0.071, 0.042]], 40); const grip = [[0.0665, 0.042]]; for (let i = 0; i <= 17; i++) { const t = i / 17; grip.push([0.0665 + 0.0045 * sin(t * Math.PI) + 0.0026 * cos(t * TAU * 4), 0.05 + t * 0.255]); } g.mat("hide").lathe(grip, 28, { crease: 0.2 }).mat("steel").lathe([[0.066, 0.303], [0.072, 0.307], [0.072, 0.316], [0.069, 0.319]], 40).mat("black").plate(flute(0.0735, 34, 0.004), 0.319, 0.356, { bevel: 0.004, seg: 1, flat: true, open: true }).mat("steel").lathe([[0.03, 0.356], [0.03, 0.361], [0.012, 0.363], [0, 0.363]], 24); g.back();
  g.save().aim([0.036, -0.585, 0], [1, -0.13, 0]).mat("black").lathe([[0.021, -0.012], [0.021, 0.009], [0.018, 0.012], [0.0135, 0.012]], 24).mat("brass").lathe([[0.0125, 0.004], [0.0125, 0.017], [0.0095, 0.021], [0, 0.022]], 20).back();

  /* the far side: painted cover, motor, winding key */
  g.save().move(-0.08, -0.19, -0.168).ry(Math.PI); g.mat("paint", "finish").plate(rrect(0.66, 0.52, 0.06, 6), 0, 0.018, { bevel: 0.006, seg: 2, open: true, max: 0.12, holes: [ring(0.128, 30, 0.1, -0.03)] }); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.screw(x * 0.295, y * 0.225, 0.0175, 0.0125, x + y); g.save().move(0.1, -0.03, 0).mat("black").lathe([[0.124, 0], [0.124, 0.03], [0.118, 0.038], [0.09, 0.04], [0.086, 0.034], [0, 0.034]], 44).mat("steel").lathe([[0.03, 0.033], [0.03, 0.044], [0.026, 0.047], [0, 0.047]], 24); for (let i = 0; i < 10; i++) { g.save().rz(i / 10 * TAU).move(0.06, 0, 0.034).mat("pit").box(0.034, 0.009, 0.002, 0.0006, { r: 0.004 }).back(); } g.back(); for (let i = 0; i < 6; i++) g.save().move(-0.19, 0.09 - i * 0.034, 0.0175).mat("pit").box(0.15, 0.012, 0.0016, 0.0005, { r: 0.0055 }).back(); g.back();

  /* reels: two discs with windows, a hub, the film wound on it */
  const window3 = []; for (let k = 0; k < 3; k++) { const a = k * TAU / 3, h = 0.78, p = []; for (let i = 0; i <= 7; i++) { const t = a + mix(-h, h, i / 7); p.push([cos(t) * 0.274, sin(t) * 0.274, i % 7 ? 0 : 0.032]); } for (let i = 0; i <= 3; i++) { const t = a + mix(h * 0.72, -h * 0.72, i / 3); p.push([cos(t) * 0.112, sin(t) * 0.112, i % 3 ? 0 : 0.026]); } window3.push(soft(p, 0, 3)); window3.push(ring(0.0185, 11, cos(a + TAU / 6) * 0.232, sin(a + TAU / 6) * 0.232), ring(0.0115, 9, cos(a + TAU / 6) * 0.168, sin(a + TAU / 6) * 0.168)); }
  const reel = ([x, y], rf) => { const p = it.part(x, y, 0); for (const s of [1, -1]) p.mat("alu", "finish").plate(ring(CAM.R, 54), s > 0 ? 0.0335 : -0.0415, s > 0 ? 0.0415 : -0.0335, { bevel: 0.0022, seg: 1, flat: s > 0, holes: window3, max: s > 0 ? 0.11 : 0.3, maxBack: s > 0 ? 0.3 : 0.17 }).mat("steel").sweep(ring(CAM.R, 54).map(([a, b]) => [a, b, s * 0.0378]), ring(0.0058, 4), { closed: true });
    p.mat("steel").lathe([[0.062, 0.0405], [0.062, 0.0465], [0.058, 0.05], [0.026, 0.05]], 28).mat("brass").plate(flute(0.031, 12, 0.0045), 0.046, 0.07, { bevel: 0.0035, open: true }).mat("steel").lathe([[0.013, 0.0695], [0.013, 0.074], [0.01, 0.0765], [0, 0.0765]], 18); for (let i = 0; i < 3; i++) p.bolt(cos(i * TAU / 3) * 0.047, sin(i * TAU / 3) * 0.047, 0.0495, 0.0072, i);
    const w = [[0.075, -0.0285]], R = rng(round(rf * 1000)); w.push([rf, -0.027], [rf, 0.027]); for (let q = rf - 0.004; q > 0.085; q -= 0.007 + R() * 0.017) { const d = R() * 0.002; w.push([q, 0.0285 - d], [q - 0.0014, 0.0268 - d], [q - 0.003, 0.0282 - d]); } w.push([0.075, 0.0285]); p.mat("film").lathe(w, 44, { crease: 0.93, coarse: true }).mat("black").lathe([[0.075, -0.031], [0.075, 0.031]], 22); return p.node; };
  const feed = reel(CAM.F, CAM.RF), take = reel(CAM.T, CAM.RT);
  const sp = it.part(CAM.S[0], CAM.S[1], 0); sp.mat("steel").lathe([[0, -0.036], [0.041, -0.036], [0.041, -0.027], [0.046, -0.026], [0.046, 0.026], [0.041, 0.027], [0.041, 0.036], [0.018, 0.0365], [0.018, 0.044], [0, 0.044]], 32); for (const z of [-0.0225, 0.0225]) { const tooth = []; for (let i = 0; i < 18; i++) for (const [o, r] of [[-0.3, 0.0465], [-0.13, 0.0535], [0.13, 0.0535], [0.3, 0.0465]]) { const a = (i + o) / 18 * TAU; tooth.push([cos(a) * r, sin(a) * r]); } sp.plate(tooth, z - 0.0028, z + 0.0028, { bevel: 0.0008, seg: 1, flat: true, max: 0.2 }); } for (let i = 0; i < 3; i++) sp.bolt(cos(i * TAU / 3) * 0.0285, sin(i * TAU / 3) * 0.0285, 0.0358, 0.0058, i);
  /* crank: arm with a counterweight, a grip that turns with it */
  const cr = it.part(cx, cy, 0.134); cr.save().rz(-0.62); cr.mat("steel").plate(link(0, 0, 0.031, 0.122, 0, 0.0195, 12), 0.004, 0.019, { bevel: 0.004, max: 0.05 }).plate(link(0, 0, 0.031, -0.05, 0, 0.022, 10), 0.0035, 0.0165, { bevel: 0.004 }).mat("brass").lathe([[0.024, 0.0185], [0.024, 0.024], [0.02, 0.0285], [0.009, 0.0305], [0, 0.0305]], 26).save().move(0.122, 0, 0).mat("steel").lathe([[0.0145, 0.018], [0.0145, 0.028], [0.0085, 0.03], [0.0085, 0.036]], 20).mat("ebony").lathe([[0.0085, 0.036], [0.02, 0.037], [0.023, 0.041], [0.0215, 0.058], [0.0225, 0.085], [0.0265, 0.118], [0.0265, 0.134], [0.0225, 0.146], [0.012, 0.15]], 28, { crease: 0.5 }).mat("brass").lathe([[0.0125, 0.149], [0.0125, 0.153], [0.009, 0.156], [0, 0.156]], 18).back().back();
  it.seal({ mirror: true, planar: true });

  /* the film itself: perforated, with little pictures, always on the move */
  const way = belt([{ x: CAM.F[0], y: CAM.F[1], r: CAM.RF, d: 1 }, { x: -0.075, y: -0.072, r: 0.0195, d: 1 }, { x: CAM.S[0], y: CAM.S[1], r: 0.0475, d: -1 }, { x: 0.166, y: -0.085, r: 0.05, d: -1 }, { x: 0.166, y: -0.302, r: 0.05, d: -1 }, { x: CAM.S[0], y: CAM.S[1], r: 0.0475, d: -1 }, { x: -0.098, y: -0.262, r: 0.0195, d: -1 }, { x: CAM.T[0], y: CAM.T[1], r: CAM.RT, d: 1 }], 0.2), P = [], N = [], U = [], I = []; let s = 0;
  way.forEach((p, i) => { const a = way[max(i - 1, 0)], b = way[min(i + 1, way.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]); for (const z of [-0.0275, 0.0275]) { P.push(...it.to(p[0], p[1], z)); N.push(-(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0); U.push(s, z / 0.055 + 0.5); } if (i) { const j = i * 2; I.push(j - 2, j - 1, j, j - 1, j + 1, j); } });
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  const run = { value: 0 }, strip = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { uRun: run }, vertexShader: FILM_VS, fragmentShader: FILM_FS, transparent: true, side: T.DoubleSide, toneMapped: false })); strip.name = "film"; it.group.add(strip); const V = 0.15;
  return it.api({ show: [0.24, -0.62, 0.03], update(t) { run.value = (t * V) % 40; feed.rotation.z = -t * V / CAM.RF; take.rotation.z = -t * V / CAM.RT; sp.node.rotation.z = t * V / 0.0475; cr.node.rotation.z = t * 2.1; } });
}
const FILM_VS = "varying vec2 vU; varying vec3 vN, vV; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const FILM_FS = `precision highp float; varying vec2 vU; varying vec3 vN, vV; uniform float uRun; float h(float n) { return fract(sin(n * 91.7) * 437.5); }
void main() { float x = vU.x - uRun + 80., e = abs(vU.y - .5) * 2.; vec2 p = vec2(fract(x / .0135) - .5, (e - .845) / .15), q = abs(p) - vec2(.24, .42); float w = fwidth(x / .0135) + .02, hole = smoothstep(w, -w, max(q.x, q.y)); float f = x / .0405, id = floor(f), u = fract(f), a = fwidth(f) + .01; vec2 g = vec2((vU.y - .5) / .34, u * 2. - 1.); float pic = smoothstep(-a, a, .86 - abs(g.y)) * smoothstep(-.03, .03, 1. - abs(g.x)); float sc = floor(id / 7.), hz = -.25 + .5 * h(sc);
  vec3 sky = mix(vec3(.95, .55, .22), vec3(.25, .52, .62), h(sc + 3.)), c = mix(sky, sky * .25, smoothstep(hz - .05, hz + .05, g.y)); c = mix(c, vec3(1., .9, .7), smoothstep(.05, -.05, length(g - vec2(h(sc + 5.) - .5 + .03 * mod(id, 7.), hz - .35)) - .24)); vec3 col = mix(vec3(.085, .040, .022), c * .62, pic * .85);
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(vV), R = reflect(-V, N); float fr = .06 + .8 * pow(1. - abs(dot(N, V)), 4.); float s = smoothstep(.62, .92, dot(R, normalize(vec3(-.42, .58, .70)))) + .5 * smoothstep(.9, .98, R.x) + .25 * smoothstep(-.2, 1., R.y); col += s * fr * 2.2; float al = (1. - hole) * .94; if (al < .02) discard; gl_FragColor = vec4(pow(min(col, 1.), vec3(.4545)), al); }`;

/* ================= Kanatabi: a folding fan, sensu. Pivot in zero, radius 1 =================
   The leaf is a real fold: every facet keeps its size while the fan opens and closes. */
const FAN = { N: 41, OPEN: 150 / 180 * Math.PI, SHUT: 0.125, R0: 0.44, STACK: 0.108 };
function fan(T) {
  const it = new Item(T, "kana"), g = it.main, { N, OPEN, R0, STACK } = FAN, d0 = OPEN / N, phi = d0 / cos(0.44);
  /* guards: lacquered sticks with a painted inlay in a brass edge */
  const wide = (r) => (r < 0 ? 0.0275 * sqrt(max(0, 1 - (r / 0.052) ** 2)) : r < 0.2 ? mix(0.0275, 0.0195, smooth(0, 0.2, r)) : r < 0.46 ? mix(0.0195, 0.0265, smooth(0.2, 0.46, r)) : mix(0.0265, 0.031, (r - 0.46) / 0.55)), stick = (a, b, k, inset, n) => { const L = [], Q = []; for (let i = 0; i <= n; i++) { const r = mix(a, b, i / n); Q.push([(wide(r) - inset) * k, r]); L.push([-(wide(r) - inset) * k, r]); } return Q.concat(L.reverse()); };
  const guards = [-1, 1].map((side) => {
    const p = it.part(0, 0, 0), head = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; head.push([cos(a) * 0.0275, sin(a) * 0.052]); } const body = stick(0.03, 1.004, 1, 0, 22), out = soft([...head, ...body.map((q, i) => (i === 22 || i === 23 ? [q[0], q[1], 0.014] : [q[0], q[1], 0]))], 0, 4);
    p.mat("urushi").plate(out, -0.009, 0.009, { bevel: 0.0055, seg: 3, max: 0.06, holes: [ring(0.008, 12)] });
    p.mat("washi", "finish"); const b = p.b, i0 = b.P.length; p.plate(soft(stick(R0 + 0.022, 0.982, 1, 0.0075, 18).map((q, i) => [q[0], q[1], i === 0 || i === 18 || i === 19 || i === 37 ? 0.008 : 0]), 0, 3), 0.006, 0.0118, { bevel: 0.0022, seg: 1, open: true, edge: "brass", max: 0.05 }); for (let i = i0; i < b.P.length; i += 3) { const x = b.P[i], y = b.P[i + 1], a = side * (OPEN - d0) / 2 - atan2(x, y); b.U[i / 3 * 2] = clamp(0.5 - a / OPEN); b.U[i / 3 * 2 + 1] = clamp((hypot(x, y) - R0) / (1 - R0)); }
    /* brass inlays that grow smaller towards the rivet */
    for (let i = 0; i < 3; i++) { const y = 0.225 - i * 0.047, s = 0.0125 - i * 0.0022; p.save().move(0, y, 0.0085).mat("brass").plate(soft([[0, -s * 1.7], [s, 0], [0, s * 1.7], [-s, 0]], 0.003, 2), -0.001, 0.0018, { bevel: 0.0012, seg: 1, open: true }).back(); }
    if (side > 0) p.save().move(0, 0.335, 0.0092).rz(Math.PI / 2).counter(0.084, "brass", 0.011).back(); else p.save().move(0, 0.335, 0.0085).mat("brass").plate(soft([[-0.0125, -0.045, 0.004], [0.0125, -0.045, 0.004], [0.0125, 0.045, 0.004], [-0.0125, 0.045, 0.004]], 0.004, 3), -0.001, 0.0018, { bevel: 0.0012, seg: 1, open: true }).back();
    /* bent from its place on the rivet up to the paper */
    const z0 = side * STACK / 2, z1 = 0.0125, z = (y) => mix(z0, z1, smooth(0.02, 0.4, y)); for (const { P: q, N: n } of p.bins.values()) for (let i = 0; i < q.length; i += 3) { const y = q[i + 1], k = (z(y + 0.01) - z(y - 0.01)) / 0.02; q[i + 2] += z(y); n[i + 1] -= k * n[i + 2]; } return p.node;
  });
  /* rivet with a flower washer, a ring under it, cord, knot, bead, tassel */
  const h = STACK / 2 + 0.0095; g.mat("brass").lathe([[0.0075, -h - 0.004], [0.0075, h + 0.004]], 14); for (const s of [1, -1]) { g.save(); if (s < 0) g.ry(Math.PI); g.move(0, 0, h).mat("brass").plate(flute(0.0235, 8, 0.004, 6), -0.001, 0.0042, { bevel: 0.0017, open: true }).mat("steel").lathe([[0.0125, 0.004], [0.0125, 0.0062], [0.0105, 0.0095], [0.006, 0.0118], [0, 0.0125]], 20).back(); }
  const loop = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; loop.push([0, -0.034 + cos(a) * 0.036, sin(a) * (h + 0.012)]); } g.mat("brass").tube(loop, 0.0034, 7, { closed: true, cap: null, up: [1, 0, 0] });
  const t = it.part(0, -0.07, 0), rope = (x0, y0, y1, turns, r) => { for (const s of [0, 1]) { const p = []; for (let i = 0; i <= 44; i++) { const k = i / 44, a = (k * turns + s * 0.5) * TAU; p.push([x0 + cos(a) * r * 0.9, mix(y0, y1, k), sin(a) * r * 0.9]); } t.tube(p, r, 6); } }; t.mat("silk"); { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; p.push([sin(a) * 0.0135, -0.006 + cos(a) * 0.0135, 0]); } t.tube(p, 0.005, 6, { closed: true, cap: null }); } rope(0, -0.018, -0.098, 3, 0.0056);
  const knot = []; for (let i = 0; i < 84; i++) { const a = i / 84 * TAU; knot.push([(sin(a) + 2 * sin(2 * a)) * 0.0142, -0.132 + (cos(a) - 2 * cos(2 * a)) * 0.0142, -sin(3 * a) * 0.0105]); } t.tube(knot, 0.0062, 7, { closed: true, cap: null }); rope(0, -0.166, -0.196, 1, 0.0056);
  t.save().aim([0, -0.196, 0], [0, -1, 0], [0, 0, 1]).mat("brass").lathe([[0.006, -0.002], [0.0125, 0], [0.0135, 0.004], [0.0115, 0.007]], 20).mat("urushi").lathe([[0.0115, 0.007], [0.0185, 0.014], [0.0205, 0.022], [0.0185, 0.03], [0.0115, 0.037]], 24, { crease: 0.4 }).mat("brass").lathe([[0.0115, 0.037], [0.0135, 0.04], [0.0125, 0.044], [0.008, 0.046]], 20); const cap = [[0.008, 0.045], [0.0165, 0.052], [0.0205, 0.062], [0.021, 0.074]]; for (let i = 0; i < 5; i++) cap.push([0.0212, 0.075 + i * 0.0052], [0.0184, 0.0776 + i * 0.0052]); cap.push([0.0195, 0.102], [0.0225, 0.108]); t.mat("silk").lathe(cap.slice(0, 4), 28, { crease: 0.4 }).mat("brass").lathe(cap.slice(3, 14), 26, { crease: 0.1, coarse: true }).mat("silk").lathe([[0.0185, 0.1], [0.021, 0.108], [0.0245, 0.14], [0.027, 0.2], [0.0265, 0.262], [0, 0.262]], 40, { wave: (a, r) => 1 - 0.05 * cos(a * 20) }); t.back();
  const R = rng(3); for (let i = 0; i < 66; i++) { const a = i * 2.39996, q = 0.35 + 0.65 * sqrt((i + 0.5) / 66), w = (R() - 0.5) * 0.006, l = 0.262 + R() * 0.026, p = []; for (let k = 0; k <= 5; k++) { const s = k / 5, r = (0.019 + 0.013 * smooth(0, 1, s) + 0.002 * sin(s * 5 + i)) * q; p.push([cos(a) * r + w * s, -0.296 - s * (l - 0.1), sin(a) * r + w * s]); } t.tube(p, 0.0021, 3, { cap: null }); }
  const S = sin(OPEN / 2) + 0.012; it.seal({ extra: [[-S, 0.2, 0], [S, 0.2, 0], [0, 1.004, 0]] });

  /* ---------- paper and ribs: their vertices follow the fold ---------- */
  const leaf = [], cols = [0, 0.09, 0.5, 0.91, 1], sheet = (side) => { const q = { f: [], s: [], r: [], side: [], U: [], I: [] }; for (let f = 0; f < N; f++) { const i0 = q.f.length; for (let j = 0; j <= 9; j++) for (const s of cols) { q.f.push(f); q.s.push(s); q.r.push(mix(R0, 1, j / 9)); q.side.push(side); q.U.push(1 - (f + s) / N, j / 9); } for (let j = 0; j < 9; j++) for (let c = 0; c < 4; c++) { const a = i0 + j * 5 + c, b = a + 1, e = a + 5, h = e + 1; side > 0 ? q.I.push(a, h, b, a, e, h) : q.I.push(a, b, h, a, h, e); }
    if (side > 0) for (const [r, v, o] of [[1, 1, 1], [R0, 0, -1]]) { const k0 = q.f.length; for (const s of [0, 0.5, 1]) for (const sd of [1, -1]) { q.f.push(f); q.s.push(s); q.r.push(r); q.side.push(sd * 2 * o + (o > 0 ? 0.001 : -0.001)); q.U.push(1 - (f + s) / N, v); } for (let c = 0; c < 2; c++) { const a = k0 + c * 2; o > 0 ? q.I.push(a, a + 1, a + 3, a, a + 3, a + 2) : q.I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } } return q; };
  const live = (q, name, n, finish) => { const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array(q.U || n * 2), 2)); geo.setIndex(new T.BufferAttribute(new Uint16Array(q.I), 1)); const m = new T.Mesh(geo, it.stuff(name)); m.name = name; m.userData.live = true; if (finish) m.userData.finish = true; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; it.group.add(m); q.P = geo.attributes.position; q.V = geo.attributes.normal; return q; };
  for (const side of [1, -1]) { const q = sheet(side); leaf.push(live(q, "washi", q.f.length, side > 0)); }
  const rib = { f: [], l: [], r: [], h: [], a: [], c: [], I: [] }, SEC = [[-0.82, 1, 0, 1], [0.82, 1, 0, 1], [1, 0.35, 1, 0], [1, -0.35, 1, 0], [0.82, -1, 0, -1], [-0.82, -1, 0, -1], [-1, -0.35, -1, 0], [-1, 0.35, -1, 0]], RS = [-0.043, -0.038, -0.026, -0.01, 0.01, 0.05, 0.09, 0.13, 0.17, 0.21, 0.25, 0.29, 0.33, 0.37, 0.41, 0.435, 0.455];
  for (let f = 2; f < N - 1; f += 2) { const i0 = rib.f.length; RS.forEach((r) => { const w = r < 0 ? 0.0205 * sqrt(max(0.02, 1 - (r / 0.044) ** 2)) : r < 0.2 ? mix(0.0205, 0.0098, smooth(0, 0.2, r)) : mix(0.0098, 0.0165, smooth(0.2, 0.42, r)), h = r > 0.43 ? 0.0013 : 0.0025; for (const [x, y, a, c] of SEC) { rib.f.push(f); rib.l.push(x * w); rib.r.push(r); rib.h.push(y * h); rib.a.push(a); rib.c.push(c); } }); for (let j = 0; j < RS.length - 1; j++) for (let i = 0; i < 8; i++) { const a = i0 + j * 8 + i, b = i0 + j * 8 + (i + 1) % 8; rib.I.push(a, b + 8, b, a, a + 8, b + 8); } } live(rib, "bamboo", rib.f.length);
  const [ox, oy, oz] = it.to(0, 0, 0), K = it.k, X = new Float64Array(N + 1), Y = new Float64Array(N + 1), Z = new Float64Array(N + 1), MX = new Float64Array(N + 1), MY = new Float64Array(N + 1), FX = new Float64Array(N), FY = new Float64Array(N), FZ = new Float64Array(N); let ce = 1, se = 0, was = -1;
  function fold(k) {
    if (abs(k - was) < 1e-5) return; was = k; const w = mix(FAN.SHUT, OPEN, k), d = w / N; se = sqrt(max(0, (cos(d) - cos(phi)) / (1 + cos(d)))); ce = sqrt(1 - se * se);
    for (let j = 0; j <= N; j++) { const a = TAU / 4 + (j - N / 2) * d, c = cos(a), s = sin(a), g0 = j & 1 ? -1 : 1; X[j] = ce * c; Y[j] = ce * s; Z[j] = g0 * se; MX[j] = -g0 * se * c; MY[j] = -g0 * se * s; }
    for (let j = 0; j < N; j++) { const x = Y[j] * Z[j + 1] - Z[j] * Y[j + 1], y = Z[j] * X[j + 1] - X[j] * Z[j + 1], z = X[j] * Y[j + 1] - Y[j] * X[j + 1], l = hypot(x, y, z); FX[j] = x / l; FY[j] = y / l; FZ[j] = z / l; }
    for (const q of leaf) { const P = q.P.array, V = q.V.array; for (let i = 0, o = 0; i < q.f.length; i++, o += 3) { const f = q.f[i], s = q.s[i], x = X[f] + (X[f + 1] - X[f]) * s, y = Y[f] + (Y[f + 1] - Y[f]) * s, z = Z[f] + (Z[f + 1] - Z[f]) * s, l = q.r[i] / hypot(x, y, z), sd = q.side[i], rim = abs(sd) > 1.5, e = (rim ? Math.sign(sd) * (q.r[i] < 0.9 ? -1 : 1) : sd) * 0.0014; const m = s === 0 || s === 1 ? f + s : -1; P[o] = ox + (x * l + (m < 0 ? FX[f] : MX[m]) * e) * K; P[o + 1] = oy + (y * l + (m < 0 ? FY[f] : MY[m]) * e) * K; P[o + 2] = oz + (z * l + (m < 0 ? FZ[f] : ce) * e) * K; if (rim) { const u = q.r[i] > 0.9 ? 1 : -1; V[o] = x * u; V[o + 1] = y * u; V[o + 2] = z * u; } else if (m >= 0) { V[o] = MX[m] * sd; V[o + 1] = MY[m] * sd; V[o + 2] = ce * sd; } else { V[o] = FX[f] * sd; V[o + 1] = FY[f] * sd; V[o + 2] = FZ[f] * sd; } } q.P.needsUpdate = q.V.needsUpdate = true; }
    { const q = rib, P = q.P.array, V = q.V.array; for (let i = 0, o = 0; i < q.f.length; i++, o += 3) { const f = q.f[i], a = TAU / 4 + (f + 0.5 - N / 2) * d, c = cos(a), s = sin(a), r = q.r[i], t = smooth(0.12, 0.42, r); let nx = FX[f] * t, ny = FY[f] * t, nz = 1 - t + FZ[f] * t; const e = hypot(nx, ny, nz); nx /= e; ny /= e; nz /= e; const lx = ny * 0 - nz * s, ly = nz * c - nx * 0, lz = nx * s - ny * c, l = q.l[i], h = q.h[i], u = (f / (N - 1) - 0.5) * STACK * (1 - t); P[o] = ox + (c * r + lx * l + nx * h) * K; P[o + 1] = oy + (s * r + ly * l + ny * h) * K; P[o + 2] = oz + (lz * l + nz * h + u) * K; V[o] = lx * q.a[i] + nx * q.c[i]; V[o + 1] = ly * q.a[i] + ny * q.c[i]; V[o + 2] = lz * q.a[i] + nz * q.c[i]; } q.P.needsUpdate = q.V.needsUpdate = true; }
    guards[0].rotation.z = (d - w) / 2; guards[1].rotation.z = (w - d) / 2;
  }
  let open = 1; fold(1); const breath = (t) => { const x = t % 9; return x < 4.6 ? 1 : x < 5.7 ? 1 - smooth(4.6, 5.7, x) : x < 6.2 ? 0 : x < 7 ? smooth(6.2, 6.9, x) * (1 + 0.02 * sin((x - 6.2) * 14)) : 1; };
  const api = it.api({ show: [-0.3, 0.42, 0.05], auto: false, act(k) { open = clamp(k); fold(open); }, update(tm) { fold(api && api.auto ? min(breath(tm), 1) : open); const a = min(tm, 1.5) * 0.045; t.node.rotation.z = a * sin(tm * 1.9); t.node.rotation.x = a * 0.7 * sin(tm * 1.4 + 1); } }); return api;
}

export function buildItem(T, id) { return { weather: umbrella, cinema: camera, kana: fan }[id](T); }
