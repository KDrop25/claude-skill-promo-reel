/* promo-reel engine: runtime. Appended after scenes.js.
 * CUTS[CUT] = { length?: seconds, zoom?: 0.025, scenes: [ [fn, seconds, speed?, NX?], ... ] }
 *   fn(u)   draws the scene; u = seconds since the scene started (in the scene's own timing)
 *   seconds the scene's native length
 *   speed   optional playback speed (1.4 = plays 40% faster); lets a 30s cut reuse 60s scenes
 *   NX      optional array the scene can read as NX[0], NX[1] (e.g. wipe colours into the next scene)
 * If `length` is set, the LAST scene's speed is solved so the cut is exactly that long. */

let NX = [];
const CUTDEF = CUTS[CUT];
if (!CUTDEF) throw new Error(`Cut "${CUT}" is not defined in CUTS`);
const SCN = CUTDEF.scenes.map(s => [...s]);
if (CUTDEF.length){
  const used = SCN.slice(0, -1).reduce((a, s) => a + s[1]/(s[2] || 1), 0);
  const last = SCN[SCN.length - 1]; last[2] = last[1]/(CUTDEF.length - used);
}
const STARTS = []; let DUR = 0;
for (const s of SCN){ STARTS.push(DUR); DUR += s[1]/(s[2] || 1); }
DUR = Math.round(DUR*1000)/1000;
const ZOOM = CUTDEF.zoom ?? .025;

function renderAt(t){
  t = ((t % DUR) + DUR) % DUR;
  ctx.setTransform(cv.width/W, 0, 0, cv.height/H, 0, 0);
  ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.globalAlpha = 1; noShadow();
  let i = SCN.length - 1; while (i > 0 && t < STARTS[i]) i--;
  const sp = SCN[i][2] || 1, d = SCN[i][1], u = (t - STARTS[i])*sp;
  NX = SCN[i][3] || [];
  const z = 1 + ZOOM*(u/d);                       // slow push-in keeps held frames alive
  ctx.translate(W/2, H/2); ctx.scale(z, z); ctx.translate(-W/2, -H/2);
  ctx.save(); SCN[i][0](u); ctx.restore();
}

/* ---------- playback UI ---------- */
function fit(){
  if (RENDER){ cv.width = W; cv.height = H; return; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
  cv.width = Math.max(2, Math.round(r.width*dpr)); cv.height = Math.max(2, Math.round(r.height*dpr));
}
const $ = id => document.getElementById(id);
const pp = $('pp'), scrub = $('scrub'), tc = $('tc'), ico = $('ico'), aud = $('aud'), sndBtn = $('snd'), sico = $('sico');
scrub.max = Math.round(DUR*1000);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing = !reduce && !RENDER, t0 = performance.now(), cur = reduce ? Math.max(0, DUR - 2) : 0, scrubbing = false, soundOn = false;
const fmtT = () => `${cur.toFixed(1)} / ${DUR.toFixed(1)}s`;
function setIcon(){ ico.innerHTML = playing ? '<rect x="4" y="3" width="4" height="14" rx="1"/><rect x="12" y="3" width="4" height="14" rx="1"/>' : '<path d="M5 3l12 7-12 7z"/>'; pp.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
const SPK = '<path d="M3 7h3l4-4v14l-4-4H3z"/>';
function setSnd(){ if (!sndBtn) return; sico.innerHTML = SPK + (soundOn ? '<path d="M13 6.5a5 5 0 010 7M15.5 4a8.5 8.5 0 010 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>' : '<path d="M13 7l5 6M18 7l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'); sndBtn.setAttribute('aria-pressed', soundOn); sndBtn.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Turn sound on'); }
function syncAudio(){ if (!aud) return; try { aud.currentTime = cur; } catch(e){} if (soundOn && playing) aud.play().catch(()=>{}); else aud.pause(); }
function toggle(){ playing = !playing; t0 = performance.now() - cur*1000; setIcon(); syncAudio(); }
pp.addEventListener('click', toggle); cv.addEventListener('click', toggle);
if (sndBtn) sndBtn.addEventListener('click', () => { soundOn = !soundOn; if (soundOn && !playing){ playing = true; t0 = performance.now() - cur*1000; setIcon(); } setSnd(); syncAudio(); });
addEventListener('keydown', e => { if (e.code==='Space' && e.target.tagName!=='INPUT'){ e.preventDefault(); toggle(); } });
scrub.addEventListener('input', () => { scrubbing = true; cur = scrub.value/1000; t0 = performance.now() - cur*1000; renderAt(cur); tc.textContent = fmtT(); if (aud) aud.pause(); });
scrub.addEventListener('change', () => { scrubbing = false; t0 = performance.now() - cur*1000; syncAudio(); });
function loop(now){
  if (playing && !scrubbing){
    if (aud && soundOn && !aud.paused && aud.readyState > 1){ cur = aud.currentTime % DUR; t0 = now - cur*1000; }
    else cur = ((now - t0)/1000) % DUR;
    renderAt(cur); scrub.value = Math.round(cur*1000); tc.textContent = fmtT();
  }
  requestAnimationFrame(loop);
}
addEventListener('resize', () => { fit(); renderAt(cur); });

/* ---------- render hooks used by scripts/reel.py ---------- */
window.__duration = DUR;
window.__size = [W, H];
window.__frame = (t, q) => { renderAt(t); return cv.toDataURL('image/jpeg', q || .93); };

const fontLoads = [];
for (const fam of FONT_FAMILIES) for (const w of [300, 400, 500, 600, 700, 800, 900]) fontLoads.push(document.fonts.load(`${w} 100px "${fam}"`));
Promise.all([imagesReady, ...fontLoads]).catch(()=>{}).then(() => {
  fit(); setIcon(); setSnd(); renderAt(cur); t0 = performance.now() - cur*1000; window.__ready = true;
  if (!RENDER) requestAnimationFrame(loop);
});
