/* ==========================================================
   CORE · main
   Scroll assembles the robot SHA-19: every project brings one part, the light grows with him, the air flows round what is already there.
   ========================================================== */
import { WORDS } from "./words.js?v=4aad36e3";
import { makeSound } from "./sound.js?v=f4dbaa61";
const K = window.KIT, SFX = K.sfx, t = K.t, env = K.env, root = document.documentElement, qs = new URLSearchParams(location.search), PI = Math.PI;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
K.addStrings(WORDS);

/* ---------- the light of every stop: ground (at the robot, at the edges), threads of air, lamps ---------- */
const LOOK = {
  hero: { A: "#2a1a13", B: "#050608", line: "#9fc0e0", lk: 0.15, env: 0.10, key: 0.10, rim: 1.0, rimC: "#5f9dff", hemi: 0.05, core: 1.0, haze: 1 },
  full: { A: "#5c4438", B: "#0d0f15", line: "#ffd9b8", lk: 0.26, env: 0.85, key: 1.5, rim: 2.2, rimC: "#8fb8ff", hemi: 0.3, core: 0.9, haze: 0.9 },
  night: { A: "#34330e", B: "#08090c", line: "#efe77a", lk: 0.20, env: 0.30, key: 0.45, rim: 2.2, rimC: "#18e0ff", hemi: 0.12, core: 0.9, haze: 1 },
  f1: { A: "#7d1a14", B: "#1d0707", line: "#ffb8a6", lk: 0.24, env: 0.50, key: 1.0, rim: 2.4, rimC: "#ff7a5a", hemi: 0.2, core: 0.8, haze: 0.9 },
  weather: { A: "#3c7196", B: "#0d2435", line: "#d3e9ff", lk: 0.26, env: 0.62, key: 1.0, rim: 1.8, rimC: "#bfe0ff", hemi: 0.35, core: 0.7, haze: 0.8 },
  cinema: { A: "#4b3a30", B: "#110d0c", line: "#ffdcab", lk: 0.16, env: 0.36, key: 0.45, rim: 1.8, rimC: "#ffc890", hemi: 0.14, core: 0.8, haze: 0.9 },
  pong: { A: "#7c5aea", B: "#281869", line: "#dcd2ff", lk: 0.34, env: 0.85, key: 1.6, rim: 2.0, rimC: "#b8a4ff", hemi: 0.4, core: 0.6, haze: 0.7 },
  other: { A: "#2f766c", B: "#0c2926", line: "#c8f2ea", lk: 0.28, env: 0.75, key: 1.4, rim: 1.8, rimC: "#9ff0e0", hemi: 0.35, core: 0.7, haze: 0.8 },
  kana: { A: "#f8bfce", B: "#e08aa3", line: "#ffffff", lk: 0.55, env: 1.05, key: 2.0, rim: 1.6, rimC: "#ffe2ea", hemi: 0.8, core: 0.35, haze: 0.4, ink: 1 },
  about: { A: "#ffcb84", B: "#ee9a3f", line: "#fff4de", lk: 0.50, env: 1.05, key: 2.0, rim: 1.6, rimC: "#fff0cf", hemi: 0.8, core: 0.5, haze: 0.6, ink: 1 },
  contact: { A: "#f3f6f8", B: "#bccdd9", line: "#8eabc0", lk: 0.42, env: 1.2, key: 2.3, rim: 1.4, rimC: "#ffffff", hemi: 0.9, core: 0.2, haze: 0.3, ink: 1 },
  exit: { A: "#ffffff", B: "#9fc6e4", line: "#ffffff", lk: 0.75, env: 1.3, key: 2.6, rim: 1.6, rimC: "#ffffff", hemi: 1.0, core: 0.2, haze: 0.35, ink: 1 },
};
const NEON = ["#18e0ff", "#ff2f92", "#ffd400", "#6dff5a"], SKILLS = ["JavaScript", "Vue", "Pinia", "Three.js", "SCSS", "Canvas", "Python", "AI / ML", "PeerJS"], SIGNS = [["か", "ka"], ["な", "na"], ["た", "ta"], ["び", "bi"]];

/* ---------- the projects: a stop for every one of config.js, in the order in which the robot grows ---------- */
const KNOWN = { "Shaha01/Cyberpunk2077-VUE": "night", "Shaha01/F1-Maps": "f1", "Shaha01/Weather-VUE": "weather", "Shaha01/CiniPhille": "cinema", "Shaha01/PingPong": "pong" }, ORDER = ["night", "f1", "weather", "cinema", "pong", "other"], PART = { night: "body", f1: "armL", weather: "head", cinema: "eyes", pong: "armR", kana: "voice" }, GROUPS = Object.values(PART);
const raw = new Map((K.site.projects || []).map((p) => [p.repo, p])), kindOf = (p) => KNOWN[p.repo] || "other", works = K.projects().sort((a, b) => ORDER.indexOf(kindOf(a)) - ORDER.indexOf(kindOf(b)));
const CTL = {
  night: `<div class="ctl live-only"><button type="button" data-act="neon"><i class="dot"></i><span data-i18n="co.neon"></span></button></div>`,
  f1: `<div class="ctl live-only"><button type="button" data-act="track"><span data-i18n="co.track"></span></button><output class="ctl__say" id="trackName"></output></div>`,
  weather: `<div class="ctl live-only" role="group" data-i18n-attr="aria-label:co.w">${["storm", "rain", "snow", "clear"].map((w) => `<button type="button" data-wx="${w}" data-i18n="co.w.${w}"></button>`).join("")}</div>`,
  pong: `<div class="ctl live-only"><button type="button" class="ctl__go" data-act="serve"><span data-i18n="co.serve"></span></button><output class="ctl__say" id="score" aria-live="polite"></output></div>`,
};
works.forEach((p, i) => {
  const kind = kindOf(p), clip = kind === "other" ? "" : kind, el = document.createElement("section"); el.className = "stop"; el.id = i ? "p-" + (clip || i) : "projects"; el.dataset.stop = kind; el.dataset.repo = p.repo; el.setAttribute("aria-label", p.title);
  const pic = clip ? `../studio/shots/${clip}.webp` : K.esc(p.preview);
  el.innerHTML = `<div class="panel job">${pic ? `<figure class="rec"><img src="${pic}" width="1280" height="800" alt="${K.esc(p.title)}" loading="lazy" decoding="async"></figure>` : ""}<p class="tag" data-i18n="co.p.${PART[kind] || "other"}"></p><h2 class="title title--job">${K.esc(p.title)}</h2><p class="say" data-desc></p><p class="part" data-i18n="co.d.${kind}"></p>${CTL[kind] || ""}<p class="meta"><span>${K.esc(p.lang || "")}</span><span data-upd></span></p><p class="acts">${p.demo ? `<a class="btn" href="${K.esc(p.demo)}" target="_blank" rel="noopener"><span data-i18n="projects.demo"></span></a>` : ""}<a class="${p.demo ? "lnk" : "btn"}" href="${K.esc(p.code)}" target="_blank" rel="noopener"><span data-i18n="projects.code"></span></a></p></div>`;
  $("#app").before(el);
});
$("#stack").innerHTML = SKILLS.map((s) => `<span>${s}</span>`).join("");

