/* ==========================================================
   KIT: shared data layer for style pages (styles/<id>/index.html).
   Every style draws its own markup and animations; texts, projects, links,
   the CV, the message form and sound settings come from here, so all styles
   stay in sync with config.js, i18n.js and github.js.
   Needs: styles.js, config.js, i18n.js; optional: github.js, sound.js.

   Markup hooks (any style can use them):
     data-i18n="key"          innerHTML from i18n (base keys + KIT.addStrings)
     data-i18n-attr="aria-label:key,title:key"
     data-lang="ru|en|uz"     language buttons (get .is-active + aria-pressed)
     data-link="github|telegram|instagram|email|…"   href from SITE.links
     data-cv                  CV link for the current language
     data-age / data-age-num  "19 лет" / "19"
     data-year                current year
     data-repos               number of public repositories
     data-copy-email          copies the email, label switches to "Скопировано!"
     data-sound-toggle        mute / unmute (gets .is-on + aria-pressed)
   ========================================================== */
(function () {
  "use strict";

  var S = window.SITE, T = window.I18N, GH = window.GITHUB || { repos: {} };
  var ST = window.STYLES || { root: "../../" };
  var root = ST.root;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };
  var noop = function () {};
  var SFX = window.SFX || { supported: false, play: noop, isOn: function () { return false; }, toggle: noop, onChange: noop, register: noop, ambient: noop };

  /* ---------- paths ---------- */
  function url(p) { return !p ? "" : /^([a-z]+:|\/\/|#)/i.test(p) ? p : root + p; }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------- language ---------- */
  var lang = store.get("lang");
  if (!T[lang]) {
    var nl = (navigator.language || "ru").toLowerCase();
    lang = nl.indexOf("uz") === 0 ? "uz" : nl.indexOf("en") === 0 ? "en" : "ru";
  }
  var extra = { ru: {}, en: {}, uz: {} };
  function t(k, vars) {
    var s = extra[lang][k];
    if (s == null) s = T[lang] && T[lang][k];
    if (s == null) s = extra.ru[k];
    if (s == null) s = T.ru[k];
    if (s == null) s = k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.split("{" + v + "}").join(vars[v]); });
    return s;
  }
  function addStrings(dict) { Object.keys(dict).forEach(function (l) { extra[l] = extra[l] || {}; Object.assign(extra[l], dict[l]); }); }

  /* ---------- age / dates ---------- */
  function age() {
    var b = new Date(S.birthDate), n = new Date();
    var a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a;
  }
  function ageText(l) {
    var n = age();
    if ((l || lang) !== "ru") return t("age.unit", { n: n });
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return n + " год";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + " года";
    return n + " лет";
  }
  var locales = { ru: "ru-RU", en: "en-GB", uz: "uz-Latn-UZ" };
  function fmtDate(iso, opts) {
    if (!iso) return "";
    if (lang === "uz" && !opts) { // browsers have no short Uzbek months and print "M11"
      var d = new Date(iso);
      return d.getDate() + "-" + ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"][d.getMonth()] + " " + d.getFullYear();
    }
    try { return new Date(iso).toLocaleDateString(locales[lang], opts || { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return iso.slice(0, 10); }
  }

  /* ---------- projects ---------- */
  function projects() {
    return S.projects.map(function (p) {
      var gh = GH.repos[p.repo] || {};
      return {
        repo: p.repo,
        title: p.title,
        lang: p.lang,
        tag: p.tag,
        art: p.art,
        desc: (p.desc && (p.desc[lang] || p.desc.ru)) || gh.desc || t("projects.auto", { lang: p.lang }),
        preview: url(p.preview),
        demo: /^https?:\/\//i.test(p.demo || "") ? p.demo : "",
        code: "https://github.com/" + p.repo,
        stars: gh.stars == null ? null : gh.stars,
        commits: gh.commits || null,
        pushed: gh.pushed || null,
        updated: gh.pushed ? fmtDate(gh.pushed) : "",
      };
    });
  }
  function repoCount() { return (GH.user && GH.user.public_repos) || null; }

  /* ---------- apply to markup ---------- */
  var subs = [];
  function applyLang(l) {
    if (l && T[l]) lang = l;
    store.set("lang", lang);
    document.documentElement.lang = lang;
    document.title = t(document.body.getAttribute("data-title") || "meta.title");
    $$("[data-i18n]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n"));
      // texts are written for the site root (e.g. href="life.html"); style pages live two folders deeper
      $$("a[href]", el).forEach(function (a) {
        var h = a.getAttribute("href");
        if (h && !/^([a-z]+:|\/\/|\/|#)/i.test(h)) a.setAttribute("href", url(h));
      });
    });
    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var kv = pair.split(":");
        if (kv.length === 2) el.setAttribute(kv[0].trim(), t(kv[1].trim()));
      });
    });
    $$("[data-age]").forEach(function (el) { el.textContent = ageText(); });
    $$("[data-age-num]").forEach(function (el) { el.textContent = age(); });
    $$("[data-cv]").forEach(function (a) { a.href = url((S.cv && (S.cv[lang] || S.cv.en)) || ""); });
    $$("[data-lang]").forEach(function (b) {
      var on = b.getAttribute("data-lang") === lang;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    var rc = repoCount();
    if (rc && lang === "ru") { // the noun follows the number: 31 репозиторий, 33 репозитория, 35 репозиториев
      var r1 = rc % 10, r2 = rc % 100, noun = r1 === 1 && r2 !== 11 ? "публичный репозиторий" : r1 >= 2 && r1 <= 4 && (r2 < 12 || r2 > 14) ? "публичных репозитория" : "публичных репозиториев";
      $$('[data-i18n="projects.repos"]').forEach(function (el) { el.textContent = noun; });
    }
    syncSound();
    subs.forEach(function (fn) { fn(lang); });
    document.dispatchEvent(new CustomEvent("sha:lang", { detail: lang }));
  }
  function onLang(fn) { subs.push(fn); }

  function bindStatic() {
    $$("[data-link]").forEach(function (a) {
      var k = a.getAttribute("data-link");
      if (k === "email") a.href = "mailto:" + S.links.email;
      else if (S.links[k]) a.href = S.links[k];
    });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    var rc = repoCount();
    if (rc) $$("[data-repos]").forEach(function (el) { el.textContent = rc; });
    $$("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.getAttribute("data-lang")); SFX.play("blip"); });
    });
    $$("[data-copy-email]").forEach(function (b) {
      b.addEventListener("click", function () { copyEmail(b); });
    });
    $$("[data-sound-toggle]").forEach(function (b) {
      if (!SFX.supported) { b.hidden = true; return; }
      b.addEventListener("click", function () { SFX.toggle(); if (SFX.isOn()) setTimeout(function () { SFX.play("blip"); }, 60); });
    });
    SFX.onChange(syncSound);
  }

  function syncSound() {
    var on = SFX.isOn();
    $$("[data-sound-toggle]").forEach(function (b) {
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", t(on ? "sound.on" : "sound.off"));
      b.title = t(on ? "sound.on" : "sound.off");
    });
  }

  /* ---------- email ---------- */
  function copyEmail(btn) {
    var done = function () {
      SFX.play("success");
      if (!btn) return;
      var key = btn.getAttribute("data-i18n");
      btn.textContent = t("contact.copied");
      btn.classList.add("is-done");
      setTimeout(function () { btn.innerHTML = t(key || "contact.copy"); btn.classList.remove("is-done"); }, 1800);
    };
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = S.links.email; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (x) { /* ignore */ }
      ta.remove(); done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(S.links.email).then(done, fallback);
    else fallback();
  }

  /* ---------- message form → relay → Telegram (same endpoint as the main page) ----------
     Fields: name, contact, message, website (honeypot). onState(key|null, kind, withMail) renders the status. */
  function bindForm(form, onState) {
    var endpoint = S.contact && S.contact.endpoint;
    if (!form) return false;
    if (!endpoint) { form.hidden = true; return false; }
    form.hidden = false;
    var openedAt = Date.now(), COOLDOWN = 60000, state = null;
    var render = function () { onState && onState(state && state.key, state && state.kind, state && state.mail); };
    onLang(render);
    var set = function (key, kind, mail) { state = key ? { key: key, kind: kind, mail: mail } : null; render(); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements;
      var name = f.name.value.trim(), contact = f.contact.value.trim(), message = f.message.value.trim();
      var bad = function (el, on) { el.setAttribute("aria-invalid", on ? "true" : "false"); };
      bad(f.contact, contact.length < 3); bad(f.message, message.length < 5);
      if (contact.length < 3 || message.length < 5) { SFX.play("deny"); return set("msg.err.empty", "err"); }
      var last = Number(store.get("msgSentAt")) || 0;
      if (Date.now() - last < COOLDOWN) return set("msg.err.wait", "err");
      var btn = form.querySelector("[type=submit]");
      if (btn) btn.disabled = true;
      form.classList.add("is-sending");
      set("msg.sending", "busy");
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl && ctrl.signal,
        body: JSON.stringify({ name: name, contact: contact, message: message, lang: lang, page: location.pathname, website: f.website ? f.website.value : "", took: Date.now() - openedAt }),
      }).then(function (res) {
        if (res.status === 429) return set("msg.err.wait", "err");
        if (!res.ok) throw new Error("HTTP " + res.status);
        store.set("msgSentAt", String(Date.now()));
        form.reset(); bad(f.contact, false); bad(f.message, false);
        SFX.play("success");
        set("msg.sent", "ok");
      }).catch(function () {
        set("msg.err.fail", "err", true);
      }).then(function () {
        clearTimeout(timer);
        if (btn) btn.disabled = false;
        form.classList.remove("is-sending");
      });
    });
    return true;
  }

  /* ---------- environment ---------- */
  var mq = function (q) { return window.matchMedia(q).matches; };
  var env = {
    reduced: mq("(prefers-reduced-motion: reduce)"),
    finePointer: mq("(hover: hover) and (pointer: fine)"),
    mobile: mq("(max-width: 760px)"),
    saveData: !!(navigator.connection && navigator.connection.saveData),
    webgl: (function () {
      try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
    })(),
  };

  window.KIT = {
    site: S,
    links: S.links,
    url: url,
    esc: esc,
    t: t,
    lang: function () { return lang; },
    setLang: applyLang,
    onLang: onLang,
    addStrings: addStrings,
    age: age,
    ageText: ageText,
    fmtDate: fmtDate,
    projects: projects,
    repoCount: repoCount,
    favorites: function () { return (S.animeFavorites || []).map(function (a) { return { k: a.k, desc: a.desc[lang] || a.desc.ru }; }); },
    copyEmail: copyEmail,
    bindForm: bindForm,
    sfx: SFX,
    env: env,
    /* call once the style has built its markup */
    start: function () { bindStatic(); applyLang(lang); },
  };
})();
