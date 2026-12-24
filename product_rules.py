#!/usr/bin/env python3
"""قواعد المنتجات الحقيقية: ما يلزم ذكره في كل مادة عن منتج، وما لا يُقال عنه، وما لا يجتمع معه.

الجملة اللازمة تضيع حين يُبسَّط الدليل: «يوضع ليلاً» تبقى، و«ليس للحامل» تسقط. القواعد خاصة
(`studio-state/products/rules.json`) لأنها من عبوات المالك، والكود هنا عام. يقرؤها `lint_copy.py` قبل
الصوت، و`motion/still.mjs` قبل رسم الصورة، و`publish.py` قبل اعتماد حزمة النشر.

    python3 product_rules.py spec.json …                        مواصفات صور فيها `pics`
    python3 product_rules.py --ids serum,cream "نصّ" "نصّ آخر"   أي نصّ عن منتجات تسمّيها

شكل الملف (التعابير تُطابَق بعد إسقاط التشكيل وتوحيد الهمزات والتاء المربوطة والأرقام):
    {"hold":  {"ID": "سبب الإيقاف"},
     "apart": [[["ID","ID"], "لماذا لا يجتمعان"]],
     "any":   {"never": [قاعدة]},
     "products": {"ID": {"must":  [{"re": "…", "say": "الجملة اللازمة"}],
                         "never": [{"re": "…", "why": "…", "unless": ["ID"]}],
                         "with":  [{"if": "…", "need": "…", "why": "…"}]}}}
`must` في مجموع النصّ، و`never` و`with` في كل سطر وحده. `unless` يُسقط القاعدة حين يكون المنتج الآخر معه.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
_DROP = re.compile('[\u064B-\u0652\u0670\u0640\u200e\u200f]')
_FOLD = str.maketrans({**dict(zip('أإآٱىةؤئ', 'ااااييوي')), 'ة': 'ه', **{c: str(i % 10) for i, c in enumerate('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹')}})


def norm(text): return re.sub(r'\s+', ' ', _DROP.sub('', text or '').translate(_FOLD)).lower().strip()


def load(root=ROOT):
    f = pathlib.Path(root) / 'studio-state/products/rules.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.is_file() else {}


def product(key, rules):
    """المفتاح قد يحمل لقطة بعد اسم المنتج (`serum-back`): أطول معرّف يبدأ به."""
    return max((p for p in rules.get('products', {}) if key == p or key.startswith(p + '-')), key=len, default=None)


def faults(keys, units, rules=None, every=True):
    """[(المستوى، الموضع، السبب، النصّ)]. `units` أزواج (موضع، نصّ)، و`every=False` يترك الجمل اللازمة."""
    rules = load() if rules is None else rules
    if not rules or not keys: return []
    out, units = [], [(w, t, norm(t)) for w, t in units if (t or '').strip()]
    known = {k: product(k, rules) for k in keys}
    out += [('إنذار', 'المنتجات', f'«{k}» بلا قواعد مسجّلة في products/rules.json: أضفها من دليل المنتج.', k) for k, p in known.items() if not p]
    ids = list(dict.fromkeys(p for p in known.values() if p))
    out += [('رفض', 'المنتجات', f'{p} موقوف: {rules["hold"][p]}', p) for p in ids if p in rules.get('hold', {})]
    out += [('رفض', 'المنتجات', f'{" مع ".join(pair)}: {why}', ' + '.join(pair)) for pair, why in rules.get('apart', []) if set(pair) <= set(ids)]
    whole = ' ¦ '.join(n for _, _, n in units)
    laws = [('', r) for r in rules.get('any', {}).get('never', [])] + [(p, r) for p in ids for r in rules['products'][p].get('never', [])]
    for p, r in laws:
        if set(r.get('unless', ())) & set(ids): continue
        out += [('رفض', w, (f'{p}: ' if p else '') + r['why'], t) for w, t, n in units if re.search(r['re'], n)]
    for p in ids:
        for r in rules['products'][p].get('with', []):
            out += [('رفض', w, f'{p}: {r["why"]}', t) for w, t, n in units if re.search(r['if'], n) and not re.search(r['need'], n)]
        if every:
            gone = [r['say'] for r in rules['products'][p].get('must', []) if not re.search(r['re'], whole)]
            if gone: out.append(('رفض', 'الجمل اللازمة', f'{p}: غاب ما يُذكر كل مرة: ' + ' · '.join(gone), ''))
    return out


def spec_units(s):
    """نصوص مواصفة الصورة. رأس الخطوة وشرحها سطر واحد في عين القارئ."""
    lone = [(k, s.get(k)) for k in ('title', 'line', 'note', 'total') if isinstance(s.get(k), str)]
    return lone + [(f'خطوة {i}', f'{x.get("h") or ""} {x.get("s") or ""}') for i, x in enumerate(s.get('steps') or [], 1)]


def main(argv):
    if argv[:1] == ['--ids'] and len(argv) > 2: jobs = [(' ', argv[1].split(','), [('نصّ', t) for t in argv[2:]])]
    elif argv and not argv[0].startswith('-'):
        specs = [(f, json.loads(pathlib.Path(f).read_text(encoding='utf-8'))) for f in argv]
        jobs = [(pathlib.Path(f).name, list(s.get('pics') or {}), spec_units(s)) for f, s in specs]
    else: print(__doc__); return 2
    bad = 0
    for name, keys, units in jobs:
        for level, where, why, text in faults(keys, units):
            bad += level == 'رفض'; print(f'{level} · {name} · {where} · {why}' + (f' ← {text}' if text else ''))
    return 1 if bad else 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main(sys.argv[1:]))
