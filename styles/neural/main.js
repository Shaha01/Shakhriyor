/* ==========================================================
   NEURAL · page logic
   One small network lives in brain.js (Worker) and learns whatever hangs at the current stop: first the portrait,
   then the screen of every project, then the portrait again. Scrolling flies the camera through its layers, from the
   answer back to the input; after the language layer the camera pulls out through the whole network again.
     html.gl    WebGL 2: scene.js draws the neurons, the weights and the pictures
     html.flat  no WebGL 2 or "reduce motion": a plain page, the portrait is still learned for real
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, SC = window.SCENE, KA = window.KANA, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  let gl = root.classList.contains("gl");
  const stacked = matchMedia("(max-width: 820px), (max-width: 1100px) and (orientation: portrait)");   // picture above, text below: the same query as in style.css

  K.addStrings({
    ru: {
      "n.title": "Я обучаюсь", "n.name": "Шахриёр Аброров", "n.me": "Меня зовут Шахриёр", "n.nav": "Разделы", "n.lang": "Язык",
      "n.lead": "Прямо сейчас сеть из 256 нейронов учится рисовать мой портрет у тебя в браузере. Это не запись: обнови страницу, и она начнёт с нуля.",
      "n.again": "Забыть всё и начать заново", "n.hint": "Каждая карточка — нейрон. Нажми, и он выключится.",
      "n.layer": "Слой {n} из 5.",
      "n.l4": "Карточки вокруг показывают, что рисует каждый нейрон. Здесь, у самого выхода, экран проекта уже узнаётся.",
      "n.l3": "Куски экрана ещё смешаны: один нейрон держит край, другой угол или пятно.",
      "n.l2": "Середина сети. Остались только пятна света и тени.",
      "n.l1": "Первый слой, который учится. Он складывает волны в простые складки.",
      "n.l0": "Вход. Здесь только 64 волны, из них сеть собирает всё, что ты видел.",
      "n.count": "эпоха <b>{e}</b>, ошибка <b>{l}</b><br>{s}", "n.busy": "учится: {n} шагов в секунду", "n.idle": "выучила и ждёт", "n.point": "точка {x}; {y} → цвет",
      "n.neuron": "нейрон <b>{n}</b> слоя {l}<br>отвечает {a}, клик выключит", "n.wave": "волна <b>{n}</b><br>отвечает {a}, клик выключит", "n.off": "выключен, клик вернёт",
      "n.k.kick": "Слой языка", "n.k.ask": "Нарисуй здесь знак хираганы", "n.k.try": "Обведи:", "n.k.clear": "Стереть", "n.k.weight": "Толщина знака — уверенность сети.",
      "n.k.how": "Это вторая сеть, она обучена заранее. На шрифтах, которых она не видела, верно {a} % знаков. Почерк даётся ей труднее, иногда она ошибается.",
      "n.k.wait": "Здесь появится ответ сети.", "n.k.sure": "Это <b>{k}</b>, «{r}». Уверенность {p} %.", "n.k.maybe": "Похоже на <b>{k}</b>, «{r}», но уверенность всего {p} %. Второй вариант: <b>{q}</b>.",
      "n.k.no": "Не узнаю. Ближе всего <b>{k}</b>, {p} %. Попробуй крупнее или обведи образец.", "n.k.fail": "Сеть для каны не загрузилась. Остальное работает.",
      "n.fly": "А теперь всё сразу: от входа к ответу", "n.skills": "Жирное уже в работе, тонкое учу сейчас.", "n.ml": "машинное обучение",
      "n.trace": "Твой визит глазами сети: {s} шагов обучения. Каждый пик значит, что ей показали новую картину и всё пришлось учить заново.", "n.portrait": "портрет", "n.smile": "улыбка", "n.reset": "с нуля",
    },
    en: {
      "n.title": "I'm learning", "n.name": "Shahriyor Abrorov", "n.me": "My name is Shahriyor", "n.nav": "Sections", "n.lang": "Language",
      "n.lead": "Right now a network of 256 neurons is learning to draw my portrait in your browser. It is not a recording: reload the page and it starts from zero.",
      "n.again": "Forget everything, start over", "n.hint": "Every card is a neuron. Click one to switch it off.",
      "n.layer": "Layer {n} of 5.",
      "n.l4": "The cards around show what every neuron draws. Here, next to the output, you can already recognise the project.",
      "n.l3": "The screen is still in pieces: one neuron holds an edge, another a corner or a patch.",
      "n.l2": "The middle of the network. Only patches of light and shade are left.",
      "n.l1": "The first layer that learns. It folds the waves into simple creases.",
      "n.l0": "The input. Just 64 waves, and the network builds everything you saw from them.",
      "n.count": "epoch <b>{e}</b>, error <b>{l}</b><br>{s}", "n.busy": "learning: {n} steps a second", "n.idle": "learned, waiting", "n.point": "point {x}, {y} → colour",
      "n.neuron": "neuron <b>{n}</b> of layer {l}<br>answers {a}, click to switch off", "n.wave": "wave <b>{n}</b><br>answers {a}, click to switch off", "n.off": "off, click to bring it back",
      "n.k.kick": "The language layer", "n.k.ask": "Draw a hiragana letter here", "n.k.try": "Trace:", "n.k.clear": "Clear", "n.k.weight": "The weight of a letter is how sure the network is.",
      "n.k.how": "This is a second network, trained beforehand. On fonts it has never seen it reads {a}% of letters correctly. Handwriting is harder, so sometimes it is wrong.",
      "n.k.wait": "The network's answer will appear here.", "n.k.sure": "This is <b>{k}</b>, “{r}”. {p}% sure.", "n.k.maybe": "Looks like <b>{k}</b>, “{r}”, but only {p}% sure. Second guess: <b>{q}</b>.",
      "n.k.no": "I can't read it. The closest is <b>{k}</b>, {p}%. Try it bigger or trace a sample.", "n.k.fail": "The kana network did not load. Everything else works.",
      "n.fly": "And now all at once: from the input to the answer", "n.skills": "Bold is already in use, thin is what I'm learning now.", "n.ml": "machine learning",
      "n.trace": "Your visit as the network saw it: {s} learning steps. Every peak means it was shown a new picture and had to learn again.", "n.portrait": "portrait", "n.smile": "smile", "n.reset": "from zero",
    },
    uz: {
      "n.title": "Men o'rganyapman", "n.name": "Shahriyor Abrorov", "n.me": "Mening ismim Shahriyor", "n.nav": "Bo'limlar", "n.lang": "Til",
      "n.lead": "Ayni damda 256 neyronli tarmoq brauzeringizda portretimni chizishni o'rganyapti. Bu yozuv emas: sahifani yangilang, u noldan boshlaydi.",
      "n.again": "Hammasini unutib, qayta boshlash", "n.hint": "Har bir karta bitta neyron. Bosing, u o'chadi.",
      "n.layer": "{n}-qatlam, jami 5 ta.",
      "n.l4": "Atrofdagi kartalar har bir neyron nima chizayotganini ko'rsatadi. Chiqish yonida loyiha ekrani allaqachon taniladi.",
      "n.l3": "Ekran hali bo'laklarda: bir neyron chetini, boshqasi burchak yoki dog'ni ushlab turadi.",
      "n.l2": "Tarmoqning o'rtasi. Faqat yorug'lik va soya dog'lari qoldi.",
      "n.l1": "O'rganadigan birinchi qatlam. U to'lqinlarni oddiy burmalarga yig'adi.",
      "n.l0": "Kirish. Bu yerda faqat 64 ta to'lqin bor, tarmoq hammasini shulardan yig'adi.",
      "n.count": "davr <b>{e}</b>, xato <b>{l}</b><br>{s}", "n.busy": "o'rganyapti: sekundiga {n} qadam", "n.idle": "o'rgandi, kutyapti", "n.point": "nuqta {x}; {y} → rang",
      "n.neuron": "{l}-qatlam, <b>{n}</b>-neyron<br>javobi {a}, bossangiz o'chadi", "n.wave": "<b>{n}</b>-to'lqin<br>javobi {a}, bossangiz o'chadi", "n.off": "o'chiq, bossangiz qaytadi",
      "n.k.kick": "Til qatlami", "n.k.ask": "Shu yerga xiragana belgisini chizing", "n.k.try": "Ustidan chizing:", "n.k.clear": "O'chirish", "n.k.weight": "Belgining qalinligi tarmoqning ishonchini bildiradi.",
      "n.k.how": "Bu ikkinchi tarmoq, u oldindan o'qitilgan. O'zi ko'rmagan shriftlarda belgilarning {a} foizini to'g'ri o'qiydi. Qo'lyozma qiyinroq, ba'zan adashadi.",
      "n.k.wait": "Tarmoqning javobi shu yerda chiqadi.", "n.k.sure": "Bu <b>{k}</b>, «{r}». Ishonch {p}%.", "n.k.maybe": "<b>{k}</b> ga o'xshaydi, «{r}», lekin ishonch atigi {p}%. Ikkinchi variant: <b>{q}</b>.",
      "n.k.no": "Tanimadim. Eng yaqini <b>{k}</b>, {p}%. Kattaroq chizing yoki namuna ustidan yuring.", "n.k.fail": "Kana tarmog'i yuklanmadi. Qolgani ishlayapti.",
      "n.fly": "Endi hammasi birdan: kirishdan javobgacha", "n.skills": "Qalin yozilgani ishda, ingichkasini hozir o'rganyapman.", "n.ml": "mashinali o'qitish",
      "n.trace": "Tashrifingiz tarmoq ko'zi bilan: {s} ta o'rganish qadami. Har bir cho'qqi unga yangi rasm ko'rsatilganini va qayta o'rganganini bildiradi.", "n.portrait": "portret", "n.smile": "tabassum", "n.reset": "noldan",
    },
  });
  const KANA_ACC = { ru: "99,7", en: "99.7", uz: "99,7" };   // design/neural/kana_train.py, fonts left out of the training

  /* ---------- colours of the wall at every stop ---------- */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const GREEN = "#2bb061", DEEP = ["#0f7443", "#0c613a", "#094f30", "#073f27", "#05311f"], PINK = "#f8b7d7";

  /* ---------- projects ---------- */
  const cfg = {}; K.site.projects.forEach((p) => { cfg[p.repo] = p.studio || {}; });
  const list = K.projects().sort((a, b) => (cfg[a.repo].order || 99) - (cfg[b.repo].order || 99));
  const shot = (p, ext) => (cfg[p.repo].clip ? K.url("styles/studio/shots/" + cfg[p.repo].clip + ext) : ext === ".webp" ? p.preview : "");
  $("#projects").innerHTML = list.map((p, i) => `
    <section class="stop stop--p" data-stop="p${i}" style="--b:${DEEP[Math.min(i, 4)]}" aria-labelledby="p${i}t">
      <div class="stage">
        <div class="say" data-calm>
          <h2 class="live" id="p${i}t" data-word="${K.esc(p.title)}" data-layer="${Math.max(0, 4 - i)}"></h2>
          <p class="txt" data-desc="${i}"></p>
          <p class="tech">${K.esc(p.lang)}</p>
          <p class="go">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener" data-i18n="projects.demo"></a>` : ""}<a class="btn btn--line" href="${K.esc(p.code)}" target="_blank" rel="noopener" data-i18n="projects.code"></a></p>
          <p class="layer"><b data-layer-no="${Math.max(0, 4 - i)}"></b> <span data-i18n="n.l${Math.max(0, 4 - i)}"></span></p>
        </div>
        <div class="slot" data-slot><img class="slot__img" src="${gl ? "data:," : K.esc(shot(p, ".webp"))}" alt="" loading="lazy" width="1440" height="900"></div>
      </div>
    </section>`).join("");
  if (gl) $$(".slot__img").forEach((i) => i.remove());

  /* ---------- letters whose weight is an activation of a real neuron ---------- */
  const lives = $$(".live").map((el) => ({ el, layer: +el.dataset.layer, letters: [], on: false }));
  function spell(v) {
    const text = v.el.dataset.word || K.t(v.el.dataset.key || "n.title"); let n = 0;
    v.el.setAttribute("aria-label", text);
    v.el.innerHTML = text.split(" ").map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="l">${K.esc(c)}</span>`).join("")}</span>`).join(" ");
    v.letters = $$(".l", v.el).map((el) => ({ el, n: (n++ * 11 + 5) % 64, w: 560, shown: 0 }));
    if (v.el.id === "title") { const long = Math.max(...text.split(" ").map((w) => w.length)); root.style.setProperty("--hs", `min(${(stacked.matches ? 88 : 46) / (long * .565)}vw, ${stacked.matches ? 11 : 27}vh)`); }
    v.letters.forEach((l) => { l.el.style.width = ""; l.el.style.fontWeight = 620; });
    const fs = parseFloat(getComputedStyle(v.el).fontSize) || 1;
    const ws = v.letters.map((l) => l.el.getBoundingClientRect().width / fs);
    v.letters.forEach((l, i) => { l.el.style.width = ws[i].toFixed(3) + "em"; l.shown = 0; });
  }
  function weigh(v, k) {
    const a = acts[v.layer]; if (!a) return;
    v.letters.forEach((l) => { l.w += (150 + 750 * clamp(Math.abs(a[l.n]) * 1.35 - .12) - l.w) * k; const r = Math.round(l.w / 6) * 6; if (r !== l.shown) { l.shown = r; l.el.style.fontWeight = r; } });
  }

  /* ---------- the network: weights arrive from the Worker, the point under the cursor is computed here ---------- */
  const N = 64, acts = Array.from({ length: 5 }, () => new Float32Array(N)), out = new Float32Array(4), waves = new Float32Array(N), dead = Array.from({ length: 5 }, () => new Set());
  let W = null, net = { loss: 0, epoch: 0, sps: 0, done: false, step: 0, id: "" }, total = 0, lastStep = 0, target = "";
  function think(x, y) {
    if (!W) return;
    for (let k = 0; k < 32; k++) { const t = Math.PI * (waves[k * 2] * x + waves[k * 2 + 1] * y); acts[0][k * 2] = Math.sin(t); acts[0][k * 2 + 1] = Math.cos(t); }
    let p = 0; dead[0].forEach((j) => { acts[0][j] = 0; });
    for (let L = 1; L < 5; L++) {
      const a = acts[L - 1], b = acts[L]; for (let j = 0; j < N; j++) b[j] = W[p + 4096 + j];
      for (let i = 0; i < N; i++) { const v = a[i]; if (v) for (let j = 0, q = p + i * N; j < N; j++) b[j] += v * W[q + j]; }
      for (let j = 0; j < N; j++) b[j] /= 1 + Math.abs(b[j]); dead[L].forEach((j) => { b[j] = 0; }); p += 4160;
    }
    for (let c = 0; c < 4; c++) { let s = W[p + 256 + c]; for (let i = 0; i < N; i++) s += acts[4][i] * W[p + i * 4 + c]; out[c] = s; }
  }
  const brain = new Worker(new URL("brain.js", document.currentScript.src)), size = {}, trace = [];
  function mark(id) { trace.push({ l: net.loss || .3, s: total, m: id }); }
  brain.onmessage = (e) => {
    const m = e.data;
    if (m.t === "ready") { waves.set(m.waves); if (scene) scene.setWaves(waves); onBrain(); }
    else if (m.t === "net") {
      W = m.W; if (m.step < lastStep) lastStep = 0; total += m.step - lastStep; lastStep = m.step; net = m;
      if (m.local && !m.done) { trace.push({ l: m.loss, s: total }); if (trace.length > 900) for (let i = trace.length - 2; i > 0; i -= 2) if (!trace[i].m) trace.splice(i, 1); }
      if (scene) scene.setNet(W, size[m.id], m.done || (m.local > 1100 && m.loss < .003));
      counters(); if (m.done && !gl) { think(.1, -.2); lives.forEach((v) => weigh(v, 1)); }
    } else if (m.t === "pic") paint(m);
  };
  function use(id) { if (!size[id] || target === id) return; target = id; since = performance.now(); mark(id); brain.postMessage({ t: "use", id }); brain.postMessage({ t: "run", rate: id === "calm" ? 130 : 210 }); }
  function teach(id, img, w, h, box) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high"; if (box) g.drawImage(img, box[0], box[1], box[2], box[3], 0, 0, w, h); else g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    if (box) for (let y = h - 14; y < h; y++) for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] *= (h - 1 - y) / 14;   // the portrait melts into the wall at the bottom
    size[id] = [w, h]; brain.postMessage({ t: "target", id, w, h, data: d, focus: box ? FACE : null });
  }
  const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const BOX = { calm: [190, 20, 430, 553], smile: [210, 44, 430, 553] }, FACE = [.3, .06, .82, .52];
  let since = 0;

  /* ---------- counters and the error curve ---------- */
  const hud = $("#hud"), hudArt = $("#hudArt"), hudSay = $("#hudSay"), num = (v, d) => v.toLocaleString(K.lang() === "en" ? "en-GB" : "ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });
  let countAt = 0;
  function counters(force) {
    const now = performance.now(); if (!force && now - countAt < 160 && !net.done) return; countAt = now;
    hudSay.innerHTML = K.t("n.count", { e: num(Math.floor(net.epoch || 0), 0), l: num(net.loss || 0, 4), s: net.done ? K.t("n.idle") : K.t("n.busy", { n: net.sps || 0 }) });
    let from = trace.length - 1; while (from > 0 && (!trace[from].m || trace.length - from < 40)) from--; curve(hudArt, trace.slice(from), false);
    if (now - bigAt > 500 && near("about")) { bigAt = now; bigCurve(); }
  }
  let bigAt = 0;
  function curve(cv, pts, big) {
    const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || pts.length < 2) return;
    if (cv.width !== Math.round(w * r)) cv.width = Math.round(w * r); if (cv.height !== Math.round(h * r)) cv.height = Math.round(h * r);
    const g = cv.getContext("2d"), c = getComputedStyle(cv).color; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    const top = big ? 34 : 3, Y = (l) => top + (h - top - 4) * clamp((Math.log10(.4) - Math.log10(Math.max(l, 1e-5))) / 3.1), X = (i) => i / (pts.length - 1) * (w - 6) + 1;
    g.lineWidth = big ? 4 : 2.5; g.strokeStyle = c; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(i), Y(p.l)) : g.moveTo(X(i), Y(p.l)))); g.stroke();
    if (big) { let end = -1e9; g.font = "650 15px 'Commissioner Text', sans-serif"; g.fillStyle = c; pts.forEach((p, i) => { if (!p.m) return; const x = X(i), s = nameOf(p.m), sw = g.measureText(s).width; g.globalAlpha = .4; g.fillRect(x, 26, 1.5, h - 26); g.globalAlpha = 1; if (x > end && x + sw < w) { g.fillText(s, x, 16); end = x + sw + 14; } }); }
    const q = pts[pts.length - 1]; g.fillStyle = "#ff9ed2"; g.beginPath(); g.arc(X(pts.length - 1), Y(q.l), big ? 7 : 4, 0, 7); g.fill();
  }
  const nameOf = (m) => (m === "calm" ? K.t("n.portrait") : m === "smile" ? K.t("n.smile") : m === "reset" ? K.t("n.reset") : (list[+m.slice(1)] || {}).title || "");
  function bigCurve() { curve($("#traceArt"), trace, true); $("#traceSay").textContent = K.t("n.trace", { s: num(total, 0) }); }

  /* ---------- stops: where the camera stands ---------- */
  const stops = $$(".stop").map((el) => ({ el, id: el.dataset.stop, stage: $(".stage", el), slot: $("[data-slot]", el), calm: $$("[data-calm]", el), top: 0, hold: 0 }));
  const near = (id) => { const s = stops.find((q) => q.id === id), r = s.el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  let scene = null, vw = innerWidth, vh = innerHeight, man = null, cur = null, quality = 1;

  function build() {
    scene = SC.create($("#scene"), {}); if (!scene) return false;
    const S = scene.S, D = SC.D; S.outZ = -5.5;
    man = S.outPic = scene.addPic({ z: 0, w: 7, h: 9, alpha: true, tol: 0 });
    const n = Math.max(5, list.length);
    for (let i = 0; i < n; i++) S.walls.push({ layer: Math.max(0, 4 - i), z: -(i + 1) * D, pic: null });
    list.forEach((p, i) => { S.walls[i].pic = scene.addPic({ z: -(i + 1) * D + 4.6, w: 8, h: 5, frame: .07, tol: 0, p, i }); });
    S.kanaZ = -(n + 1) * D - 5;
    stops.forEach((s, i) => {
      s.flow = s.id === "about" || s.id === "end"; s.pic = s.id === "kana" ? null : /^p\d/.test(s.id) ? S.walls[+s.id.slice(1)].pic : man;
      s.ground = hex(s.id === "kana" ? PINK : /^p\d/.test(s.id) ? DEEP[Math.min(4, +s.id.slice(1))] : GREEN); s.dark = /^p\d/.test(s.id);
      s.target = s.id === "hero" || s.id === "about" ? "calm" : s.id === "end" ? "smile" : s.id === "kana" ? "" : s.id;
    });
    scene.lose(() => { try { sessionStorage.neuralFlat = 1; } catch (e) { /* private mode */ } location.reload(); });   // the context is gone: this visit goes on without the scene
    return true;
  }
  function measure() {
    vw = innerWidth; vh = innerHeight; const narrow = vw / vh < .8, y0 = scrollY;
    stops.forEach((s) => {
      const r = s.el.getBoundingClientRect(), g = s.stage.getBoundingClientRect(), q = s.slot.getBoundingClientRect();
      s.top = r.top + y0; s.hold = Math.max(0, r.height - vh); if (vw < 821 && s.id === "kana") s.flow = true; else if (s.id === "kana") s.flow = false;
      s.rect = { x: (q.left + q.width / 2) / vw, y: (q.top - g.top + q.height / 2) / vh, w: Math.max(.1, q.width / vw), h: Math.max(.1, q.height / vh) };
      if (gl && s.pic === man) {   // the portrait stands on the bottom of its place; in the first screen the window cuts it
        const h = s.rect.w * vw * 9 / 7 / vh; if (h < s.rect.h) { s.rect.y += (s.rect.h - h) / 2; s.rect.h = h; } if (s.id === "hero" && !stacked.matches) s.rect.y += .035;
      }
    });
    if (!scene) return;
    scene.resize(vw, vh, Math.min(devicePixelRatio || 1, vw < 821 ? 2 : 1.5) * quality);
    scene.S.spread = narrow ? [.52, 1] : [1, 1]; scene.S.fog = narrow ? 30 : 25; scene.pics.forEach((p) => { if (p !== man) { p.w = narrow ? 6 : 8; p.h = narrow ? 3.75 : 5; } });
    stops.forEach((s) => { s.cam = s.pic ? scene.fit(s.pic, s.rect) : { z: scene.S.kanaZ + 18, sx: 0, sy: 0, d: 18 }; if (s.pic && s.pic !== man) s.pic.d0 = s.cam.d; });
  }
  // the camera for a scroll position: a stop with a slow push-in, or a flight between two stops
  function route(y) {
    let i = stops.length - 1; while (i > 0 && y < stops[i].top) i--;
    const a = stops[i], b = stops[i + 1], end = a.top + a.hold; let t = b && y > end ? clamp((y - end) / Math.max(1, b.top - end)) : 0;
    const at = (s, y2) => { const h = s.hold ? clamp((y2 - s.top) / s.hold) : 0, push = s.flow ? 1 : 1.035 - .07 * h; return { z: (s.pic ? s.pic.z : scene.S.kanaZ) + s.cam.d * push, sx: s.cam.sx, sy: s.cam.sy + (s.flow ? (y2 - s.top) / vh * 2 : 0) }; };
    const p = at(a, y); if (!t) return { p, a, b: a, t: 0 };
    const q = at(b, y < b.top && !b.flow ? b.top : Math.max(y, b.flow ? b.top : y)), e = SC.ease(t);
    return { p: { z: mix(p.z, q.z, e), sx: mix(p.sx, q.sx, e), sy: mix(p.sy, q.sy, e) }, a, b, t, e };
  }

  /* ---------- pointer: the visitor is the input of the network ---------- */
  const ptr = { x: -1, y: -1, at: 0, moved: false }, probe = { u: .5, v: .3 };
  if (gl) {
    addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.touch = e.pointerType !== "mouse"; ptr.free = !e.target.closest || !e.target.closest("a,button,input,textarea,label,.pad,.goju,.sw"); }, { passive: true });
    addEventListener("click", (e) => {
      if (e.target.closest("a,button,input,textarea,label,.pad,.goju,.sw,.say")) return; const c = pick(e.clientX, e.clientY); if (!c) return;
      const d = dead[c.layer], off = d.has(c.i); off ? d.delete(c.i) : d.add(c.i); scene.alive[c.layer][c.i] = off ? 1 : 0;
      brain.postMessage({ t: "mask", layer: c.layer, dead: [...d] }); K.sfx.play(off ? "n.on" : "n.off"); hover = null;
    });
  }
  function pick(x, y) {
    const S = scene.S; if (!cur || y < S.top) return null;
    const full = scene.px({ x0: 0, x1: 1, y0: 0, y1: 1 }), gx = x / vw * full[2], gy = (1 - y / vh) * full[3], under = (r) => r && gx > r[0] && gx < r[2] && gy > r[1] && gy < r[3];
    if (under(S.text) || under(S.hud)) return null;   // the cards step aside there
    for (const w of S.walls) {
      const d0 = scene.cam.z - w.z; if (d0 < 4 || d0 > 34) continue; let best = null, bd = 1e9;
      for (let i = 0; i < N; i++) { const j = (w.layer * 64 + i) * 4, p = scene.project(scene.pos[j] * S.spread[0], scene.pos[j + 1] * S.spread[1], w.z + scene.pos[j + 2]); if (!p) continue; const s = .86 * p.k, dx = Math.abs(p.x - x), dy = Math.abs(p.y - y); if (dx < s && dy < s && dx + dy < bd) { bd = dx + dy; best = { layer: w.layer, i, d: p.d }; } }
      if (best) { const q = cur.pic && cur.rect, inPic = q && Math.abs(x / vw - q.x) < q.w / 2 && Math.abs(y / vh - q.y) < q.h / 2; return inPic && cur.pic !== man ? null : best; }
      return null;
    }
    return null;
  }
  const tip = $("#tip"); let hover = null, tipKey = "";
  function pointAt(now) {
    const S = scene.S, pic = cur.pic, idle = now - ptr.at > 2600 || ptr.x < 0; let u, v;
    if (idle || !pic) { const t = now / 1000; u = .5 + .36 * Math.sin(t * .53); v = .42 + .34 * Math.sin(t * .81 + 1); }
    else { const p = scene.project(0, 0, pic.z); if (p) { u = .5 + (ptr.x - p.x) / (pic.w * p.k); v = .5 + (ptr.y - p.y) / (pic.h * p.k); } if (u == null || u < -.02 || u > 1.02 || v < -.02 || v > 1.02) { u = ptr.x / vw; v = ptr.y / vh; } }
    probe.u += (clamp(u, .01, .99) - probe.u) * .16; probe.v += (clamp(v, .01, .99) - probe.v) * .16;
    think(probe.u * 2 - 1, probe.v * 2 - 1); S.probe = [probe.u, probe.v, pic ? 1 - clamp((pic.tol || 0) * 2) : 0]; S.probePic = pic;
    const c = !idle && !ptr.touch && ptr.free ? pick(ptr.x, ptr.y) : null, key = c ? c.layer + "." + c.i : "";
    if (key !== (hover ? hover.layer + "." + hover.i : "")) { hover = c; tip.hidden = !c; root.style.cursor = c ? "pointer" : ""; if (c) K.sfx.play("n.pluck", acts[c.layer][c.i]); tipKey = ""; }
    if (hover) { const a = num(acts[hover.layer][hover.i], 2), k2 = key + a + dead[hover.layer].has(hover.i); if (k2 !== tipKey) { tipKey = k2; tip.innerHTML = dead[hover.layer].has(hover.i) ? K.t("n.off") : K.t(hover.layer ? "n.neuron" : "n.wave", { n: hover.i + 1, l: hover.layer + 1, a }); } tip.style.transform = `translate(${Math.min(ptr.x + 16, vw - 250)}px,${Math.min(ptr.y + 18, vh - 70)}px)`; }
    const A = scene.actData; for (let L = 0; L < 5; L++) for (let i = 0; i < N; i++) { const j = (L * 64 + i) * 4; A[j] = acts[L][i]; A[j + 1] = dead[L].has(i) ? 1 : 0; A[j + 2] += ((hover && hover.layer === L && hover.i === i ? 1 : 0) - A[j + 2]) * .25; }
    for (let c2 = 0; c2 < 4; c2++) A[(5 * 64 + c2) * 4] = clamp(out[c2]) * 2 - 1;
  }
  const probeIn = $("#probeIn"), probeInk = $("#probeInk"); let probeAt = 0;
  function readout(now) {
    if (now - probeAt < 90 || cur.id !== "hero") return; probeAt = now; const a = clamp(out[3]), c = [0, 1, 2].map((i) => Math.round(255 * clamp(out[i] + cur.ground[i] * (1 - a))));
    probeIn.textContent = K.t("n.point", { x: num(probe.u * 2 - 1, 2), y: num(probe.v * 2 - 1, 2) }); probeInk.style.backgroundColor = `rgb(${c})`;
  }

  /* ---------- project pictures and films ---------- */
  function supply(i) {
    const w = scene.S.walls[i]; if (!w || !w.pic || w.pic.asked) return; const p = w.pic; p.asked = true;
    image(shot(p.p, ".webp")).then((img) => {
      scene.loadStill(p, img); teach("p" + i, img, 160, 100); const src = shot(p.p, ".mp4"); if (!src || K.env.saveData) return;
      const v = p.video = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.preload = "auto"; v.src = src;
      const tick = () => { p.fresh = true; v.requestVideoFrameCallback(tick); }; if (v.requestVideoFrameCallback) tick(); else v.addEventListener("timeupdate", () => { p.fresh = true; });
    }).catch(() => { p.asked = false; });
  }
  function films(now, calmStop) {
    scene.pics.forEach((p) => {
      if (p === man) return; p.fade = clamp((p.fade == null ? 0 : p.fade) + (calmStop ? -1 : 1) * frameMs / 260); const on = cur.pic === p, d = scene.cam.z - p.z, seen = d > .4 && d < 40; p.near = p.d0 ? clamp((d / p.d0 - .4) / .34) : 1;   // it dissolves before it can cover the whole window
      if (on && target === "p" + p.i && p.tex) p.tol = Math.min(1, p.tol + clamp((now - since - 700) / 1000) * frameMs / 3600); else if (p.tex && !on && p.tol < 1 && (p.tol > 0 || kanaSeen)) p.tol = Math.min(1, p.tol + frameMs / 900);
      if (p.video) { const want = on && p.tol > .05; if (want && p.video.paused) p.video.play().catch(() => {}); else if (!want && !p.video.paused) p.video.pause(); if (p.fresh && seen && p.video.readyState > 1) { p.fresh = false; scene.videoFrame(p); } }
    });
  }

  /* ---------- the frame ---------- */
  let kanaSeen = false, sy = scrollY, last = 0, frameMs = 16, tick = 0, slow = 0, count = 0, dark = null, atEnd = false, atKana = false, opened = 0;
  function blend(a, b, k) { for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * k; }
  const rectOf = (els) => { let r = null; els.forEach((e) => { const q = e.getBoundingClientRect(); if (!q.width || q.bottom < 0 || q.top > vh) return; r = r ? { x0: Math.min(r.x0, q.left / vw), x1: Math.max(r.x1, q.right / vw), y0: Math.min(r.y0, q.top / vh), y1: Math.max(r.y1, q.bottom / vh) } : { x0: q.left / vw, x1: q.right / vw, y0: q.top / vh, y1: q.bottom / vh }; }); return r; };
  function frame(now) {
    if (document.hidden) { last = 0; return; } requestAnimationFrame(frame);
    const raw = last ? now - last : 16; last = now; frameMs = Math.min(50, raw); tick++;
    if (root.classList.contains("sw-lock")) return;
    const k = 1 - Math.exp(-frameMs / 95); sy += (scrollY - sy) * k; if (Math.abs(scrollY - sy) < .3) sy = scrollY;
    const S = scene.S, r = route(sy), c = scene.cam; cur = r.t > .42 ? r.b : r.a;
    c.z = r.p.z; c.sx = r.p.sx; c.sy = r.p.sy; const px = ptr.x < 0 || ptr.touch ? 0 : ptr.x / vw * 2 - 1, py = ptr.x < 0 || ptr.touch ? 0 : ptr.y / vh * 2 - 1, d = cur.pic ? Math.max(4, c.z - cur.pic.z) : 12, sw = .02 * Math.sin(now / 3800);
    const calm = r.t ? 1 - Math.sin(Math.PI * r.t) * .8 : 1; c.ax = mix(c.ax || 0, px * .055 + sw, .06); c.ay = mix(c.ay || 0, py * .03, .06); c.tx = c.ax * calm; c.ty = c.ay * calm; c.x = Math.sin(c.tx) * d; c.y = -Math.sin(c.ty) * d;
    const pale = r.t && (r.a.id === "kana" || r.b.id === "kana"), gt = clamp(pale ? r.t * 2.2 - .6 : r.t * 1.6 - .3), hill = pale ? Math.sin(Math.PI * gt) : 0;   // green and pink meet in white, not in grey
    const g = r.t ? r.a.ground.map((v, i) => mix(mix(v, r.b.ground[i], gt), [.985, .99, .965][i], hill)) : r.a.ground; S.ground = g; S.sig = [1, .62, .82]; if (cur.id === "kana") S.sig = [.17, .69, .38]; S.lift = cur.dark ? 1.5 : 1; S.edge += ((cur.id === "kana" ? .05 : .16) - S.edge) * .06; S.kana = 1;
    S.time = now / 1000; S.keepZ = cur.pic ? cur.pic.z : -1e6; if (opened) S.intro = SC.ease(clamp((now - opened) / 1500));
    const tr = rectOf(cur.id === "kana" ? cur.calm : cur.calm), px4 = scene.px(tr), sl = cur.id === "kana" ? rectOf([$(".padbox"), $(".read")]) : cur.pic === man ? null : rectOf([cur.slot]);
    if (!S.t4) { S.t4 = px4.slice(); S.s4 = scene.px(sl).slice(); } blend(S.t4, px4, .2); blend(S.s4, scene.px(sl), .2); S.text = S.t4; S.slot = S.s4; S.out = clamp(S.out + (cur.pic === man ? 1 : -1) * frameMs / 260); S.cut = mix(S.cut, cur.pic === man ? 1.05 : 1.55, .05); S.top = vw < 821 ? 62 : 76; if (tick % 20 === 1) S.hud = cur.id === "kana" ? [0, 0, 0, 0] : scene.px(rectOf(cur.id === "end" ? [$(".footer")] : cur.id === "about" ? [$("#trace")] : [hud]));
    // texts leave before the flight and come back after it, so nothing is read over moving pictures
    stops.forEach((q) => { let o = 1; if (r.t) { if (q === r.a) o = q.flow ? 1 : 1 - clamp(r.t / .3); else if (q === r.b) o = clamp((r.t - .58) / .34); } if (Math.abs((q.o == null ? 1 : q.o) - o) > .004) { q.o = o; q.stage.style.opacity = o.toFixed(3); } });
    const want = r.t > .16 && r.b.target ? r.b : r.a; if (opened && want.target && want.target !== target) use(want.target);
    const ix = stops.indexOf(cur); for (let i = ix - 1; i <= ix + 1; i++) if (stops[i] && stops[i].dark && opened && now - opened > 1200) supply(+stops[i].id.slice(1));
    if (cur.id === "kana" && !kanaSeen) { kanaSeen = true; list.forEach((p, i) => supply(i)); }
    pointAt(now); readout(now); films(now, cur.pic === man && r.t < .12); scene.refresh(false); scene.draw(frameMs);
    if (tick % 3 === 0) lives.forEach((v) => { if (v.on) weigh(v, .22); });
    if (cur.dark !== dark) root.classList.toggle("on-dark", dark = cur.dark); if ((cur.id === "end" || cur.id === "about") !== atEnd) root.classList.toggle("at-end", atEnd = !atEnd); if ((cur.id === "kana") !== atKana) root.classList.toggle("at-kana", atKana = cur.id === "kana");
    // quality follows the frame time
    if (now - opened > 3000 && raw < 200) { slow += raw; if (++count === 50) { const avg = slow / 50; slow = count = 0; if (avg > 21 && quality > .55) { quality *= .84; measure(); scene.draw(0); }   /* a resized canvas is empty: paint it again before the browser shows it */ } }
  }

  // without the scene the bar takes its colours from the section under it, and the counters stand in the first screen
  let under = null;
  function flatBar() {
    let c = stops[0]; stops.forEach((q) => { if (q.top <= scrollY + 38) c = q; }); if (c === under) return; under = c;
    const dark = /^p\d/.test(c.id); root.classList.toggle("on-dark", dark); root.classList.toggle("at-kana", c.id === "kana");
    root.style.setProperty("--ground", dark ? c.el.style.getPropertyValue("--b") : GREEN);
  }
  function flatPage() { $(".stop--hero .say").append(hud); flatBar(); }

  let wasY = scrollY; addEventListener("scroll", () => {
    const y = scrollY, d = y - wasY; if (!gl) flatBar(); if (Math.abs(d) < 6) return; wasY = y;
    const s = gl ? stops.find((q) => q.flow && y > q.top + 24 && y < q.top + q.hold + vh - 40) : y > 24; root.classList.toggle("bar-away", !!s && d > 0); root.classList.toggle("bar-solid", !!s && d < 0);
  }, { passive: true });

  /* ---------- kana ---------- */
  const pad = $("#pad"), ctx = pad.getContext("2d"), say = $("#kanaSay"); let strokes = [], pen = null, res = null, readT = 0;
  $("#goju").innerHTML = KA.LIST.split("").map((k, i) => `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`).join("");
  $("#padTry").innerHTML = [..."かなたひ"].map((k) => `<button type="button" data-k="${k}" aria-label="${KA.ROMAJI[KA.LIST.indexOf(k)]}">${k}</button>`).join("");
  const keys = $$("#goju button");
  function drawPad() {
    const r = Math.min(2, devicePixelRatio || 1), s = Math.round(pad.clientWidth * r); if (!s) return; if (pad.width !== s) pad.width = pad.height = s;
    ctx.clearRect(0, 0, s, s); ctx.strokeStyle = "#07110b"; ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = s * .036;
    strokes.forEach((p) => { ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q[0] * s, q[1] * s) : ctx.moveTo(q[0] * s, q[1] * s))); if (p.length === 1) ctx.lineTo(p[0][0] * s + .1, p[0][1] * s); ctx.stroke(); });
    $("#padAsk").style.opacity = strokes.length ? 0 : 1;
  }
  function answer() {
    const best = res && res[0]; keys.forEach((b, i) => { const p = res ? res.find((q) => q.i === i).p : 0; b.style.fontWeight = Math.round(100 + 800 * Math.pow(p, .45)); b.classList.toggle("is-top", !!best && best.i === i && best.p >= .5); });
    if (!KA.ok()) { say.textContent = K.t("n.k.fail"); return; } if (!best) { say.textContent = K.t("n.k.wait"); return; }
    say.innerHTML = K.t(best.p >= .75 ? "n.k.sure" : best.p >= .45 ? "n.k.maybe" : "n.k.no", { k: best.k, r: best.r, p: Math.min(99, Math.round(best.p * 100)), q: res[1].k });
  }
  function readPad(final) {
    res = KA.ok() ? KA.read(strokes.map((p) => p.map((q) => [q[0] * 100, q[1] * 100]))) : null; answer(); if (scene) scene.setKana(KA.sheet());
    if (final && res) K.sfx.play(res[0].p >= .75 ? "n.yes" : "n.pluck", res[0].p);
  }
  const at = (e) => { const r = pad.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]; };
  pad.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* synthetic events */ } pen = [at(e)]; strokes.push(pen); drawPad(); });
  pad.addEventListener("pointermove", (e) => { if (!pen) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).concat(e).forEach((q) => { const p = at(q), l = pen[pen.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .006) pen.push(p); }); drawPad(); if (performance.now() - readT > 90) { readT = performance.now(); readPad(); } });
  ["pointerup", "pointercancel"].forEach((n) => pad.addEventListener(n, () => { if (!pen) return; pen = null; readPad(true); }));
  function wipe() { strokes = []; res = null; drawPad(); answer(); if (scene) scene.setKana(KA.sheet()); }
  $("#padClear").addEventListener("click", () => { wipe(); $("#padGhost").textContent = ""; });
  const ghost = (e) => { const b = e.target.closest("[data-k]"); if (b) { wipe(); $("#padGhost").textContent = b.dataset.k; } };
  $("#padTry").addEventListener("click", ghost); $("#goju").addEventListener("click", ghost);

  /* ---------- sound: the error is heard as noise, a learned picture as a clean chord ---------- */
  const L = K.sfx.lib; if (L) {
    K.sfx.register("n.pluck", (a) => L.tone({ f: 220 * Math.pow(2, Math.round((a || 0) * 12) / 12), type: "triangle", dur: .22, vol: .05, rel: .18 }));
    K.sfx.register("n.off", () => { L.tone({ f: 300, f2: 70, type: "triangle", dur: .25, vol: .16, rel: .15 }); L.noise({ dur: .05, vol: .08, f: 2600 }); });
    K.sfx.register("n.on", () => L.tone({ f: 110, f2: 440, type: "triangle", dur: .22, vol: .12, rel: .14 }));
    K.sfx.register("n.yes", () => [392, 494, 587].forEach((f, i) => L.tone({ f, type: "triangle", t: i * .06, dur: .3, vol: .08, rel: .22 })));
    K.sfx.register("n.reset", () => L.noise({ dur: .9, vol: .16, type: "bandpass", f: 3000, f2: 200, q: .8, a: .02, rel: .5 }));
    K.sfx.ambient((ac, bus) => {
      const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(), tg = ac.createGain(), lp = ac.createBiquadFilter(); n.buffer = L.noiseBuffer(); n.loop = true; nf.type = "bandpass"; nf.frequency.value = 700; nf.Q.value = .7; ng.gain.value = 0; tg.gain.value = 0; lp.type = "lowpass"; lp.frequency.value = 900;
      n.connect(nf).connect(ng).connect(bus); n.start(); const os = [98, 146.8, 246.9, 293.7].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i > 1 ? "sine" : "triangle"; o.frequency.value = f; g.gain.value = [.4, .3, .16, .1][i]; o.connect(g).connect(lp); o.start(); return o; }); lp.connect(tg).connect(bus);
      const id = setInterval(() => { const e = clamp((Math.log10(Math.max(net.loss, 1e-4)) + 3) / 2.2), t = ac.currentTime; ng.gain.setTargetAtTime(net.done ? 0 : .05 * e, t, .15); nf.frequency.setTargetAtTime(260 + 2200 * e, t, .15); tg.gain.setTargetAtTime(.075 * (1 - e * .85), t, .4); os.forEach((o, i) => o.detune.setTargetAtTime((i % 2 ? 1 : -1) * 190 * e, t, .2)); }, 160);
      return { stop() { clearInterval(id); try { n.stop(); os.forEach((o) => o.stop()); } catch (x) { /* already stopped */ } } };
    });
  }

  /* ---------- pages without the scene: the portrait is painted by the Worker ---------- */
  function paint(m) { const c = $(".slot__net"); if (!c || m.id !== "calm") return; c.width = m.w; c.height = m.h; c.getContext("2d").putImageData(new ImageData(m.data, m.w, m.h), 0, 0); }

  /* ---------- texts that depend on the language ---------- */
  function texts() {
    $$("[data-desc]").forEach((el) => { el.textContent = K.projects().find((p) => p.repo === list[+el.dataset.desc].repo).desc; });
    $$("[data-layer-no]").forEach((el) => { el.textContent = K.t("n.layer", { n: +el.dataset.layerNo + 1 }); });
    $("#skills").innerHTML = ["JavaScript", "Vue", "Pinia", "Three.js", "Canvas", "SCSS", "REST API", "Python"].map((s) => `<span>${s}</span>`).concat(["AI", K.t("n.ml")].map((s) => `<span class="thin">${s}</span>`)).join(" · ");
    $("#kanaHow").textContent = K.t("n.k.how", { a: KANA_ACC[K.lang()] }); answer(); lives.forEach(spell); if (!gl) flatLetters(); counters(true); bigCurve(); if (scene) requestAnimationFrame(measure);
  }
  function flatLetters() { lives.forEach((v) => v.letters.forEach((l, i) => { l.el.style.fontWeight = [820, 560, 760, 420, 880, 640, 300, 800, 520][(i + v.layer) % 9]; })); }
  K.onLang(texts);

  /* ---------- start ---------- */
  $("#again").addEventListener("click", () => { dead.forEach((d, i) => { if (d.size) { d.clear(); if (scene) scene.alive[i].fill(1); brain.postMessage({ t: "mask", layer: i, dead: [] }); } }); brain.postMessage({ t: "reset" }); mark("reset"); since = performance.now(); K.sfx.play("n.reset"); });
  const stat = $("#msgStatus"); K.bindForm($("#msgForm"), (key, kind, mail) => { stat.innerHTML = key ? K.t(key) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; stat.dataset.kind = kind || ""; });
  if (gl && !build()) { gl = false; root.classList.replace("gl", "flat"); }
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = lives.find((q) => q.el === e.target); if (v) v.on = e.isIntersecting; else if (e.isIntersecting) { io.unobserve(e.target); KA.load("kana.bin").then(() => { answer(); if (strokes.length) readPad(); if (scene) scene.setKana(KA.sheet()); }, answer); } }), { rootMargin: "20% 0px" });
  lives.forEach((v) => io.observe(v.el)); io.observe($("#app"));
  let brainOk, brainReady = new Promise((r) => { brainOk = r; }); function onBrain() { brainOk(); }
  brain.postMessage({ t: "init", seed: (Math.random() * 1e9) | 0, pics: gl ? 0 : K.env.reduced ? 2600 : 180 });
  const fonts = Promise.race([Promise.all([document.fonts.load("700 40px 'Commissioner Flare'", "Яa"), document.fonts.load("450 16px 'Commissioner Text'", "Яa")]), new Promise((r) => setTimeout(r, 1500))]);
  let sizeT = 0; addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(() => { spell(lives[0]); if (!gl) flatLetters(); measure(); drawPad(); bigCurve(); }, 120); });
  K.start();
  const compiled = () => new Promise((ok) => { const t0 = performance.now(), f = () => (!scene || scene.compiled() || performance.now() - t0 > 6000 ? ok() : setTimeout(f, 40)); f(); });
  Promise.all([image(K.url("styles/studio/calm.webp")), brainReady, fonts, compiled()]).then(([img]) => {
    lives.forEach(spell); if (!gl) flatLetters(); teach("calm", img, 168, 216, BOX.calm);
    image(K.url("styles/studio/smile.webp")).then((s) => teach("smile", s, 168, 216, BOX.smile)).catch(() => {});
    if (scene && !scene.finish()) { scene = null; gl = false; root.classList.replace("gl", "flat"); brain.postMessage({ t: "init", pics: 180 }); }
    measure(); drawPad(); target = ""; brain.postMessage({ t: "use", id: "calm" }); target = "calm"; mark("calm"); since = performance.now();
    if (!scene) { flatPage(); measure(); brain.postMessage({ t: "run", rate: K.env.reduced ? 160 : 90 }); root.classList.add("is-ready"); root.dataset.ready = "1"; return; }
    scene.setKana(KA.sheet());
    (function first() {   // the untrained network is the first picture; everything is drawn once behind the plain wall
      if (!W) return setTimeout(first, 20); scene.S.intro = .001; cur = stops[0]; scene.refresh(true); const r = route(scrollY); Object.assign(scene.cam, r.p); sy = scrollY; scene.S.intro = 1; scene.draw(16); scene.S.intro = 0; scene.draw(16);
      requestAnimationFrame(() => { opened = performance.now(); root.classList.add("is-ready"); root.dataset.ready = "1"; requestAnimationFrame(frame); setTimeout(() => brain.postMessage({ t: "run", rate: 130 }), 700); });
    })();
  }).catch((e) => { console.error("neural", e); root.classList.replace("gl", "flat"); root.classList.add("is-ready"); root.dataset.ready = "1"; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && opened) { last = 0; requestAnimationFrame(frame); } brain.postMessage({ t: "run", rate: document.hidden ? 0 : target === "calm" ? 130 : 210 }); });
  window.NEURAL = { stops, trace, get scene() { return scene; }, get net() { return net; }, get cur() { return cur && cur.id; }, get quality() { return quality; }, strokes: (s) => { strokes = s; drawPad(); readPad(true); return res && res.slice(0, 3).map((q) => q.k + " " + q.p.toFixed(2)); } };
})();
