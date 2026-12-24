#!/usr/bin/env python3
"""يبني فيديو Remotion من أوله إلى آخره، بأيّ من تركيبَيه.

    python3 remotion_build.py VIDEO TAKE CUT
    python3 remotion_build.py VIDEO TAKE wide-01 --wide     نسخة يوتيوب 16:9 من الفيلم نفسه بصوته نفسه (docs/Wide.md)

يختار التركيب من السكربت نفسه: `proofBeats` تعني «لوحة الإثبات»، و`paperBeats`
تعني «إبراز سطر من وثيقة». وُلد باسم `proof_build.py` لتركيب واحد، ثم عُمّم
٢٠٢٦-١٢-٢١ حين احتاج الفيديو ٤٣ المسارَ نفسه بورقةٍ بدل اللوحة: نسخُ الملفّ
توأماً كان سيضاعف كل فحصٍ فيه وكل إصلاحٍ لاحق.

توأمُ `manim_build.py` بالخطوات نفسها وبالترتيب نفسه — فحصٌ لغوي، فتكرارُ شكل،
فختمُ تسميات، فتوليد، فتوقيت، فتصيير، فمزج، ففحوص — ويختلف في المصيِّر وحده:
`motion/proof.mjs` بدل Manim، والمشاهد يأتي من `creative.json` في حقل
`proofBeats` لا من ملفّ مشهد بايثون.

بُني لأن المحرّك تكرّر أربع دورات متتالية (٣٨–٤١ كلها Manim)، وكسرُه بتركيبٍ
جديد بلا سقالةٍ مؤتمتة يعني إعادةَ الخطوات يدوياً وفقدانَ فحصٍ منها بلا إشارة.

لا يرفع ولا يعتمد. المشاهدة بالعين تبقى شرط التسليم بعده.
"""
import base64, json, os, pathlib, subprocess, sys, re

from brand_names import GLUE, glue, names
from brand_names import brand
from project import P
ROOT = pathlib.Path(__file__).parent
SIGN = 2.0   # ثواني بطاقة الختام بعد آخر كلمة: الشعار كبيراً والرابط والفعل المطلوب
WIDE_SIGN = 7.0   # ختام العريض: عناصر شاشة يوتيوب الختامية لا تقصر عن ٥ ثوانٍ، وقبلها ثانية تُبنى فيها البطاقة
# الخفيف أولاً: الكامل كسر ٤٨ لقطة من ٧٥ بمقاس التسليم، والخفيف ولا واحدة وأسرع (المختبر ٢٠٢٦-١٢-٢٤)
CHROME = os.environ.get('STUDIO_CHROME') or next(iter(sorted(map(str, pathlib.Path('/opt/pw-browsers').glob('chromium_headless_shell*/*/chrome-headless-shell')), reverse=True)), '/opt/pw-browsers/chromium')


def run(cmd, cwd=None):
    env = dict(os.environ, STUDIO_CHROME=CHROME)
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True,
                       cwd=cwd or ROOT, env=env)
    return r.returncode, r.stdout, r.stderr


LINK = set('and or but with to for in on at from that so before after because if when where who'.split()
           + 'في من على مع إلى عند قبل بعد حتى إذا لما لمّا اللي يلّي بس عشان مشان لين بدل بلا'.split())


def split(words, ident=None, known=()):
    """أين تُقسم جملة طويلة على سطرين متتابعين: قرب المنتصف، ويُفضَّل ما قبل حرف ربط فلا تنفصل صفة عن موصوفها.
    ولا قسمة داخل اسم علامة: «لنوميا» في سطر و«شات» في الذي بعده ليسا اسماً."""
    size = lambda q: len(' '.join(x['w'] for x in q))
    seen = lambda q: shown(' '.join(x['w'] for x in q), ident or {})
    whole = glue(seen(words), known) + ' '

    def cost(k):
        w = re.sub('[\u064B-\u0650\u0652]', '', words[k]['w']).lower()
        link = w in LINK or (w[0] == 'و' and len(w) > 3)
        return abs(size(words[:k]) - size(words[k:])) - 18 * link + 999 * (whole[min(len(seen(words[:k])), len(whole) - 1)] == GLUE)
    return min(range(1, len(words)), key=cost)


