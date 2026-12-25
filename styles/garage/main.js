/* ==========================================================
   GARAGE · main
   Scroll chooses the stop. Between two stops the car comes apart, the new paint runs over the room, and the car is put
   together again as another build. The guest may turn the car, take it apart with the slider and start the engine at any time.
   ========================================================== */
import { WORDS } from "./words.js?v=ad5ee659";
import { makeSound } from "./sound.js?v=2f1d3f57";
const K = window.KIT, SFX = K.sfx, t = K.t, env = K.env, root = document.documentElement, qs = new URLSearchParams(location.search), PI = Math.PI;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ease = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));
K.addStrings(WORDS);

/* ---------- the looks: one colour for the room and the car ---------- */
const LOOKS = {
  hero: { room: "#6fd3b4", ink: "#0a3328", floor: "ring", word: "SHAHRIYOR" },
  f1: { room: "#e0261c", ink: "#ffffff", floor: "f1", inkA: 0.20, rec: 1 },
  weather: { room: "#7fb0d2", ink: "#0a2438", floor: "weather", wet: 1, mud: 1 },
  cinema: { room: "#cfcfcb", ink: "#ffffff", floor: "cinema", lamp: 0.11, film: 1 },
  night: { room: "#f4df12", ink: "#141204", floor: "night", lamp: 0.94, cut: 1, glow: 0.9, glowC: "#18e0ff", acc: "#0fd8ff" },
  pong: { room: "#8657ee", ink: "#ffffff", floor: "pong", spark: 1 },
  kana: { room: "#f6a8bd", ink: "#471226", floor: "kana", petals: 1 },
  about: { room: "#f4b96a", ink: "#3a2005", floor: "ring" },
  contact: { room: "#e8e5de", ink: "#24231f", floor: "out" },
  other: { room: "#1f7f73", ink: "#ffffff", floor: "ring" },
};
const SPARE = ["#1f7f73", "#ff8a3c", "#5aa9e6", "#c9d64a"]; // rooms for projects that have no build of their own yet
const SWATCH = ["#6fd3b4", "#e0261c", "#f4df12", "#ff8a3c", "#8657ee", "#5aa9e6", "#f6a8bd", "#e8e5de"];
const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
const inkFor = (hex) => { const n = parseInt(hex.slice(1), 16), k = 0.17, d = (v) => Math.round(v * k).toString(16).padStart(2, "0"); return lum(hex) > 0.24 ? "#" + d(n >> 16) + d(n >> 8 & 255) + d(n & 255) : "#ffffff"; };

