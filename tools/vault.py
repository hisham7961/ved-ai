"""مخزن الجلسات المشفّر، وأسماء بيانات الدخول، وماسح الأسرار. لا يطبع قيمة أبداً.

    python3 tools/vault.py names PROJECT TARGET     الاسمان اللذان يضيفهما المالك بيده في إعدادات البيئة
    python3 tools/vault.py status PROJECT [TARGET]  موجود أو غير موجود، وانتهاء الجلسة، بلا قيم
    python3 tools/vault.py drop PROJECT TARGET      يمحو جلسة محفوظة
    python3 tools/vault.py scan PATH [PATH…]        ملفات أو مجلدات
    python3 tools/vault.py scan --staged            ما سيدخل في الحفظ القادم
    python3 tools/vault.py scan --tracked           كل ما في Git الآن
    python3 tools/vault.py scan --history           كل ملف وكل رسالة حفظ مرّا على Git
    python3 tools/vault.py scan --backup            ما تجمعه النسخة الاحتياطية

الجلسة تُشفَّر بـage في .studio-local/vault/PROJECT/TARGET.age، ومشروعها وهدفها وانتهاؤها داخل المشفّر.
المفتاح من STUDIO_VAULT_KEY إن وُجد، وإلا مفتاح مؤقّت لكل مشروع في ذاكرة الجهاز يزول معه. لا يُكتب على القرص.
الماسح يخرج بـ١ إن وجد شيئاً، ويسمّي الملف والسطر والنوع وحدها."""
import argparse, json, math, os, re, subprocess, sys, tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import backup, board, studio
from tools import meter

ME = getattr(os, 'getuid', lambda: 0)()
MEMORY = Path('/dev/shm') / f'studio-vault-{ME}'
LONGEST, BIG = 24 * 90, 5_000_000               # أطول جلسة بالساعات، وأكبر حمولة بالبايت
IDENTITY = re.compile(r'AGE-SECRET-KEY-(?:PQ-)?1[0-9A-Z]{40,}')


class Pair(tuple):
    def __repr__(self): return '(محجوب، محجوب)'
    __str__ = __repr__


class State(dict):
    def __repr__(self): return '{جلسة محجوبة}'
    __str__ = __repr__


# ---------------------------------------------------------------- المخزن

def ids(project, target):
    try:
        return studio.slug(project), studio.slug(target)
    except (TypeError, argparse.ArgumentTypeError):
        raise ValueError('معرّف المشروع أو الهدف غير سليم: أحرف إنجليزية صغيرة وأرقام وشرطات.') from None


def place(project, target):
    project, target = ids(project, target); out = meter.STATE / 'vault' / project / f'{target}.age'
    if out.is_symlink() or out.parent.resolve() != out.parent.absolute():
        raise ValueError('مسار المخزن يمرّ برابط رمزي، ولا يُكتب عبره.')
    return out


def private(folder):
    """مجلد 0700 لنا وحدنا، لا رابط ولا ملك غيرنا."""
    folder.mkdir(mode=0o700, parents=True, exist_ok=True); s = folder.lstat()
    if folder.is_symlink() or s.st_uid != ME:
        raise ValueError('مجلد المخزن ليس لنا أو هو رابط: ' + str(folder))
    folder.chmod(0o700); return folder


def put(path, data, once=False):
    """يكتب 0600 كاملاً أو لا يكتب. once: لا يستبدل الموجود."""
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix='.new-')        # mkstemp يفتح 0600
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
        if once:
            try: os.link(tmp, path)
            except FileExistsError: pass
        else:
            os.replace(tmp, path)
    finally:
        Path(tmp).unlink(missing_ok=True)


