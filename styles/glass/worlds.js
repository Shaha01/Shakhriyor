/* ==========================================================
   НАСКВОЗЬ · worlds
   The thread inside the amber. This site exists in other styles too, and every bubble on the thread keeps one of them, alive:
   the start lights go on, the needle of the radio swings, dots gather into a face. Press a bubble and the camera flies into it,
   the next thing you see is that style.
   The list comes from assets/js/styles.js: a new style that is "ready" gets its bubble by itself. The last bubble has not set yet,
   in it the styles that are still in the making show through.
   The pictures are drawn by deep.js (GLOBE), places on the thread belong to dive.js.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, ST = window.STYLES, { clamp, mix, smooth } = G.util;

  K.addStrings({
    ru: { "v.path": "Этот сайт в других стилях", "v.open": "Открыть стиль", "v.all": "Все стили", "v.soon": "в работе", "v.more": "Скоро ещё {n}", "v.wet": "{a}, {b}, {c} и другие. Эта капля ещё не застыла." },
    en: { "v.path": "This site in other styles", "v.open": "Open style", "v.all": "All styles", "v.soon": "in the making", "v.more": "{n} more to come", "v.wet": "{a}, {b}, {c} and others. This drop has not set yet." },
    uz: { "v.path": "Bu sayt boshqa uslublarda", "v.open": "Uslubni ochish", "v.all": "Barcha uslublar", "v.soon": "jarayonda", "v.more": "Yana {n} tasi yo'lda", "v.wet": "{a}, {b}, {c} va boshqalar. Bu tomchi hali qotmagan." },
  });

  /* fx: what lives in the bubble (numbers of the scenes in deep.js, 0 = a still picture), glow: the light it throws into the resin.
     pic: shots/w-<id>.webp, a clean frame and its depth side by side. A style without an entry here shows its preview from the style menu */
  const OWN = {
    f1: { fx: 1, glow: [1, 0.10, 0.09] }, manga: { fx: 2, pic: 1, glow: [1, 0.94, 0.84] }, radio: { fx: 3, pic: 1, glow: [1, 0.62, 0.20] }, blackhole: { fx: 4, pic: 1, glow: [0.72, 0.34, 1] },
    dots: { fx: 5, pic: 1, glow: [0.62, 0.68, 1] }, oasis: { fx: 6, pic: 1, glow: [0.24, 0.90, 0.80] }, galaxy: { fx: 7, pic: 1, glow: [0.52, 0.62, 1] }, opening: { fx: 9, pic: 1, glow: [1, 0.24, 0.34] },
    tunnel: { fx: 10, pic: 1, glow: [0.62, 0.30, 1] }, neural: { fx: 11, pic: 1, glow: [0.30, 1, 0.52] }, openworld: { fx: 12, pic: 1, glow: [1, 0.36, 0.52] },
    summon: { fx: 13, pic: 1, glow: [0.18, 0.66, 1] },
    arsenal: { fx: 14, pic: 1, glow: [1, 0.36, 0.08] },
    garage: { fx: 15, pic: 1, glow: [0.22, 1, 0.70] },
    core: { fx: 16, pic: 1, glow: [0.56, 0.36, 1] },
  };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255); }, say = (o) => o ? o[K.lang()] || o.en : "", shot = (id, s) => ST.root + "media/styles/" + id + "-" + s + ".webp";
  const FLY = 1.15; // seconds from the press to the other style

  G.createWorlds = function ({ chime, ol }) {
    const list = ST.list.filter((s) => s.ready && s.id !== ST.current).map((s) => ({ s, id: s.id, fx: 0, glow: rgb(s.accent), ...OWN[s.id], href: ST.href(s) })), soon = ST.list.filter((s) => !s.ready && s.id !== ST.current);
    if (soon.length) list.push({ id: "soon", fx: 8, glow: [1, 0.56, 0.12], wet: 1, soon });
    list.forEach((w) => { w.seen = 0; w.T = -1; w.on = false; w.hot = 0; w.src = w.pic ? `shots/w-${w.id}.webp` : w.s ? shot(w.id, "s") : ""; });

    /* the same list with and without 3D: on the plain page the bubbles are round pictures */
    ol.innerHTML = list.map((w, i) => `<li class="${i % 2 ? "is-odd" : ""}" data-world="${w.id}">` + (w.s ? `<a class="bead" href="${w.href}" tabindex="-1" aria-hidden="true"></a>` : `<button class="bead" type="button" tabindex="-1" aria-hidden="true" data-style-open></button>`) + `<p class="path__kind"></p><h3></h3><p class="path__line"></p>` + (w.s ? `<a class="pill" href="${w.href}"></a>` : `<button class="pill" type="button" data-style-open aria-haspopup="dialog"></button>`) + "</li>").join("");
    const lis = [...ol.children]; lis.forEach((e, i) => { const w = list[i], b = e.children[0]; w.li = e; if (w.pic || w.fx === 1) b.style.setProperty("--pic", `url("shots/w-${w.id}.webp")`); else if (w.s) { b.style.setProperty("--pic", `url("${shot(w.id, "s")}")`); b.classList.add("is-whole"); } });
    function texts() {
      list.forEach((w, i) => { const [, kind, name, line, go] = lis[i].children; if (w.s) { name.textContent = say(w.s.name); kind.textContent = say(ST.worlds[w.s.world]); line.textContent = say(w.s.line); go.textContent = K.t("v.open"); go.setAttribute("aria-label", K.t("v.open") + ": " + name.textContent); return; }
        const n = w.soon.map((s) => say(s.name)); kind.textContent = K.t("v.soon"); name.textContent = K.t("v.more").replace("{n}", n.length); line.textContent = n.length > 3 ? K.t("v.wet").replace("{a}", n[0]).replace("{b}", n[1]).replace("{c}", n[2]) : n.join(", ") + "."; go.textContent = K.t("v.all"); });
    }

    /* ---------- pictures: fetched when the visitor is on the way, one by one ---------- */
    const W = { list, lis, texts, load, enter, step, leaving: null, big: 0, put: null, putBig: null, get asked() { return asked; } }; let asked = false;
    const image = async (f) => createImageBitmap(await (await fetch(f)).blob()), nap = (ms) => new Promise((r) => setTimeout(r, ms));
    async function load(again, from = 0) {
      if (!W.put || (asked && !again)) return; asked = true;
      for (const i of list.map((w, i) => i).sort((a, b) => Math.abs(a - from) - Math.abs(b - from))) { const w = list[i]; if (w.fx === 1) { w.given = true; continue; } try { const im = w.soon ? await sheet(w.soon) : await image(w.src); W.put(i, im); w.given = true; } catch (e) { console.warn("glass world", w.id, e); } await nap(30); }
    }
    async function sheet(l) { // previews of the styles to come on one picture, 4 x 2
      const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), n = Math.min(8, l.length); for (let k = 0; k < 8; k++) { const im = await image(shot(l[k % n].id, "s")), s = Math.min(im.width, im.height) * 0.70; g.drawImage(im, (im.width - s) * 0.56, (im.height - s) * 0.66, s, s, (k % 4) * 256, Math.floor(k / 4) * 256, 256, 256); await nap(8); } return c;
    }

    /* ---------- through the bubble into another style ---------- */
    let sheetEl = null, back = 0; const html = document.documentElement;
    function enter(i, fly) { // fly: there is a bubble on the screen to fly into
      const w = list[i]; if (W.leaving) return; if (!fly) { ST.go(w.id, { x: 50, y: 50 }); return; }
      W.leaving = { i, t: 0, done: false }; W.big = 0; html.classList.add("is-leaving"); chime("dive", 0, 0.5); image(shot(w.id, "l")).then((im) => { if (W.leaving && W.leaving.i === i && W.putBig) { W.putBig(im); W.big = 0.001; } }).catch(() => {});
      sheetEl = document.createElement("div"); sheetEl.className = "leave"; sheetEl.style.background = w.s.bg; document.body.appendChild(sheetEl); back = setTimeout(stay, 9000);
    }
    function stay() { clearTimeout(back); if (sheetEl) sheetEl.remove(); sheetEl = null; W.leaving = null; html.classList.remove("is-leaving"); } // the page is still here, or somebody came back to it
    addEventListener("pageshow", (e) => { if (e.persisted) stay(); });
    ol.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); const i = lis.findIndex((l) => l.contains(a)); enter(i, W.canFly ? W.canFly(i) : false); });
    lis.forEach((l, i) => l.querySelectorAll("a,button").forEach((b) => { for (const [n, v] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]]) b.addEventListener(n, () => { list[i].on = !!v; }); }));

    /* ---------- every frame. here: the bubble you stand at (-1 = none), u: where you are on the thread, d: how far it is ---------- */
    function step(dt, here, u, d) {
      list.forEach((w, i) => {
        if (w.given && w.seen < 1) w.seen = Math.min(1, w.seen + dt / 0.7); w.hot += ((w.on && i === here ? 1 : 0) - w.hot) * (1 - Math.exp(-dt * 9)); if (i !== here) { w.T = w.T >= 0 && d < 2.3 && Math.abs(i - u) < 1.3 ? w.T + dt : -1; return; }
        const a = w.T < 0 ? -0.001 : w.T; w.T = Math.max(0, a + dt); voice(w, a, w.T);
      });
      const L = W.leaving; if (!L) return; L.t += dt; if (W.big) W.big = Math.min(1, W.big + dt / 0.25); if (sheetEl) sheetEl.style.opacity = smooth(FLY - 0.24, FLY - 0.02, L.t).toFixed(3); if (L.t > FLY && !L.done) { L.done = true; ST.go(list[L.i].id, { x: 50, y: 50 }); }
    }
    function voice(w, a, b) { const at = (t) => a < t && b >= t; if (w.fx !== 1) { if (at(0.05)) chime("world", w.fx, 0.5); return; } if (b > 10) return; for (let k = 0; k < 5; k++) if (at(0.5 + k * 0.5)) chime("lamp", k, 0.3 + k * 0.1); if (at(3.8)) chime("race", 0, 0.5); }
    /* where the bubble is on its way to the visitor: centre, radius, how far (0..1) */
    W.flight = (s, r, w, h) => { const k = clamp(W.leaving.t / FLY), e = k * k * (3 - 2 * k), end = Math.hypot(w, h) * 0.5 * 1.16; return { x: mix(s.x, w / 2, smooth(0, 0.7, k)), y: mix(s.y, h / 2, smooth(0, 0.7, k)), r: r * Math.pow(end / r, e), go: smooth(0.22, 0.86, k) }; };
    return W;
  };
})();
