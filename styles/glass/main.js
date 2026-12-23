/* ==========================================================
   НАСКВОЗЬ · page
   The page outside is quiet and white. A drop of amber glass lives on it, and through the glass
   you see what everything is made of. This file: texts, layout, the inner drawing, day and night, intro, input.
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
  const cv = { world: $("#world"), glass: $("#glass") }, h1 = $("#name"), hero = $("#hero"), hint = $("#hint"), dot = $("#dot"), grip = $("#grip"), sky = $("#sky");
  const E = G.supported() ? G.create({ world: cv.world, glass: cv.glass, lite: !K.env.finePointer }) : null;
  const flat = () => { html.classList.add("is-flat"); html.classList.remove("is-gl", "fx"); body.classList.remove("is-boot"); }; // plain page without 3D: everything stays readable and works
  const S = E && E.S, drop = E && G.createDrop(E, onGlass);
  let night = html.classList.contains("is-night"), ready = false, live = false, act = null, paused = false, time = 0; // live: the page may be used; act: a running scene (intro, change of the name)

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
  const SKY = { x: 0, y: 0, r: 11, sky: true, wait: 0 };
  const carve = () => { setName(); const m = G.measureName(h1); return G.buildName(m, 1800).then((n) => ({ m, n })); }; // the relief is worked out in a side thread, nothing on the page stops meanwhile
  function relief(d, wait) { // wait: seconds before the beads fall into their places (0 = they are already there)
    M = d.m; N = d.n;
    E.setName(N, { x: h1.offsetLeft, y: h1.offsetTop + hero.offsetTop });
    S.Tmax = clamp(N.size * 0.235, 26, 78); S.dig = S.Tmax * 0.66;
    drop.setDots([...N.dots.map((d, i) => ({ x: d.x, y: d.y, r: d.r * 1.02, wait: wait ? wait + i * 0.13 : 0 })), { ...SKY, wait: live ? 0 : wait || 0 }]); skyBead();
  }
  const level = (v) => { S.heights.fill(v); S.T = Math.max(v, 0.01); };

  /* ---------------------------------------------------------
     The inner drawing: what every element looks like from inside.
     Red channel: code, green: lines, labels and tags, blue: labels that turn dark on a flooded plate.
     --------------------------------------------------------- */
  const inkCv = document.createElement("canvas"), ink = inkCv.getContext("2d");
  const KEYWORD = /^(const|let|return|await|async|function|if|else|for|import|export|from|def|with|as|new|in|class|template|script|div|span|button|header|nav|uniform|vec[234]|float|int|name|run|uses|on|jobs|steps|display|position|transform|overflow|background|transition|border)$/;
  function tint(src) { // one brightness per character: names, keywords, strings, signs
    const out = new Uint8Array(src.length), re = /("[^"]*"|'[^']*'|#[0-9a-f]{3,8}\b|\b[\d.]+\b|[A-Za-z_$][\w$-]*|\s+|.)/g; let m;
    while ((m = re.exec(src))) { const w = m[0], v = /^["'#\d]/.test(w) ? 214 : KEYWORD.test(w) ? 255 : /^[A-Za-z_$]/.test(w) ? 150 : 96; out.fill(v, m.index, m.index + w.length); }
    return out;
  }
  function flow(src, x, y, w, h, fs) { // fills a box with running code on a strict character grid
    src = src.replace(/\s+/g, " "); const c = ink; c.font = `500 ${fs}px "JetBrains Mono", monospace`; const cw = c.measureText("0").width, n = Math.ceil(w / cw), lh = fs * 1.36, T = tint(src);
    for (let yy = y + fs, k = 0; yy < y + h + lh; yy += lh) for (let i = 0; i < n;) { const v = T[k]; let j = i, s = ""; while (j < n && T[k] === v) { s += src[k]; k = (k + 1) % src.length; j++; if (k === 0) break; } c.fillStyle = `rgb(${v},0,0)`; c.fillText(s, x + i * cw, yy); i = j; }
  }
  function tag(t, x, y, fs) { const c = ink; c.font = `600 ${fs}px "JetBrains Mono", monospace`; const w = c.measureText(t).width + fs * 1.1, h = fs * 1.72; c.fillStyle = "rgb(0,255,0)"; c.beginPath(); c.roundRect(x, y - h, w, h, 4); c.fill(); c.fillStyle = "#000"; c.fillText(t, x + fs * 0.55, y - fs * 0.52); return w; }
  function callout(t, x, y, fs) { const c = ink, up = fs * 2.2; c.font = `500 ${fs}px "JetBrains Mono", monospace`; const w = c.measureText(t).width; c.strokeStyle = c.fillStyle = "rgb(0,235,0)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y - up); c.lineTo(x - fs * 0.6, y - up); c.stroke(); c.fillText(t, x - fs * 0.95 - w, y - up + fs * 0.34); }
  const outline = (x, y, w, h, r, v = 230) => { ink.strokeStyle = `rgb(0,${v},0)`; ink.lineWidth = 1.4; ink.beginPath(); ink.roundRect(x, y, w, h, r); ink.stroke(); };
  function paragraph(t, x, y, w, lh, max) { const c = ink; let l = "", n = 1; for (const k of t.split(" ")) { if (l && c.measureText(l + " " + k).width > w) { c.fillText(l, x, y); y += lh; l = "  " + k; if (++n > max) return; } else l = l ? l + " " + k : k; } c.fillText(l, x, y); }

  function drawInk() {
    const W = innerWidth, H = hero.offsetHeight, k = Math.min(W < 800 ? 3 : 2.2, 4096 / Math.max(W, H)), c = ink;
    inkCv.width = Math.round(W * k); inkCv.height = Math.round(H * k); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.globalCompositeOperation = "lighter";
    const g = parseFloat(getComputedStyle(hero.querySelector(".hero__foot")).left) || 24, sc = scrollY, off = { x: h1.offsetLeft, y: h1.offsetTop };
    /* the grid the page is built on */
    c.lineWidth = 1; c.strokeStyle = "rgb(0,64,0)"; c.beginPath(); const q = Math.max(24, Math.round(W / 36)); for (let x = g % q; x < W; x += q) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y < H; y += q) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    /* letters full of code */
    const keys = LAYERS[N.letters.length] || LAYERS[9], fs = clamp(N.size * 0.036, 6.5, 12.5);
    const lines = (y) => { c.setLineDash([7, 6]); c.strokeStyle = "rgb(0,140,0)"; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); };
    [...new Set(N.letters.map((l) => l.row))].forEach((y) => { lines(off.y + y); lines(off.y + y - N.size * 0.52); lines(off.y + y - N.size * 0.7); });
    c.globalCompositeOperation = "source-over"; c.font = M.font; c.fillStyle = c.strokeStyle = "#000"; c.lineWidth = 5; c.lineJoin = "round"; M.letters.forEach((l) => { c.fillText(l.ch, off.x + l.x, off.y + l.y); c.strokeText(l.ch, off.x + l.x, off.y + l.y); }); c.globalCompositeOperation = "lighter"; // nothing but code inside the letters
    N.letters.forEach((l, i) => {
      const key = keys[i % keys.length], src = key === "glsl" ? E.glassSource.slice(E.glassSource.indexOf("void main(){\n  vec2 s")) : key === "html" ? $("#nav").outerHTML : window.GLASS_CODE[key].code;
      flow(src, off.x + l.x0 - 2, off.y + l.y0 - 2, l.x1 - l.x0 + 4, l.y1 - l.y0 + 4, fs);
    });
    c.globalCompositeOperation = "source-over";
    N.letters.forEach((l, i) => { const key = keys[i % keys.length], t = key === "glsl" ? "GLSL" : key === "html" ? "HTML" : window.GLASS_CODE[key].tag; callout(t, off.x + l.x1 - 1, off.y + l.y0, clamp(fs * 1.18, 8, 15)); });
    /* everything else: labels, links, handlers */
    const F = (el) => { const s = getComputedStyle(el); return `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; };
    $$("[data-ink]").forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return; const fixed = !!el.closest(".nav"), x = r.left, y = r.top + (fixed ? 0 : sc), kind = el.dataset.ink, code = (t, X, Y, s = 9.5) => { c.font = `500 ${s}px "JetBrains Mono", monospace`; c.fillStyle = "rgb(235,0,0)"; c.fillText(t, X, Y); };
      if (kind === "lead") {
        const s = clamp(r.width / 46, 9.5, 13); outline(x - 12, y - 14, r.width + 24, r.height + 26, 6); tag("<p data-i18n=\"n.lead\">", x - 12, y - 14, s * 0.92); c.fillStyle = "rgb(255,0,0)"; c.font = `500 ${s}px "JetBrains Mono", monospace`;
        const L = ["ru", "en", "uz"]; paragraph(L.map((l) => `${l}: "${leadOf(l)}",`).join(" "), x, y + s, r.width, s * 1.5, Math.floor((r.height + 8) / (s * 1.5))); return;
      }
      if (kind === "icon") { outline(x + 4, y + 4, r.width - 8, r.height - 8, 6); code("SFX", x + r.width / 2 - 8.5, y + r.height / 2 + 3.4); return; }
      const t = (kind === "logo" ? [...el.children].find((k) => k.offsetWidth) || el : el).textContent.trim(), cs = getComputedStyle(el), pad = parseFloat(cs.paddingLeft) || 0, fz = parseFloat(cs.fontSize); c.fillStyle = "rgb(0,255,0)"; c.font = F(el); c.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing; c.fillStyle = "rgb(0,255,255)";
      const tw = c.measureText(t).width, up = kind === "btn" ? fz * 0.10 : 0; c.fillText(t, kind === "logo" ? x : x + (r.width - tw) / 2, y + r.height / 2 + fz * 0.35 - up); c.letterSpacing = "0px";
      if (kind === "btn") { outline(x + 3, y + 3, r.width - 6, r.height - 6, (r.height - 6) / 2); c.font = "500 9px \"JetBrains Mono\", monospace"; const w = c.measureText(el.dataset.code).width; if (r.height > 50) code(el.dataset.code, x + (r.width - w) / 2, y + r.height - 9.5, 9); }
      else if (kind === "link") { outline(x, y, r.width, r.height, 6, 150); code("<a>", x + 4, y - 3, 8.5); }
      else if (kind === "logo") outline(x - 8, y, r.width + 16, r.height, 6, 150);
      void pad;
    });
    E.setInk(inkCv, { x: 0, y: hero.offsetTop, w: W, h: H });
  }
  const leadOf = (l) => ({ ru: "Full Stack-разработчик. Снаружи виден интерфейс, внутри я построил всё остальное.", en: "Full Stack developer. Outside you see the interface, inside I built everything else.", uz: "Full Stack dasturchi. Tashqarida interfeys ko'rinadi, ichidagi qolgan hammasini ham o'zim quraman." })[l];

  /* ---------------------------------------------------------
     Layout
     --------------------------------------------------------- */
  let solids = [], lastW = 0, lastH = 0, footTop = 1e4;
  const fit = () => { lastW = innerWidth; lastH = innerHeight; E.resize(lastW, cv.world.clientHeight || lastH); };
  let job = 0;
  function layout(wait) { const my = ++job; return carve().then((d) => { if (my === job) apply(d, wait); }); } // only the newest one counts
  function apply(d, wait) {
    const w = S.W, h = S.H; fit(); if (ready && (w !== S.W || h !== S.H)) drop.stretch(S.W / w, S.H / h); S.scroll = scrollY; nameMid = h1.offsetTop + h1.offsetHeight * 0.52; footTop = $(".hero__foot").getBoundingClientRect().top + scrollY; low = $(".ctas").getBoundingClientRect().top + scrollY - S.R * 1.34; relief(d, wait || 0); if (!act) level(S.Tmax); solids = $$("[data-solid]").map((el) => ({ el, z: 0, y: +el.dataset.solid, h: +el.dataset.solid, up: live ? 1 : 0, tone: +(el.dataset.tone || 0), fixed: !!el.closest(".nav") })); drawInk();
    drop.path = homePath; drop.chase = (x, y) => y > 92 && y < hero.offsetHeight * 0.80 - scrollY;
  }
  let nameMid = 0, low = 1e4; // middle of the name; the lowest place where the drop does not cover the buttons
  function homePath(t) { const w = S.W; return { x: w * (0.5 + (narrow() ? 0.20 : 0.27) * Math.sin(t * 0.21 + 0.9)), y: Math.min(nameMid + S.H * 0.075 * Math.sin(t * 0.37 + 0.4), E.onPlane(0, low, drop.m.z).y) - S.scroll, k: 1.5, c: 1.9 }; }

  /* raised buttons: sizes for the engine, and the label follows the lid of the block */
  let over = null, pressed = null;
  function placeSolids(dt) {
    const out = []; if (!live) { S.solids = out; return; }
    for (const s of solids) {
      const r = s.el.getBoundingClientRect(); if (!r.width || r.bottom < -80 || r.top > S.H + 80) continue;
      if (s.up < 1) s.up = Math.min(1, s.up + dt / 0.85); const g = s.up < 1 ? spring(s.up) : 1, wide = s.up < 1 ? 1 - Math.pow(1 - clamp(s.up * 2.1), 4) : 1; // after the intro: a dot on the page grows into a pill and stands up
      const want = pressed === s.el ? s.h * 0.34 : s.h; s.y += (want - s.y) * (1 - Math.exp(-dt * 26)); s.z = Math.max(0.3, s.y * g);
      const x = r.left + r.width / 2, y = r.top + r.height / 2, k = s.z / S.camZ / (1 - s.z / S.camZ); s.el.style.setProperty("--px", ((x - S.camX) * k).toFixed(2) + "px"); s.el.style.setProperty("--py", ((y - S.camY) * k).toFixed(2) + "px");
      if (s.shown !== s.up) { s.shown = s.up; s.el.style.setProperty("--up", smooth(0.22, 0.6, s.up).toFixed(3)); }
      const h = r.height * Math.min(1, wide * 1.6), w = Math.max(h, r.width * wide); out.push({ x, y, w, h, c: h / 2, z: s.z, tone: s.tone });
    }
    S.solids = out;
  }
  function hoverTarget() {
    if (!over || !over.isConnected) return null; const r = over.getBoundingClientRect(), s = solids.find((q) => q.el === over); if (!r.width) return null;
    return { t: { rect: r, px: +over.dataset.pad || (s ? 5 : 3), py: s ? 5 : 1, c: s ? 99 : 12, hz: s ? 8 : 6 }, z: s ? s.z : 0 };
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
  function skyBead() { const d = drop && drop.dots().find((q) => q.sky); if (!d) return; const r = sky.getBoundingClientRect(); d.ax = r.left + r.width / 2 - 14 + nightT * 28 - S.nameAt.x; d.ay = r.top + r.height / 2 - S.nameAt.y + S.scroll; }
  sky.addEventListener("click", toggleSky);

  /* ---------------------------------------------------------
     Scenes. Full intro: the name is carved into the page, molten amber runs through the letters,
     every letter gives its amber away and rises, the amber meets in one drop.
     --------------------------------------------------------- */
  const spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(9.4 * t); // lands with one soft bounce
  function reveal() { body.classList.remove("is-boot"); live = true; html.classList.toggle("fx", K.env.finePointer); }
  function finish() { act = null; E.rush(false); S.melt.on = 0; level(S.Tmax); drop.path = homePath; drop.still = false; session.set("glassIntro", "1"); setTimeout(showHint, 900); }

  function intro() {
    drop.clear(); const L = N.letters, n = L.length, total = L.reduce((q, l) => q + l.area, 0), mid = (n - 1) / 2, x = S.W * 0.5, y = S.nameAt.y + L.reduce((q, l) => q + l.cy, 0) / n - S.scroll, order = L.map((l, i) => Math.abs(i - mid)), far = N.size * 0.13;
    const POUR = [0.30, 1.62], gone = (i) => 1.74 + order[i] * 0.075, up = (i) => gone(i) + 0.30, end = 1.74 + mid * 0.075 + 0.30 + 0.95; let t = 0, prev = time, speed = 1, brewed = false, shown = false, poured = false; const rung = new Set();
    drop.path = () => ({ x, y, k: 9, c: 5 }); drop.still = true; S.melt.on = 1; S.melt.far = far; S.melt.drain.fill(0);
    act = (now) => {
      t += (now - prev) * speed; prev = now; const m = S.melt, pour = clamp((t - POUR[0]) / (POUR[1] - POUR[0]));
      if (!poured && t > POUR[0]) { poured = true; chime("pour"); }
      m.bottom = -S.dig; m.front = -40 + (N.maxWay + 90) * (pour < 0.5 ? 2 * pour * pour : 1 - Math.pow(-2 * pour + 2, 2) / 2); m.top = mix(-S.dig * 0.50, 2.5, smooth(0.45, 1.75, t));
      let top = 0; for (let i = 0; i < n; i++) {
        const carve = smooth(0, 0.42, t - i * 0.028), k = clamp((t - up(i)) / 0.95); m.drain[i] = far * 1.25 * Math.pow(clamp((t - gone(i)) / 0.44), 1.5); S.heights[i] = k > 0 ? mix(-S.dig, S.Tmax, spring(k)) : -S.dig * carve; top = Math.max(top, S.heights[i]);
        if (k > 0.12 && !rung.has(i)) { rung.add(i); chime("rise", i, L[i].cx / S.W); }
      }
      S.T = Math.max(top, 0.01); if (!brewed && t > gone(Math.floor(mid)) - 0.02) { brewed = true; drop.brew(L.map((l, i) => ({ x: S.nameAt.x + l.cx, y: S.nameAt.y + l.cy - S.scroll, z: -6, share: l.area / total, t: (gone(i) - t) / speed + 0.10 })), x, y); }
      S.pour = 1 - smooth(1.78, 2.25, t); E.rush(t > 1.7 && t < 3.0); if (t > gone(n - 1) + 0.5) m.on = 0; if (!shown && t > 2.55) { shown = true; reveal(); }
      if (t > end) finish();
    };
    act.hurry = () => { speed = 3.2; }; S.pour = 1;
  }
  function shortIntro() { // coming back in the same visit: the letters grow, the drop falls in
    const n = N.letters.length, t0 = time, rung = new Set(); drop.m.z = 900; reveal(); chime("shed", 0.5);
    act = (now) => { let top = 0; for (let i = 0; i < n; i++) { const k = clamp((now - t0 - 0.05 - i * 0.045) / 0.9); S.heights[i] = S.Tmax * spring(k); top = Math.max(top, S.heights[i]); if (k > 0.12 && !rung.has(i)) { rung.add(i); chime("rise", i, N.letters[i].cx / S.W); } } S.T = Math.max(top, 0.01); if (now - t0 > 0.95 + n * 0.045) finish(); };
  }
  function rename() { // other language: the old letters sink, the new ones rise
    if (!ready) return setName(); if (reduced || act) { layout(); return; }
    let t0 = time, next = null, half = false; const h0 = S.Tmax; job++; carve().then((d) => { next = d; });
    act = (now) => {
      let t = now - t0; if (!half) { const k = smooth(0, 0.24, t); level(h0 * (1 - k)); if (k < 1 || !next) return; half = true; t0 = now - 0.24; t = 0.24; apply(next, 0.42); level(0.01); return; }
      const n = N.letters.length; let top = 0; for (let i = 0; i < n; i++) { S.heights[i] = S.Tmax * spring(clamp((t - 0.26 - i * 0.035) / 0.85)); top = Math.max(top, S.heights[i]); } S.T = Math.max(top, 0.01); if (t > 1.15 + n * 0.035) { act = null; level(S.Tmax); }
    };
  }

  /* ---------------------------------------------------------
     Frame
     --------------------------------------------------------- */
  let last = 0;
  function tick(now) { requestAnimationFrame(tick); const raw = now - last; last = now; if (ready && !paused && !document.hidden && !window.NASKVOZ.hold) frame(raw); }
  function frame(raw) {
    const dt = Math.min(0.045, Math.max(0.001, raw / 1000)), P = drop.ptr; time += dt; S.time = time; S.scroll = scrollY;
    const px = P.mouse ? (P.x / S.W - 0.5) * 2 : Math.sin(time * 0.31) * 0.5, py = P.mouse ? (P.y / S.H - 0.5) * 2 : Math.cos(time * 0.24) * 0.4, e = 1 - Math.exp(-dt * 3.2), sway = reduced ? 0 : 1;
    S.mx += (clamp(px, -1, 1) - S.mx) * e; S.my += (clamp(py, -1, 1) - S.my) * e; S.camX = S.W * (0.5 + 0.34 * S.mx * sway); S.camY = S.H * (0.5 + 0.40 * S.my * sway);
    if (turning) turning(time); if (act) act(time); placeSolids(dt); skyBead();
    const h = hoverTarget(); P.over = over; drop.update(dt, time, h && h.t, h ? h.z : 0); S.lamp = clamp(drop.m.grow * 1.1); S.hot += ((drop.busy() ? 0.10 : 0) - S.hot) * (1 - Math.exp(-dt * 9));
    if (P.mouse) { dot.style.transform = `translate(${P.x}px,${P.y}px)`; dot.classList.toggle("is-hold", live && !over && !!drop.hit(P.x, P.y)); dot.classList.toggle("is-in", live && !!over); }
    if (html.classList.contains("is-touch")) { const p = E.onScreen(drop.m.x, drop.m.y, drop.m.z), d = drop.m.r * p.k * 1.7; grip.style.transform = `translate(${p.x - 5}px,${p.y - 5}px) scale(${(d / 10).toFixed(2)})`; }
    followHint(); E.draw(); if (!turning) E.pace(raw, !!act);
  }

  /* ---------------------------------------------------------
     Hint under the drop until it is touched for the first time
     --------------------------------------------------------- */
  let hintOn = 0; // 1 = shown while there is room for it, 2 = fading away
  function followHint() { if (!hintOn) return; const p = E.onScreen(drop.m.x, drop.m.y, drop.m.z), w = hint.offsetWidth, y = Math.max(p.y + drop.m.r * p.k * 1.04 + 24 + S.scroll, narrow() ? h1.offsetTop + h1.offsetHeight + 12 : 0); hint.classList.toggle("is-on", hintOn === 1 && y < footTop - 30); hint.style.transform = `translate(${clamp(p.x - w / 2, 12, S.W - w - 12).toFixed(1)}px,${y.toFixed(1)}px)`; }
  function showHint() { if (store.get("glassPulled") === "1" || act || paused) return; hintOn = 1; }
  function hideHint() { store.set("glassPulled", "1"); hintOn = 2; setTimeout(() => { hintOn = 0; }, 600); }
  function onGlass(name, v, x) { if (name === "grab" && hintOn === 1) hideHint(); if (live || name === "merge" || name === "dot") chime(name, v, x); }

  /* ---------------------------------------------------------
     Input. A mouse is a bead of glass; a finger takes the drop by an invisible handle, so the page still scrolls elsewhere.
     --------------------------------------------------------- */
  const aim = (el) => { el = el && el.closest ? el.closest("[data-g]") : null; if (el === over) return; over = el; if (el) chime("flood", 0, el.getBoundingClientRect().left / innerWidth); };
  const showBead = (v) => { if (!drop) return; drop.bead.on = v && live; dot.classList.toggle("is-on", v && live); };
  if (E) {
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") { if (drop.busy()) drop.point(e.clientX, e.clientY, false); return; }
      const P = drop.ptr; if (!P.mouse) { drop.bead.x = e.clientX; drop.bead.y = e.clientY; } drop.point(e.clientX, e.clientY, true); P.seen = time; html.classList.remove("is-touch"); showBead(true); if (!drop.busy() && live) aim(e.target);
    }, { passive: true });
    addEventListener("pointerdown", (e) => {
      if (!ready || paused) return; if (act && act.hurry) return act.hurry();
      const touch = e.pointerType === "touch"; html.classList.toggle("is-touch", touch); if (touch && e.target !== grip) return;
      const hot = e.target.closest && e.target.closest("a,button,input,textarea,label,[data-g]"); if (hot) { pressed = hot.matches("[data-solid]") ? hot : null; return; }
      if (e.button) return; if (touch) drop.ptr.x = -999; drop.point(e.clientX, e.clientY, !touch); if (drop.press(e.clientX, e.clientY)) html.classList.add("is-grab");
    });
    const up = () => { pressed = null; drop.release(); html.classList.remove("is-grab"); };
    addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", up);
    addEventListener("mousedown", (e) => { if (drop.busy()) e.preventDefault(); }); // no text selection while the drop is in the hand
    document.documentElement.addEventListener("mouseleave", () => { showBead(false); over = null; drop.ptr.seen = -9; });
    ["keydown", "wheel"].forEach((n) => addEventListener(n, () => { if (act && act.hurry) act.hurry(); }, { passive: true }));
    document.addEventListener("focusin", (e) => { if (e.target.matches && e.target.matches("[data-g]:focus-visible")) { aim(e.target); drop.bead.on = live; } });
    document.addEventListener("focusout", () => { if (!drop.ptr.mouse) { over = null; drop.bead.on = false; } });
    document.addEventListener("sha:modal", (e) => { paused = !!e.detail; if (paused) { up(); over = null; showBead(false); } });
    let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === lastW && !K.env.finePointer && Math.abs(innerHeight - lastH) < 160) return; if (ready && !act) layout(); }, 140); });
  }

  /* ---------------------------------------------------------
     Start
     --------------------------------------------------------- */
  function start() {
    K.start(); skyLabel(); setSky(nightT); K.onLang(rename);
    if (!E) { setName(); return flat(); }
    html.classList.add("is-gl"); setName();
    const fonts = Promise.all(['800 100px "Onest"', '500 20px "Onest"', '500 12px "JetBrains Mono"'].map((f) => document.fonts.load(f, "Шё Sh{"))).catch(() => {}), relieved = fonts.then(carve);
    const slow = setTimeout(() => { html.classList.add("is-wait"); body.classList.remove("is-boot"); }, 5000); // very slow GPU: show the plain page first
    Promise.all([relieved, E.ready()]).then(([d]) => {
      clearTimeout(slow); const late = html.classList.contains("is-wait"), been = session.get("glassIntro") === "1", full = !reduced && !late && !been && scrollY < 40, brief = !reduced && !full; html.classList.remove("is-wait");
      apply(d, full ? 2.35 : brief ? 0.55 : 0); drop.place(S.W * 0.5, h1.offsetTop + h1.offsetHeight * 0.5); if (full || brief) level(0);
      E.draw(); return E.settled().then(() => { // the first picture costs the most: the scene starts when it is through
        ready = true; html.dataset.ready = "1"; last = performance.now(); if (full) intro(); else if (brief) shortIntro(); else { reveal(); finish(); }
      });
    }).catch((e) => { console.error(e); flat(); });
    requestAnimationFrame(tick);
  }
  /* the graphics driver may take the picture away (sleep, update, crash): show the plain page at once and draw everything anew when it comes back */
  let reviving = 0;
  function revive() {
    if (E.gl.some((g) => g.isContextLost())) return; const fresh = G.create({ world: cv.world, glass: cv.glass, lite: !K.env.finePointer }, S); if (!fresh) return; Object.assign(E, fresh);
    E.ready().then(() => { html.classList.remove("is-flat"); html.classList.add("is-gl"); act = null; turning = null; S.melt.on = 0; S.rush = false; setSky(night ? 1 : 0); reveal(); return layout(); }).then(() => { drop.place(S.W * 0.5, h1.offsetTop + h1.offsetHeight * 0.5); drop.path = homePath; drop.still = false; ready = true; }).catch(flat);
  }
  if (E) [cv.world, cv.glass].forEach((c) => { c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; live = true; showBead(false); flat(); }); c.addEventListener("webglcontextrestored", () => { clearTimeout(reviving); reviving = setTimeout(revive, 250); }); });

  window.NASKVOZ = { E, drop, layout, setSky, toggleSky, frame, hold: false, get N() { return N; }, get act() { return act; } }; // for debugging
  start();
})();
