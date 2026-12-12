/* Ordrly promo reel: scenes for the vertical (1080x1920) Reels/Shorts outputs.
 * Engine helpers (bg, text, riseWords, maskedLetters, wipeUp, iris, diag, check, caption, E, prog, ...) come from engine/core.js. */
const C = { base:'#2B1A12', chili:'#E8412C', haldi:'#F5B700', mint:'#2FA36B', paper:'#FFF8EC', line:'#EADFCB', soft:'#C9B8A6', dark:'#1E120C' };
const FD = '"Fraunces", Georgia, serif';
const FU = '"Bricolage Grotesque", system-ui, sans-serif';
const FM = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const inr = n => '\u20B9' + Math.round(n).toLocaleString('en-IN');

function cMask(str, y, w, s, c, u, start, gap=.05){ return maskedLetters(str, W/2, y, w, s, c, u, start, gap, FD, 'center'); }
function wordmark(x, y, size, col, p){
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p);
  text('Ordrly', 0, 0, 800, size, col, 'center', FD);
  circle(width('Ordrly', 800, size, FD)/2 + size*.14, -size*.07, size*.105, C.chili);
  ctx.restore();
}
const L = 90; // left margin

/* 1 — the mess */
const PAINS = ['KOT missed','Cash vs UPI mismatch','Pay-later orders lost','Reports everywhere','Who has access?','Aggregator orders','Billing here, kitchen there','Outlets out of sync'];
const PPOS = PAINS.map((_,i) => ({ x: 330 + (i%2)*420 + (hash(i,1)-.5)*120, y: 640 + i*105 + hash(i,2)*30, r: (hash(i,3)-.5)*.3, c: [C.chili, C.haldi, C.paper, C.mint][i%4] }));
function sc1(u){
  bg(C.base);
  cRise('Running a restaurant', 420, 700, 78, C.paper, u, .2, FD, .07);
  cRise('gets messy.', 510, 700, 78, C.paper, u, .45, FD, .07);
  const suck = E.inExpo(prog(u, 3.4, 4.2));
  PAINS.forEach((p, i) => {
    const a = E.outBack(prog(u, .7 + i*.22, 1.2 + i*.22)); if (a<=0 || suck>=1) return;
    const jit = .4 + .6*prog(u, 2.2, 3.4);
    const jx = Math.sin(u*30 + i*3)*5*jit*(1-suck), jy = Math.cos(u*26 + i*5)*4*jit*(1-suck);
    const w = width(p, 600, 32, FM) + 60;
    const bx = clamp(PPOS[i].x, L + w/2, W - L - w/2);
    const x = lerp(bx, W/2, suck) + jx, y = lerp(PPOS[i].y, H/2 + 60, suck) + jy, s = a*(1-suck);
    ctx.save(); ctx.translate(x, y); ctx.rotate(PPOS[i].r*(1-suck) + suck*2.5); ctx.scale(s, s);
    rrect(-w/2, -38, w, 76, 38, PPOS[i].c);
    text(p, 0, 11, 600, 32, PPOS[i].c===C.paper || PPOS[i].c===C.haldi ? C.base : C.paper, 'center', FM);
    ctx.restore();
  });
  const hp = E.inCubic(prog(u, 3.3, 3.9));
  if (hp > 0){ ctx.fillStyle = C.base; ctx.fillRect(0, 320, W, 230*hp); }
  const rp = prog(u, 4.15, 5.0);
  if (rp>0 && rp<1){ ctx.strokeStyle = C.haldi; ctx.lineWidth = 26*(1-rp); ctx.beginPath(); ctx.arc(W/2, H/2+60, 40 + 1100*E.outExpo(rp), 0, TAU); ctx.stroke(); }
  circle(W/2, H/2 + 60, 40*E.outBack(prog(u, 4.1, 4.4))*(1 - prog(u, 4.6, 5)), C.chili);
}

/* 2 — reveal */
function sc2(u){
  bg(C.base);
  wordmark(W/2, 900, 220, C.paper, E.spring(prog(u, 0, 1.1)));
  cRise('The complete restaurant', 1020, 400, 52, C.soft, u, .8, FD, .06);
  cRise('operating system.', 1085, 400, 52, C.soft, u, 1.0, FD, .06);
  ['Dine-in','Takeaway','Delivery'].forEach((c, i) => {
    const p = E.outBack(prog(u, 1.7 + i*.15, 2.2 + i*.15)); if (p<=0) return;
    const w = width(c, 600, 30, FM) + 52, x = W/2 + (i-1)*260;
    ctx.save(); ctx.translate(x, 1200); ctx.scale(p,p); rrect(-w/2, -32, w, 64, 32, '#43302A'); text(c, 0, 10, 600, 30, C.paper, 'center', FM); ctx.restore();
  });
  iris(u, 3.4, 4, W/2 + width('Ordrly',800,220,FD)/2 + 31, 885, C.chili);
}