def run(args, data=b''):
    """أداة age: السرّ على المدخل القياسي، وبيئة بلا مفاتيح، ورسالة خطئها لا تُنقل."""
    try:
        r = subprocess.run(args, input=data, capture_output=True, timeout=60, env={'PATH': os.environ.get('PATH', '')})
    except FileNotFoundError:
        r = None
    except subprocess.TimeoutExpired:
        r = False
    if r is None: raise ValueError('أداة age غير مثبّتة على هذا الجهاز: apt-get install age')
    if r is False: raise ValueError('لم تُجب أداة age خلال دقيقة.')
    return r


def in_memory(folder):
    """هل المجلد على نظام ملفات في الذاكرة؟"""
    try:
        mounts = [x.split()[1:3] for x in Path('/proc/mounts').read_text().splitlines()]
    except OSError:
        return False
    best = max((m for m in mounts if folder == Path(m[0]) or Path(m[0]) in folder.parents), key=lambda m: len(m[0]), default=('', ''))
    return best[1] in ('tmpfs', 'ramfs')


def secret(project, make=False):
    """مفتاح المشروع أو None. make: يُنشئ المؤقّت إن غاب."""
    given = os.environ.get('STUDIO_VAULT_KEY', '').strip()
    if given:
        if not IDENTITY.fullmatch(given):
            raise ValueError('STUDIO_VAULT_KEY ليس مفتاح age. احذفه من إعدادات البيئة ليعمل المفتاح المؤقّت، أو أنشئ غيره بـage-keygen على حاسوبك.')
        return given
    f = MEMORY / f'{project}.key'
    if not f.exists() and not make:
        return None
    if not in_memory(MEMORY.parent):
        raise ValueError('لا ذاكرة مؤقّتة على هذا الجهاز، والمفتاح لا يُكتب على القرص. ضع STUDIO_VAULT_KEY في البيئة.')
    private(MEMORY)
    if not f.exists():
        found = IDENTITY.search(run(['age-keygen']).stdout.decode())
        if not found: raise ValueError('لم تُنشئ age مفتاحاً.')
        put(f, found[0].encode(), once=True)
    if f.is_symlink() or f.stat().st_mode & 0o077:
        raise ValueError('ملف المفتاح المؤقّت مكشوف لغيرنا. احذفه وأعد الدخول.')
    return f.read_text()


def utc(): return datetime.now(timezone.utc)


def save(project, target, state, hours=12):
    """يشفّر جلسة ويحفظها، ويعيد وقت انتهائها."""
    out = place(project, target)
    if not isinstance(state, dict): raise ValueError('الجلسة قاموس كما يعطيها المتصفّح.')
    if isinstance(hours, bool) or not isinstance(hours, (int, float)) or not math.isfinite(hours) or not 0 < hours <= LONGEST:
        raise ValueError(f'مدّة الجلسة بالساعات، أكبر من صفر وحتى {LONGEST}.')
    until = (utc() + timedelta(hours=hours)).isoformat(timespec='seconds')
    try: body = json.dumps({'version': 1, 'project': project, 'target': target, 'until': until, 'state': state}, ensure_ascii=False, allow_nan=False).encode()
    except (TypeError, ValueError, RecursionError): body = None
    if body is None: raise ValueError('في الجلسة ما لا يُحفظ نصّاً.')
    if len(body) > BIG: raise ValueError('الجلسة أكبر من الحدّ، فليست جلسة متصفّح.')
    key = secret(project, make=True); public = run(['age-keygen', '-y', '-'], key.encode())
    sealed = run(['age', '-e', '-r', public.stdout.decode().strip()], body) if public.returncode == 0 else public
    if sealed.returncode or not sealed.stdout: raise ValueError('لم تُشفَّر الجلسة، ولم يُكتب شيء. راجع STUDIO_VAULT_KEY.')
    private(out.parent.parent); private(out.parent); put(out, sealed.stdout); return until


