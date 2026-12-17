/* 2. Macro shot of a chip die. It works, it heats up, the heat has to go somewhere. */
DECK.push({
  id: 'heat', title: 'Chip yang panas', enterWith: 'ripple', hud: true,
  beats: [
    { dur: 3, delay: .4, page: '04' },
    { dur: 3.4, page: '05' },
    { dur: 3, page: '06' }
  ],
  notes: [
    'Setiap jawaban dihitung oleh chip di dalam server.',
    'Chip yang bekerja keras menghasilkan panas. Semakin berat kerjanya, semakin panas.',
    'Panas itu harus dibuang terus-menerus, kalau tidak chipnya rusak. Pertanyaannya: dibuang ke mana, dan pakai apa?'
  ],
  post: { bloom: .65, exposure: 1.05, vig: .5, grain: .045, hal: .2, sat: 1.05, con: 1.05, th: .9 },
  create(ctx) {
    const { THREE, W, H, E, text } = ctx;
    const u = { uTime: { value: 0 }, uHeat: { value: 0 }, uZoom: { value: 1 }, uRot: { value: 0 }, uWarp: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
    const P = ctx.pass(`
uniform float uTime,uHeat,uZoom,uRot,uWarp;uniform vec2 uMouse;
vec3 heatRamp(float t){t=clamp(t,0.,1.);return vec3(smoothstep(.0,.3,t),smoothstep(.35,.8,t)*.8,smoothstep(.75,1.,t)*.6)*(1.+t*2.5);}
float boxd(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec3 die(vec2 p,float heat){
 vec2 q=p*5.;vec2 id=floor(q);vec2 f=fract(q)-.5;
 float r=h21(id);
 float sub=r<.33?2.:r<.66?3.:5.;
 vec2 q2=(f+.5)*sub;vec2 id2=floor(q2);vec2 f2=fract(q2)-.5;
 float r2=h21(id2+id*7.31);
 float blk=boxd(f2,vec2(.43));
 float cell=smoothstep(.01,-.01,blk);
 vec3 si=mix(vec3(.018,.02,.026),vec3(.06,.064,.075),r2);
 /* fine logic texture */
 float lines=step(.55,fract((r2>.5?f2.x:f2.y)*float(int(8.+r2*20.))));
 si+=lines*.01*cell;
 /* memory-like regular grids on some blocks */
 if(r2>.8){vec2 g=fract(f2*18.);si+=step(.7,g.x)*step(.7,g.y)*.06;}
 /* copper routing in the channels */
 float ch=1.-cell;
 vec3 cu=vec3(.3,.14,.05)*(.15+.25*step(.5,fract((f2.x+f2.y)*30.)));
 vec3 col=si*cell+cu*ch*.6;
 /* thin-film sheen */
 float th=fbm(p*3.+r2)*6.;
 col+=cell*vec3(.5+.5*cos(th),.5+.5*cos(th+2.1),.5+.5*cos(th+4.2))*.012;
 /* heat emission: hot blocks glow from within */
 float hot=smoothstep(.45,.95,r2*.6+r*.6);
 float hb=heat*(.4+.6*hot);
 col+=heatRamp(hb)*hb*hb*(cell*(.2+.8*hot)*(.55+.45*lines)+ch*.3)*1.15;
 col+=vec3(.8,.18,.04)*heat*.05*cell;
 return col;
}
void main(){
 float asp=1.7778;
 vec2 p=(vUv-.5)*vec2(asp,1.);
 p+=uMouse*.015;
 float c=cos(uRot),s=sin(uRot);p=mat2(c,-s,s,c)*p;
 p/=uZoom;
 /* heat field and the shimmer it causes in the air above */
 float hf=uHeat*smoothstep(.8,.0,length(p*vec2(.9,1.2)))*(.55+.45*fbm(p*2.5+vec2(0.,-uTime*.12)));
 vec2 sh=vec2(fbm(p*7.+vec2(0.,uTime*1.4)),fbm(p*7.+vec2(4.3,uTime*1.4)))-.5;
 vec2 pw=p+sh*(.006+.03*uWarp)*(.3+hf);
 vec2 ap=abs(pw);
 float inDie=smoothstep(.002,-.002,max(ap.x,ap.y)-.66);
 vec3 col=die(pw,hf)*inDie;
 /* substrate and pads outside the die */
 vec3 sub=vec3(.018,.03,.025)+vec3(.01)*fbm(pw*30.);
 vec2 pad=fract(pw*22.)-.5;
 float pads=smoothstep(.22,.18,length(pad))*step(.7,max(ap.x,ap.y))*step(max(ap.x,ap.y),1.05);
 sub+=pads*vec3(.6,.45,.2)*.35;
 col+=sub*(1.-inDie);
 /* key light raking across */
 col*=.3+.9*smoothstep(-.9,.9,pw.x*.6-pw.y);
 col+=vec3(.9,.95,1.)*pow(max(0.,1.-length(pw-vec2(-.5,.45))*1.2),6.)*.06;
 /* rising heat haze glow */
 col+=vec3(1.,.3,.08)*hf*hf*.06*(.5+.5*fbm(p*3.+vec2(0.,-uTime*.6)));
 gl_FragColor=vec4(col,1.);
}`, u);
    return {
      enter() { ctx.audio.set('hum', .6, 1); ctx.audio.set('tension', 0, .5); },
      beat(b, dir) { if (dir < 0) return; if (b === 1) { ctx.audio.set('tension', .7, 2); ctx.audio.sfx('rise'); } if (b === 2) ctx.audio.sfx('whoosh'); },
      update(s) {
        u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const h0 = s.k(0, .2, 3, E.inOut), h1 = s.k(1, 0, 3.4, E.inOut), z2 = s.k(2, 0, 3, E.inOut);
        u.uHeat.value = .18 * h0 + .82 * h1;
        u.uZoom.value = 1.5 + h0 * .35 + h1 * .25 - z2 * 1.05 + Math.sin(s.time * .1) * .02;
        u.uRot.value = -.35 + s.time * .012 + z2 * .15;
        u.uWarp.value = z2;
        text.clear();
        const a = s.k(0, .5, 2.2, E.out), b = s.k(1, .4, 2.2, E.out), c = s.k(2, .4, 2.4, E.out);
        const out01 = s.k(1, 0, .6, E.inOut);
        if (a > 0) text.show('Setiap jawaban dihitung oleh chip.', { x: 120, y: 930, size: 64, font: 'serif', style: 'rise', stagger: .06, out: s.beat >= 1 ? out01 : 0 }, a);
        if (b > 0) text.show('Chip bekerja. Chip panas.', { x: 120, y: 930, size: 64, font: 'serif', style: 'rise', stagger: .1, out: s.k(2, 0, .6, E.inOut) }, b);
        if (c > 0) {
          text.show('Panasnya harus dibuang.', { x: 120, y: 880, size: 64, font: 'serif', style: 'rise', stagger: .1 }, c);
          text.show('Terus-menerus. Ke mana?', { x: 120, y: 960, size: 64, font: 'serif', italic: true, color: '#ffb48a', style: 'rise', stagger: .1 }, s.k(2, 1.2, 3, E.out));
        }
      },
      render(target) { P.run(target); }
    };
  }
});
