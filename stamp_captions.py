#!/usr/bin/env python3
"""يربط كل تسمية بالسطر الذي كُتبت له، ويحذّر إذا تغيّر السطر بعدها.

الدرس ١٣٥ وسابقه ٥١: غيّر المحرّر «يصفّر» إلى «يرجع صفر» فبقيت التسمية
القديمة تناقض الصوت على الشاشة. و**الجذر ليس ملفّين متباعدين**: `manim_build`
يكتب `captions.json` من الخطة في كل بناء، فالتسمية التي ظهرت كانت تسمية
الخطة نفسها — عُدِّل السطر ولم تُراجَع تسميته.

وجُرّب فحصٌ دلالي يقارن كلمات التسمية بكلمات السطر **فقيس ورُفض**: عند تطابق
صفر أطلق على ١٥ مشهداً من ٢٩٠، وأكثرها تسمياتٌ تلخّص السطر بكلمات أخرى عمداً
وهو صواب تحريري لا عطب. فالقياس الصادق **بصمة**: تُختم التسمية ببصمة سطرها
بعد كل بناء ناجح، فإن تغيّر السطر بعدها اختلفت البصمة وظهر الإنذار. صفر إنذار
كاذب بالبناء، لأنه لا يقيس معنىً بل يقيس «هل رُوجعت هذه التسمية بعد آخر تعديل».

    python3 stamp_captions.py PROJECT VIDEO [--check]
"""
import hashlib, json, pathlib, sys

ROOT = pathlib.Path(__file__).parent


def digest(line):
    return hashlib.sha256((line or '').encode('utf-8')).hexdigest()[:12]


def main(pid, video, check=False):
    p = ROOT / '.studio-local/projects' / pid / 'videos' / video / 'edit/creative.json'
    if not p.is_file():
        print('لا خطة:', p); return 2
    spec = json.loads(p.read_text(encoding='utf-8'))
    stale = []
    for i, s in enumerate(spec['scenes'], 1):
        want = digest(s.get('line'))
        got = s.get('captionFor')
        if check:
            if got and got != want:
                stale.append((i, s.get('caption'), s.get('line')))
        else:
            s['captionFor'] = want
    if check:
        for i, cap, line in stale:
            print(f'[إنذار] مشهد {i} · التسمية «{cap}» كُتبت لسطر تغيّر بعدها.')
            print(f'        السطر الآن: «{line}»')
            print('        راجعها: التسمية تُقرأ على الشاشة بينما الصوت يقول غيرها.')
        print(f'النتيجة: {len(stale)} تسمية تحتاج مراجعة')
        return 1 if stale else 0
    p.write_text(json.dumps(spec, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'خُتمت {len(spec["scenes"])} تسمية ببصمة سطرها')
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(a) < 2: print(__doc__); sys.exit(2)
    sys.exit(main(a[0], a[1], '--check' in sys.argv))
