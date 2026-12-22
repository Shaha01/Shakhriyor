(function () {
  "use strict";

  var CODING_SINCE = 2022;
  var years = Math.max(1, new Date().getFullYear() - CODING_SINCE);
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------ i18n strings */
  KIT.addStrings({
    ru: {
      "ui.skip": "Пропустить",
      "ui.lang": "Язык сайта",
      "ui.home": "В начало",
      "ui.sound": "Космический звук",
      "ui.lite": "3D-сцена",
      "ui.terminal": "Терминал",

      "rail.unit": "м",
      "rail.l0": "звезда",
      "rail.l1": "система",
      "rail.l2": "окрестности",
      "rail.l3": "галактика",
      "rail.l4": "вселенная",

      "gx.hero.eyebrow": "Full Stack-разработчик · AI & ML · Студент TSUE",
      "gx.hero.lead": "Создаю веб-приложения целиком — от интерфейса и 3D-сцен до API и деплоя.",
      "gx.hero.scroll": "Листайте — масштаб растёт",

      "gx.about.label": "01 · Система",
      "gx.about.title": "Код, скорость <em>и масштаб.</em>",
      "gx.about.coding": "В коде",
      "gx.about.disc": "Дисциплин",
      "gx.age.unit": " лет",
      "gx.year.unit": " года",

      "gx.traj.label": "02 · Траектория",
      "gx.traj.title": "От первой строки — к своим продуктам.",
      "gx.traj.0.meta": "Старт",
      "gx.traj.0.title": "Первые шаги в коде",
      "gx.traj.0.text": "Знакомство с HTML, CSS и базовой логикой. Первые эксперименты и понимание того, как устроен веб.",
      "gx.traj.1.meta": "Frontend",
      "gx.traj.1.title": "Vue, Pinia и интерактив",
      "gx.traj.1.text": "Сборка полноценных SPA, работа с живыми API (TMDB, OpenWeather), анимации и отзывчивые интерфейсы.",
      "gx.traj.2.meta": "Full Stack",
      "gx.traj.2.title": "Python, Three.js и 3D-веб",
      "gx.traj.2.text": "Бэкенд-логика на Python, Telegram-боты, Canvas-игры и 3D-сцены на Three.js с телеметрией и физикой.",
      "gx.traj.3.meta": "2025",
      "gx.traj.3.title": "Поступление в TSUE",
      "gx.traj.3.text": "Ташкентский государственный экономический университет — совмещаю учёбу с разработкой собственных проектов.",
      "gx.traj.4.meta": "Сейчас",
      "gx.traj.4.title": "AI / ML и Kanatobi",
      "gx.traj.4.text": "Изучаю искусственный интеллект и машинное обучение, готовлю к открытому релизу приложение Kanatobi в Google Play.",

      "gx.skills.label": "03 · Окрестности",
      "gx.skills.title": "Десять дисциплин. Одна гравитация.",
      "gx.skills.intro": "Каждая дисциплина — звезда по соседству. Наведите, чтобы подсветить её в сцене.",
      "gx.skills.0.name": "Frontend & Vue",
      "gx.skills.0.text": "Vue 3, Pinia, реактивные интерфейсы и чистая компонентная архитектура.",
      "gx.skills.1.name": "JavaScript & TS",
      "gx.skills.1.text": "Нативный JS, TypeScript, асинхронность, Web API и производительность.",
      "gx.skills.2.name": "Python",
      "gx.skills.2.text": "Скрипты, автоматизация, боты, работа с данными и бэкенд-сервисы.",
      "gx.skills.3.name": "Three.js & WebGL",
      "gx.skills.3.text": "3D-сцены в браузере, шейдеры, камеры, освещение и плавный 60 FPS.",
      "gx.skills.4.name": "Backend & APIs",
      "gx.skills.4.text": "REST API, интеграции с внешними сервисами, релеи и деплой.",
      "gx.skills.5.name": "AI & ML",
      "gx.skills.5.text": "Изучение моделей машинного обучения, нейросетей и практических AI-пайплайнов.",
      "gx.skills.6.name": "Mobile · Kanatobi",
      "gx.skills.6.text": "Разработка мобильного приложения для изучения японского языка и подготовка к релизу.",
      "gx.skills.7.name": "UI/UX & Motion",
      "gx.skills.7.text": "GSAP, микровзаимодействия, типографика и внимание к деталям.",
      "gx.skills.8.name": "Git & Deploy",
      "gx.skills.8.text": "GitHub Actions, GitHub Pages, автоматизация сборки и контроль версий.",
      "gx.skills.9.name": "Архитектура",
      "gx.skills.9.text": "Проектирование систем целиком — от идеи и прототипа до продакшена.",

      "gx.proj.label": "04 · Галактика",
      "gx.proj.title": "Избранные проекты.",
      "gx.proj.intro": "Каждый проект — звёздная система на рукаве галактики. Нажмите на карточку, чтобы подлететь ближе.",

      "sys.label": "Система",
      "sys.close": "Закрыть",
      "sys.prev": "Назад",
      "sys.next": "Вперёд",
      "sys.stars": "Звёзды",
      "sys.updated": "Обновлено",
      "sys.tag": "Категория",

      "gx.mx.label": "05 · Созвездие",
      "gx.mx.sub": "Один стиль из многих. Одна цель.",
      "gx.mx.p1": "SHA — это подход к разработке без компромиссов: будь то гоночная телеметрия, 3D-космос или минималистичный интерфейс, важны точность, скорость и характер.",
      "gx.mx.p2": "Этот сайт существует сразу в нескольких визуальных мирах — переключить стиль можно в любой момент через меню в шапке.",
      "gx.mx.caption": "SHA · Galaxy Edition",

      "gx.sig.label": "06 · Сигнал",
      "gx.sig.title": "Отправить сигнал.",
      "gx.sig.intro": "Открыт к интересным проектам, стажировкам и коллаборациям. Напишите — отвечу в Telegram или на почту.",
      "gx.form.title": "Прямое сообщение",
      "gx.form.name": "Имя",
      "gx.form.contact": "Telegram или Email",
      "gx.form.message": "Сообщение",
      "gx.form.send": "Отправить сигнал",
      "gx.foot.credit": "Сделал",
    },
    en: {
      "ui.skip": "Skip",
      "ui.lang": "Language",
      "ui.home": "Back to top",
      "ui.sound": "Space sound",
      "ui.lite": "3D scene",
      "ui.terminal": "Terminal",

      "rail.unit": "m",
      "rail.l0": "star",
      "rail.l1": "system",
      "rail.l2": "neighbourhood",
      "rail.l3": "galaxy",
      "rail.l4": "universe",

      "gx.hero.eyebrow": "Full Stack Developer · AI & ML · TSUE Student",
      "gx.hero.lead": "Building web applications end to end — from UI and 3D scenes to APIs and deployment.",
      "gx.hero.scroll": "Scroll — the scale grows",

      "gx.about.label": "01 · System",
      "gx.about.title": "Code, speed <em>and scale.</em>",
      "gx.about.coding": "In code",
      "gx.about.disc": "Disciplines",
      "gx.age.unit": " y/o",
      "gx.year.unit": " yrs",

      "gx.traj.label": "02 · Trajectory",
      "gx.traj.title": "From the first line — to shipped products.",
      "gx.traj.0.meta": "Start",
      "gx.traj.0.title": "First lines of code",
      "gx.traj.0.text": "Started with HTML, CSS and core programming logic, learning how the web works from scratch.",
      "gx.traj.1.meta": "Frontend",
      "gx.traj.1.title": "Vue, Pinia & interactivity",
      "gx.traj.1.text": "Built full SPAs with live APIs (TMDB, OpenWeather), smooth animations and responsive UI.",
      "gx.traj.2.meta": "Full Stack",
      "gx.traj.2.title": "Python, Three.js & 3D web",
      "gx.traj.2.text": "Python backends, Telegram bots, Canvas games and Three.js 3D experiences with telemetry.",
      "gx.traj.3.meta": "2025",
      "gx.traj.3.title": "Joined TSUE",
      "gx.traj.3.text": "Tashkent State University of Economics — balancing university studies with building products.",
      "gx.traj.4.meta": "Now",
      "gx.traj.4.title": "AI / ML & Kanatobi",
      "gx.traj.4.text": "Exploring artificial intelligence and machine learning while preparing Kanatobi for Google Play release.",

      "gx.skills.label": "03 · Neighbourhood",
      "gx.skills.title": "Ten disciplines. One gravity.",
      "gx.skills.intro": "Each discipline is a nearby star. Hover to light it up in the 3D scene.",
      "gx.skills.0.name": "Frontend & Vue",
      "gx.skills.0.text": "Vue 3, Pinia, reactive interfaces and clean component architecture.",
      "gx.skills.1.name": "JavaScript & TS",
      "gx.skills.1.text": "Vanilla JS, TypeScript, async flows, Web APIs and performance.",
      "gx.skills.2.name": "Python",
      "gx.skills.2.text": "Automation scripts, bots, data processing and backend services.",
      "gx.skills.3.name": "Three.js & WebGL",
      "gx.skills.3.text": "Browser 3D scenes, shaders, cameras, lighting and smooth 60 FPS.",
      "gx.skills.4.name": "Backend & APIs",
      "gx.skills.4.text": "REST APIs, third-party integrations, relays and deployment.",
      "gx.skills.5.name": "AI & ML",
      "gx.skills.5.text": "Studying machine learning models, neural networks and practical AI workflows.",
      "gx.skills.6.name": "Mobile · Kanatobi",
      "gx.skills.6.text": "Building a Japanese learning mobile app and preparing its public launch.",
      "gx.skills.7.name": "UI/UX & Motion",
      "gx.skills.7.text": "GSAP, micro-interactions, typography and attention to detail.",
      "gx.skills.8.name": "Git & Deploy",
      "gx.skills.8.text": "GitHub Actions, GitHub Pages, build automation and version control.",
      "gx.skills.9.name": "Architecture",
      "gx.skills.9.text": "Designing systems end to end — from idea and prototype to production.",

      "gx.proj.label": "04 · Galaxy",
      "gx.proj.title": "Selected projects.",
      "gx.proj.intro": "Each project is a star system on a spiral arm. Click a card to fly closer.",

      "sys.label": "System",
      "sys.close": "Close",
      "sys.prev": "Prev",
      "sys.next": "Next",
      "sys.stars": "Stars",
      "sys.updated": "Updated",
      "sys.tag": "Category",

      "gx.mx.label": "05 · Constellation",
      "gx.mx.sub": "One style among many. One standard.",
      "gx.mx.p1": "SHA is a no-compromise approach to engineering: whether racing telemetry, 3D space or minimal UI, precision, speed and character come first.",
      "gx.mx.p2": "This portfolio exists across multiple visual worlds — switch styles anytime from the header menu.",
      "gx.mx.caption": "SHA · Galaxy Edition",

      "gx.sig.label": "06 · Signal",
      "gx.sig.title": "Send a signal.",
      "gx.sig.intro": "Open to interesting projects, internships and collaborations. Reach out via Telegram or email.",
      "gx.form.title": "Direct message",
      "gx.form.name": "Name",
      "gx.form.contact": "Telegram or Email",
      "gx.form.message": "Message",
      "gx.form.send": "Send signal",
      "gx.foot.credit": "Built by",
    },
    uz: {
      "ui.skip": "O‘tkazib yuborish",
      "ui.lang": "Sayt tili",
      "ui.home": "Boshiga",
      "ui.sound": "Kosmik ovoz",
      "ui.lite": "3D sahna",
      "ui.terminal": "Terminal",

      "rail.unit": "m",
      "rail.l0": "yulduz",
      "rail.l1": "tizim",
      "rail.l2": "atrof",
      "rail.l3": "galaktika",
      "rail.l4": "koinot",

      "gx.hero.eyebrow": "Full Stack dasturchi · AI & ML · TDIU talabasi",
      "gx.hero.lead": "Veb-ilovalarni to‘liq yarataman — interfeys va 3D sahnalardan tortib API va deploygacha.",
      "gx.hero.scroll": "Aylantiring — masshtab o‘sadi",

      "gx.about.label": "01 · Tizim",
      "gx.about.title": "Kod, tezlik <em>va masshtab.</em>",
      "gx.about.coding": "Kodda",
      "gx.about.disc": "Yo‘nalish",
      "gx.age.unit": " yosh",
      "gx.year.unit": " yil",

      "gx.traj.label": "02 · Trayektoriya",
      "gx.traj.title": "Birinchi qatordan — tayyor mahsulotlargacha.",
      "gx.traj.0.meta": "Boshlash",
      "gx.traj.0.title": "Koddagi ilk qadamlar",
      "gx.traj.0.text": "HTML, CSS va dasturlash asoslari bilan tanishuv. Veb qanday ishlashini o‘rganish.",
      "gx.traj.1.meta": "Frontend",
      "gx.traj.1.title": "Vue, Pinia va interaktivlik",
      "gx.traj.1.text": "Jonli API (TMDB, OpenWeather) bilan SPA ilovalar, animatsiyalar va moslashuvchan interfeyslar.",
      "gx.traj.2.meta": "Full Stack",
      "gx.traj.2.title": "Python, Three.js va 3D veb",
      "gx.traj.2.text": "Python backend, Telegram botlar, Canvas o‘yinlari va Three.js da 3D sahnalar.",
      "gx.traj.3.meta": "2025",
      "gx.traj.3.title": "TDIU ga o‘qishga kirish",
      "gx.traj.3.text": "Toshkent davlat iqtisodiyot universiteti — o‘qish va shaxsiy loyihalarni birga olib borish.",
      "gx.traj.4.meta": "Hozir",
      "gx.traj.4.title": "AI / ML va Kanatobi",
      "gx.traj.4.text": "Sun’iy intellekt va mashinaviy o‘qitishni o‘rganish hamda Kanatobi ilovasini Google Play reliziga tayyorlash.",

      "gx.skills.label": "03 · Atrof",
      "gx.skills.title": "O‘nta yo‘nalish. Bitta tortishish.",
      "gx.skills.intro": "Har bir yo‘nalish — yaqin atrofdagi yulduz. Sahna ichida yoritish uchun ustiga olib boring.",
      "gx.skills.0.name": "Frontend & Vue",
      "gx.skills.0.text": "Vue 3, Pinia, reaktiv interfeyslar va toza komponent arxitekturasi.",
      "gx.skills.1.name": "JavaScript & TS",
      "gx.skills.1.text": "Toza JS, TypeScript, asinxronlik, Web API va tezlik.",
      "gx.skills.2.name": "Python",
      "gx.skills.2.text": "Skriptlar, avtomatlashtirish, botlar va backend xizmatlari.",
      "gx.skills.3.name": "Three.js & WebGL",
      "gx.skills.3.text": "Brauzerda 3D sahnalar, sheyderlar, kameralar va ravon 60 FPS.",
      "gx.skills.4.name": "Backend & APIs",
      "gx.skills.4.text": "REST API, tashqi xizmatlar bilan integratsiya va deploy.",
      "gx.skills.5.name": "AI & ML",
      "gx.skills.5.text": "Mashinaviy o‘qitish modellari, neyrotarmoqlar va amaliy AI yechimlar.",
      "gx.skills.6.name": "Mobile · Kanatobi",
      "gx.skills.6.text": "Yapon tilini o‘rganish uchun mobil ilova yaratish va relizga tayyorlash.",
      "gx.skills.7.name": "UI/UX & Motion",
      "gx.skills.7.text": "GSAP, mikro-animatsiyalar, tipografika va detallarga e’tibor.",
      "gx.skills.8.name": "Git & Deploy",
      "gx.skills.8.text": "GitHub Actions, GitHub Pages, avtomatik yig‘ish va versiya nazorati.",
      "gx.skills.9.name": "Arxitektura",
      "gx.skills.9.text": "Tizimlarni g‘oyadan tortib prodakshngacha to‘liq loyihalash.",

      "gx.proj.label": "04 · Galaktika",
      "gx.proj.title": "Tanlangan loyihalar.",
      "gx.proj.intro": "Har bir loyiha — galaktika yengidagi yulduz tizimi. Yaqinroq uchish uchun kartani bosing.",

      "sys.label": "Tizim",
      "sys.close": "Yopish",
      "sys.prev": "Oldingi",
      "sys.next": "Keyingi",
      "sys.stars": "Yulduzlar",
      "sys.updated": "Yangilangan",
      "sys.tag": "Toifa",

      "gx.mx.label": "05 · Yulduz turkumi",
      "gx.mx.sub": "Ko‘p uslublardan biri. Bitta standart.",
      "gx.mx.p1": "SHA — murosasiz muhandislik yondashuvi: poyga telemetriyasi, 3D koinot yoki minimal interfeys bo‘ladimi, aniqlik, tezlik va xarakter birinchi o‘rinda.",
      "gx.mx.p2": "Ushbu portfolio bir nechta vizual olamlarda mavjud — sarlavhadagi menyu orqali istalgan vaqtda uslubni almashtiring.",
      "gx.mx.caption": "SHA · Galaxy Edition",

      "gx.sig.label": "06 · Signal",
      "gx.sig.title": "Signal yuborish.",
      "gx.sig.intro": "Qiziqarli loyihalar, stajirovka va hamkorlikka ochiqman. Telegram yoki email orqali yozing.",
      "gx.form.title": "To‘g‘ridan-to‘g‘ri xabar",
      "gx.form.name": "Ism",
      "gx.form.contact": "Telegram yoki Email",
      "gx.form.message": "Xabar",
      "gx.form.send": "Signal yuborish",
      "gx.foot.credit": "Yaratuvchi",
    },
  });

  /* ------------------------------------------------ build skills */
  var skillsRoot = $("#galaxySkills");
  if (skillsRoot) {
    var skHtml = "";
    for (var sIdx = 0; sIdx < 10; sIdx++) {
      var num = (sIdx + 1 < 10 ? "0" : "") + (sIdx + 1);
      skHtml +=
        '<li class="skill" data-skill="' + sIdx + '" data-reveal>' +
          '<span class="skill__num">' + num + '</span>' +
          '<div>' +
            '<h3 class="skill__name" data-i18n="gx.skills.' + sIdx + '.name"></h3>' +
            '<p class="skill__text" data-i18n="gx.skills.' + sIdx + '.text"></p>' +
          '</div>' +
        '</li>';
    }
    skillsRoot.innerHTML = skHtml;
  }

  /* ------------------------------------------------ build projects & system panels */
  var projects = KIT.projects();
  var cardsRoot = $("#galaxyCards");
  var sysRoot = $("#galaxySystemItems");
  var arrowSvg = '<svg class="arrow" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8 8 2M3.5 2H8v4.5" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>';

  function renderProjects() {
    projects = KIT.projects();
    if (cardsRoot) {
      cardsRoot.innerHTML = projects.map(function (p, i) {
        var idx = (i + 1 < 10 ? "0" : "") + (i + 1);
        var stack = (p.lang || "").split("·").map(function (x) { return x.trim(); }).filter(Boolean);
        return (
          '<article class="card" data-project="' + i + '" data-title="' + KIT.esc(p.title) + '" data-reveal>' +
            '<header class="card__head">' +
              '<span class="card__idx">' + idx + '</span>' +
              '<h3 class="card__title">' +
                '<button class="card__open" type="button" data-open-project="' + i + '" aria-haspopup="dialog">' + KIT.esc(p.title) + '</button>' +
              '</h3>' +
              (p.stars != null && p.stars > 0 ? '<span class="card__stars">★ ' + p.stars + '</span>' : '') +
            '</header>' +
            '<p class="card__desc" data-proj-desc="' + i + '">' + KIT.esc(p.desc) + '</p>' +
            (stack.length ? '<ul class="card__stack">' + stack.map(function (st) { return '<li>' + KIT.esc(st) + '</li>'; }).join("") + '</ul>' : '') +
            '<footer class="card__foot">' +
              '<span><span data-i18n="projects.updated"></span> ' + (p.updated ? '<time data-proj-upd="' + i + '">' + KIT.esc(p.updated) + '</time>' : '—') + '</span>' +
              '<span class="card__links">' +
                (p.demo ? '<a href="' + KIT.esc(p.demo) + '" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span>' + arrowSvg + '</a>' : '') +
                '<a href="' + KIT.esc(p.code) + '" target="_blank" rel="noopener"><span data-i18n="projects.code"></span>' + arrowSvg + '</a>' +
              '</span>' +
            '</footer>' +
          '</article>'
        );
      }).join("");
    }

    if (sysRoot) {
      sysRoot.innerHTML = projects.map(function (p, i) {
        var idx = (i + 1 < 10 ? "0" : "") + (i + 1);
        var stack = (p.lang || "").split("·").map(function (x) { return x.trim(); }).filter(Boolean);
        return (
          '<article class="system__item" data-system="' + i + '" hidden>' +
            '<p class="label"><span data-i18n="sys.label"></span> ' + idx + '</p>' +
            '<h2 class="system__title">' + KIT.esc(p.title) + '</h2>' +
            '<p class="system__desc" data-sys-desc="' + i + '">' + KIT.esc(p.desc) + '</p>' +
            (stack.length ? '<ul class="card__stack">' + stack.map(function (st) { return '<li>' + KIT.esc(st) + '</li>'; }).join("") + '</ul>' : '') +
            '<dl class="system__stats">' +
              '<div><dt data-i18n="sys.tag"></dt><dd>' + KIT.esc(p.tag || "PROJECT") + '</dd></div>' +
              '<div><dt data-i18n="sys.stars"></dt><dd>' + (p.stars != null ? p.stars : 0) + '</dd></div>' +
              '<div><dt data-i18n="sys.updated"></dt><dd data-sys-upd="' + i + '">' + KIT.esc(p.updated || "—") + '</dd></div>' +
            '</dl>' +
            '<div class="system__links">' +
              '<a class="system__btn" href="' + KIT.esc(p.code) + '" target="_blank" rel="noopener"><span data-i18n="projects.code"></span>' + arrowSvg + '</a>' +
              (p.demo ? '<a class="system__btn" href="' + KIT.esc(p.demo) + '" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span>' + arrowSvg + '</a>' : '') +
            '</div>' +
          '</article>'
        );
      }).join("");
    }
  }
  renderProjects();

  KIT.onLang(function () {
    var list = KIT.projects();
    list.forEach(function (p, i) {
      var d1 = $('[data-proj-desc="' + i + '"]');
      var d2 = $('[data-sys-desc="' + i + '"]');
      var u1 = $('[data-proj-upd="' + i + '"]');
      var u2 = $('[data-sys-upd="' + i + '"]');
      if (d1) d1.textContent = p.desc;
      if (d2) d2.textContent = p.desc;
      if (u1 && p.updated) u1.textContent = p.updated;
      if (u2 && p.updated) u2.textContent = p.updated;
    });
    window.dispatchEvent(new CustomEvent("mx:lang"));
  });

  $$("[data-coding-years]").forEach(function (el) { el.textContent = String(years); });

  /* ------------------------------------------------ form via KIT */
  var form = $("#signal-form");
  var statusEl = form ? $(".signal-form__status", form) : null;
  KIT.bindForm(form, function (key, kind, withMail) {
    if (!statusEl) return;
    if (!key) { statusEl.textContent = ""; delete statusEl.dataset.state; return; }
    statusEl.dataset.state = kind === "ok" ? "ok" : kind === "busy" ? "wait" : "err";
    statusEl.innerHTML = KIT.t(key) + (withMail ? ' <a href="mailto:' + KIT.esc(KIT.links.email) + '" style="text-decoration:underline">' + KIT.esc(KIT.links.email) + "</a>" : "");
  });

  /* ------------------------------------------------ Kanatobi phone loop */
  if (!KIT.env.reduced) {
    var kanaList = [
      ["あ", "a", ["ka", "a", "sa", "ta"], 1],
      ["か", "ka", ["ka", "ki", "ku", "ke"], 0],
      ["さ", "sa", ["shi", "su", "sa", "so"], 2],
      ["た", "ta", ["chi", "tsu", "te", "ta"], 3],
      ["な", "na", ["ni", "na", "nu", "ne"], 1],
    ];
    var ki = 0;
    setInterval(function () {
      ki = (ki + 1) % kanaList.length;
      var item = kanaList[ki];
      var kEl = $("#gxKana");
      var rEl = $("#gxRomaji");
      var oEl = $("#gxOpts");
      if (kEl) kEl.textContent = item[0];
      if (rEl) rEl.textContent = item[1];
      if (oEl) {
        oEl.innerHTML = item[2].map(function (opt, idx) {
          return '<span' + (idx === item[3] ? ' class="is-right"' : '') + '>' + opt + '</span>';
        }).join("");
      }
    }, 2800);
  }

  /* ------------------------------------------------ bridge __mx & start KIT */
  window.__mx = {
    get lang() { return KIT.lang(); },
    setLang: function (l) { KIT.setLang(l); },
    years: years,
    t: function (k) { return KIT.t(k); },
  };
  KIT.start();

  /* ------------------------------------------------ boot 3D Galaxy Engine */
  var E = window.GALAXY_ENGINE;
  if (!E) return;

  var gsap = E.gsap;
  var ScrollTrigger = E.ScrollTrigger;
  var reduced = KIT.env.reduced;
  var mobile = matchMedia("(max-width: 899px)");

  var fb = $("#sceneFallback");
  if (fb && E.starfield) fb.style.backgroundImage = E.starfield();

  E.initCursor(reduced);

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  var sections = $$("[data-level]");
  var stops = [];
  function measure() {
    var vh = innerHeight;
    var m = mobile.matches;
    stops = sections.map(function (s) {
      var top = s.getBoundingClientRect().top + scrollY;
      var start = top;
      var end = top + s.offsetHeight - vh;
      if (end < start) start = end = (start + end) / 2;
      var d = s.dataset;
      return {
        start: Math.max(0, start),
        end: Math.max(0, end),
        level: Number(d.level != null ? d.level : 0),
        fx: m ? Number(d.fxM != null ? d.fxM : 0.5) : Number(d.fx != null ? d.fx : 0.5),
        fy: m ? Number(d.fyM != null ? d.fyM : 0.5) : Number(d.fy != null ? d.fy : 0.5),
      };
    });
  }
  function ease(x) { return x * x * (3 - 2 * x); }
  function sample(y) {
    var first = stops[0];
    if (!first) return { level: 0, fx: 0.5, fy: 0.5 };
    if (y <= first.end) return first;
    for (var i = 1; i < stops.length; i++) {
      var a = stops[i - 1], b = stops[i];
      if (y < b.start) {
        var k = ease(Math.min(1, Math.max(0, (y - a.end) / Math.max(1, b.start - a.end))));
        return {
          level: a.level + (b.level - a.level) * k,
          fx: a.fx + (b.fx - a.fx) * k,
          fy: a.fy + (b.fy - a.fy) * k,
        };
      }
      if (y <= b.end) return b;
    }
    return stops[stops.length - 1];
  }

  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  var sup = function (n) { return String(n).split("").map(function (c) { return SUP[+c]; }).join(""); };
  var readVal = $(".readout__val");
  var readName = $(".readout__name");
  var lastReadout = "";
  var ambient = new E.Ambient();

  function onFrame(p) {
    var e = 9 + 4 * Math.max(0, p);
    var n = Math.floor(e);
    var mant = Math.pow(10, e - n);
    if (mant >= 9.95) { mant = 1; n += 1; }
    var val = mant.toFixed(1) + " × 10" + sup(n);
    var k = Math.min(4, Math.max(0, Math.round(p)));
    var key = val + "|" + k + "|" + KIT.lang();
    if (key !== lastReadout) {
      lastReadout = key;
      if (readVal) readVal.textContent = val;
      if (readName) readName.textContent = KIT.t("rail.l" + k);
    }
    ambient.setScale(p);
  }
  window.addEventListener("mx:lang", function () { lastReadout = ""; onFrame(sample(scrollY).level); });

  var canvas = $("#scene");
  var low = mobile.matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  var scene = null;
  var three = !root.classList.contains("mx-lite");

  function initScene() {
    if (scene || !three) return;
    try {
      if (!canvas) throw new Error("no canvas");
      scene = E.createScene({
        canvas: canvas,
        labelRoot: $("#labels"),
        low: low,
        reduced: reduced,
        years: years,
        projects: $$("[data-project]").map(function (el) { return el.dataset.title || ""; }),
        onFrame: onFrame,
      });
    } catch (err) {
      root.classList.add("no-webgl");
      var tb = $("[data-three-btn]");
      if (tb) tb.setAttribute("hidden", "");
      return;
    }
    measure();
    var s = sample(scrollY);
    scene.jump(s.level, s.fx, s.fy);
    if (!root.classList.contains("mx-intro")) igniteStar(false);
  }

  measure();
  onFrame(sample(scrollY).level);

  var header = $(".header");
  var instant = /[?&]shot\b/.test(location.search);
  function onScroll() {
    var s = sample(scrollY);
    if (instant && scene) scene.jump(s.level, s.fx, s.fy);
    else if (scene) scene.setTarget(s.level, s.fx, s.fy);
    if (!scene || !three) onFrame(s.level);
    if (header) header.classList.toggle("is-scrolled", scrollY > 40);
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", function () { measure(); onScroll(); });
  if (typeof ResizeObserver !== "undefined" && $("main")) {
    new ResizeObserver(function () { measure(); onScroll(); }).observe($("main"));
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measure(); onScroll(); ScrollTrigger.refresh(); });
  }
  onScroll();

  addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !scene) return;
    scene.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  /* ------------------------------------------------ sound & 3D */
  var soundBtn = $("[data-sound-btn]");
  var threeBtn = $("[data-three-btn]");

  function setSound(on) {
    if (on) {
      return ambient.start().then(function () {
        if (soundBtn) soundBtn.setAttribute("aria-pressed", "true");
        root.classList.add("mx-sound");
        store.set("mx-sound", "1");
        return true;
      }).catch(function () {
        if (soundBtn) soundBtn.setAttribute("aria-pressed", "false");
        return false;
      });
    } else {
      ambient.stop();
      if (soundBtn) soundBtn.setAttribute("aria-pressed", "false");
      root.classList.remove("mx-sound");
      store.set("mx-sound", "0");
      return Promise.resolve(false);
    }
  }
  if (soundBtn) soundBtn.addEventListener("click", function () { setSound(!ambient.on); });
  document.addEventListener("visibilitychange", function () { ambient.visibility(document.hidden); });
  if (store.get("mx-sound") === "1") {
    var resumeSound = function () {
      removeEventListener("pointerdown", resumeSound);
      removeEventListener("keydown", resumeSound);
      if (!ambient.on) setSound(true);
    };
    addEventListener("pointerdown", resumeSound);
    addEventListener("keydown", resumeSound);
  }

  function setThree(on) {
    if (root.classList.contains("no-webgl")) return false;
    three = on;
    root.classList.toggle("mx-lite", !on);
    if (threeBtn) threeBtn.setAttribute("aria-pressed", String(on));
    store.set("mx-lite", on ? "0" : "1");
    if (on) {
      if (scene) scene.setEnabled(true);
      else initScene();
    } else if (scene) {
      scene.setEnabled(false);
    }
    onScroll();
    return on;
  }
  if (threeBtn) {
    threeBtn.setAttribute("aria-pressed", String(three));
    threeBtn.addEventListener("click", function () { setThree(!three); });
  }

  /* ------------------------------------------------ project systems */
  var system = $("#system");
  var systemItems = $$("[data-system]");
  var systemCount = $(".system__count");
  var current = null;
  var returnFocus = null;
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };

  function showSystem(i) {
    current = i;
    systemItems.forEach(function (el) { el.hidden = Number(el.dataset.system) !== i; });
    if (systemCount) systemCount.textContent = pad2(i + 1) + " / " + pad2(systemItems.length);
    var m = mobile.matches;
    if (scene) {
      scene.focusProject(i, m ? 0.5 : 0.3, m ? 0.24 : 0.5);
      scene.highlight("project", i);
    }
  }

  function openSystem(i) {
    if (!system || !systemItems.length) return;
    if (Math.abs(sample(scrollY).level - 3) > 0.05) {
      var pe = document.getElementById("projects");
      if (pe) pe.scrollIntoView({ behavior: "instant", block: "start" });
      onScroll();
    }
    returnFocus = document.activeElement;
    showSystem(i);
    system.hidden = false;
    root.classList.add("mx-system");
    requestAnimationFrame(function () { system.classList.add("is-open"); });
    ambient.whoosh(true);
    setTimeout(function () {
      var c = system.querySelector(".system__close");
      if (c) c.focus();
    }, 60);
  }

  function stepSystem(d) {
    if (current === null) return;
    var n = systemItems.length;
    showSystem((current + d + n) % n);
    ambient.whoosh(d > 0);
  }

  function closeSystem() {
    if (!system || current === null) return;
    current = null;
    system.classList.remove("is-open");
    root.classList.remove("mx-system");
    if (scene) {
      scene.focusProject(null);
      scene.highlight("project", null);
    }
    ambient.whoosh(false);
    setTimeout(function () { if (current === null) system.hidden = true; }, 600);
    if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    var el = e.target;
    if (!el || !el.closest) return;
    var opener = el.closest("[data-open-project]");
    if (opener) return openSystem(Number(opener.dataset.openProject));
    if (el.closest("[data-system-close]")) return closeSystem();
    var step = el.closest("[data-system-step]");
    if (step) return stepSystem(Number(step.dataset.systemStep));
    var card = el.closest(".card[data-project]");
    if (card && !el.closest("a, button")) openSystem(Number(card.dataset.project));
  });

  addEventListener("keydown", function (e) {
    if (current === null || root.classList.contains("mx-term")) return;
    if (e.key === "Escape") closeSystem();
    else if (e.key === "ArrowRight") stepSystem(1);
    else if (e.key === "ArrowLeft") stepSystem(-1);
  });

  /* ------------------------------------------------ terminal */
  E.initTerminal({
    t: function (k) { return KIT.t(k); },
    lang: function () { return KIT.lang(); },
    setLang: function (l) { KIT.setLang(l); },
    goto: function (id) {
      var target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    },
    sound: function (on) { return setSound(on == null ? !ambient.on : on); },
    three: function (on) { return setThree(on == null ? !three : on); },
    openProject: openSystem,
    projects: projects.map(function (p) { return { title: p.title, url: p.code, homepage: p.demo || "" }; }),
    links: [
      { label: "Telegram", href: KIT.links.telegram, text: "@shakhriyorabrorov" },
      { label: "Email", href: "mailto:" + KIT.links.email, text: KIT.links.email },
      { label: "GitHub", href: KIT.links.github, text: "Shaha01" },
      { label: "Instagram", href: KIT.links.instagram, text: "@shahriyor_abrorov" },
    ],
    years: years,
    since: CODING_SINCE,
  });

  function bindHighlight(selector, attr) {
    $$(selector).forEach(function (el) {
      var i = Number(el.dataset[attr]);
      var on = function () { if (scene) scene.highlight(attr, i); };
      var off = function () { if (scene) scene.highlight(attr, null); };
      el.addEventListener("pointerenter", on);
      el.addEventListener("pointerleave", off);
      el.addEventListener("focusin", on);
      el.addEventListener("focusout", off);
    });
  }
  bindHighlight("[data-skill]", "skill");
  bindHighlight("[data-project]", "project");

  /* ------------------------------------------------ star & hero */
  var ignited = false;
  function igniteStar(flash) {
    if (ignited || !scene) return;
    ignited = true;
    var u = scene.ignite;
    if (reduced) { u.value = 1; return; }
    gsap.timeline()
      .to(u, { value: flash ? 1.18 : 1.06, duration: flash ? 1 : 1.5, ease: "expo.out" })
      .to(u, { value: 1, duration: 1.2, ease: "sine.inOut" });
  }

  function splitChars(el) {
    var text = el.textContent || "";
    el.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement("span");
      s.className = "ch";
      s.textContent = text[i];
      el.appendChild(s);
    }
  }
  var nameEl = $(".hero__name");
  $$(".hero__name .line__inner").forEach(splitChars);

  var heroShown = false;
  function revealHero(delay) {
    if (heroShown) return;
    heroShown = true;
    var chars = $$(".hero__name .ch");
    if (nameEl) nameEl.style.visibility = "visible";
    if (reduced) {
      gsap.set("[data-hero]", { opacity: 1, y: 0 });
      return;
    }
    gsap.timeline({ delay: delay || 0 })
      .fromTo(chars, { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: "expo.out", stagger: 0.03 }, 0)
      .to("[data-hero]", { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.1 }, 0.4);
  }

  /* ------------------------------------------------ intro */
  var BOOT = [
    ["kernel " + years + ".0.0 · boot", "head"],
    ["[0.000] cpu0: shahriyor online", ""],
    ["[0.012] memory: 10 disciplines mapped", ""],
    ["[0.027] mount /dev/tsue-2025", "ok"],
    ["[0.041] modules: vue python threejs ai-ml kanatobi", ""],
    ["[0.058] link github.com/Shaha01", "ok"],
    ["[0.073] init galaxy", "final"],
  ];

  function playIntro() {
    var intro = $("#intro");
    var log = $("#intro-log");
    if (!intro || !log) return;
    store.set("mx-intro", "1");

    var step = 0.17;
    var tl = gsap.timeline({ onComplete: done });
    BOOT.forEach(function (pair, i) {
      tl.call(function () {
        var row = document.createElement("div");
        row.className = "intro__row" + (pair[1] ? " is-" + pair[1] : "");
        row.textContent = pair[0];
        if (pair[1] === "ok") row.insertAdjacentHTML("beforeend", "<b>ok</b>");
        if (pair[1] === "final") row.insertAdjacentHTML("beforeend", '<span class="intro__caret"></span>');
        log.appendChild(row);
        gsap.fromTo(row, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.24, ease: "none" });
      }, [], 0.3 + i * step);
    });
    tl.fromTo(".intro__bar i", { scaleX: 0 }, { scaleX: 1, duration: 0.4 + BOOT.length * step, ease: "power2.inOut" }, 0);
    tl.to(".intro__flash", { opacity: 1, scale: 1, duration: 0.5, ease: "expo.in" }, "+=0.3");
    tl.call(function () { igniteStar(true); revealHero(0.25); });
    tl.to(intro, { opacity: 0, duration: 1, ease: "power2.out" });

    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      igniteStar(true);
      revealHero(0);
      root.classList.remove("mx-intro");
      if (intro) intro.remove();
      removeEventListener("keydown", onKey);
      removeEventListener("wheel", skip);
      removeEventListener("touchstart", skip);
      measure();
      onScroll();
    }
    function skip() { tl.progress(1); }
    function onKey(e) {
      if (["Escape", "Enter", " ", "ArrowDown", "PageDown"].indexOf(e.key) > -1) skip();
    }
    var skipBtn = $("#intro-skip");
    if (skipBtn) skipBtn.addEventListener("click", skip);
    addEventListener("keydown", onKey);
    addEventListener("wheel", skip, { passive: true });
    addEventListener("touchstart", skip, { passive: true });
  }

  if (root.classList.contains("mx-intro") && !reduced) {
    playIntro();
    requestAnimationFrame(function () { setTimeout(initScene, 60); });
  } else {
    root.classList.remove("mx-intro");
    var introEl = $("#intro");
    if (introEl) introEl.remove();
    initScene();
    revealHero(0.15);
  }

  if (reduced) {
    gsap.set("[data-reveal]", { opacity: 1, y: 0 });
  } else {
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%",
      once: true,
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, overwrite: true });
      },
    });
  }
})();
