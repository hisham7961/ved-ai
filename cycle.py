"""طابور الاستوديو وقفل الدورة وموعد الاستئناف. الحالة تُحفظ محلياً وتُرفع إلى Drive."""
import argparse, contextlib, json, sys, time
from datetime import timedelta
from pathlib import Path
import board

ROOT = Path('.studio-local/studio')
STATE = ROOT / 'cycle.json'
GAP_MIN = 15
PRIORITIES = ('urgent', 'normal')
STATUSES = ('queued', 'running', 'done', 'blocked')

def now():
    return board.now()

def blank():
    # بلا ملف حالة: موقوف. نسخة مستعادة بلا طابور كانت تبدو كأن الإنتاج مأذون (اختبار الاستعادة ٢٠٢٦-١٢-٢٤)
    return dict(version=1, stopped=True, lock=None, lastCycle=None, resumeAt=None,
                nextChoice=None, cycles=0, queue=[], history=[])

def load():
    if not STATE.is_file():
        return blank()
    d = json.loads(STATE.read_text(encoding='utf-8'))
    if d.get('version') != 1:
        raise ValueError('صيغة حالة غير معروفة')
    return d

def save(d):
    ROOT.mkdir(parents=True, exist_ok=True)
    d['updatedAt'] = now().isoformat()
    board.write(STATE, d)                    # ملف مؤقت ثم استبدال: انقطاع في الوسط لا يترك طابوراً نصفه
    return d

def need(v, msg):
    if not v:
        raise ValueError(msg)

def known(project):
    """معرّف سليم له ذاكرة. «rayhan/» و«.» مجلدات موجودة وليست مشاريع (المراجع الثالث، ٢٥ ديسمبر)."""
    import studio
    try: return studio.slug(project) == project and (board.state() / project).is_dir()
    except Exception: return False

def add(d, a):
    need(a.project and a.task, 'المشروع والمهمة مطلوبان')
    need(known(a.project), 'مشروع بلا ذاكرة، أو معرّفه غير سليم: ' + board.clean(a.project, 60) + '. مهمته لا تبدأ وتسدّ الطابور. أنشئه أولاً: board.py init')
    need(a.priority in PRIORITIES, 'الأولوية urgent أو normal')
    key = board.clean(a.id or (a.project + '-' + str(len(d['queue']) + 1)), 60)
    need(all(x['id'] != key for x in d['queue']), 'معرّف مستعمل: ' + key)
    d['queue'].append(dict(id=key, project=board.clean(a.project, 60), task=board.clean(a.task, 300),
                           priority=a.priority, status='queued', why=board.clean(a.why, 300),
                           createdAt=now().isoformat()))
    if getattr(a, 'at', ''):                # موعد دخول معروف: قبله ليست في الدور
        from tools import due
        at = due.when(a.at); need(at, 'موعد الدخول بصيغة ISO ومعه المنطقة: --at 2026-12-25T10:00:00+03:00'); d['queue'][-1]['enterAt'] = at.astimezone(board.TZ).isoformat(timespec='seconds')
    # العاجل يتقدّم، وما عداه يحتفظ بترتيب وصوله
    for i, x in enumerate(d['queue']):
        x.setdefault('seq', i)
    # العاجل يتقدّم، ثم ترتيب صريح لا يعتمد على دقة الطابع الزمني
    d['queue'].sort(key=lambda x: (x['priority'] != 'urgent', x['seq']))
    return save(d)

def check(d, by='session', quiet=False):
    """الفحص الخفيف (tools/due.py) على الحال الآن، ومعه ما يُفعل بالمهمة المجدولة: واحدة على الأكثر، ولا واحدة بلا موعد."""
    from tools import due
    home = board.state() / 'studio-overview'; r = due.look(d, due.facts(home), now()); held = d.get('wake')
    if not quiet: due.note(home, r, by)
    old = f"احذف المهمة المجدولة {held['id']}" if held else ''; day = d.get('daily') or {}; rest = day.get('id') and day.get('on', True)
    if r['scope'] == 'all': todo = '، ثم '.join(filter(None, (old, f"عطّل مهمة الرصد اليومية {day['id']}" if rest else ''))) or 'لا تجدول شيئاً ولا تفعّل مهمة حتى يقول المالك «استأنف»'
    elif day.get('id') and not rest: todo = f"فعّل مهمة الرصد اليومية {day['id']}" + ('، ثم ابدأ الآن' if r['due'] else '')
    elif r['due']: todo = 'ابدأ الآن' if not r['stopped'] else 'رصد اليوم وحده: الإنتاج موقوف'
    elif not r['schedule']: todo = old or ('لا تجدول شيئاً: الإنتاج موقوف، والرصد له مهمته اليومية' if r['stopped'] else 'لا تجدول شيئاً: لا شغل ينتظر')
    elif held and held['at'] == r['schedule']: todo = 'موعدها محجوز، ولا تجدول غيره'
    else: todo = (old + '، ثم ' if old else '') + 'جدول استئنافاً واحداً عند ' + r['schedule'] + ' وقيّده بـcycle.py wake'
    return {**r, 'wake': held, 'todo': todo}

