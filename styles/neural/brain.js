/* ==========================================================
   The network of the Neural style. Runs in a Worker and really learns in the visitor's browser.
   Input: a point of the picture (x, y) -> 64 fixed waves -> 4 hidden layers of 64 neurons -> 4 outputs: red, green, blue, opacity.
   Learning: Adam on random batches of pixels. The math runs in a tiny WebAssembly SIMD kernel
   (source: design/neural/kernel.wat), with a plain JavaScript copy for browsers without SIMD.
   Messages in:  init, target, use, run, reset, mask.   Messages out: "net" (weights + honest counters), "pic" (a finished picture).
   ========================================================== */
"use strict";
var KERNEL = "AGFzbQEAAAABJQRgCH9/f39/f39/AGAEf39/fwBgA39/fwBgCX9/f39/fX19fQADBgUAAQECAwUDAQBQBykGA21lbQIABGdlbW0AAARzb2Z0AAEEcmVsdQACA211bAADBGFkYW0ABAr6BQWlAgMHfwR7BH8gBUECdCELQQAhCAJAA0AgCCADTg0BIAAgCCAGbGohDCABIQ1BACEJAkADQCAJIARODQEgDP0JAgAhDyAMIAdq/QkCACEQIAwgB0EBdGr9CQIAIREgDCAHQQNsav0JAgAhEiAMIAdBAnRqIQwgDSALaiETIBMgC2ohFCAUIAtqIRUgAiAIIAtsaiEOIA4gC2ohFgNAIA4gDv0ABAAgDyAN/QAEAP3mASAQIBP9AAQA/eYB/eQBIBEgFP0ABAD95gEgEiAV/QAEAP3mAf3kAf3kAf3kAf0LBAAgDUEQaiENIBNBEGohEyAUQRBqIRQgFUEQaiEVIA5BEGohDiAOIBZJDQALIBUhDSAJQQRqIQkMAAsLIAhBAWohCAwACwsLbAICewF/IAAgA0ECdGohBgNAIAD9AAQAIQRDAACAP/0TQwAAgD/9EyAE/eAB/eQB/ecBIQUgASAEIAX95gH9CwQAIAIgBSAF/eYB/QsEACAAQRBqIQAgAUEQaiEBIAJBEGohAiAAIAZJDQALC2kCAnsBfyAAIANBAnRqIQYDQCAA/QAEACEEQwAAgD/9E0PNzEw9/RMgBEMAAAAA/RP9RP1SIQUgASAEIAX95gH9CwQAIAIgBf0LBAAgAEEQaiEAIAFBEGohASACQRBqIQIgACAGSQ0ACws7AQF/IAAgAkECdGohAwNAIAAgAP0ABAAgAf0ABAD95gH9CwQAIABBEGohACABQRBqIQEgACADSQ0ACwu9AQIDewF/IAAgBEECdGohDANAIAH9AAQAIQkgCSAG/RMgAv0ABAAgCf3lAf3mAf3kASEKIAkgCf3mASEJIAkgB/0TIAP9AAQAIAn95QH95gH95AEhCyACIAr9CwQAIAMgC/0LBAAgAUMAAAAA/RP9CwQAIAAgAP0ABAAgBf0TIAr95gEgC/3jASAI/RP95AH95wH95QH9CwQAIABBEGohACABQRBqIQEgAkEQaiECIANBEGohAyAAIAxJDQALCw==";
var N = 64, HID = 4, OUT = 4, B = 512, LIMIT = 3600;
var dims = [N, N, N, N, N, OUT], ks, f32, layers = [], X, simd = true, top = 1024;

