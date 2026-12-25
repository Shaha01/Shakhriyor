/* ==========================================================
   OPEN WORLD: the running city. Camera, light of the day, reflections, glow, traffic, the car on the route
   and the car in the hands of the guest. main.js says where we are in the story, this file shows it.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U } from "./shaders.js?v=fce27fe2";
import { buildWorld } from "./world.js?v=d74b3414";

const C = window.CITY, R = C.route, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * k; };

/* ---------- the sky by the hour: zenith, middle, sun side, dark side, light, lit windows, stars, sun ---------- */
const DAY = [
  [19.2, "#2c357f", "#90619f", "#ffa05e", "#7a6cac", 1.0, 0.72, 0, 0], [20, "#1f2562", "#6f4a90", "#ff7a66", "#55488a", 0.80, 0.9, 0.15, 0], [21, "#131744", "#40306e", "#c9547c", "#2c2b5e", 0.58, 1, 0.55, 0],
  [22.5, "#0b1033", "#242259", "#6a3a70", "#1f224f", 0.54, 1, 0.9, 0], [25.5, "#0a0e2e", "#1d2154", "#3a336c", "#1d234f", 0.52, 0.92, 1, 0], [27, "#0a112e", "#1a2656", "#313a72", "#1a2a58", 0.52, 0.7, 1, 1], [28.4, "#14275c", "#34508e", "#8878b0", "#2b4478", 0.62, 0.62, 0.55, 1], [29.4, "#27458c", "#7f82be", "#ff9f80", "#4f6aa6", 0.92, 0.55, 0.08, 1], [30, "#3560a8", "#a9a0cc", "#ffc08a", "#6f86bc", 1.08, 0.42, 0, 1],
].map((r) => [r[0], ...r.slice(1, 5).map((c) => { const q = parseInt(c.slice(1), 16); return [(q >> 16) / 255, ((q >> 8) & 255) / 255, (q & 255) / 255]; }), ...r.slice(5)]);
const DUSK = new T.Vector3(-0.80, 0, -0.60), DAWN = new T.Vector3(0.94, 0, 0.34).normalize();

/* ---------- where the camera stands at every stop. cam: its place, the lens is chosen so that the screen fills its part of the window ---------- */
const VIEW = {
  f1: { cam: [13.5, 1.5, -229] }, weather: { cam: [18.5, 1.6, -334.5] }, cinema: { cam: [438, 1.9, -311] }, night: { cam: [393, 1.45, -136] }, pong: { cam: [370, 5.4, 283] }, kana: { cam: [97, 1.7, 370] },
};
const CRANE = { f1: 3, weather: 2, cinema: 27, night: 9, pong: 24, kana: 8, about: 30, contact: 17 };

