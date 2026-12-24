/* ==========================================================
   ОПЕНИНГ · cast
   Who stands where: the hero dressed and lit for every episode. The page and the clip both take actors from here.
   box: the part of the drawing that is put on a canvas, [x, y, width, height] in the units of the drawing.
   draw(g, t, o): t is time in seconds, o: { look, open, p (0..1 how far the episode is scrolled), k (a hit, 1 -> 0) … }
   ========================================================== */
(function () {
  "use strict";
  const H = window.HERO, P = window.PROPS, { mix, clamp } = window.INK;

  const parts = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, isHex = (v) => typeof v === "string" && v[0] === "#";
  const remap = (p, fn) => Object.fromEntries(Object.entries({ ...H.DAY, ...p }).map(([k, v]) => [k, isHex(v) ? fn(parts(v)) : v]));
  const rgb = (a) => "rgb(" + a.map((v) => Math.round(clamp(v, 0, 255))).join(",") + ")";
  /* the same man under another light */
  const tint = (p, color, k) => { const c = parts(color); return remap(p, (a) => rgb(a.map((v, i) => mix(v, (v * c[i]) / 255, k)))); };
  const LOOK = {
    day: {}, star: { rim: "#7ff0ee" },
    night: { ...tint({}, "#7a62c4", 0.78), rim: "#ff9d7a" }, dusk: { ...tint({}, "#c47a96", 0.7), rim: "#ffc98a" }, dawn: { ...tint({}, "#f0b8a4", 0.45), rim: "#ffd9a0" },
    rain: tint({}, "#a9bbe6", 0.62), film: { ...remap({}, (a) => { const l = Math.pow((a[0] * 0.32 + a[1] * 0.56 + a[2] * 0.12) / 255, 1.12) * 255; return rgb([l * 1.02, l * 0.97, l * 0.9]); }), rim: "#fff3d8" },
    neon: { ...tint({ skin: "#eeb0ac", skinSh: "#8f4a94", skinDeep: "#5a2a72", hairLit: "#6a3a92", hairHi: "#ff6ab8", hair: "#22143a", hairSh: "#10081f" }, "#e6c8ff", 0.4), rim: "#ff4fb0" },
  };
  LOOK.rainPal = LOOK.rain;
  /* eyes that sometimes blink; every actor has his own rhythm */
  const blink = (t, seed = 0) => { const k = (t + seed * 1.37) % 4.1; return k < 0.09 ? 0.35 : k < 0.2 ? 0 : k < 0.28 ? 0.5 : 1; };

  const CAST = {
    /* the title */
    star: { box: [-130, -40, 1500, 1620], draw(g, t, o) { H.three(g, { t, wind: 1.5, mouth: o.mouth || "smirk", brow: o.brow == null ? 0.5 : o.brow, look: o.look || [0, 0], open: o.open == null ? blink(t) : o.open, tilt: o.tilt || 0, pal: o.pal || LOOK.star }); } },
    car: { box: [-30, -10, 1260, 780], draw(g, t, o) { P.car(g, { t, shake: o.shake == null ? 1 : o.shake, look: o.look || [0, 0], open: o.open == null ? blink(t, 1) : o.open }); } },
    /* s: 0 rain .. 1 the sun is out */
    rain: { box: [-360, -500, 1700, 2100], draw(g, t, o) { const s = o.s || 0, pal = s > 0.5 ? LOOK.day : LOOK.rain, wet = clamp(1 - s * 1.4), u = { t, pal, wet }; P.umbrella(g, u, "back"); H.side(g, { t, wind: mix(0.7, 1.2, s), pal, mouth: s > 0.5 ? "smirk" : "calm", brow: s > 0.5 ? 0.2 : -0.35, open: o.open == null ? blink(t, 2) : o.open, look: o.look || [0, s > 0.5 ? -0.5 : 0.1], tilt: s > 0.5 ? 0.05 : -0.02 }); P.umbrella(g, u); } },
    film: { box: [-260, -40, 1780, 1700], draw(g, t, o) { H.three(g, { t, wind: 0.12, pal: LOOK.film, mouth: o.mouth || "open", brow: -0.2, look: o.look || [-0.6, -0.4], open: o.open == null ? blink(t, 3) : o.open }); P.seats(g, { x: -232, n: 4 }); } },
    neon: { box: [-130, -40, 1500, 1620], draw(g, t, o) { const f = Math.floor(t * 12) % 41 < 2; H.three(g, { t, wind: 1.1, pal: LOOK.neon, mouth: o.mouth || "calm", brow: 0.6, look: o.look || [0, 0], open: o.open == null ? blink(t, 4) : o.open }); P.jacket(g, { flip: true, ...(f ? { neon: "#5a1a4a", neon2: "#17566a" } : {}) }); P.implant(g, {}); } },
    pong: { box: [-170, -40, 1500, 1660], draw(g, t, o) { const k = o.k || 0; g.save(); g.translate(-20 * k, 14 * k); H.three(g, { t, wind: 1.4 + k, mouth: k > 0.25 ? "shout" : "smirk", brow: 0.9, look: o.look || [-0.5, 0], open: o.open == null ? blink(t, 5) : o.open, tilt: -0.05 * k, sweat: true }); P.bat(g, { k }); g.restore(); } },
    road: { box: [60, -20, 920, 1980], draw(g, t, o) { H.back(g, { t, wind: 1.7, pack: true, tilt: o.tilt == null ? Math.sin(t * 0.7) * 0.02 : o.tilt }); } },
    dusk: { box: [60, -20, 920, 1980], draw(g, t, o) { H.back(g, { t, wind: 1.3, pal: LOOK.dusk, tilt: o.tilt == null ? Math.sin(t * 0.5) * 0.02 : o.tilt }); } },
    /* the character sheet */
    front: { box: [-60, -20, 1400, 1660], draw(g, t) { H.three(g, { t, wind: 0.25, mouth: "calm", brow: 0.2, open: blink(t, 6) }); } },
    side: { box: [-90, -20, 1400, 1660], draw(g, t) { H.side(g, { t, wind: 0.25, open: blink(t, 6) }); } },
    back: { box: [-150, -20, 1300, 1660], draw(g, t) { H.back(g, { t, wind: 0.25 }); } },
    calm: { box: [170, 40, 900, 900], draw(g, t) { H.three(g, { t, wind: 0.3, body: true, mouth: "smirk", brow: 0.3, blush: true, open: blink(t, 7) }); } },
    loud: { box: [170, 40, 900, 900], draw(g, t) { H.three(g, { t, wind: 0.8, body: true, mouth: "shout", brow: 1 }); } },
    late: { box: [170, 40, 900, 900], draw(g, t) { H.three(g, { t, wind: 0.2, body: true, mouth: "sad", brow: -0.9, open: 0.42, sweat: true, look: [0, 0.5] }); } },
  };
  window.CAST = Object.assign(CAST, { LOOK, blink, tint });
})();
