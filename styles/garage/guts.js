/* ==========================================================
   GARAGE: everything under the skin of the car, modelled by code.

   const guts = buildGuts(THREE)          // or buildGuts(THREE, { paint: "#e4512b", detail: 1 })
   for (const g of Object.values(guts.parts)) car.add(g)
   guts.explode(k)                        // 0 assembled … 1 fully apart, or move the groups yourself:
                                          // g.position = g.userData.home + g.userData.out * k
   guts.update(t, rpm)                    // seconds and engine speed: belts, pulleys, propeller shaft. No allocations
   guts.paint.set("#2b6cff")              // THREE.Color of every painted cover, spring, caliper and stitch
   guts.roll = angle                      // optional: turn of the wheels in radians, the discs and the shafts follow

   Metres, +x forward, +y up, +z right, zero on the floor midway between the axles.
   userData of a part: out, home (Vector3), box (Box3, local, for quick picking), mat (its own material: emissive and
   color may be changed freely, the program is shared), family (engine, drive, suspension, brakes, exhaust, cooling, fuel, electric, ecu, floor, cabin),
   sub (only the engine: smaller groups with their own out and home; explode() opens them too).

   One draw call per mesh: colour, roughness, metal and the kind of surface live in the vertices, the pattern
   (casting grain, turned metal, braid, carbon, leather, fins) is drawn by one shader patched into MeshStandardMaterial.
   ========================================================== */

/* ---------- surfaces ---------- */
const PLAIN = 0, CAST = 1, BRUSH = 2, BRAID = 3, CARBON = 4, LEATHER = 5, FINS = 6, BELT = 7, ATLAS = 8, PAINT = 9, DISC = 10, GLOW = 11, THREAD = 12;
const surf = (hex, r, m, k = PLAIN, q = 0) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return Math.sqrt(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255; }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255), r * 255, m * 255, k, q * 255]; };
const M = {
  cast: surf("#a3a5a8", 0.46, 0.92, CAST, 0.55), castFine: surf("#b4b6b9", 0.36, 0.95, CAST, 0.25), magnesium: surf("#7f8186", 0.46, 0.85, CAST, 0.6), iron: surf("#4b4946", 0.6, 0.8, CAST, 0.8),
  alu: surf("#d9dbde", 0.24, 1, BRUSH, 0.5), steel: surf("#b2b4b8", 0.27, 1, BRUSH, 0.4), chrome: surf("#eceef0", 0.09, 1), zinc: surf("#c4c1b7", 0.33, 1), gun: surf("#3a3c40", 0.36, 0.95, BRUSH, 0.4),
  bolt: surf("#303237", 0.38, 0.85), black: surf("#26282c", 0.48, 0, CAST, 0.3), gloss: surf("#0c0d0f", 0.16, 0), satin: surf("#34363b", 0.4, 0.3, CAST, 0.18), rubber: surf("#1f1f22", 0.74, 0, CAST, 0.2), hose: surf("#1b1c1f", 0.42, 0),
  braid: surf("#b4b7bc", 0.34, 1, BRAID), carbon: surf("#23262b", 0.24, 0.1, CARBON), leather: surf("#33353a", 0.5, 0, LEATHER, 0), suede: surf("#686a70", 0.9, 0, LEATHER, 1), belt: surf("#1b1c1f", 0.62, 0, BELT),
  fins: surf("#8d9196", 0.46, 0.95, FINS), paint: surf("#ffffff", 0.3, 0, PAINT, 0), wrinkle: surf("#e6e6e6", 0.44, 0, PAINT, 1), inox: surf("#c3bcb2", 0.25, 1, BRUSH, 0.25), disc: surf("#c2c4c7", 0.26, 1, DISC), dark: surf("#050506", 0.95, 0),
  copper: surf("#c97a45", 0.3, 1), gold: surf("#e2b35a", 0.24, 1), chip: surf("#141518", 0.48, 0, CAST, 0.12), thread: surf("#bfc1c4", 0.3, 1, THREAD, 0.2), ecoat: surf("#767a80", 0.42, 0.3, CAST, 0.1), foil: surf("#c9ccd0", 0.3, 1, CAST, 1),
  white: surf("#e9e9e6", 0.45, 0), red: surf("#b3261c", 0.45, 0), blue: surf("#2a55b8", 0.45, 0), yellow: surf("#d9a514", 0.45, 0), green: surf("#2f8a4a", 0.45, 0), orange: surf("#d2691e", 0.45, 0), atlas: surf("#ffffff", 0.4, 0, ATLAS, 0), screen: surf("#ffffff", 0.12, 0, ATLAS, 1), led: surf("#7dffb0", 0.3, 0, GLOW, 1), pad: surf("#4a4239", 0.9, 0.2, CAST, 0.9),
};

/* ---------- frames: columns X, Y, Z and the origin ---------- */
const PI = Math.PI, TAU = PI * 2, { sin, cos, hypot, min, max, abs, round, floor, ceil, sqrt, atan2, acos } = Math;
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const mul = (a, b) => { const r = new Array(12); for (let c = 0; c < 4; c++) { const x = b[c * 3], y = b[c * 3 + 1], z = b[c * 3 + 2]; for (let j = 0; j < 3; j++) r[c * 3 + j] = a[j] * x + a[3 + j] * y + a[6 + j] * z + (c === 3 ? a[9 + j] : 0); } return r; };
const mv = (x, y, z, s = 1) => [s, 0, 0, 0, s, 0, 0, 0, s, x, y, z];
const rx = (a, x = 0, y = 0, z = 0) => [1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a), x, y, z];
const ry = (a, x = 0, y = 0, z = 0) => [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a), x, y, z];
const rz = (a, x = 0, y = 0, z = 0) => [cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1, x, y, z];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], sstep = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* local Y looks along d, the origin is p, s scales */
const aim = (p, d, s = 1, hint) => { const Y = unit(d); let X = cross(Y, hint || (abs(Y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); X = unit(X); const Z = cross(X, Y); return [X[0] * s, X[1] * s, X[2] * s, Y[0] * s, Y[1] * s, Y[2] * s, Z[0] * s, Z[1] * s, Z[2] * s, p[0], p[1], p[2]]; };
/* a drawing in the plane (z, y), pulled along x */
const SX = (x = 0, y = 0, z = 0) => [0, 0, 1, 0, 1, 0, -1, 0, 0, x, y, z];
/* a drawing in the plane (x, z), pulled along y */
const SY = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, -1, 0, x, y, z];

/* ---------- outlines and paths ---------- */
/* rounds the corners of a closed outline; a point may carry its own radius: [x, y, r] */
const fillet = (pts, r, n = 2) => { const out = [], N = pts.length; for (let i = 0; i < N; i++) { const p = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], R = p[2] === undefined ? r : p[2]; let ux = a[0] - p[0], uy = a[1] - p[1], vx = b[0] - p[0], vy = b[1] - p[1]; const lu = hypot(ux, uy), lv = hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv; const t = min(R, lu * 0.48, lv * 0.48); if (t < 1e-5 || ux * vx + uy * vy < -0.995) { out.push([p[0], p[1]]); continue; } for (let j = 0; j <= n; j++) { const s = j / n, q = 1 - s; out.push([p[0] + ux * t * q * q + vx * t * s * s, p[1] + uy * t * q * q + vy * t * s * s]); } } return out; };
const rr = (x0, x1, y0, y1, r, n = 3) => fillet([[x1, y0], [x1, y1], [x0, y1], [x0, y0]], r * 1.25, n);
const circle = (r, n, x = 0, y = 0, a = 0) => Array.from({ length: n }, (_, i) => [x + cos(a + i / n * TAU) * r, y + sin(a + i / n * TAU) * r]);
const arc = (r, a0, a1, n, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [x + cos(a) * r, y + sin(a) * r]; });
const mirror = (half) => [...half, ...half.map(([x, y, r]) => (r === undefined ? [-x, y] : [-x, y, r])).reverse()];
/* a pipe with round bends of radius R through hard corners */
const bend = (pts, R, n = 5) => { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = sub(pts[i - 1], p), b = sub(pts[i + 1], p), la = hypot(...a), lb = hypot(...b), u = unit(a), v = unit(b), ph = acos(max(-1, min(1, dot(u, v)))); if (ph > 3.08) { out.push(p); continue; } const t = min(R / Math.tan(ph / 2), la * 0.49, lb * 0.49), q = t * Math.tan(ph / 2), c = add(p, unit(add(u, v)), q / sin(ph / 2)), A = sub(add(p, u, t), c), B = sub(add(p, v, t), c), w = PI - ph, sw = sin(w) || 1; for (let j = 0; j <= n; j++) { const s = j / n, k0 = sin((1 - s) * w) / sw, k1 = sin(s * w) / sw; out.push([c[0] + A[0] * k0 + B[0] * k1, c[1] + A[1] * k0 + B[1] * k1, c[2] + A[2] * k0 + B[2] * k1]); } } out.push(pts[pts.length - 1]); return out; };
/* a soft line through all points, for hoses and wires */
const spline = (pts, n = 6) => { const out = [], N = pts.length; for (let i = 0; i < N - 1; i++) { const b = pts[i], c = pts[i + 1], a = pts[i - 1] || b.map((v, q) => 2 * v - c[q]), d = pts[i + 2] || c.map((v, q) => 2 * v - b[q]); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } out.push(pts[N - 1]); return out; };
/* the frame at a part s (0 … 1) of a path, Y runs along it */
const along = (path, s, k = 1) => { const f = s * (path.length - 1), i = min(floor(f), path.length - 2); return aim(mix3(path[i], path[i + 1], f - i), sub(path[i + 1], path[i]), k); };

/* no more segments than the eye can tell: the chord may leave the circle by 1.7 mm, a third of a pixel */
let lite = false; // built-in graphics: rounder steps, no soft edges on small boxes
const segs = (n, R, part = 1) => max(part < 1 ? 2 : lite ? 5 : 6, min(n, ceil(PI / acos(max(0.2, 1 - (lite ? 0.0045 : 0.0017) / max(R, 1e-4))) * part)));
/* drops the points of a path where it runs straight */
const thin = (p, turn, far = 9) => { const out = [p[0]]; let d = null, l = 0; for (let i = 1; i < p.length - 1; i++) { const a = unit(sub(p[i + 1], p[i])), b = d || unit(sub(p[i], p[i - 1])); l += hypot(...sub(p[i], p[i - 1])); if (!d) d = b; if (dot(a, d) < turn || l > far) { out.push(p[i]); d = a; l = 0; } } out.push(p[p.length - 1]); return out; };

/* ---------- the modelling kit ---------- */
class Kit {
  constructor() { const c = this.cap = 90000; this.P = new Float32Array(c * 3); this.N = new Int16Array(c * 4); this.U = new Float32Array(c * 2); this.C = new Uint8Array(c * 4); this.S = new Uint8Array(c * 4); this.I = new Uint32Array(c * 6); this.st = []; this.reset(); }
  reset() { this.n = 0; this.t = 0; this.f = ID; this.st.length = 0; this.m = M.cast; return this; }
  use(m, shade) { this.m = shade === undefined ? m : [m[0] * shade, m[1] * shade, m[2] * shade, m[3], m[4], m[5], m[6]]; return this; }
  /* a frame inside the pushed one */
  at(f) { const s = this.st; this.f = s.length ? mul(s[s.length - 1], f) : f; return this; }
  push(f) { const s = this.st; s.push(s.length ? mul(s[s.length - 1], f) : f); this.f = s[s.length - 1]; return this; }
  pop() { this.st.pop(); this.f = this.st.length ? this.st[this.st.length - 1] : ID; return this; }
  v(x, y, z, a, b, c, u, w) {
    const f = this.f, i = this.n++, j = i * 3, q = i * 4, m = this.m, P = this.P, N = this.N, C = this.C, S = this.S;
    P[j] = f[0] * x + f[3] * y + f[6] * z + f[9]; P[j + 1] = f[1] * x + f[4] * y + f[7] * z + f[10]; P[j + 2] = f[2] * x + f[5] * y + f[8] * z + f[11];
    const p = f[0] * a + f[3] * b + f[6] * c, r = f[1] * a + f[4] * b + f[7] * c, s = f[2] * a + f[5] * b + f[8] * c, l = 32767 / (sqrt(p * p + r * r + s * s) || 1); N[q] = p * l; N[q + 1] = r * l; N[q + 2] = s * l;
    this.U[i * 2] = u; this.U[i * 2 + 1] = w; C[q] = m[0]; C[q + 1] = m[1]; C[q + 2] = m[2]; C[q + 3] = 255; S[q] = m[3]; S[q + 1] = m[4]; S[q + 2] = m[5]; S[q + 3] = m[6]; return i;
  }
  /* the winding always follows the normals, so mirrored frames are fine; empty triangles are dropped */
  tri(a, b, c) {
    const P = this.P, N = this.N, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-17) return; const s = x * (N[a * 4] + N[b * 4] + N[c * 4]) + y * (N[a * 4 + 1] + N[b * 4 + 1] + N[c * 4 + 1]) + z * (N[a * 4 + 2] + N[b * 4 + 2] + N[c * 4 + 2]), t = this.t; this.I[t] = a; if (s < 0) { this.I[t + 1] = c; this.I[t + 2] = b; } else { this.I[t + 1] = b; this.I[t + 2] = c; } this.t = t + 3;
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /* a box with soft edges: the bevel blends the normals of the faces */
  box(w, h, d, b = 0.003) {
    w /= 2; h /= 2; d /= 2; b = b < 0.00085 || lite && max(w, h, d) < 0.05 ? 0 : min(b, w * 0.9, h * 0.9, d * 0.9); const q = [];
    for (let i = 0; i < 8; i++) { const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1; q.push(this.v(x * w, y * (h - b), z * (d - b), x, 0, 0, z * d, y * h), this.v(x * (w - b), y * h, z * (d - b), 0, y, 0, x * w, z * d), this.v(x * (w - b), y * (h - b), z * d, 0, 0, z, x * w, y * h)); }
    const V = (i, a) => q[i * 3 + a]; for (let s = 0; s < 2; s++) { this.quad(V(s, 0), V(s + 2, 0), V(s + 6, 0), V(s + 4, 0)); this.quad(V(s * 2, 1), V(s * 2 + 1, 1), V(s * 2 + 5, 1), V(s * 2 + 4, 1)); this.quad(V(s * 4, 2), V(s * 4 + 1, 2), V(s * 4 + 3, 2), V(s * 4 + 2, 2)); } if (!b) return this;
    for (let s = 0; s < 2; s++) for (let r = 0; r < 2; r++) { let a = s * 2 + r * 4; this.quad(V(a, 1), V(a + 1, 1), V(a + 1, 2), V(a, 2)); a = s + r * 4; this.quad(V(a, 0), V(a + 2, 0), V(a + 2, 2), V(a, 2)); a = s + r * 2; this.quad(V(a, 0), V(a + 4, 0), V(a + 4, 1), V(a, 1)); }
    for (let i = 0; i < 8; i++) this.tri(V(i, 0), V(i, 1), V(i, 2)); return this;
  }
  /* an outline in the plane (x, y) with thickness h along z; o.holes; the far side is flat, o.back: true softens it too, o.back: false leaves it out */
  plate(pts, h, b = 0.003, o = {}) {
    const Z = h / 2; b = min(b, Z * 0.95); const face = [], flat = [], loops = [pts, ...(o.holes || [])];
    loops.forEach((L, li) => {
      let ar = 0; const n = L.length; for (let i = 0; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; } if ((ar > 0) !== (li === 0)) L = [...L].reverse();
      const E = L.map((p, i) => { const q = L[(i + 1) % n], x = q[1] - p[1], y = p[0] - q[0], l = hypot(x, y) || 1; return [x / l, y / l, l]; }), ins = []; let s = 0;
      for (let i = 0; i < n; i++) { const a = E[(i + n - 1) % n], c = E[i]; let mx = a[0] + c[0], my = a[1] + c[1]; const l = hypot(mx, my) || 1; mx /= l; my /= l; const k = b / max(mx * a[0] + my * a[1], 0.35); ins.push([L[i][0] - mx * k, L[i][1] - my * k]); }
      const nrm = (i, e) => { const a = E[(i + n - 1) % n], c = E[i % n]; if (a[0] * c[0] + a[1] * c[1] > 0.68) { const x = a[0] + c[0], y = a[1] + c[1], l = hypot(x, y); return [x / l, y / l]; } return e; };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = E[i], p = L[i], q = L[j], np = nrm(i, e), nq = nrm(j, e), s1 = s + e[2], r = []; for (const [pt, nn, u, IN] of [[p, np, s, ins[i]], [q, nq, s1, ins[j]]]) r.push(this.v(IN[0], IN[1], Z, 0, 0, 1, u, Z), this.v(pt[0], pt[1], Z - b, nn[0], nn[1], 0, u, Z - b), this.v(pt[0], pt[1], o.back ? b - Z : -Z, nn[0], nn[1], 0, u, -Z), o.back ? this.v(IN[0], IN[1], -Z, 0, 0, -1, u, -Z) : 0); this.quad(r[0], r[4], r[5], r[1]); this.quad(r[1], r[5], r[6], r[2]); if (o.back) this.quad(r[2], r[6], r[7], r[3]); s = s1; }
      face.push(ins); flat.push(o.back ? ins : L);
    });
    const V2 = (L) => L.map((p) => new Kit.T.Vector2(p[0], p[1])), cont = V2(face[0]), holes = face.slice(1).map(V2), F = Kit.T.ShapeUtils.triangulateShape(cont, holes), all = [face.flat(), flat.flat()];
    for (const s of o.back === false ? [1] : [1, -1]) { const i0 = this.n; for (const p of all[s > 0 ? 0 : 1]) this.v(p[0], p[1], Z * s, 0, 0, s, p[0], p[1]); for (const f of F) this.tri(i0 + f[0], i0 + f[1], i0 + f[2]); } return this;
  }
  /* a turned shape around local Y: [[radius, height] …]. Corners sharper than 40 degrees stay crisp. Set o.disc for the brake surface */
  lathe(prof, seg = 24, o = {}) {
    const a0 = o.a0 || 0, a1 = o.a1 === undefined ? TAU : o.a1, n = prof.length, dir = []; let len = 0; if (!this.unit) { let R = 0; for (const p of prof) R = max(R, p[0]); seg = segs(seg, R, (a1 - a0) / TAU); }
    const cs = [], sn = []; for (let i = 0; i <= seg; i++) { const a = mix(a0, a1, i / seg); cs.push(cos(a)); sn.push(sin(a)); }
    for (let j = 0; j < n - 1; j++) { const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = hypot(dr, dy) || 1; dir.push([dy / l, -dr / l, l]); }
    const nm = (j, e) => { const a = dir[j - 1], b = dir[j]; if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.77) return e; const x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y); return [x / l, y / l]; };
    const row = (p, e, v) => { const i0 = this.n, R = p[0]; for (let i = 0; i <= seg; i++) this.v(cs[i] * R, p[1], sn[i] * R, cs[i] * e[0], e[1], sn[i] * e[0], o.disc ? i / seg * TAU : i / seg * (o.un || TAU * max(R, 0.02)), o.disc ? R : v); return i0; };
    let last = null, lastN = null; for (let j = 0; j < n - 1; j++) { const e = dir[j], A = nm(j, e), B = nm(j + 1, e), ia = last !== null && lastN[0] === A[0] && lastN[1] === A[1] ? last : row(prof[j], A, len); len += e[2]; const ib = row(prof[j + 1], B, len); for (let i = 0; i < seg; i++) this.quad(ia + i, ia + i + 1, ib + i + 1, ib + i); last = ib; lastN = B; } return this;
  }
  /* a pipe along a dense path. r: number or f(s), o.cap closes the ends, o.bore leaves them hollow, o.tint(s): colour per ring, o.cell: size of the braid */
  tube(path, r, seg = 8, o = {}) {
    if (typeof r === "number" && !o.closed && path.length > 3) path = thin(path, r > 0.02 ? 0.985 : 0.965, o.tint ? 0.05 : 9); if (!this.unit) seg = segs(seg, typeof r === "number" ? r : r(0.5, 0)); const n = path.length, T = []; let len = 0, all = 0; for (let i = 1; i < n; i++) all += hypot(...sub(path[i], path[i - 1]));
    for (let i = 0; i < n; i++) T.push(unit(o.closed ? sub(path[(i + 1) % (n - 1)], path[(i + n - 2) % (n - 1)]) : sub(path[min(i + 1, n - 1)], path[max(i - 1, 0)])));
    let X = unit(cross(T[0], abs(T[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), prev = -1; const base = this.m, ends = [];
    for (let i = 0; i < n; i++) {
      if (i) { len += hypot(...sub(path[i], path[i - 1])); X = unit(add(X, T[i], -dot(X, T[i]))); } const Y = cross(T[i], X), s = len / (all || 1), R = typeof r === "function" ? r(s, len) : r, p = path[i], i0 = this.n; if (o.tint) this.m = o.tint(s, base);
      const cells = o.cell ? round(TAU * R / o.cell) : 0; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = cos(a), d = sin(a), x = X[0] * c + Y[0] * d, y = X[1] * c + Y[1] * d, z = X[2] * c + Y[2] * d; this.v(p[0] + x * R, p[1] + y * R, p[2] + z * R, x, y, z, o.cell ? j / seg * cells : a * R, o.cell ? len / o.cell : len); }
      if (prev >= 0) for (let j = 0; j < seg; j++) this.quad(prev + j, prev + j + 1, i0 + j + 1, i0 + j); prev = i0; if ((o.cap || o.bore) && (i === 0 || i === n - 1)) ends.push([p, T[i], X, Y, R, i ? 1 : -1]);
    }
    if (o.bore) { for (const [p, t, x, y, R, s] of ends) { const w = (q, m, f) => { if (m) this.m = m; const i0 = this.n; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, u = cos(a) * R * q, h = sin(a) * R * q; this.v(p[0] + x[0] * u + y[0] * h - t[0] * s * f, p[1] + x[1] * u + y[1] * h - t[1] * s * f, p[2] + x[2] * u + y[2] * h - t[2] * s * f, t[0] * s, t[1] * s, t[2] * s, u, h); } return i0; }, a = w(1, base, 0), b = w(0.8, null, 0), c = w(0.8, M.dark, 0), d = this.v(p[0], p[1], p[2], t[0] * s, t[1] * s, t[2] * s, 0, 0); for (let j = 0; j < seg; j++) { this.quad(a + j, a + j + 1, b + j + 1, b + j); this.tri(d, c + j, c + j + 1); } } ends.length = 0; }
    for (const [p, t, x, y, R, s] of ends) { const c = this.v(p[0], p[1], p[2], t[0] * s, t[1] * s, t[2] * s, 0, 0); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, u = cos(a) * R, w = sin(a) * R; this.v(p[0] + x[0] * u + y[0] * w, p[1] + x[1] * u + y[1] * w, p[2] + x[2] * u + y[2] * w, t[0] * s, t[1] * s, t[2] * s, u, w); if (j) this.tri(c, c + j, c + j + 1); } } this.m = base; return this;
  }
  /* a skin over rings of points. The same ring twice in a row makes a hard edge there. o.cap closes both ends, o.open: rings are not closed */
  loft(rings, o = {}) {
    const n = rings.length, m = rings[0].length, w = o.open ? m : m + 1, g = (r, j) => (o.open ? r[max(0, min(m - 1, j))] : r[(j + m) % m]); let prev = -1, vl = 0; const sg = o.flip ? -1 : 1;
    let cx = 0, cy = 0, cz = 0; for (const r of rings) for (const p of r) { cx += p[0]; cy += p[1]; cz += p[2]; }
    const A = rings[n >> 1], B = rings[(n >> 1) - 1] || rings[0], q = m >> 2, e1 = sub(g(A, q + 1), g(A, q - 1)), e2 = sub(A[q], B[q]); let c0 = [0, 0, 0]; for (const p of A) c0 = add(c0, p, 1 / m); const out = o.open ? sg : (dot(cross(e1, e2), sub(A[q], c0)) >= 0 ? 1 : -1) * sg;
    for (let i = 0; i < n; i++) {
      const R = rings[i], cut = i > 0 && rings[i - 1] === R, a = i > 0 && !cut ? rings[i - 1] : R, b = i < n - 1 && rings[i + 1] !== R ? rings[i + 1] : R, i0 = this.n; if (i > 0) vl += hypot(...sub(R[q], rings[i - 1][q])); let ul = 0;
      for (let j = 0; j < w; j++) { const p = g(R, j), u = sub(g(R, j + 1), g(R, j - 1)); let t = sub(g(b, j), g(a, j)); if (dot(t, t) < 1e-14) t = sub(g(b, j + q), g(a, j + q)); const N = unit(cross(u, t)); if (j) ul += hypot(...sub(p, g(R, j - 1))); this.v(p[0], p[1], p[2], N[0] * out, N[1] * out, N[2] * out, ul, vl); }
      if (prev >= 0 && !cut) for (let j = 0; j < w - 1; j++) this.quad(prev + j, prev + j + 1, i0 + j + 1, i0 + j); prev = i0;
    }
    if (o.cap) for (const [R, S] of [[rings[0], rings[1] === rings[0] ? rings[2] : rings[1]], [rings[n - 1], rings[n - 2] === rings[n - 1] ? rings[n - 3] : rings[n - 2]]]) { let c = [0, 0, 0], d = [0, 0, 0]; for (let j = 0; j < m; j++) { c = add(c, R[j], 1 / m); d = add(d, S[j], 1 / m); } let N = unit(cross(sub(R[q], R[0]), sub(R[2 * q], R[q]))); if (dot(N, sub(c, d)) < 0) N = [-N[0], -N[1], -N[2]]; const i0 = this.v(c[0], c[1], c[2], ...N, 0, 0); for (let j = 0; j <= m; j++) { const p = R[j % m]; this.v(p[0], p[1], p[2], ...N, p[0], p[1] + p[2]); if (j) this.tri(i0, i0 + j, i0 + j + 1); } } return this;
  }
  /* rounded boxes strung along an axis: stations [x, z0, z1, y0, y1, r], ends closed with a soft edge b */
  hull(st, o = {}) { const n = o.n || 3, b = o.b === undefined ? 0.006 : o.b, ring = (s, d = 0, x = s[0]) => rr(s[1] + d, s[2] - d, s[3] + d, s[4] - d, max(s[5] - d * 0.5, 0.001), n).map(([z, y]) => [x, y, z]); const A = st[0], Z = st[st.length - 1], s = Z[0] > A[0] ? 1 : -1, mid = st.map((q) => ring(q)); if (b) { mid[0] = ring(A, b * 0.29, A[0] + s * b * 0.29); mid.splice(1, 0, ring(A, 0, A[0] + s * b)); mid[mid.length - 1] = ring(Z, 0, Z[0] - s * b); mid.push(ring(Z, b * 0.29, Z[0] - s * b * 0.29)); mid.unshift(ring(A, b)); mid.push(ring(Z, b)); } return this.loft(mid, { cap: o.cap !== false, ...o }); }
  /* a stitch from p along d: only the two faces that show; n looks out of the leather */
  stitch(p, d, n, l, w = 0.0008) { d = unit(d); const c = unit(cross(d, n)), a = add(p, d, -l / 2), b = add(p, d, l / 2), h = w * 1.3; this.at(ID); for (const s of [1, -1]) { const N = unit(add(n, c, s)), v = (q, e, u) => this.v(q[0] + c[0] * e + n[0] * u, q[1] + c[1] * e + n[1] * u, q[2] + c[2] * e + n[2] * u, N[0], N[1], N[2], 0, 0); this.quad(v(a, 0, h), v(b, 0, h), v(b, s * w, 0), v(a, s * w, 0)); } return this; }
  /* a cast rib standing on a round case: an outline [x, radius] at the angle a around the crankshaft line */
  rib(prof, a, t, o) { return this.at([1, 0, 0, 0, sin(a), cos(a), 0, -cos(a), sin(a), 0, CY, 0]).plate(prof, t, t * 0.28, o); }
  /* a raised band round a hull: x, half width, the section of the hull, how far it stands out */
  band(x, w, z0, z1, y0, y1, r, d, n = 5) { const R = (e, X) => rr(z0 - e, z1 + e, y0 - e, y1 + e, r + e, n).map(([z, y]) => [X, y, z]); return this.loft([R(-0.0005, x + w), R(d, x + w * 0.35), R(d, x - w * 0.35), R(-0.0005, x - w)]); }
  /* record a small shape once … */
  rec(draw, unit = true) { const n = this.n, t = this.t, f = this.f, s = this.st, m = this.m; this.st = []; this.f = ID; this.unit = unit; draw(this); this.unit = false; const r = { n: this.n - n, P: this.P.slice(n * 3, this.n * 3), N: this.N.slice(n * 4, this.n * 4), U: this.U.slice(n * 2, this.n * 2), C: this.C.slice(n * 4, this.n * 4), S: this.S.slice(n * 4, this.n * 4), I: this.I.slice(t, this.t).map((i) => i - n) }; this.n = n; this.t = t; this.f = f; this.st = s; this.m = m; return r; }
  /* … and stamp it many times. m paints it over */
  put(r, f, m) {
    if (f) this.at(f); const F = this.f, n = this.n, det = dot(cross([F[0], F[1], F[2]], [F[3], F[4], F[5]]), [F[6], F[7], F[8]]), s = 1 / Math.cbrt(abs(det)), P = this.P, N = this.N; for (let i = 0, j = n * 3, q = n * 4; i < r.n; i++, j += 3, q += 4) { const x = r.P[i * 3], y = r.P[i * 3 + 1], z = r.P[i * 3 + 2], a = r.N[i * 4] * s, b = r.N[i * 4 + 1] * s, c = r.N[i * 4 + 2] * s; P[j] = F[0] * x + F[3] * y + F[6] * z + F[9]; P[j + 1] = F[1] * x + F[4] * y + F[7] * z + F[10]; P[j + 2] = F[2] * x + F[5] * y + F[8] * z + F[11]; N[q] = F[0] * a + F[3] * b + F[6] * c; N[q + 1] = F[1] * a + F[4] * b + F[7] * c; N[q + 2] = F[2] * a + F[5] * b + F[8] * c; }
    this.U.set(r.U, n * 2); this.C.set(r.C, n * 4); this.S.set(r.S, n * 4); if (m) for (let q = n * 4, e = (n + r.n) * 4; q < e; q += 4) { this.C[q] = m[0]; this.C[q + 1] = m[1]; this.C[q + 2] = m[2]; this.S[q] = m[3]; this.S[q + 1] = m[4]; this.S[q + 2] = m[5]; this.S[q + 3] = m[6]; }
    const I = this.I, t = this.t, L = r.I.length; if (det < 0) for (let i = 0; i < L; i += 3) { I[t + i] = r.I[i] + n; I[t + i + 1] = r.I[i + 2] + n; I[t + i + 2] = r.I[i + 1] + n; } else for (let i = 0; i < L; i++) I[t + i] = r.I[i] + n; this.n += r.n; this.t += L; return this;
  }
  bolts(list, d, r, m, s) { for (const p of list) this.put(s || this.HEX, aim(p, d, r), m); return this; }
  /* the shade in corners: triangles are dropped into a grid, blurred, and every vertex looks a few cells along its normal */
  shade() {
    const { P, N, C, I, n, t } = this; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < n * 3; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const h = max(0.008, Math.cbrt((x1 - x0 + 0.05) * (y1 - y0 + 0.05) * (z1 - z0 + 0.05) / 110000)), H = 1 / h, nx = ceil((x1 - x0) * H) + 14, ny = ceil((y1 - y0) * H) + 14, nz = ceil((z1 - z0) * H) + 14, sy = nx, sz = nx * ny; x0 -= 7 * h; y0 -= 7 * h; z0 -= 7 * h; let g = new Float32Array(nx * ny * nz), b = new Float32Array(g.length);
    for (let i = 0; i < t; i += 3) { const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[c] - ax, uy = P[c + 1] - ay, uz = P[c + 2] - az, vx = P[d] - ax, vy = P[d + 1] - ay, vz = P[d + 2] - az, nu = min(60, ceil(max(abs(ux), abs(uy), abs(uz)) * H)) || 1, nv = min(60, ceil(max(abs(vx), abs(vy), abs(vz)) * H)) || 1; for (let p = 0; p < nu; p++) for (let q = 0; q < nv; q++) { const u = (p + 0.33) / nu, v = (q + 0.33) / nv; if (u + v > 1) break; g[((ax + ux * u + vx * v - x0) * H | 0) + ((ay + uy * u + vy * v - y0) * H | 0) * sy + ((az + uz * u + vz * v - z0) * H | 0) * sz] = 1; } }
    for (const s of [1, sy, sz]) { for (let i = s, e = g.length - s; i < e; i++) b[i] = (g[i - s] + g[i] + g[i + s]) / 3; const q = g; g = b; b = q; }
    for (let i = 0; i < n; i++) { const j = i * 3, q = i * 4, a = N[q] / 32767, c = N[q + 1] / 32767, d = N[q + 2] / 32767; let s = 0; for (let e = 0; e < 3; e++) { const l = 1.7 + e * 1.5, x = (P[j] - x0) * H + a * l - 0.5, y = (P[j + 1] - y0) * H + c * l - 0.5, z = (P[j + 2] - z0) * H + d * l - 0.5, X = x | 0, Y = y | 0, Z = z | 0, u = x - X, v = y - Y, w = z - Z, k = X + Y * sy + Z * sz, lo = (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + sy] * (1 - u) + g[k + sy + 1] * u) * v, hi = (g[k + sz] * (1 - u) + g[k + sz + 1] * u) * (1 - v) + (g[k + sz + sy] * (1 - u) + g[k + sz + sy + 1] * u) * v; s += (lo * (1 - w) + hi * w) * (1 - e * 0.22); } C[q + 3] = 255 / (1 + s * s * 1.5 + s * 0.35); }
  }
  geometry(c) {
    const T = Kit.T, n = this.n, g = new T.BufferGeometry(); this.shade(); const P = this.P.slice(0, n * 3); for (let i = 0; i < P.length; i += 3) { P[i] -= c[0]; P[i + 1] -= c[1]; P[i + 2] -= c[2]; }
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute("uv", new T.BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute("aC", new T.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute("aS", new T.BufferAttribute(this.S.slice(0, n * 4), 4, true));
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, this.t)) : this.I.slice(0, this.t), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}

