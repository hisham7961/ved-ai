#!/usr/bin/env python3
"""مؤثرات الفيلم: كل غرض يتحرّك وكل انتقال له صوته، والراوي لا يُمسّ. اعتمدها المالك ٢٠٢٦-١٢-٢٧ («الموثرات احلا بكثير اعتمد الاداه بالانتاج»).

    python3 tools/sfx.py setup [--listen]          يركّب earshot (MIT) في بيئة وحده ومعه الرفّ الثاني، والسامع (نحو ٢٫٢ غ.ب) بـ--listen
    python3 tools/sfx.py find cash register        يبحث في الرفّ الثاني: ٣٢٠ صوتاً ثابتاً، ملك عام (CC0)
    python3 tools/sfx.py film IN.mp4 CUES.json OUT.mp4    يضيفها لفيلم جاهز: الصورة تُنسخ كما هي
    python3 tools/sfx.py wav VOICE.wav CUES.json OUT.wav  يضيفها لصوت قبل المونتاج
    python3 tools/sfx.py gaps FILM.mp4             لحظات تتبدّل فيها الصورة بلا صوت (يلزمه السامع)

CUES.json قائمة. `at` ثانية ذروة الصوت على الشاشة، لا بدايته:
    [{"at": 2.2, "say": "soft whoosh", "kind": "move", "pan": -0.3},
     {"at": 5.2, "say": "pencil writing on paper", "kind": "bed"},
     {"at": 12.0, "kit": "money-register", "kind": "object"},
     {"at": 16.0, "say": "wooden knock on wood", "kind": "object", "pan": 0.3}]
`kind`: انتقال move، أو غرض object، أو علامة mark، أو صوت ممتدّ bed. ولكل نوع علوّه تحت الراوي، و`level` يغيّره (وحدة LU).
حين لا يعرف المكتبة صوتاً تعطي أقرب ما عندها: نرفضه هنا، لأن لا أحد منا يسمع. اختر كلمات أخرى، أو سمِّ الصوت بـ`sound`، أو خذه من الرفّ الثاني بـ`kit`.
الأول أقرب إلى الواقع لأن فيه تسجيلات، والثاني لما ينقصه: كاشير ونقود وجرس محل وهاتف ولوحة مفاتيح. اعتمده المالك ٢٠٢٦-١٢-٢٧ («طيب نستخدمو»).
"""
import argparse, hashlib, json, math, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = ROOT / '.studio-local/sfx'
PIN = '613c86743cc912c1dbbbf7a8c54ac472184b5b05'
KIT = 'https://github.com/wyzowl/sfx-kit', '92780e7ab0cdfb557497a988089c47f46e8c7412'
LEVEL = {'move': -12, 'object': -16, 'mark': -20, 'bed': -20}   # تحت الراوي، من التجربة التي سمعها المالك واعتمدها
CLOSE = 12    # أكثر من هذا العدد في عشر ثوانٍ زحمة
RATE = 48000


class Bad(Exception): pass


def run(*a, **k):
    r = subprocess.run([str(x) for x in a], capture_output=True, text=True, **k)
    if r.returncode: raise Bad((r.stderr or r.stdout).strip()[-400:])
    return r


def tool():
    e = HOME / 'env/bin/earshot'
    if not e.exists(): raise Bad('أداة المؤثرات غير مركّبة: python3 tools/sfx.py setup')
    return e


def setup(listen=False):
    py = HOME / 'env/bin/python'
    if not py.exists(): HOME.mkdir(parents=True, exist_ok=True); run(sys.executable, '-m', 'venv', HOME / 'env')
    pip = [py, '-m', 'pip', 'install', '--quiet', '--disable-pip-version-check']; have = HOME / 'pin.txt'
    if not have.exists() or have.read_text() != PIN:
        run(*pip, f'earshot @ git+https://github.com/Leonxlnx/earshot@{PIN}'); have.write_text(PIN)
    box = HOME / 'kit'
    if not (box / 'sounds.json').exists():
        run('git', 'init', '-q', box); run('git', '-C', box, 'fetch', '-q', '--depth', '1', *KIT); run('git', '-C', box, 'checkout', '-q', 'FETCH_HEAD')
    if listen:
        if subprocess.run([str(py), '-c', 'import torch, transformers, librosa'], capture_output=True).returncode:
            run(*pip, 'torch', '--index-url', 'https://download.pytorch.org/whl/cpu'); run(*pip, 'transformers>=4.40', 'librosa>=0.10')
        run(HOME / 'env/bin/earshot', 'doctor', '--fetch')
    print('أداة المؤثرات جاهزة' + ('، ومعها السامع' if listen else ''))


