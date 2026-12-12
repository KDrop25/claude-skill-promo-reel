/* Ordrly promo reel: scenes for the landscape (1920x1080) outputs.
 * Engine helpers (bg, text, riseWords, maskedLetters, wipeUp, iris, diag, check, caption, E, prog, ...) come from engine/core.js. */
const C = { base:'#2B1A12', chili:'#E8412C', haldi:'#F5B700', mint:'#2FA36B', paper:'#FFF8EC', line:'#EADFCB', soft:'#C9B8A6', dark:'#1E120C' };
const FD = '"Fraunces", Georgia, serif';
const FU = '"Bricolage Grotesque", system-ui, sans-serif';
const FM = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const inr = n => '\u20B9' + Math.round(n).toLocaleString('en-IN');

function heading(str, x, y, s, c, u, start, fam=FD, w=700){ riseWords(str, x, y, w, s, c, u, start, fam, .07); }
function wordmark(x, y, size, col, p){
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p);
  text('Ordrly', 0, 0, 800, size, col, 'center', FD);
  circle(width('Ordrly', 800, size, FD)/2 + size*.14, -size*.07, size*.105, C.chili);
  ctx.restore();
}

/* 1 — the mess (d 5, base) */
const PAINS = ['KOT missed','Cash vs UPI mismatch','Pay-later orders lost','Reports everywhere','Who has access?','Aggregator orders','Billing here, kitchen there','Outlets out of sync'];
const PPOS = PAINS.map((_,i) => ({ x: 300 + ((i*0.37 + hash(i,1)*.3) % 1)*1320, y: 330 + (i%4)*150 + hash(i,2)*40, r: (hash(i,3)-.5)*.35, c: [C.chili, C.haldi, C.paper, C.mint][i%4] }));
function sc1(u){
  bg(C.base);
  heading('Running a restaurant gets messy.', W/2 - width('Running a restaurant gets messy.',700,72,FD)/2, 190, 72, C.paper, u, .2);
  const suck = E.inExpo(prog(u, 3.4, 4.2));
  ctx.globalAlpha = 1 - suck; ctx.fillStyle = C.paper; ctx.globalAlpha = 1;
  PAINS.forEach((p, i) => {
    const a = E.outBack(prog(u, .7 + i*.22, 1.2 + i*.22)); if (a<=0 || suck>=1) return;
    const jit = .4 + .6*prog(u, 2.2, 3.4);
    const jx = Math.sin(u*30 + i*3)*5*jit*(1-suck), jy = Math.cos(u*26 + i*5)*4*jit*(1-suck);
    const x = lerp(PPOS[i].x, W/2, suck) + jx, y = lerp(PPOS[i].y, H/2 + 60, suck) + jy;
    const s = a*(1-suck), w = width(p, 600, 34, FM) + 64;
    ctx.save(); ctx.translate(x, y); ctx.rotate(PPOS[i].r*(1-suck) + suck*2.5); ctx.scale(s, s);
    rrect(-w/2, -40, w, 80, 40, PPOS[i].c);
    text(p, 0, 12, 600, 34, PPOS[i].c===C.paper || PPOS[i].c===C.haldi ? C.base : C.paper, 'center', FM);
    ctx.restore();
  });
  const hp = E.inCubic(prog(u, 3.3, 3.9));
  if (hp > 0){ ctx.fillStyle = C.base; ctx.fillRect(0, 100, W, 130*hp); }
  const rp = prog(u, 4.15, 5.0);
  if (rp>0 && rp<1){ ctx.strokeStyle = C.haldi; ctx.lineWidth = 26*(1-rp); ctx.beginPath(); ctx.arc(W/2, H/2+60, 40 + 900*E.outExpo(rp), 0, TAU); ctx.stroke(); }
  circle(W/2, H/2 + 60, 40*E.outBack(prog(u, 4.1, 4.4))*(1 - prog(u, 4.6, 5)), C.chili);
  caption('01', 'sound familiar?', C.soft, u, .6, 3.4);
}

