/* ==========================================================
   OPEN WORLD: the paper map. The same plan of the city drawn flat: for the small map in the corner,
   for the big one behind the M key and for the page without 3D.
   ========================================================== */
(function () {
  "use strict";
  const C = window.CITY, TAU = Math.PI * 2;
  const COL = { out: "#1a1030", block: "#2c1e4d", house: "#443069", old: "#5a3c58", green: "#1f5450", water: "#2f9fc4", road: "#7464a3", avenue: "#8f7fc0", mark: "#ffb238", dome: "#35d6c8", ink: "#fff3df" };

  /* the eight-pointed star: two squares, one of them turned. It marks everything on this page */
  function star(g, x, y, r, turn = 0) {
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = turn + i / 16 * TAU, k = i % 2 ? 0.7654 * r : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath();
  }

  const made = {};
  function base(k) { // the whole city at k pixels per metre
    if (made[k]) return made[k];
    const c = document.createElement("canvas"); c.width = Math.ceil((C.X1 - C.X0) * k); c.height = Math.ceil((C.Z1 - C.Z0) * k);
    const g = c.getContext("2d"); g.scale(k, k); g.translate(-C.X0, -C.Z0);
    g.fillStyle = COL.road; g.fillRect(C.X0, C.Z0, C.X1 - C.X0, C.Z1 - C.Z0);
    g.fillStyle = COL.avenue; C.VR.forEach(([x, w]) => w > 20 && g.fillRect(x - w / 2, C.Z0, w, C.Z1 - C.Z0)); C.HR.forEach(([z, w]) => w > 20 && g.fillRect(C.X0, z - w / 2, C.X1 - C.X0, w));
    g.fillStyle = COL.block; for (const b of C.blocks) { g.beginPath(); b.poly.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](x, z)); g.fill(); }
    // water between the blocks, bridges stay roads
    g.fillStyle = COL.water; for (let z = C.Z0; z < C.Z1; z += 4) if (!C.HR.some(([c2, w]) => Math.abs(z + 2 - c2) < w / 2)) g.fillRect(C.canal(z) - C.CW, z, C.CW * 2, 4.4);
    g.fillStyle = COL.avenue; g.beginPath(); g.arc(0, 0, C.RING, 0, TAU); g.fill(); g.fillStyle = COL.green; g.beginPath(); g.arc(0, 0, C.PARK, 0, TAU); g.fill();
    const area = (r, c2) => { g.fillStyle = c2; g.beginPath(); g.roundRect(r.x0 + 4, r.z0 + 4, r.x1 - r.x0 - 8, r.z1 - r.z0 - 8, 6); g.fill(); };
    area(C.GARDEN, COL.green); area(C.COURT, "#24617a"); area(C.CIN, "#3a2a5e"); area(C.UNI, "#2b4a55"); area(C.OLD, "#5a3c58"); area(C.WX, "#2b4a55");
    if (k > 0.5) for (const h of C.houses) { g.fillStyle = h.kind === 4 ? COL.old : COL.house; g.fillRect(h.x - h.w / 2, h.z - h.d / 2, h.w, h.d); }
    // landmarks
    g.save(); g.translate(C.HOTEL.x, C.HOTEL.z); g.rotate(-C.HOTEL.yaw); g.fillStyle = COL.ink; g.beginPath(); g.moveTo(-42, 10); g.lineTo(0, -4); g.lineTo(42, 10); g.lineTo(42, -4); g.lineTo(0, -18); g.lineTo(-42, -4); g.fill(); g.restore();
    g.fillStyle = COL.ink; star(g, C.TOWER.x, C.TOWER.z, 17); g.fill(); g.fillStyle = COL.dome; for (const [x, z, r] of [[-318, 78, 17], [-354, 112, 9], [-282, 112, 9]]) { g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); }
    g.fillStyle = COL.dome; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill();
    return (made[k] = c);
  }
  function route(g, pts, w, color) { g.strokeStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.beginPath(); pts.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](x, z)); g.stroke(); }

  /* the small map turns with the car: up is always forward */
  function mini(cv, o) {
    const g = cv.getContext("2d"), S = cv.width, k = o.k || 1; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = COL.out; g.fillRect(0, 0, S, S);
    g.save(); g.translate(S / 2, S * 0.62); g.rotate(-o.yaw); g.scale(k, k); g.translate(-o.x, -o.z);
    g.drawImage(base(1), C.X0, C.Z0); if (o.route && o.route.length > 1) route(g, o.route, 7 / k * (S / 200), COL.mark);
    g.restore();
    const cs = Math.cos(-o.yaw), sn = Math.sin(-o.yaw), R = S * 0.5, cx = S / 2, cy = S * 0.62;
    for (const p of o.pins) { // pins outside of the map wait at its edge
      const dx = (p.x - o.x) * k, dz = (p.z - o.z) * k; let x = cx + dx * cs - dz * sn - S / 2, y = cy + dx * sn + dz * cs - S / 2; const d = Math.hypot(x, y), far = d > R * 0.84; if (far) { if (!p.next) continue; x *= R * 0.84 / d; y *= R * 0.84 / d; }
      star(g, S / 2 + x, S / 2 + y, S * (p.next ? 0.062 : 0.044), 0); g.fillStyle = p.done ? COL.dome : p.next ? COL.mark : COL.ink; g.fill(); g.strokeStyle = COL.out; g.lineWidth = S * 0.012; g.stroke();
    }
    g.save(); g.translate(cx, cy); g.scale(S / 200, S / 200); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.fillStyle = "#ff4f6d"; g.strokeStyle = COL.ink; g.lineWidth = 2.4; g.lineJoin = "round"; g.stroke(); g.fill(); g.restore();
  }
  window.OWMAP = { base, mini, star, route, COL };
})();
