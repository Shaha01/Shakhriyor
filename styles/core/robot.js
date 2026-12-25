/* ==========================================================
   CORE · the robot SHA-19
   Reads robot.bin (made in Blender: design/core/blender), dresses it and moves it.
   Every point carries four baked numbers: open sky and light of the core, for its part alone and for the whole robot.
   `join` blends them, so shadows appear between two parts exactly while they come together.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, V = (...a) => new T.Vector3(...a);

export async function read(url, onBytes) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + " " + res.status);
  const rd = res.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (onBytes) onBytes(n); }
  const blob = new Blob(parts), magic = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  const buf = await (magic[0] === 0x1f && magic[1] === 0x8b ? new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : blob.arrayBuffer());
  const len = new DataView(buf).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))); let at = 8 + len;
  for (const m of head.meshes) {
    const g = new T.BufferGeometry(), take = (A, k) => { const a = new A(buf, at, k); at += a.byteLength; return a; };
    g.setAttribute("position", new T.BufferAttribute(take(Int16Array, m.v * 4), 4)); g.setAttribute("normal", new T.BufferAttribute(take(Int8Array, m.v * 4), 4, true)); g.setAttribute("bake", new T.BufferAttribute(take(Uint8Array, m.v * 4), 4, true));
    g.setIndex(new T.BufferAttribute(take(m.wide ? Uint32Array : Uint16Array, m.i), 1)); at += -at & 3; m.geometry = g;
  }
  return head;
}

/* ---------- materials: standard ones with the baked light and a pattern of their own ---------- */
const NOISE = `
float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 side(vec3 p, vec3 n){ n = abs(n); return n.x > n.y && n.x > n.z ? p.zy : n.y > n.z ? p.xz : p.xy; }
float seam(vec3 p, vec3 c, vec3 n){ return exp(-abs(dot(p - c, normalize(n))) * 15.); }`;
const PAINT = `rough += (n3(vObj * 14.) - .5) * .08; float fl = h3(floor(vObj * 260.)); diffuseColor.rgb += fl * fl * fl * fl * .045 * clamp(1.6 - length(fwidth(vObj)) * 200., 0., 1.);`;
/* each piece may change diffuseColor, rough, metal, n (normal in the view) and add to glowing */
const PATTERN = {
  paint: PAINT,
  // the body: paint, the livery on the chest and the light that the neon in the seams throws on the panels
  hull: PAINT + `vec2 du = vec2((vObj.x + .47) / .94, (vObj.y - .37) / .32); if (vN.z > .3 && vObj.z > .2 && du.x > 0. && du.x < 1. && du.y > 0. && du.y < 1.) { vec4 k = texture2D(decal, du); diffuseColor.rgb = mix(diffuseColor.rgb, k.rgb, k.a); }
    if (power > .001) { vec3 q = vObj; float s = seam(q, vec3(.52, 0., 0.), vec3(.94, -.30, 0.)) + seam(q, vec3(-.52, 0., 0.), vec3(-.94, -.30, 0.)) + seam(q, vec3(0.), vec3(1., 0., 0.)) + seam(q, vec3(0., .82, 0.), vec3(0., 1., -.18)) + seam(q, vec3(0., -.55, 0.), vec3(0., 1., .12)) + seam(q, vec3(0., 0., -.18), vec3(0., 0., 1.));
      glowing += tint * power * s * .20 * smoothstep(0., .35, sweep - q.y) * smoothstep(1.02, .92, abs(q.x)); }`,
  metal: `rough += (n3(vObj * vec3(4., 90., 4.)) - .5) * .22; diffuseColor.rgb *= .92 + .12 * n3(vObj * 6.);`,
  rubber: `rough += (n3(vObj * 30.) - .5) * .1;`,
  carbon: `vec2 u = side(vObj, vN) * 26.; vec2 c = floor(u); float w = step(2., mod(c.x + c.y, 4.)); vec2 e = fract(u) - .5; float a = w > .5 ? e.y : e.x;
    diffuseColor.rgb *= mix(.55, 1.5, w) * (1. - a * a * 2.4); rough = mix(.30, .46, w); n = normalize(n + (w > .5 ? vec3(0., a, 0.) : vec3(a, 0., 0.)) * .22);`,
  glow: `glowing += diffuseColor.rgb * power; diffuseColor.rgb = vec3(0.);`,
  neon: `glowing += tint * power * smoothstep(0., .2, sweep - vObj.y); diffuseColor.rgb = vec3(0.);`,
  // the visor: 64 x 16 diodes on a cylinder
  screen: `vec2 size = vec2(64., 16.), g = vec2(atan(vObj.x, vObj.z + .02) * .90 / .030 + 32., (vObj.y - 2.235) / .030 + 8.), id = floor(g), e = fract(g) - .5; float fw = clamp(max(fwidth(g.x), fwidth(g.y)), .01, 8.), on = step(0., id.x) * step(id.x, 63.) * step(0., id.y) * step(id.y, 15.);
    float d = mix(smoothstep(.48, .30, length(e)), .60, smoothstep(.40, .95, fw)); vec3 c = textureLod(led, mix(id + .5, g, smoothstep(.6, 1.1, fw)) / size, max(0., log2(fw))).rgb, b = textureLod(led, g / size, 2.4).rgb;
    glowing += ((c * 2.3 + .006) * d * on + b * .30) * power; diffuseColor.rgb *= .6; rough = .07;`,
};
const TINTS = { accent: "#e3182b", accent2: "#ffc400", accent3: "#1f45e0" };
const MATS = {
  shell: { color: "#14264d", rough: 0.30, pattern: "paint" }, carbon: { color: "#282a30", rough: 0.36, pattern: "carbon" }, dark: { color: "#17191e", rough: 0.42, metal: 0.55, pattern: "metal" }, rubber: { color: "#0d0e10", rough: 0.82, pattern: "rubber" }, metal: { color: "#a9adb5", rough: 0.34, metal: 1, pattern: "metal" },
  accent: { color: TINTS.accent, rough: 0.34, pattern: "paint" }, accent2: { color: TINTS.accent2, rough: 0.36, pattern: "paint" }, accent3: { color: TINTS.accent3, rough: 0.34, pattern: "paint" },
  glow: { color: "#ff7a3a", pattern: "glow", power: 3 }, brake: { color: "#ff5a20", pattern: "glow", power: 0.4 }, neon: { color: "#000000", pattern: "neon", power: 0 }, screen: { color: "#050507", rough: 0.07, pattern: "screen", power: 1 }, lens: { color: "#101216", rough: 0.2, pattern: "rubber" },
};