/* 2 — reveal (d 4, base) */
function sc2(u){
  bg(C.base);
  wordmark(W/2, H/2 + 20, 260, C.paper, E.spring(prog(u, 0, 1.1)));
  const t1 = 'The complete restaurant operating system.';
  riseWords(t1, W/2 - width(t1,400,50,FD)/2, H/2 + 140, 400, 50, C.soft, u, .8, FD, .06);
  ['Dine-in','Takeaway','Delivery'].forEach((c, i) => {
    const p = E.outBack(prog(u, 1.7 + i*.15, 2.2 + i*.15)); if (p<=0) return;
    const w = width(c, 600, 30, FM) + 52, x = W/2 + (i-1)*250;
    ctx.save(); ctx.translate(x, H/2 + 240); ctx.scale(p,p); rrect(-w/2, -32, w, 64, 32, '#43302A'); text(c, 0, 10, 600, 30, C.paper, 'center', FM); ctx.restore();
  });
  iris(u, 3.4, 4, W/2 + width('Ordrly',800,260,FD)/2 + 36, H/2 + 2, C.chili);
}

/* 3 — billing (d 6, chili) */
const ITEMS = [['Paneer Tikka',280],['Butter Naan',60],['Dal Makhani',240],['Veg Biryani',320],['Masala Chai',40],['Gulab Jamun',120]];
const PAYS = ['Cash','UPI','Card','Pay later'];
function sc3(u){
  bg(C.chili);
  maskedLetters('Bill in', 150, 400, 800, 140, C.paper, u, .1, .06);
  maskedLetters('seconds.', 150, 540, 800, 140, C.paper, u, .3, .06);
  riseWords('Dine-in, takeaway, delivery.', 156, 630, 500, 40, C.paper, u, .9);
  riseWords('Cash, UPI, card or pay later.', 156, 686, 500, 40, C.paper, u, 1.1);
  riseWords('Token numbers included.', 156, 742, 500, 40, C.paper, u, 1.3);
  const cp = E.spring(prog(u, .3, 1.6)), ex = E.inBack(prog(u, 5.2, 5.7));
  const cx = 930, cy = 140, cw = 840, ch = 800;
  ctx.save(); ctx.translate(cx + cw/2, cy + ch/2 + (1-cp)*800 - ex*1200); ctx.rotate((1-cp)*.12); ctx.translate(-cw/2, -ch/2);
  ctx.shadowColor = 'rgba(30,18,12,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
  rrect(0,0,cw,ch,32,C.paper); ctx.shadowColor='transparent';
  text('Table 04', 44, 72, 700, 40, C.base);
  rrect(cw-196, 34, 152, 50, 25, C.base); text('Dine-in', cw-120, 68, 600, 24, C.paper, 'center');
  ctx.fillStyle = C.line; ctx.fillRect(44, 112, cw-88, 3);
  let total = 0;
  ITEMS.forEach(([nm, pr], i) => {
    const st = 1.2 + i*.3, p = E.outExpo(prog(u, st, st+.6)); if (p<=0) return;
    total += pr*E.outCubic(prog(u, st, st+.4));
    const y = 172 + i*62;
    ctx.save(); ctx.globalAlpha = clamp(p*1.6); ctx.translate((1-p)*60, 0);
    text(nm, 44, y, 500, 32, C.base); text(inr(pr), cw-44, y, 600, 32, C.base, 'right'); ctx.restore();
  });
  ctx.fillStyle = C.line; ctx.fillRect(44, 550, cw-88, 3);
  text('Total', 44, 608, 700, 40, C.base);
  text(inr(total), cw-44, 610, 800, 50, C.base, 'right', FD);
  const hop = u < 3.3 ? -1 : u < 3.6 ? 0 : u < 3.9 ? 2 : 1;
  let px = 44;
  PAYS.forEach((p, i) => {
    const w = width(p, 600, 26, FU) + 44;
    const a = E.outBack(prog(u, 2.9 + i*.08, 3.3 + i*.08));
    if (a>0){ ctx.save(); ctx.translate(px + w/2, 664); ctx.scale(a, a);
      const on = i === hop; rrect(-w/2, -26, w, 52, 26, on ? C.base : C.line);
      text(p, 0, 9, 600, 26, on ? C.paper : C.base, 'center'); ctx.restore(); }
    px += w + 16;
  });
  const bp = prog(u, 4.2, 4.4), press = Math.sin(Math.PI*prog(u, 4.15, 4.4))*.04;
  ctx.save(); ctx.translate(cw/2, 742); ctx.scale(1-press, 1-press);
  rrect(-cw/2+44, -38, cw-88, 76, 38, bp>0 ? C.mint : C.base);
  if (bp < 1) text('Charge ' + inr(1060), 0, 12, 700, 32, C.paper, 'center');
  else { check(-20, 0, 40, C.paper, 8, E.outCubic(prog(u, 4.4, 4.8))); text('Paid', 50, 12, 700, 32, C.paper, 'center'); }
  ctx.restore(); ctx.restore();
  caption('02', 'smart POS billing', C.paper, u, .3, 5.4);
  wipeUp(u, 5.3, 6, C.base, C.haldi);
}

