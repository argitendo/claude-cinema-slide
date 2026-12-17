/* 6. The Dalles, Oregon. A tank holding the whole city's water; Google's share rises inside it. */
DECK.push({
  id: 'town', title: 'The Dalles', enterWith: 'stack', hud: true,
  beats: [
    { dur: 3, delay: .3, page: '18' },
    { dur: 2.4, page: '19' },
    { dur: 2.4, page: '20' },
    { dur: 2.8, page: '21' },
    { dur: 2.6, page: '22' }
  ],
  notes: [
    'Angka global bisa terasa abstrak. Jadi lihat satu kota: The Dalles, Oregon, di tepi Sungai Columbia. Di sini Google membangun data center pertamanya pada 2006.',
    'Tahun 2012, Google memakai 12 persen pasokan air kota ini. Sumber: OPB.',
    'Tahun 2024, sekitar sepertiga air kota mengalir ke tiga lokasi data center Google.',
    'Tahun 2025, lebih dari 550 juta galon, lebih dari 40 persen seluruh air yang dipakai di kota itu. Angka ini terungkap dari catatan kota yang dibuka setelah The Oregonian menggugat.',
    'Ini intinya: total air data center bisa terlihat kecil dibanding pemakaian air nasional. Tapi dampaknya terasa di tempat airnya diambil.'
  ],
  post: { bloom: .5, exposure: 1.05, vig: .45, grain: .04, hal: .1, th: 1.15 },
  create(ctx) {
    const { THREE, W, H, E, text, lerp } = ctx;
    const u = { uTime: { value: 0 }, uFill: { value: 0 }, uShare: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
    const P = ctx.pass(`
uniform float uTime,uFill,uShare;uniform vec2 uMouse;
vec3 gorge(vec2 px){
 vec2 uv=px/vec2(1920.,1080.);
 vec3 c=mix(vec3(.55,.3,.32),vec3(.08,.08,.18),smoothstep(.62,.0,uv.y));
 c=mix(c,vec3(.02,.03,.07),smoothstep(.35,.0,uv.y));
 c+=vec3(1.,.55,.35)*exp(-pow((uv.y-.6)*9.,2.))*.25;
 float x=px.x+uMouse.x*-12.;
 float r1=620.-90.*fbm(vec2(x*.002,1.))-40.*sin(x*.003);
 float r2=700.-70.*fbm(vec2(x*.003+4.,2.))+20.*sin(x*.005);
 if(px.y>r1)c=mix(c,vec3(.09,.07,.1),.9);
 if(px.y>r2)c=vec3(.035,.03,.045);
 float riv=smoothstep(745.,752.,px.y)*smoothstep(860.,852.,px.y);
 vec3 rc=vec3(.25,.16,.22)*(.6+.4*fbm(vec2(px.x*.01,px.y*.2+uTime*.3)));
 rc+=vec3(1.,.6,.4)*.12*step(.55,fbm(vec2(px.x*.02,px.y*.5-uTime*.2)));
 c=mix(c,rc,riv);
 if(px.y>860.)c=vec3(.015,.014,.02);
 /* town lights along the bank */
 vec2 tl=vec2(px.x/9.,(px.y-735.)/5.);
 c+=vec3(1.,.72,.4)*step(.94,h21(floor(tl)))*step(abs(px.y-735.),8.)*.9;
 return c;}
void main(){
 vec2 px=vec2(vUv.x*1920.,(1.-vUv.y)*1080.);
 vec3 col=gorge(px);
 float cx=640.+uMouse.x*8.,bot=920.,top=230.,hw=250.,ry=46.;
 float dx=(px.x-cx)/hw;
 float hgt=bot-top;
 float lvl=bot-uFill*.9*hgt,sh=bot-uShare*.9*hgt;
 bool body=abs(dx)<1.&&px.y>top&&px.y<bot+ry*sqrt(max(0.,1.-dx*dx));
 float yb=bot+ry*sqrt(max(0.,1.-dx*dx));
 if(abs(dx)<1.){
  float topE=top+ry*sqrt(max(0.,1.-dx*dx)),topEb=top-ry*sqrt(max(0.,1.-dx*dx));
  if(px.y>topEb&&px.y<yb){
   vec3 g=col*.55+vec3(.02,.03,.05);
   float wl=lvl+ry*sqrt(max(0.,1.-dx*dx))*0.;
   if(px.y>lvl&&px.y<yb){
    vec3 w=vec3(.04,.12,.2)+col*.25;
    w+=vec3(.2,.35,.5)*pow(1.-abs(dx),2.)*.15;
    if(px.y>sh){
     vec3 gw=vec3(.02,.2,.18)+vec3(.05,.35,.3)*(.5+.5*fbm(vec2(px.x*.01,px.y*.01-uTime*.2)));
     vec2 lq=vec2(px.x/14.,(px.y+uTime*30.)/14.);float led=step(.93,h21(floor(lq)))*smoothstep(.35,.1,length(fract(lq)-.5));
     gw+=vec3(.3,1.,.6)*led*.9;
     w=mix(w,gw,.85);
    }
    g=w;
   }
   /* surface ellipses */
   float se=length(vec2(dx,(px.y-lvl)/ry));
   if(uFill>.01)g+=vec3(.5,.7,.9)*exp(-pow((se-1.)*30.,2.))*.6*step(px.y,lvl+ry);
   float she=length(vec2(dx,(px.y-sh)/ry));
   if(uShare>.002)g+=vec3(.4,1.,.75)*exp(-pow((she-1.)*28.,2.))*1.4*step(lvl,px.y);
   /* glass walls */
   g+=vec3(.9,.95,1.)*exp(-pow((dx+.86)*25.,2.))*.35+vec3(.6,.7,.9)*smoothstep(.9,1.,abs(dx))*.35;
   float rim=length(vec2(dx,(px.y-top)/ry));
   g+=vec3(.8,.9,1.)*exp(-pow((rim-1.)*40.,2.))*.6;
   float brim=length(vec2(dx,(px.y-bot)/ry));
   g+=vec3(.5,.6,.7)*exp(-pow((brim-1.)*40.,2.))*.3*step(bot,px.y);
   col=g;
  }
 }
 /* share marker line to the right of the tank */
 float mk=step(cx+hw+10.,px.x)*step(px.x,cx+hw+150.)*exp(-pow((px.y-sh)/1.2,2.))*step(.002,uShare);
 col+=vec3(.4,1.,.75)*mk*1.5;
 gl_FragColor=vec4(col,1.);
}`, u);
    const shareFor = s => {
      const a = s.k(1, 0, 2.4, E.inOut), b = s.k(2, 0, 2.4, E.inOut), c = s.k(3, 0, 2.8, E.inOut);
      return lerp(lerp(lerp(0, .12, a), 1 / 3, b), .41, c);
    };
    const pct = s => s.beat >= 3 ? 'lebih dari 40% air kota' : s.beat >= 2 ? 'sekitar sepertiga air kota' : s.beat >= 1 ? '12% air kota' : '';
    return {
      enter() { ctx.audio.set('tension', 0, 1); ctx.audio.set('air', .45, 1.5); },
      beat(b, dir) { if (dir < 0) return; if (b >= 1 && b <= 3) ctx.audio.sfx('tick'); if (b === 3) ctx.audio.sfx('sub'); },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        u.uFill.value = s.k(0, 0, 2.6, E.inOut);
        const sh = shareFor(s); u.uShare.value = sh;
        text.clear();
        const a = s.k(0, .5, 2.4, E.out);
        if (a > 0) {
          text.show('The Dalles, Oregon.', { x: 1000, y: 200, size: 84, font: 'serif', style: 'rise', stagger: .08, out: s.k(4, 0, .6, E.inOut) }, a);
          text.show('Kota di tepi Sungai Columbia. Data center pertama Google dibangun di sini pada 2006.', { x: 1004, y: 262, size: 28, font: 'sans', color: '#d9cfd6', style: 'fade', by: 'line', maxWidth: 820, lineHeight: 1.35, out: s.k(1, 0, .6, E.inOut) }, s.k(0, 1.2, 3, E.out));
          text.show('Tabung = seluruh air kota', { x: 640, y: 1040, size: 22, font: 'mono', color: '#8e8a9c', align: 'center', style: 'fade', by: 'line' }, s.k(0, 1.6, 3, E.out));
        }
        const yr = s.beat >= 3 ? '2025' : s.beat >= 2 ? '2024' : s.beat >= 1 ? '2012' : '';
        if (yr) {
          const yy = 900 - sh * .9 * 690;
          text.show('Google', { x: 1050, y: yy + 12, size: 30, font: 'mono', color: '#8affd0', style: 'fade', by: 'line' }, 1);
          text.show(yr, { x: 1300, y: 450, size: 150, font: 'serif', style: 'blur', by: 'line' }, s.k(s.beat, 0, .8, E.out));
          text.show(pct(s), { x: 1304, y: 525, size: 54, font: 'serif', italic: true, color: '#8affd0', style: 'rise', by: 'line' }, s.k(s.beat, .3, 1.2, E.out));
          if (s.beat >= 3) text.show('lebih dari 550 juta galon', { x: 1304, y: 578, size: 32, font: 'sans', color: '#d0e6de', style: 'fade', by: 'line' }, s.k(3, .9, 2, E.out));
          const src = s.beat >= 3 ? 'The Oregonian, dari catatan kota The Dalles' : 'Oregon Public Broadcasting (OPB)';
          text.show('Sumber: ' + src, { x: 1304, y: 1030, size: 19, font: 'mono', color: '#8e8a9c', style: 'fade', by: 'line' }, 1);
        }
        const e = s.k(4, .3, 2.2, E.out);
        if (e > 0) text.show('Dampaknya terasa\ndi tempat airnya diambil.', { x: 1000, y: 200, size: 60, font: 'serif', italic: true, color: '#ffffff', style: 'blur', stagger: .08, lineHeight: 1.15 }, e);
      },
      render(target) { P.run(target); }
    };
  }
});
