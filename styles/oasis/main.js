/* ==========================================================
   OASIS: the page over the living island.
   Scroll is the time of day and the flight path: every section is a stop of the camera,
   every project is a plant that grows from a seed and opens its screenshot.
   engine.js draws, this file decides what is seen and when.
   ========================================================== */
const K = window.KIT, root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const FOV = 36, TAN = Math.tan(FOV * Math.PI / 360);

K.addStrings({
  ru: {
    "o.title": "Моя<br>экосистема", "o.role": "Full Stack разработчик из Ташкента.", "o.lead": "Каждый проект здесь живой. Чем больше коммитов, тем выше он растёт.", "o.enter": "Войти в оазис", "o.scroll": "Скролл = время суток", "o.day": "Время суток и разделы", "o.load": "Остров просыпается", "o.start": "Остров", "o.dawn": "Рассвет",
    "o.skills": "Навыки", "o.skillsHint": "На этом дереве зреют мои навыки.", "o.skillsPick": "Выбери плод, и засветятся проекты, где я его использую.", "o.learn": "изучаю", "o.s.vue": "На Vue сделаны {list}.", "o.s.js": "JavaScript работает в каждом проекте на острове.", "o.s.three": "На Three.js работают {list} и сам этот остров.", "o.s.py": "На Python написан мой Telegram-бот со статистикой. На остров он не помещается.", "o.s.ai": "Этот плод ещё зреет: сейчас изучаю AI и машинное обучение.",
    "o.kanaNext": "Следующий знак", "o.kana": "{k} читается «{r}». Нажми на духа: он покажет следующий знак.", "o.kanaAll": "かなとび читается «Канатоби». Название собрано!", "o.plant": "Напиши мне, и на поляне вырастет цветок с твоим именем.", "o.planted": "Твой цветок уже растёт.", "o.guest": "Гость", "o.end": "Светает. Заходи ещё.", "o.by": "и",
    "o.w.now": "Сейчас", "o.w.rain": "Дождь", "o.w.snow": "Снег", "o.w.fog": "Туман", "o.w.line": "В Ташкенте {t}, {w}. На острове так же.", "o.w.none": "Погода из Ташкента не пришла. Выбери сам.", "o.w.own": "Погоду выбираешь ты. В Ташкенте сейчас {t}, {w}.", "o.w.clear": "ясно", "o.w.cloud": "облачно", "o.w.rainy": "дождь", "o.w.snowy": "снег", "o.w.foggy": "туман", "o.w.storm": "гроза",
  },
  en: {
    "o.title": "My<br>ecosystem", "o.role": "Full Stack developer from Tashkent.", "o.lead": "Every project here is alive. The more commits it has, the taller it grows.", "o.enter": "Enter the oasis", "o.scroll": "Scroll = time of day", "o.day": "Time of day and sections", "o.load": "The island is waking up", "o.start": "Island", "o.dawn": "Dawn",
    "o.skills": "Skills", "o.skillsHint": "My skills ripen on this tree.", "o.skillsPick": "Pick a fruit to light up the projects that use it.", "o.learn": "learning", "o.s.vue": "{list} are built with Vue.", "o.s.js": "JavaScript runs in every project on the island.", "o.s.three": "{list} and this very island run on Three.js.", "o.s.py": "My Telegram stats bot is written in Python. It did not fit on the island.", "o.s.ai": "This fruit is still ripening: I'm learning AI and machine learning now.",
    "o.kanaNext": "Next sign", "o.kana": "{k} reads “{r}”. Tap the spirit and it shows the next sign.", "o.kanaAll": "かなとび reads “Kanatobi”. You spelled the name!", "o.plant": "Write to me and a flower with your name will grow in the meadow.", "o.planted": "Your flower is already growing.", "o.guest": "Guest", "o.end": "It's getting light. Come back soon.", "o.by": "and",
    "o.w.now": "Now", "o.w.rain": "Rain", "o.w.snow": "Snow", "o.w.fog": "Fog", "o.w.line": "Tashkent: {t}, {w}. The island has the same weather.", "o.w.none": "The weather from Tashkent did not arrive. Pick your own.", "o.w.own": "You control the weather. Tashkent right now: {t}, {w}.", "o.w.clear": "clear", "o.w.cloud": "cloudy", "o.w.rainy": "rain", "o.w.snowy": "snow", "o.w.foggy": "fog", "o.w.storm": "thunderstorm",
  },
  uz: {
    "o.title": "Mening<br>ekotizimim", "o.role": "Toshkentlik Full Stack dasturchi.", "o.lead": "Bu yerda har bir loyiha tirik. Kommitlar qancha ko'p bo'lsa, u shuncha baland o'sadi.", "o.enter": "Vohaga kirish", "o.scroll": "Skroll = kun vaqti", "o.day": "Kun vaqti va bo'limlar", "o.load": "Orol uyg'onmoqda", "o.start": "Orol", "o.dawn": "Tong",
    "o.skills": "Ko'nikmalar", "o.skillsHint": "Bu daraxtda ko'nikmalarim pishadi.", "o.skillsPick": "Mevani tanlang: u ishlatilgan loyihalar yonadi.", "o.learn": "o'rganyapman", "o.s.vue": "{list} Vue'da qilingan.", "o.s.js": "JavaScript oroldagi har bir loyihada ishlaydi.", "o.s.three": "{list} va shu orolning o'zi Three.js'da ishlaydi.", "o.s.py": "Statistika yuritadigan Telegram botim Python'da yozilgan. U orolga sig'madi.", "o.s.ai": "Bu meva hali pishmoqda: hozir AI va mashinali o'rganishni o'rganyapman.",
    "o.kanaNext": "Keyingi belgi", "o.kana": "{k} «{r}» deb o'qiladi. Ruhni bosing: u keyingi belgini ko'rsatadi.", "o.kanaAll": "かなとび «Kanatobi» deb o'qiladi. Nomi yig'ildi!", "o.plant": "Menga yozing, maysazorda ismingiz bilan gul o'sib chiqadi.", "o.planted": "Gulingiz allaqachon o'smoqda.", "o.guest": "Mehmon", "o.end": "Tong otmoqda. Yana keling.", "o.by": "va",
    "o.w.now": "Hozir", "o.w.rain": "Yomg'ir", "o.w.snow": "Qor", "o.w.fog": "Tuman", "o.w.line": "Toshkentda {t}, {w}. Orolda ham shunday.", "o.w.none": "Toshkent ob-havosi kelmadi. O'zingiz tanlang.", "o.w.own": "Ob-havoni siz tanlaysiz. Toshkentda hozir {t}, {w}.", "o.w.clear": "ochiq havo", "o.w.cloud": "bulutli", "o.w.rainy": "yomg'ir", "o.w.snowy": "qor", "o.w.foggy": "tuman", "o.w.storm": "momaqaldiroq",
  },
});