/* 3 — billing */
const ITEMS = [['Paneer Tikka',280],['Butter Naan',60],['Dal Makhani',240],['Veg Biryani',320],['Masala Chai',40],['Gulab Jamun',120]];
const PAYS = ['Cash','UPI','Card','Pay later'];
function sc3(u){
  bg(C.chili);
  maskedLetters('Bill in seconds.', L, 420, 800, 118, C.paper, u, .1, .04);
  riseWords('Dine-in, takeaway, delivery.', L + 4, 510, 500, 36, C.paper, u, .9);
  riseWords('Cash, UPI, card or pay later.', L + 4, 560, 500, 36, C.paper, u, 1.1);
  riseWords('Token numbers included.', L + 4, 610, 500, 36, C.paper, u, 1.3);
  const cp = E.spring(prog(u, .3, 1.6)), ex = E.inBack(prog(u, 5.2, 5.7));
  const cx = L, cy = 700, cw = W - 2*L, ch = 780;
  ctx.save(); ctx.translate(cx + cw/2, cy + ch/2 + (1-cp)*1200 - ex*1600); ctx.rotate((1-cp)*.12); ctx.translate(-cw/2, -ch/2);
  ctx.shadowColor = 'rgba(30,18,12,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
  rrect(0,0,cw,ch,32,C.paper); ctx.shadowColor='transparent';
  text('Table 04', 44, 72, 700, 40, C.base);
  rrect(cw-196, 34, 152, 50, 25, C.base); text('Dine-in', cw-120, 68, 600, 24, C.paper, 'center');
  ctx.fillStyle = C.line; ctx.fillRect(44, 112, cw-88, 3);
  let total = 0;
  ITEMS.forEach(([nm, pr], i) => {
    const st = 1.2 + i*.3, p = E.outExpo(prog(u, st, st+.6)); if (p<=0) return;
    total += pr*E.outCubic(prog(u, st, st+.4));
    const y = 170 + i*60;
    ctx.save(); ctx.globalAlpha = clamp(p*1.6); ctx.translate((1-p)*60, 0);
    text(nm, 44, y, 500, 32, C.base); text(inr(pr), cw-44, y, 600, 32, C.base, 'right'); ctx.restore();
  });
  ctx.fillStyle = C.line; ctx.fillRect(44, 520, cw-88, 3);
  text('Total', 44, 578, 700, 40, C.base);
  text(inr(total), cw-44, 580, 800, 50, C.base, 'right', FD);
  const hop = u < 3.3 ? -1 : u < 3.6 ? 0 : u < 3.9 ? 2 : 1;
  let px = 44;
  PAYS.forEach((p, i) => {
    const w = width(p, 600, 26, FU) + 44;
    const a = E.outBack(prog(u, 2.9 + i*.08, 3.3 + i*.08));
    if (a>0){ ctx.save(); ctx.translate(px + w/2, 638); ctx.scale(a, a);
      const on = i === hop; rrect(-w/2, -26, w, 52, 26, on ? C.base : C.line);
      text(p, 0, 9, 600, 26, on ? C.paper : C.base, 'center'); ctx.restore(); }
    px += w + 14;
  });
  const bp = prog(u, 4.2, 4.4), press = Math.sin(Math.PI*prog(u, 4.15, 4.4))*.04;
  ctx.save(); ctx.translate(cw/2, 718); ctx.scale(1-press, 1-press);
  rrect(-cw/2+44, -38, cw-88, 76, 38, bp>0 ? C.mint : C.base);
  if (bp < 1) text('Charge ' + inr(1060), 0, 12, 700, 32, C.paper, 'center');
  else { check(-20, 0, 40, C.paper, 8, E.outCubic(prog(u, 4.4, 4.8))); text('Paid', 50, 12, 700, 32, C.paper, 'center'); }
  ctx.restore(); ctx.restore();
  wipeUp(u, 5.3, 6, NX[0] || C.base, NX[1] || C.haldi);
}

