/* ==========================================================
   ОПЕНИНГ · props
   What the hero meets in the episodes: a racing car, a see-through umbrella, cinema seats, a neon jacket,
   a bat and a ball, tall grass. The same pen, the same palette.
   ========================================================== */
(function () {
  "use strict";
  const { TAU, clamp, mix, rng, shape, along, pen, lockPath, fill, line, inside, circle, poly } = window.INK, H = window.HERO;

  /* both halves of something symmetrical */
  const both = (g, cx, fn) => { for (const s of [1, -1]) { g.save(); g.translate(cx, 0); g.scale(s, 1); g.translate(-cx, 0); fn(s); g.restore(); } };

  /* ---------- episode 1: the car, head-on. 1200 x 760, it stands on y = 720 ---------- */
  function car(g, o) {
    o = { t: 0, shake: 1, open: 1, look: [0, 0], brow: 0.8, ...o };
    const c = H.pal(o.pal), K = "#1b1a24", L = "#3a3849", D = "#0b0a10", R = "#e0283a", W = "#f6f1e8", j = (k) => Math.sin(o.t * 47 + k * 2.1) * 2.2 * o.shake;
    /* rear wing and rear tyres */
    g.save(); g.translate(0, j(1));
    both(g, 600, () => { const t = shape([[196, 356, 0.6], [330, 340, 0.6], [344, 480], [336, 650, 0.6], [204, 656, 0.6], [188, 500]]); fill(g, t, D); inside(g, t, () => { fill(g, poly(226, 330, 262, 330, 262, 670, 226, 670), "#26232f"); }); line(g, t, c.ink, 6); });
    const rw = shape([[312, 122, 0.7], [600, 110], [888, 122, 0.7], [890, 186, 0.7], [600, 176], [310, 186, 0.7]]); fill(g, rw, R); inside(g, rw, () => fill(g, poly(300, 158, 900, 150, 900, 200, 300, 200), "#971a35")); line(g, rw, c.ink, 6);
    both(g, 600, () => { const e = shape([[296, 104, 0.8], [326, 104, 0.8], [330, 330, 0.8], [300, 330, 0.8]]); fill(g, e, K); line(g, e, c.ink, 5); });
    fill(g, poly(560, 176, 640, 176, 630, 300, 570, 300), D);
    /* airbox */
    const ab = shape([[600, 146], [656, 176], [700, 300], [720, 400], [480, 400], [500, 300], [544, 176]]); fill(g, ab, K); inside(g, ab, () => fill(g, poly(640, 120, 760, 120, 760, 420, 660, 420), D)); line(g, ab, c.ink, 6); fill(g, shape([[600, 164], [636, 184], [630, 222], [600, 232], [570, 222], [564, 184]]), "#000"); line(g, shape([[600, 164], [636, 184], [630, 222], [600, 232], [570, 222], [564, 184]]), R, 7);
    fill(g, shape([[572, 132, 0.7], [628, 132, 0.7], [622, 152, 0.7], [578, 152, 0.7]]), "#ffd400");
    /* side pods */
    both(g, 600, (s) => { const p = shape([[520, 380], [430, 392], [340, 440], [306, 530], [330, 640, 0.6], [540, 640, 0.6]]); fill(g, p, s > 0 ? L : K); inside(g, p, () => { fill(g, shape([[540, 470], [430, 470], [360, 520], [344, 660], [560, 660]]), s > 0 ? K : D); }); fill(g, shape([[452, 420], [380, 452], [356, 512], [420, 520], [486, 470]]), "#050408"); line(g, p, c.ink, 6); pen(g, [[500, 392], [420, 406], [346, 452]], 8, W, 0.4, 0); });
    g.restore();
    /* helmet with an open visor */
    g.save(); g.translate(0, j(2) * 0.7);
    const he = shape([[600, 226], [672, 246], [706, 316], [700, 396], [664, 446], [600, 460], [536, 446], [500, 396], [494, 316], [528, 246]]); fill(g, he, W);
    inside(g, he, () => {
      fill(g, shape([[650, 220], [660, 320], [640, 470], [760, 470], [760, 220]]), "#b7adc4"); fill(g, poly(576, 210, 594, 210, 594, 300, 576, 300), R); fill(g, poly(594, 210, 610, 210, 610, 300, 594, 300), "#ffd400"); fill(g, poly(610, 210, 628, 210, 628, 300, 610, 300), "#2b4cff");
      const v = shape([[506, 318], [600, 296], [694, 318], [692, 378], [600, 398], [508, 378]]); fill(g, v, "#120c16"); inside(g, v, () => {
        fill(g, shape([[520, 326], [600, 306], [680, 326], [676, 380], [600, 396], [524, 380]]), c.skin); fill(g, shape([[500, 300], [700, 300], [700, 336], [600, 322], [500, 336]]), c.skinSh); fill(g, shape([[640, 310], [650, 350], [630, 400], [700, 400], [700, 310]]), c.skinSh);
        g.save(); g.translate(600, 352); g.scale(0.44, 0.44); H.eye(g, c, -86, 8, 66, -1, o); H.eye(g, c, 86, 8, 66, 1, o); const b = o.brow; for (const s of [-1, 1]) pen(g, [[s * 160, -52 - b * 8], [s * 90, -62], [s * 24, -32 + b * 16]], 26, c.hair, 0.1, 0.6, 0.6); pen(g, [[-8, 30], [-14, 62], [0, 78]], 7, c.skinDeep, 0, 0); g.restore();
      }); line(g, v, c.ink, 6);
      const vz = shape([[492, 300], [540, 268], [600, 260], [660, 268], [708, 300], [698, 326], [600, 304], [502, 326]]); fill(g, vz, "rgba(40,30,70,.92)"); pen(g, [[516, 300], [570, 278], [640, 278]], 8, "#7ad8ff", 0, 0); line(g, vz, c.ink, 5);
      pen(g, [[560, 424], [600, 432], [640, 424]], 8, c.ink, 0, 0); for (const x of [570, 590, 610, 630]) pen(g, [[x, 412], [x, 420]], 7, c.ink, 1, 1);
    }); line(g, he, c.ink, 6); g.restore();
    /* cockpit, nose, halo */
    g.save(); g.translate(0, j(1));
    const ck = shape([[470, 470, 0.4], [500, 424], [540, 452], [600, 462], [660, 452], [700, 424], [730, 470, 0.4], [716, 560], [676, 640], [600, 668], [524, 640], [484, 560]]); fill(g, ck, K); inside(g, ck, () => { fill(g, shape([[620, 440], [636, 560], [610, 680], [760, 680], [760, 420]]), D); fill(g, shape([[470, 440], [520, 470], [540, 640], [480, 640]]), L); }); line(g, ck, c.ink, 6);
    both(g, 600, () => pen(g, [[492, 474], [514, 560], [560, 640]], 9, W, 0.2, 0));
    g.fillStyle = W; g.font = "82px 'Dela Gothic One', sans-serif"; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = R; g.lineJoin = "round"; g.strokeText("19", 600, 604); g.fillText("19", 600, 604); g.textAlign = "start";
    const ha = shape([[446, 470], [462, 380], [500, 306], [600, 276], [700, 306], [738, 380], [754, 470]], true); line(g, ha, c.ink, 36); line(g, ha, K, 26); line(g, shape([[454, 440], [470, 374], [506, 310], [600, 280], [650, 288]], true), "#6e6a86", 6); fill(g, poly(589, 284, 611, 284, 618, 470, 582, 470), c.ink); fill(g, poly(594, 288, 606, 288, 611, 468, 589, 468), K);
    g.restore();
    /* arms, front tyres, front wing */
    both(g, 600, (s) => {
      g.save(); g.translate(0, j(s + 4)); for (const [a, b] of [[500, 452], [548, 520], [600, 580]]) pen(g, [[520, a + 10], [380, b - 4], [222, b]], 15, c.ink, 1, 1);
      const t = shape([[66, 352, 0.55], [150, 330], [232, 352, 0.55], [246, 520], [234, 694, 0.55], [150, 716], [62, 694, 0.55], [50, 520]]); fill(g, t, "#141119"); inside(g, t, () => { fill(g, poly(90, 320, 126, 320, 122, 730, 86, 730), "#393344"); fill(g, poly(140, 320, 150, 320, 146, 730, 136, 730), "#393344"); fill(g, shape([[200, 330], [214, 520], [198, 720], [270, 720], [270, 330]]), "#050408"); for (let k = 0; k < 9; k++) { const y = 330 + ((k * 44 + o.t * 900) % 396); pen(g, [[60, y], [150, y + 16], [210, y]], 5, "#050408", 0.6, 0.6); } }); line(g, t, c.ink, 7); pen(g, [[232, 380], [242, 520], [230, 670]], 11, "#ffd400", 0, 0); g.restore();
    });
    const fw = shape([[96, 652, 0.7], [330, 636], [520, 628], [600, 646], [680, 628], [870, 636], [1104, 652, 0.7], [1112, 706, 0.7], [860, 716], [600, 720], [340, 716], [88, 706, 0.7]]); fill(g, fw, K); inside(g, fw, () => { fill(g, poly(80, 690, 1120, 690, 1120, 730, 80, 730), R); pen(g, [[96, 672], [340, 658], [560, 664]], 6, L, 0.8, 0.4); pen(g, [[1104, 672], [860, 658], [640, 664]], 6, "#000", 0.8, 0.4); pen(g, [[90, 688], [340, 678], [600, 684], [860, 678], [1110, 688]], 6, W, 0.7, 0.7); }); line(g, fw, c.ink, 7);
    both(g, 600, () => { const e = shape([[80, 610, 0.8], [106, 600, 0.8], [116, 712, 0.8], [84, 720, 0.8]]); fill(g, e, R); line(g, e, c.ink, 5); });
    fill(g, shape([[552, 620], [600, 606], [648, 620], [640, 676], [600, 688], [560, 676]]), R); line(g, shape([[552, 620], [600, 606], [648, 620], [640, 676], [600, 688], [560, 676]]), c.ink, 6); pen(g, [[572, 628], [600, 618], [622, 624]], 7, "#ff8a7a", 0, 0);
  }

  /* ---------- episode 2: a clear vinyl umbrella, "side" coordinates. He holds it with the far hand, the stick stands in front of his face ---------- */
  const DOME = [[-330, 150, 1], [-290, -110], [-90, -330], [250, -420], [640, -340], [900, -130], [980, 150, 1], [840, 100], [730, 140, 1], [600, 86], [460, 128, 1], [320, 80], [180, 132, 1], [40, 88], [-90, 146, 1], [-220, 112]];
  const TOP = [250, -420], RIBS = [[[80, -330], [-330, 150]], [[90, -250], [-90, 146]], [[180, -160], [180, 132]], [[370, -160], [460, 128]], [[560, -240], [730, 140]], [[700, -310], [980, 150]]];
  function umbrella(g, o, layer) {
    const c = H.pal(o.pal), t = o.t || 0, dome = shape(DOME);
    if (layer === "back") {
      fill(g, dome, "rgba(214,234,255,.16)");
      const st = [[TOP[0], TOP[1]], [214, 300], [176, 860], [140, 1420]]; pen(g, st, 17, c.ink, 1, 1); pen(g, st, 8, "#e6edf6", 1, 1);
      /* the far arm comes out from behind the chest */
      const fa = shape([[420, 1300], [330, 1330], [250, 1300], [200, 1250], [150, 1290], [170, 1370], [260, 1440], [360, 1480], [460, 1500]]); fill(g, fa, c.skinSh); line(g, fa, c.ink, 6);
      const sl = shape([[460, 1200], [360, 1230], [300, 1290, 1], [310, 1400], [350, 1500, 1], [470, 1540]]); fill(g, sl, c.clothSh); inside(g, sl, () => line(g, shape([[318, 1290], [328, 1400], [364, 1490]], true), c.trimSh, 10)); line(g, sl, c.ink, 6);
      g.save(); g.translate(76, 1130); g.scale(0.9, 0.9); H.fist(g, c); g.restore(); return;
    }
    fill(g, dome, "rgba(230,242,255,.14)");
    inside(g, dome, () => { fill(g, shape([[-300, 40], [-200, -170], [0, -300], [-90, -140], [-160, 40], [-240, 120]]), "rgba(255,255,255,.36)"); fill(g, shape([[560, -340], [760, -230], [880, -20], [820, 30], [720, -130], [580, -260]]), "rgba(255,255,255,.18)");
      const r = rng(11), wet = o.wet == null ? 1 : o.wet; for (let i = 0; i < 46 * wet; i++) { const x = -320 + r() * 1290, y = -400 + ((r() * 520 + t * (20 + r() * 30)) % 540), s = 4 + r() * 8; fill(g, circle(x, y, s * 0.72, s), "rgba(255,255,255,.62)"); } });
    for (const [m, e] of RIBS) pen(g, [TOP, m, e], 5, "rgba(255,255,255,.75)", 0.8, 0.8);
    line(g, dome, "rgba(255,255,255,.95)", 6); pen(g, [[TOP[0], TOP[1] + 4], [TOP[0], TOP[1] - 42]], 14, "#eef4ff", 1, 0.4);
  }

  /* ---------- episode 3: the row of seats in front of him, "three" coordinates ---------- */
  function seats(g, o) {
    const c = H.pal(o.pal), n = o.n || 4, w = 520;
    for (let i = 0; i < n; i++) { const x = (o.x || -500) + i * (w + 24), s = shape([[x, 1700], [x + 6, 1430], [x + 46, 1330], [x + w / 2, 1296], [x + w - 46, 1330], [x + w - 6, 1430], [x + w, 1700]]); fill(g, s, o.seat || "#0b0a0c"); inside(g, s, () => { line(g, s, o.edge || "#6b6257", 20); fill(g, shape([[x + 60, 1700], [x + 70, 1450], [x + w / 2, 1400], [x + w - 70, 1450], [x + w - 60, 1700]]), o.seatIn || "#050506"); }); line(g, s, "#000", 7); }
  }

  /* ---------- episode 4: a jacket with a high collar and a lit seam, over the polo ---------- */
  function jacket(g, o) {
    const c = H.pal(o.pal), n1 = o.neon || "#ff2a8a", n2 = o.neon2 || "#1ff0ff", J = o.cloth || "#241a4a", Jl = o.clothLit || "#4a3690", Js = o.clothSh || "#120b2b";
    const near = shape([[830, 800, 1], [902, 850], [980, 990], [1090, 1080], [1190, 1240], [1230, 1420], [1240, 1700], [640, 1700], [612, 1500], [640, 1330], [716, 1190], [786, 1040], [826, 920]]), far = shape([[420, 940, 1], [340, 1000], [210, 1080], [100, 1180], [50, 1360], [40, 1700], [400, 1700], [384, 1500], [340, 1330], [330, 1180], [376, 1060]]);
    for (const [p, sh, lit] of [[far, [[330, 1000], [330, 1200], [390, 1500], [380, 1700], [470, 1700], [430, 940]], [[30, 1700], [40, 1360], [100, 1180], [210, 1080], [230, 1140], [130, 1240], [90, 1400], [100, 1700]]], [near, [[780, 1240], [700, 1420], [740, 1700], [980, 1700], [930, 1460], [980, 1290], [1100, 1180], [920, 1200]], [[850, 860], [920, 1010], [1040, 1110], [1130, 1250], [1080, 1240], [960, 1130], [860, 1010]]]]) { fill(g, p, J); inside(g, p, () => { fill(g, shape(sh), Js); fill(g, shape(lit), Jl); }); line(g, p, c.ink, 7); }
    const glow = (p, col, w) => { g.save(); g.shadowColor = col; g.shadowBlur = 26; line(g, p, col, w); g.restore(); line(g, p, "#fff", w * 0.32); };
    glow(shape([[866, 850], [848, 960], [800, 1080], [730, 1210], [656, 1350], [630, 1500], [652, 1690]], true), n1, 11); glow(shape([[388, 1000], [352, 1080], [352, 1190], [366, 1330], [404, 1500], [418, 1690]], true), n1, 11);
    glow(shape([[1130, 1260], [1120, 1370], [1160, 1450], [1150, 1580]], true), n2, 7); glow(shape([[140, 1330], [180, 1400], [172, 1520]], true), n2, 7);
    g.save(); g.shadowColor = n2; g.shadowBlur = 20; g.fillStyle = n2; g.font = "72px 'Dela Gothic One', sans-serif"; g.translate(o.flip ? 1010 : 850, o.flip ? 1440 : 1420); g.rotate(0.12); if (o.flip) g.scale(-1, 1); g.fillText("SHA", 0, 0); g.restore();
  }
  /* a line of light under the eye */
  function implant(g, o) {
    const n = o.neon2 || "#1ff0ff", p = shape([[660, 566], [690, 586, 1], [690, 650, 1], [650, 690, 1], [650, 742]], true); g.save(); g.shadowColor = n; g.shadowBlur = 22; line(g, p, n, 7); fill(g, circle(650, 748, 9), n); fill(g, circle(656, 562, 7), n); line(g, shape([[690, 620], [716, 636, 1], [716, 676]], true), n, 5); g.restore(); line(g, p, "#fff", 2);
  }

  /* ---------- episode 5: the bat comes at the viewer, "three" coordinates ---------- */
  function bat(g, o) {
    const c = H.pal(o.pal), b = o.k || 0; g.save(); g.translate(960, 1440); g.rotate(b * 0.16); g.scale(1 + b * 0.06, 1 + b * 0.06); g.translate(-960, -1440);
    g.save(); g.translate(150, 1090); g.rotate(-0.72); fill(g, shape([[-30, 170, 0.6], [30, 170, 0.6], [38, 400, 0.5], [-38, 400, 0.5]]), "#d9a35c"); line(g, shape([[-30, 170, 0.6], [30, 170, 0.6], [38, 400, 0.5], [-38, 400, 0.5]]), c.ink, 7);
    const bl = shape([[0, -240], [120, -206], [204, -90], [206, 40], [130, 160], [40, 214], [-40, 214], [-130, 160], [-206, 40], [-204, -90], [-120, -206]]); fill(g, bl, "#16131c"); line(g, bl, c.ink, 9); const ru = shape([[0, -222], [110, -190], [186, -86], [188, 34], [118, 146], [0, 166], [-118, 146], [-188, 34], [-186, -86], [-110, -190]]); fill(g, ru, "#e0283a"); inside(g, ru, () => { fill(g, shape([[40, -230], [70, -60], [30, 180], [240, 180], [240, -230]]), "#a3162f"); fill(g, shape([[-150, -120], [-90, -186], [-40, -196], [-110, -110], [-150, -20]]), "#ff7a72"); }); line(g, ru, c.ink, 4); g.restore();
    const fa = shape([[930, 1330], [780, 1282], [620, 1262], [530, 1280], [496, 1350], [560, 1408], [740, 1470], [900, 1540], [1020, 1500], [1020, 1390]]); fill(g, fa, c.skin); inside(g, fa, () => fill(g, shape([[480, 1360], [640, 1380], [800, 1420], [1040, 1420], [1040, 1580], [860, 1580], [500, 1420]]), c.skinSh)); line(g, fa, c.ink, 6);
    const wt = shape([[622, 1250, 0.6], [700, 1262, 0.6], [676, 1456, 0.6], [598, 1424, 0.6]]); fill(g, wt, "#16131c"); line(g, wt, c.ink, 6); fill(g, shape([[630, 1290, 0.6], [690, 1300, 0.6], [676, 1390, 0.6], [616, 1376, 0.6]]), "#2d2a3a"); pen(g, [[640, 1304], [636, 1340]], 6, "#7ad8ff", 0.5, 0.5);
    const sl = shape([[880, 1050], [1030, 1096], [1160, 1220], [1190, 1400], [1140, 1560], [1010, 1610, 1], [900, 1520], [850, 1330, 1], [800, 1240]]); fill(g, sl, c.cloth); inside(g, sl, () => { fill(g, shape([[1040, 1090], [1050, 1330], [980, 1640], [1240, 1640], [1240, 1090]]), c.clothSh); fill(g, shape([[870, 1080], [960, 1120], [930, 1240], [840, 1260]]), c.clothLit); line(g, shape([[872, 1326, 1], [922, 1508], [1010, 1584, 1]], true), c.trim, 12); }); line(g, sl, c.ink, 6);
    /* the hand: four fingers under the handle, one along the rubber */
    const ix = shape([[430, 1250], [360, 1214], [290, 1178], [268, 1192], [280, 1222], [350, 1266], [420, 1300]]); fill(g, ix, c.skin); line(g, ix, c.ink, 5.5);
    const ha = shape([[540, 1272], [480, 1232], [420, 1232], [374, 1270], [360, 1320], [384, 1376], [440, 1410], [510, 1404], [560, 1370]]); fill(g, ha, c.skin); inside(g, ha, () => fill(g, shape([[350, 1330], [420, 1350], [500, 1340], [580, 1350], [560, 1430], [350, 1430]]), c.skinSh)); line(g, ha, c.ink, 5.5); pen(g, [[372, 1300], [420, 1306], [460, 1296]], 6, c.ink, 0.8, 0); pen(g, [[372, 1340], [426, 1346], [470, 1332]], 6, c.ink, 0.8, 0); pen(g, [[402, 1384], [446, 1384], [482, 1366]], 6, c.ink, 0.8, 0);
    g.restore();
  }

  /* ---------- grass that bends. w x h, the roots are at the bottom ---------- */
  function grass(g, o) {
    const r = rng(o.seed || 3), n = o.n || 90; for (let i = 0; i < n; i++) { const x = (i + r()) / n * o.w, h = o.h * (0.45 + r() * 0.55), s = Math.sin(o.t * 1.9 + x * 0.006) * 0.5 + Math.sin(o.t * 3.1 + x * 0.013) * 0.25 + 0.7, k = h * 0.34 * s * (0.6 + r() * 0.6), col = o.colors[Math.floor(r() * o.colors.length)]; fill(g, lockPath([[x, o.h + 10], [x + k * 0.15, o.h - h * 0.4], [x + k * 0.5, o.h - h * 0.75], [x + k, o.h - h]], 10 + r() * 14, 0.1), col); }
  }

  window.PROPS = { car, umbrella, seats, jacket, implant, bat, grass };
})();
