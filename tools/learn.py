"""حلقة التحسين الذاتي، وتُستدعى من lab.py: أخطاء، ودروس، وتحسينات، وتقييم.

الملفات: studio-overview/learn.json للعام، وstudio-state/PROJECT/learn.json لما يخصّ مشروعاً، فلا يقرأ مشروع درس غيره.
ثلاث قواعد لا يتجاوزها أحد: الخطأ لا يُغلق إلا باختبار شُغّل الآن ونجح أو بدليل موجود راجعه غير من أصلح،
والمتكرّر لا يُغلق إلا باختبار آلي، والتحسين لا يُعتمد إلا بقياسين قبل وبعد. وقرار المالك فوق كل درس.
"""
import hashlib, os, re, shlex, statistics, subprocess, sys, time
from pathlib import Path
import board, backup, studio
from tools import meter

KINDS = {'tool': 'أداة', 'staff': 'موظف', 'planning': 'تخطيط', 'execution': 'تنفيذ'}
STATES = {'open': 'مفتوح', 'fixed': 'مُصلَح ينتظر إعادة الاختبار', 'closed': 'مغلق بدليل'}
CHANGES = {'proposed': 'مقترح', 'tested': 'مقيس', 'adopted': 'معتمد', 'rejected': 'مرفوض', 'reverted': 'تُراجع عنه'}
SUBJECTS = {'skill': 'مهارة', 'tool': 'أداة', 'staff': 'موظف', 'workflow': 'سير عمل'}
ROLES = ('director', 'research', 'rivals', 'social', 'trends', 'writer', 'script', 'voice', 'designer', 'producer', 'editor', 'reviewer', 'publish', 'analyst')
OUTSIDE = ('skills/vendor/', '.agents/', 'node_modules/', 'motion/node_modules/', 'skills-lock.json')
PASS, TREND = 4, 6                                              # أقل درجة يعبر بها عمل، وأقل عدد تقييمات يُقال معه «تحسّن»
STOP = set('في من على إلى الى عن مع كل أو او ثم لا ما هذا هذه التي الذي the a of to and in on for'.split())


def need(ok, why):
    if not ok: raise ValueError(why)
def now(): return board.now().isoformat(timespec='seconds')
def home(project=''):
    if project: need((board.state() / studio.slug(project)).is_dir(), f'مشروع غير موجود: {project}')
    return board.state() / (project or 'studio-overview') / 'learn.json'
def load(project=''): return {**{k: [] for k in ('errors', 'lessons', 'changes', 'rates')}, **board.read(home(project), {})}
def projects(): return sorted(p.parent.name for p in board.state().glob('*/board.json'))
def text(v, n=400):
    v = board.clean(v, n); need(not backup.leaks(v) and not backup.says_password(v), 'في النصّ ما يشبه سرّاً. احذفه'); return v
def find(rows, key, what):
    row = next((r for r in rows if r['id'] == key), None); need(row, f'لا {what} بهذا المعرّف: {key}'); return row


class edit:
    """قراءة وتعديل وحفظ تحت قفل واحد. الاستثناء لا يحفظ شيئاً."""
    def __init__(self, project=''): self.p = project
    def __enter__(self): self.f = home(self.p); self.lock = board.locked('learn-' + (self.p or 'studio')); self.lock.__enter__(); self.d = load(self.p); return self.d
    def __exit__(self, kind, *rest):
        try:
            if kind is None: board.write(self.f, self.d)
        finally: self.lock.__exit__(kind, *rest)


