/* cinema-slide engine: stage, beats, text, post, transitions, audio, presenter UI */
const W = 1920, H = 1080;
const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const E = {
  lin: t => t,
  soft: t => t * t * (3 - 2 * t),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  expo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)
};
const DECK = [];

/* ---------- GLSL shared ---------- */
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const COMMON = `
precision highp float;
varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.13));}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return v;}
vec3 dec(vec3 c){return pow(max(c,0.),vec3(2.2));}
`;

/* desk camera: a sheet of 1.7778 x 1 fills the screen at zoom 1, tilt 0 */
const DESK_GLSL = `
vec2 deskHit(vec2 sp,float zoom,float tilt,vec2 tgt){
 float f=1.5;float Hh=f*zoom;
 vec3 C=vec3(tgt,0.)+vec3(0.,-sin(tilt),cos(tilt))*Hh;
 vec3 F=normalize(vec3(tgt,0.)-C);vec3 R=vec3(1.,0.,0.);vec3 U=cross(R,F);
 vec3 d=normalize(F*f+R*sp.x+U*sp.y);
 float t=-C.z/d.z;return (C+d*t).xy;}
vec2 sheetUV(vec2 P,vec2 pos,float ang,float sc){
 vec2 q=(P-pos)/sc;float c=cos(ang),s=sin(ang);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);
 return q/vec2(1.7778,1.)+.5;}
float inSheet(vec2 uv){vec2 e=min(uv,1.-uv);return smoothstep(-.0015,.0015,min(e.x,e.y));}
float sheetShadow(vec2 P,vec2 pos,float ang,float sc,float soft){
 vec2 uv=sheetUV(P,pos,ang,sc);vec2 e=min(uv,1.-uv);float d=min(e.x*1.7778,e.y);
 return smoothstep(-soft,soft*.6,d);}
vec3 deskCol(vec2 P){
 float g=fbm(vec2(P.x*1.2,P.y*9.))*.5+fbm(P*30.)*.15;
 vec3 c=vec3(.022,.017,.014)*(.75+g);
 c+=vec3(.13,.1,.075)*exp(-dot(P-vec2(-.3,.4),P-vec2(-.3,.4))*.06);
 return c;}
vec3 paperEdge(vec2 uv,vec3 c){vec2 e=min(uv,1.-uv);float m=min(e.x*1.7778,e.y);return c+vec3(.35)*smoothstep(.006,0.,m);}
`;

