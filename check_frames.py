#!/usr/bin/env python3
"""يقيس أين ينتهي محتوى الإطار رأسياً، ويرفض خرق الهامش السفلي المعتمد.

خبير الفيديو قدّر بالعين أن عنواناً فرعياً يلامس خط ١٥٨٠ أو يتجاوزه. القياس
أثبت الخرق: ١٦١٦. والتقدير البصري صحيح لكنه لا يُعاد ولا يُؤتمَت، فصار فحصاً.

يفحص أيضاً الإطارات السوداء في الطرفين: الذيل الزائد في تركيب الانتقالات
يخرج سواداً بلا إنذار من أي أداة.

    python3 check_frames.py VIDEO.mp4 [--guard 340] [--samples 12]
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

def main():
    p = argparse.ArgumentParser()
    p.add_argument('video')
    p.add_argument('--guard', type=int, default=340, help='الهامش السفلي المحجوز، بمقاس ارتفاع ١٩٢٠')
    p.add_argument('--samples', type=int, default=12)
    a = p.parse_args()

    duration, w, h = probe(a.video)
    # الهامش مكتوب بمقاس ١٩٢٠، والملف قد يكون ٢٥٦٠: يُضرب بنسبة الارتفاع
    limit = h - round(a.guard * h / 1920)
    rows, breaches, blanks = [], [], []
    with tempfile.TemporaryDirectory() as t:
        for i in range(a.samples):
            at = duration * (i + .5) / a.samples
            f = Path(t) / f'{i}.png'
            subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{at:.3f}', '-i', a.video,
                            '-frames:v', '1', str(f), '-y'], check=True)
            low, spread = lowest_content(f)
            rows.append(dict(at=round(at, 2), lowest=low, spread=round(spread, 1)))
            if low > limit:
                breaches.append(rows[-1])
            if spread < 3.0:        # إطار بلا تباين يُذكر: أسود أو أبيض صافٍ
                blanks.append(rows[-1])

    print(json.dumps(dict(video=a.video, size=f'{w}x{h}', seconds=round(duration, 2),
                          guard=a.guard, limit=limit, frames=rows,
                          breaches=breaches, blanks=blanks,
                          ok=not (breaches or blanks)), ensure_ascii=False, indent=1))
    return 1 if (breaches or blanks) else 0

if __name__ == '__main__':
    sys.exit(main())
