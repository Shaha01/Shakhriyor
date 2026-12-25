/* ==========================================================
   SUMMON: the six living scenes inside the portal cards.
   buildPortal(THREE, id) → { inside, out, update(t, open), useGate(), materials, dispose() }
   Card space: the window is 2.4 × 3.5 in the plane z = 0, the scene goes back to z = -6, whatever leaves the card goes towards +z.
   No scene lights are needed: every material is cel shaded by itself. Colours are written as they should look on the screen
   (no colour management); the alpha of solid things is not opacity but how much they glow, like everywhere in this style.
   ========================================================== */

let T; // the three.js namespace handed over by the page
const PI = Math.PI, TAU = PI * 2, WIN = [1.2, 1.75];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const step01 = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const over = (o) => clamp(o - 1, 0, 0.2);
const back = (k) => { const c = 1.45, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; }; // arrives with a small overshoot
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hexes = {}, rgb8 = (h) => hexes[h] || (hexes[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const vec = (h, k = 1) => { const c = rgb8(h); return new T.Vector3(c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k); }, tint = (h) => { const c = rgb8(h); return new T.Color(c[0] / 255, c[1] / 255, c[2] / 255); };

/* ==========================================================
   1. Modelling kit: any number of shapes in one mesh with colours per vertex and an ink contour
   ========================================================== */
class Kit {
  constructor(o = {}) { this.P = []; this.N = []; this.C = []; this.X = []; this.O = []; this.I = []; this.J = []; this.fx = !!o.fx; this.ink = !!o.ink; this.B = new T.Matrix4(); this.S = []; }
  push(p, r, s) { this.S.push(this.B.clone()); this.B.multiply(pose(p, r, s)); return this; }
  pop() { this.B.copy(this.S.pop()); return this; }
  /* o: p, r, s place it; glow 0…1 burns by itself, gloss 0…1 has a hard highlight; grad: [colour, axis, from, to];
     flat: facets; ink: false leaves the contour out; fx: 4 numbers or a function; bend: [x, y, z, k] turns normals away from a common middle */
  add(g, color, o = {}) {
    if (o.flat) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); }
    const M = this.B.clone(); if (o.p || o.r || o.s !== undefined) M.multiply(pose(o.p, o.r, o.s));
    const NM = new T.Matrix3().getNormalMatrix(M), P = g.attributes.position, N = g.attributes.normal, base = this.P.length / 3, v = new T.Vector3(), n = new T.Vector3(), flip = M.determinant() < 0;
    const a = o.glow ? 128 + Math.round(o.glow * 127) : Math.round((o.gloss || 0) * 127), c0 = typeof color === "string" ? rgb8(color) : null, c1 = o.grad ? rgb8(o.grad[0]) : null;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const lx = v.x, ly = v.y, lz = v.z; let c = c0 || rgb8(color(lx, ly, lz, N.getX(i), N.getY(i), N.getZ(i)));
      if (c1) { const k = clamp(((o.grad[1] === 0 ? lx : o.grad[1] === 2 ? lz : ly) - o.grad[2]) / (o.grad[3] - o.grad[2])); c = [mix(c[0], c1[0], k), mix(c[1], c1[1], k), mix(c[2], c1[2], k)]; }
      v.applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
      if (o.bend) { const b = o.bend, d = new T.Vector3(v.x - b[0], v.y - b[1], v.z - b[2]).normalize(); n.lerp(d, b[3]).normalize(); }
      this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); this.C.push(c[0], c[1], c[2], a);
      if (this.fx) { const f = o.fx ? (typeof o.fx === "function" ? o.fx(lx, ly, lz, i, v) : o.fx) : ZERO4; this.X.push(f[0], f[1], f[2], f[3]); }
    }
    const from = this.I.length; if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.I.push(base + i);
    if (flip) for (let i = from; i < this.I.length; i += 3) { const q = this.I[i + 1]; this.I[i + 1] = this.I[i + 2]; this.I[i + 2] = q; }
    if (this.ink) { // normals averaged over equal points keep the contour closed at the edges
      const at = new Map(), key = (i) => Math.round(this.P[i * 3] * 4000) + "," + Math.round(this.P[i * 3 + 1] * 4000) + "," + Math.round(this.P[i * 3 + 2] * 4000), ok = o.ink !== false;
      if (ok) for (let i = base; i < base + P.count; i++) { const k = key(i), s = at.get(k) || [0, 0, 0]; s[0] += this.N[i * 3]; s[1] += this.N[i * 3 + 1]; s[2] += this.N[i * 3 + 2]; at.set(k, s); }
      for (let i = base; i < base + P.count; i++) { const s = ok ? at.get(key(i)) : ZERO4, l = Math.hypot(s[0], s[1], s[2]) || 1; this.O.push(s[0] / l, s[1] / l, s[2] / l); }
      if (ok) for (let i = from; i < this.I.length; i++) this.J.push(this.I[i]);
    }
    g.dispose(); return this;
  }
  geo() {
    const g = new T.BufferGeometry(), n = this.P.length / 3, i8 = (a) => { const b = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) b[i * 4 + j] = Math.round(a[i * 3 + j] * 127); return new T.BufferAttribute(b, 4, true); };
    g.setAttribute("position", new T.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", i8(this.N)); g.setAttribute("aC", new T.BufferAttribute(new Uint8Array(this.C), 4, true));
    if (this.fx) g.setAttribute("aX", new T.Float32BufferAttribute(this.X, 4)); const ix = (a) => new T.BufferAttribute(n > 65535 ? new Uint32Array(a) : new Uint16Array(a), 1);
    g.setIndex(ix(this.I)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -2.5), 9);
    if (this.ink && this.J.length) { const h = new T.BufferGeometry(); for (const k in g.attributes) if (k !== "normal" && k !== "aC") h.setAttribute(k, g.attributes[k]); h.setAttribute("aO", i8(this.O)); h.setIndex(ix(this.J)); h.boundingSphere = g.boundingSphere; g.userData.ink = h; }
    return g;
  }
}
const ZERO4 = [0, 0, 0, 0];
function pose(p = [0, 0, 0], r = [0, 0, 0], s = 1) { const S = typeof s === "number" ? [s, s, s] : s; return new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2], "YXZ")), new T.Vector3(...S)); }

/* shapes */
const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r0, r1, h, n = 12, open = false) => new T.CylinderGeometry(r1, r0, h, n, 1, open), ball = (r, d = 2) => new T.IcosahedronGeometry(r, d);
const lathe = (pts, n = 16) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), n), disc = (r, n = 20) => new T.CircleGeometry(r, n);
const shape = (pts) => new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1])));
const ext = (s, d, b = 0, n = 4) => { const g = new T.ExtrudeGeometry(Array.isArray(s) ? shape(s) : s, { depth: d - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: n }); g.translate(0, 0, -d / 2 + b); return g; };
const curve = (pts, closed = false) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed, "centripetal");
const tube = (pts, r, n = 12, m = 6) => new T.TubeGeometry(Array.isArray(pts) ? curve(pts) : pts, n, r, m, false);
const bar = (a, b, r, m = 5) => new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a), new T.Vector3(...b)), 1, r, m, false);
const rrect = (w, h, r, n = 4) => { const s = new T.Shape(), x = w / 2, y = h / 2; void n; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
function raw(pos, idx) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/* a skin over closed rings; rings go from the front (big z) to the back, each counter-clockwise seen from the front */
function loft(rings, caps = true) {
  const P = [], I = [], n = rings[0].length; rings.forEach((r) => r.forEach((p) => P.push(...p)));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, d = j * n + (i + 1) % n, b = a + n, c = d + n; I.push(a, b, c, a, c, d); }
  if (caps) for (let i = 1; i < n - 1; i++) { I.push(0, i, i + 1); const l = (rings.length - 1) * n; I.push(l, l + i + 1, l + i); } return raw(P, I);
}
const ring = (z, w, y0, y1, cx = 0, n = 14, e = 0.62) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); return [cx + Math.sign(c) * Math.abs(c) ** e * w, (y0 + y1) / 2 + Math.sign(s) * Math.abs(s) ** e * (y1 - y0) / 2, z]; });

/* thin capital letters on a grid 4 wide and 6 high: neon tubes are bent along them */
const GLYPH = {
  A: [[[0, 0], [0, 4.4], [2, 6], [4, 4.4], [4, 0]], [[0, 2.2], [4, 2.2]]], C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]], E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]],
  G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 3], [2.2, 3]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]], I: [[[2, 0], [2, 6]]], K: [[[0, 0], [0, 6]], [[4, 6], [0, 2.6]], [[1.4, 3.6], [4, 0]]],
  M: [[[0, 0], [0, 6], [2, 3], [4, 6], [4, 0]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]], O: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]]], R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[2, 3], [4, 0]]],
  S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]], T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]], X: [[[0, 0], [4, 6]], [[0, 6], [4, 0]]], Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  2: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]], 4: [[[3, 0], [3, 6], [0, 2], [4, 2]]],
};
/* lines of a word: arrays of [x, y] with the word centred at 0; tall = height of a letter */
function letters(text, tall, o = {}) {
  const s = tall / 6, adv = 4 * s * (o.wide || 1) + (o.gap || 0.3) * tall, out = [], n = text.length;
  [...text].forEach((c, i) => { const x = o.down ? -2 * s * (o.wide || 1) : (i - (n - 1) / 2) * adv - 2 * s * (o.wide || 1), y = o.down ? ((n - 1) / 2 - i) * tall * (1 + (o.gap || 0.3)) - tall / 2 : -tall / 2; for (const l of GLYPH[c] || []) out.push(l.map((p) => [x + p[0] * s * (o.wide || 1), y + p[1] * s])); });
  return out;
}
/* a line with a square section, corners kept sharp: cheap neon */
function wire(line, r) {
  const P = [], I = [], n = line.length;
  for (let i = 0; i < n; i++) {
    const p = line[i], a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, n - 1)], d1 = i ? norm2(p[0] - a[0], p[1] - a[1]) : norm2(b[0] - p[0], b[1] - p[1]), d2 = i < n - 1 ? norm2(b[0] - p[0], b[1] - p[1]) : d1, m = norm2(-d1[1] - d2[1], d1[0] + d2[0]), k = r / Math.max(m[0] * -d1[1] + m[1] * d1[0], 0.45), e = i === 0 ? -r : i === n - 1 ? r : 0, x = p[0] + d1[0] * e, y = p[1] + d1[1] * e;
    P.push(x + m[0] * k, y + m[1] * k, 0, x, y, r, x - m[0] * k, y - m[1] * k, 0, x, y, -r);
    if (i) for (let j = 0; j < 4; j++) { const u = (i - 1) * 4 + j, v = (i - 1) * 4 + (j + 1) % 4; I.push(u, v, v + 4, u, v + 4, u + 4); }
  }
  I.push(0, 2, 1, 0, 3, 2); const l = (n - 1) * 4; I.push(l, l + 1, l + 2, l, l + 2, l + 3); return raw(P, I);
}
const norm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/* ==========================================================
   2. Cel shading. All light is computed in card space, so a turned card keeps its picture
   ========================================================== */
const VERT = /* glsl */`
attribute vec4 aC;
#ifdef HAS_X
attribute vec4 aX; varying vec4 vX;
#endif
#ifdef INK
attribute vec4 aO;
#endif
uniform mat4 uInv; uniform float uT, uOpen, uInk; varying vec3 vC, vN, vP, vE; varying float vG;
/*HEAD*/
void main() {
  vec3 p = position, n;
  #ifdef INK
  n = aO.xyz;
  #else
  n = normal; vC = aC.rgb; vG = aC.a;
  #endif
  #ifdef HAS_X
  vX = aX;
  #endif
  /*MOVE*/
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
  #endif
  vec4 w = m * vec4(p, 1.);
  #ifdef INK
  w.xyz += normalize(mat3(m) * n + 1e-6) * uInk;
  #ifdef SOFT
  w.xyz += normalize(w.xyz - cameraPosition) * uInk * 9.; // contours inside a cloud sink into it, only the outer one stays
  #endif
  #endif
  vP = (uInv * w).xyz; vN = mat3(uInv) * (mat3(m) * n); vE = (uInv * vec4(cameraPosition, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */`
