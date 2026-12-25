"""أدنى كلمة أو شعار أو رابط في فيلم مشهده واقعي، مقيساً من طبقات الكلام نفسها قبل دمجها.

المشهد الواقعي يملأ الإطار حتى حافته، فقياس آخر بكسل في الفيديو لا يقول أين آخر كلمة. وفي ٢٠٢٦-١٢-٢٤ كُتب استثناء
يقول «لا نصّ تحت الخط» بلا قياس، وكان الرابط تحته. فصار `deliver.py` يطلب هذا الملف بدل الكلام.

    python3 tools/text_low.py VIDEO.mp4 OUT.json LAYER.png [LAYER.png …]     الطبقات بمقاس الإطار كله، شفّافة
"""
import hashlib, json, pathlib, sys

SHARE = 1580 / 1920      # هامش ٣٤٠ من ١٩٢٠ لأزرار المنصّة


def lowest(path):
    """نسبة آخر صفّ فيه حبر من ارتفاع الطبقة، أو صفر للطبقة الفارغة."""
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(path).convert('RGBA'))[..., 3] > 30
    y = np.where(a.any(1))[0]
    return (int(y[-1]) + 1) / a.shape[0] if len(y) else 0.0


def spot(path, box=(500, 280)):
    """أهدأ مكان في صورة ستوري يتّسع لملصق تصويت فوق خطّ الأزرار: [يسار٪، أعلى٪]، أو [] إن امتلأ التصميم.

    في ٢٥ ديسمبر ٢٠٢٦ قيست ١٠٦ ستوريهات فيها تصويت: ٢٦ وحدها لها مكان، والباقي كُتب له مكان تحت خطّ الأزرار أو لم يُكتب."""
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(path).convert('L').resize((540, 960), Image.BILINEAR), dtype='float32'); g = np.zeros_like(a)
    g[:, 1:] += abs(a[:, 1:] - a[:, :-1]); g[1:] += abs(a[1:] - a[:-1])                             # الحواف: كلام وعبوات وأشكال
    s = np.pad((g > 9).astype('int32').cumsum(0).cumsum(1), ((1, 0), (1, 0))); w, h = box[0] // 2, box[1] // 2
    y, x = np.mgrid[135:int(960 * SHARE) - h + 1:4, 30:510 - w + 1:4]
    d = (s[y + h, x + w] - s[y, x + w] - s[y + h, x] + s[y, x]) / (w * h); i = d.argmin()
    return [round(100 * int(x.flat[i]) / 540), round(100 * int(y.flat[i]) / 960)] if d.min() < .01 else []


def sha(path): return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def measure(video, layers):
    if not layers: raise ValueError('لا طبقات كلام للقياس')
    rows = {pathlib.Path(x).name: round(lowest(x), 4) for x in layers}
    name = max(rows, key=rows.get)
    return {'film': sha(video), 'layers': len(rows), 'lowest': rows[name], 'at': name, 'limit': round(SHARE, 4)}


def verdict(video, record):
    """'' إن كان الكلام كله فوق الخط بقياس يخصّ هذا الملف، وإلا سبب الرفض."""
    record = pathlib.Path(record)
    if not record.is_file(): return 'مشهد واقعي بلا قياس لكلامه. شغّل tools/text_low.py على طبقات الكلام قبل الرفع.'
    try: d = json.loads(record.read_text(encoding='utf-8')); low, film = float(d['lowest']), d['film']
    except (ValueError, KeyError, TypeError): return 'ملف قياس الكلام تالف. أعد تشغيل tools/text_low.py.'
    if film != sha(video): return 'قياس الكلام يخصّ نسخة أخرى من الفيلم. أعد القياس على هذه النسخة.'
    if low > SHARE + 1e-3: return f"نصّ أو شعار أو رابط عند {low:.0%} من الارتفاع، والحدّ {SHARE:.0%} ({d.get('at')})."
    return ''


if __name__ == '__main__':
    if len(sys.argv) < 4: print(__doc__); sys.exit(2)
    d = measure(sys.argv[1], sys.argv[3:]); pathlib.Path(sys.argv[2]).write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')
    why = verdict(sys.argv[1], sys.argv[2]); print(why or f"الكلام فوق الخط: أدناه {d['lowest']:.1%} والحدّ {SHARE:.1%} · {d['layers']} طبقة"); sys.exit(1 if why else 0)
