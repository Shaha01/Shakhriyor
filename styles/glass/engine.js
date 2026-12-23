/* ==========================================================
   НАСКВОЗЬ · engine
   Two WebGL2 canvases around the normal page:
     world  (behind the text)  the white relief: ground, thick letters of the name, buttons, light and shadows
     glass  (above the text)   everything made of amber: the drop, its pieces, the dots of the letters, the cursor bead
   The page itself is the plane z = 0. The camera only slides sideways while the picture plane stays put,
   so ordinary HTML lines up with the 3D scene to the pixel and never gets blurry.
   Units everywhere: CSS pixels, y down, z towards the viewer. Shader sources: shaders.js.
   ========================================================== */
(function () {
  "use strict";

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const SL = window.GLASS_SL, { NB, NL, NS, NF } = SL;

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
      const mark = row.querySelector("i"), text = [...row.childNodes].find((n) => n.nodeType === 3);
      const y = mark.getBoundingClientRect().bottom - base.top, r = document.createRange();
      for (let i = 0; i < text.length; i++) { r.setStart(text, i); r.setEnd(text, i + 1); const b = r.getBoundingClientRect(); out.push({ ch: text.data[i], x: b.left - base.left, y }); }
    });
    return { font, size, letters: out, w: base.width, h: base.height };
  }

  /* step one: the browser draws the letters. The dots of ё and i are not letters here: they become beads of glass */
  const PLAIN = { "ё": "е", "Ё": "Е", "i": "ı", "й": "и" };
  function raster(m, maxW) {
    const pad = Math.round(m.size * 0.2), q = Math.min(1.25, maxW / (m.w + pad * 2)), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    const x0 = -pad, y0 = -pad, w = Math.ceil((m.w + pad * 2) * q), h = Math.ceil((m.h + pad * 2) * q);
    c.width = w; c.height = h;
    const put = (L, ch) => { g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q); g.font = m.font; g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.fillText(ch, L.x, L.y); };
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
    const letters = m.letters.map((L) => { const ch = PLAIN[L.ch] && L.ch !== "й" ? PLAIN[L.ch] : L.ch; put(L, ch); const t = g.measureText(ch); return { ch: L.ch, x: L.x, y: L.y, l: L.x - t.actualBoundingBoxLeft, r: L.x + t.actualBoundingBoxRight }; }); // l, r: where the ink really begins and ends, tips may hang over the next letter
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
      const p = letters[i - 1], n = letters[i + 1], lo = p && p.y === L.y ? (p.r + L.l) / 2 : L.l - 3, hi = n && n.y === L.y ? (L.r + n.l) / 2 : L.r + 3, X0 = Math.max(0, Math.round((lo - x0) * q)), X1 = Math.min(w, Math.round((hi - x0) * q)), Y0 = Math.max(0, Math.floor((L.y - y0 - size * 0.8) * q)), Y1 = Math.min(h, Math.ceil((L.y - y0 + size * 0.26) * q));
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
      W: 1, H: 1, dpr: 1, level: 0, time: 0, scroll: 0, camX: 0, camY: 0, camZ: 1500, mx: 0, my: 0,
      night: 0, T: 70, Tmax: 70, dig: 0, name: null, nameAt: { x: 0, y: 0 }, ink: null, solids: [],
      melt: { on: 0, top: 0, bottom: 0, front: 0, drain: new Float32Array(NL) }, heights: new Float32Array(NL),
      calm: 1, hot: 0, lamp: 1, balls: [], plate: null, wob: { a: 3, f: 0.02, t: 0 }, stretch: { x: 1, y: 0, s: 0 }, R: 150, flat: 0.8, ms: 16, sun: [-1.0, -0.86],
    };

    /* both canvases compile at the same time. The even versions are lighter, they work once all letters stand at one height */
    const P = {
      floor: wgl.program(SL.FULL, SL.WORLD(["FLOOR"])), flat: wgl.program(SL.FULL, SL.WORLD(["FLAT"])), letters: wgl.program(SL.FULL, SL.WORLD(["LETTERS"])), shadow: wgl.program(SL.FULL, SL.SHADOW(["STEPS 26"])),
      melt: ggl.program(SL.QUAD, SL.MELT_FS),
      lettersEven: wgl.program(SL.FULL, SL.WORLD(["EVEN", "LETTERS"])), shadowEven: wgl.program(SL.FULL, SL.SHADOW(["EVEN", "STEPS 18"])), blocks: wgl.program(SL.FULL, SL.WORLD(["EVEN", "BLOCKS"])), plate: ggl.program(SL.QUAD, SL.PLATE_FS),
    };
    const SIZES = [1, 4, 6, 8, NB], sized = (key, n) => P[key + SIZES.find((k) => k >= Math.min(n, NB))]; // one version per number of balls
    for (const n of SIZES) { P["drop" + n] = ggl.program(SL.QUAD, SL.FIXED(SL.DROP_FS, n)); if (n > 1 && n !== 8) P["caustic" + n] = wgl.program(SL.FIXED(SL.CAUSTIC_VS, n), SL.CAUSTIC_FS); }
    P.caustic1 = P.caustic4; P.caustic8 = P["caustic" + NB];
    let full = false; // all programs are ready

    const T = {
      nameW: wgl.tex(wgl.LINEAR, wgl.CLAMP_TO_EDGE), noise: wgl.tex(wgl.LINEAR_MIPMAP_LINEAR, wgl.REPEAT), caus: wgl.tex(wgl.LINEAR_MIPMAP_LINEAR, wgl.CLAMP_TO_EDGE),
      key: wgl.tex(wgl.LINEAR, wgl.CLAMP_TO_EDGE), lamp: wgl.tex(wgl.LINEAR, wgl.CLAMP_TO_EDGE), floor: wgl.tex(wgl.LINEAR, wgl.CLAMP_TO_EDGE),
      nameG: ggl.tex(ggl.LINEAR, ggl.CLAMP_TO_EDGE), ink: ggl.tex(ggl.LINEAR_MIPMAP_LINEAR, ggl.CLAMP_TO_EDGE),
    };
    { // plaster grain: fine noise, slightly softened
      const n = 256, d = new Uint8Array(n * n * 4), r = new Float32Array(n * n);
      for (let c = 0; c < 3; c++) { for (let i = 0; i < r.length; i++) r[i] = Math.random(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += r[((y + j + n) % n) * n + ((x + i + n) % n)] * (i || j ? 0.6 : 2); d[(y * n + x) * 4 + c] = clamp((s / 6.8 - 0.5) * 2 + 0.5) * 255; } }
      wgl.bindTexture(wgl.TEXTURE_2D, T.noise); wgl.texImage2D(wgl.TEXTURE_2D, 0, wgl.RGBA8, n, n, 0, wgl.RGBA, wgl.UNSIGNED_BYTE, d); wgl.generateMipmap(wgl.TEXTURE_2D);
    }
    const aniso = ggl.getExtension("EXT_texture_filter_anisotropic");
    // the net of light rays for the caustics
    const GN = o.lite ? 52 : 66, vb = new Float32Array((GN + 1) * (GN + 1) * 2), ib = new Uint16Array(GN * GN * 6);
    for (let y = 0, k = 0; y <= GN; y++) for (let x = 0; x <= GN; x++) { vb[k++] = x / GN * 2 - 1; vb[k++] = y / GN * 2 - 1; }
    for (let y = 0, k = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const a = y * (GN + 1) + x, b = a + 1, c = a + GN + 1, d = c + 1; ib.set([a, b, c, b, d, c], k); k += 6; }
    const vaoG = wgl.createVertexArray(), vao0 = wgl.createVertexArray();
    wgl.bindVertexArray(vaoG); wgl.bindBuffer(wgl.ARRAY_BUFFER, wgl.createBuffer()); wgl.bufferData(wgl.ARRAY_BUFFER, vb, wgl.STATIC_DRAW); wgl.enableVertexAttribArray(0); wgl.vertexAttribPointer(0, 2, wgl.FLOAT, false, 0, 0);
    wgl.bindBuffer(wgl.ELEMENT_ARRAY_BUFFER, wgl.createBuffer()); wgl.bufferData(wgl.ELEMENT_ARRAY_BUFFER, ib, wgl.STATIC_DRAW); wgl.bindVertexArray(vao0);

    /* side pictures: caustics, the lit ground, shadow of the daylight, shadow of the lamp */
    const side = { floor: { t: T.floor, d: 2, hdr: true }, caus: { t: T.caus, d: o.lite ? 2.2 : 1.6, hdr: true }, key: { t: T.key, d: 2 }, lamp: { t: T.lamp, d: 3 } };
    for (const k in side) { side[k].f = wgl.createFramebuffer(); side[k].w = side[k].h = 0; }
    let keyDone = "";
    const LEVELS = [[1, 1], [0.90, 0.86], [0.80, 0.74], [0.70, 0.62], [0.60, 0.52], [0.50, 0.44]]; // sharpness of the white world and of the glass

    function resize(W, H) {
      S.W = W; S.H = H; S.dpr = Math.min(window.devicePixelRatio || 1, o.lite ? 1.5 : 2);
      S.R = clamp(Math.min(W * 0.107, H * 0.19), 58, 176);
      S.camZ = clamp(Math.max(W, H) * 1.02, 900, 1900);
      fit();
    }
    function fit() {
      const gl = wgl;
      for (const [cv, l] of [[o.world, LEVELS[S.level][0]], [o.glass, LEVELS[S.level][1]]]) { const q = l * (S.rush && S.level < 3 ? 0.84 : 1), w = Math.round(S.W * S.dpr * q), h = Math.round(S.H * S.dpr * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
      for (const n in side) {
        const q = side[n], w = Math.max(2, Math.round(S.W / q.d)), h = Math.max(2, Math.round(S.H / q.d)); if (q.w === w && q.h === h) continue;
        q.w = w; q.h = h; gl.bindTexture(gl.TEXTURE_2D, q.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (!q.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
        else if (gl.hf) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); keyDone = "";
      }
    }

    function setName(N, at) {
      S.name = N; S.nameAt = at; keyDone = "";
      for (const [gl, t] of [[wgl, T.nameW], [ggl, T.nameG]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N.tw, N.th, 0, gl.RGBA, gl.HALF_FLOAT, N.data); }
    }
    function setInk(cv, rect) { // rect: where this drawing lies on the page
      S.ink = rect; ggl.bindTexture(ggl.TEXTURE_2D, T.ink); ggl.pixelStorei(ggl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      ggl.texImage2D(ggl.TEXTURE_2D, 0, ggl.RGBA, ggl.RGBA, ggl.UNSIGNED_BYTE, cv); ggl.generateMipmap(ggl.TEXTURE_2D);
      if (aniso) ggl.texParameterf(ggl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }

    /* ---------- camera maths ---------- */
    const onPlane = (sx, sy, z) => ({ x: sx + (S.camX - sx) * z / S.camZ, y: sy + (S.camY - sy) * z / S.camZ }); // what lies under a screen point at height z
    const onScreen = (x, y, z) => { const k = z / S.camZ; return { x: (x - S.camX * k) / (1 - k), y: (y - S.camY * k) / (1 - k), k: 1 / (1 - k) }; };

    /* ---------- uniforms ---------- */
    const bA = new Float32Array(NB * 4), bK = new Float32Array(NB), bR = new Float32Array(NB), lA = new Float32Array(NL * 4), M3 = new Float32Array(9), sA = new Float32Array(NS * 4), sB = new Float32Array(NS * 4), fA = new Float32Array(NF * 4), bub = new Float32Array(28), NOBUB = new Float32Array(28);
    const SEED = [[-0.42, 0.20, 0.10, 0.052], [0.30, -0.38, -0.12, 0.036], [0.16, 0.46, 0.05, 0.026], [-0.22, -0.46, 0.16, 0.022], [0.52, 0.14, -0.05, 0.030], [-0.58, -0.10, -0.1, 0.018], [0.05, -0.12, 0.3, 0.014]];

    function common(gl, u, cv) {
      gl.uniform2f(u.uR, S.W, S.H); gl.uniform1f(u.uPx, cv.width / S.W); gl.uniform3f(u.uCam, S.camX, S.camY, S.camZ); gl.uniform1f(u.uN, S.night);
      if (u.uT) { const N = S.name; gl.uniform1f(u.uT, Math.max(S.T, 0.01)); gl.uniform1fv(u.uLh, S.heights); if (N) gl.uniform4f(u.uNr, S.nameAt.x + N.x, S.nameAt.y + N.y - S.scroll, N.w, N.h); }
    }
    function solids(gl, u, l) {
      const n = Math.min(l.length, NS); for (let i = 0; i < n; i++) { const k = l[i], q = i * 4; sA[q] = k.x; sA[q + 1] = k.y; sA[q + 2] = k.w / 2; sA[q + 3] = k.h / 2; sB[q] = k.c; sB[q + 1] = k.z; sB[q + 2] = k.tone; sB[q + 3] = 0; }
      gl.uniform4fv(u.uS, sA); gl.uniform4fv(u.uSm, sB); gl.uniform1i(u.uNs, n);
    }
    /* one body of glass in its own space, where the squeezed drop is made of true spheres */
    function balls(gl, u, c) {
      const b0 = c[0], s = b0.main ? S.stretch.s : 0, k = 1 + s, q = Math.sqrt(k), e = 1 / k - q, X = S.stretch.x, Y = S.stretch.y, a = q + e * X * X, b = e * X * Y, d = q + e * Y * Y, f = b0.main ? S.flat : 0.88;
      M3[0] = a; M3[1] = M3[3] = b; M3[4] = d; M3[8] = 1 / f; const n = Math.min(c.length, NB);
      for (let i = 0; i < n; i++) { const w = c[i], x = w.x - b0.x, y = w.y - b0.y, o4 = i * 4; bA[o4] = a * x + b * y; bA[o4 + 1] = b * x + d * y; bA[o4 + 2] = (w.z - b0.z) / f; bA[o4 + 3] = w.r; bK[i] = Math.max(w.k, 1); bR[i] = w.main ? S.R : mix(w.r * 1.05, S.R, w.near || 0); }
      for (let i = n; i < NB; i++) { bA[i * 4] = bA[i * 4 + 1] = bA[i * 4 + 2] = 1e5; bA[i * 4 + 3] = 0; bK[i] = bR[i] = 1; }
      gl.uniform4fv(u.uB, bA); gl.uniform1fv(u.uBk, bK); gl.uniform1i(u.uNb, n); gl.uniformMatrix3fv(u.uM, false, M3); if (u.uFl) { gl.uniform1f(u.uFl, f); gl.uniform1fv(u.uBr, bR); } gl.uniform3f(u.uMc, b0.x, b0.y, b0.z); gl.uniform3f(u.uWb, b0.main ? S.wob.a : 0, S.wob.f, S.wob.t);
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
    function draw() {
      const g = sort(), main = g.main, nite = S.night, even = full && S.heights.every((h) => h === S.T);
      /* sunset: the light sinks and turns orange before the lamp takes over */
      const dusk = smooth(0, 0.55, nite), out = 1 - smooth(0.28, 0.74, nite), L = [mix(S.sun[0], -2.9, dusk), mix(S.sun[1], -1.0, dusk)], hl = Math.hypot(L[0], L[1]), len = Math.hypot(hl, 1);
      const sk = mix(1, 0.020, smooth(0.1, 0.9, nite)), key = [0.90 * out, mix(0.865, 0.44, dusk) * out, mix(0.81, 0.16, dusk) * out], sky = [mix(0.500, 0.40, nite) * sk, mix(0.522, 0.52, nite) * sk, mix(0.550, 0.78, nite) * sk];
      const lit = smooth(0.42, 1, nite), lamp = main ? lit * S.lamp : 0, moon = smooth(0.6, 1, nite); key[0] += 0.020 * moon; key[1] += 0.027 * moon; key[2] += 0.044 * moon; // moonlight, so the far letters never vanish
      const gl = wgl; let reach = 0;

      { // shadows on the page: daylight only when something has moved, the lamp every frame
        const N = S.nameAt, sg = [L[0], L[1], S.T, N.x, N.y - S.scroll, ...S.heights, ...S.solids.flatMap((k) => [k.x, k.y, k.w, k.h, k.z])].map((v) => v.toFixed(1)).join();
        const cast = (q, src, soft, pr) => { gl.useProgram(pr.p); const u = pr.u; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); common(gl, u, o.world); solids(gl, u, S.solids); gl.bind(u.uName, 0, T.nameW); gl.uniform2f(u.uSz, q.w, q.h); gl.uniform4f(u.uSrc, ...src); gl.uniform1f(u.uSoft, soft); gl.uniform1f(u.uBev, bevel()); gl.drawArrays(gl.TRIANGLES, 0, 3); };
        if (sg !== keyDone) { keyDone = sg; cast(side.key, [L[0], L[1], 0, 0], 0.20, P.shadow); }
        if (lamp > 0.004) cast(side.lamp, [main.x, main.y, main.z * 0.92, 1], 0.13, even ? P.shadowEven : P.shadow);
      }
      { // caustics
        const q = side.caus, pr = sized("caustic", g.body.length), u = pr.u; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        if (main) {
          gl.useProgram(pr.p); common(gl, u, o.world); balls(gl, u, g.body); gl.bindVertexArray(vaoG); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); density(gl, u.uSig, S.R); gl.uniform2f(u.uL, L[0], L[1]);
          let r = 0; for (const b of g.body) r = Math.max(r, Math.hypot(b.x - main.x, b.y - main.y) + b.r); r = r * (1 + S.stretch.s) + S.wob.a * 2 + 6; reach = r * 2.3 + 60;
          const px = (S.W / q.w) * (S.H / q.h), run = (mode, rad, k) => { gl.uniform1f(u.uMode, mode); gl.uniform1f(u.uRad, rad); gl.uniform1f(u.uK, k / px); gl.drawElements(gl.TRIANGLES, GN * GN * 6, gl.UNSIGNED_SHORT, 0); };
          run(0, r * 1.12, 1); if (out > 0.01) run(1, r, out * len); if (lamp > 0.01) run(2, r, lamp * 0.5 * (main.z / r) ** 2);
          gl.disable(gl.BLEND); gl.bindVertexArray(vao0);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, T.caus); gl.generateMipmap(gl.TEXTURE_2D);
      }
      { // the white world: the ground, over it the name, then every button in a small window of its own
        const cw = o.world.width, ch = o.world.height, px = cw / S.W, N = S.name, k = lit * 3.4, ag = mix(0.875, 0.15, nite), al = mix(0.985, 0.42, nite), p = S.plate;
        if (S.melt.on && N) { lA.fill(0); N.letters.slice(0, NL).forEach((l, i) => { lA[i * 4] = S.nameAt.x + l.cx; lA[i * 4 + 1] = S.nameAt.y + l.cy - S.scroll; lA[i * 4 + 2] = (l.x1 - l.x0) / 2; lA[i * 4 + 3] = smooth(l.way0, l.way, S.melt.front); }); }
        const free = g.loose.flat().sort((a, b) => b.r - a.r), n = Math.min(free.length, NF); for (let i = 0; i < n; i++) { const b = free[i]; fA[i * 4] = b.x; fA[i * 4 + 1] = b.y; fA[i * 4 + 2] = b.z; fA[i * 4 + 3] = b.r; }
        const set = (pr, cv) => {
          const u = pr.u; gl.useProgram(pr.p); common(gl, u, cv || o.world); if (u.uName) gl.bind(u.uName, 0, T.nameW); gl.bind(u.uCaus, 1, T.caus); gl.bind(u.uNoise, 2, T.noise); gl.bind(u.uKeyT, 3, T.key); gl.bind(u.uLampT, 4, T.lamp); gl.bind(u.uFloor, 5, T.floor);
          gl.uniform2f(u.uL, L[0], L[1]); gl.uniform3f(u.uD, L[0] / len, L[1] / len, 1 / len); gl.uniform3f(u.uLu, L[0] / hl, L[1] / hl, 1 / len); gl.uniform1f(u.uDay, out); gl.uniform2f(u.uReach, reach, lit > 0 ? lamp / lit : 0); if (u.uPour) { gl.uniform4f(u.uPour, S.melt.on ? S.melt.front : -1e4, S.melt.on ? S.pour || 0 : 0, N ? N.pad : 1, N ? N.size * 0.29 : 1); gl.uniform4fv(u.uLt, lA); } gl.uniform3f(u.uKey, ...key); gl.uniform3f(u.uSky, ...sky); gl.uniform1f(u.uBev, bevel()); gl.uniform3f(u.uGlow, k, 0.40 * k, 0.085 * k); gl.uniform4fv(u.uF, fA); gl.uniform1i(u.uNf, n);
          if (main) { gl.uniform4f(u.uLamp, main.x, main.y, main.z * 0.92, S.R * 1.62); gl.uniform4f(u.uMain, main.x, main.y, main.z, main.r); } else gl.uniform4f(u.uMain, -9e3, -9e3, 1, 1);
          if (p) { gl.uniform4f(u.uPl, p.x, p.y, p.z, p.hz); gl.uniform4f(u.uPs, p.hw, p.hh, p.c, 1); } else gl.uniform4f(u.uPs, 1, 1, 0, 0);
          gl.uniform3f(u.uAG, ag * 0.992, ag, ag * 1.006); gl.uniform3f(u.uAL, al, al * 0.996, al * 0.985); return u;
        };
        const part = (x0, y0, x1, y1) => { x0 = clamp(Math.round(x0), 0, cw); x1 = clamp(Math.round(x1), 0, cw); y0 = clamp(Math.round(y0), 0, ch); y1 = clamp(Math.round(y1), 0, ch); if (x1 <= x0 || y1 <= y0) return; gl.scissor(x0, ch - y1, x1 - x0, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); }; // device pixels, y down
        { const q = side.floor; gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, q.w, q.h); solids(gl, set(P.floor, { width: q.w }), S.solids); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
        gl.viewport(0, 0, cw, ch); set(P.flat); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        let a = [0, 0, 0, 0];
        if (N) { const x = S.nameAt.x, y = S.nameAt.y - S.scroll, [x0, y0, x1, y1] = N.box, q = onScreen(x + x0, y + y0, S.T), r = onScreen(x + x1, y + y1, S.T); a = [Math.min(x + x0, q.x) - 3, Math.min(y + y0, q.y) - 3, Math.max(x + x1, r.x) + 3, Math.max(y + y1, r.y) + 3].map((v) => Math.round(v * px)); a[0] = clamp(a[0], 0, cw); a[2] = clamp(a[2], 0, cw); a[1] = clamp(a[1], 0, ch); a[3] = clamp(a[3], 0, ch); }
        if (a[3] > a[1] && a[2] > a[0]) { set(even ? P.lettersEven : P.letters); part(...a); }
        const win = (q) => { const m = 3, a = onScreen(q.x - q.w / 2, q.y - q.h / 2, q.z), b = onScreen(q.x + q.w / 2, q.y + q.h / 2, q.z); return [Math.min(q.x - q.w / 2, a.x) - m, Math.min(q.y - q.h / 2, a.y) - m, Math.max(q.x + q.w / 2, b.x) + m, Math.max(q.y + q.h / 2, b.y) + m]; };
        if (S.solids.length && full) { const u = set(P.blocks); for (const q of S.solids) { const a = win(q); solids(gl, u, S.solids.filter((v) => { if (v === q) return true; const b = win(v); return b[0] < a[2] && b[2] > a[0] && b[1] < a[3] && b[3] > a[1]; })); part(...a.map((v) => v * px)); } }
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
      }
      glass(g, lamp, lit);
    }
    /* where the window and the light strip stand in the room that the glass reflects */
    const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const pane = (s, up) => { const a = norm(s), b = norm(cross(a, up)), c = cross(a, b); return new Float32Array([...b, ...c, ...a]); }, [sx, sy] = S.sun;
    const room = { d: norm([sx, sy, 1]), u: norm([sx, sy]), w1: pane([sx * 1.75, sy * 1.75, 1], [0.25, 1, 0]), w2: pane([-sx * 1.7, -sy * 1.7, 0.62], [0, 0, 1]) };
    const bevel = () => clamp(S.R * 0.052, 3, 9);

    function glass(g, lamp, lit) {
      const gl = ggl, cv = o.glass, main = g.main; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const use = (pr, q, r, core, glow) => { // everything the amber look needs
        const u = pr.u; gl.useProgram(pr.p); common(gl, u, cv); gl.bind(u.uName, 0, T.nameG); gl.bind(u.uInk, 1, T.ink); if (S.ink) gl.uniform4f(u.uInkR, S.ink.x, S.ink.y - S.scroll, S.ink.w, S.ink.h);
        density(gl, u.uSig, r); gl.uniform3f(u.uD, ...room.d); gl.uniform2f(u.uLu, ...room.u); gl.uniformMatrix3fv(u.uW1, false, room.w1); gl.uniformMatrix3fv(u.uW2, false, room.w2); gl.uniform1f(u.uHot, S.hot); gl.uniform1f(u.uCalm, S.calm); gl.uniform4f(u.uCore, ...core); gl.uniform1f(u.uLit, glow); gl.uniform4f(u.uQ, ...q); return u;
      };
      const m = S.melt;
      if (m.on && S.name) { const N = S.name, x = S.nameAt.x + N.x, y = S.nameAt.y + N.y - S.scroll, u = use(P.melt, [Math.max(-2, x), Math.max(-2, y), Math.min(S.W + 2, x + N.w), Math.min(S.H + 2, y + N.h)], Math.max(12, (m.top - m.bottom) * 0.62), [0, 0, 0, 40], 0); gl.uniform1f(u.uIor, 1.34); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uMl, m.top, m.bottom, m.front, S.time); gl.uniform1fv(u.uIn, m.drain); gl.uniform1f(u.uFar, m.far || 1e4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      const list = g.loose.slice(); if (main) list.push(g.body);
      for (const c of list) {
        const q = box(c); if (q[2] <= q[0] || q[3] <= q[1]) continue; const b = c[0], u = use(sized("drop", c.length), q, 1, [b.x, b.y, b.z, b.main ? b.r : b.r * 1.1], b.main ? lamp : lit * 0.9); balls(gl, u, c); gl.uniform1f(u.uIor, b.main ? 1.34 : 1.30);
        if (b.main) { const a = S.time * 0.16, C = Math.cos(a), D = Math.sin(a); SEED.forEach((s, i) => { bub[i * 4] = b.x + (s[0] * C - s[1] * D) * b.r; bub[i * 4 + 1] = b.y + (s[0] * D + s[1] * C) * b.r; bub[i * 4 + 2] = b.z + (s[2] + 0.06 * Math.sin(S.time * 0.7 + i * 2)) * b.r; bub[i * 4 + 3] = s[3] * b.r; }); }
        gl.uniform4fv(u.uBub, b.main ? bub : NOBUB); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      const p = full && S.plate;
      if (p) { const a = onScreen(p.x - p.hw - 3, p.y - p.hh - 3, p.z + p.hz), b = onScreen(p.x + p.hw + 3, p.y + p.hh + 3, p.z + p.hz), u = use(P.plate, [a.x - 2, a.y - 2, b.x + 2, b.y + 2], Math.max(4, p.hz * 1.7), [p.x, p.y, p.z, Math.min(p.hh, p.hw)], lit); gl.uniform1f(u.uIor, 1.26); gl.uniform4fv(u.uBub, NOBUB); gl.uniform4f(u.uSl, p.x, p.y, p.z, p.hz); gl.uniform4f(u.uSh, p.hw, p.hh, p.c, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }

    /* resolves when all programs are linked; asks politely, so the page never freezes */
    function ready() {
      return new Promise((res, rej) => { const t0 = performance.now(); (function poll() { if ((!wgl.linked(wgl.list) || !ggl.linked(ggl.list)) && performance.now() - t0 < 20000) return setTimeout(poll, 25); try { wgl.list.forEach(wgl.finish1); ggl.list.forEach(ggl.finish1); full = true; res(); } catch (e) { rej(e); } })(); });
    }
    /* resolves when the graphics card has really done everything it was given so far */
    function settled() {
      return Promise.all([wgl, ggl].map((gl) => new Promise((res) => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl.flush(); (function poll() { if (!f || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() - t0 > 1500) return res(); setTimeout(poll, 8); })(); })));
    }

    /* keep it fluid on weak GPUs: lower the inner resolution when frames get long, try once or twice to come back */
    let seen = 0, count = 0, late = 0, sum = 0, best = 99, good = 0, tries = 0, crawl = 0;
    function pace(ms, scene) { // scene: something big is moving (the intro), so decide sooner
      if (++seen < (scene ? 6 : 30)) return; crawl = ms > 110 ? crawl + 1 : 0; if (crawl > 3 && S.level < LEVELS.length - 1) { crawl = count = late = sum = 0; S.level = Math.min(LEVELS.length - 1, S.level + 3); return fit(); }
      if (ms > 110) return; count++; sum += ms; if (ms > (best < 17.5 ? 19.5 : 24.5)) late++;
      if (count < (scene ? 16 : 48)) return; // one long frame is a hiccup, a third of them is a weak GPU
      const bad = late / count, avg = S.ms = sum / count; best = Math.min(best, avg); count = late = sum = 0;
      if (bad > (scene ? 0.55 : 0.34) && S.level < LEVELS.length - 1) { S.level = Math.min(LEVELS.length - 1, S.level + (avg > 60 ? 3 : avg > 34 ? 2 : 1)); good = 0; fit(); }
      else if (S.level > 0 && bad < 0.05) { if (++good > 7 && tries < 2) { tries++; S.level--; good = 0; fit(); } } else good = 0;
    }

    const rush = (v) => { if (S.rush !== v) { S.rush = v; fit(); } }; // a moment with a lot of moving glass: a little softer, nobody can see it in motion

    return { S, resize, fit, setName, setInk, ready, settled, draw, pace, rush, onPlane, onScreen, glassSource: SL.DROP_FS, gl: [wgl, ggl], programs: P };
  }

  window.GLASS = { create, measureName, buildName, util: { clamp, mix, smooth }, supported: () => typeof WebGL2RenderingContext === "function" };
})();
