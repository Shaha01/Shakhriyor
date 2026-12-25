/* ==========================================================
   The language layer: a small convolutional network that reads one hiragana drawn by the visitor.
   It was trained beforehand (design/neural/kana_train.py) on skeletons of free fonts; the weights are in kana.bin (int8, 72 KB).
   conv 5x5x16 /2 -> conv 3x3x32 /2 -> conv 3x3x64 /2 -> 46 letters. Runs once per stroke, about a millisecond.
   ========================================================== */
window.KANA = (function () {
  "use strict";
  var LIST = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん";
  var ROMAJI = "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n".split(" ");
  var shape = [[1, 16, 5], [16, 32, 3], [32, 64, 3]], L = null, maps = [];

  function load(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }).then(function (buf) {
      var at = 0; L = [];
      shape.map(function (s) { return [s[0] * s[2] * s[2], s[1]]; }).concat([[1024, 46]]).forEach(function (d) {
        var a = d[0], b = d[1], q = new Float32Array(buf.slice(at, at + b * 4)), c = new Float32Array(buf.slice(at + b * 4, at + b * 8)), w8 = new Int8Array(buf, at + b * 8, a * b), w = new Float32Array(a * b);
        for (var i = 0; i < w.length; i++) w[i] = w8[i] * q[i % b];
        L.push({ a: a, b: b, W: w, c: c }); at += b * 8 + a * b;
      });
    });
  }
  function conv(x, n, l, s) {   // x: channels first, n x n
    var A = s[0], O = s[1], k = s[2], p = k >> 1, m = n / 2, y = new Float32Array(O * m * m), acc = new Float32Array(O);
    for (var r = 0; r < m; r++) for (var c = 0; c < m; c++) {
      acc.set(l.c);
      for (var a = 0; a < A; a++) for (var i = 0; i < k; i++) for (var j = 0; j < k; j++) {
        var yy = r * 2 + i - p, xx = c * 2 + j - p; if (yy < 0 || xx < 0 || yy >= n || xx >= n) continue;
        var v = x[(a * n + yy) * n + xx]; if (!v) continue; var w = ((a * k + i) * k + j) * O; for (var o = 0; o < O; o++) acc[o] += v * l.W[w + o];
      }
      for (o = 0; o < O; o++) y[(o * m + r) * m + c] = acc[o] > 0 ? acc[o] : .1 * acc[o];
    }
    return y;
  }
  /* strokes: arrays of [x, y] in any units -> 32 x 32, drawn exactly like the training samples */
  function raster(strokes) {
    var lx = 1e9, ly = 1e9, hx = -1e9, hy = -1e9, len = 0;
    strokes.forEach(function (s) { s.forEach(function (p, i) { lx = Math.min(lx, p[0]); hx = Math.max(hx, p[0]); ly = Math.min(ly, p[1]); hy = Math.max(hy, p[1]); if (i) len += Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]); }); });
    var size = Math.max(hx - lx, hy - ly); if (!(size > 0) || len < 1) return null;
    var k = 50 / size, a = new Float32Array(4096), q = new Float32Array(4096);
    strokes.forEach(function (s) {
      for (var i = 0; i < s.length; i++) {
        var p = s[i], n = s[i ? i - 1 : 0], m = Math.max(1, Math.ceil(Math.hypot(p[0] - n[0], p[1] - n[1]) * k));
        for (var j = 0; j <= m; j++) { var x = Math.round(31.5 + (n[0] + (p[0] - n[0]) * j / m - (lx + hx) / 2) * k), y = Math.round(31.5 + (n[1] + (p[1] - n[1]) * j / m - (ly + hy) / 2) * k); a[Math.max(1, Math.min(62, y)) * 64 + Math.max(1, Math.min(62, x))] = 1; }
      }
    });
    for (var t = 0; t < 2; t++) [64, 1].forEach(function (d) { for (var i = 64; i < 4032; i++) q[i] = Math.min(1, a[i] + .6 * (a[i - d] + a[i + d])); a.set(q); });
    var o = new Float32Array(1024); for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) { var i = y * 128 + x * 2; o[y * 32 + x] = (a[i] + a[i + 1] + a[i + 64] + a[i + 65]) / 4; }
    return o;
  }
  /* -> [{ i, k, r, p }] sorted by probability, or null when there is nothing to read */
  function read(strokes) {
    var x = L && raster(strokes); if (!x) return null; maps = [x];
    for (var n = 32, i = 0; i < 3; i++, n /= 2) maps.push(x = conv(x, n, L[i], shape[i]));
    var d = L[3], z = Float32Array.from(d.c), top = -1e9, sum = 0; for (i = 0; i < 1024; i++) if (x[i]) for (var o = 0; o < 46; o++) z[o] += x[i] * d.W[i * 46 + o];
    for (o = 0; o < 46; o++) top = Math.max(top, z[o]); for (o = 0; o < 46; o++) sum += (z[o] = Math.exp(z[o] - top));
    return Array.from(z, function (v, i) { return { i: i, k: LIST[i], r: ROMAJI[i], p: v / sum }; }).sort(function (a, b) { return b.p - a.p; });
  }
  /* what the 16 + 32 first filters (and 16 of the last) answered: 64 cells of 16 x 16 for the cards of the scene */
  function sheet() {
    var out = new Uint8Array(64 * 64 * 4).fill(128); if (maps.length < 4) return out;
    for (var c = 0; c < 64; c++) {
      var m = c < 16 ? maps[1] : c < 48 ? maps[2] : maps[3], n = c < 16 ? 16 : c < 48 ? 8 : 4, ch = c < 16 ? c : c < 48 ? c - 16 : (c - 48) * 4, mx = 1e-3, i;
      for (i = 0; i < n * n; i++) mx = Math.max(mx, Math.abs(m[ch * n * n + i]));
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
        var v = m[(ch * n + ((y * n) >> 4)) * n + ((x * n) >> 4)] / mx, t = c >> 2, at = (((t >> 2) * 16 + y) * 64 + (t & 3) * 16 + x) * 4 + (c & 3);
        out[at] = 128 + 127 * Math.max(-1, Math.min(1, v > 0 ? v : v * 4));
      }
    }
    return out;
  }
  return { LIST: LIST, ROMAJI: ROMAJI, load: load, read: read, raster: raster, sheet: sheet, ok: function () { return !!L; } };
})();
