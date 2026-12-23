/* ==========================================================
   НАСКВОЗЬ · shaders
   The sources only, engine.js runs them.
     shadow   soft shadow of everything raised, on the page plane (half size, kept while nothing moves)
     caustic  a net of light rays goes through the drop and lands on the page
     world    the white relief: ground, letters, buttons, light
     drop     amber made of balls that flow into each other
     plate    amber that floods a button or a link
     melt     molten amber in the letter moulds (intro)
   Units: CSS pixels, y down, z towards the viewer. The page is the plane z = 0.
   ========================================================== */
(function () {
  "use strict";
  const NB = 12;  // balls in one body of glass
  const NL = 10;  // letters of the name
  const NS = 6;   // raised page elements in view
  const NF = 9;   // loose balls that light the page on their own

  const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
  const FULL = HEAD + "void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";
  const QUAD = HEAD + "uniform vec4 uQ; uniform vec2 uR; void main(){vec2 p=mix(uQ.xy,uQ.zw,vec2(gl_VertexID&1,gl_VertexID>>1)),c=p/uR*2.-1.;gl_Position=vec4(c.x,-c.y,0,1);}";

  const BASE = `
uniform vec2 uR; uniform float uPx; uniform vec3 uCam; uniform float uN;
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 srgb(vec3 c){ c=max(c,0.); c=mix(c,1.-exp(-(c-.8)*1.9)*.2,step(.8,c)); return mix(12.92*c,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c)); }
`;

  /* the name: x distance to the outline (minus = inside the letter), y letter number, z the way molten glass runs to this point */
  const NAME = `
uniform sampler2D uName; uniform vec4 uNr; uniform float uT; uniform float uLh[${NL}];
vec3 nm(vec2 p){ vec2 q=(p-uNr.xy)/uNr.zw, c=clamp(q,vec2(.001),vec2(.999)); vec3 t=textureLod(uName,c,0.).rgb; t.x+=length((q-c)*uNr.zw); return t; }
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
  const CAUSTIC_FS = HEAD + `in vec2 vO; in vec4 vT; in float vH; out vec4 o; uniform float uK, uMode;
void main(){ if(vH<.999) discard; if(uMode<.5){ o=vT; return; } vec2 a=dFdx(vO),b=dFdy(vO); o=vec4(vT.rgb*min(abs(a.x*b.y-a.y*b.x)*uK,7.),0.); }`;

  /* ---------- the white world ----------
     The ground is soft everywhere, so its light is worked out at half size (FLOOR) and spread over the page with fine
     plaster grain (FLAT). Letters and buttons are laid over it as finished colours with soft edges.
     EVEN = the letters have risen (after the intro): no moulds, one height for all. */
  const WORLD = (d) => def(d) + BASE + `
uniform sampler2D uNoise; uniform vec2 uL; uniform vec4 uLamp;   // way of the daylight over the page; the drop as a lamp: centre, reach
out vec4 o;
vec3 tone(vec3 c,vec2 s){ vec2 q=s/uR-.5; return srgb(c*(1.-dot(q,q)*mix(.10,.55,uN))); }
vec3 finish(vec3 c,vec2 s){ return tone(c,s)+(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+7.7)-1.)/255.; }
#ifdef FLAT
uniform sampler2D uFloor;
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx, l=uN>.5?clamp((uLamp.xy-s)/uLamp.z,-2.5,2.5):uL; vec3 g=textureLod(uNoise,s/320.,0.).rgb-.5;
  o=vec4(textureLod(uFloor,s/uR,0.).rgb*(1.+g.z*.009+dot(g.xy,l)*.0076)+(g.x+g.y)*.006,1.);   // the same grain also hides the steps between shades
}
#else
` + NAME + SOLIDS + `
uniform float uBev, uDay; uniform sampler2D uKeyT, uLampT, uCaus; uniform vec3 uKey, uSky, uD, uLu; uniform vec2 uReach;   // light: colours, direction, its way over the page + shortening, how much of it is daylight
uniform vec4 uMain; uniform vec3 uGlow;           // the drop: centre and radius; colour of its light
uniform vec4 uF[${NF}]; uniform int uNf;          // loose balls
uniform vec4 uPl, uPs;                            // flooded plate: centre, half thickness; half size, corner, on
uniform vec3 uAG, uAL;                            // how white the ground and the letters are
const vec3 AMBER=vec3(1.,.50,.10);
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
  vec2 q=P.xy/uR-.5; vec3 D=uD, V=normalize(uCam-P); float shK=mix(textureLod(uKeyT,P.xy/uR,0.).r,1.,lid), shL=mix(textureLod(uLampT,P.xy/uR,0.).r,1.,lid); if(own>=0.){ shK=own; shL=own; }
  float kl=max(uKey.r,uKey.b), nl=max(dot(N,D),0.), m=0.; vec3 ca=vec3(0.);
  // the drop bends the light: a coloured shadow with bright folds in it
  vec2 w0=P.xy-uL*P.z, w=w0/uR; if(P.z<uMain.z&&uDay>.01&&length(w0+uL*uMain.z-uMain.xy)<uReach.x){ vec4 a=textureLod(uCaus,w,.9), b=textureLod(uCaus,w,2.8); vec2 j=vec2(17.,9.)/uR; vec4 e=(textureLod(uCaus,w+j,4.)+textureLod(uCaus,w-j,4.)+textureLod(uCaus,w+vec2(-j.x,j.y)*1.2,4.)+textureLod(uCaus,w+vec2(j.x,-j.y)*1.2,4.))*.25;
    m=smoothstep(.02,.98,mix(e.a,b.a,.25))*uDay; ca=(a.rgb*.58+b.rgb*.42+e.rgb*.62)*uDay; }
  float iL=uLu.z; vec2 u=uLu.xy; vec3 small=vec3(0.);
  for(int i=0;i<uNf;i++){ vec4 b=uF[i]; vec3 e=b.xyz-P; float q2=dot(e,e), w2=b.w*b.w; if(q2>w2*64.) continue;
    small+=max(dot(N,e*inversesqrt(q2+1.))*.85+.15,0.)*w2/(q2*(1.+q2/(w2*26.))+w2*1.2);               // at night the small pieces are lamps too
    if(e.z<=0.||uDay<.01) continue; vec2 f=uL*e.z-e.xy; f+=u*dot(f,u)*(iL-1.); float k=length(f)/b.w; if(k>1.9) continue;
    float s=e.z/iL/b.w, pn=.05+.07*s, h=clamp(.16+.34*abs(s/1.5-1.),.16,.95), a=smoothstep(1.+pn,1.-pn,k); m=max(m,a*.92); ca+=AMBER*(min(.42/(h*h),3.6)*exp(-k*k/(h*h))+.20*a); }
  if(uPs.w>0.){ float dz=uPl.z-P.z, d=rbox(P.xy+uL*max(dz,0.)-uPl.xy,uPs.xy,uPs.z), pn=2.+abs(dz)*.10, a=smoothstep(pn,-pn,d)*step(0.,dz); m=max(m,a*.85*uPs.w); ca+=AMBER*a*uPs.w*(.34+.55*exp(-(d+7.)*(d+7.)*.04)); small+=.5*uPs.w*exp(-max(rbox(P.xy-uPl.xy,uPs.xy,uPs.z),0.)/13.)*step(P.z,uPl.z+uPl.w); }
  // a white room: brighter from above and from the light side; near the drop its blue part gets lost in the amber
  vec3 c=uSky*ao*(.80+.20*N.z+.13*dot(N.xy,D.xy))*mix(vec3(1.),vec3(1.04,.90,.70),m);
  c+=uKey*nl*shK*(1.05-.16*(q.x*.8+q.y*.6))*(mix(vec3(1.),vec3(.40,.185,.050),m)+ca);
  c+=uKey*gloss*pow(max(dot(N0,normalize(D+V)),0.),70.)*shK*(1.-m);
  vec3 e=uMain.xyz-P; float r=length(e)-uMain.w; c+=kl*vec3(.12,.042,.005)*exp(-max(r,0.)/(uMain.w*.42))*ao*(.55+.45*max(dot(N,normalize(e)),0.));   // light that leaves the glass sideways
  if(uGlow.r>.004){
    vec3 d=uLamp.xyz-P; float x=length(d)/uLamp.w; D=normalize(d); nl=max(dot(N,D)*.95+.05,0.); float at=uReach.y/(1.+.45*x*x+.55*x*x*x*x);
    vec3 G=uGlow*mix(vec3(1.),vec3(1.05,.56,.26),smoothstep(.5,2.1,x));                                  // turns to ember red as it fades
    c+=G*at*(nl*(shL*.97+.03)*(.80+textureLod(uCaus,P.xy/uR,1.3).rgb)+.030*ao+gloss*.8*shL*pow(max(dot(N0,normalize(D+V)),0.),50.))+uGlow*.62*small;
    return c*alb+uGlow*vec3(1.,.92,.70)*(.030*exp(-x*x*.42)+.006*exp(-x*.8))*uReach.y; }                             // and a little haze in the air
  return c*alb; }

