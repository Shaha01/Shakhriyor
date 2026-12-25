/* ==========================================================
   SUMMON: everything around the floor. The sky with the sun and the moon that covers it, cartoon clouds,
   domes and minarets on the horizon, the star in the middle of the floor, the card frame.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, share, SKY, FOG, SHADE } from "./shaders.js?v=002156b0";

const PI = Math.PI, TAU = PI * 2, rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, hex = (c) => { const q = parseInt(c.slice(1), 16); return [(q >> 16) / 255, ((q >> 8) & 255) / 255, (q & 255) / 255]; };

/* ---------- merging of simple shapes, colour in the vertices ---------- */
export function bag() {
  const pos = [], nor = [], col = [], idx = [], loc = []; const v = new T.Vector3(), n3 = new T.Matrix3();
  return {
    add(g, c, m, round) { const p = g.attributes.position, n = g.attributes.normal, o = pos.length / 3, k = typeof c === "string" ? hex(c) : c; if (m) n3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); loc.push(round ? g.attributes.uv.getX(i) * round : v.x, v.y); if (m) v.applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); const q = typeof k === "function" ? hex(k(p.getX(i), p.getY(i), p.getZ(i))) : k; col.push(...q); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) idx.push(i + o); g.dispose(); return this; },
    geo() { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setAttribute("aQ", new T.Float32BufferAttribute(loc, 2)); g.setIndex(idx); return g; },
  };
}
const M4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(sx, sy, sz));

/* ---------- the sky ---------- */
const SKY_VS = "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }";
const SKY_FS = `${SKY} uniform float uMoon; varying vec3 vD; float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
void main() { vec3 d = normalize(vD), c = skyCol(d); vec3 rx = normalize(cross(vec3(0., 1., 0.), uSun)), uy = cross(uSun, rx); vec2 q = vec2(dot(d, rx), dot(d, uy)) / .062; float r = dot(d, uSun) > 0. ? length(q) : 99., an = atan(q.y, q.x);
  float disc = 1. - smoothstep(.97, 1.03, r); vec2 mq = q - vec2(uMoon * 2.6, uMoon * 1.1); float mr = dot(d, uSun) > 0. ? length(mq) : 99., moon = 1. - smoothstep(1.03, 1.08, mr);
  c = mix(c, vec3(1., .985, .90), disc * (1. - moon)); float a = 0.; if (r < 8.) c += vec3(1., .95, .75) * exp(-max(r - 1., 0.) * 1.5) * .42 * (1. - uEcl) * (1. - moon);
  if (uEcl > .001) {
  // the corona: long uneven rays, they turn slowly
  float ray = n1(an * 3.2 + 10. + uTime * .05) * .6 + n1(an * 9. + 40. - uTime * .07) * .4, f = max(r - 1.03, 0.); float cor = exp(-f * mix(2.6, .72, ray * ray)) * smoothstep(1.0, 1.06, r); float on = smoothstep(.45, 1., uEcl); c += (vec3(1., .80, .42) * cor * 1.35 + vec3(1., .95, .8) * exp(-f * 9.) * 1.2 * step(1.03, r)) * on; a += on * cor * .8;
  } c = mix(c, vec3(.012, .022, .085), moon * max(disc, smoothstep(.35, .95, uEcl))); if (r < 1.) a += .5 * (1. - moon) * (1. - uEcl * .4);
  // stars of the short night
  if (uEcl > .001) { vec2 g = d.xz / (abs(d.y) + .35) * 26., id = floor(g); float s = h1(id.x * 17.3 + id.y * 131.7), sz = h1(s * 77.); vec2 o = fract(g) - .5 - (vec2(h1(s * 13.), h1(s * 29.)) - .5) * .6; c += vec3(.95, .97, 1.) * step(.80, s) * smoothstep(.10 * sz + .03, 0., length(o)) * uEcl * uEcl * smoothstep(.04, .3, d.y) * step(1.2, r); }
  gl_FragColor = vec4(c, a); }`;