/* 4 — payment modes */
const MODES = [
  ['Pay Now', ['Customer pays right away','Receipt and KOT print','Reports update instantly']],
  ['Pay Later', ['KOT prints, order stays live','Amount due is tracked','Receivables report updates']],
  ['Add Items', ['Add to the same order','New KOT for added items','No duplicate orders']],
];
function sc4(u){
  bg(C.haldi);
  riseWords('Pay now, pay later,', L, 400, 700, 70, C.base, u, .1, FD, .07);
  riseWords('or add items mid-meal.', L, 480, 700, 70, C.base, u, .35, FD, .07);
  MODES.forEach(([t, lines], i) => {
    const p = E.spring(prog(u, .6 + i*.25, 1.6 + i*.25)); if (p<=0) return;
    const lift = i===1 ? E.outBack(prog(u, 3.0, 3.5))*-16 : 0;
    const x = L + (1-p)*1100 + (i===1 ? E.outBack(prog(u,3.0,3.5))*-10 : 0), y = 560 + i*320 + lift, w = W - 2*L, h = 290;
    ctx.save(); ctx.globalAlpha = i!==1 ? 1 - .35*prog(u, 3.0, 3.4) : 1;
    rrect(x, y, w, h, 30, C.base);
    text(t, x + 40, y + 76, 800, 52, C.paper, 'left', FD);
    lines.forEach((l, k) => {
      const q = E.outExpo(prog(u, 1.4 + i*.25 + k*.18, 1.9 + i*.25 + k*.18)); if (q<=0) return;
      circle(x + 52, y + 133 + k*54, 9*q, [C.mint, C.chili, C.haldi][i]);
      text(l, x + 80 + (1-q)*20, y + 144 + k*54, 500, 32, C.paper);
    });
    ctx.restore();
    if (i===1){
      const b = E.outBack(prog(u, 3.2, 3.6));
      if (b>0){ ctx.save(); ctx.translate(x + w - 150, y + 66); ctx.rotate(-.05); ctx.scale(b,b);
        rrect(-130, -38, 260, 76, 38, C.chili); text('₹3,240 due', 0, 13, 700, 32, C.paper, 'center'); ctx.restore(); }
    }
  });
  diag(u, 4.3, 5, C.base, C.chili);
}

/* 5 — KOT + KDS */
const KOT = ['KOT #1042  Table 3','----------------','1 x Paneer Tikka','2 x Butter Naan','1 x Dal Makhani','1 x Veg Biryani'];
function kdsCard(x, y, id, sub, col, w=260){
  rrect(x, y, w, 104, 18, C.paper); rrect(x, y, 12, 104, [18,0,0,18], col);
  text(id, x + 30, y + 46, 700, 30, C.base); text(sub, x + 30, y + 84, 500, 24, '#6B5747');
}
function sc5(u){
  bg(C.base);
  riseWords('KOT prints.', L, 380, 700, 88, C.paper, u, .1, FD, .07);
  riseWords('Kitchen knows.', L, 475, 700, 88, C.paper, u, .3, FD, .07);
  riseWords('Add-on KOTs. Station routing. Custom templates.', L + 4, 540, 500, 30, C.soft, u, 1.8, FU, .05);
  const pw = 440, px = W/2 - pw/2, py = 600;
  rrect(px, py, pw, 140, 26, '#43302A'); rrect(px + 40, py + 104, pw - 80, 14, 7, C.dark);
  const fp = prog(u, .8, 2.6);
  circle(px + pw - 46, py + 42, 10, fp>0 && fp<1 && Math.floor(u*8)%2 ? C.mint : '#6B5747');
  const TH = 400, th = TH*fp, jig = fp>0 && fp<1 ? Math.sin(u*90)*1.5 : 0;
  if (th > 0){
    ctx.save(); ctx.beginPath(); ctx.rect(px + 50, py + 111, pw - 100, th); ctx.clip();
    const tx = px + 60 + jig, ty = py + 111;
    ctx.fillStyle = C.paper; ctx.fillRect(tx - 10, ty, pw - 120, TH);
    ctx.fillStyle = C.base; ctx.beginPath(); ctx.moveTo(tx-10, ty+TH);
    for (let k=0;k<=20;k++) ctx.lineTo(tx - 10 + k*((pw-120)/20), ty + TH - (k%2 ? 12 : 0));
    ctx.lineTo(tx + pw, ty + TH + 20); ctx.lineTo(tx - 10, ty + TH + 20); ctx.fill();
    KOT.forEach((l, i) => text(l, tx + 16, ty + 62 + i*52, i ? 500 : 800, 25, C.base, 'left', FM));
    ctx.restore();
  }
  const bx = L, by = 1150, colW = 304, cw = 268;
  ['Preparing','Ready','Served'].forEach((h, i) => {
    const a = E.outExpo(prog(u, .4 + i*.12, 1.1 + i*.12)); ctx.globalAlpha = a;
    rrect(bx + i*colW, by, colW - 18, 410, 24, '#3A261C');
    text(h, bx + i*colW + 22, by + 50, 700, 26, [C.chili, C.haldi, C.mint][i], 'left', FM); ctx.globalAlpha = 1;
  });
  const ca = E.outBack(prog(u, 1.2, 1.6));
  if (ca > 0){ ctx.globalAlpha = ca; kdsCard(bx + colW + 9, by + 80, '#1043', 'Takeaway', C.haldi, cw); kdsCard(bx + 9, by + 210, '#1044', 'Delivery', C.chili, cw); ctx.globalAlpha = 1; }
  const c0 = E.outBack(prog(u, 2.5, 2.9));
  if (c0 > 0){
    const m1 = E.inOutCubic(prog(u, 3.3, 3.9)), m2 = E.inOutCubic(prog(u, 4.3, 4.9));
    const x = bx + 9 + (m1 + m2)*colW, lift = Math.sin(Math.PI*m1)*-40 + Math.sin(Math.PI*m2)*-40;
    const y = lerp(lerp(by + 80, by + 210, m1), by + 80, m2);
    ctx.save(); ctx.translate(x + cw/2, y + 52 + lift); ctx.scale(c0, c0); ctx.rotate((m1 - m1*m1 + m2 - m2*m2)*.3);
    kdsCard(-cw/2, -52, '#1042', 'Table 3', [C.chili, C.haldi, C.mint][Math.round(m1 + m2)], cw); ctx.restore();
  }
  wipeLeft(u, 5.3, 6, C.mint);
}

