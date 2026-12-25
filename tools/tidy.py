"""يوفّر القرص مما له توأم مُثبت أو يُعاد بناؤه، ولا شيء غيره. بلا كلود.

    python3 tools/tidy.py          يعرض
    python3 tools/tidy.py --go     يحذف

ما يُحذف: نسخة احتياطية قديمة على هذا الجهاز لها ملف على Drive بالبصمة نفسها (وتبقى أحدث نسخة من كل جزء)، وصفحة لوحة قديمة ملف بياناتها
موجود بجانبها فتُبنى منه (وتبقى آخر أربع). قاعدة المالك ٢٣ ديسمبر ٢٠٢٦: «حذف الملفات المؤقتة القابلة لإعادة الإنشاء فقط».
"""
import hashlib, os, re, sys
from pathlib import Path

if __name__ == '__main__': sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import meter

KEEP = 4


def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()


def find(stored):
    """[(ملف، سببه)]. stored بصمات ما على Drive."""
    age = lambda p: p.stat().st_mtime; zips = sorted((meter.STATE / 'backup').glob('studio-*.zip'), key=age); last = {}
    for p in zips:
        if m := re.fullmatch(r'studio-(.+)-[0-9a-f]{12}\.zip', p.name): last[m[1]] = p
    pages = sorted((meter.STATE / 'projects/studio-overview/videos/dashboard/export').glob('studio-*.html'), key=age)[:-KEEP]
    return [(p, 'نسخة احتياطية لها توأم على Drive') for p in zips if p in set(zips) - set(last.values()) and re.fullmatch(r'studio-(.+)-[0-9a-f]{12}\.zip', p.name) and sha(p) in stored] + \
           [(p, 'صفحة تُبنى من بياناتها') for p in pages if p.with_suffix('.json').is_file()]


def main(argv):
    import drive_upload
    rows = drive_upload.everything(drive_upload.access_token()); stored = {r.get('sha256Checksum') for r in (rows if isinstance(rows, list) else rows.values())} - {None}
    got = find(stored); size = sum(p.stat().st_size for p, _ in got)
    if '--go' in argv: [p.unlink() for p, _ in got]
    print(f"{'حُذف' if '--go' in argv else 'يُحذف'} {len(got)} ملفاً · {size / 1048576:.0f} م.ب · الفاضي الآن {os.statvfs(meter.STATE).f_bavail * os.statvfs(meter.STATE).f_frsize / 2**30:.1f} غ.ب"); return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try: sys.exit(main(sys.argv[1:]))
    except (ValueError, OSError) as e: sys.exit('توقف: ' + str(e))
