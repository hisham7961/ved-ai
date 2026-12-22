#!/usr/bin/env python3
"""يرفض إطاراً خارج لوحة العلامة.

بُني بعد حكم المالك ٢٠٢٦-١٢-١٩: «الي صممتو سياسه الخدمه الهويه البصريه الوان
و و و مختلف عن المشروع». وكان السبب أنني أخذت لوحة المهارة المستوردة
(`article-highlights`) كما هي — كريمي وخردلي، هوية تحريرية أمريكية — ونسيت
القاعدة المكتوبة في `skills/vendor/README.md` نفسه: **المهارة مرجع لا أمر**.

لا يقيس الذوق. يقيس شيئين فقط من `STYLE.md`:
  ١. **نسبة البكسل خارج اللوحة.** العتبة مقاسة لا مخمَّنة ٢٠٢٦-١٢-١٩: مسافة
     كل ألواننا عن اللوحة ≤ ٥٫٢ (أبيضنا ٠٫٠، خلفيتنا ٥٫٢، الوردي ٢٢٪ على أبيض
     ٠٫٢)، والخردلي المرفوض ٩٢٫٤، والحافة الكريمية ١٥٫٠. فالحدّ ٢٤ يفصلهما.
     ونسبة السماح ٠٫٦٪ لأن قلم التحديد وحده يشغل نحو ٢٪ من الإطار — فعنصر
     بلون غريب بحجم القلم يُرفض. لون المشروع `#DB2777` وحده، ويُزاوَج مع لوحة
     المؤسسة: الكحلي والأزرق والرماديات والأبيض. وكل بكسل يُقبل إن كان مزيجاً
     بين أحد هذه الألوان والأبيض أو الأسود (التنعيم والتظليل والتدرّج).
  ٢. **لون التأكيد للتأكيد لا للملء.** النصّ: «يُستخدم للتأكيد واللمسات لا
     لملء المساحات»، والنِّسَب الإرشادية تعطيه ١٥٪. فيُرفض تجاوزه ٢٥٪.

**نطاقه: ما نصمّمه نحن، لا ما نصوّره.** الفيديو الذي يحمل لقطة حقيقية من
المنتج تحمل ألوانَ واجهته لا ألوان علامتنا — وهي دليل لا تصميم. فالفحص
يُشغَّل على الأسطح المرسومة وحدها (`paper`, `diagram`, `counter`, `stage`)،
ويتخطّى `phone` و`screen` صراحةً. قيس ذلك ٢٠٢٦-١٢-١٩: الفيديوهات الحاملة
للقطات أعطت ٠٫٧٪–٤٫٤٪ خارج اللوحة، وكلّها من بكسل اللقطة نفسها.

    python3 check_brand.py FILE.mp4 [--frames 8] [--off 0.006]
"""
import json, pathlib, subprocess, sys, tempfile

PALETTE = {
    'أبيض/فاتح': (0xFF, 0xFF, 0xFF),
    'كحلي': (0x0A, 0x17, 0x33),
    'لون المشروع': (0xDB, 0x27, 0x77),
    'أزرق المؤسسة': (0x2F, 0x6F, 0xE4),
    'سماوي': (0x56, 0xB4, 0xE9),
    'رمادي': (0x6B, 0x7A, 0x99),
}
ACCENT = 'لون المشروع'


# ألوان الرسم المشتركة في محرّك العائلة (`goods.ts` و`folk.ts`): بشرة وشعر وخشب وورق ومعدن وشاي.
# ليست من هوية أحد، وتظهر في كل المشاريع، فلا تُسجَّل في كل مشروع على حدة.
DRAWING = {'بشرة': '#F2C79A', 'ظل البشرة': '#D9A56F', 'رقبة': '#E3B388', 'شعر': '#2B2320',
           'خشب غامق': '#A87434', 'كرافت': '#C28842', 'شريط لاصق': '#F2D3A0', 'ورق كريمي': '#FFF3D2',
           'رماد': '#D5DDEB', 'فولاذ': '#AFBCD2', 'رصاص': '#8E9DB8', 'صدأ': '#C98A12',
           'شاي': '#A63F1B', 'شاي فاتح': '#CF6A33'}


def _seg(p, a, b):
    """مسافة البكسل عن القطعة الواصلة بين لونين."""
    import numpy as np
    a = np.array(a, dtype=float)
    d = np.array(b, dtype=float) - a
    n = d @ d
    t = np.clip(((p - a) @ d) / n, 0, 1) if n else np.zeros(p.shape[:-1])
    r = p - (a + t[..., None] * d)
    return np.sqrt((r * r).sum(axis=-1))


