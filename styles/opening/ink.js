/* ==========================================================
   ОПЕНИНГ · ink
   The pen. Everything on this page is drawn by code on canvas: lines that swell and thin out like ink,
   smooth shapes given by a few points, locks of hair that bend in the wind.
   ========================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  /* the same "random" every time, so a drawing does not boil unless it is asked to */
  const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

  /* smooth shape through points. [x, y] is soft, [x, y, 1] is a sharp corner, [x, y, .5] is in between */
  function shape(pts, open) {
    const p = new Path2D(), n = pts.length, at = (i) => pts[open ? clamp(i, 0, n - 1) : (i + n) % n];
    const tan = (i) => { const a = at(i - 1), b = at(i + 1), k = (1 - (at(i)[2] || 0)) / 6; return [(b[0] - a[0]) * k, (b[1] - a[1]) * k]; };
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) { const a = at(i), b = at(i + 1), t = tan(i), u = tan(i + 1); p.bezierCurveTo(a[0] + t[0], a[1] + t[1], b[0] - u[0], b[1] - u[1], b[0], b[1]); }
    if (!open) p.closePath();
    return p;
  }

  /* points along a smooth line */
  function along(pts, n) {
    const out = [], m = pts.length - 1;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * m, k = Math.min(m - 1, Math.floor(t)), f = t - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(m, k + 2)], f2 = f * f, f3 = f2 * f;
      const q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f3);
      out.push([q(0), q(1)]);
    }
    return out;
  }

  /* one stroke of the pen. w: full width, a / b: how thick the ends are (0 = a hair, 1 = blunt), at: where it is thickest */
  function pen(g, pts, w, color, a = 0, b = 0, at = 0.5) {
    const s = along(pts, Math.max(10, pts.length * 8)), n = s.length - 1, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const p = s[i], q = s[Math.min(n, i + 1)], o = s[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, t = i / n;
      const k = (t < at ? mix(a, 1, Math.sin((t / at) * Math.PI / 2)) : mix(b, 1, Math.sin(((1 - t) / (1 - at)) * Math.PI / 2))) * w / 2;
      L.push([p[0] - (dy / l) * k, p[1] + (dx / l) * k]); R.push([p[0] + (dy / l) * k, p[1] - (dx / l) * k]);
    }
    g.beginPath(); g.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i <= n; i++) g.lineTo(L[i][0], L[i][1]);
    for (let i = n; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath(); g.fillStyle = color; g.fill();
  }

  /* a lock: wide at the root, sharp at the tip. pts: the middle line, w: width at the root, belly: extra width on the way */
  function lockPath(pts, w, belly = 0.35) {
    const s = along(pts, 24), n = s.length - 1, p = new Path2D(), L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const q = s[Math.min(n, i + 1)], o = s[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, t = i / n, k = w / 2 * (1 - t) * (1 + belly * Math.sin(t * Math.PI) * 2);
      L.push([s[i][0] - (dy / l) * k, s[i][1] + (dx / l) * k]); R.push([s[i][0] + (dy / l) * k, s[i][1] - (dx / l) * k]);
    }
    p.moveTo(L[0][0], L[0][1]); for (let i = 1; i <= n; i++) p.lineTo(L[i][0], L[i][1]); for (let i = n; i >= 0; i--) p.lineTo(R[i][0], R[i][1]); p.closePath();
    return p;
  }

  const fill = (g, p, c) => { g.fillStyle = c; g.fill(p); }, line = (g, p, c, w, sharp) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = sharp ? "miter" : "round"; g.miterLimit = 5; g.lineCap = "round"; g.stroke(p); };
  /* draw only inside a shape: this is how the shadow stays on the cheek */
  const inside = (g, p, fn) => { g.save(); g.clip(p); fn(); g.restore(); };
  const circle = (x, y, r, ry = r, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, r, ry, rot, 0, TAU); return p; };
  const poly = (...p) => { const q = new Path2D(); q.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.closePath(); return q; };

  window.INK = { TAU, clamp, mix, smooth, rng, shape, along, pen, lockPath, fill, line, inside, circle, poly };
})();
