/* ==========================================================
   CORE · the face: a board of 64 x 16 diodes behind the visor.
   It draws eyes, signs, numbers and small pictures into a tiny canvas, robot.js shows every pixel as a diode.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ICON = {
  mail: ["##################", "##..............##", "#.##..........##.#", "#...##......##...#", "#.....##..##.....#", "#.......##.......#", "#................#", "#................#", "#................#", "##################"],
  ok: ["..............##", ".............###", "............###.", "...........###..", "##........###...", "###......###....", ".###....###.....", "..###..###......", "...######.......", "....####........"],
  heart: ["..###...###..", ".#####.#####.", "#############", "#############", ".###########.", "..#########..", "...#######...", "....#####....", ".....###.....", "......#......"],
};

export function makeFace() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 16; const g = c.getContext("2d", { willReadFrequently: false }), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.NearestFilter;
  const F = { tex, canvas: c, mode: "off", mood: "calm", x: 0, y: 0, sign: "か", num: 0, level: 0, color: "#ffffff" }; let blink = 2, clock = 0, last = "", flash = null;
  // an eye is a leaning block, two diodes stay dark at its corners so that it reads as a lamp and not as a letter
  function eye(side, open, mood, dx, dy) {
    const cx = 32 + side * 15 + dx, cy = 8 + dy, w = mood === "wide" ? 13 : 15, h = mood === "wide" ? 11 : mood === "squint" ? 4 : 8;
    if (mood === "happy") { for (let i = -7; i <= 7; i++) { const y = Math.round(cy + 2 - Math.sqrt(Math.max(0, 1 - (i / 7.6) ** 2)) * 6); g.fillRect(Math.round(cx + i), y, 1, 3); } return; }
    if (mood === "wink" && side > 0) { g.fillRect(Math.round(cx - 7), Math.round(cy), 15, 2); return; }
    const hh = Math.max(1, Math.round(h * open)); for (let y = 0; y < hh; y++) { const k = hh > 1 ? y / (hh - 1) - 0.5 : 0, lean = side * -k * (mood === "wide" ? 0 : 3.4), cut = (y === 0 || y === hh - 1) && hh > 3 ? 1 : 0; g.fillRect(Math.round(cx - w / 2 + lean + cut), Math.round(cy - hh / 2 + y), w - cut * 2, 1); }
  }
  const icon = (rows, x, y) => rows.forEach((r, j) => [...r].forEach((q, i) => q === "#" && g.fillRect(x + i, y + j, 1, 1)));
  const word = (s, x, color) => { g.font = "16px DotGothic16, monospace"; g.textBaseline = "alphabetic"; g.textAlign = "center"; g.fillStyle = color; g.fillText(s, x, 14); };
  /* something short instead of the eyes: F.show("mail", 1.2) */
  F.show = (what, sec = 1) => { flash = { what, left: sec }; last = ""; };
  F.tick = (dt) => {
    blink -= dt; if (blink < -0.15) blink = 1.6 + Math.random() * 3.6; clock += dt; if (flash && (flash.left -= dt) <= 0) flash = null; const lid = F.mood === "calm" && blink < 0 && !F.awake ? Math.abs(blink + 0.075) / 0.075 : 1, mode = flash ? flash.what : F.mode, dx = Math.round(clamp(F.x, -1, 1) * 5), dy = Math.round(clamp(-F.y, -1, 1) * 3), beat = Math.floor(clock * 12);
    const key = [mode, F.mood, dx, dy, Math.round(lid * 4), F.sign, F.num, F.color, Math.round(F.level * 5), mode === "eyes" || mode === "off" || mode === "num" ? 0 : beat, mode === "off" ? Math.floor(clock * 0.8) % 3 : 0].join(); if (key === last) return; last = key;
    g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, 64, 16); g.fillStyle = F.color;
    if (mode === "off") { g.globalAlpha = 0.55; g.fillStyle = "#ff5a24"; if (Math.floor(clock * 0.8) % 3 === 0) { g.fillRect(31, 7, 2, 2); } } // asleep: one slow light
    else if (mode === "boot") { for (let i = 0; i < 64; i++) { const h = Math.round(7 * Math.abs(Math.sin(i * 0.33 + beat * 0.8)) * Math.exp(-(((i - 32) / 20) ** 2))); g.fillRect(i, 8 - h, 1, h * 2 + 1); } }
    else if (mode === "sign") { word(F.sign, 32, F.color); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const h = Math.max(1, Math.round((1 - i * 0.16) * F.level * 7 * (0.6 + 0.4 * Math.sin(beat * 1.7 + i * 1.3)))); g.fillRect(32 + s * (13 + i * 3) - (s < 0 ? 1 : 0), 8 - h, 2, h * 2); } }
    else if (mode === "num") { word(String(F.num), 32, F.color); }
    else if (ICON[mode]) { const r = ICON[mode]; icon(r, 32 - (r[0].length >> 1), 8 - (r.length >> 1)); }
    else if (mode === "up") { for (let a = 0; a < 3; a++) { const y = 15 - ((beat + a * 6) % 18); for (let i = 0; i < 7; i++) { g.fillRect(32 - i - 1, y + i, 2, 2); g.fillRect(32 + i - 1, y + i, 2, 2); } } }
    else { eye(-1, lid, F.mood, dx, dy); eye(1, lid, F.mood, dx, dy); }
    tex.needsUpdate = true;
  };
  F.fresh = () => { last = ""; }; return F;
}

/* the livery on the chest: name on one door, number on the other */
export function makeDecal() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 352; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  tex.paint = () => { const g = c.getContext("2d"); g.clearRect(0, 0, 1024, 352); g.fillStyle = "#f3f1ea"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "italic 800 330px 'Fira Sans Extra Condensed', sans-serif"; g.fillText("SHA", 262, 190); g.fillText("19", 744, 190); tex.needsUpdate = true; };
  tex.paint(); return tex;
}
