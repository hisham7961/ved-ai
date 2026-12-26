#!/usr/bin/env python3
"""قسم الترندات: يحفظ رصد اليوم في الذاكرة الخاصة ويُظهره في اللوحة.

    python3 trends.py save FILE.json     يفحص الرصد ويوزّعه على المشاريع
    python3 trends.py due                ما انتهى موعد إعادة فحصه، وما بقي سارياً
    python3 trends.py craft add FILE.json     مراجع إخراج عالمية فُتحت فعلاً: المبدأ، وما نصنعه نحن منه، وما لا نأخذه
    python3 trends.py craft list [نوع أو قالب]  وcraft used ID WORK: أي عمل بُني على المبدأ

الملف: {"date": "YYYY-MM-DD", "trends": [{"projects": ["id"], "market": "...", "searched": [...],
"signals": [{"title","what","strength","url","date","idea","recheck","verdict"?}], "dates": [...]}]}
ومعها "ended": [{"url","why"}] لما أُعيد فحصه وانتهى، فلا يُطلب فحصه غداً ويُرفع من اللوحة.
القواعد: كل إشارة برابط https وموعد إعادة فحص. حكم المدقّق على كل بند: «ثابت» فُتحت الصفحة وطابقت، و«مؤيّد بالبحث»
أيّده بحث مستقل ولم تُفتح الصفحة، و«أضعف مما قيل» صُحّح نصّه، والاثنان لا يعلوان فوق «إشارة». وما «تعذّر الفتح» بلا
تأييد لا يصل إلى اللوحة، وما «لا يثبت» لا يُحفظ. لا يكتب أفكاراً كأعمال منفّذة ولا يلمس غير ملاحظات الترند.
"""
import contextlib, fcntl, json, os, re, sys
from datetime import date
from pathlib import Path

STATE = Path(__file__).resolve().parent / 'studio-state'
LEVELS = ('مؤكد', 'إشارة', 'فرضية')
VERDICTS = ('ثابت', 'مؤيّد بالبحث', 'أضعف مما قيل', 'تعذّر الفتح', 'لا يثبت')
KEEP = 12
TEXT = 1300   # السطر المجموع للقالب القديم. لا يُقصّ من الفكرة، وهي أهمّ ما فيه


def day(v):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(v or '')): raise ValueError(f'تاريخ غير صالح: {v}')
    return date.fromisoformat(v)


def check(data):
    """يعيد الرصد بعد الفحص، ويرفع خطأ واضحاً على أول مخالفة."""
    day(data.get('date')); out = []
    for m in data.get('trends') or []:
        if not m.get('projects'): raise ValueError('سوق بلا مشاريع: ' + str(m.get('market')))
        good = []
        for s in m.get('signals') or []:
            t = str(s.get('title') or '').strip()
            if not t or not str(s.get('what') or '').strip(): raise ValueError('إشارة بلا عنوان أو وصف')
            if s.get('strength') not in LEVELS: raise ValueError(f'قوّة الدليل غير معروفة في «{t}»')
            if not re.fullmatch(r'https://[A-Za-z0-9.-]+(?:/\S*)?', str(s.get('url') or '')): raise ValueError(f'رابط غير صالح في «{t}»')
            if day(s.get('recheck')) <= day(data['date']): raise ValueError(f'موعد إعادة الفحص في الماضي في «{t}»')
            if len(str(s.get('what') or '')) + len(str(s.get('idea') or '')) > TEXT - 40: raise ValueError(f'نصّ أطول من أن يظهر كاملاً في «{t}»: اختصره ولا تتركه يُقصّ')
            v = s.get('verdict')
            if v not in VERDICTS: raise ValueError(f'بند بلا حكم مدقّق: «{t}»')
            if v == 'لا يثبت': continue
            s = dict(s, title=t, verdict=v)
            if v in ('أضعف مما قيل', 'مؤيّد بالبحث') and s['strength'] == 'مؤكد': s['strength'] = 'إشارة'
            if v == 'تعذّر الفتح': s['strength'] = 'فرضية'
            good.append(s)
        out.append(dict(m, signals=good))
    for x in data.get('ended') or []:
        if not isinstance(x, dict) or not re.fullmatch(r'https://[A-Za-z0-9.-]+(?:/\S*)?', str(x.get('url') or '')) or not str(x.get('why') or '').strip(): raise ValueError(f'بند منتهٍ يحتاج رابطه وسببه: {x}')
    return dict(data, trends=out)