/* ---------- small shapes used everywhere ---------- */
function stamps(k) {
  /* Y is the axis of a bolt; its head is 1 from the middle to a corner */
  k.HEX = k.rec(() => { k.use(M.zinc).lathe([[1.42, 0], [0.9, 0.28]], 8); k.at(SY(0, 0.62)).plate(circle(1, 6), 0.72, 0.14, { back: false }); });
  k.CAP = k.rec(() => { k.use(M.bolt).lathe([[1, 0], [1, 0.92], [0.86, 1.08], [0.56, 1.08]], 8); k.use(M.dark).at(mv(0, 1.02, 0)).lathe([[0.57, 0], [0.001, 0]], 6); });
  k.NUT = k.rec(() => { k.use(M.zinc).lathe([[1.42, 0], [0.9, 0.28]], 8); k.at(SY(0, 0.62)).plate(circle(1, 6), 0.72, 0.14, { back: false }); k.at(ID).use(M.steel).lathe([[0.56, 0.9], [0.52, 1.75], [0.001, 1.82]], 6); });
  k.CLAMP = k.rec(() => { k.use(M.steel).lathe([[1.0, -0.26], [1.07, -0.24], [1.07, 0.24], [1.0, 0.26]], 14); k.at(mv(1.2, 0, 0)).box(0.32, 0.4, 0.5, 0); k.at([1, 0, 0, 0, 0, 1, 0, -1, 0, 1.2, 0, 0.2]).lathe([[0.17, 0], [0.15, 0.38], [0.001, 0.4]], 6); });
  /* the end of a braided hose, the hose radius is 1, the thread looks along Y */
  k.AN = k.rec(() => { k.use(M.anod).lathe([[1.02, -1.6], [1.34, -1.45], [1.34, 0.05]], 12); k.at(SY(0, 0.5)).plate(circle(1.62, 6), 0.9, 0.12); k.at(ID).use(M.gun).lathe([[1.2, 0.95], [1.16, 1.8], [0.6, 1.85]], 9); });
  /* a cable plug: the wire comes from -Y */
  k.PLUG = k.rec(() => { k.at(ID); k.use(M.black).box(0.022, 0.026, 0.016, 0.002); k.at(mv(0, 0.004, 0.0095)).box(0.01, 0.018, 0.004, 0); k.at(mv(0, -0.017, 0)).use(M.rubber).box(0.016, 0.01, 0.011, 0); k.at(mv(0, 0.0135, 0)).use(M.orange).box(0.019, 0.004, 0.013, 0); });
  k.PULLEY = k.rec(() => { k.at(rz(-PI / 2)).use(M.gun); const g = [[0.72, 0.42], [0.86, 0.5], [0.97, 0.5], [1, 0.46]]; for (let i = 0; i < 3; i++) { const y = 0.26 - i * 0.26; g.push([1, y + 0.07], [0.92, y], [1, y - 0.07]); } g.push([1, -0.46], [0.8, -0.5]); k.lathe(g, 22); k.use(M.alu).lathe([[0.72, 0.42], [0.7, 0.12]], 20); k.at([0, 0, 1, 0, 1, 0, -1, 0, 0, 0.06, 0, 0]).plate(circle(0.72, 20), 0.12, 0.02, { holes: Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return fillet([...arc(0.6, a - 0.42, a + 0.42, 3), ...arc(0.33, a + 0.26, a - 0.26, 1)], 0.05, 1); }) }); k.at(rz(-PI / 2)).use(M.steel).lathe([[0.26, 0.12], [0.26, 0.2], [0.22, 0.24], [0.001, 0.24]], 16); k.put(k.HEX, aim([0.24, 0, 0], [1, 0, 0], 0.13), M.bolt); });
}
M.anod = surf("#f4f4f4", 0.24, 0.85, PAINT, 0);
const hose = (k, path, r, m, ends = 3, seg = 12) => { k.at(ID).use(m).tube(path, r, seg, { bore: 1 }); if (ends & 1) k.put(k.CLAMP, along(path, 0.04, r)); if (ends & 2) k.put(k.CLAMP, along(path, 0.96, r)); };
const braided = (k, path, r, ends = 3, seg = 10) => { k.at(ID).use(M.braid).tube(path, r, seg, { cell: 0.0042 }); if (ends & 2) k.put(k.AN, along(path, 1, r)); if (ends & 1) { const f = along(path, 0, r); k.put(k.AN, [f[0], f[1], f[2], -f[3], -f[4], -f[5], -f[6], -f[7], -f[8], f[9], f[10], f[11]]); } };
const wire = (k, pts, r, m, n = 5, seg = 6) => k.at(ID).use(m).tube(spline(pts, n), r, seg);
const plug = (k, p, d, s = 1) => k.put(k.PLUG, aim(p, d, s));
/* a wire spring between two seats, the ends are closed and flat */
const spring = (k, len, R, r, turns, seg = 7) => { const n = round(turns * 13), p = []; for (let i = 0; i <= n; i++) { const s = i / n, a = s * turns * TAU, e = min(s * turns, (1 - s) * turns), q = e < 1 ? e * e * 0.35 : e - 0.65, all = turns - 1.3; p.push([cos(a) * R, r + (len - 2 * r) * (s < 0.5 ? q / all : 1 - q / all), sin(a) * R]); } k.tube(p, r, seg, { cap: 1 }); };
const CY = 0.3, AXF = 1.475, AXR = -1.475, Q = Math.SQRT1_2;
/* the frame of the right cylinder bank: x forward, y along the cylinders, z out to the exhaust side */
const BANK = [1, 0, 0, 0, Q, Q, 0, -Q, Q, 0, CY, 0], bank = (x, v, w) => [x, CY + (v - w) * Q, (v + w) * Q];
const PORT = [1.465, 1.355, 1.245, 1.135];

