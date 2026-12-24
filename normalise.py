#!/usr/bin/env python3
"""يوحّد جهارة الصوت على هدف واحد، بكسب ثابت أو بحادّ ذروة عند الإذن.

السبب مقاس لا مفترض: قياس تصديرين مسلَّمين ٢٠٢٦-١٢-١٩ أعطى ‎-17.13 و‎-17.30
LUFS، أي نحو ٣ وحدات تحت ‎-14 المتداول مرجعاً للهاتف. ولا منصّة من منصّاتنا
تنشر رقماً رسمياً، فالرقم **مرجع عمل** اخترناه لتوحيد كل القنوات على جهارة
واحدة، لا معيار منشور — وهذا مسجَّل صراحةً حتى لا يُنقل كأنه قاعدة منصّة.

ومرّتان لا مرّة: المرّة الواحدة تشغّل ضاغطاً ديناميكياً يغيّر نَفَس الراوي.
بالقيم المقاسة و`linear=true` يصير التصحيح إزاحةً ثابتة. وإن ارتدّ ffmpeg إلى
`dynamic` رغم ذلك فالأداة **ترفض** وتُبقي الملف الأصلي، لأن ضغط الصوت قرار
سمعي لا يُتخذ بصمت.

**حادّ الذروة بإذن المالك ٢٠٢٦-١٢-١٩ («طبّق الحادّ»).** قبل تطبيقه قيس أثره على
`sla-zero-22`: الكسب اللازم ‎+2.92 dB، وبعده **٠٫٥٥٪ فقط من العيّنات** تتجاوز
السقف، وأقصى تجاوز ‎+3.49 dB، و**أطول نوبة متصلة ٠٫٥ مللي ثانية** في ٧٥٧ نوبة
قصيرة. أي أن الحادّ يمسّ انفجارات الحروف لا نَفَس الراوي. ومع ذلك يُقاس
`LRA` قبل وبعد، ويُرفض الناتج إن انكمش المدى أكثر من ١٫٥ وحدة.

**والخفوت يُسوّى قبل الكسب** (٢٠٢٦-١٢-٢٢، even.py): كسب واحد على الملف كله لا يصلح
راوياً يبدأ بقوّته وينهي أهدأ بستّة ديسيبل. فيُعاكَس الخطّ البطيء أولاً، ثم يُحسب
الكسب. وفيلم لا خفوت فيه يمرّ كما كان حرفاً بحرف، و`--as-is` توقف التسوية.

    python3 normalise.py IN.mp4 [OUT.mp4] [--target -14] [--limiter] [--as-is]
"""
import json, pathlib, re, subprocess, sys, tempfile
import even

TARGET, TP, LRA = -14.0, -1.0, 11.0

# **تعليق مقيس ٢٠٢٦-١٢-٢١ (فيديو ٥٤ الإنجليزي):** خرج التوليد عند ‎-26.7 LUFS
# بذروة ‎-6.6، أي فارقُ قمّةٍ عشرون وحدة — فالكسب إلى ‎-15 يحتاج حدّاً يقصّ
# ستّ وحدات من القمم، فيرفضه حارس المدى بحقّ. والعلاج ليس تعطيل الحارس بل
# **ضغطٌ لطيف قبله**، يُطبَّق صراحةً ويُسجَّل في الإيصال:
#   ffmpeg -i IN.mp4 -c:v copy -af \
#     "acompressor=threshold=-26dB:ratio=2.2:attack=12:release=180:makeup=4" \
#     -c:a aac -b:a 192k OUT.mp4
# ثم يُشغَّل هذا الملف على `normalise.py --limiter` فيمرّ. قيس على ٥٤-en:
# قبل ‎-26.7/مدى غير قابل، وبعد الضغط ‎-18.9/مدى ٤٫٠، وبعد التسوية ‎-15.17.
# ولا يُستعمل إلا حين يرفض الحارس، ويُذكر في حدود التسليم.


def probe(path, target):
    # ‎`-vn`: القياس للصوت وحده. بدونها كان ffmpeg يفكّ كل إطارات الصورة في كل
    # قياس، ثلاث مرّات لكل فيديو: ١٨ ثانية بدل أقل من ثانية (٢٠٢٦-١٢-٢٢).
    r = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-vn', '-af',
                        f'loudnorm=I={target}:TP={TP}:LRA={LRA}:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'\{[^{}]*\}', r.stderr, re.S)
    if not m:
        raise SystemExit('تعذّر قياس الجهارة: ' + r.stderr[-300:])
    return json.loads(m.group(0))


