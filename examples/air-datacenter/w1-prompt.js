/* 1. A plain chat box. The question is typed, sent, and condenses into one drop of water. */
DECK.push({
  id: 'prompt', title: 'Satu pertanyaan', enterWith: 'fade', hud: true,
  beats: [
    { dur: 2.6, delay: .5, page: '01' },
    { dur: 2.6, page: '02' },
    { dur: 3.2, delay: .3, page: '03' }
  ],
  notes: [
    'Kita semua pernah melakukan ini. Ketik pertanyaan, tekan kirim, jawaban muncul beberapa detik kemudian.',
    'Yang tidak terlihat: pertanyaan itu pergi ke sebuah data center. Dan di sana, ada air yang ikut bekerja.',
    'Jadi pertanyaan malam ini sederhana. Seberapa haus satu pertanyaan AI? Jawabannya ternyata jauh lebih rumit dari angka yang viral.'
  ],
  post: { bloom: .5, exposure: 1, vig: .3, grain: .03, hal: .06, th: 1.6 },
  create(ctx) {
    const { THREE, W, H, E, clamp, lerp, text } = ctx;
    const ui = document.createElement('canvas'); ui.width = W; ui.height = H;
    const g = ui.getContext('2d');
    const tex = new THREE.CanvasTexture(ui); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const DROP = new THREE.Vector2(960, 560);
    const u = {
      tUI: { value: tex }, uDark: { value: 0 }, uTime: { value: 0 },
      uPos: { value: DROP.clone() }, uRad: { value: new THREE.Vector2(0, 0) }, uMouse: { value: new THREE.Vector2() }
    };
    const P = ctx.pass(DROP_GLSL + `
uniform sampler2D tUI;uniform float uDark,uTime;uniform vec2 uPos,uRad,uMouse;
void main(){
 vec2 px=vec2(vUv.x*1920.,(1.-vUv.y)*1080.);
 vec3 uiC=dec(texture2D(tUI,vUv).rgb);
 vec2 q=(vUv-vec2(.5,.42))*vec2(1.78,1.);
 vec3 night=vec3(.003,.005,.009)+vec3(.02,.045,.08)*exp(-dot(q,q)*3.)*(.8+.2*sin(uTime*.6));
 night+=vec3(.08,.14,.22)*exp(-pow(length((px-uPos)/vec2(260.,120.)-vec2(0.,1.15)),2.))*.35*uDark;
 vec3 bg=mix(uiC,night,uDark);
 float cov;
 vec2 pos=uPos+uMouse*vec2(6.,-4.);
 vec3 col=dropLens(bg,px,pos,uRad,tUI,mix(vec3(1.),vec3(.05,.08,.12),uDark),mix(.4,1.6,uDark),cov);
 gl_FragColor=vec4(col,1.);
}`, u);

    let typedN = 0;
    function drawUI(s) {
      const pT = s.k(0, .5, 3.1, E.lin);
      const pC = s.k(1, 0, 2.6, E.lin);
      const n = Math.floor(pT * QUESTION.length + .001);
      if (n > typedN && s.beat === 0 && s.dir > 0) { ctx.audio.sfx('click'); }
      typedN = n;
      g.fillStyle = CHAT.bg; g.fillRect(0, 0, W, H);
      const fadeUI = 1 - E.inOut(clamp(pC * 1.6));
      g.save(); g.globalAlpha = fadeUI;
      CHAT.chrome(g);
      g.fillStyle = '#2b2b29'; g.font = '500 56px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Ada yang bisa dibantu?', W / 2, 410);
      g.textAlign = 'left';
      g.restore();
      const sent = pC > 0;
      const blink = (s.time * 1.6) % 1 < .55;
      const geo = CHAT.input(g, { typed: sent ? '' : QUESTION.slice(0, n), cursor: !sent && (n < QUESTION.length || blink), a: fadeUI, placeholder: sent ? '' : 'Tanya apa saja' });
      if (sent) {
        g.font = '400 40px Inter, sans-serif'; g.textBaseline = 'middle';
        let x = geo.x; const N = QUESTION.length;
        for (let i = 0; i < N; i++) {
          const ch = QUESTION[i], cw = g.measureText(ch).width;
          const e = E.inOut(clamp(pC * 1.5 - (i / N) * .5));
          const px = lerp(x + cw / 2, DROP.x, e), py = lerp(geo.y, DROP.y, e) - Math.sin(e * Math.PI) * 60;
          const sc = 1 - e * .92;
          g.save(); g.globalAlpha = 1 - e * e; g.translate(px, py); g.scale(sc, sc); g.rotate((i % 2 ? 1 : -1) * e * .6);
          g.fillStyle = e > .3 ? '#2a5d8a' : '#1f1f1d'; g.fillText(ch, -cw / 2, 0); g.restore();
          x += cw;
        }
      }
      tex.needsUpdate = true;
      return pC;
    }
    return {
      enter() { typedN = 0; ctx.audio.set('hum', 0, .3); ctx.audio.set('air', 0, .3); ctx.audio.set('tension', 0, .3); },
      beat(b, dir) {
        if (dir < 0) return;
        if (b === 1) { ctx.audio.sfx('whoosh'); }
        if (b === 2) { ctx.audio.sfx('sub'); ctx.audio.set('hum', .35, 3); }
      },
      update(s) {
        const pC = drawUI(s);
        const dark = E.inOut(clamp(pC * 1.4 - .25));
        const grow = E.out(clamp(pC * 1.25 - .2));
        const wob = Math.sin(s.time * 2.1) * .03 * grow;
        const r = 64 * grow;
        u.uRad.value.set(r * (1 + wob), r * (.93 - wob));
        u.uDark.value = dark; u.uTime.value = s.time; u.uMouse.value.copy(s.mouse);
        const fall = s.k(2, 0, 3.2, E.inOut);
        u.uPos.value.set(DROP.x, DROP.y - fall * 90);
        text.clear();
        const t1 = s.k(2, .3, 1.6, E.out), t2 = s.k(2, 1.3, 3.0, E.out);
        if (t1 > 0) text.show('Satu pertanyaan.', { x: W / 2, y: 760, size: 96, font: 'serif', align: 'center', style: 'blur', by: 'word', stagger: .2 }, t1);
        if (t2 > 0) text.show('Berapa air yang ikut menguap?', { x: W / 2, y: 850, size: 44, font: 'serif', italic: true, align: 'center', color: '#a9c4dc', style: 'rise', by: 'word', stagger: .1 }, t2);
      },
      render(target) { P.run(target); }
    };
  }
});
