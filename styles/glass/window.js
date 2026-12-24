/* ==========================================================
   НАСКВОЗЬ · window
   The screen as a window: the room behind it turns with the eye of the visitor.
   A phone is tilted in the hand, its own sensor says how (on iOS only after a tap). On a computer the camera can look where the head is:
   only by the button, the picture is read on this page (face.js) and never sent or kept.
   What comes out: x, y, how far the eye has moved from its place, in widths of the screen; near, how close it came; k, how much of it counts.
   ========================================================== */
(function () {
  "use strict";
  const G = window.GLASS, K = window.KIT, { clamp, mix, smooth } = G.util, $ = (s, r = document) => r.querySelector(s);
  const here = document.currentScript.src, near = (f) => here.replace(/window\.js/, f), PW = 160, PH = 120; // the picture the thread gets
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

  K.addStrings({
    ru: { "w.name": "Окно за экраном", "w.text": "Камера видит, где твоя голова, и комната поворачивается за тобой, как за настоящим окном.", "w.safe": "Видео остаётся на этой странице: никуда не отправляется и не сохраняется.", "w.on": "Включить камеру", "w.off": "Выключить камеру", "w.close": "Закрыть", "w.ask": "Разреши камеру в окошке браузера.", "w.load": "Готовлю…", "w.look": "Ищу лицо…", "w.see": "Вижу тебя. Подвигай головой и наклонись ближе.", "w.dark": "Лица не видно. Сядь напротив камеры, где светлее.", "w.no": "Камера запрещена. Разрешить можно в настройках браузера для этого сайта.", "w.none": "Камера не отвечает. Может быть, она занята другой программой.", "w.tilt": "Комната наклоняется вместе с телефоном", "w.px": "Это всё, что видит страница" },
    en: { "w.name": "Window behind the screen", "w.text": "The camera sees where your head is, and the room turns with you, as if behind a real window.", "w.safe": "The video stays on this page: it is never sent or saved.", "w.on": "Turn the camera on", "w.off": "Turn the camera off", "w.close": "Close", "w.ask": "Allow the camera in the browser prompt.", "w.load": "Getting ready…", "w.look": "Looking for your face…", "w.see": "I see you. Move your head and lean closer.", "w.dark": "I can't see a face. Sit in front of the camera, where there is more light.", "w.no": "The camera is blocked. You can allow it in the browser settings for this site.", "w.none": "The camera does not answer. Another program may be using it.", "w.tilt": "The room tilts with your phone", "w.px": "This is all the page can see" },
    uz: { "w.name": "Ekran ortidagi oyna", "w.text": "Kamera boshing qayerdaligini ko'radi va xona haqiqiy oyna ortidagidek sen bilan birga buriladi.", "w.safe": "Video shu sahifada qoladi: hech qayerga yuborilmaydi va saqlanmaydi.", "w.on": "Kamerani yoqish", "w.off": "Kamerani o'chirish", "w.close": "Yopish", "w.ask": "Brauzer oynasida kameraga ruxsat ber.", "w.load": "Tayyorlayapman…", "w.look": "Yuzni qidiryapman…", "w.see": "Seni ko'ryapman. Boshingni qimirlat va yaqinroq engash.", "w.dark": "Yuz ko'rinmayapti. Kamera qarshisiga, yorug'roq joyga o'tir.", "w.no": "Kameraga ruxsat yo'q. Uni shu sayt uchun brauzer sozlamalarida yoqish mumkin.", "w.none": "Kamera javob bermayapti. Balki uni boshqa dastur ishlatayotgandir.", "w.tilt": "Xona telefon bilan birga og'adi", "w.px": "Sahifa ko'radigan narsa shu" },
  });

  /* follows fast movements at once and keeps still when nothing moves (one euro filter) */
  const calm = (slow, quick) => { let x = null, v = 0; const a = (f, dt) => { const r = 6.283 * f * dt; return r / (r + 1); }; return { step(q, dt) { if (x == null) return x = q; v += ((q - x) / dt - v) * a(1, dt); return x += (q - x) * a(slow + quick * Math.abs(v), dt); }, drop() { x = null; v = 0; } }; };

  G.createWindow = function ({ E, chime }) {
    const S = E.S, out = { k: 0, x: 0, y: 0, near: 1 }, want = { x: 0, y: 0, near: 1, k: 0 }, REACH = 0.58; let time = 0;
    const soft = (v, m) => m * Math.tanh(v / m);

    /* ---------- the phone in the hand ---------- */
    const tilt = { can: false, on: false, ask: false }, D = window.DeviceOrientationEvent; let rest = null, mark = 0;
    function lean(e) {
      if (e.beta == null || e.gamma == null) return; tilt.can = true; if (!tilt.on || cam.on) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, r = ((screen.orientation && screen.orientation.angle) || 0) * Math.PI / 180;
      let ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b); const uz = Math.cos(b) * Math.cos(g), c = Math.cos(r), s = Math.sin(r); [ux, uy] = [ux * c + uy * s, uy * c - ux * s]; // where "up" is, seen from the phone: has no wild places, unlike the angles
      const ax = Math.asin(clamp(ux, -1, 1)), ay = Math.atan2(uy, uz), t = performance.now() / 1000, dt = Math.min(0.1, t - mark); mark = t; if (!rest) rest = { x: ax, y: ay }; let dy = ay - rest.y; if (dy > Math.PI) dy -= 6.2832; if (dy < -Math.PI) dy += 6.2832;
      const back = 1 - Math.exp(-dt / 5); rest.x += (ax - rest.x) * back; rest.y += dy * back; // however the phone is held, after a while that is its normal place
      const far = 0.5 * Math.max(1, S.H / S.W * 0.95), kz = S.camZ0 * 1.25 / S.W; want.x = soft((ax - rest.x) * kz, far); want.y = -soft(dy * kz, far * 0.8); /* a narrow screen: the eye may go past its edges, else nothing would seem to turn */ want.near = 1; want.k = 1;
    }
    function tiltOn(v) { tilt.on = v; rest = null; if (v) addEventListener("deviceorientation", lean); else { removeEventListener("deviceorientation", lean); want.k = 0; } paint(); }
    tilt.toggle = () => {
      if (tilt.on) { store.set("glassTilt", "0"); return tiltOn(false); }
      const go = () => { store.set("glassTilt", "1"); tiltOn(true); }; if (!tilt.ask) return go(); D.requestPermission().then((r) => { if (r === "granted") { tilt.ask = false; go(); } }).catch(() => {});
    };
    function first() { // the browser lets the page feel the phone without a question: on from the start, unless the visitor has switched it off
      tilt.ask = false; if (store.get("glassTilt") !== "0") tiltOn(true); else addEventListener("deviceorientation", function once(e) { if (e.beta == null) return; tilt.can = true; removeEventListener("deviceorientation", once); paint(); });
    }

    /* ---------- the camera of a computer ---------- */
    const cam = { can: false, on: false, face: null, ms: 0, say: "" }, btn = $("#win"), box = $("#winbox"), view = $("#winview"), say = $("#winsay"), act = $("#wingo"); let stream = null, video = null, thread = null, busy = false, spare = null, turn = 0, seen = 0, began = 0, zero = null, was = 0, timer = 0, sleeping = false;
    const small = document.createElement("canvas"); small.width = PW; small.height = PH; const sc = small.getContext("2d", { willReadFrequently: true }), vc = view.getContext("2d"), pic = vc.createImageData(PW, PH), fx = calm(1.1, 5), fy = calm(1.1, 5), fs = calm(0.8, 3);
    const tell = (k) => { if (cam.say === k) return; cam.say = k; say.textContent = k ? K.t(k) : ""; say.classList.toggle("is-bad", /no|none|dark/.test(k)); };

    function grab() { // one small grey picture for the thread
      if (!cam.on || busy || !thread || video.readyState < 2) return; const w = video.videoWidth, h = video.videoHeight; if (!w) return; const q = Math.min(w / PW, h / PH), a = PW * q, b = PH * q; sc.drawImage(video, (w - a) / 2, (h - b) / 2, a, b, 0, 0, PW, PH);
      const d = sc.getImageData(0, 0, PW, PH).data, buf = spare || new ArrayBuffer(PW * PH), g = new Uint8Array(buf); spare = null; for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; busy = true; thread.postMessage({ px: buf, w: PW, h: PH }, [buf]);
    }
    const pump = () => { if (!cam.on) return; grab(); if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(pump); else timer = setTimeout(pump, 33); };
    function answer(e) {
      if (e.data.ready) { pump(); return; } busy = false; spare = e.data.px; if (!cam.on) return; const f = cam.face = e.data.face, t = performance.now() / 1000, dt = clamp(t - was, 0.005, 0.2); was = t; cam.ms += (e.data.ms - cam.ms) * 0.1; if (!box.hidden && ++turn % 2) show(new Uint8Array(spare), f);
      if (!f) { if (t - seen > 0.6) { want.k = 0; if (t - Math.max(seen, began) > 3.5) tell("w.dark"); else if (seen) tell("w.look"); } return; }
      if (t - seen > 0.6) { fx.drop(); fy.drop(); fs.drop(); if (!seen) chime("land", 1, 0.5); } seen = t; tell("w.see"); const x = fx.step((PW / 2 - f.x) / (PW * 0.85), dt), y = fy.step((f.y - PH / 2) / (PW * 0.85), dt), s = fs.step(f.s, dt); // tangent of the angle: right and down are plus, like on the screen
      if (!zero) zero = { x, y, s, n: 1 }; else { const q = zero.n < 14 ? 1 / ++zero.n : 1 - Math.exp(-dt / 40); zero.x += (x - zero.x) * q; zero.y += (y - zero.y) * q; zero.s += (s - zero.s) * q; } // the way you sit is the middle; a new way of sitting becomes the middle after a while
      want.x = soft((x - zero.x) * 1.7 * S.camZ0 / S.W, REACH); want.y = soft((y - zero.y) * 1.7 * S.camZ0 / S.W, REACH * 0.8); want.near = clamp(1 + (zero.s / s - 1) * 0.75, 0.74, 1.2); want.k = 1;
    }
    function show(g, f) { // what the page sees: small, grey, turned amber, like a mirror
      const d = pic.data; for (let y = 0, i = 0; y < PH; y++) for (let x = PW - 1; x >= 0; x--, i += 4) { const v = g[y * PW + x]; d[i] = Math.min(255, v * 1.22 + 14); d[i + 1] = v * 0.74 + 4; d[i + 2] = v * 0.26; d[i + 3] = 255; } vc.putImageData(pic, 0, 0);
      if (f) { vc.strokeStyle = "#fff6e6"; vc.lineWidth = 1.6; vc.beginPath(); vc.arc(PW - f.x, f.y, f.s * 0.52, 0, 7); vc.stroke(); }
    }
    async function start() {
      tell("w.ask"); act.disabled = true;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 }, facingMode: "user" } }); }
      catch (e) { act.disabled = false; tell(e && /NotAllowed|Security/.test(e.name) ? "w.no" : "w.none"); return; }
      tell("w.load"); video = video || Object.assign(document.createElement("video"), { muted: true, playsInline: true }); video.srcObject = stream; stream.getVideoTracks()[0].addEventListener("ended", () => { if (cam.on) stop("w.none"); });
      try {
        await video.play(); cam.on = true; began = performance.now() / 1000; seen = 0; zero = null; paint(); tell("w.look");
        if (thread) return pump(); const w = new Worker(near("face.js")); w.onmessage = answer; w.onerror = (e) => { e.preventDefault(); stop("w.none"); }; const r = await fetch(near("face.bin")); if (!r.ok) throw new Error("face.bin"); const buf = await r.arrayBuffer(); thread = w; w.postMessage({ trees: buf }, [buf]);
      } catch (e) { stop("w.none"); }
    }
    function stop(why) { cam.on = false; clearTimeout(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; if (video) video.srcObject = null; want.k = 0; cam.face = null; busy = false; sleeping = false; if (why && thread) { thread.terminate(); thread = null; } paint(); tell(why || ""); }
    document.addEventListener("visibilitychange", () => { if (document.hidden && cam.on) { stop(); sleeping = true; } else if (!document.hidden && sleeping) { sleeping = false; start(); } }); // nobody looks at the page: the lamp of the camera goes out
    addEventListener("pagehide", () => { if (cam.on) stop(); });

    function open(v) { box.hidden = !v; btn.setAttribute("aria-expanded", String(v)); if (v) { if (!cam.on) tell(""); act.focus({ preventScroll: true }); } }
    btn.addEventListener("click", () => open(box.hidden)); act.addEventListener("click", () => { if (cam.on) { stop(); chime("surface", 0, 0.5); } else start(); });
    $("#winclose").addEventListener("click", () => { open(false); btn.focus({ preventScroll: true }); }); addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) { open(false); btn.focus({ preventScroll: true }); } }); addEventListener("pointerdown", (e) => { if (!box.hidden && !box.contains(e.target) && !btn.contains(e.target) && !cam.on) open(false); });
    if (K.env.finePointer && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices && window.Worker) navigator.mediaDevices.enumerateDevices().then((l) => { cam.can = l.some((d) => d.kind === "videoinput"); paint(); }).catch(() => {});

    function paint() { // buttons and their state
      btn.hidden = !cam.can; btn.classList.toggle("is-on", cam.on); act.disabled = false; act.firstElementChild.textContent = K.t(cam.on ? "w.off" : "w.on"); box.classList.toggle("is-on", cam.on); if (out.onpaint) out.onpaint();
    }
    if (D && !K.env.finePointer) { if (typeof D.requestPermission !== "function") first(); else { tilt.ask = tilt.can = true; D.requestPermission().then((r) => { if (r === "granted") first(); }).catch(() => { /* iOS wants a tap first: the button in the menu */ }); } }
    function texts() { paint(); const k = cam.say; cam.say = " "; tell(k); }

    function step(dt) {
      time += dt; const e = 1 - Math.exp(-dt * 16), s = 1 - Math.exp(-dt * 2.6); out.k += (want.k - out.k) * s; if (want.k === 0 && out.k < 0.002) out.k = 0; out.x += (want.x - out.x) * e; out.y += (want.y - out.y) * e; out.near += (want.near - out.near) * (1 - Math.exp(-dt * 9)); return out;
    }
    return Object.assign(out, { step, texts, tilt, cam, want, open, start, stop, lean });
  };
})();