/* 6 — QR ordering */
const QR = (() => { const n = 21, g = []; for (let j=0;j<n;j++){ g.push([]); for (let i=0;i<n;i++){
  const inF = (a,b) => i>=a && i<a+7 && j>=b && j<b+7; let v = hash(i*3, j*7) > .5;
  for (const [a,b] of [[0,0],[14,0],[0,14]]) if (inF(a,b)){ const x=i-a, y=j-b; v = x===0||y===0||x===6||y===6||(x>=2&&x<=4&&y>=2&&y<=4); }
  g[j].push(v); } } return g; })();
function sc6(u){
  bg(C.mint);
  riseWords('Scan. Order.', L, 400, 800, 112, C.base, u, .4, FD, .12);
  riseWords('Done.', L + width('Scan. Order. ',800,112,FD), 400, 800, 112, C.paper, u, .7, FD);
  if (width('Scan. Order. Done.',800,112,FD) > W - 2*L){}
  riseWords('Guests order from a table QR.', L + 4, 470, 500, 36, C.base, u, 1.1);
  riseWords('Orders go straight to POS and kitchen.', L + 4, 520, 500, 36, C.base, u, 1.3);
  const pp = E.spring(prog(u, .1, 1.2));
  const pw = 420, ph = 800, px = W/2 - pw/2, py = lerp(2000, 610, pp);
  rrect(px, py, pw, ph, 58, C.base); rrect(px + 16, py + 16, pw - 32, ph - 32, 44, C.paper); rrect(px + pw/2 - 50, py + 30, 100, 24, 12, C.base);
  const scanned = prog(u, 1.9, 2.2);
  if (scanned < 1){
    ctx.globalAlpha = 1 - scanned;
    const qs = 13, qx = px + pw/2 - 21*qs/2, qy = py + 220;
    QR.forEach((row, j) => row.forEach((v, i) => { if (v){ ctx.fillStyle = C.base; ctx.fillRect(qx + i*qs, qy + j*qs, qs, qs); } }));
    text('Table 3', px + pw/2, py + 150, 700, 38, C.base, 'center');
    const sl = Math.sin(u*4)*.5 + .5; ctx.fillStyle = C.chili; ctx.fillRect(qx - 16, qy + sl*21*qs, 21*qs + 32, 6);
    ctx.globalAlpha = 1;
  }
  if (scanned > 0){
    ctx.globalAlpha = scanned;
    text('Menu', px + 50, py + 150, 800, 42, C.base, 'left', FD);
    let cart = 0;
    [['Paneer Tikka',2.6],['Veg Biryani',2.9],['Masala Chai',3.2]].forEach(([m, tap], i) => {
      const a = E.outExpo(prog(u, 2.1 + i*.12, 2.6 + i*.12));
      const pr = Math.sin(Math.PI*prog(u, tap, tap + .2))*.25; if (u > tap + .1) cart++;
      ctx.save(); ctx.globalAlpha = scanned*a; ctx.translate(0, (1-a)*30);
      rrect(px + 44, py + 200 + i*110, pw - 88, 90, 20, '#F1E6D2'); text(m, px + 70, py + 256 + i*110, 600, 30, C.base);
      ctx.translate(px + pw - 82, py + 245 + i*110); ctx.scale(1+pr, 1+pr);
      circle(0, 0, 24, u > tap + .1 ? C.base : C.mint); text(u > tap + .1 ? '1' : '+', 0, 10, 700, 30, C.paper, 'center'); ctx.restore();
    });
    const op = E.outBack(prog(u, 3.5, 3.9));
    rrect(px + 44, py + 600, pw - 88, 84, 42, op > 0 ? C.base : '#D9CBB5');
    if (op <= 0) text(`Place order (${cart})`, px + pw/2, py + 652, 700, 30, C.base, 'center');
    else { check(px + pw/2 - 118, py + 642, 28, C.mint, 7, prog(u, 3.6, 3.9)); text('Sent to kitchen', px + pw/2 + 20, py + 652, 700, 28, C.paper, 'center'); }
    ctx.globalAlpha = 1;
  }
  iris(u, 4.35, 5, W - 100, 300, C.paper);
}

