/* ==========================================================
   CORE · what every part can do: the circuit on the palm, lightning between the aerials, the light of the projector, the ball,
   the stickers round the core, the sheet with the guest's letter.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { halo } from "./robot.js?v=1aeadbef";
const V = (...a) => new T.Vector3(...a), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), GL = { glslVersion: T.GLSL3, transparent: true, depthWrite: false }, col = (h) => new T.Color(h);

/* ---------- F1 Maps: a circuit of light, the outline is the real one ---------- */
export function makeTrack() {
  const g = new T.Group(), U = { uT: { value: 0 }, uK: { value: 0 }, uGrow: { value: 1 }, uC: { value: col("#ff3a2a") } }, line = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ ...GL, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: "in float a; in float h; out float u, y; void main(){ u = a; y = h; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "precision highp float; in float u, y; out vec4 o; uniform float uT, uK, uGrow; uniform vec3 uC; void main(){ if (u > uGrow) discard; float d = fract(uT - u), run = exp(-d * 13.), top = smoothstep(.90, .97, y); vec3 c = uC * (.10 + .38 * y * y) + mix(uC, vec3(1.), .55) * top * 1.1 + vec3(1., .86, .62) * run * (.35 * y + top * 2.); o = vec4(c * uK, 1.); }" })); line.frustumCulled = false; line.renderOrder = 6; g.add(line);
  const car = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: "#fff0d8", blending: T.AdditiveBlending, transparent: true, depthWrite: false })); car.scale.setScalar(0.20); car.renderOrder = 7; g.add(car); let pts = [], total = 1;
  function load(tr) {
    const raw = tr.d.match(/-?[\d.]+ -?[\d.]+/g).map((s) => s.split(" ").map(Number)), s = 1.55 / Math.max(tr.w, tr.h), P = raw.map(([x, y]) => [(x - tr.w / 2) * s, (y - tr.h / 2) * s]); if (Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-3) P.pop();
    const n = P.length, len = [0]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } total = len[n]; pts = P.map((p, i) => [...p, len[i] / total]); pts.push([...P[0], 1]);
    const pos = [], A = [], H = [], X = [], w = 0.010; const dir = (i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    for (let i = 0; i <= n; i++) { const p = P[i % n], d = dir(i % n), u = len[i] / total; for (const [y, o, h] of [[-0.13, 0, 0], [-0.004, 0, 0.86], [0, -w, 1], [0, w, 1]]) { pos.push(p[0] - d[1] * o, y, p[1] + d[0] * o); A.push(u); H.push(h); } if (i) { const a = i * 4 - 4, b = i * 4; X.push(a, a + 1, b, b, a + 1, b + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3); } }
    const G = new T.BufferGeometry(); G.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); G.setAttribute("a", new T.Float32BufferAttribute(A, 1)); G.setAttribute("h", new T.Float32BufferAttribute(H, 1)); G.setIndex(X); line.geometry.dispose(); line.geometry = G; U.uGrow.value = 0;
  }
  return { g, load, tick(dt, k) { g.visible = k > 0.01; if (!g.visible) return; U.uK.value = k; U.uGrow.value = Math.min(1.01, U.uGrow.value + dt * 0.8); U.uT.value = (U.uT.value + dt * 0.55 / Math.max(total, 1)) % 1; const u = U.uT.value; let i = 1; while (i < pts.length - 1 && pts[i][2] < u) i++; const a = pts[i - 1], b = pts[i], t = (u - a[2]) / Math.max(b[2] - a[2], 1e-5); car.position.set(a[0] + (b[0] - a[0]) * t, 0.01, a[1] + (b[1] - a[1]) * t); car.material.opacity = k * (u < U.uGrow.value ? 1 : 0); g.rotation.y += dt * 0.28; } };
}

