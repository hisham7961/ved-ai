#!/usr/bin/env python3
"""يبني فيديو «لوحة الإثبات» على Remotion من أوله إلى آخره.

    python3 proof_build.py VIDEO TAKE CUT

توأمُ `manim_build.py` بالخطوات نفسها وبالترتيب نفسه — فحصٌ لغوي، فتكرارُ شكل،
فختمُ تسميات، فتوليد، فتوقيت، فتصيير، فمزج، ففحوص — ويختلف في المصيِّر وحده:
`motion/proof.mjs` بدل Manim، والمشاهد يأتي من `creative.json` في حقل
`proofBeats` لا من ملفّ مشهد بايثون.

بُني لأن المحرّك تكرّر أربع دورات متتالية (٣٨–٤١ كلها Manim)، وكسرُه بتركيبٍ
جديد بلا سقالةٍ مؤتمتة يعني إعادةَ الخطوات يدوياً وفقدانَ فحصٍ منها بلا إشارة.

لا يرفع ولا يعتمد. المشاهدة بالعين تبقى شرط التسليم بعده.
"""
import json, os, pathlib, subprocess, sys

P = 'lynomia-chat'
ROOT = pathlib.Path(__file__).parent
CHROME = os.environ.get('STUDIO_CHROME', '/opt/pw-browsers/chromium')


def run(cmd, cwd=None):
    env = dict(os.environ, STUDIO_CHROME=CHROME)
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True,
                       cwd=cwd or ROOT, env=env)
    return r.returncode, r.stdout, r.stderr


def main(video, take, cut):
    V = ROOT / '.studio-local/projects' / P / 'videos' / video
    E = V / 'export'
    spec_path = V / 'edit/creative.json'
    if not spec_path.is_file():
        print('لا سكربت:', spec_path); return 1
    spec = json.loads(spec_path.read_text(encoding='utf-8'))
    if 'proofBeats' not in spec:
        print('توقف: لا حقل proofBeats في السكربت.'); return 1
    if len(spec['proofBeats']) != len(spec['scenes']):
        print('توقف: عدد المشاهد المرسومة لا يطابق عدد الأسطر المنطوقة.'); return 1

    for label, cmd, fatal in [
        ('الفحص اللغوي', f'python3 lint_copy.py {P} {video}', True),
        ('تكرار الشكل', f'python3 check_form.py {P} {video}', True),
        ('ختم التسميات', f'python3 stamp_captions.py {P} {video} --check', True),
    ]:
        code, out, _ = run(cmd)
        if code == 1:
            print(out.rstrip()); print(f'توقف: {label} رفض.'); return 1
        print(f'{label}: نظيف')

    code, out, err = run(f'python3 v3.py {P} speak {video} {take} --send-approved')
    if code:
        print('فشل التوليد:', (err or out)[-400:]); return 1
    gen = json.loads(out)
    print(f"التوليد: {gen.get('characters','—')} حرفاً · {gen.get('seconds',0):.2f} ث")

    t = json.loads((V / 'edit' / take / 'timings.json').read_text(encoding='utf-8'))
    cues = [{'start': c['startSec'], 'end': c['endSec']} for c in t['cues']]
    if len(cues) != len(spec['scenes']):
        print(f"توقف: {len(cues)} مقطعاً مقابل {len(spec['scenes'])} مشهداً."); return 1
    cues[-1]['end'] = max(cues[-1]['end'], t['duration'])
    fps = 60
    plan = {
        'fps': fps,
        # الإطارات من **مدّة الصوت كاملةً** لا من آخر مقطع: الصمت بعد آخر كلمة
        # جزءٌ من الصوت، وإسقاطه يقصّر الفيديو عن صوته.
        'frames': int(round(t['duration'] * fps)),
        'lang': 'en' if video.endswith('-en') else 'ar',
        'cues': cues,
        'captions': [s['caption'] for s in spec['scenes']],
        'beats': spec['proofBeats'],
    }
    plan_path = V / 'proof-plan.json'
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"التوقيت: {len(cues)} مشهداً · {t['duration']:.2f} ث · {plan['frames']} إطاراً")

    E.mkdir(exist_ok=True)
    silent = E / f'{cut}-silent.mp4'
    final = E / f'{cut}.mp4'
    if final.exists():
        print('المخرَج موجود — اختر اسماً جديداً:', final); return 1
    code, out, err = run(f'node motion/proof.mjs "{plan_path}" "{silent}"')
    if code:
        print('فشل التصيير:', (err or out)[-600:]); return 1

    code, _, err = run(f'ffmpeg -v error -i "{silent}" -i "{V}/edit/{take}/voice.mp3" '
                       f'-c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "{final}"')
    if code:
        print('فشل المزج:', err[-300:]); return 1

    code, out, _ = run(f'python3 check_frames.py "{final}"')
    d = json.loads(out)
    lowest = max(x['lowest'] for x in d['frames'])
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
    if len(sys.argv) != 4:
        print(__doc__); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
