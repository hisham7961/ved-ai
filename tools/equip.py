"""جهاز جديد يعمل كل ما يعمله الأول: مواد الإنتاج من Drive إلى أماكنها، ثم فحص كل قدرة بعمل حقيقي صغير.

    python3 tools/equip.py             ينزّل ما ينقص ويضعه في مكانه، ثم يفحص. يُعاد بلا ضرر، وما وصل لا يُنزَّل ثانية
    python3 tools/equip.py check       الفحص وحده: يعيد لقطة وصفحة وأقل من ثانية فيلم من أعمال مسلَّمة ويقارنها بأصلها
    python3 tools/equip.py save        آخر كل دورة صُنع فيها مشهد: ما صُنع هنا ولم يُحفظ بعد إلى Drive، ليكمله أي عامل
    python3 tools/equip.py --dry       ماذا سينزل وكم، أو ماذا سيُحفظ مع save

المالك ٢٠٢٦-١٢-٢٧ عن Codex: «اعطيه كل شي كانه انت». الفحص بلا إنتاج ولا صرف رصيد ولا نشر: الصوت والنشر يُسألان سؤال قراءة.
أماكن المواد والأعمال التي يُقاس عليها في الذاكرة الخاصة (studio-overview/places.json)، لا هنا.
ونتيجة الفحص لهذا الجهاز (.studio-local/equip/ready.json)، ونسخة منها في الذاكرة المشتركة ليراها بقية العمّال.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.parse, zipfile, zlib
from datetime import datetime, timezone
from pathlib import Path
R = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(R))
import backup, board
from tools import meter

API = 'https://www.googleapis.com/drive/v3/files'
NAME = re.compile(r'studio-([a-z0-9]+)(@[a-z0-9-]+)?-([0-9a-f]{12})\.zip')
PACK = 3.5e8                                    # أكبر جزء يُرفع مرة واحدة
SPARE = 1.5e9                                   # بايت تبقى فارغة بعد كل أرشيف
ALIVE = re.compile(r'(^|/)(render\.\w+\.(lock|seat\d+)$|crew/(q|done|claim)/)')          # حال جهاز بعينه: قفل تصييره وطابوره ونتائجه، فلا ينتقل إلى غيره
ABLE = {'text': 'نصّ وبحث', 'image': 'صورة', 'film': 'فيلم', 'voice': 'توليد صوت', 'publish': 'نشر'}
TASK = {'img': ('image',), 'car': ('image',), 'sty': ('image',), 'camp': ('image',), 'film': ('image', 'film', 'voice'), 'wide': ('image', 'film', 'voice'), 'motion': ('image', 'film', 'voice')}      # ما تحتاجه المهمة بحسب صيغتها (cycle.shape). وما عداها نصّ وأدوات
SAME = 10                                       # أبعد ما يُقبل من ٢٥٥ بين إعادة العمل وأصله، في أسوأ جزء من عشرين


def read(f, default=None): return json.loads(f.read_text(encoding='utf-8')) if f.is_file() else default
def home(): return meter.STATE / 'equip'
def places(): return {'map': [], 'skip': [], 'probes': [], **read(board.state() / 'studio-overview/places.json', {})}


# ───────────────────────── الأماكن ─────────────────────────
def link(want, real):
    """المسار المكتوب داخل ملفات المشاهد يصير وصلة إلى مكانها هنا. يعيد هل صار يعمل."""
    want, real = Path(want), Path(real); there = os.path.exists          # تجيب «لا» عن مجلد لا يحقّ لنا دخوله، وPath.exists ترمي خطأ
    try:
        if there(want): return there(real) and want.samefile(real)
        if os.path.islink(want): want.unlink()          # وصلة إلى مكان زال
        want.parent.mkdir(parents=True, exist_ok=True); want.symlink_to(real, target_is_directory=True); return True
    except OSError: pass
    if shutil.which('sudo'):
        with open(os.devnull, 'w') as no: return all(subprocess.run(['sudo', '-n', *c], stdout=no, stderr=no).returncode == 0 for c in (['mkdir', '-p', str(want.parent)], ['ln', '-s', str(real), str(want)]))
    return False


def ground(p=None, root=R, user=None):
    """أين يقع كل شيء على هذا الجهاز: {desk, repo, fonts, swap}. وما تعذّرت وصلته يُبدَّل نصّه داخل الملفات عند وضعها (swap)."""
    p, root, user = p or places(), Path(root), Path(user or Path.home()); desk = Path(p['desk']) if p.get('desk') else None; swap = []
    if desk and (desk.is_symlink() or not desk.is_dir()):
        real = root / '.studio-local/desk'; real.mkdir(parents=True, exist_ok=True)
        if not link(desk, real): swap.append((p['desk'], str(real))); desk = real
    if p.get('repo') and not link(p['repo'], root): swap.append((p['repo'], str(root)))
    if p.get('fonts'):
        (user / '.fonts').mkdir(parents=True, exist_ok=True)
        if not link(p['fonts'], user / '.fonts'): swap.append((p['fonts'], str(user / '.fonts')))
    for want, name in p.get('system', []):          # خطّ من نظام الجهاز الأول، ونسخته مع خطوطنا
        if not os.path.exists(want) and not link(want, user / '.fonts' / name): swap.append((want, str(user / '.fonts' / name)))
    return dict(desk=desk, repo=root, fonts=user / '.fonts', swap=swap)


def target(inner, p, g):
    """ملف داخل أرشيف → مكانه هنا، أو لا شيء إن لم يُعرف."""
    if inner.startswith(('/', '\\')) or '..' in Path(inner).parts or ':' in inner: raise ValueError('اسم غير آمن داخل الأرشيف: ' + inner)
    if inner.startswith(('.studio-local/', 'studio-state/')): return g['repo'] / inner
    for a, b in sorted(p['map'], key=lambda x: -len(x[0])):
        if inner.startswith(a): return (g['repo'] / b[5:] if b.startswith('repo:') else g['desk'] / b) / inner[len(a):] if g['desk'] or b.startswith('repo:') else None
    if inner.startswith('fonts/'): return g['fonts'] / inner[6:]
    if ALIVE.search(inner): return None
    part, _, rest = inner.partition('/')
    return g['desk'] / rest if g['desk'] and (part == 'work' or part.startswith('new') or rest.startswith('lux/')) and rest else None


# ───────────────────────── المواد ─────────────────────────
def archives(get=None):
    """أحدث أرشيف لكل جزء ولكل عامل، من الأقدم إلى الأحدث: الأحدث يُوضع فوق الأقدم."""
    get, out, page = get or backup.from_drive, {}, ''
    while True:
        d = json.loads(get(API + '?' + urllib.parse.urlencode({'q': "name contains 'studio-' and trashed=false", 'orderBy': 'createdTime desc', 'pageSize': 1000, 'fields': 'nextPageToken,files(id,name,size,createdTime)', **({'pageToken': page} if page else {})})).read())
        for f in d['files']:
            m = NAME.fullmatch(f['name'])
            if m: out.setdefault(m[1] + (m[2] or ''), {**f, 'part': m[1], 'sha': m[3], 'size': int(f['size'])})
        page = d.get('nextPageToken')
        if not page: return sorted(out.values(), key=lambda f: f['createdTime'])


def pull(row, to, get=None, tries=6):
    """تنزيل يكمل من حيث انقطع، وبصمته هي الحكم."""
    get = get or backup.from_drive
    for n in range(tries):
        at = to.stat().st_size if to.is_file() else 0
        if at < row['size']:
            try:
                with get(f"{API}/{row['id']}?alt=media", **({'headers': {'Range': f'bytes={at}-'}} if at else {})) as r, to.open('ab' if at and getattr(r, 'status', 206) == 206 else 'wb') as w: shutil.copyfileobj(r, w, 1 << 20)
            except (OSError, urllib.error.URLError) as e:
                if n == tries - 1: raise ValueError(f"انقطع التنزيل: {row['name']} ({type(e).__name__}). أعد الأمر نفسه: يكمل من حيث وقف")
                time.sleep(2 ** n); continue
        if to.stat().st_size >= row['size']:
            if file_sha(to)[:12] == row['sha']: return to
            to.unlink()
    raise ValueError('بصمة ما نزل لا تطابق اسمه: ' + row['name'])


def file_sha(f):
    h = hashlib.sha256()
    with open(f, 'rb') as r:
        for b in iter(lambda: r.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def crc(f):
    c = 0
    with open(f, 'rb') as r:
        for b in iter(lambda: r.read(1 << 20), b''): c = zlib.crc32(b, c)
    return c


def lay(file, at, p, g):
    """يضع أرشيفاً في أماكنه: الناقص يُكتب، والمطابق يُترك، وما عُدّل هنا بعد الأرشيف لا يُمسّ ويُذكر."""
    n = dict(new=0, same=0, kept=[], lost=[], on={}); when = datetime.fromisoformat(at.replace('Z', '+00:00')).timestamp()
    with zipfile.ZipFile(file) as z:
        for i in z.infolist():
            to = target(i.filename, p, g)
            if i.is_dir() or ALIVE.search(i.filename): continue
            if to is None: n['lost'].append(i.filename); continue
            if g['desk'] and g['desk'] in to.parents: n['on'][to.relative_to(g['desk']).as_posix()] = [i.file_size, i.CRC, int(when)]
            swap = g['swap'] if to.suffix in backup.TEXT else []
            if to.is_file():
                if to.stat().st_size == i.file_size and crc(to) == i.CRC: n['same'] += 1; continue
                if to.stat().st_mtime > when + 1: n['kept'].append(i.filename); continue
            to.parent.mkdir(parents=True, exist_ok=True); tmp = to.with_name(f'.{to.name}.{os.getpid()}.tmp')
            with z.open(i) as r, tmp.open('wb') as w:
                if swap:
                    raw = r.read()
                    for a, b in swap: raw = raw.replace(a.encode(), b.encode())
                    w.write(raw)
                else: shutil.copyfileobj(r, w, 1 << 20)
            with tmp.open('rb') as r: runs = r.read(2) == b'#!'
            if runs: tmp.chmod(0o755)          # الأرشيف لا يحمل إذن التشغيل، فملف الأوامر يستعيده من سطره الأول
            os.utime(tmp, (when, when)); os.replace(tmp, to); n['new'] += 1
    return n


def equip(get=None, dry=False, only=(), root=R, user=None, say=lambda *a: print(*a, flush=True)):
    p = places()
    if not p.get('desk'): raise ValueError('لا خريطة للأماكن في الذاكرة الخاصة. ادخل أولاً: python3 together.py join')
    done = read(Path(root) / '.studio-local/equip/placed.json', {}); every = archives(get); rows = [f for f in every if f['part'] not in p['skip'] and (not only or f['part'] in only)]; todo = [f for f in rows if f['name'] not in done]
    say(f"مواد الإنتاج: {len(rows)} جزءاً، ينقص هنا {len(todo)}" + (f" ({sum(f['size'] for f in todo) / 1e9:.1f} غ.ب)" if todo else ''))
    if dry: [say(f"  {f['part']} {f['size'] / 1e6:.0f} م.ب · {f['createdTime'][:10]}") for f in todo]; return todo
    g = ground(p, root, user); box = Path(root) / '.studio-local/equip'; box.mkdir(parents=True, exist_ok=True)
    if str(g['desk']) == p['desk'] and not g['desk'].is_symlink() and not only: say('مواد هذا الجهاز أصلية: لا ينزل فوقها شيء إلا ما يُطلب باسمه (--only)'); return []
    if g['swap']: backup.put(box / 'swap.json', g['swap']); say('  وصلات تحتاج صلاحية ليست هنا، فتُبدَّل مساراتها داخل الملفات: ' + '، '.join(a for a, _ in g['swap']))          # والنسخة الاحتياطية تعيدها (backup.build)
    for f in todo:
        part = box / (f['name'] + '.part'); free = shutil.disk_usage(box).free + (part.stat().st_size if part.is_file() else 0)
        if free < 2 * f['size'] + SPARE: raise ValueError(f"القرص لا يكفي للجزء {f['part']}: يلزم {(2 * f['size'] + SPARE) / 1e9:.1f} غ.ب والفارغ {free / 1e9:.1f}. جهاز Codex على Pro قرصه ٣٢ غ.ب، وعلى Plus ٨ ولا تكفي للصور")
        say(f"  {f['part']}: ينزل ({f['size'] / 1e6:.0f} م.ب)"); n = lay(pull(f, part, get), f['createdTime'], p, g); part.unlink()
        backup.put(box / 'index.json', {**read(box / 'index.json', {}), **n['on']}); done[f['name']] = dict(at=board.now().isoformat(), new=n['new'], same=n['same'], kept=len(n['kept'])); backup.put(box / 'placed.json', done)
        say(f"  {f['part']}: وُضع {n['new']}، ومطابق {n['same']}" + (f"، وعُدّل هنا بعد النسخة فبقي {len(n['kept'])}" if n['kept'] else '') + (f"، وبلا مكان معروف {len(n['lost'])}: {'، '.join(n['lost'][:3])}" if n['lost'] else ''))
    known(root, every); tie(g); return todo


def fresh(g, have):
    """ما في مجلد المشاهد وليس على Drive بعد: كوده ونصوصه، وما يختاره assets.py من الصور والأصوات (ما تذكره المشاهد، لا لقطات التجربة).
    مكان العمل lux وcrew، وما في أعلى المجلد. وغيرها تجارب قديمة محفوظة، فلا تُرفع نسخ الفحص."""
    import importlib.util
    desk = g['desk'].resolve(); pick, f = [], desk / 'assets.py'
    if f.is_file():
        s = importlib.util.spec_from_file_location('desk_assets', f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); pick = [x for v in m.sort()[0].values() for x in v]
    for top, dirs, files in os.walk(desk):
        dirs[:] = [d for d in dirs if d not in ('env', 'venv', 'node_modules', '__pycache__', '.git', 'cache', 'try') and not d.startswith('bk')]; at = Path(top).relative_to(desk)
        if at.parts[:1] in ((), ('lux',), ('crew',)): pick += [x for n in files if (x := Path(top) / n).suffix in backup.TEXT - {'.lock'} and not x.is_symlink() and x.stat().st_size < backup.BIG]
    out = []
    for x in sorted(set(pick)):
        k = x.relative_to(desk).as_posix()
        if ALIVE.search(k) or not x.exists(): continue          # ملف مؤقت اختفى بين العدّ والقراءة
        was = have.get(k); s = x.stat(); fit = was and (was[0] == s.st_size or g['swap'])
        if not fit or int(s.st_mtime) > was[2] and was[1] != seal(x, g): out.append((k, x))          # لم يُمسّ منذ أُرشف: لا يُقرأ
    return out


def seal(x, g):
    """بصمة الملف كما هو عند الجميع: ما بُدّلت فيه المسارات عند التجهيز يُقاس بمساراته الأصلية."""
    if not g['swap'] or x.suffix not in backup.TEXT: return crc(x)
    raw = x.read_bytes()
    for a, b in g['swap']: raw = raw.replace(b.encode(), a.encode())
    return zlib.crc32(raw)


def save(dry=False, say=print):
    """يحفظ ما صُنع هنا على Drive في جزء مستقل باسم وقته: لا يُعاد رفع القديم، ولا يغطّي جزء جزءاً."""
    g = ground(); box = R / '.studio-local/equip'; have = read(box / 'index.json', {}); rows = fresh(g, have) if g['desk'] else []; big = sum(x.stat().st_size for _, x in rows)
    say(f'صُنع هنا ولم يُحفظ بعد: {len(rows)} ملفاً ({big / 1e6:.0f} م.ب)')
    if dry or not rows: [say('  ' + k) for k, _ in rows[:12]]; return rows
    at, base = time.time(), f'new{board.now():%y%m%d%H%M}'; rows.sort(key=lambda r: r[0]); packs = [[]]
    for r in rows:          # أجزاء صغيرة: كل جزء يُحذف من القرص حين يثبت وصوله، فلا تلزم مساحة للكل
        if packs[-1] and sum(x.stat().st_size for _, x in packs[-1]) + r[1].stat().st_size > PACK: packs.append([])
        packs[-1].append(r)
    for n, pack in enumerate(packs):
        name = base + (f'p{n + 1}' if n else ''); hold = g['desk'].resolve() / f'bk_{name}'
        try:
            for k, x in pack: to = hold / k; to.parent.mkdir(parents=True, exist_ok=True); os.link(x, to)          # وصلات صلبة: بلا مساحة
            if subprocess.run([sys.executable, str(R / 'backup.py'), '--only', name, '--whole', f'{name}={hold}'], cwd=R).returncode: raise ValueError(f'لم يُثبَت وصول الجزء {n + 1} من {len(packs)} إلى Drive. أعد الأمر نفسه: ما وصل لا يُعاد')
            log = read(R / 'studio-state' / backup.REGISTER, []); row = next(r for r in reversed(log) if r['part'] == name)
            done = read(box / 'placed.json', {}); done[row['name']] = dict(at=board.now().isoformat(), new=0, same=len(pack), kept=0); backup.put(box / 'placed.json', done); have = {**have, **{k: [x.stat().st_size, seal(x, g), int(at)] for k, x in pack}}; backup.put(box / 'index.json', have)
            file = backup.LOCAL / 'backup' / row['name']; file.unlink(missing_ok=True)          # وصل وبصمته مطابقة: لا تبقى نسخة ثانية على القرص
        finally: shutil.rmtree(hold, ignore_errors=True)
    return rows


def known(root, every):
    """سجل النسخ ليس في الذاكرة المشتركة: يُكتب هنا بما على Drive، فلا يُرفع مرفوع ولا تقول الصحة إنه لا نسخة."""
    f = Path(root) / 'studio-state' / backup.REGISTER; log = read(f, []); have = {r['name'] for r in log}
    rows = [dict(part=x['part'], name=x['name'], files=0, bytes=x['size'], sha256=x['sha'], fileId=x['id'], at=x['createdTime'].replace('Z', '+00:00')) for x in every if x['name'] not in have]
    if rows and f.parent.is_dir(): backup.put(f, sorted(log + rows, key=lambda r: r['at']))


def tie(g):
    """ما لا يُنسخ بل يُركّب على كل جهاز: بيئة المشاهد، وحزم الأفلام، وحزم الصفحات، ومتصفّح node."""
    if g['desk'] and g['desk'].resolve() == (R / '.studio-local/desk').resolve():          # حيث المجلد أصليّ (الجهاز الأول) لا يُلمس شيء
        for a, b in ((g['desk'] / 'lux/env', R / 'lux/env'), (g['desk'] / 'node_modules', R / 'motion/node_modules')):
            if b.exists() and a.parent.is_dir() and not a.exists(): link(a, b)
    web = g['desk'] / 'lux/web' if g['desk'] else None
    if web and (web / 'package-lock.json').is_file() and not (web / 'node_modules').exists() and shutil.which('npm'): subprocess.run(['npm', 'ci', '--no-audit', '--no-fund', '--loglevel=error'], cwd=web)
    if shutil.which('node') and subprocess.run(['node', '-e', "require('module').createRequire(process.argv[1] + '/x.js')('playwright')", str(R)], capture_output=True).returncode:
        import importlib.util
        s = importlib.util.find_spec('playwright'); d = Path(s.origin).parent / 'driver/package' if s else None      # نسخة node نفسها التي تحملها حزمة بايثون: لا تنزيل ثانٍ، والمتصفّح واحد للاثنين
        if d and d.is_dir(): link(Path.home() / '.node_modules/playwright', d)


def again():
    """جهاز مجهَّز يُنسخ لكل مهمة جديدة، وما في /tmp قد لا يُنسخ معه: تعود الوصلات عند الدخول (together.py join)، ولا يُنزَّل شيء."""
    if (R / '.studio-local/equip/placed.json').is_file() and places().get('desk'): tie(ground())


# ───────────────────────── الفحص ─────────────────────────
def dots(i): return getattr(i, 'get_flattened_data', None) and i.get_flattened_data() or i.getdata()


def small(file, size=None):
    """الصورة مصغّرة إلى مربّعات بمتوسط لونها: يظهر فيها سطر بخطّ آخر أو غرض غاب، ولا يظهر ضجيج العيّنات."""
    from PIL import Image
    with Image.open(file) as i: return i.convert('RGB').resize(size, Image.BOX) if size else i.convert('RGB').copy()


def far(a, b):
    """كم يبعد أسوأ جزء من عشرين بينهما، من ٢٥٥. المتوسط وحده يخفي سطراً ضاع في صورة كاملة."""
    from PIL import ImageChops
    d = sorted(max(p) for p in dots(ImageChops.difference(a, b))); k = max(1, len(d) // 20); return round(sum(d[-k:]) / k, 1)


def frame(film, to): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', '0.2', '-i', str(film), '-frames:v', '1', str(to)], check=True, timeout=60); return to


def probe(x, p, g, box):
    """عمل صغير حقيقي: يُشغَّل كما يُشغَّل في الإنتاج، إلى ملف مؤقت، ويُقارَن بأصله إن كان له أصل."""
    out = Path(box) / x.get('out', 'x'); fill = lambda s: s.replace('{out}', str(out)).replace('{py}', sys.executable)
    cwd = {'desk': g['desk'], 'scenes': (g['desk'] or R) / 'lux', 'repo': R}[x.get('cwd', 'repo')]; made = Path(cwd) / x['makes'] if x.get('makes') else None          # سكربت يكتب باسمه في مجلده: يُنقل ما كتبه، ويعود ما كان هناك قبله
    if made and made.exists():
        kept = made.with_name(made.name + '.kept'); os.replace(made, kept)
        try: return probe({**x, '_': 1}, p, g, box)
        finally: os.replace(kept, made)
    r = subprocess.run([fill(c) for c in x['cmd']], cwd=cwd, capture_output=True, text=True, timeout=x.get('limit', 240))
    if r.returncode:
        said = [l for l in (r.stdout + '\n' + r.stderr).splitlines() if l.strip() and not re.match(r'\(node:|\(Use `node', l)]; bad = [l for l in said if re.search('رفض|توقف|لم يُحمَّل|Error|error', l)]          # السبب لا التنبيه الذي بعده
        raise ValueError((bad or said or [f'خرج برمز {r.returncode}'])[-1])
    if made: shutil.move(made, out)
    if not x.get('like'): return x.get('ok', 'يعمل')
    seen, like = frame(out, Path(box) / 'f.png') if out.suffix == '.mp4' else out, small(board.state() / x['like']); d = far(small(seen, like.size), like)
    if d > x.get('same', SAME): raise ValueError(f'خرج مختلفاً عن أصله ({d} من ٢٥٥)')
    return f'طابق أصله ({d} من ٢٥٥)'


def basics(g, box):
    """[(القدرة، الاسم، فحصه)] لكل جهاز، ولو بلا ذاكرة خاصة."""
    import together
    py = next((e for e in ((g['desk'] or R) / 'lux/env/bin/python', R / 'lux/env/bin/python') if e.exists()), None)
    def memory():
        if not together.on(): raise ValueError('لم تدخل الذاكرة المشتركة: python3 together.py join')
        return f"{len(list(board.state().glob('*/MEMORY.md')))} مشروعاً"
    def engine():
        if not py: raise ValueError('محرّك المشاهد غير مركّب: bash tools/setup.sh all')
        f = Path(box) / 'sample.png'; r = subprocess.run([str(py), str(R / 'lux/sample.py'), str(f)], capture_output=True, text=True, timeout=240)
        if r.returncode or not f.is_file(): raise ValueError(((r.stderr or r.stdout).strip() or 'بلا رسالة').splitlines()[-1])
        c = [sum(x) for x in dots(small(f, (6, 8)))]
        if max(c) - min(c) < 60: raise ValueError('خرجت صورة فارغة')
        return 'صيّر مشهد العيّنة'
    def page():
        f = Path(box) / 'p.html'; f.write_text('<!doctype html><html lang=ar dir=rtl><meta charset=utf8><body style="margin:0;background:#fff"><p style="font-size:120px;margin:200px 60px">سلام</p>', encoding='utf-8'); o = Path(box) / 'p.png'
        r = subprocess.run(['node', str(R / 'lux/shot.mjs'), str(f), str(o), '1080', '1350', '--no-check'], capture_output=True, text=True, timeout=90)
        if r.returncode or not o.is_file(): raise ValueError(next((l for l in (r.stderr or r.stdout).splitlines() if 'rror' in l or 'متصفّح' in l), 'بلا رسالة'))
        from PIL import Image
        with Image.open(o) as i:
            if i.size != (2160, 2700) or min(dots(i.convert('L'))) > 90: raise ValueError('الصفحة بلا كلام ظاهر')
        return 'صوّر صفحة عربية'
    def film():
        o = Path(box) / 't.mp4'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1440x2560:r=60:d=0.5', '-f', 'lavfi', '-i', 'sine=f=440:r=48000:d=0.5', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', str(o)], check=True, capture_output=True, timeout=90)
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', str(o)], capture_output=True, text=True, timeout=30).stdout.split()
        if r != ['h264', 'aac']: raise ValueError('ffmpeg بلا H.264 أو AAC')
        return 'رمّز H.264 مع صوت'
    def voice():
        from tools import voice as v
        b = v.balance(); return f"المفتاح يعمل، والباقي {b['character_limit'] - b['character_count']:,}"
    return [('text', 'الذاكرة المشتركة', memory), ('image', 'محرّك المشاهد', engine), ('image', 'الصفحة فوق المشهد', page), ('film', 'ترميز الفيلم', film), ('voice', 'مفتاح الصوت', voice)]


def check(only=()):
    """{can: {قدرة: نعم أو لا}, rows: [...]}. فشل فحص واحد يسقط قدرته وحدها، ويُقال سببه بلا أسرار."""
    import together
    p = places(); g = ground(p); tie(g); rows, hide = [], backup.hidden()
    def run(able, name, fn):
        t = time.time()
        try: ok, note = True, fn()
        except subprocess.TimeoutExpired: ok, note = False, 'تجاوز مهلته'
        except (Exception, SystemExit) as e: ok, note = False, f'{e}' or type(e).__name__
        note = 'سطر حُجب: فيه ما يشبه سرّاً' if backup.leaks(str(note), hide) else str(note)[:220]; rows.append(dict(able=able, name=name, ok=ok, note=note, sec=round(time.time() - t, 1))); print(('✓ ' if ok else '✗ ') + f'{ABLE[able]} · {name}: {note}', flush=True)
    with tempfile.TemporaryDirectory() as box:
        for able, name, fn in basics(g, box):
            if not only or able in only: run(able, name, fn)
        for x in p['probes']:
            if not only or x['able'] in only: run(x['able'], x['name'], lambda x=x: probe(x, p, g, box))
        def none(): raise ValueError('لا عمل مسجّلاً للقياس عليه في الذاكرة الخاصة')
        for kind in ('image', 'film', 'publish'):          # قدرة لا يقيسها إلا عمل حقيقي: بلا عمل مسجَّل لا تُدَّعى
            if (not only or kind in only) and not any(x['able'] == kind for x in p['probes']): run(kind, 'فحص بعمل حقيقي', none)
    if only: rows = [r for r in (read(home() / 'ready.json') or {}).get('rows', []) if r['able'] not in only] + rows          # ما لم يُعد فحصه يبقى بآخر نتيجة له
    can = {a: bool(mine := [r['ok'] for r in rows if r['able'] == a]) and all(mine) for a in ABLE}; can['film'] = can['film'] and can['image']; import platform as sys_
    d = dict(at=board.now().isoformat(), can=can, rows=rows, box=dict(cpu=os.cpu_count(), ram=round(os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES') / 1e9), free=round(shutil.disk_usage(R).free / 1e9, 1), python=sys_.python_version(), root=os.geteuid() == 0))
    home().mkdir(parents=True, exist_ok=True); backup.put(home() / 'ready.json', d)
    if together.on() and os.environ.get('STUDIO_RUN') not in ('off', 'test'):          # يراه بقية العمّال: ما تعثّر على جهاز يزول يُقرأ من غيره
        f = board.state() / 'studio-overview/ready.json'
        def tell(): backup.put(f, dict(sorted({**read(f, {}), together.me(): d}.items(), key=lambda x: x[1]['at'])[-12:]))
        together.deal(tell, 'ready', [f])
    return d


def able(shape):
    """قبل بدء مهمة: لماذا لا يستطيعها هذا الجهاز؟ لا شيء يعني يستطيع. النصّ والأدوات لا يلزمهما فحص."""
    need = TASK.get(shape, ())
    if not need: return ''
    d = read(home() / 'ready.json')
    if not d: return 'هذا الجهاز لم يُجهَّز للإنتاج بعد: bash tools/setup.sh all'
    lack = [a for a in need if not d['can'].get(a)]
    return '' if not lack else 'هذا الجهاز لا يستطيع بعد: ' + '، '.join(ABLE[a] for a in lack) + '. السبب: ' + '، '.join(f"{r['name']} ({r['note']})" for r in d['rows'] if not r['ok'] and r['able'] in lack)[:300] + '. بعد الإصلاح: python3 tools/equip.py check'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('op', nargs='?', default='all', choices=('all', 'place', 'check', 'save')); ap.add_argument('--dry', action='store_true'); ap.add_argument('--only', default='', help='أجزاء، أو قدرات مع check'); a = ap.parse_args(); only = [x for x in a.only.split(',') if x]
    if a.op != 'check':
        import together
        if not together.on(): raise ValueError('أدخل الذاكرة المشتركة أولاً: python3 together.py join')
        if a.op == 'save': save(a.dry); return 0
        equip(dry=a.dry, only=only)
        if a.dry or a.op == 'place': return 0
        only = []
    can = check(only)['can']; print('هذا الجهاز يعمل: ' + ('، '.join(ABLE[k] for k in ABLE if can[k]) or 'لا شيء بعد') + ('. ولا يعمل بعد: ' + '، '.join(ABLE[k] for k in ABLE if not can[k]) if not all(can.values()) else '')); return 0 if all(can.values()) else 1


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try: sys.exit(main())
    except (ValueError, KeyError, OSError) as e: sys.exit('توقف: ' + str(e))
