/* ==========================================================
   OPEN WORLD: the page. Scrolling drives the car along the route, every place opens its road sign,
   and with "Take the wheel" the guest drives alone. The scene lives in engine.js.
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, C = window.CITY, MAP = window.OWMAP, SND = window.OWSOUND, SFX = K.sfx, t = K.t, html = document.documentElement, PI = Math.PI;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = K.esc;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const text = (el, v) => { if (el && el.textContent !== v) el.textContent = v; }, flag = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); };
  const HOURS = { top: 19.25, f1: 20.2, weather: 21, cinema: 22.6, night: 24, pong: 25, kana: 26.3, about: 28.2, contact: 29.5, end: 30 };
  const KNOWN = { "Shaha01/F1-Maps": "f1", "Shaha01/Weather-VUE": "weather", "Shaha01/CiniPhille": "cinema", "Shaha01/Cyberpunk2077-VUE": "night", "Shaha01/PingPong": "pong" };
  let live = html.classList.contains("live"), E = null, mode = "ride";

  /* ---------- road signs of the projects ---------- */
  const by = {}, others = [];
  K.projects().forEach((p) => { if (KNOWN[p.repo]) by[KNOWN[p.repo]] = p; else others.push(p.repo); });
  const PL = C.places.filter((p) => by[p.id] || p.id === "kana" || p.id === "about" || p.id === "contact"), MIS = PL.filter((p) => p.id !== "about" && p.id !== "contact").map((p) => p.id), at = Object.fromEntries(PL.map((p) => [p.id, p])), num = (id) => MIS.indexOf(id) + 1;
  $("#projects").innerHTML = MIS.filter((id) => by[id]).map((id) => `
    <section class="ms" id="m-${id}" data-place="${id}" aria-labelledby="h-${id}"><div class="stage"><article class="card">
      <p class="card__where"><span class="num"><svg aria-hidden="true"><use href="#i-star"/></svg><b>${num(id)}</b></span><span data-i18n="w.p.${id}"></span></p>
      <h2 id="h-${id}">${esc(by[id].title)}</h2>${id === "weather" ? '<p class="card__wx" id="wx" hidden></p>' : ""}
      <p class="card__text" data-say="${id}"></p>
      <p class="card__tags">${by[id].lang.split("·").map((s) => `<span>${esc(s.trim())}</span>`).join("")}<i data-upd="${id}"></i></p>
      <p class="card__acts">${by[id].demo ? `<a class="btn btn--white" href="${esc(by[id].demo)}" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn btn--line" href="${esc(by[id].code)}" target="_blank" rel="noopener"><span data-i18n="projects.code"></span></a></p>
    </article></div></section>`).join("");
  text($(".ms--kana .num b"), String(num("kana")));
  const sec = Object.fromEntries($$("[data-place]").map((el) => [el.dataset.place, el])), cards = Object.fromEntries(Object.entries(sec).map(([id, el]) => [id, $(".card", el)]));
  const titleOf = (id) => (by[id] ? by[id].title : id === "kana" ? "Kanatabi" : t(id === "about" ? "nav.about" : "nav.contact"));

  function words() {
    const raw = Object.fromEntries(K.site.projects.map((p) => [p.repo, p.studio])), now = Object.fromEntries(K.projects().map((p) => [p.repo, p])), say = (p) => (raw[p.repo] && raw[p.repo][K.lang()]) || p.desc;
    $$("[data-say]").forEach((el) => { el.textContent = say(now[by[el.dataset.say].repo]); });
    $$("[data-upd]").forEach((el) => { const p = now[by[el.dataset.upd].repo]; el.textContent = p.updated ? `${t("projects.updated")} ${p.updated}` : ""; });
    const more = $("#more"); more.hidden = !others.length; if (others.length) more.innerHTML = `<h3>${t("w.moreT")}</h3><ul>${others.map((r) => now[r]).map((p) => `<li><a href="${esc(p.demo || p.code)}" target="_blank" rel="noopener"><b>${esc(p.title)}</b><span>${esc(say(p))}</span></a></li>`).join("")}</ul>`;
    $$("[data-map]").forEach((b) => { if (b.classList.contains("lvl")) b.setAttribute("aria-label", `${t("w.level")} ${K.age()}. ${t("w.map")}`); });
    kanaSay(); showWeather(); level(); list(); hudWords = ""; if (E) boards();
  }
  const boards = () => E.boards(C.places.map((p) => ({ title: at[p.id] ? titleOf(p.id) : "", sub: at[p.id] ? t("w.p." + p.id) : "" })));

  /* ---------- level = age ---------- */
  function level() {
    const b = new Date(K.site.birthDate), n = new Date(); let y = n.getFullYear(); const day = (yy) => new Date(yy, b.getMonth(), b.getDate()); if (day(y) > n) y--; const a = day(y), z = day(y + 1), k = (n - a) / (z - a);
    $("#xp").style.width = `${Math.round(k * 100)}%`; $("#lvlSay").textContent = t("w.lvl", { a: K.age() + 1, n: window.OWDAYS(Math.ceil((z - n) / 864e5), K.lang()) });
  }

  /* ---------- kana lanterns ---------- */
  const lit = new Set(); let kanaOff = 0;
  function kanaSay() { const all = lit.size > 3; $("#kanaSay").textContent = t(all ? "w.kana1" : "w.kana0"); }
  $$("[data-kana]").forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.kana; lit.add(i); b.classList.add("is-lit"); SFX.play("ow-kana", i); clearTimeout(kanaOff);
    if (lit.size > 3) { if (E) E.kana = 9; SFX.play("ow-word"); } else if (E) { E.kana = i; kanaOff = setTimeout(() => { if (lit.size < 4) E.kana = -1; }, 1600); } kanaSay();
  }));

  /* ---------- the real weather of Tashkent on the weather sign ---------- */
  let wx = null;
  function showWeather() { const el = $("#wx"); if (!el) return; el.hidden = wx == null; if (wx != null) el.textContent = t("w.wx", { t: (wx > 0 ? "+" : wx < 0 ? "−" : "") + Math.abs(wx) }); }
  async function askWeather() {
    try { const c = JSON.parse(sessionStorage.getItem("owWeather")); if (c && Date.now() - c.at < 18e5) { wx = c.t; showWeather(); return; } } catch (e) { /* nothing saved */ }
    try { const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=41.31&longitude=69.24&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FTashkent", { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined }); if (!r.ok) return; wx = Math.round((await r.json()).current.temperature_2m); showWeather(); sessionStorage.setItem("owWeather", JSON.stringify({ at: Date.now(), t: wx })); } catch (e) { /* offline: the sign stays without the line */ }
  }

  /* ---------- where the page is: sections → the route ---------- */
  const narrow = matchMedia("(max-width: 900px)"); let W = 1, Vh = 1, stops = [], endT = 0, pS = 0;
  function measure() {
    W = html.clientWidth; const stage = $(".stage"); Vh = stage ? stage.offsetHeight : innerHeight; const top = (el) => el.getBoundingClientRect().top + scrollY;
    stops = PL.map((p) => {
      const el = sec[p.id], T = top(el), H = el.offsetHeight, c = cards[p.id]; at[p.id].T = T; if (!c) return { ...p, el, enter: T - 0.3 * Vh, leave: T + H - 0.72 * Vh, home: T, rect: null };
      const l = c.offsetLeft, y = c.offsetTop, rect = narrow.matches ? [W * 0.075, W * 0.925, 66, Math.max(y - 18, 190)] : [Math.max(W * 0.04, 28), l - W * 0.035, Math.max(80, Vh * 0.095), Vh * 0.675], enter = T + 0.08 * Vh, leave = T + H - Vh; return { ...p, el, enter, leave, home: mix(enter, leave, 0.4), rect };
    });
    endT = top($("#end"));
  }

  /* ---------- the ride ---------- */
  const P = { mode: "ride", s: 2, hour: 19.25, leg: "f1", t: 0, hero: 1, place: null, w: 0, rect: null, side: 0, end: 0, rain: 0, sway: [0, 0], gps: 0, gpsK: 0 }, seen = new Set(), mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let here = "", lastAt = "", target = "f1", toGo = 0;
  function ride(dt) {
    const to = scrollY; pS = Math.abs(to - pS) < 0.4 ? to : pS + (to - pS) * (1 - Math.exp(-dt * 6)); let i = 0; while (i < stops.length && pS >= stops[i].leave) i++;
    const prev = stops[i - 1], cur = stops[i], a = prev ? prev.leave : 0, b = cur ? cur.enter : endT, u = clamp((pS - a) / Math.max(b - a, 1)), e = u * u * (3 - 2 * u);
    P.mode = "ride"; P.s = mix(prev ? prev.s : 2, cur ? cur.s : C.route.len - 1, e); P.hour = mix(HOURS[prev ? prev.id : "top"], HOURS[cur ? cur.id : "end"], u); P.leg = cur ? cur.id : "contact"; P.t = u; P.hero = prev ? 0 : 1 - ss(0, 0.28, u);
    const wp = prev ? 1 - ss(0, 0.24, u) : 0, wc = cur ? ss(0.76, 1, u) : 0, p = wp > 0 ? prev : cur; P.place = p ? p.id : null; P.w = wp > 0 ? wp : wc; P.rect = p && p.rect; P.side = narrow.matches ? 0 : 1; P.end = ss(endT - 0.85 * Vh, endT - 0.1 * Vh, pS);
    P.rain = Math.max(cur && cur.id === "weather" ? ss(0.45, 0.9, u) : 0, prev && prev.id === "weather" ? 1 - ss(0.1, 0.6, u) : 0); P.gps = cur ? cur.s : 0; P.gpsK = (1 - P.hero) * (1 - P.w) * ss(0, 0.1, u);
    for (const s of stops) { const on = pS > s.enter - 0.14 * Vh && pS < s.leave + 0.12 * Vh; if (on !== s.el.classList.contains("is-on")) { s.el.classList.toggle("is-on", on); if (on && !seen.has(s.id)) { seen.add(s.id); if (pS > 10) SFX.play("ow-lamp"); } } }
    flag(html, "is-late", stops[i - 1] && stops[i - 1].id === "about" ? P.end < 0.4 : pS > at.about.T - 0.02 * Vh && P.end < 0.4); target = cur ? cur.id : null; toGo = cur ? cur.s - P.s : 0;
    const w = P.end > 0.4 ? "end" : pS < 0.32 * Vh ? "top" : stops.find((s) => pS > s.enter - 0.14 * Vh && pS < s.leave + 0.12 * Vh); where(typeof w === "string" ? w : w ? w.id : "road");
    if (visiting && here !== visiting && here !== "road") visiting = null; $("#back").hidden = !visiting; $("#seat").hidden = !!visiting; return P;
  }
  function where(id) { if (here === id) return; here = id; if (at[id]) lastAt = id; html.dataset.at = id; flag(html, "at-place", !!at[id]); $$(".nav a").forEach((a) => { const on = a.dataset.go === id || (a.dataset.go === "f1" && by[id]); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }

  /* ---------- behind the wheel ---------- */
  const keys = new Set(), joy = { x: 0, y: 0, hand: false }, KEY = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "hand" };
  const input = () => ({ gas: clamp((keys.has("up") ? 1 : 0) - (keys.has("down") ? 1 : 0) - joy.y, -1, 1), turn: clamp((keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0) + joy.x, -1, 1), hand: keys.has("hand") || joy.hand });
  const won = new Set((() => { try { return JSON.parse(localStorage.getItem("owDone")) || []; } catch (e) { return []; } })().filter((id) => at[id])), save = () => { try { localStorage.setItem("owDone", JSON.stringify([...won])); } catch (e) { /* private mode */ } };
  let savedY = 0, visiting = null, parked = null, chosen = null, line = null, lineAt = 0, lineFor = "", redo = 0, armed = {};
  const gap = (id) => Math.hypot(at[id].pin[0] - E.st.x, at[id].pin[1] - E.st.z);
  function nextQuest() { if (chosen && at[chosen]) return chosen; const left = MIS.filter((id) => !won.has(id)); if (left.length) return left.reduce((a, b) => (gap(a) < gap(b) ? a : b)); return !won.has("contact") ? "contact" : !won.has("about") ? "about" : null; }
  function road(id) { lineFor = id || ""; line = id ? E.way(gap(id) < 60 ? [[E.st.x, E.st.z], at[id].pin] : C.way(E.st.x, E.st.z, ...at[id].pin)) : null; lineAt = 0; redo = 1.2; if (!id) E.W3.gps2.material.uniforms.uTo.value = 0; }
  function sit(pos) {
    if (!E || mode === "drive") return; if (atlas.open) atlas.close(); savedY = scrollY; E.leave(1.3); const f = pos || { x: E.st.x, z: E.st.z, yaw: E.st.yaw }; E.take(f.x, f.z, f.yaw); mode = "drive"; visiting = null; chosen = null; keys.clear(); joy.x = joy.y = 0; joy.hand = false; armed = {}; PL.forEach((p) => { armed[p.id] = Math.hypot(p.pin[0] - f.x, p.pin[1] - f.z) > 16; if (!armed[p.id] && seen.has(p.id)) won.add(p.id); }); save(); // the place under the wheels has just been visited
    flag(html, "is-drive", true); $("#wheel").hidden = false; $("#back").hidden = true; $("#seat").hidden = true; where("drive"); list(); if (document.activeElement) document.activeElement.blur(); SFX.play("ow-door"); road(nextQuest()); if (!pos) toast(t("w.t.start"));
  }
  function stand(id) { // leave the wheel: back to the page, at the same place or at the mission
    if (mode !== "drive") return; mode = "ride"; E.leave(1.5); E.letGo(); keys.clear(); flag(html, "is-drive", false); $("#wheel").hidden = true; hideToast(); const y = id ? stops.find((s) => s.id === id).home : savedY; scrollTo(0, y); pS = scrollY; if (!id) SFX.play("ow-door"); here = "";
  }
  function arrive(id) {
    const first = !won.has(id); won.add(id); save(); parked = { x: E.st.x, z: E.st.z, yaw: E.st.yaw }; if (chosen === id) chosen = null; stand(id); visiting = id; seen.add(id); SFX.play("ow-star"); list();
    if (num(id) && first) toast(MIS.every((m) => won.has(m)) ? t("w.t.all") : t("w.t.done", { n: MIS.filter((m) => won.has(m)).length, p: t("w.p." + id) }));
  }
  function drive(dt) {
    P.mode = "drive"; P.hour = mix(P.hour, Math.max(P.hour, 20.6), 1 - Math.exp(-dt * 0.5)); const st = E.st; P.rain = at.weather ? 1 - ss(60, 130, gap("weather")) : 0; P.end = P.hero = P.w = 0;
    for (const p of PL) { const d = gap(p.id); if (d > 16) armed[p.id] = true; else if (d < 5.5 && armed[p.id]) { arrive(p.id); return ride(dt); } }
    const id = nextQuest(); target = id; redo -= dt; if ((id || "") !== lineFor) road(id);
    if (line) { lineAt = line.near(st.x, st.z, Math.max(0, lineAt - 12), Math.min(line.len, lineAt + 90)); const q = line.at(lineAt); if (redo < 0 && Math.hypot(q[0] - st.x, q[1] - st.z) > 26) road(id); toGo = line.len - lineAt; E.W3.gps2.material.uniforms.uFrom.value = lineAt + 5; }
    return P;
  }
  const onHit = (k) => { SFX.play("ow-hit", k); if (k > 0.35 && navigator.vibrate && narrow.matches) navigator.vibrate(18); };

  const typing = (e) => e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || html.classList.contains("sw-lock") || html.classList.contains("loading") || typing(e)) return;
    if (e.code === "KeyM") { if (!e.repeat) (atlas.open ? atlas.close() : openMap()); return; }
    if (mode !== "drive" || atlas.open) return; if (e.code === "Escape") { stand(); return; }
    const k = KEY[e.code]; if (k) { e.preventDefault(); keys.add(k); $("#keys").classList.add("is-known"); }
  });
  addEventListener("keyup", (e) => { const k = KEY[e.code]; if (k) keys.delete(k); }); addEventListener("blur", () => keys.clear());
  const stick = $("#stick"), knob = $("i", stick); let finger = null;
  const pull = (e) => { const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.8), y = (e.clientY - r.top - R) / (R * 0.8); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } joy.x = Math.abs(x) < 0.12 ? 0 : Math.sign(x) * ((Math.abs(x) - 0.12) / 0.88) ** 1.4; joy.y = Math.abs(y) < 0.15 ? 0 : y; knob.style.transform = `translate(${x * R * 0.62}px, ${y * R * 0.62}px)`; };
  stick.addEventListener("pointerdown", (e) => { finger = e.pointerId; try { stick.setPointerCapture(finger); } catch (x) { /* a synthetic pointer */ } pull(e); e.preventDefault(); }); stick.addEventListener("pointermove", (e) => { if (e.pointerId === finger) pull(e); });
  const drop = (e) => { if (e.pointerId !== finger) return; finger = null; joy.x = joy.y = 0; knob.style.transform = ""; }; stick.addEventListener("pointerup", drop); stick.addEventListener("pointercancel", drop);
  const hand = $("#hand"); hand.addEventListener("pointerdown", (e) => { joy.hand = true; e.preventDefault(); }); ["pointerup", "pointercancel", "pointerleave"].forEach((n) => hand.addEventListener(n, () => { joy.hand = false; }));

  /* ---------- short messages ---------- */
  const toastEl = $("#toast"); let toastId = 0; function toast(s) { toastEl.textContent = s; toastEl.classList.add("is-on"); clearTimeout(toastId); toastId = setTimeout(hideToast, 5200); } function hideToast() { toastEl.classList.remove("is-on"); }

  /* ---------- dials and the small map ---------- */
  const mini = $("#mini"), arrow = $("#arrow"); let hudWords = "", beat = 0, shown = 0;
  function hud(dt) {
    const st = E.st, v = Math.abs(st.v) * 3.6, km = mode === "drive" ? v : 230 * (1 - Math.exp(-v / 190)); shown = mix(shown, km, 1 - Math.exp(-dt * 9)); const h = P.hour % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60); text($("#clock"), `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`);
    if (++beat % 2) return; text($("#kmh"), String(Math.round(shown))); const key = `${target}|${mode}|${K.lang()}`; if (key !== hudWords) { hudWords = key; text($("#questName"), target ? t("w.p." + target) : ""); $(".next").hidden = !target; }
    if (target) { const d = Math.max(0, toGo); text($("#questDist"), d < 6 ? t("w.here") : d > 950 ? t("w.km", { n: (d / 1000).toFixed(1).replace(".", K.lang() === "en" ? "." : ",") }) : t("w.m", { n: Math.round(d / 10) * 10 })); const l = mode === "drive" ? line : C.route, s = mode === "drive" ? lineAt : P.s; if (l) { const q = l.at(Math.min(s + 24, mode === "drive" ? l.len : at[target].s)); if (Math.hypot(q[0] - st.x, q[1] - st.z) > 4) arrow.style.transform = `rotate(${(st.yaw - Math.atan2(q[0] - st.x, q[1] - st.z)).toFixed(3)}rad)`; } }
    if (beat % 4 === 0 && $("#hud").offsetWidth) { const r = mode === "drive" ? (line ? line.pts.slice(lineAt) : []) : target ? C.route.pts.slice(Math.floor(P.s), Math.ceil(at[target].s)) : []; MAP.mini(mini, { k: 1.25, x: st.x, z: st.z, yaw: PI - st.yaw, route: r, pins: PL.map((p) => ({ x: p.pin[0], z: p.pin[1], next: p.id === target, done: mode === "drive" ? won.has(p.id) : seen.has(p.id) })) }); }
  }

  /* ---------- the big map ---------- */
  const atlas = $("#atlas"), pinsEl = $("#atlasPins"), pct = (p) => `left:${((p.pin[0] - C.X0) / (C.X1 - C.X0) * 100).toFixed(2)}%;top:${((p.pin[1] - C.Z0) / (C.Z1 - C.Z0) * 100).toFixed(2)}%`;
  const mark = (id) => `<span class="num"><svg aria-hidden="true"><use href="#i-star"/></svg><b>${num(id) || (id === "about" ? "A" : "@")}</b></span>`, done = (id) => won.has(id) || seen.has(id);
  function list() {
    const row = (p) => `<li class="${won.has(p.id) ? "is-won" : ""}${done(p.id) ? " is-seen" : ""}">`; $("#quests").innerHTML = PL.filter((p) => num(p.id)).map((p) => `${row(p)}<i><svg aria-hidden="true"><use href="#i-star"/></svg></i>${esc(t("w.p." + p.id))}</li>`).join("");
    $("#atlasList").innerHTML = PL.map((p) => `${row(p)}<button type="button" data-to="${p.id}">${mark(p.id)}<span><b>${esc(titleOf(p.id))}</b><i>${esc(t("w.p." + p.id))}</i></span></button></li>`).join("");
    pinsEl.innerHTML = PL.map((p) => `<button type="button" class="pin${done(p.id) ? " is-seen" : ""}${p.pin[0] > 300 ? " is-east" : ""}" data-to="${p.id}" style="${pct(p)}" tabindex="-1" aria-label="${esc(titleOf(p.id))}">${mark(p.id)}<span>${esc(t("w.s." + p.id))}</span></button>`).join("");
    $("#atlasHint").textContent = t(mode === "drive" ? "w.hintDrive" : live ? "w.hintRide" : "w.hintFlat");
  }
  function drawBig() {
    const cv = $("#big"), g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(MAP.base(1), 0, 0, cv.width, cv.height); g.translate(-C.X0, -C.Z0);
    if (mode === "drive") { if (line) MAP.route(g, line.pts.slice(lineAt), 7, MAP.COL.mark); } else { const n = live ? Math.floor(P.s) : 0; MAP.route(g, C.route.pts, 7, "rgba(255,178,56,.42)"); if (n > 2) MAP.route(g, C.route.pts.slice(0, n), 7, MAP.COL.mark); }
    if (E) { g.save(); g.translate(E.st.x, E.st.z); g.rotate(PI - E.st.yaw); g.scale(1.9, 1.9); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = MAP.COL.ink; g.stroke(); g.fillStyle = "#ff4f6d"; g.fill(); g.restore(); }
  }
  function openMap() { if (atlas.open || html.classList.contains("sw-lock")) return; keys.clear(); list(); drawBig(); atlas.showModal(); $("#atlasList button").focus(); SFX.play("ow-map"); pause(); }
  atlas.addEventListener("close", () => { SFX.play("ow-map"); pause(); }); atlas.addEventListener("click", (e) => { if (e.target === atlas) atlas.close(); const b = e.target.closest("[data-to]"); if (b) { const id = b.dataset.to; atlas.close(); travel(id); } }); $("#atlasX").addEventListener("click", () => atlas.close());
  $$("[data-map]").forEach((b) => b.addEventListener("click", openMap));

  /* ---------- fast travel ---------- */
  const veilEl = $("#veil"); let busy = false;
  async function veil(fn) {
    if (busy) return; busy = true; const i = $("i", veilEl); veilEl.classList.add("is-on"); await i.animate([{ transform: "scale(0) rotate(-50deg)" }, { transform: "scale(1) rotate(0deg)" }], { duration: 440, easing: "cubic-bezier(.6,.05,.85,.4)", fill: "forwards" }).finished; fn(); await sleep(170);
    await veilEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" }).finished; veilEl.classList.remove("is-on"); veilEl.getAnimations({ subtree: true }).forEach((a) => a.cancel()); busy = false;
  }
  function travel(id) {
    stopTween(); const el = id === "top" ? $("#top") : sec[id]; if (!el) return;
    if (!live) { el.scrollIntoView({ behavior: K.env.reduced ? "auto" : "smooth", block: "start" }); return; }
    if (mode === "drive") { veil(() => { const s = Math.max(2, at[id].s - 26), a = C.route.at(s), b = C.route.at(s + 2); E.take(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); PL.forEach((p) => { armed[p.id] = true; }); chosen = id; road(id); }); return; }
    veil(() => { visiting = null; scrollTo(0, id === "top" ? 0 : stops.find((s) => s.id === id).home); pS = scrollY; });
  }
  let tween = 0; const stopTween = () => { cancelAnimationFrame(tween); tween = 0; };
  function rideTo(id) { if (!live) return travel(id); stopTween(); const y = stops.find((s) => s.id === id).home, y0 = scrollY, t0 = performance.now(), T = 6200; SFX.play("ow-door"); const step = (n) => { const k = clamp((n - t0) / T); scrollTo(0, mix(y0, y, k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); tween = k < 1 ? requestAnimationFrame(step) : 0; }; tween = requestAnimationFrame(step); }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach((n) => addEventListener(n, () => tween && stopTween(), { passive: true }));
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); const id = g.dataset.go; if (mode === "drive") stand(); if (id === "top" && scrollY < 20) return; travel(id); if (at[id] && g.closest(".nav")) { const h = $("h2", sec[id]); h.tabIndex = -1; h.focus({ preventScroll: true }); } return; }
    const r = e.target.closest("[data-ride]"); if (r) return rideTo(r.dataset.ride); if (e.target.closest("[data-drive]")) return sit();
  });
  $("#out").addEventListener("click", () => stand()); $("#back").addEventListener("click", () => { const p = parked, id = visiting; if (!p) return; const y = savedY; sit(p); savedY = y; armed[id] = false; });
  $("main").addEventListener("focusin", (e) => { if (!live || mode === "drive") return; const s = stops.find((x) => x.el.contains(e.target)); if (s && cards[s.id] && !s.el.classList.contains("is-on")) { stopTween(); scrollTo(0, s.home); } }); // keyboard: the car goes where the focus goes

  /* ---------- the message form ---------- */
  const say = $("#msgStatus"); K.bindForm($("#msgForm"), (key, kind, mail) => { say.className = kind ? "is-" + kind : ""; say.innerHTML = key ? t(key) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; });

  /* ---------- the page without 3D: the same places as pictures ---------- */
  function stills() { for (const [id, el] of [["hero", $("#top")], ...Object.entries(sec), ["end", $("#end")]]) { if ($(".still", el)) continue; const p = document.createElement("picture"); p.className = "still"; p.innerHTML = `<source media="(max-aspect-ratio: 9/10)" srcset="still/${id}-m.webp"><img src="still/${id}.webp" alt="" ${id === "hero" ? "" : 'loading="lazy"'} decoding="async">`; el.prepend(p); } }
  function flat(why) { const was = E && here !== "top" && here !== "end" ? lastAt : ""; if (mode === "drive") stand(); live = false; list(); if (E) E.stop(); E = null; html.classList.remove("live", "loading", "is-drive", "at-place"); html.classList.add("flat"); $$(".is-on", $("main")).forEach((x) => x.classList.remove("is-on")); stills(); if (was) sec[was].scrollIntoView(); if (why) toast(why); }

  addEventListener("scroll", () => { if (!live) flag(html, "is-late", scrollY > innerHeight * 0.4); }, { passive: true });

  /* ---------- start ---------- */
  let off = false; function pause() { const o = atlas.open || html.classList.contains("sw-lock"); if (!E || o === off) return; off = E.paused = o; if (off) E.stop(); else E.start(); }
  $("#loadStar").innerHTML = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2 - PI / 2, r = i % 2 ? 37 : 46; return `<circle cx="${(60 + Math.cos(a) * r).toFixed(1)}" cy="${(60 + Math.sin(a) * r).toFixed(1)}" r="4" style="--i:${i}"/>`; }).join("");
  K.onLang(() => { words(); if (live) requestAnimationFrame(measure); }); K.start();

  async function launch() {
    if (!live) { stills(); html.dataset.ready = 1; return; }
    try {
      const want = ["800 40px 'Sofia Sans Extra Condensed'", "700 40px 'Sofia Sans'", "900 40px 'Zen Maru Gothic'"].map((f) => document.fonts.load(f, f.includes("Zen") ? "かなたび" : "Aя")); await Promise.race([Promise.all(want).catch(() => {}), sleep(2500)]);
      const { createEngine } = await import($("[data-engine]").href), S = "../studio/shots/", clips = Object.fromEntries(C.missions.map((m) => [m.id, { still: `${S}${m.id}.webp`, src: `${S}${m.id}.mp4` }]));
      const cv = $("#city"); let tick = 0; E = await createEngine({ canvas: cv, low: narrow.matches || matchMedia("(pointer: coarse)").matches, clips, input, plan: (dt) => { if (!E) return P; mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3)); P.sway[0] = mouse.x * 0.55; P.sway[1] = mouse.y * 0.18; const p = mode === "drive" ? drive(dt) : ride(dt); if (++tick % 1 === 0) hud(dt); SND.engine(E.st.v, mode === "drive" ? input().gas : clamp(E.st.v / 60)); SND.rain(P.rain); SND.night(ss(21.5, 24, P.hour) * (1 - ss(28, 30, P.hour)) * (1 - P.rain)); return p; } });
      if (K.env.saveData) E.noFilm = true; E.pinned = (id, d) => (mode === "drive" ? !!at[id] && (!won.has(id) || target === id) : id === target && d > 18 && P.hero < 0.5); E.onHit = onHit; E.onLost = () => flat(t("w.t.lost"));
      const fit = () => E && E.resize(cv.clientWidth, cv.clientHeight); let lw = 0, lh = 0; measure(); await E.ready(); fit(); lw = cv.clientWidth; lh = cv.clientHeight; boards();
      let rs = 0; const re = () => { clearTimeout(rs); rs = setTimeout(() => { if (!live) return; const f = stops.length && pS / Math.max(1, endT); measure(); if (cv.clientWidth !== lw || cv.clientHeight !== lh) { if (cv.clientWidth !== lw && mode === "ride") { scrollTo(0, f * endT); pS = scrollY; } lw = cv.clientWidth; lh = cv.clientHeight; fit(); } }, 160); }; addEventListener("resize", re); new ResizeObserver(re).observe($("main"));
      addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse.tx = e.clientX / W * 2 - 1; mouse.ty = e.clientY / Vh * 2 - 1; } }, { passive: true }); new MutationObserver(pause).observe(html, { attributes: true, attributeFilter: ["class"] });
      const want0 = location.hash.slice(1), id = want0 === "projects" ? "f1" : want0 === "app" ? "kana" : want0; if (at[id]) scrollTo(0, stops.find((s) => s.id === id).home); pS = scrollY; E.start(); setTimeout(() => { if (E) E.signOn = true; }, 500); askWeather();
    } catch (err) { console.warn("Open world: 3D is off,", err && err.message); flat(); }
    html.classList.remove("loading"); html.dataset.ready = 1;
  }
  launch(); if (!live) askWeather();
  window.OW = { get E() { return E; }, P, sit, stand, travel, won, seen, C, get stops() { return stops; }, jump(id, k = 0.4) { const s = stops.find((x) => x.id === id); scrollTo(0, s ? mix(s.enter, s.leave, k) : id); pS = scrollY; }, keys, get mode() { return mode; } };
})();