# ——— الأخطاء ———
def error(op, key, project='', **a):
    a = {k: v for k, v in a.items() if v}
    if op == 'close': return close(key, project, **a)
    with edit(project) as d:
        rows = d['errors']
        if op == 'add':
            need(all(r['id'] != key for r in rows), 'معرّف مستعمل. إن رجع الخطأ نفسه: error again'); need(a.get('kind') in KINDS, 'kind واحد من: ' + '، '.join(KINDS))
            row = dict(id=studio.slug(key), at=now(), what=text(a.get('what')), cause=text(a.get('cause')), kind=a['kind'], where=text(a.get('where'), 80), by=text(a.get('by'), 40), tags=tags(a.get('tags')), seen=[dict(at=now(), note='')], state='open', fix='', tries=[])
            need(row['what'] and row['by'], 'اكتب ما حدث في --what ومن وجده في --by'); rows.append(row)
        else: row = find(rows, key, 'خطأ')
        if op == 'again': row['seen'].append(dict(at=now(), note=text(a.get('what')))); row['state'] = 'open'
        if op == 'fix' or op == 'add' and a.get('fix'):
            row['cause'] = text(a.get('cause')) or row['cause']; need(row['cause'], 'لا إصلاح بلا سبب جذري: --cause'); need(a.get('fix') and a.get('by'), '--fix و--by واجبان')
            row.update(fix=text(a['fix']), fixedBy=text(a['by'], 40), fixedAt=now(), state='fixed')
        return row


def check(name):
    """يشغّل الاختبار الآن. اختبار بايثون بمسار وحدته، وnode بمسار ملفه. واختبار لم يعمل منه شيء ليس نجاحاً."""
    need(re.fullmatch(r'tests[./][\w./-]+', name) and '..' not in name, 'الاختبار من مجلد tests وحده'); js = name.endswith(('.cjs', '.mjs'))
    if js: need((meter.ROOT / name).is_file(), f'لا ملف: {name}')
    began = time.monotonic(); r = subprocess.run(['node', name] if js else [sys.executable, '-m', 'unittest', name], cwd=meter.ROOT, capture_output=True, text=True, timeout=600)
    ran = js or bool(re.search(r'Ran [1-9]\d* test', r.stderr)) and 'skipped=' not in r.stderr
    return dict(at=now(), test=name, ok=r.returncode == 0 and ran, seconds=round(time.monotonic() - began, 1), said='' if r.returncode == 0 else board.clean((r.stderr or r.stdout)[-240:], 240))


def close(key, project='', test='', proof='', note='', by=''):
    row = find(load(project)['errors'], key, 'خطأ')
    need(row['fix'], 'لا يُغلق قبل كتابة إصلاحه: error fix'); need(by, 'من راجع؟ --by'); need(test or proof, 'لا يُغلق خطأ بلا إعادة اختبار: --test أو --proof')
    need(test or len(row['seen']) < 2, f"تكرّر {len(row['seen'])} مرات، فلا يُغلق إلا باختبار آلي: --test"); need(test or by != row['fixedBy'], 'من أصلح لا يشهد لإصلاحه. راجع آخر، أو اختبار آلي')
    if proof: need((Path(proof) if Path(proof).is_absolute() else meter.ROOT / proof).exists() and note, 'الدليل ملف موجود، ومعه --note بما أثبته')
    run = check(test) if test else dict(at=now(), proof=text(proof, 200), note=text(note), ok=True)
    with edit(project) as d:
        row = find(d['errors'], key, 'خطأ'); row['tries'].append({**run, 'by': text(by, 40)}); row['tries'] = row['tries'][-10:]
        if run['ok']: row.update(state='closed', closedAt=now(), test=test or row.get('test', ''))
        else: row['state'] = 'open'
    need(run['ok'], f"الاختبار سقط، فالخطأ بقي مفتوحاً: {run.get('said', '')}"); return row


def retest():
    """يعيد كل اختبار أغلق خطأً. والساقط يفتح خطأه من جديد."""
    held = {}
    for p in ['', *projects()]:
        for r in load(p)['errors']:
            if r['state'] == 'closed' and r.get('test'): held.setdefault(r['test'], []).append((p, r['id']))
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as pool: got = dict(zip(held, pool.map(check, held)))
    for name, run in got.items():
        for p, key in held[name]:
            with edit(p) as d:
                row = find(d['errors'], key, 'خطأ'); row['tries'] = (row['tries'] + [{**run, 'by': 'آلي'}])[-10:]
                if not run['ok']: row['seen'].append(dict(at=now(), note='سقط اختباره الوقائي')); row['state'] = 'open'
    return got


