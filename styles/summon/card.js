/* ==========================================================
   SUMMON: the card. A frame of glazed tiles and gold leaf with a pointed arch; behind the arch there is a real scene (portals.js),
   and the main thing of the scene flies out past the frame. The card of the summoner is built here.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
import { U, share, SKY } from "./shaders.js?v=002156b0";
import { buildPortal, PORTALS } from "./portals.js?v=6213eb9a";
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const SC = 1.42, WIN = { w: 1.2, y0: -1.75, y1: 0.75, top: 1.75 }, OUT = { w: 1.5, y0: -2.70, y1: 2.0 }; // in card units; one unit is 1.42 of the world
const spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 10) * (1 - k * k)), backOut = (k) => { k = clamp(k); const c = 1.45; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

/* the pointed arch; o makes it wider on all sides */
function archPath(o = 0, hole = false) {
  const p = hole ? new T.Path() : new T.Shape(), w = WIN.w + o, n = 18, at = (t) => [w * (1 - Math.pow(t, 2.15)), WIN.y1 + (WIN.top + o * 1.25 - WIN.y1) * t]; p.moveTo(-w, WIN.y0 - o); p.lineTo(w, WIN.y0 - o); p.lineTo(w, WIN.y1); for (let i = 1; i <= n; i++) { const [x, y] = at(i / n); p.lineTo(x, y); } for (let i = n - 1; i > 0; i--) { const [x, y] = at(i / n); p.lineTo(-x, y); } p.lineTo(-w, WIN.y1); p.closePath(); return p;
}
const plate = (o, c = 0.13, hole = false) => { const p = hole ? new T.Path() : new T.Shape(), w = OUT.w + o, a = OUT.y0 - o, b = OUT.y1 + o; p.moveTo(-w + c, a); p.lineTo(w - c, a); p.lineTo(w, a + c); p.lineTo(w, b - c); p.lineTo(w - c, b); p.lineTo(-w + c, b); p.lineTo(-w, b - c); p.lineTo(-w, a + c); p.closePath(); return p; };

/* ---------- drawings of the frame: colour in RGB, gold leaf in alpha ---------- */
const PX = 256, CW = OUT.w * 2 * PX, CH = Math.round((OUT.y1 - OUT.y0) * PX);
function twoLayers(w, h, fn) {
  const make = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); }, a = make(), b = make(); b.fillStyle = "#000"; b.fillRect(0, 0, w, h); fn(a, b); const d = a.getImageData(0, 0, w, h), g = b.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4; out[o] = d.data[i]; out[o + 1] = d.data[i + 1]; out[o + 2] = d.data[i + 2]; out[o + 3] = g[i]; }
  const t = new T.DataTexture(out, w, h, T.RGBAFormat, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const starPath = (g, x, y, n, a, b, rot = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i * PI / n + rot, r = i & 1 ? b : a; g.lineTo(x + r * Math.sin(t), y - r * Math.cos(t)); } g.closePath(); };
