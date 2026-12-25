/* ==========================================================
   TUNNEL · paint
   Small pictures drawn by code: street signs, kana for the lanterns, brake boards and the frames of the film.
   ========================================================== */
(function () {
  "use strict";
  const TN = window.TN, { TAU, rng } = TN.m;
  const KANA = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん";
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* white on black, one channel: 16 signs, 46 kana, 3 brake boards */
  TN.paintGlyphs = function (E) {
    const c = cv(256, 256), g = c.getContext("2d", { willReadFrequently: false }), clear = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; };
    const word = (t, font, max = 230, size = 200) => { g.font = font.replace("$", size); const w = g.measureText(t).width; if (w > max) g.font = font.replace("$", Math.floor(size * max / w)); g.fillText(t, 128, 134); };
    const jp = '400 $px "Dela Gothic One", sans-serif', lat = '900 $px Geologica, sans-serif', arrow = (y) => { g.beginPath(); g.moveTo(26, y - 24); g.lineTo(140, y - 24); g.lineTo(140, y - 62); g.lineTo(232, y); g.lineTo(140, y + 62); g.lineTo(140, y + 24); g.lineTo(26, y + 24); g.fill(); };
    const S = [() => word("夜市", jp), () => word("電脳", jp), () => word("夢", jp, 220, 230), () => word("拉麺", jp), () => arrow(128), () => word("24/7", lat), () => word("SHA", lat), () => word("光速", jp), () => word("出口", jp),
      () => { g.lineWidth = 20; [96, 60, 24].forEach((r) => { g.beginPath(); g.arc(128, 128, r, 0, TAU); g.stroke(); }); }, () => word("OCHIQ", lat, 238), () => word("ЧАЙ", lat), () => { for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(20 + i * 48, 210); g.lineTo(66 + i * 48, 128); g.lineTo(20 + i * 48, 46); g.lineTo(44 + i * 48, 46); g.lineTo(90 + i * 48, 128); g.lineTo(44 + i * 48, 210); g.fill(); } },
      () => word("音", jp, 220, 230), () => word("VUE 3", lat, 238), () => { g.lineWidth = 18; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(16 + i * 2.8, 128 + Math.sin(i / 80 * TAU * 2) * 62); g.stroke(); }];
    S.forEach((f, i) => { clear(); f(); E.layer(E.tGlyph, i, c, true); });
    [...KANA].forEach((k, i) => { clear(); word(k, '400 $px "Yuji Boku", serif', 230, 226); E.layer(E.tGlyph, 16 + i, c, true); });
    ["150", "100", "50"].forEach((k, i) => { clear(); word(k, lat, 226, 190); E.layer(E.tGlyph, 62 + i, c, true); }); clear(); E.layer(E.tGlyph, 65, c, true); E.mips(E.tGlyph);
  };

  /* four scenes of a film that does not exist, and the countdown 5 4 3 2 1 */
  TN.paintFilm = function (E) {
    const W = 512, H = 320, c = cv(W, H), g = c.getContext("2d"), R = rng(3), sky = (a, b, d) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(0.62, b); q.addColorStop(1, d); g.fillStyle = q; g.fillRect(0, 0, W, H); }, glow = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); }, hills = (y, a, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x * 0.011 * k + a) * 22 + Math.sin(x * 0.031 * k + a * 2) * 9); g.lineTo(W, H); g.fill(); };
    const man = (x, y, k, col = "#0b0506") => { g.fillStyle = col; g.beginPath(); g.arc(x, y - 58 * k, 8 * k, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 12 * k, y - 48 * k); g.lineTo(x + 12 * k, y - 48 * k); g.lineTo(x + 15 * k, y - 14 * k); g.lineTo(x + 8 * k, y); g.lineTo(x + 2 * k, y); g.lineTo(x, y - 14 * k); g.lineTo(x - 3 * k, y); g.lineTo(x - 9 * k, y); g.lineTo(x - 14 * k, y - 14 * k); g.fill(); };
    const scenes = [
      () => { sky("#7c3a4a", "#ffb35c", "#ffe2a6"); glow(330, 176, 190, "rgba(255,236,180,.95)"); g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(330, 176, 46, 0, TAU); g.fill(); hills(214, 0.4, "#a8543a", 1); hills(248, 2, "#4a1f22", 1.3); man(176, 262, 1.2); hills(276, 4, "#16090c", 0.8); },
      () => { sky("#0c1c3c", "#2c5c86", "#8fc4d0"); g.fillStyle = "#e8f6ff"; for (let i = 0; i < 70; i++) g.fillRect(R() * W, R() * 170, 1.6, 1.6); glow(256, 236, 120, "rgba(255,226,170,.9)"); g.fillStyle = "#0a0e18"; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 232); g.lineTo(W, 232); g.lineTo(W, H); g.fill(); g.fillStyle = "#26304a"; g.beginPath(); g.moveTo(238, 232); g.lineTo(274, 232); g.lineTo(420, H); g.lineTo(92, H); g.fill(); g.fillStyle = "#ffe9b0"; for (let i = 0; i < 5; i++) { const k = Math.pow(1.75, i); g.fillRect(255 - k * 0.5, 234 + k * 4, k, k * 2.6); } [226, 286].forEach((x) => glow(x, 240, 26, "rgba(255,250,220,1)")); },
      () => { sky("#140a26", "#5a2a68", "#f08a5a"); glow(256, 250, 170, "rgba(255,240,190,1)"); g.fillStyle = "#f7e9d2"; g.beginPath(); g.moveTo(256, 48); g.quadraticCurveTo(284, 92, 278, 170); g.lineTo(234, 170); g.quadraticCurveTo(228, 92, 256, 48); g.fill(); g.fillStyle = "#c8402e"; g.beginPath(); g.moveTo(278, 130); g.lineTo(304, 186); g.lineTo(278, 172); g.moveTo(234, 130); g.lineTo(208, 186); g.lineTo(234, 172); g.fill(); g.fillStyle = "#4a7f9c"; g.beginPath(); g.arc(256, 104, 9, 0, TAU); g.fill(); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,${200 + R() * 50},${170 + R() * 60},.55)`; const a = R() * 7, r = R() * 70; g.beginPath(); g.arc(256 + Math.cos(a) * r * 1.8, 262 + Math.sin(a) * r * 0.5, 14 + R() * 26, 0, TAU); g.fill(); } },
      () => { sky("#10202c", "#28505a", "#5d8c84"); glow(356, 84, 150, "rgba(255,228,160,.95)"); g.strokeStyle = "#0a1014"; g.lineWidth = 7; g.beginPath(); g.moveTo(420, 292); g.lineTo(420, 84); g.quadraticCurveTo(418, 60, 366, 66); g.stroke(); g.strokeStyle = "rgba(220,240,240,.35)"; g.lineWidth = 1.4; for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 20); g.stroke(); } g.fillStyle = "#0c1216"; g.fillRect(0, 284, W, 40); man(238, 292, 1.35); man(276, 292, 1.25); g.beginPath(); g.moveTo(182, 204); g.quadraticCurveTo(256, 142, 330, 204); g.fill(); },
    ];
    scenes.forEach((f, i) => { f(); E.layer(E.tFilm, i, c, false); });
    for (let i = 1; i <= 5; i++) { g.fillStyle = "#d9c39a"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(60,40,20,.35)"; g.beginPath(); g.moveTo(256, 160); g.arc(256, 160, 420, -Math.PI / 2, -Math.PI / 2 + TAU * (i / 6)); g.fill(); g.strokeStyle = "#2a1c10"; g.lineWidth = 4; [118, 136].forEach((r) => { g.beginPath(); g.arc(256, 160, r, 0, TAU); g.stroke(); }); g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 160); g.lineTo(W, 160); g.moveTo(256, 0); g.lineTo(256, H); g.stroke(); g.fillStyle = "#1c120a"; g.font = "900 190px Geologica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i), 256, 172); E.layer(E.tFilm, 3 + i, c, false); }
    E.mips(E.tFilm);
  };
})();
