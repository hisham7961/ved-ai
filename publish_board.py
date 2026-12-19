#!/usr/bin/env python3
"""يبني تقرير اللوحة ويرفعه إلى مجلد التقارير، ويتحقّق منه بعد الرفع.

**خطوة ختامية لكل دورة.** الرابط الدائم يعرض **أحدث ملف مُعدَّل** في المجلد
يطابق `^studio-[0-9]{8}-[0-9a-f]{8}\\.json$` — ولا يرجع إلى أقدم منه إن كان
الأحدث معطوباً، بل يعرض خطأً. فإن لم يُرفع تقرير جديد بقي الرابط على رقم قديم
بلا أي إشارة. حدث ذلك ٢٠٢٦-١٢-١٩: ظلّ الرابط على `at` الساعة ١٠:٤٢ صباحاً
أربع عشرة ساعة ونصفاً، بينما سُلّمت ستة فيديوهات بنسختيها.

يفشل بصوت عالٍ: أي خطوة تتعثّر تُطبع وتُرجع رمز خروج غير صفري، فلا تمرّ دورة
ظانّةً أن اللوحة تحدّثت.

    python3 publish_board.py [--dry]
"""
import hashlib, json, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).parent
REPORTS = '1uqxH-MrilD9EpfrB5lIBYbj72ekgNLcI'   # مجلد التقارير الخاص بالمالك
NAME = re.compile(r'^studio-[0-9]{8}-[0-9a-f]{8}\.json$')
EXPORT = ROOT / '.studio-local/projects/studio-overview/videos/dashboard/export'


def fail(msg):
    print('\n✗ فشل تحديث اللوحة: ' + msg)
    print('  الرابط الدائم سيظل يعرض التقرير السابق بلا أي إشارة إلى ذلك.')
    return 1


def main(dry=False):
    r = subprocess.run(['python3', 'board.py', 'build'], capture_output=True,
                       text=True, cwd=ROOT)
    if r.returncode:
        return fail('board.py build: ' + (r.stderr or r.stdout)[-300:])
    files = sorted(EXPORT.glob('studio-*.json'), key=lambda p: p.stat().st_mtime)
    if not files:
        return fail('لا تقرير مبنيّ في ' + str(EXPORT))
    src = files[-1]
    if not NAME.match(src.name):
        return fail(f'اسم لا يقبله العارض: {src.name}')

    # نفس شروط Code.gs، تُفحص هنا قبل الرفع لا بعده
    try:
        d = json.loads(src.read_text(encoding='utf-8'))
    except Exception as e:
        return fail(f'JSON غير صالح: {e}')
    if d.get('schema') != 2 or d.get('demo') is not False:
        return fail('schema ليس ٢ أو demo ليس false — العارض سيرفضه')
    if not isinstance(d.get('projects'), list) or len(d['projects']) > 500:
        return fail('projects ليست قائمة أو تتجاوز ٥٠٠')
    size = src.stat().st_size
    if not 2 <= size <= 5_000_000:
        return fail(f'الحجم {size} خارج ما يقبله العارض')
    vids = [v for p in d['projects'] for v in p.get('videos', [])]
    linked = [v for v in vids if v.get('drive')]
    print(f'التقرير: {src.name} · at {d.get("at")} · '
          f'{len(vids)} فيديو · {len(linked)} برابط Drive')
    if not linked:
        return fail('لا رابط Drive في أي فيديو — راجع الإيصالات')
    if dry:
        print('(تجربة) لم يُرفع.'); return 0

    up = subprocess.run(['python3', 'drive_upload.py', str(src), '--parent', REPORTS,
                         '--name', src.name, '--mime', 'application/json'],
                        capture_output=True, text=True, cwd=ROOT)
    if up.returncode:
        return fail('الرفع: ' + (up.stderr or up.stdout)[-300:])
    # شكل ردّ الرافع: {skipped, localSha256, size, drive:{id,name,...}, match}
    # قُرئ أولاً `file` ثم `files` فسقط مرّتين — الصواب `drive`، وقُرئ من
    # الردّ نفسه لا من التخمين.
    try:
        out = json.loads(up.stdout)
    except Exception:
        return fail('رد الرفع ليس JSON: ' + up.stdout[-200:])
    row = out.get('drive') or out.get('file') or (out.get('files') or [{}])[0]
    fid = row.get('id') or row.get('fileId')
    if not fid:
        return fail('رد الرفع بلا معرّف ملف: ' + json.dumps(out, ensure_ascii=False)[:200])
    if out.get('match') is False:
        return fail('بصمة Drive لا تطابق المحلي حسب الرافع نفسه')
    if out.get('skipped'):
        print(f'  (موجود سلفاً بالبصمة نفسها: {out.get("reason")})')

    # القراءة بعد الرفع: لا يُعلَن النجاح بغير مطابقة بصمة كاملة
    import importlib.util
    s = importlib.util.spec_from_file_location('du', ROOT / 'drive_upload.py')
    du = importlib.util.module_from_spec(s); s.loader.exec_module(du)
    req = urllib.request.Request(
        f'https://www.googleapis.com/drive/v3/files/{fid}?alt=media',
        headers={'Authorization': 'Bearer ' + du.access_token()})
    with urllib.request.urlopen(req, timeout=300) as resp:
        back = resp.read()
    if hashlib.sha256(back).hexdigest() != hashlib.sha256(src.read_bytes()).hexdigest():
        return fail('الملف على Drive لا يطابق المبنيّ محلياً')
    print(f'✓ اللوحة محدَّثة · {src.name} · {fid}')
    print(f'  الوقت الذي يظهر للمالك: {d.get("at")}')
    return 0


if __name__ == '__main__':
    sys.exit(main('--dry' in sys.argv))
