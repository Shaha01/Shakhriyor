/* ==========================================================
   НАСКВОЗЬ · face
   A thread of its own: it gets a small grey picture of the camera and answers where the face is. Nothing leaves the page: there is no network here.
   The method and the trained trees (face.bin) are pico, "Object Detection with Pixel Intensity Comparisons Organized in Decision Trees".

   The MIT License. Copyright (c) 2013 Nenad Markus
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"),
   to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
   and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
   ========================================================== */
"use strict";
let depth = 0, trees = 0, leaves = 0, codes, preds, limits, last = null, lost = 9;

function unpack(buf) { // 8 bytes of history, depth, number of trees; then every tree: pairs of points, answers of the leaves, the lowest score that may go on
  const v = new DataView(buf); depth = v.getInt32(8, true); trees = v.getInt32(12, true); leaves = 1 << depth; let p = 16;
  codes = new Int8Array(trees * leaves * 4); preds = new Float32Array(trees * leaves); limits = new Float32Array(trees);
  for (let t = 0; t < trees; t++) {
    codes.set(new Int8Array(buf, p, leaves * 4 - 4), t * leaves * 4 + 4); p += leaves * 4 - 4;
    for (let i = 0; i < leaves; i++, p += 4) preds[t * leaves + i] = v.getFloat32(p, true);
    limits[t] = v.getFloat32(p, true); p += 4;
  }
}
function score(r, c, s, px, w) { // how much the square of size s around (r, c) looks like a face; -1 = not at all
  r *= 256; c *= 256; let o = 0;
  for (let t = 0, root = 0; t < trees; t++, root += leaves * 4) {
    let i = 1; for (let j = 0; j < depth; j++) { const q = root + i * 4; i = 2 * i + (px[((r + codes[q] * s) >> 8) * w + ((c + codes[q + 1] * s) >> 8)] <= px[((r + codes[q + 2] * s) >> 8) * w + ((c + codes[q + 3] * s) >> 8)] ? 1 : 0); }
    o += preds[t * leaves + i - leaves]; if (o <= limits[t]) return -1;
  }
  return o - limits[trees - 1];
}
function scan(px, w, h, x0, y0, x1, y1, s0, s1, grow, shift) {
  const hits = []; for (let s = s0; s <= s1; s *= grow) { const z = Math.round(s), step = Math.max(1, Math.floor(shift * z)), e = (z >> 1) + 1; for (let r = Math.max(e, y0 | 0); r <= Math.min(h - e, y1); r += step) for (let c = Math.max(e, x0 | 0); c <= Math.min(w - e, x1); c += step) { const q = score(r, c, z, px, w); if (q > 0) hits.push([c, r, z, q]); } } return hits;
}
function best(hits) { // hits that cover each other are one face; the strongest group wins, its middle is the answer
  hits.sort((a, b) => b[3] - a[3]); const used = new Uint8Array(hits.length); let top = null;
  for (let i = 0; i < hits.length; i++) {
    if (used[i]) continue; const a = hits[i]; let x = 0, y = 0, s = 0, q = 0;
    for (let j = i; j < hits.length; j++) { const b = hits[j], ox = Math.min(a[0] + a[2] / 2, b[0] + b[2] / 2) - Math.max(a[0] - a[2] / 2, b[0] - b[2] / 2), oy = Math.min(a[1] + a[2] / 2, b[1] + b[2] / 2) - Math.max(a[1] - a[2] / 2, b[1] - b[2] / 2); if (ox <= 0 || oy <= 0 || ox * oy / (a[2] * a[2] + b[2] * b[2] - ox * oy) < 0.2) continue; used[j] = 1; x += b[0] * b[3]; y += b[1] * b[3]; s += b[2] * b[3]; q += b[3]; }
    if (!top || q > top.q) top = { x: x / q, y: y / q, s: s / q, q };
  }
  return top;
}
function look(px, w, h) {
  let f = null; if (last && lost < 6) { const { x, y, s } = last, d = s * 0.42; f = best(scan(px, w, h, x - d, y - d, x + d, y + d, s * 0.76, Math.min(s * 1.32, h - 3), 1.07, 0.055)); if (f && f.q < 14) f = null; }
  if (!f && (!last || lost > 1)) { f = best(scan(px, w, h, 0, 0, w, h, h * 0.20, h - 3, 1.12, 0.09)); if (f && f.q < 24) f = null; }
  if (f) { last = f; lost = 0; } else if (++lost > 5) last = null; return f;
}
onmessage = (e) => { const d = e.data; if (d.trees) { unpack(d.trees); postMessage({ ready: trees }); return; } const px = new Uint8Array(d.px), t = performance.now(), face = look(px, d.w, d.h); postMessage({ px: d.px, face, ms: performance.now() - t }, [d.px]); };
