/* ==========================================================
   НАСКВОЗЬ · insides
   What the five projects look like from inside. Each one is the page you see outside, cut into its real layers: the picture
   is woven from the code of the project, every block carries the name it has in the source, and on top of it the thing that
   runs inside is alive: requests, layers of CSS, physics, coordinates, speed.
   Shut, the layers fit together into the flat page and line up with the outside to the pixel. Open, they hang one behind
   another like sheets in a box, and the box turns with the mouse.
   Drawn in page coordinates 1440 x 900, the size the screenshots were taken at. Three signals instead of colours:
     red    the woven code      green  lines and labels      blue   what is moving right now, it glows
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, { clamp, mix, smooth } = G.util, mono = G.mono, D = window.GLASS_DATA, CODE = window.GLASS_CODE, W = 1440, H = 900, TAU = Math.PI * 2;
  const g = (v) => `rgb(0,${v | 0},0)`, hot = (v) => `rgb(0,${v * 0.25 | 0},${v | 0})`;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* ==========================================================
     The picture as a drawing. Runs in a side thread, its text is all the thread gets:
     where the picture changes there is a line, and the brighter it is, the brighter its code will shine
     ========================================================== */
  function etch(px, w, h) {
    const n = w * h, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), line = new Uint8ClampedArray(n * 4), dark = new Uint8ClampedArray(n * 4), R = 3;
    for (let i = 0; i < n; i++) { const r = px[i * 4], a = px[i * 4 + 1], b = px[i * 4 + 2]; L[i] = Math.sqrt((0.5 * Math.max(r, a, b) + 0.15 * r + 0.29 * a + 0.06 * b) / 255); }
    const blur = (S, T) => { const k = 1 / (2 * R + 1), P = new Float32Array(n); for (let y = 0; y < h; y++) { const o = y * w; let s = S[o] * (R + 1); for (let x = 0; x < R; x++) s += S[o + x]; for (let x = 0; x < w; x++) { s += S[o + Math.min(w - 1, x + R)] - S[o + Math.max(0, x - R - 1)]; P[o + x] = s * k; } } for (let x = 0; x < w; x++) { let s = P[x] * (R + 1); for (let y = 0; y < R; y++) s += P[y * w + x]; for (let y = 0; y < h; y++) { s += P[Math.min(h - 1, y + R) * w + x] - P[Math.max(0, y - R - 1) * w + x]; T[y * w + x] = s * k; } } };
    blur(L, A); blur(A, B); // brighter than its surroundings: thin strokes stay whole, so small text can be read, big shapes keep only their outline
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x, i = o * 4; let m = 0;
      if (x && y && x < w - 1 && y < h - 1) { const a = L[o - w - 1], b = L[o - w], c = L[o - w + 1], d = L[o - 1], e = L[o + 1], f = L[o + w - 1], k = L[o + w], l = L[o + w + 1]; m = Math.hypot(c + 2 * e + l - a - 2 * d - f, f + 2 * k + l - a - 2 * b - c); }
      const v = Math.max(0, L[o] - B[o] - 0.02) * 3.1 + Math.max(0, m - 0.12) * 0.17; line[i + 1] = 255 * Math.pow(Math.min(1, v), 0.9); line[i + 3] = 255; dark[i + 3] = 255 * (1 - Math.min(1, 0.035 + L[o] * L[o] * 1.25));
    }
    return { line, dark };
  }
  const EW = 1200, EH = 750;
  function draught(blob) { // the two pictures made of a screenshot: { line, dark }
    const here = async () => { const c = canvas(EW, EH), k = c.getContext("2d", { willReadFrequently: true }), im = await createImageBitmap(blob); k.drawImage(im, 0, 0, EW, EH); const r = etch(k.getImageData(0, 0, EW, EH).data, EW, EH), mk = (d) => { const q = canvas(EW, EH); q.getContext("2d").putImageData(new ImageData(d, EW, EH), 0, 0); return q; }; return { line: mk(r.line), dark: mk(r.dark) }; };
    return new Promise((res, rej) => {
      let w = null, url = ""; const end = () => { if (w) w.terminate(); w = null; if (url) URL.revokeObjectURL(url); url = ""; }, own = () => { end(); here().then(res, rej); };
      if (typeof OffscreenCanvas !== "function") return own();
      try {
        url = URL.createObjectURL(new Blob([`${etch};onmessage=async(e)=>{try{const W=${EW},H=${EH},im=await createImageBitmap(e.data),c=new OffscreenCanvas(W,H),k=c.getContext("2d",{willReadFrequently:true});k.drawImage(im,0,0,W,H);const r=etch(k.getImageData(0,0,W,H).data,W,H),[a,b]=await Promise.all([createImageBitmap(new ImageData(r.line,W,H)),createImageBitmap(new ImageData(r.dark,W,H))]);postMessage({line:a,dark:b},[a,b]);}catch(x){postMessage(null);}};`], { type: "text/javascript" }));
        w = new Worker(url); w.onmessage = (e) => { if (!e.data) return own(); end(); res(e.data); }; w.onerror = (e) => { e.preventDefault(); if (w) own(); }; w.postMessage(blob);
      } catch (e) { own(); }
    });
  }

  /* ==========================================================
     The stage: one drawing surface for whatever project is in front
     ========================================================== */
  function createStage() {
    const cv = canvas(16, 10), c = cv.getContext("2d", { alpha: false }), base = canvas(16, 10), b = base.getContext("2d", { alpha: false }); let code = null, spun = ""; if (document.fonts && document.fonts.load) document.fonts.load(mono(12, 500), "a{").then(() => { spun = ""; }, () => {});
    const s = { cv, c, t: 0, deep: 0, fs: 17, small: false, vx: W / 2, vy: H / 2, px: -1, py: -1, q: 1 };

    s.size = (w, h, css) => { w = Math.round(w / 16) * 16; h = Math.round(w * H / W); s.small = css < 560; s.fs = clamp(11.6 * W / css, 14, s.small ? 34 : 23); if (cv.width === w) return; cv.width = base.width = w; cv.height = base.height = h; s.q = w / W; spun = ""; };

    /* depth: 0 = the front of the box, 1 = its back wall. The far sheets go first when the box opens */
    const open = (z) => { const k = clamp(s.deep * 1.55 - (1 - z) * 0.55); return k * k * (3 - 2 * k); }, scale = (z) => 1 / (1 + z * 0.66 * open(z));
    s.at = (z, x, y) => { const k = scale(z); return [s.vx + (x - s.vx) * k, s.vy + (y - s.vy) * k, k]; };
    s.on = (z, fn) => { const k = scale(z); c.save(); c.translate(s.vx * (1 - k), s.vy * (1 - k)); c.scale(k, k); fn(k); c.restore(); };

    /* ---------- pencils ---------- */
    s.text = (t, x, y, v = 200, fs = s.fs, w = 500) => { c.font = mono(fs, w); c.fillStyle = typeof v === "number" ? g(v) : v; c.fillText(t, x, y); };
    s.wide = (t, fs = s.fs, w = 500) => { c.font = mono(fs, w); return c.measureText(t).width; };
    s.tag = (t, x, y, v = 235, fs = s.fs) => { c.font = mono(fs, 700); const w = c.measureText(t).width + fs * 0.9, h = fs * 1.5; x = clamp(x, 2, W - w - 2); y = clamp(y, h + 2, H - 2); c.fillStyle = g(v); c.beginPath(); c.roundRect(x, y - h, w, h, fs * 0.22); c.fill(); c.fillStyle = "#000"; c.fillText(t, x + fs * 0.45, y - fs * 0.42); return w; };
    s.rect = ([x, y, w, h, r = 6], v = 150, lw = 1.5, dash) => { c.strokeStyle = typeof v === "number" ? g(v) : v; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); if (dash) c.setLineDash([]); };
    s.line = (pts, v = 150, lw = 1.5, dash) => { c.strokeStyle = typeof v === "number" ? g(v) : v; c.lineWidth = lw; c.lineJoin = pts.length > 60 ? "bevel" : "round"; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); if (dash) c.setLineDash([]); };
    s.ring = (x, y, r, v = 150, lw = 1.5, a = 0, e = TAU) => { c.strokeStyle = typeof v === "number" ? g(v) : v; c.lineWidth = lw; c.beginPath(); c.arc(x, y, Math.max(r, 0), a, e); c.stroke(); };
    s.dot = (x, y, r, v = 255) => { c.fillStyle = typeof v === "number" ? hot(v) : v; c.beginPath(); c.arc(x, y, Math.max(r, 0), 0, TAU); c.fill(); };
    s.arrow = (x, y, X, Y, v = 200, lw = 2) => { const a = Math.atan2(Y - y, X - x), k = 5 + lw * 2.4; s.line([[x, y], [X, Y]], v, lw); s.line([[X - Math.cos(a - 0.45) * k, Y - Math.sin(a - 0.45) * k], [X, Y], [X - Math.cos(a + 0.45) * k, Y - Math.sin(a + 0.45) * k]], v, lw); };
    s.clear = ([x, y, w, h, r = 0]) => { c.fillStyle = "#000"; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    /* a thread between two sheets, u: where the packet on it is (0..1). way: "h" leaves sideways, "v" up or down */
    s.thread = (A, B, u, way = "h", v = 92) => {
      const [x, y] = s.at(...A), [X, Y] = s.at(...B), m = way === "h" ? [(x + X) / 2, y, (x + X) / 2, Y] : [x, (y + Y) / 2, X, (y + Y) / 2]; c.strokeStyle = g(v); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(...m, X, Y); c.stroke();
      if (!(u > 0 && u < 1.12)) return; for (let i = 0; i < 9; i++) { const k = u - i * 0.022; if (k <= 0 || k >= 1) continue; const q = 1 - k, a = q * q * q, b1 = 3 * q * q * k, d = 3 * q * k * k, e = k * k * k; s.dot(a * x + b1 * m[0] + d * m[2] + e * X, a * y + b1 * m[1] + d * m[3] + e * Y, (s.small ? 9 : 5.5) * (1 - i * 0.09), 255 - i * 26); }
    };

    /* ---------- the woven page ---------- */
    function weave(o) {
      const w = base.width, h = base.height; if (spun !== o.id) { spun = o.id; const fs = 11.6, lh = fs * 1.36, rows = Math.ceil(H / lh) + 14; code = canvas(w, Math.round(rows * lh * s.q)); const k = code.getContext("2d", { alpha: false }); k.scale(s.q, s.q); G.pen(k).flow(o.ins.code, 0, -fs * 0.1, W, (rows - 1) * lh - 1, fs); }
      const off = (s.t * 7 * s.q) % code.height; b.globalCompositeOperation = "source-over"; b.drawImage(code, 0, -off); if (code.height - off < h) b.drawImage(code, 0, code.height - off - 1);
      b.drawImage(o.pics.dark, 0, 0, w, h); b.globalCompositeOperation = "lighter"; b.drawImage(o.pics.line, 0, 0, w, h); b.globalCompositeOperation = "source-over";
    }
    s.piece = (x, y, w, h, X, Y) => { const q = s.q; c.drawImage(base, x * q, y * q, w * q, h * q, X, Y, w, h); }; // a cut-out of the woven page
    const cut = (l) => { c.beginPath(); l.forEach(([x, y, w, h, r = 6]) => c.roundRect(x, y, w, h, r)); };

    function box() { // the walls between the front and the back sheet
      c.lineWidth = 1; c.strokeStyle = g(44); c.beginPath(); for (let i = 0; i <= 12; i++) { const x = W * i / 12, a = s.at(1, x, 0), d = s.at(1, x, H); c.moveTo(x, 0); c.lineTo(a[0], a[1]); c.moveTo(x, H); c.lineTo(d[0], d[1]); } for (let i = 1; i < 8; i++) { const y = H * i / 8, a = s.at(1, 0, y), d = s.at(1, W, y); c.moveTo(0, y); c.lineTo(a[0], a[1]); c.moveTo(W, y); c.lineTo(d[0], d[1]); } c.stroke();
      for (let i = 1; i <= 7; i++) s.on(i / 8, (k) => { c.strokeStyle = g(36); c.lineWidth = 1 / k; c.strokeRect(0, 0, W, H); });
    }

    s.draw = (o, dt) => {
      s.t += dt; c.setTransform(s.q, 0, 0, s.q, 0, 0); c.textBaseline = "alphabetic"; c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; weave(o); const I = o.ins, L = I.layers, back = L[0];
      if (s.deep < 0.004) { c.drawImage(base, 0, 0, W, H); if (I.under) L.forEach((l, i) => I.under(s, i)); }
      else {
        c.fillStyle = "#000"; c.fillRect(0, 0, W, H); box();
        L.forEach((l, i) => {
          if (l.r) { c.strokeStyle = g(70); c.lineWidth = 1; c.beginPath(); l.r.forEach(([x, y, w, h]) => [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([a, d]) => { const p = s.at(back.z, a, d), q = s.at(l.z, a, d); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); })); c.stroke(); } // the block has been pulled out of the page, these are the traces of it
          s.on(l.z, () => {
            c.save(); cut(l.r || [[0, 0, W, H, 0]]); c.clip(); c.drawImage(base, 0, 0, W, H); if (!i && I.veil) { c.fillStyle = `rgba(0,0,0,${(I.veil * s.deep).toFixed(3)})`; c.fillRect(0, 0, W, H); }
            const near = L.slice(i + 1).flatMap((q) => q.r || []); if (near.length) { cut(near); c.fillStyle = `rgba(0,0,0,${(0.94 * s.deep).toFixed(3)})`; c.fill(); c.setLineDash([5, 5]); c.strokeStyle = g(70); c.lineWidth = 1.2; c.stroke(); c.setLineDash([]); } c.restore();
          });
          if (I.under) I.under(s, i);
          if (l.r) s.on(l.z, (k) => l.r.forEach((r) => s.rect(r, 160, 1.4 / k)));
        });
      }
      if (s.deep < 0.004) L.forEach((l) => l.r && l.r.forEach((r) => s.rect(r, 104, 1.3)));
      I.draw(s); if (s.small && s.deep < 0.5) return;
      L.forEach((l) => { if (!l.n || (s.small && !l.main)) return; const p = l.at || [l.r[0][0], l.r[0][1] - 5], [x, y] = s.at(l.z, p[0], p[1]); s.tag(l.n, x, y, s.deep > 0.5 ? 235 : 170); });
    };
    return s;
  }

  /* ==========================================================
     1. CiniPhille: a film travels from the API to every block of the page. The slide changes every 7 seconds, like on the site
     ========================================================== */
  const cini = {
    code: String.raw`const DELAY = 7000; const upcomingStore = useUpcoming(); const settings = useSettings(); const favorites = useFavorites(); upcomingStore.getUpcoming(); const movies = computed(() => (upcomingStore.upcoming || []).filter((m) => m.backdrop_path || m.poster_path)); const active = ref(0); const paused = ref(false); const movie = computed(() => movies.value[active.value]); const nextMovie = computed(() => movies.value[(active.value + 1) % movies.value.length] || {}); const schedule = () => { clearTimeout(timer); lap.value++; timer = setTimeout(nextSlide, DELAY); }; function nextSlide() { if (!movies.value.length) return; active.value = (active.value + 1) % movies.value.length; schedule(); } watch(paused, (p) => { if (p) clearTimeout(timer); else schedule(); }); export const useUpcoming = defineStore('upcoming', { state: () => ({ url: 'https://api.themoviedb.org/3/movie/upcoming', upcoming: null, error: false }), actions: { async getUpcoming() { this.error = false; try { const response = await axios.get(this.url); this.upcoming = response.data.results; } catch (error) { this.error = true; } } } }); `,
    layers: [
      { z: 1, n: ".hero__bg", at: [330, 140], main: 1 },
      { z: 0.52, n: "{{ movie.title }}", r: [[50, 274, 772, 172, 4], [52, 462, 646, 92, 4], [57, 229, 230, 29, 14]], main: 1, at: [300, 254] },
      { z: 0.44, n: "<router-link>", r: [[998, 145, 384, 576, 24]], main: 1 },
      { z: 0.30, n: ".hero__ctas", r: [[57, 585, 164, 52, 26], [234, 585, 221, 52, 26], [467, 585, 52, 52, 26]], at: [57, 668] },
      { z: 0.24, n: ".telemetry", r: [[2, 810, 1436, 88, 0]], at: [560, 806] },
      { z: 0.14, n: "nextMovie", r: [[976, 580, 266, 45, 8], [1012, 644, 356, 63, 12]], at: [1230, 640] },
      { z: 0.08, n: "<Navbar/>", r: [[57, 17, 150, 36, 8], [500, 14, 520, 42, 21], [1255, 14, 130, 40, 20]], at: [230, 46] },
    ],
    under(s, i) { // the other films of the list stand behind the poster
      if (i !== 1 || s.deep < 0.05) return; const e = smooth(0, 0.8, s.t % 7); for (let j = 9; j >= 0; j--) { const z = 0.44 + (j + 1 - e) * 0.056; if (z > 1) continue; s.on(z, (k) => { s.clear([998, 145, 384, 576, 24]); s.rect([998, 145, 384, 576, 24], 150 - j * 11, 1.3 / k); }); }
    },
    draw(s) {
      const u = s.t % 7, n = 1 + Math.floor(s.t / 7) % 20, Z = 0.70, X = 712, w = s.small ? 300 : 262, h = s.fs * 2.1, big = s.small, nodes = big ? [[90, "TMDB"], [520, "useUpcoming()"], [640, `movies[${n - 1}]`]] : [[86, "api.themoviedb.org"], [166, "axios.get(url)"], [482, "useUpcoming()"], [566, `movie = movies[${n - 1}]`]];
      const lit = (t0) => 255 * (1 - smooth(0, 1.1, u - t0)) * (u > t0 ? 1 : 0), node = ([y, t], l) => { const [x, yy, k] = s.at(Z, X, y); s.clear([x, yy, w * k, h, 6]); s.rect([x, yy, w * k, h, 6], 130 + l * 0.49, 1.6); s.text(t, x + s.fs * 0.6, yy + h * 0.66, 225, Math.min(s.fs, (w * k - s.fs * 1.1) / (t.length * 0.605))); };
      const last = nodes[nodes.length - 1][0], store = nodes[nodes.length - 2][0], cx = X + w / 2;
      if (!big) s.thread([Z, cx, 86 + h], [Z, cx, 166], u / 0.35, "v", 130); s.thread([Z, cx, (big ? 90 : 166) + h], [Z, cx, store], (u - 0.35) / 0.55, "v", 130); s.thread([Z, cx, store + h], [Z, cx, last], (u - 0.9) / 0.3, "v", 130);
      const to = [[0.52, 640, 446, "h", 0, [50, 274, 772, 172, 4]], [0.52, 698, 508, "h", 0, [52, 462, 646, 92, 4]], [0.30, 519, 611, "h", 0], [0.44, 998, 420, "h", 1, [998, 145, 384, 576, 24]], [0.14, 976, 602, "h", 1, [976, 580, 266, 45, 8]], [0.24, 127, 824, "v", 2], [0.24, 279, 824, "v", 2], [0.24, 384, 824, "v", 2], [0.24, 480, 824, "v", 2]];
      to.forEach(([z, x, y, way, side, r], i) => { const p = (u - 1.2 - i * 0.05) / 0.75; s.thread([Z, side === 1 ? X + w : side ? cx - 60 + i * 8 : X, last + (side === 2 ? h : h / 2)], [z, x, y], p, way, 84); if (r && p > 1) { const f = 255 * (1 - clamp((p - 1) / 1.4)); if (f > 4) s.on(z, () => s.rect(r, hot(f), 3)); } });
      nodes.forEach((q, i) => node(q, lit([0, 0.35, 0.9, 1.2][i + (big && i ? 1 : 0)])));
      const [lx, ly] = s.at(0.24, 1152, 849), [rx] = s.at(0.24, 1323, 849); s.line([[lx, ly], [mix(lx, rx, u / 7), ly]], hot(255), 5); if (big) return;   // the lap until the next slide
      const f = s.fs * 0.86, say = (z, x, y, t) => { const p = s.at(z, x, y); s.text(t, p[0], p[1], 190, f); };
      say(0.24, 57, 892, "release_date"); say(0.24, 246, 892, "vote_average"); const tick = `setTimeout(nextSlide, 7000)  ${(7 - u).toFixed(1)}`; say(0.24, 1404 - s.wide(tick, f) / s.at(0.24, 0, 0)[2], 892, tick); say(0.44, 1010, 742, `poster_path  ${String(n).padStart(2, "0")} / 20`); say(0.52, 712, 470, "overview");
      const like = (s.t + 2) % 9; s.thread([0.30, 493, 637], [0.62, 470, 738], like / 0.8, "v"); const [fx, fy] = s.at(0.62, 340, 758); s.text('localStorage["ciniphile_favorites"]', fx, fy, 130 + 125 * (1 - smooth(0.8, 2, like)) * (like > 0.8 ? 1 : 0), f);
    },
  };

  /* ==========================================================
     2. Cyberpunk 2077: the first screen is a stack of CSS layers, the glitch is two cut copies of the same words
     ========================================================== */
  const LINES = [[100, 429, 1068, 94, 2], [100, 523, 509, 94, 2]];
  const cyber = {
    veil: 0.5,
    code: String.raw`function onScroll() { const y = window.scrollY; const h = document.documentElement.scrollHeight - window.innerHeight; scrolled.value = y > 40; progress.value = h > 0 ? (y / h) * 100 : 0; heroY.value = Math.min(y, 900) * 0.35; } <div class="hero__bg" :style="{ backgroundImage: 'url(' + img('kabukicho') + ')', transform: 'translateY(' + heroY + 'px) scale(1.1)' }"></div> <div class="hero__shade"></div> <span class="glitch" :data-text="t.hero.slogan">{{ t.hero.slogan }}</span> <span class="glitch y" :data-text="t.hero.slogan2">{{ t.hero.slogan2 }}</span> .glitch::before { color: var(--c); clip-path: inset(0 0 60% 0); animation: g1 3s infinite steps(1); mix-blend-mode: screen } .glitch::after { color: var(--m); clip-path: inset(60% 0 0 0); animation: g2 3s infinite steps(1); mix-blend-mode: screen } .scan { background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px); mix-blend-mode: multiply } .marquee__track { display: flex; width: max-content; animation: mq 28s linear infinite; letter-spacing: .2em } `,
    layers: [
      { z: 1, n: ".hero__bg  scale(1.1)", at: [470, 236], main: 1 },
      { z: 0.56, n: ".glitch", r: LINES, main: 1, at: [100, 384] },
      { z: 0.40, n: ".hero__sub", r: [[100, 639, 420, 44, 2]], at: [540, 676] },
      { z: 0.30, n: ".hero__cta", r: [[100, 716, 285, 51, 2], [401, 716, 200, 51, 2]], at: [620, 752] },
      { z: 0.36, n: "", r: [[100, 389, 330, 22, 2]] },
      { z: 0.22, n: ".hud", r: [[100, 812, 1240, 56, 2]], at: [640, 850] },
      { z: 0.10, n: ".nav", r: [[30, 12, 232, 36, 2], [640, 14, 546, 32, 2], [1184, 14, 98, 34, 2], [1304, 16, 104, 30, 2]], at: [290, 42] },
    ],
    draw(s) {
      const { c } = s, k3 = (s.t % 3) / 3, step = (l) => { let v = [0, 0]; for (const [a, x, y] of l) if (k3 >= a) v = [x, y]; return v; }, a = step([[0.62, -5, -2], [0.72, 4, 1], [0.82, -2, 2], [0.92, 0, 0]]), b = step([[0.58, 5, 2], [0.70, -4, -1], [0.84, 3, -2], [0.94, 0, 0]]); // the real one jumps for a third of a second, here you can follow it
      const half = (z, top, [dx, dy], name) => {
        const p = s.deep; LINES.forEach(([x, y, w, h], i) => { const Y = top ? y : y + h * 0.6, hh = h * 0.4; s.on(mix(0.56, z, p), (q) => { const X = x + dx * 3.2, y2 = Y + dy * 2; if (p > 0.02 || dx) { s.clear([X, y2, w, hh]); s.piece(x, Y, w, hh, X, y2); } s.rect([X, y2, w, hh, 0], dx ? hot(230) : 120, 1.4 / q, p > 0.3 ? null : [7, 6]); if (!i && !s.small) s.text(name, Math.min(X + w + 12, W - 16 - s.wide(name, s.fs * 0.86)), y2 + hh * 0.66, dx ? 240 : 170, s.fs * 0.86); }); });
      };
      half(0.44, true, a, "::before  inset(0 0 60% 0)"); half(0.30, false, b, "::after  inset(60% 0 0 0)");
      /* the ribbon at the bottom keeps running */
      s.on(0.04, () => { c.save(); c.beginPath(); c.moveTo(0, 899); c.lineTo(0, 893); c.lineTo(W, 868); c.lineTo(W, 899); c.closePath(); c.fillStyle = "#000"; c.fill(); c.clip(); c.translate(0, 922); c.rotate(-Math.PI / 180); c.font = "800 26px Onest, sans-serif"; const T = "NIGHT CITY ◆ ARASAKA ◆ MILITECH ◆ BLACKWALL ◆ AFTERLIFE ◆ SAMURAI ◆ NETRUNNER ◆ PHANTOM LIBERTY ◆ ", w = c.measureText(T).width, x = -(s.t / 28 * w) % w; c.fillStyle = g(230); c.fillText(T, x, 0); c.fillText(T, x + w, 0); c.restore(); s.line([[0, 893], [W, 868]], 220, 2); });
      /* the front pane: scanlines and the cursor */
      c.strokeStyle = g(30 + 22 * s.deep); c.lineWidth = 1; c.beginPath(); for (let y = 0; y < H; y += 15) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); const y = (s.t * 150) % (H + 200) - 100, gr = c.createLinearGradient(0, y - 90, 0, y); gr.addColorStop(0, "rgba(0,120,0,0)"); gr.addColorStop(1, "rgba(0,120,0,.26)"); c.fillStyle = gr; c.fillRect(0, y - 90, W, 90); s.line([[0, y], [W, y]], 130, 1.4);
      if (!s.small) s.text(".fx.scan", 12, clamp(y - 8, 20, H - 10), 190, s.fs * 0.86);
      const own = s.px >= 0, x0 = own ? s.px : W * (0.62 + 0.2 * Math.sin(s.t * 0.5)), y0 = own ? s.py : H * (0.42 + 0.2 * Math.sin(s.t * 0.83)), r = 26, e = 13; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => s.line([[x0 + i * (r - e), y0 + j * r], [x0 + i * r, y0 + j * r], [x0 + i * r, y0 + j * (r - e)]], hot(255), 3)); s.dot(x0, y0, 3.4); if (!s.small) s.text(`cursor  ${Math.round(x0)}, ${Math.round(y0)}`, x0 + r + 10, y0 + 6, 230, s.fs * 0.86);
    },
  };

  /* ==========================================================
     3. Ping Pong: the same match runs outside and inside. The rules are copied from script.js, only slower
     ========================================================== */
  const pong = (() => {
    const BW = 1000, BH = 700, PW = 14, PH = 130, R = 12, STEP = 10, V0 = 7, VMAX = 17, X0 = 221, Y0 = 155, K = 0.998, fold = (y) => { const h = BH - 2 * R, k = (((y - R) % (2 * h)) + 2 * h) % (2 * h); return R + (k > h ? 2 * h - k : k); }, clampY = (y) => clamp(y, 0, BH - PH);
    const b = { x: 0, y: 0, vx: 0, vy: 0, trail: [] }, l = { y: 0 }, r = { y: 0 }; let acc = 0, rally = 0, hit = null, shot = 0.3, want = 285;
    function serve() { b.x = BW / 2; b.y = BH / 2; b.vx = V0 * Math.cos(0.32); b.vy = V0 * Math.sin(0.32); b.trail = []; l.y = r.y = (BH - PH) / 2; rally = 0; hit = null; shot = 0.3; }
    const chase = (y, target) => { const d = target - (y + PH / 2); return Math.abs(d) > 14 ? clampY(y + Math.sign(d) * Math.min(Math.abs(d), STEP * 0.82)) : y; }; // the computer: follows the ball with a dead zone, a bit slower than the player
    function plan() { // the left player picks a shot the computer can still reach, so the rally never ends
      const Y = fold(b.y + b.vy * (PW + R - b.x) / b.vx), v = Math.min(Math.hypot(b.vx, b.vy) * 1.06, VMAX); want = 285;
      for (let i = 0; i < 9; i++) { const q = i === 8 ? 0 : (Math.random() * 1.7 - 0.85), a = q * Math.PI / 3.2, n = (BW - 2 * PW - 2 * R) / (Math.cos(a) * v); let y = 285; for (let k = 0; k < n; k++) y = chase(y, fold(Y + Math.sin(a) * v * k)); const e = Math.abs(fold(Y + Math.sin(a) * v * n) - y - PH / 2); if (e < 62) { shot = q; break; } }
      want = clampY(Y - shot * PH / 2 - PH / 2);
    }
    function strike(p, dir) { const rel = clamp((b.y - (p.y + PH / 2)) / (PH / 2), -1, 1), v = Math.min(Math.hypot(b.vx, b.vy) * 1.06, VMAX), a = rel * (Math.PI / 3.2); b.vx = Math.cos(a) * v * dir; b.vy = Math.sin(a) * v; rally++; hit = { x: b.x, y: b.y, rel, a: a * 180 / Math.PI, t: 0, dir }; if (dir < 0) plan(); }
    function tick() {
      if (b.vx < 0) l.y += clamp(want - l.y, -STEP, STEP); else l.y += clamp(285 - l.y, -STEP * 0.4, STEP * 0.4); r.y = chase(r.y, b.vx > 0 ? b.y : BH / 2);
      b.trail.push([b.x, b.y]); if (b.trail.length > 14) b.trail.shift(); b.x += b.vx; b.y += b.vy; if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); } if (b.y > BH - R) { b.y = BH - R; b.vy = -Math.abs(b.vy); }
      if (b.vx < 0 && b.x - R <= PW) { b.x = PW + R; strike(l, 1); } else if (b.vx > 0 && b.x + R >= BW - PW) { b.x = BW - PW - R; if (Math.abs(b.y - r.y - PH / 2) > PH / 2 + R) r.y = clampY(b.y - PH / 2 - 40 * Math.sign(b.y - r.y - PH / 2)); strike(r, -1); }
    }
    const px = (x) => X0 + x * K, py = (y) => Y0 + y * K; serve();
    return {
      code: CODE.canvas.code + " ", reset: serve,
      layers: [
        { z: 1, n: "body", at: [60, 470] },
        { z: 0.60, n: "canvas#pongCanvas  1000 × 700", r: [[221, 155, 998, 698, 16]], main: 1 },
        { z: 0.20, n: ".hud", r: [[210, 62, 126, 84, 6], [680, 82, 80, 42, 4], [1068, 62, 156, 84, 6]], at: [350, 100] },
        { z: 0.10, n: "", r: [[57, 18, 176, 32, 4], [1275, 14, 112, 42, 20], [506, 866, 432, 26, 4]] },
      ],
      step(dt) { acc += Math.min(dt, 0.1) * 0.62; while (acc >= 1 / 60) { tick(); acc -= 1 / 60; } if (hit) hit.t += dt; },
      /* what moves outside: two paddles, the ball and its tail. from, to, radius, colour, glow, fading along its length, white core */
      sprites() { const e = b.trail[Math.max(0, b.trail.length - 11)] || [b.x, b.y]; return [[px(7), py(l.y + 7), px(7), py(l.y + PH - 7), 7, [0.024, 0.072, 1], 20, 0.55, 0, 0], [px(BW - 7), py(r.y + 7), px(BW - 7), py(r.y + PH - 7), 7, [1, 0.023, 0.047], 20, 0.55, 0, 0], [px(e[0]), py(e[1]), px(b.x), py(b.y), 9, [1, 0.023, 0.047], 8, 0.2, 0.42, 0], [px(b.x), py(b.y), px(b.x), py(b.y), 12, [1, 1, 1], 18, 0.42, 0, 1]]; },
      under(s, i) {
        if (i !== 1) return; const { c } = s, f = s.fs * 0.92, v = Math.hypot(b.vx, b.vy);
        s.on(0.60, () => {
          c.save(); c.beginPath(); c.roundRect(221, 155, 998, 698, 16); c.clip(); c.translate(X0, Y0); c.scale(K, K); s.line([[BW / 2, 14], [BW / 2, BH - 14]], 80, 2, [16, 14]); c.strokeStyle = g(34); c.lineWidth = 1; c.beginPath(); for (let x = 50; x < BW; x += 50) { c.moveTo(x, 0); c.lineTo(x, BH); } for (let y = 50; y < BH; y += 50) { c.moveTo(0, y); c.lineTo(BW, y); } c.stroke();
          /* which part of the paddle sends the ball where */
          [[l, 1], [r, -1]].forEach(([p, d]) => { const x = d > 0 ? PW : BW - PW, on = (b.vx < 0) === (d > 0); s.rect([d > 0 ? 0 : BW - PW, p.y, PW, PH, 6], on ? hot(255) : 220, 3); for (let i = -2; i <= 2; i++) { const q = i / 2, a = q * Math.PI / 3.2, y = p.y + PH / 2 + q * PH / 2 * 0.96, n = on ? 120 : 60; s.line([[x, y], [x + Math.cos(a) * n * d, y + Math.sin(a) * n]], on ? 150 : 74, 1.3); } });
          if (b.vx > 0) { s.line([[BW - 60, b.y], [BW - PW, b.y]], 200, 1.6); s.line([[BW - 150, r.y + PH / 2 - 14], [BW - 20, r.y + PH / 2 - 14]], 90, 1.2, [5, 5]); s.line([[BW - 150, r.y + PH / 2 + 14], [BW - 20, r.y + PH / 2 + 14]], 90, 1.2, [5, 5]); }
          b.trail.forEach(([x, y], i) => s.ring(x, y, R * (0.35 + 0.65 * i / 14), 40 + i * 11, 1.3));
          /* where it is going to land */
          let x = b.x, y = b.y, vy = b.vy; const X = b.vx > 0 ? BW - PW - R : PW + R, way = [[x, y]]; for (let i = 0; i < 6; i++) { const t = (X - x) / b.vx, e = vy > 0 ? (BH - R - y) / vy : vy < 0 ? (R - y) / vy : 1e9; if (e >= t || e < 0) { way.push([X, y + vy * t]); break; } x += b.vx * e; y += vy * e; vy = -vy; way.push([x, y]); s.ring(x, y, 7, 190, 1.6); s.line([[x, y], [x, y + (y < BH / 2 ? 46 : -46)]], 120, 1.2, [4, 4]); if (!s.small) s.text("vy = -vy", x + 12, y + (y < BH / 2 ? 40 : -26), 170, f * 0.9); } s.line(way, 200, 1.6, [9, 8]); const end = way[way.length - 1]; s.ring(end[0], end[1], 12, 230, 1.6);
          s.ring(b.x, b.y, R, hot(255), 4); s.arrow(b.x, b.y, b.x + b.vx * 11, b.y + b.vy * 11, hot(255), 3.4); s.line([[b.x, b.y], [b.x + b.vx * 11, b.y], [b.x + b.vx * 11, b.y + b.vy * 11]], 150, 1.2, [4, 4]);
          if (!s.small) { const tx = clamp(b.x - 60, 20, BW - 180), ty = b.y > 110 ? b.y - 42 : b.y + 62; s.text(`vx ${b.vx.toFixed(1)}  vy ${b.vy.toFixed(1)}`, tx, ty, 235, f); }
          if (hit && hit.t < 1.6) { const k = hit.t / 1.6, e = 255 * (1 - k); s.ring(hit.x, hit.y, 14 + 120 * Math.sqrt(k), hot(e), 3 * (1 - k) + 0.6); const T = [`rel ${hit.rel.toFixed(2)}`, `angle ${hit.a.toFixed(1)}°`, "speed × 1.06"], tx = hit.dir > 0 ? 150 : BW - 150 - s.wide(T[2], f); T.forEach((t, i) => s.text(t, tx, clamp(hit.y - 20, 90, BH - 90) + i * f * 1.45, Math.min(235, e * 2), f)); }
          const gx = 330, gy = BH - 42; s.rect([gx, gy, 340, 12, 6], 170, 1.4); c.fillStyle = hot(235); c.beginPath(); c.roundRect(gx + 2, gy + 2, 336 * v / VMAX, 8, 4); c.fill(); s.text(`|v| ${v.toFixed(1)}`, gx, gy - 10, 220, f); const m = "MAX_SPEED 17"; s.text(m, gx + 340 - s.wide(m, f), gy - 10, 150, f); c.restore();
        });
      },
      draw(s) {
        if (s.deep > 0.05) s.on(0.02, () => s.rect([221, 155, 998, 698, 16], 110 * s.deep, 1.4, [10, 9])); if (!s.small && s.deep > 0.6) s.tag("div.overlay#menu.is-hidden", 960, 150, 150);
      },
    };
  })();

  /* ==========================================================
     4. SHA Weather: a name becomes a point on the globe, the point becomes weather, and Canvas paints it
     ========================================================== */
  const LAND = D.land.map((q) => q.split(" ").map((p) => p.split(",").map(Number))), RAD = Math.PI / 180, HERE = [41.31, 69.28];
  const weather = (() => {
    const wind = Array.from({ length: 64 }, (_, i) => ({ x: (i * 397) % W, y: (i * 233) % H, a: Math.random() * 3 })), drops = Array.from({ length: 13 }, (_, i) => ({ x: 60 + (i * 487) % 1320, y: (i * 311) % 900, r: 4 + (i * 7) % 6, v: 26 + (i * 13) % 40 }));
    const rnd = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(77), frost = []; // ice grows from the corners: every branch throws out smaller ones at 60 degrees
    const twig = (x, y, a, n) => { (function grow(x, y, a, n, d) { if (d > 3 || n < 9) return; const X = x + Math.cos(a) * n, Y = y + Math.sin(a) * n; frost.push([x, y, X, Y, d]); const k = d > 1 ? 2 : 4; for (let i = 1; i <= k; i++) { const t = i / (k + 0.5); [-1, 1].forEach((q) => { if (rnd() > 0.14) grow(x + (X - x) * t, y + (Y - y) * t, a + q * 1.047, n * (0.40 - 0.05 * i) * (0.8 + rnd() * 0.4), d + 1); }); } })(x, y, a, n, 0); };
    [[0, 900, -0.9, 250], [0, 900, -0.32, 300], [0, 900, -1.35, 230], [1440, 900, -2.3, 230], [1440, 900, -2.8, 280], [1440, 900, -1.8, 210], [0, 0, 0.75, 190], [0, 0, 0.22, 230], [1440, 0, 2.5, 170], [1440, 0, 1.9, 190], [260, 900, -1.2, 130], [1180, 900, -1.9, 120], [0, 560, -0.2, 120], [1440, 520, 3.3, 110]].forEach((q) => twig(...q));
    const globe = (s) => { const cx = s.small ? 330 : 470, cy = 706, r = 158, lon0 = HERE[1] + 46 * Math.sin(s.t * 0.16), tl = 24 * RAD; return [(lat, lon) => { const a = (lon - lon0) * RAD, p = lat * RAD, x = Math.cos(p) * Math.sin(a), y = Math.sin(p), z = Math.cos(p) * Math.cos(a); return [cx + x * r, cy - (y * Math.cos(tl) - z * Math.sin(tl)) * r, y * Math.sin(tl) + z * Math.cos(tl)]; }, cx, cy, r]; };
    const time = () => { const d = new Date(Date.now() + 5 * 36e5); return d.toISOString().slice(11, 19); }; // Tashkent lives at UTC+5 all year round
    return {
      code: CODE.js.code + " ",
      layers: [
        { z: 1, n: ".sky__l--day", at: [560, 236], main: 1 },
        { z: 0.46, n: "place.name", r: [[52, 286, 664, 102, 4], [52, 400, 206, 102, 4]], at: [52, 280], main: 1 },
        { z: 0.28, n: ".hero__card", r: [[962, 311, 420, 357, 22]], main: 1 },
        { z: 0.12, n: "", r: [[984, 384, 238, 66, 6], [986, 500, 194, 112, 6], [1225, 494, 129, 129, 64]] },
        { z: 0.10, n: "", r: [[57, 22, 98, 36, 8]] },
      ],
      veil: 0.3,
      under(s, i) {
        if (i) return; const { c } = s, t = s.t, f = s.fs * 0.92, dt = 1 / 30;
        /* the painted sky: rays of the sun and the wind */
        s.on(0.82, () => {
          const X = 1208, Y = 88; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.035; s.line([[X + Math.cos(a) * 62, Y + Math.sin(a) * 62], [X + Math.cos(a) * 1300, Y + Math.sin(a) * 1300]], 58, 1.2); } [62, 150, 250, 370, 520].forEach((r, i) => s.ring(X, Y, r, 128 - i * 18, 1.4)); s.ring(X, Y, 62, hot(150 + 60 * Math.sin(t * 2)), 3); if (!s.small) s.text("canvas.fxcanvas", X - 82, Y + 178, 200, f);
          c.strokeStyle = g(118); c.lineWidth = 1.6; c.beginPath(); wind.forEach((p) => { const a = 0.35 + 0.8 * Math.sin(p.x * 0.0031 + t * 0.11) + 0.7 * Math.cos(p.y * 0.0044 - t * 0.09), vx = Math.cos(a) * 74, vy = Math.sin(a) * 74; c.moveTo(p.x, p.y); c.lineTo(p.x - vx * 0.42, p.y - vy * 0.42); p.x += vx * dt; p.y += vy * dt; p.a -= dt; if (p.a < 0 || p.x > W || p.y > H || p.y < 0 || p.x < 0) { p.x = Math.random() * W; p.y = Math.random() * H; p.a = 2 + Math.random() * 3; } }); c.stroke();
        });
        /* the globe turns to the city */
        const [P, cx, cy, r] = globe(s);
        s.on(0.58, () => {
          s.dot(cx, cy, r, "#000"); const trace = (l, v, lw) => { c.strokeStyle = g(v); c.lineWidth = lw; c.beginPath(); let on = false; for (const q of l) { const p = P(q[1], q[0]); if (p[2] > 0) { on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } else on = false; } c.stroke(); };
          for (let a = -180; a < 180; a += 30) { const l = []; for (let q = -80; q <= 80; q += 10) l.push([a, q]); trace(l, 58, 1); } for (let q = -60; q <= 60; q += 30) { const l = []; for (let a = -180; a <= 180; a += 10) l.push([a, q]); trace(l, 58, 1); }
          LAND.forEach((l) => trace(l, 215, 2)); s.ring(cx, cy, r, 190, 2); const p = P(...HERE), u = (t * 0.7) % 1; s.dot(p[0], p[1], 5.5); s.ring(p[0], p[1], 6 + u * 34, hot(255 * (1 - u)), 2.4); if (!s.small) s.text("41.31, 69.28", p[0] + 16, p[1] - 12, 240, f);
        });
      },
      draw(s) {
        const { c } = s, t = s.t, f = s.fs * 0.92, dt = 1 / 30, p = globe(s)[0](...HERE), u = t % 4; s.thread([0.46, 200, 502], [0.58, p[0], p[1]], u / 0.7, "v", 120); s.thread([0.58, p[0], p[1]], [0.28, 962, 560], (u - 0.9) / 0.8, "h", 120); s.thread([0.28, 1172, 560], [0.12, 1000, 420], (u - 1.7) / 0.5, "h", 40);
        if (!s.small) { const say = (z, x, y, q) => { const e = s.at(z, x, y); s.text(q, e[0], e[1], 205, f); }; say(0.58, 60, 596, "geo/1.0/direct"); say(0.44, 706, 640, "data/2.8/onecall"); say(0.12, 1190, 640, "wi--clear"); }
        /* the clock really goes */
        s.on(0.12, (k) => { s.clear([986, 386, 234, 62, 6]); s.text(time(), 989, 434, hot(255), 47, 700); s.rect([1225, 494, 129, 129, 64], 160, 1.5 / k); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.4; s.line([[1289.5 + Math.cos(a) * 40, 558.5 + Math.sin(a) * 40], [1289.5 + Math.cos(a) * 56, 558.5 + Math.sin(a) * 56]], hot(230), 5); } s.ring(1289.5, 558.5, 24, hot(230), 4); if (!s.small) s.text("dt + timezone", 1236, 424, 190, f); });
        /* the pane in front: frost and rain on the glass */
        const q = 0.30 + 0.30 * (1 - Math.cos(t * 0.25)) + 0.4 * s.deep; [2.2, 1.5, 1.1, 0.9].forEach((lw, d) => { const e = clamp(q * 2.2 - d * 0.42); if (!e) return; c.strokeStyle = g((s.deep > 0.02 ? 190 : 120) - d * 24); c.lineWidth = lw; c.beginPath(); for (const [x, y, X, Y, m] of frost) if (m === d) { c.moveTo(x, y); c.lineTo(x + (X - x) * e, y + (Y - y) * e); } c.stroke(); });
        drops.forEach((o, i) => { o.y += o.v * dt * (0.4 + Math.max(0, Math.sin(t * 0.9 + i * 2))); if (o.y > H + 20) { o.y = -20; o.x = 40 + Math.random() * 1360; } s.ring(o.x, o.y, o.r, 190, 1.6); s.line([[o.x, o.y - o.r], [o.x + Math.sin(o.y * 0.03) * 3, o.y - o.r - 46]], 76, 1.4); });
        if (!s.small && s.deep > 0.5) { s.tag("canvas.glass--frost", 250, 884, 200); s.tag("canvas.glass--rain", 1090, 884, 200); }
      },
    };
  })();

  /* ==========================================================
     5. F1 Maps: the lap is not a recording, the speed at every point is worked out. The wall over the track is that speed
     ========================================================== */
  const f1 = (() => {
    const [x, z, y, v, rad] = D.track.map((q) => q.split(" ").map(Number)), n = x.length, M = D.eye, Q = [], T = [0], Dist = [0], GRAV = 9.81, drive = (v) => Math.max(0.3, 14 * (1 - (v / 93) ** 2)), brake = (v) => GRAV * Math.min(6, 2 + 3.8 * (v / 85) ** 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; Q.push({ x: x[i], z: z[i], y: y[i] / 10 * 3 + 3, v: v[i] / 10, r: Math.abs(rad[i]), s: Math.sign(rad[i]) }); const d = Math.hypot(x[j] - x[i], z[j] - z[i]); Dist.push(Dist[i] + d); T.push(T[i] + d / ((v[i] + v[j]) / 20)); } const fit = D.lap / T[n]; for (let i = 0; i <= n; i++) T[i] *= fit;
    Q.forEach((q, i) => { const j = (i + 1) % n; q.a = (Q[j].v ** 2 - q.v ** 2) / 2 / (Dist[i + 1] - Dist[i]); });
    let clock = 9, sway = 0; const car = { i: 0, f: 0 };
    const proj = (X, Y, Z) => { const C = Math.cos(sway), S = Math.sin(sway), a = X * C + Z * S, b = Z * C - X * S, w = M[3] * a + M[7] * Y + M[11] * b + M[15]; return [((M[0] * a + M[4] * Y + M[8] * b + M[12]) / w * 0.5 + 0.5) * W, (0.5 - (M[1] * a + M[5] * Y + M[9] * b + M[13]) / w * 0.5) * H]; };
    const at = (c) => { c = ((c % D.lap) + D.lap) % D.lap; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= c) a = m; else b = m; } return { i: a, f: clamp((c - T[a]) / (T[a + 1] - T[a])) }; }, mid = ({ i, f }, k) => mix(Q[i][k], Q[(i + 1) % n][k], f), spot = (p, up = 0) => proj(mid(p, "x"), mid(p, "y") + up, mid(p, "z"));
    const gear = (k) => String(Math.min(8, 1 + [80, 115, 150, 185, 220, 258, 292].filter((q) => k >= q).length)), lap = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`, PX = 584, PW = 785.8, elev = (i) => 704.4 + 40 - y[i] / 10 / 10 * 34;
    return {
      code: CODE.three.code + " ",
      layers: [
        { z: 1, n: "canvas#scene  WebGL", at: [470, 640], main: 1 },
        { z: 0.34, n: "#info", r: [[36, 82, 470, 168, 4], [43, 322, 520, 143, 14]], at: [330, 110] },
        { z: 0.24, n: "#panel", r: [[1056, 84, 340, 557, 20]] },
        { z: 0.14, n: "#hud", r: [[43, 662, 1354, 155, 20]], at: [1180, 657], main: 1 },
        { z: 0.08, n: "", r: [[43, 18, 230, 36, 8], [1192, 17, 90, 38, 19], [1290, 17, 107, 38, 19], [43, 848, 359, 40, 8]] },
      ],
      step(dt) { clock = (clock + dt * 4) % D.lap; Object.assign(car, at(clock)); },
      sprites() { sway = 0; const p = spot(car), a = spot(at(clock - 1.6)), b = spot(at(clock - 3.4)), s = (Dist[car.i] + (Dist[car.i + 1] - Dist[car.i]) * car.f) / Dist[n], e = [PX + PW * s, mix(elev(car.i), elev((car.i + 1) % n), car.f)], red = [1, 0.03, 0.05]; return [[b[0], b[1], a[0], a[1], 2, red, 5, 0.25, 0.8, 0], [a[0], a[1], p[0], p[1], 2.6, red, 6, 0.4, 0, 0.3], [p[0], p[1], p[0], p[1], 5, red, 20, 0.9, 0, 1], [e[0], e[1], e[0], e[1], 3.4, [1, 1, 1], 6, 0.5, 0, 1]]; },
      /* the numbers of the panel outside: box in page units, drawn into the screenshot itself */
      patch: { x: 64, y: 700, w: 496, h: 54, font: "shots/f1-digits.webp", draw(c, k, dg) {
        const V = mid(car, "v"), kmh = Math.round(V * 3.6), u = k, put = (t, row, X, Y, h, cell, adv, tint) => { [...t].forEach((ch, i) => { const q = "0123456789:.".indexOf(ch); if (q >= 0) c.drawImage(dg, (4 + q * 38) * u, (4 + row * 48) * u, cell * u, h * u, (X + i * adv) * u, Y * u, cell * u, h * u); }); if (tint) { c.globalCompositeOperation = "multiply"; c.fillStyle = tint; c.fillRect((X - 2) * u, Y * u, (t.length * adv + 4) * u, h * u); c.globalCompositeOperation = "lighter"; } };
        c.globalCompositeOperation = "lighter"; put(String(kmh), 0, 70.2 - 64, 710.4 - 700, 38, 29.6, 27.74); const ge = gear(kmh), gw = [32.2, 18.8, 29.4, 29.3, 30.6, 28.2, 29.9, 26.7, 31.2][+ge]; put(ge, 1, 262 - 64 - gw / 2, 714.4 - 700, 34, gw + 0.4, 31, "#ffd400"); put(lap(clock), 2, 403 - 64, 704 - 700, 22, 13.2, 13.2); c.globalCompositeOperation = "source-over";
        const a = Q[car.i].a, th = a > -0.5 ? Math.min(1, 0.35 + a / drive(V) * 0.65) : 0, br = a < -0.5 ? Math.min(1, -a / brake(V)) : 0; [[312, th, "#22e57a"], [334, br, "#ff2a3d"]].forEach(([X, q, col]) => { if (q <= 0.02) return; c.fillStyle = col; c.beginPath(); c.roundRect((X - 64) * u, (10.4 + 38 * (1 - q)) * u, 14 * u, 38 * q * u, 3 * u); c.fill(); });
      } },
      under(s, i) {
        if (i) return; const { c } = s, f = s.fs * 0.92, V = mid(car, "v"), kmh = Math.round(V * 3.6), q = Q[car.i], big = 4.2; sway = s.deep * (0.10 * Math.sin(s.t * 0.27) + (s.vx - W / 2) / W * 0.9);
        if (s.deep > 0.02) s.on(1, () => { c.save(); c.globalAlpha = Math.min(1, s.deep * 3); c.fillStyle = "#000"; c.beginPath(); c.rect(0, 0, W, 662); c.fill(); c.restore(); }); // the drawn track turns, so the still one has to go
        s.on(0.62, () => {
          c.strokeStyle = g(46 * s.deep); c.lineWidth = 1; c.beginPath(); if (s.deep > 0.02) for (let i = -6; i <= 6; i++) { const a = proj(i * 400, 0, -2400), b = proj(i * 400, 0, 2400), d = proj(-2400, 0, i * 400), e = proj(2400, 0, i * 400); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(d[0], d[1]); c.lineTo(e[0], e[1]); } c.stroke();
          const low = Q.map((p) => proj(p.x, p.y, p.z)), top = Q.map((p) => proj(p.x, p.y + p.v * big, p.z)); [[(p) => p.a > -2, 74, 1.1], [(p) => p.a <= -2, hot(210), 1.9]].forEach(([ok, col, lw]) => { c.strokeStyle = typeof col === "number" ? g(col) : col; c.lineWidth = lw; c.beginPath(); Q.forEach((p, i) => { if (!(i & 1) && ok(p)) { c.moveTo(low[i][0], low[i][1]); c.lineTo(top[i][0], top[i][1]); } }); c.stroke(); });
          s.line([...low, low[0]], 255, 2.6); s.line([...top, top[0]], 170, 1.5);
          /* the circle this corner belongs to: its radius gives the speed */
          const p = spot(car), P3 = [mid(car, "x"), mid(car, "y"), mid(car, "z")], N = Q[(car.i + 1) % n], tx = N.x - q.x, tz = N.z - q.z, l = Math.hypot(tx, tz), ux = tx / l, uz = tz / l, nx = -uz * q.s, nz = ux * q.s, R = q.r, lat = Math.min(V * V / Math.max(R, 1), 60);
          if (R < 620) { const ox = P3[0] + nx * R, oz = P3[2] + nz * R, l = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; l.push(proj(ox + Math.cos(a) * R, P3[1], oz + Math.sin(a) * R)); } s.line(l, 150, 1.4, [6, 5]); const o = proj(ox, P3[1], oz); s.line([p, o], 150, 1.2, [4, 4]); if (!s.small) s.text(`R ${Math.round(R)} m`, o[0] + 8, o[1] + 4, 210, f); }
          const h = proj(P3[0], P3[1] + V * big, P3[2]), go = proj(P3[0] + ux * V * 3.4, P3[1], P3[2] + uz * V * 3.4), sd = proj(P3[0] + nx * lat * 5, P3[1], P3[2] + nz * lat * 5); s.line([p, h], hot(255), 3); s.arrow(p[0], p[1], go[0], go[1], hot(255), 3); if (lat > 4) s.arrow(p[0], p[1], sd[0], sd[1], 235, 2.4); s.dot(p[0], p[1], 7); s.dot(h[0], h[1], 4.5);
          s.text(`${kmh} km/h`, h[0] + 10, h[1] - 8, 255, s.fs * 1.1, 700);
        });
      },
      draw(s) {
        const { c } = s, f = s.fs * 0.92, V = mid(car, "v"), kmh = Math.round(V * 3.6), q = Q[car.i];
        /* grip: how much of it is used, sideways and along */
        const lat = Math.min(V * V / Math.max(q.r, 1) / GRAV, 6.2) * q.s, lon = q.a / GRAV; s.on(0.42, () => { const X = s.small ? 860 : 900, Y = 584, r = 46; s.clear([X - r - 4, Y - r - 4, r * 2 + 8, r * 2 + 8, r]); s.ring(X, Y, r, 200, 1.8); s.ring(X, Y, r / 2, 90, 1.2); s.line([[X - r, Y], [X + r, Y]], 90, 1); s.line([[X, Y - r], [X, Y + r]], 90, 1); const gx = X + clamp(lat / 6.2, -1, 1) * r, gy = Y + clamp(lon / 6.2, -1, 1) * r; s.line([[X, Y], [gx, gy]], hot(255), 2.4); s.dot(gx, gy, 6); if (!s.small) { s.text(`${Math.hypot(lat, lon).toFixed(1)} g`, X + r + 12, Y - 4, 235, f, 700); s.text("v = √(a·R)", X + r + 12, Y + f * 1.3, 180, f); } });
        /* the panel counts along */
        s.on(0.14, () => { s.text(String(kmh), 70, 744, hot(255), 40, 700); s.text(gear(kmh), 252, 744, hot(255), 36, 700); s.text(lap(clock), 403, 722, hot(255), 22, 700); const S0 = 584, w = 785.8, X = (i) => S0 + Dist[i] / Dist[n] * w, l = Q.map((p, i) => [X(i), 750 - p.v / 93 * 46]); c.strokeStyle = g(60); c.lineWidth = 1; c.beginPath(); l.forEach(([a, b], i) => { if (i & 1) return; c.moveTo(a, 750); c.lineTo(a, b); }); c.stroke(); s.line(l, 220, 1.8); const m = mix(X(car.i), X(car.i + 1), car.f); s.line([[m, 700], [m, 754]], hot(255), 2); s.dot(m, 750 - V / 93 * 46, 5); if (!s.small) s.text("v(s)", S0 + w - 46, 700, 190, f); });
      },
    };
  })();

  window.GLASS_INSIDES = { ciniphille: cini, cyberpunk: cyber, pingpong: pong, weather, "f1-maps": f1 };
  Object.assign(G, { createStage, draught });
})();
