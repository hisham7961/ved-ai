"""بطاقة المهمة: ما يحتاجه موظف واحد لعمل واحد، ولا شيء غيره. والتسليم: ما خرج من يده ومكانه والقرار والخطوة التالية.

توجيه المالك ٢٥ ديسمبر ٢٠٢٦: «خلّي كل مهمة تبدأ ببطاقة مختصرة فيها المشروع، المطلوب، آخر قرار معتمد، والملفات والدروس المرتبطة فيها فقط».
قيس قبلها: المنتج يستلم نحو ٩٨ ألف وحدة في أول نداء، وتكليفه منها أقل من ألفين، ثم تُعاد كلها مع كل خطوة.

    python3 lab.py card PROJECT --role maker --work VIDEO --task "المطلوب" [--files PATH…]
    python3 lab.py handoff PROJECT WORK --stage scene --by maker --out PATH… --decision "ما اعتُمد" --next "الخطوة التالية" [--waits مهمة…]
    python3 lab.py handoff PROJECT WORK          آخر تسليم لهذا العمل

كل ما فيها مأخوذ من مصدره: معرفة المشروع، وكلام المالك المسجّل، والدروس، وآخر تسليم. لا تكتب البطاقة قراراً من عندها.
"""
import json, re
from pathlib import Path
import board, studio
from tools import learn, meter

STAGES = dict(text='النصّ', voice='الصوت', scene='المشاهد', edit='المونتاج', review='المراجعة', delivery='التسليم')
# الدور: (اسمه، مرحلة دروسه، بنود المعرفة بمعرّفها، أنواع تُذكر عناوينها، ملفات العمل، أين يفتح المزيد)
BASE = ('identity-name', 'identity-link', 'identity-cta-ar')
ROLES = {
    'writer': ('الكاتب', 'text', ('identity-name', 'audience-main', 'identity-dialect', 'identity-pronunciation'), ('limit', 'strength', 'audience'), ('brief.md', 'edit/creative.json'), ('knowledge.json للدليل', 'STYLE.md للأسلوب')),
    'script': ('محرّر السكربت', 'text', ('identity-name', 'identity-dialect', 'identity-pronunciation'), ('limit',), ('edit/creative.json',), ('STYLE.md للنطق واللهجة',)),
    'voice': ('مدرّب الأداء', 'voice', ('identity-voice', 'identity-dialect', 'identity-pronunciation'), (), ('edit/creative.json', 'edit/take-*'), ('briefs/voice.md لدليل الأداء',)),
    'maker': ('منتج المشاهد', 'scene', (*BASE, 'identity-look', 'identity-look-font', 'identity-look-ink', 'identity-logo'), ('limit',), ('edit/creative.json', 'edit/take-*'), ('knowledge.json: identity-template-* للقوالب المعتمدة',)),
    'editor': ('المونتير', 'edit', (*BASE, 'identity-look-font', 'identity-look-ink', 'identity-logo'), (), ('edit/creative.json', 'edit/take-*', 'edit/text-low.json', 'export/*.mp4', 'kit/*'), ('briefs/publish.md للحزم',)),
    'reviewer': ('مراجع الجودة', '', (*BASE, 'identity-dialect', 'identity-look'), ('limit',), ('edit/creative.json', 'edit/text-low.json', 'export/*.mp4', 'kit/*'), ('knowledge.json لدليل كل ادعاء',)),
    'publish': ('مسؤول النشر', 'delivery', (*BASE, 'audience-main', 'identity-account-instagram'), ('limit',), ('kit/*',), ('docs/Publishing.md لحدود المنصّات',)),
}


def home(project): return board.state() / project / 'handoff.json'
def rows(project): return board.read(home(project), {'version': 1, 'rows': []})['rows']
def last(project, work): return next((r for r in reversed(rows(project)) if r['work'] == work), None)
def short(v, n): v = ' '.join(str(v or '').split()); return v if len(v) <= n else v[:n].rsplit(' ', 1)[0] + '…'


def rules(project, stage):
    """كلام المالك لهذه المرحلة وحدها: ما يخصّ المشروع أولاً، ثم ما كرّره. وما لا مرحلة له يخصّ المدير ولا يُثقَل به غيره. والمراجع يرى ما تكرّر في كل المراحل."""
    got = [r for r in learn.said(project) if (r.get('stage') == stage if stage else r.get('stage') in ('text', 'scene', 'edit', 'delivery') and (r.get('own') or r['times'] > 1))]
    return sorted(got, key=lambda r: (-r.get('own', 0), -r['times'], r['id']))[:8]