/* ---------- engine ---------- */
function block(k) {
  k.at(SX(1.3, CY)).use(M.cast).plate(fillet(mirror([[0.1, -0.075], [0.122, 0.0], [0.206, 0.09], [0.094, 0.21], [0.034, 0.15]]), 0.012), 0.52, 0.006);
  for (const s of [1, -1]) {
    k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]);
    /* ribs between the cylinders, freeze plugs, a water rail */
    const d = [0, 0.09, 0.084], nn = unit([0, -d[2], d[1]]); for (let i = 0; i < 5; i++) { const x = 1.08 + i * 0.11, a = [x, CY + 0.045, 0.168]; k.at([1, 0, 0, ...unit(d), ...nn, ...a]).use(M.cast).box(0.014, 0.1, 0.02, 0.004); k.at(mv(x, CY - 0.036, 0.114)).box(0.012, 0.06, 0.022, 0.004); }
    for (const x of PORT) { k.at(aim([x - 0.0, CY + 0.043, 0.161], nn)).use(M.cast).lathe([[0.034, 0], [0.032, 0.007], [0.026, 0.008]], 18); k.use(M.steel).lathe([[0.026, 0.008], [0.024, 0.003], [0.001, 0.0035]], 18); }
    k.at(mv(1.3, CY - 0.006, 0.122)).use(M.cast).box(0.5, 0.013, 0.02, 0.004);
    k.bolts(Array.from({ length: 9 }, (_, i) => [1.07 + i * 0.0575, CY - 0.052, 0.112]), [0, 0.15, 1], 0.0068);
    /* the head gasket shows as a thin bright line */
    k.at(mul(BANK, mv(1.3, 0.2125, 0))).use(M.zinc).box(0.51, 0.003, 0.172, 0.001);
    /* engine mount: a bracket, a rubber puck */
    k.at([1, 0, 0, 0, 0.5, 0.866, 0, -0.866, 0.5, 1.4, CY - 0.018, 0.15]).use(M.magnesium).plate(fillet([[-0.055, -0.045], [0.055, -0.045], [0.03, 0.05], [-0.03, 0.05]], 0.012), 0.014, 0.003); k.at(mv(1.4, CY + 0.004, 0.18)).box(0.05, 0.014, 0.075, 0.004);
    k.at(mv(1.4, CY - 0.045, 0.2)).use(M.rubber).lathe([[0.026, 0], [0.031, 0.01], [0.031, 0.032], [0.026, 0.042]], 18); k.use(M.steel).lathe([[0.001, 0.046], [0.024, 0.046], [0.024, 0.04]], 16); k.bolts([[1.4, CY + 0.011, 0.2]], [0, 1, 0], 0.008);
    k.pop();
  }
  /* sump with fins and a drain plug */
  k.at(mv(1.3, CY - 0.079, 0)).use(M.alu).box(0.52, 0.01, 0.236, 0.003);
  k.at(ID).use(M.cast).hull([[1.045, -0.098, 0.098, 0.153, 0.218, 0.02], [1.3, -0.1, 0.1, 0.15, 0.218, 0.02], [1.36, -0.098, 0.098, 0.17, 0.218, 0.018], [1.555, -0.095, 0.095, 0.178, 0.218, 0.016]], { b: 0.012 });
  for (let i = 0; i < 9; i++) k.at(mv(1.18, 0.1525, -0.08 + i * 0.02)).box(0.24, 0.012, 0.004, 0.0015); for (const s of [1, -1]) for (let i = 0; i < 6; i++) k.at(mv(1.09 + i * 0.042, 0.184, s * 0.1)).box(0.005, 0.05, 0.012, 0.002);
  k.bolts([-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i) => [1.06 + i * 0.068, CY - 0.084, s * 0.11])), [0, -1, 0], 0.0058); k.bolts([[1.09, 0.158, 0.098]], [0, -0.2, 1], 0.011);
  /* rear flange for the gearbox */
  k.at(SX(1.034, CY)).use(M.cast).plate(fillet([...arc(0.172, -0.75, PI + 0.75, 26), [-0.12, -0.13], [0.12, -0.13]], 0.01), 0.014, 0.003);
  /* flywheel with its ring gear, clutch cover, spring fingers */
  k.at(aim([1.028, CY, 0], [-1, 0, 0])).use(M.gun).lathe([[0.142, 0], [0.142, 0.012], [0.136, 0.014]], 40); k.use(M.steel).lathe([[0.136, 0.014], [0.134, 0.026], [0.126, 0.028], [0.11, 0.028]], 40); k.use(M.paint).lathe([[0.122, 0.028], [0.121, 0.036], [0.106, 0.05], [0.07, 0.054], [0.066, 0.046]], 36); k.use(M.steel).lathe([[0.066, 0.046], [0.03, 0.058], [0.028, 0.05], [0.001, 0.05]], 28);
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.at([0, sin(a), cos(a), -1, 0, 0, 0, -cos(a), sin(a), 0.976, CY + sin(a) * 0.048, cos(a) * 0.048]).use(M.dark).box(0.034, 0.003, 0.0022, 0); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = cos(a), q = sin(a); k.put(k.HEX, aim([0.998, CY + q * 0.114, c * 0.114], [-1, 0, 0], 0.0062)); } for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; k.at([-1, 0, 0, 0, sin(a), cos(a), 0, cos(a), -sin(a), 1.022, CY + sin(a) * 0.1435, cos(a) * 0.1435]).use(M.gun).box(0.011, 0.006, 0.0065, 0); }
  /* valley: a ribbed cover, the water bridge, the knock sensors */
  k.at(mv(1.3, CY + 0.168, 0)).use(M.magnesium).box(0.46, 0.014, 0.12, 0.004); for (let i = 0; i < 7; i++) k.at(mv(1.12 + i * 0.06, CY + 0.178, 0)).box(0.008, 0.012, 0.1, 0.003);
  /* oil filter on the left, starter motor on the right */
  k.at(aim([1.47, 0.262, -0.118], [0, -0.35, -1])).use(M.cast).lathe([[0.046, -0.01], [0.046, 0.012], [0.042, 0.016]], 22); k.use(M.paint).lathe([[0.039, 0.016], [0.041, 0.02], [0.041, 0.075], [0.037, 0.085], [0.02, 0.088], [0.001, 0.088]], 24); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.push(aim([1.47, 0.262, -0.118], [0, -0.35, -1])).at(ry(-a, cos(a) * 0.0405, 0.066, sin(a) * 0.0405)).box(0.005, 0.03, 0.007, 0.0015).pop(); }
  k.at(aim([1.055, 0.272, 0.172], [1, 0, 0])).use(M.cast).lathe([[0.038, 0], [0.04, 0.05], [0.034, 0.06]], 20); k.use(M.steel).lathe([[0.034, 0.058], [0.035, 0.064], [0.035, 0.15], [0.03, 0.158], [0.001, 0.16]], 22); k.at(aim([1.06, 0.318, 0.19], [1, 0, 0])).use(M.steel).lathe([[0.001, 0], [0.019, 0.002], [0.019, 0.1], [0.012, 0.106]], 16); k.use(M.black).lathe([[0.017, 0.1], [0.017, 0.116], [0.001, 0.118]], 14); k.bolts([[1.17, 0.322, 0.197]], [1, 0.2, 0.2], 0.006, M.copper, k.NUT);
  wire(k, [[1.175, 0.322, 0.198], [1.21, 0.33, 0.21], [1.23, 0.36, 0.225], [1.22, 0.4, 0.24]], 0.005, M.red); plug(k, [1.25, 0.255, 0.135], [0, 0.1, 1], 0.9); plug(k, [1.36, 0.255, -0.135], [0, 0.1, -1], 0.9);
}
function head(k) {
  k.push(BANK);
  k.at(mv(1.3, 0.2575, 0)).use(M.castFine).box(0.5, 0.086, 0.166, 0.006);
  /* bosses along the exhaust side and between the ports */
  for (let i = 0; i < 5; i++) { k.at(mv(1.08 + i * 0.11, 0.262, 0.084)).box(0.02, 0.07, 0.012, 0.004); k.at(mv(1.08 + i * 0.11, 0.24, -0.084)).box(0.018, 0.045, 0.01, 0.004); }
  for (const x of PORT) { k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, x, 0.25, 0.084]).use(M.alu).plate(fillet([[-0.044, 0], [0, 0.028], [0.044, 0], [0, -0.028]], 0.02), 0.012, 0.002, { back: false, holes: [circle(0.017, 14)] }); k.at(mv(x, 0.25, 0.083)).use(M.dark).plate(circle(0.018, 12), 0.004, 0.001, { back: false }); k.bolts([[x - 0.033, 0.25, 0.09], [x + 0.033, 0.25, 0.09]], [0, 0, 1], 0.005, M.steel, k.NUT);
    k.at(mv(x, 0.26, -0.084)).use(M.alu).plate(rr(-0.032, 0.032, -0.024, 0.024, 0.012, 2), 0.01, 0.002, { back: false }); k.at([1, 0, 0, 0, 1, 0, 0, 0, -1, x, 0.26, -0.0895]).use(M.dark).plate(circle(0.017, 12), 0.002, 0.0005, { back: false }); }
  /* cam cover: crackle paint, the ribs are milled bright */
  k.at(mv(1.3, 0.3045, 0)).use(M.wrinkle).box(0.496, 0.01, 0.172, 0.003);
  k.push(SX(1.3, 0.309)).at(ID).use(M.wrinkle).plate(fillet([[0.079, 0], [0.079, 0.026, 0.02], [0.066, 0.052, 0.016], [0.03, 0.052, 0.012], [0.02, 0.026, 0.006], [-0.02, 0.026, 0.006], [-0.03, 0.052, 0.012], [-0.066, 0.052, 0.016], [-0.079, 0.026, 0.02], [-0.079, 0]], 0.004, 4), 0.47, 0.01).pop();
  for (const w of [-0.048, 0.048]) for (let i = -1; i < 2; i++) k.at(mv(1.3, 0.3615, w + i * 0.0105)).use(M.alu).box(0.4, 0.005, 0.0045, 0.0012);
  k.bolts([-0.0815, 0.0815].flatMap((w) => Array.from({ length: 7 }, (_, i) => [1.075 + i * 0.075, 0.3095, w])), [0, 1, 0], 0.0052, M.bolt, k.CAP);
  /* coils, their plugs and the loom along them */
  for (const x of PORT) { k.at(mv(x, 0.345, 0)).use(M.black).box(0.052, 0.024, 0.032, 0.004); k.at(mv(x + 0.004, 0.36, 0)).box(0.03, 0.01, 0.026, 0.003); k.at(mv(x - 0.034, 0.349, 0)).use(M.satin).box(0.02, 0.015, 0.02, 0.002); k.at(mv(x - 0.034, 0.358, 0)).use(M.orange).box(0.012, 0.004, 0.008, 0.001); k.bolts([[x + 0.0215, 0.357, 0.009]], [0, 1, 0], 0.0042, M.zinc); }
  k.pop(); k.push(BANK); for (const x of PORT) k.at(ID).use(M.rubber).tube(spline([[x - 0.043, 0.35, 0], [x - 0.052, 0.356, -0.004], [x - 0.052, 0.37, -0.012]], 3), 0.004, 6); k.use(M.rubber).tube(spline([[1.06, 0.355, -0.012], [1.09, 0.372, -0.013], [1.25, 0.374, -0.012], [1.42, 0.373, -0.013], [1.5, 0.362, -0.02]], 4), 0.0068, 8);
  /* filler cap, camshaft covers at both ends */
  k.at(mv(1.5, 0.36, 0.048)).use(M.alu).lathe([[0.024, 0], [0.024, 0.008], [0.022, 0.01]], 22); k.use(M.black).lathe([[0.026, 0.01], [0.027, 0.014], [0.027, 0.024], [0.023, 0.028], [0.001, 0.028]], 22); k.at(mv(1.5, 0.391, 0.048)).box(0.04, 0.012, 0.009, 0.003);
  for (const w of [-0.045, 0.045]) { k.at(aim([1.05, 0.292, w], [-1, 0, 0])).use(M.alu).lathe([[0.032, 0], [0.032, 0.006], [0.027, 0.01], [0.001, 0.01]], 22); k.at(aim([1.55, 0.292, w], [1, 0, 0])).use(M.castFine).lathe([[0.04, 0], [0.04, 0.012], [0.034, 0.018]], 24); }
  k.pop();
}
function intake(k) {
  const y = 0.705;
  k.at(ID).use(M.castFine).hull([[1.075, -0.066, 0.066, y - 0.034, y + 0.03, 0.026], [1.11, -0.078, 0.078, y - 0.044, y + 0.038, 0.032], [1.49, -0.078, 0.078, y - 0.044, y + 0.038, 0.032], [1.525, -0.055, 0.055, y - 0.042, y + 0.042, 0.034], [1.55, -0.042, 0.042, y - 0.042, y + 0.042, 0.04]], { b: 0.01, n: 5 });
  /* a painted lid with milled lines and eight screws */
  k.at(SY(1.295, y + 0.04)).use(M.wrinkle).plate(rr(-0.175, 0.175, -0.052, 0.052, 0.016, 4), 0.012, 0.004); for (let i = -2; i < 3; i++) k.at(mv(1.295, y + 0.047, i * 0.0135)).use(M.alu).box(0.27, 0.005, 0.0055, 0.0015); k.bolts([-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => [1.135 + i * 0.1066, y + 0.0455, s * 0.0425])), [0, 1, 0], 0.0048, M.bolt, k.CAP);
  for (const s of [1, -1]) {
    k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]);
    for (const x of PORT) {
      const p = bank(x, 0.26, -0.094), path = spline([[x, y + 0.004, 0.066], [x, y + 0.008, 0.108], [x, y - 0.012, 0.151], [x, y - 0.052, 0.17], [x, y - 0.1, 0.158], [x, p[1] + 0.02, p[2] + 0.018], p], 4);
      k.at(ID).use(M.castFine).tube(path, 0.0205, 13); k.at(mul(BANK, mv(x, 0.26, -0.097))).use(M.alu).plate(rr(-0.035, 0.035, -0.026, 0.026, 0.012, 2), 0.009, 0.002); k.push(BANK).bolts([[x - 0.027, 0.277, -0.101], [x + 0.027, 0.277, -0.101]], [0, 0, -1], 0.0045).pop();
      /* injector */
      const a = along(path, 0.86), o = [a[9], a[10], a[11]], up = unit([0, 0.9, -0.5]); k.at(aim(add(o, up, 0.014), up)).use(M.steel).lathe([[0.008, 0], [0.008, 0.012], [0.0055, 0.014], [0.0055, 0.03]], 10); k.at(aim(add(o, up, 0.03), up)).use(M.paint).lathe([[0.0085, -0.006], [0.0085, 0.008], [0.006, 0.01]], 10);
    }
    /* fuel rail with its feed */
    const rz0 = bank(0, 0.26, -0.094), rp = [rz0[1] + 0.062, rz0[2] - 0.007]; k.at([0, 0, 1, 0, 1, 0, -1, 0, 0, 1.3, rp[0], rp[1]]).use(M.alu).plate(rr(-0.0105, 0.0105, -0.0105, 0.0105, 0.004, 1), 0.41, 0.002); k.put(k.AN, aim([1.515, rp[0], rp[1]], [-1, 0, 0], 0.0075));
    k.pop();
  }
  braided(k, spline([[1.528, 0.601, 0.114], [1.58, 0.603, 0.09], [1.6, 0.606, 0], [1.58, 0.603, -0.09], [1.528, 0.601, -0.114]], 5), 0.0075, 0);
  /* throttle body: flange, bore with its plate, the motor on the side */
  k.at(SX(1.556, y)).use(M.alu).plate(rr(-0.047, 0.047, -0.047, 0.047, 0.014), 0.012, 0.002); k.at(aim([1.562, y, 0], [1, 0, 0])).use(M.castFine).lathe([[0.042, 0], [0.042, 0.03], [0.039, 0.034], [0.039, 0.05], [0.041, 0.052], [0.041, 0.058], [0.036, 0.058]], 26); k.use(M.alu).lathe([[0.036, 0.058], [0.0345, 0.02]], 26); k.at(aim([1.588, y, 0], [1, 0.35, 0])).use(M.steel).lathe([[0.0345, 0], [0.0345, 0.002], [0.001, 0.003]], 24);
  k.at(mv(1.585, y - 0.004, 0.058)).use(M.black).box(0.044, 0.062, 0.034, 0.005); k.at(aim([1.585, y - 0.02, 0.07], [0, 0, 1])).lathe([[0.018, 0], [0.018, 0.022], [0.014, 0.026], [0.001, 0.026]], 16); plug(k, [1.585, y + 0.036, 0.056], [0, -1, 0], 0.9); k.bolts([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [1.562, y + a * 0.037, b * 0.037]), [1, 0, 0], 0.005);
  k.at(ID); wire(k, [[1.585, y + 0.055, 0.056], [1.57, y + 0.075, 0.06], [1.5, y + 0.02, 0.098], [1.44, y - 0.06, 0.09]], 0.0045, M.rubber);
}
/* a snail: Y is the shaft, the pipe grows from r0 to r1 and leaves along its tangent */
function volute(k, R0, r0, r1, turn, outlet, flange) {
  const rings = [], n = 24, m = 12, ring = (a, R, r, ex, ey) => { const L = []; for (let j = 0; j < m; j++) { const b = j / m * TAU, q = R + cos(b) * r; L.push([cos(a) * q + ex, sin(b) * r, sin(a) * q + ey]); } return L; };
  for (let i = 0; i <= n; i++) { const s = i / n, a = turn - TAU + s * TAU, r = mix(r0, r1, s); rings.push(ring(a, R0 + r * 0.82, r, 0, 0)); } const tx = -sin(turn), ty = cos(turn), last = R0 + r1 * 0.82; for (let i = 1; i <= 3; i++) rings.push(ring(turn, last, r1 * (1 + 0.04 * i), tx * outlet * i / 3, ty * outlet * i / 3)); k.loft(rings);
  const c = [cos(turn) * last + tx * outlet, 0, sin(turn) * last + ty * outlet], d = [tx, 0, ty], f = mul(k.f, aim(c, d)), st = k.st; k.st = []; k.at(f); if (flange) { k.use(M.iron).lathe([[r1 * 1.0, -0.012], [r1 * 1.75, -0.012], [r1 * 1.75, 0], [r1 * 0.9, 0]], 6); } else k.lathe([[r1 * 1.04, -0.02], [r1 * 1.12, -0.018], [r1 * 1.12, -0.013], [r1 * 1.05, -0.011], [r1 * 1.05, 0], [r1 * 0.9, 0], [r1 * 0.88, -0.03]], 18); k.st = st;
}
const TURBO = [1.13, 0.352, 0.402];
const burnt = (s, m) => { const c = [[0.0, "#8f7a5e"], [0.25, "#a98a5c"], [0.45, "#8a5a6e"], [0.62, "#5a62a0"], [0.8, "#8fa3b5"], [1, "#c3bcb2"]]; let i = 0; while (i < 4 && s > c[i + 1][0]) i++; const a = burnt.C || (burnt.C = c.map((q) => surf(q[1], 0, 0))), u = (s - c[i][0]) / (c[i + 1][0] - c[i][0]); return [mix(a[i][0], a[i + 1][0], u), mix(a[i][1], a[i + 1][1], u), mix(a[i][2], a[i + 1][2], u), m[3], m[4], m[5], m[6]]; };
function turbo(k) {
  const [x, y, z] = TURBO, ax = (dx) => aim([x + dx, y, z], [1, 0, 0]);
  /* compressor, bright; its outlet looks forward and down */
  k.at(ax(0.062)).use(M.castFine); volute(k, 0.044, 0.011, 0.025, 2.45, 0.05); k.at(ax(0.062)).use(M.castFine).lathe([[0.078, -0.02], [0.06, 0.004], [0.052, 0.018], [0.044, 0.026], [0.042, 0.052], [0.044, 0.054], [0.044, 0.062], [0.038, 0.062]], 28); k.use(M.alu).lathe([[0.038, 0.062], [0.033, 0.045], [0.033, 0.014]], 28);
  k.use(M.alu).lathe([[0.031, 0.012], [0.02, 0.016], [0.011, 0.028], [0.0085, 0.044], [0.006, 0.05], [0.001, 0.051]], 16); const bl = k.f; k.push(bl); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.at(mul(ry(a), [cos(0.5), sin(0.5), 0, -sin(0.5) * 0, 1, 0, 0, 0, 1, 0.021, 0.026, 0])); k.at(mul(ry(a), mul(mv(0.0205, 0.027, 0), rx(0.55)))).use(M.alu).box(0.021, 0.024, 0.0012, 0.0004); } k.pop();
  k.at(ax(0.041)).use(M.steel).lathe([[0.07, -0.004], [0.075, -0.004], [0.075, 0.004], [0.07, 0.004]], 28); k.bolts(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + 0.3; return [x + 0.036, y + cos(a) * 0.068, z + sin(a) * 0.068]; }), [-1, 0, 0], 0.0045);
  /* bearing housing with oil and water lines */
  k.at(ax(0)).use(M.magnesium).lathe([[0.066, 0.036], [0.05, 0.028], [0.034, 0.018], [0.032, -0.012], [0.046, -0.026], [0.056, -0.034]], 24); k.at(mv(x + 0.004, y + 0.034, z)).box(0.03, 0.02, 0.03, 0.003); k.at(mv(x + 0.004, y - 0.036, z)).box(0.03, 0.02, 0.034, 0.003);
  braided(k, spline([[x + 0.004, y + 0.062, z], [x + 0.004, y + 0.09, z - 0.005], [x + 0.03, y + 0.112, z - 0.04], [x + 0.07, y + 0.1, z - 0.09]], 5), 0.0055, 1); hose(k, spline([[x + 0.004, y - 0.05, z], [x + 0.006, y - 0.085, z - 0.01], [x + 0.03, y - 0.11, z - 0.08], [x + 0.04, y - 0.112, z - 0.15]], 5), 0.011, M.hose, 1, 10);
  /* turbine: cast iron, its inlet looks up to the manifold */
  k.at(ax(-0.066)).use(M.iron); volute(k, 0.036, 0.013, 0.024, 0.0, 0.0, 1); k.at(ax(-0.066)).use(M.iron).lathe([[0.062, 0.02], [0.05, -0.012], [0.041, -0.026], [0.038, -0.05], [0.05, -0.05], [0.05, -0.06], [0.03, -0.06]], 26);
  k.at(ax(-0.034)).use(M.steel).lathe([[0.056, -0.007], [0.0625, -0.005], [0.0625, 0.005], [0.056, 0.007]], 28); k.at(mv(x - 0.034, y - 0.066, z)).box(0.012, 0.014, 0.024, 0.002); k.bolts([[x - 0.034, y - 0.066, z + 0.012]], [0, 0, 1], 0.005);
  /* wastegate actuator */
  k.at(aim([x + 0.055, y - 0.03, z + 0.098], [-1, 0, 0])).use(M.steel).lathe([[0.001, 0], [0.017, 0.001], [0.0245, 0.008], [0.0265, 0.017], [0.0245, 0.026], [0.02, 0.034], [0.007, 0.036], [0.006, 0.05]], 20); k.at(ID).use(M.steel).tube([[x + 0.01, y - 0.03, z + 0.098], [x - 0.095, y - 0.026, z + 0.075]], 0.003, 6, { cap: 1 }); k.at(mv(x - 0.095, y - 0.012, z + 0.066)).use(M.iron).box(0.008, 0.045, 0.014, 0.002); k.at(mv(x + 0.034, y - 0.03, z + 0.078)).use(M.magnesium).box(0.004, 0.036, 0.034, 0.001);
  wire(k, [[x + 0.056, y - 0.012, z + 0.1], [x + 0.075, y + 0.01, z + 0.1], [x + 0.08, y + 0.04, z + 0.06]], 0.0036, M.paint);
  /* four pipes from the head gather above the turbine */
  const top = [x - 0.066, y + 0.034, z + 0.056]; PORT.forEach((px, i) => { const p = bank(px, 0.25, 0.092), a = bank(px, 0.25, 0.122), o = [[0.011, 0.011], [-0.011, 0.011], [0.011, -0.011], [-0.011, -0.011]][i]; const path = spline([p, a, [px - 0.03, a[1] - 0.008 + i * 0.012, a[2] + 0.022], [mix(px, top[0], 0.62), mix(a[1], top[1] + 0.09, 0.62) + 0.012 * i, mix(a[2], top[2], 0.66)], [top[0] + o[0] * 1.5, top[1] + 0.105, top[2] + o[1] * 1.3 - 0.008], [top[0] + o[0], top[1] + 0.05, top[2] + o[1]], [top[0] + o[0] * 0.8, top[1] + 0.012, top[2] + o[1] * 0.8]], 5); k.at(ID).use(M.inox).tube(path, 0.0165, 12, { tint: (s, m) => burnt(1 - s * 0.85, m) }); k.push(BANK).at(mv(px, 0.25, 0.096)).use(M.steel).plate(fillet([[-0.046, 0], [0, 0.028], [0.046, 0], [0, -0.028]], 0.02), 0.008, 0.002).pop(); });
  k.at(aim([top[0], top[1] + 0.03, top[2]], [0, 1, 0])).use(M.inox).lathe([[0.025, -0.02], [0.027, 0.0], [0.034, 0.03], [0.031, 0.036]], 16); k.at(SY(top[0], top[1] + 0.006, top[2])).use(M.steel).plate(rr(-0.038, 0.038, -0.038, 0.038, 0.012), 0.01, 0.002); k.bolts([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [top[0] + a * 0.029, top[1] + 0.011, top[2] + b * 0.029]), [0, 1, 0], 0.0055, M.steel, k.NUT);
}
/* belt drive: z, y from the crankshaft, radius, side of the belt */
const WHEELS = [[0, 0, 0.07, 1], [0.25, 0.02, 0.03, 1], [0.158, 0.146, 0.033, -1], [0, 0.165, 0.05, 1], [-0.13, 0.115, 0.034, 1], [-0.24, -0.02, 0.052, 1]], BELTX = 1.652;
function beltPath() {
  const n = WHEELS.length, nr = [], out = []; for (let i = 0; i < n; i++) { const a = WHEELS[i], b = WHEELS[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1]; nr.push(atan2(dy, dx) - acos((a[2] * a[3] - b[2] * b[3]) / hypot(dx, dy))); }
  for (let i = 0; i < n; i++) { const [x, y, r, s] = WHEELS[i]; let a = nr[(i + n - 1) % n], b = nr[i], d = b - a; if (s > 0) while (d < 0) d += TAU; else { while (d > 0) d -= TAU; if (d < -PI) d += TAU; } if (s > 0) d %= TAU; const m = max(2, ceil(abs(d) / 0.22)); for (let j = 0; j <= m; j++) { const q = a + d * j / m; out.push([x + cos(q) * r * s, y + sin(q) * r * s, cos(q), sin(q)]); } } return out;
}
function drive(k) {
  /* front cover */
  const half = [[0.118, -0.08], [0.128, 0.0], [0.246, 0.118], [0.262, 0.15], [0.19, 0.262], [0.16, 0.268], [0.062, 0.196]];
  k.at(SX(1.578, CY)).use(M.magnesium).plate(fillet(mirror(half), 0.018), 0.03, 0.005); for (const s of [1, -1]) { k.bolts([[1.593, CY - 0.06, s * 0.106], [1.593, CY + 0.0, s * 0.114], [1.593, CY + 0.075, s * 0.19], [1.593, CY + 0.147, s * 0.248], [1.593, CY + 0.252, s * 0.176], [1.593, CY + 0.205, s * 0.088]], [1, 0, 0], 0.006); for (const [a, b, l, r] of [[0.06, 0.06, 0.17, 0.9], [0.175, 0.17, 0.12, 0.75], [0.07, -0.02, 0.09, 0.2]]) k.at(mul(mv(1.594, CY + b, s * a), rx(s > 0 ? PI / 2 - r - PI / 2 + r * 2 - 0.1 : -(r * 2 - r - 0.1)))).use(M.magnesium).box(0.01, 0.006, l, 0.002);
    for (const w of [-0.045, 0.045]) { const c = bank(1.592, 0.292, w); k.at(aim([c[0], c[1], s * c[2]], [1, 0, 0])).use(M.magnesium).lathe([[0.036, 0], [0.036, 0.007], [0.03, 0.011]], 22); k.use(M.alu).lathe([[0.03, 0.011], [0.026, 0.006], [0.001, 0.006]], 22); } }
  k.at(aim([1.592, CY, 0], [1, 0, 0])).lathe([[0.056, 0], [0.056, 0.012], [0.05, 0.018], [0.03, 0.018]], 26); k.use(M.steel).lathe([[0.022, 0.0], [0.022, 0.05]], 16);
  /* water pump and thermostat housing with its neck */
  k.at(aim([1.592, CY + 0.165, 0], [1, 0, 0])).use(M.cast).lathe([[0.058, 0], [0.058, 0.014], [0.044, 0.022], [0.02, 0.026], [0.017, 0.05]], 26); k.bolts(circle(0.05, 6, CY + 0.165, 0, 0.4).map(([a, b]) => [1.606, a, b]), [1, 0, 0], 0.0048); k.at(aim([1.596, CY + 0.235, -0.062], [0.75, 0.5, -0.35])).use(M.cast).lathe([[0.034, -0.02], [0.034, 0.004], [0.022, 0.014], [0.02, 0.05], [0.022, 0.054], [0.018, 0.056]], 20); k.at(aim([1.6, CY - 0.052, 0.082], [1, 0.1, 0.35])).lathe([[0.03, -0.01], [0.024, 0.01], [0.019, 0.016], [0.019, 0.05], [0.021, 0.053], [0.016, 0.055]], 18);
  /* alternator: finned cage, copper inside */
  k.push(aim([1.534, CY + 0.02, 0.25], [1, 0, 0])); k.at(ID).use(M.cast).lathe([[0.03, -0.024], [0.05, -0.02], [0.057, -0.008], [0.057, 0.008], [0.052, 0.01]], 30); k.lathe([[0.052, 0.058], [0.058, 0.06], [0.058, 0.074], [0.05, 0.086], [0.022, 0.092]], 30); k.use(M.steel).lathe([[0.052, 0.01], [0.054, 0.012], [0.054, 0.056], [0.052, 0.058]], 30); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.at(ry(-a, cos(a) * 0.046, 0.0865, sin(a) * 0.046)).use(M.dark).box(0.017, 0.006, 0.0065, 0.001); k.at(ry(-a, cos(a) * 0.0545, -0.004, sin(a) * 0.0545)).box(0.007, 0.014, 0.008, 0.001); } k.pop();
  k.at(mv(1.57, CY + 0.092, 0.25)).use(M.magnesium).box(0.05, 0.04, 0.02, 0.004); k.bolts([[1.597, CY + 0.098, 0.25], [1.597, CY - 0.04, 0.212]], [1, 0, 0], 0.0075); k.at(mv(1.57, CY - 0.034, 0.19)).use(M.magnesium).box(0.04, 0.024, 0.07, 0.004); k.bolts([[1.515, CY + 0.045, 0.262]], [-1, 0, 0], 0.006, M.copper, k.NUT);
  /* air compressor: ribbed barrel with two pipes */
  k.push(aim([1.49, CY - 0.02, -0.24], [1, 0, 0])); k.at(ID).use(M.castFine).lathe([[0.001, -0.01], [0.044, -0.008], [0.05, 0], [0.05, 0.05], [0.055, 0.052], [0.055, 0.062], [0.05, 0.064], [0.052, 0.12], [0.048, 0.132], [0.02, 0.136]], 28); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.at(ry(-a, cos(a) * 0.0515, 0.026, sin(a) * 0.0515)).box(0.009, 0.046, 0.007, 0.002); } k.bolts(circle(0.0475, 5).map(([a, b]) => [a, 0.065, b]), [0, 1, 0], 0.0045); k.pop();
  k.at(mv(1.55, CY + 0.036, -0.235)).use(M.alu).box(0.045, 0.014, 0.04, 0.003); k.at(ID).use(M.alu).tube(bend([[1.545, CY + 0.04, -0.24], [1.545, CY + 0.09, -0.24], [1.5, CY + 0.12, -0.27], [1.42, CY + 0.12, -0.27]], 0.022), 0.0065, 8); k.tube(bend([[1.562, CY + 0.04, -0.228], [1.562, CY + 0.075, -0.228], [1.5, CY + 0.1, -0.258], [1.42, CY + 0.1, -0.262]], 0.02), 0.0045, 8);
  /* arm of the tensioner */
  k.at([0, 0, 1, 0, 1, 0, -1, 0, 0, 1.622, CY, 0]).use(M.castFine).plate(fillet([[0.13, 0.12], [0.182, 0.158], [0.15, 0.176], [0.088, 0.1], [0.1, 0.08]], 0.016), 0.016, 0.004); k.at(aim([1.592, CY + 0.095, 0.105], [1, 0, 0])).use(M.black).lathe([[0.027, 0], [0.027, 0.034], [0.023, 0.04], [0.001, 0.04]], 20); for (const w of WHEELS.slice(1)) k.at(aim([1.6, CY + w[1], w[0]], [1, 0, 0])).use(M.steel).lathe([[0.012, 0], [0.012, 0.044]], 10);
  /* the belt */
  const p = beltPath(), W = 0.0125, t = 0.0055; k.at(ID).use(M.belt); let L = 0; const rows = p.map((q, i) => { if (i) L += hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); const V = (x, h, a, b) => k.v(BELTX + x, CY + q[1] + q[3] * h, q[0] + q[2] * h, a, q[3] * b, q[2] * b, x, L); return [V(-W, t, 0, 1), V(W, t, 0, 1), V(-W, 0, 0, -1), V(W, 0, 0, -1), V(-W, 0, -1, 0), V(-W, t, -1, 0), V(W, 0, 1, 0), V(W, t, 1, 0)]; });
  const i0 = rows.length; for (let i = 0; i < i0; i++) { const a = rows[i], b = rows[(i + 1) % i0]; for (let j = 0; j < 8; j += 2) k.quad(a[j], a[j + 1], b[j + 1], b[j]); }
}

