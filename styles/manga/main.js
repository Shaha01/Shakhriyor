/* ==========================================================
   SHA コミックス — manga style.
   Data: KIT (config.js, i18n.js, github.js). Motion: GSAP + ScrollTrigger + Lenis.
   Every sound is synthesized (sound.js) and starts only after the first click.
   ========================================================== */
(() => {
  "use strict";

  const K = window.KIT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const SFX = K.sfx;
  const reduced = K.env.reduced;
  const fine = K.env.finePointer;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const body = document.body;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickOne = (arr) => arr[(Math.random() * arr.length) | 0];
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  /* ---------------------------------------------------------
     Texts of this style
     --------------------------------------------------------- */
  K.addStrings({
    ru: {
      "m.cover.vol": "Том",
      "m.cover.band": "Глава 1. Full Stack-разработчик из TSUE",
      "m.cover.open": "Открыть том",
      "m.ch1": "Глава 1. Full Stack-разработчик из TSUE",
      "m.bubble": "Пишу на Vue и Three.js, изучаю AI и ML!|Kanatabi уже на закрытом тесте в Google Play!|За Red Bull и Макса — всегда!|После кода — CS2, шахматы и аниме.",
      "m.bubble.more": "Следующая реплика",
      "m.read": "Читать проекты",
      "m.country": "Узбекистан",
      "m.chapter": "Глава",
      "m.who": "Кто он такой",
      "m.final": "Последняя глава",
      "m.next": "Продолжение следует",
    },
    en: {
      "m.cover.vol": "Vol.",
      "m.cover.band": "Chapter 1. A Full Stack developer from TSUE",
      "m.cover.open": "Open the volume",
      "m.ch1": "Chapter 1. A Full Stack developer from TSUE",
      "m.bubble": "I write Vue and Three.js and I'm learning AI and ML!|Kanatabi is already in closed testing on Google Play!|Red Bull and Max, always!|After code: CS2, chess and anime.",
      "m.bubble.more": "Next line",
      "m.read": "Read the projects",
      "m.country": "Uzbekistan",
      "m.chapter": "Chapter",
      "m.who": "Who is he",
      "m.final": "Final chapter",
      "m.next": "To be continued",
    },
    uz: {
      "m.cover.vol": "Tom",
      "m.cover.band": "1-bob. TSUE'dan Full Stack dasturchi",
      "m.cover.open": "Tomni ochish",
      "m.ch1": "1-bob. TSUE'dan Full Stack dasturchi",
      "m.bubble": "Vue va Three.js'da yozaman, AI va ML o'rganyapman!|Kanatabi Google Play'da yopiq testda!|Red Bull va Maks — doim!|Koddan keyin: CS2, shaxmat va anime.",
      "m.bubble.more": "Keyingi gap",
      "m.read": "Loyihalarni o'qish",
      "m.country": "O'zbekiston",
      "m.chapter": "Bob",
      "m.who": "U kim",
      "m.final": "So'nggi bob",
      "m.next": "Davomi bor",
    },
  });

  // "32 репозитория", "31 репозиторий", "35 репозиториев"
  function repos(n, publicWord) {
    const l = K.lang();
    if (l === "en") return `${n} ${publicWord ? "public " : ""}repositories`;
    if (l === "uz") return `${n} ta ${publicWord ? "ochiq " : ""}repozitoriy`;
    const m10 = n % 10, m100 = n % 100;
    const one = m10 === 1 && m100 !== 11, few = m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14);
    if (publicWord) return `${n} ${one ? "публичный репозиторий" : few ? "публичных репозитория" : "публичных репозиториев"}`;
    return `${n} ${one ? "репозиторий" : few ? "репозитория" : "репозиториев"}`;
  }

  /* ---------------------------------------------------------
     Sounds: paper, ink and impact
     --------------------------------------------------------- */
  if (SFX.register && SFX.lib) {
    const { tone, noise } = SFX.lib;
    SFX.register("m-flip", () => {
      for (let i = 0; i < 6; i++) noise({ t: i * 0.034, dur: 0.05, vol: 0.1 * (1 - i / 7), type: "bandpass", f: 1100 + i * 320, q: 0.9 });
      noise({ t: 0.05, dur: 0.38, vol: 0.09, type: "bandpass", f: 2200, f2: 700, q: 0.7, a: 0.03, rel: 0.25 });
      noise({ t: 0.33, dur: 0.07, vol: 0.12, type: "highpass", f: 2800 });
    });
    SFX.register("m-don", () => {
      tone({ f: 95, f2: 42, type: "sine", dur: 0.5, vol: 0.5, rel: 0.4 });
      tone({ f: 190, f2: 80, type: "triangle", dur: 0.2, vol: 0.14 });
      noise({ dur: 0.14, vol: 0.28, type: "lowpass", f: 700, f2: 200 });
    });
    SFX.register("m-hit", () => {
      tone({ f: 120, f2: 48, type: "sine", dur: 0.35, vol: 0.38, rel: 0.3 });
      noise({ dur: 0.22, vol: 0.12, type: "highpass", f: 3200, rel: 0.18 });
      noise({ dur: 0.1, vol: 0.22, type: "lowpass", f: 900 });
    });
    SFX.register("m-pop", () => {
      tone({ f: 420 + Math.random() * 120, f2: 980, type: "sine", dur: 0.09, vol: 0.16 });
      noise({ dur: 0.02, vol: 0.05, type: "highpass", f: 5000 });
    });
    SFX.register("m-type", () => {
      noise({ dur: 0.018, vol: 0.05, type: "bandpass", f: 3000 + Math.random() * 1500, q: 6, rel: 0.012 });
      tone({ f: 1300 + Math.random() * 500, type: "square", dur: 0.016, vol: 0.012, lp: 3000, rel: 0.01 });
    });
    SFX.register("m-stamp", () => {
      tone({ f: 72, f2: 34, type: "sine", dur: 0.3, vol: 0.5, rel: 0.25 });
      noise({ dur: 0.18, vol: 0.32, type: "lowpass", f: 900, f2: 200 });
      noise({ t: 0.025, dur: 0.07, vol: 0.12, type: "bandpass", f: 2400, q: 1.3 });
    });
    SFX.register("m-brush", () => {
      noise({ dur: 0.32, vol: 0.12, type: "bandpass", f: 600, f2: 2600, q: 1.4, a: 0.06, rel: 0.2 });
    });
    SFX.register("m-ding", () => {
      tone({ f: 880, type: "triangle", dur: 0.08, vol: 0.05 });
      tone({ f: 1320, type: "triangle", t: 0.07, dur: 0.12, vol: 0.045 });
    });
    SFX.register("deny", () => {
      tone({ f: 160, type: "square", dur: 0.1, vol: 0.06, lp: 900 });
      tone({ f: 120, type: "square", t: 0.12, dur: 0.14, vol: 0.06, lp: 900 });
    });
    // the mangaka at work: quiet room tone and a pen scratching now and then
    SFX.ambient((ctx, out) => {
      const buf = SFX.lib.noiseBuffer();
      const room = ctx.createBufferSource();
      room.buffer = buf; room.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 360;
      const g = ctx.createGain(); g.gain.value = 0.03;
      room.connect(lp).connect(g).connect(out); room.start();
      let timer = 0;
      const scratch = () => {
        const t0 = ctx.currentTime + 0.02, n = 2 + ((Math.random() * 4) | 0);
        for (let i = 0; i < n; i++) {
          const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gg = ctx.createGain();
          s.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 2400 + Math.random() * 2600; bp.Q.value = 3;
          const st = t0 + i * rnd(0.08, 0.17), d = rnd(0.05, 0.16);
          gg.gain.setValueAtTime(0.0001, st);
          gg.gain.exponentialRampToValueAtTime(rnd(0.012, 0.03), st + 0.015);
          gg.gain.exponentialRampToValueAtTime(0.0001, st + d);
          s.connect(bp).connect(gg).connect(out);
          s.start(st, Math.random() * 0.5); s.stop(st + d + 0.02);
        }
        timer = setTimeout(scratch, rnd(1800, 6000));
      };
      timer = setTimeout(scratch, 1500);
      return { stop() { clearTimeout(timer); try { room.stop(); } catch (e) { /* ignore */ } } };
    });
  }
  let lastHit = 0;
  const hitSound = () => { const n = performance.now(); if (n - lastHit > 260) { lastHit = n; SFX.play("m-hit"); } };

  /* ---------------------------------------------------------
     Projects: one manga panel each
     --------------------------------------------------------- */
  const SOUNDWORDS = ["パシャ", "ギュイン", "カコン", "ザーッ", "ブォン", "キラッ"];
  const grid = $("#pgrid");
  const esc = K.esc;
  function meta(p) { return p.updated ? `${K.t("projects.updated")} ${p.updated}` : ""; }
  function buildProjects() {
    const list = K.projects();
    grid.innerHTML = list.map((p, i) => `
      <article class="panel pj" data-panel data-i="${i}">
        <i class="ink"></i>
        <div class="panel__in">
          <a class="pj__media" href="${esc(p.demo || p.code)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
            <img class="pj__bw" src="${esc(p.preview)}" alt="" loading="lazy" decoding="async">
            <i class="pj__dots"></i>
            <img class="pj__color" src="${esc(p.preview)}" alt="" loading="lazy" decoding="async">
            <i class="speedlines"></i>
            <b class="pj__sfx">${SOUNDWORDS[i % SOUNDWORDS.length]}</b>
          </a>
          <div class="pj__body">
            <div class="pj__top"><h3 class="pj__title">${esc(p.title)}</h3><span class="pj__lang">${esc(p.lang)}</span></div>
            <p class="pj__desc" data-f="desc">${esc(p.desc)}</p>
            <div class="pj__foot">
              <div class="pj__links">
                ${p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener" data-f="demo">${K.t("projects.demo")} ↗</a>` : ""}
                <a href="${esc(p.code)}" target="_blank" rel="noopener" data-f="code">${K.t("projects.code")} ↗</a>
              </div>
              <span class="pj__meta" data-f="meta">${esc(meta(p))}</span>
            </div>
          </div>
        </div>
      </article>`).join("") + `
      <a class="panel pj pj--more" data-panel href="${esc(K.links.github)}" target="_blank" rel="noopener">
        <i class="ink"></i>
        <span class="panel__in">
          <b class="more__jp" aria-hidden="true"><span>つ</span><span>づ</span><span>く</span></b>
          <span class="more__text" data-f="more"></span>
        </span>
      </a>`;
    updateProjects();
    $$(".pj__media", grid).forEach((m) => {
      const pj = m.closest(".pj");
      m.addEventListener("pointermove", (e) => {
        const r = m.getBoundingClientRect();
        pj.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        pj.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      });
      m.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") SFX.play("m-brush"); });
      // touch: the first tap colors the panel, the second one opens the project
      m.addEventListener("click", (e) => {
        if (fine || pj.classList.contains("is-color")) return;
        e.preventDefault();
        pj.classList.add("is-color");
        SFX.play("m-brush");
      });
    });
  }
  function updateProjects() {
    const list = K.projects();
    $$(".pj[data-i]", grid).forEach((el) => {
      const p = list[+el.dataset.i];
      $("[data-f=desc]", el).textContent = p.desc;
      $("[data-f=meta]", el).textContent = meta(p);
      const d = $("[data-f=demo]", el); if (d) d.textContent = `${K.t("projects.demo")} ↗`;
      $("[data-f=code]", el).textContent = `${K.t("projects.code")} ↗`;
    });
    const n = K.repoCount();
    $("[data-f=more]", grid).innerHTML = n ? `<b>${n}</b>${esc(repos(n, true).replace(/^\d+\s/, ""))} — GitHub ↗` : "GitHub ↗";
    const rl = $("#repoLine");
    if (rl && n) rl.textContent = repos(n, false);
  }

  /* ---------------------------------------------------------
     Kanatabi: falling kana and a flash card
     --------------------------------------------------------- */
  const KANA = [["あ", "a"], ["か", "ka"], ["さ", "sa"], ["た", "ta"], ["な", "na"], ["ひ", "hi"], ["み", "mi"], ["よ", "yo"], ["る", "ru"], ["ん", "n"], ["カ", "ka"], ["タ", "ta"], ["ビ", "bi"], ["ロ", "ro"], ["ネ", "ne"]];
  const rain = $("#kanaRain");
  if (rain && !reduced) {
    for (let i = 0; i < 18; i++) {
      const s = document.createElement("span");
      s.textContent = pickOne(KANA)[0];
      s.style.left = `${rnd(0, 94)}%`;
      s.style.fontSize = `${rnd(18, 46) | 0}px`;
      s.style.animationDuration = `${rnd(7, 15)}s`;
      s.style.animationDelay = `${-rnd(0, 15)}s`;
      s.style.setProperty("--r", `${rnd(-60, 60) | 0}deg`);
      s.style.opacity = rnd(0.35, 1).toFixed(2);
      rain.appendChild(s);
    }
  }
  let kanaIdx = 0, phoneVisible = false;
  function nextKana() {
    if (!phoneVisible || document.hidden) return;
    kanaIdx = (kanaIdx + 1) % KANA.length;
    const [k, r] = KANA[kanaIdx];
    const pool = KANA.map((x) => x[1]).filter((x) => x !== r);
    const opts = [r];
    while (opts.length < 4) { const c = pickOne(pool); if (!opts.includes(c)) opts.push(c); }
    opts.sort(() => Math.random() - 0.5);
    const apply = () => {
      $("#flashKana").textContent = k;
      $("#flashRomaji").textContent = r;
      $("#flashOpts").innerHTML = opts.map((o) => `<span class="${o === r ? "is-right" : ""}">${o}</span>`).join("");
      $(".phone__bar i").style.width = `${20 + ((kanaIdx * 37) % 75)}%`;
      setTimeout(() => { const ok = $("#flashOpts .is-right"); if (ok) ok.classList.add("is-show"); SFX.play("m-ding"); }, 900);
    };
    if (hasGSAP && !reduced) {
      gsap.timeline()
        .to("#flash", { rotateY: 90, duration: 0.22, ease: "power2.in", onComplete: apply })
        .to("#flash", { rotateY: 0, duration: 0.45, ease: "back.out(2)" });
    } else apply();
  }
  setInterval(nextKana, 2800);

  /* ---------------------------------------------------------
     Hero: letters, speech bubble, photo parallax
     --------------------------------------------------------- */
  $$(".hero-name__l").forEach((line) => {
    line.innerHTML = [...line.textContent].map((c) => `<span class="ch">${c}</span>`).join("");
  });
  const bubble = $("#bubble"), bubbleText = $("#bubbleText");
  let bi = 0, typing = 0, bubbleTouched = false, bubbleAuto = 0;
  const lines = () => K.t("m.bubble").split("|");
  function say(text, withSound) {
    clearInterval(typing);
    bubble.classList.remove("is-done");
    if (reduced) { bubbleText.textContent = text; bubble.classList.add("is-done"); return; }
    let k = 0;
    bubbleText.textContent = "";
    typing = setInterval(() => {
      k++;
      bubbleText.textContent = text.slice(0, k);
      if (withSound && k % 2 === 0) SFX.play("m-type");
      if (k >= text.length) { clearInterval(typing); bubble.classList.add("is-done"); }
    }, 32);
  }
  bubble.dataset.sfx = "none";
  bubble.addEventListener("click", () => {
    bubbleTouched = true;
    bi = (bi + 1) % lines().length;
    SFX.play("m-pop");
    if (hasGSAP && !reduced) gsap.fromTo(bubble, { scale: 0.86, rotate: -3 }, { scale: 1, rotate: 0, duration: 0.5, ease: "elastic.out(1.1, .45)" });
    say(lines()[bi], true);
  });
  function autoBubble() {
    clearInterval(bubbleAuto);
    bubbleAuto = setInterval(() => {
      if (bubbleTouched || document.hidden || scrollY > innerHeight) return;
      bi = (bi + 1) % lines().length;
      say(lines()[bi], false);
    }, 7000);
  }

  /* ---------------------------------------------------------
     Language
     --------------------------------------------------------- */
  buildProjects();
  K.onLang(() => {
    updateProjects();
    say(lines()[bi % lines().length], false);
  });
  K.start();
  K.bindForm($("#msgForm"), (key, kind, mail) => {
    const st = $("#msgStatus");
    st.className = "msg__status" + (kind === "err" ? " is-err" : kind === "ok" ? " is-ok" : "");
    st.textContent = key ? K.t(key) : "";
    if (mail) {
      const a = document.createElement("a");
      a.href = `mailto:${K.links.email}`; a.textContent = K.links.email;
      st.append(" ", a);
    }
    if (kind === "ok") {
      const b = $(".msg__send").getBoundingClientRect();
      pop(b.left + b.width / 2, b.top, "ドン!", true);
      SFX.play("m-don");
    }
  });

  /* ---------------------------------------------------------
     Click anywhere: a sound word pops out of the page
     --------------------------------------------------------- */
  const WORDS = ["ドン", "バン", "パン", "ドキッ", "シュッ", "ズン", "ピタッ", "ガッ"];
  const sfxLayer = $("#sfxLayer");
  function pop(x, y, word, big) {
    if (reduced || !sfxLayer) return;
    const el = document.createElement("span");
    el.className = "pop" + (Math.random() < 0.3 && !big ? " pop--ink" : "");
    el.textContent = word || pickOne(WORDS);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (big) el.style.fontSize = "64px";
    sfxLayer.appendChild(el);
    const r = rnd(-22, 22);
    const a = el.animate([
      { transform: `translate(-50%, -50%) scale(.2) rotate(${r - 20}deg)`, opacity: 0 },
      { transform: `translate(-50%, -50%) scale(1.25) rotate(${r}deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(-50%, -50%) scale(1) rotate(${r}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(-50%, -110%) scale(.95) rotate(${r + 6}deg)`, opacity: 0 },
    ], { duration: 900, easing: "cubic-bezier(.22,1,.36,1)" });
    a.onfinish = () => el.remove();
  }
  document.addEventListener("pointerdown", (e) => {
    if (body.classList.contains("is-cover") || e.target.closest(".sw, .sw-hint, input, textarea, label, .langs")) return;
    if (e.button !== 0) return;
    pop(e.clientX, e.clientY);
    if (!e.target.closest("a, button")) SFX.play("m-pop");
  });

  /* ---------------------------------------------------------
     Ink cursor with a brush trail (mouse only)
     --------------------------------------------------------- */
  if (fine && !reduced) {
    document.documentElement.classList.add("fx");
    const cur = $("#inkCursor"), cv = $("#inkTrail"), cx = cv.getContext("2d");
    let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    let x = -100, y = -100, px = -100, py = -100, raf = 0, idle = 0;
    const loop = () => {
      cx.globalCompositeOperation = "destination-out";
      cx.fillStyle = "rgba(0,0,0,.14)";
      cx.fillRect(0, 0, W, H);
      cx.globalCompositeOperation = "source-over";
      const d = Math.hypot(x - px, y - py);
      if (d > 0.5) {
        cx.strokeStyle = "#fff";
        cx.lineCap = "round";
        cx.lineWidth = Math.max(1.2, 7 - d * 0.12);   // a fast stroke gets thin, like a brush
        cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x, y); cx.stroke();
        idle = 0;
      } else idle++;
      px = x; py = y;
      cur.style.transform = `translate(${x}px, ${y}px)`;
      raf = idle > 40 ? 0 : requestAnimationFrame(loop);
    };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      if (px < 0) { px = x; py = y; }
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("pointerover", (e) => cur.classList.toggle("is-hover", !!e.target.closest("a, button, .pj, .bubble, input, textarea")));
    addEventListener("pointerdown", () => cur.classList.add("is-down"));
    addEventListener("pointerup", () => cur.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => { x = y = px = py = -100; });
  }

  /* ---------------------------------------------------------
     No GSAP: show everything
     --------------------------------------------------------- */
  if (!hasGSAP) {
    $("#cover") && $("#cover").remove();
    body.classList.remove("is-cover");
    $$("[data-panel]").forEach((p) => p.classList.add("is-in"));
    say(lines()[0], false);
    phoneVisible = true;
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------
     Smooth scroll
     --------------------------------------------------------- */
  let lenis = null;
  if (typeof window.Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.addEventListener("sha:modal", (e) => { if (lenis) (e.detail ? lenis.stop() : lenis.start()); });
  const navH = () => $("#nav").offsetHeight;
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const target = id === "#top" ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -navH() - 14, duration: 1.4 });
    else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + scrollY - navH() - 14, behavior: reduced ? "auto" : "smooth" });
  }));

  /* speed lines at the screen edges while scrolling fast; the nav hides on the way down */
  const rush = $("#rush"), nav = $("#nav");
  let lastY = 0, rushV = 0;
  const onScroll = (y, v) => {
    if (!reduced) {
      rushV += (Math.min(1, Math.abs(v) / 55) - rushV) * 0.3;
      rush.style.opacity = rushV.toFixed(3);
    }
    nav.classList.toggle("is-hidden", y > 300 && y > lastY + 2);
    lastY = y;
  };
  if (lenis) lenis.on("scroll", (e) => onScroll(e.scroll, e.velocity));
  else addEventListener("scroll", () => onScroll(scrollY, 0), { passive: true });
  gsap.ticker.add(() => { if (rushV > 0.01 && lenis && Math.abs(lenis.velocity) < 0.5) { rushV *= 0.9; rush.style.opacity = rushV.toFixed(3); } });

  /* ---------------------------------------------------------
     Panels: frame draws in as it enters, projects hit the page
     --------------------------------------------------------- */
  function initScroll() {
    ScrollTrigger.batch("[data-panel]:not(.ch1 [data-panel])", {
      start: "top 88%", once: true,
      onEnter: (batch) => batch.forEach((el, i) => setTimeout(() => {
        el.classList.add("is-in");
        if (el.classList.contains("pj") && !reduced) {
          setTimeout(() => {
            el.classList.add("is-hit");
            hitSound();
            const r = el.getBoundingClientRect();
            if (r.top < innerHeight && r.bottom > 0) pop(r.left + r.width * rnd(0.3, 0.7), r.top + Math.min(r.height * 0.35, 160), pickOne(["ドン", "バン", "ズン"]), true);
            setTimeout(() => el.classList.remove("is-hit"), 500);
          }, 650);
        }
      }, i * 140)),
    });

    // chapter cards turn like a page
    $$(".chap").forEach((ch) => {
      const card = $(".chap__card", ch), title = $(".chap__title", ch), no = $(".chap__no", ch);
      if (!reduced) {
        gsap.set(card, { rotateY: -80, opacity: 0.2 });
        ScrollTrigger.create({
          trigger: ch, start: "top 82%", once: true,
          onEnter: () => {
            SFX.play("m-flip");
            gsap.to(card, { rotateY: 0, opacity: 1, duration: 1.05, ease: "power3.out" });
            gsap.fromTo(title, { scale: 1.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, delay: 0.45, ease: "back.out(2.2)", onStart: () => setTimeout(() => SFX.play("m-don"), 120) });
          },
        });
        gsap.fromTo(no, { xPercent: -38 }, { xPercent: -62, ease: "none", scrollTrigger: { trigger: ch, start: "top bottom", end: "bottom top", scrub: true } });
      }
    });

    // Kanatabi stamp + phone
    ScrollTrigger.create({ trigger: ".p-phone", start: "top 85%", end: "bottom 10%", onToggle: (s) => { phoneVisible = s.isActive; } });
    if (!reduced) {
      gsap.set("#hanko", { opacity: 0 });
      ScrollTrigger.create({
        trigger: "#hanko", start: "top 85%", once: true,
        onEnter: () => gsap.fromTo("#hanko", { scale: 2.8, opacity: 0, rotate: -50 }, {
          scale: 1, opacity: 0.92, rotate: -14, duration: 0.42, delay: 0.9, ease: "power4.in",
          onComplete: () => { SFX.play("m-stamp"); gsap.fromTo(".p-app", { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1.2, .3)" }); },
        }),
      });
      gsap.fromTo(".phone", { y: 50, rotate: 4 }, { y: -30, rotate: -3, ease: "none", scrollTrigger: { trigger: ".app", start: "top bottom", end: "bottom top", scrub: true } });
    }

    // about: callout lines draw, labels pop, narration boxes slide in from both sides
    if (!reduced) {
      const paths = $$(".callouts path");
      paths.forEach((p) => { p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; p.style.strokeDashoffset = "1"; });
      gsap.set(".callout", { scale: 0, opacity: 0 });
      ScrollTrigger.create({
        trigger: ".p-hero", start: "top 70%", once: true,
        onEnter: () => {
          gsap.fromTo(".p-hero__img", { filter: "grayscale(1) contrast(3.2) brightness(1.5)" }, { filter: "grayscale(1) contrast(1.55) brightness(1.08)", duration: 1.6, delay: 0.5, ease: "power2.out" });
          gsap.to(paths, { strokeDashoffset: 0, duration: 0.5, stagger: 0.18, delay: 0.9, ease: "power2.out" });
          gsap.to(".callout", { scale: 1, opacity: 1, duration: 0.5, stagger: 0.18, delay: 1.2, ease: "back.out(2.4)", onStart: () => SFX.play("m-pop") });
        },
      });
      $$(".about__text .narr").forEach((n, i) => gsap.from(n, { x: i % 2 ? 70 : -70, rotate: i % 2 ? 2 : -2, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: n, start: "top 90%", once: true } }));
      gsap.from(".about__name", { y: 60, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".about__name", start: "top 90%", once: true } });
      gsap.from(".about__name rt", { letterSpacing: "1.4em", opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".about__name", start: "top 90%", once: true } });

      // contact: the eyes open like a letterbox, the glint flashes
      gsap.fromTo(".p-eyes img", { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".p-eyes", start: "top bottom", end: "bottom top", scrub: true } });
      ScrollTrigger.create({
        trigger: ".p-eyes", start: "top 75%", once: true,
        onEnter: () => {
          gsap.fromTo(".p-eyes .panel__in", { clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0% 0 0% 0)", duration: 0.9, delay: 0.35, ease: "expo.inOut" });
          gsap.fromTo(".sfx-word--glint", { scale: 0, rotate: -40 }, { scale: 1, rotate: -6, duration: 0.5, delay: 1.1, ease: "back.out(3)", onStart: () => SFX.play("m-brush") });
        },
      });
      gsap.from(".say", { scale: 0.7, opacity: 0, duration: 0.8, ease: "back.out(1.8)", scrollTrigger: { trigger: ".p-say", start: "top 80%", once: true } });
      gsap.from(".end__jp", { scale: 2.4, opacity: 0, rotate: -12, duration: 0.7, ease: "power4.in", scrollTrigger: { trigger: ".p-end", start: "top 80%", once: true, onEnter: () => setTimeout(() => SFX.play("m-stamp"), 650) } });
      gsap.fromTo(".p-photo__img img", { yPercent: 0 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".ch1", start: "top top", end: "bottom top", scrub: true } });
    }

    // page counter + active nav link
    const pageNo = $("#pageNo b");
    const parts = [[".ch1", 1, null], ["#projects", 2, "#projects"], ["#app", 3, "#app"], ["#about", 4, "#about"], ["#contact", 5, "#contact"]];
    let curPage = 1;
    parts.forEach(([sel, n, link]) => ScrollTrigger.create({
      trigger: sel, start: "top 55%", end: "bottom 55%",
      onToggle: (s) => {
        const a = link && $(`.nav__links a[href="${link}"]`);
        if (a) a.classList.toggle("is-active", s.isActive);
        if (!s.isActive || n === curPage) return;
        curPage = n;
        if (reduced) { pageNo.textContent = n; return; }
        gsap.timeline()
          .to(pageNo, { rotateX: 90, duration: 0.15, ease: "power2.in", onComplete: () => { pageNo.textContent = n; } })
          .to(pageNo, { rotateX: 0, duration: 0.35, ease: "back.out(2.5)" });
      },
    }));
  }

  /* ---------------------------------------------------------
     First screen
     --------------------------------------------------------- */
  function intro() {
    const panels = $$(".ch1 [data-panel]");
    panels.forEach((p, i) => setTimeout(() => p.classList.add("is-in"), i * 160));
    if (reduced) { say(lines()[0], false); autoBubble(); return; }
    const chars = $$(".hero-name .ch");
    gsap.from(chars, {
      scale: 2.6, opacity: 0, rotate: () => rnd(-25, 25), y: () => rnd(-30, 30),
      duration: 0.5, stagger: 0.04, delay: 0.75, ease: "back.out(2.2)",
      onComplete: () => {
        SFX.play("m-don");
        gsap.fromTo(".p-name", { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1.3, .3)" });
      },
    });
    gsap.from(".menace span", { scale: 0, opacity: 0, rotate: 30, duration: 0.45, stagger: 0.1, delay: 1.3, ease: "back.out(3)" });
    gsap.from(".p-photo__img img", { scale: 1.45, duration: 2.2, delay: 0.3, ease: "expo.out" });
    gsap.from(".bubble", { scale: 0, rotate: -12, duration: 0.7, delay: 1.25, ease: "elastic.out(1, .5)", onStart: () => SFX.play("m-pop") });
    gsap.from(".ctas .btn, .narr--facts", { y: 24, opacity: 0, duration: 0.6, stagger: 0.08, delay: 1.45, ease: "expo.out" });
    setTimeout(() => { say(lines()[0], true); autoBubble(); }, 1550);

    // photo follows the pointer a little
    if (fine) {
      const hero = $(".ch1");
      hero.addEventListener("pointermove", (e) => {
        const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
        gsap.to(".p-photo__img", { x: dx * -18, y: dy * -12, duration: 0.8, ease: "power3.out" });
        gsap.to(".menace", { x: dx * 12, y: dy * 8, duration: 0.8, ease: "power3.out" });
        gsap.to(".p-photo .speedlines", { "--sx": `${62 + dx * 10}%`, "--sy": `${45 + dy * 10}%`, duration: 0.8 });
      });
    }
  }

  /* ---------------------------------------------------------
     Cover: volume 1. The first click also unlocks sound.
     --------------------------------------------------------- */
  function cover() {
    const el = $("#cover");
    const done = () => {
      if (el) el.remove();
      body.classList.remove("is-cover");
      if (lenis) lenis.start();
      intro();
      initScroll();
      ScrollTrigger.refresh();
    };
    if (!el || session.get("mangaCover")) return done();
    if (lenis) lenis.stop();
    const gate = SFX.supported;
    let opened = false;
    const open = (withSound) => {
      if (opened) return;
      opened = true;
      session.set("mangaCover", "1");
      if (withSound !== undefined) SFX.setEnabled(withSound);
      setTimeout(() => SFX.play("m-flip"), 30);
      if (reduced) { gsap.to(el, { opacity: 0, duration: 0.3, onComplete: done }); return; }
      gsap.timeline({ onComplete: done })
        .to(".cover__page", { rotateY: -112, duration: 1.15, ease: "power2.inOut" }, 0)
        .to(".cover__shade", { opacity: 1, duration: 0.6 }, 0)
        .to(el, { backgroundColor: "rgba(43,43,43,0)", duration: 0.4 }, 0.7);
    };
    gsap.from(".cover__title > *", { y: 80, opacity: 0, duration: 1, stagger: 0.12, ease: "expo.out", delay: 0.2 });
    gsap.from(".cover__vol, .cover__author, .cover__band", { x: -40, opacity: 0, duration: 0.8, stagger: 0.1, ease: "expo.out", delay: 0.45 });
    if (gate) {
      el.classList.add("has-gate");
      el.removeAttribute("aria-hidden");
      el.setAttribute("role", "dialog");
      gsap.from(".cover__gate > *", { y: 20, opacity: 0, duration: 0.6, stagger: 0.08, delay: 0.8, ease: "expo.out" });
      $("#coverGo").addEventListener("click", (e) => { e.stopPropagation(); open(true); });
      $("#coverMute").addEventListener("click", (e) => { e.stopPropagation(); open(false); });
      $("#coverGo").focus({ preventScroll: true });
    } else setTimeout(() => open(), 1600);
    el.addEventListener("click", () => open());
    addEventListener("keydown", function onKey(e) {
      if (opened) return removeEventListener("keydown", onKey);
      if (e.key === "Escape") { e.preventDefault(); open(false); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(true); }
    });
  }

  cover();
  addEventListener("load", () => ScrollTrigger.refresh());
})();