def loudness(path):
    """علوّ الملف وذروته كما يقيسهما ffmpeg."""
    t = run('ffmpeg', '-hide_banner', '-nostats', '-i', path, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr.rsplit('Summary:', 1)[-1]
    i, p = re.search(r'I:\s+(-?[\d.]+|-inf|nan) LUFS', t), re.search(r'Peak:\s+(-?[\d.]+|-?inf) dBFS', t)
    if not i or i[1] in ('nan', '-inf'): raise Bad(f'لا صوت يُقاس في {path}')
    return float(i[1]), float(p[1])


def length(path): return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path).stdout.strip().splitlines()[0])


def check(cues, end):
    """أخطاء القائمة قبل أي صوت."""
    bad = []
    if not isinstance(cues, list) or not cues: return ['القائمة فارغة']
    for n, c in enumerate(cues, 1):
        at = c.get('at') if isinstance(c, dict) else None
        if not isinstance(at, (int, float)) or isinstance(at, bool) or not math.isfinite(at): bad.append(f'{n}: بلا وقت'); continue
        if not 0 <= at < end: bad.append(f'{n}: الوقت {at} خارج الفيلم ({end:.1f} ث)')
        if not (c.get('say') or c.get('sound') or c.get('kit')): bad.append(f'{n}: بلا وصف للصوت')
        if c.get('kit') and (c.get('say') or c.get('sound')): bad.append(f'{n}: kit وحده، بلا say ولا sound')
        if c.get('kind', 'object') not in LEVEL: bad.append(f"{n}: نوع مجهول «{c['kind']}»")
        if not -1 <= c.get('pan', 0) <= 1: bad.append(f'{n}: pan بين -1 و1')
        if c.get('level', -12) > -6: bad.append(f'{n}: أعلى من اللازم، يغطّي الراوي')
    if bad: return bad
    t = sorted(c['at'] for c in cues)
    busy = [a for a in t if sum(a <= b < a + 10 for b in t) > CLOSE]
    return [f'زحمة: أكثر من {CLOSE} صوتاً خلال عشر ثوانٍ من {busy[0]:.1f}'] if busy else []


def pan(p):
    """توزيع بين السماعتين لا يرفع العلوّ."""
    return round(min(1, 1 - p), 3), round(min(1, 1 + p), 3)


def shelf():
    f = HOME / 'kit/sounds.json'
    if not f.exists(): raise Bad('الرفّ الثاني غير منزَّل: python3 tools/sfx.py setup')
    return {r['id']: r for r in json.loads(f.read_text(encoding='utf-8'))['sounds']}


def find(words):
    """أصوات الرفّ الثاني التي فيها كل الكلمات، والاسم والوسم قبل الشرح."""
    out = []
    for i, r in shelf().items():
        near, far = ' '.join([i, r['name'], *r['tags']]).lower(), ' '.join([r['description'], *r['use_for']]).lower()
        if all(w.lower() in near + ' ' + far for w in words): out.append((-sum(w.lower() in near for w in words), i, r))
    return [r for _, _, r in sorted(out, key=lambda x: x[:2])]


def shelved(i):
    """صوت ثابت من الرفّ الثاني: ملفه ولحظة مزامنته وعلوّه بمقياس الأداة نفسه."""
    every = shelf(); r = every.get(i)
    if not r: raise Bad(f"«{i}» ليس في الرفّ الثاني. ابحث: python3 tools/sfx.py find {i.split('-')[-1]}")
    f = HOME / 'kit' / r['file']
    if hashlib.sha256(f.read_bytes()).hexdigest() != r['sha256']: raise Bad(f'ملف {i} تغيّر عن بصمته: احذف .studio-local/sfx/kit وأعد setup')
    loud = json.loads((HOME / 'kit/analysis.json').read_text(encoding='utf-8'))['sounds'][i]['loudness']['momentary_400ms_max_lufs']
    return f, float(r['sync']['at']), loud - 3, i    # هو يقيس الأحادي على سماعتين، والأداة على واحدة: قيس الفرق على الـ٣٢٠ كلها


