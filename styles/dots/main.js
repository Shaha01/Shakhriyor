/* ==========================================================
   Dots: the page. engine.js moves the dots, shapes.js knows what they can
   become, this file decides when.
   Sections have one slot each ([data-form]); the section in the middle of the
   screen owns the dots. Headings ([data-dot]) have dots of their own.
   ========================================================== */
(() => {
  "use strict";
  const K = window.KIT, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = K.env.reduced, root = document.documentElement;

  K.addStrings({
    ru: { "d.role": "Full Stack разработчик. Собираю веб-приложения целиком.", "d.now": "Изучаю AI и ML, учусь в TSUE.", "d.start": "Начало", "d.dark": "Включить тёмную тему", "d.light": "Включить светлую тему", "d.trace": "Обведи знак мышкой", "d.traceTouch": "Обведи знак пальцем", "d.kanaAll": "かなとび читается «Канатоби». Название собрано!", "d.skills": "Навыки", "d.skillsHint": "Выбери навык: загорятся проекты, где я его использую.", "d.bot": "Telegram-бот", "d.learn": "изучаю", "d.thanks": "Спасибо", "d.open": "Открыть", "d.air": "Фоновый звук", "d.spin": "3D-фигура" },
    en: { "d.role": "Full Stack developer. I build web apps end to end.", "d.now": "Learning AI and ML, studying at TSUE.", "d.start": "Start", "d.dark": "Switch to the dark theme", "d.light": "Switch to the light theme", "d.trace": "Trace the sign with the mouse", "d.traceTouch": "Trace the sign with your finger", "d.kanaAll": "かなとび reads “Kanatobi”. You spelled the name!", "d.skills": "Skills", "d.skillsHint": "Pick a skill to light up the projects that use it.", "d.bot": "Telegram bot", "d.learn": "learning", "d.thanks": "Thank you", "d.open": "Open", "d.air": "Background sound", "d.spin": "3D figure" },
    uz: { "d.role": "Full Stack dasturchi. Veb-ilovalarni to'liq yarataman.", "d.now": "AI va ML o'rganaman, TSUE talabasiman.", "d.start": "Boshi", "d.dark": "Qorong'i mavzuni yoqish", "d.light": "Yorug' mavzuni yoqish", "d.trace": "Belgini sichqoncha bilan chizing", "d.traceTouch": "Belgini barmoq bilan chizing", "d.kanaAll": "かなとび “Kanatobi” deb o'qiladi. Nomi yig'ildi!", "d.skills": "Ko'nikmalar", "d.skillsHint": "Ko'nikmani tanlang: u ishlatilgan loyihalar yonadi.", "d.bot": "Telegram bot", "d.learn": "o'rganyapman", "d.thanks": "Rahmat", "d.open": "Ochish", "d.air": "Fon ovozi", "d.spin": "3D shakl" },
  });

  /* ---------- projects on one pinned screen ---------- */
  const stage = $("#stage"), work = $("#projects"), shotLink = $("#shot a"), shotImg = $("#shot img"), count = K.projects().length;
  work.style.setProperty("--n", count - 1);
  stage.insertAdjacentHTML("beforeend", K.projects().map((p) => `<h3 data-dot>${K.esc(p.title)}</h3>
    <div class="info"><p class="soft">${K.esc(p.lang)}</p><p data-desc></p><div class="row">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener" data-i18n="projects.demo"></a>` : ""}<a href="${K.esc(p.code)}" target="_blank" rel="noopener" data-i18n="projects.code"></a><button class="spin" type="button" data-i18n-attr="aria-label:d.spin,title:d.spin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12L4 7.5M12 12v9"/></svg>3D</button></div></div>`).join(""));
  const heads = $$("h3", stage), infos = $$(".info", stage), shotEl = $("#shot"), spins = $$(".spin", stage);
  const FIGURES = { ciniphille: "reel", cyberpunk: "city", pingpong: "bat", weather: "cloud", "f1-maps": "car", monarch: "star" }, figureOf = (p) => FIGURES[(String(p.preview).match(/([^/]+)\.\w+$/) || [])[1]];

  /* ---------- dock ---------- */
  const dock = $("#dock");
  const stops = [{ id: "top", key: "d.start" }, ...K.projects().map((p, i) => ({ id: "projects", frame: i, name: p.title })), { id: "app", name: "Kanatobi" }, { id: "about", key: "nav.about" }, { id: "contact", key: "nav.contact" }];
  dock.innerHTML = stops.map((s) => `<a href="#${s.id}"${s.frame === 0 || s.id === "app" ? ' class="gap"' : ""}><b></b></a>`).join("");
  const links = $$("a", dock), stepH = () => (work.offsetHeight - stage.offsetHeight) / Math.max(1, count - 1);
  links.forEach((a, i) => a.addEventListener("click", (e) => {
    const s = stops[i]; if (!s.frame) return;
    e.preventDefault(); scrollTo({ top: work.offsetTop + s.frame * stepH(), behavior: reduced ? "auto" : "smooth" });
  }));

  K.onLang(() => {
    const ps = K.projects(); $$("[data-desc]", stage).forEach((el, i) => { el.textContent = ps[i].desc; });
    links.forEach((a, i) => { $("b", a).textContent = stops[i].name || K.t(stops[i].key); });
    // headings never break after a hyphen (word joiner)
    $$("[data-dot]").forEach((h) => { const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const s = w.currentNode.data.replace(/-\u2060?/g, "-\u2060"); if (s !== w.currentNode.data) w.currentNode.data = s; } });
    label(); skyLabels(); kanaSay(); if (cursor) cursor.word(K.t("d.open")); later();
  });
  const form = $("#msgForm");
  document.addEventListener("pointerover", (e) => { const b = e.target.closest && e.target.closest(".btn"); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty("--x", e.clientX - r.left + "px"); b.style.setProperty("--y", e.clientY - r.top + "px"); } });
  K.sfx.register("dots", () => K.sfx.lib.noise({ dur: .5, vol: .05, type: "bandpass", f: 700, f2: 3200, q: .8, a: .12, rel: .3 }));
  K.sfx.register("note", (i) => K.sfx.lib.tone({ f: [262, 294, 330, 392, 440, 523, 587, 659, 784, 880][i % 10], dur: .34, vol: .08, a: .01, rel: .26 }));
  K.sfx.register("chord", () => [392, 523, 659, 784].forEach((f, i) => K.sfx.lib.tone({ f, t: i * .07, dur: .8, vol: .07, a: .01, rel: .6 })));
  K.sfx.register("leave", () => K.sfx.lib.noise({ dur: 1.1, vol: .09, type: "bandpass", f: 380, f2: 3600, q: 1.1, a: .25, rel: .5 }));

  /* ---------- themes ---------- */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const THEMES = {
    light: { th: 0, bg: rgb("#ffffff"), ink: rgb("#0b0c10"), word: rgb("#2440ff"), a1: rgb("#2440ff"), a2: rgb("#ff5a2c") },
    dark: { th: 1, bg: rgb("#090a0e"), ink: rgb("#f3f4f8"), word: rgb("#7c90ff"), a1: rgb("#5a74ff"), a2: rgb("#ff7a45") },
  };
  const modeBtn = $("#mode"); let E = null, switching = false;
  function label() { const s = K.t(root.dataset.mode === "dark" ? "d.light" : "d.dark"); modeBtn.setAttribute("aria-label", s); modeBtn.title = s; }
  const air = window.DotsAir(), airBtn = $("#air"); airBtn.hidden = !air.supported; airBtn.addEventListener("click", () => airBtn.setAttribute("aria-pressed", String(air.toggle())));
  const cursor = K.env.finePointer && !reduced && window.DotsCursor({ brush: () => BRUSH * kanaScale() });
  function setMode(mode) {
    root.dataset.mode = mode; label(); if (!E) return; E.theme = THEMES[mode];
    // the day portrait is redrawn into the night one, dot by dot
    if (ready && portrait()) aim({ spread: .5, dur: .95 }); render(); idle(() => preload(mode));
  }
  modeBtn.addEventListener("click", () => {
    if (switching) return;
    const mode = root.dataset.mode === "dark" ? "light" : "dark", r = modeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), T = 950;
    try { localStorage.setItem("dotsTheme", mode); } catch (e) { /* private mode */ }
    if (reduced || !document.startViewTransition) { setMode(mode); return; }
    switching = true; root.classList.add("switching");
    const done = () => { switching = false; root.classList.remove("switching"); };
    const vt = document.startViewTransition(() => setMode(mode));
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: T, easing: "cubic-bezier(.45,0,.55,1)", pseudoElement: "::view-transition-new(root)" });
      // the front of the new theme pushes the dots on its way
      if (E) E.rips.push({ x, y, t0: E.t, life: T / 1000 + .25, amp: 1.9, front: (a) => { const u = Math.min(1, a * 1000 / T); return far * (u < .5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2); } });
    }).catch(() => {});
    vt.finished.then(done, done);
  });

  /* ---------- which section and project are on the screen ---------- */
  const sections = $$("main > section").map((el) => ({ el, slot: $(".slot", el), kind: $(".slot", el).dataset.form }));
  let W = innerWidth, H = innerHeight, cur = null, frameNo = -1, was = scrollY, shownFrame = -1, settle = 0, ready = false;
  function pick(silent) {
    const moved = scrollY - was, lead = Math.abs(moved) > H * .5 ? 0 : Math.max(-H * .12, Math.min(H * .12, moved * 1.5)), mid = H * .52 + lead; was = scrollY;
    let next = sections[sections.length - 1];
    for (const s of sections) { if (s.el.getBoundingClientRect().bottom > mid) { next = s; break; } }
    const n = next.kind === "shot" ? Math.max(0, Math.min(count - 1, Math.round((scrollY - work.offsetTop + lead * .5) / stepH()))) : -1;
    root.classList.toggle("is-down", scrollY > H * .5);
    if (next === cur && n === frameNo) return;
    cur = next;
    if (n >= 0 && n !== shownFrame) {
      shownFrame = n; heads.forEach((h, i) => h.classList.toggle("is-on", i === n)); infos.forEach((h, i) => h.classList.toggle("is-on", i === n));
      const p = K.projects()[n]; shotLink.href = p.demo || p.code; shotLink.setAttribute("aria-label", p.title); shotImg.src = p.preview;
      show(reduced || !figureOf(p) ? "pic" : "fig"); manual = false;
    } else if (n >= 0 && !reduced && figureOf(K.projects()[n])) { show("fig"); manual = false; }
    frameNo = n;
    const on = stops.findIndex((s) => s.id === (cur.el.dataset.stop || cur.el.id) && (s.frame === undefined || s.frame === n));
    links.forEach((a, i) => { a.classList.toggle("is-on", i === on); if (i === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (ready) aim({ sound: !silent });
  }
  addEventListener("scroll", () => { if (ready && !reduced) skip(); pick(); clearTimeout(settle); settle = setTimeout(() => pick(), 120); }, { passive: true });

  /* ---------- where the dots go ---------- */
  const N = W <= 900 || !K.env.finePointer ? 24000 : 45000;
  let seq = null; const S = window.DotsShapes(N, () => seq || (seq = Uint32Array.from({ length: N }, (_, i) => i).sort((a, b) => E.seeds[4 * a + 1] - E.seeds[4 * b + 1])));
  let token = 0, flying = 0, flat = "", dirty = false;
  const slotSize = () => { const r = cur.slot.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height); };
  function want() {
    const kind = cur.kind, [w, h] = slotSize().split("x").map(Number);
    if (kind === "shot") { const p = K.projects()[frameNo]; return view === "fig" ? S.figure(figureOf(p)) : S.shot(p.preview); }
    if (kind === "kana") return S.kana(KANA[kanaN][0]);
    if (kind === "sky") return Promise.resolve(S.sky(w, h, skyPlaces(w, h), SKY.links));
    if (kind === "sign") return S.sign(w, h);
    if (kind === "side" && act) return act === "plane" ? Promise.resolve(S.plane()) : S.word(K.t("d.thanks"), w, h);
    return S.face(kind, root.dataset.mode);
  }
  function aim(o = {}) {
    const my = ++token, kind = cur.kind, ps = K.projects(); flat = slotSize();
    root.classList.add("is-flying"); clearTimeout(flying); flying = setTimeout(() => root.classList.remove("is-flying"), reduced ? 0 : 1150);
    kanaAt = Infinity; openAt = Infinity;
    want().then((s) => {
      if (my !== token) return; const way = { ...o };
      if (s.figure) { figureT = E.t; openAt = E.t + 5; Object.assign(way, { rot: [s.yaw - .9, -s.tilt], spread: .45, dur: .95 }); }
      if (s.kana) { s.c.set(s.c0); trace = { on: false, lit: 0, seen: 0 }; kanaAt = E.t + 6; kanaRow(); kanaSay(); }
      if (s.group) { s.c.set(s.c0); skyOn = null; skyAt = skyTouched ? Infinity : E.t + 2.4; skyMark(null); }
      if (kind === "sign") Object.assign(way, { spread: 1.5, dur: .8 });
      if (s === S.plane()) s.fit = planeFit;
      E.fly(s, cur.slot.getBoundingClientRect(), way); if (o.sound) K.sfx.play("dots");
    }).catch((e) => { console.error(e); if (kind === "shot") { show("pic"); shotImg.style.opacity = 1; } });
    const near = ps[frameNo + 1]; if (kind === "shot") { if (near) (reduced || !figureOf(near) ? S.shot(near.preview) : S.figure(figureOf(near))).catch(() => {}); if (view === "fig") S.shot(ps[frameNo].preview).catch(() => {}); }
  }

  const portrait = () => ["front", "turn", "side"].includes(cur.kind) && !act, idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  // the portraits of this theme, then the first one of the other theme for the button
  function preload(mode) { ["front", "turn", "side"].reduce((p, k) => p.then(() => S.face(k, mode)), Promise.resolve()).then(() => K.env.saveData || S.face(cur && portrait() ? cur.kind : "front", mode === "dark" ? "light" : "dark")).catch(() => {}); }

  /* ---------- a project: first a turning figure, then the clear picture ---------- */
  let view = "pic", manual = false, openAt = Infinity, figureT = 0;
  function show(v) { view = v; shotEl.classList.toggle("is-pic", v === "pic"); spins.forEach((b) => b.setAttribute("aria-pressed", String(v === "fig"))); }
  function open() { show("pic"); aim({ sound: true, rot: [.55, -.14] }); }
  shotEl.addEventListener("click", () => { if (ready && view === "fig") open(); });
  spins.forEach((b) => b.addEventListener("click", () => { if (!ready) return; if (view === "fig") open(); else { show("fig"); aim({ sound: true }); manual = true; } }));

  /* ---------- Kanatobi: か な と び, the visitor lights a sign up by tracing it ---------- */
  const KANA = [["か", "ка", "ka"], ["な", "на", "na"], ["と", "то", "to"], ["び", "би", "bi"]], BRUSH = 46, kanaEl = $(".kana"), rowEl = $("#kanaRow"), sayEl = $("#kanaSay");
  let kanaN = 0, kanaAt = Infinity, trace = { on: false, lit: 0, seen: 0 }, next = Infinity, praise = ""; const got = new Set();
  rowEl.innerHTML = KANA.map((k) => `<button type="button"><b lang="ja">${k[0]}</b><span></span></button>`).join("");
  const kanaScale = () => Math.min(kanaEl.clientWidth, kanaEl.clientHeight) / 600, read = (k) => k[K.lang() === "ru" ? 1 : 2];
  function kanaRow() { $$("button", rowEl).forEach((b, i) => { $("span", b).textContent = read(KANA[i]); b.classList.toggle("is-now", i === kanaN); b.classList.toggle("is-got", got.has(i)); }); }
  function kanaSay() { kanaRow(); sayEl.textContent = praise === "all" ? K.t("d.kanaAll") : praise !== "" ? `${KANA[praise][0]} = ${read(KANA[praise])}` : K.t(K.env.finePointer ? "d.trace" : "d.traceTouch"); }
  $$("button", rowEl).forEach((b, i) => b.addEventListener("click", () => { if (!ready) return; kanaN = i; praise = ""; next = Infinity; aim({ sound: true }); kanaAt = E.t + 12; }));
  // returns true when the point touches the sign
  function draw(px, py) {
    const s = E.shape; if (reduced || !ready || !s || s.kana !== KANA[kanaN][0] || next < Infinity || !E.settled()) return false;
    const f = s.fit(cur.slot.getBoundingClientRect()), x = (px - f.x) / f.k, y = (py - f.y) / f.k, R = BRUSH * BRUSH; if (Math.max(Math.abs(x), Math.abs(y)) > 350) { trace.x = undefined; return false; }
    const c = s.c, p = s.p;
    if (!trace.on) {
      let hit = false; for (let i = 0; i < N && !hit; i += 3) hit = (p[3 * i] - x) ** 2 + (p[3 * i + 1] - y) ** 2 < R; if (!hit) return false;
      trace = { on: true, lit: 0, seen: E.t }; praise = ""; kanaAt = Infinity; E.mixK = 0; for (let i = 0; i < N; i++) { c[4 * i] = 0; c[4 * i + 1] = 206; c[4 * i + 2] = 0; }
    }
    const ax = trace.x === undefined ? x : trace.x, ay = trace.x === undefined ? y : trace.y, dx = x - ax, dy = y - ay, l = dx * dx + dy * dy || 1, before = Math.floor(trace.lit / N * 10); let hit = false;
    for (let i = 0; i < N; i++) {
      if (!c[4 * i + 1]) continue; const t = Math.max(0, Math.min(1, ((p[3 * i] - ax) * dx + (p[3 * i + 1] - ay) * dy) / l)), ex = p[3 * i] - ax - dx * t, ey = p[3 * i + 1] - ay - dy * t;
      if (ex * ex + ey * ey < R) { c[4 * i] = 255; c[4 * i + 1] = c[4 * i + 2] = 0; trace.lit++; hit = true; }
    }
    trace.x = x; trace.y = y; trace.seen = E.t; if (hit) dirty = true;
    const now = Math.floor(trace.lit / N * 10); if (now > before) K.sfx.play("note", now);
    if (trace.lit > N * .9) {
      for (let i = 0; i < N; i++) { c[4 * i] = 255; c[4 * i + 1] = c[4 * i + 2] = 0; } dirty = true; got.add(kanaN); const all = got.size === KANA.length; praise = all ? "all" : kanaN; next = E.t + (all ? 4.2 : 1.8); kanaSay(); K.sfx.play("chord");
      E.rips.push({ x: f.x, y: f.y, t0: E.t, life: 1.6, amp: 1.7, front: (a) => a * 620 }); if (all) { const w = words.find((q) => q.el.id === "appTitle"); if (w) w.t0 = E.t; }
    }
    return true;
  }
  kanaEl.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") draw(e.clientX, e.clientY); });
  kanaEl.addEventListener("pointerleave", () => { trace.x = undefined; });
  // a finger on the sign draws, a finger next to it scrolls the page
  let finger = false;
  kanaEl.addEventListener("touchstart", (e) => { const t = e.changedTouches[0]; trace.x = undefined; finger = draw(t.clientX, t.clientY); if (finger) e.preventDefault(); }, { passive: false });
  kanaEl.addEventListener("touchmove", (e) => { if (finger) { e.preventDefault(); const t = e.changedTouches[0]; draw(t.clientX, t.clientY); } }, { passive: false });

  /* ---------- constellation: a skill lights up the projects that use it ---------- */
  // wide: place on a wide screen, tall: on a phone; work: number of the project in the config
  const SKY = {
    nodes: [
      { id: "vue", name: "Vue", type: "skill", wide: [.21, .42], tall: [.34, .25] }, { id: "js", name: "JavaScript", type: "skill", wide: [.43, .56], tall: [.66, .37] }, { id: "three", name: "Three.js", type: "skill", wide: [.63, .3], tall: [.3, .63], tallUp: true },
      { id: "py", name: "Python", type: "skill", wide: [.83, .62], tall: [.6, .76] }, { id: "ai", name: "AI/ML", type: "learn", wide: [.93, .2], tall: [.86, .82] },
      { work: 0, wide: [.07, .14], tall: [.14, .09] }, { work: 1, wide: [.09, .78], tall: [.17, .41] }, { work: 3, wide: [.32, .08], tall: [.64, .09] }, { work: 2, wide: [.35, .88], tall: [.87, .23] }, { work: 4, wide: [.57, .84], tall: [.84, .55] }, { work: 5, wide: [.76, .08], tall: [.16, .79] },
      { id: "bot", key: "d.bot", wide: [.72, .88], tall: [.36, .92] },
    ].map((n) => ({ type: "work", ...n })),
    links: [[0, 5], [0, 6], [0, 7], [1, 0], [1, 8], [1, 9], [1, 2], [2, 9], [2, 10], [3, 11], [3, 4]],
  };
  const skyEl = $("#sky"), tags = SKY.nodes.map((n, i) => { const b = document.createElement("button"); b.type = "button"; b.className = n.type; skyEl.append(b); return b; });
  let skyOn = null, skyAt = Infinity, skyTouched = false, skyTurn = 0;
  const around = (i) => new Set([i, ...SKY.links.filter((l) => l.includes(i)).map((l) => l[0] === i ? l[1] : l[0]).filter((j) => i !== 1 || j !== 2), ...(i === 1 ? [5, 6, 7] : [])]); // Vue projects are JavaScript too
  function skyPlaces(w, h) { const tall = w < 700 || h > w, R = Math.max(20, Math.min(40, w * .026)); return SKY.nodes.map((n, i) => { const at = (q) => tall ? q.tall : q.wide, [x, y] = at(n), r = n.type === "work" ? R * .42 : R;
    let down = 0; SKY.links.forEach((l) => { if (!l.includes(i)) return; const [a, b] = at(SKY.nodes[l[0] === i ? l[1] : l[0]]); down += (b - y) * h / Math.hypot((a - x) * w, (b - y) * h); }); tags[i].classList.toggle("up", tall && n.tallUp || down > 0); // the name goes where fewer lines are
    tags[i].style.cssText = `left:${x * 100}%;top:${y * 100}%;--r:${r}px`; return { x, y, r, type: n.type }; }); }
  function skyLabels() {
    const ps = K.projects(), name = (n) => n.name || (n.key ? K.t(n.key) : ps[n.work] ? ps[n.work].title : "");
    SKY.nodes.forEach((n, i) => { const b = tags[i]; b.textContent = name(n); if (n.type === "learn") { const s = document.createElement("small"); s.textContent = K.t("d.learn"); b.append(s); } if (n.type !== "work") b.setAttribute("aria-label", name(n) + (n.type === "learn" ? ` (${K.t("d.learn")})` : "") + ": " + [...around(i)].filter((j) => SKY.nodes[j].type === "work").map((j) => name(SKY.nodes[j])).join(", ")); });
    const r = skyEl.getBoundingClientRect(), at = skyPlaces(r.width, r.height);
    // without WebGL the lines are drawn plainly
    if (root.classList.contains("no-dots")) { const old = $("svg", skyEl); if (old) old.remove(); skyEl.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true">${SKY.links.map(([a, b]) => `<line x1="${at[a].x * 100}%" y1="${at[a].y * 100}%" x2="${at[b].x * 100}%" y2="${at[b].y * 100}%"/>`).join("")}</svg>`); }
  }
  function skyMark(on) { const set = on === null ? null : around(on); skyEl.classList.toggle("has-on", !!set); tags.forEach((b, i) => { b.classList.toggle("is-on", !!set && set.has(i)); b.classList.toggle("is-main", i === on); }); return set; }
  function skyLight(on) {
    if (on === skyOn) return; skyOn = on; const set = skyMark(on), s = E && E.shape; if (!s || !s.group) return; const c = s.c, g = s.group, m = E.mixK;
    for (let i = 0; i < N; i++) {
      const k = g[i], l = k >= 100 ? SKY.links[k - 100] : null; let to = s.c0[4 * i + 1];
      if (set) { const lit = k < 0 ? false : l ? set.has(l[0]) && set.has(l[1]) && (l.includes(on) || on === 1 && l.includes(0)) : set.has(k); to = k < 0 ? Math.min(248, to + 24) : lit ? l ? 0 : to : 222; if (l) c[4 * i] = lit ? 255 : 0; } else if (l) c[4 * i] = 0;
      c[4 * i + 2] += (c[4 * i + 1] - c[4 * i + 2]) * m; c[4 * i + 1] = to;
    }
    E.mixK = 0; dirty = true;
  }
  tags.forEach((b, i) => {
    const touch = () => { skyTouched = true; skyAt = Infinity; };
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { touch(); skyLight(i); } }); b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") skyLight(null); });
    b.addEventListener("focus", () => { touch(); skyLight(i); }); b.addEventListener("blur", () => skyLight(null));
    b.addEventListener("click", () => { const n = SKY.nodes[i], j = stops.findIndex((s) => s.frame !== undefined && s.frame === n.work); if (n.work !== undefined && j > 0 && (K.env.finePointer || skyOn === i)) links[j].click(); else { touch(); skyLight(i); } });
  });

  /* ---------- contact: the profile reads along, the sent letter flies away ---------- */
  let typing = null, nod = 0, act = null, actT = 0, planeT = 0;
  form.addEventListener("focusin", (e) => { typing = e.target.closest("input,textarea"); }); form.addEventListener("focusout", () => { typing = null; });
  form.addEventListener("input", () => { nod = 1; });
  function gaze(slot) { const r = typing.getBoundingClientRect(), y = r.top + r.height * (typing.tagName === "TEXTAREA" ? .35 : .6); return Math.max(-1, Math.min(1, (y - slot.top - slot.height * .46) / (H * .42))) * .17; }
  // the plane takes shape, leans back and leaves through the upper right corner
  function planeFit(r) { const t = E.t - planeT - 1.35, u = Math.max(0, t) / 1.25, k = Math.min(r.width / 1150, r.height / 900), b = Math.sin(Math.min(1, u * 2.4) * Math.PI) * 46, z = u * u * u; return { x: r.left + r.width / 2 - b + z * W * 1.35, y: r.top + r.height / 2 + b * .5 - z * H * .95 + Math.sin(E.t * 2.2) * 7, k: k * (1 + u * .12) }; }
  function letter() {
    if (document.activeElement) document.activeElement.blur(); if (!ready || cur.kind !== "side" || act) return;
    act = reduced ? "thanks" : "plane"; actT = planeT = E.t; if (W <= 900) cur.slot.scrollIntoView({ block: "center" }); aim({ spread: .4, dur: .8 }); if (!reduced) setTimeout(() => K.sfx.play("leave"), 1300);
  }
  let told = null;
  function status(key, kind, mail) {
    const say = $("#msgStatus"); say.textContent = key ? K.t(key) : "";
    if (mail) { const a = document.createElement("a"); a.href = "mailto:" + K.links.email; a.textContent = K.links.email; say.append(" ", a); }
    if (kind === "ok" && told !== "ok") letter(); told = kind; // a change of language repeats the status, not the flight
  }

  /* ---------- what happens by itself ---------- */
  function scenes() {
    const t = E.t, k = cur.kind;
    if (k === "shot" && view === "fig" && !manual && t > openAt) open();
    if (k === "kana") {
      if (t > next) { next = Infinity; if (got.size === KANA.length) got.clear(); do kanaN = (kanaN + 1) % KANA.length; while (got.has(kanaN)); praise = ""; aim({ sound: true }); }
      else if (t > kanaAt) { kanaN = (kanaN + 1) % KANA.length; praise = ""; aim(); }
      else if (trace.on && next === Infinity && t - trace.seen > 6) { const s = E.shape; for (let i = 0; i < N; i++) { s.c[4 * i + 2] = s.c[4 * i + 1]; s.c[4 * i + 1] = 0; s.c[4 * i] = s.c0[4 * i]; } E.mixK = 0; dirty = true; trace = { on: false, lit: 0, seen: 0 }; kanaAt = t + 5; }
    } else if (next < Infinity) { next = Infinity; praise = ""; }
    if (k === "sky" && t > skyAt) { skyLight(skyTurn++ % 6 === 5 ? null : (skyTurn - 1) % 6); skyAt = t + 2.6; }
    if (act && k !== "side") act = null;
    else if (act === "plane" && t - actT > 2.5) { act = "thanks"; actT = t; aim({ spread: .7, dur: 1.2 }); K.sfx.play("chord"); }
    else if (act === "thanks" && t - actT > 6.5) { act = null; aim({ sound: true }); }
  }

  /* ---------- headings ---------- */
  const words = [];
  function sample(w) {
    const box = w.el.getBoundingClientRect(), cs = getComputedStyle(w.el), fs = parseFloat(cs.fontSize), key = [w.el.textContent, Math.round(box.width), Math.round(box.height), fs].join();
    if (w.key === key || !box.width) return; w.key = key;
    const k = 3, pad = 4, c = document.createElement("canvas"); c.width = Math.ceil((box.width + pad * 2) * k); c.height = Math.ceil((box.height + pad * 2) * k);
    const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.font = `800 ${fs}px ${cs.fontFamily}`; g.textBaseline = "alphabetic";
    const asc = g.measureText("H").fontBoundingBoxAscent, walk = document.createTreeWalker(w.el, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walk.nextNode()) for (const m of walk.currentNode.data.matchAll(/[^\s-]+-?|-/g)) {
      range.setStart(walk.currentNode, m.index); range.setEnd(walk.currentNode, m.index + m[0].length);
      const r = range.getClientRects()[0]; if (r) g.fillText(m[0], r.left - box.left + pad, r.top - box.top + asc + pad);
    }
    const px = g.getImageData(0, 0, c.width, c.height).data, step = Math.max(E.dpr > 1.4 ? 1.7 : 2.1, fs / 27), home = []; let row = 0;
    for (let y = step / 2; y < box.height + pad * 2; y += step, row++) for (let x = row % 2 ? step : step / 2; x < box.width + pad * 2; x += step)
      if (px[(Math.floor(y * k) * c.width + Math.floor(x * k)) * 4 + 3] > 128) home.push(x - pad, y - pad);
    if (w.gl) E.drop(w.gl); w.gl = E.word(new Float32Array(home), home.length / 2); w.rad = step * .56; w.fs = fs; w.w = box.width; w.live = false;
  }
  function visibleWords() {
    return words.filter((w) => {
      const r = w.el.getBoundingClientRect(), on = w.gl && r.bottom > -20 && r.top < H + 20 && (w.el.parentNode !== stage || w.el.classList.contains("is-on"));
      if (on && !w.live) w.t0 = Math.max(E.t, wordsFrom); w.live = on; w.x = r.left; w.y = r.top; return on;
    });
  }

  /* ---------- start ---------- */
  const cv = $("#dots"), off = () => { ready = false; root.classList.add("no-dots"); root.classList.remove("dots-on", "intro"); cv.hidden = true; skyLabels(); };
  let timer = 0, wordsFrom = 0, intro = false, introEnd = 0;
  function later() { clearTimeout(timer); timer = setTimeout(() => { if (!ready) return; size(); words.forEach(sample); if ((cur.kind === "sky" || cur.kind === "sign") && slotSize() !== flat) aim(); }, 130); }
  function size() { W = innerWidth; H = innerHeight; E.resize(W, H, Math.min(devicePixelRatio || 1, 2) * quality); E.ptr[2] = Math.max(80, Math.min(170, Math.min(W, H) * .17)); }
  let quality = 1;
  function skip() { if (!intro) return; intro = false; wordsFrom = Math.min(wordsFrom, E.t + .1); words.forEach((w) => { if (w.live) w.t0 = Math.min(w.t0, wordsFrom); }); E.hurry(); root.classList.remove("intro"); }

  K.start(); K.bindForm(form, status); pick(true);
  try { E = window.DotsEngine(cv, N, { still: reduced }); } catch (e) { console.error(e); }
  if (!E) { off(); return; }
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); off(); });
  if (scrollY > 40) root.classList.remove("intro");

  root.classList.toggle("can-trace", !reduced);
  Promise.all([want(), document.fonts.load('800 60px "Unbounded"', "Aя")]).then(([s]) => {
    E.theme = THEMES[root.dataset.mode]; size();
    $$("[data-dot]").forEach((el) => words.push({ el, accent: el.dataset.dot === "accent", live: false })); words.forEach(sample);
    ready = true; root.classList.add("dots-on"); intro = root.classList.contains("intro");
    if (intro) { E.gal = 0; E.fly(s, cur.slot.getBoundingClientRect(), { delay: 1.45, spread: .95, dur: 1.05 }); E.gal = 0; wordsFrom = 2.1; introEnd = 2.4; }
    else { pick(true); aim(); }
    addEventListener("resize", later); new ResizeObserver(later).observe($("main"));
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach((n) => addEventListener(n, skip, { passive: true }));
    requestAnimationFrame((n) => { last = n; frame(n); });
    idle(() => { preload(root.dataset.mode); if (!reduced) S.figure(figureOf(K.projects()[0]) || "reel").catch(() => {}); });
  }).catch((e) => { console.error(e); off(); });

  /* ---------- pointer ---------- */
  let mx = -1e4, my = -1e4, on = 0, hold = 0, movedAt = -99;
  addEventListener("pointermove", (e) => { if (mx < -1e3) { E.ptr[0] = e.clientX; E.ptr[1] = e.clientY; } mx = e.clientX; my = e.clientY; on = 1; movedAt = E.t; }, { passive: true });
  ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, (e) => { if (e.pointerType !== "mouse") on = 0; }));
  root.addEventListener("pointerleave", () => { on = 0; });
  addEventListener("click", (e) => { if (!reduced && ready && e.clientX && !e.target.closest(".bar,.dock,input,textarea")) E.rips.push({ x: e.clientX, y: e.clientY, t0: E.t, life: 1.5, amp: 1.15, front: (a) => a * 560 }); });

  /* ---------- frame ---------- */
  let last = 0, slow = 0, frames = 0;
  function render() { if (ready) E.draw(cur.slot.getBoundingClientRect(), visibleWords()); }
  function frame(now) {
    if (!ready) return;
    const raw = (now - last) / 1000, dt = Math.min(.05, Math.max(.001, raw)); last = now; E.t += dt; if (E.gal >= 0) E.gal += dt;
    if (intro && E.t > introEnd) { intro = false; root.classList.remove("intro"); }
    // figures and side portraits follow the cursor or sway by themselves; the front portrait has turn 0 and stays still
    const r = cur.slot.getBoundingClientRect(), k = 1 - Math.exp(-5 * dt), use = on && E.t - movedAt < 6 ? 1 : 0; hold += (use - hold) * (1 - Math.exp(-2 * dt));
    const yaw = Math.sin(E.t * .55) * .13 * (1 - hold) + Math.max(-1, Math.min(1, (mx - r.left - r.width / 2) / (W * .42))) * .22 * hold, pitch = Math.sin(E.t * .41 + 1) * .035 * (1 - hold) + Math.max(-1, Math.min(1, (my - r.top - r.height * .45) / (H * .5))) * .12 * hold;
    const sh = E.shape; E.mixK = reduced ? 1 : Math.min(1, E.mixK + dt * 3.2); E.air = reduced ? (air.level(dt), 0) : air.level(dt);
    if (!reduced && sh) {
      const f = sh.face ? sh.turn : 0, y = sh.figure ? sh.yaw + sh.speed * (E.t - figureT) + yaw * 2 * hold : yaw * f, p = sh.figure ? -sh.tilt - pitch * 2 * hold : -pitch * f, q = sh.figure ? 1 - Math.exp(-3 * dt) : k;
      E.rot[0] += (y - E.rot[0]) * q; E.rot[1] += (p - E.rot[1]) * q;
      nod *= Math.exp(-9 * dt); E.roll += ((typing && cur.kind === "side" ? gaze(r) + nod * .035 : 0) - E.roll) * (1 - Math.exp(-7 * dt));
    }
    const g = 1 - Math.exp(-11 * dt); if (on) { E.ptr[0] += (mx - E.ptr[0]) * g; E.ptr[1] += (my - E.ptr[1]) * g; } E.ptr[3] += ((reduced || E.t - movedAt > .25 ? 0 : on) - E.ptr[3]) * (1 - Math.exp(-(E.t - movedAt > .25 ? 2.2 : 7) * dt)); // a resting cursor lets the dots go back
    if (!reduced) scenes();
    if (dirty) { dirty = false; E.recolor(); }
    render(); if (cursor) cursor.frame(dt);
    // slow device: first a smaller canvas, then fewer dots
    if (raw < .25) { slow += raw; if (++frames === 60) { const avg = slow / 60; if (avg > .024 && E.t > 3) { if (quality > .55) { quality -= .2; size(); } else if (E.share > .5) E.share -= .25; } slow = frames = 0; } }
    requestAnimationFrame(frame);
  }
})();