def wake(d, a):
    """المهمة المجدولة الوحيدة عند المجدوِل، بمعرّفها وموعدها. بلا معرّف: حُذفت أو نُفّذت."""
    from tools import due
    if a.id:
        at = due.when(a.at); need(at, 'الموعد بصيغة ISO ومعه المنطقة: --at 2026-12-25T10:00:00+03:00')
        d['wake'] = dict(id=board.clean(a.id, 80), at=at.astimezone(board.TZ).isoformat(timespec='seconds'), setAt=now().isoformat())
    else: d['wake'] = None
    return dict(wake=save(d)['wake'])

def stop(d, a):
    """«وقّف» أو «وقّف الإنتاج»: production، والرصد اليومي يبقى ويحفظ الفرص بمصادرها. «وقّف الكل»: all، ولا استدعاء مجدول حتى «استأنف»."""
    d.update(stopped=True, scope=a.scope, stoppedAt=now().isoformat(), stopWords=board.clean(a.words, 200), resumeAt=None); save(d); r = check(d, quiet=True)
    return dict(stopped=True, scope=a.scope, note='لن يبدأ أي استئناف حتى resume', todo=r['todo'], also='أوقف الوكلاء وطابور التصيير' + ('، وراجع قائمة المجدوِل: لا مهمة مفعّلة لهذا الاستوديو' if a.scope == 'all' else ''))

def daily(d, a):
    """مهمة الرصد اليومية عند المجدوِل: معرّفها، وهل هي مفعّلة هناك الآن. يُكتب بعد التنفيذ عند المجدوِل لا قبله."""
    old = d.get('daily') or {}; key = board.clean(a.id, 80) or old.get('id'); need(key, 'معرّف المهمة اليومية مطلوب أول مرة: --id trig_…')
    d['daily'] = dict(id=key, on=not a.off, at=now().isoformat()); save(d); return dict(daily=d['daily'], todo=check(d, quiet=True)['todo'])

def hold(d, a):
    """مهمة تنتظر مادة ناقصة: تبقى بمكانها ولا تأخذ دوراً، والدور للجاهز من الطرف الآخر. بلا --needs وصلت المادة."""
    row = next((x for x in d['queue'] if x['id'] == a.id), None); need(row, 'لا مهمة بهذا المعرّف'); need(row['status'] == 'queued', 'المهمة ليست في الانتظار: ' + row['status'])
    row.pop('needs', None)
    if a.needs: row['needs'] = board.clean(a.needs, 200)
    save(d); return dict(id=row['id'], needs=row.get('needs', ''), ready=not a.needs)

def watch(minutes, every, sleep=time.sleep):
    """يعيد الفحص حتى يستحق شغل، ويعيد رفع المعتمد المتعثّر في موعده، بلا كلود. وينتهي من أول فحص إن خلت المدّة من موعد:
    انتهاء أمر الخلفية يوقظ كلود، فلا يُترك يعمل لينتهي بلا شيء."""
    from tools import due, uploads
    end = now() + timedelta(minutes=minutes)
    while True:
        d = load()
        if not d['stopped']: uploads.retry()
        r = check(d, 'watch'); t = due.when(r['next'])
        if r['due'] or r['stopped'] or not t or t > end: return r
        sleep(min(every, max(1, (t - now()).total_seconds())))

def shape(key):
    """صيغة المهمة من معرّفها: عريض ليوتيوب، صور، كاروسيل، فيلم، ستوري، حملة. العريض أولاً: ‎-film-wide- ليس ريلاً."""
    return next((k for k in ('wide', 'img', 'car', 'film', 'sty', 'camp', 'motion') if f'-{k}-' in key), 'other')