export async function createEngine({ canvas, low, q, clips, plan, input }) {
  T.ColorManagement.enabled = false;
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false });
  r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = true; r.info.autoReset = false; r.setClearColor(0x000000, 0);
  const W3 = buildWorld({ low }), { scene, car, body, wheels, paint, pins, act } = W3, cam = new T.PerspectiveCamera(40, 1, 0.6, 3600), mir = new T.PerspectiveCamera(); cam.matrixAutoUpdate = mir.matrixAutoUpdate = true;
  scene.matrixWorldAutoUpdate = true; W3.traffic.instanceMatrix.setUsage(T.DynamicDrawUsage);

  /* ---------- quality steps: size of the picture, smoothing, reflections ---------- */
  const STEPS = [{ d: 1.5, aa: 4, mir: 0.42 }, { d: 1.25, aa: 4, mir: 0.36 }, { d: 1, aa: 4, mir: 0.34 }, { d: 1, aa: 2, mir: 0.3 }, { d: 0.85, aa: 2, mir: 0.3 }, { d: 0.75, aa: 2, mir: 0 }, { d: 0.6, aa: 0, mir: 0 }];
  const dbg = r.getContext().getExtension("WEBGL_debug_renderer_info"), weak = /intel|mali|adreno [1-6]|swiftshader|basic render/i.test(dbg ? String(r.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ""); // built-in graphics start with a picture they can carry
  let step = q != null ? q : low || weak ? 4 : (devicePixelRatio || 1) > 1.2 ? 1 : 2, W = 1, H = 1, dpr = 1, main, blur = [], mirror;
  const tri = new T.BufferGeometry(); tri.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fs = new T.Scene(), quad = new T.Mesh(tri, null), oc = new T.Camera(); quad.frustumCulled = false; fs.add(quad);
  const FV = "varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", pass = (frag, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: FV, fragmentShader: frag, uniforms: u });
  const pBright = pass("uniform sampler2D a; uniform vec2 p; varying vec2 vU; vec3 g(vec2 o) { vec4 c = texture2D(a, vU + o * p); float l = max(c.r, max(c.g, c.b)); return c.rgb * (c.a + smoothstep(.92, 1.15, l) * .15); } void main() { gl_FragColor = vec4((g(vec2(-1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1.))) * .25, 1.); }", { a: { value: null }, p: { value: new T.Vector2() } });
  const pDown = pass("uniform sampler2D a; uniform vec2 p; varying vec2 vU; void main() { vec3 c = texture2D(a, vU).rgb * 4.; c += texture2D(a, vU + p).rgb + texture2D(a, vU - p).rgb + texture2D(a, vU + vec2(p.x, -p.y)).rgb + texture2D(a, vU - vec2(p.x, -p.y)).rgb; gl_FragColor = vec4(c / 8., 1.); }", { a: { value: null }, p: { value: new T.Vector2() } });
  const pUp = pass("uniform sampler2D a, b; uniform vec2 p; uniform float k; varying vec2 vU; void main() { vec3 c = vec3(0.); c += texture2D(a, vU + vec2(-2. * p.x, 0.)).rgb + texture2D(a, vU + vec2(2. * p.x, 0.)).rgb + texture2D(a, vU + vec2(0., 2. * p.y)).rgb + texture2D(a, vU + vec2(0., -2. * p.y)).rgb; c += 2. * (texture2D(a, vU + p).rgb + texture2D(a, vU - p).rgb + texture2D(a, vU + vec2(p.x, -p.y)).rgb + texture2D(a, vU - vec2(p.x, -p.y)).rgb); gl_FragColor = vec4(c / 12. * k + texture2D(b, vU).rgb, 1.); }", { a: { value: null }, b: { value: null }, p: { value: new T.Vector2() }, k: { value: 1 } });
  const pOut = pass("uniform sampler2D a, b; uniform float t, fade; uniform vec2 res; varying vec2 vU; float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } void main() { vec3 c = texture2D(a, vU).rgb + texture2D(b, vU).rgb * .62; c = mix(c, c * c * (3. - 2. * c), .28); vec2 q = vU - .5; c *= 1. - dot(q, q) * .42; c = c / (1. + max(max(c.r, max(c.g, c.b)) - 1., 0.) * .5); c += (h(gl_FragCoord.xy + t) - .5) / 90.; gl_FragColor = vec4(c * fade, 1.); }", { a: { value: null }, b: { value: null }, t: { value: 0 }, fade: { value: 1 }, res: { value: new T.Vector2() } });
  const run = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(fs, oc); };
  function resize(w = innerWidth, h = innerHeight) {
    W = w; H = h; const s = STEPS[step]; dpr = Math.min(devicePixelRatio || 1, s.d); if (step > 3) dpr = s.d * Math.min(devicePixelRatio || 1, 1.4); if (low) dpr = Math.min(dpr, 1.6);
    r.setPixelRatio(dpr); r.setSize(w, h, false); const pw = Math.max(2, Math.round(w * dpr)), ph = Math.max(2, Math.round(h * dpr)); [main, mirror, ...blur].forEach((t) => t && t.dispose());
    main = new T.WebGLRenderTarget(pw, ph, { samples: s.aa, generateMipmaps: false, resolveDepthBuffer: false }); mirror = s.mir ? new T.WebGLRenderTarget(Math.round(pw * s.mir), Math.round(ph * s.mir), { samples: 0 }) : null; blur = []; let bw = pw >> 1, bh = ph >> 1; for (let i = 0; i < 5; i++) { bw = Math.max(bw >> 1, 2); bh = Math.max(bh >> 1, 2); blur.push(new T.WebGLRenderTarget(bw, bh, { depthBuffer: false })); }
    U.uMirror.value = mirror && mirror.texture; U.uMirOn.value = mirror ? 1 : 0;
  }

  /* ---------- the light of the hour ---------- */
  let hour = -1; function setHour(h) {
    if (Math.abs(h - hour) < 1e-3) return; hour = h; let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), c = (k, u) => u.value.setRGB(mix(a[k][0], b[k][0], t), mix(a[k][1], b[k][1], t), mix(a[k][2], b[k][2], t));
    c(1, U.uTop); c(2, U.uMid); c(3, U.uWarm); c(4, U.uCold); U.uAmb.value = mix(a[5], b[5], t); U.uLit.value = mix(a[6], b[6], t); U.uStars.value = mix(a[7], b[7], t); U.uSun.value.copy(h < 26.2 ? DUSK : DAWN); U.uLights.value = mix(0.62, 1.25, clamp((h - 19.2) / 1.2)) * mix(1, 0.6, clamp((h - 28.6) / 1.2)); U.uBeam.value = h > 29.3 ? 0.5 : 1;
  }

  /* ---------- camera ---------- */
  const pose = () => ({ p: new T.Vector3(), q: new T.Quaternion(), f: 40, sx: 0, sy: 0 }), v1 = new T.Vector3(), v2 = new T.Vector3(), m4 = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  const aim = (o, p, look, f, sx = 0, sy = 0) => { o.p.set(...p); o.q.setFromRotationMatrix(m4.lookAt(o.p, v1.set(...look), UP)); o.f = f; o.sx = sx; o.sy = sy; return o; };
  const blend = (o, b, t) => { if (t <= 0) return o; o.p.lerp(b.p, t); o.q.slerp(b.q, t); o.f = mix(o.f, b.f, t); o.sx = mix(o.sx, b.sx, t); o.sy = mix(o.sy, b.sy, t); return o; };
  const A = pose(), B = pose(), D = pose(), now = pose(), was = pose(); let glide = 1, glideFor = 1.3;
  const tall = () => W < H * 0.9;

  // the screen of a mission in the rectangle [x0, x1, y0, y1] of the window, verticals stay vertical
  function look(o, id, rect) {
    const m = C.missions.find((x) => x.id === id), [x, y, z, , w] = m.scr, c = VIEW[id].cam, h = w * 0.625, dx = x - c[0], dz = z - c[2], d = Math.hypot(dx, dz), yawC = Math.atan2(-dx, -dz), foreshort = Math.abs(Math.cos(Math.atan2(c[0] - x, c[2] - z) - m.scr[3]));
    const k = Math.max(w * mix(1, foreshort, 0.8) / (rect[1] - rect[0]), h / (rect[3] - rect[2])) * H / 2 / d, f = clamp(2 * Math.atan(k) * 180 / PI, 14, 74), t = Math.tan(f * PI / 360), cx = (rect[0] + rect[1]) / W - 1, cy = 1 - (rect[2] + rect[3]) / H;
    o.p.set(...c); o.q.setFromAxisAngle(UP, yawC); o.f = f; o.sx = -cx; o.sy = (y - c[1]) / (d * t) - cy; return o;
  }
  function chase(o, s, id, t) {
    const up = 2.5 + (CRANE[id] || 6) * Math.pow(Math.sin(PI * clamp(t)), 2), back = 6 + up * 1.2, m = R.at(s), q = R.at(Math.max(s - back, 0)), b = R.at(s + 12), l = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, ux = (b[0] - q[0]) / l, uz = (b[1] - q[1]) / l, on = 9 + up * 0.55; // the car stays in the middle of the picture in every bend
    return aim(o, [m[0] - ux * back, up, m[1] - uz * back], [m[0] + ux * on, 1.7 - up * 0.10, m[1] + uz * on], tall() ? 58 : 50 - Math.min(up, 24) * 0.25);
  }
  const still = {
    hero: (o) => (tall() ? aim(o, [66.5, 1.7, 70.5], [66.5 - Math.sin(0.78) * 100, 1.7, 70.5 - Math.cos(0.78) * 100], 49, -0.05, 0.02) : aim(o, [64, 1.7, 73], [64 - Math.sin(0.7) * 100, 1.7, 73 - Math.cos(0.7) * 100], 32, 0, 0.38)),
    about: (o, k) => (tall() ? aim(o, [-202, 3.2, 291], [-300, 14, 275], 58, 0, -0.35) : aim(o, [-203, 2.4, 291], [-300, 13, 268], 42, k * 0.42, 0)),
    contact: (o, k) => (tall() ? aim(o, [-352, 3, -14], [-312, 26, 78], 66, 0, -0.35) : aim(o, [-361, 2.6, -16], [-308, 20, 74], 50, k * 0.4, 0)),
    end: (o) => (tall() ? aim(o, [-420, 150, 250], [-60, 10, -90], 60) : aim(o, [-430, 132, 236], [-40, 4, -110], 46)),
  };

  /* ---------- cars ---------- */
  const st = { x: 0, z: 0, yaw: 0, v: 0, steer: 0, roll: 0, pitch: 0, spin: 0, slip: 0 }, dr = { on: false, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, bump: 0 }; let s0 = 0, brake = 0, camYaw = 0, camBack = 8;
  function placeCar(dt) {
    car.position.set(st.x, 0.02, st.z); car.rotation.y = st.yaw; body.rotation.z = st.roll; body.rotation.x = st.pitch; body.position.y = Math.abs(st.roll) * 0.2; st.spin += st.v * dt / 0.335; wheels.forEach((w, i) => { w.w.rotation.x = st.spin; if (i < 2) w.pivot.rotation.y = st.steer; }); U.uCar.value.set(st.x, st.z, Math.sin(st.yaw), Math.cos(st.yaw)); paint.uniforms.uBrake.value = brake;
  }
  function rideCar(s, dt) {
    const p = R.at(s), a = R.at(s - 1.3), b = R.at(s + 1.5), c = R.at(s + 6), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), next = Math.atan2(c[0] - b[0], c[1] - b[1]), v = dt > 0 ? (s - s0) / dt : 0, acc = dt > 0 ? (v - st.v) / dt : 0; s0 = s; st.x = p[0]; st.z = p[1]; st.yaw = yaw;
    let d = (next - yaw) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; st.steer = mix(st.steer, clamp(d * 0.9, -0.55, 0.55), clamp(dt * 9)); st.roll = mix(st.roll, clamp(d * v * 0.0035, -0.05, 0.05), clamp(dt * 6)); st.pitch = mix(st.pitch, clamp(-acc * 0.0012, -0.025, 0.03), clamp(dt * 6)); brake = mix(brake, acc < -6 || Math.abs(v) < 0.4 ? 1 : 0, clamp(dt * 8)); st.v = v; placeCar(dt);
  }
  function driveCar(dt) {
    const k = input(), n = Math.min(4, Math.ceil(dt / 0.012)), h = dt / n; let hit = 0;
    for (let i = 0; i < n; i++) {
      const fx = Math.sin(dr.yaw), fz = Math.cos(dr.yaw); let f = dr.vx * fx + dr.vz * fz, l = dr.vx * fz - dr.vz * fx; // speed forward and sideways
      const g = k.gas, top = 50; if (g > 0) f += (f < 0 ? 30 : 17 * (1 - Math.max(f, 0) / top)) * g * h; else if (g < 0) f += (f > 0.5 ? 34 : f > -11 ? 11 : 0) * g * h; f -= f * (0.10 + (g === 0 ? 0.55 : 0)) * h; if (k.hand) f -= f * 1.1 * h;
      const grip = k.hand ? 1.4 : 7.5; l *= Math.exp(-grip * h); st.steer = mix(st.steer, -k.turn * 0.55 / (1 + Math.abs(f) * 0.03), 1 - Math.exp(-h * 9)); const rate = f * Math.tan(st.steer) / 2.75 * (k.hand ? 1.5 : 1), lim = 2.0; const w = clamp(rate, -lim, lim); dr.yaw += w * h; l -= w * f * h * (k.hand ? 0.5 : 0.12);
      const gx = Math.sin(dr.yaw), gz = Math.cos(dr.yaw); dr.vx = gx * f + gz * l; dr.vz = gz * f - gx * l; dr.x += dr.vx * h; dr.z += dr.vz * h;
      for (const e of [1.35, -1.25]) { const px = dr.x + gx * e, pz = dr.z + gz * e, q = C.push(px, pz, 1.05); if (!q.hit) continue; dr.x += q.x - px; dr.z += q.z - pz; const vn = dr.vx * q.nx + dr.vz * q.nz; if (vn < 0) { hit = Math.max(hit, -vn); dr.vx -= vn * q.nx * 1.25; dr.vz -= vn * q.nz * 1.25; dr.vx *= 0.985; dr.vz *= 0.985; const cr = (gx * q.nz - gz * q.nx) * Math.sign(e); dr.yaw += clamp(cr * vn * 0.004, -0.03, 0.03); } }
      st.v = f; st.slip = l;
    }
    for (const c of W3.cars) { const dx = dr.x - c.x, dz = dr.z - c.z, d = Math.hypot(dx, dz); if (d < 2.6 && d > 0.01) { dr.x = c.x + dx / d * 2.6; dr.z = c.z + dz / d * 2.6; const vn = dr.vx * dx / d + dr.vz * dz / d; if (vn < 0) { hit = Math.max(hit, -vn * 0.8); dr.vx -= vn * dx / d * 1.3; dr.vz -= vn * dz / d * 1.3; } c.wait = 1.6; } }
    if (hit > 2) { dr.bump = Math.min(hit / 18, 1); api.onHit && api.onHit(dr.bump); } dr.bump *= Math.exp(-dt * 5);
    st.x = dr.x; st.z = dr.z; st.yaw = dr.yaw; st.roll = mix(st.roll, clamp(st.steer * st.v * 0.006, -0.07, 0.07), clamp(dt * 7)); st.pitch = mix(st.pitch, clamp(-k.gas * 0.018, -0.02, 0.025), clamp(dt * 5)); brake = mix(brake, k.gas < 0 && st.v > 0.5 || k.hand ? 1 : 0, clamp(dt * 12)); placeCar(dt);
  }
  function driveCam(o, dt) {
    const sp = Math.abs(st.v), want = Math.atan2(dr.vx, dr.vz), y = sp > 4 && st.v > 0 ? turn(st.yaw, want, 0.35) : st.yaw; camYaw = turn(camYaw, y, 1 - Math.exp(-dt * 3.6)); const full = 7.4 + sp * 0.05, up = 2.7 + sp * 0.012; let d = full; const sx = Math.sin(camYaw), sz = Math.cos(camYaw);
    for (let e = 2; e <= full; e += 0.7) if (C.push(st.x - sx * e, st.z - sz * e, 0.5).hit) { d = Math.max(e - 0.9, 1.6); break; } camBack = mix(camBack, d, 1 - Math.exp(-dt * (d < camBack ? 14 : 2.5))); const j = dr.bump * 0.25, rise = (full - camBack) * 0.22;
    return aim(o, [st.x - sx * camBack + Math.sin(U.uTime.value * 71) * j, up + rise + Math.sin(U.uTime.value * 83) * j, st.z - sz * camBack], [st.x + sx * 6, 1.35, st.z + sz * 6], (tall() ? 64 : 54) + sp * 0.18);
  }
  const TM = W3.traffic.instanceMatrix.array;
  function flow(dt) {
    W3.cars.forEach((c, i) => { const l = C.loops[c.l], fx = c.dx || 0, fz = c.dz || 0, ax = st.x - c.x, az = st.z - c.z, f = ax * fx + az * fz, side = Math.abs(ax * fz - az * fx); let to = c.v; if (f > 0 && f < 15 && side < 2.6 && dr.on) to = 0; if (c.wait > 0) { c.wait -= dt; to = 0; } c.now += (to - c.now) * clamp(dt * (to ? 1.2 : 4)); c.s = (c.s + c.now * dt) % l.len; const p = l.at(c.s), q = l.at(c.s + 2.2), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, sx = (q[0] - p[0]) / d, cz = (q[1] - p[1]) / d; c.x = p[0]; c.z = p[1]; c.dx = sx; c.dz = cz; const o = i * 16; TM[o] = cz; TM[o + 2] = -sx; TM[o + 5] = 1; TM[o + 8] = sx; TM[o + 10] = cz; TM[o + 12] = p[0]; TM[o + 13] = 0.02; TM[o + 14] = p[1]; TM[o + 15] = 1; TM[o + 1] = TM[o + 3] = TM[o + 4] = TM[o + 6] = TM[o + 7] = TM[o + 9] = TM[o + 11] = 0; }); W3.traffic.instanceMatrix.needsUpdate = true;
  }

  /* ---------- recordings on the big screens: a picture first, the film when we come closer ---------- */
  const films = {}, TL = new T.TextureLoader();
  for (const m of C.missions) { const f = (films[m.id] = { mesh: W3.screens[m.id], ...clips[m.id], on: 0, p: v2.set(m.scr[0], 0, m.scr[2]).clone(), state: 0 }); f.mesh.visible = true; }
  function film(dt) {
    for (const id in films) { const f = films[id], d = Math.hypot(f.p.x - now.p.x, f.p.z - now.p.z); if (d < 420 && !f.state) { f.state = 1; TL.load(f.still, (t) => { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; f.tex = t; f.mesh.material.uniforms.uMap.value = f.film || t; }); }
      if (d < 200 && f.state === 1 && f.src && !api.noFilm) { f.state = 2; const v = (f.v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", crossOrigin: "anonymous", src: f.src })); v.setAttribute("muted", ""); const t = new T.Texture(v); t.minFilter = T.LinearFilter; t.generateMipmaps = false; const frame = () => { if (!v.videoWidth) return; if (!v.width) { v.width = v.videoWidth; v.height = v.videoHeight; } t.needsUpdate = true; if (!f.film) { f.film = t; f.mesh.material.uniforms.uMap.value = t; } v.requestVideoFrameCallback && v.requestVideoFrameCallback(frame); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(frame); else v.addEventListener("timeupdate", frame); }
      if (f.v) { const near = d < 170 && !document.hidden && !api.paused; if (near && f.v.paused && !f.wait) { f.wait = true; f.v.play().catch(() => {}).then(() => { f.wait = false; }); } else if (!near && !f.v.paused) f.v.pause(); } f.on = clamp(f.on + (d < 260 && f.tex ? dt * 1.6 : -dt)); f.mesh.material.uniforms.uOn.value = f.on * f.on * (3 - 2 * f.on); }
  }

  /* ---------- small lives of the places ---------- */
  function lives(t, dt) {
    const c = act, red = Math.floor(t / 1.1) % 9; c.lights.forEach((m, i) => { m.visible = red > i && red < 7; }); // five red lights go on, then out. Slow, far from flashing
    const P = 1.55, u = (t % P) / P, B2 = W3.TB, back = Math.floor(t / P) % 2, w = Math.sin(Math.floor(t / P) * 2.4) * 3.4, w0 = Math.sin((Math.floor(t / P) - 1) * 2.4) * 3.4, e = 9.6, z = (back ? 1 - 2 * u : 2 * u - 1) * e, top = B2.h + 0.5; let y = u < 0.72 ? top + 0.6 + 2.6 * (1 - u / 0.72) * (1 + 2.2 * u / 0.72) * 0.8 : top + 0.6 + Math.sin((u - 0.72) / 0.28 * PI / 2) * 2.1; c.ball.position.set(B2.x + mix(w0, w, u), y, B2.z + z);
    c.bats.forEach((m, i) => { const s = i ? 1 : -1, mine = back === (i ? 1 : 0), tx = mine ? w0 : w, near = mine ? 1 - ss(0, 0.35, u) : ss(0.6, 1, u); m.position.x = mix(m.position.x || B2.x, B2.x + tx, clamp(dt * 5)); m.position.y = top + 2.7; m.position.z = B2.z + s * (e + 1.1 - near * 0.5); m.rotation.y = s * 0.12; m.rotation.x = -s * (0.25 - near * 0.55); });
    c.wind.rotation.y = t * 3.1; c.kana.forEach((m, i) => { m.rotation.y = Math.sin(t * 0.6 + i) * 0.16 - 0.12; m.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.05; const k = m.material.uniforms.uK; k.value = mix(k.value, api.kana === i || api.kana > 3 ? 1 : 0, clamp(dt * 7)); });
    const cy = [now.p.x, now.p.z]; act.jets.visible = Math.hypot(cy[0], cy[1]) < 260; W3.petals.visible = Math.hypot(cy[0] - 88, cy[1] - 318) < 230; W3.forest.forEach((m) => { const b = m.boundingSphere.center; m.visible = Math.hypot(b.x - cy[0], b.z - cy[1]) < (now.p.y > 60 ? 900 : low ? 260 : 400) + 110; });
    pins.forEach((p) => { p.gem.rotation.y = t * 1.1; p.gem.position.y = 9 + Math.sin(t * 1.6) * 0.5; const d = Math.hypot(p.g.position.x - st.x, p.g.position.z - st.z), want = api.pinned(p.id, d); p.k = clamp(p.k + (want ? dt * 2 : -dt * 3)); p.g.visible = p.k > 0.01; p.bm.uniforms.uK.value = p.gm.uniforms.uK.value = p.k; p.gem.scale.setScalar(1.5 * p.k + 0.001); });
  }

  /* ---------- one frame ---------- */
  const mirHide = ["road", "trees", "rain", "petals", "gps", "pin", "board", "jets"], hidden = []; scene.traverse((o) => { if (mirHide.includes(o.name) && o.parent === scene) hidden.push(o); });
  const f3 = new T.Vector3(), u3 = new T.Vector3();
  function lens(c, f, sx, sy) { c.fov = f; c.aspect = W / H; c.updateProjectionMatrix(); c.projectionMatrix.elements[8] = sx; c.projectionMatrix.elements[9] = sy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  function draw() {
    const t = U.uTime.value; r.info.reset(); cam.position.copy(now.p); cam.quaternion.copy(now.q); lens(cam, now.f, now.sx, now.sy); cam.updateMatrixWorld(); const px = H * dpr / (2 * Math.tan(now.f * PI / 360)) ;
    if (mirror) { // the city upside down in the wet asphalt
      f3.set(0, 0, -1).applyQuaternion(now.q); u3.set(0, 1, 0).applyQuaternion(now.q); mir.position.set(now.p.x, -now.p.y, now.p.z); mir.up.set(u3.x, -u3.y, u3.z); mir.lookAt(now.p.x + f3.x, -(now.p.y + f3.y), now.p.z + f3.z); lens(mir, now.f, -now.sx, now.sy); mir.projectionMatrix.elements[9] = now.sy; mir.near = 0.6; mir.far = 1600; mir.updateMatrixWorld(); U.uMirVP.value.multiplyMatrices(mir.projectionMatrix, mir.matrixWorldInverse);
      const vis = hidden.map((o) => o.visible); hidden.forEach((o) => { o.visible = false; }); W3.glow.material.uniforms.uPx.value = px * STEPS[step].mir * 1.15; U.uMirror.value = null; r.setRenderTarget(mirror); r.render(scene, mir); U.uMirror.value = mirror.texture; hidden.forEach((o, i) => { o.visible = vis[i]; }); }
    W3.glow.material.uniforms.uPx.value = px; W3.petals.material.uniforms.uPx.value = px; r.setRenderTarget(main); r.render(scene, cam);
    pBright.uniforms.a.value = main.texture; pBright.uniforms.p.value.set(1 / main.width, 1 / main.height); run(pBright, blur[0]); for (let i = 1; i < 5; i++) { pDown.uniforms.a.value = blur[i - 1].texture; pDown.uniforms.p.value.set(1 / blur[i - 1].width, 1 / blur[i - 1].height); run(pDown, blur[i]); }
    // going back up needs a place to write: reuse the smaller pictures one step at a time
    let src = blur[4]; for (let i = 3; i >= 0; i--) { const dst = up[i] && up[i].width === blur[i].width && up[i].height === blur[i].height ? up[i] : (up[i] && up[i].dispose(), up[i] = new T.WebGLRenderTarget(blur[i].width, blur[i].height, { depthBuffer: false })); pUp.uniforms.a.value = src.texture; pUp.uniforms.b.value = blur[i].texture; pUp.uniforms.p.value.set(0.5 / src.width, 0.5 / src.height); pUp.uniforms.k.value = 0.86; run(pUp, dst); src = dst; }
    pOut.uniforms.a.value = main.texture; pOut.uniforms.b.value = src.texture; pOut.uniforms.t.value = t % 10; run(pOut, null);
  }
  const up = [];

  let last = 0, id = 0, warm = 0, times = [], late = 0, rain = 0;
  function frame(ts) {
    id = requestAnimationFrame(frame); const raw = last ? (ts - last) / 1000 : 0.016, dt = Math.min(raw, 0.05); last = ts; tick(dt);
    if (q == null && !document.hidden && raw < 0.4 && ++warm > 40) { times.push(raw); if (times.length > 50) { times.sort((a, b) => a - b); late = times[25] > 0.0215 ? 2 : times[42] > 0.025 ? late + 1 : 0; times = []; /* the middle frame is slow, or every sixth frame is late twice in a row */ if (late > 1 && step < STEPS.length - 1) { step++; late = warm = 0; resize(W, H); } } }
  }
  function tick(dt) {
    U.uTime.value += dt; const t = U.uTime.value, p = plan(dt); setHour(p.hour); rain += ((p.rain || 0) - rain) * clamp(dt * 1.5); U.uRain.value = rain; W3.rain.visible = rain > 0.02; if (api.signOn && U.uSign.value < 9.5) U.uSign.value += dt * 4.2;
    if (p.mode === "drive") { driveCar(dt); driveCam(A, dt); } else if (p.mode === "ride") { rideCar(p.s, dt); chase(A, p.s, p.leg, p.t); if (p.hero > 0) blend(A, still.hero(B), p.hero); if (p.place && p.w > 0) blend(A, VIEW[p.place] ? look(B, p.place, p.rect) : still[p.place](B, p.side || 0), p.w); if (p.end > 0) blend(A, still.end(B), p.end); } else { st.v *= 0.9; placeCar(dt); VIEW[p.place] ? look(A, p.place, p.rect) : still[p.place](A, p.side || 0); }
    if (p.sway) { v1.set(1, 0, 0).applyQuaternion(A.q); A.p.addScaledVector(v1, p.sway[0]); A.p.y = Math.max(A.p.y - p.sway[1], 0.6); }
    if (glide < 1) { glide = Math.min(1, glide + dt / glideFor); const e = glide < 0.5 ? 4 * glide ** 3 : 1 - Math.pow(-2 * glide + 2, 3) / 2; D.p.copy(was.p); D.q.copy(was.q); D.f = was.f; D.sx = was.sx; D.sy = was.sy; blend(D, A, e); D.p.y += Math.sin(e * PI) * Math.min(D.p.distanceTo(A.p) * 0.12, 9); now.p.copy(D.p); now.q.copy(D.q); now.f = D.f; now.sx = D.sx; now.sy = D.sy; } else { now.p.copy(A.p); now.q.copy(A.q); now.f = A.f; now.sx = A.sx; now.sy = A.sy; }
    if (api.debug) aim(now, ...api.debug); W3.gps.visible = p.mode === "ride" && !!p.gps; W3.gps2.visible = p.mode === "drive"; if (p.gps) { W3.gps.material.uniforms.uFrom.value = p.s + 5; W3.gps.material.uniforms.uTo.value = p.gps; W3.gps.material.uniforms.uK.value = p.gpsK == null ? 1 : p.gpsK; }
    flow(dt); lives(t, dt); film(dt); draw();
  }

  const api = {
    U, st, dr, scene, cam, r, W3, pinned: () => true, kana: -1, signOn: false, paused: false, debug: null, info: () => ({ step, calls: r.info.render.calls, tris: r.info.render.triangles, dpr, tex: r.info.memory.textures }), get step() { return step; }, set step(v) { step = v; resize(W, H); }, resize, tick, look, VIEW,
    start() { last = 0; cancelAnimationFrame(id); id = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(id); id = 0; },
    leave(sec = 1.3) { was.p.copy(now.p); was.q.copy(now.q); was.f = now.f; was.sx = now.sx; was.sy = now.sy; glide = 0; glideFor = sec; }, // the next pictures are reached softly
    take(x, z, yaw) { dr.on = true; st.x = x; st.z = z; st.yaw = yaw; dr.x = x; dr.z = z; dr.yaw = camYaw = yaw; dr.vx = dr.vz = 0; camBack = 7.4; st.v = 0; }, letGo() { dr.on = false; },
    way(pts) { const l = C.line(pts.map(([x, z]) => [x, z, 12])); W3.gps2.set(l.pts); W3.gps2.material.uniforms.uFrom.value = 4; W3.gps2.material.uniforms.uTo.value = l.len; return l; },
    boards: (items) => W3.boards.draw(items),
    async ready() { // all shaders are built and drawn once behind the loading screen
      resize(); setHour(19.2); const all = []; scene.traverse((o) => { if (o.visible === false) { o.visible = true; all.push(o); } }); const fc = []; scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; fc.push(o); } }); r.setRenderTarget(main); const wait = r.compileAsync(scene, cam); r.setRenderTarget(null); await wait; still.hero(now); await new Promise((ok) => setTimeout(ok, 20)); draw(); await new Promise((ok) => setTimeout(ok, 20)); all.forEach((o) => { o.visible = false; }); fc.forEach((o) => { o.frustumCulled = true; }); draw();
    },
  };
  U.uSign.value = 0; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.onLost && api.onLost(); });
  return api;
}
