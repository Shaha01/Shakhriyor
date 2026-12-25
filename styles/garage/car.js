/* ==========================================================
   GARAGE · the car
   Unpacks car.bin (made by design/garage/build.mjs), hangs every part on its own hook and knows how it leaves the car
   and comes back. The right half is stored, the left one is its mirror.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, carUniforms, carMat, glassMat, gutsMat } from "./shaders.js?v=ae0a8999";

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/* ---------- how parts leave: from, to (share of the way), offset, turn, hinge, group of the skills, name ---------- */
export const PARTS = {
  hood: [0.00, 0.42, [1.45, 1.35, 0], [0, 0, 0.34], [1.0, 0.9, 0]], roof: [0.30, 0.78, [-0.10, 2.42, 0]], windscreen: [0.22, 0.66, [0.92, 1.92, 0], [0, 0, 0.10]], frame: [0.40, 0.88, [-0.10, 2.05, 0]], spoiler: [0.24, 0.66, [-0.85, 2.25, 0], [0, 0, 0.2]], cowl: [0.34, 0.8, [0.80, 1.55, 0]],
  doorF: [0.05, 0.52, [-1.30, 0.42, 1.30], [0, 0.10, 0]], doorR: [0.10, 0.58, [-2.05, 0.30, 0.98], [0, 0.16, 0]], mirror: [0.03, 0.44, [-0.98, 0.72, 1.62]], fender: [0.16, 0.62, [1.42, 0.42, 0.88], [0, -0.12, 0]], quarter: [0.24, 0.70, [-1.42, 0.42, 0.62], [0, 0.10, 0]], sill: [0.28, 0.66, [0, -0.02, 0.62]],
  bumperF: [0.10, 0.54, [2.05, -0.02, 0]], lampF: [0.16, 0.62, [1.78, 0.42, 0.30]], bumperR: [0.12, 0.56, [-1.62, 0.0, 0]], lampR: [0.18, 0.62, [-1.95, 0.46, 0]], gate: [0.14, 0.62, [-1.55, 1.05, 0], [0, 0, -0.30], [-1.9, 1.25, 0]], linerF: [0.24, 0.70, [1.02, 0.44, 0.74]], linerR: [0.28, 0.74, [-1.05, 0.44, 0.52]], shell: [0.48, 0.96, [-0.10, 1.72, 0]],
  f1Nose: [0.05, 0.55, [1.15, 0.62, 0]], f1Wing: [0.02, 0.45, [1.75, 0.02, 0]], f1Tail: [0.12, 0.6, [-1.0, 0.50, 0]], f1Rear: [0.04, 0.5, [-1.35, 0.62, 0]], f1Floor: [0.3, 0.8, [0, -0.02, 0]], f1Box: [0.16, 0.6, [0.2, 2.1, 0]], f1FinC: [0.12, 0.55, [-0.35, 2.0, 0]],
  raPod: [0.0, 0.4, [1.55, 1.15, 0]], raGuard: [0.05, 0.5, [1.75, 0.08, 0]], raFlap: [0.1, 0.5, [-0.25, 0, 0.85]], raRack: [0.12, 0.55, [0, 2.0, 0]], raRackC: [0.05, 0.5, [0, 2.4, 0]], raScoop: [0.05, 0.45, [0.8, 1.6, 0]], raScoopC: [0.1, 0.5, [0, 2.1, 0]],
  ciLens: [0.0, 0.45, [1.75, 0.40, 0.25]], ciReelC: [0.0, 0.5, [0.0, 2.2, 0]], ciRigC: [0.1, 0.55, [0, 1.95, 0]],
  cyFlare: [0.05, 0.5, [0, 0.12, 0.95]], cySplit: [0.02, 0.45, [1.75, -0.03, 0]], cySide: [0.1, 0.55, [0, -0.03, 0.95]], cyWing: [0.04, 0.5, [-0.8, 1.7, 0]], cyFin: [0.1, 0.55, [-0.1, 1.95, 0]],
  poChrome: [0.03, 0.45, [1.70, 0.05, 0]], poChromeR: [0.05, 0.5, [-1.65, 0.05, 0]], poStrip: [0.02, 0.45, [0, 0.05, 1.7]], poVisor: [0.05, 0.5, [0.8, 1.7, 0]], poHydro: [0.35, 0.8, [0, 0.55, 0.1]], poDiceC: [0.2, 0.6, [0.5, 1.4, 0]],
  kaLip: [0.02, 0.45, [1.75, -0.04, 0]], kaSkirt: [0.08, 0.5, [0, -0.03, 0.95]], kaFlare: [0.05, 0.5, [0, 0.10, 0.90]], kaMirror: [0.0, 0.4, [0.8, 1.55, 0.35]], kaPipe: [0.05, 0.5, [-1.0, 0.3, 0.1]], kaDuck: [0.1, 0.5, [-1.2, 1.0, 0]], kaTowC: [0.02, 0.4, [1.9, 0, 0]],
};
/* ---------- the mechanics: where each unit goes, and whether it can be seen while the car is whole ---------- */
export const UNITS = {
  engine: [0.44, 0.86, [0.52, 0.80, 0]], gearbox: [0.48, 0.9, [0.16, 0.42, 0]], propshaft: [0.50, 0.9, [-0.06, 0.28, 0]], diff: [0.50, 0.9, [-0.12, 0.40, 0]], exhaust: [0.4, 0.8, [0, 0, 0]], radiator: [0.36, 0.8, [0.72, 0.06, 0]], intercooler: [0.32, 0.76, [1.18, 0.0, 0]],
  suspFR: [0.36, 0.8, [0, 0, 0.42]], suspFL: [0.36, 0.8, [0, 0, -0.42]], suspRR: [0.36, 0.8, [0, 0, 0.42]], suspRL: [0.36, 0.8, [0, 0, -0.42]], subframeF: [0.4, 0.8, [0, 0, 0]], subframeR: [0.4, 0.8, [0, 0, 0]], brakeFR: [0.2, 0.62, [0, 0, 0.72], 1], brakeFL: [0.2, 0.62, [0, 0, -0.72], 1], brakeRR: [0.2, 0.62, [0, 0, 0.72], 1], brakeRL: [0.2, 0.62, [0, 0, -0.72], 1],
  fuel: [0.46, 0.92, [0.10, 0.10, 1.42]], battery: [0.42, 0.88, [-0.42, 0.95, 0.35]], loom: [0.46, 0.92, [0, 0.92, 0]], ecu: [0.40, 0.90, [1.62, 2.62, 0.42]], floor: [0.44, 0.92, [0, 0.72, 0]], seatFR: [0.42, 0.9, [0.02, 1.08, 0.05], 1], seatFL: [0.42, 0.9, [0.02, 1.08, -0.05], 1], seatRR: [0.42, 0.9, [-0.14, 1.08, 0.05], 1], seatRL: [0.42, 0.9, [-0.14, 1.08, -0.05], 1], steering: [0.42, 0.9, [0.16, 1.12, 0], 1], dash: [0.42, 0.9, [0.42, 1.34, 0], 1],
};
/* ---------- the builds ---------- */
export const BUILDS = {
  base: { kit: null, wheel: "base", rim: "#6f7378", y: 0, r: 0.36 },
  f1: { kit: "f1", wheel: "f1", rim: "#26282c", off: ["bumperF", "lampF", "fender", "quarter", "bumperR", "sill", "hood", "lampR", "gate", "cowl", "linerF", "linerR", "spoiler", "shell"], y: -0.035, r: 0.36 },
  weather: { kit: "ra", wheel: "weather", rim: "#e9ebec", off: [], y: 0.10, r: 0.372 },
  cinema: { kit: "ci", wheel: "cinema", rim: "#aeb1b5", off: [], y: 0, r: 0.36 },
  night: { kit: "cy", wheel: "night", rim: "#141518", off: ["spoiler"], y: -0.02, r: 0.36 },
  pong: { kit: "po", wheel: "pong", rim: "#d8dadd", off: ["spoiler"], y: -0.075, r: 0.345 },
  kana: { kit: "ka", wheel: "kana", rim: "#f3f3f1", off: ["spoiler", "sill"], y: -0.055, r: 0.352 },
};

