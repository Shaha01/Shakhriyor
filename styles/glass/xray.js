/* ==========================================================
   НАСКВОЗЬ · xray
   The projects. Each one is a pair of thick slabs hanging in the hall: words on one, a sunk screen on the other.
   Outside the screen shows the finished site, and the site goes on living there. The drop slides over it like a scanner:
   through the glass the same place is seen from inside. One click, and the drop melts, runs over the whole screen
   and the page opens into depth, layer after layer.
   The five insides are drawn in insides.js. Texts and links come from KIT (config.js, github.js).
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, { clamp, mix, smooth } = G.util;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s)), esc = K.esc;

  K.addStrings({
    ru: {
      "n.out": "Снаружи", "n.in": "Изнутри", "n.xr": "Показать, как проект устроен внутри", "n.commits": "{n} {w}",
      "x.ciniphille": "Фильмы приходят из TMDB, Pinia хранит их, Vue раскладывает по блокам.",
      "x.cyberpunk": "Город, текст, помехи и сканлайны лежат отдельными слоями CSS.",
      "x.pingpong": "Угол отскока зависит от точки удара, каждый удар ускоряет мяч на 6%.",
      "x.weather": "Город превращается в координаты, API отдаёт погоду, небо рисуется на Canvas.",
      "x.f1-maps": "Скорость в каждой точке считается из радиуса поворота и сцепления.",
    },
    en: {
      "n.out": "Outside", "n.in": "Inside", "n.xr": "Show how the project works inside", "n.commits": "{n} {w}",
      "x.ciniphille": "Films come from TMDB, Pinia keeps them, Vue lays them out.",
      "x.cyberpunk": "The city, the text, the glitch and the scanlines are separate CSS layers.",
      "x.pingpong": "The angle depends on where the ball hits, and every hit makes it 6% faster.",
      "x.weather": "The city becomes coordinates, the API returns the weather, Canvas paints the sky.",
      "x.f1-maps": "The speed at every point is worked out from the corner radius and the grip.",
    },
    uz: {
      "n.out": "Tashqi", "n.in": "Ichki", "n.xr": "Loyiha ichidan qanday ishlashini ko'rsatish", "n.commits": "{n} {w}",
      "x.ciniphille": "Filmlar TMDB'dan keladi, Pinia saqlaydi, Vue bloklarga joylaydi.",
      "x.cyberpunk": "Shahar, matn, glitch va skan chiziqlari alohida CSS qatlamlarida.",
      "x.pingpong": "Burchak zarba nuqtasiga bog'liq, har zarba to'pni 6% tezlashtiradi.",
      "x.weather": "Shahar koordinataga aylanadi, API ob-havoni beradi, osmonni Canvas chizadi.",
      "x.f1-maps": "Har nuqtadagi tezlik burilish radiusi va tishlashishdan hisoblanadi.",
    },
  });
  const commits = (n) => { const l = K.lang(), a = n % 10, b = n % 100; return K.t("n.commits", { n, w: l === "ru" ? (a === 1 && b !== 11 ? "коммит" : a > 1 && a < 5 && (b < 12 || b > 14) ? "коммита" : "коммитов") : l === "en" ? (n === 1 ? "commit" : "commits") : "kommit" }); };
  const ID = { "Shaha01/CiniPhille": "ciniphille", "Shaha01/Cyberpunk2077-VUE": "cyberpunk", "Shaha01/PingPong": "pingpong", "Shaha01/Weather-VUE": "weather", "Shaha01/F1-Maps": "f1-maps" };

  window.GLASS.createProjects = function (X) {
    const { E, drop, flight, chime, narrow } = X, S = E && E.S, INS = window.GLASS_INSIDES || {}, html = document.documentElement, solid = () => !!E && html.classList.contains("is-gl"); // solid: the 3D scene is running
    const list = K.projects().map((p, i) => ({ p, i, id: ID[p.repo] || "", ins: INS[ID[p.repo]] || null, sec: null, stop: null, wall: null, sig: "", open: false, turn: 0 }));

    /* ---------- markup ---------- */
    list.forEach((o) => {
      const { p, i, id } = o, s = o.sec = document.createElement("section"); s.className = "stop pj" + (i % 2 ? " pj--flip" : ""); s.id = i ? "project-" + (i + 1) : "projects"; s.setAttribute("aria-labelledby", "pj" + i);
      s.innerHTML = `
      <div class="slab slab--text">
        <h2 class="relief" id="pj${i}" aria-label="${esc(p.title)}"></h2>
        <p class="pj__desc"></p>
        <p class="pj__meta"></p>
        ${o.ins ? `<div class="pj__x"><button class="xr" type="button" role="switch" aria-checked="false" data-i18n-attr="aria-label:n.xr"><span data-i18n="n.out"></span><i class="xr__groove"><b></b></i><span data-i18n="n.in"></span></button><p class="pj__what" data-i18n="x.${id}"></p></div>` : ""}
        <div class="pj__go">${p.demo ? `<a class="btn btn--dark" href="${esc(p.demo)}" target="_blank" rel="noopener" data-g data-solid="14" data-tone="1" data-ink="btn" data-code=":href=&quot;p.demo&quot;"><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn" href="${esc(p.code)}" target="_blank" rel="noopener" data-g data-solid="14" data-ink="btn" data-code=":href=&quot;p.code&quot;"><span data-i18n="projects.code"></span></a></div>
      </div>
      <div class="slab slab--shot">
        <div class="pj__screen"><img src="${id ? `shots/${id}.webp` : esc(p.preview)}" alt="${esc(p.title)}" width="1600" height="1000" loading="lazy" decoding="async"></div>
      </div>`;
      X.host.before(s); o.bt = $(".xr", s); o.screen = $(".pj__screen", s);
      if (!o.bt) return; o.bt.addEventListener("click", () => flip(o, !o.open)); s.classList.add("has-inside");
      let down = null; o.screen.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; }); o.screen.addEventListener("click", (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 9) flip(o, !o.open, { x: e.clientX, y: e.clientY }); });
    });
    addEventListener("keydown", (e) => { const o = e.key === "Escape" && list.find((q) => q.open); if (o) flip(o, false); });
    function texts() { K.projects().forEach((p, i) => { const s = list[i].sec; list[i].p = p; $(".pj__desc", s).textContent = p.desc; $(".pj__meta", s).textContent = [p.lang, p.commits ? commits(p.commits) : "", p.updated ? K.t("projects.updated").toLowerCase() + " " + p.updated : ""].filter(Boolean).join(", "); }); }

    /* ---------- stops: where the slabs hang, how they part ---------- */
    if (E) list.forEach((o) => {
      const w = o.wall = E.wall("p" + o.i, { th: 64, T: 16, sh: [[0, 0], [0, 0]], slabs: [] }); w.heights.fill(16);
      o.stop = flight.add({
        id: o.i ? "project-" + (o.i + 1) : "projects", group: "projects", el: o.sec, wall: w, parts: $$(".slab", o.sec), dwell: 0.34, size: 0.70, door: { x: 0, y: 0 }, lift: () => 26, apart: [0, 0],
        path: (t) => scan(o, t), chase: (x, y) => { const r = w.shot, m = 30; return !!r && !o.open && F.o !== o && x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m; },
        open(k) { const [x, y] = this.apart, e = k * (2 - k); w.sh[0][0] = -x * e; w.sh[0][1] = -y * e; w.sh[1][0] = x * e; w.sh[1][1] = y * e; },
      });
    });
    function scan(o, t) {
      const r = o.wall.shot; if (!r) return { x: S.W / 2, y: S.H / 2, k: 1.5, c: 2 }; if (F.o === o) return { x: F.x, y: F.y, k: 90, c: 17, top: 3e4 };
      const a = t * 0.19 + o.i * 1.7; return { x: r.x + r.w * (0.5 + 0.34 * Math.sin(a) + 0.05 * Math.sin(a * 2.7)), y: r.y + r.h * (0.5 + 0.25 * Math.sin(a * 1.63 + 0.8)), k: 1.5, c: 1.9 };
    }

    /* ---------- layout: everything is measured once, while the sections stand still at their places ---------- */
    function fitTitle(o) {
      const h = $(".relief", o.sec), box = $(".slab--text", o.sec), cs = getComputedStyle(box), wide = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), max = clamp(innerWidth * 0.052, 38, 92);
      h.innerHTML = `<span data-row aria-hidden="true">${esc(o.p.title)}<i></i></span>`; h.style.fontSize = "100px"; const w = h.firstChild.offsetWidth; h.style.fontSize = Math.min(max, 98 * wide / w).toFixed(1) + "px"; return h;
    }
    function layout(collect) {
      texts();
      list.forEach((o) => {
        const w = o.wall, h = fitTitle(o), R = $$(".slab", o.sec).map((e) => e.getBoundingClientRect()), [a, b] = R, q = o.screen.getBoundingClientRect(), t = h.getBoundingClientRect(), side = b.left > a.right - 4 || a.left > b.right - 4;
        w.slabs = R.map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height })); w.corner = parseFloat(getComputedStyle($(".slab", o.sec)).borderRadius) || 26; w.shot = { x: q.left, y: q.top, w: q.width, h: q.height, c: narrow() ? 8 : 12, d: narrow() ? 9 : 15 };
        const left = a.left < b.left; o.stop.apart = side ? [(left ? 1 : -1) * S.W * 0.125, 0] : [0, (a.top < b.top ? 1 : -1) * S.H * 0.13]; o.stop.door = side ? { x: left ? (a.right + b.left) / 2 : (b.right + a.left) / 2, y: a.top + a.height / 2 } : { x: S.W / 2, y: a.top < b.top ? (a.bottom + b.top) / 2 : (b.bottom + a.top) / 2 };
        w.at = { x: t.left, y: t.top }; o.box = a; o.marks = new Map($$(".pj__desc,.pj__meta,.xr,.xr span,.xr__groove,.pj__what,.btn", o.sec).map((e) => [e, e.getBoundingClientRect()])); o.fresh = true;
        if (o.bt) { const g = $(".xr__groove", o.sec).getBoundingClientRect(); o.bead = { x: g.left + g.width / 2 - t.left, y: g.top + g.height / 2 - t.top }; beads(o); }
        collect(o.sec, w);
      });
      return carve();
    }
    const beads = (o) => drop.setDots(o.wall, [...(o.N ? o.N.dots.map((d) => ({ x: d.x, y: d.y, r: d.r * 1.04 })) : []), ...(o.bead ? [{ key: "xr", x: o.bead.x - 13 + o.turn * 26, y: o.bead.y, r: 10 }] : [])]);

    /* the titles are relief too; one after the other in a side thread */
    let round = 0;
    async function carve() {
      const my = ++round;
      for (const o of list) {
        const h = $(".relief", o.sec), m = G.measureName(h), sig = [m.font, m.size.toFixed(1), o.p.title].join();
        if (o.sig !== sig) { const N = await G.buildName(m, 1100); if (my !== round) return; o.sig = sig; o.N = N; o.M = m; o.wall.T = clamp(N.size * 0.135, 5, 12); o.wall.heights.fill(o.wall.T); o.wall.tone = clamp(N.size * 0.62, 24, 60); E.setName(o.wall, N, o.wall.at); beads(o); }
        if (o.fresh) { o.fresh = false; paint(o); await pause(1); if (my !== round) return; }
      }
    }

    /* the slab with the words, seen from inside */
    function paint(o) {
      const b = o.box, N = o.N, w = o.wall, k = Math.min(clamp(S.dpr * 1.4, 1.5, 2.8), 2048 / Math.max(b.width, b.height)), cv = document.createElement("canvas"), c = cv.getContext("2d", { alpha: false }), pen = G.pen(c), at = (e) => { const r = o.marks.get(e); return r && r.width ? { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height } : null; }, $1 = (q) => $(q, o.sec);
      cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, b.width, b.height); c.textBaseline = "alphabetic"; c.globalCompositeOperation = "lighter";
      pen.grid(b.width, b.height, 24, 0, 46); const x = w.at.x - b.left, y = w.at.y - b.top, fs = clamp(N.size * 0.098, 5.4, 9); pen.letters(o.M, N, x, y, (o.ins ? o.ins.code : window.GLASS_CODE.js.code).slice(o.i * 40), fs); c.globalCompositeOperation = "source-over";
      const s = clamp(b.width / 48, 8.5, 11), say = (t, X, Y, v = 235, z = s) => { c.font = G.mono(z); c.fillStyle = `rgb(${v},0,0)`; c.fillText(t, X, Y); }, d = at($1(".pj__desc")), m = at($1(".pj__meta")), raw = ((window.SITE || {}).projects || []).find((q) => q.repo === o.p.repo) || {};
      if (d) { pen.outline(d.x - 9, d.y - 4, d.w + 18, d.h + 10, 6, 170); pen.tag("<p>{{ p.desc }}</p>", d.x - 9, d.y - 4, s * 0.9); c.font = G.mono(s); c.fillStyle = "rgb(255,0,0)"; const L = raw.desc || {}; pen.paragraph(["ru", "en", "uz"].filter((l) => L[l]).map((l) => `${l}: "${L[l]}",`).join(" "), d.x, d.y + s * 1.2, d.w, s * 1.5, Math.floor((d.h + 4) / (s * 1.5))); }
      if (m) say(`GITHUB.repos["${o.p.repo}"].commits`, m.x, m.y + m.h * 0.66);
      if (o.bt) { const g = at($1(".xr__groove")), q = at($1(".pj__what")); pen.outline(g.x, g.y, g.w, g.h, g.h / 2, 210); $$(".xr span", o.sec).forEach((e) => pen.label(e, "text", b.left, b.top, o.marks.get(e))); if (q) say("drop.pool = 1;  S.big = { x, y, hw, hh }", q.x, q.y + s * 1.3, 200); }
      $$(".btn", o.sec).forEach((e) => pen.label(e, "btn", b.left, b.top, o.marks.get(e))); E.setInk(w, cv, { x: b.left, y: b.top, w: b.width, h: b.height });
    }

    /* ---------- pictures ---------- */
    const grab = async (u) => createImageBitmap(await (await fetch(u)).blob());
    async function picture(o) {
      if (o.ready) return; o.ready = true;
      try {
        o.blob = await (await fetch($("img", o.sec).src)).blob(); const im = await createImageBitmap(o.blob), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 4; g.drawImage(im, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data, m = [0, 1, 2].map((k) => { let s = 0; for (let i = k; i < 64; i += 4) s += d[i]; return Math.pow(s / 16 / 255, 2.2); });
        E.setShot(o.wall, im, m); const P = o.ins && o.ins.patch;
        if (P) { const k = im.width / 1440, x = Math.floor(P.x * k), y = Math.floor(P.y * k), w = Math.ceil(P.w * k) + 2, h = Math.ceil(P.h * k) + 2, cv = document.createElement("canvas"); cv.width = w; cv.height = h; o.patch = { k, x, y, dx: P.x * k - x, dy: P.y * k - y, cv, c: cv.getContext("2d", { alpha: false }), back: await createImageBitmap(im, x, y, w, h), dg: await grab(P.font), wait: 0 }; }
        im.close && im.close();
      } catch (e) { o.ready = false; }
    }
    const pause = (n) => new Promise((res) => { const f = () => (--n < 0 ? res() : requestAnimationFrame(f)); f(); });
    async function load(again) { if (again) { list.forEach((o) => { o.ready = false; o.sig = ""; o.fresh = true; }); front = null; carve(); } for (const o of list) { await picture(o); await pause(3); near(); } } // one after the other, so that no frame gets long
    /* the drawings of the insides are big: only the project in front and its neighbours have theirs */
    function near() { const n = flight.stops[flight.state.near]; list.forEach((o) => { const d = Math.abs(o.stop.i - (n ? n.i : 0)); if (d <= 1) study(o); else if (d > 2 && o.pics) { ["line", "dark"].forEach((k) => o.pics[k].close && o.pics[k].close()); o.pics = null; } }); }
    async function study(o) { if (o.pics || o.busy || !o.ins || !o.blob) return; o.busy = true; try { o.pics = await G.draught(o.blob); } catch (e) { /* the screen stays as it is */ } o.busy = false; }

    /* ==========================================================
       The inside of the project in front, thirty pictures a second
       ========================================================== */
    const stage = list.some((o) => o.ins) ? G.createStage() : null, SP = { n: 0, a: new Float32Array(16), c: new Float32Array(16), d: new Float32Array(16) }, disp = (v) => Math.pow(v, 1 / 2.2); let front = null, beat = 0;
    function sprites(o) { const l = o.ins.sprites && F.k < 1 ? o.ins.sprites().slice(0, 4) : []; l.forEach((q, i) => { SP.a.set(q.slice(0, 4), i * 4); SP.c.set([...q[5].map(disp), q[4]], i * 4); SP.d.set(q.slice(6, 10), i * 4); }); SP.n = l.length; o.wall.sprites = SP; }
    function breathe(o, dt) {
      const w = o.wall, r = w.shot, P = drop.ptr, u = (P.x - r.x) / r.w, v = (P.y - r.y) / r.h;
      if (front !== o) { if (front && front.wall) front.wall.sprites = null; front = o; beat = 9; if (o.ins.reset) o.ins.reset(); }
      if (o.ins.step) o.ins.step(dt); sprites(o);
      const T = o.patch; if (T && F.k < 1 && (T.wait += dt) > 0.07) { T.wait = 0; T.c.setTransform(1, 0, 0, 1, 0, 0); T.c.drawImage(T.back, 0, 0); T.c.setTransform(1, 0, 0, 1, T.dx, T.dy); o.ins.patch.draw(T.c, T.k, T.dg); E.patchShot(w, T.cv, T.x, T.y); }
      beat += dt; if (beat < (S.level > 1 ? 0.048 : 0.030)) return;
      stage.size(Math.min(1280, r.w * S.dpr * (S.level > 2 ? 0.7 : 1)), 0, r.w); stage.deep = F.o === o ? F.deep : 0; stage.vx = 720 + S.mx * 250; stage.vy = 450 + S.my * 140; const own = P.mouse && u > 0 && u < 1 && v > 0 && v < 1; stage.px = own ? u * 1440 : -1; stage.py = own ? v * 900 : -1;
      stage.draw(o, Math.min(beat, 0.1)); E.setLive(stage.cv); beat = 0; S.live = { wall: w, x: r.x, y: r.y, w: r.w, h: r.h };
    }

    /* ==========================================================
       The flood: the drop melts, its amber runs over the whole screen, then the page opens into depth. And back
       ========================================================== */
    const F = { o: null, k: 0, x: 0, y: 0, deep: 0, fast: false, rip: new Float32Array(16), slot: 0, last: [0, 0], wait: 0 };
    function flip(o, v, at) {
      if (!o.ins || o.open === v) return; if (!solid()) return plain(o, v);
      if (v && (!o.pics || !flight.state.rest || (F.o && F.o !== o))) return; // nothing to show yet, or on the way
      const r = o.wall.shot, p = at || (v ? drop.m : { x: r.x + r.w * (0.5 + 0.2 * Math.sin(S.time)), y: r.y + r.h * 0.5 }), m = 0.13; o.open = v; o.bt.setAttribute("aria-checked", String(v)); o.sec.classList.toggle("is-in", v);
      if (v || F.k > 0.98) { F.x = clamp(p.x, r.x + r.w * m, r.x + r.w * (1 - m)); F.y = clamp(p.y, r.y + r.h * m, r.y + r.h * (1 - m)); } F.o = o; F.fast = false; chime(v ? "soak" : "drain", 0, F.x / S.W);
    }
    function shut() { // no amber in any project, at once: the picture was taken away, or you are suddenly at another place
      const o = F.o; if (o) { o.open = false; o.bt.setAttribute("aria-checked", "false"); o.sec.classList.remove("is-in"); F.o = null; F.k = F.deep = 0; S.big = null; S.pool = drop.pool = 0; F.rip.fill(0); } plain(null, false);
    }
    function flood(dt) {
      const o = F.o; if (!o) return; if (o.open && flight.stops[flight.state.near] !== o.stop) return shut(); const w = o.wall, r = w.shot, [sx, sy] = w.sh[1], z = E.zOf(w), on = o.open;
      if (on) { if (F.k > 0 || drop.whole && Math.hypot(drop.m.x - F.x, drop.m.y - F.y) < S.R * 0.55) F.k = Math.min(1, F.k + dt / 1.15); if (F.k > 0.62) F.deep = Math.min(1, F.deep + dt / 1.7); }
      else { F.deep = Math.max(0, F.deep - dt / (F.fast ? 0.18 : 0.5)); if (F.deep < 0.45 || F.fast) F.k = Math.max(0, F.k - dt / (F.fast ? 0.42 : 0.9)); }
      if (!on && F.k <= 0) { F.o = null; F.k = F.deep = 0; S.big = null; S.pool = 0; drop.pool = 0; F.rip.fill(0); return; }
      const far = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => Math.hypot(r.x + r.w * i - F.x, r.y + r.h * j - F.y))) * 1.13 + 60, pool = smooth(0.02, 0.56, F.k), hz = r.d / 2 + 0.6; S.pool = pool; drop.pool = pool;
      S.big = F.k <= 0 ? null : { x: r.x + r.w / 2 + sx, y: r.y + r.h / 2 + sy, z: z - r.d + hz, hz, hw: r.w / 2, hh: r.h / 2, c: r.c, px: F.x + sx, py: F.y + sy, pr: F.k >= 1 ? 1e4 : mix(S.R0 * 0.18, far, Math.pow(smooth(0, 1, F.k), 0.82)), rip: F.rip };
      /* a hand over the surface leaves waves */
      const P = drop.ptr, q = F.rip; for (let i = 0; i < 4; i++) { q[i * 4 + 2] += dt; q[i * 4 + 3] *= Math.exp(-dt * 1.7); } F.wait -= dt;
      if (P.mouse && F.k > 0.7 && F.wait <= 0 && P.x > r.x && P.x < r.x + r.w && P.y > r.y && P.y < r.y + r.h) { const d = Math.hypot(P.x - F.last[0], P.y - F.last[1]); if (d > 34) { ripple(P.x, P.y, clamp(d / 900, 0.05, 0.16)); F.wait = 0.16; F.last = [P.x, P.y]; if (d > 90) chime("wave", d / 400, P.x / S.W); } }
    }
    function ripple(x, y, v) { F.rip.set([x, y, 0, v], F.slot * 4); F.slot = (F.slot + 1) % 4; }

    /* ---------- every frame ---------- */
    function step(dt) {
      if (stage) flood(dt);
      const n = flight.stops[flight.state.near], o = n && list.find((q) => q.stop === n), close = o && o.ins && o.pics && Math.abs(E.zOf(o.wall)) < S.camZ * 0.22;
      if (close) breathe(o, dt); else if (front) { front.wall.sprites = null; front = null; S.live = null; }
      list.forEach((q) => { const to = q.open ? 1 : 0; if (!q.bead || q.turn === to) return; q.turn += (to - q.turn) * (1 - Math.exp(-dt * 11)); if (Math.abs(q.turn - to) < 0.004) q.turn = to; const b = drop.dots().find((d) => d.wall === q.wall && d.key === "xr"); if (b) b.ax = q.bead.x - 13 + q.turn * 26; });
    }
    function on(name) { if (name === "leave" && F.o) { const o = F.o; o.open = false; o.bt.setAttribute("aria-checked", "false"); o.sec.classList.remove("is-in"); F.fast = true; } near(); }
    function tap() { const n = flight.stops[flight.state.i], o = list.find((q) => q.stop === n), r = o && o.wall.shot, m = drop.m; if (r && flight.state.rest && m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h) flip(o, !o.open); } // a finger has touched the drop itself

    /* ==========================================================
       Without 3D the same drawing lies over the picture, a filter gives it the colours of amber
       ========================================================== */
    let plan = null;
    async function plain(o, v) {
      if (plan) { cancelAnimationFrame(plan.id); stage.cv.remove(); plan.o.open = false; plan.o.bt.setAttribute("aria-checked", "false"); plan.o.sec.classList.remove("is-in"); plan = null; } if (!v) return;
      if (!$("#amber")) document.body.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="amber" color-interpolation-filters="sRGB"><feColorMatrix values=".50 .55 .62 0 .44  .40 .62 .66 0 .20  .16 .44 .40 0 .08  0 0 0 1 0"/></filter></svg>');
      o.open = true; o.bt.setAttribute("aria-checked", "true"); o.sec.classList.add("is-in"); const me = plan = { o, id: 0 }; if (!o.blob) o.blob = await (await fetch($("img", o.sec).src)).blob(); if (!o.pics) o.pics = await G.draught(o.blob); if (plan !== me) return;
      const r = o.screen.getBoundingClientRect(), still = K.env.reduced; stage.size(Math.min(1280, r.width * Math.min(devicePixelRatio || 1, 2)), 0, r.width); stage.cv.setAttribute("aria-hidden", "true"); o.screen.append(stage.cv); stage.deep = still ? 1 : 0; if (still) { if (o.ins.step) for (let i = 0; i < 90; i++) o.ins.step(0.03); stage.t = 5; stage.draw(o, 0.03); return; }
      let last = performance.now(); (function go(now) { if (plan !== me) return; me.id = requestAnimationFrame(go); const dt = (now - last) / 1000; if (dt < 0.03) return; last = now; if (document.hidden) return; stage.deep = Math.min(1, stage.deep + dt / 1.7); if (o.ins.step) o.ins.step(Math.min(dt, 0.1)); stage.draw(o, Math.min(dt, 0.1)); })(last);
    }

    const fitAll = () => { texts(); list.forEach(fitTitle); }; // the page without 3D
    return { list, texts, fitAll, layout, load, step, on, tap, flip, quit: shut, F, stage };
  };
})();
