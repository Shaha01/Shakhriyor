/* ==========================================================
   TUNNEL · engine
   WebGL 2 without libraries: tube → objects → pictures in the gates → what flies past → glow and motion blur.
   The page tells it where the guest is and how fast he flies; it only draws.
   ========================================================== */
(function () {
  "use strict";
  const TN = window.TN, { TAU, clamp, mix, smooth, rng } = TN.m;

  /* ---------- shaders of the objects ---------- */
  const PROP_VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
  layout(location=2) in vec3 iC; layout(location=3) in vec3 iX; layout(location=4) in vec3 iY; layout(location=5) in vec3 iZ; layout(location=6) in vec4 iCol; layout(location=7) in vec4 iO; // o: glow, picture, ring thickness, unused
  uniform mat4 uVP; out vec3 vP; out vec3 vN; out vec2 vT; out float vZ; out float vW; out float vH; flat out vec4 vCol; flat out vec4 vO;
  void main(){ vec3 p=aP, n=aN; if(iO.z>0.){ vec2 d=aP.xy; p=vec3(d*(1.+aN.x*iO.z/length(iX)),aN.z*iO.z/length(iZ)); n=vec3(d*aN.x,aN.z); }
    vec3 w=iC+iX*p.x+iY*p.y+iZ*p.z; vP=w; vN=normalize(normalize(iX)*n.x+normalize(iY)*n.y+normalize(iZ)*n.z); vT=aP.xy; vZ=aN.z; vW=aP.z; vH=aP.x*2.+aP.y*9.; vCol=iCol; vO=iO; gl_Position=uVP*vec4(w,1.); }`;
  const PROP_FS = `#version 300 es
  precision highp float; precision highp sampler2DArray; in vec3 vP; in vec3 vN; in vec2 vT; in float vZ; in float vW; in float vH; flat in vec4 vCol; flat in vec4 vO; uniform vec3 uAmb; uniform vec4 uFog; uniform vec4 uMix; uniform sampler2DArray uGl; out vec4 o;
  void main(){ float D=length(vP); vec3 v=vP/D, n=normalize(vN), c; float a=vCol.a; float f=1.-exp(-pow(D*uFog.w,1.6));
    if(vO.w>0.&&abs(vZ)>.9) discard;
    if(vO.y>-.5){ float t=texture(uGl,vec3(vT.x*.5+.5,.5-vT.y*.5,vO.y)).r; a*=t; c=vCol.rgb*(vO.x>0.?vO.x:1.); if(a<.02) discard; }
    else if(vO.y<-4.5){ vec2 q=vT*vec2(30.,3.2)*vec2(1.); vec2 g=abs(fract(q)-.5), w=fwidth(q); float m=max(smoothstep(.5-.09-w.x,.5-.09+w.x,g.x),smoothstep(.5-.09-w.y,.5-.09+w.y,g.y)); m=mix(m,.22,smoothstep(.25,.7,max(w.x,w.y))); a*=m; c=vCol.rgb*.9; if(a<.02) discard; }
    else if(vO.y<-3.5){ float r=length(vT); if(r>1.) discard; float z=sqrt(1.-r*r); float l=.35+.75*clamp(vT.y*.75+z*.55,0.,1.); c=vCol.rgb*l*vO.x; a=1.-smoothstep(1.-fwidth(r)*1.5,1.,r); } // the ball
    else if(vO.y<-2.5){ float r=length(vT); float core=1.-smoothstep(.5,.62,r); c=vCol.rgb*vO.x; a=core; c=mix(c,vec3(1.)*vO.x*.5,core*(1.-r)*.35); if(a<.02) discard; } // a lamp
    else { if(dot(n,v)>0.) n=-n; float up=n.y*.5+.5, l=.35+.65*up; float rim=pow(1.-abs(dot(n,v)),3.); c=vCol.rgb*(uAmb*(l*1.5)+uAmb*pow(max(-dot(n,v),0.),2.)*.8)+uAmb*rim*.10+vCol.rgb*vO.x; if(vO.w>0.){ float q=fract(sin(floor(vH)*78.2)*437.5); c*=mix(1.,.45+1.1*q,vO.w); a*=mix(1.,.6+.8*q,vO.w); a=min(a,1.)*mix(1.,1.-abs(vW),vO.w); } }
    c*=1.-uMix.x; a*=1.-uMix.x; c=mix(c,uFog.rgb,f); o=vec4(c*a,a); }`;
  const SCREEN_FS = `#version 300 es
  precision highp float; in vec3 vP; in vec2 vT; uniform sampler2D uPic; uniform vec4 uK; uniform vec4 uFog; uniform vec3 uGelC; out vec4 o; // uK: hole, time, kind, light
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main(){ float D=length(vP), f=1.-exp(-pow(D*uFog.w,1.6)); vec2 uv=vec2(vT.x*.5+.5,.5-vT.y*.5); vec3 c; float a=1.;
    if(uK.z<.5){ vec2 cell=floor(uv*vec2(64.,40.)); vec2 cc=(cell+.5)/vec2(64.,40.)-.5; float r=length(cc*vec2(1.6,1.)); float e=r+h(cell)*.16-uK.x*1.35; if(e<0.) discard; c=texture(uPic,uv).rgb; c=c*c*(1.05+.0*c); c+=(uGelC*3.+.4)*exp(-e*22.)*step(.001,uK.x); }
    else { float r=length(vT); // portrait: a disc of light with the man in front of it
      vec2 q=vec2(vT.x*1.16,vT.y*1.16); vec4 m=texture(uPic,vec2(q.x*.5+.5,1.-(q.y*.5+.545)*.97)); float in1=step(abs(q.x),.98)*step(q.y,.99); float low=smoothstep(1.,.985,r)+step(0.,vT.y); m*=in1*clamp(low,0.,1.); 
      float ring=smoothstep(.93,.90,r); vec3 bg=mix(vec3(.02,.06,.24),vec3(1.05,.50,.20),smoothstep(-.9,.9,-vT.y+vT.x*.35))*ring*.75; float hoop=exp(-pow((r-.93)*46.,2.)); c=bg+vec3(1.,.62,.3)*hoop*4.; a=max(ring,hoop);
      vec3 man=m.a>0.?m.rgb/m.a:vec3(0.); man=man*man*1.25; c=mix(c,man,m.a); a=max(a,m.a); a*=1.-uK.x; if(a<.01) discard; }
    c=mix(c*uK.w,uFog.rgb,f*.8); o=vec4(c*a,a); }`;
  /* what flies past: x along, angle, radius, own number; length grows with the real speed */
  const DUST_VS = `#version 300 es
  precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 iS;
  uniform mat4 uVP; uniform vec3 uCam; uniform vec4 uD; uniform vec4 uC; uniform vec4 uB; uniform vec2 uRes; // uD: camera s, speed, world time, kind; uB: half width, floor, ceiling, pixel size
  ${TN.VS_PATH}
  out vec2 vQ; out vec4 vK;
  void main(){ float L=uD.w==2.?46.:uD.w==3.||uD.w==4.?60.:96., sp=uD.y, tw=uD.z, kind=uD.w; float s=uD.x-3.+mod(iS.x*L-uD.x*1.,L); float hgt=uB.z-uB.y, x, y; vec3 vel=vec3(0.); float br=1., wid=.012;
    x=(iS.y*2.-1.)*uB.x*.94; y=uB.y+iS.z*hgt;
    if(kind<.5){ float a=iS.y*6.2832, r=mix(.55,.96,iS.z); x=cos(a)*r*uB.x; y=mix(uB.y,uB.z,.5)+sin(a)*r*hgt*.5; br=smoothstep(4.,34.,abs(sp))*1.5; }
    else if(kind<1.5){ float life=fract(iS.w*7.+tw*1.6); x=(iS.y<.5?-1.:1.)*(2.2+iS.z*1.6)+(iS.w-.5)*life*2.; y=uB.y+.05+life*(1.-life)*(2.+iS.z*4.); vel=vec3((iS.w-.5)*2.,(1.-2.*life)*5.,3.); br=smoothstep(6.,40.,abs(sp))*(1.-life)*3.2; wid=.014; }
    else if(kind<2.5){ y=uB.y+mod(iS.z*hgt-tw*(8.+iS.w*3.),hgt); vel=vec3(.6,-9.5,0.); br=.75+.5*iS.w; wid=.0085; }
    else if(kind<3.5){ x+=sin(tw*.3+iS.w*40.)*.5; y+=sin(tw*.22+iS.w*90.)*.5; br=.5+.8*iS.w; wid=.012; }
    else { y=uB.y+mod(iS.z*hgt-tw*(.5+iS.w*.5),hgt); x+=sin(tw*.9+iS.w*40.)*.7; vel=vec3(cos(tw*.9+iS.w*40.)*.6,-.7,0.); br=.75; wid=.022+.02*fract(iS.w*13.); }
    float fast=smoothstep(4.,30.,abs(sp)); float fade=smoothstep(0.,2.5+fast*18.,s-uD.x+3.)*mix(1.,.45,fast)*smoothstep(L-3.,L-20.,s-uD.x);
    vec3 R=pf(1,s), U=pf(2,s), T=cross(U,R), A=pf(0,s)+R*x+U*y-uCam; float sh=kind==2.?.030:kind==4.?.012:.034; vec3 dv=(R*vel.x+U*vel.y)*uC.a+T*(sp+vel.z); vec3 B=A+dv*sh+normalize(dv+T*.001)*wid*1.2;
    vec4 a=uVP*vec4(A,1.), b=uVP*vec4(B,1.); if(a.w<.2||b.w<.2){ gl_Position=vec4(2.,2.,2.,1.); return; }
    vec2 pa=a.xy/a.w*uRes, pb=b.xy/b.w*uRes, d=pb-pa; float l=length(d); d=l>.001?d/l:vec2(0.,1.); vec4 p=aQ.y<.5?a:b; float w=wid*uB.w/p.w, w1=max(w,1.1); vec2 off=vec2(-d.y,d.x)*aQ.x*w1+d*(aQ.y*2.-1.)*w1; p.xy+=off/uRes*p.w; gl_Position=p;
    vQ=vec2(aQ.x,aQ.y); vK=vec4(uC.rgb*br*(w/w1)*fade*mix(1.,.45,smoothstep(20.,400.,l)),kind); if(kind<.5&&iS.w>.6) vK.rgb=vK.rgb*vec3(1.5,.35,.6); }`;
  const DUST_FS = `#version 300 es
  precision highp float; in vec2 vQ; in vec4 vK; uniform float uWp; out vec4 o; void main(){ float e=1.-abs(vQ.x); float k=smoothstep(0.,.55,e); if(vK.a<3.5) k*=smoothstep(0.,.35,vQ.y)*smoothstep(1.,.8,vQ.y)*.6+.4; o=vec4(vK.rgb*k*(1.-uWp*.9),0.); }`;
  /* the sky behind the exit */
  const SKY_FS = `#version 300 es
  precision highp float; in vec2 vT; uniform mat3 uRay; uniform vec4 uSun; uniform vec3 uAt; uniform sampler2D uNz; out vec4 o; // uAt: place over the clouds, height
  float fb(vec2 p){ return texture(uNz,p).r*.55+texture(uNz,p*2.7+.3).g*.28+texture(uNz,p*7.3+.7).b*.17; }
  void main(){ vec3 d=normalize(uRay*vec3(vT,1.)); float up=d.y, su=max(dot(d,uSun.xyz),0.); vec3 c=mix(vec3(1.05,.32,.11),vec3(.40,.17,.42),smoothstep(-.01,.17,up)); c=mix(c,vec3(.055,.085,.34),smoothstep(.10,.46,up)); c=mix(c,vec3(.010,.022,.12),smoothstep(.40,1.,up)); c+=vec3(1.2,.36,.08)*pow(su,11.)*.55+vec3(1.9,.85,.32)*pow(su,120.)*.9+vec3(9.,6.2,3.6)*smoothstep(.9991,.9995,su);
    if(up>.012){ vec2 q=d.xz/(up+.05)*.055+uAt.xy*.0006; float n=fb(q), m=fb(q+uSun.xz*.012); float a=smoothstep(.50,.72,n)*smoothstep(.012,.12,up)*.85; c=mix(c,mix(vec3(.13,.09,.27),vec3(1.25,.42,.24),clamp((n-m)*7.+.42+su*.35,0.,1.)),a); }
    for(int i=0;i<4;i++){ float h=uAt.z+float(i)*2.6; float y=up+.004; if(y<0.){ vec2 q=d.xz/(-y)*h*.0038+uAt.xy*.0038; float dist=h/(-y); float n=fb(q), m=fb(q+uSun.xz*.016); float a=smoothstep(.62-float(i)*.10,.70-float(i)*.06,n); vec3 k=mix(vec3(.050,.050,.17),vec3(1.10,.40,.27),clamp((n-m)*8.+.36+su*.42,0.,1.)); k=mix(k,vec3(.95,.30,.14)*(.5+.6*su),1.-exp(-dist*.0040)); c=mix(c,k,a*(i==3?1.:.9)*smoothstep(0.,-.02,up)); } }
    o=vec4(c*uSun.w,1.); }`;
  const FULL_VS = `#version 300 es
  layout(location=0) in vec2 aG; out vec2 vT; void main(){ vT=aG; gl_Position=vec4(aG,1.,1.); }`;
  const DOWN_FS = `#version 300 es
  precision highp float; in vec2 vT; uniform sampler2D uT; uniform vec3 uPx; out vec4 o; void main(){ vec2 p=vT*.5+.5; vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; vec3 t=texture(uT,p+d*uPx.xy).rgb; if(uPx.z>.5){ float l=max(t.r,max(t.g,t.b)); t*=smoothstep(.55,2.4,l)*.9+.02; t/=1.+l*.05; } c+=t; } o=vec4(c*.25,1.); }`;
  const UP_FS = `#version 300 es
  precision highp float; in vec2 vT; uniform sampler2D uT; uniform vec3 uPx; out vec4 o; void main(){ vec2 p=vT*.5+.5; vec3 c=texture(uT,p).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uT,p+d*uPx.xy).rgb*2.; } for(int i=0;i<4;i++){ vec2 d=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.); c+=texture(uT,p+d*uPx.xy*2.).rgb; } o=vec4(c/16.*uPx.z,1.); }`;
  const POST_FS = `#version 300 es
  precision highp float; in vec2 vT; uniform sampler2D uT, uB; uniform vec4 uK; uniform vec4 uC; uniform vec2 uE; out vec4 o; // uK: vanishing point, speed blur, bloom; uC: time, exposure, aspect, smooth edges; uE: one pixel
  float lum(vec3 c){ c=c/(1.+max(c.r,max(c.g,c.b))); return sqrt(dot(c,vec3(.299,.587,.114))); }
  vec3 fx(vec2 p){ float a=lum(texture(uT,p+vec2(-1.,-1.)*uE).rgb),b=lum(texture(uT,p+vec2(1.,-1.)*uE).rgb),c=lum(texture(uT,p+vec2(-1.,1.)*uE).rgb),d=lum(texture(uT,p+uE).rgb); vec3 M=texture(uT,p).rgb; float m=lum(M), lo=min(m,min(min(a,b),min(c,d))), hi=max(m,max(max(a,b),max(c,d))); if(hi-lo<max(.05,hi*.12)) return M;
    vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float q=max((a+b+c+d)*.03,.008), k=1./(min(abs(g.x),abs(g.y))+q); g=clamp(g*k,-7.,7.)*uE; vec3 A=.5*(texture(uT,p+g*(1./3.-.5)).rgb+texture(uT,p+g*(2./3.-.5)).rgb), B=A*.5+.25*(texture(uT,p-g*.5).rgb+texture(uT,p+g*.5).rgb); float l=lum(B); return l<lo||l>hi?A:B; }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec2 p=vT*.5+.5, d=p-uK.xy; float r=length(d*vec2(uC.z,1.)); vec3 c;
    if(uK.z>.004){ float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float a=uK.z*smoothstep(.12,1.15,r); c=vec3(0.); float w=0.; for(int i=0;i<7;i++){ float k=(float(i)+n)/7.; vec2 q=p-d*a*k; vec3 t=texture(uT,q).rgb; t.r=mix(t.r,texture(uT,q-d*a*.10).r,.8); c+=t; w+=1.; } c/=w; }
    else c=uC.w>.5?fx(p):texture(uT,p).rgb;
    c+=texture(uB,p).rgb*uK.w; c*=uC.y*(1.-.34*smoothstep(.45,1.35,length(vT*vec2(1.,.92)))); c=aces(c); c=pow(c,vec3(1./2.2)); float g=fract(sin(dot(gl_FragCoord.xy+uC.x*61.,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*.018; o=vec4(c,1.); }`;

  TN.engine = function (canvas, world, props, opt) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    const hdr = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), aniso = gl.getExtension("EXT_texture_filter_anisotropic"), par = gl.getExtension("KHR_parallel_shader_compile");
    gl.getExtension("OES_texture_float_linear");

    /* ---------- programs: all compiled in parallel, linked before the page opens ---------- */
    const mk = (vs, fs) => { const p = gl.createProgram(), a = gl.createShader(gl.VERTEX_SHADER), b = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(a, vs); gl.shaderSource(b, fs); gl.compileShader(a); gl.compileShader(b); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; };
    const fin = (o, name) => { if (o.u) return o; if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { console.error("shader " + name, gl.getShaderInfoLog(o.a), gl.getShaderInfoLog(o.b), gl.getProgramInfoLog(o.p)); o.bad = true; } o.u = {}; const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(o.p, i).name.replace(/\[0\]$/, ""); o.u[q] = gl.getUniformLocation(o.p, q); } return o; };
    const kinds = [...new Set(world.secs.map((e) => e.id))], P = { prop: mk(PROP_VS, PROP_FS), screen: mk(PROP_VS, SCREEN_FS), dust: mk(DUST_VS, DUST_FS), sky: mk(FULL_VS, SKY_FS), down: mk(FULL_VS, DOWN_FS), up: mk(FULL_VS, UP_FS), post: mk(FULL_VS, POST_FS) };
    kinds.forEach((k) => { P["w_" + k] = mk(TN.walls.VS, TN.walls.fs(k)); }); P.wire = mk(TN.walls.VS, TN.walls.WIRE);
    const ready = () => !par || Object.values(P).every((o) => gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR));

    /* ---------- textures ---------- */
    const tex = (target, min, mag, wrap) => { const t = gl.createTexture(); gl.bindTexture(target, t); gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap); return t; };
    const T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, best = (t) => aniso && gl.texParameterf(t, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    const tPath = tex(T2, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, gl.RGBA32F, world.w, 3, 0, gl.RGBA, gl.FLOAT, world.data);
    const tShape = tex(T2, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, gl.RGBA32F, TN.SHAPE_N, TN.shapeNames.length * 2, 0, gl.RGBA, gl.FLOAT, TN.shapeData());
    const tNoise = tex(T2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); { const n = 256, d = new Uint8Array(n * n * 4), R = rng(7); for (let c = 0; c < 4; c++) { const f = new Float32Array(n * n); let amp = 1; for (let g = 4; g <= 128; g *= 2, amp *= 0.55) { const v = Float32Array.from({ length: g * g }, R); for (let y = 0; y < n; y++) { const fy = y / n * g, y0 = Math.floor(fy), ky = fy - y0, sy = ky * ky * (3 - 2 * ky), a = (y0 % g) * g, b = ((y0 + 1) % g) * g; for (let x = 0; x < n; x++) { const fx = x / n * g, x0 = Math.floor(fx), kx = fx - x0, sx = kx * kx * (3 - 2 * kx), x1 = (x0 + 1) % g; f[y * n + x] += amp * mix(mix(v[a + x0], v[a + x1], sx), mix(v[b + x0], v[b + x1], sx), sy); } } } let lo = 1e9, hi = -1e9; f.forEach((q) => { lo = Math.min(lo, q); hi = Math.max(hi, q); }); f.forEach((q, i) => (d[i * 4 + c] = (q - lo) / (hi - lo) * 255)); } gl.texImage2D(T2, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(T2); best(T2); }
    const array = (w, h, n, one) => { const t = tex(TA, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texStorage3D(TA, Math.floor(Math.log2(Math.max(w, h))) + 1, one ? gl.R8 : gl.RGBA8, w, h, n); best(TA); return t; };
    const tGlyph = array(256, 256, 66, true), tFilm = array(512, 320, 9, false);
    const layer = (t, i, cv, one) => { gl.bindTexture(TA, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage3D(TA, 0, 0, 0, i, cv.width, cv.height, 1, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, cv); };
    const black = tex(T2, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    /* a picture for a gate: first the still, then frames of the recording */
    const picture = () => { const t = tex(T2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([4, 4, 8, 255])); gl.generateMipmap(T2); best(T2); return { t, w: 0, ok: false }; };
    const upload = (p, src, video) => { gl.bindTexture(T2, p.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !video); gl.texImage2D(T2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(T2); p.ok = video ? 2 : 1; };

    /* ---------- shapes ---------- */
    const vao = (attrs) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attrs.forEach(([loc, data, n, idx]) => { const b = gl.createBuffer(); if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW); } else { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); } }); return v; };
    const RINGS = 150, SN = TN.SHAPE_N; const grid = (() => { const a = new Float32Array(SN * (RINGS + 1) * 2), id = new Uint16Array((SN - 1) * RINGS * 6); let k = 0; for (let r = 0; r <= RINGS; r++) for (let i = 0; i < SN; i++) a.set([i, r / RINGS], (r * SN + i) * 2); for (let r = 0; r < RINGS; r++) for (let i = 0; i < SN - 1; i++) { const q = r * SN + i; id.set([q, q + 1, q + SN, q + 1, q + SN + 1, q + SN], k); k += 6; } return { v: vao([[0, a, 2], [0, id, 0, true]]), n: k }; })();
    const full = vao([[0, new Float32Array([-1, -1, 3, -1, -1, 3]), 2]]);
    const MAXI = 1400, STR = 20, idata = new Float32Array(MAXI * STR), ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, idata.byteLength, gl.DYNAMIC_DRAW);
    const inst = (pos, nor) => { const v = vao([[0, new Float32Array(pos), 3], [1, new Float32Array(nor), 3]]); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); return { v, n: pos.length / 3 }; };
    const bindInst = (off) => { gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); [[2, 3, 0], [3, 3, 3], [4, 3, 6], [5, 3, 9], [6, 4, 12], [7, 4, 16]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STR * 4, (off * STR + o) * 4); gl.vertexAttribDivisor(l, 1); }); };
    const GEO = [];
    { const p = [], n = []; [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].forEach(([ax, d]) => { const c = (a, b) => { const q = [0, 0, 0]; q[ax] = d; q[(ax + 1) % 3] = a; q[(ax + 2) % 3] = b; return q; }, nn = [0, 0, 0]; nn[ax] = d; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { p.push(...c(a, b)); n.push(...nn); }); }); GEO[0] = inst(p, n); }
    { const p = [], n = [], K = 18; for (let i = 0; i < K; i++) { const a = i / K * TAU, b = (i + 1) / K * TAU, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; [[A, -1], [B, -1], [B, 1], [A, -1], [B, 1], [A, 1]].forEach(([q, y]) => { p.push(q[0], y, q[1]); n.push(q[0], 0, q[1]); }); [1, -1].forEach((y) => { p.push(0, y, 0, A[0], y, A[1], B[0], y, B[1]); n.push(0, y, 0, 0, y, 0, 0, y, 0); }); } GEO[1] = inst(p, n); }
    { const p = [], n = [], K = 72, J = 8; for (let i = 0; i < K; i++) for (let j = 0; j < J; j++) { const v = (a, b) => { const t = a / K * TAU, q = b / J * TAU; p.push(Math.cos(t), Math.sin(t), 0); n.push(Math.cos(q), 0, Math.sin(q)); }; v(i, j); v(i + 1, j); v(i + 1, j + 1); v(i, j); v(i + 1, j + 1); v(i, j + 1); } GEO[2] = inst(p, n); }
    GEO[3] = inst([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1]);
    const DN = 520, dustV = (() => { const R = rng(5), d = new Float32Array(DN * 4).map(() => R()), v = vao([[0, new Float32Array([-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1]), 2], [1, d, 4]]); gl.vertexAttribDivisor(1, 1); return v; })();

    /* ---------- targets ---------- */
    let W = 0, H = 0, scene = null, bloom = [], ms = 0; const IF = hdr ? gl.RGBA16F : gl.RGBA8, TY = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const target = (w, h) => { const t = tex(T2, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(T2, 0, IF, w, h, 0, gl.RGBA, TY, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); return { t, f, w, h }; };
    const drop = (o) => { if (!o) return; gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.rf) { gl.deleteFramebuffer(o.rf); gl.deleteRenderbuffer(o.rc); } if (o.rd) gl.deleteRenderbuffer(o.rd); };
    function size(w, h, samples) {
      w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (w === W && h === H && samples === ms) return; W = w; H = h; ms = samples; canvas.width = w; canvas.height = h; drop(scene); bloom.forEach(drop); scene = target(w, h);
      const rb = (fmt) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); return r; };
      if (samples) { scene.rf = gl.createFramebuffer(); scene.rc = rb(IF); scene.rd = rb(gl.DEPTH_COMPONENT24); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.rf); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, scene.rd); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { W = 0; return size(w, h, 0); } }
      else { scene.rd = rb(gl.DEPTH_COMPONENT24); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, scene.rd); }
      bloom = []; for (let i = 0, a = w, b = h; i < 5; i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); bloom.push(target(a, b)); }
    }

    /* ---------- one frame ---------- */
    const V = new Float32Array(16), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, addS = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const use = (o) => { gl.useProgram(o.p); return o.u; }, bind = (unit, target, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); if (loc) gl.uniform1i(loc, unit); };
    let fog = [0, 0, 0, 0.01], amb = [0, 0, 0], F = null;
    const project = (x) => { const d = [x[0] - F.cam[0], x[1] - F.cam[1], x[2] - F.cam[2]], w = dot(d, F.f); return { x: (dot(d, F.r) * F.px / w + F.sh[0]), y: (dot(d, F.u) * F.py / w + F.sh[1]), w }; };

    function camera(st) {
      const a = world.frame(st.s), ah = world.frame(st.s + 9 + Math.min(12, Math.abs(st.v) * 0.12)), off = clamp(-a.k * st.v * 0.45, -1.3, 1.3) + st.ox, cam = addS(addS(a.p, a.r, off), a.u, st.oy);
      const to = addS(addS(ah.p, ah.r, off * 0.4 + st.lx), ah.u, st.oy * 0.6 + st.ly); let f = norm([to[0] - cam[0], to[1] - cam[1], to[2] - cam[2]]); f = norm([mix(a.f[0], f[0], 0.72), mix(a.f[1], f[1], 0.72), mix(a.f[2], f[2], 0.72)]);
      let r = norm(cross(f, a.u)), u = cross(r, f); const roll = st.roll, c = Math.cos(roll), z = Math.sin(roll); const r2 = [0, 1, 2].map((i) => r[i] * c + u[i] * z), u2 = [0, 1, 2].map((i) => u[i] * c - r[i] * z); r = r2; u = u2;
      const py = 1 / Math.tan(st.fov * Math.PI / 360), px = py / (W / H), n = 0.12, fr = 420, sh = st.shift; const A = (fr + n) / (n - fr), B = 2 * fr * n / (n - fr); F = { cam, f, r, u, px, py, sh, s: st.s };
      // clip = P * view, positions are given relative to the camera; the lens is shifted by sh
      for (let i = 0; i < 3; i++) { V[i * 4] = r[i] * px + f[i] * sh[0]; V[i * 4 + 1] = u[i] * py + f[i] * sh[1]; V[i * 4 + 2] = -f[i] * A; V[i * 4 + 3] = f[i]; } V[12] = 0; V[13] = 0; V[14] = B; V[15] = 0; return a;
    }

    function fillProps(st) {
      const lists = [[], [], [], [], [], []], from = st.s - 5, to = st.s + Math.min(170, 2.6 / fog[3]); let n = 0;
      for (const p of props) { if (p.s < from - 3) continue; if (p.s > to) break; if (p.lamp != null && st.lights <= p.lamp) continue; const q = p.per ? Math.abs(st.v) / p.per : 0; lists[q > 0.9 ? (q > 1.2 ? 4 : 4 + p.k) : p.k].push(p); } // 4, 5: boxes and cylinders in motion blur
      if (st.ball) lists[3].push(st.ball);
      if (st.mute === "props") lists.forEach((l) => (l.length = 0)); const batches = []; // mute: only for the flash counter
      for (let k = 0; k < 6; k++) { const L = lists[k]; L.sort((a, b) => (b.s + b.z) - (a.s + a.z)); batches.push({ k: k % 4, off: n, n: 0 });
        for (const p of L) { if (n >= MAXI) break; const e = world.frame(p.s), i = n * STR; let c = p.c, al = p.al, em = p.em, z = p.z, x = p.x, y = p.y, melt = 0;
          if (p.per) { const h = smooth(0.9, 1.8, Math.abs(st.v) / p.per); if (h > 0) { melt = h; al = mix(1, (p.per > 4.7 ? 0.5 : p.col[0] < 0.05 ? 0 : 0.44) * smooth(44, 26, p.s - st.s), h); if (al < 0.02) continue; c = mix(c, p.per, h); } }
          if (p.sway != null) { x += Math.sin(st.tw * 1.3 + p.sway) * 0.05; y += Math.sin(st.tw * 0.9 + p.sway * 2) * 0.02; al *= 1 - smooth(9, 17, Math.abs(st.v)); if (al < 0.02) continue; }
          if (p.keep) { al *= 1 - smooth(p.keep, p.keep * 1.7, Math.abs(st.v)); if (al < 0.02) continue; }
          if (p.bulb != null) em *= 0.75 + 0.35 * Math.sin(st.tw * 2.2 - p.bulb * 0.55);
          let rot = p.rot + (p.spin ? st.tw * 0.9 * p.spin : 0), cr = Math.cos(rot), sr = Math.sin(rot);
          const C = [0, 1, 2].map((j) => e.p[j] + e.r[j] * x + e.u[j] * y + e.f[j] * z - F.cam[j]), X = [0, 1, 2].map((j) => (e.r[j] * cr + e.u[j] * sr) * p.a), Y = [0, 1, 2].map((j) => (e.u[j] * cr - e.r[j] * sr) * p.b), Z = [0, 1, 2].map((j) => e.f[j] * (p.k === 2 ? 1 : c || 0.001));
          idata.set(C, i); idata.set(X, i + 3); idata.set(Y, i + 6); idata.set(Z, i + 9); idata.set(melt ? [mix(p.col[0], p.col[0] * 0.84, melt), mix(p.col[1], 0.03 + p.col[0] * 0.31, melt), mix(p.col[2], 0.03 + p.col[0] * 0.29, melt)] : p.col, i + 12); idata[i + 15] = al; idata[i + 16] = em; idata[i + 17] = p.tex; idata[i + 18] = p.k === 2 ? c : 0; idata[i + 19] = melt; n++; batches[k].n++; } }
      gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, idata.subarray(0, n * STR)); return batches;
    }

    /* how many samples a blurred texture may take: at speed the blur along the flight is long and hides the difference */
    let tapN = 0; const taps = (n) => { if (!aniso || n === tapN) return; tapN = n; gl.bindTexture(T2, tNoise); gl.texParameterf(T2, aniso.TEXTURE_MAX_ANISOTROPY_EXT, n); };
    function draw(st) {
      if (gl.isContextLost()) return; const secs = world.secs, me = world.secAt(st.s), nx = secs[me.i + 1], k = nx ? smooth(7, 0, me.s1 - st.s) : 0; const lerpA = (a, b) => a.map((q, i) => mix(q, b[i], k));
      fog = nx ? lerpA(me.fog, nx.fog) : me.fog.slice(); amb = nx ? lerpA(me.amb, nx.amb) : me.amb.slice(); if (st.warp > 0) { fog = fog.map((q, i) => mix(q, [0.02, 0.012, 0.06, 0.008][i], st.warp)); }
      camera(st); const fb = ms ? scene.rf : scene.f; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const last = secs[secs.length - 1], far = Math.min(210, 3.1 / fog[3]);
      /* the wall, stretch by stretch, nearest first */
      gl.activeTexture(gl.TEXTURE2); taps(Math.round(mix(8, 2, smooth(6, 40, Math.abs(st.v))))); gl.bindVertexArray(grid.v);
      for (const e of secs) { const a = Math.max(e.s0, st.s - 3), b = Math.min(e.s1, st.s + far); if (b <= a) continue; const w = P["w_" + e.id], o = use(w), pr = secs[Math.max(0, e.i - 1)], g = st.gels[e.i] || [0, 0, 0];
        gl.uniform4f(o.uRange, a, b, pr.sh, e.sh); gl.uniform4f(o.uMorph, e.s0, 18, e.tw, e.s1); gl.uniform3fv(o.uCam, F.cam); gl.uniformMatrix4fv(o.uVP, false, V); gl.uniform1f(o.uWob, e.id === "weather" ? 1.15 : 0); gl.uniform1f(o.uWT, st.tw); gl.uniform2f(o.uPathI, world.S0, world.w);
        gl.uniform4f(o.uS, e.s0, e.s1, st.v, st.tw); gl.uniform4fv(o.uFog, fog); gl.uniform4f(o.uGel, g[0], g[1], g[2], e.s1); gl.uniform4f(o.uMix, st.warp, st.flash, st.flashAt, 1); gl.uniform3f(o.uVp, (st.shift[0] * 0.5 + 0.5) * W, (st.shift[1] * 0.5 + 0.5) * H, H); gl.uniform1f(o.uVt, st.t % 1000); if (o.uHit) gl.uniform4fv(o.uHit, e.id === "f1" ? [0, 0, 0, world.frame(st.s + 26).k] : e.id === "cinema" ? st.film : st.hit);
        bind(0, T2, tPath, o.uPath); bind(1, T2, tShape, o.uShape); bind(2, T2, tNoise, o.uNz); if (o.uTx) bind(3, TA, e.id === "cinema" ? tFilm : tGlyph, o.uTx);
        gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0); }
      if (st.s + 220 > last.s1) { // the sky at the end, only where no wall covers it
        taps(3); gl.depthMask(false); const o = use(P.sky), e = world.frame(last.s1 + 60), w = 1 / F.px, h = 1 / F.py; gl.uniformMatrix3fv(o.uRay, false, [F.r[0] * w, F.r[1] * w, F.r[2] * w, F.u[0] * h, F.u[1] * h, F.u[2] * h, F.f[0] - F.r[0] * w * F.sh[0] - F.u[0] * h * F.sh[1], F.f[1] - F.r[1] * w * F.sh[0] - F.u[1] * h * F.sh[1], F.f[2] - F.r[2] * w * F.sh[0] - F.u[2] * h * F.sh[1]]);
        const sun = norm([e.f[0] + e.r[0] * 0.10, e.f[1] + 0.085, e.f[2] + e.r[2] * 0.10]); gl.uniform4f(o.uSun, ...sun, 0.62); gl.uniform3f(o.uAt, F.cam[0] + e.f[0] * (st.s * 3 + st.tw * 7), F.cam[2] + e.f[2] * (st.s * 3 + st.tw * 7), 24); bind(0, T2, tNoise, o.uNz); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      }
      const kn = secs.find((e) => e.id === "kana"), glow = smooth(9, 20, Math.abs(st.v)) * (1 - st.warp); // light trails of the lanterns
      if (kn && glow > 0.01 && st.s < kn.s1 && st.s + far > kn.s0) { const o = use(P.wire), a = Math.max(kn.s0 + 10, st.s - 3), b = Math.min(kn.s1 - 8, st.s + far), sh = TN.shapeNames.indexOf("wire"); if (b > a) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniform4f(o.uRange, a, b, sh, sh); gl.uniform4f(o.uMorph, a, 1, 0, 0); gl.uniform3fv(o.uCam, F.cam); gl.uniformMatrix4fv(o.uVP, false, V); gl.uniform1f(o.uWob, 0); gl.uniform1f(o.uWT, 0); gl.uniform2f(o.uPathI, world.S0, world.w); gl.uniform4f(o.uS, kn.s0 + 10, kn.s1 - 8, st.v, glow); gl.uniform4fv(o.uFog, fog); bind(0, T2, tPath, o.uPath); bind(1, T2, tShape, o.uShape); gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.disable(gl.BLEND); } }
      /* objects */
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const bt = fillProps(st), o = use(P.prop); gl.uniformMatrix4fv(o.uVP, false, V); gl.uniform3fv(o.uAmb, amb); gl.uniform4fv(o.uFog, fog); gl.uniform4f(o.uMix, st.warp, 0, 0, 0); bind(0, TA, tGlyph, o.uGl);
      const go = (b) => { if (b.n) { gl.bindVertexArray(GEO[b.k].v); bindInst(b.off); gl.drawArraysInstanced(gl.TRIANGLES, 0, GEO[b.k].n, b.n); } }; gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); go(bt[0]); go(bt[1]); gl.depthMask(false); go(bt[4]); go(bt[5]); gl.depthMask(true); gl.disable(gl.CULL_FACE); go(bt[2]);
      /* pictures in the gates, far to near */
      const S = TN.SCREEN, sc = use(P.screen); gl.uniformMatrix4fv(sc.uVP, false, V); gl.uniform4fv(sc.uFog, fog);
      for (let i = st.screens.length - 1; i >= 0; i--) { const q = st.screens[i]; if (q.s < st.s - 0.3 || q.s > st.s + far) continue; const e = world.frame(q.s), hw = q.man ? q.size : S.w, hh = q.man ? q.size : S.h, y = q.man ? q.y : S.y; const hole = q.man ? smooth(5.2, 1.2, q.s - st.s) : smooth(4.1, 0.3, q.s - st.s); if (hole > 0.995 || st.warp > 0.9) continue;
        const j = (MAXI - 1) * STR; idata.set([0, 1, 2].map((x) => e.p[x] + e.u[x] * y + e.r[x] * (q.x || 0) - F.cam[x]), j); idata.set(e.r.slice(0, 3).map((x) => x * hw), j + 3); idata.set(e.u.slice(0, 3).map((x) => x * hh), j + 6); idata.set(e.f, j + 9); idata.set([1, 1, 1, 1, 0, 0, 0, 0], j + 12); gl.bindVertexArray(GEO[3].v); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, j * 4, idata, j, STR); bindInst(MAXI - 1);
        bind(0, T2, q.pic.t, sc.uPic); gl.uniform4f(sc.uK, Math.max(hole, st.warp), st.tw, q.man ? 1 : 0, 1.05); gl.uniform3fv(sc.uGelC, q.gel); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 1); }
      use(P.prop); go(bt[3]);
      /* what flies past */
      if (st.dust > 0) { gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); const u = use(P.dust), e = me, box = { start: [4.4, -4.2, 4.2], f1: [4.9, -2.7, 4], weather: [6, -6, 6], cinema: [5, -5, 5], night: [3.9, -3, 8], pong: [7, -3, 3.5], kana: [6, -3, 6.5], hall: [7, -3.5, 9], exit: [5, -5, 5] }[e.id] || [5, -5, 5]; const out = Math.max(0, 1 - Math.max(0, st.s - last.s1 + 10) / 20);
        gl.uniformMatrix4fv(u.uVP, false, V); gl.uniform3fv(u.uCam, F.cam); gl.uniform4f(u.uD, st.s, st.v, st.tw, e.dust[3]); gl.uniform4f(u.uC, e.dust[0] * out, e.dust[1] * out, e.dust[2] * out, st.slow); gl.uniform4f(u.uB, box[0], box[1], box[2], H * 0.5 * F.py); gl.uniform2f(u.uRes, W / 2, H / 2); gl.uniform1f(u.uWp, st.warp); gl.uniform2f(u.uPathI, world.S0, world.w); bind(0, T2, tPath, u.uPath); gl.bindVertexArray(dustV); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(DN * st.dust * ({ 1: 0.35, 2: e.id === "night" ? 0.6 : 1, 3: 0.3, 4: 0.28 }[e.dust[3]] || 0.55))); gl.depthMask(true); }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.rf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      /* glow */
      gl.bindVertexArray(full); let d = use(P.down); for (let i = 0; i < bloom.length; i++) { const src = i ? bloom[i - 1] : scene; gl.bindFramebuffer(gl.FRAMEBUFFER, bloom[i].f); gl.viewport(0, 0, bloom[i].w, bloom[i].h); bind(0, T2, src.t, d.uT); gl.uniform3f(d.uPx, (i ? 0.5 : 1) / src.w, (i ? 0.5 : 1) / src.h, i ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      d = use(P.up); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, bloom[i - 1].f); gl.viewport(0, 0, bloom[i - 1].w, bloom[i - 1].h); bind(0, T2, bloom[i].t, d.uT); gl.uniform3f(d.uPx, 0.5 / bloom[i].w, 0.5 / bloom[i].h, 0.8); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
      const q = use(P.post); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bind(0, T2, scene.t, q.uT); bind(1, T2, bloom[0].t, q.uB); gl.uniform4f(q.uK, st.shift[0] * 0.5 + 0.5, st.shift[1] * 0.5 + 0.5, st.blur, 0.42); gl.uniform4f(q.uC, st.t % 10, st.expo, W / H, ms ? 0 : 1); gl.uniform2f(q.uE, 1 / W, 1 / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { gl, ready, finish: () => { Object.keys(P).forEach((k) => fin(P[k], k)); return !Object.values(P).some((o) => o.bad); }, size, draw, picture, upload, layer, tGlyph, tFilm, mips: (t) => { gl.bindTexture(TA, t); gl.generateMipmap(TA); }, project, frameInfo: () => F, get w() { return W; }, get h() { return H; }, get ms() { return ms; }, black };
  };
})();
