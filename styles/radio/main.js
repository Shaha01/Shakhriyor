/* ==========================================================
   SHA-2007 FM — radio style.
   Data: KIT (config.js, i18n.js, github.js). Motion: GSAP + ScrollTrigger + Lenis.
   The nav is a tuning dial: scrolling moves the needle from station to station.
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
  const esc = K.esc;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
  const pickOne = (arr) => arr[(Math.random() * arr.length) | 0];
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };
  const FMIN = 87.5, FMAX = 108.5;
  const fx = (f) => (f - FMIN) / (FMAX - FMIN);

  /* ---------------------------------------------------------
     Texts of this style
     --------------------------------------------------------- */
  K.addStrings({
    ru: {
      "r.power": "Включить радио",
      "r.powerMute": "Без звука",
      "r.st.air": "Эфир",
      "r.st.host": "Ведущий",
      "r.onair": "В эфире",
      "r.rds": "Пишу на Vue и Three.js, изучаю AI и ML|Kanatobi уже на закрытом тесте в Google Play|За Red Bull и Макса — всегда|После кода: CS2, шахматы и аниме",
      "r.rdsNext": "Следующая строка",
      "r.listen": "Слушать проекты",
      "r.country": "Узбекистан",
      "r.tuneHint": "Крути ручку или скролль: у каждого проекта своя частота.",
      "r.tuneHintTouch": "Крути ручку или листай картинку: у каждого проекта своя частота.",
      "r.noSignal": "Поиск станции",
      "r.prev": "Предыдущая станция",
      "r.next": "Следующая станция",
      "r.scan": "Скан",
      "r.knob": "Ручка настройки: выбор проекта",
      "r.test": "Тестовый эфир",
      "r.host": "Ведущий эфира",
      "r.call": "Звонок в студию",
      "r.presets": "Быстрый набор",
      "r.cv": "Резюме",
      "r.nextShow": "Следующая передача",
    },
    en: {
      "r.power": "Turn the radio on",
      "r.powerMute": "Without sound",
      "r.st.air": "On air",
      "r.st.host": "Host",
      "r.onair": "On air",
      "r.rds": "I write Vue and Three.js and I'm learning AI and ML|Kanatobi is already in closed testing on Google Play|Red Bull and Max, always|After code: CS2, chess and anime",
      "r.rdsNext": "Next line",
      "r.listen": "Tune in to the projects",
      "r.country": "Uzbekistan",
      "r.tuneHint": "Turn the knob or scroll: every project has its own frequency.",
      "r.tuneHintTouch": "Turn the knob or swipe the picture: every project has its own frequency.",
      "r.noSignal": "Searching",
      "r.prev": "Previous station",
      "r.next": "Next station",
      "r.scan": "Scan",
      "r.knob": "Tuning knob: pick a project",
      "r.test": "Test broadcast",
      "r.host": "Your host",
      "r.call": "Call the studio",
      "r.presets": "Presets",
      "r.cv": "CV",
      "r.nextShow": "Up next",
    },
    uz: {
      "r.power": "Radioni yoqish",
      "r.powerMute": "Ovozsiz",
      "r.st.air": "Efir",
      "r.st.host": "Boshlovchi",
      "r.onair": "Efirda",
      "r.rds": "Vue va Three.js'da yozaman, AI va ML o'rganyapman|Kanatobi Google Play'da yopiq testda|Red Bull va Maks — doim|Koddan keyin: CS2, shaxmat va anime",
      "r.rdsNext": "Keyingi satr",
      "r.listen": "Loyihalarni tinglash",
      "r.country": "O'zbekiston",
      "r.tuneHint": "Dastakni bur yoki pastga aylantir: har bir loyihaning o'z chastotasi bor.",
      "r.tuneHintTouch": "Dastakni bur yoki rasmni suring: har bir loyihaning o'z chastotasi bor.",
      "r.noSignal": "Stansiya qidirilmoqda",
      "r.prev": "Oldingi stansiya",
      "r.next": "Keyingi stansiya",
      "r.scan": "Skan",
      "r.knob": "Sozlash dastagi: loyihani tanlash",
      "r.test": "Sinov efiri",
      "r.host": "Efir boshlovchisi",
      "r.call": "Studiyaga qo'ng'iroq",
      "r.presets": "Tezkor tugmalar",
      "r.cv": "Rezyume",
      "r.nextShow": "Keyingi ko'rsatuv",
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
     Sounds: knobs, keys, static, a tube that warms up
     --------------------------------------------------------- */
  let staticNode = null, padNode = null, padSet = -1, staticSet = -1;
  if (SFX.register && SFX.lib) {
    const { tone, noise } = SFX.lib;
    SFX.register("r-click", () => {
      noise({ dur: 0.022, vol: 0.09, type: "highpass", f: 3600 });
      tone({ f: 2300, type: "square", dur: 0.012, vol: 0.012, lp: 4200 });
    });
    SFX.register("r-clunk", () => {
      tone({ f: 150, f2: 78, type: "sine", dur: 0.13, vol: 0.26 });
      noise({ dur: 0.05, vol: 0.12, type: "lowpass", f: 1300 });
      noise({ t: 0.008, dur: 0.02, vol: 0.06, type: "highpass", f: 4200 });
    });
    SFX.register("r-power", () => {
      tone({ f: 38, f2: 62, type: "sine", dur: 1.5, vol: 0.26, a: 0.3, rel: 0.8 });
      noise({ dur: 1.3, vol: 0.06, type: "bandpass", f: 300, f2: 2600, q: 0.7, a: 0.45, rel: 0.6 });
      tone({ f: 120, type: "sawtooth", dur: 0.08, vol: 0.05, lp: 500 });
    });
    SFX.register("r-tune", () => {
      tone({ f: 2600, f2: 360, type: "sine", dur: 0.45, vol: 0.03, a: 0.02, rel: 0.2 });
      noise({ dur: 0.4, vol: 0.06, type: "bandpass", f: 1700, f2: 3300, q: 0.8 });
    });
    SFX.register("r-lock", () => {
      tone({ f: 880, type: "sine", dur: 0.07, vol: 0.045 });
      tone({ f: 1320, type: "sine", t: 0.05, dur: 0.1, vol: 0.032 });
    });
    SFX.register("r-jingle", () => {
      [659.3, 784, 987.8, 1318.5].forEach((f, i) => tone({ f, type: "triangle", t: i * 0.11, dur: 0.34, vol: 0.06, a: 0.01, rel: 0.26 }));
    });
    SFX.register("r-onair", () => {
      tone({ f: 520, type: "square", dur: 0.16, vol: 0.028, lp: 1400 });
      tone({ f: 520, type: "square", t: 0.21, dur: 0.16, vol: 0.028, lp: 1400 });
    });
    SFX.register("r-tape", () => {
      noise({ dur: 0.65, vol: 0.07, type: "bandpass", f: 700, f2: 1900, q: 1.5, a: 0.05, rel: 0.3 });
      tone({ f: 170, f2: 430, type: "sawtooth", dur: 0.65, vol: 0.018, lp: 700 });
    });
    SFX.register("r-key", () => tone({ f: 760, type: "sine", dur: 0.045, vol: 0.035, a: 0.003, rel: 0.02 }));
    SFX.register("r-tick", () => noise({ dur: 0.06, vol: 0.045, type: "bandpass", f: 2400, q: 0.7 }));
    SFX.register("r-ding", () => {
      tone({ f: 988, type: "triangle", dur: 0.1, vol: 0.04 });
      tone({ f: 1480, type: "triangle", t: 0.08, dur: 0.14, vol: 0.034 });
    });
    SFX.register("deny", () => {
      tone({ f: 160, type: "square", dur: 0.1, vol: 0.05, lp: 900 });
      tone({ f: 120, type: "square", t: 0.12, dur: 0.14, vol: 0.05, lp: 900 });
    });
    // the set is on: a tube hum, a quiet station playing far away, and static between stations
    SFX.ambient((ctx, out) => {
      const nodes = [];
      const osc = (f, type, gain, dest) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = f; g.gain.value = gain;
        o.connect(g).connect(dest); o.start(); nodes.push(o);
        return o;
      };
      osc(50, "sine", 0.011, out);
      osc(100, "sine", 0.005, out);
      // far station: a slow four-chord loop through a narrow "AM" filter
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100; lp.Q.value = 2;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 220;
      padNode = ctx.createGain(); padNode.gain.value = 0;
      lp.connect(hp).connect(padNode).connect(out);
      const voices = [osc(220, "triangle", 0.33, lp), osc(261.6, "triangle", 0.3, lp), osc(329.6, "triangle", 0.26, lp), osc(110, "sine", 0.4, lp)];
      const CHORDS = [[220, 261.6, 329.6, 110], [174.6, 220, 261.6, 87.3], [196, 261.6, 329.6, 130.8], [196, 246.9, 293.7, 98]];
      let ci = 0;
      const step = () => {
        ci = (ci + 1) % CHORDS.length;
        voices.forEach((v, i) => v.frequency.setTargetAtTime(CHORDS[ci][i], ctx.currentTime, 0.25));
      };
      const chordTimer = setInterval(step, 3600);
      const wob = ctx.createOscillator(), wg = ctx.createGain();
      wob.frequency.value = 0.3; wg.gain.value = 260; wob.connect(wg).connect(lp.frequency); wob.start(); nodes.push(wob);
      // static
      const ns = ctx.createBufferSource(); ns.buffer = SFX.lib.noiseBuffer(); ns.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.55;
      staticNode = ctx.createGain(); staticNode.gain.value = 0;
      ns.connect(bp).connect(staticNode).connect(out); ns.start(); nodes.push(ns);
      padSet = staticSet = -1;
      return {
        stop() {
          clearInterval(chordTimer);
          nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ignore */ } });
          staticNode = padNode = null;
        },
      };
    });
  }
  // called every frame: how much static and how much "station" we hear
  function audioMix(staticLvl, music) {
    const ctx = SFX.lib && SFX.lib.ctx();
    if (!ctx || !staticNode || !padNode) return;
    const s = Math.round(staticLvl * 50) / 50, m = Math.round(music * 50) / 50;
    if (s !== staticSet) { staticSet = s; staticNode.gain.setTargetAtTime(s * 0.07, ctx.currentTime, 0.05); }
    if (m !== padSet) { padSet = m; padNode.gain.setTargetAtTime(m * 0.022, ctx.currentTime, 0.25); }
  }

  /* ---------------------------------------------------------
     Static: a few frames of warm noise, reused
     --------------------------------------------------------- */
  function noiseFrames(w, h, n) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), frames = [];
    for (let k = 0; k < n; k++) {
      const id = x.createImageData(w, h), d = id.data;
      for (let row = 0; row < h; row++) {
        const band = Math.random() < 0.06 ? 1.7 : 1;
        for (let col = 0; col < w; col++) {
          const i = (row * w + col) * 4, v = Math.min(255, Math.random() * 230 * band);
          d[i] = v; d[i + 1] = v * 0.84; d[i + 2] = v * 0.62; d[i + 3] = 255;
        }
      }
      frames.push(id);
    }
    return frames;
  }
  const staticCv = $("#static"), staticCx = staticCv.getContext("2d");
  const STATIC = reduced ? null : noiseFrames(320, 180, 6);
  const screenCv = $("#stNoise"), screenCx = screenCv.getContext("2d");
  const SCREEN = noiseFrames(200, 120, 6);
  let noiseTick = 0;

  /* ---------------------------------------------------------
     The dial: ticks, stations, needle
     --------------------------------------------------------- */
  const dialGlass = $("#dialGlass"), dialNeedle = $("#dialNeedle"), dialNow = $("#dialNow");
  const dialSts = $$(".dial__st");
  (function ticks() {
    let s = "";
    for (let f = 88; f <= 108; f += 0.5) s += `<i class="${f % 2 === 0 ? "is-major" : ""}" style="left:${(fx(f) * 100).toFixed(3)}%"></i>`;
    $("#dialScale").innerHTML = s;
    let s2 = "";
    for (let f = 88; f <= 108; f += 0.25) {
      const major = f % 2 === 0;
      s2 += `<i class="${major ? "is-major" : ""}" style="left:${(fx(f) * 100).toFixed(3)}%"></i>`;
      if (major) s2 += `<b class="${f % 4 === 0 ? "is-4" : ""}" style="left:${(fx(f) * 100).toFixed(3)}%">${f}</b>`;
    }
    $("#fineScale").innerHTML = s2;
  })();
  const DX = dialSts.map((a) => fx(parseFloat(a.dataset.freq)));
  dialSts.forEach((a, i) => a.style.setProperty("--x", DX[i]));
  const SECTIONS = ["#top", "#projects", "#app", "#about", "#contact"].map((s) => $(s));
  let secTops = [], dialW = 0, dialX = DX[0], dialDetune = 0, dialOn = -1;
  function measure() {
    secTops = SECTIONS.map((el, i) => (i === 0 ? 0 : el.getBoundingClientRect().top + scrollY));
    dialW = dialGlass.clientWidth;
  }
  function dialUpdate(y) {
    const probe = y + innerHeight * 0.45;
    let k = 0;
    while (k < secTops.length - 1 && probe >= secTops[k + 1]) k++;
    let frac = 0;
    if (k < secTops.length - 1) frac = smooth(0.7, 1, (probe - secTops[k]) / (secTops[k + 1] - secTops[k]));
    const x = k < secTops.length - 1 ? DX[k] + (DX[k + 1] - DX[k]) * frac : DX[k];
    dialX += (x - dialX) * 0.2;
    dialDetune = Math.sin(Math.PI * frac);
    dialNeedle.style.transform = `translateX(${(dialX * dialW).toFixed(1)}px)`;
    dialGlass.style.setProperty("--glow", `${(dialX * 100).toFixed(1)}%`);
    const near = frac < 0.5 ? k : k + 1;
    const on = dialDetune < 0.35 ? near : -1;
    dialNow.classList.toggle("is-off", on < 0);
    if (on !== dialOn) {
      dialOn = on;
      dialSts.forEach((a, i) => { a.classList.toggle("is-on", i === on); if (i === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      dialNow.innerHTML = `<b>${dialSts[near].dataset.freq}</b> ${esc($("span", dialSts[near]).textContent)}`;
      if (on >= 0 && started) SFX.play("r-lock");
    }
  }

  /* ---------------------------------------------------------
     A fake signal: the beat that drives meters and the speaker
     --------------------------------------------------------- */
  const sig = { t: 0, lvl: 0, beat: 0, next: 0.4, l: 0, r: 0, ringT: 2, gain: 0 };
  function signal(dt) {
    sig.t += dt;
    if (sig.t > sig.next) { sig.beat = 1; sig.ringT = 0; sig.next = sig.t + (Math.random() < 0.22 ? 0.29 : 0.58); }
    sig.beat *= Math.exp(-dt * 5.5);
    sig.ringT += dt * 1.15;
    const base = 0.34 + 0.14 * Math.sin(sig.t * 1.7) + 0.08 * Math.sin(sig.t * 4.3 + 1);
    const target = clamp((base + sig.beat * 0.5 + (Math.random() - 0.5) * 0.14) * sig.gain);
    sig.lvl += (target - sig.lvl) * Math.min(1, dt * 14);
    sig.l += (clamp(sig.lvl + Math.sin(sig.t * 2.1) * 0.05) - sig.l) * Math.min(1, dt * 9);
    sig.r += (clamp(sig.lvl + Math.cos(sig.t * 1.9) * 0.05) - sig.r) * Math.min(1, dt * 8);
  }

  /* ---------------------------------------------------------
     Hero: his portrait made of speaker holes
     --------------------------------------------------------- */
  const grille = $("#grille"), gcv = $("#grilleCv"), gcx = gcv.getContext("2d");
  const portrait = new Image();
  portrait.src = "../../media/photos/071-s.webp";
  let G = null, grilleVisible = true, grilleTune = reduced ? 1 : 0, lens = null;
  const DOT_COL = ["rgba(255,179,71,.16)", "rgba(255,179,71,.32)", "rgba(255,186,84,.5)", "rgba(255,196,104,.7)", "rgba(255,208,138,.88)", "rgba(255,226,180,1)"];
  function grilleLayout() {
    if (!portrait.complete || !portrait.naturalWidth) return;
    const W = grille.clientWidth, H = grille.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    gcv.width = Math.round(W * dpr); gcv.height = Math.round(H * dpr);
    gcx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = Math.max(5.5, W / (W < 380 ? 46 : 66));
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const oc = document.createElement("canvas"); oc.width = cols; oc.height = rows;
    const ox = oc.getContext("2d");
    const s = Math.max(cols / portrait.naturalWidth, rows / portrait.naturalHeight);
    const dw = portrait.naturalWidth * s, dh = portrait.naturalHeight * s;
    ox.drawImage(portrait, (cols - dw) / 2, (rows - dh) * 0.35, dw, dh);
    const d = ox.getImageData(0, 0, cols, rows).data;
    const lum = new Float32Array(cols * rows);
    for (let i = 0; i < lum.length; i++) lum[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    // sharpen a little so eyes, brows and mouth keep their edges at this size
    const sharp = new Float32Array(lum.length);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sum = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const rr = r + dy, cc = c + dx;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) { sum += lum[rr * cols + cc]; n++; }
        }
        const i = r * cols + c;
        sharp[i] = clamp(lum[i] + (lum[i] - sum / n) * 0.9);
      }
    }
    // in this photo the face is in shade (~0.4) and the wall behind is ~0.8: the white point sits at the face,
    // so the face is lit and only hair, eyes and shadows stay dark
    for (let i = 0; i < lum.length; i++) lum[i] = smooth(0.12, 0.55, sharp[i]);
    const jit = new Float32Array(lum.length).map(() => Math.random());
    G = { W, H, cell, cols, rows, lum, jit };
    grille.classList.add("is-live");
    grilleDraw();
  }
  function grilleDraw() {
    if (!G) return;
    const { W, H, cell, cols, rows, lum, jit } = G;
    gcx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.42, maxD = Math.hypot(W, H) * 0.55;
    const ringR = sig.ringT * maxD, ringW = cell * 3.2, ringA = Math.min(1, sig.beat * 1.4);
    const buckets = DOT_COL.map(() => []);
    const tune = grilleTune;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = (c + 0.5) * cell, y = (r + 0.5) * cell;
        let v = lum[i];
        if (tune < 1) v = v * tune + (1 - tune) * (Math.random() * 0.9) * (0.4 + 0.6 * jit[i]);
        let k = 1;
        if (!reduced) {
          const dd = Math.hypot(x - cx, y - cy) - ringR;
          k += Math.exp(-(dd * dd) / (ringW * ringW)) * ringA * 0.42 + sig.lvl * 0.06;
          if (lens) { const lx = x - lens.x, ly = y - lens.y; k += Math.exp(-(lx * lx + ly * ly) / 5200) * 0.5; }
        }
        const rad = Math.min(cell * 0.64, cell * 0.5 * (0.1 + 0.9 * v) * k);
        if (rad < 0.45) continue;
        buckets[Math.min(DOT_COL.length - 1, (v * DOT_COL.length) | 0)].push(x, y, rad);
      }
    }
    buckets.forEach((b, bi) => {
      if (!b.length) return;
      gcx.beginPath();
      for (let j = 0; j < b.length; j += 3) { gcx.moveTo(b[j] + b[j + 2], b[j + 1]); gcx.arc(b[j], b[j + 1], b[j + 2], 0, Math.PI * 2); }
      gcx.fillStyle = DOT_COL[bi];
      gcx.fill();
    });
  }
  if (portrait.complete) grilleLayout(); else portrait.addEventListener("load", grilleLayout);
  if (fine) {
    grille.addEventListener("pointermove", (e) => { const r = grille.getBoundingClientRect(); lens = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    grille.addEventListener("pointerleave", () => { lens = null; });
  }

  /* meters */
  $$(".meter").forEach((m) => {
    let s = "";
    for (let k = 0; k <= 10; k++) {
      const a = ((-50 + k * 10) * Math.PI) / 180, r1 = k % 2 ? 43 : 39, r2 = 48;
      s += `<line x1="${(60 + r1 * Math.sin(a)).toFixed(2)}" y1="${(66 - r1 * Math.cos(a)).toFixed(2)}" x2="${(60 + r2 * Math.sin(a)).toFixed(2)}" y2="${(66 - r2 * Math.cos(a)).toFixed(2)}"/>`;
    }
    $(".meter__ticks", m).innerHTML = s;
  });
  const needles = $$(".meter__needle");
  const needleA = [-50, -50];

  /* name: every letter finds its signal */
  $$(".hero__l").forEach((line) => { line.innerHTML = [...line.textContent].map((c) => `<span class="ch" data-c="${c}">${c}</span>`).join(""); });
  const NOISE_CH = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789#%&";
  function scramble(chars, delay = 0, step = 55) {
    if (reduced) return;
    const start = performance.now() + delay;
    chars.forEach((c) => { c.textContent = pickOne(NOISE_CH.split("")); c.classList.add("is-noise"); });
    const id = setInterval(() => {
      const now = performance.now();
      let left = 0;
      chars.forEach((c, i) => {
        if (now > start + i * step + 260) { if (c.classList.contains("is-noise")) { c.textContent = c.dataset.c; c.classList.remove("is-noise"); } }
        else { left++; if (Math.random() < 0.7) c.textContent = pickOne(NOISE_CH.split("")); }
      });
      if (!left) clearInterval(id);
    }, 45);
  }

  /* RDS radiotext */
  const rds = $("#rds"), rdsText = $("#rdsText"), rdsWin = $(".rds__win", rds);
  let ri = 0, rdsAnim = null, rdsTimer = 0, rdsOn = false;
  const rdsLines = () => K.t("r.rds").split("|");
  function rdsPlay() {
    clearTimeout(rdsTimer);
    if (rdsAnim) { rdsAnim.onfinish = null; rdsAnim.cancel(); rdsAnim = null; }
    const lines = rdsLines();
    rdsText.textContent = lines[ri % lines.length];
    if (reduced) {
      rdsText.style.transform = "translateX(0)";
      rdsTimer = setTimeout(() => { ri++; rdsPlay(); }, 6000);
      return;
    }
    const W = rdsWin.clientWidth, tw = rdsText.scrollWidth;
    rdsAnim = rdsText.animate([{ transform: `translateX(${W}px)` }, { transform: `translateX(${-tw}px)` }], { duration: ((W + tw) / 85) * 1000, easing: "linear" });
    rdsAnim.onfinish = () => { ri++; rdsPlay(); };
  }
  $("#rdsNext").addEventListener("click", () => {
    SFX.play("r-tune");
    rds.classList.add("is-tuning");
    setTimeout(() => { rds.classList.remove("is-tuning"); ri++; rdsPlay(); }, 260);
  });

  /* ---------------------------------------------------------
     Projects: every project is a station
     --------------------------------------------------------- */
  const fineEl = $("#fine"), fineSts = $("#fineSts"), fineNeedle = $("#fineNeedle");
  const knob = $("#knob"), knobCap = $(".knob__cap", knob), eye = $("#eye");
  const screen = $("#stScreen"), stImg = $("#stImg"), station = $("#station");
  let PJ = [], N = 0, XS = [], tCur = 0, tTarget = 0, shown = -1, lastIdx = 0, locked = true, tunerVisible = false, tunerDetune = 0;
  function stationList() {
    const list = K.projects();
    const n = K.repoCount();
    const gh = (K.links.github || "").replace(/^https?:\/\//, "");
    return list.concat([{ more: true, title: K.t("projects.all"), lang: "GitHub", desc: n ? `${repos(n, true)} · ${gh}` : gh, demo: "", code: K.links.github, preview: "", updated: "" }]);
  }
  function buildTuner() {
    PJ = stationList();
    N = PJ.length;
    XS = PJ.map((p, i) => 0.06 + (i * 0.88) / Math.max(1, N - 1));
    PJ.forEach((p, i) => { p.freq = (FMIN + XS[i] * (FMAX - FMIN)).toFixed(1); });
    fineSts.innerHTML = PJ.map((p, i) => `<button class="fine__st" type="button" style="--x:${XS[i]}" data-i="${i}"><b>${p.freq}</b><span>${esc(p.title)}</span></button>`).join("");
    knob.setAttribute("aria-valuemax", String(N));
    PJ.forEach((p) => { if (p.preview) { const im = new Image(); im.decoding = "async"; im.src = p.preview; } });
    showStation(0);
  }
  function showStation(i) {
    const p = PJ[i];
    if (!p) return;
    shown = i;
    $("#stFreq").textContent = p.freq;
    $("#stNo").textContent = `${i + 1} / ${N}`;
    $("#stTitle").textContent = p.title;
    $("#stLang").textContent = p.lang || "";
    $("#stDesc").textContent = p.desc || "";
    $("#stMeta").textContent = p.updated ? `${K.t("projects.updated")} ${p.updated}` : "";
    $("#stLinks").innerHTML = p.more
      ? `<a href="${esc(p.code)}" target="_blank" rel="noopener">GitHub ↗</a>`
      : (p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener">${esc(K.t("projects.demo"))} ↗</a>` : "") + `<a href="${esc(p.code)}" target="_blank" rel="noopener">${esc(K.t("projects.code"))} ↗</a>`;
    screen.href = p.demo || p.code;
    screen.classList.toggle("is-more", !!p.more);
    if (p.more) { stImg.removeAttribute("src"); screen.dataset.gh = String(K.repoCount() || ""); }
    else stImg.src = p.preview;
    $$(".fine__st", fineSts).forEach((b, k) => b.classList.toggle("is-on", k === i));
    knob.setAttribute("aria-valuenow", String(i + 1));
    knob.setAttribute("aria-valuetext", p.title);
    if (!reduced) { station.classList.remove("is-swap"); void station.offsetWidth; station.classList.add("is-swap"); }
  }
  function tunerFrame(dt) {
    const k = reduced ? 1 : Math.min(1, dt * 11);
    tCur += (tTarget - tCur) * k;
    if (Math.abs(tTarget - tCur) < 0.0005) tCur = tTarget;
    const i0 = Math.floor(tCur), f = tCur - i0;
    const x = i0 >= N - 1 ? XS[N - 1] : XS[i0] + (XS[i0 + 1] - XS[i0]) * f;
    const w = fineEl.clientWidth;
    fineNeedle.style.transform = `translateX(${(x * w).toFixed(1)}px)`;
    fineEl.style.setProperty("--glow", `${(x * 100).toFixed(1)}%`);
    knobCap.style.setProperty("--rot", `${(tCur * 48).toFixed(2)}deg`);
    const idx = Math.round(tCur);
    tunerDetune = clamp(Math.abs(tCur - idx) * 2.6);
    eye.style.setProperty("--a", `${(6 + tunerDetune * 86).toFixed(1)}deg`);
    if (idx !== lastIdx) { lastIdx = idx; SFX.play("r-click"); }
    if (idx !== shown) showStation(idx);
    if (tunerDetune < 0.06 && !locked) { locked = true; if (tunerVisible) SFX.play("r-lock"); }
    else if (tunerDetune > 0.25) locked = false;
    // the picture drowns in static between stations
    screenCv.style.opacity = smooth(0.05, 0.75, tunerDetune).toFixed(3);
    screen.classList.toggle("is-lost", tunerDetune > 0.62);
    if (tunerDetune > 0.02) {
      stImg.style.filter = `blur(${(tunerDetune * 5).toFixed(2)}px) brightness(${(1 - tunerDetune * 0.5).toFixed(2)})`;
      stImg.style.transform = `translateY(${((Math.random() - 0.5) * tunerDetune * 14).toFixed(1)}px)`;
    } else if (stImg.style.filter) { stImg.style.filter = ""; stImg.style.transform = ""; }
    if (tunerDetune > 0.02 && (noiseTick & 1)) screenCx.putImageData(SCREEN[(noiseTick >> 1) % SCREEN.length], 0, 0);
  }

  // tuning by hand: with a pinned section the scroll position is the frequency
  let pinST = null, scanTimer = 0;
  const scrollY0 = () => (lenis ? lenis.scroll : scrollY);
  function scrollToY(y, dur, immediate) {
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: dur, force: true });
    else window.scrollTo({ top: y, behavior: immediate || reduced ? "auto" : "smooth" });
  }
  const yForT = (t) => pinST.start + (t / (N - 1)) * (pinST.end - pinST.start);
  function tuneTo(t, opts = {}) {
    t = clamp(t, 0, N - 1);
    if (isPinned()) scrollToY(yForT(t), opts.dur || 0.9, opts.immediate);
    else tTarget = t;
  }
  const isPinned = () => !!pinST && pinST.enabled !== false && innerWidth > 900;
  function go(i, how) {
    i = ((i % N) + N) % N;
    if (how !== "scan") stopScan();
    SFX.play("r-tune");
    tuneTo(i);
  }
  $("#seekPrev").addEventListener("click", () => go(Math.round(tTarget) - 1));
  $("#seekNext").addEventListener("click", () => go(Math.round(tTarget) + 1));
  fineSts.addEventListener("click", (e) => { const b = e.target.closest(".fine__st"); if (b && !dragMoved) go(+b.dataset.i); });
  const scanBtn = $("#scan");
  function stopScan() { clearInterval(scanTimer); scanTimer = 0; scanBtn.setAttribute("aria-pressed", "false"); }
  scanBtn.addEventListener("click", () => {
    if (scanTimer) { stopScan(); return; }
    scanBtn.setAttribute("aria-pressed", "true");
    go(Math.round(tTarget) + 1, "scan");
    scanTimer = setInterval(() => { if (!tunerVisible || document.hidden) return stopScan(); go(Math.round(tTarget) + 1, "scan"); }, 3200);
  });
  knob.addEventListener("keydown", (e) => {
    const map = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (map[e.key]) { e.preventDefault(); const n = Math.round(tTarget) + map[e.key]; if (n >= 0 && n < N) go(n); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(N - 1); }
  });
  // knob: drag around it; the fine dial: drag along it
  let drag = null, dragMoved = false;
  function startDrag(e, kind) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    stopScan();
    const r = (kind === "knob" ? knob : fineEl).getBoundingClientRect();
    drag = { kind, r, t0: tTarget, x0: e.clientX, a0: Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)), acc: 0 };
    dragMoved = false;
    // the scale holds station buttons: capture only once it is a real drag, so a tap still clicks a station
    if (kind === "knob") knob.setPointerCapture(e.pointerId);
  }
  function moveDrag(e) {
    if (!drag) return;
    let t;
    if (drag.kind === "knob") {
      const a = Math.atan2(e.clientY - (drag.r.top + drag.r.height / 2), e.clientX - (drag.r.left + drag.r.width / 2));
      let d = a - drag.a0;
      if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      drag.acc += d; drag.a0 = a;
      t = drag.t0 + (drag.acc * 180) / Math.PI / 48;
      if (Math.abs(drag.acc) > 0.05) dragMoved = true;
    } else {
      if (Math.abs(e.clientX - drag.x0) < 5 && !dragMoved) return;
      if (!dragMoved) { try { fineEl.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }
      dragMoved = true;
      const x = (e.clientX - drag.r.left) / drag.r.width;
      t = ((x - XS[0]) / (XS[N - 1] - XS[0])) * (N - 1);
    }
    tuneTo(t, { immediate: true });
  }
  function endDrag() {
    if (!drag) return;
    const moved = dragMoved;
    drag = null;
    if (moved) tuneTo(Math.round(tTarget), { dur: 0.45 });
    setTimeout(() => { dragMoved = false; }, 0);
  }
  knob.addEventListener("pointerdown", (e) => startDrag(e, "knob"));
  fineEl.addEventListener("pointerdown", (e) => startDrag(e, "fine"));
  [knob, fineEl].forEach((el) => {
    el.addEventListener("pointermove", moveDrag);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
  });
  // touch: swipe the picture to the next station
  if (!fine) {
    let sx = 0, sy = 0;
    screen.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    screen.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(Math.round(tTarget) + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Kanatobi: the cassette
     --------------------------------------------------------- */
  const KANA = [["あ", "a"], ["か", "ka"], ["さ", "sa"], ["た", "ta"], ["な", "na"], ["ひ", "hi"], ["み", "mi"], ["よ", "yo"], ["る", "ru"], ["ん", "n"], ["カ", "ka"], ["ト", "to"], ["ビ", "bi"], ["ロ", "ro"], ["ネ", "ne"]];
  let kanaIdx = 0, deckVisible = false, deckProg = 0, reelSpin = 0, reelBoost = 0;
  const reels = [$("#reelL"), $("#reelR")];
  function nextKana() {
    if (!deckVisible || document.hidden) return;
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
      setTimeout(() => { const ok = $("#flashOpts .is-right"); if (ok) ok.classList.add("is-show"); SFX.play("r-ding"); }, 900);
    };
    if (hasGSAP && !reduced) {
      gsap.timeline()
        .to("#flash", { rotateX: 90, duration: 0.2, ease: "power2.in", onComplete: apply })
        .to("#flash", { rotateX: 0, duration: 0.45, ease: "back.out(2)" });
    } else apply();
  }
  setInterval(nextKana, 2800);
  const cassette = $("#cassette"), cassBody = $(".cassette__body", cassette);
  cassette.addEventListener("pointerenter", () => { reelBoost = 1; SFX.play("r-tape"); });
  cassette.addEventListener("click", () => { reelBoost = 1.4; SFX.play("r-tape"); });

  /* ---------------------------------------------------------
     The host: words light up as he "reads" them
     --------------------------------------------------------- */
  const transcript = $("#transcript");
  let words = [], litN = -1;
  function splitWords() {
    $$(".tr", transcript).forEach((p) => {
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.append(part);
              else { const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.append(s); }
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(p);
    });
    words = $$(".w", transcript);
    litN = -1;
  }
  function lightWords(p) {
    const n = Math.round(p * words.length);
    if (n === litN) return;
    litN = n;
    words.forEach((w, i) => { w.classList.toggle("is-lit", i < n); w.classList.toggle("is-now", i === n - 1 && n < words.length); });
  }

  /* ---------------------------------------------------------
     Contact: typing moves the level meter, keys go clunk
     --------------------------------------------------------- */
  const levelBars = $$("#level i");
  let typeEnergy = 0;
  $("#msgForm").addEventListener("input", () => { typeEnergy = Math.min(1.1, typeEnergy + 0.3); SFX.play("r-key"); });
  $$(".pkey, .key, .stylebtn, .langs button").forEach((k) => k.addEventListener("pointerdown", () => SFX.play("r-clunk")));
  const nextEl = $(".next");
  nextEl.addEventListener("pointermove", (e) => { const r = nextEl.getBoundingClientRect(); nextEl.style.setProperty("--nx", `${((e.clientX - r.left) / r.width) * 100}%`); });

  /* ---------------------------------------------------------
     Click anywhere: a radio wave
     --------------------------------------------------------- */
  const wavesEl = $("#waves");
  function waves(x, y) {
    if (reduced) return;
    for (let k = 0; k < 3; k++) {
      const el = document.createElement("i");
      el.className = "wave";
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      wavesEl.appendChild(el);
      el.animate([{ transform: "scale(.3)", opacity: 0.9 }, { transform: "scale(7)", opacity: 0 }], { duration: 950, delay: k * 140, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" }).onfinish = () => el.remove();
    }
  }
  document.addEventListener("pointerdown", (e) => {
    if (body.classList.contains("is-off") || e.button !== 0 || e.target.closest(".sw, .sw-hint, input, textarea, label, .langs, .knob, .fine")) return;
    waves(e.clientX, e.clientY);
    if (!e.target.closest("a, button")) SFX.play("r-tick");
  });

  /* ---------------------------------------------------------
     Language
     --------------------------------------------------------- */
  buildTuner();
  K.onLang(() => {
    const keep = shown;
    PJ = stationList();
    PJ.forEach((p, i) => { p.freq = (FMIN + XS[i] * (FMAX - FMIN)).toFixed(1); });
    $$(".fine__st span", fineSts).forEach((s, i) => { s.textContent = PJ[i].title; });
    showStation(keep < 0 ? 0 : keep);
    const n = K.repoCount(), rl = $("#repoLine");
    if (rl && n) rl.textContent = repos(n, false);
    splitWords();
    if (scrollST) lightWords(scrollST.progress); else lightWords(1);
    dialOn = -1;
    if (rdsOn) rdsPlay();
    if (hasGSAP) ScrollTrigger.refresh();
  });
  let scrollST = null, started = false;
  // scrolling tunes only where the tuner is pinned (wide screens, motion allowed)
  if (innerWidth <= 900 || reduced || !hasGSAP) $(".tuner__hint").setAttribute("data-i18n", "r.tuneHintTouch");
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
      SFX.play("r-jingle");
      const b = $(".msg__send").getBoundingClientRect();
      waves(b.left + b.width / 2, b.top + b.height / 2);
      setTimeout(() => waves(b.left + b.width / 2, b.top + b.height / 2), 300);
    }
  });

  /* ---------------------------------------------------------
     One loop for everything that moves every frame
     --------------------------------------------------------- */
  let lenis = null, lastT = performance.now(), lastScroll = scrollY, vel = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    noiseTick++;
    const y = scrollY0();
    vel = lenis ? lenis.velocity : (y - lastScroll) / Math.max(dt, 0.001) / 60;
    lastScroll = y;
    signal(dt);
    // fonts and images change section heights after load: re-measure now and then, it is five reads
    if (noiseTick % 40 === 0) measure();
    if (started) dialUpdate(y);

    // meters
    const lv = [sig.l, sig.r];
    needles.forEach((n, i) => {
      needleA[i] += (-50 + lv[i] * 100 - needleA[i]) * Math.min(1, dt * 10);
      n.style.transform = `rotate(${needleA[i].toFixed(2)}deg)`;
    });

    // speaker
    if (grilleVisible && G && (!reduced || grilleTune < 1)) {
      if (grilleTune < 1 && started) grilleTune = Math.min(1, grilleTune + dt * 0.62);
      grilleDraw();
    }

    // tuner
    if (N) tunerFrame(dt);

    // static over the whole page while crossing between stations
    const moving = clamp(Math.abs(vel) / 30);
    const globalStatic = started ? dialDetune * (0.25 + 0.75 * moving) : 0;
    if (STATIC) {
      const op = globalStatic * 0.2;
      staticCv.style.opacity = op.toFixed(3);
      if (op > 0.005 && (noiseTick & 1)) staticCx.putImageData(STATIC[(noiseTick >> 1) % STATIC.length], 0, 0);
    }
    const tunerStatic = tunerVisible ? tunerDetune : 0;
    const st = Math.max(globalStatic * 0.7, tunerStatic);
    sig.gain = started ? 1 - st * 0.8 : 0;
    audioMix(st, started ? 1 - st : 0);

    // cassette reels: scrolling fast is fast-forward
    if (deckVisible) {
      reelBoost *= Math.exp(-dt * 1.6);
      reelSpin += dt * (70 + Math.abs(vel) * 22 + reelBoost * 900);
      const p = deckProg;
      reels[0].style.setProperty("--pk", (0.95 - p * 0.8).toFixed(3));
      reels[1].style.setProperty("--pk", (0.15 + p * 0.8).toFixed(3));
      reels.forEach((r) => r.firstElementChild.style.setProperty("--spin", `${(reelSpin % 360).toFixed(1)}deg`));
    }

    // the level meter of the form
    if (typeEnergy > 0.001) {
      typeEnergy *= Math.exp(-dt * 2.6);
      const lit = Math.round(typeEnergy * levelBars.length * (0.85 + Math.random() * 0.15));
      levelBars.forEach((b, i) => b.classList.toggle("is-on", i < lit));
    }
  }

  /* ---------------------------------------------------------
     No GSAP: show everything as it is
     --------------------------------------------------------- */
  if (!hasGSAP) {
    $("#power") && $("#power").remove();
    body.classList.remove("is-off");
    started = true; grilleTune = 1; tunerVisible = true; deckVisible = true;
    splitWords(); lightWords(1); transcript.classList.add("no-karaoke");
    measure(); addEventListener("resize", measure);
    rdsOn = true; rdsPlay();
    sig.gain = 1;
    const loop = (t) => { frame(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------
     Smooth scroll
     --------------------------------------------------------- */
  if (typeof window.Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  gsap.ticker.add(() => frame(performance.now()));
  document.addEventListener("sha:modal", (e) => { if (lenis) (e.detail ? lenis.stop() : lenis.start()); });
  const head = () => $("#dial").offsetHeight;
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const target = id === "#top" ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (a.classList.contains("dial__st")) SFX.play("r-tune");
    let y = target === 0 ? 0 : target.getBoundingClientRect().top + scrollY0() - (id === "#projects" && isPinned() ? 0 : head() + 14);
    scrollToY(Math.max(0, y), 1.4);
  }));

  // mobile: the top row tucks away on the way down, the dial stays
  const dialEl = $("#dial");
  let lastY = 0;
  const onScroll = (yy) => {
    dialEl.classList.toggle("is-tucked", yy > 200 && yy > lastY + 2);
    if (yy < lastY - 2) dialEl.classList.remove("is-tucked");
    lastY = yy;
  };
  if (lenis) lenis.on("scroll", (e) => onScroll(e.scroll));
  else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

  /* ---------------------------------------------------------
     Scroll scenes
     --------------------------------------------------------- */
  function initScroll() {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.target === grille) grilleVisible = en.isIntersecting;
      if (en.target === cassette) deckVisible = en.isIntersecting;
    }), { rootMargin: "80px" });
    io.observe(grille); io.observe(cassette);

    // tuner: on wide screens the section holds still and the scroll tunes it
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      pinST = ScrollTrigger.create({
        trigger: ".tuner", start: "top top", end: () => `+=${(N - 1) * innerHeight * 0.42}`,
        pin: ".tuner__pin", anticipatePin: 1,
        onUpdate: (s) => { tTarget = s.progress * (N - 1); },
      });
      return () => { pinST = null; };
    });
    ScrollTrigger.create({ trigger: ".tuner", start: "top 70%", end: "bottom 30%", onToggle: (s) => { tunerVisible = s.isActive; if (!s.isActive) stopScan(); } });
    // snap to the nearest station after the scroll stops
    let snapT = 0;
    const snap = () => {
      clearTimeout(snapT);
      snapT = setTimeout(() => {
        if (!isPinned() || drag) return;
        const y = scrollY0();
        if (y <= pinST.start + 2 || y >= pinST.end - 2) return;
        const i = Math.round(((y - pinST.start) / (pinST.end - pinST.start)) * (N - 1));
        const ty = yForT(i);
        if (Math.abs(ty - y) > 3) scrollToY(ty, 0.55);
      }, 200);
    };
    if (lenis) lenis.on("scroll", snap); else addEventListener("scroll", snap, { passive: true });

    if (!reduced) {
      gsap.from(".tuner__title", { y: 50, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".tuner", start: "top 80%", once: true, onEnter: () => SFX.play("r-tune") } });
      gsap.from(".tuner__set", { y: 60, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".tuner", start: "top 75%", once: true } });
      gsap.from(".fine__st", { opacity: 0, duration: 0.3, stagger: 0.06, ease: "steps(3)", scrollTrigger: { trigger: ".fine", start: "top 90%", once: true } });
    }

    // Kanatobi
    ScrollTrigger.create({ trigger: ".deck", start: "top bottom", end: "bottom top", onUpdate: (s) => { deckProg = s.progress; } });
    if (!reduced) {
      gsap.from(cassBody, { y: 90, rotateX: 55, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".deck", start: "top 75%", once: true, onEnter: () => setTimeout(() => SFX.play("r-clunk"), 500) } });
      gsap.from(".opts", { y: 20, opacity: 0, duration: 0.6, delay: 0.5, ease: "back.out(2)", scrollTrigger: { trigger: ".deck", start: "top 75%", once: true } });
      gsap.from(".deck__text > *", { x: -40, opacity: 0, duration: 0.8, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".deck", start: "top 75%", once: true } });
      if (fine) {
        const deck = $(".deck");
        deck.addEventListener("pointermove", (e) => {
          const r = cassette.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
          gsap.to(cassBody, { rotateY: clamp(dx, -1, 1) * 10, rotateX: clamp(-dy, -1, 1) * 8, duration: 0.6, ease: "power3.out" });
        });
        deck.addEventListener("pointerleave", () => gsap.to(cassBody, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "power3.out" }));
      }
    }

    // the host
    const sign = $("#sign");
    let signFirst = true;
    ScrollTrigger.create({
      trigger: ".studio", start: "top 55%", end: "bottom 35%",
      onToggle: (s) => {
        if (!s.isActive) { sign.classList.remove("is-on"); return; }
        if (reduced) { sign.classList.add("is-on"); return; }
        [0, 90, 160, 300].forEach((t, i) => setTimeout(() => sign.classList.toggle("is-on", i % 2 === 0 || i === 3), t));
        if (signFirst) { signFirst = false; SFX.play("r-onair"); }
      },
    });
    if (reduced) { transcript.classList.add("no-karaoke"); lightWords(1); }
    else {
      scrollST = ScrollTrigger.create({ trigger: transcript, start: "top 78%", end: "bottom 50%", scrub: true, onUpdate: (s) => lightWords(s.progress) });
      lightWords(0);
      gsap.fromTo("#hostImg", { scale: 1.25, filter: "sepia(.55) saturate(1.25) hue-rotate(-8deg) contrast(1.05) brightness(.25)" }, { scale: 1.04, filter: "sepia(.55) saturate(1.25) hue-rotate(-8deg) contrast(1.05) brightness(.95)", ease: "none", scrollTrigger: { trigger: ".studio", start: "top bottom", end: "center center", scrub: true } });
      gsap.from(".plate", { y: -30, rotate: () => rnd(-8, 8), opacity: 0, duration: 0.6, stagger: 0.1, ease: "back.out(2.2)", scrollTrigger: { trigger: ".plates", start: "top 88%", once: true, onEnter: () => setTimeout(() => SFX.play("r-clunk"), 200) } });
      const nameChars = (() => { const h = $(".studio__name"); h.innerHTML = [...h.textContent].map((c) => `<span class="ch" data-c="${c}">${c}</span>`).join(""); return $$(".ch", h); })();
      ScrollTrigger.create({ trigger: ".studio__name", start: "top 85%", once: true, onEnter: () => scramble(nameChars, 0, 60) });
      gsap.from(".studio__role", { y: 20, opacity: 0, duration: 0.7, ease: "expo.out", scrollTrigger: { trigger: ".studio__role", start: "top 88%", once: true } });

      // contact
      gsap.from(".call__title", { y: 60, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".call", start: "top 82%", once: true } });
      gsap.from(".call__grid > .set", { y: 60, opacity: 0, duration: 0.9, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: ".call__grid", start: "top 85%", once: true } });
      // keys have a CSS transform transition, so their list items move instead
      gsap.from(".pkeys li", { y: -24, opacity: 0, duration: 0.45, stagger: 0.07, ease: "back.out(2.5)", scrollTrigger: { trigger: ".pkeys", start: "top 92%", once: true } });
      gsap.from(".next", { y: 40, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".next", start: "top 92%", once: true } });
    }

    ScrollTrigger.addEventListener("refresh", measure);
    measure();
  }

  /* ---------------------------------------------------------
     First screen, after the power is on
     --------------------------------------------------------- */
  function intro() {
    started = true;
    rdsOn = true;
    if (reduced) { grilleTune = 1; rdsPlay(); return; }
    scramble($$(".hero__name .ch"), 250, 50);
    gsap.from(".onair, .hero__kicker, .rds, .ctas", { y: 24, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.25, ease: "expo.out" });
    gsap.from(".meter", { opacity: 0, scale: 0.92, duration: 0.5, stagger: 0.15, delay: 0.5, ease: "steps(4)" });
    gsap.from(".hero__facts span", { x: 20, opacity: 0, duration: 0.6, stagger: 0.08, delay: 0.8, ease: "expo.out" });
    gsap.from(dialSts, { opacity: 0, duration: 0.35, stagger: 0.09, delay: 0.1, ease: "steps(3)" });
    setTimeout(rdsPlay, 900);
    // the photo follows the pointer a little
    if (fine) {
      $(".hero").addEventListener("pointermove", (e) => {
        const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
        gsap.to(".hero__name", { x: dx * -10, y: dy * -6, duration: 0.8, ease: "power3.out" });
      });
    }
  }

  /* ---------------------------------------------------------
     Power: the first click turns the radio on and unlocks sound
     --------------------------------------------------------- */
  function power() {
    const el = $("#power");
    const done = () => {
      if (el) el.remove();
      body.classList.remove("is-off");
      if (lenis) lenis.start();
      initScroll();
      intro();
      ScrollTrigger.refresh();
    };
    if (!el || session.get("radioOn")) return done();
    if (lenis) lenis.stop();
    const glass = $("#powerGlass"), pn = $("#powerNeedle");
    let opened = false;
    const open = (withSound) => {
      if (opened) return;
      opened = true;
      session.set("radioOn", "1");
      if (withSound !== undefined) SFX.setEnabled(withSound);
      setTimeout(() => SFX.play("r-power"), 30);
      el.classList.add("is-lit");
      if (reduced) { gsap.to(el, { opacity: 0, duration: 0.3, onComplete: done }); return; }
      const target = $("#dialGlass").getBoundingClientRect();
      const tl = gsap.timeline({ onComplete: done });
      // tubes warm up unevenly: the glass flickers before it holds
      tl.fromTo(el, { "--lit": 0 }, { keyframes: [{ "--lit": 0.5, duration: 0.08 }, { "--lit": 0.1, duration: 0.1 }, { "--lit": 0.75, duration: 0.12 }, { "--lit": 0.3, duration: 0.08 }, { "--lit": 1, duration: 0.45 }] }, 0)
        .to(pn, { left: `${(DX[0] * 100).toFixed(2)}%`, duration: 1.1, ease: "power3.inOut", onStart: () => setTimeout(() => SFX.play("r-tune"), 250) }, 0.35)
        .to(".power__brand, .power__who, .power__gate", { opacity: 0, y: -10, duration: 0.4, stagger: 0.05 }, 1.35)
        .add(() => {
          const r = glass.getBoundingClientRect();
          gsap.to(glass, {
            x: target.left + target.width / 2 - (r.left + r.width / 2),
            y: target.top + target.height / 2 - (r.top + r.height / 2),
            scaleX: target.width / r.width, scaleY: target.height / r.height,
            duration: 0.85, ease: "expo.inOut",
          });
        }, 1.5)
        .to(el, { backgroundColor: "rgba(11,7,4,0)", duration: 0.5 }, 1.85)
        .to(el, { opacity: 0, duration: 0.25 }, 2.25);
    };
    if (SFX.supported) {
      el.classList.add("has-gate");
      el.removeAttribute("aria-hidden");
      el.setAttribute("role", "dialog");
      gsap.from(".power__set > *", { y: 24, opacity: 0, duration: 0.8, stagger: 0.1, ease: "expo.out" });
      $("#powerOn").addEventListener("click", (e) => { e.stopPropagation(); open(true); });
      $("#powerMute").addEventListener("click", (e) => { e.stopPropagation(); open(false); });
      $("#powerOn").focus({ preventScroll: true });
    } else setTimeout(() => open(), 1200);
    el.addEventListener("click", () => open());
    addEventListener("keydown", function onKey(e) {
      if (opened) return removeEventListener("keydown", onKey);
      if (e.key === "Escape") { e.preventDefault(); open(false); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(true); }
    });
  }

  addEventListener("resize", () => { measure(); if (G) grilleLayout(); });
  power();
  addEventListener("load", () => { ScrollTrigger.refresh(); grilleLayout(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
