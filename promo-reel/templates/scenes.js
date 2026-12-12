/* Starter scenes. Replace everything below the palette with the storyboard's scenes.
 * Available from the engine: W, H, ctx, E (easings), prog, lerp, clamp, hash, TAU, bg, circle, ring, rrect,
 * shadow/noShadow, text, width, img, check, chip, counter, riseWords, cRise, maskedLetters, dropLetters,
 * decodeText, caption, wipeUp, wipeLeft, iris, diag, stripes, blocks, NX. */
const C = { bg:'#14213D', ink:'#F4F1EA', accent:'#FCA311', soft:'#9AA3B5', card:'#FFFFFF', dark:'#0B1426' };
const FD = '"Display", Georgia, serif';          // replace "Display"/"UI" with the families in reel.json
const FU = '"UI", system-ui, sans-serif';
const FM = 'ui-monospace, Menlo, Consolas, monospace';
const V = H > W;                                  // vertical layout?
const M = V ? 90 : 150;                           // side margin

/* 1: hook */
function sc1(u){
  bg(C.bg);
  const s = V ? 120 : 150;
  maskedLetters('Your product.', M, H/2 - s*.2, 800, s, C.ink, u, .1);
  riseWords('One line that says what it does for people.', M + 4, H/2 + s*.7, 400, V ? 40 : 44, C.soft, u, .7);
  caption('01', 'the hook', C.soft, u, .3, 3.4);
  iris(u, 3.4, 4, W - M, H - M, C.accent);
}

/* 2: product moment (a UI card that builds up) */
function sc2(u){
  bg(C.accent);
  const cw = V ? W - 2*M : 820, ch = 520, cx = V ? M : W - cw - M, cy = V ? 620 : (H - ch)/2;
  riseWords('Show the thing', M, V ? 400 : 420, 700, V ? 70 : 84, C.dark, u, .1, FD, .07);
  riseWords('working.', M, V ? 480 : 520, 700, V ? 70 : 84, C.dark, u, .3, FD, .07);
  const p = E.spring(prog(u, .3, 1.4));
  ctx.save(); ctx.translate(0, (1 - p)*900);
  shadow(60, 30, 'rgba(0,0,0,.25)'); rrect(cx, cy, cw, ch, 28, C.card); noShadow();
  ['First thing it does', 'Second thing it does', 'Third thing it does'].forEach((t, i) => {
    const q = E.outExpo(prog(u, 1.0 + i*.25, 1.6 + i*.25)); if (q <= 0) return;
    ctx.save(); ctx.globalAlpha = q; ctx.translate((1-q)*40, 0);
    circle(cx + 50, cy + 110 + i*120, 14, C.accent); text(t, cx + 84, cy + 122 + i*120, 600, 36, C.dark); ctx.restore();
    check(cx + cw - 70, cy + 110 + i*120, 34, C.accent, 7, prog(u, 1.3 + i*.25, 1.7 + i*.25));
  });
  ctx.restore();
  wipeUp(u, 4.3, 5, C.dark, C.bg);
}

/* 3: end card (keep text inside the safe zone on vertical) */
function sc3(u){
  bg(C.bg);
  const out = E.inCubic(prog(u, 3.6, 4));
  ctx.save(); ctx.globalAlpha = 1 - out;
  cMaskless('Your product', H/2 - 20, 800, V ? 150 : 180, C.ink, u, .05);
  cRise('Short positioning line.', H/2 + 70, 400, 46, C.soft, u, .5, FD);
  chip('yourwebsite.com', W/2, H/2 + 180, E.outBack(prog(u, 1.0, 1.4)), C.accent, C.dark, 34, FU, 700);
  ctx.restore();
}
function cMaskless(str, y, w, s, c, u, start){ maskedLetters(str, W/2, y, w, s, c, u, start, .05, FD, 'center'); }

const CUTS = {
  '15': { scenes: [[sc1, 4], [sc2, 5], [sc3, 4]], length: 15 },
};
