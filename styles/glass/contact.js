/* ==========================================================
   НАСКВОЗЬ · contact
   Out of the amber, into the white room, to its last wall. The first wall carries the name of the author, this one is for the guest:
   the name is written right into the plaster, letter by letter. The drop is the send button. When a message has gone, the drop runs
   over the moulds, the name sets in amber and is still there on the next visit.
   Checking and sending is KIT.bindForm, the same as in every other style. Letters, molten amber and the button are drawn by the engine
   (shaders.js: LETTERS, MELT, PHONE); real inputs and a real button lie under them, so it all works with a keyboard and without 3D.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, NL = window.GLASS_SL.NL, { clamp, mix, smooth } = G.util, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  K.addStrings({
    ru: { "c.you": "Твоё имя", "c.thanks": "Спасибо", "c.name": "Напиши своё имя прямо на стене" },
    en: { "c.you": "Your name", "c.thanks": "Thank you", "c.name": "Write your name right on the wall" },
    uz: { "c.you": "Ismingiz", "c.thanks": "Rahmat", "c.name": "Ismingizni shu devorga yozing" },
  });
  const LONGEST = 32, HINT = 0.58; // letters of a name that fit; how deep the words "your name" are pressed, 1 = like a real one
  const back = (t, s = 1.5) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  const store = { get() { try { return localStorage.getItem("glassGuest") || ""; } catch (e) { return ""; } }, set(v) { try { localStorage.setItem("glassGuest", v); } catch (e) { /* ignore */ } } };
  const allowed = (t) => Array.from(t.normalize("NFC")).filter((c) => c.length === 1 && /[\p{L}\p{M}\p{N}'’ʻʼ. -]/u.test(c)).join("").replace(/^\s+/, "").replace(/\s{2,}/g, " ").slice(0, LONGEST);
  const SIMPLE = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{N}\s'’ʻʼ.-]*$/u; // scripts whose letters stand apart; in the others a word stays in one piece

  G.createContact = function (X) {
    const { E, drop, flight, chime, narrow, dive } = X, S = E && E.S, html = document.documentElement, sec = $("#contact"), form = $("#msgForm"), line = $(".guest__line", sec), cast = $(".guest__cast", sec), caret = $(".guest__caret", sec);
    const fName = $("#fName"), fReply = $("#fContact"), fText = $("#fMessage"), send = $(".send", sec), say = $("#msgStatus"), solid = () => !!E && html.classList.contains("is-gl");

    /* ---------- what is written on the wall ---------- */
    let amber = false, thanked = false, guest = store.get(); // amber: it has set; thanked: a message without a name has gone, the wall says thank you
    if (guest) { fName.value = guest; amber = true; }
    const typed = () => fName.value.trim(), word = () => typed() ? fName.value : K.t(thanked ? "c.thanks" : "c.you"), real = () => thanked || !!typed();
    let row = null, size = 100;
    function fit() { // the biggest size at which the words fit; the input that lies on top of them has the same one
      row = document.createElement("span"); row.dataset.row = ""; row.append(word(), document.createElement("i")); cast.replaceChildren(row); line.style.setProperty("--gs", "100px");
      size = Math.max(16, Math.min(line.clientHeight / 1.16, 100 * line.clientWidth / (row.offsetWidth + 19))); line.style.setProperty("--gs", size.toFixed(1) + "px"); sec.classList.toggle("is-cast", amber); point();
    }
    function point() { // the caret: a line of amber
      if (!row || !row.isConnected) return; const t = row.firstChild, n = typed() ? Math.min(fName.selectionStart == null ? t.length : fName.selectionStart, t.length) : 0; let x = 0; if (n) { const r = document.createRange(), k = cast.getBoundingClientRect(); r.setStart(t, n - 1); r.setEnd(t, n); x = (r.getBoundingClientRect().right - k.left) / (k.width / cast.offsetWidth || 1); }
      caret.style.setProperty("--cx", x.toFixed(1) + "px"); caret.classList.remove("is-blink"); void caret.offsetWidth; caret.classList.add("is-blink");
    }

    /* the plain page: ordinary words in the same place */
    const plain = () => { fName.placeholder = K.t(thanked ? "c.thanks" : "c.you"); fit(); };
    const act = { busy() {}, failed() {}, edit() {}, carve: plain, sent() { amber = true; plain(); } }; // what the wall does; the engine puts more into it below

    /* ---------- the form: checks and sending are in KIT ---------- */
    const parts = [[fReply, 3], [fText, 5]], filled = () => parts.reduce((q, [e, n]) => q + clamp(e.value.trim().length / n), 0) / 2;
    const levels = () => parts.forEach(([e, n], i) => { const b = e.closest(".groove"), q = clamp(e.value.trim().length / n), full = q >= 1; b.style.setProperty("--lv", q.toFixed(3)); if (full !== b.classList.contains("is-full")) { b.classList.toggle("is-full", full); if (full) chime("level", i, 0.3 + i * 0.2); } if (full) e.setAttribute("aria-invalid", "false"); }); // amber rises in a groove until there is enough written in it
    let fresh = false, was = null, news = [null, null, false]; form.addEventListener("submit", () => { fresh = true; if (!K.env.finePointer && document.activeElement) document.activeElement.blur(); }, true);
    function tell() { const [key, kind, mail] = news; say.className = "msg__say" + (kind ? " is-" + kind : ""); say.textContent = K.t(key || "msg.note"); if (mail) { const a = document.createElement("a"); a.href = "mailto:" + K.links.email; a.textContent = K.links.email; say.append(" ", a); } }
    const alive = K.bindForm(form, (key, kind, mail) => {
      news = [key, kind, mail]; tell(); if (!kind || (kind === was && !fresh)) return; was = kind; fresh = false; // the same news in another language is not news
      if (kind === "busy") { guest = typed(); act.busy(); return; } if (kind === "ok") { thanked = !guest; fName.value = guest; if (guest) store.set(guest); levels(); act.sent(); return; } // KIT has emptied the form, the name stays
      act.failed(); if (key === "msg.err.empty" && K.env.finePointer) { const e = $("[aria-invalid=true]", form); if (e) e.focus(); }
    });
    const edited = () => { const t = allowed(fName.value); if (t !== fName.value) fName.value = t; act.edit(); amber = thanked = false; act.carve(); };
    fName.addEventListener("input", (e) => { if (!e.isComposing) edited(); }); fName.addEventListener("compositionend", edited); [fReply, fText].forEach((e) => e.addEventListener("input", levels));
    document.addEventListener("selectionchange", () => { if (document.activeElement === fName) point(); }); ["focus", "keyup", "click"].forEach((n) => fName.addEventListener(n, point));
    fName.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); fReply.focus(); } }); fReply.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); fText.focus(); } });
    fText.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
    if (!E) return { texts() { plain(); tell(); levels(); }, fit: plain, layout() {}, step() {}, on() {}, load() {}, quit() {}, alive };

    /* ---------- the wall and its stop ---------- */
    const w = E.wall("contact", { T: 0.01, end: true }), SIZE = 0.62, SMALL = 0.30; let rect = { x: 0, y: 0, w: 280, h: 120 }, area = { x: 0, y: 0, w: 900, h: 200 }, here = false, now = 0;
    const home = () => ({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
    /* out of the amber the drop comes from below, close to the eye, and falls into the mould of the button */
    const arc = (t) => { const e = 1 - Math.pow(1 - clamp((t - dive.Y1) / (0.98 - dive.Y1)), 2.1), h = home(), z = mix(S.camZ * 0.60, 0, e), p = E.onPlane(mix(S.W * 0.10, h.x, e), mix(S.H * 1.22, h.y, e) - Math.sin(Math.PI * e) * S.H * 0.24, z); return { x: p.x, y: p.y, z, k: 90, c: 17, top: 6e4 }; };
    const stop = flight.add({ id: "contact", el: sec, wall: w, dwell: 0.30, size: SIZE, door: { x: 0, y: 0 }, lift: () => 0, path: () => way(), arc, open() {} }); stop.dim = () => flight.state.i === dive.path.i ? smooth(0.52, 0.68, flight.state.t) : 1;
    dive.onOut = () => { const p = arc(dive.Y1); drop.place(p.x, p.y); drop.m.z += p.z; }; dive.onIn = () => quit();

    /* ---------- letters are pressed into the plaster while you type. Cutting a relief takes a moment in a side thread, so only the newest word counts ---------- */
    let have = { raw: "", list: [], key: "" }, want = null, next = null, baking = false, dig = 24, N = null, M = null, inkAt = -1, firm = false; const depth = new Float32Array(NL), vel = new Float32Array(NL), late = new Float32Array(NL), rung = new Uint8Array(NL); // firm: the whole word stands in the wall
    function pieces(m, raw, even, hint) { // the engine knows NL letters. A longer name: its beginning becomes one piece, the end you are typing at stays in single letters; even: pieces of the same length, for the amber that runs through them
      const L = m.letters, one = (a, b) => ({ ch: raw.slice(a, b).trimEnd() + (hint ? "\u200b" : ""), x: Math.min(...L.slice(a, b).filter((l) => l.ch !== " ").map((l) => l.x)), y: L[a].y, f: L[a].f, s: L[a].s, ls: (-0.035 * L[a].s).toFixed(2) + "px", a, b }), out = []; // the sign of no width keeps the dots of a hint in the wall: beads are only for real names
      if (!SIMPLE.test(raw)) { let a = 0; for (const p of raw.split(/(\s+)/)) { if (p.trim() && out.length < NL) out.push(one(a, a + p.length)); a += p.length; } return out; }
      const idx = [...raw].map((c, i) => i).filter((i) => raw[i] !== " "), n = idx.length; if (n <= NL) return idx.map((i) => one(i, i + 1));
      if (even) { for (let k = 0; k < NL; k++) { const a = Math.floor(k * n / NL), b = Math.floor((k + 1) * n / NL); out.push(one(idx[a], idx[b - 1] + 1)); } return out; }
      const h = n - NL + 1; out.push(one(0, idx[h - 1] + 1)); for (let k = h; k < n; k++) out.push(one(idx[k], idx[k] + 1)); return out;
    }
    function carve(even = amber || mode === "ball") {
      fit(); const hint = !real(), raw = word().trimEnd(), m = G.measureName(cast); m.letters = pieces(m, raw, even, hint); const key = [size.toFixed(1), hint, area.x.toFixed(0), area.y.toFixed(0), ...m.letters.map((l) => l.ch + l.x.toFixed(1))].join("|"); if (want && want.key === key) return; if (have.key === key) { want = have; return; }
      want = { raw, hint, m, key, size, at: { x: area.x, y: area.y + area.h - cast.offsetHeight }, quiet: !here || amber }; pump();
    }
    function pump() {
      if (baking || !want || want === have || next === want || !want.m.letters.length || !flight.awake) return; const q = want; baking = true;
      G.buildName(q.m, 1300).then((n) => { baking = false; if (want !== q) return pump(); q.N = n; next = q; });
    }
    const same = (a, b) => { if (!a.raw || a.hint !== b.hint) return 0; let i = 0; while (i < a.raw.length && a.raw[i] === b.raw[i]) i++; return i; };
    function relief(dt) {
      pump(); const other = want && want !== have, keep = other ? same(have, want) : 1e3; let left = false, moving = false;
      if (other) { for (let i = 0; i < have.list.length; i++) if (have.list[i].b > keep && depth[i] > 0.002) { depth[i] = Math.max(0, depth[i] - dt / (have.hint ? 0.16 : 0.11)); left = left || depth[i] > 0.05; } for (const b of drop.dots()) if (b.wall === w && b.b > keep) b.r0 *= Math.exp(-dt * 26); } // what is not wanted any more rises back out of the wall
      if (next && next === want && !left && !(spill && !amber)) swap(next, keep);
      const goal = have.hint ? HINT : 1, n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
      for (let i = 0; i < have.list.length; i++) {
        if (want !== have && have.list[i].b > keep) continue; if (late[i] > 0) { late[i] -= dt; moving = true; continue; } if (!rung[i]) { rung[i] = 1; chime("press", i, (have.at.x + N.letters[i].cx) / S.W); }
        for (let j = 0; j < n; j++) { vel[i] += ((goal - depth[i]) * 520 - vel[i] * 27) * h; depth[i] += vel[i] * h; } if (Math.abs(goal - depth[i]) + Math.abs(vel[i]) * 0.02 < 0.002) { depth[i] = goal; vel[i] = 0; } else moving = true;
      }
      for (let i = 0; i < NL; i++) w.heights[i] = i < have.list.length ? -dig * Math.max(0, depth[i]) : 0; w.T = 0.01; firm = !moving && !!N && want === have; if (inkAt > 0 && now > inkAt && here && firm && mode !== "ball" && mode !== "run") { inkAt = -1; ink(); }
    }
    function swap(q, keep) {
      const old = have, d0 = depth.slice(), v0 = vel.slice(); have = q; next = null; N = q.N; M = q.m; q.list = q.m.letters; dig = clamp(q.size * 0.100, 4, 24); let nth = 0;
      q.list.forEach((L, i) => { let d = 1e9, v = 0; if (L.b <= keep) old.list.forEach((o, j) => { if (o.a < L.b && o.b > L.a && d0[j] < d) { d = d0[j]; v = v0[j]; } }); const born = d > 1e8, calm = born && q.quiet; depth[i] = calm ? (q.hint ? HINT : 1) : born ? 0 : d; vel[i] = born ? 0 : v; late[i] = born && !calm ? nth++ * 0.05 : 0; rung[i] = born && !calm ? 0 : 1; });
      E.setName(w, N, q.at); beads(); if (here) inkAt = now + 0.9; else { inkAt = -1; ink(); }
    }
    /* the dots of ё and i are beads of glass here too, and a name that has set ends with one more, its full stop */
    let ended = amber;
    function beads() {
      const mine = () => drop.dots().filter((b) => b.wall === w), old = new Set(mine().map((b) => b.tag)), n = N.letters.length, list = N.dots.map((d) => { const i = Math.max(0, N.letters.findIndex((q) => d.x > q.x0 - size * 0.12 && d.x < q.x1 + size * 0.12)), L = have.list[i]; return { x: d.x, y: d.y, r: d.r * 1.03, b: L.b, tag: L.b + ":" + Math.round((d.x - N.letters[i].x0) / have.size * 20) }; });
      if (ended && !have.hint) { const q = N.letters[n - 1], r = have.size * 0.066; list.push({ x: Math.max(q.x1, ...list.filter((d) => d.b >= have.list[n - 1].b).map((d) => d.x + d.r)) + r * 1.7, y: q.base - r * 0.9, r, b: 999, tag: "end" }); }
      drop.setDots(w, list.map((d) => ({ x: d.x, y: d.y, r: d.r, wait: here && !old.has(d.tag) ? 0.16 : 0 }))); mine().forEach((b, i) => { b.b = list[i].b; b.tag = list[i].tag; });
    }

    /* ---------- amber in the moulds ---------- */
    const drain = new Float32Array(NL); let dense = 1.35, gone = 1, front = 1e5, melted = false, spill = false, glow = 0; // gone: 1 = the moulds are empty; front: how far the molten amber has run; spill: it is flowing away
    const lamp = { x: 0, y: 0, z: 40, r: 1 };
    function embers() { // empty moulds at night: they glow a little, so the words can be found in the dark, and where you write there is a light
      const q = smooth(0.5, 1, S.night); if (melted || gone < 1 || q < 0.02 || !N || !w.on || w.h > S.camZ * 3.4) return; let d = 0; for (let i = 0; i < have.list.length; i++) d += depth[i] / have.list.length;
      cold = true; Object.assign(S.melt, { on: 1, ghost: true, wall: w, front: 1e5 }); S.pour = q * clamp(d, 0, 1) * (have.hint ? 0.62 : 0.50); if (document.activeElement !== fName) return;
      const X = area.x + (parseFloat(caret.style.getPropertyValue("--cx")) || 0) + 4; lamp.x += (X - lamp.x) * 0.25; lamp.y = area.y + area.h - have.size * 0.55; lamp.z = have.size * 0.26; lamp.r = have.size * 0.20 * q; S.lights = [lamp];
    }
    let cold = false;
    function dry() { if (!melted && !cold) return; melted = cold = S.melt.ghost = false; S.melt.on = S.melt.hot = S.melt.r = 0; S.melt.box = null; S.pour = 0; S.lights = null; }
    function moulds(dt) {
      if (spill) { gone = Math.min(1, gone + dt / 0.30); if (gone >= 1) spill = false; } else if (amber && N && want === have && mode !== "run") gone = 0;
      if (gone >= 1 || !N || have.hint || !w.on || w.h > S.camZ * 3.4 || w.h < S.camZ * 0.1) return dry();
      const far = have.size * 0.19, q = have.at, L = N.letters, p = 7, runs = front < 9e4; drain.fill(far * 1.2 * Math.pow(gone, 1.4) * 0.84); melted = true; glow += ((runs ? 1 : 0) - glow) * (1 - Math.exp(-dt * 4)); S.pour = Math.max(glow, 0.62 * smooth(0.4, 1, S.night) * (1 - gone)); /* at night the name lights the wall around it */
      Object.assign(S.melt, { on: 1, ghost: false, r: dig * dense, wall: w, top: runs ? mix(-dig * 0.5, 1.6, smooth(0, N.maxWay * 0.5, front)) : 1.6, bottom: -dig, front, far, drain, hot: mix(0.42, 0.62, S.night), box: [q.x + N.box[0] - p, q.y + N.box[1] - p, q.x + N.box[2] + p, q.y + N.box[3] + p] });
      const lit = smooth(0.5, 1, S.night) * (1 - gone), out = []; if (lit > 0.02) { const g = Math.ceil(L.length / 7); for (let i = 0; i < L.length; i += g) { const c = L.slice(i, i + g), r = (c[0].y1 - c[0].y0) * 0.27 * lit * clamp((front - c[0].way0) / have.size); if (r > 1) out.push({ x: q.x + (c[0].x0 + c[c.length - 1].x1) / 2, y: q.y + c[0].cy, z: 9, r }); } } S.lights = out.length ? out : null;
    }

    /* ---------- the drop: a button in its mould, a ball while the message is on its way, a brush when it has arrived ----------
       rest: on its way into the mould, pill: it is the button, ball: the message is being sent, run: it pours the name, back: it goes home while the amber still runs */
    let mode = "rest", T = 0, k = 0, on = 0, hurry = false, from = { x: 0, y: 0, z: 100 }, arrived = false, hover = 0, over = false, down = false, sink = 0, shake = 9, nth = 0; const lean = { y: 0, x: 0 }; // k: 0 = ball, 1 = button; nth: the letter the drop is over
    act.carve = () => solid() ? carve() : plain();
    act.edit = () => { if (!amber && !ended) return; ended = false; if (solid() && gone < 1) { spill = true; front = 1e5; chime("drain", 0, 0.35); } if (mode === "run" || mode === "back") mode = "rest"; };
    act.busy = () => { if (!solid()) return; mode = "ball"; T = 0; arrived = ended = amber = false; if (gone < 1) spill = true; if (guest) carve(true); };
    act.failed = () => { if (!solid()) return; if (mode === "ball") mode = "rest"; shake = 0; if (!amber && typed() && typed() === store.get()) finish(); };
    act.sent = () => { if (!solid()) { amber = true; return plain(); } carve(true); arrived = true; if (!here || mode !== "ball") finish(); };
    function finish() { arrived = false; amber = ended = true; spill = false; gone = 0; front = 1e5; if (mode !== "pill") mode = "rest"; stop.size = SIZE; sec.classList.add("is-cast"); if (N && want === have) beads(); }
    const pace = () => { const L = N.letters, n = L.length; return { n, per: Math.max(0.105, 0.5 / n), step: n > 1 ? L[1].way0 - L[0].way0 || have.size * 0.34 : have.size * 0.34 }; }; // seconds over one letter; how much farther the front has to be for the next one
    function way() { // where the drop wants to be on this wall
      const h = home(); if (mode === "ball") return { ...h, y: h.y - 26, z: 34 + 16 * Math.sin(T * 5.2), k: 60, c: 13 }; if (mode !== "run" || !N) return { ...h, k: 60, c: 14, top: 3e4 };
      const L = N.letters, n = L.length, at = (i) => { const l = L[clamp(i, 0, n - 1)]; return { x: have.at.x + l.cx, y: have.at.y + mix(l.y0, l.y1, 0.46) }; }, i = Math.floor(nth), a = at(i), b = at(i + 1), f = nth - i, y = mix(a.y, b.y, f);
      return nth < 0 ? { x: at(0).x - have.size * 0.06, y, z: 20, k: 95, c: 17, top: 5e4 } : { x: mix(a.x, b.x, f), y: y + Math.sin(nth * 2.4) * have.size * 0.07, z: 8, k: 210, c: 26, top: 6e4 };
    }
    function play(dt) {
      T += dt; if (mode === "ball" && arrived) { if (T > 0.75 && here && firm && !spill && k <= 0) { mode = "run"; T = 0; nth = -1; arrived = false; gone = 0; front = -60; amber = true; } else if (T > 7) finish(); } // finish: something keeps the drop from getting there, so the name is simply set
      if (mode === "run" && nth < 0) { const a = N.letters[0]; if (Math.hypot(drop.m.x - have.at.x - a.cx, drop.m.y - have.at.y - a.cy) < have.size * 0.45 || T > 1.3) { nth = 0; front = -20; chime("pour"); } }
      else if (mode === "run" || (front < 9e4 && !spill)) {
        const { n, per, step } = pace(); nth += dt / per; front += dt * step / per * (mode === "run" ? 1 : 1.3); if (mode === "run") stop.size = mix(SIZE, SMALL, smooth(0, n, nth));
        if (nth >= n && !ended) { ended = true; beads(); } if (nth > n + 0.6 && mode === "run") mode = "back"; if (front > N.maxWay + 60) { front = 1e5; if (mode !== "pill") mode = "rest"; chime("chord"); sec.classList.add("is-cast"); inkAt = now + 1; }
      }
      if (mode !== "run") stop.size += (SIZE - stop.size) * (1 - Math.exp(-dt * 3.2));
    }
    function shape(dt) {
      const h = home(), idle = mode !== "ball" && mode !== "run", stay = here && idle && alive, near = stay && drop.whole && !S.shards && Math.hypot(drop.m.x - h.x, drop.m.y - h.y) < S.R * 0.5 && Math.hypot(drop.m.vx, drop.m.vy) < 420;
      if (!k && near && !drop.busy()) { k = 0.001; hurry = false; mode = "pill"; dirty = true; chime("cast", 0, h.x / S.W); from = { x: drop.m.x, y: drop.m.y, z: drop.m.z }; }
      if (!k) return; k = stay ? Math.min(1, k + dt / 0.80) : Math.max(0, k - dt / (hurry ? 0.30 : 0.42)); on += ((stay && k > 0.66 ? 1 : 0) - on) * (1 - Math.exp(-dt * (stay ? 6 : 18)));
      if (k <= 0) { k = on = 0; const p = S.phone; S.phone = null; S.pool = drop.pool = 0; if (p) Object.assign(drop.m, { x: p.x, y: p.y, z: p.z, r: S.R, vx: 0, vy: 0 }); if (mode === "pill") mode = "rest"; return; }
      const e = 1 - Math.exp(-dt * 14); hover += ((over && stay ? 1 : 0) - hover) * e; sink += ((down && stay ? 1 : 0) - sink) * (1 - Math.exp(-dt * 30)); shake += dt; const jolt = Math.sin(shake * 40) * Math.exp(-shake * 6.5);
      const R = S.R, a = back(clamp(k / 0.82), 1.15), b = back(clamp((k - 0.08) / 0.92), 1.4), z = smooth(0.02, 0.66, k), rw = rect.w / 2 + 5, rh = rect.h / 2 + 5, thick = rh * 0.40;
      const hw = Math.max(16, mix(R, rw, a)) * (1 + 0.012 * hover + 0.016 * sink), hh = Math.max(16, mix(R, rh, b)) * (1 + 0.02 * hover + 0.02 * sink), hz = mix(R * 0.86, thick, z) * (1 - 0.24 * sink), lie = thick + 7 + 10 * hover - 10 * sink, zz = mix(from.z, lie + Math.sin(now * 1.1) * 1.6, smooth(0, 0.8, k));
      const mx = drop.ptr.mouse && over ? clamp((drop.ptr.x - h.x) / rw, -1, 1) : 0, my = drop.ptr.mouse && over ? clamp((drop.ptr.y - h.y) / rh, -1, 1) : 0; lean.y += (mx * 0.075 - S.mx * 0.05 - lean.y) * e; lean.x += (-my * 0.13 + S.my * 0.045 - lean.x) * e; // it gives way under the hand
      const s = stay ? smooth(0, 0.5, k) : 1, p = E.onPlane(h.x + jolt * 13, h.y, zz), x = mix(from.x, p.x, s), y = mix(from.y, p.y, s); S.pool = drop.pool = 1; Object.assign(drop.m, { x, y, vx: 0, vy: 0 }); if (!stay) from = { x, y, z: zz };
      if (dirty || Math.abs(lvl - filled()) > 0.003 || Math.abs(hover - drawn) > 0.02) { lvl += (filled() - lvl) * (1 - Math.exp(-dt * 7)); dirty = false; screen(); }
      S.phone = { x, y, z: zz, R: E.turn(lean.y * k + jolt * 0.10, lean.x * k, jolt * 0.02), hw, hh, hz, c: Math.min(hw, hh), e: Math.min(hz * 0.98, mix(R, thick * 0.96, smooth(0, 0.7, k))), rim: inset, on, swell: 22 * k * (1 - k) * (1 - smooth(0.5, 1, k)), lod: Math.log2(cv.width / Math.max(rect.w - inset * 2, 1)), shade: smooth(0.2, 0.8, k) };
    }

    /* the face of the button: green = words, red = warm. The better the form is filled, the more amber light stands in it */
    const cv = document.createElement("canvas"), c = cv.getContext("2d", { alpha: false }); let dirty = true, lvl = 0, drawn = 0, inset = 9;
    function screen() {
      const W = rect.w - inset * 2 + 10, H = rect.h - inset * 2 + 10, q = Math.min(S.dpr * 1.5, 900 / W), a = Math.round(W * q), b = Math.round(H * q); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } drawn = hover; c.setTransform(q, 0, 0, q, 0, 0); c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
      const t = K.t("msg.send"), font = (s) => { c.font = `700 ${s}px "Onest", sans-serif`; }; let f = Math.min(H * 0.36, 36); font(f); const m = c.measureText(t).width; if (m > W * 0.8) font(f *= W * 0.8 / m); c.textAlign = "center"; c.textBaseline = "alphabetic"; const words = (v) => { c.fillStyle = v; c.fillText(t, W / 2, H / 2 + f * 0.35); };
      { const g = c.createLinearGradient(0, 0, 0, H); const n = 26 * S.night; g.addColorStop(0, `rgb(${2 + n + 26 * hover | 0},0,0)`); g.addColorStop(1, `rgb(${26 + n + 44 * hover | 0},0,0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); } words("rgb(0,255,0)"); const x = W * lvl; if (x < 2) return E.setLive(cv);
      /* where the light already stands the words are dark: they are left out of it. Its surface is a little wave */
      c.save(); c.globalCompositeOperation = "source-over"; c.beginPath(); c.moveTo(-9, -9); for (let i = 0; i <= 8; i++) c.lineTo(lvl > 0.985 ? W + 9 : x + Math.sin(i * 0.9 + lvl * 9) * 4, H * i / 8); c.lineTo(-9, H + 9); c.closePath(); c.clip(); const g = c.createLinearGradient(0, 0, 0, H), v = 150 + 40 * hover; g.addColorStop(0, `rgb(${v * 0.80 | 0},0,0)`); g.addColorStop(1, `rgb(${v * 1.12 | 0},0,0)`); c.fillStyle = g; c.fillRect(-9, -9, W + 18, H + 18); c.globalCompositeOperation = "lighter"; words("rgb(255,255,0)"); c.restore(); E.setLive(cv);
    }
    for (const [n, v] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]]) send.addEventListener(n, () => { over = !!v; if (!v) down = false; });
    send.addEventListener("pointerdown", () => { down = true; if (k > 0.9) chime("tap", 0, 0.8); }); ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => { down = false; }));

    /* ---------- the inner drawing: how a message travels ---------- */
    const cvI = document.createElement("canvas"); let marks = new Map(), plate = [];
    function ink() {
      if (!N) return; const W = S.W, H = S.H, q = Math.min(1.5, 2300 / Math.max(W, H)), c = cvI.getContext("2d", { alpha: false }), pen = G.pen(c); cvI.width = Math.round(W * q); cvI.height = Math.round(H * q); c.setTransform(q, 0, 0, q, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.globalCompositeOperation = "lighter";
      pen.grid(W, H, Math.max(24, Math.round(W / 36)), 0, 56); if (!have.hint) pen.letters(M, N, have.at.x, have.at.y, () => "", 9); c.globalCompositeOperation = "source-over";
      marks.forEach((r, e) => { if (!r.width) return; if (e.dataset.ink) return pen.label(e, e.dataset.ink, 0, 0, r); pen.outline(r.left - 4, r.top - 4, r.width + 8, r.height + 8, e.matches("h2") ? 6 : 24, 180); pen.tag(e.dataset.code || `{{ t("${e.dataset.i18n}") }}`, r.left + 10, r.top - 2, 9.5); }); credit(c);
      const y = rect.y - 30, fs = narrow() ? 8 : 11; let x = rect.x + rect.w; ["Telegram", "contact.py", "POST /api/contact", "submit"].forEach((t, i) => { c.font = G.mono(fs, 600); const a = c.measureText(t).width + fs * 1.4; x -= a; pen.outline(x, y - fs * 1.4, a, fs * 2, 5, 235); c.fillStyle = "rgb(235,0,0)"; c.fillText(t, x + fs * 0.7, y); if (i < 3) { const m = y - fs * 0.4; c.strokeStyle = "rgb(0,235,0)"; c.beginPath(); c.moveTo(x - fs * 1.6, m); c.lineTo(x - 2, m); c.moveTo(x - fs * 0.6, m - fs * 0.4); c.lineTo(x - 2, m); c.lineTo(x - fs * 0.6, m + fs * 0.4); c.stroke(); } x -= fs * 1.8; });
      E.setInk(w, cvI, { x: 0, y: 0, w: W, h: H });
    }
    function credit(c) { // the author's plate seen from inside: the same words, the three stripes as dark lines
      const [o, ...in3] = plate; if (!o || !o.r.width) return; c.strokeStyle = "rgb(0,230,0)"; c.lineWidth = 1.4; c.beginPath(); c.roundRect(o.r.left + 3, o.r.top + 3, o.r.width - 6, o.r.height - 6, (o.r.height - 6) / 2); c.stroke(); c.fillStyle = "rgb(0,255,255)"; const tilt = (a) => c.transform(1, 0, Math.tan(-a * Math.PI / 180), 1, 0, 0);
      in3.forEach(({ e, r }, i) => { if (!r.width) return; c.save(); if (i === 2) for (let j = 0; j < 3; j++) { c.save(); c.translate(r.left + r.width * (j + 0.5) / 3, r.top + r.height / 2); tilt(20); c.fillRect(-1.5, -6.5, 3, 13); c.restore(); } else { const s = getComputedStyle(e), t = s.textTransform === "uppercase" ? e.textContent.toUpperCase() : e.textContent, f = parseFloat(s.fontSize); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; c.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing; c.translate(r.left + (r.width - c.measureText(t).width) / 2, r.top + r.height / 2 + f * 0.35); if (i) tilt(9); c.fillText(t, 0, 0); } c.restore(); });
    }

    /* ---------- page ---------- */
    function layout(collect) { // measured while the section lies in its place, not scaled by the flight
      fName.placeholder = ""; levels(); const r = send.getBoundingClientRect(), l = line.getBoundingClientRect(), box = (q) => { const e = $(q, sec); return { e, r: e.getBoundingClientRect() }; }; rect = { x: r.left, y: r.top, w: r.width, h: r.height }; area = { x: l.left, y: l.top, w: l.width, h: l.height }; inset = clamp(r.height * 0.105, 7, 15); Object.assign(stop.door, { x: S.W / 2, y: S.H / 2 }); collect(sec, w);
      marks = new Map($$("h2,.groove,[data-ink]", sec).map((e) => [e, e.getBoundingClientRect()])); plate = [".credit", ".credit__label", ".credit__name", ".credit__stripes"].map(box); dirty = true; carve(); if (want === have && N) { inkAt = -1; ink(); }
    }
    function step(dt, t) { now = t; here = flight.state.i === stop.i && flight.state.rest; relief(dt); if (!w.on && !k) return dry(); play(dt); shape(dt); moulds(dt); embers(); }
    function quit() { if (k && S.phone) { Object.assign(drop.m, { x: S.phone.x, y: S.phone.y, z: S.phone.z, r: S.R, vx: 0, vy: 0 }); S.phone = null; S.pool = drop.pool = 0; } if (arrived || mode === "run" || mode === "back") finish(); k = on = 0; hurry = false; if (mode !== "ball") mode = "rest"; stop.size = SIZE; dry(); }
    function onFlight(name) { if (name !== "leave") return; hurry = true; over = down = false; if (arrived || mode === "run" || mode === "back") finish(); if (sec.contains(document.activeElement)) document.activeElement.blur(); }

    /* the keyboard of a phone moves the page about: meanwhile the camera stands still. A finger that pulls the page puts the keyboard away */
    const touch = () => !K.env.finePointer || html.classList.contains("is-touch"); let ty = null;
    sec.addEventListener("focusin", (e) => { if (e.target.matches("input,textarea") && touch()) { flight.pinned = true; freeze(); raise(); } }); sec.addEventListener("focusout", () => { flight.pinned = false; clearTimeout(warm); warm = setTimeout(thaw, 320); });
    /* some browsers (those inside of messengers) squeeze the whole page when the keyboard comes. The wall keeps its size then, and everything moves up until the field is above the keys */
    const FIX = [[sec, ["height", "gap", "paddingTop", "paddingBottom"]], [$("h2", sec), ["fontSize"]], [$(".guest", sec), ["marginBottom"]], [$(".guest__line", sec), ["height"]], [$(".msg__row", sec), ["height", "gridTemplateRows", "rowGap"]], ...$$(".groove", sec).map((e) => [e, ["paddingTop", "paddingBottom"]]), [$("#world"), ["height"]], [$("#glass"), ["height"]]]; let held = 0, warm = 0, tries = 0;
    function freeze() { clearTimeout(warm); if (held || !html.classList.contains("is-gl")) return; held = innerHeight; const v = FIX.map(([el, l]) => { const s = getComputedStyle(el); return l.map((k) => s[k]); }); FIX.forEach(([el, l], i) => l.forEach((k, j) => { el.style[k] = v[i][j]; })); }
    function raise() { if (!held) return; const a = document.activeElement, up = parseFloat(html.style.getPropertyValue("--up")) || 0, less = held - innerHeight, r = a && sec.contains(a) ? (a.closest(".groove") || a).getBoundingClientRect() : null, d = less > 120 && r ? clamp(r.bottom + up + 16 - innerHeight, 0, less) : 0; html.style.setProperty("--up", d.toFixed(0) + "px"); html.classList.toggle("is-raised", d > 0); }
    function thaw() { if (!held || flight.pinned) return; if (innerHeight < held - 120 && ++tries < 6) { raise(); warm = setTimeout(thaw, 200); return; } tries = held = 0; html.style.removeProperty("--up"); html.classList.remove("is-raised"); FIX.forEach(([el, l]) => l.forEach((k) => { el.style[k] = ""; })); dispatchEvent(new Event("resize")); }
    addEventListener("resize", () => { if (held) raise(); });
    addEventListener("touchstart", (e) => { ty = e.target.matches && e.target.matches("textarea") ? null : e.touches[0].clientY; }, { passive: true }); addEventListener("touchmove", (e) => { if (ty != null && flight.pinned && Math.abs(e.touches[0].clientY - ty) > 40) { ty = null; document.activeElement.blur(); } }, { passive: true });

    return { texts() { tell(); dirty = true; if (!solid()) plain(); }, fit: plain, layout, step, quit, on: onFlight, alive, sec, stop, wall: w, home, get held() { return held; }, load(again) { if (!again) return; have = { raw: "", list: [], key: "" }; want = next = N = null; gone = 1; k = on = 0; dirty = true; },
      state: () => ({ mode, k, on, gone, front, amber, thanked, guest, ended, firm, size, raw: have.raw, hint: have.hint, n: have.list.length, nth, part: stop.size, lvl, depth: Array.from(depth.slice(0, have.list.length)).map((v) => +v.toFixed(2)) }) };
  };
})();
