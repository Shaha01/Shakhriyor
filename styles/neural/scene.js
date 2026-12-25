/* ==========================================================
   The scene of the Neural style: WebGL 2 without libraries.
   Nothing here is decoration. Every hanging card is one neuron and shows what this neuron answers for every point
   of the picture; every thread is one weight (white: plus, black: minus, thicker: stronger); beads on the threads
   are the signals for the point the visitor is pointing at. The network itself is trained in brain.js.
   ========================================================== */
window.SCENE = (function () {
  "use strict";
  var N = 64, D = 16, LAYERS = 5, CELL = 216;

  /* ---------- shaders ---------- */
  var HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  var FULL = HEAD + "out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }";

  // one layer of the network for every point of the picture: 16 blocks of 4 neurons on one sheet
  var WAVES = HEAD + "uniform vec2 uGeo; uniform vec4 uB[16]; uniform vec4 uAlive[16]; out vec4 o;\n" +
    "void main(){ ivec2 p=ivec2(gl_FragCoord.xy), g=ivec2(uGeo), c=p/g; int t=c.y*4+c.x; vec2 q=(vec2(p-c*g)+.5)/uGeo*2.-1.;\n" +
    " vec2 a=3.14159265*vec2(dot(uB[t].xy,q),dot(uB[t].zw,q)); o=vec4(sin(a.x),cos(a.x),sin(a.y),cos(a.y))*uAlive[t]; }";
  var LAYER = HEAD + "uniform vec2 uGeo; uniform sampler2D uPrev; layout(std140) uniform W{ mat4 w[256]; }; uniform vec4 uBias[16]; uniform vec4 uAlive[16]; out vec4 o;\n" +
    "void main(){ ivec2 p=ivec2(gl_FragCoord.xy), g=ivec2(uGeo), c=p/g; int t=c.y*4+c.x; ivec2 q=p-c*g; vec4 s=uBias[t];\n" +
    " for(int i=0;i<16;i++) s+=w[t*16+i]*texelFetch(uPrev,ivec2(i&3,i>>2)*g+q,0);\n" +
    " o=s/(1.+abs(s))*uAlive[t]; }";
  var OUTPUT = HEAD + "in vec2 uv; uniform vec2 uGeo; uniform vec2 uSheet; uniform sampler2D uPrev; uniform mat4 uW[16]; uniform vec4 uBias0; out vec4 o;\n" +
    "void main(){ vec4 s=uBias0; vec2 q=clamp(uv*uGeo,vec2(.5),uGeo-.5);\n" +
    " for(int i=0;i<16;i++) s+=uW[i]*texture(uPrev,(vec2(float(i&3),float(i>>2))*uGeo+q)/uSheet);\n" +
    " o=clamp(s,-.2,1.3); }";

  var VIEW = "uniform mat4 uP; uniform vec3 uCam; uniform vec2 uTurn; uniform vec2 uRes; uniform vec4 uText; uniform vec4 uSlot; uniform vec4 uHud; uniform float uTop; uniform float uFog;\n" +
    "vec3 view(vec3 p){ p-=uCam; float c=cos(uTurn.x),s=sin(uTurn.x); p=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z); c=cos(uTurn.y);s=sin(uTurn.y); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }\n" +
    "float fog(float d){ return exp(-pow(max(d-9.,0.)/uFog,1.35)); }\n" +
    "float inside(vec2 p,vec4 r,float f){ vec2 a=smoothstep(r.xy-f,r.xy+f*.2,p)*(1.-smoothstep(r.zw-f*.2,r.zw+f,p)); return a.x*a.y; }\n" +
    "float quiet(vec2 p){ return (1.-.94*smoothstep(uRes.y-uTop*1.5,uRes.y-uTop*.8,p.y))*(1.-.94*inside(p,uHud,uTop*.35)); }\n";

  // the backdrop: a painted wall, a little lighter where the picture hangs
  var BACK = HEAD + "in vec2 uv; uniform vec3 uG; uniform vec2 uRes; uniform vec4 uSlot; uniform float uLift; uniform float uEdge; out vec4 o;\n" +
    "float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }\n" +
    "void main(){ vec2 c=(uSlot.xy+uSlot.zw)*.5; vec2 d=(gl_FragCoord.xy-c)/uRes.y; float l=exp(-dot(d,d)*1.5);\n" +
    " vec3 g=uG*(.93+.17*l*uLift); g*=1.-uEdge*smoothstep(.35,1.1,length((uv-.5)*vec2(uRes.x/uRes.y,1.))); o=vec4(g+(h(gl_FragCoord.xy)-.5)/170.,1.); }";

  // cards: one per neuron
  var CARD_V = HEAD + VIEW + "uniform sampler2D uPos; uniform sampler2D uAct; uniform int uLayer; uniform vec2 uAspect; uniform vec2 uSpread; uniform float uZ; uniform float uTime; uniform float uCount; uniform float uIn; uniform float uKeep;\n" +
    "flat out int vId; out vec2 vUv; out float vA; flat out float vHot; flat out float vDead; out vec2 vPx;\n" +
    "void main(){ vId=gl_InstanceID; vec4 q=texelFetch(uPos,ivec2(vId,uLayer),0); vec4 ac=texelFetch(uAct,ivec2(vId,uLayer),0); vDead=ac.y; vHot=abs(ac.x);\n" +
    " vec2 k=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); vUv=k; float sz=1.72*(.86+.3*vHot)*(1.+.12*ac.z);\n" +
    " vec2 e=(k-.5)*uAspect*sz; vPx=uAspect*sz; float w=uTime*.35+q.w*6.28; float ty=.16*sin(w)+q.w*.22-.11, tx=.1*sin(w*.7+1.7);\n" +
    " vec3 l=vec3(e.x*cos(ty),e.y*cos(tx),e.x*sin(ty)+e.y*sin(tx)); vec3 c=vec3(q.xy*uSpread,uZ+q.z); c.y+=.09*sin(w*.8); c.z-=(1.-uIn)*6.;\n" +
    " vec3 cv=view(c), v=view(c+l); vec4 cc=uP*vec4(cv,1.); vec2 s=(cc.xy/max(cc.w,.01)*.5+.5)*uRes; float ln=uRes.y*.05;\n" +
    " vA=smoothstep(1.6,4.2,-cv.z)*fog(-cv.z)*uIn; float hs=sz*.45*uP[1][1]/max(-cv.z,.5)*uRes.y*.5; vec4 gr=vec4(-hs,-hs,hs,hs); vA*=1.-inside(s,uText+gr,ln*.7); vA*=1.-uKeep*inside(s,uSlot+gr*.8,ln*.4);\n" +
    " gl_Position=vA<.004||cv.z>-.3?vec4(2.,2.,2.,1.):uP*vec4(v,1.); }";
  var CARD_F = HEAD + VIEW + "flat in int vId; in vec2 vUv; in float vA; flat in float vHot; flat in float vDead; in vec2 vPx; uniform sampler2D uMap; uniform vec2 uGeo; uniform vec2 uSheet; uniform vec3 uG; uniform vec3 uSig; uniform float uGain; uniform float uFlat; out vec4 o;\n" +
    "void main(){ int t=vId>>2; vec2 q=clamp(vec2(vUv.x,1.-vUv.y)*uGeo,vec2(.5),uGeo-.5); float a=(texture(uMap,(vec2(float(t&3),float(t>>2))*uGeo+q)/uSheet)[vId&3]-uFlat)*uGain;\n" +
    " a=clamp(a,-1.,1.); vec3 ink=uG*.09, mid=mix(uG*1.12+.02,vec3(dot(uG,vec3(.3,.6,.1))),.12); vec3 c=a>0.?mix(mid,vec3(.985,.99,.965),pow(a,.9)):mix(mid,ink,pow(-a,.85));\n" +
    " vec2 d=min(vUv,1.-vUv)*vPx; float e=min(d.x,d.y), fw=max(fwidth(e),1e-4);\n" +
    " c=mix(c,vec3(.985,.99,.965),(1.-smoothstep(.045,.045+fw,e))*.92);\n" +
    " float hot=smoothstep(.45,.95,vHot); c=mix(c,uSig,hot*(1.-smoothstep(.1,.1+fw,e)));\n" +
    " if(vDead>.5){ float x=min(abs(vUv.x-vUv.y),abs(vUv.x+vUv.y-1.)); c=mix(uG*.55,ink,1.-smoothstep(.02,.02+fwidth(x),x)); }\n" +
    " o=vec4(c,vA*quiet(gl_FragCoord.xy)); }";

  // threads: one per weight; weak ones are folded away in the vertex shader
  var LINE_V = HEAD + VIEW + "uniform sampler2D uPos; uniform sampler2D uAct; uniform sampler2D uWt; uniform int uLayer; uniform int uCols; uniform vec2 uSpread; uniform float uZ0; uniform float uZ1; uniform float uRms; uniform float uCut; uniform float uPx; uniform float uTime; uniform float uIn;\n" +
    "out float vT; out float vV; flat out float vSign; flat out float vHalf; out float vA; flat out float vSig; flat out float vPh;\n" +
    "void main(){ int a=gl_InstanceID/uCols, b=gl_InstanceID%uCols; float w=texelFetch(uWt,ivec2(b,a+uLayer*64),0).x/uRms; float m=smoothstep(uCut,uCut+2.6,abs(w));\n" +
    " vec4 aa=texelFetch(uAct,ivec2(a,uLayer),0), ab=texelFetch(uAct,ivec2(b,uLayer+1),0); float sg=smoothstep(.9,2.6,abs(aa.x*w))*(1.-aa.y)*(1.-ab.y);\n" +
    " gl_Position=vec4(2.,2.,2.,1.); vT=vV=vA=vSig=vPh=0.; vHalf=1.; vSign=w; if(m<=0.||aa.y>.5||ab.y>.5) return;\n" +
    " vec4 p=texelFetch(uPos,ivec2(a,uLayer),0), q=texelFetch(uPos,ivec2(b,uLayer+1),0); vec3 A=view(vec3(p.xy*uSpread,uZ0+p.z)), Q=view(vec3(q.xy*uSpread,uZ1+q.z)); float ta=0., tb=1.; float nr=-.6;\n" +
    " if(A.z>nr&&Q.z>nr) return; if(A.z>nr){ ta=(A.z-nr)/(A.z-Q.z); A=mix(A,Q,ta);} else if(Q.z>nr){ float k=(nr-A.z)/(Q.z-A.z); tb=k; Q=mix(A,Q,k);} \n" +
    " vec4 ca=uP*vec4(A,1.), cb=uP*vec4(Q,1.); vec2 sa=ca.xy/ca.w*uRes*.5, sb=cb.xy/cb.w*uRes*.5; vec2 d=normalize(sb-sa+1e-4), n=vec2(-d.y,d.x);\n" +
    " bool end=(gl_VertexID>>1)==1; float side=float(gl_VertexID&1)*2.-1.; vec4 c=end?cb:ca; float z=end?-Q.z:-A.z; float px=(.5+2.1*m)*uPx; float hw=max(px*.5,sg>0.?3.4*uPx:0.)+1.;\n" +
    " vT=end?tb:ta; vV=side*hw; vHalf=px*.5; vSig=sg; vPh=fract(float(a)*.618+float(b)*.377); vA=pow(fog(z),.7)*(.42+.5*m)*uIn*smoothstep(.6,5.,z);\n" +
    " c.xy+=n*side*hw/uRes*2.*c.w; gl_Position=c; }";
  var LINE_F = HEAD + VIEW + "in float vT; in float vV; flat in float vSign; flat in float vHalf; in float vA; flat in float vSig; flat in float vPh; uniform vec3 uG; uniform vec3 uSig; uniform float uTime; uniform float uPx; uniform float uKeep; out vec4 o;\n" +
    "void main(){ float a=vA*(1.-smoothstep(vHalf-.5,vHalf+.5,abs(vV))); vec3 c=vSign>0.?vec3(.985,.99,.965):uG*.07;\n" +
    " if(vSig>.02){ float f=max(fwidth(vT),1e-5); float t=fract(uTime*.42+vPh); float d=length(vec2((vT-t)/f,vV)); float r=(1.3+1.9*vSig)*uPx; float b=(1.-smoothstep(r-.7,r+.7,d))*min(1.,vA*2.6); c=mix(c,uSig,b); a=max(a,b); }\n" +
    " float ln=uRes.y*.05; a*=1.-.96*inside(gl_FragCoord.xy,uText,ln*1.6); a*=1.-uKeep*inside(gl_FragCoord.xy,uSlot,ln*.1); a*=quiet(gl_FragCoord.xy); if(a<.004) discard; o=vec4(c,a); }";

  // the picture: what the network draws now; when it has learned a project, the real recording comes through where the drawing is already right
  var PIC_V = HEAD + VIEW + "uniform vec3 uAt; uniform vec2 uSize; out vec2 vUv; out float vZ; void main(){ vec2 k=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); vUv=vec2(k.x,1.-k.y); vec3 v=view(uAt+vec3((k-.5)*uSize,0.)); vZ=-v.z; gl_Position=uP*vec4(v,1.); if(vZ<.2) gl_Position=vec4(2.,2.,2.,1.); }";
  var PIC_F = HEAD + "in vec2 vUv; in float vZ; uniform sampler2D uA; uniform sampler2D uB; uniform float uPhase; uniform sampler2D uReal; uniform sampler2D uStill; uniform float uHas; uniform float uTol; uniform float uAlpha; uniform float uFrame; uniform vec2 uCells; uniform vec2 uSize; uniform vec3 uG; uniform vec3 uSig; uniform vec3 uProbe; uniform float uFade; out vec4 o;\n" +
    "vec4 net(vec2 p){ return mix(texture(uA,p),texture(uB,p),uPhase); }\n" +
    "float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }\n" +
    "void main(){ vec4 n=net(vUv); float al=clamp(mix(1.,n.a,uAlpha),0.,1.); vec3 c=clamp(n.rgb,0.,1.);\n" +
    " if(uHas>.5&&uTol>0.){ vec2 q=(floor(vUv*uCells)+.5)/uCells; vec3 r=textureLod(uStill,q,4.).rgb; vec3 g=(net(q).rgb*2.+net(q+vec2(.3,.3)/uCells).rgb+net(q-vec2(.3,.3)/uCells).rgb)*.25; float er=length(clamp(g,0.,1.)-r)+h(q)*.1;\n" +
    "  float m=smoothstep(er-.012,er+.012,uTol*1.95-.02); vec2 f=fract(vUv*uCells); c=mix(c,texture(uReal,vUv).rgb,m); al=mix(al,1.,m); float ed=smoothstep(er+.03,er,uTol*1.95-.02)*m; c=mix(c,uSig,ed*.6*step(uTol,.98)); }\n" +
    " vec2 d=min(vUv,1.-vUv)*uSize; float e=min(d.x,d.y), fw=max(fwidth(e),1e-4); if(uFrame>0.){ c=mix(c,vec3(.985,.99,.965),(1.-smoothstep(uFrame,uFrame+fw,e))); }\n" +
    " vec2 s=(vUv-uProbe.xy)*uSize; float r=length(s), fr=max(fwidth(r),1e-4); float ring=smoothstep(fr*2.,0.,abs(r-uSize.y*.022)-fr*.8)*uProbe.z; c=mix(c,uSig,ring); al=max(al,ring);\n" +
    " float a=al*smoothstep(.6,4.6,vZ)*uFade; o=vec4(c,a); }";

  /* ---------- helpers ---------- */
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rand(s) { var x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function create(canvas, o) {
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", desynchronized: false });
    if (!gl) return null;
    var fl = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    if (!fl) return null;
    var progs = {}, pend = [];
    function prog(name, vs, fs) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); p["s" + q[0]] = s; });
      gl.linkProgram(p); pend.push([name, p]); progs[name] = p;
    }
    prog("waves", FULL, WAVES); prog("layer", FULL, LAYER); prog("output", FULL, OUTPUT); prog("back", FULL, BACK); prog("card", CARD_V, CARD_F); prog("line", LINE_V, LINE_F); prog("pic", PIC_V, PIC_F);
    var par = gl.getExtension("KHR_parallel_shader_compile");
    function compiled() { return !par || pend.every(function (q) { return gl.getProgramParameter(q[1], par.COMPLETION_STATUS_KHR); }); }
    function finish() {
      for (var i = 0; i < pend.length; i++) {
        var p = pend[i][1];
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("neural shader", pend[i][0], gl.getProgramInfoLog(p), gl.getShaderInfoLog(p["s" + gl.VERTEX_SHADER]), gl.getShaderInfoLog(p["s" + gl.FRAGMENT_SHADER])); return false; }
        p.u = {}; var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var k = 0; k < n; k++) { var a = gl.getActiveUniform(p, k); p.u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); }
      }
      gl.uniformBlockBinding(progs.layer, gl.getUniformBlockIndex(progs.layer, "W"), 0); return true;
    }
    var cur; function use(n) { cur = progs[n]; gl.useProgram(cur); return cur.u; }
    function tex(fmt, w, h, type, src, filter, data) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, src, type, data || null);
      [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); return t;
    }
    function bind(u, name, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], unit); }
    function fbo(t) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }
    gl.bindVertexArray(gl.createVertexArray());

    /* ---------- the network on the video card ---------- */
    var SH = CELL * 4, sheets = [], sheetF = [], outs = [], outF = [], OW = 336, OH = 432;
    for (var i = 0; i < LAYERS; i++) { sheets.push(tex(gl.RGBA16F, SH, SH, gl.HALF_FLOAT, gl.RGBA, gl.LINEAR)); sheetF.push(fbo(sheets[i])); }
    for (i = 0; i < 2; i++) { outs.push(tex(gl.RGBA16F, OW, OH, gl.HALF_FLOAT, gl.RGBA, gl.LINEAR)); outF.push(fbo(outs[i])); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var ubos = [], pack = new Float32Array(256 * 16), bias = [], outW = new Float32Array(256), outB = new Float32Array(4), waves = new Float32Array(N), alive = [];
    for (i = 0; i < 4; i++) { var b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, pack.byteLength, gl.DYNAMIC_DRAW); ubos.push(b); bias.push(new Float32Array(64)); }
    for (i = 0; i < LAYERS; i++) alive.push(new Float32Array(64).fill(1));
    var wtData = new Float32Array(64 * 64 * 5), wt = tex(gl.R32F, 64, 320, gl.FLOAT, gl.RED, gl.NEAREST), rms = [1, 1, 1, 1, 1], weights = null, geo = [168, 216], dirty = false, stage = -1, phase = 1, front = 0;
    var actData = new Float32Array(64 * 7 * 4), act = tex(gl.RGBA32F, 64, 7, gl.FLOAT, gl.RGBA, gl.NEAREST);
    var waiting = null, passW = new Float32Array(256);
    function setNet(W, g, f) { weights = W; waiting = [W, g]; fine = f; dirty = true; }
    function upload(W, g) {
      var p = 0;
      for (var L = 0; L < 4; L++) {
        for (var t = 0; t < 16; t++) for (var s = 0; s < 16; s++) { var m = (t * 16 + s) * 16; for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) pack[m + c * 4 + r] = W[p + (s * 4 + c) * 64 + t * 4 + r]; }
        gl.bindBuffer(gl.UNIFORM_BUFFER, ubos[L]); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, pack);
        wtData.set(W.subarray(p, p + 4096), L * 4096); var q = 0; for (s = 0; s < 4096; s += 3) q += W[p + s] * W[p + s]; rms[L] = Math.sqrt(q / 1365) || 1;
        p += 4096; bias[L].set(W.subarray(p, p + 64)); p += 64;
      }
      q = 0; for (s = 0; s < 64; s++) for (c = 0; c < 4; c++) { var v = W[p + s * 4 + c]; outW[s * 4 + c] = v; wtData[4 * 4096 + s * 64 + c] = v; q += v * v; }
      rms[4] = Math.sqrt(q / 256) || 1; outB.set(W.subarray(p + 256, p + 260));
      gl.bindTexture(gl.TEXTURE_2D, wt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 320, gl.RED, gl.FLOAT, wtData);
      passW.set(outW); if (g) geo = g;
    }
    function quad() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // A pass goes through the network layer by layer, one small piece per frame, so no frame gets long.
    // While the picture changes quickly the sheets are small; when it settles they are drawn at full size in four bands.
    var pass = [168, 216], sheetGeo = [], band = 0, bands = 1, fine = false; for (i = 0; i < LAYERS; i++) sheetGeo.push([168, 216]);
    function refresh(all) {
      if (stage < 0) { if (!dirty) return; dirty = false; if (waiting) { upload(waiting[0], waiting[1]); waiting = null; } stage = 0; band = 0; var k = fine || all ? 1 : .6; bands = fine && !all ? 4 : 1; pass = [Math.round(geo[0] * k), Math.round(geo[1] * k)]; }
      gl.disable(gl.BLEND);
      do {
        var u, h = pass[1] * 4;
        if (stage < LAYERS) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, sheetF[stage]); gl.viewport(0, 0, pass[0] * 4, h);
          if (bands > 1) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, pass[1] * band, pass[0] * 4, pass[1]); }
          if (!stage) { u = use("waves"); gl.uniform4fv(u.uB, waves); }
          else { u = use("layer"); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubos[stage - 1]); gl.uniform4fv(u.uBias, bias[stage - 1]); bind(u, "uPrev", 0, sheets[stage - 1]); }
          gl.uniform2f(u.uGeo, pass[0], pass[1]); gl.uniform4fv(u.uAlive, alive[stage]); quad(); gl.disable(gl.SCISSOR_TEST); sheetGeo[stage] = pass;
          if (++band < bands) continue; band = 0; stage++;
        } else {
          front = 1 - front; gl.bindFramebuffer(gl.FRAMEBUFFER, outF[front]); gl.viewport(0, 0, OW, OH); u = use("output"); gl.uniform2f(u.uGeo, pass[0], pass[1]); gl.uniform2f(u.uSheet, SH, SH); gl.uniformMatrix4fv(u.uW, false, passW); gl.uniform4fv(u.uBias0, outB); bind(u, "uPrev", 0, sheets[4]); quad(); phase = all ? 1 : 0; stage = -1;
        }
      } while (all && stage >= 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ---------- where the cards hang ---------- */
    // rows of the table: 0..4 layers of the network, 5: the four outputs, 6: the kana network
    var pos = new Float32Array(64 * 7 * 4);
    for (var L = 0; L < LAYERS; L++) for (var k = 0, n = 0; k < 80 && n < 64; k++) {
      var cx = k % 10, cy = (k / 10) | 0; if (cx > 2 && cx < 7 && cy > 1 && cy < 6) continue;
      var s = L * 100 + n, j = (L * 64 + n) * 4; pos[j] = (cx - 4.5) * 2.45 + (rand(s) - .5) * .5 + (cy % 2 ? .35 : -.35); pos[j + 1] = (cy - 3.5) * 2.3 + (rand(s + .3) - .5) * .5; pos[j + 2] = (rand(s + .6) - .5) * 5; pos[j + 3] = rand(s + .9); n++;
    }
    for (k = 0; k < 4; k++) { j = (5 * 64 + k) * 4; pos[j] = [-4.7, 4.7, -4.7, 4.7][k]; pos[j + 1] = [2.9, 2.3, -.7, -1.1][k]; pos[j + 2] = 0; pos[j + 3] = rand(k); }
    for (k = 0; k < 64; k++) { j = (6 * 64 + k) * 4; for (var q = 0; q < 3; q++) pos[j + q] = pos[(2 * 64 + k) * 4 + q]; pos[j + 3] = rand(k + 40); }
    var posT = tex(gl.RGBA32F, 64, 7, gl.FLOAT, gl.RGBA, gl.NEAREST, pos);
    var kanaT = tex(gl.R8, 4, 4, gl.UNSIGNED_BYTE, gl.RED, gl.NEAREST), kanaOn = false;

    /* ---------- pictures ---------- */
    var pics = [];   // { z, w, h, still, video, tol, alpha, frame }
    function addPic(p) { p.tex = null; p.vtex = null; pics.push(p); return p; }
    function loadStill(p, img) {
      p.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function videoFrame(p) {
      if (!p.vtex) { p.vtex = tex(gl.RGB8, 1, 1, gl.UNSIGNED_BYTE, gl.RGB, gl.LINEAR); }
      gl.bindTexture(gl.TEXTURE_2D, p.vtex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, p.video); p.vready = true;
    }

    /* ---------- camera ---------- */
    var W = 1, H = 1, dpr = 1, P = new Float32Array(16), cam = { x: 0, y: 0, z: 20, sx: 0, sy: 0, tx: 0, ty: 0 }, tan = Math.tan(19 * Math.PI / 180), f0 = 1, f1 = 1;
    function resize(w, h, r) {
      dpr = r; W = Math.max(2, Math.round(w * r)); H = Math.max(2, Math.round(h * r)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      tan = Math.tan((w / h < .8 ? 30 : 19) * Math.PI / 180); f1 = 1 / tan; f0 = f1 * H / W;
    }
    // the distance and the lens shift that put a picture w x h exactly over a rectangle of the page (fractions of the window)
    function fit(p, r) { var d = Math.max(p.w * f0 / (2 * r.w), p.h * f1 / (2 * r.h)); return { z: p.z + d, sx: r.x * 2 - 1, sy: 1 - r.y * 2, d: d }; }
    function proj() { P.fill(0); P[0] = f0; P[5] = f1; P[8] = -cam.sx; P[9] = -cam.sy; P[10] = -1.004; P[11] = -1; P[14] = -.2; }
    function project(x, y, z) {
      x -= cam.x; y -= cam.y; z -= cam.z; var c = Math.cos(cam.tx), s = Math.sin(cam.tx), a = c * x - s * z, b = s * x + c * z; c = Math.cos(cam.ty); s = Math.sin(cam.ty); var y2 = c * y - s * b, z2 = s * y + c * b;
      if (z2 > -.5) return null; return { x: ((f0 * a / -z2 + cam.sx) * .5 + .5) * W / dpr, y: (.5 - (f1 * y2 / -z2 + cam.sy) * .5) * H / dpr, d: -z2, k: f1 / -z2 * H / dpr / 2 };
    }

    /* ---------- a frame ---------- */
    var S = { ground: [.17, .69, .38], sig: [1, .62, .82], text: [0, 0, 0, 0], slot: [0, 0, 0, 0], hud: [0, 0, 0, 0], top: 76, cut: 1.05, out: 1, time: 0, lift: 1, fog: 26, probe: [.5, .5, 0], walls: [], spread: [1, 1], current: null, intro: 1, kana: 0, lines: 1, edge: .16, aspect: .778 };
    var off = [0, 0, 0, 0];
    function px(r) { return r ? [r.x0 * W, (1 - r.y1) * H, r.x1 * W, (1 - r.y0) * H] : off; }
    function common(u, keep) {
      gl.uniformMatrix4fv(u.uP, false, P); gl.uniform3f(u.uCam, cam.x, cam.y, cam.z); gl.uniform2f(u.uTurn, cam.tx, cam.ty); gl.uniform2f(u.uRes, W, H); gl.uniform4fv(u.uText, S.text); gl.uniform4fv(u.uSlot, S.slot); gl.uniform4fv(u.uHud, S.hud); gl.uniform1f(u.uTop, S.top * dpr); gl.uniform1f(u.uFog, S.fog);
      gl.uniform3fv(u.uG, S.ground); gl.uniform3fv(u.uSig, S.sig); gl.uniform1f(u.uTime, S.time); gl.uniform1f(u.uKeep, keep);
    }
    function cards(layer, z, show, opt) {
      if (show <= .001) return; if (z > cam.z - 1 || z < cam.z - 95) return;
      var u = use("card"); common(u, opt && opt.keep || 0); bind(u, "uPos", 0, posT); bind(u, "uAct", 1, act); bind(u, "uMap", 2, opt && opt.map || sheets[layer]);
      var g = opt && opt.geo || sheetGeo[layer], a = opt && opt.aspect || S.aspect; gl.uniform1i(u.uLayer, opt && opt.row != null ? opt.row : layer); gl.uniform2f(u.uAspect, Math.sqrt(a), 1 / Math.sqrt(a)); gl.uniform2f(u.uSpread, S.spread[0], S.spread[1]); gl.uniform1f(u.uZ, z); gl.uniform1f(u.uIn, show);
      gl.uniform2f(u.uGeo, g[0], g[1]); gl.uniform2f(u.uSheet, opt && opt.sheet ? opt.sheet[0] : SH, opt && opt.sheet ? opt.sheet[1] : SH); gl.uniform1f(u.uGain, opt && opt.gain || 1.25); gl.uniform1f(u.uFlat, opt && opt.flat || 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, opt && opt.count || 64);
    }
    function threads(layer, z0, z1, show) {
      if (show <= .001 || !S.lines) return; if (z0 > cam.z - 1 || z1 < cam.z - 36) return;
      var u = use("line"), last = layer === 4; common(u, z1 > S.keepZ ? 1 : 0); bind(u, "uPos", 0, posT); bind(u, "uAct", 1, act); bind(u, "uWt", 2, wt);
      gl.uniform1i(u.uLayer, layer); gl.uniform1i(u.uCols, last ? 4 : 64); gl.uniform2f(u.uSpread, S.spread[0], S.spread[1]); gl.uniform1f(u.uZ0, z0); gl.uniform1f(u.uZ1, z1); gl.uniform1f(u.uRms, rms[layer]); gl.uniform1f(u.uCut, last ? .1 : S.cut); gl.uniform1f(u.uPx, dpr * Math.min(1.25, Math.max(.8, H / dpr / 900))); gl.uniform1f(u.uIn, show);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, last ? 256 : 4096);
    }
    function picture(p) {
      var d = cam.z - p.z; if (d < .4 || d > 46 || p.fade === 0 || p.near === 0) return; var u = use("pic"); common(u, 0);
      gl.uniform3f(u.uAt, p.x || 0, p.y || 0, p.z); gl.uniform2f(u.uSize, p.w, p.h); bind(u, "uA", 0, outs[1 - front]); bind(u, "uB", 1, outs[front]); gl.uniform1f(u.uPhase, phase);
      var has = p.tex ? 1 : 0; bind(u, "uStill", 2, p.tex || outs[front]); bind(u, "uReal", 3, p.vready ? p.vtex : p.tex || outs[front]); gl.uniform1f(u.uHas, has); gl.uniform1f(u.uTol, p.tol || 0); gl.uniform1f(u.uAlpha, p.alpha ? 1 : 0); gl.uniform1f(u.uFrame, p.frame || 0); gl.uniform2f(u.uCells, 32, 20);
      var pr = S.probePic === p ? S.probe : off; gl.uniform3f(u.uProbe, pr[0], pr[1], pr[2]); gl.uniform1f(u.uFade, (p.fade == null ? 1 : p.fade) * (p.near == null ? 1 : p.near) * Math.exp(-Math.pow(Math.max(d - 18, 0) / S.fog, 1.35)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function draw(dt) {
      S.aspect += (geo[0] / geo[1] - S.aspect) * Math.min(1, dt / 160);
      if (phase < 1) phase = Math.min(1, phase + dt / (bands > 1 ? 280 : 100));
      gl.bindTexture(gl.TEXTURE_2D, act); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 7, gl.RGBA, gl.FLOAT, actData);
      proj(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
      var u = use("back"); gl.uniform3fv(u.uG, S.ground); gl.uniform2f(u.uRes, W, H); gl.uniform4fv(u.uSlot, S.slot[2] ? S.slot : [W * .3, H * .3, W * .7, H * .7]); gl.uniform1f(u.uLift, S.lift); gl.uniform1f(u.uEdge, S.edge); quad();
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      // from far to near
      if (S.kana > .001 && kanaOn) cards(0, S.kanaZ, S.kana, { row: 6, map: kanaT, geo: [16, 16], sheet: [64, 64], gain: 2, flat: .5, aspect: 1, keep: 1 });
      for (var i = S.walls.length - 1; i >= 0; i--) {
        var w = S.walls[i], up = i ? S.walls[i - 1] : null;
        cards(w.layer, w.z, S.intro, { keep: 0 }); if (w.pic) picture(w.pic);
        if (up && up.layer === w.layer + 1) threads(w.layer, w.z, up.z, S.intro);
        else if (!up && w.layer === 4) { threads(4, w.z, S.outZ, S.intro); cards(4, S.outZ, S.intro * S.out, { row: 5, map: outs[front], geo: [OW, OH], sheet: [OW, OH], aspect: S.aspect, gain: 2, flat: .5, count: 4 }); }
      }
      if (S.outPic) { picture(S.outPic); }
    }
    return {
      gl: gl, S: S, cam: cam, pics: pics, compiled: compiled, finish: finish, setNet: setNet, refresh: refresh, draw: draw, addPic: addPic, loadStill: loadStill, videoFrame: videoFrame, resize: resize, fit: fit, project: project, px: px, pos: pos, actData: actData, alive: alive,
      setWaves: function (w) { waves.set(w); }, geo: function () { return geo; }, ready: function () { return !!weights; },
      setKana: function (data) { gl.bindTexture(gl.TEXTURE_2D, kanaT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); kanaOn = true; },
      lose: function (fn) { canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fn(); }); },
    };
  }
  return { create: create, D: D, lerp: lerp, ease: ease };
})();