/* ---------- gearbox, propeller shaft, final drive ---------- */
function gearbox(k) {
  const el = (x, r, dy = 0, sq = 0) => { const L = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = cos(a), s = sin(a), q = sq ? 1 / (Math.pow(Math.pow(abs(c), 2 + sq * 6) + Math.pow(abs(s), 2 + sq * 6), 1 / (2 + sq * 6))) : 1; L.push([x, CY + dy + s * r * q, c * r * q]); } return L; };
  const f0 = el(1.0, 0.178), r = [f0, f0, el(0.985, 0.178), el(0.985, 0.166), el(0.9, 0.158), el(0.82, 0.132, -0.004, 0.2), el(0.79, 0.12, -0.008, 0.35), el(0.62, 0.108, -0.01, 0.4), el(0.46, 0.098, -0.008, 0.3), el(0.445, 0.095, -0.008, 0.2)]; r.splice(4, 0, r[3]); k.at(ID).use(M.cast).loft(r);
  k.at(aim([1.013, CY, 0], [-1, 0, 0])).lathe([[0.15, 0], [0.178, 0], [0.178, 0.014]], 40); k.bolts(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + 0.13; return [0.985, CY + sin(a) * 0.17, cos(a) * 0.17]; }), [-1, 0, 0], 0.0068);
  /* ribs fan out from the case to the bell */
  for (let i = 0; i < 16; i++) k.rib([[0.986, 0.162], [0.986, 0.174], [0.93, 0.172], [0.8, 0.134], [0.78, 0.115], [0.86, 0.13]], i / 16 * TAU + 0.1, 0.007);
  k.at(aim([1.012, CY, 0], [-1, 0, 0])).use(M.cast).lathe([[0.15, 0.0], [0.148, 0.1], [0.115, 0.19], [0.05, 0.2]], 34); k.use(M.steel).lathe([[0.001, -0.03], [0.012, -0.03], [0.012, 0.09], [0.02, 0.092], [0.02, 0.2]].reverse().map(([q, y]) => [q, y]), 14);
  /* the main case: long ribs, cross ribs, the joint of the halves with screws */
  for (const s of [1, -1]) { for (const h of [0.052, 0.012, -0.05]) k.at(mv(0.625, CY + h, s * 0.107)).box(0.33, 0.007, 0.018, 0.002); for (let i = 0; i < 6; i++) k.at(mv(0.49 + i * 0.054, CY + 0.004, s * 0.105)).box(0.006, 0.13, 0.015, 0.002); }
  for (let i = 0; i < 5; i++) k.at(mv(0.5 + i * 0.06, CY + 0.094, 0)).box(0.006, 0.018, 0.13, 0.002); k.at(mv(0.62, CY + 0.098, 0)).box(0.3, 0.014, 0.008, 0.002);
  k.at(SX(0.452, CY - 0.008)).use(M.cast).plate(rr(-0.112, 0.112, -0.11, 0.108, 0.04, 5), 0.02, 0.003); k.bolts([[-0.1, -0.07], [-0.1, 0.06], [0.1, -0.07], [0.1, 0.06], [-0.045, 0.097], [0.045, 0.097], [-0.05, -0.1], [0.05, -0.1]].map(([z, y]) => [0.442, CY - 0.008 + y, z]), [-1, 0, 0], 0.0058);
  /* tail housing, seal, output flange */
  k.at(aim([0.445, CY, 0], [-1, 0, 0])).use(M.cast).lathe([[0.1, 0], [0.09, 0.02], [0.066, 0.045], [0.055, 0.08], [0.052, 0.17], [0.058, 0.176], [0.058, 0.196], [0.046, 0.2]], 30); k.use(M.rubber).lathe([[0.046, 0.2], [0.04, 0.203], [0.028, 0.203]], 24); k.use(M.steel).lathe([[0.027, 0.19], [0.027, 0.21], [0.05, 0.212], [0.05, 0.222], [0.001, 0.222]], 26); k.use(M.cast); for (let i = 0; i < 8; i++) k.rib([[0.444, 0.07], [0.444, 0.094], [0.39, 0.074], [0.3, 0.0595], [0.3, 0.05]], i / 8 * TAU + 0.39, 0.007);
  /* oil pan with a seam of screws */
  k.at(mv(0.625, CY - 0.116, 0)).use(M.black).box(0.3, 0.008, 0.2, 0.002); k.at(ID).use(M.satin).hull([[0.49, -0.085, 0.085, CY - 0.148, CY - 0.118, 0.014], [0.76, -0.085, 0.085, CY - 0.148, CY - 0.118, 0.014]], { b: 0.01 }); for (let i = 0; i < 3; i++) k.at(mv(0.625, CY - 0.149, -0.045 + i * 0.045)).box(0.22, 0.005, 0.014, 0.002); k.bolts([-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => [0.495 + i * 0.052, CY - 0.12, s * 0.092])), [0, -1, 0], 0.0048); k.bolts([[0.54, CY - 0.148, 0.0]], [0, -1, 0], 0.009);
  /* valve body cover, selector, cooler pipes, plugs */
  k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, 0.65, CY - 0.005, -0.122]).use(M.castFine).plate(fillet([[-0.1, -0.055], [0.1, -0.055], [0.1, 0.03], [0.05, 0.062], [-0.1, 0.062]], 0.014), 0.018, 0.004); k.bolts([[-0.088, -0.044], [0.088, -0.044], [0.088, 0.024], [0.04, 0.05], [-0.088, 0.05], [-0.02, 0.05]].map(([x, y]) => [0.65 + x, CY - 0.005 + y, -0.131]), [0, 0, -1], 0.0048);
  k.at(aim([0.6, CY + 0.045, 0.108], [0, 0, 1])).use(M.steel).lathe([[0.012, 0], [0.012, 0.026], [0.001, 0.028]], 12); k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, 0.575, CY + 0.06, 0.13]).use(M.zinc).plate(fillet([[-0.04, 0.01], [0.034, -0.028], [0.044, -0.008], [-0.03, 0.03]], 0.01), 0.005, 0.001);
  for (const h of [0, 0.028]) k.at(ID).use(M.alu).tube(bend([[0.72, CY - 0.05 + h, 0.112], [0.72, CY - 0.05 + h, 0.142], [0.8, CY - 0.03 + h, 0.178], [1.0, CY - 0.045 + h, 0.205], [1.1, CY - 0.075 + h, 0.212]], 0.025), 0.0062, 8, { bore: 1 }); for (const h of [0, 0.028]) k.put(k.HEX, aim([0.72, CY - 0.05 + h, 0.108], [0, 0, 1], 0.0095));
  plug(k, [0.71, CY + 0.075, -0.138], [0, 0, 1], 1); plug(k, [0.55, CY + 0.108, 0.04], [0, -1, 0], 0.9); wire(k, [[0.71, CY + 0.075, -0.155], [0.72, CY + 0.1, -0.17], [0.8, CY + 0.13, -0.16], [0.95, CY + 0.17, -0.12]], 0.0055, M.rubber);
}
const SHAFT = [0.215, -1.19];
function propshaft(k) {
  const [a, b] = SHAFT, L = a - b; k.at(aim([a, CY, 0], [-1, 0, 0]));
  /* a rubber coupling with six bolts, universal joints, carbon tubes, a sliding joint in the middle */
  const disc = (y) => { k.use(M.rubber).lathe([[0.022, y], [0.062, y], [0.066, y + 0.005], [0.066, y + 0.023], [0.062, y + 0.028], [0.022, y + 0.028]], 30); };
  const f = k.f; disc(0.004); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, p = [a - 0.034, CY + sin(q) * 0.047, cos(q) * 0.047]; k.put(k.NUT, aim(p, i & 1 ? [-1, 0, 0] : [1, 0, 0], 0.0085)); k.at(aim([a - 0.002, p[1], p[2]], [-1, 0, 0])).use(M.steel).lathe([[0.012, 0], [0.012, 0.034], [0.001, 0.035]], 10); }
  const tube = (y0, y1) => { k.at(f).use(M.steel).lathe([[0.02, y0 - 0.034], [0.03, y0 - 0.03], [0.034, y0 - 0.02], [0.034, y0 + 0.012], [0.0365, y0 + 0.016], [0.0365, y0 + 0.034]], 24); k.use(M.carbon).lathe([[0.035, y0 + 0.034], [0.035, y1 - 0.034]], 28, { un: TAU * 0.035 }); k.use(M.steel).lathe([[0.0365, y1 - 0.034], [0.0365, y1 - 0.016], [0.034, y1 - 0.012], [0.034, y1 + 0.02], [0.03, y1 + 0.03], [0.02, y1 + 0.034]], 24); k.use(M.paint).lathe([[0.0354, y0 + 0.07], [0.0354, y0 + 0.082]], 24); };
  tube(0.075, 0.64); tube(0.79, L - 0.12);
  k.at(f).use(M.steel).lathe([[0.02, 0.03], [0.036, 0.034], [0.036, 0.044], [0.02, 0.046]], 24); k.lathe([[0.022, 0.665], [0.022, 0.7], [0.026, 0.702], [0.026, 0.73], [0.02, 0.735], [0.02, 0.765]], 22); k.use(M.rubber).lathe([[0.027, 0.732], [0.034, 0.737], [0.027, 0.742], [0.033, 0.747], [0.026, 0.752], [0.031, 0.757], [0.024, 0.762]], 20);
  /* cross joint at the back */
  const y = L - 0.075; for (const s of [1, -1]) { k.at(mul(f, mv(s * 0.027, y - 0.006, 0))).use(M.steel).box(0.012, 0.05, 0.03, 0.004); k.at(mul(f, mv(0, y + 0.018, s * 0.027))).box(0.03, 0.05, 0.012, 0.004); } k.at(mul(f, [0, 1, 0, 1, 0, 0, 0, 0, -1, 0, y, 0])).use(M.chrome).lathe([[0.001, -0.036], [0.01, -0.036], [0.01, 0.036], [0.001, 0.036]], 12); k.at(mul(f, [1, 0, 0, 0, 0, 1, 0, -1, 0, 0, y, 0])).lathe([[0.001, -0.036], [0.01, -0.036], [0.01, 0.036], [0.001, 0.036]], 12); k.at(f).use(M.steel).lathe([[0.02, y + 0.03], [0.05, y + 0.04], [0.05, y + 0.052], [0.001, y + 0.052]], 26); k.bolts([0, 1, 2, 3].map((i) => { const q = i / 4 * TAU + PI / 4; return [a - y - 0.04, CY + sin(q) * 0.041, cos(q) * 0.041]; }), [1, 0, 0], 0.007);
}
function bearing(k) { const x = SHAFT[0] - 0.716; k.at(aim([x, CY, 0], [1, 0, 0])).use(M.rubber).lathe([[0.03, -0.012], [0.052, -0.014], [0.052, 0.014], [0.03, 0.012]], 26); k.at(aim([x, CY, 0], [1, 0, 0])).use(M.steel).lathe([[0.029, -0.013], [0.032, -0.013], [0.032, 0.013], [0.029, 0.013]], 24); k.at(SX(x, CY)).use(M.satin).plate(fillet([[-0.105, 0.062], [-0.105, 0.05], [-0.068, 0.05], [-0.052, -0.03], [-0.025, -0.062], [0.025, -0.062], [0.052, -0.03], [0.068, 0.05], [0.105, 0.05], [0.105, 0.062]], 0.008), 0.03, 0.003, { holes: [circle(0.052, 26)] }); k.bolts([[x, CY + 0.05, 0.09], [x, CY + 0.05, -0.09]], [0, -1, 0], 0.0075); }
function diff(k) {
  const x = -1.45, el = (X, ry0, rz0, sq = 0.3) => { const L = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, c = cos(a), s = sin(a), e = 2 + sq * 6, q = 1 / Math.pow(Math.pow(abs(c), e) + Math.pow(abs(s), e), 1 / e); L.push([X, CY + s * ry0 * q, c * rz0 * q]); } return L; };
  k.at(ID).use(M.cast).loft([el(-1.25, 0.05, 0.05, 0), el(-1.29, 0.06, 0.06, 0), el(-1.335, 0.088, 0.09, 0.1), el(-1.37, 0.115, 0.12), el(-1.44, 0.128, 0.135), el(-1.51, 0.122, 0.13), el(-1.535, 0.114, 0.124)]); k.at(aim([-1.25, CY, 0], [1, 0, 0])).lathe([[0.05, 0], [0.054, 0.006], [0.054, 0.02], [0.044, 0.024], [0.02, 0.024]], 26);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, c = cos(a), s = sin(a), d = unit([1, -s * 0.55, -c * 0.55]), R = [0, s, c], S = cross(d, R); k.at([...d, ...unit(cross(S, d)), ...S, -1.31, CY + s * 0.08, c * 0.08]).box(0.12, 0.022, 0.007, 0.002); }
  /* rear cover with cooling fins */
  k.at(SX(-1.541, CY)).use(M.alu).plate(rr(-0.13, 0.13, -0.12, 0.12, 0.04, 5), 0.012, 0.002); k.at(ID).use(M.wrinkle).hull([[-1.547, -0.115, 0.115, CY - 0.105, CY + 0.105, 0.036], [-1.585, -0.104, 0.104, CY - 0.094, CY + 0.094, 0.034]], { b: 0.012, n: 4 }); for (let i = 0; i < 9; i++) k.at(mv(-1.594, CY - 0.072 + i * 0.018, 0)).use(M.alu).box(0.026, 0.0045, 0.18 - abs(i - 4) * 0.008, 0.0015); k.bolts([[-0.118, -0.06], [-0.118, 0.06], [0.118, -0.06], [0.118, 0.06], [-0.06, -0.109], [0.06, -0.109], [-0.06, 0.109], [0.06, 0.109], [0, -0.109], [0, 0.109], [-0.119, 0], [0.119, 0]].map(([z, y]) => [-1.548, CY + y, z]), [-1, 0, 0], 0.0058); k.bolts([[-1.59, CY - 0.083, 0.05]], [-1, 0, 0], 0.009);
  for (const s of [1, -1]) {
    k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]); k.at(aim([x, CY, 0.12], [0, 0, 1])).use(M.cast).lathe([[0.078, 0], [0.07, 0.02], [0.058, 0.03], [0.056, 0.05]], 26); k.use(M.steel).lathe([[0.03, 0.05], [0.055, 0.052], [0.055, 0.064], [0.04, 0.066]], 26);
    for (const X of [-1.36, -1.51]) { k.at(mv(X, CY + 0.118, 0.1)).use(M.cast).box(0.04, 0.05, 0.05, 0.008); k.at(aim([X, CY + 0.138, 0.075], [0, 0, 1])).lathe([[0.026, 0], [0.026, 0.05]], 18); k.at(aim([X, CY + 0.138, 0.072], [0, 0, 1])).use(M.rubber).lathe([[0.001, 0.001], [0.022, 0.0], [0.024, 0.056], [0.001, 0.057]], 18); k.bolts([[X, CY + 0.138, 0.128]], [0, 0, 1], 0.009); }
    k.pop();
  }
}
function halfshaft(k) {
  /* from the final drive to the hub, drawn along +z of the right side */
  const a = [-1.45, CY, 0.186], b = [AXR, 0.36, 0.73], d = sub(b, a), L = hypot(...d), boot = (y0, s) => { const p = [[0.052, y0]]; for (let i = 0; i < 6; i++) { const r = mix(0.05, 0.024, (i + 1) / 6.2), y = y0 + s * (0.012 + i * 0.0145); p.push([r + 0.006, y], [r - 0.004, y + s * 0.007]); } p.push([0.0165, y0 + s * 0.104], [0.0165, y0 + s * 0.118]); if (s < 0) p.reverse(); return p; };
  k.at(aim(a, d)).use(M.steel).lathe([[0.001, 0], [0.05, 0], [0.054, 0.004], [0.054, 0.034], [0.05, 0.036]], 28); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; k.put(k.CAP, mul(aim(a, d), aim([cos(q) * 0.042, 0.0, sin(q) * 0.042], [0, -1, 0], 0.005))); }
  const f = aim(a, d); k.at(f).use(M.hose).lathe(boot(0.036, 1), 26); k.use(M.gun).lathe([[0.0145, 0.12], [0.0145, L - 0.15]], 18); k.lathe([[0.0145, L * 0.48], [0.026, L * 0.48 + 0.003], [0.026, L * 0.48 + 0.04], [0.0145, L * 0.48 + 0.043]], 20); k.use(M.hose).lathe(boot(L - 0.03, -1), 26); k.use(M.steel).lathe([[0.05, L - 0.032], [0.052, L - 0.028], [0.05, L + 0.01], [0.03, L + 0.024], [0.0155, L + 0.03], [0.0155, L + 0.1]], 26);
  for (const y of [0.038, L - 0.033]) k.lathe([[0.052, y - 0.004], [0.0545, y - 0.003], [0.0545, y + 0.003], [0.052, y + 0.004]], 24); for (const y of [0.147, L - 0.142]) k.lathe([[0.0165, y - 0.004], [0.0185, y - 0.003], [0.0185, y + 0.003], [0.0165, y + 0.004]], 14);
}

/* ---------- suspension. A corner is drawn for the right front wheel with x from the axle, the other three are mirrored ---------- */
function corner(k) {
  const bush = (p, r, l) => { k.at(aim(add(p, [1, 0, 0], -l / 2), [1, 0, 0])).use(M.castFine).lathe([[r - 0.003, 0], [r, 0.003], [r, l - 0.003], [r - 0.003, l]], 18); k.use(M.rubber).lathe([[0.0085, -0.004], [r - 0.003, 0.0005]], 14); k.lathe([[r - 0.003, l - 0.0005], [0.0085, l + 0.004]], 14); k.use(M.steel).lathe([[0.001, -0.01], [0.009, -0.01], [0.009, l + 0.01], [0.001, l + 0.01]], 12); };
  const joint = (p, up) => { k.at(aim(p, [0, up, 0])).use(M.castFine).lathe([[0.001, -0.02], [0.02, -0.02], [0.025, -0.015], [0.025, 0.012], [0.021, 0.015]], 20); k.use(M.steel).lathe([[0.001, -0.0225], [0.015, -0.0225], [0.017, -0.02]], 16); k.use(M.rubber).lathe([[0.021, 0.014], [0.023, 0.02], [0.018, 0.028], [0.012, 0.031]], 16); k.use(M.steel).lathe([[0.0085, 0.03], [0.0085, 0.05]], 10); };
  /* forged arms: a thick frame with a thin web in the windows */
  const arm = (y, out, holes, h, web) => { k.at(SY(0, y)).use(M.castFine).plate(out, h, 0.004, { holes }); for (const H of holes) k.at(SY(0, y)).plate(H, web, 0.0005); };
  const lo = fillet([[-0.196, 0.395], [-0.03, 0.738], [0.045, 0.738], [0.19, 0.395], [0.146, 0.395], [0.066, 0.545], [-0.075, 0.545], [-0.152, 0.395]], 0.02, 4), loH = [fillet([[-0.068, 0.565], [0.06, 0.565], [0.034, 0.665], [-0.03, 0.665]], 0.016), fillet([[-0.163, 0.418], [-0.15, 0.418], [-0.088, 0.54], [-0.092, 0.565], [-0.1, 0.548]], 0.005, 2), fillet([[0.157, 0.418], [0.144, 0.418], [0.08, 0.54], [0.085, 0.565], [0.093, 0.548]], 0.005, 2)];
  arm(0.2, lo, loH, 0.026, 0.009); for (const x of [-0.174, 0.168]) bush([x, 0.2, 0.385], 0.024, 0.052); joint([0.008, 0.2, 0.712], 1);
  const up = fillet([[-0.206, 0.535], [-0.03, 0.722], [0.026, 0.722], [0.126, 0.535], [0.094, 0.535], [0.02, 0.655], [-0.03, 0.655], [-0.168, 0.535]], 0.014, 4); arm(0.532, up, [], 0.018, 0.006); for (const x of [-0.19, 0.11]) bush([x, 0.532, 0.522], 0.018, 0.036); joint([0, 0.532, 0.7], -1);
  /* upright with ribs, the hub and its studs */
  k.at(mv(0, 0, 0.742)).use(M.cast).plate(fillet([[-0.034, 0.222], [0.046, 0.222], [0.076, 0.3], [0.165, 0.318], [0.165, 0.35], [0.08, 0.408], [0.03, 0.498], [-0.03, 0.498], [-0.068, 0.43], [-0.128, 0.444], [-0.128, 0.412], [-0.082, 0.392], [-0.082, 0.328], [-0.128, 0.308], [-0.128, 0.276], [-0.068, 0.288]], 0.014, 3), 0.034, 0.005, { holes: [circle(0.05, 26, 0, 0.36)] });
  for (const [x, y, w, h, a] of [[0.004, 0.266, 0.009, 0.075, 0], [0, 0.452, 0.009, 0.075, 0], [0.107, 0.342, 0.085, 0.008, 0.02], [-0.025, 0.268, 0.007, 0.07, -0.14], [0.034, 0.268, 0.007, 0.07, 0.2]]) { k.at(rz(a, x, y, 0.725)).box(w, h, 0.014, 0.003); k.at(rz(a, x, y, 0.761)).box(w, h, 0.012, 0.003); }
  const Z = aim([0, 0.36, 0], [0, 0, 1]); k.at(Z).use(M.cast).lathe([[0.05, 0.757], [0.058, 0.752], [0.06, 0.73], [0.06, 0.7], [0.056, 0.694], [0.046, 0.694]], 28); k.use(M.steel).lathe([[0.046, 0.697], [0.036, 0.699], [0.034, 0.692], [0.018, 0.692]], 26); k.lathe([[0.042, 0.756], [0.042, 0.776], [0.05, 0.782], [0.05, 0.826], [0.044, 0.834], [0.034, 0.834], [0.034, 0.856]], 28); k.at(mv(0, 0.36, 0.8395)).plate(fillet(Array.from({ length: 5 }, (_, i) => [-0.29, 0.29].map((q) => { const a = i / 5 * TAU + 0.3 + q; return [cos(a) * 0.078, sin(a) * 0.078, 0.014]; }).concat([[cos(i / 5 * TAU + 0.3 + PI / 5) * 0.05, sin(i / 5 * TAU + 0.3 + PI / 5) * 0.05, 0.02]])).flat(), 0.014, 3), 0.018, 0.003, { back: true }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, p = [cos(a) * 0.057, 0.36 + sin(a) * 0.057, 0.856]; k.at(aim(p, [0, 0, 1])).use(M.thread).lathe([[0.0072, 0], [0.0072, 0.034], [0.0055, 0.038], [0.001, 0.038]], 10); }
  k.at(Z).use(M.steel).lathe([[0.0165, 0.84], [0.0165, 0.872], [0.013, 0.876], [0.001, 0.876]], 14); k.put(k.HEX, aim([0, 0.36, 0.851], [0, 0, 1], 0.021));
  /* coilover: eye, body, thread, spring, bump stop, top mount */
  const A = [-0.085, 0.226, 0.588], B = [-0.085, 0.742, 0.486], D = sub(B, A), L = hypot(...D), F = aim(A, D);
  for (const s of [1, -1]) k.at(mv(-0.085 + s * 0.023, 0.222, 0.588)).use(M.castFine).box(0.009, 0.05, 0.036, 0.004); k.at(aim([-0.121, 0.228, 0.588], [1, 0, 0])).use(M.steel).lathe([[0.001, 0], [0.0085, 0], [0.0085, 0.072], [0.001, 0.072]], 12); k.put(k.HEX, aim([-0.057, 0.228, 0.588], [1, 0, 0], 0.0095)); k.at(aim([-0.099, 0.228, 0.588], [1, 0, 0])).use(M.alu).lathe([[0.009, 0], [0.018, 0], [0.018, 0.028], [0.009, 0.028]], 18);
  k.at(F).use(M.alu).lathe([[0.012, 0.01], [0.02, 0.022], [0.0245, 0.03], [0.0245, 0.088]], 24); k.use(M.thread).lathe([[0.0262, 0.088], [0.0262, 0.262]], 24); k.use(M.alu).lathe([[0.0262, 0.262], [0.0275, 0.264], [0.0275, 0.28], [0.022, 0.284], [0.008, 0.284]], 24); k.use(M.chrome).lathe([[0.0075, 0.28], [0.0075, 0.45]], 12);
  for (const [y, h] of [[0.142, 0.011], [0.157, 0.013]]) { k.use(M.anod).lathe([[0.026, y], [0.041, y], [0.043, y + 0.002], [0.043, y + h - 0.002], [0.041, y + h], [0.026, y + h]], 26); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.push(F).at(ry(-a, cos(a) * 0.042, y + h / 2, sin(a) * 0.042)).use(M.dark).box(0.004, h * 0.7, 0.007, 0).pop().at(F); } } k.use(M.anod).lathe([[0.043, 0.17], [0.056, 0.171], [0.057, 0.175], [0.05, 0.178], [0.043, 0.19]], 28);
  k.push(F).at(mv(0, 0.176, 0)).use(M.paint); spring(k, 0.26, 0.0485, 0.0066, 6.6, 7); k.pop(); k.at(F).use(M.rubber).lathe([[0.008, 0.37], [0.018, 0.374], [0.021, 0.385], [0.017, 0.393], [0.021, 0.402], [0.017, 0.41], [0.02, 0.42], [0.018, 0.436]], 18); k.use(M.anod).lathe([[0.02, 0.436], [0.055, 0.438], [0.057, 0.442], [0.052, 0.448], [0.03, 0.452], [0.03, 0.462]], 28);
  k.use(M.alu).lathe([[0.03, 0.462], [0.05, 0.464], [0.05, 0.474], [0.026, 0.478], [0.024, 0.488], [0.01, 0.489]], 24); k.use(M.steel).lathe([[0.0085, 0.488], [0.0085, 0.506], [0.001, 0.508]], 12); k.push(F).at(SY(0, 0.469, 0)).use(M.alu).plate(fillet(circle(0.074, 3, 0, 0, 0.5), 0.03, 4), 0.009, 0.002); for (let i = 0; i < 3; i++) { const a = 0.5 + i / 3 * TAU; k.put(k.NUT, aim([cos(a) * 0.05, 0.4735, sin(a) * 0.05], [0, 1, 0], 0.0075)); } k.put(k.HEX, aim([0, 0.488, 0], [0, 1, 0], 0.012)); k.pop();
  /* the gas bottle on a braided line */
  const G = aim([-0.166, 0.262, 0.568], D); k.at(G).use(M.anod).lathe([[0.001, 0], [0.017, 0.001], [0.0205, 0.006], [0.0205, 0.016]], 20); k.use(M.satin).lathe([[0.0195, 0.016], [0.0195, 0.112]], 20); k.use(M.alu).lathe([[0.0205, 0.112], [0.0205, 0.126], [0.016, 0.131], [0.001, 0.131]], 20); k.push(F).at(mv(-0.044, 0.075, 0)).use(M.black).box(0.05, 0.014, 0.02, 0.003).pop();
  braided(k, spline([[-0.166, 0.398, 0.541], [-0.166, 0.425, 0.536], [-0.14, 0.432, 0.55], [-0.112, 0.4, 0.556]], 5), 0.0055, 0, 8);
  /* track rod with its boot and lock nut */
  const t0 = [0.262, 0.252, 0.375], t1 = [0.148, 0.336, 0.702], td = sub(t1, t0), tl = hypot(...td); k.at(aim(t0, td)).use(M.steel).lathe([[0.001, 0], [0.0085, 0], [0.0085, tl - 0.085]], 12); k.use(M.thread).lathe([[0.007, tl - 0.085], [0.007, tl - 0.05]], 10); k.use(M.castFine).lathe([[0.012, tl - 0.06], [0.0125, tl - 0.02], [0.016, tl - 0.012]], 14); k.put(k.HEX, aim(add(t0, unit(td), tl - 0.072), td, 0.0125)); joint([0.148, 0.308, 0.708], 1);
  /* drop link, brake hose, wheel speed sensor */
  const l0 = [0.052, 0.226, 0.57], l1 = [0.098, 0.335, 0.505]; k.at(aim(l0, sub(l1, l0))).use(M.steel).lathe([[0.006, 0], [0.006, hypot(...sub(l1, l0))]], 10); for (const p of [l0, l1]) { k.at(aim(add(p, [-0.011, 0, 0]), [1, 0, 0])).use(M.castFine).lathe([[0.007, 0], [0.013, 0.002], [0.013, 0.02], [0.007, 0.022]], 14); k.bolts([add(p, [0.011, 0, 0])], [1, 0, 0], 0.0072); }
  braided(k, spline([[-0.105, 0.435, 0.76], [-0.1, 0.47, 0.72], [-0.13, 0.5, 0.62], [-0.16, 0.47, 0.5], [-0.18, 0.46, 0.44]], 5), 0.0055, 3, 8); wire(k, [[0.05, 0.42, 0.715], [0.06, 0.45, 0.69], [0.05, 0.49, 0.6], [0.09, 0.47, 0.5], [0.12, 0.45, 0.43]], 0.0035, M.rubber, 5, 6); plug(k, [0.05, 0.408, 0.72], [0, 1, -0.2], 0.7);
}
/* the frame that carries both sides, x from the axle */
function cradle(k, front) {
  const cy = front ? 0.198 : 0.262;
  k.at(ID).use(M.satin).hull([[0.27, -0.33, 0.33, cy - 0.03, cy + 0.03, 0.014], [0.215, -0.33, 0.33, cy - 0.03, cy + 0.03, 0.014]], { b: 0.004 });
  for (let i = 0; i < 5; i++) k.at(mv(0.2425, cy + 0.0305, -0.2 + i * 0.1)).use(M.satin).box(0.034, 0.004, 0.05, 0.0018);
  for (const s of [1, -1]) {
    k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]);
    k.at(ID).use(M.satin).hull([[-0.27, 0.308, 0.352, 0.175, 0.225, 0.01], [0.1, 0.308, 0.352, 0.175, 0.225, 0.01], [0.2, 0.308, 0.352, cy - 0.028, cy + 0.028, 0.01], [0.29, 0.308, 0.352, cy - 0.028, cy + 0.028, 0.01]], { b: 0.004 });
    for (const x of [-0.174, 0.168]) for (const q of [-1, 1]) k.at(mv(x + q * 0.034, 0.2, 0.372)).plate(rr(-0.004, 0.004, -0.03, 0.03, 0.003, 2), 0.05, 0.0015);
    for (const x of [-0.25, 0.27]) { k.at(aim([x, front || x < 0 ? 0.165 : cy - 0.032, 0.33], [0, 1, 0])).use(M.rubber).lathe([[0.012, -0.002], [0.027, 0], [0.027, 0.012]], 20); k.use(M.steel).lathe([[0.012, 0.066], [0.02, 0.068], [0.02, 0.072], [0.001, 0.073]], 14); k.bolts([[x, front || x < 0 ? 0.165 : cy - 0.032, 0.33]], [0, -1, 0], 0.0105); }
    /* tubular towers to the upper arms and to the top of the damper */
    const T0 = [-0.19, 0.532, 0.498], T1 = [0.11, 0.532, 0.498], top = [-0.085, 0.7, 0.44], leg = (a, b, r = 0.0125) => { k.at(ID).use(M.satin).tube([a, b], r, 12); for (const [p, q] of [[a, b], [b, a]]) k.at(aim(p, sub(q, p))).lathe([[r + 0.005, -0.004], [r + 0.0045, 0.003], [r, 0.008]], 12); };
    leg([-0.215, 0.222, 0.33], [T0[0], T0[1] - 0.01, 0.478]); leg([0.135, 0.222, 0.33], [T1[0], T1[1] - 0.01, 0.478]); leg([-0.215, 0.53, 0.478], [0.135, 0.53, 0.478]); leg([-0.2, 0.53, 0.478], top); leg([0.1, 0.53, 0.478], top); leg([-0.03, 0.222, 0.33], [-0.18, 0.5, 0.468], 0.0095);
    for (const p of [T0, T1]) for (const q of [-1, 1]) k.at(mv(p[0] + q * 0.024, 0.532, 0.505)).use(M.satin).box(0.006, 0.044, 0.05, 0.002);
    k.at(aim([-0.085, 0.722, 0.49], [0, 0.98, -0.194])).use(M.satin).lathe([[0.046, -0.014], [0.062, -0.013], [0.064, -0.009], [0.064, -0.002], [0.046, -0.001], [0.046, -0.014]], 24); k.at(mv(-0.085, 0.708, 0.445)).box(0.06, 0.02, 0.04, 0.005);
    /* anti-roll bar: half of it, its rubber and clamp, the arm to the drop link */
    k.at(ID).use(M.paint).tube(bend([[0.236, 0.268 + (front ? 0 : 0.07), 0], [0.236, 0.268 + (front ? 0 : 0.07), 0.4], [0.205, 0.285, 0.462], [0.1, 0.337, 0.482]], 0.035, 5), 0.0115, 14, { cap: 1 }); const by = 0.268 + (front ? 0 : 0.07); k.at(mv(0.236, by, 0.27)).use(M.rubber).box(0.036, 0.034, 0.034, 0.008); k.at(mv(0.236, by, 0.27)).use(M.zinc).box(0.044, 0.041, 0.022, 0.006); k.at(mv(0.236, by - 0.02, 0.27)).box(0.08, 0.004, 0.024, 0.001); k.bolts([[0.268, by - 0.018, 0.27], [0.204, by - 0.018, 0.27]], [0, 1, 0], 0.006);
    k.pop();
  }
  /* shear plate under the sump, pressed holes */
  const w = front ? 0.3 : 0.215; k.at(SY(-0.14, 0.137)).use(M.alu).plate(fillet([[-0.12, -w], [0.12, -w * 0.8], [0.12, w * 0.8], [-0.12, w]], 0.02), 0.006, 0.0015, { holes: [-0.6, -0.2, 0.2, 0.6].map((q) => circle(0.03, 18, 0, q * w)) }); for (const q of [-0.6, -0.2, 0.2, 0.6]) k.at(aim([-0.14, 0.134, q * w], [0, 1, 0])).lathe([[0.034, 0.006], [0.031, 0.009], [0.0295, 0.004]], 18); k.bolts([[-0.245, -0.9], [-0.245, 0.9], [-0.035, -0.74], [-0.035, 0.74]].map(([x, q]) => [x, 0.134, q * w]), [0, -1, 0], 0.0065);
}
function subframeF(k) {
  cradle(k, true);
  /* steering rack: housing, gaiters, pinion tower, electric motor */
  const y = 0.252, x = 0.292; k.at(aim([x, y, -0.25], [0, 0, 1])).use(M.castFine).lathe([[0.022, 0], [0.026, 0.004], [0.026, 0.02], [0.022, 0.026], [0.022, 0.47], [0.026, 0.476], [0.026, 0.496], [0.022, 0.5]], 22);
  for (const s of [1, -1]) { const g = [[0.0265, 0.246]]; for (let i = 0; i < 7; i++) { const r = mix(0.029, 0.02, i / 6), q = 0.258 + i * 0.013; g.push([r, q], [r - 0.007, q + 0.0065]); } g.push([0.0115, 0.352]); k.at(aim([x, y, 0], [0, 0, s])).use(M.hose).lathe(g, 20); k.use(M.steel).lathe([[0.0085, 0.34], [0.0085, 0.372], [0.001, 0.374]], 12); k.lathe([[0.0275, 0.249], [0.0285, 0.25], [0.0285, 0.255], [0.0275, 0.256]], 20); k.at(mv(x - 0.02, y - 0.022, s * 0.19)).use(M.castFine).box(0.05, 0.022, 0.03, 0.005); k.bolts([[x - 0.032, y - 0.01, s * 0.19]], [0, 1, 0], 0.0075); }
  k.at(aim([x - 0.004, y - 0.02, -0.15], [-0.25, 1, -0.15])).use(M.castFine).lathe([[0.024, 0], [0.029, 0.006], [0.029, 0.052], [0.023, 0.06], [0.012, 0.063]], 22); k.use(M.steel).lathe([[0.009, 0.06], [0.009, 0.1]], 12); k.at(aim([x + 0.035, y + 0.012, 0.02], [0, 0, 1])).use(M.black).lathe([[0.001, 0], [0.026, 0.001], [0.03, 0.005], [0.03, 0.095], [0.026, 0.1], [0.001, 0.1]], 24); k.at(mv(x + 0.03, y + 0.012, -0.012)).use(M.castFine).box(0.055, 0.052, 0.066, 0.008); k.at(mv(x + 0.035, y + 0.05, -0.01)).use(M.black).box(0.045, 0.026, 0.055, 0.004);
}
function subframeR(k) {
  cradle(k, false); for (const s of [1, -1]) { k.at(mv(0.25, 0.262, s * 0.352)).use(M.satin).box(0.04, 0.05, 0.02, 0.004); }
  k.at(mv(0.1, CY + 0.138, 0)).use(M.satin).hull([[-0.02, -0.062, 0.062, -0.02, 0.02, 0.012], [0.02, -0.062, 0.062, -0.02, 0.02, 0.012]], { b: 0.004 });
}

