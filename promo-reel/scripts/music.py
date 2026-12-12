"""Synthesize an original, royalty-free soundtrack for a reel from a score JSON.

usage: python music.py score.json out.wav

Score format (all fields optional except length):
{
  "length": 60,                 # seconds; the track is exactly this long and loops seamlessly
  "bpm": 128,                   # adjusted slightly so `length` is a whole number of bars
  "seed": 7,
  "mood": "bright",             # bright | moody | chill  (timbre + groove defaults)
  "style": "pop",               # pop | desi | funk | corporate | lofi | learning | ambient  (drums, bass, comping and lead)
  "key": "C",                 # learning only: major tonic C | G | D | A | F (drives the progression and the motif)
  "duck_ms": 150,             # attack/release of the ducking, in ms (learning uses 40)
  "duck": [[2.1, 5.4]],         # optional: music bed (not sfx) lowered by duck_db while a voiceover plays
  "duck_db": -11,
  "swing": 0.0,                 # 0..0.5, delays every off-16th (funk/desi feel)
  "progressions": {             # chord names: C, C#, Db, ... with optional m (minor)
    "A": ["D", "A", "Bm", "G"],
    "B": ["G", "A", "F#m", "Bm"]
  },
  "sections": [                 # bars must add up to the track; missing bars are filled with groove
    {"bars": 2, "type": "intro",  "prog": "A"},
    {"bars": 8, "type": "groove", "prog": "A"},
    {"bars": 2, "type": "half",   "prog": "A"},
    {"bars": 8, "type": "groove", "prog": "B", "busy": true},
    {"bars": 2, "type": "break",  "prog": "A", "riser": true},
    {"bars": 8, "type": "groove", "prog": "A", "melody": [74, 76, 78, 76, 74, 73, 71, 73]},
    {"bars": 2, "type": "outro",  "prog": "A"}
  ],
  "cuts": [5, 9, 15],           # scene cut times: whoosh into a low boom
  "sfx": [                      # timed sound design, t in seconds
    {"t": 13.2, "type": "register"},
    {"t": 20.8, "type": "printer", "dur": 1.8},
    {"t": 27.9, "type": "beep"},
    {"t": 41.3, "type": "ticks", "count": 30, "every": 0.057},
    {"t": 46.6, "type": "arp", "count": 7, "every": 0.1, "freq": 659, "step": 1},
    {"t": 10.2, "type": "blip", "freq": 880, "dur": 0.04, "gain": 0.1}
  ]
}
SFX types: tick, ticks, blip, arp, beep, error, whoosh (dur, f0, f1), boom, clap, register, printer (dur), chime, pop, sting (learning motif tag).
Every sfx accepts "gain" and "pan" (-1..1).
"""
import json, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
NOTE = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}

def chord(name):
    minor = name.endswith('m') and not name.endswith('maj')
    root = NOTE[name[:-1] if minor else name]
    base = 57 + ((root - 9) % 12)                     # triad around A3..G#4
    third = 3 if minor else 4
    return [base, base + third, base + 7], 33 + ((root - 9) % 12)