def family(take, spec, cues, lang):
    """كلمات السطر بتوقيتها الحرفيّ، وجمل الشاشة، وهوية المشروع من حالته الخاصة."""
    raw = json.loads((take / 'raw-timing.json').read_text(encoding='utf-8'))
    ch, st, en = (raw[k] for k in ('characters', 'character_start_times_seconds',
                                   'character_end_times_seconds'))
    rows, i = [], 0
    for s in spec['scenes']:
        words, cur = [], None
        while i < len(ch) and ch[i].isspace():
            i += 1
        for want in s['line']:
            if ch[i] != want:
                sys.exit(f'توقف: توقيت الحروف لا يطابق السطر عند «{want}».')
            if want.isspace():
                cur = None
            elif cur is None:
                cur = {'w': want, 's': st[i], 'e': en[i]}; words.append(cur)
            else:
                cur['w'] += want; cur['e'] = en[i]
            i += 1
        rows.append(words)
    ident, known = json.loads((ROOT / 'studio-state' / P / 'family.json').read_text(encoding='utf-8')), names()
    phrases = []
    for words in rows:
        parts, cur = [], []
        for w in words:
            cur.append(w)
            if w['w'][-1] in '.؟?!،,':
                parts.append(cur); cur = []
        if cur:
            parts.append(cur)
        # جملة قصيرة تُضمّ لجارتها، وطويلة تُقسم، فلا يومض سطر ولا يفيض
        merged = []
        for p in parts:
            size = lambda q: len(' '.join(x['w'] for x in q))
            if merged and size(merged[-1]) + size(p) < 44 and merged[-1][-1]['w'][-1] in '،,':
                merged[-1] = merged[-1] + p
            else:
                merged.append(p)
        for p in merged:
            while len(' '.join(x['w'] for x in p)) > 60:
                half = split(p, ident, known)
                phrases.append(p[:half]); p = p[half:]
            phrases.append(p)
    out = [{'t': ' '.join(x['w'] for x in p).strip('.،,'), 's': p[0]['s'], 'e': p[-1]['e']} for p in phrases]
    for a, b in zip(out, out[1:]):
        a['e'] = b['s'] if b['s'] - a['e'] < .6 else a['e'] + .3
    out[-1]['e'] += 1
    # المكتوب غير المنطوق: الحركات تُرشد المحرّك ولا تُعرض، والاسم يُكتب كما يكتبه صاحبه، كتلةً واحدة
    for x in out:
        x['t'] = glue(shown(x['t'], ident), known)
    uri = lambda n, p=P: 'data:image/png;base64,' + base64.b64encode(
        (ROOT / '.studio-local/projects' / p / 'library' / n).read_bytes()).decode()
    # عرض الشعار إلى ارتفاعه من رأس ملف PNG نفسه، فلا يُمطّ في أي هيئة
    def shape(n, p=P):
        head = (ROOT / '.studio-local/projects' / p / 'library' / n).read_bytes()[16:24]
        w, h = int.from_bytes(head[:4], 'big'), int.from_bytes(head[4:], 'big')
        # أعرض ما يُرسم به الشعار وهو حادّ: بكسلاته على مقياس التصدير، فلا تكبّره بطاقة الختام فوق مقاسه
        return {'ratio': round(w / h, 4), 'wide': int(w * 1080 / int(os.environ.get('STUDIO_WIDTH') or 1440))}
    # صور المنتجات الحقيقية: familyPics في creative.json يسمّي ملفات PNG شفافة داخل .studio-local، والمشاهد تستدعيها بـ c.pic
    pics, ratios, store = {}, {}, (ROOT / '.studio-local').resolve()
    for k, n in (spec.get('familyPics') or {}).items():
        f = (store / n).resolve()
        if store not in f.parents or f.suffix != '.png' or not f.is_file():
            raise SystemExit(f'صورة منتج غير صالحة أو خارج .studio-local: {n}')
        b = f.read_bytes(); w, h = int.from_bytes(b[16:20], 'big'), int.from_bytes(b[20:24], 'big')
        pics[k], ratios[k] = 'data:image/png;base64,' + base64.b64encode(b).decode(), round(w / h, 4)
    # familyCta: دعوة هذا الفيلم على بطاقة الختام، هي فعل السطر الأخير نفسه فلا يسمع المشاهد أمراً ويقرأ غيره
    from theme import pick
    skin = pick(ident, spec, P, take.parent.parent.name, 'film')      # ثيم هذا الفيلم من تشكيلة المشروع
    dress = {'skin': skin, 'sign': SIGN, 'cta': spec.get('familyCta') or (ident.get('cta') or {}).get(lang, ''), 'app': (ident.get('app') or {}).get(lang, ''), **shape(ident['logo'])} if skin else {}
    # فيلم المنظومة: كل فصل يلبس لون منتجه وشعاره الرسمي ورابطه، والحافة تضيء لونه
    rail = [{'k': k, 'c': m['c']} for k, m in (ident.get('marks') or {}).items()]
    marks, band = {}, ident.get('band') or False
    if rail:
        band = {**band, 'rail': rail}
        for k, m in ident['marks'].items():
            o = json.loads((ROOT / 'studio-state' / m['project'] / 'family.json').read_text(encoding='utf-8'))
            marks[k] = {'palette': o['palette'], 'url': o['url'], 'logo': uri(o['logo'], m['project']), **shape(o['logo'], m['project']),
                        'logoOn': uri(o['logo'], m['project']),
                        'band': {'bg': '#FFFFFF', 'fg': '#0A2846', 'line': m['c'], 'rail': rail}}
    return {'words': [[{'w': shown(w['w'], ident), 's': w['s']} for w in r] for r in rows], 'phrases': out,
            'palette': ident['palette'], 'url': ident['url'], 'brand': ident['brand'][lang],
            'band': band, 'captions': [glue(shown(s['caption'], ident), known) for s in spec['scenes']],
            'logo': uri(ident['logo']), 'logoOn': uri(ident['logoOn']), **({'marks': marks} if marks else {}),
            **({'pics': pics, 'picRatio': ratios} if pics else {}), **dress}


