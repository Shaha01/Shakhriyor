/* ==========================================================
   НАСКВОЗЬ · ink
   Tools for the inner drawings: what a thing looks like from inside. The drawings are not pictures but three signals:
     red    code, it glows warm
     green  lines, frames, small labels
     blue   labels that turn into dark print on a flooded plate
   The shader gives them their light (shaders.js, "inside").
   ========================================================== */
(function () {
  "use strict";
  const KEYWORD = /^(const|let|return|await|async|function|if|else|for|import|export|from|def|with|as|new|in|class|template|script|div|span|button|header|nav|uniform|vec[234]|float|int|name|run|uses|on|jobs|steps|display|position|transform|overflow|background|transition|border)$/;
  const mono = (s, w = 500) => `${w} ${s}px "JetBrains Mono", monospace`;

  function tint(src) { // one brightness per character: names, keywords, strings, signs
    const out = new Uint8Array(src.length), re = /("[^"]*"|'[^']*'|#[0-9a-f]{3,8}\b|\b[\d.]+\b|[A-Za-z_$][\w$-]*|\s+|.)/g; let m;
    while ((m = re.exec(src))) { const w = m[0], v = /^["'#\d]/.test(w) ? 214 : KEYWORD.test(w) ? 255 : /^[A-Za-z_$]/.test(w) ? 150 : 96; out.fill(v, m.index, m.index + w.length); }
    return out;
  }

  window.GLASS.mono = mono;
  window.GLASS.pen = (c) => ({
    /* fills a box with running code on a strict character grid */
    flow(src, x, y, w, h, fs) {
      src = src.replace(/\s+/g, " "); c.font = mono(fs); const cw = c.measureText("0").width, n = Math.ceil(w / cw), lh = fs * 1.36, T = tint(src);
      for (let yy = y + fs, k = 0; yy < y + h + lh; yy += lh) for (let i = 0; i < n;) { const v = T[k]; let j = i, s = ""; while (j < n && T[k] === v) { s += src[k]; k = (k + 1) % src.length; j++; if (k === 0) break; } c.fillStyle = `rgb(${v},0,0)`; c.fillText(s, x + i * cw, yy); i = j; }
    },
    tag(t, x, y, fs) { c.font = mono(fs, 600); const w = c.measureText(t).width + fs * 1.1, h = fs * 1.72; c.fillStyle = "rgb(0,255,0)"; c.beginPath(); c.roundRect(x, y - h, w, h, 4); c.fill(); c.fillStyle = "#000"; c.fillText(t, x + fs * 0.55, y - fs * 0.52); return w; },
    callout(t, x, y, fs) { const up = fs * 2.2; c.font = mono(fs); const w = c.measureText(t).width; c.strokeStyle = c.fillStyle = "rgb(0,235,0)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y - up); c.lineTo(x - fs * 0.6, y - up); c.stroke(); c.fillText(t, x - fs * 0.95 - w, y - up + fs * 0.34); },
    outline(x, y, w, h, r, v = 230) { c.strokeStyle = `rgb(0,${v},0)`; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); },
    paragraph(t, x, y, w, lh, max) { let l = "", n = 1; for (const k of t.split(" ")) { if (l && c.measureText(l + " " + k).width > w) { c.fillText(l, x, y); y += lh; l = "  " + k; if (++n > max) return y; } else l = l ? l + " " + k : k; } c.fillText(l, x, y); return y + lh; },
    /* what a label, a link or a button is from inside: the same words in the same place, with the frame and the handler behind them. dx, dy: corner of the drawing on the page */
    label(el, kind, dx = 0, dy = 0, r = el.getBoundingClientRect()) {
      if (!r || !r.width) return; const x = r.left - dx, y = r.top - dy, code = (t, X, Y, s = 9.5) => { c.font = mono(s); c.fillStyle = "rgb(235,0,0)"; c.fillText(t, X, Y); };
      if (kind === "icon") { this.outline(x + 4, y + 4, r.width - 8, r.height - 8, 6); code(el.dataset.code || "SFX", x + r.width / 2 - 8.5, y + r.height / 2 + 3.4); return; }
      const cs = getComputedStyle(el), fz = parseFloat(cs.fontSize), t = (kind === "logo" ? [...el.children].find((k) => k.offsetWidth) || el : el).textContent.trim(); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing; c.fillStyle = "rgb(0,255,255)";
      const tw = c.measureText(t).width, up = kind === "btn" ? fz * 0.10 : 0; c.fillText(t, kind === "logo" ? x : x + (r.width - tw) / 2, y + r.height / 2 + fz * 0.35 - up); c.letterSpacing = "0px";
      if (kind === "btn") { this.outline(x + 3, y + 3, r.width - 6, r.height - 6, (r.height - 6) / 2); const s = el.dataset.code || ""; c.font = mono(9); const w = c.measureText(s).width; if (r.height > 50 && s && w < r.width - 20) code(s, x + (r.width - w) / 2, y + r.height - 9.5, 9); }
      else if (kind === "link") { this.outline(x, y, r.width, r.height, 6, 150); code("<a>", x + 4, y - 3, 8.5); }
      else if (kind === "logo") this.outline(x - 8, y, r.width + 16, r.height, 6, 150);
    },
    /* letters of a relief filled with code, nothing else inside them */
    letters(M, N, x, y, src, fs) {
      c.save(); c.font = M.font; c.fillStyle = c.strokeStyle = "#000"; c.lineWidth = 4; c.lineJoin = "round"; c.globalCompositeOperation = "source-over"; M.letters.forEach((l) => { c.letterSpacing = l.ls || "0px"; c.fillText(l.ch, x + l.x, y + l.y); c.strokeText(l.ch, x + l.x, y + l.y); }); c.letterSpacing = "0px"; c.globalCompositeOperation = "lighter";
      N.letters.forEach((l, i) => { const t = typeof src === "function" ? src(i) : src; if (t) this.flow(t, x + l.x0 - 2, y + l.y0 - 2, l.x1 - l.x0 + 4, l.y1 - l.y0 + 4, fs); }); c.restore();
    },
    grid(W, H, q, x0 = 0, v = 64) { c.lineWidth = 1; c.strokeStyle = `rgb(0,${v},0)`; c.beginPath(); for (let x = x0 % q; x < W; x += q) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y < H; y += q) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); },
  });
})();
