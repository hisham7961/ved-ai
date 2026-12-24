"""ما تعرضه اللوحة عن المنظومة نفسها، لا عن الأفلام: الوصول والخدمات والمعرفة والتقويم والأدوات والمختبر والجودة والتكلفة والتطوير.

    python3 board_hub.py            ملخص بالأعداد لما سيدخل التقرير
    python3 board_hub.py PROJECT    ما يخصّ مشروعاً واحداً

يقرأ ملفات الذاكرة الخاصة وحدها، ولا يلمس الشبكة. الملف الغائب قسم فارغ لا خطأ. ولا يمرّ منه سرّ ولا اسم متغيّر دخول:
بيانات الدخول تظهر «محفوظة» أو «غير محفوظة» فقط، وكل نصّ يمرّ على `board.clean` الذي يرفض ما يشبه مفتاحاً."""
import json, re, sys
from pathlib import Path

PROOF = {'tried': 'مجرّب', 'seen': 'شوهد', 'documented': 'موثّق', 'owner': 'من المالك', 'guess': 'تقدير'}
SHOWN = 90                                  # بنود المعرفة المعروضة لكل مشروع. الباقي يُعدّ ولا يُرسل
FIRST = ('feature', 'strength', 'journey', 'step', 'screen', 'audience', 'issue', 'chance', 'version', 'limit', 'shot', 'idea', 'identity')


LOGIN = re.compile(r'ACCESS_\w+_(?:USER|PASS|KEY)|ELEVENLABS_API_KEY|GDRIVE_\w+')


def home():
    import board
    return board.state() / 'studio-overview'


def load(path, default):
    """ملف معطوب لا يوقف التقرير كله: يُذكر باسمه، ويبقى قسمه فارغاً."""
    try:
        return json.loads(Path(path).read_text(encoding='utf-8')) if Path(path).is_file() else default
    except (OSError, ValueError) as e:
        print('تنبيه: لم يُقرأ', Path(path).name, '·', type(e).__name__)
        return default


def lines(path):
    """سجل من سطور JSON. سطر مقطوع (كتابة توقفت في وسطها) يُتخطّى ولا يوقف التقرير."""
    out = []
    for x in Path(path).read_text(encoding='utf-8').splitlines() if Path(path).is_file() else []:
        try: out.append(json.loads(x))
        except ValueError: continue
    return rows(out)


def say(v, n=240):
    """نصّ يُعرض: يُقصّ عند كلمة. وما يشبه سرّاً أو اسم متغيّر دخول لا يخرج ولا يوقف التقرير: يُحذف ويُذكر."""
    import backup, board
    t = ' '.join(str(v or '').split())
    if LOGIN.search(t) or backup.leaks(t) or backup.says_password(t):
        print('تنبيه: حُذف من التقرير نصّ يشبه سرّاً، وأوله:', t[:12] + '…'); return ''
    if len(t) > n:
        t = t[:n].rsplit(' ', 1)[0] + '…'
    try: return board.clean(t, n + 1)
    except ValueError: print('تنبيه: حُذف من التقرير نصّ يشبه سرّاً، وأوله:', t[:12] + '…'); return ''


def part(name, fn, *a):
    """قسم بياناته بشكل خاطئ يغيب وحده باسمه، ويبقى التقرير."""
    try: return fn(*a)
    except Exception as e: print(f'تنبيه: قسم «{name}» غاب من التقرير · {" ".join(map(str, a))[:60]} · {type(e).__name__}: {str(e)[:120]}'); return None


def pick(row, **fields):
    return {k: say(row.get(k), n) for k, n in fields.items() if row.get(k)}


def rows(v):
    return [x for x in v if isinstance(x, dict)] if isinstance(v, list) else []


