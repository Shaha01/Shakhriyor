/* ==========================================================
   ОПЕНИНГ · sky
   The backgrounds. Clouds and towns are painted once on canvas, like the painted boards behind the characters,
   and WebGL2 shaders put them together: speed lines, a road, rain, a beam of a projector, a summer sky.
   One canvas for the whole page: every episode gets the band of the screen it stands on, cut by a slanted line.
   ========================================================== */
(function () {
  "use strict";
  const { TAU, rng, mix } = window.INK;

  /* ---------- painted boards ---------- */
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* red = how light it is, alpha = where there is a cloud. Top 640 px: heaps, bottom 384 px: long thin ones */
  function clouds() {
    const W = 2048, c = sheet(W, 1024), g = c.getContext("2d"), r = rng(77);
    const puff = (x, y, R, lit) => { for (const dx of [-W, 0, W]) { if (x + dx + R < 0 || x + dx - R > W) continue; const v = Math.round(255 * lit), d = Math.round(255 * lit * 0.72);
      g.fillStyle = `rgb(${d},0,0)`; g.beginPath(); g.arc(x + dx, y, R, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = `rgb(${v},0,0)`; g.beginPath(); g.arc(x + dx - R * 0.2, y - R * 0.26, R * 0.94, 0, TAU); g.fill(); g.restore(); } };
    g.save(); g.beginPath(); g.rect(0, 0, W, 640); g.clip();
    for (const [cx, hw, top] of [[250, 330, 60], [820, 260, 250], [1290, 380, 20], [1790, 270, 190], [560, 220, 380], [1580, 240, 360]]) {
      const P = []; for (let i = 0; i < 170; i++) { const t = Math.pow(r(), 0.8), y = mix(top + 60, 640, t), half = hw * (0.28 + 0.72 * Math.pow(t, 0.7)) * (0.86 + 0.3 * Math.sin(t * 9 + cx)); P.push([cx + (r() * 2 - 1) * half, y, mix(34, 84, t) * (0.6 + r() * 0.6), 1 - t * 0.3 - r() * 0.05]); }
      P.sort((a, b) => a[1] - b[1]).forEach((p) => puff(...p));
    }
    g.restore();
    g.save(); g.beginPath(); g.rect(0, 660, W, 360); g.clip();
    for (let k = 0; k < 26; k++) { const x0 = r() * W, y0 = 690 + r() * 290, len = 160 + r() * 520; for (let i = 0; i < 16; i++) { const t = i / 15; for (const dx of [-W, 0, W]) { const v = Math.round(255 * (0.86 + r() * 0.14)); g.fillStyle = `rgb(${v},0,0)`; g.beginPath(); g.ellipse(x0 + dx + t * len, y0 + Math.sin(t * 5 + k) * 6, 60 * Math.sin(t * Math.PI) + 14, 13 * Math.sin(t * Math.PI) + 2, 0, 0, TAU); g.fill(); } } }
    g.restore();
    return c;
  }

  /* red = tone of the wall, green = a lit window, blue = its hue, alpha = where there is a building. Three rows of 340 px: far, middle, near */
  function town() {
    const W = 2048, c = sheet(W, 1024), g = c.getContext("2d"), r = rng(41);
    const box = (x, y, w, h, tone) => { g.fillStyle = `rgb(${tone},0,0)`; g.fillRect(x, y, w, h); };
    const windows = (x, y, w, h, sx, sy, ww, wh, p, tone) => { for (let j = y; j < y + h - wh; j += sy) for (let i = x; i < x + w - ww + 1; i += sx) if (r() < p) { g.fillStyle = `rgb(${tone},${150 + Math.floor(r() * 105)},${Math.floor(r() * 255)})`; g.fillRect(i, j, ww, wh); } };
    const row = (y0, base, n, minH, maxH, wx, wy, ww, wh, p) => { g.save(); g.beginPath(); g.rect(0, y0, W, 338); g.clip(); let x = 0; while (x < W) { const w = Math.min(W - x, n * (0.55 + r() * 0.9)), h = minH + Math.pow(r(), 1.7) * (maxH - minH), y = y0 + 338 - h, tone = base + Math.floor(r() * 40); box(x, y, w, h, tone); box(x + w * 0.7, y, w * 0.3, h, tone - 24);
        const k = r(); if (k < 0.25) { box(x + w * 0.3, y - 16, w * 0.35, 16, tone); box(x + w * 0.46, y - 46, 3, 46, tone); } else if (k < 0.4) { g.fillStyle = `rgb(${tone},0,0)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y - w * 0.5); g.lineTo(x + w, y); g.fill(); } else if (k < 0.5) box(x + w * 0.2, y - 26, w * 0.5, 26, tone - 10);
        windows(x + 6, y + 10, w - 12, h - 14, wx, wy, ww, wh, p, tone); x += w; } g.restore(); };
    row(4, 150, 46, 60, 190, 8, 11, 3, 5, 0.3);
    /* Tashkent: the TV tower and two blue domes stand in the far row */
    { const x = 1240, b = 342; g.fillStyle = "rgb(165,0,0)"; g.beginPath(); g.moveTo(x - 34, b); g.lineTo(x - 9, 236); g.lineTo(x - 7, 150); g.lineTo(x - 4, 60); g.lineTo(x - 1.5, 8); g.lineTo(x + 1.5, 8); g.lineTo(x + 4, 60); g.lineTo(x + 7, 150); g.lineTo(x + 9, 236); g.lineTo(x + 34, b); g.lineTo(x + 25, b); g.lineTo(x + 5, 262); g.lineTo(x + 4, b); g.lineTo(x - 4, b); g.lineTo(x - 5, 262); g.lineTo(x - 25, b); g.fill(); g.beginPath(); g.ellipse(x, 146, 17, 8, 0, 0, TAU); g.ellipse(x, 131, 11, 6, 0, 0, TAU); g.ellipse(x, 100, 7, 4, 0, 0, TAU); g.fill(); g.fillStyle = "rgb(165,255,10)"; for (let i = -12; i < 14; i += 6) g.fillRect(x + i, 145, 3, 3); g.fillRect(x - 2, 8, 4, 5);
      for (const [dx, R] of [[-250, 46], [330, 38], [-150, 28]]) { const X = x + dx, y = b - 96; box(X - R, y, R * 2, 96, 150); g.fillStyle = "rgb(200,0,0)"; g.beginPath(); g.moveTo(X - R * 0.86, y); g.bezierCurveTo(X - R * 1.25, y - R * 0.8, X - R * 0.3, y - R * 1.15, X, y - R * 1.6); g.bezierCurveTo(X + R * 0.3, y - R * 1.15, X + R * 1.25, y - R * 0.8, X + R * 0.86, y); g.fill(); box(X - 1.5, y - R * 1.6 - 16, 3, 18, 200); g.fillStyle = "rgb(120,0,0)"; g.beginPath(); g.moveTo(X - 12, b); g.lineTo(X - 12, b - 44); g.quadraticCurveTo(X, b - 66, X + 12, b - 44); g.lineTo(X + 12, b); g.fill(); } }
    row(344, 104, 88, 80, 262, 13, 17, 6, 9, 0.36); row(684, 50, 170, 60, 330, 24, 30, 12, 17, 0.3);
    /* signs on the near row */
    for (let i = 0; i < 15; i++) { const x = 40 + r() * (W - 120), y = 740 + r() * 120, v = r() < 0.6, w = v ? 26 : 110, h = v ? 130 : 34, hue = Math.floor(r() * 255); g.fillStyle = `rgb(20,0,0)`; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = `rgb(60,255,${hue})`; g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.font = `${v ? 20 : 24}px 'Dela Gothic One', sans-serif`; g.textAlign = "center"; if (v) [...["開発者", "ラーメン", "アニメ", "夜の街"][i % 4]].forEach((ch, k) => g.fillText(ch, x + w / 2, y + 26 + k * 30)); else g.fillText(["SHA", "コード", "VUE.JS", "19"][i % 4], x + w / 2, y + 26); g.textAlign = "start"; }
    return c;
  }
  function noise() { // soft tiling noise, four different ones in the four channels
    const n = 128, r = rng(9), a = [0, 1, 2, 3].map(() => Float32Array.from({ length: n * n }, r)), d = new Uint8Array(n * n * 4);
    for (let k = 0; k < 4; k++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, s = 0; for (const [st, w] of [[16, 1], [8, 0.55], [4, 0.28]]) { const X = x / st, Y = y / st, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, u = f * f * (3 - 2 * f), z = h * h * (3 - 2 * h), m = n / st, at = (p, q) => a[k][((q % m) * n + (p % m)) + (st * 7)]; v += w * mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), z); s += w; } d[(y * n + x) * 4 + k] = Math.round(255 * v / s); }
    return { d, n };
  }

  /* ---------- shaders ---------- */
  const HEAD = `#version 300 es
precision highp float; out vec4 F;
uniform vec2 uR; uniform float uO, uH, T, S, K; uniform vec2 uM, uC; uniform vec4 uL; uniform sampler2D uCl, uCt, uNz;
#define sat(x) clamp(x,0.,1.)
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec4 N(vec2 p){ return texture(uNz,p); }
float edge(float a,float b,float x){ return smoothstep(a,b,x); }
vec3 hex(int c){ return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; }
/* a heap of clouds: y 0 top .. 1 bottom */
vec2 heap(vec2 p){ if(p.y<0.||p.y>1.) return vec2(0.,p.y>1.?1.:0.); vec4 c=texture(uCl,vec2(p.x,mix(.002,.622,p.y))); return vec2(c.r/max(c.a,.01),c.a); }
vec2 wisp(vec2 p){ if(p.y<0.||p.y>1.) return vec2(0.); vec4 c=texture(uCl,vec2(p.x,mix(.648,.994,p.y))); return vec2(c.r/max(c.a,.01),c.a); }
vec4 town(int row,vec2 p){ if(p.y<0.) return vec4(0.); float r0=row==0?.0050:row==1?.3370:.6690; return textureLod(uCt,vec2(p.x,r0+min(p.y,.996)*.3290),0.)*vec4(1.,1.,1.,1.); }
/* thin lines that run from the centre */
float rays(vec2 p,float n,float seed,float inner,float wid){ float a=atan(p.y,p.x)/6.28318+.5, r=length(p), k=a*n, id=floor(k), h=h1(id+seed), g=h1(id*1.7+seed+3.); float r0=inner+g*.45; return step(.42,h)*edge(0.,.02,wid*(.25+h*.75)*sat((r-r0)*1.6)-abs(fract(k)-.5)); }
float rain(vec2 p,float n,float sp,float len){ p.x+=p.y*.12; vec2 c=vec2(floor(p.x*n),0.); float o=h1(c.x+n); float y=fract(p.y*len+T*sp*(.8+o*.4)+o*7.); return step(.55,h1(c.x*3.1+n))*edge(.5,.32,abs(fract(p.x*n)-.5)*3.2)*edge(.72,1.,y); }
/* a narrow screen shows a part of the picture, it does not squeeze it */
float wx(float x,float a){ return (x-a*.5)/max(a,1.5)+.5; }
vec3 scene(vec2 q,float a);
void main(){
  vec2 px=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y); float t=px.x/uR.x; if(px.y<mix(uL.x,uL.y,t)||px.y>mix(uL.z,uL.w,t)) discard;
  vec2 q=vec2(px.x,px.y-uO)/uH; vec3 c=scene(q,uR.x/uH); c+=(h2(px+fract(floor(T*12.)*.37)*91.)-.5)*.022; F=vec4(c,1.);
}
`;
  const SCENES = {
    /* the title: a blow of colour, lines, a turquoise fire behind him */
    burst: `vec3 scene(vec2 q,float a){
  vec2 c=vec2(uC.x*a,uC.y)+uM*vec2(-.012,-.008), p=(q-c)*(a<1.?1.7:1.); float r=length(p*vec2(.92,1.)), f=floor(T*12.), n=N(p*.35+T*.01).x;
  float g=r+(n-.5)*.16; vec3 col=mix(hex(0xffe7a8),hex(0xffa62b),edge(.30,.34,g)); col=mix(col,hex(0xff5a36),edge(.47,.52,g)); col=mix(col,hex(0xe8175d),edge(.62,.69,g)); col=mix(col,hex(0x8d1257),edge(.90,.99,g)); col=mix(col,hex(0x3a0f4e),edge(1.18,1.30,g)); col=mix(col,hex(0x1a0a35),edge(1.5,1.7,g));
  col=mix(col,vec3(1.,.95,.86),.55*rays(p,150.,floor(f/2.)*13.,.44,.46)); col=mix(col,hex(0x16082a),.85*rays(p,120.,floor(f/2.)*7.+40.,.62,.5));
  vec2 d=fract(q*vec2(74.)+vec2(floor(q.y*74.)*.5,0.))-.5; float dt=sat((q.y-.42)*1.2)*sat(1.-q.x/(a*.5)); col=mix(col,hex(0x16082a),.5*step(length(d),dt*.52));
  float up=-p.y, fl=N(vec2(p.x*.62,p.y*.30+T*.34)).x*.62+N(vec2(p.x*1.5+3.,p.y*.7+T*.7)).y*.38; float rad=.36+K*.03+(fl-.42)*(.34+.55*smoothstep(-.25,.45,up)); float s=length(vec2(p.x*1.04,(p.y+.03)*.80))-rad;
  col=mix(col,hex(0x36cfe8),.62*edge(.115,.108,s)); col=mix(col,hex(0x8ff6f4),.86*edge(.035,.028,s)); col=mix(col,hex(0xe6fffb),edge(-.052,-.060,s));
  return col+K*.10; }`,
    /* dawn and dusk over Tashkent. S: 0 night before dawn .. 1 the sun is up */
    dawn: `vec3 scene(vec2 q,float a){
  float x=wx(q.x,a); vec3 top=mix(hex(0x140f3a),hex(0x3b57b8),S), mid=mix(hex(0x5b2a6e),hex(0xf79a7d),S), low=mix(hex(0xe06a5c),hex(0xffe3a6),S); float y=q.y/.80; vec3 col=mix(top,mid,edge(.05,.62,y)); col=mix(col,low,edge(.55,1.,y));
  vec2 sc=vec2(a*.36,mix(.80,.50,S)); float d=length(q-sc); col=mix(col,hex(0xfff3cf),.5*edge(.5,.05,d)*(.4+.6*S)); col=mix(col,hex(0xfffbe8),edge(.108,.104,d));
  float st=step(.9975,h2(floor(q*220.)))*(1.-S)*edge(.5,.1,q.y); col+=st*.8;
  vec2 w=wisp(vec2(x*.8+T*.0035+uM.x*.004,(q.y-.10)/.42)); col=mix(col,mix(mix(hex(0x6b3a80),hex(0xffb89a),S),mix(hex(0xff9d86),hex(0xfff0d2),S),step(.92,w.x)),w.y*.85);
  vec2 h=heap(vec2(x*.62+.21+T*.0022+uM.x*.006,(q.y-.36)/.50)); vec3 hc=mix(mix(hex(0x3a2568),hex(0xc9748f),S),mix(hex(0xb8547c),hex(0xffd2b0),S),edge(.62,.66,h.x)); hc=mix(hc,mix(hex(0xff9a7a),hex(0xfff6e2),S),edge(.86,.89,h.x)); col=mix(col,hc,h.y);
  for(int i=0;i<3;i++){ float k=float(i); vec4 t=town(i,vec2(x*(.95-k*.22)+k*.13+uM.x*(.006+k*.006)+.10,(q.y-(.56+k*.115))/(.30+k*.04))); vec3 b=mix(mix(hex(0x54306f),hex(0xc98a92),S),mix(hex(0x150b2c),hex(0x3a2a55),S),k/2.); b*=.82+.3*t.r; b=mix(b,mix(hex(0xffc46b),hex(0xfff0c0),t.b),step(.4,t.g)*(1.-S*.65)); col=mix(col,b,edge(.28,.72,t.a)); }
  return col; }`,
    /* evening after the last page: the same town, the river */
    dusk: `vec3 sky(vec2 q,float a){ float x=wx(q.x,a),y=q.y/.66; vec3 col=mix(hex(0x1c1548),hex(0x7a2f7e),edge(0.,.52,y)); col=mix(col,hex(0xf2645f),edge(.42,.80,y)); col=mix(col,hex(0xffc772),edge(.74,1.02,y));
  float d=length(q-vec2(a*.30,.58)); col=mix(col,hex(0xffe9b0),.45*edge(.46,.1,d)); col=mix(col,hex(0xfff6d6),edge(.122,.118,d)); col+=step(.9978,h2(floor(q*210.)))*edge(.35,.05,q.y)*.8*(.5+.5*sin(T*3.+q.x*90.));
  vec2 w=wisp(vec2(x*.75+T*.003,(q.y-.14)/.44)); col=mix(col,mix(hex(0xb8447a),hex(0xffa27a),step(.92,w.x)),w.y*.9);
  vec4 t=town(0,vec2(x*.9+.10+uM.x*.004,(q.y-.42)/.25)); vec3 b=hex(0x4a2260)*(.8+.4*t.r); b=mix(b,hex(0xffd07a),step(.4,t.g)); col=mix(col,b,edge(.28,.72,t.a)*step(q.y,.668));
  return col; }
vec3 scene(vec2 q,float a){ float h=.665; if(q.y<h) return sky(q,a); float y=q.y-h, z=y/(1.-h); vec2 m=vec2(q.x+(N(vec2(q.x*.5,y*3.2-T*.05)).x-.5)*.10*z*2.,h-y*1.25); vec3 c=sky(m,a)*mix(vec3(.80,.62,.86),vec3(.22,.12,.34),z); float gl=step(.60+z*.14,N(vec2(q.x*.36,y*5.5-T*.08)).y)*edge(.42,.0,abs(q.x-a*.30)-.05-z*.10); c=mix(c,hex(0xffd793),gl*.8*(1.-z*.7)); return c; }`,
    /* episode 1: the last corner */
    road: `vec3 scene(vec2 q,float a){
  float hy=.455, sp=T*(9.+S*4.); vec2 c=vec2(a*uC.x+uM.x*-.02,hy), p=q-c; vec3 col;
  if(q.y<hy){ float y=q.y/hy; col=mix(hex(0x1a1450),hex(0x8a2a86),edge(0.,.55,y)); col=mix(col,hex(0xff5d5a),edge(.45,.85,y)); col=mix(col,hex(0xffcb6e),edge(.82,1.,y));
    vec2 w=wisp(vec2(q.x/a*.7+T*.004,(q.y-.02)/.36)); col=mix(col,mix(hex(0xd1437c),hex(0xffb07c),step(.92,w.x)),w.y*.9);
    float dx=abs(p.x), up=hy-q.y, wall=dx*.52-.015, L=log(dx+.02)*5.-sp*.55; float inn=step(up,wall)*step(.10,dx);
    if(inn>.5){ float v=up/dx; vec2 g=vec2(L*15.,v*72.); float cr=h2(floor(g)+floor(p.x*0.+step(0.,p.x))*37.); vec3 pe=mix(hex(0x2a1746),mix(hex(0xff5a6e),hex(0xffd9a0),h1(cr*9.)),step(.52,cr)*.85); float seg=fract(L*.5); vec3 st=v<.085?mix(hex(0xe0283a),hex(0xf6f1e8),step(.5,fract(L*1.5))):pe; st*=v>.49?.25:1.; st=mix(st,hex(0x120a26),step(.93,seg)); col=st*(.75+.25*edge(0.,.5,dx)); }
    float k=fract(-L*.25), px=exp((floor(L*.25)*4.+2.)/5.); 
  } else { float y=q.y-hy+.0015, z=.16/y; float bend=sin(T*.35)*.10*z*z*.05; float x=(p.x+bend)/y*.62, wz=z*2.2+sp; float ax=abs(x);
    float g=N(vec2(x*.8,wz*.02)).x; col=mix(hex(0x2d2940),hex(0x3b3650),step(.52,g)); col=mix(col,hex(0x4a4360),step(.985,h2(vec2(floor(x*26.),floor(wz*1.5))))); col=mix(col,hex(0xf6f1e8),step(abs(ax-1.02),.022)); float dash=step(.5,fract(wz*.35)); col=mix(col,hex(0xf6f1e8),step(ax,.02)*dash*.9);
    float kb=step(1.08,ax)*step(ax,1.30); col=mix(col,mix(hex(0xe0283a),hex(0xf6f1e8),step(.5,fract(wz*.75))),kb); vec3 out1=mix(hex(0x2340a8),hex(0x2f55d0),step(.5,fract(ax*1.6-wz*.02))); col=mix(col,out1,step(1.30,ax)*step(ax,2.9)); col=mix(col,mix(hex(0x1d5a48),hex(0x26725a),step(.5,fract(wz*.22))),step(2.9,ax));
    col=mix(col,hex(0xffb46a),.55*edge(.09,.0,y)); col+=vec3(1.,.55,.35)*.16*edge(.5,0.,abs(x))*edge(.0,.3,y); }
  float f=floor(T*14.); col=mix(col,vec3(1.,.97,.9),.6*rays(p,130.,f*5.,.40,.34)); return col; }`,
    /* episode 2. S: 0 rain .. 1 the sun came out */
    rainy: `vec3 sky(vec2 q,float a,float s){ float x=wx(q.x,a),y=q.y/.80; vec3 col=mix(mix(hex(0x2c3d66),hex(0x2f86dc),s),mix(hex(0x6f7fa6),hex(0x9fdcf5),s),edge(0.,.6,y)); col=mix(col,mix(hex(0xb7a9c4),hex(0xffe6c4),s),edge(.5,1.,y));
  vec2 sc=vec2(a*.27,.20); float d=length(q-sc); col=mix(col,hex(0xfffbe6),s*(.55*edge(.6,.0,d)+edge(.085,.08,d))); float rb=length((q-vec2(a*.52,1.02))*vec2(1.,1.1)); float band=(rb-.70)/.085; if(band>0.&&band<1.){ vec3 rc=.55+.45*cos(6.2832*(band*.72+vec3(.0,.33,.67))); col=mix(col,rc,.42*s*edge(0.,.15,band)*edge(1.,.85,band)); }
  vec2 h=heap(vec2(x*.60+.52+T*.003+uM.x*.006,(q.y-mix(-.10,.20,s))/.62)); vec3 hc=mix(mix(hex(0x55648f),hex(0x9fbce6),s),mix(hex(0x7787ae),hex(0xdcebfb),s),edge(.62,.66,h.x)); hc=mix(hc,mix(hex(0x98a5c4),hex(0xffffff),s),edge(.86,.89,h.x)); col=mix(col,hc,h.y*mix(edge(.50,.26,q.y),edge(.84,.52,q.y),s));
  for(int i=0;i<2;i++){ float k=float(i); vec4 t=town(i,vec2(x*(.92-k*.2)+.30+k*.2+uM.x*(.005+k*.005),(q.y-(.50+k*.10))/(.27+k*.05))); vec3 b=mix(mix(hex(0x7b88ad),hex(0x9cc0e2),s),mix(hex(0x46527e),hex(0x5b86c0),s),k)*(.84+.3*t.r); b=mix(b,mix(hex(0xffd792),hex(0xffb0a0),t.b),step(.4,t.g)*(1.-s*.7)); col=mix(col,b,edge(.28,.72,t.a)); } return col; }
vec3 scene(vec2 q,float a){ float s=smoothstep(.30,.78,S), h=.815; vec3 col;
  if(q.y<h) col=sky(q,a,s); else { float y=q.y-h,z=y/(1.-h); vec2 m=vec2(q.x+(N(vec2(q.x*.6,y*4.-T*.03)).x-.5)*.09*(z+.2),h-y*1.6); col=sky(m,a,s)*mix(vec3(.86),vec3(.52,.56,.70),z); vec2 g=vec2(q.x/(.4+z)*7.,z*7.); vec2 ce=floor(g); float t0=fract(T*.9+h2(ce)*5.); float ri=length((fract(g)-.5)*vec2(1.,1.6)); col=mix(col,vec3(1.),(1.-s)*.5*step(abs(ri-t0*.46),.035)*(1.-t0)); }
  for(int i=0;i<7;i++){ float k=float(i); vec2 b=vec2(h1(k+2.)*a,.60+h1(k*3.+1.)*.24+sin(T*.3+k)*.008); float r=.022+h1(k*7.)*.04,d=length(q-b); col=mix(col,mix(hex(0xffd08a),hex(0xff9fb4),h1(k*5.)),(1.-s*.6)*(.26*edge(r,r-.004,d)+.2*edge(.004,.0,abs(d-r)))); }
  float rn=rain(q*vec2(1.,.8),46.,2.6,1.2)*.40+rain(q+3.,24.,3.4,.9)*.6; col=mix(col,vec3(.90,.95,1.),rn*(1.-s)*.75);
  float an=atan(q.y-.20,q.x-a*.27); col+=s*.10*step(.5,fract(an*4.2+T*.02))*edge(1.1,.1,length(q-vec2(a*.27,.20)))*vec3(1.,.92,.7); return col; }`,
    /* episode 3: the last showing. Everything is grey, only the curtain is red */
    cinema: `vec3 scene(vec2 q,float a){ float x=q.x, fk=.86+.14*N(vec2(floor(T*12.)*.173,.3)).x*2.; vec3 col=mix(hex(0x141216),hex(0x070608),edge(0.,.9,q.y));
  vec2 s0=vec2(a*.055,.135), s1=vec2(a*.60,.70); if(uC.x>.9){ s0=vec2(a*.05,.13); s1=vec2(a*.95,.40); } vec2 sc=(s0+s1)*.5, hs=(s1-s0)*.5; vec2 dq=abs(q-sc)-hs; float ds=max(dq.x,dq.y); col+=vec3(.95,.90,.80)*.26*fk*edge(.42,.0,ds)*step(0.,ds);
  float cu=min(q.x-0.,a-q.x)*0.+q.x; float fold=.5+.5*sin(q.x*95.+sin(q.y*3.)*1.2); float left=step(q.x,a*.040+.010*sin(q.y*5.)); float right=step(a*.968-.010*sin(q.y*4.),q.x); vec3 red=mix(hex(0x3c0610),hex(0xb3122c),step(.45,fold)); red=mix(red,hex(0xe0283a),step(.88,fold)); col=mix(col,red*(.55+.45*fk),max(left,right)); float vl=.075+.022*abs(sin(q.x*7.)); col=mix(col,mix(hex(0x3c0610),hex(0xa01028),step(.5,.5+.5*sin(q.x*70.)))*(.6+.4*fk),step(q.y,vl)); col=mix(col,hex(0xd8b25a)*.7,step(abs(q.y-vl),.005));
  if(ds<0.){ col=hex(0xe9e1d0)*fk*(.92+.08*N(q*.5).x); }
  vec2 pr=vec2(a*1.04,-.10); vec2 to=q-pr; float an=atan(to.y,to.x); float a0=atan(s0.y-pr.y,s0.x-pr.x), a1=atan(s1.y-pr.y,s1.x-pr.x); float lo=min(a0,a1),hi=max(a0,a1); float inb=smoothstep(lo-.02,lo+.02,an)*smoothstep(hi+.02,hi-.02,an); float st=.55+.45*N(vec2(an*3.2,floor(T*12.)*.05)).y; float len=length(to); col+=vec3(1.,.95,.84)*inb*st*.20*fk*edge(2.6,.0,len)*step(0.,ds);
  vec2 du=q*vec2(34.)+vec2(T*.18,-T*.10); float dd=length(fract(du)-.5-(vec2(h2(floor(du)),h2(floor(du)+9.))-.5)*.7); col+=inb*step(.62,h2(floor(du)+3.))*edge(.07,.03,dd)*.40*step(0.,ds);
  float gr=h2(floor(q*420.)+floor(T*12.)); col+=(gr-.5)*.07; float sr=step(.9965,h1(floor(q.x*240.)+floor(T*8.)*17.)); col+=sr*.10; return col; }`,
    /* episode 4: the town does not sleep */
    neon: `vec3 hue(float b){ return b<.36?hex(0x24f0ff):b<.70?hex(0xff2a9a):hex(0xffe53b); }
vec3 scene(vec2 q,float a){ float x=wx(q.x,a), y=q.y+S*.10; vec3 col=mix(hex(0x0b0626),hex(0x3a1070),edge(0.,.55,y)); col=mix(col,hex(0xc41f8c),edge(.45,.95,y)); col=mix(col,hex(0xff8a5c),edge(.86,1.15,y));
  float d=length(q-vec2(a*.30,.34-S*.05)); col=mix(col,hex(0xff4fb0),.35*edge(.50,.2,d)); float bars=step(.18+.5*sat((q.y-.24)*2.4),fract(q.y*22.)); col=mix(col,mix(hex(0xffe07a),hex(0xff3d94),sat((q.y-.10)*2.1)),edge(.232,.229,d)*bars);
  for(int i=0;i<3;i++){ float k=float(i); vec4 t=town(i,vec2(x*(1.05-k*.26)+k*.31+T*(.0008+k*.0012)+uM.x*(.006+k*.010),(q.y-(.40+k*.10)+S*(.03+k*.05))/(.42+k*.12))); vec3 b=mix(hex(0x5a1d86),hex(0x0d0622),k/2.)*(.7+.6*t.r); float fl=.7+.3*step(.12,h1(floor(t.b*40.)+floor(T*3.))); b=mix(b,hue(t.b)*fl,step(.4,t.g)); b=mix(b,hex(0xd0288f),(1.-k*.42)*.42*edge(.45,1.,q.y)); col=mix(col,b,edge(.28,.72,t.a)); if(t.a<.5&&i<2) col=mix(col,hex(0xc41f8c),.05); }
  for(int i=0;i<6;i++){ float k=float(i), dir=h1(k)>.5?1.:-1., yy=.16+h1(k*3.3)*.38; float u=fract(q.x/a*.6*dir+T*(.05+h1(k*2.)*.06)+h1(k*9.)); float l=edge(.90,1.,u)*step(u,.999); col=mix(col,dir>0.?hex(0xff5a6e):hex(0xfff3c0),l*edge(.0035,.0,abs(q.y-yy-sin(q.x*2.+k)*.006))); }
  float rn=rain(q,60.,2.8,1.1)*.4+rain(q+5.,30.,3.6,.8)*.5; col=mix(col,vec3(.70,.86,1.),rn*.42); col*=.94+.06*step(.5,fract(q.y*uH*.25)); return col; }`,
    /* episode 5: match point */
    sport: `vec3 scene(vec2 q,float a){ vec2 c=vec2(uC.x*a,uC.y), p=(q-c)*(a<1.?1.35:1.); float r=length(p), an=atan(p.y,p.x)/6.28318; float s=step(.5,fract(an*22.+T*.045)); vec3 col=mix(hex(0x08a3a8),hex(0x0cc4bb),s); col=mix(col,mix(hex(0x06627f),hex(0x077d93),s),edge(.66,.68,r+N(p*.4).x*.12)); col=mix(col,mix(hex(0xfff27a),hex(0xffd21f),s),edge(.42+K*.05,.41+K*.05,r+N(p*.5+2.).y*.10)); col=mix(col,hex(0xfffbe0),edge(.27+K*.04,.26+K*.04,r));
  vec2 g=q*58.; g.x+=mod(floor(g.y),2.)*.5; float dt=sat((r-.62)*1.0); col=mix(col,hex(0x043c5e),.75*step(length(fract(g)-.5),dt*.50)); float f=floor(T*12.); col=mix(col,vec3(1.),.75*rays(p,120.,floor(f/2.)*9.,.46,.40)); col=mix(col,hex(0x042b47),.7*rays(p,90.,floor(f/2.)*4.+7.,.72,.40)); return col+K*.08; }`,
    /* episode 6: the road goes over the hill */
    summer: `vec3 scene(vec2 q,float a){ float x=wx(q.x,a); vec3 col=mix(hex(0x1557d6),hex(0x3f9ff2),edge(0.,.42,q.y)); col=mix(col,hex(0xa6e6fb),edge(.36,.74,q.y));
  vec2 sc=vec2(a*.90,.10); float d=length(q-sc); col=mix(col,vec3(1.),.75*edge(.55,.0,d)); float fa=atan(q.y-sc.y,q.x-sc.x); col=mix(col,vec3(1.),.10*step(.55,fract(fa*3.+T*.01))*edge(1.3,.1,d));
  vec2 w=wisp(vec2(x*.7+T*.003,(q.y-.02)/.36)); col=mix(col,vec3(1.),w.y*.8);
  vec2 h=heap(vec2(x*.50+.44+T*.0024+uM.x*.004,(q.y-.02-S*.02)/.74)); vec3 hc=mix(hex(0x86b4ea),hex(0xcfe6fb),edge(.62,.66,h.x)); hc=mix(hc,vec3(1.),edge(.84,.87,h.x)); hc=mix(hc,hex(0xbfe6f8),edge(.45,.78,q.y)*.75); col=mix(col,hc,h.y);
  h=heap(vec2(x*.95+.10+T*.0050+uM.x*.008,(q.y-.36)/.44)); hc=mix(hex(0x9cc8f0),hex(0xe6f4ff),edge(.62,.66,h.x)); hc=mix(hc,vec3(1.),edge(.84,.87,h.x)); hc=mix(hc,hex(0xc8ecf8),edge(.55,.8,q.y)*.7); col=mix(col,hc,h.y);
  float m1=.735+.030*sin(q.x*2.1+1.)+.012*sin(q.x*7.); if(q.y>m1) col=mix(hex(0x4f9fd0),hex(0x6fbfe0),step(.5,N(q*.8).x)); float se=.775; if(q.y>se){ col=mix(hex(0x1c78c8),hex(0x3aa4dc),step(.55,N(vec2(q.x*.5,(q.y-se)*9.)).x)); col=mix(col,vec3(1.),step(.70,N(vec2(q.x*.7+T*.01,(q.y-se)*12.)).y)); }
  float g1=.838+.05*sin(q.x*1.5+2.2)+uM.x*.002; if(q.y>g1) col=mix(hex(0x3c9a4e),hex(0x58b85a),step(.5,N(vec2(q.x*.7,(q.y-g1)*3.)).x)); float g2=.905+.055*sin(q.x*1.2+4.6); if(q.y>g2) { col=mix(hex(0x2a7d43),hex(0x49a850),step(.48,N(vec2(q.x*.9+T*.02,(q.y-g2)*4.)).y)); } return col; }`,
  };
  const VERT = "#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }";

  function create(canvas) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) return null;
    let tex = null; const progs = {}, later = gl.getExtension("KHR_parallel_shader_compile");
    /* while the card is still building a picture the stage has its plain colour, nobody waits */
    const PLAIN = { burst: [0.72, 0.1, 0.33], road: [0.42, 0.16, 0.45], rainy: [0.3, 0.42, 0.62], cinema: [0.13, 0.12, 0.13], neon: [0.2, 0.06, 0.36], sport: [0.03, 0.55, 0.6], summer: [0.36, 0.66, 0.95], dusk: [0.5, 0.25, 0.48], dawn: [0.5, 0.25, 0.48] };
    const built = (P) => P.u || !later || gl.getProgramParameter(P.p, later.COMPLETION_STATUS_KHR);
    const unit = (n, w, h, data, soft) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); if (data instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, soft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, n === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    function program(name) {
      if (progs[name]) return progs[name]; const p = gl.createProgram(), v = compile(gl.VERTEX_SHADER, VERT), f = compile(gl.FRAGMENT_SHADER, HEAD + SCENES[name]); gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); return (progs[name] = { p, f, u: null, name });
    }
    function uniforms(P) {
      if (P.u) return P.u; if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { console.error("sky", P.name, gl.getShaderInfoLog(P.f)); P.bad = true; return (P.u = {}); }
      gl.useProgram(P.p); const u = (P.u = {}); for (const k of ["uR", "uO", "uH", "T", "S", "K", "uM", "uC", "uL"]) u[k] = gl.getUniformLocation(P.p, k); ["uCl", "uCt", "uNz"].forEach((k, i) => { const l = gl.getUniformLocation(P.p, k); if (l) gl.uniform1i(l, i); }); return u;
    }
    function init() {
      for (const k in progs) delete progs[k]; if (!tex) tex = { c: clouds(), t: town(), n: noise() }; unit(0, 0, 0, tex.c, false); unit(1, 0, 0, tex.t, false); unit(2, tex.n.n, tex.n.n, tex.n.d);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }
    init(); canvas.addEventListener("webglcontextlost", (e) => e.preventDefault()); canvas.addEventListener("webglcontextrestored", init);
    return {
      gl, names: Object.keys(SCENES), warm: (n) => program(n), scale: 1,
      ready: (n) => !!built(program(n)),
      /* one picture after another, so that the page never stops for them */
      warmAll(names) { const q = names.slice(), step = () => { while (q.length && built(program(q[0]))) q.shift(); if (q.length) setTimeout(step, 120); }; step(); },
      size(w, h, k) { const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); this.scale = k; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H); },
      /* list: { scene, top (px of the stage on the screen), h, cut: [topLeft, topRight, bottomLeft, bottomRight], s, k, cx, cy } */
      draw(list, t, m) { if (gl.isContextLost()) return; const k = this.scale; for (const b of list) { const P = program(b.scene); if (!built(P)) { const a0 = Math.max(0, Math.floor(Math.min(b.cut[0], b.cut[1]) * k)), a1 = Math.min(canvas.height, Math.ceil(Math.max(b.cut[2], b.cut[3]) * k)), c = PLAIN[b.scene]; if (c && a1 > a0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, canvas.height - a1, canvas.width, a1 - a0); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); } continue; } const u = uniforms(P); if (P.bad) continue; gl.useProgram(P.p); gl.uniform2f(u.uR, canvas.width, canvas.height); gl.uniform1f(u.uO, b.top * k); gl.uniform1f(u.uH, b.h * k); gl.uniform1f(u.T, t % 3600); gl.uniform1f(u.S, b.s || 0); gl.uniform1f(u.K, b.k || 0); gl.uniform2f(u.uM, m[0], m[1]); gl.uniform2f(u.uC, b.cx == null ? 0.5 : b.cx, b.cy == null ? 0.5 : b.cy); gl.uniform4f(u.uL, b.cut[0] * k, b.cut[1] * k, b.cut[2] * k, b.cut[3] * k);
        const lo = Math.max(0, Math.floor(Math.min(b.cut[0], b.cut[1]) * k)), hi = Math.min(canvas.height, Math.ceil(Math.max(b.cut[2], b.cut[3]) * k)); if (hi <= lo) continue; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, canvas.height - hi, canvas.width, hi - lo); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST); },
    };
  }
  window.SKY = { create, clouds, town };
})();
