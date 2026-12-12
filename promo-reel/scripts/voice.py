"""Local, GPU voice generation for promo-reel. No system voices, no fallback engines.

  hi / Hinglish  ->  Indic Parler-TTS (ai4bharat/indic-parler-tts, local copy), CUDA only
  en             ->  Kokoro-82M (hexgrad/Kokoro-82M, local copy), CUDA if torch sees it, else CPU (logged)

usage:
  python voice.py --lang hi|en --text-file FILE --out OUT.wav [--voice NAME] [--speed X]

API:
  synthesize(text, lang, out_path, voice=None, speed=1.0) -> float   (audio duration in seconds)

If an engine cannot load, this raises EngineError. It never switches engine.
"""
import argparse, gc, json, pathlib, re, sys, time

import numpy as np
import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
SKILL = HERE.parent
MODELS = SKILL / 'models'
PRESETS = json.loads((HERE / 'voice_presets.json').read_text(encoding='utf-8'))

PARLER_DIR = MODELS / 'indic-parler-tts'
KOKORO_DIR = MODELS / 'Kokoro-82M'
PARLER_MAX_PROMPT_TOKENS = 200     # keep each chunk under this many prompt tokens
GAP_SECONDS = 0.15                 # silence between chunks

_cache = {}


class EngineError(RuntimeError):
    pass


def log(msg):
    print(f'[voice] {msg}', file=sys.stderr, flush=True)


def _torch():
    try:
        import torch
    except ImportError as e:
        raise EngineError('torch is not installed in .venv-voice') from e
    return torch


def chunk_text(text, tokenizer=None, max_tokens=PARLER_MAX_PROMPT_TOKENS):
    """Split on sentence ends (Hindi danda, '.', '?', '!'); pack sentences up to max_tokens."""
    parts = [p.strip() for p in re.split(r'(?<=[।.!?])\s+', text.strip()) if p.strip()]
    chunks, cur = [], ''
    for p in parts:
        cand = f'{cur} {p}'.strip()
        if tokenizer is not None and len(tokenizer(cand).input_ids) > max_tokens and cur:
            chunks.append(cur); cur = p
        else:
            cur = cand
    if cur:
        chunks.append(cur)
    return chunks


def resolve_preset(lang, voice):
    table = PRESETS[lang]
    if voice is None:
        voice = table['default']
    if voice in table['presets']:
        return voice, table['presets'][voice]
    return voice, voice  # raw description (hi) or raw Kokoro voice name (en)


# ---------------------------------------------------------------- Parler (Hindi / Hinglish)
def load_parler():
    if 'parler' in _cache:
        return _cache['parler']
    torch = _torch()
    if not torch.cuda.is_available():
        raise EngineError('Indic Parler-TTS needs CUDA, and torch cannot see the GPU. Refusing to run on CPU.')
    if not PARLER_DIR.exists() or not any(PARLER_DIR.iterdir()):
        raise EngineError(f'Indic Parler-TTS model folder missing or empty: {PARLER_DIR}. Run the voice setup (MODELS.md).')
    try:
        from parler_tts import ParlerTTSForConditionalGeneration
    except ImportError as e:
        raise EngineError('parler_tts is not installed in .venv-voice (git install of parler-tts still pending). '
                          'Hindi cannot be rendered yet; no other engine is used.') from e
    from transformers import AutoTokenizer
    t0 = time.time()
    dtype = torch.float16
    model = ParlerTTSForConditionalGeneration.from_pretrained(str(PARLER_DIR), torch_dtype=dtype).to('cuda:0')
    tok = AutoTokenizer.from_pretrained(str(PARLER_DIR))
    desc_tok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    log(f'parler loaded on cuda:0 dtype={dtype} in {time.time() - t0:.1f}s')
    _cache['parler'] = (model, tok, desc_tok)
    return _cache['parler']


def parler_generate(text, description):
    torch = _torch()
    model, tok, desc_tok = load_parler()
    d = desc_tok(description, return_tensors='pt').to('cuda:0')
    p = tok(text, return_tensors='pt').to('cuda:0')
    with torch.inference_mode():
        gen = model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask,
                             prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
    return gen.float().cpu().numpy().squeeze(), model.config.sampling_rate