# ——— الدروس ———
def tags(v): return sorted({t for t in re.split(r'[،,\s]+', text(v or '', 200)) if t})[:10]
def names():
    """أسماء المشاريع ومعرّفاتها: درس عام فيه اسم مشروع يسرّب معرفته إلى غيره."""
    out = set()
    for p in projects():
        brand = board.read(board.state() / p / 'family.json', {}).get('brand') or {}; out |= {p, *(str(v) for v in brand.values() if isinstance(v, str) and len(v) > 3)}
    return out


def lesson(op, key, project='', **a):
    if op == 'share':
        row = find(load(project)['lessons'], key, 'درس'); need(project, 'share ينقل درس مشروع إلى العام: --project')
        got = lesson('add', key, what=a.get('what') or row['text'], tags=' '.join(row['tags']), source=row['source'], by=a.get('by') or row['by'])
        return got
    with edit(project) as d:
        if op == 'retire': row = find(d['lessons'], key, 'درس'); need(a.get('what'), 'اكتب لماذا سقط الدرس: --what'); row.update(state='retired', why=text(a['what'])); return row
        need(all(r['id'] != key for r in d['lessons']), 'معرّف مستعمل'); what = text(a.get('what'))
        need(what and a.get('source') and a.get('by') and a.get('tags'), 'الدرس يحتاج --what و--source (خطأ أو عمل أو تجربة) و--by و--tags')
        if not project: hit = [n for n in names() if re.search(rf'(?<!\w){re.escape(n)}(?!\w)', what, re.I)]; need(not hit, f"درس عام فيه اسم مشروع: {'، '.join(hit)}. احفظه عند مشروعه، أو اكتبه بلا اسم")
        row = dict(id=studio.slug(key), at=now(), text=what, tags=tags(a['tags']), source=text(a['source'], 160), by=text(a['by'], 40), state='live'); d['lessons'].append(row); return row


def bag(v):
    out = set()
    for w in re.findall(r'[\w-]+', str(v).lower()):
        w = re.sub('[ًٌٍَُِّْـ]', '', w).translate(str.maketrans('أإآىة', 'ااايه')); w = re.sub(r'^(?:وال|بال|لل|ال)(?=\w{3})', '', w)
        if len(w) > 2 and w not in STOP: out.add(w)
    return out


def recall(about='', project='', who='', limit=6):
    """ما يُقرأ قبل العمل: كلام المالك، ثم الأخطاء، ثم الدروس. من العام ومن هذا المشروع وحده."""
    want = bag(f'{about} {who}'); sets = [load(), *([load(project)] if project else [])]
    def best(rows, fields, base=lambda r: 0):
        got = [(len(want & bag(' '.join(' '.join(v) if isinstance(v := r.get(f), list) else str(v or '') for f in fields))) + base(r), str(r.get('at')), i, r) for i, r in enumerate(rows)]
        return [r for s, *_, r in sorted(got, key=lambda x: x[:3], reverse=True) if s > 0][:limit]
    said = [r for r in board.read(board.state() / 'studio-overview/feedback.json', {}).get('rows', []) if r.get('scope', '').startswith(('كل', 'الكل')) or project and project in r.get('scope', '')]
    errors = best([r for d in sets for r in d['errors']], ('what', 'cause', 'tags', 'where'), lambda r: (r['state'] != 'closed' and bool(project or about)) + (len(r['seen']) > 1))
    weak = [b for d in sets for r in sorted(d['rates'], key=lambda r: r['at'], reverse=True) if r['as'] == 'staff' and r['name'] == who for b in r['bad']][:3]
    return dict(owner=[dict(id=r['id'], rule=r['rule'], words=r['words']) for r in best(said, ('rule', 'words', 'scope'))], errors=[{k: r[k] for k in ('id', 'what', 'cause', 'fix', 'state')} for r in errors],
                lessons=[{k: r[k] for k in ('id', 'text', 'source')} for r in best([r for d in sets for r in d['lessons'] if r['state'] == 'live'], ('text', 'tags'), lambda r: ('دائما' in bag(' '.join(r['tags']))))], weak=weak)