def shown(text, ident):
    """النصّ كما يظهر على الشاشة: بلا حركات إلا الشدّة وتنوين الفتح، وبإملاء العلامة الرسمي."""
    text = re.sub('[\u064C-\u0650\u0652]', '', text)
    spell = ident.get('spell') or {}  # كلمة بكلمة: «طلبو» للصوت و«طلبه» للعين
    if spell:
        text = re.sub(r'[^\s،؟.,?!«»]+', lambda m: spell.get(m[0], m[0]), text)
    for said, written in (ident.get('show') or {}).items():
        text = text.replace(said, written)
    return text


def landscape(key, edit, cut):
    """لماذا لا تُبنى نسخة عريضة الآن؟ يُسأل قبل أي عمل، وفارغ يعني امضِ."""
    if key != 'familyBeats':
        return 'النسخة العريضة لأفلام العائلة وحدها (familyBeats).'
    if cut != 'plan' and not cut.startswith('wide'):
        return f'سمِّ النسخة العريضة باسم يبدأ بـ wide مثل wide-01، فلا يختلط «{cut}» بالنسخة العمودية.'
    from theme import load, pick      # النسخة العريضة بثيم فيلمها نفسه
    skin = pick(load(ROOT / 'studio-state' / P / 'family.json', {}), load(edit.parent / 'creative.json', {}), P, edit.parent.parent.name, 'film', lambda x: None) or 'بلا اسم'
    if not (ROOT / 'motion/src/family/skins' / f'{skin}_wide.ts').is_file():
        return f'لا هيئة عريضة للهيئة «{skin}» بعد. صمّمها أولاً في motion/src/family/skins/{skin}_wide.ts، أو أخرج الفيلم عمودياً.'
    gone = [n for n in ('voice.mp3', 'timings.json', 'raw-timing.json') if not (edit / n).is_file()]
    return f'النسخة العريضة تأخذ صوت الفيلم الموجود ولا تولّد صوتاً، وينقص {edit.name}: {"، ".join(gone)}.' if gone else ''


