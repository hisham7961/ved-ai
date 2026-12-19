#!/usr/bin/env python3
"""يكشف اللقطتين اللتين تعرضان الكادر نفسه داخل الفيديو الواحد، قبل التصيير.

فحص التكرار القائم يقارن **معرّفات** اللقطات، فلقطتان من الفقرة نفسها بمعرّفين
مختلفين تمرّان. وقع ذلك سبع مرات في جلسة واحدة: مشهدان متجاوران يعرضان الكادر
نفسه تقريباً فيبدو الفيديو عالقاً.

والمقارنة هنا **بموضع الالتقاط لا بالبكسلات**: جُرّبت بصمة السطوع فلم تفصل،
لأن لقطة مقال نصّي بيضاء في معظمها فتتقارب بصماتها مهما اختلف نصّها (لقطتان
من مقالين مختلفين سجّلتا مسافة أصغر من لقطتين متداخلتين). فالقياس الصادق هو
الرابط والنافذة المرئية: `[scrollY, scrollY + viewport]`، وتداخلهما بنسبة.

تُقرأ البصمة من `library/shots/<id>.meta.json` التي يكتبها `tools/encap.js`.
واللقطة بلا بصمة تُعلَن **غير قابلة للفحص** ولا تُعدّ ناجحة.

    python3 check_shots.py PROJECT VIDEO [--overlap 0.5]
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).parent

def span(m):
    """النافذة المرئية **بإحداثيات الصفحة بلا تكبير**.

    `window.scrollY` يُقاس في فضاء الصفحة المكبَّرة: تكبير الصفحة يمطّ ارتفاعها،
    فلقطتان للفقرة نفسها بتكبيرين مختلفين تحملان `scrollY` متباعدين وتُحسبان
    منفصلتين. القسمة على التكبير تُعيدهما إلى مقياس واحد. (قاستُ الزوج
    `dr-counted` و`dr-refused` فأعطى صفراً قبل التصحيح وأربعين بالمئة بعده.)"""
    z = m.get('zoom') or 1
    top = m['scrollY'] / z
    return top, top + m['viewport'] / z

def overlap(a, b):
    lo = max(a[0], b[0]); hi = min(a[1], b[1])
    if hi <= lo: return 0.0
    return (hi - lo) / min(a[1] - a[0], b[1] - b[0])

def main(pid, video, limit=0.5):
    base = ROOT / '.studio-local/projects' / pid
    spec = json.loads((base / 'videos' / video / 'edit/creative.json').read_text(encoding='utf-8'))
    rows, blind = [], []
    for i, s in enumerate(spec['scenes'], 1):
        sid = s.get('shot')
        meta = base / 'library/shots' / f'{sid}.meta.json' if sid else None
        if not sid or not meta.is_file():
            blind.append((i, sid)); continue
        rows.append((i, sid, json.loads(meta.read_text(encoding='utf-8'))))
    bad = []
    for a in range(len(rows)):
        for b in range(a + 1, len(rows)):
            ia, xa, ma = rows[a]; ib, xb, mb = rows[b]
            if ma['url'] != mb['url']: continue
            o = overlap(span(ma), span(mb))
            if o >= limit: bad.append((ia, xa, ib, xb, o))
    for i, sid in blind:
        print(f'[غير مفحوص] مشهد {i} · {sid or "بلا لقطة"} — لا بصمة موضع')
    for ia, xa, ib, xb, o in bad:
        print(f'[رفض] مشهدا {ia} و{ib} من الصفحة نفسها، وتتداخل نافذتاهما '
              f'{round(o*100)}٪ · {xa} ↔ {xb}')
        print('      غيّر موضع التمرير أو التكبير، أو اختر فقرة أخرى.')
    print(f'\nالنتيجة: {len(bad)} زوج متداخل · {len(rows)} لقطة مفحوصة · '
          f'{len(blind)} بلا بصمة')
    return 1 if bad else 0

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    lim = 0.5
    for n, a in enumerate(sys.argv):
        if a == '--overlap': lim = float(sys.argv[n+1])
        elif a.startswith('--overlap='): lim = float(a.split('=')[1])
    if len(args) < 2: print(__doc__); sys.exit(2)
    sys.exit(main(args[0], args[1], lim))