const EL = $$(".stop"), STOPS = EL.map((el, i) => { const id = el.dataset.stop; return { i, id, el, look: LOOK[id], panel: $(".panel", el), clip: el.dataset.repo ? (KNOWN[el.dataset.repo] || "") : id === "kana" ? "kana" : "", a: 0, b: 0, shot: null, vis: -1 }; }), stopOf = (id) => STOPS.find((s) => s.id === id);
{ let side = 0; STOPS.forEach((s) => { if (s.el.dataset.repo) { s.el.classList.toggle("is-right", !!(side++ % 2)); } s.right = s.el.classList.contains("is-right"); }); } // the panels change sides, the robot always has the other half
const CI = stopOf("cinema");
/* a part docks at the stop of its project; when a project is gone from config.js, at the next stop that exists */
const STORY = ["night", "f1", "weather", "cinema", "pong", "kana", "about"], DOCK = {}; for (const id in PART) { const s = STORY.slice(STORY.indexOf(id)).map(stopOf).find(Boolean); DOCK[PART[id]] = s ? s.i : 1; }

/* ---------- the lights: one for every part ---------- */
const LAMPS = [["core", STOPS[0]], ...GROUPS.map((g) => [g, STOPS[DOCK[g]]])]; $("#lamps").innerHTML = LAMPS.map(([g], i) => `<li><button type="button" data-lamp="${i}"><i></i><span data-i18n="co.p.${g}"></span></button></li>`).join(""); const lampB = $$("#lamps button");

/* ---------- texts ---------- */
const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } } };
function texts() {
  const list = K.projects(), short = innerWidth < 760 || innerHeight < 860;
  STOPS.forEach((s) => { const p = list.find((q) => q.repo === s.el.dataset.repo); if (!p) return; const st = raw.get(p.repo).studio; $("[data-desc]", s.el).textContent = short && st ? st[K.lang()] || st.ru : p.desc; $("[data-upd]", s.el).textContent = p.updated ? t("projects.updated") + " " + p.updated : ""; });
  allText(); score(); if (E) { measure(); sheet(); }
}
let sending = false; K.bindForm($("#msgForm"), (key, kind, mail) => { const o = $("#msgStatus"); o.className = "msg__status" + (kind ? " is-" + kind : ""); o.innerHTML = key ? K.esc(t(key)) + (mail ? ` <a href="mailto:${K.links.email}">${K.links.email}</a>` : "") : ""; if (key === "msg.sent" && sending) post.start(); sending = key === "msg.sending"; });
const burger = $("#burger"), menu = (on) => { root.classList.toggle("menu-open", on); burger.setAttribute("aria-expanded", String(on)); }; burger.addEventListener("click", () => menu(!root.classList.contains("menu-open"))); $("#nav").addEventListener("click", () => menu(false)); addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); });

let E = null, T = null, POSE = null, W = innerWidth, H = innerHeight, phone = false, sy = scrollY, cur = null, place = null, rz = 0, asleep = false; const snd = makeSound(SFX);

/* ---------- the calm version: pictures, no movement ---------- */
function flat() {
  root.classList.remove("live", "loading"); root.classList.add("flat"); for (const k of ["weather", "pong", "kana"]) $$(`[data-i18n="co.d.${k}"]`).forEach((p) => { p.dataset.i18n = "co.f." + k; p.textContent = t("co.f." + k); });
  STOPS.forEach((s) => { const l = s.look, pic = s.id === "other" ? "hero" : s.id; s.el.style.setProperty("--ground", l.B); s.el.classList.toggle("on-light", !!l.ink); s.el.style.setProperty("--pic", `url(still/${pic}.webp)`); s.el.style.setProperty("--picm", `url(still/${pic}-m.webp)`); if (s.panel) { s.panel.style.cssText = ""; s.panel.classList.remove("is-off"); } }); root.classList.remove("ink");
  root.dataset.ready = "1"; const b = $("#boot"); if (b) b.remove();
}

