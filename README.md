# promo-reel (Claude Code skill)

A Claude Code skill that makes motion-graphics promo videos for any project — launch videos, product
videos, explainers, reels and shorts — rendered to MP4 with an original, royalty-free synthesized
soundtrack, in landscape 16:9 (LinkedIn, website, YouTube) and/or vertical 9:16 (Instagram Reels,
YouTube Shorts).

Every frame is drawn on a canvas by deterministic JavaScript, previewed as an HTML page,
screenshotted frame-by-frame in headless Chromium and encoded with ffmpeg. The soundtrack is
synthesized from a JSON score you write, so its hits line up with the visuals.

## Install

```sh
git clone https://github.com/KDrop25/claude-skill-promo-reel
cp -r claude-skill-promo-reel/promo-reel ~/.claude/skills/
pip install numpy scipy playwright fonttools pillow
python -m playwright install chromium
```

Plus ffmpeg on PATH (`winget install ffmpeg`, `brew install ffmpeg` or `sudo apt install ffmpeg`).
Check your setup any time with `python ~/.claude/skills/promo-reel/scripts/reel.py doctor`.
On Windows: `%USERPROFILE%\.claude\skills\promo-reel\`. To share with one project's team instead,
put it at `.claude/skills/promo-reel/` in that repo.

Optional narration voices: Kokoro (English, GPU) or Sarvam (Hindi/Hinglish, needs the
`SARVAM_API_KEY` environment variable). No system voices are used.

## Use

Ask Claude Code for a promo video, or type `/promo-reel`. The skill reads the project (README,
landing page, brand assets, UI), storyboards, builds the scenes and renders into `reel/dist/`:

- `scripts/reel.py` — CLI: `doctor`, `new`, `fonts`, `music`, `build`, `snap`, `render`, `all`
- `engine/` — canvas animation helpers, timeline/playback, page shell
- `templates/` — starter `reel.json`, `scenes.js`, `score-15.json`
- `examples/ordrly/` — a complete production reel: 12 scenes, 60s + 30s cuts, both aspects, two scores
- `reference/design.md`, `reference/sound.md` — art direction, motion principles, score writing

Honesty rules are built in: only claims the project itself makes go on screen — no invented customer
counts, ratings, testimonials or pricing.

Note: the "Universal engine" section at the end of `SKILL.md` orchestrates an optional external
video engine (path given as `<video-system>`); the core `reel.py` workflow above is self-contained
and needs nothing else.

Example fonts (Bricolage Grotesque, Fraunces, JetBrains Mono) are SIL Open Font License fonts.

## License

MIT
