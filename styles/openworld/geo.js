/* ==========================================================
   OPEN WORLD: a small modelling kit. Boxes, turned shapes, strokes and letters are collected
   into a few big meshes, one per piece of the city, so the whole town costs a handful of draw calls.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";

const col = new T.Color(), cache = {};
export const rgb = (c) => cache[c] || (cache[c] = (col.set(c), [col.r, col.g, col.b]));

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; this.i = []; this.m = new T.Matrix4(); this.v = new T.Vector3(); this.w = new T.Vector3(); }
  /* everything added after this call is moved and turned; yaw 0 looks to the south (+z) */
  at(x = 0, y = 0, z = 0, yaw = 0, s = 1) { this.m.makeRotationY(yaw).scale(this.v.set(s, s, s)).setPosition(x, y, z); return this; }
  vert(x, y, z, nx, ny, nz, u, v, c, g, k, sd) {
    const a = this.v.set(x, y, z).applyMatrix4(this.m), b = this.w.set(nx, ny, nz).transformDirection(this.m);
    this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.u.push(u, v); this.c.push(c[0], c[1], c[2], g); this.k.push(k, sd); return this.p.length / 3 - 1;
  }
  /* a → b → c → d counter-clockwise, seen from outside */
  quad(a, b, c, d, color, o = {}) {
    const C = rgb(color), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const U = o.uv || [0, 0, 1, 1], g = o.glow || 0, k = o.kind || 0, s = o.seed || 0, i = this.vert(...a, nx, ny, nz, U[0], U[1], C, g, k, s); this.vert(...b, nx, ny, nz, U[2], U[1], C, g, k, s); this.vert(...c, nx, ny, nz, U[2], U[3], C, g, k, s); this.vert(...d, nx, ny, nz, U[0], U[3], C, g, k, s);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  /* x, z: the middle, y: the bottom. o.side: kind of the walls (uv in metres), o.ends: another kind for the short walls */
  box(x, y, z, w, h, d, color, o = {}) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, s = o.side || o.kind || 0, longX = w >= d, k = (alongX) => (o.ends && alongX !== longX ? o.ends : s), q = (alongX) => ({ ...o, kind: k(alongX), uv: [0, 0, alongX ? w : d, h] });
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], color, q(true)); this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], color, q(true)); this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], color, q(false)); this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], color, q(false));
    if (!o.noTop) this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], o.top || color, { glow: o.glow, kind: o.topKind || 0, uv: [0, 0, w, d] }); if (o.bottom) this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], color, { glow: o.glow }); return this;
  }
  /* a turned shape: profile [[radius, height] …] from the bottom to the top */
  lathe(x, y, z, prof, seg, color, o = {}) {
    const C = rgb(color), g = o.glow || 0, k = o.kind || 0, s = o.seed || 0, y0 = prof[0][1], y1 = prof[prof.length - 1][1], row = [];
    prof.forEach(([r, h], j) => { const A = prof[Math.max(j - 1, 0)], B = prof[Math.min(j + 1, prof.length - 1)], dr = B[0] - A[0], dh = B[1] - A[1], l = Math.hypot(dr, dh) || 1, line = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2 + (o.turn || 0), cs = Math.cos(a), sn = Math.sin(a); line.push(this.vert(x + cs * r, y + h, z + sn * r, cs * dh / l, -dr / l, sn * dh / l, i / seg * (o.ribs || 1), o.metres ? h : (h - y0) / (y1 - y0 || 1), C, g, k, s)); } row.push(line); });
    for (let j = 0; j < row.length - 1; j++) for (let i = 0; i < seg; i++) { const a = row[j][i], b = row[j][i + 1], c = row[j + 1][i + 1], d = row[j + 1][i]; this.i.push(a, d, c, a, c, b); } return this;
  }
  cyl(x, y, z, r0, r1, h, seg, color, o = {}) { this.lathe(x, y, z, [[r0, 0], [r1, h]], seg, color, o); if (!o.open) this.lathe(x, y, z, [[r1, h], [0.001, h]], seg, color, { glow: o.glow }); return this; }
  /* a beam between two points */
  bar(a, b, r, color, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, D = [dx / l, dy / l, dz / l], P = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let X = [D[1] * P[2] - D[2] * P[1], D[2] * P[0] - D[0] * P[2], D[0] * P[1] - D[1] * P[0]]; const lx = Math.hypot(...X); X = X.map((v) => v / lx * r); const Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [X[0] * i + Y[0] * j, X[1] * i + Y[1] * j, X[2] * i + Y[2] * j]);
    for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; this.quad([a[0] + p[0], a[1] + p[1], a[2] + p[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]], color, { ...o, uv: [0, 0, r * 2, l] }); } return this;
  }
  /* a flat shape lying on the ground, points [[x, z] …] */
  flat(poly, y, color, o = {}) {
    const C = rgb(color), pts = poly.map(([x, z]) => new T.Vector2(x, z)), cw = T.ShapeUtils.isClockWise(pts); const f = T.ShapeUtils.triangulateShape(pts, []), i0 = poly.map(([x, z]) => this.vert(x, y, z, 0, 1, 0, x, z, C, o.glow || 0, o.kind || 0, 0));
    f.forEach(([a, b, c]) => { const A = poly[a], B = poly[b], D = poly[c], s = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); this.i.push(...(s > 0 ? [i0[a], i0[c], i0[b]] : [i0[a], i0[b], i0[c]])); });
    if (o.edge) poly.forEach((p, j) => { const q = poly[(j + 1) % poly.length], a = [p[0], y, p[1]], b = [q[0], y, q[1]], c = [q[0], y - o.edge, q[1]], d = [p[0], y - o.edge, p[1]]; cw ? this.quad(a, b, c, d, o.edgeColor || color) : this.quad(b, a, d, c, o.edgeColor || color); }); return this;
  }
  /* a thick line standing upright: letters and tubes. pts [[x, y] …], t: thickness, d: depth */
  stroke(pts, t, d, color, o = {}) {
    const n = pts.length, closed = o.closed, L = [], R = [];
    for (let i = 0; i < n; i++) { const p = pts[i], a = pts[i - 1] || (closed ? pts[n - 1] : null), b = pts[i + 1] || (closed ? pts[0] : null), d1 = a ? [p[0] - a[0], p[1] - a[1]] : [b[0] - p[0], b[1] - p[1]], d2 = b ? [b[0] - p[0], b[1] - p[1]] : d1, l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(...m) || 1; m = [m[0] / ml, m[1] / ml]; const k = t / 2 / Math.max(m[0] * n1[0] + m[1] * n1[1], 0.4); L.push([p[0] + m[0] * k, p[1] + m[1] * k]); R.push([p[0] - m[0] * k, p[1] - m[1] * k]); }
    const s = o.sideColor || color, q = { kind: o.kind, seed: o.seed, glow: o.glow, uv: [-1, 0, 1, 1] };
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n, a = R[i], b = L[i], c = L[j], e = R[j]; this.quad([b[0], b[1], d], [a[0], a[1], d], [e[0], e[1], d], [c[0], c[1], d], color, q); this.quad([a[0], a[1], 0], [e[0], e[1], 0], [e[0], e[1], d], [a[0], a[1], d], s); this.quad([c[0], c[1], 0], [b[0], b[1], 0], [b[0], b[1], d], [c[0], c[1], d], s); if (o.back) this.quad([a[0], a[1], 0], [b[0], b[1], 0], [c[0], c[1], 0], [e[0], e[1], 0], s); } return this;
  }
  build() {
    const g = new T.BufferGeometry(), n8 = new Int8Array(this.n.length / 3 * 4), c8 = new Uint8Array(this.c.length); for (let i = 0, j = 0; i < this.n.length; i += 3, j += 4) { n8[j] = this.n[i] * 127; n8[j + 1] = this.n[i + 1] * 127; n8[j + 2] = this.n[i + 2] * 127; } this.c.forEach((v, i) => { c8[i] = Math.max(0, Math.min(255, v * 255)); });
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.BufferAttribute(n8, 4, true)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2)); g.setAttribute("aCol", new T.BufferAttribute(c8, 4, true)); g.setAttribute("aK", new T.Float32BufferAttribute(this.k, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

/* roof letters, drawn on a grid 4 wide and 6 high */
export const GLYPH = {
  S: [[[4, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  A: [[[0, 0], [0, 4.6], [1.4, 6], [2.6, 6], [4, 4.6], [4, 0]], [[0, 2.3], [4, 2.3]]], R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[2, 3], [4, 1], [4, 0]]],
  I: [[[0, 0], [0, 6]]], Y: [[[0, 6], [0, 4], [1, 3], [3, 3], [4, 4], [4, 6]], [[2, 3], [2, 0]]], O: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0]]],
};
export function word(g, text, size, color, side) {
  const s = size / 6, t = 1.12 * s, w = [...text].map((c) => (c === "I" ? 0 : 4) * s), gap = 2.25 * s, all = w.reduce((a, b) => a + b, 0) + gap * (text.length - 1); let x = -all / 2;
  [...text].forEach((c, i) => { GLYPH[c].forEach((p) => g.stroke(p.map(([a, b]) => [x + a * s, b * s]), t, 0.9 * s, color, { kind: 12, seed: i, sideColor: side, closed: c === "O", back: true })); x += w[i] + gap; }); return all;
}

