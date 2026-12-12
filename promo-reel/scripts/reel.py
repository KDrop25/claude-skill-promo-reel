#!/usr/bin/env python3
"""promo-reel CLI.

  python reel.py doctor                              check dependencies
  python reel.py new [reel]                          scaffold a reel folder from the templates
  python reel.py fonts "Bricolage Grotesque" [--dir reel/fonts]   fetch a Google Font (OFL) as TTF
  python reel.py music  reel/reel.json [--only ID]   synthesize soundtracks (wav + mp3 preview)
  python reel.py build  reel/reel.json [--only ID]   bundle self-contained preview pages
  python reel.py snap   reel/reel.json --only ID --times 1,4.5,9 [--cols 4]   contact sheet PNG for visual QA
  python reel.py render reel/reel.json [--only ID] [--fps 60] [--from S] [--to S] [--force]
  python reel.py all    reel/reel.json [--only ID]   music + build + render

Everything is written to <reel dir>/dist/. See SKILL.md for the reel.json format.
"""
import argparse, base64, json, mimetypes, os, pathlib, re, shutil, subprocess, sys, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ENGINE = HERE.parent / 'engine'

# ---------------------------------------------------------------- helpers
def load(cfg_path):
    cfg_path = pathlib.Path(cfg_path).resolve()
    cfg = json.loads(cfg_path.read_text(encoding='utf-8'))
    root = cfg_path.parent
    dist = root / 'dist'; dist.mkdir(exist_ok=True)
    return cfg, root, dist

def outputs(cfg, only):
    outs = cfg['outputs']
    if only:
        wanted = set(only.split(','))
        outs = [o for o in outs if o['id'] in wanted]
        if not outs: sys.exit(f'no output with id {only}; have: {[o["id"] for o in cfg["outputs"]]}')
    return outs

def data_uri(path):
    mime = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    if str(path).endswith('.woff2'): mime = 'font/woff2'
    if str(path).endswith('.ttf'): mime = 'font/ttf'
    if str(path).endswith('.otf'): mime = 'font/otf'
    return f'data:{mime};base64,' + base64.b64encode(pathlib.Path(path).read_bytes()).decode()

def need(cmd):
    if not shutil.which(cmd): sys.exit(f'{cmd} not found on PATH. Install it first (see SKILL.md > Setup).')

# ---------------------------------------------------------------- doctor
def cmd_doctor(a):
    ok = True
    for mod in ('numpy', 'scipy', 'playwright'):
        try: __import__(mod); print(f'ok   python: {mod}')
        except ImportError: ok = False; print(f'MISS python: {mod}  ->  pip install {mod}')
    try:
        import fontTools; print('ok   python: fonttools (optional, subsets fonts)')
    except ImportError: print('opt  python: fonttools not installed (fonts will be embedded unsubsetted)')
    print(('ok   ' if shutil.which('ffmpeg') else 'MISS ') + 'ffmpeg' + ('' if shutil.which('ffmpeg') else '  ->  install ffmpeg (winget/brew/apt)'))
    ok = ok and bool(shutil.which('ffmpeg'))
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p: p.chromium.launch().close()
        print('ok   chromium for playwright')
    except Exception as e:
        ok = False; print('MISS chromium  ->  python -m playwright install chromium')
    print('ready' if ok else 'fix the MISS lines above')

# ---------------------------------------------------------------- new
def cmd_new(a):
    dst = pathlib.Path(a.dir)
    if dst.exists() and any(dst.iterdir()): sys.exit(f'{dst} already exists and is not empty')
    shutil.copytree(HERE.parent / 'templates', dst, dirs_exist_ok=True)
    (dst / 'fonts').mkdir(exist_ok=True); (dst / 'assets').mkdir(exist_ok=True)
    gi = dst / '.gitignore'; gi.write_text('dist/frames-*/\ndist/*.wav\ndist/snap-*\n')
    print(f'created {dst}/ (reel.json, scenes.js, score-15.json, fonts/, assets/)')