#ifdef FLOOR
void main(){ // y runs down here, like in the other side pictures
  vec2 s=gl_FragCoord.xy/uPx; vec3 t=nm(s), add=vec3(0.); float h=lh(t.y), d=max(t.x,0.), ao=h>.01?1.-.42*(h/uT)*exp(-d/(h*.30)):h<-.3?1.-.10*exp(-d/6.):1.;
  for(int i=0;i<uNs;i++){ vec4 b=uS[i], m=uSm[i]; float q=max(rbox(s-b.xy,b.zw,m.x),0.); ao*=1.-.36*exp(-q/(m.y*.5+1.)); add+=m.z*pow(max(1.-q/78.,0.),5.)*vec3(1.,.31,.035)*.50*uN; }   // at night amber light leaks out from under the black button
  vec3 c=shade(vec3(s,0.),vec3(0.,0.,1.),uAG,ao,0.,-1.,0.)+add+pour(s,1.); o=vec4(tone(c,s),1.);
}
#endif

#ifdef LETTERS
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx, v=(uCam.xy-s)/uCam.z; float lv=max(length(v),.004);
  vec3 P=vec3(s,0.), N=vec3(0.,0.,1.), alb=uAL; float ao=1., gloss=.10, own=-1., cov=0., z=uT, h=0., md=1e3, mz=0.; bool done=false, wall=false; vec2 a=s+v*uT, ma=a; vec3 t=nm(a);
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
    if(h<-.3){ cov=clamp(.5-t.x*uPx,0.,1.);                                   // a mould cut into the page: look down into it
      if(cov>0.){ float zz=0., d=-t.x; bool w=false; vec2 b=s; alb=uAG; gloss=0.;
        for(int i=0;i<8;i++){ if(d<.3){ w=true; break; } float dz=max(d,.5)/lv; if(zz-dz<=h){ zz=h; b=s+v*zz; d=-nm(b).x; w=d<0.; break; } zz-=dz; b=s+v*zz; d=-nm(b).x; }
        P=vec3(b,zz); if(w) N=vec3(-nmg(b),0.); ao=w?mix(.42,.95,smoothstep(h,0.,zz)):1.-.55*exp(-max(d,0.)/(-h*.42));
        float L=length(uL), r=1., D=-zz, q=.4+D*.02; for(int i=0;i<14;i++){ q=min(q,D); float e=-nm(b+uL*q).x; r=min(r,.5+.5*e/(.2*q*L+1.)); if(r<=0.||q>=D) break; q+=max(abs(e)*.62/L,D*.055); } own=smoothstep(0.,1.,r); } }
    else
