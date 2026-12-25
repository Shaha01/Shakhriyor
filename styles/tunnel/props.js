/* ==========================================================
   TUNNEL · props
   Everything in the tunnel that is not its wall: the frames of the gates, the red gates of the mountain path, signs,
   lanterns, bulbs. Each piece is a scaled box, cylinder, ring or flat picture, listed once and drawn as instances.
   k: 0 box, 1 cylinder along y, 2 ring, 3 flat picture. x y z: place in the section (z forward), a b c: half sizes.
   keep: it is only there below this speed (m/s); per: the piece repeats with this period: at speed it is stretched and thinned into its own motion blur, so rows of
   gates melt into a glow instead of flashing.
   ========================================================== */
(function () {
  "use strict";
  const TN = window.TN, { TAU, rng } = TN.m;
  TN.SCREEN = { w: 3.2, h: 2, y: 0.25 }; // half sizes of the picture in a gate

  TN.props = function (world, gels) {
    const out = [], R = rng(19), put = (s, k, x, y, z, a, b, c, col, o) => out.push(Object.assign({ s, k, x, y, z, a, b, c, col, em: 0, al: 1, tex: -1, rot: 0, tilt: 0, per: 0, spin: 0 }, o));
    const S = TN.SCREEN, steel = [0.16, 0.17, 0.19], dark = [0.03, 0.03, 0.04];
    const bezel = (s, col, t = 0.07, em = 3) => { const w = S.w + t, h = S.h + t; put(s, 0, 0, S.y + h, 0, w + t, t, 0.1, col, { em }); put(s, 0, 0, S.y - h, 0, w + t, t, 0.1, col, { em }); put(s, 0, -w, S.y, 0, t, h, 0.1, col, { em }); put(s, 0, w, S.y, 0, t, h, 0.1, col, { em }); };
    const ringOf = (s, r, t, col, o) => put(s, 2, 0, 0, 0, r, r, t, col, o);

    const GATE = {
      start(s) { for (let i = 0; i < 3; i++) ringOf(s + i * 1.6, 4.9 - i * 0.12, 0.16, i === 1 ? [0.1, 0.25, 1] : [1, 0.07, 0.28], { em: 6 }); },
      f1(s) {
        const g = -2.7; [-1, 1].forEach((d) => { put(s, 0, d * 4.05, 0.3, 0, 0.12, 3, 0.12, steel); put(s, 0, d * 4.55, 0.3, 0, 0.12, 3, 0.12, steel); for (let i = 0; i < 9; i++) put(s, 0, d * 4.3, g + 0.4 + i * 0.68, 0, 0.32, 0.04, 0.05, steel, { rot: (i % 2 ? 1 : -1) * 0.9 }); });
        put(s, 0, 0, 3.3, 0, 4.7, 0.1, 0.14, steel); put(s, 0, 0, 2.55, 0, 4.7, 0.1, 0.14, steel);
        for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.25; put(s, 0, x, 2.92, -0.16, 0.42, 0.42, 0.14, dark); [-0.19, 0.19].forEach((y) => put(s, 3, x, 2.92 + y, -0.32, 0.17, 0.17, 0, [1, 0.03, 0.02], { tex: -3, em: 9, lamp: i })); }
        bezel(s, [0.9, 0.05, 0.05], 0.04, 1.6);
        [[150, 62], [100, 63], [50, 64]].forEach(([d, tex], i) => { const at = s - (d === 150 ? 84 : d === 100 ? 60 : 36); [-1, 1].forEach((x) => { put(at, 0, x * 4.72, -0.55, 0, 0.46, 0.5, 0.03, [0.012, 0.012, 0.014]); put(at, 3, x * 4.72, -0.55, -0.05, 0.42, 0.46, 0, [1, 0.72, 0.36], { tex, em: 2.6 }); }); });
      },
      weather(s) { [[1, 0.1, 0.12], [1, 0.45, 0.08], [1, 0.85, 0.15], [0.12, 0.85, 0.25], [0.05, 0.42, 1], [0.42, 0.10, 1]].forEach((c, i) => ringOf(s, 5.6 - i * 0.2, 0.09, c, { em: 0.85 })); bezel(s, [0.75, 0.88, 1], 0.05, 0.9); },
      cinema(s) {
        put(s, 0, 0, S.y, 0.16, S.w + 0.55, S.h + 0.55, 0.08, [0.10, 0.012, 0.016]);
        const w = S.w + 0.3, h = S.h + 0.3, nx = 17, ny = 11; for (let i = 0; i < nx; i++) [-1, 1].forEach((d) => put(s, 3, (i / (nx - 1) * 2 - 1) * w, S.y + d * h, -0.06, 0.12, 0.12, 0, [1, 0.62, 0.25], { tex: -3, em: 4.2, bulb: i + (d > 0 ? 0 : nx) })); for (let i = 1; i < ny - 1; i++) [-1, 1].forEach((d) => put(s, 3, d * w, S.y + (i / (ny - 1) * 2 - 1) * h, -0.06, 0.12, 0.12, 0, [1, 0.62, 0.25], { tex: -3, em: 4.2, bulb: i + 40 }));
        [-1, 1].forEach((d) => { const x = d * 2.0, y = 3.75; put(s, 2, x, y, 0, 0.98, 0.98, 0.09, [0.55, 0.42, 0.24], { spin: d }); put(s, 2, x, y, 0, 0.26, 0.26, 0.08, [0.55, 0.42, 0.24], { spin: d }); for (let i = 0; i < 5; i++) put(s, 0, x, y, 0, 0.07, 0.96, 0.05, [0.55, 0.42, 0.24], { spin: d, rot: i * TAU / 5 }); });
      },
      night(s) {
        const n = 26, w = S.w + 0.24, h = S.h + 0.24; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 - 1; [-1, 1].forEach((d) => put(s, 0, x * (w + 0.1), S.y + d * h, 0, (w + 0.1) / n, 0.15, 0.1, i % 2 ? [1, 0.75, 0.02] : [0.015, 0.012, 0.01], { em: i % 2 ? 1.0 : 0, rot: 0 })); }
        [-1, 1].forEach((d) => { put(s, 0, d * w, S.y, 0, 0.05, h, 0.1, [1, 0.03, 0.4], { em: 5 }); put(s, 0, d * (w + 0.4), S.y + 1.2, 0, 0.05, h + 2.4, 0.08, [0.03, 0.75, 1], { em: 4 }); });
      },
      pong(s) { [-1, 1].forEach((d) => put(s, 1, d * 6.9, -2.1, 0, 0.07, 1.0, 0.07, steel)); put(s, 3, 0, -2.3, 0, 6.9, 0.72, 0, [0.9, 0.92, 0.95], { tex: -5, al: 0.6, keep: 7 }); put(s, 0, 0, -1.55, 0, 6.9, 0.05, 0.03, [0.95, 0.95, 0.95], { em: 0.8 }); bezel(s, [1, 1, 1], 0.07, 1.3); },
      kana(s) { torii(s, 1.36, 0, 0.12); put(s, 0, 0, S.y - S.h - 0.1, 0, S.w + 0.12, 0.1, 0.1, [0.02, 0.016, 0.02]); [-1, 1].forEach((d) => put(s, 0, d * (S.w + 0.07), S.y, 0, 0.07, S.h + 0.1, 0.1, [0.02, 0.016, 0.02])); },
      other(s) { bezel(s, [0.05, 0.8, 1], 0.07, 3); ringOf(s, 5.1, 0.1, [0.05, 0.8, 1], { em: 3 }); },
    };
    function torii(s, k, per, dy) {
      const red = [0.86, 0.150, 0.040], blk = [0.022, 0.018, 0.022], x = 2.95 * k, g = -3, top = g + 6.1 * k; const o = { per };
      [-1, 1].forEach((d) => { put(s, 1, d * x, (g + top) / 2, 0, 0.25 * k, (top - g) / 2, 0.25 * k, red, o); put(s, 1, d * x, g + 0.35 * k, 0, 0.31 * k, 0.36 * k, 0.31 * k, blk, o); });
      put(s, 0, 0, top - 0.95 * k, 0, x + 0.55 * k, 0.17 * k, 0.13 * k, red, o); put(s, 0, 0, top + 0.02, 0, x + 0.95 * k, 0.17 * k, 0.24 * k, red, o); put(s, 0, 0, top + 0.27 * k, 0, x + 1.18 * k, 0.1 * k, 0.32 * k, blk, o); put(s, 0, 0, top - 0.45 * k, -0.02, 0.2 * k, 0.33 * k, 0.09 * k, blk, o);
    }

    world.secs.forEach((e, i) => {
      if (GATE[e.id]) GATE[e.id](e.s1);
      else if (e.id !== "hall" && e.id !== "exit") GATE.other(e.s1);
      const each = (from, to, step, fn) => { for (let s = e.s0 + from, j = 0; s < e.s1 - to; s += step, j++) fn(s, j); };
      if (e.id === "start") { // the lane to follow: two rails and a dashed line
        each(4, 0, 1.2, (s) => [-1, 1].forEach((d) => put(s, 0, d * 2.5, -3.35, 0.6, 0.035, 0.03, 0.62, [0.05, 0.7, 1], { em: 3 }))); each(4, 0, 6, (s) => put(s, 0, 0, -3.35, 1.5, 0.05, 0.03, 1.5, [1, 0.62, 0.02], { em: 5, per: 6 }));
      }
      if (e.id === "kana") {
        each(12, 14, 4.6, (s) => torii(s, 1, 4.6));
        each(14.3, 20, 4.6, (s, j) => { if (j < 46) { const d = j % 2 ? 1 : -1; put(s, 0, d * 2.05, 1.32, 0, 0.3, 0.42, 0.3, [1, 0.36, 0.10], { em: 0.85, sway: j, al: 1 }); put(s, 3, d * 2.05, 1.32, -0.32, 0.29, 0.36, 0, [0.10, 0.015, 0.01], { tex: 16 + j, sway: j }); put(s, 0, d * 2.05, 1.79, 0, 0.2, 0.05, 0.2, dark, { sway: j }); } });
      }
      if (e.id === "night") {
        const cols = [[1, 0.74, 0.02], [0.03, 0.72, 1], [1, 0.03, 0.36], [1, 0.2, 0.04]];
        each(16, 20, 5.4, (s, j) => { const d = j % 2 ? 1 : -1, tall = R() < 0.5, c = cols[Math.floor(R() * 4)], y = 0.6 + R() * 5.5, a = tall ? 0.55 : 0.85, b = tall ? 1.35 : 0.7, x = d * (4.05 - a), keep = j % 4 === 0 ? 26 : j % 4 === 2 ? 11 : 6; put(s, 0, x, y, 0.1, a + 0.05, b + 0.05, 0.08, [0.012, 0.01, 0.016], { keep }); const t = Math.floor(R() * 16); if (tall) [0.62, -0.62].forEach((q, n) => put(s, 3, x, y + q, 0, a * 0.9, a * 0.9, 0, c, { tex: (t + n * 5) % 16, em: 5, keep })); else put(s, 3, x, y, 0, a * 0.8, b * 0.9, 0, c, { tex: t, em: 5, keep }); [-1, 1].forEach((q) => put(s, 0, x, y + q * (b + 0.05), 0.02, a + 0.06, 0.025, 0.05, c, { em: 4, keep })); });
        each(30, 30, 23, (s) => put(s, 0, 0, 5.2 + R() * 3, 0, 4.1, 0.05 + R() * 0.1, 0.06, [0.02, 0.016, 0.03], { keep: 26 }));
      }
      if (e.id === "pong") each(30, 26, 42, (s) => { put(s, 3, 0, -2.45, 0, 7.4, 0.6, 0, [0.9, 0.92, 0.95], { tex: -5, al: 0.55, keep: 9 }); put(s, 0, 0, -1.83, 0, 7.5, 0.05, 0.03, [0.95, 0.95, 0.95], { em: 0.7, keep: 9 }); });
      if (e.id === "weather") [96, 150].forEach((q) => ringOf(e.s0 + q, 6.2, 0.05, [0.5, 0.7, 1], { em: 0.8, keep: 30 }));
    });
    return out.sort((a, b) => a.s - b.s);
  };
})();