/* ---------- the projects: a stop for every one of config.js ---------- */
const KNOWN = { "Shaha01/F1-Maps": "f1", "Shaha01/Weather-VUE": "weather", "Shaha01/CiniPhille": "cinema", "Shaha01/Cyberpunk2077-VUE": "night", "Shaha01/PingPong": "pong" };
const raw = new Map((K.site.projects || []).map((p) => [p.repo, p])), works = K.projects().sort((a, b) => ((raw.get(a.repo).studio || {}).order || 99) - ((raw.get(b.repo).studio || {}).order || 99));
works.forEach((p, i) => {
  const kind = KNOWN[p.repo] || "other", clip = kind === "other" ? "" : kind, el = document.createElement("section"); el.className = "stop"; el.id = i ? "p-" + (clip || i) : "projects"; el.dataset.stop = kind; el.dataset.repo = p.repo; el.setAttribute("aria-label", p.title);
  const pic = clip ? `../studio/shots/${clip}.webp` : K.esc(p.preview);
  el.innerHTML = `<div class="panel job">${pic ? `<figure class="rec"><img src="${pic}" width="1280" height="800" alt="${K.esc(p.title)}" loading="lazy" decoding="async"></figure>` : ""}<p class="job__build" data-i18n="g.b.${kind}"></p><h2 class="title title--job">${K.esc(p.title)}</h2><p class="say" data-desc></p><p class="job__what" data-i18n="g.d.${kind}"></p><p class="meta"><span>${K.esc(p.lang || "")}</span><span data-upd></span></p><p class="acts">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span></a>` : ""}<a class="btn btn--line" href="${K.esc(p.code)}" target="_blank" rel="noopener"><span data-i18n="projects.code"></span></a></p></div>`;
  $("#app").before(el);
});
{ const f = document.createElement("figure"); f.className = "rec"; f.innerHTML = `<img src="../studio/shots/kana.webp" width="1280" height="800" alt="Kanatabi" loading="lazy" decoding="async">`; $("#app .panel").prepend(f); }

let spare = 0; const EL = $$(".stop"), STOPS = EL.map((el, i) => { const id = el.dataset.stop; let look = LOOKS[id === "skills" ? "hero" : id === "exit" ? "contact" : id]; if (id === "other") { const room = SPARE[spare++ % SPARE.length]; look = { ...LOOKS.other, room, ink: room === SPARE[0] ? "#ffffff" : inkFor(room) }; } return { i, id, el, look, build: { f1: 1, weather: 1, cinema: 1, night: 1, pong: 1, kana: 1 }[id] ? id : "base", panel: $(".panel", el), clip: el.dataset.repo ? (KNOWN[el.dataset.repo] || "") : id === "kana" ? "kana" : "", a: 0, b: 0, shot: null, vis: -1, e: id === "skills" ? 1 : 0 }; });
const stopOf = (id) => STOPS.find((s) => s.id === id), SK = stopOf("skills"), AB = stopOf("about"), CO = stopOf("contact"), EX = stopOf("exit");

/* ---------- texts ---------- */
function texts() {
  const list = K.projects(), short = innerWidth < 760 || innerHeight < 820;
  STOPS.forEach((s) => { const p = list.find((q) => q.repo === s.el.dataset.repo); if (!p) return; const st = raw.get(p.repo).studio; $("[data-desc]", s.el).textContent = short && st ? st[K.lang()] || st.ru : p.desc; $("[data-upd]", s.el).textContent = p.updated ? t("projects.updated") + " " + p.updated : ""; });
  $("#hint").textContent = t(env.finePointer ? "g.hint" : "g.hintTouch"); $("#orderDate").textContent = K.fmtDate(new Date().toISOString()); startLabel(); if (E) { measure(); words(); wires(); }
}
{ const d = new Date(); $("#orderNo").textContent = String(d.getFullYear()).slice(2) + "/" + String(Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5)).padStart(3, "0"); }
K.bindForm($("#msgForm"), (key, kind, mail) => { const o = $("#msgStatus"); o.className = "msg__status" + (kind ? " is-" + kind : ""); o.innerHTML = key ? K.esc(t(key)) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; });
const burger = $("#burger"), menu = (on) => { root.classList.toggle("menu-open", on); burger.setAttribute("aria-expanded", String(on)); }; burger.addEventListener("click", () => menu(!root.classList.contains("menu-open"))); $("#nav").addEventListener("click", () => menu(false)); addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); });

let E = null, A = null, W = innerWidth, H = innerHeight, phone = false, sy = scrollY, cur = null; const snd = makeSound(SFX);
/* ---------- the calm version: pictures, no movement ---------- */
function flat() {
  root.classList.remove("live", "loading"); root.classList.add("flat"); $("#tools").hidden = true; $$('[data-i18n="g.d.pong"]').forEach((p) => { p.dataset.i18n = "g.f.pong"; p.textContent = t("g.f.pong"); }); $$(".unit__b").forEach((b) => { b.tabIndex = -1; }); STOPS.forEach((s) => { const l = s.look; s.el.style.setProperty("--room", l.lamp && l.lamp < 0.5 ? "#3a3a39" : l.room); s.el.style.setProperty("--ink", l.ink); s.el.style.setProperty("--pic", `url(still/${s.id === "other" ? "hero" : s.id}.webp)`); s.el.style.setProperty("--picm", `url(still/${s.id === "other" ? "hero" : s.id}-m.webp)`); if (s.panel) { s.panel.style.cssText = ""; s.panel.inert = false; } });
  root.dataset.ready = "1"; const b = $("#boot"); if (b) b.remove();
}

/* ---------- where the guest is ---------- */
const tallScreen = () => innerWidth / innerHeight < 0.8 || (innerWidth < 760 && innerWidth / innerHeight < 1.3);
function measure() {
  W = innerWidth; H = innerHeight; phone = tallScreen(); const mid = !phone && W / H < 1.35, side = !phone && H <= 500;
  STOPS.forEach((s) => { const r = s.el.getBoundingClientRect(), top = r.top + scrollY; s.a = s.i ? top : 0; s.b = Math.max(s.a + 2, top + r.height - H); if (s.id === "hero") s.b = H * 0.12; });
  STOPS.forEach((s) => { const f = s.panel && $(".rec", s.el); if (!f) return; f.style.height = ""; if (!phone || !f.offsetHeight) return; const h = f.offsetHeight, room = H * 0.55 - (f.parentNode.lastElementChild.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom) - 96; if (room < h) f.style.height = Math.max(room, 92) + "px"; }); // a long text must not push the recording over the car
  const L = phone ? 0 : side ? 0.43 : mid ? 0.40 : 0.34, job = phone ? [W * 0.02, W * 0.98, 62, H * 0.44] : [W * L, W * 0.985, H * 0.17, H * 0.84], full = phone ? [W * 0.00, W * 1.0, 70, H * 0.54] : side ? [W * 0.42, W * 1.0, H * 0.16, H * 0.82] : [W * 0.10, W * 0.92, H * 0.15, H * 0.74], Z = phone ? 1.0 : 1;
  const S = (rect, yaw, span, at = [0, 0.62, 0], el = 0.055, dist = 9.5, o = {}) => ({ rect, yaw, span: phone ? [span[0] * (o.ph || 0.86), span[1]] : span, at, el, dist, z: 0, ...o });
  const SH = {
    hero: S(full, phone ? -0.86 : -0.60, [5.9, 2.2], [0.04, 0.66, 0], 0.050),
    skills: S(phone ? [W * 0.01, W * 0.99, 78, H * 0.51] : side ? [W * 0.24, W * 0.98, 50, H * 0.63] : [W * (mid ? 0.17 : 0.19), W * (mid ? 0.86 : 0.81), H * 0.10, H * 0.95], -0.30, [6, 2.4], [0, 0.62, 0], 0.055, 9.5, { open: phone ? 9.3 : 9.0, openY: 4.7 }),
    f1: S(job, phone ? -0.95 : -0.74, [6.1, 2.4]), weather: S(job, phone ? -0.78 : -0.50, [5.9, 2.5], [0, 0.72, 0], 0.045), cinema: S(phone ? [W * 0.02, W * 0.98, 84, H * (W > 600 ? 0.60 : 0.49)] : [W * 0.52, W * 1.02, H * 0.44, H * 0.92], phone ? 1.42 : 2.02, phone ? [6.4, 3.6] : [5.4, 1.95], phone ? [0, 1.5, 0] : [0, 0.66, 0], 0.085, 9.5, { ph: 1, film: phone ? [0, 3.75, 4.3, 2.69] : [-3.7, 3.45, 4.16, 2.6] }),
    night: S(job, phone ? -1.05 : -0.92, [5.8, 2.4], [0, 0.60, 0], 0.035), pong: S(job, phone ? -0.70 : -0.30, [6.0, 2.9], [0, 0.95, 0], 0.075), kana: S(job, PI + (phone ? 0.80 : 0.42) - 2 * PI, [6.0, 2.4]),
    about: S(phone ? [0, W, 70, H * 0.46] : [W * (mid ? 0.42 : 0.40), W * 1.0, H * 0.14, H * 0.90], -2.46, phone ? [2.6, 1.7] : [3.5, 1.85], phone ? [-1.05, 0.98, 0] : [-0.95, 0.98, 0], 0.10, 6.2, { ph: 1, man: [1.50, 1.05, 1.16], manW: 1.04 }),
    contact: S(phone ? [W * 0.02, W * 0.98, 62, H * 0.34] : [W * 0.47, W * 1.0, H * 0.17, H * 0.86], -4.16, [6.0, 2.4]), exit: S(phone ? [W * 0.02, W * 0.98, H * 0.16, H * 0.62] : [W * 0.12, W * 0.88, H * 0.16, H * 0.78], -PI * 1.5, phone ? [4.6, 3] : [8.4, 3.0], [0, 1.0, 0], 0.07),
  }; SH.other = S(job, -0.55, [6.0, 2.4]); void Z;
  if (phone) { const c = SH.cinema, f = c.film, top = c.at[1] - 12.4 * Math.tan(c.el) + ((c.rect[2] + c.rect[3]) / 2 - 80) / wallScale({ shot: c }), hh = Math.min(f[3], (top - 1.2) / 2); c.film = [f[0], Math.min(f[1], top - hh), f[2] * hh / f[3], hh]; } // the picture on the wall stays under the top bar
  STOPS.forEach((s) => { s.shot = SH[s.id] || SH.other; });
  // the page may have fewer pixels of height than a panel needs: then the panel simply scrolls
  STOPS.forEach((s) => { if (!s.panel || s.id === "hero") return; const h = s.panel.offsetHeight; s.tall = h > H + 2 || (phone && s.id === "about"); s.panel.style.top = Math.min(phone && s.id === "about" ? H * 0.47 : 0, H - h) + "px"; });
}
function where(y) { for (let i = 0; i < STOPS.length; i++) { const s = STOPS[i], n = STOPS[i + 1]; if (y <= s.b || !n) return { s, n, u: 0, h: clamp((y - s.a) / (s.b - s.a)) }; if (y < n.a) return { s, n, u: (y - s.b) / (n.a - s.b), h: 1 }; } }
const home = (s) => (s.i === 0 ? 0 : s.id === "exit" ? s.b : Math.round(Math.min(s.a + (s.b - s.a) * (s.tall ? 0 : 0.30), s.b)));

/* ---------- the big word behind the car: as wide as this screen shows of the wall ---------- */
const wallScale = (s) => { const o = s.shot, sc = Math.min((o.rect[1] - o.rect[0]) / o.span[0], (o.rect[3] - o.rect[2]) / o.span[1]); return sc * o.dist / (o.dist + 12.4); };
function wordOf(s) { const text = s.id === "hero" || s.id === "skills" ? LOOKS.hero.word : s.id === "exit" || s.id === "contact" || s.id === "cinema" ? "" : t("g.w." + s.id); if (!text) return A.word("", {}); const b = s.id === "skills" ? STOPS[0] : s, o = b.shot, k = wallScale(b), cy = (o.rect[2] + o.rect[3]) / 2, up = (cy - (phone ? 66 : 84)) / k, wide = (b.id === "hero" ? W * 0.94 : (o.rect[1] - o.rect[0]) * 0.98) / k, base = phone ? 1.7 : 1.42, kana = s.id === "kana"; return A.word(text, { fit: Math.min(18.6, wide), tall: clamp(up - base, 0.9, 5.05 - base), base, kana, wide: b.id === "hero" ? "extra-expanded" : "" }); }
function lookOf(s) { const l = s.look, id = s.id; return { room: l.room, acc: l.acc || "#f7f6f2", ink: l.wordInk || (lum(l.room) > 0.24 ? inkFor(l.room) : "#ffffff"), inkA: l.inkA || (lum(l.room) > 0.24 ? 0.20 : 0.24), word: wordOf(s), deco: A.deco(id, l.room), floor: A.floor(l.floor) }; }
function words() { if (cur) { E.R.uWordB.value = wordOf(cur); E.car && warmed.clear(); } }

/* ---------- user's hands ---------- */
const hand = { spin: 0, v: 0, tilt: 0, down: false, x: 0, y: 0, moved: 0, id: -1, e: 0, ov: 0, ovT: 0, ovAt: 0 }, eng = { on: false, crank: 0, rpm: 0, gas: 0, auto: false, kick: 0 }, hop = { f: 0, r: 0, vf: 0, vr: 0 }, ball = { y: 1.6, v: 0, n: 0, best: 0, rest: 0 }, ajar = { hood: 0, doors: 0, gate: 0 }; let hot = null, hotAt = 0, mx = -1, my = -1, userPaint = null;
const P = { e: 0, yaw: 0, az: 0, el: 0.05, dist: 9.5, at: [0, 0.6, 0], span: [6, 2.4], rect: [0, 1, 0, 1], lamp: 1, head: 0.1, tail: 0.15, glow: 0, wet: 0, mud: 0, cut: 0, spark: 0, day: 0, gate: 0, y: 0, jump: 0, roll: 0, pitch: 0, rpm: 0, smoke: 0, petals: 0, film: 0, door: 0, man: 0, manAt: [0, 1.4, -1.6], manW: 0.9, lift: [0, 0, 0, 0], steer: 0, spin: 0, x: 0, z: 0, ball: null, markYaw: null, camber: 0 };
const flow = { lamp: 1, glow: 0, wet: 0, mud: 0, cut: 0, spark: 0, petals: 0, film: 0, y: 0, day: 0, man: 0, ceil: 0 };

function put(s) { // a new stop has the word: other parts, other paint
  if (cur === s) return; const old = cur; cur = s; const same = old && old.look === s.look && !userPaint; root.dataset.at = s.id; $("#hop").hidden = s.id !== "pong"; if (s.id !== "pong") $("#score").hidden = true;
  if (old && (old.build !== s.build || s.id === "exit")) { ajar.hood = ajar.doors = ajar.gate = 0; } E.car.fit(s.build, !old); E.car.inside = s.build === "f1" || s.id === "about"; if (!same) { userPaint = null; const l = s.look; tint(l.ink, l.lamp && l.lamp < 0.5 ? "#3a3a39" : l.room); E.dress(s.id, lookOf(s), !old, [P.x, 0.5, P.z]); E.U.uGlowC.value.set(l.glowC || "#ffffff"); if (old) { snd.play("gaSpray"); } }
  if (old && old.build !== s.build) snd.play("gaWrench", 9); if (s.id === "pong") { ball.y = 2.6; ball.v = 0; ball.n = 0; ball.rest = 0; setTimeout(() => cur && cur.id === "pong" && doHop(0.8), 1500); } nav();
}
function tint(ink, room) { root.style.setProperty("--ink", ink); root.style.setProperty("--room", room); root.classList.toggle("on-dark", ink === "#ffffff"); const m = $('meta[name="theme-color"]'); if (m) m.content = room; }
function repaint(hex, from) { userPaint = hex; tint(inkFor(hex), hex); E.dress("free", { ...lookOf(cur), room: hex, ink: inkFor(hex), floor: A.floor(cur.look.floor) }, false, from); snd.play("gaSpray"); }
function nav() { const id = cur.el.dataset.repo ? "projects" : cur.id === "exit" ? "contact" : cur.el.id; $$("#nav a").forEach((a) => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }

/* ---------- engine, hydraulics, ball ---------- */
const startB = $("#start"); function startLabel() { $("#startT").textContent = t(eng.on ? "g.stop" : "g.start"); startB.setAttribute("aria-label", t(eng.on ? "g.stopA" : "g.startA")); startB.title = t(eng.on ? "g.stopA" : "g.startA"); startB.setAttribute("aria-pressed", String(eng.on)); }
function ignite(on, auto) { if (on === eng.on) return; eng.on = on; eng.auto = !!auto; if (on) { eng.crank = 0.8; snd.play("gaCrank"); } else { eng.gas = 0; snd.play("gaOff"); } root.classList.toggle("is-on", on); startLabel(); }
function motor(dt, time) {
  if (eng.crank > 0) { eng.crank -= dt; eng.rpm = mix(eng.rpm, 230 + Math.sin(time * 40) * 60, 0.3); if (eng.crank <= 0) { eng.rpm = 2300; eng.kick = 1; } } else { const want = eng.on ? (eng.gas ? 6900 : 860 + Math.sin(time * 5.1) * 18 + Math.sin(time * 13.7) * 14) : 0; eng.rpm += (want - eng.rpm) * (1 - Math.exp(-dt * (eng.gas ? 2.6 : eng.on ? 1.9 : 4))); if (eng.gas && eng.rpm > 6700) eng.rpm -= 420 * Math.random(); }
  eng.kick *= Math.exp(-dt * 5); if (eng.rpm < 5) eng.rpm = 0; P.rpm = eng.rpm; const r = eng.rpm / 7000, live = eng.on && eng.crank <= 0 ? 1 : 0; P.roll = Math.sin(time * 47) * 0.0011 * live * (1 - r * 0.5) - r * 0.012 * live - eng.kick * 0.020 * Math.sin(time * 30); P.smoke = live * (0.22 + r * 1.1); return r;
}
function doHop(k = 1) { if (hop.f > 0.03 || hop.vf > 0) { if (hop.f > 0.10) return; } hop.vf = 3.3 * k; hop.vr = 1.25 * k; snd.play("gaHop"); }
function hydraulics(dt, pong) {
  const land = (h, v) => (h < 0 ? [0, v < -0.9 ? -v * 0.24 : 0, v < -0.9] : [h, v, false]); let hit = false; hop.vf -= 9.8 * dt; hop.vr -= 9.8 * dt; hop.f += hop.vf * dt; hop.r += hop.vr * dt; let q = land(hop.f, hop.vf); hop.f = q[0]; hop.vf = q[1]; hit = q[2]; q = land(hop.r, hop.vr); hop.r = q[0]; hop.vr = q[1]; if (hit) snd.play("gaLand");
  P.jump = (hop.f + hop.r) / 2; P.pitch = Math.atan2(hop.f - hop.r, 2.95); const wf = Math.max(0, hop.f - 0.17), wr = Math.max(0, hop.r - 0.17); P.lift[0] = P.lift[1] = wf; P.lift[2] = P.lift[3] = wr;
  if (!pong) { P.ball = null; return; } const top = 0.815 + flow.y + hop.f * 1.01 + 0.075; ball.v -= 9.8 * dt; ball.y += ball.v * dt;
  if (ball.y < top) { ball.y = top; const up = hop.vf > 0.5 && hop.f > 0.004; if (up) { ball.v = Math.min(6.1, Math.max(4.3, Math.abs(ball.v) * 0.55 + hop.vf * 0.95)); ball.n++; ball.rest = 0; ball.best = Math.max(ball.best, ball.n); score(); snd.play("gaBall", 1); } else if (ball.v < -0.7) { snd.play("gaBall", clamp(-ball.v / 6)); ball.v = -ball.v * 0.70; } else { ball.v = Math.max(hop.vf, 0); ball.rest += dt; } if (!up && ball.v > 0 && ball.n && ball.v < 2.4) { ball.n = 0; score(); } }
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw), x = 1.52 * Math.cos(P.pitch) * 1; P.ball = P.e < 0.12 ? [x * c, ball.y, -x * s] : null;
}
function score() { const o = $("#score"); o.hidden = !(ball.best > 0 && cur && cur.id === "pong"); o.textContent = `${t("g.hits")}: ${ball.n}` + (ball.best > 1 ? ` · ${t("g.best")} ${ball.best}` : ""); }

/* ---------- one frame of the scene ---------- */
let lastE = 0, spinT = 0, sayE = -1, rz = 0, place = null;
function plan(dt, time) {
  const y = scrollY; sy += (y - sy) * (1 - Math.exp(-dt * 8)); if (Math.abs(y - sy) < 0.4) sy = y; const w = where(sy), { s, n } = w; if (!rz) place = w; const u = w.u, k = ease(u);
  // whose turn it is
  const turn = s.id === "skills" ? 0.42 : 0.5, next = n && u > turn ? n : s; if (!cur) put(next); else if (cur !== next && (cur.look === next.look || !E.wave.on || E.U.uWave.value.w > 5.5)) put(next);
  // how far apart: closed at the stops, open between them
  let e = s.e; if (n && u > 0) { const pk = 0.68, same = n.build === s.build && n.look === s.look; if (same) e = mix(s.e, n.e, ease(clamp(u * 1.12))); else if (s.id === "contact" || n.id === "contact" || n.id === "about") e = u < turn ? mix(s.e, 0.5, ss(0, turn, u)) : mix(0.5, n.e, ss(turn, 1, u)); else e = u < turn ? mix(s.e, Math.max(pk, s.e * 0.82), ss(0, turn, u)) : mix(Math.max(pk, s.e * 0.82), n.e, ss(turn, 0.98, u)); if (n.id === "exit") e = 0; }
  if (Math.abs(y - hand.ovAt) > H * 0.22 && hand.ovT) hand.ovT = 0; hand.ov += (hand.ovT - hand.ov) * (1 - Math.exp(-dt * 7)); if (hand.ov < 0.002) hand.ov = 0; P.e = mix(e, hand.e, hand.ov); if ((lastE < 0.06) !== (P.e < 0.06)) snd.play("gaClunk"); lastE = P.e;
  // the camera
  const a = s.shot, b = n && u > 0 ? n.shot : a, wide = Math.sin(PI * u) * (n && n.id !== "exit" ? 1 : 0), open = ss(0, 1, P.e), full = phone ? [0, W, 70, H * 0.62] : [W * 0.05, W * 0.97, H * 0.09, H * 0.93]; const L = (f, g) => mix(f, g, k);
  for (let i = 0; i < 4; i++) P.rect[i] = mix(L(a.rect[i], b.rect[i]), full[i], wide * 0.75); P.span[0] = mix(L(a.span[0], b.span[0]), L(a.open || (phone ? 7.6 : 9.2), b.open || (phone ? 7.6 : 9.2)), open); P.span[1] = mix(L(a.span[1], b.span[1]), L(a.openY || 4.45, b.openY || 4.45), open); for (let i = 0; i < 3; i++) P.at[i] = mix(L(a.at[i], b.at[i]), i === 1 ? (a.openY && b.openY ? 1.84 : 1.78) : 0, open); P.el = mix(L(a.el, b.el), 0.105, open) + hand.tilt; P.dist = mix(L(a.dist, b.dist), 11, open);
  // the turn of the car: the scroll, the hand and a slow sway
  if (!hand.down) { hand.spin += hand.v * dt; hand.v *= Math.exp(-dt * 2.2); if (Math.abs(hand.v) < 0.25 && (u > 0.02 || cur.id === "exit")) { const z = Math.round(hand.spin / (2 * PI)) * 2 * PI; hand.spin += (z - hand.spin) * (1 - Math.exp(-dt * 2.6)); } hand.tilt *= Math.exp(-dt * (u > 0.02 ? 3 : 0.35)); }
  const sway = s.id === "hero" || s.id === "skills" ? Math.sin(time * 0.33) * 0.055 : Math.sin(time * 0.41) * 0.022; P.yaw = L(a.yaw, b.yaw) + hand.spin + sway * (1 - ss(0, 0.4, s.id === "contact" ? u : 0)) * (s.id === "exit" ? 0 : 1); P.markYaw = P.yaw;
  // the way out
  const f2 = (key, want) => { flow[key] += (want - flow[key]) * (1 - Math.exp(-dt * 4)); };
  const go = s.id === "exit" ? 1 : n && n.id === "exit" ? u : 0, dr = s.id === "exit" ? w.h : 0; P.gate = ss(0.10, 0.62, go); const zz = -(ss(0.62, 1, go) * 0.9 + Math.pow(dr, 1.5) * 47); P.door = s.id === "contact" || go > 0 ? 1 : n && n.id === "contact" ? ss(0.45, 0.95, u) : 0; f2("ceil", cur.id === "cinema" ? 1 : 0); P.ceil = flow.ceil; if (go > 0) P.at[2] = Math.max(zz * 0.62, -dr * 28); spinT += (zz - P.z) / -E.car.r; P.spin = spinT; P.z = zz; flow.day += (ss(0.12, 0.8, go) - flow.day) * (1 - Math.exp(-dt * 6)); P.day = flow.day; if (go > 0.30 && !eng.on && !eng.no) { ignite(true, true); } if (go < 0.05) { eng.no = false; if (eng.on && eng.auto) ignite(false); } if (go > 0.08 && !gateSaid) { gateSaid = true; snd.play("gaGate"); } if (go < 0.02) gateSaid = false;
  // light and weather of the build
  const l = userPaint ? { ...cur.look, lamp: 1 } : cur.look, f = (key, want, sp = 3.2) => { flow[key] += (want - flow[key]) * (1 - Math.exp(-dt * sp)); if (Math.abs(want - flow[key]) < 0.002) flow[key] = want; return flow[key]; };
  P.lamp = f("lamp", l.lamp || 1); P.glow = f("glow", l.glow || 0); P.wet = f("wet", l.wet || 0, 1.6); P.mud = f("mud", l.mud || 0, 2.2); P.cut = f("cut", l.cut || 0, 5); P.spark = f("spark", l.spark || 0); P.petals = f("petals", l.petals || 0, 1.4); P.film = f("film", l.film && P.e < 0.35 && filmOk && aimed ? 1 : 0, 4.5); P.y = f("y", E.BUILDS[cur.build].y, 4); P.man = f("man", cur.id === "about" && P.e < 0.4 ? 1 : 0, 5);
  const r = motor(dt, time); const lit = eng.on && eng.crank <= 0 ? 1 : 0; P.head += ((cur.id === "cinema" ? 1 : cur.id === "night" ? 0.9 : lit) + 0.06 - P.head) * (1 - Math.exp(-dt * 8)); P.tail += ((cur.id === "cinema" || cur.id === "night" ? 0.7 : 0.16) + lit * 0.6 - P.tail) * (1 - Math.exp(-dt * 8)); hydraulics(dt, cur.id === "pong");
  const O = E.car.open, ab = cur.id === "about" ? 1 : 0, oo = (key, want) => { O[key] += (want - O[key]) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(want - O[key]) < 0.003) O[key] = want; }; oo("hood", Math.max(ab, ajar.hood) * (cur.build === "f1" ? 0 : 1)); oo("doors", ajar.doors); oo("gate", Math.max(ajar.gate, 0)); E.car.moving = E.wave.on || P.film > 0;
  if (P.film > 0 || cur.id === "cinema") { const b = cur.shot.film; if (b) { let a = Math.atan2(Math.cos(P.yaw), Math.sin(P.yaw)) - Math.atan2(Math.cos(cur.shot.yaw), Math.sin(cur.shot.yaw)); a -= Math.round(a / (2 * PI)) * 2 * PI; aimed = Math.abs(a) < 0.62; E.R.uFilmBox.value.set(b[0] + a * 12.4, b[1], b[2], b[3]); } }
  if (ab || P.man > 0.01) { const m = AB.shot.man, c = Math.cos(P.yaw), q = Math.sin(P.yaw); P.manAt[0] = m[0] * c + m[2] * q; P.manAt[1] = m[1]; P.manAt[2] = m[2] * c - m[0] * q; P.manW = AB.shot.manW; }
  units(dt); panels(w); film(); sign(s.id === "exit" ? 1 - ss(0.30, 0.46, w.h) : 1); snd.set({ rpm: eng.rpm, on: eng.on, gas: eng.gas, rain: P.wet, film: P.film, day: P.day }); void r; const v = Math.round(P.e * 100); if (v !== sayE && !apartDown) { sayE = v; apart.value = v; apart.style.setProperty("--v", v / 100); } return P;
}
let aimed = true, gateSaid = false, filmOk = false, apartDown = false; const apart = $("#apart");

/* ---------- panels follow the scroll, they only fade when their stop is far ---------- */
let signO = 1; function sign(o) { o = Math.round(o * 30) / 30; if (o !== signO) { signO = o; $(".exit__say").style.opacity = o; } }
function panels(w) { for (const s of STOPS) { if (!s.panel) continue; const d = sy < s.a ? (s.a - sy) / H : sy > s.b ? (sy - s.b) / H : 0, o = Math.round((1 - ss(s.id === "hero" ? 0.05 : 0.10, s.id === "hero" ? 0.34 : 0.62, d)) * 40) / 40; if (o === s.vis) continue; s.vis = o; s.panel.style.opacity = o; const off = o < 0.35; if (off !== s.off) { s.off = off; s.panel.classList.toggle("is-off", off); } if (s.id === "hero") hintO = o; } const ho = Math.round(hintO * (1 - ss(0.1, 0.35, P.e)) * 40) / 40; if (ho !== hintS) { hintS = ho; $("#hint").style.opacity = ho; } void w; } let hintO = 1, hintS = 1;

/* ---------- the four units: names stand still, the wires run to the parts ---------- */
const UNIT = { body: { part: "doorR", side: 1, push: { doorF: 0.10, doorR: 0.08, hood: 0.10, fender: 0.12, frame: 0.05, roof: 0.06 } }, engine: { part: "engine", push: { engine: 0.20, gearbox: 0.06 } }, fuel: { part: "fuel", at: [-0.95, 0.30, 0.30], push: { fuel: 0.14 } }, ecu: { part: "ecu", push: { ecu: 0.06, loom: 0.05 } } }, FAM = { engine: "engine", gearbox: "engine", propshaft: "engine", diff: "engine", exhaust: "engine", radiator: "engine", intercooler: "engine", fuel: "fuel", ecu: "ecu", loom: "ecu", battery: "ecu" };
const tags = $$(".unit").map((li) => ({ li, id: li.dataset.unit, b: $("button", li), on: 0, x: 0, y: 0 })), wiresEl = $("#wires"); wiresEl.innerHTML = tags.map(() => "<path/><circle r='4'/>").join(""); const wireP = $$("path", wiresEl), wireC = $$("circle", wiresEl); let want = null, tagsOn = -1;
function wires() { if (!SK) return; tags.forEach((g) => { const r = g.b.getBoundingClientRect(); g.r = { x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; }); }
function units(dt) {
  const near = cur === SK || (where(sy).s === SK), sh = near ? ss(0.80, 0.97, P.e) * (1 - ss(0.02, 0.3, sy > SK.b ? (sy - SK.b) / H : 0)) : 0, o = Math.round(sh * 30) / 30; if (o !== tagsOn) { tagsOn = o; $("#units").style.opacity = o; wiresEl.style.opacity = phone ? 0 : o; $("#units").classList.toggle("is-off", o < 0.4); }
  const id = want || (near && hot && (FAM[hot] || (E.car.nodes[hot] || /^(seat|dash|steering)/.test(hot) ? "body" : /^(susp|brake|sub|wheel)/.test(hot) ? "engine" : null))); const push = E.car.push; tags.forEach((g) => { const on = near && P.e > 0.5 && g.id === id ? 1 : 0; g.on += (on - g.on) * (1 - Math.exp(-dt * 7)); if (g.on < 0.002 && !on) g.on = 0; const set = UNIT[g.id].push; for (const k in set) push[k] = set[k] * g.on; const c = !!on; if (c !== g.c) { g.c = c; g.li.classList.toggle("is-hot", c); if (c) snd.play("gaUnit", tags.indexOf(g)); } for (const k in FAM) if (FAM[k] === g.id && E.car.gut[k]) E.car.gut[k].g.userData.mat.uniforms.uHot.value = g.on; if (g.id === "body") E.U.uBody.value = g.on; }); E.U.uDim.value = Math.min(1, tags.reduce((a, g) => a + g.on, 0));
  if (o <= 0 || phone) return; if (!tags[0].r || time3++ % 12 === 0) wires(); tags.forEach((g, i) => { const p = E.where(UNIT[g.id].part, UNIT[g.id].side || 1, UNIT[g.id].at); if (!p) return; const [x, y] = E.screen(p), r = g.r, fromR = x > (r.x0 + r.x1) / 2, x0 = fromR ? r.x1 : r.x0, y0 = r.y0 + 17, bx = x0 + (fromR ? 1 : -1) * Math.min(46, Math.abs(x - x0) * 0.4); wireP[i].setAttribute("d", `M${x0.toFixed(1)} ${y0.toFixed(1)}H${bx.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); wireC[i].setAttribute("cx", x.toFixed(1)); wireC[i].setAttribute("cy", y.toFixed(1)); });
} let time3 = 0;
tags.forEach((g) => { g.b.addEventListener("pointerenter", () => (want = g.id)); g.b.addEventListener("pointerleave", () => (want = null)); g.b.addEventListener("focus", () => (want = g.id)); g.b.addEventListener("blur", () => (want = null)); g.b.addEventListener("click", () => { want = want === g.id && phone && g.c ? null : g.id; }); });