def lane(d, x):
    """قديم أو جديد بحسب تاريخ دخول المهمة الطابور."""
    return 'old' if str(x.get('createdAt', ''))[:10] < d['share']['before'] else 'new'

def share(d, a):
    """حصّة القديم من الدورات حتى يفرغ (المالك ٢٠٢٦-١٢-٢٥: «الشغل القديم… ياخذ ٥٠٪ من شغلك لنخلصه بترجع طبيعي»). بلا --old تُلغى."""
    if a.old:
        need(0 < a.old < 100 and a.words, 'الحصّة بين ١ و٩٩، ومعها كلام المالك في --words'); __import__('datetime').date.fromisoformat(a.before)
        d['share'] = dict(old=a.old, before=a.before, words=board.clean(a.words, 300), at=now().isoformat(), done=dict(old=0, new=0))
    else: d.pop('share', None)
    save(d); return dict(share=d.get('share'), waiting={k: sum(x['status'] == 'queued' and lane(d, x) == k for x in d['queue']) for k in ('old', 'new')} if d.get('share') else {})

def turn(d):
    """من دوره؟ العاجل أولاً، ثم المشروع الأقل إنتاجاً، ثم عائلة غير الأخيرة، ثم صيغة لم تُعمل آخر مرتين، ثم ترتيب الوصول (المالك ٢٠٢٦-١٢-٢٤: «متنوعًا ومتوازنًا لجميع مشاريعي»)."""
    import collections
    from tools import due
    past = d.get('served', []); n = collections.Counter(p for p, _ in past); near = [s for _, s in past[-2:]]; mine = collections.Counter(past_ for past_ in map(tuple, past))
    wait = [x for x in d['queue'] if due.ready(x, now())]; s = d.get('share')
    if s:                                   # الأبعد عن حصّته يأخذ الدور، والعاجل فوق القسمة. ونصف فرغ أو ينتظر مادة يترك دوره للآخر
        side = 'old' if s['done']['old'] * (100 - s['old']) <= s['done']['new'] * s['old'] else 'new'; wait = [x for x in wait if x['priority'] == 'urgent'] or [x for x in wait if lane(d, x) == side] or wait
    return min(wait, key=lambda x: (x['priority'] != 'urgent', n[x['project']], bool(past) and x['project'].startswith('lynomia') == past[-1][0].startswith('lynomia'), shape(x['id']) in near, mine[x['project'], shape(x['id'])], x.get('seq', 0)), default=None)

def start(d, a):
    need(not d['stopped'], 'الاستوديو موقوف بطلب المالك. استعمل resume أولاً.')
    if d['lock']:
        raise ValueError('دورة شغّالة منذ ' + d['lock']['since'] + ' على ' + d['lock']['task'] +
                         '. لا تشغّل نسخة ثانية.')
    row = next((x for x in d['queue'] if x['id'] == a.id), None) if a.id else \
          turn(d)
    need(row, 'لا مهمة في الطابور' if not a.id else 'لا مهمة بهذا المعرّف')
    need(row['status'] == 'queued', 'المهمة ليست في الانتظار: ' + row['status'])
    need(not row.get('needs'), 'المهمة تنتظر مادة: ' + str(row.get('needs')) + '. بعد وصولها: cycle.py hold --id ' + row['id'])
    from tools import learn                # ما تعلّمناه من أعمال تشبهه، قبل أول خطوة. ويُقرأ قبل القفل: مشروع بلا ذاكرة يُرفض والطابور كما هو (اختبار الاستئناف ٢٥ ديسمبر ترك قفلاً على مهمة لم تبدأ)
    if not known(row['project']):          # تترك دورها لغيرها بسببها المكتوب: كانت تُختار كل مرة فيقف الطابور عليها
        row['needs'] = 'تعذّر بدؤها: مشروع بلا ذاكرة ' + board.clean(row['project'], 60); save(d); raise ValueError(row['needs'] + '. تُركت، والمهمة التالية: cycle.py start')
    try: before = learn.recall(row['task'], row['project'])
    except Exception as e: before = dict(fault='تعذّرت قراءة الدروس: ' + board.clean(f'{type(e).__name__} {e}', 160))      # ملف دروس تالف لا يوقف مهمة سليمة، ويُقال
    row['status'] = 'running'
    started = now()
    planned = d.get('resumeAt')
    drift = None
    if planned:
        from datetime import datetime
        drift = round((started - datetime.fromisoformat(planned)).total_seconds())
    d['lock'] = dict(task=row['id'], project=row['project'], since=started.isoformat(),
                     plannedAt=planned, driftSec=drift, trigger=a.trigger or 'session')
    d['resumeAt'] = None
    save(d)
    held = d.get('wake')                   # بدأنا قبلها: لو تُركت لفتحت كلود بلا شغل
    return dict(started=row['id'], project=row['project'], task=row['task'], **({'todo': f"احذف المهمة المجدولة {held['id']}، ثم cycle.py wake"} if held else {}),
                plannedAt=planned, actualAt=started.isoformat(), driftSec=drift,
                before=before)

