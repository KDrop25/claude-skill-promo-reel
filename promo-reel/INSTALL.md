# Installing the promo-reel skill for Claude Code

1. Copy this `promo-reel` folder to your personal skills directory so it works in every project:
   - macOS / Linux: `~/.claude/skills/promo-reel/`
   - Windows: `%USERPROFILE%\.claude\skills\promo-reel\`
   (Or put it in a single repo at `.claude/skills/promo-reel/` to share it with that project's team.)
2. One-time dependencies:
   ```
   pip install numpy scipy playwright fonttools pillow
   python -m playwright install chromium
   ```
   plus ffmpeg (`winget install ffmpeg`, `brew install ffmpeg` or `sudo apt install ffmpeg`).
3. Open any project, run `claude`, and ask for a promo video, or type `/promo-reel`.
   Claude reads the project, storyboards, builds and renders into `reel/dist/`.

Check your setup any time with `python ~/.claude/skills/promo-reel/scripts/reel.py doctor`.
