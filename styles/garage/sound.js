/* ==========================================================
   GARAGE · sounds. Nothing is recorded: the engine is a few oscillators that follow the revs, the tools are noise and tones.
   ========================================================== */
export function makeSound(SFX) {
  const L = SFX.lib || {}, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); let A = null;
  if (SFX.ambient) SFX.ambient((ctx, out) => {
    const T0 = ctx.currentTime, bus = ctx.createGain(), all = []; bus.gain.value = 0.9; bus.connect(out);
    const sh = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), eg = ctx.createGain(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.2) * 0.9 + 0.1 * Math.sin(x * 7); } sh.curve = curve; lp.type = "lowpass"; lp.frequency.value = 300; lp.Q.value = 0.9; body.type = "peaking"; body.frequency.value = 130; body.gain.value = 7; body.Q.value = 1.1; eg.gain.value = 0; sh.connect(lp).connect(body).connect(eg).connect(bus);
    const osc = (type, m, lvl) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = 30 * m; g.gain.value = lvl; o.connect(g).connect(sh); o.start(T0); all.push(o); return [m, o]; };
    const o = [osc("sawtooth", 1, 0.34), osc("sawtooth", 1.503, 0.20), osc("square", 0.5, 0.22), osc("triangle", 2.01, 0.16), osc("sine", 0.25, 0.30)]; // a lumpy V8: halves and fifths under the firing note
    const src = L.noiseBuffer(), hiss = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = src; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(bus); s.start(T0, Math.random()); all.push(s); return { b, g }; };
    const air = hiss("bandpass", 1600, 0.7), rain = hiss("highpass", 2300, 0.4), drops = hiss("bandpass", 900, 0.5), room = hiss("lowpass", 140, 0.6), film = hiss("bandpass", 2600, 1.4), wh = ctx.createOscillator(), wg = ctx.createGain(); wh.type = "sine"; wh.frequency.value = 900; wg.gain.value = 0; wh.connect(wg).connect(bus); wh.start(T0); all.push(wh);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = "square"; lfo.frequency.value = 23; lg.gain.value = 0; lfo.connect(lg).connect(film.g.gain); lfo.start(T0); all.push(lfo);
    A = { set(st) { const t = ctx.currentTime, p = (a, x, q = 0.05) => a.setTargetAtTime(x, t, q), r = clamp(st.rpm / 7000), f = Math.max(14, st.rpm / 60 * 2); o.forEach(([m, n]) => p(n.frequency, f * m, 0.03)); p(lp.frequency, 180 + r * 2600 + st.gas * 900); p(eg.gain, st.on ? 0.10 + r * 0.17 + st.gas * 0.05 : 0, st.on ? 0.06 : 0.12); p(air.g.gain, st.on ? r * r * 0.10 : 0); p(air.b.frequency, 900 + r * 2600); p(wh.frequency, 700 + r * 4200, 0.12); p(wg.gain, st.on ? r * r * 0.010 : 0, 0.15); p(rain.g.gain, st.rain * 0.045, 0.4); p(drops.g.gain, st.rain * 0.035, 0.4); p(room.g.gain, 0.05 + st.day * 0.05, 0.5); p(film.g.gain, st.film * 0.016, 0.3); p(lg.gain, st.film * 0.014, 0.3); } };
    return { stop() { A = null; all.forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } }); } };
  });
  if (SFX.register) {
    SFX.register("gaCrank", () => { for (let i = 0; i < 6; i++) { L.noise({ t: i * 0.125, dur: 0.11, vol: 0.13, type: "bandpass", f: 620 + i * 26, q: 2.2, a: 0.015, rel: 0.06 }); L.tone({ t: i * 0.125, f: 92 + i * 5, f2: 70, type: "sawtooth", dur: 0.11, vol: 0.10, lp: 520, rel: 0.06 }); } });
    SFX.register("gaOff", () => { L.noise({ dur: 0.5, vol: 0.12, type: "lowpass", f: 420, f2: 90, a: 0.01, rel: 0.4 }); L.tone({ f: 62, f2: 28, type: "sine", dur: 0.45, vol: 0.2, rel: 0.35 }); });
    SFX.register("gaWrench", (n = 7) => { for (let i = 0; i < n; i++) { L.noise({ t: i * 0.032, dur: 0.02, vol: 0.075, type: "bandpass", f: 3100 + (i % 2) * 700, q: 5, rel: 0.012 }); } L.tone({ t: n * 0.032, f: 1480, f2: 1300, type: "triangle", dur: 0.10, vol: 0.05, rel: 0.08 }); });
    SFX.register("gaSpray", () => { L.noise({ dur: 1.15, vol: 0.12, type: "bandpass", f: 5200, f2: 2100, q: 0.8, a: 0.05, rel: 0.9 }); L.noise({ dur: 0.9, vol: 0.05, type: "highpass", f: 6500, a: 0.02, rel: 0.7 }); });
    SFX.register("gaClunk", () => { L.tone({ f: 150, f2: 64, type: "sine", dur: 0.14, vol: 0.26, rel: 0.1 }); L.noise({ dur: 0.05, vol: 0.12, type: "lowpass", f: 900, rel: 0.04 }); L.tone({ t: 0.015, f: 720, f2: 610, type: "triangle", dur: 0.06, vol: 0.05, rel: 0.05 }); });
    SFX.register("gaOpen", () => { L.noise({ dur: 0.05, vol: 0.10, type: "bandpass", f: 1500, q: 2, rel: 0.04 }); L.noise({ t: 0.05, dur: 0.32, vol: 0.045, type: "bandpass", f: 700, f2: 1500, q: 1.2, a: 0.05, rel: 0.2 }); });
    SFX.register("gaHop", () => { L.noise({ dur: 0.26, vol: 0.17, type: "bandpass", f: 1500, f2: 520, q: 1.1, a: 0.008, rel: 0.2 }); L.tone({ f: 84, f2: 190, type: "sawtooth", dur: 0.16, vol: 0.12, lp: 700, rel: 0.08 }); });
    SFX.register("gaLand", () => { L.tone({ f: 96, f2: 40, type: "sine", dur: 0.22, vol: 0.32, rel: 0.18 }); L.noise({ dur: 0.10, vol: 0.10, type: "lowpass", f: 600, rel: 0.08 }); });
    SFX.register("gaBall", (hard = 0.5) => { L.tone({ f: 1020 + hard * 160, f2: 640, type: "triangle", dur: 0.055, vol: 0.09 + hard * 0.09, rel: 0.045 }); });
    SFX.register("gaGate", () => { L.tone({ f: 58, f2: 74, type: "sawtooth", dur: 2.0, vol: 0.07, lp: 420, a: 0.12, rel: 0.4 }); L.noise({ dur: 2.0, vol: 0.05, type: "bandpass", f: 480, f2: 900, q: 1.2, a: 0.2, rel: 0.5 }); for (let i = 0; i < 9; i++) L.noise({ t: 0.1 + i * 0.2, dur: 0.03, vol: 0.06, type: "bandpass", f: 1700, q: 3, rel: 0.02 }); });
    SFX.register("gaUnit", (i = 0) => { L.noise({ dur: 0.10, vol: 0.05, type: "bandpass", f: 900 + i * 200, f2: 2200, q: 1.5, a: 0.02, rel: 0.06 }); L.tone({ t: 0.03, f: 520 + i * 90, type: "triangle", dur: 0.09, vol: 0.07, rel: 0.07 }); });
  }
  return { set: (st) => { if (A) A.set(st); }, play: (n, x) => SFX.play(n, x) };
}