/* ---------- brakes ---------- */
function disc(k) {
  const Z = aim([0, 0.36, 0], [0, 0, 1]); k.at(Z).use(M.disc).lathe([[0.1935, 0.817], [0.1235, 0.817]], 60, { disc: 1 }); k.lathe([[0.1235, 0.783], [0.1935, 0.783]], 60, { disc: 1 });
  k.use(M.gun).lathe([[0.1235, 0.817], [0.1235, 0.806], [0.195, 0.806], [0.195, 0.8155], [0.1935, 0.817]], 48); k.lathe([[0.1935, 0.783], [0.195, 0.7845], [0.195, 0.794], [0.1235, 0.794], [0.1235, 0.783]], 48);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; k.at(mul(Z, mul(ry(-a), ry(0.5, 0.158, 0.8, 0)))).use(M.iron).box(0.07, 0.013, 0.0042, 0); }
  k.at(Z).use(M.satin).lathe([[0.086, 0.8], [0.094, 0.8], [0.108, 0.7965], [0.1275, 0.7965], [0.1275, 0.8035], [0.11, 0.8035], [0.1, 0.81], [0.0965, 0.85], [0.092, 0.8555], [0.034, 0.8555], [0.034, 0.8495], [0.086, 0.8495], [0.09, 0.8]], 40);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.1; k.at(mul(Z, mv(cos(a) * 0.1185, 0.8, sin(a) * 0.1185))).use(M.alu).lathe([[0.0095, -0.0095], [0.0095, 0.0105], [0.0055, 0.012], [0.001, 0.0105]], 9); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.at(mul(Z, mv(cos(a) * 0.076, 0.8558, sin(a) * 0.076))).use(M.dark).lathe([[0.0095, 0], [0.001, 0.0002]], 14); }
}
function caliper(k) {
  const c = [0, 0.36], A = (d) => (180 + d) / 180 * PI, AR = (r, a, b, n) => arc(r, A(a), A(b), n, ...c);
  const half = fillet([...AR(0.213, -41, 41, 9), ...AR(0.13, 34, 14, 2), ...AR(0.122, 9, -9, 2), ...AR(0.13, -14, -34, 2)], 0.009, 1);
  k.at(mv(0, 0, 0.8425)).use(M.paint).plate(half, 0.036, 0.007); k.at([1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0.757]).plate(half, 0.036, 0.007);
  for (const [a, b] of [[-41, -27], [27, 41]]) k.at(mv(0, 0, 0.8)).plate(fillet([...AR(0.2135, a, b, 3), ...AR(0.1985, b, a, 3)], 0.004, 2), 0.085, 0.002); k.at(mv(0, 0, 0.8)).plate(fillet([...AR(0.2165, -6, 6, 2), ...AR(0.2, 6, -6, 2)], 0.004, 2), 0.09, 0.003);
  /* humps over the pistons */
  for (const [z, s] of [[0.8605, 1], [0.739, -1]]) for (const [a, r] of [[-23, 0.022], [0, 0.0245], [23, 0.0265]]) { const p = [c[0] + cos(A(a)) * 0.168, c[1] + sin(A(a)) * 0.168, z]; k.at(aim(p, [0, 0, s])).use(M.paint).lathe([[r + 0.004, -0.001], [r + 0.001, 0.0015], [r - 0.001, 0.0055], [r - 0.004, 0.007], [r - 0.0065, 0.005], [0.001, 0.005]], 18); }
  for (const [z, s] of [[0.861, 1], [0.7385, -1]]) k.bolts([-35.5, 35.5].map((a) => [c[0] + cos(A(a)) * 0.198, c[1] + sin(A(a)) * 0.198, z]), [0, 0, s], 0.0072, M.bolt, k.CAP);
  /* pads, their pins and the spring */
  for (const s of [1, -1]) { k.at(mv(0, 0, 0.8 + s * 0.0215)).use(M.pad).plate(fillet([...AR(0.193, -25, 25, 8), ...AR(0.134, 25, -25, 8)], 0.004, 2), 0.009, 0.001); k.at(mv(0, 0, 0.8 + s * 0.028)).use(M.zinc).plate(fillet([...AR(0.206, -22, 22, 8), ...AR(0.134, 25, -25, 8)], 0.004, 2), 0.005, 0.001); }
  for (const a of [-15, 15]) { const p = [cos(A(a)) * 0.203, 0.36 + sin(A(a)) * 0.203]; k.at(ID).use(M.steel).tube([[p[0], p[1], 0.752], [p[0], p[1], 0.866]], 0.0034, 8, { cap: 1 }); } k.at(mul(mv(...c, 0.8), rz(PI))).use(M.steel).plate(fillet([...arc(0.2075, -0.33, 0.33, 6), ...arc(0.2063, 0.33, -0.33, 6)], 0, 1), 0.02, 0.0004);
  /* bleed screws, the pipe between the halves, the hose block */
  for (const z of [0.757, 0.8425]) { const a = A(-41), p = [cos(a) * 0.196, 0.36 + sin(a) * 0.196, z], d = [-sin(a) * -1, cos(a) * -1, 0]; k.at(aim(p, d)).use(M.steel).lathe([[0.006, -0.002], [0.006, 0.006], [0.0038, 0.008], [0.0038, 0.016], [0.0046, 0.018], [0.003, 0.022]], 8); k.at(aim(p, d)).use(M.rubber).lathe([[0.0056, 0.014], [0.0056, 0.024], [0.001, 0.026]], 8); }
  const e = A(41), q = [cos(e) * 0.2, 0.36 + sin(e) * 0.2], g = [sin(e) * -1, cos(e)]; k.at(ID).use(M.steel).tube(bend([[q[0], q[1], 0.757], [q[0] + g[0] * 0.014, q[1] + g[1] * 0.014, 0.757], [q[0] + g[0] * 0.014, q[1] + g[1] * 0.014, 0.8425], [q[0], q[1], 0.8425]], 0.008, 4), 0.0026, 7); for (const z of [0.757, 0.8425]) k.put(k.HEX, aim([q[0], q[1], z], [g[0], g[1], 0], 0.0052));
}

/* ---------- exhaust ---------- */
function exhaust(k) {
  const P = 0.031, weld = (path, s, r = P) => { k.at(along(path, s)).use(M.gun).lathe([[r - 0.001, -0.005], [r + 0.0022, -0.0022], [r + 0.0022, 0.0022], [r - 0.001, 0.005]], 14); }, flange = (p, d) => { const f = aim(p, d); k.at(mul(f, [1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0])).use(M.steel).plate(fillet([[-0.058, 0], [0, 0.044], [0.058, 0], [0, -0.044]], 0.03, 4), 0.014, 0.002); for (const s of [1, -1]) k.push(f).put(k.NUT, aim([s * 0.044, 0.007, 0], [0, 1, 0], 0.0065)).put(k.HEX, aim([s * 0.044, -0.007, 0], [0, -1, 0], 0.0065)).pop(); };
  for (const s of [1, -1]) {
    k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]);
    const p1 = bend([[1.0, TURBO[1], TURBO[2]], [0.925, TURBO[1], TURBO[2]], [0.84, 0.19, 0.27], [0.76, 0.17, 0.215], [0.66, 0.166, 0.205]], 0.13, 7), p2 = bend([[0.39, 0.166, 0.205], [0.3, 0.166, 0.2], [0.18, 0.166, 0.085], [0.02, 0.166, 0.046], [-0.14, 0.166, 0.085], [-0.2, 0.166, 0.085]], 0.16, 6), p3 = bend([[-0.7, 0.166, 0.085], [-1.02, 0.166, 0.085], [-1.17, 0.168, 0.268], [-1.72, 0.168, 0.275], [-1.86, 0.205, 0.36]], 0.2, 8);
    k.at(ID).use(M.inox).tube(p1, P, 18, { tint: (q, m) => burnt(0.12 + q * 0.95, m), bore: 1 }); k.tube(p2, P, 18); k.tube(p3, P, 18); for (const [p, q] of [[p1, 0.34], [p1, 0.72], [p2, 0.2], [p2, 0.82], [p3, 0.24], [p3, 0.55], [p3, 0.8]]) weld(p, q); flange([0.995, TURBO[1], TURBO[2]], [-1, 0, 0]);
    k.at(aim([1.006, TURBO[1], TURBO[2]], [-1, 0, 0])).use(M.steel).lathe([[0.03, 0], [0.05, 0], [0.05, 0.008], [0.032, 0.01]], 20);
    /* catalyst: an oval can with cones and a pressed heat shield */
    k.at(ID).use(M.inox).hull([[0.685, 0.172, 0.238, 0.133, 0.199, 0.033], [0.62, 0.135, 0.275, 0.124, 0.21, 0.042], [0.615, 0.13, 0.28, 0.122, 0.212, 0.044], [0.43, 0.13, 0.28, 0.122, 0.212, 0.044], [0.425, 0.135, 0.275, 0.124, 0.21, 0.042], [0.36, 0.172, 0.238, 0.133, 0.199, 0.033]], { b: 0, n: 4, cap: false }); for (const x of [0.6, 0.445]) k.band(x, 0.009, 0.13, 0.28, 0.122, 0.212, 0.044, 0.0032, 4); for (let i = 0; i < 6; i++) k.at(mv(0.522, 0.2125, 0.155 + i * 0.02)).use(M.foil).box(0.11, 0.005, 0.009, 0.0022);
    k.at(aim([0.72, 0.186, 0.216], [0.2, 1, 0.5])).use(M.steel).lathe([[0.011, 0.005], [0.011, 0.016], [0.0085, 0.018], [0.0085, 0.045], [0.0055, 0.048], [0.0055, 0.056]], 12); wire(k, [[0.731, 0.236, 0.243], [0.72, 0.27, 0.25], [0.66, 0.29, 0.235], [0.6, 0.285, 0.21]], 0.0035, M.rubber);
    flange([0.335, 0.166, 0.2025], [1, 0, 0.05]); flange([-0.79, 0.166, 0.085], [1, 0, 0]);
    /* rear silencer with swaged ends, a seam and two tips */
    k.at(ID).use(M.inox).hull([[-1.835, 0.235, 0.625, 0.158, 0.297, 0.062], [-2.175, 0.235, 0.625, 0.158, 0.297, 0.062]], { b: 0.012, n: 4 }); for (const x of [-1.848, -2.162]) k.band(x, 0.008, 0.235, 0.625, 0.158, 0.297, 0.062, 0.004, 4); for (const x of [-1.93, -2.005, -2.08]) k.band(x, 0.014, 0.235, 0.625, 0.158, 0.297, 0.062, 0.0022, 4);
    for (const z of [0.365, 0.495]) { k.at(aim([-2.17, 0.228, z], [-1, 0, 0])).use(M.inox).lathe([[0.034, 0], [0.034, 0.03]], 20); k.use(M.steel).lathe([[0.036, 0.022], [0.0385, 0.024], [0.0385, 0.044], [0.036, 0.046]], 20); k.at(aim([-2.17, 0.228, z], [-1, 0, 0])).use(M.carbon).lathe([[0.04, 0.05], [0.046, 0.058], [0.047, 0.07], [0.047, 0.222]], 32, { un: TAU * 0.047 }); k.use(M.chrome).lathe([[0.047, 0.222], [0.0485, 0.226], [0.0475, 0.238], [0.044, 0.241], [0.041, 0.237], [0.039, 0.16]], 32); k.use(M.gun).lathe([[0.039, 0.16], [0.032, 0.15], [0.032, 0.03], [0.001, 0.028]], 24); }
    for (const [x, z] of [[-1.9, 0.63], [-2.11, 0.63], [-1.45, 0.31]]) { const y = x > -1.5 ? 0.185 : 0.24; k.at(ID).use(M.steel).tube(bend([[x, y, z - 0.012], [x, y + 0.005, z + 0.022], [x, y + 0.045, z + 0.026], [x + 0.03, y + 0.05, z + 0.026]], 0.012, 3), 0.005, 7, { cap: 1 }); k.at(mv(x + 0.024, y + 0.066, z + 0.026)).use(M.rubber).plate(rr(-0.007, 0.007, -0.028, 0.028, 0.006, 3), 0.024, 0.003); }
    k.pop();
  }
  /* the crossing of the two pipes and the middle silencer */
  k.at(mv(0.02, 0.166, 0)).use(M.inox).hull([[-0.11, -0.066, 0.066, -P, P, 0.029], [0, -0.052, 0.052, -P * 1.02, P * 1.02, 0.03], [0.11, -0.066, 0.066, -P, P, 0.029]], { b: 0.01, n: 4 });
  k.at(ID).hull([[-0.215, -0.15, 0.15, 0.124, 0.208, 0.04], [-0.69, -0.15, 0.15, 0.124, 0.208, 0.04]], { b: 0.014, n: 4 }); for (const x of [-0.228, -0.677]) k.band(x, 0.008, -0.15, 0.15, 0.124, 0.208, 0.04, 0.0036, 4); for (let i = 0; i < 5; i++) k.at(mv(-0.452, 0.2085, -0.08 + i * 0.04)).box(0.36, 0.006, 0.014, 0.0028);
}

/* ---------- cooling ---------- */
/* a finned core in the plane (z, y), flow along x: real tubes, the fins between them are drawn by the shader */
function core(k, x, y, z, w, h, d, rows) { const p = h / rows; k.push([0, 0, 1, 0, 1, 0, -1, 0, 0, x, y, z]); for (let i = 0; i <= rows; i++) k.at(mv(0, -h / 2 + i * p, 0)).use(M.alu).box(w, p * 0.26, d, 0.0008); k.use(M.fins); const D = d / 2 - 0.0035; for (let i = 0; i < rows; i++) { const y0 = -h / 2 + (i + 0.13) * p, y1 = y0 + p * 0.74; for (const s of [1, -1]) { k.at(ID); k.f = k.st[k.st.length - 1]; const q = [[-w / 2, y0], [w / 2, y0], [w / 2, y1], [-w / 2, y1]].map(([a, b]) => k.v(a, b, D * s, 0, 0, s, a, (b - y0) / (y1 - y0))); k.quad(...q); } } k.pop(); }
function radiator(k) {
  const y = 0.425; k.push(rz(0.09, 2.03, y, 0)); const a = [0.02, 0]; core(k, a[0], 0, 0, 0.6, 0.37, 0.034, 26);
  for (const s of [1, -1]) { k.at(ID).use(M.castFine).hull([[a[0] - 0.026, s > 0 ? 0.298 : -0.352, s > 0 ? 0.352 : -0.298, -0.192, 0.192, 0.016], [a[0] + 0.026, s > 0 ? 0.298 : -0.352, s > 0 ? 0.352 : -0.298, -0.192, 0.192, 0.016]], { b: 0.01, n: 4 }); for (let i = 0; i < 8; i++) k.at(mv(a[0], -0.154 + i * 0.044, s * 0.353)).box(0.034, 0.006, 0.006, 0.002); for (const e of [-0.204, 0.204]) { k.at(mv(a[0], e, s * 0.27)).use(M.rubber).lathe([[0.001, -0.011], [0.013, -0.011], [0.013, 0.011], [0.001, 0.011]], 14); } }
  for (const e of [-0.189, 0.189]) k.at(mv(a[0], e, 0)).use(M.alu).box(0.044, 0.008, 0.62, 0.002);
  /* filler neck and cap, drain, outlets towards the engine */
  k.at(mv(a[0], 0.19, 0.325)).use(M.alu).lathe([[0.019, 0], [0.019, 0.014], [0.023, 0.017], [0.023, 0.02]], 20); k.use(M.steel).lathe([[0.03, 0.017], [0.032, 0.02], [0.032, 0.027], [0.026, 0.031], [0.012, 0.031], [0.01, 0.027], [0.001, 0.027]], 24); for (const s of [1, -1]) k.at(mv(a[0], 0.213, 0.325 + s * 0.032)).box(0.014, 0.007, 0.014, 0.002);
  for (const [yy, z] of [[0.12, -0.325], [-0.13, 0.325]]) k.at(aim([a[0] - 0.022, yy, z], [-1, 0, 0])).use(M.alu).lathe([[0.026, 0], [0.019, 0.008], [0.019, 0.03], [0.021, 0.034], [0.018, 0.036]], 18);
  /* shroud with two fans */
  const X = -0.028, hole = (z) => circle(0.136, 36, z, 0); k.at(SX(X)).use(M.black).plate(rr(-0.295, 0.295, -0.178, 0.178, 0.02), 0.02, 0.004, { holes: [hole(-0.146), hole(0.146)] });
  for (const z of [-0.146, 0.146]) { k.at(aim([X + 0.01, 0, z], [-1, 0, 0])).use(M.black).lathe([[0.136, 0], [0.136, 0.036], [0.141, 0.038], [0.1415, 0.018]], 36, {}); for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + (z > 0 ? 0.5 : 0.1); k.at([0, sin(q), cos(q), 0, -cos(q), sin(q), 1, 0, 0, X - 0.03, sin(q) * 0.09, z + cos(q) * 0.09]).box(0.098, 0.012, 0.007, 0.002); }
    k.at(aim([X - 0.036, 0, z], [1, 0, 0])).use(M.steel).lathe([[0.001, -0.004], [0.03, -0.003], [0.034, 0.002], [0.034, 0.016]], 22); k.at(aim([X - 0.006, 0, z], [1, 0, 0])).use(M.satin).lathe([[0.001, -0.014], [0.04, -0.013], [0.044, -0.008], [0.044, 0.012]], 24); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU, L = []; for (let j = 0; j <= 4; j++) { const s = j / 4, r = mix(0.042, 0.13, s), sw = q + 0.42 * s * s, w = mix(0.018, 0.026, s), tw = mix(0.85, 0.42, s), c = cos(sw), d = sin(sw); L.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([e, f]) => { const u = e * w, t = f * 0.0012, ax = u * sin(tw) + t * cos(tw), tn = u * cos(tw) - t * sin(tw); return [X - 0.004 + ax, d * r + c * tn, z + c * r - d * tn]; })); } k.at(ID).loft(L.flatMap((r) => [r]), { cap: 1 }); } }
  k.pop();
  /* top hose to the thermostat, bottom hose to the pump */
  hose(k, spline([[1.985, 0.545, -0.325], [1.93, 0.55, -0.325], [1.86, 0.57, -0.27], [1.76, 0.592, -0.15], [1.7, 0.588, -0.1], [1.645, 0.566, -0.088]], 6), 0.0225, M.hose, 3, 16); hose(k, spline([[1.995, 0.295, 0.325], [1.93, 0.29, 0.325], [1.84, 0.262, 0.27], [1.75, 0.246, 0.16], [1.7, 0.246, 0.115], [1.648, 0.247, 0.098]], 6), 0.0225, M.hose, 3, 16);
}
function intercooler(k) {
  const x = 2.17, y = 0.3; core(k, x, y, 0, 0.5, 0.17, 0.072, 9); for (const e of [-0.09, 0.09]) k.at(mv(x, y + e, 0)).use(M.alu).box(0.076, 0.012, 0.52, 0.002);
  const tank = (s) => { const L = [], st = [[0.248, 0.037, 0.093, 0.008], [0.262, 0.037, 0.093, 0.008], [0.3, 0.034, 0.084, 0.016], [0.335, 0.03, 0.062, 0.026], [0.352, 0.024, 0.04, 0.022]]; for (const [z, a, b, r] of st) L.push(rr(-a, a, -b, b, r, 4).map(([p, q]) => [x + p, y + q, s * z])); k.at(ID).use(M.castFine).loft([L[0], L[1], L[1], ...L.slice(2)], { cap: 1 }); for (const e of [-0.05, 0, 0.05]) k.at(mv(x + 0.036, y + e, s * 0.275)).box(0.008, 0.006, 0.05, 0.002); };
  tank(1); tank(-1);
  for (const s of [1, -1]) { k.push([1, 0, 0, 0, 1, 0, 0, 0, s, 0, 0, 0]); k.at(aim([x - 0.02, y - 0.03, 0.318], [-1, 0, 0])).use(M.castFine).lathe([[0.034, 0], [0.027, 0.012], [0.027, 0.045]], 20);
    const h = bend([[x - 0.045, y - 0.03, 0.318], [x - 0.13, y - 0.03, 0.318], [1.86, 0.3, 0.44], [1.7, 0.41, 0.425], [1.36, 0.425, 0.42], [1.262, 0.33, 0.43], [1.2, 0.3, 0.465]], 0.055, 5); k.at(ID).use(M.inox).tube(h.slice(6, -7), 0.0262, 18); k.use(M.paint).tube(h.slice(0, 8), 0.029, 18, { bore: 1 }); k.tube(h.slice(-9), 0.029, 18, { bore: 1 }); for (const q of [0.02, 0.19]) k.put(k.CLAMP, along(h, q, 0.029)); k.put(k.CLAMP, along(h, 0.985, 0.029)); k.put(k.CLAMP, along(h, 0.8, 0.029)); k.pop(); }
  /* cold side: up and over to the throttle */
  const c = bend([[x, y + 0.08, 0.292], [x, 0.5, 0.36], [2.09, 0.7, 0.385], [1.93, 0.735, 0.31], [1.78, 0.712, 0.02], [1.69, 0.705, 0.0], [1.6, 0.705, 0.0]], 0.075, 6); k.at(ID).use(M.inox).tube(c.slice(5, -11), 0.0325, 20); k.use(M.paint).tube(c.slice(0, 7), 0.036, 20, { bore: 1 }); k.tube(c.slice(-13), 0.0365, 20, { bore: 1 }); for (const q of [0.03, 0.17, 0.64, 0.975]) k.put(k.CLAMP, along(c, q, 0.0362)); k.at(aim([1.93, 0.73, 0.3], [0, 1, 0.2])).use(M.alu).lathe([[0.012, 0.02], [0.012, 0.038], [0.017, 0.04], [0.017, 0.05], [0.001, 0.051]], 14); plug(k, [1.95, 0.79, 0.306], [0, -1, -0.2], 0.8);
}

/* ---------- fuel: a saddle tank over the shaft, pump, filler, lines to the engine ---------- */
function fuel(k) {
  const st = (e = 0) => [[-0.545, 0.765, 1.085, 0.19, 0.355, 0.05], [-0.515, 0.735, 1.115, 0.163, 0.382, 0.045], [-0.215, 0.735, 1.115, 0.163, 0.382, 0.045], [-0.178, 0.74, 1.11, 0.19, 0.382, 0.04], [-0.15, 0.745, 1.105, 0.3, 0.382, 0.03], [-0.128, 0.75, 1.1, 0.342, 0.382, 0.018]].map((s) => s); const L = st(), R = L.map(([z, ...a]) => [-z, ...a]).reverse();
  k.push([0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, 0]); k.at(ID).use(M.alu).hull([...L, ...R], { b: 0.012, n: 5 });
  /* pressed beads, weld seam, straps */
  for (const s of [1, -1]) { for (const z of [0.262, 0.452]) k.at(ID).use(M.alu).band(s * z, 0.011, 0.735, 1.115, 0.163, 0.382, 0.045, 0.0034); k.use(M.satin).band(s * 0.36, 0.0195, 0.735, 1.115, 0.163, 0.382, 0.045, 0.0042); }
  k.pop();
  for (const s of [1, -1]) for (const x of [-0.708, -1.142]) { k.at(mv(x, 0.372, s * 0.36)).use(M.satin).box(0.05, 0.005, 0.038, 0.0015); k.bolts([[x + (x > -1 ? 0.01 : -0.01), 0.3745, s * 0.36]], [0, 1, 0], 0.0085); k.at(mv(x + (x > -1 ? -0.02 : 0.02), 0.35, s * 0.36)).box(0.005, 0.046, 0.038, 0.0015); }
  k.at(mv(-0.925, 0.385, 0)).use(M.gun).box(0.36, 0.004, 0.006, 0.0018);
  /* pump on the right, level sender on the left: a ring of screws, a lid, plugs */
  const mod = (x, z, r, n) => { k.at(mv(x, 0.382, z)).use(M.anod).lathe([[r - 0.012, 0], [r, 0], [r, 0.007], [r - 0.002, 0.009], [r - 0.017, 0.009], [r - 0.019, 0.006]], 40); k.bolts(circle(r - 0.0085, n, x, z).map(([a, b]) => [a, 0.391, b]), [0, 1, 0], 0.0042, M.bolt, k.CAP); k.at(mv(x, 0.382, z)).use(M.black).lathe([[r - 0.019, 0.006], [r - 0.021, 0.012], [r - 0.03, 0.014], [0.001, 0.014]], 32); };
  mod(-0.9, 0.335, 0.078, 14); mod(-0.9, -0.335, 0.06, 10); k.at(mv(-0.91, 0.402, 0.335)).use(M.black).box(0.05, 0.02, 0.04, 0.004); plug(k, [-0.91, 0.425, 0.32], [0, -1, 0], 1); plug(k, [-0.9, 0.412, -0.335], [0, -1, 0], 1); k.at(mv(-0.952, 0.402, 0.335)).use(M.steel).lathe([[0.012, -0.01], [0.012, 0.01], [0.009, 0.014], [0.001, 0.014]], 14);
  wire(k, [[-0.91, 0.442, 0.32], [-0.915, 0.462, 0.3], [-0.94, 0.45, 0.2], [-0.95, 0.418, 0.08], [-0.95, 0.412, -0.1], [-0.93, 0.436, -0.27], [-0.902, 0.445, -0.33], [-0.9, 0.428, -0.335]], 0.0048, M.rubber, 5, 7);
  /* filler neck: funnel, rubber sleeve, cap */
  const nk = spline([[-0.95, 0.31, 0.53], [-0.96, 0.33, 0.6], [-1.0, 0.42, 0.66], [-1.05, 0.54, 0.695], [-1.08, 0.63, 0.735]], 6); k.at(ID).use(M.alu).tube(nk, 0.0255, 18); k.use(M.hose).tube(nk.slice(8, 15), 0.0295, 18); for (const q of [0.35, 0.57]) k.put(k.CLAMP, along(nk, q, 0.0296)); k.at(along(nk, 1)).use(M.alu).lathe([[0.026, -0.03], [0.042, -0.006], [0.042, 0.004], [0.034, 0.006]], 26); k.use(M.anod).lathe([[0.036, 0.004], [0.036, 0.018], [0.033, 0.022], [0.012, 0.022], [0.01, 0.018], [0.001, 0.018]], 26); k.push(along(nk, 1)).at(mv(0, 0.026, 0)).use(M.anod).box(0.05, 0.012, 0.01, 0.003).pop(); k.at(ID).use(M.alu).tube(spline([[-0.93, 0.36, 0.53], [-0.945, 0.41, 0.6], [-1.0, 0.5, 0.655], [-1.045, 0.585, 0.69]], 6), 0.007, 8);
  /* feed and return: braided lines along the tunnel with a filter in the middle */
  const run = (dz, z0) => spline([[-0.862, 0.43, z0], [-0.8, 0.44, z0 - 0.02], [-0.69, 0.4, 0.29 + dz], [-0.655, 0.27, 0.25 + dz], [-0.6, 0.18, 0.232 + dz], [-0.46, 0.155, 0.232 + dz], [-0.3, 0.155, 0.232 + dz]], 6);
  const a = run(0, 0.36), b = run(0.024, 0.31); for (const [z, x] of [[0.36, -0.868], [0.31, -0.868]]) { k.at(aim([x - 0.03, 0.403, z], [0.7, 0.7, 0])).use(M.gun).lathe([[0.008, 0], [0.008, 0.03]], 12); }
  braided(k, a, 0.0086, 3); const f = aim([-0.255, 0.155, 0.232], [1, 0, 0]); k.at(f).use(M.gun).lathe([[0.008, -0.03], [0.012, -0.012], [0.026, -0.006], [0.028, 0], [0.028, 0.012]], 26); k.use(M.anod).lathe([[0.0265, 0.012], [0.0265, 0.128]], 26); k.use(M.gun).lathe([[0.028, 0.128], [0.028, 0.14], [0.026, 0.146], [0.012, 0.152], [0.008, 0.17]], 26); for (const y of [0.03, 0.11]) { k.at(aim([-0.255 + y, 0.155, 0.232], [1, 0, 0], 0.0268)).put(k.CLAMP); }
  const fr = (dz, x0) => spline([[x0, 0.155, 0.232 + dz], [0.1, 0.155, 0.232 + dz], [0.45, 0.158, 0.262 + dz], [0.72, 0.17, 0.282 + dz], [0.88, 0.25, 0.29 + dz], [0.96, 0.4, 0.27 + dz], [1.0, 0.52, 0.235 + dz], [1.055, 0.592, 0.17 + dz * 2]], 6); braided(k, fr(0, -0.065), 0.0086, 3); braided(k, [...b, ...fr(0.024, -0.1)], 0.007, 3, 9);
  k.at(ID).use(M.alu).tube(bend([[-0.7, 0.39, 0.225], [-0.66, 0.2, 0.208], [-0.6, 0.153, 0.208], [0.4, 0.153, 0.212], [0.78, 0.19, 0.235]], 0.05, 5), 0.0045, 7, { cap: 1 }); for (const x of [-0.52, 0.02, 0.24]) { k.at(mv(x, 0.1665, 0.232)).use(M.black).box(0.018, 0.008, 0.075, 0.002); for (const z of [0.208, 0.232, 0.256]) k.at(mv(x, 0.157, z)).box(0.016, 0.022, 0.0215, 0.005); k.bolts([[x, 0.163, 0.2745]], [0, -1, 0], 0.005); }
}

