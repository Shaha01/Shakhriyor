/* ==========================================================
   Gravity — black hole style.
   Data: KIT (config.js, i18n.js, github.js). Motion: GSAP + ScrollTrigger + Lenis.
   The background is one fragment shader that bends light around a black hole;
   scrolling moves its camera from far away (hero) down to the horizon (contact).
   Every sound is synthesized (sound.js) and starts only after the first click.
   ========================================================== */
(() => {
  "use strict";

  const K = window.KIT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const SFX = K.sfx;
  const reduced = K.env.reduced;
  const fine = K.env.finePointer;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const body = document.body, html = document.documentElement;
  const esc = K.esc;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const pickOne = (arr) => arr[(Math.random() * arr.length) | 0];
  const narrow = () => innerWidth <= 900;
  const TAU = Math.PI * 2;
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  /* ---------------------------------------------------------
     Texts of this style
     --------------------------------------------------------- */
  K.addStrings({
    ru: {
      "g.title": "Всё притягивается к коду.",
      "g.lead": "Full Stack-разработчик: делаю веб-приложения целиком. Изучаю AI и ML, учусь в TSUE.",
      "g.enter": "Войти со звуком",
      "g.cross": "Пересечь горизонт",
      "g.time": "время",
      "g.orbitsTitle": "Орбиты",
      "g.fallHint": "Скролль: проекты по одному падают к центру.",
      "g.fallHintTouch": "Листай: проекты по одному уходят за горизонт.",
      "g.horizon": "Горизонт событий",
      "g.lensHint": "Наведи на фото: свет огибает чёрную дыру.",
      "g.lensHintTouch": "Проведи по фото: свет огибает чёрную дыру.",
      "g.beyond": "За горизонтом",
    },
    en: {
      "g.title": "Everything falls into code.",
      "g.lead": "Full Stack developer: I build web apps end to end. Learning AI and ML, studying at TSUE.",
      "g.enter": "Enter with sound",
      "g.cross": "Cross the horizon",
      "g.time": "time",
      "g.orbitsTitle": "Orbits",
      "g.fallHint": "Scroll: the projects fall to the center one by one.",
      "g.fallHintTouch": "Scroll: one by one, the projects cross the horizon.",
      "g.horizon": "Event horizon",
      "g.lensHint": "Hover the photo: light bends around the black hole.",
      "g.lensHintTouch": "Drag across the photo: light bends around the black hole.",
      "g.beyond": "Beyond the horizon",
    },
    uz: {
      "g.title": "Hamma narsa kodga tortiladi.",
      "g.lead": "Full Stack dasturchi: veb-ilovalarni boshidan oxirigacha yarataman. AI va ML o'rganyapman, TSUE'da o'qiyman.",
      "g.enter": "Ovoz bilan kirish",
      "g.cross": "Gorizontni kesib o'tish",
      "g.time": "vaqt",
      "g.orbitsTitle": "Orbitalar",
      "g.fallHint": "Pastga aylantiring: loyihalar birin-ketin markazga tushadi.",
      "g.fallHintTouch": "Pastga suring: loyihalar birin-ketin gorizont ortiga o'tadi.",
      "g.horizon": "Hodisalar gorizonti",
      "g.lensHint": "Kursorni rasmga olib boring: yorug'lik qora tuynukni aylanib o'tadi.",
      "g.lensHintTouch": "Rasm bo'ylab suring: yorug'lik qora tuynukni aylanib o'tadi.",
      "g.beyond": "Gorizont ortida",
    },
  });

  // "32 репозитория", "31 репозиторий", "35 репозиториев"
  function repos(n, publicWord) {
    const l = K.lang();
    if (l === "en") return `${n} ${publicWord ? "public " : ""}repositories`;
    if (l === "uz") return `${n} ta ${publicWord ? "ochiq " : ""}repozitoriy`;
    const m10 = n % 10, m100 = n % 100;
    const one = m10 === 1 && m100 !== 11, few = m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14);
    if (publicWord) return `${n} ${one ? "публичный репозиторий" : few ? "публичных репозитория" : "публичных репозиториев"}`;
    return `${n} ${one ? "репозиторий" : few ? "репозитория" : "репозиториев"}`;
  }

  /* ---------------------------------------------------------
     Sounds: a low drone that sinks as you get closer, things falling in
     --------------------------------------------------------- */
  let amb = null;
  if (SFX.register && SFX.lib) {
    const { tone, noise } = SFX.lib;
    SFX.register("g-enter", () => {
      tone({ f: 32, f2: 64, type: "sine", dur: 2.6, vol: 0.3, a: 0.9, rel: 1.2 });
      noise({ dur: 2.4, vol: 0.07, type: "bandpass", f: 160, f2: 2400, q: 0.8, a: 1.2, rel: 0.8 });
      tone({ f: 880, f2: 1760, type: "sine", t: 0.4, dur: 1.8, vol: 0.014, a: 0.8, rel: 0.8 });
    });
    SFX.register("g-pull", () => {
      tone({ f: 640, f2: 55, type: "sine", dur: 0.9, vol: 0.06, a: 0.03, rel: 0.35 });
      noise({ dur: 0.85, vol: 0.045, type: "bandpass", f: 3200, f2: 220, q: 1.4, a: 0.05, rel: 0.35 });
    });
    SFX.register("g-gulp", () => {
      tone({ f: 74, f2: 30, type: "sine", dur: 0.75, vol: 0.3, a: 0.004, rel: 0.5 });
      noise({ dur: 0.3, vol: 0.05, type: "lowpass", f: 500 });
      tone({ f: 1975, f2: 2637, type: "sine", t: 0.06, dur: 0.5, vol: 0.01, a: 0.02, rel: 0.4 });
    });
    // a click is a merger: a rising chirp, then the ring-down
    SFX.register("g-chirp", () => {
      tone({ f: 38, f2: 300, type: "sine", dur: 0.34, vol: 0.12, a: 0.3, rel: 0.03 });
      tone({ f: 76, f2: 600, type: "triangle", dur: 0.34, vol: 0.016, a: 0.3, rel: 0.03 });
      tone({ f: 60, f2: 32, type: "sine", t: 0.34, dur: 0.55, vol: 0.18, a: 0.004, rel: 0.45 });
    });
    SFX.register("g-blip", () => tone({ f: 1320, f2: 990, type: "sine", dur: 0.06, vol: 0.02, a: 0.003, rel: 0.04 }));
    SFX.register("g-ding", () => {
      tone({ f: 1047, type: "triangle", dur: 0.12, vol: 0.035 });
      tone({ f: 1568, type: "triangle", t: 0.07, dur: 0.18, vol: 0.028 });
    });
    SFX.register("g-type", () => tone({ f: 1700 + Math.random() * 700, f2: 900, type: "sine", dur: 0.05, vol: 0.012, a: 0.002, rel: 0.03 }));
    SFX.register("g-swallow", () => {
      tone({ f: 900, f2: 40, type: "sine", dur: 1.7, vol: 0.07, a: 0.05, rel: 0.6 });
      noise({ dur: 1.6, vol: 0.05, type: "bandpass", f: 4000, f2: 150, q: 2, a: 0.1, rel: 0.5 });
    });
    SFX.register("deny", () => {
      tone({ f: 160, type: "square", dur: 0.1, vol: 0.05, lp: 900 });
      tone({ f: 120, type: "square", t: 0.12, dur: 0.14, vol: 0.05, lp: 900 });
    });
    SFX.ambient((ctx, out) => {
      const nodes = [];
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260; lp.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.value = 0.024;
      lp.connect(g).connect(out);
      const osc = (f, type, gain) => {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.type = type; o.frequency.value = f; og.gain.value = gain;
        o.connect(og).connect(lp); o.start(); nodes.push(o);
        return o;
      };
      const base = [55, 55.35, 82.4, 110.2];
      const oscs = [osc(base[0], "sine", 1), osc(base[1], "sawtooth", 0.22), osc(base[2], "sine", 0.45), osc(base[3], "sine", 0.3)];
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.08; lg.gain.value = 0.008;
      lfo.connect(lg).connect(g.gain); lfo.start(); nodes.push(lfo);
      // matter rushing past: noise through a slow band
      const ns = ctx.createBufferSource(); ns.buffer = SFX.lib.noiseBuffer(); ns.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 480; bp.Q.value = 1.3;
      const ng = ctx.createGain(); ng.gain.value = 0.01;
      ns.connect(bp).connect(ng).connect(out); ns.start(); nodes.push(ns);
      amb = { oscs, base, lp, g, bp, ng, key: -1 };
      return {
        stop() {
          nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ignore */ } });
          amb = null;
        },
      };
    });
  }
  // the closer the camera, the lower and louder the drone (it is redshifted)
  function audioDepth(d) {
    const ctx = SFX.lib && SFX.lib.ctx();
    if (!ctx || !amb) return;
    const c = clamp((17 - d) / 12.5);
    const key = Math.round(c * 40);
    if (key === amb.key) return;
    amb.key = key;
    const t = ctx.currentTime, red = 1 - 0.38 * c;
    amb.oscs.forEach((o, i) => o.frequency.setTargetAtTime(amb.base[i] * red, t, 0.4));
    amb.lp.frequency.setTargetAtTime(280 - 130 * c, t, 0.4);
    amb.g.gain.setTargetAtTime(0.024 + 0.03 * c, t, 0.5);
    amb.bp.frequency.setTargetAtTime(520 - 320 * c, t, 0.5);
    amb.ng.gain.setTargetAtTime(0.01 + 0.022 * c, t, 0.5);
  }

  /* ---------------------------------------------------------
     WebGL helpers
     --------------------------------------------------------- */
  const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
  function makeProgram(gl, fs) {
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const a = mk(gl.VERTEX_SHADER, VS), b = mk(gl.FRAGMENT_SHADER, fs);
    if (!a || !b) return null;
    const p = gl.createProgram();
    gl.attachShader(p, a); gl.attachShader(p, b);
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      U[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, info.name);
    }
    return { p, U };
  }
  const precisionOf = (gl) => {
    const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    return hp && hp.precision > 0 ? "highp" : "mediump";
  };

  /* ---------------------------------------------------------
     The black hole. Units: Schwarzschild radius = 1.
     Light follows x'' = -1.5 h² x / r⁵ (h = |x × v|), which is the exact
     shape of a light ray around a non-spinning black hole.
     --------------------------------------------------------- */
  const BH_FS = (P) => `precision ${P} float;
uniform vec2 uRes, uCenter;
uniform float uTime, uFl, uRoll, uFlare, uSteps, uEsc;
uniform vec3 uCam, uF, uR, uU;
uniform vec4 uWaves[3];
#define RIN 2.6
#define ROUT 11.0
#define TAU 6.2831853
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3. - 2.*f);
  return mix(mix(h12(i), h12(i + vec2(1., 0.)), u.x), mix(h12(i + vec2(0., 1.)), h12(i + vec2(1., 1.)), u.x), u.y); }
float vnp(vec2 p, float per){ vec2 i = floor(p), f = fract(p), u = f*f*(3. - 2.*f);
  float y0 = mod(i.y, per), y1 = mod(i.y + 1., per);
  return mix(mix(h12(vec2(i.x, y0)), h12(vec2(i.x + 1., y0)), u.x), mix(h12(vec2(i.x, y1)), h12(vec2(i.x + 1., y1)), u.x), u.y); }
float fbmp(vec2 p, float per){ float v = 0., a = .55;
  for (int k = 0; k < 4; k++){ v += a*vnp(p, per); p = vec2(p.x*2. + 5.3, p.y*2.); per *= 2.; a *= .5; }
  return v; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }

vec3 disk(vec3 hit, vec3 rd, out float al){
  float r = length(hit.xz);
  float ang = atan(hit.z, hit.x);
  float w = 2.4*pow(r, -1.5);
  // two copies of the texture, each reset every T seconds, so the shear never winds up
  float T = 30.;
  float tA = mod(uTime, T), tB = mod(uTime + T*.5, T);
  float wA = 1. - abs(tA/T*2. - 1.);
  float PER = 20.;
  float nA = fbmp(vec2(r*2.3, fract((ang - w*tA)/TAU)*PER), PER);
  float nB = fbmp(vec2(r*2.3 + 17.3, fract((ang - w*tB)/TAU)*PER), PER);
  float n = mix(nB, nA, wA);
  float lanes = .55 + .45*sin(r*5.1 + n*6.);
  float dens = smoothstep(RIN, RIN + .4, r)*(1. - smoothstep(ROUT*.5, ROUT, r));
  dens *= (.2 + 1.7*n*n)*lanes;
  float temp = pow(RIN/r, 1.15);
  vec3 c = mix(vec3(.5, .05, .25), vec3(1., .45, .1), smoothstep(.1, .45, temp));
  c = mix(c, vec3(1., .9, .76), smoothstep(.5, .95, temp));
  // Doppler: the side that moves toward us is brighter and whiter
  vec3 vd = normalize(vec3(-hit.z, 0., hit.x));
  float b = min(.6, sqrt(.5/(r - 1.)));
  float D = 1./(inversesqrt(1. - b*b)*(1. + b*dot(vd, rd)));
  float boost = D*D*D*(1. - 1./r);
  c = mix(c, vec3(1., .96, .92), clamp((D - 1.)*.8, 0., .5));
  c *= mix(vec3(1., .45, .3), vec3(1.), clamp(D*1.2 - .2, 0., 1.));
  al = clamp(dens*1.2, 0., .95);
  return c*dens*boost*(1.6 + uFlare*2.5)*(.35 + temp);
}

vec3 sky(vec3 d){
  float n = vn(d.xy*2.3 + d.z*1.1)*.6 + vn(d.yz*4.7 - d.x)*.4;
  vec3 c = vec3(.16, .04, .22)*pow(n, 3.)*.8 + vec3(.02, .03, .09)*n*.5;
  for (int l = 0; l < 2; l++){
    float sc = l == 0 ? 80. : 190.;
    vec3 q = d*sc, id = floor(q), f = fract(q) - .5;
    float h = h13(id + float(l)*91.7);
    float th = l == 0 ? .955 : .975;
    if (h > th){
      vec3 o = vec3(h13(id + 3.1), h13(id + 7.7), h13(id + 1.9)) - .5;
      float s = smoothstep(.3, 0., length(f - o*.5));
      float br = (h - th)/(1. - th);
      vec3 tint = mix(vec3(1., .78, .6), vec3(.75, .85, 1.), h13(id + 5.3));
      c += tint*s*s*(.3 + 2.2*br*br)*(l == 0 ? 1.4 : .7)*(.8 + .2*sin(uTime*1.7 + h*60.));
    }
  }
  return c;
}

void main(){
  vec2 sc = gl_FragCoord.xy/uRes.y;
  // clicks send gravitational waves across the picture
  for (int k = 0; k < 3; k++){
    vec4 w = uWaves[k];
    if (w.w > 0.){
      vec2 d = sc - w.xy; float rr = length(d);
      float x = rr - w.z*.8;
      float env = exp(-x*x*70.)*w.w*exp(-w.z*1.3);
      sc += d/(rr + .001)*sin(x*60.)*env*.02;
    }
  }
  vec2 uv = sc - uCenter*vec2(uRes.x/uRes.y, 1.);
  float cr = cos(uRoll), sr = sin(uRoll);
  uv = vec2(cr*uv.x - sr*uv.y, sr*uv.x + cr*uv.y);
  vec3 v = normalize(uF*uFl + uR*uv.x + uU*uv.y);
  vec3 p = uCam;
  vec3 L = cross(p, v); float h2 = dot(L, L);
  float state = 0., haze = 0., nh = 0., hk = 1.;
  vec3 H1 = vec3(0.), H2 = vec3(0.), H3 = vec3(0.), D1 = v, D2 = v, D3 = v;
  for (int i = 0; i < 280; i++){
    if (float(i) >= uSteps) break;
    float r2 = dot(p, p), r = sqrt(r2);
    if (r < 1.) { state = 2.; break; }
    if (r > uEsc && dot(p, v) > 0.) { state = 1.; break; }
    float dt = clamp(.07*r, .02, 1.6);
    vec3 pp = p;
    v -= 1.5*h2*p/(r2*r2*r)*dt;
    p += v*dt;
    haze += exp(-abs(p.y)*2.)*smoothstep(ROUT + 4., RIN, r)*smoothstep(1., 2.4, r)*dt*hk;
    if (pp.y*p.y < 0.){
      vec3 hit = mix(pp, p, pp.y/(pp.y - p.y));
      float rh = length(hit.xz);
      if (rh > RIN && rh < ROUT){
        if (nh < .5) { H1 = hit; D1 = v; } else if (nh < 1.5) { H2 = hit; D2 = v; } else { H3 = hit; D3 = v; }
        nh += 1.; hk *= .45;
        if (nh > 2.5) break;
      }
    }
  }
  vec3 col = vec3(0.); float tr = 1., al = 0.;
  if (nh > .5) { col += tr*disk(H1, normalize(D1), al); tr *= 1. - al; }
  if (nh > 1.5) { col += tr*disk(H2, normalize(D2), al); tr *= 1. - al; }
  if (nh > 2.5) { col += tr*disk(H3, normalize(D3), al); tr *= 1. - al; }
  if (state == 1.) col += tr*sky(normalize(v));
  // the glow in front of the hole is faint: the shadow has to stay black
  col += haze*vec3(1., .4, .12)*(.035 + .05*uFlare)*(state == 2. ? .1 : 1.);
  col = pow(aces(col), vec3(.4545));
  col += (h12(gl_FragCoord.xy + fract(uTime)*91.) - .5)/200.;
  gl_FragColor = vec4(col, 1.);
}`;

  const GLX = (() => {
    const cv = $("#bh");
    let gl = null;
    try { gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
    if (!gl) return null;
    const prog = makeProgram(gl, BH_FS(precisionOf(gl)));
    if (!prog) return null;
    const o = { cv, gl, U: prog.U, lost: false };
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); o.lost = true; cv.classList.remove("is-live"); html.classList.remove("gl-live"); });
    cv.classList.add("is-live");
    html.classList.add("gl-live");
    return o;
  })();
  const glowCv = $("#bhGlow"), gx = GLX ? glowCv.getContext("2d") : null;

  // render scale adapts to the frame time; a test can pin it with window.__bhScale
  const rsFixed = +window.__bhScale || 0;
  let rs = rsFixed || (narrow() ? 0.5 : 0.55), rsMax = narrow() ? 0.75 : 0.72, steps = narrow() ? 170 : 230;
  let ema = 16, adaptAt = 0, upBlock = 0, goodRuns = 0, needDraw = true;
  function glSize() {
    if (!GLX) return;
    let w = Math.round(innerWidth * rs), h = Math.round(innerHeight * rs);
    const cap = 720000;
    if (w * h > cap) { const f = Math.sqrt(cap / (w * h)); w = Math.round(w * f); h = Math.round(h * f); }
    if (GLX.cv.width !== w || GLX.cv.height !== h) { GLX.cv.width = w; GLX.cv.height = h; }
    const gw = Math.max(8, Math.round(innerWidth / 10)), gh = Math.max(8, Math.round(innerHeight / 10));
    if (glowCv.width !== gw || glowCv.height !== gh) { glowCv.width = gw; glowCv.height = gh; }
    needDraw = true;
  }
  function adapt(now, dtMs) {
    if (rsFixed || !GLX || reduced) return;
    ema += (Math.min(dtMs, 100) - ema) * 0.06;
    if (now - adaptAt < 1200) return;
    adaptAt = now;
    if (ema > 26 && rs > 0.26) { rs = Math.max(0.25, rs * 0.82); upBlock = now + 10000; goodRuns = 0; glSize(); }
    else if (ema > 30 && steps > 140) steps = 140;
    else if (ema < 17.4 && rs < rsMax && now > upBlock) { if (++goodRuns >= 3) { goodRuns = 0; rs = Math.min(rsMax, rs * 1.07); glSize(); } }
    else goodRuns = 0;
  }

  /* ---------------------------------------------------------
     Camera: one keyframe per section, the scroll blends between them.
     d: distance (Schwarzschild radii), el: height above the disk, yaw: around it,
     cx/cy: where the hole sits on screen (from the left / from the top),
     sl/sr/sc: darkening behind the text (left, right, centre), sm: flat darkening on phones.
     --------------------------------------------------------- */
  const KEYS = ["d", "el", "yaw", "cx", "cy", "roll", "fl", "sl", "sr", "sc", "sm"];
  const KF_GATE = { d: 70, el: 0.05, yaw: -0.9, cx: 0.5, cy: 0.34, roll: 0, fl: 0.85, sl: 0, sr: 0, sc: 0, sm: 0 };
  const KF_D = [
    { d: 17, el: 0.1, yaw: 0, cx: 0.7, cy: 0.5, roll: -0.12, fl: 1.6, sl: 0.9, sr: 0, sc: 0, sm: 0 },
    { d: 12.5, el: 0.16, yaw: 0.45, cx: 0.8, cy: 0.5, roll: -0.05, fl: 1.6, sl: 0.92, sr: 0, sc: 0, sm: 0 },
    { d: 10.5, el: 0.22, yaw: 1.1, cx: 0.8, cy: 0.5, roll: 0.02, fl: 1.6, sl: 0.92, sr: 0, sc: 0, sm: 0 },
    { d: 9.5, el: 0.42, yaw: 1.6, cx: 0.27, cy: 0.52, roll: 0.12, fl: 1.6, sl: 0, sr: 0.88, sc: 0, sm: 0 },
    { d: 7.4, el: 0.07, yaw: 2.2, cx: 0.5, cy: 1.08, roll: 0, fl: 1.5, sl: 0.2, sr: 0.85, sc: 0, sm: 0 },
    { d: 4.8, el: 0.3, yaw: 2.8, cx: 0.5, cy: 0.42, roll: 0, fl: 1.3, sl: 0, sr: 0, sc: 0.55, sm: 0 },
  ];
  const KF_M = [
    { d: 19, el: 0.12, yaw: 0, cx: 0.5, cy: 0.3, roll: -0.1, fl: 0.95, sl: 0, sr: 0, sc: 0, sm: 0.12 },
    { d: 14, el: 0.18, yaw: 0.45, cx: 0.5, cy: 0.42, roll: -0.04, fl: 1, sl: 0, sr: 0, sc: 0, sm: 0.55 },
    { d: 11.5, el: 0.24, yaw: 1.1, cx: 0.5, cy: 0.45, roll: 0.02, fl: 1, sl: 0, sr: 0, sc: 0, sm: 0.55 },
    { d: 10, el: 0.42, yaw: 1.6, cx: 0.5, cy: 0.3, roll: 0.1, fl: 1, sl: 0, sr: 0, sc: 0, sm: 0.3 },
    { d: 8, el: 0.07, yaw: 2.2, cx: 0.5, cy: 1.04, roll: 0, fl: 0.9, sl: 0, sr: 0, sc: 0, sm: 0.3 },
    { d: 5.2, el: 0.3, yaw: 2.8, cx: 0.5, cy: 0.45, roll: 0, fl: 0.85, sl: 0, sr: 0, sc: 0, sm: 0.5 },
  ];
  const kfs = () => (narrow() ? KF_M : KF_D);
  const SECTION_IDS = [null, "#projects", "#projects", "#app", "#about", "#contact"];
  let anchors = [0, 1, 2, 3, 4, 5];
  function measure() {
    const vh = innerHeight, y = scrollY;
    const maxY = Math.max(0, html.scrollHeight - vh);
    const top = (s) => $(s).getBoundingClientRect().top + y;
    const pr = $("#projects"), pTop = top("#projects");
    anchors = [0, pTop, pTop + Math.max(0, pr.offsetHeight - vh), top("#app"), top("#about"), Math.min(top("#contact"), maxY)];
    for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
  }
  function camAt(y) {
    const KF = kfs();
    let k = 0;
    while (k < anchors.length - 1 && y >= anchors[k + 1]) k++;
    const o = {};
    if (k >= anchors.length - 1) { KEYS.forEach((key) => { o[key] = KF[KF.length - 1][key]; }); return o; }
    const raw = (y - anchors[k]) / (anchors[k + 1] - anchors[k]);
    // inside the pinned projects the camera creeps closer evenly; elsewhere it holds, then moves
    const f = reduced ? (raw < 0.5 ? 0 : 1) : k === 1 ? clamp(raw) : smooth(0.15, 0.85, raw);
    KEYS.forEach((key) => { o[key] = lerp(KF[k][key], KF[k + 1][key], f); });
    return o;
  }
  function mixCam(a, b, f) {
    const o = {};
    KEYS.forEach((key) => { o[key] = lerp(a[key], b[key], f); });
    o.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), f)); // a dolly feels even in log distance
    return o;
  }
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function basis(cam) {
    const ce = Math.cos(cam.el);
    const P = [cam.d * ce * Math.sin(cam.yaw), cam.d * Math.sin(cam.el), cam.d * ce * Math.cos(cam.yaw)];
    const f = norm([-P[0], -P[1], -P[2]]);
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    return { P, f, r, u };
  }
  // world point → viewport pixels, the same maths the shader runs backwards
  function project(B, cam, X) {
    const rel = [X[0] - B.P[0], X[1] - B.P[1], X[2] - B.P[2]];
    const z = dot(rel, B.f);
    if (z < 0.2) return null;
    const ux = (dot(rel, B.r) / z) * cam.fl, uy = (dot(rel, B.u) / z) * cam.fl;
    const c = Math.cos(-cam.roll), s = Math.sin(-cam.roll);
    const H = innerHeight;
    return { x: cam.cx * innerWidth + (c * ux - s * uy) * H, y: cam.cy * H - (s * ux + c * uy) * H, z };
  }
  function holeOf(cam) {
    const s = Math.min(1, (2.598 * Math.sqrt(Math.max(0, 1 - 1 / cam.d))) / cam.d);
    return { x: cam.cx * innerWidth, y: cam.cy * innerHeight, r: Math.tan(Math.asin(s)) * cam.fl * innerHeight };
  }

  const C = Object.assign({}, kfs()[0]);
  let hole = holeOf(C);
  let flight = 1, flare = 0, drawSig = "";
  const waves = [0, 1, 2].map(() => ({ x: 0, y: 0, age: 0, amp: 0 }));
  const waveBuf = new Float32Array(12);
  const t0 = performance.now();
  function render(cam, B, now) {
    if (!GLX || GLX.lost) return;
    const time = reduced ? 14 : ((now - t0) / 1000) % 3000;
    if (reduced) {
      const sig = KEYS.map((k) => cam[k].toFixed(3)).join() + GLX.cv.width;
      if (sig === drawSig && !needDraw) return;
      drawSig = sig;
    }
    needDraw = false;
    const { gl, U } = GLX;
    waves.forEach((w, i) => { waveBuf[i * 4] = w.x; waveBuf[i * 4 + 1] = w.y; waveBuf[i * 4 + 2] = w.age; waveBuf[i * 4 + 3] = w.amp; });
    gl.viewport(0, 0, GLX.cv.width, GLX.cv.height);
    gl.uniform2f(U.uRes, GLX.cv.width, GLX.cv.height);
    gl.uniform2f(U.uCenter, cam.cx, 1 - cam.cy);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uFl, cam.fl);
    gl.uniform1f(U.uRoll, cam.roll);
    gl.uniform1f(U.uFlare, flare);
    gl.uniform1f(U.uSteps, steps);
    gl.uniform1f(U.uEsc, Math.max(24, cam.d + 4));
    gl.uniform3fv(U.uCam, B.P);
    gl.uniform3fv(U.uF, B.f);
    gl.uniform3fv(U.uR, B.r);
    gl.uniform3fv(U.uU, B.u);
    gl.uniform4fv(U.uWaves, waveBuf);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // bloom: a tiny blurred copy, screened on top
    gx.globalCompositeOperation = "copy";
    gx.filter = "blur(2px) contrast(1.6) saturate(1.4)";
    gx.drawImage(GLX.cv, 0, 0, glowCv.width, glowCv.height);
  }

  /* HUD: distance and how slow time runs there */
  const hudEl = $("#hud"), hudR = $("#hudR"), hudT = $("#hudT"), shadeEl = $("#bhShade");
  let hudKey = "", shadeKey = "";
  function hud(cam, y) {
    // on phones the text runs under it, so it stays with the first screen
    hudEl.classList.toggle("is-off", narrow() && y > innerHeight * 0.5);
    const r = cam.d.toFixed(1), t = (1 / Math.sqrt(1 - 1 / cam.d)).toFixed(2);
    if (r + t === hudKey) return;
    hudKey = r + t;
    hudR.textContent = r;
    hudT.textContent = `×${t}`;
  }
  function shade(cam) {
    const v = [cam.sl, cam.sr, cam.sc, cam.sm].map((x) => x.toFixed(2));
    const key = v.join();
    if (key === shadeKey) return;
    shadeKey = key;
    ["--sl", "--sr", "--sc", "--sm"].forEach((n, i) => shadeEl.style.setProperty(n, v[i]));
  }

  /* ---------------------------------------------------------
     Hero: the name, stretched toward the hole, falls in on scroll
     --------------------------------------------------------- */
  const nameEl = $("#heroName");
  $$(".hero__l", nameEl).forEach((l) => {
    l.setAttribute("aria-hidden", "true");
    l.innerHTML = [...l.textContent].map((c) => `<span class="ch"><span class="ch__i">${c}</span></span>`).join("");
  });
  nameEl.setAttribute("aria-label", "Abrorov Shahriyor");
  const CH = $$(".ch", nameEl);
  let CHP = [], rank = [], pullOn = false;
  let heroBoxes = [];
  function nameLayout() {
    nameEl.style.fontSize = "";
    CH.forEach((c) => { c.style.transform = ""; c.style.opacity = ""; });
    pullOn = false;
    const kf = kfs()[0];
    const hx = kf.cx * innerWidth, hy = kf.cy * innerHeight, y = scrollY;
    const pos = CH.map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + y]; });
    // the letter nearest the hole is stretched the most, the farthest one is squeezed
    const dist = pos.map((p) => Math.hypot(p[0] - hx, p[1] - hy));
    const dMin = Math.min(...dist), dMax = Math.max(...dist);
    CH.forEach((c, i) => {
      const near = 1 - (dist[i] - dMin) / Math.max(1, dMax - dMin);
      c.style.setProperty("--w", String(Math.round(30 + 121 * Math.pow(near, 1.3))));
    });
    // stretched letters still have to fit the column
    const avail = nameEl.clientWidth;
    // offsetWidth ignores transforms: letters still flying in from the hole must not count
    const widest = Math.max(...$$(".hero__l", nameEl).map((l) => $$(".ch", l).reduce((s, c) => s + c.offsetWidth, 0)));
    if (widest > avail) nameEl.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(nameEl).fontSize) * avail) / widest)}px`;
    CHP = CH.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + y }; });
    // where the hero's words really are (not the whole column), for the orbit labels to keep clear of
    const pad = (r, w) => ({ l: r.left - 10, r: r.left + (w ?? r.width) + 10, t: r.top + y - 8, b: r.bottom + y + 8 });
    const rg = document.createRange();
    heroBoxes = $$(".hero__l", nameEl).map((l) => pad(l.getBoundingClientRect(), $$(".ch", l).reduce((s, c) => s + c.offsetWidth, 0)));
    $$(".hero__sub > *").forEach((el) => {
      if (el.classList.contains("ctas")) [...el.children].forEach((b) => heroBoxes.push(pad(b.getBoundingClientRect())));
      else { rg.selectNodeContents(el); heroBoxes.push(pad(rg.getBoundingClientRect())); }
    });
    const order = CHP.map((p, i) => [Math.hypot(p.x - hx, p.y - hy), i]).sort((a, b) => a[0] - b[0]);
    rank = new Array(CH.length);
    order.forEach(([, i], k) => { rank[i] = k / Math.max(1, CH.length - 1); });
  }
  function namePull(y) {
    if (reduced || !CHP.length) return;
    const hp = clamp(y / (innerHeight * 0.75));
    if (hp <= 0) {
      if (pullOn) { CH.forEach((c) => { c.style.transform = ""; c.style.opacity = ""; }); pullOn = false; }
      return;
    }
    pullOn = true;
    CH.forEach((c, i) => {
      const e = clamp((hp - rank[i] * 0.35) / 0.55);
      if (e <= 0) { if (c.style.transform) { c.style.transform = ""; c.style.opacity = ""; } return; }
      const k = e * e;
      const dx = hole.x - CHP[i].x, dy = hole.y - (CHP[i].y - y), a = Math.atan2(dy, dx);
      c.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px) rotate(${a.toFixed(3)}rad) scale(${(1 + 1.8 * k).toFixed(3)},${Math.max(0.04, 1 - 0.92 * k).toFixed(3)}) rotate(${(-a).toFixed(3)}rad)`;
      c.style.opacity = (1 - smooth(0.55, 0.95, k)).toFixed(3);
    });
  }

  /* hero: the first projects circle the hole */
  const orbitsEl = $("#orbits");
  let ORB = [];
  function buildOrbits() {
    const list = K.projects().slice(0, 4);
    orbitsEl.innerHTML = list.map((p, i) => `<a class="orb" href="#projects" data-i="${i}"><i class="orb__dot" aria-hidden="true"></i><span class="orb__tag"><b>${esc(p.title)}</b><span>${esc(p.lang || "")}</span></span></a>`).join("");
    const R = [4.4, 5.7, 7.1, 8.7], INC = [0.5, -0.85, 1.2, -0.3], NODE = [0.2, 1.5, 2.7, 4.1], PH = [0.4, 2.3, 4.4, 1.2];
    ORB = $$(".orb", orbitsEl).map((el, i) => ({ el, r: R[i], inc: INC[i], node: NODE[i], ph: PH[i], key: "" }));
  }
  function orbitsFrame(t, cam, B, y) {
    if (!ORB.length) return;
    const vis = started ? 1 - smooth(0, 0.5, y / innerHeight) : 0;
    if (vis <= 0.01) { if (orbitsEl.style.visibility !== "hidden") orbitsEl.style.visibility = "hidden"; return; }
    orbitsEl.style.visibility = "";
    orbitsEl.style.opacity = vis.toFixed(3);
    const sm = narrow() ? 0.62 : 1;
    const placed = [];
    ORB.map((o) => {
      const r = o.r * sm, ph = o.ph + (reduced ? 0 : t * 1.4 * Math.pow(r, -1.5));
      const x0 = r * Math.cos(ph), z0 = r * Math.sin(ph);
      const yy = -z0 * Math.sin(o.inc), zz = z0 * Math.cos(o.inc);
      const X = [x0 * Math.cos(o.node) + zz * Math.sin(o.node), yy, -x0 * Math.sin(o.node) + zz * Math.cos(o.node)];
      return { o, s: project(B, cam, X) };
    }).sort((a, b) => (a.s ? a.s.z : 1e9) - (b.s ? b.s.z : 1e9)).forEach(({ o, s }) => {
      if (!s) { o.el.style.opacity = "0"; return; }
      const behind = s.z > cam.d;
      const sc = clamp(cam.d / s.z, 0.72, 1.25);
      const left = s.x > innerWidth - (narrow() ? 150 : 260);
      // the label's box on the page; a label that would cover a nearer one or the hero text steps back
      if (!o.w) { const tag = o.el.querySelector(".orb__tag"); o.w = tag.offsetWidth; o.h = tag.offsetHeight; }
      const w = (o.w + 24) * sc, h = o.h * sc;
      const box = { l: left ? s.x - w : s.x - 10, r: left ? s.x + 10 : s.x + w, t: s.y + y - h / 2, b: s.y + y + h / 2 };
      const hits = (q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t;
      const crowded = placed.some(hits) || heroBoxes.some(hits);
      const hidden = crowded || (behind && Math.hypot(s.x - hole.x, s.y - hole.y) < hole.r * 1.08);
      if (!hidden) placed.push(box);
      o.el.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y + y).toFixed(1)}px) scale(${sc.toFixed(3)})`;
      o.el.style.opacity = hidden ? "0.1" : behind ? "0.75" : "1";
      o.el.style.zIndex = behind ? "0" : "1";
      o.el.classList.toggle("is-left", left);
    });
  }

  /* ---------------------------------------------------------
     Projects: one at a time, each falls into the hole
     --------------------------------------------------------- */
  const stage = $("#fallStage"), fallIndex = $("#fallIndex");
  let PJ = [], N = 0, CARDS = [], fallST = null, fCur = 0, fTarget = 0, fallIdx = -1;
  function projectList() {
    const n = K.repoCount();
    const gh = (K.links.github || "").replace(/^https?:\/\//, "");
    return K.projects().concat([{ more: true, title: K.t("projects.all"), lang: "GitHub", desc: n ? `${repos(n, true)} · ${gh}` : gh, demo: "", code: K.links.github, preview: "", updated: "" }]);
  }
  function linksHTML(p) {
    if (p.more) return `<a href="${esc(p.code)}" target="_blank" rel="noopener">GitHub</a>`;
    return (p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener">${esc(K.t("projects.demo"))}</a>` : "") + `<a href="${esc(p.code)}" target="_blank" rel="noopener">${esc(K.t("projects.code"))}</a>`;
  }
  function cardHTML(p, i) {
    const gh = (K.links.github || "").replace(/^https?:\/\//, "");
    const media = p.more
      ? `<a class="card__media" href="${esc(p.code)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><span class="card__gh"><b>${K.repoCount() || "GitHub"}</b><span>${esc(gh)}</span></span></a>`
      : `<a class="card__media" href="${esc(p.demo || p.code)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${esc(p.preview)}" alt="" loading="lazy" decoding="async"></a>`;
    return `<article class="card" data-i="${i}">${media}<div class="card__body"><div class="card__top"><h3 class="card__title">${esc(p.title)}</h3><span class="card__no">${i + 1} / ${N}</span></div>${p.lang ? `<span class="card__lang">${esc(p.lang)}</span>` : ""}<p class="card__desc">${esc(p.desc || "")}</p><div class="card__foot"><div class="card__links">${linksHTML(p)}</div><span class="card__meta">${p.updated ? esc(`${K.t("projects.updated")} ${p.updated}`) : ""}</span></div></div></article>`;
  }
  function buildFall() {
    PJ = projectList();
    N = PJ.length;
    stage.innerHTML = PJ.map(cardHTML).join("");
    fallIndex.innerHTML = PJ.map((p, i) => `<li><button type="button" data-i="${i}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(p.title)}</button></li>`).join("");
    CARDS = $$(".card", stage).map((el) => ({ el, bx: 0, by: 0, last: 0, tf: null, op: null, fl: null, st: "" }));
  }
  function fallText() {
    PJ = projectList();
    CARDS.forEach((c, i) => {
      const p = PJ[i];
      $(".card__title", c.el).textContent = p.title;
      $(".card__desc", c.el).textContent = p.desc || "";
      $(".card__links", c.el).innerHTML = linksHTML(p);
      $(".card__meta", c.el).textContent = p.updated ? `${K.t("projects.updated")} ${p.updated}` : "";
    });
    $$("button", fallIndex).forEach((b, i) => { b.lastChild.textContent = PJ[i].title; });
  }
  function fallLayout() {
    CARDS.forEach((c) => { c.bx = c.el.offsetLeft + c.el.offsetWidth / 2; c.by = c.el.offsetTop + c.el.offsetHeight / 2; });
  }
  function fallClear() {
    CARDS.forEach((c) => {
      ["transform", "opacity", "filter", "visibility", "pointerEvents"].forEach((p) => { c.el.style[p] = ""; });
      c.el.classList.remove("is-falling");
      c.tf = c.op = c.fl = null; c.st = "";
    });
  }
  function fallFrame(dt) {
    if (!fallST || !N) return;
    fCur += (fTarget - fCur) * Math.min(1, dt * 9);
    if (Math.abs(fTarget - fCur) < 0.0005) fCur = fTarget;
    const sr = stage.getBoundingClientRect();
    const W = innerWidth, H = innerHeight;
    CARDS.forEach((c, i) => {
      const s = fCur - i, el = c.el;
      let st = "rest", tf = "", op = 1, fl = "";
      if (s <= -1 || s >= 1) st = "gone";
      else if (s < -0.001) {
        st = "enter";
        const eo = 1 - Math.pow(-s, 3);
        tf = `translate(${(-(1 - eo) * W * 0.12).toFixed(1)}px,${((1 - eo) * H * 0.45).toFixed(1)}px) rotate(${(-(1 - eo) * 12).toFixed(2)}deg) scale(${(0.82 + 0.18 * eo).toFixed(3)})`;
        op = clamp(eo * 1.4);
      } else if (s > 0.001) {
        st = "fall";
        const cx = sr.left + c.bx, cy = sr.top + c.by;
        const R0 = Math.hypot(cx - hole.x, cy - hole.y), th0 = Math.atan2(cy - hole.y, cx - hole.x);
        const k = Math.pow(s, 1.6);
        const R = R0 * (1 - k), th = th0 + 1.7 * k;
        const px = hole.x + R * Math.cos(th), py = hole.y + R * Math.sin(th);
        const a = Math.atan2(hole.y - py, hole.x - px);
        const shrink = 1 - 0.6 * k;
        tf = `translate(${(px - cx).toFixed(1)}px,${(py - cy).toFixed(1)}px) rotate(${a.toFixed(3)}rad) scale(${((1 + 2.2 * k * k) * shrink).toFixed(3)},${(Math.max(0.03, 1 - 0.93 * k) * shrink).toFixed(3)}) rotate(${(-a + (th - th0) * 0.55).toFixed(3)}rad)`;
        op = 1 - smooth(0.72, 0.97, s);
        fl = `brightness(${(1 + 1.3 * k).toFixed(2)}) saturate(${(1 + k).toFixed(2)})`;
      }
      if (st !== c.st) {
        el.style.visibility = st === "gone" ? "hidden" : "";
        el.style.pointerEvents = st === "rest" ? "" : "none";
        el.classList.toggle("is-falling", st === "fall");
        c.st = st;
      }
      if (st !== "gone") {
        if (tf !== c.tf) { el.style.transform = tf; c.tf = tf; }
        const o = op.toFixed(3);
        if (o !== c.op) { el.style.opacity = o; c.op = o; }
        if (fl !== c.fl) { el.style.filter = fl; c.fl = fl; }
      }
      // forward only: the pull starts, then it crosses the horizon
      if (started && s > c.last) {
        if (c.last < 0.05 && s >= 0.05 && s < 0.5) SFX.play("g-pull");
        if (c.last < 0.9 && s >= 0.9 && s < 1) { flare = Math.max(flare, 1); SFX.play("g-gulp"); }
      }
      c.last = s;
    });
    const idx = clamp(Math.round(fCur), 0, N - 1);
    if (idx !== fallIdx) {
      fallIdx = idx;
      $$("button", fallIndex).forEach((b, i) => { b.classList.toggle("is-on", i === idx); if (i === idx) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    }
  }
  let lenis = null;
  function scrollToY(y, dur, immediate) {
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: dur, force: true });
    else window.scrollTo({ top: y, behavior: immediate || reduced ? "auto" : "smooth" });
  }
  const yForT = (t) => fallST.start + (t / Math.max(1, N - 1)) * (fallST.end - fallST.start);
  function goFall(i) {
    i = clamp(i, 0, N - 1);
    if (fallST) { scrollToY(yForT(i), 1.6); return; }
    const card = CARDS[i] && CARDS[i].el;
    if (card) scrollToY(card.getBoundingClientRect().top + scrollY - $("#nav").offsetHeight - 16, 1.2);
  }
  fallIndex.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) goFall(+b.dataset.i); });

  /* ---------------------------------------------------------
     Kanatabi: kana on orbit around the phone
     --------------------------------------------------------- */
  const KANA = [["あ", "a"], ["か", "ka"], ["さ", "sa"], ["た", "ta"], ["な", "na"], ["は", "ha"], ["ま", "ma"], ["や", "ya"], ["ら", "ra"], ["わ", "wa"], ["ん", "n"], ["カ", "ka"], ["ナ", "na"], ["タ", "ta"], ["ビ", "bi"], ["ロ", "ro"]];
  const ring = $("#ring"), sys = $(".app__sys");
  ring.innerHTML = KANA.map(([k]) => `<span>${k}</span>`).join("");
  const ringEls = $$("span", ring);
  let ringA = 0, ringBoost = 0, ringVisible = false, ringTilt = -0.2, ringTiltT = -0.2, ringDrawn = false, kanaIdx = 0;
  function ringFrame(dt) {
    if (!ringVisible || (reduced && ringDrawn)) return;
    ringDrawn = true;
    ringBoost *= Math.exp(-dt * 1.5);
    if (!reduced) ringA += dt * (0.26 + ringBoost);
    ringTilt += (ringTiltT - ringTilt) * Math.min(1, dt * 3);
    const W = sys.clientWidth;
    const Rx = Math.min(W * 0.47, 330), Ry = Rx * 0.3;
    const ct = Math.cos(ringTilt), st = Math.sin(ringTilt);
    ringEls.forEach((el, i) => {
      const a = ringA + (i * TAU) / ringEls.length;
      const x0 = Rx * Math.cos(a), y0 = Ry * Math.sin(a);
      const z = Math.sin(a);
      const q = (z + 1) / 2;
      el.style.transform = `translate(-50%,-50%) translate(${(x0 * ct - y0 * st).toFixed(1)}px,${(x0 * st + y0 * ct).toFixed(1)}px) scale(${(0.6 + 0.55 * q).toFixed(3)})`;
      el.style.opacity = (0.25 + 0.75 * q).toFixed(2);
      el.style.zIndex = z > 0 ? "3" : "1";
    });
  }
  function nextKana() {
    if (!ringVisible || document.hidden) return;
    kanaIdx = (kanaIdx + 1) % KANA.length;
    const [k, r] = KANA[kanaIdx];
    const pool = KANA.map((x) => x[1]).filter((x) => x !== r);
    const opts = [r];
    while (opts.length < 4) { const c = pickOne(pool); if (!opts.includes(c)) opts.push(c); }
    opts.sort(() => Math.random() - 0.5);
    const apply = () => {
      $("#flashKana").textContent = k;
      $("#flashRomaji").textContent = r;
      $("#flashOpts").innerHTML = opts.map((o) => `<span class="${o === r ? "is-right" : ""}">${o}</span>`).join("");
      $(".phone__bar i").style.width = `${20 + ((kanaIdx * 37) % 75)}%`;
      setTimeout(() => { const ok = $("#flashOpts .is-right"); if (ok) ok.classList.add("is-show"); SFX.play("g-ding"); }, 900);
    };
    // the kana that is on screen is pulled from the ring for a moment
    const el = ringEls[kanaIdx];
    if (el && !reduced) el.animate([{ filter: "brightness(1)" }, { filter: "brightness(2.4)" }, { filter: "brightness(1)" }], { duration: 700 });
    if (hasGSAP && !reduced) {
      gsap.timeline()
        .to("#flash", { rotateX: 90, duration: 0.2, ease: "power2.in", onComplete: apply })
        .to("#flash", { rotateX: 0, duration: 0.45, ease: "back.out(2)" });
    } else apply();
  }
  setInterval(nextKana, 2800);
  if (fine && !reduced) {
    sys.addEventListener("pointermove", (e) => {
      const r = sys.getBoundingClientRect();
      ringTiltT = -0.2 + ((e.clientY - r.top) / r.height - 0.5) * 0.5;
    });
    sys.addEventListener("pointerenter", () => { ringBoost = 1.4; });
    sys.addEventListener("pointerleave", () => { ringTiltT = -0.2; });
  }

  /* ---------------------------------------------------------
     About: the photo seen through a lens — light bends around the pointer
     --------------------------------------------------------- */
  const LENS_FS = (P) => `precision ${P} float;
uniform sampler2D uTex;
uniform vec2 uRes, uM, uCover;
uniform float uRe;
vec3 samp(vec2 p){ vec2 uv = .5 + (p/uRes - .5)*uCover; return texture2D(uTex, clamp(uv, .001, .999)).rgb; }
void main(){
  vec2 p = gl_FragCoord.xy, d = p - uM;
  float r = max(length(d), .001), re = uRe;
  vec3 c;
  if (re < .5) c = samp(p);
  else {
    float k = re*re/(r*r);
    c = vec3(samp(uM + d*(1. - k*1.04)).r, samp(uM + d*(1. - k)).g, samp(uM + d*(1. - k*.96)).b);
    float sh = smoothstep(re*.5, re*.56, r);
    c *= sh;
    c += vec3(1., .62, .28)*exp(-pow((r - re)/(re*.07 + 1.), 2.))*.5*sh;
    c += vec3(1., .85, .6)*exp(-pow((r - re*.56)/(re*.04 + 1.), 2.))*.8;
  }
  gl_FragColor = vec4(c, 1.);
}`;
  const Lens = (() => {
    const fig = $("#lens"), cv = $("#lensCv");
    let gl = null, U = null, ready = false, inited = false, img = null;
    const m = { x: 0.5, y: 0.8 }, mt = { x: 0.5, y: 0.8 };
    let re = 0, reT = 0, hover = false, touchAt = 0, visible = false;
    function size() {
      if (!ready) return;
      const r = fig.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1);
      cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d));
    }
    function init() {
      if (inited) return;
      inited = true;
      try { gl = cv.getContext("webgl", { alpha: false, antialias: false }); } catch (e) { gl = null; }
      if (!gl) return;
      const prog = makeProgram(gl, LENS_FS(precisionOf(gl)));
      if (!prog) return;
      U = prog.U;
      img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        ready = true;
        fig.classList.add("is-live");
        size();
      };
      img.src = $("#lensImg").getAttribute("src");
    }
    function point(e) {
      const r = fig.getBoundingClientRect();
      mt.x = clamp((e.clientX - r.left) / r.width); mt.y = clamp((e.clientY - r.top) / r.height);
    }
    if (fine) {
      fig.addEventListener("pointerenter", (e) => { hover = true; point(e); SFX.play("g-blip"); });
      fig.addEventListener("pointermove", point);
      fig.addEventListener("pointerleave", () => { hover = false; });
    } else {
      fig.addEventListener("pointerdown", (e) => { point(e); touchAt = performance.now(); });
      fig.addEventListener("pointermove", (e) => { point(e); touchAt = performance.now(); });
    }
    function frame(dt, now) {
      if (!ready || !visible) return;
      const active = hover || now - touchAt < 2500;
      if (active) reT = 0.17;
      else if (reduced) reT = 0;
      else {
        // on its own the lens drifts along the lower part of the photo
        const t = now / 1000;
        mt.x = 0.5 + 0.32 * Math.sin(t * 0.31);
        mt.y = 0.8 + 0.1 * Math.cos(t * 0.23);
        reT = 0.075;
      }
      const k = reduced ? 1 : Math.min(1, dt * (active ? 9 : 2));
      m.x += (mt.x - m.x) * k; m.y += (mt.y - m.y) * k;
      re += (reT - re) * Math.min(1, dt * 5);
      const W = cv.width, H = cv.height;
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform2f(U.uM, m.x * W, (1 - m.y) * H);
      gl.uniform2f(U.uCover, W / (img.naturalWidth * s), H / (img.naturalHeight * s));
      gl.uniform1f(U.uRe, re * Math.min(W, H));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { init, size, frame, setVisible: (v) => { visible = v; } };
  })();
  if (!fine) $(".lens__cap").setAttribute("data-i18n", "g.lensHintTouch");

  /* ---------------------------------------------------------
     Contact: typing feeds the disk; a sent message is swallowed
     --------------------------------------------------------- */
  const form = $("#msgForm");
  let lastMsg = "";
  form.addEventListener("input", () => { flare = Math.min(1.4, flare + 0.12); SFX.play("g-type"); });
  // capture phase: runs before the form handler resets the fields
  form.addEventListener("submit", () => { lastMsg = (form.elements.message.value || "").trim(); }, true);
  function swallow() {
    if (reduced || !hasGSAP || !lastMsg) return;
    const ta = form.elements.message.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "spag";
    el.setAttribute("aria-hidden", "true");
    el.textContent = lastMsg.length > 48 ? `${lastMsg.slice(0, 46)}…` : lastMsg;
    body.appendChild(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const x0 = ta.left + Math.min(ta.width / 2, w / 2 + 16), y0 = ta.top + ta.height / 2;
    const o = { p: 0 };
    let gulped = false;
    SFX.play("g-swallow");
    gsap.to(o, {
      p: 1, duration: 1.8, ease: "power2.in",
      onUpdate: () => {
        const R0 = Math.hypot(x0 - hole.x, y0 - hole.y), th0 = Math.atan2(y0 - hole.y, x0 - hole.x);
        const k = o.p, R = R0 * (1 - k), th = th0 + 2.4 * k;
        const x = hole.x + R * Math.cos(th), y = hole.y + R * Math.sin(th);
        const a = Math.atan2(hole.y - y, hole.x - x);
        el.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px) rotate(${a.toFixed(3)}rad) scale(${(1 + 2.5 * k * k).toFixed(3)},${Math.max(0.04, 1 - 0.95 * k).toFixed(3)})`;
        el.style.opacity = (1 - smooth(0.8, 1, k)).toFixed(3);
        if (!gulped && k > 0.9) { gulped = true; flare = Math.max(flare, 1.4); SFX.play("g-gulp"); }
      },
      onComplete: () => el.remove(),
    });
  }

  /* ---------------------------------------------------------
     Pointer: cursor with its own little disk, magnetic buttons, waves on click
     --------------------------------------------------------- */
  const cursor = $("#cursor");
  const useCursor = fine && !reduced;
  if (useCursor) html.classList.add("fx");
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, cx: -100, cy: -100, px: -100, py: -100 };
  addEventListener("pointermove", (e) => {
    ptr.cx = e.clientX; ptr.cy = e.clientY;
    ptr.tx = (e.clientX / innerWidth - 0.5) * 2; ptr.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
  if (useCursor) {
    document.addEventListener("pointerover", (e) => { cursor.classList.toggle("is-hover", !!e.target.closest("a, button, label, .lens, .app__sys")); });
    document.documentElement.addEventListener("pointerleave", () => { cursor.style.opacity = "0"; });
    document.documentElement.addEventListener("pointerenter", () => { cursor.style.opacity = ""; });
    $$("[data-magnet]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${((e.clientX - (r.left + r.width / 2)) * 0.28).toFixed(1)}px ${((e.clientY - (r.top + r.height / 2)) * 0.38).toFixed(1)}px`;
      });
      el.addEventListener("pointerleave", () => { el.style.translate = "0px 0px"; });
    });
  }
  function cursorFrame(dt) {
    if (!useCursor) return;
    const k = Math.min(1, dt * 24);
    ptr.px += (ptr.cx - ptr.px) * k; ptr.py += (ptr.cy - ptr.py) * k;
    cursor.style.transform = `translate(${ptr.px.toFixed(1)}px,${ptr.py.toFixed(1)}px)`;
  }
  // a hover makes a small blip on the things that lead somewhere
  let blipEl = null;
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest(".orb, .fall__index button, .card__links a, .nav__links a, .socials a");
    if (t && t !== blipEl && started) SFX.play("g-blip");
    blipEl = t;
  });

  const ripples = document.createElement("div");
  ripples.className = "ripples";
  ripples.setAttribute("aria-hidden", "true");
  body.appendChild(ripples);
  let waveN = 0;
  function gwave(x, y) {
    const H = innerHeight;
    const w = waves[waveN++ % waves.length];
    w.x = x / H; w.y = (H - y) / H; w.age = 0; w.amp = 1;
    if (reduced) return;
    // a gravitational wave stretches one way while it squeezes the other
    const el = document.createElement("i");
    el.className = "ripple";
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    ripples.appendChild(el);
    el.animate([
      { transform: "scale(.2,.2)", opacity: 0.9 },
      { transform: "scale(1.5,.9)", opacity: 0.7, offset: 0.3 },
      { transform: "scale(2.2,2.8)", opacity: 0.4, offset: 0.65 },
      { transform: "scale(3.6,3)", opacity: 0 },
    ], { duration: 1100, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => el.remove();
  }
  document.addEventListener("pointerdown", (e) => {
    if (body.classList.contains("is-gate") || e.button !== 0) return;
    if (e.target.closest(".sw, .sw-hint, input, textarea, label, a, button, .lens, .langs")) return;
    gwave(e.clientX, e.clientY);
    SFX.play("g-chirp");
  });

  /* ---------------------------------------------------------
     Language and data
     --------------------------------------------------------- */
  let started = false;
  buildOrbits();
  buildFall();
  if (narrow() || reduced || !hasGSAP) $(".fall__hint").setAttribute("data-i18n", "g.fallHintTouch");
  // a big centred title must not break "что-то" at the hyphen
  function keepHyphens(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) if (/\S-\S/.test(walk.currentNode.nodeValue)) nodes.push(walk.currentNode);
    nodes.forEach((n) => {
      const span = document.createElement("span");
      span.innerHTML = esc(n.nodeValue).replace(/(\S+-\S+)/g, '<span class="nobr">$1</span>');
      n.replaceWith(...span.childNodes);
    });
  }
  K.onLang(() => {
    keepHyphens($("#contactTitle"));
    nameLayout();
    fallText();
    const n = K.repoCount(), rl = $("#repoLine");
    if (rl && n) rl.textContent = repos(n, false);
    if (hasGSAP) ScrollTrigger.refresh();
    measure();
  });
  K.start();
  K.bindForm(form, (key, kind, mail) => {
    const st = $("#msgStatus");
    st.className = "msg__status" + (kind === "err" ? " is-err" : kind === "ok" ? " is-ok" : "");
    st.textContent = key ? K.t(key) : "";
    if (mail) {
      const a = document.createElement("a");
      a.href = `mailto:${K.links.email}`; a.textContent = K.links.email;
      st.append(" ", a);
    }
    if (kind === "ok") swallow();
  });

  /* ---------------------------------------------------------
     Nav: the current section, and out of the way on the way down
     --------------------------------------------------------- */
  const nav = $("#nav"), navLinks = $$(".nav__links a");
  let navSec = -1, lastY = 0;
  function navFrame(y) {
    const probe = y + innerHeight * 0.45;
    let k = 0;
    while (k < anchors.length - 1 && probe >= anchors[k + 1]) k++;
    const id = SECTION_IDS[k];
    if (k !== navSec) {
      navSec = k;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === id));
    }
    if (Math.abs(y - lastY) > 2) {
      nav.classList.toggle("is-hidden", y > 300 && y > lastY && !body.classList.contains("is-gate"));
      lastY = y;
    }
  }

  /* ---------------------------------------------------------
     One loop for everything that moves every frame
     --------------------------------------------------------- */
  let lastT = performance.now(), tick = 0;
  function frame(now) {
    const dtMs = now - lastT;
    const dt = Math.min(0.05, dtMs / 1000);
    lastT = now;
    tick++;
    const y = scrollY;
    if (tick % 45 === 0) measure();
    adapt(now, dtMs);

    const T = camAt(y);
    if (!reduced) {
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 2.5);
      ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 2.5);
      T.yaw += ptr.x * 0.06 + ((now - t0) / 1000) * 0.008;
      T.el += ptr.y * 0.025;
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3);
    KEYS.forEach((key) => { C[key] += (T[key] - C[key]) * k; });
    const cam = flight >= 1 ? C : mixCam(KF_GATE, C, flight);
    flare *= Math.exp(-dt * 2.2);
    waves.forEach((w) => { if (w.amp > 0) { w.age += dt; if (w.age > 3) w.amp = 0; } });
    hole = holeOf(cam);
    const B = basis(cam);
    render(cam, B, now);
    hud(cam, y);
    shade(cam);
    navFrame(y);
    namePull(y);
    orbitsFrame((now - t0) / 1000, cam, B, y);
    fallFrame(dt);
    ringFrame(dt);
    Lens.frame(dt, now);
    cursorFrame(dt);
    audioDepth(cam.d);
  }

  function onResize() {
    glSize();
    measure();
    nameLayout();
    ORB.forEach((o) => { o.w = 0; });
    fallLayout();
    Lens.size();
  }
  glSize();
  measure();
  nameLayout();

  const watch = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.target === sys) ringVisible = en.isIntersecting;
    if (en.target.id === "lens") { if (en.isIntersecting) Lens.init(); }
  }), { rootMargin: "600px 0px" });
  watch.observe(sys); watch.observe($("#lens"));
  new IntersectionObserver((es) => es.forEach((en) => Lens.setVisible(en.isIntersecting))).observe($("#lens"));

  /* ---------------------------------------------------------
     No GSAP: show everything as it is
     --------------------------------------------------------- */
  if (!hasGSAP) {
    $("#gate").remove();
    body.classList.remove("is-gate");
    started = true;
    addEventListener("resize", onResize);
    const loop = (t) => { frame(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------
     Smooth scroll
     --------------------------------------------------------- */
  if (typeof window.Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  gsap.ticker.add(() => frame(performance.now()));
  document.addEventListener("sha:modal", (e) => { if (lenis) (e.detail ? lenis.stop() : lenis.start()); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute("href");
    if (a.classList.contains("orb")) { e.preventDefault(); goFall(+a.dataset.i); return; }
    const target = id === "#top" ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (id === "#contact") SFX.play("g-pull");
    const y = target === 0 ? 0 : target.getBoundingClientRect().top + scrollY;
    scrollToY(Math.max(0, y), id === "#contact" ? 2.2 : 1.4);
  });

  /* ---------------------------------------------------------
     Scroll scenes
     --------------------------------------------------------- */
  function initScroll() {
    const mm = gsap.matchMedia();
    // wide screens: the section holds still and the scroll drops the projects in one by one
    mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      body.classList.add("is-pinfall");
      fallLayout();
      fallST = ScrollTrigger.create({
        trigger: ".fall", start: "top top", end: () => `+=${(N - 1) * innerHeight * 0.75}`,
        pin: ".fall__pin", anticipatePin: 1,
        onUpdate: (s) => { fTarget = s.progress * (N - 1); },
        onRefresh: fallLayout,
      });
      return () => { fallST = null; body.classList.remove("is-pinfall"); fallClear(); };
    });
    // phones: cards are a list; each one stretches toward the hole as it leaves
    mm.add("(max-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      CARDS.forEach((c) => {
        gsap.to(c.el, { rotate: -5, xPercent: 8, scaleY: 0.86, opacity: 0.2, transformOrigin: "100% 0%", ease: "power2.in", scrollTrigger: { trigger: c.el, start: "top 22%", end: "bottom top", scrub: true } });
      });
    });
    let snapT = 0;
    const snap = () => {
      clearTimeout(snapT);
      snapT = setTimeout(() => {
        if (!fallST) return;
        const y = scrollY;
        if (y <= fallST.start + 2 || y >= fallST.end - 2) return;
        const ty = yForT(Math.round(((y - fallST.start) / (fallST.end - fallST.start)) * (N - 1)));
        if (Math.abs(ty - y) > 3) scrollToY(ty, 0.6);
      }, 220);
    };
    if (lenis) lenis.on("scroll", snap); else addEventListener("scroll", snap, { passive: true });

    if (!reduced) {
      // hero: the lines under the name drift up as the name falls in
      gsap.to(".hero__sub", { y: -70, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "60% top", scrub: true } });
      // titles are stretched by the same tide as they come up
      $$(".sec-title").forEach((el) => gsap.fromTo(el, { "--tw": 30 }, { "--tw": 151, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 55%", scrub: true } }));
      gsap.from(".fall__hint, .fall__index li", { y: 20, opacity: 0, duration: 0.7, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: ".fall", start: "top 70%", once: true } });

      gsap.from(".phone", { y: 90, rotate: -8, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".app", start: "top 70%", once: true } });
      gsap.from(".app__text > *", { x: 50, opacity: 0, duration: 0.9, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".app", start: "top 70%", once: true } });
      gsap.from(".ring", { scale: 0.4, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".app", start: "top 70%", once: true, onEnter: () => { ringBoost = 3; } } });

      gsap.fromTo(".lens", { clipPath: "circle(0% at 60% 70%)" }, { clipPath: "circle(101% at 50% 50%)", ease: "none", scrollTrigger: { trigger: ".about", start: "top 85%", end: "top 20%", scrub: true } });
      gsap.from(".about__text > *", { y: 40, opacity: 0, duration: 0.9, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: ".about__text", start: "top 80%", once: true } });

      gsap.fromTo(".contact__title", { "--tw": 25 }, { "--tw": 140, ease: "none", scrollTrigger: { trigger: ".contact", start: "top 90%", end: "top 30%", scrub: true } });
      gsap.from(".contact__grid > .panel", { y: 70, opacity: 0, duration: 1, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: ".contact__grid", start: "top 88%", once: true } });
      gsap.from(".socials li", { y: 16, opacity: 0, duration: 0.5, stagger: 0.06, ease: "back.out(2)", scrollTrigger: { trigger: ".socials", start: "top 95%", once: true } });
      gsap.from(".beyond", { y: 40, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".beyond", start: "top 95%", once: true } });
    }
    ScrollTrigger.addEventListener("refresh", () => { measure(); fallLayout(); });
    measure();
  }

  /* ---------------------------------------------------------
     First screen: the name comes out of the disk
     --------------------------------------------------------- */
  function intro() {
    started = true;
    if (reduced) return;
    const inner = $$(".ch__i", nameEl);
    const d = inner.map((el) => { const r = el.getBoundingClientRect(); return [hole.x - (r.left + r.width / 2), hole.y - (r.top + r.height / 2)]; });
    gsap.from(inner, {
      x: (i) => d[i][0], y: (i) => d[i][1], scaleX: 2.6, scaleY: 0.12, opacity: 0,
      duration: 1.5, delay: (i) => 0.1 + rank[i] * 0.5, ease: "expo.out",
    });
    gsap.from(".hero__sub > *", { y: 30, opacity: 0, duration: 0.9, stagger: 0.1, delay: 0.7, ease: "expo.out" });
    gsap.from(".hud", { opacity: 0, duration: 0.8, delay: 1 });
    gsap.from(".nav", { opacity: 0, duration: 0.8, delay: 0.3 });
  }

  /* ---------------------------------------------------------
     Gate: the first click flies the camera in and unlocks sound
     --------------------------------------------------------- */
  function gate() {
    const el = $("#gate");
    const done = () => {
      if (el.isConnected) el.remove();
      body.classList.remove("is-gate");
      if (lenis) lenis.start();
      initScroll();
      intro();
      ScrollTrigger.refresh();
    };
    if (!el || session.get("bhIn")) { flight = 1; return done(); }
    if (lenis) lenis.stop();
    flight = 0;
    let opened = false;
    const open = (withSound) => {
      if (opened) return;
      opened = true;
      session.set("bhIn", "1");
      if (withSound !== undefined) SFX.setEnabled(withSound);
      setTimeout(() => SFX.play("g-enter"), 30);
      if (reduced) { flight = 1; gsap.to(el, { opacity: 0, duration: 0.3, onComplete: done }); return; }
      const kids = $$(".gate > *");
      const dy = kids.map((k) => { const r = k.getBoundingClientRect(); return hole.y - (r.top + r.height / 2); });
      const fo = { v: 0 };
      gsap.timeline()
        .to(kids, { y: (i) => dy[i], scaleX: 0.15, scaleY: 0.05, opacity: 0, duration: 0.8, stagger: 0.06, ease: "power3.in" }, 0)
        .to(fo, { v: 1, duration: 2.8, ease: "power2.inOut", onUpdate: () => { flight = fo.v; } }, 0.2)
        .add(done, 1.7);
    };
    if (SFX.supported) {
      el.classList.add("has-gate");
      el.removeAttribute("aria-hidden");
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", "Abrorov Shahriyor");
      gsap.from(".gate > *", { y: 24, opacity: 0, duration: 0.9, stagger: 0.1, delay: 0.2, ease: "expo.out" });
      $("#gateGo").addEventListener("click", (e) => { e.stopPropagation(); open(true); });
      $("#gateMute").addEventListener("click", (e) => { e.stopPropagation(); open(false); });
      $("#gateGo").focus({ preventScroll: true });
    } else setTimeout(() => open(), 1400);
    el.addEventListener("click", () => open());
    addEventListener("keydown", function onKey(e) {
      if (opened) return removeEventListener("keydown", onKey);
      if (e.key === "Escape") { e.preventDefault(); open(false); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(true); }
    });
  }

  addEventListener("resize", onResize);
  gate();
  addEventListener("load", () => { ScrollTrigger.refresh(); onResize(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { nameLayout(); ScrollTrigger.refresh(); });
})();