function material(name, def, shared, join) {
  const m = new T.MeshStandardMaterial({ color: def.color, roughness: def.rough ?? 0.5, metalness: def.metal ?? 0 }), own = { join, power: { value: def.power ?? 0 } }, kind = def.pattern;
  m.userData = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 bake; varying vec4 vBake; varying vec3 vObj, vN; uniform vec4 pack;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBake = bake * bake; vObj = position * pack.w + pack.xyz; vN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vBake; varying vec3 vObj, vN; uniform vec3 coreColor, tint; uniform float join, power, sweep; uniform sampler2D led, decal;${NOISE}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\nfloat rough = roughnessFactor, metal = metalnessFactor; vec3 n = normal, glowing = vec3(0.);\n{ ${PATTERN[kind]} }\nroughnessFactor = clamp(rough, .04, 1.); metalnessFactor = metal; normal = n; totalEmissiveRadiance += glowing;`)
      .replace("#include <aomap_fragment>", `float sky = mix(vBake.x, vBake.y, join), lit = mix(vBake.z * .6, vBake.w, join), nv = saturate(dot(normal, normalize(vViewPosition)));
        reflectedLight.indirectDiffuse *= sky; reflectedLight.indirectSpecular *= saturate(pow(nv + sky, exp2(-16. * roughnessFactor - 1.)) - 1. + sky); reflectedLight.directDiffuse *= .25 + .75 * sky; reflectedLight.directSpecular *= smoothstep(.1, .7, sky);
        totalEmissiveRadiance += coreColor * lit * (diffuseColor.rgb * (1. - .5 * metalnessFactor) + .03);`);
  };
  m.customProgramCacheKey = () => "core-" + kind; m.name = name; return m;
}

let haloT = null; export function halo() {
  if (haloT) return haloT; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 1], [0.12, 0.62], [0.3, 0.24], [0.6, 0.06], [1, 0]].forEach(([a, b]) => q.addColorStop(a, `rgba(255,255,255,${b})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (haloT = new T.CanvasTexture(c));
}
const HALOS = [["core", 0, 0, 0, 2.9, "#ff6a2a", 0.75, "core"], ["armL", 1.70, 0.62, -0.05, 1.7, "#ff5a24", 0.5, "brakeL"], ["armR", -1.70, 0.62, -0.05, 1.7, "#ff5a24", 0.5, "brakeR"], ["body", 0, -1.4, 0, 1.7, "#ff6a30", 0.6, "jet"], ["head", 0.5, 3.59, -0.68, 0.5, "#ffb070", 0.6, "air"], ["head", -0.5, 3.59, -0.68, 0.5, "#ffb070", 0.6, "air"]];