/* ---------- where the guest is ---------- */
const tallScreen = () => innerWidth / innerHeight < 0.8 || (innerWidth < 760 && innerWidth / innerHeight < 1.3);
function measure() {
  W = innerWidth; H = innerHeight; phone = tallScreen(); const side = !phone && H <= 500, mid = !phone && W / H < 1.35;
  STOPS.forEach((s) => { const r = s.el.getBoundingClientRect(), top = r.top + scrollY; s.a = s.i ? top : 0; s.b = Math.max(s.a + 2, top + r.height - H); if (s.id === "hero") s.b = H * 0.10; });
  const words = new Map(); if (phone) STOPS.forEach((s) => { if (!s.panel) return; const y = $(".tag,h1,h2", s.panel).getBoundingClientRect().top - s.panel.getBoundingClientRect().top; words.set(s, y); s.panel.style.setProperty("--from", Math.round(y) + "px"); }); // where the words of a stop begin: the robot stands above them
  const top = side ? 44 : phone ? 58 : 66, low = phone ? H * 0.49 : H - (side ? 46 : 74), split = side ? 0.42 : mid ? 0.40 : 0.36, R = phone ? [0, W, top, low] : [W * split, W * 0.995, top, low], L = phone ? R : [W * 0.005, W * (1 - split), top, low];
  const S = (right, yaw, span, at, el = 0.03, dist = 13, o = {}) => ({ rect: right ? L : R, yaw: right ? -yaw : yaw, span, at, el, dist, ...o });
  const SH = {
    hero: S(0, -0.26, phone ? [5.6, 5.8] : [8.2, 6.2], [0, 1.02, 0]), night: S(0, -0.44, phone ? [4.6, 4.2] : [6.0, 5.0], [0, 0.72, 0]), f1: S(0, -0.20, phone ? [5.2, 4.2] : [5.6, 4.7], [mid ? 0.6 : 0.35, 0.72, 0.3], 0.16),
    weather: S(0, -0.34, [5.0, 4.0], [0, 2.12, 0], -0.04), cinema: S(0, -0.62, [4.9, 4.2], [-0.10, 1.72, 0], 0.02), pong: S(0, -0.16, phone ? [5.6, 5.0] : [6.4, 5.6], [-0.35, 1.05, 0], 0.03),
    other: S(0, -0.35, [6.4, 5.7], [0, 1.02, 0]), kana: S(0, -0.30, phone ? [3.5, 3.0] : [4.2, 3.6], [0, 2.12, 0.2], -0.02), about: S(0, -0.16, phone ? [4.8, 4.0] : [5.6, 5.3], [0, 0.98, 0.2], 0.02), contact: S(0, -0.26, phone ? [4.8, 4.8] : [5.8, 5.3], [0, 1.0, 0.4], 0.03),
    exit: { rect: phone ? [0, W, H * 0.12, H * 0.70] : [W * 0.36, W * 0.98, H * 0.10, H * 0.88], yaw: 0, span: [6.0, 6.0], at: [0, 0.95, 0], el: -0.05, dist: 13 },
  };
  STOPS.forEach((s) => { let o = SH[s.id]; if (s.right && !phone) { o = { ...o, rect: L, yaw: -o.yaw, at: [s.id === "f1" ? o.at[0] : -o.at[0], o.at[1], o.at[2]] }; } if (phone && words.has(s)) o = { ...o, rect: [o.rect[0], o.rect[1], top, clamp(words.get(s) + 8, H * 0.34, H * 0.58)] }; s.shot = o; });
  STOPS.forEach((s) => { if (!s.panel || s.id === "hero") return; const h = s.panel.offsetHeight; s.tall = h > H + 2; s.panel.style.top = Math.min(0, H - h) + "px"; });
  if (CI) { const f = $(".rec", CI.el).getBoundingClientRect(), p = CI.panel.getBoundingClientRect(), top0 = parseFloat(CI.panel.style.top) || 0; CI.film = f.width ? [f.left, f.top - p.top + top0, f.right, f.bottom - p.top + top0] : null; }
  const P0 = stopOf("pong"); if (E) { E.phone = phone; if (P0) { const [x0, x1, y0, y1] = P0.shot.rect; E.court = [x0 + (x1 - x0) * 0.03, x1 - (x1 - x0) * 0.03, y0 + 6, y1 - 6]; const c = $("#court").style; c.left = x0 + "px"; c.width = x1 - x0 + "px"; c.top = y0 + "px"; c.height = y1 - y0 + "px"; } }
}
function where(y) { for (let i = 0; i < STOPS.length; i++) { const s = STOPS[i], n = STOPS[i + 1]; if (y <= s.b || !n) return { s, n, u: 0, h: clamp((y - s.a) / (s.b - s.a)) }; if (y < n.a) return { s, n, u: (y - s.b) / (n.a - s.b), h: 1 }; } }
const home = (s) => (s.i === 0 ? 0 : s.id === "exit" ? s.b : Math.round(Math.min(s.a + (s.b - s.a) * (s.tall ? 0 : 0.30), s.b)));

/* ---------- state ---------- */
const hand = { spin: 0, v: 0, tilt: 0, down: false, x: 0, y: 0, moved: 0, id: -1, at: 0 }, look = { x: 0, y: 0, mx: -1, my: -1, at: -9 }, all = { on: 0, k: 0 }, wx = { now: "storm" }, neon = { i: 0 }, voice = { q: [], t: 0, idle: 1.2, n: 0 }; let trackI = 0, tracks = [], now = 0, lastY = 0, speed = 0, dockAt = {}, bodyAt = -9, mood = 0, told = "";
const P = { rect: [0, 1, 0, 1], span: [6, 6], at: [0, 1, 0], el: 0, dist: 13, q: { body: 0, armL: 0, armR: 0, head: 0, eyes: 0, voice: 0 }, act: { rain: 0, snow: 0, sun: 0, storm: 0, pong: 0, track: 0, about: 0, beam: 0 }, pos: [0, 0, 0], yaw: 0, tilt: 0, roll: 0, gaze: [0, 0], nod: 0, look: 0, chest: 0, flap: 0, spin: 0, heat: 0, poses: { L: null, R: null }, power: 1, neon: 0, sweep: 9, jet: 0.2, air: 0.2, mouth: 0, visor: 1, haze: 1, spread: [1, 1, 0, 0], flame: 0, up: 0, wind: 0.2, clear: [0, 1, 0], sheet: { k: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, letter: false }, stick: 1, ring: 1.75, film: null, strike: false };
const NUM = ["lk", "env", "key", "rim", "hemi", "core", "haze"], COL = ["A", "B", "line", "rimC"];
function colours() { for (const k in LOOK) { const l = LOOK[k]; l.c = { A: new T.Color().setStyle(l.A, T.LinearSRGBColorSpace), B: new T.Color().setStyle(l.B, T.LinearSRGBColorSpace), line: new T.Color().setStyle(l.line, T.LinearSRGBColorSpace), rimC: new T.Color(l.rimC) }; } P.A = new T.Color(); P.B = new T.Color(); P.lineC = new T.Color(); P.rimC = new T.Color(); P.keyC = new T.Color("#fff6ea"); P.skyC = new T.Color("#ffffff"); P.skyG = new T.Color("#8a7a70"); P.neonC = new T.Color(NEON[0]); neon.c = NEON.map((c) => new T.Color(c)); }