def synth_parler(text, description, out_path):
    model, tok, _ = load_parler()
    torch = _torch()
    pieces, sr = [], None
    t0 = time.time()
    chunks = chunk_text(text, tok)
    for i, ch in enumerate(chunks):
        t1 = time.time()
        audio, sr = parler_generate(ch, description)
        pieces.append(audio)
        log(f'  parler chunk {i + 1}/{len(chunks)}: {len(ch)} chars, {time.time() - t1:.1f}s')
    gap = np.zeros(int(GAP_SECONDS * sr), dtype=np.float32)
    out = []
    for i, a in enumerate(pieces):
        out.append(a)
        if i < len(pieces) - 1:
            out.append(gap)
    audio = np.concatenate(out)
    log(f'parler device=cuda:0 dtype=float16 gen_time={time.time() - t0:.1f}s '
        f'peak_vram={torch.cuda.max_memory_allocated() / 2**30:.2f}GiB')
    sf.write(str(out_path), audio, sr)
    return len(audio) / sr


# ---------------------------------------------------------------- Kokoro (English)
def load_kokoro():
    if 'kokoro' in _cache:
        return _cache['kokoro']
    torch = _torch()
    if not KOKORO_DIR.exists() or not (KOKORO_DIR / 'kokoro-v1_0.pth').exists():
        raise EngineError(f'Kokoro-82M weights missing: {KOKORO_DIR}/kokoro-v1_0.pth. Run the voice setup (MODELS.md).')
    from kokoro import KModel, KPipeline
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    t0 = time.time()
    km = KModel(config=str(KOKORO_DIR / 'config.json'), model=str(KOKORO_DIR / 'kokoro-v1_0.pth')).to(device).eval()
    pipe = KPipeline(lang_code='a', model=km, device=device)
    log(f'kokoro loaded on {device} in {time.time() - t0:.1f}s; CUDA visible={torch.cuda.is_available()}')
    _cache['kokoro'] = (pipe, device)
    return _cache['kokoro']


PAUSE_RE = re.compile(r'\[pause(?::([\d.]+))?\]')   # "[pause]" = DEFAULT_PAUSE s, "[pause:3]" = 3 s of silence
DEFAULT_PAUSE = 0.7
SENTENCE_GAP = 0.35                                  # between Kokoro's sentence chunks inside one piece of text


def trim_silence(audio, sr, margin=.05):
    """Cut leading/trailing silence, keeping `margin` s each side. Returns (audio, seconds cut from the start)."""
    if audio.size == 0:
        return audio, 0.0
    idx = np.flatnonzero(np.abs(audio) > max(.006, float(np.abs(audio).max()) * .015))
    if idx.size == 0:
        return audio, 0.0
    a, b = max(0, idx[0] - int(margin * sr)), min(audio.size, idx[-1] + int(margin * sr))
    return audio[a:b], a / sr


def synth_kokoro(text, voice, speed, out_path):
    """Kokoro with pause markers. Also writes <out>.words.json: [{w, start, end}] in seconds, for word-synced animation."""
    pipe, device = load_kokoro()
    voice_path = KOKORO_DIR / 'voices' / f'{voice}.pt'
    if not voice_path.exists():
        raise EngineError(f'Kokoro voice not found: {voice_path}. See MODELS.md for the list.')
    sr, t0 = 24000, time.time()
    parts = PAUSE_RE.split(text)                       # [text, pause, text, pause, ..., text]
    pieces, words, t = [], [], 0.0
    for i in range(0, len(parts), 2):
        seg = parts[i].strip()
        if seg:
            for k, r in enumerate(pipe(seg, voice=str(voice_path), speed=speed)):
                audio = r.audio.detach().cpu().numpy() if hasattr(r.audio, 'detach') else np.asarray(r.audio)
                # Kokoro pads every chunk with ~0.35 s before and ~0.5 s after the voice. Trim it, so a written
                # [pause] is the real gap and sentences inside one segment join with SENTENCE_GAP.
                audio, cut = trim_silence(audio.astype(np.float32), sr)
                if k:
                    pieces.append(np.zeros(int(SENTENCE_GAP * sr), dtype=np.float32)); t += SENTENCE_GAP
                for tk in r.tokens or []:
                    if tk.start_ts is not None and any(ch.isalnum() for ch in tk.text):
                        words.append({'w': tk.text, 'start': round(max(t, t + tk.start_ts - cut), 3),
                                      'end': round(min(t + len(audio) / sr, t + tk.end_ts - cut), 3)})
                pieces.append(audio); t += len(audio) / sr
        if i + 1 < len(parts):
            gap = float(parts[i + 1] or DEFAULT_PAUSE)
            pieces.append(np.zeros(int(gap * sr), dtype=np.float32)); t += gap
    if not pieces:
        raise EngineError('Kokoro returned no audio')
    audio = np.concatenate(pieces)
    log(f'kokoro voice={voice} speed={speed} device={device} dtype=float32 gen_time={time.time() - t0:.1f}s words={len(words)}')
    sf.write(str(out_path), audio, sr)
    pathlib.Path(out_path).with_suffix('.words.json').write_text(json.dumps(words), encoding='utf-8')
    return len(audio) / sr


