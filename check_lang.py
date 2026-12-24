#!/usr/bin/env python3
"""يمسك تسرّب العربية إلى نصوص النسخة الإنجليزية — قبل التصيير لا بعده.

وقع مرّتين: `canned-variables-28-en` خرج بعناوين مشاهد عربية فوق تسميات
إنجليزية، لأن `english.py` كان ينسخ `line` و`caption` ولا ينسخ `title` —
كشفته المشاهدة لا فحص. وفي `triage-pile-31-en` كاد يتكرّر في نصوص المشهد
المرسومة، فأُمسك باليد عند الترجمة.

**الاتجاه واحد عمداً.** حرفٌ عربي في نصٍّ يُرسم في نسخة إنجليزية **خطأ
دائماً**. والعكس ليس كذلك: السطر العربي يحمل «واتساب» و«ميتا» و«Unifonic»
وأسماء خططٍ لاتينية بحقّ، ففحصه إنذارٌ بالجملة. القياس على ما سُلّم أثبت
ذلك: الاتجاه الإنجليزي يعطي صفر إنذار كاذب، والعربي يعطي عشرات.

يفحص الحقول التي **تُرسم على الشاشة**: `line` و`caption` و`title` في
`creative.json`، وقيم `manim/strings.json`، وحقول `paper-plan.json`.

    python3 check_lang.py PROJECT [VIDEO]      # بلا VIDEO: كل ما سُلّم
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
ARABIC = re.compile(r'[\u0621-\u064A]')
DRAWN = ('line', 'caption', 'title')


def hits(video_dir):
    """يرجع [(الملف, المسار, النصّ)] لكل نصّ مرسوم فيه حرف عربي."""
    out = []
    cj = video_dir / 'edit/creative.json'
    if cj.is_file():
        d = json.loads(cj.read_text(encoding='utf-8'))
        for i, s in enumerate(d.get('scenes', []), 1):
            for k in DRAWN:
                v = s.get(k) or ''
                if ARABIC.search(v):
                    out.append(('creative.json', f'scene {i} · {k}', v))
        for i, h in enumerate(d.get('hooks', []), 1):
            if ARABIC.search(h or ''):
                out.append(('creative.json', f'hook {i}', h))
    sj = video_dir / 'manim/strings.json'
    if sj.is_file():
        for k, v in json.loads(sj.read_text(encoding='utf-8')).items():
            if isinstance(v, str) and ARABIC.search(v):
                out.append(('manim/strings.json', k, v))
            elif isinstance(v, list):
                for j, x in enumerate(v):
                    if isinstance(x, str) and ARABIC.search(x):
                        out.append(('manim/strings.json', f'{k}[{j}]', x))
    pj = video_dir / 'paper-plan.json'
    if pj.is_file():
        d = json.loads(pj.read_text(encoding='utf-8'))
        for k in ('title', 'source'):
            if ARABIC.search(str(d.get(k) or '')):
                out.append(('paper-plan.json', k, str(d[k])))
        for i, b in enumerate(d.get('beats', []), 1):
            for k in ('label', 'before', 'mark', 'after', 'title', 'source'):
                v = b.get(k) or ''
                if ARABIC.search(v):
                    out.append(('paper-plan.json', f'beat {i} · {k}', v))
    return out


def main(pid, video=None):
    base = ROOT / '.studio-local/projects' / pid / 'videos'
    if video:
        dirs = [base / video]
        if not (dirs[0] / 'edit').is_dir(): print(f'[توقف] لا فيديو بهذا الاسم في {pid}: {video}'); return 2
    else:
        dirs = sorted(d for d in base.iterdir() if d.is_dir() and d.name.endswith('-en'))
    bad = 0
    for d in dirs:
        if not d.name.endswith('-en'):
            print(f'{d.name}: نسخة عربية — لا يُفحص هذا الاتجاه (انظر المتن).')
            continue
        rows = hits(d)
        if rows:
            bad += 1
            print(f'[رفض] {d.name} — {len(rows)} نصّاً مرسوماً بالعربية:')
            for f, where, v in rows[:8]:
                print(f'    {f} · {where} · «{v[:60]}»')
            if len(rows) > 8:
                print(f'    … و{len(rows) - 8} غيرها')
    print(f'\nالنتيجة: {bad} نسخة إنجليزية فيها تسرّب · {len(dirs)} مفحوصة')
    return 1 if bad else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    sys.exit(main(a[0], a[1] if len(a) > 1 else None))
