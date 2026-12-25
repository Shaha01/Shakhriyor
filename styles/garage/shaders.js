/* ==========================================================
   GARAGE · shaders
   One idea holds the picture together: the room is a formula (round wall, floor, a big light ceiling), and every surface
   of the car asks that formula what it reflects. So the highlights on the body are the real ceiling of the real room,
   and when the paint of the room changes, the reflections change with it.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";

const v3 = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }), num = (x) => ({ value: x }), c3 = (h) => ({ value: new T.Color(h) }), tex = () => ({ value: null });
export const U = {
  uTime: num(0), uA: c3("#ffffff"), uB: c3("#ffffff"), uWave: { value: new T.Vector4(0, 0.4, 0, 99) }, uLamp: num(1), uCeil: { value: new T.Vector3(7.4, 4.9, 5.4) }, // half length, half depth, height
  uShadow: tex(), uShBox: { value: new T.Vector4(0, 0, 11, 8) }, uDecA: tex(), uDecB: tex(), uMud: num(0), uWet: num(0), uHead: num(0), uTail: num(0.25), uGlow: num(0), uGlowC: c3("#ffffff"), uAccA: c3("#ffffff"), uAccB: c3("#ffffff"), uRim: c3("#8a8d92"), uSpark: num(0), uDay: num(0), uCut: num(0), uDeco: num(1), uWipe: num(0), uDim: num(0), uBody: num(0), uAo: num(1), uFlip: num(1),
};

export const ROOM = /* glsl */`
uniform float uTime, uLamp, uGlow, uDay; uniform vec3 uA, uB, uCeil, uGlowC; uniform vec4 uWave, uShBox; uniform sampler2D uShadow;
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
// how much of the new paint has reached this point: 0 old, 1 new
float fresh(vec3 p) { if (uWave.w > 90.) return 1.; float d = distance(p, uWave.xyz), a = atan(p.z - uWave.z, p.x - uWave.x); return smoothstep(0., -.10, d - uWave.w + .30 * sin(a * 5. + d * .9) * sin(a * 3. - d * .5) * min(uWave.w * .35, 1.)); }
vec3 paintAt(vec3 p) { return mix(uA, uB, fresh(p)); }
vec3 paintFar(vec3 p) { return uWave.w > 90. ? uB : mix(uA, uB, smoothstep(0., -.10, distance(p, uWave.xyz) - uWave.w)); } // for reflections: the same wave with a plain edge, much cheaper
float edgeBy(float k) { return uWave.w > 90. ? 0. : k * (1. - k) * 4.; }
float edgeOf(vec3 p) { if (uWave.w > 90.) return 0.; float k = fresh(p); return k * (1. - k) * 4.; }
float strip(float x, float a, float h) { float p = x + a, q = x - a; return .5 * (p / sqrt(p * p + h * h) - q / sqrt(q * q + h * h)); }
// light of the ceiling that falls on a point (0..1)
float yard(vec3 p) { return uDay > 0. ? smoothstep(-10.6, -13.6, p.z) : 0.; } // 1 when the point stands behind the gate, in the day
vec3 skyAt(vec3 d) { float h = clamp(d.y, 0., 1.); return mix(vec3(1.02, 1.06, 1.10), vec3(.26, .53, .95), pow(h, .52)); }
float fall(vec3 p) { float h = max(uCeil.z - p.y, .35); return mix(strip(p.x, uCeil.x, h) * strip(p.z, uCeil.y, h), 1.12, yard(p)); }
float shadowAt(vec2 q) { vec2 u = (q - uShBox.xy) / uShBox.zw + .5; vec2 s = smoothstep(vec2(0.), vec2(.06), u) * smoothstep(vec2(1.), vec2(.94), u); return 1. - texture(uShadow, u).r * s.x * s.y; }
float wallLight(float y) { return mix(.98, .80, smoothstep(1.4, 7.6, y)); }
// what is seen from p along d. r: blur of the reflection
vec3 env(vec3 p, vec3 d, float r, float sh) {
  vec3 res; float rr = dot(d.xz, d.xz), b = dot(p.xz, d.xz), tw = rr > 1e-5 ? (-b + sqrt(max(b * b + rr * (150. - dot(p.xz, p.xz)), 0.))) / rr : 1e3;
  if (d.y > .0) {
    float t = (uCeil.z - p.y) / max(d.y, 1e-3), y = min(p.y + d.y * tw, uCeil.z); vec3 wall = paintFar(p + d * min(tw, 14.)) * wallLight(y) * mix(.42, 1., smoothstep(.2, 3.4, y)) * mix(.20, 1., uLamp); vec2 q = abs(p.xz + d.xz * min(t, 60.)) - uCeil.xy; float e = .05 + r * min(t, 14.) * .8;
    vec2 m = smoothstep(vec2(e), vec2(-e), q); float k = m.x * m.y; vec2 c = (p.xz + d.xz * min(t, 60.)) / uCeil.xy; res = mix(wall, vec3(3.6 * uLamp + .06) * (1. - .22 * dot(c, c)) + uB * .25, k);
  } else {
  float t = min(p.y / max(-d.y, 1e-3), tw); vec3 q = p + d * t; float s = sh > 0. ? mix(1., shadowAt(q.xz), sh) : 1., f = fall(vec3(q.x, 0., q.z)); vec3 pq = paintFar(q), c = pq * mix(.30, 1.02, f) * s * mix(.23, 1., uLamp); c += uGlowC * uGlow * (1. - s) * 1.6; res = mix(c, pq * .42 * mix(.20, 1., uLamp), smoothstep(5., 11., length(q.xz))); }
  float yd = yard(p); if (yd > 0.) { vec3 s = d.y > 0. ? skyAt(d) + vec3(1.6, 1.4, 1.0) * pow(max(dot(d, normalize(vec3(.72, .55, .30))), 0.), 40.) : mix(vec3(.62, .70, .62), vec3(.36, .37, .36), clamp(-d.y * 3., 0., 1.)) * (sh > 0. ? mix(1., shadowAt(p.xz + d.xz * min(p.y / max(-d.y, 1e-3), 20.)), sh) : 1.); res = mix(res, s, yd); }
  return res;
}
vec3 look(vec3 c) { vec3 h = max(c - .60, 0.) / .40; c = min(c, .60) + .40 * (1. - exp(-h)); return pow(clamp(c, 0., 1.), vec3(.4545)); } // straight in the middle, soft in the lights
float grain(vec2 f) { return (hash(f + fract(uTime) * 7.) - .5) / 110.; }
`;