def feed(src, sound):
    """مدخلات ffmpeg: الفيلم نفسه، أو صورته مع صوته المسوّى."""
    return ['-i', str(src)] if sound == src else ['-i', str(src), '-i', str(sound), '-map', '0:v?', '-map', '1:a']


def limited(src, dst, target, a, head=0.5, sound=None):
    """كسب كامل إلى الهدف، ثم حادّ ذروة يمسّ القمم وحدها، ثم تصحيح واحد.

    ثلاث حقائق مقاسة ٢٠٢٦-١٢-١٩ شكّلت هذه الدالة:
      • `alimiter` يحدّ **ذروة العيّنة** لا الذروة الحقيقية، فالقمم بين
        العيّنات تتجاوزها: حدٌّ عند ‎-1.0 أخرج ذروة حقيقية ‎-0.70. لذلك يُخفَض
        الحدّ نصف ديسيبل تحت السقف المطلوب.
      • غلاف الاسترخاء يبتلع جزءاً من الكسب: ٧٥٧ نوبة × ٣٠ م.ث تعني أن الملف
        كلّه تحت خفضٍ ما. استرخاء ٥ م.ث أعاد ‎-14.87 بدل ‎-15.14.
      • يبقى نقص نحو ٠٫٩ وحدة، فيُقاس ويُعوَّض بتمريرة تصحيح واحدة من المصدر
        نفسه — لا بتكرار الحدّ على ملف محدود مرّة.
    """
    ceil = 10 ** ((TP - head) / 20)
    base = target - float(a['input_i'])
    gain = base
    for attempt in (1, 2):
        flt = (f'volume={gain:.2f}dB,'
               f'alimiter=limit={ceil:.4f}:level=disabled:attack=0.5:release=5')
        r = subprocess.run(['ffmpeg', '-y', '-nostats', *feed(src, sound or src), '-c:v', 'copy',
                            '-af', flt, '-c:a', 'aac', '-b:a', '192k', str(dst)],
                           capture_output=True, text=True)
        if r.returncode:
            print('فشل الحادّ:', r.stderr[-300:]); return None, None
        got = float(probe(dst, target)['input_i'])
        short = target - got
        if attempt == 2 or abs(short) <= 0.3:
            return gain, got
        gain += short
    return gain, got


def main(src, dst=None, target=TARGET, limiter=False, level=True):
    """الخفوت أولاً إن وُجد، ثم الجهارة."""
    src = pathlib.Path(src)
    with tempfile.TemporaryDirectory() as box:
        sound = src
        if level:
            flat = pathlib.Path(box) / 'even.wav'
            try:
                was, now = even.even(src, flat)
            except (ImportError, ValueError, OSError, StopIteration, subprocess.SubprocessError) as exc:
                was, now = None, None
                print(f'تنبيه: لم يُقَس الخفوت ({type(exc).__name__}: {str(exc)[:120]})')
            if now is not None:
                sound = flat
                print('خفوت مُسوّى: ' + even.say(was, now))
        return loud(src, dst, target, limiter, sound)


