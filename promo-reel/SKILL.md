---
name: promo-reel
description: Make motion-graphics promo videos for any project, rendered to MP4 with an original synthesized soundtrack, in landscape 16:9 (LinkedIn, website, YouTube) and/or vertical 9:16 (Instagram Reels, YouTube Shorts). Use this skill whenever the user wants a promo video, product video, launch video, explainer animation, reel, short, showreel, portfolio video, demo animation, animated ad or "a video for my app/product/startup/project", even if they only say "make a video about this" or "showcase this project". Works from the codebase, README, website and brand assets in the current project.
---

# promo-reel

Code-driven motion design: every frame is drawn on a canvas by deterministic JavaScript, previewed as an
HTML page, screenshotted frame-by-frame in headless Chromium and encoded with ffmpeg. The soundtrack is
synthesized from a JSON score, so it is original and royalty-free, and its hits line up with the visuals.

Skill folder layout (paths below are relative to this SKILL.md):

| Path | Purpose |
|---|---|
| `scripts/reel.py` | CLI: `doctor`, `new`, `fonts`, `music`, `build`, `snap`, `render`, `all` |
| `scripts/music.py` | Soundtrack synthesizer (called by `reel.py music`) |
| `engine/core.js`, `engine/runtime.js`, `engine/shell.html` | Animation helpers, timeline/playback, page shell |
| `templates/` | Starter `reel.json`, `scenes.js`, `score-15.json` (copied by `reel.py new`) |
| `examples/ordrly/` | A complete, production-quality reel: 12 scenes, 60s + 30s cuts, landscape + vertical, two scores. Read it before writing scenes. |
| `reference/design.md` | Art direction, motion principles, layouts, safe zones, scene patterns catalogue |
| `reference/sound.md` | How to write the score and sound design |

Run the CLI as `python <skill-dir>/scripts/reel.py ...`. Below, `reel.py` means that.

## Workflow

### 0. Setup (first time on a machine)
Run `reel.py doctor`. It needs Python 3.10+, `pip install numpy scipy playwright fonttools pillow`,
`python -m playwright install chromium`, and ffmpeg on PATH. Fix anything marked MISS before continuing.

### 1. Research the project
Build a fact sheet before designing anything. Look at, in this order:
- README, docs, `package.json`/`pyproject.toml`/app manifests (name, what it does, platforms, stack)
- the landing page or marketing site if there is one (source in the repo, or fetch the URL): hero line,
  features, pricing, audience, CTA, demo/sample data shown in screenshots
- brand assets: logo files (`public/`, `assets/`, `static/`), colours (Tailwind config, CSS variables,
  theme files), fonts already used
- the UI itself (components, screens) so the animated mockups resemble the real product

Write the facts to `reel/FACTS.md` with where each came from.

**Honesty rules, non-negotiable.** Only put claims on screen that the project itself makes. Do not invent
customer counts, revenue, ratings, testimonials, partner logos, prices or awards. Features that are not
shipped yet must be labelled as such ("now building", "coming soon"). Numbers inside UI mockups should be
the product's own sample data or obviously illustrative. If pricing changes, update every cut.

### 2. Ask only what you cannot find (one round)
Typical gaps: length (15, 30 or 60 s), formats (landscape, vertical or both), the goal and audience
(clients? investors? recruiters?), the call to action, and logo files or brand colours if none were found.
If the user says "you decide": 30 s, both formats, CTA = website URL.

### 3. Storyboard
Write `reel/STORYBOARD.md`: one row per scene with start time, duration, on-screen copy, visual idea,
transition out, and sound cues. Pacing that reads comfortably:

| Length | Scenes | Avg scene | Notes |
|---|---|---|---|
| 15 s | 4-6 | 2.5-3.5 s | hook, 2-3 product beats, end card |
| 30 s | 7-8 | ~3.7 s | the strongest beats only |
| 60 s | 10-12 | ~5 s | room for secondary features |

- Never shorter than 2.5 s per scene. Viewers read ~3 words/s; every line must stay fully visible for at
  least 1.5 s after it finishes animating in.
- Arc: hook (problem or bold claim) → reveal (name + one-line positioning) → product beats (show, do not
  tell: UI building up, numbers counting, state changing) → proof/breadth → end card with CTA.
- A 30 s cut of a 60 s reel is usually the 60 s scenes subset, played ~1.4x (see "Cuts").

Show the storyboard to the user unless they asked you to just go ahead.

