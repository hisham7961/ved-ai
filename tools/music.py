#!/usr/bin/env python3
"""موسيقى الفيلم: قطعة أصلية لكل فيلم، من تسجيلات آلات حقيقية في الملكية العامة (CC0). اعتمدها المالك ٢٠٢٦-١٢-٢٧ بعد أن سمعها («تم اعتمد»).

    python3 tools/music.py setup                          ينزّل العازف (MIT) ومكتبتي VSCO 2 CE وVCSL، نحو ٧٠٠ م.ب
    python3 tools/music.py film IN.mp4 SCORE.json OUT.mp4   يضعها تحت الراوي: الصورة تُنسخ كما هي
    python3 tools/music.py wav SCORE.json SECONDS OUT.wav   القطعة وحدها

SCORE.json أقسام على مواعيد الفيلم. كل قسم يبدأ على ثانيته تماماً، فيقع التبدّل الكبير مع أول نغمة منه:
    {"bpm": 120, "seed": 7, "lead": "harp",
     "sections": [{"at": 0, "feel": "question", "chords": ["Dm", "Dm", "Bb", "Gm"]},
                  {"at": 16, "feel": "answer", "chords": ["D", "G"]}]}
`feel`: سؤال question نقر خفيف، وجواب answer يفتح بهارب ووتريات، ونَفَس breath وتريات وحدها. المقياس أربع نبضات لكل كورد، وتُعاد الكوردات حتى القسم التالي.
`lead` صوت اللحن، ولكل مشروع صوته. و`seed` يبدّل اللحن: لا فيلمان بقطعة واحدة.
تأتي بعد المؤثرات (`tools/sfx.py`) وقبل المراجعة. وليس لأحد منا أذن: ما هو خارج القائمة يُرفض، ولا يُقال إنها جميلة قبل أن يسمعها إنسان.
"""
import argparse, json, math, os, pathlib, random, re, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sfx
from sfx import Bad, run

HOME = sfx.ROOT / '.studio-local/sfx/music'
SOURCE = 'https://github.com/lemomo-ai/lemo-opuscar', '439b98af08b04400f8fd8a8dd19cd773c0c96532'
NEED = 'core/audio', 'tools', 'LICENSES'                       # العازف وحده: أدلّة المكتبة رخصتها غير الكود ولا تلزمنا
LEAD = {'harp': 5, 'vibraphone': 4, 'hand_chimes': 5, 'glockenspiel': 5, 'marimba': 4, 'flute': 5, 'clarinet': 4, 'upright': 5}   # كلها من المكتبتين CC0، والرقم طبقة اللحن
FEEL = 'question', 'answer', 'breath'
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
KIND = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 10), 'm7': (0, 3, 10), 'maj7': (0, 4, 11), 'sus4': (0, 5, 7)}
UNDER, SPEECH = -7.2, -4.0    # علوّها تحت الفيلم، ونزولها حين يتكلم الراوي: كما في التجربة التي سمعها المالك


def chord(name):
    m = re.fullmatch(r'([A-G])([#b]?)(.*)', str(name))
    if not m or m[3] not in KIND: raise Bad(f'كورد مجهول «{name}». الأنواع: ' + '، '.join('C' + k for k in KIND))
    return (PC[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]) % 12, KIND[m[3]]


def number(x): return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def check(s, end):
    if not isinstance(s, dict) or not isinstance(s.get('sections'), list) or not s['sections']: return ['لا أقسام في القطعة']
    bad = []; bpm = s.get('bpm', 100); last = -1
    if not number(bpm) or not 50 <= bpm <= 140: bad.append('bpm بين ٥٠ و١٤٠'); bpm = 100
    if s.get('lead', 'harp') not in LEAD: bad.append(f"صوت اللحن «{s['lead']}» ليس من القائمة: " + ', '.join(LEAD))
    for n, x in enumerate(s['sections'], 1):
        at = x.get('at') if isinstance(x, dict) else None
        if not number(at) or not 0 <= at < end: bad.append(f'القسم {n}: وقته خارج الفيلم ({end:.1f} ث)'); continue
        if n == 1 and at > 0: bad.append('القسم الأول يبدأ من صفر')
        if at <= last: bad.append(f'القسم {n}: قبل الذي سبقه')
        last = at
        if x.get('feel', 'question') not in FEEL: bad.append(f"القسم {n}: feel من " + ', '.join(FEEL))
        if not x.get('chords'): bad.append(f'القسم {n}: بلا كوردات')
        for c in x.get('chords') or []:
            try: chord(c)
            except Bad as e: bad.append(f'القسم {n}: {e}')
    return bad


def near(pcs, to, low, high):
    """أقرب نغمة من الكورد إلى التي قبلها، فلا يقفز اللحن."""
    return min((p for p in range(low, high + 1) if p % 12 in pcs), key=lambda p: (abs(p - to), p))