async function unpack(url) {
  const res = await fetch(url); if (!res.ok) throw new Error("car.bin " + res.status); const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), dv = new DataView(buf), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); let at = 4 + hl; const raw = head.len.map((n) => { const b = new Uint8Array(buf, at, n); at += n; return b; });
  const un = (b) => { const n = b.length / 3, o = new Int32Array(n); for (let i = 0; i < n; i++) { const x = b[i] | (b[n + i] << 8) | (b[2 * n + i] << 16); o[i] = x & 1 ? -(x + 1) / 2 : x / 2; } return o; }, p = un(raw[0]), nn = un(raw[1]), ao = raw[2], mt = raw[3], dq = raw[4], ix = un(raw[5]); let ip = 0, iv = 0, iq = 0, ii = 0; const out = {};
  for (const m of head.parts) {
    const pos = new Float32Array(m.v * 3), nor = new Float32Array(m.v * 3), mat = new Uint8Array(m.v), a = new Uint8Array(m.v), q = new Float32Array(m.v * 3); let x = 0, y = 0, z = 0, u = 0, w = 0; const sx = (m.hi[0] - m.lo[0]) / 65535, sy = (m.hi[1] - m.lo[1]) / 65535, sz = (m.hi[2] - m.lo[2]) / 65535;
    for (let i = 0; i < m.v; i++) { x += p[ip++]; y += p[ip++]; z += p[ip++]; pos[i * 3] = m.lo[0] + x * sx; pos[i * 3 + 1] = m.lo[1] + y * sy; pos[i * 3 + 2] = m.lo[2] + z * sz; u += nn[iv * 2 + i * 2]; w += nn[iv * 2 + i * 2 + 1]; let X = u / 32000, Y = w / 32000; const Z = 1 - Math.abs(X) - Math.abs(Y), t = Math.max(-Z, 0); X += X >= 0 ? -t : t; Y += Y >= 0 ? -t : t; const l = Math.hypot(X, Y, Z) || 1; nor[i * 3] = X / l; nor[i * 3 + 1] = Y / l; nor[i * 3 + 2] = Z / l; a[i] = ao[iv + i]; mat[i] = mt[iv + i]; if (m.q) { q[i * 3] = (dq[iq++] - 128) / 1000; q[i * 3 + 1] = (dq[iq++] - 128) / 1000; q[i * 3 + 2] = (dq[iq++] - 128) / 1000; } }
    iv += m.v; const solid = [], clear = []; let last = 0; for (let i = 0; i < m.i; i += 3) { const A = (last += ix[ii++]), B = (last += ix[ii++]), C = (last += ix[ii++]); (mat[A] === 2 || mat[A] === 11 ? clear : solid).push(A, B, C); }
    const make = (list) => { if (!list.length) return null; const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("ao", new T.BufferAttribute(a, 1, true)); g.setAttribute("mat", new T.BufferAttribute(mat, 1)); g.setAttribute("dq", new T.BufferAttribute(q, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(list), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
    out[m.k] = { solid: make(solid), clear: make(clear), one: !!m.c };
  }
  return out;
}

/* the mirror and the shadow draw only the big units: small ones cannot be seen there anyway (layers: 0 main, 1 everywhere, 2 glass, 3 only the main picture) */
const SHADE = new Set(["floor", "gearbox", "fuel", "exhaust", "subframeF"]);
const AX = [1.475, -1.475], WIPE = [[1.075, 0.905, -0.46], [1.085, 0.900, 0.06]];
export async function buildCar(url, buildGuts, lite) {
  const geo = await unpack(url), shared = carUniforms(), mats = [carMat(1, shared), carMat(-1, shared)], glass = [glassMat(1, shared), glassMat(-1, shared)], root = new T.Group(), body = new T.Group(), sides = [new T.Group(), new T.Group()], one = new T.Group(), nodes = {}; sides[1].scale.z = -1; body.add(sides[0], sides[1], one); root.add(body);
  const mesh = (g, m, order) => { const x = new T.Mesh(g, m); x.layers.enable(1); if (order) { x.renderOrder = order; x.layers.set(2); } return x; };
  const hang = (name, g, i) => { const h = new T.Group(); h.name = name; if (g.solid) h.add(mesh(g.solid, mats[i])); if (g.clear) h.add(mesh(g.clear, glass[i], 5)); return h; };
  for (const k in PARTS) { const g = geo[k]; if (!g) continue; const p = PARTS[k], hooks = g.one ? [hang(k, g, 0)] : [hang(k, g, 0), hang(k, g, 1)]; if (g.one) one.add(hooks[0]); else hooks.forEach((h, i) => sides[i].add(h)); nodes[k] = { k, hooks, t0: p[0], t1: p[1], out: new T.Vector3(...p[2]), rot: new T.Euler(...(p[3] || [0, 0, 0])), piv: new T.Vector3(...(p[4] || centre(g))), on: 1, want: 1, kit: null, seed: Math.random() * 6 }; }
  function centre(g) { const b = (g.solid || g.clear).boundingBox; return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]; }
  for (const b in BUILDS) { const s = BUILDS[b]; if (s.kit) for (const k in nodes) if (k.startsWith(s.kit)) { nodes[k].kit = b; nodes[k].on = nodes[k].want = 0; } }
  /* wheels: every style is kept, the ones on the car change places */
  const wheels = AX.flatMap((x) => [1, -1].map((s) => { const g = new T.Group(), spin = new T.Group(); g.position.set(x, 0.36, 0.84 * s); if (s < 0) g.scale.z = -1; g.add(spin); root.add(g); const st = {}; for (const b in BUILDS) { const w = BUILDS[b].wheel; if (st[w]) continue; const m = mesh(geo["w_" + w].solid, mats[0]); m.visible = w === "base"; spin.add(m); st[w] = m; } return { g, spin, st, x, s, dy: 0, home: g.position.clone() }; }));
  /* reels of the projector and the second one */
  let reels = []; if (nodes.ciReelC) { const h = nodes.ciReelC.hooks[0], a = h.children[0]; const b = new T.Mesh(a.geometry, a.material); b.layers.enable(1); a.position.set(0.02, 1.70, 0); b.position.set(-0.86, 1.70, 0); h.add(b); reels = [a, b]; nodes.ciReelC.piv.set(-0.42, 1.7, 0); }

  /* wipers of the rally car: they lie on the glass and really clear the drops (the same angle goes to the shader) */
  const wipers = []; { const bar = (l, w, h, x0) => { const g = new T.BoxGeometry(l, w, h); g.translate(x0 + l / 2, 0, 0); const n = g.attributes.position.count; g.setAttribute("ao", new T.BufferAttribute(new Uint8Array(n).fill(255), 1, true)); g.setAttribute("mat", new T.BufferAttribute(new Uint8Array(n).fill(1), 1)); g.setAttribute("dq", new T.BufferAttribute(new Float32Array(n * 3), 3)); return g; }, basis = new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(-0.887, 0.462, 0), new T.Vector3(-0.462, -0.887, 0)); for (const [x, y, z] of WIPE) { const f = new T.Group(), a = new T.Group(); f.applyMatrix4(basis); f.position.set(x + 0.47 * 0.022, y + 0.88 * 0.022, z); for (const [l, w, h, x0, dz] of [[0.30, 0.016, 0.010, 0, -0.012], [0.50, 0.008, 0.014, 0.05, 0], [0.05, 0.05, 0.02, -0.025, 0]]) { const m = mesh(bar(l, w, h, x0), mats[0]); m.position.z = dz; a.add(m); } f.add(a); f.visible = false; nodes.windscreen.hooks[0].add(f); wipers.push({ f, a }); } }
  /* the number plate */
  { const c = document.createElement("canvas"); c.width = 512; c.height = 112; const g = c.getContext("2d"); g.fillStyle = "#f6f5f0"; g.beginPath(); g.roundRect(0, 0, 512, 112, 16); g.fill(); g.strokeStyle = "#17181a"; g.lineWidth = 5; g.beginPath(); g.roundRect(7, 7, 498, 98, 11); g.stroke(); g.fillStyle = "#17181a"; g.font = '900 expanded 88px "Advent Pro"'; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText("SHA 19", 280, 87); ["#e0261c", "#f4c812", "#2b4cff"].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.moveTo(40 + i * 20, 28); g.lineTo(52 + i * 20, 28); g.lineTo(40 + i * 20, 84); g.lineTo(28 + i * 20, 84); g.fill(); }); const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = T.NoColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(0.50, 0.110), new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: true, side: T.DoubleSide, uniforms: { t: { value: t }, uB: U.uB, uLamp: U.uLamp }, vertexShader: "out vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "precision mediump float; uniform sampler2D t; uniform vec3 uB; uniform float uLamp; in vec2 u; out vec4 o; void main() { vec4 c = texture(t, u); if (c.a < .02) discard; vec3 l = mix(vec3(1.), pow(uB, vec3(.4545)), .22) * (.42 + .52 * uLamp); o = vec4(c.rgb * l, c.a); }" })); m.position.set(-2.476, 0.600, 0); m.rotation.y = -PI / 2; m.renderOrder = 4; nodes.gate.hooks[0].add(m); }

  let guts = null; const gut = {}; if (buildGuts) { const at = performance.now(); guts = buildGuts(T, { skin: gutsMat, lite }); guts.ms = performance.now() - at; for (const k in guts.parts) { const g = guts.parts[k], wheelish = /^brake/.test(k); const h = new T.Group(); h.name = k; h.add(g); (wheelish ? root : body).add(h); gut[k] = { k, h, g, out: new T.Vector3(...UNITS[k][2]), t0: UNITS[k][0], t1: UNITS[k][1], seen: !!UNITS[k][3], seed: Math.random() * 6 }; const big = SHADE.has(k); g.traverse((o) => { if (o.isMesh) { o.renderOrder = 0.5; o.layers.set(big ? 1 : 3); } }); } guts.parts.engine.userData.sub.block.traverse((o) => { if (o.isMesh) o.layers.set(1); }); }

  const api = { root, body, nodes, wheels, reels, guts, gut, shared, geo, one, sides, open: { hood: 0, doors: 0, gate: 0 }, hot: null, push: {}, inside: false, build: "base", rimTo: null };
  api.fit = (id, now) => { // which parts belong to the build
    const B = BUILDS[id] || BUILDS.base; api.build = BUILDS[id] ? id : "base"; for (const k in nodes) { const n = nodes[k]; n.want = n.kit ? (n.kit === id ? 1 : 0) : (B.off || []).includes(k) ? 0 : 1; if (now) n.on = n.want; } for (const w of wheels) { w.next = B.wheel; if (now) swap(w); } U.uRim.value.set(B.rim); api.r = B.r; };
  const swap = (w) => { for (const k in w.st) w.st[k].visible = k === w.next; w.now = w.next; w.next = null; };
  const q = new T.Quaternion(), v = new T.Vector3();
  const BR = ["brakeFR", "brakeFL", "brakeRR", "brakeRL"], HIDE = { f1: ["loom", "battery"] };
  api.pose = (e, t, dt, st) => { const wet = api.build === "weather" && nodes.raPod.on > 0.5; if (wet) { U.uWipe.value = (U.uWipe.value + dt * 2.5) % (PI * 2); const a = 0.10 + 0.78 * (1 - Math.cos(U.uWipe.value)); wipers.forEach((w) => { w.a.rotation.z = a; }); } if (wipers[0].f.visible !== wet) wipers.forEach((w) => { w.f.visible = wet; }); // e: 0 together, 1 apart; st: { y, lift[4], steer, spin }
    const calm = ease(clamp(e * 1.4)), fl = 0.012 * calm;
    for (const k in nodes) { const n = nodes[k]; n.on += (n.want - n.on) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(n.want - n.on) < 0.004) n.on = n.want; const vis = n.on > 0.01; const kk = ease(clamp((e - n.t0) / (n.t1 - n.t0))), away = 1 - n.on, p = api.push[k] || 0, m = kk + away * 0.9 + p; let rz = n.rot.z * kk, ry = n.rot.y * kk, rx = n.rot.x * kk; let piv = n.piv;
      if (k === "hood" && api.open.hood) { rz += 1.12 * api.open.hood * (1 - kk); } else if (k === "doorF" && api.open.doors) { ry += 1.05 * api.open.doors * (1 - kk); piv = HF; } else if (k === "mirror" && api.open.doors) { ry += 1.05 * api.open.doors * (1 - kk); piv = HF; } else if (k === "gate" && api.open.gate) rz -= 1.15 * api.open.gate * (1 - kk);
      for (const h of n.hooks) { h.visible = vis; if (!vis) continue; h.rotation.set(rx, ry, rz); v.copy(piv).applyEuler(h.rotation); h.position.copy(piv).sub(v).addScaledVector(n.out, m); if (fl) h.position.y += Math.sin(t * 0.9 + n.seed) * fl; const s = n.on < 1 ? 0.35 + 0.65 * n.on : 1; h.scale.setScalar(s); if (s !== 1) h.position.addScaledVector(piv, 1 - s); } }
    for (const k in gut) { const n = gut[k], kk = ease(clamp((e - n.t0) / (n.t1 - n.t0))), p = api.push[k] || 0; n.h.visible = !(e < 0.05 && HIDE[api.build] && HIDE[api.build].includes(k)) && (n.seen || e > 0.02 || p > 0 || api.inside); n.h.position.copy(n.out).multiplyScalar(kk + p); if (k === "ecu") { const s = 1 + 1.1 * kk; n.h.scale.setScalar(s); n.h.position.x -= 0.93 * (s - 1); n.h.position.y -= 0.62 * (s - 1); n.h.position.z -= 0.42 * (s - 1); } const bi = BR.indexOf(k); if (bi >= 0) n.h.position.y += api.r - 0.36 + st.lift[bi]; if (fl && e > 0.4) n.h.position.y += Math.sin(t * 0.8 + n.seed) * fl; }
    const wk = ease(clamp((e - 0.08) / 0.42)); wheels.forEach((w, i) => { if (w.next && w.next !== w.now) { w.sw = (w.sw || 0) + dt * 2.6; if (w.sw >= 0.5) { if (w.now !== w.next) { const keep = w.next; swap(w); w.now = keep; } } } if (w.sw) { if (!w.next) w.sw += dt * 2.6; if (w.sw >= 1) w.sw = 0; } const far = w.sw ? Math.sin(w.sw * PI) : 0; w.g.position.set(w.home.x, api.r + st.lift[i], w.home.z + w.s * (wk * 1.18 + far * 2.2)); w.g.rotation.y = i < 2 ? st.steer : 0; w.spin.rotation.z = -st.spin * w.s * 1; w.g.rotation.x = (st.camber || 0) * w.s; const sc = 1 - far * 0.35; w.spin.scale.setScalar(sc); });
    if (guts) { const k2 = ease(clamp((e - 0.72) / 0.28)) * 0.9, sub = guts.parts.engine.userData.sub; for (const k in sub) sub[k].position.copy(sub[k].userData.home).addScaledVector(sub[k].userData.out, k2); guts.roll = st.spin; guts.steer = -st.steer * 5; } if (nodes.ciReelC && nodes.ciReelC.on > 0.01) { reels[0].rotation.z = t * 1.4; reels[1].rotation.z = t * 1.4; }
  };
  const HF = new T.Vector3(0.87, 0.6, 0.90); void q; api.fit("base", true); return api;
}
