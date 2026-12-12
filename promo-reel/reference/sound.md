# Sound reference

`scripts/music.py` turns a score JSON into a stereo 48 kHz WAV that is exactly the reel's length and
loops seamlessly (the tail wraps into the start). Everything is synthesized: kick, hats, claps, bass,
detuned-saw pads, plucked arpeggios, an optional melody, and a library of UI sound effects. The full
schema is in the docstring at the top of `music.py`; `examples/ordrly/score-60.json` and
`score-30.json` are complete real scores.

## Tempo and bars

A bar at 128 BPM is 1.875 s, so 15, 30, 45 and 60 s are exactly 8, 16, 24 and 32 bars. For other
lengths `music.py` nudges the BPM so the length is a whole number of bars; keep section bar counts
summing to that total (it prints the bar count). Use 120-132 BPM for energetic product reels, ~100 BPM
with `"mood": "chill"` for calm or premium brands.

## Arrangement arc

Map sections to the storyboard:

| Section | Typical bars (60 s / 30 s / 15 s) | What it does |
|---|---|---|
| `intro` | 2 / 2 / 1 | pad only, arpeggio enters in its last bar; sits under the hook |
| `groove` | 8 / 5 / 6 | full drums, bass, plucks: the product beats |
| `half` | 2 / - / - | half-time dip, a breath under a denser scene |
| `groove` + `"busy": true` | 8 / 4 / - | extra off-beat claps, on a second progression `B` for lift |
| `break` + `"riser": true` | 2 / 1 / - | drums out, riser and clap roll into the strongest beat |
| `groove` + `"melody"` | 8 / 3 / - | the hook melody over the final stretch |
| `outro` | 2 / 1 / 1 | drums drop out so the end card and CTA breathe |

Progressions are chord names: bright `D A Bm G` / `G A F#m Bm`; moody `Am F C G`; warm `C G Am F`;
tense `Em C G D`. Melody notes are MIDI numbers (60 = middle C); keep them in the key, 4 or 8 notes.

## Sound design

`cuts`: every scene start except the first (and except any scene that begins on a continuous moment,
like a reveal straight after a collapse). Each cut is a whoosh that lands on a low boom.

`sfx`: put a sound on every meaningful visual hit. Good mappings:

| Visual | SFX |
|---|---|
| typing, items landing, chips popping | `tick`, `blip` (rising freqs for a sequence), `arp` |
| count-up numbers | `ticks` with `every` ≈ 0.05-0.06 s over the count duration |
| payment, purchase, success | `register`, then `chime` |
| scanner, device ready | `beep` |
| failure, offline, warning | `error` |
| printer/machine working | `printer` with `dur` matching the animation |
| objects flying, fast moves | `whoosh` (short, `f0`/`f1` to shape the sweep) |
| big landings, logo hits | `boom`, `pop`, `clap` |

Time each effect to the frame where the visual *lands*, not where it starts. For a cut that reuses a
scene at a different speed, absolute time = `scene_start + u / speed`.

Keep levels modest: defaults are balanced against the music; use `gain` 0.05-0.15 for blips and
0.3-0.5 for hits. The master is soft-clipped and normalised to about -1 dBFS.