/* ---------- battery and the wiring loom ---------- */
const BOOT = 0.335;
function battery(k) {
  k.push(mv(-1.99, BOOT + 0.012, 0.42)); k.at(mv(0, 0.004, 0)).use(M.satin).box(0.21, 0.008, 0.31, 0.003); for (const s of [1, -1]) k.at(mv(s * 0.1, 0.016, 0)).box(0.006, 0.02, 0.31, 0.002);
  k.at(mv(0, 0.083, 0)).use(M.black).box(0.175, 0.15, 0.27, 0.006); for (const s of [1, -1]) for (let i = 0; i < 7; i++) k.at(mv(s * 0.0885, 0.075, -0.105 + i * 0.035)).box(0.005, 0.11, 0.009, 0.002); k.at(mv(0, 0.166, 0)).box(0.183, 0.024, 0.278, 0.005); k.at(mv(0, 0.1795, 0)).use(M.gloss).box(0.12, 0.006, 0.24, 0.002);
  /* label on the lid */
  k.at(ID); decal(k, [[-0.05, 0.1829, -0.11], [-0.05, 0.1829, 0.075], [0.04, 0.1829, 0.075], [0.04, 0.1829, -0.11]], [0, 1, 0], A_BATT);
  for (const [z, m] of [[0.105, M.red], [-0.105, M.black]]) { k.at(mv(0.062, 0.182, z)).use(M.zinc).lathe([[0.0095, 0], [0.0085, 0.018], [0.0075, 0.019], [0.001, 0.019]], 16); k.at(mv(0.062, 0.187, z)).use(M.zinc).lathe([[0.0105, -0.004], [0.0155, -0.003], [0.0155, 0.008], [0.0105, 0.009]], 16); k.at(mv(0.083, 0.189, z)).box(0.026, 0.011, 0.016, 0.002); k.bolts([[0.085, 0.193, z]], [0, 1, 0], 0.006); if (m === M.red) k.at(mv(0.064, 0.204, z)).use(m).box(0.05, 0.014, 0.04, 0.005); }
  /* hold-down with long rods, handle strap */
  k.at(mv(-0.012, 0.186, 0)).use(M.zinc).box(0.022, 0.006, 0.33, 0.002); for (const s of [1, -1]) { k.at(mv(-0.012, 0.005, s * 0.153)).use(M.thread).lathe([[0.0035, 0], [0.0035, 0.2]], 8); k.put(k.NUT, mv(-0.012, 0.189, s * 0.153, 0.0065)); } k.at(ID).use(M.rubber).tube(spline([[-0.075, 0.17, -0.12], [-0.082, 0.205, -0.08], [-0.084, 0.212, 0], [-0.082, 0.205, 0.08], [-0.075, 0.17, 0.12]], 4), 0.0055, 7);
  wire(k, [[0.09, 0.189, 0.105], [0.125, 0.185, 0.105], [0.15, 0.13, 0.1], [0.16, 0.03, 0.06], [0.19, 0.012, -0.05], [0.24, 0.01, -0.2]], 0.0075, M.red, 6, 9); wire(k, [[0.09, 0.189, -0.105], [0.12, 0.18, -0.11], [0.13, 0.09, -0.13], [0.125, 0.012, -0.17], [0.1, 0.006, -0.22]], 0.0075, M.black, 6, 9); k.at(mv(0.1, 0.006, -0.235)).use(M.copper).box(0.02, 0.003, 0.034, 0.001); k.bolts([[0.1, 0.0075, -0.243]], [0, 1, 0], 0.007); k.pop();
}
const WIRES = [M.red, M.blue, M.yellow, M.green, M.orange, M.white, M.black];
function loom(k) {
  /* a bundle: a taped core and bare coloured wires twisted around it */
  const bundle = (pts, r, n, twist = 9) => { const p = spline(pts, 4); k.at(ID).use(M.rubber).tube(p, r * 0.72, 6); for (let i = 0; i < n; i++) { const w = p.map((q, j) => { const f = along(p, j / (p.length - 1)), a = i / n * TAU + j / p.length * twist, c = cos(a) * r, s = sin(a) * r; return [q[0] + f[0] * c + f[6] * s, q[1] + f[1] * c + f[7] * s, q[2] + f[2] * c + f[8] * s]; }); k.use(WIRES[i % 7]); k.unit = 1; k.tube(w, (q) => r * 0.42, 3); k.unit = false; } return p; };
  const sleeve = (p, a, b, r) => { const m = p.length - 1; k.at(ID).use(M.rubber).tube(p.slice(round(a * m), round(b * m) + 1), r, 10, { cap: 1 }); }, tie = (p, s, r) => { k.at(along(p, s)).use(M.black).lathe([[r, -0.003], [r + 0.0022, -0.0025], [r + 0.0022, 0.0025], [r, 0.003]], 14); k.push(along(p, s)).at(mv(r + 0.003, 0, 0)).box(0.006, 0.0065, 0.007, 0.001).pop(); };
  const T = bundle([[0.9, 0.46, -0.5], [0.86, 0.38, -0.56], [0.8, 0.27, -0.61], [0.68, 0.197, -0.64], [0.4, 0.193, -0.645], [0.0, 0.193, -0.645], [-0.4, 0.193, -0.645], [-0.6, 0.21, -0.63], [-0.69, 0.33, -0.6], [-0.78, 0.437, -0.57], [-1.0, 0.44, -0.555], [-1.13, 0.47, -0.53], [-1.24, 0.518, -0.5], [-1.5, 0.52, -0.49], [-1.72, 0.5, -0.49], [-1.82, 0.4, -0.5], [-1.9, 0.352, -0.5], [-2.12, 0.35, -0.48]], 0.0115, 6, 44);
  sleeve(T, 0.0, 0.1, 0.0165); sleeve(T, 0.2, 0.36, 0.0165); sleeve(T, 0.55, 0.68, 0.0165); sleeve(T, 0.86, 0.94, 0.0165); for (const s of [0.13, 0.18, 0.4, 0.46, 0.52, 0.72, 0.79, 0.84, 0.97]) tie(T, s, 0.0148);
  const branch = (pts, r, n, end, conn = 1) => { const p = bundle(pts, r, n, 14); tie(p, 0.25, r * 1.35); tie(p, 0.8, r * 1.35); if (conn) { const e = p[p.length - 1], q = p[p.length - 2], d = unit(sub(e, q)); k.put(k.PLUG, aim(add(e, d, 0.02 * conn), d, conn)); } return p; };
  /* across the front to the control unit, up to the dashboard, into the engine bay */
  branch([[0.84, 0.35, -0.575], [0.86, 0.4, -0.45], [0.86, 0.43, -0.25], [0.855, 0.44, 0.0], [0.84, 0.42, 0.2], [0.78, 0.37, 0.3], [0.7, 0.36, 0.33]], 0.0085, 6, 0, 1.4); branch([[0.88, 0.42, -0.53], [0.9, 0.5, -0.45], [0.87, 0.6, -0.36], [0.8, 0.66, -0.3]], 0.0065, 5, 0, 1.3); branch([[0.9, 0.455, -0.5], [0.95, 0.52, -0.42], [1.0, 0.6, -0.36], [1.04, 0.64, -0.29]], 0.0075, 6, 0, 1.4);
  branch([[0.2, 0.193, -0.645], [0.14, 0.198, -0.6], [0.05, 0.2, -0.52], [0.02, 0.2, -0.44]], 0.0048, 3, 0, 1); branch([[-0.75, 0.42, -0.575], [-0.79, 0.44, -0.5], [-0.86, 0.445, -0.42]], 0.0048, 3, 0, 1); branch([[-1.45, 0.52, -0.49], [-1.5, 0.525, -0.3], [-1.6, 0.525, 0.0], [-1.7, 0.5, 0.2], [-1.79, 0.38, 0.3], [-1.86, 0.352, 0.3]], 0.0062, 5, 0, 1.2); branch([[-2.1, 0.35, -0.48], [-2.19, 0.38, -0.5], [-2.23, 0.47, -0.55], [-2.24, 0.56, -0.6]], 0.0055, 4, 0, 1.2); branch([[-2.0, 0.351, -0.49], [-2.1, 0.352, -0.3], [-2.16, 0.36, 0.1], [-2.2, 0.4, 0.42], [-2.24, 0.52, 0.58]], 0.0055, 4, 0, 1.2);
  /* fuse box: relays and coloured fuses */
  k.push(mul(mv(0.86, 0.53, -0.61), rz(0.25))); k.at(ID).use(M.black).box(0.13, 0.04, 0.17, 0.006); k.at(mv(0, 0.02, 0)).box(0.118, 0.008, 0.158, 0.002); for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { k.at(mv(-0.045 + i * 0.016, 0.03, -0.066 + j * 0.0165)).use([M.red, M.blue, M.yellow, M.green, M.orange][(i * 3 + j * 2) % 5]).box(0.0055, 0.015, 0.0125, 0); } for (let j = 0; j < 5; j++) { k.at(mv(0.036, 0.037, -0.062 + j * 0.031)).use(j % 2 ? M.black : M.satin).box(0.028, 0.028, 0.026, 0.002); } k.pop();
}

/* ---------- control unit ---------- */
const A_PCB = [0, 0, 1024, 724], A_DIAL = [0, 724, 600, 300], A_MAP = [600, 724, 424, 212], A_CPU = [600, 936, 124, 88], A_BATT = [724, 936, 300, 88];
/* a flat picture from the shared texture: corners in the order bottom-left, bottom-right, top-right, top-left */
const decal = (k, c, n, [x, y, w, h], glow = 0) => { const p = 1 / 1024, u = [x * p, (x + w) * p], v = [1 - (y + h) * p, 1 - y * p]; k.use(glow ? M.screen : M.atlas); k.quad(...c.map((q, i) => k.v(q[0], q[1], q[2], ...n, u[i === 1 || i === 2 ? 1 : 0], v[i > 1 ? 1 : 0]))); };
/* chips of the board: x, z, width, depth, kind */
const CHIPS = [[-0.012, -0.012, 0.046, 0.046, "cpu"], [-0.06, -0.03, 0.014, 0.022, "ram"], [-0.06, 0.004, 0.014, 0.022, "ram"], [0.036, -0.03, 0.014, 0.022, "ram"], [0.036, 0.004, 0.014, 0.022, "ram"], [-0.028, -0.055, 0.022, 0.012, "ram"], [0.006, -0.055, 0.022, 0.012, "ram"], [-0.094, 0.028, 0.02, 0.02, "qfp"], [0.082, 0.034, 0.018, 0.018, "qfp"], [-0.095, -0.006, 0.01, 0.012, "so"], [-0.05, 0.042, 0.012, 0.01, "so"], [-0.02, 0.042, 0.012, 0.01, "so"], [0.012, 0.042, 0.012, 0.01, "so"], [0.044, 0.042, 0.012, 0.01, "so"], [0.062, -0.012, 0.01, 0.012, "so"]];
const rand = (s) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function ecu(k) {
  k.push(mul(mv(0.7, 0.335, 0.44), rx(0.12)));
  /* a milled tray with fins along the sides, ears and rubber feet */
  k.at(SY(0, 0.003, 0)).use(M.satin).plate(rr(-0.137, 0.137, -0.102, 0.102, 0.012, 4), 0.006, 0.002); k.at(SY(0, 0.0185, 0)).plate(rr(-0.137, 0.137, -0.102, 0.102, 0.012, 4), 0.027, 0.0025, { holes: [rr(-0.125, 0.125, -0.09, 0.09, 0.008, 3)] });
  k.at(SY(0, 0.0322, 0)).use(M.alu).plate(rr(-0.1345, 0.1345, -0.0995, 0.0995, 0.01, 3), 0.0012, 0.0004, { holes: [rr(-0.1275, 0.1275, -0.0925, 0.0925, 0.0085, 3)], back: false });
  for (const s of [1, -1]) { for (let i = 0; i < 16; i++) k.at(mv(s * 0.1425, 0.017, -0.0825 + i * 0.011)).use(M.satin).box(0.013, 0.026, 0.0032, 0.001); for (const z of [-0.072, 0.072]) { k.at(SY(s * 0.156, 0.004, z)).use(M.satin).plate(fillet([[-0.022, -0.013], [0.013, -0.013], [0.013, 0.013], [-0.022, 0.013]].map(([a, b]) => [a * s, b]), 0.011, 4), 0.008, 0.002); k.bolts([[s * 0.157, 0.008, z]], [0, 1, 0], 0.0062, M.zinc); k.at(mv(s * 0.157, -0.01, z)).use(M.rubber).lathe([[0.001, 0], [0.011, 0], [0.011, 0.01], [0.001, 0.01]], 14); } }
  /* the board, its copper picture on top */
  const Y = 0.0125; k.at(SY(0, Y - 0.0009, 0)).use(surf("#5d7a3a", 0.5, 0)).plate(rr(-0.12, 0.12, -0.085, 0.085, 0.004, 2), 0.0018, 0.0002, { back: false }); k.at(ID); decal(k, [[-0.1195, Y + 0.0002, 0.0845], [0.1195, Y + 0.0002, 0.0845], [0.1195, Y + 0.0002, -0.0845], [-0.1195, Y + 0.0002, -0.0845]], [0, 1, 0], A_PCB);
  k.bolts([[-0.113, -0.078], [0.113, -0.078], [-0.113, 0.078], [0.113, 0.078]].map(([x, z]) => [x, Y, z]), [0, 1, 0], 0.0032, M.steel, k.CAP);
  const pin = (x, z, w, d) => { k.at(mv(x, Y + 0.0009, z)).box(w, 0.0014, d, 0); };
  for (const [x, z, w, d, t] of CHIPS) {
    if (t === "cpu") { k.at(mv(x, Y + 0.0012, z)).use(surf("#1f4d34", 0.45, 0)).box(w, 0.002, d, 0.0004); for (let i = 0; i < 11; i++) for (const s of [1, -1]) { k.at(mv(x - 0.02 + i * 0.004, Y + 0.0026, z + s * 0.0205)).use(i % 3 ? M.chip : M.gold).box(0.0022, 0.0011, 0.0013, 0); k.at(mv(x + s * 0.0205, Y + 0.0026, z - 0.02 + i * 0.004)).box(0.0013, 0.0011, 0.0022, 0); } k.at(SY(x, Y + 0.0036, z)).use(M.alu).plate(rr(-0.0175, 0.0175, -0.0175, 0.0175, 0.003, 3), 0.0032, 0.0008, { back: false }); k.at(SY(x, Y + 0.0058, z)).plate(rr(-0.0145, 0.0145, -0.0145, 0.0145, 0.002, 3), 0.0016, 0.0005, { back: false }); k.at(ID); const q = 0.0125, h = q * 88 / 124; decal(k, [[x - q, Y + 0.00665, z + h], [x + q, Y + 0.00665, z + h], [x + q, Y + 0.00665, z - h], [x - q, Y + 0.00665, z - h]], [0, 1, 0], A_CPU); }
    if (t === "ram") { k.at(mv(x, Y + 0.0009, z)).use(M.chip).box(w, 0.0016, d, 0.0002); k.at(mv(x, Y + 0.0021, z)).box(w * 0.94, 0.0012, d * 0.94, 0.0002); k.at(mv(x + w * 0.34, Y + 0.0028, z - d * 0.38)).use(M.zinc).box(0.0011, 0.0002, 0.0011, 0); }
    if (t === "qfp") { k.at(mv(x, Y + 0.0017, z)).use(M.chip).box(w * 0.86, 0.0024, d * 0.86, 0.0004); k.use(M.zinc); const n = 12, p = w * 0.78 / (n - 1); for (let i = 0; i < n; i++) for (const s of [1, -1]) { pin(x - w * 0.39 + i * p, z + s * d * 0.48, p * 0.45, w * 0.13); pin(x + s * w * 0.48, z - d * 0.39 + i * p, w * 0.13, p * 0.45); } }
    if (t === "so") { k.at(mv(x, Y + 0.0015, z)).use(M.chip).box(w * (w > d ? 1 : 0.62), 0.002, d * (w > d ? 0.62 : 1), 0.0003); k.use(M.zinc); for (let i = 0; i < 4; i++) for (const s of [1, -1]) w > d ? pin(x - w * 0.36 + i * w * 0.24, z + s * d * 0.42, 0.0011, d * 0.24) : pin(x + s * w * 0.42, z - d * 0.36 + i * d * 0.24, w * 0.24, 0.0011); }
  }
  /* power stage: coils, capacitors, a painted heat sink */
  for (let i = 0; i < 6; i++) { k.at(mv(0.0585 + i * 0.0098, Y + 0.0028, -0.041)).use(M.gun).box(0.0078, 0.005, 0.0078, 0.0008); k.at(mv(0.0585 + i * 0.0098, Y + 0.0005, -0.041)).use(M.zinc).box(0.0086, 0.0008, 0.004, 0); k.at(mv(0.0585 + i * 0.0098, Y, -0.0285)).use(M.black).lathe([[0.0043, 0], [0.0043, 0.0014], [0.0038, 0.0016]], 12); k.use(M.alu).lathe([[0.0036, 0.0014], [0.0036, 0.0085], [0.0031, 0.0092], [0.001, 0.0092]], 14); k.use(M.satin).lathe([[0.00365, 0.0056], [0.00365, 0.0085]], 8, { a0: 0.4, a1: 2.6 }); }
  k.at(mv(0.083, Y + 0.003, -0.063)).use(M.anod).box(0.058, 0.004, 0.024, 0.0008); for (let i = 0; i < 11; i++) k.at(mv(0.0565 + i * 0.0053, Y + 0.0095, -0.063)).box(0.0016, 0.011, 0.024, 0.0005);
  /* shield can, crystals, tantalum blocks, small parts in rows */
  k.at(mv(-0.086, Y + 0.0022, -0.055)).use(M.zinc).box(0.044, 0.0044, 0.036, 0.0008); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) k.at(mv(-0.1 + i * 0.007, Y + 0.0044, -0.063 + j * 0.008)).use(M.dark).lathe([[0.0011, 0.0001], [0.0001, 0.0001]], 8); k.at(mv(-0.094, Y + 0.002, 0.0085)).use(M.chrome).box(0.011, 0.0034, 0.0045, 0.0013); k.at(mv(0.088, Y + 0.0012, 0.0115)).box(0.006, 0.002, 0.0035, 0.0005); for (const [x, z] of [[0.09, -0.006], [0.099, -0.006], [0.09, 0.002], [0.099, 0.002]]) k.at(mv(x, Y + 0.0016, z)).use(M.yellow).box(0.006, 0.0028, 0.0034, 0.0004);
  const R = rand(7); for (let i = 0; i < 118; i++) { const g = i % 9, c = (i / 9 | 0), x = -0.074 + c * 0.0122 + (c > 6 ? 0.004 : 0), z = g < 5 ? 0.0305 + (g % 5) * 0.0021 : -0.0705 - (g - 5) * 0.0023; if (x > 0.05 && z < 0) continue; const ho = R() > 0.5; k.at(mv(x, Y + 0.0006, z)).use(M.zinc).box(ho ? 0.0024 : 0.002, 0.0009, 0.0011, 0); k.at(mv(x, Y + 0.0007, z)).use(R() > 0.45 ? M.chip : surf("#8a6a4a", 0.5, 0)).box(ho ? 0.0014 : 0.0011, 0.0011, 0.00115, 0); }
  for (let i = 0; i < 6; i++) k.at(mv(0.063 + i * 0.0075, Y + 0.0008, 0.0555)).use(i === 4 ? surf("#ffb347", 0.3, 0, GLOW, 1) : i === 5 ? surf("#ff5a4a", 0.3, 0, GLOW, 0.25) : M.led).box(0.0032, 0.0014, 0.0018, 0.0003);
  /* two car plugs with gold pins, their shells stand through the wall */
  for (const x of [-0.058, 0.052]) { k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, x, Y + 0.0095, 0.092]).use(M.black).plate(rr(-0.046, 0.046, -0.0095, 0.0125, 0.004, 3), 0.046, 0.0015, { holes: [rr(-0.0425, 0.0425, -0.0062, 0.009, 0.0025, 2)] }); k.at(mv(x, Y + 0.011, 0.076)).use(M.satin).box(0.085, 0.015, 0.008, 0.0005); k.at(mv(x, Y + 0.023, 0.1)).use(M.black).box(0.018, 0.004, 0.02, 0.001); for (let i = 0; i < 17; i++) for (let j = 0; j < 3; j++) k.at(mv(x - 0.0376 + i * 0.0047, Y + 0.0065 + j * 0.0045, 0.0905)).use(M.gold).box(0.0011, 0.0011, 0.022, 0); for (const s of [1, -1]) k.at(mv(x + s * 0.0485, Y + 0.008, 0.1)).use(M.black).box(0.004, 0.012, 0.024, 0.001); }
  k.pop();
}

