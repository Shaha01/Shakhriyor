/* ==========================================================
   TUNNEL · main
   The scroll is the throttle. The page keeps two numbers: s, where the guest is in the tunnel (metres), and v, how
   fast he really moves (metres per second). Two ways to change them:
     scroll — the place follows the scroll bar with some weight, so a quick spin of the wheel is a burst of speed;
     gas    — the pedal, the space bar or a long press: the flight runs by itself and moves the scroll bar.
   Before every gate the way shrinks and the clock of the tunnel slows down, so the text can be read in peace.
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, TN = window.TN, SFX = K.sfx, env = K.env, t = K.t, root = document.documentElement, { TAU, clamp, mix, smooth, rng } = TN.m;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  K.addStrings({
    ru: { "t.go1": "Жми", "t.go2": "на газ", "t.name": "Шахриёр Аброров", "t.kmh": "км/ч", "t.gas": "Газ", "t.time": "время", "t.map": "Участки тоннеля", "t.gate": "Ворота {n} из {m}", "t.start": "Старт", "t.exit": "Выезд",
      "t.hint": "Скролл — это педаль. Или держи <kbd>пробел</kbd>", "t.hintTouch": "Держи палец, и полетишь", "t.hintGo": "Отпусти, чтобы остановиться", "t.hintNext": "Нажми: до следующих ворот",
      "t.w.f1": "асфальт, поребрики, лампы", "t.w.weather": "внутри грозовой тучи", "t.w.cinema": "восемь лент киноплёнки", "t.w.night": "улица вывесок", "t.w.pong": "стол и две ракетки", "t.w.kana": "тропа красных ворот", "t.w.other": "новый участок",
      "t.s.py": "пишу на нём", "t.s.ai": "изучаю сейчас", "t.signs": "Указатели: что где использую" },
    en: { "t.go1": "Step on", "t.go2": "the gas", "t.name": "Shahriyor Abrorov", "t.kmh": "km/h", "t.gas": "Gas", "t.time": "time", "t.map": "Stretches of the tunnel", "t.gate": "Gate {n} of {m}", "t.start": "Start", "t.exit": "Exit",
      "t.hint": "Scrolling is the throttle. Or hold <kbd>space</kbd>", "t.hintTouch": "Press and hold to fly", "t.hintGo": "Let go to stop", "t.hintNext": "Tap: fly to the next gate",
      "t.w.f1": "asphalt, kerbs and lamps", "t.w.weather": "inside a thundercloud", "t.w.cinema": "eight strips of film", "t.w.night": "a street of signs", "t.w.pong": "a table and two bats", "t.w.kana": "the path of red gates", "t.w.other": "a new stretch",
      "t.s.py": "I write in it", "t.s.ai": "learning it now", "t.signs": "Road signs: what I use and where" },
    uz: { "t.go1": "Gazni", "t.go2": "bos", "t.name": "Shahriyor Abrorov", "t.kmh": "km/soat", "t.gas": "Gaz", "t.time": "vaqt", "t.map": "Tunnel qismlari", "t.gate": "{m} tadan {n}-darvoza", "t.start": "Start", "t.exit": "Chiqish",
      "t.hint": "Aylantirish — bu gaz pedali. Yoki <kbd>probel</kbd>ni bosib tur", "t.hintTouch": "Bosib tur, uchib ketasan", "t.hintGo": "To'xtash uchun qo'yib yubor", "t.hintNext": "Bos: keyingi darvozagacha",
      "t.w.f1": "asfalt, porebrik va chiroqlar", "t.w.weather": "momaqaldiroq buluti ichida", "t.w.cinema": "sakkizta kinotasma", "t.w.night": "yozuvlar ko'chasi", "t.w.pong": "stol va ikki raketka", "t.w.kana": "qizil darvozalar yo'li", "t.w.other": "yangi qism",
      "t.s.py": "unda yozaman", "t.s.ai": "hozir o'rganyapman", "t.signs": "Yo'l belgilari: nimani qayerda ishlataman" },
  });

  /* ---------- the road: a stretch for every project of config.js ---------- */
  const KNOWN = { "Shaha01/F1-Maps": ["f1", "f1"], "Shaha01/Weather-VUE": ["weather", "weather"], "Shaha01/CiniPhille": ["cinema", "cinema"], "Shaha01/Cyberpunk2077-VUE": ["night", "night"], "Shaha01/PingPong": ["pong", "pong"] };
  const GEL = { start: [0.2, 0.1, 0.6], f1: [0.85, 0.2, 0.14], weather: [0.35, 0.6, 1.2], cinema: [0.9, 0.42, 0.16], night: [0.95, 0.75, 0.05], pong: [0.35, 0.45, 1], kana: [1, 0.45, 0.25], other: [0.1, 0.7, 0.9], hall: [1, 0.62, 0.35], exit: [1, 0.7, 0.5] };
  const TINT = { start: "#ff2a6d", f1: "#ff3b30", weather: "#7cc4ff", cinema: "#ffab4a", night: "#ffd400", pong: "#6f9bff", kana: "#ff6a3d", other: "#2ad4e8", hall: "#ffc27a", exit: "#ffb38a" };
  const order = new Map((K.site.projects || []).map((p) => [p.repo, (p.studio && p.studio.order) || 99]));
  const works = K.projects().sort((a, b) => order.get(a.repo) - order.get(b.repo)), total = works.length + 1;
  const app = $("#app"); works.forEach((p, i) => {
    const [kind, shot] = KNOWN[p.repo] || ["other", ""], el = document.createElement("section"); el.className = "stop"; el.id = i ? "p-" + (shot || i) : "projects"; el.dataset.kind = kind; el.dataset.shot = shot; el.dataset.repo = p.repo;
    el.innerHTML = `<div class="panel"><p class="kick"><i></i><span data-gate></span><span data-i18n="t.w.${kind}"></span></p><h2 class="name">${K.esc(p.title)}</h2><p class="say" data-desc></p><p class="meta"><span>${K.esc(p.lang || "")}</span><span data-upd></span></p><p class="acts">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn btn--line" href="${K.esc(p.code)}" target="_blank" rel="noopener"><span data-i18n="projects.code"></span></a></p></div>`;
    app.before(el);
  });
  const EL = $$(".stop"), world = TN.build(EL.map((e) => e.dataset.kind)), secs = world.secs;
  const STOPS = EL.map((el, i) => ({ el, i, sec: secs[i], kind: el.dataset.kind, panel: $(".panel", el), name: $(".name", el), flow: el.classList.contains("stop--flow"), a: 0, b: 0, y0: 0, y1: 0, g: secs[i].s1, vis: -1, slant: 0 }));
  STOPS.forEach((e, i) => { const g = $("[data-gate]", e.el); if (g) e.gate = g; e.shot = e.el.dataset.shot || ""; e.n = i; });
  const HALL = STOPS.find((e) => e.kind === "hall"), EXIT = STOPS[STOPS.length - 1]; HALL.g = HALL.sec.s1 - 46;

  /* ---------- texts ---------- */
  function texts() {
    const list = K.projects(), small = innerWidth < 760 || innerHeight < 700, l = K.lang();
    STOPS.forEach((e) => {
      if (e.gate) e.gate.textContent = t("t.gate", { n: e.n, m: total }); const p = list.find((q) => q.repo === e.el.dataset.repo); if (!p) return;
      const raw = K.site.projects.find((q) => q.repo === p.repo), st = raw.studio; $("[data-desc]", e.el).textContent = small && st ? st[l] || st.ru : p.desc; $("[data-upd]", e.el).textContent = p.updated ? t("projects.updated") + " " + p.updated : "";
    });
    $$("[data-go]").forEach((r) => { r.innerHTML = [...t("t.go" + r.dataset.go)].map((c) => c === " " ? "<i class='sp'></i>" : `<i>${c}</i>`).join(""); r.setAttribute("aria-hidden", "true"); });
    const uses = (w) => list.filter((p) => (p.lang || "").includes(w)).map((p) => p.title).join(", ");
    $("#signs").setAttribute("aria-label", t("t.signs"));
    $("#signs").innerHTML = [["Vue", uses("Vue"), 0], ["Three.js", uses("Three.js"), 1], ["Canvas", uses("Canvas"), 2], ["Python", t("t.s.py"), 0], ["AI / ML", t("t.s.ai"), 3]].filter((x) => x[1]).map(([n, d, a]) => `<li class="sign${a === 3 ? " sign--work" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${a === 3 ? "M12 3l10 18H2zM12 10v5M12 17.5v1" : "M12 21V4M5 11l7-7 7 7"}" ${a === 1 ? 'transform="rotate(45 12 12)"' : a === 2 ? 'transform="rotate(-45 12 12)"' : ""}/></svg><b>${n}</b><span>${K.esc(d)}</span></li>`).join("");
    $$(".stop--flow .name em").forEach((m) => { m.innerHTML = m.textContent.split(" ").map((w) => `<span class="nb">${K.esc(w)}</span>`).join(" "); }); // a word with a hyphen stays whole
    $$(".map__t").forEach((m, i) => (m.textContent = label(STOPS[i]))); hint(); measure();
  }
  const label = (e) => e.kind === "start" ? t("t.start") : e.kind === "hall" ? t("nav.about").replace(/<[^>]+>/g, "") : e.kind === "exit" ? t("nav.contact") : e.kind === "kana" ? "Kanatabi" : (works[e.n - 1] || {}).title;

  /* ---------- the map: real cuts of the tunnel ---------- */
  const SH = TN.shapeData(), icon = (sh) => { let d = "", m = 0; const o = sh * 2 * TN.SHAPE_N * 4; for (let i = 0; i < TN.SHAPE_N; i++) m = Math.max(m, Math.abs(SH[o + i * 4]), Math.abs(SH[o + i * 4 + 1] - (sh === TN.shapeNames.indexOf("tall") ? 4.5 : 0))); const dy = sh === TN.shapeNames.indexOf("tall") ? 4.5 : 0; for (let i = 0; i < TN.SHAPE_N; i += 2) d += (i ? "L" : "M") + (12 + SH[o + i * 4] / m * 9).toFixed(1) + " " + (12 - (SH[o + i * 4 + 1] - dy) / m * 9).toFixed(1); return d + "Z"; };
  $("#mapList").innerHTML = STOPS.map((e) => `<li><a class="map__a" href="#${e.el.id}" style="--c:${TINT[e.kind]}"><span class="map__t"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.kind === "exit" ? "M3 17h18M6 17a6 6 0 0 1 12 0M12 5v3M4.5 8.5l2 2M19.5 8.5l-2 2" : icon(e.sec.sh)}"/></svg></a></li>`).join("");
  const mapA = $$(".map__a");

  /* ---------- scroll <-> place ---------- */
  let vh = 1, vw = 1, maxY = 1, phone = false, baseFov = 58;
  const ease = (x) => mix(x, x * x * (3 - 2 * x), 0.9);
  function measure() {
    vh = innerHeight; vw = innerWidth; phone = vw / vh < 0.95; baseFov = phone ? 74 : vw / vh < 1.35 ? 66 : 58; maxY = Math.max(1, root.scrollHeight - vh);
    const tan = Math.tan(baseFov * Math.PI / 360), asp = vw / vh, dist = (w, share) => w / (2 * tan * asp * share);
    STOPS.forEach((e) => {
      const top = e.el.getBoundingClientRect().top + scrollY; e.y0 = top;
      if (e.kind === "start") { e.a = 0; e.b = 1.5; e.y1 = vh * 0.12; e.y0 = 0; }
      else if (e.kind === "exit") { e.a = e.sec.s1 + 34; e.b = e.a + 40; e.y1 = maxY; e.y0 = Math.min(top, maxY - 2); }
      else if (e.kind === "hall") { const d = phone ? dist(6.4, Math.min(1, 0.56 / asp)) : Math.max(dist(6.4, 0.42), 6.4 / (2 * tan * 0.86)); e.a = e.g - d * 1.05; e.b = e.g - d * 0.94; e.y1 = top + Math.max(vh * 0.3, $(".about", e.el).offsetHeight - vh); }
      else { const d = Math.max(dist(TN.SCREEN.w * 2, phone ? Math.min(0.9, 0.47 / asp) : asp < 1.35 ? 0.5 : 0.41), 5.6); e.a = e.g - d * 1.1; e.b = e.g - d * 0.93; e.y1 = top + vh * 0.8; }
    });
    // the big words and the names must fit their column
    const go = $("#go"); go.style.fontSize = ""; { const w = Math.max(...$$(".go__row", go).map((r) => r.offsetWidth)), box = vw * 0.93; if (w > box) go.style.fontSize = Math.floor(parseFloat(getComputedStyle(go).fontSize) * box / w) + "px"; }
    STOPS.forEach((e) => { if (!e.name) return; e.name.style.fontSize = ""; const box = e.name.parentElement.clientWidth, word = Math.max(...e.name.textContent.split(/\s+/).map((w) => w.length)), f = parseFloat(getComputedStyle(e.name).fontSize), need = word * f * 0.64; if (need > box) e.name.style.fontSize = Math.floor(f * box / need) + "px"; });
    letters();
  }
  const S = (y) => { for (let i = 0; i < STOPS.length; i++) { const e = STOPS[i], n = STOPS[i + 1]; if (y <= e.y1 || !n) return mix(e.a, e.b, clamp((y - e.y0) / (e.y1 - e.y0))); if (y < n.y0) return mix(e.b, n.a, ease((y - e.y1) / (n.y0 - e.y1))); } return EXIT.b; };
  const Y = (s) => { for (let i = 0; i < STOPS.length; i++) { const e = STOPS[i], n = STOPS[i + 1]; if (s <= e.b || !n) return mix(e.y0, e.y1, clamp((s - e.a) / (e.b - e.a))); if (s < n.a) { let lo = 0, hi = 1; const q = (s - e.b) / (n.a - e.b); for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (ease(m) < q) lo = m; else hi = m; } return mix(e.y1, n.y0, (lo + hi) / 2); } } return maxY; };
  const home = (e) => (e.kind === "start" ? 0 : Math.round(e.flow ? e.y0 : mix(e.y0, e.y1, 0.3)));

  /* ---------- engine; without WebGL 2 or with reduced motion the page is a calm set of pictures ---------- */
  let E = null; const q = new URLSearchParams(location.search);
  const fp = env.reduced ? null : world; if (fp) { try { E = TN.engine($("#view"), world, TN.props(world), { keep: q.has("keep") }); } catch (e) { console.warn("tunnel: no WebGL", e); E = null; } }
  function calm() {
    root.classList.add("still"); root.classList.remove("fly"); $("#dash").hidden = true; EL.forEach((el) => { el.style.setProperty("--pic", `url(still/${el.dataset.kind === "other" ? "start" : el.dataset.kind}.webp)`); const p = $(".panel", el), repo = K.projects().find((x) => x.repo === el.dataset.repo), src = el.dataset.shot ? "../studio/shots/" + el.dataset.shot + ".webp" : repo && repo.preview; if (p && src && !$(".shot", el)) { const f = document.createElement("figure"); f.className = "shot"; f.innerHTML = `<img src="${src}" width="1440" height="900" alt="${K.esc($(".name", el).textContent)}" loading="lazy">`; p.after(f); } });
    STOPS.forEach((e) => { if (e.panel) { e.panel.style.cssText = ""; e.panel.removeAttribute("inert"); } }); $$("#go i").forEach((i) => (i.style.cssText = "")); root.style.setProperty("--c", TINT.start);
    const io = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) mark(STOPS[EL.indexOf(x.target)]); }), { rootMargin: "-45% 0px -45% 0px" }); EL.forEach((el) => io.observe(el)); root.dataset.ready = "1"; $("#boot").remove();
  }

  /* ---------- state of the flight ---------- */
  const st = { s: 0, v: 0, t: 0, tw: 0, fov: 58, shift: [0, 0], roll: 0, warp: 0, flash: 0, flashAt: 0, hit: [0, 0, 9, 0], film: [0, 0, 0, 0], lights: 0, blur: 0, expo: 1.05, dust: 1, slow: 1, ox: 0, oy: 0, lx: 0, ly: 0, screens: [], gels: [], ball: null };
  let mode = "scroll", gas = false, cruise = null, lastY = 0, cur = null, gear = 0, rpm = 0, px = 0, py = 0, mx = 0, my = 0, pan = "";
  const pics = new Map(); STOPS.forEach((e, i) => { st.gels[i] = [0, 0, 0]; });

  function pictures() { // stills first, a recording only for the gate ahead
    st.screens = [];
    STOPS.forEach((e) => {
      const man = e.kind === "hall"; if (!man && !e.shot && !e.el.dataset.repo) return; const d = e.g - st.s; if (d > 330 || d < -30) { if (pics.has(e) && pics.get(e).v) pics.get(e).v.pause(); return; }
      let p = pics.get(e); if (!p) { p = E.picture(); pics.set(e, p); const im = new Image(), repo = K.projects().find((x) => x.repo === e.el.dataset.repo); const put = () => { if (p.ok !== 2) E.upload(p, im, false); }; im.onload = () => (im.decode ? im.decode().then(put, put) : put()); im.src = man ? "../studio/calm.webp" : e.shot ? "../studio/shots/" + e.shot + ".webp" : (repo && repo.preview) || ""; }
      if (!man && e.shot && !env.saveData && d < 190) {
        if (!p.v) { const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.src = "../studio/shots/" + e.shot + ".mp4"; p.v = v; p.fresh = false; const tick = () => { p.fresh = true; v.requestVideoFrameCallback(tick); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else p.poll = true; }
        if (d > -1 && d < 120) { if (p.v.paused) p.v.play().catch(() => {}); } else if (!p.v.paused) p.v.pause();
        if ((p.fresh || p.poll) && p.v.readyState >= 2 && d < 90) { p.fresh = false; try { E.upload(p, p.v, true); } catch (x) { p.v.pause(); } }
      }
      const on = smooth(90, 20, d) * smooth(-1, 2, d); st.gels[e.i] = GEL[e.kind].map((c) => c * on); st.screens.push(man ? { s: e.g, pic: p, gel: GEL.hall, man: true, size: 3.3, y: phone ? 0.6 : 0.25 } : { s: e.g, pic: p, gel: GEL[e.kind] });
    });
  }

  /* ---------- hero letters: each one is a thing in the tunnel, the guest flies between them ---------- */
  let LET = []; function letters() { const c = [vw / 2, vh / 2], R = rng(11); LET = $$("#go i").map((el) => { el.style.transform = ""; const b = el.getBoundingClientRect(); return { el, x: b.left + b.width / 2 - c[0], y: b.top + b.height / 2 - c[1], d: 7 + R() * 13, on: 1 }; }); LET.on = -1; }
  function heroLetters() { const s = Math.max(0, st.s - 0.4), k = s < 24 ? Math.round(s * 100) : 2400; if (k === LET.on) return; LET.on = k; for (const l of LET) { const z = l.d - s; if (z < 0.6) { if (l.on) { l.el.style.visibility = "hidden"; l.on = 0; } continue; } if (!l.on) { l.el.style.visibility = ""; l.on = 1; } const f = l.d / z; l.el.style.transform = s ? `translate(${(l.x * (f - 1)).toFixed(1)}px,${(l.y * (f - 1)).toFixed(1)}px) scale(${f.toFixed(3)})` : ""; l.el.style.opacity = f > 3 ? clamp(1 - (f - 3) / 6) : 1; } }

  /* ---------- panels ---------- */
  function mark(e) { if (cur === e) return; cur = e; root.style.setProperty("--c", TINT[e.kind]); root.dataset.at = e.kind; mapA.forEach((a, i) => { if (i === e.i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); $$(".top__nav a").forEach((a) => { const h = a.getAttribute("href").slice(1), on = h === e.el.id || (h === "projects" && !!e.el.dataset.repo); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }
  function panels() {
    let best = STOPS[0], bd = 1e9, side = 0, sky = 0; const fast = 1 - smooth(26, 70, Math.abs(st.v));
    for (const e of STOPS) {
      const d = st.s < e.a ? e.a - st.s : st.s > e.b ? st.s - e.b : 0; if (d < bd) { bd = d; best = e; } if (e.kind === "start") { const o = 1 - smooth(3, 11, st.s); set(e, o, 1 + smooth(1, 12, st.s) * 0.35, 0, o > 0.6); continue; }
      if (e.flow) { const k = smooth(60, 6, d); if (e.kind === "hall") side = Math.max(side, k); else sky = k * 0.62; const o = Math.round(k * 20) / 20; if (o !== e.vis) { e.vis = o; e.el.style.setProperty("--o", o); } continue; }
      const inn = smooth(e.a - 17, e.a - 2.5, st.s), out = smooth(e.b + 0.4, e.b + 4.2, st.s), o = inn * (1 - out) * fast; side = Math.max(side, smooth(e.a - 62, e.a - 6, st.s) * (1 - smooth(e.g - 2, e.g + 24, st.s))); set(e, o, 0.9 + inn * 0.1 + out * 0.5, (1 - inn) * -46, o > 0.55);
    }
    mark(best); side *= 1 - st.warp; const sc = Math.max(side, sky * (1 - st.warp)).toFixed(2); if (sc !== pan) $("#scrim").style.opacity = pan = sc; return side;
  }
  function set(e, o, k, x, live) {
    o = Math.round(o * 50) / 50; if (o !== e.vis || o > 0) { e.panel.style.opacity = o; e.panel.style.transform = o ? `translate3d(${x.toFixed(1)}px,0,0) scale(${k.toFixed(4)})` : "none"; } e.vis = o; if (live !== e.live) { e.live = live; e.panel.style.pointerEvents = live ? "auto" : "none"; }
    if (o > 0 && e.name) { const sl = -Math.round(clamp(Math.abs(st.v) / 14) * 12); if (sl !== e.slant) { e.slant = sl; e.name.style.fontVariationSettings = `"slnt" ${sl}`; } }
  }

  /* ---------- the dial ---------- */
  const TICKS = 47, tk = []; $("#ticks").innerHTML = Array.from({ length: TICKS }, (_, i) => { const p = i / (TICKS - 1), a = Math.PI * (1.08 - 1.16 * p), r0 = 100, r1 = 108 + p * 10, x = Math.cos(a), y = -Math.sin(a); return `<line x1="${(120 + x * r0).toFixed(1)}" y1="${(118 + y * r0).toFixed(1)}" x2="${(120 + x * r1).toFixed(1)}" y2="${(118 + y * r1).toFixed(1)}" style="--p:${p.toFixed(3)}"/>`; }).join(""); tk.push(...$$("#ticks line"));
  const UP = [0, 42, 86, 134, 182, 230, 280], kmhEl = $("#kmh"), gearEl = $("#gear"), slowEl = $("#slowK"), shown = { k: -1, g: "", s: "", t: -1 };
  function dial() {
    const k = Math.round(Math.abs(st.v) * 3.6); let g = 0; if (k > 1) { g = 1; while (g < 7 && k > UP[g] + (gear > g ? -6 : 0)) g++; } if (g !== gear) { if (Math.abs(st.v) < 130 && g > gear && g > 1) SFX.play("tnShift"); gear = g; }
    const lo = UP[Math.max(0, g - 1)] || 0, hi = UP[g] || 350; rpm = g ? clamp(0.3 + 0.7 * (k - lo) / (hi - lo)) : 0.1; const name = st.warp > 0.5 ? "×" : g === 0 ? "N" : st.v < -0.5 ? "R" : String(g);
    if (k !== shown.k) { shown.k = k; kmhEl.textContent = k; } if (name !== shown.g) { shown.g = name; gearEl.textContent = name; gearEl.classList.remove("is-new"); void gearEl.offsetWidth; gearEl.classList.add("is-new"); }
    const on = Math.round(clamp(k / 350) * TICKS); if (on !== shown.t) { const a = Math.min(on, Math.max(0, shown.t)), b = Math.max(on, shown.t, 0); for (let i = a; i < b; i++) tk[i].classList.toggle("on", i < on); shown.t = on; }
    const s = st.slow > 0.97 ? "" : "×" + st.slow.toFixed(2).replace(".", K.lang() === "en" ? "." : ","); if (s !== shown.s) { shown.s = s; $("#slow").classList.toggle("is-on", !!s); if (s) slowEl.textContent = s; }
  }
  const touch = !env.finePointer; let hintKey = "";
  function hint() { const k = gas ? "t.hintGo" : touch ? "t.hintTouch" : "t.hint"; $("#pedalHint").innerHTML = t(k); $("#pedal").title = t("t.hintNext"); hintKey = k; }

  /* ---------- pedal ---------- */
  const pedal = $("#pedal"); let downAt = 0;
  function press(on, soft) { if (on === gas && !soft) return; gas = on; root.classList.toggle("is-gas", on); if (on) { mode = "gas"; cruise = null; SFX.unlock && SFX.unlock(); } hint(); }
  function nextStop() { return STOPS.find((e) => e.a > st.s + 1.5) || EXIT; }
  function tap() { const n = nextStop(); cruise = n; mode = "gas"; }
  pedal.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); pedal.focus({ preventScroll: true }); try { pedal.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } downAt = performance.now(); press(true); });
  const up = () => { if (!gas) return; const quick = downAt && performance.now() - downAt < 260; downAt = 0; press(false); if (quick) tap(); };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => pedal.addEventListener(n, up)); pedal.addEventListener("click", (e) => { if (e.detail === 0 && !gas) tap(); }); pedal.addEventListener("contextmenu", (e) => e.preventDefault());
  const busy = (el) => el && el.closest && el.closest("a,button,input,textarea,select,label,[contenteditable],.sw,dialog");
  addEventListener("keydown", (e) => { if (!E || root.classList.contains("still")) return; if (e.code === "Space" && !e.ctrlKey && !e.altKey && !e.metaKey && (!busy(e.target) || e.target === pedal) && !document.querySelector(".sw.is-open")) { e.preventDefault(); if (!e.repeat) { downAt = performance.now(); press(true); } } else if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) release(); else if (e.key === "Escape") { release(); toggleMap(false); } });
  addEventListener("keyup", (e) => { if (e.code === "Space" && gas) { e.preventDefault(); up(); } }); addEventListener("blur", () => press(false));
  function release() { if (mode === "gas" || cruise) { press(false); cruise = null; mode = "scroll"; } }
  addEventListener("wheel", () => { if (!gas) release(); }, { passive: true });
  /* a long press on the empty tunnel is the pedal too */
  let hold = 0, hx = 0, hy = 0; const road = $("#road");
  const holdOff = () => { clearTimeout(hold); hold = 0; if (root.classList.contains("is-hold")) { root.classList.remove("is-hold"); downAt = 0; press(false); } };
  addEventListener("pointerdown", (e) => { if (!E || root.classList.contains("still") || e.button || busy(e.target) || !(e.target === document.body || e.target === root || road.contains(e.target) || e.target.id === "view")) return; if (e.pointerType === "mouse" && e.target.closest(".say,.name,.facts,.signs")) return; hx = e.clientX; hy = e.clientY; clearTimeout(hold); hold = setTimeout(() => { root.classList.add("is-hold"); downAt = 0; press(true); }, 300); });
  addEventListener("pointermove", (e) => { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; if (hold && !gas && Math.hypot(e.clientX - hx, e.clientY - hy) > 12) { clearTimeout(hold); hold = 0; } }, { passive: true });
  ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => { if (!root.classList.contains("is-hold")) { clearTimeout(hold); hold = 0; } else if (n === "pointerup" || !touch) holdOff(); })); addEventListener("touchend", holdOff); addEventListener("touchcancel", holdOff);
  addEventListener("touchmove", (e) => { if (gas && e.cancelable) e.preventDefault(); else if (mode === "gas" && !gas) release(); }, { passive: false }); addEventListener("contextmenu", (e) => { if (gas) e.preventDefault(); });

  /* ---------- links to stretches: the guest is thrown there through the tunnel ---------- */
  function go(e, focus) { release(); scrollTo(0, home(e)); if (Math.abs(S(home(e)) - st.s) > 60) SFX.play("tnGate"); if (focus) { const h = $("h1,h2", e.el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } try { history.replaceState(null, "", "#" + e.el.id); } catch (x) { /* file:// */ } }
  document.addEventListener("click", (ev) => { const a = ev.target.closest && ev.target.closest("a[href^='#']"); if (!a) return; const e = STOPS.find((x) => "#" + x.el.id === a.getAttribute("href")); if (!e) return; toggleMap(false); if (root.classList.contains("still")) return; ev.preventDefault(); go(e, ev.detail === 0); });
  document.addEventListener("focusin", (ev) => { if (root.classList.contains("still") || !root.dataset.ready) return; const el = ev.target.closest && ev.target.closest(".stop"), e = el && STOPS[EL.indexOf(el)]; if (e && !e.flow && !gas && e !== cur && ev.target !== $("h1,h2", el)) go(e); });
  const burger = $("#burger"); function toggleMap(on) { root.classList.toggle("map-open", on); burger.setAttribute("aria-expanded", String(!!on)); } burger.addEventListener("click", () => toggleMap(!root.classList.contains("map-open")));

  /* ---------- the world: lightning, start lights, the ball ---------- */
  let nextFlash = 3, flashT = 9, lit = 0, ballSide = 1, hitT = 9; const hitAt = [0, 0], ball = { s: 0, k: 3, x: 0, y: 0, z: 0, a: 0.24, b: 0.24, c: 0, col: [1, 0.93, 0.82], em: 1.7, al: 1, tex: -4, rot: 0, tilt: 0, per: 0, spin: 0 };
  function living(dt, dw) {
    const me = world.secAt(st.s), ahead = world.secAt(st.s + 60), r = secs.find((e) => e.id === "weather"); flashT += dt;
    if (r && (me === r || ahead === r) && Math.abs(st.v) < 200) { nextFlash -= dt; if (nextFlash < 0) { nextFlash = 4.5 + Math.random() * 4; flashT = 0; st.flashAt = clamp(st.s + 22 + Math.random() * 34, r.s0 + 4, r.s0 + (r.s1 - r.s0) * 0.72); SFX.play("tnThunder"); } } st.flash = flashT < 0.16 ? smooth(0, 0.16, flashT) * 1.5 : 1.5 * Math.exp(-(flashT - 0.16) * 2.6); if (st.flash < 0.004) st.flash = 0;
    const f = STOPS.find((e) => e.kind === "f1"); if (f) { const d = f.g - st.s, n = st.s > f.b + 0.6 ? 0 : d > 100 ? 0 : clamp(Math.ceil((92 - d) / 15), 0, 5); if (n > lit && Math.abs(st.v) < 130) SFX.play("tnLamp"); lit = st.lights = n; }
    const fv = Math.sign(st.v) * Math.min(Math.abs(st.v), 0.9); st.film[0] += (st.v - fv) * dt; st.film[1] = fv; // a frame a second or so
    const p = secs.find((e) => e.id === "pong"); st.ball = null; hitT += dw; if (p && st.s > p.s0 - 90 && st.s < p.s1 - 2) {
      const at = clamp(st.s + 17, p.s0 + 14, p.s1 - 3.2), T = 1.05, c = st.tw / T, i = Math.floor(c), k = c - i, side = i % 2 ? 1 : -1, h = (n) => Math.sin(n * 12.9898) * 0.5; ball.s = at; ball.x = side * (k * 2 - 1) * 7.2; ball.y = mix(h(i) * 2.2, h(i + 1) * 2.2, k) + Math.sin(k * Math.PI) * 1.1 - 0.4; st.ball = ball;
      if (i !== ballSide) { ballSide = i; hitT = 0; hitAt[0] = at; hitAt[1] = ball.y; if (Math.abs(st.v) < 130 && st.s > p.s0 - 10) SFX.play("tnTick", -side * 0.5); } st.hit = [hitAt[0], hitAt[1], hitT / 0.9, -side];
    }
  }

  /* ---------- quality: the picture gives way, the smoothness does not ---------- */
  const LV = [[1, 4], [1, 0], [0.82, 0], [0.68, 0], [0.55, 0]]; let lv = 0, times = [], late = 0, calmT = 0;
  function sizeUp() { const cap = Math.sqrt(2.3e6 / (vw * vh)), d = Math.min(window.devicePixelRatio || 1, phone ? 1.6 : 1.5, cap), [k, ms] = LV[lv]; E.size(vw * d * k, vh * d * k, ms); }
  function pace(dt) { if (document.hidden || dt > 0.2) return; times.push(dt * 1000); if (times.length < 45) return; const m = times.sort((a, b) => a - b)[22]; late = m > 20.5 ? 2 : times[38] > 25 ? late + 1 : 0; times = []; /* the middle frame is slow, or every sixth frame is late twice in a row */ if (late > 1 && lv < LV.length - 1 && !q.has("q")) { late = 0; lv += m > 34 ? 2 : 1; lv = Math.min(lv, LV.length - 1); sizeUp(); times.length = 0; } }

  /* ---------- one step of the flight ---------- */
  function step(dt, y) {
    const n = STOPS.find((e) => st.s < e.b) || EXIT;
    if (mode === "gas") {
      const inside = st.s >= n.a - 0.02 && st.s <= n.b && n.kind !== "start"; let want;
      if (gas || cruise) { want = n.kind === "start" ? 96 : inside ? Math.max(0.16, (n.b - n.a) / (n.kind === "exit" ? 5 : 8.5)) : Math.min(96, Math.sqrt(0.2 + 2 * 46 * Math.max(0, n.a - st.s))); if (st.s < 0) want = 96; if (cruise && st.s >= cruise.a - 0.05) { cruise = null; want = 0; } if (st.s >= EXIT.b - 0.05) { want = 0; if (!gas) mode = "scroll"; } }
      else want = 0; st.v += gas || cruise ? clamp(want - st.v, -140 * dt, 27 * dt) : -st.v * (1 - Math.exp(-dt * 2.1)); if (!gas && !cruise && Math.abs(st.v) < 0.25) { st.v = 0; mode = "scroll"; }
      st.s = Math.min(st.s + st.v * dt, EXIT.b); y = Y(st.s); if (Math.abs(y - scrollY) > 0.5) scrollTo(0, y); lastY = scrollY;
    } else {
      const gap = S(y) - st.s, far = Math.abs(gap), want = clamp(gap * 3.4, -Math.max(112, far * 1.9), Math.max(112, far * 1.9)); st.v += (want - st.v) * (1 - Math.exp(-dt * (far > 320 ? 3.2 : 8))); const d = st.v * dt; st.s += Math.abs(d) > far && far < 3 ? gap : d; if (far < 0.004 && Math.abs(st.v) < 0.05) { st.s = S(y); st.v = 0; } lastY = y;
    }
    const a = Math.abs(st.v); let near = 1e9; for (const e of STOPS) if (e.kind !== "start" && e.kind !== "exit") near = Math.min(near, st.s < e.a ? (e.a - st.s) / 34 : st.s > e.b ? (st.s - e.b) / 9 : 0);
    st.slow = mix(0.1, 1, smooth(0, 1, near)); const dw = dt * st.slow; st.t += dt; st.tw += dw; st.warp += (smooth(165, 420, a) - st.warp) * (1 - Math.exp(-dt * 9)); if (st.warp < 0.002) st.warp = 0; return dw;
  }
  let last = 0, wasIn = 0;
  function look(dt) {
    const side = panels(), sm = 1 - Math.exp(-dt * 5), a = Math.abs(st.v), out = smooth(EXIT.sec.s1 - 30, EXIT.sec.s1 + 30, st.s); px += (mx - px) * sm; py += (my - py) * sm;
    const e = cur; const sh = 1 - Math.exp(-dt * 14); st.shift[0] += ((phone ? 0 : side * (vw / vh < 1.35 ? 0.4 : 0.33)) - st.shift[0]) * sh; st.shift[1] += ((phone ? side * 0.40 : e.kind === "start" ? -0.06 : 0) * (1 - st.warp) - st.shift[1]) * sh; const still2 = Math.sin(st.t * 0.5) * 0.12;
    st.ox = px * 0.35 * (1 - side * 0.5) + still2 * 0.4; st.oy = -py * 0.22 + Math.sin(st.t * 0.7) * 0.07 + 0; st.lx = px * 0.6; st.ly = -py * 0.35 - (1 - side) * 0.15 + out * 1.2;
    const f = world.frame(st.s); st.roll += (clamp(-f.k * st.v * 0.17, -0.34, 0.34) - st.roll) * (1 - Math.exp(-dt * 4)); st.fov = baseFov + (phone ? 20 : 33) * smooth(8, 104, a) + st.warp * 16; st.blur = clamp((a - 22) / 90) * 0.13 + st.warp * 0.10; st.expo = 1.08 + st.warp * 0.1;
  }
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || E.gl.isContextLost()) { last = now; return; } const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0.001, 0.05); if (document.getElementsByClassName("sw is-open").length) return;
    const dw = step(dt, scrollY); living(dt, dw); look(dt); heroLetters(); pictures(); E.draw(st); dial(); pace(raw);
    const i = world.secAt(st.s).i; if (i !== wasIn) { if (Math.abs(st.v) < 200) SFX.play(secs[wasIn].id === "kana" && i > wasIn ? "tnBell" : "tnGate"); wasIn = i; } const w = secs[i].id === "weather" ? 1 - smooth(0.55, 0.9, (st.s - secs[i].s0) / (secs[i].s1 - secs[i].s0)) : 0; TN.motor.set({ v: st.v, gear, rpm, slow: st.slow, gas, rain: w, out: smooth(EXIT.sec.s1 - 40, EXIT.sec.s1 + 20, st.s) });
  }

  /* ---------- form, start ---------- */
  K.bindForm($("#msgForm"), (key, kind, mail) => { const o = $("#msgStatus"); o.className = "msg__status" + (kind ? " is-" + kind : ""); o.innerHTML = key ? K.esc(t(key)) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; });
  K.onLang(texts); K.start();
  if (!E) { calm(); return; }
  root.classList.add("fly"); measure(); let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { const keep = st.s, w0 = vw; if (innerWidth !== w0 || Math.abs(innerHeight - vh) > 120) { texts(); sizeUp(); scrollTo(0, Y(keep)); } }, 120); });
  $("#view").addEventListener("webglcontextlost", (e) => { e.preventDefault(); calm(); });
  const info = E.gl.getExtension("WEBGL_debug_renderer_info"), gpu = info ? String(E.gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ""; if (/intel|mali|adreno [1-6]|swiftshader|basic render/i.test(gpu) || phone) lv = 1; if (q.has("q")) lv = +q.get("q");
  try { history.scrollRestoration = "manual"; } catch (e) { /* old browser */ }
  const fonts = document.fonts ? Promise.race([Promise.all(['900 40px Geologica', '400 40px "Yuji Boku"', '400 40px "Dela Gothic One"'].map((f) => document.fonts.load(f, f.includes("Yuji") ? "あ" : f.includes("Dela") ? "夜" : "ЖG"))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve();
  const compiled = new Promise((r) => { const w = () => (E.ready() ? r() : setTimeout(w, 30)); w(); });
  Promise.all([fonts, compiled]).then(() => {
    if (!E.finish()) { calm(); return; } texts(); TN.paintGlyphs(E); TN.paintFilm(E); const h = STOPS.find((e) => "#" + e.el.id === location.hash); if (h) scrollTo(0, home(h)); st.s = S(scrollY); cur = null; sizeUp(); panels();
    const keep = st.s; secs.forEach((e) => { st.s = mix(e.s0, e.s1, 0.4); st.gels.forEach((g, i) => (st.gels[i] = [0.1, 0.1, 0.1])); look(0.016); E.draw(st); if (e.id === "kana") { st.v = 40; E.draw(st); st.v = 0; } }); E.gl.finish(); st.s = keep; st.v = 0; st.fov = baseFov; st.roll = 0; STOPS.forEach((e) => { e.vis = -1; }); look(1); pictures();
    root.dataset.ready = "1"; setTimeout(() => { const b = $("#boot"); if (b) b.remove(); }, 900); last = performance.now(); requestAnimationFrame(frame);
  });
  TN.app = { st, STOPS, secs, world, E, S, Y, step, look, living, pictures, panels, dial, heroLetters, home, press, go, get mode() { return mode; }, set mode(v) { mode = v; }, get lv() { return lv; }, set lv(v) { lv = v; sizeUp(); }, get cruise() { return cruise; } };
})();
