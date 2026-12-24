#!/usr/bin/env python3
"""يبني فيديو Manim من أوله إلى آخره: فحص، فتوليد، فتوقيت، فتصيير، فمزج، ففحوص.

بُني بعد أن نُفِّذت الخطوات **يدوياً مرتين** في اليوم نفسه (`drafts-ceiling-20`
بنسختيه)، وفي كل مرة كان نسيان خطوة ممكناً بلا إشارة: نسيان تمرير الصمت بين
المقاطع أخرج فيديو أقصر من صوته بثانية، ونسيان `motion_trace` كان سيمرّر
فيديو بـ٧٤٪ سكون.

    python3 manim_build.py VIDEO TAKE CUT SceneClass

لا يرفع ولا يعتمد. المشاهدة بالعين تبقى على المدير بعده، وهي شرط التسليم.
"""
import json, pathlib, subprocess, sys

from project import P
ROOT = pathlib.Path(__file__).parent
MANIM = ROOT / '.venv-manim/bin/manim'


def run(cmd, cwd=None):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd or ROOT)
    return r.returncode, r.stdout, r.stderr


def main(video, take, cut, scene_class):
    V = ROOT / '.studio-local/projects' / P / 'videos' / video
    M, E = V / 'manim', V / 'export'
    if not (M / 'scene.py').is_file():
        print('لا مشهد:', M / 'scene.py'); return 1

    # ١ · الفحص اللغوي أولاً — لا رصيد على نصّ معطوب
    code, out, _ = run(f'python3 lint_copy.py {P} {video}')
    if code == 1:
        print(out); print('توقف: الفحص اللغوي رفض أسطراً.'); return 1
    print('الفحص اللغوي: نظيف')

    # ٢ · تداخل اللقطات — يُشغَّل قبل الرصيد لأنه مجاني
    code, out, _ = run(f'python3 check_shots.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: مشهدان يعرضان الكادر نفسه.'); return 1

    # ١ب · **غرض الفيديو** — يُفحص قبل الرصيد لأن الانحراف لا يظهر في الجملة
    # بل في السكربت كلّه: ثلاثة فيديوهات متتالية خرجت بلا ذكرٍ للمنتج أصلاً،
    # وأوقفها المالك لا الفحوص (٢٠٢٦-١٢-٢١).
    code, out, _ = run(f'python3 check_purpose.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: مادةٌ عامة لا تسويقٌ للمشروع.'); return 1

    # ١ج · تكرار الشكل — يُرفض قبل الرصيد، لا بعد التسليم
    code, out, _ = run(f'python3 check_form.py {P} {video}')
    print(out.rstrip())
    if code == 1:
        print('توقف: الشكل مكرّر أو غير مسمّى. غيّر المحرّك أو السطح.'); return 1

    # ١د · التسمية التي كُتبت لسطر تغيّر بعدها
    code, out, _ = run(f'python3 stamp_captions.py {P} {video} --check')
    if code == 1:
        print(out.rstrip()); print('توقف: راجع التسميات أو أعد ختمها.'); return 1

    # ٣ · التوليد
    code, out, err = run(f'python3 v3.py {P} speak {video} {take} --send-approved')
    if code: print('فشل التوليد:', err[-400:]); return 1
    gen = json.loads(out)
    print(f"التوليد: {gen.get('characters','—')} حرفاً · {gen.get('seconds',0):.2f} ث")

    # ٤ · التوقيت — **شاملاً الصمت بين المقاطع**، وإلا قصر الفيديو عن صوته
    t = json.loads((V / 'edit' / take / 'timings.json').read_text(encoding='utf-8'))
    cues = [{'start': c['startSec'], 'end': c['endSec'], 'text': c['text']} for c in t['cues']]
    cues[-1]['end'] = max(cues[-1]['end'], t['duration'])
    spec = json.loads((V / 'edit/creative.json').read_text(encoding='utf-8'))
    if len(cues) != len(spec['scenes']):
        print(f"توقف: {len(cues)} مقطعاً مقابل {len(spec['scenes'])} مشهداً."); return 1
    (M / 'timings.json').write_text(json.dumps(cues, ensure_ascii=False, indent=1), encoding='utf-8')
    (M / 'captions.json').write_text(
        json.dumps([s['caption'] for s in spec['scenes']], ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"التوقيت: {len(cues)} مشهداً · {t['duration']:.2f} ث")

    # ٥ · التصيير
    code, out, err = run(f'{MANIM} -qm -o {cut} scene.py {scene_class}', cwd=M)
    if code: print('فشل التصيير:', err[-500:]); return 1
    silent = M / 'media/videos/scene/1920p60' / f'{cut}.mp4'
    if not silent.is_file(): print('لا مخرَج:', silent); return 1

    # ٦ · المزج
    E.mkdir(exist_ok=True)
    final = E / f'{cut}.mp4'
    if final.exists(): print('المخرَج موجود — اختر اسماً جديداً:', final); return 1
    code, _, err = run(f'ffmpeg -v error -i "{silent}" -i "{V}/edit/{take}/voice.mp3" '
                       f'-c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "{final}"')
    if code: print('فشل المزج:', err[-300:]); return 1

    # ٧ · الفحوص الآلية — ولا واحد منها يغني عن المشاهدة
    code, out, _ = run(f'python3 check_frames.py "{final}"')
    d = json.loads(out); lowest = max(x['lowest'] for x in d['frames'])
    blank = [x['at'] for x in d['frames'] if x['spread'] < 2]
    print(f"الحدّ السفلي: أدنى {lowest} · الحدّ {d['limit']} · "
          f"{'سليم' if lowest <= d['limit'] else 'خرق'} · فارغ {blank or 'لا'}")
    code, out, _ = run(f'python3 motion_trace.py "{final}"')
    m = json.loads(out)
    print(f"الحركة: سكون {m.get('stillShare')} · جمود {len(m.get('deadStretches', []))} فترة")
    bad = lowest > d['limit'] or blank or (m.get('stillShare') or 0) > .25
    if not bad:
        run(f'python3 stamp_captions.py {P} {video}')
    print(f"\nالمخرَج: {final}")
    print('** الفحص الآلي لا يعني الصلاحية. شاهد الإطارات قبل التسليم. **')
    return 1 if bad else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) != 5: print(__doc__); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
