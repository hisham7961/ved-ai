"""نسخة احتياطية خاصة على Drive: ما لا يعيده GitHub لو ضاع الجهاز المؤقّت.

    python3 backup.py                       يبني الأرشيفات ويرفع ما تغيّر منها وحده
    python3 backup.py --dry                 يبنيها ويعرض أحجامها بلا رفع
    python3 backup.py --also work=DIR       ومعها ملفات نصّية من مجلد عمل آخر
    python3 backup.py --whole assets=DIR    ومجلد انتُقيت ملفاته بيدنا: خطوط وخامات وأشكال، يدخل كله
    python3 backup.py --open FILE.zip DIR   يفكّ نسخة في مجلد جديد فارغ، ولا يمسّ الحالي

أربعة أرشيفات، كل واحد يُبنى من محتواه فقط: المحتوى نفسه يعطي البصمة نفسها، فلا يُرفع مرتين.
state ذاكرة المشاريع والحزم ونصوص الأفلام · voice الأصوات المدفوعة · brand الشعارات · goods عبوات المنتجات المفرّغة.
ملف نصّي فيه ما يشبه مفتاحاً أو قيمة سرّ من البيئة لا يدخل، ويُذكر اسمه."""
import argparse, hashlib, io, json, os, re, sys, zipfile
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


def hidden(env=os.environ):
    """قيم الأسرار الموجودة في البيئة، للبحث عنها لا لطباعتها."""
    return [v for k, v in env.items() if len(v) >= 8 and re.search(r'(?i)key|secret|token|passw|credential', k) and not re.search(r'(?i)path|file|dir|url|host', k)]


def leaks(body, values=()):
    return bool(SECRET.search(body)) or any(v in body for v in values)


def files(root, keep):
    return sorted(p for p in root.rglob('*') if p.is_file() and not p.is_symlink() and '__pycache__' not in p.parts and keep(p)) if root.is_dir() else []


def parts(also=(), whole=()):
    """{اسم الأرشيف: [(الاسم داخله, الملف)]}"""
    here = lambda p: p.relative_to(R).as_posix()
    state = [p for p in files(STATE, lambda p: p.suffix in TEXT) if p.relative_to(STATE).parts[0] not in TOYS and p.name != REGISTER]
    edits = lambda want: [p for v in sorted((LOCAL / 'projects').glob('*/videos/*/edit')) for p in files(v, want)]
    out = {'state': [(here(p), p) for p in state + edits(lambda p: p.suffix in ('.json', '.srt'))],
           'voice': [(here(p), p) for p in edits(lambda p: p.suffix == '.mp3' and p.parent.name.startswith('take-')) + files(STATE / 'voice', lambda p: p.suffix == '.mp3')],
           'brand': [(here(p), p) for d in sorted((LOCAL / 'projects').glob('*/library')) for p in files(d, lambda p: p.suffix in PICS and 'shots' not in p.parts)],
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


def build(name, rows, folder, values=()):
    """يكتب الأرشيف ويرجّع (مساره، عدد ملفاته، ما تُرك)."""
    skipped, body = [], io.BytesIO()
    with zipfile.ZipFile(body, 'w') as z:
        for inner, p in rows:
            raw = p.read_bytes()
            if p.suffix in TEXT and leaks(raw.decode('utf-8', 'replace'), values):
                skipped.append(inner); continue
            z.writestr(zipfile.ZipInfo(inner, (2026, 1, 1, 0, 0, 0)), raw, zipfile.ZIP_DEFLATED if p.suffix in TEXT else zipfile.ZIP_STORED)
    raw = body.getvalue(); sha = hashlib.sha256(raw).hexdigest(); folder.mkdir(parents=True, exist_ok=True)
    out = folder / f'studio-{name}-{sha[:12]}.zip'
    if not out.exists():
        out.write_bytes(raw)
    return out, len(rows) - len(skipped), skipped


def unpack(file, into):
    into = Path(into)
    if into.exists() and any(into.iterdir()):
        sys.exit('المجلد ليس فارغاً: ' + str(into) + '. اختر مجلداً جديداً، ثم انقل ما تريده بيدك.')
    with zipfile.ZipFile(file) as z:
        for n in z.namelist():
            if n.startswith(('/', '\\')) or '..' in Path(n).parts or ':' in n:
                sys.exit('اسم غير آمن داخل الأرشيف: ' + n)
        into.mkdir(parents=True, exist_ok=True); z.extractall(into); return len(z.namelist())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dry', action='store_true'); ap.add_argument('--also', action='append', default=[]); ap.add_argument('--whole', action='append', default=[]); ap.add_argument('--only'); ap.add_argument('--open', nargs=2, metavar=('FILE', 'DIR'))
    a = ap.parse_args()
    if a.open:
        return print('ملفات مفكوكة:', unpack(*a.open))
    also, whole = ([tuple(x.split('=', 1)) for x in v] for v in (a.also, a.whole)); register = STATE / REGISTER
    log = json.loads(register.read_text(encoding='utf-8')) if register.is_file() else []; done = {r['sha256'] for r in log}; values = hidden(); bad = 0
    for name, rows in parts(also, whole).items():
        if a.only and name not in a.only.split(','):
            continue
        out, n, skipped = build(name, rows, LOCAL / 'backup', values); sha = hashlib.sha256(out.read_bytes()).hexdigest()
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
            ids['backup'] = d.ensure_folder(d.access_token(), root, FOLDER); (STATE / 'drive.json').write_text(json.dumps(ids, ensure_ascii=False, indent=1), encoding='utf-8')
        r = d.upload(out, ids['backup'], out.name, d.kind(out)); f = r.get('drive') or (r.get('files') or [{}])[0]; ok = bool(r.get('match')); bad += not ok
        print('  ' + ('وصل وبصمته مطابقة' if ok else 'لم يُثبَت وصوله') + ' · ' + str(f.get('id')))
        if ok:
            log.append({'part': name, 'name': out.name, 'files': n, 'bytes': out.stat().st_size, 'sha256': sha, 'fileId': f.get('id'), 'at': datetime.now(timezone.utc).isoformat(timespec='seconds')})
            register.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding='utf-8')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