# ---------------------------------------------------------------- fonts
def cmd_fonts(a):
    family = a.family
    slug = re.sub(r'[^a-z0-9]', '', family.lower())
    out = pathlib.Path(a.dir); out.mkdir(parents=True, exist_ok=True)
    base = f'https://raw.githubusercontent.com/google/fonts/main/ofl/{slug}'
    try:
        meta = urllib.request.urlopen(urllib.request.Request(f'{base}/METADATA.pb', headers={'User-Agent': 'promo-reel'})).read().decode()
    except Exception as e:
        sys.exit(f'could not find {family} in google/fonts (ofl/{slug}): {e}\nCheck the exact family name at fonts.google.com; only OFL-licensed fonts are supported.')
    files = re.findall(r'filename:\s*"([^"]+\.ttf)"', meta)
    var = [f for f in files if '[' in f and 'Italic' not in f]
    picks = var[:1] or [f for f in files if re.search(r'-(Regular|Medium|SemiBold|Bold|ExtraBold|Black)\.ttf$', f)]
    if not picks: sys.exit(f'no TTF files listed for {family}')
    var = set(var); picks = [{'name': f, 'download_url': f'{base}/{urllib.parse.quote(f)}'} for f in picks]
    var = [f for f in picks if f['name'] in var]
    clean = family.replace(' ', '')
    for f in picks:
        dst = out / (f'{clean}.ttf' if f in var else f['name'])
        urllib.request.urlretrieve(f['download_url'], dst)
        try:
            from fontTools import subset
            opts = subset.Options(); opts.layout_features = ['*']
            font = subset.load_font(str(dst), opts)
            sub = subset.Subsetter(opts)
            extra = {'devanagari': list(range(0x900, 0x980)) + list(range(0xA8E0, 0xA900)) + [0x200C, 0x200D, 0x25CC]}
            uni = list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + [0x2014, 0x2019, 0x201C, 0x201D, 0x2022, 0x20B9, 0x20AC, 0x2192, 0x2713]
            for sc in (a.scripts or '').split(','):
                if sc: uni += extra[sc.strip().lower()]   # KeyError = unsupported script name
            sub.populate(unicodes=uni)
            sub.subset(font); subset.save_font(font, str(dst), opts)
        except ImportError:
            pass
        print(f'saved {dst} ({dst.stat().st_size//1024} KB)')
    print(f'add to reel.json fonts: {{"family": "{family}", "file": "fonts/{clean if var else picks[0]["name"]}{".ttf" if var else ""}"}}')

# ---------------------------------------------------------------- music
def cmd_music(a):
    cfg, root, dist = load(a.config)
    done = set()
    for o in outputs(cfg, a.only):
        score = o.get('score')
        if not score or score in done: continue
        done.add(score)
        wav = dist / (pathlib.Path(score).stem + '.wav')
        subprocess.run([sys.executable, str(HERE / 'music.py'), str(root / score), str(wav)], check=True)
        if shutil.which('ffmpeg'):
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-c:a', 'libmp3lame', '-b:a', '112k', str(wav.with_suffix('.mp3'))], check=True)

# ---------------------------------------------------------------- build
def build_one(cfg, root, dist, o):
    W, H = int(o['width']), int(o['height'])
    page = {'bg': '#F4F1EA', 'ink': '#1B1B1B', 'muted': '#666666', 'accent': '#333333',
            'bg_dark': '#141414', 'ink_dark': '#F2F2F2', 'muted_dark': '#A0A0A0', 'accent_dark': '#DDDDDD'}
    page.update(cfg.get('page', {}))
    faces, fams = [], []
    for f in cfg.get('fonts', []):
        p = root / f['file']
        if not p.exists():
            print(f'warning: font file {p} not found; "{f["family"]}" will fall back to a system font'); continue
        fmt = {'.ttf': 'truetype', '.otf': 'opentype', '.woff2': 'woff2', '.woff': 'woff'}[p.suffix]
        faces.append(f'@font-face{{font-family:"{f["family"]}";src:url({data_uri(p)}) format("{fmt}");font-weight:100 900;font-display:block}}')
        fams.append(f['family'])
    imgs = {k: data_uri(root / v) for k, v in cfg.get('images', {}).items()}
    scenes = (root / o.get('scenes', cfg['scenes'])).read_text(encoding='utf-8')
    script = '\n'.join([
        f'const W = {W}, H = {H}, CUT = {json.dumps(str(o["cut"]))}, REEL_LANG = {json.dumps(cfg.get("lang", "en"))};',
        f'const IMG_SRC = {json.dumps(imgs)};',
        f'const FONT_FAMILIES = {json.dumps(fams)};',
        (ENGINE / 'core.js').read_text(encoding='utf-8'), scenes, (ENGINE / 'runtime.js').read_text(encoding='utf-8')])
    audio_tag = sound_btn = ''
    if o.get('score'):
        mp3 = dist / (pathlib.Path(o['score']).stem + '.mp3')
        if mp3.exists():
            audio_tag = f'<audio id="aud" preload="auto" loop src="{data_uri(mp3)}"></audio>'
            sound_btn = '<button id="snd" aria-label="Turn sound on" aria-pressed="false"><svg viewBox="0 0 20 20" id="sico"></svg></button>'
    ui_font = f'"{fams[-1]}", system-ui, sans-serif' if fams else 'system-ui, sans-serif'
    html = (ENGINE / 'shell.html').read_text(encoding='utf-8')
    rep = {'TITLE': f'{cfg.get("title", "Reel")} — {o["id"]}', 'FONTFACES': '\n'.join(faces), 'UI_FONT': ui_font,
           'AR_W': str(W), 'AR_H': str(H), 'STAGE_MAX': '1600' if W >= H else '560', 'W': str(W),
           'ARIA': f'{cfg.get("title", "Reel")} animated video, {o["id"]}', 'AUDIO_TAG': audio_tag, 'SOUND_BUTTON': sound_btn,
           'PAGE_BG': page['bg'], 'PAGE_INK': page['ink'], 'PAGE_MUTED': page['muted'], 'PAGE_ACCENT': page['accent'],
           'PAGE_BG_DARK': page['bg_dark'], 'PAGE_INK_DARK': page['ink_dark'], 'PAGE_MUTED_DARK': page['muted_dark'], 'PAGE_ACCENT_DARK': page['accent_dark'],
           'SCRIPT': script}
    for k, v in rep.items(): html = html.replace('{{' + k + '}}', v)
    out = dist / f'{cfg.get("name", "reel")}-{o["id"]}.html'
    out.write_text(html, encoding='utf-8')
    return out