/* ---------- toon shapes far away: buildings ---------- */
const FAR_VS = "attribute vec3 color; attribute vec2 aQ; varying vec2 vQ; varying vec3 vC, vN, vP; void main() { vQ = aQ; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vC = color; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }";
const FAR_FS = `uniform float uEcl; varying vec2 vQ; varying vec3 vC, vN, vP; float dia(vec2 q) { q = abs(fract(q) - .5); return q.x + q.y; }
void main() { vec3 n = normalize(vN), d = vP - cameraPosition, b = vC; float D = length(d), tile = step(b.r * 1.9, b.b), px = fwidth(vQ.y) + fwidth(vQ.x); vec2 q = vQ * vec2(.42, .30); float fade = 1. - smoothstep(.10, .34, px * .4), p = dia(q); // glazed brickwork: lozenges in lozenges
  b = mix(b, vec3(.97, .96, .88), tile * fade * (smoothstep(.055, .03, abs(p - .40)) * .75 + smoothstep(.12, .09, p) * .85)); b *= 1. - (1. - tile) * fade * .10 * step(.93, fract(vQ.y * .8));
  float l = step(.06, dot(n, normalize(vec3(.62, .42, .55)))); vec3 c = b * mix(vec3(.56, .70, .98), vec3(1.05, 1.01, .93), l); float rim = pow(1. - abs(dot(n, normalize(d))), 3.); c += vec3(.25, .3, .25) * rim * l; c = mix(c, vec3(.035, .075, .22) + vec3(.5, .22, .03) * rim, uEcl * .93);
  float k = .10 + .62 * smoothstep(105., 260., D) + .42 * exp(-vP.y * .16); vec3 h = mix(vec3(.74, .935, .94), vec3(.40, .20, .11), uEcl); gl_FragColor = vec4(mix(c, h, clamp(k, 0., .94)), 0.); }`;

