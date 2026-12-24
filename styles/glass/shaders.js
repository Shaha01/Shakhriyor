/* ==========================================================
   НАСКВОЗЬ · shaders
   The sources only, engine.js runs them.
     shadow   soft shadow of everything raised, on the page plane (half size, kept while nothing moves)
     caustic  a net of light rays goes through the drop and lands on the page
     world    the white relief: ground, letters, buttons, light; a wall may stand at any distance (uK), have a hole burnt into it or be cut into slabs
     hall     the room behind the walls: floor, skylights, haze
     drop     amber made of balls that flow into each other
     plate    amber that floods a button or a link
     big      amber poured into the sunk screen of a project: a pool that spreads, with slow waves
     shard    a piece of the broken drop: flat cuts and a round skin
     phone    a slab that can turn, with a screen inside; the same shape runs back into a ball
     sign     a letter of a relief as a solid piece of glass that flies on its own
     orb      one perfect ball that swallows the camera
     melt     molten amber in the letter moulds (intro)
   Units: CSS pixels, y down, z towards the viewer. The page is the plane z = 0.
   ========================================================== */
(function () {
  "use strict";
  const NB = 12;  // balls in one body of glass
  const NL = 12;  // letters of one relief
  const NS = 6;   // raised page elements in view
  const NF = 9;   // loose balls that light the page on their own
  const NH = 6;   // slabs of the hall that the floor knows about
  const NA = 4;   // things that move on the screen of a project outside

  const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
  const FULL = HEAD + "void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";
  const QUAD = HEAD + "uniform vec4 uQ; uniform vec2 uR; void main(){vec2 p=mix(uQ.xy,uQ.zw,vec2(gl_VertexID&1,gl_VertexID>>1)),c=p/uR*2.-1.;gl_Position=vec4(c.x,-c.y,0,1);}";

  const BASE = `
uniform vec2 uR; uniform float uPx, uK; uniform vec3 uCam; uniform float uN;   // uCam.z: distance from the eye to the wall; uK: the same in reading distances, 1 = the text on it has its true size
vec2 pg(vec2 q){ return uCam.xy+(q-uCam.xy)*uK; }                                // screen point to the point of the wall behind it
float sq(float x){ return x*x; }                                                   // pow(x,2.) is undefined below zero
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 spec(float x){ vec3 c=vec3(1.)-abs(vec3(x-.16,x-.47,x-.80))*vec3(3.6,3.4,3.8); return max(c,0.)*max(c,0.)*smoothstep(-.02,.10,x)*smoothstep(1.06,.92,x); }   // 0 = red, 1 = violet
vec3 srgb(vec3 c){ c=max(c,0.); c=mix(c,1.-exp(-(c-.8)*1.9)*.2,step(.8,c)); return mix(12.92*c,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c)); }
`;

  const PIX = `vec2 scr(){ return vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx; }   // this pixel on the screen: CSS pixels, y down
`;

  /* the name: x distance to the outline (minus = inside the letter), y letter number, z the way molten glass runs to this point */
  const NAME = `
uniform sampler2D uName; uniform vec4 uNr; uniform float uT; uniform float uLh[${NL}];
#ifdef HOLE
uniform vec4 uHo;   // the opening the drop has burnt: centre, radius, heat
float hole(vec2 p){ vec2 e=p-uHo.xy; float a=atan(e.y,e.x), r=uHo.z; return length(e)-r*(1.+.022*sin(a*2.+r*.010)+.016*sin(a*3.-r*.017)+.010*sin(a*5.+r*.021)+.004*sin(a*9.-r*.03)); }   // minus = in the opening
#endif
vec3 nm(vec2 p){ vec2 q=(p-uNr.xy)/uNr.zw, c=clamp(q,vec2(.001),vec2(.999)); vec3 t=textureLod(uName,c,0.).rgb; t.x+=length((q-c)*uNr.zw);
#ifdef HOLE
  t.x=max(t.x,-hole(p));
#endif
  return t; }
#ifdef EVEN
float lh(float id){ return uT; }
#else
float lh(float id){ return uLh[clamp(int(id+.5),0,${NL - 1})]; }
#endif
vec2 nmg(vec2 p){ vec2 e=vec2(1.2,0.), g=vec2(nm(p+e.xy).x-nm(p-e.xy).x,nm(p+e.yx).x-nm(p-e.yx).x); return g/max(length(g),1e-4); }
`;

  const SOLIDS = `
uniform vec4 uS[${NS}]; uniform vec4 uSm[${NS}]; uniform int uNs;   // raised blocks: centre + half size; corner, height, tone, -
`;

  /* ---------- shadow on the page plane ---------- */
  const def = (d) => HEAD + d.map((k) => "#define " + k + "\n").join("");
  const SHADOW = (d) => def(d) + BASE + NAME + SOLIDS + `
out vec4 o; uniform vec2 uSz; uniform vec4 uSrc; uniform float uSoft, uBev;
void main(){
  vec2 s=gl_FragCoord.xy/uSz*uR, l=uSrc.xy; float top=1e4;
  if(uSrc.w>.5){ vec3 d=uSrc.xyz-vec3(s,0.); l=d.xy/max(d.z,6.); l*=min(1.,6./max(length(l),.01)); top=uSrc.z; }
  float L=max(length(l),.02), r=1., zt=min(uT,top); vec2 e=s+l*zt, a=min(s,e)-40., b=max(s,e)+40.;
  if(zt>.5&&all(lessThan(a,uNr.xy+uNr.zw))&&all(greaterThan(b,uNr.xy))){
    float t=.6/L;
    for(int i=0;i<STEPS;i++){ if(t>zt) break; vec3 k=nm(s+l*t); float h=lh(k.y), d=k.x+uBev*smoothstep(h-uBev,h,t);
      if(t>h) d=max(d,(t-h)*.8); r=min(r,.5+.5*d/(uSoft*t*L+1.)); if(r<=0.) break; t+=max(abs(d)*.6/L,zt/float(STEPS)); } }
  for(int i=0;i<uNs;i++){ if(r<=0.) break; float h=uSm[i].y; vec2 c=s-uS[i].xy; if(any(greaterThan(abs(c),uS[i].zw+h*L+34.))) continue;
    for(int j=1;j<=8;j++){ float t=h*float(j)/8.; r=min(r,.5+.5*rbox(c+l*t,uS[i].zw,uSm[i].x)/(uSoft*.8*t*L+1.)); } }
  r=clamp(r,0.,1.); o=vec4(r*r*(3.-2.*r));
}`;

  /* ---------- balls: rays are cut with real spheres first, then the smooth surface is found in a few steps ----------
     Everything happens in the drop's own space, squeezed so that every ball is a perfect sphere. */
  const BALLS = `
uniform vec4 uB[${NB}]; uniform float uBk[${NB}]; uniform int uNb;
uniform mat3 uM; uniform vec3 uMc;        // page space to the drop's space
uniform vec3 uWb;                         // surface wobble: amplitude, frequency, time
vec3 wave(vec3 x){ x=fract(x*.1591549)*2.-1.; x=4.*x*(1.-abs(x)); return x*(.225*abs(x)+.775); }
const vec3 WF=vec3(1.,1.2,.9), WT=vec3(1.,1.1,-.9);
float fld(vec3 p){
  vec3 q=p+uWb.x*wave(p.yzx*WF*uWb.y+uWb.z*WT); float d=1e4;
  for(int i=0;i<uNb;i++){ vec4 b=uB[i]; float c=length(q-b.xyz)-b.w; if(i==0) d=c; else { float k=uBk[i], h=max(k-abs(d-c),0.)/k; d=min(d,c)-h*h*h*k*.16667; } }
  return d; }
float fldg(vec3 p,out vec3 g){
  vec3 f=p.yzx*WF*uWb.y+uWb.z*WT, q=p+uWb.x*wave(f); float d=1e4; g=vec3(0.,0.,1.);
  for(int i=0;i<uNb;i++){ vec4 b=uB[i]; vec3 e=q-b.xyz; float l=max(length(e),1e-3), c=l-b.w; e/=l;
    if(i==0){ d=c; g=e; } else { float k=uBk[i], h=max(k-abs(d-c),0.)/k, w=.5*h*h; g=d<c?mix(g,e,w):mix(e,g,w); d=min(d,c)-h*h*h*k*.16667; } }
  g+=uWb.x*uWb.y*vec3(.9,1.,1.2)*(g*wave(f+1.5708)).zxy; return d; }
// where a ray first touches the balls grown by g (1e5 = nowhere) and where it leaves the last one
vec2 span(vec3 o,vec3 d,float g){ float A=dot(d,d); vec2 t=vec2(1e5,-1e5);
  for(int i=0;i<uNb;i++){ vec3 e=o-uB[i].xyz; float r=uB[i].w+g+(i==0?0.:uBk[i]*.1), B=dot(e,d), D=B*B-A*(dot(e,e)-r*r); if(D>0.){ D=sqrt(D); t=vec2(min(t.x,(-B-D)/A),max(t.y,(-B+D)/A)); } }
  return t; }
// from a point inside to the surface; returns the way, g = normal there
float leave(vec3 p,vec3 d,out vec3 g){ float A=dot(d,d), t=0., s=sqrt(A);
  for(int n=0;n<2;n++) for(int i=0;i<uNb;i++){ vec3 e=p-uB[i].xyz; float r=uB[i].w, B=dot(e,d), D=B*B-A*(dot(e,e)-r*r); if(D>0.){ D=sqrt(D); if((-B-D)/A<=t+(uWb.x*1.5+uBk[i]*.2+3.)*1.7) t=max(t,(-B+D)/A); } }
  for(int i=0;i<3;i++){ float f=fldg(p+d*t,g); t=max(0.,t-clamp(f/max(dot(g,d),.35*s),-60.,60.)); }
  return t; }
`;

  /* ---------- caustics ---------- */
  const CAUSTIC_VS = HEAD + BASE + BALLS + `
in vec2 aG; uniform vec2 uL; uniform vec3 uSig; uniform float uMode, uRad; out vec2 vO; out vec4 vT; out float vH;
void main(){
  vec3 D=normalize(vec3(uL,1.)), X=normalize(vec3(D.z,0.,-D.x)), Y=cross(D,X), ro, rd, g; vO=aG*uRad; vH=0.; vT=vec4(0.); vec2 hit=vec2(-9e3);
  if(uMode<1.5){ ro=uMc+(X*aG.x+Y*aG.y)*uRad; rd=-D; } else { vec2 q=aG*1.3; ro=uMc; rd=normalize(vec3(q,-1.)); vO=q*uRad; }
  vec3 o=uM*(ro-uMc), d=uM*rd;
  if(uMode<.5){                                    // the shadow: rays that meet glass, drawn where they would land without it
    float m=1e4, A=dot(d,d); for(int i=0;i<uNb;i++){ vec3 e=o-uB[i].xyz; e-=d*dot(e,d)/A; float c=length(e)-uB[i].w, k=max(uBk[i],1.), h=max(k-abs(m-c),0.)/k; m=min(m,c)-h*h*h*k*.16667; }
    hit=ro.xy-D.xy/D.z*ro.z; vH=1.; vT=vec4(0.,0.,0.,smoothstep(3.,-3.,m));
  } else {
    float a=1., t=0.; vec3 p=o; bool ok=true;
    if(uMode<1.5){ vec2 c=span(o,d,0.); ok=c.x<9e4; if(ok){ t=c.x; float s=length(d); for(int i=0;i<4;i++) t+=fld(o+d*t)/s; p=o+d*t; fldg(p,g); g=normalize(uM*g); float nv=max(dot(g,-rd),0.); a=(1.-pow(1.-nv,4.))*smoothstep(.0,.42,nv); ro+=rd*t; rd=refract(rd,g,1./1.42); d=uM*rd; p+=d*.5; } }
    if(ok){ float w=leave(p,d,g); g=normalize(uM*g); ro+=rd*w; vec3 r=refract(rd,-g,1.42); if(dot(r,r)>.01&&r.z<-.10){ hit=ro.xy+r.xy*(ro.z/-r.z); vH=1.; vT=vec4(exp(-uSig*w)*a,0.); } }
    if(uMode>1.5) vT*=smoothstep(1.,.2,length(aG));
  }
  vec2 c=hit/uR*2.-1.; gl_Position=vH>.5?vec4(c,0.,1.):vec4(2.,2.,2.,1.);
}`;
  const CAUSTIC_FS = HEAD + `in vec2 vO; in vec4 vT; in float vH; out vec4 o; uniform float uK2, uMode;
void main(){ if(vH<.999) discard; if(uMode<.5){ o=vT; return; } vec2 a=dFdx(vO),b=dFdy(vO); o=vec4(vT.rgb*min(abs(a.x*b.y-a.y*b.x)*uK2,7.),0.); }`;

  /* ---------- the white world ----------
     The ground is soft everywhere, so its light is worked out at half size (FLOOR) and spread over the page with fine
     plaster grain (FLAT). Letters and buttons are laid over it as finished colours with soft edges.
     EVEN = the letters have risen (after the intro): no moulds, one height for all. */
  const WORLD = (d) => def(d) + BASE + PIX + `
uniform sampler2D uNoise; uniform vec2 uL; uniform vec4 uLamp;   // way of the daylight over the page; the drop as a lamp: centre, reach
uniform float uHaze;                                              // how much of this wall is lost in the air
out vec4 o;
vec3 tone(vec3 c,vec2 q){ q=q/uR-.5; return srgb(c*(1.-dot(q,q)*mix(.10,.55,uN))); }   // q: always the place on the screen, it is the darkening towards the corners
vec3 finish(vec3 c,vec2 q){ return tone(c,q)+(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+7.7)-1.)/255.; }
// the air of the hall far away: finished colour
vec3 air(vec2 q){ float y=(q.y-uCam.y)/uR.y; return mix(mix(vec3(.868,.882,.896),vec3(.735,.762,.790),smoothstep(.02,.75,abs(y))),mix(vec3(.070,.072,.084),vec3(.024,.025,.031),smoothstep(0.,.6,abs(y))),uN); }
vec3 grain(vec2 s){ return textureLod(uNoise,s/320.,max(log2(uK),0.)).rgb-.5; }
vec3 ground(sampler2D f,vec2 q,vec2 s){ vec2 l=uN>.5?clamp((uLamp.xy-s)/uLamp.z,-2.5,2.5):uL; vec3 g=grain(s); return textureLod(f,q/uR,0.).rgb*(1.+g.z*.009+dot(g.xy,l)*.0076)+(g.x+g.y)*.006; }   // the same grain also hides the steps between shades
#ifdef FLAT
uniform sampler2D uFloor; uniform vec2 uEnd;   // uEnd: the wall reaches from the ceiling of the hall to its floor, beyond there is none
void main(){ vec2 q=scr(), s=pg(q); float a=clamp(.5-(s.y-uEnd.y)*uPx/uK,0.,1.)*clamp(.5+(s.y-uEnd.x)*uPx/uK,0.,1.); if(a<=0.) discard; o=vec4(mix(ground(uFloor,q,s),air(q),uHaze),1.)*a; }
#else
` + NAME + SOLIDS + `
uniform float uBev, uDay; uniform sampler2D uKeyT, uLampT, uCaus; uniform vec3 uKey, uSky, uD, uLu; uniform vec2 uReach, uSh; uniform float uBow;   // light: colours, direction, its way over the page + shortening, how much of it is daylight; uSh: how far this part of the wall has slid aside
uniform vec4 uMain; uniform vec3 uGlow;           // the drop: centre and radius; colour of its light
uniform vec4 uF[${NF}]; uniform int uNf;          // loose balls
uniform vec4 uPl, uPs;                            // flooded plate: centre, half thickness; half size, corner, on
uniform vec3 uAG, uAL; uniform float uTone;       // how white the ground and the letters are; 1 = letters of black lacquer, at night amber light comes out from behind them
const vec3 AMBER=vec3(1.,.50,.10);
#ifdef HOLE
vec3 burn(vec3 c,float e){ float k=uHo.w, x=max(e,0.), w=5.+uHo.z*.035, far=exp(-x/(w*2.6)), soot=exp(-x/w), line=exp(-x/2.4);   // plaster that has just been molten by hot amber: warm, then scorched, and right at the edge still glowing
  c*=mix(vec3(1.),vec3(.95,.62,.36),far*k*.85)*mix(vec3(1.),vec3(.20,.085,.040),soot*k*mix(.92,.35,uN)); return c+k*(vec3(1.,.28,.022)*far*mix(.05,.55,uN)+vec3(1.,.50,.13)*line*mix(1.15,1.5,uN)); }
#endif
#ifndef EVEN
uniform vec4 uPour; uniform vec4 uLt[${NL}];      // molten amber: how far it has run, brightness, reach near the letters, half height of a letter; every letter as a soft lamp: centre, half width, strength
vec3 pour(vec2 s,float nz){
  if(uPour.y<.001) return vec3(0.); vec3 c=vec3(0.), t=nm(s); float d=max(t.x,0.), k=.55+.45*nz;
  if(uN>.01){ float e=0.; for(int i=0;i<${NL};i++){ vec4 b=uLt[i]; e+=b.w*exp(-length(max(abs(s-b.xy)-vec2(b.z,uPour.w)*.7,0.))/(uPour.w*1.15)); } c=vec3(1.,.125,.004)*(1.-exp(-e*.42))*.235*uN; }   // the whole page warms up
  return (c+mix(vec3(.20,.045,-.06)*exp(-d/16.),mix(vec3(1.,.15,.005),vec3(1.,.33,.04),exp(-d/11.))*.37*pow(max(1.-d/uPour.z,0.),3.6),uN)*smoothstep(uPour.x+30.,uPour.x-70.,t.z))*k*uPour.y; }   // and the edges of the mould glow
#endif

// shadow on a lit wall: only walls need it, the lids see the whole sky and the ground has its own map
float wallSh(vec3 P,vec2 l,float top,float soft){
  float zt=min(uT,top)-P.z; if(zt<1.) return 1.; float L=max(length(l),.02), r=1., t=.8/L+zt*.02;
  for(int i=0;i<9;i++){ if(t>zt) break; vec3 k=nm(P.xy+l*t); float h=lh(k.y), d=k.x, z=P.z+t; if(z>h) d=max(d,(z-h)*.8); r=min(r,.5+.5*d/(soft*t*L+1.)); if(r<=0.) break; t+=max(abs(d)*.8/L,zt/9.); }
  r=clamp(r,0.,1.); return r*r*(3.-2.*r); }

// lid: 0 = takes the shadow from the page map, 1 = stands in the open; own: shadow already known (-1 = no)
vec3 shade(vec3 P,vec3 N,vec3 alb,float ao,float lid,float own,float gloss){
  float big=textureLod(uNoise,P.xy/2600.,0.).b-.5; vec3 N0=N; alb*=1.+big*.030;
#ifndef FLOOR
  vec3 g=textureLod(uNoise,P.xy/320.,0.).rgb-.5; N=normalize(N+vec3(g.xy*.030,0.)); alb*=1.+g.z*.020;
#endif
  vec2 q=P.xy/uR-.5; vec3 D=uD, V=normalize(uCam-P); float shK=mix(textureLod(uKeyT,(P.xy-uSh)/uR,0.).r,1.,lid), shL=mix(textureLod(uLampT,P.xy/uR,0.).r,1.,lid); if(own>=0.){ shK=own; shL=own; }
  float kl=max(uKey.r,uKey.b), nl=max(dot(N,D),0.), m=0.; vec3 ca=vec3(0.);
  // the drop bends the light: a coloured shadow with bright folds in it
  vec2 w0=P.xy-uL*P.z, w=w0/uR; if(P.z<uMain.z&&uDay>.01&&length(w0+uL*uMain.z-uMain.xy)<uReach.x){ vec2 y0=w0+uL*uMain.z-uMain.xy, dr=y0*.045/uR; vec4 a=textureLod(uCaus,w,.9), b=textureLod(uCaus,w,2.8); a.r=textureLod(uCaus,w-dr,.9).r; a.g=mix(a.g,textureLod(uCaus,w+dr*.4,.9).g,.6); a.b+=.30*textureLod(uCaus,w+dr*1.6,1.4).g; vec2 j=vec2(17.,9.)/uR; vec4 e=(textureLod(uCaus,w+j,4.)+textureLod(uCaus,w-j,4.)+textureLod(uCaus,w+vec2(-j.x,j.y)*1.2,4.)+textureLod(uCaus,w+vec2(j.x,-j.y)*1.2,4.))*.25;
    m=smoothstep(.02,.98,mix(e.a,b.a,.25))*uDay; ca=(a.rgb*.58+b.rgb*.42+e.rgb*.62)*uDay; }
  float iL=uLu.z; vec2 u=uLu.xy; vec3 small=vec3(0.), bow=vec3(0.);
  if(uDay>.01&&uBow>0.&&P.z<uMain.z){ vec2 y=w0+uL*uMain.z-uMain.xy; float l=length(y), k=(l/uMain.w-1.86)/.40; if(k>-.1&&k<1.1){ float f=dot(y/l,-u); bow=spec(1.-k)*smoothstep(.40,.86,f)*(.72+.28*sin(atan(y.y,y.x)*9.+uMain.x*.02))*uDay*uBow; } }   // light that has gone through the rim: a piece of a rainbow around the shadow
  for(int i=0;i<uNf;i++){ vec4 b=uF[i]; vec3 e=b.xyz-P; float q2=dot(e,e), w2=b.w*b.w; if(q2>w2*64.) continue;
    small+=max(dot(N,e*inversesqrt(q2+1.))*.85+.15,0.)*w2/(q2*(1.+q2/(w2*26.))+w2*1.2);               // at night the small pieces are lamps too
    if(e.z<=0.||uDay<.01) continue; vec2 f=uL*e.z-e.xy; f+=u*dot(f,u)*(iL-1.); float k=length(f)/b.w; if(k>1.9) continue;
    float s=e.z/iL/b.w, pn=.05+.07*s, h=clamp(.16+.34*abs(s/1.5-1.),.16,.95), a=smoothstep(1.+pn,1.-pn,k); m=max(m,a*.92); ca+=AMBER*(min(.42/(h*h),3.6)*exp(-k*k/(h*h))+.20*a); }
  if(uPs.w>0.){ float dz=uPl.z-P.z, d=rbox(P.xy+uL*max(dz,0.)-uPl.xy,uPs.xy,uPs.z), pn=2.+abs(dz)*.18, a=smoothstep(pn,-pn,d)*step(0.,dz), g=(d+pn*1.25)/(3.+pn*.6), y=0.; if(dz>30.&&a>0.){ vec2 k=(P.xy-uPl.xy)*.0155; k+=.9*sin(k.yx*1.3+vec2(.6,2.1)); y=pow(1.-abs(sin(k.x)*sin(k.y+.5*sin(k.x*.7))),5.)*smoothstep(30.,90.,dz); } m=max(m,a*.85*uPs.w); ca+=AMBER*a*uPs.w*(.34-.10*smoothstep(30.,90.,dz)+.34*y+.55*exp(-g*g)); small+=.5*uPs.w*exp(-max(rbox(P.xy-uPl.xy,uPs.xy,uPs.z),0.)/13.)*step(P.z,uPl.z+uPl.w); }
  // a white room: brighter from above and from the light side; near the drop its blue part gets lost in the amber
  vec3 c=uSky*ao*(.80+.20*N.z+.13*dot(N.xy,D.xy))*mix(vec3(1.),vec3(1.04,.90,.70),m);
  c+=uKey*nl*shK*(1.05-.16*(q.x*.8+q.y*.6))*(mix(vec3(1.),vec3(.40,.185,.050),m)+ca);
  c+=uKey*gloss*pow(max(dot(N0,normalize(D+V)),0.),70.)*shK*(1.-m)+(bow*vec3(.80,.78,1.08)-vec3(.05)*max(max(bow.r,bow.g),bow.b))*max(nl,.25)*(.30+.70*shK);
  vec3 e=uMain.xyz-P; float r=length(e)-uMain.w; c+=kl*vec3(.12,.042,.005)*exp(-max(r,0.)/(uMain.w*.42))*ao*(.55+.45*max(dot(N,normalize(e)),0.));   // light that leaves the glass sideways
  if(uGlow.r>.004){
    vec3 d=uLamp.xyz-P; float x=length(d)/uLamp.w; D=normalize(d); nl=max(dot(N,D)*.95+.05,0.); float at=uReach.y/(1.+.45*x*x+.55*x*x*x*x);
    vec3 G=uGlow*mix(vec3(1.),vec3(1.05,.56,.26),smoothstep(.5,2.1,x));                                  // turns to ember red as it fades
    c+=G*at*(nl*(shL*.97+.03)*(.80+textureLod(uCaus,P.xy/uR,1.3).rgb)+.030*ao+gloss*.8*shL*pow(max(dot(N0,normalize(D+V)),0.),50.))+uGlow*.62*small;
    return c*alb+uGlow*vec3(1.,.92,.70)*(.030*exp(-x*x*.42)+.006*exp(-x*.8))*uReach.y; }                             // and a little haze in the air
  return c*alb; }

#ifdef FLOOR
void main(){ // y runs down here, like in the other side pictures
  vec2 q=gl_FragCoord.xy/uPx, s=pg(q); vec3 t=nm(s), add=vec3(0.); float h=lh(t.y), d=max(t.x,0.), ao=h>.01?1.-.42*(h/uT)*exp(-d/(h*.30)):h<-.3?1.-.10*exp(-d/6.):1.;
  for(int i=0;i<uNs;i++){ vec4 b=uS[i], m=uSm[i]; float e=max(rbox(s-b.xy,b.zw,m.x),0.); ao*=1.-.36*exp(-e/(m.y*.5+1.)); add+=m.z*pow(max(1.-e/78.,0.),5.)*vec3(1.,.31,.035)*.50*uN; }   // at night amber light leaks out from under the black button
  if(uTone>.5) add+=vec3(1.,.31,.035)*.55*uN*pow(max(1.-d/uTone,0.),4.);
  vec3 c=shade(vec3(s,0.),vec3(0.,0.,1.),uAG,ao,0.,-1.,0.)+add+pour(s,1.); o=vec4(tone(c,q),1.);
}
#endif

#ifdef LETTERS
void main(){
  vec2 q=scr(), s=pg(q), v=(uCam.xy-s)/uCam.z; float lv=max(length(v),.004), pp=uPx/uK;
  vec3 P=vec3(s,0.), N=vec3(0.,0.,1.), alb=uTone>.5?vec3(.0042,.0042,.005):uAL; float ao=1., gloss=.10, own=-1., cov=0., z=uT, h=0., md=1e3, mz=0.; bool done=false, wall=false; vec2 a=s+v*uT, ma=a; vec3 t=nm(a);
  for(int i=0;i<15;i++){ h=lh(t.y);
    if(t.x<=0.){ if(z<=h+.02){ done=h>0.; break; } z=max(h,0.); if(z<=0.) break; }
    else { if(z<=h+1.&&t.x<md){ md=t.x; mz=min(z,h); ma=a; } z-=max(t.x,.35)/lv; if(z<=0.) break; }
    a=s+v*z; t=nm(a); }
  if(done){ cov=1.; float bv=max(min(uBev,h*.5),.01); vec2 g=nmg(a);
    if(z>h-.06){ float k=clamp((bv+t.x)/bv,0.,1.); for(int i=0;i<2;i++){ z=h-bv*(1.-sqrt(1.-k*k)); a=s+v*z; k=clamp((bv+nm(a).x)/bv,0.,1.); }
      N=normalize(vec3(g*(k+.085*exp(t.x/(h*.30+1.))),sqrt(max(1.-k*k,0.))+.02)); gloss=.10+.22*k; }
    else { N=normalize(vec3(g,.02+.25*smoothstep(h-bv*1.2,h-bv*.2,z))); wall=true; ao=mix(.52,1.,smoothstep(0.,h*.85,z)); }
    P=vec3(a,z);
  } else {
#ifndef EVEN
    t=nm(s); h=lh(t.y);
    if(h<-.3){ cov=clamp(.5-t.x*pp,0.,1.);                                   // a mould cut into the page: look down into it
      if(cov>0.){ float zz=0., d=-t.x; bool w=false; vec2 b=s; alb=uAG; gloss=0.;
        for(int i=0;i<8;i++){ if(d<.3){ w=true; break; } float dz=max(d,.5)/lv; if(zz-dz<=h){ zz=h; b=s+v*zz; d=-nm(b).x; w=d<0.; break; } zz-=dz; b=s+v*zz; d=-nm(b).x; }
        P=vec3(b,zz); if(w) N=vec3(-nmg(b),0.); ao=w?mix(.42,.95,smoothstep(h,0.,zz)):1.-.55*exp(-max(d,0.)/(-h*.42));
        vec2 l=uL; if(uGlow.r>1.){ vec3 d=uLamp.xyz-P; l=d.xy/max(d.z,6.); l*=min(1.,2.4/max(length(l),.01)); } float L=max(length(l),.02), r=1., D=-zz, u=.4+D*.02; for(int i=0;i<14;i++){ u=min(u,D); float e=-nm(b+l*u).x; r=min(r,.5+.5*e/(.2*u*L+1.)); if(r<=0.||u>=D) break; u+=max(abs(e)*.62/L,D*.055); } own=smoothstep(0.,1.,r); } }
    else
#endif
    if(md*pp<1.){ cov=1.-md*pp; h=lh(nm(ma).y); float bv=max(min(uBev,h*.5),.01), up=smoothstep(h-bv*1.4,h,mz); N=normalize(vec3(nmg(ma),.03+.75*up)); ao=mix(.52,1.,mz/max(h,.01)); P=vec3(ma,mz); wall=up<.35; }   // the outline that ends right next to this pixel
  }
  if(cov<.004) discard;
  if(wall){ if(uGlow.r>1.){ vec3 d=uLamp.xyz-P; vec2 l=d.xy/max(d.z,6.); l*=min(1.,6./max(length(l),.01)); own=wallSh(P+N*1.2,l,uLamp.z,.13); } else if(dot(N,vec3(uL,1.))>0.) own=wallSh(P+N*1.2,uL,1e4,.20); }
  vec3 c=shade(P,N,alb,ao,1.,own,uTone>.5?0.:gloss);
  if(uTone>.5){ vec3 r=reflect(normalize(vec3(s,0.)-uCam),N); float w=smoothstep(.55,.98,dot(r,uD)), e=wall?1.:pow(max(1.-N.z,0.),1.5);
    c+=mix(vec3(.030,.033,.037),vec3(.010,.008,.007),uN)*(.35+w)+mix(vec3(.055),vec3(.03),uN)*sq(1.-max(N.z,0.))*max(dot(N.xy,uLu.xy),0.)+vec3(1.,.31,.035)*.55*uN*e; }
#ifndef EVEN
  c+=pour(s,N.z);
#endif
#ifdef HOLE
  c=burn(c,hole(P.xy));
#endif
  o=vec4(mix(finish(c,q),air(q),uHaze),1.)*cov;
}
#endif

#ifdef BLOCKS
uniform float uHud;   // 1 = the block belongs to the screen, not to a wall: it brings its own shadow
void main(){
  vec2 q0=scr(), s=pg(q0), v=(uCam.xy-s)/uCam.z; float pp=uPx/uK;
  for(int i=0;i<uNs;i++){ vec4 b=uS[i], m=uSm[i]; vec2 c=s-b.xy; if(any(greaterThan(abs(c),b.zw+m.y*1.6+4.))) continue;
    float dl=rbox(c+v*m.y,b.zw,m.x), du=dl, zw=-1., zc=m.y, q=dl; for(int j=1;j<=6;j++){ float z=m.y*(1.-float(j)/6.), d=rbox(c+v*z,b.zw,m.x); if(q>0.&&d<=0.) zw=z+m.y/6.*d/(d-q); if(d<du){ du=d; zc=z; } q=d; }
    float cov=clamp(.5-du*pp,0.,1.); if(cov<=0.) continue;                    // however thin the visible wall is, it does not flicker
    float lc=clamp(.5-dl*pp,0.,1.), bv=min(5.,m.y*.55), k=clamp((bv+dl)/bv,0.,1.); if(zw<0.) zw=zc; zw=mix(zw,m.y,lc);
    vec2 a=c+v*zw, e=vec2(.8,0.), g=vec2(rbox(a+e.xy,b.zw,m.x)-rbox(a-e.xy,b.zw,m.x),rbox(a+e.yx,b.zw,m.x)-rbox(a-e.yx,b.zw,m.x)); g/=max(length(g),1e-4);
    vec3 n=vec3(g*k,sqrt(max(1.-k*k,0.))+.02), N=normalize(mix(vec3(g,.02),n,lc)), P=vec3(a+b.xy,zw), al=mix(uAL,vec3(.0042,.0042,.005),m.z), x=shade(P,N,al,mix(.55,1.,zw/m.y),1.,-1.,m.z>.5?0.:.12);
    if(m.z>.01){ vec3 r=reflect(normalize(vec3(s,0.)-uCam),N); float w=smoothstep(.55,.98,dot(r,uD));   // black lacquer mirrors the window, its side is lit by the light underneath
      x+=m.z*(mix(vec3(.030,.033,.037),vec3(.010,.008,.007),uN)*(.35+w)+mix(vec3(.10),vec3(.03),uN)*sq(1.-max(N.z,0.))*max(dot(N.xy,uLu.xy),0.)+vec3(1.,.31,.035)*.50*uN*mix(1.,pow(max(1.-n.z,0.),1.5),lc)); }
    x=mix(finish(x,q0),air(q0),uHaze); float cs=cov; if(uHud>.5&&cov<1.) cs=cov+(1.-cov)*.42*smoothstep(10.,-6.,rbox(c+uD.xy/uD.z*m.y*.9,b.zw,m.x))*(1.-uN); o=vec4(x*cov,cs); return; }
  if(uHud>.5){ float a=0.; for(int i=0;i<uNs;i++){ vec4 b=uS[i], m=uSm[i]; a=max(a,.42*smoothstep(10.,-6.,rbox(s-b.xy+uD.xy/uD.z*m.y*.9,b.zw,m.x))*(1.-uN)); } if(a>.004){ o=vec4(vec3(.42,.47,.54)*a*.35,a); return; } }
  discard;
}
#endif

  // ---------- the face of a wall that has openings: a hole, or two slabs with a gap to fly through ----------
#ifdef FACE
uniform sampler2D uFloor; uniform vec4 uSc;     // corner, thickness, width of the round edge, -
#ifdef HOLE
float mask(vec2 p){ return -hole(p); }
#else
uniform vec4 uSb[2]; uniform sampler2D uShot; uniform vec4 uSr, uSq;   // slabs: centre, half size; the screen set into one of them: centre, half size; corner, depth, detail level, how bright
uniform vec4 uAa[${NA}], uAc[${NA}], uAd[${NA}]; uniform int uNa;      // what lives on that screen, in units of the page 1440 x 900: from, to; colour, radius; glow: size, strength; fading along the way, white core
float mask(vec2 p){ return min(rbox(p-uSb[0].xy,uSb[0].zw,uSc.x),rbox(p-uSb[1].xy,uSb[1].zw,uSc.x)); }
vec2 rbg(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r, s=vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.); return s*(min(q.x,q.y)>0.?q/max(length(q),1e-4):q.x>q.y?vec2(1.,0.):vec2(0.,1.)); }   // which way the edge of a rounded box looks
#endif
vec2 mg(vec2 p){ vec2 e=vec2(1.,0.), g=vec2(mask(p+e.xy)-mask(p-e.xy),mask(p+e.yx)-mask(p-e.yx)); return g/max(length(g),1e-4); }
void main(){
  vec2 q=scr(), s=pg(q), v=(uCam.xy-s)/uCam.z; float pp=uPx/uK, lv=max(length(v),.002), d=mask(s), cf=clamp(.5-d*pp,0.,1.), al=cf; vec3 c=vec3(0.);
  if(cf>0.){
    c=ground(uFloor,q,s); float bv=uSc.z, k=clamp((bv+d)/bv,0.,1.);
    if(k>0.){ vec2 n=mg(s); c=finish(shade(vec3(s,0.),normalize(vec3(n*k,sqrt(max(1.-k*k,0.))+.06)),uAG,1.,0.,-1.,.22*k),q); }   // the edge is round and catches the light
#ifdef HOLE
    c=srgb(burn(pow(max(c,0.),vec3(2.2)),hole(s)));
#else
    float r=rbox(s-uSr.xy,uSr.zw,uSq.x);
    if(r<2.){                                                                       // a screen sunk into the slab
      vec2 p=s-v*uSq.y; float ri=rbox(p-uSr.xy,uSr.zw,uSq.x), m=clamp(.5-r*pp,0.,1.); vec3 t;
      vec2 n=-rbg(p-uSr.xy,uSr.zw,uSq.x); vec3 rim=c*(.70+.34*max(dot(n,uLu.xy),-.6)); float in1=clamp(.5-ri*pp,0.,1.); t=rim;
      if(in1>0.){ vec2 uv=(p-uSr.xy)/uSr.zw*.5+.5; t=textureLod(uShot,uv,uSq.z).rgb*uSq.w;
        if(uNa>0){ vec2 u=uv*vec2(1440.,900.); float aa=500./(uSr.z*pp); for(int i=0;i<uNa;i++){ vec4 a=uAa[i], k=uAc[i], e=uAd[i]; vec2 b=a.zw-a.xy, w=u-a.xy; float h=clamp(dot(w,b)/max(dot(b,b),1e-3),0.,1.), d=length(w-b*h)-k.w, f=mix(1.,h*h,e.z), x=smoothstep(aa,-aa,d)*f; t=mix(t,mix(k.rgb,vec3(1.),e.w),x)+k.rgb*exp(-max(d,0.)/e.x*2.2)*e.y*f*(1.-x)*uSq.w; } }
        float sh=smoothstep(3.,-15.,rbox(p+uL*uSq.y*1.1-uSr.xy,uSr.zw,uSq.x));
        vec2 w=(p-uSr.xy)/uR.y-(uCam.xy-uR*.5)/uR.y*.55; float g=smoothstep(-.02,.05,w.x*.8+w.y+.17)*smoothstep(.26,.19,w.x*.8+w.y+.17)+.55*smoothstep(-.01,.02,w.x*.8+w.y-.14)*smoothstep(.06,.03,w.x*.8+w.y-.14);   // the window lies across the glass and slides when you move
        vec3 k2=textureLod(uCaus,p/uR,1.5).rgb*uDay; t=t*mix(.72,1.,sh)+mix(vec3(.052,.056,.062),vec3(.010,.009,.010),uN)*g*(.4+.6*sh)+k2*vec3(.16,.13,.10)*step(.5,uReach.x);
        if(uGlow.r>.004){ float x=length(uLamp.xy-p)/uLamp.w; t+=vec3(.26,.10,.02)*exp(-x*x*3.)*uReach.y; } t=mix(rim,t,in1); }
      c=mix(c,t,m); c*=1.-.16*smoothstep(3.,0.,abs(r-1.))*(1.-m); }
#endif
  }
  if(cf<1.){                                                                          // beside the face: the thickness of the wall, seen through the opening
    vec2 p=s; float z=0., th=uSc.y, a=1.;
#ifdef HOLE
    float D=max(d,.5/pp); bool hit=false;
    for(int i=0;i<10;i++){ z-=max(D,.35/pp)/lv; if(z<-th) break; p=s+v*z; D=mask(p); if(D<.3/pp){ hit=true; break; } }
    if(!hit){ z=-th; p=s-v*th; a=clamp(.5-mask(p)*pp,0.,1.); }
#else
    vec2 u=v*th; if(d>th*lv+1.5/pp) a=0.;                                              // too far away to be touched on the way through
    else { vec4 b=rbox(s-u*.5-uSb[0].xy,uSb[0].zw,uSc.x)<rbox(s-u*.5-uSb[1].xy,uSb[1].zw,uSc.x)?uSb[0]:uSb[1]; vec2 q0=s-b.xy; float lo=0., hi=1.;
      for(int i=0;i<5;i++){ float k=(hi-lo)*.3333, x=lo+k, y=hi-k; if(rbox(q0-u*x,b.zw,uSc.x)<rbox(q0-u*y,b.zw,uSc.x)) hi=y; else lo=x; }
      float m=(lo+hi)*.5; a=clamp(.5-rbox(q0-u*m,b.zw,uSc.x)*pp,0.,1.); lo=0.; hi=m; for(int i=0;i<4;i++){ float x=(lo+hi)*.5; if(rbox(q0-u*x,b.zw,uSc.x)>0.) lo=x; else hi=x; } z=-th*hi; p=s+v*z; }
#endif
    if(a>0.){ vec2 n=mg(p); vec3 x=shade(vec3(p,z),normalize(vec3(n,.05+.5*smoothstep(-uSc.z,0.,z))),uAG,mix(.50,1.,clamp(1.+z/th,0.,1.)),1.,1.,.10);
#ifdef HOLE
      x=burn(x,-z*.45);
#endif
      c=c*cf+finish(x,q)*a*(1.-cf); al=cf+a*(1.-cf); c/=max(al,1e-3); } }
  if(al<.004) discard;
  o=vec4(mix(c,air(q),uHaze),1.)*al;
}
#endif

  // ---------- the hall behind the walls ----------
#ifdef HALL
uniform vec4 uHb[${NH}], uHz[${NH}], uHc[${NH}]; uniform int uNh; uniform vec4 uHf;   // slabs: centre, half size; depth, thickness, corner, on; colour of the face. floor, ceiling, way flown, size of the hall
// rows of soft windows in the ceiling
float lights(vec2 p,float b){ float w=uHf.w; vec2 c=vec2(abs(p.x-uR.x*.5)-w*.46,mod(p.y-uHf.z,w*1.25)-w*.625); return smoothstep(b,-b,rbox(c,vec2(w*.26,w*.36),w*.04)); }
void main(){
  vec2 q=gl_FragCoord.xy/uPx; vec3 rd=vec3(q-uCam.xy,-uCam.z), c=pow(air(q),vec3(2.2)); float day=1.-uN;
  if(rd.y>.5){                                                                        // floor
    float t=(uHf.x-uCam.y)/rd.y; vec3 P=uCam+rd*t; float far=max(t-1.,0.), hz=1.-exp(-far*.42), fw=t*2.2/uPx;
    vec2 g=vec2(P.x-uR.x*.5,P.z-uHf.z)/(uHf.w*.5), e=abs(fract(g)-.5); float j=smoothstep(.5-(1.6+fw)/(uHf.w*.5),.5,max(e.x,e.y))*exp(-far*.9);
    vec3 f=mix(vec3(.50,.525,.555),vec3(.0070,.0076,.0098),uN); float sh=1.; f+=vec3(.0085,.0115,.019)*uN*lights(P.xz+vec2(uHf.w*.10,0.),70.);   // moonlight falls through the windows
    vec3 R=vec3(rd.x,-rd.y,rd.z), m=pow(air(vec2(q.x,2.*uCam.y-q.y)),vec3(2.2)); float tl=(uHf.y-P.y)/R.y, li=lights((P+R*tl).xz,26.+tl*150.)*exp(-tl*.30); m=mix(m,vec3(1.35,1.38,1.42),li*day*.8);
    for(int i=0;i<uNh;i++){ vec4 b=uHb[i], z=uHz[i]; float up=z.x-P.z;
      if(up>0.){ float s=6.+up*.16; sh*=1.-.52*z.w*smoothstep(s,-s,rbox(P.xy+uL*up-b.xy,b.zw,z.z)); }                   // its shadow
      else { float k=up/R.z; vec2 h=P.xy+R.xy*k-b.xy; float s=16.+k*uCam.z*.085; m=mix(m,uHc[i].rgb,smoothstep(s,-s,rbox(h,b.zw,z.z))*z.w*mix(.62,.95,uN)); } }   // and its picture in the floor
    vec3 w=uMain.xyz-P; vec3 l=normalize(vec3(uL,1.)); float x=dot(w,l), y=sqrt(max(dot(w,w)-x*x,0.))/uMain.w, so=.10+x/uMain.w*.09; sh*=1.-.0*y; float a=smoothstep(1.+so,1.-so,y)*step(0.,x)*uDay;
    f*=mix(.60,1.,sh); f*=mix(vec3(1.),vec3(1.,.62,.30),a*.75); f+=vec3(1.,.55,.13)*.55*a*exp(-y*y*3.5);
    float fr=mix(.16,.62,pow(1.-clamp(normalize(rd).y,0.,1.),3.)); f=mix(f*(1.-.13*j*day-.5*j*uN),m,fr*(1.-.35*j));
    { vec3 n=normalize(R); float b=dot(w,n), h=sqrt(max(dot(w,w)-b*b,0.))/uMain.w; f+=vec3(1.,.38,.05)*step(0.,b)*(exp(-h*h*1.1)*.9+exp(-h*1.3)*.22)*mix(.16,1.,uN)*fr*1.3; }   // the drop shines in the floor
    if(uGlow.r>.004){ vec3 d=uLamp.xyz-P; float x2=length(d)/uLamp.w; f+=uGlow*uReach.y*max(normalize(d).y*-1.,0.)*.16/(1.+.45*x2*x2+.55*x2*x2*x2*x2); }
    c=mix(f,c,hz); }
  else if(rd.y<-.5){                                                                  // ceiling
    float t=(uHf.y-uCam.y)/rd.y; vec3 P=uCam+rd*t; float far=max(t-1.,0.); vec3 f=mix(vec3(.47,.495,.525),vec3(.0045,.0048,.006),uN); f=mix(f,mix(vec3(1.12,1.14,1.16),vec3(.026,.036,.062),uN),lights(P.xz,3.+t*3.)); c=mix(f,c,1.-exp(-far*.42)); }
  { // shafts of light under the windows: soft curtains, so a few samples on the way are enough
    float ht=uHf.x-uHf.y, tm=min(rd.y>1.?(uHf.x-uCam.y)/rd.y:rd.y<-1.?(uHf.y-uCam.y)/rd.y:3.4,3.4), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), g=0., w=uHf.w;
    for(int i=0;i<6;i++){ float t=tm*(float(i)+j)/6.; vec3 P=uCam+rd*t; float k=clamp((P.y-uHf.y)/ht,0.,1.), b=30.+k*150.; vec2 e=vec2(abs(P.x-uR.x*.5-.12*k*ht)-w*.46,mod(P.z-uHf.z-.16*k*ht,w*1.25)-w*.625); g+=smoothstep(b,-b,abs(e.x)-w*.26)*mix(1.,smoothstep(w*.30,-w*.30,abs(e.y)-w*.36),.55)*(1.-.80*k)*exp(-t*.42); }
    g*=tm/6.; c+=mix(vec3(.062,.064,.066),vec3(.0034,.0050,.0092),uN)*g; }
  o=vec4(tone(c,q),1.);
}
#endif
#endif`;

  /* ---------- how amber looks: the same for the drop, the plate and the melt ---------- */
  const AMBER = PIX + `
uniform sampler2D uInk, uLive; uniform vec4 uInkR, uLiveR; uniform vec2 uPz;   // drawings of the inside: a still one, and a moving one on the screen of a project; depth of the page behind the glass, how much of the drawing is there
uniform vec3 uSig, uD; uniform vec2 uLu; uniform float uIor, uHot, uCalm, uLit, uFilm; uniform vec4 uCore; uniform vec4 uBub[7]; uniform mat3 uW1, uW2;
float brim(vec3 r,vec3 n){ float c=dot(r,n), k=1.-uIor*uIor*(1.-c*c); return smoothstep(1.7*fwidth(k),0.,k); }   // 1 = the light can not leave the glass here any more; the border of that zone is one pixel soft
float DEN=1., INK=0., FACE=0.; vec3 GLOW=vec3(0.);   // depth of the colour at this pixel; dark print and night light of a plate; 1 = this is a flat face, it must not mirror the lamp all at once
// the room in the reflections: one big soft window on the light side, a thin strip on the other
vec4 room(vec3 r){
  vec3 a=r*uW1, b=r*uW2; vec2 q=a.xy/max(a.z,.05), p=b.xy/max(b.z,.05);
  float w=smoothstep(.016,-.016,rbox(q,vec2(.44,.33)*mix(1.,.52,uN),.12*mix(1.,.6,uN)))*step(.05,a.z)*(.72+.28*smoothstep(-.35,.35,q.y+q.x*.5));
  float k=smoothstep(.04,-.04,rbox(p,vec2(.95,.055),.05))*step(.05,b.z)*.42*smoothstep(1.,.2,abs(p.x));
  vec3 day=mix(vec3(.20,.13,.09),vec3(.96,.97,1.),smoothstep(-.05,.85,r.z)), ngt=mix(vec3(.004,.004,.006),vec3(.022,.026,.038),smoothstep(-.1,.9,r.z));
  return vec4(mix(day,ngt,uN),w*mix(1.,.42,uN)+k*mix(1.,.14,uN)); }
// behind the glass is the same page made of its own code: A is seen through amber, E shines by itself
void inside(vec2 a0,vec2 a1,float fw,out vec3 A,out vec3 E){
  vec2 u=(a0-uInkR.xy)/uInkR.zw, w0=(a0-uLiveR.xy)/uLiveR.zw, gx=dFdx(w0), gy=dFdy(w0);
#ifdef BIG
  { vec2 w=clamp(w0,0.,1.); vec3 k=textureGrad(uLive,w,gx,gy).rgb; float hot=k.b*1.2+textureLod(uLive,w,3.).b*.8+textureLod(uLive,w,4.6).b*.7, v=length((w-.5)*vec2(1.25,1.15));
    A=mix(mix(vec3(.330,.066,.0085),vec3(.120,.0175,.0022),smoothstep(.10,.82,v)),vec3(.022,.0062,.0024)*mix(1.2,.6,smoothstep(.15,.85,v)),uN);
    E=mix(vec3(1.,.60,.17),vec3(1.,.56,.16),uN)*k.r*mix(.95,1.2,uN)+mix(vec3(1.,.95,.84),vec3(1.,.76,.42),uN)*k.g*mix(1.,1.1,uN)+mix(vec3(1.,.92,.70),vec3(1.,.72,.34),uN)*hot; E*=uPz.y; return; }
#else
#ifdef SLAB
  vec3 k=texture(uInk,u,-.9).rgb;
#else
  vec3 k=texture(uInk,u).rgb;
#endif
  float lv=0., hot=0.; if(all(greaterThan(w0,vec2(0.)))&&all(lessThan(w0,vec2(1.)))){ k=textureGrad(uLive,w0,gx,gy).rgb; lv=1.; hot=(k.b*1.2+textureLod(uLive,w0,3.).b*.9)*uPz.y; } else if(any(greaterThan(abs(u-.5),vec2(.5)))) k=vec3(0.);
  k*=uPz.y;
  float d0=1e3,d1=1e3,h=0.;
  if(all(greaterThan(a0,uNr.xy-60.))&&all(lessThan(a0,uNr.xy+uNr.zw+60.))){ vec3 t=nm(a0); d0=t.x; h=lh(t.y); d1=nm(a1).x; }
  float w=clamp(fw,1.,9.), on=smoothstep(2.,24.,abs(h)), in0=smoothstep(.7*w,-.7*w,d0)*on, in1=smoothstep(.7*w,-.7*w,d1)*on, wall=in0+in1-2.*in0*in1;
#ifdef SLAB
  INK=min(k.b+k.r*.85,1.); A=mix(vec3(1.10,1.02,.88),vec3(.060,.024,.009),uN); E=mix(vec3(1.,.95,.82),vec3(1.,.74,.40),uN)*k.g*(1.-k.b)*mix(.55,.22,uN); return;
#endif
  vec3 page=mix(vec3(1.10,1.02,.88),vec3(.060,.024,.009),uN), well=mix(vec3(.46,.120,.030),vec3(.020,.006,.003),uN);
  page=mix(page,well,lv*uPz.y);   // the screen of a project is a deep place, its drawing glows
  A=mix(page,well*(1.-.35*exp(d0/14.)*in0),in0); A=mix(A,mix(page*.62,well*2.2,.62),wall*.8);
  E=mix(vec3(1.,.90,.62),vec3(1.,.66,.26),uN)*k.r*max(max(in0,lv),.55*(1.-on))*mix(1.,1.25,uN);
  E+=mix(vec3(1.,.96,.86),vec3(1.,.74,.40),uN)*k.g*mix(.85,1.15,uN)+mix(vec3(1.,.92,.70),vec3(1.,.72,.34),uN)*hot;
  E+=mix(vec3(1.,.95,.84),vec3(1.,.80,.48),uN)*(smoothstep(1.5*w,.5*w,abs(d1+.5))*.95+smoothstep(1.1*w,.3*w,abs(d0))*.38)*on/sqrt(w);
#endif
}
// s screen point, p entry, n normal, r1 way inside, L its length, q exit, n2 normal there, r2 way out
vec3 amber(vec4 core,vec2 s,vec3 rd,vec3 p,vec3 n,vec3 r1,float L,vec3 q,vec3 n2,vec3 r2,float tir){
  float nv=max(dot(n,-rd),0.), day=1.-uN, dn=max(-r2.z,.12), lim=uCore.w*2.+50.;
  vec2 f0=q.xy+r2.xy*(max(q.z-uPz.x,0.)/dn)-s, f1=q.xy+r2.xy*(max(q.z-uPz.x-uT,0.)/dn)-s; f0*=lim/(lim+length(f0)); f1*=lim/(lim+length(f1));
  vec3 A,E; inside(s+f0,s+f1,length(fwidth(s+f0))*uPx*.6,A,E);
  // rays that never reach the page run around inside the rim: cognac on the light side, burning gold on the far one
  float side=dot(n.xy/max(length(n.xy),1e-3),-uLu), lost=max(smoothstep(-.42,-.06,r2.z),tir*.94), gold=smoothstep(-.15,1.,side);
  A=mix(A,mix(mix(vec3(.30,.085,.022),vec3(1.9,1.30,.60),gold*gold),vec3(.10,.026,.006),uN),lost); E*=(1.-tir)*smoothstep(-.17,-.52,r2.z);   // the drawing gives up a little before the rim, where it would crumble into dots
  // the page under the drop is lit by the light the drop itself has gathered: deeper towards the lamp, golden on the far side
  float run=dot(s+f0*.6-uCore.xy,-uLu)/uCore.w; A*=mix(vec3(1.),mix(vec3(.80,.70,.55),vec3(1.22,1.30,1.35),smoothstep(-.95,.95,run)),day);
#ifdef SHARD
  L+=uCore.w*.20;   // even the thinnest edge of a piece has some colour, or it would vanish on the white page
#endif
  vec3 T=exp(-uSig*DEN*L), c=A*T+E*mix(vec3(1.),T,.34);
  // light gathers on the far side, like in a real bead
  float far=max(dot(n2,-uD),0.); c+=vec3(1.,.50,.10)*(pow(far,4.)*.42+pow(far,18.)*.85)*day*(1.-.5*tir);
  c+=vec3(1.,.34,.04)*(1.-exp(-L/(uCore.w*1.1)))*mix(.10,.03,uN);
#ifdef SLAB
  c+=GLOW*uN*uLit;
#else
  if(uN>.002){ vec3 w=core.xyz-p; float b=dot(w,r1), e=max(dot(w,w)-b*b,0.)/(core.w*core.w); c+=(vec3(1.,.60,.20)*exp(-e*9.)*.42+vec3(1.,.33,.035)*exp(-e*2.6)*.60+vec3(.95,.13,.004)*(exp(-e*.9)*.30+.07))*uN*uLit; }
#endif
  for(int i=0;i<7;i++){ vec4 b=uBub[i]; if(b.w<=0.) break; vec3 w=b.xyz-p; float k=dot(w,r1); if(k<0.) continue; vec3 e=w-r1*k; float d=length(e)/b.w; if(d<1.2){ float ring=smoothstep(1.05,.86,d)*smoothstep(.45,.92,d), hi=smoothstep(.5,.0,length(e.xy/b.w-uLu*.45)); c=mix(c,c*.50+vec3(1.,.70,.32)*.20,ring*.8); c+=vec3(1.,.9,.7)*hi*.7*mix(1.,.4,uN); } }
  c=mix(c,c*vec3(1.35,1.1,.8)+vec3(.55,.22,.03),uHot);
#ifdef SLAB
  c*=mix(vec3(1.),vec3(.030,.012,.010),INK);
#endif
  float F=.04+.96*pow(1.-nv,5.); vec4 e=room(reflect(rd,n));
#ifdef BIG
  F*=.18;   // so big a surface would drown in the white of the room
#endif
#ifdef SHARD
  e.a*=.50+.30*nv; F*=.7;   // a whole flat face mirrors the lamp at once: half as strong, or it looks like a hole in the page
#endif
  e.a*=1.-FACE; F*=1.-.55*FACE;
  float th=1.-nv; vec3 film=spec((th-.52)/.20+side*.10); c=mix(c,e.rgb,F*mix(.80,.9,uN)); c+=film*vec3(.8,.95,1.25)*smoothstep(.25,.95,side)*.17*mix(1.,.45,uN)*uFilm; c=mix(c,vec3(1.06),clamp(e.a*(.90+F),0.,1.)*uCalm);
  return c; }
`;

  /* ---------- the drop ---------- */
  const DROP_FS = HEAD + BASE + NAME + BALLS + AMBER + `
out vec4 o; uniform float uFl, uBr[${NB}];   // uBr: for which size of glass the colour of a ball is mixed
// normal at the entry point, and on the way two mixes by the nearest balls: the depth of the colour (a small ball stays as deep as the big one, also while they flow together)
// and the warm core that glows at night (every ball has its own)
void skin(vec3 p,out vec3 g,out vec4 core){
  vec3 f=p.yzx*WF*uWb.y+uWb.z*WT, q=p+uWb.x*wave(f); float d=1e4, wa=0., wb=0., den=0.; g=vec3(0.,0.,1.); core=vec4(0.);
  for(int i=0;i<uNb;i++){ vec4 b=uB[i]; vec3 e=q-b.xyz; float l=max(length(e),1e-3), c=l-b.w; e/=l;
    if(i==0){ d=c; g=e; } else { float k=uBk[i], h=max(k-abs(d-c),0.)/k, w=.5*h*h; g=d<c?mix(g,e,w):mix(e,g,w); d=min(d,c)-h*h*h*k*.16667; }
    float o=max(c,0.), w=1./(1.+o*o*.03); w*=w; den+=w/uBr[i]; wa+=w; w=b.w*b.w*b.w*max(1.-o/(b.w*.8),0.)+1e-3; core+=vec4(b.xy,b.z*uFl,b.w)*w; wb+=w; }
  g+=uWb.x*uWb.y*vec3(.9,1.,1.2)*(g*wave(f+1.5708)).zxy; DEN=den/wa; core=vec4(uMc+core.xyz/wb,core.w/wb); }
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam); float tc=dot(uMc-uCam,rd); vec3 ro=uCam+rd*tc;
  vec3 a=uM*(ro-uMc), d=uM*rd, g; vec2 sp=span(a,d,uWb.x*1.1+1.); if(sp.x>9e4) discard;
  float t=sp.x, k=1./length(d), m=1e3, tm=t; vec4 core=uCore; for(int i=0;i<18;i++){ float f=fld(a+d*t); if(f<m){ m=f; tm=t; } if(f<.12) break; t+=f*k; if(t>sp.y) break; }
  float al=clamp(1.-(m-.12)*uPx,0.,1.); if(al<=.004) discard;
  vec3 p=a+d*tm; skin(p,g,core);
  vec3 n=normalize(uM*g); float nv=dot(n,-rd); if(nv<.03) n=normalize(n-rd*(.03-nv));
  vec3 P=ro+rd*tm, r1=refract(rd,n,1./uIor), n2; float L=leave(p-g*.6,uM*r1,g); n2=normalize(uM*g); vec3 q=P+r1*L, r2=refract(r1,-n2,uIor); float tir=brim(r1,n2);
  if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); vec3 b=uM*(q-uMc)-g*.8; float w=leave(b,uM*r2,g); vec3 n3=normalize(uM*g); q+=r2*w; L+=w; vec3 r3=refract(r2,-n3,uIor); if(dot(r3,r3)>.01) r2=r3; }
  o=vec4(srgb(amber(core,s,rd,P,n,r1,L,q,n2,r2,tir))+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- the plate: a slab with round edges ---------- */
  const PLATE_FS = def(["SLAB"]) + BASE + NAME + AMBER + `
out vec4 o; uniform vec4 uSl, uSh2;   // centre, half thickness; half size, corner
float map(vec3 p){ vec2 q=vec2(rbox(p.xy-uSl.xy,uSh2.xy,uSh2.z)+uSl.w,abs(p.z-uSl.z)); return length(max(q,0.))+min(max(q.x,q.y-uSl.w),0.)-uSl.w; }
vec3 grad(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*.6); } return n/max(length(n),1e-6); }
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam);
  float t=(uCam.z-uSl.z-uSl.w-.5)/-rd.z, te=(uCam.z-uSl.z+uSl.w)/-rd.z, m=1e3, tm=t; for(int i=0;i<12;i++){ float d=map(uCam+rd*t); if(d<m){ m=d; tm=t; } if(d<.08) break; t+=d; if(t>te) break; }
  float al=clamp(1.-(m-.08)*uPx,0.,1.); if(al<=.004) discard;
  vec3 p=uCam+rd*tm, n=grad(p); float nv=dot(n,-rd); if(nv<.03) n=normalize(n-rd*(.03-nv));
  vec3 r1=refract(rd,n,1./uIor), q=p-n*.4; float L=0.; for(int i=0;i<12;i++){ float d=-map(q); if(d<.12) break; d=max(d,.25); q+=r1*d; L+=d; }
  vec3 n2=grad(q), r2=refract(r1,-n2,uIor); float tir=brim(r1,n2); if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); }
  { float k=clamp(-rbox(p.xy-uSl.xy,uSh2.xy,uSh2.z)/min(uSh2.x,uSh2.y),0.,1.); GLOW=mix(vec3(.62,.14,.010),vec3(1.12,.47,.085),smoothstep(0.,.75,k)); }   // a lantern: lit evenly along its length
  o=vec4(srgb(amber(uCore,s,rd,p,n,r1,L,q,n2,r2,tir))+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- the pool: amber poured into the sunk screen. Most of it is a flat surface with slow waves, only the shore has to be searched for ---------- */
  const BIG_FS = def(["BIG"]) + BASE + NAME + AMBER + `
out vec4 o; uniform float uCov; uniform vec4 uSl, uSh2, uPu, uRi[4];   // centre, half thickness; half size, corner, time; how far it has spread: centre, radius, how softly it meets the frame; ripples: place, age, strength
float shore(vec2 p){ vec2 e=p-uPu.xy; float w=uSh2.w, g=atan(e.y,e.x); return length(e)-uPu.z*(1.+.045*sin(g*3.+w*1.3)+.030*sin(g*5.-w*1.9)+.014*sin(g*11.+w*2.6)); }
float edge(vec2 p){ float a=rbox(p-uSl.xy,uSh2.xy,uSh2.z); if(uPu.z<3000.){ float b=shore(p), k=uPu.w, h=max(k-abs(a-b),0.)/k; a=max(a,b)+h*h*h*k*.16667; } return a; }
float map(vec3 p){ vec2 q=vec2(edge(p.xy)+uSl.w,abs(p.z-uSl.z)); return length(max(q,0.))+min(max(q.x,q.y-uSl.w),0.)-uSl.w; }
vec3 grad(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*.6); } return n/max(length(n),1e-6); }
vec2 swell(vec2 p){ float w=uSh2.w; vec2 g=vec2(cos(p.x*.0105+w*.9)+.6*cos(p.y*.016+p.x*.006-w*.7),cos(p.y*.0115-w*.8)+.6*cos(p.x*.014-p.y*.007+w*.6))*.012;
  for(int i=0;i<4;i++){ vec4 r=uRi[i]; if(r.w<=.0005) continue; vec2 e=p-r.xy; float l=max(length(e),1.), x=l-r.z*230.; if(abs(x)<110.) g+=e/l*sin(x*.075)*exp(-x*x*.0009)*r.w*min(1.,l*.03); } return g; }
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam), p,n,q,n2,r1; float top=uSl.z+uSl.w, L, al=1.; vec2 a=uCam.xy+rd.xy*((uCam.z-top)/-rd.z);
  if(edge(a)<-uSl.w-1.5){ p=vec3(a,top); n=normalize(vec3(swell(a),1.)); r1=refract(rd,n,1./uIor); L=2.*uSl.w/-r1.z; q=p+r1*L; n2=vec3(0.,0.,-1.); }
  else {
    float t=(uCam.z-top-.5)/-rd.z, te=(uCam.z-uSl.z+uSl.w)/-rd.z, m=1e3, tm=t; for(int i=0;i<12;i++){ float d=map(uCam+rd*t); if(d<m){ m=d; tm=t; } if(d<.08) break; t+=d; if(t>te) break; }
    al=clamp(1.-(m-.08)*uPx,0.,1.); p=uCam+rd*tm; n=grad(p); n=normalize(n+vec3(swell(p.xy)*max(n.z,0.),0.)); float nv=dot(n,-rd); if(nv<.03) n=normalize(n-rd*(.03-nv));
    r1=refract(rd,n,1./uIor); q=p-n*.4; L=0.; for(int i=0;i<12;i++){ float d=-map(q); if(d<.12) break; d=max(d,.25); q+=r1*d; L+=d; } n2=grad(q); }
  if(al<=.004) discard;
  vec3 r2=refract(r1,-n2,uIor); float tir=brim(r1,n2); if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); }
  q.xy-=n.xy*mix(0.,48.,step(.9,n.z)); vec3 c=amber(uCore,s,rd,p,n,r1,L,q,n2,r2,tir);
  if(uCov>0.){ float y=clamp(s.y/uR.y,0.,1.), g=length((p.xy-uPu.xy)/uR.y); g=exp(-g*g*5.); vec3 b=mix(mix(vec3(1.05,.55,.085),vec3(1.00,.34,.018),y)*(1.+.22*g),mix(vec3(.150,.034,.0030),vec3(.050,.0095,.0012),y)+vec3(.34,.088,.0075)*g,uN); b*=clamp(1.+dot(n.xy,vec2(-2.3,-2.8)),.55,1.75);
    vec2 i=(s-uInkR.xy)/uInkR.zw; vec3 k=texture(uInk,i+n.xy*.02).rgb; /* it belongs to the words above it, so it keeps to the screen */ c=mix(c,b,mix(.86,.88,uN))*(1.-mix(.30,0.,uN)*k.g)+mix(vec3(-.42,-.27,-.05),vec3(.62,.30,.085),uN)*k.r*.55+vec3(.42,.17,.035)*k.g*uN*.5; }   // the menu lies in it: bright by day and dark at night, whatever is behind; the light stands where the drop was
  { vec2 w=(p.xy-uSl.xy)/uR.y-(uCam.xy-uR*.5)/uR.y*.55+n.xy*.8; float d=w.x*.8+w.y, g=smoothstep(-.02,.05,d+.17)*smoothstep(.26,.19,d+.17)+.55*smoothstep(-.01,.02,d-.14)*smoothstep(.06,.03,d-.14); c+=mix(vec3(.066,.024,.003),vec3(.0100,.0058,.0030),uN)*g; }   // the window lies across it, like on the bare screen
  if(uPu.z<3000.) c+=mix(vec3(1.,.40,.05)*.42,vec3(1.,.36,.045)*1.25,uN)*exp(-max(-shore(p.xy),0.)/mix(20.,30.,uN));   // the front is the hottest
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- a shard: the part of a ball that lies behind up to ten cuts. A ray enters it and leaves it in one step, and may bounce inside a few times ---------- */
  const SHARD_FS = def(["SHARD"]) + BASE + NAME + AMBER + `
out vec4 o; uniform mat3 uA; uniform vec3 uPo, uCe; uniform vec4 uPn[10]; uniform vec2 uMe;   // page to the shard's own space, where the drop it came from is a ball of radius 1; its place; where its middle was in that ball; the cuts; melting: how far the cuts have swollen away, radius of the bead that is left
void orb(vec3 e,vec3 d,float r,inout vec2 t,inout vec3 n0,inout vec3 n1){ float A=dot(d,d), B=dot(e,d), D=B*B-A*(dot(e,e)-r*r); if(D<=0.){ t=vec2(1.,-1.)*(1.+sqrt(-D)); return; } D=sqrt(D); float a=(-B-D)/A, b=(-B+D)/A; if(a>t.x){ t.x=a; n0=(e+d*a)/r; } if(b<t.y){ t.y=b; n1=(e+d*b)/r; } }
vec2 cut(vec3 a,vec3 d,out vec3 n0,out vec3 n1){
  vec2 t=vec2(-1e5,1e5); float t2=-1e5, t3=1e5; vec3 m0=vec3(0.), m1=m0; n0=n1=vec3(0.,0.,1.); orb(a+uCe,d,1.,t,n0,n1); if(t.y<t.x) return t; if(uMe.y<2.) orb(a,d,uMe.y,t,n0,n1); if(t.y<t.x) return t;
  for(int i=0;i<10;i++){ vec4 p=uPn[i]; if(p.w>90.) break; float k=dot(p.xyz,d), x=(p.w+uMe.x-dot(p.xyz,a))/k; if(k<0.){ if(x>t.x){ t2=t.x; m0=n0; t.x=x; n0=p.xyz; } else if(x>t2){ t2=x; m0=p.xyz; } } else if(x<t.y){ t3=t.y; m1=n1; t.y=x; n1=p.xyz; } else if(x<t3){ t3=x; m1=p.xyz; } }
  n0=mix(n0,m0,.5*max(0.,1.-(t.x-t2)/2.6)); n1=mix(n1,m1,.5*max(0.,1.-(t3-t.y)/3.4)); return t; }   // the edge between two cuts is a little worn, so it catches the light
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam), a=uA*(uCam-uPo), d=uA*rd, g0, g1; vec2 t=cut(a,d,g0,g1); float th=t.y-t.x, al=clamp(th/max(fwidth(th),.35),0.,1.); if(al<=.004) discard;
  vec3 n=normalize(g0*uA), p=uCam+rd*t.x; float nv=dot(n,-rd); if(nv<.03) n=normalize(n-rd*(.03-nv));
  vec3 r1=refract(rd,n,1./uIor), r0=r1, q=p, n2=-n, r2=r1; float L=0., tir=1.;
  for(int i=0;i<3;i++){ vec3 e=uA*r1; vec2 k=cut(uA*(q+r1*.05-uPo),e,g0,g1); float w=k.y>k.x?max(k.y,0.)+.05:.05; q+=r1*w; L+=w; n2=normalize(g1*uA); r2=refract(r1,-n2,uIor); if(dot(r2,r2)>.01){ tir=0.; break; } r1=reflect(r1,-n2); r2=r1; }
  o=vec4(srgb(amber(uCore,s,rd,p,n,r0,L,q,n2,r2,tir))+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* what a body in its own turned space needs: a box around it to begin with, the way through the glass, and back to the page */
  const TURNED = `
uniform mat3 uA; uniform vec3 uPo; uniform vec4 uBo, uEd;   // page to its own space; its place; phone: half size, corner, half thickness. sign: half size, number of the letter, half thickness; the rest: see below
vec2 crate(vec3 o,vec3 d,vec3 h){ vec3 v=1./(d+1e-6), a=(-h-o)*v, b=(h-o)*v, c=min(a,b), e=max(a,b); return vec2(max(c.x,max(c.y,c.z)),min(e.x,min(e.y,e.z))); }
vec3 grad(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*.7); } return n/max(length(n),1e-6); }
float glide(vec3 r){ float w=r.x*.8+r.y; return smoothstep(-.02,.05,w+.17)*smoothstep(.26,.19,w+.17)+.55*smoothstep(-.01,.02,w-.14)*smoothstep(.06,.03,w-.14); }   // the window of the room lies across a flat face and slides when it turns
`;

  /* ---------- the phone: a slab of amber with a screen sunk into it. uEd: roundness of the edge, width of the frame, how far the screen is on, sharpness of its picture ---------- */
  const PHONE_FS = def(["PHONE"]) + BASE + NAME + AMBER + `
out vec4 o; uniform float uSwell; float map(vec3 p);` + TURNED + `
float map(vec3 p){ vec2 q=vec2(rbox(p.xy,uBo.xy,uBo.z)+uEd.x,abs(p.z)-uBo.w+uEd.x); float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uEd.x; return uSwell>.01?d+uSwell*sin(p.x*.034+uSwell)*sin(p.y*.029+uSwell*.7):d; }
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam), a=uA*(uCam-uPo), d=uA*rd; vec2 b=crate(a,d,vec3(uBo.xy,uBo.w)+uSwell+1.5); if(b.x>b.y) discard;
  float t=b.x, m=1e3, tm=t; for(int i=0;i<16;i++){ float x=map(a+d*t); if(x<m){ m=x; tm=t; } if(x<.06) break; t+=x*.97; if(t>b.y) break; }
  float al=clamp(1.-(m-.06)*uPx,0.,1.); if(al<=.004) discard;
  vec3 p=a+d*tm, n=grad(p); float nv=dot(n,-d); if(nv<.03) n=normalize(n-d*(.03-nv));
  vec3 r1=refract(d,n,1./uIor), q=p-n*.4, P=uCam+rd*tm, N=n*uA; float L=0., on=0.; FACE=smoothstep(.985,.9995,n.z)*uEd.z;
  vec2 h=uBo.xy-uEd.y, u=vec2(0.); float zs=-uBo.w*.30, w=(zs-p.z)/min(r1.z,-.05); if(uEd.z>.01&&p.z>zs){ u=p.xy+r1.xy*w; on=smoothstep(.8,-.8,rbox(u,h,max(uBo.z-uEd.y,4.))*uPx)*uEd.z; }
  vec3 c=vec3(0.);
  if(on<.996){ for(int i=0;i<13;i++){ float x=-map(q); if(x<.12) break; x=max(x,.25); q+=r1*x; L+=x; } vec3 n2=grad(q), r2=refract(r1,-n2,uIor); float tir=brim(r1,n2); if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); }
    c=amber(uCore,s,rd,P,N,r1*uA,L,uPo+q*uA,n2*uA,r2*uA,tir); }
  if(on>.004){ // the screen: a deep place with a glowing drawing, under it the same drawing once more, out of focus
    vec2 v=u/h*.5+.5, g=v+r1.xy/min(r1.z,-.2)*-22./h; vec3 k=textureLod(uLive,v,uEd.w).rgb, f=textureLod(uLive,g,uEd.w+3.2).rgb, f2=textureLod(uLive,g,uEd.w+5.).rgb; float hot=k.b*1.25+f.b*.85+f2.b*.9, e=length((v-.5)*vec2(1.15,1.3));
    vec3 z=mix(mix(vec3(.300,.058,.0070),vec3(.105,.0150,.0020),smoothstep(.10,.80,e)),vec3(.020,.0056,.0022)*mix(1.25,.6,smoothstep(.15,.85,e)),uN);
    float w0=k.r+f.r*.35; z+=mix(vec3(1.,.60,.17),mix(vec3(1.,.33,.045),vec3(1.,.56,.16),smoothstep(.04,.55,w0)),uN)*w0*1.05+mix(vec3(1.,.95,.84),vec3(1.,.78,.46),uN)*(k.g+f.g*.12)+mix(vec3(1.,.93,.72),vec3(1.,.74,.36),uN)*hot+vec3(1.,.42,.07)*(f2.r+f2.b)*.22;
    z=mix(z,mix(vec3(.105,.018,.003),vec3(.050,.011,.002),uN),smoothstep(.45,.80,min(k.r,k.g))*.95);   // red and green together: dark print on a bright place
    vec3 r=reflect(rd,N); float x=glide(vec3(r.xy/max(r.z,.1)*1.05+P.xy/950.-vec2(uPo.x,uPo.y)/950.,0.)), fr=.04+.96*pow(1.-max(dot(N,-rd),0.),5.); z+=mix(vec3(.105,.072,.045),vec3(.0150,.0100,.0062),uN)*x+mix(vec3(.30,.22,.15),vec3(.012),uN)*fr;
    c=mix(c,z,on); }
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- a sign: a letter of the relief turned into a solid piece of glass. uSg: its middle in the relief, how much bigger it is now; uEd: roundness, light of its own ---------- */
  const SIGN_FS = def(["SIGN"]) + BASE + NAME + AMBER + `
out vec4 o; uniform vec4 uSg; float map(vec3 p);` + TURNED + `
float ink2(vec2 p){ vec3 t=nm(uSg.xy+p/uSg.z); return (abs(t.y-uBo.z)>.5?max(t.x,3.):t.x)*uSg.z; }
float map(vec3 p){ vec2 q=vec2(ink2(p.xy)+uEd.x,abs(p.z)-uBo.w+uEd.x); return length(max(q,0.))+min(max(q.x,q.y),0.)-uEd.x; }
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam), a=uA*(uCam-uPo), d=uA*rd; vec2 b=crate(a,d,vec3(uBo.xy,uBo.w)+1.5); if(b.x>b.y) discard;
  float t=max(b.x,0.), m=1e3, tm=t; for(int i=0;i<22;i++){ float x=map(a+d*t); if(x<m){ m=x; tm=t; } if(x<.08) break; t+=max(x*.96,.2); if(t>b.y) break; }
  float al=clamp(1.-(m-.08)*uPx,0.,1.); if(al<=.004) discard;
  vec3 p=a+d*tm, n=grad(p); float nv=dot(n,-d); if(nv<.03) n=normalize(n-d*(.03-nv));
  vec3 r1=refract(d,n,1./uIor), q=p-n*.4, N=n*uA; float L=0.; for(int i=0;i<13;i++){ float x=-map(q); if(x<.15) break; x=max(x,.3); q+=r1*x; L+=x; }
  vec3 n2=grad(q), r2=refract(r1,-n2,uIor); float tir=brim(r1,n2); if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); } FACE=smoothstep(.97,.999,n.z)*.75;
  vec3 c=amber(uCore,s,rd,uCam+rd*tm,N,r1*uA,L,uPo+q*uA,n2*uA,r2*uA,tir);
  float mid=smoothstep(0.,1.,clamp(-ink2(p.xy+r1.xy*L*.5)/max(uEd.x,1.),0.,1.)); c+=uEd.y*(vec3(1.,.62,.20)*.55*mid+vec3(1.,.40,.06)*.30)*(1.-.4*tir);
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- the ball that swallows the camera: exact, nothing to search for. In its middle a window opens and you see what is inside ---------- */
  const ORB_FS = def(["ORB"]) + BASE + NAME + AMBER + `
out vec4 o; uniform vec4 uOb, uOp;   // centre, radius; the window: how far it has opened (1 = to the rim), how soft its edge is, how hot the rim burns, 1 = only wipe clean what is seen through it
void main(){
  vec2 s=scr(); vec3 rd=normalize(vec3(s,0.)-uCam), e=uCam-uOb.xyz; float b=dot(e,rd), y=max(dot(e,e)-b*b,0.), D=uOb.w*uOb.w-y; if(D<=0.) discard; float x=sqrt(y)/uOb.w, w=smoothstep(uOp.x-uOp.y,uOp.x,x); if(uOp.w>.5){ o=vec4(0.,0.,0.,1.-w); return; } if(w<=.004) discard;
  float h=sqrt(D), al=clamp((1.-x)*uOb.w*uCam.z/max(-b,1.)*uPx,0.,1.); vec3 p=uCam+rd*(-b-h), n=(p-uOb.xyz)/uOb.w, r1=refract(rd,n,1./uIor); float L=-2.*dot(r1,n)*uOb.w; vec3 q=p+r1*L, n2=(q-uOb.xyz)/uOb.w, r2=refract(r1,-n2,uIor);
  vec3 c=amber(uCore,s,rd,p,n,r1,L,q,n2,r2,brim(r1,n2)); float g=x-uOp.x, m=uOp.z*smoothstep(.0,.12,uOp.x)*smoothstep(1.02,.90,uOp.x); vec2 a=normalize(s-(uCam.xy+(uOb.xy-uCam.xy)*uCam.z/max(uCam.z-uOb.z,1.))+1e-3); float lit=.5+.5*dot(a,uLu);
  c*=1.-m*.62*exp(-sq((g-.050)/.040))*vec3(.45,.80,1.); c+=m*(vec3(1.,.44,.06)*exp(-max(g,0.)*9.)*.34+vec3(1.,.84,.46)*exp(-sq((g-.012)/.011))*(.35+1.1*lit*lit)+vec3(1.,.90,.62)*exp(-sq((g-.105)/.016))*pow(1.-lit,3.)*.9);   // its lip: a dark fold, a bright line towards the light and one more on the far side
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al*w;
}`;

  /* ---------- molten amber in the moulds: a flat liquid with a round edge, no need to march through it ---------- */
  const MELT_FS = HEAD + BASE + NAME + AMBER + `
out vec4 o; uniform vec4 uMl; uniform vec3 uCut; uniform float uIn[${NL}], uFar;   // surface height, floor, how far the front has run, time; how much of a letter is gone, how much there is to lose
vec2 liq(vec2 p){ vec3 t=nm(p); int id=clamp(int(t.y+.5),0,${NL - 1}); float w=uMl.w, a=t.x+uIn[id]+.8, f=t.z-uMl.z+sin(p.y*.05+w*3.)*5.+sin(p.x*.031-w*2.1)*6., k=26., h=max(k-abs(a-f),0.)/k; return vec2(max(a,f)+h*h*h*k*.16667,uIn[id]); }
void main(){
  vec2 s=pg(scr()), v=(uCam.xy-s)/uCam.z; float hz=uMl.x-uMl.y, rad=min(hz*.8,20.);
  vec2 a=s+v*uMl.x; float d=liq(a).x; for(int i=0;i<2;i++){ float k=clamp((rad+d)/rad,0.,1.); a=s+v*(uMl.x-rad*(1.-sqrt(1.-k*k))); d=liq(a).x; }
  float al=clamp(.5-d*uPx,0.,1.)*smoothstep(.80,.46,liq(a).y/uFar)*smoothstep(uCut.z,uCut.z*.96-8.,length(scr()-uCut.xy)); if(al<=.004) discard;   // the last thin threads melt away instead of breaking into dashes
  vec2 e=vec2(2.6,0.), g=vec2(liq(a+e.xy).x-liq(a-e.xy).x,liq(a+e.yx).x-liq(a-e.yx).x); g/=max(length(g),1e-4); float k=clamp((rad+d)/rad,0.,1.), w=uMl.w;
  g=g*k+vec2(sin(a.y*.045+w*2.3)+.5*sin(a.x*.07-w*1.7),sin(a.x*.040-w*1.9)+.5*sin(a.y*.065+w*2.6))*.045;
  vec3 rd=normalize(vec3(s,0.)-uCam), n=normalize(vec3(g,sqrt(max(1.-k*k,0.))+.10)), p=vec3(a,uMl.x-rad*(1.-sqrt(1.-k*k))), r1=refract(rd,n,1./uIor); float L=(p.z-uMl.y)/max(-r1.z,.2); vec3 q=p+r1*L;
  vec3 c=amber(uCore,s,rd,p,n,r1,L,vec3(q.xy,0.),vec3(0.,0.,-1.),vec3(0.,0.,-1.),0.); float hot=smoothstep(170.,0.,uMl.z-nm(a).z);
  c+=mix(vec3(.50,.20,.02)*hot,vec3(1.,.30,.03)*.42+vec3(1.,.52,.12)*(.55*hot+.30*smoothstep(-6.,-34.,d)),uN);                                  // the front is the hottest; at night all of it glows
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* a version for exactly n balls: loops of a known length run almost twice as fast on built-in graphics. Missing balls are parked far away */
  const FIXED = (src, n) => src.replace("uniform int uNb;", `const int uNb=${n};`);

  window.GLASS_SL = { NB, NL, NS, NF, NH, NA, HEAD, BASE, PIX, FULL, QUAD, SHADOW, CAUSTIC_VS, CAUSTIC_FS, WORLD, DROP_FS, PLATE_FS, BIG_FS, SHARD_FS, PHONE_FS, SIGN_FS, ORB_FS, MELT_FS, FIXED };
})();
