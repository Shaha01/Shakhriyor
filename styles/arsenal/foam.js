/* ==========================================================
   ARSENAL: the insert. One piece of foam = one section of the page. Everything that is cut into it (letters, nests, pockets)
   is real geometry: a chamfer, an orange wall, a black layer below. The light in the pockets comes from a blurred mask of all cuts.
   Units: CSS pixels of the page, x to the right, y up (page y with a minus), z towards the guest, the surface is z = 0.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, STUDIO, pass, full } from "./shaders.js?v=f08eef20";
import { GLYPHS } from "./glyphs.js?v=b7899755";
import { NESTS } from "./nests.js?v=3a87f73b";

/* ---------- outlines ---------- */
const flat = new Map();
function glyph(ch, fine) { // contours in 1/1000 em, curves cut into short lines
  const src = GLYPHS.rubik[ch] || GLYPHS.kana[ch]; if (!src) return null; const k = ch + fine; if (flat.has(k)) return flat.get(k);
  const loops = src[1].map((c) => { const p = []; for (let i = 0; i < c.length; i += 3) p.push([c[i], c[i + 1], c[i + 2]]); const q = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; q.push(a); if (!a[2] && !b[2]) q.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1]); }); while (!q[0][2]) q.push(q.shift()); const out = []; for (let i = 0; i < q.length; i++) { const a = q[i]; if (!a[2]) continue; out.push([a[0], a[1]]); const m = q[(i + 1) % q.length]; if (m[2]) continue; const b = q[(i + 2) % q.length], dev = Math.hypot(a[0] - 2 * m[0] + b[0], a[1] - 2 * m[1] + b[1]), n = Math.max(2, Math.min(12, Math.ceil(Math.sqrt(dev / fine)))); for (let s = 1; s < n; s++) { const t = s / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); } } return out.filter((v, i, l) => { const w = l[(i + 1) % l.length]; return Math.hypot(v[0] - w[0], v[1] - w[1]) > 0.5; }); });
  flat.set(k, loops); return loops;
}
export const hasGlyph = (ch) => !!(GLYPHS.rubik[ch] || GLYPHS.kana[ch]);
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export function roundRect(x, y, w, h, r) { r = Math.min(r, w / 2.01, h / 2.01); const p = [], n = Math.max(4, Math.min(14, Math.ceil(r / 2.6))); for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= n; i++) { const w2 = (a + 90 * i / n) * Math.PI / 180; p.push([cx + Math.cos(w2) * r, cy + Math.sin(w2) * r]); } return p; }

// where a nest of this object goes in a box: turned by angle, as big as fits
export function fitNest(id, box, angle = 0) {
  const N = NESTS[id] || NESTS.box, c = Math.cos(angle), s = Math.sin(angle), loops = N.c.map((l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([(l[i] * c - l[i + 1] * s) / 1000, (l[i] * s + l[i + 1] * c) / 1000]); return p; }); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of loops.flat()) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = Math.min(box.w / (x1 - x0), box.h / (y1 - y0)), cx = box.x + box.w / 2 - (x0 + x1) / 2 * k, cy = -(box.y + box.h / 2) - (y0 + y1) / 2 * k; return { loops: loops.map((l) => l.map(([x, y]) => [cx + x * k, cy + y * k])), x: cx, y: cy, k, angle, depth: Math.max(-N.z[0] * k + 2, 12), high: N.z[1] * k, w: (x1 - x0) * k, h: (y1 - y0) * k, mx: box.x + box.w / 2, my: -(box.y + box.h / 2) };
}
export const nestPath = (id, angle = 0, size = 100) => { const f = fitNest(id, { x: 0, y: 0, w: size, h: size }, angle); return f.loops.map((l) => "M" + l.map(([x, y]) => `${x.toFixed(1)} ${(-y).toFixed(1)}`).join("L") + "Z").join(""); };

/* ---------- geometry of one piece ---------- */
function outward(p) { const n = p.length; return p.map((c, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n]; let x1 = c[1] - a[1], y1 = a[0] - c[0], x2 = b[1] - c[1], y2 = c[0] - b[0]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; const x = x1 + x2, y = y1 + y2, l = Math.hypot(x, y) || 1, d = x1 * x2 + y1 * y2, m = 1 / Math.max(0.5, Math.sqrt(Math.max(0, (1 + d) / 2))); return [x / l, y / l, m, d < 0.78, x1, y1, x2, y2]; }); }

