"""رفع المعتمد الذي تعثّر: يُعاد من ملفه نفسه، بلا إعادة إنتاج ولا مراجعة ولا كلود.

    python3 deliver.py --pending            ما ينتظر، وكم محاولة، ومتى التالية
    python3 deliver.py --retry [--now]      يعيد ما حان موعده، وبـ--now كل ما ينتظر
    python3 deliver.py --verify [--days 3]  الموجود على Drive يطابق إيصالاته: الوجود والبصمة والنوع. يذكر الناقص ولا يرفع مكانه: قد يكون المالك حذفه

الدفتر الخاص: studio-state/studio-overview/uploads.json. يُكتب السطر قبل أول بايت، بعد أن يجتاز العمل كل فحوصه، ومعه ما قيس عنه،
فلا يُعاد قياس ولا تصيير، ورفعٌ قُطعت عمليته نفسها يبقى مقيَّداً. ومن وصل من أول مرة يُمحى سطره: إيصاله يكفي.
ويُحفظ من الملف رابط صلب في .studio-local/held، فلا يضيع إن نُظّف مجلد التصدير.
قبل كل محاولة: الملف موجود وبصمته هي المعتمدة. فإن اختلفت لا يُرفع شيء ويُطلب نظر. وبعد خمس محاولات يقف السكربت ويُطلب نظر.
"""
import contextlib, datetime as dt, fcntl, hashlib, json, os, re, subprocess, sys
from pathlib import Path
import board
from tools import meter

WAIT = (1, 5, 15, 60, 180)            # دقائق قبل المحاولة التالية: بعد الأولى دقيقة، ثم خمس… وبعدها يحتاج نظرة
BUSY = 25                             # دقيقة: رفع بدأ ولم يقل شيئاً بعدها عمليته قُطعت
TOOL = {'film': 'deliver.py', 'image': 'image_kit.py'}
STATES = {'sending': 'يُرفع الآن', 'waiting': 'ينتظر إعادة الرفع', 'done': 'وصل', 'stuck': 'تعثّر خمس مرات ويحتاج نظرة', 'lost': 'ملفه المعتمد غاب أو تغيّر'}


def home(): return board.state() / 'studio-overview' / 'uploads.json'
def rows(): return board.read(home(), {}).get('rows', [])
def ours(all_=None):
    """ما سُلّم من هذا الجهاز: ملفه هنا. ورفع تعثّر عند عامل آخر يعيده هو."""
    import together
    who = together.me(); return [r for r in (rows() if all_ is None else all_) if not who or r.get('by', who) == who]
def find(key): return next((r for r in rows() if r['id'] == key), None)
def later(minutes): return (board.now() + dt.timedelta(minutes=minutes)).isoformat()


def digest(f):
    h = hashlib.sha256()
    with open(f, 'rb') as s:
        for block in iter(lambda: s.read(1 << 20), b''): h.update(block)
    return h.hexdigest()


@contextlib.contextmanager
def book():
    """قراءة وتعديل وحفظ تحت قفل واحد."""
    with board.locked('uploads'):
        d = board.read(home(), {}); d.setdefault('rows', []); yield d['rows']
        d['rows'] = [r for r in d['rows'] if r['state'] != 'done'] + [r for r in d['rows'] if r['state'] == 'done'][-60:]; home().parent.mkdir(parents=True, exist_ok=True); board.write(home(), d)


def keep(file, name):
    """نسخة لا تكلّف مساحة: رابط صلب. وإن تعذّر (قرص آخر) يبقى المسار الأصلي وحده."""
    box = meter.STATE / 'held'; box.mkdir(parents=True, exist_ok=True); to = box / name
    try:
        if not to.exists() or not to.samefile(file): to.unlink(missing_ok=True); os.link(file, to)
        return str(to)
    except OSError: return ''


def begin(kind, project, name, file, sha, facts, work=''):
    """قبل أول بايت: الملف المعتمد وما قيس عنه في الدفتر. يعيد معرّف سطره."""
    import together
    key = f'{sha[:12]}-{name}'; together.fence(project, together.base(work or name), 'تسليم'); who = together.me()          # عمل بيد عامل آخر لا يُسلَّم من هنا
    with book() as all_:
        r = next((x for x in all_ if x['id'] == key), None)
        if not r: r = dict(id=key, kind=kind, project=project, work=work or name, name=name, file=str(Path(file).resolve()), held=keep(file, name), sha256=sha, size=os.path.getsize(file), at=board.now().isoformat(), tries=[]); all_.append(r)
        r.update(facts=facts, state='sending', next=later(BUSY), **({'by': who} if who else {}))
    return key