/* 7 — offline-first */
function wifi(x, y, s, c, off){
  ctx.strokeStyle = c; ctx.lineWidth = s*.12; ctx.lineCap='round';
  [1,.66,.33].forEach(r => { ctx.beginPath(); ctx.arc(x, y, s*r, Math.PI*1.25, Math.PI*1.75); ctx.stroke(); });
  circle(x, y - s*.02, s*.08, c);
  if (off > 0){ ctx.strokeStyle = C.chili; ctx.lineWidth = s*.12; ctx.beginPath(); ctx.moveTo(x - s*.7, y - s*1.1); ctx.lineTo(lerp(x - s*.7, x + s*.7, off), lerp(y - s*1.1, y + s*.2, off)); ctx.stroke(); }
}
function cloud(x, y, s, c){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - s*.4, y, s*.38, 0, TAU); ctx.arc(x + s*.05, y - s*.25, s*.5, 0, TAU); ctx.arc(x + s*.5, y + s*.02, s*.36, 0, TAU); ctx.fill(); ctx.fillRect(x - s*.4, y, s*.9, s*.38); }
function sc7(u){
  bg(C.paper);
  riseWords('Internet down?', L, 400, 700, 92, C.base, u, .1, FD, .07);
  riseWords('Keep billing.', L, 500, 700, 92, C.chili, u, .3, FD, .07);
  riseWords('The desktop POS saves orders locally', L + 4, 570, 400, 32, '#6B5747', u, .6, FU, .03);
  riseWords('and syncs when you are back online.', L + 4, 615, 400, 32, '#6B5747', u, .8, FU, .03);
  const off = E.outCubic(prog(u, 1.0, 1.3)), on = prog(u, 3.0, 3.15);
  wifi(290, 860, 130, C.base, off*(1-on));
  const st = on > 0 ? ['Back online', C.mint] : off > 0 ? ['Offline', C.chili] : ['Online', C.mint];
  const sw = width(st[0], 700, 30, FU) + 56;
  rrect(290 - sw/2, 920, sw, 64, 32, st[1]); text(st[0], 290, 962, 700, 30, C.paper, 'center');
  const cp = E.outBack(prog(u, .4, .8));
  ctx.save(); ctx.translate(780, 840); ctx.scale(cp, cp); cloud(0, 0, 190, '#E3D5C2'); text('Cloud', 0, 66, 600, 30, C.base, 'center'); ctx.restore();
  [0,1,2].forEach(i => {
    const a = E.outBack(prog(u, 1.5 + i*.45, 1.9 + i*.45)); if (a<=0) return;
    const fly = E.inOutCubic(prog(u, 3.2 + i*.15, 3.8 + i*.15));
    const x0 = W/2, y0 = 1110 + i*120;
    const x = lerp(x0, 780, fly), y = lerp(y0, 850, fly) - Math.sin(Math.PI*fly)*100;
    const s = a*(1 - fly*.7); ctx.globalAlpha = 1 - prog(u, 3.7 + i*.15, 3.8 + i*.15);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rrect(-300, -48, 600, 96, 24, C.base); text(`Order #${1051+i}`, -264, 11, 700, 32, C.paper, 'left', FM);
    text('saved offline', 264, 11, 500, 26, C.haldi, 'right', FM); ctx.restore(); ctx.globalAlpha = 1;
  });
  const dn = prog(u, 4.0, 4.3);
  if (dn > 0){ ctx.globalAlpha = dn; const t1 = 'Synced. No duplicate orders.'; const tw = width(t1,700,40,FU);
    check(W/2 - tw/2 - 10, 1240, 42, C.mint, 9, prog(u, 4.0, 4.4)); text(t1, W/2 + 30, 1254, 700, 40, C.base, 'center'); ctx.globalAlpha = 1; }
  wipeUp(u, 4.3, 5, NX[0] || C.chili, NX[1] || C.base);
}

