/* 4. Two numbers, two scopes. A glass for one estimate, a drop for the other, at true volume scale. */
DECK.push({
  id: 'glasses', title: 'Dua angka', enterWith: 'stack', hud: true,
  beats: [
    { dur: 3.4, delay: .3, page: '11' },
    { dur: 2.4, page: '12' },
    { dur: 2.6, page: '13' }
  ],
  notes: [
    'Angka yang paling sering viral: sekitar setengah liter air untuk 10 sampai 50 jawaban. Ini dari riset UC Riverside, untuk GPT-3 di data center Microsoft. Mereka menghitung air pendingin di lokasi dan air untuk menghasilkan listriknya.',
    'Lalu Sam Altman bilang satu pertanyaan rata-rata cuma sekitar 0,32 mililiter. Ukuran di layar ini skala volume yang sebenarnya. Tapi dia tidak menjelaskan cara menghitungnya.',
    'Jangan diadu langsung. Cakupannya beda, modelnya beda, tahunnya beda. Geser garis tengah kalau mau membandingkan. Yang jujur: angkanya bergantung pada apa yang dihitung dan di mana.'
  ],
  post: { bloom: .55, exposure: 1.05, vig: .42, grain: .035, hal: .08, th: 1.2 },
  create(ctx) {
    const { THREE, W, H, E, clamp, lerp, text, ptr } = ctx;
    const u = { uDim: { value: 0 }, uTime: { value: 0 }, uFill: { value: 0 }, uDrop: { value: 0 }, uSplit: { value: .5 }, uSlosh: { value: 0 }, uRing: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
    const P = ctx.pass(`
uniform float uTime,uFill,uDrop,uSplit,uSlosh,uRing,uDim;uniform vec2 uMouse;
vec3 studio(vec2 px,float side){
 vec2 uv=px/vec2(1920.,1080.);
 vec3 c=mix(vec3(.02,.025,.035),vec3(.006,.008,.012),uv.y);
 float strip=exp(-pow((px.x-(side<.5?760.:1180.))/70.,2.))*smoothstep(1000.,200.,px.y);
 c+=vec3(.55,.62,.75)*strip*.5;
 c+=vec3(.1,.13,.2)*exp(-pow((px.y-900.)/60.,2.))*.4;
 return c;}
vec3 glassScene(vec2 px){
 vec3 bg=studio(px,0.);
 float cx=520.,bot=900.,top=320.;
 float t=(bot-px.y)/(bot-top);
 float hw=mix(118.,150.,clamp(t,0.,1.));
 float dx=px.x-cx;
 /* shadow on the table */
 bg*=1.-.6*exp(-pow((px.y-905.)/10.,2.))*smoothstep(170.,90.,abs(dx));
 bool inG=abs(dx)<hw&&px.y<bot&&px.y>top;
 /* table reflection */
 if(px.y>bot&&px.y<bot+160.&&abs(dx)<hw){bg+=vec3(.05,.07,.1)*(1.-(px.y-bot)/160.)*.5;}
 if(!inG)return bg;
 float nx=dx/hw;
 float level=bot-26.-uFill*(bot-top-26.-60.);
 float surf=level+sin(px.x*.045+uTime*5.)*3.*uSlosh+sin(px.x*.021-uTime*3.)*2.*uSlosh;
 vec2 refrUV=vec2(cx-dx*.25,px.y);
 vec3 col=studio(refrUV,0.)*.92;
 bool water=px.y>surf&&px.y<bot-26.;
 if(water){
  vec2 wuv=vec2(cx-dx*.55,px.y+(px.y-surf)*.08);
  col=studio(wuv,0.)*vec3(.62,.82,.95)+vec3(.02,.06,.1);
  col+=vec3(.5,.75,1.)*pow(1.-abs(nx),3.)*.06;
  /* caustic glints on the bottom */
  float ca=pow(fbm(vec2(px.x*.04,uTime*.8))*fbm(vec2(px.x*.03+3.,uTime*.6+px.y*.01)),2.)*smoothstep(bot-90.,bot-26.,px.y);
  col+=vec3(.6,.85,1.)*ca*1.2;
  /* bubbles */
  vec2 bq=vec2(px.x/22.,(px.y+uTime*70.)/22.);vec2 bid=floor(bq);vec2 bf=fract(bq)-.5;
  float br=h21(bid);if(br>.9){float d=length(bf-(h22(bid)-.5)*.5);col+=vec3(.7,.85,1.)*smoothstep(.12,.06,d)*smoothstep(.04,.08,d)*uSlosh*1.5;}
 }
 /* meniscus and surface ellipse */
 float sd=abs(px.y-surf);
 col+=vec3(.8,.9,1.)*exp(-sd*sd*.35)*1.4*step(.01,uFill)*smoothstep(1.,.85,abs(nx));
 float ell=length(vec2(dx/hw,(px.y-surf)/14.));
 if(px.y<surf&&ell<1.&&uFill>.01)col=mix(col,vec3(.18,.26,.34)+col*.4,.6*smoothstep(1.,.8,ell));
 /* thick base */
 if(px.y>bot-26.)col=studio(vec2(cx-dx*.6,px.y-40.),0.)*vec3(.7,.85,.95)+vec3(.04);
 /* walls: fresnel, specular streaks */
 float wall=smoothstep(.86,1.,abs(nx));
 col=mix(col,vec3(.25,.32,.4),wall*.5);
 col+=vec3(1.)*exp(-pow((nx+.72)*22.,2.))*smoothstep(bot,top+40.,px.y)*.9;
 col+=vec3(.7,.8,1.)*exp(-pow((nx-.86)*30.,2.))*.5;
 /* rim */
 col+=vec3(1.)*exp(-pow((px.y-top-3.)*.5,2.))*.8;
 return col;}
vec3 dropScene(vec2 px){
 vec3 bg=studio(px,1.);
 vec2 c=vec2(1400.,900.-15.);
 float r=16.73*uDrop;
 vec2 d=(px-c)/vec2(r,r*.9);float l=length(d);
 bg*=1.-.55*exp(-pow((px.y-901.)/3.,2.))*smoothstep(26.,10.,abs(px.x-c.x))*uDrop;
 if(r>.3&&l<1.){
  vec3 n=vec3(d,sqrt(max(0.,1.-l*l)));
  vec3 col=studio(px-n.xy*r*1.3,1.)*vec3(.7,.85,.95)+pow(1.-n.z,2.)*vec3(.4,.55,.75);
  col+=pow(max(dot(n,normalize(vec3(-.5,-.6,.65))),0.),40.)*6.;
  bg=mix(bg,col,smoothstep(1.,.9,l));}
 /* callout ring motif */
 float rr=length(px-c);
 float ring=exp(-pow((rr-52.-8.*(1.-uRing))/1.3,2.))*uRing;
 float tick=step(abs(px.x-c.x),1.)*step(c.y-210.,px.y)*step(px.y,c.y-58.)*uRing;
 bg+=vec3(.75,.88,1.)*(ring*.9+tick*.6);
 return bg;}
void main(){
 vec2 px=vec2(vUv.x*1920.,(1.-vUv.y)*1080.)+uMouse*vec2(-6.,4.);
 float sx=uSplit*1920.;
 vec3 col=px.x<sx?glassScene(px):dropScene(px);
 float line=exp(-pow((px.x-sx)/1.2,2.));
 col*=1.-uDim*.72;
 col+=vec3(.7,.85,1.)*line*1.2;
 float knob=length(px-vec2(sx,540.));
 col=mix(col,vec3(.9,.95,1.),smoothstep(17.,15.,knob)*(1.-smoothstep(13.,11.,knob))*.9);
 gl_FragColor=vec4(col,1.);
}`, u);
    let split = .5;
    return {
      enter() { split = .5; ctx.audio.set('air', .15, 1); ctx.audio.set('hum', .15, 1); },
      beat(b, dir) { if (dir < 0) return; if (b === 0) ctx.audio.sfx('rise'); if (b === 1) ctx.audio.sfx('shimmer'); if (b === 2) ctx.audio.sfx('tick'); },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const f = s.k(0, 0, 3.4, E.inOut);
        u.uFill.value = f; u.uSlosh.value = s.beat === 0 ? Math.sin(f * Math.PI) + .15 : .15;
        u.uDrop.value = s.k(1, .2, 1.2, E.out); u.uRing.value = s.k(1, .6, 1.8, E.out);
        if (ptr.down && s.beat >= 2) split = ctx.clamp(ptr.x, .08, .92);
        u.uSplit.value = lerp(u.uSplit.value, split, 1 - Math.exp(-s.dt * 10));
        u.uDim.value = s.k(2, 0, 1.2, E.inOut) * (ptr.down ? .3 : 1);
        text.clear();
        const a = s.k(0, .4, 2, E.out), a2 = s.k(0, 1.6, 3.2, E.out);
        if (a > 0) {
          text.show('±500 ml', { x: 120, y: 200, size: 110, font: 'serif', style: 'rise' }, a);
          text.show('per 10–50 jawaban', { x: 124, y: 268, size: 40, font: 'sans', color: '#c5d3e2', style: 'rise', stagger: .1 }, a2);
          text.show('Li, Yang, Islam & Ren · Communications of the ACM, 2025', { x: 124, y: 990, size: 19, font: 'mono', color: '#8796a8', style: 'fade', by: 'line' }, a2);
          text.show('GPT-3 di data center Microsoft · air pendingin + air untuk listrik', { x: 124, y: 1020, size: 19, font: 'mono', color: '#8796a8', style: 'fade', by: 'line' }, a2);
        }
        const b = s.k(1, .3, 1.8, E.out);
        if (b > 0) {
          text.show('±0,32 ml', { x: 1080, y: 200, size: 110, font: 'serif', style: 'rise' }, b);
          text.show('per pertanyaan', { x: 1084, y: 268, size: 40, font: 'sans', color: '#c5d3e2', style: 'rise', stagger: .1 }, b);
          text.show('Sam Altman · "The Gentle Singularity", Juni 2025', { x: 1084, y: 990, size: 19, font: 'mono', color: '#8796a8', style: 'fade', by: 'line' }, b);
          text.show('metodologi tidak dipublikasikan · skala volume sebenarnya', { x: 1084, y: 1020, size: 19, font: 'mono', color: '#8796a8', style: 'fade', by: 'line' }, b);
        }
        const c = s.k(2, .2, 1.8, E.out);
        if (c > 0) {
          text.show('Beda cakupan. Beda jawaban.', { x: W / 2, y: 470, size: 66, font: 'serif', italic: true, align: 'center', style: 'blur', stagger: .12, alpha: 1 - clamp(Math.abs(u.uSplit.value - .5) * 4) * 0 }, c);
          text.show('Angka kiri ikut menghitung air untuk pembangkit listrik. Angka kanan tidak menjelaskan cakupannya.', { x: W / 2, y: 650, size: 24, font: 'sans', color: '#b6c4d4', align: 'center', style: 'fade', by: 'line', maxWidth: 1500 }, s.k(2, 1, 2.6, E.out));
          text.show('geser garis tengah →', { x: W / 2, y: 720, size: 18, font: 'mono', color: '#6f7d8e', align: 'center', style: 'fade', by: 'line' }, s.k(2, 1.6, 2.6, E.out));
        }
      },
      render(target) { P.run(target); }
    };
  }
});