def residual(p, c):
    """أقرب مسافة بين البكسل وخطّ المزج بين اللون والأبيض ثم الأسود."""
    import numpy as np
    best = None
    for end in ((255, 255, 255), (0, 0, 0)):
        v = _seg(p, end, c)
        best = v if best is None else np.minimum(best, v)
    return best


def residual_palette(p):
    """أقرب مسافة عن **كل** خطوط المزج بين لونين من اللوحة، لا عن الأبيض
    والأسود وحدهما.

    أُضيف ٢٠٢٦-١٢-٢٠ بعد قياس: حافة الحدّ الوردي `#DB2777` فوق الكحلي
    `#0A1733` — وهي تنعيم بين **لونين من لوحتنا** لا لوناً غريباً — كانت
    تُقاس ٢٢٫١ بالنموذج القديم، أي على بُعد ١٫٩ من حدّ الرفض، فبدأت ترفع
    النسبة إلى ١٪ في مشهد فيه ثلاثة إطارات وردية كاملة العرض (الفيديو ٣٤).

    الضوابط السالبة أُعيد قياسها بعد التغيير ولم يتحرّك أيّها: الخردلي
    المرفوض ١٣٨٫١ ← ١٣٨٫١، والأخضر الغريب ٨٤٫٧ ← ٨٤٫٧، والبرتقالي ١٢٤٫٥ ←
    ١٢٤٫٥، والكريمي ٢٠٫٢ ← ٢٠٫٢. والحافة الشرعية وحدها تحرّكت: ٢٢٫١ ← ٠٫٢.
    **توسيع نموذج القبول لا رفع العتبة**: العتبة ٢٤ كما هي.
    """
    import itertools, numpy as np
    pts = sorted(set(list(PALETTE.values()) + [(255, 255, 255), (0, 0, 0)]))
    best = None
    for a, b in itertools.combinations(pts, 2):
        v = _seg(p, a, b)
        best = v if best is None else np.minimum(best, v)
    return best


def measure(px):
    """نسبة ما خرج عن اللوحة، ونسبة لون المشروع، وحصّة كل لون، من إطار واحد.

    كل **لون** يُحسب مرة ويُوزن بعدد بكسلاته، وأزواج اللوحة تُحسب لما بقي خارجها
    فقط. النتيجة هي نفسها حرفياً، لأن خطّي الأبيض والأسود من بين الأزواج أصلاً.
    قيس ٢٠٢٦-١٢-٢٢: إطار مسطّح فيه مئة ألف بكسل وبضعة آلاف لون، ولوحة من ٤٠
    لوناً تعني ٨٦١ زوجاً، فكان الفحص يأخذ دقائق والجهاز مشغول.
    """
    import numpy as np
    px = np.asarray(px).reshape(-1, 3).astype(np.uint32)
    code, count = np.unique(px[:, 0] << 16 | px[:, 1] << 8 | px[:, 2], return_counts=True)
    col = np.stack([code >> 16, code >> 8 & 255, code & 255], axis=-1).astype(float)
    w = count / count.sum()
    res = np.stack([residual(col, c) for c in PALETTE.values()])
    # القرب يُقاس عن كل خطوط المزج بين لونين من اللوحة، والانتماء
    # يبقى لأقرب لون مفرد (لحساب الحصص ونسبة لون التأكيد).
    nearest, on = res.argmin(axis=0), res.min(axis=0) <= 24
    if not on.all():
        on[~on] = residual_palette(col[~on]) <= 24
    share = {n: float(w[(nearest == i) & on].sum()) for i, n in enumerate(PALETTE)}
    return float(w[~on].sum()), share[ACCENT], share


def pack_colours(png, most=6, least=.03):
    """ألوان العبوة الحقيقية الغالبة التي لا تغطّيها اللوحة بعد، ويزيدها عليها.

    العبوة صورة لا تصميم: لونها من ملصقها، وما رُسم حولها يأخذ منه عمداً. قيس ٢٠٢٦-١٢-٢٢:
    ملصق بنفسجي في فيلم أخضر أعطى ٤٫٦٪ «خارج اللوحة»، وكلّها من العبوة وممّن لبس لونها."""
    import numpy as np
    from PIL import Image
    im = Image.open(png).convert('RGBA')
    im.thumbnail((240, 240))
    px = np.asarray(im).reshape(-1, 4)
    px = px[px[:, 3] > 200][:, :3]
    if not len(px):
        return []
    q = Image.fromarray(px.reshape(1, -1, 3).copy()).quantize(12)
    table, new = q.getpalette(), []
    for count, k in sorted(q.getcolors(), reverse=True):
        c = tuple(table[3 * k:3 * k + 3])
        if count / len(px) < least or len(new) == most:
            break
        if residual_palette(np.array([c], dtype=float))[0] > 24:
            PALETTE[f'عبوة {pathlib.Path(png).parent.parent.name} {len(new) + 1}'] = c
            new.append(c)
    return new