def told(r):
    out = []
    for k, title, line in (('owner', 'قاله المالك، وهو فوق كل ما تحته', lambda x: x['rule']), ('errors', 'أخطاء سابقة تشبه هذا العمل', lambda x: f"{x['what']} ← {x['cause'] or 'سببه لم يُعرف'}" + (f" · العمل الآن: {x['fix']}" if x['fix'] else ' · **ما زال مفتوحاً**')), ('lessons', 'دروس من أعمالنا', lambda x: x['text']), ('weak', 'ما أُخذ على هذا الدور آخر مرة', str)):
        if r[k]: out += [f'## {title}', *('- ' + line(x) for x in r[k])]
    return '\n'.join(out)


# ——— التحسينات ———
def sha(f): return hashlib.sha256(f.read_bytes()).hexdigest() if f.is_file() else ''
def git(*a): r = subprocess.run(['git', *a], cwd=meter.ROOT, capture_output=True); need(r.returncode == 0, 'git: ' + r.stderr.decode()[-200:]); return r.stdout


def timed(cmd, times=3):
    """الوقت مقيس لا مكتوب بيد: وسيط ثلاث مرات."""
    out = []
    for _ in range(times):
        t = time.monotonic(); r = subprocess.run(shlex.split(cmd), cwd=meter.ROOT, capture_output=True, timeout=600); need(r.returncode == 0, 'الأمر سقط، فلا يُقاس وقته'); out.append(time.monotonic() - t)
    return round(statistics.median(out), 2)