def sound(c, n):
    """ملف الصوت ووقت ذروته وعلوّه، ويُرفض ما هو تخمين."""
    if c.get('kit'): return shelved(c['kit'])
    key = json.dumps([PIN, c.get('say'), c.get('sound'), c.get('dur'), c.get('seed', n)], ensure_ascii=False); box = HOME / 'takes'; box.mkdir(parents=True, exist_ok=True)
    f = box / (hashlib.sha256(key.encode()).hexdigest()[:16] + '.wav'); meta = f.with_suffix('.json')
    if not (f.exists() and meta.exists()):
        a = [tool(), 'make'] + ([c['say']] if c.get('say') else []) + (['--sound', c['sound']] if c.get('sound') else []) + (['--dur', c['dur']] if c.get('dur') else []) + ['--seed', c.get('seed', n), '-o', f, '--json']
        r = run(*a).stdout; meta.write_text(r[r.index('{'):], encoding='utf-8')
    d = json.loads(meta.read_text(encoding='utf-8')); take = d['takes'][0]
    if not c.get('sound') and 'pick is a guess' in d.get('summary', ''):
        near = re.search(r'also \(the pick is a guess[^)]*\)?:? ?(.*?)\. Name one', d['summary'], re.S)
        raise Bad(f"«{c['say']}» ليس في المكتبة، وأقربه {d['sound']}. غيّر الكلمات، أو سمِّ واحداً بـsound: {near[1] if near else ', '.join(d.get('also', []))}")
    if not take.get('checks', {}).get('ok', True): raise Bad(f"صوت غير نظيف: {d['sound']} {take['checks'].get('warnings')}")
    return f, float(take['peak_s']), float(take['lufs_max']), d['sound']


def mix(src, cues, out, film):
    if pathlib.Path(out).resolve() == pathlib.Path(src).resolve(): raise Bad('الخارج هو الأصل: اكتب نسخة ثانية')
    end = length(src); bad = check(cues, end)
    if bad: raise Bad('\n'.join(bad))
    base, _ = loudness(src); args, f, miss = ['-i', src], [], []
    for n, c in enumerate(cues, 1):
        try: w, peak, own, name = sound(c, n)
        except Bad as e: miss.append(f'{n}: {e}'); continue
        kind = c.get('kind', 'object'); gain = base + c.get('level', LEVEL[kind]) - own; l, r = pan(c.get('pan', 0)); at = max(0, c['at'] - peak); cut = max(0, peak - c['at'])
        args += ['-i', w]; f.append(f'[{n}:a]atrim=start={cut:.3f},asetpts=PTS-STARTPTS,aresample={RATE},aformat=channel_layouts=mono,volume={gain:.2f}dB,pan=stereo|c0={l}*c0|c1={r}*c0,adelay={round(at * 1000)}:all=1[s{n}]')
        print(f"  {c['at']:6.2f} ث  {name}")
    if miss: raise Bad('\n'.join(miss))
    f.append(f'[0:a]aresample={RATE},aformat=channel_layouts=stereo[v]')
    f.append('[v]' + ''.join(f'[s{n}]' for n in range(1, len(cues) + 1)) + f'amix=inputs={len(cues) + 1}:normalize=0:duration=first,alimiter=limit=0.84:level=disabled:latency=1[a]')
    tail = ['-map', '0:v', '-c:v', 'copy', '-map', '[a]', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart'] if film else ['-map', '[a]', '-c:a', 'pcm_s16le']
    try: run('ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', ';'.join(f), *tail, out)
    except Bad: pathlib.Path(out).unlink(missing_ok=True); raise
    now, peak = loudness(out); gone = abs(length(out) - end)
    print(f'{len(cues)} مؤثراً. العلوّ {base:.1f} ثم {now:.1f} LUFS، والذروة {peak:.1f}')
    if now - base > 1 or peak > -1 or gone > .1:
        pathlib.Path(out).unlink(missing_ok=True); raise Bad('المؤثرات غيّرت علوّ الفيلم أو طوله أو ذروته أكثر من المسموح: خفّفها. لم يُحفظ الملف')
    return base, now


def gaps(film):
    r = run(tool(), 'critique', film, '--video', film).stdout; m = re.search(r'(\d+) of (\d+) visual events get no sound at all.*?: ((?:\d+:[\d.]+(?:, )?)+)', r)
    print(f'{m[1]} من {m[2]} تبدّلاً في الصورة بلا صوت: {m[3]}' if m else 'كل تبدّل في الصورة معه صوت')


def main(argv=None):
    p = argparse.ArgumentParser(description='مؤثرات الأفلام'); s = p.add_subparsers(dest='op', required=True)
    s.add_parser('setup').add_argument('--listen', action='store_true')
    for op in ('film', 'wav'): q = s.add_parser(op); [q.add_argument(x) for x in ('src', 'cues', 'out')]
    s.add_parser('gaps').add_argument('film'); s.add_parser('find').add_argument('words', nargs='+'); a = p.parse_args(argv)
    try:
        if a.op == 'setup': setup(a.listen)
        elif a.op == 'gaps': gaps(a.film)
        elif a.op == 'find':
            for r in find(a.words)[:12]: print(f"{r['id']} · {r['duration']:.1f} ث · {r['description']}")
        else: mix(a.src, json.loads(pathlib.Path(a.cues).read_text(encoding='utf-8')), a.out, a.op == 'film')
    except (Bad, OSError, ValueError) as e: print(f'رفض: {e}', file=sys.stderr); return 1
    return 0


if __name__ == '__main__': sys.exit(main())