/* ---------- floor ---------- */
const floorY = (x, z) => { const a = abs(z), toe = sstep(0.76, 0.97, x) * 0.32, seat = sstep(-0.64, -0.7, x) * 0.225, dif = sstep(-1.13, -1.2, x) * 0.1, boot = sstep(-1.7, -1.79, x) * 0.17, base = 0.18 + toe + seat + dif - boot, tun = 1 - sstep(0.112, 0.152, a), top = max(base, 0.395 + sstep(0.35, 0.7, x) * 0.12 + dif * sstep(-1.0, -1.15, x) - boot); return mix(base, top, tun); };
const floorW = (x) => mix(mix(0.8, 0.585, sstep(-1.0, -1.1, x)), 0.7, sstep(-1.86, -1.95, x)) - sstep(0.84, 0.98, x) * 0.16;
function floorpan(k) {
  const xs = [], zs = []; for (const [a, b, n] of [[0.98, 0.74, 8], [0.74, -0.62, 7], [-0.62, -0.72, 5], [-0.72, -1.08, 3], [-1.08, -1.22, 6], [-1.22, -1.68, 3], [-1.68, -1.8, 5], [-1.8, -2.3, 5]]) for (let i = 0; i < n; i++) xs.push(mix(a, b, i / n)); xs.push(-2.3); const h = [0, 0.095, 0.114, 0.125, 0.139, 0.152, 0.2, 0.4, 0.7, 1]; for (let i = h.length - 1; i > 0; i--) zs.push(-h[i]); zs.push(...h);
  const W = (x, q) => { const a = abs(q); return a <= 0.17 ? q : (q < 0 ? -1 : 1) * mix(0.17, floorW(x), (a - 0.17) / 0.83); }, e = 0.004;
  for (const [s, d, m] of [[1, 0, M.ecoat], [-1, -0.004, M.satin]]) { k.at(ID).use(m); const rows = xs.map((x) => zs.map((q) => { const z = W(x, q), y = floorY(x, z), dx = (floorY(x + e, z) - floorY(x - e, z)) / (2 * e), dz = (floorY(x, z + e) - floorY(x, z - e)) / (2 * e); return k.v(x, y + d, z, -dx * s, s, -dz * s, x, z); })); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) k.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); }
  /* folded edge all the way round */
  for (const s of [1, -1]) k.at(ID).use(M.ecoat).tube(xs.map((x) => [x, floorY(x, floorW(x)) + 0.004, s * floorW(x)]), 0.0085, 6); k.tube(zs.map((q) => { const z = W(-2.3, q); return [-2.3, floorY(-2.3, z) + 0.003, z]; }), 0.0085, 6);
  /* pressed beads, cross members with flanges and spot welds, sills */
  const bead = (x0, x1, z, w = 0.02) => { const y = floorY((x0 + x1) / 2, z); k.at(mv((x0 + x1) / 2, y + 0.001, z)).use(M.ecoat).box(abs(x1 - x0), 0.012, w, 0.0055); }, spot = k.rec(() => k.use(M.ecoat, 0.72).lathe([[0.0048, 0.0003], [0.001, 0.0007]], 6));
  for (const s of [1, -1]) {
    for (const z of [0.24, 0.32, 0.4, 0.48, 0.56]) { bead(0.71, 0.4, s * z); bead(-0.32, -0.6, s * z); } for (const z of [0.25, 0.33, 0.41, 0.49]) { bead(-0.76, -1.06, s * z); } for (const z of [0.1, 0.22, 0.34]) bead(-1.27, -1.63, s * z, 0.026); for (const z of [0.08, 0.18, 0.28, 0.38, 0.48, 0.58]) bead(-1.84, -2.24, s * z, 0.024);
    for (const x of [0.22, -0.2]) { k.at(mv(x, 0.212, s * 0.462)).use(M.ecoat).box(0.09, 0.064, 0.6, 0.012); k.at(mv(x, 0.184, s * 0.462)).box(0.13, 0.006, 0.61, 0.002); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) k.put(spot, mv(x + q * 0.056, 0.1872, s * (0.2 + i * 0.064))); for (const z of [0.3, 0.52]) { k.at(mv(x, 0.2445, s * z)).use(M.zinc).lathe([[0.018, 0], [0.017, 0.003], [0.007, 0.0035], [0.0065, -0.006], [0.0001, -0.006]], 14); } }
    /* sill: a box section with round windows */
    k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, -0.02, 0.235, s * 0.807]).use(M.ecoat).plate(fillet([[-0.98, -0.075], [0.9, -0.075], [0.96, 0.1], [-0.92, 0.075], [-1.02, 0.02]], 0.03, 3), 0.052, 0.008, { holes: [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7].map((x) => rr(x - 0.07, x + 0.07, -0.028, 0.03, 0.026, 3)) }); k.at(mv(-0.02, 0.235, s * 0.805)).use(M.ecoat, 0.8).box(1.7, 0.09, 0.012, 0.002);
    for (const [x, z] of [[0.58, 0.68], [-0.45, 0.68], [-2.2, 0.62], [0.55, 0.2], [-1.98, 0.02]]) k.at(mv(x, floorY(x, z), s * z)).use(M.rubber).lathe([[0.024, 0], [0.023, 0.004], [0.017, 0.005], [0.015, 0.002], [0.0001, 0.002]], 18);
    /* arches behind the seats */
    k.at(mv(-1.15, 0.445, s * 0.6)).use(M.ecoat).box(0.14, 0.05, 0.012, 0.004);
  }
  /* tunnel top: the selector hole and the handbrake plinth */
  k.at(mv(0.42, 0.41, 0)).use(M.zinc).box(0.16, 0.005, 0.13, 0.002); k.bolts([[0.36, -0.05], [0.36, 0.05], [0.48, -0.05], [0.48, 0.05]].map(([x, z]) => [x, 0.4125, z]), [0, 1, 0], 0.006); k.at(mv(-0.35, 0.402, 0)).use(M.ecoat).box(0.22, 0.02, 0.11, 0.006); for (let i = 0; i < 12; i++) for (const s of [1, -1]) k.put(spot, mv(0.62 - i * 0.1, 0.1835, s * 0.17));
  k.at(SX(0.976, 0.52)).use(M.ecoat).plate(fillet([[-0.64, -0.03], [-0.16, -0.03], [-0.13, 0.05], [0.13, 0.05], [0.16, -0.03], [0.64, -0.03], [0.64, 0.12], [-0.64, 0.12]], 0.02), 0.01, 0.002); for (const z of [-0.5, -0.38, -0.26, 0.26, 0.38, 0.5]) k.at(mv(0.97, 0.56, z)).box(0.012, 0.11, 0.022, 0.005);
}

/* ---------- cabin ---------- */
function seat(k) {
  /* stations up the seat: x, y, half width, side bolster, thickness of the pad */
  const S = [[0.285, 0.215, 0.205, 0.02, 0.03], [0.272, 0.25, 0.225, 0.04, 0.05], [0.2, 0.262, 0.238, 0.062, 0.07], [0.05, 0.238, 0.248, 0.078, 0.085], [-0.1, 0.212, 0.252, 0.09, 0.08], [-0.195, 0.222, 0.25, 0.1, 0.07], [-0.25, 0.29, 0.246, 0.102, 0.062], [-0.285, 0.41, 0.246, 0.1, 0.058], [-0.325, 0.55, 0.256, 0.094, 0.056], [-0.37, 0.69, 0.268, 0.08, 0.055], [-0.402, 0.775, 0.258, 0.055, 0.052], [-0.42, 0.825, 0.2, 0.03, 0.054], [-0.432, 0.87, 0.142, 0.016, 0.06], [-0.446, 0.935, 0.13, 0.014, 0.064], [-0.462, 0.985, 0.119, 0.008, 0.056], [-0.476, 1.008, 0.098, 0.003, 0.042], [-0.492, 1.016, 0.066, 0, 0.022]], P = spline(S, 2), n = P.length;
  const tan = P.map((p, i) => { const a = P[max(i - 1, 0)], b = P[min(i + 1, n - 1)], x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1; return [x / l, y / l]; });
  /* a point of the pad: s from -1 to 1 across, d behind the surface */
  const at = (i, s, d = 0) => { const p = P[i], t = tan[i], a = abs(s), b = p[3] * (sstep(0.5, 0.86, a) - 0.42 * sstep(0.88, 1, a)) - 0.004 * sstep(0.46, 0.5, a) * (1 - sstep(0.52, 0.56, a)) - d; return [p[0] + t[1] * b, p[1] - t[0] * b, s * p[2] * (1 - 0.0 * d)]; };
  const fix = (i, s, d) => at(i, s, d), SS = [-1, -0.95, -0.86, -0.74, -0.64, -0.57, -0.51]; const right = SS.map((v) => -v).reverse(), mid = [-0.51, -0.34, -0.17, 0, 0.17, 0.34, 0.51];
  const strip = (ss, m, uv) => { k.at(ID).use(m); const rows = []; let L = 0; for (let i = 0; i < n; i++) { if (i) L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); rows.push(ss.map((s) => { const p = fix(i, s, 0), a = fix(max(i - 1, 0), s, 0), b = fix(min(i + 1, n - 1), s, 0), c = fix(i, max(s - 0.03, -1), 0), d = fix(i, min(s + 0.03, 1), 0), N = unit(cross(sub(b, a), sub(d, c))); return k.v(...p, -N[0], -N[1], -N[2], s * P[i][2], L); })); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < ss.length - 1; j++) k.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); };
  /* winding follows the normals, so they must look to the driver */
  strip(SS, M.leather); strip(right, M.leather); strip(mid, M.suede);
  /* the shell: rounds the edge of the pad and closes the back */
  const back = P.map((p, i) => { const L = [], T = p[4]; for (const [s, d] of [[1, 0.0], [1.035, 0.012], [1.04, 0.03], [1.0, T * 0.8 + 0.01], [0.86, T + 0.018 - p[3] * 0.25], [0.6, T + 0.022], [0.3, T + 0.026], [0, T + 0.028]]) L.push(fix(i, 1, 0).map((v, q) => { const base = at(i, min(s, 1), 0), t = tan[i]; const pt = [at(i, 1, 0), base][s >= 1 ? 0 : 1]; const b = s >= 1 ? 0 : p[3] * (sstep(0.5, 0.86, s) - 0.42 * sstep(0.88, 1, s)); const D = d + b * (s >= 1 ? 0 : 1); return q === 0 ? pt[0] - t[1] * D : q === 1 ? pt[1] + t[0] * D : s * p[2]; })); return [...L, ...L.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])]; });
  k.at(ID).use(M.carbon).loft(back, { open: 1, flip: SEATFLIP }); for (const i of [0, n - 1]) { const r = back[i], c = r.reduce((a, b) => add(a, b, 1 / r.length), [0, 0, 0]), N = i ? [-0.2, 1, 0] : [1, -0.1, 0], q = r.map((p) => k.v(...p, ...unit(N), p[2], p[1])), o = k.v(...c, ...unit(N), 0, 0); for (let j = 0; j < q.length - 1; j++) k.tri(o, q[j], q[j + 1]); }
  /* piping on the edge, stitches along the bolsters */
  for (const s of [1, -1]) { k.at(ID).use(M.paint).tube(P.map((_, i) => { const p = fix(i, s, -0.0015); p[2] += s * 0.002; return p; }), 0.0034, 5); for (let i = 2; i < n - 6; i++) { const a = fix(i, s * 0.6, 0), b = fix(i + 1, s * 0.6, 0), d = sub(b, a), l = hypot(...d), m = max(2, round(l / 0.0075)), N = unit([-tan[i][1], tan[i][0], -s * 0.55]); k.use(M.paint); for (let j = 0; j < m; j++) k.stitch(mix3(a, b, (j + 0.5) / m), d, N, l / m * 0.62, 0.0011); } }
  /* belt slots, headrest seam, belt buckles */
  const j = 20; for (const s of [1, -1]) { const p = fix(j, s * 0.42, -0.001), t = tan[j], f = [0, 0, 1, t[0], t[1], 0, t[1], -t[0], 0, ...p]; k.at(f).use(M.satin).plate(rr(-0.036, 0.036, -0.016, 0.016, 0.014, 4), 0.01, 0.003, { holes: [rr(-0.027, 0.027, -0.008, 0.008, 0.0075, 3)] }); k.at(f).use(M.dark).box(0.056, 0.018, 0.003, 0); }
  /* rails, side plates, levers */
  for (const s of [1, -1]) { k.at(mv(-0.02, 0.022, s * 0.2)).use(M.satin).box(0.5, 0.03, 0.034, 0.003); k.at(mv(-0.02, 0.041, s * 0.2)).use(M.zinc).box(0.44, 0.012, 0.022, 0.002); k.at([1, 0, 0, 0, 1, 0, 0, 0, 1, -0.02, 0.095, s * 0.212]).use(M.satin).plate(fillet([[-0.2, -0.05], [0.2, -0.05], [0.24, 0.07], [0.15, 0.09], [0.04, 0.045], [-0.1, 0.03], [-0.19, 0.05]], 0.018, 3), 0.007, 0.0015, { holes: [circle(0.017, 10, -0.13, -0.008), circle(0.017, 10, 0.13, 0.0), rr(-0.06, 0.06, -0.025, 0.012, 0.012, 2)] }); k.bolts([[-0.18, 0.056, s * 0.216], [0.17, 0.056, s * 0.216], [0.2, 0.145, s * 0.216]], [0, 0, s], 0.0078, M.bolt, k.CAP); for (const x of [-0.25, 0.21]) { k.at(mv(x, 0.006, s * 0.2)).use(M.zinc).box(0.05, 0.007, 0.042, 0.002); k.bolts([[x + (x < 0 ? -0.012 : 0.012), 0.0095, s * 0.2]], [0, 1, 0], 0.0085); } }
  k.at(ID).use(M.steel).tube(bend([[0.22, 0.05, -0.18], [0.3, 0.06, -0.18], [0.3, 0.06, 0.18], [0.22, 0.05, 0.18]], 0.03), 0.0055, 8); k.at(aim([-0.12, 0.17, 0.235], [-0.12, 1, 0.12])).use(M.black).box(0.022, 0.07, 0.014, 0.004); k.at(aim([-0.113, 0.206, 0.24], [-0.12, 1, 0.12])).use(M.red).box(0.016, 0.006, 0.01, 0.002);
}
const SEATFLIP = 0, WHEEL = [0.35, 0.79, -0.4], WAX = unit([-0.92, 0.39, 0]);
function steeringWheel(k) {
  /* in the frame of the wheel: Y to the driver, Z up, X to the left */
  const f = aim(WHEEL, WAX), R = 0.178, rim = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU + PI / 2; let x = cos(a) * R, z = sin(a) * R; if (z < -0.138) z = -0.138 - (abs(z) - 0.138) * 0.22; rim.push([x, 0, z]); } k.push(f);
  const sec = (s) => 0.0148 + 0.0032 * max(0, 1 - abs(abs(s - 0.5) - 0.25) * 9); k.at(ID).use(M.leather).tube(rim, sec, 14, { closed: 1 }); k.use(M.paint).tube(rim.slice(0, 2), 0.0156, 14); k.tube(rim.slice(-2), 0.0156, 14);
  for (let i = 0; i < 112; i++) { const p = along(rim, (i + 0.5) / 112), c = unit([p[9], 0, p[11]]), r = sec((i + 0.5) / 112) + 0.0003; const a = mul(f, mv(p[9] - c[0] * r, 0, p[11] - c[2] * r)), W3 = (v) => [f[0] * v[0] + f[3] * v[1] + f[6] * v[2], f[1] * v[0] + f[4] * v[1] + f[7] * v[2], f[2] * v[0] + f[5] * v[1] + f[8] * v[2]]; k.pop().use(M.paint).stitch([a[9], a[10], a[11]], W3([p[3], (i % 2 ? 1 : -1) * 1.3, p[5]]), W3([-c[0], 0, -c[2]]), 0.0082, 0.001).push(f); }
  /* spokes with windows, a boss, the pad, buttons and dials */
  for (const s of [1, -1]) k.at(SY(0, -0.012, 0)).use(M.gun).plate(fillet([[s * 0.03, 0.03], [s * 0.1, 0.034], [s * 0.172, 0.02], [s * 0.172, -0.026], [s * 0.1, -0.012], [s * 0.05, -0.04], [s * 0.03, -0.03]], 0.01, 3), 0.007, 0.002, { holes: [fillet([[s * 0.108, 0.022], [s * 0.152, 0.013], [s * 0.152, -0.01], [s * 0.108, 0.0]], 0.006, 3)] }); k.at(SY(0, -0.012, 0)).use(M.gun).plate(fillet([[-0.034, -0.03], [0.034, -0.03], [0.05, -0.14], [0.03, -0.146], [0.0, -0.075], [-0.03, -0.146], [-0.05, -0.14]], 0.008, 3), 0.007, 0.002);
  k.push([1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0]); k.at(mv(0, 0, 0.002)).use(M.leather).plate(fillet([[-0.056, 0.036], [0.056, 0.036], [0.062, 0.0], [0.034, -0.05], [-0.034, -0.05], [-0.062, 0.0]], 0.018, 4), 0.034, 0.009); k.at(mv(0, -0.004, 0.0195)).use(M.gun).plate(circle(0.0165, 30), 0.003, 0.001); k.at(mv(0, -0.004, 0.0205)).use(M.paint).plate(circle(0.0125, 6), 0.003, 0.0008); k.pop();
  for (const s of [1, -1]) { for (const [x, z, m] of [[0.076, 0.022, M.satin], [0.076, 0.003, M.satin], [0.094, 0.021, M.paint]]) { k.at(mv(s * x, -0.0085, z)).use(M.black).lathe([[0.0085, 0], [0.0085, 0.003], [0.007, 0.004]], 16); k.use(m).lathe([[0.0065, 0.003], [0.0065, 0.0068], [0.0055, 0.0078], [0.0001, 0.0078]], 14); } k.at(mv(s * 0.094, -0.0085, 0.001)).use(M.anod).lathe([[0.0095, 0], [0.0095, 0.009], [0.0085, 0.0105], [0.0001, 0.0105]], 12); k.at(mv(s * 0.094, 0.0024, 0.005)).use(M.white).box(0.0016, 0.0008, 0.006, 0); }
  /* paddles */
  for (const s of [1, -1]) k.at(SY(0, -0.034, 0)).use(M.carbon).plate(fillet([[s * 0.05, 0.02], [s * 0.118, 0.066], [s * 0.142, 0.05], [s * 0.138, -0.032], [s * 0.112, -0.044], [s * 0.05, -0.012]], 0.014, 3), 0.0045, 0.0012);
  k.at(ID).use(M.gun).lathe([[0.034, -0.06], [0.034, -0.036], [0.04, -0.03], [0.04, -0.016]], 28); k.pop();
}
function column(k) {
  const f = aim(WHEEL, WAX), at = (y, x = 0, z = 0) => [WHEEL[0] + f[3] * y + f[0] * x + f[6] * z, WHEEL[1] + f[4] * y + f[1] * x + f[7] * z, WHEEL[2] + f[5] * y + f[2] * x + f[8] * z];
  k.push(f); k.push([0, -1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0]); k.at(ID).use(M.black).hull([[0.066, -0.042, 0.042, -0.042, 0.038, 0.02], [0.09, -0.05, 0.05, -0.052, 0.042, 0.02], [0.2, -0.046, 0.046, -0.05, 0.036, 0.02]], { b: 0.006 }); k.pop();
  for (const s of [1, -1]) { k.at(ID).use(M.black).tube(spline([[s * 0.045, -0.085, 0.004], [s * 0.09, -0.082, 0.01], [s * 0.15, -0.07, 0.016]], 4), (q) => 0.006 + q * 0.0035, 10, { cap: 1 }); k.at(aim([s * 0.15, -0.07, 0.016], [s, 0.2, 0.1])).use(M.satin).lathe([[0.0105, -0.004], [0.0105, 0.016], [0.008, 0.02], [0.0001, 0.02]], 14); }
  k.at(ID).use(M.steel).lathe([[0.0215, -0.36], [0.0215, -0.19]], 20); k.use(M.zinc).lathe([[0.0265, -0.42], [0.0265, -0.3], [0.024, -0.297]], 20); for (const s of [1, -1]) k.at(mv(s * 0.036, -0.29, 0.012)).use(M.satin).box(0.006, 0.11, 0.07, 0.002); k.at(mv(0, -0.29, 0.05)).box(0.13, 0.12, 0.008, 0.003); k.bolts([[-0.052, -0.25, 0.046], [0.052, -0.25, 0.046], [-0.052, -0.33, 0.046], [0.052, -0.33, 0.046]], [0, 0, -1], 0.0075); k.pop();
  /* two joints and the lower shaft to the rack */
  const a = at(-0.44), b = [1.16, 0.415, -0.385], cj = (p, d, e) => { const F = aim(p, d); for (const s of [1, -1]) { k.at(mul(F, mv(s * 0.0165, -0.012, 0))).use(M.steel).box(0.007, 0.036, 0.02, 0.002); k.at(mul(aim(p, e), mv(0, 0.012, s * 0.0165))).box(0.02, 0.036, 0.007, 0.002); } k.at(mul(F, mv(0, 0, 0))).use(M.chrome).box(0.026, 0.009, 0.026, 0.003); k.at(mul(F, mv(0, -0.034, 0))).use(M.steel).lathe([[0.016, -0.02], [0.016, 0.008], [0.001, 0.009]], 16); };
  const d1 = [-WAX[0], -WAX[1], 0], d2 = unit(sub(b, a)); cj(a, d1, d2); k.at(aim(a, d2)).use(M.steel).lathe([[0.016, 0.03], [0.016, 0.05], [0.0105, 0.053], [0.0105, 0.2]], 16); k.use(M.gun).lathe([[0.0155, 0.19], [0.0155, hypot(...sub(b, a)) - 0.035]], 18); cj(b, d2, unit([1, -0.12, 0.35])); k.at(aim([0.965, 0.505, -0.392], [1, -0.4, 0])).use(M.rubber).lathe([[0.017, 0.02], [0.03, 0.014], [0.032, 0.006], [0.046, 0.002], [0.048, -0.004]], 22);
  /* pedals */
  for (const [z, w, h, m] of [[-0.31, 0.05, 0.13, 0], [-0.41, 0.075, 0.06, 1], [-0.5, 0.055, 0.06, 1]]) { const p = [0.74 + (m ? 0 : 0.02), 0.29 - (m ? 0 : 0.03), z]; k.at(ID).use(M.satin).tube(bend([[0.86, 0.5, z], [0.84, 0.4, z], [p[0] + 0.012, p[1] + 0.01, z]], 0.08, 4), 0.008, 8); k.push([0, 0, 1, 0.38, 0.925, 0, -0.925, 0.38, 0, ...p]); k.at(ID).use(M.alu).plate(rr(-w / 2, w / 2, -h / 2, h / 2, 0.01, 3), 0.006, 0.0015, { holes: Array.from({ length: m ? 6 : 8 }, (_, i) => circle(0.0045, 10, (i % 2 ? 1 : -1) * w * 0.24, (floor(i / 2) - (m ? 1 : 1.5)) * h / (m ? 3.3 : 4.4))) }); for (let i = 0; i < 3; i++) k.at(mv(0, (i - 1) * h * 0.3 + h * 0.14, 0.0035)).use(M.rubber).box(w * 0.7, 0.004, 0.004, 0.001); k.pop(); }
  k.at(mv(0.87, 0.51, -0.4)).use(M.satin).box(0.05, 0.05, 0.27, 0.006);
}
function dash(k) {
  const sec = (z) => { const a = abs(z), e = sstep(0.62, 0.76, a), hood = 0.028 * (1 - sstep(0.12, 0.22, abs(z + 0.4))), y = -0.02 * e, x = 0.055 * sstep(0.3, 0.76, a); return fillet([[0.515 + x, 0.822 + y + hood, 0.02], [0.62 + x, 0.875 + y * 0.6 + hood * 0.6, 0.06], [0.93, 0.885 + y, 0.02], [0.95, 0.85 + y, 0.02], [0.84, 0.665, 0.04], [0.67 + x, 0.602 + e * 0.02, 0.03], [0.578 + x, 0.648, 0.03], [0.56 + x, 0.745, 0.012], [0.532 + x, 0.758 + y * 0.5, 0.012]], 0.02, 3).map(([X, Y]) => [X, Y, z]); };
  const st = [-0.765, -0.75, -0.7, -0.63, -0.58, -0.52, -0.46, -0.4, -0.34, -0.28, -0.22, -0.16, 0, 0.16, 0.34, 0.5, 0.63, 0.7, 0.75, 0.765].map((z, i, L) => { const R = sec(z); if (i && i < L.length - 1) return R; const c = R.reduce((a, b) => add(a, b, 1 / R.length), [0, 0, 0]); return R.map((p) => mix3(p, c, 0.07)); }); k.at(ID).use(M.leather).loft(st, { cap: 1 });
  /* carbon trim with a thin painted line, stitches along the top */
  const face = (z, y) => { const x = 0.055 * sstep(0.3, 0.76, abs(z)); return 0.5715 + x - (y - 0.7) * 0.18; }; { const zs = [-0.72, -0.6, -0.5, -0.4, -0.3, -0.2, 0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.72], band = (y0, y1, d, m) => { k.at(ID).use(m).loft(zs.map((z) => rr(y0, y1, 0, 0.012, 0.003, 2).map(([y, q]) => [face(z, y) - d - q + 0.012, y, z])), { cap: 1 }); }; band(0.668, 0.728, 0.016, M.carbon); band(0.7305, 0.7345, 0.017, M.paint); }
  for (let i = 0; i < 120; i++) { const z = -0.68 + i * 0.01142; if (abs(z + 0.4) < 0.17) continue; const x = 0.055 * sstep(0.3, 0.76, abs(z)); k.use(M.paint).stitch([0.566 + x, 0.8515 - 0.02 * sstep(0.62, 0.76, abs(z)) * 0.8, z], [0, 0, 1], [-0.45, 0.89, 0], 0.007, 0.0011); }
  /* the gauge pod in front of the driver and the tablet in the middle */
  const screen = (x, y, z, w, h, tilt, art) => { k.push(mul(mv(x, y, z), [0, 0, 1, sin(tilt), cos(tilt), 0, -cos(tilt), sin(tilt), 0, 0, 0, 0])); k.at(mv(0, 0, -0.008)).use(M.gloss).plate(rr(-w / 2 - 0.008, w / 2 + 0.008, -h / 2 - 0.008, h / 2 + 0.008, 0.012, 4), 0.016, 0.003); k.at(ID); decal(k, [[-w / 2, -h / 2, 0.0006], [w / 2, -h / 2, 0.0006], [w / 2, h / 2, 0.0006], [-w / 2, h / 2, 0.0006]], [0, 0, 1], art, 1); k.pop(); };
  screen(0.53, 0.8, -0.4, 0.23, 0.108, 0.25, A_DIAL); for (const s of [1, -1]) k.at(mv(0.53, 0.8, -0.4 + s * 0.134)).use(M.leather).box(0.07, 0.12, 0.02, 0.008); k.at([0.98, 0.2, 0, -0.2, 0.98, 0, 0, 0, 1, 0.535, 0.871, -0.4]).use(M.leather).box(0.12, 0.014, 0.29, 0.007);
  screen(0.51, 0.815, 0.02, 0.25, 0.12, 0.2, A_MAP); k.at(mv(0.55, 0.8, 0.02)).use(M.satin).box(0.06, 0.05, 0.05, 0.006);
  /* round vents */
  for (const [z, y] of [[-0.66, 0.79], [-0.17, 0.698], [0.2, 0.698], [0.66, 0.79]]) { const f = aim([face(z, y) - 0.02 + (y > 0.75 ? -0.012 : 0), y, z], [-1, 0.16, 0]); k.at(f).use(M.alu).lathe([[0.041, -0.02], [0.041, 0.003], [0.0385, 0.0055], [0.035, 0.0045]], 32); k.use(M.dark).lathe([[0.035, 0.0045], [0.034, -0.016], [0.0001, -0.016]], 28); k.push(f); for (let i = -2; i < 3; i++) k.at(mul(mv(0, -0.003, i * 0.0125), rx(0.5))).use(M.black).box(2 * sqrt(0.034 ** 2 - (i * 0.0125) ** 2), 0.012, 0.0018, 0.0005); k.at(mv(0, 0.001, 0)).use(M.paint).lathe([[0.006, -0.003], [0.006, 0.002], [0.005, 0.003], [0.0001, 0.003]], 16); k.pop(); }
  /* console on the tunnel: selector, dial, switches, armrest */
  k.at(ID).use(M.satin).hull([[0.66, -0.095, 0.095, 0.5, 0.67, 0.02], [0.56, -0.095, 0.095, 0.43, 0.6, 0.02], [0.44, -0.09, 0.09, 0.405, 0.492, 0.016], [0.1, -0.085, 0.085, 0.405, 0.47, 0.016], [-0.06, -0.085, 0.085, 0.405, 0.468, 0.016]], { b: 0.006 }); k.at(ID).use(M.leather).hull([[-0.02, -0.075, 0.075, 0.46, 0.515, 0.02], [-0.3, -0.072, 0.072, 0.44, 0.515, 0.02]], { b: 0.014, n: 4 }); k.at(rz(0.055, 0.27, 0.4822, 0)).use(M.carbon).box(0.3, 0.004, 0.15, 0.0015);
  k.at(mv(0.34, 0.484, 0.0)).use(M.gun).lathe([[0.03, 0], [0.03, 0.005], [0.026, 0.007]], 26); k.at(aim([0.34, 0.49, 0], [-0.18, 1, 0])).use(M.leather).lathe([[0.024, 0], [0.018, 0.012], [0.02, 0.018], [0.012, 0.03]], 20); k.use(M.steel).lathe([[0.007, 0.02], [0.007, 0.075]], 12); k.use(M.anod).lathe([[0.012, 0.07], [0.021, 0.082], [0.024, 0.1], [0.02, 0.116], [0.01, 0.123], [0.0001, 0.124]], 22); k.at(mv(0.2, 0.476, 0.0)).use(M.alu).lathe([[0.027, 0], [0.027, 0.012], [0.025, 0.015], [0.018, 0.0155], [0.0165, 0.013], [0.0001, 0.013]], 30); for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.at(rz(0.055, 0.17 + i * 0.024, 0.478 + i * 0.0013, s * 0.05)).use(i === 3 ? M.paint : M.black).box(0.017, 0.007, 0.028, 0.0018);
  k.at(ID).use(M.alu).tube([[0.86, 0.745, -0.745], [0.86, 0.745, 0.745]], 0.024, 16, { cap: 1 }); for (const s of [1, -1]) { k.at(mv(0.86, 0.745, s * 0.75)).use(M.satin).box(0.07, 0.09, 0.008, 0.003); k.bolts([[0.84, 0.775, s * 0.754], [0.88, 0.775, s * 0.754], [0.86, 0.71, s * 0.754]], [0, 0, s], 0.0075); }
}

