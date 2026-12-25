/* ==========================================================
   ARSENAL: the running scene. The insert is locked to the page: one unit is one CSS pixel, the surface of the foam is the plane of the screen,
   so nests and letters are cut exactly where the page has its boxes. Objects leave the nests, turn in the hand of the guest, trays run as a reel, the lid opens and closes.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, thingMaterial, noiseTexture, STUDIO } from "./shaders.js?v=f08eef20";
import { F, foamMaterial, buildSlab, textCut, nestCut, rectCut, shapeCut, fitNest, hasGlyph, createMask } from "./foam.js?v=847c4d59";
import { prepare, dress, applyShade, shadeCount, rest, thin } from "./prep.js?v=8d6a4aa8";
import { createFinishes, FIRST } from "./finish.js?v=89462934";
import { buildItem as itemA } from "./items-a.js?v=6adf97a1";
import { buildItem as itemB } from "./items-b.js?v=560ec01f";
import { buildCase } from "./case.js?v=adb075be";
import { NESTS } from "./nests.js?v=3a87f73b";

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mod = (a, n) => ((a % n) + n) % n;
const FROM_B = ["weather", "cinema", "kana"], TILT = 0.62, EYE = 1.5;
export { hasGlyph, FIRST, NESTS };
const kin = (id) => id.split("-")[0]; // box-2 is one more box

export async function createEngine({ canvas, low, q, projects, tools, calm }) {
  T.ColorManagement.enabled = true; const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.info.autoReset = false; r.autoClear = false; r.setClearColor(0x000000, 1);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), mask = createMask(r, low); cam.matrixAutoUpdate = false; noiseTexture(r); const fin = createFinishes(r, low ? 768 : 1024), foamMat = foamMaterial(), eye = F.uEye, painters = Promise.all([...new Set(projects.map(kin))].map((id) => fin.compile(id))).catch(() => {}); // the shaders of the patterns are built while the objects are made

  /* ---------- objects ---------- */
  const [idx, bin] = await Promise.all([fetch(new URL("shade.json?v=27a22b16", import.meta.url)).then((x) => x.json()), fetch(new URL("shade.bin?v=34b0e9ea", import.meta.url)).then((x) => x.arrayBuffer())]).then(([i, b]) => [i, new Uint8Array(b)]).catch(() => [{}, null]);
  const LCD = `precision highp float; varying vec2 vU; varying vec3 vN, vW; uniform sampler2D uT; uniform vec3 uEye; uniform float uLit, uGloss; ${STUDIO} void main() { vec3 N = normalize(vN), V = normalize(uEye - vW); if (dot(N, V) < 0.) N = -N; vec3 t = texture2D(uT, vU).rgb; t *= t; vec3 c = t * mix(.55 + .5 * sky(N).g, 1.15, uLit); float f = .04 + .96 * pow(1. - clamp(dot(N, V), 0., 1.), 5.); c += studio(reflect(-V, N), .10) * f * uGloss; gl_FragColor = vec4(show(c), 1.); }`;
  const flatMaterial = (tex, lit = 0, gloss = 1) => new T.ShaderMaterial({ vertexShader: "varying vec2 vU; varying vec3 vN, vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: LCD, uniforms: { ...U, uEye: eye, uT: { value: tex }, uLit: { value: lit }, uGloss: { value: gloss } } });
  const things = {}, all = [];
  function makeThing(id, opt = {}) {
    const kind = kin(id); let item; try { item = (FROM_B.includes(kind) ? itemB : itemA)(T, kind); } catch (e) { console.warn("arsenal: no object for", id, e); item = itemA(T, "box"); }
    const ready = prepare(T, item), n = shadeCount(ready); if (bin && idx[kind] && idx[kind][1] === n) applyShade(ready, bin, idx[kind][0]); else console.info("arsenal: no baked shade for", id, n);
    const mat = opt.mat || thingMaterial({ uEye: eye }), t = { id, item, ready, mat, group: item.group, nest: 1, tex: {} }, own = [];
    dress(T, ready, (p) => { if (p.kind === "counter" || p.kind === "photo" || p.kind === "back") { const m = flatMaterial(null, p.kind === "counter" ? (p.dash ? 1 : 0.35) : 0, p.kind === "photo" ? 0.22 : 1); t.tex[p.kind] = m; t.dash = p.dash || t.dash; return m; } if (p.kind === "glass") { const g = thingMaterial({ ...mat.uniforms, uAlpha: { value: p.opacity } }); g.transparent = true; g.depthWrite = false; return g; } own.push(p); return mat; });
    t.solid = ready.parts.filter((p) => p.kind === "solid" || p.kind === "glass"); t.group.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return t;
  }
  const guard = (g, get) => g.traverse((o) => { if (o.isMesh && o.material.uniforms && o.material.uniforms.uNest) o.onBeforeRender = () => { const u = o.material.uniforms, s = get(); u.uNest.value = s.nest; u.uSink.value = s.sink; o.material.uniformsNeedUpdate = true; }; });
  // the same object lies in the open case at the start and at the end of the page: light copies share geometry and paint
  const twin = (t, scale) => { const g = t.group.clone(true), c = { t, g, nest: 1, sink: 60, y: 0, f: null, k: 1, scale }; rest(t.item); g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.index && o.geometry.attributes.aCol && o.geometry.index.count > 1500) o.geometry = thin(T, o, low ? 0.008 : 0.004); }); guard(g, () => c); scene.add(g); g.visible = false; return c; };
  const pause = () => new Promise((ok) => setTimeout(ok));
  for (const id of projects) { const t = (things[id] = makeThing(id)); scene.add(t.group); t.state = { nest: 1, sink: 60 }; Object.assign(t, { k: 0, v: 0, want: 0, turn: new T.Quaternion(), wx: 0, wy: 0, held: false, insp: 0, zoom: 1, wipe: 1, idle: 0, time: 0, n: 0 }); guard(t.group, () => t.state); t.two = twin(t); all.push(t); await pause(); }
  const small = {}, toolMat = thingMaterial({ uEye: eye }); for (const id of [...tools, "token", "letter"]) { const t = makeThing(id, { mat: toolMat }); t.state = { nest: 1, sink: 30 }; t.k = 0; t.want = 0; t.v = 0; guard(t.group, () => t.state); scene.add(t.group); small[id] = t; } await pause();
  const box = buildCase(T, thingMaterial({ uEye: eye })); scene.add(box.lid, box.body, box.floor);

  /* ---------- painting: a new pattern rolls over the old one ---------- */
  function paint(id, n, roll = true) {
    const t = things[id], u = t.mat.uniforms, spare = t.spare || null, now = t.pic; const f = fin.paint(id, n, spare); t.spare = now; t.pic = f.t; t.n = n; t.about = f.about; if (now && roll) { u.uGa.value = now.textures[0]; u.uGb.value = now.textures[1]; t.wipe = 0; } else t.wipe = 1; u.uFa.value = f.t.textures[0]; u.uFb.value = f.t.textures[1]; u.uHas.value = 1; u.uWipe.value = t.wipe; wake(); return t;
  }
  const picture = (id, kind, canvasEl) => { const t = things[id] || small[id], m = t.tex[kind]; if (!m) return; const x = new T.CanvasTexture(canvasEl); x.generateMipmaps = true; x.minFilter = T.LinearMipmapLinearFilter; x.anisotropy = 8; if (m.uniforms.uT.value) m.uniforms.uT.value.dispose(); m.uniforms.uT.value = x; wake(); };

  /* ---------- the insert: pieces of foam from the boxes of the page ---------- */
  const slabs = {}; let foams = [];
  function layout(list) { // [{ id, x, y, w, h, texts: [[chars]], rects: [], shapes: [], nests: [{ id, box, angle }], tray, item }]: boxes in page coordinates
    for (const s of list) {
      const old = slabs[s.id], n1 = (v) => Math.round(v * 10) / 10, here = { w: n1(s.w), h: n1(s.h), texts: (s.texts || []).filter((c) => c.length).map((c) => c.map((g) => ({ ch: g.ch, size: n1(g.size), x: n1(g.x - s.x), y: n1(g.y - s.y) }))), rects: (s.rects || []).map((c) => ({ ...c, x: n1(c.x - s.x), y: n1(c.y - s.y), w: n1(c.w), h: n1(c.h) })), shapes: (s.shapes || []).map((c) => ({ ...c, loops: c.loops.map((l) => l.map(([x, y]) => [n1(x - s.x), n1(s.y - y)])) })), nests: (s.nests || []).map((n) => ({ id: n.id, angle: n.angle || 0, box: { x: n1(n.box.x - s.x), y: n1(n.box.y - s.y), w: n1(n.box.w), h: n1(n.box.h) } })) }, key = JSON.stringify(here);
      if (old && old.key === key) { Object.assign(old, { x: s.x, y: s.y, tray: s.tray, item: s.item }); old.mesh.position.set(s.x, -s.y + old.dy, 0); continue; }
      const fits = {}, cuts = [...here.texts.map(textCut), ...here.rects.map((c) => rectCut(c.x, c.y, c.w, c.h, c.r, c.depth)), ...here.shapes.map((c) => shapeCut(c.loops, c.depth))]; for (const n of here.nests) { const f = fitNest(kin(n.id), n.box, n.angle); cuts.push(nestCut(f)); fits[n.id] = f; }
      const g = buildSlab({ w: s.w, h: s.h, cuts, r: low ? 12 : 18, edge: low ? 3 : 4.5 }), mesh = old ? old.mesh : new T.Mesh(g, foamMat); if (old) { mesh.geometry.dispose(); mesh.geometry = g; } else scene.add(mesh); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.onBeforeRender = () => { F.uLid.value = s.id === lid.host ? dark : 0; foamMat.uniformsNeedUpdate = true; }; mesh.position.set(s.x, -s.y, 0); slabs[s.id] = { ...s, key, mesh, fits, dy: old ? old.dy : 0 };
    }
    for (const id in slabs) if (!list.some((s) => s.id === id)) { scene.remove(slabs[id].mesh); slabs[id].mesh.geometry.dispose(); delete slabs[id]; }
    foams = Object.values(slabs).map((s) => s.mesh); trays = Object.values(slabs).filter((s) => s.tray).sort((a, b) => a.tray - b.tray); cuts++; wake();
  }
  let trays = [], cuts = 0, masked = "", dark = 0; // dark: how much the lid hides the light of its piece
  const place = (g, s, f, z = 0) => { g.position.set(s.x + f.x, -s.y + s.dy + f.y, z); g.quaternion.setFromAxisAngle(Z, f.angle); g.scale.setScalar(f.k); };
  const Z = new T.Vector3(0, 0, 1), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), p1 = new T.Vector3(), p2 = new T.Vector3(), e1 = new T.Euler();

  /* ---------- window, camera ---------- */
  const STEPS = [1.5, 1.25, 1, 0.85, 0.72, 0.6]; const fineDots = (devicePixelRatio || 1) > 1.3, dbg = r.getContext().getExtension("WEBGL_debug_renderer_info"), weak = /intel|mali|adreno [1-6]|swiftshader|basic render/i.test(dbg ? String(r.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ""); let step = q != null ? q : low && fineDots ? 1 : weak ? 3 : 2, W = 1, H = 1, M = 0, dpr = 1; // fineDots: small pixels, phones; the other screens go below one picture pixel per screen pixel when they are slow; weak: built-in graphics start with a picture they can carry
  const view = { y: 0, zoom: 1, tilt: 0, ex: 0, ey: 0, sx: 0, sy: 0 }, mouse = { x: 0, y: 0, tx: 0, ty: 0 }; // y = scroll position
  function resize(w, h, margin) { W = w; H = h; M = margin; const d = devicePixelRatio || 1; dpr = low && fineDots ? Math.min(d, [2, 1.75, 1.5, 1.25, 1, 0.8][step]) : Math.min(Math.max(d, step > 2 ? 1 : d), STEPS[step]); if (!(low && fineDots) && step > 2) dpr = STEPS[step]; r.setPixelRatio(dpr); r.setSize(w, h + 2 * margin, false); mask.size(w * 1.3, (h + 2 * margin) * 1.3); masked = ""; wake(); }
  function lens() {
    const Hc = H + 2 * M, D = EYE * Hc * view.zoom, cx = W / 2 + view.sx, cy = -(view.y + H / 2) + view.sy, hw = W * view.zoom / 2, hh = Hc * view.zoom / 2, ex = view.ex * W, ey = view.ey * H, n = D * 0.10, k = n / D;
    q1.setFromAxisAngle(X, view.tilt); p1.set(ex, ey, D).applyQuaternion(q1).add(p2.set(cx, cy, 0)); eye.value.copy(p1); cam.near = n; cam.far = D * 5; cam.projectionMatrix.makePerspective((-hw - ex) * k, (hw - ex) * k, (hh - ey) * k, (-hh - ey) * k, n, D * 5); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.matrix.compose(p1, q1, p2.set(1, 1, 1)); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); cam.matrixWorldNeedsUpdate = false;
    F.uView.value.set(cx, cy, W * view.zoom / 2, Hc * view.zoom / 2); return { D, cx, cy, hw, hh };
  }

  /* ---------- the hand of the guest ---------- */
  function grab(id, dx, dy, dt) { const t = things[id]; if (!t) return; const s = 0.0068 * Math.min(1.6, 900 / Math.min(W, 900)); q2.setFromAxisAngle(Y, dx * s); q3.setFromAxisAngle(X, dy * s); t.turn.premultiply(q2).premultiply(q3); if (dt > 0) { t.wx = mix(t.wx, dy * s / dt, 0.5); t.wy = mix(t.wy, dx * s / dt, 0.5); } t.idle = 0; wake(); }

  /* ---------- one object: nest -> air -> hand ---------- */
  function pose(t, s, dt, V) {
    const f = s.fits[t.id]; if (!f) { t.group.visible = false; return; } const stiff = 46, damp = 9.2, n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { const h = dt / n; t.v += ((t.want - t.k) * stiff - t.v * damp) * h; t.k += t.v * h; } if (Math.abs(t.want - t.k) < 4e-4 && Math.abs(t.v) < 4e-3) { t.k = t.want; t.v = 0; } if (calm) { t.k = t.want; t.v = 0; }
    t.insp += ((api.inspect === t.id ? 1 : 0) - t.insp) * (calm ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs((api.inspect === t.id ? 1 : 0) - t.insp) < 1e-3) t.insp = api.inspect === t.id ? 1 : 0;
    const k = t.k, e = clamp(k, 0, 1.2), up = Math.pow(clamp(e, 0, 1), 0.8) + Math.max(0, e - 1), side = ss(0.16, 1, e), D = V.D, i = t.insp * t.insp * (3 - 2 * t.insp);
    if (!t.held) { const fr = Math.exp(-dt * 1.7); q2.setFromAxisAngle(Y, t.wy * dt); q3.setFromAxisAngle(X, t.wx * dt); t.turn.premultiply(q2).premultiply(q3); t.wx *= fr; t.wy *= fr; if (Math.abs(t.wx) + Math.abs(t.wy) < 0.02) t.wx = t.wy = 0; t.idle += dt; if (t.idle > 5 && !t.insp || t.want < 0.5) { t.turn.slerp(q2.identity(), 1 - Math.exp(-dt * (t.want < 0.5 ? 8 : 1.1))); } }
    const S = t.spot || { x: 0, y: 0, fill: 1 }, zl = 0.30 * D, cx = mix(s.x + f.mx + S.x, V.cx, 0.30), cy = mix(-s.y + s.dy + f.my + S.y, V.cy, 0.30); p1.set(s.x + f.x, -s.y + s.dy + f.y, 0); p2.set(cx, cy, zl); const sm = f.k * S.fill * (1 - 0.30);
    let px = mix(p1.x, p2.x, side), py = mix(p1.y, p2.y, side), pz = mix(0, zl, up), sc = mix(f.k, sm, ss(0, 1, e)); t.time += dt;
    const sway = calm ? 0 : ss(0.6, 1, e) * (t.held ? 0 : ss(0, 2.2, t.idle)), sh = t.item.show || [-0.4, 0.5, 0]; e1.set(sh[0] + Math.sin(t.time * 0.53) * 0.10 * sway, sh[1] + Math.sin(t.time * 0.41 + 0.6) * 0.42 * sway, sh[2] + Math.sin(t.time * 0.37) * 0.03 * sway); q2.setFromEuler(e1); q3.setFromAxisAngle(Z, f.angle); q3.slerp(q2, ss(0.10, 1, e)); q1.identity().slerp(t.turn, ss(0.2, 0.9, e)); q3.premultiply(q1);
    if (i > 0) { const g = api.stage || { x: 0, y: 0, k: 0.4 }, zi = 0.34 * D, sk = Math.min(W * (W < H ? 0.46 : 0.30), H * 0.45) * (1 - 0.34) * t.zoom; px = mix(px, V.cx + g.x * 0.66, i); py = mix(py, V.cy + g.y * 0.66, i); pz = mix(pz, zi, i); sc = mix(sc, sk, i); }
    if (sway && !i) py += Math.sin(t.time * 0.9) * 5; t.group.position.set(px, py, pz); t.group.quaternion.copy(q3); t.group.scale.setScalar(sc); t.state.nest = 1 - ss(0.02, 0.4, e); t.state.sink = f.depth; t.high = Math.max(0, pz + sc * 0.4 * ss(0, 0.4, e));
    const it = t.item, a = ss(0.55, 1, e); if (it.act && t.act !== a) { const flourish = calm ? 1 : 1 - Math.sin(ss(0.12, 0.92, e) * PI) * (t.want > 0.5 ? 0.86 : 0); it.act(flourish); } if (it.storm) it.storm(a); if (it.act2) it.act2(calm ? 0 : a); it.update(e > 0.02 && !calm ? t.time : 0); if (it.leds) { const p = t.time % 3.4 / 2.3; t.mat.uniforms.uGlow.value = calm ? 1 : a < 0.5 ? 0 : p < 1 ? p : p < 1.2 ? 1 : 0; } if (t.wipe < 1) { t.wipe = Math.min(1, t.wipe + dt / 1.05); t.mat.uniforms.uWipe.value = t.wipe < 0.5 ? 2 * t.wipe * t.wipe : 1 - 2 * (1 - t.wipe) ** 2; }
  }

  /* ---------- reel ---------- */
  let reel = null;
  function spin({ from, to, loops = 1, time = 5.6, tick, land }) { // from = -1: the first piece with the name stands before the trays; land(tray) moves the page there in the same frame
    const n = trays.length, b = Math.max(from, 0) + loops * n + mod(to - Math.max(from, 0), n); return new Promise((ok) => { reel = { t: 0, time, a: from, b, n, tick, land, ok, last: from, o: from, prev: from, speed: 0, P: Math.max(...trays.map((t) => t.h)) + 14 }; wake(); });
  }
  const RUN = 0.16, POW = 2.7, run = (u) => { const v = POW / (1 - RUN), k = u < RUN ? 0.5 * v * u * u / RUN : 0.5 * v * RUN + 1 - Math.pow(1 - (u - RUN) / (1 - RUN), POW); return k / (0.5 * v * RUN + 1); }; // speeds up quickly, slows down for long
  function reeling(dt) {
    const R = reel; R.t = Math.min(R.time, R.t + dt); R.o = mix(R.a, R.b, run(clamp((R.t - 0.35) / (R.time - 0.85)))); const late = ss(R.time - 0.95, R.time, R.t), n = R.n; view.zoom = mix(1, low ? 1.8 : 2.0, ss(0, 0.8, R.t) * (1 - late)); view.tilt = TILT * ss(0.05, 0.95, R.t) * (1 - late);
    R.speed = Math.abs(R.o - R.prev) / Math.max(dt, 1e-3); R.rush = Math.max(0.94 * ss(0.8, 1.8, R.speed), (R.rush || 0) - dt * 2.2); U.uRush.value = R.rush; const now = Math.round(R.o); if (now !== R.last) { R.last = now; if (R.tick) R.tick(mod(now, n), R.speed); } R.prev = R.o;
    if (R.t >= R.time) { reel = null; view.zoom = 1; view.tilt = 0; U.uRush.value = 0; for (const id in slabs) slabs[id].dy = 0; const s = trays[mod(R.b, n)]; if (R.land) R.land(s); R.ok(s); return; }
    const wrap = R.a >= 0 || R.o >= n * 0.5, in0 = ss(0, 0.35, R.t); trays.forEach((s, i) => { let d = i - R.o; if (wrap) d = mod(d + n / 2, n) - n / 2; const to = s.y - view.y - d * R.P; s.dy = Math.abs(to) > H * 0.6 ? to : to * in0; s.far = Math.abs(d); }); if (slabs.top && R.a < 0) { const s = slabs.top, d = -1 - R.o; s.dy = (s.y - view.y - d * R.P) * in0; s.far = Math.abs(d); }
  }

  /* ---------- the lid ---------- */
  const lid = { k: 0, l: [0, 0], host: "top" }; // k: 0 closed, 1 open; l: latches

  /* ---------- one frame ---------- */
  const seen = (s, V) => { const y1 = -s.y + s.dy, y0 = y1 - s.h, m = V.hh * (reel ? 2.2 : 1.12); return y1 > V.cy - m && y0 < V.cy + m; };
  let awake = 0; const wake = () => { awake = 3; };
  function tick(dt) {
    U.uTime.value += dt; if (reel) reeling(dt); mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 4)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 4)); view.ex = mouse.x * 0.10; view.ey = -mouse.y * 0.08 - 0.05; const V = lens(), casters = []; let soft = 7, busy = !!reel;
    for (const id in slabs) { const s = slabs[id]; s.mesh.position.y = -s.y + s.dy; s.on = (reel ? (s.tray || id === "top" && reel.a < 0) && s.far < 2.1 : seen(s, V) && (view.zoom < 1.0005 || id === lid.host)); s.mesh.visible = s.on; }
    trays.forEach((s) => { const t = things[s.item]; if (!t) return; const on = s.on || t.insp > 0; t.group.visible = on; if (reel) { t.want = 0; } if (!on) { if (t.k) { t.k = t.want = t.v = 0; t.turn.identity(); } return; } if (s.fits[t.id] && s.fits[t.id].k !== t.fk) { t.fk = s.fits[t.id].k; } pose(t, s, dt, V); if (t.k > 0.01 || t.insp > 0) { casters.push(t.group); soft = Math.max(soft, mix(7, 34, clamp(t.k))); if (!calm) busy = true; } if (t.k !== t.want || t.wipe < 1 || t.wx || t.wy) busy = true; });
    for (const host of ["top", "end"]) { const s = slabs[host]; if (!s) continue; for (const t of all) { const c = t.two; if (c.host && c.host !== host && slabs[c.host].on) continue; const f = s.fits[t.id]; if (!f || !s.on) { if (c.host === host || !c.host) { c.g.visible = false; c.host = null; } continue; } c.host = host; const z = host === "end" ? (1 - drop(t)) * H * 1.25 : (c.up || 0) * f.k * 0.34; c.lift = z; c.g.visible = Math.abs(-s.y + s.dy + f.y - V.cy) < V.hh * (reel ? 3 : 1.02) + f.k && !(lid.host === host && lid.k < 0.004) && !(host === "end" && drop(t) <= 0) && !(reel && host === "top" && s.far > 1.2); place(c.g, s, f, z - (lid.host === host ? f.high * 0.8 * (1 - ss(0.04, 0.45, lid.k)) : 0)); if (host === "top" && z > 0.1) { e1.set(-0.16 * (c.up || 0), 0.22 * (c.up || 0), f.angle); c.g.quaternion.setFromEuler(e1); } if (host === "end" && drop(t) < 1) { e1.set((1 - drop(t)) * 0.9, (1 - drop(t)) * -0.6, f.angle + (1 - drop(t)) * 0.4); c.g.quaternion.setFromEuler(e1); } c.nest = 1 - ss(4, 60, z); c.sink = f.depth; const to = api.hover === t.id && host === "top" && !reel ? 1 : 0; const was = c.up || 0; c.up = Math.abs(to - was) < 2e-3 ? to : was + (to - was) * (calm ? 1 : 1 - Math.exp(-dt * 9)); if (c.up !== to) busy = true; if (z > 2) { casters.push(c.g); soft = Math.max(soft, mix(7, 26, clamp(z / 200))); } } }
    for (const id in small) { const t = small[id]; let s = null; for (const n in slabs) if (slabs[n].fits[id]) s = slabs[n]; const on = s && s.on && !(id === "letter" && !api.sent); t.group.visible = !!on; if (!on) continue; const f = s.fits[id]; if (id === "token") { t.want = api.token ? 1 : 0; } else if (id === "letter") t.want = 0; else t.want = api.hover === id ? 1 : 0; const sp = id === "token" ? 5 : 10; t.k = Math.abs(t.want - t.k) < 1e-3 || calm ? t.want : t.k + (t.want - t.k) * (1 - Math.exp(-dt * sp)); if (t.k !== t.want) busy = true;
      const flip = t.flip || 0, ft = t.flipTo || 0; t.flip = Math.abs(ft - flip) < 1e-3 || calm ? ft : flip + (ft - flip) * (1 - Math.exp(-dt * 6)); if (t.flip !== ft) busy = true; let z = t.k * Math.min(H * 0.16, f.k * (id === "token" ? 0.62 : 1.1)); if (id === "letter") { t.fall = Math.min(1, (t.fall || 0) + dt / 0.8); if (t.fall < 1) busy = true; z = (1 - Math.pow(ss(0, 1, t.fall), 0.7)) * H * 0.9; } place(t.group, s, f, z); const w = id === "token" ? 1 : 1.6, sw = id === "token" && !calm ? 1 : 0; if (sw && t.k > 0) busy = true; const T0 = U.uTime.value; e1.set((t.item.show[0] * 0.55 * w + Math.sin(T0 * 0.7) * 0.05 * sw) * t.k + (id === "letter" ? (1 - t.fall) * 0.9 : 0), (t.item.show[1] * 0.62 * w + Math.sin(T0 * 0.5) * 0.24 * sw) * t.k + t.flip * PI, f.angle + t.item.show[2] * t.k); t.group.quaternion.setFromEuler(e1); t.group.scale.setScalar(f.k * (1 - z / V.D * 0.55)); t.state.nest = 1 - ss(0.02, 0.5, t.k); t.state.sink = f.depth; if (z > 1.5) { casters.push(t.group); soft = Math.max(soft, mix(6, 22, t.k)); } }
    const hs = slabs[lid.host]; box.lid.visible = box.body.visible = box.floor.visible = !!hs && !reel && (hs.on || lid.host === "top" && view.zoom > 1.001) && (view.zoom > 1.0005 || lid.k < 1); if (reel) box.floor.visible = false; if (box.lid.visible) box.pose(hs, lid, W, H); let lk = 0; trays.forEach((s) => { const t = things[s.item]; if (t) lk = Math.max(lk, t.insp || 0); }); F.uLook.value = lk * lk * (3 - 2 * lk); dark = hs && hs.on && !reel ? 1 - ss(0.02, 0.55, lid.k) : 0;
    const w = V.hw * 2.6, h = V.hh * (reel ? 4.4 : 2.6), y0 = V.cy - (reel ? V.hh * 1.6 : V.hh * 1.3); U.uDim.value = 1; const still = casters.length || reel ? "" : [V.cx, y0, w, h, cuts].join() + foams.map((m) => (m.visible ? m.position.y : "")).join(); if (!still || still !== masked) mask.draw(scene, foams, casters, [V.cx - w / 2, y0, w, h], soft, low ? 6 : 9); masked = still; // the shadows wait while only the eye moves
    draw(); return busy;
  }
  const drop = (t) => clamp(api.home * (all.length * 0.16 + 0.55) / 0.55 - all.indexOf(t) * 0.16 / 0.55); // the way back into the nests, one after another
  function draw() { r.info.reset(); r.setRenderTarget(null); r.setClearColor(0x120b08, 1); r.clear(); r.render(scene, cam); }

  /* ---------- loop: draws only while something moves; steps down when frames are long ---------- */
  let id = 0, last = 0, times = [], warm = 0, bad = 0; // bad: slow stretches one after another, so a single hiccup (a recording starts) does not cost sharpness
  function frame(ts) {
    id = requestAnimationFrame(frame); const raw = last ? (ts - last) / 1000 : 0.016, dt = Math.min(raw, 0.05); last = ts; if (api.before) api.before(dt); if (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.002) wake(); if (awake <= 0) { warm = 0; times = []; return; } awake--; if (tick(dt)) wake();
    if (q == null && !document.hidden && raw < 0.4 && ++warm > 30) { times.push(raw); if (times.length > 44) { times.sort((a, b) => a - b); bad = times[22] > 0.0205 || times[36] > 0.026 ? bad + 1 : 0; times = []; if (bad > 1 && step < STEPS.length - 1) { step++; bad = 0; warm = 0; resize(W, H, M); } } }
  }
  const api = {
    T, U, F, r, scene, cam, view, mouse, lid, box, things, small, slabs, inspect: null, hover: null, stage: null, token: false, sent: false, home: 0, before: null, layout, resize, paint, picture, grab, spin, wake, tick, fin, all, get trays() { return trays; }, get reel() { return reel; }, get step() { return step; }, set step(v) { step = v; resize(W, H, M); }, get awake() { return awake; },
    info: () => ({ step, dpr, calls: r.info.render.calls, tris: r.info.render.triangles, tex: r.info.memory.textures, geo: r.info.memory.geometries }), start() { last = 0; cancelAnimationFrame(id); id = requestAnimationFrame(frame); wake(); }, stop() { cancelAnimationFrame(id); id = 0; },
    async ready() { const off = []; scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true; } }); await r.compileAsync(scene, cam); off.forEach((o) => { o.visible = false; }); },
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.onLost && api.onLost(); }); await painters; return api;
}
