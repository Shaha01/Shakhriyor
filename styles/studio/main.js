/* ==========================================================
   STUDIO · the main page
   One studio portrait. For the projects the studio lights go down and a LED wall behind the chair comes on:
   it plays the film of the project and its light falls on the shoulders. At the contacts the lights come back
   and the second photo is there, smiling. The message form is the very last screen.

   Two ways to show the same page:
     html.gl   WebGL2: everything stands still on one canvas, scrolling moves the light
     html.flat no WebGL2 or "reduce motion": a plain page with the same photos and stills (all of it is CSS)
   Texts, links, projects and the form come from KIT (config.js, i18n.js).
   ========================================================== */
(function () {
  "use strict";
  const K = window.KIT, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const HERE = K.url("styles/studio/");

  K.addStrings({
    ru: {
      "st.hero": 'Full Stack-разработчик из Ташкента. Делаю <span class="nb">веб-приложения</span> целиком: от интерфейса до деплоя.',
      "st.site": "Открыть сайт", "st.code": "Код на GitHub", "st.ask": "Узнать о выпуске",
      "st.app": "Приложение для изучения японского. Идёт закрытый тест в Google Play.",
      "st.me": "Меня зовут Шахриёр",
      "st.about": "Я студент TSUE и Full Stack-разработчик. Пишу на JavaScript с Vue и Three.js и на Python. Сейчас изучаю AI и машинное обучение и готовлю к выпуску приложение Kanatabi.",
      "st.mail": "Буду рад письму", "st.cv": "Резюме", "st.life": "Личное", "st.styles": "Другие стили", "st.lang": "Язык", "st.nav": "Разделы",
    },
    en: {
      "st.hero": "Full Stack developer from Tashkent. I build web apps end to end, from the interface to deployment.",
      "st.site": "Open the site", "st.code": "Code on GitHub", "st.ask": "Ask about the release",
      "st.app": "An app for learning Japanese, now in closed testing on Google Play.",
      "st.me": "My name is Shahriyor",
      "st.about": "I'm a TSUE student and a Full Stack developer. I write JavaScript with Vue and Three.js, and Python. Right now I'm learning AI and machine learning and getting my app Kanatabi ready for release.",
      "st.mail": "Happy to hear from you", "st.cv": "CV", "st.life": "Personal", "st.styles": "Other styles", "st.lang": "Language", "st.nav": "Sections",
    },
    uz: {
      "st.hero": "Toshkentlik Full Stack dasturchi. Veb-ilovalarni to'liq yarataman: interfeysdan deploygacha.",
      "st.site": "Saytni ochish", "st.code": "GitHub'dagi kod", "st.ask": "Reliz haqida so'rash",
      "st.app": "Yapon tilini o'rganish ilovasi. Google Play'da yopiq test ketmoqda.",
      "st.me": "Mening ismim Shahriyor",
      "st.about": "TSUE talabasi va Full Stack dasturchiman. Vue va Three.js bilan JavaScript'da, shuningdek Python'da yozaman. Hozir AI va mashinali o'qitishni o'rganyapman hamda Kanatabi ilovamni relizga tayyorlayapman.",
      "st.mail": "Xatingizni kutaman", "st.cv": "Rezyume", "st.life": "Shaxsiy", "st.styles": "Boshqa uslublar", "st.lang": "Til", "st.nav": "Bo'limlar",
    },
  });

  /* ---------- the screens of the projects ---------- */
  const WORKS = K.site.projects.map((p, i) => ({ p, i, st: p.studio || {}, order: (p.studio && p.studio.order) || 100 + i })).sort((a, b) => a.order - b.order).map(({ p, i, st }) => ({
    name: p.title, url: p.demo || "https://github.com/" + p.repo, code: p.demo ? "https://github.com/" + p.repo : "", text: () => st[K.lang()] || K.projects()[i].desc,
    still: st.clip ? `${HERE}shots/${st.clip}.webp` : K.url(p.preview), clip: st.clip ? `${HERE}shots/${st.clip}.mp4` : "", gel: st.gel || [0.42, 0.42, 0.46],
  }));
  WORKS.push({ name: K.t("app.title"), app: true, url: K.links.telegram, text: () => K.t("st.app"), still: HERE + "shots/kana.webp", clip: HERE + "shots/kana.mp4", gel: [0.85, 0.16, 0.34] });
  const N = WORKS.length, ABOUT = N + 1, CONTACT = N + 2, FORM = N + 3;

  const out = 'target="_blank" rel="noopener"', css = (c) => `rgb(${c.map((v) => Math.round(Math.sqrt(v) * 255)).join(" ")})`;
  $("#about").insertAdjacentHTML("beforebegin", WORKS.map((w, i) => `
    <section class="work" id="${w.app ? "app" : i ? "project-" + (i + 1) : "projects"}" style="--gel:${css(w.gel)}"><div class="in">
      <a class="hit" href="${K.esc(w.url)}" ${out} tabindex="-1" aria-hidden="true"><img src="${K.esc(w.still)}" alt="" loading="lazy" decoding="async"></a>
      <div class="cap"><h2>${K.esc(w.name)}</h2><p class="text"></p>
        <p class="act"><a href="${K.esc(w.url)}" ${out} data-i18n="${w.app ? "st.ask" : w.code ? "st.site" : "st.code"}"></a>${w.code ? `<a href="${K.esc(w.code)}" ${out} data-i18n="st.code"></a>` : ""}</p></div>
    </div></section>`).join(""));
  const texts = $$(".work .text"), sections = $$("main>section"), panes = sections.map((s) => $(".in", s));
  K.onLang(() => WORKS.forEach((w, i) => { texts[i].textContent = w.text(); }));

  /* ---------- the form: KIT sends it, here is only what the visitor sees ---------- */
  const status = $(".status"); let blink = () => {};
  K.bindForm($("#msgForm"), (key, kind, mail) => {
    if (kind === "ok" && status.dataset.kind !== "ok") blink();
    status.dataset.kind = kind || ""; status.textContent = key ? K.t(key) : "";
    if (key && mail) { const a = document.createElement("a"); a.href = "mailto:" + K.links.email; a.textContent = K.links.email; status.append(" ", a); }
  });
  K.start();

  /* the project screens did not exist when the browser looked for #projects */
  const aim = () => { const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (el && el.id !== "top") el.scrollIntoView({ behavior: "instant" }); };

  /* which link of the menu is current */
  const navs = [["#projects", 1, N], ["#about", ABOUT, ABOUT], ["#contact", CONTACT, FORM]].map(([h, a, b]) => ({ el: $(`.top nav a[href="${h}"]`), a, b })); let at = -1;
  function mark(i) { if (i === at) return; at = i; navs.forEach((n) => { if (i >= n.a && i <= n.b) n.el.setAttribute("aria-current", "true"); else n.el.removeAttribute("aria-current"); }); }

  /* ---------- the plain page ---------- */
  function flat() {
    root.classList.remove("gl", "live", "off", "end"); root.classList.add("flat"); panes.forEach((p) => p && p.removeAttribute("style"));
    const seen = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) mark(sections.indexOf(e.target)); }), { rootMargin: "-50% 0px -50% 0px" }); sections.forEach((s) => seen.observe(s));
  }
  if (!root.classList.contains("gl")) { flat(); aim(); return; }
  const cv = $("#gl"), gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) { flat(); aim(); return; }
  let stopped = false;

  /* ---------- WebGL: helpers, the picture, then the page that drives it (started at the end of the file) ---------- */
  function program(vs, fs) {
    const part = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, part(gl.VERTEX_SHADER, vs)); gl.attachShader(p, part(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, F = { [gl.FLOAT]: "uniform1f", [gl.FLOAT_VEC2]: "uniform2fv", [gl.FLOAT_VEC3]: "uniform3fv", [gl.FLOAT_VEC4]: "uniform4fv", [gl.SAMPLER_2D]: "uniform1i" };
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), F[a.type]]; }
    gl.useProgram(p); return (o) => { gl.useProgram(p); for (const k in o) if (u[k]) gl[u[k][1]](u[k][0], o[k]); };
  }
  function texture(im, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t;
  }
  const refill = (t, src) => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("no picture " + src)); i.src = src; });
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  const FRAG = `in vec2 v; out vec4 o;
uniform sampler2D me, rim, A, B, lowT, word;        // the sitter, the way his edges face, films now and next, the light of the wall, the name
uniform vec4 scr, man, wrd;                         // where they stand: x, y, width, height in px
uniform vec2 res, fit; uniform vec3 gel; uniform float amb, on, sw, seed, t, room;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 lin(vec3 c){ return c * c; }
vec3 low(vec2 s){ return lin(texture(lowT, s).rgb); }
void main(){
  vec2 p = vec2(v.x, 1. - v.y) * res;
  // the grey paper wall of the photo, carried on to the edges of the screen
  vec2 c = (p - man.xy - vec2(man.z * .5, man.w * .30)) / res.y; float g = exp(-dot(c * vec2(.62, .9), c * vec2(.62, .9)) * 1.1);
  vec3 paper = mix(vec3(.489, .491, .495), vec3(.690, .689, .685), g);
  vec2 wq = (p - wrd.xy) / wrd.zw; if (wq.x > 0. && wq.x < 1. && wq.y > 0. && wq.y < 1.) paper = mix(paper, vec3(.008, .008, .010), texture(word, wq).a * room);
  vec2 b = (p - man.xy - vec2(man.z * .56, man.w * .34)) / res.y; float pool = exp(-dot(b * vec2(1.25, 1.), b * vec2(1.25, 1.)) * 3.2);
  vec3 col = paper * amb + gel * on * (pool * .42 + .012);
  // the LED wall: its cabinets switch one after another
  vec2 s = (p - scr.xy) / scr.zw, m = floor(clamp(s, 0., .9999) * vec2(16., 10.)), f = abs(s - .5) - .5;
  float inside = step(max(f.x, f.y), 0.), ord = (m.x / 16. + m.y / 10. * .35) / 1.35 * .72 + h(m + seed) * .28;
  float ok = step(ord, on * 1.001 - .0005) * step(.001, on), nw = step(ord, sw * 1.001 - .0005) * step(.001, sw);
  float fresh = smoothstep(.10, 0., abs(sw - ord - .05)) * step(.001, sw) * step(sw, .999) + smoothstep(.10, 0., abs(on - ord - .05)) * step(.001, on) * step(on, .999);
  vec2 d = max(f, 0.) * scr.zw / res.y; float far = length(d);
  vec3 glow = low(s); glow /= 1. + 2.4 * max(max(glow.r, glow.g), glow.b);           // a bright film must not wash out the white captions
  col += glow * (.62 * exp(-far * 7.) + .16 * exp(-far * 2.2)) * on * (1. - inside);
  if (inside > 0.) {
    vec2 k = s * fit; vec3 w = mix(lin(texture(A, k).rgb), lin(texture(B, k).rgb), nw);
    vec2 e = fract(s * vec2(16., 10.)), px = vec2(16., 10.) / scr.zw; float seam = max(step(e.x, px.x), step(e.y, px.y));
    col = mix(col, w * 1.12 * (1. - seam * .10) + .0009 + fresh * vec3(.10, .12, .16), ok);
  }
  // the sitter
  vec2 u = (p - man.xy) / man.zw;
  if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) {
    vec4 px = texture(me, u);
    if (px.a > .002) {
      vec3 r = texture(rim, u).rgb, l = lin(px.rgb); vec2 q = vec2(.012, 0.);
      float nx = texture(rim, u + q).g - texture(rim, u - q).g, ny = texture(rim, u + q.yx).g - texture(rim, u - q.yx).g;
      vec3 key = low(mix(clamp(s, 0., 1.), vec2(.62, .5), .35)); float lum = max(max(key.r, key.g), key.b); key = mix(key, key / max(lum, .02) * .14, .6) + gel * .30;
      float side = clamp(nx * 1.7 + .16, 0., 1.), up = clamp(ny * 1.2, 0., 1.);
      vec3 lit = l * (amb + on * (key * 2.9 * side + key * .5 * up + vec3(.115, .118, .130)));
      lit += key * on * (pow(clamp(1. - r.r, 0., 1.), 1.4) * 1.5 + pow(clamp(1. - r.g, 0., 1.), 2.) * .6) * clamp(nx * 2.2 + .3, 0., 1.) * (.16 + l * 2.2);
      col = mix(col, lit, px.a);
    }
  }
  o = vec4(sqrt(max(col, 0.)) + (h(gl_FragCoord.xy + fract(t) * 61.) - .5) * .022, 1.);
}`;

  // every cell of the 8x5 picture is the film around it, blurred; k: how far the wall has switched to the next film
  const MOOD = `in vec2 v; out vec4 o; uniform sampler2D A, B; uniform float k;
void main(){
  vec2 me = floor(gl_FragCoord.xy); vec3 a = vec3(0.), b = vec3(0.); float n = 0.;
  for (int i = 0; i < 32; i++) for (int j = 0; j < 20; j++) {
    vec2 q = vec2(float(i), float(j)) + .5, d = floor(q / 4.) - me; float w = exp(-dot(d, d) / 4.5);
    vec3 x = textureLod(A, q / vec2(32., 20.), 0.).rgb, y = textureLod(B, q / vec2(32., 20.), 0.).rgb; a += x * x * w; b += y * y * w; n += w;
  }
  o = vec4(sqrt(mix(a, b, k) / n), 1.);
}`;

  async function studio() {
    cv.addEventListener("webglcontextlost", () => { if (stopped) return; stopped = true; reel.forEach((r) => r.vd && r.vd.pause()); flat(); });
    const FULL = "out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}", soften = program(FULL, MOOD), set = program(FULL, FRAG);
    soften({ A: 2, B: 3 }); set({ me: 0, rim: 1, A: 2, B: 3, lowT: 4, word: 5 });
    const [me1, rim1] = (await Promise.all([image(HERE + "calm.webp"), image(HERE + "calm-rim.webp"), Promise.race([document.fonts.load("400 90px Playfair", "Abrorov"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})])).map((i) => i && i.src ? texture(i, true) : null);
    let me2 = me1, rim2 = rim1; const smile = () => Promise.all([image(HERE + "smile.webp"), image(HERE + "smile-rim.webp")]).then(([a, b]) => { me2 = texture(a, true); rim2 = texture(b, true); }).catch(() => {}); // until it is here, the first photo stays

    /* ---------- the wall plays the film of the current project; a still stands in until it runs ---------- */
    const blank = texture(canvas(2, 2)), reel = WORKS.map((w) => ({ w, tx: null, vd: null, at: -1, fresh: false })); let sent = false;
    const moodT = texture(canvas(8, 5)), moodF = gl.createFramebuffer();         // the light the wall gives off: one 8x5 picture, softened by the graphics card
    gl.bindFramebuffer(gl.FRAMEBUFFER, moodF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, moodT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const put = (r, src) => { if (r.tx) refill(r.tx, src); else r.tx = texture(src); };
    const still = (r) => { if (r.asked) return; r.asked = true; image(r.w.still).then((i) => { if (r.at < 0 && !stopped) put(r, i); }).catch(() => {}); };
    function run(i, want) {
      const r = reel[i]; if (!want) { if (r.vd && !r.vd.paused) r.vd.pause(); return; }
      still(r); if (!r.w.clip || K.env.saveData) return;
      if (!r.vd) { r.vd = document.createElement("video"); r.vd.muted = r.vd.loop = r.vd.playsInline = true; r.vd.setAttribute("muted", ""); r.vd.setAttribute("playsinline", ""); r.vd.preload = "auto"; r.vd.src = r.w.clip;
        const tick = () => { r.fresh = true; r.vd.requestVideoFrameCallback(tick); }; if (r.vd.requestVideoFrameCallback) tick(); else r.every = true; }
      if (r.vd.paused && !r.no) r.vd.play().catch((e) => { r.no = e.name === "NotAllowedError"; });      // power saving on a phone: the still stays
      if (!sent && r.vd.readyState >= 2 && !r.vd.paused && (r.every ? r.vd.currentTime !== r.at : r.fresh)) { sent = true; r.fresh = false; r.at = r.vd.currentTime; put(r, r.vd); }   // two films at once take turns
    }
    still(reel[0]);

    /* ---------- where everything stands ---------- */
    const form = sections[FORM], sheet = $(".sheet"); let scale = 1, W = 1, H = 1, V = 1, ph = false, S = [0, 0, 1, 1], fit = [1, 1], word = null, wr = [0, 0, 1, 1], tops = [], hs = [], tall = false, desk = 0, free = 1e4;
    // [x, y, width, height] of the cut-out on every screen
    function manAt(i) {
      const ratio = 853 / 880, two = i >= CONTACT; let mh, cx, y;
      if (ph) {
        mh = i === 0 ? Math.min(H * 0.60, free) : H * (i <= N ? 0.66 : 0.56); cx = W * (i < ABOUT ? 0.56 : 0.58); y = V - mh;
        if (i === FORM) { const room = Math.max(150, V - desk - 58); mh = Math.max(room * 1.5, V * 0.42); y = 62; cx = W * 0.5; }      // he sits behind the sheet with the form
      } else { mh = Math.min(H * (i > 0 && i <= N ? 0.93 : 0.97), W * 0.72); cx = i === 0 ? W / 2 : i <= N ? Math.min(S[0] + S[2] + mh * 0.13, W - mh * 0.3) : W * 0.745; y = H - mh; }
      return [cx - mh * ratio * (two ? 0.525 : 0.49), y, mh * ratio, mh];
    }
    function layout() {
      const w = cv.clientWidth, h = cv.clientHeight, v = sections[0].offsetHeight / 1.5;
      const same = w === W && h === H; W = w; H = h; V = v; ph = w < 761; cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
      tops = sections.map((s) => s.offsetTop); hs = sections.map((s) => Math.max(0, s.offsetHeight - v)); tall = form.offsetHeight > innerHeight + 4; desk = sheet.offsetHeight;
      const gut = parseFloat(getComputedStyle(panes[0]).paddingLeft), px = (k, n) => root.style.setProperty(k, n + "px");
      if (ph) S = [0, 62, w, w * 0.66]; else { const as = clamp(w / h * 0.88, 1.5, 1.78), sh = Math.min(h * 0.69, w * 0.64 / as); S = [gut, h * 0.115, sh * as, sh]; }
      const as = S[2] / S[3] / 1.6; fit = as > 1 ? [1, 1 / as] : [as, 1];                                                          // the films are 16:10, cut at the bottom or at the right
      px("--sy", S[1]); px("--sh", S[3]); px("--cw", S[2]); px("--cy", S[1] + S[3] + clamp(h * 0.03, 16, 30));
      const line = $("p", panes[0]), under = () => { free = ph ? Math.max(V * 0.4, V - line.offsetTop - line.offsetHeight - 6) : 1e4; };  // on a small phone his head stays below the sentence
      if (same && word) { under(); return; }
      // the name stands on the wall behind the chair
      const c = document.createElement("canvas"), g = c.getContext("2d"), k = Math.min(2, Math.max(1, devicePixelRatio || 1)), m = manAt(0), head = m[2] * 0.118;
      const pen = (fs) => { g.font = `400 ${fs}px Playfair, Georgia, serif`; g.letterSpacing = -fs * 0.03 + "px"; };
      if (ph) {
        let fs = Math.min(w * 0.213, h * 0.115); pen(fs); fs *= Math.min(1, (w - gut * 1.6) / g.measureText("Shahriyor").width); const hh = fs * 2; c.width = w * k; c.height = hh * k; g.scale(k, k); pen(fs);
        g.fillText("Abrorov", gut - fs * 0.02, fs * 0.82); g.fillText("Shahriyor", gut - fs * 0.02, fs * 1.72); wr = [0, 66, w, hh]; px("--ny", 68 + hh); under();
      } else {
        let fs = Math.min(w * 0.102, h * 0.195); pen(fs); fs *= Math.min(1, (w / 2 - head - gut * 0.4) / g.measureText("Shahriyor").width); const hh = fs * 1.3; c.width = w * k; c.height = hh * k; g.scale(k, k); pen(fs);
        g.textAlign = "right"; g.fillText("Abrorov", w / 2 - head * 1.02, fs * 0.95); g.textAlign = "left"; g.fillText("Shahriyor", w / 2 + head * 0.93, fs * 0.95); wr = [0, m[1] + m[3] * 0.235 - fs * 0.95, w, hh];
      }
      if (word) gl.deleteTexture(word); word = texture(c, true);
    }
    // 2 while screen 2 stands still, 2.4 on the way to screen 3
    function where(y) { let i = 0; while (i < tops.length - 1 && y >= tops[i + 1] - 0.5) i++; const into = y - tops[i]; return i === tops.length - 1 ? i : i + clamp((into - hs[i]) / V); }

    /* ---------- one frame ---------- */
    let T = 0, y = scrollY, flash = 9, off = null, end = null, smiling = false; const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, shown = panes.map(() => -1), theme = $('meta[name="theme-color"]');
    blink = () => { flash = 0; };
    function draw() {
      const pos = where(y), i = Math.min(FORM - 1, Math.floor(pos)), f = pos - i, e = smooth(0.05, 0.95, f), dark = 0.012;
      // house lights, then the wall
      let amb = i === 0 ? mix(1, dark, smooth(0.18, 0.52, f)) : i < N ? dark : i === N ? mix(dark, 1, smooth(0.5, 0.86, f)) : i === ABOUT ? 1 - Math.sin(clamp((f - 0.3) / 0.4) * Math.PI) * 0.985 : 1;
      const on = i === 0 ? smooth(0.42, 0.96, f) : i < N ? 1 : i === N ? 1 - smooth(0.04, 0.56, f) : 0;
      if (T < 2.2) amb *= T < 0.35 ? 0.05 : T < 0.43 ? 1.12 : T < 0.60 ? 0.22 : 1 + 0.16 * Math.exp(-(T - 0.6) * 5);                // the strobes warm up
      if (flash < 1.4) amb *= flash < 0.12 ? 0.10 : flash < 0.42 ? 1.1 : flash < 0.54 ? 0.25 : 1 + 0.14 * Math.exp(-(flash - 0.54) * 5); // the message has been sent
      const cur = clamp(i - 1, 0, N - 1), nxt = clamp(i, 0, N - 1), sw = i >= 1 && i < N ? smooth(0.12, 0.9, f) : 0;
      sent = false; for (let j = 0; j < N; j++) run(j, (on > 0 && (j === cur || (j === nxt && f > 0.02))) || (i === 0 && j === 0 && f > 0.1));
      if (i >= N - 1 && !smiling) { smiling = true; smile(); }
      const a = manAt(i), b = manAt(i + 1), dolly = i === 0 ? e : i === N ? smooth(0.2, 0.95, f) : i === ABOUT ? (f > 0.5 ? 1 : 0) : i === CONTACT ? e : 0, par = ph ? 0 : 1, breath = Math.sin(T * 0.9) * 0.0012;
      let m = a.map((x, k) => mix(x, b[k], dolly)); m = [m[0] - mouse.x * 9 * par - m[2] * breath / 2, m[1] - m[3] * breath + par * 6, m[2] * (1 + breath), m[3] * (1 + breath)];
      const second = pos > ABOUT + 0.5, from = reel[cur], to = reel[nxt], ax = mouse.x * 5 * par, slide = i === 0 ? (1 - smooth(0.3, 1, f)) * W * 0.05 : 0;
      [second ? me2 : me1, second ? rim2 : rim1, from.tx || blank, to.tx || from.tx || blank, moodT, word].forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); });
      if (on > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, moodF); gl.viewport(0, 0, 8, 5); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, blank); soften({ k: sw }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, moodT); }
      gl.viewport(0, 0, cv.width, cv.height);
      set({ res: [W, H], fit, scr: [S[0] + ax + slide, S[1] + mouse.y * 3 * par, S[2], S[3]], man: m, wrd: [wr[0] + ax - (i === 0 ? e * W * 0.06 : 0), wr[1], wr[2], wr[3]], amb, on, sw, gel: WORKS[cur].gel.map((x, k) => mix(x, WORKS[nxt].gel[k], sw)), seed: cur, t: T % 97, room: i === 0 ? 1 - smooth(0.3, 0.5, f) : 0 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // the page on top of the picture
      const night = amb < 0.35 && T > 0.6 && flash > 1; if (night !== off) { off = night; root.classList.toggle("off", night); if (theme) theme.content = night ? "#0b0b0d" : "#c4c4c3"; }
      const last = pos > CONTACT + 0.55 && (ph || tall); if (last !== end) { end = last; root.classList.toggle("end", last); }
      panes.forEach((p, j) => { if (!p) return; const o = Math.round(smooth(j ? 0.30 : 0.34, 0.08, Math.abs(pos - j)) * 100) / 100; if (o !== shown[j]) { shown[j] = o; p.style.opacity = o; p.style.pointerEvents = o > 0.5 ? "auto" : "none"; } });
      mark(Math.round(pos));
    }

    /* ---------- running ---------- */
    scale = Math.min(devicePixelRatio || 1, cv.clientWidth < 761 ? 2 : 1.5); layout(); aim(); y = scrollY;
    const again = () => { if (stopped) return; layout(); if (T) draw(); };
    addEventListener("resize", () => { if (cv.clientWidth !== W || cv.clientHeight !== H) again(); });
    new ResizeObserver(again).observe($("main")); K.onLang(again);                // other language, bigger letters: the texts get other heights
    addEventListener("pointermove", (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    // Tab goes through all the links of the page: show the screen of the one it has reached
    document.addEventListener("focusin", (e) => { const k = sections.findIndex((s) => s.contains(e.target)); if (k >= 0 && k !== FORM && Math.abs(where(scrollY) - k) > 0.3) scrollTo({ top: tops[k] + hs[k] * 0.35, behavior: "instant" }); });
    let covered = false; document.addEventListener("sha:modal", (e) => { covered = !!e.detail; if (covered) reel.forEach((r) => r.vd && r.vd.pause()); });      // the style menu lies on top

    let last = 0, sum = 0, n = 0, slow = 0, avg = 0;
    requestAnimationFrame(function frame(now) {
      if (stopped) return; requestAnimationFrame(frame); if (document.hidden || covered) { last = 0; return; }
      const gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000); last = now; T += dt; flash += dt;
      sum += gap; if (++n === 40) { avg = sum / n; sum = n = 0; if (avg <= 19) slow = 0; else if (scale > 0.6 && ++slow > 1) { scale = Math.max(0.6, scale * 0.84); slow = 0; layout(); } }   // a slow machine gets fewer pixels
      const dy = scrollY - y; y = Math.abs(dy) < 0.3 ? scrollY : y + dy * (1 - Math.exp(-dt * 11)); const k = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * k; mouse.y += (mouse.ty - mouse.y) * k;
      draw(); if (!root.classList.contains("live")) root.classList.add("live");
    });
    window.STUDIO = { perf: () => `${avg.toFixed(1)}ms x${scale.toFixed(2)}`, to: (p) => { const i = Math.floor(p), f = p - i; scrollTo({ top: tops[i] + (f ? hs[i] + f * V : hs[i] * 0.5), behavior: "instant" }); }, last: FORM };
  }
  studio().catch((e) => { console.error("studio", e); stopped = true; flat(); aim(); });
})();
