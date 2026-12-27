"""شارتا App Store وGoogle Play على كل صورة منفردة وآخر شريحة كاروسيل، لكل مشروع له `app` في family.json.

    python3 badges.py              يذكر الناقص، ويخرج بـ ١ إن وُجد
    python3 badges.py mark NAME…   يقيّد أن الشارتين على الصورة، بعد النظر إليها

المالك ٢٠٢٦-١٢-٢٣: «اعتمد وما تنسى؟ لوجو ابل جوجل تطبيق». كانت القاعدة مكتوبة للأفلام، فخرجت بوستات الشكل الجديد بلا شارتين.
القيد `badges: true` تكتبه أداة التركيب التي رسمت الشارتين، لا اليد، إلا بعد نظر."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SINGLE = {'poster', 'story', 'post', 'sale'}


def load(path, empty):
    return json.loads(path.read_text(encoding='utf-8')) if path.is_file() else empty


def booked(project, item, lang, state):
    """هل أُرسل هذا العمل إلى خدمة النشر؟ المجدول لا يُعدَّل ولو كانت عليه ملاحظة سابقة (المالك ٢٠٢٦-١٢-٢٧)."""
    slots = load(Path(state) / project / 'calendar.json', {}).get('slots') or []
    return any(s.get('item') == item and s.get('lang') == lang and s.get('state') in ('scheduled', 'published') for s in slots)


def has_app(project, state):
    return bool(load(state / project / 'family.json', {}).get('app'))


def missing(state=None):
    """أسماء الصور التي ينقصها الشارتان: المنفردة، وآخر شريحة من كل كاروسيل. المؤرشف والشرح والغلاف خارج الفحص."""
    state = state or ROOT / 'studio-state'
    rows = [r for r in load(state / 'images.json', []) if isinstance(r, dict) and not r.get('archived')]
    last = {}
    for r in rows:
        if r.get('kind') == 'carousel':
            k = (r.get('project'), r.get('topic'), r.get('lang'))
            if k not in last or r['name'] > last[k]['name']:
                last[k] = r
    need = [r for r in rows if r.get('kind') in SINGLE] + list(last.values())
    apps = {p: has_app(p, state) for p in {r.get('project') for r in need} if p}
    return sorted(r['name'] for r in need if apps.get(r.get('project')) and not r.get('badges'))


def mark(names, state=None):
    path = (state or ROOT / 'studio-state') / 'images.json'
    rows = load(path, []); known = {r.get('name') for r in rows}; lost = [n for n in names if n not in known]
    if lost:
        raise SystemExit('توقف: ليست في السجل: ' + '، '.join(lost))
    for r in rows:
        if r.get('name') in names:
            r['badges'] = True
    __import__('backup').put(path, rows)
    return len(names)


def main(args):
    if args[:1] == ['mark']:
        print('قُيّدت', mark(args[1:])); return 0
    if args:
        raise SystemExit(__doc__)
    gone = missing()
    for n in gone:
        print('✗ بلا شارتي المتجرين:', n)
    if not gone:
        print('✓ الشارتان على كل صورة منفردة وآخر شريحة، لكل مشروع له تطبيق')
    return 1 if gone else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main(sys.argv[1:]))