def main(score_path, out_path):
    S = json.load(open(score_path))
    length = float(S['length'])
    bpm0 = S.get('bpm', 128)
    bars_total = max(1, round(length*bpm0/240))
    bpm = bars_total*240/length
    if S.get('style') == 'learning' and not 108 <= bpm <= 116:
        sys.exit(f'learning style needs 108-116 BPM; this score comes out at {bpm:.1f}. Change bpm or length.')
    BEAT = 60/bpm; BAR = BEAT*4
    N = int(round(length*SR))
    rng = np.random.default_rng(S.get('seed', 7))
    mood = S.get('mood', 'bright')
    L = np.zeros(N + SR*3); R = np.zeros(N + SR*3)

    def add(sig, t, pan=0.0, g=1.0):
        i = int(t*SR)
        if i < 0: sig = sig[-i:]; i = 0
        n = min(len(sig), len(L)-i)
        if n <= 0: return
        L[i:i+n] += sig[:n]*g*np.sqrt(0.5*(1-pan)); R[i:i+n] += sig[:n]*g*np.sqrt(0.5*(1+pan))
    def env(n, a=0.005, d=0.2):
        t = np.arange(n)/SR; return np.minimum(t/a, 1.0)*np.exp(-t/d)
    lp = lambda x, f, o=2: sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
    hp = lambda x, f, o=2: sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
    bp = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
    def saw(f, n, det=0.0):
        t = np.arange(n)/SR; out = 0
        for d in (-det, 0, det): out = out + 2*((t*f*(1+d)) % 1) - 1
        return out/3
    hz = lambda m: 440*2**((m-69)/12)

    # ---- instruments ----
    def kick():
        n = int(.45*SR); t = np.arange(n)/SR
        ph = 2*np.pi*np.cumsum(45 + 110*np.exp(-t*28))/SR
        return np.tanh(1.6*np.sin(ph)*np.exp(-t*7)) + 0.3*hp(rng.standard_normal(n),3000)*np.exp(-t*300)
    def hat(d=.04): n = int(.12*SR); return hp(rng.standard_normal(n), 7500)*env(n,.001,d)
    def clap():
        n = int(.3*SR); x = bp(rng.standard_normal(n), 900, 4000); t = np.arange(n)/SR
        e = sum(np.exp(-np.maximum(t-o,0)*60)*(t>=o) for o in (0,.012,.024)) + 0.6*np.exp(-t*14)
        return x*e*0.6
    def tick(): n = int(.03*SR); return bp(rng.standard_normal(n), 2500, 6000)*env(n,.0005,.006)
    def blip(f, d=.12):
        n = int(d*3*SR); t = np.arange(n)/SR
        return (np.sin(2*np.pi*f*t) + .3*np.sin(4*np.pi*f*t))*env(n,.002,d)
    def whoosh(dur=.5, f0=400, f1=6000):
        n = int(dur*SR); x = rng.standard_normal(n); out = np.zeros(n); blk = 512
        for s in range(0, n, blk):
            f = f0*(f1/f0)**(s/n); seg = bp(x[s:s+blk], max(30, f*.7), min(f*1.4, 20000)); out[s:s+len(seg)] = seg
        return out*np.linspace(0,1,n)**2
    def boom():
        n = int(1.2*SR); t = np.arange(n)/SR
        return np.sin(2*np.pi*np.cumsum(38+60*np.exp(-t*12))/SR)*np.exp(-t*3.2)
    def pad(ms, d, cut):
        n = int(d*SR); x = sum(saw(hz(m), n, .006) for m in ms)/len(ms)
        x = lp(x, cut); a = np.minimum(np.arange(n)/(.15*SR), 1); r = np.minimum((n-np.arange(n))/(.2*SR), 1)
        return x*a*r
    def bass(m, d):
        n = int(d*SR); x = lp(saw(hz(m), n, .003), 500, 4); return np.tanh(2*x)*env(n,.004,d*.7)
    def pluck(m, d=.15, cut=3200):
        n = int(d*2.5*SR); t = np.arange(n)/SR; return lp(saw(hz(m), n)*np.exp(-t/d), cut)
    def register():
        n = int(.9*SR); t = np.arange(n)/SR
        bell = sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in ((2093,5),(3136,6),(4186,8)))
        return bell/3 + 0.6*bp(rng.standard_normal(n),3000,9000)*np.exp(-t*60)
    def printer(d):
        n = int(d*SR); t = np.arange(n)/SR
        x = np.sign(np.sin(2*np.pi*90*t))*(.5+.5*np.sign(np.sin(2*np.pi*14*t)))
        return bp(x + .3*rng.standard_normal(n), 400, 3000)*np.minimum(t/.02,1)*np.minimum((d-t)/.03,1)
    def beep(f=1975, d=.12):
        n = int(d*SR); t = np.arange(n)/SR; return np.sign(np.sin(2*np.pi*f*t))*.3*np.minimum((d-t)/.01,1)*np.minimum(t/.003,1)
    def error():
        n = int(.3*SR); t = np.arange(n)/SR; return lp(np.sign(np.sin(2*np.pi*110*t)),1200)*np.exp(-t*8)
    def chime():
        n = int(1.2*SR); t = np.arange(n)/SR
        return sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)/i for i,(f,k) in enumerate(((1568,3),(2349,4),(3136,5)),1))
    def pop():
        n = int(.08*SR); t = np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(900*np.exp(-t*40)+200)/SR)*np.exp(-t*50)

    # style instruments
    def drum(f0, f1, d, noise=0.0, hi=False):
        n = int(d*4*SR); t = np.arange(n)/SR
        x = np.sin(2*np.pi*np.cumsum(f1 + (f0-f1)*np.exp(-t*30))/SR)*np.exp(-t/d)
        if noise: x = x + noise*bp(rng.standard_normal(n), 1500 if hi else 300, 6000 if hi else 1200)*np.exp(-t*80)
        return np.tanh(1.4*x)
    dha = lambda: drum(160, 95, .16, .25)                  # dholak low head, pitch drops
    na = lambda: drum(520, 470, .07, .35, True)            # dholak high head, short ring
    def shaker(): n = int(.07*SR); return hp(rng.standard_normal(n), 5000)*env(n, .012, .02)
    def drone(ms, d):
        n = int(d*SR); t = np.arange(n)/SR
        x = sum(saw(hz(m), n, .002)*(1 + .3*np.sin(2*np.pi*(.7 + .2*i)*t)) for i, m in enumerate(ms))/len(ms)
        return lp(x, 1600)*np.minimum(t/.3, 1)*np.minimum((d - t)/.3, 1)
    def sitar(m, d=.35):
        n = int(d*3*SR); t = np.arange(n)/SR
        f = hz(m)*(1 + .03*np.exp(-t*25))                   # small meend: settles from above
        ph = 2*np.pi*np.cumsum(f)/SR
        x = np.sin(ph) + .55*np.sin(2*ph + .3) + .4*np.sin(3*ph) + .3*np.sign(np.sin(ph))*np.exp(-t*12)
        return bp(x, 250, 5000)*np.exp(-t/d)*np.minimum(t/.002, 1)
    def clav(ms, d=.12):
        n = int(d*2*SR); t = np.arange(n)/SR
        x = sum(np.sign(np.sin(2*np.pi*hz(m + 12)*t)) for m in ms)/len(ms)
        return bp(x, 600, 3500)*np.exp(-t/d)*np.minimum(t/.002, 1)
    def slap(m, d=.14):
        n = int(d*2.5*SR); t = np.arange(n)/SR
        x = lp(saw(hz(m), n), 900 + 2500*np.exp(-6), 4) + .5*np.sin(2*np.pi*hz(m)*t)
        return np.tanh(2.2*x)*np.exp(-t/d)*np.minimum(t/.002, 1)
    def piano(m, d=.6):
        n = int(d*2*SR); t = np.arange(n)/SR; f = hz(m)
        x = sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(1.5 + 2.5*k))/k for k in (1, 2, 3, 4))
        return x*np.minimum(t/.003, 1)
    def rhodes(m, d=1.2):
        n = int(d*SR); t = np.arange(n)/SR; f = hz(m)*(1 + .0025*np.sin(2*np.pi*5*t))
        x = (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*2*f*t)*np.exp(-t*6) + .12*np.sin(2*np.pi*3*f*t)*np.exp(-t*9))
        return lp(x*np.exp(-t*1.6)*np.minimum(t/.004, 1), 2200)
    def marimba(m, d=.5):
        n = int(d*2.5*SR); t = np.arange(n)/SR; f = hz(m)
        x = np.sin(2*np.pi*f*t)*np.exp(-t/.18) + .35*np.sin(2*np.pi*4*f*t)*np.exp(-t/.04)
        return x*np.minimum(t/.002, 1)
    def glass(m, d=2.5):                                       # soft sine bell with a slow tail
        n = int(d*SR); t = np.arange(n)/SR; f = hz(m)
        x = np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*2.01*f*t)*np.exp(-t*3)
        return x*np.minimum(t/.012, 1)*np.exp(-t*2.2/d)
    def sting():
        out = np.zeros(int(1.4*SR))
        for i, m in enumerate((72+TON, 76+TON, 79+TON, 84+TON)):
            x = marimba(m, .6); i0 = int(i*.09*SR); n = min(len(x), len(out)-i0); out[i0:i0+n] += x[:n]
        return out*.8
    def crackle(n):
        x = np.zeros(n); k = rng.integers(0, n, n//900); x[k] = rng.standard_normal(len(k))
        return hp(x, 1500)*.8 + lp(rng.standard_normal(n), 900)*.04
    style = S.get('style', 'pop'); swing = float(S.get('swing', 0))
    sw = lambda s: (BEAT/4)*swing if s % 2 == 1 else 0.0

    timbre = {'bright': dict(pad_cut=1400, pluck_cut=3400, pluck_oct=24),
              'moody':  dict(pad_cut=900,  pluck_cut=2000, pluck_oct=12),
              'chill':  dict(pad_cut=1100, pluck_cut=2400, pluck_oct=12)}[mood]

    # ---- arrangement ----
    KEY = S.get('key', 'C'); TON = NOTE[KEY]
    LEARN_PROG = {'C': {'A': ['C','G','Am','F'], 'B': ['F','C','G','C']}, 'G': {'A': ['G','D','Em','C'], 'B': ['C','G','D','G']},
                  'D': {'A': ['D','A','Bm','G'], 'B': ['G','D','A','D']}, 'A': {'A': ['A','E','F#m','D'], 'B': ['D','A','E','A']},
                  'F': {'A': ['F','C','Dm','Bb'], 'B': ['Bb','F','C','F']}}
    default_prog = LEARN_PROG[KEY] if style == 'learning' else {'A': ['D','A','Bm','G']}
    progs = {k: [chord(c) for c in v] for k, v in S.get('progressions', default_prog).items()}
    # learning: a 2-bar motif from the seed, stepping through the major scale and resting on the tonic at both ends
    deg = [0]
    for _ in range(6): deg.append(min(9, max(-2, deg[-1] + int(rng.choice([-2, -1, 1, 2])))))
    deg = [0] + deg[1:7] + [0]
    MAJ = [0, 2, 4, 5, 7, 9, 11]
    motif = [72 + TON + MAJ[d % 7] + 12 * (d // 7) for d in deg]
    sections = S.get('sections') or [{"bars": 1, "type": "intro"}, {"bars": bars_total - 2, "type": "groove"}, {"bars": 1, "type": "outro"}]
    plan = []
    for sec in sections: plan += [sec]*int(sec['bars'])
    plan = plan[:bars_total]
    while len(plan) < bars_total: plan.append({"type": "groove", "prog": next(iter(progs))})
    arp = [0,2,1,2,0,2,1,2]
    first_in_sec = {}
    for b, sec in enumerate(plan):
        t = b*BAR; typ = sec['type']
        prog = progs[sec.get('prog', next(iter(progs)))]
        idx = first_in_sec.setdefault(id(sec), b); k = b - idx
        tri, root = prog[k % len(prog)]
        full = typ == 'groove'
        if style != 'learning': add(pad([m+12 for m in tri], BAR+.1, timbre['pad_cut']), t, 0, .13 if full else .17)
        if style == 'pop':
            for s in range(16):
                st = t + s*BEAT/4
                if full and s % 4 == 0: add(kick(), st, 0, .85)
                if typ == 'half' and s in (0, 10): add(kick(), st, 0, .7)
                if typ == 'outro' and k == 0 and s == 0: add(kick(), st, 0, .8)
                if full and s % 4 == 2: add(hat(.05), st, .3, .33)
                if (full or typ == 'half') and s % 2 == 1 and mood != 'chill': add(hat(.015), st, -.3, .13)
                if full and s in (4, 12): add(clap(), st, 0, .48 if mood != 'chill' else .3)
                if typ == 'half' and s == 8: add(clap(), st, 0, .4)
                if full and sec.get('busy') and s in (7, 15): add(clap()*.5, st, .2, .22)
                if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: add(clap()*.6, st, 0, .12 + .03*(s-8))
            if full or typ == 'half':
                for s in range(8):
                    if s in (0,2,3,5,6): add(bass(root + (12 if s in (3,6) else 0), BEAT/2*.8), t + s*BEAT/2, 0, .46)
            if typ in ('break', 'outro') and k == 0: add(bass(root, BAR*min(2, int(sec['bars']))*.9), t, 0, .4)
            if typ != 'intro' or k == int(sec['bars']) - 1:
                for s in range(8):
                    m = tri[arp[s] % 3] + timbre['pluck_oct'] + (12 if s == 4 else 0)
                    add(pluck(m, .12, timbre['pluck_cut']), t + s*BEAT/2, .45 if s%2 else -.45, .11 if full else .09)
        elif style == 'desi':
            add(drone([root + 24, root + 31], BAR + .05), t, 0, .1)
            for s in range(16):
                st = t + s*BEAT/4 + sw(s)
                if full or typ == 'half':
                    if s in (0, 12): add(dha(), st, -.1, .7)
                    if s == 2: add(dha(), st, -.1, .35)
                    if s in (4, 6, 8, 10, 14) and (full or s in (4, 10)): add(na(), st, .2, .38)
                    if full and sec.get('busy') and s in (7, 15): add(na(), st, .25, .2)
                    if full: add(shaker(), st, .35, .16 if s % 2 else .1)
                if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: add(na(), st, 0, .1 + .03*(s - 8))
            if full or typ == 'half':
                for s in (0, 6, 8): add(bass(root + (12 if s == 6 else 0), BEAT*.9), t + s*BEAT/2, 0, .4)
            if typ != 'intro' or k == int(sec['bars']) - 1:
                for j, s in enumerate((0, 3, 5, 6)):
                    add(sitar(tri[j % 3] + 12, .25), t + s*BEAT/2 + sw(s), .4 if j % 2 else -.4, .08 if full else .06)
        elif style == 'funk':
            for s in range(16):
                st = t + s*BEAT/4 + sw(s)
                if full and s in (0, 3, 8, 10): add(kick(), st, 0, .8 if s in (0, 8) else .55)
                if typ == 'half' and s in (0, 10): add(kick(), st, 0, .7)
                if typ == 'outro' and k == 0 and s == 0: add(kick(), st, 0, .8)
                if full and s in (4, 12): add(clap(), st, 0, .5)
                if full and sec.get('busy') and s in (7, 9, 14): add(clap()*.35, st, .15, .2)
                if full or typ == 'half': add(hat(.09 if s == 6 else .02), st, .3 if s % 2 else -.2, .3 if s % 4 == 2 else .14)
                if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: add(clap()*.6, st, 0, .12 + .03*(s-8))
            if full or typ == 'half':
                for s, off in ((0, 0), (3, 0), (6, 12), (8, 0), (10, 7), (11, 10), (14, 12)):
                    add(slap(root + 12 + off, .1 if off else .16), t + s*BEAT/4 + sw(s), 0, .4)
            if typ in ('break', 'outro') and k == 0: add(bass(root, BAR*min(2, int(sec['bars']))*.9), t, 0, .4)
            if typ != 'intro' or k == int(sec['bars']) - 1:
                for s in (2, 6, 10, 13):
                    add(clav(tri, .09), t + s*BEAT/4 + sw(s), .35 if s % 4 else -.35, .16 if full else .1)
        elif style == 'corporate':
            for s in range(16):
                st = t + s*BEAT/4
                if full and s % 4 == 0: add(kick(), st, 0, .55)
                if typ == 'outro' and k == 0 and s == 0: add(kick(), st, 0, .6)
                if full and s in (4, 12): add(clap(), st, 0, .22)
                if (full or typ == 'half') and s % 4 == 2: add(hat(.03), st, .3, .2)
                if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: add(hat(.05), st, 0, .1 + .03*(s - 8))
            if full or typ == 'half':
                for s in range(4): add(bass(root, BEAT*.95), t + s*BEAT, 0, .32)
            if typ in ('break', 'outro') and k == 0: add(bass(root, BAR*min(2, int(sec['bars']))*.9), t, 0, .35)
            if typ != 'intro' or k == int(sec['bars']) - 1:
                for s in range(8):
                    m = tri[arp[s] % 3] + 12 + (12 if s == 4 else 0)
                    add(piano(m, .5), t + s*BEAT/2, .3 if s % 2 else -.3, .07 if full else .055)
        elif style == 'lofi':
            if b == 0: add(crackle(N + SR*3), 0, 0, .05)
            for s in range(16):
                st = t + s*BEAT/4 + sw(s)
                if full and s in (0, 7, 10): add(lp(kick(), 2500), st, 0, .6 if s == 0 else .4)
                if typ == 'outro' and k == 0 and s == 0: add(lp(kick(), 2500), st, 0, .6)
                if full and s in (4, 12): add(lp(clap(), 3000), st, 0, .26)
                if (full or typ == 'half') and s % 2 == 0: add(lp(hat(.03), 7000), st, .25, .1 if s % 4 else .16)
                if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: add(lp(hat(.05), 6000), st, 0, .06 + .02*(s - 8))
            if full or typ == 'half' or typ == 'outro':
                add(bass(root, BEAT*1.8), t, 0, .38); add(bass(root + 7, BEAT*1.6), t + BEAT*2.5 + sw(2), 0, .26)
            if typ != 'intro' or k == int(sec['bars']) - 1:
                sev = tri + [tri[0] + (10 if tri[1] - tri[0] == 3 else 11)]
                for j, m in enumerate(sev): add(rhodes(m + 12, BAR*.9), t + j*.018, (-.3, .3, -.15, .15)[j], .06 if full else .05)
                if full: add(rhodes(sev[2] + 12, BEAT), t + BEAT*2.5 + sw(2), .2, .04)
        elif style == 'learning':
            lead = sec.get('lead', True) and full
            for s in range(16):
                st = t + s*BEAT/4
                if typ == 'outro' and k == 0 and s == 0: add(kick(), st, 0, .7)
                if full or typ == 'intro':
                    if s in (0, 8): add(kick(), st, 0, .8)
                    if s in (6, 11): add(kick(), st, 0, .55)            # syncopated kick
                    if s in (4, 12): add(clap(), st, 0, .42)
                    if s % 2 == 0: add(hat(.03), st, .3 if s % 4 == 0 else -.3, .16)
                    add(shaker(), st, .35 if s % 2 else -.35, .09 if s % 2 else .05)
                elif typ == 'half':                                    # explanation: fewer layers, same pulse
                    if s in (0, 8): add(kick(), st, 0, .6)
                    if s == 4: add(clap(), st, 0, .3)
                    if s % 2 == 0: add(hat(.03), st, .3, .1)
                    if s % 4 == 0: add(shaker(), st, -.3, .06)
            for s in (0, 3, 6, 8, 11, 14):                             # bouncy bass on the 8ths
                add(bass(root + (12 if s in (6, 14) else 0), BEAT/2*.9), t + s*BEAT/4, 0, .4 if full or typ == 'intro' else .26)
            for s in (2, 5, 10, 13):                                   # marimba chord stabs
                for j, m in enumerate(tri): add(marimba(m + 12, .35), t + s*BEAT/4, (j-1)*.25, .07 if full else .05)
            if lead:                                                   # catchy motif, 4 notes a bar, every other bar
                for j, m in enumerate(motif[:4] if k % 2 == 0 else motif[4:]): add(marimba(m, .5), t + j*BEAT, 0, .16)
            if typ == 'break' and sec.get('riser') and b == idx + int(sec['bars']) - 1 and s >= 8: pass
        elif style == 'ambient':                                   # documentary bed: no drums, slow drone + sparse glassy bells
            add(drone([root + 12, root + 19], BAR + .6), t, 0, .16)
            for j in range(4):
                if rng.random() < .4:
                    m = tri[int(rng.integers(3))] + 24 + (12 if rng.random() < .3 else 0); pn = float(rng.uniform(-.6, .6))
                    for e_i, g_e in enumerate((.05, .022, .01)): add(glass(m, 2.6), t + j*BEAT + e_i*.42, pn*(-1)**e_i, g_e)
        else: sys.exit(f'unknown style {style}')
        mel = sec.get('melody')
        if mel and full and k % 2 == 0:
            half = mel[:4] if (k//2) % 2 == 0 else mel[4:8] or mel[:4]
            for j, m in enumerate(half):
                if style == 'desi': add(sitar(m, .45), t + j*BEAT, 0, .13)
                elif style == 'corporate': add(piano(m, .8), t + j*BEAT, 0, .12)
                elif style == 'lofi': add(rhodes(m, .9), t + j*BEAT + sw(2*j), 0, .14)
                else: add(pluck(m, .3, timbre['pluck_cut']), t + j*BEAT, 0, .1)
        if sec.get('riser') and b == idx + int(sec['bars']) - 1:
            add(whoosh(min(1.8, BAR), 300, 9000), t + BAR - min(1.8, BAR), 0, .2)

    # ---- voiceover ducking (music bed only; sfx below stay at full level) ----
    if S.get('duck'):
        g = np.ones(len(L)); dg = 10**(float(S.get('duck_db', -11))/20)
        for a, b2 in S['duck']: g[max(0, int((a - .12)*SR)): int((b2 + .1)*SR)] = dg
        w = max(1, int(float(S.get('duck_ms', 150))/1000*SR)); g = np.convolve(np.pad(g, (w, w), mode='edge'), np.ones(w)/w, 'same')[w:-w]
        L *= g; R *= g

    # ---- sound design ----
    for c in S.get('cuts', []):
        add(whoosh(.55), c - .5, 0, .18); add(boom(), c, 0, .28)
    for e in S.get('sfx', []):
        t, g, pan, typ = e['t'], e.get('gain'), e.get('pan', 0), e['type']
        if typ == 'tick': add(tick()*2, t, pan, g or .45)
        elif typ == 'ticks':
            for i in range(e.get('count', 10)): add(tick(), t + i*e.get('every', .06), (i%2-.5)*.4, g or .3)
        elif typ == 'blip': add(blip(e.get('freq', 1046), e.get('dur', .06)), t, pan, g or .12)
        elif typ == 'arp':
            for i in range(e.get('count', 6)): add(blip(e.get('freq', 587)*2**(i*e.get('step', 2)/12), .04), t + i*e.get('every', .1), pan, g or .08)
        elif typ == 'beep': add(beep(), t, pan, g or .5)
        elif typ == 'error': add(error(), t, pan, g or .25)
        elif typ == 'whoosh': add(whoosh(e.get('dur', .5), e.get('f0', 400), e.get('f1', 6000)), t, pan, g or .18)
        elif typ == 'boom': add(boom(), t, pan, g or .35)
        elif typ == 'clap': add(clap(), t, pan, g or .5)
        elif typ == 'register': add(register(), t, pan, g or .4)
        elif typ == 'printer': add(printer(e.get('dur', 1.0)), t, pan, g or .15)
        elif typ == 'chime': add(chime(), t, pan, g or .15)
        elif typ == 'pop': add(pop(), t, pan, g or .3)
        elif typ == 'sting': add(sting(), t, pan, g or .3)
        else: print('unknown sfx type', typ, file=sys.stderr)

    # wrap the tail into the start so the loop is seamless, then master
    L[:SR*3] += L[N:N+SR*3]; R[:SR*3] += R[N:N+SR*3]
    mix = np.stack([L[:N], R[:N]], 1)
    mix = np.tanh(mix*1.3)/np.tanh(1.3)
    mix /= np.max(np.abs(mix))*1.12
    wavfile.write(out_path, SR, (mix*32767).astype(np.int16))
    print(f'wrote {out_path}: {length:.2f}s, {bars_total} bars at {bpm:.2f} BPM')

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
