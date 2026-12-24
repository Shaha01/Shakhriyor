/* ==========================================================
   НАСКВОЗЬ · kana
   Kanatabi stands on the end wall of the hall. The drop is cast into a glass phone, and the phone gives a tiny lesson:
   four signs, か な た び, together the name of the app. A right answer sends the glass sign flying out of the phone,
   it turns in the air, lands in its mould in the wall and fills it with amber.
   The phone and the signs are drawn by the engine (shaders.js: PHONE, SIGN), the screen of the phone is drawn here.
   Real buttons lie under the glass, so the lesson works with a keyboard, a screen reader and without 3D as well.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, { clamp, mix, smooth } = G.util, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  K.addStrings({
    ru: { "k.lesson": "Мини-урок: собери название", "k.ask": "Как читается?", "k.done": "Название собрано", "k.again": "Ещё раз" },
    en: { "k.lesson": "Mini lesson: spell the name", "k.ask": "How does it read?", "k.done": "You spelled the name", "k.again": "Once more" },
    uz: { "k.lesson": "Mini-dars: nomni yig'ing", "k.ask": "Qanday o'qiladi?", "k.done": "Nom yig'ildi", "k.again": "Yana bir bor" },
  });
  /* sign, how it reads (Russian, Latin), three wrong answers */
  const SIGNS = [["か", "ка", "ka", [["са", "sa"], ["та", "ta"], ["ха", "ha"]]], ["な", "на", "na", [["ма", "ma"], ["ра", "ra"], ["ва", "wa"]]], ["た", "та", "ta", [["са", "sa"], ["ка", "ka"], ["ха", "ha"]]], ["び", "би", "bi", [["пи", "pi"], ["хи", "hi"], ["ри", "ri"]]]];
  const TITLE = "Kanatabi", KANA = SIGNS.map((s) => s[0]).join(""), FIRST = TITLE.length;
  const back = (t, s = 1.5) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2), inOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;

  window.GLASS.createKana = function (X) {
    const { E, drop, flight, chime, narrow } = X, S = E && E.S, html = document.documentElement, sec = $("#app"), h2 = $("#appTitle"), box = $("#phone"), signEl = $(".phone__sign", box), askEl = $(".phone__ask", box), optsEl = $(".phone__opts", box), solid = () => !!E && html.classList.contains("is-gl");
    h2.innerHTML = `<span data-row aria-hidden="true">${TITLE}<i></i></span><span data-row class="kana" lang="ja" aria-hidden="true">${KANA}<i></i></span>`;
    optsEl.innerHTML = "<button type=\"button\"></button>".repeat(4); const btns = $$("button", optsEl);

    let k = 0, on = 0, born = 0, hop = 0, pourOut = false; const spin = { y: 0, x: 0, vy: 0, vx: 0, ty: 0, tx: 0 }; // k: 0 = drop, 1 = phone; on: how bright its screen is; born: the waiting sign has come out of it; hop: the letters of the name jump

    /* ---------- the lesson itself, the same with and without 3D ---------- */
    const read = (s) => s[K.lang() === "ru" ? 0 : 1]; let n = 0, opts = [], done = false, wait = 0, hover = -1, mark = null, dirty = true; const got = [false, false, false, false];
    const mix4 = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function ask(i) { n = i; done = false; mark = null; const s = SIGNS[i]; opts = mix4([{ t: [s[1], s[2]], ok: true }, ...s[3].map((t) => ({ t, ok: false }))]); label(); }
    function label() {
      const s = SIGNS[n]; signEl.textContent = done ? KANA : s[0]; askEl.textContent = K.t(done ? "k.done" : "k.ask"); box.classList.toggle("is-done", done);
      btns.forEach((b, i) => { b.hidden = done && i > 0; b.disabled = false; b.className = ""; b.textContent = done ? K.t("k.again") : opts[i] ? read(opts[i].t) : ""; }); $$(".kana", h2).forEach((e) => e.classList.toggle("is-got", got.every(Boolean))); dirty = true;
    }
    function answer(k) {
      if (wait > 0 || !btns[k] || btns[k].disabled) return; if (done) return again();
      const o = opts[k], x = E ? S.phone ? S.phone.x / S.W : 0.5 : 0.5; mark = { k, ok: o.ok, t: 0 }; dirty = true;
      if (!o.ok) { btns[k].disabled = true; btns[k].className = "is-wrong"; spin.vy += (k % 2 ? 1 : -1) * 5.5; spin.vx -= 2; chime("wrong", 0, x); return; }
      btns[k].className = "is-right"; got[n] = true; chime("right", n, x); say(SIGNS[n][0]); if (solid() && S.phone) send(n); wait = 0.85;
    }
    function next() { if (got.every(Boolean)) { done = true; mark = null; label(); chime("chord", 0, 0.5); if (solid()) hop = 0.001; } else { ask(got.indexOf(false)); born = 0; } }
    function again() { got.fill(false); ask(0); born = 0; pourOut = true; if (E) chime("drain", 0, 0.3); }
    /* a Japanese voice, if this computer has one */
    function say(t) { try { const v = K.sfx.on !== false && localStorage.getItem("sfx") !== "off" && speechSynthesis.getVoices().find((q) => /^ja/i.test(q.lang)); if (!v) return; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 0.9; u.volume = 0.8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* silence is fine too */ } }
    btns.forEach((b, i) => { b.addEventListener("click", () => answer(i)); for (const [e, v] of [["pointerenter", i], ["focus", i], ["pointerleave", -1], ["blur", -1]]) b.addEventListener(e, () => { if (v < 0 && hover !== i) return; hover = v; dirty = true; }); });
    if (!E) { ask(0); setInterval(() => { if (wait > 0 && (wait -= 0.1) <= 0) next(); }, 100); return { texts: label, layout() {}, step() {}, on() {}, load() {}, sec }; }

    /* ---------- the wall and its stop ---------- */
    const w = E.wall("app", { T: 20, end: true }), N0 = { w: 0, h: 0 }; let N = null, M = null, sig = "", rect = { x: 0, y: 0, w: 300, h: 610 }, tall = 20, dig = 18, here = false, hurry = false, now = 0;
    const far = 60, drain = new Float32Array(w.heights.length).fill(far), fill = [0, 0, 0, 0], air = [], MELT = {};
    const home = () => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
    const stop = flight.add({ id: "app", el: sec, wall: w, dwell: 0.42, size: 0.86, door: { x: 0, y: 0 }, lift: () => 40, path: () => ({ ...home(), k: 60, c: 14 }), open() {} });

    function layout(collect) {
      const wide = $(".app__words", sec).clientWidth || S.W - 36, [a] = $$("[data-row]", h2); h2.style.fontSize = "100px"; const q = Math.min(100 * wide / a.offsetWidth * 0.985, S.H * (narrow() ? (S.H < 700 ? 0.086 : 0.100) : 0.215)); h2.style.fontSize = q.toFixed(1) + "px";
      laid = box.style.transform = ""; const p = box.getBoundingClientRect(), t = h2.getBoundingClientRect(); rect = { x: p.left, y: p.top, w: p.width, h: p.height }; w.at = { x: t.left, y: t.top }; Object.assign(stop.door, { x: S.W / 2, y: S.H / 2 });
      marks = new Map($$(".app__sub,.app__text,.btn", sec).map((e) => [e, e.getBoundingClientRect()])); canvas(); collect(sec, w); dirty = true;
      const m = G.measureName(h2), s = [m.size.toFixed(1), m.w.toFixed(0), m.h.toFixed(0)].join(), my = ++job; if (s === sig) { ink(); return Promise.resolve(); }
      return G.buildName(m, 1500).then((r) => { if (my !== job) return; sig = s; N = r; M = m; tall = clamp(N.size * 0.20, 10, 34); dig = clamp(N.size * 0.17, 9, 26); set(1); E.setName(w, N, w.at); drop.setDots(w, N.dots.map((d) => ({ x: d.x, y: d.y, r: d.r * 1.03 }))); ink(); });
    }
    let job = 0, marks = new Map();
    const set = (v) => { for (let i = 0; i < w.heights.length; i++) w.heights[i] = i < FIRST ? tall * v : -dig; w.T = tall * v; };
    /* what a sign looks like as a body: its box in the relief, half thickness, roundness */
    const body = (i) => { const L = N.letters[FIRST + i], f = L.y1 - L.y0; return { id: FIRST + i, cx: w.at.x + (L.x0 + L.x1) / 2, cy: w.at.y + (L.y0 + L.y1) / 2, w: (L.x1 - L.x0) / 2 + 3, h: f / 2 + 3, t: Math.max(3, f * 0.088) }; };

    /* ---------- the inner drawing of the wall ---------- */
    const cvI = document.createElement("canvas"), code = [answer, next, ask].join(" ");
    /* where every stroke of a sign begins, in parts of its box: this is how kana is taught */
    const ORDER = [[[0.02, 0.30], [0.36, 0.0], [0.80, 0.20]], [[0.02, 0.22], [0.34, 0.0], [0.72, 0.14], [0.60, 0.42]], [[0.24, 0.02], [0.96, 0.20]], [[0.02, 0.10], [0.80, 0.04], [0.94, 0.0]]];
    function strokes(c) {
      const r = clamp(N.size * 0.062, 6, 10), low = w.at.y + Math.max(...N.letters.slice(FIRST).map((l) => l.y1)); c.textAlign = "center";
      SIGNS.forEach((s, i) => {
        const L = N.letters[FIRST + i], x = w.at.x + L.x0, y = w.at.y + L.y0, a = L.x1 - L.x0, b = L.y1 - L.y0; c.font = G.mono(r * 1.35, 700);
        ORDER[i].forEach(([u, v], k) => { const X = x + u * a - r * 0.9, Y = y + v * b - r * 0.9; c.fillStyle = "rgb(0,235,0)"; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillText(String(k + 1), X, Y + r * 0.48); c.globalCompositeOperation = "lighter"; });
        c.fillStyle = "rgb(0,200,0)"; c.font = G.mono(r * 1.25, 500); c.fillText(`U+${s[0].codePointAt(0).toString(16).toUpperCase()} ${s[2]}`, x + a / 2, low + r * 2.6);
      }); c.textAlign = "left";
    }
    function ink() {
      if (!N) return; const W = S.W, H = S.H, q = Math.min(1.5, 2400 / Math.max(W, H)), c = cvI.getContext("2d", { alpha: false }), pen = G.pen(c); cvI.width = Math.round(W * q); cvI.height = Math.round(H * q); c.setTransform(q, 0, 0, q, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.globalCompositeOperation = "lighter";
      pen.grid(W, H, Math.max(24, Math.round(W / 36)), 0, 56); pen.letters(M, N, w.at.x, w.at.y, (i) => i < FIRST ? code : "", clamp(N.size * 0.068, 6.5, 11)); strokes(c); c.globalCompositeOperation = "source-over";
      marks.forEach((r, e) => { if (!r.width) return; if (e.matches(".btn")) return pen.label(e, "btn", 0, 0, r); pen.outline(r.left - 9, r.top - 5, r.width + 18, r.height + 10, 6, 170); pen.tag(`{{ t("${e.dataset.i18n}") }}`, r.left - 9, r.top - 5, 9.5); }); E.setInk(w, cvI, { x: 0, y: 0, w: W, h: H });
    }

    /* ---------- the screen of the phone: red = warm, green = words, blue = hot ---------- */
    const cv = document.createElement("canvas"), c = cv.getContext("2d", { alpha: false }); let kx = 2, inset = 9, W = 280, H = 590, spots = [];
    function canvas() { inset = rect.w * 0.034; W = rect.w - inset * 2; H = rect.h - inset * 2; kx = Math.min(S.dpr * 1.5, 1100 / H); cv.width = Math.round(W * kx); cv.height = Math.round(H * kx); const o = btns.map((b) => { const r = b.getBoundingClientRect(); return { x: r.left - rect.x - inset, y: r.top - rect.y - inset, w: r.width, h: r.height }; }); if (o[0].w) spots = o; }
    const col = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`, font = (s, v = 600) => `${v} ${s.toFixed(1)}px "Onest", sans-serif`;
    function screen() {
      const u = W / 280, X0 = W * 0.085, wide = W - X0 * 2; c.setTransform(kx, 0, 0, kx, 0, 0); c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter"; c.textBaseline = "alphabetic"; c.lineWidth = 1.4 * u;
      c.font = font(13.5 * u, 600); c.textAlign = "left"; c.fillStyle = col(0, 235, 0); c.fillText(K.t("app.mock.lesson"), X0, 33 * u); c.textAlign = "right"; c.fillStyle = col(0, 150, 0); const sum = got.filter(Boolean).length; c.fillText(sum + "/4", W - X0, 33 * u);
      for (let i = 0; i < 4; i++) { const g = 6 * u, a = (wide - g * 3) / 4; c.fillStyle = got[i] ? col(70, 0, 190) : col(0, 62, 0); c.beginPath(); c.roundRect(X0 + i * (a + g), 46 * u, a, 4.5 * u, 3); c.fill(); }
      const q = pad(), r = q.s / 2; if (!done) { c.strokeStyle = col(105, 0, 0); c.setLineDash([5 * u, 5 * u]); c.beginPath(); c.moveTo(q.x - r, q.y); c.lineTo(q.x + r, q.y); c.moveTo(q.x, q.y - r); c.lineTo(q.x, q.y + r); c.stroke(); c.setLineDash([]); } c.strokeStyle = col(150, 0, 0); c.beginPath(); c.roundRect(q.x - r, q.y - r, q.s, q.s, 14 * u); c.stroke(); // the paper every kana is learnt on
      { const e = done ? 0.9 : smooth(0.2, 0.8, born), g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 1.15); g.addColorStop(0, col(80 * e, 0, 34 * e)); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, q.y - r * 1.2, W, r * 2.4); }
      c.textAlign = "center"; c.font = font(14.5 * u, 550); c.fillStyle = col(0, 200, 0);
      if (done) { c.font = `800 ${(46 * u).toFixed(1)}px "M PLUS 1p", sans-serif`; c.fillStyle = col(120, 0, 150); c.fillText(KANA, W / 2, q.y + 6 * u); c.font = font(15 * u, 650); c.fillStyle = col(0, 245, 0); c.fillText("Kanatabi", W / 2, q.y + 34 * u); c.font = font(14.5 * u, 550); c.fillStyle = col(0, 200, 0); }
      c.fillText(K.t(done ? "k.done" : "k.ask"), W / 2, (spots[0] ? spots[0].y : H * 0.68) - 15 * u);
      spots.forEach((s, i) => {
        if (done && i) return; const wd = done ? wide : s.w, x = done ? X0 : s.x, m = mark && mark.k === i ? mark : null, off = btns[i].disabled, yes = m && m.ok ? 1 : 0, f = m && !off ? 1 : hover === i ? 0.42 : 0; c.beginPath(); c.roundRect(x + 1, s.y + 1, wd - 2, s.h - 2, Math.min(s.h * 0.34, 17 * u));
        c.fillStyle = off ? col(26, 0, 0) : col(44 + 60 * f, 0, yes ? 20 : 34 * f); c.fill(); c.lineWidth = (yes ? 3 : 1.4) * u; c.strokeStyle = off ? col(0, 40, 0) : col(60 * f, 128 + 127 * (yes || f * 0.5), 120 * yes); c.stroke(); c.lineWidth = 1.4 * u;
        c.font = font(Math.min(s.h * 0.42, 23 * u), 700); c.fillStyle = off ? col(70, 0, 0) : col(0, 255, 0); c.fillText(done ? K.t("k.again") : opts[i] ? read(opts[i].t) : "", x + wd / 2, s.y + s.h / 2 + Math.min(s.h * 0.42, 23 * u) * 0.35); });
      c.fillStyle = col(0, 90, 0); c.beginPath(); c.roundRect(W / 2 - 42 * u, H - 13 * u, 84 * u, 4 * u, 2); c.fill(); E.setLive(cv);
    }
    const pad = () => { const u = W / 280, top = 62 * u, low = (spots[0] ? spots[0].y : H * 0.68) - 36 * u, s = Math.min(W * 0.80, low - top - 10 * u); return { x: W / 2, y: (top + low) / 2 + 3 * u, s }; }; // where the sign floats

    /* ---------- the drop becomes the phone and back ---------- */
    function shape(dt) {
      const at = home(), near = here && drop.whole && !S.shards && Math.hypot(drop.m.x - at.x, drop.m.y - at.y) < S.R * 0.6 && N;
      if (!k && near && !drop.busy()) { k = 0.001; hurry = false; spin.y = spin.x = 0; spin.vy = -3.2; spin.vx = 1.4; born = 0; if (!opts.length) ask(0); dirty = true; chime("cast", 0, at.x / S.W); from = { x: drop.m.x, y: drop.m.y, z: drop.m.z }; }
      if (!k) return; k = here ? Math.min(1, k + dt / 1.05) : Math.max(0, k - dt / (hurry ? 0.34 : 0.7)); on += ((here && k > 0.72 ? 1 : 0) - on) * (1 - Math.exp(-dt * (here ? 5 : 16)));
      if (k <= 0) { k = on = 0; const p = S.phone; S.phone = null; lay(); S.pool = 0; drop.pool = 0; if (p) { drop.m.x = p.x; drop.m.y = p.y; drop.m.z = p.z; drop.m.r = S.R; } S.live = null; return; }
      const R = S.R, a = back(clamp(k / 0.80), 1.1), b = back(clamp((k - 0.10) / 0.90), 1.35), z = smooth(0.02, 0.62, k), rw = rect.w / 2, rh = rect.h / 2, thick = rect.w * 0.044, bob = Math.sin(now * 0.9) * 5 * k;
      const hw = Math.max(20, mix(R, rw, a)), hh = Math.max(20, mix(R, rh, b)), hz = mix(R * 0.86, thick, z), cr = Math.min(hw, hh, mix(R, rect.w * 0.158, smooth(0.1, 0.8, k)));
      /* it leans with the hand, swings when it is touched and can be turned by dragging */
      const free = held ? 0 : 1; spin.ty = held ? spin.ty : -S.mx * 0.17 + Math.sin(now * 0.52) * 0.035; spin.tx = held ? spin.tx : S.my * 0.12 + Math.cos(now * 0.43) * 0.022; const l = Math.ceil(dt / 0.008), h = dt / l; for (let i = 0; i < l; i++) { spin.vy += ((spin.ty * k - spin.y) * 74 - spin.vy * (free ? 7.5 : 15)) * h; spin.vx += ((spin.tx * k - spin.x) * 74 - spin.vx * (free ? 7.5 : 15)) * h; spin.y += spin.vy * h; spin.x += spin.vx * h; }
      /* on a small screen it lies closer to the wall, so it does not hide the signs */
      const e = here ? smooth(0, 0.5, k) : 1, zz = mix(from.z, (narrow() ? 30 : 118) + thick, smooth(0, 0.8, k)), edge = S.camX + (S.W - 14 - S.camX) * (S.camZ - zz) / S.camZ - rw * 1.03, x = mix(from.x, Math.min(at.x, edge), e), y = mix(from.y, at.y, e) + bob; /* edge: closer to the eye it seems to be further out, but it stays in the window */ S.pool = 1; drop.pool = 1; drop.m.x = x; drop.m.y = y; drop.m.vx = drop.m.vy = 0; if (!here) from = { ...from, z: zz };
      S.phone = { x, y, z: zz, R: E.turn(spin.y, spin.x, -0.012 * k), hw, hh, hz, c: cr, e: Math.min(hz * 0.98, cr, mix(R, thick * 0.86, smooth(0, 0.7, k))), rim: inset, on, swell: 26 * k * (1 - k) * (1 - smooth(0.5, 1, k)), lod: Math.log2(cv.width / Math.max(W, 1)), shade: smooth(0.2, 0.8, k) };
      if (mark) { mark.t += dt; if (mark.t < 0.5) dirty = true; } if (dirty && spots.length) { dirty = false; screen(); } S.live = on > 0.02 ? { wall: w, x: x - W / 2, y: y - H / 2, w: W, h: H } : null; lay();
    }
    /* the places one can press lie exactly over the picture: the browser gets the same projection */
    let laid = "";
    function lay() {
      const p = S.phone; let m = "";
      if (p && here && k > 0.9) { const R = p.R, f = S.camZ, q = (X, Y, Z, V) => { const v = V - Z / f; return [X - S.camX * Z / f - rect.x * v, Y - S.camY * Z / f - rect.y * v, 0, v]; }, a = q(R[0], R[3], R[6], 0), b = q(R[1], R[4], R[7], 0), h = p.hz, t = q(p.x + R[2] * h, p.y + R[5] * h, p.z + R[8] * h, 1); m = `matrix3d(${[...a, ...b, 0, 0, 1, 0, ...t.map((v, i) => v - a[i] * rect.w / 2 - b[i] * rect.h / 2)].map((v) => +v.toFixed(8)).join()})`; }
      if (m !== laid) { laid = m; box.style.transform = m; }
    }
    /* you scroll on: the phone runs back into the drop, and the drop rolls up to the camera */
    function quit() { const p = S.phone; if (p) { Object.assign(drop.m, { x: p.x, y: p.y, z: p.z, r: S.R, vx: 0, vy: 0 }); } k = on = 0; held = null; hurry = false; S.phone = S.signs = S.live = null; lay(); S.pool = drop.pool = 0; air.length = 0; if (born < 0 && !done) born = 0; }
    let from = { x: 0, y: 0, z: 200 }, held = null;
    box.addEventListener("pointerdown", (ev) => { if (!S.phone || ev.target.closest("button") || k < 0.9) return; held = { x: ev.clientX, y: ev.clientY, a: spin.y, b: spin.x }; try { box.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } chime("grab", 0.8, S.phone.x / S.W); });
    box.addEventListener("pointermove", (ev) => { if (!held) return; spin.ty = clamp(held.a + (ev.clientX - held.x) * 0.0062, -1.15, 1.15); spin.tx = clamp(held.b - (ev.clientY - held.y) * 0.0048, -0.7, 0.7); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((e) => box.addEventListener(e, () => { if (held) { held = null; chime("tap", 0, 0.7); } }));

    /* ---------- signs: one waits in front of the screen, the answered ones fly to the wall ---------- */
    const pin = (p, x, y, z) => { const R = p.R; return { x: p.x + R[0] * x + R[1] * y + R[2] * z, y: p.y + R[3] * x + R[4] * y + R[5] * z, z: p.z + R[6] * x + R[7] * y + R[8] * z }; }; // a point of the phone in the space of the page
    function waiting(p) { // the sign of the question
      const b = body(n), q = pad(), e = back(clamp(born), 1.3), size = q.s * 0.60 / (b.h * 2) * mix(0.35, 1, e), up = mix(-6, (narrow() ? 17 : 30) + 4 * Math.sin(now * 1.3), smooth(0, 0.8, born)), a = pin(p, q.x - W / 2, q.y - H / 2, p.hz + up), g = pin(p, q.x - W / 2, q.y - H / 2, p.hz), s = (a.z - g.z) / (S.camZ - g.z), t = 0.72; return { ...b, x: mix(a.x, g.x + (S.camX - g.x) * s, t), y: mix(a.y, g.y + (S.camY - g.y) * s, t), z: a.z, k: size, yaw: spin.y * 1.5 + Math.sin(now * 0.8) * 0.20 + (1 - e) * 2.2, pitch: spin.x * 1.3 + Math.cos(now * 0.66) * 0.10, roll: 0, own: 0.62 };
    }
    const solidSign = (q) => ({ x: q.x, y: q.y, z: q.z, R: E.turn(q.yaw, q.pitch, q.roll), hw: q.w * q.k, hh: q.h * q.k, hz: q.t * q.k, e: q.t * q.k * 0.92, id: q.id, k: q.k, cx: q.cx, cy: q.cy, own: q.own, wall: w, r: q.h * q.k * 0.42 });
    function send(i) { const q = waiting(S.phone); air.push({ i, t: 0, a: q, b: body(i), side: i % 2 ? 1 : -1 }); born = -9; }
    function fly(dt) {
      const list = [];
      for (const f of air) {
        f.t = Math.min(1, f.t + dt / 1.12); const e = inOut(f.t), up = Math.sin(Math.PI * Math.pow(f.t, 0.85)), { a, b } = f; if (f.t >= 0.90 && !f.rang) { f.rang = true; fill[f.i] = 0.001; chime("land", f.i, b.cx / S.W); }
        list.push(solidSign({ ...b, x: mix(a.x, b.cx, e), y: mix(a.y, b.cy, e) - up * S.H * 0.09, z: mix(a.z, 2, e) + up * S.camZ * 0.20, k: mix(a.k, 1, e), t: mix(a.t, Math.min(b.t, dig * 0.45), e), yaw: mix(a.yaw, 0, e) + f.side * Math.PI * 2 * e, pitch: mix(a.pitch, 0, e) + up * 0.55, roll: up * 0.4 * f.side, own: mix(a.own, 0.35, e) }));
      }
      for (let i = air.length - 1; i >= 0; i--) if (air[i].t >= 1 && fill[air[i].i] > 0.35) air.splice(i, 1);
      if (S.phone && !done && on > 0.4 && born > -5) { if (born < 1) { born = Math.min(1, born + dt / 0.75); dirty = true; } list.push(solidSign(waiting(S.phone))); }
      S.signs = list.length ? list : null;
    }

    /* the moulds: filled with amber one by one, emptied again when the lesson starts over */
    function moulds(dt) {
      let any = false; const lights = []; for (let i = 0; i < 4; i++) { const go = got[i] && !air.some((f) => f.i === i && !f.rang) && N; fill[i] = clamp(go ? Math.max(fill[i], 0.001) + dt / 0.55 : pourOut || !got[i] ? fill[i] - dt / 0.5 : fill[i]); drain[FIRST + i] = far * 1.2 * Math.pow(1 - fill[i], 2.2) * 0.8; if (fill[i] > 0) { any = true; const b = body(i), r = b.h * 0.52 * fill[i] * smooth(0.5, 1, S.night); if (r > 1) lights.push({ x: b.cx, y: b.cy, z: 9, r }); } }
      if (pourOut && !any) pourOut = false; const m = S.melt; S.lights = lights.length ? lights : null;
      if (any && w.on && w.h < S.camZ * 3 && w.h > S.camZ * 0.1) { const L = N.letters.slice(FIRST), p = 6; Object.assign(m, { on: 1, wall: w, top: 1.6, bottom: -dig, front: 1e5, far, drain, hot: 0.42 * (1 - S.night), box: [w.at.x + L[0].x0 - p, w.at.y + Math.min(...L.map((l) => l.y0)) - p, w.at.x + L[3].x1 + p, w.at.y + Math.max(...L.map((l) => l.y1)) + p] }); MELT.on = true; S.pour = 0; } else if (MELT.on) { MELT.on = false; m.on = m.hot = 0; m.box = null; }
      if (hop > 0) { hop += dt; for (let i = 0; i < FIRST; i++) { const t = clamp((hop - i * 0.07) / 0.7); w.heights[i] = tall * (1 + 0.85 * Math.sin(Math.PI * t) * (1 - t * 0.4)); } w.T = Math.max(...w.heights); if (hop > 1.4) { hop = 0; set(1); } } // the name in the wall is happy too
    }

    function step(dt, t) {
      now = t; if (wait > 0 && (wait -= dt) <= 0) next(); const st = flight.state, i = stop.i; here = st.i === i && st.rest;
      if (!w.on && !k) { if (S.signs) S.signs = null; if (MELT.on) moulds(dt); S.lights = null; return; } shape(dt); if (N) { fly(dt); moulds(dt); }
    }
    function onFlight(name) { if (name === "leave" && k) { hurry = true; born = -9; held = null; } if (name === "arrive" && here !== undefined && flight.stops[flight.state.i] === stop) { if (born < -5 && !done) born = 0; } }
    ask(0); setInterval(() => { if (!solid() && wait > 0 && (wait -= 0.1) <= 0) next(); }, 100); // the plain page has no frames
    return { texts: label, layout, step, home, quit, on: onFlight, load(again) { if (again) { sig = ""; k = on = 0; S.phone = S.signs = null; } }, sec, stop, wall: w, get k() { return k; }, get rect() { return rect; }, answer, state: () => ({ n, got: got.slice(), done, k, on, fill: fill.slice(), air: air.length, opts }) };
  };
})();