#endif
    if(md*uPx<1.){ cov=1.-md*uPx; h=lh(nm(ma).y); float bv=max(min(uBev,h*.5),.01), up=smoothstep(h-bv*1.4,h,mz); N=normalize(vec3(nmg(ma),.03+.75*up)); ao=mix(.52,1.,mz/max(h,.01)); P=vec3(ma,mz); wall=up<.35; }   // the outline that ends right next to this pixel
  }
  if(cov<.004) discard;
  if(wall){ if(uGlow.r>1.){ vec3 d=uLamp.xyz-P; vec2 l=d.xy/max(d.z,6.); l*=min(1.,6./max(length(l),.01)); own=wallSh(P+N*1.2,l,uLamp.z,.13); } else if(dot(N,vec3(uL,1.))>0.) own=wallSh(P+N*1.2,uL,1e4,.20); }
  vec3 c=shade(P,N,alb,ao,1.,own,gloss);
#ifndef EVEN
  c+=pour(s,N.z);
#endif
  o=vec4(finish(c,s),1.)*cov;
}
#endif

#ifdef BLOCKS
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx, v=(uCam.xy-s)/uCam.z;
  for(int i=0;i<uNs;i++){ vec4 b=uS[i], m=uSm[i]; vec2 c=s-b.xy; if(any(greaterThan(abs(c),b.zw+m.y*1.6+4.))) continue;
    float dl=rbox(c+v*m.y,b.zw,m.x), du=dl, zw=-1., zc=m.y, q=dl; for(int j=1;j<=6;j++){ float z=m.y*(1.-float(j)/6.), d=rbox(c+v*z,b.zw,m.x); if(q>0.&&d<=0.) zw=z+m.y/6.*d/(d-q); if(d<du){ du=d; zc=z; } q=d; }
    float cov=clamp(.5-du*uPx,0.,1.); if(cov<=0.) continue;                    // however thin the visible wall is, it does not flicker
    float lc=clamp(.5-dl*uPx,0.,1.), bv=min(5.,m.y*.55), k=clamp((bv+dl)/bv,0.,1.); if(zw<0.) zw=zc; zw=mix(zw,m.y,lc);
    vec2 a=c+v*zw, e=vec2(.8,0.), g=vec2(rbox(a+e.xy,b.zw,m.x)-rbox(a-e.xy,b.zw,m.x),rbox(a+e.yx,b.zw,m.x)-rbox(a-e.yx,b.zw,m.x)); g/=max(length(g),1e-4);
    vec3 n=vec3(g*k,sqrt(max(1.-k*k,0.))+.02), N=normalize(mix(vec3(g,.02),n,lc)), P=vec3(a+b.xy,zw), al=mix(uAL,vec3(.0042,.0042,.005),m.z), x=shade(P,N,al,mix(.55,1.,zw/m.y),1.,-1.,m.z>.5?0.:.12);
    if(m.z>.01){ vec3 r=reflect(normalize(vec3(s,0.)-uCam),N); float w=smoothstep(.55,.98,dot(r,uD));   // black lacquer mirrors the window, its side is lit by the light underneath
      x+=m.z*(mix(vec3(.030,.033,.037),vec3(.010,.008,.007),uN)*(.35+w)+mix(vec3(.10),vec3(.03),uN)*pow(1.-max(N.z,0.),2.)*max(dot(N.xy,uLu.xy),0.)+vec3(1.,.31,.035)*.50*uN*mix(1.,pow(max(1.-n.z,0.),1.5),lc)); }
    o=vec4(finish(x,s),1.)*cov; return; }
  discard;
}
#endif
#endif`;

  /* ---------- how amber looks: the same for the drop, the plate and the melt ---------- */
  const AMBER = `
uniform sampler2D uInk; uniform vec4 uInkR; uniform vec3 uSig, uD; uniform vec2 uLu; uniform float uIor, uHot, uCalm, uLit; uniform vec4 uCore; uniform vec4 uBub[7]; uniform mat3 uW1, uW2;
float brim(vec3 r,vec3 n){ float c=dot(r,n), k=1.-uIor*uIor*(1.-c*c); return smoothstep(1.7*fwidth(k),0.,k); }   // 1 = the light can not leave the glass here any more; the border of that zone is one pixel soft
float DEN=1., INK=0.; vec3 GLOW=vec3(0.);   // depth of the colour at this pixel; dark print and night light of a plate
// the room in the reflections: one big soft window on the light side, a thin strip on the other
vec4 room(vec3 r){
  vec3 a=r*uW1, b=r*uW2; vec2 q=a.xy/max(a.z,.05), p=b.xy/max(b.z,.05);
  float w=smoothstep(.016,-.016,rbox(q,vec2(.44,.33)*mix(1.,.52,uN),.12*mix(1.,.6,uN)))*step(.05,a.z)*(.72+.28*smoothstep(-.35,.35,q.y+q.x*.5));
  float k=smoothstep(.04,-.04,rbox(p,vec2(.95,.055),.05))*step(.05,b.z)*.42*smoothstep(1.,.2,abs(p.x));
  vec3 day=mix(vec3(.20,.13,.09),vec3(.96,.97,1.),smoothstep(-.05,.85,r.z)), ngt=mix(vec3(.004,.004,.006),vec3(.022,.026,.038),smoothstep(-.1,.9,r.z));
  return vec4(mix(day,ngt,uN),w*mix(1.,.42,uN)+k*mix(1.,.14,uN)); }
// behind the glass is the same page made of its own code: A is seen through amber, E shines by itself
void inside(vec2 a0,vec2 a1,float fw,out vec3 A,out vec3 E){
#ifdef SLAB
  vec3 k=texture(uInk,(a0-uInkR.xy)/uInkR.zw,-.9).rgb;
#else
  vec3 k=texture(uInk,(a0-uInkR.xy)/uInkR.zw).rgb;
#endif
  float d0=1e3,d1=1e3,h=0.;
  if(all(greaterThan(a0,uNr.xy-60.))&&all(lessThan(a0,uNr.xy+uNr.zw+60.))){ vec3 t=nm(a0); d0=t.x; h=lh(t.y); d1=nm(a1).x; }
  float w=clamp(fw,1.,9.), on=smoothstep(2.,24.,abs(h)), in0=smoothstep(.7*w,-.7*w,d0)*on, in1=smoothstep(.7*w,-.7*w,d1)*on, wall=in0+in1-2.*in0*in1;
#ifdef SLAB
  INK=min(k.b+k.r*.85,1.); A=mix(vec3(1.10,1.02,.88),vec3(.060,.024,.009),uN); E=mix(vec3(1.,.95,.82),vec3(1.,.74,.40),uN)*k.g*(1.-k.b)*mix(.55,.22,uN); return;
#endif
  vec3 page=mix(vec3(1.10,1.02,.88),vec3(.060,.024,.009),uN), well=mix(vec3(.46,.120,.030),vec3(.020,.006,.003),uN);
  A=mix(page,well*(1.-.35*exp(d0/14.)*in0),in0); A=mix(A,mix(page*.62,well*2.2,.62),wall*.8);
  E=mix(vec3(1.,.90,.62),vec3(1.,.66,.26),uN)*k.r*max(in0,.55*(1.-on))*mix(1.,1.25,uN);
  E+=mix(vec3(1.,.96,.86),vec3(1.,.74,.40),uN)*k.g*mix(.85,1.15,uN);
  E+=mix(vec3(1.,.95,.84),vec3(1.,.80,.48),uN)*(smoothstep(1.5*w,.5*w,abs(d1+.5))*.95+smoothstep(1.1*w,.3*w,abs(d0))*.38)*on/sqrt(w);
}
// s screen point, p entry, n normal, r1 way inside, L its length, q exit, n2 normal there, r2 way out
vec3 amber(vec4 core,vec2 s,vec3 rd,vec3 p,vec3 n,vec3 r1,float L,vec3 q,vec3 n2,vec3 r2,float tir){
  float nv=max(dot(n,-rd),0.), day=1.-uN, dn=max(-r2.z,.12), lim=uCore.w*2.+50.;
  vec2 f0=q.xy+r2.xy*(max(q.z,0.)/dn)-s, f1=q.xy+r2.xy*(max(q.z-uT,0.)/dn)-s; f0*=lim/(lim+length(f0)); f1*=lim/(lim+length(f1));
  vec3 A,E; inside(s+f0,s+f1,length(fwidth(s+f0))*uPx*.6,A,E);
  // rays that never reach the page run around inside the rim: cognac on the light side, burning gold on the far one
  float side=dot(n.xy/max(length(n.xy),1e-3),-uLu), lost=max(smoothstep(-.42,-.06,r2.z),tir*.94), gold=smoothstep(-.15,1.,side);
  A=mix(A,mix(mix(vec3(.30,.085,.022),vec3(1.9,1.30,.60),gold*gold),vec3(.10,.026,.006),uN),lost); E*=(1.-tir)*smoothstep(-.17,-.52,r2.z);   // the drawing gives up a little before the rim, where it would crumble into dots
  // the page under the drop is lit by the light the drop itself has gathered: deeper towards the lamp, golden on the far side
  float run=dot(s+f0*.6-uCore.xy,-uLu)/uCore.w; A*=mix(vec3(1.),mix(vec3(.80,.70,.55),vec3(1.22,1.30,1.35),smoothstep(-.95,.95,run)),day);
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
  float F=.04+.96*pow(1.-nv,5.); vec4 e=room(reflect(rd,n)); c=mix(c,e.rgb,F*mix(.80,.9,uN)); c=mix(c,vec3(1.06),clamp(e.a*(.90+F),0.,1.)*uCalm);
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
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx; vec3 rd=normalize(vec3(s,0.)-uCam); float tc=dot(uMc-uCam,rd); vec3 ro=uCam+rd*tc;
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
out vec4 o; uniform vec4 uSl, uSh;   // centre, half thickness; half size, corner
float map(vec3 p){ vec2 q=vec2(rbox(p.xy-uSl.xy,uSh.xy,uSh.z)+uSl.w,abs(p.z-uSl.z)); return length(max(q,0.))+min(max(q.x,q.y-uSl.w),0.)-uSl.w; }
vec3 grad(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*.6); } return n/max(length(n),1e-6); }
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx; vec3 rd=normalize(vec3(s,0.)-uCam);
  float t=(uCam.z-uSl.z-uSl.w-.5)/-rd.z, te=(uCam.z-uSl.z+uSl.w)/-rd.z, m=1e3, tm=t; for(int i=0;i<12;i++){ float d=map(uCam+rd*t); if(d<m){ m=d; tm=t; } if(d<.08) break; t+=d; if(t>te) break; }
  float al=clamp(1.-(m-.08)*uPx,0.,1.); if(al<=.004) discard;
  vec3 p=uCam+rd*tm, n=grad(p); float nv=dot(n,-rd); if(nv<.03) n=normalize(n-rd*(.03-nv));
  vec3 r1=refract(rd,n,1./uIor), q=p-n*.4; float L=0.; for(int i=0;i<12;i++){ float d=-map(q); if(d<.12) break; d=max(d,.25); q+=r1*d; L+=d; }
  vec3 n2=grad(q), r2=refract(r1,-n2,uIor); float tir=brim(r1,n2); if(dot(r2,r2)<.01){ tir=1.; r2=reflect(r1,-n2); }
  { float k=clamp(-rbox(p.xy-uSl.xy,uSh.xy,uSh.z)/min(uSh.x,uSh.y),0.,1.); GLOW=mix(vec3(.62,.14,.010),vec3(1.12,.47,.085),smoothstep(0.,.75,k)); }   // a lantern: lit evenly along its length
  o=vec4(srgb(amber(uCore,s,rd,p,n,r1,L,q,n2,r2,tir))+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* ---------- molten amber in the moulds: a flat liquid with a round edge, no need to march through it ---------- */
  const MELT_FS = HEAD + BASE + NAME + AMBER + `