export function buildSlab({ w, h, r = 18, edge = 5, thick = 150, cuts = [] }) {
  const pos = [], nor = [], kind = [], idx = []; const put = (x, y, z, nx, ny, nz, k, s) => { pos.push(x, y, z); nor.push(nx, ny, nz); kind.push(k, s); return pos.length / 3 - 1; };
  // foam lies on the side the normals of the ring point to (sign = 1: a pocket) or away from (sign = -1: an island, the border)
  const ring = (p, sign, c, depth, split) => {
    const N = outward(p), n = p.length, col = []; const steps = [[c, 0, 1], [0, -c, 1], [0, -c, 2], [0, -depth, 2]]; p.forEach((q, i) => { const v = N[i], add = (nx, ny, first) => col.push([steps.map(([o, z, k]) => put(q[0] + v[0] * v[2] * o * sign, q[1] + v[1] * v[2] * o * sign, z, ...(k === 1 ? [-nx * sign * 0.7, -ny * sign * 0.7, 0.714] : [-nx * sign, -ny * sign, 0]), k, split)), first]); if (v[3]) { add(v[4], v[5]); add(v[6], v[7], 1); } else add(v[0], v[1]); });
    for (let i = 0; i < col.length; i++) { const j = (i + 1) % col.length; if (col[j][1]) continue; const A = col[i][0], B = col[j][0]; for (const k of [0, 2]) sign > 0 ? idx.push(A[k], B[k], B[k + 1], A[k], B[k + 1], A[k + 1]) : idx.push(A[k], B[k + 1], B[k], A[k], A[k + 1], B[k + 1]); } void n;
    return p.map((q, i) => [q[0] + N[i][0] * N[i][2] * c * sign, q[1] + N[i][1] * N[i][2] * c * sign]);
  };
  const face = (outer, holes, z, k, s) => { const V = (p) => p.map((q) => new T.Vector2(q[0], q[1])), all = [outer, ...holes].flat(), b = pos.length / 3; for (const q of all) put(q[0], q[1], z, 0, 0, 1, k, s); for (const [a, c, d] of T.ShapeUtils.triangulateShape(V(outer), holes.map(V))) { const [A, C, D] = [all[a], all[c], all[d]]; (C[0] - A[0]) * (D[1] - A[1]) - (C[1] - A[1]) * (D[0] - A[0]) > 0 ? idx.push(b + a, b + c, b + d) : idx.push(b + a, b + d, b + c); } };
  const holesTop = [], border = roundRect(edge, -h + edge, w - edge * 2, h - edge * 2, r); for (const cut of cuts) {
    const c = cut.chamfer, split = cut.split, d = cut.depth; const outs = [], isl = []; for (let l of cut.loops) { if (l.length < 3) continue; (cut.even ? cut.loops.filter((q) => q !== l && inside(q, l[0][0], l[0][1])).length % 2 : area(l) < 0) ? isl.push(area(l) < 0 ? l.slice().reverse() : l) : outs.push(area(l) < 0 ? l.slice().reverse() : l); }
    for (const o of outs) { holesTop.push(ring(o, 1, c, d, split)); const mine = isl.filter((i) => inside(o, i[0][0], i[0][1])); for (const i of mine) face(ring(i, -1, c, d, split), [], 0, 0, 0); face(o, mine, -d, 3, split); }
  }
  face(ring(border, -1, edge, thick, 46), holesTop, 0, 0, 0);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aK", new T.Float32BufferAttribute(kind, 2)); g.setIndex(idx); g.boundingSphere = new T.Sphere(new T.Vector3(w / 2, -h / 2, 0), Math.hypot(w, h) / 2 + thick); return g;
}
// letters that touch would break the surface: the smallest gap between neighbours is kept, the chamfer gets thinner where the word is tight
const gapOf = (a, b) => {
  let d = 1e9; for (const p of a) for (const [x, y] of p) for (const q of b) for (let j = 0, k = q.length - 1; j < q.length; k = j++) {
    const ax = q[k][0], ay = q[k][1], bx = q[j][0] - ax, by = q[j][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), u = x - ax - bx * t, v = y - ay - by * t; d = Math.min(d, u * u + v * v);
  } return Math.sqrt(d);
};
export function textCut(chars) { // [{ ch, x, y, size }]: y = baseline on the page
  const size = chars[0] ? chars[0].size : 60, letters = []; let push = 0, line = null, tight = 1e9;
  for (const c of chars) {
    const g = glyph(c.ch, 900 / Math.max(c.size, 30)); if (!g) continue; if (c.y !== line) { push = 0; line = c.y; }
    const k = c.size / 1000, L = g.map((l) => l.map(([x, y]) => [c.x + push + x * k, -c.y + y * k])), was = letters[letters.length - 1];
    if (was && was.y === c.y) for (let n = 0; n < 4; n++) {
      const over = was.L[0].some((p) => inside(L[0], p[0], p[1])) || L[0].some((p) => inside(was.L[0], p[0], p[1])), d = over ? 0 : Math.min(gapOf(was.L, L), gapOf(L, was.L)); if (d >= 1.05) { tight = Math.min(tight, d); break; }
      const s = 1.15 - d; push += s; for (const l of L) for (const p of l) p[0] += s;
    }
    letters.push({ y: c.y, L });
  }
  const loops = letters.flatMap((l) => l.L), c = Math.min(Math.max(size * 0.012, 0.7), 3.2, Math.max(0.3, (tight - 0.4) / 2)), depth = Math.min(Math.max(size * 0.20, 7), 58); return { loops, chamfer: c, depth, split: depth * 0.40, even: true };
}
export const nestCut = (f) => ({ loops: f.loops, chamfer: Math.min(Math.max(f.k * 0.012, 1.4), 3.6), depth: f.depth, split: Math.min(24, Math.max(7, f.k * 0.07), f.depth * 0.45), even: false });
export const rectCut = (x, y, w, h, r, depth = 30) => ({ loops: [roundRect(x, -y - h, w, h, r)], chamfer: 2.6, depth, split: Math.min(14, depth * 0.45), even: false });