/* ---------- the car ---------- */
// materials of the panels and of the kit parts: colour + reflection at right angle | blur, metal, light, coat
const MATS = [
  [1, 1, 1, 0.055, 0.0, 0, 0, 1], [0.022, 0.023, 0.025, 0.035, 0.30, 0, 0, 0], [0.01, 0.01, 0.012, 0.05, 0, 0, 0, 0], [0.86, 0.87, 0.88, 0.7, 0.012, 1, 0, 0], [0.52, 0.53, 0.55, 0.5, 0.16, 1, 0, 0], [0.019, 0.019, 0.020, 0.025, 0.45, 0, 0, 0], [1, 1, 1, 0.05, 0.1, 0, 1, 0], [0.42, 0.010, 0.008, 0.06, 0.02, 0, 2, 0], [1, 1, 1, 0.03, 0.42, 0, 0, 2], [0.05, 0.05, 0.053, 0.03, 0.4, 0, 0, 0],
  [0.72, 0.30, 0.13, 0.5, 0.15, 1, 0, 0], [0.12, 0.13, 0.14, 0.06, 0, 0, 0, 0], [0.012, 0.012, 0.013, 0.05, 0.02, 0, 0, 0], [1, 1, 1, 0.03, 0.40, 0, 0, 3], [1, 1, 1, 0.5, 0.10, 1, 0, 4], [1, 1, 1, 0.05, 0.1, 0, 3, 0], [1, 1, 1, 0.045, 0.02, 0, 0, 5], [0.80, 0.79, 0.76, 0.04, 0.25, 0, 0, 0], [0.03, 0.028, 0.026, 0.07, 0.03, 0, 0, 6]];
