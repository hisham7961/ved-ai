"""شغل مشترك بلا تداخل: Claude وCodex، أو Claude ثانٍ. ذاكرة واحدة على Drive الخاص، وحجز قبل العمل، ومن سبق أخذ.

    python3 together.py join                                أول أمر في جلسة جديدة: يجلب الذاكرة ويأخذ اسماً لهذا العامل
    python3 together.py join --again claude-1 --why "…"     الجلسة الجديدة تكمل باسم جلسة انتهت، وما بيدها يصير بيدنا
    python3 together.py status                              من يعمل، وعلى ماذا، وهل ذاكرتنا على آخر ما وصل
    python3 together.py sync                                يأخذ ما وصل من غيرنا، ويرفع ما عندنا
    python3 together.py claim PROJECT WORK --what "…"       حجز عمل. ويقع وحده مع أول بطاقة له (lab.py card)
    python3 together.py release PROJECT WORK
    python3 together.py take PROJECT WORK --why "…"         عمل تركه عامل غاب ست ساعات، أو بكلام المالك
    python3 together.py hold publish|board|trends|code --why "…"      وfree publish
    python3 together.py leave                               يترك ما بيده ويرفع ما عنده

كل خطوة قيد واحد في سلسلة على Drive برقم محجوز مسبقاً: عاملان يكتبان في اللحظة نفسها فيُقبل واحد ويُرفض الآخر،
فيقرأ ما سبقه ويعيد قراره عليه (جُرّب على Drive الحقيقي ٢٥ سباقاً، ٢٦ ديسمبر ٢٠٢٦). لا يُمحى قيد ولا يُستبدل.
قبل init لا يتغيّر شيء في أي أداة. وبعده لا تبدأ جلسة لم تدخل ولا تسلّم ولا تنشر. ولا يصل إلى هنا مفتاح ولا كلمة سر، ولا يُرفع شيء من الذاكرة إلى GitHub. docs/Together.md"""
import argparse, contextlib, hashlib, json, os, random, re, secrets, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
import backup, board
from tools import blend, meter

ROOT = Path(__file__).resolve().parent
FOLDER = 'ذاكرة مشتركة'
AWAY = 6                                    # ساعات بلا أثر: بعدها يؤخذ ما بيد العامل بسبب مكتوب، وقبلها بكلام المالك وحده
FULL = 200                                  # قيود بين نسختين كاملتين: ما يقرؤه القادم الجديد على الأكثر
KEPT = 4                                    # نسخ كاملة تبقى على Drive. الأقدم منها إلى سلة المحذوفات، والقيود نفسها لا تُمسّ
THUMBS = '.studio-local/thumbs/'
MANY = 25                                   # ملفات محذوفة في رفع واحد: أكثر منها ذاكرة ضاعت لا تنظيف
HOLDS = {'publish': 30, 'board': 5, 'trends': 90, 'code': 240}      # دقائق: حجز نسيه صاحبه ينتهي وحده
PLATFORMS = {'claude': 'Claude', 'codex': 'Codex'}
EMPTY = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
META, UPLOAD = 'https://www.googleapis.com/drive/v3/files', 'https://www.googleapis.com/upload/drive/v3/files'


class Twin(ValueError):
    """هذا الجهاز نسخة عن جهاز دخل من قبل (بيئة Codex المحفوظة تُنسخ لكل مهمة)، والاسم الذي فيه يعمل من مكان آخر."""


class Away(ValueError):
    """Drive لا يُوصل الآن. ما كُتب هنا محفوظ ويُرفع عند أول مزامنة."""


def need(ok, why):
    if not ok: raise ValueError(why)


# ───────────────────────── Drive: إنشاء بمعرّف محجوز ─────────────────────────
class Drive:
    def __init__(self, box=''): self.box, self.token = box, None

    def call(self, url, method='GET', body=None, kind='', ok=(), wait=60, tries=5):
        import drive_upload as D
        why = ''
        for n in range(tries):
            try:
                self.token = self.token or D.access_token()
                ask = urllib.request.Request(url, body, {'Authorization': 'Bearer ' + self.token, **({'Content-Type': kind} if kind else {})}, method=method)
                with urllib.request.urlopen(ask, timeout=wait) as r: return r.status, r.read()
            except urllib.error.HTTPError as e:
                text = e.read()[:900].decode('utf-8', 'replace'); why = f'HTTP {e.code}'
                if e.code in ok: return e.code, text
                if e.code == 401: self.token = None
                elif e.code in (429, 500, 502, 503, 504) or e.code == 403 and 'ateLimit' in text: time.sleep(min(20, 2 ** n) * (.6 + random.random()))
                else: raise Away(f'Drive رفض الطلب ({why}): ' + ' '.join(re.findall(r'"message": "([^"]{1,160})', text)[:1]))
            except SystemExit as e: raise Away(str(e).replace('توقف: ', ''))
            except OSError as e: why = type(e).__name__; time.sleep(n)
        raise Away('Drive لا يُوصل الآن: ' + why)

    def ids(self, n=60): return json.loads(self.call(f'{META}/generateIds?count={n}&space=drive&type=files')[1])['ids']

    def look(self, key):
        """قيد بمعرّفه، أو لا شيء إن لم يُكتب بعد. قراءة مباشرة لا بحث: ترى ما كُتب لحظته."""
        code, text = self.call(f'{META}/{key}?fields=id,name,size,createdTime,appProperties', ok=(404,), wait=20)
        return None if code == 404 else {**json.loads(text)['appProperties'], 'id': key, 'at': json.loads(text)['createdTime']}

    def body(self, key): return self.call(f'{META}/{key}?alt=media', wait=180)[1]

    def create(self, key, name, props, body):
        """True لمن سبق، وFalse إن أخذ غيرُنا هذا الرقم، وNone إن كان الرقم نفسه لم يعد صالحاً."""
        cut = secrets.token_hex(16); meta = dict(id=key, name=name, parents=[self.box], appProperties=props, mimeType='application/octet-stream')
        data = f'--{cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(meta)}\r\n--{cut}\r\nContent-Type: application/octet-stream\r\n\r\n'.encode() + body + f'\r\n--{cut}--'.encode()
        code, text = self.call(UPLOAD + '?uploadType=multipart&fields=id,sha256Checksum', 'POST', data, f'multipart/related; boundary={cut}', ok=(409, 400), wait=240)
        if code == 409: return False
        if code == 400: return None
        need(json.loads(text).get('sha256Checksum') in (None, hashlib.sha256(body).hexdigest()), 'وصل القيد إلى Drive وبصمته لا تطابق'); return True

    def found(self, chain, since='', **more):
        """قيود السلسلة بصفاتها، الأحدث أولاً. للقادم الجديد وللإصلاح وحدهما: البحث قد يتأخر ثواني عمّا كُتب."""
        q = ' and '.join(["trashed=false"] + [f"appProperties has {{ key='{k}' and value='{v}' }}" for k, v in dict(chain=chain, **more).items()] + ([f"createdTime > '{since}'"] if since else []))
        ask = urllib.parse.urlencode(dict(q=q, orderBy='createdTime desc', pageSize=1000 if since else 20, spaces='drive', fields='files(id,name,createdTime,appProperties)'))
        return [{**f['appProperties'], 'id': f['id'], 'at': f['createdTime']} for f in json.loads(self.call(f'{META}?{ask}')[1])['files']]

    def ahead(self, chain, since):
        """لمن تأخّر: كل ما كُتب بعد وقت، ومعه جسمه، ثمانية معاً. (٤٨ قيداً واحداً واحداً: ٢٣ ثانية، ٢٧ ديسمبر ٢٠٢٦)"""
        rows = self.found(chain, since, kind='step')
        with ThreadPoolExecutor(8) as p: return {e['id']: {**e, 'raw': raw} for e, raw in zip(rows, p.map(lambda e: self.body(e['id']), rows))}

    def trash(self, key): self.call(f'{META}/{key}?fields=id', 'PATCH', b'{"trashed": true}', 'application/json')

    def renext(self, key, to):
        """رقم محجوز لم يعد صالحاً: يُستبدل في آخر قيد، ثم يُقرأ ما ثبت منه (قد يصلحه عاملان معاً)."""
        self.call(f'{META}/{key}?fields=id', 'PATCH', json.dumps(dict(appProperties=dict(next=to))).encode(), 'application/json'); time.sleep(3); return self.look(key)['next']