/* 4 — payment modes (d 5, haldi) */
const MODES = [
  ['Pay Now', ['Customer pays right away','Receipt and KOT print','Reports update instantly']],
  ['Pay Later', ['KOT prints, order stays live','Amount due is tracked','Receivables report updates']],
  ['Add Items', ['Add to the same order','New KOT for added items','No duplicate orders']],
];
function sc4(u){
  bg(C.haldi);
  heading('Pay now, pay later, or add items mid-meal.', 150, 200, 66, C.base, u, .1);
  MODES.forEach(([t, lines], i) => {
    const p = E.spring(prog(u, .6 + i*.25, 1.6 + i*.25)); if (p<=0) return;
    const lift = i===1 ? E.outBack(prog(u, 3.0, 3.5))*-30 : 0;
    const x = 150 + i*560, y = 300 + (1-p)*700 + lift, w = 520, h = 470;
    ctx.save(); ctx.globalAlpha = i!==1 ? 1 - .35*prog(u, 3.0, 3.4) : 1;
    rrect(x, y, w, h, 30, C.base);
    text(t, x + 40, y + 90, 800, 56, C.paper, 'left', FD);
    lines.forEach((l, k) => {
      const q = E.outExpo(prog(u, 1.4 + i*.25 + k*.18, 1.9 + i*.25 + k*.18)); if (q<=0) return;
      ctx.globalAlpha *= 1; 
      circle(x + 52, y + 178 + k*80, 9*q, [C.mint, C.chili, C.haldi][i]);
      text(l, x + 80 + (1-q)*20, y + 189 + k*80, 500, 30, C.paper);
    });
    ctx.restore();
    if (i===1){
      const b = E.outBack(prog(u, 3.2, 3.6));
      if (b>0){ ctx.save(); ctx.translate(x + w - 30, y + 20); ctx.rotate(.08); ctx.scale(b,b);
        rrect(-130, -38, 260, 76, 38, C.chili); text('₹3,240 due', 0, 13, 700, 32, C.paper, 'center'); ctx.restore(); }
    }
  });
  caption('03', 'payment flows that fit real restaurants', C.base, u, .3, 4.4);
  diag(u, 4.3, 5, C.base, C.chili);
}

/* 5 — KOT + KDS (d 6, base) */
const KOT = ['KOT #1042  Table 3','------------------','1 x Paneer Tikka','2 x Butter Naan','1 x Dal Makhani','1 x Veg Biryani'];
function kdsCard(x, y, id, sub, col){
  rrect(x, y, 300, 110, 18, C.paper); rrect(x, y, 12, 110, [18,0,0,18], col);
  text(id, x + 34, y + 48, 700, 32, C.base); text(sub, x + 34, y + 88, 500, 26, '#6B5747');
}
function sc5(u){
  bg(C.base);
  heading('KOT prints. Kitchen knows.', 150, 190, 76, C.paper, u, .1);
  const px = 170, py = 300, pw = 480;
  rrect(px, py, pw, 150, 26, '#43302A'); rrect(px + 40, py + 112, pw - 80, 14, 7, C.dark);
  const fp = prog(u, .8, 2.6);
  circle(px + pw - 50, py + 44, 10, fp>0 && fp<1 && Math.floor(u*8)%2 ? C.mint : '#6B5747');
  const th = 440*fp, jig = fp>0 && fp<1 ? Math.sin(u*90)*1.5 : 0;
  if (th > 0){
    ctx.save(); ctx.beginPath(); ctx.rect(px + 50, py + 119, pw - 100, th); ctx.clip();
    const tx = px + 60 + jig, ty = py + 119;
    ctx.fillStyle = C.paper; ctx.fillRect(tx - 10, ty, pw - 120, 440);
    ctx.fillStyle = C.base; ctx.beginPath(); ctx.moveTo(tx-10, ty+440);
    for (let k=0;k<=20;k++) ctx.lineTo(tx - 10 + k*((pw-120)/20), ty + 440 - (k%2 ? 12 : 0));
    ctx.lineTo(tx + pw, ty + 460); ctx.lineTo(tx - 10, ty + 460); ctx.fill();
    KOT.forEach((l, i) => text(l, tx + 20, ty + 70 + i*58, i ? 500 : 800, 28, C.base, 'left', FM));
    ctx.restore();
  }
  const bx = 820, by = 300, colW = 340;
  ['Preparing','Ready','Served'].forEach((h, i) => {
    const a = E.outExpo(prog(u, .4 + i*.12, 1.1 + i*.12)); ctx.globalAlpha = a;
    rrect(bx + i*colW, by, colW - 30, 560, 24, '#3A261C');
    text(h, bx + i*colW + 26, by + 54, 700, 28, [C.chili, C.haldi, C.mint][i], 'left', FM); ctx.globalAlpha = 1;
  });
  const ca = E.outBack(prog(u, 1.2, 1.6));
  if (ca > 0){ ctx.globalAlpha = ca; kdsCard(bx + colW + 5, by + 90, '#1043', 'Takeaway', C.haldi); kdsCard(bx + 5, by + 230, '#1044', 'Delivery', C.chili); ctx.globalAlpha = 1; }
  const c0 = E.outBack(prog(u, 2.5, 2.9));
  if (c0 > 0){
    const m1 = E.inOutCubic(prog(u, 3.3, 3.9)), m2 = E.inOutCubic(prog(u, 4.3, 4.9));
    const x = bx + 5 + (m1 + m2)*colW, lift = Math.sin(Math.PI*m1)*-40 + Math.sin(Math.PI*m2)*-40;
    const y = lerp(lerp(by + 90, by + 230, m1), by + 90, m2);
    ctx.save(); ctx.translate(x + 150, y + 55 + lift); ctx.scale(c0, c0); ctx.rotate((m1 - m1*m1 + m2 - m2*m2)*.3);
    kdsCard(-150, -55, '#1042', 'Table 3', [C.chili, C.haldi, C.mint][Math.round(m1 + m2)]); ctx.restore();
  }
  riseWords('Add-on KOTs. Station routing. Custom templates.', 822, 930, 500, 30, C.soft, u, 1.8, FU, .05);
  caption('04', 'automatic KOT and kitchen display', C.soft, u, .3, 5.4);
  wipeLeft(u, 5.3, 6, C.mint);
}

