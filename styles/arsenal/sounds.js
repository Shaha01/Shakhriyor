/* ARSENAL: sounds, all synthesised: latches, the heavy lid, ticks of the reel, foam and metal. Nothing plays before a click. */
(function () {
  "use strict";
  const SFX = window.KIT.sfx, L = SFX.lib; if (!L || !SFX.register) return; const { tone, noise } = L;
  SFX.register("ar-tick", (v = 1) => { noise({ dur: 0.030, vol: 0.10 + 0.05 * v, type: "bandpass", f: 2300 + v * 700, q: 2.4, rel: 0.022 }); tone({ f: 340, f2: 210, type: "triangle", dur: 0.045, vol: 0.13, rel: 0.035 }); });
  SFX.register("ar-latch", () => { noise({ dur: 0.028, vol: 0.24, type: "bandpass", f: 3400, q: 1.6, rel: 0.02 }); noise({ t: 0.035, dur: 0.07, vol: 0.22, type: "bandpass", f: 1250, q: 1.2, rel: 0.05 }); tone({ t: 0.03, f: 210, f2: 92, type: "triangle", dur: 0.12, vol: 0.24, rel: 0.09 }); });
  SFX.register("ar-lid", () => { noise({ dur: 1.0, vol: 0.075, type: "bandpass", f: 240, f2: 900, q: 0.7, a: 0.25, rel: 0.5 }); tone({ f: 70, f2: 118, type: "sine", dur: 0.7, vol: 0.10, a: 0.12, rel: 0.4 }); noise({ t: 0.02, dur: 0.18, vol: 0.09, type: "highpass", f: 2600, q: 0.6, a: 0.02, rel: 0.12 }); });
  SFX.register("ar-shut", () => { noise({ dur: 0.10, vol: 0.30, type: "lowpass", f: 620, f2: 160, q: 0.8, rel: 0.08 }); tone({ f: 104, f2: 44, type: "sine", dur: 0.26, vol: 0.34, rel: 0.2 }); });
  SFX.register("ar-lift", () => { noise({ dur: 0.26, vol: 0.070, type: "bandpass", f: 700, f2: 2100, q: 0.8, a: 0.05, rel: 0.16 }); [1180, 1770, 2390].forEach((f, i) => tone({ t: 0.05 + i * 0.012, f, type: "sine", dur: 0.7 - i * 0.12, vol: 0.030, rel: 0.6 })); });
  SFX.register("ar-nest", () => { noise({ dur: 0.09, vol: 0.13, type: "lowpass", f: 480, f2: 170, q: 0.8, rel: 0.07 }); tone({ f: 138, f2: 74, type: "sine", dur: 0.12, vol: 0.16, rel: 0.09 }); });
  SFX.register("ar-paint", () => { noise({ dur: 0.85, vol: 0.085, type: "highpass", f: 3600, f2: 5200, q: 0.6, a: 0.05, rel: 0.4 }); noise({ dur: 0.045, vol: 0.10, type: "bandpass", f: 1900, q: 2, rel: 0.03 }); });
  SFX.register("ar-got", () => { SFX.play("ar-lift"); [392, 587.33, 783.99].forEach((f, i) => tone({ t: 0.06 + i * 0.06, f, type: "triangle", dur: 0.5, vol: 0.085, rel: 0.42 })); });
  SFX.register("ar-run", () => { noise({ dur: 0.8, vol: 0.07, type: "bandpass", f: 300, f2: 1300, q: 0.8, a: 0.2, rel: 0.4 }); tone({ f: 55, f2: 130, type: "sawtooth", dur: 0.7, vol: 0.035, lp: 420, a: 0.1, rel: 0.4 }); });
  SFX.register("ar-touch", () => noise({ dur: 0.05, vol: 0.05, type: "lowpass", f: 900, f2: 400, q: 0.7, rel: 0.04 }));
})();