/* ---------- SHA Weather: lightning finds the aerials ---------- */
export function makeBolts() {
  const N = 26, M = 3, pos = new Float32Array(N * 2 * 3 * M), g = new T.BufferGeometry(), idx = [], ed = []; for (let m = 0; m < M; m++) for (let i = 0; i < N; i++) { ed.push(-1, 1); if (i) { const a = (m * N + i) * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1); } } g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("e", new T.Float32BufferAttribute(ed, 1)); g.setIndex(idx);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ ...GL, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: "in float e; out float v; void main(){ v = e; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: "precision highp float; in float v; out vec4 o; uniform float uK; void main(){ float d = abs(v); o = vec4((vec3(1.) * exp(-d * d * 60.) * 1.6 + vec3(.35, .55, 1.) * exp(-d * 4.5) * .8) * uK * (1. - d), 1.); }" })); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  const v = V(), s = V(), c = V();
  function draw(m, a, b, rough, wide, cam) { const L = a.distanceTo(b), jag = [0]; for (let i = 1; i < N; i++) jag[i] = jag[i - 1] * 0.72 + (Math.random() - 0.5); s.copy(b).sub(a); c.copy(cam).sub(a); const side = s.clone().cross(c).normalize(), P = g.attributes.position; for (let i = 0; i < N; i++) { const t = i / (N - 1), env = Math.sin(Math.PI * t); v.copy(a).lerp(b, t).addScaledVector(side, jag[i] * rough * L * env); v.y += env * L * (m ? 0 : 0.10); const w = wide * (0.5 + 0.5 * env); P.setXYZ((m * N + i) * 2, v.x - side.x * w, v.y - side.y * w, v.z - side.z * w); P.setXYZ((m * N + i) * 2 + 1, v.x + side.x * w, v.y + side.y * w, v.z + side.z * w); } P.needsUpdate = true; }
  return { mesh, draw, hide(m) { const P = g.attributes.position; for (let i = 0; i < N * 2; i++) P.setXYZ(m * N * 2 + i, 0, -99, 0); P.needsUpdate = true; } };
}

/* ---------- CiniPhille: his eyes throw the film onto the page ---------- */
export function makeBeam() {
  const n = 24, pos = new Float32Array(n * 4 * 3), L = [], X = []; for (let i = 0; i < n * 4; i++) { L.push(i % 4 < 2 ? 0 : 1); } for (let i = 0; i < n; i++) { const a = i * 4; X.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("l", new T.Float32BufferAttribute(L, 1)); g.setIndex(X);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ ...GL, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: "in float l; out float t; out vec3 p; void main(){ t = l; p = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: "precision highp float; in float t; in vec3 p; out vec4 o; uniform float uK, uT; float h(vec2 q){ q = fract(q * vec2(123.34, 345.45)); q += dot(q, q + 34.345); return fract(q.x * q.y); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); } void main(){ o = vec4(vec3(1., .92, .76) * uK * (.6 + .6 * n(p.xy * 2.4 + vec2(uT * .25, p.z))) * mix(.17, .012, sqrt(t)), 1.); }" })); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false;
  return { mesh, aim(from, half, corners) { const P = g.attributes.position, rim = (t) => { const q = t * 4, i = Math.floor(q) % 4, f = q - Math.floor(q); return [i, (i + 1) % 4, f]; }; let k = 0; for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) { const [a, b, f] = rim(t), A = corners[a], B = corners[b], sx = [-1, 1, 1, -1], sy = [1, 1, -1, -1], hx = (sx[a] + (sx[b] - sx[a]) * f), hy = (sy[a] + (sy[b] - sy[a]) * f), j = i * 4 + (k++ % 2); P.setXYZ(j, from.x + half[0].x * hx + half[1].x * hy, from.y + half[0].y * hx + half[1].y * hy, from.z + half[0].z * hx + half[1].z * hy); P.setXYZ(j + 2, A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, A.z + (B.z - A.z) * f); } P.needsUpdate = true; } };
}