# ───────────────────────── الذاكرة على هذا الجهاز والسلسلة ─────────────────────────
def allowed(name):
    """ما يُقبل كتابته من قيد وصل: ذاكرة الاستوديو وحدها. لا كود ولا إعداد ولا ملف جلسة، مهما كتب العامل الآخر."""
    p = Path(name); top = p.parts[:2]
    return bool(name) and not p.is_absolute() and '..' not in p.parts and '\\' not in name and not backup.RISKY.search(name) and (p.parts[0] == 'studio-state' or name == '.studio-local/studio/cycle.json' or top == ('.studio-local', 'projects') and 'edit' in p.parts or top == ('.studio-local', 'thumbs') and p.suffix == '.webp')


def carried():
    """ما يسافر بين العمّال: الذاكرة كما في النسخة الاحتياطية، ومعها لقطات اللوحة المصغّرة. أصولها أفلام وصور على جهاز من صنعها وحده:
    جُرّب ٢٧ ديسمبر ٢٠٢٦ أن يبني العامل الآخر اللوحة بلاها فخرجت بلا ٥٣٧ صورة. والمخفّفة منها (light) تُصنع من اللقطة نفسها."""
    log = meter.ROOT / 'studio-state' / backup.REGISTER          # سجل النسخ خارج أرشيفه، ويسافر هنا: بلا هذا تقول صحة الجهاز الآخر إنه لا نسخة
    return backup.memory() + [(f.relative_to(meter.ROOT).as_posix(), f) for f in [*([log] if log.is_file() else []), *sorted((meter.STATE / 'thumbs').glob('*.webp'))] if not f.name.startswith('light-')]


def epoch(at): return datetime.fromisoformat(at.replace('Z', '+00:00')).timestamp()


def blob(raw): return hashlib.sha1(b'blob %d\0' % len(raw) + raw).hexdigest()