export const carUniforms = () => ({ ...U, uM: { value: MATS.map((m) => new T.Vector4(m[0], m[1], m[2], m[3])) }, uN: { value: MATS.map((m) => new T.Vector4(m[4], m[5], m[6], m[7])) } });
const CAR_V = /* glsl */`
in float ao; in float mat; in vec3 dq; uniform float uCut, uFlip; out vec3 vP, vN, vO, vON; out float vA; flat out int vM;
void main() { vec3 p = position + dq * uCut; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vO = position; vON = normal; vA = ao; vM = int(mat + .5); w.y *= uFlip; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CAR_F = /* glsl */`
precision highp float; ${ROOM}
uniform vec4 uM[19]; uniform vec4 uN[19]; uniform sampler2D uDecA, uDecB; uniform float uDeco, uDim, uBody, uMud, uWet, uHead, uTail, uCut, uSpark, uAo, uSide, uFlip; uniform vec3 uAccA, uAccB, uRim;
in vec3 vP, vN, vO, vON; in float vA; flat in int vM; out vec4 o;
vec4 decal(sampler2D s, float side) { float u = vO.x / 5.4 + .5; if (side < 0.) u = 1. - u; vec4 a = texture(s, vec2(u, .5 + clamp(vO.y / 1.5, 0., 1.) * .5)), b = texture(s, vec2(vO.x / 5.4 + .5, clamp(.5 - vO.z * side / 2.1, 0., 1.) * .5)); return mix(a, b, step(.62, vON.y)); }
vec3 drops(vec3 n, vec3 q) { // rain on the body: small lenses that sit, run and dry
  vec2 g = (abs(n.y) > .5 ? q.xz : vec2(q.x, q.y + uTime * .05 * step(.6, hash(vec2(floor(q.x * 26.), 3.))))) * 26., i = floor(g), f = fract(g) - .5; float h = hash(i), life = fract(h * 7. + uTime * .11); f += (vec2(hash(i + 3.), hash(i + 7.)) - .5) * .5; float r = .34 * h * smoothstep(0., .15, life) * smoothstep(1., .7, life), d = length(f); return d < r && h > .30 ? vec3(f / max(r, .01), 1. - d / r) : vec3(0.); }