def plain(why):
    """سبب السقوط بكلام يُقرأ في اللوحة. وما لا نعرفه يبقى آخر سطر من الأداة كما هو."""
    t = str(why or '').strip(); last = ' '.join(t.splitlines()[-1].split()) if t else ''
    for words, say in (('RemoteDisconnected|URLError|timed out|TimeoutError|Connection|ConnectionReset|Temporary failure|IncompleteRead|Tunnel', 'انقطع الاتصال بـDrive'), ('invalid_grant|HTTP 40[13]|HTTP Error 40[13]|تجديد رمز الوصول', 'رفض Drive التفويض'), ('storageQuota|quota', 'مساحة Drive ممتلئة'), ('HTTP (?:Error )?5[0-9]{2}', 'خطأ مؤقت عند Drive'), ('No space left', 'امتلأ القرص هنا')):
        if re.search(words, t): return say
    return (last or 'بلا سبب من الأداة')[:240]


def failed(key, why):
    """محاولة سقطت: سببها، وموعد التي بعدها، أو يُطلب نظر."""
    why = plain(why)
    with book() as all_:
        r = next(x for x in all_ if x['id'] == key); r['tries'].append(dict(at=board.now().isoformat(), ok=False, why=why)); n = len(r['tries'])
        r.update(why=why, state='waiting' if n <= len(WAIT) else 'stuck', next=later(WAIT[n - 1]) if n <= len(WAIT) else '')
    logged(r, False, why); return r


def logged(r, ok, why=''):
    """المحاولة في سجل العمل نفسه، فتظهر على صفحته في اللوحة."""
    from tools import learn
    try: learn.tried(r['work'], r['project'], 'upload', ok, why, 'السكربت', n=len(r['tries']))
    except (ValueError, OSError) as e: print('  لم تُسجَّل محاولة الرفع في سجل العمل:', e, file=sys.stderr)


def settle(key, file_id):
    """وصل: يُغلق سطره وتبقى محاولاته. ومن وصل من أول مرة لا سطر له."""
    with book() as all_:
        r = next((x for x in all_ if x['id'] == key), None)
        if not r: return
        if r.get('held'): Path(r['held']).unlink(missing_ok=True); r['held'] = ''
        if not r['tries']: all_.remove(r); r = None
        else: r['tries'].append(dict(at=board.now().isoformat(), ok=True)); r.update(state='done', next='', why='', fileId=file_id, doneAt=board.now().isoformat())
    if r: logged(r, True)


def rename(key, name):
    """أخذ غيره رقم نسخته وهو ينتظر: يتغيّر اسمه وتبقى محاولاته."""
    with book() as all_: r = next(x for x in all_ if x['id'] == key); r.update(id=f"{r['sha256'][:12]}-{name}", name=name)


def source(r):
    """الملف المعتمد نفسه: من مكانه، أو من نسخته المحفوظة. وإلا ('', السبب)."""
    seen = False
    for f in (r['file'], r.get('held')):
        if f and Path(f).is_file():
            seen = True
            if digest(f) == r['sha256']: return f, ''
    return '', 'الملف تغيّر بعد اعتماده، فلا يُرفع' if seen else 'الملف المعتمد غير موجود على هذا الجهاز'