def strangers(px, most=3):
    """أكثر الألوان خارج اللوحة في إطار: الرفض الذي لا يسمّي اللون لا يُصلَح إلا بالبحث عنه."""
    import numpy as np
    from PIL import Image
    code, n = np.unique(np.asarray(px).reshape(-1, 3).astype(np.uint32) @ (65536, 256, 1), return_counts=True)
    col = np.stack([code >> 16, code >> 8 & 255, code & 255], axis=-1).astype(float)
    off = residual_palette(col) > 24
    if not off.any():
        return ''
    q = Image.fromarray(np.repeat(col[off].astype('uint8'), n[off], axis=0).reshape(1, -1, 3)).quantize(6)
    p = q.getpalette()
    return ' · '.join('#%02X%02X%02X %.1f٪' % (*p[3 * i:3 * i + 3], 100 * k / n.sum())
                      for k, i in sorted(q.getcolors(), reverse=True)[:most])


def main(path, frames=8, off_limit=0.006, accent_limit=0.25):
    import numpy as np
    from PIL import Image
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries',
                                'format=duration', '-of', 'default=nw=1:nk=1', path],
                               capture_output=True, text=True).stdout.strip())
    worst_off, worst_at, accent_max, shares, who = 0.0, 0.0, 0.0, {}, ''
    with tempfile.TemporaryDirectory() as tmp:
        for k in range(frames):
            at = dur * (k + 0.5) / frames
            f = pathlib.Path(tmp) / f'{k}.png'
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{at:.2f}',
                            '-i', path, '-frames:v', '1', '-vf', 'scale=240:-1', str(f)],
                           check=True)
            px = np.asarray(Image.open(f).convert('RGB'))
            off, acc, share = measure(px)
            if off > worst_off:
                worst_off, worst_at = off, at
                who = strangers(px) if off > off_limit else ''
            accent_max = max(accent_max, acc)
            for n, v in share.items():
                shares[n] = shares.get(n, 0.0) + v / frames
    bad = []
    if worst_off > off_limit:
        bad.append(f'[رفض] {worst_off*100:.1f}٪ من البكسل خارج لوحة العلامة '
                   f'عند الثانية {worst_at:.1f} (الحدّ {off_limit*100:.0f}٪). '
                   f'الغالب منه: {who}. لونٌ مقصود في الرسم يُسجَّل باسمه في brandColors بملف family.json، وما عداه يُصلَح.')
    if accent_max > accent_limit:
        bad.append(f'[رفض] لون المشروع يملأ {accent_max*100:.0f}٪ من الإطار '
                   f'(الحدّ {accent_limit*100:.0f}٪). «للتأكيد واللمسات لا لملء المساحات».')
    for line in bad:
        print(line)
    mix = ' · '.join(f'{n} {s*100:.0f}٪' for n, s in
                     sorted(shares.items(), key=lambda x: -x[1]) if s > 0.005)
    print(f'التوزيع: {mix}')
    print(f'خارج اللوحة: {worst_off*100:.1f}٪ · لون المشروع {accent_max*100:.0f}٪')
    print(f'النتيجة: {len(bad)} رفض')
    return 1 if bad else 0


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    n, lim = 8, 0.006
    for i, a in enumerate(sys.argv):
        if a == '--frames': n = int(sys.argv[i + 1])
        elif a == "--off": lim = float(sys.argv[i + 1])
    if not args: print(__doc__); sys.exit(2)
    share = 0.25
    if '--project' in sys.argv:
        pid = sys.argv[sys.argv.index('--project') + 1]
        args = [x for x in args if x != pid]
        own = pathlib.Path(__file__).parent / 'studio-state' / pid / 'family.json'
        # لكل مشروع لوحته: ألوانه من حالته الخاصة، وأرضيته الملوّنة جزء من هويته.
        if own.is_file():
            d = json.loads(own.read_text(encoding='utf-8'))
            rgb = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5))
            PALETTE = {n: rgb(h) for n, h in {**d['brandColors'], **DRAWING}.items()}
            ACCENT, share = next(iter(PALETTE)), 1.0
        # فيلم فيه عبوات حقيقية: ألوان ملصقاتها ليست لوناً غريباً
        script = pathlib.Path(args[0]).resolve().parent.parent / 'edit' / 'creative.json'
        if script.is_file():
            home = pathlib.Path(__file__).parent / '.studio-local'
            for pic in (json.loads(script.read_text(encoding='utf-8')).get('familyPics') or {}).values():
                pack_colours(home / pic)
    sys.exit(main(args[0], n, lim, share))