/* 8 — hardware */
function sc8(u){
  bg(C.base);
  riseWords('Works with the printers', L, 400, 700, 74, C.paper, u, .1, FD, .07);
  riseWords('you already have.', L, 485, 700, 74, C.paper, u, .4, FD, .07);
  const tiles = ['Receipt printers','KOT per station','58mm and 80mm paper','Cash drawer kick'];
  tiles.forEach((label, i) => {
    const p = E.spring(prog(u, .6 + i*.2, 1.5 + i*.2)); if (p<=0) return;
    const w = 435, h = 430, x = L + (i%2)*(w + 30), y = 570 + Math.floor(i/2)*(h + 30);
    ctx.save(); ctx.translate(x + w/2, y + h/2 + (1-p)*400); ctx.scale(p, p); ctx.translate(-w/2, -h/2);
    rrect(0, 0, w, h, 28, '#3A261C');
    const cx = w/2, cy = 180;
    if (i === 0){ rrect(cx-110, cy-30, 220, 110, 20, C.paper); const f = prog(u, 1.4, 2.4); rrect(cx-70, cy-30-110*f, 140, 110*f+10, 6, '#FFFFFF'); ctx.fillStyle=C.line; for(let k=0;k<4;k++) if (110*f > 20+k*22) ctx.fillRect(cx-50, cy-50-k*22, 100 - (k%2)*30, 6); }
    if (i === 1){ ['Grill','Tandoor','Bar'].forEach((s,k) => { const q = E.outBack(prog(u, 1.6 + k*.15, 1.9 + k*.15)); rrect(cx - 160 + k*115, cy - 40, 100, 90, 14, C.paper); ctx.globalAlpha=q; text(s, cx - 110 + k*115, cy + 85, 600, 24, C.soft, 'center', FM); ctx.globalAlpha=1; rrect(cx - 140 + k*115, cy - 10, 60, 10*q+4, 3, C.chili); }); }
    if (i === 2){ const g = E.outExpo(prog(u, 1.8, 2.6)); rrect(cx - 120, cy + 70 - 170*g, 90, 170*g, 8, C.paper); rrect(cx + 10, cy + 70 - 170*g, 120, 170*g, 8, C.paper); text('58', cx - 75, cy + 110, 700, 26, C.soft, 'center', FM); text('80', cx + 70, cy + 110, 700, 26, C.soft, 'center', FM); }
    if (i === 3){ const kick = E.outBack(prog(u, 2.6, 2.9)) * (1 - E.inOutCubic(prog(u, 3.8, 4.2)));
      rrect(cx - 130, cy - 70, 260, 70, 12, C.paper); rrect(cx - 130, cy + 4 + kick*30, 260, 80, 12, C.haldi);
      if (kick > .2){ ['#E3D5C2','#C9B8A6','#E3D5C2'].forEach((c,k) => circle(cx - 60 + k*60, cy + 30 + kick*30, 18, c)); }
      rrect(cx - 30, cy + 34 + kick*30, 60, 10, 5, C.base); }
    text(label, w/2, h - 60, 600, 32, C.paper, 'center');
    ctx.restore();
  });
  cRise('Silent desktop printing, plus thermal PDF export.', 1520, 500, 32, C.soft, u, 2.4, FU, .05);
  wipeUp(u, 4.3, 5, C.mint, C.haldi);
}

