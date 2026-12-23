/* ==========================================================
   НАСКВОЗЬ · chime
   The voice of the glass. Struck glass is not harmonic: its overtones stand at 1 : 2.76 : 5.40 : 8.93,
   the high ones die first. Small pieces ring higher. Everything is synthesized, no files.
   ========================================================== */
(function () {
  "use strict";
  const SFX = window.KIT.sfx, L = SFX.lib;
  if (!SFX.supported || !L) { window.GLASS_CHIME = () => {}; return; }

  const RATIO = [1, 2.76, 5.4, 8.93], LOUD = [1, 0.40, 0.17, 0.07], LONG = [1, 0.52, 0.30, 0.17];
  const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98]; // pentatonic, so accidental chords stay pleasant
  const note = (f) => SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round((1 - Math.min(1, f)) * (SCALE.length - 1))))]; // f: size of the piece, 1 = the whole drop

  function bell(f, vol, dur, pan = 0, t = 0) {
    RATIO.forEach((r, i) => { if (f * r < 14000) L.tone({ f: f * r * (1 + (Math.random() - 0.5) * 0.004), t, dur: dur * LONG[i], vol: vol * LOUD[i], a: 0.002, rel: dur * LONG[i] * 0.97, pan }); });
    L.noise({ t, dur: 0.02, vol: vol * 0.35, type: "bandpass", f: Math.min(9000, f * 8), q: 1.4, a: 0.001, rel: 0.016, pan });
  }
  const bloop = (f, vol, pan = 0, t = 0) => { L.tone({ f, f2: f * 2.3, t, dur: 0.11, vol, a: 0.004, rel: 0.09, pan }); L.tone({ f: f * 1.5, f2: f * 3.1, t: t + 0.03, dur: 0.07, vol: vol * 0.4, a: 0.004, rel: 0.055, pan }); };

  const V = {
    grab: (v, p) => { L.tone({ f: 196, f2: 174, dur: 0.16, vol: 0.05, a: 0.02, rel: 0.12, pan: p }); bell(note(v), 0.035, 0.5, p); },
    tap: (v, p) => bell(523.25, 0.10, 1.5, p),
    tear: (v, p) => { bloop(240, 0.11, p); bell(1174.66, 0.045, 0.8, p, 0.05); },
    shed: (v, p) => { bloop(420, 0.07, p); bell(note(v * 0.6), 0.03, 0.6, p, 0.04); },
    merge: (v, p) => { bloop(170 + (1 - v) * 260, 0.09, p); bell(note(v), 0.045, 1.1, p, 0.06); },
    bounce: (v, p) => bell(note(v.f), Math.min(0.12, 0.02 + v.v / 16000), 0.5 + v.f * 0.9, p),
    dot: (v, p) => bell(v > 0.5 ? 1567.98 : 1318.5, 0.05 * v + 0.012, 0.7, p),
    flood: (v, p) => L.tone({ f: 2093, f2: 2349, dur: 0.05, vol: 0.012, a: 0.004, rel: 0.04, pan: p }),
    pour: () => { L.noise({ dur: 1.5, vol: 0.035, type: "lowpass", f: 240, f2: 900, q: 2, a: 0.4, rel: 0.6 }); L.tone({ f: 98, f2: 196, dur: 1.5, vol: 0.035, a: 0.4, rel: 0.6 }); },
    rise: (v, p) => bell(SCALE[Math.min(10, 2 + v)], 0.040, 0.9, p),
    night: () => { [659.25, 523.25, 392].forEach((f, i) => bell(f, 0.055, 2.2, (i - 1) * 0.3, i * 0.16)); L.noise({ dur: 1.4, vol: 0.03, type: "lowpass", f: 1400, f2: 160, q: 1, a: 0.3, rel: 0.8 }); },
    day: () => { [392, 523.25, 783.99].forEach((f, i) => bell(f, 0.055, 1.8, (i - 1) * 0.3, i * 0.13)); L.noise({ dur: 1.1, vol: 0.025, type: "lowpass", f: 200, f2: 1800, q: 1, a: 0.3, rel: 0.6 }); },
  };
  let pan = 0, arg = null;
  Object.keys(V).forEach((k) => SFX.register("g:" + k, () => V[k](arg, pan)));
  /* the common sounds of the site get the same material here */
  SFX.register("blip", () => bell(1174.66, 0.05, 0.5));
  SFX.register("click", () => bell(880, 0.045, 0.4));
  SFX.register("success", () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, 0.055, 1.6, 0, i * 0.09)));
  SFX.register("deny", () => { bell(392, 0.06, 0.5); bell(369.99, 0.06, 0.5, 0, 0.09); });
  SFX.register("open", () => { bell(523.25, 0.05, 1); bell(783.99, 0.04, 1, 0, 0.07); });
  SFX.register("close", () => { bell(783.99, 0.04, 0.8); bell(523.25, 0.05, 0.9, 0, 0.07); });

  window.GLASS_CHIME = (name, v, x = 0.5) => { arg = v == null ? 0 : v; pan = (x - 0.5) * 1.1; SFX.play("g:" + name); };
})();