/* ---------- recordings: a picture first, then the film near its stop ---------- */
let filmV = null, filmT = null, filmC = null;
function video(clip) { const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.src = `../studio/shots/${clip}.mp4`; return v; }
function clips() { if (env.saveData) return; STOPS.forEach((s) => { if (!s.clip) return; const d = Math.abs(cur.i - s.i), on = d === 0 && P.e < 0.9; if (d <= 1 && !s.v) { s.v = video(s.clip); if (s.id !== "cinema" || phone) { const f = $(".rec", s.el); s.v.setAttribute("aria-hidden", "true"); s.v.addEventListener("playing", () => f.classList.add("is-live"), { once: true }); f.append(s.v); } if (s.id === "cinema") filmV = s.v; } if (s.v) { if (on && s.v.paused && !document.hidden) s.v.play().catch(() => {}); else if (!on && !s.v.paused) s.v.pause(); } }); }
function film() { if (!filmT) { const c = STOPS.find((s) => s.id === "cinema"); if (!c || Math.abs(cur.i - c.i) > 1) return; filmC = new Image(); filmC.src = "../studio/shots/cinema.webp"; filmT = new E.T.Texture(filmC); filmT.generateMipmaps = false; filmT.minFilter = E.T.LinearFilter; filmC.onload = () => { filmT.needsUpdate = true; filmOk = true; }; E.R.uFilm.value = filmT; } if (filmV && P.film > 0.02 && filmV.readyState >= 2 && !filmV.paused) { if (!filmT.isVid) { filmT.dispose(); filmT = new E.T.VideoTexture(filmV); filmT.colorSpace = ""; filmT.generateMipmaps = false; filmT.isVid = true; E.R.uFilm.value = filmT; } } }