uniform vec3 uL, uSun, uShade, uRim, uRimL, uFog, uFogR, uInkC; uniform vec2 uCut, uWin; uniform float uT, uOpen, uAlpha, uDim, uGlow; varying vec3 vC, vN, vP, vE; varying float vG;
#ifdef HAS_X
varying vec4 vX;
#endif
/*HEAD*/
void main() {
  #ifdef CLIP
  if (vP.z < 0.) { vec2 h = abs(mix(vP.xy, vE.xy, -vP.z / max(vE.z - vP.z, 1e-4))); if (h.x > uWin.x || h.y > uWin.y) discard; }
  #endif
  /*CUT*/
  float fog = smoothstep(uFogR.x, uFogR.y, -vP.z) * uFogR.z, al = uAlpha;
  #ifdef INK
  gl_FragColor = vec4(mix(uInkC, uFog, fog) * uDim, 0.);
  #else
  vec3 c = vC, n = normalize(vN); float g = max(vG * 2. - 1., 0.), s = vG < .5 ? vG * 2. : 0.;
  #ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) n = -n;
  #endif
  { /*PAINT*/ }
  #ifdef UNLIT
  gl_FragColor = vec4(c * uDim, al);
  #else
  float l = dot(n, uL), aw = fwidth(l) + .003; vec3 v = normalize(vE - vP);
  vec3 k = mix(uShade, uSun, smoothstep(-aw, aw, l - uCut.x)); k *= 1. + .10 * smoothstep(-aw, aw, l - uCut.y);
  vec3 q = c * k; q = mix(q, vec3(1., .98, .94), smoothstep(0., .012, dot(n, normalize(uL + v)) - mix(1.01, .93, s)) * step(.02, s) * .9);
  q += uRim * (c + .12) * smoothstep(0., .05, .34 - max(dot(n, v), 0.)) * smoothstep(-.05, .1, dot(n, uRimL));
  gl_FragColor = vec4(mix(mix(q, c, g), uFog, fog * (1. - g * .85)) * mix(uDim, 1., g), g * uGlow);
  #endif
  #endif
}`;
const cut = (src, o) => src.replace("/*HEAD*/", o.head || "").replace("/*MOVE*/", o.move || "").replace("/*PAINT*/", o.paint || "").replace("/*CUT*/", o.cut || "");

class Look {
  /* sun, shade: tints of the lit and of the shaded side; cut: where the light breaks; fog: [colour, from, to, how much] */
  constructor(o) {
    const L = new T.Vector3(...o.light).normalize(), one = (out) => ({ uInv: { value: new T.Matrix4() }, uInk: { value: o.ink || 0.012 }, uFogR: { value: out ? new T.Vector3(0, 1, 0) : new T.Vector3(...o.fog.slice(1)) } });
    this.U = { uT: { value: 0 }, uOpen: { value: 0 }, uL: { value: L }, uSun: { value: vec(o.sun, o.power || 1) }, uShade: { value: vec(o.shade) }, uRim: { value: vec(o.rim || "#000000", o.rimPower ?? 1) }, uRimL: { value: new T.Vector3(...(o.rimFrom || [0.6, 0.5, -0.6])).normalize() }, uFog: { value: vec(o.fog[0]) }, uInkC: { value: vec(o.inkColor || "#0b1750") }, uCut: { value: new T.Vector2(...(o.cut || [0.12, 0.72])) }, uWin: { value: new T.Vector2(...WIN) }, uAlpha: { value: 0 }, uDim: { value: 1 }, uGlow: { value: 0.34 } };
    this.side = [one(false), one(true)]; this.inkW = o.ink || 0.012; this.mats = [[], []]; this.geos = new Set(); this.tex = [];
  }
  mat(o = {}) {
    const w = o.out ? 1 : 0, defines = { ...(o.defs || {}) }; defines.CLIP = 1; if (o.fx) defines.HAS_X = 1; if (o.isInk) defines.INK = 1; if (o.unlit) defines.UNLIT = 1; if (o.soft) defines.SOFT = 1;
    const m = new T.ShaderMaterial({ defines, vertexShader: cut(VERT, { head: o.vhead, move: o.move }), fragmentShader: cut(FRAG, { head: o.head, paint: o.paint, cut: o.cut }), uniforms: { ...this.U, ...this.side[w], ...(o.uniforms || {}) }, side: o.isInk ? T.BackSide : o.side ?? T.FrontSide, transparent: !!(o.add || o.alpha), ...(o.add || o.alpha ? { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: o.add ? T.OneFactor : T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } : { blending: T.NoBlending }), depthWrite: !(o.add || o.alpha || o.sky) });
    m.userData.layer = o.sky ? 2 : o.add || o.alpha ? 3 : 1; this.mats[w].push(m); return m;
  }
  /* one mesh, plus its contour when the kit drew one */
  mesh(g, o = {}) {
    if (g instanceof Kit) g = g.geo(); const inkG = o.noInk ? null : g.userData.ink, n = o.count || 0, mk = (geo, mat) => { const m = n ? new T.InstancedMesh(geo, mat, n) : new T.Mesh(geo, mat); m.renderOrder = o.order ?? mat.userData.layer; m.frustumCulled = false; this.geos.add(geo); return m; };
    const m = mk(g, o.mat || this.mat(o)); if (inkG) { const k = mk(inkG, this.mat({ ...o, isInk: true })); if (n) k.instanceMatrix = m.instanceMatrix; k.renderOrder += 0.5; m.add(k); m.userData.ink = k; } return m;
  }
  /* everything behind the scene: half a ball closed up to the window */
  sky(paint, o = {}) { const g = new T.SphereGeometry(1, 40, 20, 0, TAU, 0, PI / 2); g.rotateX(-PI / 2); g.scale(5.6, 5.6, 6); const n = g.attributes.position.count; g.setAttribute("aC", new T.BufferAttribute(new Uint8Array(n * 4), 4, true)); return this.mesh(g, { ...o, sky: true, unlit: true, side: T.BackSide, paint: `vec3 d = normalize(vP * vec3(1., 1., .93)); ${paint} fog = 0.;` }); }
}
const NOISE = /* glsl */`
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float edge(float d) { return smoothstep(-fwidth(d), fwidth(d), d); }
float cut(float a, float x) { float w = fwidth(x) * .8 + 1e-4; return smoothstep(a - w, a + w, x); }`;
const G3 = (h) => { const c = rgb8(h); return `vec3(${c.map((v) => (v / 255).toFixed(4)).join(", ")})`; };

/* ==========================================================
   3. F1 Maps: a circuit that climbs a hill cut in contour steps, the car takes off from the crest
   ========================================================== */
function sceneF1(portal) {
  const k = new Look({ light: [-0.30, 0.74, 0.80], sun: "#fff3dc", shade: "#a08ce0", power: 1.08, rim: "#ffb46a", rimFrom: [0.5, 0.5, -0.7], fog: ["#ffae62", 2.6, 6.4, 0.34], cut: [0.18, 0.86], ink: 0.011, inkColor: "#20122e" }), { inside, out } = portal, R = rng(11);

  /* the line of the circuit in driving order, in through the left edge, out through the middle of the window */
  const lift = (z) => mix(-0.32, -0.06, clamp((-z - 0.9) / 4)), path = curve([[1.95, -1.5, 0.3], [2.05, -1.42, -1.1], [2.35, -1.05, -2.3], [1.75, -0.45, -3.5], [0.75, 0.42, -4.45], [-0.35, 1.05, -5.0], [-1.45, 1.0, -4.95], [-1.95, 0.55, -4.35], [-1.25, 0.02, -3.85], [-0.05, -0.32, -3.5], [0.62, -0.72, -3.0], [0.1, -1.22, -2.4], [-0.62, -1.4, -1.85], [-0.62, -1.2, -1.3], [-0.3, -1.02, -0.75], [-0.05, -1.0, -0.02]].map(([x, y, z]) => [x, y + lift(z), z]));
  const N = 260, pts = path.getSpacedPoints(N), wide = (z) => mix(1.3, 0.34, clamp(-z / 4.6) ** 0.62), side = pts.map((p, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, N)], d = norm2(b.x - a.x, b.z - a.z); return [d[1], -d[0]]; });

  /* terrain: a height field pulled to the track, painted in contour steps like a relief map */
  const hill = (x, z) => { const q = -z, a = step01(1.7, 5.6, q); return lift(z) - 1.72 + a * (2.45 - Math.abs(x + 0.4) * 0.22) + Math.sin(z - x * 1.7) * 0.10 + Math.sin(2 - x * 0.9 - z * 1.8) * 0.12 + step01(1.0, 3.4, Math.abs(x)) * (0.75 + 0.25 * Math.sin(z * 2.1 + x)) * (1 - a * 0.55); };
  const height = (x, z) => { let d = 1e9, y = 0, w = 0; for (let i = 0; i <= N; i++) { const p = pts[i], e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; y = p.y; w = wide(p.z); } } d = Math.sqrt(d); return mix(y - 0.055, hill(x, z), step01(w * 0.74, w * 0.74 + 0.6, d)); };
  { const nx = 84, nz = 60, P = [], I = [], X = (i) => { const u = i / nx * 2 - 1; return Math.sign(u) * Math.abs(u) ** 1.35 * 5.6; }, Z = (j) => -0.02 - (j / nz) ** 1.25 * 5.9;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(X(i), height(X(i), Z(j)), Z(j));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    const g = new Kit(); g.add(raw(P, I), "#ffffff"); const W = [], J = []; for (let i = 0; i <= nx; i++) { W.push(X(i), P[i * 3 + 1], -0.02, X(i), -3.2, -0.02); if (i < nx) J.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); } g.add(raw(W, J), "#e0d2f0");
    inside.add(k.mesh(g, { uniforms: { uCut: { value: new T.Vector2(-0.12, 2) } }, head: NOISE, paint: `float y = (vP.y + 2.) / .25, f = floor(y), e = abs(fract(y) - .5), w = fwidth(y); vec3 a = f < 1. ? ${G3("#123f6b")} : f < 2. ? ${G3("#12617d")} : f < 3. ? ${G3("#13857f")} : f < 4. ? ${G3("#3aa877")} : f < 5. ? ${G3("#8ec266")} : f < 6. ? ${G3("#e3cf5e")} : f < 7. ? ${G3("#ffb84f")} : f < 8. ? ${G3("#ff9a4a")} : ${G3("#ff7d4a")}; c *= a; c *= 1. - .30 * smoothstep(.5 - .035 - w, .5 - .035 + w * .2, e) * (1. - smoothstep(.2, .6, w));` })); }

  /* asphalt, kerbs, the racing line in the three sector colours of the project */
  { const g = new Kit({ fx: true }), strip = (o0, o1, y, fx, drop = 0) => { const P = [], I = [], C = []; for (let i = 0; i <= N; i++) { const p = pts[i], w = wide(p.z) / 2, z = Math.min(p.z, -0.021); for (const o of [o0, o1]) P.push(p.x + side[i][0] * w * o, p.y + y - (o === o1 ? drop : 0), Math.min(z + side[i][1] * w * o, -0.021)); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } C.push(i, i); } g.add(raw(P, I), "#ffffff", { fx: (x, y, z, i) => [C[i] / N, fx, 0, 0], }); };
    strip(-1, 1, 0, 0); strip(-1.17, -1, 0.012, 1); strip(1, 1.17, 0.012, 1); strip(-1.17, -1.19, 0.012, 5, 0.12); strip(1.17, 1.19, 0.012, 5, 0.12); strip(-0.95, -0.9, 0.004, 2); strip(0.9, 0.95, 0.004, 2); strip(-0.05, 0.05, 0.005, 3);
    { const lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y)), P = [], I = [], Y = (i) => -1.665 + (pts[i].y - lo) / (hi - lo) * 0.21; for (let i = 0; i <= N; i++) { const x = mix(-1.02, 1.02, i / N); P.push(x, Y(i), -0.012, x, -1.69, -0.012, x, Y(i) + 0.022, -0.01, x, Y(i), -0.01); if (i) for (const o of [0, 2]) { const a = i * 4 - 4 + o; I.push(a, a + 1, a + 5, a, a + 5, a + 4); } } g.add(raw(P, I), "#ffffff", { fx: (x, y, z, i) => [Math.floor(i / 4) / N, i % 4 < 2 ? 4 : 3, 0, 0] }); }
    inside.add(k.mesh(g, { fx: true, side: T.DoubleSide, head: NOISE, paint: `float q = vX.y; vec3 s3 = vX.x < .36 ? ${G3("#2f57ff")} : vX.x < .72 ? ${G3("#ffd21f")} : ${G3("#ff2f45")};
      c = q < .5 ? ${G3("#3a2f55")} : q < 1.5 ? mix(${G3("#f0253a")}, ${G3("#fff4e2")}, step(.5, fract(vX.x * 74.))) : q < 2.5 ? ${G3("#fff4e2")} : s3; if (q > 2.5) g = 1.; if (q > 4.5) { c = ${G3("#1c5f73")}; g = 0.; } else if (q > 3.5) c = mix(${G3("#123f6b")}, s3, .42); else if (q > 2.5 && fract(vX.x * 30. - uT * .9) > .62) c = mix(c, vec3(1.), .75);` })); }

  /* stands, trees, boards, flags and the gantry with five start lights */
  { const g = new Kit({ ink: true });
    for (const s of [-1, 1]) { g.add(box(0.1, 4.2, 0.1), "#34264f", { p: [s * 2.0, 0.1, -1.25] }); g.add(box(0.1, 4.2, 0.1), "#34264f", { p: [s * 2.0, 0.1, -1.55] }); for (let i = 0; i < 9; i++) g.add(bar([s * 2.0, -1.9 + i * 0.4, i % 2 ? -1.25 : -1.55], [s * 2.0, -1.5 + i * 0.4, i % 2 ? -1.55 : -1.25], 0.022, 4), "#4a3768", { ink: false }); }
    for (const [y, z] of [[1.28, -1.25], [1.62, -1.25], [1.28, -1.55], [1.62, -1.55]]) g.add(box(6, 0.07, 0.07), "#34264f", { p: [0, y, z] }); for (let i = -9; i < 9; i++) g.add(bar([i * 0.24, i % 2 ? 1.28 : 1.62, -1.25], [i * 0.24 + 0.24, i % 2 ? 1.62 : 1.28, -1.25], 0.018, 4), "#4a3768", { ink: false });
    const stand = (x, y, z, r, w, m) => { g.push([x, y, z], [0, r, 0]); for (let i = 0; i < m; i++) { g.add(box(w, 0.16, 0.22), i % 2 ? "#fff1d8" : "#e8d3c8", { p: [0, i * 0.15, -i * 0.2], ink: i === m - 1 }); for (let j = 0; j < w / 0.075; j++) if (R() < 0.86) g.add(new T.OctahedronGeometry(0.036, 0), ["#ff3347", "#ffd21f", "#2f57ff", "#ffffff", "#ff8f3a", "#24173c"][Math.floor(R() * 6)], { p: [-w / 2 + 0.05 + j * 0.075, 0.13 + i * 0.15 + R() * 0.02, -i * 0.2], s: [1, 1.35, 1], ink: false }); } g.add(box(w + 0.2, 0.05, m * 0.24 + 0.1), "#ff3347", { p: [0, m * 0.15 + 0.62, -m * 0.1], r: [-0.16, 0, 0] }); for (const s of [-1, 1]) g.add(box(0.05, m * 0.15 + 0.7, 0.05), "#fff1d8", { p: [s * w / 2, m * 0.07 + 0.25, -m * 0.2] }); g.pop(); };
    stand(-1.85, height(-1.85, -2.5) - 0.02, -2.4, 0.7, 1.5, 5); stand(1.3, height(1.3, -2.1) - 0.02, -2.0, -0.5, 1.0, 4);
    for (let n = 0, i = 0; n < 74 && i < 900; i++) { const x = (R() * 2 - 1) * 4.4, z = -0.8 - R() * 4.9; let d = 1e9, w = 0; for (const p of pts) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; w = wide(p.z); } } if (d < w * 0.62 + 0.16 || (Math.abs(x) < 1.0 && z > -1.7) || Math.hypot(x + 1.85, z + 2.6) < 0.95 || Math.hypot(x - 1.3, z + 2.1) < 0.75) continue; n++; const s = 0.62 + R() * 0.5, y = height(x, z), c = ["#0f6e6a", "#1b8f73", "#0c5866"][Math.floor(R() * 3)]; g.add(cyl(0.02, 0.016, 0.1, 5, true), "#5b2f3e", { p: [x, y + 0.04, z], s, ink: false }); g.add(new T.ConeGeometry(0.13, 0.42, 7), c, { p: [x, y + 0.27 * s, z], s, grad: ["#57c08a", 1, -0.05, 0.21] }); }
    for (const [x, z, r, c] of [[0.98, -1.05, -0.5, "#ff3347"], [-1.3, -1.15, 0.45, "#ffd21f"], [1.55, -3.75, -0.3, "#2f57ff"]]) g.add(box(0.72, 0.17, 0.04), c, { p: [x, height(x, z) + 0.12, z], r: [0, r, 0] });
    inside.add(k.mesh(g)); }

  /* flags that never rest, start lights: one more every 0.8 s, then all go out */
  { const g = new Kit({ fx: true }), C = ["#ff3347", "#ffd21f", "#2f57ff"]; [[1.62, -1.7, 1.15], [-1.25, -3.1, 0.8], [-1.65, -2.95, 0.8], [-2.05, -2.8, 0.8], [0.35, -4.9, 0.7], [-0.55, -5.25, 0.7]].forEach(([x, z, s], i) => { const y = height(x, z) - 0.03; g.add(cyl(0.014, 0.012, 1, 5, true), "#fff1d8", { p: [x, y + 0.5 * s, z], s }); const f = new T.PlaneGeometry(0.5, 0.26, 8, 1); f.translate(0.25, 0, 0); g.add(f, C[i % 3], { p: [x + 0.01, y + 0.86 * s, z], s, fx: (lx) => [lx * 2, i * 1.7, s, 1] }); });
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.27; g.add(ext(rrect(0.21, 0.4, 0.05), 0.1), "#1c1636", { p: [x, 1.1, -1.18] }); for (const y of [1.19, 1.01]) g.add(disc(0.066, 16), "#ff2f45", { p: [x, y, -1.125], fx: [i, 0, 0, 2] }); }
    inside.add(k.mesh(g, { fx: true, side: T.DoubleSide, move: "if (aX.w == 1.) { float q = aX.x * 6. - uT * 7. + aX.y; p.z += sin(q) * .07 * aX.x * aX.z; p.y -= aX.x * .05; n = normalize(vec3(-cos(q) * .55, 0., 1.)); }", paint: "if (vX.w > 1.5) { float q = mod(uT + 1.5, 7.), on = step(vX.x * .8, q) * step(q, 4.9); c = mix(vec3(.30, .07, .16), c, on); g = on; }" })); }

  /* summer clouds far behind the hill */
  inside.add(k.mesh(puffs([[2.0, 2.1, -5.4, 0.52], [1.5, 2.3, -5.5, 0.62], [1.0, 2.05, -5.45, 0.4], [2.7, 2.0, -5.4, 0.6], [-1.75, 2.75, -5.4, 0.42], [-2.3, 2.95, -5.4, 0.62], [-2.9, 2.8, -5.4, 0.5], [-1.35, 2.6, -5.45, 0.28], [4.0, 2.2, -4.6, 0.8], [0.6, 1.9, -5.5, 0.26], [-4.2, 2.6, -4.4, 0.8]], [0, -1, -5.4], 0.35, "#fff2dd"), { ...PUFF, order: 1.4 }));

  inside.add(k.sky(`vec2 s = d.xy / max(-d.z, .12) - vec2(-.10, .30); float r = length(s), a = atan(s.y, s.x), y = d.y / max(-d.z, .25);
    c = mix(${G3("#ffd98a")}, ${G3("#ff8a3c")}, smoothstep(.10, .34, y)); c = mix(c, ${G3("#f0402f")}, smoothstep(.30, .62, y)); c = mix(c, ${G3("#c81f45")}, smoothstep(.62, 1.1, y)); float ray = step(.5, fract(a * 14. / 6.28318 + uT * .012)); c = mix(c, c * 1.10 + .02, ray * smoothstep(.17, .34, r)); c = mix(c, ${G3("#ffb548")}, 1. - edge(r - .275)); c = mix(c, ${G3("#fff3cf")}, 1. - edge(r - .205));`, { head: NOISE }));

  /* the rest of the field runs along the circuit */
  const PACK = 7, pack = k.mesh(smallCar(), { count: PACK }), M = new T.Matrix4(), ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), pos = new T.Vector3(); inside.add(pack);
  ["#ffffff", "#ffd84a", "#6fa0ff", "#ff9a4a", "#7dffd0", "#ff7aa8", "#c9b8ff"].forEach((c, i) => pack.setColorAt(i, tint(c)));

  /* the hero */
  const hero = new T.Group(), body = k.mesh(raceCar(), { out: true, fx: true, head: NOISE, paint: `if (vX.w > .5) { float q = vX.z + vX.y * .9; if (vX.w < 1.5) { c = mix(c, ${G3("#fff6ea")}, edge(q - .80)); float b = q + .23; if (b > -.17 && b < .0) { float e = (b + .17) / .17 * 3.; c = e < 1. ? ${G3("#2547ff")} : e < 2. ? ${G3("#ffd21f")} : ${G3("#fff6ea")}; } } else { c = mix(c, ${G3("#ffd21f")}, edge(abs(vX.x) - .235)); } }` });
  const wheels = k.mesh(wheel(), { out: true, count: 4 }), WH = [[-0.31, 0.15, 0.62, 0.82], [0.31, 0.15, 0.62, 0.82], [-0.31, 0.16, -0.66, 1.12], [0.31, 0.16, -0.66, 1.12]], E = new T.Euler(0, 0, 0, "YXZ"), Q = new T.Quaternion(), S = new T.Vector3(); hero.add(body, wheels); out.add(hero);
  /* sparks from under the floor and the lines of speed */
  { const g = new Kit({ fx: true }); for (let i = 0; i < 46; i++) g.add(new T.OctahedronGeometry(0.02, 0), i % 3 ? "#ffd24a" : "#fff3c8", { s: [0.42, 0.42, 3.6], glow: 1, fx: [R(), R(), R(), 0] }); const m = k.mesh(g, { out: true, fx: true, move: "float a = fract(uT * (1.3 + aX.z) + aX.x); p *= (1. - a) * smoothstep(0., .08, a) * smoothstep(.0, .35, uOpen); p += vec3((aX.y - .5) * (.3 + a * 1.0), .04 + a * (.55 * aX.z) - a * a * .9, -.72 - a * (1.5 + aX.y));" }); hero.add(m); }
  const rush = new Kit({ fx: true }); for (let i = 0; i < 34; i++) { const a = R() * TAU, r = 0.62 + R() * 0.95; rush.add(new T.ConeGeometry(0.013 + R() * 0.014, 1, 4), i % 4 ? "#ffffff" : "#ffd24a", { r: [PI / 2, 0, 0], glow: 1, fx: [Math.cos(a) * r, Math.sin(a) * r, R(), 0.7 + R()] }); }
  const lines = k.mesh(rush, { out: true, fx: true, move: "float a = fract(uT * 1.6 * aX.w + aX.z); p.z *= .5 + a; p *= smoothstep(.0, .5, uOpen) * smoothstep(0., .2, a) * smoothstep(1., .7, a); p += vec3(aX.xy * (1. + a * .25), -1.2 + a * 3.);" }); out.add(lines);
  const shade = k.mesh((() => { const g = new Kit(); g.add(ext(rrect(0.8, 2.0, 0.2), 0.002), "#1f1638", { r: [-PI / 2, 0, 0], glow: 1 }); return g; })(), { out: true }); out.add(shade);

  portal.update = (t, o) => {
    for (let i = 0; i < PACK; i++) { const s = (i * 0.052 + (i > 3 ? 0.27 : 0) + t * 0.052) % 1 * 0.86, f = s * N, a = Math.floor(f), u = f - a, p = pts[a], q = pts[a + 1]; pos.set(mix(p.x, q.x, u), mix(p.y, q.y, u) + 0.004, mix(p.z, q.z, u)); az.subVectors(q, p).normalize(); ax.set(0, 1, 0).cross(az).normalize(); ay.crossVectors(az, ax); const w = wide(pos.z) * 0.66 * step01(0, 0.02, s) * step01(0.86, 0.835, s); M.makeBasis(ax, ay, az).scale(S.set(w, w, w)).setPosition(pos); pack.setMatrixAt(i, M); }
    pack.instanceMatrix.needsUpdate = true;
    const e = step01(0, 1, o), v = over(o), h = Math.sin(e * PI), bob = Math.sin(t * 1.7) * e, buzz = Math.sin(t * 47) * 0.0025 * (1 - e * 0.6), idle = Math.sin(t * 0.9) * (1 - e);
    hero.position.set(mix(-0.14, 0.34, e) - idle * 0.06, -1.315 + e * 0.93 + h * 0.5 + v * 0.5 + bob * 0.04 + buzz, mix(-0.80, 1.45, e) + v * 1.6 + idle * 0.05); hero.rotation.set(-0.02 - v * 0.8 - h * 0.45 + e * 0.13 + bob * 0.03, mix(0.40, 0.62, e) - idle * 0.06, mix(0, 0.17, e) + Math.sin(t * 1.1) * 0.03 * e, "YXZ"); hero.scale.setScalar(mix(1.06, 1.28, e));
    const steer = 0.18 + 0.12 * Math.sin(t * 1.3); for (let i = 0; i < 4; i++) { const w = WH[i]; E.set(t * 21, i < 2 ? steer : 0, 0); Q.setFromEuler(E); M.compose(pos.set(w[0], w[1] - e * (i < 2 ? 0.035 : 0.05), w[2]), Q, S.set(w[3], 1.04, 1.04)); wheels.setMatrixAt(i, M); } wheels.instanceMatrix.needsUpdate = true;
    lines.position.copy(hero.position); lines.rotation.set(0.10, 0.55 * e, 0); shade.position.set(hero.position.x + 0.05, -1.305, hero.position.z); shade.rotation.y = hero.rotation.y; shade.scale.setScalar(Math.max(0.001, 1 - e * 1.6)); shade.visible = e < 0.6;
  };
  return k;
}

function wheel() { // turns around x
  const g = new Kit({ ink: true }), r = [0, 0, PI / 2]; g.add(lathe([[0.075, -0.072], [0.125, -0.074], [0.146, -0.058], [0.15, -0.03], [0.15, 0.03], [0.146, 0.058], [0.125, 0.074], [0.075, 0.072]], 22), "#2a2338", { r }); g.add(cyl(0.08, 0.08, 0.1, 16), "#4b4460", { r, ink: false });
  for (const s of [-1, 1]) { g.add(new T.RingGeometry(0.098, 0.114, 22), "#ffd21f", { r: [0, s * PI / 2, 0], p: [s * 0.0755, 0, 0], glow: 0.35, ink: false }); g.add(new T.RingGeometry(0.0, 0.075, 5), "#8f88a8", { r: [0, s * PI / 2, 0], p: [s * 0.058, 0, 0], ink: false }); } return g;
}
function raceCar() {
  const g = new Kit({ fx: true, ink: true }), RED = "#f01f33", CREAM = "#fff6ea", DARK = "#2a2140", c = (part) => (x, y, z, i, v) => [v.x, v.y, v.z, part];
  g.add(loft([ring(1.0, 0.035, 0.072, 0.104), ring(0.95, 0.056, 0.066, 0.13), ring(0.72, 0.066, 0.082, 0.185), ring(0.46, 0.092, 0.07, 0.228), ring(0.24, 0.124, 0.05, 0.262), ring(0.04, 0.132, 0.045, 0.262), ring(-0.13, 0.13, 0.045, 0.272), ring(-0.17, 0.12, 0.045, 0.31), ring(-0.215, 0.096, 0.045, 0.392), ring(-0.42, 0.082, 0.05, 0.346), ring(-0.66, 0.05, 0.06, 0.25), ring(-0.92, 0.024, 0.09, 0.15)]), RED, { gloss: 0.55, fx: c(1) });
  for (const s of [-1, 1]) { g.add(loft([ring(0.17, 0.088, 0.075, 0.225, s * 0.215), ring(0.1, 0.098, 0.062, 0.235, s * 0.215), ring(-0.12, 0.1, 0.05, 0.225, s * 0.212), ring(-0.4, 0.075, 0.05, 0.168, s * 0.16), ring(-0.72, 0.03, 0.055, 0.105, s * 0.09)]), RED, { gloss: 0.55, fx: c(1) }); g.add(ext(rrect(0.13, 0.1, 0.03), 0.01), "#120c1e", { p: [s * 0.215, 0.153, 0.172], ink: false }); }
  g.add(ext([[-0.12, 0.42], [-0.3, 0.2], [-0.31, -0.75], [0.31, -0.75], [0.3, 0.2], [0.12, 0.42]], 0.018), DARK, { p: [0, 0.036, 0], r: [PI / 2, 0, 0], s: [1, 1, 1] });
  // front wing, three planes and end plates
  for (const [z, y, d, a, col] of [[1.0, 0.045, 0.13, 0.05, CREAM], [0.92, 0.075, 0.09, 0.32, RED], [0.85, 0.105, 0.075, 0.5, RED]]) g.add(ext([[-0.36, 0], [-0.36, -d], [-0.07, -d * 1.25], [0.07, -d * 1.25], [0.36, -d], [0.36, 0], [0.09, d * 0.35], [-0.09, d * 0.35]], 0.013), col, { p: [0, y, z], r: [PI / 2 + a, 0, 0], gloss: 0.3, fx: c(2) });
  for (const s of [-1, 1]) { g.add(ext([[-0.12, 0], [0.12, 0], [0.12, 0.05], [0.02, 0.115], [-0.12, 0.125]], 0.014), CREAM, { p: [s * 0.365, 0.03, 0.93], r: [0, -PI / 2, 0], fx: c(0) }); }
  // rear wing
  g.add(ext([[-0.27, 0], [0.27, 0], [0.27, 0.125], [-0.27, 0.125]], 0.018), RED, { p: [0, 0.375, -0.93], r: [PI / 2 - 0.12, 0, 0], fx: c(2), gloss: 0.3 }); g.add(ext([[-0.27, 0], [0.27, 0], [0.27, 0.085], [-0.27, 0.085]], 0.014), CREAM, { p: [0, 0.41, -1.02], r: [PI / 2 - 0.62, 0, 0], fx: c(0) }); g.add(box(0.44, 0.014, 0.09), DARK, { p: [0, 0.17, -0.94], r: [0.3, 0, 0] }); g.add(box(0.02, 0.24, 0.07), DARK, { p: [0, 0.27, -0.94], r: [0.15, 0, 0] });
  for (const s of [-1, 1]) g.add(ext([[-0.1, 0], [0.07, 0], [0.14, 0.12], [0.14, 0.32], [-0.1, 0.32]], 0.014), RED, { p: [s * 0.275, 0.135, -0.94], r: [0, PI / 2, 0], fx: c(0), gloss: 0.3 });
  // cockpit, halo, helmet, mirrors
  g.add(ball(0.1, 2), "#120c1e", { p: [0, 0.246, 0.04], s: [0.85, 0.3, 1.5], ink: false }); g.add(ball(0.062, 2), "#ffd21f", { p: [0, 0.305, -0.03], gloss: 0.7 }); g.add(ball(0.056, 2), "#1b1230", { p: [0, 0.31, -0.012], s: [1.02, 0.42, 1], gloss: 0.8, ink: false });
  g.add(tube([[-0.105, 0.285, -0.16], [-0.112, 0.338, -0.06], [-0.082, 0.362, 0.07], [0, 0.366, 0.13], [0.082, 0.362, 0.07], [0.112, 0.338, -0.06], [0.105, 0.285, -0.16]], 0.0145, 20, 6), DARK); g.add(tube([[0, 0.364, 0.13], [0, 0.32, 0.19], [0, 0.255, 0.25]], 0.012, 5, 5), DARK);
  for (const s of [-1, 1]) { g.add(bar([s * 0.11, 0.25, 0.17], [s * 0.2, 0.295, 0.19], 0.006, 4), DARK, { ink: false }); g.add(ext(rrect(0.075, 0.036, 0.012), 0.03), RED, { p: [s * 0.215, 0.3, 0.19] });
    for (const [z, y, w] of [[0.62, 0.15, 0.25], [-0.66, 0.15, 0.24]]) for (const [dz, dy, by] of [[0.13, 0.05, 0.17], [-0.12, 0.05, 0.17], [0.12, -0.05, 0.085], [-0.11, -0.05, 0.085]]) g.add(bar([s * 0.05, by, z + dz], [s * w, y + dy, z], 0.0085, 4), DARK, { ink: false }); }
  g.add(ext([[0.02, 0], [0.5, 0], [0.42, 0.13], [0.2, 0.15]], 0.01), RED, { p: [0, 0.24, -0.27], r: [0, PI / 2, 0], fx: c(1) }); g.add(box(0.05, 0.03, 0.02), "#ff3a2a", { p: [0, 0.14, -0.94], glow: 1, ink: false }); return g;
}
function smallCar() {
  const g = new Kit({ ink: true }), W = "#ffffff", D = "#2a2140"; g.add(loft([ring(0.95, 0.04, 0.06, 0.12, 0, 6, 1), ring(0.3, 0.12, 0.05, 0.25, 0, 6, 1), ring(-0.2, 0.12, 0.05, 0.37, 0, 6, 1), ring(-0.9, 0.03, 0.08, 0.17, 0, 6, 1)]), W); for (const s of [-1, 1]) g.add(loft([ring(0.15, 0.1, 0.05, 0.22, s * 0.2, 5, 1), ring(-0.7, 0.03, 0.05, 0.12, s * 0.1, 5, 1)]), W);
  g.add(box(0.72, 0.03, 0.18), W, { p: [0, 0.06, 0.92] }); g.add(box(0.54, 0.05, 0.16), W, { p: [0, 0.4, -0.95] }); for (const s of [-1, 1]) { g.add(box(0.02, 0.26, 0.2), W, { p: [s * 0.27, 0.3, -0.95], ink: false }); for (const [z, w] of [[0.6, 0.11], [-0.66, 0.15]]) g.add(cyl(0.16, 0.16, w, 9), D, { p: [s * 0.31, 0.16, z], r: [0, 0, PI / 2] }); } g.add(ball(0.06, 0), D, { p: [0, 0.29, 0.02], ink: false }); return g;
}
/* balls that melt into one cloud; list: [x, y, z, radius] */
function puffs(list, mid, k, color, o = {}) { const g = new Kit({ fx: true, ink: !!o.ink }); list.forEach(([x, y, z, r, c], i) => g.add(ball(r, o.detail || (r > 0.3 ? 3 : 2)), c || color, { p: [x, y, z], s: o.flat ? [1, 1, o.flat] : 1, bend: [...mid, k], fx: [x, y, z, (i * 0.37) % 1], grad: o.grad ? [o.grad, 1, r * 0.35, -r] : undefined })); return g; }
const PUFF = { fx: true, soft: true, move: "float b = 1. + .035 * sin(uT * 1.1 + aX.w * 6.283); p = aX.xyz + (p - aX.xyz) * b;" };

/* ==========================================================
   4. SHA Weather: a storm above a town with a blue dome, the cloud climbs over the frame and strikes
   ========================================================== */
function sceneWeather(portal) {
  const k = new Look({ light: [-0.45, 0.75, 0.55], sun: "#ffffff", shade: "#7f8ce6", rim: "#ffc27a", rimPower: 0.8, rimFrom: [0.7, 0.1, -0.6], fog: ["#bfe6e0", 2.2, 6.4, 0.60], cut: [0.08, 0.80], ink: 0.013 }), { inside, out } = portal, R = rng(5);
  const S = { uBolt: { value: new T.Vector3(1, 1, 0) } }, HB = NOISE + "\nuniform vec3 uBolt;", up = (z) => -1.72 + -z * 0.115;

  { // wet ground, brighter towards the clear strip on the horizon
    const g = new Kit(), P = [-7, up(0), -0.02, 7, up(0), -0.02, 7, up(-6), -6, -7, up(-6), -6, -7, -3, -0.02, 7, -3, -0.02]; g.add(raw(P, [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0]), "#3446a8");
    inside.add(k.mesh(g, { unlit: true, uniforms: S, head: HB, paint: `float z = -vP.z, y = z * 9. + vP.x * .6, w = step(.52, h1(floor(y)) * .6 + .4 * sin(vP.x * 5. + floor(y) * 2.4 + uT * .8)); c = mix(${G3("#26348f")}, ${G3("#5b6fe0")}, w * .8); c = mix(c, ${G3("#ffd98c")}, smoothstep(1.2, 5.6, z) * (.35 + .55 * w)); c = mix(c, ${G3("#ffe27a")}, step(abs(vP.x + .52 + sin(z * 40. - uT * 4.) * .03), .07) * w * .8); c += uBolt.z * .3; fog = 0.;` })); }

  { const g = new Kit({ ink: true }), roofs = ["#f0563f", "#e2433f", "#ff7a45", "#c9384a", "#8a5bd6"], walls = ["#fff0dc", "#ffe2c4", "#e9dcff", "#cfe0ff"], pick = (a) => a[Math.floor(R() * a.length)];
    const hip = () => { const q = new T.ConeGeometry(Math.SQRT1_2, 1, 4, 1); q.rotateY(PI / 4); return q; }, gable = () => ext([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], 1);
    const house = (x, z, w, h, d, r, kind, roof = pick(roofs)) => { const rh = 0.17 + R() * 0.12; g.push([x, up(z) - 0.05, z], [0, r, 0]); g.add(box(w, h, d), pick(walls), { p: [0, h / 2, 0] }); if (kind === 0) g.add(hip(), roof, { p: [0, h + rh / 2, 0], s: [w * 1.22, rh, d * 1.22], flat: true }); else if (kind === 1) g.add(gable(), roof, { p: [0, h + rh / 2, 0], s: [w * 1.2, rh, d * 1.15], flat: true }); else { g.add(box(w * 1.1, 0.05, d * 1.1), roof, { p: [0, h + 0.02, 0] }); g.add(cyl(0.05, 0.05, 0.1, 8), "#8fa4ff", { p: [w * 0.2, h + 0.1, 0] }); }
      if (kind < 2) g.add(box(0.05, 0.16, 0.05), "#c9384a", { p: [w * 0.25, h + rh * 0.75, -d * 0.1] }); const n = w > 0.5 ? 3 : 2, m = h > 0.5 ? 2 : 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const on = R() < 0.72; g.add(box(0.095, 0.13, 0.012), on ? "#ffdc4a" : "#5b6bc9", { p: [((i + 0.5) / n - 0.5) * w * 0.92, h - 0.15 - j * 0.24, d / 2 + 0.002], glow: on ? 1 : 0, ink: false }); } g.pop(); };
    for (const [z, h0, list] of [[-0.95, 0.42, [-1.42, 1.32, 1.95, -2.1]], [-1.75, 0.5, [-1.75, -1.12, 0.72, 1.42, 2.1, -2.5, 2.8]], [-2.6, 0.55, [-2.2, -1.5, 0.22, 0.98, 1.68, 2.4, -2.9]], [-3.5, 0.6, [-2.7, -2.0, 0.0, 0.62, 1.95, 2.7, 3.4, -3.4]], [-4.5, 0.62, [-3.0, -2.2, -1.5, -0.2, 1.55, 2.3, 3.1]]]) for (const x of list) house(x + (R() - 0.5) * 0.12, z + (R() - 0.5) * 0.2, 0.46 + R() * 0.2, h0 * (0.8 + R() * 0.45), 0.5, (R() - 0.5) * 0.3 - x * 0.05, Math.floor(R() * 2.4));
    // the building with the blue ribbed dome
    g.push([-0.75, up(-3.3) - 0.05, -3.35]); g.add(box(0.95, 0.72, 0.7), "#ffe2c4", { p: [0, 0.36, 0] }); g.add(box(0.5, 0.95, 0.14), "#fff0dc", { p: [0, 0.47, 0.36] }); g.add(ext([[-0.16, 0], [0.16, 0], [0.16, 0.42], [0.09, 0.56], [0, 0.63], [-0.09, 0.56], [-0.16, 0.42]], 0.02), "#2b3fb0", { p: [0, 0.06, 0.435], ink: false }); g.add(box(0.5, 0.06, 0.02), "#16b8c4", { p: [0, 0.86, 0.435], ink: false }); g.add(cyl(0.3, 0.3, 0.2, 18), "#18a7c0", { p: [0, 0.8, -0.05] }); g.add(box(0.95, 0.05, 0.01), "#16b8c4", { p: [0, 0.66, 0.352], ink: false });
    { const d = lathe([[0.31, 0], [0.365, 0.12], [0.35, 0.27], [0.27, 0.42], [0.14, 0.53], [0.03, 0.6], [0.012, 0.72], [0.001, 0.74]], 32), p = d.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.round(Math.atan2(p.getX(i), p.getZ(i)) / TAU * 32), q = a % 2 ? 0.94 : 1.03; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } d.computeVertexNormals(); g.add(d, "#19c3cf", { p: [0, 0.88, -0.05], gloss: 0.4 }); }
    for (const x of [-0.62, 0.62]) { g.add(cyl(0.075, 0.055, 1.25, 12), "#ffe2c4", { p: [x, 0.62, 0.1] }); g.add(cyl(0.085, 0.085, 0.08, 12), "#16b8c4", { p: [x, 1.22, 0.1] }); g.add(ball(0.075, 1), "#19c3cf", { p: [x, 1.3, 0.1], s: [1, 1.2, 1] }); } g.pop();
    // the television tower, the usual target of the lightning
    g.push([0.86, up(-5.1) - 0.1, -5.1]); g.add(lathe([[0.075, 0], [0.05, 1.2], [0.035, 2.05], [0.012, 2.1], [0.008, 2.85], [0.001, 2.86]], 8), "#b9b4ff"); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; g.add(bar([Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [Math.cos(a) * 0.05, 1.25, Math.sin(a) * 0.05], 0.022, 5), "#b9b4ff"); } for (const [y, r] of [[1.25, 0.15], [1.36, 0.17], [1.75, 0.09]]) g.add(cyl(r, r * 0.8, 0.07, 12), "#ff6a5a", { p: [0, y, 0] }); g.pop();
    // the roof next to the viewer
    g.push([-1.02, -1.62, -0.55], [0, 0.32, 0]); g.add(gable(), "#e2433f", { s: [1.0, 0.5, 0.85], p: [0, 0.06, 0], flat: true }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(box(0.5, 0.02, 0.87), "#c9303c", { p: [s * (0.09 + i * 0.105), 0.225 - i * 0.105, 0], r: [0, 0, s * -0.785], s: [0.18, 1, 1], ink: false }); g.add(box(0.8, 0.6, 0.72), "#ffe2c4", { p: [0, -0.4, 0] }); g.pop();
    // a child in a yellow raincoat
    g.push([0.30, up(-0.75) - 0.02, -0.75], [0, 0.25, 0]); g.add(lathe([[0.075, 0.05], [0.082, 0.09], [0.05, 0.24], [0.001, 0.26]], 12), "#ffd21f"); g.add(ball(0.052, 1), "#ffd9b8", { p: [0, 0.28, 0.01] }); g.add(ball(0.062, 1), "#ffd21f", { p: [0, 0.29, -0.014] }); for (const s of [-1, 1]) g.add(box(0.036, 0.06, 0.05), "#f0353f", { p: [s * 0.032, 0.03, 0.005] }); g.add(bar([0.06, 0.16, 0.03], [0.09, 0.22, 0.07], 0.014, 5), "#ffd21f"); g.pop();
    inside.add(k.mesh(g)); }

  { // everything the wind bends: x, y of the root, how far, phase
    const g = new Kit({ fx: true, ink: true }); for (const [x, z, h] of [[-1.0, -2.2, 0.95], [-1.2, -2.35, 1.1], [1.2, -2.25, 0.85], [0.42, -3.05, 0.9], [-2.0, -3.0, 1.1], [1.95, -3.05, 1.0], [1.72, -3.2, 1.15], [0.35, -4.1, 0.9], [-1.75, -4.0, 1.0]]) { const y = up(z) - 0.05, f = [x, y, 0.13, R()]; g.add(cyl(0.02, 0.015, 0.3, 5, true), "#5a3d6b", { p: [x, y + 0.12, z], fx: f }); g.add(ball(1, 2), "#19a08c", { p: [x, y + 0.16 + h * 0.42, z], s: [0.115, h * 0.42, 0.115], fx: f, grad: ["#0e6f86", 1, 0.3, -0.8] }); }
    const f = [0.36, -1.45, 0.16, 0.2]; g.add(bar([0.41, -1.46, -0.68], [0.44, -1.13, -0.70], 0.008, 5), "#0b1750", { fx: f, ink: false }); { const u = new T.SphereGeometry(0.23, 8, 3, 0, TAU, 0, PI * 0.42); g.add(u, "#ff3347", { p: [0.445, -1.29, -0.70], s: [1, 0.85, 1], r: [0.06, 0.2, -0.12], fx: f, flat: true }); }
    inside.add(k.mesh(g, { fx: true, side: T.DoubleSide, move: "{ float a = aX.z * (sin(uT * 2.6 + aX.w * 6.283) * .55 - .8) * clamp((p.y - aX.y) * 2.2, 0., 1.6), cs = cos(a), sn = sin(a); vec2 d = p.xy - aX.xy; p.xy = aX.xy + vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs); }" })); }

  // the weathercock on the near roof
  const vane = new T.Group(); { const g = new Kit({ ink: true }); g.add(bar([0, -0.4, 0], [0, 0.02, 0], 0.012, 5), "#2a2f7a"); g.add(ext([[-0.24, 0.02], [-0.27, 0.16], [-0.2, 0.26], [-0.13, 0.2], [-0.07, 0.11], [0.02, 0.13], [0.06, 0.22], [0.05, 0.3], [0.09, 0.27], [0.12, 0.31], [0.14, 0.26], [0.19, 0.24], [0.135, 0.205], [0.14, 0.09], [0.08, 0], [0.02, -0.03], [-0.1, -0.03]], 0.03), "#ffc62b", { gloss: 0.4 }); g.add(box(0.62, 0.02, 0.02), "#ffc62b", { p: [0, -0.08, 0] }); g.add(ext([[0, -0.05], [0.12, 0], [0, 0.05]], 0.02), "#ffc62b", { p: [0.3, -0.08, 0] }); g.add(ball(0.03, 1), "#ff5a4a", { p: [0, -0.13, 0] }); vane.add(k.mesh(g)); vane.position.set(-0.93, -0.93, -0.55); vane.scale.setScalar(0.8); inside.add(vane); }

  { // the wall of clouds over the town
    const list = []; for (let i = 0; i < 11; i++) { const x = -4.6 + i * 0.92; list.push([x + R() * 0.3, 1.32 + R() * 0.25 + Math.abs(x) * 0.05, -5.0 - R() * 0.4, 0.5 + R() * 0.22, i % 2 ? "#a9b4ff" : "#7f8fee"]); } for (let i = 0; i < 7; i++) list.push([-3.9 + i * 1.3 + R() * 0.3, 2.15 + R() * 0.3, -4.9, 0.8 + R() * 0.2, "#c2caff"]); for (let i = 0; i < 4; i++) list.push([-3.2 + i * 2.1, 3.5, -4.4, 1.2, "#e6e9ff"]);
    inside.add(k.mesh(puffs(list, [0, 0.4, -6.4], 0.3, "#a9b4ff", { grad: "#33409f", detail: 2 }), { ...PUFF, uniforms: { ...S, uFogR: { value: new T.Vector3(0, 9, 0) } }, head: HB, paint: "c += uBolt.z * .28;" })); }

  { // far lightning that only draws a line
    const g = new Kit({ fx: true }); let x = 0.86, y = 1.62; const L = [[x, y]]; for (let i = 0; i < 7; i++) { x += (i % 2 ? -1 : 1) * (0.08 + R() * 0.12); y -= -0.17; L.unshift([x, y]); } g.add(wire(L, 0.016), "#fff6b0", { glow: 1, p: [0, 0, -4.7], fx: (a, b) => [(2.9 - b) / 1.3, 0, 0, 0] }); const m = k.mesh(g, { fx: true, cut: "{ float a = mod(uT + .1, 3.2); if (vX.x > a * 9. || a > .55) discard; }" }); inside.add(m); }

  const rain = (n, box3, o) => { const g = new Kit({ fx: true }); for (let i = 0; i < n; i++) { const q = new T.PlaneGeometry(0.014 + R() * 0.012, 0.24 + R() * 0.3); g.add(q, i % 5 ? "#dfe8ff" : "#ffffff", { fx: [mix(box3[0], box3[1], R()), R(), mix(box3[2], box3[3], R()), 0.8 + R() * 0.5], glow: 0.9 }); } return k.mesh(g, { fx: true, side: T.DoubleSide, alpha: true, unlit: true, ...o }); };
  const drop = (y0, y1) => `float a = fract(aX.y + uT * 1.7 * aX.w), y = mix(${y0}, ${y1}, a); p.x -= p.y * .30; p += vec3(aX.x - (y - ${y0}) * .30 * -1., y, aX.z);`;
  inside.add(rain(170, [-2.6, 3.4, -5.2, -0.3], { move: drop("2.2", "-1.7"), paint: "al = .62;" }));
  out.add(rain(74, [-1.5, 3.4, 0.25, 1.5], { out: true, move: drop("1.5", "-2.7"), paint: "al = .8 * smoothstep(.35, .8, uOpen) * step(-1.72, vP.y + step(1.42, abs(vP.x)) * 2.);" }));

  /* the cloud that comes out */
  const cloud = new T.Group(), list = [[-1.02, -0.08, 0, 0.32], [-0.56, 0.12, 0.08, 0.45], [0.02, 0.22, 0.12, 0.56], [0.55, 0.12, 0.12, 0.48], [1.0, -0.05, 0, 0.36], [-0.28, 0.52, -0.06, 0.42], [0.34, 0.52, -0.04, 0.42], [-0.05, -0.08, 0.34, 0.40], [-0.62, -0.14, 0.24, 0.30], [0.62, -0.14, 0.28, 0.33], [1.32, -0.14, -0.05, 0.2], [-1.32, -0.14, -0.05, 0.18]];
  cloud.add(k.mesh(puffs(list, [0, 0, -0.1], 0.42, "#ffffff", { grad: "#6a7cf2", ink: true }), { ...PUFF, out: true, uniforms: S, head: HB, paint: "c += uBolt.z * .2;" }));
  { const g = new Kit(), curl = (x, y, z, r, s) => { const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU * 1.15 + 0.4, q = r * (1 - i / 16 * 0.78); p.push([x + Math.cos(a) * q * s, y + Math.sin(a) * q, z + 0.03 - i * 0.0012]); } g.add(tube(p, 0.0125, 30, 5), "#4a58d8", { glow: 0.02 }); }; curl(-0.06, -0.06, 0.735, 0.17, 1); curl(0.62, -0.12, 0.60, 0.135, -1); curl(-0.62, -0.12, 0.53, 0.12, 1); curl(0.40, 0.40, 0.50, 0.12, -1); cloud.add(k.mesh(g, { out: true })); }
  out.add(cloud);
  const bolt = new T.Group(); { const g = new Kit({ fx: true, ink: true }), B = [[0.02, 0.1], [-0.26, -0.74], [0.0, -0.66], [-0.24, -1.4], [0.02, -1.31], [-0.2, -2.35], [0.36, -1.06], [0.1, -1.13], [0.36, -0.46], [0.12, -0.53], [0.34, 0.1]], mid = (y) => 0.12 - 0.08 * Math.sin(y * 4); const q = ext(B, 0.09); g.add(q, (x, y, z, nx, ny, nz) => (nz > 0.5 ? "#ffee3a" : "#ff9a1f"), { glow: 0.92, fx: (x, y) => [(0.1 - y) / 2.45, mid(y), 0, 0] });
    bolt.add(k.mesh(g, { out: true, fx: true, vhead: "uniform vec3 uBolt;", uniforms: S, head: HB, move: "p.x = mix(aX.y, p.x, uBolt.y); p.z *= uBolt.y;", cut: "if (vX.x > uBolt.x) discard;", paint: "c = mix(c, vec3(1., 1., .86), uBolt.z * .8);" })); } out.add(bolt);

  portal.update = (t, o) => {
    const e = step01(0, 1, o), q = (t + 1.75) % 3.2, on = clamp(q / 0.1), keep = 1 - step01(1.85, 2.2, q); // two short flashes in 3.2 s
    S.uBolt.value.set(q < 2.3 ? on : 0, keep * (0.93 + 0.07 * Math.sin(t * 23)), Math.max(q < 0.42 ? 1 - Math.abs(q - 0.14) / 0.1 : 0, q > 0.42 && q < 0.72 ? 0.6 - Math.abs(q - 0.56) / 0.2 : 0, 0) * 0.8); bolt.visible = q < 2.25;
    const puffUp = back(clamp(o)), s = mix(0.78, 1.18, puffUp) + over(o) * 0.7, bx = Math.sin(t * 0.6) * 0.05, by = Math.sin(t * 0.9) * 0.03;
    cloud.position.set(bx + mix(0.02, 0.06, e), by + mix(0.72, 1.62, e), mix(-1.35, 0.72, e)); cloud.scale.set(s * (1 + 0.012 * Math.sin(t * 1.7)), s, s); cloud.rotation.z = Math.sin(t * 0.5) * 0.02;
    bolt.position.set(cloud.position.x + mix(0.34, 1.60, e), cloud.position.y - mix(0.18, 0.30, e), cloud.position.z + 0.06); bolt.scale.set(mix(0.78, 1.30, e), mix(0.80, 1.72, e), mix(0.78, 1.3, e));
    vane.rotation.y = Math.sin(t * 1.9) * 0.55 + Math.sin(t * 3.7) * 0.2 + 0.25;
  };
  inside.add(k.sky(`float y = d.y / max(-d.z, .25) + .012 * sin(d.x * 9.); c = mix(${G3("#fff3a8")}, ${G3("#ffd76a")}, smoothstep(-.13, -.02, y)); c = mix(c, ${G3("#7fd8d0")}, smoothstep(-.02, .075, y)); c = mix(c, ${G3("#3a8fe0")}, smoothstep(.07, .19, y)); c = mix(c, ${G3("#26359c")}, smoothstep(.18, .42, y)); c += uBolt.z * vec3(.22, .24, .3);`, { head: HB, uniforms: S }));
  return k;
}

/* ==========================================================
   5. CiniPhille: a full hall looks at us, the projector throws its beam and the film out of the card
   ========================================================== */
function sceneCinema(portal) {
  const k = new Look({ light: [-0.40, 0.62, 0.72], sun: "#fff2dc", shade: "#a05a9c", rim: "#ffd27a", rimPower: 0.7, rimFrom: [0.0, 0.7, -0.7], fog: ["#5c0f3c", 2.5, 6.2, 0.45], cut: [0.12, 0.84], ink: 0.012, inkColor: "#2a0836" }), { inside, out } = portal, R = rng(21);
  const row = (i) => [-1.0 - 0.64 * i, -2.02 + 0.285 * i], LENS = [0, 0.02, -1.52];

  { // walls, vault, carpet: x, y of the pattern and its kind
    const g = new Kit({ fx: true }), quad = (a, b, c, d, u, kind) => g.add(raw([...a, ...b, ...c, ...d], [0, 1, 2, 0, 2, 3]), "#ffffff", { fx: (x, y, z, i) => [...u[i], kind, 0] }), X = 3.2, Y = 0.7, F = -3, B = -6;
    quad([-X, F, 0], [-X, F, B], [-X, Y, B], [-X, Y, 0], [[0, F], [6, F], [6, Y], [0, Y]], 1); quad([X, F, B], [X, F, 0], [X, Y, 0], [X, Y, B], [[6, F], [0, F], [0, Y], [6, Y]], 1); quad([-X, F, B], [X, F, B], [X, 4, B], [-X, 4, B], [[-X, F], [X, F], [X, 4], [-X, 4]], 4);
    const n = 20; for (let i = 0; i < n; i++) { const a = PI - i / n * PI, b = PI - (i + 1) / n * PI, p = (q, z) => [Math.cos(q) * X, Y + Math.sin(q) * X * 0.86, z]; quad(p(a, 0), p(a, B), p(b, B), p(b, 0), [[i * 0.5, 0], [i * 0.5, 6], [i * 0.5 + 0.5, 6], [i * 0.5 + 0.5, 0]], 2); }
    for (let i = -1; i < 8; i++) { const [z, y] = row(i), z1 = z + 0.36, z0 = z - 0.28, r = row(i + 1)[1]; quad([-X, y, z1], [X, y, z1], [X, y, z0], [-X, y, z0], [[-X, z1], [X, z1], [X, z0], [-X, z0]], 3); quad([-X, y, z0], [X, y, z0], [X, r, z0], [-X, r, z0], [[-X, 0], [X, 0], [X, 1], [-X, 1]], 5); }
    inside.add(k.mesh(g, { fx: true, unlit: true, head: NOISE, paint: `vec2 u = vX.xy; float q = vX.z; vec3 wine = ${G3("#8f1540")}, deep = ${G3("#5a0d38")}, red = ${G3("#c4204a")}, gold = ${G3("#ffb93e")};
      if (q < 1.5) { float s = abs(fract(u.x * .95) - .5); c = mix(deep, wine, step(.13, s)); c = mix(c, gold, step(abs(s - .13), .012) + step(abs(u.y - .52), .03)); float r = length(vec2((fract(u.x * .475 + .25) - .5) / .475, (u.y + .25) * .8)); c = mix(c, c * 1.55 + vec3(.16, .07, .0), step(r, .62) * .55 + step(r, .36) * .45); c = mix(c, ${G3("#ffe9a8")}, step(r, .13)); }
      else if (q < 2.5) { vec2 f = abs(fract(vec2(u.x, u.y * 1.1)) - .5); float e = max(f.x, f.y); c = mix(${G3("#7a1240")}, ${G3("#43093a")}, step(e, .40)); c = mix(c, gold, step(abs(e - .40), .018)); float b = length(f); c = mix(c, ${G3("#ffe7a0")}, step(b, .10)); c = mix(c, c + .12, step(b, .2)); }
      else if (q < 3.5) { c = mix(${G3("#6d0f3d")}, ${G3("#c21f48")}, step(abs(u.x), .30)); vec2 f = abs(fract(u * vec2(6.6, 6.)) - .5); c = mix(c, gold, step(f.x + f.y, .16) * step(abs(u.x), .30)); }
      else if (q < 4.5) { vec2 w = u - vec2(0., 1.35); float a = atan(w.x, w.y) / 6.28318, r = length(w), ray = step(.5, fract(a * 26.)); c = mix(deep, red, ray); c = mix(c, gold, step(.44, abs(fract(a * 26.) - .5)) * step(.62, r)); c = mix(c, ${G3("#e8a02c")}, step(r, .66)); c = mix(c, deep, step(r, .58)); }
      else { c = mix(${G3("#4a0a34")}, ${G3("#8f1540")}, step(abs(u.x), .30)); c = mix(c, ${G3("#ffd45a")}, step(.86, u.y) * step(abs(u.x), .33)); }` })); }

  { // armchairs with people, the first rows drawn with a contour
    const skin = ["#ffd3ad", "#f2b98c", "#e0a077", "#ffe0c4"], hair = ["#2b1a3a", "#5a2a26", "#1b1530", "#c9762c", "#e9c04a", "#d64545", "#3a3f9c"], wear = ["#17a2a8", "#ffbf35", "#3b63e8", "#fff0dc", "#ff7a45", "#7b56d8", "#35b57a"], pick = (a) => a[Math.floor(R() * a.length)];
    const near = new Kit({ fx: true, ink: true }), far = new Kit({ fx: true }), head = (r, n = 10) => new T.SphereGeometry(r, n, Math.round(n * 0.7)); let last = "";
    for (let i = 0; i < 7; i++) { const [z, y] = row(i), g = i < 2 ? near : far, half = 1.45 + i * 0.16; for (let j = 0; j < 7; j++) for (const s of [-1, 1]) { const x = s * (0.66 + j * 0.47); if (Math.abs(x) > half) continue; g.push([x, y, z], [0, -x * 0.05, 0]);
      g.add(ext(rrect(0.42, 0.56, 0.1), 0.12, 0, i < 2 ? 3 : 1), "#d3204b", { p: [0, 0.34, -0.06], grad: ["#8c1246", 1, 0.0, -0.28] }); if (i < 2) for (const q of [-1, 1]) g.add(box(0.06, 0.07, 0.3), "#ffb93e", { p: [q * 0.225, 0.3, 0.1] });
      if (R() < (i < 2 ? 0.94 : 0.8)) { const f = [0, y, 0, R()], c = pick(wear), sk = pick(skin); let h = pick(hair); if (h === last) h = pick(hair); last = h; const tall = 0.54 + R() * 0.06, d = i < 2 ? 12 : 8, o = { fx: f };
        g.add(lathe([[0.15, 0.12], [0.17, 0.28], [0.13, 0.38], [0.05, 0.43]], d), c, { ...o, p: [0, 0, 0.1], s: [1.02, 1, 0.72] }); g.add(head(0.118, d), sk, { ...o, p: [0, tall, 0.11], s: [0.96, 1.06, 0.95] });
        const kind = Math.floor(R() * 5); g.add(new T.SphereGeometry(0.132, d, i < 2 ? 5 : 3, 0, TAU, 0, PI * 0.56), h, { ...o, p: [0, tall + 0.012, 0.09], r: [-0.42, 0, 0] }); if (kind === 0) g.add(head(0.065, 7), h, { ...o, p: [0, tall + 0.155, 0.06] }); if (kind === 1) for (const q of [-1, 1]) g.add(head(0.06, 7), h, { ...o, p: [q * 0.125, tall + 0.06, 0.07] }); if (kind === 2) for (let m = 0; m < 5; m++) g.add(new T.ConeGeometry(0.035, 0.12, 5), h, { ...o, p: [(m - 2) * 0.045, tall + 0.14 - Math.abs(m - 2) * 0.018, 0.09], r: [0.3, 0, -(m - 2) * 0.32] }); if (kind === 3) { g.add(cyl(0.125, 0.105, 0.075, 4), "#1b1530", { ...o, p: [0, tall + 0.115, 0.08], r: [-0.12, PI / 4, 0], flat: true }); }
        if (i < 5) { g.add(box(0.2, 0.062, 0.02), "#ffffff", { ...o, p: [0, tall + 0.012, 0.222], ink: false }); g.add(box(0.082, 0.046, 0.012), "#ff3a4e", { ...o, p: [-0.047, tall + 0.012, 0.232], glow: 0.9, ink: false }); g.add(box(0.082, 0.046, 0.012), "#25c8ea", { ...o, p: [0.047, tall + 0.012, 0.232], glow: 0.9, ink: false }); if (R() < 0.6) g.add(disc(0.026, 10), "#8c1238", { ...o, p: [0, tall - 0.058, 0.221], s: [1.2, 1, 1], ink: false }); else g.add(box(0.05, 0.009, 0.01), "#7a2a3a", { ...o, p: [0, tall - 0.055, 0.218], ink: false }); }
        if (i < 2 && R() < 0.45) { g.add(cyl(0.055, 0.075, 0.15, 10), (a, b, q) => (Math.round(Math.atan2(a, q) / TAU * 10) % 2 ? "#ffffff" : "#f0353f"), { ...o, p: [0.02, 0.2, 0.27] }); for (let m = 0; m < 6; m++) g.add(ball(0.03, 0), "#ffe9a0", { ...o, p: [0.02 + Math.cos(m) * 0.04, 0.285 + (m % 2) * 0.02, 0.27 + Math.sin(m) * 0.04], ink: false }); } }
      g.pop(); } }
    const o = { fx: true, move: "p.y += max(0., sin(uT * 2.2 + aX.w * 40.)) * .022 * step(.001, aX.w); p.x += sin(uT * .9 + aX.w * 25.) * .012 * step(.001, aX.w);" }; inside.add(k.mesh(near, o), k.mesh(far, o)); }

  { // the projector itself: a wide body, two ears, brass and teal
    const g = new Kit({ ink: true }), TEAL = "#17a5ab", BR = "#ffbf3c", DK = "#16305f"; g.push([0, 0, -2.05]); g.add(ext(rrect(0.78, 0.62, 0.12), 0.7, 0.035), TEAL, { p: [0, 0.02, 0.05], gloss: 0.35 }); g.add(ext(rrect(0.6, 0.44, 0.08), 0.04), "#0f6f86", { p: [0, 0.02, 0.41] }); g.add(box(0.8, 0.05, 0.72), BR, { p: [0, -0.2, 0.05] });
    g.add(lathe([[0.17, 0], [0.17, 0.1], [0.14, 0.12], [0.14, 0.2], [0.19, 0.22], [0.215, 0.34], [0.18, 0.34], [0.16, 0.27], [0.001, 0.27]], 22), BR, { p: [0, 0.02, 0.4], r: [PI / 2, 0, 0], gloss: 0.6 }); for (const [x, y, c] of [[-0.24, 0.16, "#ff4a4a"], [-0.24, 0.02, "#ffe27a"], [0.25, 0.14, "#fff0dc"]]) g.add(cyl(0.035, 0.035, 0.03, 12), c, { p: [x, y, 0.44], r: [PI / 2, 0, 0] });
    for (const s of [-1, 1]) { g.add(bar([s * 0.2, 0.28, 0.0], [s * 0.45, 0.78, 0.0], 0.05, 6), BR); g.add(cyl(0.055, 0.055, 0.2, 12), BR, { p: [s * 0.45, 0.78, 0.09], r: [PI / 2, 0, 0], gloss: 0.6 }); g.add(bar([s * 0.18, -0.25, 0.1], [s * 0.44, -1.75, 0.34], 0.036, 6), DK); } g.add(bar([0, -0.25, -0.05], [0, -1.6, -0.4], 0.036, 6), DK); g.add(cyl(0.16, 0.12, 0.12, 12), DK, { p: [0, -0.33, 0.05] }); g.pop(); inside.add(k.mesh(g));
    const f = new Kit(), st = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 4 === 0 ? 0.46 : i % 2 ? 0.19 : 0.30; st.push([Math.cos(a) * q, Math.sin(a) * q]); } f.add(ext(st, 0.004), "#ffd75a", { p: [0, 0.02, -1.36], glow: 1 }); f.add(disc(0.155, 24), "#fffbe0", { p: [0, 0.02, -1.35], glow: 1 }); inside.add(k.mesh(f)); }
  const reelG = new Kit({ ink: true }); { const s = shape(Array.from({ length: 34 }, (_, i) => [Math.cos(i / 34 * TAU) * 0.4, Math.sin(i / 34 * TAU) * 0.4])); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, h = new T.Path(); h.absarc(Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.098, 0, TAU, true); s.holes.push(h); } for (const z of [-0.055, 0.055]) reelG.add(ext(s, 0.022, 0, 10), z > 0 ? "#fff0d0" : "#d9a24a", { p: [0, 0, z], gloss: 0.3 }); reelG.add(cyl(0.34, 0.34, 0.08, 24), "#3a1748", { r: [PI / 2, 0, 0], ink: false }); reelG.add(cyl(0.07, 0.07, 0.16, 12), "#ff4a4a", { r: [PI / 2, 0, 0] }); }
  const reel = k.mesh(reelG, { count: 2 }), RM = new T.Matrix4(); inside.add(reel);

  /* the beam in three hard steps, it leaves the card together with the film */
  { const g = new Kit({ fx: true }); for (const [r, a] of [[1, 0.22], [0.68, 0.24], [0.38, 0.30]]) { const n = 40, P = [], I = [], U = []; for (let i = 0; i <= n; i++) { const q = i / n * TAU; for (const e of [0, 1]) { P.push(Math.cos(q), Math.sin(q), 0); U.push([e, r, a, i / n]); } if (i) { const b = i * 2 - 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } } g.add(raw(P, I), "#fff3b8", { fx: (x, y, z, i) => U[i] }); }
    out.add(k.mesh(g, { out: true, fx: true, alpha: true, unlit: true, side: T.DoubleSide, order: 2.4, head: NOISE, move: `float len = mix(1.45, 3.7, uOpen), rr = mix(.13, .13 + len * .40, aX.x) * aX.y; p = vec3(aX.x * len * .06, ${LENS[1]} - aX.x * len * .02, ${LENS[2]}) + vec3(p.xy * rr, aX.x * len);`, paint: "float a = vX.w * 18. + uT * .22 * (vX.y > .8 ? 1. : -1.); al = vX.z * (vP.z < 0. ? .62 : 1.) * (.55 + .9 * step(.55, fract(a))) * (1. - .60 * vX.x) * (.93 + .07 * sin(uT * 31.));" })); }

  /* the film: runs off the left reel and flies through the picture */
  const way = curve([[-0.62, 1.12, -1.9], [-1.05, 1.05, -1.2], [-1.12, 0.62, -0.35], [-0.72, 0.30, 0.55], [0.15, 0.42, 1.15], [1.15, 0.72, 1.25], [1.95, 0.35, 0.95], [1.85, -0.55, 0.8], [0.95, -1.0, 1.15], [0.0, -1.02, 1.35], [-0.95, -1.22, 1.15], [-1.75, -0.92, 0.7]]);
  { const n = 150, P = [], I = [], U = [], len = way.getLength(), w = 0.185; for (let i = 0; i <= n; i++) { const u = i / n, p = way.getPointAt(u), q = way.getTangentAt(u), tw = Math.sin(u * 7.5) * 0.55 + 0.25, nn = new T.Vector3(0, 0, 1).applyAxisAngle(q, tw), s = new T.Vector3().crossVectors(nn, q).normalize(); for (const e of [-1, 1]) { P.push(p.x + s.x * w * e, p.y + s.y * w * e, p.z + s.z * w * e); U.push([u * len, e, u, 0]); } if (i) { const b = i * 2 - 2; I.push(b, b + 2, b + 3, b, b + 3, b + 1); } }
    const g = new Kit({ fx: true }); g.add(raw(P, I), "#ffffff", { fx: (x, y, z, i) => U[i] });
    out.add(k.mesh(g, { out: true, fx: true, unlit: true, side: T.DoubleSide, head: NOISE, move: "p.y += sin(aX.x * 3.2 - uT * 2.4) * .035 * smoothstep(.1, .3, aX.z);", cut: "float sl = vX.x - uT * .45; if (vX.z > mix(.17, 1.01, uOpen)) discard; { vec2 h = vec2((fract(sl / .105) - .5) * .105, abs(vX.y) * .185 - .150); if (abs(h.x) < .026 && abs(h.y) < .017) discard; }",
      paint: `float v = vX.y * .185, id = floor(sl / .37), x = (fract(sl / .37) - .5) * .37, kind = mod(id, 5.); c = ${G3("#2b1140")}; if (abs(vX.y) > .95) c = ${G3("#ffbf3c")}; vec2 q = vec2(x, v);
        if (abs(x) < .155 && abs(v) < .112) { if (kind < .5) { c = mix(${G3("#ff9a4a")}, ${G3("#ffe08a")}, step(v, .0)); c = mix(c, ${G3("#fff6d8")}, step(length(q - vec2(.03, .0)), .055)); c = mix(c, ${G3("#c4204a")}, step(v, -.035 + .02 * sin(x * 40.))); }
          else if (kind < 1.5) { c = ${G3("#3b63e8")}; c = mix(c, ${G3("#fff6d8")}, step(length(q - vec2(.06, .045)), .034)); c = mix(c, ${G3("#17205a")}, step(v, -.03 + .06 * h1(floor(x * 30.)))); }
          else if (kind < 2.5) { c = ${G3("#ff4a68")}; vec2 p2 = vec2(abs(x), v + .01); c = mix(c, ${G3("#fff0dc")}, step(length(p2 - vec2(.03, .025)), .038) + step(p2.x + abs(p2.y + .008) * .9, .064) * step(p2.y, .02)); }
          else if (kind < 3.5) { c = ${G3("#18b0b0")}; float a = atan(x, v); c = mix(c, ${G3("#ffe14a")}, step(length(q), .052 + .026 * cos(a * 5.))); }
          else { c = ${G3("#ffc93c")}; c = mix(c, ${G3("#2b1140")}, step(length(q * vec2(1., 1.7)), .082)); c = mix(c, ${G3("#fff6d8")}, step(length(q), .036)); c = mix(c, ${G3("#e0304a")}, step(length(q), .018)); } }
        if (!gl_FrontFacing) c *= vec3(.62, .55, .78);` })); }

  { // popcorn
    const g = new Kit({ fx: true, ink: true }); for (let i = 0; i < 22; i++) { const a = R() * TAU, r = 0.75 + R() * 0.75, f = [Math.cos(a) * r * 1.05 + 0.15, Math.sin(a) * r * 0.85 - 0.1, 0.35 + R() * 1.3, R()]; for (const [x, y, z, s] of [[0, 0, 0, 0.05], [0.045, 0.02, 0.01, 0.036], [-0.035, 0.035, 0.012, 0.038], [0.0, -0.035, 0.03, 0.034]]) g.add(ball(s, 1), y > 0.03 ? "#ffd86a" : "#fff7de", { p: [x, y, z], fx: f }); }
    out.add(k.mesh(g, { out: true, fx: true, move: "float a = uT * (1. + aX.w) + aX.w * 9.; p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; float e = smoothstep(aX.w * .45, .55 + aX.w * .45, uOpen); p = p * e * (.8 + .5 * aX.w) + mix(vec3(0., -.2, -.9), aX.xyz + vec3(0., sin(uT * 1.3 + aX.w * 20.) * .06, 0.), e);" })); }

  portal.update = (t) => { for (let i = 0; i < 2; i++) reel.setMatrixAt(i, RM.makeRotationZ(-t * (i ? 1.1 : 1.5)).setPosition(i ? 0.45 : -0.45, 0.80, -1.94)); reel.instanceMatrix.needsUpdate = true; };
  return k;
}

/* ==========================================================
   6. Cyberpunk 2077: a canyon street of our own night city under an acid yellow sky, the sign swings out
   ========================================================== */
function sceneNight(portal) {
  const k = new Look({ light: [-0.35, 0.55, 0.76], sun: "#eaffff", shade: "#5a6fd0", rim: "#ffe52e", rimPower: 0.9, rimFrom: [0.0, 0.75, -0.6], fog: ["#1c9aa6", 1.4, 6.2, 0.62], cut: [0.10, 0.84], ink: 0.011, inkColor: "#060a2c" }), { inside, out } = portal, R = rng(77);
  const CY = "#25f0e6", PK = "#ff2f86", YE = "#ffe81a", OR = "#ff7a1f", pick = (a) => a[Math.floor(R() * a.length)], G0 = -1.72;

  { // houses: u, v in windows, the seed and the kind of the wall
    const g = new Kit({ fx: true, ink: true }), WU = 0.17, WV = 0.23;
    const block = (x0, x1, y0, y1, z0, z1, c, kind = 1) => { const sd = R() * 9 + 0.01, w = x1 - x0, h = y1 - y0, d = z1 - z0, b = box(w, h, d); g.add(b, c, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], fx: (x, y, z, i) => { const f = Math.floor(i / 4); return f < 2 ? [(z + d / 2) / WU, (y + h / 2) / WV, sd, kind] : f > 3 ? [(x + w / 2) / WU, (y + h / 2) / WV, sd + 3.3, kind] : [0, 0, 0, 0]; } }); };
    const DARK = ["#123a5e", "#1b2a6e", "#0f4d63", "#33246e", "#17315f"];
    for (const s of [-1, 1]) { const B = (a, b, y0, y1, z0, z1, c, kind) => block(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, z0, z1, c, kind);
      const rows = s < 0 ? [[0.98, 2.35, -1.35, -0.12, DARK[0]], [0.74, 1.75, -2.35, -1.5, DARK[1]], [0.95, 3.1, -3.4, -2.5, DARK[2]], [0.60, 2.0, -4.35, -3.5, DARK[3]], [0.86, 3.9, -5.3, -4.4, DARK[4]]] : [[1.0, 1.75, -1.15, -0.12, DARK[3]], [0.80, 2.9, -2.1, -1.25, DARK[4]], [0.62, 1.55, -3.0, -2.2, DARK[0]], [0.92, 3.5, -4.0, -3.1, DARK[1]], [0.66, 2.4, -5.0, -4.1, DARK[2]]];
      for (const [x, h, z0, z1, c] of rows) { B(x, 3.6, G0, h, z0, z1, c); B(x - 0.045, 3.6, h, h + 0.07, z0 - 0.02, z1 + 0.045, "#0b1c4a", 0); B(x - 0.09, x + 0.2, G0 + 0.44, G0 + 0.52, z0 + 0.04, z1 + 0.05, pick([PK, CY, YE, OR]), 3); for (let y = G0 + 1.1 + R() * 0.4; y < h - 0.4; y += 0.7 + R() * 0.8) if (R() < 0.7) { const zz = mix(z0 + 0.2, z1 - 0.12, R()); B(x - 0.11, x, y, y + 0.13, zz - 0.08, zz + 0.1, "#8fa6d8", 0); g.add(cyl(0.05, 0.05, 0.012, 10), "#0b1c4a", { p: [s * (x - 0.055), y + 0.065, zz + 0.106], r: [PI / 2, 0, 0], ink: false }); } if (R() < 0.8) B(x + 0.12, x + 0.16, h, h + 0.5, (z0 + z1) / 2, (z0 + z1) / 2 + 0.04, "#0b1c4a", 0); g.add(bar([s * (x - 0.02), G0, z1 - 0.12], [s * (x - 0.02), h, z1 - 0.12], 0.02, 5), "#4a5fa8", { ink: false }); }
      for (let i = 0; i < 3; i++) { const y = -0.75 + i * 0.62, z = s < 0 ? -0.62 : -1.68, x = s < 0 ? 0.98 : 0.80; B(x - 0.17, x, y, y + 0.03, z - 0.26, z + 0.26, "#4a5fa8", 0); for (let j = 0; j < 5; j++) g.add(bar([s * (x - 0.165), y, z - 0.25 + j * 0.125], [s * (x - 0.165), y + 0.15, z - 0.25 + j * 0.125], 0.007, 4), "#8fa6d8", { ink: false }); g.add(bar([s * (x - 0.165), y + 0.15, z - 0.26], [s * (x - 0.165), y + 0.15, z + 0.26], 0.01, 4), "#8fa6d8", { ink: false }); } }
    // the towers at the end of the street, one with a ring
    block(-0.62, -0.12, G0, 3.9, -5.95, -5.6, "#1b2a6e", 2); block(0.18, 0.62, G0, 2.9, -5.95, -5.55, "#33246e", 2); block(-0.02, 0.10, G0, 4.6, -5.98, -5.9, "#123a5e", 0); block(-1.4, -0.7, G0, 2.6, -5.9, -5.5, "#0f4d63", 2); block(0.75, 1.5, G0, 3.4, -5.9, -5.5, "#17315f", 2);
    // the overhead line, lamps and cables
    block(-4, 4, 0.36, 0.44, -3.72, -3.42, "#0b1c4a", 0); block(-4, 4, 0.44, 0.47, -3.45, -3.42, YE, 3); for (const [y, z, d] of [[0.95, -0.7, 0.26], [1.12, -1.2, 0.2], [0.62, -1.9, 0.22], [1.35, -2.7, 0.3]]) g.add(tube([[-1.1, y + 0.1, z], [-0.4, y - d * 0.6, z], [0.3, y - d * 0.7, z], [1.1, y + 0.16, z]], 0.008, 14, 4), "#060a2c", { ink: false }); for (const [x, y, z, c] of [[-0.35, 0.86, -0.7, OR], [0.18, 0.90, -0.7, OR], [0.62, 1.0, -1.2, PK]]) { g.add(ball(0.07, 1), c, { p: [x, y - 0.12, z], s: [1, 1.15, 1], glow: 1, fx: [0, 0, 1, 3] }); }
    inside.add(k.mesh(g, { fx: true, head: NOISE, paint: `if (vX.w > .5 && vX.w < 2.5) { vec2 id = floor(vX.xy), f = fract(vX.xy) - .5; float r = h2(id + vX.z * 13.), r2 = h2(id * 1.7 + vX.z), m = vX.w > 1.5 ? .34 : .30, w = step(abs(f.x), m) * step(abs(f.y), .34), on = step(vX.w > 1.5 ? .45 : .60, r) * w;
        vec3 q = r2 < .42 ? ${G3("#ffe95c")} : r2 < .72 ? ${G3("#35f2e4")} : r2 < .9 ? ${G3("#ff4f9a")} : ${G3("#fff3c9")}; q *= r2 > .3 && r2 < .5 ? .72 + .28 * step(.4, fract(vX.y * 7.)) : 1.; float man = step(abs(f.x + .1), .09) * step(f.y, .02) + step(length((f - vec2(-.1, .08)) * vec2(1., 1.3)), .09); q = mix(q, ${G3("#17245c")}, clamp(man, 0., 1.) * step(.86, r)); on *= 1. - step(.985, r) * step(.6, fract(uT * .7 + r2 * 7.)); c = mix(c * (1. - .28 * w), q, on); g = on; } else if (vX.w > 2.5) g = 1.;` })); }

  { // the wet street mirrors the sky and the signs
    const g = new Kit(); g.add(raw([-6, G0, -0.02, 6, G0, -0.02, 6, G0 + 0.1, -6, -6, G0 + 0.1, -6, -6, -3, -0.02, 6, -3, -0.02], [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0]), "#0c1a50");
    inside.add(k.mesh(g, { unlit: true, head: NOISE, paint: `float z = -vP.z, wob = sin(z * 26. - uT * 3.) * .02, x = vP.x + wob, a = h1(floor(x * 11.)), b = step(.35, fract(z * 1.4 + a * 5.)); c = mix(${G3("#0c1a50")}, ${G3("#1a2f86")}, step(.5, h1(floor(x * 5. + 3.))) ); vec3 q = x < -.45 ? ${G3("#25f0e6")} : x > .45 ? ${G3("#ff2f86")} : ${G3("#ffe81a")}; c = mix(c, q, step(.52, a) * b * .85); c = mix(c, ${G3("#ffe81a")}, smoothstep(2.6, 5.4, z)); if (abs(x) < .022 && fract(z * 1.6 + uT * .0) < .5) c = vec3(1.); if (vP.z > -.03) c = ${G3("#081138")}; fog = 0.;` })); }

  { // words across the street and people under glowing umbrellas; x: phase, w: what it is
    const g = new Kit({ fx: true, ink: true }); let n = 0;
    const board = (x, y, z, word, c, tall, bg = "#0a123c") => { n++; const h = word.length * tall * 1.32 + 0.1, w = tall * 1.25, f = [n * 0.31, 0, 0, 1]; g.add(ext([[-w / 2 + 0.03, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - 0.04], [w / 2 - 0.04, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2 + 0.03]], 0.06), bg, { p: [x, y, z] }); g.add(box(0.2, 0.025, 0.03), "#4a5fa8", { p: [x + Math.sign(x) * w * 0.7, y + h * 0.3, z] }); g.add(box(0.2, 0.025, 0.03), "#4a5fa8", { p: [x + Math.sign(x) * w * 0.7, y - h * 0.3, z] }); for (const l of letters(word, tall, { down: true, gap: 0.32, wide: 0.95 })) g.add(wire(l, tall * 0.085), c, { p: [x, y, z + 0.055], glow: 1, fx: f, ink: false }); for (const s of [-1, 1]) g.add(box(0.014, h * 0.92, 0.014), c, { p: [x + s * w * 0.43, y, z + 0.035], glow: 1, fx: f, ink: false }); };
    board(-0.72, 0.30, -0.95, "SOMSA", PK, 0.15); board(-0.52, 0.62, -1.62, "CHOYXONA", CY, 0.115); board(-0.62, -0.42, -2.6, "NON", YE, 0.17); board(0.76, 0.10, -1.35, "KINO", CY, 0.16); board(0.44, 0.78, -2.35, "OSHXONA", OR, 0.115); board(0.66, -0.55, -3.2, "24", PK, 0.2); board(-0.42, 0.35, -4.45, "TUN", OR, 0.22); board(0.46, -0.1, -5.05, "OSH", CY, 0.2);
    for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * 1.1, c = pick([CY, PK, YE, OR]), f = [R(), 0.12 + R() * 0.12, R() < 0.5 ? -1 : 1, 2]; g.add(lathe([[0.05, 0], [0.055, 0.12], [0.02, 0.24], [0.001, 0.25]], 7), "#0a123c", { p: [x, G0, 0], fx: f }); g.add(ball(0.03, 0), "#0a123c", { p: [x, G0 + 0.27, 0], fx: f, ink: false }); g.add(new T.ConeGeometry(0.15, 0.07, 8), c, { p: [x, G0 + 0.37, 0], fx: f, glow: 0.85 }); }
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, f = [i / 6 + R() * 0.1, 0.5 + R() * 0.35, s, 3], x = s * (0.16 + R() * 0.25), y = 0.75 + R() * 1.0, c = pick([YE, PK, CY, "#ffffff"]); g.push([x, y, 0], [0, s > 0 ? 0 : PI, 0]); g.add(ext([[-0.22, 0], [0.22, 0], [0.22, 0.03], [0.08, 0.052], [-0.22, 0.052]], 0.25, 0.012), c, { r: [0, -PI / 2, 0], fx: f }); g.add(ext([[-0.16, 0], [0.09, 0], [0.0, 0.055], [-0.11, 0.055]], 0.15, 0.01), "#0a123c", { p: [0, 0.05, 0], r: [0, -PI / 2, 0], fx: f }); for (const q of [-1, 1]) { g.add(box(0.06, 0.018, 0.02), "#fffbe0", { p: [q * 0.085, 0.026, 0.215], glow: 1, fx: f, ink: false }); g.add(box(0.07, 0.014, 0.02), "#ff2f45", { p: [q * 0.08, 0.036, -0.215], glow: 1, fx: f, ink: false }); g.add(cyl(0.032, 0.05, 0.03, 8), CY, { p: [q * 0.075, -0.018, 0], glow: 1, fx: f, ink: false }); } g.pop(); }
    inside.add(k.mesh(g, { fx: true, move: "if (aX.w > 1.5) { float a = fract(aX.x + aX.z * uT * aX.y * (aX.w > 2.5 ? .32 : .16)), z = -6.2 + a * 6.; float s = smoothstep(0., .06, a) * smoothstep(1., .94, a); vec3 o = p; p.z = z + o.z * s; p.y += aX.w > 2.5 ? sin(uT * 2. + aX.x * 20.) * .02 : abs(sin(uT * 5. + aX.x * 30.)) * .012; p.x *= mix(1., .72, step(aX.w, 2.5) * a); if (s < .02) p = vec3(0., -9., -3.); }", paint: "if (vX.w > .5 && vX.w < 1.5) { float w = sin(uT * 1.1 + vX.x * 20.); c *= .93 + .07 * w; }" })); }

  // the train on the overhead line
  const train = new T.Group(); { const g = new Kit({ ink: true }); for (let i = 0; i < 3; i++) { g.add(ext(rrect(0.98, 0.3, 0.07), 0.24), YE, { p: [i * 1.03, 0, 0] }); for (let j = 0; j < 5; j++) g.add(box(0.13, 0.12, 0.01), "#e9ffff", { p: [i * 1.03 - 0.36 + j * 0.18, 0.035, 0.122], glow: 1, ink: false }); g.add(box(0.96, 0.03, 0.01), PK, { p: [i * 1.03, -0.085, 0.122], glow: 1, ink: false }); } train.add(k.mesh(g)); inside.add(train); }

  { // a cat on the ledge, close to the window
    const g = new Kit({ fx: true, ink: true }), C = "#0a123c"; g.push([-0.92, -0.97, -0.34], [0, 0.35, 0]); g.add(cyl(0.29, 0.29, 0.03, 28), YE, { p: [-0.02, 0.2, -0.17], r: [PI / 2, 0, 0], glow: 1 }); g.add(box(0.62, 0.06, 0.3), "#4a5fa8", { p: [-0.12, -0.05, 0] }); g.add(lathe([[0.1, 0], [0.105, 0.07], [0.07, 0.19], [0.03, 0.24], [0.001, 0.245]], 12), C, { p: [0, -0.02, 0] }); g.add(ball(0.078, 2), C, { p: [0, 0.26, 0.03], s: [1.08, 0.92, 0.95] }); for (const s of [-1, 1]) { g.add(new T.ConeGeometry(0.032, 0.075, 4), C, { p: [s * 0.05, 0.335, 0.02], r: [0, 0, -s * 0.25] }); g.add(ball(0.019, 1), YE, { p: [s * 0.032, 0.27, 0.1], s: [0.85, 1.1, 0.4], glow: 1, ink: false }); } const P = []; for (let i = 0; i <= 8; i++) P.push([-0.08 - i * 0.03, -0.01 - i * i * 0.004, 0.08]); g.add(tube(P, 0.018, 12, 6), C, { fx: (x) => [clamp((-0.08 - x) / 0.24), 0, 0, 5] }); g.pop();
    inside.add(k.mesh(g, { fx: true, move: "if (aX.w > 4.5) p.x += sin(uT * 2.1 - aX.x * 2.) * .07 * aX.x * aX.x;" })); }

  inside.add(k.sky(`float y = d.y / max(-d.z, .25), x = d.x / max(-d.z, .25); c = mix(${G3("#fff69a")}, ${G3("#ffe21a")}, smoothstep(-.1, .25, y)); c = mix(c, ${G3("#ffb71c")}, smoothstep(.40, .8, y)); float r = length(vec2(x + .02, y - .34)); c = mix(c, ${G3("#fffbd0")}, 1. - edge(r - .115)); float b = step(.62, fract(y * 7. + sin(x * 5. + uT * .08) * .22)); c = mix(c, c * vec3(1., .93, .72), b * .7);`, { head: NOISE }));

  /* the sign on its arm */
  const arm = new T.Group(), sign = new T.Group(); arm.add(sign); out.add(arm);
  { const g = new Kit({ ink: true }), ink = "#0a123c"; g.add(bar([0.02, 0, 0], [-1.6, 0, 0], 0.032, 6), "#8fa6d8"); g.add(bar([0, 0.34, 0], [-1.0, 0.02, 0], 0.014, 5), "#8fa6d8"); g.add(bar([0, -0.24, 0], [0, 0.4, 0], 0.045, 7), ink); g.add(ball(0.05, 1), YE, { p: [-1.62, 0, 0] }); for (const x of [-0.55, -1.45]) g.add(new T.TorusGeometry(0.045, 0.014, 5, 10), "#c9d6ff", { p: [x, 0, 0], r: [0, PI / 2, 0] }); arm.add(k.mesh(g, { out: true })); }
  { const g = new Kit({ fx: true, ink: true }), W = 1.42, H = 1.02, cutR = (w, h, c) => [[-w / 2, -h / 2 + c], [-w / 2 + c, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - c * 1.5], [w / 2 - c * 1.5, h / 2], [-w / 2, h / 2]], f = (kind, n = 0) => [n, 0, 0, kind];
    for (const x of [-0.45, 0.45]) g.add(bar([x, 0.0, 0], [x, 0.17, 0], 0.012, 5), "#c9d6ff"); g.push([0, 0.15 - H / 2 - 0.02, 0]); g.add(ext(cutR(W, H, 0.13), 0.1, 0.015), YE, { gloss: 0.4 }); g.add(ext(cutR(W - 0.13, H - 0.13, 0.11), 0.03), "#0a123c", { p: [0, 0, 0.045] }); g.add(ext(cutR(W - 0.13, H - 0.13, 0.11), 0.03), "#0a123c", { p: [0, 0, -0.045], r: [0, PI, 0], ink: false });
    // digits cut from a slab: our own letterforms with a slanted cut
    const D = { 2: [[0, 1], [1, 1], [1, 0.40], [0.34, 0.40], [0.34, 0.26], [1, 0.26], [0.86, 0], [0, 0], [0, 0.62], [0.66, 0.62], [0.66, 0.76], [0, 0.76]], 7: [[0, 1], [1, 1], [1, 0.72], [0.62, 0], [0.24, 0], [0.62, 0.74], [0.12, 0.74]] }, zero = () => { const s = shape([[0.14, 0], [1, 0], [1, 0.86], [0.86, 1], [0, 1], [0, 0.14]]), h = new T.Path(); h.moveTo(0.35, 0.25); h.lineTo(0.35, 0.75); h.lineTo(0.65, 0.75); h.lineTo(0.65, 0.25); s.holes.push(h); return s; };
    [..."2077"].forEach((ch, i) => { g.add(ext(ch === "0" ? zero() : D[ch], 0.12), CY, { p: [-0.555 + i * 0.283, -0.045, 0.11], s: [0.245, 0.40, 0.6], glow: 0.95, fx: f(1, i) }); });
    for (const l of letters("TUNGI SHAHAR", 0.105, { gap: 0.42, wide: 0.86 })) g.add(wire(l, 0.0145), "#ff4f9a", { p: [0, -0.175, 0.085], glow: 1, fx: f(1, 5), ink: false });
    for (let i = 0; i < 9; i++) g.add(ball(0.021, 1), "#fff27a", { p: [-0.50 + i * 0.1, -0.335, 0.075], glow: 1, fx: f(2, i / 9), ink: false }); g.add(ext([[0, -0.075], [0.13, 0], [0, 0.075], [0.03, 0]], 0.03), "#fff27a", { p: [0.42, -0.335, 0.075], glow: 1, fx: f(2, 1), ink: false }); g.pop();
    sign.add(k.mesh(g, { out: true, fx: true, paint: "if (vX.w > 1.5) { float a = step(.55, fract(vX.x * 2. - uT * .9)); c = mix(vec3(.62, .30, .05), c, a); } else if (vX.w > .5) c *= .95 + .05 * sin(uT * 2. + vX.x * 1.7);" })); sign.position.set(-1.0, -0.16, 0); }

  portal.update = (t, o) => {
    const e = step01(0, 1, o), wind = Math.sin(t * 1.55) * 0.5 + Math.sin(t * 0.9 + 1) * 0.5, fly = Math.sin(clamp(o) * PI), a = mix(0.10, 1.12, back(clamp(o)) * 0.5 + e * 0.5) + over(o) * 1.4;
    arm.position.set(mix(1.02, 1.30, e), mix(0.62, 0.92, e), mix(-0.62, 0.12, e)); arm.rotation.y = a + wind * 0.02; arm.scale.setScalar(mix(0.86, 1.30, e)); sign.rotation.set(wind * mix(0.05, 0.10, e) - fly * 0.55 - over(o) * 2.2, -a * 0.72 + wind * 0.05, wind * 0.02);
    train.position.set(3.6 - ((t + 1.2) % 8) * 1.25, 0.62, -3.57); train.visible = train.position.x > -5;
  };
  return k;
}

/* ==========================================================
   7. Ping Pong: a rally against a robot, the ball stops in the air right in front of the viewer
   ========================================================== */
function scenePong(portal) {
  const k = new Look({ light: [-0.45, 0.75, 0.55], sun: "#fffaf0", shade: "#8b7de8", rim: "#ff8ad0", rimPower: 0.7, rimFrom: [0.5, 0.6, -0.6], fog: ["#5a2be0", 3.4, 6.4, 0.45], cut: [0.12, 0.84], ink: 0.013 }), { inside, out } = portal, R = rng(15), TILT = 0.30;
  const RED = "#ff2f45", BLUE = "#2547ff", stage = new T.Group(); stage.position.set(0, -1.28, -0.45); stage.rotation.x = TILT; inside.add(stage); // y = 0: top of the table, z = 0: the near edge
  const HALF = 0.98, LONG = 3.35, cs = Math.cos(TILT), sn = Math.sin(TILT), card = (v, x, y, z) => v.set(x, -1.28 + y * cs - z * sn, -0.45 + y * sn + z * cs);

  { const g = new Kit({ fx: true, ink: true });
    g.add(box(HALF * 2, 0.07, LONG / 2), BLUE, { p: [0, -0.035, -LONG / 4] }); g.add(box(HALF * 2, 0.07, LONG / 2), RED, { p: [0, -0.035, -LONG * 0.75] });
    const W = "#ffffff", ln = (w, d, x, z) => g.add(box(w, 0.004, d), W, { p: [x, 0.002, z], ink: false, glow: 0.3 }); ln(0.05, LONG, -HALF + 0.025, -LONG / 2); ln(0.05, LONG, HALF - 0.025, -LONG / 2); ln(HALF * 2, 0.05, 0, -0.025); ln(HALF * 2, 0.05, 0, -LONG + 0.025); ln(0.022, LONG, 0, -LONG / 2);
    for (const s of [-1, 1]) { for (const z of [-0.45, -LONG + 0.45]) { g.add(box(0.09, 0.95, 0.09), "#1c1460", { p: [s * 0.78, -0.55, z] }); } g.add(box(0.05, 0.05, LONG - 0.7), "#1c1460", { p: [s * 0.78, -0.62, -LONG / 2] }); g.add(box(0.045, 0.26, 0.06), "#ffd21f", { p: [s * (HALF + 0.06), 0.1, -LONG / 2] }); }
    g.add(new T.PlaneGeometry(HALF * 2 + 0.12, 0.2), "#ffffff", { p: [0, 0.105, -LONG / 2], fx: (x, y) => [x, y, 0, 4], ink: false }); g.add(box(HALF * 2 + 0.12, 0.028, 0.014), W, { p: [0, 0.21, -LONG / 2], glow: 0.4 });
    // floor with the wide rings of the arena
    g.add(new T.PlaneGeometry(13, 8.5), "#ffffff", { p: [0, -1.02, -1.9], r: [-PI / 2, 0, 0], fx: (x, y) => [x, y, 0, 1], ink: false }); g.add(new T.PlaneGeometry(13, 3), "#1c1460", { p: [0, -2.52, 0.42], ink: false });
    // boards round the arena
    for (const [x, z, r, w, c] of [[-1.75, -3.7, 0.55, 1.6, BLUE], [1.75, -3.7, -0.55, 1.6, RED], [0, -4.35, 0, 2.6, "#1c1460"]]) { g.push([x, -0.72, z], [0, r, 0]); g.add(box(w, 0.42, 0.06), c); g.add(new T.PlaneGeometry(w * 0.96, 0.3), W, { p: [0, 0, 0.034], fx: (a, b) => [a, b, x, 2], ink: false }); g.pop(); }
    stage.add(k.mesh(g, { fx: true, side: T.DoubleSide, head: NOISE, cut: "if (vX.w > 3.5) { vec2 f = abs(fract(vX.xy * vec2(17., 21.)) - .5); if (max(f.x, f.y) < .36) discard; }",
      paint: `if (vX.w > 3.5) { c = vec3(.93, .94, 1.); g = .5; } else if (vX.w > 1.5) { float a = step(.5, fract(vX.x * 3.2 + abs(vX.y) * 3. * (vX.z > 0. ? 1. : -1.) + uT * (vX.z > 0. ? .8 : -.8))); if (abs(vX.z) < .1) a = step(.5, fract(vX.x * 2.4 + vX.y * 2.4 + uT * .5)); c = mix(vX.z < -.1 ? ${G3("#2547ff")} : vX.z > .1 ? ${G3("#ff2f45")} : ${G3("#ffd21f")}, vec3(1.), a); g = .9; } else if (vX.w > .5) { float r = length(vX.xy * vec2(1., .8) + vec2(0., -.2)); c = mix(${G3("#7a45ff")}, ${G3("#9a6bff")}, step(.5, fract(r * .8))); c = mix(c, ${G3("#4a22c0")}, step(abs(vX.x), 1.02) * step(abs(vX.y - .2), 1.8)); }` })); }

  { // the crowd: three curved rows with lights in their hands
    const g = new Kit({ fx: true }), C = ["#3a1aa8", "#4a22c0", "#2f1590", "#5a2be0"]; for (let r = 0; r < 4; r++) for (let i = 0; i < 25; i++) { const a = (i - 12 + (r % 2) * 0.5) * 0.098, rr = 5.3 + r * 0.32, x = Math.sin(a) * rr * 0.98, z = 0.5 - Math.cos(a) * rr * 1.0, y = -0.15 + r * 0.42, f = [R(), R(), 0, 1]; g.add(ball(0.13, 1), C[Math.floor(R() * 4)], { p: [x, y, z], fx: f }); g.add(lathe([[0.19, -0.36], [0.17, -0.18], [0.06, -0.1]], 7), C[r], { p: [x, y, z], fx: f }); if (R() < 0.5) { const s = R() < 0.5 ? -1 : 1; g.add(box(0.028, 0.26, 0.028), x < 0 ? "#5f8bff" : "#ff5a6e", { p: [x + s * 0.17, y + 0.2, z + 0.06], r: [0, 0, s * -0.3], glow: 1, fx: [f[0], f[1], 1, 1] }); } }
    inside.add(k.mesh(g, { fx: true, move: "if (aX.w > .5) { p.y += abs(sin(uT * (2.6 + aX.y) + aX.x * 6.3)) * .07 * (1. + aX.z); p.x += sin(uT * 2.2 + aX.x * 6.3) * .06 * aX.z; }" })); }

  { // spotlights cut the hall in hard beams
    const g = new Kit({ fx: true }); for (const [x, tx, c, z] of [[-2.4, 0.9, "#7aa0ff", -4.4], [2.4, -0.9, "#ff8aa0", -4.4], [-1.2, -0.3, "#ffffff", -5.0], [1.3, 0.4, "#ffffff", -5.0]]) g.add(raw([x - 0.06, 3.3, z, x + 0.06, 3.3, z, tx + 0.62, -1.1, z, tx - 0.62, -1.1, z], [0, 3, 2, 0, 2, 1]), c, { fx: [x, 0, 0, 0] }); inside.add(k.mesh(g, { fx: true, alpha: true, unlit: true, side: T.DoubleSide, move: "p.x += sin(uT * .5 + aX.x) * .5 * smoothstep(3.3, -1., p.y);", paint: "al = .16;" })); }

  // the opponent
  const bot = new T.Group(), head = new T.Group(); stage.add(bot); bot.add(head);
  { const g = new Kit({ ink: true }); g.add(lathe([[0.001, -1.0], [0.42, -1.0], [0.44, -0.86], [0.2, -0.74], [0.16, -0.55], [0.34, -0.42], [0.42, -0.1], [0.36, 0.16], [0.16, 0.24], [0.001, 0.24]], 20), "#fff6ea", { gloss: 0.4 }); g.add(new T.TorusGeometry(0.405, 0.03, 6, 24), "#ff7a1f", { p: [0, -0.13, 0], r: [PI / 2, 0, 0] }); g.add(disc(0.085, 16), "#ffd21f", { p: [0, -0.02, 0.425], glow: 0.9, r: [-0.12, 0, 0] }); for (const s of [-1, 1]) g.add(ball(0.12, 2), "#ff7a1f", { p: [s * 0.43, 0.02, 0] }); g.add(tube([[-0.43, 0.02, 0], [-0.62, -0.12, 0.14], [-0.52, -0.3, 0.32]], 0.05, 8, 7), "#c9c2ee"); g.add(ball(0.085, 1), "#fff6ea", { p: [-0.52, -0.3, 0.34] }); g.add(cyl(0.07, 0.07, 0.14, 10), "#8a80c8", { p: [0, 0.29, 0] }); bot.add(k.mesh(g)); }
  { const g = new Kit({ fx: true, ink: true }); g.add(ext(rrect(0.94, 0.66, 0.2, 6), 0.52, 0.06), "#fff6ea", { gloss: 0.4 }); g.add(ext(rrect(0.76, 0.47, 0.14, 6), 0.03), "#17104e", { p: [0, 0, 0.262] }); for (const s of [-1, 1]) { g.add(ext(rrect(0.13, 0.19, 0.06), 0.012), "#35f2e4", { p: [s * 0.17, 0.02, 0.285], glow: 1, fx: [s, 0, 0, 1], ink: false }); g.add(cyl(0.11, 0.11, 0.1, 14), "#ff7a1f", { p: [s * 0.5, 0, 0], r: [0, 0, PI / 2] }); g.add(bar([s * 0.5, 0.08, 0], [s * 0.56, 0.42, 0], 0.018, 5), "#8a80c8"); g.add(ball(0.05, 1), RED, { p: [s * 0.56, 0.44, 0], glow: 0.8 }); } g.add(ext([[-0.09, -0.115], [0.09, -0.115], [0.06, -0.155], [-0.06, -0.155]], 0.012), "#35f2e4", { p: [0, 0, 0.285], glow: 1, ink: false });
    head.add(k.mesh(g, { fx: true, uniforms: { uEyeX: { value: 0 } }, vhead: "uniform float uEyeX;", move: "if (aX.w > .5) { p.x += uEyeX * .1; float b = step(.955, fract(uT * .31)); p.y = mix(p.y, .02, b * .85); }" })); head.position.y = 0.66; bot.userData.eye = head.children[0].material.uniforms.uEyeX; }

  /* bats: the opponent holds number 0, number 1 is yours; one side is red, the other is blue */
  const batKit = (A = RED, B = BLUE) => { const g = new Kit({ ink: true }), c = () => { const s = new T.Shape(); s.absarc(0, 0, 0.25, -PI / 2 + 0.42, PI * 1.5 - 0.42, false); s.lineTo(-0.045, -0.30); s.lineTo(0.045, -0.30); return s; }; g.add(ext(c(), 0.03, 0, 26), "#ffcf8a"); g.add(ext(c(), 0.024, 0.006, 26), A, { p: [0, 0.002, 0.026], s: [0.97, 0.97, 1], grad: ["#ffffff", 1, 0.0, 1.1] }); g.add(ext(c(), 0.024, 0.006, 26), B, { p: [0, 0.002, -0.026], s: [0.97, 0.97, 1] }); g.add(ext(rrect(0.075, 0.26, 0.025), 0.075, 0.012), "#e08a3c", { p: [0, -0.40, 0] }); g.add(box(0.08, 0.02, 0.08), "#1c1460", { p: [0, -0.50, 0], ink: false }); return g; };
  const bat = k.mesh(batKit()), mine = k.mesh(batKit(BLUE, RED), { out: true }), arm = k.mesh((() => { const g = new Kit(); g.add(cyl(0.05, 0.04, 1, 7), "#c9c2ee", { p: [0, 0.5, 0] }); return g; })()); stage.add(bat, arm); out.add(mine);

  /* the ball, its trail along the path already flown and the flash behind it */
  const ballG = new Kit({ fx: true, ink: true }); ballG.add(ball(0.1, 3), "#fff8e6", { gloss: 0.7, fx: (x, y, z) => [x * 10, y * 10, z * 10, 0] }); const orb = k.mesh(ballG, { out: true, fx: true, paint: `vec3 q = vX.xyz; float s = abs(q.x * q.y * 1.9 + q.z * .62); c = mix(c, ${G3("#ff7a1f")}, step(abs(abs(q.y) - .34), .085)); c = mix(c, ${G3("#ff2f45")}, step(abs(q.y), .06)); s += 0.;` }); out.add(orb);
  const NT = 15, H = Array.from({ length: NT }, () => new T.Vector3()), W4 = { uH: { value: H }, uW: { value: 0.1 } };
  { const n = NT - 1, P = [], I = [], U = []; for (let i = 0; i <= n; i++) { for (const s of [-1, 1]) { P.push(0, 0, 0); U.push([i, s, i / n, 0]); } if (i) { const b = i * 2 - 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } } const g = new Kit({ fx: true }); g.add(raw(P, I), "#ffffff", { fx: (x, y, z, i) => U[i] });
    out.add(k.mesh(g, { out: true, fx: true, unlit: true, alpha: true, side: T.DoubleSide, order: 2.6, uniforms: W4, vhead: `uniform vec3 uH[${NT}]; uniform float uW;`, move: `int i = int(aX.x + .5); vec3 a = uH[i], b = uH[max(i - 1, 0)], q = uH[min(i + 1, ${NT - 1})], eye = (uInv * vec4(cameraPosition, 1.)).xyz; vec3 sd = normalize(cross(b - q + vec3(1e-5, 0., 0.), eye - a)); p = a + sd * aX.y * uW * pow(1. - aX.z, .8);`,
      paint: `float v = abs(vX.y), a = vX.z + v * .22; c = a < .28 ? vec3(1.) : a < .52 ? ${G3("#ffe14a")} : a < .76 ? ${G3("#ff8a1f")} : ${G3("#ff2f45")}; al = (1. - smoothstep(.96, 1., v)) * step(vX.z + step(.5, fract(v * 2.5)) * .12, .98) * .92;` })); }
  const star = new T.Group(); { const g = new Kit({ ink: true }), burst = (n, r0, r1) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU, r = i % 2 ? r0 : r1 * (0.82 + 0.30 * ((i * 7) % 5) / 4); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }; g.add(ext(burst(13, 0.40, 0.72), 0.012), "#ffd21f", { glow: 1 }); g.add(ext(burst(13, 0.27, 0.48), 0.012), "#fffbe6", { glow: 1, p: [0, 0, 0.02], r: [0, 0, 0.2], ink: false }); star.add(k.mesh(g, { out: true })); out.add(star); }

  // the board with the score, first to 15
  const SC = { uS: { value: new T.Vector2(11, 9) } }; { const g = new Kit({ fx: true, ink: true }); g.add(box(1.75, 0.62, 0.1), "#17104e", { fx: [0, 0, 0, 0] }); g.add(box(1.83, 0.05, 0.13), "#ffd21f", { p: [0, 0.33, 0] }); g.add(box(1.83, 0.05, 0.13), "#ffd21f", { p: [0, -0.33, 0] }); for (const s of [-1, 1]) g.add(bar([s * 0.7, 0.3, 0], [s * 0.85, 1.6, 0], 0.016, 5), "#17104e"); g.add(new T.PlaneGeometry(1.7, 0.56), "#17104e", { p: [0, 0, 0.055], fx: (x, y) => [x, y, 0, 1], ink: false });
    const m = k.mesh(g, { fx: true, uniforms: SC, head: `uniform vec2 uS; float bx(vec2 p, vec2 c, vec2 s) { vec2 d = abs(p - c) - s; return step(max(d.x, d.y), 0.); }
      float dig(vec2 p, float n) { p.x -= p.y * .12; float a = step(.5, mod(floor((n < 0.5 ? 119. : n < 1.5 ? 36. : n < 2.5 ? 93. : n < 3.5 ? 109. : n < 4.5 ? 46. : n < 5.5 ? 107. : n < 6.5 ? 123. : n < 7.5 ? 37. : n < 8.5 ? 127. : 111.) + .5), 2.)); float v = (n < 0.5 ? 119. : n < 1.5 ? 36. : n < 2.5 ? 93. : n < 3.5 ? 109. : n < 4.5 ? 46. : n < 5.5 ? 107. : n < 6.5 ? 123. : n < 7.5 ? 37. : n < 8.5 ? 127. : 111.), o = 0.; a *= 1.;
        o += mod(v, 2.) * bx(p, vec2(0., .18), vec2(.075, .030)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(-.088, .093), vec2(.030, .072)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(.088, .093), vec2(.030, .072)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(0.), vec2(.075, .030)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(-.088, -.093), vec2(.030, .072)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(.088, -.093), vec2(.030, .072)); v = floor(v / 2.); o += mod(v, 2.) * bx(p, vec2(0., -.18), vec2(.075, .030)); return min(o, 1.); }`,
      paint: `if (vX.w > .5) { vec2 p = vX.xy; float n = p.x < 0. ? uS.x : uS.y; vec2 q = vec2(p.x - (p.x < 0. ? -.47 : .47), p.y); float o = dig(q - vec2(n > 9.5 ? .15 : 0., 0.), mod(n, 10.)) + (n > 9.5 ? dig(q + vec2(.15, 0.), floor(n / 10.)) : 0.); vec3 h = p.x < 0. ? ${G3("#6f95ff")} : ${G3("#ff5a68")}; c = mix(c, h, clamp(o, 0., 1.)); float d = bx(p, vec2(0., .08), vec2(.03)) + bx(p, vec2(0., -.08), vec2(.03)); c = mix(c, ${G3("#ffd21f")}, d); g = max(clamp(o, 0., 1.), d); }` }); m.position.set(0, 1.86, -3.9); m.rotation.x = 0.1; inside.add(m); }

  inside.add(k.sky(`vec2 s = d.xy / max(-d.z, .2) - vec2(0., .04); float r = length(s), a = atan(s.y, s.x) / 6.28318; float w = fract(a * 18. + uT * .03); c = mix(${G3("#4a1fd0")}, ${G3("#6a35f5")}, step(.5, w)); c = mix(c, ${G3("#ff5ab0")}, step(r + .10 * step(.5, w), .42)); c = mix(c, ${G3("#ffb0d8")}, step(r + .07 * step(.5, w), .30));`, { head: NOISE }));

  /* the way of the ball: a = 0 at the opponent, a = 1 at the viewer. No memory, everything follows from t */
  const XS = [0.35, -0.5, 0.62, -0.2, -0.66, 0.45, 0.1, -0.4], v = new T.Vector3(), w = new T.Vector3(), end = new T.Vector3();
  const flight = (o, a, n, come, e) => { const x0 = XS[n % 8], x1 = come ? XS[(n + 3) % 8] : XS[(n + 1) % 8], b = come ? 0.66 : 0.30, xf = come ? mix(x0, XS[(n + 3) % 8], a) : mix(x1, XS[(n + 3) % 8], a), z = mix(-LONG - 0.25, 0.16, a), hop = a < b ? a / b : (a - b) / (1 - b), y = 0.085 + (a < b ? (come ? 0.62 * (1 - hop) * (1 + 2.0 * hop) : 0.46 * 4 * hop * (1 - hop) + 0.50 * (1 - hop)) : (come ? 0.50 * hop + 0.34 * 4 * hop * (1 - hop) : 0.50 * hop * (1 + 1.4 * (1 - hop))));
    card(o, xf * 0.9, y, z); if (e > 0 && a > 0.62) { const q = step01(0.62, 1, a) * e; o.lerp(end, q); } return o; };
  const M = new T.Matrix4(), SP = 2.35, UPY = new T.Vector3(0, 1, 0), dir = new T.Vector3(); void M;
  portal.update = (t, o) => {
    const e = step01(0, 1, o), q = t / SP + 0.68, n = Math.floor(q), u = q - n, a0 = u < 0.5 ? u * 2 : 2 - u * 2, a1 = u < 0.24 ? step01(-0.12, 0.24, u) : u < 0.84 ? 1 : 1 - step01(0.84, 1.03, u), a = mix(a0, a1, e), come = u < mix(0.5, 0.84, e), hold = e * clamp((u - 0.22) / 0.05) * (1 - step01(0.80, 0.84, u));
    end.set(0.72 + Math.sin(t * 1.1) * 0.05, 0.42 + Math.sin(t * 1.7) * 0.05, 1.55 + over(o) * 2); flight(orb.position, a, n, come, e); const near = step01(0.72, 1, a), big = mix(1, 3.5, near * e); orb.scale.setScalar(big); orb.rotation.set(t * mix(9, 2.2, hold), t * mix(5, 1.4, hold), 0.5);
    for (let i = 0; i < NT; i++) { const b = clamp(come ? a - i * mix(0.030, 0.0235, e) : a + i * 0.030); flight(H[i], b, n, come, e); } W4.uW.value = 0.092 * big;
    star.position.copy(orb.position); star.position.z -= 0.32; star.position.x -= 0.03; const pop = hold * (1 + 0.35 * Math.max(0, 1 - Math.abs(u - 0.27) / 0.05)) * (0.94 + 0.05 * Math.sin(t * 5)); star.scale.setScalar(Math.max(0.001, pop * 1.18)); star.visible = pop > 0.01 && a > 0.9; star.rotation.z = Math.floor(t * 5) * 0.21;
    // the opponent slides to the point where he hits
    const hitX = mix(XS[n % 8], XS[(n + 1) % 8], step01(0.35, 0.95, u)) * 0.9, swing = Math.max(0, 1 - Math.abs(u < 0.5 ? u : u - 1) / 0.10); bot.position.set(hitX * 0.62 - 0.14, 0.42 + Math.abs(Math.sin(t * 4)) * 0.03, -LONG - 0.78); bot.rotation.set(-0.12 + swing * 0.12, 0, -hitX * 0.10); bot.scale.setScalar(1.05); head.rotation.set(0.0, hitX * 0.35 + (orb.position.x - hitX) * 0.25, Math.sin(t * 2) * 0.05); bot.userData.eye.value = clamp(orb.position.x - hitX, -0.8, 0.8);
    bat.position.set(hitX + 0.05, 0.62 + swing * 0.05, -LONG - 0.42 + swing * 0.18); bat.rotation.set(-0.25 + swing * 0.6, 0.15, -0.5 - hitX * 0.5); bat.scale.setScalar(1.05); v.set(0.44 * 1.12 + bot.position.x, bot.position.y + 0.02, bot.position.z); w.copy(bat.position); w.y -= 0.32; w.x -= 0.16; dir.subVectors(w, v); const l = dir.length(); arm.position.copy(v); arm.scale.set(1, l, 1); arm.quaternion.setFromUnitVectors(UPY, dir.divideScalar(l));
    // your bat: low in the corner of the window, then in front of the card
    const nx = mix(XS[(n + 2) % 8], XS[(n + 3) % 8], step01(0, 0.42, u)) * 0.9, hit = Math.max(0, 1 - Math.abs(u - mix(0.5, 0.86, e)) / 0.09); mine.position.set(mix(nx + 0.08, -1.12, e) + Math.sin(t * 1.3) * 0.03, mix(-1.10, -0.80, e) + hit * 0.12 + Math.sin(t * 1.9) * 0.025, mix(-0.36, 1.05, e) - hit * 0.18); mine.scale.setScalar(mix(1.0, 2.05, back(clamp(o)))); mine.rotation.set(mix(-0.5, -0.30, e) - hit * 0.5, mix(0.1, 0.42, e), mix(-0.55 - nx * 0.4, 0.55, e) - hit * 0.25);
    const g = n % 22; SC.uS.value.set(Math.min(15, 5 + Math.floor((g + 1) / 2)), Math.min(14, 4 + Math.floor(g / 2)));
  };
  return k;
}

/* ==========================================================
   8. Kanatabi: a water garden at dawn, the gate steps out of the card and the four kana of the name fly through it
   ========================================================== */
const KANA = [ // Zen Maru Gothic Black (SIL OFL), made by design/summon/portals/kana.py
  "M36 -4Q33 -3 31 -1Q29 2 30 5Q30 8 33 10Q35 11 38 11Q41 11 43 11Q46 11 47 13Q49 15 50 18Q51 22 52 29Q53 35 52 38Q51 41 49 42Q46 43 42 43Q38 30 33 18Q27 6 20 -2Q18 -4 15 -4Q12 -5 10 -3Q7 -1 7 2Q7 5 8 7Q14 14 19 23Q23 32 27 42Q24 41 21 41Q19 41 16 41Q13 40 11 42Q9 44 8 47Q8 50 10 53Q12 55 15 55Q19 56 23 56Q27 56 31 57Q32 61 32 65Q33 69 33 73Q33 76 35 78Q38 80 41 80Q44 79 46 77Q48 75 48 72Q47 65 45 57Q58 57 63 49Q68 42 66 27Q65 14 61 7Q57 0 51 -3Q45 -5 36 -4ZM93 26Q90 24 88 25Q85 26 83 29Q81 32 79 35Q76 39 73 42Q71 46 68 48Q66 50 66 53Q66 56 68 58Q70 61 73 61Q76 61 78 59Q84 54 88 48Q93 42 96 36Q98 33 97 30Q96 27 93 26Z", // か
  "M47 -8Q39 -8 34 -3Q28 1 28 9Q28 17 34 21Q39 26 48 26Q50 26 52 25L52 42Q52 45 54 47Q56 50 59 50Q62 50 65 47Q67 45 67 42L67 22Q72 20 77 18Q81 16 85 13Q87 11 88 8Q88 5 86 3Q85 0 82 0Q79 -1 76 1Q74 3 72 4Q69 6 66 7Q65 0 60 -4Q56 -8 47 -8ZM11 20Q9 22 9 25Q9 28 11 31Q16 35 21 41Q25 47 27 53Q25 53 23 52Q21 52 20 52Q16 52 14 54Q12 56 12 59Q12 62 14 64Q15 66 19 67Q22 67 25 68Q28 68 32 68Q32 72 32 76Q32 79 35 82Q37 84 40 84Q43 84 45 82Q47 79 47 76Q47 75 47 74Q47 72 47 71L47 71Q50 72 53 70Q56 68 56 66Q57 62 55 60Q53 58 50 57Q49 56 47 56Q46 56 44 55Q40 45 35 36Q29 26 22 20Q20 18 16 18Q14 18 11 20ZM78 46Q74 48 71 50Q67 52 64 53Q61 54 59 56Q58 59 58 62Q59 65 62 66Q65 68 68 67Q71 66 74 65Q78 63 81 62Q84 60 86 59Q89 57 89 54Q90 51 88 48Q86 46 84 45Q80 44 78 46ZM47 6Q52 6 52 11L52 12Q51 12 50 12Q48 12 47 12Q43 12 43 9Q43 6 47 6Z", // な
  "M14 -5Q11 -3 10 0Q9 3 11 6Q16 15 20 26Q24 37 26 49Q23 49 20 49Q18 48 16 48Q12 48 10 50Q8 52 8 55Q8 58 10 60Q12 63 15 63Q18 63 21 63Q24 64 28 64Q28 69 28 74Q28 77 30 80Q32 82 35 82Q38 82 40 80Q42 78 42 75Q42 71 42 66Q45 66 47 67Q50 67 53 66Q56 64 56 61Q57 58 55 56Q53 53 50 52Q48 52 46 52Q43 51 40 51Q39 42 37 32Q34 22 31 13Q28 5 24 -2Q22 -5 19 -5Q16 -6 14 -5ZM83 -3Q68 -6 57 -3Q46 1 42 10Q40 12 41 15Q42 18 45 20Q47 21 50 20Q53 20 55 17Q57 13 63 11Q69 10 80 12Q83 13 86 11Q88 9 89 6Q90 3 88 1Q86 -2 83 -3ZM78 35Q75 36 71 36Q67 36 62 36Q58 36 54 35Q51 35 49 36Q46 38 46 41Q45 44 47 46Q48 49 51 50Q56 50 62 51Q67 51 72 50Q78 50 82 49Q85 48 86 46Q88 43 87 40Q86 37 84 36Q81 34 78 35Z", // た
  "M44 -3Q36 -3 29 0Q23 3 19 10Q15 16 15 27Q15 35 18 43Q20 51 26 58Q23 58 21 57Q19 57 16 56Q13 56 11 58Q8 59 8 62Q7 65 9 68Q11 70 14 71Q16 71 19 72Q23 72 26 72Q30 73 33 73Q37 73 39 74Q42 74 44 73Q46 71 47 69Q48 67 47 64Q46 62 43 60Q39 56 36 51Q33 46 31 40Q30 34 30 28Q30 22 31 18Q33 15 36 13Q39 12 44 12Q52 12 56 18Q61 25 61 41Q61 46 60 53Q60 60 58 66Q58 69 59 71Q61 74 64 74Q67 75 69 74Q72 72 73 70Q74 66 77 62Q80 58 84 56Q87 52 91 50Q94 49 95 46Q96 43 94 40Q93 38 90 37Q87 36 84 37Q82 39 79 41Q77 43 75 45Q75 44 75 42Q75 41 75 40Q75 26 71 17Q68 7 61 2Q54 -3 44 -3ZM89 63Q87 62 85 62Q83 62 82 64Q81 65 79 67Q77 70 76 71Q75 72 75 74Q75 76 77 77Q78 78 80 78Q82 78 83 77Q85 76 87 74Q89 72 90 70Q91 68 91 66Q91 64 89 63ZM99 72Q98 71 96 71Q94 71 92 72Q91 74 89 76Q87 78 85 79Q84 80 84 82Q84 84 86 86Q87 87 89 87Q90 87 92 86Q94 85 96 83Q98 81 100 80Q101 78 101 76Q101 74 99 72Z", // び
];
function kanaShapes(path) { // solid contours turn one way, holes the other
  const list = []; let s = null; for (const m of path.matchAll(/([MLQZ])([-\d ]*)/g)) { const n = m[2].trim().split(" ").map(Number); if (m[1] === "M") { s = new T.Path(); s.moveTo(n[0], n[1]); list.push(s); } else if (m[1] === "L") s.lineTo(n[0], n[1]); else if (m[1] === "Q") s.quadraticCurveTo(...n); }
  const area = (p) => T.ShapeUtils.area(p.getPoints(3)), main = Math.sign(area(list.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a)))), solid = list.filter((p) => Math.sign(area(p)) === main).map((p) => { const q = new T.Shape(); q.curves = p.curves; q.currentPoint = p.currentPoint; return q; });
  list.filter((p) => Math.sign(area(p)) !== main).forEach((h) => { const c = h.getPoints(3)[0]; const host = solid.find((q) => { const b = q.getPoints(3); let on = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if (b[i].y > c.y !== b[j].y > c.y && c.x < (b[j].x - b[i].x) * (c.y - b[i].y) / (b[j].y - b[i].y) + b[i].x) on = !on; return on; }); if (host) host.holes.push(h); }); return solid;
}
function sceneKana(portal) {
  const k = new Look({ light: [-0.45, 0.75, 0.55], sun: "#fff8ee", shade: "#b08ae0", rim: "#fff0c0", rimPower: 0.55, rimFrom: [0.5, 0.6, -0.6], fog: ["#ffc6c0", 2.4, 6.3, 0.58], cut: [0.10, 0.82], ink: 0.012, inkColor: "#2a1a5e" }), { inside, out } = portal, R = rng(33);
  const wy = (z) => -1.70 - z * 0.135, GATE = { uGate: { value: new T.Vector4(-2.3, 0.74, -1.4, 0) } }; // z, scale, foot, extra height

  /* water: the sky, the mountain and the gate are mirrored by the shader in the plane of the window */
  { const g = new Kit(); g.add(raw([-7, wy(0), -0.02, 7, wy(0), -0.02, 7, wy(-6), -6, -7, wy(-6), -6, -7, -3, -0.02, 7, -3, -0.02], [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0]), "#5fc9d6");
    inside.add(k.mesh(g, { unlit: true, uniforms: GATE, head: NOISE + "uniform vec4 uGate;", paint: `float z = -vP.z, x = vP.x, w = sin(z * 21. - uT * 1.6 + sin(x * 3.) * 1.4), f = z / 5.9; c = mix(${G3("#2f8fc4")}, ${G3("#7fd3dc")}, cut(.0, w + (f - .45) * 2.4)); c = mix(c, ${G3("#ffc9c4")}, cut(.55, f + w * .10)); c = mix(c, ${G3("#fff0d0")}, cut(-.17 - .10 * f, -abs(x + .52 + w * .05)) * cut(.38, f + w * .1));
      float gz = -uGate.x, dz = gz - z; if (dz > 0. && uGate.w < .5) { float px = abs(x) / uGate.y, wob = w * .05, a = step(abs(px + wob - .92), .085) * step(dz, 1.9); a = max(a, step(px, 1.32) * step(abs(dz - 1.72 + wob), .1)); c = mix(c, ${G3("#d8324e")}, a * .8); }
      vec2 q = vec2(x * 1.1, z * 1.9) - vec2(.62, 1.5); float r = length(q); c = mix(c, vec3(1.), step(abs(fract(r * 2.4 - uT * .35) - .5), .035 + .02 * f) * step(r, .95) * step(.12, r) * .75); if (vP.z > -.03) c = ${G3("#2a6fae")}; fog = 0.;` })); }

  { const g = new Kit({ ink: true }), pick = (a) => a[Math.floor(R() * a.length)], stone = (x, z, s, y = 0) => g.add(new T.IcosahedronGeometry(1, 1), pick(["#b9b3d8", "#a59fd0", "#cfc9e6"]), { p: [x, wy(z) + 0.0 + y, z], s: [s * (1 + R() * 0.3), s * 0.36, s * (0.8 + R() * 0.3)], r: [0, R() * 6, 0] });
    for (const [x, z, s] of [[-0.14, -0.36, 0.23], [0.16, -0.86, 0.2], [-0.06, -1.32, 0.18], [0.1, -1.76, 0.17], [-0.03, -2.2, 0.18], [0.05, -2.7, 0.16], [-0.05, -3.2, 0.16], [0.0, -3.7, 0.15]]) stone(x, z, s);
    // banks with bushes, stones and lanterns
    const bank = (pts, c) => { const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map((p) => new T.Vector2(...p))); const e = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 18 }); e.rotateX(-PI / 2); const p = e.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.07 + wy(p.getZ(i))); e.computeVertexNormals(); g.add(e, (x, y, z, nx, ny) => (ny > 0.5 ? c : "#7a5a9a")); };
    bank([[-6, 0.05], [-1.0, 0.05], [-0.72, 0.5], [-0.98, 1.1], [-0.8, 1.7], [-1.35, 2.3], [-1.3, 3.0], [-2.2, 3.5], [-6, 3.6]], "#6cc98a"); bank([[6, 0.05], [1.16, 0.05], [0.98, 0.5], [1.2, 1.2], [1.0, 1.9], [1.5, 2.5], [2.4, 2.9], [6, 3.0]], "#6cc98a"); bank([[-6, 4.1], [-1.2, 4.2], [-0.4, 4.7], [0.7, 4.6], [1.6, 4.1], [6, 4.0], [6, 5.8], [-6, 5.8]], "#58b98c");
    const bush = (x, z, s, c = "#3fae7c") => g.add(ball(1, 2), c, { p: [x, wy(z) + 0.06 + s * 0.45, z], s: [s, s * 0.78, s], grad: ["#1f7f7a", 1, 0.2, -0.9] }); for (const [x, z, s, c] of [[-1.32, -0.42, 0.27], [-1.66, -0.8, 0.36], [-1.02, -1.75, 0.2, "#ff8fb4"], [1.42, -0.5, 0.29], [1.3, -1.75, 0.24, "#ff8fb4"], [1.85, -1.2, 0.36], [-1.6, -2.75, 0.32], [1.95, -2.4, 0.3], [-0.75, -4.7, 0.24], [0.62, -4.75, 0.2], [1.5, -4.6, 0.3], [-1.7, -4.6, 0.34], [-2.6, -4.5, 0.4], [2.5, -4.4, 0.4]]) bush(x, z, s, c);
    for (const [x, z, s] of [[-0.86, -0.72, 0.13], [1.08, -0.72, 0.15], [-0.92, -2.15, 0.14], [1.16, -2.35, 0.13]]) stone(x, z, s, 0.08);
    for (const [x, z, s] of [[-0.92, -1.05, 1], [1.2, -1.1, 1]]) { g.push([x, wy(z) + 0.07, z], [0, 0.3, 0], s); g.add(cyl(0.12, 0.1, 0.07, 6), "#cfc9e6", { flat: true }); g.add(cyl(0.05, 0.045, 0.3, 8), "#b9b3d8", { p: [0, 0.18, 0] }); g.add(cyl(0.07, 0.12, 0.06, 6), "#cfc9e6", { p: [0, 0.36, 0], flat: true }); g.add(cyl(0.085, 0.085, 0.13, 6), "#ffe27a", { p: [0, 0.45, 0], glow: 0.85, flat: true }); g.add(cyl(0.18, 0.05, 0.1, 6), "#a59fd0", { p: [0, 0.565, 0], flat: true }); g.add(ball(0.035, 1), "#cfc9e6", { p: [0, 0.65, 0] }); g.pop(); }
    // the round bridge
    { const z = -3.35, x0 = 0.42, x1 = 1.95, arc = (u) => [mix(x0, x1, u), wy(z) + 0.05 + Math.sin(u * PI) * 0.42, 0]; for (let i = 0; i < 14; i++) { const a = arc(i / 14), b = arc((i + 1) / 14); g.add(box(0.125, 0.035, 0.34), "#c98a5a", { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], ink: i % 13 === 0 }); } for (const d of [-0.17, 0.17]) { const P = []; for (let i = 0; i <= 10; i++) { const a = arc(i / 10); P.push([a[0], a[1] + 0.2, z + d]); } g.add(tube(P, 0.02, 20, 6), "#ee3b52"); for (let i = 0; i <= 5; i++) { const a = arc(i / 5); g.add(bar([a[0], a[1], z + d], [a[0], a[1] + 0.24, z + d], 0.022, 6), "#ee3b52"); g.add(ball(0.03, 1), "#ffc62b", { p: [a[0], a[1] + 0.255, z + d], ink: false }); } } }
    // the pagoda on the far bank
    g.push([-1.18, wy(-4.75) + 0.05, -4.75], [0, 0.35, 0], 0.92); for (let i = 0; i < 4; i++) { const w = 0.62 - i * 0.09, y = i * 0.42; g.add(box(w, 0.26, w), "#fff0e0", { p: [0, y + 0.13, 0] }); for (const s of [-1, 0, 1]) g.add(box(0.035, 0.26, 0.02), "#d8324e", { p: [s * w * 0.42, y + 0.13, w / 2 + 0.005], ink: false }); const r = new T.CylinderGeometry(w * 0.34, w * 0.98, 0.15, 4, 1); r.rotateY(PI / 4); g.add(r, "#6a4fc0", { p: [0, y + 0.33, 0], flat: true }); g.add(box(w * 1.38, 0.025, w * 1.38), "#ee3b52", { p: [0, y + 0.255, 0] }); } g.add(lathe([[0.05, 0], [0.016, 0.06], [0.014, 0.42], [0.001, 0.46]], 8), "#ffc62b", { p: [0, 1.66, 0] }); for (let i = 0; i < 4; i++) g.add(new T.TorusGeometry(0.045 - i * 0.006, 0.009, 4, 10), "#ffc62b", { p: [0, 1.76 + i * 0.07, 0], r: [PI / 2, 0, 0], ink: false }); g.pop();
    // cherry trunks
    for (const P of [[[-1.5, -1.62, -1.45], [-1.42, -0.9, -1.4], [-1.18, -0.3, -1.45], [-1.28, 0.3, -1.4], [-0.98, 0.72, -1.35]], [[-1.2, -0.34, -1.45], [-0.9, -0.02, -1.4], [-0.62, 0.25, -1.42]], [[1.75, -1.55, -1.7], [1.6, -0.8, -1.7], [1.72, -0.1, -1.7], [1.42, 0.5, -1.65], [1.18, 0.8, -1.6]]]) g.add(new T.TubeGeometry(curve(P), 12, P.length > 3 ? 0.075 : 0.04, 7, false), "#6a3f6e");
    inside.add(k.mesh(g)); }

  { // blossom: near crowns with a contour, a branch right at the arch and the pines on the hills
    const near = [[-1.38, 0.62, -1.4, 0.36], [-1.0, 0.94, -1.42, 0.30], [-1.62, 1.1, -1.5, 0.44], [-0.60, 0.40, -1.45, 0.2], [-0.82, 0.52, -1.35, 0.22], [-1.08, 0.40, -1.2, 0.24], [-0.66, 1.16, -1.5, 0.22], [-1.24, 1.32, -1.45, 0.3], [-1.62, 0.36, -1.25, 0.28], [-0.72, 0.84, -1.5, 0.22], [1.36, 0.75, -1.62, 0.3], [1.08, 0.98, -1.62, 0.26], [1.72, 0.95, -1.7, 0.4], [1.5, 1.35, -1.7, 0.36], [0.90, 1.26, -1.7, 0.2], [1.62, 0.36, -1.5, 0.26], [1.12, 0.66, -1.6, 0.2], [1.22, 1.5, -1.7, 0.24], [0.84, 0.98, -1.66, 0.15], [-0.42, 0.52, -1.5, 0.13]], list = near.map((p, i) => [...p, i % 3 ? "#ffc3d8" : "#ffd3e2"]);
    inside.add(k.mesh(puffs(list, [0, 0.2, -2.6], 0.30, "#ffc3d8", { grad: "#f07aa8", detail: 2, ink: true }), { ...PUFF, move: PUFF.move + " p.x += sin(uT * .8 + aX.y * 2.) * .02 * (aX.y + 1.);" })); }
  { const g = new Kit({ fx: true }); for (const [x, z, s, c] of [[-2.7, -5.0, 0.8], [-3.6, -4.9, 1.0], [2.2, -5.1, 0.72], [2.9, -5.0, 0.9], [3.8, -4.9, 1.0], [-0.12, -5.3, 0.42], [0.3, -5.35, 0.5], [1.2, -5.2, 0.55]]) { g.add(tube([[x + 0.05 * s, wy(z) - 0.05, z], [x - 0.12 * s, wy(z) + 0.4 * s, z], [x + 0.06 * s, wy(z) + 0.95 * s, z]], 0.035 * s, 6, 5), "#6a3f6e"); for (let i = 0; i < 3; i++) g.add(ball(1, 1), ["#4aa58e", "#58b98c", "#6cc98a"][i], { p: [x + (i - 1) * 0.16 * s, wy(z) + (0.32 + i * 0.3) * s, z], s: [0.42 * s * (1.1 - i * 0.2), 0.15 * s, 0.3 * s] }); } inside.add(k.mesh(g, { fx: true })); }

  const petals = (n, b, o) => { const g = new Kit({ fx: true }); for (let i = 0; i < n; i++) { const s = 0.03 + R() * 0.026; g.add(raw([-s, 0, 0, 0, -s * 0.62, 0, s, 0, 0, 0, s * 0.62, 0], [0, 1, 2, 0, 2, 3]), i % 3 ? "#ffb3cf" : "#ffe3ee", { glow: 0.55, fx: [mix(b[0], b[1], R()), R(), mix(b[2], b[3], R()), R()] }); } return k.mesh(g, { fx: true, side: T.DoubleSide, ...o }); };
  const fall = (y0, y1, grow) => `float a = fract(aX.y + uT * (.05 + .05 * aX.w)), q = uT * (1.4 + aX.w * 2.) + aX.w * 40., s = smoothstep(0., .05, a) * smoothstep(1., .95, a)${grow}; vec3 o = p * s; float cx = cos(q), sx = sin(q); o = vec3(o.x, o.y * cx, o.y * sx); o = vec3(o.x * cos(q * .7) - o.y * sin(q * .7), o.x * sin(q * .7) + o.y * cos(q * .7), o.z); p = o + vec3(aX.x + a * 1.1 + sin(q * .5) * .13, mix(${y0}, ${y1}, a), aX.z);`;
  inside.add(petals(90, [-2.6, 1.8, -4.6, -0.25], { move: fall("1.9", "-1.6", "") })); out.add(petals(46, [-2.5, 1.7, 0.3, 1.9], { out: true, move: fall("2.4", "-2.5", " * smoothstep(.2, .7, uOpen) * 1.35") }));

  // a carp jumps between the stones
  const carp = new T.Group(); { const g = new Kit({ fx: true, ink: true }); g.add(loft([ring(0.21, 0.02, -0.02, 0.02, 0, 9, 1), ring(0.17, 0.05, -0.05, 0.05, 0, 9, 1), ring(0.06, 0.07, -0.075, 0.075, 0, 9, 1), ring(-0.08, 0.05, -0.055, 0.055, 0, 9, 1), ring(-0.19, 0.016, -0.022, 0.022, 0, 9, 1)]), "#fff6ea", { fx: (x, y, z) => [z, y, x, 1] }); g.add(ext([[0, 0], [-0.13, 0.11], [-0.09, 0], [-0.13, -0.11]], 0.012), "#ff6a2a", { p: [0, 0, -0.17], r: [0, -PI / 2, 0], fx: [-0.24, 0, 0, 2] }); g.add(ext([[0.06, 0], [-0.07, 0], [-0.05, 0.07]], 0.01), "#ff6a2a", { p: [0, 0.06, 0], r: [0, -PI / 2, 0], fx: [0, 0, 0, 2] }); carp.add(k.mesh(g, { fx: true, move: "p.x += sin(uT * 13. + aX.x * 12.) * .035 * smoothstep(.1, -.25, aX.x);", paint: `if (vX.w < 1.5) { c = mix(c, ${G3("#ff6a2a")}, step(.12, sin(vX.x * 31. + .6) + vX.y * 9.)); c = mix(c, ${G3("#2a1a5e")}, step(length(vec2(vX.x - .15, vX.y - .02)), .014)); }` })); carp.scale.setScalar(1.15); inside.add(carp); }

  inside.add(k.sky(`vec2 s = d.xy / max(-d.z, .25); float y = s.y, x = s.x; c = mix(${G3("#ffe6c4")}, ${G3("#ffb9a8")}, smoothstep(-.12, .14, y)); c = mix(c, ${G3("#ff93b4")}, smoothstep(.12, .34, y)); c = mix(c, ${G3("#b47ae0")}, smoothstep(.34, .75, y));
    float r = length(s - vec2(-.095, .20)); c = mix(c, mix(c, vec3(1., .97, .86), .4), 1. - edge(r - .20)); c = mix(c, ${G3("#fffbe8")}, 1. - edge(r - .138));
    float m = x - .085, h = .245 - pow(abs(m), .78) * .52 + step(abs(m), .035) * .0; h = min(h, .205 + .008 * sin(m * 160.)); float sn = .098 + .028 * abs(fract(m * 11.) - .5) * 2. + .016 * sin(m * 61.); vec3 mt = mix(${G3("#7a66cf")}, ${G3("#9a86e6")}, step(m + (y - .2) * .35, .0)); mt = mix(mt, mix(${G3("#d8ccff")}, vec3(1.), step(m + (y - .2) * .35, .0)), step(sn, y)); mt = mix(mt, ${G3("#ffd0c4")}, smoothstep(.05, -.13, y)); c = mix(c, mt, step(y, h));
    float b = step(abs(y + .028 + .012 * sin(x * 4. + uT * .1)), .016) * step(.0, sin(x * 5. + 1. + uT * .06) + .5) + step(abs(y - .052), .011) * step(.35, sin(x * 6.5 - uT * .07 + 3.)); c = mix(c, ${G3("#fff3e2")}, clamp(b, 0., 1.) * .9);`, { head: NOISE }));

  /* the gate; x = 1: the part that rises when the pillars grow */
  const gate = new T.Group(); { const g = new Kit({ fx: true, ink: true }), RED = "#f2304a", BLACK = "#33206a", up1 = [1, 0, 0, 0], low = [0, 0, 0, 0], beam = (w, h, d, y, bend, tip, c) => { const n = 14, rings = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = u * w / 2, b = Math.abs(u) ** 2.6 * bend, t = 1 + Math.abs(u) ** 3 * tip; rings.push([[x, y + b - h / 2, d / 2], [x, y + b - h / 2, -d / 2], [x, y + b + h / 2 * t, -d / 2], [x, y + b + h / 2 * t, d / 2]]); } const q = loft(rings.reverse()); g.add(q, c, { fx: up1, flat: true }); };
    for (const s of [-1, 1]) { for (const [y0, y1, f0] of [[0.0, 1.95, 1]]) { const c = new T.CylinderGeometry(0.105, 0.125, y1 - y0, 18, 1); g.add(c, RED, { p: [s * 0.95, (y0 + y1) / 2, 0], r: [0, 0, s * 0.035], fx: (x, y) => [y > 0 ? f0 : 0, 0, 0, 0], gloss: 0.25 }); } g.add(cyl(0.155, 0.15, 0.24, 18), BLACK, { p: [s * 0.985, 0.12, 0], fx: low }); g.add(cyl(0.135, 0.135, 0.07, 18), BLACK, { p: [s * 0.918, 1.90, 0], fx: up1 }); g.add(box(0.07, 0.2, 0.2), BLACK, { p: [s * 1.13, 1.42, 0], fx: up1 }); }
    g.add(box(2.42, 0.135, 0.12), RED, { p: [0, 1.42, 0], fx: up1 }); beam(2.72, 0.13, 0.19, 1.985, 0.10, 0.1, RED); beam(3.02, 0.12, 0.27, 2.105, 0.13, 0.55, BLACK); g.add(box(0.2, 0.42, 0.1), RED, { p: [0, 1.71, 0], fx: up1 }); g.add(box(0.27, 0.36, 0.06), "#ffc62b", { p: [0, 1.71, 0.075], fx: up1 }); g.add(box(0.2, 0.29, 0.02), BLACK, { p: [0, 1.71, 0.11], fx: up1, ink: false }); g.add(ball(0.052, 1), "#fff6ea", { p: [0, 1.71, 0.118], s: [1, 1, 0.3], fx: up1, glow: 0.6, ink: false });
    // the rope with paper zigzags
    { const P = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1; P.push([u * 0.86, 1.33 - (1 - u * u) * 0.17, 0.14]); } g.add(tube(P, 0.034, 26, 7), "#ffd98a", { fx: up1 }); for (const u of [-0.72, -0.26, 0.26, 0.72]) { const x = u * 0.86, y = 1.30 - (1 - u * u) * 0.17; [[0, 0], [0.045, -0.07], [-0.005, -0.14], [0.04, -0.21]].forEach(([dx, dy], i) => g.add(box(0.075, 0.075, 0.012), "#ffffff", { p: [x + dx - 0.02, y + dy - 0.05, 0.15], r: [0, 0, i % 2 ? -0.25 : 0.25], fx: [1, i / 3, u, 1], glow: 0.35, ink: i % 3 === 0 })); } }
    gate.add(k.mesh(g, { out: true, fx: true, uniforms: GATE, vhead: "uniform vec4 uGate;", move: "p.y += aX.x * uGate.w; if (aX.w > .5) p.x += sin(uT * 2. + aX.z * 5.) * .035 * aX.y;" })); out.add(gate); }

  /* か な た び: one mesh, every letter has its own place and turn */
  const K4 = { uK: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uR: { value: [0, 1, 2, 3].map(() => new T.Vector3()) } };
  { const g = new Kit({ fx: true, ink: true }); KANA.forEach((path, i) => { const q = new T.ExtrudeGeometry(kanaShapes(path), { depth: 12, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 2.2, bevelOffset: -1, bevelSegments: 1, curveSegments: 2 }); q.translate(-51, -38, -6); g.add(q, (x, y, z, nx, ny, nz) => (nz > 0.9 ? "#ffffff" : nz > 0.3 ? "#ffd6e2" : "#f2304a"), { s: 0.01, fx: [i, 0, 0, 0] }); });
    out.add(k.mesh(g, { out: true, fx: true, uniforms: K4, vhead: "uniform vec4 uK[4]; uniform vec3 uR[4];", move: "{ int i = int(aX.x + .5); vec4 q = uK[i]; vec3 r = uR[i]; float c1 = cos(r.x), s1 = sin(r.x), c2 = cos(r.y), s2 = sin(r.y), c3 = cos(r.z), s3 = sin(r.z); mat3 m3 = mat3(c2, 0., -s2, 0., 1., 0., s2, 0., c2) * mat3(1., 0., 0., 0., c1, s1, 0., -s1, c1) * mat3(c3, s3, 0., -s3, c3, 0., 0., 0., 1.); p = m3 * p * q.w + q.xyz; n = m3 * n; }" })); }

  const IN = [[-0.465, 0.03], [-0.155, 0.0], [0.155, 0.0], [0.465, 0.03]], OUT = [[-0.98, 0.62, 0.95, -0.14], [-0.36, 0.08, 1.2, 0.10], [0.32, -0.42, 1.4, -0.08], [1.02, -0.92, 1.55, 0.12]];
  portal.update = (t, o) => {
    const e = step01(0, 0.85, o), z = mix(-2.3, 0.52, e), s = mix(0.74, 1.55, back(clamp(o * 1.12))) + over(o) * 0.35, foot = mix(wy(-2.3) + 0.02, -2.74, step01(0.35, 0.9, o)), tall = 0.94 * step01(0.3, 1, o); GATE.uGate.value.set(z, s, foot, tall); gate.position.set(0, foot, z); gate.scale.set(s, s, s);
    for (let i = 0; i < 4; i++) { const q = clamp((o - 0.16 - i * 0.09) / 0.57), a = step01(0, 1, q), b = back(q), f = Math.sin(q * PI), A = IN[i], B = OUT[i], p = K4.uK.value[i], r = K4.uR.value[i]; p.set(mix(A[0], B[0], b) , mix(-0.60 + A[1] + Math.sin(t * 1.4 + i * 0.8) * 0.02, B[1] + Math.sin(t * 1.5 + i * 1.1) * 0.035, a) + f * 0.35, mix(-2.22, B[2], a), mix(0.335, 0.80, b) + over(o) * 0.9); r.set(f * 1.1, mix(0, 0.12, a) + Math.sin(t * 1.1 + i) * 0.13 * a + f * 1.2, B[3] * a + Math.sin(t * 1.3 + i) * 0.03); }
    const j = (t + 2.35) % 4.2 / 1.5, u = clamp(j); carp.visible = j < 1; carp.position.set(mix(0.30, 0.92, u), wy(-1.0) - 0.22 + Math.sin(u * PI) * 0.72, -1.0); carp.rotation.set(-mix(1.15, -1.15, u), PI / 2 - 0.35, 0, "YXZ");
  };
  return k;
}

/* ==========================================================
   The portal
   ========================================================== */
const SCENES = { f1: sceneF1, weather: sceneWeather, cinema: sceneCinema, night: sceneNight, pong: scenePong, kana: sceneKana };
export const PORTALS = Object.keys(SCENES);

export function buildPortal(THREE, id) {
  T = THREE; const inside = new T.Group(), out = new T.Group(), p = { id, inside, out, update: () => {} }; inside.name = id + "-inside"; out.name = id + "-out";
  const look = (SCENES[id] || SCENES.kana || SCENES.f1)(p), move = p.update, scale = new T.Vector3(); let gate = null, laid = 0; p.look = look; p.materials = { inside: look.mats[0], out: look.mats[1] };

  /* t in seconds, open from 0 to 1; a spring may push it over 1, everything then swings a little too far. Nothing is allocated here. */
  p.update = (t, open = 0) => { look.U.uT.value = t; look.U.uOpen.value = open; for (let i = 0; i < 2; i++) { const g = i ? out : inside, s = look.side[i]; s.uInv.value.copy(g.matrixWorld).invert(); s.uInk.value = look.inkW * scale.setFromMatrixScale(g.matrixWorld).x; } move(t, open); };

  /* The fast way to cut the scene to the window: stencil. Call once, before the first frame, and add the result to the card next to `inside` and `out`.
     ref: 1…255, its own for every card; order: first of ten renderOrder numbers used by this card; geometry: another window shape in the plane z = 0. Needs { stencil: true } in the renderer. */
  p.useGate = (ref = 1, order = 10, geometry = new T.PlaneGeometry(WIN[0] * 2, WIN[1] * 2)) => {
    if (gate) return gate; const st = { stencilWrite: true, stencilRef: ref, colorWrite: false, transparent: true, blending: T.NoBlending }, far = "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .999999; }", near = "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader = "void main() { gl_FragColor = vec4(0.); }";
    const mk = (vertexShader, o, n) => { const m = new T.Mesh(geometry, new T.ShaderMaterial({ vertexShader, fragmentShader, ...st, ...o })); m.renderOrder = order + n; m.frustumCulled = false; gate.add(m); }; gate = new T.Group(); gate.name = id + "-gate";
    mk(near, { stencilZPass: T.ReplaceStencilOp, depthWrite: false }, 0); mk(far, { stencilFunc: T.EqualStencilFunc, depthFunc: T.AlwaysDepth }, 0.5); mk(near, { stencilFunc: T.EqualStencilFunc }, 8);
    for (const m of look.mats[0]) { delete m.defines.CLIP; m.stencilWrite = true; m.stencilRef = ref; m.stencilFunc = T.EqualStencilFunc; } for (const m of [...look.mats[0], ...look.mats[1]]) m.transparent = true; // one sorted list for everything, see NOTES
    lay(order); return gate;
  };
  const lay = (order) => { inside.traverse((m) => { if (m.isMesh) m.renderOrder += order - laid; }); out.traverse((m) => { if (m.isMesh) m.renderOrder += order - laid + 4; }); laid = order; };
  p.dispose = () => { look.geos.forEach((g) => g.dispose()); [...look.mats[0], ...look.mats[1]].forEach((m) => m.dispose()); look.tex.forEach((x) => x.dispose()); if (gate) gate.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); [inside, out, gate].forEach((g) => g && g.removeFromParent()); };
  return p;
}
