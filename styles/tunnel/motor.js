/* ==========================================================
   TUNNEL · motor
   The engine sound: four oscillators that follow the real speed and gear, wind, rain, the hall. Nothing is recorded.
   ========================================================== */
(function () {
  "use strict";
  const TN = window.TN, SFX = window.KIT.sfx, { clamp, smooth } = TN.m; let A = null;

  SFX.ambient && SFX.ambient((ctx, out) => {
    const T = ctx.currentTime, bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(out); const all = [];
    const osc = (type, lvl, to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = 40; g.gain.value = lvl; o.connect(g).connect(to); o.start(T); all.push(o); return o; };
    const src = SFX.lib.noiseBuffer(), hiss = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = src; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(bus); s.start(T); all.push(s); return { b, g }; };
    const lp = ctx.createBiquadFilter(), eg = ctx.createGain(), sh = ctx.createWaveShaper(), curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 2.6); } sh.curve = curve; lp.type = "lowpass"; lp.frequency.value = 300; lp.Q.value = 1.4; eg.gain.value = 0; sh.connect(lp).connect(eg).connect(bus);
    // a turbine more than a racing car: a soft fifth above the root and a whistle on top
    const o = [[1, osc("sawtooth", 0.30, sh)], [1.006, osc("sawtooth", 0.26, sh)], [0.5, osc("sine", 0.55, sh)], [1.5, osc("triangle", 0.22, sh)]], wg = ctx.createGain(), wh = ctx.createOscillator(); wh.type = "sine"; wh.frequency.value = 500; wg.gain.value = 0; wh.connect(wg).connect(bus); wh.start(T); all.push(wh);
    const wind = hiss("bandpass", 500, 0.7), rain = hiss("highpass", 2600, 0.5), room = hiss("lowpass", 130, 0.8);
    A = { set(st) { const t = ctx.currentTime, k = 0.06, v = Math.min(120, Math.abs(st.v)), s = clamp(v / 96), f = 44 + st.rpm * 104 + st.gear * 5, slow = 0.55 + 0.45 * st.slow, p = (a, x, q = k) => a.setTargetAtTime(x, t, q); o.forEach(([m, n]) => p(n.frequency, f * m * slow)); p(lp.frequency, 190 + st.rpm * 900 + s * 1500 + (st.gas ? 500 : 0)); p(eg.gain, 0.02 + smooth(0.5, 30, v) * 0.15 + (st.gas ? 0.05 : 0)); p(wh.frequency, 420 + v * 17); p(wg.gain, smooth(20, 90, v) * 0.012); p(wind.g.gain, s * s * 0.34); p(wind.b.frequency, 260 + v * 14); p(rain.g.gain, st.rain * 0.05 * st.slow, 0.3); p(room.g.gain, 0.06 + st.out * 0.10, 0.4); } };
    return { stop() { A = null; all.forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } }); } };
  });
  const L = SFX.lib || {};
  if (SFX.register) {
    SFX.register("tnShift", () => { L.noise({ dur: 0.07, vol: 0.07, type: "bandpass", f: 900, f2: 300, q: 1.2 }); L.tone({ f: 130, f2: 62, type: "sine", dur: 0.12, vol: 0.14 }); });
    SFX.register("tnGate", () => { L.noise({ dur: 0.75, vol: 0.2, type: "bandpass", f: 260, f2: 2400, q: 0.8, a: 0.12, rel: 0.5 }); L.tone({ f: 92, f2: 46, type: "sine", dur: 0.7, vol: 0.26, a: 0.02, rel: 0.5 }); });
    SFX.register("tnTick", (pan = 0) => { L.tone({ f: 1080, f2: 620, type: "triangle", dur: 0.06, vol: 0.13, rel: 0.05, pan }); });
    SFX.register("tnThunder", () => { L.noise({ dur: 2.8, vol: 0.32, type: "lowpass", f: 240, f2: 60, q: 0.6, a: 0.06, rel: 2.3 }); L.noise({ t: 0.35, dur: 1.9, vol: 0.18, type: "lowpass", f: 160, f2: 50, q: 0.6, a: 0.2, rel: 1.4 }); });
    SFX.register("tnLamp", () => { L.tone({ f: 740, type: "sine", dur: 0.1, vol: 0.07, rel: 0.07 }); });
    SFX.register("tnBell", () => { [523, 1046, 1571].forEach((f, i) => L.tone({ f, type: "sine", dur: 2.2 - i * 0.5, vol: 0.09 / (i + 1), a: 0.004, rel: 1.9 })); });
  }
  TN.motor = { set: (st) => { if (A) A.set(st); } };
})();
