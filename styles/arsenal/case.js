/* ==========================================================
   ARSENAL: the case itself. Built for the size of the window: ribbed lid with the name moulded in, two latches, a handle, the shell around the insert, the orange floor of the studio.
   ========================================================== */
import { kit } from "./geo.js?v=1d454f09";
import { GLYPHS } from "./glyphs.js?v=b7899755";
import { U, STUDIO } from "./shaders.js?v=f08eef20";
import { F } from "./foam.js?v=847c4d59";

export function buildCase(T, mat) {
  const G = kit(T), lid = new T.Group(), body = new T.Group(), hinge = new T.Group(), latches = [new T.Group(), new T.Group()], handle = new T.Group(); lid.add(hinge); body.add(...latches, handle); let key = "";
  const TEXN = { rubber: 20, brushed: 60, leather: 80 };
  const tint = (g, c, metal, rough, coat = 0, tex = "") => { const n = g.attributes.position.count, C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), E = new Uint8Array(n * 2), k = new T.Color(c); for (let i = 0; i < n; i++) { C[i * 4] = Math.sqrt(k.r) * 255; C[i * 4 + 1] = Math.sqrt(k.g) * 255; C[i * 4 + 2] = Math.sqrt(k.b) * 255; M[i * 4] = metal * 255; M[i * 4 + 1] = rough * 255; M[i * 4 + 2] = coat * 255; E[i * 2] = 255; E[i * 2 + 1] = TEXN[tex] || 0; } g.setAttribute("aCol", new T.BufferAttribute(C, 4, true)); g.setAttribute("aMat", new T.BufferAttribute(M, 4, true)); g.setAttribute("aExt", new T.BufferAttribute(E, 2, true)); return g; };
  const add = (to, g, ...look) => { const m = new T.Mesh(tint(g, ...look), mat); m.frustumCulled = false; to.add(m); return m; };
  const rr = (w, h, r, x = 0, y = 0) => G.rounded([[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]], 5);
  const clear = (g) => { while (g.children.length) { const c = g.children[0]; if (c.geometry) c.geometry.dispose(); g.remove(c); } };

  function word(s, size) { // raised letters
    const out = []; let x = 0; for (const ch of s) { const g = GLYPHS.rubik[ch]; const loops = g[1].map((c) => { const p = []; for (let i = 0; i < c.length; i += 3) p.push([c[i], c[i + 1], c[i + 2]]); const q = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; q.push(a); if (!a[2] && !b[2]) q.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1]); }); while (!q[0][2]) q.push(q.shift()); const o = []; for (let i = 0; i < q.length; i++) { const a = q[i]; if (!a[2]) continue; o.push([a[0], a[1]]); const m = q[(i + 1) % q.length]; if (m[2]) continue; const b = q[(i + 2) % q.length]; for (let k = 1; k < 5; k++) { const t = k / 5, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); } } return o.map(([a, b]) => [x + a * size / 1000, b * size / 1000]); }); const outer = loops.reduce((a, b) => (Math.abs(G.area(a)) > Math.abs(G.area(b)) ? a : b)); out.push([outer, loops.filter((l) => l !== outer)]); x += g[0] * size / 1000; }
    return [out, x];
  }

  function build(w, h) {
    [hinge, body].forEach((g) => { const keep = g === body ? [...latches, handle] : []; keep.forEach((k) => g.remove(k)); clear(g); keep.forEach((k) => g.add(k)); }); [...latches, handle].forEach(clear);
    const m = Math.min(w, h), tall = h > w, B = Math.max(26, m * 0.048), R = m * 0.06, W = w + B * 2, H = h + B * 2, big = 999, shell = "#24262b", dk = "#17181b", bev = Math.max(5, m * 0.011);
    // lid: local zero = middle of the hinge, the lid hangs down (-y)
    const cy = -H / 2, z0 = 10, z1 = z0 + m * 0.085; add(hinge, G.plate(rr(W, H, R, 0, cy), z0, z1, { bevel: bev * 2.1, back: bev * 0.6, max: big, seg: 6 }), shell, 0.05, 0.50, 0, "leather");
    add(hinge, G.plate(rr(W + B * 0.32, H + B * 0.32, R * 1.1, 0, cy), z0 - 4, z0 + m * 0.022, { bevel: bev * 0.7, max: big, noFront: false, holes: [rr(W - B * 0.6, H - B * 0.6, R * 0.8, 0, cy)] }), dk, 0.05, 0.46, 0, "leather");
    const IW = W - B * 3.0, IH = H - B * 3.0; add(hinge, G.plate(rr(IW, IH, R * 0.7, 0, cy), z1 - 1, z1 + m * 0.012, { bevel: bev * 0.8, max: big, seg: 4, noBack: true, holes: [rr(IW - B * 0.9, IH - B * 0.9, R * 0.5, 0, cy)] }), shell, 0.05, 0.50, 0, "leather");
    const n = tall ? 5 : 4, rw = IW - B * 3.2, top = cy + IH / 2 - B * 1.5, zone = IH * (tall ? 0.30 : 0.40), rh = zone / (n * 1.62); for (let i = 0; i < n; i++) add(hinge, G.plate(rr(rw, rh, rh * 0.45, 0, top - rh * (0.5 + i * 1.62)), z1 - 1, z1 + m * 0.020, { bevel: Math.min(bev * 1.2, rh * 0.42), max: big, seg: 4, noBack: true }), shell, 0.05, 0.48, 0, "leather");
    const s = tall ? ["SHAH", "RIYOR"] : ["SHAHRIYOR"], fit = Math.min(...s.map((x) => rw / word(x, 1)[1])), size = Math.min(fit, IH * (tall ? 0.17 : 0.34)); s.forEach((x, k) => { const [L, len] = word(x, size), y = top - zone - B * (tall ? 0.8 : 0.35) - size * 0.70 - k * size * 0.86; for (const [o, hs] of L) add(hinge, G.at(G.plate(o, z1 - 1, z1 + m * 0.013, { holes: hs, bevel: Math.min(3.2, size * 0.02), max: big, seg: 2, noBack: true }), -len / 2, y), "#2b2d33", 0.05, 0.36); });
    for (const x of [-1, 1]) for (const y of [0, 1]) add(hinge, G.at(G.plate(rr(B * 1.5, B * 1.5, B * 0.4), z1 - 2, z1 + m * 0.016, { bevel: bev, max: big, noBack: true }), x * (W / 2 - B * 1.15), -B * 1.15 - y * (H - B * 2.3)), shell, 0.05, 0.46, 0, "leather");
    // shell around the insert, seal
    add(body, G.plate(rr(W, H, R, 0, cy), -m * 0.30, 4, { bevel: bev, back: bev * 2, max: big, holes: [rr(w + 2, h + 2, R * 0.45, 0, cy)], seg: 4 }), shell, 0.05, 0.50, 0, "leather"); add(body, G.plate(rr(W - B * 0.55, H - B * 0.55, R * 0.8, 0, cy), 2, 8, { bevel: 2.4, max: big, holes: [rr(W - B * 1.0, H - B * 1.0, R * 0.7, 0, cy)] }), "#0c0c0e", 0, 0.7);
    // latches: orange, on a steel axle
    const lw = Math.max(m * 0.15, 64), lh = lw * 0.82; latches.forEach((g, i) => { const x = (i ? 1 : -1) * W * (tall ? 0.27 : 0.255); g.position.set(x, -H - B * 0.18, z0 - 4); const f = (y, hh, ww, z, zz, r, ...look) => add(g, G.at(G.plate(rr(ww, hh, r), z, zz, { bevel: Math.min(bev, (zz - z) * 0.45), max: big, seg: 4 }), 0, y), ...look); f(lh * 0.50, lh * 1.08, lw, z1 - z0 - lw * 0.02, z1 - z0 + lw * 0.12, lw * 0.10, "#ff5a10", 0, 0.34, 0.5); f(lh * 0.52, lh * 0.60, lw * 0.70, z1 - z0 + lw * 0.115, z1 - z0 + lw * 0.150, lw * 0.07, "#e84c08", 0, 0.36, 0.5); for (let k = 0; k < 3; k++) f(lh * (0.36 + k * 0.16), lh * 0.055, lw * 0.50, z1 - z0 + lw * 0.145, z1 - z0 + lw * 0.170, lh * 0.02, "#c43d04", 0, 0.42); const ax = G.lathe([[0, -lw * 0.56], [lw * 0.055, -lw * 0.56], [lw * 0.055, lw * 0.56], [0, lw * 0.56]], 18); add(g, G.at(ax, 0, 0, (z1 - z0) * 0.55, 0, Math.PI / 2), "#c9ccd2", 1, 0.25); f(0, lh * 0.20, lw * 1.16, 0, (z1 - z0) * 0.7, lw * 0.04, dk, 0.05, 0.5); });
    // handle between them
    const hw = W * (tall ? 0.24 : 0.20), hy = -H - m * 0.085, p = G.curve([[-hw / 2, -H + 6, 0], [-hw / 2 + hw * 0.03, hy + m * 0.02, 0], [-hw / 2 + hw * 0.16, hy, 0], [0, hy - m * 0.004, 0], [hw / 2 - hw * 0.16, hy, 0], [hw / 2 - hw * 0.03, hy + m * 0.02, 0], [hw / 2, -H + 6, 0]], 70), hr = m * 0.021; add(handle, G.sweep(p, (t) => G.oval(hr * (t > 0.24 && t < 0.76 ? 1.28 + 0.05 * Math.sin(t * 150) : 1), hr * (t > 0.24 && t < 0.76 ? 1.35 : 1.05), 18, 2.6)), "#111214", 0, 0.6, 0, "rubber"); handle.position.z = -m * 0.05;
    body.userData = { W, H, B };
  }

  const floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { ...U, uView: F.uView, uBox: { value: new T.Vector4(0, 0, 1, 1) }, uOn: { value: 1 } }, vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `precision highp float; varying vec3 vW; uniform sampler2D uNoise; uniform vec4 uBox, uView; uniform float uOn; ${STUDIO} void main() { vec2 v = (vW.xy - uView.xy) / uView.zw; float s = uBox.w; vec2 d = abs(vW.xy - uBox.xy - vec2(.10, -.14) * s) - vec2(uBox.z, uBox.w) * .5; float q = length(max(d, 0.)) + min(max(d.x, d.y), 0.); float sh = (1. - smoothstep(-.10 * s, .22 * s, q)) * .72; vec2 d2 = abs(vW.xy - uBox.xy) - vec2(uBox.z, uBox.w) * .5; float q2 = length(max(d2, 0.)); sh = max(sh, exp(-q2 / (s * .05)) * .88) * uOn; vec3 c = vec3(.98, .150, .0135) * (1.16 - .34 * length(v - vec2(-.45, .6))) * (1. - sh * vec3(.86, .93, .95)); c *= .97 + .06 * texture2D(uNoise, vW.xy / 700.).b; gl_FragColor = vec4(show(c), 1.); }` })); floor.frustumCulled = false;

  return { lid, body, floor, latches, pose(s, L, W, H) {
    const k = `${s.w}|${s.h}`; if (k !== key) { key = k; build(s.w, s.h); } const { W: bw, H: bh, B } = body.userData, x = s.x + s.w / 2, y = -s.y + s.dy + B; body.position.set(x, y, 0); lid.position.set(x, y, 0); hinge.rotation.x = -L.k * 2.05; latches.forEach((g, i) => { g.rotation.x = L.l[i] * 1.25; }); floor.position.set(x, -s.y - s.h / 2 + s.dy, -Math.min(s.w, s.h) * 0.32); floor.scale.set(W * 8, H * 8, 1); floor.material.uniforms.uBox.value.set(x, y - bh / 2, bw, bh); lid.visible = L.k < 0.985; floor.material.uniforms.uOn.value = 1;
  } };
}
