/* ==========================================================
   Style menu: a full-screen select screen opened by any [data-style-open] element.
   Needs styles.js (registry) and i18n.js (texts). Plays sounds through window.SFX when it is there.
   No libraries: CSS transitions + the Web Animations API.
   ========================================================== */
(function () {
  "use strict";
  var ST = window.STYLES;
  if (!ST) return;
  var T = window.I18N || {};
  var html = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(.22,1,.36,1)";

  function lang() { return T[html.lang] ? html.lang : "ru"; }
  function t(k, vars) {
    var l = lang(), s = (T[l] && T[l][k]) || (T.ru && T.ru[k]) || k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace("{" + v + "}", vars[v]); });
    return s;
  }
  function pick(o) { return o ? o[lang()] || o.ru : ""; }
  function img(id, size) { return ST.root + "media/styles/" + id + "-" + size + ".webp"; }
  function sfx(name, arg) { if (window.SFX && window.SFX.play) window.SFX.play(name, arg); }
  function onColor(hex) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#08080a" : "#ffffff";
  }

  /* ---------- sounds (registered once into sound.js) ---------- */
  function registerSounds() {
    var S = window.SFX;
    if (!S || !S.register || !S.lib || S.has && S.has("sw-move")) return;
    var tone = S.lib.tone, noise = S.lib.noise;
    S.register("sw-move", function (i) {
      tone({ f: 520 + (i || 0) * 38, type: "square", dur: 0.05, vol: 0.05, lp: 2600, rel: 0.03 });
      noise({ dur: 0.02, vol: 0.04, type: "highpass", f: 4000, rel: 0.015 });
    });
    S.register("sw-open", function () {
      noise({ dur: 0.4, vol: 0.12, type: "bandpass", f: 300, f2: 3000, q: 1.2, a: 0.06, rel: 0.25 });
      tone({ f: 110, f2: 55, type: "sine", dur: 0.3, vol: 0.22 });
      [392, 523, 659].forEach(function (f, k) { tone({ f: f, type: "triangle", t: 0.12 + k * 0.05, dur: 0.18, vol: 0.06 }); });
    });
    S.register("sw-close", function () {
      noise({ dur: 0.25, vol: 0.09, type: "bandpass", f: 2600, f2: 400, q: 1.2, a: 0.02, rel: 0.18 });
    });
    S.register("sw-ok", function () {
      [523, 784, 1047, 1568].forEach(function (f, k) { tone({ f: f, type: "triangle", t: k * 0.045, dur: 0.5 - k * 0.06, vol: 0.08, rel: 0.3 }); });
      noise({ t: 0.05, dur: 0.7, vol: 0.12, type: "bandpass", f: 500, f2: 5000, q: 0.8, a: 0.2, rel: 0.4 });
      tone({ f: 70, f2: 40, type: "sine", t: 0.02, dur: 0.5, vol: 0.3 });
    });
    S.register("sw-no", function () {
      tone({ f: 150, type: "square", dur: 0.09, vol: 0.07, lp: 900 });
      tone({ f: 120, type: "square", t: 0.11, dur: 0.14, vol: 0.07, lp: 900 });
    });
    S.register("sw-roll", function (i) {
      tone({ f: 900 + (i % 5) * 90, type: "triangle", dur: 0.04, vol: 0.06 });
    });
  }

  /* ---------- markup ---------- */
  var root, roster, cur, layers, ambient, nameEl, lineEl, tagEl, goBtn, countEl, closeBtn, keysEl, titleEl;
  var tiles = [], focusIdx = 0, isOpen = false, opener = null, busy = false, rolling = false;
  var items = ST.list.concat([{ id: "random" }]);

  function ensureFonts() {
    var has = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) { return /vendor\/fonts\.css/.test(l.href); });
    if (has) return;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = ST.root + "assets/vendor/fonts.css";
    document.head.appendChild(l);
  }

  function build() {
    if (root) return;
    ensureFonts();
    registerSounds();
    root = document.createElement("div");
    root.className = "sw";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "swTitle");
    root.setAttribute("data-lenis-prevent", "");
    root.innerHTML =
      '<div class="sw__bg" aria-hidden="true"><img alt=""><i class="sw__glow"></i></div>' +
      '<header class="sw__top"><div class="sw__head"><p class="sw__title" id="swTitle"></p><span class="sw__count"></span></div>' +
      '<button class="sw__close" type="button" data-sfx="none"><span>Esc</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="sw__stage"><div class="sw__info"><p class="sw__tag"></p><h2 class="sw__name"></h2><p class="sw__line"></p>' +
      '<button class="sw__go" type="button" data-sfx="none"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '<div class="sw__view" aria-hidden="true"><div class="sw__float"><div class="sw__screen"><div class="sw__layer is-base"><img alt=""></div><div class="sw__scan"></div><i class="sw__glare"></i></div></div></div></div>' +
      '<div class="sw__roster" role="listbox"></div>' +
      '<p class="sw__keys" aria-hidden="true"></p>';
    roster = root.querySelector(".sw__roster");
    layers = root.querySelector(".sw__screen");
    ambient = root.querySelector(".sw__bg img");
    nameEl = root.querySelector(".sw__name");
    lineEl = root.querySelector(".sw__line");
    tagEl = root.querySelector(".sw__tag");
    goBtn = root.querySelector(".sw__go");
    countEl = root.querySelector(".sw__count");
    closeBtn = root.querySelector(".sw__close");
    keysEl = root.querySelector(".sw__keys");
    titleEl = root.querySelector(".sw__title");

    items.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sw__tile" + (s.id === "random" ? " sw__tile--rand" : "") + (s.ready === false ? " is-locked" : "") + (s.id === ST.current ? " is-here" : "");
      b.setAttribute("role", "option");
      b.dataset.i = i;
      b.dataset.sfx = "none";
      b.style.setProperty("--i", i);
      if (s.id !== "random") { b.style.setProperty("--c", s.bg); b.style.setProperty("--a", s.accent); }
      b.innerHTML = '<span class="sw__face">' +
        (s.id === "random"
          ? '<span class="sw__dice" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
          : '<img src="' + img(s.id, "s") + '" alt="" loading="lazy" decoding="async">') +
        '<span class="sw__tname"></span>' +
        (s.ready === false ? '<span class="sw__lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>' : "") +
        (s.id === ST.current ? '<span class="sw__here" aria-hidden="true"></span>' : "") +
        "</span>";
      roster.appendChild(b);
      tiles.push(b);
    });
    cur = document.createElement("span");
    cur.className = "sw__cur";
    cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = "<b>P1</b>";
    roster.appendChild(cur);

    /* events */
    roster.addEventListener("pointerover", function (e) {
      var b = e.target.closest(".sw__tile");
      if (b && e.pointerType === "mouse" && !rolling) focusTile(+b.dataset.i, { sound: true });
    });
    roster.addEventListener("click", function (e) {
      var b = e.target.closest(".sw__tile");
      if (!b || rolling) return;
      var i = +b.dataset.i;
      // touch: the first tap previews, the big button (or a second tap) opens
      if (e.pointerType === "touch" || (e.detail && lastPointer === "touch")) {
        if (i !== focusIdx) { focusTile(i, { sound: true }); return; }
      }
      focusTile(i);
      choose(i, b);
    });
    var lastPointer = "mouse";
    roster.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; });
    goBtn.addEventListener("click", function () { if (!rolling) choose(focusIdx, tiles[focusIdx]); });
    closeBtn.addEventListener("click", close);
    root.addEventListener("keydown", onKey);
    if (!reduced) root.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      root.style.setProperty("--tx", ((e.clientX / innerWidth) - 0.5).toFixed(3));
      root.style.setProperty("--ty", ((e.clientY / innerHeight) - 0.5).toFixed(3));
    });
    addEventListener("resize", function () { if (isOpen) placeCursor(true); });
    document.addEventListener("sha:lang", function () { if (root) renderTexts(); });
    document.body.appendChild(root);
  }

  function renderTexts() {
    var ready = ST.list.filter(function (s) { return s.ready; }).length;
    titleEl.textContent = t("sw.title");
    countEl.textContent = t("sw.ready", { n: ready, m: ST.list.length });
    closeBtn.setAttribute("aria-label", t("sw.close"));
    keysEl.textContent = t("sw.keys");
    root.setAttribute("aria-label", t("sw.title"));
    tiles.forEach(function (b, i) {
      var s = items[i];
      var n = s.id === "random" ? t("sw.random") : pick(s.name);
      b.querySelector(".sw__tname").textContent = n;
      b.setAttribute("aria-label", n + (s.ready === false ? ", " + t("sw.soon") : s.id === ST.current ? ", " + t("sw.here") : ""));
    });
    showInfo(focusIdx, false);
  }

  /* ---------- focus + preview ---------- */
  function focusTile(i, opt) {
    opt = opt || {};
    if (i < 0 || i >= tiles.length) return;
    var changed = i !== focusIdx;
    focusIdx = i;
    tiles.forEach(function (b, k) { b.classList.toggle("is-focus", k === i); b.setAttribute("aria-selected", String(k === i)); });
    if (opt.keyboard) tiles[i].focus({ preventScroll: true });
    if (opt.keyboard || opt.scroll) tiles[i].scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    placeCursor(opt.instant);
    if (changed || opt.force) {
      if (opt.sound) sfx("sw-move", i % 7);
      showInfo(i, !opt.instant);
    }
  }

  function placeCursor(instant) {
    var b = tiles[focusIdx];
    if (!b || !cur) return;
    if (instant) cur.style.transition = "none";
    cur.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
    cur.style.width = b.offsetWidth + "px";
    cur.style.height = b.offsetHeight + "px";
    if (instant) { void cur.offsetWidth; cur.style.transition = ""; }
  }

  var scrambleRAF = 0;
  function scramble(el, text) {
    cancelAnimationFrame(scrambleRAF);
    if (reduced) { el.textContent = text; return; }
    var pool = /[а-яё]/i.test(text) ? "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ" : "ABCDEFGHKLMNOPRSTUVXYZ";
    var start = performance.now(), dur = 420;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), out = "";
      for (var k = 0; k < text.length; k++) {
        var c = text[k];
        out += (c === " " || c === "-" || k / text.length < p * 1.15) ? c : pool[(Math.random() * pool.length) | 0];
      }
      el.textContent = out;
      if (p < 1) scrambleRAF = requestAnimationFrame(step); else el.textContent = text;
    })(start);
  }

  function showInfo(i, animate) {
    var s = items[i];
    var isRand = s.id === "random";
    var accent = isRand ? "#f3f3f5" : s.accent;
    root.style.setProperty("--a", accent);
    root.style.setProperty("--on-a", onColor(accent));
    tagEl.textContent = isRand ? t("sw.randomTag") : pick(ST.worlds[s.world]);
    var name = isRand ? t("sw.random") : pick(s.name);
    if (animate) scramble(nameEl, name); else nameEl.textContent = name;
    lineEl.textContent = isRand ? t("sw.randomLine") : pick(s.line);
    var state = isRand ? "random" : s.id === ST.current ? "here" : s.ready ? "open" : "soon";
    goBtn.querySelector("span").textContent = t({ random: "sw.roll", here: "sw.here", open: "sw.open", soon: "sw.soon" }[state]);
    goBtn.dataset.state = state;
    goBtn.setAttribute("aria-disabled", String(state === "soon"));
    root.classList.toggle("is-soon", state === "soon");
    if (animate && !reduced) {
      [tagEl, lineEl, goBtn].forEach(function (el, k) {
        el.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 40 + k * 50, easing: EASE, fill: "backwards" });
      });
    }
    setPreview(isRand ? null : s, animate);
  }

  var previewId = null;
  function setPreview(s, animate) {
    var id = s ? s.id : "random";
    if (id === previewId) return;
    previewId = id;
    var base = layers.querySelector(".sw__layer.is-base");
    var src = s ? img(s.id, "l") : "";
    setAmbient(s);
    if (!s) {
      base.classList.add("is-random");
      base.querySelector("img").removeAttribute("src");
      return;
    }
    base.classList.remove("is-random");
    var probe = new Image();
    probe.decoding = "async";
    probe.src = src;
    var apply = function () {
      if (previewId !== id) return;
      if (!animate || reduced || !base.querySelector("img").getAttribute("src")) {
        base.querySelector("img").src = src;
        return;
      }
      // the new frame arrives in sliding bands, then becomes the base layer
      var bands = 6, fresh = document.createElement("div");
      fresh.className = "sw__layer sw__layer--bands";
      for (var k = 0; k < bands; k++) {
        var band = document.createElement("div");
        band.className = "sw__band";
        band.style.clipPath = "inset(" + (k * 100 / bands) + "% 0 " + (100 - (k + 1) * 100 / bands) + "% 0)";
        band.innerHTML = '<img alt="" src="' + src + '">';
        fresh.appendChild(band);
        band.animate([
          { transform: "translateX(" + (k % 2 ? 9 : -9) + "%)", opacity: 0, filter: "brightness(2.2) saturate(0)" },
          { transform: "none", opacity: 1, filter: "none" },
        ], { duration: 520, delay: k * 34, easing: EASE, fill: "backwards" });
      }
      layers.insertBefore(fresh, layers.querySelector(".sw__scan"));
      layers.animate([{ filter: "brightness(1.8)" }, { filter: "none" }], { duration: 380, easing: "ease-out" });
      setTimeout(function () {
        if (previewId === id) base.querySelector("img").src = src;
        setTimeout(function () { fresh.remove(); }, 60);
      }, 520 + bands * 34);
    };
    if (probe.complete) apply();
    else { probe.onload = apply; probe.onerror = apply; }
  }

  // the whole menu takes on the colors of the focused style through a heavily blurred copy of its frame
  function setAmbient(s) {
    if (!s) { ambient.style.opacity = 0; return; }
    ambient.src = img(s.id, "s");
    if (reduced) { ambient.style.opacity = ""; return; }
    ambient.style.opacity = "";
    ambient.animate([{ opacity: 0 }, { opacity: 0.42 }], { duration: 700, easing: "ease-out" });
  }

  /* ---------- choose ---------- */
  function choose(i, tile) {
    if (busy) return;
    var s = items[i];
    if (s.id === "random") return roll();
    if (s.id === ST.current) { sfx("sw-close"); return close(); }
    if (!s.ready) return deny(tile);
    go(s, tile);
  }

  function deny(tile) {
    sfx("sw-no");
    if (reduced) return;
    tile.animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }], { duration: 320, easing: "ease-out" });
    goBtn.animate([{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 260 });
  }

  function go(s, tile) {
    busy = true;
    sfx("sw-ok");
    var r = tile.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var px = Math.round(x / innerWidth * 100), py = Math.round(y / innerHeight * 100);
    if (reduced) { ST.go(s.id, { x: px, y: py }); return; }
    tile.classList.add("is-chosen");
    var wipe = document.createElement("div");
    wipe.className = "sw-wipe";
    wipe.style.setProperty("--c", s.bg);
    wipe.style.setProperty("--a", s.accent);
    wipe.innerHTML = "<i></i><i></i>";
    document.body.appendChild(wipe);
    var from = "circle(0px at " + x + "px " + y + "px)", to = "circle(150vmax at " + x + "px " + y + "px)";
    wipe.children[0].animate([{ clipPath: from }, { clipPath: to }], { duration: 640, delay: 160, easing: "cubic-bezier(.7,0,.3,1)", fill: "both" });
    var a = wipe.children[1].animate([{ clipPath: from }, { clipPath: to }], { duration: 640, delay: 260, easing: "cubic-bezier(.7,0,.3,1)", fill: "both" });
    a.onfinish = function () { ST.go(s.id, { x: px, y: py }); };
    // a back/forward cache restore must not land on a covered page
    addEventListener("pageshow", function once(e) { if (e.persisted) { wipe.remove(); busy = false; tile.classList.remove("is-chosen"); removeEventListener("pageshow", once); } });
  }

  function roll() {
    var pool = [];
    items.forEach(function (s, i) { if (s.ready && s.id !== ST.current && s.id !== "random") pool.push(i); });
    if (!pool.length) {
      deny(tiles[focusIdx]);
      lineEl.textContent = t("sw.onlyOne");
      return;
    }
    var target = pool[(Math.random() * pool.length) | 0];
    if (reduced) { focusTile(target, { force: true }); return go(items[target], tiles[target]); }
    rolling = true;
    root.classList.add("is-rolling");
    var steps = 14 + ((Math.random() * 6) | 0), k = 0, idx = focusIdx;
    (function hop() {
      k++;
      if (k >= steps) {
        focusTile(target, { force: true });
        sfx("sw-move", 6);
        root.classList.remove("is-rolling");
        setTimeout(function () { rolling = false; go(items[target], tiles[target]); }, 650);
        return;
      }
      do { idx = (Math.random() * (tiles.length - 1)) | 0; } while (idx === focusIdx);
      focusTile(idx);
      sfx("sw-roll", k);
      setTimeout(hop, 45 + Math.pow(k / steps, 3) * 260);
    })();
  }

  /* ---------- keyboard ---------- */
  function cols() {
    var top = tiles[0].offsetTop, n = 0;
    while (n < tiles.length && tiles[n].offsetTop === top) n++;
    return n || 1;
  }
  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); if (!rolling) close(); return; }
    if (e.key === "Tab") { trap(e); return; }
    if (rolling) return;
    var c = cols(), n = tiles.length, i = focusIdx;
    var map = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowDown: Math.min(n - 1, i + c), ArrowUp: Math.max(0, i - c), Home: 0, End: n - 1 };
    if (e.key in map) { e.preventDefault(); focusTile(map[e.key], { keyboard: true, sound: true }); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.closest(".sw__tile")) { e.preventDefault(); choose(focusIdx, tiles[focusIdx]); }
  }
  function trap(e) {
    var f = [tiles[focusIdx], goBtn, closeBtn];
    var k = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }

  /* ---------- open / close ---------- */
  function open(from) {
    if (isOpen) return;
    build();
    hideHint(true);
    opener = from || document.activeElement;
    isOpen = true;
    busy = false;
    renderTexts();
    var start = Math.max(0, items.findIndex(function (s) { return s.id === ST.current; }));
    root.hidden = false;
    root.classList.remove("is-closing");
    void root.offsetWidth;
    root.classList.add("is-open");
    html.classList.add("sw-lock");
    document.dispatchEvent(new CustomEvent("sha:modal", { detail: true }));
    focusIdx = -1;
    previewId = null;
    focusTile(start, { instant: true, force: true });
    tiles[start].focus({ preventScroll: true });
    tiles[start].scrollIntoView({ block: "nearest" });
    sfx("sw-open");
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    sfx("sw-close");
    root.classList.remove("is-open");
    root.classList.add("is-closing");
    html.classList.remove("sw-lock");
    document.dispatchEvent(new CustomEvent("sha:modal", { detail: false }));
    setTimeout(function () { if (!isOpen) { root.hidden = true; root.classList.remove("is-closing"); } }, reduced ? 0 : 340);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-style-open]");
    if (!b) return;
    e.preventDefault();
    open(b);
  });

  /* ---------- one-time hint for new visitors ---------- */
  var hint = null, hintTimer = 0;
  function hideHint(seen) {
    clearTimeout(hintTimer);
    if (seen) { try { localStorage.setItem("styleHint", "1"); } catch (e) { /* ignore */ } }
    if (!hint) return;
    var h = hint;
    hint = null;
    document.querySelectorAll("[data-style-open].is-hinted").forEach(function (b) { b.classList.remove("is-hinted"); });
    h.classList.remove("is-on");
    setTimeout(function () { h.remove(); }, 400);
  }
  function showHint() {
    if (html.hasAttribute("data-no-hint")) return; // the main page stays quiet: its link to the menu is in the footer
    var ready = ST.list.filter(function (s) { return s.ready; }).length;
    var force = /[?&]hint\b/.test(location.search);
    var seen = false;
    try { seen = localStorage.getItem("styleHint") === "1"; } catch (e) { /* ignore */ }
    if ((seen || ready < 2) && !force) return;
    var btn = Array.prototype.find.call(document.querySelectorAll("[data-style-open]"), function (b) { return b.offsetParent !== null; });
    if (!btn) return;
    hint = document.createElement("div");
    hint.className = "sw-hint";
    hint.setAttribute("role", "status");
    hint.innerHTML = '<p></p><div class="sw-hint__row"><button type="button" class="sw-hint__go" data-sfx="none"></button><button type="button" class="sw-hint__x" data-sfx="none"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><i class="sw-hint__arrow"></i>';
    hint.querySelector("p").textContent = t("sw.hint", { n: Math.max(ready, 2) });
    hint.querySelector(".sw-hint__go").textContent = t("sw.hintGo");
    hint.querySelector(".sw-hint__x").setAttribute("aria-label", t("sw.close"));
    hint.querySelector(".sw-hint__go").addEventListener("click", function () { open(btn); });
    hint.querySelector(".sw-hint__x").addEventListener("click", function () { hideHint(true); });
    document.body.appendChild(hint);
    var r = btn.getBoundingClientRect(), w = hint.offsetWidth;
    var left = Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
    hint.style.left = left + "px";
    hint.style.top = (r.bottom + 14) + "px";
    hint.style.setProperty("--ax", (r.left + r.width / 2 - left) + "px");
    btn.classList.add("is-hinted");
    var el = hint; // a scroll may close the hint before the next frame
    requestAnimationFrame(function () { el.classList.add("is-on"); });
    hintTimer = setTimeout(function () { hideHint(true); }, 11000);
    addEventListener("scroll", function once() { if (scrollY > 200) { hideHint(true); removeEventListener("scroll", once); } }, { passive: true });
  }
  // wait until the page's own intro (the F1 loader) is gone
  function whenReady(fn) {
    var tries = 0;
    (function check() {
      if (!document.body.classList.contains("is-loading") && !document.getElementById("loader")) return setTimeout(fn, 2600);
      if (++tries < 60) setTimeout(check, 500);
    })();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { whenReady(showHint); });
  else whenReady(showHint);

  window.STYLE_MENU = { open: open, close: close };
})();