/* ---------- drawn pictures: the board, the gauges, the tablet, labels. One canvas for all ---------- */
function artwork(T) {
  if (typeof document === "undefined") { const t = new T.DataTexture(new Uint8Array([20, 70, 50, 255]), 1, 1); t.needsUpdate = true; return t; }
  const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d"), R = rand(19), S = 1024 / 0.239, X = (x) => (x + 0.1195) * S, Y = (z) => (z + 0.0845) * S, mono = "ui-monospace, Consolas, monospace";
  g.fillStyle = "#0b3d2b"; g.fillRect(0, 0, 1024, 724); g.fillStyle = "#0e4833"; for (let i = 0; i < 26; i++) { const w = 60 + R() * 190, h = 40 + R() * 120; g.beginPath(); g.roundRect(R() * 1024 - 40, R() * 724 - 30, w, h, 10); g.fill(); }
  /* bundles of tracks with 45 degree bends */
  g.lineJoin = "round"; const via = (x, y, r = 3.4) => { g.fillStyle = "#c9a45c"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "#07241a"; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); };
  for (let b = 0; b < 74; b++) { const c = CHIPS[floor(R() * CHIPS.length)], n = 3 + floor(R() * 7), st = 6.2; let a = floor(R() * 4) * PI / 2, x = X(c[0]) + cos(a) * c[2] * S * 0.5, y = Y(c[1]) + sin(a) * c[3] * S * 0.5; const legs = [[x, y]]; for (let i = 0; i < 4; i++) { const l = 26 + R() * (i ? 130 : 40); x += cos(a) * l; y += sin(a) * l; legs.push([x, y]); a += (R() > 0.5 ? 1 : -1) * PI / 4; } g.strokeStyle = b % 5 ? "#1d7350" : "#2a8a63"; g.lineWidth = b % 7 ? 2 : 4; const nx = -sin(atan2(legs[1][1] - legs[0][1], legs[1][0] - legs[0][0])), ny = cos(atan2(legs[1][1] - legs[0][1], legs[1][0] - legs[0][0])); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * st; g.beginPath(); legs.forEach(([p, q], j) => g[j ? "lineTo" : "moveTo"](p + nx * o, q + ny * o)); g.stroke(); const e = legs[4]; via(e[0] + nx * o, e[1] + ny * o, 2.9); } }
  for (let i = 0; i < 260; i++) via(R() * 1024, R() * 724, 2.4 + R() * 1.4);
  /* golden pads and white print around the chips */
  g.fillStyle = "#d3ae62"; for (const [x, z, w, d, t] of CHIPS) { const n = t === "cpu" ? 0 : t === "qfp" ? 12 : t === "ram" ? 9 : 4; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n - 0.5; if (t === "qfp" || w > d) for (const s of [-1, 1]) g.fillRect(X(x + q * w * (t === "qfp" ? 0.85 : 0.96)) - 2, Y(z + s * d * 0.5) - 5, 4, 10); if (t === "qfp" || w <= d) for (const s of [-1, 1]) g.fillRect(X(x + s * w * 0.5) - 5, Y(z + q * d * (t === "qfp" ? 0.85 : 0.96)) - 2, 10, 4); } }
  for (const x of [-0.113, 0.113]) for (const z of [-0.078, 0.078]) { g.beginPath(); g.arc(X(x), Y(z), 24, 0, 7); g.fill(); } for (const c of [-0.058, 0.052]) for (let i = 0; i < 17; i++) { g.fillRect(X(c - 0.0376 + i * 0.0047) - 4, Y(0.0705) - 9, 8, 18); }
  g.strokeStyle = g.fillStyle = "#dfe8e2"; g.lineWidth = 1.6; g.font = `600 13px ${mono}`; let u = 1; for (const [x, z, w, d] of CHIPS) { g.strokeRect(X(x - w / 2) - 9, Y(z - d / 2) - 9, w * S + 18, d * S + 18); g.beginPath(); g.arc(X(x - w / 2) - 14, Y(z - d / 2) - 4, 3, 0, 7); g.fill(); g.fillText("U" + u++, X(x - w / 2) - 8, Y(z - d / 2) - 13); } g.font = `600 10px ${mono}`; for (let i = 0; i < 13; i++) { g.fillText("R" + (10 + i * 5), X(-0.0755 + i * 0.0122), Y(0.0278)); if (i < 10) g.fillText("C" + (3 + i * 4), X(-0.0755 + i * 0.0122), Y(-0.0732)); }
  g.strokeRect(X(0.053), Y(-0.076), 0.061 * S, 0.026 * S); g.strokeRect(X(0.0535), Y(-0.0465), 0.058 * S, 0.024 * S); g.font = `700 15px ${mono}`; g.fillText("ECU  REV 2", X(0.052), Y(0.0665)); ["PWR", "CAN", "NET", "GPU", "RUN", "ERR"].forEach((t, i) => { g.font = `600 9px ${mono}`; g.fillText(t, X(0.0607 + i * 0.0075), Y(0.0528)); });
  /* gauges */
  g.save(); g.translate(0, 724); g.fillStyle = "#04060a"; g.fillRect(0, 0, 600, 300); g.textAlign = "center"; g.textBaseline = "middle"; const dial = (cx, n, label, red) => { g.lineWidth = 10; g.strokeStyle = "#1b222c"; g.beginPath(); g.arc(cx, 150, 112, 2.36, 7.07); g.stroke(); if (red) { g.strokeStyle = "#ff4a3a"; g.beginPath(); g.arc(cx, 150, 112, mix(2.36, 7.07, red), 7.07); g.stroke(); } for (let i = 0; i <= n * 5; i++) { const a = mix(2.36, 7.07, i / n / 5), b = i % 5 === 0; g.strokeStyle = b ? "#ffffff" : "#8b97a6"; g.lineWidth = b ? 4 : 2; g.beginPath(); g.moveTo(cx + cos(a) * 106, 150 + sin(a) * 106); g.lineTo(cx + cos(a) * (b ? 90 : 98), 150 + sin(a) * (b ? 90 : 98)); g.stroke(); if (b) { g.fillStyle = "#fff"; g.font = "700 19px Arial, sans-serif"; g.fillText(label(i / 5), cx + cos(a) * 73, 150 + sin(a) * 73); } } const a = 2.36; g.strokeStyle = "#ffb04a"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + cos(a) * 24, 150 + sin(a) * 24); g.lineTo(cx + cos(a) * 100, 150 + sin(a) * 100); g.stroke(); g.fillStyle = "#e8edf3"; g.beginPath(); g.arc(cx, 150, 9, 0, 7); g.fill(); }; dial(150, 9, (v) => v, 0.82); dial(450, 8, (v) => v * 40, 0); g.font = "800 58px Arial, sans-serif"; g.fillStyle = "#fff"; g.fillText("N", 300, 138); g.font = "600 15px Arial, sans-serif"; g.fillStyle = "#8b97a6"; g.fillText("x1000", 150, 205); g.fillText("km/h", 450, 205); g.fillStyle = "#39d98a"; g.fillRect(272, 186, 56, 5); g.restore();
  /* tablet: a route on a night map */
  g.save(); g.beginPath(); g.rect(600, 724, 424, 212); g.clip(); g.translate(600, 724); g.fillStyle = "#0b121b"; g.fillRect(0, 0, 424, 212); g.strokeStyle = "#1f2d3c"; g.lineWidth = 5; for (let i = 0; i < 15; i++) { g.beginPath(); g.moveTo(120 + i * 26, -10); g.lineTo(60 + i * 34, 222); g.stroke(); } for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(90, i * 36 + 8); g.bezierCurveTo(200, i * 36 - 12, 300, i * 36 + 30, 430, i * 36 - 4); g.stroke(); } g.strokeStyle = "#4db4ff"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(190, 214); g.bezierCurveTo(214, 150, 176, 122, 250, 104); g.bezierCurveTo(330, 86, 300, 50, 372, 28); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(250, 104, 9, 0, 7); g.fill(); g.fillStyle = "#121c28"; g.fillRect(0, 0, 104, 212); ["#4db4ff", "#39d98a", "#ffb04a", "#ff6a5a"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.roundRect(16, 16 + i * 47, 34, 34, 9); g.fill(); g.fillStyle = "#33465a"; g.fillRect(58, 24 + i * 47, 34, 6); g.fillRect(58, 37 + i * 47, 24, 5); }); g.restore();
  /* the lid of the processor and the label of the battery */
  g.fillStyle = "#c9ccd0"; g.fillRect(600, 936, 124, 88); g.fillStyle = "#24282e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 34px Arial, sans-serif"; g.fillText("AI·ML", 662, 976); g.fillRect(616, 1001, 92, 3); g.beginPath(); g.arc(612, 948, 4, 0, 7); g.fill();
  g.fillStyle = "#e8e6df"; g.fillRect(724, 936, 300, 88); g.fillStyle = "#16181b"; g.fillRect(724, 936, 92, 88); g.fillStyle = "#fff"; g.font = "800 34px Arial, sans-serif"; g.fillText("12 V", 770, 981); g.fillStyle = "#f2b705"; for (let i = 0; i < 3; i++) { const x = 850 + i * 62; g.beginPath(); g.moveTo(x, 955); g.lineTo(x + 25, 1000); g.lineTo(x - 25, 1000); g.fill(); } g.fillStyle = "#16181b"; g.font = "800 24px Arial, sans-serif"; ["!", "~", "+"].forEach((t, i) => g.fillText(t, 850 + i * 62, 986));
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- the shader patch ---------- */
const VERT = `attribute vec4 aC; attribute vec4 aS; varying vec4 vGc; varying vec4 vGs; varying vec2 vGq; varying vec3 vGp;
`, FRAG = `varying vec4 vGc; varying vec4 vGs; varying vec2 vGq; varying vec3 vGp; uniform vec3 uPaint; uniform float uBelt, uDetail, uForm; uniform sampler2D uArt;
float gh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(gh(i), gh(i + e.yxx), f.x), mix(gh(i + e.xyx), gh(i + e.yyx), f.x), f.y), mix(mix(gh(i + e.xxy), gh(i + e.yxy), f.x), mix(gh(i + e.xyy), gh(i + e.yyy), f.x), f.y), f.z); }
vec3 gb(vec3 P, vec3 N, float h){ vec3 a = dFdx(P), b = dFdy(P), u = cross(b, N), v = cross(N, a); float d = dot(a, u); vec3 g = sign(d) * (dFdx(h) * u + dFdy(h) * v); return normalize(abs(d) * N - g); }
`, BODY = `
float gk = floor(vGs.z * 255. + .5), px = length(fwidth(vGp)), gr = vGs.x, gm = vGs.y, gq = vGs.w, gH = 0., near = smoothstep(.0011, .00018, px) * uDetail; vec3 gc = vGc.rgb * vGc.rgb, ge = vec3(0.); vec2 q = vGq, qw = fwidth(vGq); vec3 art = texture2D(uArt, q).rgb;
if (gk < .5) {}
else if (gk < 1.5) { float t = gn(vGp * 34.) - .5, w = .15 + gq; gc *= 1. + .16 * t * w; gr += t * .11 * w; if (near > 0.) { float a = gn(vGp * 1150.), b = gn(vGp * 420. + 7.); gH = (a * .55 + b) * gq * .00021 * near; gr += (a - .5) * .12 * near; gc *= 1. + (b - .5) * .3 * near * gq; } }
else if (gk < 2.5) { float f = gn(vec3(q.y * 420., q.x * 9., 2.)); gr += (f - .5) * .05 * gq; float a = smoothstep(1.3, .25, qw.y * 5200.) * uDetail; if (a > 0.) { float n = gn(vec3(q.y * 5200., q.x * 70., 3.)); gr += (n - .5) * .26 * a * gq; gH = n * .000022 * a; gc *= 1. - .14 * n * a; } }
else if (gk < 3.5) { float a = q.x + q.y, b = q.x - q.y, o = mod(floor(a) + floor(b), 2.), s = o < .5 ? fract(a) : fract(b), l = o < .5 ? fract(b) : fract(a), h = sin(s * 3.1416) * (.55 + .45 * sin(l * 3.1416)), v = smoothstep(.75, .2, max(qw.x, qw.y)); h = mix(.55, h, v); h *= mix(1., .82 + .18 * cos(s * 25.13), v * smoothstep(.16, .05, qw.y)); gH = h * .00055 * v; gc *= .2 + .95 * h; gr += .16 * (1. - h); }
else if (gk < 4.5) { vec2 p = q / .0024; vec2 i = floor(p), f = fract(p); float w = step(mod(i.x + i.y, 4.), 1.5), v = smoothstep(.8, .25, max(qw.x, qw.y) / .0024), t = mix(f.y, f.x, w), h = 1. - 4. * (t - .5) * (t - .5); gc *= mix(1., mix(.45, 1.9, w) * (.55 + .5 * h), v); gH = h * .00005 * v; }
else if (gk < 5.5) { if (gq > .9) { float f = abs(fract(q.y / .056) - .5) * .056, g = smoothstep(.0065, 0., f); gH = -g * .0016; gc *= 1. - .55 * smoothstep(.0022, 0., f); } if (gq > .3) { if (near > 0.) { float a = gn(vGp * 1500.); gc *= 1. + (a - .5) * .6 * near; } } else if (near > 0.) { float a = abs(gn(vGp * 560.) - .5) * 2., b = abs(gn(vGp * 980. + 5.) - .5) * 2., h = smoothstep(0., .35, a) * .7 + smoothstep(0., .4, b) * .3; gH += h * .00011 * near; gr += (.5 - h) * .14 * near; } }
else if (gk < 6.5) { float P = .0026, x = q.x / P, t = abs(fract(x) - .5) * 2., v = smoothstep(.9, .3, qw.x / P), d = abs(t - q.y), f = smoothstep(.34, .12, d); gc *= mix(.26, .07 + .95 * f, v); gH = f * .0004 * v; gr = mix(gr, .34, f * v); gm = mix(.8, f, v * .6); }
else if (gk < 7.5) { float s = q.y + uBelt, v = smoothstep(.9, .3, qw.y / .0085), t = abs(fract(s / .0085) - .5) * 2., h = smoothstep(.2, .5, t); gH = h * .0008 * v; gc *= mix(1., .5 + .7 * h, v); float m = step(abs(fract(s / .173) - .5), .055) * step(abs(q.x), .0042); gc = mix(gc, vec3(.62), m * .85); }
else if (gk < 8.5) { gc *= art; if (gq > .5) { ge = art * 1.25; gc *= .06; } else gH = dot(art, vec3(.4)) * .00012 * near; }
else if (gk < 9.5) { gc *= uPaint; if (gq > .02 && near > 0.) { float a = gn(vGp * 540.), b = gn(vGp * 1150. + 3.), h = smoothstep(.0, .5, abs(a - .5) * 2.) + b * .35; gH = h * .00026 * gq * near; gr += (.6 - h) * .1 * near; } }
else if (gk < 10.5) { float n = gn(vec3(q.y * 6200., q.x * 1.5, 1.)), v = smoothstep(1.3, .3, qw.y * 6200.); gr += (n - .5) * .2 * v; gc *= .94 + .12 * gn(vec3(q.y * 520., q.x * .6, 4.)); float s = fract(q.x / 6.2832 * 10. + (q.y - .12) * 7.), sl = abs(s - .5) * 6.2832 * q.y / 10., cut = smoothstep(.0019 + px, .0019 - px, sl) * smoothstep(.1285 - px, .1285 + px, q.y) * smoothstep(.1885 + px, .1885 - px, q.y);
  float rw = clamp(floor((q.y - .1265) / .0122), 0., 4.), rr = .1265 + (rw + .5) * .0122, a = fract(q.x / 6.2832 * 40. + rw * .35 + .5) - .5, d = length(vec2(a * 6.2832 * q.y / 40., q.y - rr)), hole = smoothstep(.0031 + px, .0031 - px, d) * step(.0062, sl), rim = smoothstep(.0044 + px, .0044 - px, d) * step(.0062, sl); gH = -rim * .0009 - cut * .001; hole = max(hole, cut * .72); gc = mix(gc, vec3(.012), hole); gr = mix(gr, .8, hole); gm = mix(gm, .2, hole); }
else if (gk < 11.5) { ge = gc * gq * 3.2; gc *= .1; }
else { float v = smoothstep(.9, .3, qw.y / .0021), h = abs(fract(q.y / .0021) - .5) * 2.; gH = h * .0006 * v; gc *= mix(.72, .4 + .75 * h, v); }
diffuseColor.rgb *= gc;`;
function skin(T, u) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = VERT + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGc = aC; vGs = aS; vGq = uv; vGp = position;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", FRAG + "void main() {").replace("#include <color_fragment>", "#include <color_fragment>" + BODY).replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness * gr, .05, 1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * gm;").replace("#include <normal_fragment_maps>", "normal = gb(-vViewPosition, normal, gH);").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += ge;")
      .replace("#include <aomap_fragment>", "float ga = vGc.a, gy = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y; reflectedLight.indirectDiffuse *= ga; reflectedLight.indirectSpecular *= ga * mix(ga, 1., .4) * mix(1., mix(.42, 1.12, smoothstep(-.35, .55, gy)), uForm * gm); reflectedLight.directDiffuse *= .4 + .6 * ga; reflectedLight.directSpecular *= .3 + .7 * ga;");
  }; m.customProgramCacheKey = () => "garage-guts"; return m;
}

/* ---------- assembly ---------- */
export function buildGuts(T, opt = {}) { lite = !!opt.lite;
  Kit.T = T; const k = new Kit(), u = { uPaint: { value: new T.Color(opt.paint || "#d8432b") }, uBelt: { value: 0 }, uDetail: { value: opt.detail === undefined ? 1 : opt.detail }, uForm: { value: opt.form === undefined ? 1 : opt.form }, uArt: { value: artwork(T) } }, parts = {}; stamps(k);
  const V = (a) => new T.Vector3(a[0], a[1], a[2]), mesh = (draw, c, mat, name) => { k.reset(); draw(k); const m = new T.Mesh(k.geometry(c), mat); m.name = name; return m; };
  const group = (name, family, c, out, mat = opt.skin ? opt.skin(u, FRAG, BODY) : skin(T, u)) => { const g = new T.Group(); g.name = name; g.position.set(...c); g.userData = { name, family, out: V(out), home: V(c), mat, box: new T.Box3() }; return g; };
  const part = (name, family, c, out, draw, origin = c) => { const g = parts[name] = group(name, family, c, out); g.add(mesh(draw, origin, g.userData.mat, name)); return g; };
  /* the same mesh on another side of the car: sx, sz are 1 or -1 */
  const twin = (name, src, sx, sz, c, out) => { const g = parts[name] = group(name, parts[src].userData.family, c, out); for (const m of parts[src].children) { const n = new T.Mesh(m.geometry, g.userData.mat); n.name = m.name; n.scale.set(sx, 1, sz); g.add(n); } return g; };
  /* engine: small groups that open once more */
  const eng = parts.engine = group("engine", "engine", [1.3, 0.42, 0], [0.42, 0.95, 0]), em = eng.userData.mat, subs = eng.userData.sub = {};
  const inner = (name, out, draw, from) => { const g = subs[name] = group(name, "engine", [0, 0, 0], out, em), m = from ? new T.Mesh(from.children[0].geometry, em) : mesh(draw, [1.3, 0.42, 0], em, name); if (from) m.scale.z = -1; g.add(m); eng.add(g); return g; };
  inner("block", [0, 0, 0], block); inner("headR", [0, 0.17, 0.17], head); inner("headL", [0, 0.17, -0.17], null, subs.headR); inner("intake", [0, 0.44, 0], intake); inner("turboR", [-0.06, 0.02, 0.4], turbo); inner("turboL", [-0.06, 0.02, -0.4], null, subs.turboR); inner("drive", [0.24, 0, 0], drive);
  /* pulleys: one shape, six sizes */
  k.reset(); k.put(k.PULLEY, ID); const pul = new T.InstancedMesh(k.geometry([0, 0, 0]), em, WHEELS.length), pa = pul.instanceMatrix.array; pul.name = "pulleys"; pul.instanceMatrix.setUsage(T.DynamicDrawUsage); const pg = subs.pulleys = group("pulleys", "engine", [0, 0, 0], [0.36, 0, 0], em); pg.add(pul); eng.add(pg);
  const turnPulleys = (a) => { for (let i = 0; i < WHEELS.length; i++) { const w = WHEELS[i], r = w[2], q = a * WHEELS[0][2] / r * w[3], c = cos(q) * r, s = sin(q) * r, j = i * 16; pa[j] = 0.029; pa[j + 1] = pa[j + 2] = pa[j + 3] = pa[j + 4] = pa[j + 7] = pa[j + 8] = pa[j + 11] = 0; pa[j + 5] = c; pa[j + 6] = s; pa[j + 9] = -s; pa[j + 10] = c; pa[j + 12] = BELTX - 1.3; pa[j + 13] = CY + w[1] - 0.42; pa[j + 14] = w[0]; pa[j + 15] = 1; } pul.instanceMatrix.needsUpdate = true; }; turnPulleys(0); pul.computeBoundingSphere();
  part("gearbox", "drive", [0.64, CY, 0], [0.16, 0.52, 0], gearbox);
  const ps = part("propshaft", "drive", [-0.49, CY, 0], [-0.06, 0.34, 0], propshaft), shaft = ps.children[0]; ps.add(mesh(bearing, [-0.49, CY, 0], ps.userData.mat, "bearing"));
  part("diff", "drive", [-1.45, CY, 0], [-0.1, 0.46, 0], (q) => { diff(q); halfshaft(q); q.push([1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0]); halfshaft(q); q.pop(); });
  part("suspFR", "suspension", [AXF, 0.36, 0.62], [0, 0, 0.42], (q) => { q.push(mv(AXF, 0, 0)); corner(q); q.pop(); }); twin("suspFL", "suspFR", 1, -1, [AXF, 0.36, -0.62], [0, 0, -0.42]); twin("suspRR", "suspFR", -1, 1, [AXR, 0.36, 0.62], [0, 0, 0.42]); twin("suspRL", "suspFR", -1, -1, [AXR, 0.36, -0.62], [0, 0, -0.42]);
  part("subframeF", "suspension", [AXF, 0.25, 0], [0, 0, 0], (q) => { q.push(mv(AXF, 0, 0)); subframeF(q); q.pop(); }); part("subframeR", "suspension", [AXR, 0.25, 0], [0, 0, 0], (q) => { q.push([-1, 0, 0, 0, 1, 0, 0, 0, 1, AXR, 0, 0]); subframeR(q); q.pop(); });
  const br = part("brakeFR", "brakes", [AXF, 0.36, 0.8], [0, 0, 0.74], (q) => { q.push(mv(AXF, 0, 0)); caliper(q); q.pop(); }); { const d = mesh((q) => { q.push(mv(AXF, 0, 0)); disc(q); q.pop(); }, [AXF, 0.36, 0.8], br.userData.mat, "disc"); br.add(d); }
  twin("brakeFL", "brakeFR", 1, -1, [AXF, 0.36, -0.8], [0, 0, -0.74]); twin("brakeRR", "brakeFR", -1, 1, [AXR, 0.36, 0.8], [0, 0, 0.74]); twin("brakeRL", "brakeFR", -1, -1, [AXR, 0.36, -0.8], [0, 0, -0.74]);
  const discs = ["brakeFR", "brakeFL", "brakeRR", "brakeRL"].map((n) => parts[n].children[1]);
  part("exhaust", "exhaust", [-0.7, 0.2, 0], [0, 0, 0], exhaust); part("radiator", "cooling", [2.03, 0.42, 0], [0.66, 0.1, 0], radiator); part("intercooler", "cooling", [2.1, 0.4, 0], [1.05, 0, 0], intercooler);
  part("fuel", "fuel", [-0.92, 0.3, 0], [0, 0.66, 0], fuel); part("battery", "electric", [-1.99, 0.43, 0.42], [-0.3, 1.25, 0.1], battery); part("loom", "electric", [-0.6, 0.35, -0.3], [0, 1.2, 0], loom); part("ecu", "ecu", [0.7, 0.345, 0.44], [0.2, 1.42, 0.5], ecu);
  part("floor", "floor", [-0.65, 0.3, 0], [0, 0.95, 0], floorpan);
  const FS = [-0.16, 0.195, 0.4], RS = [-0.9, 0.412, 0.37]; part("seatFR", "cabin", [FS[0], FS[1] + 0.5, FS[2]], [0, 1.5, 0], seat, [0, 0.5, 0]);
  twin("seatFL", "seatFR", 1, -1, [FS[0], FS[1] + 0.5, -FS[2]], [0, 1.5, 0]); for (const s of [1, -1]) { const g = twin(s > 0 ? "seatRR" : "seatRL", "seatFR", 1, s, [RS[0], RS[1] + 0.45, s * RS[2]], [-0.12, 1.5, 0]); g.children[0].scale.multiplyScalar(0.9); }
  const st = part("steering", "cabin", [0.6, 0.6, -0.4], [0.02, 1.36, 0], column), ax = V(WAX), wheel = mesh(steeringWheel, WHEEL, st.userData.mat, "wheel"); wheel.position.set(WHEEL[0] - 0.6, WHEEL[1] - 0.6, 0); st.add(wheel); part("dash", "cabin", [0.7, 0.72, 0], [0.3, 1.86, 0], dash);
  const all = Object.values(parts), tmp = new T.Box3(); for (const g of all) { g.updateMatrixWorld(true); const b = g.userData.box; g.traverse((m) => { if (m.isMesh) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); if (m.isInstancedMesh) { m.computeBoundingBox(); tmp.copy(m.boundingBox); } else tmp.copy(m.geometry.boundingBox); b.union(tmp.applyMatrix4(m.matrixWorld)); } }); b.translate(tmp.min.copy(g.position).negate()); }
  const list = [...all, ...Object.values(subs)]; let last = null, angle = 0, seen = NaN, wheelSeen = NaN;
  return {
    parts, paint: u.uPaint.value, detail: u.uDetail, materials: all.map((g) => g.userData.mat), roll: 0, steer: 0,
    explode(q) { for (let i = 0; i < list.length; i++) { const d = list[i].userData; list[i].position.copy(d.home).addScaledVector(d.out, q); } },
    update(t, rpm = 0) {
      const dt = last === null ? 0 : max(0, min(0.1, t - last)); last = t; if (rpm > 0 && dt > 0) { angle = (angle + dt * 24 * rpm / (rpm + 2400)) % 8796.459; turnPulleys(angle); u.uBelt.value = -(angle * WHEELS[0][2]) % 1.4705; }
      if (this.roll !== seen) { seen = this.roll; for (let i = 0; i < 4; i++) discs[i].rotation.z = -seen * (i > 1 ? -1 : 1); shaft.rotation.x = seen * 2.7; }
      if (this.steer !== wheelSeen) { wheelSeen = this.steer; wheel.quaternion.setFromAxisAngle(ax, -wheelSeen); }
    },
  };
}