def shown(path):
    """المسار كما يُفتح من مجلد المستودع."""
    p = Path(path)
    try: return str(p.resolve().relative_to(meter.ROOT.resolve()))
    except ValueError: return str(p)


PROVEN = dict(writer=('title', 'kind', 'length'), maker=('template', 'kind'), editor=('length',), publish=('title', 'band'))      # ما يملك كل دور أن يغيّره


def numbers(project, role):
    """ما ثبت من أرقام منشورات المشروع، لمن يملك أن يعمل به. لا أرقام أو لا عيّنة كافية: لا شيء."""
    if role not in PROVEN or not board.read(board.state() / project / 'calendar.json', {}).get('results'): return []
    import planner, publish
    try: return [planner.told(r) for r in planner.proven(planner.learn(publish.Studio(meter.ROOT), project), PROVEN[role])[:3]]
    except ValueError: return []


def files(project, work, patterns, more=()):
    """الموجود وحده: ملفات العمل للدور، ومعها ما سمّاه المدير وما خرج من التسليم السابق."""
    base = meter.STATE / 'projects' / project / 'videos' / work; out = []
    for x in patterns if work else (): got = sorted(base.glob(x)); out += got[-1:] if x.startswith(('edit/take', 'export')) else got[:6]
    seen, lines = set(), []
    for p in [*out, *(Path(x) for x in more)]:
        p = p if p.is_absolute() else meter.ROOT / p; name = shown(p)
        if name in seen or not p.exists(): continue
        seen.add(name); lines.append(name + ('/' if p.is_dir() else ''))
    return lines


def card(project, role, task, work='', more=()):
    learn.need(role in ROLES, 'role واحد من: ' + '، '.join(ROLES)); learn.need(task.strip(), 'المطلوب في --task'); learn.need((board.state() / project).is_dir(), 'لا مشروع بهذا المعرّف: ' + project)
    title, stage, ids, kinds, mine, where = ROLES[role]; know = [e for e in board.read(board.state() / project / 'knowledge.json', {}).get('entries', []) if e.get('status') == 'live']
    by = {e['id']: e for e in know}; name = (board.read(board.state() / project / 'board.json', {}) or {}).get('name') or project; prev = last(project, work) if work else None
    got = learn.recall(f'{task} {title}', project, limit=5, stage=stage); arabic = re.search(r'\*\*عربي فقط\*\*', (board.state() / project / 'MEMORY.md').read_text(encoding='utf-8') if (board.state() / project / 'MEMORY.md').is_file() else '')
    out = [f'# بطاقة {title} · {name}' + (f' · {work}' if work else ''), '', f'**المطلوب:** {" ".join(task.split())}', '', '## المشروع', *[f"- {by[i]['title']}: {short(by[i]['text'], 230)}" for i in ids if i in by], '- اللغات: ' + ('عربي فقط' if arabic else 'عربي وإنجليزي')]
    for k in kinds:
        names = [e['title'] for e in know if e['kind'] == k and e['id'] not in ids][:12]
        if names: out.append({'limit': '- لا يُقال: ', 'strength': '- أقوى ما يُثبت: ', 'audience': '- وجوه أخرى للجمهور: '}[k] + '، '.join(short(n, 90) for n in names) + '.')
    out += ['', '## آخر قرار معتمد']
    if prev: out.append(f"- هذا العمل ({STAGES[prev['stage']]}، {prev['at'][5:16].replace('T', ' ')}): {prev['decision']}")
    out += [f"- المالك: {short(r['rule'], 170)}" for r in rules(project, stage)] or ([] if prev else ['- لا قرار خاصاً مسجّلاً لهذه المرحلة.'])
    if said := numbers(project, role): out += ['', '## ما قالته أرقام منشوراتنا', *[f'- {x}' for x in said], '- مؤشّر ضمن عيّنتنا، لا يثبت السبب.']
    f = files(project, work, mine, [*(more or ()), *(x['path'] for x in (prev or {}).get('out', []))])
    out += ['', '## الملفات', *([f'- {x}' for x in f] or ['- لا ملف بعد: أنت من يبدأ.'])]
    if got['errors'] or got['lessons']: out += ['', '## دروس تخصّه', *[f"- {short(r['fix'] or r['what'], 200)}" for r in got['errors'][:3]], *[f"- {short(r['text'], 200)}" for r in got['lessons'][:4]]]
    if prev: out += ['', '## وصلك من قبلك', f"- {prev['by']} أنهى {STAGES[prev['stage']]}. **الخطوة التالية: {prev['next']}**", *([f"- ما زال ينتظر: {'، '.join(prev['waits'])}"] if prev.get('waits') else [])]
    out += ['', '## عند النهاية', f"`python3 lab.py handoff {project} {work or 'WORK'} --stage {stage or 'review'} --by {role} --out مسار… --decision \"ما اعتُمد\" --next \"الخطوة التالية\"`", '', '## عند الحاجة فقط', *[f'- studio-state/{project}/{x}' if not x.startswith('docs/') else f'- {x}' for x in where], f'- ما لا تجده هنا اسأل عنه بـ`python3 knowledge.py search {project} كلمة` ولا تفترضه.']
    return '\n'.join(out) + '\n'


