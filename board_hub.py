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


def mine(d, pid):
    """ملف نُقل خطأً من مشروع إلى آخر لا يُعرض تحت غير صاحبه."""
    other = d.get('project') if isinstance(d, dict) else None
    if other and other != pid: print(f'تنبيه: ملف في {pid} مكتوب لمشروع {other}، فلم يُعرض'); return True
    return False


def pick(row, **fields):
    return {k: say(row.get(k), n) for k, n in fields.items() if row.get(k)}


def rows(v):
    return [x for x in v if isinstance(x, dict)] if isinstance(v, list) else []


# ── مشروع واحد ──
def access(pid):
    import board
    root = board.state() / pid
    d = load(root / 'access.json', {})
    if mine(d, pid): return None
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
    if mine(d, pid): return None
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
    if mine(d, pid): return None
    hand = lambda r: {'post': {**pick(r['post'], published=40, kind=20, title=100), 'url': say(r['post'].get('url'), 200)}} if isinstance(r.get('post'), dict) else {}
    seen = [{**pick(r, item=80, platform=20, at=40, source=20), **hand(r), 'hours': r.get('ageHours'), 'organic': r.get('organic', True),
             'metrics': {k: v for k, v in (r.get('metrics') or {}).items() if isinstance(v, (int, float))}} for r in rows(d.get('results'))][-60:]
    accounts = [{**pick(a, platform=20, handle=60), 'verified': bool(a.get('verified'))} for a in rows(d.get('accounts'))]
    slots = [{**pick(s, item=80, kind=20, platform=20, at=40, state=20, campaign=60), 'step': s.get('step')} for s in rows(d.get('slots'))][-60:]
    return {'results': seen, 'accounts': accounts, 'slots': slots, **({'learned': learned(pid)} if seen else {})} if seen or accounts or slots else None


def learned(pid):
    """ما قالته أرقام منشورات المشروع: الأعلى، وما ثبت ضمن العيّنة، والتجربة التالية. ما لم تكفِ عيّنته يُعدّ ولا يُحكم به."""
    import planner, publish
    st = publish.Studio()
    if pid not in st.projects(): return None
    got = planner.learn(st, pid); e = got['experiment']; both = got['findings'] + got['loved']
    name = lambda v: planner.named('kind' if e['variable'] == planner.FIELDS['kind'] else '', v)
    return {'posts': got['posts'], 'top': [{**pick(r, item=80, platform=20, kind=20, window=8, measure=10, url=200), 'value': r['value'], 'views': r['views'], 'times': r['times']} for r in got['top']],
            'found': [{**pick(r, measure=10, platform=20, kind=20, window=8), 'field': planner.FIELDS[r['field']], 'value': say(planner.named(r['field'], r['value']), 60), 'times': r['multiple'], 'n': r['n'], 'rest': r['rest']} for r in planner.proven(got)[:8]], 'enough': sum(r['enough'] for r in both), 'waiting': sum(not r['enough'] for r in both),
            'next': {'what': say(e['variable'], 40), 'a': say(name(e['a']), 60), 'b': say(name(e['b']), 60), 'need': [[say(name(k), 60), v] for k, v in e['need'].items() if v]}}


