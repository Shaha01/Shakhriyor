/* ==========================================================
   Style registry: every look of the portfolio.
   Loaded in <head> of index.html (Studio, the main style), racing.html, life.html and styles/<id>/index.html.
   On the home page it sends a returning visitor straight to the style they picked last time.
   ready: false → the style shows in the menu as "coming soon".
   ========================================================== */
(function () {
  "use strict";

  var me = document.currentScript;
  var root = me ? me.src.replace(/assets\/js\/styles\.js(\?.*)?$/, "") : "";

  var LIST = [
    { id: "studio", path: "", ready: true, world: "main", bg: "#c4c4c3", accent: "#d9342b",
      name: { ru: "Студия", en: "Studio", uz: "Studiya" },
      line: { ru: "Коротко о главном: портрет в студии, а за спиной экран с проектами.", en: "The short version: a studio portrait with the projects on a screen behind.", uz: "Qisqa va aniq: studiyadagi portret, orqada esa loyihalar ekrani." } },
    { id: "f1", path: "racing.html", ready: true, world: "speed", bg: "#050506", accent: "#ff2a3d",
      name: { ru: "Гонки", en: "Racing", uz: "Poyga" },
      line: { ru: "Стартовые огни, телеметрия и трасса вместо полосы прокрутки.", en: "Start lights, telemetry and a race track instead of a scrollbar.", uz: "Start chiroqlari, telemetriya va aylantirish chizig'i o'rnida trassa." } },
    { id: "manga", path: "styles/manga/", ready: true, world: "anime", bg: "#ffffff", accent: "#e3171e",
      name: { ru: "Манга", en: "Manga", uz: "Manga" },
      line: { ru: "Портфолио как глава манги: панели, тушь и звуковые надписи.", en: "The portfolio as a manga chapter: panels, ink and sound effects.", uz: "Portfolio manga bobi kabi: panellar, tush va ovoz yozuvlari." } },
    { id: "radio", path: "styles/radio/", ready: true, world: "retro", bg: "#3a2208", accent: "#ffb347",
      name: { ru: "Радио", en: "Radio", uz: "Radio" },
      line: { ru: "Ламповый приёмник: крутишь шкалу и ловишь проекты как станции.", en: "A valve radio: turn the dial and tune into projects like stations.", uz: "Lampali radio: shkalani bur va loyihalarni stansiyalar kabi tut." } },
    { id: "blackhole", path: "styles/blackhole/", ready: true, world: "space", bg: "#05030a", accent: "#ff9a3c",
      name: { ru: "Чёрная дыра", en: "Black hole", uz: "Qora tuynuk" },
      line: { ru: "Проекты летят по орбитам, а скролл затягивает внутрь.", en: "Projects fly on orbits, and scrolling pulls you inside.", uz: "Loyihalar orbitada uchadi, aylantirish esa ichkariga tortadi." } },
    { id: "dots", path: "styles/dots/", ready: true, world: "tech", bg: "#ffffff", accent: "#8797ff",
      name: { ru: "Точки", en: "Dots", uz: "Nuqtalar" },
      line: { ru: "Одни и те же точки собираются в портрет, проекты и контакты.", en: "The same dots gather into a portrait, projects and contacts.", uz: "Bir xil nuqtalar portret, loyihalar va kontaktlarga yig'iladi." } },
    { id: "oasis", path: "styles/oasis/", ready: true, world: "nature", bg: "#071426", accent: "#8ffbe6",
      name: { ru: "Оазис", en: "Oasis", uz: "Voha" },
      line: { ru: "Парящий остров: каждый проект растёт своим растением, скролл меняет время суток.", en: "A floating island: every project grows as its own plant, scrolling changes the time of day.", uz: "Uchib yurgan orol: har bir loyiha o'z o'simligi bo'lib o'sadi, aylantirish kun vaqtini o'zgartiradi." } },
    { id: "galaxy", path: "styles/galaxy/", ready: true, world: "space", bg: "#03040a", accent: "#e2c07c",
      name: { ru: "Галактика", en: "Galaxy", uz: "Galaktika" },
      line: { ru: "3D-путешествие сквозь масштабы: от звезды до созвездий и рукавов галактики.", en: "A 3D journey across scales: from a single star to constellations and spiral arms.", uz: "Masshtablar bo'ylab 3D sayohat: bitta yulduzdan yulduz turkumlari va galaktika yenglarigacha." } },
    { id: "glass", path: "styles/glass/", ready: true, world: "tech", bg: "#e9edf0", accent: "#ff8a12",
      name: { ru: "Насквозь", en: "Through glass", uz: "Shisha orqali" },
      line: { ru: "Живая капля янтаря: сквозь неё видно, как всё устроено, а внутрь можно нырнуть.", en: "A living drop of amber: look through it to see how everything works, then dive inside.", uz: "Jonli qahrabo tomchisi: u orqali hammasi qanday tuzilgani ko'rinadi, ichiga sho'ng'isa ham bo'ladi." } },
    { id: "opening", path: "styles/opening/", ready: true, world: "anime", bg: "#0b0712", accent: "#ff3148",
      name: { ru: "Опенинг", en: "Anime opening", uz: "Anime opening" },
      line: { ru: "Клип под свою музыку, а потом шесть серий: у каждого проекта свой жанр аниме.", en: "A clip to its own music, then six episodes: every project has its own anime genre.", uz: "O'z musiqasi ostida klip, keyin olti qism: har bir loyihaning o'z anime janri bor." } },
    { id: "core", path: "styles/core/", ready: true, world: "tech", bg: "#3d2a6e", accent: "#ffc400",
      name: { ru: "Киберядро SHA-19", en: "Cybercore SHA-19", uz: "Kiberyadro SHA-19" },
      line: { ru: "Робот собирается по скроллу: каждый проект даёт ему корпус, руку, голову или голос.", en: "A robot is assembled as you scroll: every project gives it a body, an arm, a head or a voice.", uz: "Robot aylantirganda yig'iladi: har bir loyiha unga tana, qo'l, bosh yoki ovoz beradi." } },
    { id: "neural", path: "styles/neural/", ready: true, world: "tech", bg: "#2bb061", accent: "#ff9ed2",
      name: { ru: "Нейросеть", en: "Neural net", uz: "Neyrotarmoq" },
      line: { ru: "Настоящая сеть учится рисовать мой портрет прямо в браузере, а скролл летит сквозь её слои.", en: "A real network learns to draw my portrait in your browser, and scrolling flies through its layers.", uz: "Haqiqiy tarmoq brauzerda portretimni chizishni o'rganadi, aylantirish esa uning qatlamlaridan olib o'tadi." } },
    { id: "tunnel", path: "styles/tunnel/", ready: true, world: "speed", bg: "#06030f", accent: "#ff2a6d",
      name: { ru: "Тоннель", en: "Tunnel", uz: "Tunnel" },
      line: { ru: "Скролл работает как газ: разгон и пролёт сквозь ворота проектов.", en: "Scrolling is the throttle: speed up and fly through project gates.", uz: "Aylantirish gaz pedali kabi: tezlashib, loyiha darvozalaridan o'tasan." } },
    { id: "openworld", path: "styles/openworld/", ready: true, world: "games", bg: "#120a24", accent: "#ff6a8a",
      name: { ru: "Открытый мир", en: "Open world", uz: "Ochiq dunyo" },
      line: { ru: "Ночной Ташкент, машина и шесть миссий: листай маршрут или садись за руль.", en: "Tashkent at night, a car and six missions: scroll the route or take the wheel.", uz: "Tungi Toshkent, mashina va oltita missiya: yo'lni varaqla yoki rulga o'tir." } },
    { id: "summon", path: "styles/summon/", ready: true, world: "anime", bg: "#071d66", accent: "#ffcb3c",
      name: { ru: "Призыв", en: "Summon", uz: "Chaqiruv" },
      line: { ru: "Проводишь линию по изразцам, она повторяется по кругу, и из круга выходит карта проекта.", en: "Draw a line on glazed tiles, it repeats around the circle, and a project card comes out.", uz: "Koshin ustiga chiziq tortasan, u doira bo'ylab takrorlanadi va doiradan loyiha kartasi chiqadi." } },
    { id: "arsenal", path: "styles/arsenal/", ready: true, world: "games", bg: "#1b0f0a", accent: "#ff6015",
      name: { ru: "Арсенал", en: "Arsenal", uz: "Arsenal" },
      line: { ru: "Шесть проектов лежат в кейсе как вещи: достань, покрути, перекрась.", en: "Six projects lie in a case as objects: take one out, turn it, repaint it.", uz: "Olti loyiha keysda buyum bo'lib yotibdi: ol, aylantir, qayta bo'ya." } },
    { id: "garage", path: "styles/garage/", ready: true, world: "speed", bg: "#6fd3b4", accent: "#ffd21f",
      name: { ru: "Гараж", en: "Garage", uz: "Garaj" },
      line: { ru: "Машина разбирается в воздухе и собирается заново под каждый проект.", en: "The car comes apart in mid-air and is rebuilt for every project.", uz: "Mashina havoda qismlarga ajraladi va har bir loyiha uchun qayta yig'iladi." } },
  ];

  var WORLDS = {
    main: { ru: "Основной стиль", en: "Main style", uz: "Asosiy uslub" },
    speed: { ru: "Скорость", en: "Speed", uz: "Tezlik" },
    anime: { ru: "Аниме", en: "Anime", uz: "Anime" },
    games: { ru: "Игры", en: "Games", uz: "O'yinlar" },
    tech: { ru: "3D и AI", en: "3D & AI", uz: "3D va AI" },
    space: { ru: "Космос", en: "Space", uz: "Koinot" },
    nature: { ru: "Природа", en: "Nature", uz: "Tabiat" },
    retro: { ru: "Ретро", en: "Retro", uz: "Retro" },
  };

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  var session = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del: function (k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  var byId = {};
  LIST.forEach(function (s) { byId[s.id] = s; });
  var html = document.documentElement;
  var current = html.getAttribute("data-style") || "f1";

  // the saved choice; the key was "style" while Racing was the home page, so everyone starts from Studio once
  var KEY = "style.v2", HOME = "studio";

  // file:// has no directory index, so local previews need the file name
  function href(s) {
    var p = root + s.path;
    return location.protocol === "file:" && !/\.html$/.test(p) ? p + "index.html" : p;
  }

  /* ---------- home page: jump to the saved style ---------- */
  if (html.hasAttribute("data-style-home")) {
    var q = /[?&]style=([a-z0-9]+)/.exec(location.search);
    if (q && byId[q[1]] && byId[q[1]].ready) store.set(KEY, q[1]);
    var want = store.get(KEY);
    if (want && want !== HOME && byId[want] && byId[want].ready) {
      html.style.background = byId[want].bg;
      html.style.visibility = "hidden";
      location.replace(href(byId[want]) + location.hash);
    }
  }

  /* ---------- arriving from the style menu: cover the page until the reveal ---------- */
  var arrive = null;
  try { arrive = JSON.parse(session.get("styleArrive") || "null"); } catch (e) { arrive = null; }
  if (arrive && arrive.id === current && Date.now() - arrive.at < 15000) {
    var cs = byId[current] || LIST[0];
    html.classList.add("sw-arrive");
    html.style.setProperty("--sw-c", cs.bg);
    html.style.setProperty("--sw-a", cs.accent);
    html.style.setProperty("--sw-x", (arrive.x == null ? 50 : arrive.x) + "%");
    html.style.setProperty("--sw-y", (arrive.y == null ? 50 : arrive.y) + "%");
  } else arrive = null;
  session.del("styleArrive");

  window.STYLES = {
    list: LIST,
    worlds: WORLDS,
    byId: byId,
    root: root,
    current: current,
    href: href,
    saved: function () { return store.get(KEY) || HOME; },
    /* where the visitor came from, if they arrived through the menu (a style may run its own intro with it) */
    arrival: function () { return arrive; },
    go: function (id, from) {
      var s = byId[id];
      if (!s || !s.ready) return false;
      store.set(KEY, id);
      session.set("styleArrive", JSON.stringify({ id: id, from: current, at: Date.now(), x: from && from.x, y: from && from.y }));
      location.href = href(s);
      return true;
    },
  };
})();