def end(d, a):
    need(d['lock'], 'لا دورة شغّالة')
    need(a.result, 'النتيجة مطلوبة')
    lock = d['lock']
    row = next((x for x in d['queue'] if x['id'] == lock['task']), None)
    need(row, 'المهمة المقفولة غير موجودة')
    need(a.status in ('done', 'part', 'blocked'), 'الحالة done أو part أو blocked')
    if a.status != 'blocked':               # لا يعتمد أحد عمله: المراجع يقيّم صانعه أولاً، وعمل ردّه لا يُغلق
        from tools import learn
        ok, why = learn.passed(row['project'], row['id'], a.maker, lock['since'])
        need(ok, why + f'. lab.py rate ROLE --as staff --work {row["id"]} --project {row["project"]} --by reviewer --score')
    row['status'] = 'queued' if a.status == 'part' else a.status      # الدفعة الكبيرة تُنجز على أجزاء، وتعود إلى الدور بما أُنجز منها
    if a.status != 'blocked':
        d.setdefault('served', []).append([row['project'], shape(row['id'])]); d['served'] = d['served'][-400:]
        if d.get('share'):
            from tools import due
            if any(due.ready(x, now()) and lane(d, x) != lane(d, row) for x in d['queue']): d['share']['done'][lane(d, row)] += 1      # المناصفة ما دام في الطرفين جاهز: ما أُنجز والآخر ينتظر مادته لا يُطالَب به بعدها
            if not any(x['status'] == 'queued' and lane(d, x) == 'old' for x in d['queue']): d['share'] = None      # خلص القديم: يرجع الترتيب الطبيعي وحده
    if a.status == 'part': row.setdefault('parts', []).append(dict(at=now().isoformat(), result=board.clean(a.result, 300)))
    ended = now()
    resume = ended + timedelta(minutes=GAP_MIN)
    d['lastCycle'] = dict(id=lock['task'], project=lock['project'], startedAt=lock['since'],
                          plannedAt=lock.get('plannedAt'), driftSec=lock.get('driftSec'),
                          trigger=lock.get('trigger'), endedAt=ended.isoformat(), status=a.status,
                          result=board.clean(a.result, 600))
    d['history'].append(d['lastCycle'])
    d['history'] = d['history'][-40:]
    d['cycles'] += 1
    d['lock'] = None
    d['resumeAt'] = resume.isoformat()
    if a.next_project:
        need(a.reason, 'سبب اختيار المشروع التالي مطلوب')
        d['nextChoice'] = dict(project=board.clean(a.next_project, 60),
                               reason=board.clean(a.reason, 300),
                               chosenBy=board.clean(a.chosen_by or 'مدير المحتوى + مدير التصميم', 80),
                               at=ended.isoformat())
    save(d)
    r = check(d)                           # الفحص هنا، قبل أي جدولة: لا موعد يعني لا مهمة ولا نداء
    return dict(ended=lock['task'], endedAt=ended.isoformat(), resumeAt=resume.isoformat(),
                nextChoice=d['nextChoice'], next=r['next'], todo=r['todo'])

def close(d, a):
    """يُغلق مهمة منتظرة تمّت خارج دورة، بسببها. لا يحذفها: تبقى في الطابور بحالها وتاريخها."""
    row = next((x for x in d['queue'] if x['id'] == a.id), None); need(row, 'لا مهمة بهذا المعرّف'); need(row['status'] == 'queued', 'المهمة ليست في الانتظار: ' + row['status']); need(a.why.strip(), 'اكتب كيف تمّت')
    row.update(status='done', result=board.clean(a.why, 300), closedAt=now().isoformat()); save(d); return dict(closed=row['id'])