### 4. Art direction
Read `reference/design.md` and decide palette (from the brand; 1 base, 1-2 accents, 1 paper/light,
1 ink), type (one display face + one UI face, optional mono), and the transition vocabulary.
Get OFL fonts with `reel.py fonts "Family Name" --dir reel/fonts`.

### 5. Build
```
reel.py new reel             # creates reel/ with reel.json, scenes.js, score-15.json
```
Edit `reel/reel.json` (fonts, images, page colours, outputs) and write `reel/scenes.js`
(and `reel/scenes-vertical.js` for 9:16; re-lay out, do not just scale). Study
`examples/ordrly/scenes.js` and `scenes-vertical.js` first: they show every pattern in use.

#### reel.json
```json
{
  "name": "acme", "title": "Acme",
  "scenes": "scenes.js",
  "fonts":  [{"family": "Fraunces", "file": "fonts/Fraunces.ttf"}, {"family": "Inter", "file": "fonts/Inter.ttf"}],
  "images": {"logo": "assets/logo.png"},
  "page":   {"bg": "#F6EEE2", "ink": "#2B1A12", "muted": "#6B5747", "accent": "#E8412C",
             "bg_dark": "#1E120C", "ink_dark": "#FFF8EC", "muted_dark": "#C9B8A6", "accent_dark": "#F5B700"},
  "outputs": [
    {"id": "landscape-30", "width": 1920, "height": 1080, "cut": "30", "score": "score-30.json"},
    {"id": "vertical-30",  "width": 1080, "height": 1920, "cut": "30", "score": "score-30.json", "scenes": "scenes-vertical.js"}
  ]
}
```
`page` only styles the preview page around the video. The last font listed is used for the page UI.

#### scenes.js contract
- Define `C` (palette), `FD`, `FU`, `FM` (display, UI, mono font stacks using the reel.json family names),
  scene functions, and `CUTS`.
- A scene is `function scN(u) { ... }` where `u` is seconds since the scene began. Start with `bg(color)`.
  Derive every motion from `u` with `prog(u, a, b)` and an easing: `E.outExpo(prog(u, .3, 1.1))`.
- **Deterministic only**: no `Math.random`, `Date.now`, `performance.now` or state carried between frames.
  Use `hash(i, j)` for pseudo-randomness. `renderAt(t)` must give the same pixels every time.
- Use `ctx.save()/ctx.restore()` around transforms and `globalAlpha` changes.
- End each scene with a transition that fully covers the frame in the next scene's background colour
  (`wipeUp`, `wipeLeft`, `iris`, `diag`, `stripes`, `blocks`) so cuts are invisible. If a scene is reused
  in a cut where the next scene differs, read the colours from `NX` (see the Ordrly example).
- Images from reel.json are drawn with `img('logo', x, y, w)`.
- `W`, `H` are the output size; branch on `H > W` for vertical when sharing code.

```js
const CUTS = {
  '60': { scenes: [[sc1, 5], [sc2, 4], [sc3, 6] /* ... */] },               // [fn, seconds]
  '30': { length: 30, scenes: [[sc1, 5, 1.4], [sc3, 6, 1.4, [C.haldi, C.base]], [sc12, 4.5]] },
};                                                                         // [fn, seconds, speed, NX]
```
With `length` set, the last scene's speed is solved so the cut is exactly that long.

Engine helpers (all in `engine/core.js`, read it for signatures): `bg circle ring rrect shadow noShadow
text width img check chip counter riseWords cRise maskedLetters dropLetters decodeText caption wipeUp
wipeLeft iris diag stripes blocks`, math `clamp lerp prog hash vel TAU`, easings `E.outCubic inCubic
inOutCubic outExpo inExpo inOutExpo outBack inBack spring`.

### 6. Visual QA loop (do not skip)
```
reel.py snap reel/reel.json --only landscape-30 --times 1,3,4.5,7,9,12 --cols 3
```
This builds the page, captures those instants and writes `reel/dist/sheet-<id>.png`. **Open the PNG and
look at it.** Snap 2-3 moments per scene: mid-entrance, fully settled, and mid-transition. Fix:
overlapping or clipped text, anything outside the safe zone (vertical: keep content between y=300 and
y=1570 and 90 px from the sides), illegible contrast, empty frames, transitions revealing the wrong
colour, and any `PAGE ERRORS` printed by the command. Repeat until every sheet is clean.