out vec4 o; uniform vec4 uMl; uniform float uIn[${NL}], uFar;   // surface height, floor, how far the front has run, time; how much of a letter is gone, how much there is to lose
vec2 liq(vec2 p){ vec3 t=nm(p); int id=clamp(int(t.y+.5),0,${NL - 1}); float w=uMl.w, a=t.x+uIn[id]+.8, f=t.z-uMl.z+sin(p.y*.05+w*3.)*5.+sin(p.x*.031-w*2.1)*6., k=26., h=max(k-abs(a-f),0.)/k; return vec2(max(a,f)+h*h*h*k*.16667,uIn[id]); }
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx, v=(uCam.xy-s)/uCam.z; float hz=uMl.x-uMl.y, rad=min(hz*.8,20.);
  vec2 a=s+v*uMl.x; float d=liq(a).x; for(int i=0;i<2;i++){ float k=clamp((rad+d)/rad,0.,1.); a=s+v*(uMl.x-rad*(1.-sqrt(1.-k*k))); d=liq(a).x; }
  float al=clamp(.5-d*uPx,0.,1.)*smoothstep(.80,.46,liq(a).y/uFar); if(al<=.004) discard;   // the last thin threads melt away instead of breaking into dashes
  vec2 e=vec2(2.6,0.), g=vec2(liq(a+e.xy).x-liq(a-e.xy).x,liq(a+e.yx).x-liq(a-e.yx).x); g/=max(length(g),1e-4); float k=clamp((rad+d)/rad,0.,1.), w=uMl.w;
  g=g*k+vec2(sin(a.y*.045+w*2.3)+.5*sin(a.x*.07-w*1.7),sin(a.x*.040-w*1.9)+.5*sin(a.y*.065+w*2.6))*.045;
  vec3 rd=normalize(vec3(s,0.)-uCam), n=normalize(vec3(g,sqrt(max(1.-k*k,0.))+.10)), p=vec3(a,uMl.x-rad*(1.-sqrt(1.-k*k))), r1=refract(rd,n,1./uIor); float L=(p.z-uMl.y)/max(-r1.z,.2); vec3 q=p+r1*L;
  vec3 c=amber(uCore,s,rd,p,n,r1,L,vec3(q.xy,0.),vec3(0.,0.,-1.),vec3(0.,0.,-1.),0.); float hot=smoothstep(170.,0.,uMl.z-nm(a).z);
  c+=mix(vec3(.50,.20,.02)*hot,vec3(1.,.30,.03)*.42+vec3(1.,.52,.12)*(.55*hot+.30*smoothstep(-6.,-34.,d)),uN);                                  // the front is the hottest; at night all of it glows
  o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.)*al;
}`;

  /* a version for exactly n balls: loops of a known length run almost twice as fast on built-in graphics. Missing balls are parked far away */
  const FIXED = (src, n) => src.replace("uniform int uNb;", `const int uNb=${n};`);

  window.GLASS_SL = { NB, NL, NS, NF, FULL, QUAD, SHADOW, CAUSTIC_VS, CAUSTIC_FS, WORLD, DROP_FS, PLATE_FS, MELT_FS, FIXED };
})();