def health():
    """[(البند، ok أو warn أو bad، التفصيل)]: صحة النظام بفحص الآن لا من ذاكرة. بلا شبكة ولا رصيد."""
    import shutil, subprocess
    from tools import due
    out, day, seen = [], now(), []; f = board.state() / 'studio-overview/health.json'; old = json.loads(f.read_text(encoding='utf-8')) if f.is_file() else {}
    say = lambda name, state, note: out.append(dict(name=name, state=state, note=note))
    def tried(name, fn):
        try: fn()
        except Exception as e: say(name, 'bad', f'{type(e).__name__}: {str(e)[:140]}')
    def disk():
        from tools import runs
        free = runs.free(); shut = sorted(n for n, g in runs.NEED.items() if runs.room(n, g)); heavy = max(runs.NEED.values()) + runs.FLOOR
        past = [(__import__('datetime').datetime.fromisoformat(x['at']), x['free']) for x in old.get('disk', [])]; seen.extend([dict(at=day.isoformat(), free=round(free, 2))]); before = [x for x in past if (day - x[0]).total_seconds() > 43200]
        rate = (before[0][1] - free) / ((day - before[0][0]).total_seconds() / 86400) if before else 0
        say('المساحة', 'bad' if shut else 'warn' if free < heavy + 2 else 'ok', f'الفاضي {free:.1f} غ.ب' + (f'، ولا تبدأ {len(shut)} عمليات ثقيلة حتى يتّسع: ' + '، '.join(shut[:4]) if shut else f'، ويكفي كل عملية (أثقلها {heavy:.1f})') + (f'، وتنقص {rate:.1f} في اليوم فتضيق بعد نحو {max(0, (free - heavy) / rate):.0f} أيام' if rate > .2 else '') + '. لا يُحذف شيء تلقائياً')
    def memory():
        bad, n = [], 0
        for f in board.state().rglob('*.json'):
            n += 1
            try: json.loads(f.read_text(encoding='utf-8-sig'))
            except ValueError: bad.append(str(f.relative_to(board.state())))
        say('ملفات الذاكرة', 'bad' if bad else 'ok', f'{n} ملفاً يُقرأ كلّه' if not bad else f'{len(bad)} لا يُقرأ: ' + '، '.join(bad[:4]))
    def saved():
        rows = json.loads((board.state() / 'backups.json').read_text(encoding='utf-8')); last = {}
        for r in rows: last[r['part']] = max(last.get(r['part'], ''), board.iso(r['at']))
        age = (day - __import__('datetime').datetime.fromisoformat(last['state'])).total_seconds() / 3600
        say('النسخة الاحتياطية', 'ok' if age < 30 else 'warn' if age < 72 else 'bad', f'آخر نسخة للذاكرة قبل {age:.0f} ساعة، والأجزاء المحفوظة {len(last)}')
    def queue():
        d = load(); lock = d.get('lock'); wait = sum(x['status'] == 'queued' for x in d['queue'])
        halt = due.scope(d); left = (d.get('daily') or {}).get('on') and halt == 'all'; lack = sum(bool(x.get('needs')) and x['status'] == 'queued' for x in d['queue'])
        say('الطابور', 'bad' if left else 'warn' if lock else 'ok', f'{wait} مهمة، ' + {'': 'يعمل', 'production': 'الإنتاج موقوف والرصد يومي', 'all': 'كله موقوف حتى «استأنف»'}[halt] + (f'، و{lack} تنتظر مادة' if lack else '')
            + ('، وقفل دورة لم تُغلق' if lock else '') + ('، ومهمة الرصد اليومية ما زالت مفعّلة عند المجدوِل' if left else ''))
    def trend():
        last = max((f.stem for f in (board.state() / 'studio-overview/trends').glob('20*.json')), default='')
        age = (day.date() - __import__('datetime').date.fromisoformat(last)).days if last else 99
        say('رصد الترندات', 'ok' if age <= 1 else 'warn', f'آخر رصد {last}' if last else 'لا رصد')
    def engines():
        from tools import explore
        need_ = {n: shutil.which(n) for n in ('ffmpeg', 'ffprobe', 'node')}; lost = [n for n, p in need_.items() if not p]
        ok, why = __import__('access').browser()
        say('المحرّكات', 'bad' if lost or not ok else 'ok', ('ناقص: ' + '، '.join(lost)) if lost else f'ffmpeg وnode والمتصفّح تعمل' if ok else why)
    def look():
        files = [Path('.studio-local'), board.state()]; scene = Path(json.loads((board.state() / 'studio-overview/health.json').read_text()).get('scenes', '')) if (board.state() / 'studio-overview/health.json').is_file() else Path('')
        here = scene.is_dir() and str(scene) != '.'
        say('محرّك المشاهد', 'ok' if here else 'warn', 'مجلده موجود هنا' if here else 'ليس في هذه الحاوية: `python3 backup.py --fetch work,assets,scenes DIR` يعيده من Drive')
    def code():
        dirty = subprocess.run(['git', 'status', '--porcelain'], capture_output=True, text=True).stdout.strip().splitlines(); ahead = subprocess.run(['git', 'rev-list', '--count', '@{u}..HEAD'], capture_output=True, text=True).stdout.strip()
        say('الكود', 'warn' if dirty or ahead not in ('0', '') else 'ok', f'{len(dirty)} ملفاً غير محفوظ، و{ahead or "؟"} حفظاً لم يُرفع' if dirty or ahead not in ('0', '') else 'محفوظ ومرفوع')
    def know():
        import knowledge
        bad = sum(len(knowledge.check(p)[0]) for p in knowledge.projects())
        say('معرفة المشاريع', 'warn' if bad else 'ok', f'{bad} بنداً مرفوضاً' if bad else 'بلا بند مرفوض')
    def credit():
        import cost
        from tools import voice
        w = cost.watch(cost.judge(voice.history())); say('رصيد الصوت', w['state'], f"الباقي {w['left'] if w['left'] is not None else 'غير متاح'}، والخطة تحتاج {w['need'] or 'غير متاح'}" + ''.join('. ' + a['text'] for a in w['alerts'][:2]))
    def shown():
        p = board.state() / 'studio-overview/published.json'
        if not p.is_file(): return say('اللوحة', 'warn', 'لا رفع مسجّل من هذه الحاوية بعد')
        r = json.loads(p.read_text(encoding='utf-8')); age = (day - __import__('datetime').datetime.fromisoformat(r['at'])).total_seconds() / 3600
        say('اللوحة', 'bad' if not r['ok'] else 'ok' if age < 26 else 'warn', f"فشل آخر رفع: {r.get('why')}" if not r['ok'] else f'رُفعت قبل {age:.0f} ساعة وقُرئت بعد الرفع')
    def ran():
        from tools import runs
        near = [r for r in runs.rows(2) if (day - __import__('datetime').datetime.fromisoformat(r['at'])).total_seconds() < 86400]; bad = [r for r in near if r['result'] in ('failed', 'killed', 'space')]
        say('التشغيلات', 'warn' if bad else 'ok', f'{len(near)} تشغيلاً في يوم' + (f'، تعثّر منها {len(bad)}: ' + '، '.join(dict.fromkeys(r['name'] for r in bad[-6:])) if bad else ' بلا تعثّر'))
    def learnt():
        from tools import learn, runs
        import collections
        errors = [r for p in ['', *learn.projects()] for r in learn.load(p)['errors']]; live = [r for r in errors if r['state'] != 'closed']; known = {r['where'] for r in errors}
        fell = collections.Counter(r['name'] for r in runs.rows(2) if r['result'] in ('failed', 'killed')); lost = [n for n, k in fell.items() if k > 1 and n not in known]
        say('التعلّم', 'warn' if live or lost else 'ok', f'{len(errors)} خطأ مسجّل، مفتوح منها {len(live)}' + (f"، وتعثّر مرتين فأكثر بلا سجل: {'، '.join(lost[:5])}" if lost else ''))
    def called():
        from tools import due, uploads
        d, u = due.data(board.state() / 'studio-overview'), uploads.data() or {}; bad = (u.get('check') or {}).get('n', 0)
        if d: say('الفحص قبل كلود', 'warn' if d['empty'] else 'ok', f"{d['light']} فحصاً خفيفاً في أسبوع، وفتح المجدوِل كلود {d['wakes']} مرة" + (f"، منها {d['empty']} بلا شغل" if d['empty'] else ''))
        if u: say('التسليم على Drive', 'bad' if u['stuck'] else 'warn' if bad or u['waiting'] else 'ok', f"{u['waiting']} رفع يُعاد وحده، و{u['stuck']} يحتاج نظرة" + (f"، و{bad} ملف لا يطابق إيصاله" if bad else '، وما سُلّم يطابق إيصالاته'))
    for name, fn in (('الفحص قبل كلود', called), ('التعلّم', learnt), ('رصيد الصوت', credit), ('اللوحة', shown), ('التشغيلات', ran), ('المساحة', disk), ('ملفات الذاكرة', memory), ('النسخة الاحتياطية', saved), ('الطابور', queue), ('رصد الترندات', trend), ('المحرّكات', engines), ('محرّك المشاهد', look), ('معرفة المشاريع', know), ('الكود', code)): tried(name, fn)
    board.write(f, {**old, 'disk': (old.get('disk', []) + seen)[-200:], 'at': day.isoformat(), 'rows': out}); return out

