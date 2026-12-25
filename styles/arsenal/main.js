/* ==========================================================
   ARSENAL: the page. Trays from the shared data, the opening lid, the reel, an object in the hands of the guest, patterns with numbers, the trade, the closing lid.
   The foam and the objects are drawn by engine.js; without WebGL 2 the same page is drawn with CSS and pictures.
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, SFX = K.sfx, t = K.t, html = document.documentElement, PI = Math.PI;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = K.esc;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const flag = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); }, text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const saved = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const kin = (id) => id.split("-")[0], calm = html.classList.contains("calm"), fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let live = html.classList.contains("live"), E = null, X = null, NESTS = null;

  /* ---------- what lies in the case ---------- */
  const KNOWN = { "Shaha01/F1-Maps": "f1", "Shaha01/Weather-VUE": "weather", "Shaha01/CiniPhille": "cinema", "Shaha01/Cyberpunk2077-VUE": "night", "Shaha01/PingPong": "pong" }, ORDER = ["f1", "weather", "cinema", "night", "pong"];
  const TOOLS = [["spanner", "JavaScript"], ["tweezers", "Vue 3"], ["caliper", "Three.js, GSAP"], ["brush", "HTML, SCSS"], ["snake", "Python"], ["plug", "REST API"], ["tee", "Git"], ["chip", "AI / ML"]];
  const ANG = { weather: [-0.42, 0.30], cinema: [0], night: [0.10, 1.12, 0.75], pong: [-0.70, -0.25], spanner: [0.5, 0.15], tweezers: [1.25, 0.6], caliper: [0.08, 0.5], brush: [-1.15, -0.6], snake: [0.05], plug: [0.05], tee: [0.2], chip: [0.12], letter: [0.07], token: [0] };
  const conf = (repo) => K.site.projects.find((p) => p.repo === repo) || {}, extras = K.projects().filter((p) => !KNOWN[p.repo]).map((p) => p.repo), SET = ORDER.filter((id) => K.projects().some((p) => KNOWN[p.repo] === id)).concat(extras.map((_, i) => `box-${i + 1}`), "kana");
  const dataOf = (id) => K.projects().find((p) => (KNOWN[p.repo] || `box-${extras.indexOf(p.repo) + 1}`) === id) || null, title = (id) => { const p = dataOf(id); return p ? p.title : "Kanatabi"; }, kind = (id) => t("a.t." + kin(id));
  const SPOT = { f1: { x: 10, y: 0, fill: 0.86 }, weather: { x: 0, y: 0, fill: 1 }, cinema: { x: 0, y: 0, fill: 0.93 }, night: { x: 6, y: 0, fill: 0.92 }, pong: { x: 0, y: 0, fill: 0.95 }, kana: { x: 0, y: 10, fill: 0.98 } };
  const NUM = { ru: ["", "Один", "Два", "Три", "Четыре", "Пять", "Шесть", "Семь", "Восемь", "Девять", "Десять"], en: ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"], uz: ["", "Bir", "Ikki", "Uch", "To'rt", "Besh", "Olti", "Yetti", "Sakkiz", "To'qqiz", "O'n"] };
  const S = { y: -1, W: 1, H: 1, M: 0, cur: null, got: new Set(), look: null, busy: false, paint: saved("ar-paint") || {}, trays: [], end: null, about: null, hold: 0 };

  /* ---------- markup of the trays, again for every language ---------- */
  const paintBar = (id, look) => `<div class="paint" data-paint="${id}">${look ? `<button class="btn btn--dark" type="button" data-look="${id}">${t("a.look")}</button>` : ""}<button class="btn" type="button" data-new="${id}">${t("a.paint")}</button><label class="paint__no"><span>${t("a.no")}</span><input type="number" min="1" max="9999" step="1" inputmode="numeric" aria-label="${esc(t("a.noLabel"))}" title="${esc(t("a.same"))}" value="${numberOf(id)}"></label>${look ? `<p class="paint__about"></p>` : ""}</div>`;
  const numberOf = (id) => S.paint[id] || (X ? X.FIRST[id] || 19 + 25 * ((+id.split("-")[1] || 1) - 1) : 19);
  function tray(id, i) {
    const p = dataOf(id), c = p && conf(p.repo).studio, l = K.lang(), kana = id === "kana", say = kana ? t("app.text") : (c && (c[l] || c.ru)) || p.desc, clip = kana ? "kana" : c && c.clip, name = title(id), shot = clip ? `../studio/shots/${clip}` : "";
    const media = clip ? `<video muted loop playsinline preload="none" poster="${shot}.webp" data-src="${shot}.mp4" aria-label="${esc(t("a.shot", { x: name }))}"${calm ? " controls" : ""}></video>` : p.preview ? `<img src="${esc(p.preview)}" alt="${esc(name)}" loading="lazy">` : "";
    return `<section class="slab tray" id="${kana ? "app" : "p-" + id}" data-slab="t-${id}" data-tray="${i + 1}" data-item="${id}" aria-labelledby="h-${id}">
      <div class="tray__left"><div class="tray__nest" data-nest="${id}"><button class="grab" type="button" data-look="${id}" aria-label="${esc(t("a.lookAt", { x: `${kind(id)}, ${name}` }))}"></button></div>${paintBar(id, true)}</div>
      <div class="tray__side">
        <p class="tray__no"><b>${i + 1} / ${SET.length}</b><span>${kind(id)}</span></p>
        ${kana ? `<p class="cut kana-cut" data-text lang="ja">かなたび</p>` : ""}<h2 class="cut${name.length > 10 ? " is-long" : ""}" id="h-${id}" tabindex="-1" data-text>${esc(name)}</h2>
        <p class="tray__say">${kana ? say : esc(say)}</p>
        <p class="tray__meta">${kana ? `<b>${t("app.status")}</b>` : `<b>${esc(p.lang)}</b>${p.commits ? `<span>${window.ARCOMMITS(p.commits, l)}</span>` : ""}${p.updated ? `<span>${t("projects.updated")} ${esc(p.updated)}</span>` : ""}`}</p>
        ${media ? `<div class="shot" data-rect="18">${media}</div>` : ""}
        <p class="acts">${kana ? `<a class="btn btn--main" href="${esc(K.links.telegram)}" target="_blank" rel="noopener">${t("app.cta")}</a>` : `${p.demo ? `<a class="btn btn--main" href="${esc(p.demo)}" target="_blank" rel="noopener">${t("projects.demo")}</a>` : ""}<a class="btn" href="${esc(p.code)}" target="_blank" rel="noopener">${t("projects.code")}</a>`}</p>
      </div></section>`;
  }
  function render() {
    $("#projects").innerHTML = SET.map(tray).join(""); const l = K.lang(); $$("[data-i18n='a.lead']").forEach((e) => text(e, t("a.lead", { n: NUM[l][SET.length] || SET.length })));
    const nest = (id, go) => `<li class="nest nest--${kin(id)}"><div class="nest__box" data-nest="${id}">${go ? `<a class="nest__go" href="#${id === "kana" ? "app" : "p-" + id}" data-goto="${id}" aria-label="${esc(title(id))}"></a>` : ""}</div>${go ? `<span class="nest__name" aria-hidden="true">${esc(title(id))}</span>` : ""}</li>`;
    $("#heroNests").innerHTML = SET.map((id) => nest(id, true)).join(""); $("#endNests").innerHTML = SET.map((id) => nest(id)).join("");
    $("#tools").innerHTML = TOOLS.map(([id, name]) => `<li><div class="tool__nest" data-nest="${id}" data-tool="${id}" aria-hidden="true"></div><div><h3>${name}</h3><p>${t("a.s." + id)}</p></div></li>`).join("");
    $("#found").innerHTML = SET.map((id) => `<li data-id="${id}"><button type="button" data-goto="${id}" aria-label="${esc(title(id))}" title="${esc(title(id))}"><svg viewBox="-2 -2 104 104" aria-hidden="true"><path fill-rule="evenodd" d="${NESTS ? path(id, 100, 100) : ""}"/></svg></button></li>`).join("");
    if (S.look) lookTexts(); found(); abouts(); lamp(); films();
  }

  /* ---------- outlines ---------- */
  function fit(id, w, h, a) { const N = NESTS[kin(id)] || NESTS.box, c = Math.cos(a), s = Math.sin(a), L = N.c.map((l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([(l[i] * c - l[i + 1] * s) / 1000, -(l[i] * s + l[i + 1] * c) / 1000]); return p; }); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; L.forEach((l) => l.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })); const k = Math.min(w / (x1 - x0), h / (y1 - y0)); return { L, k, x: w / 2 - (x0 + x1) / 2 * k, y: h / 2 - (y0 + y1) / 2 * k }; }
  const angle = (id, w, h) => { let best = 0, top = -1; (ANG[kin(id)] || [0]).forEach((a, i) => { const k = fit(id, w, h, a).k * (i ? 0.86 : 1); if (k > top) { top = k; best = a; } }); return best; };
  const path = (id, w, h, a = angle(id, w, h)) => { const f = fit(id, w, h, a); return f.L.map((l) => "M" + l.map(([x, y]) => `${(f.x + x * f.k).toFixed(1)} ${(f.y + y * f.k).toFixed(1)}`).join("L") + "Z").join(""); };

  /* ---------- where the page has its boxes ---------- */
  const pen = document.createElement("canvas").getContext("2d"), asc = {}, range = document.createRange(), box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height }; };
  function letters(el) {
    const out = [], cs = getComputedStyle(el), size = parseFloat(cs.fontSize), key = cs.fontWeight + cs.fontFamily; if (!asc[key]) { pen.font = `${cs.fontWeight} 200px ${cs.fontFamily}`; asc[key] = pen.measureText("H").fontBoundingBoxAscent / 200; } const up = Math.round(asc[key] * size), caps = cs.textTransform === "uppercase", walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let all = true;
    while (walk.nextNode()) { const n = walk.currentNode; for (let i = 0; i < n.length; i++) { const ch = caps ? n.data[i].toUpperCase() : n.data[i]; if (/\s/.test(ch)) continue; if (!X.hasGlyph(ch)) { all = false; continue; } range.setStart(n, i); range.setEnd(n, i + 1); const b = range.getClientRects()[0]; if (b && b.width) out.push({ ch, x: b.left, y: b.top + scrollY + up, size }); } }
    flag(el, "is-cut", all); return all ? out : [];
  }
  function arrows(b) { // two arrows of the trade; on a phone they stand upright
    const tall = S.W <= 900, w = Math.min(b.w, tall ? b.h * 1.3 : 150), h = Math.min(b.h, tall ? b.w : w * 0.98), cx = b.x + b.w / 2, cy = b.y + b.h / 2, one = [[-0.5, -0.10], [0.14, -0.10], [0.14, -0.27], [0.5, 0], [0.14, 0.27], [0.14, 0.10], [-0.5, 0.10]];
    return [1, -1].map((s) => one.map(([x, y]) => tall ? [cx + s * w * 0.27 - y * w * 0.72, cy + s * x * h * 0.94] : [cx + s * x * w * 0.94, cy + s * h * 0.27 - y * h * 0.72]).reverse());
  }
  // a heading that is wider than its column gets smaller
  function heads() { $$("h2.cut").forEach((h) => { h.style.fontSize = ""; const w = h.clientWidth, need = h.scrollWidth; if (w && need > w + 1) h.style.fontSize = Math.floor(parseFloat(getComputedStyle(h).fontSize) * w / need * 0.985) + "px"; }); }
  function measure() {
    return $$("[data-slab]").map((el) => { const b = box(el), id = el.dataset.slab; return { id, ...b, texts: $$("[data-text]", el).map(letters), rects: $$("[data-rect]", el).map((r) => ({ ...box(r), r: +r.dataset.rect })).filter((r) => r.w > 4), shapes: $$("[data-swap]", el).map((r) => ({ loops: arrows(box(r)), depth: 26 })),
      nests: $$("[data-nest]", el).map((n) => { const q = box(n); return { id: n.dataset.nest, box: q, angle: angle(n.dataset.nest, q.w, q.h) }; }).filter((n) => n.box.w > 8), tray: +el.dataset.tray || 0, item: el.dataset.item }; });
  }
  const canvas = $("#scene"), probe = document.body.appendChild(Object.assign(document.createElement("i"), { style: "position:absolute;visibility:hidden;width:0;height:100vh;height:100lvh" }));
  function relayout(force) {
    const W = html.clientWidth, H = Math.max(innerHeight, live ? probe.offsetHeight : 0); if (force || W !== S.W || H !== S.H) { S.W = W; S.H = H; S.M = W < 901 ? 110 : 64; if (E) { canvas.style.height = H + 2 * S.M + "px"; E.resize(W, H, S.M); S.y = -1; } }
    heads(); const list = E ? measure() : $$("[data-slab]").map((el) => ({ id: el.dataset.slab, ...box(el), tray: +el.dataset.tray || 0, item: el.dataset.item })); if (E) E.layout(list); else if (NESTS) pictures(); S.list = list; S.trays = list.filter((s) => s.tray); S.end = list.find((s) => s.id === "end"); S.about = list.find((s) => s.id === "about"); S.skills = list.find((s) => s.id === "skills"); if (E) sync(true); else where();
  }
  let later = 0; const soon = () => { clearTimeout(later); later = setTimeout(() => { S.busy || S.look ? soon() : relayout(); }, 140); };

  /* ---------- the page without WebGL: outlines by SVG, objects as pictures ---------- */
  function pictures() {
    $$("[data-nest]").forEach((n) => { const id = n.dataset.nest, w = n.clientWidth, h = n.clientHeight; if (!w || id === "token") return; const a = angle(id, w, h), f = fit(id, w, h, a), was = $(".pic", n), d = was || document.createElement("div"); d.className = "pic"; const s = 2.4 * f.k, key = kin(id), empty = id === "chip" || id === "letter" && !S.sent; d.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path fill-rule="evenodd" d="${path(id, w, h, a)}"/></svg>${empty ? "" : `<img src="flat/${key}.webp" alt="" loading="lazy" style="position:absolute;max-width:none;max-height:none;width:${s}px;height:${s}px;left:${f.x - s / 2}px;top:${f.y - s / 2}px;transform:rotate(${-a}rad)">`}`; if (!was) n.prepend(d); });
    $$("[data-swap]").forEach((n) => { const w = n.clientWidth, h = n.clientHeight; n.innerHTML = `<div class="pic"><svg viewBox="0 0 ${w} ${h}"><path d="${arrows({ x: 0, y: 0, w, h }).map((l) => "M" + l.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z").join("")}"/></svg></div>`; });
  }

  /* ---------- displays, token ---------- */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", t: "fged", E: "afged", S: "afgcd", " ": "" };
  function digits(g, s, x, y, w, h, on, off) { const k = w * 0.17, q = (c, hot) => { const m = k * 0.12; g.beginPath(); const H = (yy) => { g.moveTo(x0 + k * 0.6 + m, yy); g.lineTo(x0 + k * 1.05 + m, yy - k / 2); g.lineTo(x0 + w - k * 1.05 - m, yy - k / 2); g.lineTo(x0 + w - k * 0.6 - m, yy); g.lineTo(x0 + w - k * 1.05 - m, yy + k / 2); g.lineTo(x0 + k * 1.05 + m, yy + k / 2); }, V = (xx, a, b) => { g.moveTo(xx, a + m); g.lineTo(xx + k / 2, a + k * 0.45 + m); g.lineTo(xx + k / 2, b - k * 0.45 - m); g.lineTo(xx, b - m); g.lineTo(xx - k / 2, b - k * 0.45 - m); g.lineTo(xx - k / 2, a + k * 0.45 + m); }, l = x0 + k * 0.55, r = x0 + w - k * 0.55, y0 = y + k / 2, y1 = y + h / 2, y2 = y + h - k / 2; ({ a: () => H(y0), g: () => H(y1), d: () => H(y2), f: () => V(l, y0, y1), b: () => V(r, y0, y1), e: () => V(l, y1, y2), c: () => V(r, y1, y2) })[c](); g.closePath(); g.fillStyle = hot ? on : off; g.fill(); }; let x0 = x; for (const ch of s) { for (const c of "abcdefg") q(c, (SEG[ch] || "").includes(c)); x0 += w * 1.24; } }
  function display(id) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), th = E.things[id], dash = th.dash, p = dataOf(id), n = p && p.commits != null ? String(p.commits).padStart(4, " ").slice(-4) : id === "kana" ? "tESt" : "----"; c.width = 768; c.height = 256;
    const a = g.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, dash ? "#0b0d12" : "#aab396"); a.addColorStop(1, dash ? "#11151d" : "#bcc4a7"); g.fillStyle = a; g.fillRect(0, 0, 768, 256); g.save(); g.transform(1, 0, -0.09, 1, 22, 0); digits(g, n, 330, 40, 78, 176, dash ? "#ffe9d6" : "#14170f", dash ? "#ffffff0b" : "#14170f12"); g.restore(); g.fillStyle = dash ? "#ff7a2e" : "#14170f"; g.font = "600 47px Rubik"; g.fillText(id === "kana" ? "CLOSED" : "GIT", 38, 110); g.fillText(id === "kana" ? "TEST" : "COMMITS", 38, 172, 262); g.fillRect(38, 200, 226, 6); g.fillRect(38, 48, 226, 6); E.picture(id, "counter", c);
  }
  async function token() {
    const c = document.createElement("canvas"), g = c.getContext("2d"), im = new Image(); c.width = c.height = 1024; const bg = g.createLinearGradient(0, 0, 0, 1024); bg.addColorStop(0, "#f2e9df"); bg.addColorStop(1, "#d8c8b8"); im.src = "../studio/calm.webp"; try { await im.decode(); } catch (e) { return; } g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024); const s = 1024 * 0.93 / im.naturalHeight, w = im.naturalWidth * s; g.drawImage(im, 512 - w / 2, 1024 - im.naturalHeight * s, w, im.naturalHeight * s); E.picture("token", "photo", c); tokenBack();
  }
  function tokenBack() {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 1024; const a = g.createLinearGradient(0, 0, 1024, 1024); a.addColorStop(0, "#5c6068"); a.addColorStop(0.5, "#7a7f89"); a.addColorStop(1, "#565a62"); g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); g.textAlign = "center"; const cut = (s, y, f, max = 760) => { g.font = f; g.fillStyle = "#c3c7cf"; g.fillText(s, 512, y + 3, max); g.fillStyle = "#1b1c20"; g.fillText(s, 512, y, max); };
    cut("SHA", 400, "900 250px Rubik"); cut("ABROROV SHAHRIYOR", 500, "600 66px Rubik"); g.fillStyle = "#1b1c20"; g.fillRect(262, 545, 500, 5); cut("Full Stack · AI / ML", 630, "600 62px Rubik"); cut(`TSUE · ${K.ageText()}`, 716, "600 62px Rubik"); cut(t("a.uz"), 802, "600 62px Rubik"); E.picture("token", "back", c);
  }

  /* ---------- patterns ---------- */
  function abouts() { SET.forEach((id) => { const a = E && E.things[id] && E.things[id].about; $$(`[data-paint="${id}"] .paint__about`).forEach((e) => text(e, a ? t("a.track", { x: a }) : t("a.same"))); }); }
  function paint(id, n, loud = true) { n = clamp(Math.round(+n) || numberOf(id), 1, 9999); if (E && n !== E.things[id].n) { E.paint(id, n); if (loud) SFX.play("ar-paint"); } S.paint[id] = n; saved("ar-paint", S.paint); $$(`[data-paint="${id}"] input`).forEach((i) => { i.value = n; }); abouts(); }

  /* ---------- found objects ---------- */
  function found() { $$("#found li").forEach((li) => { const id = li.dataset.id; flag(li, "is-got", S.got.has(id)); flag(li, "is-here", S.cur === id); const b = li.firstChild; S.cur === id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); }); const left = SET.length - S.got.size; $$(".hud [data-reel] b").forEach((b) => text(b, t(left ? "a.more" : "a.next"))); text($("#left"), left ? t("a.left", { n: left }) : ""); }
  const say = (s) => { const e = $("#toast"); text(e, s); flag(e, "is-on", true); clearTimeout(say.t); say.t = setTimeout(() => flag(e, "is-on", false), 2200); };

  /* ---------- scrolling ---------- */
  const lock = (on) => flag(html, "is-lock", on), spotOf = (id) => S.trays.find((s) => s.item === id);
  function go(id, how) { const el = id === "top" ? null : id === "projects" ? $("#projects") : document.getElementById(id); scrollTo({ top: el ? box(el).y : 0, behavior: calm || how === "now" ? "instant" : "smooth" }); }
  const goto = (id) => { go(id === "kana" ? "app" : "p-" + id); const h = $("#h-" + id); if (h) h.focus({ preventScroll: true }); };
  const nav = { projects: "#projects", app: "#app", about: "#about", contact: "#contact" };
  function where() { // which tray is in front of the guest
    const mid = scrollY + S.H * 0.5; let cur = null; for (const s of S.trays) if (mid > s.y + s.h * 0.10 && mid < s.y + s.h - Math.min(s.h, S.H) * 0.10) cur = s.item; const first = S.trays[0], last = S.trays[S.trays.length - 1];
    if (!live && S.end) flag(html, "is-closed", mid > S.end.y); flag(html, "is-hud", live && first && mid > first.y + 40 && mid < last.y + last.h && !S.busy); const at = !first || mid < first.y ? "top" : mid < last.y ? "projects" : mid < last.y + last.h ? "app" : S.about && mid < S.about.y ? "" : S.about && mid < S.about.y + S.about.h ? "about" : "contact"; if (at !== S.at) { S.at = at; $$(".nav a").forEach((a) => a.dataset.go === at ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); }
    if (cur !== S.cur) { S.cur = cur; S.hold = 0; if (cur) S.got.add(cur); found(); }
  }
  function sync(force) { const y = Math.max(0, scrollY); if (y === S.y && !force) return; S.y = y; E.view.y = y; canvas.style.transform = `translate3d(0,${y - S.M}px,0)`; E.wake(); if (!S.busy) where(); }

  /* ---------- the lid: opens at the start, closes at the end ---------- */
  const A = { on: false, t: 0, fast: 1, step: 0 }, B = { t: 0, step: 0 }, far = () => S.W < 901 ? 1.16 : 1.24, away = (k) => { E.view.zoom = 1 + (far() - 1) * k; E.view.sy = -S.H * 0.045 * k; }; // k = 1: the whole case with its handle is in the window
  function opening(dt) {
    A.t += dt * A.fast; const T = A.t, L = E.lid; L.host = "top"; L.l[0] = ss(1.0, 1.22, T); L.l[1] = ss(1.32, 1.54, T); L.k = ss(1.62, 2.95, T); away(1 - ss(1.75, 3.05, T)); E.wake(); if (A.step < 1 && T > 1.0) { A.step = 1; SFX.play("ar-latch"); } if (A.step < 2 && T > 1.32) { A.step = 2; SFX.play("ar-latch"); } if (A.step < 3 && T > 1.62) { A.step = 3; SFX.play("ar-lid"); flag(html, "is-lidtext", false); } if (T > 2.6) flag(html, "is-shut-in", false); if (T >= 3.05) opened();
  }
  function opened() { if (!E) return; A.on = false; E.lid.k = 1; E.lid.l = [1, 1]; away(0); html.classList.remove("is-shut-in", "is-lidtext"); lock(false); S.busy = false; sync(true); }
  function shut() { if (!E) return; A.on = true; A.step = 0; A.fast = 1; S.busy = true; lock(true); html.classList.add("is-shut-in", "is-lidtext"); E.lid.host = "top"; E.lid.k = 0; E.lid.l = [0, 0]; away(1); E.wake(); }
  function closing(dt) {
    if (!S.end || A.on || S.busy) return; const off = Math.abs(S.end.y - scrollY), near = off < S.H * 0.30, seen = scrollY + S.H > S.end.y; if (!B.t && !near) return; if (!seen) { if (E.lid.host !== "top") { E.lid.host = "top"; E.lid.k = 1; away(0); html.classList.remove("is-closed"); E.wake(); } return; }
    const was = B.t; B.t = calm ? 9 : Math.min(9, B.t + dt); const T = B.t, L = E.lid; L.host = "end"; E.home = clamp(T / 1.7); L.k = 1 - ss(1.9, 3.1, T); L.l[0] = 1 - ss(3.2, 3.4, T); L.l[1] = 1 - ss(3.5, 3.7, T); const z = E.view.zoom; away(ss(2.0, 3.3, T) * (1 - ss(0.0, 0.05 * S.H, off))); if (T !== was || z !== E.view.zoom) E.wake();
    if (!calm) { const n = SET.length, d = Math.floor(clamp(T / 1.7) * n); if (T < 1.8 && d > B.step) { B.step = d; SFX.play("ar-nest"); } if (was < 3.05 && T >= 3.05) SFX.play("ar-shut"); if (was < 3.3 && T >= 3.3) SFX.play("ar-latch"); if (was < 3.6 && T >= 3.6) SFX.play("ar-latch"); } flag($("#end"), "is-shut", T > 3.6); flag(html, "is-closed", T > 2.4 && off < S.H * 0.5);
  }
  function again() { S.got.clear(); $("#end").classList.remove("is-shut"); html.classList.remove("is-closed"); B.t = 0; B.step = 0; if (E) { E.home = 0; if (!calm) { shut(); A.t = 0.55; } else { E.lid.host = "top"; E.lid.k = 1; away(0); } } go("top", "now"); if (E) sync(true); found(); $("[data-reel]").focus({ preventScroll: true }); }

  /* ---------- the reel: every object comes once ---------- */
  function reel() {
    if (S.busy) return; const rest = SET.filter((id) => !S.got.has(id)); if (!rest.length) return go("skills"); const id = rest[Math.floor(Math.random() * rest.length)]; if (!E || calm) { goto(id); say(t("a.dropped", { x: title(id) })); return; } return spin(id);
  }
  async function spin(id) {
    const now = S.trays.findIndex((s) => s.item === S.cur), from = now >= 0 ? now : scrollY < S.H * 0.6 ? -1 : S.trays.length - 1, to = SET.indexOf(id); S.busy = true; lock(true); flag(html, "is-hud", false); html.classList.add("is-reel"); E.hover = null; if (S.cur) E.things[S.cur].want = 0; SFX.play("ar-run");
    await E.spin({ from, to, loops: from < 0 ? 1 : 1, tick: (i, v) => SFX.play("ar-tick", clamp(v / 5)), land(s) { scrollTo({ top: s.y, behavior: "instant" }); S.y = -1; sync(); } }); html.classList.remove("is-reel"); S.busy = false; lock(false); where(); S.hold = -0.05; SFX.play("ar-got"); say(t("a.dropped", { x: title(id) })); const h = $("#h-" + id); if (h) h.focus({ preventScroll: true });
  }

  /* ---------- in the hands ---------- */
  const others = () => [$(".bar"), $("#case"), $("#hud")]; let back = null;
  function lookTexts() { const id = S.look; text($("#lookKind"), kind(id)); text($("#lookTitle"), title(id)); $("#lookPaint").innerHTML = paintBar(id, false); }
  function look(id) {
    if (!E || S.busy || S.look) return; back = document.activeElement; if (S.cur !== id) { go(id === "kana" ? "app" : "p-" + id, "now"); sync(true); } S.look = id; const th = E.things[id]; E.inspect = id; E.stage = { x: 0, y: S.W < 901 ? S.H * 0.03 : S.H * 0.015 }; th.want = 1; th.zoom = 1; lookTexts(); $("#look").hidden = false; html.classList.add("is-look"); flag(html, "is-hud", false); lock(true); others().forEach((e) => { e.inert = true; }); E.wake(); SFX.play("ar-lift"); $("#lookBack").focus({ preventScroll: true });
  }
  function unlook() { if (!S.look) return; const id = S.look, th = E.things[id]; S.look = null; E.inspect = null; th.zoom = 1; th.held = false; if (calm || S.cur !== id) th.want = 0; $("#look").hidden = true; html.classList.remove("is-look"); lock(false); others().forEach((e) => { e.inert = false; }); where(); E.wake(); SFX.play("ar-nest"); if (back && back.isConnected) back.focus({ preventScroll: true }); else { const b = $(`.grab[data-look="${id}"]`); if (b) b.focus({ preventScroll: true }); } }
  const zoom = (k) => { if (S.look) { const th = E.things[S.look]; th.zoom = clamp(th.zoom * k, 0.65, 2.4); E.wake(); } };

  /* ---------- dragging: in the tray and in the hands ---------- */
  const P = new Map(); let drag = null, slid = false;
  addEventListener("pointerdown", (e) => {
    if (!E) return; if (A.on) { A.fast = 3; return; } const pad = e.target.closest("#lookPad, .tray .grab"); if (!pad || e.button > 0) return; P.set(e.pointerId, [e.clientX, e.clientY]); slid = false; if (P.size > 1) { drag = null; return; }
    const id = S.look || pad.dataset.look; drag = { id, x: e.clientX, y: e.clientY, at: performance.now(), far: 0 }; if (pad.id === "lookPad") { E.things[id].held = true; pad.setPointerCapture(e.pointerId); }
  });
  addEventListener("pointermove", (e) => {
    if (!E) return; if (e.pointerType === "mouse" && !calm) { E.mouse.tx = e.clientX / S.W * 2 - 1; E.mouse.ty = e.clientY / S.H * 2 - 1; } if (!P.has(e.pointerId)) return; const was = P.get(e.pointerId); if (P.size === 2 && S.look) { const [o] = [...P].filter(([k]) => k !== e.pointerId).map(([, v]) => v), d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 8) zoom(d1 / d0); } P.set(e.pointerId, [e.clientX, e.clientY]); if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), th = E.things[drag.id]; drag.far += Math.hypot(dx, dy); if (drag.far < 6) return; slid = true; if (!th.held) { th.held = true; SFX.play("ar-touch"); } E.grab(drag.id, dx, S.look || e.pointerType === "mouse" ? dy : 0, Math.max(0.004, (now - drag.at) / 1000)); drag.x = e.clientX; drag.y = e.clientY; drag.at = now;
  });
  const drop = (e) => { P.delete(e.pointerId); if (!drag) return; const th = E.things[drag.id]; th.held = false; if (performance.now() - drag.at > 90 || calm) th.wx = th.wy = 0; drag = null; E.wake(); }; addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  addEventListener("wheel", (e) => { if (A.on) A.fast = 3; if (S.look) { zoom(Math.exp(-e.deltaY * 0.0011)); e.preventDefault(); } else if (S.busy) e.preventDefault(); }, { passive: false }); addEventListener("touchmove", (e) => { if (A.on) A.fast = 3; if ((S.busy || S.look) && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener("keydown", (e) => {
    if (A.on && !e.metaKey && !e.ctrlKey) A.fast = 3; if (S.busy && [" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) e.preventDefault(); if (!S.look || html.classList.contains("sw-lock")) return; const th = E.things[S.look], a = { ArrowLeft: [0, -2.4], ArrowRight: [0, 2.4], ArrowUp: [-2.4, 0], ArrowDown: [2.4, 0] }[e.key]; if (e.key === "Escape") { e.preventDefault(); return unlook(); } if (e.target.matches("input")) return;
    if (a) { e.preventDefault(); if (calm) E.grab(S.look, a[1] * 16, a[0] * 16, 0); else { th.wx = a[0]; th.wy = a[1]; } th.idle = 0; E.wake(); } if (e.key === "+" || e.key === "=") zoom(1.15); if (e.key === "-") zoom(1 / 1.15); if (e.code === "KeyR" && !e.metaKey && !e.ctrlKey) paint(S.look, 1 + Math.floor(Math.random() * 9999));
  });

  /* ---------- clicks ---------- */
  document.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s); let el; if (q(".tray .grab") && slid) { slid = false; return; }
    if ((el = q("[data-reel]"))) return void reel(); if (q("[data-again]")) return again(); if (q("#lookBack")) return unlook(); if ((el = q("[data-new]"))) return paint(el.dataset.new, 1 + Math.floor(Math.random() * 9999)); if ((el = q("[data-look]"))) return look(el.dataset.look);
    if ((el = q("[data-goto]"))) { e.preventDefault(); SFX.play("ar-touch"); return goto(el.dataset.goto); } if ((el = q("[data-go]"))) { e.preventDefault(); return go(el.dataset.go); } if (q("#token") && E) { const k = E.small.token; k.flipTo = k.flipTo ? 0 : 1; E.wake(); SFX.play("ar-lift"); }
  });
  document.addEventListener("change", (e) => { const p = e.target.closest("[data-paint]"); if (p) paint(p.dataset.paint, e.target.value); }); document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.closest("[data-paint] input")) { e.preventDefault(); paint(e.target.closest("[data-paint]").dataset.paint, e.target.value); } });
  const hover = (e, on) => { const el = e.target.closest && e.target.closest("[data-tool], .nest__go"); if (!el || !E || S.busy) return; const id = el.dataset.tool || el.dataset.goto; if (on && E.hover !== id) { E.hover = id; E.wake(); if (el.dataset.tool) SFX.play("ar-touch"); } else if (!on && E.hover === id && !(e.relatedTarget && el.contains(e.relatedTarget))) { E.hover = null; E.wake(); } }; document.addEventListener("pointerover", (e) => hover(e, true)); document.addEventListener("pointerout", (e) => hover(e, false)); document.addEventListener("focusin", (e) => hover(e, true)); document.addEventListener("focusout", (e) => hover(e, false));

  /* ---------- recordings play only in view ---------- */
  const near = new Set(); let still = 0; // recordings hold their frame while the page moves and go on when it rests: decoding them in the middle of a scroll cost every tenth frame
  const roll = () => near.forEach((v) => { if (!v.src && !K.env.saveData) v.src = v.dataset.src; if (!calm && v.src) v.play().catch(() => {}); }), hold = () => { clearTimeout(still); near.forEach((v) => { if (!v.paused) v.pause(); }); still = setTimeout(roll, 200); }; addEventListener("scroll", hold, { passive: true });
  const eye = new IntersectionObserver((list) => { list.forEach((x) => { const v = x.target; if (x.isIntersecting) near.add(v); else { near.delete(v); if (v.src) v.pause(); } }); clearTimeout(still); still = setTimeout(roll, 200); }, { rootMargin: "20%" }); const films = () => { eye.disconnect(); near.clear(); $$(".shot video").forEach((v) => eye.observe(v)); };

  /* ---------- the trade ---------- */
  const form = $("#msgForm"), lamp = () => { const f = form.elements, on = f.message.value.trim().length >= 5 && f.contact.value.trim().length >= 3; flag($("#lamp"), "is-on", on); text($("#lamp span"), t(on ? "a.ready" : "a.wait")); text($("#getText"), t(S.sent ? "a.getDone" : "a.getText")); };
  function sent() { if (S.sent) return; S.sent = true; lamp(); if (E) { E.small.letter.fall = 0; E.sent = true; E.wake(); if (!calm) setTimeout(() => SFX.play("ar-nest"), 700); } else pictures(); }
  function trade() { K.bindForm(form, (key, kind, mail) => { const s = $("#msgStatus"); s.className = "form__say" + (kind === "err" ? " is-err" : kind === "ok" ? " is-ok" : ""); s.textContent = key ? t(key) : ""; if (mail) { const a = document.createElement("a"); a.href = "mailto:" + K.links.email; a.textContent = K.links.email; s.append(" ", a); } if (kind === "ok") sent(); }); form.addEventListener("input", lamp); }

  /* ---------- every frame, before the drawing ---------- */
  function before(dt) {
    sync(); if (A.on) opening(dt); else closing(dt); S.hold += dt; const up = !S.busy && !calm && S.hold > 0.14; for (const id of SET) { const th = E.things[id], want = S.look === id || up && S.cur === id ? 1 : 0; if (S.look !== id && want !== th.want && !(S.cur === id && !up && !S.busy)) { th.want = want; E.wake(); } } const a = S.about; E.token = !!a && !calm && !S.busy && scrollY + S.H * 0.62 > a.y && scrollY + S.H * 0.38 < a.y + a.h; if (E.token !== S.tok) { S.tok = E.token; E.wake(); }
  }

  /* ---------- start ---------- */
  function flatten(e) { if (e) console.info("arsenal: flat page,", e.message || e); if (E) E.stop(); E = null; live = false; if (S.look) { S.look = null; $("#look").hidden = true; others().forEach((x) => { x.inert = false; }); } html.classList.remove("live", "is-shut-in", "is-lidtext", "is-look", "is-reel", "is-hud", "is-lock"); html.classList.add("flat"); A.on = false; S.busy = false; if (NESTS) relayout(true); }
  async function boot() {
    K.start(); trade(); K.onLang(() => { const y = E ? S.y : scrollY, at = (S.list || []).find((s) => y > s.y - 3 && y < s.y + s.h - 3), off = at ? y - at.y : 0; render(); if (E) { SET.forEach(display); tokenBack(); } relayout(); const now = at && S.list.find((s) => s.id === at.id); if (now && Math.abs(now.y + off - scrollY) > 1) { scrollTo({ top: now.y + Math.min(off, Math.max(0, now.h - S.H)), behavior: "instant" }); if (E) sync(true); } }); // other words are longer or shorter: the guest stays at the same place
    const fonts = Promise.all(["900 40px Rubik", "600 40px Rubik", "400 40px Rubik"].map((f) => document.fonts.load(f, "ШAz")).concat(document.fonts.load("400 40px 'Potta One'", "かなたび"))).catch(() => {});
    if (live) try {
      const mark = (s) => performance.mark("ar:" + s); X = await import($("[data-engine]").href); mark("modules"); NESTS = X.NESTS; render(); await fonts; const low = Math.min(screen.width, screen.height) < 820 || !fine && innerWidth < 1400, q = (location.search.match(/[?&]q=(\d)/) || [])[1]; E = await X.createEngine({ canvas, low, q: q == null ? null : +q, projects: SET, tools: TOOLS.map((x) => x[0]).filter((id) => id !== "chip"), calm }); mark("objects");
      E.onLost = () => { flatten("the graphics card is gone"); say(t("a.lost")); }; SET.forEach((id) => { E.paint(id, numberOf(id), false); display(id); E.things[id].spot = SPOT[kin(id)] || { x: 0, y: 0, fill: 0.9 }; }); mark("patterns"); await token(); relayout(true); mark("foam"); E.lid.k = 1; E.lid.l = [1, 1]; await E.ready(); mark("shaders"); render(); relayout(true);
    } catch (e) { console.warn(e); flatten(e); }
    if (!E) { if (!NESTS) NESTS = (await import("./nests.js?v=3a87f73b")).NESTS; render(); await fonts; relayout(true); addEventListener("scroll", where, { passive: true }); }
    const hash = document.getElementById(location.hash.slice(1)); if (hash) go(hash.id, "now"); addEventListener("resize", soon); new ResizeObserver(soon).observe($("#case")); if (document.fonts.ready) document.fonts.ready.then(soon);
    if (E) { E.before = before; sync(true); if (!calm && scrollY < 60 && !hash) { scrollTo(0, 0); shut(); } E.tick(0); E.start(); const pause = () => { document.hidden || html.classList.contains("sw-lock") ? E && E.stop() : E && E.start(); }; document.addEventListener("visibilitychange", pause); document.addEventListener("sha:modal", pause); }
    html.classList.remove("loading"); html.dataset.ready = 1;
  }
  // a handle for the workshop: AR.jump("cinema"), AR.spin("night"), AR.look("f1"), AR.paint("pong", 7), AR.open(), AR.end()
  window.AR = { S, A, B, get E() { return E; }, jump(id) { if (A.on) opened(); if (SET.includes(id)) go(id === "kana" ? "app" : "p-" + id, "now"); else go(id, "now"); if (E) sync(true); }, spin, reel, look, unlook, paint, again, sent, opened, shut, set: SET, relayout, end() { this.jump("end"); B.t = 8; } };
  boot();
})();
