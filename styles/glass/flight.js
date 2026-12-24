/* ==========================================================
   НАСКВОЗЬ · flight
   Scrolling does not move the page, it moves the camera. Every section is a "stop": a wall at its own depth.
   Between two stops the first wall opens (the drop burns a hole into it, or its two slabs slide apart) and you fly through.
     pos    where the camera is, in stops: 2 = standing in front of the third one, 2.4 = on the way to the fourth
     track  an empty tall block that gives the page its scroll length
   Ordinary HTML of a section lies on its wall, so in flight it is only scaled around the point the camera looks at.
   ========================================================== */
(function () {
  "use strict";
  const { clamp, mix, smooth } = window.GLASS.util;
  const GAP = 2.2, TRAVEL = 1.15;                                                                      // way between two walls in reading distances; scrolling it takes, in screens
  const glide = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2, back = (e) => e < 0.5 ? Math.cbrt(e / 4) : 1 - Math.cbrt(2 * (1 - e)) / 2; // how the way is spread over the scroll, and the inverse
  const calm = (k) => 0.5 - Math.cos(Math.PI * k) / 2;

  /* marks: a long stop has that many places of its own to stand at */
  /* way: how much longer the scroll to the next stop is; raw: the parts of this section move by themselves; dim(): how much of its text is left */
  /* stop: { id, el, parts: [elements that slide with the slabs], wall, dwell, door: {x, y}, open(o, t) }   o: how far it is open, t: how far you have flown on from it */
  window.GLASS.createFlight = function (E, track, on) {
    const S = E.S, stops = [];
    let pos = 0, goal = 0, here = -1, last = 0, dir = 1, idle = 9, held = false, ride = null, express = null, set = null, awake = false, frozen = false, pinned = false, speed = 0, part = 0, push = null; // push: where the last movement of the hand began, if you were standing. part: how far you are inside a long stop

    const n = () => stops.length, way = () => GAP * S.camZ;
    const yAt = (p, from) => { const i = clamp(Math.floor(p), 0, n() - 1), t = p - i, s = stops[i]; return t > 0 && s.len ? s.y1 + t * s.len : from > i ? s.y1 : i ? s.y0 + 2 : 0; }; // from: the stop you are coming from
    const posAt = (y) => { for (let i = 0; i < n(); i++) { const s = stops[i]; if (y <= s.y1 || i === n() - 1) return i; if (y < s.y1 + s.len) return i + (y - s.y1) / s.len; } return 0; };
    const index = (id) => typeof id === "number" ? id : stops.findIndex((s) => s.id === id || (s.alias || []).includes(id));

    function measure() { let y = 0; stops.forEach((s, i) => { s.i = i; s.y0 = y; y += (s.dwell || 0.34) * S.H; s.y1 = y; s.len = i < n() - 1 ? TRAVEL * S.H * (s.way || 1) : 0; y += s.len; }); track.style.height = Math.round(y + S.H) + "px"; }
    const put = (y) => { scrollTo(0, y); last = scrollY; set = last; };
    function place(p, r) { pos = goal = p; ride = express = push = null; const s = r && stops[p]; put(s ? s.y0 + r * (s.y1 - s.y0) : yAt(p)); } // jump without a flight; r: how far inside a long stop
    function sync() { const i = Math.floor(pos), s = stops[i]; put(pos === i && part > 0.01 ? s.y0 + part * (s.y1 - s.y0) : yAt(pos)); }
    const within = (s) => { const i = Math.floor(goal); return i < s.i ? 0 : i > s.i || goal > i ? 1 : clamp((last - s.y0) / Math.max(1, s.y1 - s.y0)); }; // 0 = just arrived at a stop, 1 = about to leave it
    const settle = (s, k) => { s.snap = k; }; // where a long stop would like to stand still (null = it is fine as it is)

    /* menu links: straight through everything that stands in between */
    function go(id, quick) {
      const to = index(id); if (to < 0) return false; ride = null; const a = whole(pos), b = to; if (Math.abs(a - b) < 0.002) { put(yAt(to)); return true; }
      if (quick || !awake) { place(to); return true; }
      express = { a, b, t: 0, T: Math.min(3.6, 1.15 + 0.42 * Math.max(0, Math.abs(b - a) - 0.5)) }; return true;
    }
    const whole = (p) => { const i = Math.floor(p); return i + glide(p - i); }; // way flown, in gaps
    function free() { if (express) { express = null; goal = pos; sync(); } ride = null; } // the visitor takes over

    /* a small push on the spot is enough: one notch, one key, one flick, and you are on the way to the next scene (or to the next mark of a long stop) */
    function kick(s, d) {
      if (Math.abs(d) < 28) return; const f = d > 0 ? 1 : -1, i = s.i, L = s.y1 - s.y0, m = s.marks ? Math.round((push.y - s.y0) / L * (s.marks - 1)) + f : -1;
      if (m >= 0 && m < s.marks) { const b = s.y0 + L * m / (s.marks - 1); if ((b - last) * f > 0) ride = { a: last, b, t: 0, T: 0.7 }; return; }
      if (i + f >= 0 && i + f < n()) ride = { a: f > 0 ? s.y1 : s.y0, b: f > 0 ? yAt(i + 1) : yAt(i - 1, i), t: 0, T: 1.4 * (stops[f > 0 ? i : i - 1].way || 1) };
    }
    function drive(dt) {
      if (frozen) { if (Math.abs(scrollY - last) > 0.5) scrollTo(0, last); return; } if (pinned) return; const y = scrollY; if (set != null && Math.abs(y - set) > 3 && (ride || express)) { ride = express = null; } set = null; // somebody is pulling the scrollbar
      const moved = Math.abs(y - last) > 0.5; if (moved && !ride && !express) { if (idle > 0.25) push = goal % 1 ? null : { y: last, at: goal }; dir = y > last ? 1 : -1; idle = 0; } else idle += dt; last = y;
      const was = pos;
      if (express) {
        const x = express; x.t += dt; const k = clamp(x.t / x.T), f = mix(x.a, x.b, k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)), i = Math.min(Math.floor(f + 1e-6), n() - 1); pos = goal = Math.min(i + back(clamp(f - i)), n() - 1);
        if (k >= 1) { pos = goal = x.b; express = null; put(yAt(pos, x.a)); } else put(yAt(pos));
      } else {
        if (ride) { ride.t += dt; const k = clamp(ride.t / ride.T); put(mix(ride.a, ride.b, calm(k))); if (k >= 1) ride = null; }
        goal = awake ? posAt(last) : Math.min(posAt(last), 0); const t = goal - Math.floor(goal);
        if (!ride && t > 0 && idle > 0.2 && !held && awake) { // nobody scrolls and the camera hangs between two walls: it glides on by itself
          const i = Math.floor(goal), by = push && Math.abs(last - push.y) > 28 ? last - push.y : 0, fwd = by ? by > 0 : dir > 0 ? t > 0.06 : t > 0.94, b = fwd ? yAt(i + 1) : yAt(i, i + 1), s = Math.abs(b - last) / stops[i].len; ride = { a: last, b, t: 0, T: (0.4 + 1.0 * s) * (stops[i].way || 1) };
        }
        if (push && !t && idle > 0.07 && !held && awake) { if (!ride && push.at === goal) kick(stops[goal], last - push.y); push = null; }
        { const s = stops[Math.floor(goal)]; if (!t && s.snap != null && !ride && idle > 0.38 && !held && awake) { const b = s.y0 + s.snap * (s.y1 - s.y0); if (Math.abs(b - last) > 2) ride = { a: last, b, t: 0, T: 0.55 }; } }
        part = t ? 0 : within(stops[Math.floor(goal)]); const d = goal - pos; pos = Math.abs(d) < 0.0006 ? goal : pos + d * (1 - Math.exp(-dt * 8));
      }
      speed += ((pos - was) / dt - speed) * (1 - Math.exp(-dt * 10));
    }

    function step(dt) {
      drive(dt); const i = Math.min(Math.floor(pos), n() - 1), Z = S.camZ, t0 = pos - i, e0 = glide(t0), t = e0 * way() < 0.4 ? 0 : t0, e = t ? e0 : 0; // the last fraction of a pixel is not worth a blurred text
      state.i = i; state.t = t; state.fly = S.fly = (i + e) * way(); state.near = t > 0.5 ? i + 1 : i; state.rest = !t; state.speed = speed; S.hall = i > 0 || t > 0;
      stops.forEach((s, j) => {
        const w = s.wall; w.h = Z + j * way() - S.fly; w.on = j >= i && (j === i || (S.hall && j <= i + 2)); if (!w.on) return;
        const through = express && j !== index(Math.round(express.b)) && j !== Math.floor(express.a); // on a long way nothing closes in front of you
        s.open(j === i ? smooth(0, 0.34, t) : through ? 1 : j === i + 1 ? 1 - smooth(0.60, 1, t) : 1, j === i ? t : 0);
      });
      const at = Math.round(pos); if (state.rest && here !== i) { const old = here; here = i; on && on("arrive", i, old); } else if (!state.rest && here >= 0) { const old = here; here = -1; on && on("leave", old, dir); }
      const fast = t > 0.12 && t < 0.90; if (state.fast !== fast) { state.fast = fast; document.documentElement.classList.toggle("is-flying", fast); }
      if (state.at !== at) { state.at = at; on && on("turn", at); }
      return state;
    }
    const state = { i: 0, t: 0, near: 0, at: -1, rest: true, fly: 0, speed: 0 };

    /* the eye swings into the opening before it gets there. c: where it would be otherwise */
    function aim(c) { const t = state.t, s = stops[state.i]; if (!t) return c; const w = smooth(0, 0.24, t) * (1 - smooth(0.66, 1, t)); return { x: mix(c.x, s.door.x + (c.x - S.W / 2) * 0.22, w), y: mix(c.y, s.door.y + (c.y - S.H / 2) * 0.22, w) }; }

    /* HTML of the sections: lies on the walls, fades in the haze and right in front of the eye */
    function dress() {
      stops.forEach((s, j) => {
        const w = s.wall, r = w.h / S.camZ, v = (s.dim ? s.dim() : 1) * (!w.on || r <= 0.2 ? 0 : j === state.i && state.rest ? 1 : smooth(0.32, 0.60, r) * (1 - smooth(1.7, 2.3, r))), st = s.el.style, now = v <= 0.01 ? 0 : v; // text on the wall
        if (s.v !== now) { s.v = now; st.opacity = now === 1 ? "1" : now.toFixed(3); }
        const live = j === state.i && state.rest && awake; if (s.live !== live) { s.live = live; s.el.classList.toggle("is-here", live); }
        if (!now) { if (s.m) { s.m = ""; st.transform = ""; st.willChange = ""; } return; }
        if (s.raw) return; const k = 1 / r, m = Math.abs(k - 1) < 1e-5 ? "" : `matrix(${k.toFixed(5)},0,0,${k.toFixed(5)},${(S.camX * (1 - k)).toFixed(2)},${(S.camY * (1 - k)).toFixed(2)})`; if (s.m !== m) { if (!s.m) st.willChange = "transform"; if (!m) st.willChange = ""; s.m = m; st.transform = m; }
        (s.parts || []).forEach((p, q) => { const [x, y] = w.sh[q], c = Math.abs(x) + Math.abs(y) < 0.05 ? "" : `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; if (p.shift !== c) { p.shift = c; p.style.transform = c; } });
      });
    }
    const undress = () => stops.forEach((s) => { s.m = ""; s.v = null; s.el.style.transform = s.el.style.opacity = s.el.style.willChange = ""; (s.parts || []).forEach((p) => { p.shift = ""; p.style.transform = ""; }); }); // back to the plain layout, for measuring

    /* ---------- input ---------- */
    addEventListener("wheel", free, { passive: true }); addEventListener("touchstart", () => { held = true; free(); }, { passive: true }); ["touchend", "touchcancel"].forEach((k) => addEventListener(k, () => { held = false; idle = 0; }, { passive: true }));
    addEventListener("keydown", (e) => { if (/^(Arrow|Page|Home|End| $)/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) free(); });
    document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return; const id = a.getAttribute("href").slice(1), i = index(id || "top"); if (i < 0 || !awake) return; e.preventDefault(); if (id) history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id); go(i); });
    addEventListener("hashchange", () => { const i = index(location.hash.slice(1)); if (i >= 0) go(i); });
    document.addEventListener("focusin", (e) => { const i = stops.findIndex((s) => s.el.contains(e.target)); if (i >= 0 && awake && i !== state.at && e.target.matches(":focus-visible")) { scrollTo(0, last); go(i); } }); // the keyboard leads the camera

    return { stops, state, add(s) { stops.push(s); return s; }, clear() { stops.length = 0; }, measure, step, aim, dress, undress, go, place, sync, index, within, settle, get pos() { return pos; }, get awake() { return awake; }, set awake(v) { awake = v; }, set frozen(v) { frozen = v; if (v) ride = express = push = null; }, get pinned() { return pinned; }, set pinned(v) { if (pinned === v) return; pinned = v; ride = express = push = null; if (!v) put(last); } };
  };
})();