def opened(project, target):
    """(الجلسة، وقت انتهائها). يرفض ما عُبث به أو ما ليس لهذا المشروع والهدف."""
    f = place(project, target); key = secret(project)
    if key is None: raise ValueError('مفتاح هذه الجلسة زال مع الجهاز الذي حفظها. امحها وسجّل الدخول من جديد.')
    r = run(['age', '-d', '-i', '-', str(f)], key.encode())
    if r.returncode: raise ValueError('الجلسة لا تُفتح: غُيّر الملف أو تغيّر المفتاح. امحها وسجّل الدخول من جديد.')
    try: d = json.loads(r.stdout); until = datetime.fromisoformat(d['until']); good = isinstance(d['state'], dict) and until.tzinfo
    except (ValueError, KeyError, TypeError): good = False      # الرفض خارج الالتقاط: خطأ JSON يحمل النصّ معه
    if not good: raise ValueError('ما في المشفّر ليس جلسة حفظناها.')
    if (d.get('version'), d.get('project'), d.get('target')) != (1, project, target):
        raise ValueError('هذه جلسة مشروع أو هدف آخر نُقل ملفها إلى هنا. لا تُستعمل.')
    return State(d['state']), until


def load(project, target):
    """الجلسة، أو None إن لم توجد أو انتهت (والمنتهية تُمحى)."""
    if not place(project, target).is_file(): return None
    state, until = opened(project, target)
    if until <= utc(): drop(project, target); return None
    return state


def drop(project, target):
    f = place(project, target); had = f.is_file(); f.unlink(missing_ok=True); return had


# ---------------------------------------------------------------- أسماء بيانات الدخول

