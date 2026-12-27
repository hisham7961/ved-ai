"""نسخة احتياطية خاصة على Drive: ما لا يعيده GitHub لو ضاع الجهاز المؤقّت.

    python3 backup.py                       يبني الأرشيفات ويرفع ما تغيّر منها وحده
    python3 backup.py --dry                 يبنيها ويعرض أحجامها بلا رفع
    python3 backup.py --also work=DIR       ومعها ملفات نصّية من مجلد عمل آخر
    python3 backup.py --whole assets=DIR    ومجلد انتُقيت ملفاته بيدنا: خطوط وخامات وأشكال، يدخل كله
    python3 backup.py --open FILE.zip DIR   يفكّ نسخة في مجلد جديد فارغ، ولا يمسّ الحالي
    python3 backup.py --fetch work,assets DIR   ينزّل أحدث نسخة من Drive نفسه، ويطابق بصمتها، ثم يفكّها. يعمل على جهاز جديد بلا أي سجل محلي

كل أرشيف يُبنى من محتواه فقط: المحتوى نفسه يعطي البصمة نفسها، فلا يُرفع مرتين. وبصمته في اسمه.
state ذاكرة المشاريع والحزم ونصوص الأفلام · voice الأصوات المدفوعة · brand الشعارات · goods عبوات المنتجات المفرّغة.
ومحرّك الشكل المعتمد: work كوده · assets خطوطه وخاماته وأشكاله · scenes خلفيات بوستاته.
ملف نصّي فيه ما يشبه مفتاحاً أو قيمة سرّ من البيئة لا يدخل، ويُذكر اسمه."""
import argparse, hashlib, io, json, os, re, sys, tempfile, urllib.parse, urllib.request, zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