class Shared:
    """نسخة هذا العامل من الذاكرة: مستودع git محلي خاص (لا علاقة له بـGitHub)، ورأس السلسلة الذي وصلنا إليه."""
    def __init__(self, root=None, drive=None, files=None, chain='', gate=None):
        self.root = Path(root or ROOT); self.home = self.root / '.studio-local/shared'
        self.dir, self.files, self.gate = self.home / 'memory.git', files or carried, gate or board.gate; self.chain = chain or self.kept('chain.json').get('chain') or os.environ.get('STUDIO_CHAIN') or 'main'          # STUDIO_CHAIN: سلسلة تجربة لا تمسّ الأصلية
        self.drive = drive or Drive(self.kept('chain.json').get('box', '')); self.near = {}

    def kept(self, name): f = self.home / name; return json.loads(f.read_text(encoding='utf-8')) if f.is_file() else {}

    def keep(self, name, data): self.home.mkdir(parents=True, exist_ok=True); backup.put(self.home / name, data); return data

    @property
    def me(self): return self.kept('me.json')

    def git(self, *a, data=None, raw=False):
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}; who = self.me.get('name', 'studio')
        env.update(GIT_DIR=str(self.dir), GIT_WORK_TREE=str(self.root), GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull, **{f'GIT_{x}_{k}': v for x in ('AUTHOR', 'COMMITTER') for k, v in (('NAME', who), ('EMAIL', who + '@studio.invalid'))})
        r = subprocess.run(['git', *a], input=data, capture_output=True, env=env, cwd=self.root); need(r.returncode == 0, f'الذاكرة المحلية ({a[0]}): ' + r.stderr.decode('utf-8', 'replace').strip()[-300:])
        return r.stdout if raw else r.stdout.decode('utf-8').strip('\n')

    def setup(self):
        if (self.dir / 'config').is_file(): return
        self.home.mkdir(parents=True, exist_ok=True); self.git('init', '-q')
        for k, v in {'core.bare': 'false', 'core.fileMode': 'false', 'core.quotePath': 'false', 'core.autocrlf': 'false', 'gc.auto': '0', 'core.looseCompression': '1'}.items(): self.git('config', k, v)
        (self.dir / 'info').mkdir(exist_ok=True); (self.dir / 'info/attributes').write_text('* -text\n')

    def stage(self):
        """شجرة ما عندنا الآن. لا يُقرأ إلا ما تغيّر منذ آخر مرة."""
        names = [n for n, _ in self.files()]; gone = set(filter(None, self.git('ls-files', '-z').split('\0'))) - set(names)
        if gone: self.git('update-index', '--force-remove', '-z', '--stdin', data='\0'.join(sorted(gone)).encode())
        self.git('update-index', '--add', '--remove', '-z', '--stdin', data='\0'.join(names).encode()); return self.git('write-tree')

    def diff(self, a, b):
        """{المسار: (بصمته قبل، وبعد)}، وNone لما لم يكن أو حُذف."""
        raw = self.git('diff-tree', '-r', '-z', '--no-renames', a, b).split('\0')
        return {p: tuple(None if not s.strip('0') else s for s in m.split(' ')[2:4]) for m, p in zip(raw[::2], raw[1::2])}

    def blobs(self, shas):
        shas = list(dict.fromkeys(filter(None, shas))); out, i = {None: None}, 0
        raw = self.git('cat-file', '--batch', data='\n'.join(shas).encode() + b'\n', raw=True) if shas else b''
        for s in shas: j = raw.index(b'\n', i); n = int(raw[i:j].split()[2]); out[s] = raw[j + 1:j + 1 + n]; i = j + 2 + n
        return out

    @contextlib.contextmanager
    def only(self, wait=180):
        """عملية واحدة على هذا الجهاز تكلّم السلسلة في كل لحظة."""
        import fcntl
        self.home.mkdir(parents=True, exist_ok=True); end = time.time() + wait
        with (self.home / 'lock').open('w') as h:
            while True:
                try: fcntl.flock(h, fcntl.LOCK_EX | fcntl.LOCK_NB); break
                except BlockingIOError: need(time.time() < end, 'أمر آخر على هذا الجهاز يزامن الآن. أعد بعد دقيقة'); time.sleep(.1)
            yield

    # ── ما وصل ──
    def after(self, at):
        """القيد التالي. وبعد سكون طويل يُسأل آخر قيد: قد يكون رقمه المحجوز استُبدل."""
        e = self.near.pop(at['next'], None) or self.drive.look(at['next'])
        if not e and at.get('id') and at.get('at') and ago(at['at']) > 720:
            nxt = self.drive.look(at['id'])['next']
            if nxt != at['next']: at['next'] = nxt; return self.drive.look(nxt)
        return e

    def walk(self, at):
        """كل ما كُتب بعد هذا القيد، بترتيبه، وكلٌّ يتبع ما قبله. ومن تأخّر أكثر من ثلاثة يأتيه الباقي دفعة، وما لم يظهر فيها بعد يُقرأ برقمه."""
        n = 0
        while e := self.after(at):
            need(e.get('chain') == self.chain and e.get('base') == at['head'], 'قيد لا يتبع ما قبله. لم يُؤخذ شيء'); self.receive(e); yield e; at, n = e, n + 1
            if n == 3:
                with contextlib.suppress(Away): self.near = self.drive.ahead(self.chain, e['at'])

    def receive(self, e):
        if e.get('kind') == 'step' and self.me.get('token') and e.get('tok') == self.me['token'][:12] and not self.has(e['head']): raise Twin(f"الاسم {self.me['name']} يعمل من جهاز آخر، وهذا الجهاز نسخة عنه. خذ اسماً لهذه الجلسة: python3 together.py join")
        raw = e.pop('raw', None) or self.drive.body(e['id']); need(hashlib.sha256(raw).hexdigest() == e['sum'], f"القيد {e['seq']} نزل ناقصاً. أعد الأمر")
        if e['kind'] == 'full': (self.dir / 'shallow').write_text(e['head'] + '\n')
        self.git('index-pack', '--stdin', '--fix-thin', data=raw, raw=True); self.git('rev-list', '--objects', '--no-walk', '--quiet', e['head']); self.git('update-ref', 'refs/heads/main', e['head'])

    def has(self, head):
        """هل كُتب هذا القيد من هذا الجهاز؟ ما انقطع ردّه مكتوب هنا قبل أن يُرسل، فلا يُظنّ من غيرنا."""
        try: self.git('cat-file', '-e', head + '^{commit}'); return True
        except ValueError: return False

    def pull(self):
        """كل قيد كُتب بعد ما عندنا، بترتيبه، ثم دمج واحد. يرجع (القيود، التقرير)."""
        c = self.kept('chain.json'); need(c, 'هذه الجلسة ليست في الشغل المشترك بعد: together.py join'); at, got = dict(c), []
        for e in self.walk(at):
            got.append(e)
            at.update(seq=int(e['seq']), id=e['id'], next=e['next'], head=e['head'], full=max(at['full'], int(e['seq'] if int(e['seq']) - int(e['full']) >= FULL else e['full'])), at=board.now().isoformat())          # كاتب القيد الأخير في المئتين يصنع النسخة، فلا يصنعها كل من قرأه
        report = self.merge(c['head'], at['head'], got[-1]) if got else dict(took=0, joined=[], clashes=[])
        if got: self.keep('chain.json', {**at, 'at': board.now().isoformat()})
        self.tidy(len(got)); return got, report

    def merge(self, old, new, last):
        r = dict(took=0, joined=[], clashes=[]); when = epoch(last['at'])
        with self.gate(alone=True):
            came, ours = self.diff(old, new), self.diff(old, self.stage()); both = [p for p in came if p in ours]
            have = self.blobs([s for p, (_, s) in came.items()] + [s for p in both for s in (came[p][0], ours[p][1])])
            for path, (was, now) in came.items():
                if not allowed(path): r['clashes'].append(f'{path} · مسار لا يُقبل'); continue
                self.settle(self.root / path, path, ours[path][1] if path in ours else was, was, now, have, when, r, last)
        for x in r['clashes']: self.log('clash', x, last['by'])
        return r

    def settle(self, f, path, mine, was, now, have, when, r, last):
        for _ in range(4):                                                    # كاتب بلا قفل قد يغيّر الملف بين القراءة والكتابة: يُعاد على الجديد
            if mine == now: return
            if mine == was: out, why = have[now], []
            elif now is None or mine is None: out, why = have[now] if mine is None else f.read_bytes(), ['حذفه طرف وعدّله الآخر، فبقي']
            else:
                ours = f.stat().st_mtime > when if f.is_file() else False
                out, why = blend.blend(path, have.get(was), have[mine], have[now], ours, self.me.get('name', 'b')); r['joined'].append(path)
                if why: self.aside(path, have[now] if ours else have[mine], last['by'] if ours else self.me.get('name', 'b'))
            raw = f.read_bytes() if f.is_file() else None
            if (blob(raw) if raw is not None else None) == mine:
                if out is None: f.unlink(missing_ok=True)
                elif out != raw: self.put(f, out, when if out is have.get(now) else 0)
                r['took'] += 1; r['clashes'] += [f'{path} · {w}' for w in why]; return
            mine = blob(raw) if raw is not None else None; have[mine] = raw
        raise ValueError(f'{path} يتغيّر أثناء الدمج. أعد الأمر')

    def put(self, f, raw, at=0):
        """at: وقت الملف عند من كتبه. اللوحة تقرأ منه متى عُمل على الفيلم، فلا يصير كل قديم وصل اليوم عملَ اليوم."""
        need(not f.is_symlink() and f.parent.resolve() == f.parent.absolute() or not f.parent.exists(), 'مسار مربوط لا يُكتب فيه: ' + str(f)); f.parent.mkdir(parents=True, exist_ok=True)
        tmp = f.with_name(f'.{f.name}.{os.getpid()}.tmp'); tmp.write_bytes(raw); at and os.utime(tmp, (at, at)); os.replace(tmp, f)

    def aside(self, path, raw, who):
        f = self.home / 'aside' / f'{board.now():%Y%m%d-%H%M%S}-{who}' / path; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(raw)

    def log(self, kind, what, by=''):
        with (self.home / 'log.jsonl').open('a', encoding='utf-8') as h: h.write(json.dumps(dict(at=board.now().isoformat(), kind=kind, what=what, by=by), ensure_ascii=False) + '\n')

    # ── ما يخرج ──
    def fit(self, ours, really=False):
        """ما لا يخرج من هذا الجهاز: ما يشبه مفتاحاً، وملف جلسة، وJSON نصف مكتوب. يبقى مكانه هنا ويُذكر باسمه.
        ولقطة مصغّرة غابت بلا بديل تُعاد من الذاكرة ولا يُحذف ما عند غيرنا: لا يحذفها إلا من صنع أحدث منها."""
        head = lambda p: p.rsplit('-', 2)[0]; new = {head(p) for p, (_, s) in ours.items() if s}; lost = {p: was for p, (was, s) in ours.items() if s is None and p.startswith(THUMBS) and head(p) not in new}
        if lost:
            old = self.blobs(lost.values()); [self.put(self.root / p, old[was]) for p, was in lost.items()]
            self.git('update-index', '--add', '-z', '--stdin', data='\0'.join(lost).encode()); [ours.pop(p) for p in lost]
        gone = [p for p, (_, s) in ours.items() if s is None and not p.startswith(THUMBS)]
        need(really or len(gone) <= MANY, f'{len(gone)} ملفاً ناقصاً من ذاكرة هذا الجهاز. لم يُرفع شيء ولم يُحذف من عند غيرنا. إن كان الحذف مقصوداً: together.py sync --really')
        have, values, held = self.blobs([s for _, s in ours.values()]), backup.hidden(), {}
        for p, (was, s) in ours.items():
            raw = have[s]
            if raw is None: continue
            text = raw.decode('utf-8', 'replace') if b'\0' not in raw[:8192] else ''
            why = 'ملف جلسة أو مفتاح' if backup.RISKY.search(p) else 'فيه ما يشبه مفتاحاً' if backup.leaks(text, values) else ''
            if not why and p.endswith('.json'):
                try: json.loads(raw.decode('utf-8-sig'))
                except ValueError: why = 'JSON لا يُقرأ'
            if why: held[p] = why; self.git('update-index', *(('--cacheinfo', f'100644,{was},{p}') if was else ('--force-remove', p)))
        return held, bool(lost)

    def push(self, what, note='', really=False):
        """يثبّت ما عندنا قيداً واحداً. False: سبقنا غيرنا، فيُقرأ ما كتب ويُعاد."""
        c = self.kept('chain.json')
        with self.gate(alone=True): tree = self.stage()
        ours = self.diff(c['head'], tree)
        if not ours: return True
        held, back = self.fit(ours, really)
        for p, why in held.items(): print(f'لم يُشارَك (يبقى هنا): {p} · {why}', file=sys.stderr)
        if held or back:
            tree = self.git('write-tree')
            if tree == self.git('rev-parse', c['head'] + '^{tree}'): return True
        head = self.git('commit-tree', tree, '-p', c['head'], '-m', f'{what} {note} {secrets.token_hex(4)}'); pack = self.git('pack-objects', '--revs', '--thin', '--stdout', '--delta-base-offset', '-q', data=f"{head}\n^{c['head']}\n".encode(), raw=True)
        entry = self.write(c, 'step', what, head, pack)
        if not entry: return False
        self.git('update-ref', 'refs/heads/main', head); c = self.keep('chain.json', {**c, **entry, 'at': board.now().isoformat(), 'mine': board.now().isoformat()})
        if c['seq'] - c['full'] >= FULL: self.full(c)
        return True

    def spare(self):
        """رقم محجوز لنا على Drive. وما حُجز على جهاز آخر لا يُستعمل هنا: نسختان من قرص واحد كانتا تكتبان بالأرقام نفسها."""
        k, here = self.kept('ids.json'), hardware(); ids = (k['ids'] if isinstance(k, dict) and k.get('box') == here else []) or self.drive.ids(); key = ids.pop(); self.keep('ids.json', dict(box=here, ids=ids)); return key

    def write(self, c, kind, what, head, pack):
        me, nxt, seq = self.me, self.spare(), int(c['seq']) + 1
        props = dict(chain=self.chain, kind=kind, seq=str(seq), by=me['name'], tok=me['token'][:12], op=re.sub(r'[^ -~]', '', what)[:60], next=nxt, head=head, base=c['head'], full=str(c['full']), sum=hashlib.sha256(pack).hexdigest())
        for _ in range(3):
            ok = self.drive.create(c['next'], f"{seq:06d}-{me['name']}.pack", props, pack)
            if ok is None:                                                    # الرقم المحجوز لم يعد صالحاً: يُستبدل في آخر قيد، ومن سبق إلى إصلاحه أُخذ رقمه
                now_ = self.drive.look(c['id'])['next']; c['next'] = now_ if now_ != c['next'] else self.drive.renext(c['id'], self.spare()); self.keep('chain.json', c); continue
            if not ok:
                e = self.drive.look(c['next'])                                # انقطع الردّ بعد أن وصل قيدنا: هو لنا
                if not e or e.get('head') != head: return None
            return dict(seq=seq, id=c['next'], next=nxt, head=head)
        raise Away('تعذّر حجز رقم القيد التالي')

    def full(self, c):
        """نسخة كاملة عند هذا القيد، ليبدأ منها القادم الجديد بلا قراءة ما قبلها. ليست قيداً، وفشلها لا يوقف شيئاً."""
        try:
            names = self.git('rev-list', '--objects', '--no-walk', c['head']); times = self.git('hash-object', '-w', '--stdin', data=json.dumps({n: int(f.stat().st_mtime) for n, f in self.files() if f.is_file()}).encode())
            pack = self.git('pack-objects', '--stdout', '-q', data='\n'.join([*(x.split(' ')[0] for x in names.split('\n')), times]).encode() + b'\n', raw=True); me = self.me
            props = dict(chain=self.chain, kind='full', seq=str(c['seq']), by=me['name'], tok=me['token'][:12], next=c['next'], head=c['head'], times=times, of=c['id'] or 'self', sum=hashlib.sha256(pack).hexdigest()); key = self.spare()
            need(self.drive.create(key, f"{int(c['seq']):06d}-full-{me['name']}.pack", props, pack), 'رقم مستعمل'); self.keep('chain.json', {**self.kept('chain.json'), **c, 'id': c['id'] or key, 'full': c['seq']})
            for old in sorted(self.drive.found(self.chain, kind='full'), key=lambda e: -int(e['seq']))[KEPT:]:
                if old['of'] != 'self': self.drive.trash(old['id'])
            return True
        except ValueError as e: self.log('full', str(e)); return False

    def tidy(self, n):
        loose = sum(1 for d in (self.dir / 'objects').glob('[0-9a-f][0-9a-f]') for _ in d.iterdir()); packs = len(list((self.dir / 'objects/pack').glob('*.pack')))
        if loose > 3000 or packs > 40:
            with contextlib.suppress(ValueError): self.git('repack', '-a', '-d', '-q', '--threads=2')

    # ── القرار الواحد ──
    def deal(self, run, what='deal', keep=(), must=False, tries=8, note='', really=False):
        """يقرأ ما وصل، ثم يقرّر run، ثم يثبّت. وإن سبقه غيره بين القراءة والتثبيت: يُلغى قراره هنا ويُعاد على الجديد.
        must: قرار لا يصحّ بلا اتصال (بدء مهمة، وحجز عمل). وغيره يُكتب هنا ويُرفع عند أول مزامنة."""
        with self.only():
            for n in range(tries):
                away = None
                try: self.pull()
                except Away as e:
                    if must: raise ValueError(f'{e}. لا يبدأ عمل مشترك بلا اتصال: قد يكون بيد عامل آخر')
                    away = e
                old = {f: f.read_bytes() if f.is_file() else None for f in keep}; fault = out = None
                try: out = run()
                except (ValueError, KeyError, TypeError, OSError) as e: fault = e
                if not away:
                    try: ok = self.push(what, note, really)
                    except Away as e:
                        if must: self.back(old); raise ValueError(f'{e}. لم يبدأ شيء')
                        ok, away = True, e
                    if not ok: self.back(old); time.sleep(random.random() * (n + 1) / 2); continue
                if away: print(f'محفوظ هنا، ويصل إلى العمّال الآخرين عند أول مزامنة: {away}', file=sys.stderr)
                if fault: raise fault
                return out
        raise ValueError('السلسلة مزدحمة الآن. أعد بعد دقيقة، ولم يُكتب شيء')

    # ── ملف مدفوع ──
    def store(self, file):
        raw = Path(file).read_bytes(); sha = hashlib.sha256(raw).hexdigest()
        with self.only():
            if not self.drive.found(self.chain, kind='file', sum=sha): need(self.drive.create(self.spare(), f'{sha[:12]}-{Path(file).name}', dict(chain=self.chain, kind='file', by=self.me['name'], sum=sha), raw), 'رقم مستعمل')
        return sha

    def bring(self, sha, to):
        got = self.drive.found(self.chain, kind='file', sum=sha)
        if not got: return ''
        raw = self.drive.body(got[0]['id']); need(hashlib.sha256(raw).hexdigest() == sha, 'نزل الملف ناقصاً'); self.put(Path(to), raw); return str(to)

    def back(self, old):
        for f, raw in old.items():
            if raw is None: f.unlink(missing_ok=True)
            else: self.put(f, raw)

    # ── الدخول ──
    def first(self, name, platform):
        """ينشئ السلسلة من ذاكرة هذا الجهاز. مرة واحدة في عمر الاستوديو."""
        need(not self.drive.found(self.chain), 'الذاكرة المشتركة موجودة على Drive. استعمل: together.py join'); need(not self.kept('chain.json'), 'هذا الجهاز داخلها من قبل'); self.setup()
        self.keep('me.json', dict(name=name, platform=platform, token=secrets.token_hex(12), at=board.now().isoformat())); edit(self.table, lambda d: enter(d, self.me))
        with self.gate(alone=True): tree = self.stage()
        self.git('hash-object', '-t', 'tree', '-w', '--stdin', data=b''); self.fit(self.diff(EMPTY, tree), really=True); tree = self.git('write-tree'); head = self.git('commit-tree', tree, '-m', 'init'); self.git('update-ref', 'refs/heads/main', head)
        c = dict(chain=self.chain, box=self.drive.box, seq=1, id='', next=self.spare(), head=head, full=1, at=board.now().isoformat(), mine=board.now().isoformat())
        need(self.full(c), 'لم تصل النسخة الأولى إلى Drive، ولم يتغيّر شيء. أعد: together.py init'); (self.dir / 'shallow').unlink(missing_ok=True); self.tidy(0); return self.kept('chain.json')

    def enter(self, name, platform, again='', why=''):
        """القادم الجديد: آخر نسخة كاملة، ثم ما بعدها. وما يختلف هنا عنها يُنقل جانباً ويُعدّ، ولا يُحذف."""
        full = next(iter(sorted(self.drive.found(self.chain, kind='full'), key=lambda e: -int(e['seq']))), None); need(full, 'لا ذاكرة مشتركة على Drive بعد. تُنشأ مرة واحدة من الجهاز الذي عنده الذاكرة: together.py init')
        self.setup(); self.receive(full); at = {**full, 'id': full['id'] if full['of'] == 'self' else full['of']}
        for e in self.walk(at): at = e
        tree = {p: m.split(' ')[2] for m, p in (x.split('\t', 1) for x in self.git('ls-tree', '-r', '-z', at['head']).split('\0') if x) if allowed(p)}; have = self.blobs([*tree.values(), full.get('times')]); new = moved = 0
        times = json.loads(have[full['times']]) if full.get('times') else {}; times.update({p: epoch(at['at']) for p in self.diff(full['head'], at['head'])} if at['head'] != full['head'] else {})
        with self.gate(alone=True):
            for p, f in self.files():
                if p not in tree or blob(f.read_bytes()) != tree[p]: self.aside(p, f.read_bytes(), 'before-join'); moved += 1; f.unlink() if p not in tree else None
            for p, s in tree.items():
                f = self.root / p
                if not f.is_file() or blob(f.read_bytes()) != s: self.put(f, have[s], times.get(p, 0)); new += 1
            self.git('read-tree', at['head'])
        if not self.drive.box: self.drive.box = json.loads(have.get(tree.get('studio-state/drive.json')) or b'{}').get('shared', '')          # جهاز جديد لا يعرف مجلد السلسلة: يصله مع الذاكرة نفسها
        need(self.drive.box, 'وصلت الذاكرة وليس فيها مجلد السلسلة على Drive')
        self.keep('chain.json', dict(chain=self.chain, box=self.drive.box, seq=int(at['seq']), id=at['id'], next=at['next'], head=at['head'], full=int(full['seq']), at=board.now().isoformat()))
        self.keep('me.json', dict(name=again or name or free_name(read(self.table), platform), platform=platform, token=secrets.token_hex(12), at=board.now().isoformat()))
        try: self.deal(lambda: edit(self.table, lambda d: enter(d, self.me, again, why)), 'join', keep=[self.table], must=True)
        except ValueError: (self.home / 'me.json').unlink(); raise
        return dict(name=self.me['name'], files=len(tree), new=new, aside=moved, seq=self.kept('chain.json')['seq'])

    def fork(self):
        """نسخة عن جهاز آخر: تأخذ اسماً لها وتكمل من حيث وصلت ذاكرتها، ويبقى ما بيد الأول له."""
        old = self.me; self.keep('me.json', dict(name=old['name'], platform=old['platform'], token=secrets.token_hex(12), at=board.now().isoformat())); (self.home / 'ids.json').unlink(missing_ok=True)
        def named(d): self.keep('me.json', {**self.me, 'name': free_name(d, old['platform'])}); enter(d, self.me)
        try: self.deal(lambda: edit(self.table, named), 'join', keep=[self.table], must=True)
        except ValueError: self.keep('me.json', old); raise
        return old['name']

    @property
    def table(self): return self.root / 'studio-state/studio-overview/together.json'