function put(s) { // another stop has the word
  if (cur === s) return; const old = cur; cur = s; root.dataset.at = s.id; root.style.setProperty("--ground", s.look.B); root.classList.toggle("ink", !!s.look.ink); const m = $('meta[name="theme-color"]'); if (m) m.content = s.look.B; nav();
  if (old && old.id === "pong") { E.game.stop(); court(false); score(); } if (s.id === "kana") { voice.n = 0; voice.idle = 0.9; } if (s.id === "f1" && !tracks.length) nextTrack(true); if (s.id !== "hero" && all.on) { all.on = 0; allText(); }
}
function nav() { const id = cur.el.dataset.repo ? "projects" : cur.id === "exit" ? "contact" : cur.el.id; $$("#nav a").forEach((a) => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }

/* ---------- the arms ---------- */
let ARM = null; function arms(M) { const { pose, flip, REST } = M, p = (...a) => { const l = pose(...a); return { L: l, R: flip(l) }; };
  ARM = { rest: { L: { ...REST }, R: flip(REST) }, idle: p([1.80, -0.78, 0.72], [1, -0.4, -0.7], [-0.10, -0.35, 1], [0.95, 0.2, 0]), palm: p([1.58, 0.02, 1.62], [0.9, -0.8, -0.3], [-0.14, 0.10, 1], [0, -1, 0]), open: p([2.35, 0.02, 0.95], [0.4, -0.9, -0.5], [0.62, 0.10, 0.8], [0, -1, 0.1]), hold: p([1.36, 0.06, 1.52], [1, -0.7, -0.2], [-0.52, 0.42, 0.78], [0.80, -0.20, 0.5]), fly: p([1.98, -0.92, -0.10], [1, 0.1, -0.6], [0.10, -1, -0.10], [1, 0, 0]), wave: p([2.50, 0.74, 0.62], [0.35, -1, -0.10], [0.12, 1, 0.10], [0, 0, -1]), voice: p([1.10, 0.95, 1.30], [1, -0.6, 0], [-0.35, 0.9, 0.25], [0.6, 0.1, 0.8]) }; }
function poses() {
  const id = cur.id; let L = ARM.idle.L, R = ARM.idle.R; if (id === "hero" && all.on && all.k > 0.75) { R = ARM.wave.R; const s = Math.sin(now * 5) * 0.18; R = { ...R, t: R.t.clone(), d: R.d.clone() }; R.d.x += s; R.t.x -= s * 0.5; R.fast = 12; } if (id === "f1") L = ARM.palm.L; if (id === "about") { L = ARM.open.L; R = ARM.open.R; } if (id === "contact" && !post.t) { L = ARM.hold.L; R = ARM.hold.R; } if (id === "contact" && post.t) { const f = post.t > 1.0 && post.t < 3.6 ? ARM.fly : post.t < 1.0 ? ARM.hold : ARM.idle; L = f.L; R = f.R; if (post.t > 0.5 && post.t < 3.6) L = ARM.hold.L; } if (id === "exit") { L = ARM.fly.L; R = ARM.fly.R; } P.poses.L = L; P.poses.R = R;
}

/* ---------- the letter ---------- */
const post = { t: 0, start() { if (!E || !root.classList.contains("live")) return; post.t = 0.001; snd.play("coFold"); } };
function sheet() { if (!E || post.t) return; const f = $("#msgForm").elements; E.sheet.write(f.name.value.trim(), f.contact.value.trim(), f.message.value, t("co.hint")); }
function letter(dt) {
  const here = cur.id === "contact", S = P.sheet, k0 = here && P.q.armL > 0.9 && P.q.armR > 0.9 ? 1 : 0; let k = k0, y = 0, jet = 0;
  if (post.t) {
    const a = post.t, b = (post.t += dt); S.ry = ss(0.05, 0.75, b) * PI; S.letter = S.ry > PI / 2; if (S.letter) S.ry -= PI; k = b < 3.5 ? 1 - 0.42 * ss(0.1, 0.8, b) : 0; if (a < 0.8 && b >= 0.8) { E.face.show("mail", 1.4); } if (a < 1.1 && b >= 1.1) snd.play("coJet"); jet = ss(0.9, 1.4, b) * (1 - ss(3.9, 4.8, b)); y = b < 2.9 ? -0.18 * ss(0.8, 1.15, b) + Math.pow(Math.max(0, b - 1.15), 2.4) * 5.4 : 9 * Math.pow(1 - ss(2.9, 4.7, b), 1.6); if (a < 4.7 && b >= 4.7) { E.bot.hit(-0.8, 0); snd.play("coDock", 0.6); E.face.show("ok", 1.6); } if (b > 5.6) { post.t = 0; S.ry = 0; S.letter = false; E.sheet.fresh(); sheet(); } if (!here && b > 1.2) { post.t = 0; S.ry = 0; S.letter = false; }
  }
  S.k += (k - S.k) * (1 - Math.exp(-dt * (post.t ? 9 : 5))); if (S.k < 0.004) S.k = 0; S.x = post.t ? 0.30 * ss(0.3, 1.0, post.t) : 0; S.y = 0.36; S.z = 2.02; S.rx = -0.30; S.rz = Math.sin(now * 0.7) * 0.012; return { y, jet };
}

/* ---------- voice ---------- */
function say(i) { voice.q = [i]; voice.t = 0; voice.idle = 5; } function word() { voice.q = [0, 1, 2, 3]; voice.t = 0; voice.idle = 5; }
function talk(dt) {
  const F = E.face, on = cur.id === "kana" && P.q.voice > 0.9; voice.t -= dt; if (on && !voice.q.length && voice.t <= 0) { voice.idle -= dt; if (voice.idle <= 0) { voice.q = [0, 1, 2, 3]; voice.idle = 6.5; voice.quiet = voice.n++ > 0; } }
  if (on && voice.t <= 0 && voice.q.length) { voice.i = voice.q.shift(); voice.t = 0.62; voice.now = 1; if (!voice.quiet || voice.asked) snd.play("coSay", SIGNS[voice.i][1]); if (!voice.q.length) { voice.quiet = false; voice.asked = false; } $$("#signs button").forEach((b, j) => b.classList.toggle("is-on", j === voice.i)); }
  if (voice.t <= -0.25 && voice.now) { voice.now = 0; $$("#signs button").forEach((b) => b.classList.remove("is-on")); } voice.level = (voice.level || 0) + ((voice.t > 0.12 ? 1 : 0) - (voice.level || 0)) * (1 - Math.exp(-dt * 14)); F.level = voice.level; if (voice.now) F.sign = SIGNS[voice.i][0]; return on && voice.now;
}

/* ---------- one frame of the page ---------- */
function plan(dt) {
  now += dt; const y = scrollY; sy += (y - sy) * (1 - Math.exp(-dt * 9)); if (Math.abs(y - sy) < 0.4) sy = y; const w = where(sy), { s, n, u } = w; if (!rz) place = w; const next = n && u > 0.5 ? n : s; put(next); speed += (Math.abs(sy - lastY) / H / Math.max(dt, 0.004) - speed) * (1 - Math.exp(-dt * 6)); lastY = sy; const id = cur.id, f = (o, key, want, sp = 4) => { o[key] += (want - o[key]) * (1 - Math.exp(-dt * sp)); if (Math.abs(want - o[key]) < 0.003) o[key] = want; return o[key]; };
  // the assembly: the scroll brings the parts one after another, the button brings them all
  all.k = clamp(all.k + dt * (all.on ? 0.36 : -1.1)); const at = s.i + (n ? u : 0); let sum = 0, clunk = false; GROUPS.forEach((g, i) => { const d = DOCK[g], want = Math.max(at >= d ? 1 : at <= d - 1 ? 0 : clamp((at - d + 1 - 0.24) / 0.62), clamp((all.k - i * 0.12) / 0.38)), was = P.q[g], q = (P.q[g] = was + clamp(want - was, -dt * 2.6, dt * (all.on ? 9 : 2.6))); sum += q;
    if (was < 0.985 && q >= 0.985) { docked(g, clunk); clunk = true; } else if (was > 0.97 && q <= 0.97) { if (!clunk) snd.play("coLoose"); clunk = true; if (g === "eyes") E.face.mode = "off"; } });
  // the light
  const k = ss(0.22, 0.78, u), a = s.look, b = n && u > 0 ? n.look : a, C = a.c, D = b.c, whole = ss(0.15, 1, all.k), F = LOOK.full; P.A.lerpColors(C.A, D.A, k); P.B.lerpColors(C.B, D.B, k); P.lineC.lerpColors(C.line, D.line, k); P.rimC.lerpColors(C.rimC, D.rimC, k); for (const q of NUM) P["_" + q] = mix(a[q], b[q], k); if (whole > 0) { P.A.lerp(F.c.A, whole); P.B.lerp(F.c.B, whole); P.lineC.lerp(F.c.line, whole); P.rimC.lerp(F.c.rimC, whole); for (const q of NUM) P["_" + q] = mix(P["_" + q], F[q], whole); }
  P.lineK = P._lk; P.env = P._env; P.key = P._key; P.rim = P._rim; P.hemi = P._hemi; P.coreAir = P._core; P.haze = P._haze; if (id === "night") P.rimC.lerp(P.neonC, 0.8 * k);
  // the camera
  const A = s.shot, B = n && u > 0 ? n.shot : A, e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), m = (x, z) => mix(x, z, e); for (let i = 0; i < 4; i++) P.rect[i] = m(A.rect[i], B.rect[i]); const wide = Math.sin(PI * u) * 0.9; P.span[0] = m(A.span[0], B.span[0]) + wide; P.span[1] = m(A.span[1], B.span[1]) + wide * 0.8; for (let i = 0; i < 3; i++) P.at[i] = m(A.at[i], B.at[i]); P.el = m(A.el, B.el) + hand.tilt; P.dist = m(A.dist, B.dist);
  // the turn: the scroll, the hand, the flight
  if (!hand.down) { hand.spin += hand.v * dt; hand.v *= Math.exp(-dt * 2.2); if (Math.abs(hand.v) < 0.3) { const z = Math.round(hand.spin / (2 * PI)) * 2 * PI; hand.spin += (z - hand.spin) * (1 - Math.exp(-dt * 1.5)); } hand.tilt *= Math.exp(-dt * 1.4); }
  const L = letter(dt), ex = s.id === "exit" ? w.h : 0, go = ss(0.08, 0.34, ex), far = Math.pow(clamp((ex - 0.20) / 0.80), 1.7); P.yaw = m(A.yaw, B.yaw) + hand.spin; P.pos[0] = 0; P.pos[1] = L.y + far * (phone ? 10.5 : 9.6); P.pos[2] = -far * 34; P.tilt = far * 0.45; P.roll = clamp(-hand.v * 0.02, -0.12, 0.12) + Math.sin(PI * clamp(u)) * 0.05 * (cur.i % 2 ? 1 : -1); P.flap = Math.max(go, ss(0.9, 1.3, post.t)) * (post.t > 4.2 ? 0 : 1); P.up = ss(0.05, 0.40, ex); P.flame = Math.max(go * (0.55 + 0.45 * far), L.jet * 0.9); P.jet = Math.max(0.12 + 0.2 * clamp(speed), P.flame);
  if (go > 0.3 && !told) { told = "go"; snd.play("coJet"); } if (ex < 0.02) told = "";
  P.wind = (0.16 + clamp(speed * 0.5, 0, 1.0) + P.flame * 0.9); P.power = (id === "about" ? 1.15 : 1) * (0.55 + 0.45 * P.haze); { const hero = id === "hero" ? 1 : 0; f(P.spread, 0, phone ? 0.5 : hero ? 0.92 : cur.right ? 0.9 : -0.30, 3); f(P.spread, 1, phone ? 0.5 : hero ? 0.80 : 0.9, 3); f(P.spread, 2, id === "f1" ? 1.5 : phone && id === "night" ? 1.2 : 0, 3); f(P.spread, 3, !phone && id === "weather" ? -1.5 : 0, 3); } // loose parts keep away from the words
  { const l = !s.right && !phone, r = s.right && !phone, k2 = 1 - ss(0.15, 0.5, u < 0.5 ? u : 1 - u), sd = cur.right; void l; void r; P.clear[0] = sd ? 0.56 : 0.44; P.clear[1] = sd ? 0.70 : 0.30; P.clear[2] = phone || id === "exit" ? 0 : 0.92 * k2; }
  // what the parts do
  const act = P.act, there = (stop, g) => id === stop && P.q[g] > 0.95; f(act, "track", there("f1", "armL") ? 1 : 0, 5); f(act, "storm", there("weather", "head") && wx.now === "storm" ? 1 : 0, 4); f(act, "rain", there("weather", "head") ? { rain: 1, storm: 0.7 }[wx.now] || 0 : 0, 2.5); f(act, "snow", there("weather", "head") && wx.now === "snow" ? 1 : 0, 1.8); f(act, "sun", there("weather", "head") && wx.now === "clear" ? 1 : 0, 2); f(act, "beam", there("cinema", "eyes") && u < 0.2 ? 1 : 0, 5); f(act, "pong", there("pong", "armR") ? 1 : 0, 5); f(act, "about", id === "about" && P.q.body > 0.95 ? 1 : 0, 3); if (act.sun > 0) { P.A.lerp(SUN.A || (SUN.A = new T.Color().setStyle("#79b4dc", T.LinearSRGBColorSpace)), act.sun * 0.7); P.env += act.sun * 0.5; P.key += act.sun * 1.6; }
  f(P, "chest", act.about > 0.4 ? 1 : 0, 3.2); if (P.chest > 0.02 && !P.chestSaid) { P.chestSaid = true; snd.play("coChest"); } if (P.chest < 0.01) P.chestSaid = false; P.stick = phone ? 0.86 : 1; P.ring = phone ? 1.55 : 1.95;
  P.neonC.lerp(neon.c[neon.i], 1 - Math.exp(-dt * 6)); f(P, "neon", P.q.body > 0.98 ? { night: 1.0, hero: 0.8, cinema: 0.5, f1: 0.35, weather: 0.35, pong: 0.35 }[id] || 0.12 : 0, 4); P.sweep = -1.7 + (now - bodyAt) * 2.4; f(P, "spin", (id === "f1" ? 5 : 0.5) + speed * 5, 2); f(P, "heat", id === "f1" ? 0.45 : 0, 2); poses();
  // the face
  const face = E.face, talks = talk(dt); P.mouth = P.q.voice > 0.9 ? voice.level * (0.7 + 0.3 * Math.sin(now * 40)) : 0; P.visor = 1; if (P.q.eyes > 0.985 && face.mode === "off" && now - (dockAt.eyes || 0) > 0.05) { face.mode = "boot"; } if (face.mode === "boot" && now - (dockAt.eyes || 0) > 0.75) { face.mode = "eyes"; snd.play("coEyes"); } if (P.q.eyes > 0.985 && face.mode !== "boot" && face.mode !== "off") face.mode = talks ? "sign" : id === "exit" && ex > 0.05 ? "up" : "eyes"; mood -= dt; if (mood < 0) face.mood = id === "exit" || (id === "hero" && all.on) ? "happy" : "calm";
  // where he looks
  { const idle = now - look.at > (env.finePointer ? 2.6 : 1.2); let gx, gy; if (id === "contact") { gx = document.activeElement && document.activeElement.closest && document.activeElement.closest("#msgForm") ? 0 : Math.sin(now * 0.4) * 0.12; gy = -0.75; } else if (id === "pong" && E.game.state !== "idle") { const h = head(), b2 = E.screen(E.game.ballAt || (E.game.ballAt = new T.Vector3()).copy(PB())); E.game.ballAt = null; gx = clamp((b2[0] - h[0]) / (W * 0.28), -1, 1); gy = clamp((h[1] - b2[1]) / (H * 0.5), -1, 1); } else if (idle) { gx = Math.sin(now * 0.33) * 0.35 + Math.sin(now * 0.71) * 0.12; gy = Math.sin(now * 0.47) * 0.10; if (id === "cinema" && !phone) gx = cur.right ? 0.62 : -0.62; } else { const h = head(); gx = clamp((look.mx - h[0]) / (W * 0.38), -1, 1); gy = clamp((h[1] - look.my) / (H * 0.55), -1, 1); }
    if (id === "cinema" && phone) gy = -0.5; const z = P.yaw - Math.round(P.yaw / (2 * PI)) * 2 * PI, back = Math.abs(z) > 1.5 ? 0 : 1; look.x += ((gx - (id === "contact" ? 0 : clamp(z * 0.8, -0.8, 0.8))) * back - look.x) * (1 - Math.exp(-dt * 7)); look.y += (gy * back - look.y) * (1 - Math.exp(-dt * 7)); P.gaze[0] = look.x; P.gaze[1] = look.y; face.x = look.x; face.y = look.y; P.look = 0; P.nod = 0; }
  // the film
  if (CI) { if (act.beam > 0.005) { const m = CI.film, d = Math.max(0, CI.a - y) - Math.max(0, y - CI.b); P.film = m ? [m[0], m[1] + d, m[2], m[3] + d] : null; } const lit = act.beam > 0.3; if (lit !== CI.lit) { CI.lit = lit; CI.el.classList.toggle("is-lit", lit); } } // where the screen is on the page is known beforehand: asking the browser in every frame costs frames
  panels(); lamps(10 + sum * 15); snd.set({ wind: P.wind * 0.7, rain: act.rain, jet: P.flame, film: act.beam, power: P.power * (0.4 + 0.6 * P.haze), neon: id === "night" ? P.neon : 0 }); return P;
}
const SUN = {}, PB = () => E.scene.getObjectByName("ball").position; let headV = null; function head() { headV = headV || new T.Vector3(); E.bot.nodes.head.getWorldPosition(headV); headV.y += 0.95; return E.screen(headV); }
function docked(g, quiet) { dockAt[g] = now; if (g === "body") bodyAt = now; const at = { body: ["core", 0, 0.75, 0.4], armL: ["armL", 0, 0, 0], armR: ["armR", 0, 0, 0], head: ["head", 0, 0.1, 0.3], eyes: ["eyes", 0, 0, 0.3], voice: ["voice", 0, 0, 0.3] }[g]; E.burst(...at); E.bot.hit(g === "head" ? -1.0 : g === "body" ? 0.7 : -0.35, { armL: -0.55, armR: 0.55 }[g] || 0.12); if (!quiet) snd.play("coDock", g === "body" ? 1 : 0.8); if (g === "body") setTimeout(() => cur && (cur.id === "night" || all.on) && snd.play("coNeon"), 260); }