def improve(op, key, **a):
    a = {k: v for k, v in a.items() if v not in ('', None)}; spent = timed(a['cmd']) if op in ('before', 'after') and a.get('cmd') else None
    with edit() as d:
        if op == 'propose':
            need(all(r['id'] != key for r in d['changes']), 'معرّف مستعمل'); need(a.get('subject') in SUBJECTS, 'subject واحد من: ' + '، '.join(SUBJECTS)); files = [os.path.relpath((meter.ROOT / f).resolve(), meter.ROOT) for f in a.get('files', [])]
            need(not any(f.startswith('..') for f in files) and not any(f.startswith(OUTSIDE) for f in files), 'ملف خارج كودنا: المستودعات الخارجية لا تُعدَّل من هنا'); need(a.get('what') and a.get('name') and a.get('by'), '--name و--what و--by واجبة')
            identity = any(re.search(r'family\.json|themes?\.json|STYLE\.md|MEMORY\.md|CLAUDE\.md', f) for f in files); need(not identity or a.get('words'), 'هذا يمسّ هوية مشروع أو قراراً للمالك. يحتاج كلامه حرفياً في --words')
            row = dict(id=studio.slug(key), at=now(), subject=a['subject'], name=text(a['name'], 80), what=text(a['what']), by=text(a['by'], 40), files=files, base=git('rev-parse', 'HEAD').decode().strip() if files else '', state='proposed', history=[], **({'words': text(a['words'])} if a.get('words') else {})); d['changes'].append(row)
        else: row = find(d['changes'], key, 'تحسين')
        if op in ('before', 'after'):
            need(row['state'] in ('proposed', 'tested'), 'حُسم هذا التحسين. قياس جديد لتحسين جديد'); need(op == 'before' or row.get('before'), 'القياس قبل التحسين أولاً')
            m = {'at': now(), **({'seconds': spent, 'cmd': a['cmd']} if spent is not None else {}), **{k: a[k] for k in ('quality', 'credits', 'n') if k in a}, **({'measure': text(a['measure'], 120)} if a.get('measure') else {})}
            need({'seconds', 'quality', 'credits'} & set(m), 'لا قياس: --cmd للوقت، أو --quality و--measure، أو --credits'); need('quality' not in m or m.get('measure'), 'الجودة رقم له معنى: --measure')
            if op == 'after': need({'seconds', 'quality', 'credits'} & set(m) & set(row['before']), 'قِس ما قِسته قبل'); need(m.get('measure') == row['before'].get('measure') and m.get('cmd') == row['before'].get('cmd'), 'القياسان لا يُقارنان: المقياس أو الأمر اختلف'); row['state'] = 'tested'
            row[op] = m
        if op == 'adopt':
            need(row['state'] == 'tested', 'لا يُعتمد ما لم يُقس قبله وبعده'); need(a.get('by') and a['by'] != row['by'], 'من اقترح لا يعتمد اقتراحه'); need(a.get('evidence') and (meter.ROOT / a['evidence']).exists(), 'الدليل ملف موجود: --evidence')
            b, c = row['before'], row['after']; both = lambda k: k in b and k in c
            need(not both('quality') or c['quality'] >= b['quality'], 'الجودة نزلت، فلا يُعتمد'); better = [k for k in ('quality', 'seconds', 'credits') if both(k) and (c[k] > b[k] if k == 'quality' else c[k] < b[k] * .95)]
            need(better, 'لا فرق مقيساً: لا جودة أعلى، ولا وقت أو رصيد أقل بخمسة بالمئة'); row.update(state='adopted', better=better, evidence=a['evidence'], adoptedBy=text(a['by'], 40), hashes={f: sha(meter.ROOT / f) for f in row['files']})
        if op == 'reject': need(a.get('what'), 'اكتب السبب: --what'); need(row['state'] in ('proposed', 'tested'), 'حُسم من قبل'); row.update(state='rejected', why=text(a['what']))
        if op == 'revert':
            need(row['state'] == 'adopted' and a.get('what'), 'يُتراجع عن معتمد وحده، وبسبب: --what'); need(row['files'], 'لا ملف مسجَّل فيه'); moved = [f for f in row['files'] if sha(meter.ROOT / f) != row['hashes'][f]]; need(not moved, 'تغيّرت بعد الاعتماد، فالتراجع يمحو عمل غيره: ' + '، '.join(moved))
            old = {f: git('show', f"{row['base']}:{f}") for f in row['files']}
            for f, body in old.items(): (meter.ROOT / f).write_bytes(body)
            row.update(state='reverted', why=text(a['what']))
        row['history'].append(dict(at=now(), op=op, by=text(a.get('by') or row['by'], 40))); return row


# ——— التقييم ———
def rate(name, as_, work, score, by, project='', good=(), bad=(), setting='', maker=''):
    need(as_ in ('skill', 'staff'), 'skill أو staff'); need(as_ != 'staff' or name in ROLES, 'لا موظف بهذا الاسم'); need(by and work, '--by و--work واجبان'); need(1 <= score <= 5, 'الدرجة من ١ إلى ٥'); need(as_ != 'staff' or by != name, 'لا يقيّم موظف عمله بنفسه'); need(by in (*ROLES, 'owner', 'human'), 'المقيّم موظف أو owner أو human')
    need(score >= PASS or any(bad), 'درجة تحت ٤ بلا سبب لا تعلّم أحداً: --bad')
    with edit(project) as d:
        need(not any((r['name'], r['work'], r['by']) == (name, work, by) for r in d['rates'] if r['at'][:10] == now()[:10]), 'قُيّم هذا العمل اليوم من المراجع نفسه')
        row = {'at': now(), 'name': text(name, 80), 'as': as_, 'work': text(work, 80), 'score': score, 'by': by, 'good': [text(x, 160) for x in good if x][:4], 'bad': [text(x, 160) for x in bad if x][:4], 'setting': text(setting, 240)}; d['rates'].append(row); return row