def board_notes(old, signals, today, ended=()):
    """ملاحظات اللوحة: الجديد أولاً، ثم القديم الذي لم يتكرّر، بحدّ ثابت. غير الترند يبقى كما هو."""
    fresh = [dict(kind='trend', title=s['title'], text=f"{s['strength']} · {s['what']} ← {s['idea']}", date=today, url=s['url'],
                  what=s['what'], idea=s['idea'], strength=s['strength'], until=s['recheck']) for s in signals if s['verdict'] != 'تعذّر الفتح']
    seen = {n['title'] for n in fresh}; rest = [n for n in old if n.get('kind') != 'trend']; past = [n for n in old if n.get('kind') == 'trend' and n.get('title') not in seen and n.get('url') not in ended]
    return rest + (fresh + past)[:KEEP]


def save(data, state=STATE):
    data = check(data); today = data['date']; done = {}; mine = {}
    for pid in (p for m in data['trends'] for p in m['projects']):   # كل الفحوص قبل أول كتابة
        if not (state / pid / 'board.json').exists(): raise ValueError('مشروع غير معروف: ' + pid)
    box = state / 'studio-overview' / 'trends'; box.mkdir(parents=True, exist_ok=True)
    (box / f'{today}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    for m in data['trends']:
        for pid in m['projects']:
            mine.setdefault(pid, []).extend(m['signals'])
            r = state / pid / 'roles' / 'trends.md'; r.parent.mkdir(exist_ok=True); text = r.read_text(encoding='utf-8') if r.exists() else '# راصد الترندات\n'
            head = f"\n## {today} · {m.get('market', '')}\n"
            if head not in text:
                text += head + 'بحثنا: ' + '، '.join(m.get('searched') or ['غير مذكور']) + '\n' + ''.join(f"- **{s['title']}** ({s['strength']}، {s['verdict']}، نُشر: {s.get('date') or 'غير ظاهر'}، يُعاد: {s['recheck']})\n  {s['what']}\n  الفكرة: {s['idea']}\n  {s['url']}\n" for s in m['signals']) + ''.join(f"- موعد: {d['name']} · {d['date']} · {d['url']}\n" for d in m.get('dates') or [])
                r.write_text(text, encoding='utf-8')
            done[pid] = done.get(pid, 0) + len(m['signals'])
    ended = {x['url'] for x in data.get('ended') or []}
    for f in state.glob('*/board.json') if ended else ():   # المنتهي يُرفع من لوحة كل مشروع، ومنها ما لا جديد له اليوم
        if any(n.get('url') in ended for n in json.loads(f.read_text(encoding='utf-8')).get('notes') or []): mine.setdefault(f.parent.name, [])
    for pid, signals in mine.items():   # مرة واحدة لكل مشروع: ما يخصّ سوقه أولاً، ثم المشترك، بترتيب الملف
        f = state / pid / 'board.json'; b = json.loads(f.read_text(encoding='utf-8')); b['notes'] = board_notes(b.get('notes') or [], signals, today, ended); t = f.with_name(f'.board.{os.getpid()}.tmp'); t.write_text(json.dumps(b, ensure_ascii=False, indent=2), encoding='utf-8'); t.replace(f)
    return done


# ── مراجع الإخراج: دراسة أعمال ناجحة لاستخراج مبدأ، لا لنقل شكل ──
CRAFT = ('title', 'maker', 'medium', 'url', 'opened', 'seen', 'principle', 'ours', 'leave', 'fits')
MEDIUMS = {'film': 'فيلم', 'image': 'صورة', 'carousel': 'كاروسيل', 'campaign': 'حملة', 'type': 'نصّ متحرّك', '3d': 'ثلاثي الأبعاد', 'ui': 'شرح تطبيق'}


def craft_check(rows, old=()):
    """مرجع بلا صفحة مفتوحة، أو بلا مبدأ، أو بلا «ما لا نأخذه» ليس دراسة. والرابط نفسه مرة واحدة."""
    links = {x['url'].rstrip('/') for x in old}; ids = {x['id'] for x in old}; out = []
    for x in rows:
        t = str(x.get('title') or '').strip(); lost = [k for k in CRAFT if not x.get(k)]
        if lost: raise ValueError(f'«{t or "بلا عنوان"}» ينقصه: ' + '، '.join(lost))
        if x['medium'] not in MEDIUMS: raise ValueError(f'نوع غير معروف في «{t}»: {x["medium"]}. المقبول: ' + '، '.join(MEDIUMS))
        if not re.fullmatch(r'https://[A-Za-z0-9.-]+(?:/\S*)?', x['url']): raise ValueError(f'رابط غير صالح في «{t}»')
        if x['url'].rstrip('/') in links: raise ValueError(f'الرابط مدروس من قبل: {x["url"]}')
        day(x['opened'])
        if any(len(str(x[k])) > 400 for k in ('seen', 'principle', 'ours', 'leave')): raise ValueError(f'سطر أطول من ٤٠٠ حرف في «{t}»: المبدأ جملة أو اثنتان')
        if not isinstance(x['fits'], list): raise ValueError(f'fits قائمة أنواع محتوى أو قوالب في «{t}»')
        key = x.get('id') or 'craft-' + re.sub(r'[^a-z0-9]+', '-', re.sub(r'^https://(www\.)?', '', x['url'].lower())).strip('-')[:48]
        if key in ids: raise ValueError(f'معرّف مستعمل: {key}')
        links.add(x['url'].rstrip('/')); ids.add(key); out.append(dict({k: x[k] for k in CRAFT}, id=key, used=list(x.get('used') or [])))
    return out


def craft(state=STATE):
    f = state / 'studio-overview' / 'craft.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.is_file() else []


def craft_save(rows, state=STATE):
    f = state / 'studio-overview' / 'craft.json'; f.parent.mkdir(parents=True, exist_ok=True)
    t = f.with_name(f'.craft.{os.getpid()}.tmp'); t.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8'); t.replace(f); return rows


@contextlib.contextmanager
def one_writer(state=STATE):
    d = state / 'studio-overview'; d.mkdir(parents=True, exist_ok=True); fd = os.open(d, os.O_RDONLY)
    try: fcntl.flock(fd, fcntl.LOCK_EX); yield
    finally: os.close(fd)


def due(today, state=STATE):
    """ما أُعيد فحصه في رصد لاحق يظهر من آخره وحده، وما كُتب منتهياً لا يرجع. كان البند المنتهي يُطلب فحصه كل يوم."""
    old, live, last = [], [], {}
    files = [(f.stem, json.loads(f.read_text(encoding='utf-8'))) for f in sorted((state / 'studio-overview' / 'trends').glob('*.json'))]
    for name, d in files: last.update({x['url']: name for x in [*(s for m in d['trends'] for s in m['signals'])]}); last.update({x['url']: '9999' for x in d.get('ended') or []})
    for name, d in files:
        for m in d['trends']:
            for s in m['signals']:
                if last[s['url']] == name: (old if day(s['recheck']) <= day(today) else live).append((s['recheck'], m.get('market', ''), s['title'], s['url']))
    return sorted(set(old)), sorted(set(live))


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) == 3 and sys.argv[1] == 'save':
        import together
        try:
            with together.holding('trends', 'حفظ رصد اليوم', 5): got = save(json.loads(Path(sys.argv[2]).read_text(encoding='utf-8')))          # في الشغل المشترك: حافظ واحد للرصد، وما حفظه يصل إلى الباقين
            print('حُفظ:', '، '.join(f'{k} {v}' for k, v in got.items()))
        except ValueError as e: sys.exit('توقف: ' + str(e))
    elif len(sys.argv) >= 2 and sys.argv[1] == 'due':
        a, b = due(sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat()); print('يُعاد فحصه الآن:', len(a)); [print(' ', *x, sep=' · ') for x in a]; print('سارٍ:', len(b)); [print(' ', *x, sep=' · ') for x in b]
    elif len(sys.argv) >= 3 and sys.argv[1] == 'craft':
        try:
          with one_writer():
            old, do, rest = craft(), sys.argv[2], sys.argv[3:]
            if do == 'add' and rest: new = json.loads(Path(rest[0]).read_text(encoding='utf-8')); new = craft_check(new if isinstance(new, list) else [new], old); craft_save(new + old); print('أضيف', len(new), '· المجموع', len(new) + len(old))
            elif do == 'used' and len(rest) == 2:
                x = next((x for x in old if x['id'] == rest[0]), None)
                if not x: raise ValueError('لا مرجع بهذا المعرّف: ' + rest[0])
                x['used'] = sorted({*x['used'], rest[1]}); craft_save(old); print(x['title'], '←', '، '.join(x['used']))
            elif do == 'list': [print(f"{x['id']} · {MEDIUMS[x['medium']]} · {x['title']} ({x['maker']})\n  المبدأ: {x['principle']}\n  عندنا: {x['ours']}\n  لا نأخذ: {x['leave']}\n  يناسب: {'، '.join(x['fits'])}" + (f"\n  بُني عليه: {'، '.join(x['used'])}" if x['used'] else '')) for x in old if not rest or rest[0] in x['fits'] or rest[0] == x['medium']]
            else: raise ValueError('الأمر: craft add FILE.json، أو craft list، أو craft used ID WORK')
        except (ValueError, KeyError) as e: sys.exit('توقف: ' + str(e))
    else: sys.exit(__doc__)
