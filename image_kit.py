"""يسلّم بوستاً أو ستوري: يفحص الملف، ويرفعه إلى مجلد مشروعه، ويطابق بصمته، ويقيّده في سجل الصور وحزمة نشره.

    python3 image_kit.py PROJECT TOPIC poster|story|carousel FILE.png --title "…" --products a,b [--lang en] [--slide 3 --of 6] [--dry]

المقاس ٢١٦٠ عرضاً (بوست ٢٧٠٠، وستوري ٣٨٤٠). والشارتان إلزام لمن له تطبيق، ومصدرهما صفحة التركيب HTML بجانب الصورة لا الظنّ.
النسخة رقم جديد دائماً: ما سُلّم لا يُستبدل. ولا ينشر شيئاً."""
import argparse, fcntl, hashlib, json, re, shutil, sys
from pathlib import Path
import badges, board

ROOT = Path(__file__).resolve().parent
SIZE = {'poster': (2160, 2700), 'carousel': (2160, 2700), 'story': (2160, 3840)}


def need(ok, why):
    if not ok: raise SystemExit('توقف: ' + why)


def ready(project, kind, file, last=True):
    """المقاس والشارتان. يرجع هل على الصورة شارتان."""
    from PIL import Image
    need(file.is_file(), f'لا ملف: {file}')
    with Image.open(file) as im: size = im.size
    need(size == SIZE[kind], f'المقاس {size[0]}×{size[1]}، والمطلوب {SIZE[kind][0]}×{SIZE[kind][1]}')
    page = file.with_suffix('.html'); html = page.read_text(encoding='utf-8') if page.is_file() else ''
    peek = sorted(set(re.findall(r'[\w.-]+\.(?:pre|pbg|ptall)\.png', html)))
    need(not peek, f"صفحة التركيب على مشهد معاينة لا نهائي: {'، '.join(peek)}. صيّر النهائي وأعد التركيب")       # شريحة وصلت المراجع هكذا ٢٠٢٦-١٢-٢٤
    pair = 'data-app="APPLE"' in html and 'data-app="PLAY"' in html; app = badges.has_app(project, board.state())
    need(app or 'data-app=' not in html, 'مشروع بلا تطبيق وعلى الصورة شارة متجر')
    need(not app or pair or kind == 'carousel' and not last, 'ناقص شارة App Store أو Google Play في صفحة التركيب')
    return pair


def name_for(rows, project, topic, kind, slide, lang='ar'):
    base = f'{project}-{topic}-{kind}-{lang}' + (f'-{slide:02d}' if slide else ''); used = [int(r['name'].rsplit('-v', 1)[1][:-4]) for r in rows if r['name'].startswith(base + '-v')]
    return f'{base}-v{max(used, default=0) + 1}.png'


def thumb(file, sha):
    """لقطة اللوحة تُصنع عند التسليم: بناء اللوحة وقته محدود، والجديد كان يصل المالك مربعاً ملوّناً (٢٠٢٦-١٢-٢٤)."""
    import board_media
    return board_media.Shelf(60).get('picture', sha, file, board_media.picture)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('project'); p.add_argument('topic'); p.add_argument('kind', choices=SIZE); p.add_argument('file', type=Path)
    p.add_argument('--title', required=True); p.add_argument('--products', default=''); p.add_argument('--slide', type=int, default=0); p.add_argument('--of', type=int, default=0); p.add_argument('--lang', choices=('ar', 'en'), default='ar'); p.add_argument('--folder', default=''); p.add_argument('--dry', action='store_true'); a = p.parse_args(argv)
    need(a.kind != 'carousel' or 0 < a.slide <= a.of, 'الكاروسيل يحتاج --slide و--of')
    pair = ready(a.project, a.kind, a.file, a.slide == a.of); reg = board.state() / 'images.json'; rows = badges.load(reg, []); sha = hashlib.sha256(a.file.read_bytes()).hexdigest()
    need(all(r.get('sha256') != sha for r in rows), 'الملف نفسه مسلَّم من قبل'); name = name_for(rows, a.project, a.topic, a.kind, a.slide, a.lang)
    if a.dry: print('جاهز:', name); return 0
    import drive_upload as D
    t = D.access_token(); home = json.loads((board.state() / 'drive.json').read_text(encoding='utf-8'))[a.project]
    box = D.ensure_folder(t, D.ensure_folder(t, home, 'كاروسيل'), a.topic) if a.kind == 'carousel' else D.ensure_folder(t, home, a.folder or 'بوستات وستوريات')
    q = D.upload(a.file, box, name, D.kind(a.file)); g = q.get('drive') or q['files'][0]; need(q.get('match'), 'البصمة لم تطابق، ولم يُقيَّد شيء')
    row = dict(project=a.project, kind=a.kind, topic=a.topic, title=a.title, lang=a.lang, name=name, fileId=g['id'], sha256=q['localSha256'], match=True, products=[x for x in a.products.split(',') if x], look='realistic-2026-12', badges=pair)
    with open(board.state() / '.images.lock', 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX); rows = badges.load(reg, []); rows.append(row); __import__('backup').put(reg, rows)
    keep = ROOT / '.studio-local/images'; keep.mkdir(parents=True, exist_ok=True); shutil.copy(a.file, keep / name)
    thumb(keep / name, row['sha256'])
    pack = board.state() / a.project / 'posts' / f'{a.topic}-{a.kind}-{a.lang}.json'
    if pack.is_file() and a.slide <= 1:
        d = board.read(pack, {}); d['asset'] = {**(d.get('asset') or {}), 'name': name, 'fileId': g['id'], 'url': f"https://drive.google.com/file/d/{g['id']}/view"}; board.write(pack, d)
    print(f'{name} · {sha[:12]} · {g["id"]}'); return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main())