def doing(a):
    """ما يعمل عليه الفريق الآن، للوحة: يبدأ بـ--what و--who، ويُغلق بـ--done رقم، ويُوقف بـ--halt رقم مع --why."""
    f = board.state() / 'studio-overview/now.json'
    with board.locked('now'):
        d = json.loads(f.read_text(encoding='utf-8')) if f.is_file() else dict(doing=[], finished=[], halted=[], n=0)
        if a.what:
            d['n'] += 1; d['doing'].append(dict(id=d['n'], what=board.clean(a.what, 200), who=board.clean(a.who, 30), tool=board.clean(a.tool, 100), project=board.clean(a.project, 60), since=now().isoformat()))
        for num, to in ((a.done, 'finished'), (a.halt, 'halted')):
            if num:
                row = next((x for x in d['doing'] if x['id'] == num), None); need(row, 'لا عمل بهذا الرقم'); need(to != 'halted' or a.why, 'اكتب سبب التوقف --why')
                d['doing'].remove(row); d[to].append({**row, 'at': now().isoformat(), 'result': board.clean(a.result, 240), 'why': board.clean(a.why, 240)}); d[to] = d[to][-60:]
                from tools import runs; began = __import__('datetime').datetime.fromisoformat(row['since'])
                runs.event('studio-' + (row['who'] or 'producer'), 'ok' if to == 'finished' else 'refused', (now() - began).total_seconds(), kind='staff', who=row['who'], project=row['project'], item=row['what'][:80])          # عمل الموظف في السجل نفسه
        d['at'] = now().isoformat(); board.write(f, d)
    return dict(doing=[(x['id'], x['what']) for x in d['doing']])

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='op', required=True)
    sub.add_parser('show')
    sub.add_parser('health', help='صحة النظام الآن: المساحة والذاكرة والنسخة والطابور والمحرّكات')
    g = sub.add_parser('doing', help='ما يجري الآن، للوحة')
    for k in ('what', 'who', 'tool', 'project', 'result', 'why'): g.add_argument('--' + k, default='')
    g.add_argument('--done', type=int, default=0); g.add_argument('--halt', type=int, default=0)
    c = sub.add_parser('stop', help='«وقّف»: production والرصد يبقى يومياً. «وقّف الكل»: all'); c.add_argument('scope', nargs='?', default='production', choices=('production', 'all')); c.add_argument('--words', default='', help='كلام المالك')
    sub.add_parser('resume', help='«استأنف»')
    c = sub.add_parser('daily', help='حال مهمة الرصد اليومية عند المجدوِل، بعد تغييرها هناك'); c.add_argument('--id', default=''); c.add_argument('--off', action='store_true')
    c = sub.add_parser('hold', help='مهمة تنتظر مادة ناقصة. بلا --needs: وصلت'); c.add_argument('--id', required=True); c.add_argument('--needs', default='')
    c = sub.add_parser('due', help='فحص خفيف: في شغل مستحق؟ ومتى الموعد القادم؟ الخروج ٠ مستحق، و٣ لا شيء')
    c.add_argument('--by', default='session', choices=('session', 'wake'), help='wake: أول أمر بعد أن فتح المجدوِل كلود')
    c = sub.add_parser('watch', help='الفحص نفسه في الخلفية حتى يستحق شغل، بلا كلود')
    c.add_argument('--minutes', type=float, default=100); c.add_argument('--every', type=float, default=60, help='ثوانٍ بين فحصين')
    c = sub.add_parser('wake', help='يقيّد المهمة المجدولة الوحيدة، وبلا --id يمحو قيدها')
    c.add_argument('--id', default=''); c.add_argument('--at', default='')
    c = sub.add_parser('share', help='حصّة الطابور القديم من الدورات حتى يفرغ، بأمر المالك'); c.add_argument('--old', type=int, default=0, help='بالمئة'); c.add_argument('--before', default='', help='ما دخل الطابور قبل هذا اليوم قديم'); c.add_argument('--words', default='')
    t = sub.add_parser('retry', help='يعيد مهمة محجوبة إلى الانتظار بعد زوال سببها')
    t.add_argument('--id', required=True)
    t.add_argument('--why', required=True, help='ما الذي تغيّر')
    t = sub.add_parser('close', help='مهمة منتظرة تمّت خارج دورة'); t.add_argument('--id', required=True); t.add_argument('--why', required=True)
    q = sub.add_parser('add')
    q.add_argument('--project', required=True)
    q.add_argument('--task', required=True)
    q.add_argument('--priority', default='normal', choices=PRIORITIES)
    q.add_argument('--why', default='')
    q.add_argument('--id', default='')
    q.add_argument('--at', default='', help='موعد دخولها الطابور إن كان معروفاً')
    s = sub.add_parser('start')
    s.add_argument('--id', default='')
    s.add_argument('--trigger', default='', help='scheduled أو session — من شغّل الدورة')
    e = sub.add_parser('end')
    e.add_argument('--result', required=True)
    e.add_argument('--status', default='done', choices=('done', 'part', 'blocked'))
    e.add_argument('--maker', default='', help='من صنع العمل، وبينها فاصلة إن تعدّدوا')
    e.add_argument('--next-project', default='')
    e.add_argument('--reason', default='')
    e.add_argument('--chosen-by', default='')
    a = p.parse_args()
    if a.op == 'doing': return doing(a)
    if a.op == 'watch': return watch(a.minutes, a.every)
    if a.op == 'health':
        rows = health()
        return dict(ok=not any(r['state'] == 'bad' for r in rows), rows=rows)
    d = load()
    if a.op == 'show':
        out = {k: d.get(k) for k in ('stopped', 'scope', 'lock', 'resumeAt', 'wake', 'daily', 'share', 'nextChoice', 'cycles', 'lastCycle')}
        out['queue'] = [{k: x[k] for k in ('id', 'project', 'task', 'priority', 'status', 'enterAt', 'needs') if k in x} for x in d['queue']]
        return out
    if a.op == 'stop': return stop(d, a)
    if a.op == 'daily': return daily(d, a)
    if a.op == 'hold': return hold(d, a)
    if a.op == 'resume':
        d['stopped'] = False; d['scope'] = None
        save(d)
        return dict(stopped=False, todo=check(d, quiet=True)['todo'])
    if a.op == 'due': return check(d, a.by)
    if a.op == 'wake': return wake(d, a)
    if a.op == 'share': return share(d, a)
    if a.op == 'close': return close(d, a)
    if a.op == 'add':
        add(d, a)
        return dict(queued=len([x for x in d['queue'] if x['status'] == 'queued']))
    if a.op == 'retry':
        row = next((x for x in d['queue'] if x['id'] == a.id), None)
        need(row, 'لا مهمة بهذا المعرّف')
        need(row['status'] == 'blocked', 'المهمة ليست محجوبة: ' + row['status'])
        row['status'] = 'queued'
        row.setdefault('retries', []).append(dict(at=now().isoformat(), why=board.clean(a.why, 300)))
        save(d)
        return dict(requeued=a.id, attempts=len(row['retries']))
    if a.op == 'start':
        return start(d, a)
    if a.op == 'end':
        return end(d, a)

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try:
        with board.locked('cycle') if sys.argv[1:2] != ['watch'] else contextlib.nullcontext():      # أمران معاً: لا تبدأ دورتان ولا تضيع مهمة. والمراقب يقرأ ولا يحبس الطابور
            out = main(); print(json.dumps(out, ensure_ascii=False, indent=2))
        if sys.argv[1:2] in (['due'], ['watch']): sys.exit(0 if out['due'] else 3)
    except (ValueError, KeyError, TypeError, OSError) as e:
        sys.exit('توقف: ' + str(e))