/* how the parts hang in the air before they meet: [x, y, z, turn x, turn y, turn z] */
const APART = {
  body: [0.35, -0.55, -1.7, 0.22, 0.35, -0.06], chestL: [1.25, -0.35, 1.5, 0.1, 0.9, 0.35], chestR: [-1.35, -0.75, 1.7, -0.1, -0.8, -0.35], wing: [0.5, 0.75, -0.9, 0.5, 0.2, 0.25], flap: [0.1, 0.35, -0.2, 0.3, 0, 0.1],
  armL: [1.35, 1.0, 0.3, 0.4, 0.2, 0.5], wheelL: [0.75, 0.35, 0.25, 0, 0.7, 0], foreL: [0.35, -0.55, 0.3, 0.5, 0, 0.3], handL: [0.15, -0.35, 0.5, 0, 0.6, 0],
  armR: [-1.45, 0.45, 0.7, -0.3, -0.2, -0.5], wheelR: [-0.75, 0.35, 0.2, 0, -0.7, 0], foreR: [-0.35, -0.6, 0.3, 0.6, 0, -0.3], handR: [-0.15, -0.35, 0.5, 0, -0.6, 0],
  head: [-0.15, 1.05, 0.2, -0.16, -0.35, 0.14], eyes: [-0.75, -0.25, 1.25, 0.1, -0.35, -0.08], voice: [0.65, -0.35, 1.15, 0.45, 0.35, 0.22],
};

/* arms: shoulder, elbow, wrist as they stand in the model; k = 1 his left, -1 his right */
const LIMB = {}; for (const [n, k] of [["L", 1], ["R", -1]]) {
  const S = V(1.52 * k, 0.62, -0.05), E = V(2.02 * k, -0.55, -0.22), H = V(1.66 * k, -0.60, 0.98), u = E.clone().sub(S), f = H.clone().sub(E), d = H.clone().sub(S).normalize(), p = u.clone().addScaledVector(d, -u.dot(d)).normalize();
  LIMB[n] = { k, S, E, H, a: u.length(), b: f.length(), u: u.normalize(), f: f.normalize(), p, back: V(0, -1, 0) };
}
const m4 = new T.Matrix4(), ax = V(), ay = V(), az = V();
function basis(dir, up, out) { az.copy(dir).normalize(); ay.copy(up).addScaledVector(az, -up.dot(az)); if (ay.lengthSq() < 1e-5) ay.set(0, 0, 1).addScaledVector(az, -az.z); ay.normalize(); ax.crossVectors(ay, az); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }
for (const n in LIMB) { const L = LIMB[n]; L.q0 = basis(L.f, L.back, new T.Quaternion()).invert(); }
/* a pose: where the wrists are, where the elbows look, where the fingers point, where the back of the hand looks. Written for his left arm, the right one is mirrored */
export const pose = (t, p, dir, back) => ({ t: V(...t), p: V(...p).normalize(), d: V(...dir).normalize(), b: V(...back).normalize() });
export const flip = (o) => { const f = (v) => V(-v.x, v.y, v.z); return { t: f(o.t), p: f(o.p), d: f(o.d), b: f(o.b) }; };
export const REST = { t: LIMB.L.H.clone(), p: LIMB.L.p.clone(), d: LIMB.L.f.clone(), b: LIMB.L.back.clone() };