/* ---------- kernels ---------- */
function boot() {
  try {
    var bin = Uint8Array.from(atob(KERNEL), function (c) { return c.charCodeAt(0); });
    ks = new WebAssembly.Instance(new WebAssembly.Module(bin)).exports;
    f32 = new Float32Array(ks.mem.buffer);
  } catch (e) { simd = false; f32 = new Float32Array(80 * 16384); ks = plain(f32); B = 256; }
}
function plain(h) {
  return {
    gemm: function (a, b, c, m, k, n, ars, acs) {
      a >>= 2; b >>= 2; c >>= 2; ars >>= 2; acs >>= 2;
      for (var i = 0; i < m; i++) for (var p = 0; p < k; p++) {
        var v = h[a + i * ars + p * acs], bi = b + p * n, ci = c + i * n;
        for (var j = 0; j < n; j++) h[ci + j] += v * h[bi + j];
      }
    },
    soft: function (x, y, d, n) { x >>= 2; y >>= 2; d >>= 2; for (var i = 0; i < n; i++) { var v = h[x + i], r = 1 / (1 + Math.abs(v)); h[y + i] = v * r; h[d + i] = r * r; } },
    mul: function (a, b, n) { a >>= 2; b >>= 2; for (var i = 0; i < n; i++) h[a + i] *= h[b + i]; },
    adam: function (p, g, m, v, n, lr, b1, b2, eps) {
      p >>= 2; g >>= 2; m >>= 2; v >>= 2;
      for (var i = 0; i < n; i++) { var q = h[g + i]; h[m + i] = q + b1 * (h[m + i] - q); h[v + i] = q * q + b2 * (h[v + i] - q * q); h[g + i] = 0; h[p + i] -= lr * h[m + i] / (Math.sqrt(h[v + i]) + eps); }
    },
  };
}
function alloc(n) { var p = top; top = (top + n * 4 + 63) & ~63; return p; }

/* ---------- random numbers ---------- */
var seed = 7;
function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd()); }

/* ---------- the network ---------- */
var waves = new Float32Array(N), dead = [], step = 0, seen = 0, local = 0, loss = 0, pics = false;
function build() {
  for (var i = 0; i < dims.length - 1; i++) {
    var a = dims[i], b = dims[i + 1], n = a * b + b;
    layers.push({ a: a, b: b, n: n, W: alloc(n), g: alloc(n), m: alloc(n), v: alloc(n), T: alloc(a * b), Z: alloc(B * b), Y: alloc(B * b), D: alloc(B * b), E: alloc(B * b) });
  }
  X = alloc(B * N);
  for (var k = 0; k < N; k++) waves[k] = gauss() * (k < N / 2 ? 3 : 9);   // 32 pairs (frequency along x, along y): broad waves and fine ones
}
function fresh() {
  layers.forEach(function (l, i) {
    var w = l.W >> 2, last = i === layers.length - 1, s = (last ? 1.1 : 1.6) / Math.sqrt(l.a), nn = l.a * l.b;
    for (var k = 0; k < nn; k++) f32[w + k] = gauss() * s;
    for (k = 0; k < l.b; k++) f32[w + nn + k] = last ? .45 : gauss() * .3;
    f32.fill(0, l.m >> 2, (l.m >> 2) + l.n); f32.fill(0, l.v >> 2, (l.v >> 2) + l.n); f32.fill(0, l.g >> 2, (l.g >> 2) + l.n);
  });
  step = seen = local = 0; loss = 0;
}
function kill(p, d, rows) { for (var r = 0; r < rows; r++) for (var k = 0; k < d.length; k++) f32[(p >> 2) + r * N + d[k]] = 0; }
function forward(rows) {
  if (dead[0] && dead[0].length) kill(X, dead[0], rows);
  for (var i = 0; i < layers.length; i++) {
    var l = layers[i], z = l.Z >> 2, bias = (l.W >> 2) + l.a * l.b;
    for (var r = 0; r < rows; r++) f32.copyWithin(z + r * l.b, bias, bias + l.b);
    ks.gemm(i ? layers[i - 1].Y : X, l.W, l.Z, rows, l.a, l.b, l.a * 4, 4);
    if (i < HID) { ks.soft(l.Z, l.Y, l.D, rows * l.b); if (dead[i + 1] && dead[i + 1].length) { kill(l.Y, dead[i + 1], rows); kill(l.D, dead[i + 1], rows); } }
  }
}