/* 6 — QR ordering (d 5, mint) */
const QR = (() => { const n = 21, g = []; for (let j=0;j<n;j++){ g.push([]); for (let i=0;i<n;i++){
  const inF = (a,b) => i>=a && i<a+7 && j>=b && j<b+7; let v = hash(i*3, j*7) > .5;
  for (const [a,b] of [[0,0],[14,0],[0,14]]) if (inF(a,b)){ const x=i-a, y=j-b; v = x===0||y===0||x===6||y===6||(x>=2&&x<=4&&y>=2&&y<=4); }
  g[j].push(v); } } return g; })();
function sc6(u){
  bg(C.mint);
  const pp = E.spring(prog(u, .1, 1.2));
  const px = 300, py = lerp(1200, 170, pp), pw = 400, ph = 760;
  rrect(px, py, pw, ph, 56, C.base); rrect(px + 16, py + 16, pw - 32, ph - 32, 42, C.paper); rrect(px + pw/2 - 50, py + 30, 100, 24, 12, C.base);
  const scanned = prog(u, 1.9, 2.2);
  if (scanned < 1){
    ctx.globalAlpha = 1 - scanned;
    const qs = 12, qx = px + pw/2 - 21*qs/2, qy = py + 210;
    QR.forEach((row, j) => row.forEach((v, i) => { if (v){ ctx.fillStyle = C.base; ctx.fillRect(qx + i*qs, qy + j*qs, qs, qs); } }));
    text('Table 3', px + pw/2, py + 140, 700, 36, C.base, 'center');
    const sl = Math.sin(u*4)*.5 + .5; ctx.fillStyle = C.chili; ctx.fillRect(qx - 16, qy + sl*21*qs, 21*qs + 32, 6);
    ctx.globalAlpha = 1;
  }
  if (scanned > 0){
    ctx.globalAlpha = scanned;
    text('Menu', px + 50, py + 140, 800, 40, C.base, 'left', FD);
    let cart = 0;
    [['Paneer Tikka',2.6],['Veg Biryani',2.9],['Masala Chai',3.2]].forEach(([m, tap], i) => {
      const a = E.outExpo(prog(u, 2.1 + i*.12, 2.6 + i*.12));
      const pr = Math.sin(Math.PI*prog(u, tap, tap + .2))*.25; if (u > tap + .1) cart++;
      ctx.save(); ctx.globalAlpha = scanned*a; ctx.translate(0, (1-a)*30);
      rrect(px + 44, py + 190 + i*104, pw - 88, 84, 20, '#F1E6D2'); text(m, px + 70, py + 242 + i*104, 600, 28, C.base);
      ctx.translate(px + pw - 80, py + 232 + i*104); ctx.scale(1+pr, 1+pr);
      circle(0, 0, 22, u > tap + .1 ? C.base : C.mint); text(u > tap + .1 ? '1' : '+', 0, 10, 700, 28, C.paper, 'center'); ctx.restore();
    });
    const op = E.outBack(prog(u, 3.5, 3.9));
    rrect(px + 44, py + 560, pw - 88, 80, 40, op > 0 ? C.base : '#D9CBB5');
    if (op <= 0) text(`Place order (${cart})`, px + pw/2, py + 610, 700, 28, C.base, 'center');
    else { check(px + pw/2 - 110, py + 600, 28, C.mint, 7, prog(u, 3.6, 3.9)); text('Sent to kitchen', px + pw/2 + 20, py + 610, 700, 26, C.paper, 'center'); }
    ctx.globalAlpha = 1;
  }
  riseWords('Scan. Order.', 860, 420, 800, 120, C.base, u, .4, FD, .12);
  riseWords('Done.', 860, 550, 800, 120, C.paper, u, .7, FD);
  riseWords('Guests order from a table QR.', 866, 640, 500, 38, C.base, u, 1.1);
  riseWords('Orders go straight to POS and kitchen.', 866, 694, 500, 38, C.base, u, 1.3);
  caption('05', 'QR ordering', C.base, u, .3, 4.4);
  iris(u, 4.35, 5, W - 120, 120, C.paper);
}