/* ---------- mouse, finger, keys ---------- */
const solid = (el) => el && el.closest && el.closest("a,button,input,textarea,select,label,.sheet,.rec,.sw,dialog,video"), textual = (el) => el && el.closest && el.closest(".say,.title,.facts,.meta,.job__what,.hero__name,.hero__kick,.hero__line");
function hands() {
  const wide = () => Math.max(420, Math.min(W, 1500)); addEventListener("pointerdown", (e) => { if (e.button || solid(e.target) || (e.pointerType === "mouse" && textual(e.target)) || !(e.target === document.body || e.target === root || e.target.closest("#road,.view"))) return; hand.down = true; hand.id = e.pointerId; hand.x = e.clientX; hand.y = e.clientY; hand.moved = 0; hand.v = 0; hand.at = performance.now(); root.classList.add("is-grab"); });
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (!hand.down || e.pointerId !== hand.id) { if (e.pointerType === "mouse" && !solid(e.target)) hotAt = hotAt || performance.now() + 60; else if (e.pointerType === "mouse") { hot = null; over(null); } return; } const dx = e.clientX - hand.x, dy = e.clientY - hand.y, now = performance.now(), dt = Math.max(0.008, (now - hand.at) / 1000); hand.at = now; hand.x = e.clientX; hand.y = e.clientY; hand.moved += Math.abs(dx) + Math.abs(dy); const d = dx / wide() * 5.2; hand.spin += d; hand.v = mix(hand.v, d / dt, 0.35); if (e.pointerType === "mouse") hand.tilt = clamp(hand.tilt + dy / H * 0.9, -0.10, 0.62); }, { passive: true });
  const up = (e) => { if (!hand.down || (e.pointerId !== undefined && e.pointerId !== hand.id)) return; hand.down = false; root.classList.remove("is-grab"); if (performance.now() - hand.at > 90) hand.v = 0; hand.v = clamp(hand.v, -4.6, 4.6); if (e.type === "pointerup" && hand.moved < 6) tap(e.clientX, e.clientY); }; addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { hand.down = false; root.classList.remove("is-grab"); eng.gas = 0; });
  addEventListener("keydown", (e) => { if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.target.closest && e.target.closest("input,textarea,select,.sw,[role=group]")) && !e.altKey && !e.ctrlKey && !e.metaKey) { hand.v += e.key === "ArrowLeft" ? -1.5 : 1.5; hand.v = clamp(hand.v, -5, 5); } });
  apart.addEventListener("input", () => { hand.e = apart.value / 100; hand.ovT = 1; if (hand.ov < 0.01) hand.ov = 0.4; hand.ovAt = scrollY; apart.style.setProperty("--v", hand.e); }); apart.addEventListener("pointerdown", () => { apartDown = true; }); addEventListener("pointerup", () => { apartDown = false; });
  let press = 0, held = false; const down = () => { held = false; press = setTimeout(() => { held = true; if (!eng.on) ignite(true); eng.gas = 1; root.classList.add("is-gas"); }, 240); }, rel = (click) => { clearTimeout(press); press = 0; eng.gas = 0; root.classList.remove("is-gas"); if (click && !held) { if (eng.on) eng.no = true; ignite(!eng.on); } held = false; };
  startB.addEventListener("pointerdown", (e) => { if (e.button) return; try { startB.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } down(); }); startB.addEventListener("pointerup", () => press !== 0 && rel(true)); startB.addEventListener("pointercancel", () => rel(false)); startB.addEventListener("contextmenu", (e) => e.preventDefault());
  startB.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } else if (e.key === " " || e.key === "Enter") e.preventDefault(); }); startB.addEventListener("keyup", (e) => { if ((e.key === " " || e.key === "Enter") && press) { e.preventDefault(); rel(true); } }); startB.addEventListener("click", (e) => { if (e.detail === 0 && !press && !held) { if (eng.on) eng.no = true; ignite(!eng.on); } });
  $("#hop").addEventListener("pointerdown", (e) => { if (!e.button) { doHop(); hopP = performance.now(); } }); $("#hop").addEventListener("click", (e) => { if (e.detail === 0 || performance.now() - hopP > 900) doHop(); }); let hopP = 0;
}
const DOOR = { hood: "hood", doorF: "doors", mirror: "doors", gate: "gate", lampR: "gate" };
function tap(x, y) { // a click on a door opens it, a click on the wall repaints the room
  const k = E.pick(x, y); if (P.e < 0.05 && k && DOOR[k] && (cur.build !== "f1")) { const d = DOOR[k]; if (cur.id === "about" && d === "hood") return; ajar[d] = ajar[d] ? 0 : 1; E.car.inside = E.car.inside || !!ajar[d]; snd.play(ajar[d] ? "gaOpen" : "gaClunk"); return; }
  if (!k && (cur.id === "hero" || cur.id === "contact" || cur.id === "about") && P.gate < 0.02) { const now = userPaint || cur.look.room, i = SWATCH.indexOf(now), c = SWATCH[(i + 1) % SWATCH.length]; repaint(c, E.floorAt(x, y)); }
}
let overK = ""; function over(k) { const c = k && P.e < 0.05 && DOOR[k] && cur && cur.build !== "f1" ? "open" : k ? "part" : ""; if (c !== overK) { overK = c; root.dataset.over = c; } }
function hover() { if (!hotAt || performance.now() < hotAt || hand.down || !env.finePointer) return; hotAt = 0; hot = E.pick(mx, my); over(hot); }