/* ---------- pictures to learn ---------- */
var geo = {}, targets = {}, T = null;
function geometry(w, h) {
  var key = w + "x" + h; if (geo[key]) return geo[key];
  var P = w * h, F = new Float32Array(P * N), i, k;
  for (i = 0; i < P; i++) {
    var x = ((i % w) + .5) / w * 2 - 1, y = (((i / w) | 0) + .5) / h * 2 - 1;
    for (k = 0; k < N / 2; k++) { var t = Math.PI * (waves[k * 2] * x + waves[k * 2 + 1] * y); F[i * N + k * 2] = Math.sin(t); F[i * N + k * 2 + 1] = Math.cos(t); }
  }
  return (geo[key] = { w: w, h: h, P: P, F: F });
}
function addTarget(m) {
  var g = geometry(m.w, m.h), y = new Float32Array(g.P * 4), d = m.data;
  for (var i = 0; i < g.P; i++) { var a = d[i * 4 + 3] / 255; for (var c = 0; c < 3; c++) y[i * 4 + c] = d[i * 4 + c] / 255 * a; y[i * 4 + 3] = a; }
  // the face is looked at twice as often as the rest, like people do
  var order = [], f = m.focus; for (i = 0; i < g.P; i++) { order.push(i); var px = i % g.w / g.w, py = i / g.w / g.h; if (f && px > f[0] && px < f[2] && py > f[1] && py < f[3]) order.push(i); }
  targets[m.id] = { id: m.id, g: g, y: y, order: Uint32Array.from(order), at: order.length };
}

/* ---------- one step of learning ---------- */
var idx = new Uint32Array(512);
function learn() {
  var g = T.g, P = T.order.length, i, k, c, j, r;
  for (k = 0; k < B; k++) {
    if (T.at >= P) { for (i = P - 1; i > 0; i--) { j = (rnd() * (i + 1)) | 0; r = T.order[i]; T.order[i] = T.order[j]; T.order[j] = r; } T.at = 0; }
    i = idx[k] = T.order[T.at++]; f32.set(g.F.subarray(i * N, i * N + N), (X >> 2) + k * N);
  }
  forward(B);
  var last = layers[HID], z = last.Z >> 2, e = last.E >> 2, sum = 0, sc = 2 / B;
  for (k = 0; k < B; k++) for (c = 0; c < OUT; c++) { var d = f32[z + k * OUT + c] - T.y[idx[k] * 4 + c]; sum += d * d; f32[e + k * OUT + c] = d * sc; }
  sum /= B * OUT; loss = local ? loss * .94 + sum * .06 : sum;
  for (i = HID; i >= 0; i--) {
    var l = layers[i], inp = i ? layers[i - 1].Y : X, ge = l.E >> 2, gb = (l.g >> 2) + l.a * l.b;
    if (i < HID) ks.mul(l.E, l.D, B * l.b);
    ks.gemm(inp, l.E, l.g, l.a, B, l.b, 4, l.a * 4);
    for (k = 0; k < B; k++) for (j = 0; j < l.b; j++) f32[gb + j] += f32[ge + k * l.b + j];
    if (i) {
      var w0 = l.W >> 2, t0 = l.T >> 2, q = layers[i - 1];
      for (k = 0; k < l.a; k++) for (j = 0; j < l.b; j++) f32[t0 + j * l.a + k] = f32[w0 + k * l.b + j];
      f32.fill(0, q.E >> 2, (q.E >> 2) + B * q.b); ks.gemm(l.E, l.T, q.E, B, l.b, l.a, l.b * 4, 4);
    }
  }
  step++; local++; seen += B;
  var lr = .013 * Math.min(1, local / 20) / (1 + local / 700) * Math.sqrt(1 - Math.pow(.999, step)) / (1 - Math.pow(.9, step));
  for (i = 0; i <= HID; i++) { l = layers[i]; ks.adam(l.W, l.g, l.m, l.v, (l.n + 3) & ~3, lr, .9, .999, 1e-8); }
}

