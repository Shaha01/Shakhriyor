/* ==========================================================
   НАСКВОЗЬ · engine
   Two WebGL2 canvases around the normal page:
     world  (behind the text)  the white relief: ground, thick letters of the name, buttons, light and shadows
     glass  (above the text)   everything made of amber: the drop, its pieces, the dots of the letters, the cursor bead
   Every section of the page is a wall, parallel to the screen, standing at its own depth. So flying towards it is nothing but
   scaling around the point the camera looks at, and ordinary HTML lines up with the 3D scene to the pixel.
   The wall in reading distance is the plane z = 0. The glass travels with the camera, its z is measured from that plane too.
   Units everywhere: CSS pixels, y down, z towards the viewer. Shader sources: shaders.js.
   ========================================================== */
(function () {
  "use strict";

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const SL = window.GLASS_SL, { NB, NL, NS, NF, NH } = SL;

  /* ==========================================================
     GL helpers
     ========================================================== */
  function context(cv, alpha) {
    const gl = cv.getContext("webgl2", { alpha, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) return null;
    gl.par = gl.getExtension("KHR_parallel_shader_compile");
    gl.hf = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    gl.list = [];
    gl.program = (vs, fs) => {
      const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, "aG"); gl.linkProgram(p);
      const o = { p, u: null, a, b }; gl.list.push(o); return o;
    };
    gl.linked = (l) => !gl.par || l.every((o) => gl.getProgramParameter(o.p, gl.par.COMPLETION_STATUS_KHR));
    gl.finish1 = (o) => {
      if (o.u) return;
      if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error("glass shader: " + (gl.getShaderInfoLog(o.a) || "") + (gl.getShaderInfoLog(o.b) || "") + gl.getProgramInfoLog(o.p));
      o.u = {}; const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(o.p, i); o.u[a.name.replace("[0]", "")] = gl.getUniformLocation(o.p, a.name); }
    };
    gl.tex = (filter, wrap) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      return t;
    };
    gl.bind = (u, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, unit); };
    return gl;
  }

  /* ==========================================================
     The name as a distance field
     ========================================================== */
  /* reads the laid-out <h1>, so the relief always sits exactly where the browser put the text */
  function measureName(h1) {
    const cs = getComputedStyle(h1), base = h1.getBoundingClientRect(), out = [];
    const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, size = parseFloat(cs.fontSize);
    h1.querySelectorAll("[data-row]").forEach((row) => {
      const mark = row.querySelector("i"), text = [...row.childNodes].find((n) => n.nodeType === 3), rs = getComputedStyle(row), f = `${rs.fontWeight} ${rs.fontSize} ${rs.fontFamily}`, s = parseFloat(rs.fontSize);
      const y = mark.getBoundingClientRect().bottom - base.top, r = document.createRange();
      for (let i = 0; i < text.length; i++) { r.setStart(text, i); r.setEnd(text, i + 1); const b = r.getBoundingClientRect(); out.push({ ch: text.data[i], x: b.left - base.left, y, f, s }); }
    });
    return { font, size, letters: out, w: base.width, h: base.height };
  }

  /* step one: the browser draws the letters. The dots of ё and i are not letters here: they become beads of glass */
  const PLAIN = { "ё": "е", "Ё": "Е", "i": "ı", "й": "и" };
  function raster(m, maxW) {
    const pad = Math.round(m.size * 0.2), q = Math.min(1.25, maxW / (m.w + pad * 2)), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    const x0 = -pad, y0 = -pad, w = Math.ceil((m.w + pad * 2) * q), h = Math.ceil((m.h + pad * 2) * q);
    c.width = w; c.height = h;
    const put = (L, ch) => { g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q); g.font = L.f || m.font; g.letterSpacing = L.ls || "0px"; g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.fillText(ch, L.x, L.y); };
    const alone = (L, ch, bx) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); put(L, ch); return g.getImageData(bx[0], bx[1], bx[2], bx[3]).data; };
    const dots = [];
    m.letters.forEach((L) => {
      if (!(L.ch in PLAIN) || L.ch === "й") return;
      const bx = [Math.max(0, Math.floor((L.x - x0 - 4) * q)), 0, 0, h]; bx[2] = Math.min(w - bx[0], Math.ceil(m.size * 0.8 * q)); bx[1] = Math.max(0, Math.floor((L.y - y0 - m.size) * q)); bx[3] = Math.min(h - bx[1], Math.ceil(m.size * 1.05 * q));
      const A = alone(L, L.ch, bx), B = alone(L, PLAIN[L.ch], bx), col = new Float64Array(bx[2]), cy = new Float64Array(bx[2]);
      for (let y = 0; y < bx[3]; y++) for (let x = 0; x < bx[2]; x++) { const a = (A[(y * bx[2] + x) * 4 + 3] - B[(y * bx[2] + x) * 4 + 3]) / 255; if (a > 0.05) { col[x] += a; cy[x] += a * y; } }
      for (let x = 0; x < bx[2]; x++) { // each run of filled columns is one dot
        if (col[x] < 0.5) continue; let s = 0, sx = 0, sy = 0; for (; x < bx[2] && col[x] >= 0.5; x++) { s += col[x]; sx += col[x] * x; sy += cy[x]; }
        const r = Math.sqrt(s / Math.PI) / q; if (r > m.size * 0.03) dots.push({ x: (sx / s + 0.5 + bx[0]) / q + x0, y: (sy / s + 0.5 + bx[1]) / q + y0, r });
      }
    });
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    const letters = m.letters.map((L) => { const ch = PLAIN[L.ch] && L.ch !== "й" ? PLAIN[L.ch] : L.ch; put(L, ch); const t = g.measureText(ch); return { ch: L.ch, x: L.x, y: L.y, s: L.s || m.size, l: L.x - t.actualBoundingBoxLeft, r: L.x + t.actualBoundingBoxRight }; }); // l, r: where the ink really begins and ends, tips may hang over the next letter
    const im = g.getImageData(0, 0, w, h).data, px = new Uint8Array(w * h); for (let i = 0; i < px.length; i++) px[i] = im[i * 4 + 3];
    return { px, w, h, q, x0, y0, pad, size: m.size, letters, dots };
  }

  /* step two, in a side thread: distance to the outline, number of the letter, the way molten glass runs through it.
     The function stands on its own: its text is what the thread gets */
  function bake(R) {
    const { px, w, h, q, x0, y0, pad, size, letters, dots } = R, n = w * h, INF = 1e20, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    function edt1(f, d, v, z, n) { // squared distance transform of one line (Felzenszwalb, Huttenlocher)
      v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1, k = 0; q < n; q++) {
        let s;
        do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = f[r] + (q - r) * (q - r); }
    }
    function edt(g) {
      const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1);
      for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1(f, d, v, z, h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
      for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = g[o + x]; edt1(f, d, v, z, w); for (let x = 0; x < w; x++) g[o + x] = Math.sqrt(d[x]); }
    }
    const a = new Float64Array(n), b = new Float64Array(n);
    for (let i = 0; i < n; i++) { const v = px[i] / 255; a[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, 0.5 - v) ** 2; b[i] = v >= 1 ? INF : v <= 0 ? 0 : Math.max(0, v - 0.5) ** 2; }
    edt(a); edt(b);
    for (let i = 0; i < n; i++) a[i] = (a[i] - b[i]) / q;
    for (let k = 0; k < 2; k++) { // a touch of blur: smooth bevels instead of pixel steps
      for (let y = 0; y < h; y++) { const o = y * w; for (let x = 2; x < w - 2; x++) b[o + x] = (a[o + x - 2] + a[o + x + 2] + 4 * (a[o + x - 1] + a[o + x + 1]) + 6 * a[o + x]) / 16; b[o] = b[o + 1] = a[o]; b[o + w - 1] = b[o + w - 2] = a[o + w - 1]; }
      for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) a[o + x] = y < 2 || y > h - 3 ? b[o + x] : (b[o + x - 2 * w] + b[o + x + 2 * w] + 4 * (b[o + x - w] + b[o + x + w]) + 6 * b[o + x]) / 16; }
    }

    /* per letter: ink box, centre, number; letters on several rows are told apart by the nearest box */
    const boxes = letters.map((L, i) => {
      const p = letters[i - 1], n = letters[i + 1], lo = p && p.y === L.y ? (p.r + L.l) / 2 : L.l - 3, hi = n && n.y === L.y ? (L.r + n.l) / 2 : L.r + 3, X0 = Math.max(0, Math.round((lo - x0) * q)), X1 = Math.min(w, Math.round((hi - x0) * q)), Y0 = Math.max(0, Math.floor((L.y - y0 - L.s * (L.ch > "\u3000" ? 0.94 : 0.8)) * q)), Y1 = Math.min(h, Math.ceil((L.y - y0 + L.s * 0.26) * q));
      let l = 1e9, r = -1, t = 1e9, d = -1, s = 0, sx = 0, sy = 0;
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (px[y * w + x] > 127) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > d) d = y; s++; sx += x; sy += y; }
      const f = (v, o) => v / q + o;
      return { ch: L.ch, x0: f(l, x0), x1: f(r + 1, x0), y0: f(t, y0), y1: f(d + 1, y0), cx: f(sx / s, x0), cy: f(sy / s, y0), area: s / q / q, base: L.y, row: L.y };
    });
    const rows = [...new Set(boxes.map((k) => k.row))], cuts = rows.map((r) => boxes.map((k, i) => ({ k, i })).filter((o) => o.k.row === r));
    const idAt = new Uint8Array(w * rows.length);
    cuts.forEach((R, ri) => { for (let x = 0, j = 0; x < w; x++) { const X = x / q + x0; while (j < R.length - 1 && X > (R[j].k.x1 + R[j + 1].k.x0) / 2) j++; idAt[ri * w + x] = R[j].i; } });
    const rowOf = (y) => { const Y = y / q + y0; let k = 0; while (k < rows.length - 1 && Y > rows[k] + size * 0.1) k++; return k; };

    /* the way of molten glass: a wave that runs along the strokes from the left bottom end of every letter (fast sweeping, so its front is round) */
    const D = 4, lw = Math.ceil(w / D), lhh = Math.ceil(h / D), st = D / q, start = size * 0.34, FAR = 1e9, way = new Float32Array(lw * lhh).fill(FAR), own = new Int16Array(lw * lhh).fill(-1); let maxWay = 0;
    boxes.forEach((B, i) => {
      const X0 = Math.max(0, Math.floor((B.x0 - x0) * q / D)), X1 = Math.min(lw - 1, Math.ceil((B.x1 - x0) * q / D)), Y0 = Math.max(0, Math.floor((B.y0 - y0) * q / D)), Y1 = Math.min(lhh - 1, Math.ceil((B.y1 - y0) * q / D)), ri = rows.indexOf(B.row) * w;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (px[Math.min(h - 1, y * D + 2) * w + Math.min(w - 1, x * D + 2)] > 100 && idAt[ri + Math.min(w - 1, x * D + 2)] === i) own[y * lw + x] = i; // neighbours may stand so close that their tips get into this box
      const at = (x, y) => x < X0 || x > X1 || y < Y0 || y > Y1 || own[y * lw + x] !== i ? FAR : way[y * lw + x];
      const pass = (sx, sy) => { let moved = false; for (let y = sy > 0 ? Y0 : Y1; y >= Y0 && y <= Y1; y += sy) for (let x = sx > 0 ? X0 : X1; x >= X0 && x <= X1; x += sx) {
        const o = y * lw + x; if (own[o] !== i) continue; const a = Math.min(at(x - 1, y), at(x + 1, y)), b = Math.min(at(x, y - 1), at(x, y + 1)), m = Math.min(a, b); if (m === FAR) continue;
        const v = Math.abs(a - b) >= st ? m + st : (a + b + Math.sqrt(2 * st * st - (a - b) * (a - b))) / 2; if (v < way[o] - 0.01) { way[o] = v; moved = true; } } return moved; };
      B.way0 = B.way = i * start;
      for (let x = X0; x <= X1; x++) for (let y = Y1; y >= Y0; y--) { // a second start only if some part is still dry
        const o = y * lw + x; if (own[o] !== i || way[o] < FAR) continue; way[o] = i * start;
        for (let k = 0, go = true; go && k < 40; k++) { go = false; for (const [sx, sy] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) go = pass(sx, sy) || go; }
      }
      for (let o = 0; o < way.length; o++) if (own[o] === i && way[o] > B.way) B.way = way[o]; maxWay = Math.max(maxWay, B.way);
    });
    { // the page around the letters gets the value of the nearest stroke, so the glow of hot amber runs along with it
      const N8 = [-1, 1, -lw, lw, -lw - 1, -lw + 1, lw - 1, lw + 1], wet = new Uint8Array(way.length); let front = []; for (let o = 0; o < way.length; o++) if (own[o] >= 0) { wet[o] = 1; front.push(o); }
      while (front.length) { const nx = []; for (const o of front) { const x = o % lw, y = (o / lw) | 0; for (let k = 0; k < 4; k++) { const X = x + [1, -1, 0, 0][k], Y = y + [0, 0, 1, -1][k], n2 = Y * lw + X; if (X < 0 || Y < 0 || X >= lw || Y >= lhh || way[n2] < FAR) continue; way[n2] = way[o]; nx.push(n2); } } front = nx; }
      for (let pass = 0; pass < 5; pass++) { const src = way.slice(); for (let y = 1; y < lhh - 1; y++) for (let x = 1; x < lw - 1; x++) { const o = y * lw + x; if (!wet[o]) way[o] = (src[o] * 2 + src[o - 1] + src[o + 1] + src[o - lw] + src[o + lw]) / 6; } }
      for (let ring = 0; ring < 2; ring++) { const add = []; for (let y = 1; y < lhh - 1; y++) for (let x = 1; x < lw - 1; x++) { const o = y * lw + x; if (wet[o]) continue; let s = 0, n = 0; for (const k of N8) if (wet[o + k]) { s += way[o + k]; n++; } if (n) add.push([o, s / n]); } for (const [o, v] of add) { way[o] = v; wet[o] = 1; } } // right at the outline only the own letter counts, otherwise its tips get wet too early
    }
    const smoothUp = (() => { // from the coarse grid to pixels with a soft curve instead of facets
      const taps = (n, m) => { const ix = new Int32Array(n * 4), k = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const f = i / D - 0.375, b = Math.floor(f), u = f - b, v = 1 - u; [v * v * v / 6, (3 * u * u * u - 6 * u * u + 4) / 6, (3 * v * v * v - 6 * v * v + 4) / 6, u * u * u / 6].forEach((c, j) => { ix[i * 4 + j] = clamp(b - 1 + j, 0, m - 1); k[i * 4 + j] = c; }); } return { ix, k }; };
      const X = taps(w, lw), Y = taps(h, lhh), mid = new Float32Array(w * lhh), out = new Float32Array(n);
      for (let y = 0; y < lhh; y++) for (let x = 0; x < w; x++) { const j = x * 4, r = y * lw; mid[y * w + x] = way[r + X.ix[j]] * X.k[j] + way[r + X.ix[j + 1]] * X.k[j + 1] + way[r + X.ix[j + 2]] * X.k[j + 2] + way[r + X.ix[j + 3]] * X.k[j + 3]; }
      for (let y = 0; y < h; y++) { const j = y * 4, [a, b, c, d] = [0, 1, 2, 3].map((q) => Y.ix[j + q] * w), [ka, kb, kc, kd] = [0, 1, 2, 3].map((q) => Y.k[j + q]), o = y * w; for (let x = 0; x < w; x++) out[o + x] = mid[a + x] * ka + mid[b + x] * kb + mid[c + x] * kc + mid[d + x] * kd; }
      return out;
    })();

    /* packed as half floats, the way the graphics card keeps them */
    const data = new Uint16Array(n * 4), F = new Float32Array(1), U = new Uint32Array(F.buffer), half = (v) => { F[0] = v; const u = U[0], e = (u >> 23) & 255, s = (u >> 16) & 32768; return e < 113 ? s : e > 142 ? s | 31743 : s | ((e - 112) << 10) | ((u >> 13) & 1023); };
    for (let y = 0; y < h; y++) { const ri = rowOf(y) * w; for (let x = 0; x < w; x++) { const o = y * w + x, i = o * 4; data[i] = half(a[o]); data[i + 1] = half(idAt[ri + x]); data[i + 2] = half(smoothUp[o]); } }
    const edge = (f, k) => f(...boxes.map((b) => b[k]));
    return { data, tw: w, th: h, x: x0, y: y0, w: w / q, h: h / q, letters: boxes, box: [edge(Math.min, "x0"), edge(Math.min, "y0"), edge(Math.max, "x1"), edge(Math.max, "y1")], dots, maxWay, pad, size };
  }

  function buildName(m, maxW) {
    const R = raster(m, maxW);
    return new Promise((res) => {
      let w = null, url = ""; const here = () => { end(); res(bake(R)); }, end = () => { if (w) w.terminate(); w = null; if (url) URL.revokeObjectURL(url); url = ""; };
      try { // no thread (old browser, strict rules)? Then right here, it takes a quarter of a second
        url = URL.createObjectURL(new Blob([`const bake=${bake};onmessage=(e)=>{const r=bake(e.data);postMessage(r,[r.data.buffer]);};`], { type: "text/javascript" })); w = new Worker(url);
        w.onmessage = (e) => { end(); res(e.data); }; w.onerror = (e) => { e.preventDefault(); if (w) here(); }; w.postMessage(R);
      } catch (e) { here(); }
    });
  }

  /* ==========================================================
     Engine
     ========================================================== */
  function create(o, old) { // old: the state of an engine whose graphics context was lost
    const wgl = context(o.world, false), ggl = wgl && context(o.glass, true);
    if (!wgl || !ggl) return null;

    const S = old || {
      W: 1, H: 1, dpr: 1, level: 0, time: 0, camX: 0, camY: 0, camZ: 1500, camZ0: 1500, mx: 0, my: 0,
      night: 0, walls: [], cur: null, lift: 70, hall: false, fly: 0, floorY: 0, ceilY: 0, hud: [], live: null, shards: null, big: null, cover: null, phone: null, signs: null, orb: null, bulb: null, spray: null, deep: null, inside: false, pool: 0, // deep: the inside of the amber (deep.js), it covers the white world or shows through a window in the ball; big: the amber poured into a screen, cover: the amber over the whole window, with the menu in it, phone: the drop as a slab with a screen, pool: how much of the drop is in one of them; bulb: where the light of the lamp comes from while there is no drop, spray: small drops that belong to nobody; signs: letters of glass in the air; orb: the ball that swallows the camera
      melt: { r: 0, on: 0, top: 0, bottom: 0, front: 0, drain: new Float32Array(NL) },
      calm: 1, hot: 0, lamp: 1, balls: [], plate: null, wob: { a: 3, f: 0.02, t: 0 }, stretch: { x: 1, y: 0, s: 0 }, R0: 150, R: 150, flat: 0.8, ms: 16, sun: [-1.0, -0.86],
    };
    S.walls.forEach((w) => { w.g = {}; });

    /* a wall: h = way from the eye, the rest in page pixels. slabs: null = endless wall, else [text, screen]; sh: how far they have slid apart; tone: 0 = white letters, else black ones and how far their light reaches at night */
    function wall(id, more) {
      const w = Object.assign({ id, on: true, h: S.camZ, name: null, at: { x: 0, y: 0 }, heights: new Float32Array(NL), T: 0.01, solids: [], slabs: null, sh: [[0, 0], [0, 0]], corner: 26, th: 64, hole: { x: 0, y: 0, r: 0, heat: 0 }, shot: null, ink: null, tone: 0, tint: [0.03, 0.03, 0.04], end: false, far: 6.4, g: {} }, more);
      S.walls.push(w); return w;
    }

    /* both canvases compile at the same time. The even versions are lighter, they work once all letters stand at one height */
    const P = {
      floor: wgl.program(SL.FULL, SL.WORLD(["FLOOR"])), flat: wgl.program(SL.FULL, SL.WORLD(["FLAT"])), letters: wgl.program(SL.FULL, SL.WORLD(["LETTERS"])), shadow: wgl.program(SL.FULL, SL.SHADOW(["STEPS 26"])),
      melt: ggl.program(SL.QUAD, SL.MELT_FS),
      lettersEven: wgl.program(SL.FULL, SL.WORLD(["EVEN", "LETTERS"])), shadowEven: wgl.program(SL.FULL, SL.SHADOW(["EVEN", "STEPS 18"])), blocks: wgl.program(SL.FULL, SL.WORLD(["EVEN", "BLOCKS"])), plate: ggl.program(SL.QUAD, SL.PLATE_FS),
    };
    const SIZES = [1, 4, 6, 8, NB], sized = (key, n) => P[key + SIZES.find((k) => k >= Math.min(n, NB))]; // one version per number of balls
    for (const n of SIZES) { P["drop" + n] = ggl.program(SL.QUAD, SL.FIXED(SL.DROP_FS, n)); if (n > 1 && n !== 8) P["caustic" + n] = wgl.program(SL.FIXED(SL.CAUSTIC_VS, n), SL.CAUSTIC_FS); }
    P.caustic1 = P.caustic4; P.caustic8 = P["caustic" + NB];
    const first = { w: wgl.list.length, g: ggl.list.length }; let full = false, more = false; // full: all programs of the first screen are ready, more: those of the flight too
    /* everything behind the first wall is built while the visitor watches the intro. extra: more of such steps; gap: the pause between two of them in ms, so that nothing on the screen stumbles */
    async function second(extra = [], gap = 0) {
      const nap = () => gap ? new Promise((r) => setTimeout(r, gap)) : 0, W = (k, ...d) => () => { P[k] = wgl.program(SL.FULL, SL.WORLD(["EVEN", ...d])); }, B = (k, f) => () => { P[k] = ggl.program(SL.QUAD, f); };
      for (const f of [W("hall", "HALL"), W("face", "FACE"), W("faceHole", "HOLE", "FACE"), W("lettersHole", "HOLE", "LETTERS"), B("big", SL.BIG_FS), B("phone", SL.PHONE_FS), B("sign", SL.SIGN_FS), B("orb", SL.ORB_FS), B("shard", SL.SHARD_FS), ...extra]) { await nap(); f(); }
      await poll(() => wgl.linked(wgl.list) && ggl.linked(ggl.list)); for (const g of [wgl, ggl]) for (const o of g.list) if (!o.u) { g.finish1(o); await nap(); } more = true;
    }

    /* the driver finishes a program only when it is used for the first time, and that takes a few frames: one by one, into a tiny picture, while nothing moves yet */
    let seenX = null, tiny = null; const cold = ["hall", "face", "faceHole", "lettersHole", "big", "shard", "phone", "sign", "orb"], UNIT = [1, 0, 0, 0, 1, 0, 0, 0, 1], TEST = { // the smallest scene for each of them
      big: (x, y) => pool({ x, y, z: 0, hz: 9, hw: x, hh: y, c: 9 }, 0), shard: (x, y) => shard({ x, y, z: 0, r: S.W, box: [0, 0, S.W, S.H, 1], A: new Float32Array([1e-4, 0, 0, 0, 1e-4, 0, 0, 0, 1e-4]), c: [0, 0, 0], pn: new Float32Array(40).fill(99), off: 0, ball: 1 }, 0),
      phone: (x, y) => phone({ x, y, z: 0, R: UNIT, hw: x, hh: y, hz: 9, c: 9, e: 9, rim: 4, on: 1, swell: 0, lod: 0 }, 0), sign: (x, y) => sign({ x, y, z: 0, R: UNIT, hw: x, hh: y, hz: 9, e: 5, id: 0, k: 1, cx: 0, cy: 0, own: 0, wall: S.walls[0] }, 0), orb: (x, y) => orb({ x, y, z: 0, r: x, open: 0, soft: 0.1, hot: 0 }, 0) };
    function warm() {
      const k = more && seenX && cold.shift(); if (!k) return false; const gl = wgl;
      if (TEST[k]) { const f = ggl.createFramebuffer(), t = ggl.tex(ggl.LINEAR, ggl.CLAMP_TO_EDGE); ggl.texStorage2D(ggl.TEXTURE_2D, 1, ggl.RGBA8, 8, 8); ggl.bindFramebuffer(ggl.FRAMEBUFFER, f); ggl.framebufferTexture2D(ggl.FRAMEBUFFER, ggl.COLOR_ATTACHMENT0, ggl.TEXTURE_2D, t, 0); ggl.viewport(0, 0, 8, 8); place(); TEST[k](S.W / 2, S.H / 2); ggl.bindFramebuffer(ggl.FRAMEBUFFER, null); ggl.flush(); return true; }
      if (!tiny) { tiny = [gl.RGBA8, gl.hf ? gl.RGBA16F : gl.RGBA8].map((f) => { const b = gl.createFramebuffer(), t = gl.tex(gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texStorage2D(gl.TEXTURE_2D, 1, f, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return b; }); }
      light(seenX, P[k], k === "hall" ? null : S.walls[0]); gl.bindFramebuffer(gl.FRAMEBUFFER, tiny[k === "hall" ? 1 : 0]); gl.viewport(0, 0, 8, 8); if (k !== "hall") { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.flush(); return true;
    }

    const EDGE = wgl.CLAMP_TO_EDGE, LIN = wgl.LINEAR, MIP = wgl.LINEAR_MIPMAP_LINEAR;
    const T = { noise: wgl.tex(MIP, wgl.REPEAT), caus: wgl.tex(MIP, EDGE), lamp: wgl.tex(LIN, EDGE), floor: wgl.tex(LIN, EDGE), white: wgl.tex(LIN, EDGE), noName: wgl.tex(LIN, EDGE), live: ggl.tex(MIP, EDGE), noNameG: ggl.tex(LIN, EDGE), noInk: ggl.tex(LIN, EDGE) };
    { // plaster grain: fine noise, slightly softened
      const n = 256, d = new Uint8Array(n * n * 4), r = new Float32Array(n * n);
      for (let c = 0; c < 3; c++) { for (let i = 0; i < r.length; i++) r[i] = Math.random(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += r[((y + j + n) % n) * n + ((x + i + n) % n)] * (i || j ? 0.6 : 2); d[(y * n + x) * 4 + c] = clamp((s / 6.8 - 0.5) * 2 + 0.5) * 255; } }
      wgl.bindTexture(wgl.TEXTURE_2D, T.noise); wgl.texImage2D(wgl.TEXTURE_2D, 0, wgl.RGBA8, n, n, 0, wgl.RGBA, wgl.UNSIGNED_BYTE, d); wgl.generateMipmap(wgl.TEXTURE_2D);
      wgl.bindTexture(wgl.TEXTURE_2D, T.white); wgl.texImage2D(wgl.TEXTURE_2D, 0, wgl.RGBA, 1, 1, 0, wgl.RGBA, wgl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      for (const [gl, t] of [[wgl, T.noName], [ggl, T.noNameG]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array([900, 0, 0, 0])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); } // a wall without a name
      for (const t of [T.noInk, T.live]) { ggl.bindTexture(ggl.TEXTURE_2D, t); ggl.texImage2D(ggl.TEXTURE_2D, 0, ggl.RGBA, 1, 1, 0, ggl.RGBA, ggl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); }
    }
    const aniso = [wgl, ggl].map((gl) => gl.getExtension("EXT_texture_filter_anisotropic"));
    // the net of light rays for the caustics
    const GN = o.lite ? 52 : 66, vb = new Float32Array((GN + 1) * (GN + 1) * 2), ib = new Uint16Array(GN * GN * 6);
    for (let y = 0, k = 0; y <= GN; y++) for (let x = 0; x <= GN; x++) { vb[k++] = x / GN * 2 - 1; vb[k++] = y / GN * 2 - 1; }
    for (let y = 0, k = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const a = y * (GN + 1) + x, b = a + 1, c = a + GN + 1, d = c + 1; ib.set([a, b, c, b, d, c], k); k += 6; }
    const vaoG = wgl.createVertexArray(), vao0 = wgl.createVertexArray();
    wgl.bindVertexArray(vaoG); wgl.bindBuffer(wgl.ARRAY_BUFFER, wgl.createBuffer()); wgl.bufferData(wgl.ARRAY_BUFFER, vb, wgl.STATIC_DRAW); wgl.enableVertexAttribArray(0); wgl.vertexAttribPointer(0, 2, wgl.FLOAT, false, 0, 0);
    wgl.bindBuffer(wgl.ELEMENT_ARRAY_BUFFER, wgl.createBuffer()); wgl.bufferData(wgl.ELEMENT_ARRAY_BUFFER, ib, wgl.STATIC_DRAW); wgl.bindVertexArray(vao0);

    /* side pictures: the lit ground, caustics, shadow of the lamp; every wall keeps its own shadow of the daylight */
    const side = { floor: { t: T.floor, d: 2, hdr: true }, caus: { t: T.caus, d: o.lite ? 2.2 : 1.6, hdr: true }, lamp: { t: T.lamp, d: 3 } };
    for (const k in side) { side[k].f = wgl.createFramebuffer(); side[k].w = side[k].h = 0; }
    const LEVELS = [[1, 1], [0.90, 0.86], [0.80, 0.74], [0.70, 0.62], [0.60, 0.52], [0.50, 0.44]]; // sharpness of the white world and of the glass

    function resize(W, H) {
      S.W = W; S.H = H; S.dpr = Math.min(window.devicePixelRatio || 1, o.lite ? 1.5 : 2);
      S.R = S.R0 = clamp(Math.min(W * 0.107, H * 0.19), 58, 176);
      S.camZ = S.camZ0 = clamp(Math.max(W, H) * 1.02, 900, 1900); S.floorY = H * 1.09; S.ceilY = -H * 0.50;
      fit();
    }
    function size(q, w, h) { // a side picture gets its size
      const gl = wgl; if (q.w === w && q.h === h) return; q.w = w; q.h = h; q.sig = ""; gl.bindTexture(gl.TEXTURE_2D, q.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (!q.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
      else if (gl.hf) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function fit() {
      for (const [cv, l] of [[o.world, LEVELS[S.level][0]], [o.glass, LEVELS[S.level][1]]]) { const q = l * (S.rush && S.level < 3 ? 0.84 : 1), w = Math.round(S.W * S.dpr * q), h = Math.round(S.H * S.dpr * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
      for (const n in side) { const q = side[n]; size(q, Math.max(2, Math.round(S.W / q.d)), Math.max(2, Math.round(S.H / q.d))); }
    }

    /* ---------- pictures ---------- */
    function setName(w, N, at) {
      w.name = N; w.at = at; if (w.g.key) w.g.key.sig = "";
      for (const [gl, k] of [[wgl, "nameW"], [ggl, "nameG"]]) { const t = w.g[k] || (w.g[k] = gl.tex(gl.LINEAR, gl.CLAMP_TO_EDGE)); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N.tw, N.th, 0, gl.RGBA, gl.HALF_FLOAT, N.data); }
    }
    function setInk(w, cv, rect) { // rect: where this drawing lies on the page
      w.ink = rect; const gl = ggl, t = w.g.ink || (w.g.ink = gl.tex(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE)); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); if (aniso[1]) gl.texParameterf(gl.TEXTURE_2D, aniso[1].TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    function setLive(cv) { const gl = ggl; gl.bindTexture(gl.TEXTURE_2D, T.live); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); } // the moving inside of the project in front of you
    function setShot(w, im, tone) { const gl = wgl, t = w.g.shot || (w.g.shot = gl.tex(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE)); w.shotW = im.width; w.tint = tone || [0.03, 0.03, 0.04]; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); }

    function patchShot(w, cv, x, y) { const gl = wgl; if (!w.g.shot) return; gl.bindTexture(gl.TEXTURE_2D, w.g.shot); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGB, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); } // running numbers are drawn into the screenshot itself

    /* ---------- camera maths ---------- */
    const onPlane = (sx, sy, z) => ({ x: sx + (S.camX - sx) * z / S.camZ, y: sy + (S.camY - sy) * z / S.camZ }); // what lies under a screen point at height z
    const onScreen = (x, y, z) => { const k = z / S.camZ; return { x: (x - S.camX * k) / (1 - k), y: (y - S.camY * k) / (1 - k), k: 1 / (1 - k) }; };
    const seen = (w, x, y, z) => { const k = S.camZ / Math.max(w.h - z, 1); return { x: S.camX + (x - S.camX) * k, y: S.camY + (y - S.camY) * k, k }; }; // a point of a wall, z above its face, on the screen
    const zOf = (w) => S.camZ - w.h; // where its face stands for the glass

    /* ---------- uniforms ---------- */
    const bA = new Float32Array(NB * 4), bK = new Float32Array(NB), bR = new Float32Array(NB), lA = new Float32Array(NL * 4), M3 = new Float32Array(9), sA = new Float32Array(NS * 4), sB = new Float32Array(NS * 4), fA = new Float32Array(NF * 4), bub = new Float32Array(28), NOBUB = new Float32Array(28), hA = new Float32Array(NH * 4), hB = new Float32Array(NH * 4), hC = new Float32Array(NH * 4);
    const SEED = [[-0.42, 0.20, 0.10, 0.052], [0.30, -0.38, -0.12, 0.036], [0.16, 0.46, 0.05, 0.026], [-0.22, -0.46, 0.16, 0.022], [0.52, 0.14, -0.05, 0.030], [-0.58, -0.10, -0.1, 0.018], [0.05, -0.12, 0.3, 0.014]];

    function common(gl, u, cv, w, still) { // w: the wall; the glass (gl = ggl) looks at it from the camera's own place; still: without the shift of the slabs
      const h = gl === wgl && w ? w.h : S.camZ; gl.uniform2f(u.uR, S.W, S.H); gl.uniform1f(u.uPx, cv.width / S.W); gl.uniform1f(u.uK, h / S.camZ); gl.uniform3f(u.uCam, S.camX, S.camY, h); gl.uniform1f(u.uN, S.night);
      if (u.uT) { const N = w && w.name, [x, y] = w && !still ? w.sh[0] : [0, 0]; gl.uniform1f(u.uT, N ? Math.max(w.T, 0.01) : 0.01); if (w && u.uLh) gl.uniform1fv(u.uLh, w.heights); if (N) gl.uniform4f(u.uNr, w.at.x + N.x + x, w.at.y + N.y + y, N.w, N.h); else gl.uniform4f(u.uNr, -9e3, -9e3, 9, 9); }
    }
    const nameOf = (gl, w) => { const N = w && w.name; return gl === wgl ? (N ? w.g.nameW : T.noName) : N ? w.g.nameG : T.noNameG; };
    function solids(gl, u, l, dx = 0, dy = 0) {
      const n = Math.min(l.length, NS); for (let i = 0; i < n; i++) { const k = l[i], q = i * 4; sA[q] = k.x + dx; sA[q + 1] = k.y + dy; sA[q + 2] = k.w / 2; sA[q + 3] = k.h / 2; sB[q] = k.c; sB[q + 1] = k.z; sB[q + 2] = k.tone; sB[q + 3] = 0; }
      gl.uniform4fv(u.uS, sA); gl.uniform4fv(u.uSm, sB); gl.uniform1i(u.uNs, n);
    }
    /* one body of glass in its own space, where the squeezed drop is made of true spheres. dz: the wall it is seen from stands closer or farther */
    function balls(gl, u, c, dz = 0) {
      const b0 = c[0], s = b0.main ? S.stretch.s : 0, k = 1 + s, q = Math.sqrt(k), e = 1 / k - q, X = S.stretch.x, Y = S.stretch.y, a = q + e * X * X, b = e * X * Y, d = q + e * Y * Y, f = b0.main ? S.flat : 0.88;
      M3[0] = a; M3[1] = M3[3] = b; M3[4] = d; M3[8] = 1 / f; const n = Math.min(c.length, NB);
      for (let i = 0; i < n; i++) { const w = c[i], x = w.x - b0.x, y = w.y - b0.y, o4 = i * 4; bA[o4] = a * x + b * y; bA[o4 + 1] = b * x + d * y; bA[o4 + 2] = (w.z - b0.z) / f; bA[o4 + 3] = w.r; bK[i] = Math.max(w.k, 1); bR[i] = w.main ? S.R : mix(w.r * 1.05, S.R, w.near || 0); }
      for (let i = n; i < NB; i++) { bA[i * 4] = bA[i * 4 + 1] = bA[i * 4 + 2] = 1e5; bA[i * 4 + 3] = 0; bK[i] = bR[i] = 1; }
      gl.uniform4fv(u.uB, bA); gl.uniform1fv(u.uBk, bK); gl.uniform1i(u.uNb, n); gl.uniformMatrix3fv(u.uM, false, M3); if (u.uFl) { gl.uniform1f(u.uFl, f); gl.uniform1fv(u.uBr, bR); } gl.uniform3f(u.uMc, b0.x, b0.y, b0.z - dz); gl.uniform3f(u.uWb, b0.main ? S.wob.a : 0, S.wob.f, S.wob.t);
    }
    const density = (gl, loc, r) => { const k = 1 / (r * 1.55); gl.uniform3f(loc, 0.13 * k, 1.02 * k, 3.4 * k); };

    /* balls that touch the drop belong to it, the rest are bodies of their own */
    function sort() {
      const main = S.balls.find((b) => b.main), all = S.balls.filter((b) => !b.main), body = main ? [main] : [], loose = []; let left = all;
      for (let go = !!main; go;) { go = false; const rest = []; for (const b of left) { if (body.some((q) => Math.hypot(b.x - q.x, b.y - q.y) < b.r + q.r + Math.max(b.k, q.k) * 1.05)) { body.push(b); go = true; } else rest.push(b); } left = rest; }
      while (left.length) { const g = [left.shift()]; for (let go = true; go;) { go = false; left = left.filter((b) => { if (g.some((q) => Math.hypot(b.x - q.x, b.y - q.y) < b.r + q.r + Math.min(b.k, q.k) * 1.05)) { g.push(b); go = true; return false; } return true; }); } g.sort((a, b) => b.r - a.r); loose.push(g); }
      if (body.length > NB) body.sort((a, b) => (b === main) - (a === main) || b.r - a.r); return { main, body, loose };
    }
    function box(c) { // the part of the screen one body covers
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const m = c[0].main;
      for (const b of c) { const r = b.r * (m ? 1 + S.stretch.s : 1) + (m ? S.wob.a * 1.3 : 0) + b.k * 0.14 + 2; for (const z of [b.z - r, b.z + r]) { const p = onScreen(b.x - r, b.y - r, z), q = onScreen(b.x + r, b.y + r, z); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); } }
      return [Math.max(-2, x0), Math.max(-2, y0), Math.min(S.W + 2, x1), Math.min(S.H + 2, y1)];
    }

    /* ---------- one frame ---------- */
    function lid() { place(); const gl = ggl; gl.viewport(0, 0, o.glass.width, o.glass.height); gl.disable(gl.BLEND); pool(S.cover, smooth(0.42, 1, S.night)); gl.enable(gl.BLEND); } // it covers everything: nothing else has to be drawn
    function draw() {
      if (more && S.cover && S.cover.full) return lid();
      const D = more && S.deep ? S.deep : null, full1 = !!D && D.full, g = sort(), main = g.main, nite = S.night, gl = wgl, walls = full1 ? [] : S.walls.filter((w) => w.on && !w.inner && w.h > S.camZ * 0.04 && w.h < S.camZ * w.far).sort((a, b) => b.h - a.h); // full1: nothing of the white world can be seen any more
      const cur = S.cur = walls.reduce((a, w) => !a || Math.abs(w.h - S.camZ) < Math.abs(a.h - S.camZ) ? w : a, null);
      /* sunset: the light sinks and turns orange before the lamp takes over */
      const dusk = smooth(0, 0.55, nite), out = 1 - smooth(0.28, 0.74, nite), L = [mix(S.sun[0], -2.9, dusk), mix(S.sun[1], -1.0, dusk)], hl = Math.hypot(L[0], L[1]), len = Math.hypot(hl, 1);
      const sk = mix(1, 0.020, smooth(0.1, 0.9, nite)), key = [0.90 * out, mix(0.865, 0.44, dusk) * out, mix(0.81, 0.16, dusk) * out], sky = [mix(0.500, 0.40, nite) * sk, mix(0.522, 0.52, nite) * sk, mix(0.550, 0.78, nite) * sk];
      const big = S.big || S.phone, pool = big ? S.pool : 0, up = S.phone ? Math.max(46, 205 - S.phone.z) : 170, bulb = S.orb ? { x: S.orb.x, y: S.orb.y, z: Math.min(S.orb.z, S.camZ * 0.7), r: S.R0 } : full1 ? { x: S.W / 2, y: S.H / 2, z: 420, r: S.R0 } : !main ? (pool ? { x: big.x, y: big.y, z: big.z + up, r: S.R0 } : S.bulb || null) : pool ? { x: mix(main.x, big.x, pool), y: mix(main.y, big.y, pool), z: mix(main.z, big.z + up, pool), r: Math.max(main.r, 8) } : main;
      const lit = smooth(0.42, 1, nite), lamp = bulb ? lit * S.lamp : 0, moon = smooth(0.6, 1, nite); key[0] += 0.020 * moon; key[1] += 0.027 * moon; key[2] += 0.044 * moon; // moonlight, so the far letters never vanish
      if (full1) { key[1] *= 0.82; key[2] *= 0.50; sky[1] *= 0.80; sky[2] *= 0.50; } // in the amber even the buttons of the screen stand in its light
      const X = { g, main, bulb, pool, L, hl, len, out, lit, lamp, key, sky, reach: 0, near: cur && zOf(cur) < (main ? main.z - 10 : 60) && zOf(cur) > -S.camZ ? cur : null }; seenX = X; // near: the wall that feels the shadow and the light of the drop

      hidden = S.orb && more ? covered(S.orb) : null; if (!full1) { shadows(X, walls); caustics(X); }
      const cw = o.world.width, ch = o.world.height, open = more && S.hall; gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND);
      const last = walls.findIndex((w) => w.end && seen(w, 0, S.floorY, 0).y > S.H && seen(w, 0, S.ceilY, 0).y < 0); // a wall that covers all of the hall already
      if (full1) D.draw(); else if (open && last < 0) hall(X, walls); else if (!walls.some((w) => !w.slabs)) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      walls.forEach((w, i) => { if (i >= last && (more || !w.slabs)) face(X, w, open || i > 0); });
      if (D && !full1) D.draw(); hidden = null;
      if (S.hud.length && full) hud(X);
      glass(g, lamp, lit);
    }

    function shadows(X, walls) { // shadows on the walls: daylight only when something has moved, the lamp every frame
      const gl = wgl, { L, bulb, lamp } = X;
      const cast = (w, q, src, soft, pr, still) => { gl.useProgram(pr.p); const u = pr.u; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); common(gl, u, o.world, w, still); solids(gl, u, w.solids, ...(still ? [0, 0] : w.sh[0])); gl.bind(u.uName, 0, nameOf(gl, w)); gl.uniform2f(u.uSz, q.w, q.h); gl.uniform4f(u.uSrc, ...src); gl.uniform1f(u.uSoft, soft); gl.uniform1f(u.uBev, bevel(w)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      for (const w of walls) {
        if (w.h > S.camZ * 2.6) continue; const q = w.g.key || (w.g.key = { t: wgl.tex(LIN, EDGE), f: wgl.createFramebuffer(), w: 0, h: 0 }); size(q, Math.round(S.W / 2), Math.round(S.H / 2)); w.even = w.heights.every((h) => h === w.T);
        const sg = L.map((v) => v.toFixed(2)).join() + [w.T, w.at.x, w.at.y, ...w.heights, ...w.solids.flatMap((k) => [k.x, k.y, k.w, k.h, k.z])].map((v) => v.toFixed(1)).join(); if (sg !== q.sig) { q.sig = sg; cast(w, q, [L[0], L[1], 0, 0], 0.20, w.even && full ? P.shadowEven : P.shadow, true); }
      }
      X.dark = lamp > 0.004 && X.near && zOf(X.near) > -S.camZ * 0.6 ? X.near : null; if (X.dark) cast(X.dark, side.lamp, [bulb.x, bulb.y, (bulb.z - zOf(X.dark)) * 0.92, 1], 0.13, X.dark.even && full ? P.shadowEven : P.shadow, false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function caustics(X) { // light that has gone through the drop, on the nearest wall
      const gl = wgl, { g, main, L, len, out, lamp, near } = X, q = side.caus, pr = sized("caustic", g.body.length), u = pr.u; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (main && near) {
        const dz = zOf(near), mz = main.z - dz; gl.useProgram(pr.p); common(gl, u, o.world, near); balls(gl, u, g.body, dz); gl.bindVertexArray(vaoG); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); density(gl, u.uSig, S.R); gl.uniform2f(u.uL, L[0], L[1]);
        let r = 0; for (const b of g.body) r = Math.max(r, Math.hypot(b.x - main.x, b.y - main.y) + b.r); r = r * (1 + S.stretch.s) + S.wob.a * 2 + 6; X.reach = r * 2.3 + 60;
        const px = (S.W / q.w) * (S.H / q.h), run = (mode, rad, k) => { gl.uniform1f(u.uMode, mode); gl.uniform1f(u.uRad, rad); gl.uniform1f(u.uK2, k / px); gl.drawElements(gl.TRIANGLES, GN * GN * 6, gl.UNSIGNED_SHORT, 0); };
        run(0, r * 1.12, 1); if (out > 0.01) run(1, r, out * len); if (lamp > 0.01) run(2, r, lamp * 0.5 * (mz / r) ** 2);
        gl.disable(gl.BLEND); gl.bindVertexArray(vao0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, T.caus); gl.generateMipmap(gl.TEXTURE_2D);
    }

    /* everything the light of the white world needs. w: the wall (null = the hall or the screen itself) */
    function light(X, pr, w, cv) {
      const gl = wgl, u = pr.u, { g, main, bulb, L, hl, len, out, lit, lamp, key, sky } = X, nite = S.night, dz = w ? zOf(w) : 0, k = lit * 3.4, ag = mix(0.875, 0.15, nite), al = mix(0.985, 0.42, nite), N = w && w.name, p = w === X.near && w ? S.phone && S.phone.shade > 0 ? S.phone : S.plate : null, mine = w && w === X.near;
      gl.useProgram(pr.p); common(gl, u, cv || o.world, w); if (u.uName) gl.bind(u.uName, 0, nameOf(gl, w)); gl.bind(u.uCaus, 1, T.caus); gl.bind(u.uNoise, 2, T.noise); gl.bind(u.uKeyT, 3, w && w.g.key ? w.g.key.t : T.white); gl.bind(u.uLampT, 4, w && w === X.dark ? T.lamp : T.white); gl.bind(u.uFloor, 5, T.floor);
      gl.uniform2f(u.uL, L[0], L[1]); gl.uniform3f(u.uD, L[0] / len, L[1] / len, 1 / len); gl.uniform3f(u.uLu, L[0] / hl, L[1] / hl, 1 / len); gl.uniform1f(u.uDay, out); gl.uniform2f(u.uReach, mine ? X.reach : 0, (lit > 0 ? lamp / lit : 0) * (w && w.slabs ? 0.62 : 1)); gl.uniform2f(u.uSh, ...(w ? w.sh[0] : [0, 0]));
      if (u.uPour) { const on = S.melt.on && S.melt.wall === w; gl.uniform4f(u.uPour, on ? S.melt.front : -1e4, on ? S.pour || 0 : 0, N ? N.pad : 1, N ? N.size * 0.29 : 1); if (on && N) { lA.fill(0); N.letters.slice(0, NL).forEach((l, i) => { lA[i * 4] = w.at.x + l.cx; lA[i * 4 + 1] = w.at.y + l.cy; lA[i * 4 + 2] = (l.x1 - l.x0) / 2; lA[i * 4 + 3] = smooth(l.way0, l.way, S.melt.front); }); } gl.uniform4fv(u.uLt, lA); }
      const free = X.free || (X.free = [...g.loose.flat(), ...(S.shards || []), ...(S.signs || []), ...(S.lights || [])].sort((a, b) => b.r - a.r)), n = mine ? Math.min(free.length, NF) : 0; for (let i = 0; i < n; i++) { const b = free[i]; fA[i * 4] = b.x; fA[i * 4 + 1] = b.y; fA[i * 4 + 2] = b.z - dz; fA[i * 4 + 3] = b.r; }
      gl.uniform3f(u.uKey, ...key); gl.uniform3f(u.uSky, ...sky); gl.uniform1f(u.uBev, bevel(w)); gl.uniform3f(u.uGlow, k, 0.40 * k, 0.085 * k); gl.uniform4fv(u.uF, fA); gl.uniform1i(u.uNf, n);
      if (main && main.z - dz > 1) gl.uniform4f(u.uMain, main.x, main.y, main.z - dz, main.r); else gl.uniform4f(u.uMain, -9e3, -9e3, 1, 1);
      if (bulb && bulb.z - dz > 1) gl.uniform4f(u.uLamp, bulb.x, bulb.y, (bulb.z - dz) * 0.92, Math.max(S.R0 * mix(1.62, 1.85, S.wide || 0) * (1 + X.pool * 0.75), S.phone ? S.phone.hh * 1.75 * S.phone.shade : 0)); else gl.uniform4f(u.uLamp, -9e4, -9e4, 1, 1);
      if (p) { gl.uniform4f(u.uPl, p.x, p.y, p.z - dz, p.hz); gl.uniform4f(u.uPs, p.hw, p.hh, p.c, p.shade == null ? 1 : p.shade); } else gl.uniform4f(u.uPs, 1, 1, 0, 0);
      gl.uniform3f(u.uAG, ag * 0.992, ag, ag * 1.006); gl.uniform3f(u.uAL, al, al * 0.996, al * 0.985); gl.uniform1f(u.uTone, w && w.tone ? w.tone : 0); gl.uniform1f(u.uBow, mine ? 1 : 0); gl.uniform1f(u.uHaze, w ? 1 - Math.exp(-Math.max(w.h / S.camZ - 1, 0) * 0.42) : 0); return u;
    }
    /* the ball that rolls up to the camera hides the middle of the picture: only what is left around it gets drawn. hidden: a rectangle that lies safely inside its outline */
    let hidden = null;
    function covered(b) { const g = Math.min(b.r / (S.camZ - b.z), 0.999), c = onScreen(b.x, b.y, b.z), a = Math.asin(g), t = Math.atan(Math.hypot(c.x - S.camX, c.y - S.camY) / S.camZ), r = S.camZ * (t - a < -1.5 ? 99 : Math.tan(t) - Math.tan(t - a)) * 0.95 - 4, l = Math.hypot(S.W, S.H), x = r * S.W / l, y = r * S.H / l; return x < 60 ? null : [c.x - x, c.y - y, c.x + x, c.y + y]; }
    const beside = (r, h, f) => { if (!h || r[0] >= h[2] || r[2] <= h[0] || r[1] >= h[3] || r[3] <= h[1]) return f(...r); const y0 = Math.max(r[1], h[1]), y1 = Math.min(r[3], h[3]); f(r[0], r[1], r[2], y0); f(r[0], y1, r[2], r[3]); f(r[0], y0, h[0], y1); f(h[2], y0, r[2], y1); };
    const part = (x0, y0, x1, y1) => beside([x0, y0, x1, y1], hidden && hidden.map((v) => v * o.world.width / S.W), piece);
    const piece = (x0, y0, x1, y1) => { const gl = wgl, cw = o.world.width, ch = o.world.height; x0 = clamp(Math.floor(x0), 0, cw); x1 = clamp(Math.ceil(x1), 0, cw); y0 = clamp(Math.floor(y0), 0, ch); y1 = clamp(Math.ceil(y1), 0, ch); if (x1 <= x0 || y1 <= y0) return; gl.scissor(x0, ch - y1, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); }; // device pixels, y down
    const win = (w, q, z0, z1, m) => { const l = [seen(w, q[0], q[1], z0), seen(w, q[2], q[3], z0), seen(w, q[0], q[1], z1), seen(w, q[2], q[3], z1)]; return [Math.min(l[0].x, l[2].x) - m, Math.min(l[0].y, l[2].y) - m, Math.max(l[1].x, l[3].x) + m, Math.max(l[1].y, l[3].y) + m]; }; // the window on the screen that a raised box fills

    function hall(X, walls) { // the room behind the walls is soft, half size is enough
      const gl = wgl, q = side.floor, u = light(X, P.hall, null, { width: q.w }); let n = 0;
      for (const w of [...walls].reverse()) if (w.slabs) w.slabs.forEach((b, i) => { if (n >= NH || w.h > S.camZ * 4.6) return; const [dx, dy] = w.sh[i], c = i && w.shot ? w.tint : S.night > 0.5 ? [0.02, 0.018, 0.018] : [0.66, 0.67, 0.68], a = 1 - smooth(3.4, 4.6, w.h / S.camZ); hA.set([b.x + dx, b.y + dy, b.w / 2, b.h / 2], n * 4); hB.set([zOf(w), w.th, w.corner, a], n * 4); hC.set([...c, 0], n * 4); n++; });
      gl.uniform4fv(u.uHb, hA); gl.uniform4fv(u.uHz, hB); gl.uniform4fv(u.uHc, hC); gl.uniform1i(u.uNh, n); gl.uniform4f(u.uHf, S.floorY, S.ceilY, S.fly, Math.max(S.W, S.H) * 0.9);
      gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, o.world.width, o.world.height); gl.uniform2f(light(X, P.flat, null).uEnd, -1e6, 1e6); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* one wall: its ground (half size), the face with its openings, over it the name, then every button in a small window of its own */
    function face(X, w, over) {
      const gl = wgl, cw = o.world.width, ch = o.world.height, px = cw / S.W, N = w.name, [dx, dy] = w.sh[0], fl = side.floor, hole = w.hole.r > 1; let a = [0, 0, S.W, S.H];
      if (w.slabs) { a = [1e9, 1e9, -1e9, -1e9]; w.slabs.forEach((b, i) => { const [x, y] = w.sh[i], r = win(w, [b.x + x - b.w / 2, b.y + y - b.h / 2, b.x + x + b.w / 2, b.y + y + b.h / 2], 0, -w.th, 3); a = [Math.min(a[0], r[0]), Math.min(a[1], r[1]), Math.max(a[2], r[2]), Math.max(a[3], r[3])]; }); if (a[2] < 0 || a[3] < 0 || a[0] > S.W || a[1] > S.H) return; }
      gl.enable(gl.SCISSOR_TEST);
      { const u = light(X, P.floor, w, { width: fl.w }), k = fl.w / S.W; solids(gl, u, w.solids, dx, dy); gl.bindFramebuffer(gl.FRAMEBUFFER, fl.f); gl.viewport(0, 0, fl.w, fl.h); beside(a.map((v) => v * k), hidden && hidden.map((v) => v * k), (p, q, r, s) => { const x0 = clamp(Math.floor(p) - 1, 0, fl.w), y0 = clamp(Math.floor(q) - 1, 0, fl.h), x1 = Math.min(fl.w, Math.ceil(r) + 1), y1 = Math.min(fl.h, Math.ceil(s) + 1); if (r <= p || s <= q || x1 <= x0 || y1 <= y0) return; gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (over) gl.enable(gl.BLEND);
      const pr = hole && more ? P.faceHole : w.slabs ? P.face : P.flat, u = light(X, pr, w);
      if (pr === P.flat) gl.uniform2f(u.uEnd, w.end ? S.ceilY : -1e6, w.end ? S.floorY : 1e6); else gl.uniform4f(u.uSc, w.corner, w.th, hole ? 9 : 5, 0);
      if (pr === P.faceHole) gl.uniform4f(u.uHo, w.hole.x, w.hole.y, w.hole.r, w.hole.heat);
      if (pr === P.face) { w.slabs.forEach((b, i) => { const [x, y] = w.sh[i]; hA.set([b.x + x, b.y + y, b.w / 2, b.h / 2], i * 4); }); gl.uniform4fv(u.uSb, hA.subarray(0, 8)); const r = w.shot, t = w.g.shot, [x, y] = w.sh[1]; if (r) { gl.uniform4f(u.uSr, r.x + r.w / 2 + x, r.y + r.h / 2 + y, r.w / 2, r.h / 2); gl.uniform4f(u.uSq, r.c, r.d, t ? Math.max(0, Math.log2(w.shotW / r.w * (w.h / S.camZ) / px) - 0.25) : 0, t ? (w.glow == null ? 1 : w.glow) : 0.05); } else gl.uniform4f(u.uSr, -9e4, -9e4, 1, 1); gl.bind(u.uShot, 6, t || T.white); const a = w.sprites; gl.uniform1i(u.uNa, a && r ? a.n : 0); if (a && r) { gl.uniform4fv(u.uAa, a.a); gl.uniform4fv(u.uAc, a.c); gl.uniform4fv(u.uAd, a.d); } }
      part(...a.map((v) => v * px)); gl.enable(gl.BLEND);
      if (N) { const [x0, y0, x1, y1] = N.box, x = w.at.x + dx, y = w.at.y + dy, u = light(X, hole && more ? P.lettersHole : w.even && full ? P.lettersEven : P.letters, w); if (u.uHo) gl.uniform4f(u.uHo, w.hole.x, w.hole.y, w.hole.r, w.hole.heat); part(...win(w, [x + x0, y + y0, x + x1, y + y1], 0, w.T, 3).map((v) => v * px)); }
      if (w.solids.length && full) blocks(light(X, P.blocks, w), w.solids, 0, dx, dy, (q) => win(w, [q.x + dx - q.w / 2, q.y + dy - q.h / 2, q.x + dx + q.w / 2, q.y + dy + q.h / 2], 0, q.z, 3), px);
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    }
    function blocks(u, l, own, dx, dy, at, px) { wgl.uniform1f(u.uHud, own); for (const q of l) { const a = at(q); solids(wgl, u, l.filter((v) => { if (v === q) return true; const b = at(v); return b[0] < a[2] && b[2] > a[0] && b[1] < a[3] && b[3] > a[1]; }), dx, dy); part(...a.map((v) => v * px)); } }
    function hud(X) { const gl = wgl, px = o.world.width / S.W, w = { h: S.camZ }; gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); blocks(light(X, P.blocks, null), S.hud, 1, 0, 0, (q) => win(w, [q.x - q.w / 2, q.y - q.h / 2, q.x + q.w / 2 + 14, q.y + q.h / 2 + 14], 0, q.z, 5), px); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); } // buttons that stay with the screen

    /* where the window and the light strip stand in the room that the glass reflects */
    const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const pane = (s, up) => { const a = norm(s), b = norm(cross(a, up)), c = cross(a, b); return new Float32Array([...b, ...c, ...a]); }, room = { at: [9, 9] };
    function place() { const [sx, sy] = S.sun; if (Math.abs(sx - room.at[0]) + Math.abs(sy - room.at[1]) < 0.004) return; Object.assign(room, { at: [sx, sy], d: norm([sx, sy, 1]), u: norm([sx, sy]), w1: pane([sx * 1.75, sy * 1.75, 1], [0.25, 1, 0]), w2: pane([-sx * 1.7, -sy * 1.7, 0.62], [0, 0, 1]) }); }
    const bevel = (w) => clamp(Math.min(S.R0 * 0.052, w ? w.T * 0.32 : 9), 2, 9);

    /* everything the amber look needs. w: the wall whose inside is seen, hud: the glass lies on something that belongs to the screen (the menu is drawn in the inside of the first wall) */
    function amber(pr, q, r, core, glow, hud) {
      const gl = ggl, cv = o.glass, u = pr.u, w = hud ? (hud.g ? hud : S.walls[0]) : S.cur, dz = hud || !w ? 0 : zOf(w), clear = hud ? 1 : w ? 1 - smooth(30, 260, Math.abs(dz)) : 0, own = clear > 0 && !hud, lv = S.live, [x, y] = w && !hud ? w.sh[0] : [0, 0];
      gl.useProgram(pr.p); common(gl, u, cv, own ? w : null); gl.bind(u.uName, 0, own ? nameOf(gl, w) : T.noNameG); gl.bind(u.uInk, 1, w && w.g.ink ? w.g.ink : T.noInk); gl.bind(u.uLive, 2, T.live); gl.uniform2f(u.uPz, Math.max(dz, -S.camZ), clear); if (w && w.ink) gl.uniform4f(u.uInkR, w.ink.x + x, w.ink.y + y, w.ink.w, w.ink.h); else gl.uniform4f(u.uInkR, 0, 0, 1, 1);
      if (lv && w && lv.wall === w) gl.uniform4f(u.uLiveR, lv.x + w.sh[1][0], lv.y + w.sh[1][1], lv.w, lv.h); else gl.uniform4f(u.uLiveR, -9e4, -9e4, 1, 1);
      density(gl, u.uSig, r); gl.uniform3f(u.uD, ...room.d); gl.uniform2f(u.uLu, ...room.u); gl.uniformMatrix3fv(u.uW1, false, room.w1); gl.uniformMatrix3fv(u.uW2, false, room.w2); gl.uniform1f(u.uHot, S.hot); gl.uniform1f(u.uCalm, S.calm); gl.uniform1f(u.uFilm, 1); gl.uniform4f(u.uCore, ...core); gl.uniform1f(u.uLit, glow); gl.uniform4f(u.uQ, ...q); return u;
    }
    const around = (p) => { const m = 3, a = onScreen(p.x - p.hw - m, p.y - p.hh - m, p.z + p.hz), b = onScreen(p.x + p.hw + m, p.y + p.hh + m, p.z + p.hz), c = onScreen(p.x - p.hw - m, p.y - p.hh - m, p.z - p.hz), d = onScreen(p.x + p.hw + m, p.y + p.hh + m, p.z - p.hz); return [Math.min(a.x, c.x) - 2, Math.min(a.y, c.y) - 2, Math.max(b.x, d.x) + 2, Math.max(b.y, d.y) + 2]; };
    const NORIP = new Float32Array(16);
    function pool(p, lit) { const gl = ggl, u = amber(P.big, around(p), 40, [p.x, p.y, p.z, Math.min(p.hh, p.hw) * 1.25], lit * 0.20, p.ink); gl.uniform1f(u.uIor, 1.33); gl.uniform1f(u.uCov, p.ink ? 1 : 0); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uSl, p.x, p.y, p.z, p.hz); gl.uniform4f(u.uSh2, p.hw, p.hh, p.c, S.time); gl.uniform4f(u.uPu, p.px || p.x, p.py || p.y, p.pr == null ? 1e4 : p.pr, 70); gl.uniform4fv(u.uRi, p.rip || NORIP); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    function shard(q, lit) { const gl = ggl, b = q.box, u = amber(P.shard, around({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, z: q.z, hw: (b[2] - b[0]) / 2, hh: (b[3] - b[1]) / 2, hz: b[4] }), q.r * 1.05, [q.x, q.y, q.z, q.r], lit); gl.uniform1f(u.uIor, 1.40); gl.uniform4fv(u.uBub, NOBUB); gl.uniformMatrix3fv(u.uA, false, q.A); gl.uniform3f(u.uPo, q.x, q.y, q.z); gl.uniform3f(u.uCe, ...q.c); gl.uniform4fv(u.uPn, q.pn); gl.uniform2f(u.uMe, q.off, q.ball); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    /* object space to page, row by row: turned about y, then x, then z. The same numbers read by columns are the way back, and that is what the shaders want */
    function turn(y, p, r) { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p), e = Math.cos(r), f = Math.sin(r); return [a * e + b * d * f, b * d * e - a * f, b * c, c * f, c * e, -d, a * d * f - b * e, b * f + a * d * e, a * c]; }
    function crate(p, m) { const R = p.R; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const a = (i & 1 ? 1 : -1) * (p.hw + m), b = (i & 2 ? 1 : -1) * (p.hh + m), c = (i & 4 ? 1 : -1) * (p.hz + m), q = onScreen(p.x + R[0] * a + R[1] * b + R[2] * c, p.y + R[3] * a + R[4] * b + R[5] * c, Math.min(p.z + R[6] * a + R[7] * b + R[8] * c, S.camZ * 0.93)); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); } return [Math.max(-2, x0 - 2), Math.max(-2, y0 - 2), Math.min(S.W + 2, x1 + 2), Math.min(S.H + 2, y1 + 2)]; }
    function phone(p, lit) { const gl = ggl, u = amber(P.phone, crate(p, 3), Math.max(p.hz, 6) * mix(1.55, 1, clamp(p.hz / S.R0)), [p.x, p.y, p.z, Math.min(p.hw, p.hh)], lit * mix(0.62, 1, clamp(p.hz / S.R0))); gl.uniform1f(u.uIor, 1.32); gl.uniform4fv(u.uBub, NOBUB); gl.uniformMatrix3fv(u.uA, false, p.R); gl.uniform3f(u.uPo, p.x, p.y, p.z); gl.uniform4f(u.uBo, p.hw, p.hh, p.c, p.hz); gl.uniform4f(u.uEd, p.e, p.rim, p.on, p.lod - Math.log2(o.glass.width / S.W)); gl.uniform1f(u.uSwell, p.swell); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function sign(q, lit) { const gl = ggl, w = q.wall, N = w.name, b = crate(q, 2); if (b[2] <= b[0] || b[3] <= b[1]) return; const u = amber(P.sign, b, q.hz * 1.5, [q.x, q.y, q.z, Math.min(q.hw, q.hh)], lit * 0.7); if (N) { gl.bind(u.uName, 0, w.g.nameG); gl.uniform4f(u.uNr, w.at.x + N.x, w.at.y + N.y, N.w, N.h); } gl.uniform1f(u.uIor, 1.36); gl.uniform4fv(u.uBub, NOBUB); gl.uniformMatrix3fv(u.uA, false, q.R); gl.uniform3f(u.uPo, q.x, q.y, q.z); gl.uniform4f(u.uBo, q.hw, q.hh, q.id, q.hz); gl.uniform4f(u.uEd, q.e, q.own, 0, 0); gl.uniform4f(u.uSg, q.cx, q.cy, q.k, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const hollow = (b) => { const g = Math.min(Math.min(b.open, 1) * b.r / (S.camZ - b.z), 0.985), c = onScreen(b.x, b.y, b.z); return { x: c.x, y: c.y, r: S.camZ * g / Math.sqrt(1 - g * g) * 1.35 + 20 }; }; // a circle around its window
    function orb(b, lit, wipe) { const gl = ggl, D = S.camZ - b.z, a = Math.min(b.r / D, 0.999), r = S.camZ * a / Math.sqrt(1 - a * a), c = onScreen(b.x, b.y, b.z), k = 1.25, u = amber(P.orb, [Math.max(-2, c.x - r * k), Math.max(-2, c.y - r * k), Math.min(S.W + 2, c.x + r * k), Math.min(S.H + 2, c.y + r * k)], b.r, [b.x, b.y, b.z, b.r], lit); gl.uniform1f(u.uIor, 1.34); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uOb, b.x, b.y, b.z, b.r); gl.uniform4f(u.uOp, b.open, b.soft, b.hot, wipe ? 1 : 0); if (wipe) { const e = hollow(b); gl.uniform4f(u.uQ, e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }

    function glass(g, lamp, lit) {
      place(); const gl = ggl, cv = o.glass, main = g.main; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const m = S.melt, M = m.wall;
      if (m.on && !m.ghost && M && M.name && M.on && !(S.deep && !S.deep.hole)) { const N = M.name, k = M.h / S.camZ, x = M.at.x + N.x, y = M.at.y + N.y, b = m.box || [x, y, x + N.w, y + N.h], p = seen(M, b[0], b[1], 0), q = seen(M, b[2], b[3], 0), u = amber(P.melt, [Math.max(-2, p.x), Math.max(-2, p.y), Math.min(S.W + 2, q.x), Math.min(S.H + 2, q.y)], (m.r || Math.max(12, (m.top - m.bottom) * 0.62)), [0, 0, 0, 40], 0); if (k !== 1) { gl.uniform3f(u.uCam, S.camX, S.camY, M.h); gl.uniform1f(u.uK, k); } gl.bind(u.uName, 0, M.g.nameG); gl.uniform4f(u.uNr, x, y, N.w, N.h); gl.uniform1f(u.uT, Math.max(M.T, 0.01)); gl.uniform1fv(u.uLh, M.heights); gl.uniform1f(u.uIor, 1.34); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uMl, m.top, m.bottom, m.front, S.time); gl.uniform1fv(u.uIn, m.drain); gl.uniform1f(u.uFar, m.far || 1e4); { const h = S.deep && S.deep.hole; gl.uniform3f(u.uCut, h ? h.x : 0, h ? h.y : 0, h ? h.r : 1e6); } gl.uniform1f(u.uHot, m.hot || S.hot); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (S.big && more) pool(S.big, lit);
      const mine = (c) => c[0].dot && !c[0].wall, list = g.loose.filter((c) => !mine(c)); if (main && !S.orb) list.push(g.body); // while the ball rolls in, the drop itself is only there for its light
      const bodies = (l) => { for (const c of l) {
        const q = box(c); if (q[2] <= q[0] || q[3] <= q[1]) continue; const b = c[0]; if (b.z > S.camZ * 0.8) continue; const u = amber(sized("drop", c.length), q, 1, [b.x, b.y, b.z, b.main ? b.r : b.r * 1.1], b.main ? lamp : lit * 0.9); balls(gl, u, c); gl.uniform1f(u.uIor, b.main ? 1.34 : 1.30);
        if (b.main) { const a = S.time * 0.16, C = Math.cos(a), D = Math.sin(a); SEED.forEach((s, i) => { bub[i * 4] = b.x + (s[0] * C - s[1] * D) * b.r; bub[i * 4 + 1] = b.y + (s[0] * D + s[1] * C) * b.r; bub[i * 4 + 2] = b.z + (s[2] + 0.06 * Math.sin(S.time * 0.7 + i * 2)) * b.r; bub[i * 4 + 3] = s[3] * b.r; }); }
        gl.uniform4fv(u.uBub, b.main ? bub : NOBUB); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } }; bodies(list);
      if (S.shards && more) for (const q of S.shards) shard(q, lit);
      if (S.phone && more) phone(S.phone, lit);
      if (S.signs && more) for (const q of S.signs) sign(q, lit);
      if (S.orb && more && S.orb.open > 0) { const e = hollow(S.orb); if (m.on || S.signs || list.some((c) => { const p = onScreen(c[0].x, c[0].y, c[0].z); return Math.hypot(p.x - e.x, p.y - e.y) < e.r + c[0].r * p.k + 9; })) orb(S.orb, lit, true); } // what lies on the wall can not be seen through the window of the ball
      bodies(g.loose.filter(mine)); if (S.orb && more) orb(S.orb, lit);
      const p = S.plate; if (p && full) { const u = amber(P.plate, around(p), Math.max(4, p.hz * 1.7), [p.x, p.y, p.z, Math.min(p.hh, p.hw)], lit, p.hud); gl.uniform1f(u.uIor, 1.26); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uSl, p.x, p.y, p.z, p.hz); gl.uniform4f(u.uSh2, p.hw, p.hh, p.c, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (S.cover && more) pool(S.cover, lit);
    }

    /* asks politely until it is done, so the page never freezes */
    const poll = (done) => new Promise((res) => { const t0 = performance.now(); (function ask() { if (!done() && performance.now() - t0 < 20000) return setTimeout(ask, 25); res(); })(); });
    const ready = () => poll(() => wgl.linked(wgl.list.slice(0, first.w)) && ggl.linked(ggl.list.slice(0, first.g))).then(() => { wgl.list.slice(0, first.w).forEach(wgl.finish1); ggl.list.slice(0, first.g).forEach(ggl.finish1); full = true; });
    /* resolves when the graphics card has really done everything it was given so far */
    function settled() {
      return Promise.all([wgl, ggl].map((gl) => new Promise((res) => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl.flush(); (function poll() { if (!f || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() - t0 > 1500) return res(); setTimeout(poll, 8); })(); })));
    }

    /* keep it fluid on weak GPUs: lower the inner resolution when frames get long, try once or twice to come back */
    let count = 0, late = 0, sum = 0, best = 99, good = 0, tries = 0, crawl = 0, frames = 0;
    function pace(ms, scene) { // scene: something big is moving (the intro), so decide sooner
      if (++frames < (scene ? 6 : 30)) return; crawl = ms > 110 ? crawl + 1 : 0; if (crawl > 3 && S.level < LEVELS.length - 1) { crawl = count = late = sum = 0; S.level = Math.min(LEVELS.length - 1, S.level + 3); return fit(); }
      if (ms > 110) return; count++; sum += ms; if (ms > (best < 17.5 ? 19.5 : 24.5)) late++;
      if (count < (scene ? 16 : 48)) return; // one long frame is a hiccup, a third of them is a weak GPU
      const bad = late / count, avg = S.ms = sum / count; best = Math.min(best, avg); count = late = sum = 0;
      if (bad > (scene ? 0.55 : 0.34) && S.level < LEVELS.length - 1) { S.level = Math.min(LEVELS.length - 1, S.level + (avg > 60 ? 3 : avg > 34 ? 2 : 1)); good = 0; fit(); }
      else if (S.level > 0 && bad < 0.05) { if (++good > 7 && tries < 2) { tries++; S.level--; good = 0; fit(); } } else good = 0;
    }

    const rush = (v) => { if (S.rush !== v) { S.rush = v; fit(); } }; // a moment with a lot of moving glass: a little softer, nobody can see it in motion

    return { S, wall, resize, fit, setName, setInk, setLive, setShot, patchShot, ready, second, warm, settled, draw, pace, rush, onPlane, onScreen, seen, zOf, turn, get more() { return more; }, glassSource: SL.DROP_FS, gl: [wgl, ggl], programs: P, side, noise: T.noise, vao: vao0, sheets: { world: o.world, glass: o.glass }, aniso: aniso[0] };
  }

  window.GLASS = { create, measureName, buildName, util: { clamp, mix, smooth }, supported: () => typeof WebGL2RenderingContext === "function" };
})();
