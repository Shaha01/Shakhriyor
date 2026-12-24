/* ==========================================================
   НАСКВОЗЬ · menu
   Narrow windows have no room for the links. The drop runs out over the whole screen instead, and the links, the languages and the sound lie in its amber.
   A finger leaves waves on it. While the amber covers everything, the room under it is not drawn, so the phone has a rest.
   The plate is drawn by the engine (S.cover, shaders.js: BIG). Without 3D the same page is a plain sheet of amber.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, { clamp, mix, smooth } = G.util, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  K.addStrings({
    ru: { "m.open": "Меню", "m.close": "Закрыть меню", "m.styles": "Другие стили", "m.sound": "Звук" },
    en: { "m.open": "Menu", "m.close": "Close the menu", "m.styles": "Other styles", "m.sound": "Sound" },
    uz: { "m.open": "Menyu", "m.close": "Menyuni yopish", "m.styles": "Boshqa uslublar", "m.sound": "Ovoz" },
  });

  G.createMenu = function ({ E, drop, flight, view, work, chime }) {
    const html = document.documentElement, S = E && E.S, box = $("#menu"), btn = $("#menuOpen"), off = $("#menuClose"), tilt = $("#menuTilt"), rows = $$("[data-row]", box), rest = [$("#nav"), $("main")], NAV = $("#nav");
    const wall = { g: {}, ink: null, sh: [[0, 0], [0, 0]] }, rip = new Float32Array(16), Z = 64, T1 = 0.95, T0 = 0.58; let open = false, k = 0, slot = 0, spot = { x: 0, y: 0 }, mine = false, wait = 0, last = [0, 0], drawn = "";
    const glass = () => !!E && E.more && html.classList.contains("is-gl") && !html.classList.contains("is-flat");
    const free = () => drop.whole && !S.phone && !S.orb && !S.inside && !work.F.o; // is the drop itself there to run out

    const at = (e) => { let x = 0, y = -box.scrollTop; const w = e.offsetWidth, h = e.offsetHeight; for (; e && e !== box; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { left: x, top: y, right: x + w, width: w, height: h }; }; // where it lies when nothing moves
    function draw() { // what the menu looks like from inside: the grid, the frames of the links and what they do
      const W = innerWidth, H = innerHeight, links = $$(".menu__list a", box).map((a) => [a, at(a)]), sig = [W, H, K.lang(), links[0][1].top, links[0][1].left].join(); if (sig === drawn) return; drawn = sig; const q = Math.min(2, S.dpr), cv = document.createElement("canvas"); cv.width = Math.round(W * q); cv.height = Math.round(H * q); const c = cv.getContext("2d"), pen = G.pen(c); c.setTransform(q, 0, 0, q, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
      pen.grid(W, H, Math.max(24, Math.round(W / 16)), links[0][1].left, 90);
      links.forEach(([a, r]) => { pen.outline(r.left - 10, r.top + 2, r.width + 20, r.height - 4, 8, 255); c.font = G.mono(11.5); c.fillStyle = "rgb(255,0,0)"; const t = `go("${a.getAttribute("href").slice(1)}")`, w = c.measureText(t).width; if (r.right + 24 + w < W - 8) c.fillText(t, r.right + 22, r.top + r.height * 0.62); });
      E.setInk(wall, cv, { x: 0, y: 0, w: W, h: H });
    }
    function ripple(x, y, v) { if (!glass()) return; const p = E.onPlane(x, y, Z); rip.set([p.x, p.y, 0, v], slot * 4); slot = (slot + 1) % 4; }

    function set(v, quick) {
      if (open === v) return; if (v && (!flight || !glass()) && !html.classList.contains("is-flat")) return; open = v; btn.setAttribute("aria-expanded", String(v)); html.classList.toggle("is-menu", v); rest.forEach((e) => { e.inert = v; });
      if (glass()) {
        const r = btn.getBoundingClientRect(); if (v) { mine = free(); spot = mine ? { x: drop.m.x, y: drop.m.y } : E.onPlane(r.left + r.width / 2, r.top + r.height / 2, Z); rip.fill(0); k = Math.max(k, 0.001); } flight.frozen = v || !!(window.NASKVOZ && window.NASKVOZ.dive.worlds.leaving); chime(v ? "soak" : "drain", 0, spot.x / S.W);
      } else { k = v ? 1 : 0; const r = btn.getBoundingClientRect(); box.style.setProperty("--x", (r.left + r.width / 2).toFixed(0) + "px"); box.style.setProperty("--y", (r.top + r.height / 2).toFixed(0) + "px"); chime(v ? "soak" : "drain", 0, 0.8); }
      if (v) {
        box.hidden = false; paint(); if (glass()) draw(); const far = Math.hypot(innerWidth, innerHeight); rows.forEach((e) => { const q = e.getBoundingClientRect(), d = Math.hypot(q.left + 60 - spot.x, q.top + q.height / 2 - spot.y); e.style.setProperty("--d", (0.20 + 0.42 * d / far).toFixed(2) + "s"); });
        requestAnimationFrame(() => box.classList.add("is-on")); off.focus({ preventScroll: true });
      } else { box.classList.remove("is-on"); if (!quick) btn.focus({ preventScroll: true }); if (!glass()) setTimeout(() => { if (!open) box.hidden = true; }, 330); }
    }
    function paint() { const t = view && view.tilt; tilt.hidden = !(t && t.can && glass()); tilt.setAttribute("aria-checked", String(!!(t && t.on))); }
    if (view) view.onpaint = () => { paint(); texts(); };

    btn.addEventListener("click", () => set(true)); off.addEventListener("click", () => set(false)); tilt.addEventListener("click", () => view.tilt.toggle());
    box.addEventListener("click", (e) => { if (e.target.closest("a")) set(false, true); }); // the link itself is followed by the flight, or by the browser on the plain page
    addEventListener("keydown", (e) => { if (e.key === "Escape" && open) set(false); });
    box.addEventListener("pointerdown", (e) => { ripple(e.clientX, e.clientY, 0.42); if (glass()) chime("wave", 0.7, e.clientX / innerWidth); }); box.addEventListener("pointermove", (e) => { const d = Math.hypot(e.clientX - last[0], e.clientY - last[1]); if (d < 34 || wait > 0) return; ripple(e.clientX, e.clientY, clamp(d / 420, 0.07, 0.22)); wait = 0.12; last = [e.clientX, e.clientY]; }, { passive: true });
    box.addEventListener("touchmove", (e) => { if (e.cancelable && box.scrollHeight <= box.clientHeight + 1) e.preventDefault(); }, { passive: false });
    matchMedia("(min-width: 1081px)").addEventListener("change", (e) => { if (e.matches) set(false, true); });

    function step(dt) {
      if (!k && !open) return; if (!glass()) { S.cover = null; return; }
      k = clamp(k + (open ? dt / T1 : -dt / T0)); wait -= dt; for (let i = 0; i < 4; i++) { rip[i * 4 + 2] += dt; rip[i * 4 + 3] *= Math.exp(-dt * 1.7); }
      if (mine && !S.phone && !work.F.o) { drop.pool = smooth(0.02, 0.42, k); if (!open) { spot.x += (drop.m.x - spot.x) * (1 - Math.exp(-dt * 14)); spot.y += (drop.m.y - spot.y) * (1 - Math.exp(-dt * 14)); } }
      if (k <= 0) { S.cover = null; box.hidden = true; mine = false; return; }
      const W = S.W, H = S.H, far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - spot.x, y - spot.y))) * 1.16 + 90;
      S.cover = { x: W / 2, y: H / 2, z: Z, hz: 11, hw: W * 0.66 + 60, hh: H * 0.62 + 60, c: 4, px: spot.x, py: spot.y, pr: k >= 1 ? 1e4 : mix(mine ? S.R0 * 0.2 : 4, far, Math.pow(smooth(0, 1, k), 0.86)), rip, ink: wall, full: k >= 1 };
    }
    function drop0() { open = false; k = 0; mine = false; if (S) S.cover = null; box.classList.remove("is-on"); box.hidden = true; html.classList.remove("is-menu"); rest.forEach((e) => { e.inert = false; }); if (flight) flight.frozen = false; btn.setAttribute("aria-expanded", "false"); drawn = ""; } // the picture is gone: no menu halfway
    const texts = () => { if (open && glass()) requestAnimationFrame(draw); };
    return { set, step, texts, quit: drop0, resize() { if (open && glass()) { flight.frozen = true; paint(); draw(); } }, load(again) { if (again) { wall.g = {}; drawn = ""; } }, get open() { return open; }, get k() { return k; } };
  };
})();
