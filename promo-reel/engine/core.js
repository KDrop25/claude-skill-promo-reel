/* promo-reel engine: core helpers.
 * Concatenated by build.py into one IIFE together with the reel's scenes.js and runtime.js.
 * Globals injected before this file: W, H, CUT, IMG_SRC, FONT_FAMILIES, HAS_AUDIO.
 * scenes.js must define: C (palette), FD / FU / FM (display / UI / mono font stacks), CUTS.
 * Everything here is deterministic: never use Math.random() or Date.now() in drawing code. */

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const RENDER = new URLSearchParams(location.search).has('render');
if (RENDER) document.body.classList.add('render');

/* ---------- math ---------- */
const clamp = (x,a=0,b=1) => Math.min(b, Math.max(a, x));
const lerp = (a,b,t) => a + (b-a)*t;
const prog = (t,a,b) => clamp((t-a)/(b-a));           // map time window [a,b] -> 0..1
const TAU = Math.PI*2;
const hash = (a,b=0) => { const x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }; // seeded 0..1
const E = {
  linear: t => t,
  outCubic: t => 1 - Math.pow(1-t,3),
  inCubic: t => t*t*t,
  inOutCubic: t => t<.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2,
  outExpo: t => t===1 ? 1 : 1 - Math.pow(2,-10*t),
  inExpo: t => t===0 ? 0 : Math.pow(2,10*t-10),
  inOutExpo: t => t===0?0:t===1?1:t<.5?Math.pow(2,20*t-10)/2:(2-Math.pow(2,-20*t+10))/2,
  outBack: t => { const c=1.9; return 1 + (c+1)*Math.pow(t-1,3) + c*Math.pow(t-1,2); },
  inBack: t => { const c=1.7; return (c+1)*t*t*t - c*t*t; },
  spring: t => t>=1 ? 1 : 1 - Math.exp(-6.5*t)*Math.cos(13*t),   // overshoots and settles
};
// velocity of an easing at p (useful for squash & stretch)
const vel = (f, p, d=.015) => (f(Math.min(1, p + d)) - f(p))/d;

/* ---------- images (from reel.json "images") ---------- */
const IMG = {};
const imagesReady = Promise.all(Object.entries(IMG_SRC).map(([k, src]) => {
  const im = new Image(); im.src = src; IMG[k] = im; return im.decode().catch(() => {});
}));

/* ---------- drawing ---------- */
function bg(c){ ctx.fillStyle = c; ctx.fillRect(-W, -H, W*3, H*3); }
function circle(x,y,r,c){ if (r<=0) return; ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill(); }
function ring(x,y,r,lw,c){ if (r<=0 || lw<=0) return; ctx.strokeStyle=c; ctx.lineWidth=lw; ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.stroke(); }
function rrect(x,y,w,h,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); }
function shadow(blur=60, y=30, c='rgba(0,0,0,.3)'){ ctx.shadowColor=c; ctx.shadowBlur=blur; ctx.shadowOffsetY=y; }
function noShadow(){ ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; }
function text(str,x,y,w,s,c,align='left',fam=FU){ ctx.font = `${w} ${s}px ${fam}`; ctx.fillStyle=c; ctx.textAlign=align; ctx.fillText(str,x,y); }
function width(str,w,s,fam=FU){ ctx.font = `${w} ${s}px ${fam}`; return ctx.measureText(str).width; }
function img(key, x, y, w, h){ const im = IMG[key]; if (im && im.complete) ctx.drawImage(im, x, y, w, h ?? w*im.naturalHeight/im.naturalWidth); }
function check(x,y,s,c,lw,p=1){   // animated tick mark, p 0..1
  ctx.strokeStyle=c; ctx.lineWidth=lw; ctx.lineCap='round'; ctx.lineJoin='round';
  const a=[x-s*.5,y], b=[x-s*.12,y+s*.38], d=[x+s*.55,y-s*.4];
  ctx.beginPath(); ctx.moveTo(...a);
  const l1 = Math.min(1, p*2); ctx.lineTo(lerp(a[0],b[0],l1), lerp(a[1],b[1],l1));
  if (p>.5){ const l2=(p-.5)*2; ctx.lineTo(lerp(b[0],d[0],l2), lerp(b[1],d[1],l2)); }
  ctx.stroke();
}
// pop-in pill / chip: scale with outBack
function chip(label, cx, cy, p, fill, ink, size=28, fam=FM, weight=600){
  if (p<=0) return 0;
  const w = width(label, weight, size, fam) + size*1.6, h = size*2.1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p);
  rrect(-w/2, -h/2, w, h, h/2, fill); text(label, 0, size*.36, weight, size, ink, 'center', fam);
  ctx.restore(); return w;
}
// count-up number, fmt(n) -> string
function counter(value, p, x, y, w, s, c, fmt = n => Math.round(n).toLocaleString(), align='left', fam=FD){
  text(fmt(value*p), x, y, w, s, c, align, fam);
}

