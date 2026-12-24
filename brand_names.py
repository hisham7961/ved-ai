"""اسم العلامة المركّب («لنوميا شات»، «آي آر كيو كوزمتكس») كتلة واحدة: لا ينكسر على سطرين، ولا تنقسم الجملة داخله.

نلصق كلماته بمسافة لا تنكسر (U+00A0). كل التفافات المحرّك تقسم على المسافة العادية فتتركه معاً،
وعرض المسافتين واحد في خطوطنا كلها. النسخة المقابلة للصور في `motion/names.mjs`، والاختبار يطابق بينهما.
"""
import json, pathlib, re

ROOT, GLUE = pathlib.Path(__file__).resolve().parent, '\u00a0'


def names(root=ROOT):
    """كل اسم من كلمتين فأكثر في هويات المشاريع، بلغتيه، والأطول أولاً."""
    out = set()
    for f in pathlib.Path(root).glob('studio-state/*/family.json'):
        brand = json.loads(f.read_text(encoding='utf-8')).get('brand') or {}
        out |= {' '.join(n.split()) for n in brand.values() if ' ' in n.strip()}
    return sorted(out, key=lambda n: (-len(n), n))


def brand(project, lang='ar', root=ROOT):
    """اسم العلامة كما يُكتب على الشاشة. مشروع بلا اسم يوقف العمل: أسوأ من التوقف أن يحمل فيلمه اسم غيره."""
    f = pathlib.Path(root) / 'studio-state' / project / 'family.json'
    got = ((json.loads(f.read_text(encoding='utf-8')).get('brand') if f.is_file() else None) or {}).get(lang)
    if not got and project == 'lynomia-chat': got = {'ar': 'لنوميا شات', 'en': 'Lynomia Chat'}[lang]
    if not got: raise ValueError(f'لا اسم علامة لـ{project} باللغة {lang} في family.json')
    return got


def _find(name, gap):
    # قبله حرف عطف أو جرّ متّصل بالكلمة («بلنوميا شات»)، وليس جزءاً من كلمة أطول
    return re.compile(r'(?<!\w)[وفبلك]{0,2}' + gap.join(map(re.escape, name.split(' '))) + r'(?!\w)', re.I)


def glue(text, known=None):
    """النصّ نفسه وأسماء العلامات فيه ملصوقة."""
    for n in names() if known is None else known:
        text = _find(n, '[ \u00a0]+').sub(lambda m: re.sub('[ \u00a0]+', GLUE, m[0]), text)
    return text


def broken(text, known=None):
    """أول اسم كسره سطر جديد مكتوب باليد، أو فارغ."""
    for n in names() if known is None else known:
        for m in _find(n, r'\s+').finditer(text):
            if '\n' in m[0]:
                return n
    return ''


def plain(text):
    """النصّ بمسافات عادية: لملف الترجمة وللمقارنة بنصّ مكتوب."""
    return text.replace(GLUE, ' ')