function faceTex() {
  return twoLayers(CW, CH, (c, m) => {
    const cob = "#0b2f9c", tq = "#0fa9b4", white = "#f6f3e4", deep = "#071d66"; c.fillStyle = cob; c.fillRect(0, 0, CW, CH); m.fillStyle = m.strokeStyle = "#fff"; c.lineJoin = m.lineJoin = "round";
    // the band of lozenges along the edge
    const b0 = 14, bw = 42, L = 32; c.fillStyle = deep; c.fillRect(0, 0, CW, CH); const loz = (x, y, vert) => { c.beginPath(); const a = vert ? bw / 2 - 5 : L / 2 - 1, b = vert ? L / 2 - 1 : bw / 2 - 5; c.moveTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.lineTo(x - a, y); c.closePath(); c.fill(); };
    const nx = Math.round((CW - 2 * b0 - bw) / L), ny = Math.round((CH - 2 * b0 - bw) / L); for (let i = 0; i <= nx; i++) for (const y of [b0 + bw / 2, CH - b0 - bw / 2]) { c.fillStyle = i % 4 ? white : tq; loz(b0 + bw / 2 + (CW - 2 * b0 - bw) * i / nx, y, false); } for (let i = 1; i < ny; i++) for (const x of [b0 + bw / 2, CW - b0 - bw / 2]) { c.fillStyle = i % 4 ? white : tq; loz(x, b0 + bw / 2 + (CH - 2 * b0 - bw) * i / ny, true); }
    m.lineWidth = 7; m.strokeRect(b0 - 7, b0 - 7, CW - 2 * b0 + 14, CH - 2 * b0 + 14); m.lineWidth = 6; const e = b0 + bw; m.strokeRect(e, e, CW - 2 * e, CH - 2 * e);
    c.fillStyle = cob; c.fillRect(e, e, CW - 2 * e, CH - 2 * e);
    // spandrels: turquoise with a lattice of stars that grows from the apex
    const Y = (y) => (OUT.y1 - y) * PX, X = (x) => (x + OUT.w) * PX, bot = Y(WIN.y1 - 0.5); c.save(); c.beginPath(); c.rect(e, e, CW - 2 * e, bot - e); c.clip(); c.fillStyle = tq; c.fillRect(e, e, CW - 2 * e, bot - e);
    c.strokeStyle = white; c.lineWidth = 3.2; const q = 66; for (let y = -1; y < 9; y++) for (let x = -7; x <= 7; x++) { const px = CW / 2 + x * q, py = e + 10 + y * q; c.save(); c.translate(px, py); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * PI / 4; c.moveTo(-Math.cos(a) * q, -Math.sin(a) * q); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.globalAlpha = 0.42; c.stroke(); c.globalAlpha = 1; c.fillStyle = (x + y) & 1 ? cob : deep; starPath(c, 0, 0, 8, 25, 16.5, PI / 8); c.fill(); c.stroke(); if (!((x + y) & 1)) { starPath(m, 0, 0, 8, 12, 7.5, PI / 8); m.fill(); } c.restore(); if (!((x + y) & 1)) { m.save(); m.translate(px, py); if (py < bot && px > e && px < CW - e) { starPath(m, 0, 0, 8, 13, 8, PI / 8); m.fill(); } m.restore(); } }
    c.restore(); m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.lineWidth = 6; m.beginPath(); m.moveTo(e, bot); m.lineTo(CW - e, bot); m.stroke();
    // narrow sides of the arch
    c.fillStyle = white; for (let y = bot + 26; y < Y(WIN.y0) - 6; y += 34) for (const x of [(e + X(-WIN.w)) / 2 - 7, (X(WIN.w) + CW - e) / 2 + 7]) { starPath(c, x, y, 4, 13, 5.5); c.fill(); }
    // the bottom plate for the name
    const y0 = Y(WIN.y0 - 0.17), y1 = CH - e - 12; c.fillStyle = deep; c.fillRect(e + 12, y0, CW - 2 * e - 24, y1 - y0); m.lineWidth = 5; m.strokeRect(e + 12, y0, CW - 2 * e - 24, y1 - y0); m.restore();
  });
}
function nameTex(name, n) {
  const W = 640, H = 176; return twoLayers(W, H, (c, m) => { c.fillStyle = "#071d66"; c.fillRect(0, 0, W, H); m.fillStyle = "#fff"; m.textAlign = "center"; m.textBaseline = "alphabetic"; let s = 92; const fnt = () => { m.font = `700 ${s}px 'El Messiri', serif`; }; fnt(); while (m.measureText(name).width > W - 180 && s > 30) { s -= 2; fnt(); } const b = m.measureText(name); m.fillText(name, W / 2, H / 2 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
    for (const x of [44, W - 44]) { starPath(m, x, H / 2, n, 34, n > 9 ? 25 : n > 6 ? 19 : 13); m.fill(); m.fillStyle = "#000"; m.beginPath(); m.arc(x, H / 2, 8, 0, TAU); m.fill(); m.fillStyle = "#fff"; } });
}
function backTex() { return twoLayers(CW >> 1, CH >> 1, (c, m) => { const w = CW >> 1, h = CH >> 1, S = window.SEALS; c.fillStyle = "#0b2f9c"; c.fillRect(0, 0, w, h); c.fillStyle = "#071d66"; c.beginPath(); c.arc(w / 2, h / 2, 168, 0, TAU); c.fill(); m.strokeStyle = "#fff"; m.lineWidth = 5; m.strokeRect(10, 10, w - 20, h - 20); m.lineWidth = 2; m.strokeRect(22, 22, w - 44, h - 44); m.translate(w / 2, h / 2); m.scale(1.6, 1.6); for (const k of S.seal("contact").strokes) { m.lineWidth = k.w * 1.5; m.stroke(new Path2D(S.path(k.pts, 8))); } }); }

/* ---------- glaze and gold of the card ---------- */
const VS = "varying vec3 vN, vP; varying vec2 vQ; void main() { vQ = position.xy; vN = mat3(modelMatrix) * normal; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }";
const FS = `${SKY} uniform sampler2D tMap; uniform vec4 uBox; uniform float uAu, uDim; varying vec3 vN, vP; varying vec2 vQ;
void main() { vec3 N = normalize(vN), V = normalize(vP - cameraPosition), R = reflect(V, N); vec4 t = uAu > .5 ? vec4(1.) : texture2D(tMap, (vQ - uBox.xy) / uBox.zw); if (abs(N.z) < .3 && uAu < .5 && dot(N.xz, N.xz) > .5 && abs(N.y) < .2) t.a = max(t.a, 0.);
  vec3 sky = mix(vec3(.60, .82, .90), vec3(.95, .99, 1.), smoothstep(-.35, .55, R.y)); sky = mix(sky, vec3(.10, .22, .52), smoothstep(.62, .95, R.y)); float key = dot(N, normalize(vec3(-.42, .62, .66))), lit = .60 + .46 * smoothstep(-.1, .85, key); // a soft light from the upper left
  float sweep = R.x * .8 + R.y * .55; vec3 c = t.rgb * lit * 1.06; c = mix(c, sky, .06 + .30 * pow(1. - max(dot(-V, N), 0.), 4.)); c += vec3(1., .98, .9) * smoothstep(.10, 0., abs(sweep - .16)) * .13;
  float e = dot(sky, vec3(.35, .45, .2)); vec3 g = mix(vec3(.50, .27, .015), vec3(1., .77, .20), smoothstep(.25, .98, e * lit)); g += vec3(1., .92, .66) * (smoothstep(.16, 0., abs(sweep - .16)) * .75 + smoothstep(.05, 0., abs(sweep + .30)) * .4);
  float rim = pow(1. - max(dot(-V, N), 0.), 3.); g += vec3(1., .85, .5) * rim * .3; c = mix(c, g, t.a); c *= uDim; c = mix(c, vec3(1., .72, .2) * (.6 + .5 * e), uEcl * t.a * .7); gl_FragColor = vec4(c, uEcl * t.a * .15); }`;

/* ---------- the card of the summoner: the portrait leans out of the arch, six signs turn around it ---------- */
const FACE_FS = "uniform sampler2D tMap; uniform float uDim; uniform vec3 uTint; varying vec2 vU; varying vec3 vL; void main() { vec4 t = texture2D(tMap, vU); float w = 1.2, y1 = .75, k = clamp((vL.y - y1) / 1., 0., 1.); if (vL.y < -1.75) discard; float in1 = vL.y < y1 ? step(abs(vL.x), w) : step(abs(vL.x), w * (1. - pow(k, 2.15))); if (in1 < .5 && vL.y < .15) discard; if (t.a < .5) discard; gl_FragColor = vec4(t.rgb * uDim, 0.); }";
function summoner(loader, url) {
  const inside = new T.Group(), out = new T.Group(), dim = { value: 1 }, flat = (fs, u = {}) => new T.ShaderMaterial({ uniforms: { uDim: dim, uTime: U.uTime, ...u }, vertexShader: "varying vec2 vU; varying vec3 vL; void main() { vU = uv; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: fs });
  const back = new T.Mesh(new T.PlaneGeometry(14, 12), flat("uniform float uDim, uTime; varying vec3 vL; void main() { vec2 q = vL.xy - vec2(0., .9); float a = atan(q.y, q.x), r = length(q), ray = step(.5, fract(a / 6.2831853 * 16. + uTime * .012)); vec3 c = mix(vec3(.055, .66, .72), vec3(.075, .74, .77), ray); c = mix(vec3(.99, .97, .86), c, smoothstep(1.60, 1.63, r)); c = mix(c, vec3(1., .80, .24), smoothstep(1.66, 1.68, r) * smoothstep(1.86, 1.84, r)); gl_FragColor = vec4(c * uDim, 0.); }")); back.position.z = -3.2; inside.add(back);
  const signs = [], ids = window.SEALS_DECK || ["f1", "weather", "cinema", "night", "pong", "kana"], disc = (id) => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.translate(128, 128); g.fillStyle = "#0b2f9c"; g.beginPath(); g.arc(0, 0, 126, 0, TAU); g.fill(); g.strokeStyle = "#ffcf4a"; g.scale(1.18, 1.18); const s = window.SEALS.seal(id); for (const k of s.strokes) { g.lineWidth = k.w * 2; g.stroke(new Path2D(window.SEALS.path(k.pts, s.n))); } const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; return t; };
  ids.slice(0, 8).forEach((id, i) => { const m = flat("uniform sampler2D tMap; uniform float uDim; varying vec2 vU; void main() { vec4 t = texture2D(tMap, vU); float r = length(vU - .5) * 2.; gl_FragColor = vec4(mix(t.rgb, vec3(1., .78, .22), smoothstep(.90, .93, r)) * uDim, 0.); }", { tMap: { value: disc(id) } }); m.side = T.DoubleSide; const o = new T.Mesh(new T.CircleGeometry(0.46, 40), m); signs.push(o); });
  const pic = flat(FACE_FS, { tMap: { value: null }, uTint: { value: new T.Vector3(1, 1, 1) } }), face = new T.Mesh(new T.PlaneGeometry(1, 1), pic); face.visible = false;
  loader.load(url, (t) => { t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; pic.uniforms.tMap.value = t; const w = 5.0, h = w * t.image.height / t.image.width, g = new T.PlaneGeometry(w, h); g.translate(-0.03, 1.98 - h / 2 + 0.28, 0); face.geometry.dispose(); face.geometry = g; face.visible = true; }); out.add(face); face.position.z = 0.10;
  return { inside, out, dim, update(t, open) { signs.forEach((o, i) => { const a = i / signs.length * TAU + t * 0.10, front = Math.cos(a) > 0.0 ? 1 : 0, z = Math.cos(a) * 1.15 - 0.25, x = Math.sin(a) * mix(0.9, 1.62, open), y = 0.55 - Math.cos(a) * 1.55 + Math.sin(t * 0.9 + i) * 0.04; o.position.set(x, y, front ? 0.34 + z * 0.3 : -1.5 + z * 0.5); o.scale.setScalar(front ? 0.86 * open + 0.001 : 1.05); o.rotation.set(0, Math.sin(t * 0.6 + i * 1.7) * 0.35, 0); const to = front ? out : inside; if (o.parent !== to) { to.add(o); } o.material.stencilWrite = !front; o.material.stencilFunc = T.EqualStencilFunc; o.material.stencilRef = 1; }); } };
}

export async function buildCard({ low, words, r, face }) {
  const g = new T.Group(), body = new T.Group(); g.visible = false; g.scale.setScalar(SC); g.add(body); const dim = { value: 1 }, mat = (map, box, au) => new T.ShaderMaterial({ uniforms: { ...share("uTime", "uEcl", "uSun"), tMap: { value: map }, uBox: { value: new T.Vector4(...box) }, uAu: { value: au }, uDim: dim }, vertexShader: VS, fragmentShader: FS });
  const ext = (s, depth, bevel, z, m, ro = -3) => { const G = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 }); const o = new T.Mesh(G, m); o.position.z = z; o.renderOrder = ro; body.add(o); return o; };
  const box = [-OUT.w, OUT.y0, OUT.w * 2, OUT.y1 - OUT.y0], gold = mat(null, box, 1), s0 = plate(0); s0.holes.push(archPath(0.02, true)); const front = mat(faceTex(), box, 0); ext(s0, 0.10, 0.02, -0.06, front); const s1 = plate(0.05); s1.holes.push(plate(-0.035, 0.12, true)); ext(s1, 0.15, 0.03, -0.09, gold); const s2 = archPath(0.075); s2.holes.push(archPath(0, true)); ext(s2, 0.20, 0.03, -0.09, gold);
  const label = mat(null, [-1.13, -2.42, 2.26, 0.62], 0), lab = new T.Mesh(new T.PlaneGeometry(2.26, 0.62).translate(0, -2.11, 0.072), label); lab.renderOrder = -2.9; body.add(lab); const back = new T.Mesh(new T.PlaneGeometry(OUT.w * 2, OUT.y1 - OUT.y0).translate(0, (OUT.y0 + OUT.y1) / 2, 0).rotateY(PI), mat(backTex(), box, 0)); back.position.z = -0.07; back.renderOrder = -3; body.add(back);
  // the window: mark it in the stencil, then forget the depth behind it
  const arch = new T.ShapeGeometry(archPath(0.03), 8), st = { stencilWrite: true, stencilRef: 1 }, mask = new T.Mesh(arch, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, ...st, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp })); mask.renderOrder = -5; const clear = new T.Mesh(arch, new T.ShaderMaterial({ uniforms: { uC: { value: new T.Vector3(0.05, 0.6, 0.66) } }, depthFunc: T.AlwaysDepth, ...st, stencilFunc: T.EqualStencilFunc, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }", fragmentShader: "uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 0.); }" })); clear.renderOrder = -4; body.add(mask, clear);

  const loader = new T.TextureLoader(), made = {}, names = {}; let now = null, tone = "";
  function scene(id) { // the scene of a project; a project without a scene of its own gets its circle in depth
    if (made[id]) return made[id]; let s; try { s = id === "about" ? summoner(loader, face) : PORTALS.includes(id) ? buildPortal(T, id) : null; } catch (e) { console.warn("Summon: no scene for", id, e && e.message); } if (!s) s = plain(id);
    s.dims = []; s.inside.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = T.EqualStencilFunc; if (o.renderOrder < 0) o.renderOrder = 0; } }); for (const k of [s.inside, s.out]) if (id !== "about") k.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) quiet(m); }); for (const k of [s.inside, s.out]) k.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.uniforms && m.uniforms.uDim && !s.dims.includes(m.uniforms.uDim)) s.dims.push(m.uniforms.uDim); }); s.inside.visible = s.out.visible = false; body.add(s.inside, s.out); return (made[id] = s);
  }
  // alpha is the glow of the picture: solid things leave it alone, additive light adds to it
  function quiet(m) { if (m.blending !== T.NormalBlending) return; const clear = m.transparent; m.blending = T.CustomBlending; m.blendSrc = clear ? T.SrcAlphaFactor : T.OneFactor; m.blendDst = clear ? T.OneMinusSrcAlphaFactor : T.ZeroFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = clear ? T.OneFactor : T.ZeroFactor; }
  /* a project that has no scene yet: a well of its own circles one behind another, its first letter flies out */
  function plain(id) {
    const inside = new T.Group(), out = new T.Group(), rings = [], add = (to, m, w, z) => { const o = new T.Mesh(new T.PlaneGeometry(w, w), m); o.position.z = z; to.add(o); return o; }, flat = (t) => new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), pic = (fn) => { const c = document.createElement("canvas"); c.width = c.height = 512; const q = c.getContext("2d"); q.translate(256, 256); fn(q); return new T.CanvasTexture(c); }, s = window.SEALS.seal(id);
    add(inside, new T.MeshBasicMaterial({ color: 0x071d66 }), 16, -6); [["#0b2f9c", "#1a4fd0"], ["#0a6f9c", "#19c3c4"], ["#0c9fb0", "#bff0ea"], ["#1147c4", "#ffcb3c"]].forEach(([fill, ink], i) => rings.push(add(inside, flat(pic((q) => { q.scale(2.42, 2.42); q.fillStyle = fill; q.beginPath(); q.arc(0, 0, 103, 0, 7); q.fill(); q.strokeStyle = ink; for (const k of s.strokes) { q.lineWidth = k.w * 1.8; q.stroke(new Path2D(window.SEALS.path(k.pts, s.n))); } })), [5.6, 4.0, 2.75, 1.7][i], -4.4 + i * 1.2)));
    const letter = add(out, flat(pic((q) => { q.font = "700 400px 'El Messiri', serif"; q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; const c = [...String(words(id).title)][0].toUpperCase(); q.lineWidth = 58; q.strokeStyle = "#071d66"; q.strokeText(c, 0, 40); q.lineWidth = 26; q.strokeStyle = "#f6f3e4"; q.strokeText(c, 0, 40); q.fillStyle = "#ffcb3c"; q.fillText(c, 0, 40); })), 2.9, 0.7);
    return { inside, out, update(t, open) { rings.forEach((o, i) => { o.rotation.z = t * (i & 1 ? -0.10 : 0.13); }); letter.visible = open > 0.01; letter.scale.setScalar(Math.max(0.01, open)); letter.position.set(0.55 * open, -0.5 * open + 0.05 * Math.sin(t * 1.6), 0.2 + 0.9 * open); letter.rotation.z = -0.10 + 0.05 * Math.sin(t * 1.1); } };
  }
  const api = {
    g, body, scene, made, frame: { top: 0, bottom: 0, ratio: (OUT.w * 2 + 0.1) / (OUT.y1 - OUT.y0 + 0.1), y: 3.93 },
    name(id) { const w = words(id); const k = id + w.title; if (!names[k]) names[k] = nameTex(w.title, w.n); return names[k]; },
    update(t, dt, p) {
      const id = p.id, on = !!id && p.in > 0.001 && p.flip < 0.5; g.visible = on; const C = U.uCard.value, S = U.uCardS.value; if (now !== id) { if (now && made[now]) made[now].inside.visible = made[now].out.visible = false; now = id; if (id) { const s = scene(id); s.inside.visible = s.out.visible = true; label.uniforms.tMap.value = api.name(id); } } if (!on) { S.z = 0; return; }
      const e = p.rite ? backOut(p.in) : backOut(p.in), turn = p.rite ? (1 - Math.pow(clamp(p.in), 0.55)) * -TAU * 1.5 : (1 - p.in) * (1 - p.in) * -2.6, fl = p.flip * PI, m = p.mouse; body.rotation.set(p.flip ? 0 : m.y * 0.10 + Math.sin(t * 0.8) * 0.012, turn + fl + (p.flip ? 0 : m.x * 0.24 + Math.sin(t * 0.6) * 0.02), 0); g.position.set(0, mix(p.rite ? 5.5 : -3.2, api.frame.y, p.rite ? clamp(e) : Math.min(e, 1.04)) + Math.sin(t * 1.1) * 0.045, 0); g.scale.setScalar(SC * Math.max(0.02, p.rite ? e : 0.55 + 0.45 * e)); dim.value = p.dim;
      const s = made[id]; s.dims.forEach((d) => { d.value = p.dim; }); s.update(t, spring(p.open) * (1 - clamp(p.flip * 3))); const facing = Math.cos(body.rotation.y) > 0.05; mask.visible = clear.visible = facing; s.inside.visible = facing; s.out.visible = facing;
      C.set(g.position.x, g.position.y + (OUT.y0 + OUT.y1) / 2 * g.scale.x, g.position.z, body.rotation.y); S.set(OUT.w * g.scale.x, (OUT.y1 - OUT.y0) / 2 * g.scale.x, p.rite ? clamp((p.in - 0.3) * 3) : 1);
    },
  };
  api.frame.top = api.frame.y + (OUT.y1 + 0.05) * SC; api.frame.bottom = api.frame.y + (OUT.y0 - 0.05) * SC; return api;
}
