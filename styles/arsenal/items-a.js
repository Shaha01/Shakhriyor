/* ==========================================================
   ARSENAL: the steering wheel (F1 Maps), the blade (Cyberpunk 2077), the bat (Ping Pong), the token, the envelope and the small tools of the skills.
   buildItem(THREE, id) -> { group, outline, update(t) }: lies in the XY plane facing +z, longest side 2, centre in zero.
   ========================================================== */
import { kit } from "./geo.js?v=1d454f09";

const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function buildItem(T, id) {
  const G = kit(T), group = new T.Group(), mats = new Map(); group.name = id;
  const M = (color, metalness, roughness, o = {}) => { const k = color + "|" + metalness + "|" + roughness + JSON.stringify(o); let m = mats.get(k); if (!m) { m = new T.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: o.coat || 0 }); if (o.tex) m.userData.tex = o.tex; if (o.glow) { m.emissive = new T.Color(color); m.emissiveIntensity = o.glow; } if (o.alpha) { m.transparent = true; m.opacity = o.alpha; } mats.set(k, m); } return m; };
  const put = (g, m, to = group, flags) => { const x = new T.Mesh(g, m); if (flags) Object.assign(x.userData, flags); to.add(x); return x; };
  const sub = (to = group, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
  const FIN = { finish: true }, paint = M("#b9bcc2", 0.6, 0.35, { coat: 0.6 }), steel = M("#c9ccd2", 1, 0.24), dark = M("#1b1c1f", 0.2, 0.52), black = M("#0c0c0e", 0, 0.42), rubber = M("#141416", 0, 0.78, { tex: "rubber" }), chrome = M("#e4e6ea", 1, 0.10), gun = M("#4a4c52", 1, 0.34), brushed = M("#aeb1b8", 1, 0.32, { tex: "brushed" });
  const out = { group, outline: null, update() {}, show: [-0.35, 0.5, 0.06] };
  ({ f1: wheel, night: blade, pong: bat, token, letter, spanner, tweezers, caliper, snake, brush, tee, plug, chip, box }[id] || box)();
  return out;

  /* ================= F1 Maps: the steering wheel, 280 mm wide ================= */
  function wheel() {
    const half = [[0, -0.60, 0.1], [0.30, -0.60, 0.08], [0.44, -0.50, 0.07], [0.80, -0.47, 0.10], [0.935, -0.34, 0.1], [0.955, 0.26, 0.1], [0.86, 0.47, 0.12], [0.50, 0.555, 0.12], [0.30, 0.615, 0.08], [0, 0.615, 0]];
    const body = G.rounded(G.mirror(half.slice(1, 9)), 0.016), slot = (s) => G.rounded([[0.615, -0.27, 0.05], [0.735, -0.33, 0.05], [0.795, -0.20, 0.05], [0.80, 0.20, 0.05], [0.735, 0.335, 0.05], [0.605, 0.27, 0.05]].map((p) => [p[0] * s, p[1], p[2]]), 0.016), holes = [slot(1), slot(-1)];
    out.outline = body;
    put(G.plate(body, -0.035, 0.055, { holes, bevel: 0.022, back: 0.012, max: 0.055 }), paint, group, FIN);
    // housing with the electronics behind, with a step and ribs
    const back = G.rounded(G.mirror([[0.26, -0.55, 0.06], [0.40, -0.44, 0.06], [0.55, -0.40, 0.06], [0.57, 0.40, 0.08], [0.42, 0.53, 0.08]]), 0.02);
    put(G.plate(back, -0.135, -0.03, { bevel: 0.004, back: 0.03, max: 0.08 }), M("#202125", 0.1, 0.5, { tex: "carbon", coat: 0.5 })); for (let i = -3; i < 4; i++) put(G.at(G.box(0.024, 0.34, 0.03, 0.008), i * 0.062, -0.27, -0.142), dark);
    // quick release: a splined steel hub
    const hub = sub(group, 0, 0.08, -0.13); put(G.at(G.lathe([[0.21, 0], [0.21, 0.03], [0.20, 0.045], [0.16, 0.055], [0.16, 0.09], [0.15, 0.10], [0.085, 0.10], [0.085, 0.16], [0.075, 0.17], [0.045, 0.17], [0.045, 0.10], [0, 0.10]], 64, { wave: (a, k, p) => (p[0] > 0.149 && p[0] < 0.17 ? 1 + 0.035 * Math.sign(Math.sin(a * 16)) : 1) }), 0, 0, 0, PI), steel, hub); put(G.at(G.lathe([[0.215, 0], [0.235, 0.01], [0.235, 0.035], [0.215, 0.045]], 40), 0, 0, -0.05), M("#b3212a", 0.9, 0.3), hub);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + 0.2; put(G.at(G.screw(0.018), Math.cos(a) * 0.182, Math.sin(a) * 0.182, -0.048, PI), gun, hub); }

    // grips: rubber handles with room for the fingers
    for (const s of [-1, 1]) {
      const path = G.curve([[0.835 * s, 0.415, 0.0], [0.885 * s, 0.30, 0.012], [0.90 * s, 0.10, 0.014], [0.895 * s, -0.12, 0.012], [0.875 * s, -0.30, 0.008], [0.82 * s, -0.43, 0.0]], 64);
      put(G.sweep(path, (t) => { const e = Math.pow(Math.sin(clamp(t, 0.0, 1) * PI), 0.32), f = Math.sin((t - 0.12) * PI * 2 * 4) * (t > 0.14 && t < 0.88 ? 1 : 0); return G.oval(0.115 * mix(0.45, 1, e), 0.135 * mix(0.5, 1, e), 28, 2.5).map(([x, y]) => [x + (Math.sign(x) === (s > 0 ? -1 : 1) ? 0.0045 * f * Math.abs(x) / 0.115 : 0), y - 0.012 - (y < 0 ? 0.012 * f * Math.abs(y) / 0.13 : 0)]); }), rubber);
      put(G.tube(path.slice(5, 60).map(([x, y, z]) => [x + 0.052 * s, y, z + 0.112]), 0.0042, 6), M("#c62a33", 0, 0.6)); // the seam
      // paddles behind: two on each side, bent carbon
      const pad = G.rounded([[0.30, 0.02, 0.04], [0.86, 0.10, 0.07], [0.94, 0.26, 0.07], [0.88, 0.40, 0.08], [0.52, 0.34, 0.05], [0.30, 0.22, 0.04]].map((p) => [p[0] * s, p[1], p[2]]), 0.02), low = pad.map(([x, y]) => [x * 0.965, -y - 0.02]);
      put(G.plate(pad, -0.212, -0.192, { bevel: 0.006, max: 0.08 }), M("#1d1e22", 0.15, 0.34, { tex: "carbon", coat: 1 }), group, { noNest: true }); put(G.plate(low, -0.222, -0.202, { bevel: 0.006, max: 0.08 }), M("#9da0a7", 1, 0.3, { tex: "brushed" }), group, { noNest: true });
      for (const y of [0.12, -0.14]) { put(G.at(G.lathe([[0.03, -0.05], [0.03, 0.045], [0.026, 0.05], [0, 0.05]], 18), 0.40 * s, y, -0.165, PI), gun); }
      // thumb wheel: knurled, seen from its edge
      put(G.at(G.plate(G.rect(0.115, 0.135, 0.025), 0.05, 0.078, { bevel: 0.01 }), 0.655 * s, 0.425), black); put(G.at(G.crease(G.lathe([[0.03, -0.032], [0.05, -0.032], [0.054, -0.027], [0.054, 0.027], [0.05, 0.032], [0.03, 0.032]], 60, { wave: (a, k, p) => (p[0] > 0.049 ? 1 + 0.03 * Math.cos(a * 30) : 1) }), 0.9), 0.655 * s, 0.425, 0.054, 0, PI / 2), M("#d8b23a", 0.9, 0.3));
      for (const [x, y] of [[0.80, 0.405], [0.68, -0.405], [0.36, 0.53], [0.36, -0.505]]) put(G.at(G.screw(0.019), x * s, y, 0.0585), gun);
    }

    // the display in a raised frame, lights above it
    put(G.plate(G.rounded(G.mirror([[0.33, 0.135, 0.035], [0.385, 0.18, 0.035], [0.385, 0.515, 0.045], [0.33, 0.56, 0.045]]), 0.014), 0.05, 0.098, { bevel: 0.014, holes: [G.rect(0.68, 0.235, 0.018, 0, 0.30)] }), M("#17181b", 0.15, 0.42));
    put(G.at(G.box(0.69, 0.245, 0.02, 0.004), 0, 0.30, 0.062), black); put(G.at(new T.PlaneGeometry(0.67, 0.2233, 10, 4), 0, 0.30, 0.0755), black, group, { counter: true, dash: true });
    const leds = sub(); out.leds = []; for (let i = 0; i < 15; i++) { const x = (i - 7) * 0.044, c = i < 5 ? "#28e070" : i < 10 ? "#ff3038" : "#4a7bff"; put(G.at(G.lathe([[0.0165, -0.01], [0.0165, 0.006], [0.0125, 0.008]], 16), x, 0.487, 0.098), dark, leds); const l = sub(leds, x, 0.487, 0.100); put(G.lathe([[0.0125, -0.004], [0.0105, 0.003], [0.006, 0.006], [0, 0.007]], 14), M(c, 0, 0.2, { glow: 1 + (i + 0.5) / 15 }), l); out.leds.push(l); }

    // push buttons with guards
    const button = (x, y, c, r = 0.043) => { put(G.at(G.lathe([[r * 1.42, 0], [r * 1.42, 0.022], [r * 1.34, 0.030], [r * 1.18, 0.030], [r * 1.12, 0.024], [r * 1.12, 0.004]], 30), x, y, 0.053), gun); const b = sub(group, x, y, 0.055); put(G.lathe([[r * 1.04, 0], [r * 1.04, 0.030], [r * 0.98, 0.037], [r * 0.86, 0.040], [r * 0.55, 0.0365], [0, 0.0345]], 30), M(c, 0, 0.30, { coat: 0.7 }), b); return b; };
    const L = [["#d8232c", 0.40], ["#e9b600", 0.265], ["#16a34a", 0.13], ["#2458d6", -0.005]]; out.keys = []; L.forEach(([c, y], i) => { const R = ["#f2f2ee", "#d8232c", "#2458d6", "#e9b600"][i]; out.keys.push(button(-0.475, y, c), button(0.475, y, R)); }); out.keys.push(button(-0.30, 0.045, "#f2f2ee", 0.036), button(0.30, 0.045, "#16a34a", 0.036), button(-0.10, 0.045, "#101012", 0.036), button(0.10, 0.045, "#d8232c", 0.036));

    // three rotary switches: skirt with ticks, knurled cap, white pointer
    out.knobs = [[-0.30, -0.225, "#c8242c"], [0.30, -0.225, "#e9b600"], [0, -0.345, "#dfe1e5"]].map(([x, y, c], i) => {
      put(G.at(G.lathe([[0.148, 0], [0.148, 0.012], [0.140, 0.018], [0.104, 0.018]], 48), x, y, 0.053), M("#121215", 0.1, 0.5)); const k = sub(group, x, y, 0.066); for (let j = 0; j < 12; j++) { const a = j / 12 * 2 * PI; put(G.at(G.box(0.020, 0.0055, 0.004, 0.001, 1), x + Math.cos(a) * 0.125, y + Math.sin(a) * 0.125, 0.0715, 0, 0, a), M("#f2f2ee", 0, 0.5)); }
      put(G.crease(G.lathe([[0.096, 0], [0.096, 0.050], [0.088, 0.060], [0.064, 0.060], [0.060, 0.056], [0.0, 0.056]], 96, { wave: (a, q, p) => (p[0] > 0.08 ? 1 + 0.030 * Math.cos(a * 24) : 1) }), 0.88), M("#26272b", 0.3, 0.4), k); put(G.at(G.lathe([[0.062, 0], [0.062, 0.006], [0.056, 0.010], [0, 0.010]], 40), 0, 0, 0.056), M(c, 0.85, 0.28), k); put(G.at(G.box(0.012, 0.062, 0.008, 0.003), 0, 0.045, 0.066), M("#f6f6f2", 0, 0.4), k); k.rotation.z = [0.5, -0.8, 0.2][i]; return k; });
    out.update = (t) => { const p = t % 3.2 / 2.2; out.leds.forEach((l, i) => { l.scale.z = 1; l.userData.on = p < 1 ? (i / 15 < p ? 1 : 0) : p < 1.12 ? 1 : 0; }); out.knobs.forEach((k, i) => { k.rotation.z = [0.5, -0.8, 0.2][i] + (t > 0 ? Math.round(Math.sin(t * 0.5 + i * 2.1) * 2) * PI / 6 : 0); }); };
    out.show = [-0.42, 0.52, 0.10];
  }

  /* ================= Cyberpunk 2077: a short blade in a milled handle, 420 mm ================= */
  function blade() {
    const X0 = -0.20, X1 = 1.0, n = 64, up = (x) => 0.084 - 0.006 * (x - X0), tipK = 0.80; // spine is up, edge is down
    const edge = (x) => (x < tipK ? -0.082 - 0.010 * Math.sin((x - X0) / 1.0 * PI) : mix(-0.082, up(X1) - 0.004, Math.pow((x - tipK) / (X1 - tipK), 0.92)));
    const st = [...Array(n + 1)].map((_, i) => X0 + (tipK - X0) * i / n).concat([...Array(17)].map((_, i) => tipK + (X1 - tipK) * (i + 1) / 17)), th = 0.0235;
    // across the blade: spine, groove, main bevel, edge. Every line is a real edge between two planes
    const lines = (x) => { const s = up(x), e = edge(x), h = s - e, k = clamp((X1 - x) / (X1 - tipK)), w = Math.min(1, h / 0.09), T1 = th * mix(0.5, 1, k); const g = 0.006 * clamp((x - X0 - 0.08) * 14) * clamp((0.70 - x) * 12); return [[s, T1 * 0.86 * w], [s - Math.min(0.008, h * 0.1), T1 * w], [s - Math.min(0.030, h * 0.24), T1 * w], [s - Math.min(0.036, h * 0.26), (T1 - g) * w], [s - Math.min(0.062, h * 0.40), (T1 - g) * w], [s - Math.min(0.068, h * 0.42), T1 * w], [s - Math.min(0.102, h * 0.56), T1 * w], [e + Math.min(0.022, h * 0.16), 0.0062 * w], [e, 0.0004]]; };
    const sideGeo = (s) => { const g = st.map((x) => lines(x).flatMap(([y, z], j, a) => { const b = a[j + 1]; return b && j === 6 ? [0, 0.25, 0.5, 0.75].map((q) => [x, mix(y, b[0], q), s * mix(z, b[1], q)]) : [[x, y, s * z]]; })); return G.sheet(g, { flip: s > 0, uv: (i, j, p) => [p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5] }); };
    const side = [1, -1].map((s) => sideGeo(s)), spine = G.sheet(st.map((x) => { const [y, z] = lines(x)[0]; return [[x, y, -z], [x, y, z]]; }), { uv: (i, j, p) => [p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5] });
    const raw = G.crease(G.merge([...side, spine]), 0.985); put(raw, M("#c3c7ce", 1, 0.18), group, FIN);
    for (let i = 0; i < 12; i++) put(G.at(G.box(0.012, 0.016, 0.062, 0.003, 2), X0 + 0.045 + i * 0.030, up(X0) + 0.004, 0), gun); // fins on the spine
    // a milled cooler hugs the back of the blade: angular cheeks with three windows, yellow line
    const ck = G.rounded([[-0.186, 0.004, 0.006], [0.10, 0.004, 0.012], [0.165, 0.050, 0.012], [0.23, 0.050, 0.010], [0.262, 0.088, 0.010], [-0.186, 0.092, 0.006]], 0.008), win = [0, 1, 2].map((i) => G.rounded([[-0.150 + i * 0.076, 0.028, 0.005], [-0.108 + i * 0.076, 0.028, 0.005], [-0.084 + i * 0.076, 0.066, 0.005], [-0.126 + i * 0.076, 0.066, 0.005]], 0.006));
    for (const s of [1, -1]) { put(G.at(G.plate(s > 0 ? ck : ck.map(([x, y]) => [-x, y]), 0.018, 0.034, { bevel: 0.005, max: 0.04, noBack: true, holes: s > 0 ? win : win.map((w) => w.map(([x, y]) => [-x, y])) }), 0, 0, 0, 0, s > 0 ? 0 : PI), M("#2b2d32", 0.85, 0.36)); put(G.at(G.box(0.17, 0.005, 0.004, 0.001, 1), -0.09, 0.0125, s * 0.0345), M("#e8c400", 0, 0.35, { coat: 0.6 })); }
    // guard: an angular plate, a yellow washer behind it
    const gs = G.rounded([[-0.150, -0.034, 0.016], [-0.128, -0.056, 0.016], [0.098, -0.052, 0.016], [0.138, -0.022, 0.016], [0.138, 0.022, 0.016], [0.098, 0.052, 0.016], [-0.128, 0.056, 0.016], [-0.150, 0.034, 0.016]], 0.01); // [y, z]
    const across = (g, x) => { g.applyMatrix4(new T.Matrix4().set(0, 0, 1, x, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); return g; };
    put(across(G.plate(gs, 0, 0.044, { bevel: 0.008, max: 0.05 }), -0.236), brushed); put(across(G.plate(gs.map(([y, z]) => [y * 0.86, z * 0.86]), 0, 0.018, { bevel: 0.003, max: 0.06 }), -0.254), M("#e8c400", 0, 0.35, { coat: 0.6 }));
    put(across(G.plate(G.rounded([[-0.092, -0.032, 0.008], [0.092, -0.032, 0.008], [0.092, 0.032, 0.008], [-0.092, 0.032, 0.008]], 0.01), 0, 0.05, { bevel: 0.004 }), -0.205), gun);
    // handle: eight-sided core, milled scales in a woven rhythm, pins, a steel pommel with a ring
    const hy = (x) => -0.006 - 0.012 * Math.sin((x + 0.92) / 0.66 * PI), core = [...Array(23)].map((_, i) => { const x = -0.255 - 0.62 * i / 22; return [x, hy(x), 0]; });
    put(G.crease(G.sweep(core, (t) => { const k = 1 + 0.05 * Math.cos(t * PI * 2), a = 0.068 * k, b = 0.043 * k; return [[a, -b * 0.45], [a, b * 0.45], [a * 0.62, b], [-a * 0.62, b], [-a, b * 0.45], [-a, -b * 0.45], [-a * 0.62, -b], [a * 0.62, -b]].map(([x, y]) => [x, y]); }, { up: [0, 0, 1] }), 0.9), M("#1a1b1e", 0.1, 0.62, { tex: "rubber" }));
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const x = -0.305 - i * 0.066; if (s > 0 && i > 1 && i < 5) { if (i > 2) continue; } for (const v of [1, -1]) put(G.at(G.plate(G.rounded([[-0.034, v * 0.004, 0.006], [0.010, v * 0.004, 0.006], [0.034, v * 0.055, 0.008], [-0.010, v * 0.055, 0.008]], 0.01), 0, 0.016, { bevel: 0.006, max: 0.05, noBack: true }), x, hy(x), s * 0.042, s > 0 ? 0 : PI), M("#2c2e33", 0.75, 0.40)); }
    // the counter sits in the handle
    put(G.at(G.box(0.215, 0.098, 0.030, 0.010), -0.5045, hy(-0.50), 0.044), M("#b9bcc3", 1, 0.30, { tex: "brushed" })); put(G.at(G.box(0.186, 0.070, 0.006, 0.003), -0.5045, hy(-0.50), 0.0595), black); put(G.at(new T.PlaneGeometry(0.174, 0.058, 6, 2), -0.5045, hy(-0.50), 0.0638), black, group, { counter: true });
    for (const s of [1, -1]) for (const x of [-0.29, -0.80]) put(G.at(G.screw(0.013), x, hy(x), s * 0.0455, s > 0 ? 0 : PI), steel);
    const pm = G.rounded([[-0.105, -0.050, 0.02], [-0.02, -0.080, 0.02], [0.03, -0.080, 0.015], [0.03, 0.074, 0.015], [-0.03, 0.074, 0.02], [-0.105, 0.026, 0.02]], 0.01); put(G.at(G.plate(pm, -0.052, 0.052, { bevel: 0.014, holes: [G.circle(0.024, 28, -0.052, -0.014)] }), -0.893, hy(-0.875)), brushed); put(G.at(G.box(0.012, 0.130, 0.110, 0.003), -0.884, hy(-0.87)), M("#e8c400", 0, 0.35, { coat: 0.6 }));
    out.outline = [[-1, -0.11], [1, -0.13], [1, 0.11], [-1, 0.11]]; out.show = [-0.62, 0.42, 0.42];
  }

  /* ================= Ping Pong: a bat with a ball ================= */
  function bat() {
    const cy = 0.375, blade2 = [...Array(120)].map((_, i) => { const a = i / 120 * 2 * PI - PI / 2, c = Math.cos(a), s = Math.sin(a); return [0.592 * c * (1 - 0.018 * s), cy + 0.612 * s + (s < 0 ? -0.012 * s * s : 0)]; });
    const neck = (w) => blade2.map(([x, y]) => (y < cy - 0.565 ? [x, y - 0.05 * (1 - Math.min(1, Math.abs(x) / w))] : [x, y]));
    const wood = ["#d9b98a", "#b98a55", "#e3c79b", "#b98a55", "#d9b98a"], L = 0.050; wood.forEach((c, i) => put(G.plate(neck(0.3), -L / 2 + L * i / 5, -L / 2 + L * (i + 1) / 5, { bevel: 0, back: 0, max: 0.12, noFront: i < 4, noBack: i > 0 }), M(c, 0, 0.52, { tex: "wood" })));
    // the sheet of rubber is cut straight above the handle
    const cut = cy - 0.515, sheet = blade2.filter(([, y]) => y > cut), sh = G.rounded(sheet.map((p) => [p[0] * 0.992, cy + (p[1] - cy) * 0.992, 0]), 0.012);
    for (const s of [1, -1]) { put(G.at(G.plate(sh, 0.025, 0.046, { bevel: 0.002, max: 0.09, noBack: true, noFront: true }), 0, 0, 0, 0, s > 0 ? 0 : PI), M(s > 0 ? "#e9d9a8" : "#d9483b", 0, 0.8)); const top = G.plate(sh, 0.046, 0.062, { bevel: 0.0045, max: 0.05, noBack: true }); put(G.at(top, 0, 0, 0, 0, s > 0 ? 0 : PI), s > 0 ? M("#aab0ba", 0.5, 0.3, { coat: 0.8 }) : M("#b3131f", 0, 0.46, { tex: "paper" }), group, s > 0 ? FIN : null); }
    // edge tape
    const arc = blade2.filter(([, y]) => y > cy - 0.50), i0 = arc.reduce((b, p, i) => (p[0] < 0 && arc[(i + 1) % arc.length][0] > 0 && p[1] < cy ? i + 1 : b), 0), line = arc.slice(i0).concat(arc.slice(0, i0)); const tape = (k, h, m, dz = 0) => { const g = line.map(([x, y]) => { const a = Math.atan2(y - cy, x), X = x + Math.cos(a) * k, Y = y + Math.sin(a) * k; return [[X - Math.cos(a) * 0.006, Y - Math.sin(a) * 0.006, h / 2 + dz], [X, Y, h / 2 + dz], [X, Y, -h / 2 + dz], [X - Math.cos(a) * 0.006, Y - Math.sin(a) * 0.006, -h / 2 + dz]]; }); put(G.crease(G.sheet(g, { flip: true }), 0.7), m); }; tape(0.004, 0.118, black); tape(0.0052, 0.010, M("#e8e6df", 0, 0.5), 0.034); tape(0.0052, 0.010, M("#e8e6df", 0, 0.5), -0.034);
    // handle: glued strips of two woods, flared, a lens with the counter
    const hp = [...Array(31)].map((_, i) => [0, mix(-0.175, -0.985, i / 30), 0]), wd = (t) => mix(0.108, 0.132, Math.pow(t, 2.2)) * (1 + 0.05 * Math.pow(1 - t, 6)), dp = (t) => mix(0.082, 0.098, Math.pow(t, 2.2)), strips = [["#3a2418", -1, -0.62], ["#c9a26a", -0.62, -0.46], ["#8a2f24", -0.46, -0.34], ["#d8b783", -0.34, 0.34], ["#8a2f24", 0.34, 0.46], ["#c9a26a", 0.46, 0.62], ["#3a2418", 0.62, 1]];
    for (const s of [1, -1]) for (const [c, a, b] of strips) { const m = 6, prof = (u) => { const q = Math.abs(u), e = Math.pow(Math.max(0, 1 - Math.pow(q, 4.5)), 1 / 2.6); return e; }; const g = hp.map(([, y], i) => { const t = i / 30, k = t < 0.05 ? mix(0.35, 1, Math.sqrt(t / 0.05)) : t > 0.975 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.975) / 0.025, 2) * 0.18)) : 1; return [...Array(m + 1)].map((_, j) => { const u = mix(a, b, j / m); return [u * wd(t), y, s * (0.026 + (dp(t) - 0.026) * prof(u) * k)]; }); }); put(G.sheet(g, { flip: s < 0, uv: (i, j, p) => [p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5] }), M(c, 0, 0.42, { tex: "wood", coat: 0.35 })); }
    for (const s of [1, -1]) { const g = hp.map(([, y], i) => [[s * wd(i / 30), y, 0.026], [s * wd(i / 30), y, -0.026]]); put(G.sheet(g, { flip: s < 0 }), M("#3a2418", 0, 0.42, { tex: "wood", coat: 0.35 })); }
    put(G.at(G.plate([...Array(40)].map((_, i) => { const w = i / 40 * 2 * PI, e = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p); return [0.1325 * e(Math.cos(w), 0.55), 0.096 * e(Math.sin(w), 0.62)]; }), 0, 0.010, { bevel: 0.006, max: 0.06, noBack: true }), 0, -0.984, 0, PI / 2), M("#1c1d20", 0.1, 0.5));
    put(G.at(G.box(0.128, 0.330, 0.026, 0.012), 0, -0.560, 0.092), M("#c4c7cd", 1, 0.26, { tex: "brushed" })); put(G.at(G.box(0.092, 0.262, 0.006, 0.003), 0, -0.560, 0.1055), black); put(G.at(new T.PlaneGeometry(0.246, 0.082, 8, 3), 0, -0.560, 0.1098, 0, 0, PI / 2), black, group, { counter: true });
    const ball = sub(group, 0.47, -0.60, 0); put(G.at(new T.SphereGeometry(0.152, 48, 32), 0, 0, 0, 0.7, 0.3), M("#f4f1e8", 0, 0.42), ball); put(G.at(G.lathe([[0.1522, -0.0016], [0.1528, 0], [0.1522, 0.0016]], 60), 0, 0, 0, 1.0, 0.5), M("#dcd6c6", 0, 0.5), ball);
    out.ball = ball; out.home = ball.position.clone(); out.outline = blade2; out.show = [-0.62, 0.34, -0.5];
    // k = 0: the ball rests in its own nest, 1: it jumps on the bat
    let k = 0; out.act2 = (v) => { k = v; }; out.update = (t) => { if (k <= 0) { ball.position.copy(out.home); return; } const P = 0.86, u = (t % P) / P, h = 4 * u * (1 - u), w = Math.floor(t / P), x0 = Math.sin(w * 2.4) * 0.16, x1 = Math.sin((w + 1) * 2.4) * 0.16; const y0 = cy + Math.cos(w * 1.7) * 0.14, y1 = cy + Math.cos((w + 1) * 1.7) * 0.14; ball.position.set(mix(out.home.x, mix(x0, x1, u), k), mix(out.home.y, mix(y0, y1, u), k), mix(0, 0.062 + 0.152 + h * 0.62, k)); ball.rotation.x = t * 2; };
  }

  /* ================= small things ================= */
  function token() { // a round token with a photograph under glass and an engraved back
    const rim = G.crease(G.lathe([[0.86, -0.075], [0.955, -0.075], [0.985, -0.058], [0.985, 0.058], [0.955, 0.075], [0.90, 0.075], [0.875, 0.050], [0.855, 0.040]], 288, { wave: (a, k, p) => (p[0] > 0.98 ? 1 + 0.006 * Math.cos(a * 72) : 1) }), 0.9); put(rim, M("#d3d6dc", 1, 0.20));
    put(G.at(new T.RingGeometry(0, 0.858, 72, 3), 0, 0, 0.041), black, group, { kind: "photo" }); put(G.at(new T.RingGeometry(0, 0.885, 72, 3), 0, 0, -0.066, 0, PI), black, group, { kind: "back" });
    put(G.at(G.box(0.30, 0.16, 0.10, 0.03), 0, 1.0, 0), steel); put(G.at(G.sweep(G.curve([...Array(24)].map((_, i) => [Math.cos(i / 24 * 2 * PI) * 0.135, Math.sin(i / 24 * 2 * PI) * 0.135, 0]), 48, true), () => G.oval(0.024, 0.024, 10), { closed: true }), 0, 1.16, 0, 0, 0.5), chrome);
    const beads = G.curve([[0.10, 1.24], [0.50, 1.20], [1.02, 0.98], [1.22, 0.45], [1.12, -0.10]], 26); for (const [x, y] of beads) put(G.at(new T.SphereGeometry(0.030, 12, 9), x, y, 0), chrome); out.show = [-0.12, -0.34, 0.03]; out.outline = G.circle(1, 64);
  }
  function letter() { // an envelope: it lands in the place of the answer
    const w = 1, h = 0.66, paper = M("#f2ede2", 0, 0.72, { tex: "paper" }), fold = M("#e4ddcd", 0, 0.74, { tex: "paper" }); put(G.plate(G.rect(2 * w, 2 * h, 0.03), -0.05, 0, { bevel: 0.006, max: 0.12 }), paper);
    const flap = (p, z, m) => put(G.at(G.plate(G.rounded(p, 0.02), 0, 0.012, { bevel: 0.005, max: 0.1, noBack: true }), 0, 0, z), m); flap([[-0.985, -0.63, 0.02], [-0.985, 0.62, 0.02], [-0.10, 0.04, 0.10]], 0, fold); flap([[0.985, -0.63, 0.02], [0.10, 0.04, 0.10], [0.985, 0.62, 0.02]], 0, fold); flap([[-0.96, -0.645, 0.02], [0.96, -0.645, 0.02], [0.10, 0.02, 0.10], [-0.10, 0.02, 0.10]], 0.011, paper); flap([[-0.975, 0.645, 0.02], [0, -0.13, 0.12], [0.975, 0.645, 0.02]], 0.022, paper);
    put(G.at(G.lathe([[0.150, 0], [0.156, 0.014], [0.140, 0.034], [0.112, 0.036], [0.106, 0.026], [0, 0.026]], 40, { wave: (a, k, p) => (p[0] > 0.12 ? 1 + 0.04 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5) : 1) }), 0, -0.05, 0.032), M("#c01f2a", 0, 0.30, { coat: 0.5 })); out.outline = G.rect(2, 1.32); out.show = [-0.3, 0.3, -0.08];
  }
  function spanner() {
    const c = M("#cfd2d8", 1, 0.22), arc = (cx, cy, r, a0, a1, n = 22) => [...Array(n + 1)].map((_, i) => { const a = mix(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
    put(G.plate(G.rounded([[-0.62, -0.085, 0.02], [0.66, -0.072, 0.02], [0.66, 0.072, 0.02], [-0.62, 0.085, 0.02]], 0.02), -0.045, 0.045, { bevel: 0.022, max: 0.09 }), c); put(G.plate(G.rect(0.86, 0.066, 0.03), 0.040, 0.0465, { bevel: 0.004, max: 0.09, noBack: true }), M("#23252a", 0.2, 0.5));
    put(G.plate(arc(0.80, 0, 0.20, 0, 2 * PI - 2 * PI / 44, 43), -0.075, 0.075, { bevel: 0.024, holes: [[...Array(72)].map((_, i) => { const a = i / 72 * 2 * PI, k = Math.abs(((a / (2 * PI) * 12) % 1) - 0.5) * 2; return [0.80 + Math.cos(a) * (0.112 + 0.016 * k), Math.sin(a) * (0.112 + 0.016 * k)]; })] }), c);
    const jaw = [...arc(-0.76, 0, 0.255, -2.62 + 0.26, 2.02 + 0.26, 40), [-1.0, 0.115], [-0.80, 0.085], [-0.755, 0.02], [-0.775, -0.06], [-0.955, -0.135]]; put(G.at(G.plate(jaw, -0.06, 0.06, { bevel: 0.022, max: 0.08 }), 0, 0, 0), c); out.show = [-0.5, 0.3, 0.2];
  }
  function tweezers() {
    for (const s of [1, -1]) { const p = G.curve([[0.02 * s, -0.98, 0], [0.05 * s, -0.80, 0], [0.24 * s, -0.10, 0], [0.33 * s, 0.38, 0], [0.24 * s, 0.70, 0], [0.13 * s, 0.98, 0]], 60); put(G.crease(G.sweep(p, (t) => { const w = t < 0.75 ? mix(0.062, 0.082, Math.sin(clamp(t * 1.4) * PI)) : mix(0.066, 0.014, (t - 0.75) / 0.25), h = 0.021; return [[h, -w], [h, w], [-h, w], [-h, -w]]; }), 0.8), M("#3fae7c", 1, 0.26)); for (let i = 0; i < 6; i++) { const q = p[24 + i * 3]; put(G.at(G.box(0.012, 0.018, 0.15, 0.004, 2), q[0] + 0.022 * s, q[1], 0, 0, 0, -0.2 * s), M("#2c7d59", 1, 0.3)); } }
    put(G.at(G.box(0.13, 0.20, 0.13, 0.03), 0, -0.90, 0), M("#23404a", 0.8, 0.3)); out.show = [-0.4, 0.5, 0.2];
  }
  function caliper() {
    const c = M("#d3d6dc", 1, 0.25, { tex: "brushed" }); put(G.plate(G.rect(1.96, 0.145, 0.012, 0.02, 0), -0.022, 0.022, { bevel: 0.004, max: 0.12 }), c); for (let i = 0; i < 58; i++) put(G.at(new T.PlaneGeometry(0.005, i % 10 ? (i % 5 ? 0.030 : 0.044) : 0.062), -0.46 + i * 0.024, 0.068 - (i % 10 ? (i % 5 ? 0.015 : 0.022) : 0.031), 0.0226), M("#17181b", 0, 0.5));
    const jaw = (x, s, m, z = 0.02) => { put(G.plate(G.rounded([[x, -0.06, 0.01], [x, -0.52, 0.004], [x + 0.028 * s, -0.52, 0.004], [x + 0.13 * s, -0.24, 0.05], [x + 0.17 * s, -0.06, 0.01]].map((p) => p), 0.02), -z, z, { bevel: 0.006, max: 0.1 }), m); put(G.plate(G.rounded([[x + 0.02 * s, 0.06, 0.01], [x + 0.09 * s, 0.06, 0.01], [x + 0.035 * s, 0.27, 0.004], [x + 0.02 * s, 0.27, 0.004]], 0.02), -z, z, { bevel: 0.005 }), m); }; jaw(-0.62, -1, c, 0.024); jaw(-0.52, 1, c, 0.026);
    put(G.at(G.plate(G.rounded([[-0.30, -0.135, 0.03], [0.30, -0.135, 0.03], [0.30, 0.125, 0.03], [-0.30, 0.125, 0.03]], 0.02), -0.034, 0.066, { bevel: 0.014 }), -0.21, 0), M("#26282d", 0.1, 0.45)); put(G.at(G.box(0.38, 0.135, 0.008, 0.004), -0.22, 0.022, 0.068), M("#9aa889", 0, 0.3, { coat: 1 })); for (const x of [-0.36, -0.22, -0.08]) put(G.at(G.box(0.072, 0.028, 0.014, 0.006), x, -0.092, 0.068), M("#c9ccd2", 0.2, 0.4)); put(G.at(G.crease(G.lathe([[0.045, -0.012], [0.05, -0.008], [0.05, 0.02], [0.045, 0.026], [0, 0.026]], 48, { wave: (a, k, p) => 1 + 0.03 * Math.cos(a * 18) }), 0.88), 0.03, -0.155, 0.02), steel); out.show = [-0.55, 0.25, 0.1];
  }
  function snake() { // a flexible magnetic pick-up in the shape of a snake
    const p = G.curve([[-0.60, -0.02], [-0.42, 0.24], [-0.12, 0.22], [0.02, -0.02], [0.20, -0.26], [0.50, -0.22], [0.62, 0.02], [0.80, 0.20]], 420); put(G.crease(G.sweep(p, (t) => { const r = 0.050 * (0.86 + 0.14 * Math.sqrt(Math.abs(Math.sin(t * PI * 74)))); return G.oval(r, r, 14); }), 0.6), M("#d7dae0", 1, 0.22));
    const d = Math.atan2(p.at(-1)[1] - p.at(-8)[1], p.at(-1)[0] - p.at(-8)[0]), e = Math.atan2(p[0][1] - p[7][1], p[0][0] - p[7][0]), rod = (prof, x, y, a, m) => { const g = G.lathe(prof, 32); g.applyMatrix4(new T.Matrix4().makeRotationY(PI / 2)); put(G.at(g, x, y, 0, 0, 0, a), m); };
    rod([[0.052, -0.04], [0.064, -0.03], [0.064, 0.14], [0.052, 0.155], [0.048, 0.155], [0.044, 0.148], [0, 0.148]], ...p.at(-1).slice(0, 2), d, M("#e0b63c", 0.9, 0.28)); rod([[0.050, -0.03], [0.075, 0.0], [0.082, 0.05], [0.072, 0.12], [0.082, 0.20], [0.080, 0.33], [0.055, 0.37], [0, 0.375]], ...p[0].slice(0, 2), e, M("#2c5f9e", 0, 0.42, { tex: "rubber" })); out.show = [-0.5, 0.4, 0];
  }
  function brush() {
    const n = 44, wx = (t) => mix(0.055, 0.075, t) + 0.045 * Math.exp(-Math.pow((t - 0.22) / 0.2, 2)) + 0.14 * Math.pow(clamp((t - 0.62) / 0.38), 1.7), path = [...Array(n + 1)].map((_, i) => [0, mix(0.98, -0.12, i / n), 0]); put(G.sweep(path, (t) => { const e = t < 0.06 ? Math.sqrt(t / 0.06) * 0.9 + 0.1 : 1; return G.oval(wx(t) * e, (0.045 + 0.02 * Math.sin(t * PI)) * e, 26, 2.4); }), M("#8d2f2a", 0, 0.32, { tex: "wood", coat: 0.7 })); put(G.at(G.lathe([[0.024, -0.075], [0.03, -0.07], [0.03, 0.07], [0.024, 0.075]], 20), 0, 0.86, 0), brushed);
    put(G.at(G.box(0.50, 0.30, 0.150, 0.035), 0, -0.24, 0), brushed); for (const y of [-0.16, -0.32]) put(G.at(G.box(0.512, 0.018, 0.162, 0.008), 0, y, 0), brushed); for (const x of [-0.16, 0.16]) put(G.at(G.screw(0.014), x, -0.24, 0.078), gun);
    const g = [...Array(15)].map((_, i) => { const t = i / 14; return [...Array(61)].map((_, j) => { const a = j / 60 * 2 * PI, rib = 1 + 0.05 * Math.sin(a * 23) * t + 0.03 * Math.sin(a * 41 + 2) * t, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.5) * (0.232 + 0.02 * t) * rib, -0.38 - 0.60 * t * (1 - 0.05 * Math.pow(Math.abs(c), 4)), Math.sign(s) * Math.pow(Math.abs(s), 0.6) * mix(0.062, 0.018, t * t) * rib]; }); }); put(G.sheet(g, { flip: true }), M("#d9bd8b", 0, 0.7, { tex: "fabric" })); put(G.at(G.box(0.46, 0.05, 0.034, 0.012), 0, -0.955, 0), M("#cf4b8f", 0, 0.4)); out.show = [-0.45, 0.45, 0.2];
  }
  function tee() { // a three-way socket key: one trunk, three branches
    for (let i = 0; i < 3; i++) { const a = PI / 2 + i * 2 * PI / 3, r = [0.105, 0.125, 0.15][i], g = G.merge([G.lathe([[0.052, 0], [0.052, 0.60]], 28), G.lathe([[0.052, 0.58], [r * 0.80, 0.62], [r, 0.66], [r, 0.93], [r - 0.012, 0.945], [r * 0.80, 0.945]], 36), G.lathe([[r * 0.80, 0.945], [r * 0.78, 0.80], [0, 0.80]], 6, { crease: 2 })]); g.applyMatrix4(new T.Matrix4().makeRotationY(PI / 2)); put(G.at(g, 0, 0, 0, 0, 0, a), M("#d2d5db", 1, 0.18)); }
    put(G.at(G.lathe([[0, -0.085], [0.13, -0.085], [0.165, -0.06], [0.165, 0.06], [0.13, 0.085], [0, 0.085]], 48), 0, 0, 0), M("#23252a", 0, 0.45, { tex: "rubber" })); put(G.at(G.lathe([[0.09, 0], [0.09, 0.006], [0, 0.006]], 40), 0, 0, 0.083), M("#d6442c", 0, 0.4)); out.show = [-0.55, 0.4, 0.2];
  }
  function plug() {
    const p = G.curve([[-0.02, -0.02], [-0.22, -0.05], [-0.46, -0.20], [-0.60, -0.02], [-0.46, 0.20], [-0.66, 0.36], [-0.92, 0.26]], 200); put(G.sweep(p, (t) => { const k = t < 0.16 ? 1.55 - t / 0.16 * 0.55 + 0.12 * Math.sin(t * 900) * (1 - t / 0.16) : 1; return G.oval(0.040 * k, 0.040 * k, 12); }), M("#1c1d20", 0, 0.55, { tex: "fabric" })); put(G.at(G.box(0.50, 0.30, 0.150, 0.05), 0.24, -0.02, 0), M("#2a2c31", 0.1, 0.42)); put(G.at(G.box(0.30, 0.17, 0.006, 0.002), 0.24, -0.02, 0.0755), M("#3c3f46", 0.6, 0.35)); put(G.at(G.box(0.30, 0.205, 0.088, 0.036), 0.62, -0.02, 0), chrome); put(G.at(G.box(0.02, 0.165, 0.050, 0.02), 0.765, -0.02, 0), black); put(G.at(G.box(0.022, 0.12, 0.014, 0.004), 0.768, -0.02, 0), M("#d9b24a", 1, 0.25)); out.show = [-0.4, -0.4, 0.1];
  }
  function chip() { put(G.plate(G.rect(1.2, 1.2, 0.05), -0.09, 0.05, { bevel: 0.02 }), M("#1d1e22", 0, 0.5)); put(G.plate(G.rect(0.7, 0.7, 0.03), 0.05, 0.09, { bevel: 0.012 }), brushed); for (let s = 0; s < 4; s++) for (let i = -3; i < 4; i++) { const g = G.box(0.20, 0.072, 0.04, 0.012, 2); G.at(g, 0.68, i * 0.155, -0.02); put(G.at(g, 0, 0, 0, 0, 0, s * PI / 2), M("#d9b24a", 1, 0.25)); } }
  function box() { put(G.plate(G.rect(1.9, 1.3, 0.12), -0.25, 0.25, { bevel: 0.05, max: 0.08 }), paint, group, FIN); put(G.plate(G.rect(1.94, 0.06, 0.02), -0.255, 0.255, { bevel: 0.01 }), black); for (const x of [-0.55, 0.55]) put(G.at(G.box(0.20, 0.26, 0.05, 0.02), x, 0, 0.26), steel); put(G.at(G.box(0.60, 0.22, 0.03, 0.01), 0, -0.36, 0.255), black); put(G.at(new T.PlaneGeometry(0.54, 0.18, 4, 2), 0, -0.36, 0.2715), black, group, { counter: true }); out.show = [-0.45, 0.5, 0.1]; }
}
