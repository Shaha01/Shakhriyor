/* ==========================================================
   Dots engine (WebGL 1). One set of N dots flies between shapes; all motion is
   computed in the vertex shader, so 45 000 dots cost the CPU almost nothing.

   A shape: { p: Float32 N*3 local x, y, z;  c: Uint8 N*4 r, g, b, kind;  n: Int8 N*4 normal x, y, z, motion;
              fit(box) -> { x, y, k } origin and scale on the screen;  rad: dot radius in local units;
              face: bool (head turns, shoulders stay);  neck: y of the chin;  flow: 0..1 strength of the colour wave;
              deep: bool (3D figure with hidden surfaces);  spin, mv: numbers for the motions below }
   kind: 255 lit skin and cloth, 192 figure, 128 picture, 64 figure that glows by itself,
         0 theme colour (r = ink .. first accent), 32 the same with the second accent.
   motion: 0 none, 1 rain, 2 turns round its axle, 3 bouncing ball, 4 twinkling, 5 runs along x, 8+i orbit number i.
   Theme colours can fade into the ground: g = how faint the dot is, b = how faint it was; E.mixK 0..1 goes from b to g.
   Flight: A (screen position when the flight started) -> B (local place in the shape, follows its slot).
   ========================================================== */
window.DotsEngine = function (cv, N, opt) {
  "use strict";
  const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const still = opt.still;

  const HEAD = `precision highp float;
  uniform vec2 r; uniform float t, live, th, dpr; uniform vec4 ptr, rip[4]; uniform vec3 ink, a1, a2, bg; uniform float air;
  varying vec4 vc; varying vec2 vs;
  // cursor lens and click waves bend the space the dots live in; nothing is torn apart
  vec2 warp(vec2 q, out float g) {
    g = 0.; vec2 d = q - ptr.xy; float l = length(d) / ptr.z; q += d * exp(-l * l * 2.6) * ptr.w * .2;
    for (int i = 0; i < 4; i++) { if (rip[i].w > 0.) { d = q - rip[i].xy; l = length(d); float x = (l - rip[i].z) / 46., a = rip[i].w * exp(-x * x); q += d / (l + .01) * a * 8.; g += a; } }
    return q;
  }
  vec3 duo(vec3 h, float L) { return mix(h * .42, mix(h, vec3(1.), .62), smoothstep(.04, .78, L)); } // shadows and lights of one hue
  vec2 drift(vec2 b, vec4 s, float k) {
    return live * (vec2(sin(b.y * .016 + t * .9) + sin(b.y * .041 - t * 1.3) * .5, cos(b.x * .014 - t * .8) + sin(b.x * .037 + t * 1.1) * .5) * k + vec2(cos(t * 1.7 + s.x * 62.8), sin(t * 1.9 + s.y * 62.8)) * k * .24);
  }
  void emit(vec2 q, float rad, vec3 c, float z) {
    gl_Position = vec4(q.x / r.x * 2. - 1., 1. - q.y / r.y * 2., z, 1.);
    if (rad < .01) gl_Position.x = 9.; vs.x = rad * dpr; gl_PointSize = vs.y = 2. * vs.x + 1.5; vc = vec4(c, 1.);
  }`;
  const VS = HEAD + `
  attribute vec2 A; attribute vec3 B; attribute vec4 cA, cB, s, nA, nB;
  uniform vec4 org, spin, mv; uniform vec2 rot, rotA, size, fly; uniform float since, gal, galR, flow, roll, mixK, neck; uniform vec2 galC;
  // the parts of a figure that move by themselves; the normal turns with them
  vec3 pose(vec3 b, inout vec3 n, float m, out float on) {
    on = 1.; float a, c, d, u;
    if (m < .5) return b;
    if (m < 1.5) { u = fract((b.y - mv.x) / mv.y + t * mv.z); b.y = mv.x + u * mv.y; on = smoothstep(0., .1, u) * (1. - smoothstep(.88, 1., u)); }
    else if (m < 2.5) { a = t * spin.w; c = cos(a); d = sin(a); vec2 o = vec2(b.x < 0. ? spin.x : spin.y, spin.z), p = b.xy - o; b.xy = o + vec2(p.x * c + p.y * d, p.y * c - p.x * d); n.xy = vec2(n.x * c + n.y * d, n.y * c - n.x * d); }
    else if (m < 3.5) b.z += mv.x * abs(sin(t * mv.z));
    else if (m < 4.5) on = mix(.45, 1., smoothstep(-.3, .3, sin(t * (.6 + s.x * 2.4) + s.z * 62.8)));
    else if (m < 5.5) { u = fract((b.x - mv.x) / mv.y - t * mv.z); b.x = mv.x + u * mv.y; on = smoothstep(0., .12, u) * (1. - smoothstep(.88, 1., u)); }
    else { a = t * .95 / (1. + (m - 8.) * .6); c = cos(a); d = sin(a); b.xz = vec2(b.x * c + b.z * d, b.z * c - b.x * d); n.xz = vec2(n.x * c + n.z * d, n.z * c - n.x * d); }
    return b;
  }
  vec3 place(vec3 b) {
    float f = org.w, hold = f * smoothstep(neck, neck + 135., b.y), py = (neck + 19.) * f, ya = rot.x * (1. - .72 * hold), pi = rot.y * (1. - hold);
    float cy = cos(ya), sy = sin(ya), cp = cos(pi), sp = sin(pi), x = b.x * cy + b.z * sy, z = b.z * cy - b.x * sy, y = (b.y - py) * cp - z * sp; z = z * cp + (b.y - py) * sp;
    float ro = roll * (1. - hold); vec2 xy = vec2(x * cos(ro) - y * sin(ro), y * cos(ro) + x * sin(ro)); x = xy.x; y = xy.y;
    float per = 1600. / (1600. - z * org.z);
    return vec3(vec2(x, (y + py)) * per * org.z + org.xy, per);
  }
  vec3 turned(vec3 n, vec2 rt) { float cy = cos(rt.x), sy = sin(rt.x), cp = cos(rt.y), sp = sin(rt.y); vec3 m = vec3(n.x * cy + n.z * sy, n.y, n.z * cy - n.x * sy); return vec3(m.x, m.y * cp - m.z * sp, m.z * cp + m.y * sp); }
  vec3 paint(vec4 c, vec3 n, vec3 b, vec2 rt, out float on) {
    on = 1.;
    if (c.a < .19) return mix(mix(ink, c.a < .06 ? a1 : a2, c.r), bg, mix(c.b, c.g, mixK));
    if (c.a > .4 && c.a < .6) return mix(c.rgb, min(vec3(1.), c.rgb * 1.2 + .1), th);
    float L = dot(c.rgb, vec3(.3, .59, .11)); vec3 m = turned(n, rt);
    // night: two coloured lights from the sides, ambient low
    float l1 = max(0., dot(m, normalize(vec3(-.95, -.25, .42)))), l2 = max(0., dot(m, normalize(vec3(.95, -.12, .34))));
    if (c.a < .9) {
      if (dot(n, n) > .1) on = smoothstep(-.04, .1, m.z); // the far side of a figure is hidden
      if (c.a < .4) return c.rgb;
      float sun = max(0., dot(m, vec3(-.36, -.74, .57))), hot = pow(max(0., dot(m, vec3(-.2, -.42, .885))), 26.);
      vec3 day = c.rgb * (.46 + .68 * sun) + hot * .34, night = c.rgb * (.34 + .6 * max(0., m.z)) + .03 + a1 * l1 * l1 * (.14 + .46 * L) + a2 * l2 * l2 * (.12 + .42 * L) + hot * .3;
      return min(mix(day, night, th), vec3(1.));
    }
    float low = 1. - .6 * smoothstep(-190., -20., b.y); // day: the photo's own light
    vec3 night = c.rgb * (.5 + .34 * m.z) * low + .045 + a1 * l1 * l1 * (.2 + .95 * L) * low + a2 * l2 * l2 * (.16 + .85 * L) * low;
    return mix(c.rgb, min(night, vec3(1.)), th);
  }
  vec2 galaxy(float u) {
    float q = pow(s.x, .62), k = s.z * 2. - 1., a = floor(s.y * 3.) * 2.0944 + q * 4.3 + k * abs(k) * (1.5 - .75 * q) + step(.84, s.w) * s.z * 6.2832 + u * (1.7 - .95 * q), o = 1. - pow(1. - clamp((u - .45) / 1.2, 0., 1.), 3.);
    vec2 p = vec2(cos(a), sin(a) * .5) * q; p.y += (s.w - .5) * .12 * (1. - q);
    return galC + vec2(p.x * .949 + p.y * .315, p.y * .949 - p.x * .315) * galR * o;
  }
  void main() {
    float w = clamp((since - s.y * fly.x) / fly.y, 0., 1.), e = w * w * (3. - 2. * w); e = e * e * (3. - 2. * e) * .5 + e * .5;
    float go, onA, onB; vec3 n = nB.xyz, P = pose(B, n, floor(nB.w * 127. + .5), go), b = place(P); vec2 from = A; float rA = size.x; vec3 ca = paint(cA, nA.xyz, B, rotA, onA);
    rA *= onA;
    if (gal >= 0.) { from = galaxy(gal); rA = mix(8., .9, smoothstep(.45, .85, gal)) * (1. + .12 * sin(gal * 14.) * step(gal, .45)); ca = mix(a1, mix(mix(ink, a1, step(.5, s.w)), a2, step(s.x, .12) * .85), smoothstep(.45, .7, gal)); }
    vec2 way = b.xy - from, q = mix(from, b.xy, e); float mid = sin(3.14159 * w);
    q += vec2(-way.y, way.x) * mid * (s.z - .5) * .5 + vec2(sin(s.w * 40. + w * 5.), cos(s.x * 40. + w * 4.)) * mid * 22.;
    vec3 c = mix(ca, paint(cB, n, B, rot, onB), e);
    // a soft band of colour keeps travelling over the shape; every dot returns to its own colour
    float L = dot(c, vec3(.3, .59, .11)), ph = (B.x * .5 + B.y) * .00135 * (org.w > 0. ? 1. : org.z) - t * .17, pass = floor(ph + .25), band = smoothstep(.78, .99, .5 + .5 * sin(ph * 6.2832)) * flow * live * e * (1. - step(cB.a, .19) * smoothstep(.13, .182, cB.a));
    vec3 hue = mod(pass, 3.) < 2. ? a1 : a2, tint = org.w > 0. && cB.a < .19 ? mix(a1, mix(c, vec3(1.), .5), th) : duo(hue, L); // portraits: a blue wave by day, a gleam of their own colours by night
    c = mix(c, tint, band * mix(.74, .88, th));
    float calm = abs(cB.a - .56) < .36 ? .42 : 1., g; q = warp(q + drift(b.xy, s, mix(1.6, size.y * .42 * calm, e) * (1. + air * 1.5)) + (b.xy - org.xy) * air * .012 * e, g); c = mix(c, duo(a1, L), clamp(g * .7, 0., .85));
    // halftone: the further a tone is from the ground, the bigger the dot, so brows and hair stay dark on white and skin has no holes at night
    float tone = step(.19, cB.a) * e * mix(mix(.34, .46, step(.9, cB.a)) * (1. - smoothstep(.08, .6, L)), .24 * smoothstep(.12, .5, L), th);
    float faint = cB.a < .19 ? 1. - .42 * mix(cB.b, cB.g, mixK) : 1.;
    emit(q, mix(rA, size.y * faint * onB * go, e) * (1. + tone) * (1. + air * .16) * b.z * (1. + live * .09 * sin(t * 2.1 + s.z * 62.8)) * (1. + g * .25), c, clamp(1.1 - b.z, -.99, .99));
  }`;
  // headings: the same space, their own dots
  const VW = HEAD + `
  attribute vec2 A; attribute vec4 s; uniform vec2 off; uniform float since, fs, width, rad; uniform vec3 tone;
  void main() {
    float w = clamp((since - A.x / width * .4 - s.x * .25) / .55, 0., 1.), e = 1. - pow(1. - w, 3.);
    vec2 q = A + off + vec2(cos(s.y * 6.2832), sin(s.y * 6.2832)) * (.25 + s.z) * fs * (1. - e); float g;
    q = warp(q + drift(A, s, rad * .28 * e), g); emit(q, rad * mix(.6, 1., e) * step(.001, w), mix(tone, a1, clamp(g * .6, 0., .8)), 0.);
  }`;
  const FS = "precision mediump float;uniform float edge;varying vec4 vc;varying vec2 vs;void main(){float a=clamp(vs.x-length(gl_PointCoord-.5)*vs.y+.5,0.,1.);if(a<edge)discard;gl_FragColor=vec4(vc.rgb,a);}";

  function program(vsrc, names) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vsrc], [gl.FRAGMENT_SHADER, FS]]) {
      const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x);
    }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace("[0]", "")] = gl.getUniformLocation(p, k); }
    return { p, u, n: names.length };
  }
  const dots = program(VS, ["A", "B", "cA", "cB", "nA", "nB", "s"]), text = program(VW, ["A", "s"]);
  const buffer = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); return b; };
  const fill = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
  const attr = (i, b, n, type, norm) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type || gl.FLOAT, !!norm, 0, 0); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const A = new Float32Array(N * 2), cA = new Uint8Array(N * 4), nA = new Int8Array(N * 4), S = new Float32Array(N * 4).map(Math.random);
  const bA = buffer(A), bcA = buffer(cA), bnA = buffer(nA), bS = buffer(S), bB = buffer(new Float32Array(N * 3)), bcB = buffer(cA), bnB = buffer(nA);

  const E = { gl, N, t: 0, W: 1, H: 1, dpr: 1, share: 1, shape: null, rot: [0, 0], rotA: [0, 0], ptr: [-1e4, -1e4, 130, 0], rips: [], theme: null, gal: -1, roll: 0, mixK: 1, air: 0, seeds: S };
  let go = 0, spread = .35, dur = .85, radA = 1, org = { x: 0, y: 0, k: 1 }, galR = 1, galC = [0, 0];
  const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  E.resize = (W, H, dpr) => {
    E.W = W; E.H = H; E.dpr = dpr; galR = Math.min(W * .6, H * .72); galC = [W / 2, H * .47];
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
  };
  // moving parts of a figure, the same as pose() in the shader
  const out = [0, 0, 0, 0, 0, 0];
  function pose(x, y, z, nx, ny, nz, m) {
    const v = E.shape.mv, sp = E.shape.spin, fract = (a) => a - Math.floor(a);
    if (m === 1) y = v[0] + fract((y - v[0]) / v[1] + E.t * v[2]) * v[1];
    else if (m === 2) { const a = E.t * sp[3], c = Math.cos(a), d = Math.sin(a), ox = x < 0 ? sp[0] : sp[1], px = x - ox, py = y - sp[2]; x = ox + px * c + py * d; y = sp[2] + py * c - px * d; const k = nx * c + ny * d; ny = ny * c - nx * d; nx = k; }
    else if (m === 3) z += v[0] * Math.abs(Math.sin(E.t * v[2]));
    else if (m === 5) x = v[0] + fract((x - v[0]) / v[1] - E.t * v[2]) * v[1];
    else if (m >= 8) { const a = E.t * .95 / (1 + (m - 8) * .6), c = Math.cos(a), d = Math.sin(a), k = x * c + z * d, q = nx * c + nz * d; z = z * c - x * d; x = k; nz = nz * c - nx * d; nx = q; }
    out[0] = x; out[1] = y; out[2] = z; out[3] = nx; out[4] = ny; out[5] = nz; return out;
  }
  // where every dot is right now (same maths as the shader, without the small drift)
  function freeze() {
    const B = E.shape.p, c = E.shape.c, n = E.shape.n, f = E.shape.face ? 1 : 0, neck = E.shape.neck || 0, py = (neck + 19) * f, since = E.t - go, u = E.gal, o = 1 - Math.pow(1 - clamp((u - .45) / 1.2), 3);
    for (let i = 0; i < N; i++) {
      const s0 = S[4 * i], s1 = S[4 * i + 1], s2 = S[4 * i + 2], s3 = S[4 * i + 3], w = clamp((since - s1 * spread) / dur);
      let e = w * w * (3 - 2 * w); e = e * e * (3 - 2 * e) * .5 + e * .5;
      let x = A[2 * i], y = A[2 * i + 1];
      if (u >= 0) {
        const q = Math.pow(s0, .62), k = s2 * 2 - 1, a = Math.floor(s1 * 3) * 2.0944 + q * 4.3 + k * Math.abs(k) * (1.5 - .75 * q) + (s3 >= .84 ? s2 * 6.2832 : 0) + u * (1.7 - .95 * q), gx = Math.cos(a) * q, gy = Math.sin(a) * .5 * q + (s3 - .5) * .12 * (1 - q);
        x = galC[0] + (gx * .949 + gy * .315) * galR * o; y = galC[1] + (gy * .949 - gx * .315) * galR * o;
      }
      const p = pose(B[3 * i], B[3 * i + 1], B[3 * i + 2], n[4 * i], n[4 * i + 1], n[4 * i + 2], n[4 * i + 3]);
      if (e > 0) {
        const bx = p[0], by = p[1], bz = p[2], hold = f * smooth(neck, neck + 135, by), ya = E.rot[0] * (1 - .72 * hold), pi = E.rot[1] * (1 - hold), cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi);
        const X = bx * cy + bz * sy; let z = bz * cy - bx * sy; const Y = (by - py) * cp - z * sp; z = z * cp + (by - py) * sp;
        const ro = E.roll * (1 - hold), cr = Math.cos(ro), sr = Math.sin(ro), per = 1600 / (1600 - z * org.k), tx = (X * cr - Y * sr) * per * org.k + org.x, ty = (Y * cr + X * sr + py) * per * org.k + org.y, dx = tx - x, dy = ty - y, mid = Math.sin(Math.PI * w);
        x += dx * e - dy * mid * (s2 - .5) * .5 + Math.sin(s3 * 40 + w * 5) * mid * 22; y += dy * e + dx * mid * (s2 - .5) * .5 + Math.cos(s0 * 40 + w * 4) * mid * 22;
      }
      A[2 * i] = x; A[2 * i + 1] = y;
      if (w > .5) { for (let j = 0; j < 4; j++) cA[4 * i + j] = c[4 * i + j]; if (c[4 * i + 3] < 48) cA[4 * i + 1] = cA[4 * i + 2] = c[4 * i + 2] + (c[4 * i + 1] - c[4 * i + 2]) * E.mixK; nA[4 * i] = p[3]; nA[4 * i + 1] = p[4]; nA[4 * i + 2] = p[5]; }
    }
    if (since > spread * .5 + dur * .5) radA = E.shape.rad * org.k;
    fill(bA, A); fill(bcA, cA); fill(bnA, nA);
  }
  E.fly = (shape, box, o = {}) => {
    if (E.shape && !still) freeze();
    E.rotA = E.rot.slice(); E.rot = (o.rot || [0, 0]).slice();
    if (E.shape) E.gal = -1;
    E.mixK = 1; E.shape = shape; fill(bB, shape.p); fill(bcB, shape.c); fill(bnB, shape.n); org = shape.fit(box);
    spread = o.spread || .35; dur = o.dur || .85; go = still ? -1e3 : E.t + (o.delay || 0);
  };
  E.hurry = () => { if (E.gal >= 0 && E.t - go < 0) { go = E.t; } spread = Math.min(spread, .5); };
  E.recolor = () => fill(bcB, E.shape.c); // after a change of shape.c
  E.settled = () => E.t - go > spread + dur;

  E.word = (home, seedCount) => ({ buf: buffer(home), seeds: buffer(new Float32Array(seedCount * 4).map(Math.random)), n: seedCount });
  E.drop = (w) => { gl.deleteBuffer(w.buf); gl.deleteBuffer(w.seeds); };

  function shared(u) {
    const T = E.theme; gl.uniform2f(u.r, E.W, E.H); gl.uniform1f(u.t, E.t); gl.uniform1f(u.live, still ? 0 : 1); gl.uniform1f(u.dpr, E.dpr); gl.uniform1f(u.th, T.th);
    gl.uniform4fv(u.ptr, E.ptr); gl.uniform3fv(u.ink, T.ink); gl.uniform3fv(u.a1, T.a1); gl.uniform3fv(u.a2, T.a2); gl.uniform3fv(u.bg, T.bg); gl.uniform1f(u.air, E.air); gl.uniform4fv(u.rip, ripU);
  }
  const ripU = new Float32Array(16), ZERO = [0, 0, 0, 0];
  E.draw = (box, words) => {
    const T = E.theme; gl.clearColor(T.bg[0], T.bg[1], T.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    ripU.fill(0); E.rips = E.rips.filter((p) => E.t - p.t0 < p.life).slice(-4); E.rips.forEach((p, i) => { const a = E.t - p.t0; ripU.set([p.x, p.y, p.front(a), p.amp * Math.pow(1 - a / p.life, 1.4)], i * 4); });
    if (E.shape) {
      const u = dots.u, s = E.shape; org = s.fit(box); gl.useProgram(dots.p); shared(u);
      attr(0, bA, 2); attr(1, bB, 3); attr(2, bcA, 4, gl.UNSIGNED_BYTE, true); attr(3, bcB, 4, gl.UNSIGNED_BYTE, true); attr(4, bnA, 4, gl.BYTE, true); attr(5, bnB, 4, gl.BYTE, true); attr(6, bS, 4);
      const big = Math.max(s.rad * org.k / Math.sqrt(E.share), E.dpr > 1.4 ? .55 : .75);
      gl.uniform4f(u.org, org.x, org.y, org.k, s.face ? 1 : 0); gl.uniform2f(u.rot, E.rot[0], E.rot[1]); gl.uniform2f(u.rotA, E.rotA[0], E.rotA[1]); gl.uniform4fv(u.spin, s.spin || ZERO); gl.uniform4fv(u.mv, s.mv || ZERO); gl.uniform1f(u.edge, s.deep ? .4 : .02); if (s.deep) gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.roll, s.face ? E.roll : 0); gl.uniform1f(u.neck, s.neck || 0); gl.uniform1f(u.mixK, E.mixK); gl.uniform2f(u.size, radA, big); gl.uniform2f(u.fly, spread, dur); gl.uniform1f(u.since, E.t - go);
      gl.uniform1f(u.gal, E.gal); gl.uniform1f(u.galR, galR); gl.uniform2fv(u.galC, galC); gl.uniform1f(u.flow, s.flow);
      const n = E.gal >= 0 ? (E.gal < .45 ? 1 : Math.min(N, Math.pow(2, (E.gal - .45) * 36))) : N; gl.drawArrays(gl.POINTS, 0, Math.ceil(Math.min(n, N * E.share)));
      if (E.gal >= 0 && E.settled()) E.gal = -1;
      for (let i = 2; i < 7; i++) gl.disableVertexAttribArray(i); gl.disable(gl.DEPTH_TEST);
    }
    const u = text.u; gl.useProgram(text.p); shared(u); gl.uniform1f(u.edge, .02);
    for (const w of words) {
      attr(0, w.gl.buf, 2); attr(1, w.gl.seeds, 4); gl.uniform2f(u.off, w.x, w.y); gl.uniform1f(u.since, still ? 99 : E.t - w.t0); gl.uniform1f(u.fs, w.fs); gl.uniform1f(u.width, w.w); gl.uniform1f(u.rad, w.rad); gl.uniform3fv(u.tone, w.accent ? T.word : T.ink);
      gl.drawArrays(gl.POINTS, 0, w.gl.n);
    }
  };
  return E;
};