void main() {
  bool face = gl_FrontFacing == (uFlip > 0.); vec3 N = normalize(vN), V = normalize(cameraPosition * vec3(1., uFlip, 1.) - vP); float cutE = 0.; if (uCut > .01 && vM == 0) { // the body as a cut stone: triangles that look in slightly different directions
    vec2 g = (abs(vON.y) > .70 ? vO.xz * vec2(1.75, 2.1) : vec2(vO.x * 1.75, vO.y * 2.5 + .35)); g.x += .5 * g.y; vec2 i = floor(g), f = fract(g); float t = step(1., f.x + f.y), h1 = hash(i + t * 17.3 + 3.), h2 = hash(i * 1.7 + t * 31.1 + 9.), h3 = fract(h1 * 7.3 + h2 * 3.1); vec3 tl = (vec3(h1, h2, h3) - .5) * vec3(.62, .74, .62); N = normalize(N + tl * uCut); float e = min(min(f.x, f.y), abs(f.x + f.y - 1.) * .71); cutE = smoothstep(.010 + fwidth(g.y) * .8, .0, e) * uCut; if (abs(vON.y) > .70) cutE *= step(.70 + .02, abs(vON.y)); }
  vec4 A = uM[vM], B = uN[vM]; float ao = mix(1., vA, uAo), rough = B.x, coat = B.w; bool inside = !face; float fk = fresh(vP); vec3 base = A.rgb, P = mix(uA, uB, fk);
  if (coat == 1.) { base = P; if (uDeco > .5) { vec4 d = mix(decal(uDecA, uSide), decal(uDecB, uSide), fk); base = mix(base, d.rgb, d.a); } } else if (coat == 2.) base = P * .62 + .02; else if (coat == 3.) base = P * .34 + .015; else if (coat == 4.) base = uRim; else if (coat == 5.) base = mix(uAccA, uAccB, fk); else if (coat == 6.) { float s = fract(vO.x * 9. + vO.y * 7.); base = mix(base, vec3(.5), step(.35, s) * step(s, .65) * .5); }
  if (inside) { N = -N; if (vM == 0) { base = P * .30 + .01; rough = .4; A.w = .03; coat = 0.; } }
  if (uMud > 0. && B.z == 0.) { float h = vO.y + .14 * vn(vO.xy * 9. + vO.z * 3.) + .10 * vn(vO.xz * 23.); float w = 1. - smoothstep(.28, .62, h + .16 * smoothstep(.7, .2, abs(abs(vO.x + .30) - 1.475))), s = step(.80, vn(vO.xy * 46. + vO.z * 31.)) * smoothstep(1.05, .35, h); float m = clamp(w + s, 0., 1.) * uMud * (.72 + .28 * vn(vO.xy * 60.)); base = mix(base, vec3(.155, .105, .066), m); rough = mix(rough, .5, m); A.w = mix(A.w, .02, m); if (coat == 1. && m > .5) coat = 0.; }
  if (uWet > .01 && coat == 1. && N.y > -.2) { vec3 q = drops(vON, vO); if (q.z > 0.) { N = normalize(N + (vON.y > .5 ? vec3(q.x, 0., q.y) : vec3(q.x, q.y, 0.)) * .55 * uWet); base *= 1. - .25 * q.z; } }
  float nv = max(dot(N, V), .001), fr = pow(1. - nv, 5.); vec3 R = reflect(-V, N); R.y = mix(R.y, abs(R.y), step(vP.y, .02));
  float up = fall(vP) * uLamp; vec3 sky = vec3(1.02) * up * clamp(N.y * .74 + .40, 0., 1.), bounce = P * (.20 + .13 * uLamp) * (1. - .45 * N.y) * (.35 + .65 * uLamp) + uGlowC * uGlow * .55 * clamp(.3 - N.y, 0., 1.) * exp(-vP.y * 2.2);
  vec3 c; float so = smoothstep(.02, .52, ao);
  if (B.y > .5) c = env(vP, R, rough, 1.) * base * mix(1., 1.25, fr) * so + base * (sky + bounce) * .12 * ao;
  else { c = base * (sky * 1.12 + bounce) * ao; float F = A.w + (1. - A.w) * fr * (1. - rough * 1.4); c += env(vP, R, rough * .7 + .004, 1.) * F * so * (1. - .5 * rough);
    if (coat == 1.) { c += mix(P * .60 * mix(.20, 1., uLamp), vec3(3.2 * uLamp + .05), smoothstep(.10, .92, R.y) * min(up, 1.)) * base * .11 * so; if (uSpark > 0.) { vec3 g3 = floor(vO * 210.); vec2 g = g3.xy + g3.z * vec2(37., 17.); float h = hash(g), s = pow(max(0., dot(N, normalize(V + vec3(h - .5, .75, hash(g + 5.) - .5)))), 24.) * step(.78, h); c += (base + .35) * s * uSpark * 1.6 * so; } } }
  c += cutE * (P * .30 + .06);
  if (B.z == 1.) c = mix(vec3(.35), vec3(5.2, 5.1, 4.8), uHead); else if (B.z == 2.) c += vec3(2.6, .05, .03) * uTail * (.7 + .3 * nv); else if (B.z == 3.) c = uGlowC * (.35 + 2.4 * uGlow);
  if (uDim > 0.) c = mix(c, P * (.72 + .22 * N.y), uDim * (1. - uBody) * .80);
  c *= smoothstep(-.010, .012, vP.y); c += edgeBy(fk) * (uB * .55 + .35); c = look(c) + grain(gl_FragCoord.xy); o = vec4(c, 1.);
}`;
const GLASS_F = /* glsl */`
precision highp float; ${ROOM}
uniform float uWet, uHead, uFlip, uWipe, uSide, uDim, uBody; in vec3 vP, vN, vO, vON; in float vA; flat in int vM; out vec4 o;
float dry(vec3 p) { float k = 1.; for (int i = 0; i < 2; i++) { vec3 a = i == 0 ? vec3(1.075, .905, -.46) : vec3(1.085, .900, .06); vec2 q = vec2(p.z * uSide - a.z, dot(p - a, vec3(-.887, .462, 0.))); float r = length(q), c = 1. - (atan(q.y, q.x) - .10) / .78; if (r < .55 && abs(c) < 1.) { float f = acos(c), g = min(mod(uWipe - f, 6.2832), mod(uWipe + f, 6.2832)); k = min(k, smoothstep(.15, 4.2, g)); } } return k; }
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition * vec3(1., uFlip, 1.) - vP); if (dot(N, V) < 0.) N = -N; vec3 add = vec3(0.); float a = vM == 11 ? .10 : .50;
  if (uWet > .01) { vec2 g = (vON.y > .55 ? vO.xz : vO.xy) * 30.; g.y += vON.y > .55 ? 0. : uTime * .6 * step(.7, hash(vec2(floor(g.x), 1.))); vec2 i = floor(g), f = fract(g) - .5; float h = hash(i), r = .36 * h * smoothstep(0., .15, fract(h * 9. + uTime * .16)), d = length(f + (h - .5) * .3); if (vO.x > .3 && vON.x > .25) r *= dry(vO); if (h > .25 && d < r) { N = normalize(N + vec3(f.x, f.y, 0.) / r * .6 * uWet); add += .05; } }
  float nv = max(dot(N, V), .001), F = .045 + .955 * pow(1. - nv, 5.); vec3 R = reflect(-V, N), c = env(vP, R, .003, 1.) * F + add; if (vM == 11) c += vec3(1.4, 1.38, 1.3) * uHead * (.10 + .35 * pow(nv, 3.)); c = look(c); float l = max(c.r, max(c.g, c.b)); o = vec4(c, clamp(a + l * .6, 0., 1.)) * (1. - uDim * (1. - uBody) * .8); }`;
export const carMat = (side, shared) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...shared, uSide: { value: side } }, vertexShader: CAR_V, fragmentShader: CAR_F, side: T.DoubleSide });
export const glassMat = (side, shared) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...shared, uSide: { value: side } }, vertexShader: CAR_V, fragmentShader: GLASS_F, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false, side: T.DoubleSide });

/* ---------- the mechanics (guts.js): its patterns, the light of the same room ---------- */
export const gutsMat = (u, FRAG, BODY) => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...U, ...u, uHot: { value: 0 } }, vertexShader: /* glsl */`
in vec4 aC; in vec4 aS; out vec4 vGc; out vec4 vGs; out vec2 vGq; out vec3 vGp, vP, vN; uniform float uFlip;
void main() { mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); vGc = aC; vGs = aS; vGq = uv; vGp = position; w.y *= uFlip; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: /* glsl */`
precision highp float; ${ROOM}
uniform float uFlip, uHot, uDim; in vec3 vP, vN; out vec4 o;
${FRAG}
void main() { ${BODY.replace("diffuseColor.rgb *= gc;", "")}
  vec3 V = normalize(cameraPosition * vec3(1., uFlip, 1.) - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; N = gb(vP, N, gH); float ga = vGc.a, r = clamp(gr, .04, 1.), nv = max(dot(N, V), .001), fr = pow(1. - nv, 5.); vec3 R = reflect(-V, N); R.y = mix(R.y, abs(R.y), step(vP.y, .02));
  float fk = fresh(vP); vec3 P = mix(uA, uB, fk), sky = vec3(1.02) * fall(vP) * uLamp * clamp(N.y * .74 + .40, 0., 1.), bounce = P * (.20 + .13 * uLamp) * (1. - .45 * N.y) * (.35 + .65 * uLamp); float so = clamp(ga * 1.25, 0., 1.);
  vec3 e = env(vP, R, r * r * .9 + .01, 1.); vec3 met = e * gc * mix(1., 1.2, fr) * so * mix(1., .72, r) + gc * (sky + bounce) * .30 * ga, di = gc * (sky * 1.12 + bounce) * ga + e * (.04 + .96 * fr * (1. - r)) * so * (1. - .6 * r);
  vec3 c = mix(di, met, clamp(gm, 0., 1.)) + ge * .8; c += uHot * (P * .10 + .05) * (1. - nv * .6); if (uDim > 0.) c = mix(c, P * (.72 + .22 * N.y), uDim * (1. - uHot) * .80); c *= smoothstep(-.010, .012, vP.y); c += edgeBy(fk) * (uB * .3 + .2); o = vec4(look(c) + grain(gl_FragCoord.xy), 1.); }` });

