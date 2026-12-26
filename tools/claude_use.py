"""استهلاك كلود الفعلي من سجل الجلسة على هذا الجهاز: أرقام فقط، ولا يُقرأ كلام.

    python3 tools/claude_use.py              يقرأ ما جدّ منذ آخر مرة ويطبع الملخّص
    python3 tools/claude_use.py link AGENT PROJECT/VIDEO… [--card]   أي أعمال صنعها وكيل بعينه، و--card إن بدأ من بطاقة وتسليم، فتُقارن الطريقتان
    python3 tools/claude_use.py links        يربط من سبق بأعماله من أمر بطاقته، والجديد يُربط وحده
    python3 tools/claude_use.py heads        يقيّد ما وصل كل وكيل سابق في أول نداء، من رأس سجله
    python3 tools/claude_use.py compare اسم=AGENT…   موظفون جنباً إلى جنب: مستوى التفكير الذي عملوا به فعلاً كما كتبه السجل، وكلفتهم، ودقائق تفكيرهم

كلود كود يكتب مع كل نداء أربعة أعداد: إدخال جديد، وكتابة ذاكرة مؤقتة، وقراءة منها، وخرج. تُلتقط هذه الأعداد ووقتها ومعرّف النداء
وما أيقظه (المالك، أو وكيل انتهى، أو مهمة خلفية، أو المجدوِل) بمطابقة على البايتات. لا يُحفظ من السجل نصّ. ورأس سجل الوكيل وحده
(ما وصله قبل أول نداء) يُفكّ ليؤخذ طول كل جزء: تعليمات المستودع، والأدوات، والمهارات، والتكليف (طلبه المالك ٢٥ ديسمبر ٢٠٢٦).
يُحفظ المجموع لكل يوم في studio-state/studio-overview/claude.json، ومواضع القراءة في .studio-local وحدها.

ما لا يعرفه هذا الملف ولا يُخمَّن: نسبة الاشتراك المستهلكة وما يقابلها من مال. تُكتب «غير متاح»، ومكانها إعدادات كلود، صفحة الاستهلاك.
"""
import json, os, re, sys
from pathlib import Path

if __name__ == '__main__': sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import board
from tools import meter

LOGS = Path(os.environ.get('CLAUDE_CONFIG_DIR') or Path.home() / '.claude') / 'projects'
KEYS = ('calls', 'fresh', 'write', 'read', 'out')
CAUSES = {'owner': 'رسالة منك', 'agent': 'وكيل أنهى عمله', 'background': 'مهمة خلفية أو مراقب', 'schedule': 'المجدوِل', 'other': 'غير ذلك'}
# نسب الأسعار الرسمية إلى سعر الإدخال (platform.claude.com، صفحة الأسعار، رُصدت ٢٥ ديسمبر ٢٠٢٦): كتابة خمس دقائق ١٫٢٥، وكتابة ساعة ٢، وقراءة ٠٫٠٥، وخرج ٥.
# عدد الوحدات وحده يضلّل: ٩٠٪ منه قراءة رخيصة، والغالي الكتابة والخرج. المدير يكتب بكاش الساعة، والوكلاء بكاش خمس الدقائق
PRICE = dict(fresh=1, write=1.25, read=.05, out=5); HOUR = 2
COLD = 200_000                       # نداء كتب أكثر من هذا في الذاكرة المؤقتة أعاد قراءة المحادثة كلها من الصفر
SENT = dict(instructions='rules', deferred_tools_delta='tools', mcp_instructions_delta='tools', deferred_tools_record='tools', skill_listing='skills')      # تعليمات المستودع، وأسماء الأدوات وشروحها، وقائمة المهارات
ID = re.compile(rb'"id":"(msg_[A-Za-z0-9_-]+)"')
AT = re.compile(rb'"timestamp":"([0-9T:.-]+Z?)"')
NUM = {k: re.compile(rb'"%s":(\d+)' % f) for k, f in dict(fresh=b'input_tokens', write=b'cache_creation_input_tokens', read=b'cache_read_input_tokens', out=b'output_tokens').items()}
ORIGIN = re.compile(rb'"origin":\{"kind":"([a-z-]+)"(.{0,200})', re.S)
TURN = re.compile(rb'"turnOrigin":"([a-z_]+)"')
CARD = re.compile(rb'lab\.py card ([a-z0-9-]+) (?:(?!lab\.py)[^\n]){0,1500}?--work ([a-z0-9][a-z0-9_-]+)|lab\.py handoff ([a-z0-9-]+) ([a-z0-9][a-z0-9_-]+) --stage')      # أمر البطاقة أو التسليم: لأي عمل
LEVEL, THINK = re.compile(rb'"perTurnEffort":"([a-z]+)"'), re.compile(rb'"thinkingDurationMs":(\d+)')


