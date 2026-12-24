#!/usr/bin/env python3
"""يعيد بناء فيديو بالراوي المثبّت حالياً: فحص لغوي، ثم توليد، ثم مزامنة، ثم تصيير، ثم فحص آلي.

لا يعتمد شيئاً ولا يرفع شيئاً — المشاهدة بالعين تبقى على المدير بعده.
يتوقف عند أول رفض لغوي، فلا يُنفَق رصيد صوت على نصّ معطوب.

    python3 rebuild.py VIDEO TAKE CUT
"""
import json, pathlib, subprocess, sys

from project import P
from remotion_build import CHROME
ROOT = pathlib.Path(__file__).parent

def run(cmd, **kw):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=ROOT, **kw)
    return r.returncode, r.stdout, r.stderr

def main(video, take, cut):
    base = ROOT / '.studio-local/projects' / P / 'videos' / video / 'edit'

    # ١ · الفحص اللغوي أولاً: لا رصيد على نصّ معطوب
    code, out, _ = run(f'python3 lint_copy.py {P} {video}')
    if code == 1:
        print(out); print('توقف: الفحص اللغوي رفض أسطراً. أصلحها قبل التوليد.'); return 1
    print('الفحص اللغوي: نظيف')

    # ١أ٢ · **غرض الفيديو** — يُفحص قبل الرصيد. الانحراف لا يظهر في الجملة
    # بل في السكربت كلّه: ثلاثة فيديوهات متتالية خرجت بلا ذكرٍ للمنتج أصلاً،
    # وأوقفها المالك لا الفحوص (٢٠٢٦-١٢-٢١).
    code, out, _ = run(f'python3 check_purpose.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: مادةٌ عامة لا تسويقٌ للمشروع.'); return 1

    # ١ب · تداخل اللقطات: مشهدان من الصفحة نفسها بنافذة واحدة يبدوان عالقين.
    # يُشغَّل قبل الرصيد لأنه لا يكلّف شيئاً، ويمنع تصييراً يُرمى بعد المشاهدة.
    code, out, _ = run(f'python3 check_shots.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: مشهدان يعرضان الكادر نفسه. غيّر لقطة أحدهما.'); return 1

    # ١ب٢ · تسرّب العربية إلى نسخة إنجليزية — يُرفض قبل الرصيد
    if video.endswith('-en'):
        code, out, _ = run(f'python3 check_lang.py {P} {video}')
        print(out.rstrip())
        if code == 1:
            print('توقف: نصوص عربية في نسخة إنجليزية. ترجمها قبل التوليد.'); return 1

    # ١ج · تكرار الشكل — يُرفض قبل الرصيد، لا بعد التسليم
    code, out, _ = run(f'python3 check_form.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: الشكل مكرّر أو غير مسمّى. غيّر المحرّك أو السطح.'); return 1

    # ١د · التسمية التي كُتبت لسطر تغيّر بعدها
    code, out, _ = run(f'python3 stamp_captions.py {P} {video} --check')
    if code == 1:
        print(out.rstrip()); print('توقف: راجع التسميات أو أعد ختمها.'); return 1

    # ٢ · التوليد
    code, out, err = run(f'python3 v3.py {P} speak {video} {take} --send-approved')
    if code: print('فشل التوليد:', err[-400:]); return 1
    gen = json.loads(out)
    if 'characters' in gen:
        print(f"التوليد: {gen['characters']} حرفاً · {gen['credits']} رصيداً · {gen['seconds']:.2f} ث")
    else:
        # النصّ لم يتغيّر فأُعيد استعمال التسجيل المحفوظ — لا رصيد يُنفَق مرتين
        print(f"التوليد: أُعيد استعمال تسجيل محفوظ · {gen.get('seconds', 0):.2f} ث")

    # ٣ · مزامنة المدد من التوقيت المقاس، لا من التقدير
    t = json.loads((base / take / 'timings.json').read_text())
    c = json.loads((base / 'creative.json').read_text(encoding='utf-8'))
    cues, dur, TAIL = t['cues'], t['duration'], 1.0
    if len(cues) != len(c['scenes']):
        print(f"توقف: {len(cues)} مقطعاً صوتياً مقابل {len(c['scenes'])} مشهداً."); return 1
    for i, s in enumerate(c['scenes']):
        nxt = cues[i+1]['startSec'] if i+1 < len(cues) else dur + TAIL
        s['hold'] = round(nxt - cues[i]['startSec'], 2)
    words = sum(len(s['line'].split()) for s in c['scenes'])
    c['wpm'] = round(words / dur * 60)
    (base / 'creative.json').write_text(json.dumps(c, ensure_ascii=False, indent=2), encoding='utf-8')
    total = round(sum(s['hold'] for s in c['scenes']), 2)
    print(f"المزامنة: {total} ث · معدّل الإلقاء المقاس {c['wpm']}")
    over = [i+1 for i, s in enumerate(c['scenes']) if s['hold'] > 5]
    if over: print(f"تنبيه: المشاهد {over} تتجاوز خمس ثوانٍ")
    if not (17 <= total <= 28): print(f"تنبيه: {total} ث خارج نافذة ١٧–٢٨")

    # ٤ · التصيير
    code, out, err = run(f'python3 v3.py {P} plan {video} {cut} --full --take {take}')
    if code: print('فشل التخطيط:', err[-400:]); return 1
    code, out, err = run(f'STUDIO_CHROME={CHROME} python3 v3.py {P} render {cut}')
    if code: print('فشل التصيير:', err[-400:]); return 1
    print('التصيير: تم')

    # ٥ · الفحص الآلي — لا يغني عن المشاهدة
    exp = ROOT / '.studio-local/projects' / P / 'videos' / video / 'export'
    code, out, err = run(
        f'python3 review_av.py {exp}/{cut}.mp4 --srt {exp}/{cut}.srt '
        f'--expect-seconds {total} --contact {exp}/{cut}-sheet.jpg --transcribe '
        f'--script {base}/creative.json')
    if code: print('فشل الفحص:', err[-400:]); return 1
    d = json.loads(out)
    print(f"التزامن {d['sync']['verdict']} · الحركة {d['motion']['spread']} · "
          f"التطابق {d['spoken'].get('coverage', 'غير متاح')} · الجهارة {d['loudness']['meanDb']}")
    print(f"الحكم الآلي: {d['verdict']}  |  الأعلام: {d['flags']}")
    print(f"\nورقة التواصل: {exp}/{cut}-sheet.jpg")
    print('** الفحص الآلي لا يعني الصلاحية. شاهد الإطارات. **')
    run(f'python3 stamp_captions.py {P} {video}')
    return 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) != 4: print(__doc__); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
