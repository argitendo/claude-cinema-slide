/* shared pieces for the water deck */
const QUESTION = 'Seberapa haus satu pertanyaan AI?';
const CHAT = {
  bg: '#f4f4f1',
  rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
  chrome(g, a = 1) {
    g.save(); g.globalAlpha = a;
    g.fillStyle = '#8a8a86'; g.font = '500 26px Inter, sans-serif'; g.textBaseline = 'middle';
    g.fillText('Asisten', 64, 64);
    g.strokeStyle = '#c9c9c4'; g.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1800, 52 + i * 12); g.lineTo(1840, 52 + i * 12); g.stroke(); }
    g.restore();
  },
  /* the input box; returns geometry of the typed text for later use */
  input(g, { y = 500, typed = '', cursor = false, a = 1, placeholder = 'Tanya apa saja' } = {}) {
    const x = 410, w = 1100, h = 140;
    g.save(); g.globalAlpha = a;
    g.shadowColor = 'rgba(0,0,0,.07)'; g.shadowBlur = 36; g.shadowOffsetY = 10;
    this.rr(g, x, y, w, h, 34); g.fillStyle = '#ffffff'; g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 2; g.strokeStyle = '#dcdcd7'; g.stroke();
    g.font = '400 40px Inter, sans-serif'; g.textBaseline = 'middle';
    const ty = y + h / 2;
    if (typed) { g.fillStyle = '#1f1f1d'; g.fillText(typed, x + 52, ty); }
    else if (placeholder) { g.fillStyle = '#a5a5a0'; g.fillText(placeholder, x + 52, ty); }
    if (cursor) { const cx = x + 52 + (typed ? g.measureText(typed).width + 4 : 0); g.fillStyle = '#1f1f1d'; g.fillRect(cx, ty - 24, 3, 48); }
    g.beginPath(); g.arc(x + w - 70, ty, 30, 0, Math.PI * 2); g.fillStyle = typed ? '#1f1f1d' : '#d6d6d1'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x + w - 70, ty + 13); g.lineTo(x + w - 70, ty - 13); g.moveTo(x + w - 81, ty - 2); g.lineTo(x + w - 70, ty - 13); g.lineTo(x + w - 59, ty - 2); g.stroke();
    g.restore();
    return { x: x + 52, y: ty };
  }
};
/* GLSL: a water drop lens over a texture. pos/r in 1920x1080 px (y down). */
const DROP_GLSL = `
vec3 dropLens(vec3 bg,vec2 px,vec2 pos,vec2 rad,sampler2D tex,vec3 tint,float lit,out float cover){
 vec2 d=(px-pos)/rad;float l=length(d);cover=0.;
 if(rad.x<.5||l>1.03)return bg;
 float lc=min(l,1.);
 vec3 n=vec3(d,sqrt(max(0.,1.-lc*lc)));
 vec2 off=-n.xy*rad*1.1;
 vec2 suv=(px+off)/vec2(1920.,1080.);suv.y=1.-suv.y;
 vec3 thru=dec(texture2D(tex,clamp(suv,0.,1.)).rgb)*tint;
 float fres=pow(1.-n.z,2.5);
 vec3 col=thru*(.78+.25*n.z)+fres*vec3(.5,.62,.8)*lit;
 vec3 L=normalize(vec3(-.45,-.55,.7));vec3 h=normalize(L+vec3(0.,0.,1.));
 col+=pow(max(dot(n,h),0.),90.)*vec3(4.);
 col+=pow(max(dot(n,normalize(vec3(.3,.6,.75))),0.),12.)*vec3(.35,.5,.7)*.35*lit;
 col*=1.-smoothstep(.82,1.,l)*.45;
 cover=smoothstep(1.,.96,l);
 return mix(bg,col,cover);
}`;
