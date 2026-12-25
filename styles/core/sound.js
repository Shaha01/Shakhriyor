/* ==========================================================
   CORE · sounds. Nothing is recorded: the tunnel is filtered noise that follows the scroll, the parts are tones and clicks, the voice is two formants.
   ========================================================== */
export function makeSound(SFX) {
  const L = SFX.lib || {}, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); let A = null;
  if (SFX.ambient) SFX.ambient((ctx, out) => {
    const T0 = ctx.currentTime, all = [], bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(out); const src = L.noiseBuffer();
    const hiss = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = src; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(bus); s.start(T0, Math.random()); all.push(s); return { b, g }; };
    const osc = (type, f) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g).connect(bus); o.start(T0); all.push(o); return { o, g }; };
    const wind = hiss("bandpass", 420, 0.8), whistle = hiss("bandpass", 1500, 9), rain = hiss("highpass", 2300, 0.4), jet = hiss("lowpass", 300, 0.6), film = hiss("bandpass", 2600, 1.4), hum = osc("sine", 58), hum2 = osc("triangle", 116.6), neon = osc("sawtooth", 100), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; neon.g.disconnect(); neon.g.connect(lp).connect(bus);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = "square"; lfo.frequency.value = 23; lg.gain.value = 0; lfo.connect(lg).connect(film.g.gain); lfo.start(T0); all.push(lfo);
    A = { set(s) { const t = ctx.currentTime, p = (a, x, q = 0.12) => a.setTargetAtTime(x, t, q), v = clamp(s.wind); p(wind.g.gain, 0.030 + v * 0.10); p(wind.b.frequency, 340 + v * 620); p(whistle.g.gain, v * v * 0.05); p(whistle.b.frequency, 1100 + v * 1300); p(rain.g.gain, s.rain * 0.05, 0.4); p(jet.g.gain, s.jet * 0.32, 0.1); p(jet.b.frequency, 200 + s.jet * 900, 0.1); p(film.g.gain, s.film * 0.016, 0.3); p(lg.gain, s.film * 0.014, 0.3); p(hum.g.gain, 0.030 * s.power, 0.3); p(hum2.g.gain, 0.009 * s.power, 0.3); p(neon.g.gain, s.neon * 0.007, 0.2); } };
    return { stop() { A = null; all.forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } }); } };
  });
  if (SFX.register) {
    SFX.register("coDock", (k = 1) => { L.noise({ dur: 0.30, vol: 0.05 * k, type: "bandpass", f: 900, f2: 2600, q: 2.4, a: 0.02, rel: 0.05 }); L.tone({ t: 0.02, f: 170, f2: 52, type: "sine", dur: 0.16, vol: 0.30 * k, rel: 0.14 }); L.noise({ t: 0.02, dur: 0.05, vol: 0.16 * k, type: "lowpass", f: 1300, rel: 0.05 }); for (let i = 0; i < 4; i++) L.noise({ t: 0.10 + i * 0.045, dur: 0.012, vol: 0.05 * k, type: "bandpass", f: 3400 + i * 260, q: 5, rel: 0.012 }); L.tone({ t: 0.06, f: 1320, f2: 1190, type: "triangle", dur: 0.18, vol: 0.035 * k, rel: 0.2 }); });
    SFX.register("coLoose", () => { L.noise({ dur: 0.22, vol: 0.07, type: "bandpass", f: 2400, f2: 700, q: 1.6, a: 0.005, rel: 0.16 }); L.tone({ f: 90, f2: 150, type: "sine", dur: 0.12, vol: 0.12, rel: 0.1 }); });
    SFX.register("coNeon", () => { for (let i = 0; i < 5; i++) L.tone({ t: [0, 0.05, 0.13, 0.17, 0.30][i], f: 100, type: "sawtooth", dur: i === 4 ? 0.5 : 0.03, vol: i === 4 ? 0.07 : 0.11, lp: 1500, rel: i === 4 ? 0.4 : 0.02 }); });
    SFX.register("coTrack", () => { [660, 880, 1320].forEach((f, i) => L.tone({ t: i * 0.05, f, type: "sine", dur: 0.12, vol: 0.05, rel: 0.2 })); L.tone({ f: 180, f2: 520, type: "sawtooth", dur: 0.5, vol: 0.035, lp: 1200, rel: 0.15 }); });
    SFX.register("coThunder", () => { L.noise({ dur: 0.07, vol: 0.20, type: "highpass", f: 2600, a: 0.001, rel: 0.05 }); L.noise({ t: 0.09, dur: 1.7, vol: 0.26, type: "lowpass", f: 420, f2: 70, a: 0.03, rel: 1.4 }); L.tone({ t: 0.10, f: 62, f2: 34, type: "sine", dur: 1.0, vol: 0.22, rel: 0.9 }); });
    SFX.register("coEyes", () => { [392, 587, 784, 1175].forEach((f, i) => L.tone({ t: i * 0.07, f, type: "square", dur: 0.05, vol: 0.028, lp: 2600, rel: 0.08 })); });
    SFX.register("coBall", (hard = 0.5) => { L.tone({ f: 980 + hard * 180, f2: 620, type: "triangle", dur: 0.055, vol: 0.10 + hard * 0.09, rel: 0.045 }); L.noise({ dur: 0.02, vol: 0.05, type: "bandpass", f: 2600, q: 2, rel: 0.02 }); });
    SFX.register("coMiss", () => { L.tone({ f: 330, f2: 196, type: "square", dur: 0.22, vol: 0.05, lp: 1400, rel: 0.12 }); });
    SFX.register("coWin", () => { [523, 659, 784, 1047, 1319].forEach((f, i) => L.tone({ t: i * 0.08, f, type: "square", dur: 0.09, vol: 0.05, lp: 3000, rel: 0.16 })); });
    SFX.register("coChest", () => { L.noise({ dur: 0.42, vol: 0.06, type: "bandpass", f: 500, f2: 1700, q: 1.4, a: 0.05, rel: 0.2 }); L.tone({ t: 0.38, f: 130, f2: 74, type: "sine", dur: 0.1, vol: 0.16, rel: 0.1 }); });
    SFX.register("coFold", () => { for (let i = 0; i < 3; i++) L.noise({ t: i * 0.14, dur: 0.10, vol: 0.07, type: "highpass", f: 2400 + i * 500, a: 0.02, rel: 0.05 }); });
    SFX.register("coJet", () => { L.noise({ dur: 1.5, vol: 0.24, type: "lowpass", f: 260, f2: 1500, q: 0.6, a: 0.10, rel: 0.9 }); L.tone({ f: 70, f2: 210, type: "sawtooth", dur: 1.1, vol: 0.06, lp: 700, a: 0.08, rel: 0.6 }); });
    // a syllable: the consonant is a short noise or a hum, the vowel is a buzz with two bright bands
    SFX.register("coSay", (s = "ka", t0 = 0) => { const vow = s.endsWith("i") ? [300, 2500] : [820, 1250], c = s[0], t = t0; if (c === "k" || c === "t") L.noise({ t, dur: 0.03, vol: 0.10, type: "bandpass", f: c === "k" ? 1900 : 4200, q: 1.4, a: 0.001, rel: 0.02 }); else L.tone({ t, f: 118, type: "sine", dur: 0.06, vol: 0.14, a: 0.01, rel: 0.03 }); for (const [i, f] of vow.entries()) for (const h of [0, 1]) L.tone({ t: t + 0.045, f: f * (h ? 1.06 : 1), f2: f * (h ? 1.02 : 0.97), type: "square", dur: 0.20, vol: i ? 0.016 : 0.030, lp: f * 1.6, a: 0.015, rel: 0.10 }); L.tone({ t: t + 0.04, f: 150, f2: 128, type: "sawtooth", dur: 0.22, vol: 0.085, lp: vow[0] * 1.5, a: 0.02, rel: 0.10 }); });
  }
  return { set: (s) => { if (A) A.set(s); }, play: (n, ...x) => SFX.play(n, ...x) };
}
