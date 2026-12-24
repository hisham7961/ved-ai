#!/usr/bin/env python3
"""ينشئ النسخة الإنجليزية من فيديو عربي: نفس اللقطات ونفس الادعاءات.

**الترجمة أمينة لا إعادة كتابة** (توجيه المالك ٢٠٢٦-١٢-١٩): كل رقم وكل قيد وكل
تصنيف ينتقل كما هو، وما كان «موثّق فقط» يبقى كذلك، ولا يُضاف ادعاء ولا يُحذف.

يُنشئ أخاً بالمعرّف نفسه مضافاً إليه `-en`، فيبقى الإيصالان منفصلين لكل لغة،
ويجمعهما مجلد واحد على Drive لأن `deliver.py` يُسقط اللاحقة عند تسمية المجلد.

    python3 english.py VIDEO en.json
حيث `en.json` إمّا قائمة بعدد المشاهد، كل عنصر {"line": ..., "caption": ...}،
أو كائن {"hooks": [ثلاث افتتاحيات], "scenes": [...]}. وبلا `hooks` تُكرَّر المختارة
ولا تُختلق افتتاحيتان لا أصل لهما في العربية.
"""
import json, pathlib, shutil, sys

from project import P
ROOT = pathlib.Path(__file__).parent
BASE = ROOT / '.studio-local/projects' / P / 'videos'

def main(video, trans_file):
    src = BASE / video / 'edit' / 'creative.json'
    if not src.is_file():
        print('لا مصدر:', src); return 1
    spec = json.loads(src.read_text(encoding='utf-8'))
    doc = json.loads(pathlib.Path(trans_file).read_text(encoding='utf-8'))
    rows = doc['scenes'] if isinstance(doc, dict) else doc
    hooks = doc.get('hooks') if isinstance(doc, dict) else None
    if len(rows) != len(spec['scenes']):
        print(f'عدد المشاهد لا يطابق: عربي {len(spec["scenes"])} · إنجليزي {len(rows)}')
        return 1

    dst_dir = BASE / f'{video}-en'
    (dst_dir / 'edit').mkdir(parents=True, exist_ok=True)
    for sub in ('clean', 'raw', 'export'):
        (dst_dir / sub).mkdir(exist_ok=True)

    for scene, row in zip(spec['scenes'], rows):
        scene['line'] = row['line']
        scene['caption'] = row['caption']
        # العنوان يُرسم أعلى كل إطار. بلا ترجمته تخرج النسخة الإنجليزية
        # بعناوين عربية فوق تسميات إنجليزية — كشفته المشاهدة في فيديو ٢٨.
        scene['title'] = row.get('title') or row['caption']
        # توجيه الأداء كُتب لراوٍ ومحرّك آخرين: للإنجليزي توجيهه بعد الترجمة (delivery_text.py apply)
        scene.pop('say', None)
        # الادعاء ودليله يبقيان بالعربية: هما قيدٌ داخلي لا نصّ شاشة
    # الافتتاحيات تأتي من ملف الترجمة؛ وبغيابها تُكرَّر المختارة ولا تُختلق بديلة
    if hooks and len(hooks) == 3:
        spec['hooks'] = list(hooks)
    else:
        spec['hooks'] = [rows[0]['line']] * 3
    spec.pop('delivery', None)
    spec['selected'] = 1
    spec['lang'] = 'en'
    spec['translatedFrom'] = video
    (dst_dir / 'edit' / 'creative.json').write_text(
        json.dumps(spec, ensure_ascii=False, indent=1), encoding='utf-8')

    for name in ('shots.json', 'metrics.json', 'review.json'):
        s = BASE / video / name
        if s.is_file() and not (dst_dir / name).is_file():
            shutil.copy(s, dst_dir / name)
    print(f'{video}-en · {len(rows)} مشهد · {dst_dir/"edit"/"creative.json"}')
    return 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) != 3: print(__doc__); sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
