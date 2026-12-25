/* ==========================================================
   CORE · the wind tunnel: the room, the threads of smoke that flow round whatever is already assembled, rain, snow, sparks, the flame.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
const GL = { glslVersion: T.GLSL3, transparent: true, depthWrite: false }, col = (h) => new T.Color(h);
const quadStrip = (n) => { const p = [], x = []; for (let i = 0; i <= n; i++) { p.push(i / n * 2 - 1, -1, 0, i / n * 2 - 1, 1, 0); if (i) x.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(x); return g; };
const seeds = (g, n) => { const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute("seed", new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g; };

/* the flow is pushed aside by round bodies: far away a thread is straight, near a body it bends, behind it the smoke trembles */
const FLOW = `
uniform vec4 uS[5]; uniform float uT, uUp;
vec3 flow(vec3 c, float s){ float tr = 0.; vec2 off = vec2(0.);
  for (int i = 0; i < 5; i++) { float R = uS[i].w; if (R < .02) continue; vec3 q = c - uS[i].xyz; float rho = length(q.yz) + 1e-3, a = q.x / R, g = R * R * R / pow(1. + a * a, 1.5); c.yz += q.yz / rho * (pow(rho * rho * rho + g, 1. / 3.) - rho); float wake = smoothstep(.6, 3.2, a) * exp(-pow(rho / R, 2.) * .9) * R; tr += wake; }
  c.y += sin(c.x * 2.1 - uT * 5. + s * 21.) * tr * .20; c.z += cos(c.x * 1.7 - uT * 4.3 + s * 33.) * tr * .20; return c; }
vec3 turnUp(vec3 c){ float a = -uUp * 1.5708, s = sin(a), k = cos(a); vec2 q = c.xy - vec2(0., .9); return vec3(q.x * k - q.y * s, q.x * s + q.y * k + .9, c.z); }`; // when he flies up, the air runs down

