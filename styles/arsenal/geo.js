/* ==========================================================
   ARSENAL: tools for modelling by code. Works in the browser and in node (the workshop bakes shade and nests with it).
   Everything returns an indexed BufferGeometry with position, normal, uv. Coordinates are rounded, so the result is the same everywhere.
   ========================================================== */
const PI = Math.PI, R4 = (v) => Math.round(v * 1e4) / 1e4;

export function kit(T) {
  const make = (pos, nor, idx, uv) => {
    const g = new T.BufferGeometry(); for (let i = 0; i < pos.length; i++) pos[i] = R4(pos[i]);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv || new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g;
  };

  /* ---------- closed outlines [[x, y], ...], counter-clockwise ---------- */
  const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  // corners given as [x, y, radius] become arcs
  function rounded(c, step = 0.02) {
    const out = [], n = c.length; for (let i = 0; i < n; i++) {
      const p = c[i], a = c[(i + n - 1) % n], b = c[(i + 1) % n], r = p[2] || 0; if (!r) { out.push([p[0], p[1]]); continue; }
      let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1]; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
      const th = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))), t = Math.min(r / Math.tan(th / 2), la * 0.49, lb * 0.49), q = t * Math.tan(th / 2), hx = ax + bx, hy = ay + by, hl = Math.hypot(hx, hy) || 1, d = q / Math.sin(th / 2), cx = p[0] + hx / hl * d, cy = p[1] + hy / hl * d;
      const a0 = Math.atan2(p[1] + ay * t - cy, p[0] + ax * t - cx); let a1 = Math.atan2(p[1] + by * t - cy, p[0] + bx * t - cx), da = a1 - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; const m = Math.max(2, Math.ceil(Math.abs(da) * q / step), Math.ceil(Math.abs(da) / 0.22)); for (let k = 0; k <= m; k++) { const w = a0 + da * k / m; out.push([cx + Math.cos(w) * q, cy + Math.sin(w) * q]); }
    } return ccw(even(out, step));
  }
  // long straight pieces get points in between, very short ones go away
  function even(p, step) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-5) continue; const n = Math.max(1, Math.round(l / step / 2.5)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
  const circle = (r, n = 48, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r]);
  const rect = (w, h, r = 0.02, x = 0, y = 0, step = 0.02) => rounded([[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]], step);
  const mirror = (half) => half.concat(half.slice().reverse().filter((p) => Math.abs(p[0]) > 1e-6).map((p) => [-p[0], ...p.slice(1)])); // right half from bottom to top

  // unit normals of an outline, pointing outside (for a counter-clockwise one). Sharp corners give the mitre
  function normals(p) { const n = p.length; return p.map((c, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n]; let x1 = c[1] - a[1], y1 = a[0] - c[0], x2 = b[1] - c[1], y2 = c[0] - b[0]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; let x = x1 + x2, y = y1 + y2; const l = Math.hypot(x, y) || 1, c2 = Math.max(0.35, Math.sqrt(Math.max(0, (1 + x1 * x2 + y1 * y2) / 2))); return { x: x / l, y: y / l, m: 1 / c2, x1, y1, x2, y2, sharp: x1 * x2 + y1 * y2 < 0.80 }; }); }

  /* ---------- a flat cap with a fine even mesh: big triangles are cut in half until every edge is short ---------- */
  function refine(pts, tri, max) {
    pts = pts.map((p) => [R4(p[0]), R4(p[1])]); const lim = max * max; for (let pass = 0; pass < 9; pass++) {
      const mid = new Map(), out = []; const m = (a, b) => { const A = pts[a], B = pts[b]; if ((A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 <= lim) return -1; const k = a < b ? a * 1e6 + b : b * 1e6 + a; let v = mid.get(k); if (v == null) { v = pts.length; pts.push([R4((A[0] + B[0]) / 2), R4((A[1] + B[1]) / 2)]); mid.set(k, v); } return v; };
      for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2], x = m(a, b), y = m(b, c), z = m(c, a), k = (x >= 0) + (y >= 0) + (z >= 0); if (!k) out.push(a, b, c); else if (k === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (k === 1) { if (x >= 0) out.push(a, x, c, x, b, c); else if (y >= 0) out.push(a, b, y, a, y, c); else out.push(a, b, z, z, b, c); } else if (x < 0) out.push(a, b, y, a, y, z, z, y, c); else if (y < 0) out.push(a, x, z, x, b, z, b, c, z); else out.push(a, x, y, a, y, c, x, b, y); }
      tri = out; if (!mid.size) break;
    } return [pts, tri];
  }
  function cap(outer, holes, max) { const Q = (p) => p.map((q) => [R4(q[0]), R4(q[1])]); outer = Q(outer); holes = holes.map(Q); const V = (p) => p.map((q) => new T.Vector2(q[0], q[1])), all = [outer, ...holes].flat(); const f = T.ShapeUtils.triangulateShape(V(outer), holes.map(V)).flat(); for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [all[f[i]], all[f[i + 1]], all[f[i + 2]]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [f[i + 1], f[i + 2]] = [f[i + 2], f[i + 1]]; } return refine(all, f, max); }

  /* ---------- a plate: outline with holes, thickness from z0 to z1, round or flat bevel on both faces ---------- */
  function plate(outline, z0, z1, o = {}) {
    const { holes = [], bevel = 0.012, back = bevel, seg = 3, max = 0.09, flat = false, uv = null, noBack = false } = o, pos = [], nor = [], idx = [], uvs = [], put = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); if (uv) uvs.push(...uv(x, y, z)); else uvs.push(x * 0.5 + 0.5, y * 0.5 + 0.5); return pos.length / 3 - 1; };
    const rings = [ccw(outline), ...holes.map((h) => ccw(h).slice().reverse())], tops = [], bots = [], S = flat ? 1 : seg;
    // profile across the edge: [inset, z, angle of the normal towards +z]
    const prof = []; if (back > 0 && !noBack) for (let i = 0; i <= S; i++) { const a = (1 - i / S) * PI / 2; prof.push(flat ? [i ? 0 : back, i ? z0 + back : z0, -PI / 4] : [back * (1 - Math.cos(a)), z0 + back * (1 - Math.sin(a)), -a]); } else prof.push([0, z0, 0]);
    if (flat) prof.push([0, prof.at(-1)[1], 0]); if (bevel > 0) { const k = prof.length; for (let i = 0; i <= S; i++) { const a = i / S * PI / 2; prof.push(flat ? [i ? bevel : 0, i ? z1 : z1 - bevel, PI / 4] : [bevel * (1 - Math.cos(a)), z1 - bevel * (1 - Math.sin(a)), a]); } if (flat) prof.splice(k, 0, [0, z1 - bevel, 0]); } else prof.push([0, z1, 0]);
    for (const ring of rings) {
      const N = normals(ring), n = ring.length, cols = []; ring.forEach((p, i) => { const q = N[i]; if (q.sharp) cols.push([p, q, q.x1, q.y1], [p, q, q.x2, q.y2, 1]); else cols.push([p, q, q.x, q.y]); });
      const id = cols.map(([p, q, nx, ny]) => prof.map(([ins, z, a]) => put(p[0] - q.x * q.m * ins, p[1] - q.y * q.m * ins, z, nx * Math.cos(a), ny * Math.cos(a), Math.sin(a))));
      for (let i = 0; i < cols.length; i++) { const j = (i + 1) % cols.length; if (cols[j][4]) continue; for (let k = 0; k + 1 < prof.length; k++) { const a = id[i][k], b = id[j][k], c = id[j][k + 1], d = id[i][k + 1]; idx.push(a, b, c, a, c, d); } }
      tops.push(ring.map((p, i) => [p[0] - N[i].x * N[i].m * bevel, p[1] - N[i].y * N[i].m * bevel])); bots.push(ring.map((p, i) => [p[0] - N[i].x * N[i].m * back, p[1] - N[i].y * N[i].m * back])); void n;
    }
    const lay = (r, z, s) => { const [P, F] = cap(r[0], r.slice(1), max), b = pos.length / 3; P.forEach((p) => put(p[0], p[1], z, 0, 0, s)); for (let i = 0; i < F.length; i += 3) s > 0 ? idx.push(b + F[i], b + F[i + 1], b + F[i + 2]) : idx.push(b + F[i], b + F[i + 2], b + F[i + 1]); };
    if (!o.noFront) lay(tops, z1, 1); if (!noBack) lay(bots, z0, -1); return make(pos, nor, idx, uvs);
  }

  /* ---------- turned on a lathe around z. profile: [[r, z], ...]; corners sharper than 35 degrees stay sharp ---------- */
  function lathe(profile, seg = 32, o = {}) {
    const { a0 = 0, a1 = 2 * PI, crease = 0.82, wave = null } = o, pos = [], nor = [], idx = [], uv = [], cols = []; const P = profile;
    const nn = (a, b) => { const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; };
    P.forEach((p, i) => { const A = i ? nn(P[i - 1], p) : null, B = i < P.length - 1 ? nn(p, P[i + 1]) : null; if (A && B && A[0] * B[0] + A[1] * B[1] < crease) { cols.push([p, A], [p, B, 1]); } else { const x = (A ? A[0] : 0) + (B ? B[0] : 0), y = (A ? A[1] : 0) + (B ? B[1] : 0), l = Math.hypot(x, y) || 1; cols.push([p, [x / l, y / l]]); } });
    for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, c = Math.cos(a), s = Math.sin(a); cols.forEach(([p, n], i) => { const r = wave ? p[0] * wave(a, i / (cols.length - 1), p) : p[0]; pos.push(c * r, s * r, p[1]); nor.push(c * n[0], s * n[0], n[1]); uv.push(0.5 + c * p[0] * 0.5, 0.5 + s * p[0] * 0.5); }); }
    const m = cols.length; for (let j = 0; j < seg; j++) for (let i = 0; i < m - 1; i++) { if (cols[i + 1][2]) continue; const a = j * m + i, b = a + 1, c = a + m, d = c + 1; if (cols[i][0][0] > 1e-6) idx.push(a, c, b); if (cols[i + 1][0][0] > 1e-6) idx.push(b, c, d); }
    return make(pos, nor, idx, uv);
  }

  /* ---------- a surface from a table of points g[i][j] -> [x, y, z]; closedJ joins the last column with the first ---------- */
  function sheet(g, o = {}) {
    const { closedJ = false, closedI = false, flip = false, uv = null } = o, n = g.length, m = g[0].length, pos = [], idx = [], uvs = [], J = closedJ ? m : m - 1, I = closedI ? n : n - 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { pos.push(...g[i][j]); uvs.push(...(uv ? uv(i, j, g[i][j]) : [i / (n - 1), j / (m - 1)])); }
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = ((i + 1) % n) * m + j, d = ((i + 1) % n) * m + (j + 1) % m; flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
    const geo = make(pos, new Array(pos.length).fill(0), idx, uvs); geo.computeVertexNormals(); return geo;
  }

  /* ---------- a tube along a path with its own cross-section: section(t) -> [[across, along up], ...] ---------- */
  function sweep(path, section, o = {}) {
    const { up = [0, 0, 1], caps = true, closed = false } = o, n = path.length, g = [], U = new T.Vector3(...up), t = new T.Vector3(), s = new T.Vector3(), u = new T.Vector3();
    for (let i = 0; i < n; i++) { const a = path[closed ? (i + n - 1) % n : Math.max(i - 1, 0)], b = path[closed ? (i + 1) % n : Math.min(i + 1, n - 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.crossVectors(t, U).normalize(); u.crossVectors(s, t).normalize(); g.push(section(i / (n - 1), i).map(([x, y]) => [path[i][0] + s.x * x + u.x * y, path[i][1] + s.y * x + u.y * y, path[i][2] + s.z * x + u.z * y])); }
    if (caps && !closed) for (const e of [0, n - 1]) { const c = [0, 0, 0]; g[e].forEach((p) => p.forEach((v, k) => { c[k] += v / g[e].length; })); const ring = g[e].map(() => c.slice()); e ? g.push(ring) : g.unshift(ring); }
    return sheet(g, { closedJ: true, closedI: closed });
  }
  const oval = (a, b, n = 20, e = 2) => Array.from({ length: n }, (_, i) => { const w = i / n * 2 * PI, c = Math.cos(w), s = Math.sin(w); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * a, Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * b]; });
  const tube = (path, r, n = 10, o) => sweep(path, () => oval(r, r, n), o);
  function curve(pts, n, closed = false) { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), closed, "centripetal"); return c.getSpacedPoints(n).slice(0, closed ? n : n + 1).map((p) => [p.x, p.y, p.z]); }

  /* ---------- a box with round edges ---------- */
  function box(w, h, d, r = 0.02, seg = 3, max = 0.12) { return plate(rect(w, h, Math.min(r * 1.6, w / 2.01, h / 2.01), 0, 0, 0.02), -d / 2, d / 2, { bevel: Math.min(r, d / 2.01, w / 2.05, h / 2.05), seg, max }); }

  const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); g.applyMatrix4(m); if (m.determinant() < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const q = i[k]; i[k] = i[k + 1]; i[k + 1] = q; } } return g; };
  function merge(list) { const pos = [], nor = [], uv = [], idx = []; for (const g of list) { const b = pos.length / 3; for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (const v of g.attributes.uv.array) uv.push(v); for (const v of g.index.array) idx.push(v + b); } return make(pos, nor, idx, uv); }
  /* ---------- sharp edges: corners steeper than the angle (cosine) get their own normals ---------- */
  function crease(g, lim = 0.86) {
    const P = g.attributes.position.array, U = g.attributes.uv.array, I = g.index.array, F = I.length / 3, fn = new Float32Array(I.length), keyOf = new Map(), id = new Uint32Array(P.length / 3), at0 = [];
    for (let i = 0; i < id.length; i++) { const k = `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`; let v = keyOf.get(k); if (v == null) { v = at0.length; keyOf.set(k, v); at0.push([]); } id[i] = v; }
    for (let f = 0; f < F; f++) { const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, c = I[f * 3 + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2]; fn[f * 3] = y1 * z2 - z1 * y2; fn[f * 3 + 1] = z1 * x2 - x1 * z2; fn[f * 3 + 2] = x1 * y2 - y1 * x2; for (let k = 0; k < 3; k++) at0[id[I[f * 3 + k]]].push(f); }
    const len = (f) => Math.hypot(fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]) || 1e-9, pos = [], nor = [], uv = [], idx = [], seen = new Map();
    for (let f = 0; f < F; f++) { const l = len(f); if (l < 1e-8) continue; for (let k = 0; k < 3; k++) { const v = I[f * 3 + k]; let x = 0, y = 0, z = 0; for (const q of at0[id[v]]) { const m = len(q); if ((fn[f * 3] * fn[q * 3] + fn[f * 3 + 1] * fn[q * 3 + 1] + fn[f * 3 + 2] * fn[q * 3 + 2]) / l / m >= lim) { x += fn[q * 3]; y += fn[q * 3 + 1]; z += fn[q * 3 + 2]; } } const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n; const key = `${id[v]}|${Math.round(x * 50)},${Math.round(y * 50)},${Math.round(z * 50)}|${Math.round(U[v * 2] * 2e3)},${Math.round(U[v * 2 + 1] * 2e3)}`; let w = seen.get(key); if (w == null) { w = pos.length / 3; seen.set(key, w); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(x, y, z); uv.push(U[v * 2], U[v * 2 + 1]); } idx.push(w); } }
    return make(pos, nor, idx, uv);
  }
  // a screw with a hexagon socket, axis z, top at z = 0
  const screw = (r) => merge([lathe([[r * 0.98, -r * 0.6], [r, -r * 0.18], [r * 0.86, 0], [r * 0.52, 0]], 20), lathe([[r * 0.52, 0], [r * 0.52, -r * 0.5], [0, -r * 0.5]], 6, { crease: 2 })]);

  return { T, make, area, ccw, rounded, even, circle, rect, mirror, normals, cap, plate, lathe, sheet, sweep, oval, tube, curve, box, at, merge, crease, screw, PI };
}