# ───────────────────────── من يعمل، وعلى ماذا ─────────────────────────
def read(f): return {**dict(version=1, workers={}, claims={}, holds={}, done=[]), **(json.loads(f.read_text(encoding='utf-8')) if f.is_file() else {})}


def edit(f, fn): d = read(f); out = fn(d); f.parent.mkdir(parents=True, exist_ok=True); board.write(f, d); return out


def hardware():
    """بصمة الجهاز وهو يعمل. نسخة عن قرصه تقلع وحدها، فبصمتها غيرها."""
    out = [os.uname().nodename]
    with contextlib.suppress(OSError, IndexError): out += [Path('/proc/sys/kernel/random/boot_id').read_text().strip(), Path('/proc/1/stat').read_text().rsplit(')', 1)[1].split()[19]]
    return hashlib.sha256('|'.join(out).encode()).hexdigest()[:16]


def stamp(): return board.now().isoformat()
def ago(at): return (board.now() - datetime.fromisoformat(at)).total_seconds() / 60
def since(at): m = ago(at); return 'قبل لحظات' if m < 2 else f'قبل {m:.0f} دقيقة' if m < 90 else f'قبل {m / 60:.0f} ساعة' if m < 2880 else f'قبل {m / 1440:.0f} يوم'
def gone(d, name): w = d['workers'].get(name); return not w or w.get('left') or ago(w['at']) > AWAY * 60


