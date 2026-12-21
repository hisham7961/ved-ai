"""المشروع الحالي لأدوات الإنتاج. الافتراضي `lynomia-chat`، ويُغيَّر بمتغيّر بيئة:

    STUDIO_PROJECT=my-project python3 deliver.py ...

مجلد Drive لكل مشروع يُقرأ من `studio-state/drive.json` الخاص، فلا يدخل معرّفٌ
جديد إلى المستودع العام. مشروع بلا مجلد مسجَّل **يوقف التسليم** ولا يقع في
مجلد مشروع آخر.
"""
import json, os, pathlib, sys

ROOT = pathlib.Path(__file__).parent
P = os.environ.get('STUDIO_PROJECT', 'lynomia-chat')
if not (ROOT / 'studio-state' / P).is_dir():
    print(f'تنبيه: لا حالة خاصة للمشروع {P}', file=sys.stderr)


def parent():
    if P == 'lynomia-chat':
        return '1Fiq57xQLXoQFtJKWA8XF3ZYrNG83ErJ-'
    f = ROOT / 'studio-state/drive.json'
    got = json.loads(f.read_text(encoding='utf-8')).get(P) if f.is_file() else None
    if not got:
        sys.exit(f'توقف: لا مجلد Drive مسجَّل للمشروع {P} في studio-state/drive.json')
    return got