# ── مشروع واحد ──
def access(pid):
    import board
    root = board.state() / pid
    d = load(root / 'access.json', {})
    out, names = [], {}
    try:
        import access as gate
        names = gate.LEVELS
        live = {g.get('id') for g in rows(gate.status(pid).get('grants')) if g.get('state') == 'سارٍ'}
    except (ImportError, AttributeError, ValueError, OSError):
        live = set()
    for t in rows(d.get('targets')):
        grants = [g for g in rows(d.get('grants')) if g.get('target') == t.get('id') and g.get('id') in live]
        open_site = t.get('kind') == 'site' and (t.get('login') or {}).get('method', 'none') == 'none'
        level = 0 if t.get('status') in ('off', 'blocked') else max([g.get('level') or 0 for g in grants] + [2 if open_site else 0])
        folder = root / 'access' / str(t.get('id'))
        maps = sorted(folder.glob('map-*.json')) if folder.is_dir() else []
        last = load(maps[-1], {}) if maps else {}
        change = lines(folder / 'changes.jsonl')[-1:]
        seen = [p for p in rows(last.get('pages')) if p.get('status') == 200]
        out.append({**pick(t, id=60, kind=20, name=80, url=300, status=20, notes=200), 'level': level, 'levelName': 'موقوف' if t.get('status') in ('off', 'blocked') else names.get(level, 'لا إذن بعد'),
                    'login': {'none': 'بلا دخول', 'env': 'حساب تجريبي', 'owner-device': 'من جهاز المالك', 'oauth': 'ربط مأذون'}.get((t.get('login') or {}).get('method', 'none'), ''),
                    'seen': dict(at=say(last.get('at'), 40), pages=len(seen), issues=sum(len(p.get('issues') or []) for p in rows(last.get('pages'))) + len(last.get('issues') or [])) if last else None,
                    'change': {k: change[0].get(k) for k in ('at', 'added', 'removed', 'changed') if k in change[0]} if change else None})
    for t in out:
        c = t['change']
        if c:
            t['change'] = {'at': say(c.get('at'), 40), **{k: len(c[k]) if isinstance(c.get(k), list) else int(c.get(k) or 0) for k in ('added', 'removed', 'changed')}}
    apps = []
    for a in rows(load(root / 'apps.json', {}).get('apps')):
        s = a.get('store') or {}
        apps.append({**pick(a, package=120, name=80), 'store': pick(s, url=300, version=40, updated=40, publisher=80, checkedAt=40), 'apple': pick(a.get('apple') or {}, url=300, version=40, updated=40, checkedAt=40),
                     'builds': [{**pick(b, versionName=40, at=40, **{'from': 60}), 'code': b.get('versionCode'), 'hash': say(b.get('sha256'), 64)[:12]} for b in rows(a.get('builds'))][-4:]})
    return {'targets': out, 'apps': apps} if out or apps else None


def knowledge(pid):
    import board
    d = load(board.state() / pid / 'knowledge.json', {})
    live = [e for e in rows(d.get('entries')) if e.get('status', 'live') != 'old']
    if not live:
        return None
    count = {}
    for e in live:
        count[e.get('kind')] = count.get(e.get('kind'), 0) + 1
    order = {k: i for i, k in enumerate(FIRST)}
    rank = {'tried': 0, 'owner': 1, 'seen': 2, 'documented': 3, 'guess': 4}
    share = {k: 26 if k == 'feature' else 6 if k in ('idea', 'shot') else 10 for k in FIRST}
    taken, shown = {}, []
    for e in sorted(live, key=lambda e: (order.get(e.get('kind'), 99), rank.get((e.get('proof') or {}).get('level'), 9))):
        k = e.get('kind')
        if taken.get(k, 0) >= share.get(k, 6) or len(shown) >= SHOWN:
            continue
        taken[k] = taken.get(k, 0) + 1
        p = e.get('proof') or {}
        shown.append({'kind': k, 'title': say(e.get('title'), 120), 'text': say(e.get('text'), 230), 'proof': PROOF.get(p.get('level'), ''), 'at': say(p.get('at'), 10), **({'hold': True} if e.get('status') == 'hold' else {})})
    return {'at': say(d.get('updatedAt'), 40), 'count': count, 'total': len(live), 'rows': shown}