def free_name(d, platform): return next(f'{platform}-{n}' for n in range(1, 9999) if f'{platform}-{n}' not in d['workers'])


def enter(d, me, again='', why=''):
    old = d['workers'].get(me['name']); need(re.fullmatch(r'[a-z][a-z0-9-]{1,19}', me['name']), 'الاسم حروف إنجليزية صغيرة وأرقام')
    if old and old['token'] != me['token'][:12]: need(again == me['name'], f"الاسم {me['name']} لعامل آخر"); need(why, 'اكتب لماذا تكمل باسمه: --why'); need(gone(d, me['name']) or os.environ.get('STUDIO_OWNER_SAID', '').strip(), f"{me['name']} ترك أثراً {since(old['at'])}، وقد تكون جلسته تعمل. تكمل باسمه بعد {AWAY} ساعات، أو بكلام المالك: STUDIO_OWNER_SAID=\"…\"")
    need(old or not again, f'لا عامل اسمه {again}')
    d['workers'][me['name']] = {**{k: v for k, v in (old or {}).items() if k != 'left'}, 'platform': me['platform'], 'token': me['token'][:12], 'since': stamp(), 'at': stamp(), **({'again': board.clean(why, 200)} if again else {})}


def mine(d, me):
    w = d['workers'].get(me['name'], {}); need(w.get('token') == me['token'][:12], f"الاسم {me['name']} صار لجلسة أحدث، فهذه الجلسة لا تكتب بعد الآن. لتعمل من هنا: together.py join --again {me['name']} --why \"…\"، أو باسم جديد: together.py join --new")
    w['at'] = stamp(); w.pop('left', None); can = read(meter.STATE / 'equip/ready.json') if (meter.STATE / 'equip/ready.json').is_file() else None
    if can: w['can'] = [k for k, v in can['can'].items() if v]          # ما يستطيعه جهازه بفحصه (tools/equip.py)، ليراه المالك والبقية