/* 9 — reports */
function sc9(u){
  bg(C.haldi);
  text("Today's sales", L, 380, 600, 36, C.base, 'left', FM);
  const sp = E.outExpo(prog(u, .3, 2.0));
  text(inr(48920*sp), L - 8, 560, 800, 180, C.base, 'left', FD);
  const gp = E.outBack(prog(u, 1.8, 2.2));
  if (gp>0){ ctx.save(); ctx.translate(L + 100, 640); ctx.scale(gp,gp); rrect(-100,-34,200,68,34,C.mint); text('+12.4%', 0, 12, 700, 32, C.paper, 'center'); ctx.restore(); }
  [['Orders', 186, n => String(Math.round(n))], ['Avg order', 263, inr], ['Pay later due', 3240, inr]].forEach(([l, v, fmt], i) => {
    const p = E.outExpo(prog(u, .8 + i*.2, 2.2 + i*.2)); if (p<=0) return;
    const x = L + i*310; ctx.globalAlpha = clamp(p*2);
    text(fmt(v*p), x, 800, 800, 62, C.base, 'left', FD); text(l, x, 846, 500, 28, C.base, 'left', FM); ctx.globalAlpha = 1;
  });
  const vals = [.45,.6,.52,.7,.66,.82,1], base = 1320;
  vals.forEach((v, i) => {
    const p = E.outBack(prog(u, .6 + i*.12, 1.4 + i*.12)); const h = 380*v*Math.max(0,p), x = L + 10 + i*126;
    rrect(x, base - h, 84, Math.max(h, .1), 16, i === 6 ? C.chili : C.base);
  });
  ctx.fillStyle = C.base; ctx.fillRect(L, base, W - 2*L, 4);
  let cx = L;
  ['GST report','CSV','Excel','PDF'].forEach((c, i) => {
    const w = width(c, 600, 28, FM) + 44;
    const p = E.outBack(prog(u, 2.6 + i*.15, 3.0 + i*.15));
    if (p>0){ ctx.save(); ctx.translate(cx + w/2, 1410); ctx.scale(p,p);
      rrect(-w/2, -30, w, 60, 30, i ? C.paper : C.base); text(c, 0, 10, 600, 28, i ? C.base : C.paper, 'center', FM); ctx.restore(); }
    cx += w + 14;
  });
  riseWords('Sales, GST, items, cash drawer,', L + 4, 1500, 500, 32, C.base, u, 3.0, FU, .04);
  riseWords('receivables and daily closing.', L + 4, 1545, 500, 32, C.base, u, 3.2, FU, .04);
  iris(u, 4.35, 5, L + 10 + 6*126 + 42, base - 380, C.base);
}

/* 10 — roles */
const ROLES = [['Owner','Every brand, outlet and report'],['Manager','Operations, staff, menu'],['Cashier','POS billing, receipts, cash'],['Waiter','Table orders, KOT, serving'],['Kitchen staff','KDS view, mark prepared'],['Accountant','Sales, GST, receivables'],['Admin','Users, settings, diagnostics']];
function sc10(u){
  bg(C.base);
  riseWords('The right access', L, 400, 700, 84, C.paper, u, .1, FD, .07);
  riseWords('for every role.', L, 495, 700, 84, C.paper, u, .35, FD, .07);
  const cx = W/2, cy = 1010, rx = 330, ry = 340;
  const hp = E.spring(prog(u, .4, 1.3));
  const hl = u < 2.2 ? -1 : [2, 4, 5][Math.min(2, Math.floor((u - 2.2)/.75))];
  ROLES.forEach(([r], i) => {
    const a = -Math.PI/2 + i/7*TAU + u*.05;
    const x = cx + Math.cos(a)*rx, y = cy + Math.sin(a)*ry;
    const lp = E.inOutCubic(prog(u, .8 + i*.1, 1.3 + i*.1));
    if (lp>0){ ctx.strokeStyle = i===hl ? C.haldi : '#5A4034'; ctx.lineWidth = i===hl ? 5 : 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(lerp(cx, x, lp), lerp(cy, y, lp)); ctx.stroke(); }
    const p = E.outBack(prog(u, 1.1 + i*.1, 1.5 + i*.1)); if (p<=0) return;
    const w = width(r, 700, 30, FU) + 52;
    ctx.save(); ctx.translate(clamp(x, L + w/2, W - L - w/2), y); ctx.scale(p*(i===hl ? 1.12 : 1), p*(i===hl ? 1.12 : 1));
    rrect(-w/2, -34, w, 68, 34, i===hl ? C.haldi : C.paper); text(r, 0, 11, 700, 30, C.base, 'center'); ctx.restore();
  });
  wordmark(cx, cy + 28, 84, C.paper, hp);
  if (hl >= 0){
    const k = Math.min(2, Math.floor((u - 2.2)/.75)), fade = E.outCubic(prog(u, 2.2 + k*.75, 2.5 + k*.75));
    ctx.globalAlpha = fade; text(ROLES[hl][0] + ': ' + ROLES[hl][1], L + 4, 575, 600, 36, C.haldi); ctx.globalAlpha = 1;
  }
  riseWords('Multi-outlet: brands, outlets, staff and', L + 4, 1480, 500, 32, C.soft, u, 3.2, FU, .03);
  riseWords('outlet-wise reports in one place.', L + 4, 1525, 500, 32, C.soft, u, 3.4, FU, .03);
  diag(u, 4.3, 5, C.chili, C.haldi);
}

