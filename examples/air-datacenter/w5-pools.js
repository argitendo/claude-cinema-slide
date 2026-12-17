/* 5. One company, one year. The camera rises over a field of Olympic pools. */
DECK.push({
  id: 'pools', title: 'Setahun', enterWith: 'wash', hud: true,
  beats: [
    { dur: 3, delay: .3, page: '14' },
    { dur: 4.5, page: '15' },
    { dur: 5, page: '16' },
    { dur: 3, page: '17' }
  ],
  notes: [
    'Sekarang skala perusahaan. Google termasuk sedikit perusahaan besar yang melaporkan konsumsi airnya secara terbuka.',
    'Menurut laporan lingkungan 2026 mereka, konsumsi air Google tahun 2025 adalah 10,9 miliar galon. Kira-kira 41 miliar liter.',
    'Kalau dituang ke kolam renang olimpiade ukuran standar, 2.500 meter kubik, kira-kira 16.500 kolam. Ini ilustrasi, bukan lokasi nyata.',
    'Naik 34 persen dari 2024. Di sisi lain, lewat proyek-proyek air, mereka melaporkan mengembalikan sekitar 78 persen konsumsi air tawarnya.'
  ],
  post: { bloom: .5, exposure: 1.05, vig: .45, grain: .035, hal: .1, sat: 1.05, th: 1.2 },
  create(ctx) {
    const { THREE, W, H, E, text } = ctx;
    const u = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPitch: { value: .4 }, uYaw: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
    const P = ctx.pass(`
uniform float uTime,uPitch,uYaw;uniform vec3 uCam;uniform vec2 uMouse;
/* 16,512 pools: 129 x 128 cells, each 60 m x 35 m holding a 50 x 25 m pool */
const float CX=60.,CZ=35.,NX=129.,NZ=128.;
vec3 skyc(vec3 rd){
 float y=max(rd.y,0.);
 vec3 c=mix(vec3(.62,.32,.2),vec3(.12,.13,.26),pow(y,.45));
 c=mix(c,vec3(.015,.025,.07),smoothstep(.2,.8,y));
 vec3 sd=normalize(vec3(-.6,.06,.8));
 float s=max(dot(rd,sd),0.);
 c+=vec3(1.5,.8,.45)*pow(s,8.)*.6+vec3(4.,2.4,1.4)*pow(s,400.);
 return c;}
void main(){
 vec2 sp=(vUv-.5)*vec2(1.7778,1.);
 float yaw=uYaw+uMouse.x*.03,pit=uPitch+uMouse.y*.02;
 vec3 fw=normalize(vec3(sin(yaw)*cos(pit),-sin(pit),cos(yaw)*cos(pit)));
 vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));vec3 up=cross(fw,rt);
 vec3 rd=normalize(fw*1.5+rt*sp.x+up*sp.y);
 vec3 ro=uCam;
 vec3 col=skyc(rd);
 if(rd.y<-.0005){
  float t=-ro.y/rd.y;vec3 hp=ro+rd*t;
  float pw=t*.0012+.02;               /* pixel footprint in metres, for filtering */
  vec2 f=vec2(hp.x/CX+NX*.5,hp.z/CZ+NZ*.5);
  float inField=step(0.,f.x)*step(f.x,NX)*step(0.,f.y)*step(f.y,NZ);
  vec2 lc=(fract(f)-.5)*vec2(CX,CZ);
  float pool=smoothstep(pw,-pw,max(abs(lc.x)-25.,abs(lc.y)-12.5))*inField;
  vec3 ground=mix(vec3(.05,.045,.04),vec3(.02,.02,.025),fbm(hp.xz*.002));
  vec3 deck=vec3(.13,.13,.145)*(.9+.1*h21(floor(f)));
  vec3 land=mix(ground,deck,inField);
  /* water: tinted, fresnel sky reflection, lanes, ripples */
  vec3 rf=reflect(rd,normalize(vec3((fbm(hp.xz*.4+uTime*.3)-.5)*.06,1.,(fbm(hp.xz*.4+7.-uTime*.25)-.5)*.06)));
  float fr=.04+.96*pow(1.-max(-rd.y,0.),5.);
  vec3 wat=vec3(.0,.16,.22)+vec3(.0,.3,.36)*(.55+.45*smoothstep(-12.5,12.5,lc.y))*.5;
  float lanes=smoothstep(.35+pw*.2,.0,abs(fract(lc.y/3.125)-.5)*3.125)*step(abs(lc.x),23.);
  wat=mix(wat,vec3(.01,.04,.08),lanes*.6*smoothstep(400.,40.,t));
  wat=mix(wat,skyc(rf)*.8,fr*.85);
  vec3 g=mix(land,wat,pool);
  /* sparse lights between pools */
  vec2 lg=fract(f+.5)-.5;float lamp=exp(-dot(lg*vec2(CX,CZ),lg*vec2(CX,CZ))/(1.+pw*pw*4.))*inField*step(.6,h21(floor(f+.5)));
  g+=vec3(1.,.75,.45)*lamp*1.4*smoothstep(3000.,200.,t);
  /* atmosphere */
  float fog=1.-exp(-t*.000035);
  col=mix(g,skyc(normalize(vec3(rd.x,.02,rd.z)))*.6,fog);
 }
 gl_FragColor=vec4(col,1.);
}`, u);
    const lerp = ctx.lerp;
    return {
      enter() { ctx.audio.set('hum', 0, 1.5); ctx.audio.set('air', .5, 1.5); ctx.audio.set('tension', 0, 1); },
      beat(b, dir) { if (dir < 0) return; if (b === 1) ctx.audio.sfx('rise'); if (b === 2) { ctx.audio.sfx('sub'); ctx.audio.set('tension', .45, 3); } if (b === 3) ctx.audio.sfx('shimmer'); },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const a = s.k(1, 0, 4.5, E.inOut), b = s.k(2, 0, 5, E.inOut);
        const h = lerp(lerp(9, 260, a), 5200, b);
        const z1 = -2500, z2 = -4570;
        const cz = lerp(lerp(-2240 - 40, z1, a), z2, b) + s.time * 1.5;
        u.uCam.value.set(lerp(-6, 0, a), h, cz);
        u.uPitch.value = lerp(lerp(.32, .55, a), .85, b);
        u.uYaw.value = lerp(.12, 0, a) + Math.sin(s.time * .05) * .02;
        text.clear();
        const A = s.k(0, .4, 2.2, E.out);
        if (A > 0) text.show('Satu kolam renang olimpiade.', { x: 120, y: 190, size: 62, font: 'serif', style: 'rise', stagger: .08, out: s.k(1, 0, .6, E.inOut) }, A);
        if (A > 0) text.show('2.500 m³ · 50 × 25 × 2 m', { x: 122, y: 245, size: 22, font: 'mono', color: '#c9b39d', style: 'fade', by: 'line', out: s.k(1, 0, .6, E.inOut) }, A);
        const B = s.k(1, .8, 2.6, E.out);
        if (B > 0) {
          text.show('Konsumsi air Google, 2025:', { x: 120, y: 160, size: 44, font: 'sans', color: '#e9dccd', style: 'rise', stagger: .08 }, B);
          text.show('10,9 miliar galon', { x: 116, y: 270, size: 112, font: 'serif', style: 'blur', by: 'word', stagger: .15 }, s.k(1, 1.4, 3.2, E.out));
          text.show('≈ 41 miliar liter', { x: 122, y: 340, size: 40, font: 'serif', italic: true, color: '#ffd2ae', style: 'rise' }, s.k(1, 2.4, 4, E.out));
        }
        const C = s.k(2, 2.4, 4.4, E.out);
        if (C > 0) {
          text.show('≈ 16.500 kolam.', { x: 1800, y: 900, size: 96, font: 'serif', align: 'right', style: 'rise', stagger: .1 }, C);
          text.show('ilustrasi · 41 miliar L ÷ 2,5 juta L per kolam', { x: 1800, y: 950, size: 20, font: 'mono', color: '#b2a495', align: 'right', style: 'fade', by: 'line' }, C);
        }
        const D = s.k(3, .2, 2, E.out);
        if (D > 0) {
          text.show('Naik 34% dari 2024.', { x: 1800, y: 640, size: 56, font: 'serif', align: 'right', color: '#ffc49c', style: 'rise', stagger: .1 }, D);
          text.show('Lewat proyek air, Google melaporkan mengembalikan', { x: 1800, y: 710, size: 30, font: 'sans', align: 'right', color: '#d8dde4', style: 'fade', by: 'line' }, s.k(3, .9, 2.4, E.out));
          text.show('±7,7 miliar galon, sekitar 78% konsumsi air tawarnya.', { x: 1800, y: 752, size: 30, font: 'sans', align: 'right', color: '#d8dde4', style: 'fade', by: 'line' }, s.k(3, 1.1, 2.6, E.out));
        }
        if (B > 0) text.show('Sumber: Google 2026 Environmental Report (data 2025)', { x: 122, y: 1030, size: 19, font: 'mono', color: '#8d96a3', style: 'fade', by: 'line' }, B);
      },
      render(target) { P.run(target); }
    };
  }
});