def main(video, take, cut, wide=False):
    V = ROOT / '.studio-local/projects' / P / 'videos' / video
    E = V / 'export'
    spec_path = V / 'edit/creative.json'
    if not spec_path.is_file():
        print('لا سكربت:', spec_path); return 1
    spec = json.loads(spec_path.read_text(encoding='utf-8'))
    kinds = [k for k in ('proofBeats', 'paperBeats', 'familyBeats') if k in spec]
    if len(kinds) != 1:
        print('توقف: السكربت يحتاج حقلاً واحداً، proofBeats أو paperBeats أو familyBeats.'); return 1
    key = kinds[0]
    runner = {'proofBeats': 'proof.mjs', 'paperBeats': 'paper.mjs', 'familyBeats': 'family.mjs'}[key]
    if len(spec[key]) != len(spec['scenes']):
        print('توقف: عدد المشاهد المرسومة لا يطابق عدد الأسطر المنطوقة.'); return 1
    if wide and (why := landscape(key, V / 'edit' / take, cut)):
        print('توقف:', why); return 1
    if not wide and cut.startswith('wide'):
        print(f'توقف: «{cut}» اسم نسخة عريضة، والأمر بلا --wide يصيّر عمودياً. أضف --wide أو سمِّها cut-01.'); return 1

    for label, cmd, fatal in [
        ('الفحص اللغوي', f'python3 lint_copy.py {P} {video}', True),
        ('تكرار الشكل', f'python3 check_form.py {P} {video}', True),
        ('غرض الفيديو', f'python3 check_purpose.py {P} {video}', True),
        ('ختم التسميات', f'python3 stamp_captions.py {P} {video} --check', True),
    ]:
        if wide and label == 'تكرار الشكل':
            continue   # الفيلم نفسه بإطار آخر، وشكله حُكم عليه حين بُني
        code, out, _ = run(cmd)
        if code == 1:
            print(out.rstrip()); print(f'توقف: {label} رفض.'); return 1
        print(f'{label}: نظيف')

    if wide:
        print(f'الصوت: {take} كما هو، بلا توليد')
    else:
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
        'beats': spec[key],
    }
    if key != 'familyBeats': plan['brand'] = brand(P, plan['lang'])      # لا يحمل فيلم اسم علامة غيره
    # ورقةُ الاقتباس تحمل عنواناً ومصدراً وتاريخ رصدٍ على مستوى الخطة،
    # وكل مقطعٍ يرثها ما لم يَنُصّ على غيرها — فنسبةُ قولٍ إلى غير قائله
    # تبدأ من مصدرٍ واحدٍ يُترك على حاله حين يتغيّر المقتطف.
    if key == 'paperBeats':
        meta = spec.get('paperMeta') or {}
        for f in ('title', 'source', 'seen'):
            if not meta.get(f):
                print(f'توقف: paperMeta ينقصه {f}.'); return 1
            plan[f] = meta[f]
    if key == 'familyBeats':
        plan.update(family(V / 'edit' / take, spec, cues, plan['lang']))
        if wide:
            plan.update(shape='wide', sign=WIDE_SIGN)
        plan['frames'] += int(round(plan.get('sign', 0) * fps))
    plan_path = V / ('family-wide-plan.json' if wide else f'{key[:-5]}-plan.json')
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding='utf-8')
    if wide:  # ما تقصّه حافة المسرح العريض وكان كاملاً في العمودي يوسّع نافذة مشهده وحده
        code, out, err = run(f'node motion/view.mjs "{plan_path}"')
        print(out.rstrip() or err[-300:])
        if code:
            print('توقف: تعذّر قياس نوافذ المشاهد العريضة.'); return 1
    print(f"التوقيت: {len(cues)} مشهداً · {t['duration']:.2f} ث · {plan['frames']} إطاراً")

    if cut == 'plan':
        print('خطة بلا تصيير:', plan_path); return 0
    E.mkdir(exist_ok=True)
    silent = E / f'{cut}-silent.mp4'
    final = E / f'{cut}.mp4'
    if final.exists():
        print('المخرَج موجود — اختر اسماً جديداً:', final); return 1
    # رسمة تلامس العنوان أو سطر الكلام تُصلَح قبل التصيير لا بعده: ثوانٍ هنا بدل دقائق ومراجعة
    if key == 'familyBeats' and os.environ.get('STUDIO_REACH') != 'off':
        code, out, err = run(f'node motion/reach.mjs "{plan_path}" 3')
        print(out.rstrip() or err[-300:])
        if code:
            print('توقف قبل التصيير: أبعد الرسمة عن الكلام، أو STUDIO_REACH=off إن شاهدت اللحظة ورضيت بها.'); return 1
    # كلمة مرسومة داخل المشهد لا تُقرأ كاملة ثانية واحدة: مقصوصة عند الحافة أو مغطّاة
    if key == 'familyBeats' and os.environ.get('STUDIO_WORDS') != 'off':
        code, out, err = run(f'node motion/words.mjs "{plan_path}"')
        print(out.rstrip()[-900:] or err[-300:])
        if code:
            print('توقف قبل التصيير: أظهر الكلمة كاملة في رسمتها، أو STUDIO_WORDS=off إن شاهدت اللحظة ورضيت بها.'); return 1
    # رمز QR مرسوم لا يفتحه الجوال: سيجرّبه المشاهد، ومنتجنا يصنع هذه الرموز
    if key == 'familyBeats' and os.environ.get('STUDIO_QR') != 'off':
        code, out, err = run(f'node motion/qr.mjs "{plan_path}"')
        print(out.rstrip()[-900:] or err[-300:])
        if code:
            print('توقف قبل التصيير: ارسم الرمز بـ qr() من kit.ts، أو STUDIO_QR=off إن كان زينة مقصودة وشاهدتها.'); return 1
    if plan.get('skin'):      # يُقيَّد عند بدء التصيير: فيلمان يُصيَّران معاً لا يأخذان ثيماً واحداً
        from theme import claim
        claim(P, video, plan['skin'], spec)
    code, out, err = run(f'node motion/{runner} "{plan_path}" "{silent}"')
    if code:
        print('فشل التصيير:', (err or out)[-600:]); return 1

    code, _, err = run(f'ffmpeg -v error -i "{silent}" -i "{V}/edit/{take}/voice.mp3" '
                       f'-af apad=whole_dur={plan["frames"] / fps:.3f} -c:v copy -c:a aac -b:a 192k -movflags +faststart "{final}"')
    if code:
        print('فشل المزج:', err[-300:]); return 1

    # الحدّ السفلي يحرس من أزرار الريلز. العريض بلا أزرار فوقه، فيُقاس مقروؤه من خطته وحدها
    code, out, _ = run(f'python3 check_frames.py "{final}"' + ' --guard 0' * wide)
    d = json.loads(out)
    lowest = max(x['lowest'] for x in d['frames'])
    blank = [x['at'] for x in d['frames'] if x['spread'] < 2]
    print(f"إطارات فارغة: {blank or 'لا'}" if wide else f"الحدّ السفلي: أدنى {lowest} · الحدّ {d['limit']} · "
          f"{'سليم' if lowest <= d['limit'] else 'خرق'} · فارغ {blank or 'لا'}")
    code, out, _ = run(f'python3 motion_trace.py "{final}"')
    m = json.loads(out)
    print(f"الحركة: سكون {m.get('stillShare')} · جمود {len(m.get('deadStretches', []))} فترة")
    low = lowest > d['limit']
    if (low or wide) and key == 'familyBeats':
        code, out, _ = run(f'node motion/safe.mjs "{plan_path}"')
        try:
            q = json.loads(out)
        except ValueError:
            print('تعذّر فحص المقروء: أعد `node motion/safe.mjs` على الخطة قبل التسليم.'); return 1
        low = not q['ok']
        print(f"المقروء: أدنى نصّ أو شعار {q['lowest']} · الحدّ {q['limit']} · {'سليم' if q['ok'] else 'خرق'} " + (f"· الهامش الجانبي {q['side']} · ركن مدة الفيديو في البداية {'فارغ' if q['corner'] else 'مشغول'}" if wide else '(ما تحته زخرفة أرضية)'))
    bad = low or blank or (m.get('stillShare') or 0) > .25
    if not bad:
        run(f'python3 stamp_captions.py {P} {video}')
    print(f"\nالمخرَج: {final}")
    print('** الفحص الآلي لا يعني الصلاحية. شاهد الإطارات قبل التسليم. **')
    return 1 if bad else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    args = [a for a in sys.argv[1:] if a != '--wide']
    if len(args) != 3:
        print(__doc__); sys.exit(2)
    sys.exit(main(*args, wide='--wide' in sys.argv))