/* 11 — built for */
const TYPES = ['Restaurants','Cafés','Cloud kitchens','QSRs','Food courts','Franchise chains'];
function sc11(u){
  bg(C.chili);
  maskedLetters('Built for', L, 860, 800, 150, C.paper, u, .05, .05);
  const slot = (u - .5)/.55, k = Math.floor(slot), f = slot - k;
  const yb = 1010, s = 104;
  ctx.save(); ctx.beginPath(); ctx.rect(0, yb - s*1.05, W, s*1.4); ctx.clip();
  if (u > .5){
    const kk = Math.min(k, TYPES.length - 1), done = k >= TYPES.length - 1;
    const m = done ? 1 : E.inOutCubic(clamp((f - .55)/.45));
    text(TYPES[kk], L, yb - m*s*1.4 + (k===0 ? (1-E.outExpo(clamp(f*2)))*s*1.4 : 0), 800, s, C.haldi, 'left', FD);
    if (!done) text(TYPES[kk+1], L, yb + (1-m)*s*1.4, 800, s, C.haldi, 'left', FD);
  }
  ctx.restore();
  riseWords('One outlet or a hundred,', L + 4, 1130, 500, 40, C.paper, u, 1.2, FU, .04);
  riseWords('Ordrly adapts to how you work.', L + 4, 1182, 500, 40, C.paper, u, 1.4, FU, .04);
  wipeUp(u, 3.8, 4.5, C.haldi, C.base);
}

/* 12 — end card */
function sc12(u){
  bg(C.base);
  const out = E.inCubic(prog(u, 4.1, 4.5));
  ctx.save(); ctx.globalAlpha = 1 - out;
  wordmark(W/2, 800, 210, C.paper, E.spring(prog(u, .05, 1.0)));
  cRise('Restaurant POS', 920, 400, 58, C.soft, u, .5, FD, .06);
  cRise('built for India.', 990, 400, 58, C.soft, u, .65, FD, .06);
  const rows = [['GST billing','KOT & KDS','QR ordering'],['Offline-first','Multi-outlet','Reports']];
  ctx.font = `600 26px ${FM}`;
  rows.forEach((row, r) => {
    const ws = row.map(c => { ctx.font = `600 26px ${FM}`; return ctx.measureText(c).width + 44; }), tot = ws.reduce((a,b)=>a+b+14, -14);
    let x = W/2 - tot/2;
    row.forEach((c, i) => {
      const p = E.outBack(prog(u, .9 + (r*3+i)*.08, 1.3 + (r*3+i)*.08));
      if (p>0){ ctx.save(); ctx.translate(x + ws[i]/2, 1090 + r*72); ctx.scale(p,p); rrect(-ws[i]/2, -28, ws[i], 56, 28, '#43302A'); text(c, 0, 9, 600, 26, C.paper, 'center', FM); ctx.restore(); }
      x += ws[i] + 14;
    });
  });
  const cp = E.outExpo(prog(u, 1.5, 2.1));
  ctx.globalAlpha = (1-out)*cp;
  text('Plans start at just ₹499/month.', W/2, 1290 + (1-cp)*20, 600, 42, C.paper, 'center');
  text('Book a demo', W/2, 1370 + (1-cp)*20, 500, 32, C.soft, 'center');
  const lbl = 'ordrly.vyskatech.com';
  const uw = width(lbl, 700, 44, FU) + 80;
  rrect(W/2 - uw/2, 1400 + (1-cp)*20, uw, 88, 44, C.haldi);
  text(lbl, W/2, 1459 + (1-cp)*20, 700, 44, C.base, 'center');
  ctx.restore();
}


/* ---------- cuts ---------- */
const CUTS = {
  '60': { scenes: [[sc1,5],[sc2,4],[sc3,6],[sc4,5],[sc5,6],[sc6,5],[sc7,5],[sc8,5],[sc9,5],[sc10,5],[sc11,4.5],[sc12,4.5]] },
  // 30s: eight strongest scenes at 1.4x; NX overrides the wipe colours where the next scene changed
  '30': { length: 30, scenes: [[sc1,5,1.4],[sc2,4,1.45],[sc3,6,1.4,[C.haldi,C.base]],[sc5,6,1.4],[sc6,5,1.4],[sc7,5,1.4,[C.base,C.haldi]],[sc9,5,1.4],[sc12,4.5]] },
};
