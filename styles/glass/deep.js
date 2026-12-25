/* ==========================================================
   НАСКВОЗЬ · deep
   What it looks like inside the amber. Drawn on the sheet under the text, dive.js says what is where.
     soft     the resin itself: sheets of flow lines at several depths, rays of light, a clearing behind the text (half size)
     lay      the same on the page, with grain; during the dive only through a circle, the window in the ball
     spangle  "sun spangles": round cracks that glitter when you move
     fossil   signs of code that the resin has kept, like it keeps insects
     air      bubbles; the big ones carry the skills
     me       the portrait: a relief of amber, the light follows the hand
     dust     specks, near ones become soft discs of light
     globe    a bubble on the thread: another style of this site lives in it, see worlds.js
     thread   the way from one bubble to the next, it takes the colours of the worlds it joins
     lens     the way out: a hole in the resin, the room behind it is squeezed towards the rim, like the sky seen from under water
   Depth is counted in reading distances: 1 = as far from the eye as the page usually stands. Colours go through the same law as in
   the drop (Beer-Lambert), so the inside has the colour of the outside.
   ========================================================== */
(function () {
  "use strict";
  const { clamp, mix } = window.GLASS.util, SL = window.GLASS_SL, STEP = 0.62; // STEP: how far apart the sheets of flow lines stand

  const IN = SL.HEAD + SL.BASE + SL.PIX + `
uniform sampler2D uSoft; uniform vec4 uMk; uniform float uMl; uniform vec2 uSn, uSs;   // the soft picture of the resin (uSs: the part of the sheet it fills); the ball everything is seen through: centre, radius, how far its window has opened (1 = to the rim, 1e6 = no ball any more); where the light comes from
float off(vec2 q){ vec3 r=normalize(vec3(q,0.)-uCam), e=uCam-uMk.xyz; float b=dot(e,r); return b>0.?9.:sqrt(max(dot(e,e)-b*b,0.))/uMk.w; }   // 0 = through the middle of the ball, 1 = past its rim
uniform vec4 uHo;   // the way out, a hole in the resin: centre, radius (0 = there is none), time
float rim(vec2 q){ vec2 e=q-uHo.xy; float a=atan(e.y,e.x), t=uHo.w; return length(e)/(uHo.z*(1.+.018*sin(a*3.+t*1.7)+.012*sin(a*5.-t*2.3)+.006*sin(a*8.+t*3.1))); }   // 1 = at its edge
float mk(vec2 q){ float m=uMl>1e5?1.:smoothstep(uMl+.004,uMl-.004,off(q)); if(uHo.z>0.) m*=smoothstep(.990,1.004,rim(q)); return m; }
vec3 soft(vec2 q){ return textureLod(uSoft,clamp(q/uR,vec2(.003),vec2(.997))*uSs,0.).rgb; }
vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.0125229; }
out vec4 o;
`;

  const SOFT = IN + `
uniform vec4 uGo, uCl, uCo, uEx;   // way flown in sheets, time, how calm the clearing is; the clearing: centre, half size; the core that glows at night: place, reach, strength; the way out: place, reach, how thin the resin has become there
const vec3 SIG=vec3(.13,1.02,3.4);
float ridge(float x){ x=1.-abs(sin(x)); return x*x; }
// one sheet: resin that ran down in waves and froze. x: broad folds, y: bright thin threads
vec2 sheet(vec2 p,float s){
  vec2 w=p*1.15+s*vec2(1.7,2.3); p+=.62*vec2(sin(w.y*1.25+1.1*sin(w.x*.8)),sin(w.x*1.05+s)); p+=.20*vec2(sin(p.y*3.1+s*3.),cos(p.x*2.6-s*2.));
  float a=p.x*1.55+p.y*.62, k=ridge(a*1.25+s), f=ridge(a*3.7+1.5*sin(p.y*1.7+s)), e=smoothstep(-.40,.80,sin(p.y*.77+s*5.)*sin(p.x*.58-s*2.)+.25*sin(p.x*1.9+p.y*1.3+s));
  return vec2(k*k,f*f*f)*e; }
void main(){
  vec2 q=gl_FragCoord.xy/uPx, ray=(q-uCam.xy)/uCam.z, eye=(uCam.xy-uR*.5)/uCam.z, u=(q-uSn)/uR.y; float sun=length(u), a=atan(u.y,u.x), T=uGo.y;
  float calm=uGo.z*smoothstep(150.,-90.,rbox(q-uCl.xy,uCl.zw,80.)), keep=1.-.80*calm, tau=0., lit=0.;
  for(int i=0;i<5;i++){ float D=(float(i)+1.-fract(uGo.x))*${STEP}+.08, s=hash(vec2(floor(uGo.x)+float(i),3.7))*19., w=smoothstep(.10,.60,D)*smoothstep(${(5 * STEP + 0.08).toFixed(3)},${(3.3 * STEP).toFixed(3)},D);
    vec2 f=sheet((eye+ray*D)*2.0+vec2(s*3.1,s*1.7+T*.010),s); tau+=f.x*w*(.24+.30/(1.+D)); lit+=f.y*w*(.35+.65/(1.+D)); }
  float ry=(.5+.5*sin(a*17.+T*.05+2.*sin(a*6.+.4)))*(.5+.5*sin(a*39.-T*.07+1.3*sin(a*11.))); ry*=ry; vec2 v=q/uR-.5, xe=(q-uEx.xy)/uEx.z; float rim=dot(v,v), ex=uEx.w*exp(-dot(xe,xe)*1.4), xa=atan(xe.y,xe.x), wv=ex>.004?ridge(length(xe)*5.2-T*.9+.9*sin(xa*3.+T*.4)+.6*sin(xa*7.-T*.6)):0.; keep*=1.-.55*ex;
  vec3 c=exp(-SIG*(.36+.50*smoothstep(.15,1.7,sun)+rim*.50+tau*keep*1.05)*(1.-.93*ex))*mix(1.26,.98,smoothstep(.1,1.7,sun));                // day: the light of the room comes through the resin
  c+=vec3(1.,.76,.26)*(.36*exp(-sun*sun*2.6)+ry*keep*.26*exp(-sun*.9))+vec3(1.,.64,.15)*lit*keep*.24*(1.-.5*smoothstep(.2,1.8,sun)); c=mix(c,vec3(1.05,.70,.23),calm*.40); c/=max(1.,c.r*.93); c+=vec3(1.,.90,.66)*ex*(.22+.34*wv*wv); c=mix(c,vec3(1.,.985,.95),ex*ex*.80);   // too much light must turn gold, not lemon; on the way out it turns white
  if(uN>.002){ float e=length((q-uCo.xy)/uCo.z), g=uCo.w*(.95*exp(-e*e*1.5)+.42*exp(-e*1.05)), t=exp(-tau*1.7);              // night: it is dark, only the core of the drop burns
    vec3 n=vec3(.018,.0052,.0016)+(vec3(.95,.235,.022)*g+vec3(1.,.55,.14)*g*g*g*.55)*t+vec3(1.,.40,.07)*lit*(.020+.42*g)+vec3(1.,.42,.08)*ry*keep*.022*exp(-sun*1.1); n*=mix(1.,.26,calm)*(1.-rim*.9); n=n*(1.-.86*ex)+vec3(1.,.50,.12)*ex*(1.-ex)*(.10+.34*wv*wv); c=mix(c,n,uN); }
  o=vec4(srgb(c),1.);
}`;

  const LAY = IN + `
uniform sampler2D uNoise;
void main(){ vec2 q=scr(), e=vec2(0.); float a=mk(q), r=0.; if(a<=0.) discard; if(uMl<1e5){ e=(uCam.xy+(uMk.xy-uCam.xy)*uCam.z/max(uCam.z-uMk.z,1.)-q)*.34; r=min(off(q)/min(uMl,1.),1.); }   // near the rim of the ball everything is bent, like through a real one
  vec3 g=textureLod(uNoise,q/300.,0.).rgb-.5, dk=uMl<1e5?exp(-vec3(.05,.30,.95)*r*r*r*smoothstep(1.02,.55,uMl)*.8)*(1.+.10*smoothstep(1.,.3,uMl)):vec3(1.); o=vec4(soft(q+e*r*r*r*r)*dk*(1.+g.z*.022)+(g.x+g.y)*.007+(hash(gl_FragCoord.xy)-.5)/255.,1.)*a; }`;

  /* the rim of the hole. Inside: what stands behind it, squeezed more and more towards the edge, every colour a little differently. Outside: the lip of the resin */
  const LENS = IN + `
uniform sampler2D uSee; uniform vec3 uLe;   // the room as it was drawn a moment ago; how strongly it is bent, how thick the resin at the rim is, strength of the lip
const vec3 SIG=vec3(.13,1.02,3.4);
vec3 see(vec2 q){ return lin(textureLod(uSee,vec2(q.x/uR.x,1.-q.y/uR.y),0.).rgb); }
void main(){
  vec2 q=scr(), e=q-uHo.xy; float r=rim(q); if(r<.40||r>1.30) discard; float l=length(e), s=dot(e/max(l,1.),normalize(uSn-uHo.xy+1e-3)), up=.5+.5*s; vec3 hot=mix(vec3(1.,.90,.62),vec3(1.,.56,.14),uN);
  float in0=smoothstep(1.004,.990,r), k=smoothstep(.40,1.,r), m=k*k*k*uLe.x; vec3 c=vec3(0.); float al=0.;
  if(in0>0.){ c=vec3(see(uHo.xy+e*(1.+m*.40)).r,see(uHo.xy+e*(1.+m*.50)).g,see(uHo.xy+e*(1.+m*.63)).b); c*=exp(-SIG*uLe.y*k*k*k*k*k); c*=1.-vec3(.34,.58,.74)*exp(-sq((r-.935)/.022))*uLe.z; c+=hot*(exp(-sq((r-.972)/.0095))*(.22+1.15*up*up)+exp(-sq((r-.90)/.020))*pow(1.-up,3.)*.50)*uLe.z*mix(1.,.8,uN); al=smoothstep(.40,.52,r)*in0; }
  float x=max(r-1.,0.), dark=exp(-x*26.)*.62*uLe.z, ln=exp(-sq((r-1.028)/.012))*(.10+.8*pow(1.-up,2.))*uLe.z, a2=(1.-in0)*clamp(dark+ln,0.,1.)*smoothstep(1.30,1.16,r); vec3 lip=mix(vec3(.30,.085,.010),vec3(.10,.020,.0022),uN)*dark+hot*ln;   // a dark fold and a line of light on its back
  vec3 col=srgb(c)*al+srgb(lip/max(dark+ln,1e-3))*a2; o=vec4(col,al+a2);
}`;

  /* every single thing: its place on the screen, its size there, how much out of focus it is; the rest is its own business */
  const IT = IN + `
uniform vec4 uIt, uA, uB;
`;

  const SPANGLE = IT + `
void main(){ // uA: its turn on the screen (cos, sin), how much of its face we see, seed; uB: strength, where the light stands for it
  vec2 q=scr(), e=(q-uIt.xy)/uIt.z; e=vec2(e.x*uA.x+e.y*uA.y,(e.y*uA.x-e.x*uA.y)/uA.z); float r=length(e), b=uIt.w; if(r>1.2+b) discard; float a=atan(e.y,e.x), s=uA.w;
  float R=1.+.050*sin(a*5.+s)+.030*sin(a*11.-s*2.)+.016*sin(a*23.+s*3.), in0=smoothstep(b+.015,-b-.015,r-R), sharp=1./(1.+b*14.);
  float fan=.5+.5*sin(a*19.+s+1.7*sin(r*4.6+s)+sin(a*7.-s)), wave=.5+.5*sin(r*15.-1.6*sin(a*3.+s)-s), line=exp(-sq((r-R*.985)/(.016+b)));
  float g=uB.y+a, glint=pow(.5+.5*sin(g*3.+fan*1.6),14.)+.7*pow(.5+.5*sin(g*5.-wave*2.+s),22.); glint*=smoothstep(.04,.42,r)*(.45+.55*fan)*sharp;
  vec3 day=mix(vec3(.62,.215,.026),vec3(1.05,.66,.20),mix(.5,fan*.62+wave*.38,sharp)), ngt=mix(vec3(.060,.013,.0016),vec3(.40,.115,.013),mix(.4,fan*.62+wave*.38,sharp)), c=mix(day,ngt,uN);
  float al=in0*mix(.30,.62,mix(.5,fan,sharp))*uB.x, w=in0*uB.x; c=c*al+(vec3(1.,.86,.52)*glint*1.5+vec3(1.,.74,.32)*line*.42*sharp)*w*mix(1.,.62,uN); al=max(al,min(1.,(glint+line*.3)*w*.8)); o=vec4(srgb(c/max(al,1e-3)),1.)*al*mk(q);
}`;

  const FOSSIL = IT + `
uniform sampler2D uArt; uniform vec2 uCell;   // uA: turn (cos, sin), corner of its cell in the picture; uB: strength, detail level; uCell: size of a cell
float ink(vec2 e){ vec2 c=clamp(e*.5+.5,.01,.99); return textureLod(uArt,uA.zw+c*uCell,uB.y).r; }
void main(){
  vec2 q=scr(), e=(q-uIt.xy)/uIt.z; e=vec2(e.x*uA.x+e.y*uA.y,e.y*uA.x-e.x*uA.y); if(any(greaterThan(abs(e),vec2(1.)))) discard; float a=ink(e); if(a<.004) discard;
  float h=.035+uIt.w*.5; vec2 g=vec2(ink(e+vec2(h,0.))-ink(e-vec2(h,0.)),ink(e+vec2(0.,h))-ink(e-vec2(0.,h))); g=vec2(g.x*uA.x-g.y*uA.y,g.x*uA.y+g.y*uA.x); vec2 l=normalize(uSn-uIt.xy); float d=dot(-g,l);
  vec3 c=mix(vec3(.215,.056,.0065),vec3(.030,.0068,.0011),uN)+mix(vec3(1.,.62,.20),vec3(.85,.26,.032),uN)*max(d,0.)*.95+vec3(1.,.40,.06)*max(-d,0.)*mix(.22,.10,uN); float al=smoothstep(.0,.75,a)*uB.x; o=vec4(srgb(c),1.)*al*mk(q);
}`;

  /* air in resin bends the light the wrong way round: in the middle you see the world behind, small and clear, towards the rim it turns into a mirror */
  const AIR = IT + `
// uA: strength, how much it is touched, time + seed
void main(){
  vec2 q=scr(), e=(q-uIt.xy)/uIt.z; float r=length(e), a=atan(e.y,e.x), t=uA.z, b=uIt.w; if(r>1.1+b) discard; vec2 l=normalize(uSn-uIt.xy), n=e/max(r,1e-3);
  float R=1.+(.010*sin(a*3.+t*1.3)+.007*sin(a*5.-t*1.9))*smoothstep(190.,40.,uIt.z); r/=R; e/=R; float in0=clamp((1.-r)*uIt.z/(1.+b*uIt.z)*uPx+.5,0.,1.); if(in0<=0.) discard;
  float s=dot(n,l), mid=smoothstep(.80,.60,r), k=min(r/.70,1.); vec3 far=lin(soft(uIt.xy+e*uIt.z*(1.5+3.4*k*k*k))), out1=lin(soft(uIt.xy-n*uIt.z*(1.2+2.2*(1.-r)))), c;
  vec3 clear=far*mix(1.10,1.35,uN)+mix(vec3(.085,.075,.050),vec3(.016,.0060,.0016),uN)*(1.-r*r), wall=out1*mix(vec3(.86,.46,.16),vec3(.60),uN); c=mix(wall,clear,mid);
  c*=1.-vec3(.22,.42,.60)*exp(-sq((r-.72)/.055))*mix(1.,.6,uN); c*=1.-vec3(.30,.55,.72)*smoothstep(.92,1.,r)*mix(1.,.4,uN);                               // two dark lines: where it stops being a window, and the edge itself
  float up=pow(max(s,0.),5.)*exp(-sq((r-.875)/.050)), dn=pow(max(-s,0.),2.5)*exp(-sq((r-.60)/.15)), ln=pow(max(-s,0.),6.)*exp(-sq((r-.93)/.030));
  vec2 w=e-l*.50; w=vec2(dot(w,l),dot(w,vec2(-l.y,l.x))); float win=smoothstep(.03,-.03,rbox(w,vec2(.060,.150),.05))*(1.-.5*smoothstep(-.1,.1,w.y));
  c+=mix(vec3(1.,.93,.74),vec3(1.,.62,.22),uN)*(up*mix(1.25,.85,uN)+dn*mix(.34,.34,uN)+ln*.7+win*mix(.95,.34,uN)); c+=uA.y*(mix(vec3(.16,.12,.05),vec3(.34,.10,.012),uN)*(1.-r*.5)+vec3(1.,.62,.18)*exp(-sq((r-.95)/.05))*.6);
  o=vec4(srgb(max(c,0.)),1.)*in0*uA.x*mk(q);
}`;

  /* a hollow in the resin with another style of this site inside. The picture has a depth of its own (its right half), so it stands behind the glass like a real place, and every scene moves in its own way.
     uA: strength, how much it is touched, time + seed, number of the scene; uB: seconds since you came (below 0: seen from afar), how far the picture has come out of the fog, how liquid it still is, how far you have flown into it;
     uGl: the light it throws into the resin, how far the big picture of that style is there; uF: the big picture on the screen: centre, half size (for the last bubble uF.x = how many styles are in it) */
  const GLOBE = IT + `
uniform sampler2D uPic, uBig; uniform vec4 uGl, uF;
const float WIN=.90;
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
float h1(float n){ return fract(sin(n*127.1+.7)*43758.5453); }
vec3 pic(vec2 v,float l){ return lin(textureLod(uPic,vec2(clamp(v.x*.25+.25,.003,.497),clamp(v.y*.5+.5,.004,.996)),l).rgb); }
float near(vec2 v,float l){ return textureLod(uPic,vec2(clamp(v.x*.25+.75,.503,.997),clamp(v.y*.5+.5,.004,.996)),l).r; }
vec2 deepen(vec2 v,vec2 w,float l){ float z=.5; for(int i=0;i<4;i++) z=mix(z,near(v+w*(z-.62),l),.8); return v+w*(z-.62); }   // which point of the picture is seen here when the eye stands at w
mat2 turn(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }

// racing: a night straight, five pairs of start lights over it. One by one they go on, all go out, and you are off
vec3 race(vec2 v,vec2 w,float T,float px){
  bool wait=T<.45; float t=wait?3.:mod(T-.45,11.), n=wait?5.:floor(t/.5)+1., run=wait?0.:max(t-3.3,0.), way=5.5*(run<2.4?run*run/4.8:run-1.2), spd=smoothstep(0.,1.6,run), lamp=wait?1.-smoothstep(.05,.32,T):run>0.?exp(-run*9.):1., fade=wait?1.:smoothstep(11.,10.3,t)*(T<11.45?1.:smoothstep(0.,.35,t));
  vec2 vp=w*.42+vec2(0.,.17), q=v-vp; float R=length(q); vec3 red=vec3(1.,.030,.022), c=mix(vec3(.0045,.0035,.007),vec3(.050,.0055,.007),smoothstep(-.9,.1,q.y)); float all0=min(n,5.)/5.*lamp;
  c+=red*all0*.016*exp(-abs(q.y)*3.);
  if(q.y>0.){ // the road
    float d=1./(q.y+.010), X=q.x*d, Z=d*.62+way, a=min(d*px*1.6,1.), far=exp(-d*.045); vec3 g=vec3(.016,.015,.018)*(1.+.5*noise(vec2(X*7.,Z*5.))*far);
    float ed=smoothstep(.05+a,.05,abs(abs(X)-1.02)), ds=smoothstep(.028+a,.028,abs(X))*smoothstep(.30-min(a,.2),.30+min(a,.2),abs(fract(Z*.5)-.5)*1.2), kb=smoothstep(.11+a,.11,abs(abs(X)-1.24)), st=smoothstep(-.12-a,.12+a,sin(Z*4.2));
    g=mix(g,vec3(.42,.40,.38),ed*.8*far); g=mix(g,vec3(.40),ds*.7*far); g=mix(g,mix(vec3(.55),vec3(.50,.010,.010),st),kb*far); g=mix(g,vec3(.006,.010,.007),smoothstep(1.36-a,1.36+a,abs(X))); g+=red*all0*(.11*exp(-X*X*1.4)*exp(-abs(q.y-.38)*3.4)+.006); c=g*smoothstep(0.,.03,q.y)+c*(1.-smoothstep(0.,.03,q.y));
  } else { float x=q.x*26., i=floor(x), f=fract(x)-.5; c+=vec3(1.,.82,.58)*step(.42,h1(i))*exp(-(f*f*30.+sq((q.y+.018+.012*h1(i+4.))*26.)*30./30.*9.))*.55; }   // lights of the grandstand
  float A=atan(q.y,q.x)*11.14, id=floor(A), f=abs(fract(A)-.5)*2., ph=fract(h1(id)*7.+way*.16), r0=ph*ph*1.5, dr=R-r0; c+=mix(vec3(1.,.88,.80),vec3(1.,.07,.05),step(.55,h1(id+9.)))*smoothstep(0.,.05+.10*r0,dr)*smoothstep(.10+.55*r0,.04,dr)*smoothstep(.9,.2,f)*spd*.85*smoothstep(.10,.5,R);
  vec2 p=v+w*.16-vec2(0.,-.36); float b=rbox(p,vec2(.76,.215),.06); c=mix(c,vec3(.0035),smoothstep(px,-px,min(b,min(rbox(p-vec2(0.,-.29),vec2(1.6,.022),.01),rbox(vec2(abs(p.x)-.50,p.y+.25),vec2(.018,.06),.005))))); c=mix(c,vec3(.030,.028,.030),smoothstep(.012+px,.012-px,abs(b+.012))*.7);
  float i=clamp(floor(p.x/.292+2.5),0.,4.); vec2 u=vec2(p.x-(i-2.)*.292,abs(p.y)-.098); float L=length(u), on=step(i+.5,n)*lamp, m=smoothstep(.084+px,.084-px,L), led=.72+.28*sin(u.x*230.)*sin(u.y*230.)*smoothstep(.02,.006,px);
  c=mix(c,mix(vec3(.020,.0022,.0026)*(1.+.8*smoothstep(.084,.0,length(u+vec2(.02,.03)))),(red*1.35+vec3(.9,.34,.24)*exp(-L*L*420.))*led,on),m); for(int k=0;k<5;k++){ vec2 g=vec2(p.x-(float(k)-2.)*.292,abs(p.y)-.098); c+=red*step(float(k)+.5,n)*lamp*(.17*exp(-length(g)*11.)+.010*exp(-length(g)*3.)); }
  return c*fade; }

// manga: the frame trembles as if drawn on twos, ink lines run towards the sun
vec3 manga(vec2 v,vec2 w,float T,float t,float l){
  float f=floor(t*8.), b=T<0.?.35:mix(.35,mix(1.,.35,smoothstep(.3,2.3,T)),smoothstep(0.,.12,T)); vec2 u=deepen(v,w,l+1.)+(vec2(h1(f),h1(f+3.1))-.5)*.007; vec3 c=pic(u,l); float z=near(u,l+1.);
  vec2 q=v-w*.55-vec2(.43,-.48); float a=atan(q.y,q.x)*13.37, id=floor(a), k=abs(fract(a)-.5)*2., R=length(q), R0=mix(.86,.30,b)+.34*h1(id+f*7.); float ink=smoothstep(0.,.10,min((R-R0)*1.2,.72)-k); return c*(1.-ink*(1.-smoothstep(.45,.75,z))); }

// radio: a level meter, its lamp warms up, the needle dances to music only it can hear
vec3 radio(vec2 v,vec2 w,float T,float t,float l,float px){
  float warm=T<0.?.62:mix(.62,mix(.24,1.,smoothstep(.15,.95,T))*(T<.8?1.-.45*step(.55,h1(floor(T*22.))):1.),smoothstep(0.,.10,T)), sw=T<0.?0.:smoothstep(.45,1.2,T), beat=pow(abs(sin(t*3.1)),6.)*.34+pow(abs(sin(t*1.55+.6)),14.)*.30, A=mix(-.80,-.16+beat+.13*sin(t*5.3+1.)+.08*sin(t*11.7+2.),sw); A=min(A,.78);
  vec2 u=v-w*.34, P=vec2(0.,.586), d=vec2(sin(A),-cos(A)), g=vec2(-d.y,d.x), s=u-P-vec2(.030,.045), p=v+w*.05-P; vec3 c=pic(u,l);
  float al=dot(s,d), ac=abs(dot(s,g)); c*=1.-.45*smoothstep(.030,.004,ac)*step(0.,al)*smoothstep(1.02,.94,al); al=dot(p,d); ac=abs(dot(p,g)); c=mix(c,vec3(.010,.004,.002),smoothstep(px,-px,ac-.0135*(1.-.55*al))*step(0.,al)*smoothstep(1.0+px,1.0-px,al));
  float e=length(p); c=mix(c,vec3(.012,.006,.004)+vec3(.30,.20,.12)*smoothstep(.15,.0,length(p+vec2(.05,.07)))*.6,smoothstep(.150+px,.150-px,e)); c*=1.-.55*smoothstep(.17,.150,e)*step(.150,e); return c*warm*(1.+.05*sin(t*9.)*sw); }

// black hole: the matter keeps running around it. Two copies of the picture slide along the stream and take turns
vec3 hole(vec2 v,vec2 w,float t,float l){
  vec2 u=deepen(v,w,l+2.); float r=length(u), band=exp(-sq((u.y-.13+.10*u.x)/.15))*smoothstep(1.15,.9,abs(u.x)), m=max(smoothstep(.55,.66,r)*smoothstep(1.35,.9,r),band); vec2 d=normalize(mix(vec2(u.y,-u.x)/max(r,.05),vec2(1.,-.10),band)+1e-4)*m*.17; float a=fract(t*.30), b=fract(t*.30+.5);
  vec3 c=mix(pic(u-d*(a-.5),l),pic(u-d*(b-.5),l),abs(a*2.-1.)); return c*(1.+.16*sin(atan(u.y,u.x)*3.+t*1.7)*m)*1.12; }

// dots: they come flying from all sides and gather into the face
vec3 dots(vec2 v,vec2 w,float T,float l){
  vec2 u=deepen(v,w,l+2.); vec3 c=pic(u,l); float g=1.-smoothstep(.0,1.6,T); if(g>.003){ vec2 n=floor(u*46.), h=vec2(h1(dot(n,vec2(1.,57.))),h1(dot(n,vec2(27.,3.))))-.5; float k=clamp(g*1.4-h1(dot(n,vec2(7.,13.)))*.8,0.,1.); vec3 s=pic((n+.5)/46.+h*k*.8,l+1.5), bg=vec3(step(u.x,.235-.17*(u.y+1.)))*.98+.004; c=mix(c,mix(bg,s,smoothstep(.46,.34,length(fract(u*46.)-.5)*(1.+k*.5))),smoothstep(0.,.08,k)); } return c; }

// oasis: the island sways in the air, the water falls, fireflies wander, the moon breathes
vec3 oasis(vec2 v,vec2 w,float t,float l){
  vec2 u=deepen(v,w+vec2(.02*sin(t*.5),.10*sin(t*.8)),l+3.); vec3 c=pic(u,l); float m=smoothstep(-.55,-.50,u.x)*smoothstep(-.34,-.39,u.x)*smoothstep(.56,.62,u.y); if(m>.01){ float a=fract(t*.55), b=fract(t*.55+.5); c=mix(c,mix(pic(u-vec2(0.,.16*(a-.6)),l),pic(u-vec2(0.,.16*(b-.6)),l),abs(a*2.-1.))*1.1,m); }
  for(int i=0;i<10;i++){ float f=float(i), z=.3+.9*h1(f+5.); vec2 p=vec2(h1(f)*1.7-.85,h1(f+2.)*1.1-.40)+vec2(sin(t*.43*z+f*2.),cos(t*.57*z+f))*.13+w*(z-.6)-v; c+=vec3(1.,.72,.26)*exp(-dot(p,p)*mix(5200.,1500.,h1(f+8.)))*(.55+.45*sin(t*2.3*z+f*3.))*1.5; }
  { vec2 p=u-vec2(.33,-.41); c+=vec3(.42,.62,.85)*exp(-dot(p,p)*9.)*(.10+.06*sin(t*.9)); } return c*1.12; }

// galaxy: it leans away from us and turns in its own plane
vec3 galaxy(vec2 v,vec2 w,float t,float l){
  vec2 u=deepen(v,w,l+2.)*1.02; mat2 A=turn(-.646); vec2 p=u*A; p.y/=.60; p=turn(.34*sin(t*.11))*p; p.y*=.60; p=A*p; vec3 c=pic(p,l)*smoothstep(1.16,.94,max(abs(p.x),abs(p.y))); float s=max(c.r,max(c.g,c.b)); return c*(1.25+.5*smoothstep(.25,.9,s)*sin(t*3.+u.x*40.+u.y*31.))+vec3(1.,.72,.40)*exp(-dot(u,u)*16.)*.16; }

// anime opening: speed lines beat behind the hero, on every beat the camera jumps a little closer
vec3 opening(vec2 v,vec2 w,float T,float t,float l){
  float b=fract(t*1.3333), hit=exp(-b*6.)*(T<0.?.35:1.), f=floor(t*10.); vec2 u=deepen(v,w,l+2.)*(1.-.035*hit); vec3 c=pic(u,l); float back=smoothstep(.45,.25,near(u,l+2.)); vec2 p=u-vec2(-.10,-.12); float R=length(p), A=atan(p.y,p.x)*9.55, i=floor(A), g=abs(fract(A)-.5)*2., on=step(.52,h1(i+f*7.)), len=.62+.30*h1(i*3.+f);
  c=mix(c,vec3(1.),back*on*smoothstep(.55,.30,g)*smoothstep(len,len+.25,R)*(.45+.55*hit)); c+=back*vec3(.35,.10,.12)*hit*.5; if(T>=0.) c=mix(c,vec3(1.,.93,.80),.55*exp(-T*7.)); return c; }

// tunnel: the picture is pulled towards you in two slow layers, thin threads of light run out of its depth; a press opens the throttle
vec3 tunnel(vec2 v,vec2 w,float T,float t,float l){
  float go=T<0.?.30:mix(1.,.45,smoothstep(1.2,3.6,T))*smoothstep(0.,.5,T); vec2 u=deepen(v,w,l+1.), o=vec2(.25,.01)+w*.2, q=u-o; float R=length(q), k=fract(t*.16); vec3 a=pic(o+q/(1.+.42*k),l+go*R), b=pic(o+q/(1.+.42*fract(k+.5)),l+go*R), c=mix(a,b,abs(k*2.-1.));
  float A=atan(q.y,q.x)*9.55, i=floor(A), f=abs(fract(A)-.5)*2., p=fract(h1(i)*9.+t*(.10+.16*go)), r=p*p*1.7, d=r-R; vec3 hue=mix(vec3(.25,.55,1.),vec3(1.,.14,.42),step(.55,h1(i+5.)));
  return c*1.12+hue*smoothstep(0.,.04+.05*r,d)*smoothstep(.10+.50*r*(.5+go),.04,d)*smoothstep(.75,.1,f)*smoothstep(.10,.45,R)*(.30+.70*go); }

// neural net: the portrait is never quite finished; a press makes the network forget it and learn it again. Beads run along the links behind it
vec3 neural(vec2 v,vec2 w,float T,float t,float l){
  float e=T<0.?.16+.10*sin(t*.8):max(exp(-T*.95)*smoothstep(0.,.25,T),.10); vec2 u=deepen(v,w,l+2.), q=u; u+=e*.022*vec2(sin(q.y*9.+t*1.3)+sin(q.y*21.-t),sin(q.x*11.-t*1.1)+sin(q.x*19.+t*.7)); vec3 c=pic(u,max(l,e*6.)); float back=smoothstep(.40,.18,near(u,l+2.));
  for(int i=0;i<7;i++){ float k=float(i); vec2 a=vec2(-1.1,h1(k)*2.-1.), b=vec2(1.1,h1(k+7.)*2.-1.), d=b-a; float s=clamp(dot(q-a,d)/dot(d,d),0.,1.), L=length(q-a-d*s), r=fract(t*(.10+.06*h1(k+3.))+h1(k+5.)); c=mix(c,mix(vec3(.9),vec3(.01,.03,.02),step(.5,h1(k+9.))),back*.55*smoothstep(.012,.004,L)); c=mix(c,vec3(1.,.36,.66),back*smoothstep(.040,.028,length(q-a-d*r))); }
  return c; }

// open world: the camera sways behind the car, arrows of the navigator run ahead, headlights come and tail lights go; a press lights the pillar of a mission
vec3 city(vec2 v,vec2 w,float T,float t,float l){
  float go=T<0.?.35:mix(1.,.45,smoothstep(1.5,4.,T)); vec2 u=deepen(v,w+vec2(.15*sin(t*.40),.03*sin(t*.53)),l+2.), q=u-vec2(0.,-.37); vec3 c=pic(u,l); float road=step(0.,q.y)*smoothstep(.62,.50,q.y);
  c*=1.+road*smoothstep(.03+.16*q.y,.01+.13*q.y,abs(q.x))*smoothstep(.05,.30,c.r-c.b)*go*2.4*pow(.5+.5*sin(5./(q.y+.12)+t*5.),4.);
  for(int i=0;i<6;i++){ float k=float(i), a=step(3.,k), r=fract(t*(.07+.05*h1(k+2.))+h1(k)), s=a>.5?1.-r:r; s*=s; float z=.012+.075*s; vec2 p=vec2(mix(-.09-.95*s,.10+.66*s,a),.015+.62*s); vec3 h=mix(vec3(1.,.90,.68),vec3(1.,.07,.06),a); float f=smoothstep(0.,.12,r)*smoothstep(1.,.86,r); c+=h*f*(exp(-dot(q-p,q-p)/(z*z)*6.)*1.2+exp(-dot((q-p)*vec2(1.,.35),(q-p)*vec2(1.,.35))/(z*z))*.16); }
  float m=T<0.?0.:smoothstep(0.,.5,T)*mix(1.,.35,smoothstep(1.5,4.,T)); c+=vec3(1.,.66,.24)*m*exp(-abs(q.x)*17.)*smoothstep(.06,-.05,q.y)*smoothstep(-.72,-.1,q.y)*(1.-near(u,l+1.)); return c; }

// summon: waves of gold run through the lines on the tiles; a press brings the eclipse, tiles fly up in a pillar of light, and the day comes back with the card
vec3 summon(vec2 v,vec2 w,float T,float t,float l){
  vec2 u=deepen(v,w*.45+vec2(.07*sin(t*.37),.02*sin(t*.51)),l+1.), p=(u-vec2(0.,.46))*vec2(1.,2.7); vec3 c=pic(u,l); float d=length(p), card=smoothstep(.36,.33,abs(u.x))*smoothstep(.47,.44,u.y), ground=smoothstep(.06,.18,u.y)*(1.-card), gold=smoothstep(.03,.30,c.r-c.b)*ground;
  float e=T<0.?0.:smoothstep(.10,.55,T)*(1.-smoothstep(1.7,2.5,T)), r=fract(t*.17)*2.1, wave=exp(-(d-r)*(d-r)*46.)*smoothstep(2.1,1.5,r);
  c*=mix(vec3(1.),vec3(.10,.13,.30),e*(1.-.7*card)); c+=vec3(1.,.60,.10)*gold*(wave*.9+e*(.55+.35*sin(d*9.-t*7.)));
  c+=vec3(1.,.66,.18)*e*(exp(-abs(u.x)*7.)*smoothstep(.52,.36,u.y)*.75+exp(-d*2.4)*ground*.7);
  for(int i=0;i<9;i++){ float k=float(i), s=fract(t*(.22+.12*h1(k+4.))+h1(k)), a=h1(k+9.)*6.28+t*.5; vec2 q=v-vec2(cos(a)*(.62-.30*s),.40+sin(a)*.13-1.25*s); q=turn(a*2.+t*2.)*q; float z=.020+.016*h1(k+2.); c=mix(c,vec3(1.,.70,.16)*(1.+.8*e),smoothstep(z,z*.72,max(abs(q.x),abs(q.y)*1.5))*smoothstep(0.,.12,s)*smoothstep(1.,.7,s)*(.35+.65*e)); }
  return c; }

// arsenal: the wheel hangs over the foam and sways, its lamps light up one after another, a new paint rolls across it every few seconds; a press brings it closer and repaints it at once
vec3 coat(vec3 c,float n){ n=mod(n,4.); return n<.5?c:n<1.5?vec3(c.b*1.15,c.r*.7,c.g*.8):n<2.5?vec3(c.r*.6,c.b*.75,c.g*1.3):vec3(c.b*1.2,c.b*.62,c.r*.3); }
vec3 arsenal(vec2 v,vec2 w,float T,float t,float l){
  float hop=T<0.?0.:smoothstep(0.,.35,T); vec2 u=deepen(v*(1.-.10*hop),w*.6+vec2(.10*sin(t*.61),.07*sin(t*.47+1.)),l+1.); vec3 c=pic(u,l); float on=smoothstep(.42,.55,near(u,l+1.)), k=(T<0.?t:t-T)/4.4, n=floor(k), a=fract(k)*4.4, e=u.x+u.y*.45;
  if(T>=0.){ n+=1.+floor(T/4.4); a=mod(T,4.4)-.12; } float s=(a/(T<4.4&&T>=0.?.6:.9))*2.6-1.3, was=n-1., now=n;
  float blue=smoothstep(.010,.075,c.b-max(c.r,c.g))*on; c=mix(c,mix(coat(c,was),coat(c,now),smoothstep(.02,-.02,e-s)),blue); c+=vec3(1.,.74,.42)*on*exp(-(e-s)*(e-s)*420.)*.8;
  float i=(u.x+.225)/.0315, row=smoothstep(.030,.018,abs(u.y+.372))*step(0.,i)*step(i,15.), p=T<0.?fract(t*.31)*22.:15.; c*=mix(1.,floor(i)<p?1.9:.22,row*on);
  return c; }

// garage: the car hangs in parts, a wave of paint runs from it over the whole room every few seconds, the car and the room always share one colour; a press paints at once
vec3 enamel(float n){ n=mod(n,5.); return n<.5?vec3(.16,.65,.46):n<1.5?vec3(.78,.024,.014):n<2.5?vec3(.90,.72,.010):n<3.5?vec3(.23,.085,.80):vec3(.16,.40,.68); }
vec3 garage(vec2 v,vec2 w,float T,float t,float l){
  float hop=T<0.?0.:T*exp(-T*2.4)*2.6; vec2 u=deepen(v*(1.-.10*hop),w*.8+vec2(.12*sin(t*.53),.05*sin(t*.39+2.)),l+1.); vec3 c=pic(u,l); float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), k=(T<0.?t:t-T)/4.2, n=floor(k), a=fract(k)*4.2;
  if(T>=0.){ n+=1.+floor(T/4.2); a=mod(T,4.2); } float was=n-1., now=n; vec2 p=(u-vec2(-.05,.12))*vec2(1.,1.35); float d=length(p)+.05*sin(atan(p.y,p.x)*5.+t), s=a*(.55+a*1.1), on=smoothstep(.04,-.04,d-s), tint=smoothstep(.22,.55,(hi-lo)/max(hi,.02))*step(c.r,c.g);
  float q=c.g/.65; vec3 A=enamel(was), B=enamel(now); c=mix(c,mix(A,B,on)*q+max(q-1.,0.)*.35,tint); c+=(B*.6+.35)*exp(-(d-s)*(d-s)*300.)*step(a,2.2)*.8;
  return c; }

// core: the picture is cut into head, arms and body. One part after another comes off and goes home, every time the ground takes the next colour; a press sends all of them away and puts the robot together
vec3 ground(float n){ n=mod(n,5.); return n<.5?vec3(.150,.060,.46):n<1.5?vec3(.40,.018,.014):n<2.5?vec3(.030,.150,.27):n<3.5?vec3(.82,.34,.46):vec3(.86,.38,.055); }
void part(inout vec3 c,vec2 v,vec2 w,vec2 o,int i,float hot,float l){
  vec2 q=v-o; q+=w*(max(near(q,l+3.5),.5)-.62); float x=abs(q.x); int me=q.y>-.10&&x>(q.y<.49?.325:.425)?(q.x<0.?1:2):q.y<(i==3&&x<.13?-.035:.0)?0:3; if(me!=i||abs(q.x)>.995||abs(q.y)>.995) return;
  vec3 p=pic(q,l); float neon=smoothstep(.10,.45,min(p.g,p.b)-p.r); c=mix(c,p*1.12+vec3(.10,.75,.95)*neon*hot,smoothstep(.20,.37,near(q,l))); }
float gone(float a){ return smoothstep(0.,.8,a)*(1.-smoothstep(1.35,1.62,a)); }
vec3 robot(vec2 v,vec2 w,float T,float t,float l){
  float k=(T<0.?t:t-T)/2.7, n=floor(k), a=fract(k)*2.7; bool burst=T>=0.&&T<1.9; if(T>=1.9){ n+=2.+floor((T-1.9)/2.7)+step(1.62,a); a=mod(T-1.9,2.7); }
  float i=mod(n,3.), hot=exp(-max(a-1.62,0.)*5.)*step(1.62,a), s=(a-1.60)*2.6, now=n; vec3 e=vec3(i<.5?1.:0.,i>.5&&i<1.5?1.:0.,i>1.5?1.:0.)*gone(a);
  if(burst){ now=n+step(1.62,a); e=max(e*(1.-smoothstep(0.,.3,T)),smoothstep(0.,.26,T)*(1.-smoothstep(vec3(.62,.80,.98),vec3(.80,.98,1.16),vec3(T)))*1.25); s=(T-1.16)*2.6; hot=exp(-abs(T-1.18)*6.)*1.6; }
  vec2 dock=burst?vec2(0.,.2):i<.5?vec2(0.,0.):vec2(i<1.5?-.30:.30,.10); float d=length((v-dock)*vec2(1.,1.1)), on=s<0.?0.:smoothstep(.05,-.05,d-s);
  vec3 c=mix(ground(now),ground(now+1.),on)*(1.22-.62*length(v-vec2(0.,-.1))); c+=vec3(1.,.86,.60)*(s<0.?0.:exp(-(d-s)*(d-s)*260.)*exp(-s*1.4))*.55;
  float b=.012*sin(t*1.3); vec2 u=v+vec2(0.,b);
  part(c,u,w,vec2(.30*e.z,.05*e.z),2,hot,l); part(c,u,w,vec2(-.30*e.y,.05*e.y),1,hot,l); part(c,u,w,vec2(0.),3,hot,l); part(c,u,w,vec2(.02*sin(t*.9),-.24*e.x+.006*sin(t*2.1)),0,hot,l);
  return c; }

// styles that are not ready: a photograph in the developer, one picture grows out of another
vec3 soon(vec2 v,float t,float n){
  float k=t/3.1, f=smoothstep(.50,1.,fract(k)); vec2 q=clamp(v*.47+.5+.022*vec2(sin(v.y*5.+t*1.3)+sin(v.y*9.-t*.9),sin(v.x*6.-t)+sin(v.x*8.+t*1.1)),.03,.97); vec3 L=vec3(.30,.55,.15); float a=mod(floor(k),n), b=mod(floor(k)+1.,n);
  float x=dot(textureLod(uPic,(vec2(mod(a,4.),floor(a/4.))+q)/vec2(4.,2.),mix(1.7,4.2,f)).rgb,L), y=dot(textureLod(uPic,(vec2(mod(b,4.),floor(b/4.))+q)/vec2(4.,2.),mix(4.8,1.7,f)).rgb,L), s=smoothstep(.0,.46,mix(x,y,f)), r=length(v-vec2(-.25,-.3)); return mix(vec3(.34,.082,.007),vec3(1.20,.66,.17),s)*mix(1.,.82,uN)*(1.12-.48*r)+vec3(1.,.46,.06)*pow(s,3.)*.35; }

void main(){
  vec2 q=scr(), e=(q-uIt.xy)/uIt.z; float r=length(e), a=atan(e.y,e.x), t=uA.z, b=uIt.w, T=uB.x, go=uB.w; if(r>1.75+b) discard; vec2 l=normalize(uSn-uIt.xy), n=e/max(r,1e-3); int F=int(uA.w+.5);
  float R=1.+(.006*sin(a*3.+t*1.3)+.004*sin(a*5.-t*1.9))*(1.-go)+uB.z*(.042*sin(a*2.+t*2.1)+.030*sin(a*3.-t*2.7)+.09*pow(max(sin(a),0.),9.)); r/=R; e/=R; float sz=uIt.z*uPx, in0=clamp((1.-r)*sz/(1.+b*uIt.z)+.5,0.,1.);
  vec3 c=vec3(0.), spill=uGl.rgb*exp(-max(r-1.,0.)*4.4)*smoothstep(1.72,1.12,r)*mix(.26,.40,uN)*uB.y*(.75+.45*uA.y+.25*exp(-max(T,0.)*2.)*step(0.,T));
  if(in0>0.){
    float k=min(r/WIN,1.), s=dot(n,l), px=1./(WIN*sz), lod=max(0.,log2(256.*px)+b*5.); vec2 v=e/WIN*mix(.80+.20*k*k*k,1.,go)*(1.-.05*uA.y), w=clamp((uCam.xy-uIt.xy)/uCam.z*.42,-.5,.5)*(1.-go); px=max(px,b*1.2);
    vec3 p=F==1?race(v,w,T,px):F==2?manga(v,w,T,t,lod):F==3?radio(v,w,T,t,lod,px):F==4?hole(v,w,t,lod):F==5?dots(v,w,T,lod):F==6?oasis(v,w,t,lod):F==7?galaxy(v,w,t,lod):F==8?soon(v,t,max(uF.x,1.)):F==9?opening(v,w,T,t,lod):F==10?tunnel(v,w,T,t,lod):F==11?neural(v,w,T,t,lod):F==12?city(v,w,T,t,lod):F==13?summon(v,w,T,t,lod):F==14?arsenal(v,w,T,t,lod):F==15?garage(v,w,T,t,lod):F==16?robot(v,w,T,t,lod):lin(textureLod(uPic,clamp(vec2(v.x*.3125+.5,v.y*.5+.5),.004,.996),lod).rgb);
    if(go>0.&&F!=8){ vec2 u=(q-uF.xy)/uF.zw*.5+.5; p=mix(p,lin(textureLod(uBig,clamp(u,.001,.999),0.).rgb),smoothstep(.10,.75,go)*uGl.a); }
    p=mix(lin(soft(uIt.xy+e*uIt.z*2.2))*mix(1.10,1.35,uN),p,uB.y)*(1.-.40*pow(k,6.)*(1.-go));
    vec3 wall=lin(soft(uIt.xy-n*uIt.z*(1.2+2.2*(1.-r))))*mix(vec3(.86,.46,.16),vec3(.60),uN)+uGl.rgb*.07*uB.y; c=mix(wall,p,smoothstep(WIN+.4*(1.-WIN),WIN-.004,r));
    c*=1.-vec3(.42,.62,.76)*exp(-sq((r-WIN-.018)/.020))*(1.-go); c*=1.-vec3(.30,.55,.72)*smoothstep(.965,1.,r)*mix(1.,.5,uN);
    float up=pow(max(s,0.),4.)*exp(-sq((r-.955)/.022)), ln=pow(max(-s,0.),4.)*exp(-sq((r-.962)/.018)), dn=sq(max(-s,0.))*exp(-sq((r-.79)/.10)); vec2 g=e-l*.69; g=vec2(dot(g,l),dot(g,vec2(-l.y,l.x))); g.x+=g.y*g.y*.62; float wn=smoothstep(.022,-.022,rbox(g,vec2(.034,.230),.03))*(1.-.6*smoothstep(-.12,.16,g.y));
    c+=(mix(vec3(1.,.93,.74),vec3(1.,.66,.28),uN)*(up*mix(1.3,.95,uN)+ln*.75)+vec3(1.,.95,.86)*wn*mix(.30,.13,uN)+mix(uGl.rgb,vec3(1.),.3)*dn*.16)*(1.-go)+uA.y*uGl.rgb*(.55*exp(-sq((r-.965)/.030))+.05*k*k*k*k);
  }
  float m=mk(q)*uA.x, al=in0*m; o=vec4(srgb(max(c,0.))*al+spill*(1.-in0)*m,al);
}`;

  /* tone, slopes and mask of the portrait are pictures made once from a photo; here it gets its light. uA: strength, depth of the relief in pixels, how much haze lies over it; uB: the light */
  const ME = IT + `
uniform sampler2D uTone, uMap;
vec3 ramp(float t){ return t<.22?mix(vec3(.030,.006,.001),vec3(.20,.040,.004),t/.22):t<.48?mix(vec3(.20,.040,.004),vec3(.72,.20,.014),(t-.22)/.26):t<.74?mix(vec3(.72,.20,.014),vec3(1.05,.58,.10),(t-.48)/.26):mix(vec3(1.05,.58,.10),vec3(1.15,1.,.62),min((t-.74)/.26,1.)); }
void main(){
  vec2 q=scr(), u=(q-uIt.xy)/uIt.z*.5+.5; if(any(lessThan(u,vec2(-.02)))||any(greaterThan(u,vec2(1.02)))) discard; vec2 w=(uCam.xy-uIt.xy)/uCam.z*uA.y/uIt.z*.5; float z=textureLod(uMap,u,1.).r; for(int i=0;i<2;i++) z=textureLod(uMap,u-w*(z-.55),1.).r;
  vec2 v=u-w*(z-.55); vec4 t=texture(uTone,v); vec2 g=(t.gb-.5)*2.; vec3 n=vec3(g,sqrt(max(1.-dot(g,g),.02))), l=normalize(uB.xyz), r=normalize(vec3(.9,-.1,.25));
  float dif=max(dot(n,l),0.), rim=pow(max(dot(n,r),0.),2.2), sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),38.), T=t.r, day=(.16+.84*T)*(.28+1.05*dif)*.92+.10*T, ngt=(.10+.90*T)*(.10+1.05*dif)*.90+.05*T;
  vec3 c=ramp(clamp(mix(day,ngt,uN),0.,1.))+vec3(1.,.86,.5)*sp*mix(.45,.35,uN)+vec3(1.,.42,.05)*rim*mix(.42,.75,uN)*(.3+.7*T);
  float f=pow(clamp((1.-v.y)/.34,0.,1.),1.1)*clamp(v.x/.15,0.,1.)*clamp((1.-v.x)/.15,0.,1.); f=smoothstep(0.,1.,f); float m=smoothstep(.30,.75,t.a)*f, halo=textureLod(uMap,clamp(v,0.,1.),4.3).g*(1.-m)*f; vec3 bg=lin(soft(q)); c=mix(c,bg,uA.z);
  float gl=halo*mix(.30,.55,uN)*uA.x; m*=uA.x; vec3 k=c*m+(bg+vec3(1.,.52,.09)*mix(.30,.55,uN))*gl*(1.-m); float al=m+gl*(1.-m); if(al<.004) discard; o=vec4(srgb(k/al),1.)*al*mk(q);
}`;

  const DUST_VS = SL.HEAD + SL.BASE + `
uniform vec4 uGo; out vec3 vK;   // way flown in reading distances, time
void main(){ float i=float(gl_VertexID); vec4 h=fract(sin(vec4(i*12.9898+1.,i*78.233+2.,i*37.719+3.,i*9.151+4.))*43758.5453); float D=mod(h.z*3.-uGo.x,3.)+.10; vec2 p=(h.xy-.5)*vec2(3.4,2.2)+.012*sin(uGo.y*.35*(.5+h.w)+h.yx*30.), s=uCam.xy+((p*uCam.z+uR*.5)-uCam.xy)/D;
  float blur=abs(1./D-1.)*3.4, z=mix(1.1,2.6,h.w)/D+blur; gl_PointSize=clamp(z*2.*uPx,1.5,64.); vK=vec3(h.w,mix(1.1,2.6,h.w)/D/z,smoothstep(.10,.34,D)*smoothstep(3.1,2.2,D)); vec2 c=s/uR*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }`;
  const DUST = IN + `
in vec3 vK;
void main(){ vec2 e=gl_PointCoord*2.-1.; float r=length(e), f=vK.y, a=smoothstep(1.,mix(.86,.1,f),r)*mix(.10,.85,f*f)*vK.z; a*=mix(1.,.72+.28*smoothstep(.6,.95,r),1.-f); if(a<.003) discard; bool lit=vK.x>.38; vec3 c=lit?mix(vec3(1.,.90,.62),vec3(1.,.52,.14),uN):mix(vec3(.30,.085,.012),vec3(.45,.12,.014),uN); o=vec4(srgb(c)*a,lit?a*.55:a)*mk(scr()); }`;

  const THREAD_VS = SL.HEAD + `in vec4 aG; layout(location=1) in float aW; layout(location=2) in vec3 aC; out vec2 vK; out vec3 vC; void main(){ vK=aG.zw; vC=aC; gl_Position=vec4(aG.xy*aW,0.,aW); }`; // place, across the thread -1..1, strength; depth; colour
  const THREAD = IN + `
in vec2 vK; in vec3 vC;
void main(){ float x=abs(vK.x), core=exp(-x*x*190.), body=exp(-x*x*46.), glow=exp(-x*x*7.)*(1.-x); vec3 c=mix(vec3(.42,.115,.014),vec3(1.,.36,.05),uN)*mix(vec3(1.),vC*1.5,.55)*body+mix(mix(vec3(1.05,.86,.50),vec3(1.,.80,.44),uN),vC,.25)*core+mix(vec3(1.,.70,.24)*.20,vec3(1.,.34,.04)*.42,uN)*mix(vec3(1.),vC*2.2,.7)*glow; float a=max(max(core,body*.80),glow*mix(.22,.30,uN)); if(a<.004) discard; o=vec4(srgb(c/max(a,.25)),1.)*a*vK.y*mk(scr()); }`;

  window.GLASS.createDeep = function (E) {
    const S = E.S; let gl = null, P = null, T = null, pane = null, cold = [], vb = null, vao = null, pts = new Float32Array(0), light = [-0.62, -0.62, 0.52];

    /* everything on the graphics card; called again after the context was lost */
    function build() {
      gl = E.gl[0]; P = {}; cold = []; const src = { soft: [SL.FULL, SOFT], lay: [SL.FULL, LAY], spangle: [SL.QUAD, SPANGLE], fossil: [SL.QUAD, FOSSIL], air: [SL.QUAD, AIR], globe: [SL.QUAD, GLOBE], me: [SL.QUAD, ME], dust: [DUST_VS, DUST], thread: [THREAD_VS, THREAD], lens: [SL.FULL, LENS] };
      const dot = (r, g, b, a) => { const t = gl.tex(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a])); return t; }; T = { signs: dot(0, 0, 0, 255), big: dot(0, 0, 0, 255), worlds: [], tone: dot(128, 128, 128, 0), map: dot(128, 0, 0, 255), me: false, see: null }; pane = null;
      vb = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); [[0, 4, 0], [1, 1, 16], [2, 3, 20]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, at); }); gl.bindVertexArray(E.vao);
      return Object.keys(src).map((k) => () => { P[k] = E.programs["deep:" + k] = gl.program(...src[k]); cold.push(k); }); // the steps, for E.second()
    }
    function picture(key, src, w, h) { gl.bindTexture(gl.TEXTURE_2D, typeof key === "string" ? T[key] : key); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); if (E.aniso) gl.texParameterf(gl.TEXTURE_2D, E.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }

    /* ---------- one frame. d: see dive.js ---------- */
    let D = null, M = [0, 0, 0, 1], H = [0, 0, 0, 0], lim = 1e6, sx = 1, sy = 1;
    function use(pr, w, u = pr.u) { gl.useProgram(pr.p); gl.uniform2f(u.uR, S.W, S.H); gl.uniform1f(u.uPx, w / S.W); gl.uniform3f(u.uCam, S.camX, S.camY, S.camZ); gl.uniform1f(u.uN, S.night); gl.uniform2f(u.uSn, D.sun[0], D.sun[1]); if (u.uMk) gl.uniform4f(u.uMk, ...M); if (u.uMl) gl.uniform1f(u.uMl, lim); if (u.uHo) gl.uniform4f(u.uHo, ...H); if (u.uSs) gl.uniform2f(u.uSs, sx, sy); if (u.uSoft) gl.bind(u.uSoft, 0, E.side.floor.t); return u; }
    const seen = (x, y, d) => ({ x: S.camX + (x - S.camX) / d, y: S.camY + (y - S.camY) / d, k: 1 / d });
    function quad(u, x, y, r, blur, m = 1.04) { const e = r * m + blur + 2; if (x + e < 0 || y + e < 0 || x - e > S.W || y - e > S.H) return false; gl.uniform4f(u.uQ, x - e, y - e, x + e, y + e); gl.uniform4f(u.uIt, x, y, r, blur / r); return true; }
    const go4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), focus = (d, k = 9) => Math.min(Math.abs(1 / d - 1) * k, 60);

    const KIND = {
      spangle(q, d) { const p = seen(q.x, q.y, d), r = q.r * p.k, u = use(P.spangle, o.width), c = Math.cos(q.a), s = Math.sin(q.a); if (!quad(u, p.x, p.y, r, focus(d), 1.12)) return; gl.uniform4f(u.uA, c, s, q.f, q.s); gl.uniform4f(u.uB, q.v, q.s + (S.camX - q.x) * 0.0042 + (S.camY - q.y) * 0.0031 + D.time * 0.10, 0, 0); go4(); },
      fossil(q, d) { const p = seen(q.x, q.y, d), r = q.r * p.k, u = use(P.fossil, o.width), a = q.a + Math.sin(D.time * 0.11 + q.s) * 0.12, b = focus(d); if (!quad(u, p.x, p.y, r, b, 1.42)) return; gl.uniform4f(u.uA, Math.cos(a), Math.sin(a), (q.i % 8) / 8, Math.floor(q.i / 8) / 2); gl.uniform4f(u.uB, q.v, Math.max(0, Math.log2(Math.max(128 / (r * 2 * o.width / S.W), b * 1.6 * 128 / (r * 2)))), 0, 0); gl.uniform2f(u.uCell, 1 / 8, 1 / 2); gl.bind(u.uArt, 1, T.signs); go4(); },
      air(q, d) { const p = seen(q.x, q.y, d), r = q.r * p.k, u = use(P.air, o.width); if (!quad(u, p.x, p.y, r, q.sharp ? 0 : focus(d, 5), 1.10 + 0.12 * (q.wet || 0))) return; gl.uniform4f(u.uA, q.v, q.hot || 0, D.time + (q.s || 0), 0); go4(); },
      globe(q, d) { const w = q.w, F = q.fly, p = F ? { x: F.x, y: F.y, k: 1 } : seen(q.x, q.y, d), r = F ? F.r : q.r * p.k, u = use(P.globe, o.width), t = T.worlds[q.i]; if (!quad(u, p.x, p.y, r, F ? 0 : focus(d, 5), 1.76)) return;
        gl.uniform4f(u.uA, q.v, w.hot, D.time + q.s, t || w.fx === 1 ? w.fx : 0); gl.uniform4f(u.uB, w.T, t || w.fx === 1 ? w.seen : 0, w.wet || 0, F ? F.go : 0); gl.uniform4f(u.uGl, ...w.glow, F ? F.big : 0); const h = Math.max(S.W / 1.6, S.H) / 2; if (w.wet) gl.uniform4f(u.uF, Math.min(8, w.soon.length), 0, 1, 1); else gl.uniform4f(u.uF, S.W / 2, S.H / 2, h * 1.6, h); gl.bind(u.uPic, 1, t || T.signs); gl.bind(u.uBig, 2, T.big); go4(); },
      me(q, d) { if (!T.me) return; const p = seen(q.x, q.y, d), r = q.r * p.k, u = use(P.me, o.width); if (!quad(u, p.x, p.y, r, 0, 1.03)) return; gl.uniform4f(u.uA, q.v, q.r * 0.34, q.haze || 0, 0); gl.uniform4f(u.uB, ...light, 0); gl.bind(u.uTone, 1, T.tone); gl.bind(u.uMap, 2, T.map); go4(); },
    };

    function thread(l) { // l: points [x, y, d, strength, colour] in the space of the page, from the far end to the near one
      const n = l.length; if (n < 2) return; if (pts.length < n * 16) pts = new Float32Array(n * 16); const s = l.map(([x, y, d]) => seen(x, y, d)); let k = 0;
      for (let i = 0; i < n; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, e = Math.hypot(dx, dy) || 1, w = Math.min(D.wide * s[i].k, 90) + 5, X = -dy / e * w, Y = dx / e * w, p = s[i], f = l[i][3]; for (const v of [-1, 1]) { pts[k++] = (p.x + X * v) / S.W * 2 - 1; pts[k++] = 1 - (p.y + Y * v) / S.H * 2; pts[k++] = v; pts[k++] = f; pts[k++] = l[i][2]; pts.set(l[i][4], k); k += 3; } }
      use(P.thread, o.width); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, pts.subarray(0, k), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2); gl.bindVertexArray(E.vao);
    }

    /* what has been drawn so far, for the rim of the hole. at: left, bottom, right, top in device pixels */
    function copy(at) {
      const w = o.width, h = o.height; if (!pane) { pane = { f: gl.createFramebuffer(), t: gl.tex(gl.LINEAR, gl.CLAMP_TO_EDGE), w: 0, h: 0 }; T.see = pane.t; }
      if (pane.w !== w || pane.h !== h) { pane.w = w; pane.h = h; gl.bindTexture(gl.TEXTURE_2D, pane.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, pane.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pane.t, 0); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pane.f); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(...at, ...at, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    let o = null;
    function draw() {
      D = S.deep; o = E.sheets.world; const m = D.mask, fl = E.side.floor, hole = D.hole; H = hole ? [hole.x, hole.y, hole.r, D.time] : [0, 0, 0, 0]; M = m ? [m.x, m.y, m.z, m.r] : [0, 0, 0, 1]; lim = m ? m.lim : 1e6; if (m && m.pr < 2) return;
      const L = D.hand, a = 1 - Math.exp(-0.05 * 60 * D.dt); for (let i = 0; i < 2; i++) light[i] += (L[i] - light[i]) * a; light[2] = 0.52;
      const box = (w, h) => { if (!m) { gl.disable(gl.SCISSOR_TEST); return; } const k = w / S.W, x0 = clamp(Math.floor((m.px - m.pr) * k) - 2, 0, w), x1 = clamp(Math.ceil((m.px + m.pr) * k) + 2, 0, w), y0 = clamp(Math.floor((m.py - m.pr) * k) - 2, 0, h), y1 = clamp(Math.ceil((m.py + m.pr) * k) + 2, 0, h); gl.enable(gl.SCISSOR_TEST); return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)]; };
      { const q = [1, 0.92, 0.84, 0.74, 0.64, 0.56][S.level] * (S.rush ? 0.66 : 1), w = Math.max(8, Math.round(fl.w * q)), h = Math.max(8, Math.round(fl.h * q)), u = use(P.soft, w), b = box(w, h), c = D.calm; sx = w / fl.w; sy = h / fl.h; gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fl.f); gl.viewport(0, 0, w, h); if (b) gl.scissor(...b); gl.uniform4f(u.uGo, D.go / STEP, D.time, c ? c.k : 0, 0); if (c) gl.uniform4f(u.uCl, c.x, c.y, c.w, c.h); else gl.uniform4f(u.uCl, 0, 0, 1, 1); gl.uniform4f(u.uCo, ...D.core); gl.uniform4f(u.uEx, ...(D.exit || [0, 0, 1, 0])); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      const px = o.width / S.W, edge = hole && ((k) => [clamp(Math.floor((hole.x - hole.r * k) * px), 0, o.width), clamp(Math.floor(o.height - (hole.y + hole.r * k) * px), 0, o.height), clamp(Math.ceil((hole.x + hole.r * k) * px), 0, o.width), clamp(Math.ceil(o.height - (hole.y - hole.r * k) * px), 0, o.height)]); if (hole) copy(edge(1.72));
      gl.viewport(0, 0, o.width, o.height); const b = box(o.width, o.height); if (b) gl.scissor(b[0], o.height - b[1] - b[3], b[2], b[3]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      { const u = use(P.lay, o.width); gl.bind(u.uNoise, 1, E.noise); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const all = D.items.filter((q) => q.v > 0.004 && q.d > 0.12 && q.d < 4).sort((p, q) => q.d - p.d); let line = D.thread; for (const q of all) { if (line && q.d < line.d) { thread(line.list); line = null; } KIND[q.kind](q, q.d); } if (line) thread(line.list);
      { const u = use(P.dust, o.width); gl.uniform4f(u.uGo, D.go, D.time, 0, 0); gl.drawArrays(gl.POINTS, 0, D.dust); }
      if (hole) { const b = edge(1.36), u = use(P.lens, o.width); gl.bind(u.uSee, 1, T.see); gl.uniform3f(u.uLe, ...hole.lens); gl.enable(gl.SCISSOR_TEST); gl.scissor(b[0], b[1], Math.max(0, b[2] - b[0]), Math.max(0, b[3] - b[1])); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    }

    /* the driver finishes a program at its first use: one by one while nothing moves, into a corner nobody sees */
    function warm() {
      const k = P && P.soft && P.soft.u && cold.shift(); if (!k) return false; const keep = S.deep, f = gl.createFramebuffer(), t = gl.tex(gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, 8, 8);
      D = { sun: [0, 0], time: 0, go: 0, core: [0, 0, 1, 0], wide: 9 }; lim = 1e6; H = k === "lens" ? [S.W / 2, S.H / 2, S.W, 0] : [0, 0, 0, 0]; const u = use(P[k], 8); if (u.uTone) { gl.bind(u.uTone, 1, T.tone); gl.bind(u.uMap, 2, T.map); } if (u.uArt) gl.bind(u.uArt, 1, T.signs); if (u.uPic) { gl.bind(u.uPic, 1, T.signs); gl.bind(u.uBig, 2, T.big); } if (u.uNoise) gl.bind(u.uNoise, 1, E.noise); if (u.uSee) gl.bind(u.uSee, 1, E.noise); if (u.uSoft) gl.bind(u.uSoft, 0, E.noise); if (u.uQ) { gl.uniform4f(u.uQ, 0, 0, S.W, S.H); gl.uniform4f(u.uIt, S.W / 2, S.H / 2, S.W, 0); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (k === "dust") gl.drawArrays(gl.POINTS, 0, 1); else if (k === "thread") { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, 1, 1, -1, 1, 1, 1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 1, 1]), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3); gl.bindVertexArray(E.vao); } else gl.drawArrays(u.uQ ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, u.uQ ? 4 : 3);
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.flush(); S.deep = keep; return true;
    }

    return { build, draw, warm, art(signs) { picture("signs", signs); }, world(i, im) { picture(T.worlds[i] = gl.tex(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE), im); }, big(im) { picture("big", im); }, face(tone, n, map, k) { picture("tone", tone, n, n); picture("map", map, k, k); T.me = true; }, seen };
  };
})();
