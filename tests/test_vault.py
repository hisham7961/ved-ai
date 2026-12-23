"""المخزن: لا يُفتح إلا لمشروعه وهدفه وفي وقته، ولا يظهر سرّ في أمر ولا ملف ولا رسالة. والماسح يمسك ولا ينطق."""
import contextlib, io, json, os, shutil, subprocess, sys, tempfile, traceback, unittest
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch
import backup, board, cloud, handoff, studio
from tools import meter, vault

VALUE = 'قيمة-مختلقة-للاختبار'
LOGIN = {'cookies': [{'name': 'sid', 'value': VALUE, 'domain': 'example.org'}], 'origins': []}


class Case(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp()).resolve(); self.addCleanup(shutil.rmtree, self.d)
        self.memory = Path(tempfile.mkdtemp(dir='/dev/shm')); self.addCleanup(shutil.rmtree, self.memory, True)
        local = self.d / '.studio-local'
        for where, key, val in ((meter, 'ROOT', self.d), (meter, 'STATE', local), (backup, 'R', self.d), (backup, 'STATE', self.d / 'studio-state'), (backup, 'LOCAL', local), (vault, 'MEMORY', self.memory / 'keys')):
            c = patch.object(where, key, val); c.start(); self.addCleanup(c.stop)
        clean = {k: v for k, v in os.environ.items() if k != 'STUDIO_VAULT_KEY' and not k.startswith('ACCESS_')}
        c = patch.dict(os.environ, clean, clear=True); c.start(); self.addCleanup(c.stop)
        self.file = local / 'vault/demo/site.age'

    def refused(self, fn, *a, says='', hide=(VALUE,), **k):
        """يرفض، ولا قيمة في الرسالة ولا في سلسلة الأخطاء خلفها."""
        with self.assertRaises(ValueError) as c: fn(*a, **k)
        e, seen = c.exception, ''
        self.assertIn(says, str(e))
        while e: seen += repr(e) + repr(vars(e)) + ''.join(traceback.format_exception(e)); e = e.__context__ or e.__cause__
        for v in hide: self.assertNotIn(v, seen)


