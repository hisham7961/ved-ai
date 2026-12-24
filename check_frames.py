#!/usr/bin/env python3
"""يقيس أين ينتهي محتوى الإطار رأسياً، ويرفض خرق الهامش السفلي المعتمد.

خبير الفيديو قدّر بالعين أن عنواناً فرعياً يلامس خط ١٥٨٠ أو يتجاوزه. القياس
أثبت الخرق: ١٦١٦. والتقدير البصري صحيح لكنه لا يُعاد ولا يُؤتمَت، فصار فحصاً.

يفحص أيضاً الإطارات السوداء في الطرفين: الذيل الزائد في تركيب الانتقالات
يخرج سواداً بلا إنذار من أي أداة.

    python3 check_frames.py VIDEO.mp4 [--guard 340] [--samples 12]
    python3 check_frames.py VIDEO.mp4 --photo          المشهد الواقعي

المشهد الواقعي يملأ الإطار حتى حافته (رخام أو حجر أو ماء)، فلا معنى لقياس أدنى بكسل فيه: مكان الكلام يحرسه
`lux/shot.mjs` عند تصوير لوحه. ويبقى ما له معنى: إطار أسود أو فارغ، ومعه أول إطار وآخر إطار لأن الختام يخبو،
وعرض لا يقلّ عن ١٤٤٠.
وفي الحالين تُقرأ كل اللقطات، وتُرفض اللقطة الشاذّة التي تكسر الحركة ثم تختفي (`glitches`).
الخروج ١ عند أي خرق.
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path

def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
                          '-show_entries', 'format=duration:stream=width,height,r_frame_rate',
                          '-of', 'json', str(path)], capture_output=True, text=True).stdout
    d = json.loads(out)
    s = d['streams'][0]
    return float(d['format']['duration']), int(s['width']), int(s['height'])

def lowest_content(img, tolerance=55, min_pixels=6):
    """أدنى صفّ فيه محتوى يختلف عن الخلفية. الخلفية = وسيط الإطار."""
    from PIL import Image
    import numpy as np
    a = np.asarray(Image.open(img).convert('L')).astype(int)
    # الخلفية = وسيط **حافّة الإطار** لا وسيط الإطار كله. العطب الذي استدعى
    # التغيير (٢٠٢٦-١٢-٢١، فيديو ٥٤): لقطةٌ بيضاء كبيرة تغطّي أكثر من نصف
    # الإطار تقلب الوسيطَ إلى الأبيض، فتصير الخلفيةُ الكحلية نفسها «محتوى»
    # وتُبلَّغ آخرُ صفٍّ في الإطار خرقاً للحدّ السفلي. والحافّة في تخطيطنا
    # خلفيةٌ دائماً، فهي المرجع الصحيح.
    edge = np.concatenate([a[:4].ravel(), a[-4:].ravel(),
                           a[:, :4].ravel(), a[:, -4:].ravel()])
    bg = np.median(edge)
    rows = np.where((np.abs(a - bg) > tolerance).sum(axis=1) > min_pixels)[0]
    return (int(rows.max()) if len(rows) else -1), float(a.std())

def glitches(path, wide=36, high=64, jump=9.0, back=.45, reach=8):
    """لقطة شاذّة: تختلف عمّا قبلها كثيراً، ثم يعود الفيلم خلال ربع ثانية إلى ما كان عليه.

    المتصفّح الكامل كرّر شريحة من الصورة في ٤٨ لقطة من ٧٥ بمقاس التسليم (المختبر ٢٠٢٦-١٢-٢٤)،
    والعيّنات الاثنتا عشرة لا تمرّ بها. فتُقرأ كل اللقطات مصغّرة، والقطع الحقيقي لا يعود فلا يُحسب.
    """
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path), '-map', '0:v:0', '-vf', f'scale={wide}:{high}:flags=area,format=gray',
                          '-f', 'rawvideo', '-'], capture_output=True).stdout
    f = np.frombuffer(raw, np.uint8)[:len(raw) // (wide * high) * wide * high].reshape(-1, wide * high).astype(np.int16)
    gap = lambda i, j: float(np.abs(f[i] - f[j]).mean())
    out, i = [], 1
    while i < len(f) - 1:
        d = gap(i, i - 1)
        k = next((k for k in range(i + 1, min(len(f), i + 1 + reach)) if gap(k, i - 1) < d * back), None) if d > jump else None
        if k: out += range(i, k); i = k
        i += 1
    return out, len(f)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('video')
    p.add_argument('--guard', type=int, default=340, help='الهامش السفلي المحجوز، بمقاس ارتفاع ١٩٢٠')
    p.add_argument('--samples', type=int, default=12)
    p.add_argument('--photo', action='store_true', help='مشهد واقعي يملأ الإطار: الفراغ والدقّة فقط')
    p.add_argument('--width', type=int, default=1440, help='أقلّ عرض للمشهد الواقعي')
    a = p.parse_args()

    duration, w, h = probe(a.video)
    # الهامش مكتوب بمقاس ١٩٢٠، والملف قد يكون ٢٥٦٠: يُضرب بنسبة الارتفاع
    limit = h if a.photo else h - round(a.guard * h / 1920)
    times = [duration * (i + .5) / a.samples for i in range(a.samples)] + ([.05, max(0, duration - .25)] if a.photo else [])
    rows, breaches, blanks = [], [], []
    with tempfile.TemporaryDirectory() as t:
        for i, at in enumerate(times):
            f = Path(t) / f'{i}.png'
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{at:.3f}', '-i', a.video,
                            '-frames:v', '1', str(f), '-y'], check=True)
            low, spread = lowest_content(f) if f.is_file() else (-1, 0.0)        # لا إطار عند هذه اللحظة: الصوت أطول من الصورة
            rows.append(dict(at=round(at, 2), lowest=low, spread=round(spread, 1)))
            if low > limit:
                breaches.append(rows[-1])
            if spread < (6.0 if a.photo else 3.0):        # إطار بلا تباين يُذكر: أسود أو أبيض صافٍ
                blanks.append(rows[-1])

    odd, count = glitches(a.video)
    small = f'العرض {w} والمطلوب {a.width} على الأقل' if a.photo and min(w, h) < a.width else ''
    print(json.dumps(dict(video=a.video, size=f'{w}x{h}', seconds=round(duration, 2),
                          guard=a.guard, limit=limit, frames=rows,
                          breaches=breaches, blanks=blanks, small=small, glitches=odd[:40], counted=count,
                          ok=not (breaches or blanks or small or odd)), ensure_ascii=False, indent=1))
    return 1 if (breaches or blanks or small or odd) else 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main())
