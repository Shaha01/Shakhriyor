/* ==========================================================
   GARAGE · paint and stencils
   Pictures drawn once on a canvas: big words on the wall, lettering on the car, marks on the floor.
   Lettering on the car: metres. side(x, y) is the flank (x from the tail to the nose, y up), top(x, z) is seen from above.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
const PI = Math.PI, F = (w, px, wd = 150) => `${w} ${px}px "Advent Pro"`;

export function makeArt({ low, renderer, words, tracks }) {
  const cache = new Map(), an = Math.min(4, renderer.capabilities.getMaxAnisotropy()), clear = (() => { const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })();
  const canvas = (w, h, read = false) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: read }); if ("fontStretch" in g) g.fontStretch = "ultra-expanded"; return [c, g]; };
  const texture = (c) => { const t = new T.CanvasTexture(c); t.anisotropy = an; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.colorSpace = T.NoColorSpace; return t; };
  const mono = (g, w, h) => { const d = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i] >>> 24; const t = new T.DataTexture(o, w, h, T.RedFormat); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = an; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const keep = (key, make) => { let t = cache.get(key); if (!t) { t = make(); cache.set(key, t); } return t; };

  /* ---------- a word on the wall: 20 metres wide, from 0.15 to 5.15 metres up, one channel ---------- */
  function word(text, { fit = 16, tall = 3.5, base = 1.15, kana = false, wide = "" }) {
    if (!text) return clear; return keep(`w|${text}|${fit.toFixed(1)}|${tall}|${base}|${wide}`, () => {
      const w = low ? 1024 : 2048, h = w / 4, k = w / 20, [, g] = canvas(w, h, true); g.setTransform(k, 0, 0, -k, w / 2, (base - 0.15) * k); // upside down: rows of a data texture go upwards
      g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = kana ? '10px "Mochiy Pop One"' : `900 ${wide} 10px "Advent Pro"`; const q = g.measureText(text), m = q.width, size = Math.min(tall / (q.actualBoundingBoxAscent / 10), 10 * fit / m) / 10; g.scale(size, size); g.fillText(text, 0, 0);
      return mono(g, w, h);
    });
  }

  /* ---------- lettering on the car ---------- */
  const petal = (g, x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(r * 0.95, r * 0.3, r * 0.7, -r * 0.9, r * 0.16, -r); g.lineTo(0, -r * 0.74); g.lineTo(-r * 0.16, -r); g.bezierCurveTo(-r * 0.7, -r * 0.9, -r * 0.95, r * 0.3, 0, r); g.fill(); g.restore(); };
  const DECO = {
    f1(side, top, a) {
      side((g) => { g.fillStyle = a.white; g.beginPath(); g.moveTo(-1.30, 0.20); g.lineTo(-0.72, 0.20); g.lineTo(-0.30, 0.98); g.lineTo(-0.88, 0.98); g.fill(); g.fillStyle = a.dark; g.beginPath(); g.moveTo(-0.66, 0.20); g.lineTo(-0.56, 0.20); g.lineTo(-0.14, 0.98); g.lineTo(-0.24, 0.98); g.fill(); a.text(g, "19", 0.36, 0.42, 0.52, a.white, 900); a.text(g, "F1 MAPS", 0.37, 0.285, 0.105, a.white, 800); a.text(g, "SHA", -0.80, 0.53, 0.17, a.room, 900, 1.08); });
      top((g) => { g.fillStyle = a.white; g.fillRect(-2.6, -0.13, 5.2, 0.09); g.fillRect(-2.6, 0.04, 5.2, 0.09); a.text(g, "19", -0.75, 0.30, 0.0, a.white); });
    },
    weather(side, top, a) {
      side((g) => { g.fillStyle = a.white; g.beginPath(); g.moveTo(-2.7, 0.62); g.lineTo(-1.2, 0.62); g.lineTo(-0.55, 0.20); g.lineTo(2.7, 0.20); g.lineTo(2.7, 0); g.lineTo(-2.7, 0); g.fill(); g.fillStyle = "#ffd23c"; g.beginPath(); g.moveTo(-2.7, 0.70); g.lineTo(-1.16, 0.70); g.lineTo(-0.38, 0.20); g.lineTo(-0.50, 0.20); g.lineTo(-1.20, 0.655); g.lineTo(-2.7, 0.655); g.fill();
        g.fillStyle = a.white; g.beginPath(); g.roundRect(0.02, 0.37, 0.70, 0.46, 0.05); g.fill(); a.text(g, "41", 0.37, 0.43, 0.33, a.dark, 900); a.text(g, "SHA WEATHER", -0.62, 0.70, 0.12, a.white, 900); a.text(g, "41°N 69°E", -0.55, 0.60, 0.06, a.white, 700); });
      top((g) => { g.fillStyle = a.white; g.beginPath(); g.moveTo(0.9, -1.1); g.lineTo(1.35, -1.1); g.lineTo(2.0, 1.1); g.lineTo(1.55, 1.1); g.fill(); g.fillStyle = "#ffd23c"; g.beginPath(); g.moveTo(1.42, -1.1); g.lineTo(1.50, -1.1); g.lineTo(2.15, 1.1); g.lineTo(2.07, 1.1); g.fill(); });
    },
    cinema(side, top, a) {
      side((g) => { g.fillStyle = "#101113"; g.fillRect(-2.7, 0.245, 5.4, 0.135); g.fillStyle = "#f4f4f1"; for (let x = -2.65; x < 2.7; x += 0.115) { g.beginPath(); g.roundRect(x, 0.278, 0.058, 0.07, 0.012); g.fill(); } a.text(g, "CINIPHILLE", -0.10, 0.45, 0.145, "#101113", 900); });
    },
    night(side, top, a) {
      side((g) => { g.fillStyle = "#0c0c0e"; g.fillRect(-2.7, 0, 5.4, 0.36); g.beginPath(); g.moveTo(-2.7, 0.36); g.lineTo(-1.0, 0.36); g.lineTo(-1.22, 0.50); g.lineTo(-2.7, 0.50); g.fill(); g.save(); g.beginPath(); g.rect(-0.95, 0.375, 1.55, 0.065); g.clip(); for (let x = -1.1; x < 0.8; x += 0.09) { g.beginPath(); g.moveTo(x, 0.36); g.lineTo(x + 0.045, 0.36); g.lineTo(x + 0.125, 0.46); g.lineTo(x + 0.08, 0.46); g.fill(); } g.restore(); a.text(g, "2077", 0.22, 0.52, 0.235, "#0c0c0e", 900); a.text(g, "SHA-19 / VUE", -0.62, 0.53, 0.075, "#0c0c0e", 800); let x = -0.98; for (const w of [3, 1, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 3, 1, 2]) { g.fillStyle = "#0c0c0e"; g.fillRect(x, 0.62, w * 0.006, 0.12); x += w * 0.006 + 0.009; } });
      top((g) => { g.fillStyle = "#0c0c0e"; g.beginPath(); g.moveTo(0.9, -0.62); g.lineTo(2.5, -0.30); g.lineTo(2.5, 0.30); g.lineTo(0.9, 0.62); g.lineTo(0.9, 0.36); g.lineTo(1.9, 0.12); g.lineTo(1.9, -0.12); g.lineTo(0.9, -0.36); g.fill(); g.fillRect(-1.95, -0.24, 2.1, 0.10); g.fillRect(-1.95, 0.14, 2.1, 0.10); });
    },
    pong(side, top, a) {
      side((g) => { g.lineCap = "round"; const line = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(2.5, 0.60 + d); g.bezierCurveTo(1.6, 0.86 + d, 0.9, 0.86 + d * 0.9, 0.2, 0.80 + d * 0.8); g.bezierCurveTo(-0.7, 0.72 + d * 0.7, -1.2, 0.66 + d, -2.6, 0.72 + d * 0.5); g.stroke(); }; line(a.white, 0.030, 0); line("#ff8ad8", 0.012, -0.035); line("#ffd23c", 0.010, 0.030); g.fillStyle = a.white; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0.78 - i * 0.27, 0.235); g.quadraticCurveTo(0.70 - i * 0.27, 0.45 - i * 0.018, 0.40 - i * 0.27, 0.47 - i * 0.018); g.quadraticCurveTo(0.60 - i * 0.27, 0.37, 0.58 - i * 0.27, 0.235); g.fill(); } a.text(g, "PING PONG", 0.36, 0.515, 0.10, a.white, 800); });
      top((g) => { g.strokeStyle = a.white; g.lineWidth = 0.022; for (const s of [1, -1]) { g.beginPath(); g.moveTo(2.4, s * 0.12); g.bezierCurveTo(1.9, s * 0.5, 1.4, s * 0.62, 0.9, s * 0.30); g.stroke(); g.beginPath(); g.moveTo(0.2, s * 0.10); g.bezierCurveTo(-0.4, s * 0.46, -1.2, s * 0.46, -1.8, s * 0.12); g.stroke(); } g.strokeStyle = "#ffd23c"; g.lineWidth = 0.010; for (const s of [1, -1]) { g.beginPath(); g.moveTo(2.4, s * 0.07); g.bezierCurveTo(1.9, s * 0.42, 1.4, s * 0.54, 0.9, s * 0.24); g.stroke(); } });
    },
    kana(side, top, a) {
      side((g) => { g.fillStyle = a.white; g.beginPath(); g.moveTo(-2.7, 0.30); g.bezierCurveTo(-1.6, 0.62, -0.7, 0.10, 0.3, 0.36); g.bezierCurveTo(1.0, 0.54, 1.6, 0.30, 2.7, 0.40); g.lineTo(2.7, 0); g.lineTo(-2.7, 0); g.fill(); g.fillStyle = a.dark; a.kana(g, "かなたび", -0.12, 0.50, 0.40, a.dark); a.text(g, "KANATABI", -0.60, 0.295, 0.085, a.dark, 800); g.fillStyle = "#fff"; [[1.15, 0.80, 0.045, 0.4], [-1.45, 0.86, 0.05, 1.3], [-1.72, 0.66, 0.035, 2.4], [-2.05, 0.80, 0.045, 0.1], [0.80, 0.47, 0.035, 2.0], [-1.95, 0.52, 0.03, 1.0]].forEach((p) => petal(g, ...p)); });
      top((g) => { g.fillStyle = "#fff"; [[1.3, -0.35, 0.07, 0.4], [1.9, 0.22, 0.05, 2], [1.55, 0.42, 0.045, 1], [-0.4, 0.2, 0.08, 1.4], [-1.2, -0.22, 0.06, 0.2], [-0.9, 0.3, 0.05, 2.7], [0.0, -0.3, 0.05, 2.1]].forEach((p) => petal(g, ...p));
        // the mark of a beginner: a leaf, half yellow, half green
        g.save(); g.translate(1.62, -0.02); g.rotate(-PI / 2); for (const s of [1, -1]) { g.fillStyle = s > 0 ? "#2f9e5b" : "#ffd21e"; g.beginPath(); g.moveTo(0, 0.17); g.lineTo(s * 0.115, 0.08); g.lineTo(s * 0.115, -0.20); g.lineTo(0, -0.11); g.fill(); } g.strokeStyle = "#fff"; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0, 0.17); g.lineTo(0.115, 0.08); g.lineTo(0.115, -0.20); g.lineTo(0, -0.11); g.lineTo(-0.115, -0.20); g.lineTo(-0.115, 0.08); g.closePath(); g.stroke(); g.restore(); });
    },
  };
  function deco(id, room) {
    const f = DECO[id]; if (!f) return clear; return keep("d|" + id, () => {
      const w = low ? 1024 : 2048, h = w / 2, [c, g] = canvas(w, h), kx = w / 5.4, ky = h / 2 / 1.5, kz = h / 2 / 2.1, hsl = {}; new T.Color(room).getHSL(hsl); const dark = "#" + new T.Color().setHSL(hsl.h, Math.min(hsl.s, 0.7), 0.13).getHexString();
      const put = (g, text, x, y, size, color, font, squeeze) => { g.save(); g.translate(x, y); g.scale(size / 100, -size / 100 * 1); g.scale(squeeze, 1); g.fillStyle = color; g.font = font; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(text, 0, 0); g.restore(); };
      const a = { white: "#f7f6f2", dark, room, text: (g, s, x, y, size, color, weight = 900, sq = 1) => put(g, s, x, y, size / 0.70, color, `${weight} 100px "Advent Pro"`, sq), kana: (g, s, x, y, size, color) => put(g, s, x, y, size / 0.88, color, `100px "Mochiy Pop One"`, 1) };
      f((fn) => { g.save(); g.beginPath(); g.rect(0, 0, w, h / 2); g.clip(); g.setTransform(kx, 0, 0, -ky, w / 2, h / 2); fn(g); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); }, (fn) => { g.save(); g.beginPath(); g.rect(0, h / 2, w, h / 2); g.clip(); g.setTransform(kx, 0, 0, kz, w / 2, h * 0.75); a.text = (g2, s, x, y, size, color, weight = 900) => { g2.save(); g2.translate(x, y); g2.scale(size / 70, size / 70); g2.fillStyle = color; g2.font = `${weight} 100px "Advent Pro"`; g2.textAlign = "center"; g2.fillText(s, 0, 0); g2.restore(); }; fn(g); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); }, a); return texture(c);
    });
  }

  /* ---------- marks on the floor: 15 x 15 metres, turn with the car ---------- */
  const ring = (g) => { g.lineWidth = 0.035; g.beginPath(); g.arc(0, 0, 3.35, 0, 7); g.stroke(); g.lineWidth = 0.02; g.beginPath(); g.arc(0, 0, 3.62, 0, 7); g.stroke(); for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, big = i % 6 === 0; g.lineWidth = big ? 0.03 : 0.014; g.beginPath(); g.moveTo(Math.cos(a) * 3.35, Math.sin(a) * 3.35); g.lineTo(Math.cos(a) * (big ? 3.62 : 3.46), Math.sin(a) * (big ? 3.62 : 3.46)); g.stroke(); if (big) { g.save(); g.rotate(a + PI / 2); g.translate(0, -3.78); g.scale(0.0022, 0.0022); g.font = `700 100px "Advent Pro"`; g.textAlign = "center"; g.fillText(String(i * 5), 0, 0); g.restore(); } } };
  const FLOOR = {
    ring,
    f1(g) { const t = tracks && (tracks.suzuka || Object.values(tracks)[0]); if (t) { const k = Math.min(13.6 / t.w, 13.6 / t.h), p = new Path2D(t.d); g.save(); g.scale(k, k); g.translate(-t.w / 2, -t.h / 2); g.lineJoin = g.lineCap = "round"; g.lineWidth = 0.34 / k; g.stroke(p); g.restore(); } g.lineWidth = 0.07; g.beginPath(); g.moveTo(-2.2, -1.35); g.lineTo(2.75, -1.35); g.lineTo(2.75, 1.35); g.lineTo(-2.2, 1.35); g.stroke(); },
    weather(g) { g.lineWidth = 0.035; for (let i = 0; i < 9; i++) { const r = 1.6 + i * 0.62; g.beginPath(); for (let k = 0; k <= 90; k++) { const a = k / 90 * PI * 2, q = r * (1 + 0.13 * Math.sin(a * 2 + i * 0.35) + 0.07 * Math.sin(a * 3 - i * 0.5)); g[k ? "lineTo" : "moveTo"](Math.cos(a) * q * 1.18, Math.sin(a) * q * 0.86); } g.closePath(); g.stroke(); if (i % 2) { g.save(); g.translate(r * 1.25, 0.1); g.scale(0.0026, 0.0026); g.font = `700 100px "Advent Pro"`; g.textAlign = "center"; g.fillText(String(1000 + i * 4), 0, 0); g.restore(); } } },
    cinema(g) { g.lineWidth = 0.05; for (let i = -6; i < 7; i++) { g.beginPath(); g.roundRect(i * 1.1 - 0.3, -2.35, 0.6, 0.42, 0.08); g.stroke(); g.beginPath(); g.roundRect(i * 1.1 - 0.3, 1.93, 0.6, 0.42, 0.08); g.stroke(); } g.beginPath(); g.moveTo(-7.4, -2.7); g.lineTo(7.4, -2.7); g.moveTo(-7.4, 2.7); g.lineTo(7.4, 2.7); g.stroke(); },
    night(g) { g.save(); g.beginPath(); g.rect(-3.3, -1.75, 6.6, 3.5); g.rect(-3.0, -1.45, 6.0, 2.9); g.clip("evenodd"); g.lineWidth = 0.16; for (let x = -7; x < 7; x += 0.4) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x + 2, 2); g.stroke(); } g.restore(); g.lineWidth = 0.02; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(i * 0.8, -7.4); g.lineTo(i * 0.8, 7.4); g.moveTo(-7.4, i * 0.8); g.lineTo(7.4, i * 0.8); g.stroke(); } },
    pong(g) { g.lineWidth = 0.09; g.strokeRect(-4.9, -2.65, 9.8, 5.3); g.beginPath(); g.moveTo(-4.9, 0); g.lineTo(4.9, 0); g.stroke(); g.lineWidth = 0.05; g.setLineDash([0.12, 0.09]); g.beginPath(); g.moveTo(0, -3.1); g.lineTo(0, 3.1); g.stroke(); g.setLineDash([]); },
    kana(g) { const s = 1.5; g.lineWidth = 0.028; for (let x = -4; x < 5; x++) for (let y = -2; y < 3; y++) { g.strokeRect(x * s - s / 2 + 0.05, y * s - s / 2 + 0.05, s - 0.1, s - 0.1); } g.lineWidth = 0.014; g.setLineDash([0.07, 0.06]); for (let x = -4; x < 5; x++) for (let y = -2; y < 3; y++) { g.beginPath(); g.moveTo(x * s, y * s - s / 2); g.lineTo(x * s, y * s + s / 2); g.moveTo(x * s - s / 2, y * s); g.lineTo(x * s + s / 2, y * s); g.stroke(); } g.setLineDash([]); g.textAlign = "center"; [..."かなたびあいうえおきくけこさしすせそ"].forEach((c, i) => { const x = i % 9 - 4, y = [2, -2, 1][Math.floor(i / 9)]; g.save(); g.translate(x * s, y * s + 0.42); g.scale(0.011, 0.011); g.font = `100px "Mochiy Pop One"`; g.fillText(c, 0, 0); g.restore(); }); },
    out(g) { g.lineWidth = 0.09; for (const s of [1, -1]) { g.beginPath(); g.moveTo(-3.0, s * 1.55); g.lineTo(7.4, s * 1.55); g.stroke(); } for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(3.4 + i * 1.3, -0.62); g.lineTo(4.1 + i * 1.3, 0); g.lineTo(3.4 + i * 1.3, 0.62); g.lineTo(3.75 + i * 1.3, 0.62); g.lineTo(4.45 + i * 1.3, 0); g.lineTo(3.75 + i * 1.3, -0.62); g.fill(); } g.beginPath(); g.moveTo(-3.0, -1.55); g.lineTo(-3.0, 1.55); g.stroke(); },
  };
  // one channel, like the words: the colour is the ink of the room, and ten floors do not eat the video memory
  function floor(id) { if (!FLOOR[id]) return clear; return keep(`f|${id}`, () => { const n = low ? 768 : 1536, [c, g] = canvas(n, n, true); g.setTransform(n / 15, 0, 0, -n / 15, n / 2, n / 2); g.strokeStyle = g.fillStyle = "#fff"; FLOOR[id](g); return mono(g, n, n); }); }

  return { word, deco, floor, clear, warm(t) { if (t && t !== clear) renderer.initTexture(t); }, drop(keepKeys) { for (const [k, t] of cache) if (!keepKeys.has(t)) { t.dispose(); cache.delete(k); } }, size: () => cache.size, words };
}
