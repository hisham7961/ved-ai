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
    python3 publish_board.py --installed   # بعد أن ينسخ المالك القالب الجديد إلى مشروعه
    python3 publish_board.py --fewer       # لوحة صورها أقل من السابقة بالخُمس، والنقص مقصود
    python3 publish_board.py --installed --code   # ونسخ معه ملف Code الجديد: يتّسع التقرير لما يقبله
"""
import contextlib, datetime, hashlib, io, json, pathlib, re, subprocess, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).parent
REPORTS = '1uqxH-MrilD9EpfrB5lIBYbj72ekgNLcI'   # مجلد التقارير الخاص بالمالك
NAME = re.compile(r'^studio-[0-9]{8}-[0-9a-f]{8}\.json$')
TEMPLATE = re.compile(r'^template-[0-9a-f]{12}\.html$')
EXPORT = ROOT / '.studio-local/projects/studio-overview/videos/dashboard/export'
DEPLOYED = ROOT / 'google-app' / 'deployed.json'
PUBLISHED = ROOT / 'studio-state/studio-overview/published.json'
DICTS = ('roles', 'stat', 'mode', 'stage')


def before():
    """كم صورة مصغّرة كانت في آخر لوحة وصلت إلى المالك."""
    try: return int(json.loads(PUBLISHED.read_text(encoding='utf-8')).get('seen') or 0)
    except (OSError, ValueError, TypeError): return 0


def pictures(d): return sum(bool(x.get('thumb')) for p in d['projects'] for x in (*p.get('videos', []), *p.get('pictures', [])))


def poorer(d):
    """جهاز بلا أصول الصور ولا لقطاتها يبني لوحة سليمة الشكل وفارغة الصور: لا تحلّ محلّ لوحة كاملة عند المالك."""
    seen, was = pictures(d), before()
    return f'{seen} صورة في هذه اللوحة، وفي التي عند المالك {was}: لقطات الأعمال ليست على هذا الجهاز. زامن الذاكرة أولاً: together.py sync. وإن كان النقص مقصوداً: --fewer' if seen < was * .8 else ''


def told(**row):
    """حال آخر رفع في الذاكرة: تقوله صفحة الصحة، فلا يمرّ فشل ولا تأخر صامتاً. وعدد صوره (seen) يبقى حتى الرفع الذي يليه."""
    try:
        import board
        board.write(PUBLISHED, dict({'seen': n} if (n := before()) else {}, at=board.now().isoformat(), **row))
    except (OSError, ValueError) as e: print('  لم تُكتب حال الرفع:', e)


def fail(msg):
    told(ok=False, why=msg.splitlines()[0][:200])
    print('\n✗ فشل تحديث اللوحة: ' + msg)
    print('  الرابط الدائم سيظل يعرض التقرير السابق بلا أي إشارة إلى ذلك.')
    return 1


def viewer_dicts():
    """ما يعرفه القالبان معاً: الذي في المستودع، والذي ركّبه المالك خلف الرابط الدائم.

    القالب المركّب نسخة في حساب المالك لا تتغيّر بتعديلنا. دور `publish` أُضيف إلى القالب هنا
    ٢٠٢٦-١٢-٢٢ وحدثٌ واحد به كان سيترك رابط المالك صفحة بيضاء، مع أن الفحص على ملفنا سليم.
    """
    here = template_dicts()
    if not DEPLOYED.is_file():
        return here
    there = json.loads(DEPLOYED.read_text(encoding='utf-8'))
    return {k: here[k] & set(there[k]) for k in DICTS}


def limit():
    """أكبر تقرير يقبله العارض المركّب عند المالك، لا الذي في المستودع."""
    return json.loads(DEPLOYED.read_text(encoding='utf-8')).get('limit', 5_000_000) if DEPLOYED.is_file() else 5_000_000


def installed(code=False):
    """المالك نسخ القالب الحالي إلى مشروعه: من الآن يُقبل كل ما يعرفه. code: ونسخ معه ملف Code بسعته."""
    row = json.loads(DEPLOYED.read_text(encoding='utf-8')) if DEPLOYED.is_file() else {}
    if code:
        row['drive'] = True          # ملف Code الجديد يقرأ الشكل من المجلد نفسه: لا نسخ يدوي بعد اليوم
        row['limit'] = int(re.search(r'getSize\(\)>(\d+)', (ROOT / 'google-app' / 'Code.gs').read_text(encoding='utf-8')).group(1))
    html = (ROOT / 'google-app' / 'Dashboard.html').read_text(encoding='utf-8')
    row.update(since=str(datetime.date.today()), sha256=hashlib.sha256(html.encode()).hexdigest(),
               **{k: sorted(v) for k, v in template_dicts().items()})
    DEPLOYED.write_text(json.dumps(row, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('✓ سُجّل القالب المركّب:', row['since'])
    return 0


def template_dicts():
    """قواميس العارض كما هي في Dashboard.html نفسه، لا نسخة منها.

    العطب الذي أوقف اللوحة في ٢٠٢٦-١٢-٢٠: دور `script` أُضيف إلى team.py
    ولم يُضف إلى قاموس القالب، فرمى العارض Error() وظهرت صفحة بيضاء بلا
    أي رسالة. الفحص هنا يقرأ القوالب من الملف ليبقى الطرفان متطابقين.
    """
    html = (ROOT / 'google-app' / 'Dashboard.html').read_text(encoding='utf-8')
    out = {}
    for name in DICTS:
        m = re.search(r'\bconst ' + name + r'=\{([^}]*)\}', html)
        if not m:
            raise ValueError('لم يُقرأ قاموس ' + name + ' من Dashboard.html')
        out[name] = set(re.findall(r'([A-Za-z_][A-Za-z0-9_]*)\s*:', m.group(1)))
    return out


def check_vocab(d):
    """يرفض أي قيمة لا يعرفها العارض، قبل الرفع لا بعده."""
    v = viewer_dicts()
    bad = []
    for p in d['projects']:
        for e in p.get('events', []):
            for field, allowed in (('role', v['roles']), ('mode', v['mode']),
                                   ('status', v['stat'])):
                if e.get(field) not in allowed:
                    bad.append(f"{p.get('id')}/حدث {e.get('id')}: {field}={e.get(field)!r}")
        for x in p.get('videos', []):
            if x.get('stage') not in v['stage']:
                bad.append(f"{p.get('id')}/فيديو {x.get('id')}: stage={x.get('stage')!r}")
        for c in p.get('competitors', []):
            if c.get('role') not in v['roles']:
                bad.append(f"{p.get('id')}/منافس {c.get('id')}: role={c.get('role')!r}")
    return bad


def look():
    """الشكل الجديد إلى المجلد نفسه، فيظهر على الرابط الدائم بلا نسخ يدوي. لا يُرفع قبل أن يركّب المالك ملف Code الذي يقرؤه.
    والرابط يفتح أحدث شكل في المجلد مهما كان رافعه: إن سبقه شكل من كود آخر أُعيد شكل الفرع الأساسي إلى الأول."""
    row = json.loads(DEPLOYED.read_text(encoding='utf-8')) if DEPLOYED.is_file() else {}
    page = ROOT / 'google-app' / 'Dashboard.html'; sha = hashlib.sha256(page.read_bytes()).hexdigest(); name = f'template-{sha[:12]}.html'; new = row.get('sha256') != sha
    if not row.get('drive'):
        return None
    try:
        if new and not hang(page, name): return 'رفع الشكل الجديد لم يتأكّد'
        if (newest() or {}).get('name') != name:
            if new or official(): front(page, name); print('✓ الرابط على شكل هذه النسخة، وكان عليه شكل آخر')
            else: print('تنبيه: الشكل الظاهر على الرابط من كود آخر، والكود هنا ليس آخر المنشور على GitHub. خذ آخره ثم انشر.')
    except (OSError, ValueError, SystemExit) as e:
        return f'الشكل في مجلد التقارير: {e}'
    if new:
        with contextlib.redirect_stdout(io.StringIO()): installed(True)
        print('✓ الشكل الجديد في المجلد، والرابط نفسه يأخذه عند أول فتح')
    return None


def hang(page, name):
    up = subprocess.run(['python3', 'drive_upload.py', str(page), '--parent', REPORTS, '--name', name, '--mime', 'text/html'], capture_output=True, text=True, cwd=ROOT)
    if up.returncode: raise ValueError((up.stderr or up.stdout)[-200:])
    return json.loads(up.stdout).get('match') is True


def uploader():
    import importlib.util
    s = importlib.util.spec_from_file_location('du', ROOT / 'drive_upload.py'); du = importlib.util.module_from_spec(s); s.loader.exec_module(du)
    return du


def fetch(url, token, data=None):
    req = urllib.request.Request(url, data, {'Authorization': 'Bearer ' + token, **({'Content-Type': 'application/json'} if data else {})}, method='PATCH' if data else 'GET')
    with urllib.request.urlopen(req, timeout=300) as r: return r.read()


def newest():
    """أحدث شكل في المجلد: هو ما يفتحه الرابط الدائم."""
    du = uploader(); q = urllib.parse.quote(f"'{REPORTS}' in parents and trashed=false and name contains 'template-'")
    rows = json.loads(fetch(f'{du.META_URL}?q={q}&orderBy=modifiedTime%20desc&pageSize=20&fields=files(id,name)', du.access_token())).get('files', [])
    return next((f for f in rows if TEMPLATE.match(f['name'])), None)


def official():
    """هل الشكل هنا هو شكل الفرع الأساسي على GitHub؟ نسخة كود متأخرة لا تُرجع الرابط إلى شكل أقدم. وما لا يُعرف: لا."""
    git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, cwd=ROOT, timeout=60)
    try:
        if git('fetch', '-q', 'origin', 'HEAD').returncode: return False
        there = git('rev-parse', 'FETCH_HEAD:google-app/Dashboard.html').stdout.strip()
        return bool(there) and there == git('hash-object', 'google-app/Dashboard.html').stdout.strip()
    except (OSError, subprocess.TimeoutExpired): return False


def front(page, name):
    """الشكل نفسه في المجلد من قبل، ووراء غيره: يُجعل الأحدث بتاريخ الآن، بلا نسخة ثانية. وإن غاب يُرفع."""
    du = uploader(); token = du.access_token(); row = next(iter(du.find_existing(token, REPORTS, name)), None)
    if not row:
        if not hang(page, name): raise ValueError('رفع الشكل لم يتأكّد')
    else: fetch(f"{du.META_URL}/{row['id']}?fields=id", token, json.dumps({'modifiedTime': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}).encode())


def reader():
    """هل يفكّ الشكل الظاهر على الرابط التقرير المضغوط؟ يُقرأ ولا يُفترض أنه شكلنا: ما لا يفكّه يصله التقرير كما هو."""
    top = newest(); page = (ROOT / 'google-app' / 'Dashboard.html').read_bytes()
    if top and top['name'] != f'template-{hashlib.sha256(page).hexdigest()[:12]}.html':
        du = uploader(); page = fetch(f"{du.META_URL}/{top['id']}?alt=media", du.access_token())
    return bool(top) and b'function unpack(' in page


def parcel(src, d):
    """ما يُرفع: التقرير مضغوط النصّ واللقطات بدقّتها، باسم بصمته، بعد أن يُفكّ ويطابق أصله حرفاً حرفاً. الأصل باقٍ في `export`، والمضغوط آخر واحد فقط."""
    import board_media
    raw = board_media.line(board_media.pack(d)).encode()
    if board_media.unpack(json.loads(raw)) != d: raise ValueError('التقرير المضغوط لا يعود إلى أصله')
    box = EXPORT / 'sent'; box.mkdir(parents=True, exist_ok=True)
    for old in box.glob('studio-*.json'): old.unlink()
    out = box / f'{src.name[:15]}-{hashlib.sha256(raw).hexdigest()[:8]}.json'; out.write_bytes(raw)
    return out


def build():
    """يبني اللوحة ولا يرضى بعمل بلا لقطته: ما ضاق عنه الوقت يُكمَّل ثم تُبنى ثانية."""
    r = subprocess.run(['python3', 'board.py', 'build'], capture_output=True, text=True, cwd=ROOT)
    if r.returncode == 0 and 'بلا لقطة' in r.stdout:
        subprocess.run(['python3', 'board_media.py', '--seconds', '90'], capture_output=True, text=True, cwd=ROOT)
        r = subprocess.run(['python3', 'board.py', 'build'], capture_output=True, text=True, cwd=ROOT)
        if 'بلا لقطة' in r.stdout: print('تنبيه: ' + next(l for l in r.stdout.splitlines() if 'بلا لقطة' in l))
    return r


def fresh():
    """سكربتات قبل البناء، بلا كلود: يُعاد الرفع المتعثّر من ملفه، وتُقرأ أعداد كلود الجديدة، ويُطابَق ما على Drive مرة في اليوم. وتعذّر أيّها يُذكر ولا يوقف اللوحة."""
    try: old = (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(json.loads((ROOT / 'studio-state/studio-overview/drive-check.json').read_text(encoding='utf-8'))['at'])).total_seconds() > 72000
    except (OSError, ValueError, KeyError): old = True
    for cmd in (['deliver.py', '--retry'], ['tools/claude_use.py'], ['tools/codex_use.py'], *([['deliver.py', '--verify']] if old else [])):
        try: r = subprocess.run(['python3', *cmd], capture_output=True, text=True, cwd=ROOT, timeout=900)
        except subprocess.TimeoutExpired: print('تنبيه: طال ولم يكتمل:', *cmd); continue
        if r.returncode: print('تنبيه:', *cmd, '·', (r.stdout.strip() or r.stderr.strip())[-300:])


def main(dry=False):
    """عامل واحد يرفع اللوحة في كل لحظة، بعد أن يقرأ ما فعله غيره: لا تسبق لوحة قديمة لوحة أحدث منها."""
    import together
    if dry: return ship(dry)
    try:
        with together.holding('board', 'رفع اللوحة'): return ship()
    except ValueError as e: return fail(str(e))


def ship(dry=False):
    if not dry: fresh()
    r = build()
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
    vids = [v for p in d['projects'] for v in p.get('videos', [])]
    linked = [v for v in vids if v.get('drive')]
    print(f'التقرير: {src.name} · at {d.get("at")} · '
          f'{len(vids)} فيديو · {len(linked)} برابط Drive')
    if not linked:
        return fail('لا رابط Drive في أي فيديو — راجع الإيصالات')

    if (why := poorer(d)) and '--fewer' not in sys.argv:
        return fail(why)

    why = None if dry else look()          # الشكل قبل البيانات: تقرير فيه قيم جديدة لا يسبق القالب الذي يعرفها
    if why:
        return fail(why)
    bad = check_vocab(d)
    if bad:
        return fail('قيم لا يعرفها القالب المركّب خلف الرابط الدائم — ستظهر صفحة بيضاء:\n  · '
                    + '\n  · '.join(bad[:12])
                    + (f'\n  (و{len(bad) - 12} غيرها)' if len(bad) > 12 else ''))
    import backup
    if backup.leaks(src.read_text(encoding='utf-8'), backup.hidden()):
        return fail('في التقرير ما يشبه سرّاً. لم يُرفع. افحصه: python3 tools/vault.py scan ' + str(src))
    plain = src.stat().st_size
    try:
        if dry or reader(): src = parcel(src, d)
    except (OSError, ValueError, KeyError, SystemExit) as e:
        return fail(f'تجهيز ملف الرفع: {e}')
    size = src.stat().st_size
    if not 2 <= size <= limit():
        return fail(f'الحجم {size} خارج ما يقبله العارض')
    print(f'الحجم {size / 1e6:.1f} من {limit() / 1e6:.0f} م.ب' + (f' (قبل الضغط {plain / 1e6:.1f})' if size != plain else ''))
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
    du = uploader(); back = fetch(f'{du.META_URL}/{fid}?alt=media', du.access_token())
    if hashlib.sha256(back).hexdigest() != hashlib.sha256(src.read_bytes()).hexdigest():
        return fail('الملف على Drive لا يطابق المبنيّ محلياً')
    told(ok=True, name=src.name, data=d.get('at'), seen=pictures(d))
    print(f'✓ اللوحة محدَّثة · {src.name} · {fid}')
    print(f'  الوقت الذي يظهر للمالك: {d.get("at")}')
    # اللوحة لا تتوقّف على صورة، لكن الناقص يُذكر باسمه في آخر كل دورة (المالك ٢٠٢٦-١٢-٢٣)
    import badges
    for n in badges.missing(ROOT / 'studio-state'):
        print('⚠ بلا شارتي المتجرين:', n)
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(installed('--code' in sys.argv) if '--installed' in sys.argv else main('--dry' in sys.argv))