R = Path(__file__).resolve().parent
STATE, LOCAL, FOLDER, REGISTER = R / 'studio-state', R / '.studio-local', 'نسخ احتياطية', 'backups.json'
TEXT = {'.json', '.jsonl', '.md', '.txt', '.srt', '.py', '.sh', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.html', '.css', '.c', '.svg', '.csv', '.tsv', '.lock'}
DEPTH, BIG = 4, 1_000_000                       # مجلد عمل آخر: عمق الملف وحجمه. ما يتجاوزهما يُسمّى ولا يسقط بصمت
PICS = {'.png', '.jpg', '.jpeg', '.webp', '.svg'}
TOYS = {'studio-demo', 'studio-test'}
SECRET = re.compile(r'(?i)(Bearer\s+[A-Za-z0-9._-]{12,}|private[_ -]?key\s*[:=]\s*\S{8,}|api[_ -]?key["\']?\s*[:=]\s*["\']?[A-Za-z0-9_-]{12,}|'
                    r'(?:access|refresh)[_ -]?token["\']?\s*[:=]\s*["\']?[A-Za-z0-9._/-]{12,}|-----BEGIN |https?://\S+\?\S*(?:signature|token|auth|key)=\S{8,})')

KINDS = [('مفتاح age', re.compile(r'(?i)AGE-SECRET-KEY-(?:PQ-)?1[0-9A-Z]{20,}')),
         ('رمز JWT', re.compile(r'\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}')),
         ('كوكي', re.compile(r'(?i)\b(?:set-)?cookie["\']?\s*[:=]\s*["\']?[\w.-]{1,80}=[^\s;"\'<>{}$]{8,}')),
         ('كوكيز محفوظة', re.compile(r'"cookies"\s*:\s*\[\s*\{|"httpOnly"\s*:\s*(?:true|false)|^\S+\t(?:TRUE|FALSE)\t/\S*\t(?:TRUE|FALSE)\t\d+\t\S+\t\S+', re.M)),
         ('حالة متصفّح محفوظة', re.compile(r'"localStorage"\s*:\s*\[\s*\{')),
         ('مفتاح خدمة معروفة', re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-[\w-]{20,}|sk_[A-Za-z0-9_]{24,}|AIza[\w-]{35}|ya29\.[\w-]{20,}|1//0[\w-]{20,}|GOCSPX-[\w-]{20,}|(?:AKIA|ASIA)[A-Z0-9]{16}|xox[abprs]-[\w-]{10,})')),
         ('كلمة سرّ دخول', re.compile(r'\bACCESS_[A-Z0-9_]+_PASS["\']?\s*[:=]\s*["\']?[^\s"\'<>{}]{4,}')),
         ('كلمة سرّ داخل رابط', re.compile(r'https?://[^/\s:@"\'<>{}$]+:[^/\s:@"\'<>{}$]{4,}@'))]
RISKY = re.compile(r'(?i)(?:^|/)(?:storage[_-]?state[^/]*\.json|cookies?(?:[._-][^/]*)?\.(?:json|txt|sqlite)|[^/]+\.(?:age|pem|p12|pfx|key)|\.env(?:\.(?!example|sample)[^/]+)?|\.auth/.+|id_(?:rsa|ed25519|ecdsa))$')
PASSWORD = re.compile(r'(?i)(?:كلم[ةه]\s*(?:ال)?(?:سر|مرور)|باسوورد|باسورد|رمز\s*الدخول|\bpass(?:word|code)?|\bpwd)\b[^\S\n]*(?:هي|هو|is)?\s*[:=«"\'\-]*\s*(?=[^\s]*[0-9!@#$%^&*])[!-~]{4,}')


def says_password(text):
    """كلام منقول كُتبت فيه كلمة سرّ سهواً. للكلام وحده: الوثائق تذكر العبارة كثيراً بلا قيمة."""
    return bool(PASSWORD.search(text))


def hidden(env=os.environ):
    """قيم الأسرار الموجودة في البيئة، للبحث عنها لا لطباعتها."""
    named = lambda k: re.fullmatch(r'ACCESS_\w+_PASS', k) or re.search(r'(?i)key|secret|token|passw|credential', k) and not re.search(r'(?i)path|file|dir|url|host', k)
    found = [v for k, v in env.items() if named(k) and len(v) >= (6 if k.startswith('ACCESS_') and k.endswith('_PASS') else 8)]
    return list(dict.fromkeys(x for v in found for x in (v, json.dumps(v)[1:-1], json.dumps(v, ensure_ascii=False)[1:-1])))      # وكما تُكتب داخل JSON


def leaks(body, values=()):
    return bool(SECRET.search(body)) or any(p.search(body) for _, p in KINDS) or any(v in body for v in values)


def files(root, keep):
    return sorted(p for p in root.rglob('*') if p.is_file() and not p.is_symlink() and '__pycache__' not in p.parts and (LOCAL / 'vault') not in p.parents and keep(p)) if root.is_dir() else []


def here(p): return p.relative_to(R).as_posix()
def edits(want): return [p for v in sorted((LOCAL / 'projects').glob('*/videos/*/edit')) for p in files(v, want)]


def memory():
    """ذاكرة الاستوديو النصّية: [(الاسم, الملف)]. منها أرشيف state، وهي نفسها ما يتشاركه العمّال (together.py)."""
    state = [p for p in files(STATE, lambda p: p.suffix in TEXT) if p.relative_to(STATE).parts[0] not in TOYS and p.name != REGISTER]
    for d in ('studio-overview/lab/out', 'studio-overview/plans', 'voice/tools'): state += files(STATE / d, lambda p: p.suffix in PICS - TEXT | {'.mp4', '.npz'} and p.stat().st_size < 3_000_000)      # نماذج التجارب، ومراجع الشكل المعتمدة، وقياسات نطق الأسماء: لا تُعاد بأمر
    state += [p for p in (LOCAL / 'studio' / 'cycle.json',) if p.is_file()]                                                   # الطابور وكلمة التوقف: كانا خارج النسخة حتى ٢٠٢٦-١٢-٢٤
    return [(here(p), p) for p in state + edits(lambda p: p.suffix in ('.json', '.srt'))]


def parts(also=(), whole=()):
    """{اسم الأرشيف: [(الاسم داخله, الملف)]}"""
    out = {'state': memory(),
           'voice': [(here(p), p) for p in edits(lambda p: p.suffix == '.mp3' and p.parent.name.startswith('take-')) + files(STATE / 'voice', lambda p: p.suffix == '.mp3')],
           'brand': [(here(p), p) for d in sorted((LOCAL / 'projects').glob('*/library')) for p in files(d, lambda p: p.suffix in PICS | {'.ttf', '.otf', '.woff2', '.mp3', '.json', '.srt'} and 'shots' not in p.parts)],
           'goods': [(here(p), p) for p in files(LOCAL / 'products', lambda p: p.suffix in PICS and 'cut' in p.parts)]}
    for name, root in also:
        out[name] = [(name + '/' + p.relative_to(root).as_posix(), p) for p in files(Path(root), lambda p: p.suffix in TEXT and fits(p, root))]
    for name, root in whole:
        out[name] = [(name + '/' + p.relative_to(root).as_posix(), p) for p in files(Path(root), lambda p: True)]
    return {k: v for k, v in out.items() if v}


def fits(p, root): return len(p.relative_to(root).parts) <= DEPTH and p.stat().st_size < BIG


def missed(root):
    """ما بقي خارج نسخة مجلد العمل: نصوص تجاوزت الحدّ بأسمائها، وعدد الباقي بحسب نوعه."""
    big = [p.relative_to(root).as_posix() for p in files(Path(root), lambda p: p.suffix in TEXT and not fits(p, root))]
    kinds = Counter(p.suffix or p.name for p in files(Path(root), lambda p: p.suffix not in TEXT))
    return big, kinds


def put(path, data):
    """ملف مؤقت ثم استبدال: قرص ممتلئ أو قتل في الوسط لا يترك ملفاً نصفه."""
    tmp = path.with_name(f'.{path.name}.{os.getpid()}.tmp'); tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8'); os.replace(tmp, path)


def build(name, rows, folder, values=()):
    """يكتب الأرشيف ويرجّع (مساره، عدد ملفاته، ما تُرك)."""
    skipped, body, f = [], io.BytesIO(), LOCAL / 'equip/swap.json'; paths = [(b.encode(), a.encode()) for a, b in json.loads(f.read_text(encoding='utf-8'))] if f.is_file() else []
    with zipfile.ZipFile(body, 'w') as z:
        for inner, p in rows:
            raw = p.read_bytes()
            if p.suffix in TEXT:
                for real, named in paths: raw = raw.replace(real, named)          # جهاز بُدّلت فيه المسارات عند التجهيز (tools/equip.py): تعود كما هي عند الجميع
            if RISKY.search(inner) or raw.startswith((b'age-encryption.org/', b'-----' + b'BEGIN AGE ')) or b'\0' not in raw[:8192] and leaks(raw.decode('utf-8', 'replace'), values):
                skipped.append(inner); continue
            z.writestr(zipfile.ZipInfo(inner, (2026, 1, 1, 0, 0, 0)), raw, zipfile.ZIP_DEFLATED if p.suffix in TEXT else zipfile.ZIP_STORED)
    raw = body.getvalue(); sha = hashlib.sha256(raw).hexdigest(); folder.mkdir(parents=True, exist_ok=True)
    out = folder / f'studio-{name}-{sha[:12]}.zip'
    if not out.exists() or hashlib.sha256(out.read_bytes()).hexdigest() != sha:       # أرشيف انقطعت كتابته يحمل اسم الكامل: البصمة تحكم لا الاسم
        tmp = out.with_suffix(f'.{os.getpid()}.part'); tmp.write_bytes(raw); os.replace(tmp, out)
    return out, len(rows) - len(skipped), skipped


def unpack(file, into):
    into = Path(into)
    vacant(into)
    return spread(file, into)


def vacant(into):
    if into.exists() and any(into.iterdir()):
        sys.exit('المجلد ليس فارغاً: ' + str(into) + '. اختر مجلداً جديداً، ثم انقل ما تريده بيدك.')


def spread(file, into):
    with zipfile.ZipFile(file) as z:
        for n in z.namelist():
            if n.startswith(('/', '\\')) or '..' in Path(n).parts or ':' in n:
                sys.exit('اسم غير آمن داخل الأرشيف: ' + n)
        into.mkdir(parents=True, exist_ok=True); z.extractall(into); return len(z.namelist())


def from_drive(url, headers=None):
    import drive_upload as d
    return urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'Bearer ' + d.access_token(), **(headers or {})}), timeout=120)