def fans(pids):
    """حسابات التواصل المؤكّدة وقراءات أرقامها بالترتيب. الحساب بلا قراءة يُذكر ولا يُكتب له صفر، والمشترك بين مشروعين يظهر مرة: حيث قراءاته، وإلا حيث رُبط.
    ملف بلا مجموع للمتابعين يُجمع من دوله ويُكتب least، لأن المنصّة تعيد أكثر الدول وحدها. وبلد السوق الغائب عنها يبقى null.
    والقراءات اليومية الكثيرة تخرج منها واحدة كل أسبوع مع الأولى والأخيرة، وعددها كله في read. وقراءة بلا متابعين ولا مشاهدات ولا إعجابات لا تظهر بجانب ما فيه رقم."""
    import planner, publish
    st, best = publish.Studio(), {}
    lands = lambda r: {k: n for k, n in (r.get('countries') or {}).items() if isinstance(n, int)}
    def shown(r):
        m = {k: v for k, v in (r.get('metrics') or {}).items() if k in planner.GAUGES and isinstance(v, int)}
        if 'followers' not in m and lands(r): m |= {'followers': sum(lands(r).values()), 'least': True}
        return {'at': say(r.get('at'), 40), 'days': r.get('days'), 'source': say(r.get('source'), 20), **m}
    def weekly(l):
        if len(l) < 15: return l
        end = planner.moment(l[-1]['at']); keep = {((end - planner.moment(r['at'])).days // 7, r.get('days'), r.get('source')): r for r in l}
        return [r for r in l if r is l[0] or any(r is k for k in keep.values())]
    for p in pids:
        if p not in st.projects(): continue
        mine = {(str(a.get('platform')).lower(), publish.handle(a).lower()): a for a in rows(load(st.state / p / 'channels.json', {}).get('accounts')) if a.get('status') == 'verified'}
        for x in planner.growth(st, p):
            k = (x['platform'], x['handle'].lower()); a = mine.get(k, {}); rank = (len(x['rows']), bool(a.get('socialId')))
            if k in best and best[k][0] >= rank: continue
            c = next((lands(r) for r in reversed(x['rows']) if lands(r)), {}); told = [r for r in x['rows'] if lands(r) or any(isinstance((r.get('metrics') or {}).get(k), int) for k in ('followers', 'views', 'likes'))] or x['rows']
            best[k] = (rank, {'project': p, 'platform': x['platform'], 'handle': say(x['handle'], 60), 'url': say(a.get('url'), 200), 'read': len(told), 'rows': [shown(r) for r in weekly(told)[-60:]],
                              **({'where': {'of': len(c), 'sum': sum(c.values()), 'top': sorted(c.items(), key=lambda y: (-y[1], y[0]))[:5], 'home': [(h, c.get(h)) for h in planner.market_lands(load(st.state / p / 'board.json', {}).get('market'))]}} if c else {})})
    return [x for _, x in best.values()] or None


def made(pid):
    """محاولات كل عمل وسبب إعادته، والدروس السابقة التي طُبّقت عليه، واستهلاكه: ما صرفه من صنعه على كلود وعلى Codex، وnear حصّته من وقت المدير."""
    import together
    from tools import claude_use, learn
    out = learn.works(pid); of = lambda k: k.split('/', 1) if k.startswith(pid + '/') else ('', ''); shown_ = [v['id'] for v in rows(load(home().parent / pid / 'board.json', {}).get('videos')) if v.get('id')]
    for who in ('claude', 'codex'):
        d = load(home() / (who + '.json'), {})
        for k, n in claude_use.per_work(d).items():
            if w := of(k)[1]: out.setdefault(w, dict(tries=[], lessons=[]))[who] = n
        for k, n in (d.get('near') or {}).items():                                  # الحجز للعمل بلغتيه: حصّته على أول لغة منه، ولا تتكرّر
            if w := of(k)[1]: out.setdefault(next((v for v in shown_ if together.base(v) == w), w), dict(tries=[], lessons=[]))['near'] = dict(calls=round(n['calls']), total=round(claude_use.total(n)), read=round(n['read']))
    return {w: {**{k: x[k] for k in ('claude', 'codex', 'near') if x.get(k)}, 'tries': [{**{k: r[k] for k in ('at', 'step', 'n', 'ok', 'lang') if k in r}, **pick(r, why=300)} for r in x['tries']], 'lessons': [pick(r, id=60, text=300, how=240, at=40) for r in x['lessons']]} for w, x in out.items()}


def project(pid):
    return {k: v for k, v in dict(tries=part('المحاولات', made, pid), access=part('الوصول', access, pid), knowledge=part('المعرفة', knowledge, pid), performance=part('النتائج', results, pid)).items() if v}


# ── الاستوديو كله ──
def services(pids):
    """من `integrations.board_data` وحده، ومنه اللوحة وأمر `list` معاً."""
    import integrations
    return [{**pick(s, id=60, service=80, kind=20, status=20, checkedAt=40, note=260, role=200), 'needs': [say(x, 160) for x in s['needs']][:10], 'project': '' if s['project'] == 'studio-overview' else s['project'],
             'can': [say(x, 20) for x in s['can']][:12], 'saved': s['saved'], 'open': s['open']} for p in ['studio-overview', *pids] for s in part('الخدمات', integrations.board_data, [p]) or []]


def bridges(pids):
    """جاهزية الربط القادم، من `integrations.bridges` نفسه الذي يطبعه `ready`."""
    import integrations
    return [{**pick(b, id=20, name=80, state=20), 'done': [say(x, 200) for x in b['done']][:6], 'need': [say(x, 200) for x in b['need']][:6]} for b in integrations.bridges(pids)]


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
    ahead = [{**pick(x, title=160, project=60, kind=20, start=20, end=20, state=30, why=220, item=60), **({'late': True} if x.get('late') else {}), **({'of': x['of']} if x.get('of') else {})} for x in rows(c.get('items'))][:80]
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


def used(pids):
    """سجل التشغيل الفعلي (tools/runs.py): أعداد كل نوع، وآخر أربعة عشر يوماً، وأحدث التشغيلات. الأعداد من الملف كله لا من المعروض."""
    import collections, datetime as dt
    from tools import runs
    data = runs.rows()
    if not data: return None
    today = dt.datetime.now(runs.TZ).date(); span = [(today - dt.timedelta(i)).isoformat() for i in range(13, -1, -1)]; by = collections.Counter((r['at'][:10], r.get('mode')) for r in data)
    count = lambda k: collections.Counter(r.get(k) for r in data if r.get(k)); names = {**{p: p for p in pids}}
    return {'at': data[-1]['at'], 'since': data[0]['at'], 'total': len(data), 'modes': {m: count('mode').get(m, 0) for m in runs.MODES}, 'bad': sum(r.get('result') in ('failed', 'killed', 'space') for r in data), 'credits': sum(r.get('credits') or 0 for r in data), 'seconds': round(sum(r.get('seconds') or 0 for r in data)),
            'days': [{'day': d, **{m: by[d, m] for m in runs.MODES}} for d in span], 'projects': [{'project': p, 'n': n} for p, n in count('project').most_common(22) if p in names],
            'rows': [{**pick(r, at=40, name=60, op=20, who=20, mode=12, result=12, engine=40, kind=10, item=80), 'project': r.get('project') if r.get('project') in names else '', 'assumed': bool(r.get('byDefault')), 'seconds': r.get('seconds'), 'credits': r.get('credits')} for r in reversed(data[-150:])]}


def money():
    c = load(home() / 'cost.json', {})
    if not c:
        return None
    if isinstance(c.get('cap'), dict): c['cap'] = {k: v for k, v in c['cap'].items() if k != 'words'}      # كلام المالك لا يخرج من الذاكرة
    keep = {k: c[k] for k in ('at', 'credits', 'wasted', 'reusable', 'balance', 'limit', 'cap', 'proposed', 'resets', 'waste', 'missing', 'unknown', 'outside', 'days', 'render', 'models', 'watch') if k in c}
    return json.loads(json.dumps(keep, ensure_ascii=False)) if len(json.dumps(keep, ensure_ascii=False)) < 20000 else {k: v for k, v in keep.items() if not isinstance(v, (list, dict))}


def health():
    d = load(home() / 'health.json', {})
    return {'at': say(d.get('at'), 40), 'rows': [pick(r, name=60, state=10, note=220) for r in rows(d.get('rows'))]} if rows(d.get('rows')) else None


def life(pids):
    """عدد أعمال كل مشروع في كل مرحلة، وما يحتاج تحديثاً باسمه."""
    import planner, publish
    st, out = publish.Studio(), []
    for p in pids:
        if p not in st.projects(): continue
        got = planner.lifecycle(st, p); n = {}
        for r in got: n[r['stage']] = n.get(r['stage'], 0) + 1
        out.append({'project': p, 'count': {k: n[k] for k in planner.STAGES if k in n}, 'refresh': [{'title': say(r['title'], 90), 'why': say(r['why'], 160)} for r in got if r['stage'] == 'يُحدَّث'][:12]})
    return out


def returns(pids):
    """ما كلّفه كل عمل وما رجع منه. الغائب يبقى غائباً: لا يُكتب صفر مكان «لم يُقَس»."""
    import planner, publish
    st, out = publish.Studio(), []
    for p in pids:
        if p not in st.projects(): continue
        got = planner.roi(st, p); names = {v.get('id'): v.get('title') for v in rows(load(st.root / 'studio-state' / p / 'board.json', {}).get('videos'))}
        if got: out.append({'project': p, 'spent': sum(r['credits'] or 0 for r in got), 'wasted': sum(r['wasted'] or 0 for r in got), 'works': len(got), 'measured': sum(r['views'] is not None for r in got),
                            'rows': [{**{k: (say(v, 80) if k == 'item' else v) for k, v in r.items() if v is not None}, **({'title': say(names[r['item']], 120)} if names.get(r['item']) else {})} for r in got[:12]]})
    return out


ROLES = ('director', 'research', 'rivals', 'social', 'trends', 'writer', 'script', 'voice', 'designer', 'producer', 'editor', 'reviewer', 'publish', 'analyst')


def staff(pids):
    """كل موظف: اختصاصه من تعريفه، وعمله من سجل الفريق، وامتحانه من staff.json الذي يكتبه المدير بعد اختباره."""
    import board, re
    from pathlib import Path
    book, exam, out = {}, load(home() / 'staff.json', {}), []
    for p in pids:
        for f in (board.state() / p / 'work').glob('*.json') if (board.state() / p / 'work').is_dir() else []:
            e = load(f, {})
            if isinstance(e, dict) and e.get('role') and e.get('at'): book.setdefault(e['role'], []).append({**e, 'project': p})
    now_ = rows(__import__('cycle').desks()['doing'])
    for role in ROLES:
        f = Path(__file__).resolve().parent / '.claude' / 'agents' / f'studio-{role}.md'; text = f.read_text(encoding='utf-8') if f.is_file() else ''
        head = dict(re.findall(r'^(description|tools): *"?(.*?)"?$', text, re.M)); mine = sorted(book.get(role, []), key=lambda e: str(e['at']), reverse=True); x = exam.get(role) if isinstance(exam.get(role), dict) else {}
        out.append({'id': role, 'about': say(head.get('description'), 320), 'tools': [say(t, 30) for t in (head.get('tools') or '').split(',') if t.strip()], 'skills': [say(s, 60) for s in x.get('skills') or []][:16],
                    'duties': [say(s, 160) for s in x.get('duties') or []][:8], 'limits': [say(s, 160) for s in x.get('limits') or []][:6], 'count': len(mine), 'projects': len({e['project'] for e in mine}), 'last': say(mine[0]['at'], 40) if mine else '',
                    'week': sum(str(e['at'])[:10] >= str(__import__('datetime').date.today() - __import__('datetime').timedelta(7)) for e in mine), 'blocked': [{'title': say(e.get('title'), 120), 'project': e['project'], 'at': say(e['at'], 40)} for e in mine if e.get('status') == 'blocked'][:6],
                    'done': [{'title': say(e.get('title'), 120), 'project': e['project'], 'at': say(e['at'], 40)} for e in mine if e.get('status') == 'done'][:10], 'decisions': [{'text': say(e.get('decision') or e.get('recommendation'), 220), 'project': e['project'], 'at': say(e['at'], 40)} for e in mine if e.get('decision') or e.get('recommendation')][:6],
                    'doing': [pick(d, what=160, project=60, since=40, tool=80) for d in now_ if d.get('who') == role][:4],
                    'exam': {**pick(x, at=40, task=240, verdict=30, note=400), 'score': x.get('score'), 'good': [say(s, 160) for s in x.get('good') or []][:8], 'bad': [say(s, 200) for s in x.get('bad') or []][:8]} if x.get('at') else None})
    return out


def ops(pids, stages=None):
    """ماذا يجري، ومن، وبماذا، وما التالي، ولماذا توقف. من now.json (يكتبه `cycle.py doing`) والطابور ومراحل الأعمال، لا من تقدير."""
    import cycle, board
    from tools import due
    d = cycle.desks(); q = cycle.load(); wait = [x for x in q['queue'] if x['status'] == 'queued']
    order = sorted(wait, key=lambda x: (x['priority'] != 'urgent', x.get('seq', 0)))
    done = {}; total = {}
    for r in stages or life(pids) or []:
        n = r['count']; total[r['project']] = sum(v for k, v in n.items() if k != 'مؤرشف'); done[r['project']] = total[r['project']] - n.get('مخطَّط', 0) - n.get('موقوف', 0)
    return {'at': say(d.get('at'), 40), 'stopped': bool(q['stopped']), 'scope': due.scope(q), 'why': say(d.get('why'), 240), 'doing': [pick(x, what=200, who=30, tool=100, project=60, since=40, worker=20) for x in rows(d.get('doing'))][:20], 'finished': [pick(x, what=200, who=30, project=60, at=40, result=240) for x in rows(d.get('finished'))][-20:][::-1],
            'halted': [pick(x, what=200, why=260, project=60) for x in rows(d.get('halted'))][:20] + [{'what': say(x['task'], 200), 'why': say(x.get('why') or 'محجوبة', 260), 'project': x['project']} for x in q['queue'] if x['status'] == 'blocked'][:10],
            'next': [{'what': say(x['task'], 200), 'project': x['project'], 'why': say(x.get('why'), 200), 'urgent': x['priority'] == 'urgent', **({'for': say(x['for'], 20)} if x.get('for') else {})} for x in order[:12]], 'waiting': len(wait), 'closed': sum(x['status'] == 'done' for x in q['queue']),
            'progress': [{'project': p, 'done': done[p], 'total': total[p]} for p in pids if total.get(p)]}


STATE_OF = {'production': 'مستخدمة إنتاجياً', 'lab': 'مختبرة تجريبياً', 'unused': 'لم تُستخدم', 'setup': 'تحتاج إعداداً', 'blocked': 'تواجه عائقاً تقنياً'}


def kit():
    """صفحة لكل مهارة ومحرك وأداة، من kit.json (نتائج الفحص المستقل) وبطاقات المختبر وسجل الاستعمال uses.json."""
    import lab as book
    from tools import runs
    d, used, cards, ran = load(home() / 'kit.json', {}), {}, {}, runs.tally(runs.rows())
    for u in rows(load(home() / 'uses.json', [])): used.setdefault(u.get('name'), []).append(u)
    for c in book.cards(): cards.setdefault(c.get('name'), []).append(c)
    out = []
    for x in rows(d.get('rows')):
        u = sorted(used.get(x.get('name'), []), key=lambda r: str(r.get('at')), reverse=True); t = sorted(cards.get(x.get('name'), []), key=lambda r: str(r.get('at')), reverse=True)
        r = ran.get(x.get('name')) or ran.get('lux/' + str(x.get('name'))); state = 'production' if r and r['production'] else x.get('state') or ('production' if u else 'lab' if t or x.get('result') else 'unused')
        out.append({**pick(x, name=80, kind=20, title=120, does=400, how=500, source=120, url=300, license=80, version=60, value=300, quality=240, cost=160, runs=20, overlap=300, result=40, reason=300, tested=500, checkedAt=20, updatedAt=20, whyNot=300, safety=60, limit=300, opens=200), 'state': state, 'log': r and {**{k: r[k] for k in ('production', 'test', 'upkeep', 'bad', 'credits', 'last')}, 'seconds': round(r['seconds'])}, 'staff': [say(s, 30) for s in x.get('staff') or []][:14], 'fields': [say(s, 60) for s in x.get('fields') or []][:8],
                    'projects': [say(s, 60) for s in x.get('projects') or []][:22], 'deps': [say(s, 80) for s in x.get('deps') or []][:10], 'uses': len(u), 'last': say(u[0].get('at'), 40) if u else '', 'works': [pick(r, project=60, item=100, what=200, at=40) for r in u[:12]],
                    'tests': [pick(c, at=20, question=240, result=20, found=420, verdict=20, next=240, use=300) for c in t[:4]], 'shot': x['shot'] if str(x.get('shot') or '').startswith('data:image/') and len(x['shot']) < 60000 else ''})
    return {'at': say(d.get('at'), 40), 'rows': out} if out else None


def memory(pids):
    """ذاكرة كل مشروع بأعدادها وآخر تحديثها، والنسخ والاستعادة، وما تغيّر بسبب كلام المالك."""
    import board, datetime as dt, re
    copies, last = rows(load(board.state() / 'backups.json', [])), {}
    for r in copies: last[r.get('part')] = r if str(r.get('at')) >= str(last.get(r.get('part'), {}).get('at', '')) else last[r['part']]
    names = {'state': 'الذاكرة والحزم والنصوص', 'voice': 'الأصوات', 'brand': 'الشعارات والخطوط', 'goods': 'عبوات المنتجات', 'work': 'كود المشاهد', 'assets': 'خامات المشاهد', 'scenes': 'خلفيات البوستات'}
    out = []
    for p in pids:
        d = board.state() / p; mem = (d / 'MEMORY.md').read_text(encoding='utf-8') if (d / 'MEMORY.md').is_file() else ''; k = load(d / 'knowledge.json', {}); fam = load(d / 'family.json', {})
        files = [f for f in d.rglob('*') if f.is_file()] if d.is_dir() else []; look = fam.get('look') if isinstance(fam.get('look'), dict) else {}
        said = [say(m, 220) for m in re.findall(r'«([^»]{8,200})»', mem)]
        out.append({'project': p, 'files': len(files), 'at': say(max((str(e.get('at', '')) for e in (load(f, {}) for f in (d / 'work').glob('*.json')) if isinstance(e, dict)), default='') if (d / 'work').is_dir() else '', 40)      # آخر حدث مسجّل، لا وقت الملف: الاستعادة تجدّد أوقات الملفات كلها
                    , 'known': sum(e.get('status') == 'live' for e in rows(k.get('entries'))), 'limits': [say(e.get('title'), 120) for e in rows(k.get('entries')) if e.get('kind') == 'limit' and e.get('status') == 'live'][:8],
                    'decisions': list(dict.fromkeys(s for s in said if s))[:10], 'font': say((look.get('font') or {}).get('ar'), 60), 'templates': [say(t.get('name'), 60) for t in rows(look.get('templates'))], 'colors': [c for c in (fam.get('palette') or {}).values() if re.fullmatch(r'#[0-9A-Fa-f]{6}', str(c))][:8]})
    return {'projects': out, 'copies': [{'name': names.get(k, k), 'at': say(r.get('at'), 40), 'files': r.get('files'), 'bytes': r.get('bytes')} for k, r in last.items() if k in names], 'restore': pick(load(home() / 'restore.json', {}), at=40, result=30, note=500)}


def rules(pids):
    """الالتزام التسويقي: كم حزمة تمرّ، وما أكثر ما ينبّه عليه الحارس، بلا نصّ الحزمة."""
    import collections, publish, re
    st, out = publish.Studio(), []
    for p in pids:
        if p not in st.projects(): continue
        n, why, total = collections.Counter(), collections.Counter(), 0
        for _, _, _, found in st.judged(p):
            total += 1
            n['refused' if any(f.level == publish.NO for f in found) else 'clean'] += 1
            for kind in sorted({re.split('[«:(]', f.why)[0].strip()[:60] for f in found}): why[kind] += 1
        if total: out.append({'project': p, 'packs': total, 'refused': n['refused'], 'clean': n['clean'], 'top': [{'why': say(k, 80), 'n': v} for k, v in why.most_common(5)]})
    return out


def growth():
    return [{**pick(p, title=120, state=20, note=260), 'steps': [pick(s, title=160, state=20, note=220, at=20) for s in rows(p.get('steps'))]} for p in rows(load(home() / 'development.json', []))]


def learning(pids):
    from tools import learn
    return learn.data(pids)


def claude():
    from tools import claude_use
    return claude_use.data()


def codex():
    from tools import codex_use
    return codex_use.data()


def crew():
    """من يعمل على الاستوديو: كل عامل ومنصّته، وهل هو حاضر، ومهمته، وما حجزه. لا شيء حين لا شغل مشترك."""
    import cycle, together
    from tools import equip
    t = together.read(home() / 'together.json'); q = cycle.raw(); names = {x['id']: x for x in q['queue']}; lock = {n: x['lock'] for n, x in (q.get('at') or {}).items() if x.get('lock')}; out = []
    titled = {(r.get('project'), r.get('topic')): r['title'] for r in rows(load(home().parent / 'images.json', [])) if r.get('title') and r.get('lang', 'ar') == 'ar'}
    # المالك يقرأ اسم العمل، لا مسار ملف تكليفه على جهاز العامل
    held_as = lambda k, c: {'title': say(titled.get(tuple(k.split('/', 1))), 120), 'what': '' if re.search(r'/\S+\.\w+', str(c.get('what') or '')) else say(c.get('what'), 120)}
    for n, w in t['workers'].items():
        held = [(k, c) for k, c in t['claims'].items() if c['by'] == n]; job = lock.get(n)
        if w.get('left') and not held and not job: continue
        out.append({'id': say(n, 20), 'platform': say(w.get('platform'), 20), 'state': 'left' if w.get('left') else 'away' if together.gone(t, n) else 'here', 'at': say(w.get('at'), 40), 'done': sum(x['by'] == n for x in t['done']), **({'can': [k for k in equip.ABLE if k in w['can']]} if 'can' in w else {}),
                    **({'job': {'what': say(names.get(job['task'], job)['task'], 200), 'project': job.get('project', ''), 'since': say(job.get('since'), 40)}} if job else {}),
                    'works': [{'project': k.split('/')[0], 'work': say(k.split('/', 1)[1], 80), **held_as(k, c), 'since': say(c['at'], 40)} for k, c in held][:12]})
    return out or None


def checks():
    """الفحص الخفيف قبل كلود، والرفع الذي يعيده السكربت، ومطابقة Drive، واختبارات الاستئناف كما سُجّلت أوقاتها."""
    from tools import due, uploads
    tests = [pick(x, way=80, woke=160, note=300, start=40, enter=40, fired=40, arrived=40, picked=40) | {'ok': bool(x.get('ok')), **({'delay': x['delay']} if isinstance(x.get('delay'), int) else {})} for x in rows(load(home() / 'resume-test.json', {}).get('rows'))][-6:][::-1]
    return {k: v for k, v in dict(due=due.data(home()), uploads=uploads.data(), resume=tests).items() if v} or None


def hub(pids):
    once = part('دورة الحياة', life, pids)      # تحتاجها صفحتان، وتُحسب مرة
    out = dict(services=part('الخدمات', services, pids), bridges=part('الجاهزية', bridges, pids), lab=part('المختبر', lab), craft=part('المراجع', craft), tools=part('الأدوات', tools), calendar=part('التقويم', calendar, pids), notes=part('الملاحظات', notes), quality=part('الجودة', quality), cost=part('التكلفة', money), runs=part('سجل التشغيل', used, pids), health=part('الصحة', health), learn=part('التعلّم', learning, pids), claude=part('استهلاك كلود', claude), codex=part('استهلاك Codex', codex), crew=part('العمّال', crew), checks=part('الفحص الخفيف', checks), life=once, roi=part('العائد', returns, pids), fans=part('نمو الحسابات', fans, pids), staff=part('الموظفون', staff, pids), ops=part('غرفة العمليات', ops, pids, once), kit=part('مركز المهارات', kit), memory=part('الذاكرة', memory, pids), rules=part('الالتزام', rules, pids), growth=part('التطوير', growth))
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
    from tools import runs; runs.start(__file__)
    main()
