/* ==========================================================
   SUMMON: the picture. Camera, eclipse, the ritual, the card, glow and the drawing hand.
   main.js says where we are in the story (plan), this file shows it.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U } from "./shaders.js?v=002156b0";
import { buildFloor, R } from "./floor.js?v=595dd77e";
import { buildWorld } from "./world.js?v=c9bc0d37";
import { buildCard } from "./card.js?v=e9aaf700";

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, io = (x) => (x = clamp(x), x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), outk = (x) => 1 - Math.pow(1 - clamp(x), 3);

export async function createEngine({ canvas, low, q, plan, words, face }) {
  T.ColorManagement.enabled = false;
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false });
  r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.info.autoReset = false; r.setClearColor(0x000000, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.5, 900), floor = buildFloor({ low }), world = buildWorld({ low }), card = await buildCard({ low, words, r, face }); scene.add(floor.g, world.g, card.g);

  /* ---------- quality steps ---------- */
  const STEPS = [{ d: 1.5, aa: 4 }, { d: 1.25, aa: 4 }, { d: 1, aa: 4 }, { d: 1, aa: 2 }, { d: 0.85, aa: 2 }, { d: 0.72, aa: 2 }, { d: 0.6, aa: 0 }];
  const gpu = (() => { try { const g = r.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"); return x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ""; } catch (e) { return ""; } })(), weak = /intel|uhd|iris|mali|adreno|swiftshader|basic render/i.test(gpu); // a chip inside the processor starts one step lower instead of stumbling first
  let step = q != null ? q : low || weak ? 3 : (devicePixelRatio || 1) > 1.2 ? 1 : 2, W = 1, H = 1, dpr = 1, main, blur = []; const up = [];
  const tri = new T.BufferGeometry(); tri.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fs = new T.Scene(), quad = new T.Mesh(tri, null), oc = new T.Camera(); quad.frustumCulled = false; fs.add(quad);
  const FV = "varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", pass = (frag, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: FV, fragmentShader: frag, uniforms: u }), v2 = () => ({ value: new T.Vector2() }), nul = () => ({ value: null });
  const pBright = pass("uniform sampler2D a; uniform vec2 p; varying vec2 vU; vec3 g(vec2 o) { vec4 c = texture2D(a, vU + o * p); float l = max(c.r, max(c.g, c.b)); return min(c.rgb, 1.6) * (clamp(c.a, 0., 1.) + smoothstep(1.06, 1.5, l) * .5); } void main() { gl_FragColor = vec4((g(vec2(-1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1.))) * .25, 1.); }", { a: nul(), p: v2() });
  const pDown = pass("uniform sampler2D a; uniform vec2 p; varying vec2 vU; void main() { vec3 c = texture2D(a, vU).rgb * 4.; c += texture2D(a, vU + p).rgb + texture2D(a, vU - p).rgb + texture2D(a, vU + vec2(p.x, -p.y)).rgb + texture2D(a, vU - vec2(p.x, -p.y)).rgb; gl_FragColor = vec4(c / 8., 1.); }", { a: nul(), p: v2() });
  const pUp = pass("uniform sampler2D a, b; uniform vec2 p; uniform float k; varying vec2 vU; void main() { vec3 c = texture2D(a, vU + vec2(-2. * p.x, 0.)).rgb + texture2D(a, vU + vec2(2. * p.x, 0.)).rgb + texture2D(a, vU + vec2(0., 2. * p.y)).rgb + texture2D(a, vU + vec2(0., -2. * p.y)).rgb; c += 2. * (texture2D(a, vU + p).rgb + texture2D(a, vU - p).rgb + texture2D(a, vU + vec2(p.x, -p.y)).rgb + texture2D(a, vU - vec2(p.x, -p.y)).rgb); gl_FragColor = vec4(c / 12. * k + texture2D(b, vU).rgb, 1.); }", { a: nul(), b: nul(), p: v2(), k: { value: 0.86 } });
  // the last pass: glow, speed lines from the centre of the circle and the hit frame in two inks
  const pOut = pass(`uniform sampler2D a, b; uniform float t, uHit, uLines, uAsp, uDark; uniform vec2 uC; varying vec2 vU; float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    void main() { vec4 s = texture2D(a, vU); vec3 c = s.rgb + texture2D(b, vU).rgb * mix(.55, .80, uDark); if (uLines + uHit > .001) { vec2 q = (vU - uC) * vec2(uAsp, 1.); float an = atan(q.y, q.x) * 23.9, l = length(q), i = floor(an), f = abs(fract(an) - .5), k = h(vec2(i, floor(t * 14.)));
      float ln = smoothstep(.5, .0, f + (1. - k) * .55) * smoothstep(.30 + .34 * h(vec2(i, 3.)), 1.0, l) * step(.38, k); c = mix(c, vec3(1., .985, .92), ln * uLines);
      if (uHit > .001) { float y = dot(c, vec3(.35, .45, .2)) + ln * .5; vec3 ink = mix(vec3(.02, .06, .30), vec3(1., .975, .86), smoothstep(.50, .53, y)); ink = mix(ink, vec3(1., .74, .10), step(.12, c.r - c.b) * step(.45, y)); c = mix(c, ink, uHit); } }
      vec2 z = vU - .5; c *= 1. - dot(z, z) * .26; c = c / (1. + max(max(c.r, max(c.g, c.b)) - 1., 0.) * .4); c += (h(gl_FragCoord.xy + t) - .5) / 110.; gl_FragColor = vec4(c, 1.); }`, { a: nul(), b: nul(), t: { value: 0 }, uHit: { value: 0 }, uLines: { value: 0 }, uAsp: { value: 1 }, uDark: U.uEcl, uC: { value: new T.Vector2(0.5, 0.5) } });
  const run = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(fs, oc); };
  function resize(w = innerWidth, h = innerHeight) {
    W = Math.max(2, w); H = Math.max(2, h); const s = STEPS[step]; dpr = Math.min(devicePixelRatio || 1, s.d); if (step > 3) dpr = s.d * Math.min(devicePixelRatio || 1, 1.4); if (low) dpr = Math.min(devicePixelRatio || 1, step < 4 ? 1.7 : step < 5 ? 1.35 : 1.05);
    r.setPixelRatio(dpr); r.setSize(W, H, false); const pw = Math.max(2, Math.round(W * dpr)), ph = Math.max(2, Math.round(H * dpr)); [main, ...blur].forEach((t) => t && t.dispose());
    main = new T.WebGLRenderTarget(pw, ph, { samples: s.aa, generateMipmaps: false, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false }); blur = []; let bw = pw >> 1, bh = ph >> 1; for (let i = 0; i < 5; i++) { bw = Math.max(bw >> 1, 2); bh = Math.max(bh >> 1, 2); blur.push(new T.WebGLRenderTarget(bw, bh, { depthBuffer: false })); }
  }

  /* ---------- camera ---------- */
  const pose = () => ({ p: new T.Vector3(), q: new T.Quaternion(), f: 40, ox: 0, oy: 0 }), v1 = new T.Vector3(), v3 = new T.Vector3(), m4 = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  const aim = (o, p, look, f, ox = 0, oy = 0) => { o.p.set(...p); o.q.setFromRotationMatrix(m4.lookAt(o.p, v1.set(...look), UP)); o.f = f; o.ox = ox; o.oy = oy; return o; };
  const blend = (o, b, t) => { if (t <= 0) return o; if (t > 1) t = 1; o.p.lerp(b.p, t); o.q.slerp(b.q, t); o.f = mix(o.f, b.f, t); o.ox = mix(o.ox, b.ox, t); o.oy = mix(o.oy, b.oy, t); return o; };
  const A = pose(), B = pose(), now = pose(), tall = () => W < H * 0.92, mid = () => !tall() && W < H * 1.45;
  /* how far the camera must stand so that a thing of a given half width and half height fits its part of the window */
  const back = (hw, hh, fov, px, py) => { const t = Math.tan(fov * PI / 360); return Math.max(hw / (t * W / H * px), hh / (t * py)); };
  const VIEW = {
    draw(o) { const f = 40, dir = [0, 0.80, 0.60]; if (tall()) { const d = back(10.4, 8.4, f, 0.97, 0.52); return aim(o, [0, d * dir[1], d * dir[2]], [0, 0, 0], f, 0, 0.17); } const d = back(10.3, 8.5, f, mid() ? 0.66 : 0.60, 0.88); return aim(o, [0, d * dir[1], d * dir[2]], [0, 0, 0.1], f, mid() ? 0.33 : 0.36, -0.045); },
    rite(o) { return tall() ? aim(o, [1.2, 1.1, 19], [0.6, 9.5, 0], 66, 0, 0) : aim(o, [-1.6, 1.15, 15.5], [1.0, 7.4, 0], 58, 0.05, 0); },
    card(o) { const f = 36; if (tall()) { const [a, b] = api.fit, d = back(2.28, 3.45, f, 0.80, (b - a) * 0.93); return aim(o, [0, 3.0, d], [0, 3.0, 0], f, 0, 0.965 - a - b); } const d = back(2.3, 3.5, f, 0.5, 0.735); return aim(o, [0, 2.7, d], [0, 2.7, 0], f, mid() ? 0.44 : 0.30, -0.19); },
    about(o) { const f = 36; if (tall()) { const [a, b] = api.fit, d = back(2.28, 3.45, f, 0.74, (b - a) * 0.86); return aim(o, [0, 3.0, d], [0, 3.0, 0], f, 0, 0.965 - a - b); } const d = back(2.3, 3.5, f, 0.5, 0.735); return aim(o, [0, 2.7, d], [0, 2.7, 0], f, mid() ? 0.5 : 0.46, -0.19); },
    form(o) { const f = 40; const d = tall() ? back(10.4, 10, f, 1.7, 1.2) : back(10.4, 9.8, f, 1.1, 1.06); return aim(o, [0, d * 0.97, d * 0.24], [0, 0, 0], f, 0, 0); },
    end(o) { const f = 40, dir = [0, 0.80, 0.60]; if (tall()) { const [a, b] = api.room, d = back(10.4, 8.6, f, 0.97, Math.max(0.2, b - a)); return aim(o, [0, d * dir[1], d * dir[2]], [0, 0, 0], f, 0, 1.03 - a - b); } const d = back(10.4, 8.5, f, 0.9, 0.665); return aim(o, [0, d * dir[1], d * dir[2]], [0, 0, 0.1], f, 0, 0.145); },
  };
  function lens(c, o) { c.fov = o.f; c.aspect = W / H; c.updateProjectionMatrix(); c.projectionMatrix.elements[8] = -o.ox; c.projectionMatrix.elements[9] = -o.oy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }

  /* ---------- the ritual: everything as a function of its time ---------- */
  const F = floor.u; let shake = 0;
  function rite(k) { // k 0..1; returns the weights of the cameras
    const o = { low: 0, card: 0, in: 0 }; if (k == null) { F.uPil.value = F.uOut.value = F.uWaveA.value = 0; U.uGold.value = 0; U.uPillarSh.value = 0; U.uMoon.value = 1; U.uEcl.value = 0; return o; }
    o.low = io(k / 0.20); o.card = io((k - 0.70) / 0.26); const dark = ss(0.07, 0.24, k) * (1 - ss(0.70, 0.84, k)); U.uEcl.value = dark; U.uMoon.value = k < 0.45 ? 1 - ss(0.02, 0.26, k) : -ss(0.68, 0.86, k);
    F.uWave.value = mix(-2, 26, clamp((k - 0.01) / 0.34)); F.uWaveA.value = 2.3 * ss(0, 0.06, k) * (1 - ss(0.26, 0.42, k)); if (k > 0.66) { F.uWave.value = mix(1, 34, (k - 0.66) / 0.34); F.uWaveA.value = 1.5 * ss(0.66, 0.7, k) * (1 - ss(0.78, 1, k)); }
    F.uPil.value = clamp((k - 0.14) / 0.42); F.uOut.value = clamp((k - 0.68) / 0.32); F.uSpin.value = -7 * k * k + 1.5 * k; U.uGold.value = ss(0.10, 0.34, k) * (1 - ss(0.72, 0.95, k)); U.uPillarSh.value = ss(0.3, 0.5, k) * (1 - ss(0.68, 0.72, k)); o.in = clamp((k - 0.68) / 0.26); return o;
  }

  /* ---------- one frame ---------- */
  function draw() {
    const t = U.uTime.value; r.info.reset(); cam.position.copy(now.p); cam.quaternion.copy(now.q); lens(cam, now); cam.updateMatrixWorld(); v3.set(0, 1, 0.5).unproject(cam).sub(cam.position).normalize(); const high = v3.y > -0.13; world.sky.visible = world.far.visible = world.clouds.visible = high; // looking down there is only the floor
   
    v3.set(0, api.focusY, 0).project(cam); pOut.uniforms.uC.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5); pOut.uniforms.uAsp.value = W / H;
    r.setRenderTarget(main); r.clear(true, true, true); r.render(scene, cam);
    pBright.uniforms.a.value = main.texture; pBright.uniforms.p.value.set(1 / main.width, 1 / main.height); run(pBright, blur[0]); for (let i = 1; i < 5; i++) { pDown.uniforms.a.value = blur[i - 1].texture; pDown.uniforms.p.value.set(1 / blur[i - 1].width, 1 / blur[i - 1].height); run(pDown, blur[i]); }
    let src = blur[4]; for (let i = 3; i >= 0; i--) { const dst = up[i] && up[i].width === blur[i].width && up[i].height === blur[i].height ? up[i] : (up[i] && up[i].dispose(), (up[i] = new T.WebGLRenderTarget(blur[i].width, blur[i].height, { depthBuffer: false }))); pUp.uniforms.a.value = src.texture; pUp.uniforms.b.value = blur[i].texture; pUp.uniforms.p.value.set(0.5 / src.width, 0.5 / src.height); run(pUp, dst); src = dst; }
    pOut.uniforms.a.value = main.texture; pOut.uniforms.b.value = src.texture; pOut.uniforms.t.value = t % 10; run(pOut, null);
  }
  let last = 0, id = 0, warm = 0, times = [];
  function frame(ts) {
    id = requestAnimationFrame(frame); const raw = last ? (ts - last) / 1000 : 0.016, dt = Math.min(raw, 0.05); last = ts; tick(dt);
    if (q == null && !document.hidden && raw < 0.4 && ++warm > 40) { times.push(raw); if (times.length > 50) { times.sort((a, b) => a - b); const slow = times[36] > 0.0215; times = []; if (slow && step < STEPS.length - 1) { step++; warm = 0; resize(W, H); } } }
  }
  const mouse = { x: 0, y: 0 }; let hit = 0, lines = 0, p0 = null;
  function tick(dt) {
    U.uTime.value += dt; const p = plan(dt), t = U.uTime.value, k = rite(p.rite); p0 = p.cardId; if (p.wave != null) { F.uWave.value = mix(0, 40, p.wave); F.uWaveA.value = 1.5 * (1 - p.wave) * ss(0, 0.08, p.wave); } hit = Math.max(0, hit - dt / 0.16); lines = Math.max(0, lines - dt / 0.75); pOut.uniforms.uHit.value = hit > 0 ? 1 : 0; pOut.uniforms.uLines.value = Math.min(1, lines * 1.6) * 0.92;
    F.uDraw.value = p.draw; F.uGauge.value = p.gauge; F.uGuest.value = p.guest; U.uShade.value = p.shade; if (F.uSwap.value < 1) F.uSwap.value = Math.min(1, F.uSwap.value + dt / 1.75); if (F.uLay.value < 1) F.uLay.value = Math.min(1, F.uLay.value + dt / api.layFor); floor.ink(p.inkDrawn, p.guest);
    const views = p.views; VIEW[views[0]](A); if (views[2] > 0) blend(A, VIEW[views[1]](B), io(views[2])); if (k.low > 0) blend(A, VIEW.rite(B), k.low); const inn = p.rite == null ? p.card : Math.max(k.card, 0); if (inn > 0) blend(A, VIEW[p.cardView || "card"](B), p.rite == null ? io(inn) : k.card);
    mouse.x += (p.mouse[0] - mouse.x) * (1 - Math.exp(-dt * 4)); mouse.y += (p.mouse[1] - mouse.y) * (1 - Math.exp(-dt * 4)); const near = 1 - 0.75 * (1 - Math.max(inn, k.low)); v1.set(1, 0, 0).applyQuaternion(A.q); A.p.addScaledVector(v1, mouse.x * 0.75 * near); A.p.y = Math.max(0.6, A.p.y + mouse.y * -0.28 * near);
    if (p.rite != null) { shake = (ss(0.10, 0.2, p.rite) * (1 - ss(0.5, 0.7, p.rite))) * 0.05 + hit * 0.10; A.p.x += Math.sin(t * 61) * shake; A.p.y += Math.sin(t * 73) * shake; }
    now.p.copy(A.p); now.q.copy(A.q); now.f = A.f; now.ox = A.ox; now.oy = A.oy; if (api.debug) aim(now, ...api.debug);
    card.update(t, dt, { id: p.cardId, in: p.rite == null ? p.card : k.in, rite: p.rite != null, open: p.open, flip: p.flip, mouse, dim: 1 - U.uEcl.value * 0.75 }); draw();
  }

  /* ---------- the hand ---------- */
  const ray = new T.Vector3(), org = new T.Vector3();
  const api = {
    T, U, F, r, cam, scene, floor, world, card, VIEW, debug: null, layFor: 1.9, room: [0.07, 0.5], fit: [0.07, 0.66], /* phones: which part of the height is free for the last circle and for the card */ focusY: 0, now,
    info: () => ({ step, dpr, calls: r.info.render.calls, tris: r.info.render.triangles, tiles: floor.count }), get step() { return step; }, set step(v) { step = clamp(v, 0, STEPS.length - 1); resize(W, H); }, resize, tick,
    start() { last = 0; cancelAnimationFrame(id); id = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(id); id = 0; },
    strike(k = 1) { hit = 0.8 * k; lines = 1; },
    speed(k) { lines = Math.max(lines, k); },
    /* a point of the window on the floor, in the unit disc (y up) */
    pick(x, y) { ray.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(cam); org.copy(cam.position); ray.sub(org); if (ray.y > -1e-3) return null; const k = -org.y / ray.y; return [(org.x + ray.x * k) / R, -(org.z + ray.z * k) / R]; },
    place(x, y, h = 0) { v3.set(x * R, h, -y * R).project(cam); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H]; },
    /* the rectangle of the card on the screen when it faces the viewer: centre x, y, height */
    cardRect(view = "card") { VIEW[view](B); const c = cam.clone(); c.position.copy(B.p); c.quaternion.copy(B.q); lens(c, B); c.updateMatrixWorld(); const f = card.frame, a = v3.set(0, f.top, 0).project(c).clone(), b = v3.set(0, f.bottom, 0).project(c); return { x: (a.x * 0.5 + 0.5) * W, y: (0.5 - (a.y + b.y) * 0.25) * H, h: (a.y - b.y) * 0.5 * H, w: (a.y - b.y) * 0.5 * H * f.ratio }; },
    /* the circle on the screen in one of the standing views: centre and half axes */
    disc(view) { VIEW[view](B); const c = cam.clone(); c.position.copy(B.p); c.quaternion.copy(B.q); lens(c, B); c.updateMatrixWorld(); const at = (x, z) => { v3.set(x, 0, z).project(c); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H]; }, a = at(-R, 0), b = at(R, 0), u = at(0, -R), d = at(0, R); return { x: (a[0] + b[0]) / 2, y: (u[1] + d[1]) / 2, rx: (b[0] - a[0]) / 2 * 1.03, ry: (d[1] - u[1]) / 2 }; },
    /* build a card and its shaders ahead of time */
    async warm(id) { const s = card.scene(id); if (s.warm) return; s.warm = true; card.name(id); const vis = card.g.visible; card.g.visible = true; s.inside.visible = s.out.visible = true; try { r.setRenderTarget(main); const w = r.compileAsync(card.g, cam, scene); r.setRenderTarget(null); s.inside.visible = s.out.visible = p0 === id; card.g.visible = vis; await w; } catch (e) { /* it will be built when it is shown */ } },
    hover(p, k) { if (!p) { F.uPt.value.z += (0 - F.uPt.value.z) * 0.1; return; } const u = PI / floor.n; let a = Math.atan2(p[0], p[1]); a = ((a % (2 * u)) + 2 * u) % (2 * u); a = Math.min(a, 2 * u - a); const l = Math.hypot(p[0], p[1]) * R; F.uPt.value.set(Math.sin(a) * l, Math.cos(a) * l, F.uPt.value.z + (k - F.uPt.value.z) * 0.18, 0.85); },
    async ready() { // all the shaders are built and drawn once behind the loading screen
      resize(W, H); const hid = []; scene.traverse((o) => { if (!o.visible) { o.visible = true; hid.push(o); } }); const fc = []; scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; fc.push(o); } }); r.setRenderTarget(main); const wait = r.compileAsync(scene, cam); r.setRenderTarget(null); await wait; VIEW.draw(now); await new Promise((ok) => setTimeout(ok, 20)); draw(); await new Promise((ok) => setTimeout(ok, 20)); hid.forEach((o) => { o.visible = false; }); fc.forEach((o) => { o.frustumCulled = true; });
    },
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.onLost && api.onLost(); });
  return api;
}