export function makeAir(low) {
  const U = { uT: { value: 0 }, uS: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, 0, 0, 0)) }, uUp: { value: 0 }, uLine: { value: col("#ffffff") }, uCore: { value: col("#ff7a3a") }, uCoreK: { value: 1 }, uK: { value: 0.5 }, uPx: { value: new T.Vector2(1, 1) }, uRun: { value: 0 }, uClear: { value: new T.Vector4(0, 1, 1, 0) } };

  /* ---------- the room ---------- */
  const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthWrite: false, uniforms: { a: { value: new T.Vector3() }, b: { value: new T.Vector3() }, at: { value: new T.Vector3(0.6, 0.5, 1) }, flash: { value: 0 }, deep: { value: 1 } },
    vertexShader: "out vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform vec3 a, b, at; uniform float flash, deep; float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      void main(){ vec2 p = (v - at.xy) * vec2(at.z, 1.); float d = dot(p * vec2(.82, 1.), p); vec3 c = mix(b, a, exp(-d * 3.1)); 
        c += flash * vec3(.55, .66, .85) * exp(-d * 1.4); o = vec4(c + (h(gl_FragCoord.xy) - .5) / 170., 1.); }` })); wall.frustumCulled = false; wall.renderOrder = 50; // the last of the solid things: only where nothing stands in front

  /* ---------- threads of smoke ---------- */
  const N = low ? 70 : 130, wind = new T.Mesh(seeds(quadStrip(low ? 60 : 96), N), new T.ShaderMaterial({ ...GL, side: T.DoubleSide, uniforms: U,
    vertexShader: `precision highp float; in vec4 seed; ${FLOW} uniform vec2 uPx; uniform float uRun; out float vA, vE; out vec3 vP; out float vS;
      vec3 at(float x){ vec2 r = seed.xy * 2. - 1.; vec3 c = vec3(x, r.x * abs(r.x) * 3.2 + r.x * 1.6 + 1., r.y * 3.4 - .4); c.y += sin(x * .35 + seed.z * 6.3) * .10; return turnUp(flow(c, seed.z)); }
      void main(){ float x = position.x * 10.; vec3 c = at(x), d = at(x + .06); vec4 p = projectionMatrix * viewMatrix * vec4(c, 1.), q = projectionMatrix * viewMatrix * vec4(d, 1.); vec2 t = normalize((q.xy / q.w - p.xy / p.w) / uPx), n = vec2(-t.y, t.x); float w = mix(.7, 1.5, seed.w); p.xy += n * position.y * w * uPx * p.w;
        float k = fract(x * .055 - uRun * (.55 + .5 * seed.w) + seed.z * 3.); vec3 e0 = at(x - .32), e1 = at(x + .32); float even = smoothstep(.72, .93, dot(normalize(c - e0), normalize(e1 - c))); // where two bodies pull a thread apart it fades instead of breaking
        vA = even * (.20 + .80 * smoothstep(.0, .75, k) * smoothstep(1., .93, k)) * smoothstep(1., .72, abs(position.x)); vE = position.y; vP = c; vS = seed.w; gl_Position = p; }`,
    fragmentShader: `precision highp float; in float vA, vE, vS; in vec3 vP; out vec4 o; uniform vec3 uLine, uCore; uniform float uK, uCoreK; uniform vec4 uClear;
      void main(){ float d2 = dot(vP, vP), l = uCoreK / (1. + d2 * .55); vec3 c = (uLine * uK + uCore * l * .8) / (uK + l * .8 + .001); float a = vA * (uK * (.30 + .45 * vS) + l * .85); a *= 1. - uClear.w * smoothstep(0., 1., clamp((gl_FragCoord.x / uClear.z - uClear.x) / (uClear.y - uClear.x), 0., 1.));   // calm air under the text
         o = vec4(c, min(a, 1.) * (1. - vE * vE * .6)); }` }));
  wind.frustumCulled = false; wind.renderOrder = 4; wind.name = "wind";

  /* ---------- rain and snow run with the wind ---------- */
  const fall = (n, vs, fs) => { const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new T.Mesh(seeds(g, n), new T.ShaderMaterial({ ...GL, side: T.DoubleSide, uniforms: { uT: U.uT, uA: { value: 0 } }, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; return m; };
  const rain = fall(low ? 420 : 900, `precision highp float; in vec4 seed; uniform float uT, uA; out vec2 v; out float a; void main(){ vec3 dir = normalize(vec3(.22, -1., 0.)); float y = 6.4 - mod(seed.y * 9. + uT * (8. + seed.w * 4.), 9.); vec3 c = vec3((seed.x - .5) * 15., y, (seed.z - .5) * 7.); vec2 b = c.xz - vec2(0., 0.); float under = smoothstep(1.25, .95, length(b)) * step(y, 2.7); vec3 s = normalize(cross(dir, cameraPosition - c)), p = c + s * position.x * .006 - dir * position.y * (.22 + .24 * seed.w); v = position.xy; a = uA * (.30 + .5 * seed.w) * (1. - under); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    "precision mediump float; in vec2 v; in float a; out vec4 o; void main(){ o = vec4(.86, .94, 1., a * (1. - abs(v.x)) * smoothstep(1., .2, v.y)); }");
  const snow = fall(low ? 260 : 520, `precision highp float; in vec4 seed; uniform float uT, uA; out vec2 v; out float a; void main(){ float y = 6. - mod(seed.y * 8.5 + uT * (.7 + seed.w * .7), 8.5); vec3 c = vec3((seed.x - .5) * 15. + uT * .6 + sin(uT * .9 + seed.z * 20.) * .4, y, (seed.z - .5) * 8. + cos(uT * .7 + seed.x * 20.) * .3); c.x = mod(c.x + 7.5, 15.) - 7.5; vec3 f = normalize(cameraPosition - c), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); float s = .018 + .035 * seed.w * seed.w; vec3 p = c + (r * position.x + u * (position.y * 2. - 1.)) * s; v = vec2(position.x, position.y * 2. - 1.); a = uA; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    "precision mediump float; in vec2 v; in float a; out vec4 o; void main(){ float d = 1. - length(v); if (d < 0.) discard; o = vec4(vec3(1.), a * smoothstep(0., .55, d)); }");

  /* ---------- sparks where two parts meet ---------- */
  const sU = { uAt: { value: new T.Vector3() }, uAge: { value: 9 }, uC: { value: col("#ffc46a") } }, sparks = new T.Mesh(seeds(new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)), low ? 40 : 70), new T.ShaderMaterial({ ...GL, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: sU,
    vertexShader: `precision highp float; in vec4 seed; uniform vec3 uAt; uniform float uAge; out vec2 v; out float a; vec3 at(float t){ float th = seed.x * 6.2832, z = seed.y * 2. - 1., r = sqrt(1. - z * z), s = 1.6 + 4.2 * seed.z * seed.z; vec3 d = vec3(r * cos(th), z * .8 + .25, r * sin(th)); return uAt + d * (.35 + s * (1. - exp(-t * 3.2)) / 3.2) + vec3(.5 * t, -2.6 * t * t, 0.); }
      void main(){ float life = .35 + .55 * seed.w, t = min(uAge, life), k = 1. - uAge / life; vec3 c = at(t), b = at(max(0., t - .035)); vec3 d = c - b + vec3(0., 1e-4, 0.), s = normalize(cross(d, cameraPosition - c)); vec3 p = mix(b, c, position.y + .5) + s * position.x * .022 * max(k, 0.); v = position.xy; a = step(0., k) * k; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: "precision mediump float; in vec2 v; in float a; out vec4 o; uniform vec3 uC; void main(){ o = vec4(mix(uC, vec3(1.), .4) * a * 1.6, 1.); }" })); sparks.frustumCulled = false; sparks.renderOrder = 8; sparks.visible = false;

  /* ---------- the flame under him ---------- */
  const flame = new T.Mesh(new T.CylinderGeometry(0.24, 0.02, 1, 28, 12, true).translate(0, -0.5, 0), new T.ShaderMaterial({ ...GL, side: T.DoubleSide, uniforms: { uT: U.uT, uL: { value: 0 }, uC: { value: col("#ff6a30") } },
    vertexShader: "precision highp float; uniform float uT, uL; out float l; out vec3 n, e; void main(){ l = -position.y; vec3 p = position; float w = 1. + .10 * sin(l * 22. - uT * 34.) * l + .5 * sin(l * 3.14) * .6; p.xz *= w; p.y *= uL * (1. + .06 * sin(uT * 41.)); vec4 q = modelMatrix * vec4(p, 1.); n = normalize(mat3(modelMatrix) * vec3(position.x, .1, position.z)); e = normalize(cameraPosition - q.xyz); gl_Position = projectionMatrix * viewMatrix * q; }",
    fragmentShader: "precision highp float; in float l; in vec3 n, e; out vec4 o; uniform vec3 uC; uniform float uL; void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.6), k = pow(1. - l, 1.5) * f * min(1., uL * 2.); float h = pow(1. - l, 3.); o = vec4(mix(uC * vec3(1.15, .95, .8), vec3(1., .95, .80), h * .9), clamp(k * 1.5, 0., 1.)); }" })); flame.frustumCulled = false; flame.renderOrder = 5; flame.visible = false;

  return { U, wall, wind, rain, snow, sparks, flame, burst(p) { sU.uAt.value.copy(p); sU.uAge.value = 0; }, tick(dt) { U.uT.value += dt; sU.uAge.value += dt; sparks.visible = sU.uAge.value < 0.95; } };
}
