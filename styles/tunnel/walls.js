/* ==========================================================
   TUNNEL · walls
   The shader of the tunnel wall. One material per stretch, all of them share the head below.

   No flicker, on purpose. A ring that is passed more often than twice a second would flash, so coh() falls from 1 to 0
   as the passing rate goes from 1.3 to 2.4 a second and then:
     - lights drift apart: every narrow lane of the wall gets its own offset, the ring melts into long streaks;
     - wide patterns turn into their average colour;
     - everything is blurred along the flight by the way covered in one frame.
   Checked by design/tunnel/flash.sh, which counts real flashes in the finished picture at any speed.
   ========================================================== */
(function () {
  "use strict";
  const TN = window.TN, M = (TN.walls = {});

  TN.VS_PATH = `
  uniform highp sampler2D uPath; uniform vec2 uPathI; // S0, width
  vec3 pf(int row, float s){ float x=clamp(s-uPathI.x,0.,uPathI.y-2.), i=floor(x); return mix(texelFetch(uPath,ivec2(int(i),row),0).xyz,texelFetch(uPath,ivec2(int(i)+1,row),0).xyz,x-i); }`;

  M.VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aG;
  uniform highp sampler2D uShape; uniform vec4 uRange; uniform vec4 uMorph; uniform vec3 uCam; uniform mat4 uVP; uniform float uWob, uWT;
  ${TN.VS_PATH}
  out vec3 vP; out vec3 vC; out vec2 vN; out vec4 vA; flat out float vF; out vec3 vR; out vec3 vU;
  void main(){
    float s=mix(uRange.x,uRange.y,pow(aG.y,1.7)); int i=int(aG.x), a=int(uRange.z)*2, b=int(uRange.w)*2;
    float k=smoothstep(0.,1.,(s-uMorph.x)/uMorph.y);
    vec4 A=texelFetch(uShape,ivec2(i,a),0), B=texelFetch(uShape,ivec2(i,b),0), C=texelFetch(uShape,ivec2(i,b+1),0);
    vec2 p=mix(A.xy,B.xy,k), n=normalize(mix(A.zw,B.zw,k)+1e-5);
    vC=vec3(p,k);
    float th=atan(p.y,p.x); p+=n*uWob*k*(sin(th*3.+s*.11)*.5+sin(th*5.-s*.17+1.)*.32+sin(s*.31+th*2.+uWT*.2)*.22);
    float t=uMorph.z*(s-uMorph.w), c=cos(t), z=sin(t); mat2 m=mat2(c,z,-z,c); p=m*p; vN=m*n;
    vR=pf(1,s); vU=pf(2,s); vec3 w=pf(0,s)+vR*p.x+vU*p.y; vP=w-uCam; vA=vec4(s,C.x,C.z,C.w); vF=C.y;
    gl_Position=uVP*vec4(vP,1.);
  }`;

  const HEAD = `#version 300 es
  precision highp float; precision highp sampler2DArray;
  in vec3 vP; in vec3 vC; in vec2 vN; in vec4 vA; flat in float vF; in vec3 vR; in vec3 vU;
  uniform vec3 uVp;    // vanishing point and height of the picture, pixels
  uniform vec4 uS;    // stretch from, to, speed m/s, world time
  uniform vec4 uFog, uGel, uMix; // uGel: colour of the picture in the gate, its place; uMix: warp, lightning, lightning place, quality
  uniform sampler2D uNz; uniform sampler2DArray uTx; uniform vec4 uHit; uniform float uVt;
  out vec4 o;
  float FS, FU, MB;
  const float PI=3.14159265;
  float h1(float n){ return fract(sin(n*127.1+.7)*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float coh(float period){ return 1.-smoothstep(1.3,2.4,abs(uS.z)/period); }
  // a soft line of half width w seen through a pixel (or a frame) f wide; keeps its total light
  float ln(float d,float w,float f){ float q=sqrt(w*w+f*f); return exp(-d*d/(q*q))*w/q; }
  // the same line repeated every "period": far away or at speed it becomes its own average
  float lnp(float d,float w,float f,float period){ return mix(ln(d,w,f),w*1.77/period,smoothstep(.3*period,.75*period,f)); }
  // on/off pattern with a share "duty" of light, box-filtered
  float bars(float x,float duty,float f){ f=max(f,1e-4); float a=x-f*.5,b=x+f*.5; float ia=floor(a)*duty+min(fract(a),duty), ib=floor(b)*duty+min(fract(b),duty); return (ib-ia)/f; }
  vec4 nz(vec2 q,float k){ q*=k; return textureGrad(uNz,q,dFdx(q),dFdy(q)+vec2(0.,MB*k)); }
  vec3 reflC(vec2 p,vec3 r){ float a=max(dot(r.xy,r.xy),1e-4), t=-2.*dot(p,r.xy)/a; return vec3(p+r.xy*t,r.z*t); }      // next hit inside a round tunnel
  vec3 reflB(vec2 p,vec3 r,vec4 b){ vec2 t=(mix(b.xy,b.zw,step(0.,r.xy))-p)/(r.xy+sign(r.xy+1e-6)*1e-4); float k=max(min(t.x,t.y),0.); return vec3(p+r.xy*k,r.z*k); } // inside a box
  `;
  const TAIL = `
  void main(){
    FS=fwidth(vA.x); FU=fwidth(vA.y); MB=abs(uS.z)*.016;
    vec3 T=cross(vU,vR), V=normalize(vP), v=vec3(dot(V,vR),dot(V,vU),dot(V,T)), n=normalize(vec3(vN,0.));
    float D=length(vP);
    vec3 c=shade(vA.x,vA.y,vC.xy,n,v,D);
    float gd=uGel.w-vA.x; c+=uGel.rgb*(.05+.95*alb)*exp(-abs(gd)/6.5)*step(-2.,gd)*.55;
    // warp: when a menu link throws the guest across several stretches, every wall turns into the same calm streaks
    if(uMix.x>.001){ vec2 q=(gl_FragCoord.xy-uVp.xy)/uVp.z; float r=length(q), g=atan(q.y,q.x)/(2.*PI)+.5; vec3 k=vec3(.010,.007,.030);
      for(float i=0.;i<2.;i++){ float N=90.+i*74., x=g*N+i*.37, L=mod(floor(x),N), a=h1(L*3.7+i*51.), e=smoothstep(0.,.3,fract(x))*smoothstep(1.,.7,fract(x)), w=.62+.38*sin(log(r+.02)*2.4-uVt*4.5+a*40.); k+=mix(vec3(.10,.16,1.),vec3(1.,.09,.34),step(.62,h1(L+9.+i*7.)))*pow(a,6.)*e*w*smoothstep(.02,.45,r)*(3.4-i*1.2); }
      c=mix(c,k,uMix.x); }
    float f=1.-exp(-pow(D*uFog.w,1.6)); c=mix(c,uFog.rgb,f*(1.-uMix.x));
    o=vec4(min(c,vec3(24.)),1.);
  }`;

  const MAT = {
    /* graphite panels, rings of light at every ninth metre, light along the edges of the hexagon */
    start: `
    vec3 alb=vec3(.03);
    vec3 rings(float s,float u,float per,float f){
      float k=coh(9.), L=floor(u/per*78.), x=s/9.+(h1(L)-.5)*(1.-k), i=floor(x+.5), d=(x-i)*9.; vec3 c=mod(i,3.)<.5?vec3(1.,.055,.26):vec3(.075,.17,1.);
      vec3 far=vec3(.38,.13,.75); float a=smoothstep(3.,7.,f+MB*.4);
      vec3 run=mix(c,far,a)*(lnp(d,.085,f+MB+(1.-k)*2.2,9.)*13.+exp(-abs(d)/.8)*.20*(1.-a)*mix(.3,1.,k)), still=mix(vec3(.075,.17,1.),vec3(1.,.055,.26),step(.66,h1(L+4.)))*(.06+.46*pow(h1(L*1.7),2.));
      return mix(still,run,mix(.26,1.,k));
    }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float side=5.3, e=(1.-abs(vA.z))*side*.5, pk=coh(3.);
      vec2 q=vec2(s/3.,(vA.z*.5+.5)*2.), id=floor(q)+vec2(0.,vF*2.), g=.5-abs(fract(q)-.5);
      float gr=(lnp(g.x*3.,.05,FS+MB,1.5)*pk+ln(g.y*2.6,.035,FU));
      float near=1.-smoothstep(.4,2.,FS+MB*.6); vec3 nb=normalize(n+vec3(0.,0.,(h2(id)-.5)*.10)*near*pk+(nz(vec2(u,s*.35),.21).xyz-.5)*.034*near);
      float ro=nz(vec2(u,s),.09).g;
      vec3 c=vec3(.008,.007,.018)*(1.-gr*.8);
      c+=rings(s,u,vA.w,FS);
      float pulse=pow(.5+.5*sin(s*.16-uS.w*3.),18.); c+=vec3(.05,.13,1.)*ln(e,.055,FU)*(2.2+pulse*5.);
      vec3 r=reflect(v,nb), h=reflC(p,r); float per=vA.w, u2=(atan(h.y,h.x)/(2.*PI)+.67)*per, F=.05+.95*pow(1.-abs(dot(v,nb)),3.);
      c+=rings(s+h.z,u2,per,FS*1.6+.25+ro*1.6+abs(h.z)*.05)*F*(1.-gr)*(.35+.9*ro);
      c+=vec3(.05,.02,.10)*(.5+.5*cos((s/9.)*2.*PI)*coh(9.))*.35*(1.-gr);
      return c;
    }`,

    /* a Grand Prix tunnel: asphalt, kerbs, steel barrier, lamps in the ceiling, arrows on the outside of the bend */
    f1: `
    vec3 alb=vec3(.05);
    float lamps(vec2 p,float s,float f,float w){ float k=coh(6.); float row=ln(abs(p.x)-1.75,.2,FU*.7+w)*step(2.,p.y); return row*mix(.55,bars(s/6.,.55,(f+MB)/6.),k*(1.-smoothstep(2.,6.,f))); }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      vec3 lampC=vec3(1.,.70,.40), c; float k6=coh(6.), pool=.72+.28*cos((s/6.-.275)*2.*PI)*k6; vec4 g=nz(vec2(p.x+vF*9.,s*.22),.33);
      if(vF<.5){ // the floor
        float ax=abs(p.x), a=.030+.030*nz(vec2(p.x,s),.9).r+.012*g.g; a*=1.-.45*(ln(ax-1.05,.55,0.))*(.7+.6*g.b);
        vec3 al=vec3(a); al=mix(al,vec3(.62),clamp(ln(ax-3.35,.07,FU)*1.3,0.,1.));
        float L=floor(ax*7.), sq=mix(.2+.6*h1(L*3.1),bars(s/2.6,.5,(FS+MB*1.4)/2.6),coh(2.6)), kb=smoothstep(3.55-FU,3.55+FU,ax)*(1.-smoothstep(4.65-FU,4.65+FU,ax));
        vec3 kc=mix(vec3(.72,.70,.68),mix(vec3(.60,.22,.28),vec3(.70,.012,.02),coh(2.6)),sq)*(.75+.35*sin(ax*22.)*(1.-smoothstep(.02,.12,FU)));
        al=mix(al,kc,kb); alb=al; c=al*lampC*pool*1.05;
        vec3 nb=normalize(n+vec3(0.,0.,(nz(vec2(p.x*.4,s*.4),.3).g-.5)*.022)), r=reflect(v,nb), h=reflB(p,r,vec4(-5.2,-2.7,5.2,4.)); float F=.03+.97*pow(1.-abs(dot(v,nb)),4.);
        c+=lampC*lamps(h.xy,s+h.z,FS+1.2+abs(h.z)*.05,.5+abs(h.z)*.035)*F*3.*(1.-kb*.7)*(.7+.6*g.b); c+=vec3(1.,.16,.12)*ln(p.x*sign(p.x)-5.15,.35,0.)*.10;
      } else if(abs(vF-2.)>.5){ // steel barrier, painted wall, arrows
        float y=p.y+2.7, st=1.-smoothstep(1.28,1.34,y), rib=sin(y*15.); vec3 nb=normalize(n+vec3(0.,rib*.55*st,0.));
        float up=smoothstep(1.34,1.4,y)*(1.-smoothstep(2.72,2.78,y)), yy=abs(y-2.06);
        float ar=mix(.5,bars(s/3.2+yy*.75,.5,(FS+MB*1.4)/3.2),coh(3.2)); ar=mix(ar,.25+.6*h1(floor(yy*9.)),1.-coh(3.2));
        float bend=smoothstep(.006,.016,abs(uHit.w))*step(0.,-uHit.w*p.x);
        vec3 al=mix(vec3(.16),vec3(.33,.34,.36),st); al=mix(al,mix(vec3(.045),mix(vec3(.05),mix(vec3(.8,.03,.03),vec3(.46,.25,.33),1.-coh(3.2)),ar),bend),up); alb=al;
        c=al*lampC*pool*(.55+.45*smoothstep(-1.,1.,nb.y))*1.1;
        vec3 r=reflect(v,nb), h=reflC(p,r); float F=mix(.05,.55,st)+.4*pow(1.-abs(dot(v,nb)),4.);
        c+=lampC*(.12*st*pool+lamps(h.xy,s+h.z,FS+.6+abs(h.z)*.03,.2)*1.6)*F; c+=mix(vec3(1.,.02,.02),vec3(.95,.19,.14),smoothstep(6.,22.,abs(uS.z)))*ln(y-3.02,.035,FU)*5.5;
      } else { // the vault
        float rib=lnp((abs(fract(s/3.)-.5))*3.,.10,FS+MB,3.); alb=vec3(.10,.095,.09)*(.7+.6*g.r)*(1.-.5*rib);
        float gl=exp(-abs(abs(p.x)-1.75)*1.1); c=alb*lampC*(gl*1.7*pool+.18); c+=lampC*lamps(p,s,FS,FS*.03)*9.;
      }
      return c;
    }`,

    /* inside a storm that ends with a clear sky */
    weather: `
    vec3 alb=vec3(.4);
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float th=u/vA.w, q=(s-uS.x)/(uS.y-uS.x), day=smoothstep(.50,.97,q);
      float par=v.z*.9; vec2 a=vec2(th*2.,s*.016), b=vec2(th*3.+.3,s*.034+uS.w*.004);
      float mw=MB*mix(1.,20.,smoothstep(5.,30.,abs(uS.z))); 
      #define N(P,K) textureGrad(uNz,P,dFdx(P),dFdy(P)+vec2(0.,mw*K))
      float n1=N(a,.016).r, n2=N(b,.034).g; vec2 e=vec2(th*7.,s*.085)+vec2(n1,n2)*.35; float n3=N(e,.085).b; vec2 e2=vec2(th*17.,s*.21)+n3*.25; float n4=N(e2,.21).a;
      vec2 ab=a+vec2(.05,.035*par+.02); float n1b=N(ab,.016).r;
      float d=n1*.50+n2*.28+n3*.17+n4*.08, lit=clamp((d-(n1b*.50+n2*.28+n3*.17+n4*.08))*3.2+.5,0.,1.);
      float puff=smoothstep(.30,.72,d); float top=.5+.5*p.y/7.;
      vec3 lo=mix(vec3(.004,.010,.030),vec3(.10,.24,.60),day), hi=mix(vec3(.085,.145,.29),vec3(1.0,.70,.48),day);
      vec3 c=mix(lo,hi,puff*(.35+.65*lit))*(.45+.75*top); c+=mix(vec3(.05,.10,.22),vec3(.9,.52,.25),day)*pow(puff,3.)*lit*.55;
      float gap=smoothstep(.40,.22,d); c=mix(c,mix(vec3(.004,.010,.030),vec3(.20,.50,1.05),day),gap*mix(.7,.95,day));
      { float sp=smoothstep(14.,60.,abs(uS.z)), x=th*46., L=floor(x), e=smoothstep(0.,.5,fract(x))*smoothstep(1.,.5,fract(x)); c*=1.+sp*e*(h1(mod(L,46.)*3.1)-.35)*.8; }
      float fl=uMix.y*exp(-abs(s-uMix.z)/16.)*exp(-pow(abs(fract(th-.62+.5)-.5)*4.2,2.)); c+=vec3(.55,.70,1.25)*fl*(.25+puff*2.4);
      alb=vec3(.5); return c;
    }`,

    /* eight film strips with light behind them; the last frames before the gate count down from five */
    cinema: `
    vec3 alb=vec3(.06,.04,.025);
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float hw=2.14, x=vA.z, ax=abs(x), pitch=2.7; bool ride=mod(vF,2.)<.5; float mb=ride?abs(uHit.y)*.016:mix(MB*1.6,pitch*1.6,1.-coh(pitch)); float run=h1(vF)*pitch-(ride?uHit.x:0.), y=s+run, i=floor(y/pitch), fr=fract(y/pitch);
      float back=.80+.20*sin(s*.05+vF*2.); vec3 warm=vec3(1.,.66,.34);
      vec3 c=vec3(.020,.009,.004);
      // the holes
      float hx=smoothstep(.055+FU/hw,.055,abs(ax-.885)), hs=mix(bars(y/.62,.55,(FS+mb)/.62),mix(.55,.30,smoothstep(6.,24.,abs(uS.z))),smoothstep(.25,.6,(FS+mb)/.62)); c+=warm*hx*hs*1.7*back;
      // the picture
      float wx=smoothstep(.76+FU/hw,.76-.004,ax), ge=min(fr,1.-fr)*pitch, wg=smoothstep(.05-FS*.5,.10+FS*.7,ge); float gm=smoothstep(.8,2.2,FS+mb); wg=mix(wg,.93,gm);
      float left=(uS.y-((i+.5)*pitch-run))/pitch, ld=floor(left/3.); float still=ride?0.:smoothstep(.8,2.2,mb); float layer=ld<5.&&ld>=0.&&still<.5?4.+ld:mod(vF+(still<.5?floor(i/7.):0.),4.);
      vec2 uv=vec2(x/.76*.5+.5,fr); vec2 g=vec2(uv.x,y/pitch); vec3 im=textureGrad(uTx,vec3(uv.x,1.-fr,layer),vec2(dFdx(g.x),-dFdx(g.y)),vec2(dFdy(g.x),-(abs(dFdy(g.y))+min(mb/pitch,.4)))).rgb;
      if(still>.01){ vec3 m=vec3(0.); for(float k=.125;k<1.;k+=.25) m+=textureLod(uTx,vec3(uv.x,k,mod(vF,4.)),4.).rgb*.25; im=mix(im,m,still); }
      c+=im*im*vec3(1.35,1.05,.82)*mix(1.25,.72,smoothstep(3.,14.,abs(uS.z)))*wx*wg*back;
      // light that leaks between the strips
      c+=warm*exp(-(1.-ax)*hw/.05)*.9*back; c*=mix(1.,.55,smoothstep(.965,.985,ax)*(1.-smoothstep(.985,1.,ax)));
      vec3 r=reflect(v,n); float F=pow(1.-abs(dot(v,n)),5.); c+=warm*F*.10*(.6+.4*sin(vF*3.+s*.04));
      return c;
    }`,

    /* a street too narrow for the sky: signs, windows and a wet road */
    night: `
    vec3 alb=vec3(.04); float NR; // how much the letters of a near sign are smeared by the flight
    vec3 hue(float h){ return h<.36?vec3(1.,.78,.02):h<.62?vec3(.03,.75,1.):h<.86?vec3(1.,.03,.36):vec3(1.,.22,.03); }
    vec3 wall(float side,float y,float s,float f,float fy){ // what glows on a wall, y from the road
      vec2 sz=vec2(4.2,2.55), g=vec2(s/sz.x+(side>0.?.37:0.),(y-1.15)/sz.y), id=floor(g), q=fract(g); float h=h2(id+side*17.), F=f+MB*1.5; vec3 c=vec3(0.); float cm=coh(sz.x*.7);
      if(cm<.995){ float L=floor(y*2.7), a=h1(L+side*31.), b=fract(y*2.7); vec3 k=hue(h1(L*3.+side)); float far=smoothstep(40.,90.,abs(uS.z)); k=mix(k,vec3(.62,.30,.42),.38*far); c=k*mix(pow(a,1.6)*.58+.14,.30,.55*far)*smoothstep(0.,.25+fy*5.,b)*smoothstep(1.,.75-fy*5.,b)*step(.35,y)*exp(-y*.10); c*=1.-cm; }
      if(cm<.004) return c; vec3 c0=c; c=vec3(0.);
      if(id.y>=0.&&id.y<3.&&h>.42){
        vec2 in2=vec2(.10+.10*h1(h*91.),.12+.10*h1(h*37.)), e=(vec2(.5)-abs(q-.5)-in2)*sz; float inx=smoothstep(-F*.5-.02,F*.5+.02,e.x)*smoothstep(-.03-fy,.03+fy,e.y); vec3 k=hue(h1(h*13.));
        float b=max(ln(e.x,.045,F)*step(-.1,e.y),ln(e.y,.045,fy)*smoothstep(-F-.1,F+.1,e.x)); vec2 uv=(q-in2)/(1.-2.*in2); float lay=floor(h1(h*57.)*15.99);
        float du=F/(sz.x*(1.-2.*in2.x)); float t=textureGrad(uTx,vec3(side>0.?1.-uv.x:uv.x,1.-uv.y,lay),vec2(du*.7,0.),vec2(0.,fy/sz.y)).r; t=mix(t,.34,NR);
        float solid=step(.62,h1(h*71.)); c+=k*(b*5.+inx*mix(t*4.2,(1.-t)*1.25,solid)+inx*.05);
      } else { vec2 w=vec2(s/.95,y/1.25), wi=floor(w), wq=abs(fract(w)-.5); float on=step(.72,h2(wi+side*5.)); float a=smoothstep(.36,.30,wq.x)*smoothstep(.36,.30,wq.y); float far=smoothstep(.3,.9,F/.95); c+=mix(on*a,.10,far)*mix(vec3(1.,.55,.22),vec3(.2,.55,1.),step(.7,h2(wi.yx)))*.55*step(1.,y); }
      return c0+c*cm;
    }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float y=p.y+3.; vec4 g=nz(vec2(p.x+y,s*.6),.17); vec3 c; NR=smoothstep(11.,4.,D)*smoothstep(1.,3.5,abs(uS.z));
      if(vF<.5){
        float wet=smoothstep(.42,.60,nz(vec2(p.x,s),.06).r+.12); alb=vec3(.035); vec3 nb=normalize(n+vec3((nz(vec2(p.x*.3,s*.5),.2).x-.5)*.010,0.,(nz(vec2(p.x*.3,s*.5),.25).z-.5)*.030)), r=reflect(v,nb), h=reflB(p,r,vec4(-4.1,-3.,4.1,12.));
        float F=mix(.10,.42,wet)+.55*pow(1.-abs(dot(v,nb)),4.); float hy=h.y+3.;
        c=vec3(.010,.006,.014)*(.6+g.r)+(hy>14.8?vec3(.10,.03,.12):wall(sign(h.x),hy,s+h.z,FS+.35+(1.-wet)*1.6+abs(h.z)*.03,.10+.16*smoothstep(20.,70.,abs(uS.z))+(1.-wet)*.5+abs(h.z)*.02))*F*.85;
        float ln2=ln(abs(p.x)-3.45,.05,FU); c+=vec3(1.,.72,.02)*ln2*1.4; float dash=mix(bars(s/5.,.5,(FS+MB)/5.),.5,1.-coh(5.)); c+=vec3(.5)*ln(p.x,.06,FU)*dash*.9;
      } else if(vF>1.5&&vF<2.5){ // the strip of sky between the roofs
        float k=nz(vec2(p.x*.4,s*.3),.06).r; c=mix(vec3(.05,.012,.085),vec3(.26,.05,.18),k*k); alb=vec3(0.);
      } else {
        float side=sign(p.x), br=nz(vec2(y,s),.35).r; alb=vec3(.05,.04,.06)*(.5+br); c=alb*(vec3(.35,.10,.42)*(.25+.75*exp(-y*.18))+vec3(1.,.6,.1)*.10);
        float pipe=ln(fract(s/8.4+.1)*8.4-.5,.09,FS+MB*2.)*coh(8.4); c*=1.-.7*pipe; c+=wall(side,y,s,FS,FU); c+=vec3(1.,.72,.02)*ln(y-.32,.04,FU)*2.6;
      }
      return c;
    }`,

    /* the table is the road, the two sides of a bat are the walls */
    pong: `
    vec3 alb=vec3(.1);
    float panels(vec2 p,float s,float f){ float k=coh(8.); return smoothstep(2.6,2.4,abs(p.x))*mix(.6,bars(s/12.,.6,(f+MB)/12.),k*(1.-smoothstep(4.,12.,f))); }
    float wave(vec2 q){ float r=length(q-uHit.xy), t=uHit.z; return t<1.?exp(-pow((r-t*4.2)*2.6,2.))*(1.-t):0.; }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      vec3 day=vec3(.93,.97,1.08), c; float k=.86+.14*cos((s/12.-.3)*2.*PI)*coh(8.);
      if(vF<.5){
        vec3 al=vec3(.012,.115,.62)*(.92+.16*nz(vec2(p.x,s),.5).r); float w=max(ln(abs(p.x)-6.75,.13,FU),ln(p.x,.05,FU)); float end=fract(s/42.)*42.-21.; w=max(w,ln(abs(end),.16,FS+MB)*coh(42.)); al=mix(al,vec3(.86),clamp(w*1.25,0.,1.)); alb=al;
        vec3 r=reflect(v,n), h=reflB(p,r,vec4(-7.6,-3.1,7.6,3.7)); float F=.025+.6*pow(1.-abs(dot(v,n)),4.); c=al*day*k*.95+day*(h.y>3.6?panels(h.xy,s+h.z,FS+1.+abs(h.z)*.05):.0)*F*1.5; { float sd=smoothstep(3.7,1.2,h.y)*F; c+=mix(vec3(.50,.02,.03),vec3(.02,.025,.04),smoothstep(-4.,1.5,p.x+v.x*9.))*sd; }
      } else if(vF>1.5&&vF<2.5){ float pn=panels(p,s,FS); float ed=smoothstep(.0,.05,abs(abs(p.x)-3.)-.03); alb=vec3(.05); c=vec3(.030,.040,.070)+day*pn*2.5+vec3(.04,.06,.12)*exp(-abs(abs(p.x)-2.6)*.6); c*=mix(.6,1.,ed);
      } else { // rubber with its small pips
        float y=p.y+3.1; bool red=p.x<0.; vec3 base=red?mix(vec3(.60,.030,.050),vec3(.54,.105,.120),smoothstep(4.,12.,abs(uS.z))):vec3(.016,.017,.022); vec2 q=vec2(s/.62,y/.54); q.x+=mod(floor(q.y),2.)*.5; vec2 f=fract(q)-.5; float fp=max((FS+MB)/.62,FU/.54), nr=(1.-smoothstep(.22,.7,fp))*(1.-smoothstep(1.5,5.,abs(uS.z)));
        float r=length(f), pip=smoothstep(.30,.24,r), shade2=smoothstep(.42,.28,r)-pip; float lit=pip*(.65+.8*clamp(dot(normalize(vec2(f.x,f.y)+1e-4),vec2(0.,1.))*r*3.2,-.4,1.)); float lum=mix(.95,.72+lit*.62-shade2*.42,nr);
        { float sp=smoothstep(12.,60.,abs(uS.z)), L=floor(y*4.); lum*=mix(1.,.62+.76*h1(L+(red?3.:9.)),sp); }
        alb=base; c=base*day*k*lum*(.55+.55*smoothstep(-1.,6.8,y))*1.25; c+=(red?vec3(.10,.03,.03):vec3(.05,.06,.08))*nr*pip*smoothstep(.1,.28,f.y)*.8;
        c+=vec3(1.)*ln(y-.07,.05,FU)*.7+vec3(1.)*ln(y-6.72,.05,FU)*.7;
        if(sign(p.x)==sign(uHit.w)) c+=(red?vec3(1.,.32,.22):vec3(.45,.6,1.))*wave(vec2(s,p.y))*1.5;
      }
      return c;
    }`,

    /* a mountain path at dusk; the gates themselves are separate objects (see engine.js) */
    kana: `
    vec3 alb=vec3(.06,.05,.05);
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      vec3 c; float th=u/vA.w*6.2832;
      if(vF<.5){ // stones, moss at the sides, light of the lanterns
        float w=1.55, row=floor(s/w), x=p.x/1.9+(h1(row)-.5)*.9; vec2 f=vec2(fract(s/w),fract(x)); float e=min(min(f.x,1.-f.x)*w,min(f.y,1.-f.y)*1.9), k=(1.-smoothstep(.5,1.6,FS+MB*1.3))*(1.-smoothstep(3.,9.,abs(uS.z))); float gap=smoothstep(.02,.10+FS*.4,e); float tone=.75+.5*h2(vec2(row,floor(x)));
        vec4 g=nz(vec2(p.x,s),.45); vec3 st=vec3(.105,.095,.100)*mix(.95,tone*gap,k)*(.7+.6*g.r); float mo=smoothstep(2.5,4.2,abs(p.x)+g.g*1.2-.5); st=mix(st,vec3(.030,.055,.022)*(.6+g.b),mo); alb=st;
        c=st*(vec3(1.0,.52,.36)*.9+vec3(1.,.42,.14)*1.5*exp(-pow((abs(p.x)-3.)*.55,2.)));
        vec3 r=reflect(v,n); c+=vec3(.9,.38,.30)*pow(1.-abs(dot(v,n)),5.)*.35*(.4+g.b);
      } else { // trunks and leaves against the last light
        float up=clamp((p.y+2.)/9.5,0.,1.), side=1.-smoothstep(.0,.95,up); vec3 sky=mix(vec3(.95,.34,.20),vec3(.16,.12,.40),smoothstep(.0,.62,up)); sky=mix(sky,vec3(.030,.045,.17),smoothstep(.55,1.,up));
        vec2 a=vec2(u*.055,s*.045); float n1=N1(a,.045), n2=N1(a*3.1+.4,.14), n3=N1(a*8.3,.37); float leaf=smoothstep(.40,.56,n1*.5+n2*.32+n3*.2+smoothstep(.45,1.,up)*.16);
        float f=FS+MB*1.2, t1=0.; for(float i=0.;i<2.;i++){ float P=1.7+i*1.1, x=s/P+i*.37+sin(th*3.+i)*.02, id=floor(x), w=.13+.10*h1(id+i*31.), d=(fract(x)-.5-(h1(id*3.1+i)-.5)*.5)*P; float a1=clamp(ln(d,w,f)*1.6,0.,1.); a1=mix(a1,.16,max(smoothstep(.5,1.5,f),1.-coh(P))); t1=max(t1,a1*(1.-i*.25)); }
        c=sky*.62; c=mix(c,vec3(.010,.012,.026)+sky*.04,t1*side*.95+t1*.2); c=mix(c,mix(vec3(.006,.013,.026),vec3(.030,.075,.085),n3*n2*2.)*(.7+.6*n3),leaf*.95);
        { float sp=smoothstep(8.,30.,abs(uS.z)), x=u*1.5, L=floor(x), e=smoothstep(0.,.4,fract(x))*smoothstep(1.,.6,fract(x)); c*=1.+sp*e*(h1(L*2.3)-.3)*1.3; c+=vec3(.32,.10,.05)*sp*pow(h1(L*5.9),3.)*e*.6; }
        c+=vec3(1.,.36,.12)*exp(-(p.y+3.)*.55)*.055; alb=vec3(.10,.05,.04);
      }
      return c;
    }`,

    /* for a project that has no world of its own yet */
    other: `
    vec3 alb=vec3(.05);
    vec3 cell(float s,float u,float per,float f){ float c=floor(per/1.8), w=per/c; vec2 q=vec2(s/1.8,u/w), id=floor(q); float sp=floor(h1(id.y)*3.)+1., x=s/14.+h1(id.y*7.)-uS.w*.05*sp; float on=pow(.5+.5*cos(fract(x)*2.*PI),14.); return vec3(.03,.75,.95)*on*2.2*smoothstep(.5,.42,abs(fract(q.y)-.5)); }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float c0=floor(vA.w/1.8), w=vA.w/c0; vec2 q=vec2(s/1.8,u/w), g=.5-abs(fract(q)-.5); float gr=lnp(g.x*1.8,.03,FS+MB,1.8)*coh(1.8)+ln(g.y*w,.03,FU); vec3 c=vec3(.006,.016,.024)*(1.+h2(floor(q))*coh(1.8)); c+=vec3(.02,.35,.5)*gr*.5+cell(s,u,vA.w,FS)*.35;
      vec3 r=reflect(v,n), h=reflC(p,r); c+=cell(s+h.z,(atan(h.y,h.x)/(2.*PI)+.67)*vA.w,vA.w,FS+1.)*(.05+.8*pow(1.-abs(dot(v,n)),3.)); return c;
    }`,

    /* a blue tiled hall, like the deep stations of the metro at home */
    hall: `
    vec3 alb=vec3(.05);
    vec3 hoops(float s,float f,float u){ float k=coh(7.), L=floor(u*1.6), x=s/17.+(h1(L)-.5)*(1.-k)+.5, d=(fract(x)-.5)*17.; return vec3(1.,.66,.32)*mix(.0167*(.3+1.4*h1(L*1.3)),lnp(d,.16,f+MB+(1.-k)*4.,17.),mix(.22,1.,k))*mix(smoothstep(.0,.25,fract(u*1.6))*smoothstep(1.,.75,fract(u*1.6)),1.,k); }
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float up=clamp((p.y+3.6)/13.6,0.,1.), q=(s-uS.x)/(uS.y-uS.x), day=smoothstep(.55,1.05,q); vec3 c, key=vec3(1.,.80,.58); float wash=(.55+.45*cos(s/17.*2.*PI)*coh(7.));
      if(vF<.5){ float t=1.2, k=(1.-smoothstep(.4,1.2,FS+MB))*(1.-smoothstep(2.5,7.,abs(uS.z))); vec2 g=vec2(p.x,s)/t; float chk=mod(floor(g.x)+floor(g.y),2.); vec3 al=mix(vec3(.075,.085,.105),mix(vec3(.035,.04,.055),vec3(.13,.135,.15),chk),k); alb=al; vec3 r=reflect(v,n), h=reflC(p-vec2(0.,1.6),r);
        c=al*key*(.35+.5*wash); float F=.05+.75*pow(1.-abs(dot(v,n)),3.); c+=(hoops(s+h.z,FS+.7+abs(h.z)*.05,h.x+20.)*8.+mix(vec3(.02,.06,.20),vec3(.10,.22,.46),clamp((h.y+3.6)/9.,0.,1.))*.5+vec3(1.,.62,.4)*day*.5*exp(-abs(h.x)*.3))*F; c+=vec3(1.,.7,.35)*ln(abs(p.x)-6.2,.05,FU)*1.8; }
      else { vec2 t=vec2(u,s)/.62; vec2 id=floor(t), g=.5-abs(fract(t)-.5); float k=(1.-smoothstep(.25,.8,max(FU,FS+MB)))*(1.-smoothstep(2.,7.,abs(uS.z))); float gr=smoothstep(.0,.05+FU,g.x)*smoothstep(.0,.05+FS,g.y); float hs=h2(id);
        vec3 al=mix(vec3(.012,.040,.19),vec3(.05,.17,.42),up*up)*mix(1.,(.72+.6*hs)*mix(.55,1.,gr),k); float gold=step(.965,hs)*k; al=mix(al,vec3(.85,.52,.16),gold); alb=al; vec3 nb=normalize(n+vec3(0.,0.,(hs-.5)*.10*k));
        c=al*key*(.65+1.5*wash)*mix(.8,1.25,up); vec3 r=reflect(v,nb), h=reflC(p-vec2(0.,1.6),r); float F=.04+.8*pow(1.-abs(dot(v,nb)),4.)+gold*.3; c+=hoops(s+h.z,FS+.4+abs(h.z)*.02,atan(h.y,h.x)*8.4+30.)*F*7.; c+=hoops(s,FS,u)*9.; }
      c+=vec3(1.,.58,.36)*day*day*.22*(.4+alb*6.); return c;
    }`,

    /* the last metres: daylight on the wall */
    exit: `
    vec3 alb=vec3(.3);
    vec3 shade(float s,float u,vec2 p,vec3 n,vec3 v,float D){
      float q=clamp((s-uS.x)/(uS.y-uS.x),0.,1.), d=pow(q,1.5); float rb=lnp((fract(s/4.)-.5)*4.,.22,FS+MB,4.)*coh(4.); vec4 g=nz(vec2(u,s),.12); vec3 al=mix(vec3(.05,.10,.28),vec3(.34,.24,.34),smoothstep(.0,.7,q))*(.75+.5*g.r)*(1.-.45*rb); alb=al;
      float up=.5+.5*p.y/5.6; c0=mix(vec3(1.6,.55,.24),vec3(.30,.42,1.05),up)*(.12+d*1.15); vec3 c=al*c0; vec3 r=reflect(v,n); c+=vec3(1.6,.85,.5)*pow(max(r.z,0.),8.)*d*.5*(.5+g.g); return c;
    }`,
  };
  MAT.kana = "float N1(vec2 q,float k){ return textureGrad(uNz,q,dFdx(q),dFdy(q)+vec2(0.,MB*mix(1.,16.,smoothstep(2.,16.,abs(uS.z)))*k)).g; }\n" + MAT.kana;
  MAT.exit = "vec3 c0;\n" + MAT.exit;
  /* two lines of light at the height of the lanterns, drawn on top of the wall */
  M.WIRE = HEAD + `
  void main(){ if(abs(vC.x)<2.6) discard; float D=length(vP), f=exp(-pow(D*uFog.w,1.6)), e=smoothstep(uS.x,uS.x+22.,vA.x)*smoothstep(uS.y,uS.y-22.,vA.x); vec3 V=normalize(vP), n=normalize(vN.x*vR+vN.y*vU); float k=abs(dot(n,V)); o=vec4(vec3(1.,.36,.09)*uS.w*e*f*smoothstep(1.2,4.5,D)*(.35+.65*k)*1.5,0.); }`;
  M.fs = (id) => HEAD + (MAT[id] || MAT.other) + TAIL;
  M.ids = Object.keys(MAT);
})();
