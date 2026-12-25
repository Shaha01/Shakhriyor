/* ==========================================================
   OPEN WORLD: the paints. One sky, one fog and one light map for everything, so all things sit in the same air.
   Colours are mixed directly in screen space (no colour management), alpha of the picture = how much a pixel glows.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";

/* smooth noise baked once: 64 × 64 random cells, repeated. A texture is several times cheaper than counting it in every pixel */
const NOISE = (() => { const n = 256, c = 64, v = new Float32Array(c * c), d = new Uint8Array(n * n); let s = 7; for (let i = 0; i < c * c; i++) { s = (s * 16807) % 2147483647; v[i] = s / 2147483647; } const at = (x, y) => v[(y & (c - 1)) * c + (x & (c - 1))], e = (f) => f * f * (3 - 2 * f);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / 4, Y = y / 4, i = Math.floor(X), j = Math.floor(Y), f = e(X - i), g = e(Y - j); d[y * n + x] = 255 * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g); }
  const t = new T.DataTexture(d, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();

export const U = {
  uNoise: { value: NOISE },
  uTime: { value: 0 }, uTop: { value: new T.Color() }, uMid: { value: new T.Color() }, uWarm: { value: new T.Color() }, uCold: { value: new T.Color() }, uSun: { value: new T.Vector3(-0.82, 0, -0.57) },
  uAmb: { value: 1 }, uLit: { value: 1 }, uFog: { value: 1 / 860 }, uLight: { value: null }, uMirror: { value: null }, uMirVP: { value: new T.Matrix4() }, uMirOn: { value: 0 }, uRain: { value: 0 },
  uCar: { value: new T.Vector4(0, 0, 0, 1) }, uBeam: { value: 1 }, uSign: { value: 9 }, uClouds: { value: null }, uStars: { value: 0 }, uLights: { value: 1 },
};

/* the light map covers a square of the city */
export const LM = { x: -600, z: -710, size: 1200 };

export const AIR = /* glsl */`
uniform float uTime, uAmb, uLit, uFog, uRain, uBeam, uLights; uniform vec3 uTop, uMid, uWarm, uCold, uSun; uniform vec4 uCar; uniform sampler2D uLight, uNoise;
float h1(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ns(vec2 p) { return texture2D(uNoise, p / 64.).r; }
vec3 skyCol(vec3 d) {
  float w = dot(d.xz, uSun.xz) / max(length(d.xz), .001) * .5 + .5; w = w * w; float y = max(d.y, 0.);
  vec3 c = mix(mix(uCold, uWarm, w), uMid, smoothstep(0., .3, y)); return mix(c, uTop, smoothstep(.12, .72, y));
}
vec3 fogged(vec3 c, vec3 wp, float k) {
  vec3 v = wp - cameraPosition; float d = length(v), f = 1. - exp(-pow(d * uFog, 1.35) * mix(1., .62, clamp(wp.y / 150., 0., 1.)) * k * (1. + uRain * 1.2));
  return mix(c, skyCol(normalize(vec3(v.x, abs(v.y) * .5 + d * .015, v.z))) * mix(.92, .8, uRain), f);
}
vec3 lamps(vec3 wp, vec3 n) { // baked pools of light and the headlights of the car
  vec2 q = (wp.xz + n.xz * 2.5 - vec2(${LM.x.toFixed(1)}, ${LM.z.toFixed(1)})) / ${LM.size.toFixed(1)};
  vec3 l = texture2D(uLight, q).rgb * exp(-max(wp.y - .5, 0.) * .11) * uLights; vec2 r = wp.xz - uCar.xy; float f = dot(r, uCar.zw), s = r.x * uCar.w - r.y * uCar.z, a = s / (1.1 + f * .24);
  if (f > 1.4 && f < 60.) l += vec3(1., .93, .8) * exp(-a * a) * smoothstep(1.4, 5., f) * exp(-f * .055) * exp(-max(wp.y - 1.4, 0.) * .7) * uBeam * .75; return l;
}
vec3 around(vec3 n) { return mix(skyCol(normalize(vec3(n.x, .12, n.z))) * .72, uTop * .42 + uMid * .5 + (uWarm + uCold) * .16, n.y * .5 + .5) * uAmb + .012; }
`;

/* ---------- everything that stands still ---------- */
const solidVert = /* glsl */`
attribute vec4 aCol; attribute vec2 aK; varying vec3 vW, vN; varying vec4 vC; varying vec2 vU, vK;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = aCol; vU = uv; vK = aK; gl_Position = projectionMatrix * viewMatrix * w; }`;
const solidFrag = /* glsl */`
${AIR}
uniform float uSign; varying vec3 vW, vN; varying vec4 vC; varying vec2 vU, vK;
float star8(vec2 q) { q = abs(q); return min(max(q.x, q.y), (q.x + q.y) * .7071); }
// one window: how much of the pixel it covers, its number, the place inside, how far we are
float win(vec2 p, vec2 size, out vec2 id, out vec2 f, out float lod) { id = floor(p); f = fract(p) - .5; vec2 w = fwidth(p) + 1e-4, a = clamp((size * .5 - abs(f)) / w + .5, 0., 1.); lod = smoothstep(.3, .85, max(w.x, w.y)); return mix(a.x * a.y, size.x * size.y, lod); }
vec3 lampOf(float h) { return h < .7 ? vec3(1., .74, .40) : h < .9 ? vec3(1., .88, .66) : vec3(.58, .74, 1.); }
void main() {
  int k = int(vK.x + .5); float sd = vK.y; vec3 N = normalize(vN), V = normalize(cameraPosition - vW), alb = vC.rgb, em = vec3(0.); float glow = 0., gloss = 0.; vec2 id, f; float lod;
  if (k == 0) { em = alb * vC.a * 1.12; glow = vC.a * .8; alb *= 1. - vC.a * .5; }
  else if (k <= 5) { bool gala = k == 5; if (gala) k = 2;
    vec2 cs = k == 1 ? vec2(3.2, 3.) : k == 2 ? vec2(3.4, 3.3) : k == 3 ? vec2(1.75, 3.6) : vec2(4.4, 3.3), sz = k == 1 ? vec2(.56, .5) : k == 2 ? vec2(.84, .74) : k == 3 ? vec2(.9, .72) : vec2(.3, .36);
    float m = win(vU / cs, sz, id, f, lod), h = h1(id + sd * 91.7), g = h1(id.yx + sd * 13.1), p = k == 1 ? .46 : k == 2 ? .5 : k == 3 ? .16 + .5 * step(.6, h1(vec2(id.y, sd * 7.))) : .55;
    float slow = h1(id + floor(uTime * .03 + h * 9.) + sd); if (gala) p = .86; p *= uLit; float on = mix(step(slow * .25 + h * .75, p), p, lod); vec3 lc = mix(lampOf(g), vec3(1., .8, .52), lod);
    vec3 R = reflect(-V, N), pane = skyCol(normalize(vec3(R.x, abs(R.y) + .08, R.z))) * (k == 3 ? .55 : .32);
    alb *= .9 + .16 * ns(vU * vec2(.35, .12) + sd * 40.); // stains
    if (k == 1) { vec2 e = abs(fract(vU / cs + vec2(0., .0)) - .5); vec2 w = fwidth(vU / cs); alb *= 1. - .22 * (1. - lod) * max(smoothstep(.5 - w.x * 1.4 - .008, .5, e.x), smoothstep(.5 - w.y * 1.4 - .008, .5, e.y));
      if (mod(id.x + floor(sd * 9.), 3.) < 1.) { float b = step(f.y, -.02) * (1. - lod); alb = mix(alb, alb * vec3(.80, .92, 1.), b); m *= 1. - b; } }
    vec3 room = lc * (k == 3 ? .62 : .86) * (.72 + .55 * (f.y + .3) * (1. - lod)) * (.75 + .4 * g); if (k != 3) room *= 1. - .35 * (1. - lod) * step(.3 + .5 * h, abs(f.x) * 2.4) * step(.4, g); // curtains
    if (k == 2) { vec2 q = fract(vU / vec2(1.7, 1.65)) - .5; float s = star8(q), w2 = fwidth(vU.x) * .8, bar = mix(1. - smoothstep(.045, .045 + w2, abs(s - .33)), .34, smoothstep(.2, .7, w2)); bar = max(bar, (1. - smoothstep(.02, .02 + w2, min(abs(q.x), abs(q.y)))) * step(.33, s) * (1. - lod)); m *= 1. - bar * .92; }
    alb = mix(alb, vec3(.03), m); em = mix(pane * uAmb, room, on * min(uLit * 1.4, 1.)) * m; glow = on * m * (k == 3 ? .28 : .42); if (k == 3) gloss = .5;
  }
  else if (k == 6) { // mosaic on the blind end of a panel house, lit from below
    vec2 q = vU / 5.2, c = fract(q) - .5, o = fract(q + .5) - .5; float s = star8(c), t = star8(o), w = fwidth(q.x) * 1.2, l = smoothstep(.0, .75, w); vec3 a = vec3(.92, .84, .68), b = vec3(.10, .55, .58), d = vec3(.80, .38, .22), e = vec3(.12, .20, .46);
    vec3 m = mix(a, b, 1. - smoothstep(.40, .40 + w, s)); m = mix(m, a, 1. - smoothstep(.31, .31 + w, s)); m = mix(m, d, 1. - smoothstep(.24, .24 + w, s)); m = mix(m, a, 1. - smoothstep(.10, .10 + w, s)); m = mix(m, e, 1. - smoothstep(.16, .16 + w, t));
    alb = mix(m, vec3(.5, .5, .46), l) * (.86 + .2 * ns(vU * 3.)); em = alb * vec3(1., .82, .6) * .55 * exp(-vU.y * .055) * uLit; glow = .06; }
  else if (k == 7) { // shop windows
    vec2 p = vec2(vU.x / 4.4, vU.y / 3.6); float m = win(p, vec2(.92, .8), id, f, lod), h = h1(vec2(floor(id.x / 2.), sd * 31.)); vec3 lc = h < .5 ? vec3(1., .82, .56) : h < .75 ? vec3(.86, .95, 1.) : h < .88 ? vec3(1., .6, .62) : vec3(.62, 1., .9);
    float shelf = mix(.62 + .5 * ns(vec2(vU.x * 2.2, floor(vU.y * 2.2) * 7.)), .85, lod); alb = mix(alb * .6, vec3(.02), m); em = lc * m * shelf * (.72 + .5 * f.y) * uLit * step(.12, h1(vec2(id.x, sd))); glow = m * .4; }
  else if (k == 9) { // turquoise ribs of a dome
    float r = fract(vU.x) * 2. - 1., sh = sqrt(max(1. - r * r * .92, 0.)); vec2 q = vec2(fract(vU.x) * 6., vU.y * 26.), w = fwidth(q); vec2 e = abs(fract(q) - .5); float ln = max(smoothstep(.5 - w.x * 1.2, .5, e.x), smoothstep(.5 - w.y * 1.2, .5, e.y)) * (1. - smoothstep(.3, .8, max(w.x, w.y)));
    alb = mix(vec3(.10, .62, .64), vec3(.07, .36, .55), ns(floor(q) * 3.1) * .7) * (.45 + .62 * sh) * (1. - ln * .25); alb = mix(alb, vec3(.95, .86, .62), smoothstep(.02, .0, abs(vU.y - .06)) * .8);
    em = alb * vec3(1., .86, .66) * (.85 * exp(-vU.y * 2.6) + .16) * uLit; gloss = .35; glow = .10; }
  else if (k == 10) { // the tower wears light
    float a = vU.y * .055 - uTime * .22, b = smoothstep(.55, 1., sin(a * 6.283) * .5 + .5), str = smoothstep(.42, .5, abs(fract(vU.x) - .5)); vec3 lc = mix(vec3(.16, .82, .80), vec3(1., .36, .52), smoothstep(-.2, .9, sin(vU.y * .02 + uTime * .13))); em = lc * (.16 + str * (.35 + .9 * b)) * uLit; glow = str * .5 * uLit; }
  else if (k == 12) { // neon letters on the roof: they light up one after another
    float on = clamp(uSign - sd, 0., 1.), e = abs(vU.x), fl = step(.12, fract(on * 2.6)) * step(.001, on) + step(1., on); fl = min(fl, 1.); vec3 tube = mix(vec3(1., .95, .86), vec3(1., .30, .36), smoothstep(.12, .85, e)); em = mix(vec3(.18, .07, .10), tube * 1.1, fl); glow = fl * mix(1., .55, e); alb = vec3(0.); }
  else if (k == 15) { // pavement and grass
    float d = length(cameraPosition - vW), w = clamp(1. - d / 90., 0., 1.); vec2 e = abs(fract(vW.xz / 1.2) - .5); float ln = max(smoothstep(.46, .5, e.x), smoothstep(.46, .5, e.y)) * w; alb *= (.86 + .25 * ns(vW.xz * .6)) * (1. - ln * .22); }
  else if (k == 16) { alb *= .6 + .7 * ns(vW.xz * .45) * (.6 + .4 * ns(vW.xz * 3.)); em = alb * (uMid * .9 + uTop * .5 + vec3(.10, .13, .16)); }
  else if (k == 17) { // panels of the arches and courts: a carved star pattern
    vec2 q = fract(vU) - .5; float s = star8(q), w = fwidth(vU.x) * 1.3; alb = mix(alb, alb * .45, (1. - smoothstep(.05, .05 + w, abs(s - .32))) * (1. - smoothstep(.2, .6, w))); em = alb * vec3(1., .74, .44) * .5 * exp(-vU.y * .12) * uLit; glow = .08; }
  vec3 L = lamps(vW, N), c = alb * (around(N) + L * (N.y > .5 ? 1.7 : 1.3)) + em;
  if (k != 0 && k != 15 && k != 16) c *= .72 + .28 * smoothstep(0., 7., vW.y); // houses darken towards the ground
  if (gloss > 0.) { vec3 R = reflect(-V, N); c += skyCol(normalize(vec3(R.x, abs(R.y) + .05, R.z))) * gloss * pow(1. - max(dot(N, V), 0.), 3.) * uAmb; }
  gl_FragColor = vec4(fogged(c, vW, 1.), glow);
}`;

/* ---------- roads: wet asphalt with a real reflection ---------- */
const roadVert = /* glsl */`
attribute vec4 aR; uniform mat4 uMirVP; varying vec3 vW; varying vec4 vR, vM;
void main() { vW = position; vR = aR; vM = uMirVP * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const roadFrag = /* glsl */`
${AIR}
uniform sampler2D uMirror; uniform float uMirOn; varying vec3 vW; varying vec4 vR, vM;
float ln(float x, float w, float fw) { return clamp((w * .5 - abs(x)) / fw + .5, 0., 1.); }
void main() {
  vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec2 p = vW.xz; float n1 = ns(p * .09), n2 = ns(p * .7), far = clamp(1. - d / 420., 0., 1.);
  vec3 alb = vec3(.105, .10, .125) * (.8 + .4 * n2) + .02 * ns(p * 9.) * clamp(1. - d / 60., 0., 1.);
  // vR: across the road, along it, length, half width (0 = no markings)
  float mark = 0., med = 0., ring = step(length(p), 84.); if (vR.w > 0.) { float a = vR.x, b = vR.y, aw = fwidth(a) + .001, bw = fwidth(b) + .001, e = min(b, vR.z - b), hw = vR.w, body = smoothstep(9.9, 10., e) * step(20., vR.z);
    if (hw > 10.) { mark = max(ln(abs(a) - 1.35, .18, aw) * (1. - ring), ln(abs(a) - (hw - .55), .16, aw)); float dash = clamp((1.6 - abs(mod(b, 9.) - 4.5)) / bw + .5, 0., 1.); mark = max(mark, max(ln(abs(a) - 5.6, .15, aw), ln(abs(a) - 9.8, .15, aw)) * dash); }
    else { float dash = clamp((1.4 - abs(mod(b, 7.) - 3.5)) / bw + .5, 0., 1.); mark = max(ln(a, .15, aw) * dash, ln(abs(a) - (hw - .5), .14, aw)); }
    mark *= body; float z = clamp((1.7 - abs(e - 6.)) / bw + .5, 0., 1.) * clamp((.27 - abs(fract(a / 1.1) - .5)) / (aw / 1.1) + .5, 0., 1.) * step(abs(a), hw - .8) * step(20., vR.z); mark = max(mark, z * .9); mark *= .55 + .45 * n2; }
  if (vR.w > 10.) { float e = min(vR.y, vR.z - vR.y), a = abs(vR.x), w = fwidth(vR.x) + .001; med = clamp((1.35 - a) / w + .5, 0., 1.) * smoothstep(11.9, 12., e) * step(26., vR.z) * (1. - ring) * (1. - step(abs(p.x), 15.) * step(-324., p.y) * step(p.y, -206.)); vec3 lawn = vec3(.10, .20, .12) * (.6 + .7 * n2) + uMid * .05; mark *= 1. - med; alb = mix(alb, mix(lawn, vec3(.42, .40, .42), clamp((a - 1.12) / w + .5, 0., 1.)), med); } // the green strip between the two directions
  alb = mix(alb, vec3(.78, .76, .74), mark * far);
  vec3 c = alb * (around(vec3(0., 1., 0.)) + lamps(vW, vec3(0.)) * 3.2);
  float wet = mix(.42, 1., smoothstep(.38, .66, n1 + n2 * .12)); wet = mix(wet, 1., uRain) * (1. - med); float fr = mix(.05, 1., pow(1. - max(V.y, 0.), 4.)) * wet;
  vec2 rip = (vec2(ns(p * 1.7 + 3.), ns(p * 1.7 + 17.)) - .5) * .5 + uRain * (vec2(ns(p * 6. + uTime * 7.), ns(p * 6. - uTime * 6.)) - .5) * .8;
  vec3 R = reflect(-V, normalize(vec3(rip.x * .12, 1., rip.y * .12))), m = skyCol(vec3(R.x, abs(R.y) + .04, R.z)) * uAmb;
  if (uMirOn > .5) { vec2 q = vM.xy / vM.w * .5 + .5 + rip * vec2(.018, .05) * (1. - wet * .6); float s = .012 + .02 * (1. - wet); vec4 a = texture2D(uMirror, q), b = texture2D(uMirror, q - vec2(0., s)), e = texture2D(uMirror, q - vec2(0., s * 2.4)), g = texture2D(uMirror, q + vec2(0., s * 1.2)); m = a.rgb * .4 + (b.rgb + e.rgb + g.rgb) * .2; m += m * (a.a + b.a + e.a) * .28; }
  c = mix(c, m, clamp(fr * .86, 0., .92)); c += vec3(1., .16, .14) * .5 * exp(-dot(p - uCar.xy + uCar.zw * 4., p - uCar.xy + uCar.zw * 4.) * .16) * uBeam * .5;
  gl_FragColor = vec4(fogged(c, vW, 1.), mark * .02);
}`;

/* ---------- water of the canal and of the ponds ---------- */
const waterFrag = /* glsl */`
${AIR}
varying vec3 vW; varying vec4 vR;
void main() { vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec2 p = vW.xz; vec2 g = vec2(ns(p * .5 + uTime * .35) - ns(p * .5 - uTime * .3 + 9.), ns(p * .8 - uTime * .4) - ns(p * .8 + uTime * .33 + 5.)); vec3 N = normalize(vec3(g.x * .22, 1., g.y * .22)), R = reflect(-V, N); float fr = .12 + .88 * pow(1. - max(dot(N, V), 0.), 3.);
  vec3 c = vec3(.02, .13, .17) * (around(vec3(0., 1., 0.)) + .2) + lamps(vW, vec3(0.)) * vec3(.3, .5, .5) * .5; c = mix(c, skyCol(vec3(R.x, abs(R.y) + .05, R.z)) * uAmb * 1.05, fr); vec2 q = (p + g * 5. - V.xz * 14. - vec2(${LM.x.toFixed(1)}, ${LM.z.toFixed(1)})) / ${LM.size.toFixed(1)}; c += texture2D(uLight, q).rgb * uLights * .8 * smoothstep(.15, .5, g.x + .2);
  gl_FragColor = vec4(fogged(c, vW, 1.), 0.); }`;

/* ---------- trees ---------- */
const treeVert = /* glsl */`
attribute float aT; uniform float uTime; varying vec3 vW, vN, vO, vC; varying float vT, vS;
void main() { vec4 w = instanceMatrix * vec4(position, 1.); vec2 o = instanceMatrix[3].xz; float k = max(position.y - 2., 0.) * .03; w.x += sin(uTime * 1.1 + o.x * .3 + position.y) * k; w.z += cos(uTime * .9 + o.y * .3 + position.x) * k; vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vO = position; vT = aT; vS = fract(o.x * .137 + o.y * .311); vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * w; }`;
const treeFrag = /* glsl */`
${AIR}
varying vec3 vW, vN, vO, vC; varying float vT, vS;
void main() { vec3 N = normalize(vN), c; float d = length(cameraPosition - vW), nr = clamp(1. - d / 170., 0., 1.), glow = 0.;
  vec3 q = floor(vO * 5.5), q2 = floor(vO * 12.); float sp = mix(.5, h1(q.xy + q.z * 7.13), nr), s2 = mix(.5, h1(q2.xy + q2.z * 3.7), nr);
  if (vT < .5) c = vec3(.23, .17, .14) * (around(N) + lamps(vW, N) * 1.3);
  else { vec3 a = vC * (.62 + .5 * sp + .3 * s2); float under = smoothstep(.5, -.7, N.y); c = a * (around(N) * (.75 + .5 * max(N.y, 0.)) + lamps(vW, vec3(0.)) * (.5 + 1.5 * under) * exp(max(vW.y - .5, 0.) * .05));
    c += a * vec3(.34, .16, .24) * step(.75, vC.r) * step(.5, vC.b); c += a * uWarm * pow(max(dot(N, normalize(uSun + vec3(0., .25, 0.))), 0.), 2.) * .5 * uAmb;
    if (vS > .55 && nr > .25) { float t = step(.984, h1(q2.xz + q2.y * 5.1)) * (.5 + .5 * sin(uTime * 2. + s2 * 40.)); c += vec3(1., .78, .42) * t * nr * uLit; glow = t * nr * .8; } }
  gl_FragColor = vec4(fogged(c, vW, 1.), glow); }`;

/* ---------- cars: body, glass, wheels. aP: 0 paint, 1 cabin, 2 tyre, 3 white light, 4 red light, 5 dark plastic ---------- */
const carVert = /* glsl */`
attribute float aP; varying vec3 vW, vN, vO, vC; varying float vP; uniform float uHero;
void main() {
#ifdef USE_INSTANCING
  mat4 m = modelMatrix * instanceMatrix; vC = instanceColor;
#else
  mat4 m = modelMatrix; vC = vec3(.93, .10, .16);
#endif
  vec4 w = m * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(m) * normal); vO = position; vP = aP; gl_Position = projectionMatrix * viewMatrix * w; }`;
const carFrag = /* glsl */`
${AIR}
uniform float uHero, uBrake; varying vec3 vW, vN, vO, vC; varying float vP;
void main() { int k = int(vP + .5); vec3 N = normalize(vN), V = normalize(cameraPosition - vW), alb = vC, em = vec3(0.); float glow = 0., gl = .65; if (!gl_FrontFacing) N = -N;
  if (k == 0 && uHero > .5) { float a = min(length(vO.zy - vec2(1.36, .33)), length(vO.zy - vec2(-1.38, .34))); if (abs(vO.x) > .5 && a < .395) discard; if (abs(vO.x) > .5 && a < .43) { alb = vec3(.03); gl = .1; }
    float ax = abs(vO.x); if (vO.z > 1.86 && vO.y > .52 && vO.y < .60 && ax > .40) { em = vec3(1., .96, .86) * 1.3; glow = 1.; } else if (vO.z > 2.0 && vO.y < .44) { alb = vec3(.03); gl = .15; }
    if (vO.z < -2.02 && vO.y > .74 && vO.y < .815) { em = vec3(1., .10, .12) * (.75 + .6 * uBrake); glow = .55 + .45 * uBrake; } else if (vO.z < -2.05 && vO.y < .5) { alb = vec3(.035); gl = .15; }
    if (vO.y < .22 && ax > .7) { alb = vec3(.04); gl = .2; } if (ax > .8 && (abs(vO.z - .62) < .008 || abs(vO.z + .62) < .008) && vO.y > .24) alb *= .25; if (ax < .30 && ax > .235 && N.y > .5) alb = vec3(.98, .93, .84); }
  else if (k == 1) { bool roof = vO.y > 1.12 && N.y > .72 && vO.z < .12 && vO.z > -.8; if (uHero < .5) roof = N.y > .8; if (roof) alb = uHero > .5 ? vC : vC * .95; else { alb = vec3(.02, .025, .04); gl = 1.; } if (uHero > .5 && roof && abs(vO.x) < .30 && abs(vO.x) > .235) alb = vec3(.98, .93, .84); }
  else if (k == 2) { alb = vec3(.035); gl = .12; if (uHero > .5 && abs(vO.x) > .115) { float r = length(vO.yz), a = atan(vO.y, vO.z); float sp = smoothstep(.30, .42, abs(fract(a / 6.2832 * 5.) - .5)); if (r < .235) { alb = mix(vec3(.02), vec3(.62, .63, .68), max(sp, step(.205, r)) ); gl = .4; } if (r < .05) alb = vec3(.9, .1, .15); } }
  else if (k == 3) { em = vec3(1., .94, .82) * 1.2; glow = .9; } else if (k == 4) { em = vec3(1., .12, .12); glow = .6; } else if (k == 5) { alb = vec3(.04); gl = .2; }
  vec3 R = reflect(-V, N), env = skyCol(normalize(vec3(R.x, abs(R.y) + .02, R.z))) * uAmb; float strip = smoothstep(.86, 1., sin((vW.x + vW.z) * .18 + R.x * 5. + R.z * 5.)) * smoothstep(.1, .6, R.y); env += vec3(1., .78, .5) * strip * .7 * uLights;
  env = mix(env * .25 + lamps(vW, vec3(0.)) * .4, env, smoothstep(-.12, .1, R.y)); float fr = .06 + .94 * pow(1. - max(dot(N, V), 0.), 4.);
  vec3 c = alb * (around(N) * 1.15 + lamps(vW, N * .4) * 1.5 + .05) + env * gl * mix(.16, 1., fr) + em; c *= .55 + .45 * smoothstep(.05, .6, vW.y);
  gl_FragColor = vec4(fogged(c, vW, 1.), glow); }`;

const mk = (o) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } }); return m; };
const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor };
const OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };

export const mats = {
  solid: () => mk({ vertexShader: solidVert, fragmentShader: solidFrag }),
  road: () => mk({ vertexShader: roadVert, fragmentShader: roadFrag }),
  water: () => mk({ vertexShader: roadVert, fragmentShader: waterFrag }),
  tree: () => mk({ vertexShader: treeVert, fragmentShader: treeFrag }),
  car: (hero) => mk({ vertexShader: carVert, fragmentShader: carFrag, side: hero ? T.DoubleSide : T.FrontSide, uniforms: { uHero: { value: hero ? 1 : 0 }, uBrake: { value: 0 } } }),

  sky: () => mk({ side: T.BackSide, depthWrite: false, vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }",
    fragmentShader: /* glsl */`${AIR}