def folder(root=None):
    """مجلد سجلات هذا المستودع كما يسمّيه كلود كود."""
    return LOGS / re.sub(r'[^A-Za-z0-9]', '-', str((root or meter.ROOT).resolve()))


def cause(line, was):
    """ما بدأ هذا الدور، من وسوم السطر لا من نصّه. None إن لم يبدأ السطر دوراً."""
    t = TURN.search(line)
    if not t: return None
    t = t[1].decode(); o = ORIGIN.search(line)
    if t == 'human': return 'owner'
    if t == 'peer': return 'agent'
    if t == 'task_notification': return ('background' if b'"producer"' in o[2] else 'schedule') if o else was if was in ('background', 'schedule') else 'background'      # بعد ضغط المحادثة يبقى الدور على سببه الأول
    return 'other'


def cards(line):
    """الأعمال التي فُتحت لها بطاقة أو سُجّل تسليم في هذا السطر، من نصّ الأمر وحده."""
    return [f'{a or c}/{b or e}' for a, b, c, e in ((x.decode() for x in m) for m in CARD.findall(line))]


def linked(f, at=0, most=8_000_000):
    """عمل الوكيل من سجله: ما فتح بطاقته أو سجّل تسليمه بنفسه. ومن لا يشغّل أوامر (المراجع) فمن البطاقة التي وصلته في تكليفه.
    يُقرأ ما جدّ بعد at وحده، وأول السجل عند ربط من سبق: البطاقة أول ما يفعله الوكيل، والسجل قد يبلغ مئة ميغابايت."""
    own, given = [], []
    with open(f, 'rb') as h:
        h.seek(at)
        for line in h:
            if h.tell() - at > most: break
            if b'lab.py ' not in line: continue
            if b'"type":"tool_use"' in line: own += cards(line)
            elif not at and b'"type":"user"' in line and b'"tool_result"' not in line: given += cards(line)
    return [w for w in dict.fromkeys(own or given) if (board.state() / w.split('/')[0] / 'board.json').is_file()]


def put(d, t, n, sub, who=''):
    """نداء واحد في يومه: للمدير أو للوكلاء، وللعامل الذي أجراه حين يعمل أكثر من عامل."""
    x = d['days'].setdefault(day(t), {}); add(x.setdefault('agents' if sub else 'main', {}), n)
    if who: add(x.setdefault('by', {}).setdefault(who, {}), n)
    return x


def shared(d, t, n, open_):
    """حصّة المدير من أعمال كانت محجوزة له لحظة النداء، بالتساوي بينها. تقدير بالوقت، ويُقال كذلك."""
    now_ = [w for w, a, b in open_ if a <= t[:19] and (not b or t[:19] <= b)]
    for w in now_: x = d.setdefault('near', {}).setdefault(w, dict.fromkeys(KEYS, 0)); [x.__setitem__(k, round(x[k] + (1 if k == 'calls' else n[k]) / len(now_), 3)) for k in KEYS]


def scan(path, at, seen, was=''):
    """يقرأ ما زاد على الملف من البايت at. يعيد (الموضع الجديد، النداءات {معرّف: (وقت، سبب، أعداد)}، بدايات الأدوار [(وقت، سبب)]، السبب الأخير)."""
    calls, turns = {}, []
    with open(path, 'rb') as f:
        f.seek(at)
        for line in f:
            if not line.endswith(b'\n'): break                      # سطر لم تكتمل كتابته بعد
            at += len(line)
            if b'"usage":{' in line and b'"type":"assistant"' in line:
                i, t = ID.search(line), AT.search(line); u = line[line.rindex(b'"usage":{'):]
                if i and t and i[1] not in seen: calls[i[1]] = (t[1].decode(), was, {k: int(m[1]) if (m := r.search(u)) else 0 for k, r in NUM.items()})      # الرسالة تُكتب على أسطر، وآخرها أكملها
            elif b'"turnOrigin"' in line and b'"type":"user"' in line:
                c = cause(line, was); t = AT.search(line)
                if c: was = c; turns.append((t[1].decode() if t else '', c))
    return at, calls, turns, was


