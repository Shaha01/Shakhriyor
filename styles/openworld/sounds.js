/* ==========================================================
   OPEN WORLD: sounds. Everything is synthesised: the hum of the town, crickets, rain, the engine by its real speed.
   Nothing plays before a click, the switch is shared by all styles.
   ========================================================== */
(function () {
  "use strict";
  const SFX = window.KIT.sfx, L = SFX.lib, stub = () => {}, api = (window.OWSOUND = { engine: stub, night: stub, rain: stub });
  if (!L || !SFX.register) return;
  const want = { night: 0, rain: 0 };

  SFX.ambient((ctx, out) => {
    const T0 = ctx.currentTime, all = [], node = (n) => (all.push(n), n), gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const bus = gain(0, out); bus.gain.linearRampToValueAtTime(0.85, T0 + 1.2);
    const hiss = (type, f, q, v) => { const s = node(ctx.createBufferSource()), b = ctx.createBiquadFilter(), g = gain(v, bus); s.buffer = L.noiseBuffer(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g); s.start(T0); return { g: g.gain, f: b.frequency }; };
    const osc = (type, f, to) => { const o = node(ctx.createOscillator()); o.type = type; o.frequency.value = f; o.connect(to); o.start(T0); return o; };
    const town = hiss("lowpass", 260, 0.4, 0.05), rain = hiss("highpass", 2400, 0.3, 0), wind = hiss("bandpass", 620, 0.6, 0);
    // crickets: a high tone cut into short chirps
    const cg = gain(0, bus), chop = gain(0, cg), beat = gain(0.5, chop.gain), slow = gain(0.5, cg.gain); osc("sine", 4300, chop); osc("sine", 4380, chop); osc("square", 17, beat); osc("square", 0.7, slow); slow.gain.value = 0;
    // the engine: two saws a little apart, an octave below and a soft filter that opens with the pedal
    const eg = gain(0, bus), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220; lp.Q.value = 1.1; lp.connect(eg); const o = [[1, osc("sawtooth", 46, gain(0.32, lp))], [1.008, osc("sawtooth", 46, gain(0.28, lp))], [0.5, osc("triangle", 23, gain(0.6, lp))]];
    const to = (p, v, k = 0.08) => p.setTargetAtTime(v, ctx.currentTime, k); let gear = 0;
    api.engine = (v, gas) => {
      const a = Math.min(Math.abs(v), 90), steps = [0, 9, 18, 29, 41, 200]; if (a > steps[gear + 1]) gear++; else if (gear && a < steps[gear] - 2) gear--; const r = Math.min(1, (a - steps[gear]) / (Math.min(steps[gear + 1], 56) - steps[gear])), f = 44 + (gear ? 18 : 0) + Math.max(0, r) * 62 + gear * 3;
      o.forEach(([m, n]) => to(n.frequency, f * m, 0.05)); to(lp.frequency, 190 + a * 9 + Math.max(0, gas) * 420, 0.1); to(eg.gain, a < 0.3 && !gas ? 0.028 : 0.05 + Math.max(0, gas) * 0.035 + Math.min(a, 50) * 0.0006); to(wind.g, Math.min(a / 60, 1) ** 2 * 0.09); to(wind.f, 380 + a * 12);
    };
    api.night = (k) => { if (want.night === k) return; want.night = k; to(slow.gain, 0.0035 * k, 0.8); to(cg.gain, 0.0035 * k, 0.8); };
    api.rain = (k) => { if (Math.abs(want.rain - k) < 0.02) return; want.rain = k; to(rain.g, 0.055 * k, 0.4); };
    const n = want.night, w = want.rain; want.night = want.rain = -1; api.night(n); api.rain(w);
    return { stop() { api.engine = api.night = api.rain = stub; all.forEach((x) => { try { x.stop(); } catch (e) { /* already stopped */ } }); } };
  });

  const { tone, noise } = L, KANA = [523.25, 587.33, 783.99, 880];
  SFX.register("ow-star", () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ t: i * 0.075, f, type: "triangle", dur: 0.34, vol: 0.13, rel: 0.3 })));
  SFX.register("ow-kana", (i = 0) => { tone({ f: KANA[i], type: "sine", dur: 1.1, vol: 0.16, rel: 1 }); tone({ f: KANA[i] * 2.01, type: "sine", dur: 0.6, vol: 0.05, rel: 0.55 }); });
  SFX.register("ow-word", () => KANA.forEach((f, i) => tone({ t: 0.12 + i * 0.13, f, type: "sine", dur: 0.9, vol: 0.12, rel: 0.8 })));
  SFX.register("ow-map", () => { noise({ dur: 0.16, vol: 0.09, type: "bandpass", f: 1500, f2: 3600, q: 0.7 }); noise({ t: 0.09, dur: 0.12, vol: 0.06, type: "bandpass", f: 2600, f2: 1300, q: 0.7 }); });
  SFX.register("ow-hit", (k = 0.5) => { noise({ dur: 0.2, vol: 0.1 + 0.22 * k, type: "lowpass", f: 900, f2: 160, q: 0.6 }); tone({ f: 96, f2: 40, type: "sine", dur: 0.22, vol: 0.12 + 0.2 * k }); });
  SFX.register("ow-door", () => { noise({ dur: 0.09, vol: 0.18, type: "lowpass", f: 700, f2: 180, q: 0.8 }); tone({ f: 120, f2: 58, type: "sine", dur: 0.14, vol: 0.18 }); tone({ t: 0.2, f: 60, f2: 118, type: "sawtooth", dur: 0.5, vol: 0.05, rel: 0.3 }); });
  SFX.register("ow-lamp", () => tone({ f: 1240, f2: 980, type: "sine", dur: 0.09, vol: 0.05 }));
})();