uniform sampler2D uClouds; uniform float uStars; varying vec3 vD;
void main() { vec3 d = normalize(vD); vec3 c = skyCol(d); float s = max(dot(normalize(vec3(d.x, d.y * 1.6, d.z)), uSun), 0.); c += uWarm * (pow(s, 26.) * .42 + pow(s, 5.) * .16) * uAmb;
  float a = atan(d.z, d.x), y = max(d.y, 0.);
  // foothills of the Tian Shan on the eastern horizon
  float r = .008 + .034 * smoothstep(-.1, .75, dot(normalize(d.xz), vec2(.72, -.69))) * (.55 + .45 * sin(a * 9.) * sin(a * 23. + 1.)) + .005 * sin(a * 61.) + .003 * sin(a * 170.); c = mix(c, mix(uCold, uMid, .35) * .86, smoothstep(r + .002, r - .002, d.y) * step(0., dot(d.xz, vec2(.72, -.69)) + .35) * .75);
  vec2 q = vec2(a / 6.2832, .5) ; vec2 cu = vec2(a / 6.2832 * 2. + uTime * .0006, 1. / (y * 5. + .55)); float cl = texture2D(uClouds, cu).r * smoothstep(.02, .14, y) * smoothstep(1., .35, y); float w = dot(normalize(d.xz), uSun.xz) * .5 + .5; c = mix(c, mix(uMid * .95, uWarm * 1.1 + .06, w * w * (1. - y)) , cl * .62);
  if (uStars > 0.) { vec3 g = floor(d * 190.); float st = fract(sin(dot(g, vec3(12.98, 78.23, 37.71))) * 43758.5); float tw = .6 + .4 * sin(uTime * 2. + st * 900.); c += vec3(.85, .9, 1.) * smoothstep(.9975, 1., st) * uStars * tw * smoothstep(.08, .4, y) * (1. - cl); }
  vec3 mo = normalize(vec3(.35, .34, -.87)); float md = dot(d, mo); float disc = smoothstep(.99955, .99965, md) * (1. - smoothstep(.99945, .9997, dot(d, normalize(mo + vec3(.011, .008, .004))))); c += vec3(1., .94, .8) * (disc + pow(max(md, 0.), 900.) * .16) * uStars;
  c += (h1(gl_FragCoord.xy) - .5) / 200.; gl_FragColor = vec4(c, disc * uStars * .5); }` }),

  // soft light dots: lamps, garlands, lanterns
  glow: () => mk({ ...ADD, vertexShader: /* glsl */`attribute vec4 aG; uniform float uPx; varying vec3 vC; ${AIR}
