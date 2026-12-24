/* ==========================================================
   НАСКВОЗЬ · shatter
   Hold the drop and it hardens, cracks run through it, then it bursts. Throw it hard at the edge of the window and it breaks there.
   The pieces are the real cells of a broken ball: flat cuts inside, a round skin outside, and each one bends the page on its own.
   They fly apart, hang in the air for a moment, soften into beads and flow back into one drop.
   ========================================================== */
(function () {
  "use strict";
  const { clamp, mix, smooth } = window.GLASS.util, N = 17, CUTS = 10, rnd = Math.random;
  const WAYS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) WAYS.push([x, y, z]); // 26 directions: the farthest points of a piece in them are its corners

  window.GLASS.createShatter = function (E, drop, on) {
    const S = E.S; let L = [], mode = "", time = 0, tension = 0, base = null;

    /* ---------- the cells: random points in a ball of radius 1, closer together where it was hit ---------- */
    function split(hx, hy) {
      const P = []; let gap = 0.42; while (P.length < N) {
        let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1; if (x * x + y * y + z * z > 0.92) continue; if ((hx || hy) && P.length < N * 0.55) { x = mix(x, hx * 0.8, 0.5); y = mix(y, hy * 0.8, 0.5); }
        gap *= 0.996; if (P.every((q) => Math.hypot(q[0] - x, q[1] - y, q[2] - z) > gap)) P.push([x, y, z]);
      }
      const sum = P.map(() => [0, 0, 0, 0, 0]), M = 3600, pts = []; for (let i = 0; i < M; i++) { let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1); let k = 0, best = 9; for (let j = 0; j < N; j++) { const q = P[j], a = x - q[0], b = y - q[1], c = z - q[2], d = a * a + b * b + c * c; if (d < best) { best = d; k = j; } } const s = sum[k]; s[0] += x; s[1] += y; s[2] += z; s[3]++; pts.push([x, y, z, k]); }
      const far = P.map(() => WAYS.map(() => [-9, null])); for (const q of pts) { const c = far[q[3]]; for (let i = 0; i < 26; i++) { const w = WAYS[i], d = q[0] * w[0] + q[1] * w[1] + q[2] * w[2]; if (d > c[i][0]) { c[i][0] = d; c[i][1] = q; } } }
      sum.forEach((s, j) => { if (s[3]) for (let i = 0; i < 3; i++) s[i] /= s[3]; else for (let i = 0; i < 3; i++) s[i] = P[j][i]; }); for (const [x, y, z, k] of pts) { const s = sum[k]; s[4] = Math.max(s[4], Math.hypot(x - s[0], y - s[1], z - s[2])); }
      return P.map((p, i) => {
        const [cx, cy, cz, n, b] = sum[i], cuts = P.map((q, j) => { if (j === i) return null; const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...a) || 1; for (let k = 0; k < 3; k++) a[k] /= l; return [...a, a[0] * ((p[0] + q[0]) / 2 - cx) + a[1] * ((p[1] + q[1]) / 2 - cy) + a[2] * ((p[2] + q[2]) / 2 - cz)]; }).filter(Boolean).sort((a, b) => a[3] - b[3]).slice(0, CUTS);
        const pn = new Float32Array(CUTS * 4).fill(99); cuts.forEach((q, k) => pn.set(q, k * 4)); const tips = [...new Set(far[i].map((k) => k[1]).filter(Boolean))].map((k) => [(k[0] - cx) * 1.13, (k[1] - cy) * 1.13, (k[2] - cz) * 1.13]); return { tips, c: [cx, cy, cz], share: Math.max(n, 1) / M, b: b + 0.07, pn, x: 0, y: 0, z: 0, v: [0, 0, 0], w: [0, 0, 0], Q: [1, 0, 0, 0, 1, 0, 0, 0, 1], A: new Float32Array(9), off: 0, ball: 2.2, melt: 0, wait: 0 };
      }).filter((q) => q.share > 0.004);
    }

    /* the space in which the squeezed and stretched drop is a perfect ball, and the way back */
    function space(m) {
      const s = S.stretch.s, k = 1 + s, q = Math.sqrt(k), e = 1 / k - q, X = S.stretch.x, Y = S.stretch.y, a = q + e * X * X, b = e * X * Y, d = q + e * Y * Y, D = a * d - b * b, f = S.flat;
      return { r: m.r, M: [a, b, 0, b, d, 0, 0, 0, 1 / f], I: [d / D, -b / D, 0, -b / D, a / D, 0, 0, 0, f] };
    }
    const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
    function matrix(q) { const { M, r } = base, Q = q.Q; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q.A[j * 3 + i] = (M[i * 3] * Q[j * 3] + M[i * 3 + 1] * Q[j * 3 + 1] + M[i * 3 + 2] * Q[j * 3 + 2]) / r; }
    function turn(Q, w, h) { // spin, then make the three rows perpendicular again
      const [x, y, z] = [w[0] * h, w[1] * h, w[2] * h], R = Q.slice(); for (let j = 0; j < 3; j++) { const a = R[j], b = R[3 + j], c = R[6 + j]; Q[j] = a - z * b + y * c; Q[3 + j] = b + z * a - x * c; Q[6 + j] = c - y * a + x * b; }
      let l = Math.hypot(Q[0], Q[1], Q[2]); for (let i = 0; i < 3; i++) Q[i] /= l; const d = Q[0] * Q[3] + Q[1] * Q[4] + Q[2] * Q[5]; for (let i = 0; i < 3; i++) Q[3 + i] -= d * Q[i]; l = Math.hypot(Q[3], Q[4], Q[5]); for (let i = 3; i < 6; i++) Q[i] /= l; Q[6] = Q[1] * Q[5] - Q[2] * Q[4]; Q[7] = Q[2] * Q[3] - Q[0] * Q[5]; Q[8] = Q[0] * Q[4] - Q[1] * Q[3];
    }

    /* ---------- cracks: the ball is already in pieces but they still hold together ---------- */
    function crack(v, m) { // v: 0 = whole again, 1 = about to burst
      if (mode === "burst") return; if (v <= 0) { if (mode) { mode = ""; L = []; S.shards = null; } return; }
      if (!mode) { mode = "crack"; L = split(0, 0); L.forEach((q) => { q.t = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]; }); }
      base = space(m); const e = v * v; L.forEach((q) => { const p = mul(base.I, q.c.map((c) => c * base.r)); q.x = m.x + p[0] * (1 + e * 0.045) + (rnd() - 0.5) * e * 1.6; q.y = m.y + p[1] * (1 + e * 0.045) + (rnd() - 0.5) * e * 1.6; q.z = m.z + p[2] * (1 + e * 0.045); q.Q = [1, 0, 0, 0, 1, 0, 0, 0, 1]; turn(q.Q, q.t, e * 0.10); }); show();
    }

    /* ---------- the burst. hx, hy: where it was hit (0, 0 = from inside), v: how hard ---------- */
    function burst(m, hx = 0, hy = 0, v = 1500) {
      if (mode === "burst") return; if (hx || hy || !L.length) L = split(hx, hy); mode = "burst"; time = 0; base = space(m); L.sort((a, b) => a.share - b.share);
      L.forEach((q, i) => {
        const p = mul(base.I, q.c.map((c) => c * base.r)), a = [p[0] - hx * base.r * 0.9, p[1] - hy * base.r * 0.9, p[2] * 1.5 + base.r * 0.25], l = Math.hypot(...a) || 1, k = v * (0.45 + rnd() * 0.75) * mix(1.25, 0.72, clamp(q.share * 9)); q.x = m.x + p[0]; q.y = m.y + p[1]; q.z = m.z + p[2];
        q.v = [a[0] / l * k + m.vx * 0.35 + (rnd() - 0.5) * 240, a[1] / l * k + m.vy * 0.35 + (rnd() - 0.5) * 240, a[2] / l * k * 0.62]; q.w = [(rnd() - 0.5) * 17, (rnd() - 0.5) * 17, (rnd() - 0.5) * 10]; q.wait = 1.30 + i * 0.045 + rnd() * 0.10; q.off = 0; q.ball = 2.2; q.melt = 0;
      });
      drop.pending = L.length; show();
    }

    function step(dt, hurry) {
      if (mode !== "burst") return; const n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n; for (let i = 0; i < n; i++) tick(h, hurry); if (!L.length) { mode = ""; S.shards = null; drop.pending = 0; } else show();
    }
    function tick(h, hurry) {
      time += h; const P = drop.ptr, push = P.mouse && !hurry, still = Math.exp(-h * 3.5), spin = Math.exp(-h * 1.5);
      for (const q of L) {
        const v = q.v; q.x += v[0] * h; q.y += v[1] * h; q.z += v[2] * h; for (let i = 0; i < 3; i++) { v[i] *= still; q.w[i] *= spin; } turn(q.Q, q.w, h);
        const r = base.r * q.b * 0.62, lo = S.lift + r * 0.8 + 6, a = E.onPlane(0, 0, q.z), b = E.onPlane(S.W, S.H, q.z); if (q.z < lo && v[2] < 0) { q.z = lo; v[2] *= -0.45; } if (q.z > S.camZ * 0.46) v[2] -= 5200 * h; let hit = 0;
        if (q.x < a.x + r && v[0] < 0) { hit = -v[0]; v[0] *= -0.6; q.x = a.x + r; } if (q.x > b.x - r && v[0] > 0) { hit = v[0]; v[0] *= -0.6; q.x = b.x - r; } if (q.y < a.y + r && v[1] < 0) { hit = -v[1]; v[1] *= -0.6; q.y = a.y + r; } if (q.y > b.y - r && v[1] > 0) { hit = v[1]; v[1] *= -0.6; q.y = b.y - r; }
        if (hit > 260) { q.w[2] += (rnd() - 0.5) * 14; on("bounce", { v: hit * 0.7, f: Math.cbrt(q.share) * 0.8 }, q.x); }
        if (push && time > 0.5) { const p = E.onPlane(P.x, P.y, q.z), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 170) { const k = (1 - d / 170) * 5200 * h; v[0] += dx / d * k; v[1] += dy / d * k; q.w[0] += dy / d * k * 0.006; q.w[1] -= dx / d * k * 0.006; } } // a hand among the hanging pieces
        q.wait -= h * (hurry ? 4 : 1); if (q.wait > 0) continue;
        q.melt = Math.min(1, q.melt + h / 0.42); const m = q.melt, own = Math.cbrt(q.share); q.off = m * m * 0.9; q.ball = mix(q.b * 1.02, own, smooth(0, 1, m)); // the cuts swell away, a bead is left
      }
      L = L.filter((q) => { if (q.melt < 1) return true; drop.feed({ x: q.x, y: q.y, z: q.z, vx: q.v[0], vy: q.v[1], share: q.share }); drop.pending--; return false; });
    }
    function show() { L.forEach((q) => { matrix(q); q.r = base.r * Math.cbrt(q.share); const { I, r } = base, Q = q.Q, own = q.ball < 2 ? r * q.ball * 1.03 : 0; let x0 = -own, x1 = own, y0 = -own, y1 = own, z1 = own; // the box on the screen that has to be drawn
      if (q.melt < 0.75) for (const t of q.tips) { const a = (I[0] * t[0] + I[1] * t[1]) * r, b = (I[3] * t[0] + I[4] * t[1]) * r, c = I[8] * t[2] * r, k = 1 + q.off * 0.5, x = (Q[0] * a + Q[1] * b + Q[2] * c) * k, y = (Q[3] * a + Q[4] * b + Q[5] * c) * k, z = (Q[6] * a + Q[7] * b + Q[8] * c) * k; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z > z1) z1 = z; }
      q.box = [q.x + x0 - 2, q.y + y0 - 2, q.x + x1 + 2, q.y + y1 + 2, z1]; }); S.shards = L.slice().sort((a, b) => a.z - b.z); }

    return { crack, burst, step, get on() { return mode; }, get list() { return L; }, reset() { mode = ""; L = []; S.shards = null; drop.pending = 0; } };
  };
})();
