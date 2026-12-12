# Design reference

## Art direction

**Palette.** Start from the brand: logo colours, CSS variables, Tailwind theme. Build a working set of
5-7 colours: a dark base, a light "paper", one ink, one or two saturated accents, a soft/muted tone and a
line colour for dividers. Rotate scene backgrounds through base, accent and paper so each beat feels
distinct, and keep text contrast high (dark ink on light, paper on dark). Avoid the generic look of
near-black plus one neon accent unless it is genuinely the brand. Let the subject suggest colour when the
brand is thin (Ordrly uses chili, turmeric and mint-chutney for a restaurant product).

**Type.** One display face with character for headlines and wordmarks, one clean UI face for interface
mockups and body lines, optionally a mono for tickets, code and labels. Big and few: headlines 110-160 px
landscape, 80-120 px vertical; supporting lines 34-46 px; UI text inside mockups 26-36 px. Sentence case.

**Copy.** Short, concrete, benefit-first: "Bill in seconds." "Internet down? Keep billing." One idea per
scene, at most a headline plus two short supporting lines.

## Motion principles

- **Ease everything.** Entrances `E.outExpo`/`E.outCubic` (fast then settle), exits `E.inCubic`/`E.inBack`,
  springy objects `E.spring`/`E.outBack`. Linear motion only for continuous things (rotation, marquees).
- **Stagger.** Words 0.05-0.07 s apart, list items 0.12-0.3 s, letters 0.04-0.06 s. Staggers make
  layouts feel built rather than pasted.
- **Hold.** After the last element lands, hold the composition at least 1.5 s before the exit.
- **Anticipation and overshoot.** Buttons squash before they flip state (`press` in the Ordrly billing
  scene), cards overshoot with `E.spring`, stamps scale down from 2.4x with `E.outBack`.
- **Squash and stretch** for anything that drops or bounces: scale Y by velocity (`vel(E.spring, p)`), see
  `dropLetters` in core.js.
- **Secondary motion.** Slight jitter for chaos (`Math.sin(u*30 + i)` scaled), slow orbiting, blinking
  status LEDs, a subtle camera push-in (the runtime zooms 2.5% across every scene automatically; set
  `zoom` per cut to change it).
- **Continuity.** Every scene ends by covering the frame with the next scene's background. Prefer
  motivated transitions: an iris that grows out of the element just used (a "Paid" stamp, a logo dot), a
  card flying off revealing the next colour, stripes, a diagonal sweep with an accent edge, a liquid wipe.
  Vary them; do not use the same wipe twice in a row.
- **Count-ups.** Numbers count with `E.outExpo` over 1-1.7 s and land before the hold.

## Layout

**Landscape 1920x1080.** Side margin ~150 px. A classic split: copy on the left third, product mockup on
the right (card about 840x800 at x≈930). Chapter label bottom-left via `caption()`.

**Vertical 1080x1920.** Re-compose, do not shrink. Headline block on top (y≈380-620), the product
visual in the middle (y≈640-1500), one closing line below. Safe zone for Instagram Reels and YouTube
Shorts: keep everything important between y=300 and y=1570, and at least 90 px from the left and
right edges (the right side also hosts like/share buttons, so avoid tiny text there). Captions are
auto-hidden on vertical.

## Pattern catalogue

All of these exist in working form in `examples/ordrly/scenes.js` (landscape) and `scenes-vertical.js`.

| Pattern | Use it for | Where |
|---|---|---|
| Chaos chips that jitter, then get sucked into a point with a ring flash | the problem / hook | `sc1` |
| Wordmark spring-in with brand dot, tagline rise, pill chips | the reveal | `sc2` |
| UI card flies in, rows stream in, total counts up, chip selection hops, button press → success tick | showing the core workflow | `sc3` |
| Three option cards, one lifts and gets a badge | plans, modes, comparisons | `sc4` |
| Device + paper feeding out line by line, kanban card moving between columns | physical output, status pipelines | `sc5` |
| Phone with QR scan line → menu → taps → confirmation | mobile/customer flows | `sc6` |
| Status icon (wifi) with slash, queued items flying to a cloud, "synced" tick | reliability, sync, offline | `sc7` |
| 2x2 / 1x4 tiles each with a tiny looping illustration | integrations, hardware, platforms | `sc8` |
| Big metric count-up, delta pill, bar chart, export chips | analytics, results | `sc9` |
| Hub with orbiting role pills, connector lines, spotlight cycling | roles, integrations, ecosystems | `sc10` |
| "Built for" + slot-machine word roll | audiences, use cases | `sc11` |
| End card: wordmark, positioning, feature chips, price, CTA pill | always last | `sc12` |

More patterns (not in the example, quick to build with the helpers):
- **Terminal decode**: `$ command` typed char by char, then `decodeText()` scrambles into a name. Great
  hook for developer tools and personal portfolios.
- **Logo layer reveal**: split a logo PNG into layers with Pillow (for example pixels by colour into
  `logo-mark.png` and `logo-ring.png`, same canvas size), add both to `images`, spring the mark in and
  reveal the ring with an angular clip:
  ```js
  ctx.save(); ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, 2000, a0, a0 + TAU*E.inOutCubic(prog(u, .4, 1.25))); ctx.closePath(); ctx.clip();
  img('ring', x, y, w); ctx.restore();
  img('mark', x, y, w);
  ```
- **Blocks forming a letter**: grid cells defined by an ASCII pattern, each dropping in on a spring,
  bottom row first.
- **Dot field wave**: grid of dots whose radius is `sin(distance*k - u*speed)` from a moving source.
- **Particle burst + shock ring**: N particles on seeded angles with streaks, ring radius `outExpo`.
- **Marquee pill rows**: three rows of tags scrolling in alternate directions; accelerate before the
  exit. Good for tech stacks and service lists.
- **3D dot sphere**: Fibonacci sphere rotated around two axes, perspective-projected, sorted by z.

## Scene template

```js
function scX(u){
  bg(C.paper);
  riseWords('Headline goes here.', 150, 200, 700, 80, C.base, u, .1, FD, .07);   // copy first
  const p = E.spring(prog(u, .3, 1.3));                                           // hero element
  ctx.save(); ctx.translate(0, (1 - p)*800);
  /* draw the mockup */
  ctx.restore();
  /* staggered details at 1.0 + i*.2, hits at ~2-3 s, hold until d - .7 */
  caption('03', 'feature name', C.base, u, .3, 4.4);
  wipeUp(u, 4.3, 5, C.chili, C.base);                                             // ends on next bg
}
```
