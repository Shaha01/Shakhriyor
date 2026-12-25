/* ==========================================================
   TUNNEL · world
   Pure data, no WebGL: the line the tunnel follows (it bends), the shapes of its cross-section and the list of
   stretches. Every project owns one stretch and the gate at its end. Lengths are in metres.
   ========================================================== */
(function () {
  "use strict";
  const TN = (window.TN = window.TN || {}), TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  TN.m = { TAU, clamp, mix, smooth, rng };

  /* ---------- cross-sections: 129 points each, corners are doubled so they stay sharp ---------- */
  const N = 129;
  const line = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy); return { l, f: (t) => [ax + dx * t, ay + dy * t, -dy / l, dx / l] }; };
  const arc = (cx, cy, a, b, from, to) => {
    let l = 0, px = cx + a * Math.cos(from), py = cy + b * Math.sin(from);
    for (let i = 1; i <= 64; i++) { const p = from + (to - from) * i / 64, x = cx + a * Math.cos(p), y = cy + b * Math.sin(p); l += Math.hypot(x - px, y - py); px = x; py = y; }
    return { l, f: (t) => { const p = from + (to - from) * t, c = Math.cos(p), s = Math.sin(p), nx = -c / a, ny = -s / b, n = Math.hypot(nx, ny); return [cx + a * c, cy + b * s, nx / n, ny / n]; } };
  };
  const poly = (n, r) => { const v = (i) => { const p = -Math.PI / 2 - Math.PI / n + i * TAU / n; return [r * Math.cos(p), r * Math.sin(p)]; }; return Array.from({ length: n }, (_, i) => line(...v(i), ...v(i + 1))); };
  const rect = (x, y0, y1) => [line(-x, y0, x, y0), line(x, y0, x, y1), line(x, y1, -x, y1), line(-x, y1, -x, y0)];
  const SHAPES = {
    hex: poly(6, 5.3),
    arch: [line(-5.2, -2.7, 5.2, -2.7), line(5.2, -2.7, 5.2, 0.4), arc(0, 0.4, 5.2, 4, 0, Math.PI), line(-5.2, 0.4, -5.2, -2.7)],
    cloud: [arc(0, 0, 7, 7, -2.36, -2.36 + TAU)],
    oct: poly(8, 5.6),
    tall: rect(4.1, -3, 12),
    flat: rect(7.6, -3.1, 3.7),
    wood: [line(-5.43, -3, 5.43, -3), arc(0, 1.2, 7.2, 6.4, -0.716, Math.PI + 0.716)],
    hall: [line(-6.6, -3.6, 6.6, -3.6), arc(0, 1.6, 8.4, 8.4, -0.667, Math.PI + 0.667)],
    round: [arc(0, 0, 5.6, 5.6, -2.36, -2.36 + TAU)],
    wire: [arc(-2.75, 1.7, 0.1, 0.17, 0, TAU), arc(2.75, 1.7, 0.1, 0.17, Math.PI, Math.PI + TAU)], // lanterns of the mountain path at speed: two lines of light
  };
  TN.shapeNames = Object.keys(SHAPES);
  TN.shapeData = function () { // two rows per shape: x y nx ny | metres along the edge, face, place on the face -1..1, whole length
    const out = new Float32Array(N * 4 * 2 * TN.shapeNames.length);
    TN.shapeNames.forEach((k, si) => {
      const segs = SHAPES[k], per = segs.reduce((a, s) => a + s.l, 0), cnt = segs.map((s) => Math.max(2, Math.round(s.l / per * N)));
      let extra = N - cnt.reduce((a, b) => a + b, 0); while (extra) { const j = cnt.indexOf(Math.max(...cnt)); cnt[j] += Math.sign(extra); extra -= Math.sign(extra); }
      let i = 0, u0 = 0;
      segs.forEach((s, f) => { for (let j = 0; j < cnt[f]; j++, i++) { const t = j / (cnt[f] - 1), p = s.f(t), a = (si * 2 * N + i) * 4, b = ((si * 2 + 1) * N + i) * 4; out.set(p, a); out.set([u0 + s.l * t, f, t * 2 - 1, per], b); } u0 += s.l; });
    });
    return out;
  };
  TN.SHAPE_N = N;

  /* ---------- the stretches ----------
     yaw / pitch: [strength, waves, phase]; tw: how fast the section itself turns, rad per metre
     fog: r g b density; dust: what flies past; amb: light on the frames of the gates */
  const KIND = {
    start:   { len: 176, shape: "hex",   tw: 0.019, yaw: [0.021, 1.1, 0.0], pitch: [0.009, 1.5, 1.2],  fog: [0.030, 0.010, 0.085, 0.0105], dust: [1.0, 1.0, 1.2, 0], amb: [0.25, 0.1, 0.4] },
    f1:      { len: 236, shape: "arch",  tw: 0,     yaw: [0.027, 1.7, 0.4], pitch: [0.006, 1.0, 0.0],  fog: [0.075, 0.030, 0.020, 0.0100], dust: [2.2, 0.75, 0.2, 1], amb: [0.55, 0.35, 0.22] },
    weather: { len: 250, shape: "cloud", tw: 0,     yaw: [0.015, 1.1, 2.6], pitch: [0.013, 1.0, 0.4],  fog: [0.040, 0.075, 0.150, 0.0125], dust: [0.5, 0.7, 0.95, 2], amb: [0.3, 0.42, 0.6] },
    cinema:  { len: 224, shape: "oct",   tw: 0.004, yaw: [0.016, 1.0, 0.0], pitch: [0.010, 1.4, 2.0],  fog: [0.060, 0.022, 0.006, 0.0105], dust: [1.4, 0.95, 0.5, 3], amb: [0.5, 0.28, 0.12] },
    night:   { len: 246, shape: "tall",  tw: 0,     yaw: [0.021, 1.4, 1.2], pitch: [0.004, 1.0, 0.0],  fog: [0.120, 0.020, 0.110, 0.0110], dust: [0.36, 0.78, 0.92, 2], amb: [0.45, 0.25, 0.45] },
    pong:    { len: 220, shape: "flat",  tw: 0,     yaw: [0.013, 1.0, 3.1], pitch: [0.008, 1.0, 0.6],  fog: [0.030, 0.060, 0.160, 0.0070], dust: [0.4, 0.42, 0.5, 3], amb: [0.7, 0.75, 0.9] },
    kana:    { len: 246, shape: "wood",  tw: 0,     yaw: [0.018, 1.3, 0.8], pitch: [0.012, 1.0, 0.0],  fog: [0.170, 0.060, 0.055, 0.0115], dust: [1.9, 0.75, 0.25, 4], amb: [0.6, 0.32, 0.24] },
    other:   { len: 210, shape: "round", tw: 0,     yaw: [0.017, 1.2, 1.0], pitch: [0.010, 1.0, 1.0],  fog: [0.015, 0.045, 0.080, 0.0105], dust: [0.7, 1.2, 1.3, 0], amb: [0.25, 0.4, 0.5] },
    hall:    { len: 214, shape: "hall",  tw: 0,     yaw: [0.011, 1.0, 0.0], pitch: [0.006, 1.0, 2.0],  fog: [0.020, 0.050, 0.130, 0.0075], dust: [1.3, 1.05, 0.7, 3], amb: [0.45, 0.45, 0.55] },
    exit:    { len: 96,  shape: "round", tw: 0,     yaw: [0, 1, 0],         pitch: [0, 1, 0],          fog: [0.95, 0.52, 0.34, 0.0060], dust: [1.5, 1.1, 0.8, 3], amb: [0.9, 0.7, 0.6] },
  };

  /* list: ["start", "f1", …, "hall", "exit"] → stretches with their place on the line, and the line itself */
  TN.build = function (list) {
    const S0 = -60; let s = -42; const secs = [];
    list.forEach((id, i) => {
      const k = KIND[id] || KIND.other, a = s, b = s + k.len;
      secs.push(Object.assign({ i, id: KIND[id] ? id : "other", s0: a, s1: b, sh: TN.shapeNames.indexOf(k.shape) }, k));
      s = b;
    });
    const end = s, n = Math.ceil(end + 420 - S0) + 2, w = Math.max(1024, n), P = new Float32Array(w * 4 * 3);
    const win = (q) => smooth(0.04, 0.24, q) * (1 - smooth(0.66, 0.84, q));
    let x = 0, y = 0, z = 0, yaw = 0, pit = 0;
    for (let i = 0; i < w; i++) {
      const at = S0 + i, sec = secs.find((e) => at >= e.s0 && at < e.s1);
      let ky = 0, kp = 0;
      if (sec) { const q = (at - sec.s0) / (sec.s1 - sec.s0), g = win(q); ky = sec.yaw[0] * Math.sin(q * TAU * sec.yaw[1] + sec.yaw[2]) * g; kp = sec.pitch[0] * Math.sin(q * TAU * sec.pitch[1] + sec.pitch[2]) * g; }
      yaw += ky; pit += kp - pit * 0.006;
      const c = Math.cos(pit), fx = Math.sin(yaw) * c, fy = Math.sin(pit), fz = -Math.cos(yaw) * c, rx = Math.cos(yaw), rz = Math.sin(yaw);
      P.set([x, y, z, ky], i * 4); P.set([rx, 0, rz, 0], (w + i) * 4);
      P.set([0 * fz - rz * fy, rz * fx - rx * fz, rx * fy - 0 * fx, 0], (2 * w + i) * 4); // up = right × forward
      x += fx; y += fy; z += fz;
    }
    const at = (v, row, out) => { const f = clamp(v - S0, 0, w - 2), i = Math.floor(f), k = f - i, a = (row * w + i) * 4; for (let j = 0; j < 4; j++) out[j] = mix(P[a + j], P[a + 4 + j], k); return out; };
    const frame = (v) => { const p = at(v, 0, []), r = at(v, 1, []), u = at(v, 2, []); return { p, r, u, k: p[3], f: [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]] }; };
    return { secs, S0, w, data: P, frame, end, secAt: (v) => { for (let i = secs.length - 1; i > 0; i--) if (v >= secs[i].s0) return secs[i]; return secs[0]; } };
  };
})();
