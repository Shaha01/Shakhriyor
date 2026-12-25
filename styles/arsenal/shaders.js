/* ==========================================================
   ARSENAL: light and matter. One studio for everything: soft boxes are computed, not baked, so highlights stay sharp at any size.
   thing = every object (metal, paint, rubber, wood, glass); foam = the insert; finishes live in finish.js
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";

export const U = { uTime: { value: 0 }, uNoise: { value: null }, uStudio: { value: null }, uKey: { value: new T.Vector3(-0.42, 0.58, 0.70).normalize() }, uSwing: { value: 0 }, uFloor: { value: new T.Color(0.95, 0.20, 0.022) }, uDim: { value: 1 }, uRush: { value: 0 } }; // uRush: the reel runs fast, everything melts into one colour, so nothing flashes

/* ---------- small tileable noise: rg = slope, b = soft clouds, a = fine grain ---------- */
export function noiseTexture(r) {
  const S = 512, rt = new T.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 4 });
  full(r, rt, `varying vec2 vU; ${HASH}
    float vn(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = mod(i, n), b = mod(i + 1., n); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
    float fb(vec2 u) { float s = 0., k = .5; for (float n = 8.; n < 200.; n *= 2.) { s += k * vn(u * n, n); k *= .5; } return s; }
    float cell(vec2 p, float n) { vec2 i = floor(p), f = fract(p); float d = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = mod(i + g, n); vec2 o = g + .5 + .42 * (vec2(h1(c), h1(c + 57.)) * 2. - 1.) - f; d = min(d, dot(o, o) * (.7 + .9 * h1(c + 21.))); } return sqrt(d); }
    float hh(vec2 u) { return smoothstep(.10, .55, cell(u * 64., 64.)) * .62 + smoothstep(.05, .5, cell(u * 128. + 3., 128.)) * .38; }
    void main() { float e = 1. / 512.; float h = hh(vU); gl_FragColor = vec4(.5 + .5 * clamp((hh(vU + vec2(e, 0.)) - h) * 1.6, -1., 1.), .5 + .5 * clamp((hh(vU + vec2(0., e)) - h) * 1.6, -1., 1.), fb(vU), h); }`);
  U.uNoise.value = rt.texture; studioTexture(r); return rt;
}
const HASH = `float h1(vec2 p) { p = fract(p * vec2(.1031, .1130) + .071); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }`;