@unittest.skipUnless(shutil.which('age') and Path('/dev/shm').is_dir(), 'يحتاج age وذاكرة مؤقّتة')
class Store(Case):
    def test_round_trip_and_modes(self):
        self.assertIsNone(vault.load('demo', 'site')); vault.save('demo', 'site', LOGIN)
        got = vault.load('demo', 'site'); self.assertEqual(got, LOGIN); self.assertEqual(json.loads(json.dumps(got)), LOGIN); self.assertNotIn(VALUE, f'{got} {got!r}')
        mode = lambda p: p.stat().st_mode & 0o777
        self.assertEqual([mode(p) for p in (self.file, self.file.parent, self.file.parent.parent, vault.MEMORY, vault.MEMORY / 'demo.key')], [0o600, 0o700, 0o700, 0o700, 0o600])
        self.assertEqual([p.name for p in self.file.parent.iterdir()], ['site.age'])
        self.assertTrue(vault.drop('demo', 'site')); self.assertFalse(vault.drop('demo', 'site')); self.assertIsNone(vault.load('demo', 'site'))

    def test_secret_never_reaches_argv_env_or_disk(self):
        """أداة وسيطة تسجّل كل أمر وبيئته ثم تنفّذه: المفتاح والجلسة لا يظهران في أيّهما."""
        shim, log = self.d / 'bin', self.d / 'seen.log'; shim.mkdir()
        for n in ('age', 'age-keygen'):
            (shim / n).write_text(f'#!/bin/sh\n{{ tr "\\0" "\\n" < /proc/$$/cmdline; /usr/bin/env; }} >> {log}\nexec {shutil.which(n)} "$@"\n'); (shim / n).chmod(0o755)
        given = subprocess.run(['age-keygen'], capture_output=True, text=True).stdout.split()[-1]
        for key in ('', given):
            with patch.dict(os.environ, {'PATH': f'{shim}:{os.environ["PATH"]}', 'STUDIO_VAULT_KEY': key}):
                vault.save('demo', 'site', LOGIN); self.assertEqual(vault.load('demo', 'site'), LOGIN)
        key = (vault.MEMORY / 'demo.key').read_text(); seen = log.read_text()
        self.assertIn('\n-d\n', seen); self.assertIn('\n-y\n', seen)
        for v in (key, given, VALUE):
            self.assertNotIn(v, seen); self.assertFalse([p for p in self.d.rglob('*') if p.is_file() and v.encode() in p.read_bytes()])

    def test_every_broken_byte_is_refused(self):
        vault.save('demo', 'site', LOGIN); whole = self.file.read_bytes(); last = len(whole) - 1
        for at in (0, 30, 60, 100, len(whole) // 2, last):
            self.file.write_bytes(whole[:at] + bytes([whole[at] ^ 1]) + whole[at + 1:]); self.refused(vault.load, 'demo', 'site', says='لا تُفتح')
        for cut in (b'', whole[:-1], whole[:len(whole) // 2], whole + b'x'):
            self.file.write_bytes(cut); self.refused(vault.load, 'demo', 'site')
        self.file.write_bytes(whole); self.assertEqual(vault.load('demo', 'site'), LOGIN)

    def test_moved_to_another_target_or_project(self):
        vault.save('demo', 'site', LOGIN); shutil.copy(self.file, self.file.with_name('app.age')); self.refused(vault.load, 'demo', 'app', says='آخر')
        vault.save('other', 'site', {'a': 1}); shutil.copy(self.file, self.file.parent.parent / 'other/site.age'); self.refused(vault.load, 'other', 'site')     # مفتاح مؤقّت لكل مشروع
        key = (vault.MEMORY / 'demo.key').read_text()
        with patch.dict(os.environ, STUDIO_VAULT_KEY=key): self.refused(vault.load, 'other', 'site', says='آخر')         # وبمفتاح واحد يمنعه الاسم الداخلي

    def test_expiry(self):
        vault.save('demo', 'site', LOGIN, hours=1); real = vault.utc()
        with patch.object(vault, 'utc', lambda: real + timedelta(minutes=59)): self.assertEqual(vault.load('demo', 'site'), LOGIN)
        with patch.object(vault, 'utc', lambda: real + timedelta(minutes=61)):
            self.assertEqual(vault.status('demo', 'site')[0]['session'], 'منتهية'); self.assertIsNone(vault.load('demo', 'site'))
        self.assertFalse(self.file.exists())
        for h in (0, -1, float('nan'), float('inf'), True, '12', vault.LONGEST + 1): self.refused(vault.save, 'demo', 'site', LOGIN, hours=h, says='مدّة')

    def test_key_gone_with_the_machine(self):
        vault.save('demo', 'site', LOGIN); (vault.MEMORY / 'demo.key').unlink(); self.refused(vault.load, 'demo', 'site', says='زال')
        self.assertFalse((vault.MEMORY / 'demo.key').exists()); vault.save('demo', 'site', LOGIN); self.assertEqual(vault.load('demo', 'site'), LOGIN)

    def test_strange_payloads_stay_silent(self):
        vault.save('demo', 'site', LOGIN); public = subprocess.run(['age-keygen', '-y', '-'], input=(vault.MEMORY / 'demo.key').read_bytes(), capture_output=True).stdout.decode().strip()
        for body in (VALUE, '{"x": "' + VALUE, json.dumps({'state': VALUE}), json.dumps([VALUE]), json.dumps({'version': 1, 'project': 'demo', 'target': 'site', 'until': '2099-01-01T00:00:00', 'state': LOGIN})):
            self.file.write_bytes(subprocess.run(['age', '-r', public], input=body.encode(), capture_output=True).stdout); self.refused(vault.load, 'demo', 'site', says='ليس جلسة')
        for state in ({'x': {VALUE}}, {'x': float('nan'), 'y': VALUE}): self.refused(vault.save, 'demo', 'site', state, says='نصّاً')
        self.refused(vault.save, 'demo', 'site', [VALUE]); self.refused(vault.save, 'demo', 'site', {'x': VALUE + 'x' * vault.BIG}, says='أكبر')

    def test_unsafe_places(self):
        for p, t in (('../x', 'site'), ('demo', '../../x'), ('demo', 'A'), ('demo', ''), ('demo', None)):
            for fn in (vault.load, vault.drop, vault.names): self.refused(fn, p, t)
        (meter.STATE / 'vault').mkdir(parents=True); (self.d / 'else').mkdir(); (meter.STATE / 'vault/demo').symlink_to(self.d / 'else')
        for fn, more in ((vault.save, (LOGIN,)), (vault.load, ()), (vault.drop, ())): self.refused(fn, 'demo', 'site', *more, says='رابط رمزي')
        self.assertEqual(list((self.d / 'else').iterdir()), [])
        with patch.object(vault, 'MEMORY', self.d / 'disk'): self.refused(vault.save, 'other', 'site', LOGIN, says='القرص')
        self.assertFalse((self.d / 'disk').exists())
        with patch.dict(os.environ, STUDIO_VAULT_KEY=VALUE): self.refused(vault.save, 'other', 'site', LOGIN, says='STUDIO_VAULT_KEY')
        with patch.dict(os.environ, PATH=str(self.d)): self.refused(vault.save, 'other', 'site', LOGIN, says='غير مثبّتة')

    def test_never_in_any_backup(self):
        """المخزن لا يدخل النسخة الاحتياطية ولا نسخة الاستئناف ولا مسار الرفع."""
        board.init('demo', 'تجربة'); vault.save('demo', 'site', LOGIN); sealed = self.file.read_bytes()
        for got in (backup.parts(), backup.parts(also=[('work', meter.STATE)])):
            self.assertIn('state', got); self.assertEqual([n for rows in got.values() for n, p in rows if 'vault' in n or p.suffix == '.age' or p.read_bytes() == sealed], [])
        self.assertFalse(any(handoff.filesafe(n) for n in ('vault/site.age', 'vault/demo/site.age', 'work/site.age', 'receipts/x/site.age', 'access.json/site.age')))
        packed = handoff.pack('demo'); self.assertFalse([n for n in json.loads(packed.read_text(encoding='utf-8'))['files'] if 'vault' in n or n.endswith('.age')])
        self.assertNotIn(b'age-encryption', packed.read_bytes())
        out = studio.project_dir('demo') / 'videos/reel/export'; out.mkdir(parents=True); shutil.copy(self.file, out / 'site.age'); (out / 'v1.mp4').symlink_to(self.file)
        for n in ('site.age', 'v1.mp4', '../../../../../vault/demo/site.age'):
            with self.assertRaises(ValueError): cloud.describe('demo', 'reel', n)

    def test_status_shows_no_value(self):
        vault.save('demo', 'site', LOGIN); board.write(self.d / 'studio-state/demo/access.json', {'targets': [{'id': 'panel'}]}); names = vault.names('demo', 'site')
        with patch.dict(os.environ, {names['user']: 'اسم-مختلق', names['pass']: VALUE}), patch.object(sys, 'argv', ['vault.py', 'status', 'demo']), contextlib.redirect_stdout(io.StringIO()) as o:
            vault.main(); self.assertEqual([r['target'] for r in vault.status('demo')], ['panel', 'site'])
        said = o.getvalue(); self.assertIn('site: الجلسة صالحة · تنتهي 20', said); self.assertIn(names['pass'] + ': موجود', said); self.assertIn('ACCESS_DEMO_PANEL_PASS: غير موجود', said); self.assertNotIn(VALUE, said); self.assertNotIn('اسم-مختلق', said)
        self.file.write_bytes(b'x'); self.assertEqual(vault.status('demo', 'site')[0]['session'], 'لا تُفتح')


class Names(Case):
    def test_names_never_meet(self):
        self.assertEqual(vault.names('demo', 'site'), {'user': 'ACCESS_DEMO_SITE_USER', 'pass': 'ACCESS_DEMO_SITE_PASS'})
        parts = ['a', 'b', 'c', 'a-b', 'b-c', 'a-b-c', 'c-a', 'user', 'b-user']; every = [n for p in parts for t in parts for n in vault.names(p, t).values()]
        self.assertEqual(len(every), len(set(every)))
        for odd in ('a_b', 'a--b', 'a-'): self.refused(vault.names, odd, 'site', says='شرطة')

    def test_credentials(self):
        n = vault.names('demo', 'site')
        for env in ({}, {n['user']: 'x'}, {n['pass']: VALUE}, {n['user']: ' ', n['pass']: VALUE}):
            with patch.dict(os.environ, env): self.assertIsNone(vault.credentials('demo', 'site'))
        with patch.dict(os.environ, {n['user']: 'اسم', n['pass']: VALUE}):
            pair = vault.credentials('demo', 'site'); user, word = pair
            self.assertEqual((user, word), ('اسم', VALUE)); self.assertNotIn(VALUE, f'{pair} {pair!r} {[pair]} {str(pair)}'); self.assertIn(VALUE, vault.values()); self.assertNotIn('اسم', vault.values())


class Scan(Case):
    """القيم تُركَّب وقت التشغيل، فلا يقف الماسح على اختباره."""
    def bad(self):
        x = 'Ab3' * 14
        return {'مفتاح age': 'AGE-SECRET' + '-KEY-1' + 'Q' * 58, 'رمز JWT': 'ey' + 'J' + x + '.ey' + 'J' + x + '.' + x, 'كوكي': 'Coo' + 'kie: sid=' + x, 'كوكيز محفوظة': '"http' + 'Only": true', 'حالة متصفّح محفوظة': '"local' + 'Storage": [{',
                'مفتاح خدمة معروفة': 'gh' + 'p_' + x, 'كلمة سرّ دخول': 'ACCESS_DEMO_SITE' + '_PASS=' + x, 'كلمة سرّ داخل رابط': 'https://' + 'user:' + x + '@example.org', 'رمز Bearer': 'Bea' + 'rer ' + x, 'مفتاح API': 'api' + '_key: ' + x}

    def test_each_kind_with_its_line_and_no_value(self):
        for kind, body in self.bad().items():
            f = self.d / 'f.md'; f.write_text('سطر\nسطر\n' + body + '\n', encoding='utf-8'); got = vault.scan([f])
            self.assertIn((str(f), 3, kind), got); self.assertNotIn('Ab3', str(got)); self.assertNotIn('QQQ', str(got))
        f.write_text('\n'.join(('الأسماء: ACCESS_DEMO_SITE_PASS وSTUDIO_VAULT_KEY', 'cookie: نص عادي', 'storage_state=auth', 'httpOnly: true', 'https://example.org/a:b?x=1', 'mail@example.org')), encoding='utf-8'); self.assertEqual(vault.scan([f]), [])

    def test_files_by_name_and_env_values(self):
        for n in ('storageState.json', 'storage_state-1.json', 'cookies.txt', '.env', '.env.local', 'a.age', 'k.pem'):
            (self.d / n).write_text('{}'); self.assertEqual([x[1:] for x in vault.scan([self.d / n])], [(0, 'ملف جلسة أو مفتاح')], n)
        for n in ('.env.example', 'cookies.py', 'package.json'): (self.d / n).write_text('{}'); self.assertEqual(vault.scan([self.d / n]), [])
        (self.d / 'hidden.bin').write_text('age-encryption.org/v1\n'); self.assertTrue(vault.scan([self.d / 'hidden.bin']))
        (self.d / 'n.md').write_text('أ\nكلمة ' + VALUE, encoding='utf-8')
        with patch.dict(os.environ, {vault.names('demo', 'site')['pass']: VALUE}): self.assertEqual(vault.scan([self.d / 'n.md']), [(str(self.d / 'n.md'), 2, 'قيمة سرّ من البيئة')])
        self.refused(vault.scan, [self.d / 'nothing'], says='غير موجود')

    def test_git_staged_tracked_history(self):
        g = lambda *a: subprocess.run(['git', '-C', str(self.d), '-c', 'user.name=t', '-c', 'user.email=t@example.org', '-c', 'commit.gpgsign=false', *a], check=True, capture_output=True)
        g('init', '-q'); f = self.d / 'اسم فيه مسافة.md'; bad = self.bad()['مفتاح API']; f.write_text('أ\n' + bad, encoding='utf-8'); g('add', f.name)
        hits = lambda items: [(n.split(' @')[0], line, k) for n, line, k in vault.sweep(items)[0]]; row = (f.name, 2, 'مفتاح API')
        f.write_text('نظيف على القرص', encoding='utf-8'); self.assertEqual(hits(vault.staged()), [row])          # المرحلي لا نسخة القرص
        g('commit', '-qm', 'رسالة\n\n' + bad); self.assertEqual((hits(vault.staged()), hits(vault.tracked())), ([], [row]))
        g('add', f.name); g('commit', '-qm', 'إزالة'); self.assertEqual(hits(vault.tracked()), [])
        old = hits(vault.history()); self.assertIn(row, old); self.assertEqual(len([n for n, _, _ in old if n.startswith('رسالة حفظ')]), 1)
        with patch.object(sys, 'argv', ['vault.py', 'scan', '--history']), contextlib.redirect_stdout(io.StringIO()) as o, self.assertRaises(SystemExit) as e: vault.main()
        self.assertEqual(e.exception.code, 1); self.assertNotIn('Ab3', o.getvalue()); self.assertIn('المكتشف 2', o.getvalue())


if __name__ == '__main__':
    unittest.main()