def add(into, n):
    into['calls'] = into.get('calls', 0) + 1
    for k in KEYS[1:]: into[k] = into.get(k, 0) + n[k]


def day(t):
    import datetime as dt
    return dt.datetime.fromisoformat(t.replace('Z', '+00:00')).astimezone(board.TZ).date().isoformat()


def update(root=None):
    """يضيف ما جدّ إلى المجموع. المواضع والمعرّفات في .studio-local، فجهاز آخر يبدأ سجله ولا يمحو سابقه."""
    home = folder(root); keep = meter.STATE / 'claude-use.json'; out = board.state() / 'studio-overview' / 'claude.json'
    if not home.is_dir(): return board.read(out, {})
    import together
    who = together.me(); mine = together.spans() if who else []
    with board.locked('claude-use'):
        d = board.read(out, {}) or dict(days={}, agents={}, works={}, since=''); k = board.read(keep, {}) or dict(files={}, seen=[]); seen = {x.encode() for x in k['seen']}
        for f in sorted(home.rglob('*.jsonl')):
            name = str(f.relative_to(home)); s = k['files'].get(name) or dict(at=0, was='')
            if f.stat().st_size <= s['at']: continue
            sub = 'subagents' in f.parts; at, calls, turns, was = scan(f, s['at'], seen, s.get('was', '')); ctx = s.get('ctx', 0); seen |= set(calls)
            for t, c, n in calls.values():
                x = put(d, t, n, sub, who)
                if not sub:
                    shared(d, t, n, mine)
                    add(x.setdefault('why', {}).setdefault(c or 'other', {}), n)
                    if n['write'] > COLD: x['cold'] = x.get('cold', 0) + 1; x['coldWrite'] = x.get('coldWrite', 0) + n['write']
                    d['context'] = n['read'] + n['write'] + n['fresh']
                else:
                    a = d['agents'].setdefault(re.sub(r'^agent-', '', f.stem), {})
                    if 'parts' not in a: a.update(head(f), **({'by': who} if who else {}))      # ما وصله قبل أن يفتح شيئاً
                    add(a, n)
                    if late(n, ctx):
                        for y in (x, a): y['late'] = y.get('late', 0) + 1; y['lateWrite'] = y.get('lateWrite', 0) + n['write']
                ctx = n['fresh'] + n['write'] + n['read']
                if not d['since'] or t < d['since']: d['since'] = t
            k['files'][name] = dict(at=at, was=was, ctx=ctx)
            if sub and (w := linked(f, s['at'])): tie(d, re.sub(r'^agent-', '', f.stem), w, True)
            if not sub:
                for t, c in turns:
                    if t: x = d['days'].setdefault(day(t), {}).setdefault('turns', {}); x[c] = x.get(c, 0) + 1
        k['seen'] = [x.decode() for x in seen]; board.write(keep, k); d['at'] = board.now().isoformat(); d['days'] = dict(sorted(d['days'].items())[-120:]); board.write(out, d)
    return d


def tie(d, agent, works, card):
    d.setdefault('works', {})[agent] = sorted({*d['works'].get(agent, []), *works})
    if card: d['carded'] = sorted({*d.get('carded', []), agent})


def link(agent, works, card=False):
    """يقيّد أعمال وكيل. استهلاكه يُقسم عليها بالتساوي حين تتعدّد، ويُقال ذلك."""
    out = board.state() / 'studio-overview' / 'claude.json'
    for w in works:
        if not re.fullmatch(r'[a-z0-9-]+/[a-z0-9_-]+', w) or not (board.state() / w.split('/')[0] / 'board.json').is_file(): raise ValueError(f'العمل بصيغة PROJECT/VIDEO: {w}')
    with board.locked('claude-use'): d = board.read(out, {}) or dict(days={}, agents={}, works={}, since=''); tie(d, agent, works, card); board.write(out, d)
    return d['works'][agent]


