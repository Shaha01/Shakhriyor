/* ==========================================================
   НАСКВОЗЬ · page
   The page outside is quiet and white. A drop of amber glass lives on it, and through the glass
   you see what everything is made of. This file: the first wall with the name, its inner drawing, day and night, intro, input.
   Scrolling flies the camera from wall to wall: flight.js. Projects: xray.js, Kanatobi: kana.js, inside the drop: dive.js, the wall of the guest: contact.js, the screen as a window: window.js, the menu of narrow windows: menu.js.
   Data: KIT (config.js, i18n.js). Rendering: engine.js + shaders.js. Movement of the glass: drop.js. Sound: chime.js.
   ========================================================== */
(() => {
  "use strict";

  const K = window.KIT, G = window.GLASS, SFX = K.sfx;
  const { clamp, mix, smooth } = G.util;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement, body = document.body, reduced = K.env.reduced;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };
  const session = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } } };
  const narrow = () => innerWidth <= 720;

  /* ---------------------------------------------------------
     Texts of this style
     --------------------------------------------------------- */
  K.addStrings({
    ru: {
      "n.who": "Шахриёр Аброров",
      "n.lead": "Full Stack-разработчик. Снаружи виден интерфейс, внутри я построил всё остальное.",
      "n.sub": "Изучаю AI и машинное обучение, учусь в TSUE.",
      "n.cv": "Резюме PDF",
      "n.sky": "День или ночь",
      "n.hint": "Потяни каплю",
    },
    en: {
      "n.who": "Shahriyor Abrorov",
      "n.lead": "Full Stack developer. Outside you see the interface, inside I built everything else.",
      "n.sub": "Learning AI and machine learning, studying at TSUE.",
      "n.cv": "Resume PDF",
      "n.sky": "Day or night",
      "n.hint": "Pull the drop",
    },
    uz: {
      "n.who": "Shahriyor Abrorov",
      "n.lead": "Full Stack dasturchi. Tashqarida interfeys ko'rinadi, ichidagi qolgan hammasini ham o'zim quraman.",
      "n.sub": "AI va mashinaviy o'qitishni o'rganyapman, TSUE'da o'qiyman.",
      "n.cv": "Rezyume PDF",
      "n.sky": "Kun yoki tun",
      "n.hint": "Tomchini tort",
    },
  });
  const NAME = { ru: ["Шах", "риёр"], en: ["Shah", "riyor"], uz: ["Shah", "riyor"] };
  const LAYERS = { 7: ["vue", "scss", "js", "three", "glsl", "python", "ci"], 9: ["html", "vue", "scss", "js", "canvas", "three", "glsl", "python", "ci"] };

  /* ---------------------------------------------------------
     Engine
     --------------------------------------------------------- */
  const chime = window.GLASS_CHIME || (() => {}), ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back = (t, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  const cv = { world: $("#world"), glass: $("#glass") }, h1 = $("#name"), hero = $("#hero"), hint = $("#hint"), dot = $("#dot"), grip = $("#grip"), sky = $("#sky"), track = $("#track");
  const roomy = () => innerHeight >= 540; // too little height for a wall on one screen: the plain page scrolls instead
  const E = G.supported() && !reduced && roomy() ? G.create({ world: cv.world, glass: cv.glass, lite: !K.env.finePointer }) : null;
  const flat = () => { if (view && view.cam.on) view.stop(); if (E) menu.quit(); html.classList.add("is-flat"); html.classList.remove("is-gl", "is-fly", "fx"); body.classList.remove("is-boot"); track.style.height = ""; let at = null; if (flight) { const s = flight.stops[flight.state.near]; app.quit(); contact.quit(); work.quit(); at = dive.plain() || (flight.pos > 0.5 && s ? s.el : null); flight.awake = false; flight.undress(); } fitPlain(); if (flight) { if (at) at.scrollIntoView({ block: at.matches("li") ? "center" : "start" }); } }; // plain page without 3D: everything stays readable and works, and you stay where you are
  const fitPlain = () => { setName(); work.fitAll(); contact.fit(); };
  const S = E && E.S, drop = E && G.createDrop(E, onGlass), flight = E && G.createFlight(E, track, onFlight), W0 = E && E.wall("top"); // W0: the first wall, the one with the name
  let night = html.classList.contains("is-night"), ready = false, live = false, act = null, paused = false, time = 0; // live: the page may be used; act: a running scene (intro, change of the name)
  let tall = 70, dig = 46; // how high the letters stand, how deep their moulds are

  /* ---------------------------------------------------------
     The name: rows and size, then its relief
     --------------------------------------------------------- */
  function setName() {
    const n = NAME[K.lang()] || NAME.en, rows = narrow() ? n : [n.join("")];
    h1.setAttribute("aria-label", K.t("n.who"));
    h1.innerHTML = rows.map((r) => `<span data-row aria-hidden="true">${r}<i></i></span>`).join("");
    const g = parseFloat(getComputedStyle(hero.querySelector(".hero__foot")).left) || 24, H = hero.offsetHeight, wide = innerWidth - g * 2;
    h1.style.fontSize = "100px"; h1.style.lineHeight = rows.length > 1 ? ".90" : "1";
    const w = Math.max(...$$("[data-row]", h1).map((r) => r.offsetWidth)) - 4;
    const size = Math.min(95 * wide / w, rows.length > 1 ? H * 0.27 : H * 0.44); h1.style.fontSize = size.toFixed(1) + "px"; // raised lids look about 5% wider than the text on the page
    const base = $$("[data-row] i", h1).pop().getBoundingClientRect().bottom - h1.getBoundingClientRect().top; // last baseline inside the block
    const y = rows.length > 1 ? H * 0.545 : H * 0.605; h1.style.top = (y - base).toFixed(1) + "px";
    h1.style.left = ((innerWidth - (w + 4) * size / 100) / 2 + size * 0.004).toFixed(1) + "px";
  }
  let N = null, M = null;
  const SKY = { key: "sky", x: 0, y: 0, r: 11, wait: 0 };
  const carve = () => { setName(); const m = G.measureName(h1); return G.buildName(m, 1800).then((n) => ({ m, n })); }; // the relief is worked out in a side thread, nothing on the page stops meanwhile
  function relief(d, wait) { // wait: seconds before the beads fall into their places (0 = they are already there)
    M = d.m; N = d.n; tall = clamp(N.size * 0.235, 26, 78); dig = tall * 0.66;
    E.setName(W0, N, { x: h1.offsetLeft, y: h1.offsetTop });
    drop.setDots(W0, N.dots.map((d, i) => ({ x: d.x, y: d.y, r: d.r * 1.02, wait: wait ? wait + i * 0.13 : 0 }))); drop.setDots(null, [{ ...SKY, wait: live ? 0 : wait || 0 }]); skyBead();
  }
  const level = (v) => { W0.heights.fill(v); W0.T = Math.max(v, 0.01); };

  /* ---------------------------------------------------------
     The inner drawing: what every element looks like from inside.
     Red channel: code, green: lines, labels and tags, blue: labels that turn dark on a flooded plate.
     --------------------------------------------------------- */
  const inkCv = document.createElement("canvas"), ink = inkCv.getContext("2d"), pen = G.pen(ink), { tag, callout, outline, paragraph } = pen;

  function drawInk() {
    const W = innerWidth, H = hero.offsetHeight, k = Math.min(W < 800 ? 3 : 2.2, 4096 / Math.max(W, H)), c = ink;
    inkCv.width = Math.round(W * k); inkCv.height = Math.round(H * k); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.globalCompositeOperation = "lighter";
    const g = parseFloat(getComputedStyle(hero.querySelector(".hero__foot")).left) || 24, off = { x: h1.offsetLeft, y: h1.offsetTop };
    /* the grid the page is built on */
    pen.grid(W, H, Math.max(24, Math.round(W / 36)), g);
    /* letters full of code */
    const keys = LAYERS[N.letters.length] || LAYERS[9], fs = clamp(N.size * 0.036, 6.5, 12.5);
    const lines = (y) => { c.setLineDash([7, 6]); c.strokeStyle = "rgb(0,140,0)"; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); };
    [...new Set(N.letters.map((l) => l.row))].forEach((y) => { lines(off.y + y); lines(off.y + y - N.size * 0.52); lines(off.y + y - N.size * 0.7); });
    pen.letters(M, N, off.x, off.y, (i) => { const key = keys[i % keys.length]; return key === "glsl" ? E.glassSource.slice(E.glassSource.indexOf("void main(){\n  vec2 s")) : key === "html" ? $("#nav").outerHTML : window.GLASS_CODE[key].code; }, fs);
    c.globalCompositeOperation = "source-over";
    N.letters.forEach((l, i) => { const key = keys[i % keys.length], t = key === "glsl" ? "GLSL" : key === "html" ? "HTML" : window.GLASS_CODE[key].tag; callout(t, off.x + l.x1 - 1, off.y + l.y0, clamp(fs * 1.18, 8, 15)); });
    /* everything else: labels, links, handlers */
    $$(".nav [data-ink], .hero [data-ink]").forEach((el) => {
      if (el.dataset.ink !== "lead") return pen.label(el, el.dataset.ink); const r = el.getBoundingClientRect(), x = r.left, y = r.top, s = clamp(r.width / 46, 9.5, 13); if (!r.width) return;
      outline(x - 12, y - 14, r.width + 24, r.height + 26, 6); tag("<p data-i18n=\"n.lead\">", x - 12, y - 14, s * 0.92); c.fillStyle = "rgb(255,0,0)"; c.font = G.mono(s); paragraph(["ru", "en", "uz"].map((l) => `${l}: "${leadOf(l)}",`).join(" "), x, y + s, r.width, s * 1.5, Math.floor((r.height + 8) / (s * 1.5)));
    });
    E.setInk(W0, inkCv, { x: 0, y: 0, w: W, h: H });
  }
  const leadOf = (l) => ({ ru: "Full Stack-разработчик. Снаружи виден интерфейс, внутри я построил всё остальное.", en: "Full Stack developer. Outside you see the interface, inside I built everything else.", uz: "Full Stack dasturchi. Tashqarida interfeys ko'rinadi, ichidagi qolgan hammasini ham o'zim quraman." })[l];

  /* ---------------------------------------------------------
     Layout
     --------------------------------------------------------- */
  let solids = [], lastW = 0, lastH = 0, footTop = 1e4, holeR = 200;
  const fit = () => { lastW = innerWidth; lastH = innerHeight; E.resize(lastW, cv.world.clientHeight || lastH); };
  let job = 0;
  function layout(wait) { const my = ++job; flight.undress(); return carve().then((d) => { if (my === job) apply(d, wait); }); } // only the newest one counts
  function apply(d, wait) {
    const w = S.W, h = S.H; flight.undress(); fit(); if (ready && (w !== S.W || h !== S.H)) drop.stretch(S.W / w, S.H / h);
    nameMid = h1.offsetTop + h1.offsetHeight * 0.52; footTop = $(".hero__foot").getBoundingClientRect().top; low = $(".ctas").getBoundingClientRect().top - S.R0 * 1.34; relief(d, wait || 0); if (!act) level(tall);
    const [x0, y0, x1, y1] = N.box; first.door = { x: W0.at.x + (x0 + x1) / 2, y: W0.at.y + (y0 + y1) / 2 }; holeR = Math.min(S.W * 0.36, hero.offsetHeight * 0.27); Object.assign(W0.hole, first.door);
    solids = []; collect($("#nav"), null); collect(hero, W0); work.layout(collect); app.layout(collect); dive.layout(); contact.layout(collect); drawInk(); menu.resize(); flight.measure(); if (ready) flight.sync();
  }
  let nameMid = 0, low = 1e4; // middle of the name; the lowest place where the drop does not cover the buttons
  function homePath(t) { const w = S.W; return { x: w * (0.5 + (narrow() ? 0.20 : 0.27) * Math.sin(t * 0.21 + 0.9)), y: Math.min(nameMid + S.H * 0.075 * Math.sin(t * 0.37 + 0.4), E.onPlane(0, low, drop.m.z).y), k: 1.5, c: 1.9 }; }

  /* the first stop. Leaving it, the drop burns a hole into the wall, right through the letters */
  const first = E && flight.add({ id: "top", el: hero, wall: W0, dwell: 0.16, size: 1, door: { x: 0, y: 0 }, lift: () => W0.T, path: homePath, chase: (x, y) => y > 92 && y < hero.offsetHeight * 0.80,
    open(o, t) { const h = W0.hole; h.r = t > 0 ? holeR * smooth(0.07, 0.36, t) : 0; h.heat = smooth(0.03, 0.12, t) * (1 - 0.35 * smooth(0.34, 0.6, t)); } });
  const glassy = E && G.createShatter(E, drop, (n, v, x) => chime(n, v, x / S.W)); if (E) drop.breaker = (m, ux, uy, v) => { glassy.burst(m, ux, uy, v); quake = 1; };
  const work = G.createProjects({ E, drop, flight, host: $("#work"), chime, narrow, state: () => ({ time, live, night }) });
  const app = G.createKana({ E, drop, flight, chime, narrow }), dive = G.createDive({ E, drop, flight, chime, narrow, app }), contact = G.createContact({ E, drop, flight, chime, narrow, dive }), view = E && G.createWindow({ E, chime }), menu = G.createMenu({ E, drop, flight, view, work, chime }); // view: the eye of the visitor, by the tilt of a phone or by a camera

  /* raised buttons: sizes for the engine, and the label follows the lid of the block. Their places are measured once, at rest */
  let over = null, pressed = null;
  function collect(root, wall) { $$("[data-solid]", root).forEach((el) => { const r = el.getBoundingClientRect(); if (r.width) solids.push({ el, wall, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, z: 0, lift: +el.dataset.solid, top: +el.dataset.solid, up: live ? 1 : 0, tone: +(el.dataset.tone || 0) }); }); }
  function placeSolids(dt) {
    S.hud.length = 0; for (const w of S.walls) w.solids.length = 0; if (!live || dive.worlds.leaving) return;
    for (const s of solids) {
      const far = s.wall ? s.wall.h : S.camZ; if (s.wall && (!s.wall.on || far > S.camZ * 4 || far < S.camZ * 0.1)) continue;
      if (s.up < 1) s.up = Math.min(1, s.up + dt / 0.85); const g = s.up < 1 ? spring(s.up) : 1, wide = s.up < 1 ? 1 - Math.pow(1 - clamp(s.up * 2.1), 4) : 1; // after the intro: a dot on the page grows into a pill and stands up
      const want = pressed === s.el ? s.top * 0.34 : s.top; s.lift += (want - s.lift) * (1 - Math.exp(-dt * 26)); s.z = Math.max(0.3, s.lift * g);
      const k = s.z / Math.max(far - s.z, 1); s.el.style.setProperty("--px", ((s.x - S.camX) * k).toFixed(2) + "px"); s.el.style.setProperty("--py", ((s.y - S.camY) * k).toFixed(2) + "px");
      if (s.shown !== s.up) { s.shown = s.up; s.el.style.setProperty("--up", smooth(0.22, 0.6, s.up).toFixed(3)); }
      const h = s.h * Math.min(1, wide * 1.6), w = Math.max(h, s.w * wide); (s.wall ? s.wall.solids : S.hud).push({ x: s.x, y: s.y, w, h, c: h / 2, z: s.z, tone: s.tone });
    }
  }
  function hoverTarget() {
    if (!over || !over.isConnected || (S.inside && !over.closest("#nav"))) return null; const r = over.getBoundingClientRect(), s = solids.find((q) => q.el === over); if (!r.width) return null;
    return { t: { rect: r, px: +over.dataset.pad || (s ? 5 : 3), py: s ? 5 : 1, c: s ? 99 : 12, hz: s ? 8 : 6, hud: !!over.closest("#nav") }, z: s ? s.z : 0 };
  }

  /* ---------------------------------------------------------
     Day and night: the light sinks behind the page, the drop becomes the lamp
     --------------------------------------------------------- */
  const theme = $('meta[name="theme-color"]'); let nightT = night ? 1 : 0, turning = null;
  function setSky(v) { nightT = v; if (S) S.night = v; html.style.setProperty("--n", v.toFixed(4)); }
  function skyLabel() { sky.setAttribute("aria-checked", String(night)); theme.content = night ? "#0a0a0c" : "#ecedee"; }
  function toggleSky() {
    night = !night; html.classList.toggle("is-night", night); store.set("glassNight", night ? "1" : "0"); skyLabel(); chime(night ? "night" : "day", 0, 0.8);
    if (!ready) return setSky(night ? 1 : 0);
    const from = nightT, to = night ? 1 : 0, t0 = time, len = (reduced ? 0.4 : 2.0) * Math.max(0.35, Math.abs(to - from)); turning = (t) => { const k = clamp((t - t0) / len); setSky(mix(from, to, k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); if (k >= 1) turning = null; };
  }
  function skyBead() { const d = drop && drop.dots().find((q) => q.key === "sky"); if (!d) return; const r = sky.getBoundingClientRect(); d.ax = r.left + r.width / 2 - 14 + nightT * 28; d.ay = dive.worlds && dive.worlds.leaving ? -60 : r.top + r.height / 2; }
  sky.addEventListener("click", toggleSky);

  /* ---------------------------------------------------------
     Scenes. Full intro: the name is carved into the page, molten amber runs through the letters,
     every letter gives its amber away and rises, the amber meets in one drop.
     --------------------------------------------------------- */
  const spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(9.4 * t); // lands with one soft bounce
  function reveal() { body.classList.remove("is-boot"); live = true; html.classList.toggle("fx", K.env.finePointer); }
  function finish() { act = null; E.rush(false); S.melt.on = 0; level(tall); drop.path = lead; drop.still = false; wake(); session.set("glassIntro", "1"); setTimeout(showHint, 900); }

  function intro() {
    drop.clear(); const L = N.letters, n = L.length, total = L.reduce((q, l) => q + l.area, 0), mid = (n - 1) / 2, x = S.W * 0.5, y = W0.at.y + L.reduce((q, l) => q + l.cy, 0) / n, order = L.map((l, i) => Math.abs(i - mid)), far = N.size * 0.13;
    const POUR = [0.30, 1.62], gone = (i) => 1.74 + order[i] * 0.075, up = (i) => gone(i) + 0.30, end = 1.74 + mid * 0.075 + 0.30 + 0.95; let t = 0, prev = time, speed = 1, brewed = false, shown = false, poured = false; const rung = new Set();
    drop.path = () => ({ x, y, k: 9, c: 5 }); drop.still = true; S.melt.on = 1; S.melt.wall = W0; S.melt.far = far; S.melt.drain.fill(0);
    act = (now) => {
      t += (now - prev) * speed; prev = now; const m = S.melt, pour = clamp((t - POUR[0]) / (POUR[1] - POUR[0]));
      if (!poured && t > POUR[0]) { poured = true; chime("pour"); }
      m.bottom = -dig; m.front = -40 + (N.maxWay + 90) * (pour < 0.5 ? 2 * pour * pour : 1 - Math.pow(-2 * pour + 2, 2) / 2); m.top = mix(-dig * 0.50, 2.5, smooth(0.45, 1.75, t));
      let top = 0; for (let i = 0; i < n; i++) {
        const carve = smooth(0, 0.42, t - i * 0.028), k = clamp((t - up(i)) / 0.95); m.drain[i] = far * 1.25 * Math.pow(clamp((t - gone(i)) / 0.44), 1.5); W0.heights[i] = k > 0 ? mix(-dig, tall, spring(k)) : -dig * carve; top = Math.max(top, W0.heights[i]);
        if (k > 0.12 && !rung.has(i)) { rung.add(i); chime("rise", i, L[i].cx / S.W); }
      }
      W0.T = Math.max(top, 0.01); if (!brewed && t > gone(Math.floor(mid)) - 0.02) { brewed = true; drop.brew(L.map((l, i) => ({ x: W0.at.x + l.cx, y: W0.at.y + l.cy, z: -6, share: l.area / total, t: (gone(i) - t) / speed + 0.10 })), x, y); }
      S.pour = 1 - smooth(1.78, 2.25, t); E.rush(t > 1.7 && t < 3.0); if (t > gone(n - 1) + 0.5) m.on = 0; if (!shown && t > 2.55) { shown = true; reveal(); }
      if (t > end) finish();
    };
    act.hurry = () => { speed = 3.2; }; S.pour = 1;
  }
  function shortIntro() { // coming back in the same visit: the letters grow, the drop falls in
    const n = N.letters.length, t0 = time, rung = new Set(); drop.m.z = 900; reveal(); chime("shed", 0.5);
    act = (now) => { let top = 0; for (let i = 0; i < n; i++) { const k = clamp((now - t0 - 0.05 - i * 0.045) / 0.9); W0.heights[i] = tall * spring(k); top = Math.max(top, W0.heights[i]); if (k > 0.12 && !rung.has(i)) { rung.add(i); chime("rise", i, N.letters[i].cx / S.W); } } W0.T = Math.max(top, 0.01); if (now - t0 > 0.95 + n * 0.045) finish(); };
  }
  const texts = () => { if (view) view.texts(); menu.texts(); work.texts(); app.texts(); dive.texts(); contact.texts(); };
  function rename() { // other language: the old letters sink, the new ones rise
    texts(); if (!ready) return fitPlain(); if (act || flight.pos > 0.01) { layout(); return; }
    let t0 = time, next = null, half = false; const h0 = tall; job++; carve().then((d) => { next = d; });
    act = (now) => {
      let t = now - t0; if (!half) { const k = smooth(0, 0.24, t); level(h0 * (1 - k)); if (k < 1 || !next) return; half = true; t0 = now - 0.24; t = 0.24; apply(next, 0.42); level(0.01); return; }
      const n = N.letters.length; let top = 0; for (let i = 0; i < n; i++) { W0.heights[i] = tall * spring(clamp((t - 0.26 - i * 0.035) / 0.85)); top = Math.max(top, W0.heights[i]); } W0.T = Math.max(top, 0.01); if (t > 1.15 + n * 0.035) { act = null; level(tall); }
    };
  }

  /* ---------------------------------------------------------
     Frame
     --------------------------------------------------------- */
  let last = 0, sunX = -1.0, sunY = -0.86, quake = 0, cracked = 0;
  function tick(now) { requestAnimationFrame(tick); const raw = now - last; last = now; if (ready && !paused && !document.hidden && !window.NASKVOZ.hold) frame(raw); }
  function frame(raw) {
    const dt = Math.min(0.045, Math.max(0.001, raw / 1000)), P = drop.ptr, v = view.step(dt), hand = 1 - v.k * (P.mouse ? 1 : 0.75); time += dt; S.time = time; S.camZ = S.camZ0 * mix(1, v.near, v.k); // hand: how much the mouse still leads the eye
    const f = flight.step(dt), a = flight.stops[f.i], b = flight.stops[f.i + 1] || a;
    const px = P.mouse ? (P.x / S.W - 0.5) * 2 : Math.sin(time * 0.31) * 0.5, py = P.mouse ? (P.y / S.H - 0.5) * 2 : Math.cos(time * 0.24) * 0.4, e = 1 - Math.exp(-dt * 3.2);
    S.mx += (clamp(px, -1, 1) - S.mx) * e; S.my += (clamp(py, -1, 1) - S.my) * e; const eye = flight.aim({ x: S.W * (0.5 + 0.34 * S.mx * hand + v.x * v.k), y: S.H * (0.5 + 0.40 * S.my * hand) + S.W * v.y * v.k }), lx = mix(S.mx, clamp(v.x * 2.4, -1.2, 1.2), v.k), ly = mix(S.my, clamp(v.y * 2.4, -1.2, 1.2), v.k); S.camX = eye.x; S.camY = eye.y;
    if (quake > 0.01) { quake *= Math.exp(-dt * 7.5); S.camX += Math.sin(time * 83) * quake * 17; S.camY += Math.sin(time * 71 + 1) * quake * 12; } else quake = 0;
    if (S.level < 3) { const k = 1 - Math.exp(-dt * 1.7); sunX += (-1.0 + 0.24 * lx - sunX) * k; sunY += (-0.86 + 0.17 * ly - sunY) * k; if (Math.abs(sunX - S.sun[0]) + Math.abs(sunY - S.sun[1]) > 0.008) S.sun = [sunX, sunY]; } // the light moves a little with the visitor, and all shadows with it
    if (turning) turning(time); if (act) act(time); S.lift = mix(a.lift(), b.lift(), smooth(0.25, 0.8, f.t)); S.R = S.R0 * mix(a.size, b.size, smooth(0.08, 0.5, f.t)); S.wide = smooth(0.1, 0.7, flight.pos); work.step(dt, time, f); app.step(dt, time); dive.step(dt, time); contact.step(dt, time); menu.step(dt); placeSolids(dt); skyBead();
    const h = f.rest ? hoverTarget() : null; P.over = over; drop.update(dt, time, h && h.t, h ? h.z : 0);
    const tn = drop.tense; if (tn > 0.5 && !glassy.on) chime("crack", 0.4, drop.m.x / S.W); glassy.crack(tn > 0.5 ? (tn - 0.5) * 2 : 0, drop.m); if (tn > 0.5 && tn > cracked + 0.09) { cracked = tn; chime("crack", tn, drop.m.x / S.W); } if (tn < 0.5) cracked = 0.5; glassy.step(dt, !f.rest);
    S.lamp = clamp(drop.m.grow * 1.1); S.hot += ((drop.busy() ? 0.10 + 0.32 * tn : 0) - S.hot) * (1 - Math.exp(-dt * 9));
    if (P.mouse) { dot.style.transform = `translate(${P.x}px,${P.y}px)`; dot.classList.toggle("is-hold", live && !over && !!drop.hit(P.x, P.y)); dot.classList.toggle("is-in", live && !!over); }
    if (html.classList.contains("is-touch")) { const p = E.onScreen(drop.m.x, drop.m.y, drop.m.z), d = S.inside || S.orb || S.phone ? 0 : drop.m.r * p.k * 1.7; grip.style.transform = `translate(${p.x - 5}px,${p.y - 5}px) scale(${(d / 10).toFixed(2)})`; } /* no drop to take, no handle in the way of the finger */
    followHint(); flight.dress(); E.draw(); if (!turning && !S.shards && !S.cover) E.pace(raw, !!act);
  }

  /* where the drop wants to be: around its stop, and in flight ahead of the camera, through the opening first */
  function lead(t) {
    const f = flight.state, a = flight.stops[f.i], q = a.path(t); if (!f.t) return q; const b = flight.stops[f.i + 1] || a; if (b.arc) return b.arc(f.t); const r = b.path(t), w = smooth(0, 0.16, f.t), v = smooth(0.56, 0.92, f.t);
    return { x: mix(mix(q.x, a.door.x, w), r.x, v), y: mix(mix(q.y, a.door.y, w), r.y, v), z: -S.camZ * 0.34 * smooth(0.16, 0.44, f.t) * (1 - smooth(0.52, 0.94, f.t)), k: 64, c: 15, top: 3e4 };
  }
  let woken = false; function wake() { if (woken) return; if (html.classList.contains("is-flat") || !E.more || E.warm() || dive.warm()) return setTimeout(wake, 50); woken = flight.awake = true; work.load(); dive.load(); } // the flight begins when the intro is over and the hall behind the wall is built
  function onFlight(name, i, x) { if (name === "arrive" && over && !over.closest("#nav") && !flight.stops[i].el.contains(over)) over = null; if (name === "arrive" || name === "leave") { work.on(name, i, x); app.on(name, i, x); contact.on(name, i, x); } if (name === "leave") { over = null; chime("fly", x > 0 ? 1 : 0); } if (name === "turn") { mark(i); grip.style.touchAction = i ? "pan-y" : "none"; } } // further down a finger that moves up or down always scrolls, sideways it takes the drop
  if (E) drop.chase = (x, y) => { const s = flight.stops[flight.state.i]; return flight.state.rest && !!s.chase && s.chase(x, y); };
  const mark = (i) => { const id = flight.stops[i].group || flight.stops[i].id; $$("[data-go]").forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + id))); };

  /* ---------------------------------------------------------
     Hint under the drop until it is touched for the first time
     --------------------------------------------------------- */
  let hintOn = 0; // 1 = shown while there is room for it, 2 = fading away
  function followHint() { if (!hintOn) return; if (flight.pos) { hint.classList.remove("is-on"); return; } const p = E.onScreen(drop.m.x, drop.m.y, drop.m.z), w = hint.offsetWidth, y = Math.max(p.y + drop.m.r * p.k * 1.04 + 24, narrow() ? h1.offsetTop + h1.offsetHeight + 12 : 0); hint.classList.toggle("is-on", hintOn === 1 && y < footTop - 30); hint.style.transform = `translate(${clamp(p.x - w / 2, 12, S.W - w - 12).toFixed(1)}px,${y.toFixed(1)}px)`; }
  function showHint() { if (store.get("glassPulled") === "1" || act || paused || flight.pos) return; hintOn = 1; }
  function hideHint() { store.set("glassPulled", "1"); hintOn = 2; setTimeout(() => { hintOn = 0; }, 600); }
  function onGlass(name, v, x) { if (name === "grab" && hintOn === 1) hideHint(); if (name === "tap" && html.classList.contains("is-touch")) work.tap(); if (live || name === "merge" || name === "dot") chime(name, v, x); }

  /* ---------------------------------------------------------
     Input. A mouse is a bead of glass; a finger takes the drop by an invisible handle, so the page still scrolls elsewhere.
     --------------------------------------------------------- */
  const aim = (el) => { el = el && el.closest ? el.closest("[data-g]") : null; if (el === over) return; over = el; if (el) chime("flood", 0, el.getBoundingClientRect().left / innerWidth); };
  const showBead = (v) => { if (!drop) return; drop.bead.on = v && live; dot.classList.toggle("is-on", v && live); };
  if (E) {
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") { if (drop.busy()) drop.point(e.clientX, e.clientY, false); return; }
      const P = drop.ptr; if (!P.mouse) { drop.bead.x = e.clientX; drop.bead.y = e.clientY; } drop.point(e.clientX, e.clientY, true); P.seen = time; html.classList.remove("is-touch"); showBead(!(e.target.matches && e.target.matches("input,textarea,.guest *,.groove *"))); if (!drop.busy() && live && flight.state.rest) aim(e.target);
    }, { passive: true });
    addEventListener("pointerdown", (e) => {
      if (!ready || paused) return; if (act && act.hurry) return act.hurry();
      const touch = e.pointerType === "touch"; html.classList.toggle("is-touch", touch); if (touch && e.target !== grip) return;
      const hot = e.target.closest && e.target.closest("a,button,input,textarea,label,[data-g]"); if (hot) { pressed = hot.matches("[data-solid]") ? hot : null; return; }
      if (e.button) return; if (touch) drop.ptr.x = -999; drop.point(e.clientX, e.clientY, !touch); if (drop.press(e.clientX, e.clientY)) html.classList.add("is-grab");
    });
    const up = () => { pressed = null; drop.release(); html.classList.remove("is-grab"); };
    addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", up);
    addEventListener("mousedown", (e) => { if (drop.busy()) e.preventDefault(); }); addEventListener("contextmenu", (e) => { if (e.target === grip) e.preventDefault(); }); // no text selection while the drop is in the hand
    document.documentElement.addEventListener("mouseleave", () => { showBead(false); over = null; drop.ptr.seen = -9; });
    ["keydown", "wheel"].forEach((n) => addEventListener(n, () => { if (act && act.hurry) act.hurry(); }, { passive: true }));
    document.addEventListener("focusin", (e) => { if (e.target.matches && e.target.matches("[data-g]:focus-visible")) { aim(e.target); drop.bead.on = live; } });
    document.addEventListener("focusout", () => { if (!drop.ptr.mouse) { over = null; drop.bead.on = false; } });
    document.addEventListener("sha:modal", (e) => { paused = !!e.detail; if (paused) { up(); over = null; showBead(false); } });
    let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(resized, 140); });
    const typing = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ""); // the keyboard of a phone is not a new window
    function resized() {
      if (contact.held) return; if (lying && roomy()) { lying = false; return rise(); } if (html.classList.contains("is-flat")) return fitPlain(); if (innerWidth === lastW && !K.env.finePointer && (typing() || Math.abs(innerHeight - lastH) < 160)) return;
      if (!roomy() && (ready || act)) return lie(); if (act) { rz = setTimeout(resized, 300); return; } if (ready) layout();
    }
  }

  /* ---------------------------------------------------------
     Start
     --------------------------------------------------------- */
  function start() {
    K.start(); skyLabel(); setSky(nightT); K.onLang(rename); try { history.scrollRestoration = "manual"; } catch (e) { /* ignore */ }
    if (!E) { if (G.supported() && !reduced && !roomy()) { const w = innerWidth; let at = 0; addEventListener("scroll", () => { if (innerWidth === w) at = $$(".stop").filter((e) => e.getBoundingClientRect().top < innerHeight * 0.5).length - 1; }, { passive: true }); addEventListener("resize", () => { if (roomy()) { session.set("glassAt", String(Math.max(0, at))); location.reload(); } }); } texts(); flat(); document.fonts.load('800 100px "Onest"', "Шё Sh").then(fitPlain).catch(() => {}); let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(fitPlain, 140); }); return; } // a phone that was lying on its side is held upright now
    html.classList.add("is-gl", "is-fly"); setName();
    const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0], again = nav && /reload|back/.test(nav.type), [saved, inner] = again && session.get("glassAt") ? session.get("glassAt").split("@").map(Number) : [0, 0], link = flight.index(location.hash.slice(1)), at = again && session.get("glassAt") ? saved || 0 : Math.max(0, link); // where to begin: a link to a section, or the place left by a reload
    addEventListener("pagehide", () => { const i = Math.round(flight.pos); session.set("glassAt", i + "@" + (flight.stops[i].marks ? flight.within(flight.stops[i]).toFixed(4) : 0)); });
    const fonts = Promise.all(['800 100px "Onest"', '500 20px "Onest"', '500 12px "JetBrains Mono"'].map((f) => document.fonts.load(f, "Шё Sh{"))).catch(() => {}), relieved = fonts.then(carve);
    const slow = setTimeout(() => { html.classList.add("is-wait"); body.classList.remove("is-boot"); }, 5000); // very slow GPU: show the plain page first
    Promise.all([relieved, E.ready()]).then(([d]) => {
      clearTimeout(slow); const late = html.classList.contains("is-wait"), been = session.get("glassIntro") === "1", full = !late && !been && !at, brief = !full && !at; html.classList.remove("is-wait");
      apply(d, full ? 2.35 : brief ? 0.55 : 0); drop.place(S.W * 0.5, h1.offsetTop + h1.offsetHeight * 0.5); if (full || brief) level(0); else level(tall);
      flight.place(0); flight.step(0.016); S.camX = S.W / 2; S.camY = S.H / 2; E.draw(); return E.settled().then(() => { // the first picture costs the most: the scene starts when it is through
        const go = () => { ready = true; html.dataset.ready = "1"; last = performance.now(); if (full) intro(); else if (brief) shortIntro(); else { reveal(); finish(); } }, more = E.second(dive.build(), full ? 60 : brief ? 24 : 0);
        if (!at) return go(); return more.then(() => Promise.all([work.load(), at >= dive.stop.i - 1 ? dive.load() : 0])).then(() => { woken = flight.awake = true; flight.place(at, inner); go(); }); // somebody comes straight to a section: build the hall first
      });
    }).catch((e) => { console.error(e); flat(); });
    requestAnimationFrame(tick);
  }
  /* the graphics driver may take the picture away (sleep, update, crash): show the plain page at once and draw everything anew when it comes back */
  let reviving = 0, lying = false; // lying: the window is too low for a wall, the plain page is on
  const seat = () => { let i = 0, r = null; flight.stops.forEach((s, k) => { if (s.el.getBoundingClientRect().top < innerHeight * 0.5) i = k; }); if (flight.stops[i].id === "path") { const l = $$("#worlds li"), d = l.map((e) => { const q = e.getBoundingClientRect(); return Math.abs((q.top + q.bottom) / 2 - innerHeight / 2); }); r = d.indexOf(Math.min(...d)) / (l.length - 1); } return [i, r]; }; // where you are on the plain page
  function rise() { // from the plain page back into the room, to the same place
    const [at, r] = kept || seat(); kept = null; work.quit(); html.classList.remove("is-flat"); html.classList.add("is-gl", "is-fly"); act = null; turning = null; S.melt.on = 0; S.rush = false; setSky(night ? 1 : 0); reveal();
    return layout().then(() => { drop.place(S.W * 0.5, S.H * 0.5); drop.path = lead; drop.still = false; ready = true; if (!woken) return wake(); flight.awake = true; flight.place(at, r); });
  }
  let kept = null, wide0 = 0; if (E) addEventListener("scroll", () => { if (lying && innerWidth === wide0) kept = seat(); }, { passive: true }); // remembered while the page still has its old width
  function lie() { lying = true; wide0 = innerWidth; ready = false; live = true; showBead(false); flat(); kept = seat(); }
  function revive() {
    if (E.gl.some((g) => g.isContextLost())) return; const fresh = G.create({ world: cv.world, glass: cv.glass, lite: !K.env.finePointer }, S); if (!fresh) return; Object.defineProperties(E, Object.getOwnPropertyDescriptors(fresh));
    E.ready().then(() => E.second(dive.build())).then(() => { app.load(true); contact.load(true); menu.load(true); return lying ? 0 : rise(); }).then(() => { work.load(true); dive.load(true); }).catch(flat);
  }
  if (E) [cv.world, cv.glass].forEach((c) => { c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; live = true; showBead(false); flat(); }); c.addEventListener("webglcontextrestored", () => { clearTimeout(reviving); reviving = setTimeout(revive, 250); }); });

  window.NASKVOZ = { E, drop, flight, work, app, dive, contact, view, menu, glassy, layout, setSky, toggleSky, frame, hold: false, get N() { return N; }, get act() { return act; } }; // for debugging
  start();
})();
