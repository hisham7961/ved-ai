#!/usr/bin/env python3
"""قسم الترندات: يحفظ رصد اليوم في الذاكرة الخاصة ويُظهره في اللوحة.

    python3 trends.py save FILE.json     يفحص الرصد ويوزّعه على المشاريع
    python3 trends.py due                ما انتهى موعد إعادة فحصه، وما بقي سارياً

الملف: {"date": "YYYY-MM-DD", "trends": [{"projects": ["id"], "market": "...", "searched": [...],
"signals": [{"title","what","strength","url","date","idea","recheck","verdict"?}], "dates": [...]}]}
القواعد: كل إشارة برابط https وموعد إعادة فحص. حكم المدقّق على كل بند: «ثابت» فُتحت الصفحة وطابقت، و«مؤيّد بالبحث»
أيّده بحث مستقل ولم تُفتح الصفحة، و«أضعف مما قيل» صُحّح نصّه، والاثنان لا يعلوان فوق «إشارة». وما «تعذّر الفتح» بلا
تأييد لا يصل إلى اللوحة، وما «لا يثبت» لا يُحفظ. لا يكتب أفكاراً كأعمال منفّذة ولا يلمس غير ملاحظات الترند.
"""
import json, re, sys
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
    return dict(data, trends=out)


def board_notes(old, signals, today):
    """ملاحظات اللوحة: الجديد أولاً، ثم القديم الذي لم يتكرّر، بحدّ ثابت. غير الترند يبقى كما هو."""
    fresh = [dict(kind='trend', title=s['title'], text=f"{s['strength']} · {s['what']} ← {s['idea']}", date=today, url=s['url'],
                  what=s['what'], idea=s['idea'], strength=s['strength'], until=s['recheck']) for s in signals if s['verdict'] != 'تعذّر الفتح']
    seen = {n['title'] for n in fresh}; rest = [n for n in old if n.get('kind') != 'trend']; past = [n for n in old if n.get('kind') == 'trend' and n.get('title') not in seen]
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
    for pid, signals in mine.items():   # مرة واحدة لكل مشروع: ما يخصّ سوقه أولاً، ثم المشترك، بترتيب الملف
        f = state / pid / 'board.json'; b = json.loads(f.read_text(encoding='utf-8')); b['notes'] = board_notes(b.get('notes') or [], signals, today); f.write_text(json.dumps(b, ensure_ascii=False, indent=2), encoding='utf-8')
    return done


def due(today, state=STATE):
    old, live = [], []
    for f in sorted((state / 'studio-overview' / 'trends').glob('*.json')):
        for m in json.loads(f.read_text(encoding='utf-8'))['trends']:
            for s in m['signals']: (old if day(s['recheck']) <= day(today) else live).append((s['recheck'], m.get('market', ''), s['title'], s['url']))
    return sorted(set(old)), sorted(set(live))


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'save':
        try: print('حُفظ:', '، '.join(f'{k} {v}' for k, v in save(json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))).items()))
        except ValueError as e: sys.exit('توقف: ' + str(e))
    elif len(sys.argv) >= 2 and sys.argv[1] == 'due':
        a, b = due(sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat()); print('يُعاد فحصه الآن:', len(a)); [print(' ', *x, sep=' · ') for x in a]; print('سارٍ:', len(b)); [print(' ', *x, sep=' · ') for x in b]
    else: sys.exit(__doc__)