/* ---------- links ---------- */
function go(s, focus) { scrollTo({ top: home(s), behavior: "auto" }); if (Math.abs(home(s) - sy) > H * 2.2) sy = home(s) + Math.sign(sy - home(s)) * H * 0.9; if (focus) { const h = $("h1,h2", s.el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } try { history.replaceState(null, "", "#" + s.el.id); } catch (x) { /* file:// */ } }

/* ---------- start ---------- */
K.onLang(texts); K.start(); document.addEventListener("click", (ev) => { const a = ev.target.closest && ev.target.closest("a[href^='#']"); if (!a || !root.classList.contains("live")) return; const s = STOPS.find((x) => "#" + x.el.id === a.getAttribute("href")); if (!s) return; ev.preventDefault(); go(s, ev.detail === 0); });
document.addEventListener("focusin", (ev) => { if (!root.classList.contains("live") || !root.dataset.ready) return; const el = ev.target.closest && ev.target.closest(".stop"), s = el && STOPS[EL.indexOf(el)]; if (s && s !== cur && ev.target.matches(":focus-visible") && ev.target !== $("h1,h2", el)) go(s); });
if (!root.classList.contains("live")) flat(); else boot().catch((e) => { console.warn("garage: calm version", e); flat(); });
async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all(['900 40px "Advent Pro"', '500 16px Onest'].map((f) => document.fonts.load(f, "ЖGʻ")).concat(document.fonts.load('40px "Mochiy Pop One"', "かなたび"))), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}) : Promise.resolve();
  const [{ createEngine }, { buildGuts }, { makeArt }, T] = await Promise.all([import("./engine.js?v=bb53809f"), import("./guts.js?v=e3e044ca"), import("./art.js?v=34903c0f"), import("../../assets/vendor/three.min.js")]); await fonts; phone = tallScreen(); const low = Math.min(innerWidth, innerHeight) <= 500 || (navigator.deviceMemory || 8) <= 3;
  const Q = qs.has("q") ? +qs.get("q") : null; E = await createEngine({ canvas: $("#view"), carUrl: new URL("car.bin?v=70bee4e9", import.meta.url).href + ($("#view").dataset.car || ""), buildGuts, low, q: Q, plan }); E.T = T; A = makeArt({ low, renderer: E.r, tracks: window.TRACKS }); E.onLost = () => { E.stop(); flat(); };
  measure(); { const im = new Image(); im.src = "../studio/calm.webp"; im.decode().then(() => { const x = new T.Texture(im); x.generateMipmaps = true; x.minFilter = T.LinearMipmapLinearFilter; x.needsUpdate = true; E.man.material.uniforms.m.value = x; E.manRatio = im.naturalHeight / im.naturalWidth; }).catch(() => {}); }
  const h = STOPS.find((s) => "#" + s.el.id === location.hash); try { history.scrollRestoration = "manual"; } catch (e) { /* old browser */ } if (h && h.i) scrollTo(0, home(h)); sy = scrollY; hands(); await E.ready(); root.classList.remove("loading"); root.dataset.ready = "1"; setTimeout(() => { const b = $("#boot"); if (b) b.remove(); }, 900);
  E.start(); addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { rz = 0; if (innerWidth === W && Math.abs(innerHeight - H) < 120 && phone) return; const w = place; measure(); texts(); E.resize(); if (asleep) E.tick(0.001); scrollTo(0, w.u ? mix(w.s.b, w.n.a, w.u) : mix(w.s.a, w.s.b, w.h)); sy = scrollY; }, 140); });
  setInterval(() => { if (!asleep) { clips(); hover(); } }, 90); document.addEventListener("sha:modal", (e) => sleep(e.detail)); if (root.classList.contains("sw-lock")) sleep(true); setInterval(warm, 260); document.addEventListener("visibilitychange", () => { if (document.hidden) { STOPS.forEach((s) => s.v && s.v.pause()); } });
}
/* the menu of styles is open: the garage waits */
let asleep = false; function sleep(on) { if (!E || asleep === !!on) return; asleep = !!on; if (on) { E.stop(); eng.gas = 0; if (eng.on) ignite(false); snd.set({ rpm: 0, on: false, gas: 0, rain: 0, film: 0, day: 0 }); STOPS.forEach((s) => s.v && s.v.pause()); } else E.start(); }
/* the pictures of the next stop are painted ahead, one at a time, while nothing moves */
const warmed = new Set(); function warm() { // every garage of the road is painted ahead: the nearest first, one picture at a time
  if (!cur || asleep || E.wave.on || document.hidden) return; const near = STOPS.slice().sort((a, b) => Math.abs(a.i - cur.i - 0.3) - Math.abs(b.i - cur.i - 0.3));
  for (const s of near) for (const kind of ["word", "deco", "floor"]) { const key = s.id + kind + s.i; if (warmed.has(key)) continue; warmed.add(key); A.warm(kind === "word" ? wordOf(s) : kind === "deco" ? A.deco(s.id, s.look.room) : A.floor(s.look.floor)); return; }
}

window.GR = { get E() { return E; }, get A() { return A; }, P, STOPS, hand, eng, ball, ajar, flow, tags, ignite, doHop, repaint, home, measure, get cur() { return cur; }, jump(id, h) { const s = typeof id === "number" ? STOPS[id] : stopOf(id) || STOPS.find((x) => x.el.id === id), y = h == null ? home(s) : h <= 1 ? mix(s.a, s.b, h) : mix(s.b, STOPS[s.i + 1].a, h - 1); scrollTo(0, y); sy = scrollY; hand.spin = hand.v = hand.tilt = 0; put(s); E.wave.on = false; E.U.uWave.value.w = 99; E.car.fit(s.build, true); for (const k of ["lamp", "glow", "wet", "mud", "cut", "spark", "petals", "film"]) flow[k] = s.look[k] == null ? (k === "lamp" ? 1 : 0) : s.look[k]; flow.y = E.BUILDS[s.build].y; return s.id; } };