def passed(project, work, since=''):
    """هل راجعه غير صانعه ومرّ؟ آخر مراجعة من مراجع الجودة أو إنسان هي الحكم."""
    got = [r for r in load(project)['rates'] if r['work'] == work and r['as'] == 'staff' and r['by'] in ('reviewer', 'owner', 'human') and r['at'] >= since[:19]]
    if not got: return False, 'لا مراجعة مستقلة لهذا العمل'
    last = {}
    for r in got: last[r['name']] = r
    low = [r for r in last.values() if r['score'] < PASS]
    return (False, 'المراجع ردّه: ' + '، '.join(b for r in low for b in r['bad'])) if low else (True, '')


def trend(rows):
    """{n, score, was, now}: المقارنة نصف قديم ونصف جديد، ولا تُقال قبل ستة تقييمات."""
    s = [r['score'] for r in sorted(rows, key=lambda r: r['at'])]; h = len(s) // 2
    return dict(n=len(s), score=round(statistics.mean(s), 1), **(dict(was=round(statistics.mean(s[:h]), 1), now=round(statistics.mean(s[-h:]), 1)) if len(s) >= TREND else {}))


def data(pids=None):
    """للوحة: كله بلا مسارات خاصة ولا كلام المالك."""
    sets = [('', load())] + [(p, load(p)) for p in (pids or projects())]; every = lambda k: [{**r, 'project': p} for p, d in sets for r in d[k]]
    errs, rates = sorted(every('errors'), key=lambda r: r['at'], reverse=True), every('rates'); group = {}
    for r in rates: group.setdefault((r['as'], r['name']), []).append(r)
    people = [dict(name=n, kind=a, **trend(l), last=max(x['at'] for x in l), good=[g for x in l[-3:] for g in x['good']][-3:], bad=[g for x in l[-3:] for g in x['bad']][-3:], setting=next((x['setting'] for x in reversed(l) if x['setting']), '')) for (a, n), l in group.items()]
    keep = lambda r, *k: {x: r[x] for x in k if r.get(x) not in (None, '', [])}; stamps = [r['at'] for r in errs + rates + every('lessons')] + [h['at'] for r in every('changes') for h in r['history']] + [t['at'] for r in errs for t in r['tries']]
    if not stamps: return None
    return dict(at=max(stamps), counts=dict(found=len(errs), closed=sum(r['state'] == 'closed' for r in errs), open=sum(r['state'] != 'closed' for r in errs), again=sum(len(r['seen']) > 1 for r in errs), kinds={k: sum(r['kind'] == k for r in errs) for k in KINDS}),
                errors=[{**keep(r, 'id', 'at', 'what', 'cause', 'kind', 'where', 'fix', 'state', 'project'), 'times': len(r['seen']), 'test': r.get('test', ''), 'checked': r['tries'][-1]['at'] if r['tries'] else '', 'proof': r['tries'][-1].get('note', '') if r['tries'] else ''} for r in errs[:80]],
                lessons=[keep(r, 'at', 'text', 'source', 'project', 'tags') for r in sorted(every('lessons'), key=lambda r: r['at'], reverse=True) if r['state'] == 'live'][:80],
                changes=[{**keep(r, 'id', 'at', 'subject', 'name', 'what', 'state', 'by', 'adoptedBy', 'why', 'better'), **{k: keep(r[k], 'quality', 'measure', 'seconds', 'credits') for k in ('before', 'after') if r.get(k)}} for r in sorted(every('changes'), key=lambda r: r['at'], reverse=True)][:60],
                guards=sorted(({'test': t, 'n': len(l), 'at': max(r['tries'][-1]['at'] for r in l), 'what': l[0]['what']} for t in {r.get('test') for r in errs if r.get('test')} for l in [[r for r in errs if r.get('test') == t]]), key=lambda x: x['at'], reverse=True), rates=sorted(people, key=lambda x: x['last'], reverse=True))


