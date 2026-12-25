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
    fly: (v) => { L.noise({ dur: 1.5, vol: 0.05, type: "bandpass", f: v ? 180 : 700, f2: v ? 760 : 200, q: 0.7, a: 0.55, rel: 0.8 }); L.tone({ f: v ? 98 : 147, f2: v ? 147 : 98, dur: 1.2, vol: 0.022, a: 0.4, rel: 0.7 }); },
    soak: (v, p) => { L.noise({ dur: 1.1, vol: 0.05, type: "lowpass", f: 260, f2: 1500, q: 3, a: 0.12, rel: 0.7, pan: p }); L.tone({ f: 131, f2: 262, dur: 0.9, vol: 0.05, a: 0.05, rel: 0.6, pan: p }); [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, 0.034, 1.3, p, 0.22 + i * 0.11)); },
    drain: (v, p) => { L.noise({ dur: 0.8, vol: 0.04, type: "lowpass", f: 1300, f2: 220, q: 3, a: 0.05, rel: 0.5, pan: p }); L.tone({ f: 262, f2: 131, dur: 0.7, vol: 0.045, a: 0.04, rel: 0.5, pan: p }); [783.99, 587.33, 392].forEach((f, i) => bell(f, 0.03, 1, p, i * 0.09)); },
    wave: (v, p) => { const f = SCALE[3 + Math.floor(Math.random() * 6)]; bell(f, 0.012 + 0.012 * v, 0.5, p); },
    cast: (v, p) => { L.noise({ dur: 0.9, vol: 0.05, type: "lowpass", f: 300, f2: 1100, q: 2.4, a: 0.08, rel: 0.6, pan: p }); L.tone({ f: 147, f2: 294, dur: 0.75, vol: 0.05, a: 0.04, rel: 0.5, pan: p }); [523.25, 783.99, 1174.66].forEach((f, i) => bell(f, 0.04, 1.4, p, 0.52 + i * 0.07)); },
    right: (v, p) => { [0, 2, 4].forEach((k, i) => bell(SCALE[Math.min(10, 2 + v + k)], 0.055, 1.3, p, i * 0.075)); },
    wrong: (v, p) => { bell(392, 0.055, 0.42, p); bell(369.99, 0.055, 0.5, p, 0.09); L.tone({ f: 110, f2: 82, dur: 0.18, vol: 0.05, a: 0.004, rel: 0.14, pan: p }); },
    land: (v, p) => { bloop(200 + v * 34, 0.10, p); bell(SCALE[2 + v * 2], 0.07, 1.9, p, 0.03); },
    chord: () => [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(f, 0.05, 2.4, (i - 2.5) * 0.22, i * 0.085)),
    /* the ball rolls over you and closes; and the way out */
    dive: () => { L.noise({ dur: 2.0, vol: 0.075, type: "lowpass", f: 1500, f2: 130, q: 1.6, a: 0.25, rel: 1.3 }); L.tone({ f: 174.6, f2: 65.4, dur: 2.0, vol: 0.10, a: 0.18, rel: 1.3 }); [783.99, 587.33, 392, 293.66].forEach((f, i) => bell(f, 0.04, 1.8, (i - 1.5) * 0.3, 0.1 + i * 0.16)); for (let i = 0; i < 9; i++) bloop(170 + Math.random() * 330, 0.045, (Math.random() - 0.5) * 1.2, 0.55 + Math.random() * 1.1); },
    surface: () => { L.noise({ dur: 1.5, vol: 0.06, type: "lowpass", f: 160, f2: 1900, q: 1.4, a: 0.5, rel: 0.7 }); L.tone({ f: 65.4, f2: 196, dur: 1.4, vol: 0.075, a: 0.3, rel: 0.8 }); [392, 523.25, 783.99, 1046.5].forEach((f, i) => bell(f, 0.035, 1.5, (i - 1.5) * 0.3, 0.5 + i * 0.12)); },
    splash: () => { L.noise({ dur: 0.55, vol: 0.10, type: "bandpass", f: 900, f2: 3600, q: 0.7, a: 0.004, rel: 0.45 }); for (let i = 0; i < 11; i++) bloop(420 + Math.random() * 1100, 0.040, (Math.random() - 0.5) * 1.6, 0.02 + Math.pow(Math.random(), 1.6) * 0.8); [783.99, 1174.66, 1567.98].forEach((f, i) => bell(f, 0.032, 1.5, (i - 1) * 0.6, 0.05 + i * 0.09)); },
    pop: (v, p) => { L.noise({ dur: 0.05, vol: 0.11, type: "bandpass", f: 1500 + 900 * (1.2 - v), q: 1.1, a: 0.001, rel: 0.045, pan: p }); bloop(260 + 260 * (1.2 - v), 0.13, p); for (let i = 0; i < 4; i++) bloop(500 + Math.random() * 700, 0.028, p + (Math.random() - 0.5) * 0.4, 0.05 + Math.random() * 0.28); bell(SCALE[3 + Math.round((1.2 - v) * 9)], 0.05, 1.5, p, 0.04); },
    bead: (v, p) => { bell(SCALE[Math.min(10, 1 + v)], 0.075, 2.4, p); bell(SCALE[Math.min(10, 1 + v)] / 2, 0.05, 2.6, p, 0.02); bloop(150 + v * 22, 0.05, p); },
    /* the bubbles on the thread: every world says hello in its own way. v: number of its scene, see worlds.js. Low notes, because the resin swallows the high ones */
    lamp: (v, p) => { L.tone({ f: 330, dur: 0.16, vol: 0.055, a: 0.003, rel: 0.12, pan: p }); L.tone({ f: 660, dur: 0.10, vol: 0.022, a: 0.003, rel: 0.08, pan: p }); },
    race: () => { [[92, 330], [138, 495]].forEach(([a, b], i) => L.tone({ f: a, f2: b, type: "sawtooth", dur: 2.1, vol: 0.042 - i * 0.014, lp: 900, a: 0.05, rel: 0.7 })); L.noise({ dur: 1.9, vol: 0.05, type: "bandpass", f: 260, f2: 1200, q: 0.9, a: 0.2, rel: 0.8 }); },
    world: (v) => {
      if (v === 2) { L.tone({ f: 108, f2: 46, dur: 0.75, vol: 0.20, a: 0.002, rel: 0.62 }); L.noise({ dur: 0.07, vol: 0.10, type: "lowpass", f: 900, q: 0.8, a: 0.001, rel: 0.06 }); L.tone({ f: 108, f2: 50, t: 0.24, dur: 0.6, vol: 0.12, a: 0.002, rel: 0.5 }); } // a big drum
      else if (v === 3) { L.noise({ dur: 0.7, vol: 0.05, type: "bandpass", f: 420, f2: 1500, q: 5, a: 0.03, rel: 0.3 }); L.tone({ f: 640, f2: 330, dur: 0.55, vol: 0.022, a: 0.05, rel: 0.3 }); [330, 415.3, 493.9].forEach((f, i) => L.tone({ f, type: "triangle", t: 0.62 + i * 0.13, dur: 0.5, vol: 0.040, a: 0.01, rel: 0.42 })); } // between two stations
      else if (v === 4) { L.tone({ f: 38, f2: 62, dur: 2.4, vol: 0.17, a: 0.9, rel: 1.2 }); L.tone({ f: 57.5, f2: 92, dur: 2.4, vol: 0.08, a: 0.9, rel: 1.2 }); L.noise({ dur: 2.2, vol: 0.055, type: "lowpass", f: 120, f2: 620, q: 1.8, a: 1.2, rel: 0.7 }); }
      else if (v === 5) { for (let i = 0; i < 20; i++) L.tone({ f: 420 + ((i * 7) % 11) * 62, dur: 0.030, vol: 0.030, t: 0.02 + 1.45 * Math.pow(i / 20, 0.7), a: 0.001, rel: 0.026, pan: Math.sin(i * 2.4) * 0.8 * (1 - i / 20) }); bell(523.25, 0.05, 1.4, 0, 1.55); }
      else if (v === 6) { [0, 0.34, 0.52, 1.1].forEach((t, i) => bloop([300, 390, 260, 440][i], 0.055, [-0.3, 0.2, 0, 0.4][i], t)); for (let i = 0; i < 9; i++) L.tone({ f: 980, dur: 0.022, vol: 0.014, t: 0.5 + Math.floor(i / 3) * 0.5 + (i % 3) * 0.055, a: 0.002, rel: 0.018, pan: 0.5 }); }
      else if (v === 7) [261.6, 392, 523.25, 587.33, 783.99, 880].forEach((f, i) => L.tone({ f, dur: 2.2 - i * 0.1, vol: 0.026, t: i * 0.16, a: 0.35, rel: 1.4, pan: (i - 2.5) * 0.25 }));
      else if (v === 8) for (let i = 0; i < 6; i++) bloop(120 + Math.random() * 160, 0.05, (Math.random() - 0.5) * 0.8, i * 0.17 + Math.random() * 0.08);
      else if (v === 9) { L.noise({ dur: 0.5, vol: 0.06, type: "bandpass", f: 300, f2: 2600, q: 1.2, a: 0.3, rel: 0.12 }); [0.42, 0.79].forEach((t, i) => { L.tone({ f: 132, f2: 44, t, dur: 0.4, vol: 0.18 - i * 0.05, a: 0.002, rel: 0.34 }); [293.7, 440, 587.3].forEach((f) => L.tone({ f: f * (i ? 1.189 : 1), type: "triangle", t, dur: i ? 0.9 : 0.3, vol: 0.030, a: 0.004, rel: i ? 0.7 : 0.2 })); }); } // speed lines and two hits of the band
      else if (v === 10) { L.noise({ dur: 1.5, vol: 0.05, type: "bandpass", f: 180, f2: 1900, q: 0.9, a: 0.7, rel: 0.6 }); [55, 82.4, 110].forEach((f, i) => L.tone({ f, f2: f * 2.6, type: i ? "triangle" : "sawtooth", dur: 1.4, vol: i ? 0.05 : 0.022, a: 0.25, rel: 0.5, pan: (i - 1) * 0.3 })); } // the engine winds up and the walls rush past
      else if (v === 11) for (let i = 0; i < 14; i++) { const k = i / 13, wrong = (1 - k) * 90; L.tone({ f: 440 + (i % 3) * 110 + (Math.random() - 0.5) * wrong * 2, dur: 0.05 + k * 0.25, vol: 0.022, t: i * 0.11, a: 0.004, rel: 0.05 + k * 0.3, pan: (Math.random() - 0.5) * (1 - k) }); } // out of tune at first, then it learns the chord
      else if (v === 12) { [0, 0.42, 0.84].forEach((t) => { L.tone({ f: 1500, dur: 0.02, vol: 0.02, t, a: 0.001, rel: 0.02, pan: -0.4 }); L.tone({ f: 1150, dur: 0.02, vol: 0.016, t: t + 0.21, a: 0.001, rel: 0.02, pan: -0.4 }); }); L.noise({ dur: 1.6, vol: 0.035, type: "lowpass", f: 260, f2: 900, q: 0.7, a: 0.5, rel: 0.8 }); [174.6, 261.6, 349.2, 440].forEach((f, i) => L.tone({ f, type: "triangle", dur: 1.1, vol: 0.022, t: 0.5 + i * 0.09, a: 0.02, rel: 0.9, pan: 0.3 })); } // the indicator ticks, a car pulls away, a mission is found
      else if (v === 13) { [293.7, 349.2, 440, 523.3, 587.3, 698.5].forEach((f, i) => L.tone({ f, type: "triangle", dur: 0.16, vol: 0.026, t: i * 0.09, a: 0.003, rel: 0.5, pan: (i % 2 ? 1 : -1) * 0.35 })); L.noise({ dur: 0.7, vol: 0.03, type: "bandpass", f: 500, f2: 3200, q: 1.1, a: 0.5, rel: 0.15 }); L.tone({ f: 98, f2: 41, t: 0.66, dur: 1.1, vol: 0.15, a: 0.003, rel: 0.9 }); [587.3, 880, 1174.7].forEach((f) => L.tone({ f, dur: 1.4, vol: 0.016, t: 0.68, a: 0.004, rel: 1.3 })); } // the line runs round the circle, it closes with a deep hit and a bell
      else if (v === 14) { [0, 0.13].forEach((t, i) => { L.noise({ dur: 0.03, vol: 0.09, type: "bandpass", f: 1900 + i * 500, f2: 900, q: 1.4, t, a: 0.001, rel: 0.04, pan: i ? 0.35 : -0.35 }); L.tone({ f: 210, f2: 120, dur: 0.04, vol: 0.06, t, a: 0.001, rel: 0.06, pan: i ? 0.35 : -0.35 }); }); for (let i = 0; i < 12; i++) L.tone({ f: 1250 - i * 26, type: "triangle", dur: 0.012, vol: 0.026, t: 0.30 + Math.pow(i / 11, 1.9) * 1.05, a: 0.001, rel: 0.03, pan: (i % 3 - 1) * 0.2 }); [523.3, 784, 1046.5].forEach((f, i) => L.tone({ f, type: "triangle", dur: 0.5, vol: 0.024, t: 1.42 + i * 0.05, a: 0.003, rel: 0.8 })); } // two latches, the reel slows down tick by tick, the piece is yours
      else if (v === 15) { for (let i = 0; i < 9; i++) L.noise({ dur: 0.012, vol: 0.075, type: "bandpass", f: 3100 + (i % 2) * 500, f2: 2300, q: 2.2, t: i * 0.052, a: 0.001, rel: 0.02, pan: -0.25 }); L.tone({ f: 128, f2: 62, dur: 0.07, vol: 0.13, t: 0.56, a: 0.001, rel: 0.16 }); L.noise({ dur: 0.75, vol: 0.042, type: "highpass", f: 4200, f2: 6400, q: 0.5, t: 0.66, a: 0.05, rel: 0.4, pan: 0.2 }); [220, 330, 440, 554.4].forEach((f, i) => L.tone({ f, type: "triangle", dur: 0.9, vol: 0.018, t: 0.72 + i * 0.05, a: 0.02, rel: 0.9 })); } // a ratchet, the part sits down, the spray gun opens
      else if (v === 16) { L.noise({ dur: 0.34, vol: 0.05, type: "bandpass", f: 700, f2: 2600, q: 3, a: 0.02, rel: 0.1 }); [0.50, 0.64, 0.78].forEach((t, i) => { L.tone({ f: 170 - i * 22, f2: 74 - i * 10, dur: 0.05, vol: 0.12, t, a: 0.001, rel: 0.12, pan: [0, -0.4, 0.4][i] }); L.noise({ dur: 0.02, vol: 0.08, type: "bandpass", f: 2400 - i * 300, f2: 1300, q: 1.6, t, a: 0.001, rel: 0.05, pan: [0, -0.4, 0.4][i] }); }); [[783.99, 0.94], [1174.66, 1.06]].forEach(([f, t]) => L.tone({ f, type: "square", dur: 0.07, vol: 0.012, t, a: 0.002, rel: 0.12 })); } // the parts fly off, head and arms lock one by one, he says hello
    },
    under: (v) => muffle(v),
    /* a letter goes into the plaster: a dull knock and a breath of dust; a groove is full of amber */
    press: (v, p) => { L.tone({ f: 118 + (v % 5) * 9, f2: 62, dur: 0.11, vol: 0.085, a: 0.002, rel: 0.09, pan: p }); L.noise({ dur: 0.07, vol: 0.045, type: "lowpass", f: 1500 + 500 * Math.random(), f2: 420, q: 0.8, a: 0.002, rel: 0.06, pan: p }); bell(SCALE[(v * 2 + 1) % 6] / 2, 0.012, 0.35, p, 0.01); },
    level: (v, p) => { bloop(230 + v * 60, 0.05, p); bell(SCALE[5 + v * 2], 0.034, 1.1, p, 0.05); },
    crack: (v, p) => { L.noise({ dur: 0.03, vol: 0.05 + 0.05 * v, type: "bandpass", f: 3800 + 2600 * Math.random(), q: 2.2, a: 0.001, rel: 0.026, pan: p }); bell(2093 + 900 * Math.random(), 0.018, 0.25, p); },
    shatter: (v, p) => {
      L.noise({ dur: 0.10, vol: 0.20, type: "highpass", f: 2400, q: 0.7, a: 0.001, rel: 0.09, pan: p }); L.noise({ dur: 0.55, vol: 0.09, type: "bandpass", f: 6200, f2: 3000, q: 0.8, a: 0.002, rel: 0.5, pan: p }); L.tone({ f: 130, f2: 58, dur: 0.22, vol: 0.10, a: 0.002, rel: 0.2, pan: p });
      for (let i = 0; i < 15; i++) bell(1200 + Math.random() * 3300, 0.030 * Math.exp(-i * 0.09), 0.35 + Math.random() * 0.8, p + (Math.random() - 0.5) * 0.9, 0.01 + Math.pow(Math.random(), 1.7) * 0.75); },
    night: () => { [659.25, 523.25, 392].forEach((f, i) => bell(f, 0.055, 2.2, (i - 1) * 0.3, i * 0.16)); L.noise({ dur: 1.4, vol: 0.03, type: "lowpass", f: 1400, f2: 160, q: 1, a: 0.3, rel: 0.8 }); },
    day: () => { [392, 523.25, 783.99].forEach((f, i) => bell(f, 0.055, 1.8, (i - 1) * 0.3, i * 0.13)); L.noise({ dur: 1.1, vol: 0.025, type: "lowpass", f: 200, f2: 1800, q: 1, a: 0.3, rel: 0.6 }); },
  };
  /* inside the amber everything sounds as if under water: a filter between the common output of the site and the speakers. It is put in on the first dive */
  let sink = null;
  function muffle(v) {
    const c = L.ctx(), m = L.out(); if (!c || !m) return;
    if (!sink) { if (!v) return; sink = c.createBiquadFilter(); sink.type = "lowpass"; sink.Q.value = 0.9; sink.frequency.value = 18000; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; m.disconnect(); m.connect(sink); sink.connect(k); k.connect(c.destination); }
    const t = c.currentTime; sink.frequency.cancelScheduledValues(t); sink.frequency.setValueAtTime(Math.max(300, sink.frequency.value), t); sink.frequency.exponentialRampToValueAtTime(v ? 1150 : 18000, t + (v ? 0.9 : 0.5));
  }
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
