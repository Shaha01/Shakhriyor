/* ==========================================================
   НАСКВОЗЬ · dive
   Behind Kanatobi the page swallows you: the drop rolls up to the camera, a window opens in it, and you are inside the amber.
     about   the portrait, kept in the resin like a leaf, and bubbles with skills: push them, burst them
     path    a thread runs through the other styles of this site, each lives in its own bubble (worlds.js); scrolling moves you along it
   The pictures of the inside are drawn by deep.js. Labels and texts are ordinary HTML, so everything can be read, selected,
   reached with the keyboard, and it all works without 3D.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, { clamp, mix, smooth } = G.util, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  K.addStrings({
    ru: { "v.skills": "Навыки", "v.hint": "Лопни пузырь и увидишь, где я это использую.", "v.tap": "Нажми на навык и увидишь, где я его использую.", "v.repos": "публичных репозиториев", "v.me": "Портрет Шахриёра, отлитый в янтаре",
      "v.js": "JavaScript работает в каждом моём проекте.", "v.vue": "На Vue сделаны CiniPhille, Cyberpunk 2077 и SHA Weather.", "v.three": "На Three.js построены 3D-трассы в F1 Maps.", "v.py": "На Python написан мой Telegram-бот со статистикой.", "v.gl": "На WebGL нарисовано всё стекло этой страницы.", "v.pinia": "Pinia хранит состояние в CiniPhille и Cyberpunk 2077.", "v.scss": "На SCSS свёрстан Cyberpunk 2077.", "v.ai": "AI и машинное обучение я изучаю прямо сейчас." },
    en: { "v.skills": "Skills", "v.hint": "Burst a bubble to see where I use it.", "v.tap": "Press a skill to see where I use it.", "v.repos": "public repositories", "v.me": "Portrait of Shahriyor cast in amber",
      "v.js": "JavaScript runs in every project of mine.", "v.vue": "CiniPhille, Cyberpunk 2077 and SHA Weather are built with Vue.", "v.three": "The 3D circuits of F1 Maps run on Three.js.", "v.py": "My Telegram stats bot is written in Python.", "v.gl": "All the glass on this page is drawn with WebGL.", "v.pinia": "Pinia keeps the state of CiniPhille and Cyberpunk 2077.", "v.scss": "Cyberpunk 2077 is styled with SCSS.", "v.ai": "AI and machine learning are what I'm studying right now." },
    uz: { "v.skills": "Ko'nikmalar", "v.hint": "Pufakchani yoring va uni qayerda ishlatishimni ko'ring.", "v.tap": "Ko'nikmani bosing va uni qayerda ishlatishimni ko'ring.", "v.repos": "ochiq repozitoriy", "v.me": "Shahriyorning qahraboga quyilgan portreti",
      "v.js": "JavaScript har bir loyihamda ishlaydi.", "v.vue": "CiniPhille, Cyberpunk 2077 va SHA Weather Vue'da qilingan.", "v.three": "F1 Maps'dagi 3D trassalar Three.js'da qurilgan.", "v.py": "Statistika yuritadigan Telegram botim Python'da yozilgan.", "v.gl": "Bu sahifadagi butun shisha WebGL'da chizilgan.", "v.pinia": "Pinia CiniPhille va Cyberpunk 2077 holatini saqlaydi.", "v.scss": "Cyberpunk 2077 SCSS'da bezatilgan.", "v.ai": "AI va mashinali o'qitishni hozir o'rganyapman." },
  });
  /* id, label, size; where it floats around the portrait (parts of its box) on a wide screen and on a phone (parts of the field around it) */
  const SKILLS = [["js", "JavaScript", 1.16, [0.985, 0.20], [0.885, 0.185]], ["vue", "Vue", 0.92, [0.060, 0.19], [0.105, 0.190]], ["three", "Three.js", 1.04, [0.040, 0.51], [0.095, 0.51]], ["py", "Python", 0.98, [1.015, 0.52], [0.905, 0.54]], ["gl", "WebGL", 0.90, [0.90, 0.80], [0.875, 0.86]], ["pinia", "Pinia", 0.76, [0.245, -0.015], [0.305, 0.045]], ["scss", "SCSS", 0.74, [0.80, -0.005], [0.690, 0.030]], ["ai", "AI/ML", 0.96, [0.09, 0.82], [0.125, 0.84]]];
  const SIGNS = ["{", "}", ";", "=>", "</>", "()", "[]", "&&", "#", "??", "01", "++", "/*", "===", "def", "vec3"];
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return x - Math.floor(x); }, back = (t, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);

  window.GLASS.createDive = function (X) {
    const { E, drop, flight, chime, narrow, app } = X, S = E && E.S, html = document.documentElement, sec = $("#about"), way = $("#path"), me = $("#me"), field = $("#skills"), say = $("#skillSay"), W = G.createWorlds({ chime, ol: $("#worlds") }), lis = W.lis, N = W.list.length;

    /* ---------- markup, the same with and without 3D ---------- */
    field.innerHTML = SKILLS.map(([id, t]) => `<li><button type="button" data-skill="${id}"><span>${t}</span></button></li>`).join("");
    let told = -1; function texts() { W.texts(); tell(told, true); }
    function tell(i, quiet) { told = i; say.textContent = K.t(i < 0 ? (E && !html.classList.contains("is-flat") ? "v.hint" : "v.tap") : "v." + SKILLS[i][0]); say.classList.toggle("is-fact", i >= 0); $$("button", field).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); if (!quiet) { say.classList.remove("is-new"); void say.offsetWidth; say.classList.add("is-new"); } }
    texts(); if (!E) { field.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { tell(SKILLS.findIndex((s) => s[0] === b.dataset.skill)); chime("pop", 0.5, 0.6); } }); return { texts, layout() {}, step() {}, on() {}, load() {}, build() {}, warm: () => false, inside: false }; }

    /* ---------- two places inside ---------- */
    const wA = E.wall("about", { inner: true }), wP = E.wall("path", { inner: true }), GAP = 1.25, door = { x: 0, y: 0 }, deep = G.createDeep(E), mid = () => ({ x: S.W / 2, y: S.H / 2, k: 9, c: 6 });
    const a0 = flight.add({ id: "about", el: sec, wall: wA, dwell: 0.40, size: 0.86, door, lift: () => 40, path: mid, open() {} });
    const p0 = flight.add({ id: "path", group: "about", el: way, wall: wP, raw: true, marks: N, dwell: 0.30 + 0.44 * (N - 1), size: 0.86, door, lift: () => 40, path: mid, open() {} });
    p0.way = 1.65; p0.dim = () => flight.state.i === p0.i ? 1 - smooth(0.06, 0.22, flight.state.t) : 1; app.stop.way = 1.75; app.stop.dim = () => flight.state.i === app.stop.i ? 1 - smooth(0.10, 0.25, flight.state.t) : 1; // the way into the drop takes its time; the words on the wall drown in its light first

    const D = { draw: () => deep.draw(), full: false, mask: null, items: [], thread: null, hole: null, exit: null, go: 0, time: 0, dt: 0.016, sun: [0, 0], hand: [-0.62, -0.62], core: [0, 0, 1, 0], calm: { x: 0, y: 0, w: 1, h: 1, k: 0 }, wide: 26, dust: 230 };
    let box = { x: 0, y: 0, r: 300 }, words = null, spots = [], time = 0, Rb = 120, pics = null;

    function layout() {
      if (told < 0) tell(-1, true); B.forEach((b) => { b.el.style.transform = ""; }); door.x = S.W / 2; door.y = S.H / 2; const r = me.getBoundingClientRect(), t = $(".about__words", sec).getBoundingClientRect(), f = field.getBoundingClientRect(), small = narrow(), unit = small ? clamp(Math.min(S.W * 0.093, f.height * 0.118), 26, 44) : clamp(r.height * 0.098, 40, 74);
      box = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; words = { x: t.left + t.width / 2, y: t.top + t.height / 2, w: t.width / 2 + 26, h: t.height / 2 + 24 };
      B.forEach((b) => { b.r = b.size * unit; const [u, v] = small ? b.low : b.at, F = small ? f : r; b.hx = F.left + F.width * u; b.hy = F.top + F.height * v; if (!small) { b.hx = clamp(b.hx, b.r + 10, S.W - b.r - 14); b.hy = clamp(b.hy, b.r + 74, S.H - b.r - 16); } if (!b.set) { b.x = b.hx; b.y = b.hy; b.set = true; } b.el.style.width = b.el.style.height = (b.r * 2).toFixed(1) + "px"; b.el.style.fontSize = Math.min(b.r * 0.42, b.r * 2.62 / b.label.length).toFixed(1) + "px"; });
      Rb = small ? Math.min(S.W * 0.30, S.H * 0.150) : Math.min(S.W * 0.112, S.H * 0.235); lis.forEach((e) => { e.style.transform = ""; }); spots = lis.map((e) => { const q = e.getBoundingClientRect(), i = lis.indexOf(e), side = i % 2 ? 1 : -1, c = [...e.children].slice(1).map((n) => n.getBoundingClientRect()), x0 = Math.min(...c.map((n) => n.left)), x1 = Math.max(...c.map((n) => n.right)), y0 = c[0].top, y1 = c[c.length - 1].bottom; return { L: q.left, T: q.top, x: S.W * (0.5 + side * (small ? 0.13 : 0.205)), y: S.H * (small ? 0.365 : 0.50) + S.H * (small ? 0.02 : 0.045) * Math.sin(i * 1.9), text: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2 + 30, h: (y1 - y0) / 2 + 26 } }; });
      lis.forEach((e, i) => { const s = spots[i], b = e.children[0].style; b.left = (s.x - Rb - s.L).toFixed(1) + "px"; b.top = (s.y - Rb - s.T).toFixed(1) + "px"; b.width = b.height = (Rb * 2).toFixed(1) + "px"; });
    }

    /* ---------- the drop swallows the camera. x: 0 = in front of Kanatobi, 1 = in front of the portrait ---------- */
    const T0 = 0.05, T1 = 0.42; let ball = null, was = 0, pushed = false, iced = false;
    function ballStep(dt, x) {
      const k = clamp((x - T0) / (T1 - T0)); if (S.phone) { if (x < 0.20) return; app.quit(); }
      if (!ball) { ball = { w: was >= T1 ? 1 : 0, x: drop.m.x, y: drop.m.y, z: drop.m.z }; if (was < T1) chime("dive", 0, 0.5); else chime("surface", 0, 0.5); }
      ball.w = Math.min(1, ball.w + dt / 0.30); const R = S.R0 * 1.12, far = S.camZ - 170, D = far * Math.pow(R * 1.035 / far, Math.pow(k, 1.12)), z = S.camZ - D, h = app.home(), s = E.onScreen(h.x, h.y, 170), m = smooth(0, 0.60, k), q = E.onPlane(mix(s.x, S.W / 2, m), mix(s.y, S.H / 2, m), z), w = smooth(0, 1, ball.w);
      const o = S.orb = { x: mix(ball.x, q.x, w), y: mix(ball.y, q.y, w), z: mix(ball.z, z, w), r: mix(S.R, R, w), open: mix(-0.10, 1.18, smooth(0.16, 0.95, k)), soft: 0.030, hot: smooth(0.05, 0.4, k) }; drop.m.x = o.x; drop.m.y = o.y; drop.m.z = o.z; drop.m.vx = drop.m.vy = 0; drop.m.r = S.R;
      const lim = o.open + 0.012; if (lim > 0.02) { const c = E.onScreen(o.x, o.y, o.z), g = Math.min(lim, 1) * o.r / (S.camZ - o.z); D0.mask = lim >= 1 && g > 0.9 ? null : { ...o, lim: Math.min(lim, 1), px: c.x, py: c.y, pr: g < 0.985 ? S.camZ * g / Math.sqrt(1 - g * g) * 1.35 + 20 : 1e5 }; D0.full = false; S.deep = D0; } else S.deep = null;
    }
    const D0 = D;

    /* ---------- the way out. y: how far you are from the thread to the last wall. The resin gets thin, a hole opens in it, and you are outside ---------- */
    const Y0 = 0.22, Y1 = 0.60, spray = []; let gone = -1;
    function exitStep(y, last) { // last: how near you stand to the end of the thread
      const k = clamp((y - Y0) / (Y1 - Y0)), full = Math.hypot(S.W, S.H) / 2, r = k > 0 ? full * 1.24 * Math.pow(k, 2.7) + 3 : 0, a = Math.max(smooth(0.02, Y0 + 0.04, y), 0.13 * last); D.exit = a > 0.004 ? [S.W / 2, S.H / 2, Math.max(S.H * mix(0.20, 0.52, smooth(0, Y0 + 0.06, y)), r * 1.5), a] : null;
      D.hole = r > 0 ? { x: S.W / 2, y: S.H / 2, r, lens: [1 - smooth(0.42, 0.95, r / full), mix(1.5, 0.35, k), smooth(0, 0.10, k)] } : null; S.bulb = D.hole ? { x: S.W * 0.46, y: S.H * 0.58, z: S.camZ * 0.60, r: S.R0 } : null;
    }
    /* the skin of the resin has burst: a ring of small drops flies out of its rim, past the eye */
    function splash() {
      const n = narrow() ? 9 : 14, a0 = Math.random() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (Math.random() - 0.5) * 0.3, z = S.camZ * (0.10 + 0.34 * Math.random()), R = Math.hypot(S.W * Math.cos(a), S.H * Math.sin(a)) * (0.40 + 0.08 * Math.random()), p = E.onPlane(S.W / 2 + Math.cos(a) * R, S.H / 2 + Math.sin(a) * R, z), v = 160 + Math.random() * 420, r = (3 + 17 * Math.pow(Math.random(), 1.8)) * (narrow() ? 0.62 : 1); spray.push({ x: p.x, y: p.y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, vz: 60 + Math.random() * 260, r0: r, r, k: r * 0.8, near: 0, age: 0, life: 0.8 + Math.random() * 0.7 }); }
    }
    function sprayStep(dt) { for (let i = spray.length - 1; i >= 0; i--) { const b = spray[i]; b.age += dt; if (b.age > b.life) { spray.splice(i, 1); continue; } b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.min(b.z + b.vz * dt, S.camZ * 0.7); b.r = b.r0 * smooth(0, 0.08, b.age) * (1 - smooth(0.7, 1, b.age / b.life)); } S.spray = spray.length ? spray : null; }

    /* ---------- skills: bubbles that float around the portrait ---------- */
    const B = SKILLS.map(([id, label, size, at, low], i) => ({ id, label, size, at, low, i, el: $(`[data-skill="${id}"]`, field), x: 0, y: 0, vx: 0, vy: 0, r: 50, born: 0, gone: 0, hot: 0, on: false, set: false })), crumbs = [];
    B.forEach((b) => { b.el.addEventListener("click", () => pop(b)); for (const [n, v] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]]) b.el.addEventListener(n, () => { b.on = !!v; if (v && !b.gone) chime("wave", 0.8, b.x / S.W); }); });
    function pop(b) { if (b.gone || !flight.state.rest) return tell(b.i); b.gone = 0.001; tell(b.i); chime("pop", b.size, b.x / S.W); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + Math.random(), v = 90 + Math.random() * 260; crumbs.push({ kind: "air", x: b.x + Math.cos(a) * b.r * 0.7, y: b.y + Math.sin(a) * b.r * 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: b.r * (0.05 + Math.random() * 0.12), age: 0, life: 0.9 + Math.random() * 0.9, d: 0.97, v: 1, s: i }); } B.forEach((q) => { if (q === b) return; const dx = q.x - b.x, dy = q.y - b.y, l = Math.hypot(dx, dy) || 1, k = 420 * Math.exp(-l / 260); q.vx += dx / l * k; q.vy += dy / l * k; }); }
    function bubbles(dt, d) {
      const P = drop.ptr, near = d < 1.9 && d > 0.3, rest = flight.state.rest; let i = 0;
      for (const b of B) {
        i++; if (!near) { b.born = 0; b.gone = 0; b.x = b.hx; b.y = b.hy; b.vx = b.vy = 0; if (b.vis !== 0) { b.vis = 0; b.el.style.opacity = "0"; } continue; }
        b.born = Math.min(1, b.born + (d < 1.35 ? dt / (1.0 + i * 0.09) : 0)); if (b.gone) { b.gone += dt; if (b.gone > 1.5) { b.gone = 0; b.born = 0.001; b.x = b.hx; b.y = b.hy + 40; } }
        const e = b.born <= 0 ? 0 : back(b.born, 1.2), tx = b.hx + Math.sin(time * 0.43 + i * 2.1) * b.r * 0.16, ty = b.hy + Math.sin(time * 0.57 + i * 1.3) * b.r * 0.20; let ax = (tx - b.x) * 15 - b.vx * 3.4, ay = (ty - b.y) * 15 - b.vy * 3.4;
        if (P.mouse && rest && !b.on) { const dx = b.x - P.x, dy = b.y - P.y, l = Math.hypot(dx, dy) || 1, q = smooth(b.r * 2.4, b.r * 0.9, l) * 900; ax += dx / l * q; ay += dy / l * q; }
        for (const c of B) if (c !== b && !c.gone) { const dx = b.x - c.x, dy = b.y - c.y, l = Math.hypot(dx, dy) || 1, g = b.r + c.r + 6 - l; if (g > 0) { ax += dx / l * g * 60; ay += dy / l * g * 60; } }
        b.vx += ax * dt; b.vy += ay * dt; b.x += b.vx * dt; b.y += b.vy * dt; { const lo = Math.min(b.hx, b.r + 7), hi = Math.max(b.hx, S.W - b.r - 7); if (b.x < lo || b.x > hi) { b.x = clamp(b.x, lo, hi); b.vx *= -0.35; } } /* they bounce off the edge of the window */ b.hot += ((b.on && rest ? 1 : 0) - b.hot) * (1 - Math.exp(-dt * 12)); const burst = b.gone ? clamp(1 - b.gone / 0.09) : 1, k = e * (1 + b.hot * 0.07) * (b.gone ? 1.14 : 1), y = b.y + (1 - smooth(0, 1, b.born)) * S.H * 0.34, v = burst * smooth(0, 0.25, b.born) * smooth(0.36, 0.7, d);
        if (v > 0.004) D.items.push({ kind: "air", x: b.x, y, d: d * 0.995, r: b.r * k, v, hot: b.hot, s: b.i * 3.1, sharp: rest });
        const vis = b.gone ? 0 : +(v * smooth(0.55, 0.95, b.born)).toFixed(3); if (b.vis !== vis) { b.vis = vis; b.el.style.opacity = vis; } b.el.style.transform = `translate(${(b.x - b.r).toFixed(1)}px,${(y - b.r).toFixed(1)}px) scale(${k.toFixed(3)})`;
      }
    }

    /* small air: what is left of a burst bubble, and the trail behind the hand */
    let lx = 0, ly = 0, trail = 0, hand = 0;
    function air(dt) {
      for (let i = crumbs.length - 1; i >= 0; i--) { const c = crumbs[i]; c.age += dt; if (c.age > c.life) { crumbs.splice(i, 1); continue; } const f = Math.exp(-dt * 2.6); c.vx *= f; c.vy = c.vy * f - 46 * dt; c.x += (c.vx + Math.sin(c.age * 7 + c.s) * 8) * dt; c.y += c.vy * dt; c.v = smooth(0, 0.08, c.age) * (1 - smooth(c.life * 0.6, c.life, c.age)); D.items.push(c); }
      const P = drop.ptr, on = P.mouse && time - P.seen < 6 && !P.over && D.full && !W.leaving && !B.some((b) => b.on) && !W.list.some((w) => w.on); hand += ((on ? 1 : 0) - hand) * (1 - Math.exp(-dt * 10)); if (hand < 0.02) { lx = P.x; ly = P.y; return; } const v = Math.hypot(P.x - lx, P.y - ly); trail += v; lx = P.x; ly = P.y;
      if (trail > 70 && crumbs.length < 26) { trail = 0; crumbs.push({ kind: "air", x: S.camX + (P.x - S.camX) * 0.95 + (Math.random() - 0.5) * 10, y: S.camY + (P.y - S.camY) * 0.95 + 4, vx: (Math.random() - 0.5) * 30, vy: -18, r: 1.8 + Math.random() * 3.6, age: 0, life: 1.1 + Math.random() * 0.8, d: 0.95, v: 1, s: Math.random() * 9 }); }
      D.items.push({ kind: "air", x: S.camX + (P.x - S.camX) * 0.94, y: S.camY + (P.y - S.camY) * 0.94, d: 0.94, r: 12 * hand, v: hand, s: 1, sharp: true });
    }

    /* what else the resin has kept: cracks, signs of code, small bubbles. They stand still, you fly by. After RANGE the same ones come again, somewhere else */
    const RANGE = 2.9, THINGS = []; for (let i = 0; i < 46; i++) THINGS.push({ kind: i < 10 ? "spangle" : i < 30 ? "fossil" : "air", n: i, z: (i * 0.618034 % 1) * RANGE });
    function scatter(go, face) {
      const C = D.calm, few = narrow() ? 0.62 : 1;
      for (const q of THINGS) {
        const p = q.z - go, c = Math.floor(p / RANGE), d = p - c * RANGE + 0.12, i = q.n, a = rnd(i, c * 5 + 1), b = rnd(i, c * 5 + 2), e = rnd(i, c * 5 + 3), g = rnd(i, c * 5 + 4); if (g > few) continue;
        const small = narrow() ? 0.62 : 1; q.r = (q.kind === "spangle" ? 52 + e * 120 : q.kind === "fossil" ? 34 + e * 50 : 4 + e * e * 22) * small;
        q.x = S.W * (0.5 + (a - 0.5) * 2.5); q.y = S.H * (0.5 + (b - 0.5) * 2.2); q.d = d; q.s = e * 6.28; q.a = (g - 0.5) * 3.0; let v = smooth(0.14, 0.42, d) * (1 - smooth(2.1, 2.9, d));
        const X = S.camX + (q.x - S.camX) / d, Y = S.camY + (q.y - S.camY) / d; if (C.k > 0.02) { const m = Math.max(Math.abs(X - C.x) - C.w, Math.abs(Y - C.y) - C.h); v *= 1 - C.k * smooth(170, -10, m) * 0.96; } if (face && d < face.d + 0.06) v *= smooth(0.70, 1.15, Math.hypot((X - face.x) / face.r, (Y - face.y + face.r * 0.12) / face.r / 1.15) - q.r / d / face.r); // nothing lies over the face
        if (q.kind === "spangle") { q.f = 0.22 + 0.70 * rnd(i, c * 5 + 6); q.v = v * 0.85; } else if (q.kind === "fossil") { q.i = (i * 7 + c * 3 + 160) % 16; q.v = v * 0.88; } else { q.y -= ((time * (5 + e * 9)) % 60) - 30; q.v = v; } if (q.v > 0.004) D.items.push(q);
      }
    }

    /* ---------- the thread and its worlds ---------- */
    let u = 0, now = -1; const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const AMBER = [1, 0.50, 0.10], tint = (j) => { const i = Math.floor(j), a = i < 0 ? AMBER : W.list[i].glow, b = (W.list[i + 1] || W.list[N - 1]).glow, t = smooth(0.25, 0.75, j - i); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
    const node = (i) => { if (i < 0) return i === -1 ? { x: box.x, y: S.H * 1.02 } : { x: box.x + S.W * 0.3, y: S.H * 1.5 }; const s = spots[Math.min(i, N - 1)]; return i < N ? s : { x: S.W / 2, y: S.H * (0.5 + 1.25 * (narrow() ? 0.30 : 0.44) * (i - N + 1)) }; };
    function pathStep(dt, d) { // d: how far the first moment would be if you had not moved along the thread yet
      const pr = flight.within(p0), g = pr * (N - 1), b = Math.min(Math.floor(g), N - 2), t = g - b, goal = b + smooth(0.26, 0.74, t); u = d > 1.6 && flight.state.i < p0.i ? 0 : u + (goal - u) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - u) < 0.0004) u = goal; flight.settle(p0, t > 0.26 && t < 0.74 ? (b + Math.round(t)) / (N - 1) : null);
      const high = narrow() ? 0.30 : 0.44, lift = (q) => (1 - q) * S.H * high, L = [], balls = spots.map((s, i) => { const q = d + (i - u) * GAP; return { x: S.camX + (s.x - S.camX) / q, y: S.camY + (s.y + lift(q) - S.camY) / q, r: q > 0.13 ? Rb / q : 0 }; }), out = (X, Y, i) => { const b = balls[i]; return b && b.r ? smooth(0.90, 1.04, Math.hypot(X - b.x, Y - b.y) / b.r) : 1; }, b0 = Math.floor(u), foot = spline(node(b0 - 1).x, node(b0).x, node(b0 + 1).x, node(b0 + 2).x, u - b0); if (d < 2.7) for (let j = Math.min(N - 1 + 0.94 * smooth(N - 1.9, N - 1.1, u), u + (2.9 - d) / GAP + 0.6), e = Math.max(-1.75, u - (d - 0.13) / GAP); j >= e; j -= 0.035) { const i = Math.floor(j), t = j - i, [A, C, F, H] = [node(i - 1), node(i), node(i + 1), node(i + 2)], q = d + (j - u) * GAP; if (q < 0.13 || q > 3.4) continue; const n = d > 0.05 ? Math.min(1, q / d) : 1, x = foot + (spline(A.x, C.x, F.x, H.x, t) - foot) * n * n, y = spline(A.y, C.y, F.y, H.y, t) + lift(q), K = D.calm, X = S.camX + (x - S.camX) / q, Y = S.camY + (y - S.camY) / q, m = Math.max(Math.abs(X - K.x) - K.w, Math.abs(Y - K.y) - K.h); L.push([x, y, q, smooth(0.13, 0.42, q) * (1 - smooth(1.9, 3.2, q)) * (1 - K.k * smooth(26, -22, m) * 0.74) * out(X, Y, i) * out(X, Y, i + 1), tint(j)]); } /* it is dimmer behind the words */
      D.thread = L.length > 1 ? { list: L, d: d + (Math.round(u) - u) * GAP + 0.001 } : null; const k = d < 1.7 ? Math.round(u) : -1; if (k !== now) { now = k; lis.forEach((e, i) => e.setAttribute("aria-current", i === k ? "step" : "false")); if (k >= 0 && flight.state.i === p0.i) chime("bead", k, spots[k].x / S.W); }
      const L0 = W.leaving; W.step(dt, k >= 0 && flight.state.i === p0.i && Math.abs(u - k) < 0.07 ? k : -1, u, d);
      lis.forEach((e, i) => {
        const q = d + (i - u) * GAP, s = spots[i], v = q > 0.3 && q < 2 ? smooth(0.52, 0.84, q) * (1 - smooth(1.18, 1.62, q)) : 0, vis = v < 0.01 ? 0 : +v.toFixed(3); if (e.vis !== vis) { e.vis = vis; e.style.opacity = vis; }
        if (vis) { const z = 1 / q, still = Math.abs(z - 1) < 1e-4; e.style.transform = still ? "" : `matrix(${z.toFixed(5)},0,0,${z.toFixed(5)},${((s.L - S.camX) * (z - 1)).toFixed(2)},${((s.T - S.camY) * (z - 1) + lift(q) * z).toFixed(2)})`; }
        if (q > 0.16 && q < 3.3) { const w = W.list[i], y = s.y + lift(q) + (w.wet ? Math.sin(time * 1.3) * 6 : 0), gone = L0 && L0.i === i; D.items.push({ kind: "globe", w, i, x: s.x, y, d: gone ? 0.13 : q, r: Rb * (1 + 0.045 * w.hot), v: smooth(0.16, 0.44, q) * (1 - smooth(1.9, 3.1, q)), s: i * 2.7, fly: gone ? { ...W.flight({ x: s.x, y }, Rb, S.W, S.H), big: W.big } : null }); }
      });
    }

    /* ---------- every frame ---------- */
    function step(dt, t) {
      time = t; const P = flight.pos, x = P - app.stop.i, st = flight.state, y = x - (p0.i - app.stop.i), inn = x >= T1 && y < Y1; sprayStep(dt); D.items.length = 0; D.thread = null; D.mask = null; D.hole = D.exit = S.bulb = null; if (iced !== !!W.leaving) { iced = !iced; flight.frozen = iced; } /* on the way into another style nothing scrolls */ if (!W.asked && flight.awake && P > app.stop.i - 1.6) W.load(false, Math.round(flight.within(p0) * (N - 1)));
      if (x > T0 && x < T1) ballStep(dt, x); else { if (ball && !inn) { drop.m.z = Math.min(drop.m.z, S.camZ * 0.5); } ball = null; S.orb = null; if (inn && gone >= Y1 && dive.onIn) dive.onIn(); if (inn && S.phone) app.quit(); if (inn) exitStep(y, dive.end); D.full = inn && !D.hole; S.deep = inn ? D : null; }
      if (gone >= 0 && gone < Y0 && y >= Y0 && y < Y1) chime("surface", 0, 0.5); if (gone >= Y0 && gone < Y1 && y >= Y1) { splash(); chime("splash", 0, 0.5); if (dive.onOut) dive.onOut(); } if (gone >= Y1 && y < Y1 && y > 0) chime("dive", 0, 0.5); gone = y;
      S.inside = inn; was = x; const rush = (x > T0 && x < T1 + 0.05) || (y > Y0 - 0.02 && y < Y1 + 0.10); if (rush !== pushed) { pushed = rush; E.rush(rush); } const amid = x > mix(T0, T1, 0.66) && y < mix(Y0, Y1, 0.80); if (html.classList.contains("is-inside") !== amid) { html.classList.toggle("is-inside", amid); chime("under", amid ? 1 : 0, 0.5); }
      if (!S.deep) { if (B[0].vis) bubbles(dt, 9); W.step(dt, -1, 0, 9); return; }
      const dA = wA.h / S.camZ, dP = wP.h / S.camZ, C = D.calm; D.dt = dt; D.time = t; D.sun[0] = S.W * (0.03 + 0.10 * S.mx); D.sun[1] = S.H * (-0.20 + 0.08 * S.my);
      if (dP < 3.3 && wP.on) pathStep(dt, dP); else { u = 0; now = -1; W.step(dt, -1, 0, 9); } D.go = S.fly / S.camZ + u * GAP;
      dive.end = flight.state.i === p0.i ? smooth(N - 1.7, N - 1, u) : 0; const kA = wA.on ? smooth(2.3, 1.15, dA) * smooth(0.30, 0.80, dA) : 0, cur = clamp(Math.round(u), 0, N - 1), kP = dP < 2.3 ? smooth(2.1, 1.1, dP) * (1 - smooth(0.12, 0.46, Math.abs(u - cur))) : 0, T = kA >= kP ? words : spots[cur].text, z = kA >= kP ? 1 / Math.max(dA, 0.3) : 1; C.k = Math.max(kA, kP); C.x = S.camX + (T.x - S.camX) * z; C.y = S.camY + (T.y - S.camY) * z; C.w = T.w * z; C.h = T.h * z;
      const face = wA.on && dA > 0.2 && dA < 3.6 ? { x: S.camX + (box.x - S.camX) / dA, y: S.camY + (box.y - S.camY) / dA, r: box.r / dA, d: dA + 0.12 } : null; scatter(D.go, face);
      if (face) D.items.push({ kind: "me", x: box.x, y: box.y, d: dA + 0.02, r: box.r, v: smooth(0.24, 0.60, dA), haze: 0.62 * smooth(1.25, 3.2, dA) }); if (wA.on) bubbles(dt, dA); else bubbles(dt, 9); air(dt);
      { const M = drop.ptr.mouse, X = M ? drop.ptr.x : S.W * (0.5 + 0.4 * Math.sin(t * 0.33)), Y = M ? drop.ptr.y : S.H * 0.3, l = Math.max(1, Math.hypot(X - box.x, Y - box.y) / (box.r * 0.9)); D.hand[0] = mix(-0.62, (X - box.x) / (box.r * 0.9) / l, 0.62); D.hand[1] = mix(-0.62, (Y - box.y) / (box.r * 0.9) / l, 0.45); }
      const s = spots[cur], w = smooth(1.7, 0.6, dA) && wA.on ? smooth(0.95, 0.35, dA) : 1, fx = face ? face.x : S.W / 2, fy = face ? face.y - face.r * 0.10 : S.H / 2, cx = S.camX + (s.x - S.camX), cy = s.y; D.core[0] += (mix(fx, cx, w) - D.core[0]) * (x < 0.9 ? 1 : 1 - Math.exp(-dt * 5)); D.core[1] += (mix(fy, cy, w) - D.core[1]) * (x < 0.9 ? 1 : 1 - Math.exp(-dt * 5)); D.core[2] = mix(face ? Math.max(face.r * 1.15, S.H * 0.20) : S.H * 0.5, S.H * 0.40, w); D.core[3] = 1;
    }

    /* ---------- pictures: the portrait, signs of code ---------- */
    async function load(again) {
      if (again) { if (pics) give(); W.load(true); return; } const im = async (f) => createImageBitmap(await (await fetch(`shots/${f}.webp`)).blob()), rest = () => new Promise((r) => setTimeout(r, 4));
      try {
        await document.fonts.load('800 60px "JetBrains Mono"', "a{").catch(() => {}); const signs = art(8, 2, 128, (c, i) => { const s = SIGNS[i]; c.font = `800 ${Math.min(92, 150 / s.length)}px "JetBrains Mono", monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 0, 4); }); await rest();
        const [a, b] = await Promise.all([im("me-t"), im("me-n")]), n = a.width, k = b.height, read = (src, w, h, sx, sw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(src, sx, 0, sw, src.height, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
        const t = read(a, n, n, 0, n); await rest(); const gx = read(b, n, n, 0, k), gy = read(b, n, n, k, k), mk = read(b, n, n, k * 3, k); await rest(); const z = read(b, k, k, k * 2, k), zm = read(b, k, k, k * 3, k), A = new Uint8Array(n * n * 4), M = new Uint8Array(k * k * 4), q = 3.2 / 255 / 2 * n / 1000;
        for (let y = 0; y < n; y++) { if (y % 220 === 219) await rest(); for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, l = x ? o - 4 : o, r = x < n - 1 ? o + 4 : o, up = y ? o - n * 4 : o, dn = y < n - 1 ? o + n * 4 : o, X = -((gx[o] / 255 - 0.5) * 6 + (t[r] - t[l]) * q), Y = -((gy[o] / 255 - 0.5) * 6 + (t[dn] - t[up]) * q), e = 1 / Math.sqrt(X * X + Y * Y + 1); A[o] = t[o]; A[o + 1] = (X * e * 0.5 + 0.5) * 255; A[o + 2] = (Y * e * 0.5 + 0.5) * 255; A[o + 3] = mk[o]; } }
        for (let i = 0; i < k * k; i++) { M[i * 4] = z[i * 4]; M[i * 4 + 1] = zm[i * 4]; M[i * 4 + 3] = 255; } pics = { signs, A, n, M, k }; give();
      } catch (e) { console.warn("glass portrait", e); }
    }
    const give = () => { deep.art(pics.signs); deep.face(pics.A, pics.n, pics.M, pics.k); };
    /* a sheet of small pictures: red = the lines, green = their glow */
    function art(nx, ny, s, f) {
      const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, a = mk(nx * s, ny * s), c = a.getContext("2d"); c.fillStyle = c.strokeStyle = "#fff"; c.lineCap = c.lineJoin = "round"; for (let i = 0; i < nx * ny; i++) { c.save(); c.translate((i % nx + 0.5) * s, (Math.floor(i / nx) + 0.5) * s); c.scale(s / 256, s / 256); if (s === 128) c.scale(2, 2); f(c, i); c.restore(); }
      const b = mk(nx * 14, ny * 14), g = mk(a.width, a.height), k = g.getContext("2d"); b.getContext("2d").drawImage(a, 0, 0, b.width, b.height); const tint = (src, col) => { const t = mk(a.width, a.height), q = t.getContext("2d"); q.drawImage(src, 0, 0, a.width, a.height); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, a.width, a.height); return t; }; k.fillStyle = "#000"; k.fillRect(0, 0, g.width, g.height); k.globalCompositeOperation = "lighter"; k.drawImage(tint(a, "#f00"), 0, 0); k.drawImage(tint(b, "#0f0"), 0, 0); return g;
    }
    /* back to the plain page: nothing of the flight stays on the words. Gives the bubble you were at */
    function plain() { const i = flight.state.near === p0.i ? clamp(Math.round(u), 0, N - 1) : -1; lis.forEach((e) => { e.vis = null; e.style.transform = e.style.opacity = ""; }); B.forEach((b) => { b.vis = null; b.set = false; b.gone = 0; b.el.style.cssText = ""; }); if (html.classList.contains("is-inside")) { html.classList.remove("is-inside"); chime("under", 0, 0.5); } S.orb = S.deep = S.bulb = S.spray = ball = null; spray.length = 0; gone = -1; S.inside = false; if (told < 0) tell(-1, true); return lis[i]; }

    if (E) { W.put = (i, im) => deep.world(i, im); W.putBig = (im) => deep.big(im); W.canFly = (i) => S.inside && i === now; }
    const dive = { worlds: W, texts, layout, step, load, plain, build: () => deep.build(), warm: () => deep.warm(), on() {}, pop, B, get inside() { return S.inside; }, get u() { return u; }, D, stop: a0, path: p0, onOut: null, onIn: null, end: 0, T0, T1, Y0, Y1 }; return dive; // onOut, onIn: you have just left the amber, or it has closed over you again; end: how near you stand to the end of the thread
  };
})();
