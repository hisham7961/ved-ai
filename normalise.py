#!/usr/bin/env python3
"""يوحّد جهارة الصوت على هدف واحد بمرّتين، ويرفض الناتج غير الخطّي.

السبب مقاس لا مفترض: قياس تصديرين مسلَّمين ٢٠٢٦-١٢-١٩ أعطى ‎-17.13 و‎-17.30
LUFS، أي نحو ٣ وحدات تحت ‎-14 المتداول مرجعاً للهاتف. ولا منصّة من منصّاتنا
تنشر رقماً رسمياً، فالرقم **مرجع عمل** اخترناه لتوحيد كل القنوات على جهارة
واحدة، لا معيار منشور — وهذا مسجَّل صراحةً حتى لا يُنقل كأنه قاعدة منصّة.

ومرّتان لا مرّة: المرّة الواحدة تشغّل ضاغطاً ديناميكياً يغيّر نَفَس الراوي.
بالقيم المقاسة و`linear=true` يصير التصحيح إزاحةً ثابتة. وإن ارتدّ ffmpeg إلى
`dynamic` رغم ذلك فالأداة **ترفض** وتُبقي الملف الأصلي، لأن ضغط الصوت قرار
سمعي لا يُتخذ بصمت.

    python3 normalise.py IN.mp4 [OUT.mp4] [--target -14]
"""
import json, pathlib, re, subprocess, sys

TARGET, TP, LRA = -14.0, -1.0, 11.0


def probe(path, target):
    r = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af',
                        f'loudnorm=I={target}:TP={TP}:LRA={LRA}:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'\{[^{}]*\}', r.stderr, re.S)
    if not m:
        raise SystemExit('تعذّر قياس الجهارة: ' + r.stderr[-300:])
    return json.loads(m.group(0))


def main(src, dst=None, target=TARGET):
    """كسب ثابت محسوب، لا `loudnorm` في المرّة الثانية.

    جُرّب `linear=true` مرّتين (بسقف ‎-1.5 ثم ‎-1.0 dBTP) فارتدّ ffmpeg إلى
    `dynamic` في الحالتين، أي شغّل ضاغطاً يغيّر نَفَس الراوي. فالطريق الصادق
    أن نحسب الكسب بأنفسنا ونطبّقه بـ`volume`: إزاحة واحدة على الملف كله،
    خطّية بالبناء لا بالوعد، ويحدّها سقف الذروة الحقيقية فلا تقصّ قمّة.
    """
    src = pathlib.Path(src)
    dst = pathlib.Path(dst) if dst else src.with_name(src.stem + '-lufs.mp4')
    a = probe(src, target)
    before, peak = float(a['input_i']), float(a['input_tp'])
    gain = min(target - before, TP - peak)
    if gain <= 0:
        if before < target - 1.0:
            print(f'محدود بالذروة: {before:+.2f} LUFS أهدأ من الهدف {target:+.1f} '
                  f'بـ{target - before:.2f} وحدة، لكن الذروة {peak:+.2f} dBTP تلامس '
                  f'السقف {TP:+.1f} فلا مجال لكسب ثابت. رفعُه يحتاج حادّ ذروة '
                  '(limiter) وهو قرار سمعي — لم يُطبَّق، والملف باقٍ كما هو.')
        else:
            print(f'لا حاجة: {before:+.2f} LUFS وذروة {peak:+.2f} dBTP')
        return 0
    r = subprocess.run(['ffmpeg', '-y', '-nostats', '-i', str(src), '-c:v', 'copy',
                        '-af', f'volume={gain:.2f}dB', '-c:a', 'aac', '-b:a', '192k',
                        str(dst)], capture_output=True, text=True)
    if r.returncode:
        print('فشل التطبيع:', r.stderr[-300:]); return 1
    after = probe(dst, target)
    now, now_tp = float(after['input_i']), float(after['input_tp'])
    print(f'قبل {before:+.2f} LUFS / ذروة {peak:+.2f} · كسب {gain:+.2f} dB · '
          f'بعد {now:+.2f} LUFS / ذروة {now_tp:+.2f}')
    if now_tp > TP + 0.3:
        dst.unlink(missing_ok=True)
        print(f'رفض: الذروة {now_tp:+.2f} تتجاوز السقف {TP:+.1f}.'); return 1
    if abs(now - target) > 0.6 and gain < target - before - 0.05:
        print(f'ملاحظة: بقي {target - now:+.2f} وحدة دون الهدف لأن سقف '
              f'الذروة حدّ الكسب. مقبول: الذروة أهمّ من بلوغ الرقم.')
    print('سليم:', dst)
    return 0


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    tgt = TARGET
    for n, a in enumerate(sys.argv):
        if a == '--target': tgt = float(sys.argv[n + 1])
    if not args: print(__doc__); sys.exit(2)
    sys.exit(main(args[0], args[1] if len(args) > 1 else None, tgt))