def kind(f):
    """نوع الوكيل ووصفه من ملف التعريف الذي يكتبه كلود كود بجانب سجله."""
    m = board.read(f.with_name(f.stem + '.meta.json'), {}) or {}; return {k: str(m[v])[:80] for k, v in (('type', 'agentType'), ('what', 'description')) if m.get(v)}


def head(f):
    """ما وصل الوكيل في أول نداء، من رأس سجله: التوكنات، وأطوال ما سبقها بالحروف بحسب نوعها (تعليمات، وأدوات، ومهارات، وتكليف). أطوال لا كلام."""
    parts = {}
    with open(f, 'rb') as h:
        for line in h:
            if b'"usage":{' in line and b'"type":"assistant"' in line:
                u = line[line.rindex(b'"usage":{'):]; n = {k: int(m[1]) if (m := r.search(u)) else 0 for k, r in NUM.items()}; t = AT.search(line)
                return dict(first=n['fresh'] + n['write'] + n['read'], at=t[1].decode() if t else '', parts=parts, **kind(f))
            try: x = json.loads(line)
            except ValueError: continue
            v = x.get('attachment'); k = SENT.get(v.get('type')) if isinstance(v, dict) else 'task' if x.get('type') == 'user' else None      # يُفكّ رأس السجل وحده، ويؤخذ طوله ثم يُترك
            if k: parts[k] = parts.get(k, 0) + len(json.dumps(v if k != 'task' else (x.get('message') or {}).get('content'), ensure_ascii=False))
    return {}


def span(agent, since='', until='', root=None):
    """استهلاك وكيل بين وقتين، لمقارنة المرحلة نفسها: مونتاج كان في آخر محادثة طويلة بمونتاج بدأ من تسليم."""
    f = next(iter(folder(root).rglob(f'subagents/**/agent-{agent}.jsonl')), None); n = {}
    for t, _, x in (scan(f, 0, set())[1].values() if f else ()):
        if t >= since and (not until or t < until): add(n, x)
    return n


def one(agent, root=None):
    """عمل وكيل واحد كما كتبه سجله: مستوى التفكير الذي عمل به فعلاً (لا ما طُلب له)، وكلفته، وزمن تفكيره، وأطول خطوة، وكم مرة ماتت ذاكرته المؤقتة."""
    f = next(iter(folder(root).rglob(f'subagents/**/agent-{agent}.jsonl')), None)
    if not f: raise ValueError(f'لا سجل لهذا الوكيل: {agent}')
    n, ctx, lost, think, levels, at = {}, 0, 0, {}, set(), []
    for t, _, x in scan(f, 0, set())[1].values(): add(n, x); lost += late(x, ctx); ctx = x['fresh'] + x['write'] + x['read']
    with open(f, 'rb') as h:
        for line in h:
            i, tail = ID.search(line), line[line.rfind(b'"usage":{'):]; at += [m.decode() for m in AT.findall(tail)[-1:]]      # الحقول التي تعنينا بعد الرسالة، فلا يُقرأ ما فيها
            if b'"type":"assistant"' not in tail or not i: continue
            if m := LEVEL.search(tail): levels.add(m[1].decode())
            if m := THINK.search(tail): think[i[1]] = think.get(i[1], 0) + int(m[1]) / 1000
    import datetime as dt
    when = [dt.datetime.fromisoformat(x.replace('Z', '+00:00')) for x in at]
    return dict(level='/'.join(sorted(levels)) or 'غير مكتوب', cost=cost(n), late=lost, think=sum(think.values()), longest=max(think.values(), default=0), seconds=(max(when) - min(when)).total_seconds() if when else 0, **n)


def total(n): return sum(n.get(k, 0) for k in KEYS[1:])


def cost(n, main=False):
    """الكلفة بوحدة سعر الإدخال: ما يساويه الاستهلاك لو كان كله إدخالاً جديداً. نسبة لا مال، فالاشتراك لا يعرض مقابلها."""
    return round(sum(n.get(k, 0) * (HOUR if main and k == 'write' else r) for k, r in PRICE.items()))


