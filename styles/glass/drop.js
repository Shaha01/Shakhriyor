/* ==========================================================
   НАСКВОЗЬ · drop
   How the glass moves: one heavy drop made of a body and five pieces, the dots of the letters and the cursor bead.
   Slow pulls carry the whole drop, a sharp one tears a piece off, a throw makes it fly and bounce,
   and the pieces always find their way home.
   The drop travels with the camera, the dots stay with the wall their letters stand on.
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
    let kick = 0, grabbed = false, off = { x: 0, y: 0 }, held = null, flown = 0, shake = 0, lastShed = 0, path = null, chase = () => false, still = false, feeds = [], mass = 1, ripe = 1, pool = 0, full = 1, tense = 0, still0 = 0, pending = 0, strain = 0, breaker = null; // strain: how long a hand has been pulling harder than the drop can follow, tense: how hard the glass has become in a hand that holds it still, breaker: what happens when it breaks (shatter.js); pool: how much of the drop has been poured into a screen; ripe: the inner pieces appear only when the drop has grown up

    const emit = (n, v, x) => on && on(n, v, x == null ? m.x / S.W : x / S.W);
    const plane = (z) => E.onPlane(ptr.x, ptr.y, z);
    const pokeWob = (v) => { kick = Math.min(3.2, kick + v); };

    /* beads: the dots of the letters lie on their wall (wall = null: the bead belongs to the screen, like the ball of the day-night switch).
       wait: seconds until it falls onto the page */
    const AIR = 560;
    function setDots(wall, list) {
      const old = dots.filter((b) => b.wall === wall && b.key);
      dots = dots.filter((b) => b.wall !== wall).concat(list.map((d) => { const o = d.key && old.find((b) => b.key === d.key); return o && !d.wait ? Object.assign(o, { ax: d.x, ay: d.y, wait: 0 }) : { wall, key: d.key, ax: d.x, ay: d.y, r0: d.r, r: d.r, x: 0, y: 0, z: 0, ox: 0, oy: 0, vx: 0, vy: 0, k: 1, near: 0, dot: true, wait: d.wait || 0, grow: d.wait ? 0 : 1, air: d.wait ? AIR : 0, va: 0, seen: 0 }; }));
    }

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
        b.age += h; if (b.age <= 0) return; const R = S.R * Math.cbrt(b.share), up = smooth(0, 0.42, b.age), rest = S.R * S.flat + S.lift * 0.4 + 30;
        if (b.gone) { b.gone += h; b.x += (m.x - b.x) * (1 - Math.exp(-h * 12)); b.y += (m.y - b.y) * (1 - Math.exp(-h * 12)); b.z += (m.z - b.z) * (1 - Math.exp(-h * 12)); b.r = R * (1 - smooth(0, 0.30, b.gone)); b.k = Math.max(1, b.r * 0.9); return; }
        b.r = R * (b.full ? 1 : smooth(0, 0.34, b.age)); b.k = Math.max(1, b.r * 0.9); b.z = mix(b.z0, rest, up); const w = smooth(0.12, 0.45, b.age), dx = m.x - b.x, dy = m.y - b.y;
        b.vx += (dx * 78 * w - b.vx * 12) * h; b.vy += (dy * 78 * w - b.vy * 12) * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.age > 0.40 && Math.hypot(dx, dy) < (mass ? m.r * 0.75 : 14)) {
          if (!mass) { m.x = b.x; m.y = b.y; m.z = b.z; m.vx = b.vx; m.vy = b.vy; m.r = b.r; m.grow = Math.cbrt(b.share); b.gone = 9; } else b.gone = 0.001;
          mass = Math.min(1, mass + b.share); pokeWob(1.2); emit("merge", Math.cbrt(b.share));
        }
      });
      feeds = feeds.filter((b) => b.gone < 0.31); if (mass < 1 && !feeds.length && !pending) mass = 1;
      m.grow += (Math.cbrt(mass) - m.grow) * (1 - Math.exp(-h * 8));
    }

    /* it breaks: ux, uy = where it was hit. The pieces come back one by one through feed() */
    function smash(ux = 0, uy = 0, v = 1500) {
      if (!breaker || mass < 1 || pool || !E.more || m.grow < 0.95) return false; breaker(m, ux, uy, v); emit("shatter", v); empty = true; mass = ripe = 0; m.grow = 0; m.r = 0; m.vx *= 0.15; m.vy *= 0.15; grabbed = false; ptr.down = false; tense = 0; feeds = [];
      bits.forEach((b) => { if (b.st === "in" || b.st === "held") { b.st = "in"; b.r = 0; } }); held = null; dots.forEach((b) => { const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1, k = 900 * Math.exp(-d / 520); b.vx += dx / d * k; b.vy += dy / d * k; }); return true;
    }
    function feed(q) { empty = false; feeds.push({ x: q.x, y: q.y, z: q.z, z0: q.z, vx: q.vx || 0, vy: q.vy || 0, r: 0, k: 1, near: 0, share: q.share, age: 0.1, gone: 0, full: true }); }

    function hit(sx, sy) { // is the glass under this screen point?
      if (S.inside || S.orb) return null;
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
      const v = Math.hypot(ptr.vx, ptr.vy), k = v > 3400 ? 3400 / v : 1;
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
      const R = S.R; let rest = S.lift + R * S.flat + 16; if (feeds.length || m.grow < 0.999) feedStep(h);
      /* body */
      let ax = 0, ay = 0, zk = 3;
      flown = Math.max(0, flown - h);
      if (grabbed) {
        const p = plane(m.z), gx = p.x + off.x - m.x, gy = p.y + off.y - m.y, gap = Math.hypot(gx, gy), f = Math.min(gap * 130, 15500) / Math.max(gap, 0.01);
        ax = gx * f - m.vx * 15; ay = gy * f - m.vy * 15;
        const q = Math.hypot(ptr.vx, ptr.vy); still0 = q < 70 && gap < R * 0.3 ? still0 + h : 0; tense = clamp(tense + (still0 > 0.35 ? h / 0.95 : -h * 3)); if (tense >= 1 && smash()) return;
        if (gap > R * 0.62) { strain += h; if (q > 3300 && strain > 0.02 && smash(ptr.vx / q, ptr.vy / q, 1900)) return; if (strain > 0.09 || gap > R * 1.7) tear(gap); } else strain = 0; // a jerk breaks it, a pull tears a piece off, and a quick throw still carries all of it
        shake = shake * Math.exp(-h * 5) + Math.hypot(ax, ay) * h; if (shake > 5200 && t - lastShed > 0.22) { lastShed = t; shake *= 0.55; const v = Math.hypot(m.vx, m.vy) || 1; shed(-m.vy / v, m.vx / v, 520); }
      } else {
        if (tense) { tense = Math.max(0, tense - h * 3.2); still0 = 0; }
        let tx, ty, k = 3.2, c = 2.6, top = 5200;
        if (!still && ptr.mouse && t - ptr.seen < 4 && !ptr.over && chase(ptr.x, ptr.y) && flown <= 0 && !held) { const p = plane(m.z); tx = p.x; ty = p.y; k = 9; c = 5.4; }
        else if (path) { const q = path(t); tx = q.x; ty = q.y; if (q.k) { k = q.k; c = q.c; } if (q.z) { rest += q.z; zk = 9; } if (q.top) top = q.top; } else { tx = m.x; ty = m.y; }
        const w = 1 - smooth(0, 0.6, flown); ax = (tx - m.x) * k * w - m.vx * mix(1.0, c, w); ay = (ty - m.y) * k * w - m.vy * mix(1.0, c, w);
        const l = Math.hypot(ax, ay); if (l > top) { ax *= top / l; ay *= top / l; }
      }
      m.vx += ax * h; m.vy += ay * h; m.x += m.vx * h; m.y += m.vy * h; m.z += (rest - m.z) * (1 - Math.exp(-h * zk));
      let gone = 0; for (const b of bits) if (b.st !== "in") gone += b.f ** 3;
      full = Math.cbrt(1 - pool); m.r += (R * Math.cbrt(1 - gone * 0.9) * m.grow * full * (1 - 0.05 * tense) - m.r) * (1 - Math.exp(-h * (pool ? 20 : 9)));
      if (!grabbed) wall(m, 0.55, 0.62);
      /* pieces */
      ripe += ((empty || feeds.length ? 0 : 1) - ripe) * (1 - Math.exp(-h * 5)); if (ripe > 0.999) ripe = 1;
      bits.forEach((b) => {
        const r = R * b.f * (b.st === "in" ? m.grow * ripe * full : 1); b.r += (r - b.r) * (1 - Math.exp(-h * 12)); b.k = clamp(b.f * R * 1.05, 6, 84); b.age += h;
        if (b.st === "in") {
          b.a += b.da * h; const d = m.r * b.d * (1 + 0.12 * Math.sin(t * 0.7 + b.a * 2)) * (1 - 0.85 * smooth(0, 0.5, tense)), x = m.x + Math.cos(b.a) * d - m.vx * 0.035, y = m.y + Math.sin(b.a) * d - m.vy * 0.035;
          b.x += (x - b.x) * (1 - Math.exp(-h * 14)); b.y += (y - b.y) * (1 - Math.exp(-h * 14)); b.z = m.z + Math.sin(b.a * 1.7) * m.r * 0.12; b.vx = m.vx; b.vy = m.vy;
        } else if (b.st === "held") {
          const p = plane(b.z); b.vx += ((p.x - b.x) * 520 - b.vx * 40) * h; b.vy += ((p.y - b.y) * 520 - b.vy * 40) * h; b.x += b.vx * h; b.y += b.vy * h; b.z += (S.lift + b.r * S.flat + 22 - b.z) * (1 - Math.exp(-h * 5));
        } else {
          const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, home = smooth(1.2, 2.6, b.age) * (900 + 420 * Math.min(b.age, 6));
          const f = Math.exp(-h * mix(1.0, 2.2, smooth(1.2, 2.6, b.age))); b.vx = b.vx * f + dx / d * home * h; b.vy = b.vy * f + dy / d * home * h; b.x += b.vx * h; b.y += b.vy * h; b.z += (S.lift + b.r * S.flat + 14 - b.z) * (1 - Math.exp(-h * 4)); wall(b, 0.8, 0.66);
          if (b.age > 0.5 && d < Math.max(m.r * 0.72, pool * R * 0.6)) { b.st = "in"; b.a = Math.atan2(-dy, -dx); const q = b.f ** 3; m.vx += b.vx * q * 2.2; m.vy += b.vy * q * 2.2; pokeWob(0.5 + b.f * 1.6); emit("merge", b.f, b.x); }
        }
      });
      /* the dots of the letters: they sit in place, lean towards the drop when it passes and stick to it for a moment */
      dots.forEach((b) => {
        const w = b.wall, X = b.ax + (w ? w.at.x + w.sh[0][0] : 0), Y = b.ay + (w ? w.at.y + w.sh[0][1] : 0), Z = w ? E.zOf(w) : 0;
        if (S.inside && w) b.grow = 0; b.seen = !w ? 1 : w.on && !S.inside ? smooth(2.7, 2.1, w.h / S.camZ) * (w.h > S.camZ * 0.18 ? 1 : 0) : 0; if (!b.seen) { b.ox = b.oy = b.vx = b.vy = 0; b.x = X; b.y = Y; b.z = Z; return; }
        if (b.wait > 0) { b.wait -= h; b.x = X; b.y = Y; b.vx = b.vy = 0; b.r = 0; return; }
        b.x = X + b.ox; b.y = Y + b.oy; const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, pull = !w || b.air > 20 || Math.abs(Z) > 60 ? 0 : smooth(m.r + b.r * 4.2, m.r * 0.6, d) * m.grow;
        b.grow += (1 - b.grow) * (1 - Math.exp(-h * 9));
        if (b.air > 0 || b.va) { b.va -= 3400 * h; b.air += b.va * h; if (b.air <= 0) { b.air = 0; const v = -b.va; b.va = v > 160 ? v * 0.36 : 0; if (v > 160) emit("dot", Math.min(1, v / 1900), b.x); } }
        b.vx += (-b.ox * 150 - b.vx * 11 + dx / d * pull * 5200) * h; b.vy += (-b.oy * 150 - b.vy * 11 + dy / d * pull * 5200) * h; b.ox += b.vx * h; b.oy += b.vy * h; b.x = X + b.ox; b.y = Y + b.oy;
        b.r = b.r0 * b.grow * b.seen; b.z = Z + b.air + (b.key ? 3 : b.r * S.flat + 6) + pull * (S.lift + 30); b.k = b.r0 * mix(0.3, 1.7, near(b, 4));
      });
      kick *= Math.exp(-h * 1.9);
    }
    function wall(b, pad, keep) {
      const p0 = E.onPlane(0, 0, b.z), p1 = E.onPlane(S.W, S.H, b.z), r = b.r * pad; let hitv = 0;
      if (b.x < p0.x + r && b.vx < 0) { hitv = -b.vx; b.x = p0.x + r; b.vx *= -keep; } if (b.x > p1.x - r && b.vx > 0) { hitv = b.vx; b.x = p1.x - r; b.vx *= -keep; }
      if (b.y < p0.y + r && b.vy < 0) { hitv = Math.max(hitv, -b.vy); b.y = p0.y + r; b.vy *= -keep; } if (b.y > p1.y - r && b.vy > 0) { hitv = Math.max(hitv, b.vy); b.y = p1.y - r; b.vy *= -keep; }
      if (hitv > 1300 && b === m && flown > 0 && smash(b.x < p0.x + r + 1 ? -1 : b.x > p1.x - r - 1 ? 1 : 0, b.y < p0.y + r + 1 ? -1 : b.y > p1.y - r - 1 ? 1 : 0, hitv * 0.95)) return; if (hitv > 240) { emit("bounce", { v: hitv, f: b.r / S.R }, b.x); if (b === m) pokeWob(Math.min(1.8, hitv / 700)); }
    }

    /* cursor bead: a small drop that floods the thing you point at */
    function moveBead(dt, target, solidZ) {
      const e = 1 - Math.exp(-dt * 20), T = bead;
      let w, h2, c, hz, z, x, y; const big = E.S.R;
      if (target) { T.hud = !!target.hud; const r = target.rect; w = r.width / 2 + target.px; h2 = r.height / 2 + target.py; c = Math.min(target.c, h2); hz = target.hz || 7; z = (solidZ || 0) + hz + 1.5; const p = E.onPlane(r.left + r.width / 2, r.top + r.height / 2, z); x = p.x; y = p.y; const k = 1 - z / S.camZ; w *= k; h2 *= k; }
      else { const r = T.size || 8; w = h2 = c = hz = r; const d = Math.hypot(plane(m.z).x - m.x, plane(m.z).y - m.y), over = d < m.r ? m.z + S.flat * Math.sqrt(Math.max(0, m.r * m.r - d * d)) - 1 : 0, C = S.cur, N = C && C.name && Math.abs(E.zOf(C)) < 40 ? C.name : null; // N: letters it has to fly over
        const inName = N && ptr.x > C.at.x && ptr.x < C.at.x + N.w + N.x * 2 && Math.abs(ptr.y - (C.at.y + N.y + N.h / 2)) < N.h * 0.42 ? Math.min(1, C.T / 20) : 0, F = S.phone, onF = F && Math.abs(ptr.x - F.x) < F.hw * 1.1 && Math.abs(ptr.y - F.y) < F.hh * 1.06 ? F.z + F.hz + r + 26 : 0; z = Math.max(over, onF, inName ? C.T + r + 6 : r + 8); }
      T.hw += (w - T.hw) * e; T.hh += (h2 - T.hh) * e; T.c += (c - T.c) * e; T.hz += (hz - T.hz) * e; T.z += (z - T.z) * (1 - Math.exp(-dt * 16));
      if (!target) { const p = plane(T.z); T.lock = Math.max(0, (T.lock || 0) - dt * 5); const q = T.lock > 0 ? 1 - Math.exp(-dt * 34) : 1; T.x += (p.x - T.x) * q; T.y += (p.y - T.y) * q; } else { T.lock = 1; T.x += (x - T.x) * e; T.y += (y - T.y) * e; }
      const wet = !target && (ptr.down || !!hit(ptr.x, ptr.y)); T.s += ((bead.on && !wet ? 1 : 0) - T.s) * (1 - Math.exp(-dt * (wet ? 22 : 12))); T.k = target ? 10 : 14;
      return T.s > 0.02 ? { hud: T.hud, x: T.x, y: T.y, z: T.z, hw: T.hw * T.s, hh: T.hh * T.s, c: T.c * T.s, hz: T.hz * T.s, k: T.k, flat: !!target || T.hw > T.hz + 0.7 } : null;
    }
    const near = (b, k) => { const d = Math.hypot(m.x - b.x, m.y - b.y); return smooth(m.r + b.r * k, m.r + b.r * 0.9, d); }; // 1 = about to touch the drop, its colour has to match by then

    const deep = (b) => { const h = Math.max(0, b.k - (m.r - Math.hypot(b.x - m.x, b.y - m.y, (b.z - m.z) / S.flat) - b.r)) / b.k; return h * h * h * b.k < 2; }; // lies so far inside the drop that the surface does not feel it: the shaders need not know about it

    function update(dt, t, target, solidZ) {
      const n = Math.max(1, Math.ceil(dt / 0.007)), h = dt / n; for (let i = 0; i < n; i++) step(h, t);
      ptr.vx *= Math.exp(-dt * 9); ptr.vy *= Math.exp(-dt * 9);
      const v = Math.hypot(m.vx, m.vy), s = smooth(60, 2400, v) * 0.42; S.stretch.s += (s - S.stretch.s) * (1 - Math.exp(-dt * 10)); if (v > 30) { S.stretch.x = m.vx / v; S.stretch.y = m.vy / v; }
      S.wob.f = 6.283 / (S.R * 2.3); S.wob.a = S.R * (0.020 + 0.030 * kick) * Math.min(1, m.grow) * (1 - smooth(0, 0.55, tense)); S.tense = tense; S.wob.t += dt * (0.9 + kick * 2.4);
      const list = [], inn = S.inside, q0 = moveBead(dt, target, solidZ), q = inn && !(q0 && q0.flat && q0.hud) ? null : q0; const here = m.grow > 0.02 && m.r > 1.5 && !S.shards && !S.phone && !inn; if (here) list.push(m); for (const b of bits) if (!inn && !S.orb && b.r > 1 && (b.st === "in" ? here && !deep(b) : true)) { b.near = b.st === "in" ? 1 : near(b, 2.6); list.push(b); }
      for (const b of feeds) if (!inn && b.r > 1 && !(b.gone && deep(b))) { b.near = near(b, 1.6); list.push(b); }
      for (const b of dots) if (b.seen && b.r > 0.6 && !(b.wait > 0)) { b.near = 0; list.push(b); }
      if (S.spray) for (const b of S.spray) if (b.r > 0.8) list.push(b);
      if (q && !q.flat) list.push({ x: q.x, y: q.y, z: q.z, r: q.hw, k: q.k, near: 0 }); // a plain bead is one more ball, a flooded button is a plate
      S.balls = list; S.plate = q && q.flat ? q : null;
    }

    function point(x, y, mouse) {
      const now = performance.now() / 1000, dt = Math.max(0.004, now - (ptr.at || now - 0.016)); ptr.at = now;
      if (ptr.x > -900) { const k = Math.min(1, dt * 26); ptr.vx += ((x - ptr.x) / dt - ptr.vx) * k; ptr.vy += ((y - ptr.y) / dt - ptr.vy) * k; }
      ptr.x = x; ptr.y = y; ptr.mouse = mouse;
    }

    return {
      m, bits, ptr, bead, smash, feed, get tense() { return tense; }, get whole() { return mass >= 1 && !empty && !pending && m.grow > 0.95; }, set breaker(f) { breaker = f; }, set pending(v) { pending = v; }, get pending() { return pending; }, update, point, press, release, hit, burst, setDots, brew, clear, dots: () => dots, busy: () => ptr.down, kick: pokeWob,
      set path(f) { path = f; }, set chase(f) { chase = f; }, set still(v) { still = v; }, set pool(v) { pool = v; },
      stretch(kx, ky) { for (const b of [m, ...bits, ...feeds]) { b.x *= kx; b.y *= ky; } }, // the window has changed its size
      place(x, y) { m.x = x; m.y = y; m.vx = m.vy = 0; m.z = S.lift + S.R * S.flat + 16; m.r = S.R * m.grow; bits.forEach((b) => { b.st = "in"; b.x = x; b.y = y; b.r = S.R * b.f * m.grow; }); dots.forEach((b) => { b.ox = b.oy = b.vx = b.vy = 0; }); },
    };
  };
})();