let fsQ = null; const fsCam = new T.Camera(), fsScene = new T.Scene();
export function full(r, to, frag, uniforms = {}, keep = null) { // draws one shader over a whole picture
  if (!fsQ) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); fsQ = new T.Mesh(g); fsQ.frustumCulled = false; fsScene.add(fsQ); }
  const m = keep || pass(frag, uniforms); fsQ.material = m; const was = r.getRenderTarget(); r.setRenderTarget(to); r.render(fsScene, fsCam); r.setRenderTarget(was); if (!keep) m.dispose(); return m;
}
export const pass = (frag, uniforms, o = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: "varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: frag, ...o });

/* ---------- the studio: what a ray sees (a = roughness) ---------- */
// The light is worked out once into a small picture: six roughness steps, each one the whole sphere folded into a square. Asking the picture is about a third cheaper for the Intel chip than counting the soft boxes in every pixel
const TILES = [[0, 0, 512], [512, 0, 256], [512, 256, 128], [640, 256, 64], [704, 256, 64], [640, 320, 64]];
function studioTexture(r) {
  const half = r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float"), rt = new T.WebGLRenderTarget(768, 512, { depthBuffer: false, type: half ? T.HalfFloatType : T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  full(r, rt, `precision highp float; varying vec2 vU; uniform vec3 uFloor; uniform float uSwing; ${RAY}
    void main() { vec2 q = vU * vec2(768., 512.); vec4 t = vec4(0.); ${TILES.map(([x, y, s], i) => `if (q.x >= ${x}. && q.y >= ${y}. && q.x < ${x + s}. && q.y < ${y + s}.) t = vec4(${x}., ${y}., ${s}., ${(0.04 + 0.96 * (i / 5) ** 2).toFixed(4)});`).join(" ")}
      if (t.z < 1.) { gl_FragColor = vec4(0.); return; } vec2 p = (q - t.xy) / t.z * 2. - 1.; vec3 d = vec3(p, 1. - abs(p.x) - abs(p.y)); if (d.z < 0.) d.xy = (1. - abs(d.yx)) * vec2(d.x >= 0. ? 1. : -1., d.y >= 0. ? 1. : -1.); gl_FragColor = vec4(sqrt(ray(normalize(d), t.w) * .25), 1.); }`, { uFloor: U.uFloor, uSwing: U.uSwing });
  U.uStudio.value = rt.texture;
}
const RAY = `
float sbox(vec3 r, vec3 c, vec3 u, vec2 h, float s) { float k = dot(r, c); if (k < .03) return 0.; vec3 v = cross(c, u); vec2 q = vec2(dot(r, u), dot(r, v)) / k, d = abs(q) - h; float l = length(max(d, 0.)) + min(max(d.x, d.y), 0.); float e = 1. - smoothstep(-s * .6, s, l); return e * h.x * h.y / ((h.x + s * .55) * (h.y + s * .55)) * (.82 + .18 * smoothstep(1.6, 0., length(q / h))); }
vec3 ray(vec3 r, float a) {
  float cs = cos(uSwing), sn = sin(uSwing); r.xy = mat2(cs, sn, -sn, cs) * r.xy; float s = .012 + a * .22 + a * a * 1.5;
  float up = smoothstep(-.22 - a * .5, .10 + a * .6, r.z); vec3 wall = mix(vec3(.055, .055, .062), vec3(.34, .345, .36), smoothstep(-.7, 1.1, r.y + r.z * .35)); wall *= .62 + .38 * smoothstep(.98, .2, r.z + a * .25);
  vec3 c = mix(uFloor * (.34 + .30 * smoothstep(-1., .1, -r.z) + .22 * r.y * (1. - a)), wall, up);
  c += vec3(1., .985, .95) * 3.5 * sbox(r, vec3(-.4200, .5800, .6980), vec3(.8101, .5863, .0003), vec2(.72, .44), s);
  c += vec3(.90, .95, 1.) * 3.0 * sbox(r, vec3(.8944, .0500, .4444), vec3(-.0559, .9984, 0.), vec2(1.25, .13), s);
  c += vec3(1., .97, .92) * 2.6 * sbox(r, vec3(.1090, .9810, .1600), vec3(.9939, -.1104, 0.), vec2(1.4, .12), s);
  c += vec3(1., .9, .8) * 1.1 * sbox(r, vec3(-.9240, -.3000, .2370), vec3(.3088, -.9511, 0.), vec2(.9, .16), s);
  return c;
}
`;
export const STUDIO = `
uniform vec3 uKey, uFloor; uniform float uDim, uRush; uniform sampler2D uStudio;
vec3 tile(vec2 p, vec3 t) { vec3 c = texture2D(uStudio, (t.xy + clamp(p * t.z, .5, t.z - .5)) / vec2(768., 512.)).rgb; return c * c * 4.; }
vec3 step6(float i) { return ${TILES.slice(0, 5).map(([x, y, s], i) => `i < ${i}.5 ? vec3(${x}., ${y}., ${s}.) : `).join("")}vec3(${TILES[5].map((v) => v + ".").join(", ")}); }
vec2 fold(vec3 r) { r /= abs(r.x) + abs(r.y) + abs(r.z); return (r.z >= 0. ? r.xy : (1. - abs(r.yx)) * vec2(r.x >= 0. ? 1. : -1., r.y >= 0. ? 1. : -1.)) * .5 + .5; }
vec3 shine(vec3 r) { return tile(fold(r), vec3(0., 0., 512.)); } // the clear coat: always the sharpest step
vec3 studio(vec3 r, float a) { vec2 p = fold(r); float l = 5. * sqrt(clamp((a - .04) / .96, 0., 1.)), i = min(floor(l), 4.); return mix(tile(p, step6(i)), tile(p, step6(i + 1.)), l - i); }
vec3 sky(vec3 n) { float k = max(dot(n, uKey) * .62 + .38, 0.); return vec3(1., .985, .96) * k * k * 1.55 + vec3(.20, .205, .22) * (.55 + .45 * n.z) + uFloor * (.34 * max(.35 - n.z, 0.)) + vec3(.9, .95, 1.) * .16 * max(n.x * .9 + .1, 0.); }
vec3 show(vec3 c) { float m = max(c.r, max(c.g, c.b)); c *= 1. / (1. + max(m - .72, 0.) * .62); c = mix(c, vec3(min(m, 1.)), smoothstep(1.4, 6., m) * .7); return mix(pow(clamp(c * uDim, 0., 1.), vec3(.4545)), vec3(.86, .32, .07), uRush); }
`;

/* ---------- objects ---------- */
const TV = `
attribute vec4 aCol, aMat; attribute vec2 aExt; varying vec3 vN, vP, vW; varying vec4 vC; varying vec4 vM; varying vec2 vUv2; varying vec2 vE; varying vec3 vON;
void main() { vC = vec4(aCol.rgb * aCol.rgb, aCol.a); vM = aMat; vE = aExt; vUv2 = uv; vP = position; vON = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TF = `
precision highp float; varying vec3 vN, vP, vW; varying vec4 vC, vM; varying vec2 vUv2, vE; varying vec3 vON;
uniform sampler2D uNoise, uFa, uFb, uGa, uGb; uniform float uWipe, uNest, uTime, uGlow, uHas, uSink, uAlpha; uniform vec3 uEye;
${STUDIO}
vec3 spectrum(float x) { x = fract(x) * 6.; vec3 c = clamp(vec3(abs(x - 3.) - 1., 2. - abs(x - 2.), 2. - abs(x - 4.)), 0., 1.); return c * c * (3. - 2. * c); }
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(uEye - vW); vec3 col = vC.rgb; float metal = vM.x, rough = max(vM.y, .045), coat = vM.z, ao = vE.x; float tex = floor(vE.y * 255. / 20. + .5); float holo = 0., phase = 0.; vec3 emit = vec3(0.);
  vec3 bump = vec3(0.);
  if (tex > .5) {
    vec3 an = abs(vON); vec2 q = an.z > an.x && an.z > an.y ? vP.xy : an.x > an.y ? vP.yz : vP.xz; vec3 ax = an.z > an.x && an.z > an.y ? vec3(0.) : an.x > an.y ? vec3(1., 0., 0.) : vec3(0., 1., 0.);
    if (tex < 1.5) { vec4 n = texture2D(uNoise, q * 2.6); bump = vec3((n.rg - .5) * .85, 0.); rough += (n.a - .5) * .12; col *= .82 + .3 * n.a; }           // rubber
    else if (tex < 2.5) { vec2 w = vP.yx * vec2(.16, 2.3); vec4 n = texture2D(uNoise, w + .02 * texture2D(uNoise, vP.xy * .3).b), f = texture2D(uNoise, vP.yx * vec2(.9, 9.)); float g = n.b * 1.5 - .35; col *= mix(vec3(.62, .50, .40), vec3(1.12, 1.08, 1.02), clamp(g * .8 + f.b * .5, 0., 1.)); rough += (f.b - .4) * .2; } // wood
    else if (tex < 3.5) { vec4 n = texture2D(uNoise, vP.xy * vec2(.5, 14.)); rough += (n.b - .45) * .26; col *= .9 + .2 * n.b; bump = vec3(0., (n.g - .5) * .16, 0.); } // brushed
    else if (tex < 4.5) { vec4 n = texture2D(uNoise, q * 1.45), m = texture2D(uNoise, q * .5); bump = vec3((n.rg - .5) * 1.2 + (m.rg - .5) * .3, 0.); col *= .55 + .62 * n.a; rough += (n.a - .5) * .22; } // leather
    else if (tex < 5.5) { vec2 g = q * 26.; float k = mod(floor(g.x) + floor(g.y), 2.); vec2 f = fract(g) - .5; float tw = k > .5 ? f.x : f.y; bump = k > .5 ? vec3(tw * 1.1, 0., 0.) : vec3(0., tw * 1.1, 0.); col *= .6 + .7 * k; } // carbon
    else if (tex < 6.5) { vec4 n = texture2D(uNoise, q * vec2(5., 5.)); bump = vec3((n.rg - .5) * .5, 0.); col *= .86 + .24 * n.a; } // fabric
    else { vec4 n = texture2D(uNoise, q * 1.3), m = texture2D(uNoise, q * vec2(.7, 6.)); bump = vec3((n.rg - .5) * .16, 0.); col *= .93 + .12 * m.b; } // paper
  }
  float fin = vM.w * uHas;
  if (fin > .25) {
    vec2 u = vUv2; vec4 A = texture2D(uFa, u, .35), B = texture2D(uFb, u, .8); if (uWipe < 1.) { float w = u.x * .72 + u.y * .28 + (texture2D(uNoise, u * 1.5).b - .5) * .16, e = uWipe * 1.3 - .15 - w; vec4 A0 = texture2D(uGa, u), B0 = texture2D(uGb, u); float k = smoothstep(-.012, .012, e); A = mix(A0, A, k); B = mix(B0, B, k); emit += vec3(1., .8, .55) * smoothstep(.035, 0., abs(e)) * .9; }
    float keep = smoothstep(.12, .75, ao); col = A.rgb * A.rgb * (fin > .75 ? 1. : .62); metal = A.a; rough = mix(rough, max(B.x, .05), keep); bump = vec3((B.yz - .5) * 2. * (1. - step(.55, B.w)), 0.); if (B.w > .55) { holo = (B.w - .55) / .45; phase = B.y + B.z * 2.; vec2 d = (B.yz - .5) * 2.; bump = vec3(d * .10, 0.); }
  }
  if (dot(bump, bump) > 0.) { vec3 t = normalize(cross(abs(N.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), N)), b = cross(N, t); N = normalize(N - (t * bump.x + b * bump.y)); }
  float nv = clamp(dot(N, V), .02, 1.); vec3 R = reflect(-V, N);
  if (holo > 0.) { vec2 g = vec2(cos(phase * 6.283), sin(phase * 6.283)); vec3 t = normalize(cross(vec3(0., 1., 0.), N)), b = cross(N, t); float d = (dot(R, t) * g.x + dot(R, b) * g.y) * 1.35 + phase * .5; vec3 s = spectrum(d); col = mix(col, s * .92 + .06, holo * (.62 + .38 * smoothstep(0., .5, abs(d)))); }
  if (uNest > 0.) { float d = clamp(-vW.z / uSink, 0., 1.); ao *= mix(1., .30, uNest * smoothstep(0., .9, d)); }
  vec3 F0 = mix(vec3(.042), col, metal), dif = col * (1. - metal); float a = clamp(rough, .04, 1.);
  vec4 r4 = a * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(r4.x * r4.x, exp2(-9.28 * nv)) * r4.x + r4.y; vec2 ab = vec2(-1.04, 1.04) * a4 + r4.zw;
  float so = clamp(pow(nv + ao, exp2(-16. * a - 1.)) - 1. + ao, 0., 1.); so = mix(so, ao, .5);
  vec3 c = dif * sky(N) * ao + studio(R, a) * (F0 * ab.x + ab.y) * so;
  if (coat > 0.) { vec3 Ng = normalize(vN); if (!gl_FrontFacing) Ng = -Ng; float n2 = clamp(dot(Ng, V), 0., 1.), f = (.04 + .96 * pow(1. - n2, 5.)) * coat; c = c * (1. - f) + shine(reflect(-V, Ng)) * f * so; }
  c += emit + (vC.a > .49 ? vC.rgb * 1.5 * step((vC.a - .5) * 2., uGlow) : vC.rgb * vC.a * 6.); // lamps of a row carry their number and light up one after another
  gl_FragColor = vec4(show(c), mix(uAlpha, 1., step(uAlpha, .99) * clamp(max(c.r, c.g) * .8 - .2 + pow(1. - nv, 4.), 0., 1.)));
}`;
export const TEX = { rubber: 1, wood: 2, brushed: 3, leather: 4, carbon: 5, fabric: 6, paper: 7 };
export const thingMaterial = (own = {}) => new T.ShaderMaterial({ vertexShader: TV, fragmentShader: TF, uniforms: { ...U, uEye: { value: new T.Vector3() }, uFa: { value: null }, uFb: { value: null }, uGa: { value: null }, uGb: { value: null }, uWipe: { value: 1 }, uNest: { value: 0 }, uSink: { value: 60 }, uGlow: { value: 1 }, uHas: { value: 0 }, uAlpha: { value: 1 }, ...own } });