/* ---------- the room ---------- */
export const roomUniforms = () => ({ ...U, uMir: tex(), uRes: { value: new T.Vector2(1, 1) }, uMirOn: num(1), uWordA: tex(), uWordB: tex(), uFlA: tex(), uFlB: tex(), uInkA: { value: new T.Vector4(0, 0, 0, 0.2) }, uInkB: { value: new T.Vector4(0, 0, 0, 0.2) }, uFilm: tex(), uFilmOn: num(0), uFilmBox: { value: new T.Vector4(0, 3.1, 4.4, 2.75) }, uGate: num(0), uDoor: num(0), uWordK: num(1), uTurn: num(0), uLap: num(0) });
export const roomMat = (u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, side: T.DoubleSide, vertexShader: "out vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: /* glsl */`
precision highp float; ${ROOM}
uniform sampler2D uMir, uWordA, uWordB, uFlA, uFlB, uFilm; uniform vec2 uRes; uniform float uWordK, uMirOn, uWet, uFilmOn, uGate, uDoor, uTurn; uniform vec4 uInkA, uInkB, uFilmBox; in vec3 vP, vN; out vec4 o;
void main() {
  vec3 N = normalize(-vN), V = normalize(cameraPosition - vP); float fl = smoothstep(.55, .98, N.y), f = fall(vP), sh = vP.y < .6 ? shadowAt(vP.xz) : 1.; float k = fresh(vP); vec3 P = mix(uA, uB, k);
  // the gate in the back wall
  vec2 gq = vec2(vP.x, vP.y - 1.70); float dl = 0.; if (vP.z < -4. && uDoor > .001) { vec2 b = abs(gq) - vec2(3.1, 1.75); float gd = max(b.x, b.y), low = -1.75 + 3.5 * uGate; if (gd < 0. && gq.y < low) discard; float y = gq.y - 3.5 * uGate, w = fwidth(gd) * .7 + .006; dl = smoothstep(.022 + w, .012, abs(gd)) * .42; if (gd < 0.) { float s = abs(fract(y / .583 + .5) - .5) * .583; dl = max(dl, smoothstep(.016 + w, .008, s) * .20); float r = max(abs(abs(gq.x) - 1.02) - .62, abs(y + 1.75 - 2.04) - .15); if (gq.y < 1.72) dl = max(dl, smoothstep(.02, -.02, r) * .16); dl = max(dl, smoothstep(.10, .0, gq.y - low) * uGate * .55); } dl *= uDoor * smoothstep(-.02, .10, vP.y); }
  // big words painted on the wall, tone on tone
  if (vP.z < 0. && vP.y > .02) { vec2 w = vec2(atan(vP.x, -vP.z) * 12.4 / 20. + .5, (vP.y - .15) / 5.); if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) { float a = texture(uWordA, w).r * uInkA.a, b = texture(uWordB, w).r * uInkB.a; P = mix(P, mix(uInkA.rgb, uInkB.rgb, k), mix(a, b, k) * uWordK); } }
  // marks on the floor turn with the car
  if (vP.y < .02) { float c = cos(uTurn), s = sin(uTurn); vec2 q = vec2(vP.x * c - vP.z * s, vP.x * s + vP.z * c), w = vec2(q.x / 15., -q.y / 15.) + .5; if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) { P = mix(P, mix(uInkA.rgb, uInkB.rgb, k), mix(texture(uFlA, w).r, texture(uFlB, w).r, k) * .17); } }
  float lit = mix(wallLight(vP.y), mix(.90, 1.0, f), fl); vec3 c = P * lit * mix(.20, 1., uLamp);
  c *= mix(1., mix(sh, 1., .06), smoothstep(.6, .0, vP.y)); c += uGlowC * uGlow * (1. - sh) * 1.5;
  if (uDay > 0.) { float g = uDay * smoothstep(3.4, 2.6, abs(vP.x) - max(0., vP.z + 9.) * .10) * smoothstep(7., -7., vP.z); c += (vec3(1., .95, .86) * P * 1.4 + .16) * g * fl * mix(.35, 1., sh) + P * uDay * .22; }
  if (uWet > .01 && vP.y < .01) { float pud = smoothstep(.46, .62, vn(vP.xz * .55 + 4.) + .25 * vn(vP.xz * 1.7)) * uWet; vec2 g = vP.xz * 2.6, i = floor(g), q = fract(g) - .5; float t = fract(uTime * 1.25 + hash(i)), d = length(q + (hash(i + 2.) - .5) * .4), rg = smoothstep(.05, 0., abs(d - t * .42)) * (1. - t) * uWet; N = normalize(N + vec3(q.x, 0., q.y) * rg * .5); c *= 1. - .30 * pud; c += rg * .10; }
  if (fl > .01) { float nv = max(dot(N, V), 0.), F = (.035 + .50 * pow(1. - nv, 4.)) * (1. + uWet * 1.1); vec3 R = reflect(-V, N); c += env(vP + vec3(0., .02, 0.), R, .30 - .2 * uWet, 0.) * F * .34 * fl * mix(.4, 1., sh);
    if (uMirOn > .5 && length(vP.xz - uShBox.xy) < 8.) { vec2 u = gl_FragCoord.xy / uRes + N.xz * .08, px = 1.6 / vec2(textureSize(uMir, 0)); vec4 m = (textureLod(uMir, u + px * vec2(.8, .5), 1.3) + textureLod(uMir, u - px * vec2(.8, .5), 1.3)) * .5, m2 = (textureLod(uMir, u + px * vec2(0., 2.6), 3.2) + textureLod(uMir, u + px * vec2(2.4, -1.4), 3.2) + textureLod(uMir, u + px * vec2(-2.4, -1.4), 3.2)) * .3333; m = mix(m2, m, .35 + .45 * uWet); vec3 lin = pow(max(m.rgb, 0.), vec3(2.2)); float kf = clamp((F * 1.5 + .055), 0., .75) * fl; c = c * (1. - m.a * kf) + lin * kf; } }
  if (uFilmOn > .001 && vP.z < 0.) { vec2 w = (vec2(atan(vP.x, -vP.z) * 12.4, vP.y) - uFilmBox.xy) / uFilmBox.zw; vec2 rb = max(abs(w * uFilmBox.zw) - uFilmBox.zw + .12, 0.); float e = smoothstep(.13, .11, length(rb)); if (e > 0.) { vec3 m = pow(texture(uFilm, w * .5 + .5).rgb, vec3(2.0)); c = mix(c, c * .16 + m * 1.45, e * uFilmOn); } vec2 g = max(abs(w) - 1., 0.) * uFilmBox.zw; c += vec3(.13, .135, .14) * exp(-length(g) * .8) * uFilmOn * (1. - e); }
  c *= 1. - dl; c += edgeBy(k) * (uB * .5 + .25); o = vec4(look(c) + grain(gl_FragCoord.xy), 1.);
}` });
export const ceilMat = () => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U }, side: T.DoubleSide, vertexShader: "out vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }", fragmentShader: /* glsl */`
precision highp float; ${ROOM}
in vec3 vP; out vec4 o; void main() { vec2 c = vP.xz / uCeil.xy, q = uCeil.xy - abs(vP.xz); float e = min(q.x, q.y); vec2 g = abs(fract(vP.xz / vec2(2.114, 1.76) + .5) - .5) * vec2(2.114, 1.76); float seam = smoothstep(.012, .03, min(g.x, g.y)); vec3 l = (vec3(3.6 * uLamp + .06) * (1. - .22 * dot(c, c)) + uB * .25) * mix(.72, 1., seam); vec3 fr = uB * .10; o = vec4(look(mix(fr, l, smoothstep(.10, .13, e))) + grain(gl_FragCoord.xy), 1.); }` });

/* ---------- soft shadow under the car ---------- */
export const heightMat = () => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, vertexShader: "out float h; void main() { vec4 w = modelMatrix * vec4(position, 1.); h = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "precision mediump float; in float h; out vec4 o; void main() { float y = max(h, 0.); o = vec4(exp(-y * 1.15) * .95, exp(-y * 4.6), 0., 1.); }" });
export const blurMat = () => new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: tex(), d: { value: new T.Vector2() }, last: num(0) }, vertexShader: "out vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "precision highp float; uniform sampler2D a; uniform vec2 d; uniform float last; in vec2 u; out vec4 o; void main() { float r = 0., g = 0., w = 0.; for (int i = -6; i <= 6; i++) { float x = float(i), k = exp(-x * x / 14.); r += texture(a, u + d * x * 1.9).r * k; g += texture(a, u + d * x * .55).g * k; w += k; } r /= w; g /= w; o = last > .5 ? vec4(clamp(r * .62 + g * .42, 0., .96)) : vec4(r, g, 0., 1.); }" });