def cmd_build(a):
    cfg, root, dist = load(a.config)
    for o in outputs(cfg, a.only):
        p = build_one(cfg, root, dist, o); print(f'built {p} ({p.stat().st_size//1024} KB)')

# ---------------------------------------------------------------- browser
def open_page(p, html, W, H):
    # PROMO_CHROME_GPU=1 asks Chromium to rasterise canvas on the GPU (ANGLE/D3D11 on Windows).
    gpu_args = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11'] if os.environ.get('PROMO_CHROME_GPU') == '1' else []
    b = p.chromium.launch(args=gpu_args)
    pg = b.new_page(viewport={'width': max(W, 400), 'height': max(H, 400)})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.goto(html.resolve().as_uri() + '?render=1')
    try: pg.wait_for_function('window.__ready === true', timeout=30000)
    except Exception: sys.exit('page never became ready:\n' + '\n'.join(errors))
    return b, pg, errors

def cmd_snap(a):
    from playwright.sync_api import sync_playwright
    cfg, root, dist = load(a.config)
    o = outputs(cfg, a.only)[0]
    html = build_one(cfg, root, dist, o)
    W, H = int(o['width']), int(o['height'])
    times = [float(x) for x in a.times.split(',')]
    shots = []
    with sync_playwright() as p:
        b, pg, errors = open_page(p, html, W, H)
        for t in times:
            data = pg.evaluate(f'window.__frame({t}, .85)')
            f = dist / f'snap-{o["id"]}-{t:06.2f}.jpg'; f.write_bytes(base64.b64decode(data.split(',')[1])); shots.append(f)
        b.close()
    if errors: print('PAGE ERRORS:\n' + '\n'.join(errors))
    try:
        from PIL import Image, ImageDraw
        cols = a.cols; tw = 480 if W >= H else 270; th = round(tw*H/W)
        rows = (len(shots) + cols - 1)//cols
        sheet = Image.new('RGB', (cols*tw, rows*(th+22)), 'white'); d = ImageDraw.Draw(sheet)
        for i, (f, t) in enumerate(zip(shots, times)):
            x, y = (i % cols)*tw, (i//cols)*(th+22)
            sheet.paste(Image.open(f).resize((tw, th)), (x, y + 22)); d.text((x + 6, y + 5), f't={t}s', fill='black')
        out = dist / f'sheet-{o["id"]}.png'; sheet.save(out)
        for f in shots: f.unlink()
        print(f'contact sheet: {out}')
    except ImportError:
        print('Pillow not installed; individual frames left in dist/: ' + ', '.join(s.name for s in shots))

# ---------------------------------------------------------------- render
def cmd_render(a):
    need('ffmpeg')
    from playwright.sync_api import sync_playwright
    cfg, root, dist = load(a.config)
    for o in outputs(cfg, a.only):
        html = build_one(cfg, root, dist, o)
        W, H = int(o['width']), int(o['height'])
        frames = dist / f'frames-{o["id"]}'
        if a.force and a.start == 0 and a.end is None and frames.exists(): shutil.rmtree(frames)
        frames.mkdir(exist_ok=True)
        with sync_playwright() as p:
            b, pg, errors = open_page(p, html, W, H)
            dur = pg.evaluate('window.__duration'); total = round(dur*a.fps)
            lo = round(a.start*a.fps); hi = min(total, round((a.end if a.end is not None else dur)*a.fps))
            print(f'[{o["id"]}] {W}x{H}, {dur}s, rendering frames {lo}..{hi-1} of {total}')
            for i in range(lo, hi):
                f = frames / f'{i:05d}.jpg'
                if f.exists() and not a.force: continue
                f.write_bytes(base64.b64decode(pg.evaluate(f'window.__frame({i/a.fps}, .93)').split(',')[1]))
                if i % (a.fps*5) == 0: print(f'  {i/a.fps:.0f}s', flush=True)
            b.close()
        missing = [i for i in range(total) if not (frames / f'{i:05d}.jpg').exists()]
        if missing:
            print(f'  {len(missing)} frames still missing; rerun without --from/--to to finish'); continue
        out = dist / f'{cfg.get("name", "reel")}-{o["id"]}.mp4'
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', str(frames / '%05d.jpg')]
        wav = dist / (pathlib.Path(o['score']).stem + '.wav') if o.get('score') else None
        if wav and wav.exists(): cmd += ['-i', str(wav), '-c:a', 'aac', '-b:a', '192k', '-shortest']
        elif o.get('score'): print('  no soundtrack wav yet (run music first); encoding silent video')
        tail = ['-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
        gpu = ['-c:v', 'h264_nvenc', '-preset', 'p6', '-tune', 'hq', '-rc', 'vbr', '-cq', '19', '-b:v', '0']
        cpu = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18']
        # PROMO_ENCODER=nvenc uses the NVIDIA GPU encoder; falls back to libx264 if it fails.
        if os.environ.get('PROMO_ENCODER') == 'nvenc':
            r = subprocess.run(cmd + gpu + tail)
            if r.returncode != 0:
                print('  nvenc failed, falling back to libx264'); subprocess.run(cmd + cpu + tail, check=True)
        else:
            subprocess.run(cmd + cpu + tail, check=True)
        print(f'  wrote {out}')

def cmd_all(a):
    cmd_music(a); cmd_build(a)
    a.fps, a.start, a.end, a.force = 60, 0, None, False
    cmd_render(a)

# ---------------------------------------------------------------- voice
VOICE_PY = HERE.parent / '.venv-voice' / 'Scripts' / 'python.exe'
VOICE_SCRIPT = HERE / 'voice.py'
ENGINE_LANG = {'kokoro': 'en', 'sarvam': 'hi'}   # the only engines; no system voices, no fallback

def audio_seconds(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())

def rewrite_cuts(scenes_path, cut_id, entries, length):
    """Replace the CUTS block between /*CUTS-BEGIN*/ and /*CUTS-END*/ with the narration-driven durations."""
    src = scenes_path.read_text(encoding='utf-8')
    if '/*CUTS-BEGIN*/' not in src or '/*CUTS-END*/' not in src:
        return False
    body = ', '.join(f'[{fn}, {d:.2f}]' for fn, d in entries)
    block = (f"/*CUTS-BEGIN*/\nconst CUTS = {{ '{cut_id}': {{ length: {length:.2f}, scenes: [{body}] }} }};\n/*CUTS-END*/")
    head, rest = src.split('/*CUTS-BEGIN*/', 1)
    _, tail = rest.split('/*CUTS-END*/', 1)
    scenes_path.write_text(head + block + tail, encoding='utf-8')
    return True

def cmd_voice(a):
    if not VOICE_PY.exists():
        sys.exit(f'voice: {VOICE_PY} not found. Voice setup is not finished (see models/MODELS.md).')
    cfg, root, dist = load(a.config)
    nar_path = root / 'narration.json'
    if not nar_path.exists():
        sys.exit(f'voice: narration.json not found next to {a.config}')
    nar = json.loads(nar_path.read_text(encoding='utf-8'))
    want = ENGINE_LANG[a.engine]
    vdir = dist / 'voice'; vdir.mkdir(parents=True, exist_ok=True)
    entries, report = [], []
    for sc in nar['scenes']:
        fn, lang = sc['fn'], sc['lang']
        if lang != want:
            sys.exit(f'voice: scene {fn} is lang={lang}; --engine {a.engine} only does {want}. Refusing to switch engine.')
        txt = vdir / f'{fn}.txt'; txt.write_text(sc['text'], encoding='utf-8')
        wav = vdir / f'{fn}.wav'
        cmd = [str(VOICE_PY), str(VOICE_SCRIPT), '--lang', lang, '--text-file', str(txt), '--out', str(wav)]
        if sc.get('voice'): cmd += ['--voice', sc['voice']]
        if sc.get('speed'): cmd += ['--speed', str(sc['speed'])]
        if subprocess.run(cmd).returncode != 0:
            sys.exit(f'voice: {fn} failed on engine {a.engine}. No fallback is used; fix the error above and rerun.')
        nar_len = audio_seconds(wav)
        need = nar_len + a.pad_before + a.pad_after
        if 'max' in sc and need > float(sc['max']):
            sys.exit(f'voice: {fn} narration {nar_len:.2f}s + padding {a.pad_before + a.pad_after:.2f}s = {need:.2f}s '
                     f'is longer than its max {sc["max"]}s. Shorten the text or raise max in narration.json.')
        dur = round(max(float(sc.get('min', 2.5)), need), 2)
        entries.append((fn, dur))
        report.append({'fn': fn, 'lang': lang, 'voice': sc.get('voice'), 'narration': round(nar_len, 3),
                       'offset': a.pad_before, 'duration': dur, 'wav': str(wav.relative_to(root))})
        print(f'{fn}: narration {nar_len:.2f}s -> scene {dur:.2f}s  ({wav.name})')
    total = sum(d for _, d in entries)
    if 'length' in nar and abs(total - float(nar['length'])) > 0.005:
        sys.exit(f'voice: scene durations sum to {total:.2f}s, but narration.json length is {nar["length"]}s. Adjust the text or length.')
    (vdir / 'durations.json').write_text(json.dumps({'cut': nar.get('cut', '50'), 'length': round(total, 2), 'scenes': report}, indent=2), encoding='utf-8')
    scenes_path = root / cfg.get('scenes', 'scenes.js')
    if rewrite_cuts(scenes_path, nar.get('cut', '50'), entries, total):
        print(f'updated CUTS in {scenes_path.name}: {len(entries)} scenes, {total:.2f}s')
    else:
        print(f'WARNING: {scenes_path.name} has no /*CUTS-BEGIN*/ .. /*CUTS-END*/ markers, so CUTS was not updated. Durations are in dist/voice/durations.json.')
    print(f'ok: {len(entries)} scenes, {total:.2f}s total, engine={a.engine}')

# ---------------------------------------------------------------- main
if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    sp.add_parser('doctor')
    n = sp.add_parser('new'); n.add_argument('dir', nargs='?', default='reel')
    f = sp.add_parser('fonts'); f.add_argument('family'); f.add_argument('--dir', default='reel/fonts'); f.add_argument('--scripts', default='', help='extra scripts to keep when subsetting, e.g. devanagari')
    for name in ('music', 'build', 'all'):
        s = sp.add_parser(name); s.add_argument('config'); s.add_argument('--only')
    s = sp.add_parser('snap'); s.add_argument('config'); s.add_argument('--only', required=True); s.add_argument('--times', required=True); s.add_argument('--cols', type=int, default=4)
    s = sp.add_parser('render'); s.add_argument('config'); s.add_argument('--only'); s.add_argument('--fps', type=int, default=60)
    s.add_argument('--from', dest='start', type=float, default=0); s.add_argument('--to', dest='end', type=float); s.add_argument('--force', action='store_true')
    s = sp.add_parser('voice'); s.add_argument('config')
    s.add_argument('--engine', required=True, choices=['sarvam', 'kokoro'], help='required; kokoro = English (GPU), sarvam = Hindi/Hinglish (Sarvam API, needs SARVAM_API_KEY). No default, no system voices.')
    s.add_argument('--pad-before', dest='pad_before', type=float, default=0.6); s.add_argument('--pad-after', dest='pad_after', type=float, default=0.8)
    a = ap.parse_args()
    {'doctor': cmd_doctor, 'new': cmd_new, 'fonts': cmd_fonts, 'music': cmd_music, 'build': cmd_build, 'snap': cmd_snap, 'render': cmd_render, 'all': cmd_all, 'voice': cmd_voice}[a.cmd](a)
