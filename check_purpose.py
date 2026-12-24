#!/usr/bin/env python3
"""يفحص **غرض** الفيديو لا صدقه: هل هو تسويقٌ للمشروع أم مادةٌ عامة؟

    python3 check_purpose.py PROJECT VIDEO
    python3 check_purpose.py PROJECT --all      # مسحٌ على كل ما أُنتج

وُلد من عطبٍ حقيقي: بين الفيديو ٣١ والفيديو ٤٣ انزاح الإنتاج من تسويق المنتج
إلى محتوىً عام، وثلاثةٌ متتالية خرجت **بلا ذكرٍ للمنتج أصلاً**، وأوقفها المالك
لا الفحوص (توجيه ٢٠٢٦-١٢-٢١). وكل فحوصنا قبله تفحص الجملة — حرف الجر، فخّ
النطق، الادعاء بلا دليل — ولا واحد منها يسأل: **لماذا هذا الفيديو موجود؟**

الشرط واحد وبسيط، فلا يُستبدل بالحكم البشري: يجب أن يَرد اسم المنتج في
المنطوق، **أو** تظهر لقطةٌ حقيقية منه في المشاهد. وغياب الاثنين معاً رفض.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
# «لَنوميا» خرجت من المحرّك «الـ نوميا» في الفيديو ٥٥ مرّتين متتاليتين،
# فاللام تُقرأ أداةَ تعريف. والحلّ كسرةٌ تحتها «لِنوميا»، لا ياءٌ بعدها (تصحيح المالك
# ٢٠٢٦-١٢-٢١). الإملاء القديم يُطابَق هنا لقراءة السجلات السابقة وحدها.
NAME = re.compile(r'لنوميا|لينوميا|Lynomia', re.I)
# **أمسكه الفحصُ نفسه يوم وُلد**: السكربت كتب «لَنوميا» بفتحة تمنع قراءة اللام
# لامَ جرّ، فلم يطابق النمط وأعلن الفيديو بلا ذكرٍ للمنتج. التشكيل يُسقَط قبل
# المطابقة، وإلا صار الحارسُ يُرفَض بالصواب.
_HARAKAT = re.compile(r'[\u064B-\u0652\u0640]')


def _bare(t):
    return _HARAKAT.sub('', t or '')
# اللقطة الحقيقية تُعرف من حقل `shot` في المشهد، أو من ذكر ملفّ لقطة في `visual`.
SHOT = re.compile(r'لقطة|shot|screenshot', re.I)


def name_of(project):
    """اسم علامة المشروع نفسه من هويته الخاصة، والمسافات اختيارية بين كلماته.

    مشاريعُ العائلة الجديدة ليس اسمها لنوميا، فكان الفاحص يرفض فيديو يسمّي منتجه.
    وبلا هوية مسجّلة يبقى الشرط الأصلي كما هو.
    """
    f = ROOT / 'studio-state' / (project or '') / 'family.json'
    if not project or not f.is_file():
        return NAME
    brand = json.loads(f.read_text(encoding='utf-8')).get('brand') or {}
    names = [re.escape(_bare(b).replace(' ', '')) for b in brand.values() if b]
    if any(NAME.search(b) for b in brand.values() if b):
        return NAME
    return re.compile('|'.join(names), re.I) if names else NAME


def shown(project):
    """الكتابة على الشاشة لِما يُنطق بإملاءٍ آخر: `family.json` ← `show`."""
    f = ROOT / 'studio-state' / (project or '') / 'family.json'
    if not project or not f.is_file():
        return {}
    return json.loads(f.read_text(encoding='utf-8')).get('show') or {}


def judge(spec, project=None):
    pat, show = name_of(project), shown(project)
    if pat is not NAME:
        _seen = lambda t: bool(pat.search(re.sub(r'\s+', '', _bare(t))))
    else:
        _seen = lambda t: bool(NAME.search(_bare(t)))
    spoken = ' '.join((s.get('line') or '') for s in spec.get('scenes', []))
    # المنطوقُ قد يُكتب بإملاءٍ يخدم اللسان («ديليفري»)، والاسمُ الرسمي غيره.
    for said, written in show.items():
        spoken += ' ' + spoken.replace(said, written)
    caps = ' '.join((s.get('caption') or '') + ' ' + (s.get('title') or '')
                    for s in spec.get('scenes', []))
    named = _seen(spoken)
    on_screen = _seen(caps)
    shots = sum(1 for s in spec.get('scenes', []) if s.get('shot'))
    if not shots:
        drawn = json.dumps(spec.get('proofBeats') or spec.get('paperBeats') or [],
                           ensure_ascii=False)
        on_screen = on_screen or _seen(drawn)
    return named, on_screen, shots


def first_named(spec, project=None):
    """أول مشهد يُنطق فيه اسم المنتج: (رقمه من واحد، عدد المشاهد)، وصفر إن لم يُنطق."""
    scenes = spec.get('scenes', [])
    for i, s in enumerate(scenes, 1):
        if judge({'scenes': [{'line': s.get('line')}]}, project)[0]:
            return i, len(scenes)
    return 0, len(scenes)


def late(spec, project=None):
    """المتوسط والطويل يسمّيان المنتج قبل منتصفهما. الاسم في السطر الأخير وحده كان يمرّ،
    فينصرف من يغادر مبكّراً ولا يعرف منتج مَن شاهد (اقتراح محرّر السكربت ٢٠٢٦-١٢-٢٢)."""
    at, n = first_named(spec, project)
    return n >= 10 and at > (n + 1) // 2


def one(project, video):
    p = ROOT / '.studio-local/projects' / project / 'videos' / video / 'edit/creative.json'
    if not p.is_file():
        print('لا سكربت:', p); return 2
    spec = json.loads(p.read_text(encoding='utf-8'))
    named, on_screen, shots = judge(spec, project)
    print(f'المنتج في المنطوق: {"نعم" if named else "لا"} · '
          f'على الشاشة: {"نعم" if on_screen else "لا"} · لقطات حقيقية: {shots}')
    if late(spec, project):
        print('[إنذار] أول ذكر منطوق للمنتج في المشهد %d من %d. قدّمه إلى النصف الأول.'
              % first_named(spec, project))
    if named or on_screen or shots:
        print('النتيجة: 0 رفض')
        return 0
    print('[رفض] الفيديو لا يذكر المنتج ولا يُريه. هذه مادةٌ عامة لا تسويقٌ '
          'للمشروع (توجيه المالك ٢٠٢٦-١٢-٢١). اربط الوجع بالمنتج نفسه، '
          'أو لا تُنتج الفيديو.')
    print('النتيجة: 1 رفض')
    return 1


def scan(project):
    base = ROOT / '.studio-local/projects' / project / 'videos'
    bad = []
    rows = []
    for d in sorted(base.iterdir()):
        p = d / 'edit/creative.json'
        if not p.is_file() or d.name.endswith('-en'):
            continue
        spec = json.loads(p.read_text(encoding='utf-8'))
        named, on_screen, shots = judge(spec, project)
        ok = named or on_screen or shots
        rows.append((d.name, named, on_screen, shots, ok))
        if not ok:
            bad.append(d.name)
    for n, a, b, c, ok in rows:
        print(f'{"سليم" if ok else "رفض "} · {n:26} منطوق {int(a)} · شاشة {int(b)} · لقطات {c}')
    print(f'\nالنتيجة: {len(bad)} رفض من {len(rows)} · {bad}')
    return 1 if bad else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) == 3 and sys.argv[2] == '--all':
        sys.exit(scan(sys.argv[1]))
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(2)
    sys.exit(one(sys.argv[1], sys.argv[2]))
