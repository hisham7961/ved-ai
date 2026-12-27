#!/usr/bin/env python3
"""وسوم كل بوست من خزانة مشروعه: python3 tools/tags.py fill PROJECT|all [--dry] · show PROJECT

الخزانة في الذاكرة الخاصة (studio-overview/hashtags.json): لكل مشروع وسوم مجاله وبلده واسمه، ولكل وسم عدده ومصدره وتاريخه.
يبقى وسم الموضوع الذي كتبه صاحب الحزمة أولاً، ثم يُكمَل: اسم المشروع، ثم وسم مجال كبير، ثم البلد، ثم متخصّص، إلى حدّ المنصّة.
المجموعات تدور بين البوستات فلا تتكرّر المجموعة نفسها. والمرسَل إلى خدمة النشر لا يُمسّ أبداً.
"""
import json, pathlib, sys, zlib
R = pathlib.Path(__file__).resolve().parent.parent; S = R / 'studio-state'; sys.path.insert(0, str(R))
import publish
FILL = {'instagram': 5, 'tiktok': 5, 'facebook': 5, 'youtube': 8}      # إنستغرام: سقف المنصّة نفسها. يوتيوب: يظهر منها ثلاثة


def key(h): return publish.fold(h).lstrip('#').replace('_', '')


def sent():
    f = S / 'lynomia-social/sent.json'
    return {p.get('note') for p in json.loads(f.read_text(encoding='utf-8'))['posts']} if f.exists() else set()


def pick(have, bank, seed, n):
    """يكمل حتى n: من كل مجموعة ما ليس موجوداً، والبداية تدور باسم البوست."""
    out, seen = [], set()
    for h in have:
        if key(h) not in seen: out.append(h); seen.add(key(h))
    groups = [bank.get(g) or [] for g in ('brand', 'field', 'place', 'niche')]
    # مجموعة ممثَّلة في وسوم البوست تتأخّر: لا وسمَي بلد قبل أن يأخذ المجال مكانه
    groups.sort(key=lambda g: any(key(h) in seen for h in g))
    pools = [[g[(seed + i) % len(g)] for i in range(len(g))] for g in groups if g]
    while len(out) < n and any(pools):
        for pool in pools:
            while pool and key(pool[0]) in seen: pool.pop(0)
            if pool and len(out) < n: h = pool.pop(0); out.append(h); seen.add(key(h))
    return out


def fill(projects, dry=False):
    bank, gone, total, kept = json.loads((S / 'studio-overview/hashtags.json').read_text(encoding='utf-8'))['projects'], sent(), 0, 0
    for p in projects:
        n = 0
        for f in sorted((S / p / 'posts').glob('*.json')):
            d = json.loads(f.read_text(encoding='utf-8')); lang = d.get('lang'); b = bank[p].get(lang)
            if not b: continue
            old = json.dumps(d, ensure_ascii=False)
            for where, post in (d.get('platforms') or {}).items():
                if where not in FILL or post.get('format') == 'story': continue
                if f"{p}/{d['item']}-{lang}/{where}" in gone: kept += 1; continue
                post['hashtags'] = pick(post.get('hashtags') or [], b, zlib.crc32(d['item'].encode()), FILL[where])
            if json.dumps(d, ensure_ascii=False) != old:
                n += 1
                if not dry: f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        total += n; print(f'{p}: {n} حزمة')
    print(f'المجموع {total} حزمة' + (' (تجربة بلا كتابة)' if dry else '') + f' · {kept} منشوراً مرسَلاً لم يُمسّ')


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x != '--dry']
    if len(a) != 2 or a[0] not in ('fill', 'show'): sys.exit(__doc__)
    B = json.loads((S / 'studio-overview/hashtags.json').read_text(encoding='utf-8'))
    who = list(B['projects']) if a[1] == 'all' else [a[1]]
    if a[0] == 'show':
        for p in who:
            for lang, g in B['projects'][p].items(): print(p, lang, *(f"\n  {k}: " + ' '.join(f"{h}({B['counts'].get(h.lstrip('#'), '؟')})" for h in v) for k, v in g.items()))
    else: fill(who, '--dry' in sys.argv)