/* ---------- renderer ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, alpha: false, powerPreference: 'high-performance' });
} catch (e) { $('#err').style.display = 'flex'; throw e; }
renderer.autoClear = false;
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.PlaneGeometry(2, 2);
function makeRT(w, h, depth = false) {
  return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth
  });
}
function pass(frag, uniforms = {}, opts = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms, vertexShader: VS, fragmentShader: (opts.raw ? '' : COMMON) + frag,
    depthTest: false, depthWrite: false, ...(opts.mat || {})
  });
  const mesh = new THREE.Mesh(fsGeo, m); mesh.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(mesh);
  return { m, u: uniforms, run(target) { renderer.setRenderTarget(target || null); renderer.render(sc, fsCam); } };
}
function clearRT(rt, c = 0x000000) { renderer.setRenderTarget(rt); renderer.setClearColor(c, 1); renderer.clear(true, true, false); }

/* ---------- text layer (Canvas2D -> texture) ---------- */
const FONTS = {
  serif: '"Newsreader", Georgia, serif',
  sans: '"Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  boring: 'Arial, Helvetica, sans-serif'
};
function makeText(w = W, h = H) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const canFilter = 'filter' in g;
  const tex = new THREE.CanvasTexture(c);
  tex.premultiplyAlpha = true; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  let used = false, dirty = false;
  const L = {
    canvas: c, g, tex,
    get used() { return used; },
    clear() { if (used) { g.clearRect(0, 0, w, h); used = false; dirty = true; } },
    flush() { if (dirty) { tex.needsUpdate = true; dirty = false; } },
    /* show(text, opts, progress 0..1) */
    show(text, o = {}, p = 1) {
      const out = o.out || 0;
      if (p <= 0 || out >= 1) return;
      used = true; dirty = true;
      const size = o.size || 64, lh = o.lineHeight || 1.15, by = o.by || 'word';
      const style = o.style || 'rise', align = o.align || 'left';
      const ease = o.ease || E.out, maxW = o.maxWidth || 1700;
      g.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${size}px ${FONTS[o.font || 'sans']}`;
      if ('letterSpacing' in g) g.letterSpacing = (o.tracking || 0) + 'px';
      const lines = [];
      String(text).split('\n').forEach(para => {
        let line = '';
        para.split(' ').forEach(wd => {
          const t = line ? line + ' ' + wd : wd;
          if (line && g.measureText(t).width > maxW) { lines.push(line); line = wd; } else line = t;
        });
        lines.push(line);
      });
      const items = [];
      lines.forEach((ln, li) => {
        const lw = g.measureText(ln).width;
        const x0 = align === 'center' ? o.x - lw / 2 : align === 'right' ? o.x - lw : o.x;
        const y = o.y + li * size * lh;
        if (by === 'line') items.push({ s: ln, x: x0, y });
        else if (by === 'word') { let x = x0; ln.split(' ').forEach(wd => { items.push({ s: wd, x, y }); x += g.measureText(wd + ' ').width; }); }
        else { let x = x0; for (const ch of ln) { items.push({ s: ch, x, y }); x += g.measureText(ch).width; } }
      });
      const n = items.length;
      const st = n > 1 ? Math.min(o.stagger ?? .08, .85 / (n - 1)) : 0;
      const span = 1 - st * (n - 1);
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillStyle = o.color || '#fff';
      items.forEach((it, i) => {
        const e = ease(clamp((p - i * st) / span));
        if (e <= 0) return;
        g.save();
        g.globalAlpha = e * (o.alpha ?? 1) * (1 - out);
        let dy = 0;
        if (style === 'rise') dy = (1 - e) * size * .42;
        if (style === 'blur' && canFilter) { const b = (1 - e) * size * .2; if (b > .3) g.filter = `blur(${b.toFixed(1)}px)`; }
        if (style === 'rise' && canFilter && e < 1) { const b = (1 - e) * size * .08; if (b > .3) g.filter = `blur(${b.toFixed(1)}px)`; }
        g.fillText(it.s, it.x, it.y + dy);
        g.restore();
      });
    }
  };
  return L;
}
const overlayPass = pass(`
uniform sampler2D tText;uniform float uGain;
void main(){vec4 c=texture2D(tText,vUv);vec3 rgb=c.a>0.001?c.rgb/c.a:vec3(0.);
 gl_FragColor=vec4(dec(rgb)*uGain*c.a,c.a);}`,
  { tText: { value: null }, uGain: { value: 1 } },
  { mat: { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } });

/* ---------- post: bloom + composite ---------- */
const brightPass = pass(`
uniform sampler2D t;uniform vec2 uTexel;uniform float uTh;
void main(){vec3 c=(texture2D(t,vUv+uTexel*vec2(-.5,-.5)).rgb+texture2D(t,vUv+uTexel*vec2(.5,-.5)).rgb+
 texture2D(t,vUv+uTexel*vec2(-.5,.5)).rgb+texture2D(t,vUv+uTexel*vec2(.5,.5)).rgb)*.25;
 float l=max(c.r,max(c.g,c.b));float k=smoothstep(uTh,uTh+.6,l);gl_FragColor=vec4(c*k,1.);}`,
  { t: { value: null }, uTexel: { value: new THREE.Vector2() }, uTh: { value: .8 } });
const downPass = pass(`
uniform sampler2D t;uniform vec2 uTexel;
void main(){vec3 c=texture2D(t,vUv+uTexel*vec2(-1,-1)).rgb+texture2D(t,vUv+uTexel*vec2(1,-1)).rgb+
 texture2D(t,vUv+uTexel*vec2(-1,1)).rgb+texture2D(t,vUv+uTexel*vec2(1,1)).rgb;gl_FragColor=vec4(c*.25,1.);}`,
  { t: { value: null }, uTexel: { value: new THREE.Vector2() } });
const blurPass = pass(`
uniform sampler2D t;uniform vec2 uDir;
void main(){float w[5];w[0]=.227027;w[1]=.1945946;w[2]=.1216216;w[3]=.054054;w[4]=.016216;
 vec3 c=texture2D(t,vUv).rgb*w[0];
 for(int i=1;i<5;i++){vec2 o=uDir*float(i)*1.4;c+=texture2D(t,vUv+o).rgb*w[i]+texture2D(t,vUv-o).rgb*w[i];}
 gl_FragColor=vec4(c,1.);}`,
  { t: { value: null }, uDir: { value: new THREE.Vector2() } });
const compPass = pass(`
uniform sampler2D tHDR,tB0,tB1,tB2,tB3;
uniform float uBloom,uExposure,uTime,uGrain,uVig,uHal,uSat,uCon,uFade;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 col=texture2D(tHDR,vUv).rgb;
 vec3 bl=texture2D(tB0,vUv).rgb*.45+texture2D(tB1,vUv).rgb*.32+texture2D(tB2,vUv).rgb*.26+texture2D(tB3,vUv).rgb*.22;
 col+=bl*uBloom;
 col+=bl*vec3(1.,.38,.22)*uHal;
 col*=uExposure;
 col=aces(col);
 float l=dot(col,vec3(.2126,.7152,.0722));
 col=mix(vec3(l),col,uSat);
 col=clamp((col-.5)*uCon+.5,0.,1.);
 vec2 q=vUv-.5;q.x*=uRes.x/uRes.y*.5625;
 col*=1.-uVig*smoothstep(.1,.8,dot(q,q)*2.2);
 col=pow(col,vec3(1./2.2));
 col+=(h21(vUv*uRes+fract(uTime*7.31)*91.7)-.5)*uGrain;
 gl_FragColor=vec4(col*uFade,1.);}`,
  {
    tHDR: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
    uBloom: { value: .3 }, uExposure: { value: 1 }, uTime: { value: 0 }, uGrain: { value: .035 }, uVig: { value: .35 },
    uHal: { value: .08 }, uSat: { value: 1 }, uCon: { value: 1 }, uFade: { value: 1 }, uRes: { value: new THREE.Vector2(W, H) }
  });
const POST_DEFAULT = { bloom: .3, exposure: 1, grain: .035, vig: .35, hal: .08, sat: 1, con: 1, th: .8 };
const post = { ...POST_DEFAULT };

/* ---------- transitions (catalog grows in stage 5) ---------- */
const TRANSITIONS = {
  fade: { dur: 1.4, sfx: 'whoosh', glsl: `vec4 T(vec2 uv,float p){float e=smoothstep(0.,1.,p);
    return mix(texture2D(tA,uv),texture2D(tB,uv),e)*(1.-.35*sin(3.14159*e));}` },
  ripple: { dur: 1.9, sfx: 'drop', glsl: `vec4 T(vec2 uv,float p){
    float asp=uRes.x/uRes.y;vec2 d=(uv-.5)*vec2(asp,1.);float r=length(d);
    float R=pow(p,.8)*1.15;float ring=exp(-pow((r-R)*11.,2.));
    float ring2=exp(-pow((r-R*.72)*16.,2.))*.5;
    vec2 n=d/max(r,1e-4);vec2 off=n*(ring+ring2)*.035*(1.-p)*vec2(1./asp,1.);
    vec4 a=texture2D(tA,uv+off),b=texture2D(tB,uv-off*.6);
    float m=smoothstep(R+.015,R-.015,r);
    vec4 c=mix(a*(1.-.4*p),b,m);c.rgb+=(ring+ring2)*vec3(.5,.7,1.)*.6*(1.-p);return c;}` },
  wash: { dur: 1.7, sfx: 'splash', glsl: `vec4 T(vec2 uv,float p){
    float wav=.035*sin(uv.y*17.+uTime*4.)+.05*(fbm(vec2(uv.y*5.,uTime*.8))-.5);
    float front=p*1.35-.18+wav;float x=uv.x;
    float band=exp(-pow((x-front)*22.,2.));
    float m=smoothstep(front+.01,front-.01,x);
    vec2 off=vec2(band*.04,band*.012*sin(uv.y*40.));
    vec4 a=texture2D(tA,uv+off),b=texture2D(tB,uv-off);
    vec4 c=mix(a,b,m);
    float drops=step(.985,h21(floor(uv*vec2(90.,50.))))*smoothstep(front-.3,front,x)*m;
    c.rgb+=band*vec3(.6,.8,1.)*.5+drops*.15;return c;}` },
  steam: { dur: 2.1, sfx: 'whoosh', glsl: `vec4 T(vec2 uv,float p){
    float n=fbm(uv*vec2(3.5,2.4)-vec2(0.,uTime*.25))*.75+(1.-uv.y)*.25;
    float t=p*1.5-.25;float m=smoothstep(t+.07,t-.07,n);
    float edge=exp(-pow((n-t)*9.,2.));
    vec2 off=vec2(0.,edge*.02);
    vec4 c=mix(texture2D(tA,uv-off),texture2D(tB,uv+off),m);
    c.rgb+=edge*vec3(.75,.8,.86)*.55*(1.-abs(p*2.-1.)*.5);return c;}` },
  split: { dur: 1.5, sfx: 'tick', glsl: `vec4 T(vec2 uv,float p){
    float e=p<.5?4.*p*p*p:1.-pow(-2.*p+2.,3.)/2.;
    float w=e*.52;float d=abs(uv.x-.5);
    float m=smoothstep(w+.002,w-.002,d);
    float line=exp(-pow((d-w)*300.,2.))*(1.-e*e);
    vec4 c=mix(texture2D(tA,uv),texture2D(tB,uv),m);
    c.rgb+=line*vec3(.7,.85,1.)*3.;return c;}` },
  /* the slide becomes a sheet on a desk, the next one drops on top, the camera pushes in */
  stack: { dur: 2.6, sfx: 'paper', sfx2: 'thud', t2: .55, glsl: DESK_GLSL + `vec4 T(vec2 uv,float p){
    vec2 sp=(uv-.5)*vec2(1.7778,1.);
    float a=smoothstep(0.,.36,p),b=smoothstep(.64,1.,p);
    float pull=a*(1.-b);
    float zoom=1.+pull*1.55,tilt=pull*.62;
    float land=smoothstep(.3,.6,p);float le=land*land*(3.-2.*land);
    float bump=exp(-pow((p-.6)*30.,2.))*.012;
    vec2 P=deskHit(sp+vec2(0.,bump),zoom,tilt,vec2(0.,-.05*pull));
    vec3 col=deskCol(P);
    /* old sheets underneath */
    for(int i=0;i<4;i++){float fi=float(i);vec2 pp=(h22(vec2(fi,3.1))-.5)*vec2(.5,.3);float pa=(h21(vec2(fi,7.))-.5)*.5;
      col*=mix(1.,.45,(1.-sheetShadow(P,pp+vec2(.03,-.04),pa,1.,.06)));
      vec2 u2=sheetUV(P,pp,pa,1.);float m2=inSheet(u2);
      col=mix(col,paperEdge(u2,vec3(.06,.065,.075)*(.8+.2*fbm(u2*40.))),m2);}
    /* sheet A */
    vec2 aPos=vec2(-.1,.07)*a;float aAng=-.06*a;
    col*=mix(1.,.4,(1.-sheetShadow(P,aPos+vec2(.04,-.05),aAng,1.,.07))*a);
    vec2 ua=sheetUV(P,aPos,aAng,1.);float ma=inSheet(ua);
    col=mix(col,paperEdge(ua,texture2D(tA,clamp(ua,0.,1.)).rgb)*(1.-.15*pull),ma);
    /* sheet B falls in */
    if(p>.28){
      vec2 bPos=mix(vec2(2.2,1.5),vec2(0.),le);float bAng=mix(.6,0.,le);float hgt=1.-le;float bs=1.+hgt*.35;
      col*=mix(1.,.35,(1.-sheetShadow(P,bPos+vec2(.06,-.08)*(1.+hgt*4.),bAng,1.,.07+hgt*.2)));
      vec2 ub=sheetUV(P,bPos,bAng,bs);float mb=inSheet(ub);
      col=mix(col,paperEdge(ub,texture2D(tB,clamp(ub,0.,1.)).rgb),mb);}
    return vec4(col,1.);}` }
};
const transPasses = {};
function transPass(name) {
  if (!transPasses[name]) {
    const def = TRANSITIONS[name] || TRANSITIONS.fade;
    transPasses[name] = pass(`uniform sampler2D tA,tB;uniform float uP,uTime;uniform vec2 uRes;
${def.glsl}
void main(){gl_FragColor=T(vUv,uP);}`,
      { tA: { value: null }, tB: { value: null }, uP: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) } });
  }
  return transPasses[name];
}

/* ---------- audio (procedural) ---------- */
const AU = {
  ctx: null, on: true, amb: {},
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.master = c.createGain(); this.master.gain.value = .8;
    const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    const bus = (name, peak) => { const g = c.createGain(); g.gain.value = 0; g.connect(this.master); this.amb[name] = { g, peak }; return g; };
    // hum: mains hum + fan hiss
    const hum = bus('hum', .16);
    [[50, .5], [100, .28], [150, .08], [200, .04]].forEach(([f, a]) => { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = a; o.connect(g); g.connect(hum); o.start(); });
    const fan = this.loop(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = .5;
    const fg = c.createGain(); fg.gain.value = .35; fan.connect(bp); bp.connect(fg); fg.connect(hum);
    // air: soft low noise
    const air = bus('air', .3), an = this.loop(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    an.connect(lp); lp.connect(air);
    // tension: detuned saws, lowpassed
    const ten = bus('tension', .05), tl = c.createBiquadFilter(); tl.type = 'lowpass'; tl.frequency.value = 600; tl.connect(ten);
    [55, 55.4, 82.5].forEach(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(tl); o.start(); });
    // waves: low noise breathing with a slow LFO
    const wv = bus('waves', .5), wn = this.loop(), wl = c.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 520;
    const wg = c.createGain(); wg.gain.value = .55; const lfo = c.createOscillator(); lfo.frequency.value = .11; const lg = c.createGain(); lg.gain.value = .45;
    lfo.connect(lg); lg.connect(wg.gain); lfo.start(); wn.connect(wl); wl.connect(wg); wg.connect(wv);
    // rain: bright hiss + random droplets
    const rn = bus('rain', .3), rs = this.loop(), rh = c.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 1400;
    const rb = c.createBiquadFilter(); rb.type = 'peaking'; rb.frequency.value = 4500; rb.gain.value = 6; rs.connect(rh); rh.connect(rb); rb.connect(rn);
    this.rainBus = rn;
    // underwater: muffled rumble
    const un = bus('under', .55), us = this.loop(), ul = c.createBiquadFilter(); ul.type = 'lowpass'; ul.frequency.value = 220; us.connect(ul); ul.connect(un);
    const uo = c.createOscillator(); uo.frequency.value = 41; const ug = c.createGain(); ug.gain.value = .35; uo.connect(ug); ug.connect(un); uo.start();
    setInterval(() => { if (this.ctx && this.amb.rain.g.gain.value > .02 && Math.random() < .7) this.sfx('drop', .25 + Math.random() * .3); if (this.ctx && this.amb.under.g.gain.value > .05 && Math.random() < .35) this.sfx('bubble'); }, 140);
  },
  loop() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(0, Math.random() * 1.5); return s; },
  set(name, v, tc = .8) {
    if (!this.ctx) return; const a = this.amb[name]; if (!a) return;
    a.g.gain.setTargetAtTime(clamp(v) * a.peak, this.ctx.currentTime, tc);
  },
  mute() { this.on = !this.on; if (this.ctx) this.master.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .1); },
  env(node, t, a, peak, dec) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); node.connect(g); g.connect(this.master); return g; },
  sfx(name, vol = 1) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime;
    if (name === 'drop') { const o = c.createOscillator(); const f0 = 1100 + Math.random() * 900; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .35, t + .09); this.env(o, t, .002, .09 * vol, .12); o.start(t); o.stop(t + .2); }
    if (name === 'bubble') { const o = c.createOscillator(); const f0 = 260 + Math.random() * 300; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 3.2, t + .07); this.env(o, t, .004, .05 * vol, .08); o.start(t); o.stop(t + .15); }
    if (name === 'splash') { const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + .25); f.Q.value = .6; s.connect(f); this.env(f, t, .01, .28 * vol, .7); s.start(t, Math.random()); s.stop(t + 1); for (let i = 0; i < 5; i++) setTimeout(() => this.sfx('drop', .5), 80 + i * 70); }
    if (name === 'paper') { const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(1800, t); f.frequency.linearRampToValueAtTime(3800, t + .35); s.connect(f); this.env(f, t, .05, .16 * vol, .35); s.start(t, Math.random()); s.stop(t + .6); }
    if (name === 'thud') { const o = c.createOscillator(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .25); this.env(o, t, .004, .5 * vol, .32); o.start(t); o.stop(t + .5);
      const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; s.connect(f); this.env(f, t, .002, .18 * vol, .08); s.start(t, Math.random()); s.stop(t + .2); }
    if (name === 'tick') { const o = c.createOscillator(); o.frequency.value = 2100; this.env(o, t, .002, .025, .05); o.start(t); o.stop(t + .1); }
    if (name === 'click') { const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000; s.connect(f); this.env(f, t, .001, .12, .03); s.start(t, Math.random()); s.stop(t + .06); }
    if (name === 'whoosh' || name === 'rise') {
      const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      const d = name === 'rise' ? 2.2 : .9;
      f.frequency.setValueAtTime(name === 'rise' ? 200 : 400, t); f.frequency.exponentialRampToValueAtTime(name === 'rise' ? 4000 : 2400, t + d * .7);
      s.connect(f); this.env(f, t, d * .55, name === 'rise' ? .12 : .18, d * .5); s.start(t, Math.random()); s.stop(t + d + .2);
    }
    if (name === 'sub') { const o = c.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.4); this.env(o, t, .02, .45, 1.6); o.start(t); o.stop(t + 1.8); }
    if (name === 'shimmer') {
      [1760, 2349, 2637, 3520, 4186].forEach((f, i) => { const o = c.createOscillator(); o.frequency.value = f * (1 + (Math.random() - .5) * .004); this.env(o, t + i * .07, .02, .018, 2.4); o.start(t + i * .07); o.stop(t + 3); });
    }
  }
};

/* ---------- stage layout + quality ---------- */
const stageEl = $('#stage');
const view = { w: W, h: H, bw: W, bh: H, scale: 1 };
const Q = {
  q: 1, acc: 0, frames: 0, good: 0, warm: 2.5,
  tick(dt) {
    if ((this.warm -= dt) > 0) return;
    this.acc += dt; this.frames++;
    if (this.acc < 1) return;
    const fps = this.frames / this.acc; this.acc = 0; this.frames = 0;
    if (fps < 47 && this.q > .5) { this.q = Math.max(.5, this.q - .15); this.good = 0; layout(); }
    else if (fps > 58) { if (++this.good >= 4 && this.q < 1) { this.q = Math.min(1, this.q + .1); this.good = 0; layout(); } }
    else this.good = 0;
  }
};
let rtA, rtB, rtMix, bloomL = [];
function layout() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const w = Math.round(W * s), h = Math.round(H * s);
  Object.assign(stageEl.style, { width: w + 'px', height: h + 'px', left: Math.round((innerWidth - w) / 2) + 'px', top: Math.round((innerHeight - h) / 2) + 'px' });
  stageEl.style.setProperty('--s', s.toFixed(4));
  const pr = Math.min(devicePixelRatio || 1, 2) * Q.q;
  const bw = Math.min(3840, Math.round(w * pr)), bh = Math.min(2160, Math.round(h * pr));
  Object.assign(view, { w, h, bw, bh, scale: s });
  renderer.setPixelRatio(1); renderer.setSize(bw, bh, false);
  [rtA, rtB, rtMix].forEach(r => r && r.dispose());
  rtA = makeRT(bw, bh, true); rtB = makeRT(bw, bh, true); rtMix = makeRT(bw, bh);
  bloomL.forEach(l => { l.a.dispose(); l.b.dispose(); });
  bloomL = [2, 4, 8, 16].map(d => ({ a: makeRT(bw / d | 0, bh / d | 0), b: makeRT(bw / d | 0, bh / d | 0) }));
  compPass.u.uRes.value.set(bw, bh);
  Object.values(transPasses).forEach(p => p.u.uRes.value.set(bw, bh));
  deck.scenes.forEach(sc => sc.inst.resize && sc.inst.resize(bw, bh));
}

/* ---------- deck state ---------- */
const deck = { scenes: [], i: 0, trans: null, time: 0, dir: 1, started: false };
const mouse = new THREE.Vector2(), mouseT = new THREE.Vector2();
const ptr = { down: false, x: .5, y: .5, dragged: false, sx: 0 };
const ctx = { THREE, renderer, W, H, view, E, clamp, lerp, pass, makeRT, makeText, clearRT, COMMON, VS, audio: AU, fsCam, ptr, DESK_GLSL, scenes: () => deck.scenes, cur: () => deck.i };

function buildScenes() {
  deck.scenes = DECK.map((def, idx) => {
    const text = makeText();
    const thumb = document.createElement('canvas'); thumb.width = 384; thumb.height = 216;
    const inst = def.create({ ...ctx, text, index: idx }) || {};
    inst.init && inst.init();
    return { def, inst, text, thumb, beat: 0, t: 0, thumbAt: -9 };
  });
}
function mkState(sc, enter = 1, exit = 0) {
  const b = sc.beat, tb = sc.t, beats = sc.def.beats;
  const k = (bi, t0 = 0, t1 = 1, ease = E.inOut) => b > bi ? 1 : b < bi ? 0 : ease(clamp((tb - t0) / Math.max(1e-4, t1 - t0)));
  const p = beats.map((bt, i) => k(i, bt.delay || 0, (bt.delay || 0) + (bt.dur || 1), bt.ease || E.inOut));
  return {
    beat: b, t: tb, time: deck.time, dt: 0, dir: deck.dir, mouse, q: Q.q, enter, exit, p, k,
    at: bi => b >= bi,
    since: bi => b > bi ? 1e3 : b === bi ? tb : -1,
    view
  };
}
function renderScene(sc, target, st) {
  sc.inst.render ? sc.inst.render(target, st) : clearRT(target);
  if (sc.text.used) {
    sc.text.flush();
    overlayPass.u.tText.value = sc.text.tex;
    overlayPass.run(target);
  } else sc.text.flush();
}
function applyPost(dt, defs) {
  const target = { ...POST_DEFAULT, ...(defs || {}) };
  const a = 1 - Math.exp(-dt * 2.5);
  for (const key in POST_DEFAULT) post[key] = lerp(post[key], target[key], a);
}
function runPost(src) {
  brightPass.u.t.value = src.texture; brightPass.u.uTh.value = post.th;
  brightPass.u.uTexel.value.set(1 / view.bw, 1 / view.bh);
  brightPass.run(bloomL[0].a);
  bloomL.forEach((L, i) => {
    if (i > 0) { downPass.u.t.value = bloomL[i - 1].a.texture; downPass.u.uTexel.value.set(1 / bloomL[i - 1].a.width, 1 / bloomL[i - 1].a.height); downPass.run(L.a); }
    blurPass.u.t.value = L.a.texture; blurPass.u.uDir.value.set(1 / L.a.width, 0); blurPass.run(L.b);
    blurPass.u.t.value = L.b.texture; blurPass.u.uDir.value.set(0, 1 / L.a.height); blurPass.run(L.a);
  });
  const u = compPass.u;
  u.tHDR.value = src.texture;
  [u.tB0, u.tB1, u.tB2, u.tB3].forEach((x, i) => x.value = bloomL[i].a.texture);
  u.uBloom.value = post.bloom; u.uExposure.value = post.exposure; u.uGrain.value = post.grain; u.uVig.value = post.vig;
  u.uHal.value = post.hal; u.uSat.value = post.sat; u.uCon.value = post.con; u.uTime.value = deck.time;
  compPass.run(null);
}

/* ---------- navigation ---------- */
function cur() { return deck.scenes[deck.i]; }
function beatHook(sc) { sc.inst.beat && sc.inst.beat(sc.beat, deck.dir); }
function startTrans(to, name) {
  if (to < 0 || to >= deck.scenes.length) return;
  const from = deck.trans ? null : deck.i;
  if (deck.trans) finishTrans();
  const target = deck.scenes[to];
  target.beat = 0; target.t = 0; deck.dir = 1;
  target.inst.enter && target.inst.enter();
  const nm = name || target.def.enterWith || 'fade';
  const tdef = TRANSITIONS[nm] || TRANSITIONS.fade;
  deck.trans = { from: from ?? deck.i, to, name: nm, t: 0, dur: tdef.dur };
  AU.sfx(tdef.sfx || 'whoosh');
  if (tdef.sfx2) setTimeout(() => AU.sfx(tdef.sfx2), tdef.dur * (tdef.t2 || .5) * 1000 / SPEED);
  beatHook(target);
}
function finishTrans() {
  const tr = deck.trans; if (!tr) return;
  const f = tr.from >= 0 ? deck.scenes[tr.from] : null;
  if (f && f !== deck.scenes[tr.to]) f.inst.exit && f.inst.exit();
  deck.i = tr.to; deck.trans = null;
}
function next() {
  if (!deck.started) return start();
  if (deck.trans) { finishTrans(); return; }
  const s = cur();
  if (s.beat < s.def.beats.length - 1) { s.beat++; s.t = 0; deck.dir = 1; AU.sfx('tick'); beatHook(s); }
  else if (deck.i < deck.scenes.length - 1) startTrans(deck.i + 1);
}
function prev() {
  if (deck.trans) { finishTrans(); }
  const s = cur();
  if (s.beat > 0) { s.beat--; s.t = 999; deck.dir = -1; beatHook(s); }
  else if (deck.i > 0) { const p = deck.scenes[deck.i - 1]; deck.i--; p.beat = p.def.beats.length - 1; p.t = 999; deck.dir = -1; p.inst.enter && p.inst.enter(); beatHook(p); }
}
function jump(i) {
  if (i === deck.i && !deck.trans) { const s = cur(); s.beat = 0; s.t = 0; beatHook(s); return; }
  startTrans(i, 'fade');
}
function start() {
  if (deck.started) return;
  deck.started = true;
  AU.init();
  $('#start').classList.add('gone');
  deck.trans = { from: -1, to: 0, name: 'fade', t: 0, dur: 1.6 };
  const s = cur(); s.beat = 0; s.t = 0; s.inst.enter && s.inst.enter(); beatHook(s);
}

/* ---------- presenter UI ---------- */
const notesEl = $('#notes'), helpEl = $('#help'), gridEl = $('#grid'), hudEl = $('#hud');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toggle(el, show, disp = 'block') { el.style.display = (show ?? el.style.display !== disp) ? disp : 'none'; }
function renderNotes() {
  if (notesEl.style.display !== 'block') return;
  const s = cur(), n = s.def.notes || [];
  notesEl.innerHTML = `<small>${esc(s.def.title)} · beat ${s.beat + 1}/${s.def.beats.length}</small>${esc(n[s.beat] || '')}` +
    (n[s.beat + 1] ? `<div class="nx">Berikutnya: ${esc(n[s.beat + 1])}</div>` : '');
}
function renderGrid() {
  gridEl.innerHTML = '';
  deck.scenes.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'c' + (i === deck.i ? ' on' : '');
    d.appendChild(s.thumb);
    const p = document.createElement('p'); p.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i>${esc(s.def.title)}`;
    d.appendChild(p);
    d.onclick = () => { toggle(gridEl, false, 'grid'); jump(i); };
    gridEl.appendChild(d);
  });
}
addEventListener('keydown', e => {
  const k = e.key;
  if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'n' || k === 'N') { toggle(notesEl); renderNotes(); }
  else if (k === 'g' || k === 'G') { renderGrid(); toggle(gridEl, undefined, 'grid'); }
  else if (k === '?' || k === 'h' || k === 'H') toggle(helpEl);
  else if (k === 'f' || k === 'F') { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); } catch (_) { } }
  else if (k === 'm' || k === 'M') AU.mute();
  else if (k === 'a' || k === 'A') { deck.auto = !deck.auto; if (!deck.started) start(); }
  else if (k === 'Escape') { toggle(notesEl, false); toggle(helpEl, false); toggle(gridEl, false, 'grid'); }
  else if (/^[1-9]$/.test(k) && +k <= deck.scenes.length) jump(+k - 1);
});
stageEl.addEventListener('pointerdown', e => { const r = stageEl.getBoundingClientRect(); ptr.down = true; ptr.dragged = false; ptr.sx = e.clientX; ptr.x = clamp((e.clientX - r.left) / r.width); ptr.y = clamp((e.clientY - r.top) / r.height); });
addEventListener('pointerup', () => { ptr.down = false; });
stageEl.addEventListener('click', e => {
  if (!deck.started) return start();
  if (ptr.dragged) { ptr.dragged = false; return; }
  const r = stageEl.getBoundingClientRect();
  (e.clientX - r.left) < r.width * .22 ? prev() : next();
});
let idleT;
addEventListener('pointermove', e => {
  const r = stageEl.getBoundingClientRect();
  mouseT.set(clamp((e.clientX - r.left) / r.width) * 2 - 1, -(clamp((e.clientY - r.top) / r.height) * 2 - 1));
  if (ptr.down) { ptr.x = clamp((e.clientX - r.left) / r.width); ptr.y = clamp((e.clientY - r.top) / r.height); if (Math.abs(e.clientX - ptr.sx) > 6) ptr.dragged = true; }
  document.body.classList.remove('idle'); clearTimeout(idleT);
  idleT = setTimeout(() => document.body.classList.add('idle'), 2200);
});
addEventListener('resize', layout);