/* ---------- Ping Pong: his bat, the guest's bat, the ball ---------- */
export function makePong() {
  const g = new T.Group(), wood = new T.MeshStandardMaterial({ color: "#d9a866", roughness: 0.55 }), red = new T.MeshStandardMaterial({ color: "#d8202c", roughness: 0.62 }), black = new T.MeshStandardMaterial({ color: "#15161a", roughness: 0.7 });
  const bat = new T.Group(), disc = (m, z) => { const o = new T.Mesh(new T.CylinderGeometry(0.40, 0.40, 0.022, 44), m); o.rotation.x = Math.PI / 2; o.position.set(0, 0.92, z); bat.add(o); }; disc(red, 0.026); disc(wood, 0); disc(black, -0.026); const grip = new T.Mesh(new T.CapsuleGeometry(0.052, 0.52, 4, 14), wood); grip.position.set(0, 0.24, 0); grip.scale.z = 0.7; bat.add(grip); // the grip lies in the fist, the blade looks along +Z
  const ball = new T.Mesh(new T.SphereGeometry(0.13, 28, 18), new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, emissive: "#ffb648", emissiveIntensity: 0.55 })); g.add(ball);
  const ringMat = (c) => new T.ShaderMaterial({ ...GL, side: T.DoubleSide, depthTest: false, uniforms: { uC: { value: col(c) }, uA: { value: 0 }, uR: { value: 0.9 }, uFill: { value: 0 } }, vertexShader: "out vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "precision highp float; in vec2 v; out vec4 o; uniform vec3 uC; uniform float uA, uR, uFill; void main(){ float d = length(v), w = fwidth(d) * 1.2, r = smoothstep(uR + w, uR, d) * smoothstep(uR - .07 - w, uR - .07, d), f = smoothstep(uR, uR - w, d) * uFill; o = vec4(uC, max(r, f) * uA); }" });
  const mine = new T.Mesh(new T.PlaneGeometry(2, 2), ringMat("#ffffff")), aim = new T.Mesh(new T.PlaneGeometry(3, 3), ringMat("#ffd64a")); mine.renderOrder = 11; aim.renderOrder = 10; mine.material.uniforms.uFill.value = 0.22; g.add(mine, aim); g.visible = false; bat.visible = false;
  const trail = []; for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: "#ffc46a", blending: T.AdditiveBlending, transparent: true, depthWrite: false })); s.renderOrder = 8; s.userData.p = V(0, -99, 0); trail.push(s); g.add(s); }
  return { g, bat, ball, mine, aim, trail };
}

/* ---------- about: stickers of the stack round the open core, like sponsors on a car ---------- */
export function makeStickers(list) {
  const g = new T.Group(); g.visible = false;
  const items = list.map((text, i) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d"), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; let w = 0;
    const paint = () => { x.font = "italic 800 88px 'Fira Sans Extra Condensed', sans-serif"; w = Math.min(500, x.measureText(text).width + 84); x.clearRect(0, 0, 512, 128); const l = 256 - w / 2, r = 256 + w / 2; x.fillStyle = "#f4f2ec"; x.beginPath(); x.moveTo(l + 22, 10); x.lineTo(r, 10); x.lineTo(r - 22, 118); x.lineTo(l, 118); x.fill(); x.fillStyle = ["#e3182b", "#ffc400", "#1f45e0"][i % 3]; x.beginPath(); x.moveTo(l + 22, 10); x.lineTo(l + 38, 10); x.lineTo(l + 16, 118); x.lineTo(l, 118); x.fill(); x.fillStyle = "#101c3a"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 264, 70); tex.needsUpdate = true; }; paint();
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.02 })); s.scale.set(1.12, 0.28, 1); s.renderOrder = 7; s.userData = { i, paint }; g.add(s); return s;
  });
  const front = items.map(() => 0);
  return { g, items, repaint: () => items.forEach((s) => s.userData.paint()), tick(t, k, size, r) { g.visible = k > 0.01; if (!g.visible) return; items.forEach((s, i) => { const ring = i % 2, n = Math.ceil(items.length / 2), a = (Math.floor(i / 2) / n) * Math.PI * 2 + (ring ? -t * 0.17 : t * 0.21) + ring * 0.6, R = (ring ? r * 1.12 : r) * (0.35 + 0.65 * k), y = ring ? -0.62 : 0.62; s.position.set(Math.sin(a) * R, y + Math.sin(a + ring) * 0.16, Math.cos(a) * R); front[i] = Math.cos(a); const z = size * (0.86 + 0.14 * front[i]); s.scale.set(1.12 * z, 0.28 * z, 1); s.material.opacity = k * (0.35 + 0.65 * clamp(front[i] * 1.4 + 0.75)); }); } };
}