/* ---------- panels and lights ---------- */
let exitO = -1; function panels() {
  for (const s of STOPS) { const p = s.id === "exit" ? $(".exit__say") : s.panel; if (!p) continue; const d = sy < s.a ? (s.a - sy) / H : sy > s.b ? (sy - s.b) / H : 0, o = Math.round((1 - ss(s.id === "hero" ? 0.05 : 0.10, s.id === "hero" ? 0.40 : 0.58, d)) * 40) / 40; if (o === s.vis) continue; s.vis = o; p.style.opacity = o; const off = o < 0.35; if (off !== s.off) { s.off = off; p.classList.toggle("is-off", off); } } void exitO;
}
let pctS = -1; function lamps(v) { v = Math.round(v); if (v !== pctS) { pctS = v; $("#pct").textContent = v; } LAMPS.forEach(([g, s], i) => { const on = g === "core" || P.q[g] > 0.985, here = cur === s, key = (on ? 1 : 0) + (here ? 2 : 0), b = lampB[i]; if (b.k === key) return; b.k = key; b.classList.toggle("is-lit", on); if (here) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }

/* ---------- recordings: a picture first, then the film near its stop, only while the page stands ---------- */
let quiet = 0; function clips() { if (env.saveData) return; quiet = speed < 0.12 ? quiet + 1 : 0; STOPS.forEach((s) => { if (!s.clip) return; const d = Math.abs(cur.i - s.i), f = $(".rec", s.el), on = d === 0 && quiet > 3 && f.offsetHeight > 0; if (d <= 1 && !s.v && f.offsetHeight) { const v = (s.v = document.createElement("video")); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.src = `../studio/shots/${s.clip}.mp4`; v.setAttribute("aria-hidden", "true"); v.addEventListener("playing", () => f.classList.add("is-live"), { once: true }); f.append(v); } if (s.v) { if (on && s.v.paused && !document.hidden) s.v.play().catch(() => {}); else if (!on && !s.v.paused) s.v.pause(); } }); }

/* ---------- controls ---------- */
function allText() { $("#allT").dataset.i18n = all.on ? "co.apart" : "co.all"; $("#allT").textContent = t(all.on ? "co.apart" : "co.all"); $("#all").setAttribute("aria-pressed", String(!!all.on)); }
function nextTrack(first) { if (!tracks.length) tracks = Object.values(window.TRACKS || {}); if (!tracks.length) return; if (!first) { trackI = (trackI + 1) % tracks.length; snd.play("coTrack"); } const tr = tracks[trackI]; E.track.load(tr); $("#trackName").textContent = tr.name; }
function weather(k) { if (wx.now === k) { if (k === "storm") P.strike = true; } wx.now = k; $$("[data-wx]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wx === k))); if (E) { E.face.mood = { storm: "wide", rain: "squint", snow: "happy", clear: "happy" }[k]; mood = 1.6; } }
function nextNeon() { neon.i = (neon.i + 1) % NEON.length; $$(".dot").forEach((d) => d.style.setProperty("--dot", NEON[neon.i])); snd.play("coNeon"); E.bot.hit(0.2, 0); }
let best = +store.get("coreBest") || 0; function score(msg) { const o = $("#score"); if (!o) return; const n = E && E.game ? E.game.n : 0; o.textContent = msg || (n || (E && E.game && E.game.state !== "idle") ? `${t("co.hits")}: ${n}` + (best ? ` · ${t("co.best")} ${best}` : "") : best ? `${t("co.best")} ${best}` : t(env.finePointer ? "co.how" : "co.howTouch")); }
const court = (on) => $("#court").classList.toggle("is-on", on);
function serve() { if (!E || cur.id !== "pong") return; E.game.serve(); court(true); score(); }
function onGame(kind, n) {
  if (kind === "strike") { snd.play("coThunder"); E.face.mood = "wide"; mood = 0.5; return; }
  if (kind === "hit" || kind === "his") { snd.play("coBall", kind === "hit" ? 1 : 0.4); if (n > best) { best = n; store.set("coreBest", String(best)); } if (kind === "hit" && n) { E.face.num = n; E.face.show("num", 0.55); } score(); }
  if (kind === "miss") { snd.play("coMiss"); E.face.mood = "happy"; mood = 1.4; court(false); score(n ? `${t("co.hits")}: ${n} · ${t("co.best")} ${best}` : ""); }
  if (kind === "win") { snd.play("coWin"); E.face.show("heart", 1.8); court(false); score(`${t("co.lost")}: ${n}`); }
}
const solid = (el) => el && el.closest && el.closest("a,button,input,textarea,select,label,.rec,.lights,.sw,dialog,video"), textual = (el) => el && el.closest && el.closest(".say,.title,.facts,.meta,.part,.hero__name,.hero__kick,.stack,.msg");
function hands() {
  const wide = () => Math.max(420, Math.min(W, 1500));
  addEventListener("pointerdown", (e) => { if (e.button) return; if (e.target.id === "court") { E.game.point(e.clientX, e.clientY); if (E.game.state === "idle") serve(); return; } if (solid(e.target) || (e.pointerType === "mouse" && textual(e.target)) || !(e.target === document.body || e.target === root || e.target.closest("#road,.view"))) return; Object.assign(hand, { down: true, id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, v: 0, at: performance.now() }); root.classList.add("is-grab"); });
  addEventListener("pointermove", (e) => { look.mx = e.clientX; look.my = e.clientY; look.at = now; if (cur && cur.id === "pong" && (e.pointerType === "mouse" || e.target.id === "court")) { const c = E.court; if (e.clientX > c[0] - 60) E.game.point(e.clientX, e.clientY); else E.game.point(null); } if (!hand.down || e.pointerId !== hand.id) return; const dx = e.clientX - hand.x, dy = e.clientY - hand.y, tt = performance.now(), dt = Math.max(0.008, (tt - hand.at) / 1000); hand.at = tt; hand.x = e.clientX; hand.y = e.clientY; hand.moved += Math.abs(dx) + Math.abs(dy); const d = dx / wide() * 5; hand.spin += d; hand.v = mix(hand.v, d / dt, 0.35); if (e.pointerType === "mouse") hand.tilt = clamp(hand.tilt + dy / H * 0.8, -0.25, 0.5); }, { passive: true });
  const up = (e) => { if (!hand.down || (e.pointerId !== undefined && e.pointerId !== hand.id)) return; hand.down = false; root.classList.remove("is-grab"); if (performance.now() - hand.at > 90) hand.v = 0; hand.v = clamp(hand.v, -4.5, 4.5); if (e.type === "pointerup" && hand.moved < 6) tap(e.clientX, e.clientY); }; addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { hand.down = false; root.classList.remove("is-grab"); });
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-act],[data-wx],[data-lamp],#signs button,#all,#again"); if (!b) return; if (b.dataset.act === "neon") nextNeon(); else if (b.dataset.act === "track") nextTrack(); else if (b.dataset.act === "serve") serve(); else if (b.dataset.wx) weather(b.dataset.wx); else if (b.dataset.lamp) go(LAMPS[+b.dataset.lamp][1], e.detail === 0); else if (b.id === "all") { all.on = all.on ? 0 : 1; allText(); if (!all.on) snd.play("coLoose"); } else if (b.id === "again") go(STOPS[0], e.detail === 0); else { const i = $$("#signs button").indexOf(b); voice.asked = true; voice.quiet = false; if (i > 3) word(); else say(i); } });
  $("#msgForm").addEventListener("input", sheet); addEventListener("keydown", (e) => { if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.target.closest && e.target.closest("input,textarea,select,.sw,[role=group]")) && !e.altKey && !e.ctrlKey && !e.metaKey) hand.v = clamp(hand.v + (e.key === "ArrowLeft" ? -1.5 : 1.5), -5, 5); });
}
function tap(x, y) { const [x0, x1, y0, y1] = cur.shot.rect; if (x < x0 || x > x1 || y < y0 || y > y1) return; const id = cur.id; if (id === "night") nextNeon(); else if (id === "f1") nextTrack(); else if (id === "weather") { weather(wx.now === "storm" ? "storm" : { rain: "snow", snow: "clear", clear: "storm" }[wx.now]); } else if (id === "pong") serve(); else if (id === "kana") { voice.asked = true; word(); } else { E.bot.hit(-0.6, (Math.random() - 0.5) * 0.8); if (P.q.eyes > 0.98) { E.face.mood = Math.random() < 0.5 ? "wink" : "happy"; mood = 1.1; } snd.play("coBall", 0.1); } }