function skyline() {
  const b = bag(), wall = "#efdcb4", shade = "#d9bd8a", tq = "#16b3ba", cob = "#1f55c8", white = "#f7f2e2", gold = "#ffca45", dark = "#23498c";
  const lathe = (pts, n) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n), box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const onion = (r, h) => Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = t * PI / 2; return [Math.max(0.001, r * Math.pow(Math.cos(a), 0.72) * (1 + 0.10 * Math.sin(t * PI * 1.25))), h * Math.sin(a) ** 0.92 + 0.0001 * i]; });
  function dome(m, r, hd, hb, c) { const ribs = 32, g = lathe(onion(r, r * 1.22), ribs * 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.045 * Math.abs(Math.sin(a * ribs / 2)); p.setXYZ(i, x * k, p.getY(i), z * k); } g.computeVertexNormals(); b.add(lathe([[r * 0.97, 0], [r * 0.97, hb]], 40), wall, m); b.add(lathe([[r * 0.93, hb], [r * 0.93, hb + hd]], 40), cob, m, r * 6.2); b.add(lathe([[r * 1.0, hb + hd * 0.86], [r * 1.05, hb + hd * 0.94], [r * 1.0, hb + hd]], 40), white, m); g.translate(0, hb + hd, 0); b.add(g, c, m, r * 5); const s = new T.CylinderGeometry(0.05 * r, 0.05 * r, 0.42 * r, 8); s.translate(0, hb + hd + r * 1.36, 0); b.add(s, gold, m); const q = new T.SphereGeometry(0.10 * r, 10, 8); q.translate(0, hb + hd + r * 1.42, 0); b.add(q, gold, m); }
  function minaret(m, r, h) { b.add(lathe([[r * 1.15, 0], [r * 0.82, h * 0.84]], 20), wall, m); for (const k of [0.2, 0.42, 0.62]) b.add(lathe([[r * (1.17 - 0.33 * k / 0.84), h * k], [r * (1.17 - 0.33 * (k + 0.06) / 0.84), h * (k + 0.06)]], 20), tq, m); b.add(lathe([[r * 0.82, h * 0.84], [r * 1.35, h * 0.89], [r * 1.35, h * 0.91], [r * 0.7, h * 0.915], [r * 0.7, h * 0.975], [r * 1.0, h * 0.98]], 20), shade, m); b.add(lathe([[r * 0.95, h * 0.975], [r * 0.9, h], [r * 0.55, h * 1.035], [0.001, h * 1.07]], 20), tq, m); }
  const arch = (w, h, n = 14) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h * 0.62); for (let i = 1; i <= n; i++) { const t = i / n; s.lineTo(-w * Math.sqrt(1 - t * t) * (1 - t * 0.25), h * (0.62 + 0.38 * t)); } for (let i = n - 1; i >= 0; i--) { const t = i / n; s.lineTo(w * Math.sqrt(1 - t * t) * (1 - t * 0.25), h * (0.62 + 0.38 * t)); } s.lineTo(w, 0); return s; };
  function portal(m, w, h, d) { const f = box(w, h, d); f.translate(0, h / 2, 0); b.add(f, wall, m); const z = d / 2 + 0.02, put = (s, c, zz) => { const g = new T.ShapeGeometry(s, 4); g.translate(0, 0, zz); b.add(g, c, m); }; const fr = new T.PlaneGeometry(w * 0.90, h * 0.93); fr.translate(0, h * 0.48, z); b.add(fr, cob, m); const f2 = new T.PlaneGeometry(w * 0.80, h * 0.87); f2.translate(0, h * 0.455, z + 0.02); b.add(f2, tq, m); put(arch(w * 0.345, h * 0.80), white, z + 0.04); put(arch(w * 0.315, h * 0.765), dark, z + 0.06); put(arch(w * 0.13, h * 0.36), "#0d2a63", z + 0.08); }
  function wing(m, w, h, n) { const f = box(w, h, 6); f.translate(0, h / 2, 0); b.add(f, wall, m); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const g = new T.ShapeGeometry(arch(w / n * 0.32, h * 0.38), 3); g.translate((i + 0.5) / n * w - w / 2, h * (0.06 + k * 0.48), 3.03); b.add(g, k ? cob : dark, m); } const t = new T.PlaneGeometry(w, h * 0.05); t.translate(0, h * 0.965, 3.04); b.add(t, tq, m); }
  const at = (deg, r, turn = 0) => { const a = deg * PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r, -a + turn]; }, G = (deg, r, turn, dx = 0) => { const [x, z, ry] = at(deg, r, turn); return M4(x + Math.cos(ry) * dx, 0, z - Math.sin(ry) * dx, ry); };
  // the big ensemble stands to the right of the card, low roofs in the haze on the left, where the texts are
  const E = 19.5, D = 122; portal(G(E, D, 0), 24, 34, 9); wing(G(E, D + 2, 0, 27), 30, 17, 6); wing(G(E, D + 2, 0, -21), 18, 17, 4); minaret(G(E, D, 0, 45), 2.4, 42); minaret(G(E, D, 0, -32), 2.4, 42); dome(G(E, D + 24, 0, 26), 10, 8, 16, tq); dome(G(E, D + 24, 0, -20), 10, 8, 16, tq);
  dome(G(-9, 205, 0), 13, 9, 11, tq); wing(G(-9, 190, 0), 60, 10, 11); minaret(G(-21, 176, 0), 2.8, 36); dome(G(-29, 232, 0), 15, 10, 12, "#2a7fd0"); wing(G(-30, 214, 0), 90, 10, 15); minaret(G(-43, 180, 0), 2.8, 38); dome(G(-50, 190, 0), 14, 9, 12, tq); portal(G(-60, 165, 0), 22, 28, 8); wing(G(-60, 168, 0), 90, 11, 14); minaret(G(-74, 160, 0), 2.6, 36);
  dome(G(48, 190, 0), 14, 9, 13, "#2a7fd0"); wing(G(50, 178, 0), 80, 11, 12); minaret(G(60, 165, 0), 2.6, 38); dome(G(74, 170, 0), 13, 9, 13, tq); wing(G(3, 230, 0), 60, 8, 9);
  return b.geo();
}

