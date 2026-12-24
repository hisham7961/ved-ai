#!/usr/bin/env python3
"""يقيس الحركة إطاراً بإطار، فيكشف ما لا تكشفه الإطارات المتباعدة.

خبير الفيديو حكم على النماذج من إطارات ثابتة وصرّح بأن الحركة بينها لم تُفحص:
الارتجاف، وارتداد النابض، وسلاسة الانتقال، والسكون الميت. هذه كلها خصائص
**الفرق بين إطارين متتاليين**، لا خصائص إطار واحد.

يقيس لكل إطار متوسط الفرق المطلق عن سابقه، ثم يستخرج منه:
  • سكون ميت  — امتداد بلا حركة تُذكر داخل المقطع (لا في طرفيه)
  • قفزة حادّة — ارتفاع مفاجئ فوق الوسيط بأضعاف، وهو أثر القطع أو الوثب
  • ارتجاف    — تذبذب سريع بين حركة وسكون، بصمة الحركة غير السلسة

    python3 motion_trace.py VIDEO.mp4 [--fps 15] [--quiet 0.6] [--spike 6]
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path

def main():
    p = argparse.ArgumentParser()
    p.add_argument('video')
    p.add_argument('--fps', type=float, default=15, help='معدّل المعاينة')
    p.add_argument('--quiet', type=float, default=0.6, help='أقصر سكون يُبلَّغ عنه بالثواني')
    p.add_argument('--spike', type=float, default=6.0, help='كم ضعفاً فوق الوسيط تُعدّ قفزة')
    a = p.parse_args()

    import numpy as np
    from PIL import Image

    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-vf',
                        f'fps={a.fps},scale=180:-1', f'{t}/%05d.png', '-y'], check=True)
        files = sorted(Path(t).glob('*.png'))
        arr = [np.asarray(Image.open(f).convert('L')).astype(np.int16) for f in files]

    diffs = [float(np.abs(arr[i] - arr[i - 1]).mean()) for i in range(1, len(arr))]
    times = [round(i / a.fps, 2) for i in range(1, len(arr))]
    med = float(np.median(diffs))
    # المقطع الساكن أكثر من نصفه يعطي وسيطاً صفراً، فتخرج النسب أرقاماً بلا معنى
    # (ظهرت ×٨٧٦٩٦١ في أول تشغيل). الأساس عندها متوسط النصف الأعلى: حركة فعلية
    # لا سكون. ويُصرَّح بالأساس المستعمل حتى تُقرأ النسبة على وجهها.
    active = sorted(diffs)[len(diffs) // 2:]
    base = med if med > 0.02 else float(np.mean(active)) if active else 1e-6
    basis = 'الوسيط' if med > 0.02 else 'متوسط النصف الأعلى'

    # سكون ميت: امتدادات متتالية تحت عُشر الوسيط
    quiet_floor = base * 0.1
    runs, start = [], None
    for i, d in enumerate(diffs):
        if d <= quiet_floor and start is None:
            start = i
        elif d > quiet_floor and start is not None:
            runs.append((start, i - 1)); start = None
    if start is not None:
        runs.append((start, len(diffs) - 1))
    dead = [dict(**{'from': times[s], 'to': times[e], 'seconds': round(times[e] - times[s] + 1 / a.fps, 2)})
            for s, e in runs if (times[e] - times[s] + 1 / a.fps) >= a.quiet
            and s > 0 and e < len(diffs) - 1]

    spikes = [dict(at=times[i], value=round(d, 2), timesBase=round(d / base, 1))
              for i, d in enumerate(diffs) if d > base * a.spike]

    # ارتجاف: تبدّل الاتجاه أكثر من نصف الإطارات داخل نافذة متحرّكة
    flips = sum(1 for i in range(1, len(diffs) - 1)
                if (diffs[i] - diffs[i - 1]) * (diffs[i + 1] - diffs[i]) < 0)
    jitter = round(flips / max(1, len(diffs) - 2), 3)

    print(json.dumps(dict(
        video=a.video, sampledFps=a.fps, frames=len(arr),
        medianMotion=round(med, 3), baseline=round(base, 3), baselineFrom=basis,
        stillShare=round(sum(1 for d in diffs if d <= base * 0.1) / max(1, len(diffs)), 3),
        curve=[dict(at=tt, motion=round(d, 2)) for tt, d in zip(times, diffs)],
        deadStretches=dead, spikes=spikes, jitterRatio=jitter,
        note=('القيم متوسط الفرق المطلق بين إطارين متتاليين بعد التصغير إلى عرض ١٨٠. '
              'والنسب منسوبة إلى ' + basis + ', وstillShare نسبة الإطارات الساكنة.'),
    ), ensure_ascii=False, indent=1))
    return 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main())