export const shapeCut = (loops, depth = 26) => ({ loops, chamfer: 2.2, depth, split: depth * 0.42, even: true }); // y up

/* ---------- light of the insert ---------- */
export const F = { uMask: { value: null }, uMaskR: { value: new T.Vector4() }, uEye: { value: new T.Vector3() }, uView: { value: new T.Vector4(0, 0, 1, 1) }, uPlain: { value: 0 }, uLook: { value: 0 }, uLid: { value: 0 } };
export const foamMaterial = () => new T.ShaderMaterial({ uniforms: { ...U, ...F },
  vertexShader: "attribute vec2 aK; varying vec3 vN, vW; varying vec2 vK; void main() { vK = aK; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `precision highp float; varying vec3 vN, vW; varying vec2 vK; uniform sampler2D uNoise, uMask; uniform vec4 uMaskR, uView; uniform vec3 uEye; uniform float uLook, uLid; ${STUDIO}
  vec2 mask(vec2 p) { return texture2D(uMask, (p - uMaskR.xy) * uMaskR.zw).rg; }
  void main() {
    vec3 N = normalize(vN); float k = floor(vK.x + .5), dz = max(-vW.z, 0.); vec2 q = k > 1.5 && k < 2.5 ? vec2(vW.x + vW.y * 1.13, vW.z) : vW.xy; float wall = step(1.5, k) * step(k, 2.5), low = step(2.5, k);
    vec4 n1 = texture2D(uNoise, q / 236.), n2 = texture2D(uNoise, q / 93. + .37), big = texture2D(uNoise, vW.xy / 1900.); float pore = n1.a * .55 + n2.a * .45;
    float cutK = k > .5 && k < 1.5 ? 1. : 0.; vec2 b = ((n1.rg - .5) * .62 + (n2.rg - .5) * .50) * (1. + cutK * .5 + low * .25); if (wall > .5) { vec3 al = normalize(cross(vec3(0., 0., 1.), N)); N = normalize(N - al * b.x * .8 - vec3(0., 0., 1.) * b.y * .8); } else N = normalize(N - vec3(b, 0.) * .85);
    float black = step(vK.y, dz) * step(.5, k); float seam = smoothstep(1.6, 0., abs(dz - vK.y)) * wall;
    vec3 org = vec3(.98, .150, .0135) * (.86 + .20 * pore + .10 * (big.b - .45)), blk = vec3(.0125, .0115, .0125) * (.75 + .7 * pore); vec3 alb = mix(org, blk, black); alb *= 1. - .35 * seam;
    vec2 lx = uKey.xy / uKey.z; float open = 1., sh; vec2 m0 = mask(vW.xy); sh = m0.r; if (k > 1.5) { vec2 at = vW.xy + vN.xy * 3., pd = vec2(-lx.y, lx.x) * dz; float g = (mask(at + lx * dz * .72).g * 2. + mask(at + lx * dz * .46).g + mask(at + lx * dz * .98).g + mask(at + lx * dz * .72 + pd * .30).g + mask(at + lx * dz * .72 - pd * .30).g) / 6.; open = smoothstep(.12, .95, g); sh = mask(vW.xy + lx * dz * .5).r; }
    float nl = max(dot(N, uKey), 0.); vec2 v = (vW.xy - uView.xy) / uView.zw; float fall = 1.10 - .30 * length(v - vec2(-.42, .55)) * 1.1; fall = mix(fall, 1., .0);
    float dep = exp(-dz * (k > 1.5 ? .016 : .0)); float amb = mix(.30, .42, N.z * .5 + .5) * mix(1., mix(.35, 1., m0.g) * dep, step(1.5, k)); float dir = nl * 1.02 * (1. - .82 * sh) * (k > 1.5 ? open : 1.);
    vec3 c = alb * (vec3(1.02, 1., .97) * dir * fall + vec3(.98, 1., 1.04) * amb * (1. - .45 * sh) * (.75 + .25 * fall)); c += org * (.10 * open + .115) * wall * (1. - black);
    vec3 V = normalize(uEye - vW); float vel = pow(1. - clamp(dot(N, V), 0., 1.), 3.); c += mix(vec3(1., .42, .16), vec3(.5), black) * (vel * .05 + cutK * .05 * nl) * (1. - .6 * sh) * fall * open;
    c *= mix(1., .16, uLid) * mix(1., .055 + .22 * exp(-dot(v, v) * vec2(1.5, 1.2).x), uLook); gl_FragColor = vec4(show(c), 1.);
  }` });

/* ---------- mask of the cuts (green) and shadows of flying objects (red), blurred ---------- */
export function createMask(r, low) {
  const S = low ? 0.25 : 0.25; let a, b, c, w = 0, h = 0; const pocket = new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: "attribute vec2 aK; void main() { gl_Position = aK.x < 2.5 ? vec4(3., 3., 3., 1.) : projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(position, 1.)).xy, 0., 1.); }", fragmentShader: "void main() { gl_FragColor = vec4(0., 1., 0., 1.); }" });
  const cast = new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { uKey: U.uKey }, vertexShader: "uniform vec3 uKey; void main() { vec4 w = modelMatrix * vec4(position, 1.); w.xy -= uKey.xy / uKey.z * max(w.z, 0.) * .62; w.z = 0.; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "void main() { gl_FragColor = vec4(1., 0., 0., 1.); }" });
  const blur = pass("uniform sampler2D a; uniform vec2 d; uniform vec2 rad; varying vec2 vU; void main() { vec2 s = vec2(0.); float w = 0.; for (float i = -4.; i < 4.5; i++) { float g = exp(-i * i * .14); s.r += texture2D(a, vU + d * i * rad.x).r * g; s.g += texture2D(a, vU + d * i * rad.y).g * g; w += g; } gl_FragColor = vec4(s / w, 0., 1.); }", { a: { value: null }, d: { value: new T.Vector2() }, rad: { value: new T.Vector2(1, 1) } }); const cam = new T.OrthographicCamera(0, 1, 1, 0, -10, 10);
  return { pocket, cast, size(W, H) { w = Math.max(16, Math.round(W * S)); h = Math.max(16, Math.round(H * S)); [a, b, c].forEach((t) => t && t.dispose()); const o = { depthBuffer: false, format: T.RGFormat, type: T.UnsignedByteType }; a = new T.WebGLRenderTarget(w, h, o); b = new T.WebGLRenderTarget(w, h, o); c = new T.WebGLRenderTarget(w, h, o); F.uMask.value = c.texture; },
    draw(scene, foam, casters, rect, soft, pockets = 9) { // rect: [x, y, w, h] of the page in world units, y = lower edge
      cam.left = rect[0]; cam.right = rect[0] + rect[2]; cam.bottom = rect[1]; cam.top = rect[1] + rect[3]; cam.updateProjectionMatrix(); F.uMaskR.value.set(rect[0], rect[1], 1 / rect[2], 1 / rect[3]); const k = w / rect[2];
      const vis = []; scene.children.forEach((o) => { vis.push(o.visible); }); r.setRenderTarget(a); r.setClearColor(0x000000, 0); r.clear(); const only = (g, m) => { scene.children.forEach((o, i) => { o.visible = vis[i] && g(o); }); scene.overrideMaterial = m; r.render(scene, cam); }; only((o) => foam.includes(o), pocket); if (casters.length) only((o) => casters.includes(o), cast); scene.overrideMaterial = null; scene.children.forEach((o, i) => { o.visible = vis[i]; });
      const u = blur.uniforms; u.rad.value.set(Math.max(0.4, soft * k / 4), Math.max(0.35, pockets * k / 4)); u.a.value = a.texture; u.d.value.set(1 / w, 0); full(r, b, "", {}, blur); u.a.value = b.texture; u.d.value.set(0, 1 / h); full(r, c, "", {}, blur); r.setRenderTarget(null);
    } };
}