/* ---------- clouds: heaps of balls with two tones ---------- */
function clouds(low) {
  const q = rnd(77), list = [], heap = (deg, r, y, w, h, n) => { const a = deg * PI / 180, cx = Math.sin(a), cz = -Math.cos(a); for (let i = 0; i < n; i++) { const t = q() * 2 - 1, up = (1 - t * t) * h, k = q(), x = t * w, yy = y + up * k * (0.55 + 0.45 * q()), s = h < 25 ? (0.34 + 0.52 * (1 - Math.abs(t)) + q() * 0.12) * h : (0.11 + 0.17 * (1 - Math.abs(t)) * (1 - k * 0.5) + q() * 0.09) * h * 1.12 + 3; list.push([cx * r - cz * x + cx * (q() - 0.5) * 24, yy, cz * r + cx * x + cz * (q() - 0.5) * 24, s, y - h * 0.08]); } };
  heap(-50, 430, 16, 96, 62, 70); heap(-23, 470, 10, 74, 34, 46); heap(7, 470, 12, 66, 52, 50); heap(33, 430, 20, 112, 122, 104); heap(-78, 420, 20, 100, 84, 60); heap(74, 420, 22, 96, 92, 60); heap(-12, 480, 128, 40, 17, 22); heap(17, 440, 196, 46, 20, 22); heap(-36, 460, 176, 27, 13, 16);
  const base = new T.IcosahedronGeometry(1, 3), g = new T.InstancedBufferGeometry(), pt = base.attributes.position, seen = new Map(), P = [], ix = []; for (let i = 0; i < pt.count; i++) { const k = [pt.getX(i), pt.getY(i), pt.getZ(i)].map((v) => v.toFixed(4)).join(); if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(pt.getX(i), pt.getY(i), pt.getZ(i)); } ix.push(seen.get(k)); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const a = new Float32Array(list.length * 4), f = new Float32Array(list.length); list.forEach((l, i) => { a.set(l.slice(0, 4), i * 4); f[i] = l[4]; }); g.setAttribute("aB", new T.InstancedBufferAttribute(a, 4)); g.setAttribute("aY", new T.InstancedBufferAttribute(f, 1)); g.instanceCount = list.length;
  const m = new T.ShaderMaterial({ uniforms: share("uEcl", "uTime", "uSun"), vertexShader: "attribute vec4 aB; attribute float aY; varying vec3 vN, vP; varying float vY; void main() { vN = position; vec3 p = position * aB.w; p.y = max(p.y, aY - aB.y); vP = p + aB.xyz; vP.x += sin(aB.x) * 2.; vY = vP.y - aY; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }",
    fragmentShader: "uniform float uEcl; uniform vec3 uSun; varying vec3 vN, vP; varying float vY; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float l = dot(n, normalize(vec3(.42, .80, .30))), up = smoothstep(0., 70., vY); vec3 c = mix(vec3(.62, .855, .955), vec3(.80, .945, .985), step(.02, l)); c = mix(c, vec3(1., 1., .985), step(.34, l)); float rim = pow(1. - max(dot(n, v), 0.), 2.); vec3 e = mix(vec3(.05, .09, .25), vec3(.09, .14, .34), step(.34, l)) + vec3(1., .5, .12) * exp(-vP.y * .022) * (.22 + .3 * rim); c = mix(c, e, uEcl); vec3 h = mix(vec3(.80, .955, .94), vec3(.55, .28, .12), uEcl); c = mix(h, c, .30 + .66 * up); gl_FragColor = vec4(c, 0.); }" });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -11.5; o.name = "clouds"; return o;
}