/* 7 — offline-first (d 5, paper) */
function wifi(x, y, s, c, off){
  ctx.strokeStyle = c; ctx.lineWidth = s*.12; ctx.lineCap='round';
  [1,.66,.33].forEach(r => { ctx.beginPath(); ctx.arc(x, y, s*r, Math.PI*1.25, Math.PI*1.75); ctx.stroke(); });
  circle(x, y - s*.02, s*.08, c);
  if (off > 0){ ctx.strokeStyle = C.chili; ctx.lineWidth = s*.12; ctx.beginPath(); ctx.moveTo(x - s*.7, y - s*1.1); ctx.lineTo(lerp(x - s*.7, x + s*.7, off), lerp(y - s*1.1, y + s*.2, off)); ctx.stroke(); }
}
function cloud(x, y, s, c){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - s*.4, y, s*.38, 0, TAU); ctx.arc(x + s*.05, y - s*.25, s*.5, 0, TAU); ctx.arc(x + s*.5, y + s*.02, s*.36, 0, TAU); ctx.fill(); ctx.fillRect(x - s*.4, y, s*.9, s*.38); }
function sc7(u){
  bg(C.paper);
  heading('Internet down? Keep billing.', 150, 200, 80, C.base, u, .1);
  riseWords('The desktop POS saves orders locally and syncs when you are back online.', 156, 270, 400, 34, '#6B5747', u, .6, FU, .03);
  const off = E.outCubic(prog(u, 1.0, 1.3)), on = prog(u, 3.0, 3.15);
  wifi(330, 620, 140, C.base, off*(1-on));
  const st = on > 0 ? ['Back online', C.mint] : off > 0 ? ['Offline', C.chili] : ['Online', C.mint];
  const sw = width(st[0], 700, 30, FU) + 56;
  rrect(330 - sw/2, 700, sw, 64, 32, st[1]); text(st[0], 330, 742, 700, 30, C.paper, 'center');
  const cp = E.outBack(prog(u, .4, .8));
  ctx.save(); ctx.translate(1600, 600); ctx.scale(cp, cp); cloud(0, 0, 200, '#E3D5C2'); text('Cloud', 0, 70, 600, 30, C.base, 'center'); ctx.restore();
  [0,1,2].forEach(i => {
    const a = E.outBack(prog(u, 1.5 + i*.45, 1.9 + i*.45)); if (a<=0) return;
    const fly = E.inOutCubic(prog(u, 3.2 + i*.15, 3.8 + i*.15));
    const x0 = 820, y0 = 470 + i*120;
    const x = lerp(x0, 1530, fly), y = lerp(y0, 600, fly) - Math.sin(Math.PI*fly)*120;
    const s = a*(1 - fly*.7); ctx.globalAlpha = 1 - prog(u, 3.7 + i*.15, 3.8 + i*.15);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rrect(-230, -46, 460, 92, 22, C.base); text(`Order #${1051+i}`, -200, 10, 700, 30, C.paper, 'left', FM);
    text('saved', 200, 10, 500, 26, C.haldi, 'right', FM); ctx.restore(); ctx.globalAlpha = 1;
  });
  const dn = prog(u, 4.0, 4.3);
  if (dn > 0){ ctx.globalAlpha = dn; check(1440, 860, 40, C.mint, 9, prog(u, 4.0, 4.4)); text('Synced. No duplicate orders.', 1480, 874, 700, 36, C.base); ctx.globalAlpha = 1; }
  caption('06', 'offline-first POS', C.base, u, .3, 4.4);
  wipeUp(u, 4.3, 5, C.chili, C.base);
}