/* ---------- a whole picture on the CPU (pages without WebGL) ---------- */
function picture() {
  var x, y, g = T.g, o = new Uint8ClampedArray(g.P * 4), z = layers[HID].Z >> 2;
  for (var s = 0; s < g.P; s += B) {
    var m = Math.min(B, g.P - s); f32.set(g.F.subarray(s * N, (s + m) * N), X >> 2); forward(m);
    for (var i = 0; i < m; i++) { var a = Math.max(.004, Math.min(1, f32[z + i * 4 + 3])); for (var c = 0; c < 3; c++) o[(s + i) * 4 + c] = f32[z + i * 4 + c] / a * 255; x = (s + i) % g.w; y = (s + i) / g.w | 0; o[(s + i) * 4 + 3] = (a - .08) / .84 * 255 * Math.min(1, x / 10, (g.w - 1 - x) / 10, y / 10); }   // soft edges: the noise of an untrained network has no frame
  }
  postMessage({ t: "pic", id: T.id, w: g.w, h: g.h, data: o }, [o.buffer]);
}

/* ---------- the loop: a set number of steps per second, never more than ~60% of the time ---------- */
var rate = 0, due = 0, lastT = 0, lastPost = 0, busy = false, sps = 0, spsN = 0, spsT = 0, lastPic = 0, shown = false;
function send(force) {
  var size = 0; layers.forEach(function (l) { size += l.n; });
  var o = new Float32Array(size), p = 0; layers.forEach(function (l) { o.set(f32.subarray(l.W >> 2, (l.W >> 2) + l.n), p); p += l.n; });
  postMessage({ t: "net", W: o, step: step, seen: seen, local: local, loss: loss, epoch: T ? local * B / T.order.length : 0, sps: sps, id: T && T.id, done: local >= LIMIT, simd: simd }, [o.buffer]);
}
function loop() {
  var now = performance.now(), dt = Math.min(100, now - lastT); lastT = now;
  if (!rate || !T || local >= LIMIT) { busy = false; if (T) { send(); if (pics) picture(); } return; }
  due = Math.min(due + rate * dt / 1000, 40);
  while (due >= 1 && performance.now() - now < 14 && local < LIMIT) { learn(); due--; spsN++; }
  now = performance.now();
  if (now - spsT > 1000) { sps = Math.round(spsN * 1000 / (now - spsT)); spsN = 0; spsT = now; }
  if (now - lastPost > 70) { lastPost = now; send(); }
  if (pics && (now - lastPic > pics || (!shown && local >= 40))) { shown = true; lastPic = now; picture(); } // the first picture comes at once, so the place never stands empty
  setTimeout(loop, 8);
}
function wake() { if (!busy) { busy = true; lastT = spsT = performance.now(); spsN = 0; loop(); } }

onmessage = function (e) {
  var m = e.data;
  if (m.t === "init") {
    seed = m.seed || 7; boot(); build(); fresh(); pics = m.pics || 0;
    for (var i = 0; i <= HID; i++) dead[i] = [];
    postMessage({ t: "ready", waves: waves, simd: simd });
  } else if (m.t === "target") addTarget(m);
  else if (m.t === "use") { if (targets[m.id] && (!T || T.id !== m.id)) { T = targets[m.id]; local = 0; wake(); } }
  else if (m.t === "run") { rate = m.rate; if (rate) wake(); }
  else if (m.t === "reset") { fresh(); wake(); }
  else if (m.t === "mask") { dead[m.layer] = m.dead; local = Math.min(local, LIMIT - 900); wake(); if (T) send(); }
};
