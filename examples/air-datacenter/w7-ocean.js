/* 7. The vapour rises, becomes cloud, falls as rain on the sea; the camera dives into light shafts below. */
DECK.push({
  id: 'ocean', title: 'Sembilan hari', enterWith: 'steam', hud: true,
  beats: [
    { dur: 3.4, delay: .2, page: '23' },
    { dur: 3.6, page: '24' },
    { dur: 3.2, page: '25' },
    { dur: 4.2, page: '26' }
  ],
  notes: [
    'Uap dari menara pendingin tidak hilang. Ia naik ke atmosfer, sama seperti uap dari laut.',
    'Rata-rata, molekul air bertahan sekitar sembilan hari di atmosfer. Ini rata-rata global, bukan angka khusus data center.',
    'Lalu turun lagi sebagai hujan atau salju.',
    'Belum tentu di tempat yang sama, belum tentu di sungai yang sama tempat ia diambil. Itu sebabnya lokasi pengambilan air jadi penting.'
  ],
  post: { bloom: .6, exposure: 1.05, vig: .45, grain: .04, hal: .1, sat: 1.05, th: 1 },
  create(ctx) {
    const { THREE, W, H, E, clamp, lerp, text } = ctx;
    const u = {
      uTime: { value: 0 }, uCamY: { value: 2.2 }, uPitch: { value: 0 }, uYaw: { value: 0 },
      uCloud: { value: 0 }, uRain: { value: 0 }, uVapor: { value: 0 }, uMouse: { value: new THREE.Vector2() }
    };
    const P = ctx.pass(`
uniform float uTime,uCamY,uPitch,uYaw,uCloud,uRain,uVapor;uniform vec2 uMouse;
const vec3 SUN=vec3(0.28,0.1,0.955);
float waveL(vec2 p,float t){
 return (sin(dot(p,vec2(.8,.6))*.32+t*.9)*.55+sin(dot(p,vec2(-.6,.8))*.47+t*1.1)*.35
        +sin(dot(p,vec2(.25,.97))*.9+t*1.7)*.16+sin(dot(p,vec2(.9,-.4))*1.6+t*2.3)*.07)*.55;}
float waveH(vec2 p,float t){return waveL(p,t)+(fbm(p*.55+vec2(t*.12,t*.08))-.5)*.32+(vnoise(p*2.7-t*.6)-.5)*.05;}
vec3 sky(vec3 rd){
 float y=max(rd.y,0.);
 vec3 c=mix(vec3(.62,.3,.19),vec3(.1,.09,.19),pow(y,.5));
 c=mix(c,vec3(.012,.018,.05),smoothstep(.1,.6,y));
 float s=max(dot(rd,normalize(SUN)),0.);
 c+=vec3(1.2,.6,.3)*pow(s,8.)*.3+vec3(4.,2.4,1.4)*pow(s,700.);
 c=mix(c,vec3(.09,.1,.13)*(.6+.4*y),uRain*.75);
 /* cloud deck */
 if(rd.y>.02){
  float t=40./rd.y;vec2 cp=rd.xz*t*.012+vec2(uTime*.01,uTime*.006);
  float n=fbm(cp)*.75+fbm(cp*3.1)*.25;
  float dens=smoothstep(.62-uCloud*.3-uRain*.1,.9-uCloud*.25,n)*smoothstep(.02,.2,rd.y);
  float lit=smoothstep(.35,.75,fbm(cp+vec2(.05,.02)));
  vec3 cc=mix(vec3(.1,.08,.13),vec3(.62,.38,.28),lit*(1.-uRain));
  cc=mix(cc,vec3(.07,.075,.09),uRain*.8);
  c=mix(c,cc,dens);
 }
 return c;}
vec3 caust(vec2 p,float t){
 float a=0.;
 for(int i=0;i<3;i++){float fi=float(i);vec2 q=p*(1.+fi*.7)+vec2(t*(.2+fi*.07),-t*.15);
  a+=pow(1.-abs(sin((fbm(q)+fbm(q*1.7+3.))*6.2831)),3.);}
 return vec3(.45,.75,.8)*a*.22;}
vec3 underwater(vec3 ro,vec3 rd){
 vec3 col=mix(vec3(.0,.006,.016),vec3(.0,.06,.1),smoothstep(-.7,.7,rd.y));
 if(rd.y>0.){
  float t=(0.-ro.y)/rd.y;vec2 sp=(ro+rd*t).xz;
  float win=smoothstep(.6,.74,rd.y);
  vec2 w=sp+vec2(sin(sp.y*.6+uTime*1.3),cos(sp.x*.5+uTime*1.1))*.4;
  vec3 surf=mix(vec3(.01,.08,.11),sky(normalize(vec3(rd.x,rd.y*1.3,rd.z)))*.7+caust(w*.35,uTime),win);
  surf+=vec3(.35,.55,.6)*pow(win,3.)*(.4+.6*fbm(w*.5+uTime*.2));
  col=mix(col,surf,exp(-t*.03));
 }
 /* light shafts fanning down from the surface */
 float a=rd.x/(rd.y+1.25)+uYaw*.3;
 float sh=fbm(vec2(a*4.+uTime*.04,uTime*.07))*.7+fbm(vec2(a*11.-uTime*.03,7.))*.3;
 float shafts=smoothstep(.42,.82,sh)*smoothstep(-.35,.85,rd.y);
 col+=vec3(.3,.62,.66)*shafts*.75*(.6+.4*sin(uTime*.7+a*3.));
 return col;}
void main(){
 vec2 sp=(vUv-.5)*vec2(1.7778,1.);
 float yaw=uYaw+uMouse.x*.04,pit=uPitch+uMouse.y*.025;
 vec3 fw=normalize(vec3(sin(yaw)*cos(pit),sin(pit),cos(yaw)*cos(pit)));
 vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));vec3 up=cross(fw,rt);
 vec3 rd=normalize(fw*1.45+rt*sp.x+up*sp.y);
 vec3 ro=vec3(0.,uCamY,uTime*.9);
 vec3 col;
 if(uCamY>0.){
  col=sky(rd);
  float t=.2;bool hit=false;vec3 p;
  for(int i=0;i<70;i++){p=ro+rd*t;float d=p.y-waveL(p.xz,uTime);if(d<.004*t){hit=true;break;}t+=max(d*.65,.01*t+.01);if(t>260.)break;}
  if(hit||rd.y<0.){
   if(!hit){t=-ro.y/rd.y;p=ro+rd*t;}
   vec2 e=vec2(.06+t*.002,0.);
   float h0=waveH(p.xz,uTime);
   vec3 n=normalize(vec3(h0-waveH(p.xz+e.xy,uTime),e.x,h0-waveH(p.xz+e.yx,uTime)));
   /* rain rings on the surface */
   if(uRain>.01){vec2 rq=p.xz*1.4;vec2 id=floor(rq);vec2 f=fract(rq)-.5;float ph=fract(uTime*1.3+h21(id)*7.);
     float ring=exp(-pow((length(f)-ph*.45)*40.,2.))*(1.-ph)*step(.35,h21(id+2.));n=normalize(n+vec3(f.x,0.,f.y)*ring*uRain*1.2);}
   float fres=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);
   vec3 refl=sky(reflect(rd,n));
   vec3 deep=vec3(.0,.03,.045)+vec3(.0,.12,.11)*clamp(h0+.4,0.,1.)*.6;
   col=mix(deep,refl,fres);
   col+=vec3(4.,2.6,1.6)*pow(max(dot(reflect(rd,n),normalize(SUN)),0.),220.)*(1.-uRain*.8);
   float foam=smoothstep(.32,.5,h0+(fbm(p.xz*1.3+uTime*.3)-.5)*.3);
   col=mix(col,vec3(.6,.55,.55)*(1.-uRain*.5),foam*.35);
   float fog=1.-exp(-t*.012);
   col=mix(col,sky(normalize(vec3(rd.x,.03,rd.z))),fog);
  }
  /* vapour lifting off the water */
  vec2 vq=vec2(sp.x*2.2,sp.y*1.5-uTime*.22);
  float wv=fbm(vq+fbm(vq*1.6+uTime*.05)*.7);
  float lift=smoothstep(.5,.78,wv)*smoothstep(.55,-.35,sp.y)*uVapor;
  col=mix(col,vec3(.5,.44,.43),lift*.38);
  /* rain streaks */
  vec2 rq=vec2(vUv.x*160.+vUv.y*18.,vUv.y*5.+uTime*8.);vec2 rid=floor(rq);
  float streak=step(.84,h21(rid))*smoothstep(.45,0.,abs(fract(rq.x)-.5)*5.)*smoothstep(0.,1.,fract(rq.y))*smoothstep(1.,.55,fract(rq.y));
  col+=vec3(.6,.65,.75)*streak*uRain*.32;
 } else {
  col=underwater(ro,rd);
  /* drifting particles and rising bubbles */
  for(int L=0;L<2;L++){float fl=float(L);vec2 g=vUv*vec2(70.,40.)*(1.+fl*.6)+vec2(uTime*.2,-uTime*(.15+fl*.5));
   vec2 id=floor(g),f=fract(g)-.5;float r=h21(id+fl*9.);
   if(r>.86){vec2 o=(h22(id)-.5)*.6;float d=length(f-o);col+=vec3(.5,.75,.8)*smoothstep(.12,.0,d)*(L==1?.5:.25);}}
  float depth=clamp(-uCamY/4.,0.,1.);
  col*=1.-.35*depth*(1.-smoothstep(-.2,.6,rd.y));
 }
 /* splash at the waterline */
 float wl=exp(-uCamY*uCamY*10.);
 if(wl>.01){vec2 g=vUv*vec2(40.,22.)+vec2(0.,-uTime*3.);vec2 id=floor(g),f=fract(g)-.5;
  float b=step(.55,h21(id))*smoothstep(.3,.18,length(f))*smoothstep(.1,.18,length(f));
  col=mix(col,vec3(.7,.85,.9),wl*.35)+b*wl*.8;}
 gl_FragColor=vec4(col,1.);
}`, u);
    let crossed = false;
    return {
      enter() { crossed = false; ctx.audio.set('hum', 0, 1.5); ctx.audio.set('tension', 0, 1); ctx.audio.set('air', .3, 2); ctx.audio.set('waves', .8, 2); ctx.audio.set('rain', 0, 1); ctx.audio.set('under', 0, 1); },
      exit() { ctx.audio.set('waves', 0, 1); ctx.audio.set('rain', 0, 1); ctx.audio.set('under', 0, 1.5); ctx.audio.set('air', 0, 1); },
      beat(b, dir) {
        if (dir < 0) { if (b < 3) { crossed = false; ctx.audio.set('under', 0, .5); ctx.audio.set('waves', .8, .5); } return; }
        if (b === 1) ctx.audio.sfx('shimmer');
        if (b === 2) { ctx.audio.set('rain', 1, 1.5); ctx.audio.set('waves', .5, 2); }
      },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const a = s.k(0, 0, 3.4, E.inOut), b = s.k(1, 0, 3.6, E.inOut), c = s.k(2, 0, 3.2, E.inOut), d = s.k(3, 0, 4, E.inOut);
        u.uVapor.value = a * (1 - c);
        u.uCloud.value = b;
        u.uRain.value = c * (1 - d * .7);
        const dive = d;
        u.uCamY.value = lerp(lerp(lerp(2.4, 2.2, a), 1.6, c), -3.2, E.inOut(clamp(dive * 1.15)));
        u.uPitch.value = lerp(lerp(lerp(-.06, -.02, a), .42, b) - c * .55, .5, E.inOut(clamp((dive - .35) / .65)));
        u.uYaw.value = Math.sin(s.time * .05) * .06;
        if (u.uCamY.value < 0 && !crossed && s.dir > 0 && s.beat === 3) {
          crossed = true; ctx.audio.sfx('splash'); ctx.audio.set('under', 1, .4); ctx.audio.set('rain', 0, .3); ctx.audio.set('waves', 0, .3); ctx.audio.set('air', 0, .3);
        }
        if (s.beat === 3 && s.dir < 0 && s.t > 100) { crossed = true; ctx.audio.set('under', 1, .4); ctx.audio.set('waves', 0, .3); ctx.audio.set('rain', 0, .3); }
        text.clear();
        const t0 = s.k(0, .5, 2.2, E.out), t1 = s.k(1, .3, 2, E.out), t2 = s.k(2, .5, 2.2, E.out), t3 = s.k(3, 1.6, 3.6, E.out);
        if (t0 > 0) text.show('Uap itu naik.', { x: W / 2, y: 840, size: 84, font: 'serif', align: 'center', style: 'blur', stagger: .15, out: s.k(1, 0, .6) }, t0);
        if (t1 > 0) {
          text.show('Rata-rata, air bertahan', { x: W / 2, y: 760, size: 52, font: 'serif', align: 'center', style: 'rise', out: s.k(2, 0, .6) }, t1);
          text.show('±9 hari di udara.', { x: W / 2, y: 880, size: 110, font: 'serif', align: 'center', style: 'blur', by: 'word', stagger: .15, out: s.k(2, 0, .6) }, s.k(1, .8, 2.6, E.out));
          text.show('waktu tinggal rata-rata air di atmosfer · NOAA; UC Berkeley', { x: W / 2, y: 1030, size: 19, font: 'mono', color: '#c0c6d0', align: 'center', style: 'fade', by: 'line', out: s.k(2, 0, .6) }, t1);
        }
        if (t2 > 0) text.show('Lalu turun lagi.', { x: W / 2, y: 840, size: 84, font: 'serif', align: 'center', style: 'rise', stagger: .12, out: s.k(3, 0, .8) }, t2);
        if (t3 > 0) text.show('Belum tentu di tempat yang sama.', { x: W / 2, y: 840, size: 72, font: 'serif', italic: true, align: 'center', color: '#d8f4f6', style: 'blur', stagger: .08 }, t3);
      },
      render(target) { P.run(target); }
    };
  }
});