/* 8 — hardware (d 5, base) */
function sc8(u){
  bg(C.base);
  heading('Works with the printers you already have.', 150, 200, 70, C.paper, u, .1);
  const tiles = ['Receipt printers','KOT printer per station','58mm and 80mm paper','Cash drawer kick'];
  tiles.forEach((label, i) => {
    const p = E.spring(prog(u, .6 + i*.2, 1.5 + i*.2)); if (p<=0) return;
    const x = 150 + i*415, y = 320, w = 380, h = 470;
    ctx.save(); ctx.translate(x + w/2, y + h/2 + (1-p)*300); ctx.scale(p, p); ctx.translate(-w/2, -h/2);
    rrect(0, 0, w, h, 28, '#3A261C');
    const cx = w/2, cy = 190;
    if (i === 0){ rrect(cx-110, cy-30, 220, 110, 20, C.paper); const f = prog(u, 1.4, 2.4); rrect(cx-70, cy-30-110*f, 140, 110*f+10, 6, '#FFFFFF'); ctx.fillStyle=C.line; for(let k=0;k<4;k++) if (110*f > 20+k*22) ctx.fillRect(cx-50, cy-50-k*22, 100 - (k%2)*30, 6); }
    if (i === 1){ ['Grill','Tandoor','Bar'].forEach((s,k) => { const q = E.outBack(prog(u, 1.6 + k*.15, 1.9 + k*.15)); rrect(cx - 150 + k*105, cy - 40, 90, 90, 14, C.paper); ctx.globalAlpha=q; text(s, cx - 105 + k*105, cy + 85, 600, 22, C.soft, 'center', FM); ctx.globalAlpha=1; rrect(cx - 135 + k*105, cy - 10, 60, 10*q+4, 3, C.chili); }); }
    if (i === 2){ const g = E.outExpo(prog(u, 1.8, 2.6)); rrect(cx - 120, cy + 70 - 170*g, 90, 170*g, 8, C.paper); rrect(cx + 10, cy + 70 - 170*g, 120, 170*g, 8, C.paper); text('58', cx - 75, cy + 110, 700, 26, C.soft, 'center', FM); text('80', cx + 70, cy + 110, 700, 26, C.soft, 'center', FM); }
    if (i === 3){ const kick = E.outBack(prog(u, 2.6, 2.9)) * (1 - E.inOutCubic(prog(u, 3.8, 4.2)));
      rrect(cx - 130, cy - 70, 260, 70, 12, C.paper); rrect(cx - 130, cy + 4 + kick*30, 260, 80, 12, C.haldi);
      if (kick > .2){ ['#E3D5C2','#C9B8A6','#E3D5C2'].forEach((c,k) => circle(cx - 60 + k*60, cy + 30 + kick*30, 18, c)); }
      rrect(cx - 30, cy + 34 + kick*30, 60, 10, 5, C.base); }
    ctx.textAlign = 'center';
    text(label, w/2, h - 70, 600, 30, C.paper, 'center');
    ctx.restore();
  });
  riseWords('Silent desktop printing, plus thermal PDF export.', 156, 900, 500, 34, C.soft, u, 2.4, FU, .05);
  caption('07', 'hardware ready', C.soft, u, .3, 4.4);
  wipeUp(u, 4.3, 5, C.mint, C.haldi);
}

