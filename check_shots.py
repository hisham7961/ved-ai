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
    """نافذة اللقطة **كنسبة من طول الوثيقة**، لا بالبكسل.

    القسمة على التكبير كانت خطأً مقاساً: تكبير CSS **يعيد تنسيق** الصفحة،
    فيتغيّر `docHeight` نفسه مع التكبير (قيست الوثيقة ١٠٦٧٣ عند ١٫٥٥ و١٨٤٨٥
    عند ٢٫٠)، ولا يردّ `scrollY/zoom` اللقطتين إلى فضاء واحد. وأثر العطب
    في الاتجاهين معاً، وقيس على خمسة أزواج من مقال واحد ٢٠٢٦-١٢-١٩:
      · الفقرة نفسها بتكبيرين (start ↔ start5, hours ↔ hours2,
        nochan ↔ nochan2) — القسمة على التكبير ٠٪ والعين تقول ١٠٠٪،
        والنسبة تقول ١٠٠٪ و٩٧٪ و١٠٠٪.
      · فقرتان متباعدتان (zero ↔ hours2) — القسمة ٦٧٪ ورفضٌ باطل،
        والنسبة ٠٪ والعين معها.
      · فقرتان تتقاسمان الجملة العريضة نفسها (start ↔ zero) — القسمة ٣١٪
        فمرّتا، والنسبة ٥٤٪ فرُفضتا، والعين رأت التكرار قبل الفحص.
    فالنسبة أصابت في الخمسة، والقسمة أخطأت في الخمسة.

    واللقطة المكبَّرة داخل نافذة لقطة أوسع تُقرأ تداخلاً تاماً، وهو صحيح:
    هي تعرض بعض ما تعرضه الأوسع.
    """
    h = m.get('docHeight')
    if not h:
        return None
    return m['scrollY'] / h, (m['scrollY'] + m['viewport']) / h

def overlap(a, b):
    lo = max(a[0], b[0]); hi = min(a[1], b[1])
    if hi <= lo: return 0.0
    return (hi - lo) / min(a[1] - a[0], b[1] - b[0])

def pixels_differ(a, b):
    """نسبة البكسلات المختلفة بين لقطتين، أو None إن تعذّر القياس.

    نافذة التمرير تصف مقالاً يُمرَّر، ولا تصف **تطبيقاً** لا يمرّر: أربع
    لقطات من صندوق الوارد خرجت كلّها بالنافذة نفسها (scrollY = 10) فأعلنها
    الحارس متداخلة ١٠٠٪ وهي شاشات مختلفة. والقياس الصادق هنا الصورة نفسها.

    ولم يُضعَف الحارس بذلك: القياس على الأربع أعطى ٦٫١٪ و٦٫٤٪ بين الشاشات
    المختلفة، و**٠٫٤٪ بين لقطتين ظننتهما مختلفتين** — فانكشف أن إحداهما
    التقطت قائمةً منسدلة بدل أن تبدّل المرشّح. أي أن القياس الجديد أمسك
    عطباً لم يكن ليُمسَك، وحُذفت اللقطة.
    """
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return None
    try:
        x, y = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    except Exception:
        return None
    if x.size != y.size:
        return 1.0          # مقاسان مختلفان: شاشتان مختلفتان قطعاً
    d = ImageChops.difference(x, y)
    hits = sum(1 for px in d.getdata() if sum(px) > 24)
    return hits / (x.size[0] * x.size[1])


def main(pid, video, limit=0.5):
    base = ROOT / '.studio-local/projects' / pid
    spec = json.loads((base / 'videos' / video / 'edit/creative.json').read_text(encoding='utf-8'))
    # الفيديو المرسوم لا لقطات فيه، فلا شيء يُقاس تداخله.
    if (spec.get('form', {}).get('surface') or '') in {'paper', 'diagram', 'counter', 'stage'}:
        print(f'لا لقطات: السطح {spec["form"]["surface"]} مرسوم بالكامل.')
        print('\nالنتيجة: 0 زوج متداخل · 0 لقطة مفحوصة · 0 بلا بصمة')
        return 0
    rows, blind = [], []
    for i, s in enumerate(spec['scenes'], 1):
        # اللقطة الثانية في قالب contrast تُعرض على الشاشة مثل الأولى،
        # فتُفحص مثلها. وتكرار المعرّف نفسه عمداً لا يُفحص ضدّ نفسه.
        for sid in (s.get('shot'), s.get('also')):
            if not sid: continue
            meta = base / 'library/shots' / f'{sid}.meta.json'
            if not meta.is_file():
                blind.append((i, sid)); continue
            rows.append((i, sid, json.loads(meta.read_text(encoding='utf-8'))))
        if not s.get('shot'): blind.append((i, None))
    bad = []
    for a in range(len(rows)):
        for b in range(a + 1, len(rows)):
            ia, xa, ma = rows[a]; ib, xb, mb = rows[b]
            if xa == xb: continue
            if ma['url'] != mb['url']: continue
            sa, sb = span(ma), span(mb)
            if sa is None or sb is None:
                blind.append((ia if sa is None else ib,
                              xa if sa is None else xb)); continue
            o = overlap(sa, sb)
            if o < limit: continue
            # نافذة واحدة على رابط واحد قد تعني تطبيقاً لا يمرّر، لا تكراراً.
            # القرار يُحسم بالصورة: متطابقتان فعلاً، أم شاشتان مختلفتان؟
            diff = pixels_differ(base / 'library/shots' / f'{xa}.png',
                                 base / 'library/shots' / f'{xb}.png')
            if diff is None:
                blind.append((ia, xa)); continue
            if diff >= 0.02: continue          # ٢٪ فأكثر: شاشتان مختلفتان
            bad.append((ia, xa, ib, xb, o, diff))
    for i, sid in blind:
        print(f'[غير مفحوص] مشهد {i} · {sid or "بلا لقطة"} — لا بصمة موضع')
    for ia, xa, ib, xb, o, diff in bad:
        print(f'[رفض] مشهدا {ia} و{ib} من الصفحة نفسها، نافذتاهما متداخلة '
              f'{round(o*100)}٪ وصورتاهما تختلفان {diff*100:.1f}٪ فقط · {xa} ↔ {xb}')
        print('      غيّر موضع التمرير أو حالة الشاشة، أو احذف إحدى اللقطتين.')
    print(f'\nالنتيجة: {len(bad)} زوج متداخل · {len(rows)} لقطة مفحوصة · '
          f'{len(blind)} بلا بصمة')
    if blind and len(blind) >= len(rows): print('[توقف] لا لقطة لها بصمة موضع: لم يُفحص شيء، فلا يُقرأ هذا نجاحاً.'); return 2
    return 1 if bad else 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    lim = 0.5
    for n, a in enumerate(sys.argv):
        if a == '--overlap': lim = float(sys.argv[n+1])
        elif a.startswith('--overlap='): lim = float(a.split('=')[1])
    if len(args) < 2: print(__doc__); sys.exit(2)
    sys.exit(main(args[0], args[1], lim))