# ---------------------------------------------------------------- Sarvam (Hindi / Hinglish, cloud API)
SARVAM_URL = 'https://api.sarvam.ai/text-to-speech'
SARVAM_MODEL = 'bulbul:v3'
SARVAM_MAX_CHARS = 900          # well under the 2500-character limit for bulbul:v3


def pack_sentences(text, max_chars):
    """Split on sentence ends and pack sentences into chunks of at most max_chars."""
    parts = [p.strip() for p in re.split(r'(?<=[।.!?])\s+', text.strip()) if p.strip()]
    chunks, cur = [], ''
    for p in parts:
        cand = f'{cur} {p}'.strip()
        if cur and len(cand) > max_chars:
            chunks.append(cur); cur = p
        else:
            cur = cand
    if cur:
        chunks.append(cur)
    return chunks


def synth_sarvam(text, speaker, speed, out_path):
    import base64, io, os, urllib.request
    key = os.environ.get('SARVAM_API_KEY')
    if not key:
        raise EngineError('SARVAM_API_KEY is not set. Hindi needs the Sarvam API key in this environment. No other engine is used.')
    pieces, sr = [], None
    t0 = time.time()
    chunks = pack_sentences(text, SARVAM_MAX_CHARS)
    for i, ch in enumerate(chunks):
        body = json.dumps({'text': ch, 'language_code': 'hi-IN', 'speaker': speaker, 'model': SARVAM_MODEL,
                           'pace': speed, 'speech_sample_rate': 24000, 'output_audio_codec': 'wav'}).encode('utf-8')
        req = urllib.request.Request(SARVAM_URL, data=body, method='POST',
                                     headers={'api-subscription-key': key, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read().decode('utf-8'))
        except Exception as e:
            raise EngineError(f'Sarvam request failed (chunk {i + 1}/{len(chunks)}): {e}. No other engine is used.') from e
        wav, sr_i = sf.read(io.BytesIO(base64.b64decode(''.join(data['audios']))), dtype='float32')
        if wav.ndim > 1:
            wav = wav.mean(axis=1)
        sr = sr_i
        pieces.append(wav)
        log(f'  sarvam chunk {i + 1}/{len(chunks)}: {len(ch)} chars, {time.time() - t0:.1f}s elapsed')
    gap = np.zeros(int(GAP_SECONDS * sr), dtype=np.float32)
    out = []
    for i, a in enumerate(pieces):
        out.append(a)
        if i < len(pieces) - 1:
            out.append(gap)
    audio = np.concatenate(out)
    log(f'sarvam model={SARVAM_MODEL} speaker={speaker} device=cloud gen_time={time.time() - t0:.1f}s')
    sf.write(str(out_path), audio, sr)
    return len(audio) / sr


# ---------------------------------------------------------------- public
def synthesize(text, lang, out_path, voice=None, speed=1.0):
    if lang not in ('hi', 'en'):
        raise EngineError(f'unsupported lang {lang!r}; use hi or en')
    out_path = pathlib.Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    name, value = resolve_preset(lang, voice)
    if lang == 'hi':
        log(f'lang=hi engine=sarvam voice={name} speaker={value}')
        dur = synth_sarvam(PAUSE_RE.sub(' ', text), value, speed, out_path)
    else:
        log(f'lang=en engine=kokoro voice={name}')
        dur = synth_kokoro(text, value, speed, out_path)
    gc.collect()
    _torch().cuda.empty_cache() if _torch().cuda.is_available() else None
    return dur


def unload():
    _cache.clear()
    gc.collect()
    torch = _torch()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--lang', required=True, choices=['hi', 'en'])
    ap.add_argument('--text-file', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--voice')
    ap.add_argument('--speed', type=float, default=1.0)
    a = ap.parse_args()
    text = pathlib.Path(a.text_file).read_text(encoding='utf-8').strip()
    try:
        dur = synthesize(text, a.lang, a.out, a.voice, a.speed)
    except EngineError as e:
        sys.exit(f'voice: {e}')
    print(f'{a.out}: {dur:.2f}s')


if __name__ == '__main__':
    main()
