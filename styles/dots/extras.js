/* ==========================================================
   Dots: two small helpers used by main.js.
   DotsCursor  a pointer made of dots (mouse only): a core with a ring that trails behind;
               wider over buttons, a word over a project, a brush over the kana
   DotsAir     quiet background chords, off until the visitor asks; level() is the breath, 0..1
   ========================================================== */
window.DotsCursor = function (o) {
  "use strict";
  const S = 220, n = 18, cv = document.createElement("canvas"), tag = document.createElement("b"), root = document.documentElement, g = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = S * dpr; cv.className = "cur"; tag.className = "cur-tag"; cv.setAttribute("aria-hidden", "true"); tag.setAttribute("aria-hidden", "true"); document.body.append(cv, tag);
  const dots = Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, pull: 14 + (i * 7 % n) / n * 16, a: i / n * Math.PI * 2 })); // x, y: the centre as this dot sees it, late by its own amount
  const LOOK = { none: [0, 0, 0], plain: [13, 1.5, 3.6], link: [25, 2.1, 2.4], open: [54, 2.4, 0], brush: [34, 2.6, 4.2] }; // ring radius, dot size, core size
  let x = 0, y = 0, look = "none", R = 0, d = 0, core = 0, t = 0, seen = false, down = 0;
  const kind = (el) => !el || !el.closest ? "plain" : el.closest("input,textarea") ? "none" : el.closest(".shot.is-pic a") ? "open" : el.closest("a,button,label") ? "link" : el.closest(".kana") ? "brush" : "plain";
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") { hide(); return; }
    if (!seen) { dots.forEach((p) => { p.x = e.clientX; p.y = e.clientY; }); seen = true; root.classList.add("cur-on"); }
    x = e.clientX; y = e.clientY; look = kind(e.target); tag.classList.toggle("is-on", look === "open");
  }, { passive: true });
  addEventListener("pointerdown", () => { down = 1; }); addEventListener("pointerup", () => { down = 0; });
  // after a scroll another element may be under a resting pointer
  addEventListener("scroll", () => { if (seen) { look = kind(document.elementFromPoint(x, y)); tag.classList.toggle("is-on", look === "open"); } }, { passive: true });
  const hide = () => { seen = false; look = "none"; tag.classList.remove("is-on"); root.classList.remove("cur-on"); };
  root.addEventListener("pointerleave", hide);
  return {
    word(s) { tag.textContent = s; },
    frame(dt) {
      if (!seen && core < .05) { cv.style.opacity = 0; return; } cv.style.opacity = 1;
      const want = look === "brush" && o.brush ? [o.brush(), LOOK.brush[1], LOOK.brush[2]] : LOOK[look], k = 1 - Math.exp(-12 * dt); t += dt * (look === "brush" ? 2.4 : look === "plain" ? .9 : 1.5);
      R += (want[0] * (down ? .72 : 1) - R) * k; d += (want[1] - d) * k; core += (want[2] - core) * k;
      cv.style.transform = `translate(${x - S / 2}px,${y - S / 2}px)`; tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); g.fillStyle = "#fff";
      for (const p of dots) {
        const a = p.a + t, f = 1 - Math.exp(-p.pull * dt); p.x += (x - p.x) * f; p.y += (y - p.y) * f;
        g.beginPath(); g.arc(p.x - x + S / 2 + Math.cos(a) * R, p.y - y + S / 2 + Math.sin(a) * R, Math.max(0, d), 0, 7); g.fill();
      }
      if (core > .1) { g.beginPath(); g.arc(S / 2, S / 2, core, 0, 7); g.fill(); }
    },
  };
};

window.DotsAir = function () {
  "use strict";
  const AC = window.AudioContext || window.webkitAudioContext, CHORDS = [[110, 164.81, 246.94, 329.63], [98, 146.83, 220, 329.63], [87.31, 130.81, 220, 293.66], [98, 146.83, 246.94, 293.66]];
  let ctx = null, out = null, voices = [], on = false, t = 0, step = -1, lvl = 0;
  function make() {
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620; lp.Q.value = .4; out.connect(lp).connect(ctx.destination);
    voices = CHORDS[0].map((f, i) => { const v = ctx.createGain(); v.gain.value = [.5, .34, .22, .14][i]; v.connect(out); return [-3, 3].map((c) => { const q = ctx.createOscillator(); q.type = i < 2 ? "triangle" : "sine"; q.frequency.value = f; q.detune.value = c * (i + 1); q.connect(v); q.start(); return q; }); });
  }
  document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
  return {
    supported: !!AC,
    isOn: () => on,
    toggle() { if (!AC) return false; if (!ctx) make(); on = !on; if (on) { ctx.resume(); t = 0; } return on; },
    // one breath lasts seven seconds; sound and dots share it
    level(dt) {
      t += dt; const want = on ? .5 - .5 * Math.cos(t / 7 * Math.PI * 2) : 0; lvl += (want - lvl) * (1 - Math.exp(-4 * dt));
      if (ctx && ctx.state === "running") {
        out.gain.setTargetAtTime(on ? .035 + .075 * lvl : 0, ctx.currentTime, .25);
        const s = Math.floor(t / 14) % CHORDS.length; if (on && s !== step) { step = s; voices.forEach((v, i) => v.forEach((q) => q.frequency.setTargetAtTime(CHORDS[s][i], ctx.currentTime, 1.4))); }
      }
      return lvl;
    },
  };
};
