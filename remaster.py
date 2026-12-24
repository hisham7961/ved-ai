#!/usr/bin/env python3
"""يعيد إتقان جهارة كل نسخة حالية ويسلّمها إصداراً جديداً.

بإذن المالك ٢٠٢٦-١٢-١٩ («طبّق الحادّ»). الغرض من التطبيع **توحيد الجهارة عبر
القناة كلها**، فتطبيقُه على فيديو واحد وترك البقية أسوأ من تركه كلّه: يصير
المشاهد يرفع الصوت ويخفضه بين مقطع وآخر.

لا يُعاد التصيير: الصورة تُنسخ كما هي (`-c:v copy`) ويُعالَج الصوت وحده.
وكل ملف يمرّ بعده على حارس القاع وفحص الهوية داخل `deliver.py` نفسه.

    python3 remaster.py [--dry]
"""
import json, pathlib, re, subprocess, sys

from project import P
ROOT = pathlib.Path(__file__).parent
R = ROOT / 'studio-state' / P / 'receipts'
X = ROOT / '.studio-local/projects' / P / 'videos'


def ver(n):
    m = re.search(r'-v(\d+)\.mp4$', n)
    return int(m.group(1)) if m else 0


def main(dry=False):
    # المفتاح (الفيديو، اسم القطع) لا الاسم وحده: `endc-cut-01` موجود في
    # `docs-01-en` و`drafts-ceiling-20-en` معاً، فالقاموس بالاسم وحده أخذ
    # الأخير وطبّع ملفَ فيديو على حساب فيديو آخر.
    ex = {(f.parents[1].name, f.stem): f for f in X.rglob('export/*.mp4')}
    cur = {}
    for p in R.rglob('*.mp4.json'):
        d = json.loads(p.read_text(encoding='utf-8'))
        k = (d['video'], d.get('lang', 'ar'))
        if k not in cur or ver(d['name']) > ver(cur[k]['name']):
            cur[k] = d
    done = skipped = failed = 0
    for (video, lang), d in sorted(cur.items()):
        src = ex.get((video, d['run']))
        if not src:
            print(f'[تخطٍّ] {d["name"]} — لا ملف محلي'); skipped += 1; continue
        out = src.with_name(f'{src.stem}-lufs{"-dry" if dry else ""}.mp4')      # التجربة تكتب باسمها هي، فلا تمحو نسخة موجودة
        r = subprocess.run(['python3', 'normalise.py', str(src), str(out), '--limiter'],
                           capture_output=True, text=True, cwd=ROOT)
        print(f'— {d["name"]}\n  {r.stdout.strip().splitlines()[0] if r.stdout.strip() else r.stderr[-160:]}')
        if r.returncode or not out.is_file():
            failed += 1; continue
        name = re.sub(r'-v\d+\.mp4$', f'-v{ver(d["name"]) + 1}.mp4', d['name'])
        if dry:
            print(f'  (تجربة) كان يُسلَّم باسم {name}'); done += 1; out.unlink(missing_ok=True); continue
        g = subprocess.run(['python3', 'deliver.py', video, out.stem, name,
                            'إعادة إتقان الجهارة وحدها: كسب وحادّ ذروة بإذن المالك. '
                            'الصورة منسوخة كما هي بلا إعادة تصيير.', lang],
                           capture_output=True, text=True, cwd=ROOT)
        tail = g.stdout.strip().splitlines()[-1] if g.stdout.strip() else g.stderr[-200:]
        print('  ' + tail)
        if g.returncode: failed += 1
        else: done += 1
        # **لا يُحذف الملف المسلَّم.** حذفتُه أول مرّة فصار ٤٤ إيصالاً بلا ملف
        # محلي يُقاس، وضاعت إمكان إعادة القياس بعد التسليم. الأصل السابق
        # يبقى بجانبه، فالقرص يحتمل النسختين.
    print(f'\nأُعيد إتقانها {done} · تُخطّيت {skipped} · فشلت {failed}')
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main('--dry' in sys.argv))
