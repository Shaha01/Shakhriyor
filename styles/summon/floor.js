/* ==========================================================
   SUMMON: the floor. 10 680 real tiles in 89 rings of 120: every tile is a lozenge a little bigger than its inner neighbour,
   like on the inside of a dome. They turn to their golden side under a stroke, rise in rings and fold into a pillar.
   All the movement happens in the vertex shader; the processor only says which tile was touched and when.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, share, SKY, MIRROR, FOG, SHADE } from "./shaders.js?v=002156b0";

export const R = 10, M = 120, R0 = 1.7, S = 0.0405, J = 89; // radius of the circle, tiles in a ring, the first ring, step of the rings, number of rings
const PI = Math.PI, TAU = PI * 2, hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const JR = Math.round(Math.log(R / R0) / S), P0 = Math.round(Math.log(3.1 / R0) / S), PN = 29; // the ring on the rim, the first ring that joins the pillar and how many of them do
export const ringOf = (r) => Math.log(r / R0) / S;

/* ---------- glazes ---------- */
const PAL = ["#0b2f9c", "#1147c4", "#0c9fb0", "#19c3c4", "#6fe0d4", "#f6f3e4", "#071d66", "#0a7f9c"].map((c) => { const q = parseInt(c.slice(1), 16); return new T.Vector3((q >> 16) / 255, ((q >> 8) & 255) / 255, (q & 255) / 255); });
/* the ornament for N rays: nested stepped stars, as in glazed brickwork. Returns the glaze and the drawing of a tile */
function glaze(j, h, N) { // h: the half-step index of the tile in its ring, 0..240
  const P = 240 / N, half = P / 2; let a = ((h % P) + P) % P; a = Math.min(a, P - a); const inR = JR - j, q = Math.max(5, Math.round(half * 0.62));
  if (inR <= 1 && inR >= -4) { const b = inR + 4; return b === 0 || b === 5 ? [6, 0] : b === 1 || b === 4 ? [5, 0] : (h >> 1) % 5 === 0 ? [5, 1] : [0, (h >> 1) % 5 === 2 ? 2 : 3]; } // the border of the circle
  const up = j + a, dn = j - a, m = (x, k) => ((x % k) + k) % k;
  if (inR > 1) { // inside
    const L = 2 * q, u = m(up, L), d = m(dn, L); if (u === 0 || d === 0) return [5, u === 0 && d === 0 ? 1 : 0]; if (u === 1 || d === 1 || u === L - 1 || d === L - 1) return [0, 0];
    const cell = (Math.floor(up / L) + Math.floor(dn / L)) & 1, c = Math.min(u, L - u, d, L - d); return cell ? [c % 3 === 2 ? 3 : 2, c % 3 === 2 ? 1 : 3] : [c % 3 === 2 ? 4 : 1, c % 3 === 2 ? 1 : 2];
  }
  const L = 16, u = m(up, L), d = m(dn, L); if (u === 0 || d === 0) return [4, u === 0 && d === 0 ? 1 : 0]; const cell = (Math.floor(up / L) + Math.floor(dn / L)) & 1, c = Math.min(u, L - u, d, L - d); return cell ? [c === 4 ? 3 : 2, c === 4 ? 1 : c & 1 ? 3 : 0] : [c === 4 ? 2 : c > 5 ? 1 : 7, c === 4 ? 1 : c & 1 ? 0 : 2];
}
/* four small drawings for the tiles: nothing, a star, a flower, lines */
function drawings() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = "#fff"; g.lineJoin = "round";
  const at = (x, y, fn) => { g.save(); g.translate(x, y); g.beginPath(); fn(); g.restore(); }, star = (n, a, b) => { for (let i = 0; i <= n * 2; i++) { const t = i * PI / n, r = i & 1 ? b : a; g.lineTo(r * Math.sin(t), -r * Math.cos(t)); } };
  at(384, 128, () => { star(8, 62, 40); g.fill(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#000"; g.fillRect(-128, -128, 256, 256); });
  g.fillStyle = "#fff"; at(128, 384, () => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(30, -26, 24, -62, 0, i & 1 ? -58 : -78); g.bezierCurveTo(-24, -62, -30, -26, 0, -10); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); });
  at(384, 384, () => { g.lineWidth = 9; for (const k of [0.62, 0.34]) { g.beginPath(); g.moveTo(0, -128 * k); g.lineTo(128 * k, 0); g.lineTo(0, 128 * k); g.lineTo(-128 * k, 0); g.closePath(); g.stroke(); } });
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}