def loud(src, dst, target, limiter, sound):
    """كسب ثابت محسوب، لا `loudnorm` في المرّة الثانية.

    جُرّب `linear=true` مرّتين (بسقف ‎-1.5 ثم ‎-1.0 dBTP) فارتدّ ffmpeg إلى
    `dynamic` في الحالتين، أي شغّل ضاغطاً يغيّر نَفَس الراوي. فالطريق الصادق
    أن نحسب الكسب بأنفسنا ونطبّقه بـ`volume`: إزاحة واحدة على الملف كله،
    خطّية بالبناء لا بالوعد، ويحدّها سقف الذروة الحقيقية فلا تقصّ قمّة.
    """
    dst = pathlib.Path(dst) if dst else src.with_name(src.stem + '-lufs.mp4')
    a = probe(sound, target)
    before, peak, lra = float(a['input_i']), float(a['input_tp']), float(a['input_lra'])
    if limiter:
        gain, _ = limited(src, dst, target, a, sound=sound)
        if gain is None: return 1
        b = probe(dst, target)
        now, now_tp, now_lra = float(b['input_i']), float(b['input_tp']), float(b['input_lra'])
        print(f'قبل {before:+.2f} LUFS / ذروة {peak:+.2f} / مدى {lra:.2f} · '
              f'كسب {gain:+.2f} dB وحادّ عند {TP:+.1f} · '
              f'بعد {now:+.2f} LUFS / ذروة {now_tp:+.2f} / مدى {now_lra:.2f}')
        if lra - now_lra > 1.5:
            dst.unlink(missing_ok=True)
            print(f'رفض: المدى انكمش {lra - now_lra:.2f} وحدة — الحادّ ضغط الأداء '
                  'لا القمم. الملف الأصلي باقٍ.'); return 1
        if now_tp > TP + 0.3:
            # كسب كبير جداً لا يحمله الحادّ: ‎+9.51 dB أخرج ذروة ‎+0.08 dBTP.
            # الصواب النزول بالهدف بقدر التجاوز لا رفض الملف — جهارةٌ أقلّ
            # خيرٌ من قصٍّ فوق الصفر.
            # الكسب الكبير يجعل الحادّ يقصّ باستمرار فتتولّد قمم بين العيّنات.
            # الرافعة الصحيحة **هامش الحادّ** لا هدف الجهارة: يُوسَّع حتى
            # تنزل الذروة الحقيقية تحت السقف، ولو نزلت الجهارة معها.
            head = 0.5
            for _ in range(3):
                head += (now_tp - TP) + 0.4
                print(f'الذروة {now_tp:+.2f} فوق السقف — يُوسَّع هامش الحادّ إلى {head:.2f}')
                gain2, _ = limited(src, dst, target, a, head, sound)
                if gain2 is None: return 1
                c = probe(dst, target)
                now, now_tp, now_lra = (float(c['input_i']), float(c['input_tp']),
                                        float(c['input_lra']))
                print(f'  بعده: {now:+.2f} LUFS / ذروة {now_tp:+.2f} / مدى {now_lra:.2f}')
                if now_tp <= TP + 0.3: break
            if now_tp > TP + 0.3:
                dst.unlink(missing_ok=True)
                print(f'رفض: الذروة {now_tp:+.2f} ما زالت فوق السقف.'); return 1
            if lra - now_lra > 1.5:
                dst.unlink(missing_ok=True)
                print('رفض: المدى انكمش أكثر من الحدّ.'); return 1
            print('سليم (دون الهدف بقدر ما سمحت الذروة):', dst); return 0
        if abs(now - target) > 0.6:
            dst.unlink(missing_ok=True)
            print(f'رفض: الناتج {now:+.2f} بعيد عن الهدف.'); return 1
        print('سليم:', dst); return 0
    gain = min(target - before, TP - peak)
    if gain <= 0 and sound != src:
        gain = 0.0                                  # الصوت المسوّى يُكتب ولو لم يبقَ كسب
    elif gain <= 0:
        if before < target - 1.0:
            print(f'محدود بالذروة: {before:+.2f} LUFS أهدأ من الهدف {target:+.1f} '
                  f'بـ{target - before:.2f} وحدة، لكن الذروة {peak:+.2f} dBTP تلامس '
                  f'السقف {TP:+.1f} فلا مجال لكسب ثابت. رفعُه يحتاج حادّ ذروة '
                  '(limiter) وهو قرار سمعي — لم يُطبَّق، والملف باقٍ كما هو.')
        else:
            print(f'لا حاجة: {before:+.2f} LUFS وذروة {peak:+.2f} dBTP')
        return 0
    r = subprocess.run(['ffmpeg', '-y', '-nostats', *feed(src, sound), '-c:v', 'copy',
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
    from tools import runs; runs.start(__file__)
    # قيمة `--target` سالبة دائماً، و«لا يبدأ بـ--» كانت تُمرّرها ملفَ خَرْج:
    # `--target -15` جعل الاسم «-15» فانهار ffmpeg على خيار مجهول (٢٠٢٦-١٢-٢١).
    raw, args, skip = sys.argv[1:], [], False
    for n, a in enumerate(raw):
        if skip:
            skip = False; continue
        if a == '--target':
            skip = True; continue
        if a.startswith('--'):
            continue
        args.append(a)
    tgt = TARGET
    for n, a in enumerate(sys.argv):
        if a == '--target': tgt = float(sys.argv[n + 1])
    if not args: print(__doc__); sys.exit(2)
    sys.exit(main(args[0], args[1] if len(args) > 1 else None, tgt,
                  '--limiter' in sys.argv, '--as-is' not in sys.argv))