def results(pid):
    import board
    d = load(board.state() / pid / 'calendar.json', {})
    seen = [{**pick(r, item=80, platform=20, at=40, source=20), 'hours': r.get('ageHours'), 'organic': r.get('organic', True),
             'metrics': {k: v for k, v in (r.get('metrics') or {}).items() if isinstance(v, (int, float))}} for r in rows(d.get('results'))][-60:]
    accounts = [{**pick(a, platform=20, handle=60), 'verified': bool(a.get('verified'))} for a in rows(d.get('accounts'))]
    slots = [{**pick(s, item=80, kind=20, platform=20, at=40, state=20, campaign=60), 'step': s.get('step')} for s in rows(d.get('slots'))][-60:]
    return {'results': seen, 'accounts': accounts, 'slots': slots} if seen or accounts or slots else None


def project(pid):
    return {k: v for k, v in dict(access=part('الوصول', access, pid), knowledge=part('المعرفة', knowledge, pid), performance=part('النتائج', results, pid)).items() if v}


# ── الاستوديو كله ──
def services(pids):
    """من `integrations.board_data` وحده، ومنه اللوحة وأمر `list` معاً."""
    import integrations
    return [{**pick(s, id=60, service=80, kind=20, status=20, checkedAt=40, note=260, role=200), 'needs': [say(x, 160) for x in s['needs']][:10], 'project': '' if s['project'] == 'studio-overview' else s['project'],
             'can': [say(x, 20) for x in s['can']][:12], 'saved': s['saved'], 'open': s['open']} for p in ['studio-overview', *pids] for s in part('الخدمات', integrations.board_data, [p]) or []]


def lab():
    d = home() / 'lab'
    cards = [load(p, {}) for p in sorted(d.glob('*.json'))] if d.is_dir() else []
    keep = [c for c in cards if c.get('id') and c.get('result')]
    return [{**pick(c, id=80, at=40, subject=20, name=80, source=120, question=220, result=20, found=420, use=300, verdict=20, next=220),
             'projects': [say(x, 60) for x in c.get('projects') or []][:12], 'needs': [say(x, 20) for x in c.get('needs') or []][:6]} for c in sorted(keep, key=lambda c: str(c.get('at')), reverse=True)]


def craft():
    """مراجع الإخراج التي فُتحت ودُرست: المبدأ وما نصنعه نحن منه. من `trends.py craft`."""
    try:
        import trends
        book, kinds = trends.craft(home().parent), trends.MEDIUMS
    except (ImportError, AttributeError, ValueError, OSError):
        return []
    return [{**pick(x, id=80, title=120, maker=80, url=300, opened=20, principle=420, ours=420, leave=420), 'medium': kinds.get(x.get('medium'), ''),
             'fits': [say(i, 40) for i in x.get('fits') or []][:8], 'used': [say(i, 60) for i in x.get('used') or []][:8]} for x in rows(book)][:40]


def tools():
    """المهارات بحالها من `lab.skills()`، والمحرّكات من ملف يكتبه المدير بعد الفحص."""
    try:
        import lab as book
        skills = [{**pick(s, id=80, name=80, source=80, state=30, use=260, result=20), 'needs': [say(x, 20) for x in s.get('needs') or []][:6]} for s in rows(book.skills())]
    except (ImportError, AttributeError, ValueError, OSError):
        skills = []
    engines = [pick(e, name=80, state=30, use=240, where=120, checkedAt=40) for e in rows(load(home() / 'engines.json', []))]
    reach = [pick(e, name=80, state=30, note=300, checkedAt=40) for e in rows(load(home() / 'reach.json', []))]
    return {'skills': skills, 'engines': engines, 'reach': reach} if skills or engines or reach else None