/* ---------- one tile: a face and four sides. The other face is never seen: the shader turns the drawn one to the camera. The bevels are only light, thin triangles cost too much ---------- */
function tileGeo(rings) {
  const C = [[1, 0], [0, 1], [-1, 0], [0, -1]], pos = [], nor = [], idx = [], quad = (a, b, c, d, n) => { const k = pos.length / 3; for (const p of [a, b, c, d]) pos.push(...p); for (let i = 0; i < 4; i++) nor.push(...n); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const at = (i, k, h) => [C[i & 3][0] * k, C[i & 3][1] * k, h], side = (i, up) => { const x = (C[i & 3][0] + C[(i + 1) & 3][0]), z = (C[i & 3][1] + C[(i + 1) & 3][1]); return [x, up, z]; };
  quad(at(0, 1, 1), at(1, 1, 1), at(2, 1, 1), at(3, 1, 1), [0, 1, 0]); for (let i = 0; i < 4; i++) quad(at(i, 1, 1), at(i, 1, -1), at(i + 1, 1, -1), at(i + 1, 1, 1), side(i, 0));
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.instanceCount = M * rings; return g;
}

const TILE_VS = /* glsl */ `
#define PI 3.14159265
uniform sampler2D tAt, tCol; uniform vec3 uPal[8]; uniform float uTime, uDraw, uGuest, uGauge, uSwap, uFold, uLay, uSpin, uPil, uOut, uWave, uWaveA; uniform vec4 uPt;
flat varying vec3 vBase, vPaint; flat varying vec4 vInfo; flat varying vec3 vBx, vBz; varying vec2 vQ; varying vec3 vN, vP; varying float vFace, vHot;
float hs(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
float spring(float k) { return k <= 0. ? 0. : k >= 1. ? 1. : 1. - exp(-5.5 * k) * cos(k * 9.4) * (1. - k); }
void main() {
  int M = 120, id = gl_InstanceID, j = id / M, i = id - j * M; vec4 at = texelFetch(tAt, ivec2(i, j), 0), cl = texelFetch(tCol, ivec2(i, j), 0) * 255.; float fj = float(j), rnd = cl.a / 255., rnd2 = hs(float(id));
  float r = ${R0.toFixed(4)} * exp(${S.toFixed(5)} * fj), th = (float(i) + .5 * float(j & 1)) * PI / 60., e = exp(${S.toFixed(5)}), gap = .955;
  float w = r * sin(PI / 120.) * gap, lo = r * (e - 1.) * gap, li = r * (1. - 1. / e) * gap, h = .030 + w * .20;
  // who is golden: the drawn circle by its progress, the stroke of the guest by the time of the touch, the rim by the progress of the drawing
  float hot = 0., f1 = clamp((uDraw * 1.045 - at.r) * 26., 0., 1.), age = uTime - at.g, f2 = clamp(age / .62, 0., 1.) * step(0., at.g) * clamp(uGuest * 2.2 - r * .08, 0., 1.), f3 = clamp((uGauge * 1.12 - at.b) * 9., 0., 1.);
  float f = max(max(f1, f2), f3), flip = spring(f), hop = sin(PI * clamp(f, 0., 1.)); hot = max(hop, (1. - clamp(age / 1.6, 0., 1.)) * step(0., at.g));
  // the ornament changes: every tile makes one full turn and comes back with another glaze
  float sw = clamp(uSwap * 3.6 - r / 26. - rnd * .12, 0., 1.), al = PI * flip + 2. * PI * sw * sw * (3. - 2. * sw) * step(.5, abs(cl.r - cl.g)); vec3 base = uPal[int((sw > .5 ? cl.g : cl.r) + .5)]; float hopS = sin(PI * sw) * step(.5, abs(cl.r - cl.g));
  float y = max(hop, hopS) * max(lo, li) * 1.25 + flip * .02 + (rnd - .5) * .012;
  // rings that run over the floor, the pointer that lifts the tiles, the first laying of the floor
  float wv = 0., dw = 0.; if (uWaveA > .001) for (int k = 0; k < 3; k++) { float q = (r - uWave + float(k) * 2.4) / .95, g = exp(-q * q) * (1. - float(k) * .25); wv += g; dw += -2. * q * g; } wv *= smoothstep(13.6, 10., r); dw *= smoothstep(13.6, 10., r); y += wv * uWaveA * (.8 + .4 * rnd2); al += dw * uWaveA * .20;
  float a2 = mod(th + 32. * PI, 2. * uFold); a2 = min(a2, 2. * uFold - a2); vec2 pf = vec2(r * sin(a2), r * cos(a2)); float pd = length(pf - uPt.xy), lift = exp(-pd * pd / (uPt.w * uPt.w)) * uPt.z; y += lift * (.22 + w * .5); al += lift * .32 * (rnd - .3); hot = max(hot, lift * .55);
  float ly = clamp(uLay * 2.6 - r * .022 - rnd * .18, 0., 1.), le = 1. - ly; y += le * le * (7. + rnd * 6.); al += le * le * 5. * (rnd - .2);
  float ang = th, rad = r, sc = 1.;
  // the pillar: rings 15..43 climb on each other, three tiles of a ring become three floors
  float pj = fj - ${P0}.; if (uPil > .001 && pj >= 0. && pj < ${PN}.) {
    float sub = float(i % 3), row = pj * 3. + sub, col = floor(float(i) / 3.), rn = row / ${PN * 3}.; float in1 = clamp((uPil * 1.55 - rn * .95 - rnd * .10) / .5, 0., 1.), out1 = clamp((uOut * 1.7 - rnd * .45 - (1. - rn) * .22) / .9, 0., 1.); in1 = in1 * in1 * (3. - 2. * in1); out1 = 1. - pow(1. - out1, 2.2);
    float k = in1 * (1. - out1), rho = 2.2 + .06 * sin(uTime * 3. + row * .4) + (1. - in1) * 1.2, yp = .3 + row * .262, wp = rho * .0785; ang = mix(th, (col + .5 * mod(row, 2.)) * PI / 20. + uSpin * (1. + rn * .15), k > 0. ? (out1 > 0. ? 1. : in1) : 0.); if (out1 > 0.) ang = mix(ang, th, out1);
    rad = mix(r, rho, k); y = mix(y, yp, out1 > 0. ? (1. - out1) * (1. - out1) * (1. + out1 * 1.2) : k) + sin(PI * in1) * (1. - rn) * 1.5 * step(out1, 0.); al = mix(al, 1.5 * PI, k) + (out1 > 0. ? (out1 - out1 * out1) * 9. * (rnd - .5) : 0.); sc = mix(1., wp / w, k); float ll = mix(1., .262 / (lo * sc), k); lo *= ll; li *= ll; hot = max(hot, k * .7);
  }
  vec3 er = vec3(sin(ang), 0., -cos(ang)), et = vec3(cos(ang), 0., sin(ang)), up = vec3(0., 1., 0.); float ca = cos(al), sa = sin(al); vec3 Y = up * ca + er * sa, Z = er * ca - up * sa;
  // the half that looks at the camera: the tile is the same from both sides, only the glaze differs
  float eye = dot(Y, cameraPosition - er * rad - up * y) < 0. ? -1. : 1.; vec3 at0 = vec3(position.x, position.yz * eye), no0 = vec3(normal.x, normal.yz * eye);
  vec3 jig = vec3(rnd - .5, 0., rnd2 - .5) * .075; float wx = at0.x * w * sc, wz = (at0.y > 0. ? lo : li) * at0.y * sc, wy = at0.z * h * mix(1., sc, .5);
  vec3 p = er * rad + up * (y - h * .5) + et * wx + Z * wz + Y * wy; vec2 nn = normalize(vec2(no0.x / w, no0.z / lo) + 1e-6); vec3 nl = abs(no0.y) > 1.3 || dot(no0.xz, no0.xz) < .01 ? vec3(0., no0.y, 0.) : normalize(vec3(nn.x, no0.y, nn.y)); nl = normalize(nl + jig * abs(nl.y));
  vec2 bv = normalize(vec2(1. / w, 1. / lo)); vBx = et * bv.x; vBz = Z * bv.y; vN = et * nl.x + Y * nl.y + Z * nl.z; vP = p; vQ = at0.xy; vFace = at0.z; vHot = hot; vBase = base * (.90 + .20 * rnd2); vPaint = cl.b > 2.5 ? base * .55 : uPal[5]; vInfo = vec4(cl.b, rnd, dot(no0.xz, no0.xz) < .01 ? 1. : 0., rnd2); if (cl.b < .5) vPaint = base; else if (base.r > .8) vPaint = uPal[1];
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const TILE_FS = /* glsl */ `
uniform float uTime, uEcl; uniform vec3 uSun;${MIRROR}${FOG}${SHADE}
uniform sampler2D tDraw; uniform float uGold; flat varying vec3 vBase, vPaint; flat varying vec4 vInfo; flat varying vec3 vBx, vBz; varying vec2 vQ; varying vec3 vN, vP; varying float vFace, vHot;
void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition), L = uSun; float edge = abs(vQ.x) + abs(vQ.y), fw = min(fwidth(edge), .3), bev = vInfo.z * smoothstep(.85 - fw, .85 + fw, edge); N = normalize(mix(N, normalize(N * 1.15 + vBx * sign(vQ.x) + vBz * sign(vQ.y)), bev)); float s = lit(vP) * (1. - uEcl), nl = max(dot(N, L), 0.), m = vInfo.x; vec2 uv = (vec2(mod(m, 2.), 1. - floor(m * .5)) + (vQ * .5 + .5)) * .5; float d = texture2D(tDraw, uv).r * (1. - bev);
  vec3 R = reflect(V, N); float sp = max(dot(R, L), 0.), fc = max(dot(-V, N), 0.), F = p5(1. - fc), sq = p16(sp), day = 1. - uEcl; vec3 sky = skyLite(abs(R.y), sp), c;
  float sh = 1. - s * day; vec3 amb = mix(vec3(.36, .50, .74), vec3(.74, .90, 1.02), N.y * .5 + .5) * mix(1., .16, uEcl) * mix(vec3(1.), vec3(.50, .62, .92), sh * day), sun = vec3(1.10, 1.0, .80) * nl * s;
  if (vFace > -.355) { // glaze
    vec3 b = vInfo.z > .5 ? mix(vBase, vPaint, d) : vBase; float pool = smoothstep(.45, 1., edge); b *= 1. - pool * .16 * vInfo.z; if (vFace < .3) b = b * .45 + vec3(.03, .05, .09); c = b * (amb * .64 + sun * 1.32); c = mix(c, sky, (.05 + .70 * F) * mix(.45, 1., s)); c += vec3(1., .96, .84) * (p16(sq) * sq * sq * 2.6 + sq * sp * sp * .15) * s; c += vec3(1., .74, .25) * vHot * .10; if (uGold > .001) c += vec3(1., .55, .12) * uGold * exp(-dot(vP.xz, vP.xz) / 90.) * .20 * (1. - .5 * N.y);
  } else { // gold leaf: it lives from what it reflects
    float g = vInfo.z > .5 ? smoothstep(.60, .64, edge) - smoothstep(.70, .74, edge) : 0.; float env = dot(sky, vec3(.35, .45, .2)); vec3 G = vec3(1., .735, .165); float gl = smoothstep(.72, 1., sin(vInfo.w * 43. + uTime * .55 + dot(V, vec3(9., 7., 11.)))) * (.35 + .65 * s); c = G * (.47 + .50 * env + .44 * nl * s + .14 * (vInfo.y - .5)) * mix(.74, 1., s); c += vec3(1., .90, .62) * gl * .34 * day; /* now one leaf catches the light, now another */ c = mix(c, vec3(1., .93, .62), smoothstep(.62, .95, env) * .35 * day); c += vec3(1., .9, .6) * (p5(sq) * p5(sq) * 2.2 + sq * .31) * s; c *= 1. - g * .28; vec3 burn = mix(vec3(.74, .27, .02), vec3(1., .74, .20), fc * fc) * (.86 + .28 * vInfo.y) * mix(1., .80, smoothstep(.7, 1., edge) * vInfo.z); c = mix(c, burn, uEcl); c += vec3(1., .86, .5) * vHot * .30 * day;
  }
  gl_FragColor = vec4(haze(c, vP), clamp(vHot * .22 * day + uEcl * .16, 0., 1.) * step(vFace, -.355));
}`;

/* ---------- the floor under the tiles and far away ---------- */
const BASE_FS = `uniform float uEcl; uniform vec3 uSun;${FOG}${SHADE} uniform float uGold; varying vec3 vP; void main() { float r = length(vP.xz), s = lit(vP) * (1. - uEcl); vec3 c = mix(vec3(.02, .13, .30), vec3(.06, .52, .62), smoothstep(40., 66., r)); c *= mix(.62, 1., s) * mix(1., .12, uEcl); c += vec3(1., .60, .13) * uGold * exp(-r * r / 60.) * 1.3; gl_FragColor = vec4(haze(c, vP), uGold * .5 * exp(-r * r / 60.)); }`;

/* ---------- lines of the circle: one wedge of ribbons, drawn 2N times ---------- */
const LINE_VS = `uniform float uFold, uWide, uDraw, uEcl, uTime, uGlow, uGuestLine; attribute vec4 aLine; varying float vAt, vS; varying vec3 vP; attribute float aW; void main() { int k = gl_InstanceID; float a = float(k / 2) * 2. * uFold, m = (k & 1) == 1 ? -1. : 1.; float wd = uWide; if (uGlow > .5) { float hd = uGuestLine > .5 ? exp(-(uTime - aLine.w) * 1.5) : exp(-max(uDraw - aLine.w, 0.) * 26.) * step(aLine.w, uDraw + .03) * step(uDraw, .998); wd *= smoothstep(.02, .12, uEcl * .7 + hd); } /* the wide glow only where it burns: many wide lines over each other cost more than the whole floor */ vec2 q = position.xy + aLine.xy * aLine.z * aW * wd; q.x *= m; float c = cos(a), s = sin(a); vec2 p = vec2(q.x * c + q.y * s, q.y * c - q.x * s) * ${R.toFixed(1)}; vP = vec3(p.x, .13, -p.y); vAt = aLine.w; vS = aLine.z; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); gl_Position.z -= .0009 * gl_Position.w; }`;
const LINE_FS = `uniform float uDraw, uEcl, uK, uTime, uGlow, uGuestLine; varying float vAt, vS; varying vec3 vP; void main() { float head; if (uGuestLine > .5) head = exp(-(uTime - vAt) * 1.5); else { if (vAt > uDraw) discard; head = exp(-(uDraw - vAt) * 26.) * step(uDraw, .998); } float e = abs(vS);
  if (uGlow > .5) { float g = pow(1. - e, 2.2); float a = g * (uEcl * .70 + head * .9 + .16) * uK; gl_FragColor = vec4(vec3(1., .62, .16), a); return; }
  vec3 c = mix(vec3(1., .80, .24), vec3(1., .965, .80), max(smoothstep(.55, .1, e) * .75, head)); c = mix(c, vec3(.36, .17, .0), smoothstep(.70, .80, e) * (1. - uEcl) * (1. - head)); gl_FragColor = vec4(c, uK); }`;

export function buildFloor({ low }) {
  const rings = low ? 74 : J, g = new T.Group(), at = new Float32Array(M * J * 4), col = new Uint8Array(M * J * 4), tAt = new T.DataTexture(at, M, J, T.RGBAFormat, T.FloatType), tCol = new T.DataTexture(col, M, J, T.RGBAFormat, T.UnsignedByteType);
  tAt.minFilter = tAt.magFilter = tCol.minFilter = tCol.magFilter = T.NearestFilter; for (let k = 0; k < M * J; k++) { at[k * 4] = 9; at[k * 4 + 1] = -99; at[k * 4 + 2] = 9; col[k * 4 + 3] = Math.floor(hash(k + 0.5) * 255); }
  const u = { ...share("uTime", "uEcl", "uSun", "uShade", "tShade", "uCard", "uCardS", "uPillarSh", "uGold"), tAt: { value: tAt }, tCol: { value: tCol }, uPal: { value: PAL }, uDraw: { value: 0 }, uGuest: { value: 1 }, uGauge: { value: 0 }, uSwap: { value: 0 }, uFold: { value: PI / 8 }, uLay: { value: 1 }, uSpin: { value: 0 }, uPil: { value: 0 }, uOut: { value: 0 }, uWave: { value: -20 }, uWaveA: { value: 0 }, uPt: { value: new T.Vector4(0, 0, 0, 1) }, tDraw: { value: drawings() } };
  const tiles = new T.Mesh(tileGeo(rings), new T.ShaderMaterial({ vertexShader: TILE_VS, fragmentShader: TILE_FS, uniforms: u })); tiles.frustumCulled = false; tiles.renderOrder = -10; tiles.name = "tiles";
  const base = new T.Mesh(new T.CircleGeometry(420, 64).rotateX(-PI / 2), new T.ShaderMaterial({ vertexShader: "varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }", fragmentShader: BASE_FS, uniforms: u })); base.position.y = -0.16; base.renderOrder = -9; base.name = "base"; g.add(tiles, base);

  /* lines: the drawn circle and the stroke of the guest */
  function ribbon(max) {
    const G = new T.InstancedBufferGeometry(), n = max * 2; for (const [k, s] of [["position", 3], ["aLine", 4], ["aW", 1]]) { const a = new T.BufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); G.setAttribute(k, a); } const ix = new Uint16Array(max * 6); G.setIndex(new T.BufferAttribute(ix, 1)); G.setDrawRange(0, 0); G.instanceCount = 16;
    const mat = (glow, guest) => new T.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, transparent: true, depthWrite: false, side: T.DoubleSide, blending: glow ? T.AdditiveBlending : T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, uniforms: { uFold: u.uFold, uTime: U.uTime, uEcl: U.uEcl, uDraw: u.uDraw, uK: { value: 1 }, uWide: { value: glow ? 4.6 : 1 }, uGlow: { value: glow ? 1 : 0 }, uGuestLine: { value: guest ? 1 : 0 } } });
    const make = (guest) => [mat(1, guest), mat(0, guest)].map((m, i) => { const q = new T.Mesh(G, m); q.frustumCulled = false; q.renderOrder = -6 + i; g.add(q); return q; }); let v = 0, q = 0; const A = G.attributes;
    const put = (x, y, nx, ny, s, t, w) => { A.position.setXYZ(v, x, y, 0); A.aLine.setXYZW(v, nx, ny, s, t); A.aW.setX(v, w); v++; };
    return { G, make, clear() { v = q = 0; G.setDrawRange(0, 0); }, room: () => n - v, add(pts, w, a, b) { // a whole stroke, its points are reached between a and b
      const L = pts.length; for (let i = 0; i < L; i++) { const p = pts[Math.max(i - 1, 0)], c = pts[i], e = pts[Math.min(i + 1, L - 1)]; let dx = e[0] - p[0], dy = e[1] - p[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; let k = 1; if (i && i < L - 1) { const x1 = c[0] - p[0], y1 = c[1] - p[1], l1 = Math.hypot(x1, y1) || 1; k = 1 / Math.max(0.5, Math.abs((x1 * dx + y1 * dy) / l1)); } const t = typeof a === "function" ? a(i) : a + (b - a) * i / (L - 1); put(c[0], c[1], -dy, dx, k, t, w); put(c[0], c[1], -dy, dx, -k, t, w); if (i) { const o = v - 4; ix.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], q); q += 6; } }
    }, send() { for (const k in A) A[k].needsUpdate = true; G.index.needsUpdate = true; G.setDrawRange(0, q); } };
  }
  const drawn = ribbon(900), hand = ribbon(3000), dm = drawn.make(false), hm = hand.make(true); let N = 8, ups = 0;

  const near = (x, y) => { // the tile under a point of the unit disc
    const r = Math.hypot(x, y) * R; if (r < R0 * 0.99) return -1; const f = ringOf(r), h = (Math.atan2(x, y) + TAU) % TAU / TAU * M; let best = 9, id = -1; for (const j of [Math.floor(f), Math.ceil(f)]) { if (j < 0 || j >= rings) continue; const o = j & 1 ? 0.5 : 0, i = Math.round(h - o), d = Math.abs(f - j) + Math.abs(h - o - i) * 2; if (d < best) { best = d; id = j * M + ((i % M) + M) % M; } } return id;
  };
  const all = (x, y, fn) => { for (let c = 0; c < N * 2; c++) { const a = (c >> 1) * TAU / N, m = c & 1 ? -1 : 1, ca = Math.cos(a), sa = Math.sin(a), k = near(x * m * ca + y * sa, y * ca - x * m * sa); if (k >= 0) fn(k); } };
  const walk = (a, b, fn) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.012)); for (let i = 0; i <= n; i++) fn(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i / n); };

  const api = {
    g, u, tiles, base, rings, count: M * rings, get n() { return N; },
    /* another number of rays: the ornament and the drawn circle */
    seal(s, instant) {
      N = s.n; u.uFold.value = PI / N; drawn.G.instanceCount = hand.G.instanceCount = N * 2; drawn.clear(); const half = 120 / N; for (let k = 0; k < M * J; k++) { at[k * 4] = 9; const j = Math.floor(k / M), h = 2 * (k % M) + (j & 1), P = 240 / N; let a = h % P; a = Math.min(a, P - a); at[k * 4 + 2] = Math.abs(j - JR + 1.5) < 1.6 ? a / half : 9; }
      for (const q of s.strokes) { drawn.add(q.pts, 0.0062 * q.w + 0.002, q.a, q.b); for (let i = 1; i < q.pts.length; i++) walk(q.pts[i - 1], q.pts[i], (x, y, t) => { const v = q.a + (q.b - q.a) * (i - 1 + t) / (q.pts.length - 1); all(x, y, (k) => { if (v < at[k * 4]) at[k * 4] = v; }); }); }
      drawn.send(); tAt.needsUpdate = true; for (let k = 0; k < M * J; k++) { const j = Math.floor(k / M), [c, d] = glaze(j, 2 * (k % M) + (j & 1), N), o = k * 4; col[o] = instant ? c : ups ? col[o + 1] : c; col[o + 1] = c; col[o + 2] = d; } ups = 1; tCol.needsUpdate = true; u.uSwap.value = instant ? 1 : 0;
    },
    /* the stroke of the guest */
    hit(a, b, t) { walk(a, b, (x, y) => all(x, y, (k) => { if (at[k * 4 + 1] < 0) at[k * 4 + 1] = t; })); tAt.needsUpdate = true; },
    wipe() { for (let k = 0; k < M * J; k++) at[k * 4 + 1] = -99; tAt.needsUpdate = true; hand.clear(); hand.send(); },
    stroke(list) { hand.clear(); for (const s of list) if (s.pts.length > 1 && hand.room() > s.pts.length * 2) hand.add(s.pts, 0.0105, (i) => s.t[i]); hand.send(); },
    ink(kDrawn, kHand) { dm.forEach((m) => { m.material.uniforms.uK.value = kDrawn; m.visible = kDrawn > 0.01 && u.uDraw.value > 0; }); hm.forEach((m) => { m.material.uniforms.uK.value = kHand; m.visible = kHand > 0.01; }); },
  };
  return api;
}
