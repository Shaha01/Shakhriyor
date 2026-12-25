/* ==========================================================
   CORE · the picture
   Camera, light, the wind tunnel, the robot and what his parts can do. main.js says where we are on the page (plan), this file draws it.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { Robot, read, studio, halo } from "./robot.js?v=1aeadbef";
import { makeFace, makeDecal } from "./face.js?v=4691cd3a";
import { makeAir } from "./air.js?v=6d30b35f";
import { makeTrack, makeBolts, makeBeam, makePong, makeStickers, makeSheet } from "./acts.js?v=a30a1c86";
import { makeGame } from "./pong.js?v=9ed52f58";
const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, V = (...a) => new T.Vector3(...a);

export async function createEngine({ canvas, url, low, q, plan, skills, onBytes, onGame }) {
  const data = await read(url, onBytes);
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance", stencil: false }); r.toneMapping = T.ACESFilmicToneMapping; r.autoClear = false; r.info.autoReset = false;
  const dbg = r.getContext().getExtension("WEBGL_debug_renderer_info"), weak = /intel|mali|adreno [1-6]|swiftshader|basic render/i.test(dbg ? String(r.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "");
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.3, 80), face = makeFace(), decal = makeDecal(), bot = new Robot(data, { decal, led: face.tex }), air = makeAir(low || weak);
  scene.environment = studio(r); const key = new T.DirectionalLight("#ffffff", 1), rim = new T.DirectionalLight("#ffffff", 1), sky = new T.HemisphereLight("#ffffff", "#000000", 1); key.position.set(-4, 6, 6); rim.position.set(5, 3, -4); scene.add(key, rim, sky, air.wall, air.wind, air.rain, air.snow, air.sparks, bot.root);

  /* ---------- what the parts carry ---------- */
  const track = makeTrack(), bolts = makeBolts(), beam = makeBeam(), pongKit = makePong(), stickers = makeStickers(skills), sheet = makeSheet(), sun = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: "#ffe2a0", blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }));
  const palm = new T.Group(), lean = new T.Quaternion().setFromEuler(new T.Euler(0.62, 0, 0)), hq = new T.Quaternion(); palm.position.set(-0.04, 0.56, 0.34); palm.add(track.g); bot.nodes.handL.add(palm); air.flame.position.set(0, -1.46, 0); bot.nodes.body.add(air.flame); bot.root.add(stickers.g, sheet.mesh); sun.position.set(2.6, 4.9, -5); sun.scale.setScalar(7); sun.renderOrder = -5; sun.visible = false; scene.add(bolts.mesh, beam.mesh, pongKit.g, sun);
  { const f = V(-1.66, -0.60, 0.98).sub(V(-2.02, -0.55, -0.22)).normalize(), z = V(0, 1, 0).addScaledVector(f, -f.y).normalize(), x = f.clone().cross(z), b = pongKit.bat; b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, f, z)); b.position.copy(f).multiplyScalar(0.10).addScaledVector(z, 0.11); bot.nodes.handR.add(b); }

  /* ---------- picture size: steps down on slow chips ---------- */
  const STEPS = [1.75, 1.5, 1.25, 1, 0.88, 0.77, 0.67, 0.58], top = STEPS.length - 1; let step = q != null ? q : low ? 1 : weak ? 3 : (devicePixelRatio || 1) > 1.2 ? 1 : 3, W = 1, H = 1, dpr = 1;
  function resize(w = innerWidth, h = innerHeight) { W = w; H = h; const real = devicePixelRatio || 1, s = STEPS[step]; dpr = low ? Math.min(real, [2, 1.75, 1.5, 1.35, 1.2, 1, 0.9, 0.8][step]) : s >= 1 ? Math.min(real, s) : s * Math.min(real, 1.25); r.setPixelRatio(dpr); r.setSize(w, h, false); air.U.uPx.value.set(1.15 / w, 1.15 / h); }

  /* ---------- camera: the asked metres fill the asked rectangle ---------- */
  function shoot(P) {
    const [x0, x1, y0, y1] = P.rect, sc = Math.min((x1 - x0) / P.span[0], (y1 - y0) / P.span[1]), d = P.dist, f = clamp(2 * Math.atan(H / 2 / sc / d) * 180 / PI, 8, 100), cx = (x0 + x1) / W - 1, cy = 1 - (y0 + y1) / H; api.scale = sc;
    cam.position.set(P.at[0], P.at[1] + Math.sin(P.el) * d, P.at[2] + Math.cos(P.el) * d); cam.lookAt(P.at[0], P.at[1], P.at[2]); cam.fov = f; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -cx; cam.projectionMatrix.elements[9] = -cy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    air.wall.material.uniforms.at.value.set((x0 + x1) / 2 / W, 1 - (y0 + y1) / 2 / H, W / H);
  }
  const v = V(), v2 = V(), tipA = V(), tipB = V(), c4 = [V(), V(), V(), V()], hx = V(), hy = V();
  const ray = (x, y, z) => { v.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(cam).sub(cam.position); const k = (z - cam.position.z) / v.z; return v2.copy(cam.position).addScaledVector(v, k).clone(); };

  /* ---------- one frame ---------- */
  let flash = 0, nextStrike = 0.6, arc = 0, bg = [new T.Color(), new T.Color()]; const airS = air.U.uS.value;
  function tick(dt) {
    const P = plan(dt, bot.t); air.tick(dt); shoot(P); face.tick(dt); if (P.air == null) P.air = 0.25;
    // weather
    const w = P.act; air.rain.material.uniforms.uA.value = w.rain; air.rain.visible = w.rain > 0.01; air.snow.material.uniforms.uA.value = w.snow; air.snow.visible = w.snow > 0.01; sun.visible = w.sun > 0.01; sun.material.opacity = w.sun * 0.85; flash *= Math.exp(-dt * 7); arc -= dt; bot.nodes.head.updateWorldMatrix(true, false); tipA.set(0.5, 1.47, -0.68).add(v.set(0, 2.12 - 1.18, 0.05)); tipB.copy(tipA); tipB.x *= -1; bot.nodes.head.localToWorld(tipA); bot.nodes.head.localToWorld(tipB);
    if (w.storm > 0.4) { nextStrike -= dt; if (nextStrike <= 0 || P.strike) { P.strike = false; nextStrike = 1.5 + Math.random() * 2.4; const a = Math.random() < 0.5 ? tipA : tipB; bolts.draw(0, v.set(a.x + (Math.random() - 0.5) * 3, 7.5, -0.6).clone(), a, 0.16, 0.13, cam.position); flash = 1; arc = 0.55; bot.hit(-0.5, (Math.random() - 0.5) * 0.5); onGame("strike"); } if (arc > 0 || Math.random() < dt * 3) { if (arc <= 0) arc = 0.10; bolts.draw(1, tipA, tipB, 0.30, 0.05, cam.position); bolts.draw(2, tipB, tipA, 0.34, 0.04, cam.position); } } if (flash < 0.12) bolts.hide(0); if (arc <= 0) { bolts.hide(1); bolts.hide(2); } bolts.mesh.visible = w.storm > 0.05; bolts.mesh.material.uniforms.uK.value = w.storm; P.air = Math.max(P.air, w.storm * (0.35 + flash), w.rain * 0.25);
    // light
    bg[0].copy(P.A); bg[1].copy(P.B); air.wall.material.uniforms.a.value.set(bg[0].r, bg[0].g, bg[0].b); air.wall.material.uniforms.b.value.set(bg[1].r, bg[1].g, bg[1].b); air.wall.material.uniforms.flash.value = flash * 0.8 * w.storm; scene.environmentIntensity = P.env + flash * 0.9 * w.storm; key.color.copy(P.keyC); key.intensity = P.key; rim.color.copy(P.rimC); rim.intensity = P.rim + flash * 5 * w.storm; sky.color.copy(P.skyC); sky.groundColor.copy(P.skyG); sky.intensity = P.hemi;
    air.U.uLine.value.copy(P.lineC); air.U.uK.value = P.lineK; air.U.uCoreK.value = P.power * P.coreAir; air.U.uRun.value += dt * P.wind; air.U.uUp.value = P.up; air.U.uClear.value.set(P.clear[0], P.clear[1], W * dpr, P.clear[2]);
    // the robot
    bot.shared.tint.value.copy(P.neonC); P.poses.R = w.pong > 0.02 ? batPose(P) : P.poses.R; bot.update(dt, P); bot.root.updateMatrixWorld(true);
    { const o = bot.root, B = ease(P.q.body), k = 1 - 0.0; const put = (i, x, y, z, R) => { v.set(x, y, z).applyMatrix4(o.matrixWorld); if (P.up > 0) { v.y -= 0.9; const a = P.up * PI / 2, c = Math.cos(a), s = Math.sin(a), X = v.x * c - v.y * s, Y = v.x * s + v.y * c; v.x = X; v.y = Y + 0.9; } airS[i].set(v.x, v.y, v.z, R * k); }; put(0, 0, 0, 0, 0.34 + 0.74 * B); put(1, 0, 2.15, 0, 0.98 * ease(P.q.head)); put(2, 1.62, 0.55, 0, 0.66 * ease(P.q.armL)); put(3, -1.62, 0.55, 0, 0.66 * ease(P.q.armR)); put(4, 0, -1.1, 0, 0.42 * B); }
    air.flame.visible = P.flame > 0.02 && P.q.body > 0.9; air.flame.material.uniforms.uL.value = P.flame * 2.6;
    // on the palm, round the core, in both hands
    track.tick(dt, w.track); if (track.g.visible) { bot.nodes.handL.getWorldQuaternion(hq); palm.quaternion.copy(hq.invert()).multiply(lean); } // the circuit leans to the guest, whatever the hand does
    stickers.tick(bot.t, w.about, P.stick || 1, P.ring || 1.75); sheet.mesh.visible = P.sheet.k > 0.01; if (sheet.mesh.visible) { const s = P.sheet; sheet.mesh.position.set(s.x, s.y, s.z); sheet.mesh.rotation.set(s.rx, s.ry, s.rz); sheet.mesh.scale.setScalar(s.k); sheet.letter(s.letter); }
    // the projector
    beam.mesh.visible = w.beam > 0.01 && !!P.film; if (beam.mesh.visible) { const f = P.film, x = [f[0], f[2], f[2], f[0]], y = [f[1], f[1], f[3], f[3]]; v.set(0, 2.24 - 1.18, 0.93); bot.nodes.head.localToWorld(v); const from = v.clone(), z = from.z + 0.9; for (let i = 0; i < 4; i++) c4[i].copy(ray(x[i], y[i], z)); hx.set(0.52, 0, 0).transformDirection(bot.nodes.head.matrixWorld).multiplyScalar(0.52); hy.set(0, 0.15, 0); beam.mesh.material.uniforms.uK.value = w.beam; beam.mesh.material.uniforms.uT.value += dt; beam.aim(from, [hx, hy], c4); }
    // the ball
    pongKit.bat.visible = w.pong > 0.02; pongKit.bat.scale.setScalar(Math.max(0.001, ease(w.pong))); game.tick(dt, w.pong, (p) => { p.set(0, 0.92, 0.05); pongKit.bat.localToWorld(p); }); if (!api.blind) draw();
  }
  const bp = { t: V(), p: V(-0.9, -0.55, -0.35).normalize(), d: V(-0.12, 1, 0.05).normalize(), b: V(0, 0, -1), fast: 13 };
  function batPose(P) { const g = game; if (g.flat) { bp.d.set(0.25, 0.12, 1).normalize(); bp.b.set(0, -1, 0.1).normalize(); bp.t.copy(g.reach).addScaledVector(bp.d, -1.0); bp.fast = 6; } else { bp.d.set(-0.16, 1, 0.10 + g.swing * 0.5).normalize(); bp.b.set(0.05, g.swing * 0.45, -1).normalize(); bp.t.copy(g.reach).addScaledVector(bp.d, -1.0); bp.t.z -= 0.14 - g.swing * 0.42; bp.fast = 15; } void P; return bp; }
  function draw() { r.info.reset(); clock(true); r.setRenderTarget(null); r.clear(); r.render(scene, cam); clock(false); }

  // fewer pixels only help when the picture is the slow part. Where the browser can time the graphics chip, it is asked; elsewhere a step that wins nothing is taken back
  let last = 0, raf = 0, warm = 0, times = []; const gl = r.getContext(), TQ = q == null ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null, asked = []; let gpu = [], open = null, shots = 0, tried = null, holdTill = 0, fails = 0;
  function clock(start) { if (!TQ) return; if (start) { while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) { const a = asked.shift(); if (!gl.getParameter(TQ.GPU_DISJOINT_EXT)) { gpu.push(gl.getQueryParameter(a, gl.QUERY_RESULT) / 1e6); if (gpu.length > 24) gpu.shift(); } gl.deleteQuery(a); } if (++shots % 7 === 0 && asked.length < 4) { open = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, open); } } else if (open) { gl.endQuery(TQ.TIME_ELAPSED_EXT); asked.push(open); open = null; } }
  const gpuMs = () => { if (gpu.length < 6) return null; const a = gpu.slice().sort((x, y) => x - y); return a[a.length >> 1]; }, setStep = (s) => { step = s; warm = 0; gpu = []; resize(W, H); };
  function judge(mean, ts) { const g = gpuMs(); if (g != null) { if (tried) { const p = tried; tried = null; if (g > p.g * 0.92 && mean > 0.0188) { holdTill = ts + 20000; setStep(p.step); return; } } if (mean > 0.0188 && g > 10.5 && step < top && ts > holdTill) { tried = { g, step }; setStep(step + 1); } return; } if (tried) { const p = tried; tried = null; if (mean > p.mean * 0.9 && mean > 0.0178) { fails++; holdTill = ts + 9000 * fails * fails; setStep(p.step); return; } } if (mean > 0.0188 && step < top && ts > holdTill) { tried = { mean, step }; setStep(step + 1); } }
  function frame(ts) { raf = requestAnimationFrame(frame); const raw = last ? (ts - last) / 1000 : 0.016; last = ts; tick(clamp(raw, 0.001, 0.05)); if (q == null && !document.hidden && raw < 0.4 && ++warm > 40) { times.push(raw); if (times.length > 60) { times.sort((a, b) => a - b); const mean = times.slice(0, 55).reduce((a, b) => a + b, 0) / 55; times = []; judge(mean, ts); } } }

  const api = { T, r, scene, cam, bot, air, face, decal, track, stickers, sheet, resize, tick, draw, ray, blind: false, scale: 1, court: [0, 1, 0, 1], phone: false, local: (p) => bot.root.worldToLocal(p), screen: (p) => { v.copy(p).project(cam); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }, burst(node, dx = 0, dy = 0, dz = 0) { bot.nodes[node].getWorldPosition(v); v.x += dx; v.y += dy; v.z += dz; air.burst(v); },
    info: () => ({ step, gpu: gpuMs(), dpr, weak, calls: r.info.render.calls, tris: r.info.render.triangles, w: canvas.width, h: canvas.height }), get step() { return step; }, set step(s) { step = s; resize(W, H); },
    start() { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(raf); raf = 0; },
    // everything is drawn once behind the curtain, hidden parts too: otherwise the driver prepares them in the middle of a scroll
    async ready() { resize(); api.blind = true; tick(0.001); api.blind = false; const off = []; scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true; } }); await r.compileAsync(scene, cam); draw(); off.forEach((o) => { o.visible = false; }); tick(0.001); } };
  const game = makeGame(pongKit, api, onGame); api.game = game; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.onLost && api.onLost(); }); return api;
}