/* ---------- links ---------- */
function go(s, focus) { scrollTo({ top: home(s), behavior: "auto" }); if (Math.abs(home(s) - sy) > H * 2.2) sy = home(s) + Math.sign(sy - home(s)) * H * 0.9; if (focus) { const h = $("h1,h2", s.el); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } try { history.replaceState(null, "", "#" + s.el.id); } catch (x) { /* file:// */ } }

/* ---------- start ---------- */
weather("storm"); K.onLang(texts); K.start(); document.addEventListener("click", (ev) => { const a = ev.target.closest && ev.target.closest("a[href^='#']"); if (!a || !root.classList.contains("live")) return; const s = STOPS.find((x) => "#" + x.el.id === a.getAttribute("href")); if (!s) return; ev.preventDefault(); go(s, ev.detail === 0); });
document.addEventListener("focusin", (ev) => { if (!root.classList.contains("live") || !root.dataset.ready) return; const el = ev.target.closest && ev.target.closest(".stop"), s = el && STOPS[EL.indexOf(el)]; if (s && s !== cur && ev.target.matches(":focus-visible") && ev.target !== $("h1,h2", el)) go(s); });
if (!root.classList.contains("live")) flat(); else boot().catch((e) => { console.warn("core: calm version", e); flat(); });
async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('italic 800 40px "Fira Sans Extra Condensed"', "SHAЖ"), document.fonts.load('400 16px "Fira Sans"', "Ж"), document.fonts.load('600 16px "Fira Sans"', "Ж"), document.fonts.load("16px DotGothic16", "かなたび0")]), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}) : Promise.resolve();
  const [{ createEngine }, robot, three] = await Promise.all([import("./engine.js?v=85b34480"), import("./robot.js?v=1aeadbef"), import("../../assets/vendor/three.min.js")]); T = three; await fonts; phone = tallScreen(); colours(); arms(robot); const low = Math.min(innerWidth, innerHeight) <= 500 || (navigator.deviceMemory || 8) <= 3, boot$ = $("#boot");
  E = await createEngine({ canvas: $("#view"), url: new URL("robot.bin?v=04e255d3", import.meta.url).href, low, q: qs.has("q") ? +qs.get("q") : null, plan, skills: SKILLS, onGame, onBytes: (n) => boot$ && boot$.style.setProperty("--p", clamp(n / 1.7e6).toFixed(2)) }); E.onLost = () => { E.stop(); flat(); }; E.game.best = best; E.scene.traverse((o) => { if (o.geometry && o.geometry.type === "SphereGeometry") o.name = "ball"; });
  measure(); sheet(); const h = STOPS.find((s) => "#" + s.el.id === location.hash); try { history.scrollRestoration = "manual"; } catch (e) { /* old browser */ } if (h && h.i) scrollTo(0, home(h)); sy = lastY = scrollY; nextTrack(true); hands(); await E.ready(); root.classList.remove("loading"); root.dataset.ready = "1"; setTimeout(() => { const b = $("#boot"); if (b) b.remove(); }, 900);
  E.start(); addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { rz = 0; if (innerWidth === W && Math.abs(innerHeight - H) < 120 && phone) return; const w = place; measure(); texts(); E.resize(); if (asleep) E.tick(0.001); scrollTo(0, w.u ? mix(w.s.b, w.n.a, w.u) : mix(w.s.a, w.s.b, w.h)); sy = scrollY; }, 140); });
  setInterval(() => { if (!asleep) clips(); }, 90); document.addEventListener("sha:modal", (e) => sleep(e.detail)); if (root.classList.contains("sw-lock")) sleep(true); document.addEventListener("visibilitychange", () => { if (document.hidden) STOPS.forEach((s) => s.v && s.v.pause()); });
}
/* the menu of styles is open: the robot waits */
function sleep(on) { if (!E || asleep === !!on) return; asleep = !!on; if (on) { E.stop(); snd.set({ wind: 0, rain: 0, jet: 0, film: 0, power: 0, neon: 0 }); STOPS.forEach((s) => s.v && s.v.pause()); } else E.start(); }

window.CORE = { get E() { return E; }, P, STOPS, DOCK, hand, all, wx, voice, post, look, home, measure, serve, weather, nextTrack, get cur() { return cur; }, jump(id, h) { const s = typeof id === "number" ? STOPS[id] : stopOf(id) || STOPS.find((x) => x.el.id === id), y = h == null ? home(s) : h <= 1 ? mix(s.a, s.b, h) : mix(s.b, STOPS[s.i + 1].a, h - 1); scrollTo(0, y); sy = lastY = scrollY; hand.spin = hand.v = hand.tilt = 0; const w = where(sy), at = w.s.i + (w.n ? w.u : 0); for (const g of GROUPS) P.q[g] = at >= DOCK[g] ? 0.98 : at <= DOCK[g] - 1 ? 0 : clamp((at - DOCK[g] + 1 - 0.24) / 0.62); return s.id; } };
