/* 8. Back to the plain chat box. The answer, the sources, one drop running down the glass. */
DECK.push({
  id: 'answer', title: 'Jawabannya', enterWith: 'fade', hud: true,
  beats: [
    { dur: 3.2, delay: .4, page: '27' },
    { dur: 3, page: '28' },
    { dur: 4, page: '29' },
    { dur: 5, page: '30', hold: 99 }
  ],
  notes: [
    'Jadi, kalau ditanya lagi seberapa haus satu pertanyaan AI, jawaban paling jujur: tergantung di mana ia dijawab.',
    'Tergantung cara data center-nya didinginkan, dari mana listriknya, dan dari kota mana airnya diambil. Satu angka viral tidak bisa mewakili semua itu.',
    'Semua visual di presentasi ini dibuat dengan kode, tanpa gambar atau video AI. Sumber ada di layar.',
    'Dan ini semua slide tadi, ditumpuk. Satu pertanyaan, satu presentasi. Terima kasih.'
  ],
  post: { bloom: .4, exposure: 1, vig: .25, grain: .025, hal: .04, th: 1.6 },
  create(ctx) {
    const { THREE, W, H, E, clamp, text } = ctx;
    const ui = document.createElement('canvas'); ui.width = W; ui.height = H;
    const g = ui.getContext('2d');
    const tex = new THREE.CanvasTexture(ui); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    /* atlas of the earlier slides' thumbnails, 4 x 2 */
    const atlas = document.createElement('canvas'); atlas.width = 1536; atlas.height = 432;
    const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.generateMipmaps = false; atlasTex.minFilter = THREE.LinearFilter;
    function buildAtlas() {
      const a = atlas.getContext('2d'); a.fillStyle = '#05070a'; a.fillRect(0, 0, 1536, 432);
      ctx.scenes().slice(0, 7).forEach((sc, i) => a.drawImage(sc.thumb, (i % 4) * 384, Math.floor(i / 4) * 216, 384, 216));
      atlasTex.needsUpdate = true;
    }
    const u = { tUI: { value: tex }, tAtlas: { value: atlasTex }, uPos: { value: new THREE.Vector2(1660, -60) }, uRad: { value: new THREE.Vector2(0, 0) }, uTrail: { value: 0 }, uTime: { value: 0 }, uPull: { value: 0 } };
    const P = ctx.pass(DROP_GLSL + ctx.DESK_GLSL + `
uniform sampler2D tUI,tAtlas;uniform vec2 uPos,uRad;uniform float uTrail,uTime,uPull;
vec3 chat(vec2 uv0){
 vec2 px=vec2(uv0.x*1920.,(1.-uv0.y)*1080.);
 /* wet trail left behind the drop */
 float tr=step(px.y,uPos.y)*exp(-pow((px.x-uPos.x-sin(px.y*.02)*4.)/(uRad.x*.38+.01),2.))*uTrail;
 vec2 uv=uv0+vec2(tr*.004,0.);
 vec3 bg=dec(texture2D(tUI,uv).rgb);
 bg+=tr*vec3(.05);
 float cov;
 return dropLens(bg,px,uPos,uRad,tUI,vec3(.97,.99,1.),.35,cov);
}
void main(){
 if(uPull<.0005){gl_FragColor=vec4(chat(vUv),1.);return;}
 vec2 sp=(vUv-.5)*vec2(1.7778,1.);
 float e=uPull;
 vec2 P=deskHit(sp,1.+e*3.1,e*.55,vec2(-.35,-.25)*e);
 vec3 col=deskCol(P)*1.2;
 for(int i=0;i<7;i++){
  float fi=float(i);
  vec2 pos=vec2(-2.9+mod(fi,4.)*1.85,.75-floor(fi/4.)*1.45)+(h22(vec2(fi,1.7))-.5)*vec2(.5,.35);
  pos=mix(vec2(-.2,.1)+(h22(vec2(fi,4.2))-.5)*.4,pos,smoothstep(.15,.85,e));
  float ang=(h21(vec2(fi,9.3))-.5)*.5;
  col*=mix(1.,.45,1.-sheetShadow(P,pos+vec2(.05,-.07),ang,1.,.08));
  vec2 su=sheetUV(P,pos,ang,1.);float m=inSheet(su);
  vec2 au=vec2((mod(fi,4.)+clamp(su.x,.002,.998))/4.,0.);
  au.y=(1.-floor(fi/4.))*.5+clamp(su.y,.002,.998)*.5-.5+.5;
  col=mix(col,paperEdge(su,dec(texture2D(tAtlas,au).rgb)),m);
 }
 col*=mix(1.,.4,1.-sheetShadow(P,vec2(.06,-.08),0.,1.,.09));
 vec2 mu=sheetUV(P,vec2(0.),0.,1.);float mm=inSheet(mu);
 col=mix(col,paperEdge(mu,chat(clamp(mu,0.,1.))),mm);
 gl_FragColor=vec4(col,1.);
}`, u);
    const ANS = 'Tergantung di mana aku dijawab.';
    const MORE = ['Tergantung cara data center-nya didinginkan,', 'dari mana listriknya berasal,', 'dan dari kota mana airnya diambil.'];
    const SRC = [
      'Sumber: Li, Yang, Islam & Ren, Communications of the ACM (2025) · Sam Altman, "The Gentle Singularity" (Juni 2025) · Equinix',
      'Google 2026 Environmental Report · Oregon Public Broadcasting · The Oregonian · NOAA · UC Berkeley',
      'Semua visual dibuat dengan kode. Tanpa gambar atau video AI.'
    ];
    let lastN = -1;
    return {
      enter() { lastN = -1; ctx.audio.set('air', 0, 1.5); ctx.audio.set('hum', 0, 1); ctx.audio.set('tension', 0, 1); },
      beat(b, dir) { if (b === 3) buildAtlas(); if (dir < 0) return; if (b === 2) ctx.audio.sfx('shimmer'); if (b === 3) { ctx.audio.sfx('paper'); setTimeout(() => ctx.audio.sfx('rise'), 600); } },
      update(s) {
        u.uTime.value = s.time;
        g.fillStyle = CHAT.bg; g.fillRect(0, 0, W, H);
        CHAT.chrome(g);
        /* user bubble */
        g.font = '400 36px Inter, sans-serif'; g.textBaseline = 'middle';
        const qw = g.measureText(QUESTION).width;
        CHAT.rr(g, 1510 - qw - 64, 170, qw + 64, 84, 34); g.fillStyle = '#e8e8e3'; g.fill();
        g.fillStyle = '#1f1f1d'; g.fillText(QUESTION, 1510 - qw - 32, 212);
        /* assistant answer, typed */
        const pA = s.k(0, .4, 3.6, E.lin);
        const n = Math.floor(pA * ANS.length + .001);
        if (n !== lastN && s.dir > 0 && s.beat === 0 && n > 0) ctx.audio.sfx('click');
        lastN = n;
        g.font = '500 58px Newsreader, serif'; g.fillStyle = '#1f1f1d';
        g.fillText(ANS.slice(0, n), 410, 360);
        if (n < ANS.length || (s.beat === 0 && (s.time * 1.6) % 1 < .55)) { const cx = 410 + g.measureText(ANS.slice(0, n)).width + 6; g.fillRect(cx, 334, 3, 54); }
        const pM = s.k(1, 0, 3, E.lin);
        g.font = '400 36px Inter, sans-serif'; g.fillStyle = '#4a4a46';
        MORE.forEach((ln, i) => { const a = clamp(pM * 3 - i); if (a > 0) { g.globalAlpha = E.out(a); g.fillText(ln, 410, 470 + i * 58 + (1 - E.out(a)) * 12); g.globalAlpha = 1; } });
        const pS = s.k(2, .6, 2.6, E.out);
        if (pS > 0) {
          g.globalAlpha = pS; g.font = '400 17px "JetBrains Mono", monospace'; g.fillStyle = '#8b8b86';
          SRC.forEach((ln, i) => g.fillText(ln, 410, 700 + i * 34));
          g.globalAlpha = 1;
        }
        CHAT.input(g, { y: 860, typed: '', cursor: false, a: 1, placeholder: 'Tanya apa saja' });
        tex.needsUpdate = true;
        /* one drop runs down the glass */
        const d = s.k(2, 1, 4, E.inOut);
        const r = 30;
        u.uRad.value.set(r * (d > 0 ? 1 : 0), r * 1.12 * (d > 0 ? 1 : 0));
        u.uPos.value.set(1660 + Math.sin(d * 9) * 6, -60 + d * 900 + Math.max(0, s.since(2) - 4) * 6);
        u.uTrail.value = d > 0 ? 1 : 0;
        u.uPull.value = s.k(3, .2, 4.8, E.inOut);
        text.clear();
      },
      render(target) { P.run(target); }
    };
  }
});