/* ---------- text reveals ---------- */
// words rise and fade in one after another
function riseWords(str, x, y, w, s, c, t, start, fam=FU, gap=.05){
  ctx.font = `${w} ${s}px ${fam}`; ctx.textAlign='left';
  let cx = x;
  str.split(' ').forEach((wd,i) => {
    const p = E.outExpo(prog(t, start+i*gap, start+i*gap+.6));
    const ww = ctx.measureText(wd+' ').width;
    if (p>0){ ctx.save(); ctx.globalAlpha*=p; ctx.fillStyle=c; ctx.fillText(wd, cx, y + (1-p)*s*.6); ctx.restore(); }
    cx += ww;
  });
}
// centred version
function cRise(str, y, w, s, c, t, start, fam=FU, gap=.05){ riseWords(str, W/2 - width(str, w, s, fam)/2, y, w, s, c, t, start, fam, gap); }
// letters slide up from behind a mask; returns x after the last letter
function maskedLetters(str, x, y, w, s, c, t, start, gap=.045, fam=FD, align='left'){
  ctx.font = `${w} ${s}px ${fam}`; ctx.textAlign='left';
  let cx = align==='center' ? x - ctx.measureText(str).width/2 : x;
  [...str].forEach((ch,i) => {
    const cw = ctx.measureText(ch).width;
    const p = E.outExpo(prog(t, start+i*gap, start+i*gap+.8));
    ctx.save(); ctx.beginPath(); ctx.rect(cx-6, y - s*1.05, cw+12, s*1.4); ctx.clip();
    ctx.fillStyle = c; ctx.fillText(ch, cx, y + (1-p)*s*1.4); ctx.restore();
    cx += cw;
  });
  return cx;
}
// letters drop in on springs with squash & stretch
function dropLetters(str, cx, y, w, s, colors, t, start, gap=.075, fam=FD){
  ctx.font = `${w} ${s}px ${fam}`;
  const ws = [...str].map(ch => ctx.measureText(ch).width), tot = ws.reduce((a,b)=>a+b,0);
  let x = cx - tot/2;
  [...str].forEach((ch,i) => {
    const p = prog(t, start + i*gap, start + i*gap + .9);
    if (p > 0){
      const s1 = E.spring(p), v = vel(E.spring, p);
      const sy = clamp(1 + v*.09, .62, 1.45), sx = 1/Math.sqrt(sy);
      ctx.save(); ctx.translate(x + ws[i]/2, y + lerp(-H*.7, 0, s1)); ctx.scale(sx, sy);
      ctx.fillStyle = colors[i % colors.length]; ctx.textAlign='center'; ctx.fillText(ch, 0, 0); ctx.restore();
    }
    x += ws[i];
  });
}
// decode / scramble effect (terminal style)
function decodeText(str, x, y, w, s, done, scramble, t, start, per=.055, fam=FD){
  const G = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789{}<>/=+#$%&';
  ctx.font = `${w} ${s}px ${fam}`; ctx.textAlign='left';
  let cx = x; const frame = Math.floor(t*28);
  [...str].forEach((ch,i) => {
    const appear = start + i*.02, resolve = start + .12 + i*per, cw = ctx.measureText(ch).width;
    if (t >= appear && ch !== ' '){
      const ok = t >= resolve;
      ctx.fillStyle = ok ? done : scramble[i % scramble.length];
      ctx.fillText(ok ? ch : G[Math.floor(hash(frame, i)*G.length)], cx, y);
    }
    cx += cw;
  });
  return cx;
}
// small chapter label, bottom-left (skip on vertical: platform UI covers it)
function caption(n, label, col, t, a, b){
  if (H > W) return;
  const p = prog(t, a, a+.5), q = prog(t, b-.35, b);
  if (p<=0 || q>=1) return;
  ctx.save(); ctx.globalAlpha = 1-q;
  text(n, 72, H-62, 600, 24, col, 'left', FM);
  ctx.globalAlpha = (1-q)*.75;
  text(label.slice(0, Math.round(label.length*E.outCubic(p))), 118, H-62, 400, 24, col, 'left', FM);
  ctx.restore();
}

