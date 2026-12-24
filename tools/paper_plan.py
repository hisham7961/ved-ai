#!/usr/bin/env python3
"""يبني خطة «الورقة التحريرية» من توقيت الصوت المقاس ومقتطفات مكتوبة.

    python3 tools/paper_plan.py VIDEO TAKE beats.json [--lang en]

`beats.json`: {"title":…, "source":…, "seen":"YYYY-MM-DD",
               "beats":[{"label":…, "before":…, "mark":…, "after":…}]}
المقتطف **حرفيّ من المصدر**، والإبراز على عبارة مُتحقَّقة لا على فقرة كاملة.
المدّة = أطول من (مدّة الصوت، آخر مقطع) + ثانية تنفّس — ولا يُقصّ الذيل.
"""
import json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from project import P

from brand_names import brand


def main(video, take, beats_file, lang='ar'):
    V = ROOT / '.studio-local/projects' / P / 'videos' / video
    t = json.loads((V / 'edit' / take / 'timings.json').read_text(encoding='utf-8'))
    spec = json.loads(pathlib.Path(beats_file).read_text(encoding='utf-8'))
    cues = [{'start': c['startSec'], 'end': c['endSec']} for c in t['cues']]
    if len(cues) != len(spec['beats']):
        print(f'عدد غير مطابق: مقاطع {len(cues)} · مقتطفات {len(spec["beats"])}'); return 1
    fps = 60
    frames = math.ceil((max(t['duration'], cues[-1]['end']) + 1.0) * fps)
    plan = dict(fps=fps, frames=frames, cues=cues, lang=lang,
                brand=brand(P, lang), title=spec['title'], source=spec['source'], seen=spec['seen'],
                beats=spec['beats'])
    out = V / 'paper-plan.json'
    out.write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{out} · {len(cues)} مشهد · {round(frames/fps,2)}ث · {lang}')
    return 0


if __name__ == '__main__':
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    lang = 'en' if '--lang' in sys.argv and sys.argv[sys.argv.index('--lang') + 1] == 'en' else 'ar'
    if len(a) < 3: print(__doc__); sys.exit(2)
    sys.exit(main(a[0], a[1], a[2], lang))