def fetch(names, into, get=from_drive):
    """من Drive نفسه لا من الجهاز: أحدث أرشيف لكل جزء، ببصمته المكتوبة في اسمه."""
    into = Path(into); vacant(into); api = 'https://www.googleapis.com/drive/v3/files'; count = {}; log = []
    for name in names:
        ask = {'q': f"name contains 'studio-{name}' and trashed=false", 'orderBy': 'createdTime desc', 'pageSize': 100, 'fields': 'files(id,name,size,createdTime)'}
        rows = [f for f in json.loads(get(api + '?' + urllib.parse.urlencode(ask)).read())['files'] if re.fullmatch(rf'studio-{re.escape(name)}(@[a-z0-9-]+)?-[0-9a-f]{{12}}\.zip', f['name'])]
        if not rows:
            sys.exit(f'لا نسخة من «{name}» على Drive.')
        newest = {}
        for f in rows: newest.setdefault(f['name'][:-17], f)          # لكل عامل أرشيفه (together.py): أحدث كلٍّ منها، والأحدث فوق الأقدم، فلا يغطّي عامل ما عند الآخر
        for f in sorted(newest.values(), key=lambda f: f['createdTime']): layer(name, f, into, get, api, count, log)
    reg = into / 'studio-state' / REGISTER          # سجل النسخ ليس داخل النسخة: يُكتب هنا بما نزل، وإلا قالت الصحة إنه لا نسخة
    if not reg.exists(): reg.parent.mkdir(parents=True, exist_ok=True); put(reg, log)
    return count