def late(n, before):
    """نداء ماتت قبله الذاكرة المؤقتة، فكُتبت المحادثة كلها من جديد: لم يقرأ معظم ما كان قبله، وكتب ما يقاربه."""
    return before > 20_000 and n['read'] < .6 * before and n['fresh'] + n['write'] > .5 * before


def per_work(d):
    """{المشروع/العمل: {calls, total, read, of}}: استهلاك الوكيل الذي صنعه، وof على كم عمل قُسم."""
    out = {}
    for agent, works in (d.get('works') or {}).items():
        n = (d.get('agents') or {}).get(agent)
        for w in works if n else []: x = out.setdefault(w, dict(calls=0, total=0, read=0, input=0, out=0, of=1)); x['calls'] += round(n['calls'] / len(works)); x['total'] += round(total(n) / len(works)); x['read'] += round(n['read'] / len(works)); x['input'] += round((n['fresh'] + n['write']) / len(works)); x['out'] += round(n['out'] / len(works)); x['of'] = max(x['of'], len(works))
    return out


def campaigns(d):
    """[عمل ومن معه]: فيلم وكاروسيله وستوريه مجموعة واحدة إن صنعها وكيل واحد أو أكملها من بعده. مجموع كل من عمل فيها، بلا قسمة بالتخمين.
    way: before بالطريقة السابقة، وafter ببطاقة وتسليم من أوله، وmixed بدأ بالسابقة وأكمله من بعده."""
    groups, A = [], d.get('agents') or {}
    for agent, works in (d.get('works') or {}).items():
        if agent not in A or not works: continue
        new = dict(works=set(works), agents=[agent])
        for g in [g for g in groups if g['works'] & set(works)]: groups.remove(g); new['works'] |= g['works']; new['agents'] += g['agents']
        groups.append(new)
    out = []
    for g in groups:
        a = [A[k] for k in g['agents']]; n = {k: sum(x.get(k, 0) for x in a) for k in KEYS}; lean = [k in (d.get('carded') or []) for k in g['agents']]
        out.append(dict(works=sorted(g['works']), agents=len(a), calls=n['calls'], input=n['fresh'] + n['write'], read=n['read'], out=n['out'], way='after' if all(lean) else 'mixed' if any(lean) else 'before'))
    return out


def firsts(d, days=2):
    """ما وصل الوكلاء في أول نداء خلال آخر يومين، بحسب نوعهم: الوسيط والعدد، وأطوال ما وصلهم بالحروف."""
    import statistics
    rows = [a for a in (d.get('agents') or {}).values() if a.get('first') and a.get('at')]; since = max((a['at'] for a in rows), default='')[:10]
    if not since: return []
    import datetime as dt
    since = (dt.date.fromisoformat(since) - dt.timedelta(days=days - 1)).isoformat(); by = {}
    for a in rows:
        if a['at'][:10] >= since: by.setdefault(a.get('type') or '', []).append(a)
    mid = lambda v: round(statistics.median(v))
    return sorted([dict(type=k, n=len(v), first=mid([a['first'] for a in v]), parts={p: mid([a['parts'].get(p, 0) for a in v if a.get('parts')] or [0]) for p in ('rules', 'tools', 'skills', 'task')}) for k, v in by.items()], key=lambda x: -x['first'])


def data(days=14):
    """للوحة. None إن لم يوجد سجل: تكتب الصفحة «غير متاح»."""
    d = board.read(board.state() / 'studio-overview' / 'claude.json', {})
    if not d.get('days'): return None
    last = dict(sorted(d['days'].items())[-days:]); sums = lambda who: {k: sum((x.get(who) or {}).get(k, 0) for x in last.values()) for k in KEYS}; main, agents = sums('main'), sums('agents')
    why = {c: {'turns': sum((x.get('turns') or {}).get(c, 0) for x in last.values()), **{k: sum(((x.get('why') or {}).get(c) or {}).get(k, 0) for x in last.values()) for k in KEYS}} for c in CAUSES}
    return dict(at=d['at'], since=d['since'], context=d.get('context'), main={**main, 'total': total(main)}, agents={**agents, 'total': total(agents)}, cold=sum(x.get('cold', 0) for x in last.values()), cost=dict(main=cost(main, True), agents=cost(agents), late=sum(x.get('late', 0) for x in last.values()), lateCost=round(PRICE['write'] * sum(x.get('lateWrite', 0) for x in last.values()))), coldWrite=sum(x.get('coldWrite', 0) for x in last.values()),
                why=[dict(cause=c, name=CAUSES[c], turns=n['turns'], calls=n['calls'], total=total(n)) for c, n in why.items() if n['calls'] or n['turns']],
                days=[dict(day=k, main=total(x.get('main') or {}), agents=total(x.get('agents') or {}), cost=cost(x.get('main') or {}, True) + cost(x.get('agents') or {}), calls=(x.get('main') or {}).get('calls', 0) + (x.get('agents') or {}).get('calls', 0)) for k, x in last.items()], share=None, first=firsts(d), compare=campaigns(d))