def key_of(project, work):
    import studio
    try: return f'{studio.slug(project)}/{studio.slug(work)}'
    except argparse.ArgumentTypeError: raise ValueError(f'معرّف غير سليم: {project}/{work}')


def base(work):
    """العمل واحد بلغتيه ومقاسيه: x وx-en وx-wide حجز واحد."""
    return re.sub(r'(-wide)?(-(ar|en))?$', '', Path(work).stem) or work


def claim(d, me, project, work, what='', task='', take=''):
    """من سبق أخذ. وعمل بيد غيرنا لا يُفتح، إلا إن غاب صاحبه أو قال المالك."""
    k = key_of(project, work); c = d['claims'].get(k); mine(d, me)
    if c and c['by'] != me['name']:
        need(take, f"«{k}» بيد {c['by']} {since(c['at'])}" + (f": {c['what']}" if c.get('what') else '') + ('. وصاحبه غاب: together.py take ' + k.replace('/', ' ') + ' --why "…"' if gone(d, c['by']) else '. خذ عملاً غيره'))
        need(gone(d, c['by']) or os.environ.get('STUDIO_OWNER_SAID', '').strip(), f"{c['by']} ما زال يعمل (آخر أثر {since(d['workers'][c['by']]['at'])}). لا يؤخذ ما بيده إلا بكلام المالك: STUDIO_OWNER_SAID=\"…\"")
    row = d['claims'].setdefault(k, {}) if c and c['by'] == me['name'] else d['claims'].__setitem__(k, {}) or d['claims'][k]
    row.update(by=me['name'], at=row.get('at') or stamp(), **({'what': board.clean(what, 200)} if what else {}), **({'task': task} if task else {}), **({'took': board.clean(take, 200)} if take else {})); return dict(claimed=k, by=me['name'])


def release(d, me, keys, why=''):
    out = []
    for k in keys:
        c = d['claims'].get(k)
        if c and c['by'] == me['name']: d['done'] = [*d['done'], dict(key=k, by=c['by'], at=c['at'], end=stamp(), **({'task': c['task']} if c.get('task') else {}), **({'why': why} if why else {}))][-400:]; del d['claims'][k]; out.append(k)
    return out


def hold(d, me, name, why='', minutes=0):
    need(name in HOLDS, 'الحجز العام واحد من: ' + '، '.join(HOLDS)); mine(d, me); h = d['holds'].get(name)
    if h and h['by'] != me['name'] and h['until'] > stamp(): raise ValueError(f"{dict(publish='النشر', board='رفع اللوحة', trends='رصد الترندات', code='تعديل الأدوات')[name]} بيد {h['by']} حتى {h['until'][11:16]}" + (f": {h['why']}" if h.get('why') else '') + '. انتظر أو خذ عملاً غيره')
    d['holds'][name] = dict(by=me['name'], at=stamp(), until=(board.now() + timedelta(minutes=minutes or HOLDS[name])).isoformat(), why=board.clean(why, 200)); return dict(held=name, until=d['holds'][name]['until'])


# ───────────────────────── ما تستدعيه بقية الأدوات ─────────────────────────
def on():
    """هل هذه الجلسة في شغل مشترك؟ الاختبارات والعرض التجريبي لا يلمسانه."""
    return os.environ.get('STUDIO_RUN') != 'off' and os.environ.get('STUDIO_SHARED') != 'off' and (ROOT / '.studio-local/shared/me.json').is_file()


def lone(stop=True):
    """الذاكرة صارت مشتركة، وهذه الجلسة لم تدخلها: ما تعمله لا يراه غيرها فيتكرّر. يُمنع البدء والتسليم والنشر، ولا تُمنع كلمة «وقّف»."""
    if on() or 'off' in (os.environ.get('STUDIO_RUN'), os.environ.get('STUDIO_SHARED')): return
    f = board.state() / 'drive.json'; shared = False
    if f.is_file(): shared = json.loads(f.read_text(encoding='utf-8')).get('shared')
    elif os.environ.get('GDRIVE_REFRESH_TOKEN'):          # جهاز بلا ذاكرة: هل هي على Drive؟ وإلا بدأ من الصفر ما أُنتج من قبل
        with contextlib.suppress(Away, SystemExit): shared = Drive().found(Shared().chain, kind='full')
    if not shared: return
    why = 'الذاكرة مشتركة بين أكثر من عامل، وهذه الجلسة لم تدخلها بعد: python3 together.py join'
    need(not stop, why + '. ثم أعد الأمر'); print(f'تنبيه: {why}. ما كُتب الآن بقي على هذا الجهاز وحده: ادخل ثم أعد الأمر', file=sys.stderr)


