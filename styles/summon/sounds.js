/* ==========================================================
   SUMMON: sounds. A line sings like a glass under a wet finger, tiles click, a frame drum strikes when the circle closes.
   Everything is synthesised, nothing plays before a click, the switch is shared by all styles.
   ========================================================== */
(function () {
  "use strict";
  const SFX = window.KIT.sfx, L = SFX.lib, stub = () => {}, api = (window.SMSOUND = { line: stub, dark: stub });
  if (!L || !SFX.register) return;
  const SCALE = [293.66, 329.63, 349.23, 440, 493.88, 587.33, 659.25, 698.46, 880, 987.77, 1174.66]; let dark = 0;

  SFX.ambient((ctx, out) => {
    const T0 = ctx.currentTime, all = [], node = (n) => (all.push(n), n), gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, bus = gain(0, out); bus.gain.linearRampToValueAtTime(0.9, T0 + 1.5);
    const osc = (type, f, to) => { const o = node(ctx.createOscillator()); o.type = type; o.frequency.value = f; o.connect(to); o.start(T0); return o; }, to = (p, v, k = 0.08) => p.setTargetAtTime(v, ctx.currentTime, k);
    const wind = node(ctx.createBufferSource()), wf = ctx.createBiquadFilter(), wg = gain(0.022, bus); wind.buffer = L.noiseBuffer(); wind.loop = true; wf.type = "bandpass"; wf.frequency.value = 420; wf.Q.value = 0.5; wind.connect(wf).connect(wg); wind.start(T0); const sway = gain(140, wf.frequency); osc("sine", 0.09, sway);
    // the singing line: two sines, a fifth above and a slow tremble
    const lg = gain(0, bus), a = osc("sine", 440, gain(0.6, lg)), b = osc("sine", 660, gain(0.22, lg)), c = osc("triangle", 880, gain(0.10, lg)), tr = gain(5, a.frequency); osc("sine", 5.2, tr);
    api.line = (r, v) => { const k = Math.max(0, Math.min(1, 1 - r)) * (SCALE.length - 1), f = SCALE[Math.round(k)]; if (v > 0) { to(a.frequency, f, 0.05); to(b.frequency, f * 1.5, 0.05); to(c.frequency, f * 2.003, 0.05); } to(lg.gain, Math.min(v, 1) * 0.12, v > 0 ? 0.05 : 0.25); };
    // the eclipse: a low chord and voices
    const dg = gain(0, bus), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 300; lp.Q.value = 0.8; lp.connect(dg); for (const [f, v] of [[73.42, 0.5], [110, 0.3], [146.83, 0.3], [174.61, 0.2], [220.4, 0.16], [293.9, 0.08]]) { osc("sawtooth", f * 0.998, gain(v * 0.5, lp)); osc("sawtooth", f * 1.003, gain(v * 0.5, lp)); }
    api.dark = (k) => { if (Math.abs(k - dark) < 0.02 && k > 0) return; if (k === dark) return; dark = k; to(dg.gain, 0.15 * k, 0.12); to(lp.frequency, 200 + 1300 * k, 0.2); to(wg.gain, 0.022 * (1 - k * 0.8), 0.2); }; dark = 0;
    return { stop() { api.line = api.dark = stub; all.forEach((x) => { try { x.stop(); } catch (e) { /* already stopped */ } }); } };
  });

  const { tone, noise } = L, pick = (i) => SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length];
  const dum = (t, v) => { tone({ t, f: 118, f2: 62, type: "sine", dur: 0.42, vol: 0.42 * v, rel: 0.36 }); noise({ t, dur: 0.05, vol: 0.14 * v, type: "lowpass", f: 900, q: 0.7 }); }, tak = (t, v) => { noise({ t, dur: 0.06, vol: 0.16 * v, type: "bandpass", f: 2300, q: 1.6 }); tone({ t, f: 420, f2: 300, type: "triangle", dur: 0.06, vol: 0.09 * v }); };
  SFX.register("sm-tile", (i = 0) => { tone({ f: pick(i) * 4, type: "sine", dur: 0.09, vol: 0.022, rel: 0.08 }); noise({ dur: 0.02, vol: 0.03, type: "bandpass", f: 5200, q: 2.5, rel: 0.015 }); });
  SFX.register("sm-close", () => { dum(0, 1); tak(0.16, 0.8); tak(0.27, 0.8); dum(0.38, 1); tone({ f: 1174.66, type: "sine", dur: 1.3, vol: 0.09, rel: 1.2 }); tone({ f: 1760, type: "sine", dur: 0.9, vol: 0.04, rel: 0.85 }); });
  SFX.register("sm-rise", () => { for (let i = 0; i < 12; i++) tone({ t: i * 0.07, f: pick(i) * 2, type: "sine", dur: 0.16, vol: 0.035, rel: 0.14 }); noise({ dur: 1.1, vol: 0.10, type: "bandpass", f: 300, f2: 2600, q: 0.8, a: 0.5, rel: 0.4 }); });
  SFX.register("sm-dawn", () => { dum(0, 1.1); [293.66, 440, 587.33, 880].forEach((f, i) => tone({ t: i * 0.045, f, type: "triangle", dur: 1.3, vol: 0.10, rel: 1.15 })); noise({ dur: 1.2, vol: 0.15, type: "highpass", f: 5200, f2: 2400, q: 0.5, a: 0.02, rel: 1.1 }); });
  SFX.register("sm-card", () => { tak(0, 0.8); tone({ f: 587.33, type: "triangle", dur: 0.3, vol: 0.08, rel: 0.25 }); });
  SFX.register("sm-flip", () => { noise({ dur: 0.22, vol: 0.09, type: "bandpass", f: 900, f2: 3200, q: 0.9, a: 0.05, rel: 0.14 }); tak(0.2, 0.7); });
  SFX.register("sm-star", (i = 0) => tone({ f: [587.33, 659.25, 880, 987.77, 1174.66][i], type: "triangle", dur: 0.3, vol: 0.10, rel: 0.26 }));
  SFX.register("sm-fly", () => { noise({ dur: 0.9, vol: 0.12, type: "bandpass", f: 500, f2: 4200, q: 0.9, a: 0.2, rel: 0.5 }); [440, 587.33, 880, 1174.66].forEach((f, i) => tone({ t: 0.3 + i * 0.08, f, type: "sine", dur: 0.5, vol: 0.08, rel: 0.45 })); });
})();
