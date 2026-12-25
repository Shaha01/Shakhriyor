/* ==========================================================
   GARAGE · the day behind the gate
   Sky and ground are one formula drawn behind everything; two rows of poplars are real, so the road has depth.
   Everything here sleeps until the gate starts to rise.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { ROOM, U } from "./shaders.js?v=ae0a8999";

const STEP = 7.5, FIRST = -19, N = 26, X = 6.4;
export function makeDay(scene, gate, low) {
  const sky = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthWrite: false, depthTest: false, uniforms: { ...U, uInv: { value: new T.Matrix4() }, uEye: { value: new T.Vector3() } }, vertexShader: "uniform mat4 uInv; out vec4 f; void main() { f = uInv * vec4(position.xy, 1., 1.); gl_Position = vec4(position.xy, 1., 1.); }", fragmentShader: /* glsl */`
precision highp float; ${ROOM}
uniform vec3 uEye; in vec4 f; out vec4 o;
float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 7.) * .27 + vn(p * 4.3 + 3.) * .15 + vn(p * 9.1) * .08; }
void main() {
  vec3 d = normalize(f.xyz / f.w - uEye); float l = max(length(d.xz), .001), h = d.y / l, a = atan(d.x, -d.z); vec3 c = skyAt(d);
  float cl = smoothstep(.50, .78, fbm(vec2(a * 2.6 + uTime * .004, h * 7. + 2.)) + .10 * smoothstep(.0, .3, h)); c = mix(c, vec3(1.30, 1.30, 1.32), cl * smoothstep(.015, .10, h) * .85); c += vec3(1., .86, .62) * exp(-length(vec2(a - .62, h - .34)) * 5.) * .55;
  float m1 = .070 + .075 * vn(vec2(a * 3.4 + 3., 1.)) + .030 * vn(vec2(a * 11., 4.)) + .010 * vn(vec2(a * 41., 6.)), m2 = .034 + .040 * vn(vec2(a * 6. + 9., 7.)) + .010 * vn(vec2(a * 27., 2.)), m3 = .010 + .016 * vn(vec2(a * 14. + 2., 3.)) + .005 * vn(vec2(a * 80., 5.));
  float rock = vn(vec2(a * 46. + h * 60., h * 40.)); vec3 r1 = mix(vec3(.40, .52, .74), vec3(.52, .63, .82), rock); r1 = mix(r1, vec3(1.12, 1.14, 1.18), smoothstep(.45, .60, h / m1 + (rock - .5) * .45)); c = mix(c, r1, smoothstep(m1 + .0015, m1 - .0015, h)); c = mix(c, mix(vec3(.30, .44, .46), vec3(.44, .56, .50), vn(vec2(a * 30., h * 70.))), smoothstep(m2 + .0015, m2 - .0015, h)); c = mix(c, mix(vec3(.24, .40, .22), vec3(.40, .54, .26), vn(vec2(a * 70., h * 160.))), smoothstep(m3 + .001, m3 - .001, h));
  if (h < 0.) {
    float t = uEye.y / -d.y; vec2 p = uEye.xz + d.xz * t; float dist = t * l, ax = abs(p.x), px = dist * .0016;
    vec3 g = mix(vec3(.22, .38, .10), vec3(.42, .54, .17), vn(p * .35) * .6 + vn(p * vec2(5., 1.6)) * .4); // meadow with poppies
    { vec2 q = p * 1.5, i = floor(q), e = fract(q) - .5 - (vec2(hash(i), hash(i + 9.)) - .5) * .7; float k = step(.34, hash(i + 21.)) * smoothstep(.45, .75, vn(p * .16 + 5.)) * smoothstep(.17 + px * 1.5, .06, length(e * vec2(1., .8))); g = mix(g, vec3(.86, .075, .03), k * smoothstep(90., 30., dist)); g = mix(g, vec3(.60, .16, .07), smoothstep(.45, .75, vn(p * .16 + 5.)) * .22 * smoothstep(25., 80., dist)); }
    vec3 rd = vec3(.41, .42, .44) * (.93 + .10 * vn(p * 7.) * smoothstep(50., 8., dist) + .06 * vn(p * vec2(1.3, .12))); float edge = smoothstep(.09 + px, .05, abs(ax - 2.95)), dash = smoothstep(.09 + px, .05, ax) * smoothstep(.0, .05, abs(fract(p.y / 6.) - .5) - .22); rd = mix(rd, vec3(1.02), max(edge, dash) * .9); vec3 yard = vec3(.66, .645, .60) * (.95 + .08 * vn(p * 3.)) * (1. - .14 * smoothstep(.03 + px, .0, min(abs(fract(p.x / 2.) - .5), abs(fract(p.y / 2.) - .5)) * 2.)); g = mix(rd, g, smoothstep(3.30, 3.50 + px, ax + .25 * vn(p * 2.))); g = mix(yard, g, smoothstep(-17., -17.1 - px, p.y) );
    // shade: poplars lay stripes over the road, the garage lays a big one near the gate
    float s = 1.; for (int k = 0; k < 2; k++) { float x0 = k == 0 ? ${X.toFixed(1)} : -${X.toFixed(1)}, u = (x0 - p.x) / 8.2; if (u > -.02 && u < 1.) { float z = p.y - (${FIRST.toFixed(1)}) - u * 3.6; if (z < 3.) { float w = (.25 + 1.15 * sin(pow(clamp(u, 0., 1.), .7) * 3.1416)), q = abs(fract(z / ${STEP.toFixed(1)} + .5) - .5) * ${STEP.toFixed(1)}; s = min(s, max(smoothstep(w - .30 - px, w + .35 + px, q + (vn(p * 5.) - .5) * .5), smoothstep(.80, .99, u))); } } } s = min(s, smoothstep(-13.6, -14.1, p.y - p.x * .16)); g *= mix(.52, 1.18, s); if (p.y > -12.9) g = paintAt(vec3(p.x, 0., p.y)) * 1.12 + .10; g *= mix(.30, 1., shadowAt(p)); c = mix(g, vec3(.40, .53, .33), 1. - exp(-dist / 150.)); }
  o = vec4(look(c) + grain(gl_FragCoord.xy), 1.); }` }));
  sky.geometry.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); sky.frustumCulled = false; sky.renderOrder = -5; sky.visible = false; scene.add(sky);

  /* poplars: a spindle with a ragged edge */
  const pr = []; for (let i = 0; i <= 14; i++) { const t = Math.pow(i / 14, 1.35); pr.push(new T.Vector2(0.10 + 0.92 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(t * 0.985 + 0.012, 1), 0.72)), 0.8), 1.1 + t * 9.4)); } pr.unshift(new T.Vector2(0.15, 0), new T.Vector2(0.10, 0.5), new T.Vector2(0.09, 1.12)); pr[pr.length - 1].x = 0.02;
  const n = low ? 16 : N, trees = new T.InstancedMesh(new T.LatheGeometry(pr, low ? 9 : 14), new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.FrontSide, uniforms: { ...U }, vertexShader: /* glsl */`${ROOM.replace(/float grain[^\n]*\n/, "")}
out vec3 p, n, w; out float s; void main() { s = float(gl_InstanceID); vec4 q = instanceMatrix * vec4(position, 1.); float k = smoothstep(1., 3., position.y); q.xz += normal.xz * (vn(vec2(position.y * 1.7 + s, normal.x * 1.6 + normal.z * 2.3)) - .4) * .62 * k; q.x += sin(uTime * .8 + s + position.y * .3) * .010 * position.y * k; p = position; n = normal; w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: /* glsl */`
precision highp float; ${ROOM}
in vec3 p, n, w; in float s; out vec4 o; void main() { vec3 V = normalize(cameraPosition - w), N = normalize(n); float dist = distance(cameraPosition, w), nv = abs(dot(N, V)), lod = smoothstep(120., 14., dist), lf = vn(vec2(p.x * 7. + s * 3., p.y * 2.6 + p.z * 5.)) * .55 + vn(vec2(p.z * 19. + p.x * 13. + s, p.y * 8.)) * .45; vec3 c; if (p.y < 1.25) c = vec3(.30, .25, .19); else { if (nv < lf * .46 * lod) discard; float l = clamp(dot(N, normalize(vec3(.72, .55, .30))) * .5 + .5, 0., 1.); c = mix(vec3(.030, .085, .028), vec3(.40, .53, .11), l * l * .72 + (lf - .5) * .75 * lod + .02); } c = mix(c, vec3(.60, .72, .74), 1. - exp(-dist / 210.)); o = vec4(look(c), 1.); }` }), n * 2);
  const m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), k = new T.Vector3(); for (let i = 0; i < n * 2; i++) { const j = i >> 1, h = 0.86 + 0.26 * Math.abs(Math.sin(i * 12.9898) * 43.7 % 1); m.compose(v.set((i % 2 ? 1 : -1) * (X + 0.25 * Math.sin(i * 5.1)), 0, FIRST - j * STEP + 0.4 * Math.sin(i * 3.3)), q.setFromEuler(e.set(0, i, 0)), k.set(h, h, h)); trees.setMatrixAt(i, m); } trees.frustumCulled = false; trees.visible = false; trees.renderOrder = 0; scene.add(trees);

  /* the thickness of the wall in the opening: the bend of the cyclorama is cut, so its cheeks are seen */
  const g = new T.BufferGeometry(), pos = [], hw = 3.1, top = 3.45, back = -12.9, cove = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2, y = 4 - Math.cos(a) * 4, r = 8.4 + Math.sin(a) * 4; cove.push([-Math.sqrt(r * r - hw * hw), Math.min(y, top)]); if (y > top) break; }
  for (const s of [1, -1]) for (let i = 0; i < cove.length - 1; i++) { const [z0, y0] = cove[i], [z1, y1] = cove[i + 1], x = hw * s; pos.push(x, y0, z0, x, y1, z1, x, 0, z1, x, y0, z0, x, 0, z1, x, 0, z0); } for (const s of [1, -1]) { const z = cove[cove.length - 1][0], x = hw * s; pos.push(x, 0, z, x, top, z, x, top, back, x, 0, z, x, top, back, x, 0, back); } { const z = cove[cove.length - 1][0]; pos.push(-hw, top, z, hw, top, z, hw, top, back, -hw, top, z, hw, top, back, -hw, top, back); } g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const cheeks = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...U, uGate: gate }, vertexShader: "out vec3 p; void main() { p = position; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }", fragmentShader: /* glsl */`precision highp float; ${ROOM}
uniform float uGate; in vec3 p; out vec4 o; void main() { if (p.y > 3.46 * uGate) discard; float t = smoothstep(-8., -12.9, p.z); o = vec4(look(paintAt(p) * mix(.60, .98, t) + vec3(.10, .09, .07) * t), 1.); }` })); cheeks.visible = false; cheeks.frustumCulled = false; scene.add(cheeks);

  return { on(k, cam) { const v2 = k > 0.001; sky.visible = trees.visible = cheeks.visible = v2; if (v2) { sky.material.uniforms.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); sky.material.uniforms.uEye.value.copy(cam.position); } } };
}
