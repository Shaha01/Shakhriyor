/* ==========================================================
   SUMMON: the geometry of the circles. A circle is a handful of strokes inside one wedge (half of a ray);
   the wedge is mirrored and turned 2N times, exactly like the stroke of a guest.
   Points are [x, y] in a unit disc, y goes up, the first ray points up. Shared by the 3D floor (engine.js)
   and by the drawings of the page (SVG).
   ========================================================== */
(function () {
  "use strict";
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- pen: every helper returns a list of points ---------- */
  function pen(N) {
    const u = PI / N; // the wedge
    const P = (r, w) => [r * sin(w * u), r * cos(w * u)]; // radius, share of the wedge 0..1
    const line = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    const arc = (r, w0 = 0, w1 = 1, n = 26) => Array.from({ length: n + 1 }, (_, i) => P(r, w0 + (w1 - w0) * i / n));
    const curve = (f, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(i / n)); // any function of 0..1
    const star = (r, k) => { const a = P(r, 0), m = r * cos(k * u), b = [m * sin(k * u), m * cos(k * u)]; return line(a, b, 30 + k * 6); }; // half of an edge of the star {N/k}
    const ring = (r, w, q, n = 28) => { const c = P(r, w); return curve((t) => [c[0] + q * sin(t * PI), c[1] + q * cos(t * PI)], n); }; // half of a small circle that sits on a ray
    const full = (r, w, q, n = 30) => { const c = P(r, w); return curve((t) => [c[0] + q * sin(t * 2 * PI), c[1] + q * cos(t * 2 * PI)], n); };
    const bez = (a, b, c, d, n = 30) => curve((t) => { const m = 1 - t, k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t]; return [a[0] * k[0] + b[0] * k[1] + c[0] * k[2] + d[0] * k[3], a[1] * k[0] + b[1] * k[1] + c[1] * k[2] + d[1] * k[3]]; }, n);
    return { u, P, line, arc, curve, star, ring, full, bez };
  }

  /* ---------- the circles. at: when the stroke starts and ends while the circle is drawn, w: thickness ---------- */
  const S = {
    // ten rays: a lap with ten corners between two stars
    f1: { n: 10, make(p) { const lap = (r) => p.curve((t) => p.P(r + 0.055 * cos(t * PI), t)); return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.925), 0.1, 0.45, 0.8], [p.star(0.925, 3), 0.2, 0.72, 1.2], [p.star(0.925, 4), 0.35, 0.85, 0.7], [lap(0.615), 0.3, 0.8, 1.3], [lap(0.545), 0.36, 0.84, 1.3], [p.line(p.P(0.60, 1), p.P(0.49, 1), 5), 0.7, 0.86, 1], [p.star(0.34, 3), 0.55, 1, 0.9], [p.arc(0.34), 0.6, 1, 0.7]]; } },
    // six rays: a snowflake
    weather: { n: 6, make(p) { const twig = (r, l) => { const a = p.P(r, 0), g = PI / 3; return p.line(a, [a[0] + l * sin(g), a[1] + l * cos(g)], 14); }; const diamond = (r, q) => [...p.line(p.P(r - q, 1), p.P(r, 1 - q * 2.2), 6), ...p.line(p.P(r, 1 - q * 2.2), p.P(r + q, 1), 6)]; return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.935), 0.1, 0.45, 0.8], [p.star(0.935, 1), 0.15, 0.65, 1.1], [p.line(p.P(0.17, 0), p.P(0.88, 0), 40), 0.25, 0.8, 1.5], [twig(0.70, 0.17), 0.6, 0.85, 1.2], [twig(0.56, 0.24), 0.55, 0.85, 1.2], [twig(0.40, 0.2), 0.5, 0.8, 1.2], [p.star(0.32, 1), 0.45, 0.8, 0.9], [p.star(0.17, 1), 0.4, 0.7, 1], [p.line(p.P(0.32, 1), p.P(0.62, 1), 16), 0.6, 0.88, 0.9], [diamond(0.69, 0.07), 0.8, 1, 1]]; } },
    // eight rays: a film reel
    cinema: { n: 8, make(p) { return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.90), 0.1, 0.45, 1], [p.line(p.P(0.975, 0.28), p.P(0.925, 0.28), 4), 0.4, 0.5, 1.7], [p.line(p.P(0.975, 0.74), p.P(0.925, 0.74), 4), 0.44, 0.54, 1.7], [p.star(0.90, 3), 0.2, 0.7, 0.8], [p.ring(0.62, 0, 0.165), 0.3, 0.8, 1.5], [p.ring(0.62, 0, 0.115), 0.45, 0.88, 0.7], [p.star(0.40, 2), 0.5, 0.9, 1], [p.arc(0.40), 0.55, 0.95, 0.8], [p.arc(0.16), 0.7, 1, 1.2]]; } },
    // twelve rays: tracks of a circuit board
    night: { n: 12, make(p) { const chip = (r0, r1, w) => { const a = p.P(r0, 0), b = p.P(r1, 0), c = p.P(r1 + 0.10, w); return [...p.line(a, b, 14), ...p.line(b, c, 8).slice(1), ...p.line(c, p.P(r1 + 0.20, w), 8).slice(1)]; }; return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.94), 0.1, 0.45, 0.8], [p.star(0.94, 5), 0.2, 0.75, 1.1], [chip(0.24, 0.42, 0.62), 0.4, 0.86, 1.2], [p.full(0.655, 0.62, 0.03, 16), 0.82, 0.94, 1], [p.line(p.P(0.44, 1), p.P(0.56, 1), 8), 0.6, 0.8, 1], [p.star(0.72, 1), 0.45, 0.8, 1.2], [p.star(0.72, 4), 0.5, 0.9, 0.6], [p.star(0.24, 2), 0.6, 1, 1], [p.arc(0.24), 0.65, 1, 0.7]]; } },
    // fifteen rays: the ball bounces around the table
    pong: { n: 15, make(p) { const hop = (r0, h, a, b) => p.curve((t) => p.P(r0 + h * (1 - (1 - t) * (1 - t)), a + (b - a) * t)); return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.93), 0.1, 0.45, 0.8], [p.star(0.93, 4), 0.2, 0.7, 0.8], [hop(0.66, 0.16, 1, 0), 0.3, 0.8, 1.5], [p.arc(0.66), 0.35, 0.8, 0.8], [p.star(0.60, 6), 0.4, 0.9, 0.7], [p.ring(0.905, 0, 0.024, 12), 0.82, 0.94, 1], [hop(0.33, 0.10, 0, 1), 0.5, 0.95, 1.3], [p.arc(0.30), 0.6, 1, 1]]; } },
    // five rays: cherry blossom
    kana: { n: 5, make(p) { const petal = (k) => { const q = (r, w) => { const s = p.P(r, w); return [s[0] * k, s[1] * k]; }; return p.bez(q(0.13, 0.5), q(0.42, 1.25), q(0.86, 0.95), q(0.84, 0.27)).concat(p.bez(q(0.84, 0.27), q(0.835, 0.18), q(0.79, 0.08), q(0.745, 0), 10).slice(1)); }; return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.93), 0.1, 0.45, 0.8], [p.star(0.93, 2), 0.2, 0.72, 0.9], [petal(1), 0.25, 0.82, 1.6], [petal(0.74), 0.5, 0.95, 0.8], [p.line(p.P(0.13, 0), p.P(0.36, 0), 14), 0.6, 0.85, 1], [p.ring(0.395, 0, 0.03, 14), 0.85, 0.96, 1.1], [p.line(p.P(0.14, 0.42), p.P(0.29, 0.34), 10), 0.65, 0.85, 0.8], [p.arc(0.12), 0.55, 0.8, 1.2]]; } },
    // the summoner: six small circles gathered into one
    about: { n: 6, make(p) { return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.94), 0.1, 0.45, 0.8], [p.ring(0.66, 0, 0.23), 0.2, 0.7, 1.5], [p.ring(0.66, 0, 0.19), 0.3, 0.8, 0.7], [p.star(0.89, 1), 0.35, 0.8, 0.9], [p.star(0.43, 1), 0.4, 0.9, 1.1], [p.line(p.P(0.43, 1), p.P(0.89, 1), 20), 0.5, 0.9, 0.8], [p.arc(0.36), 0.55, 0.95, 1.2], [p.star(0.36, 1), 0.6, 1, 0.8]]; } },
    // the letter: two squares, the oldest star of the tiles
    contact: { n: 8, make(p) { return [
      [p.arc(1), 0, 0.4, 1.5], [p.arc(0.945), 0.1, 0.45, 0.8], [p.star(0.945, 2), 0.15, 0.7, 1.5], [p.star(0.945, 3), 0.3, 0.85, 0.9], [p.arc(0.668), 0.4, 0.9, 0.9], [p.star(0.668, 2), 0.5, 1, 0.8]]; } },
  };

  const cache = {};
  function seal(id) {
    if (cache[id]) return cache[id]; const s = S[id] || S.contact, p = pen(s.n);
    return (cache[id] = { id, n: s.n, strokes: s.make(p).map(([pts, a, b, w]) => ({ pts, a, b, w })) });
  }
  // a project that has no circle of its own still gets one: rays from its name, 5 to 13
  function add(id, name) { if (S[id]) return; let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = [5, 6, 8, 10, 12][h % 5]; S[id] = { n, make: S.contact.make }; }

  /* ---------- drawings for the page ---------- */
  const f = (v) => (Math.round(v * 1000) / 10).toString();
  function copies(pts, n, each) { // 2N mirrored copies of one stroke
    for (let c = 0; c < n * 2; c++) { const a = (c >> 1) * 2 * PI / n, ca = cos(a), sa = sin(a), m = c & 1 ? -1 : 1; each(pts.map(([x, y]) => { x *= m; return [x * ca + y * sa, y * ca - x * sa]; }), c); }
  }
  const path = (pts, n) => { let d = ""; copies(pts, n, (q) => { d += "M" + q.map(([x, y]) => `${f(x)} ${f(-y)}`).join("L"); }); return d; };
  function svg(id, cls = "", few = 0) { const s = seal(id), list = few ? s.strokes.slice(0, few) : s.strokes; return `<svg class="${cls}" viewBox="-104 -104 208 208" aria-hidden="true">${list.map((k) => `<path d="${path(k.pts.filter((_, i) => few ? i % 3 === 0 || i === k.pts.length - 1 : i % 2 === 0 || i === k.pts.length - 1), s.n)}" stroke-width="${(k.w * 1.5).toFixed(1)}" pathLength="1"/>`).join("")}</svg>`; }
  // a filled star with N points: the small sign of a project
  function sign(n, inner = 0.56) { const p = []; for (let i = 0; i < n * 2; i++) { const a = i * PI / n, r = i % 2 ? inner : 1; p.push(`${f(r * sin(a))} ${f(-r * cos(a))}`); } return p.join(" "); }

  window.SEALS = { pen, seal, add, svg, path, copies, sign, has: (id) => !!S[id], rays: (id) => (S[id] || S.contact).n };
})();