def add(subs):
    P = lambda name, ops, **k: (lambda p: (p.add_argument('op', choices=ops), p.add_argument('id', nargs='?', default=''), p)[-1])(subs.add_parser(name, **k))
    e = P('error', ('add', 'again', 'fix', 'close', 'retest', 'list'), help='خطأ بسببه، ولا يُغلق بلا إعادة اختبار')
    for k in ('what', 'cause', 'kind', 'where', 'fix', 'by', 'tags', 'project', 'test', 'proof', 'note'): e.add_argument('--' + k, default='')
    l = P('lesson', ('add', 'share', 'retire', 'list'), help='درس عام أو لمشروع')
    for k in ('what', 'source', 'by', 'tags', 'project'): l.add_argument('--' + k, default='')
    r = subs.add_parser('recall', help='ما يُقرأ قبل العمل'); r.add_argument('about', nargs='*'); r.add_argument('--project', default=''); r.add_argument('--who', default='')
    c = P('improve', ('propose', 'before', 'after', 'adopt', 'reject', 'revert', 'list'), help='تحسين بقياس قبل وبعد')
    for k in ('subject', 'name', 'what', 'by', 'words', 'measure', 'evidence'): c.add_argument('--' + k, default='')
    c.add_argument('--cmd', dest='command', default='')
    c.add_argument('--files', nargs='*', default=[]); [c.add_argument('--' + k, type=float) for k in ('quality', 'credits', 'n')]
    t = subs.add_parser('rate', help='تقييم مهارة أو موظف بعد عمل فعلي'); t.add_argument('name'); t.add_argument('--as', dest='as_', required=True); t.add_argument('--work', required=True); t.add_argument('--score', type=int, required=True); t.add_argument('--by', required=True)
    t.add_argument('--project', default=''); t.add_argument('--setting', default=''); t.add_argument('--good', action='append', default=[]); t.add_argument('--bad', action='append', default=[])


def run(a):
    v = {k: x for k, x in vars(a).items() if k not in ('cmd', 'op', 'id', 'command')}
    if a.cmd == 'recall': print(told(recall(' '.join(a.about), a.project, a.who)) or 'لا شيء مسجّل يخصّ هذا العمل'); return 0
    if a.cmd == 'rate': r = rate(**v); print(f"قُيّم {r['name']}: {r['score']} من ٥"); return 0
    if a.op == 'list':
        key = {'error': 'errors', 'lesson': 'lessons', 'improve': 'changes'}[a.cmd]
        for p in ['', *projects()] if a.cmd != 'improve' else ['']:
            for r in load(p)[key]: print(f"{r['at'][:10]} {r['id']} · {({**STATES, **CHANGES}).get(r['state'], r['state'])} · {p or 'عام'} · {r.get('what') or r.get('text')}")
        return 0
    if a.cmd == 'error' and a.op == 'retest':
        got = retest(); [print('✓' if r['ok'] else '✗ رجع الخطأ', k, r['seconds'], 'ث') for k, r in got.items()]; print(f"{len(got)} اختباراً وقائياً · سقط {sum(not r['ok'] for r in got.values())}"); return any(not r['ok'] for r in got.values())
    need(a.id, 'المعرّف واجب')
    r = error(a.op, a.id, **v) if a.cmd == 'error' else lesson(a.op, a.id, **v) if a.cmd == 'lesson' else improve(a.op, a.id, **{**v, 'cmd': a.command})
    print(f"{r['id']}: {({**STATES, **CHANGES, 'live': 'سارٍ', 'retired': 'سقط'}).get(r['state'], r['state'])}"); return 0