def layer(name, row, into, get, api, count, log):
    """أرشيف واحد: ينزل، وتُطابق بصمته، ويُفكّ فوق ما سبقه."""
    with tempfile.TemporaryDirectory(dir=into.parent if into.parent.is_dir() else None) as t:
        file, sha = Path(t) / row['name'], hashlib.sha256()
        with get(f"{api}/{row['id']}?alt=media") as r, file.open('wb') as w:
            for b in iter(lambda: r.read(1 << 20), b''):
                sha.update(b); w.write(b)
        if sha.hexdigest()[:12] != row['name'][-16:-4]:
            sys.exit('بصمة ما نزل لا تطابق اسمه: ' + row['name'] + '. أعد المحاولة.')
        n = spread(file, into); count[name] = count.get(name, 0) + n
        log.append({'part': name, 'name': row['name'], 'files': n, 'bytes': file.stat().st_size, 'sha256': sha.hexdigest(), 'fileId': row['id'], 'at': row['createdTime'].replace('Z', '+00:00')})
    print(f"{name}: {n} ملفاً من {row['name']} ({row['createdTime'][:16]}) وبصمته مطابقة", flush=True)


def place(src, root=R):
    """ينقل المستعاد إلى مكانه: الغائب يُنسخ، والمتطابق يُترك، والمختلف لا يُمسّ ويُذكر باسمه. لا حذف ولا استبدال."""
    import shutil
    src = Path(src); tops = [d for d in ('studio-state', '.studio-local') if (src / d).is_dir()]
    if not tops: sys.exit(f'ليس مجلد استعادة: {src}')
    new, same, clash = 0, 0, []
    for f in (f for d in tops for f in (src / d).rglob('*') if f.is_file() and not f.is_symlink()):
        to = root / f.relative_to(src)
        if not to.exists(): to.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(f, to); new += 1
        elif to.read_bytes() == f.read_bytes(): same += 1
        else: clash.append(str(f.relative_to(src)))
    print(f'نُقل {new} · متطابق {same} · مختلف تُرك كما هو {len(clash)}'); [print('  مختلف:', c) for c in clash[:20]]
    return new, same, clash


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dry', action='store_true'); ap.add_argument('--also', action='append', default=[]); ap.add_argument('--whole', action='append', default=[]); ap.add_argument('--only'); ap.add_argument('--place', metavar='DIR'); ap.add_argument('--open', nargs=2, metavar=('FILE', 'DIR')); ap.add_argument('--fetch', nargs=2, metavar=('PARTS', 'DIR'))
    a = ap.parse_args()
    if a.open:
        return print('ملفات مفكوكة:', unpack(*a.open))
    if a.place:
        return place(a.place)
    if a.fetch:
        return print('المجموع:', sum(fetch(a.fetch[0].split(','), a.fetch[1]).values()))
    also, whole = ([tuple(x.split('=', 1)) for x in v] for v in (a.also, a.whole)); register = STATE / REGISTER
    log = json.loads(register.read_text(encoding='utf-8')) if register.is_file() else []; done = {r['sha256'] for r in log}; values = hidden(); bad = 0; who = __import__('together').me()
    for name, rows in parts(also, whole).items():
        if a.only and name not in a.only.split(','):
            continue
        out, n, skipped = build(name if name == 'state' or not who else f'{name}@{who}', rows, LOCAL / 'backup', values); sha = hashlib.sha256(out.read_bytes()).hexdigest()
        print(f'{name}: {n} ملفاً · {out.stat().st_size / 1e6:.1f} م.ب · {out.name}' + (f' · تُرك {len(skipped)}' if skipped else ''))
        for s in skipped:
            print('  تُرك (فيه ما يشبه مفتاحاً):', s)
        if name in dict(also):
            big, kinds = missed(dict(also)[name])
            for s in big: print('  تُرك (أكبر أو أعمق من الحدّ):', s)
            if kinds: print('  خارج النسخة لأنه ليس نصّاً:', '، '.join(f'{k} {n}' for k, n in kinds.most_common(8)))
        if a.dry or sha in done:
            print('  ' + ('تجربة بلا رفع' if a.dry else 'مرفوع من قبل')); continue
        import drive_upload as d
        ids = json.loads((STATE / 'drive.json').read_text(encoding='utf-8')); root = os.environ.get('GDRIVE_FOLDER_ID') or ids.get('root')
        if not ids.get('backup'):
            ids['backup'] = d.ensure_folder(d.access_token(), root, FOLDER); put(STATE / 'drive.json', ids)
        r = d.upload(out, ids['backup'], out.name, d.kind(out)); f = r.get('drive') or (r.get('files') or [{}])[0]; ok = bool(r.get('match')); bad += not ok
        print('  ' + ('وصل وبصمته مطابقة' if ok else 'لم يُثبَت وصوله') + ' · ' + str(f.get('id')))
        if ok:
            log.append({'part': name, 'name': out.name, 'files': n, 'bytes': out.stat().st_size, 'sha256': sha, 'fileId': f.get('id'), 'at': datetime.now(timezone.utc).isoformat(timespec='seconds')})
            put(register, log)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    main()