### 7. Soundtrack
Write one score per distinct length (`score-60.json`, `score-30.json`) following `reference/sound.md`:
a cut (whoosh + boom) at every scene start and sound effects on the visual hits (clicks, pops, ticks
during count-ups, a register "ching" on payment, a chime on success). Times are absolute seconds; for a
sped-up cut, convert with `start + u / speed`. Then `reel.py music reel/reel.json`.

### 8. Render and deliver
```
reel.py all reel/reel.json                    # music + build + render every output
reel.py render reel/reel.json --only vertical-30
```
Outputs land in `reel/dist/`: `<name>-<id>.mp4` (H.264 + AAC, 60 fps) and `<name>-<id>.html`
(self-contained preview with scrubber and sound toggle). Frames are cached in `dist/frames-<id>/`; after
editing one scene, re-render just its time range and the MP4 is re-encoded:
```
reel.py render reel/reel.json --only landscape-60 --from 20 --to 26 --force
```
A 60 s, 60 fps render is 3,600 frames and takes a few minutes; tell the user before starting long renders.

Tell the user which files to post where: vertical for Reels/Shorts, landscape for LinkedIn/website.
Suggest the 30 s cut for ads and hooks, 60 s for organic posts.

## Things that go wrong
- **Text overflows**: measure with `width(str, weight, size, fam)` and shrink or break lines; vertical
  needs shorter lines and bigger type than landscape.
- **Missing glyphs** (₹, €, accented letters): `reel.py fonts` keeps Latin-1, ₹, €, arrows and ticks.
  Subset fonts you supply yourself the same way or the browser falls back to a system font.
- **Fonts not loaded in render**: family names in `FD/FU/FM` must exactly match reel.json `family`.
- **Flicker or jumps between frames**: something is not a pure function of `u` (state, random, time).
- **Wrong colour flashes at cuts**: the outgoing transition does not end on the next scene's `bg`.
- **Copyright**: never use other people's music, characters, logos or footage. Only the user's own
  brand assets, open-licensed fonts and things drawn in code.

<!-- universal-video-engine -->
# Universal engine (new requests)


# promo-reel

Thin orchestration over the shared engine in `<video-system>` (docs: `<video-system>/docs/`). Do not re-implement anything the engine already does.

## When to use
Launch videos, ads, showreels, social clips. Preset creative-promo (bold type, burned captions, short scenes).

## Inputs
Product facts (only true claims), brand colours if any, aspect, length (15-60 s).

## Analysis and workflow
Profile promo: hook, problem, feature-1..3, call-to-action. Scenes are short (under 15 s). No invented statistics or testimonials.

## How to run (the engine does the work; this skill only decides and orchestrates)
1. `cd <video-system> && python -m vs create "<the user's request>" --dir <project dir>` picks the workflow, preset, duration, aspect and language. Show the user the one-line result; ask only if it prints `cannot infer`.
2. Research (if `needs.research` is true): write `research/sources.md`: each claim with an official or primary URL, uncertainty marked. Never invent facts; user material wins.
3. Write `script.json` (fields in `<video-system>/docs/VIDEO_WORKFLOWS.md`; scene purposes for this profile are in `script.skeleton.json` after the first `run`). Narration is a story, not headings read aloud. Layouts: title bullets code steps chart stats quote timeline compare diagram recap. Use `[pause]` (0.7 s) / `[pause:N]` for intentional silence, `cues` (plain words, no hyphens or possessives) to sync reveals to speech.
4. `cd <video-system> && python -m vs run <dir>` runs every pending stage; run it again after a failure and finished stages are kept. Add `--no-render` for a dry build, then `cd <video-system> && python -m vs snap <dir>` for a contact sheet of stills.
5. Inspect `quality/quality-report.md` and the contact sheet. Fix the script and rerun; never hand back a FAIL report as success.

## Provider failure handling
Kokoro unavailable or Sarvam key missing: stop and tell the user (no silent fallback voice, never Windows SAPI). Missing toolchain for a code language: the code is shown labelled UNVERIFIED, never with invented output. GPU encoder busy: check `cd <video-system> && python -m vs plan <dir>`; the render resumes from cached frames.

## Validation
`quality/quality-report.md` is produced by executable checks (video, audio gaps/clipping/loudness, subtitles validity and sync, script structure, code execution). Critical failure = FAIL = not done.

## Deliverables
Same as universal-video; for bespoke motion graphics keep using promo-reel scripts directly.