def calendar(pids):
    try:
        import planner
        c = planner.board_data(pids)
    except (ImportError, AttributeError, ValueError, OSError):
        return None
    ahead = [{**pick(x, title=160, project=60, kind=20, start=20, end=20, state=30, why=220, item=60), **({'late': True} if x.get('late') else {})} for x in rows(c.get('items'))][:80]
    plans = [{**pick(k, id=60, title=120, project=60, message=240, goal=160, start=20, end=20, status=20), 'steps': [{'n': s.get('n'), **pick(s, item=60, kind=20, role=60, title=140)} for s in rows(k.get('steps'))][:10]} for k in rows(c.get('campaigns'))][:30]
    return {'items': ahead, 'campaigns': plans, 'clashes': [say(x, 220) for x in c.get('clashes') or []][:20]}


def notes():
    d = load(home() / 'feedback.json', {})
    l = [{**pick(r, words=300, at=20, scope=80, rule=240, guard=120, gap=300), 'times': r.get('times') or 1} for r in rows(d.get('rows') if isinstance(d, dict) else d)]
    eye = [r for r in l if not r.get('guard') or r['guard'].startswith('بالعين')]
    return {'total': len(l), 'guarded': len(l) - len(eye), 'rows': eye + [r for r in l if r not in eye]} if l else None


def quality():
    d = home() / 'quality'
    out = []
    for p in sorted(d.glob('*.json'), reverse=True)[:12] if d.is_dir() else []:
        s = load(p, {})
        out.append({**pick(s, id=80, at=40, project=60, batch=160, verdict=30), 'rows': [pick(r, seat=40, by=60, verdict=20, where=160, fix=240) for r in rows(s.get('rows'))][:10]})
    return out


def money():
    c = load(home() / 'cost.json', {})
    if not c:
        return None
    if isinstance(c.get('cap'), dict): c['cap'] = {k: v for k, v in c['cap'].items() if k != 'words'}      # كلام المالك لا يخرج من الذاكرة
    keep = {k: c[k] for k in ('at', 'credits', 'wasted', 'reusable', 'balance', 'limit', 'cap', 'proposed', 'resets', 'waste', 'missing', 'unknown', 'outside', 'days', 'render', 'models') if k in c}
    return json.loads(json.dumps(keep, ensure_ascii=False)) if len(json.dumps(keep, ensure_ascii=False)) < 20000 else {k: v for k, v in keep.items() if not isinstance(v, (list, dict))}


def growth():
    return [{**pick(p, title=120, state=20, note=260), 'steps': [pick(s, title=160, state=20, note=220, at=20) for s in rows(p.get('steps'))]} for p in rows(load(home() / 'development.json', []))]


def hub(pids):
    out = dict(services=part('الخدمات', services, pids), lab=part('المختبر', lab), craft=part('المراجع', craft), tools=part('الأدوات', tools), calendar=part('التقويم', calendar, pids), notes=part('الملاحظات', notes), quality=part('الجودة', quality), cost=part('التكلفة', money), growth=part('التطوير', growth))
    return {k: v for k, v in out.items() if v}


def main():
    import board
    pids = [p.name for p in sorted(board.state().iterdir()) if p.is_dir() and (p / 'board.json').is_file() and p.name not in ('studio-demo', 'studio-test', 'studio-overview')]
    if len(sys.argv) > 1:
        return print(json.dumps(project(sys.argv[1]), ensure_ascii=False, indent=1))
    h = hub(pids)
    print({k: len(v) for k, v in h.items()}, 'حجم', round(len(json.dumps(h, ensure_ascii=False).encode()) / 1e3), 'ك.ب')
    for pid in pids:
        p = project(pid)
        print(f'{pid:20s}', {k: (len(v['targets']) if k == 'access' else v['total'] if k == 'knowledge' else len(v['results'])) for k, v in p.items()}, round(len(json.dumps(p, ensure_ascii=False).encode()) / 1e3, 1), 'ك.ب')


if __name__ == '__main__':
    main()