/* what lies outside is drawn first, so the chip does not paint what is hidden behind it */
const OUTER = { "voice:carbon": 5, "eyes:screen": 5, shell: 4, rubber: 3, accent: 2, accent2: 2, accent3: 2 };
export class Robot {
  constructor(data, { decal, led }) {
    this.root = new T.Group(); this.nodes = {}; this.join = {}; this.t = 0; this.data = data;
    this.shared = { pack: { value: new T.Vector4(...data.mid, data.span / 32000) }, coreColor: { value: new T.Color("#ff4a1c") }, tint: { value: new T.Color("#18e0ff") }, sweep: { value: 9 }, led: { value: led }, decal: { value: decal } }; this.hot = new T.Color("#ff4a1c").multiplyScalar(4.6);
    for (const [name, n] of Object.entries(data.nodes)) { const g = new T.Group(); g.name = name; g.userData = { at: V(...n.at), group: n.group }; this.nodes[name] = g; this.join[n.group] = this.join[n.group] || { value: 1 }; }
    for (const [name, n] of Object.entries(data.nodes)) { const g = this.nodes[name], p = this.nodes[n.parent]; g.userData.home = g.userData.at.clone().sub(p ? p.userData.at : V()); g.position.copy(g.userData.home); (p || this.root).add(g); }
    this.mats = {}; this.meshes = [];
    for (const m of data.meshes) {
      const g = this.nodes[m.node], grp = g.userData.group, key = m.mat + "|" + grp, def = key === "shell|body" ? { ...MATS.shell, pattern: "hull" } : MATS[m.mat], mat = this.mats[key] = this.mats[key] || material(key, def, this.shared, this.join[grp]), mesh = new T.Mesh(m.geometry, mat);
      mesh.scale.setScalar(data.span / 32000); mesh.position.set(...data.mid).sub(g.userData.at); mesh.frustumCulled = false; mesh.name = m.node + ":" + m.mat; mesh.renderOrder = -(OUTER[mesh.name] || OUTER[m.mat] || 0); g.add(mesh); this.meshes.push(mesh); if (m.mat === "neon") this.neon = mesh;
    }
    this.halos = HALOS.map(([node, x, y, z, size, color, a, kind]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: halo(), color, blending: T.AdditiveBlending, transparent: true, opacity: a, depthWrite: false })); s.scale.setScalar(size); s.position.set(x, y, z).sub(this.nodes[node].userData.at); s.userData = { a, kind, size }; s.renderOrder = 6; this.nodes[node].add(s); return s; });
    this.arm = { L: { t: LIMB.L.H.clone(), p: LIMB.L.p.clone(), d: LIMB.L.f.clone(), b: LIMB.L.back.clone() }, R: { t: LIMB.R.H.clone(), p: LIMB.R.p.clone(), d: LIMB.R.f.clone(), b: LIMB.R.back.clone() } };
    this.kick = { y: 0, vy: 0, r: 0, vr: 0 }; this.wheel = 0; this.glow = { brake: 0.3, jet: 0.5, air: 0.3 };
  }
  power(key, v) { const m = this.mats[key]; if (m) m.userData.power.value = v; }
  hit(y, r) { this.kick.vy += y; this.kick.vr += r; }
  /* the arm bends in the elbow so that the wrist gets to its place */
  bend(n, w) {
    const L = LIMB[n], A = this.arm[n], N = this.nodes, d = this.v1 || (this.v1 = V()), p = this.v2 || (this.v2 = V()), e = this.v3 || (this.v3 = V()), f = this.v4 || (this.v4 = V()), qa = this.q1 || (this.q1 = new T.Quaternion()), qf = this.q2 || (this.q2 = new T.Quaternion()), qh = this.q3 || (this.q3 = new T.Quaternion()), qi = this.q4 || (this.q4 = new T.Quaternion());
    d.copy(A.t).sub(L.S); const len = clamp(d.length(), 0.5, L.a + L.b - 0.02); d.normalize(); const c = clamp((L.a * L.a + len * len - L.b * L.b) / (2 * L.a * len), -1, 1), s = Math.sqrt(1 - c * c); p.copy(A.p).addScaledVector(d, -A.p.dot(d)).normalize();
    e.copy(d).multiplyScalar(L.a * c).addScaledVector(p, L.a * s); f.copy(d).multiplyScalar(len).sub(e).normalize(); e.normalize(); qa.setFromUnitVectors(L.u, e);
    ay.copy(L.back); if (Math.abs(f.y) > 0.75) ay.lerp(az.set(0, 0, f.y > 0 ? -1 : 1), (Math.abs(f.y) - 0.75) * 4).normalize(); basis(f, ay.clone(), qf).multiply(L.q0); basis(A.d, A.b, qh).multiply(L.q0);
    const put = (name, q) => { N[name + n].quaternion.slerpQuaternions(N[name + n].quaternion.clone(), q, w); }; put("hand", qi.copy(qf).invert().multiply(qh)); put("fore", qi.copy(qa).invert().multiply(qf)); put("arm", qa);
  }
  /* S: q (how far every group has come, 0..1), pos, yaw, tilt, roll, gaze, chest, poses, power, neon, ... */
  update(dt, S) {
    const t = (this.t += dt), N = this.nodes, K = this.kick;
    K.vy += (-K.y * 190 - K.vy * 13) * dt; K.y += K.vy * dt; K.vr += (-K.r * 150 - K.vr * 10) * dt; K.r += K.vr * dt;
    let i = 0; for (const name in N) {
      const o = N[name], u = o.userData, q = u.group === "core" ? 1 : ease(S.q[u.group]), off = APART[name]; i++; if (u.group !== "core") this.join[u.group].value = ease(q * 2 - 1);
      o.position.copy(u.home); o.rotation.set(0, 0, 0); if (off && q < 1) { const w = 1 - q, sp = u.group === "armR" ? S.spread[0] : S.spread[1]; o.position.x += (off[0] * sp + Math.sin(t * 0.5 + i * 2) * 0.06) * w; o.position.y += (off[1] + (name === "head" ? S.spread[2] : name === "armR" ? S.spread[3] : 0) + Math.sin(t * 0.7 + i) * 0.08) * w; o.position.z += off[2] * w; o.rotation.set((off[3] + Math.sin(t * 0.4 + i) * 0.06) * w, (off[4] + Math.sin(t * 0.31 + i * 3) * 0.08) * w, off[5] * w); }
    }
    this.root.position.set(S.pos[0], S.pos[1] + Math.sin(t * 1.1) * 0.05 + K.y, S.pos[2]); this.root.rotation.set(S.tilt + Math.sin(t * 0.8) * 0.008, S.yaw, S.roll + K.r + Math.sin(t * 0.63) * 0.010);
    const live = ease(S.q.head), add = (n, x = 0, y = 0, z = 0) => { const o = N[n]; o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; };
    add("head", (-S.gaze[1] * 0.30 + Math.sin(t * 0.9) * 0.012 + S.nod) * live, (S.gaze[0] * 0.62 + S.look) * live, (-S.gaze[0] * 0.06 + Math.sin(t * 0.55) * 0.014) * live);
    add("chestL", 0, S.chest * 1.5, 0); add("chestR", 0, -S.chest * 1.5, 0); add("flap", S.flap * 0.62, 0, 0); this.wheel += S.spin * dt; add("wheelL", this.wheel); add("wheelR", this.wheel);
    for (const n of ["L", "R"]) { const A = this.arm[n], P = S.poses[n], k = 1 - Math.exp(-dt * (P.fast || 5)); for (const v of ["t", "p", "d", "b"]) A[v].lerp(P[v], k); A.p.normalize(); A.d.normalize(); A.b.normalize(); const w = Math.sin(t * 1.1 + (n === "L" ? 1 : 2.2)) * 0.03; A.t.y += w * dt * 4; this.bend(n, ease(S.q["arm" + n])); }
    const pulse = S.power * (0.93 + 0.07 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.3)); this.shared.coreColor.value.copy(this.hot).multiplyScalar(pulse); this.power("glow|core", 3 * (0.4 + 0.6 * pulse));
    this.neon.visible = S.neon > 0.004; this.power("neon|body", S.neon * 3.4); this.power("shell|body", S.neon); this.shared.sweep.value = S.sweep;
    const G = this.glow, near = (k, v, s = 5) => { G[k] += (v - G[k]) * (1 - Math.exp(-dt * s)); return G[k]; }; const br = near("brake", clamp(0.12 + Math.abs(S.spin) * 0.10 + S.heat, 0, 1), 2.5); this.power("brake|armL", br * 3.4); this.power("brake|armR", br * 3.4); this.power("glow|body", 0.6 + near("jet", S.jet) * 4.4); this.power("glow|head", 1 + near("air", S.air) * 5); this.power("glow|voice", 0.5 + S.mouth * 4.5); this.power("glow|armL", 1.6); this.power("glow|armR", 1.6); this.power("screen|eyes", S.visor);
    for (const h of this.halos) { const k = h.userData.kind, v = k === "core" ? pulse : k === "jet" ? G.jet * ease(S.q.body) : k === "air" ? G.air : br * br * ease(S.q[k === "brakeL" ? "armL" : "armR"]); h.material.opacity = h.userData.a * v * S.haze; h.visible = h.material.opacity > 0.01; }
  }
}

/* ---------- soft boxes of a photo studio, seen only in reflections ---------- */
export function studio(renderer) {
  const s = new T.Scene(), p = new T.PMREMGenerator(renderer); s.background = new T.Color("#0a0c10");
  for (const [x, y, z, w, h, color, power] of [[-4, 7, 4, 1.2, 10, "#ffffff", 9], [0, 7, 4, 1.2, 10, "#ffffff", 9], [4, 7, 4, 1.2, 10, "#ffffff", 9], [7, 1, 2, 2, 8, "#dfe8ff", 4], [-7, 1, 1, 2, 8, "#ffe0d0", 3], [0, 0, 9, 14, 1.2, "#ffffff", 0.9], [0, -7, 0, 9, 9, "#3a3d44", 1]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const t = p.fromScene(s, 0.02, 0.1, 100).texture; p.dispose(); return t;
}