/* a car body pulled over cross-sections: z, half width, bottom, shoulder, top */
export function carGeo(hero) {
  const P = [], N = [], A = [], I = [], put = (x, y, z, k) => (P.push(x, y, z), A.push(k), P.length / 3 - 1);
  const loft = (rows, k) => { const n = rows[0].length, id = rows.map((r) => r.map((v) => put(v[0], v[1], v[2], k))); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = id[i][j], b = id[i][j + 1], c = id[i + 1][j + 1], d = id[i + 1][j]; I.push(a, b, c, a, c, d); } for (const [r, fl] of [[0, 0], [rows.length - 1, 1]]) for (let j = 1; j < n - 1; j++) I.push(...(fl ? [id[r][0], id[r][j], id[r][j + 1]] : [id[r][0], id[r][j + 1], id[r][j]])); };
  const mirror = (h) => [...h.map(([x, y, z]) => [-x, y, z]).reverse(), ...h.slice(1)]; // left → right over the top; h starts at the middle of the roof
  const S = hero ? [[2.27, 0.70, 0.30, 0.47, 0.53], [2.2, 0.80, 0.24, 0.51, 0.59], [2.05, 0.87, 0.18, 0.55, 0.65], [1.8, 0.92, 0.16, 0.60, 0.71], [1.36, 0.95, 0.15, 0.68, 0.79], [0.9, 0.935, 0.15, 0.71, 0.86], [0.4, 0.92, 0.15, 0.73, 0.91], [-0.2, 0.92, 0.15, 0.755, 0.92], [-0.8, 0.945, 0.15, 0.80, 0.925], [-1.38, 0.98, 0.15, 0.86, 0.94], [-1.8, 0.955, 0.20, 0.87, 0.96], [-2.05, 0.90, 0.28, 0.85, 0.985], [-2.18, 0.85, 0.36, 0.83, 0.95]]
    : [[2.2, 0.72, 0.30, 0.62, 0.70], [1.95, 0.84, 0.22, 0.72, 0.84], [1.1, 0.88, 0.2, 0.80, 0.95], [-0.9, 0.88, 0.2, 0.84, 0.98], [-1.9, 0.86, 0.22, 0.86, 1.0], [-2.2, 0.76, 0.34, 0.80, 0.94]];
  loft(S.map(([z, w, b, s, t]) => mirror(hero ? [[0, t + 0.02, z], [w * 0.38, t + 0.008, z], [w * 0.7, t - 0.03, z], [w * 0.92, s + 0.035, z], [w * 0.985, s - 0.05, z], [w, b + (s - b) * 0.45, z], [w * 0.97, b + 0.07, z], [w * 0.86, b, z]] : [[0, t + 0.02, z], [w * 0.7, t, z], [w * 0.97, s, z], [w, b + 0.1, z], [w * 0.85, b, z]])), 0);
  const C = hero ? [[1.05, 0.60, 0.83, 0.86], [0.62, 0.70, 0.88, 1.05], [0.2, 0.715, 0.90, 1.185], [-0.3, 0.71, 0.91, 1.235], [-0.8, 0.69, 0.92, 1.20], [-1.3, 0.62, 0.93, 1.08], [-1.85, 0.50, 0.94, 0.965]] : [[1.0, 0.66, 0.92, 0.95], [0.35, 0.72, 0.94, 1.40], [-0.9, 0.72, 0.96, 1.44], [-1.65, 0.66, 0.97, 1.02]];
  loft(C.map(([z, w, y0, y1]) => mirror([[0, y1 + 0.015, z], [w * 0.55, y1, z], [w * 0.80, y0 + (y1 - y0) * 0.86, z], [w * 0.95, y0 + (y1 - y0) * 0.42, z], [w * 1.06, y0 - 0.05, z]])), 1);
  const quad = (a, b, c, d, k) => { const i = put(...a, k); put(...b, k); put(...c, k); put(...d, k); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  if (!hero) { for (const s of [-1, 1]) { const f = (x0, x1, y0, y1, z, k) => (z > 0 ? quad([s * x0, y0, z], [s * x1, y0, z], [s * x1, y1, z], [s * x0, y1, z], k) : quad([s * x1, y0, z], [s * x0, y0, z], [s * x0, y1, z], [s * x1, y1, z], k)); f(0.42, 0.74, 0.52, 0.66, 2.215, 3); f(0.42, 0.76, 0.62, 0.78, -2.215, 4);
    for (const z of [1.32, -1.35]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283, x = s * 0.9, c = put(x, 0.32, z, 2), d = put(x, 0.32 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32, 2), e = put(x, 0.32 + Math.sin(b) * 0.32, z + Math.cos(b) * 0.32, 2); I.push(c, d, e, c, e, d); } } }
  else { for (const s of [-1, 1]) { quad([s * 0.72, 0.87, 0.62], [s * 1.02, 0.90, 0.60], [s * 1.02, 1.02, 0.60], [s * 0.74, 0.99, 0.62], 0); quad([s * 1.02, 0.90, 0.60], [s * 0.72, 0.87, 0.62], [s * 0.74, 0.99, 0.62], [s * 1.02, 1.02, 0.60], 5); } quad([-0.8, 1.02, -2.28], [0.8, 1.02, -2.28], [0.8, 1.0, -1.98], [-0.8, 1.0, -1.98], 0); quad([-0.8, 1.0, -1.98], [0.8, 1.0, -1.98], [0.8, 1.02, -2.28], [-0.8, 1.02, -2.28], 5); quad([0.66, 0.17, 2.1], [-0.66, 0.17, 2.1], [-0.66, 0.17, -2.0], [0.66, 0.17, -2.0], 5); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aP", new T.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function wheelGeo() {
  const g = new T.CylinderGeometry(0.335, 0.335, 0.24, 28, 1); g.rotateZ(Math.PI / 2); g.setAttribute("aP", new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(2), 1)); return g;
}
export function treeGeo() {
  const parts = [], seedAt = (i) => Math.abs(Math.sin(i * 91.7) * 437.5) % 1; const trunk = new T.CylinderGeometry(0.14, 0.26, 3.6, 5, 1, true); trunk.translate(0, 1.7, 0); parts.push([trunk.toNonIndexed(), 0]);
  [[0.1, 5.2, 0, 1.95, 1.7], [1.35, 4.0, 0.75, 1.5, 1.15], [-1.15, 4.2, -0.9, 1.6, 1.25], [-0.5, 3.7, 1.35, 1.35, 1.05]].forEach(([x, y, z, r, ry], b) => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, n = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 0.78 + 0.42 * seedAt(Math.round(X * 7) * 3 + Math.round(Y * 7) * 11 + Math.round(Z * 7) * 29 + b); p.setXYZ(i, x + X * r * k, y + Y * ry * k, z + Z * r * k); const l = Math.hypot(X, Y + 0.12, Z); n[i * 3] = X / l; n[i * 3 + 1] = (Y + 0.12) / l; n[i * 3 + 2] = Z / l; } g.setAttribute("normal", new T.BufferAttribute(n, 3)); parts.push([g, 1]); });
  const n = parts.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n); let o = 0; for (const [g, k] of parts) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); A.fill(k, o, o + g.attributes.position.count); o += g.attributes.position.count; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("aT", new T.BufferAttribute(A, 1)); return g;
}
/* the eight-pointed star as a solid body */
export function starGeo() { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.765 : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } const g = new T.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelOffset: -0.16, bevelSegments: 1 }); g.translate(0, 0, -0.09); return g; }
