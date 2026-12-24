/* ==========================================================
   ОПЕНИНГ · hero
   Shahriyor, drawn. Swept-back hair, straight brows, a black polo with a white line, a watch.
   Views: three-quarter, profile, back. Every view takes a palette, so the same person walks through six different shows.
   ========================================================== */
(function () {
  "use strict";
  const { TAU, clamp, mix, shape, along, pen, lockPath, fill, line, inside, circle, poly } = window.INK;

  const DAY = {
    ink: "#1a0d1f", skin: "#f6c19c", skinSh: "#c97a68", skinDeep: "#8e4549", skinHi: "#ffe3c9", blush: "#d9705f",
    hair: "#271b26", hairLit: "#4a3444", hairHi: "#a07d90", hairSh: "#140b14",
    cloth: "#1c1a25", clothLit: "#383547", clothSh: "#0c0a12", trim: "#f8f3ea", trimSh: "#a79fb0",
    white: "#fffaf2", whiteSh: "#b9a9bd", iris: "#54290f", irisLit: "#e08c35", pupil: "#170a0b", glint: "#ffffff", lip: "#a8483f", rim: null,
  };
  const pal = (p) => ({ ...DAY, ...p });
  /* the crown is drawn tall and pressed down here, in one place */
  const LOW = 0.84, low = (v) => Array.isArray(v[0]) ? v.map((q) => Array.isArray(q) ? low(q) : q) : v[1] < 420 ? [v[0], 420 - (420 - v[1]) * LOW, ...v.slice(2)] : v;
  /* wind: how far a tip is carried, different for every lock */
  const gust = (t, i, k) => (Math.sin(t * 5.2 + i * 1.7) * 0.6 + Math.sin(t * 8.3 + i * 2.9) * 0.4) * k;

  /* ---------- an eye. cx, cy: centre, w: half width, s: which way the outer corner looks (-1 left, 1 right) ---------- */
  function eye(g, c, cx, cy, w, s, o) {
    const op = clamp(o.open), X = (v) => cx + v * w * s, top = mix(20, -31, op), low = mix(20, 30, op), oy = cy + mix(18, -4, op), iy = cy + mix(20, 16, op);
    const ball = shape([[X(-1), iy, 1], [X(-0.72), cy + top + 13, 0.4], [X(-0.2), cy + top], [X(0.5), cy + top + 2], [X(0.98), oy, 1], [X(0.74), cy + low - 7], [X(0.2), cy + low + 1], [X(-0.5), cy + low - 3]]);
    if (op > 0.1) {
      fill(g, ball, c.white);
      inside(g, ball, () => {
        const ix = cx + o.look[0] * w * 0.3 - w * 0.02, jy = cy - 5 + o.look[1] * 9, r = Math.min(34, w * 0.5) * (o.shock ? 0.62 : 1), R = 43 * (o.shock ? 0.62 : 1);
        const gr = g.createLinearGradient(0, jy - R, 0, jy + R); gr.addColorStop(0.12, c.pupil); gr.addColorStop(0.55, c.iris); gr.addColorStop(1, c.irisLit);
        fill(g, circle(ix, jy, r, R), gr); line(g, circle(ix, jy, r, R), c.ink, 4);
        for (let k = 0; k < 9; k++) { const a = 0.35 + k * 0.3; pen(g, [[ix + Math.cos(a) * r * 0.5, jy + Math.sin(a) * R * 0.5], [ix + Math.cos(a) * r * 0.9, jy + Math.sin(a) * R * 0.88]], 2.6, c.irisLit, 0, 0); }
        fill(g, circle(ix, jy - 1, r * 0.4, R * 0.42), c.pupil);
        fill(g, shape([[ix - r * 0.72, jy + R * 0.42], [ix, jy + R * 0.3], [ix + r * 0.72, jy + R * 0.42], [ix + r * 0.3, jy + R * 0.84], [ix - r * 0.3, jy + R * 0.84]]), c.irisLit);
        fill(g, shape([[X(-1.2), cy - 60], [X(1.2), cy - 60], [X(1.2), cy + top + 17], [X(0.1), cy + top + 14], [X(-1.2), cy + top + 26]]), "rgba(30,10,40,.42)");
        fill(g, poly(ix - r * 0.62, jy - R * 0.62, ix - r * 0.05, jy - R * 0.74, ix + r * 0.02, jy - R * 0.2, ix - r * 0.5, jy - R * 0.08), c.glint); fill(g, circle(ix + r * 0.42, jy + R * 0.4, r * 0.17, R * 0.15), c.glint);
      });
    }
    /* the upper lid is the heaviest line on the face, it ends in a sharp corner */
    pen(g, [[X(-1.04), iy + 1], [X(-0.72), cy + top + 11], [X(-0.2), cy + top - 3], [X(0.5), cy + top - 2], [X(1.12), oy - 3]], mix(8, 15, op), c.ink, 0.12, 0.5, 0.68);
    if (op > 0.25) {
      pen(g, [[X(0.98), oy + 2], [X(0.86), cy + low - 12], [X(0.62), cy + low - 3]], 6, c.ink, 0.6, 0); pen(g, [[X(-0.4), cy + low + 1], [X(0.1), cy + low + 4], [X(0.7), cy + low - 4]], 4.5, c.ink, 0, 0.2);
      pen(g, [[X(-0.62), cy + top - 6], [X(-0.05), cy + top - 17], [X(0.66), cy + top - 13]], 4.5, c.skinDeep, 0, 0);
    } else pen(g, [[X(0.3), cy + 27], [X(0.62), cy + 33], [X(0.9), cy + 30]], 5, c.ink, 0, 0);
  }

  function mouth(g, c, o) {
    const m = o.mouth;
    if (m === "open" || m === "shout") {
      const d = m === "shout" ? 26 : 0, p = shape([[388, 802, 0.8], [432, 792], [506, 790, 0.8], [506, 826 + d * 0.6], [474, 858 + d], [430, 860 + d], [400, 836 + d * 0.6]]);
      fill(g, p, "#4a0d1b"); inside(g, p, () => { fill(g, shape([[376, 780], [520, 776], [508, 806], [440, 813], [392, 812]]), c.white); fill(g, circle(452, 872 + d, 46, 26), "#cf4f55"); }); line(g, p, c.ink, 6); return;
    }
    const k = m === "smirk" ? 1 : m === "sad" ? -0.6 : 0;
    pen(g, [[380, 813 - k * 2], [408, 811 + k * 3], [434, 816 + k * 2], [466, 811], [512 + k * 10, 806 - k * 17]], 8, c.ink, 0, 0.12, 0.6);
    pen(g, [[418, 836], [440, 840], [468, 834]], 7, c.skinSh, 0, 0); if (k > 0) pen(g, [[528, 768], [538, 784], [532, 800]], 5, c.skinDeep, 0, 0);
  }

  /* ---------- three-quarter view: he is turned to the left and looks at you ---------- */
  const FACE = [[342, 380], [326, 470], [322, 540], [336, 584], [326, 640], [334, 706], [352, 778], [384, 858], [430, 910], [482, 918], [560, 884], [650, 818], [712, 744], [742, 650], [748, 540], [720, 400], [560, 300], [420, 310]];
  function head3(g, c, o) {
    const t = o.t, w = o.wind, face = shape(FACE), q = (i, k = 1) => (gust(t, i, 9) * k + 10 * k) * w;
    if (o.back !== false) { /* the hair behind the neck */ fill(g, shape([[760, 420], [880, 440], [884, 600], [850, 700], [826, 790 + q(2, 0.3), 1], [800, 720], [776, 790, 1], [752, 690]]), c.hairSh); }
    /* ear */
    const e = shape([[744, 566], [776, 540], [806, 556], [812, 610], [794, 670], [764, 716], [738, 712]]); fill(g, e, c.skinSh); pen(g, [[762, 580], [788, 566], [796, 604], [776, 652]], 6, c.skinDeep, 0, 0); pen(g, [[768, 610], [778, 626], [764, 660]], 5, c.skinDeep, 0, 0); line(g, e, c.ink, 5);
    fill(g, face, c.skin);
    inside(g, face, () => {
      /* one hard shadow: the side of the face, the jaw */
      fill(g, shape([[770, 380], [690, 420], [676, 520, 0.6], [650, 590], [668, 640, 0.8], [606, 720, 0.8], [586, 780], [510, 850, 0.7], [470, 876], [440, 930], [600, 940], [800, 760]]), c.skinSh);
      /* the hair throws a jagged shadow on the forehead */
      fill(g, shape([[300, 300], [760, 300], [748, 560, 1], [712, 500], [690, 640, 1], [676, 520], [660, 470], [628, 584, 1], [618, 480], [570, 430], [500, 424], [470, 520, 1], [462, 450], [430, 600, 1], [412, 480], [372, 470], [336, 552, 1]]), c.skinSh);
      fill(g, shape([[414, 850], [440, 858], [476, 846], [462, 870], [430, 872]]), c.skinSh);
      if (c.rim) { line(g, shape(FACE.slice(1, 9), true), c.rim, 16); }
    });
    /* nose */
    fill(g, shape([[430, 636], [418, 690], [396, 730, 0.6], [418, 748], [452, 746, 0.6], [440, 716]]), c.skinSh);
    pen(g, [[414, 612], [400, 660], [376, 712], [372, 734], [392, 744]], 6, c.skinDeep, 0, 0.2, 0.7); pen(g, [[412, 748], [430, 756], [446, 750]], 6, c.ink, 0, 0); pen(g, [[396, 690], [388, 712], [392, 724]], 7, c.skinHi, 0, 0);
    /* blush: three quick strokes */
    if (o.blush) for (const x of [352, 368, 384, 566, 586, 606, 626]) pen(g, [[x + 7, 676], [x - 7, 706]], 5, c.blush, 0, 0);
    mouth(g, c, o);
    eye(g, c, 376, 612, 50, -1, o); eye(g, c, 568, 610, 78, 1, o);
    const b = o.brow;
    pen(g, [[322, 550 - b * 5], [350, 530 - b * 6], [390, 538 + b * 6], [426, 558 + b * 14]], 21, c.hair, 0.25, 0.6, 0.6); pen(g, [[474, 558 + b * 14], [530, 532 + b * 3], [596, 520 - b * 8], [664, 546 - b * 6]], 24, c.hair, 0.6, 0.05, 0.35);
    if (b > 0.4) { pen(g, [[446, 540], [442, 560], [446, 576]], 5, c.skinDeep, 0, 0); }
    line(g, shape(FACE.slice(1, 13), true), c.ink, 6);
    if (o.sweat) { const p = shape([[640, 560, 1], [654, 592], [640, 610], [626, 592]]); fill(g, p, "#dff6ff"); line(g, p, c.ink, 4); }
    hair3(g, c, q);
  }

  /* the hair is a crowd of locks with one common outline: all of them are inked first, then filled */
  function hair3(g, c, q) {
    const T = (l, i) => [l[0], l[1], [l[2][0] + q(i, 0.5), l[2][1] + q(i + 3, 0.2)], [l[3][0] + q(i, 1.5), l[3][1] + q(i + 3, 0.6)]];
    const OUT = [
      [[392, 360], [344, 250], [388, 160], [498, 92], 92], [[440, 280], [452, 164], [530, 82], [660, 22], 126], [[520, 230], [574, 112], [690, 52], [842, 40], 136], [[640, 230], [736, 128], [850, 112], [1000, 168], 136],
      [[720, 290], [826, 206], [926, 226], [1036, 336], 124], [[760, 360], [866, 316], [946, 376], [1000, 512], 112], [[786, 440], [868, 440], [914, 524], [926, 664], 98], [[806, 500], [852, 560], [866, 650], [842, 776], 78], [[826, 560], [834, 640], [826, 700], [796, 770], 56]];
    const core = shape(low([[322, 520, 1], [300, 430], [294, 340], [330, 240], [410, 170], [520, 130], [660, 130], [790, 190], [876, 290], [900, 420], [880, 540], [840, 660], [828, 610], [812, 552, 0.5], [774, 536], [744, 570], [730, 676, 1], [712, 600], [702, 520], [674, 452], [612, 412], [530, 394], [440, 394], [374, 414], [338, 452]]));
    const outs = OUT.map((l, i) => lockPath(low(T(l, i)), l[4], i ? 0.62 : 0.3));
    outs.forEach((p) => line(g, p, c.ink, 10, 1)); line(g, core, c.ink, 10);
    outs.forEach((p, i) => { fill(g, p, c.hair); if (c.rim) inside(g, p, () => line(g, p, c.rim, i < 7 ? 13 : 0.1)); }); fill(g, core, c.hair);
    /* every outer lock: a dark side and a light side */
    OUT.forEach((l, i) => { const m = low(T(l, i)); inside(g, outs[i], () => { pen(g, m.map(([x, y], k) => [x + l[4] * 0.05 * (3 - k), y + l[4] * 0.13 * (3 - k)]), l[4] * 0.62, c.hairSh, 1, 0, 0.2); pen(g, m.map(([x, y], k) => [x - l[4] * 0.1 * (3 - k), y - l[4] * 0.07 * (3 - k)]), l[4] * 0.2, c.hairLit, 0, 0, 0.4); }); });
    inside(g, core, () => {
      fill(g, shape([[690, 440], [760, 400], [860, 440], [900, 540], [860, 700], [720, 700]]), c.hairSh);
      const L = [
        [[334, 480], [318, 360], [360, 240], [470, 150], 70], [[380, 430], [384, 310], [450, 200], [600, 110], 84], [[446, 412], [464, 290], [570, 180], [760, 110], 90],
        [[526, 408], [556, 296], [680, 196], [900, 190], 92], [[604, 424], [640, 326], [764, 256], [950, 340], 88], [[668, 466], [712, 380], [810, 350], [930, 500], 78], [[704, 540], [748, 460], [820, 460], [880, 640], 62]];
      L.forEach((l, i) => { const m = low(l.slice(0, 4)), p = lockPath(m, l[4], 0.6); fill(g, p, i % 2 ? c.hairLit : c.hair); inside(g, p, () => pen(g, m.map(([x, y]) => [x + l[4] * 0.34, y + l[4] * 0.2]), l[4] * 0.62, c.hairSh, 0.6, 0)); pen(g, m.map(([x, y]) => [x - l[4] * 0.42, y + 6]), 5, c.ink, 0.2, 0); });
      /* shine: a broken band across the locks */
      [[[352, 372], [362, 308], [398, 250], 17], [[380, 380], [392, 326], [418, 282], 7], [[424, 322], [450, 258], [508, 202], 22], [[460, 326], [482, 276], [526, 232], 9], [[524, 296], [568, 238], [646, 192], 23], [[564, 300], [604, 254], [664, 220], 9], [[650, 292], [712, 248], [798, 232], 19], [[688, 312], [742, 278], [806, 268], 8], [[744, 368], [802, 346], [862, 370], 14]].forEach((h) => pen(g, low(h.slice(0, 3)), h[3], c.hairHi, 0, 0, 0.4));
    });
    /* strands that never stay back */
    const S = [
      [[452, 352], [384, 384], [338, 440], [308, 532], 58], [[486, 348], [428, 394], [392, 470], [406, 580], 66],
      [[622, 372], [680, 430], [704, 510], [686, 606], 56], [[574, 354], [628, 404], [646, 476], [610, 556], 62], [[512, 356], [478, 404], [452, 452], [452, 504], 26]].map((l, i) => [T(l, i + 4), l[4]]);
    const sp = S.map(([m, w]) => lockPath(m, w, 0.6)), cap = shape([[372, 414], [400, 360], [470, 326], [560, 322], [640, 356], [690, 420], [660, 440], [600, 408], [530, 396], [450, 396]]);
    sp.forEach((p) => line(g, p, c.ink, 8, 1)); fill(g, cap, c.hair); sp.forEach((p) => fill(g, p, c.hair));
    S.forEach(([m, w], i) => inside(g, sp[i], () => { pen(g, m.map(([x, y]) => [x + w * 0.2, y + 4]), w * 0.34, c.hairSh, 0.6, 0); pen(g, m.map(([x, y]) => [x - w * 0.16, y]), w * 0.17, c.hairLit, 0, 0); pen(g, m.slice(1, 3).map(([x, y]) => [x - w * 0.05, y - 14]), w * 0.2, c.hairHi, 0, 0); }));
    /* where the strands part from the sweep */
    [[[400, 402], [430, 356], [490, 318]], [[476, 392], [500, 350], [548, 316]], [[590, 384], [590, 346], [620, 306]], [[646, 410], [654, 372], [690, 334]]].forEach((l) => pen(g, l, 6, c.ink, 0, 0)); [[[440, 384], [464, 346], [510, 316]], [[540, 380], [560, 342], [600, 312]]].forEach((l) => pen(g, l, 7, c.hairLit, 0, 0));
    [[[700, 60], [770, 14], [846 + q(1), 0]], [[900, 160], [980, 150], [1050 + q(3), 168]], [[930, 430], [980, 440], [1026 + q(5), 474]]].forEach((s) => pen(g, low(s), 6, c.hair, 0.9, 0, 0.1));
  }

  /* ---------- body in the polo, three-quarter ---------- */
  function body3(g, c, o) {
    const neck = shape([[520, 850], [508, 960], [470, 1080], [470, 1180], [640, 1160], [800, 940], [836, 820], [820, 640], [700, 700]]);
    fill(g, neck, c.skin); inside(g, neck, () => {
      fill(g, shape([[480, 820], [510, 940], [560, 990, 0.6], [640, 960], [690, 1000], [660, 1180], [860, 1040], [840, 660], [600, 760]]), c.skinSh);
      pen(g, [[720, 860], [650, 990], [520, 1110]], 8, c.skinDeep, 0, 0); pen(g, [[528, 960], [508, 1040], [500, 1090]], 6, c.skinDeep, 0, 0);
    });
    line(g, shape([[522, 880], [510, 960], [478, 1060]], true), c.ink, 5);
    const b = shape([[470, 1000], [330, 1066], [196, 1120], [120, 1226], [84, 1380], [70, 1640], [1200, 1640], [1186, 1400], [1140, 1230], [1040, 1110], [900, 1030], [800, 940], [640, 1120], [480, 1180, 1]]);
    fill(g, b, c.cloth);
    inside(g, b, () => {
      fill(g, shape([[180, 1110], [330, 1070], [410, 1140], [330, 1220], [250, 1330, 0.5], [270, 1460], [220, 1640], [60, 1640], [90, 1300]]), c.clothLit);
      fill(g, shape([[620, 1230], [560, 1400], [590, 1640], [760, 1640], [700, 1420], [720, 1290], [860, 1200, 0.6], [760, 1200]]), c.clothSh); fill(g, shape([[960, 1180], [1010, 1330], [980, 1480], [1010, 1640], [1240, 1640], [1240, 1200], [1080, 1120]]), c.clothSh);
      pen(g, [[840, 1160], [930, 1230], [960, 1340]], 10, c.clothLit, 0, 0); pen(g, [[1010, 1140], [1076, 1230], [1096, 1360]], 9, c.clothLit, 0, 0); pen(g, [[300, 1330], [350, 1390], [360, 1500]], 9, c.clothSh, 0, 0); pen(g, [[520, 1330], [470, 1420], [480, 1560]], 8, c.clothSh, 0, 0);
      if (c.rim) line(g, shape([[470, 1000], [330, 1066], [196, 1120], [120, 1226], [84, 1380], [70, 1640]], true), c.rim, 18);
    });
    line(g, b, c.ink, 6);
    pen(g, [[482, 1180], [470, 1340], [462, 1500], [466, 1640]], 15, c.trim, 0.9, 0.9); pen(g, [[489, 1180], [477, 1340], [469, 1500], [473, 1640]], 4, c.trimSh, 0.9, 0.9);
    /* collar */
    const far = shape([[506, 926, 1], [432, 966], [370, 1040], [352, 1108], [404, 1196, 1], [486, 1176, 1], [470, 1080], [486, 1000]]);
    fill(g, far, c.clothLit); inside(g, far, () => line(g, shape([[432, 970], [386, 1046], [370, 1106], [410, 1178, 1], [482, 1160]], true), c.trim, 9)); line(g, far, c.ink, 5);
    const near = shape([[806, 812, 1], [842, 880], [838, 960], [770, 1080], [700, 1230, 1], [590, 1212], [486, 1176, 1], [580, 1110], [690, 1010], [770, 900]]);
    fill(g, near, c.cloth); inside(g, near, () => { fill(g, shape([[806, 812], [770, 900], [690, 1010], [580, 1110], [486, 1176], [600, 1180], [740, 1040], [820, 900]]), c.clothSh); line(g, shape([[822, 880], [818, 960], [748, 1076], [688, 1210, 1], [592, 1194], [490, 1162]], true), c.trim, 9); }); line(g, near, c.ink, 5);
  }

  /* o: t seconds, wind 0..2, open 0..1 (eyelids), look [x, y] -1..1, mouth, brow -1..1, tilt, pal, body false, blush, sweat, shock */
  function three(g, o) {
    o = { t: 0, wind: 1, open: 1, look: [0, 0], mouth: "calm", brow: 0.3, tilt: 0, body: true, ...o }; const c = pal(o.pal);
    if (o.body) body3(g, c, o);
    g.save(); g.translate(640, 880); g.rotate(o.tilt); g.translate(-640, -880); head3(g, c, o); g.restore();
  }

  /* ---------- locks with one common outline, for the other views ---------- */
  function locks(g, c, list, core, extra) {
    list = list.map((l) => [...low(l.slice(0, 4)), l[4]]); const ps = list.map((l, i) => lockPath(l.slice(0, 4), l[4], i ? 0.62 : 0.32));
    ps.forEach((p) => line(g, p, c.ink, 10, 1)); if (core) line(g, core, c.ink, 10);
    ps.forEach((p, i) => { fill(g, p, c.hair); if (c.rim) inside(g, p, () => line(g, p, c.rim, 13)); }); if (core) fill(g, core, c.hair);
    list.forEach((l, i) => inside(g, ps[i], () => { const m = l.slice(0, 4); pen(g, m.map(([x, y], k) => [x + l[4] * 0.05 * (3 - k), y + l[4] * 0.13 * (3 - k)]), l[4] * 0.62, c.hairSh, 1, 0, 0.2); pen(g, m.map(([x, y], k) => [x - l[4] * 0.1 * (3 - k), y - l[4] * 0.07 * (3 - k)]), l[4] * 0.2, c.hairLit, 0, 0, 0.4); }));
    if (core) inside(g, core, extra);
  }
  const inner = (g, c, L) => L.forEach((l, i) => { const m = low(l.slice(0, 4)), p = lockPath(m, l[4], 0.6); fill(g, p, i % 2 ? c.hairLit : c.hair); inside(g, p, () => pen(g, m.map(([x, y]) => [x + l[4] * 0.34, y + l[4] * 0.2]), l[4] * 0.62, c.hairSh, 0.6, 0)); pen(g, m.map(([x, y]) => [x - l[4] * 0.42, y + 6]), 5, c.ink, 0.2, 0); });

  /* ---------- profile, facing left ---------- */
  const SIDE = [[352, 400], [318, 470], [300, 530], [300, 556], [310, 580, 0.5], [282, 636], [258, 688], [250, 708, 0.7], [260, 726], [294, 740, 0.7], [286, 768], [268, 790, 0.6], [270, 802], [292, 812, 0.9], [276, 828], [278, 842], [298, 860, 0.5], [290, 890], [300, 926], [340, 950], [400, 944], [510, 900], [610, 830], [650, 740], [700, 560], [600, 340], [440, 320]];
  function headSide(g, c, o) {
    const t = o.t, w = o.wind, q = (i, k = 1) => (gust(t, i, 9) * k + 10 * k) * w, face = shape(SIDE), op = clamp(o.open);
    fill(g, face, c.skin);
    inside(g, face, () => {
      fill(g, shape([[720, 380], [600, 420], [560, 520, 0.6], [540, 610], [566, 650, 0.8], [500, 740, 0.8], [470, 820], [380, 890, 0.7], [320, 930], [330, 980], [800, 980]]), c.skinSh);
      fill(g, shape([[300, 300], [720, 300], [640, 560, 1], [600, 470], [540, 540, 1], [500, 440], [440, 510, 1], [410, 430], [350, 490, 1], [330, 440]]), c.skinSh);
      fill(g, shape([[262, 716], [300, 716], [320, 736], [296, 748]]), c.skinSh); fill(g, shape([[296, 856], [330, 862], [316, 880], [296, 876]]), c.skinSh);
      if (c.rim) line(g, shape(SIDE.slice(0, 21), true), c.rim, 15);
    });
    pen(g, [[262, 728], [282, 716], [300, 724]], 6, c.skinDeep, 0, 0); pen(g, [[318, 716], [326, 734], [314, 748]], 5, c.skinDeep, 0, 0);
    const mt = o.mouth === "smirk" ? -14 : o.mouth === "sad" ? 8 : 0;
    if (o.mouth === "open" || o.mouth === "shout") { const p = shape([[270, 800, 1], [330, 804], [352, 812, 1], [330, 846], [288, 850, 1]]); fill(g, p, "#4a0d1b"); line(g, p, c.ink, 5); } else pen(g, [[290, 812], [322, 814], [362, 812 + mt]], 7, c.ink, 0.4, 0);
    /* the eye is a wedge here */
    if (op > 0.15) {
      const ball = shape([[326, 584, 0.6], [322, 612], [336, 640, 0.6], [380, 636], [426, 612, 1], [390, 586], [350, 574]]); fill(g, ball, c.white);
      inside(g, ball, () => { const ix = 346 + o.look[0] * 7, iy = 606 + o.look[1] * 9, gr = g.createLinearGradient(0, iy - 40, 0, iy + 38); gr.addColorStop(0.12, c.pupil); gr.addColorStop(0.55, c.iris); gr.addColorStop(1, c.irisLit); fill(g, circle(ix, iy, 19, 39), gr); line(g, circle(ix, iy, 19, 39), c.ink, 4); fill(g, circle(ix - 3, iy, 8, 17), c.pupil); fill(g, poly(ix - 13, iy - 24, ix, iy - 28, ix + 1, iy - 7, ix - 11, iy - 4), c.glint); fill(g, circle(ix + 7, iy + 17, 3.5, 6), c.glint); fill(g, shape([[300, 560], [440, 560], [430, 604], [380, 592], [310, 598]]), "rgba(30,10,40,.4)"); });
      pen(g, [[312, 598], [326, 578], [356, 566], [400, 580], [446, 606]], 15, c.ink, 0.4, 0.2, 0.5); pen(g, [[336, 641], [376, 640], [414, 624]], 5, c.ink, 0, 0); pen(g, [[340, 552], [376, 552], [420, 570]], 4.5, c.skinDeep, 0, 0);
    } else { pen(g, [[316, 622], [350, 636], [394, 632], [442, 612]], 11, c.ink, 0.3, 0.1); for (const x of [330, 350, 372]) pen(g, [[x, 630], [x - 12, 644]], 5, c.ink, 0.8, 0); }
    pen(g, [[300, 548 - o.brow * 4], [340, 520], [396, 510], [452, 536]], 22, c.hair, 0.55, 0.05, 0.35);
    line(g, shape(SIDE.slice(1, 24), true), c.ink, 6);
    const e = shape([[640, 580], [676, 546], [716, 566], [722, 620], [700, 680], [664, 726], [640, 716]]); fill(g, e, c.skinSh); pen(g, [[656, 600], [686, 572], [700, 612], [676, 660]], 6, c.skinDeep, 0, 0); pen(g, [[668, 620], [680, 634], [664, 672]], 5, c.skinDeep, 0, 0); line(g, e, c.ink, 5);
    fill(g, circle(446, 210, 46), c.hairSh);
    const core = shape(low([[330, 470, 0.6], [318, 390], [350, 280], [430, 190], [560, 140], [700, 146], [820, 210], [896, 320], [912, 450], [886, 580], [830, 690], [780, 760], [740, 690], [724, 590, 0.6], [690, 536], [652, 556], [636, 690, 1], [612, 600], [600, 500], [540, 430], [450, 420], [380, 430]]));
    locks(g, c, [
      [[420, 320], [370, 210], [440, 110], [570, 66 - q(1, 0.3)], 100], [[520, 230], [560, 110], [690, 60], [836 + q(2), 76 - q(1, 0.3)], 130], [[640, 230], [740, 120], [860, 130], [984 + q(3, 1.4), 220 + q(2, 0.4)], 134], [[740, 300], [850, 226], [946, 270], [1024 + q(4, 1.4), 396 + q(3, 0.4)], 124],
      [[780, 390], [880, 360], [946, 430], [976 + q(5, 1.4), 570 + q(4, 0.4)], 112], [[790, 480], [870, 490], [900, 580], [892 + q(6, 1.3), 716 + q(5, 0.4)], 96], [[780, 560], [820, 620], [820, 710], [780 + q(7), 820], 80]], core, () => {
      fill(g, shape([[600, 460], [700, 400], [800, 460], [840, 560], [780, 780], [600, 720]]), c.hairSh);
      inner(g, c, [[[340, 440], [340, 330], [410, 220], [540, 140], 70], [[400, 420], [420, 300], [520, 200], [690, 130], 84], [[476, 416], [510, 300], [640, 210], [830, 200], 90], [[548, 436], [600, 330], [730, 270], [910, 350], 88], [[604, 500], [664, 400], [780, 370], [900, 520], 78], [[660, 540], [720, 460], [800, 480], [850, 660], 62]]);
      [[[368, 372], [384, 306], [428, 244], 17], [[400, 380], [416, 326], [446, 282], 7], [[452, 326], [488, 262], [554, 208], 22], [[492, 330], [522, 280], [570, 238], 9], [[560, 304], [614, 250], [702, 212], 22], [[602, 312], [650, 272], [716, 244], 9], [[688, 322], [754, 294], [826, 308], 18]].forEach((h) => pen(g, low(h.slice(0, 3)), h[3], c.hairHi, 0, 0, 0.4));
    });
    /* fringe */
    const S = [[[420, 372], [360, 396], [312, 450], [290 - q(1, 0.4), 536], 56], [[470, 366], [416, 402], [380, 470], [386 + q(2, 0.6), 566], 60], [[530, 376], [566, 430], [576, 490], [548 + q(3, 0.8), 566], 50]], sp = S.map((l) => lockPath(l.slice(0, 4), l[4], 0.6));
    sp.forEach((p) => line(g, p, c.ink, 8, 1)); fill(g, shape([[370, 420], [400, 356], [480, 330], [560, 350], [600, 400], [560, 420], [470, 404]]), c.hair); sp.forEach((p) => fill(g, p, c.hair));
    S.forEach((l, i) => inside(g, sp[i], () => { const m = l.slice(0, 4), w = l[4]; pen(g, m.map(([x, y]) => [x + w * 0.2, y + 4]), w * 0.34, c.hairSh, 0.6, 0); pen(g, m.slice(1, 3).map(([x, y]) => [x - w * 0.05, y - 14]), w * 0.2, c.hairHi, 0, 0); }));
  }
  function bodySide(g, c, o) {
    const neck = shape([[414, 930], [434, 1010], [416, 1080], [560, 1190], [770, 1060], [776, 900], [760, 690], [640, 640]]); fill(g, neck, c.skin);
    inside(g, neck, () => { fill(g, shape([[390, 900], [440, 990], [520, 1010, 0.6], [580, 950], [650, 1010], [620, 1180], [860, 1100], [840, 700], [600, 700]]), c.skinSh); pen(g, [[640, 850], [560, 1000], [450, 1110]], 8, c.skinDeep, 0, 0); }); line(g, shape([[402, 940], [426, 1010], [406, 1084]], true), c.ink, 6);
    const b = shape([[420, 1070], [340, 1150], [288, 1280], [276, 1440], [290, 1700], [980, 1700], [990, 1420], [960, 1230], [880, 1090], [780, 980], [600, 1120]]); fill(g, b, c.cloth);
    inside(g, b, () => { fill(g, shape([[420, 1070], [340, 1150], [260, 1280], [250, 1700], [360, 1700], [350, 1440], [400, 1260], [500, 1160]]), c.clothLit); fill(g, shape([[820, 1100], [900, 1260], [890, 1460], [920, 1700], [1040, 1700], [1040, 1200]]), c.clothSh); pen(g, [[430, 1420], [500, 1480], [520, 1600]], 9, c.clothSh, 0, 0); if (c.rim) line(g, shape([[420, 1070], [340, 1150], [288, 1280], [276, 1440], [290, 1700]], true), c.rim, 18); });
    line(g, b, c.ink, 6);
    const col = shape([[784, 850, 1], [820, 930], [800, 1010], [700, 1110], [600, 1214, 1], [500, 1180], [410, 1086, 1], [520, 1074], [640, 1010], [740, 930]]); fill(g, col, c.cloth); inside(g, col, () => { fill(g, shape([[784, 850], [740, 930], [640, 1010], [520, 1074], [410, 1086], [540, 1110], [690, 1030], [800, 930]]), c.clothSh); line(g, shape([[800, 920], [780, 1004], [690, 1096], [596, 1194, 1], [506, 1160], [420, 1078]], true), c.trim, 9); }); line(g, col, c.ink, 5);
  }
  function side(g, o) { o = { t: 0, wind: 1, open: 1, look: [0, 0], mouth: "calm", brow: 0, tilt: 0, body: true, ...o }; const c = pal(o.pal); if (o.body) bodySide(g, c, o); g.save(); g.translate(600, 880); g.rotate(o.tilt); g.translate(-600, -880); headSide(g, c, o); g.restore(); }

  /* ---------- from behind ---------- */
  function back(g, o) {
    o = { t: 0, wind: 1, pack: false, tilt: 0, ...o }; const c = pal(o.pal), q = (i, k = 1) => (gust(o.t, i, 9) * k + 12 * k) * o.wind;
    /* arms hang down, sleeves, the watch on the left wrist */
    for (const s of [-1, 1]) {
      const X = (v) => 500 + (v - 500) * s, arm = shape([[X(170), 1400], [X(128), 1540], [X(120), 1700], [X(140), 1860], [X(250), 1860], [X(262), 1700], [X(290), 1540], [X(300), 1400]]); fill(g, arm, c.skin); inside(g, arm, () => fill(g, shape([[X(250), 1380], [X(214), 1560], [X(214), 1720], [X(230), 1880], [X(320), 1880], [X(320), 1380]]), c.skinSh)); line(g, arm, c.ink, 6);
      if (s < 0) { fill(g, shape([[X(122), 1750, 0.6], [X(258), 1740, 0.6], [X(256), 1796, 0.6], [X(130), 1806, 0.6]]), "#15131a"); }
      const sl = shape([[X(300), 1070], [X(190), 1120], [X(130), 1240], [X(100), 1420], [X(104), 1500, 1], [X(210), 1530], [X(322), 1506, 1], [X(330), 1340]]); fill(g, sl, s < 0 ? c.cloth : c.clothLit); inside(g, sl, () => { fill(g, shape([[X(250), 1200], [X(240), 1360], [X(260), 1540], [X(360), 1540], [X(360), 1180]]), c.clothSh); line(g, shape([[X(96), 1482], [X(210), 1512], [X(330), 1488]], true), c.trim, 10); if (c.rim) line(g, shape([[X(300), 1070], [X(190), 1120], [X(130), 1240], [X(100), 1420]], true), c.rim, 18); }); line(g, sl, c.ink, 6);
    }
    const b = shape([[420, 980], [300, 1050], [236, 1140], [270, 1340], [290, 1560], [280, 1900], [720, 1900], [710, 1560], [730, 1340], [764, 1140], [700, 1050], [580, 980]]); fill(g, b, c.cloth);
    inside(g, b, () => { fill(g, shape([[620, 1080], [560, 1300], [600, 1560], [570, 1900], [800, 1900], [800, 1080]]), c.clothSh); fill(g, shape([[240, 1100], [330, 1090], [360, 1240], [330, 1500], [350, 1900], [240, 1900]]), c.clothLit); pen(g, [[400, 1240], [470, 1330], [490, 1480]], 10, c.clothLit, 0, 0); pen(g, [[650, 1360], [600, 1460], [610, 1600]], 9, c.ink, 0, 0); }); line(g, b, c.ink, 6);
    if (o.pack) {
      const p = shape([[330, 1120], [340, 1080, 0.4], [500, 1060], [660, 1080, 0.4], [672, 1120], [700, 1400], [690, 1640], [640, 1700], [360, 1700], [310, 1640], [300, 1400]]), P = c.pack || "#c8472f", Ps = c.packSh || "#8d2a25"; fill(g, p, P); inside(g, p, () => { fill(g, shape([[560, 1040], [540, 1300], [580, 1720], [760, 1720], [760, 1040]]), Ps); });
      line(g, p, c.ink, 7); const pk = shape([[366, 1430, 0.5], [500, 1418], [634, 1430, 0.5], [640, 1620, 0.5], [500, 1644], [360, 1620, 0.5]]); fill(g, pk, P); inside(g, pk, () => fill(g, shape([[540, 1400], [560, 1660], [700, 1660], [700, 1400]]), Ps)); line(g, pk, c.ink, 6); pen(g, [[372, 1470], [500, 1458], [628, 1470]], 8, c.trim, 0.8, 0.8); pen(g, [[340, 1220], [500, 1206], [660, 1220]], 7, c.ink, 0.6, 0.6);
      line(g, shape([[450, 1064], [456, 1010], [544, 1010], [550, 1064]], true), c.ink, 20); line(g, shape([[450, 1064], [456, 1010], [544, 1010], [550, 1064]], true), Ps, 9);
      fill(g, circle(664, 1560, 26), "#f3efe2"); line(g, circle(664, 1560, 26), c.ink, 5); g.fillStyle = "#c8472f"; g.font = "30px 'Dela Gothic One'"; g.textAlign = "center"; g.fillText("\u65c5", 664, 1571); g.textAlign = "start"; pen(g, [[664, 1500], [660, 1520], [664, 1536]], 5, c.ink, 1, 1);
    }
    const neck = shape([[420, 800], [416, 940], [384, 1010], [500, 1040], [616, 1010], [584, 940], [580, 800]]); fill(g, neck, c.skinSh); pen(g, [[470, 860], [466, 930], [476, 980]], 6, c.skinDeep, 0, 0); pen(g, [[532, 860], [536, 930], [526, 980]], 6, c.skinDeep, 0, 0); line(g, neck, c.ink, 5);
    const col = shape([[396, 950, 1], [500, 976], [604, 950, 1], [650, 1010], [664, 1076, 1], [500, 1112], [336, 1076, 1], [350, 1010]]); fill(g, col, c.cloth); inside(g, col, () => { line(g, shape([[330, 1058], [500, 1094], [670, 1058]], true), c.trim, 9); }); line(g, col, c.ink, 5);
    g.save(); g.translate(500, 900); g.rotate(o.tilt); g.translate(-500, -900);
    for (const s of [-1, 1]) { const X = (v) => 500 + (v - 500) * s, e = shape([[X(270), 560], [X(232), 548], [X(220), 600], [X(238), 680], [X(270), 716]]); fill(g, e, s < 0 ? c.skinSh : c.skin); line(g, e, c.ink, 5); }
    fill(g, circle(336, 236, 44), c.hairSh);
    const core = shape(low([[262, 640], [246, 520], [250, 390], [304, 260], [400, 176], [520, 150], [640, 176], [720, 260], [760, 390], [756, 520], [738, 640], [700, 760], [640, 850], [590, 900, 0.8], [560, 868], [520, 912, 0.8], [484, 874], [440, 906, 0.8], [400, 850], [310, 760]]));
    locks(g, c, [
      [[330, 380], [270, 270], [300, 160], [400 + q(1), 96 - q(2, 0.3)], 110], [[430, 280], [430, 150], [530, 80], [670 + q(2), 60 - q(1, 0.3)], 130], [[560, 260], [610, 130], [730, 100], [872 + q(3, 1.3), 150], 134], [[640, 320], [740, 210], [850, 230], [956 + q(4, 1.4), 340 + q(1, 0.4)], 126], [[680, 420], [790, 350], [870, 410], [930 + q(5, 1.4), 540 + q(2, 0.4)], 112], [[690, 540], [780, 520], [830, 600], [842 + q(6, 1.3), 730 + q(3, 0.4)], 96], [[670, 660], [740, 680], [760, 760], [744 + q(7), 868], 78],
      [[330, 700], [340, 780], [390, 850], [470 + q(1, 0.6), 916], 70], [[460, 760], [480, 850], [530, 910], [600 + q(2, 0.6), 950], 70]], core, () => {
      fill(g, shape([[560, 640], [660, 520], [780, 500], [780, 940], [400, 940], [460, 800]]), c.hairSh);
      inner(g, c, [[[470, 420], [360, 460], [300, 560], [330, 700], 84], [[500, 430], [430, 540], [400, 680], [450, 830], 88], [[540, 420], [540, 560], [560, 700], [640, 820], 90], [[560, 400], [640, 470], [690, 580], [720, 740], 84], [[470, 400], [380, 370], [300, 400], [270, 500], 70], [[500, 390], [480, 290], [560, 200], [700, 180], 84], [[540, 390], [600, 300], [700, 290], [770, 400], 80], [[460, 390], [390, 320], [390, 230], [460, 170], 70]]);
      [[[330, 480], [312, 540], [322, 600], 14], [[440, 560], [430, 620], [446, 690], 16], [[560, 540], [572, 610], [600, 670], 16], [[660, 520], [688, 570], [702, 630], 12], [[520, 300], [560, 246], [620, 222], 16], [[620, 330], [670, 320], [716, 344], 12], [[414, 300], [416, 262], [440, 226], 10]].forEach((h) => pen(g, low(h.slice(0, 3)), h[3], c.hairHi, 0, 0, 0.4));
    });
    g.restore();
  }

  /* ---------- a fist around a stick that goes up. 200 x 200, the stick is drawn by the caller underneath ---------- */
  function fist(g, c, flip) {
    g.save(); if (flip) { g.translate(200, 0); g.scale(-1, 1); }
    const p = shape([[34, 60], [70, 22], [132, 14], [176, 40], [190, 84], [186, 140], [168, 184], [110, 200], [58, 190], [28, 140]]); fill(g, p, c.skin);
    inside(g, p, () => { fill(g, shape([[20, 130], [70, 150], [130, 140], [200, 150], [200, 210], [20, 210]]), c.skinSh); });
    for (let i = 0; i < 3; i++) pen(g, [[188, 62 + i * 38], [150, 56 + i * 39], [100, 66 + i * 38]], 7, c.skinDeep, 0.8, 0);
    const th = shape([[36, 88], [58, 48], [98, 40], [138, 58], [134, 84], [96, 84], [70, 112]]); fill(g, th, c.skin); inside(g, th, () => fill(g, shape([[40, 110], [80, 86], [140, 80], [140, 120], [40, 130]]), c.skinSh)); line(g, th, c.ink, 5); line(g, p, c.ink, 5.5); g.restore();
  }

  /* ---------- running, seen from the side, whole figure. ph: 0..1 is two steps. About 700 x 1000, the feet are at y = 1000 ---------- */
  function run(g, o) {
    o = { t: 0, ph: 0, wind: 2.2, ...o }; const c = pal(o.pal), a = o.ph * TAU, dir = -1; // he runs to the left
    const J = (x, y, ang, len) => [x + Math.sin(ang) * len, y + Math.cos(ang) * len], bob = Math.abs(Math.sin(a)) * -26, hip = [372, 520 + bob], neck = [310, 250 + bob];
    const limb = (p, w, col, sh) => { const s = along(p, 18), n = s.length - 1, L = [], R = []; for (let i = 0; i <= n; i++) { const q = s[Math.min(n, i + 1)], e = s[Math.max(0, i - 1)], dx = q[0] - e[0], dy = q[1] - e[1], l = Math.hypot(dx, dy) || 1, f = i / n * (w.length - 1), k = Math.min(w.length - 2, Math.floor(f)), v = mix(w[k], w[k + 1], f - k) / 2; L.push([s[i][0] - dy / l * v, s[i][1] + dx / l * v]); R.unshift([s[i][0] + dy / l * v, s[i][1] - dx / l * v]); } const path = shape([...L, ...R]); fill(g, path, col); inside(g, path, () => { g.save(); g.translate(w[0] * 0.34, w[0] * 0.1); fill(g, path, sh); g.restore(); if (c.rim) line(g, path, c.rim, 7); }); line(g, path, c.ink, 5); };
    const leg = (f, far) => { const s = Math.sin(f), th = -0.25 * 1 + s * 1.0 * dir * -1 * -1, bend = 0.35 + Math.max(0, Math.cos(f)) * 1.45, k = J(hip[0], hip[1], -th, 210), an = J(k[0], k[1], -th + bend, 220), toe = -th + bend - 1.35, tp = J(an[0], an[1], toe, 78), hl = J(an[0], an[1], toe + Math.PI, 26);
      const sc = far ? c.clothSh : c.cloth; limb([hip, k, an], [104, 86, 66, 50], sc, c.clothSh);
      const n = [Math.cos(toe), -Math.sin(toe)], sh = shape([[hl[0] - n[0] * 24, hl[1] - n[1] * 24], [an[0] - n[0] * 34, an[1] - n[1] * 34], [tp[0] - n[0] * 14, tp[1] - n[1] * 14], [tp[0] + n[0] * 20, tp[1] + n[1] * 20, 0.5], [hl[0] + n[0] * 22, hl[1] + n[1] * 22, 0.6]]); fill(g, sh, far ? c.whiteSh : c.trim); line(g, sh, c.ink, 5); pen(g, [[tp[0] + n[0] * 16, tp[1] + n[1] * 16], [hl[0] + n[0] * 18, hl[1] + n[1] * 18]], 8, "#d9342b", 0.8, 0.8); };
    const arm = (f, far) => { const s = Math.sin(f), sh = [neck[0] + 34, neck[1] + 44], u = 0.25 + s * 0.95, e = J(sh[0], sh[1], u, 142), h = J(e[0], e[1], u - 1.75, 128); limb([e, [mix(e[0], h[0], 0.5), mix(e[1], h[1], 0.5)], h], [50, 44, 34], far ? c.skinSh : c.skin, c.skinSh); fill(g, circle(h[0], h[1], 27, 25), far ? c.skinSh : c.skin); line(g, circle(h[0], h[1], 27, 25), c.ink, 5); if (!far) { const m = [mix(e[0], h[0], 0.72), mix(e[1], h[1], 0.72)]; fill(g, circle(m[0], m[1], 21, 19), "#121017"); } limb([sh, [mix(sh[0], e[0], 0.5), mix(sh[1], e[1], 0.5)], e], [84, 80, 74], far ? c.clothSh : c.cloth, c.clothSh); pen(g, [[e[0] - 34, e[1] - 10], [e[0], e[1] + 4], [e[0] + 32, e[1] - 12]], 7, c.trim, 0.6, 0.6); };
    leg(a + Math.PI, true); arm(a, true);
    const b = shape([[neck[0] - 44, neck[1] + 20], [neck[0] - 74, neck[1] + 110], [hip[0] - 76, hip[1] - 60], [hip[0] - 60, hip[1] + 24], [hip[0] + 56, hip[1] + 28], [hip[0] + 60, hip[1] - 90], [neck[0] + 112, neck[1] + 120], [neck[0] + 76, neck[1] + 26], [neck[0] + 20, neck[1] - 10]]); leg(a, false); fill(g, b, c.cloth); inside(g, b, () => { fill(g, shape([[neck[0] + 60, neck[1]], [neck[0] + 60, neck[1] + 160], [hip[0] + 10, hip[1] + 40], [hip[0] + 120, hip[1] + 40], [neck[0] + 160, neck[1]]]), c.clothSh); if (c.rim) line(g, b, c.rim, 8); }); line(g, b, c.ink, 5);
    g.save(); g.translate(neck[0] - 20, neck[1] - 4); g.rotate(-0.12); g.scale(0.27, 0.27); g.translate(-520, -960); { const nk = shape([[430, 880], [430, 1020], [640, 1060], [740, 940], [700, 740]]); fill(g, nk, c.skinSh); line(g, nk, c.ink, 14); } headSide(g, c, { t: o.t, wind: o.wind, open: 1, look: [0, 0], mouth: o.mouth || "open", brow: 0.6 }); g.restore();
    const col = shape([[neck[0] - 50, neck[1] + 22, 0.6], [neck[0] - 10, neck[1] - 2], [neck[0] + 60, neck[1] - 24, 0.6], [neck[0] + 84, neck[1] + 20], [neck[0] + 20, neck[1] + 56, 0.6]]); fill(g, col, c.cloth); line(g, col, c.ink, 5); line(g, shape([[neck[0] - 40, neck[1] + 26], [neck[0] + 20, neck[1] + 44], [neck[0] + 74, neck[1] + 16]], true), c.trim, 5);
    arm(a + Math.PI, false);
  }

  window.HERO = { DAY, pal, three, side, back, run, fist, eye, gust };
})();
