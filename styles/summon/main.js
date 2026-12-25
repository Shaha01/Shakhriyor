/* ==========================================================
   SUMMON: the page. Scrolling draws the circles of the projects one after another; a stroke of the guest does the same faster.
   A closed circle starts the ritual, and the card of the project comes out of it. The picture lives in engine.js.
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, SE = window.SEALS, SND = window.SMSOUND, SFX = K.sfx, t = K.t, html = document.documentElement, PI = Math.PI;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = K.esc;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const text = (el, v) => { if (el && el.textContent !== v) el.textContent = v; }, flag = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); }, link = (a) => `href="${esc(a)}" target="_blank" rel="noopener"`;
  let live = html.classList.contains("live"), E = null;

  /* ---------- projects ---------- */
  const KNOWN = { "Shaha01/F1-Maps": "f1", "Shaha01/Weather-VUE": "weather", "Shaha01/CiniPhille": "cinema", "Shaha01/Cyberpunk2077-VUE": "night", "Shaha01/PingPong": "pong" };
  const raw = Object.fromEntries(K.site.projects.map((p) => [p.repo, p.studio || {}])), idOf = {}, by = {};
  const list = K.projects().sort((a, b) => ((raw[a.repo] || {}).order || 99) - ((raw[b.repo] || {}).order || 99)).map((p, i) => { const id = KNOWN[p.repo] || "x" + i; idOf[p.repo] = id; SE.add(id, p.repo); by[id] = p; return id; });
  const DECK = [...list, "kana"], M = DECK.length, title = (id) => (by[id] ? by[id].title : id === "kana" ? "Kanatabi" : id === "about" ? "Abrorov Shahriyor" : id), num = (id) => DECK.indexOf(id) + 1; window.SEALS_DECK = DECK;
  const icon = (id) => { const n = SE.rays(id); return `<svg viewBox="-104 -104 208 208" aria-hidden="true"><polygon points="${SE.sign(n, n < 7 ? 0.40 : n < 11 ? 0.62 : 0.74)}"/><circle r="26"/></svg>`; };
  const shot = (id) => { const c = id === "kana" ? "kana" : raw[by[id].repo] && raw[by[id].repo].clip; return c ? [`../studio/shots/${c}.webp`, `../studio/shots/${c}.mp4`] : [by[id].preview, ""]; };
  function stop(id) { // one stop: what is written while the circle is being drawn, the texts next to the card, the back of the card
    const p = by[id], kana = id === "kana", [img, film] = shot(id);
    return `<div class="stage"><div class="pad" data-pad></div>
      <div class="call"><p class="call__i" data-i="${id}"></p><p class="call__n" data-n="${id}"></p><p class="call__why" data-i18n="s.why.${SE.has(id) && !/^x/.test(id) ? id : "any"}"></p><p class="acts"><button class="btn btn--gold" type="button" data-summon="${id}"><svg aria-hidden="true"><use href="#i-kh"/></svg><span data-i18n="s.go"></span></button></p><p class="call__or" data-self></p></div>
      <article class="tell"><h2 id="h-${id}" tabindex="-1">${esc(title(id))}</h2>
        ${kana ? '<p class="tell__text" data-i18n="app.text"></p><p class="tell__kana" data-i18n="s.kana"></p>' : `<p class="tell__text" data-say="${id}"></p>`}
        <p class="tags">${kana ? '<span data-i18n="app.sub"></span><span data-i18n="app.status"></span>' : p.lang.split("·").map((s) => `<span>${esc(s.trim())}</span>`).join("")}</p>
        <p class="acts">${kana ? '<a class="btn btn--gold" href="#" data-link="telegram" target="_blank" rel="noopener"><span data-i18n="app.cta"></span></a>' : `${p.demo ? `<a class="btn btn--gold" ${link(p.demo)}><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn btn--deep" ${link(p.code)}><span data-i18n="projects.code"></span></a>`}<button class="btn btn--ink" type="button" data-flip="${id}" aria-expanded="false"><svg aria-hidden="true"><use href="#i-turn"/></svg><span data-i18n="s.flip"></span></button></p>
      </article>
      <button class="face" type="button" data-flip="${id}" tabindex="-1" aria-hidden="true"></button>
      <div class="back" id="back-${id}" data-back="${id}" role="group" aria-labelledby="h-${id}" hidden><div class="back__in">
        <div class="film"><img src="${esc(img)}" width="1280" height="800" alt="" loading="lazy">${film ? `<video data-src="${film}" muted loop playsinline preload="none" width="1280" height="800"></video>` : ""}</div>
        <h3>${esc(title(id))}</h3><p class="back__text" ${kana ? 'data-i18n="app.text"' : `data-long="${id}"`}></p><p class="back__meta" data-meta="${id}"></p>
        <p class="acts">${kana ? '<a class="btn btn--gold" href="#" data-link="telegram" target="_blank" rel="noopener"><span data-i18n="app.cta"></span></a>' : `${p.demo ? `<a class="btn btn--gold" ${link(p.demo)}><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn btn--deep" ${link(p.code)}><span data-i18n="projects.code"></span></a>`}<button class="btn btn--ink" type="button" data-unflip><svg aria-hidden="true"><use href="#i-turn"/></svg><span data-i18n="s.flipBack"></span></button></p>
      </div></div></div>`;
  }
  $("#projects").innerHTML = list.map((id) => `<section class="stop card-stop" id="m-${id}" data-place="${id}" aria-labelledby="h-${id}">${stop(id)}</section>`).join(""); $("#app").innerHTML = stop("kana");
  $("#deck").innerHTML = DECK.map((id) => `<button type="button" data-summon="${id}">${icon(id)}<span>${esc(title(id))}</span></button>`).join("");
  const sec = Object.fromEntries($$("[data-place]").map((el) => [el.dataset.place, el])), ORDER = ["top", ...DECK, "about", "contact", "end"];

  /* ---------- skills: what I write in and where it can be seen ---------- */
  const SKILLS = [["JavaScript", /javascript|vue/i], ["Vue, Pinia", /vue|pinia/i], ["Three.js", /three/i], ["Canvas", /canvas/i], ["SCSS", /scss/i], ["Python", null], ["AI / ML", "learn"]];
  function skills() { $("#skills").innerHTML = SKILLS.map(([n, re]) => { const where = re === "learn" ? t("s.learn") : re ? list.filter((id) => re.test(by[id].lang)).map(title).join(", ") : ""; return re && re !== "learn" && !where ? "" : `<li${re === "learn" ? ' class="is-new"' : ""}><b>${n}</b>${where ? `<span>${esc(where)}</span>` : ""}</li>`; }).join(""); }

  function words() {
    const now = Object.fromEntries(K.projects().map((p) => [idOf[p.repo], p])), L = K.lang(); for (const id of list) by[id] = now[id];
    $$("[data-say]").forEach((el) => { const p = by[el.dataset.say]; el.textContent = raw[p.repo][L] || p.desc; }); $$("[data-long]").forEach((el) => { el.textContent = by[el.dataset.long].desc; });
    $$("[data-meta]").forEach((el) => { const p = by[el.dataset.meta]; el.textContent = p ? [p.lang, p.updated && `${t("projects.updated")} ${p.updated}`].filter(Boolean).join(" · ") : t("app.status"); });
    $$("[data-i]").forEach((el) => { el.textContent = t("s.circle", { i: num(el.dataset.i), m: M }); }); $$("[data-n]").forEach((el) => { el.textContent = window.SMRAYS(SE.rays(el.dataset.n), L); });
    const touch = !K.env.finePointer; $("#lead").textContent = t(!live ? "s.leadFlat" : touch ? "s.leadTouch" : "s.lead"); $(".hero__or").textContent = t(live ? "s.goAll" : "s.goFlat"); $$("[data-self]").forEach((el) => { el.textContent = t(touch ? "s.selfTouch" : "s.self"); });
    $$(".deck button").forEach((b) => b.setAttribute("aria-label", t("s.call", { t: title(b.dataset.summon) }))); $$(".back").forEach((b) => { const v = $("video", b); if (v) v.setAttribute("aria-label", t("s.rec", { t: title(b.dataset.back) })); });
    skills(); sealSay(); stars(); $("#raysOut").textContent = free.n;
  }

  /* ---------- where the page is ---------- */
  const narrow = matchMedia("(max-aspect-ratio: 92/100)"), coarse = matchMedia("(pointer: coarse)"); let W = 1, Vh = 1, S = {}, pS = 0, here = "";
  function measure() {
    W = html.clientWidth; Vh = $(".stage").offsetHeight || innerHeight; S = {}; const top = (el) => el.getBoundingClientRect().top + scrollY;
    for (const id of ORDER) { const el = sec[id], T = top(el), H = el.offsetHeight, run = Math.max(1, H - Vh), card = el.classList.contains("card-stop"); S[id] = { id, el, T, H, card, from: T - 0.42 * Vh, a: T + run * (card ? 0.30 : 0), b: T + run - 0.02 * Vh, home: card ? T + run * 0.55 : id === "contact" ? T : id === "end" ? T : 0 };  if (narrow.matches && id === "about") Object.assign(S[id], { a: T - 0.12 * Vh, b: T + run, home: T + 1 }); }
    if (E) { E.room = [$(".bar").offsetHeight / Vh, $(".end__in").offsetTop / Vh]; const put = (el, o) => { for (const k in o) el.style.setProperty("--" + k, o[k].toFixed(1) + "px"); }, d = E.disc("draw"), e = E.disc("end"); put(html, { cx: d.x, cy: d.y, rx: d.rx, ry: d.ry, ex: e.x, ey: e.y, ex2: e.rx, ey2: e.ry });
      for (const id of [...DECK, "about"]) { S[id].fit = [E.room[0], 1 - (id === "about" ? 0.38 : $(".tell", sec[id]).offsetHeight / Vh)]; E.fit = S[id].fit; const c = E.cardRect("card"); put(sec[id], { fx: c.x, fy: c.y, fw: c.w, fh: c.h }); } }
  }
  const at = (y) => { let r = "top"; for (const id of ORDER) if (S[id] && y >= S[id].from) r = id; return r; };

  /* ---------- the story: which circle lies on the floor and which card stands in it ---------- */
  const P = { views: ["draw", "form", 0], draw: 0, gauge: 0, guest: 0, inkDrawn: 1, shade: 1, rite: null, card: 0, cardId: null, cardView: "card", open: 0, flip: 0, mouse: [0, 0] };
  const seen = new Set(), RITE = 2.7, NEED = 2.1; let act = null, onFloor = "", p = 0, now = 0, hot = [0, 0], last = {}, shade = 1, wave = null, chosen = null;
  const next = () => DECK.find((id) => !seen.has(id)) || DECK[0];
  const guest = { on: false, strokes: [], cur: null, len: 0, k: 0, g: 0, idle: 0, y: 0, closed: false, knob: [0, -0.62] }, free = { n: 8 };
  const sealOf = (id) => (id === "top" ? chosen || (chosen = next()) : id === "end" ? "free" + free.n : id);
  function lay(id, instant) { if (onFloor === id) return; onFloor = id; E.floor.seal(id.startsWith("free") ? { n: +id.slice(4), strokes: [] } : SE.seal(id), instant); p = 0; if (guest.strokes.length && !guest.closed) wipe(); }

  /* the first screen shows by itself what a line does here: the circle is drawn halfway and taken back, until the guest comes to the floor */
  let idle = 0; const TO = 0.47; function demo(dt, y) { idle += dt; const c = (idle - 1.4) % 11; return y > 0.3 * Vh || c < 0 ? Math.min(p, TO) : c < 2.6 ? TO * c / 2.6 : c < 7 ? TO : TO * clamp(1 - (c - 7) / 1.2); }

  function story(dt) {
    now += dt; const y = scrollY; pS = Math.abs(y - pS) < 0.5 ? y : pS + (y - pS) * (1 - Math.exp(-dt * 9)); const id = at(y), s = S[id], cardStop = s.card, inCard = cardStop && y >= s.a && y <= s.b + 0.10 * Vh; if (id !== here) where(id);
    if (id !== "top" && id !== chosen) chosen = null; const want = inCard ? id : null, busy = act && act.phase === "in" && act.mode === "rite";
    // the circle on the floor
    const lie = act ? act.id : sealOf(id); let to = 0; if (lie !== onFloor) { p = Math.max(0, p - dt / 0.35); if (guest.k > 0 && guest.closed) guest.k = Math.max(0, guest.k - dt / 0.4); if (p <= 0 && (guest.k <= 0 || !guest.closed)) { if (guest.closed) wipe(); lay(lie); } }
    else { if (act) to = 1; else if (cardStop) to = inCard ? 1 : y < s.a ? clamp((pS - s.from) / (s.a - s.from)) : 1 - clamp((pS - s.b) / (0.4 * Vh)); else if (id === "top") to = demo(dt, y); else if (id === "contact") to = clamp((pS - s.from) / (0.35 * Vh)); if (guest.on) to = 0; p += clamp(to - p, -dt / 0.4, dt / (want ? 0.85 : 0.55)); }
    // the card
    if (act) {
      if (act.phase === "in") { const was = act.t, rush = want !== act.id && !act.guest ? 2.6 : 1; act.t = Math.min(1, act.t + dt * rush / (act.mode === "rite" ? RITE : 0.85)); marks(was, act.t); if (act.t >= 1) { act.phase = "hold"; act.k = 1; } }
      if (act.t > (act.mode === "rite" ? 0.86 : 0.6)) act.open = Math.min(1, act.open + dt / 1.1);
      if (act.phase === "hold" && want !== act.id) { act.phase = "out"; if (flipped) turn(null); if (act.guest) hideMine(); } if (act.phase === "out") { act.k -= dt / 0.5; act.open = Math.max(0, act.open - dt / 0.3); if (act.k <= 0) act = null; }
    } else if (want && lie === onFloor && (p > 0.985 || (guest.closed && guest.on))) begin(want, guest.closed);
    const rite = act && act.mode === "rite" && act.phase === "in" ? act.t : null; P.rite = rite; P.cardId = act ? act.id : null; P.cardView = act && act.id === "about" ? "about" : "card"; if (act && S[act.id].fit) E.fit = S[act.id].fit; P.card = !act ? 0 : act.phase === "in" ? act.t : Math.max(act.k, 0); P.open = act ? act.open : 0;
    // the hand of the guest
    if (guest.on && !guest.closed) { guest.g += (clamp(guest.len / NEED) - guest.g) * (1 - Math.exp(-dt * 9)); idle = 0; if (id === "end") { if (guest.g > 0.97 && !guest.full) { guest.full = true; wave = 0; SFX.play("sm-close"); } } else { if (!guest.cur) { guest.idle += dt; if (guest.len > NEED * 0.3 && guest.idle > 1.6) guest.len = Math.min(NEED, guest.len + dt * NEED * 1.1); } if (guest.len >= NEED && guest.g > 0.97) close(); } if (Math.abs(y - guest.y) > 0.35 * Vh) wipe(true); }
    if (guest.fade) { guest.k = Math.max(0, guest.k - dt / 0.6); if (!guest.k) wipe(); }
    P.draw = p; P.gauge = guest.on ? guest.g : p * (lie === "contact" || id === "end" ? 0 : 1) * 0.0; P.guest = guest.k; P.inkDrawn = 1 - clamp(guest.k * 3); P.wave = wave == null ? null : (wave += dt / 1.6) >= 1 ? (wave = null) : wave;
    const f = ss(S.contact.from, S.contact.T + 0.05 * Vh, pS), e = ss(S.end.from, S.end.T, pS); if (e > 0) { P.views[0] = "form"; P.views[1] = "end"; P.views[2] = e; } else { P.views[0] = "draw"; P.views[1] = "form"; P.views[2] = f; }
    shade += ((f > 0.01 ? 0 : act && act.phase !== "out" ? 0 : 1) - shade) * (1 - Math.exp(-dt * 5)); P.shade = narrow.matches ? 0 : shade;
    // the back of the card
    if (flipped && act && act.id === flipped) { P.flip = Math.min(0.5, P.flip + dt / 0.55); if (P.flip >= 0.5 && !shown) showBack(flipped); } else if (!shown && P.flip > 0) P.flip = Math.max(0, P.flip - dt / 0.6);
    const text = act && act.id === id && (act.phase === "hold" || (act.phase === "in" && act.t > (act.mode === "rite" ? 0.80 : 0.35))); if (last.text !== (text ? id : "")) { if (last.text) sec[last.text].classList.remove("is-card"); last.text = text ? id : ""; if (text) s.el.classList.add("is-card"); flag(html, "is-told", text); }
    const calls = !act && !inCard && cardStop && y < s.a; flag(s.el, "is-call", calls || (cardStop && !act && guest.on)); if (last.call !== id) { if (last.call && sec[last.call]) sec[last.call].classList.remove("is-call"); last.call = id; }
    flag(html, "is-rite", rite != null && rite < 0.74); flag(html, "is-hand", guest.on && !guest.closed); const can = canDraw(); flag(html, "can-draw", can); knob(can, dt); SND.dark(rite == null ? 0 : ss(0.06, 0.22, rite) * (1 - ss(0.68, 0.82, rite))); if (E.floor.u.uPt) E.hover(can && !coarse.matches && !guest.cur ? E.pick(hot[0], hot[1]) : null, 1);
    if (!guest.cur) { P.mouse[0] += (mouse[0] - P.mouse[0]) * (1 - Math.exp(-dt * 8)); P.mouse[1] += (mouse[1] - P.mouse[1]) * (1 - Math.exp(-dt * 8)); } return P;
  }
  const mouse = [0, 0];
  let hasty = false; // from the keyboard the card comes at once
  function begin(id, hand) { const first = !seen.has(id); act = { id, mode: (first || hand) && !hasty && id !== "about" ? "rite" : "quick", phase: "in", t: 0, k: 1, open: 0, guest: !!hand }; hasty = false; seen.add(id); if (act.mode === "rite") { E.strike(); SFX.play("sm-close"); } else SFX.play("sm-card"); deck(); }
  function marks(a, b) { // sounds and lines at certain moments of the ritual
    if (act.mode !== "rite") { if (a < 0.7 && b >= 0.7) SFX.play("sm-card"); return; } const x = (k) => a < k && b >= k; if (x(0.13)) SFX.play("sm-rise"); if (x(0.70)) { SFX.play("sm-dawn"); E.speed(0.9); } if (x(0.93)) SFX.play("sm-card"); if (x(0.97) && act.guest) showMine();
    if (act.guest && act.jump != null && b > 0.25) { scrollTo(0, act.jump); pS = scrollY; act.jump = null; }
  }
  function where(id) { if (sec[here]) sec[here].classList.remove("is-here"); sec[id].classList.add("is-here"); if (id === "top" && here) { chosen = null; if (guest.closed) wipe(true); } here = id; html.dataset.at = id; deck(); const sect = DECK.includes(id) && id !== "kana" ? "first" : id; $$(".nav a").forEach((a) => { if (a.dataset.go === sect) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }
  function deck() { $$(".deck button").forEach((b) => { const id = b.dataset.summon; flag(b, "is-seen", seen.has(id)); if (id === here) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }

  /* ---------- moving between the stops: the circle is drawn again and the card comes ---------- */
  function travel(id, focus) {
    if (id === "first") id = list[0]; const el = sec[id]; if (!el) return; if (!live) { el.scrollIntoView({ behavior: K.env.reduced ? "auto" : "smooth", block: "start" }); if (focus) { const h = $("h1, h2", el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } return; }
    if (guest.on) wipe(true); if (flipped) turn(null); scrollTo(0, S[id].home); pS = scrollY; if (S[id].card) p = Math.min(p, 0.4); if (focus) { const h = $("h1, h2", el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); travel(g.dataset.go, !!g.closest(".nav")); return; }
    const c = e.target.closest("[data-summon]"); if (c) { travel(c.dataset.summon || sealOf("top")); SFX.play("sm-tile", 4); return; }
    const f = e.target.closest("[data-flip]"); if (f) { turn(f.dataset.flip, f); return; } if (e.target.closest("[data-unflip]")) turn(null);
  });
  $("#main").addEventListener("focusin", (e) => { if (!live) return; const el = e.target.closest(".card-stop"); if (!el || !e.target.closest(".tell")) return; const s = S[el.dataset.place]; if (s && (scrollY < s.a || scrollY > s.b)) { hasty = true; scrollTo(0, s.home); pS = scrollY; } }); // keyboard: the card comes to the focus

  /* ---------- the back of the card ---------- */
  let flipped = null, shown = null, opener = null, flyer = null;
  function turn(id, from) {
    if (id && id !== flipped) { if (flipped) turn(null); if (live && (!act || act.id !== id || act.phase !== "hold")) { if (act && act.id === id && act.t > 0.8) { /* it is nearly here */ } else return; } flipped = id; opener = from && from.classList.contains("btn") ? from : $(`.tell [data-flip="${id}"]`, sec[id]); opener.setAttribute("aria-expanded", "true"); flag(sec[id], "is-back", true); hideMine(); SFX.play("sm-flip"); if (!live) showBack(id); return; }
    if (!flipped) return; const old = flipped; flipped = null; opener.setAttribute("aria-expanded", "false"); flag(sec[old], "is-back", false); SFX.play("sm-flip"); if (shown) hideBack(old);
  }
  function showBack(id) {
    shown = id; const b = $("#back-" + id), v = $("video", b); b.hidden = false; if (v) { if (!v.src) v.src = v.dataset.src; if (!K.env.saveData && !K.env.reduced) v.play().catch(() => {}); v.onplaying = () => b.classList.add("is-film"); }
    if (flyer) flyer.cancel(); if (live) { const r = E.cardRect("card"), k = r.h / b.offsetHeight; flyer = b.animate([{ transform: `translate(-50%, -50%) perspective(1400px) rotateY(-90deg) scale(${k})` }, { transform: "translate(-50%, -50%) perspective(1400px) rotateY(0deg) scale(1)" }], { duration: 460, easing: "cubic-bezier(.2,.9,.25,1.12)" }); } $("[data-unflip]", b).focus({ preventScroll: true });
  }
  function hideBack(id) {
    const b = $("#back-" + id), v = $("video", b), had = b.contains(document.activeElement), end = () => { b.hidden = true; shown = null; if (had && opener) opener.focus({ preventScroll: true }); }; if (v) v.pause(); if (flyer) flyer.cancel(); if (!live) return end();
    const k = E.cardRect("card").h / b.offsetHeight; flyer = b.animate([{ transform: "translate(-50%, -50%) perspective(1400px) rotateY(0deg) scale(1)" }, { transform: `translate(-50%, -50%) perspective(1400px) rotateY(-90deg) scale(${k})` }], { duration: 260, easing: "ease-in", fill: "forwards" }); flyer.onfinish = () => { flyer.cancel(); flyer = null; end(); };
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && flipped && !html.classList.contains("sw-lock")) turn(null); });

  /* ---------- the hand: mouse anywhere on the circle; a finger from the golden dot, or sideways from any place of the circle ---------- */
  const canDraw = () => live && !act && !html.classList.contains("sw-lock") && !guest.fade && (here === "top" ? scrollY < 0.4 * Vh : here === "end" ? pS > S.end.T - 0.2 * Vh : S[here] && S[here].card && here !== "about" && scrollY < S[here].a && scrollY > S[here].T - 0.25 * Vh);
  function wipe(soft) { if (soft) { if (guest.k > 0) guest.fade = true; guest.on = false; guest.closed = false; guest.cur = null; SND.line(0, 0); return; } Object.assign(guest, { on: false, strokes: [], cur: null, len: 0, k: 0, g: 0, idle: 0, closed: false, full: false, fade: false, knob: [0, -0.62] }); E.floor.wipe(); SND.line(0, 0); }
  const keep = (q) => { const r = Math.hypot(q[0], q[1]); return r > 0.985 ? [q[0] * 0.985 / r, q[1] * 0.985 / r] : q; };
  function put(x, y) { // one more point of the line
    const q0 = E.pick(x, y), c = guest.cur; if (!q0 || !c) return; const q = keep(q0), l = c.pts[c.pts.length - 1]; if (!l) { c.pts.push(q); c.t.push(E.U.uTime.value); return; } const s = [mix(l[0], q[0], 0.55), mix(l[1], q[1], 0.55)], d = Math.hypot(s[0] - l[0], s[1] - l[1]); if (d < 0.006) return; c.raw.push(q); c.pts.push(s); c.t.push(E.U.uTime.value); guest.len += d; guest.idle = 0; c.v = d; guest.knob = s; E.floor.hit(l, s, E.U.uTime.value); SND.line(Math.hypot(s[0], s[1]), clamp(d * 40, 0.25, 1)); SFX.play("sm-tile", Math.round((1 - Math.hypot(s[0], s[1])) * 10)); return true;
  }
  let pid = null, start = null, quietAt = 0;
  function open(e) { if (!guest.on) { if (onFloor !== sealOf(here) && !DECK.includes(onFloor)) lay(sealOf(here)); wipe(); guest.on = true; guest.k = 1; guest.y = scrollY; } guest.cur = { pts: [], raw: [], t: [], v: 0 }; guest.strokes.push(guest.cur); guest.idle = 0; put(start[0], start[1]); }
  function down(e) {
    if (pid != null || !canDraw() || (e.pointerType === "mouse" && e.button) || guest.closed) return; const q = E.pick(e.clientX, e.clientY), dot = e.currentTarget === knobEl; if (!q || (!dot && Math.hypot(q[0], q[1]) > 1.12)) return; pid = e.pointerId; start = [e.clientX, e.clientY]; try { e.currentTarget.setPointerCapture(pid); } catch (x) { /* synthetic */ }
    if (e.pointerType === "mouse" || dot) { open(e); e.preventDefault(); }
  }
  function move(e) { if (e.pointerId !== pid) return; if (!guest.cur) { const dx = Math.abs(e.clientX - start[0]), dy = Math.abs(e.clientY - start[1]); if (dx + dy < 7) return; if (dy > dx) { pid = null; return; } /* down or up is scrolling */ open(e); } const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; let any = false; for (const q of evs.length ? evs : [e]) any = put(q.clientX, q.clientY) || any; if (any) E.floor.stroke(guest.strokes); clearTimeout(quietAt); quietAt = setTimeout(() => SND.line(0, 0), 90); if (e.pointerType !== "mouse" && e.cancelable) e.preventDefault(); }
  function up(e) { if (e.pointerId !== pid) return; pid = null; SND.line(0, 0); if (guest.cur && guest.cur.pts.length < 3) guest.strokes.pop(); guest.cur = null; guest.idle = 0; if (here === "end") note(); if (e.type === "pointercancel" && guest.len < 0.12) wipe(); }
  const knobEl = $("#knob"); for (const el of [...$$("[data-pad]"), knobEl]) { el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => el.addEventListener(n, up)); }
  knobEl.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  let knobOn = 0; function knob(can, dt) { const on = can && !guest.closed && !guest.cur; if (on !== !!knobOn) { knobOn = on; flag(knobEl, "is-on", on); } if (!can) return; const [x, y] = E.place(guest.knob[0], guest.knob[1], 0.15); knobEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }

  /* remember the circle: for the picture and for the seal of the letter */
  function note() { const all = guest.strokes.filter((s) => s.pts.length > 2); if (!all.length) return; mine = { n: E.floor.n, strokes: all.map((s) => s.pts.map((q) => [Math.round(q[0] * 1e3) / 1e3, Math.round(q[1] * 1e3) / 1e3])), k: even(all) }; try { sessionStorage.setItem("smCircle", JSON.stringify(mine)); } catch (e) { /* private mode */ } sealSay(); stars(); }
  /* the circle is closed */
  function close() {
    guest.closed = true; guest.cur = null; pid = null; guest.g = 1; SND.line(0, 0); if (navigator.vibrate && coarse.matches) navigator.vibrate(24); note();
    const id = onFloor, y = S[id].home; begin(id, true); if (here === "top" || Math.abs(scrollY - y) > 4) act.jump = y;
  }
  // how even the line is, 1..5: the share of trembling in the raw points against a smooth curve through them
  function even(strokes) {
    let e = 0, n = 0; for (const s of strokes) { const r = s.raw || []; if (r.length < 8) continue; const q = [r[0]]; for (const a of r) { const l = q[q.length - 1]; if (Math.hypot(a[0] - l[0], a[1] - l[1]) > 0.03) q.push(a); } for (let i = 2; i < q.length - 2; i++) { const m = [0, 1].map((k) => (-3 * q[i - 2][k] + 12 * q[i - 1][k] + 17 * q[i][k] + 12 * q[i + 1][k] - 3 * q[i + 2][k]) / 35); e += Math.hypot(q[i][0] - m[0], q[i][1] - m[1]); n++; } } if (!n) return 3; e /= n * (E && E.disc("draw").rx < 300 ? 1.7 : 1); even.last = e; return e < 0.0028 ? 5 : e < 0.0052 ? 4 : e < 0.0095 ? 3 : e < 0.016 ? 2 : 1; // on a small screen one pixel is a bigger part of the circle
  }
  let mine = null; try { mine = JSON.parse(sessionStorage.getItem("smCircle")); } catch (e) { /* nothing saved */ }
  const pic = (m) => `<svg viewBox="-104 -104 208 208" aria-hidden="true"><circle r="100"/>${m.strokes.map((s) => `<path d="${SE.path(s.filter((_, i) => i % 2 === 0 || i === s.length - 1), m.n)}"/>`).join("")}</svg>`;
  function stars() { if (!mine) return; $("#mineStars").innerHTML = Array.from({ length: 5 }, (_, i) => `<svg class="${i < mine.k ? "is-on" : ""}" style="--i:${i}" aria-hidden="true"><use href="#i-star"/></svg>`).join(""); $("#mineStars").setAttribute("aria-label", t("s.even", { k: mine.k })); $("#minePic").innerHTML = pic(mine); }
  function showMine() { if (!mine) return; stars(); const m = $("#mine"); m.hidden = false; m.classList.remove("is-on"); void m.offsetWidth; m.classList.add("is-on"); for (let i = 0; i < mine.k; i++) setTimeout(() => SFX.play("sm-star", i), 260 + i * 130); }
  function hideMine() { $("#mine").hidden = true; } $("#mineX").addEventListener("click", hideMine);
  function sealSay() { $("#sealPic").innerHTML = mine ? pic(mine) : SE.svg("contact"); $("#sealSay").textContent = t(mine ? "s.seal" : "s.sealNo"); }
  /* the circle of the guest as a picture */
  function save() {
    if (!mine) return; const c = document.createElement("canvas"), Z = 1200, g = c.getContext("2d"); c.width = c.height = Z; const G = g.createRadialGradient(Z / 2, Z / 2, 60, Z / 2, Z / 2, Z * 0.72); G.addColorStop(0, "#12a9b4"); G.addColorStop(0.62, "#0b4fae"); G.addColorStop(1, "#071d66"); g.fillStyle = G; g.fillRect(0, 0, Z, Z); g.translate(Z / 2, Z / 2 - 20); g.scale(5, 5); g.lineCap = g.lineJoin = "round";
    for (const [w, col] of [[4.4, "#5a2c00"], [3, "#ffcb3c"], [1.1, "#fff3c4"]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(0, 0, 100, 0, PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 94, 0, PI * 2); g.stroke(); for (const s of mine.strokes) g.stroke(new Path2D(SE.path(s, mine.n))); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#f6f3e4"; g.textAlign = "center"; g.font = "700 30px 'El Messiri', serif"; g.fillText("Abrorov Shahriyor · shaha01.github.io/Shakhriyor", Z / 2, Z - 34); c.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "circle.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  }
  $("#save1").addEventListener("click", save); $("#save2").addEventListener("click", () => { if (mine) save(); else toast(t("s.first")); });
  $("#wipe").addEventListener("click", () => { if (live) wipe(true); else if (pads.end) pads.end.wipe(); hideMine(); });
  const RAYS = [4, 5, 6, 8, 10, 12, 15, 20]; $$("[data-rays]").forEach((b) => b.addEventListener("click", () => { free.n = RAYS[clamp(RAYS.indexOf(free.n) + +b.dataset.rays, 0, RAYS.length - 1)]; text($("#raysOut"), String(free.n)); SFX.play("sm-tile", free.n); if (live && here === "end") { wipe(); lay("free" + free.n); } else if (pads.end) pads.end.draw(); }));

  /* ---------- the letter ---------- */
  const say = $("#msgStatus"), form = $("#msgForm"); let sent = false;
  K.bindForm(form, (key, kind, mail) => { say.className = "letter__say" + (kind ? " is-" + kind : ""); say.innerHTML = key ? t(key) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; if (key === "msg.sent" && !sent) { sent = true; fly(); } else if (key !== "msg.sent") sent = false; });
  async function fly() { // the sheet folds into a star and leaves
    if (!live) return; SFX.play("sm-fly"); const a = form.animate([{ transform: "perspective(1200px) rotateX(0) scale(1)", clipPath: "polygon(0 0, 50% 0, 100% 0, 100% 50%, 100% 100%, 50% 100%, 0 100%, 0 50%)", offset: 0 }, { transform: "perspective(1200px) rotateX(18deg) scale(.62)", clipPath: "polygon(12% 12%, 50% 0, 88% 12%, 100% 50%, 88% 88%, 50% 100%, 12% 88%, 0 50%)", offset: 0.32 }, { transform: "perspective(1200px) rotateX(0) rotate(180deg) scale(.24)", clipPath: "polygon(30% 30%, 50% 0, 70% 30%, 100% 50%, 70% 70%, 50% 100%, 30% 70%, 0 50%)", offset: 0.58 }, { transform: "translateY(-130vh) perspective(1200px) rotate(540deg) scale(.10)", clipPath: "polygon(30% 30%, 50% 0, 70% 30%, 100% 50%, 70% 70%, 50% 100%, 30% 70%, 0 50%)", offset: 1 }], { duration: 1500, easing: "cubic-bezier(.6,0,.6,1)", fill: "forwards" });
    setTimeout(() => { wave = 0; E.speed(0.8); }, 820); await a.finished; await sleep(700); a.cancel(); form.animate([{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "ease-out" });
  }

  /* ---------- messages, the version without 3D ---------- */
  const toastEl = $("#toast"); let toastId = 0; function toast(s) { toastEl.textContent = s; toastEl.classList.add("is-on"); clearTimeout(toastId); toastId = setTimeout(() => toastEl.classList.remove("is-on"), 4800); }
  function stills() { for (const id of ORDER) { const el = $(".stage", sec[id]) || sec[id]; if ($(".still", el)) continue; const b = document.createElement("picture"), has = !/^x/.test(id); b.className = "still"; b.innerHTML = has ? `<source media="(max-aspect-ratio: 9/10)" srcset="still/${id}-m.webp"><img src="still/${id}.webp" alt="" ${id === "top" ? "" : 'loading="lazy"'} decoding="async">` : '<img src="still/contact.webp" alt="" loading="lazy">'; el.prepend(b); } flatPad("top", () => SE.rays(DECK[0])); flatPad("end", () => free.n); }
  /* the calm page can be drawn on too: flat lines over the picture of the floor. Where the circle lies in the pictures (parts of the width and height): wide, phone */
  const DISC = { top: [[0.68, 0.6166, 0.275, 0.4362], [0.5, 0.4314, 0.4663, 0.1739]], end: [[0.5, 0.4793, 0.2078, 0.3223], [0.5, 0.3011, 0.4663, 0.1739]] }, pads = {};
  function flatPad(id, rays) {
    const pad = $("#" + id + " .pad"), im = $("#" + id + " .still img"); if (!pad || pads[id]) return; pad.innerHTML = '<svg viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true"></svg>'; const g = $("svg", pad); let pts = null, all = [], raw = [], el = null, at0 = null;
    const place = () => { const r = $("#" + id + " .stage").getBoundingClientRect(), iw = im.naturalWidth, ih = im.naturalHeight; if (!iw) return; const s = Math.max(r.width / iw, r.height / ih), d = DISC[id][iw < ih ? 1 : 0], x = (r.width - iw * s) / 2 + d[0] * iw * s, y = (r.height - ih * s) / 2 + d[1] * ih * s, a = d[2] * iw * s, b = d[3] * ih * s; Object.assign(pad.style, { left: x - a + "px", top: y - b + "px", width: a * 2 + "px", height: b * 2 + "px" }); }; im.addEventListener("load", place); addEventListener("resize", place); place();
    const q = (e) => { const r = pad.getBoundingClientRect(); return keep([(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]); }, draw = () => { g.innerHTML = all.concat(pts && pts.length > 1 ? [pts] : []).map((s) => { const d = SE.path(s, rays()); return `<path class="a" d="${d}"/><path d="${d}"/>`; }).join(""); flag(sec[id], "is-drawn", all.length || (pts && pts.length > 1)); };
    pad.addEventListener("pointerdown", (e) => { if (e.button) return; at0 = [e.clientX, e.clientY]; pts = [q(e)]; el = [pts[0]]; if (e.pointerType === "mouse") e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } });
    pad.addEventListener("pointermove", (e) => { if (!pts) return; const l = pts[pts.length - 1], a = q(e); el.push(a); if (Math.hypot(a[0] - l[0], a[1] - l[1]) < 0.015) return; pts.push([mix(l[0], a[0], 0.7), mix(l[1], a[1], 0.7)]); draw(); });
    const stop = (e) => { if (!pts) return; if (pts.length > 4 && e.type === "pointerup") { all.push(pts); raw.push({ pts, raw: el }); mine = { n: rays(), strokes: all, k: even(raw) }; sealSay(); if (id === "top") showMine(); } pts = null; draw(); }; pad.addEventListener("pointerup", stop); pad.addEventListener("pointercancel", stop); pads[id] = { draw, wipe() { all = []; raw = []; draw(); } };
  }
  function flat(why) { const was = here; live = false; if (E) E.stop(); E = null; html.classList.remove("live", "loading", "is-rite", "is-hand", "is-told", "can-draw"); html.classList.add("flat"); $$(".is-card, .is-call").forEach((x) => x.classList.remove("is-card", "is-call")); act = null; stills(); words(); if (was && was !== "top") sec[was].scrollIntoView(); if (why) toast(why); }

  /* ---------- start ---------- */
  $("#loadPic").innerHTML = SE.svg(DECK[0], "", 5); K.onLang(() => { words(); if (live) requestAnimationFrame(() => { if (E) measure(); }); }); K.start();
  let off = false; const pause = () => { const o = html.classList.contains("sw-lock"); if (!E || o === off) return; off = o; if (o) E.stop(); else E.start(); };
  async function launch() {
    if (!live) { stills(); html.dataset.ready = 1; return; }
    try {
      await Promise.race([Promise.all(["700 40px 'El Messiri'"].map((f) => document.fonts.load(f, "Aя"))).catch(() => {}), sleep(2500)]);
      const { createEngine } = await import($("[data-engine]").href), cv = $("#floor"), q = /[?&]q=(\d)/.exec(location.search);
      E = await createEngine({ canvas: cv, low: narrow.matches || coarse.matches, q: q ? +q[1] : null, face: "../studio/calm.webp", words: (id) => ({ title: title(id), n: SE.rays(id) }), plan: (dt) => (E && S.top ? story(dt) : P) }); E.onLost = () => flat(t("s.lost"));
      E.resize(cv.clientWidth, cv.clientHeight); measure(); const want = location.hash.slice(1), id = want === "projects" ? list[0] : want === "app" ? "kana" : sec[want] ? want : (/^m-/.test(want) && sec[want.slice(2)] && want.slice(2)) || "";
      E.card.scene(DECK[0]); lay(sealOf("top"), true); await E.ready(); if (id) { scrollTo(0, S[id].home); pS = scrollY; } let lw = cv.clientWidth, lh = cv.clientHeight, rs = 0; const re = () => { clearTimeout(rs); rs = setTimeout(() => { if (!live) return; const a = here || "top", f = S[a] ? (scrollY - S[a].T) / Math.max(1, S[a].H) : 0; const wide = cv.clientWidth !== lw; if (wide || cv.clientHeight !== lh) { lw = cv.clientWidth; lh = cv.clientHeight; E.resize(lw, lh); } measure(); if (wide && S[a]) { scrollTo(0, S[a].T + f * S[a].H); pS = scrollY; } }, 160); }; addEventListener("resize", re); new ResizeObserver(re).observe($("#main"));
      addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; hot[0] = e.clientX; hot[1] = e.clientY; mouse[0] = e.clientX / W * 2 - 1; mouse[1] = e.clientY / Vh * 2 - 1; if (e.target.closest && e.target.closest(".pad")) idle = 0; }, { passive: true }); new MutationObserver(pause).observe(html, { attributes: true, attributeFilter: ["class"] });
      E.F.uLay.value = id ? 1 : 0; E.start(); (async () => { for (const k of [...DECK.slice(1), "about"]) { await new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1500 }) : setTimeout(ok, 300))); if (!E) return; await E.warm(k); } })(); // the other cards are built while the guest looks at the first screen
    } catch (err) { console.warn("Summon: 3D is off,", err && err.message); flat(); }
    html.classList.remove("loading"); html.dataset.ready = 1;
  }
  launch();
  window.SM = { get E() { return E; }, P, S: () => S, travel, turn, seen, guest, DECK, fly, even, get act() { return act; },
    /* jump to a state at once: a stop, how far its circle is drawn, or the moment of the ritual (0..1), or the finished card */
    disc: DISC, jump(id, o = {}) { if (flipped) turn(null); const s = S[id]; wipe(); seen.clear(); act = null; scrollTo(0, s.card && o.draw == null ? s.home : s.card ? mix(s.from, s.a, o.draw) - 2 : s.home); pS = scrollY; here = ""; lay(id === "top" || id === "end" ? sealOf(id) : id, true); p = o.draw != null ? o.draw : s.card || id === "contact" ? 1 : 0; if (s.card && o.draw == null) { act = o.rite != null ? { id, mode: "rite", phase: "in", t: o.rite, k: 1, open: 0 } : { id, mode: "quick", phase: "hold", t: 1, k: 1, open: 1 }; seen.add(id); } E.F.uLay.value = 1; },
    /* a stroke without a hand: points of the unit disc */
    stroke(pts) { if (!guest.on) { wipe(); guest.on = true; guest.k = 1; guest.y = scrollY; } const s = { pts: [], raw: [], t: [] }, T0 = E.U.uTime.value; pts.forEach((q, i) => { const l = s.pts[s.pts.length - 1]; s.pts.push(q); s.raw.push(q); s.t.push(T0); if (l) { guest.len += Math.hypot(q[0] - l[0], q[1] - l[1]); E.floor.hit(l, q, T0); } guest.knob = q; }); guest.strokes.push(s); E.floor.stroke(guest.strokes); } };
})();