def me(): return Shared().me.get('name', '') if on() else ''


def fits(to):
    """مهمة مخصّصة باسم عامل أو بمنصّته: هل هي لنا؟ وبلا تخصيص، أو بلا شغل مشترك، هي لنا."""
    if not to or not on(): return True
    m = Shared().me; return to in (m.get('name'), m.get('platform'))


def known(to):
    """اسم يصحّ أن تُخصَّص له مهمة: منصّة، أو عامل دخل مرة."""
    return to in PLATFORMS or to in table()['workers']


def table(): return read(Shared().table)


def others(d=None):
    """{عامل: ما بيده الآن} لغيرنا، من الحاضرين."""
    if not on(): return {}
    d, who = d or table(), me(); return {n: [k for k, c in d['claims'].items() if c['by'] == n] for n in d['workers'] if n != who and not gone(d, n)}


def holder(name):
    """من بيده هذا الحجز الآن من غيرنا، أو لا شيء."""
    if not on(): return ''
    beat(0); h = table()['holds'].get(name); return h['by'] if h and h['by'] != me() and h['until'] > stamp() else ''


def spans():
    """[(عمل، من، إلى)]: ما كان بيد هذا العامل ومتى، بتوقيت السجلات. منه تُقسم خطوات المدير على أعماله."""
    if not on(): return []
    d, who = table(), me(); utc = lambda at: datetime.fromisoformat(at).astimezone(timezone.utc).isoformat()[:19]
    return [(k, utc(c['at']), '') for k, c in d['claims'].items() if c['by'] == who] + [(x['key'], utc(x['at']), utc(x['end'])) for x in d['done'] if x['by'] == who]


def deal(run, what, keep=(), must=False, note=''):
    if not on(): lone(must); return run()
    s = Shared()
    def turn(): edit(s.table, lambda d: mine(d, s.me)); return run()
    return s.deal(turn, what, [s.table, *keep], must, note=note)


def fence(project, work, what='', task=''):
    """قبل أي عمل على مادة: هي لنا أو تصير لنا. وما هو لنا أصلاً لا يكلّف اتصالاً إن قرأنا السلسلة قبل دقائق."""
    if not on(): return lone()
    s = Shared(); c = read(s.table)['claims'].get(key_of(project, work)); last = s.kept('chain.json').get('seen') or s.kept('chain.json').get('at')
    if c and c['by'] == s.me['name'] and last and ago(last) < 3 and (not task or c.get('task')): return
    s.deal(lambda: edit(s.table, lambda d: claim(d, s.me, project, work, what, task)), 'claim', [s.table], must=True); seen(s)


def seen(s):
    c = s.kept('chain.json')
    if c: s.keep('chain.json', {**c, 'seen': stamp()})


def sync(what='sync', quiet=True, note='', really=False):
    """يأخذ ويرفع. quiet: انقطاع أو زحمة لا يُسقط الأداة التي نادته، ويُذكر."""
    if not on(): return None
    s = Shared()
    try: out = s.deal(lambda: edit(s.table, lambda d: mine(d, s.me)) if s.diff(s.kept('chain.json')['head'], s.stage()) else None, what, [s.table], note=note, really=really); seen(s); return out
    except ValueError as e:
        if not quiet: raise
        print(f'لم تتمّ المزامنة: {e}', file=sys.stderr)


def spent(every=0):
    """استهلاك هذا الجهاز يُكتب في الذاكرة قبل أن يترك العامل ما بيده: سجلّ كل منصّة على جهازها وحده، ومهمة Codex السحابية جهاز يزول.
    every: لا يُعاد قبل هذه الدقائق. تعذّره لا يُسقط الأمر الذي ناداه، ولا يعمل في الاختبارات: سجلّ هذا الجهاز حقيقي."""
    if not on() or os.environ.get('STUDIO_RUN') in ('off', 'test'): return
    for name in ('claude', 'codex'):
        f = meter.STATE / f'{name}-use.json'
        if every and f.is_file() and time.time() - f.stat().st_mtime < every * 60: continue
        with contextlib.suppress(OSError, subprocess.SubprocessError): subprocess.run([sys.executable, f'tools/{name}_use.py'], cwd=ROOT, capture_output=True, timeout=120)


def beat(every=3):
    """في أول كل أداة: هل وصل شيء من غيرنا (كلمة «وقّف» أولها)؟ مرة كل دقائق، ولا تُسقط أداة ولا تؤخّرها."""
    if not on(): return
    try:
        s = Shared(); c = s.kept('chain.json'); last = c.get('seen') or c.get('at')
        if last and ago(last) < every: return
        s.drive.call = lambda *a, _=s.drive.call, **k: _(*a, **{**k, 'tries': 1, 'wait': 15})
        with s.only(wait=1):
            s.pull(); d = read(s.table); busy = any(x['by'] == s.me['name'] for x in d['claims'].values())
            if busy and ago(c.get('mine') or c['at']) > 60: edit(s.table, lambda d: mine(d, s.me)); s.push('beat')
        seen(s)
    except (ValueError, OSError, KeyError, SystemExit): pass


def store(file):
    """تسجيل دُفع ثمنه: ملفه نفسه يصل إلى بقية العمّال، لا خبره وحده. وفشله لا يُسقط ما سُجّل."""
    if not on(): return ''
    try: return Shared().store(file)
    except (ValueError, OSError) as e: print(f'التسجيل محفوظ هنا ولم يصل إلى العمّال الآخرين: {e}', file=sys.stderr); return ''


def bring(sha, to):
    """تسجيل عند عامل آخر، ببصمته من إيصاله. يعيد مكانه هنا، أو لا شيء."""
    if not on() or not sha: return ''
    try: return Shared().bring(sha, to)
    except (ValueError, OSError) as e: print(f'لم يُجلب التسجيل: {e}', file=sys.stderr); return ''


@contextlib.contextmanager
def holding(name, why='', minutes=0):
    """النشر ورفع اللوحة: عامل واحد في كل لحظة، ويقرأ ما فعله غيره قبل أن يبدأ، ويثبّت ما فعله قبل أن يترك."""
    if not on(): lone(); yield; return
    s = Shared(); s.deal(lambda: edit(s.table, lambda d: hold(d, s.me, name, why, minutes)), 'hold ' + name, [s.table], must=True)
    try: yield
    finally: free(s, name)


def free(s, name):
    def drop(d):
        if d['holds'].get(name, {}).get('by') == s.me['name']: mine(d, s.me); del d['holds'][name]
    s.deal(lambda: edit(s.table, drop), 'free ' + name, [s.table])


# ───────────────────────── الأوامر ─────────────────────────
def platform(): return 'codex' if any(k.startswith('CODEX_') for k in os.environ) else 'claude' if os.environ.get('CLAUDECODE') or any(k.startswith('CLAUDE_CODE') for k in os.environ) else ''