/* 9 — reports (d 5, haldi) */
function sc9(u){
  bg(C.haldi);
  text("Today's sales", 150, 250, 600, 36, C.base, 'left', FM);
  const sp = E.outExpo(prog(u, .3, 2.0));
  text(inr(48920*sp), 140, 430, 800, 190, C.base, 'left', FD);
  const gp = E.outBack(prog(u, 1.8, 2.2));
  if (gp>0){ ctx.save(); ctx.translate(250, 510); ctx.scale(gp,gp); rrect(-100,-34,200,68,34,C.mint); text('+12.4%', 0, 12, 700, 32, C.paper, 'center'); ctx.restore(); }
  [['Orders', 186, n => String(Math.round(n))], ['Avg order', 263, inr], ['Pay later due', 3240, inr]].forEach(([l, v, fmt], i) => {
    const p = E.outExpo(prog(u, .8 + i*.2, 2.2 + i*.2)); if (p<=0) return;
    const x = 150 + i*300; ctx.globalAlpha = clamp(p*2);
    text(fmt(v*p), x, 680, 800, 64, C.base, 'left', FD); text(l, x, 726, 500, 28, C.base, 'left', FM); ctx.globalAlpha = 1;
  });
  const vals = [.45,.6,.52,.7,.66,.82,1];
  vals.forEach((v, i) => {
    const p = E.outBack(prog(u, .6 + i*.12, 1.4 + i*.12)); const h = 460*v*Math.max(0,p), x = 1150 + i*90;
    rrect(x, 760 - h, 62, Math.max(h, .1), 14, i === 6 ? C.chili : C.base);
  });
  ctx.fillStyle = C.base; ctx.fillRect(1130, 760, 660, 4);
  ['GST report','CSV','Excel','PDF'].forEach((c, i) => {
    const p = E.outBack(prog(u, 2.6 + i*.15, 3.0 + i*.15)); if (p<=0) return;
    const w = width(c, 600, 28, FM) + 44, x = [1140, 1380, 1500, 1660][i];
    ctx.save(); ctx.translate(x + w/2, 840); ctx.scale(p,p);
    rrect(-w/2, -30, w, 60, 30, i ? C.paper : C.base); text(c, 0, 10, 600, 28, i ? C.base : C.paper, 'center', FM); ctx.restore();
  });
  riseWords('Sales, GST, items, cash drawer, receivables, daily closing.', 156, 860, 500, 32, C.base, u, 3.0, FU, .04);
  caption('08', 'reports that run the business', C.base, u, .3, 4.4);
  iris(u, 4.35, 5, 1150 + 6*90 + 31, 300, C.base);
}

/* 10 — roles + multi-outlet (d 5, base) */
const ROLES = [['Owner','Every brand, outlet and report'],['Manager','Operations, staff, menu'],['Cashier','POS billing, receipts, cash session'],['Waiter','Table orders, KOT, serving'],['Kitchen staff','KDS view, mark prepared'],['Accountant','Sales, GST, receivables, exports'],['Admin','Users, settings, diagnostics']];
function sc10(u){
  bg(C.base);
  heading('The right access for every role.', 150, 190, 72, C.paper, u, .1);
  const cx = 1180, cy = 580, rx = 560, ry = 290;
  const hp = E.spring(prog(u, .4, 1.3));
  const focus = u < 2.2 ? -1 : Math.min(6, Math.floor((u - 2.2)/.3)) ;
  const hl = u < 2.2 ? -1 : [2, 4, 5][Math.min(2, Math.floor((u - 2.2)/.75))];
  ROLES.forEach(([r], i) => {
    const a = -Math.PI/2 + i/7*TAU + u*.05;
    const x = cx + Math.cos(a)*rx, y = cy + Math.sin(a)*ry;
    const lp = E.inOutCubic(prog(u, .8 + i*.1, 1.3 + i*.1));
    if (lp>0){ ctx.strokeStyle = i===hl ? C.haldi : '#5A4034'; ctx.lineWidth = i===hl ? 5 : 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(lerp(cx, x, lp), lerp(cy, y, lp)); ctx.stroke(); }
    const p = E.outBack(prog(u, 1.1 + i*.1, 1.5 + i*.1)); if (p<=0) return;
    const w = width(r, 700, 30, FU) + 56;
    ctx.save(); ctx.translate(x, y); ctx.scale(p*(i===hl ? 1.12 : 1), p*(i===hl ? 1.12 : 1));
    rrect(-w/2, -34, w, 68, 34, i===hl ? C.haldi : C.paper); text(r, 0, 11, 700, 30, C.base, 'center'); ctx.restore();
  });
  wordmark(cx, cy + 30, 90, C.paper, hp);
  if (hl >= 0){
    const k = Math.floor((u - 2.2)/.75), fade = E.outCubic(prog(u, 2.2 + Math.min(2,k)*.75, 2.5 + Math.min(2,k)*.75));
    ctx.globalAlpha = fade; text(ROLES[hl][0] + ': ' + ROLES[hl][1], 150, 330, 600, 34, C.haldi); ctx.globalAlpha = 1;
  }
  riseWords('Multi-outlet: brands, outlets, staff and outlet-wise reports in one place.', 156, 960, 500, 32, C.soft, u, 3.2, FU, .03);
  caption('09', 'roles and multi-outlet', C.soft, u, .3, 4.4);
  diag(u, 4.3, 5, C.chili, C.haldi);
}