def compose(s, end):
    """النغمات: (ثانية، آلة، نغمة، طول، قوة، جهة، علوّ). دالة بلا صوت ولا ملفات، ونفس القطعة تعطي نفس النغمات."""
    beat = 60 / s.get('bpm', 100); lead = s.get('lead', 'harp'); rng = random.Random(s.get('seed', 1)); top = 12 * (LEAD[lead] + 1); say = top + 5; out = []
    rows = s['sections']; stops = [x['at'] for x in rows[1:]] + [end]
    for x, stop in zip(rows, stops):
        feel, t, k = x.get('feel', 'question'), x['at'], 0
        while t < stop - .3 * beat:
            left = stop - t; over = stop == end and left <= 4 * beat + .01                       # آخر مقياس في الفيلم يعود إلى أول كورد فيهدأ
            root, kind = chord(x['chords'][0] if over and k else x['chords'][k % len(x['chords'])]); pcs = [(root + i) % 12 for i in kind]; bar = min(4 * beat, left)
            low = near([root], 48, 43, 55); mid = [near([p], 64, 58, 71) for p in pcs]
            add = lambda b, i, p, d, v, pan, g=1.0: out.append((round(t + b * beat, 4), i, p, round(min(d * beat, end - t - b * beat), 4), v, pan, g)) if b * beat < left - .05 else None
            if feel == 'question':
                add(0, 'cellos_pizz', low, 1.5, .55, -.15); add(2, 'cellos_pizz', near([pcs[2]], low, 43, 58), 1.5, .42, -.15)
                for j, p in enumerate((mid[0], mid[1], mid[2], mid[1])): add(j + .5, 'violins_pizz', p, .8, .39 if j == 1 else .34, .25)
            else:
                hold = bar / beat + (.5 if left > 4.5 * beat else 0); g = .7 if feel == 'answer' else .6
                add(0, 'cellos', low, hold, .32, -.2, g); add(0, 'violins', near([pcs[1]], 67, 62, 74), hold, .25, .25, .6); add(0, 'violins', near([pcs[2]], 71, 66, 78), hold, .23, .3, .55)
                if feel == 'answer':
                    for j, p in enumerate((low + 12, mid[0], mid[1], mid[2]) if k else (low, low + 7 if kind[2] == 7 else low + 12, *mid)): add(j * .25, 'harp', p, 5, .42, -.3 + .12 * j)
            if feel != 'breath' and not over:
                for b in {'question': rng.choice([(1, 2, 3), (1, 3), (1, 2), (1.5, 3)]) if k % 4 != 3 else (), 'answer': rng.choice([(2, 3), (1.5, 2, 3), (2, 2.5, 3)])}[feel]:
                    say = near(pcs, say + rng.choice((-3, -2, 2, 3)), top, top + 12); add(b, lead, say, 2.5, .38 if feel == 'question' else .42, .35)
            t += 4 * beat; k += 1
    return sorted(out)