def retry(now=False):
    """يعيد ما حان موعده. كل محاولة أداة التسليم نفسها تكمل من سطرها: لا تصيير ولا صوت ولا مراجعة."""
    out = []; guard = meter.STATE / 'locks' / 'uploads-run.lock'; guard.parent.mkdir(parents=True, exist_ok=True)
    with guard.open('w') as h:
        try: fcntl.flock(h, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: return out                                     # إعادة أخرى تعمل الآن
        for r in ours():
            late = str(r.get('next')) <= board.now().isoformat()
            if r['state'] not in ('waiting', 'sending') or not (late or now and r['state'] == 'waiting'): continue
            if r['state'] == 'sending': r = failed(r['id'], 'انقطعت العملية أثناء الرفع قبل جوابه')
            f, why = source(r)
            if not f:
                with book() as all_: next(x for x in all_ if x['id'] == r['id']).update(state='lost', why=why, next='')
                out.append((r['name'], 'lost', why)); continue
            q = subprocess.run([sys.executable, TOOL[r['kind']], '--resume', r['id']], cwd=meter.ROOT, capture_output=True, text=True, timeout=1800, env={**os.environ, 'STUDIO_PROJECT': r['project']})
            got = find(r['id']) or next((x for x in rows() if (x['project'], x['sha256']) == (r['project'], r['sha256'])), r)      # أخذت رقم نسخة جديداً: يُعرف ببصمته
            if got['state'] != 'done' and len(got['tries']) == len(r['tries']): got = failed(got['id'], (q.stderr or q.stdout).strip()[-200:] or f'خرج {q.returncode}')      # سقطت الأداة قبل أن تقيّد محاولتها
            out.append((r['name'], got['state'], got.get('why', '')))
    return out


def show():
    l = [r for r in rows() if r['state'] != 'done']
    for r in l: print(f"{r['name']} · {STATES[r['state']]} · محاولات {len(r['tries'])}" + (f" · التالية {r['next'][11:16]}" if r.get('next') else '') + f" · {r.get('why', '')}")
    print(f'{len(l)} ينتظر' if l else 'لا رفع معلّق'); return bool(l)


# ——— ما على Drive يطابق إيصالاته ———
def receipts(days=0):
    """كل ما سُلّم: (المشروع، الاسم، معرّفه، بصمته، ملفه المحلي إن وُجد). days يحصره بآخر أيام."""
    since = (board.now() - dt.timedelta(days=days)).date().isoformat() if days else ''; out = []
    for f in board.state().glob('*/receipts*/*/*.json'):
        r = board.read(f, {})
        if not isinstance(r, dict): continue                          # قائمة ما حُذف من الجهاز بعد وصوله تُحفظ بين الإيصالات، وليست إيصالاً
        if r.get('fileId') and r.get('sha256Checksum') and not r.get('archived') and not str(r.get('project')).startswith('studio-') and str(r.get('verifiedAt') or r.get('checkedAt') or '')[:10] >= since: out.append((r.get('project', ''), r.get('name', ''), r['fileId'], r['sha256Checksum'], ''))
    local = meter.STATE / 'images'
    for r in board.read(board.state() / 'images.json', []):
        if r.get('fileId') and r.get('sha256') and not r.get('archived') and (not since or str(r.get('at', '9'))[:10] >= since): out.append((r.get('project', ''), r['name'], r['fileId'], r['sha256'], str(local / r['name'])))
    return out


def verify(days=0, listing=None):
    """يقارن كل إيصال بما يقوله Drive الآن، بقائمة واحدة لا بطلب لكل ملف. يعيد [(الاسم، ما الخلل)]."""
    import drive_upload as D
    there = listing if listing is not None else D.everything(D.access_token()); bad, all_ = [], receipts(days)
    for p, name, fid, sha, f in all_:
        g = there.get(fid)
        why = 'غير موجود على Drive' if not g else 'في سلّة المحذوفات' if g.get('trashed') else 'بصمته تغيّرت' if g.get('sha256Checksum') not in (None, sha) else 'نوعه خاطئ فلا يُفتح' if D.KINDS.get(Path(name).suffix.lower(), ('',))[0] not in ('', g.get('mimeType')) else ''
        if why: bad.append(dict(project=p, name=name, why=why, local=bool(f and Path(f).is_file() and digest(f) == sha)))
    d = dict(at=board.now().isoformat(), checked=len(all_), days=days, bad=bad); board.write(board.state() / 'studio-overview' / 'drive-check.json', d)
    return d


def data():
    """للوحة: ما ينتظر، وما وصل بعد تعثّر، وآخر مطابقة لـDrive."""
    l, c = rows(), board.read(board.state() / 'studio-overview' / 'drive-check.json', {}); keep_ = ('project', 'work', 'name', 'state', 'why', 'next', 'at', 'doneAt')
    if not l and not c: return None
    return dict(rows=[{**{k: r[k] for k in keep_ if r.get(k)}, 'tries': len(r['tries'])} for r in reversed(l)][:30], waiting=sum(r['state'] == 'waiting' for r in l), stuck=sum(r['state'] in ('stuck', 'lost') for r in l), check={**{k: c[k] for k in ('at', 'checked', 'days')}, 'bad': c['bad'][:20], 'n': len(c['bad'])} if c else None)
