"""حلقة التحسين الذاتي، وتُستدعى من lab.py: أخطاء، ودروس، وتحسينات، وتقييم.

الملفات: studio-overview/learn.json للعام، وstudio-state/PROJECT/learn.json لما يخصّ مشروعاً، فلا يقرأ مشروع درس غيره.
كل تصحيح بمكانه (المالك ٢٠٢٦-١٢-٢٥): تفضيله لمشروع في feedback.json داخل ذاكرة ذلك المشروع، والعطل التقني المشترك على مستوى
الاستوديو. وقبل كل مهمة يُسترجع ما يخصّها وحده، ومعه المرحلة التي يُراجع فيها: ما يُقاس في النصّ يُقاس قبل صرف الصوت (gate).
وtries محاولات كل عمل وسبب إعادته، وapplied أي درس سابق طُبّق عليه وكيف.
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
OUTSIDE = {'vendor', '.agents', 'node_modules', '.git', 'skills-lock.json'}   # أجزاء مسار، فلا يهمّ أين تقع
STAGES = {'text': 'النصّ', 'voice': 'الصوت', 'scene': 'المشهد', 'edit': 'المونتاج', 'delivery': 'التسليم', 'system': 'النظام نفسه'}      # متى يُراجع الدرس: أول مرحلة يُمسك فيها بلا كلفة
STEPS = {'voice': 'تسجيل', 'render': 'تصيير', 'review': 'مراجعة', 'upload': 'رفع', 'redo': 'إعادة طلبها المالك'}
FAMILY = 'lynomia'                                              # تفضيل عائلة لنوميا في ذاكرة المشروع الأم، وتقرؤه منتجاتها كلها
PASS, TREND = 4, 6                                              # أقل درجة يعبر بها عمل، وأقل عدد تقييمات يُقال معه «تحسّن»
STOP = set('في من على إلى الى عن مع كل أو او ثم لا ما هذا هذه التي الذي the a of to and in on for'.split())


def need(ok, why):
    if not ok: raise ValueError(why)
def now(): return board.now().isoformat(timespec='seconds')
def home(project=''):
    if project: need((board.state() / studio.slug(project)).is_dir(), f'مشروع غير موجود: {project}')
    return board.state() / (project or 'studio-overview') / 'learn.json'
def load(project=''): return {**{k: [] for k in ('errors', 'lessons', 'changes', 'rates', 'tries', 'applied')}, **board.read(home(project), {})}
def projects(): return sorted(p.parent.name for p in board.state().glob('*/board.json'))
def text(v, n=400):
    v = board.clean(v, n); need(not backup.leaks(v) and not backup.says_password(v), 'في النصّ ما يشبه سرّاً. احذفه'); return v
LEAD = {'director', 'manager', 'lead', 'main', 'مدير', 'المدير', 'مدير الاستوديو', 'مدير صناعة المحتوى', 'المخرج'}      # كلها المحادثة الرئيسية: ما أصلحته باسم أغلقته باسم آخر (٢٥ ديسمبر)
def who(v): v = text(v, 40).lower(); return 'المدير' if v in LEAD else v      # «Reviewer» و« reviewer» شخص واحد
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
    if not project: general(a)
    if op == 'close': return close(key, project, **a)
    with edit(project) as d:
        rows = d['errors']
        if op == 'add':
            need(all(r['id'] != key for r in rows), 'معرّف مستعمل. إن رجع الخطأ نفسه: error again'); need(a.get('kind') in KINDS, 'kind واحد من: ' + '، '.join(KINDS))
            need(not project or a['kind'] != 'tool', 'عطل أداة يصيب كل المشاريع: احفظ إصلاحه على مستوى الاستوديو، بلا --project وبلا اسم مشروع')
            same = like(a.get('what'), a.get('cause'), project); need(not same or a.get('apart'), f"يشبه خطأ مسجّلاً ({same and same['id']}: {same and same['what']}). إن رجع نفسه: error again {same and same['id']} --what …، وإن كان غيره: --apart «بماذا يختلف»")
            row = dict(id=studio.slug(key), at=now(), what=text(a.get('what')), cause=text(a.get('cause')), kind=a['kind'], where=text(a.get('where'), 80), by=who(a.get('by')), tags=tags(a.get('tags')), seen=[dict(at=now(), note='')], state='open', fix='', tries=[])
            need(row['what'] and row['by'], 'اكتب ما حدث في --what ومن وجده في --by'); rows.append(row)
        else: row = find(rows, key, 'خطأ')
        if a.get('stage'): row['stage'] = at_stage(a['stage'])
        if op == 'again': back(row, text(a.get('what')))
        if op == 'verdict':                 # يكتبه المراجع بنفسه بعد تجربته: كلمته وقتها وما جرّبه، لا نصّ يُفسَّر بعده
            by = who(a.get('by', '')); need(row['fix'] and row['state'] == 'fixed', 'لا إصلاح ينتظر حكماً'); need(by and by != who(row.get('fixedBy') or ''), 'الحكم من غير من أصلح: --by'); need(a.get('result') in ('accept', 'reject'), '--result accept أو reject'); need(a.get('note'), 'ما الذي جرّبته بنفسك؟ --note')
            row.setdefault('verdicts', []).append(dict(at=now(), by=by, ok=a['result'] == 'accept', note=text(a['note'])))
            if a['result'] == 'reject': row.setdefault('refused', []).append(row['fix']); row.update(state='open', fix='')
        if op == 'reopen':                  # أُغلق قبل أن يراجعه أحد، أو راجعه مراجع فرفض إصلاحه. ليس رجوعاً للخطأ، فلا يُعدّ راجعاً
            need(row['state'] == 'closed', 'ليس مغلقاً'); need(a.get('by') and a.get('note'), 'من أعاد فتحه ولماذا؟ --by و--note')
            row['tries'].append(dict(at=now(), ok=False, by=who(a['by']), note=text(a['note']))); row.setdefault('refused', []).append(row['fix']); row.update(state='open', fix='')
        if op == 'fix' or op == 'add' and a.get('fix'):
            row['cause'] = text(a.get('cause')) or row['cause']; need(row['cause'], 'لا إصلاح بلا سبب جذري: --cause'); need(a.get('fix') and a.get('by'), '--fix و--by واجبان')
            row.update(fix=text(a['fix']), fixedBy=who(a['by']), fixedAt=now(), state='fixed')
        return row


def back(row, note):
    """رجع الخطأ: إصلاحه القديم لم يكفِ، فلا يُغلق به ثانية."""
    if row['fix']: row.setdefault('failed', []).append(row['fix']); row.setdefault('returned', []).append(dict(at=now(), fix=row['fix'], note=note, closed=row['state'] == 'closed'))
    row['seen'].append(dict(at=now(), note=note)); row.update(state='open', fix='')


def at_stage(v): need(v in STAGES, 'stage واحد من: ' + '، '.join(f'{k} ({t})' for k, t in STAGES.items())); return v


def like(what, cause='', project=''):
    """خطأ مسجّل يشبه هذا: نصف كلماتهما على الأقل. فلا يُكتب الراجع جديداً ويضيع أنه رجع."""
    new = bag(f'{what} {cause}'); best = (0, None)
    for r in [r for d in [load(), *([load(project)] if project else [])] for r in d['errors']]:
        old = bag(f"{r['what']} {r['cause']}"); near = len(new & old) / max(1, min(len(new), len(old))) if len(new & old) > 3 else 0
        if near > best[0]: best = (near, r)
    return best[1] if best[0] >= .5 else None


def check(name):
    """يشغّل الاختبار الآن. اختبار بايثون بمسار وحدته، وnode بمسار ملفه. واختبار لم يعمل منه شيء ليس نجاحاً."""
    need(re.fullmatch(r'tests[./][\w./-]+', name) and '..' not in name, 'الاختبار من مجلد tests وحده'); js = name.endswith(('.cjs', '.mjs'))
    if js: need((meter.ROOT / name).is_file(), f'لا ملف: {name}')
    began = time.monotonic(); r = subprocess.run(['node', name] if js else [sys.executable, '-m', 'unittest', name], cwd=meter.ROOT, capture_output=True, text=True, timeout=600)
    ran = bool(r.stdout.strip()) if js else bool(re.search(r'Ran [1-9]\d* test', r.stderr)) and not re.search(r'skipped=|expected failures=', r.stderr)
    return dict(at=now(), test=name, ok=r.returncode == 0 and ran, seconds=round(time.monotonic() - began, 1), said='' if r.returncode == 0 else board.clean((r.stderr or r.stdout)[-240:], 240))


def judged(row):
    """آخر حكم على هذا الإصلاح بعينه من غير من كتبه: حكم أقدم من الإصلاح كان على غيره (المراجع الثالث، ٢٥ ديسمبر)."""
    last = (row.get('verdicts') or [None])[-1]; return bool(last and last['ok'] and last['at'] >= row.get('fixedAt', '') and last['by'] != who(row.get('fixedBy') or ''))


def close(key, project='', test='', proof='', note='', by=''):
    row = find(load(project)['errors'], key, 'خطأ')
    by = who(by); need(row['fix'], 'لا يُغلق قبل كتابة إصلاحه: error fix' + ('. والإصلاح السابق لم يكفِ' if row.get('failed') else '')); need(by, 'من راجع؟ --by'); need(test or proof, 'لا يُغلق خطأ بلا إعادة اختبار: --test أو --proof')
    fixer = who(row.get('fixedBy') or ''); need(by != fixer or not test, 'من أصلح لا يغلق ولو نجح اختباره: يغلقه من راجع الإصلاح')
    need(row['kind'] != 'tool' or test and judged(row), 'عطل أداة: يلزمه اختبار آلي وحكم «مقبول» أحدث من إصلاحه، ويكتبه المراجع بنفسه: error verdict ' + key + ' --result accept --by --note')
    need(test or len(row['seen']) < 2, f"تكرّر {len(row['seen'])} مرات، فلا يُغلق إلا باختبار آلي: --test"); need(test or by != fixer, 'من أصلح لا يشهد لإصلاحه. راجع آخر، أو اختبار آلي')
    if proof: need((Path(proof) if Path(proof).is_absolute() else meter.ROOT / proof).is_file() and note, 'الدليل ملف موجود، ومعه --note بما أثبته')
    run = {**(check(test) if test else dict(at=now(), ok=True)), **({'proof': text(proof, 200)} if proof else {}), **({'note': text(note)} if note else {})}
    with edit(project) as d:
        held = (len(row['seen']), row['fix']); row = find(d['errors'], key, 'خطأ'); need((len(row['seen']), row['fix']) == held, 'تغيّر الخطأ أثناء اختباره. أعد المحاولة'); row['tries'].append({**run, 'by': by}); row['tries'] = row['tries'][-10:]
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
    def tried(name):
        try: return check(name)
        except (ValueError, OSError, subprocess.SubprocessError) as e: return dict(at=now(), test=name, ok=False, seconds=0, said=board.clean(str(e), 240))
    with ThreadPoolExecutor(3) as pool: got = dict(zip(held, pool.map(tried, held)))
    for name, run in got.items():
        for p, key in held[name]:
            with edit(p) as d:
                row = find(d['errors'], key, 'خطأ'); row['tries'] = (row['tries'] + [{**run, 'by': 'آلي'}])[-10:]
                if not run['ok']: back(row, 'سقط اختباره الوقائي')
    return got


# ——— الدروس ———
def tags(v): return sorted({t for t in re.split(r'[،,\s]+', text(v or '', 200)) if t})[:10]
def flat(v): return re.sub(r'\s+', ' ', re.sub('[ًٌٍَُِّْـ]', '', str(v)).translate(str.maketrans('أإآىة', 'ااايه')).lower()).strip()
def called(p):
    """كل ما يُسمّى به المشروع: معرّفه، واسمه في اللوحة، وأسماء علامته."""
    fam = board.read(board.state() / p / 'family.json', {}); brand = fam.get('brand') or {}; named = [board.read(board.state() / p / 'board.json', {}).get('name'), *(brand.values() if isinstance(brand, dict) else []), *(fam.get('alias') or [])]
    return {re.sub(r'^ال(?=\w{3})', '', flat(v)) for v in [p, *named] if isinstance(v, str) and len(v) > 3}
def inside(v, label): return bool(re.search(rf'(?<![\w-])(?:[وف])?(?:[بلك])?(?:ال|ل)?{re.escape(label)}(?![\w-])', flat(v)))
def names(v): return sorted({p for p in projects() if any(inside(v, n) for n in called(p))})
def closest(v):
    """المشاريع التي يسمّيها النصّ بأطول اسم فيه: «لنوميا شات» لشات وحده، لا للأم وكل منتجاتها."""
    got = {p: max((len(n) for n in called(p) if inside(v, n)), default=0) for p in projects()}; top = max(got.values(), default=0); hit = [p for p, n in got.items() if n and n == top]
    return [FAMILY] if FAMILY in hit else hit
def general(a):
    """ما يُكتب في العام يقرؤه كل مشروع، فلا يحمل اسم أي منها، في أي حقل."""
    hit = names(' ، '.join(' '.join(v) if isinstance(v, (list, tuple)) else str(v) for k, v in a.items() if k not in ('test', 'proof', 'evidence', 'files', 'cmd') and v)); need(not hit, f"نصّ عام فيه اسم مشروع: {'، '.join(hit)}. احفظه عند مشروعه بـ--project، أو اكتبه بلا اسم")
def covers(scope, project):
    """نطاق ملاحظة المالك: «كل المشاريع إلا س» تستثني س، والمسمّى له وحده، وما لا يسمّي مشروعاً يُعرض للجميع."""
    scope = str(scope or ''); head, _, but = scope.partition(' إلا ')
    if but and project and set(re.findall(r'[\w-]+', flat(but))) & {w for n in called(project) for w in re.findall(r'[\w-]+', n) if len(w) > 3}: return False
    if project.startswith('lynomia') and inside(head, flat('لنوميا')): return True
    hit = names(head); return not hit or project in hit


def lesson(op, key, project='', **a):
    if op == 'share':
        row = find(load(project)['lessons'], key, 'درس'); need(project, 'share ينقل درس مشروع إلى العام: --project')
        got = lesson('add', key, what=a.get('what') or row['text'], tags=' '.join(row['tags']), source=row['source'], by=a.get('by') or row['by'])
        return got
    with edit(project) as d:
        if op == 'retire': row = find(d['lessons'], key, 'درس'); need(a.get('what'), 'اكتب لماذا سقط الدرس: --what'); row.update(state='retired', why=text(a['what'])); return row
        if op == 'tune': row = find(d['lessons'], key, 'درس'); row['stage'] = at_stage(a.get('stage')); return row
        need(all(r['id'] != key for r in d['lessons']), 'معرّف مستعمل'); what = text(a.get('what'))
        need(what and a.get('source') and a.get('by') and a.get('tags'), 'الدرس يحتاج --what و--source (خطأ أو عمل أو تجربة) و--by و--tags')
        if not project: general(a)
        row = dict(id=studio.slug(key), at=now(), text=what, tags=tags(a['tags']), source=text(a['source'], 160), by=text(a['by'], 40), state='live', **({'stage': at_stage(a['stage'])} if a.get('stage') else {})); d['lessons'].append(row); return row


def bag(v):
    out = set()
    for w in re.findall(r'[\w-]+', str(v).lower()):
        w = re.sub('[ًٌٍَُِّْـ]', '', w).translate(str.maketrans('أإآىة', 'ااايه')); w = re.sub(r'^(?:وال|بال|لل|ال)(?=\w{3})', '', w)
        if len(w) > 2 and w not in STOP: out.add(w)
    return out


def family(project): return FAMILY if project.startswith(FAMILY + '-') and (board.state() / FAMILY).is_dir() else ''


def said(project=''):
    """كلام المالك الذي يخصّ هذا المشروع: ذاكرته هو أولاً، ثم عائلته، ثم العام الذي يشمله. ولا يُقرأ تفضيل مشروع لغيره."""
    book = lambda p: [r for r in board.read(board.state() / (p or 'studio-overview') / 'feedback.json', {}).get('rows', []) if not r.get('over')]      # ما غيّره بكلام أحدث لا يُسترجع
    own = [{**r, 'own': 1} for r in book(project)] if project else []; up = family(project)
    return own + [{**r, 'own': 1} for r in (book(up) if up else []) if 'عائلة' in str(r.get('scope'))] + [r for r in book('') if (project in r['for'] if r.get('for') and project else covers(r.get('scope'), project))]


def recall(about='', project='', who='', limit=6, stage=''):
    """ما يُقرأ قبل العمل: كلام المالك، ثم الأخطاء، ثم الدروس. من العام ومن هذا المشروع وحده، ومن مرحلة بعينها إن سُمّيت."""
    want = bag(f'{about} {who}'); sets = [load(), *([load(project)] if project else [])]
    floor = 2 if len(want) > 5 else 1                              # وصف طويل يشارك كل شيء كلمة: القريب ما شاركه كلمتين
    def best(rows, fields, base=lambda r: 0):
        got = [(len(want & bag(' '.join(' '.join(v) if isinstance(v := r.get(f), list) else str(v or '') for f in fields))) + base(r), str(r.get('at')), i, r) for i, r in enumerate(rows)]
        return [r for s, *_, r in sorted(got, key=lambda x: x[:3], reverse=True) if s >= floor][:limit]
    due = lambda r: not stage or r.get('stage') in (None, '', stage); told_ = [r for r in said(project) if due(r)]
    errors = best([r for d in sets for r in d['errors'] if due(r) and (stage or r.get('stage') != 'system' or not project)], ('what', 'cause', 'tags', 'where'), lambda r: r['state'] != 'closed' and not about and bool(project) and r in sets[-1]['errors'])
    weak = [b for d in sets for r in sorted(d['rates'], key=lambda r: r['at'], reverse=True) if r['as'] == 'staff' and r['name'] == who for b in r['bad']][:3]
    return dict(owner=[dict(id=r['id'], rule=r['rule'], words=r['words']) for r in best(told_, ('rule', 'words', 'scope'), lambda r: 2 * r.get('own', 0) + (stage != '' and r.get('stage') == stage))], errors=[{k: r[k] for k in ('id', 'what', 'cause', 'fix', 'state')} for r in errors],
                lessons=[{k: r[k] for k in ('id', 'text', 'source')} for r in best([r for d in sets for r in d['lessons'] if r['state'] == 'live' and due(r)], ('text', 'tags'), lambda r: 2 * ('دائما' in bag(' '.join(r['tags']))))], weak=weak)


def told(r):
    out = []
    for k, title, line in (('owner', 'قاله المالك، وهو فوق كل ما تحته', lambda x: x['rule']), ('errors', 'أخطاء سابقة تشبه هذا العمل', lambda x: f"{x['what']} ← {x['cause'] or 'سببه لم يُعرف'}" + (f" · العمل الآن: {x['fix']}" if x['fix'] else ' · **ما زال مفتوحاً**')), ('lessons', 'دروس من أعمالنا', lambda x: x['text']), ('weak', 'ما أُخذ على هذا الدور آخر مرة', str)):
        if r[k]: out += [f'## {title}', *('- ' + line(x) for x in r[k])]
    return '\n'.join(out)


# ——— المحاولات والدروس المطبَّقة، ومراجعة النصّ قبل الصرف ———
def tried(work, project, step, ok, why='', by='', n=0, at='', lang='ar'):
    """محاولة على عمل: تسجيل أو تصيير أو مراجعة أو رفع. الفاشلة بلا سبب لا تُقبل: السبب هو ما يُعرض وما يُتعلَّم منه."""
    need(project, 'المحاولة لعمل في مشروع: --project'); need(step in STEPS, 'step واحد من: ' + '، '.join(STEPS)); need(ok or why, 'محاولة لم تنجح بلا سبب: --why')
    with edit(project) as d:
        key = text(work, 80); same = [r for r in d['tries'] if (r['work'], r['step'], r.get('lang', 'ar')) == (key, step, lang)]; n = n or len(same) + 1
        old = next((r for r in same if r['n'] == n), None); row = dict(at=board.iso(at) if at else now(), work=key, step=step, n=n, ok=bool(ok), why=text(' '.join(str(why).split())[:300], 300), by=who(by), lang=lang)
        if old: old.update({**row, 'why': row['why'] or old['why']})                      # الجولة نفسها يُحدَّث حكمها ولا تُعدّ محاولتين
        else: d['tries'].append(row)
        d['tries'] = d['tries'][-600:]; return old or row


def lessons_for(project):
    """كل ما يجوز أن يُطبَّق على عمل في هذا المشروع، بمعرّفه: كلام المالك، والدروس، والأخطاء التي عُرف إصلاحها."""
    out = {r['id']: dict(id=r['id'], text=r['rule'], kind='owner') for r in said(project)}
    for d in [load(), load(project)] if project else [load()]:
        out.update({r['id']: dict(id=r['id'], text=r['text'], kind='lesson') for r in d['lessons'] if r['state'] == 'live'}); out.update({r['id']: dict(id=r['id'], text=r['fix'], kind='error') for r in d['errors'] if r['fix'] and r['id'] not in out})
    return out


def apply(work, project, key, how, by):
    """درس سابق طُبّق على هذا العمل: أيّه وكيف. بلا «كيف» ليس تطبيقاً."""
    known = lessons_for(project); need(key in known, f'لا درس ولا ملاحظة بهذا المعرّف لهذا المشروع: {key}'); need(len(bag(how)) > 1 and by, 'اكتب كيف طُبّق في --how ومن طبّقه في --by')
    with edit(project) as d:
        d['applied'] = [r for r in d['applied'] if (r['work'], r['id']) != (work, key)] + [dict(at=now(), work=text(work, 80), id=key, text=text(known[key]['text'][:300]), how=text(how, 240), by=who(by))]; d['applied'] = d['applied'][-600:]; return d['applied'][-1]


def pace(project, lang='ar'):
    """سرعة راوي المشروع في الافتتاحيات كما قيست من تسجيلاته: كلمة في الدقيقة. وبلا قياس ١٥٠ كما في creative.py."""
    import creative
    got = []
    for f in [f for f in sorted((studio.project_dir(project) / 'videos').glob('*/edit/*/timings.json')) if f.parents[2].name.endswith('-en') == (lang == 'en')][-40:]:
        s = board.read(f, {}).get('cues') or []
        try: got += [len(creative.words(c['text'])) * 60 / (c['endSec'] - c['startSec']) for c in s[:1] if c['endSec'] - c['startSec'] > .6 and len(creative.words(c['text'])) > 2]
        except (KeyError, TypeError, ValueError): continue
    return round(statistics.median(got)) if len(got) > 2 else 150


def gate(work, project, lines, about='', lang='ar'):
    """مراجعة النصّ قبل صرف الصوت. [(المعرّف، نجح، ما قيس أو ما ينقص)].
    ما وضع له المالك حدّاً يُقاس (مقدمة أطول من ثوانٍ، فيلم أطول، كلمة لا تُقال)، ولا يحتاج جواباً. وما لا يُقاس من ملاحظات
    هذا المشروع في مرحلة النصّ، ومن العام ما تشارك العمل كلماته، يحتاج سطراً: كيف طُبّق (lab.py apply). وما يحرسه سكربت آخر لا يُسأل عنه."""
    import creative
    out, speed = [], pace(project, lang); secs = lambda l: len(creative.words(l)) * 60 / speed; done = {r['id'] for r in load(project)['applied'] if r['work'] == work}; want = bag(' '.join([about, *lines]))
    for r in said(project):
        lim = r.get('limit') or {}
        if r.get('stage') != 'text' and not lim: continue
        for k, v in lim.items():
            if k == 'opening': n = secs(lines[0]); out.append((r['id'], n <= v, f'المقدمة {n:.1f} ث بسرعة راوي المشروع، والحدّ {v:g}' + ('' if n <= v else f". قلت عنها: «{r['words']}». قصّرها في النصّ قبل الصوت والمونتاج")))
            elif k == 'total': n = sum(map(secs, lines)); out.append((r['id'], n <= v, f'الكلام كله نحو {n:.0f} ث، والحدّ {v:g}' + ('' if n <= v else f". قلت: «{r['words']}»")))
            elif k == 'question': q = bool(re.search('[؟?]', lines[0])); out.append((r['id'], q, 'أول جملة سؤال' if q else f"أول جملة ليست سؤالاً. قلت: «{r['words']}»"))
            elif k == 'avoid': hit = [w for w in v if any(inside(l, flat(w)) for l in lines)]; out.append((r['id'], not hit, 'لا كلمة ممنوعة' if not hit else f"في النصّ: {'، '.join(hit)}. القاعدة: {r['rule']}"))
        if not lim and r.get('guard') in (None, '', 'بالعين') and (r.get('own') or len(want & bag(r['rule'])) > 1): out.append((r['id'], r['id'] in done, 'طُبّق' if r['id'] in done else f"{r['rule']} ← اكتب كيف: lab.py apply {work} --project {project} --id {r['id']} --how …"))
    return out


def works(project):
    """للوحة: محاولات كل عمل وسبب إعادته والدروس المطبَّقة عليه، من ذاكرة مشروعه وحدها."""
    d, out = load(project), {}
    for r in d['tries']: out.setdefault(r['work'], dict(tries=[], lessons=[]))['tries'].append({k: r[k] for k in ('at', 'step', 'n', 'ok', 'why', 'lang') if r.get(k) not in (None, '')})
    for r in d['applied']: out.setdefault(r['work'], dict(tries=[], lessons=[]))['lessons'].append({k: r[k] for k in ('id', 'text', 'how', 'at')})
    return out


# ——— التحسينات ———
def sha(f): return hashlib.sha256(f.read_bytes()).hexdigest() if f.is_file() else ''
def git(*a): r = subprocess.run(['git', *a], cwd=meter.ROOT, capture_output=True); need(r.returncode == 0, 'git: ' + r.stderr.decode()[-200:]); return r.stdout


def tracked(rev, f):
    r = subprocess.run(['git', 'show', f'{rev}:{f}'], cwd=meter.ROOT, capture_output=True); return hashlib.sha256(r.stdout).hexdigest() if r.returncode == 0 else ''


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
            need(all(r['id'] != key for r in d['changes']), 'معرّف مستعمل'); need(a.get('subject') in SUBJECTS, 'subject واحد من: ' + '، '.join(SUBJECTS)); general(a)
            files = [os.path.relpath((meter.ROOT / f).resolve(), meter.ROOT) for f in a.get('files', [])]; need(files and a.get('what') and a.get('name') and a.get('by'), '--name و--what و--by و--files واجبة: بلا ملف لا تراجع')
            need(not any(f.startswith('..') or set(Path(f).parts) & OUTSIDE for f in files), 'ملف خارج كودنا: المستودعات الخارجية لا تُعدَّل من هنا'); need(not any((meter.ROOT / f).is_dir() for f in files), 'سمِّ الملفات لا المجلدات')
            identity = any(re.search(r'^studio-state/|^\.studio-local/|family\.json|themes?\.json|STYLE\.md|MEMORY\.md|CLAUDE\.md', f) for f in files); need(not identity or a.get('words'), 'هذا يمسّ هوية مشروع أو قراراً للمالك. يحتاج كلامه حرفياً في --words')
            fresh = [f for f in files if not (meter.ROOT / f).exists()]; need(all(tracked('HEAD', f) == sha(meter.ROOT / f) for f in files if f not in fresh), 'في الملف تعديل غير محفوظ في Git أو ليس متتبَّعاً. احفظه أولاً، وإلا محاه التراجع')
            row = dict(id=studio.slug(key), at=now(), subject=a['subject'], name=text(a['name'], 80), what=text(a['what']), by=who(a['by']), files=files, fresh=fresh, base=git('rev-parse', 'HEAD').decode().strip(), state='proposed', history=[], **({'words': text(a['words'])} if a.get('words') else {})); d['changes'].append(row)
        else: row = find(d['changes'], key, 'تحسين')
        if op in ('before', 'after'):
            need(row['state'] in ('proposed', 'tested'), 'حُسم هذا التحسين. قياس جديد لتحسين جديد'); need(op == 'before' or row.get('before'), 'القياس قبل التحسين أولاً'); need(op == 'after' or not row.get('after'), 'قيس بعده، فلا يُعاد قياس «قبل»')
            m = {'at': now(), **({'seconds': spent, 'cmd': a['cmd']} if spent is not None else {}), **{k: a[k] for k in ('quality', 'credits', 'n') if k in a}, **({'measure': text(a['measure'], 120)} if a.get('measure') else {})}
            need('quality' in m and m.get('measure'), 'كل قياس معه جودة لها معنى: --quality و--measure')
            if op == 'after': need({'seconds', 'quality', 'credits'} & set(row['before']) <= set(m), 'قِس كل ما قِسته قبل'); need(m.get('measure') == row['before'].get('measure') and m.get('cmd') == row['before'].get('cmd'), 'القياسان لا يُقارنان: المقياس أو الأمر اختلف'); row.update(state='tested', hashes={f: sha(meter.ROOT / f) for f in row['files']})
            row[op] = m
        if op == 'adopt':
            need(row['state'] == 'tested', 'لا يُعتمد ما لم يُقس قبله وبعده'); need(a.get('by') and who(a['by']) != row['by'], 'من اقترح لا يعتمد اقتراحه'); need(all(sha(meter.ROOT / f) == h for f, h in row['hashes'].items()), 'تغيّر الملف بعد قياسه. قِسه ثانية: after'); mixed = [f for f in row['files'] if tracked('HEAD', f) not in (tracked(row['base'], f), row['hashes'][f])]; need(not mixed, 'حفظ غيرك في الملف نفسه منذ الاقتراح: ' + '، '.join(mixed)); need(a.get('evidence') and (meter.ROOT / a['evidence']).is_file(), 'الدليل ملف موجود: --evidence')
            b, c = row['before'], row['after']; both = lambda k: k in b and k in c
            need(not both('quality') or c['quality'] >= b['quality'], 'الجودة نزلت، فلا يُعتمد'); better = [k for k in ('quality', 'seconds', 'credits') if both(k) and (c[k] > b[k] if k == 'quality' else c[k] < b[k] * .95)]
            need(better, 'لا فرق مقيساً: لا جودة أعلى، ولا وقت أو رصيد أقل بخمسة بالمئة'); row.update(state='adopted', better=better, evidence=a['evidence'], adoptedBy=who(a['by']))
        if op == 'reject': need(a.get('what'), 'اكتب السبب: --what'); need(row['state'] in ('proposed', 'tested'), 'حُسم من قبل'); row.update(state='rejected', why=text(a['what']))
        if op == 'revert':
            need(row['state'] == 'adopted' and a.get('what'), 'يُتراجع عن معتمد وحده، وبسبب: --what'); need(row['files'], 'لا ملف مسجَّل فيه'); moved = [f for f in row['files'] if sha(meter.ROOT / f) != row['hashes'][f]]; need(not moved, 'تغيّرت بعد الاعتماد، فالتراجع يمحو عمل غيره: ' + '، '.join(moved))
            old = {f: git('show', f"{row['base']}:{f}") for f in row['files'] if f not in row['fresh']}; [(meter.ROOT / f).unlink() for f in row['fresh']]     # أنشأه التحسين نفسه
            for f, body in old.items(): (meter.ROOT / f).write_bytes(body)
            row.update(state='reverted', why=text(a['what']))
        row['history'].append(dict(at=now(), op=op, by=text(a.get('by') or row['by'], 40))); return row


# ——— التقييم ———
def rate(name, as_, work, score, by, project='', good=(), bad=(), setting='', maker=''):
    name, by, maker = who(name) if as_ == 'staff' else name, who(by), who(maker); need(as_ in ('skill', 'staff'), 'skill أو staff'); need(as_ != 'skill' or maker and maker != by, 'من استعمل المهارة في --maker، ولا يقيّمها هو')
    if not project: general(dict(work=work, good=good, bad=bad, setting=setting))
    need(as_ != 'staff' or name in ROLES, 'لا موظف بهذا الاسم'); need(by and work, '--by و--work واجبان'); need(1 <= score <= 5, 'الدرجة من ١ إلى ٥'); need(as_ != 'staff' or by != name, 'لا يقيّم موظف عمله بنفسه'); need(by in (*ROLES, 'المدير', 'owner', 'human'), 'المقيّم موظف أو manager أو owner أو human')
    need(score >= PASS or any(bad), 'درجة تحت ٤ بلا سبب لا تعلّم أحداً: --bad')
    with edit(project) as d:
        need(not any((r['name'], r['work'], r['by']) == (name, work, by) and r['score'] >= PASS for r in d['rates'] if r['at'][:10] == now()[:10]), 'قُيّم هذا العمل اليوم من المراجع نفسه')
        row = {'at': now(), 'name': text(name, 80), 'as': as_, 'work': text(work, 80), 'score': score, 'by': by, 'good': [text(x, 160) for x in good if x][:4], 'bad': [text(x, 160) for x in bad if x][:4], 'setting': text(setting, 240)}; d['rates'].append(row); return row


def passed(project, work, makers, since=''):
    """هل راجع كلَّ صانع غيرُه ومرّ؟ آخر مراجعة من مراجع الجودة أو المدير أو إنسان هي الحكم. المالك ٢٧ ديسمبر ٢٠٢٦: نظرة واحدة لكل عمل."""
    makers = [who(m) for m in re.split(r'[،,\s]+', makers or '') if m]
    if not makers or set(makers) - set(ROLES): return False, 'سمِّ من صنع العمل: --maker من أسماء الموظفين'
    last = {r['name']: r for r in load(project)['rates'] if r['work'] == work and r['as'] == 'staff' and r['by'] in ('reviewer', 'المدير', 'owner', 'human') and r['at'] >= since[:19]}
    lost = [m for m in makers if m not in last]
    if lost: return False, 'لا مراجعة مستقلة لما صنعه: ' + '، '.join(lost)
    low = [last[m] for m in makers if last[m]['score'] < PASS]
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
    return dict(at=max(stamps), counts=dict(found=len(errs), closed=sum(r['state'] == 'closed' for r in errs), open=sum(r['state'] != 'closed' for r in errs), again=sum(len(r['seen']) > 1 for r in errs), back=sum(bool(r.get('failed')) for r in errs), fixed=sum(bool(r.get('failed') or r['fix']) for r in errs), kinds={k: sum(r['kind'] == k for r in errs) for k in KINDS}),
                errors=[{**keep(r, 'id', 'at', 'what', 'cause', 'kind', 'where', 'fix', 'state', 'project'), 'times': len(r['seen']), 'test': r.get('test', ''), 'checked': r['tries'][-1]['at'] if r['tries'] else '', 'proof': r['tries'][-1].get('note', '') if r['tries'] else ''} for r in errs[:80]],
                back=[{**keep(r, 'id', 'what', 'state', 'project', 'fix'), 'times': len(r['failed']), 'was': r['failed'][-1], 'at': (r.get('returned') or r['seen'])[-1]['at'], 'note': (r.get('returned') or [{}])[-1].get('note', '')} for r in errs if r.get('failed')],
                lessons=[keep(r, 'at', 'text', 'source', 'project', 'tags') for r in sorted(every('lessons'), key=lambda r: r['at'], reverse=True) if r['state'] == 'live'][:80],
                changes=[{**keep(r, 'id', 'at', 'subject', 'name', 'what', 'state', 'by', 'adoptedBy', 'why', 'better'), **{k: keep(r[k], 'quality', 'measure', 'seconds', 'credits') for k in ('before', 'after') if r.get(k)}} for r in sorted(every('changes'), key=lambda r: r['at'], reverse=True)][:60],
                guards=sorted(({'test': t, 'n': len(l), 'at': max(r['tries'][-1]['at'] for r in l), 'what': l[0]['what']} for t in {r.get('test') for r in errs if r.get('test')} for l in [[r for r in errs if r.get('test') == t]]), key=lambda x: (x['at'], x['test']), reverse=True), rates=sorted(people, key=lambda x: x['last'], reverse=True))


def add(subs):
    P = lambda name, ops, **k: (lambda p: (p.add_argument('op', choices=ops), p.add_argument('id', nargs='?', default=''), p)[-1])(subs.add_parser(name, **k))
    e = P('error', ('add', 'again', 'fix', 'verdict', 'close', 'reopen', 'tune', 'retest', 'list'), help='خطأ بسببه، ولا يُغلق بلا إعادة اختبار')
    for k in ('what', 'cause', 'kind', 'where', 'fix', 'by', 'tags', 'project', 'test', 'proof', 'note', 'apart', 'stage', 'result'): e.add_argument('--' + k, default='')
    l = P('lesson', ('add', 'share', 'retire', 'tune', 'list'), help='درس عام أو لمشروع')
    for k in ('what', 'source', 'by', 'tags', 'project', 'stage'): l.add_argument('--' + k, default='')
    r = subs.add_parser('recall', help='ما يُقرأ قبل العمل'); r.add_argument('about', nargs='*'); r.add_argument('--project', default=''); r.add_argument('--who', default=''); r.add_argument('--stage', default='', choices=('', *STAGES))
    y = subs.add_parser('tried', help='محاولة على عمل: مراجعة أو تسجيل أو رفع، وسبب إعادتها'); y.add_argument('work'); y.add_argument('--project', required=True); y.add_argument('--step', required=True, choices=STEPS); g = y.add_mutually_exclusive_group(required=True); g.add_argument('--yes', action='store_true'); g.add_argument('--no', action='store_true')
    y.add_argument('--n', type=int, default=0); [y.add_argument('--' + k, default='') for k in ('why', 'by', 'at')]; y.add_argument('--lang', default='ar', choices=('ar', 'en'))
    y = subs.add_parser('apply', help='درس سابق طُبّق على عمل، وكيف'); y.add_argument('work'); [y.add_argument('--' + k, required=True) for k in ('project', 'id', 'how', 'by')]
    y = subs.add_parser('gate', help='مراجعة نصّ فيلم قبل صرف الصوت، بلا صرف'); y.add_argument('work'); y.add_argument('--project', required=True)
    c = P('improve', ('propose', 'before', 'after', 'adopt', 'reject', 'revert', 'list'), help='تحسين بقياس قبل وبعد')
    for k in ('subject', 'name', 'what', 'by', 'words', 'measure', 'evidence'): c.add_argument('--' + k, default='')
    c.add_argument('--cmd', dest='command', default='')
    c.add_argument('--files', nargs='*', default=[]); [c.add_argument('--' + k, type=float) for k in ('quality', 'credits', 'n')]
    t = subs.add_parser('rate', help='تقييم مهارة أو موظف بعد عمل فعلي'); t.add_argument('name'); t.add_argument('--as', dest='as_', required=True); t.add_argument('--work', required=True); t.add_argument('--score', type=int, required=True); t.add_argument('--by', required=True)
    t.add_argument('--project', default=''); t.add_argument('--setting', default=''); t.add_argument('--maker', default=''); t.add_argument('--good', action='append', default=[]); t.add_argument('--bad', action='append', default=[])


def run(a):
    v = {k: x for k, x in vars(a).items() if k not in ('cmd', 'op', 'id', 'command')}
    if a.cmd == 'tried': r = tried(a.work, a.project, a.step, a.yes, a.why, a.by, a.n, a.at, a.lang); print(f"{r['work']}: {STEPS[r['step']]} {r['n']} · {'نجحت' if r['ok'] else 'تُعاد: ' + r['why']}"); return 0
    if a.cmd == 'apply': r = apply(a.work, a.project, a.id, a.how, a.by); print(f"سُجّل على {r['work']}: {r['text'][:80]}"); return 0
    if a.cmd == 'gate':
        spec = board.read(studio.project_dir(a.project) / 'videos' / studio.slug(a.work) / 'edit/creative.json', {}); need(spec.get('scenes'), 'لا نصّ لهذا الفيديو: edit/creative.json')
        got = gate(a.work, a.project, [x['line'] for x in spec['scenes']], ' '.join(str(spec.get(k) or '') for k in ('title', 'why'))); [print('✓' if ok else '✗', key, '·', note) for key, ok, note in got]
        print(f"{len(got)} فحصاً · يمنع الصرف {sum(not ok for _, ok, _ in got)}"); return int(any(not ok for _, ok, _ in got))
    if a.cmd == 'recall': print(told(recall(' '.join(a.about), a.project, a.who, stage=a.stage)) or 'لا شيء مسجّل يخصّ هذا العمل'); return 0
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