def setup():
    sfx.setup(); here = HOME / 'pin.txt'
    if not here.exists() or here.read_text() != SOURCE[1]:
        if not (HOME / '.git').exists(): run('git', 'init', '-q', HOME); run('git', '-C', HOME, 'remote', 'add', 'origin', SOURCE[0])
        run('git', '-C', HOME, 'sparse-checkout', 'set', *NEED); run('git', '-C', HOME, 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', SOURCE[1]); run('git', '-C', HOME, 'checkout', '-q', 'FETCH_HEAD')
        run(sfx.HOME / 'env/bin/python', '-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', 'numpy', 'scipy', 'soundfile', 'soxr')
        for lib in ('vsco2ce', 'vcsl'):
            if not (HOME / 'core/audio/instruments' / lib).is_dir(): run('sh', HOME / 'tools/fetch.sh', 'instruments', lib)
        here.write_text(SOURCE[1])
    print('موسيقى الأفلام جاهزة')


def play(score, end, out):
    """يعزف القطعة ملف wav. العزف في بيئة المؤثرات لأن فيها مكتبات الصوت."""
    bad = check(score, end)
    if bad: raise Bad('\n'.join(bad))
    if not (HOME / 'pin.txt').exists(): raise Bad('موسيقى الأفلام غير مركّبة: python3 tools/music.py setup')
    notes = pathlib.Path(str(out) + '.notes.json'); notes.write_text(json.dumps(dict(end=end, seed=score.get('seed', 1), notes=compose(score, end))))
    try: run(sfx.HOME / 'env/bin/python', __file__, '_play', notes, out, env={**os.environ, 'LEMO_FETCH': '0'})
    finally: notes.unlink(missing_ok=True)


def _play(notes, out):
    sys.path.insert(0, str(HOME)); import numpy as np, soundfile as sf
    from core.audio import sampler as S
    d = json.loads(pathlib.Path(notes).read_text()); S.seed(d['seed']); n = int(d['end'] * S.SR)
    x = S.room(S.render([tuple(e) for e in d['notes']], d['end']), size=.42, mix=.18)[:n]; f = min(int(1.2 * S.SR), n); x[-f:] *= np.linspace(1, 0, f)[:, None]
    sf.write(out, x, S.SR)


def _under(voice, music, out, base, own):
    """الموسيقى تحت الراوي: تنزل حين يتكلم وترجع في السكوت، والراوي نفسه لا يُمسّ."""
    import numpy as np, soundfile as sf
    from scipy.ndimage import uniform_filter1d as smooth
    v, sr = sf.read(voice, always_2d=True); m, mr = sf.read(music, always_2d=True)
    if sr != mr: raise SystemExit('معدّلان مختلفان')
    n = len(v); m = np.pad(m[:n], ((0, max(0, n - len(m))), (0, 0)))
    loud = 20 * np.log10(np.sqrt(smooth((v ** 2).mean(1), int(.25 * sr)) + 1e-12)); on = smooth(np.clip((loud + 38) / 12, 0, 1), int(.35 * sr))
    sf.write(out, v + m * 10 ** ((float(base) + UNDER - float(own) + SPEECH * on) / 20)[:, None], sr, subtype='FLOAT')


def _speech(src, out):
    """فرق علوّ الراوي وحده (دسيبل) بين الأصل والناتج: المعدّل العام ينزل حين تدخل الموسيقى سكتات طويلة، ولو لم يتغيّر الراوي."""
    import numpy as np, soundfile as sf
    from scipy.ndimage import uniform_filter1d as smooth
    a, sr = sf.read(src, always_2d=True); b, _ = sf.read(out, always_2d=True); n = min(len(a), len(b)); p, q = (smooth((x[:n] ** 2).mean(1), int(.25 * sr)) + 1e-12 for x in (a, b))
    on = 10 * np.log10(p) > -26; print(round(float(10 * np.log10(q[on].mean() / p[on].mean())), 2) if on.any() else 99)


def _voice_kept(src, out):
    tmp = [pathlib.Path(f'{out}.{k}.wav') for k in ('a', 'b')]
    try:
        for f, t in zip((src, out), tmp): run('ffmpeg', '-v', 'error', '-y', '-i', f, '-vn', '-ac', '2', '-ar', sfx.RATE, '-c:a', 'pcm_f32le', t)
        r = subprocess.run([str(sfx.HOME / 'env/bin/python'), __file__, '_speech', *map(str, tmp)], capture_output=True, text=True); return abs(float(r.stdout.strip() or 99)) <= .5
    finally: [t.unlink(missing_ok=True) for t in tmp]


def film(src, score, out):
    if pathlib.Path(out).resolve() == pathlib.Path(src).resolve(): raise Bad('الخارج هو الأصل: اكتب نسخة ثانية')
    end = sfx.length(src); base, _ = sfx.loudness(src); tmp = [pathlib.Path(f'{out}.{k}.wav') for k in ('voice', 'music', 'mix')]; py = sfx.HOME / 'env/bin/python'
    try:
        play(score, end, tmp[1]); run('ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', sfx.RATE, '-c:a', 'pcm_f32le', tmp[0]); own, _ = sfx.loudness(tmp[1])
        run(py, __file__, '_under', *tmp, base, own)
        run('ffmpeg', '-v', 'error', '-y', '-i', src, '-i', tmp[2], '-map', '0:v', '-c:v', 'copy', '-map', '1:a', '-af', 'alimiter=limit=0.84:level=disabled:latency=1', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out)
    except Bad: pathlib.Path(out).unlink(missing_ok=True); raise
    finally: [t.unlink(missing_ok=True) for t in tmp]
    now, peak = sfx.loudness(out); print(f'العلوّ {base:.1f} ثم {now:.1f} LUFS، والذروة {peak:.1f}')
    quiet = abs(now - base) > 1 and not (0 < base - now <= 2 and _voice_kept(src, out))      # نزل المعدّل والراوي كما هو: مقبول
    if quiet or peak > -1 or abs(sfx.length(out) - end) > .1:
        pathlib.Path(out).unlink(missing_ok=True); raise Bad('الموسيقى غيّرت علوّ الفيلم أو طوله أو ذروته أكثر من المسموح. لم يُحفظ الملف')
    return base, now


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if argv[:1] == ['_play']: _play(*argv[1:]); return 0
    if argv[:1] == ['_under']: _under(*argv[1:]); return 0
    if argv[:1] == ['_speech']: _speech(*argv[1:]); return 0
    p = argparse.ArgumentParser(description='موسيقى الأفلام'); s = p.add_subparsers(dest='op', required=True); s.add_parser('setup')
    q = s.add_parser('film'); [q.add_argument(x) for x in ('src', 'score', 'out')]; q = s.add_parser('wav'); q.add_argument('score'); q.add_argument('seconds', type=float); q.add_argument('out'); a = p.parse_args(argv)
    try:
        if a.op == 'setup': setup()
        else:
            score = json.loads(pathlib.Path(a.score).read_text(encoding='utf-8'))
            film(a.src, score, a.out) if a.op == 'film' else play(score, a.seconds, a.out)
    except (Bad, OSError, ValueError) as e: print(f'رفض: {e}', file=sys.stderr); return 1
    return 0


if __name__ == '__main__': sys.exit(main())