def box():
    """مجلد السلسلة على Drive الخاص، داخل مجلد الاستوديو."""
    import drive_upload as D
    f = board.state() / 'drive.json'; need(f.is_file(), 'لا سجل مجلدات Drive على هذا الجهاز'); d = json.loads(f.read_text(encoding='utf-8'))
    if not d.get('shared'): d['shared'] = D.ensure_folder(D.access_token(), os.environ.get('GDRIVE_FOLDER_ID') or d['root'], FOLDER); backup.put(f, d)
    return d['shared']


def status(s):
    d, c, who = read(s.table), s.kept('chain.json'), s.me['name']; out = [f"أنا {who} ({PLATFORMS.get(s.me['platform'], s.me['platform'])}) · القيد {c['seq']} · ذاكرتي على آخر ما وصل"]
    import cycle
    from tools import equip
    run = {n: x['lock'] for n, x in (cycle.raw().get('at') or {}).items() if x.get('lock')}
    for n, w in d['workers'].items():
        if w.get('left') and n not in run and not any(c['by'] == n for c in d['claims'].values()): continue
        off = [v for k, v in equip.ABLE.items() if k not in w['can']] if 'can' in w else ['لم يُفحص: tools/equip.py check']
        work = [k + (f" ({c['what']})" if c.get('what') else '') for k, c in d['claims'].items() if c['by'] == n]; state = 'خرج' if w.get('left') else 'غاب' if gone(d, n) else 'حاضر'
        out.append(f"  {n} · {PLATFORMS.get(w['platform'], w['platform'])} · {state}، آخر أثر {since(w['at'])}" + (f" · دورة: {run[n]['task']}" if n in run else '') + (' · بيده: ' + '، '.join(work) if work else '') + (' · لا يستطيع بعد: ' + '، '.join(off) if off else ' · يعمل كل شيء'))
    out += [f"  محجوز: {n} بيد {h['by']} حتى {h['until'][11:16]}" + (f" · {h['why']}" if h.get('why') else '') for n, h in d['holds'].items() if h['until'] > stamp()]; return '\n'.join(out)


def join(a, s):
    if s.me and not a.again and not a.new:          # يُكتب دائماً: جهازان بالاسم نفسه يظهران من أول أمر، لا في وسط الشغل
        try: s.deal(lambda: edit(s.table, lambda d: mine(d, s.me)), 'join', [s.table], must=True); seen(s); return status(s)
        except Twin: was = s.fork(); return f"هذا الجهاز نسخة عن {was}، وهو يعمل من مكان آخر. صار اسم هذه الجلسة {s.me['name']}\n" + status(s)
    plat = a.platform or platform(); need(plat, 'على أي منصّة تعمل هذه الجلسة؟ --platform claude أو codex')
    rules = [(ROOT / n).read_text(encoding='utf-8') if (ROOT / n).is_file() else '' for n in ('AGENTS.md', 'CLAUDE.md')]; need(plat != 'codex' or rules[0] == rules[1], 'AGENTS.md على هذا الجهاز ليس ملف القواعد نفسه، فلم يقرأ Codex قواعد الاستوديو. اقرأ CLAUDE.md الآن، ثم: git config core.symlinks true && git checkout AGENTS.md')
    if a.new or a.again: (s.home / 'me.json').unlink(missing_ok=True)
    r = s.enter(a.name, plat, a.again, a.why)
    return f"دخلت باسم {r['name']} · {r['files']} ملفاً في الذاكرة، وصل منها الآن {r['new']}" + (f" · و{r['aside']} كانت هنا مختلفة، نُقلت إلى .studio-local/shared/aside ولم تُحذف" if r['aside'] else '') + '\n' + status(s)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sub = p.add_subparsers(dest='op', required=True)
    for n in ('init', 'join'):
        g = sub.add_parser(n); g.add_argument('name', nargs='?', default=''); g.add_argument('--platform', default='', choices=('', *PLATFORMS))
    g.add_argument('--again', default='', metavar='NAME', help='يكمل باسم جلسة انتهت'); g.add_argument('--why', default=''); g.add_argument('--new', action='store_true', help='اسم جديد لهذه الجلسة')
    sub.add_parser('status'); g = sub.add_parser('sync'); g.add_argument('--really', action='store_true', help='حذف ملفات كثيرة مقصود'); sub.add_parser('leave')
    for n in ('claim', 'release', 'take'):
        g = sub.add_parser(n); g.add_argument('project'); g.add_argument('work'); g.add_argument('--what', default=''); g.add_argument('--why', default='')
    for n in ('hold', 'free'): g = sub.add_parser(n); g.add_argument('name', choices=tuple(HOLDS)); g.add_argument('--why', default=''); g.add_argument('--minutes', type=int, default=0)
    a = p.parse_args(); s = Shared()
    if getattr(a, 'work', ''): a.work = base(a.work)
    if a.op == 'join':
        said = join(a, s)
        from tools import equip
        equip.again(); return said
    if a.op == 'init':
        s.drive.box = box(); c = s.first(a.name or f"{a.platform or platform() or 'claude'}-1", a.platform or platform() or 'claude'); return f"صارت الذاكرة مشتركة · أنا {s.me['name']} · القيد {c['seq']}\n" + status(s)
    need(s.me, 'هذه الجلسة ليست في الشغل المشترك بعد: together.py join'); do = lambda fn, what, must=True: s.deal(lambda: edit(s.table, fn), what, [s.table], must)
    if a.op in ('status', 'sync'):
        sync(quiet=a.op == 'status', really=getattr(a, 'really', False)); return status(s)
    if a.op == 'claim': return do(lambda d: claim(d, s.me, a.project, a.work, a.what), 'claim')
    if a.op == 'take': need(a.why.strip(), 'اكتب السبب: --why'); return do(lambda d: claim(d, s.me, a.project, a.work, a.what, take=a.why), 'take')
    if a.op == 'release': return dict(released=do(lambda d: (mine(d, s.me), release(d, s.me, [key_of(a.project, a.work)], a.why))[1], 'release', False))
    if a.op == 'hold': return do(lambda d: hold(d, s.me, a.name, a.why, a.minutes), 'hold ' + a.name)
    if a.op == 'free': free(s, a.name); return dict(free=a.name)
    if a.op == 'leave':
        import cycle
        need(not (cycle.raw().get('at') or {}).get(s.me['name'], {}).get('lock'), 'دورتك مفتوحة. أغلقها أولاً: cycle.py end'); spent()
        do(lambda d: (mine(d, s.me), release(d, s.me, list(d['claims'])), d['workers'][s.me['name']].update(left=stamp()), [d['holds'].pop(n) for n, h in list(d['holds'].items()) if h['by'] == s.me['name']]), 'leave'); return f"خرج {s.me['name']}، وذاكرته مرفوعة"


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try: out = main(); print(out if isinstance(out, str) else json.dumps(out, ensure_ascii=False, indent=2))
    except (ValueError, KeyError, OSError) as e: sys.exit('توقف: ' + str(e))