def handoff(project, work, stage, by, out, decision, nxt, waits=()):
    """تسليم مرحلة. الملف المذكور موجود فعلاً، والقرار والخطوة التالية مكتوبان: وإلا لا يكمّل منه أحد."""
    learn.need(stage in STAGES, 'stage واحد من: ' + '، '.join(STAGES)); learn.need(by and decision.strip() and nxt.strip(), 'التسليم بمن سلّم وقراره والخطوة التالية: --by و--decision و--next'); learn.need(out, 'ما الذي خرج؟ --out مسار')
    kept = []
    for x in out:
        p = Path(x) if Path(x).is_absolute() else meter.ROOT / x; learn.need(p.exists(), f'المسار غير موجود: {x}'); kept.append(dict(path=shown(p), **({} if p.is_dir() else dict(size=p.stat().st_size, sha=learn.sha(p)[:16]))))
    with board.locked('handoff-' + project):
        d = board.read(home(project), {'version': 1, 'rows': []}); row = dict(at=learn.now(), work=studio.slug(work), stage=stage, by=learn.text(by, 40), out=kept, decision=learn.text(decision, 600), next=learn.text(nxt, 600), **({'waits': [learn.text(w, 80) for w in waits]} if waits else {}))
        d['rows'] = (d['rows'] + [row])[-300:]; board.write(home(project), d)
    return row


def told(row): return '\n'.join([f"{row['work']} · {STAGES[row['stage']]} · {row['by']} · {row['at'][:16]}", 'القرار: ' + row['decision'], 'التالي: ' + row['next'], *(['ينتظر: ' + '، '.join(row['waits'])] if row.get('waits') else []), *('- ' + x['path'] for x in row['out'])])


def add(subs):
    c = subs.add_parser('card', help='بطاقة موظف واحد لعمل واحد'); c.add_argument('project'); c.add_argument('--role', required=True, choices=list(ROLES)); c.add_argument('--work', default=''); c.add_argument('--task', required=True); c.add_argument('--files', nargs='*', default=[])
    h = subs.add_parser('handoff', help='تسليم مرحلة لمن بعدك، أو قراءة آخر تسليم'); h.add_argument('project'); h.add_argument('work'); h.add_argument('--stage', default='', choices=('', *STAGES)); h.add_argument('--out', nargs='*', default=[]); h.add_argument('--waits', nargs='*', default=[]); [h.add_argument('--' + k, default='') for k in ('by', 'decision', 'next')]


def run(a):
    project = studio.slug(a.project)
    import together
    if a.cmd == 'card':
        if a.work and not together.on(): together.lone()
        if a.work and together.on(): together.fence(project, together.base(studio.slug(a.work)), ' '.join(a.task.split())[:120], ((__import__('cycle').load().get('lock')) or {}).get('task', ''))          # أول بطاقة تحجز العمل لهذا العامل. وما هو بيد غيره لا تُصنع له بطاقة
        print(card(project, a.role, a.task, studio.slug(a.work) if a.work else '', a.files), end=''); return 0
    row = handoff(project, a.work, a.stage, a.by, a.out, a.decision, a.next, a.waits) if a.stage else last(project, a.work); learn.need(row, 'لا تسليم مسجّلاً لهذا العمل'); print(told(row))
    if a.stage: together.spent(10); together.sync('handoff', note=f'{project}/{a.work}')
    return 0