/* ---------- main loop ---------- */
let last = performance.now();
const SPEED = +(new URLSearchParams(location.search).get('speed')) || 1;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000) * SPEED; last = now;
  deck.time += dt;
  mouse.lerp(mouseT, 1 - Math.exp(-dt * 3));
  Q.tick(dt);
  const tr = deck.trans;
  let target = rtMix;
  if (tr) {
    tr.t += dt;
    const p = clamp(tr.t / tr.dur);
    const to = deck.scenes[tr.to], from = tr.from >= 0 ? deck.scenes[tr.from] : null;
    to.t += dt;
    const sTo = mkState(to, p, 0); sTo.dt = dt; to.inst.update && to.inst.update(sTo);
    if (from) {
      from.t += dt;
      const sF = mkState(from, 1, p); sF.dt = dt; from.inst.update && from.inst.update(sF);
      renderScene(from, rtA, sF);
    } else clearRT(rtA);
    renderScene(to, rtB, sTo);
    const tp = transPass(tr.name);
    tp.u.tA.value = rtA.texture; tp.u.tB.value = rtB.texture; tp.u.uP.value = p; tp.u.uTime.value = deck.time;
    tp.run(rtMix);
    applyPost(dt, { ...to.def.post, ...(to.inst.post || {}) });
    if (tr.t >= tr.dur) finishTrans();
  } else {
    const s = cur(); s.t += dt;
    if (deck.auto) { const bt = s.def.beats[s.beat]; if (s.t > (bt.delay || 0) + (bt.dur || 1) + (bt.hold ?? 2.6)) next(); }
    const st = mkState(s); st.dt = dt;
    s.inst.update && s.inst.update(st);
    renderScene(s, rtA, st);
    target = rtA;
    applyPost(dt, { ...s.def.post, ...(s.inst.post || {}) });
  }
  runPost(target);
  // thumbnail of the settled scene
  const s = cur();
  if (deck.started && !deck.trans && deck.time - s.thumbAt > 1.5) {
    s.thumbAt = deck.time;
    try { s.thumb.getContext('2d').drawImage(renderer.domElement, 0, 0, 384, 216); } catch (_) { }
  }
  const page = s.def.beats[s.beat] && s.def.beats[s.beat].page;
  const hudTxt = deck.started && s.def.hud !== false ? (page || String(s.beat + 1).padStart(2, '0')) : '';
  if (hudEl.textContent !== hudTxt) hudEl.textContent = hudTxt;
  renderNotes.last !== s.beat + ':' + deck.i && (renderNotes.last = s.beat + ':' + deck.i, renderNotes());
}

function boot() {
  buildScenes();
  layout();
  requestAnimationFrame(frame);
}