/* ---------- the star in the middle ---------- */
function heart() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), star = (n, a, b, f, rot = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i * PI / n + rot, r = (i & 1 ? b : a) * 256; g.lineTo(256 + r * Math.sin(t), 256 - r * Math.cos(t)); } g.closePath(); g.fillStyle = f; g.fill(); }, disc = (r, f) => { g.beginPath(); g.arc(256, 256, r * 256, 0, TAU); g.fillStyle = f; g.fill(); };
  // blue channel of the page: turquoise, cobalt, white; pure yellow means gold leaf
  disc(1, "#ffff00"); disc(0.93, "#0b2f9c"); star(16, 0.91, 0.72, "#f6f3e4"); star(16, 0.87, 0.69, "#0c9fb0"); disc(0.665, "#ffff00"); disc(0.635, "#1147c4"); star(8, 0.62, 0.44, "#f6f3e4"); star(8, 0.585, 0.415, "#19c3c4"); star(8, 0.43, 0.33, "#071d66", PI / 8); star(8, 0.37, 0.27, "#ffff00"); disc(0.15, "#0b2f9c"); star(8, 0.12, 0.08, "#f6f3e4");
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; const G = new T.CylinderGeometry(1.62, 1.66, 0.14, 64);
  const m = new T.ShaderMaterial({ uniforms: { ...share("uTime", "uEcl", "uSun", "uShade", "tShade", "uCard", "uCardS", "uPillarSh", "uGold"), tMap: { value: t } }, vertexShader: "varying vec3 vP, vN; void main() { vN = normal; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }",
    fragmentShader: `${SKY}${FOG}${SHADE} uniform sampler2D tMap; uniform float uGold; varying vec3 vP, vN; void main() { vec3 N = normalize(vN), V = normalize(vP - cameraPosition), R = reflect(V, N), sky = skyCol(R); vec4 t = texture2D(tMap, vP.xz / 3.24 * vec2(1., -1.) + .5); float au = smoothstep(.55, .75, min(t.r, t.g) - t.b), s = lit(vP) * (1. - uEcl), nl = max(dot(N, uSun), 0.), sp = max(dot(R, uSun), 0.); if (N.y < .5) { au = 1.; } vec3 amb = vec3(.74, .90, 1.) * mix(1., .16, uEcl); vec3 c = t.rgb * (amb * .6 + vec3(1.02, .95, .80) * nl * s * .86); c = mix(c, sky, .07); vec3 G = vec3(1., .735, .165) * (.42 + .5 * dot(sky, vec3(.35, .45, .2)) + .42 * nl * s); G = mix(G, vec3(1., .70, .17) * 1.05, uEcl); c = mix(c, G, au); c += vec3(1., .96, .8) * (pow(sp, 300.) * 2. + pow(sp, 20.) * .2) * s; c = mix(c, vec3(1., .93, .70), uGold * .85); gl_FragColor = vec4(haze(c, vP), uGold * .5 + uEcl * au * .25); }` });
  const o = new T.Mesh(G, m); o.position.y = 0.02; o.renderOrder = -8.5; o.name = "heart"; return o;
}

/* ---------- the shadow of an arcade that stands outside the picture ---------- */
export function shadeMap() {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d"), K = 1024 / 40; g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 1024); g.setTransform(K, 0, 0, K, 26 * K, 16 * K); g.fillStyle = "#fff"; // now in world units: x, z
  g.beginPath(); g.moveTo(-60, -40); g.lineTo(-7.0, -40); g.lineTo(-12.2, 60); g.lineTo(-60, 60); g.fill();
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export function buildWorld({ low }) {
  const g = new T.Group(), sky = new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: share("uTime", "uEcl", "uSun", "uMoon"), vertexShader: SKY_VS, fragmentShader: SKY_FS })); sky.frustumCulled = false; sky.renderOrder = -8; sky.name = "sky";
  const far = new T.Mesh(skyline(), new T.ShaderMaterial({ uniforms: share("uEcl", "uTime", "uSun"), vertexShader: FAR_VS, fragmentShader: FAR_FS, side: T.DoubleSide })); far.renderOrder = -9.5; far.name = "far"; const cl = clouds(low), mid = heart(); U.tShade.value = shadeMap(); g.add(sky, far, cl, mid);
  return { g, sky, far, clouds: cl, heart: mid };
}