/* ---------- projects and their plants ----------
   at: the middle of the screenshot in the plant's own space, hw: half of its width there;
   leaf: the crown parts around it, otherwise the plant stands behind and looks over the edge */
const PLANTS = {
  ciniphille: { id: "film", at: [0, 3.7, 0.9], hw: 1.98, yaw: 0.2, pitch: 0.02, hour: 26.2, leaf: true },
  cyberpunk: { id: "shrooms", at: [0.05, 0.85, 1.5], hw: 2.2, yaw: -0.16, pitch: 0.1, hour: 28 },
  pingpong: { id: "duel", at: [0, 0.5, 0.7], hw: 2.2, yaw: 0.02, pitch: 0.08, hour: 30.4 },
  weather: { id: "crystal", at: [0, 0.2, 1.1], hw: 2.15, yaw: 0.1, pitch: 0.05, hour: 36 },
  "f1-maps": { id: "track", at: [-0.35, 2.3, 1.1], hw: 1.52, yaw: 0.05, pitch: 0.1, hour: 42.6, leaf: true },
};
const list = K.projects().map((p) => ({ p, plant: PLANTS[(String(p.preview).match(/([^/]+)\.\w+$/) || [])[1]] || PLANTS.ciniphille })), N = list.length;
const stage = $("#stage"), work = $("#projects"), canvas = $("#isle");
work.style.setProperty("--n", N);
stage.insertAdjacentHTML("beforeend", list.map(({ p, plant }, i) => `<article class="pj${i % 2 ? " pj--r" : ""}${plant.leaf ? "" : " pj--low"}">
  ${root.classList.contains("flat") ? `<img class="still" src="still/${plant.id}.webp" alt="" loading="lazy">` : ""}
  <div class="plate"><h3>${K.esc(p.title)}</h3><p class="pj__tech">${K.esc(p.lang)}</p><p data-desc></p><p class="pj__grow" data-grow></p>
    ${plant.id === "crystal" ? `<div class="sky" id="sky"><p id="skySay" aria-live="polite"></p><div role="group">${["now", "rain", "snow", "fog"].map((w) => `<button class="chip" type="button" data-w="${w}" data-i18n="o.w.${w}"></button>`).join("")}</div></div>` : ""}
    <div class="row">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener" data-i18n="projects.demo"></a>` : ""}<a class="btn btn--line" href="${K.esc(p.code)}" target="_blank" rel="noopener" data-i18n="projects.code"></a></div></div>
  <a class="shot" href="${K.esc(p.demo || p.code)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><span><img src="${K.esc(p.preview)}" alt="" decoding="async"></span></a>
</article>`).join(""));
const cards = $$(".pj", stage), shots = $$(".shot", stage), panes = shots.map((s) => s.firstElementChild);

function plural(n) {
  const l = K.lang(), a = n % 10, b = n % 100;
  if (l === "en") return n + (n === 1 ? " commit" : " commits");
  if (l === "uz") return n + " ta kommit";
  return n + " " + (a === 1 && b !== 11 ? "коммит" : a > 1 && a < 5 && (b < 12 || b > 14) ? "коммита" : "коммитов");
}

let E = null; // the engine, once the island is ready

/* ---------- skills are fruits of the tree; the last field: plants that use the skill ---------- */
const SKILLS = [["vue", "Vue", "#52ffae", ["film", "shrooms", "crystal"]], ["js", "JavaScript", "#ffe04a", ["film", "shrooms", "duel", "crystal", "track"]], ["three", "Three.js", "#9fd8ff", ["track"]], ["py", "Python", "#ff9a5c", []], ["ai", "AI/ML", "#d6a2ff", []]];
const fruits = $("#fruits"), fruitSay = $("#fruitSay"); let skill = -1;
fruits.innerHTML = SKILLS.map(([id, name, c]) => `<button class="chip" type="button" aria-pressed="false" style="--c:${c}"><span>${name}</span>${id === "ai" ? ' <small data-i18n="o.learn"></small>' : ""}</button>`).join("");
const names = (ids) => { const a = list.filter((x) => ids.includes(x.plant.id)).map((x) => x.p.title); return a.length > 1 ? a.slice(0, -1).join(", ") + " " + K.t("o.by") + " " + a[a.length - 1] : a[0] || ""; };
const saySkill = () => { fruitSay.textContent = skill < 0 ? K.t("o.skillsPick") : K.t("o.s." + SKILLS[skill][0], { list: names(SKILLS[skill][3]) }); };
function pickSkill(i) {
  skill = i === skill ? -1 : i; if (E) E.hotSkill = skill; saySkill(); K.sfx.play("o-note", i);
  $$("button", fruits).forEach((b, j) => { b.classList.toggle("is-on", j === skill); b.setAttribute("aria-pressed", String(j === skill)); });
}
$$("button", fruits).forEach((b, i) => b.addEventListener("click", () => pickSkill(i)));

/* ---------- the spirit spells the name of the app ---------- */
const KANA = [["か", "ка", "ka"], ["な", "на", "na"], ["と", "то", "to"], ["び", "би", "bi"]], kanaBtn = $("#kana"), kanaSay = $("#kanaSay"); let kana = 0;
const sayKana = () => { const [k, ru, la] = KANA[kana]; kanaSay.textContent = kana === 3 ? K.t("o.kanaAll") : K.t("o.kana", { k, r: K.lang() === "ru" ? ru : la }); };
function nextKana() {
  kana = (kana + 1) % 4; kanaBtn.textContent = KANA[kana][0]; sayKana(); K.sfx.play(kana === 3 ? "o-chord" : "o-hop", kana);
  if (E) { E.setKana(KANA[kana][0], kana === 3); if (kana === 3) E.spark("sprout"); }
}
kanaBtn.addEventListener("click", nextKana);

/* ---------- weather of Tashkent ---------- */
const skyOf = (c) => c >= 95 ? "storm" : c >= 85 || c >= 71 && c <= 77 ? "snow" : c >= 51 ? "rain" : c >= 45 ? "fog" : c >= 2 ? "cloud" : "clear", WORD = { storm: "storm", snow: "snowy", rain: "rainy", fog: "foggy", cloud: "cloud", clear: "clear" };
let live = null, chosen = "now";
function applyWeather() {
  const kind = chosen === "now" ? (live ? live.kind : "clear") : chosen, say = $("#skySay"); if (E) E.weather(kind, live ? clamp(live.wind / 22, 0.3, 1.5) : 0.6);
  $$("[data-w]").forEach((b) => { const on = b.dataset.w === chosen; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
  if (say) say.textContent = live ? K.t(chosen === "now" ? "o.w.line" : "o.w.own", { t: (live.t > 0 ? "+" : live.t < 0 ? "−" : "") + Math.abs(live.t) + "°", w: K.t("o.w." + WORD[live.kind]) }) : K.t("o.w.none");
}
$$("[data-w]").forEach((b) => b.addEventListener("click", () => { chosen = b.dataset.w; applyWeather(); K.sfx.play("o-hop", 2); }));
async function askWeather() {
  try { const c = JSON.parse(sessionStorage.getItem("oasisWeather")); if (c && Date.now() - c.at < 18e5) { live = c; applyWeather(); return; } } catch (e) { /* nothing saved */ }
  try {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=41.31&longitude=69.24&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FTashkent", { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined }); if (!r.ok) return;
    const c = (await r.json()).current; live = { at: Date.now(), t: Math.round(c.temperature_2m), kind: skyOf(c.weather_code), wind: c.wind_speed_10m }; applyWeather();
    sessionStorage.setItem("oasisWeather", JSON.stringify(live));
  } catch (e) { /* offline or private mode: clear sky */ }
}

/* ---------- message form: a sent letter becomes a flower ---------- */
const form = $("#msgForm"), status = $("#msgStatus"), GUESTS = 12; let guests = [], sender = "", planted = false;
try { guests = (JSON.parse(localStorage.getItem("oasisGuests")) || []).filter((g) => g && typeof g.n === "string").slice(-GUESTS); } catch (e) { /* private mode */ }
form.addEventListener("submit", () => { sender = form.elements.name.value.trim().slice(0, 24); planted = false; }, true);
K.bindForm(form, (key, kind, mail) => {
  status.textContent = key ? K.t(key) : ""; if (mail) { const a = document.createElement("a"); a.href = "mailto:" + K.links.email; a.textContent = K.links.email; status.append(" ", a); }
  if (key === "msg.sent" && E) { status.append(" " + K.t("o.planted")); if (!planted) { planted = true; plantGuest({ n: sender, h: Math.random() }); } }
});
function plantGuest(g) {
  guests.push(g); guests = guests.slice(-GUESTS); try { localStorage.setItem("oasisGuests", JSON.stringify(guests)); } catch (e) { /* private mode */ }
  guestTag(E.plantGuest(g.h, false), g.n); K.sfx.play("o-grow"); setTimeout(() => K.sfx.play("o-chord"), 2600);
}

/* ---------- stops of the flight ---------- */
let W = 1, H = 1, CH = 1, stops = [];
const tags = $("#tags"), pins = [], sections = [["app", 44.6], ["skills", 46], ["about", 47], ["contact", 48.5], ["end", 54.1]];
// a view that fits rx × ry units of the island into a rectangle of the screen
const area = (p, yaw, pitch, rx, ry, [x0, x1, y0, y1], tilt = 0) => ({ x: p[0], y: p[1], z: p[2], yaw, pitch, dist: Math.max(rx * CH / ((x1 - x0) * TAN), ry * CH / ((y1 - y0) * TAN)), u: (x0 + x1) / W - 1, w: 1 - (y0 + y1) / CH, fov: FOV, tilt });
const VIEWS = {
  app: (A) => area([3.35, 0.98, 6.9], 0.08, 0.14, 1.7, 1.25, A),
  skills: (A) => area([-0.25, 7.2, -5.2], -0.3, 0.02, 3.1, 3.1, A),
  about: (A) => area([-0.3, 0, 2.9], -0.16, 0.46, 4.7, 2.8, A),
  contact: (A) => area([2.5, 0.75, 8], 0, 0.22, 3.9, 1.7, A),
  end: (A) => area([0, 1.6, 0], 0.5, 0.16, W / CH < 0.85 ? 10.5 : 13.5, 8.2, A, 0.1),
};
function measure() {
  W = document.documentElement.clientWidth; H = innerHeight; CH = canvas.clientHeight || H; if (E) E.resize(W, CH);
  const phone = W <= 820, asp = W / CH, pad = 24, text = $(".hero__who").getBoundingClientRect().right - 60, u = clamp(text / W, 0.2, 0.42);
  stops = [{ id: "top", hour: 23.65, a: 0, b: H * 0.08, view: asp < 0.85 ? area([0.2, 2.1, 0], 0.04, 0.27, 10.2, 1, [0, W, $(".hero .row").getBoundingClientRect().bottom + scrollY + 30, CH * 0.98], 0.1) : { x: 0, y: 2, z: 0, yaw: -0.043, pitch: 0.14, dist: Math.max(30, 12.6 / ((1 - u) * TAN * asp)), u, w: 0, fov: FOV, tilt: 0.115 } }];
  const top = work.offsetTop, step = (work.offsetHeight - stage.offsetHeight) / N, sr = stage.getBoundingClientRect();
  list.forEach(({ plant }, i) => {
    const s = shots[i].getBoundingClientRect(), at = E ? E.toWorld(plant.id, plant.at) : { x: 0, y: 0, z: 0 }, hw = plant.hw * (E ? E.plants[plant.id].k : 1), from = top + i * step;
    stops.push({ id: "projects", i, plant, hour: plant.hour, at, hw, hh: hw * s.height / s.width, from, step, a: from + step * 0.42, b: from + step * (i === N - 1 ? 1 : 1.02), view: { x: at.x, y: at.y, z: at.z, yaw: plant.yaw, pitch: plant.pitch, dist: hw * CH / (s.width * TAN), u: (s.left + s.width / 2) / W * 2 - 1, w: 1 - (s.top - sr.top + s.height / 2) / CH * 2, fov: FOV, tilt: 0 } });
  });
  for (const [id, hour] of sections) {
    const el = document.getElementById(id), r = el.getBoundingClientRect(), t = r.top + scrollY, h = r.height, p = $(".plate", el), q = p && p.getBoundingClientRect();
    const A = !p ? [0, W, phone ? 150 : 190, CH - (phone ? 190 : 170)] : phone ? [0, W, 62, clamp(q.top - r.top - 10, 200, H * 0.6)] : el.classList.contains("sec--r") ? [pad, q.left - 10, 80, CH - 90] : [q.right + 10, W - pad, 80, CH - 90], c = t + (h - H) / 2;
    const s = { id, hour, view: VIEWS[id](A), a: h > H ? t - H * 0.12 : c - H * 0.14, b: h > H ? t + h - H * 0.88 : c + H * 0.14 }; if (id === "end") { s.a = t + h - H * 1.05; s.b = t + h * 4; } if (id === "skills") s.wide = area([-0.4, 3.4, -1.5], 0.03, 0.2, 10, 5.4, A); stops.push(s);
  }
  pins.forEach((p) => { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; });
}
const stopOf = (id) => stops.findIndex((s) => s.id === id);
const yOf = (i) => { const s = stops[i]; return !i ? 0 : s.plant ? s.from + s.step * 0.72 : s.id === "end" ? document.documentElement.scrollHeight : s.b - s.a > H * 0.5 ? s.a + H * 0.12 : (s.a + s.b) / 2; };
const go = (i) => { if (i >= 0) scrollTo({ top: yOf(i), behavior: "instant" }); }; // the camera itself flies smoothly

/* ---------- navigation ---------- */
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute("href") === "#" || !E) return;
  e.preventDefault(); const id = a.getAttribute("href").slice(1); go(a.dataset.stop ? +a.dataset.stop : stopOf(id)); history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id); K.sfx.play("o-fly");
});
stage.addEventListener("focusin", (e) => { const i = cards.indexOf(e.target.closest(".pj")); if (E && i >= 0 && !cards[i].classList.contains("is-on")) requestAnimationFrame(() => go(i + 1)); }); // after the browser's own scrolling
const dayLine = $("#dayLine"), dot = $("i", dayLine), dayTime = $("#dayTime"), dayNames = [() => K.t("o.start"), ...list.map((x) => () => x.p.title), () => "Kanatobi", () => K.t("o.skills"), () => K.t("nav.about"), () => K.t("nav.contact"), () => K.t("o.dawn")];
dayLine.insertAdjacentHTML("beforeend", dayNames.map((_, i, a) => `<a href="#${i === 0 ? "top" : i <= N ? "projects" : sections[i - N - 1][0]}" data-stop="${i}" style="left:${i / (a.length - 1) * 100}%"><b></b></a>`).join(""));
const dayLinks = $$("a", dayLine);

/* ---------- names over the plants and over the flowers of guests ---------- */
const HEIGHT = { film: 5.35, shrooms: 3.9, duel: 3.45, crystal: 4.35, track: 3.05, sprout: 1.15, skills: 7.3 };
function pin(id, label, stop) {
  const el = document.createElement("button"); el.type = "button"; el.className = "tag"; tags.append(el); pins.push({ id, el, label, stop });
  el.addEventListener("click", () => { go(stop); K.sfx.play("o-fly"); }); el.addEventListener("pointerenter", () => { if (E) E.hot = id; }); el.addEventListener("pointerleave", () => { if (E) E.hot = null; });
}
list.forEach(({ p, plant }, i) => pin(plant.id, () => p.title, i + 1)); pin("sprout", () => "Kanatobi", N + 1); pin("skills", () => K.t("o.skills"), N + 2);
function guestTag(flower, name) {
  const el = document.createElement("span"), p = { guest: flower, el, label: () => name || K.t("o.guest") }; el.className = "tag tag--guest"; el.style.setProperty("--c", "#" + flower.color.getHexString()); el.textContent = p.label(); tags.append(el); p.w = el.offsetWidth; p.h = el.offsetHeight; pins.push(p);
}

K.onLang(() => {
  const ps = K.projects(); $$("[data-desc]", stage).forEach((el, i) => { el.textContent = ps[i].desc; });
  $$("[data-grow]", stage).forEach((el, i) => { const p = ps[i]; el.textContent = [p.commits && plural(p.commits), p.updated && K.t("projects.updated").toLowerCase() + " " + p.updated].filter(Boolean).join(", "); el.hidden = !el.textContent; });
  dayLinks.forEach((a, i) => { $("b", a).textContent = dayNames[i](); }); pins.forEach((p) => { p.el.textContent = p.label(); }); saySkill(); sayKana(); applyWeather(); requestAnimationFrame(measure);
});

/* ---------- sounds ---------- */
const S = K.sfx, L = S.lib, NOTE = [392, 440, 523, 587, 659, 784, 880, 1047], air = {};
if (L) {
  S.register("o-note", (i) => [0, 2, 4].forEach((d, k) => L.tone({ f: NOTE[(i + d) % 8], t: k * 0.07, dur: 0.5, vol: 0.06, a: 0.01, rel: 0.4 })));
  S.register("o-grow", () => { for (let i = 0; i < 7; i++) L.tone({ f: NOTE[i] / 2 * (i % 2 ? 1.5 : 1), t: i * 0.11, dur: 0.42, vol: 0.035 + i * 0.004, a: 0.02, rel: 0.3, pan: (i % 3 - 1) * 0.3 }); L.noise({ dur: 1.1, vol: 0.035, type: "bandpass", f: 900, f2: 3600, q: 0.9, a: 0.3, rel: 0.6 }); });
  S.register("o-open", () => { L.noise({ dur: 0.7, vol: 0.06, type: "bandpass", f: 2600, f2: 900, q: 0.7, a: 0.1, rel: 0.45 }); L.tone({ f: 1047, t: 0.12, dur: 0.9, vol: 0.04, rel: 0.8 }); });
  S.register("o-splash", () => { L.noise({ dur: 0.35, vol: 0.12, type: "lowpass", f: 1800, f2: 400, q: 0.8, a: 0.005, rel: 0.28 }); [0, 1, 2].forEach((i) => L.tone({ f: 500 + Math.random() * 500, f2: 1100 + Math.random() * 500, t: 0.08 + i * 0.07, dur: 0.09, vol: 0.05, rel: 0.06 })); });
  S.register("o-grass", () => L.noise({ dur: 0.28, vol: 0.05, type: "bandpass", f: 3200, f2: 1800, q: 0.8, a: 0.02, rel: 0.2 }));
  S.register("o-hop", (i) => L.tone({ f: NOTE[i % 8], f2: NOTE[i % 8] * 1.5, type: "triangle", dur: 0.16, vol: 0.09, rel: 0.1 }));
  S.register("o-tock", (s) => L.tone({ f: s ? 620 : 520, f2: 330, type: "triangle", dur: 0.07, vol: 0.06, rel: 0.05, pan: s ? 0.35 : -0.35 }));
  S.register("o-fly", () => L.noise({ dur: 1.2, vol: 0.05, type: "bandpass", f: 500, f2: 1600, q: 0.6, a: 0.4, rel: 0.7 }));
  S.register("o-chord", () => [523, 659, 784, 1047].forEach((f, i) => L.tone({ f, t: i * 0.08, dur: 1, vol: 0.06, a: 0.01, rel: 0.8 })));
  S.register("o-thunder", () => L.noise({ dur: 2.6, vol: 0.3, type: "lowpass", f: 220, f2: 60, q: 0.7, a: 0.05, rel: 2.2 }));
  // the steady bed: waterfall, wind, rain; crickets and birds come by the hour
  S.ambient((ctx, out) => {
    const src = ctx.createBufferSource(); src.buffer = L.noiseBuffer(); src.loop = true;
    const lane = (type, f, q) => { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; src.connect(b).connect(g).connect(out); return { b, g }; };
    air.ctx = ctx; air.fall = lane("lowpass", 900, 0.4); air.wind = lane("bandpass", 420, 0.9); air.rain = lane("highpass", 2600, 0.3); src.start(); return { stop() { src.stop(); air.ctx = null; } };
  });
}
let airAt = 0;
function breathe(t, P, day) {
  if (!air.ctx || t < airAt) return; airAt = t + 0.25; const c = air.ctx.currentTime, near = 1 - clamp(Math.abs(P - stopOf("about"))), wx = E.wx, pan = Math.random() * 1.4 - 0.7;
  air.fall.g.gain.setTargetAtTime(0.03 + near * 0.06, c, 0.5); air.wind.g.gain.setTargetAtTime(0.035 + 0.03 * Math.sin(t * 0.4) + wx.wind * 0.02, c, 0.6); air.wind.b.frequency.setTargetAtTime(380 + 160 * Math.sin(t * 0.23), c, 0.8); air.rain.g.gain.setTargetAtTime(wx.rain * 0.07, c, 0.5);
  if (!S.isOn() || air.ctx.state !== "running" || wx.rain > 0.4) return;
  if (day < 0.3 && Math.random() < 0.16) { const f = 3900 + Math.random() * 500; for (let i = 0; i < 4; i++) L.tone({ f, t: i * 0.055, dur: 0.04, vol: 0.012, rel: 0.02, pan }); }
  if (day > 0.4 && Math.random() < 0.11) { const f = 2100 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) L.tone({ f: f * (1 + Math.random() * 0.2), f2: f * (1.1 + Math.random() * 0.4), t: i * 0.11, dur: 0.08, vol: 0.02, rel: 0.05, pan }); }
}

/* ---------- one frame ---------- */
const KEYS = ["x", "y", "z", "yaw", "pitch", "u", "w", "fov", "tilt"], ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const blend = (a, b, k) => { const o = { dist: Math.exp(mix(Math.log(a.dist), Math.log(b.dist), k)) }; for (const n of KEYS) o[n] = mix(a[n], b[n], k); return o; };
const grow = {}, open = {}, wait = {}; let sy = 0, jump = null, focus = 0, last = 0, clock = 0, view = null, hour = 23.65, px = 0, py = 0, moved = false, mx = 0, my = 0, hover = null, current = -1, stopped = false, modal = false;
document.addEventListener("sha:modal", (e) => { modal = e.detail; }); // the island rests under the style menu
function where(y) { let i = 0; while (i < stops.length - 1 && y >= stops[i + 1].a) i++; const s = stops[i], n = stops[i + 1]; return !n || y <= s.b ? [i, 0] : [i, clamp((y - s.b) / Math.max(1, n.a - s.b))]; }

function fly(dt) { // where the camera is and what time it is there
  const to = scrollY; if (Math.abs(to - sy) > H * 2.3) { jump = { from: view, hour, t: 0, dur: 1.9 }; sy = to; } else { sy += (to - sy) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(to - sy) < 0.3) sy = to; }
  const [i, k0] = where(sy), k = ease(k0), s = stops[i], n = stops[Math.min(i + 1, stops.length - 1)], P = i + k, near = clamp(1 - Math.abs(P - stopOf("skills")) * 1.6);
  focus += ((skill >= 0 && SKILLS[skill][3].length ? 1 : 0) - focus) * (1 - Math.exp(-dt * 2.6)); const seen = (q) => q.wide && focus > 0.001 ? blend(q.view, q.wide, ease(clamp(focus)) * near) : q.view;
  let v = k ? blend(seen(s), seen(n), k) : { ...seen(s) }, h = mix(s.hour, n.hour, k);
  if (k) { const far = Math.hypot(s.view.x - n.view.x, s.view.y - n.view.y, s.view.z - n.view.z), a = Math.sin(Math.PI * k); v.dist += a * Math.min(9, far * 0.7); v.pitch += a * Math.min(0.16, far * 0.02); }
  if (jump) { jump.t += dt / jump.dur; if (jump.t >= 1) jump = null; else { const e = ease(jump.t); if (jump.from) { v = blend(jump.from, v, e); if (!jump.intro) v.dist += Math.sin(Math.PI * e) * 5; } h = mix(jump.hour, h, e); } }
  view = { ...v }; hour = h; const f = 1 - Math.exp(-dt * 2.5); mx += (px / W * 2 - 1 - mx) * f; my += (py / H * 2 - 1 - my) * f; v.yaw += mx * 0.035 + Math.sin(clock * 0.21) * 0.012; v.pitch += my * 0.018 + Math.sin(clock * 0.27) * 0.006;
  return { v, h, P, near };
}

function live1(q, dt, back) { // one plant: seed → plant → screenshot, and back
  const id = q.plant ? q.plant.id : q.id === "app" ? "sprout" : q.id === "skills" ? "skills" : null; if (!id) return; let g, o = false;
  if (q.plant) { const t = (sy - q.from) / q.step; g = ss(0.04, 0.4, t); o = t > 0.36 && t < 0.985 && !(jump && jump.t < 0.45); cards[q.i].classList.toggle("is-on", o); } else g = ss(q.a - H * 0.62, q.a - H * 0.05, sy);
  g = Math.max(g, back); if (wait[id] > 0) { wait[id] -= dt; g = 0; }
  const was = grow[id] || 0; if (was < 0.05 && g > 0.3 && !(wait.intro > 0)) { E.spark(id); S.play("o-grow"); } grow[id] = E.grow[id] = was + clamp(g - was, -dt * 1.7, dt * 0.85); if (!q.plant) return;
  const on = o && grow[id] > 0.82 ? 1 : 0, w = open[id] || 0; if (on && w === 0) { S.play("o-open"); E.spark(id); }
  const z = open[id] = w + clamp(on - w, -dt * 3.4, dt * 1.7), e = z * z * (3 - 2 * z), el = panes[q.i].style; E.open[id] = q.plant.leaf ? e : 0; E.shown[id] = e; if (z > 0 && q.plant.leaf) E.parting(id, [q.at.x, q.at.y, q.at.z], q.hw * 1.03, q.hh * 1.05);
  if (z !== q.shown) { q.shown = z; el.opacity = ss(0, 0.2, z); el.willChange = z > 0 && z < 1 ? "transform,opacity" : ""; el.transform = z >= 1 || z <= 0 ? "" : q.plant.leaf ? `scale(${mix(0.35, 1, e).toFixed(3)})` : `perspective(1100px) rotateX(${((e - 1) * 86).toFixed(1)}deg)`; /* only transforms: the rest is repainted every frame */ cards[q.i].classList.toggle("is-open", z > 0.6); }
}

const out = {};
function labels(dt, P, near) {
  const first = wait.intro > 0 || jump ? 0 : 1 - ss(H * 0.02, H * 0.3, sy), used = near > 0.5 && focus > 0.6 && skill >= 0 ? SKILLS[skill][3] : [], meadow = clamp(1 - Math.abs(P - stopOf("contact")) * 2.2); E.hotSet = used;
  for (const p of pins) {
    let a = p.guest ? meadow * ss(2.4, 3.4, p.guest.t) : used.includes(p.id) ? 1 : first;
    if (a > 0.01 || p.a > 0.02) { E.project(p.guest ? p.guest.top.clone().setY(p.guest.top.y + 0.28) : E.top(p.id, HEIGHT[p.id] + 0.1), out); if (!out.ok) a = 0; }
    p.a = (p.a || 0) + (a - (p.a || 0)) * Math.min(1, dt * 8); const on = p.a > 0.02; if (on !== p.on) { p.on = on; p.el.classList.toggle("is-live", on); if (!on) p.el.style.opacity = 0; }
    if (on) { p.el.style.opacity = p.a.toFixed(2); p.el.style.transform = `translate(${clamp(out.x - p.w / 2, 6, W - p.w - 6).toFixed(1)}px,${Math.max(76, out.y - p.h - 14).toFixed(1)}px)`; }
  }
}

function frame(now) {
  if (stopped) return; requestAnimationFrame(frame); if (modal) { last = now; return; } const ms = now - last, dt = clamp(ms / 1000, 0, 0.05); last = now; clock += dt;
  const { v, h, P, near } = fly(dt), back = 1 - ss(H * 0.12, H * 0.75, sy); E.hour = h; stops.forEach((q) => live1(q, dt, back)); if (wait.intro > 0) wait.intro -= dt;
  E.meadow += (16 - E.meadow) * Math.min(1, dt * (E.meadow < 13 ? 0.9 : 3)); E.seeds += ((sy > H * 0.2 || wait.intro > 0 ? 1 : 0.4) - E.seeds) * Math.min(1, dt * 3);
  if (moved) { E.point(px, py, Math.abs(scrollY - sy) < 4 && !jump); moved = false; }
  E.frame(dt, v, ms); breathe(clock, P, E.day()); labels(dt, P, near);
  const hh = ((h % 24) + 24) % 24, tx = String(Math.floor(hh)).padStart(2, "0") + ":" + String(Math.floor(hh % 1 * 60)).padStart(2, "0"); if (tx !== dayTime.textContent) dayTime.textContent = tx; dot.style.left = P / (stops.length - 1) * 100 + "%";
  const c = Math.round(P); if (c !== current) { if (dayLinks[current]) dayLinks[current].removeAttribute("aria-current"); dayLinks[c].setAttribute("aria-current", "true"); current = c; }
  if (E.pace.lost) giveUp();
}

/* ---------- pointer: wind over the grass, splashes in the pond, plants that can be opened ---------- */
const busy = (t) => t.closest && t.closest("a,button,input,textarea,.plate,.bar,.day,.footer,.sw,[role=dialog]");
function nearest(x, y) { let best = null, bd = Math.max(30, Math.min(W, H) * 0.075); for (const p of pins) { if (p.guest) continue; const q = E.project(E.top(p.id, HEIGHT[p.id] * (p.id === "skills" ? 0.75 : 0.6))), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = p; } } return best; }
const hint = (id) => { if (id === hover) return; hover = id; E.hot = id; document.body.style.cursor = id ? "pointer" : ""; };
addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; moved = true; if (!E || e.pointerType !== "mouse" || busy(e.target)) return; const q = sy < H * 0.25 ? nearest(px, py) : null; hint(q ? q.id : null); }, { passive: true });
document.addEventListener("pointerleave", () => E && E.leave());
document.addEventListener("click", (e) => {
  if (!E || busy(e.target)) return; if (sy < H * 0.25) { const p = nearest(e.clientX, e.clientY); if (p) { hint(null); go(p.stop); S.play("o-fly"); return; } }
  const r = E.tap(e.clientX, e.clientY); if (!r) return; if (r.what === "spirit") nextKana(); else S.play(r.what === "pond" ? "o-splash" : "o-grass");
});

/* ---------- start ---------- */
function giveUp() { // too slow or no 3D: the same page over still pictures
  stopped = true; E = null; root.classList.remove("live", "loading"); root.classList.add("flat"); panes.forEach((s) => s.removeAttribute("style"));
  cards.forEach((c, i) => { if (!$(".still", c)) c.insertAdjacentHTML("afterbegin", `<img class="still" src="still/${list[i].plant.id}.webp" alt="" loading="lazy">`); });
}
K.start(); measure(); askWeather();
if (root.classList.contains("live")) {
  const seed = $("#seed"), commits = {}, low = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 700; list.forEach((x) => { if (x.p.commits) commits[x.plant.id] = x.p.commits; });
  try {
    const { createOasis } = await import($("[data-engine]").href), isle = await createOasis({ canvas, low, commits, data: window.OASIS_DATA, onProgress: (p) => seed.style.setProperty("--p", p.toFixed(2)) });
    E = isle; measure(); applyWeather(); await document.fonts.load('700 190px "Kana"', "かなとび").catch(() => {}); E.setKana("か"); guests.forEach((g) => guestTag(E.plantGuest(g.h, true), g.n)); await E.ready(stops[0].view);
    E.onHit = (s) => { if (current === 3) S.play("o-tock", s); }; E.onFlash = () => setTimeout(() => S.play("o-thunder"), 350);
    const i = location.hash ? stopOf(location.hash.slice(1)) : -1; if (i > 0) go(i); sy = scrollY; E.meadow = 0;
    if (sy < H * 0.2) { // the island grows while the camera rises over it
      const q = stops[0].view; jump = { intro: true, t: 0, dur: 4.4, hour: 22.4, from: { ...q, dist: q.dist * 0.62, pitch: q.pitch + 0.3, yaw: q.yaw - 0.75, u: 0, w: 0 } }; wait.intro = 3.6; ["sprout", "shrooms", "film", "duel", "track", "crystal", "skills"].forEach((p, j) => { wait[p] = 0.9 + j * 0.26; });
    }
    last = performance.now(); requestAnimationFrame(frame); seed.classList.add("is-gone"); root.classList.remove("loading"); setTimeout(() => seed.remove(), 1200);
    let rw = W, rh = H, tall = document.body.scrollHeight; addEventListener("resize", () => { if (low && innerWidth === rw && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; measure(); }); // the address bar of a phone does not count
    new ResizeObserver(() => { if (Math.abs(document.body.scrollHeight - tall) > 2) { tall = document.body.scrollHeight; if (E) measure(); } }).observe(document.body);
    if (window.OASIS_DEBUG) window.OASIS = { E, stops: () => stops, go, stopOf, state: () => ({ sy, current, hour, view, grow, open }), pickSkill, plantGuest, measure };
  } catch (e) { console.warn("Oasis: still pictures instead of the island.", e); giveUp(); }
}