def links():
    """من سبق ولم يُربط بعمله: يُربط من أمر بطاقته في سجله. وما رُبط باليد يبقى كما هو."""
    out = board.state() / 'studio-overview' / 'claude.json'; d = board.read(out, {}) or {}; new = {}
    for f in folder().rglob('subagents/**/agent-*.jsonl') if d.get('agents') else ():
        if f.stem[6:] in d['agents'] and not (d.get('works') or {}).get(f.stem[6:]) and (w := linked(f)): new[f.stem[6:]] = w
    with board.locked('claude-use'):
        d = board.read(out, {}) or {}; [tie(d, a, w, True) for a, w in new.items()]
        if new: board.write(out, d)
    return len(new)


def main(argv):
    if argv[:1] == ['links']: print(f'رُبط {links()} وكيلاً بأعماله من بطاقاتهم'); return 0
    if argv[:1] == ['heads']:
        out = board.state() / 'studio-overview' / 'claude.json'; n = 0
        with board.locked('claude-use'):
            d = board.read(out, {})
            for f in sorted(folder().rglob('subagents/**/agent-*.jsonl')):
                a = d.get('agents', {}).get(f.stem[6:])
                if a: a.update(head(f)); n += 1
            board.write(out, d)
        print(f'قُيّد أول نداء لـ{n} وكيلاً'); return 0
    if argv[:1] == ['compare']:
        for x in argv[1:]:
            name, _, a = x.partition('='); r = one(a or name); print(f"{name}: مستوى {r['level']} · كلفة {r['cost'] / 1000:.0f} ألف · {r['calls']} نداء · خرج {r['out'] / 1000:.0f} ألف · تفكير {r['think'] / 60:.1f} د من {r['seconds'] / 60:.1f} (أطول خطوة {r['longest']:.0f} ث) · ذاكرة ماتت {r['late']}")
        return 0
    if argv[:1] == ['link']: print('قُيّد:', argv[1], '←', '، '.join(link(argv[1], [w for w in argv[2:] if w != '--card'], '--card' in argv))); return 0
    d = update(); g = data(); m = lambda n: f'{n / 1e6:.1f}م'
    if not g: print('غير متاح: لا سجل لكلود على هذا الجهاز'); return 0
    print(f"منذ {g['since'][:16]} · المدير {g['main']['calls']} نداء و{m(g['main']['total'])} وحدة (منها {m(g['main']['read'])} إعادة قراءة) · الوكلاء {g['agents']['calls']} نداء و{m(g['agents']['total'])}")
    c = g['cost']; both = c['main'] + c['agents'] or 1; print(f"بالكلفة حسب نسب الأسعار الرسمية: المدير {100 * c['main'] / both:.0f}% · الوكلاء {100 * c['agents'] / both:.0f}% · انتظار أطول من خمس دقائق: {c['late']} مرة كلفت {m(c['lateCost'])}")
    for x in g['days'][-2:]: print(f"  {x['day']}: كلفة {m(x['cost'])}")
    for x in g['why']: print(f"  {x['name']}: {x['turns']} دوراً · {x['calls']} نداء · {m(x['total'])}")
    print(f"أعاد قراءة المحادثة كلها من الصفر {g['cold']} مرة ({m(g['coldWrite'])}) · طول المحادثة الآن {m(g['context'] or 0)} · نسبة الاشتراك: غير متاح هنا"); return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try: sys.exit(main(sys.argv[1:]))
    except (ValueError, OSError) as e: sys.exit('توقف: ' + str(e))