def names(project, target):
    """اسما المتغيّرين. الفاصل بين المعرّفين شرطتان متى كان في أحدهما شرطة، فلا يلتقي a-b/c مع a/b-c."""
    pair = ids(project, target)
    if not all(re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', x) for x in pair):
        raise ValueError('لا اسم متغيّر آمن لهذا المعرّف: استعمل شرطة مفردة بين الكلمات، بلا شرطة سفلية ولا شرطة في الآخر.')
    base = 'ACCESS_' + ('__' if any('-' in x for x in pair) else '_').join(x.replace('-', '_') for x in pair).upper()
    return {'user': base + '_USER', 'pass': base + '_PASS'}


def credentials(project, target):
    """للمستدعي وحده. الزوج كاملاً أو None، وطباعته لا تُظهر شيئاً."""
    pair = Pair(os.environ.get(n, '') for n in names(project, target).values())
    return pair if all(x.strip() for x in pair) else None


def status(project, target=None):
    """[{target, session, until, names:{الاسم: موجود؟}}] بلا قيم. لا يرفع خطأً لجلسة تالفة: يصفها."""
    folder = place(project, target or 'x').parent
    listed = [t.get('id') for t in (board.read(board.state() / project / 'access.json', {}) or {}).get('targets', [])]
    out = []
    for t in [target] if target else sorted({*filter(None, listed), *(p.stem for p in folder.glob('*.age'))}):
        row = {'target': t, 'session': 'غير موجودة', 'until': None, 'names': {}}
        try: row['names'] = {n: bool(os.environ.get(n, '').strip()) for n in names(project, t).values()}
        except ValueError as e: row['note'] = str(e)
        try:
            if place(project, t).is_file():
                until = opened(project, t)[1]; row.update(session='صالحة' if until > utc() else 'منتهية', until=until.isoformat())
        except ValueError as e: row.update(session='لا تُفتح', note=str(e))
        out.append(row)
    return out


# ---------------------------------------------------------------- ماسح الأسرار

KINDS = [('مفتاح age', re.compile(r'(?i)AGE-SECRET-KEY-(?:PQ-)?1[0-9A-Z]{20,}')),
         ('رمز JWT', re.compile(r'\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}')),
         ('كوكي', re.compile(r'(?i)\b(?:set-)?cookie["\']?\s*[:=]\s*["\']?[\w.-]{1,80}=[^\s;"\'<>{}$]{8,}')),
         ('كوكيز محفوظة', re.compile(r'"cookies"\s*:\s*\[\s*\{|"httpOnly"\s*:\s*(?:true|false)|^\S+\t(?:TRUE|FALSE)\t/\S*\t(?:TRUE|FALSE)\t\d+\t\S+\t\S+', re.M)),
         ('حالة متصفّح محفوظة', re.compile(r'"localStorage"\s*:\s*\[\s*\{')),
         ('مفتاح خدمة معروفة', re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-[\w-]{20,}|sk_[A-Za-z0-9_]{24,}|AIza[\w-]{35}|ya29\.[\w-]{20,}|1//0[\w-]{20,}|GOCSPX-[\w-]{20,}|(?:AKIA|ASIA)[A-Z0-9]{16}|xox[abprs]-[\w-]{10,})')),
         ('كلمة سرّ دخول', re.compile(r'\bACCESS_[A-Z0-9_]+_PASS["\']?\s*[:=]\s*["\']?[^\s"\'<>{}]{4,}')),
         ('كلمة سرّ داخل رابط', re.compile(r'https?://[^/\s:@"\'<>{}$]+:[^/\s:@"\'<>{}$]{4,}@'))]
LEAK = (('bearer', 'رمز Bearer'), ('-----', 'رأس ملف مفتاح'), ('http', 'رابط موقّع'), ('private', 'مفتاح خاص'), ('api', 'مفتاح API'), ('', 'رمز وصول'))
RISKY = re.compile(r'(?i)(?:^|/)(?:storage[_-]?state[^/]*\.json|cookies?(?:[._-][^/]*)?\.(?:json|txt|sqlite)|[^/]+\.(?:age|pem|p12|pfx|key)|\.env(?:\.(?!example|sample)[^/]+)?|\.auth/.+|id_(?:rsa|ed25519|ecdsa))$')


def values():
    """قيم الأسرار في البيئة: ما تعرفه backup.hidden، ومعه كلمات سرّ الدخول."""
    return sorted({*backup.hidden(), *(v for k, v in os.environ.items() if re.fullmatch(r'ACCESS_\w+_PASS', k) and len(v) >= 6)})


def look(name, raw, known=()):
    """أسرار ملف واحد: [(الملف, السطر, النوع)]. السطر ٠ يعني الملف نفسه باسمه أو نوعه."""
    hits = [(name, 0, 'ملف جلسة أو مفتاح')] if RISKY.search(name) or raw.startswith((b'age-encryption.org/', b'-----' + b'BEGIN AGE ')) else []
    if b'\0' in raw[:8192]: return hits
    body = raw.decode('utf-8', 'replace'); found = [(m.start(), next(k for p, k in LEAK if m[0].lower().startswith(p))) for m in backup.SECRET.finditer(body)]
    found += [(m.start(), kind) for kind, p in KINDS for m in p.finditer(body)] + [(m.start(), 'قيمة سرّ من البيئة') for v in known for m in re.finditer(re.escape(v), body)]
    return hits + sorted({(name, body.count('\n', 0, at) + 1, kind) for at, kind in found})


def on_disk(paths):
    for p in map(Path, paths):
        if not p.exists(): raise ValueError('المسار غير موجود: ' + str(p))
        for f in [p] if p.is_file() else (f for f in backup.files(p, lambda f: True) if '.git' not in f.parts):
            with f.open('rb') as h:
                head = h.read(8192); yield str(f), head if b'\0' in head else head + h.read()


def git(*args): return subprocess.run(['git', '-C', str(meter.ROOT), *args], capture_output=True, check=True).stdout


def objects(rows):
    """محتوى أغراض Git بأمر واحد: (الاسم, البصمة) إلى (الاسم, المحتوى)."""
    with tempfile.TemporaryFile() as ask:
        ask.write(b''.join(oid.encode() + b'\n' for _, oid in rows)); ask.seek(0)
        with subprocess.Popen(['git', '-C', str(meter.ROOT), 'cat-file', '--batch', '--buffer'], stdin=ask, stdout=subprocess.PIPE) as p:
            for name, oid in rows:
                head = p.stdout.readline().split()
                if len(head) != 3: raise ValueError('غرض مفقود من Git: ' + oid[:8])
                raw = p.stdout.read(int(head[2])); p.stdout.read(1)
                if head[1] == b'blob': yield name, raw
                elif head[1] in (b'commit', b'tag'): yield 'رسالة حفظ ' + oid[:8], raw.partition(b'\n\n')[2]


def staged():
    f = git('diff', '--cached', '--raw', '--no-abbrev', '--no-renames', '--diff-filter=ACMT', '-z').decode('utf-8', 'replace').split('\0')
    return objects([(n, h.split()[3]) for h, n in zip(f[::2], f[1::2]) if h.split()[1] != '160000'])


def tracked():
    return objects([(r.split('\t', 1)[1], r.split()[1]) for r in git('ls-files', '-s', '-z').decode('utf-8', 'replace').split('\0') if r and not r.startswith('160000')])


def history():
    if git('rev-parse', '--is-shallow-repository').strip() == b'true': raise ValueError('هذه نسخة ناقصة التاريخ. نفّذ git fetch --unshallow ثم أعد الفحص.')
    rows = [r.partition(' ') for r in git('rev-list', '--objects', '--all').decode('utf-8', 'replace').splitlines()]
    return objects([(f'{path} @{oid[:8]}', oid) for oid, _, path in rows])


def in_backup():
    for rows in backup.parts().values():
        for inner, f in rows:
            if f.suffix in backup.TEXT: yield inner, f.read_bytes()


def sweep(items):
    """(المكتشف, عدد ما فُحص, عدد الثنائي الذي فُحص اسمه وحده)."""
    hits, n, dark, known = [], 0, 0, values()
    for name, raw in items:
        n += 1; dark += b'\0' in raw[:8192]; hits += look(name, raw, known)
    return hits, n, dark


def scan(paths): return sweep(on_disk(paths))[0]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sub = ap.add_subparsers(dest='do', required=True)
    for do in ('names', 'status', 'drop'):
        p = sub.add_parser(do); p.add_argument('project'); p.add_argument('target', nargs='?' if do == 'status' else None)
    p = sub.add_parser('scan'); p.add_argument('paths', nargs='*'); g = p.add_mutually_exclusive_group()
    for flag in ('staged', 'tracked', 'history', 'backup'): g.add_argument('--' + flag, action='store_const', const=flag, dest='where')
    a = ap.parse_args()
    if a.do == 'names': return print('\n'.join(names(a.project, a.target).values()))
    if a.do == 'drop': return print('مُحيت الجلسة.' if drop(a.project, a.target) else 'لا جلسة محفوظة.')
    if a.do == 'status':
        for r in status(a.project, a.target) or [None]:
            if r is None: print('لا هدف مسجّل ولا جلسة محفوظة.'); break
            print(f"{r['target']}: الجلسة {r['session']}" + (f" · تنتهي {r['until']}" if r['until'] else '')); print('\n'.join(f"  {n}: {'موجود' if ok else 'غير موجود'}" for n, ok in r['names'].items()))
            if r.get('note'): print('  ' + r['note'])
        return
    if bool(a.paths) == bool(a.where): raise ValueError('اختر مسارات، أو واحداً من --staged و--tracked و--history و--backup.')
    hits, n, dark = sweep(on_disk(a.paths) if a.paths else {'staged': staged, 'tracked': tracked, 'history': history, 'backup': in_backup}[a.where]())
    for name, line, kind in hits: print(f'{name}:{line} · {kind}')
    print(f'فُحص {n} · منها {dark} ثنائي فُحص اسمه وحده · المكتشف {len(hits)}')
    if hits: sys.exit(1)


if __name__ == '__main__':
    try: main()
    except ValueError as e: sys.exit(str(e))
    except subprocess.CalledProcessError: sys.exit('رفض Git الأمر. شغّله داخل مستودع سليم.')