/* 11 — built for (d 4.5, chili) */
const TYPES = ['Restaurants','Cafés','Cloud kitchens','QSRs','Food courts','Franchise chains'];
function sc11(u){
  bg(C.chili);
  maskedLetters('Built for', 150, 470, 800, 150, C.paper, u, .05, .05);
  const slot = (u - .5)/.55, k = Math.floor(slot), f = slot - k;
  const yb = 650, s = 150;
  ctx.save(); ctx.beginPath(); ctx.rect(140, yb - s*1.05, W, s*1.4); ctx.clip();
  if (u > .5){
    const kk = Math.min(k, TYPES.length - 1), done = k >= TYPES.length - 1;
    const m = done ? 1 : E.inOutCubic(clamp((f - .55)/.45));
    text(TYPES[kk], 150, yb - m*s*1.4 + (k===0 ? (1-E.outExpo(clamp(f*2)))*s*1.4 : 0), 800, s, C.haldi, 'left', FD);
    if (!done) text(TYPES[kk+1], 150, yb + (1-m)*s*1.4, 800, s, C.haldi, 'left', FD);
  }
  ctx.restore();
  riseWords('One outlet or a hundred, Ordrly adapts to how you work.', 156, 800, 500, 38, C.paper, u, 1.2, FU, .04);
  wipeUp(u, 3.8, 4.5, C.haldi, C.base);
}

/* 12 — end card (d 4.5, base) */
function sc12(u){
  bg(C.base);
  const out = E.inCubic(prog(u, 4.1, 4.5));
  ctx.save(); ctx.globalAlpha = 1 - out;
  wordmark(W/2, 420, 230, C.paper, E.spring(prog(u, .05, 1.0)));
  const t1 = 'Restaurant POS built for India.';
  riseWords(t1, W/2 - width(t1,400,52,FD)/2, 530, 400, 52, C.soft, u, .5, FD, .06);
  const chips = ['GST billing','KOT & KDS','QR ordering','Offline-first','Multi-outlet','Reports'];
  ctx.font = `600 26px ${FM}`;
  const ws = chips.map(c => ctx.measureText(c).width + 44), tot = ws.reduce((a,b)=>a+b+14, -14);
  let x = W/2 - tot/2;
  chips.forEach((c, i) => {
    const p = E.outBack(prog(u, .9 + i*.08, 1.3 + i*.08));
    if (p>0){ ctx.save(); ctx.translate(x + ws[i]/2, 620); ctx.scale(p,p); rrect(-ws[i]/2, -28, ws[i], 56, 28, '#43302A'); text(c, 0, 9, 600, 26, C.paper, 'center', FM); ctx.restore(); }
    x += ws[i] + 14;
  });
  const cp = E.outExpo(prog(u, 1.5, 2.1));
  ctx.globalAlpha = (1-out)*cp;
  text('Plans start at just ₹499/month.', W/2, 740 + (1-cp)*20, 500, 38, C.paper, 'center');
  const lbl = 'Book a demo: ordrly.vyskatech.com';
  const uw = width(lbl, 700, 40, FU) + 70;
  rrect(W/2 - uw/2, 790 + (1-cp)*20, uw, 80, 40, C.haldi);
  text(lbl, W/2, 843 + (1-cp)*20, 700, 40, C.base, 'center');
  ctx.restore();
}


/* ---------- cuts ---------- */
const CUTS = {
  '60': { scenes: [[sc1,5],[sc2,4],[sc3,6],[sc4,5],[sc5,6],[sc6,5],[sc7,5],[sc8,5],[sc9,5],[sc10,5],[sc11,4.5],[sc12,4.5]] },
  // 30s: eight strongest scenes at 1.4x; NX overrides the wipe colours where the next scene changed
  '30': { length: 30, scenes: [[sc1,5,1.4],[sc2,4,1.45],[sc3,6,1.4,[C.haldi,C.base]],[sc5,6,1.4],[sc6,5,1.4],[sc7,5,1.4,[C.base,C.haldi]],[sc9,5,1.4],[sc12,4.5]] },
};
