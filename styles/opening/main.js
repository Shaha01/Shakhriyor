/* ==========================================================
   ОПЕНИНГ · main
   The page as a film: one loop moves the scroll, the skies, the people (redrawn 12 times a second, like real
   animation "on twos"), the weather in front of them and the player at the bottom.
   Needs: ink, hero, props, cast, sky, clip and the shared KIT.
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, SITE = window.SITE, SFX = K.sfx, env = K.env, still = env.reduced, CLIP = window.CLIP, CAST = window.CAST, P = window.PROPS;
  const { TAU, clamp, mix, smooth, rng, shape, fill, line, circle } = window.INK;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, t = K.t;

  K.addStrings({
    ru: {
      "o.kick": "Портфолио в шести сериях", "o.play": "Смотреть опенинг", "o.toeps": "Сразу к сериям", "o.skip": "Пропустить", "o.tape": "Серии", "o.op": "Опенинг", "o.ed": "Эндинг", "o.sheet": "Лист персонажа", "o.ep": "Серия {n}",
      "o.e1": "Последний поворот", "o.e2": "Дождь, потом солнце", "o.e3": "Последний сеанс", "o.e4": "Город не спит", "o.e5": "Матч-пойнт", "o.e6": "Путешествие по кане",
      "o.kmh": "км/ч", "o.wet": "дождь", "o.dry": "солнце", "o.hit": "Нажми на экран: удар!", "o.catch": "Ветер несёт кану. Нажми на знак, и он скажет, как читается.", "o.next": "Продолжение следует",
      "o.n1": "волосы назад, ветер есть всегда", "o.n2": "поло с белым кантом", "o.f1": "код заработал", "o.f2": "финиш гонки", "o.f3": "«ещё одна серия»",
      "o.name": "Шахриёр Аброров", "o.c1": "представляет", "o.c2": "Смотри на экране", "o.c3": "В главной роли", "o.r1": "Интерфейсы", "o.r2": "Логика и данные", "o.r3": "Учёба", "o.r4": "Своё приложение",
      "o.k1": "В главной роли", "o.k2": "Режиссёр, сценарист и программист", "o.k3": "В сериях", "o.k4": "Анимация", "o.v4": "нарисована кодом на Canvas", "o.k5": "Небо, дождь и неон", "o.v5": "шейдеры WebGL", "o.k6": "Музыка", "o.v6": "160 ударов в минуту, сочинена и сыграна кодом", "o.k7": "Гость этого вечера", "o.v7": "ты. Спасибо, что досмотрел до титров",
    },
    en: {
      "o.kick": "A portfolio in six episodes", "o.play": "Watch the opening", "o.toeps": "Skip to the episodes", "o.skip": "Skip", "o.tape": "Episodes", "o.op": "Opening", "o.ed": "Ending", "o.sheet": "Character sheet", "o.ep": "Episode {n}",
      "o.e1": "The Last Corner", "o.e2": "Rain, Then Sun", "o.e3": "The Last Showing", "o.e4": "The City Never Sleeps", "o.e5": "Match Point", "o.e6": "A Journey Through Kana",
      "o.kmh": "km/h", "o.wet": "rain", "o.dry": "sun", "o.hit": "Click anywhere to smash the ball!", "o.catch": "The wind carries kana. Click a letter and it tells you how to read it.", "o.next": "To be continued",
      "o.n1": "hair swept back, there is always wind", "o.n2": "polo with white piping", "o.f1": "the code works", "o.f2": "the chequered flag", "o.f3": "“just one more episode”",
      "o.name": "Shahriyor Abrorov", "o.c1": "presents", "o.c2": "Now showing", "o.c3": "Starring", "o.r1": "Interfaces", "o.r2": "Logic and data", "o.r3": "Studies", "o.r4": "His own app",
      "o.k1": "Starring", "o.k2": "Directed, written and coded by", "o.k3": "Episodes", "o.k4": "Animation", "o.v4": "drawn by code on Canvas", "o.k5": "Sky, rain and neon", "o.v5": "WebGL shaders", "o.k6": "Music", "o.v6": "160 beats a minute, composed and played by code", "o.k7": "Tonight's special guest", "o.v7": "you. Thank you for staying for the credits",
    },
    uz: {
      "o.kick": "Olti qismli portfolio", "o.play": "Openingni ko'rish", "o.toeps": "Qismlarga o'tish", "o.skip": "O'tkazib yuborish", "o.tape": "Qismlar", "o.op": "Opening", "o.ed": "Ending", "o.sheet": "Qahramon varag'i", "o.ep": "{n}-qism",
      "o.e1": "So'nggi burilish", "o.e2": "Yomg'ir, keyin quyosh", "o.e3": "So'nggi seans", "o.e4": "Uxlamaydigan shahar", "o.e5": "Match-point", "o.e6": "Kana bo'ylab sayohat",
      "o.kmh": "km/soat", "o.wet": "yomg'ir", "o.dry": "quyosh", "o.hit": "Ekranni bosing: zarba!", "o.catch": "Shamol kanalarni uchiradi. Belgini bosing, u qanday o'qilishini aytadi.", "o.next": "Davomi bor",
      "o.n1": "soch orqaga, shamol doim bor", "o.n2": "oq hoshiyali polo", "o.f1": "kod ishladi", "o.f2": "poyga marrasi", "o.f3": "«yana bitta qism»",
      "o.name": "Shahriyor Abrorov", "o.c1": "taqdim etadi", "o.c2": "Ekranda", "o.c3": "Bosh rolda", "o.r1": "Interfeyslar", "o.r2": "Mantiq va ma'lumotlar", "o.r3": "O'qish", "o.r4": "O'z ilovasi",
      "o.k1": "Bosh rolda", "o.k2": "Rejissyor, ssenariy muallifi va dasturchi", "o.k3": "Qismlarda", "o.k4": "Animatsiya", "o.v4": "Canvas'da kod bilan chizilgan", "o.k5": "Osmon, yomg'ir va neon", "o.v5": "WebGL sheyderlari", "o.k6": "Musiqa", "o.v6": "daqiqasiga 160 zarb, kod bilan yozilgan va ijro etilgan", "o.k7": "Bugungi mehmon", "o.v7": "siz. Titrlargacha ko'rganingiz uchun rahmat",
    },
  });

  /* ---------- the title, letter by letter: a layer of ink under a layer of light ---------- */
  $("#logoS").innerHTML = ["b", "f"].map((l) => `<span class="lay lay--${l}">${[..."SHAHRIYOR"].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("")}</span>`).join("");
  $(".logo__a").innerHTML = `<span class="lay lay--b">ABROROV</span><span class="lay lay--f">ABROROV</span>`;

  /* ---------- the scenes ---------- */
  const EP = $$(".ep").map((el, i) => ({ el, i, stage: $(".stage", el), scene: el.dataset.scene, flow: "flow" in el.dataset, paper: "paper" in el.dataset, cx: +el.dataset.cx || 0.5, cy: +el.dataset.cy || 0.5, on: false, p: 0, vis: 0, k: 0 }));
  const by = (cls) => EP.find((e) => e.el.classList.contains(cls)), TITLE = EP[0], F1 = by("ep--f1"), RAIN = by("ep--rain"), FILM = by("ep--film"), NEON = by("ep--neon"), PONG = by("ep--pong"), KANA = by("ep--kana"), SHEET = by("ep--sheet"), DUSK = by("ep--end");

  /* projects: links and the short text come from config.js */
  const list = SITE.projects || [], proj = (e) => list.find((p) => p.repo === e.el.dataset.p);
  EP.forEach((e) => { const p = proj(e); if (!p) return; const code = $("[data-code]", e.el), demo = $("[data-demo]", e.el); if (code) code.href = "https://github.com/" + p.repo; if (demo) { if (/^https?:/i.test(p.demo || "")) demo.href = p.demo; else demo.remove(); } });
  const texts = () => { const l = K.lang(); EP.forEach((e) => { const p = proj(e), d = $("[data-desc]", e.el); if (p && d) d.textContent = (p.studio && (p.studio[l] || p.studio.ru)) || (p.desc && (p.desc[l] || p.desc.ru)) || ""; }); roll(); names(); };

  /* the credits at the end; new projects from config.js get here by themselves */
  function roll() {
    const row = (k, v) => `<p><small>${t(k)}</small>${v}</p>`, parts = list.slice().sort((a, b) => ((a.studio || {}).order || 99) - ((b.studio || {}).order || 99)).map((p) => K.esc(p.title));
    $("#roll").innerHTML = row("o.k1", t("o.name")) + row("o.k2", t("o.name")) + row("o.k3", parts.concat("Kanatabi").join("<br>")) + row("o.k4", t("o.v4")) + row("o.k5", t("o.v5")) + row("o.k6", t("o.v6")) + row("o.k7", t("o.v7")) + `<p>© ${new Date().getFullYear()} SHA</p>`;
  }

  /* ---------- the screens: a still picture first, the recording only while the episode is on ---------- */
  const shot = (e, x) => "../studio/shots/" + e.el.dataset.shot + "." + x;
  function screenOf(e) { if (e.scr !== undefined) return e.scr; const box = $("[data-clip]", e.el); if (!box) return (e.scr = null); const im = new Image(); im.alt = ""; im.decoding = "async"; im.src = shot(e, "webp"); box.append(im); return (e.scr = box); }
  function screenPlay(e, on) { const box = screenOf(e); if (!box || still || env.saveData) return; if (on && !e.video) { const v = (e.video = document.createElement("video")); v.muted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.preload = "auto"; v.poster = shot(e, "webp"); v.src = shot(e, "mp4"); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; box.append(v); } if (e.video) { if (on) { const q = e.video.play(); if (q) q.catch(() => {}); } else e.video.pause(); } }

  /* ---------- people ---------- */
  const ACT = $$("canvas.actor").map((cv) => { const c = CAST[cv.dataset.cast]; cv.width = 2; cv.height = Math.max(1, Math.round((2 * c.box[3]) / c.box[2])); cv.style.aspectRatio = c.box[2] + " / " + c.box[3]; return { cv, c, g: cv.getContext("2d"), ep: EP.find((e) => e.el.contains(cv)), name: cv.dataset.cast, w: 0, f: -1 }; });
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  function paint(a, time) {
    if (!a.w) return; const k = Math.min(dpr, tall ? 2 : 1.6), w = Math.round(a.w * k), h = Math.round((a.w * a.c.box[3] / a.c.box[2]) * k), g = a.g, e = a.ep; if (Math.abs(a.cv.width - w) > 1) { a.cv.width = w; a.cv.height = h; } const s = w / a.c.box[2];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(s, 0, 0, s, -a.c.box[0] * s, -a.c.box[1] * s); const o = { k: e.k };
    if (a.name === "star" || a.name === "pong") o.look = [clamp(mouse.x * 1.1, -1, 1) - 0.1, mouse.y * 0.8]; if (a.name === "neon") o.look = [-mouse.x, mouse.y * 0.8]; if (a.name === "rain") o.s = smooth((e.p - 0.3) / 0.48); if (still) o.open = 1;
    a.c.draw(g, time, o);
  }

  /* ---------- the sky ---------- */
  const skyCv = $("#sky"), sky = window.SKY.create(skyCv); if (!sky) root.classList.add("no-sky");
  const fx = $("#fx"), fg = fx.getContext("2d"); let W = 0, H = 0, VH = 0, dpr = 1, tall = false, cut = 0, fk = 1, skyK = 1, fxDirty = false;
  function layout() {
    W = root.clientWidth; dpr = Math.min(window.devicePixelRatio || 1, 3); tall = W <= 760 || W / window.innerHeight < 0.9; H = TITLE.stage.clientHeight; VH = Math.max(skyCv.clientHeight, H); const cs = getComputedStyle(root); cut = tall ? W * 0.12 : W * 0.065; void cs;
    const y = window.scrollY; EP.forEach((e) => { const r = e.el.getBoundingClientRect(); e.top = r.top + y; e.h = r.height; }); ACT.forEach((a) => { a.w = a.cv.offsetWidth; a.f = -1; });
    if (sky) { skyK = Math.min(skyK, 1); sky.size(W, VH, (tall ? Math.min(dpr, 1.25) : Math.min(dpr, 1.25)) * skyK); } fk = Math.min(dpr, 1.5); fx.width = Math.round(W * fk); fx.height = Math.round(VH * fk);
    KEEP.length = 0; if (H < 520) KEEP.push(".kana__head"); KEEP.push(".kana__say"); KEEP.forEach((s, i) => { const q = $(s); KEEP[i] = { l: q.offsetLeft, t: q.offsetTop, r: q.offsetLeft + q.offsetWidth, b: q.offsetTop + q.offsetHeight }; });
    { const q = phoneEl; phone.l = q.offsetLeft; phone.r = phone.l + q.offsetWidth; phone.t = q.offsetTop; phone.b = phone.t + q.offsetHeight; } DUSK.foot = $(".footer").offsetHeight;
    TITLE.cx = tall ? 0.44 : 0.71; TITLE.cy = tall ? 0.42 : 0.45; FILM.cx = tall ? 1 : 0; F1.cx = 0.53; PONG.cx = tall ? 0.62 : 0.66; PONG.cy = tall ? 0.55 : 0.42;
  }

  /* ---------- in front of the picture ---------- */
  const seedOf = (n, s) => { const r = rng(s); return Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); }, wrap = (v, m) => ((v % m) + m) % m;
  const EMB = seedOf(34, 5), PET = seedOf(26, 8), NEA = seedOf(26, 11), LET = seedOf(tall ? 7 : 11, 14).map((r, i) => ({ r, c: [["あ", "a"], ["か", "ka"], ["つ", "tsu"], ["ね", "ne"], ["は", "ha"], ["み", "mi"], ["ゆ", "yu"], ["ら", "ra"], ["き", "ki"], ["そ", "so"], ["ふ", "fu"]][i], x: 0, y: 0, z: 0, hit: -9 }));
  const petal = (x, y, a, s, col) => { fg.save(); fg.translate(x, y); fg.rotate(a); fg.scale(1, 0.45 + 0.4 * Math.sin(a * 1.7)); fill(fg, shape([[-s, 0, 1], [0, -s * 0.62], [s, -s * 0.12, 0.6], [s * 0.8, s * 0.2, 0.6], [0, s * 0.5]]), col); fg.restore(); };
  /* the ball flies there and back on the beat; a click sends it into the glass */
  const game = { a: 14, smash: -9, side: 0, last: 0 };
  const FRONT = {
    burst(T, y) { for (const r of EMB) { if (r[0] < 0.46 && r[4] > 0.35) continue; const z = 0.4 + r[2] * 1.2, py = y + H * 1.05 - wrap(r[1] * H * 1.3 + T * 120 * z, H * 1.3), px = r[0] * W + Math.sin(T * 1.3 + r[3] * 9) * 26 * z, s = (5 + 11 * r[4]) * z; fg.fillStyle = r[3] > 0.55 ? "#ffe07a" : r[3] > 0.25 ? "#b9fff8" : "#ff8a5c"; fg.beginPath(); fg.moveTo(px, py - s * 1.7); fg.lineTo(px + s * 0.45, py); fg.lineTo(px, py + s * 1.7); fg.lineTo(px - s * 0.45, py); fg.fill(); } },
    road(T, y, e) { /* sparks from under the car, bits of rubber */
      const z = e.car || 0.2, ox = W * 0.53, oy = y + H * (0.455 + 0.5 * z); fg.lineCap = "round"; for (const r of EMB) { const q = wrap(T * (1.3 + r[4]) + r[0], 1), a = -0.15 - r[1] * 0.75, d = r[2] > 0.5 ? 1 : -1, v = (240 + r[3] * 620) * z, x = ox + d * (W * 0.16 * z + Math.cos(a) * v * q), py = oy + Math.sin(a) * v * q + 480 * z * q * q, l = 26 * z * (1 - q); fg.strokeStyle = r[4] > 0.5 ? "#fff2c4" : "#ffae3d"; fg.lineWidth = 3.5 * z * (1 - q) + 0.5; fg.beginPath(); fg.moveTo(x, py); fg.lineTo(x - d * l, py - (Math.sin(a) * v + 960 * z * q) * l / v); fg.stroke(); } },
    rainy(T, y, e) { const s = smooth((e.p - 0.3) / 0.48); if (s < 0.96) { fg.strokeStyle = `rgba(235,244,255,${0.62 * (1 - s)})`; for (const r of NEA) { const z = 0.6 + r[2], py = y + wrap(r[1] * H * 1.4 + T * 1900 * z, H * 1.4) - H * 0.2, px = r[0] * W * 1.1 - (py - y) * 0.12, l = 120 * z; fg.lineWidth = 1.2 + 2 * r[3]; fg.beginPath(); fg.moveTo(px, py); fg.lineTo(px + l * 0.12, py - l); fg.stroke(); } } if (s > 0.25) for (const r of PET) { const z = 0.5 + r[2]; petal(wrap(r[0] * W * 1.2 - T * 60 * z, W * 1.2) - W * 0.1, y + wrap(r[1] * H * 1.2 + T * 46 * z, H * 1.2) - H * 0.1, r[3] * 6 + T * (0.8 + r[4]), 11 * z, `rgba(255,190,210,${(s - 0.25) * 1.3})`); } },
    neon(T, y) { for (const r of NEA) { const z = 0.6 + r[2], py = y + wrap(r[1] * H * 1.4 + T * 2100 * z, H * 1.4) - H * 0.2, px = r[0] * W * 1.1 - (py - y) * 0.12, l = 130 * z; fg.strokeStyle = r[4] > 0.6 ? "rgba(255,120,200,.5)" : "rgba(150,240,255,.42)"; fg.lineWidth = 1 + 2 * r[3]; fg.beginPath(); fg.moveTo(px, py); fg.lineTo(px + l * 0.12, py - l); fg.stroke(); } },
    sport(T, y, e) {
      const b = bat(), D = 0.75, q = wrap(T / D, 2), a = q < 1 ? q : 2 - q, fx0 = W * (tall ? 0.1 : 0.16), fy = y + H * 0.36, pos = (v) => { v = clamp(v); return [mix(fx0, b.x, v), mix(fy, b.y, v) - Math.sin(v * Math.PI) * H * 0.2]; }, since = T - game.smash, side = q < 1 ? 0 : 1; e.k = Math.max(0, 1 - Math.min(Math.abs(q - 1) * 4.5, 1)) * (since > 1 ? 1 : 0);
      if (since < 0.62) { const v = since / 0.62, r = mix(26, Math.hypot(W, H) * 0.34, v * v * v), x = mix(b.x, W * 0.36, v), py = mix(b.y, y + H * 0.42, v); e.k = Math.max(0, 1 - since * 1.6); fg.globalAlpha = clamp((1 - v) * 5); ball(x, py, r); fg.globalAlpha = 1; return; } if (since < 1) return;
      if (side !== game.side) { game.side = side; if (e.on && !CLIP.on) SFX.play("o.ball", side); }
      fg.strokeStyle = "rgba(255,255,255,.75)"; fg.lineCap = "round"; const dir = q < 1 ? -1 : 1; for (let i = 0; i < 9; i++) { const [x0, y0] = pos(a + dir * i * 0.028), [x1, y1] = pos(a + dir * (i + 1) * 0.028); fg.lineWidth = (1 - i / 9) * mix(8, 26, a); fg.beginPath(); fg.moveTo(x0, y0); fg.lineTo(x1, y1); fg.stroke(); } const [x, py] = pos(a); ball(x, py, mix(9, 25, a) * (tall ? 0.75 : 1));
    },
    summer(T, y) {
      for (const r of PET) { const z = 0.4 + r[2]; fg.fillStyle = "#ffffffdd"; const x = wrap(r[0] * W * 1.2 - T * 90 * z, W * 1.2) - W * 0.1, py = y + r[1] * H + Math.sin(T * 1.4 + r[3] * 9) * 20; fg.beginPath(); fg.arc(x, py, 1.2 + 2.4 * z, 0, TAU); fg.fill(); }
      LET.forEach((l, i) => { const r = l.r, z = 0.65 + r[2] * 0.75, size = clamp(H * 0.059, 26, tall ? 38 : 56) * z; l.z = size; l.x = wrap(W * 1.12 - (r[0] * W * 1.3 + T * 74 * z), W * 1.3) - W * 0.12; l.y = y + H * ((tall ? 0.31 : 0.14) + (tall ? 0.3 : 0.5) * ((i * 0.37 + r[1] * 0.3) % 1)) + Math.sin(T * 1.7 + i) * 18; const h = T - l.hit, b = h < 1.7 ? Math.sin(clamp(h * 3) * Math.PI) * 0.5 : 0; const away = Math.min(out(phone, l.x, l.y - y), ...KEEP.map((q) => out(q, l.x, l.y - y))); if (away <= 0) { l.y = -999; return; } fg.save(); fg.globalAlpha = away; fg.translate(l.x, l.y); fg.rotate(Math.sin(T * 1.2 + i * 2) * 0.28); fg.scale(1 + b, 1 + b); fg.font = `900 ${size}px 'Zen Maru Gothic', sans-serif`; fg.textAlign = "center"; fg.lineJoin = "round"; fg.lineWidth = size * 0.16; fg.strokeStyle = "#0d3f86"; fg.strokeText(l.c[0], 0, size * 0.36); fg.fillStyle = h < 1.7 ? "#ffd83d" : "#fff"; fg.fillText(l.c[0], 0, size * 0.36); fg.restore();
        if (h < 1.7) { const a = clamp((1.7 - h) * 5) * clamp(h * 12), yy = l.y - size * 0.95 - 14 * clamp(h * 6); fg.globalAlpha = a; fg.font = "900 24px 'Zen Maru Gothic', sans-serif"; const w = fg.measureText(l.c[1]).width + 30; fg.fillStyle = "#ff5a4e"; fg.beginPath(); fg.roundRect(l.x - w / 2, yy - 20, w, 38, 19); fg.fill(); fg.fillStyle = "#fff"; fg.fillText(l.c[1], l.x, yy + 7); fg.globalAlpha = 1; } });
    },
    dusk(T, y) { for (const r of PET) { const z = 0.4 + r[2]; petal(wrap(r[0] * W * 1.2 - T * 42 * z, W * 1.2) - W * 0.1, y + wrap(r[1] * H * 1.2 + T * 30 * z, H * 1.2) - H * 0.1, r[3] * 6 + T * (0.6 + r[4] * 0.8), 9 * z, r[4] > 0.5 ? "#ffb8a0cc" : "#ff8fa8cc"); } },
  };
  const ball = (x, y, r) => { fill(fg, circle(x, y, r), "#fff"); fill(fg, shape([[x - r * 0.2, y + r * 0.97], [x + r * 0.75, y + r * 0.6], [x + r * 0.98, y - r * 0.1], [x + r * 0.5, y + r * 0.5]]), "#c9dbe6"); line(fg, circle(x, y, r), "#053a55", Math.max(2, r * 0.1)); };
  const batman = $("#batman"), bat = () => { const r = batman.getBoundingClientRect(), b = CAST.pong.box, s = r.width / b[2]; return { x: r.left + (120 - b[0]) * s, y: r.top + (1070 - b[1]) * s }; };
  $("#court").addEventListener("click", (ev) => { if (ev.target.closest("a, button") || still) return; if (time - game.smash < 1) return; game.smash = time; game.a = game.a >= 15 ? 14 : game.a + 1; PONG.el.classList.remove("is-smash"); void PONG.el.offsetWidth; PONG.el.classList.add("is-smash"); SFX.play("o.smash"); setTimeout(() => ($("#scoreA").textContent = game.a), 350); });
  $("#field").addEventListener("click", (ev) => { if (ev.target.closest("a, button") || still) return; let best = null, d = 1e9; LET.forEach((l) => { const q = Math.hypot(l.x - ev.clientX, l.y - ev.clientY); if (q < d) { d = q; best = l; } }); if (best && d < Math.max(46, best.z)) { best.hit = time; SFX.play("o.kana", LET.indexOf(best)); } });
  $("#field").addEventListener("pointermove", (ev) => { if (ev.pointerType !== "mouse") return; KANA.stage.style.cursor = LET.some((l) => Math.hypot(l.x - ev.clientX, l.y - ev.clientY) < Math.max(40, l.z * 0.8)) ? "pointer" : ""; });

  /* the letters fade before the phone and before the text */
  const phone = { l: 9e9, r: 9e9, t: 9e9, b: 9e9 }, phoneEl = $(".kana__phone"), KEEP = [], out = (q, x, y) => clamp(Math.max(q.l - x, x - q.r, q.t - y, y - q.b) / 50 + 0.2);
  const grass = $("#grass"), gg = grass.getContext("2d"); let grassF = -1;
  function lawn(T) { const f = Math.floor(T * 12); if (f === grassF) return; grassF = f; const w = grass.offsetWidth, h = grass.offsetHeight, k = Math.min(dpr, 1.25); if (grass.width !== Math.round(w * k)) { grass.width = Math.round(w * k); grass.height = Math.round(h * k); } gg.setTransform(k, 0, 0, k, 0, 0); gg.clearRect(0, 0, w, h); P.grass(gg, { t: f / 12, w, h: h * 0.98, n: tall ? 46 : 110, seed: 9, colors: ["#1f6a39", "#2a7d43", "#3c9a4e", "#58b85a"] }); }

  /* ---------- small things that follow the scroll ---------- */
  const put = (el, v) => { if (el && el.__v !== v) { el.__v = v; el.textContent = v; } }, css = (el, k, v) => { const c = (el.__c = el.__c || {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } };
  const lane = $("#lane"), lap = $("#lapPath"), dot = $("#lapDot"), lapLen = lap.getTotalLength ? lap.getTotalLength() : 1, speed = $("#speed"), gear = $("#gear"), rpm = $("#rpm"), temp = $("#temp"), sky2 = $("#sky2");
  const TICK = {
    burst(e, T) { e.k = still ? 0 : Math.exp(-wrap(T, 0.75) * 6) * 0.5; css(e.stage, "--mx", mouse.x.toFixed(3)); },
    road(e, T) { const q = 1 - Math.pow(1 - clamp(e.in * 0.35 + e.p * 1.5), 3), z = 0.12 + 0.88 * q + smooth((e.p - 0.86) / 0.14) * 0.3 + (still ? 0 : Math.sin(T * 2.1) * 0.006); e.car = z; css(lane, "--car", z.toFixed(4)); const v = clamp(e.in * 0.3 + e.p * 0.9), sp = Math.round(84 + 236 * (1 - Math.pow(1 - v, 2.2)) + (still ? 0 : Math.sin(T * 7) * 2)); put(speed, sp); const g = clamp(Math.floor((sp - 60) / 34) + 1, 2, 8); put(gear, g); css(rpm, "--rpm", (0.45 + 0.55 * (((sp - 60) % 34) / 34)).toFixed(2)); if (lapLen > 1 && lap.getPointAtLength) { const pt = lap.getPointAtLength(lapLen * e.p); dot.setAttribute("cx", pt.x.toFixed(1)); dot.setAttribute("cy", pt.y.toFixed(1)); } },
    rainy(e) { const s = smooth((e.p - 0.3) / 0.48); put(temp, "+" + Math.round(9 + 15 * s) + "°"); const w = s > 0.5; if (e.dry !== w) { e.dry = w; e.el.classList.toggle("is-dry", w); sky2.setAttribute("data-i18n", w ? "o.dry" : "o.wet"); sky2.textContent = t(w ? "o.dry" : "o.wet"); } css(e.stage, "--mx", mouse.x.toFixed(3)); if (amb) amb.rain(1 - s); },
    neon(e) { css(e.stage, "--mx", mouse.x.toFixed(3)); },
  };

  /* ---------- the player ---------- */
  const tape = $("#tapeLine"), nowEl = $("#tapeNow"), timeEl = $("#tapeTime"); let here = -1;
  const label = (e) => (e === TITLE ? ["OP", t("o.op")] : e === SHEET ? ["設定", t("o.sheet")] : e === DUSK ? ["ED", t("o.ed")] : [t("o.ep", { n: e.i }), e === KANA ? "Kanatabi" : (proj(e) || {}).title || ""]);
  EP.forEach((e) => { const li = document.createElement("li"); if (e.paper || e.flow) li.className = "is-wide"; const a = document.createElement("a"); a.href = "#" + (e.el.id || "ep" + e.i); if (!e.el.id) e.el.id = "ep" + e.i; a.innerHTML = "<i></i><span></span>"; li.append(a); tape.append(li); e.tab = a; });
  function names() { EP.forEach((e) => { const [a, b] = label(e); $("span", e.tab).textContent = a + " · " + b; e.tab.setAttribute("aria-label", a + ": " + b); }); here = -1; }
  const nav = $$(".top__nav a");
  function player(y) {
    let cur = 0; EP.forEach((e, i) => { if (e.top - y < H * 0.5) cur = i; const f = clamp((y + H * 0.5 - e.top) / e.h); css(e.tab, "--f", (e === EP[0] && y < 4 ? 0 : f).toFixed(3)); }); const max = Math.max(1, root.scrollHeight - window.innerHeight), s = Math.round(clamp(y / max) * 1440); put(timeEl, String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"));
    if (cur !== here) { const first = here < 0; here = cur; const e = EP[cur], [a, b] = label(e); nowEl.innerHTML = `<b>${a}</b>${K.esc(b)}`; const id = cur >= 1 && cur <= 5 ? "projects" : e.el.id; nav.forEach((n) => n.classList.toggle("is-here", n.getAttribute("href") === "#" + id && cur > 0)); if (!first && !CLIP.on) SFX.play("o.cut"); if (amb) amb.set(e.scene); }
  }

  /* ---------- sound ---------- */
  const L = SFX.lib; let amb = null;
  if (L) {
    SFX.register("o.cut", () => { L.noise({ dur: 0.16, vol: 0.09, type: "bandpass", f: 700, f2: 3600, q: 1.2, a: 0.03, rel: 0.1 }); L.tone({ f: 150, f2: 58, type: "sine", t: 0.1, dur: 0.3, vol: 0.2, rel: 0.24 }); });
    SFX.register("o.ball", (far) => { L.tone({ f: far ? 940 : 1240, f2: far ? 700 : 880, type: "triangle", dur: 0.05, vol: far ? 0.05 : 0.09, rel: 0.04, pan: far ? 0.35 : -0.4 }); });
    SFX.register("o.smash", () => { L.noise({ dur: 0.07, vol: 0.3, type: "highpass", f: 2200, q: 0.7, rel: 0.05 }); L.tone({ f: 260, f2: 48, type: "sine", dur: 0.42, vol: 0.4, rel: 0.34 }); L.noise({ t: 0.05, dur: 0.5, vol: 0.12, type: "bandpass", f: 2600, f2: 400, q: 1, rel: 0.4 }); });
    SFX.register("o.kana", (i) => { const N = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], f = 440 * Math.pow(2, (N[i % 11] - 69) / 12); L.tone({ f, type: "sine", dur: 0.5, vol: 0.14, rel: 0.45 }); L.tone({ f: f * 2.01, type: "sine", dur: 0.3, vol: 0.05, rel: 0.27 }); });
    /* every episode has its own air */
    SFX.ambient((ctx, dest) => {
      const nodes = [], bus = {}, keep = (n) => { nodes.push(n); return n; }, mk = (name) => { const b = ctx.createGain(); b.gain.value = 0; b.connect(dest); return (bus[name] = b); };
      const hiss = (to, type, f, q, v) => { const s = keep(ctx.createBufferSource()), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = L.noiseBuffer(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(to); s.start(0, Math.random() * 0.8); return { b, g }; };
      const osc = (to, type, f, v) => { const o = keep(ctx.createOscillator()), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(to); o.start(); return { o, g }; }, lfo = (param, f, v, type = "sine") => { const o = keep(ctx.createOscillator()), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(param); o.start(); };
      const lp = (to, f) => { const b = ctx.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = f; b.connect(to); return b; };
      { const b = mk("burst"), n = hiss(b, "bandpass", 480, 1.1, 0.05); lfo(n.b.frequency, 0.19, 160); }
      { const b = mk("road"), f = lp(b, 520); [[62, 0.05], [93.5, 0.035], [124.6, 0.02]].forEach(([q, v]) => { const o = osc(f, "sawtooth", q, v); lfo(o.o.frequency, 0.23, q * 0.06); }); hiss(b, "bandpass", 1500, 0.6, 0.016); }
      const rainBus = mk("rainy"), wet = ctx.createGain(); wet.connect(rainBus); hiss(wet, "highpass", 2600, 0.5, 0.03); hiss(wet, "bandpass", 900, 0.6, 0.035); { const n = hiss(rainBus, "bandpass", 420, 1, 0.012); lfo(n.b.frequency, 0.13, 120); }
      { const b = mk("cinema"), n = hiss(b, "bandpass", 2400, 1.4, 0.014); lfo(n.g.gain, 12, 0.014, "square"); osc(lp(b, 300), "sawtooth", 50, 0.018); }
      { const b = mk("neon"), f = lp(b, 380); osc(f, "sawtooth", 55, 0.06); osc(f, "sawtooth", 55.4, 0.06); osc(f, "square", 110.2, 0.012); hiss(b, "highpass", 3200, 0.5, 0.014); lfo(f.frequency, 0.11, 140); }
      { const b = mk("summer"), n = hiss(b, "bandpass", 620, 0.8, 0.04), c = hiss(b, "bandpass", 4600, 14, 0.016); lfo(n.b.frequency, 0.16, 220); lfo(c.g.gain, 17, 0.014); }
      { const b = mk("dusk"), n = hiss(b, "bandpass", 360, 1, 0.04), f = lp(b, 700); lfo(n.b.frequency, 0.12, 110); [220, 277.2, 329.6, 415.3].forEach((q, i) => { const o = osc(f, "triangle", q, 0.010); lfo(o.g.gain, 0.07 + i * 0.03, 0.007); }); }
      const api = (amb = { set(n) { for (const k in bus) bus[k].gain.setTargetAtTime(k === n && !CLIP.on ? 1 : 0, ctx.currentTime, 0.35); }, rain(v) { wet.gain.setTargetAtTime(v, ctx.currentTime, 0.2); }, stop() { nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ignore */ } }); amb = null; } }); if (here >= 0) api.set(EP[here].scene); return api;
    });
  }

  /* ---------- the loop ---------- */
  let lenis = null, time = 0, last = performance.now(), slow = 0, fast = 0, shown = 0;
  if (window.Lenis && !still && env.finePointer) { try { lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1, autoRaf: false }); } catch (e) { lenis = null; } }
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (document.hidden) return; if (CLIP.hold) return;
    if (!still) time += dt; if (lenis && !CLIP.on) lenis.raf(now); pace(raw);
    if (CLIP.on) { CLIP.frame(); if (CLIP.on && !CLIP.last) return; } mouse.x += (mouse.tx - mouse.x) * 0.09; mouse.y += (mouse.ty - mouse.y) * 0.09; draw(window.scrollY);
  }
  function draw(y) {
    const skies = [], f = Math.floor(time * 12), front = []; let edges = [];
    for (const e of EP) {
      const a = e.top - y, b = a + e.h, near = a < VH + cut && b > -cut, el = e.el; if (e.near !== near) { e.near = near; el.classList.toggle("is-near", near); if (near) { screenOf(e); if (e.scene && sky) sky.warm(e.scene); } else { e.full = null; if (e.on) { e.on = false; el.classList.remove("is-on"); screenPlay(e, false); } } } if (!near) { if (a < H * 2.2 && a > 0) { screenOf(e); if (e.scene && sky) sky.warm(e.scene); } continue; }
      const vis = Math.min(b, H) - Math.max(a, 0); if (!e.on && vis > H * 0.52) { e.on = true; el.classList.add("is-on"); screenPlay(e, true); if (amb) amb.set(EP[Math.max(0, here)].scene); }
      e.p = clamp(-a / Math.max(1, e.h - H)); e.in = clamp(1 - a / H); const full = a <= (e.i ? -cut : 0) && b >= VH + cut + (e.foot || 0); if (e.full !== full) { e.full = full; el.classList.toggle("is-full", full); } if (e.i && a > -cut && a < VH) edges.push(a);
      if (!e.scene) continue; css(e.stage, "--p", e.p.toFixed(3)); const st = a > 0 ? a : Math.min(0, b - H); if (TICK[e.scene]) TICK[e.scene](e, time);
      if (sky) skies.push({ scene: e.scene, top: st, h: H, cut: [e.i ? a + cut : -9, e.i ? a : -9, e === DUSK ? VH + 9 : b, e === DUSK ? VH + 9 : b - cut], s: e.scene === "road" ? 0.4 : e.scene === "summer" ? e.p : e.p, k: e.k, cx: e.cx, cy: e.cy }); if (FRONT[e.scene]) front.push([e, st, a, b]);
    }
    if (sky && skies.length) sky.draw(skies, time + 3, [mouse.x, mouse.y]);
    for (const a of ACT) if (a.ep.near && a.f !== f) { const e = a.ep, r = e.scene && !e.flow ? 1 : visible(a, y); if (r) { a.f = f; paint(a, f / 12 + 1); } } if (KANA.near) lawn(time);
    if (front.length || edges.length || fxDirty) {
      fg.setTransform(fk, 0, 0, fk, 0, 0); fg.clearRect(0, 0, W, VH); fxDirty = false; for (const [e, st, a, b] of front) { fg.save(); if (!e.full) { fg.beginPath(); fg.moveTo(0, e.i ? a + cut : 0); fg.lineTo(W, e.i ? a : 0); fg.lineTo(W, e === DUSK ? b - e.foot : b - cut); fg.lineTo(0, e === DUSK ? b - e.foot : b); fg.clip(); } if (!still) FRONT[e.scene](time, st, e); fg.restore(); fxDirty = true; }
      for (const a of edges) { const w = tall ? 7 : 12; fg.fillStyle = "#0b0712"; fg.beginPath(); fg.moveTo(0, a + cut - w); fg.lineTo(W, a - w); fg.lineTo(W, a + w); fg.lineTo(0, a + cut + w); fg.fill(); fg.fillStyle = "#fff"; fg.beginPath(); fg.moveTo(0, a + cut - w * 0.55); fg.lineTo(W, a - w * 0.55); fg.lineTo(W, a + w * 0.2); fg.lineTo(0, a + cut + w * 0.2); fg.fill(); fxDirty = true; }
    }
    player(y);
  }
  const visible = (a) => { const r = a.cv.getBoundingClientRect(); return r.bottom > 0 && r.top < VH; };
  /* a weak video card gets a softer sky, not a slower film */
  function pace(raw) { if (!sky || still || raw > 0.25) return; shown++; if (shown < 50) return; if (raw > 0.0215) { slow++; } else fast++; if (slow + fast >= 60) { if (slow > 26 && skyK > 0.55) { skyK *= 0.84; sky.size(W, VH, Math.min(dpr, 1.25) * skyK); } slow = fast = 0; } }

  /* ---------- moving around ---------- */
  const goal = (e) => (e === TITLE ? 0 : e.paper || e.flow ? e.top + cut * 0.75 : e.top + (e.h - H) * 0.45);
  function go(e, fastly) { const y = Math.round(goal(e)); if (fastly || still) window.scrollTo(0, y); else if (lenis) lenis.scrollTo(y, { duration: 1.25, force: true }); else window.scrollTo({ top: y, behavior: "smooth" }); }
  document.addEventListener("click", (ev) => { const a = ev.target.closest('a[href^="#"]'); if (!a) return; const e = EP.find((x) => "#" + x.el.id === a.getAttribute("href")); if (!e) return; ev.preventDefault(); go(e); });
  addEventListener("keydown", (ev) => { if (CLIP.on || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") || ev.target.closest("input, textarea, [role=dialog]") || document.querySelector("[role=dialog]:not([hidden])[aria-modal=true]")) return; const e = EP[clamp(here + (ev.key === "ArrowRight" ? 1 : -1), 0, EP.length - 1)]; if (e) go(e); });
  if (env.finePointer) addEventListener("pointermove", (ev) => { mouse.tx = (ev.clientX / W) * 2 - 1; mouse.ty = (ev.clientY / Math.max(1, H)) * 2 - 1; }, { passive: true });

  /* ---------- the clip ---------- */
  let from = null;
  CLIP.init({
    tr: t, calm: still, ctx: () => (L ? L.ctx() : null), isOn: () => SFX.supported && SFX.isOn(),
    sky: (l, T, m) => { if (sky) sky.draw(l, T + 3, m); },
    before() { if (lenis) lenis.stop(); window.scrollTo(0, 0); if (sky) ["dawn", "burst", "summer", "neon", "road", "rainy", "cinema", "sport"].forEach((n) => sky.warm(n)); if (amb) amb.set("none"); EP.forEach((e) => { if (e.on && e !== TITLE) screenPlay(e, false); }); },
    /* the last hit: the title is thrown on the screen again, now for real */
    reveal() { TITLE.el.classList.remove("is-on"); void TITLE.el.offsetWidth; TITLE.on = false; ACT.forEach((a) => (a.f = -1)); },
    after() { if (lenis) { lenis.start(); lenis.scrollTo(0, { immediate: true }); } fxDirty = true; if (amb) amb.set("burst"); if (from) from.focus({ preventScroll: true }); from = null; },
  });
  [["#playClip"], ["#playClip2"]].forEach(([s]) => { const b = $(s); b.addEventListener("click", () => { from = b; CLIP.start(); }); ["pointerenter", "focus"].forEach((n) => b.addEventListener(n, () => CLIP.load(), { once: true, passive: true })); });
  SFX.onChange((on) => CLIP.sound(on));

  /* ---------- the form ---------- */
  K.bindForm($("#msgForm"), (key, kind, mail) => { const s = $("#msgStatus"); s.className = "msg__status" + (kind ? " " + kind : ""); s.innerHTML = key ? K.esc(t(key)) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; });

  /* ---------- start ---------- */
  K.onLang(() => { texts(); requestAnimationFrame(layout); }); K.start(); layout();
  let rz = 0; const relay = () => { clearTimeout(rz); rz = setTimeout(layout, 120); }; addEventListener("resize", relay); if ("ResizeObserver" in window) new ResizeObserver(relay).observe($("main"));
  const e0 = EP.find((e) => location.hash && "#" + e.el.id === location.hash); if ("scrollRestoration" in history && !e0) { /* the browser puts the reader back where he was */ } if (e0) go(e0, true);
  /* canvas text needs the fonts to be here */
  if (document.fonts) { Promise.all(["400 40px 'Dela Gothic One'", "400 40px 'Reggae One'", "900 40px 'Zen Maru Gothic'"].map((f) => document.fonts.load(f, "SHAかあ旅"))).then(() => { layout(); ACT.forEach((a) => (a.f = -1)); }, () => {}); document.fonts.ready.then(layout); }
  if (sky && !env.saveData) setTimeout(() => sky.warmAll(["burst", "road", "rainy", "cinema", "neon", "sport", "summer", "dusk", "dawn"]), 600);
  if (!env.saveData) setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(() => CLIP.load(), { timeout: 4000 }) : CLIP.load()), 3500);
  root.dataset.ready = "1"; window.OPENING = { EP, go, layout, get time() { return time; }, scale: () => skyK };
  requestAnimationFrame((n) => { last = n; if (still) { const loop = () => { draw(window.scrollY); }; loop(); addEventListener("scroll", () => requestAnimationFrame(loop), { passive: true }); } requestAnimationFrame(frame); });
})();