void main() { vec4 v = viewMatrix * vec4(position, 1.); float d = -v.z; gl_Position = projectionMatrix * v; gl_PointSize = min(aG.w * uPx / max(d, .1), 240.); vC = aG.rgb * uLights * exp(-d * uFog * .8) * smoothstep(1.5, 9., d); }`, uniforms: { uPx: { value: 900 } },
    fragmentShader: "varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float a = (1. - r); a = a * a * (.10 + .9 * exp(-r * 22.)); gl_FragColor = vec4(vC * a, a * .25); }" }),

  // signs and neon words from one picture
  sign: (map) => mk({ ...OVER, vertexShader: "attribute vec4 aCol; varying vec2 vU; varying vec4 vC; varying vec3 vW; void main() { vU = uv; vC = aCol; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", uniforms: { uMap: { value: map } }, blendSrcAlpha: T.SrcAlphaFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    fragmentShader: `${AIR} uniform sampler2D uMap; varying vec2 vU; varying vec4 vC; varying vec3 vW; void main() { vec4 t = texture2D(uMap, vU); float a = t.a; if (a < .02) discard; float fl = .9 + .1 * sin(uTime * 3. + vW.y * 9. + vW.x); vec3 c = mix(vC.rgb, vec3(1.), t.g * .42) * fl * vC.a; gl_FragColor = vec4(fogged(c, vW, .8), a * a); }` }),
  // blue road signs
  board: (map) => mk({ vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", uniforms: { uMap: { value: map } }, fragmentShader: `${AIR} uniform sampler2D uMap; varying vec2 vU; varying vec3 vW; void main() { vec3 t = texture2D(uMap, vU).rgb; gl_FragColor = vec4(fogged(t * (.62 + .3 * uAmb), vW, .7), .02); }` }),
  // big screens with the recordings of the projects
  screen: (map) => mk({ vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", uniforms: { uMap: { value: map }, uOn: { value: 0 } },
    fragmentShader: `${AIR} uniform sampler2D uMap; uniform float uOn; varying vec2 vU; varying vec3 vW; void main() { vec3 t = texture2D(uMap, vU).rgb; vec2 e = abs(vU - .5); float ln = step(e.y, .5 * uOn) ; vec3 idle = vec3(.05, .05, .09) + .05 * step(.5, fract(vU.y * 40. + uTime * .5)); vec3 c = mix(idle, t * (1. - .20 * smoothstep(.55, .95, dot(t, vec3(.3, .5, .2)))), ln); gl_FragColor = vec4(fogged(c, vW, .35), .10 * ln); }` }),

  // the golden line of the GPS on the asphalt
  gps: () => mk({ ...ADD, uniforms: { uFrom: { value: 0 }, uTo: { value: 60 }, uK: { value: 1 } }, vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    fragmentShader: `${AIR} uniform float uFrom, uTo, uK; varying vec2 vU; varying vec3 vW; void main() { if (vU.y < uFrom || vU.y > uTo) discard; float e = abs(vU.x), w = fwidth(vU.y), ch = smoothstep(.0, .12 + w * .2, .5 - abs(fract(vU.y * .16 + e * .28 - uTime * 1.1) - .5) - .18), a = smoothstep(1., .72, e) * (.35 + .65 * ch) * smoothstep(uFrom, uFrom + 6., vU.y) * smoothstep(uTo, uTo - 6., vU.y) * uK; float d = length(cameraPosition - vW); a *= exp(-d * .0022); gl_FragColor = vec4(vec3(1., .66, .16) * a * .85, a * .22); }` }),

  // eight-pointed star of a mission: ring on the ground, column of light, the star itself
  beam: (color) => mk({ ...ADD, side: T.DoubleSide, uniforms: { uC: { value: color }, uK: { value: 1 } }, vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${AIR} uniform vec3 uC; uniform float uK; varying vec2 vU; varying vec3 vW; float st(vec2 q) { q = abs(q); return min(max(q.x, q.y), (q.x + q.y) * .7071); }
void main() { float a; if (vU.y < 1.5) a = pow(1. - vU.y, 2.2) * (.30 + .10 * sin(vU.x * 50. + uTime * 1.4)); else { vec2 q = (vU - vec2(3.)) * 1.12; float t = uTime * .4; q = mat2(cos(t), sin(t), -sin(t), cos(t)) * q; float s = st(q), w = fwidth(s) * 1.3; a = (1. - smoothstep(.05, .05 + w, abs(s - .62))) + .55 * (1. - smoothstep(.03, .03 + w, abs(s - .40 - .10 * sin(uTime * 2.)))) + .16 * step(s, .62); } gl_FragColor = vec4(uC * a * uK, a * .35 * uK); }` }),
  gem: (color) => mk({ uniforms: { uC: { value: color }, uK: { value: 1 } }, vertexShader: "varying vec3 vN, vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `${AIR} uniform vec3 uC; uniform float uK; varying vec3 vN, vW; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float f = abs(dot(N, V)); gl_FragColor = vec4(fogged(uC * (.38 + .60 * f), vW, .4), .45 * uK); }` }),
  cone: () => mk({ ...ADD, side: T.DoubleSide, uniforms: { uC: { value: new T.Color(0.75, 0.85, 1) }, uK: { value: 1 } }, vertexShader: "varying vec2 vU; varying vec3 vN, vW; void main() { vU = uv; vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: `${AIR} uniform vec3 uC; uniform float uK; varying vec2 vU; varying vec3 vN, vW; void main() { vec3 V = normalize(cameraPosition - vW); float f = pow(abs(dot(normalize(vN), V)), 1.6), a = f * (.05 + .16 * (1. - vU.y)) * uK * (.85 + .15 * ns(vec2(vU.x * 8., vU.y * 3. - uTime))); gl_FragColor = vec4(uC * a, 0.); }` }),

  rain: () => mk({ ...ADD, vertexShader: /* glsl */`uniform float uTime, uRain; varying float vA; void main() { vec3 b = vec3(46., 26., 46.), p = position * b; p.y -= uTime * (21. + 5. * position.x); p.x += uTime * 2.; vec3 c = cameraPosition - b * .5; p = mod(p - c, b) + c; p.y += uv.y * .85; p.x -= uv.y * .08; vec4 v = viewMatrix * vec4(p, 1.); vA = uRain * smoothstep(23., 9., length(p - cameraPosition)) * smoothstep(.8, 3., -v.z); gl_Position = projectionMatrix * v; }`, fragmentShader: "varying float vA; void main() { gl_FragColor = vec4(vec3(.55, .62, .78) * vA * .34, 0.); }" }),
  petals: (box) => mk({ ...OVER, uniforms: { uB: { value: box }, uPx: { value: 900 }, uK: { value: 1 } }, vertexShader: /* glsl */`uniform float uTime, uPx; uniform vec4 uB; attribute float aS; varying float vS; void main() { vec3 p = position; float t = uTime * (.5 + aS * .4) + aS * 60.; p.y = mod(p.y * 13. - t, 13.); p.x = uB.x + p.x * uB.z + sin(t * .9 + aS * 9.) * 1.6; p.z = uB.y + p.z * uB.w + cos(t * .7) * 1.4; vec4 v = viewMatrix * vec4(p, 1.); vS = sin(t * 3.); gl_PointSize = .26 * uPx / max(-v.z, .5); gl_Position = projectionMatrix * v; }`, fragmentShader: "uniform float uK; varying float vS; void main() { vec2 q = gl_PointCoord * 2. - 1.; q.y *= 1.4 + abs(vS) * 1.6; if (dot(q, q) > 1.) discard; gl_FragColor = vec4(1., .74, .82, .9 * uK); }" }),
};
