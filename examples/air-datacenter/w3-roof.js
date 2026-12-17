/* 3. Dawn over a data center. Rooftop cooling towers breathe out vapour. */
DECK.push({
  id: 'roof', title: 'Menguapkan air', enterWith: 'steam', hud: true,
  beats: [
    { dur: 3.2, delay: .3, page: '07' },
    { dur: 3.6, page: '08' },
    { dur: 2.6, page: '09' },
    { dur: 3, page: '10' }
  ],
  notes: [
    'Salah satu cara paling umum membuang panas di data center: menguapkan air di menara pendingin.',
    'Kenapa air? Karena pendinginan evaporatif butuh energi lebih sedikit dibanding pendinginan udara.',
    'Tapi harganya: air yang dipakai jauh lebih banyak. Ini trade-off, dan operator memilih sesuai kondisi lokal, ada yang pakai pendinginan udara di daerah yang kekurangan air.',
    'Air yang menguap ini tidak kembali ke sumber lokalnya. Itu yang dimaksud dengan konsumsi air.'
  ],
  post: { bloom: .55, exposure: 1.05, vig: .45, grain: .04, hal: .12, sat: 1.05, con: 1.04, th: 1.1 },
  create(ctx) {
    const { THREE, W, H, E, text } = ctx;
    const u = { uTime: { value: 0 }, uZoom: { value: 1 }, uCen: { value: new THREE.Vector2() }, uSteam: { value: 1 }, uSun: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
    const P = ctx.pass(`
uniform float uTime,uZoom,uSteam,uSun;uniform vec2 uCen,uMouse;
float ASP=1.7778;
/* building + rooftop units, world units: x in [-1.78,1.78], y in [-1,1] */
const float GROUND=-.52;const float ROOF=-.2;
float unitX(int i){return -1.02+float(i)*.34;}
vec3 sky(vec2 p){
 float t=clamp(p.y*.5+.5,0.,1.);
 vec3 top=vec3(.008,.014,.035),mid=vec3(.06,.065,.12),low=vec3(.95,.42,.2);
 vec3 c=mix(low,mid,smoothstep(.2,.48,t));c=mix(c,top,smoothstep(.4,1.,t));
 c*=.5+.5*uSun;
 vec2 sp=p-vec2(-1.15,GROUND+.1+uSun*.08);
 c+=vec3(1.4,.75,.4)*exp(-length(sp)*3.)*(.5+uSun)+vec3(3.,1.8,1.)*exp(-length(sp)*28.)*uSun;
 return c;}
float hills(float x){return GROUND+.06+.05*fbm(vec2(x*1.4,1.3))+.03*sin(x*2.1);}
void main(){
 vec2 sp=(vUv-.5)*vec2(ASP,1.);
 vec2 p=sp/uZoom+uCen+uMouse*vec2(.02,.012)/uZoom;
 vec3 col=sky(p);
 /* distant hills */
 float hy=hills(p.x+uMouse.x*.02);
 col=mix(col,vec3(.05,.05,.08)+vec3(.2,.1,.06)*uSun*.3,smoothstep(hy+.002,hy-.002,p.y));
 /* ground */
 if(p.y<GROUND){col=vec3(.012,.013,.02)+vec3(.05,.035,.03)*uSun*smoothstep(GROUND-.4,GROUND,p.y);
  vec2 gl=p*vec2(30.,90.);float l=step(.993,h21(floor(gl)))*smoothstep(GROUND-.25,GROUND,p.y);col+=l*vec3(1.,.7,.35)*.8;}
 /* building */
 float bx=step(-1.3,p.x)*step(p.x,1.25);
 if(bx>.5&&p.y<ROOF&&p.y>GROUND){
  vec3 b=vec3(.05,.055,.07);
  b*=.8+.25*step(.5,fract(p.x*14.));
  b+=vec3(.02,.025,.04)*smoothstep(GROUND,ROOF,p.y);
  float band=smoothstep(.006,0.,abs(p.y-(ROOF-.07)));b+=band*vec3(.15,.4,.9)*.6;
  vec2 lp=vec2(fract(p.x*3.)-.5,p.y-(GROUND+.035));
  b+=vec3(1.,.75,.4)*exp(-dot(lp,lp)*9000.)*2.;
  b+=vec3(.9,.6,.3)*uSun*.06*smoothstep(-1.3,.2,-p.x);
  col=b;}
 /* rooftop cooling units with fan stacks */
 for(int i=0;i<7;i++){
  float ux=unitX(i);
  vec2 q=p-vec2(ux,ROOF);
  float box=step(abs(q.x),.12)*step(0.,q.y)*step(q.y,.085);
  float stack=step(abs(q.x),.075)*step(.085,q.y)*step(q.y,.12);
  if(box+stack>.5){
   vec3 c=vec3(.1,.105,.12);
   c*=.7+.5*smoothstep(.12,-.12,q.x);
   c+=step(.5,fract(q.y*140.))*.015*box;
   c+=vec3(.9,.55,.3)*uSun*.12*smoothstep(.0,-.12,q.x);
   c+=stack*smoothstep(.115,.12,q.y)*vec3(.4,.4,.45)*.5;
   col=c;}
 }
 /* vapour plumes, lit by the low sun */
 vec3 acc=vec3(0.);float A=0.;
 for(int i=0;i<7;i++){
  float ux=unitX(i);
  vec2 q=p-vec2(ux,ROOF+.12);
  if(q.y<-.01)continue;
  float hgt=q.y;
  float drift=hgt*hgt*.55+hgt*.12;
  float spread=.07+hgt*.45;
  float qx=(q.x-drift)/spread;
  float env=smoothstep(1.25,.1,abs(qx))*smoothstep(-.01,.06,hgt)*smoothstep(1.,.3,hgt);
  float n=fbm(vec2(qx*1.3+float(i)*3.1,hgt*3.2-uTime*.42)+fbm(vec2(qx,hgt*2.-uTime*.2))*.8);
  float d=clamp((n-.32)*2.4,0.,1.)*env*uSteam*(.8+.2*sin(float(i)*1.7));
  float lit=clamp(.5-qx*.35+(n-.5)*1.2,0.,1.);
  vec3 sc=mix(vec3(.05,.06,.1),vec3(.95,.62,.45)*(.35+.65*uSun),lit*lit);
  acc+=sc*d*(1.-A);A+=d*(1.-A);
 }
 col=mix(col,acc/max(A,.001),A*.85);
 gl_FragColor=vec4(col,1.);
}`, u);
    return {
      enter() { ctx.audio.set('tension', 0, 1.5); ctx.audio.set('hum', .35, 2); ctx.audio.set('air', .7, 2); },
      beat(b, dir) { if (dir < 0) return; if (b >= 1) ctx.audio.sfx('whoosh'); },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const pull = E.inOut(Math.min(1, s.k(0, 0, 3.4, E.lin) * .35 + s.k(1, 0, 3.6, E.lin) * .65));
        u.uZoom.value = 3.6 - pull * 2.65 + Math.sin(s.time * .08) * .01;
        u.uCen.value.set(-.34 * (1 - pull) + .05 * pull, (-.02) * (1 - pull) + .1 * pull);
        u.uSun.value = .25 + .75 * s.k(1, 0, 6, E.inOut) + s.time * .0;
        text.clear();
        const a = s.k(0, .5, 2.4, E.out);
        const o0 = s.k(1, 0, .5, E.inOut), o1 = s.k(2, 0, .5, E.inOut);
        if (a > 0) text.show('Salah satu cara membuang panas:\nmenguapkan air.', { x: 120, y: 200, size: 62, font: 'serif', style: 'rise', stagger: .05, lineHeight: 1.12, out: o0 }, a);
        const b = s.k(1, .8, 2.4, E.out), c = s.k(2, .2, 1.6, E.out);
        if (b > 0) text.show('Lebih hemat listrik.', { x: 120, y: 190, size: 76, font: 'serif', style: 'rise', stagger: .1, out: s.k(3, 0, .5) }, b);
        if (c > 0) text.show('Lebih boros air.', { x: 120, y: 290, size: 76, font: 'serif', italic: true, color: '#ffc49c', style: 'rise', stagger: .1, out: s.k(3, 0, .5) }, c);
        if (b > 0) text.show('Pendinginan evaporatif: energi lebih sedikit, air jauh lebih banyak. Sumber: Equinix', { x: 120, y: 1010, size: 20, font: 'mono', color: '#9aa7b6', style: 'fade', by: 'line', out: s.k(3, 0, .5) }, b);
        const d = s.k(3, .3, 2.2, E.out);
        if (d > 0) text.show('Airnya menguap ke udara.', { x: 120, y: 200, size: 76, font: 'serif', style: 'blur', stagger: .12 }, d);
      },
      render(target) { P.run(target); }
    };
  }
});