/* ---------- contacts: a sheet in both hands, the guest's words appear on it, then it becomes a letter ---------- */
export function makeSheet() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 700; const x = c.getContext("2d"), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const back = document.createElement("canvas"); back.width = 512; back.height = 350; const b = back.getContext("2d"); { b.fillStyle = "#f4f2ec"; b.fillRect(0, 0, 512, 350); b.strokeStyle = "#b9b6ac"; b.lineWidth = 5; b.beginPath(); b.moveTo(0, 0); b.lineTo(256, 200); b.lineTo(512, 0); b.stroke(); b.beginPath(); b.moveTo(0, 350); b.lineTo(190, 150); b.moveTo(512, 350); b.lineTo(322, 150); b.stroke(); ["#e3182b", "#ffc400", "#1f45e0"].forEach((q, i) => { b.fillStyle = q; b.beginPath(); b.moveTo(400 + i * 26, 318); b.lineTo(416 + i * 26, 318); b.lineTo(430 + i * 26, 262); b.lineTo(414 + i * 26, 262); b.fill(); }); } const btex = new T.CanvasTexture(back); btex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.8, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.10 }), mesh = new T.Mesh(new T.PlaneGeometry(1.86, 1.27, 1, 1), mat); mesh.visible = false; let last = null;
  function write(name, contact, text, hint) {
    const key = [name, contact, text, hint].join("\u0001"); if (key === last) return; last = key; x.fillStyle = "#f7f5ef"; x.fillRect(0, 0, 1024, 700); ["#e3182b", "#ffc400", "#1f45e0"].forEach((q, i) => { x.fillStyle = q; x.beginPath(); x.moveTo(60 + i * 30, 96); x.lineTo(78 + i * 30, 96); x.lineTo(96 + i * 30, 36); x.lineTo(78 + i * 30, 36); x.fill(); });
    x.fillStyle = "#14264d"; x.textBaseline = "alphabetic"; x.textAlign = "right"; x.font = "600 34px 'Fira Sans', sans-serif"; x.fillText((name || contact ? [name, contact].filter(Boolean).join(" · ") : "SHA-19").slice(0, 44), 964, 82); x.textAlign = "left"; x.strokeStyle = "#d6d2c6"; x.lineWidth = 2;
    const size = text.length > 260 ? 34 : text.length > 110 ? 44 : 60, step = size * 1.32, max = Math.floor(540 / step); x.font = `${text ? 400 : 400} ${size}px 'Fira Sans', sans-serif`; for (let i = 0; i < max; i++) { x.beginPath(); x.moveTo(60, 140 + step * (i + 1) + 8); x.lineTo(964, 140 + step * (i + 1) + 8); x.stroke(); }
    const lines = []; for (const para of (text || hint).split("\n")) { let l = ""; for (let w of para.split(" ")) { while (x.measureText(w).width > 890) { let n = w.length; while (n > 1 && x.measureText(w.slice(0, n)).width > 890) n--; if (l) { lines.push(l); l = ""; } lines.push(w.slice(0, n)); w = w.slice(n); } const q = l ? l + " " + w : w; if (x.measureText(q).width > 890) { lines.push(l); l = w; } else l = q; } lines.push(l); }
    x.fillStyle = text ? "#14264d" : "#6d6a60"; lines.slice(-max).forEach((l, i) => x.fillText(l, 66, 140 + step * (i + 1))); tex.needsUpdate = true;
  }
  return { mesh, write, letter(on) { const m = on ? btex : tex; if (mat.map !== m) { mat.map = m; mat.emissiveMap = m; mat.needsUpdate = true; } }, fresh() { last = null; } };
}
