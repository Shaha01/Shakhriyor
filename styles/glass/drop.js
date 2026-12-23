/* ==========================================================
   НАСКВОЗЬ · drop
   How the glass moves: one heavy drop made of a body and five pieces, the dots of the letters and the cursor bead.
   Slow pulls carry the whole drop, a sharp one tears a piece off, a throw makes it fly and bounce,
   and the pieces always find their way home.
   ========================================================== */
(function () {
  "use strict";
  const { clamp, mix, smooth } = window.GLASS.util;

  window.GLASS.createDrop = function (E, on) {
    const S = E.S, PIECES = [0.50, 0.40, 0.33, 0.27, 0.21];
    const m = { main: true, x: 0, y: 0, z: 240, vx: 0, vy: 0, r: 1, k: 0, grow: 1 };
    const bits = PIECES.map((f, i) => ({ f, st: "in", x: 0, y: 0, z: 0, vx: 0, vy: 0, r: 0, k: 0, age: 0, a: i * 2.4 + 0.6, da: (i % 2 ? -1 : 1) * (0.22 + i * 0.05), d: 0.50 + (i % 3) * 0.07 }));
    let dots = [];
    const ptr = { x: -999, y: -999, vx: 0, vy: 0, seen: -1e9, down: false, inside: false, over: null, mouse: false };
    const bead = { on: false, x: 0, y: 0, z: 20, hw: 1, hh: 1, c: 1, hz: 1, k: 14, s: 0 };
    let kick = 0, grabbed = false, off = { x: 0, y: 0 }, held = null, flown = 0, shake = 0, lastShed = 0, path = null, chase = () => false, still = false, feeds = [], mass = 1, ripe = 1; // ripe: the inner pieces appear only when the drop has grown up

    const emit = (n, v, x) => on && on(n, v, x == null ? m.x / S.W : x / S.W);
    const plane = (z) => E.onPlane(ptr.x, ptr.y, z);
    const pokeWob = (v) => { kick = Math.min(3.2, kick + v); };

    /* beads: the dots of the letters and the ball of the day-night switch. wait: seconds until it falls onto the page */
    const AIR = 560;
    function setDots(list) { const ball = dots.find((q) => q.sky); dots = list.map((d) => d.sky && ball && !d.wait ? Object.assign(ball, { ax: d.x, ay: d.y, wait: 0 }) : ({ ax: d.x, ay: d.y, r0: d.r, r: d.r, x: d.x + S.nameAt.x, y: d.y + S.nameAt.y - S.scroll, z: 0, vx: 0, vy: 0, k: 1, near: 0, dot: true, sky: !!d.sky, wait: d.wait || 0, grow: d.wait ? 0 : 1, air: d.wait ? AIR : 0, va: 0 })); }

    /* intro: the amber of every letter becomes a ball of its own, they meet in one place and grow into the drop */
    let empty = false;
    function clear() { empty = true; mass = ripe = 0; m.grow = 0; m.r = 0; feeds = []; }
    function brew(list, x, y) {
      empty = false; mass = ripe = 0; m.grow = 0; m.x = x; m.y = y; m.vx = m.vy = 0; m.r = 0; bits.forEach((b) => { b.st = "in"; b.x = x; b.y = y; b.r = 0; });
      feeds = list.map((f) => ({ x: f.x, y: f.y, z: f.z, z0: f.z, vx: 0, vy: 0, r: 0, k: 1, near: 0, share: f.share, age: -f.t, gone: 0 }));
    }
    function feedStep(h) {
      if (empty) { m.grow = 0; return; }
      feeds.forEach((b) => {
        b.age += h; if (b.age <= 0) return; const R = S.R * Math.cbrt(b.share), up = smooth(0, 0.42, b.age), rest = S.R * S.flat + S.T * 0.4 + 30;
        if (b.gone) { b.gone += h; b.x += (m.x - b.x) * (1 - Math.exp(-h * 12)); b.y += (m.y - b.y) * (1 - Math.exp(-h * 12)); b.z += (m.z - b.z) * (1 - Math.exp(-h * 12)); b.r = R * (1 - smooth(0, 0.30, b.gone)); b.k = Math.max(1, b.r * 0.9); return; }
        b.r = R * smooth(0, 0.34, b.age); b.k = Math.max(1, b.r * 0.9); b.z = mix(b.z0, rest, up); const w = smooth(0.12, 0.45, b.age), dx = m.x - b.x, dy = m.y - b.y;
        b.vx += (dx * 78 * w - b.vx * 12) * h; b.vy += (dy * 78 * w - b.vy * 12) * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.age > 0.40 && Math.hypot(dx, dy) < (mass ? m.r * 0.75 : 14)) {
          if (!mass) { m.x = b.x; m.y = b.y; m.z = b.z; m.vx = b.vx; m.vy = b.vy; m.r = b.r; m.grow = Math.cbrt(b.share); b.gone = 9; } else b.gone = 0.001;
          mass = Math.min(1, mass + b.share); pokeWob(1.2); emit("merge", Math.cbrt(b.share));
        }
      });
      feeds = feeds.filter((b) => b.gone < 0.31); if (mass < 1 && !feeds.length) mass = 1;
      m.grow += (Math.cbrt(mass) - m.grow) * (1 - Math.exp(-h * 8));
    }

    function hit(sx, sy) { // is the glass under this screen point?
      for (const b of [m, ...bits.filter((b) => b.st !== "in")]) { const p = E.onPlane(sx, sy, b.z); if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.08) return b; }
      return null;
    }
    function press(sx, sy) {
      ptr.x = sx; ptr.y = sy; ptr.vx = ptr.vy = 0; const b = hit(sx, sy); if (!b) return false;
      ptr.down = true; const p = plane(b.z);
      if (b === m) { grabbed = true; off = { x: m.x - p.x, y: m.y - p.y }; } else { held = b; b.st = "held"; }
      pokeWob(0.7); emit("grab", b.r / S.R); return true;
    }
    function release() {
      if (!ptr.down) return; ptr.down = false;
      const v = Math.hypot(ptr.vx, ptr.vy), k = v > 2600 ? 2600 / v : 1;
      if (held) { held.vx = ptr.vx * k; held.vy = ptr.vy * k; held.st = "out"; held.age = 0; held = null; }
      if (grabbed) { grabbed = false; m.vx = ptr.vx * k * 0.85; m.vy = ptr.vy * k * 0.85; flown = v > 260 ? 1.7 : 0.35; if (v < 60) { pokeWob(1.1); emit("tap"); } }
    }
    function tear(speed) { // the biggest piece that is still inside stays with the hand
      const b = bits.find((q) => q.st === "in"); if (!b) return;
      const p = plane(m.z); grabbed = false; held = b; b.st = "held"; b.age = 0; b.vx = ptr.vx; b.vy = ptr.vy; b.x = mix(m.x, p.x, 0.8); b.y = mix(m.y, p.y, 0.8);
      m.vx *= 0.25; m.vy *= 0.25; flown = 0.5; pokeWob(1.6); emit("tear", speed);
    }
    function shed(ux, uy, v) { // a shake throws a small one off
      const b = [...bits].reverse().find((q) => q.st === "in"); if (!b) return;
      b.st = "out"; b.age = 0; b.x = m.x + ux * m.r * 0.8; b.y = m.y + uy * m.r * 0.8; b.vx = m.vx * 0.4 + ux * v; b.vy = m.vy * 0.4 + uy * v; pokeWob(0.8); emit("shed", b.f);
    }
    function burst() { let a = Math.random() * 6; for (let i = 0; i < 4; i++) { a += 1.57 + Math.random() * 0.4; shed(Math.cos(a), Math.sin(a), 700 + Math.random() * 500); } }

    function step(h, t) {
      const R = S.R, rest = S.T + R * S.flat + 16; if (feeds.length || m.grow < 0.999) feedStep(h);
      /* body */
      let ax = 0, ay = 0; m.z += (rest - m.z) * (1 - Math.exp(-h * 3));
      flown = Math.max(0, flown - h);
      if (grabbed) {
        const p = plane(m.z), gx = p.x + off.x - m.x, gy = p.y + off.y - m.y, gap = Math.hypot(gx, gy), f = Math.min(gap * 130, 15500) / Math.max(gap, 0.01);
        ax = gx * f - m.vx * 15; ay = gy * f - m.vy * 15;
        if (gap > R * 0.62) tear(gap);
        shake = shake * Math.exp(-h * 5) + Math.hypot(ax, ay) * h; if (shake > 5200 && t - lastShed > 0.22) { lastShed = t; shake *= 0.55; const v = Math.hypot(m.vx, m.vy) || 1; shed(-m.vy / v, m.vx / v, 520); }
      } else {
        let tx, ty, k = 3.2, c = 2.6;
        if (!still && ptr.mouse && t - ptr.seen < 4 && !ptr.over && chase(ptr.x, ptr.y) && flown <= 0 && !held) { const p = plane(m.z); tx = p.x; ty = p.y; k = 9; c = 5.4; }
        else if (path) { const q = path(t); tx = q.x; ty = q.y; if (q.k) { k = q.k; c = q.c; } } else { tx = m.x; ty = m.y; }
        const w = 1 - smooth(0, 0.6, flown); ax = (tx - m.x) * k * w - m.vx * mix(1.0, c, w); ay = (ty - m.y) * k * w - m.vy * mix(1.0, c, w);
        const l = Math.hypot(ax, ay), top = 5200; if (l > top) { ax *= top / l; ay *= top / l; }
      }
      m.vx += ax * h; m.vy += ay * h; m.x += m.vx * h; m.y += m.vy * h;
      let gone = 0; for (const b of bits) if (b.st !== "in") gone += b.f ** 3;
      m.r += (R * Math.cbrt(1 - gone * 0.9) * m.grow - m.r) * (1 - Math.exp(-h * 9));
      if (!grabbed) wall(m, 0.55, 0.62);
      /* pieces */
      ripe += ((empty || feeds.length ? 0 : 1) - ripe) * (1 - Math.exp(-h * 5)); if (ripe > 0.999) ripe = 1;
      bits.forEach((b) => {
        const r = R * b.f * m.grow * ripe; b.r += (r - b.r) * (1 - Math.exp(-h * 12)); b.k = clamp(b.f * R * 1.05, 6, 84); b.age += h;
        if (b.st === "in") {
          b.a += b.da * h; const d = m.r * b.d * (1 + 0.12 * Math.sin(t * 0.7 + b.a * 2)), x = m.x + Math.cos(b.a) * d - m.vx * 0.035, y = m.y + Math.sin(b.a) * d - m.vy * 0.035;
          b.x += (x - b.x) * (1 - Math.exp(-h * 14)); b.y += (y - b.y) * (1 - Math.exp(-h * 14)); b.z = m.z + Math.sin(b.a * 1.7) * m.r * 0.12; b.vx = m.vx; b.vy = m.vy;
        } else if (b.st === "held") {
          const p = plane(b.z); b.vx += ((p.x - b.x) * 520 - b.vx * 40) * h; b.vy += ((p.y - b.y) * 520 - b.vy * 40) * h; b.x += b.vx * h; b.y += b.vy * h; b.z += (S.T + b.r * S.flat + 22 - b.z) * (1 - Math.exp(-h * 5));
        } else {
          const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, home = smooth(1.2, 2.6, b.age) * (900 + 420 * Math.min(b.age, 6));
          const f = Math.exp(-h * mix(1.0, 2.2, smooth(1.2, 2.6, b.age))); b.vx = b.vx * f + dx / d * home * h; b.vy = b.vy * f + dy / d * home * h; b.x += b.vx * h; b.y += b.vy * h; b.z += (S.T + b.r * S.flat + 14 - b.z) * (1 - Math.exp(-h * 4)); wall(b, 0.8, 0.66);
          if (b.age > 0.5 && d < m.r * 0.72) { b.st = "in"; b.a = Math.atan2(-dy, -dx); const q = b.f ** 3; m.vx += b.vx * q * 2.2; m.vy += b.vy * q * 2.2; pokeWob(0.5 + b.f * 1.6); emit("merge", b.f, b.x); }
        }
      });
      /* the dots of the letters: they sit in place, lean towards the drop when it passes and stick to it for a moment */
      dots.forEach((b) => {
        const ax2 = b.ax + S.nameAt.x, ay2 = b.ay + S.nameAt.y - S.scroll, dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, pull = b.sky || b.air > 20 ? 0 : smooth(m.r + b.r * 4.2, m.r * 0.6, d) * m.grow;
        if (b.wait > 0) { b.wait -= h; b.x = ax2; b.y = ay2; b.vx = b.vy = 0; b.r = 0; return; }
        b.grow += (1 - b.grow) * (1 - Math.exp(-h * 9));
        if (b.air > 0 || b.va) { b.va -= 3400 * h; b.air += b.va * h; if (b.air <= 0) { b.air = 0; const v = -b.va; b.va = v > 160 ? v * 0.36 : 0; if (v > 160) emit("dot", Math.min(1, v / 1900), b.x); } }
        b.vx += ((ax2 - b.x) * 150 - b.vx * 11 + dx / d * pull * 5200) * h; b.vy += ((ay2 - b.y) * 150 - b.vy * 11 + dy / d * pull * 5200) * h; b.x += b.vx * h; b.y += b.vy * h;
        b.r = b.r0 * b.grow; b.z = b.air + b.r * S.flat + 6 + pull * (S.T + 30); b.k = b.r0 * mix(0.3, 1.7, near(b, 4));
      });
      kick *= Math.exp(-h * 1.9);
    }
    function wall(b, pad, keep) {
      const p0 = E.onPlane(0, 0, b.z), p1 = E.onPlane(S.W, S.H, b.z), r = b.r * pad; let hitv = 0;
      if (b.x < p0.x + r && b.vx < 0) { hitv = -b.vx; b.x = p0.x + r; b.vx *= -keep; } if (b.x > p1.x - r && b.vx > 0) { hitv = b.vx; b.x = p1.x - r; b.vx *= -keep; }
      if (b.y < p0.y + r && b.vy < 0) { hitv = Math.max(hitv, -b.vy); b.y = p0.y + r; b.vy *= -keep; } if (b.y > p1.y - r && b.vy > 0) { hitv = Math.max(hitv, b.vy); b.y = p1.y - r; b.vy *= -keep; }
      if (hitv > 240) { emit("bounce", { v: hitv, f: b.r / S.R }, b.x); if (b === m) pokeWob(Math.min(1.8, hitv / 700)); }
    }

    /* cursor bead: a small drop that floods the thing you point at */
    function moveBead(dt, target, solidZ) {
      const e = 1 - Math.exp(-dt * 20), T = bead;
      let w, h2, c, hz, z, x, y; const big = E.S.R;
      if (target) { const r = target.rect; w = r.width / 2 + target.px; h2 = r.height / 2 + target.py; c = Math.min(target.c, h2); hz = target.hz || 7; z = (solidZ || 0) + hz + 1.5; const p = E.onPlane(r.left + r.width / 2, r.top + r.height / 2, z); x = p.x; y = p.y; const k = 1 - z / S.camZ; w *= k; h2 *= k; }
      else { const r = T.size || 8; w = h2 = c = hz = r; const d = Math.hypot(plane(m.z).x - m.x, plane(m.z).y - m.y); const over = d < m.r ? m.z + S.flat * Math.sqrt(Math.max(0, m.r * m.r - d * d)) - 1 : 0, N = S.name, inName = N && Math.min(1, S.T / 20) * (ptr.x > S.nameAt.x && ptr.x < S.nameAt.x + N.w + N.x * 2 && Math.abs(ptr.y - (S.nameAt.y + N.y + N.h / 2 - S.scroll)) < N.h * 0.42 ? 1 : 0); z = Math.max(over, inName ? S.T + r + 6 : r + 8); }
      T.hw += (w - T.hw) * e; T.hh += (h2 - T.hh) * e; T.c += (c - T.c) * e; T.hz += (hz - T.hz) * e; T.z += (z - T.z) * (1 - Math.exp(-dt * 16));
      if (!target) { const p = plane(T.z); T.lock = Math.max(0, (T.lock || 0) - dt * 5); const q = T.lock > 0 ? 1 - Math.exp(-dt * 34) : 1; T.x += (p.x - T.x) * q; T.y += (p.y - T.y) * q; } else { T.lock = 1; T.x += (x - T.x) * e; T.y += (y - T.y) * e; }
      const wet = !target && (ptr.down || !!hit(ptr.x, ptr.y)); T.s += ((bead.on && !wet ? 1 : 0) - T.s) * (1 - Math.exp(-dt * (wet ? 22 : 12))); T.k = target ? 10 : 14;
      return T.s > 0.02 ? { x: T.x, y: T.y, z: T.z, hw: T.hw * T.s, hh: T.hh * T.s, c: T.c * T.s, hz: T.hz * T.s, k: T.k, flat: !!target || T.hw > T.hz + 0.7 } : null;
    }
    const near = (b, k) => { const d = Math.hypot(m.x - b.x, m.y - b.y); return smooth(m.r + b.r * k, m.r + b.r * 0.9, d); }; // 1 = about to touch the drop, its colour has to match by then

    const deep = (b) => { const h = Math.max(0, b.k - (m.r - Math.hypot(b.x - m.x, b.y - m.y, (b.z - m.z) / S.flat) - b.r)) / b.k; return h * h * h * b.k < 2; }; // lies so far inside the drop that the surface does not feel it: the shaders need not know about it

    function update(dt, t, target, solidZ) {
      const n = Math.max(1, Math.ceil(dt / 0.007)), h = dt / n; for (let i = 0; i < n; i++) step(h, t);
      ptr.vx *= Math.exp(-dt * 9); ptr.vy *= Math.exp(-dt * 9);
      const v = Math.hypot(m.vx, m.vy), s = smooth(60, 2400, v) * 0.42; S.stretch.s += (s - S.stretch.s) * (1 - Math.exp(-dt * 10)); if (v > 30) { S.stretch.x = m.vx / v; S.stretch.y = m.vy / v; }
      S.wob.f = 6.283 / (S.R * 2.3); S.wob.a = S.R * (0.020 + 0.030 * kick) * Math.min(1, m.grow); S.wob.t += dt * (0.9 + kick * 2.4);
      const list = [], q = moveBead(dt, target, solidZ); if (m.grow > 0.02) { list.push(m); for (const b of bits) if (b.r > 1 && !(b.st === "in" && deep(b))) { b.near = b.st === "in" ? 1 : near(b, 2.6); list.push(b); } }
      for (const b of feeds) if (b.r > 1 && !(b.gone && deep(b))) { b.near = near(b, 1.6); list.push(b); }
      for (const b of dots) if (b.grow > 0.02 && !(b.wait > 0)) { b.near = 0; list.push(b); }
      if (q && !q.flat) list.push({ x: q.x, y: q.y, z: q.z, r: q.hw, k: q.k, near: 0 }); // a plain bead is one more ball, a flooded button is a plate
      S.balls = list; S.plate = q && q.flat ? q : null;
    }

    function point(x, y, mouse) {
      const now = performance.now() / 1000, dt = Math.max(0.004, now - (ptr.at || now - 0.016)); ptr.at = now;
      if (ptr.x > -900) { const k = Math.min(1, dt * 26); ptr.vx += ((x - ptr.x) / dt - ptr.vx) * k; ptr.vy += ((y - ptr.y) / dt - ptr.vy) * k; }
      ptr.x = x; ptr.y = y; ptr.mouse = mouse;
    }

    return {
      m, bits, ptr, bead, update, point, press, release, hit, burst, setDots, brew, clear, dots: () => dots, busy: () => ptr.down, kick: pokeWob,
      set path(f) { path = f; }, set chase(f) { chase = f; }, set still(v) { still = v; },
      stretch(kx, ky) { for (const b of [m, ...bits, ...feeds]) { b.x *= kx; b.y *= ky; } }, // the window has changed its size
      place(x, y) { m.x = x; m.y = y; m.vx = m.vy = 0; m.z = S.T + S.R * S.flat + 16; m.r = S.R * m.grow; bits.forEach((b) => { b.st = "in"; b.x = x; b.y = y; b.r = S.R * b.f * m.grow; }); dots.forEach((b) => { b.x = b.ax + S.nameAt.x; b.y = b.ay + S.nameAt.y - S.scroll; b.vx = b.vy = 0; }); },
    };
  };
})();