/* ---------- transitions (call at the END of a scene; cover the frame with the next scene's bg) ---------- */
function wipeUp(u, a, b, c1, c2){            // two-layer rise, c2 = next background
  const p1 = E.inOutCubic(prog(u, a, b - .08)), p2 = E.inOutCubic(prog(u, a + .08, b));
  if (p1 > 0){ ctx.fillStyle = c1; ctx.fillRect(-W, H*(1-p1) - 2, W*3, H*2); }
  if (p2 > 0){ ctx.fillStyle = c2; ctx.fillRect(-W, H*(1-p2), W*3, H*2); }
}
function wipeLeft(u, a, b, c){ const p = E.inOutExpo(prog(u, a, b)); if (p>0){ ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-80, -80, (W+160)*p, H+160, 80); ctx.fill(); } }
function iris(u, a, b, x, y, c){ const p = E.inOutCubic(prog(u, a, b)); if (p>0) circle(x, y, Math.hypot(W, H)*1.15*p, c); }
function diag(u, a, b, c, edge){
  const p = E.inOutExpo(prog(u, a, b)); if (p<=0) return;
  const k = Math.max(W, H)*.5, x = lerp(-k*2, W + k*2, p);
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-10,-10); ctx.lineTo(x+k,-10); ctx.lineTo(x-k,H+10); ctx.lineTo(-10,H+10); ctx.closePath(); ctx.fill();
  if (edge){ ctx.fillStyle = edge; ctx.beginPath(); ctx.moveTo(x+k,-10); ctx.lineTo(x+k+40,-10); ctx.lineTo(x-k+40,H+10); ctx.lineTo(x-k,H+10); ctx.closePath(); ctx.fill(); }
}
function stripes(u, a, b, lead, c, n=8){     // horizontal stripes slide in, lead colour first
  const hh = H/n;
  for (let k=0;k<n;k++){
    const po = E.inOutCubic(prog(u, a + k*.035, a + .4 + k*.035)), pi = E.inOutCubic(prog(u, a + .1 + k*.035, b - .1 + k*.035));
    if (po>0){ ctx.fillStyle=lead; ctx.fillRect(lerp(-W,0,po), k*hh, W, hh+1); }
    if (pi>0){ ctx.fillStyle=c; ctx.fillRect(lerp(-W,0,pi), k*hh, W, hh+1); }
  }
}
function blocks(u, a, b, c, accent, n=16){  // grid of squares growing diagonally
  const cs = W/n, rows = Math.ceil(H/cs), span = (b - a) - .25;
  for (let j=0;j<rows;j++) for (let i=0;i<n;i++){
    const d = (i + j)/(n + rows)*span, p = E.inOutCubic(prog(u, a + d, a + d + .25));
    if (p<=0) continue;
    const s = cs*p*1.02;
    ctx.fillStyle = p < .98 && accent && (i*3+j)%11===0 ? accent : c;
    ctx.fillRect(i*cs + (cs-s)/2, j*cs + (cs-s)/2, s, s);
  }
}
