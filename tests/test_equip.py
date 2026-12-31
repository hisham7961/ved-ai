"""جهاز جديد يصير مثل الأول (المالك ٢٠٢٦-١٢-٢٧: «اعطيه كل شي كانه انت»). Drive هنا وهمي، والمشاريع خيالية."""
import hashlib, io, json, os, shutil, tempfile, unittest, zipfile
from pathlib import Path
from unittest import mock
import backup, board
from tools import equip as E, meter

OLD, NEW = '2026-12-10T10:00:00.000Z', '2026-12-11T10:00:00.000Z'


class Drive:
    """يقطع أول تنزيل في منتصفه، ويسجّل من أين أُكمل."""
    def __init__(self, box): self.box, self.rows, self.asked, self.cut = box, {}, [], True

    def put(self, part, at, files):
        raw = io.BytesIO()
        with zipfile.ZipFile(raw, 'w') as z:
            for k, v in files.items(): z.writestr(k, v)
        raw = raw.getvalue(); name = f'studio-{part}-{hashlib.sha256(raw).hexdigest()[:12]}.zip'; self.rows[name] = dict(id=f'id{len(self.rows)}', name=name, size=str(len(raw)), createdTime=at, raw=raw); return name

    def get(self, url, headers=None):
        if '?q=' in url: return io.BytesIO(json.dumps(dict(files=[{k: v for k, v in r.items() if k != 'raw'} for r in sorted(self.rows.values(), key=lambda r: r['createdTime'], reverse=True)] + [dict(id='x', name='studio-notes.zip', size='1', createdTime=OLD)])).encode())
        raw = next(r['raw'] for r in self.rows.values() if f"/{r['id']}?" in url); at = int((headers or {}).get('Range', 'bytes=0-')[6:-1]); self.asked.append(at)
        if self.cut and len(raw) > 4000: self.cut = False; return Broken(raw[at:at + 2000])
        return io.BytesIO(raw[at:])


class Broken(io.BytesIO):
    status = 206

    def read(self, n=-1):
        b = super().read(n)
        if not b: raise ConnectionResetError
        return b


class Equip(unittest.TestCase):
    def setUp(self):
        self.t = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, self.t, True); self.r, self.home = self.t / 'code', self.t / 'user'; (self.r / 'studio-state/studio-overview').mkdir(parents=True); self.home.mkdir()
        for p in (mock.patch.object(meter, 'ROOT', self.r), mock.patch.object(meter, 'STATE', self.r / '.studio-local'), mock.patch.object(E, 'R', self.r), mock.patch.object(E, 'SPARE', 0), mock.patch.object(E.time, 'sleep'), mock.patch.object(E, 'tie')): p.start(); self.addCleanup(p.stop)
        self.p = dict(desk=str(self.t / 'old/desk'), repo=str(self.t / 'old/repo'), fonts=str(self.t / 'old/fonts'), map=[['wos/', 'lux/b/'], ['films/', 'repo:.studio-local/projects/']], skip=['state'], probes=[]); self.map(); self.d = Drive(self.t)

    def map(self): (self.r / 'studio-state/studio-overview/places.json').write_text(json.dumps(self.p), encoding='utf-8')
    def go(self, **k): self.said = []; return E.equip(self.d.get, root=self.r, user=self.home, say=self.said.append, **k)

    def test_a_missing_system_font_and_a_stale_lock(self):
        want = self.t / 'closed/dejavu.ttf'; here = self.t / 'has.ttf'; here.write_text('خط النظام'); self.p['system'] = [[str(want), 'system/dejavu.ttf'], [str(here), 'system/has.ttf']]; self.map(); (self.t / 'closed').write_text('ملف لا مجلد: فلا تُصنع فيه وصلة')
        self.d.put('work', NEW, {'work/lux/a.py': f"f = '{want}'\n", 'fonts/system/dejavu.ttf': 'خطّنا', 'work/lux/render.peek.seat0': '', 'work/lux/render.pack.lock': '', 'work/crew/rq.py': 'x', 'work/crew/q/1-a.json': '{}', 'work/crew/done/a.json': '{}'}); self.go(); lux = Path(self.p['desk']) / 'lux'
        self.assertEqual((lux / 'a.py').read_text(), f"f = '{self.home / '.fonts/system/dejavu.ttf'}'\n"); self.assertEqual((self.home / '.fonts/system/dejavu.ttf').read_text(), 'خطّنا'); self.assertEqual(here.read_text(), 'خط النظام')          # الموجود على الجهاز لا يُمسّ
        self.assertEqual([p.name for p in lux.iterdir()], ['a.py'])          # قفل تصيير من جهاز آخر لا ينتقل
        self.assertEqual([p.name for p in (lux.parent / 'crew').iterdir()], ['rq.py']); self.assertNotIn('بلا مكان', ' '.join(self.said))          # ولا طابوره ولا نتائجه: تُصيَّر من جديد وتأخذ دور غيرها

    def test_everything_lands_where_the_tools_look_for_it(self):
        code = f"img = '{self.t}/old/repo/logo.png'\n"
        self.d.put('scenes', OLD, {'scenes/lux/a.py': 'قديم', 'scenes/lux/pic.png': os.urandom(9000)}); self.d.put('scenes', '2026-12-01T10:00:00.000Z', {'scenes/lux/a.py': 'أقدم'})          # من الجزء الواحد أحدث نسخة وحدها
        self.d.put('work', NEW, {'work/lux/a.py': code, 'wos/tour.py': 'x', 'fonts/plex.ttf': 'خط', 'films/rayhan/f.json': '{}', 'odd/thing.bin': '?'}); self.d.put('state', NEW, {'studio-state/rayhan/board.json': '{}'})
        self.go(); desk = Path(self.p['desk'])
        self.assertEqual((desk / 'lux/a.py').read_text(), code); self.assertTrue((desk / 'lux/b/tour.py').is_file())                                                              # الأحدث فوق الأقدم، والمسار القديم وصلة إلى مكانه هنا
        self.assertEqual((self.home / '.fonts/plex.ttf').read_text(), 'خط'); self.assertTrue((self.r / '.studio-local/projects/rayhan/f.json').is_file()); self.assertFalse((self.r / 'studio-state/rayhan').exists())          # الذاكرة من السلسلة المشتركة لا من هنا
        self.assertEqual(self.d.asked[:2], [0, 2000]); self.assertIn('بلا مكان معروف 1: odd/thing.bin', ' '.join(self.said)); self.assertFalse(list(self.r.rglob('*.part')))                                                       # أكمل من حيث انقطع، وما لا يُعرف مكانه يُقال
        n = len(self.d.asked); self.assertEqual(self.go(), []); self.assertEqual(len(self.d.asked), n)                                                                             # وثانية: لا ينزل شيء
        self.assertEqual({r['part'] for r in json.loads((self.r / 'studio-state' / backup.REGISTER).read_text())}, {'scenes', 'work', 'state'})                                     # وتُعرف النسخ الموجودة، فلا يُرفع مرفوع

    def test_a_command_file_can_be_run_again(self):
        self.d.put('work', NEW, {'work/crew/one.sh': '#!/bin/bash\necho ok\n', 'work/crew/note.md': 'ملاحظة'}); self.go(); crew = Path(self.p['desk']) / 'crew'
        self.assertTrue(os.access(crew / 'one.sh', os.X_OK)); self.assertFalse((crew / 'note.md').stat().st_mode & 0o111)          # الأوامر تعمل، والنصوص لا

    def test_what_changed_here_after_the_copy_is_never_overwritten(self):
        self.d.cut = False; self.d.put('scenes', OLD, {'scenes/lux/a.py': 'قديم', 'scenes/lux/same.py': 'هو هو', 'scenes/lux/b.py': 'x'}); self.go(only=['scenes']); f = Path(self.p['desk']) / 'lux/a.py'; f.write_text('عملي الآن'); (self.r / '.studio-local/equip/placed.json').unlink()
        self.go(); self.assertEqual(f.read_text(), 'عملي الآن'); self.assertIn('وُضع 0، ومطابق 2، وعُدّل هنا بعد النسخة فبقي 1', ' '.join(self.said))

    def test_paths_that_cannot_be_linked_are_rewritten_and_the_backup_restores_them(self):
        wall = self.t / 'wall'; wall.write_text('ملف مكان المجلد'); self.p['repo'] = str(wall / 'repo'); self.map(); code = f"R = '{wall}/repo/x'"; self.d.cut = False
        self.d.put('work', OLD, {'work/lux/a.py': code, 'work/lux/p.png': code}); self.go(); desk = Path(self.p['desk'])
        self.assertEqual((desk / 'lux/a.py').read_text(), f"R = '{self.r}/x'"); self.assertEqual((desk / 'lux/p.png').read_text(), code)                                           # النصّ وحده، لا الصورة
        g = E.ground(root=self.r, user=self.home); self.assertEqual(E.seal(desk / 'lux/a.py', g), E.zlib.crc32(code.encode()))
        with mock.patch.object(backup, 'LOCAL', self.r / '.studio-local'), mock.patch.object(backup, 'hidden', lambda: []):
            z, *_ = backup.build('new1', [('new1/lux/a.py', desk / 'lux/a.py')], self.t)
            with zipfile.ZipFile(z) as f: self.assertEqual(f.read('new1/lux/a.py').decode(), code)                                                                                  # يصل إلى Drive بالمسار الذي يفهمه الجميع

    def test_a_hostile_name_and_a_wrong_file_are_refused(self):
        g = E.ground(root=self.r, user=self.home)
        for bad in ('../x', '/etc/x', 'work/../../x', 'C:x', '\\x'):
            with self.assertRaisesRegex(ValueError, 'غير آمن'): E.target(bad, self.p, g)
        self.d.cut = False; name = self.d.put('work', OLD, {'work/a.py': 'x'}); self.d.rows[name]['raw'] = b'z' * int(self.d.rows[name]['size'])
        with self.assertRaisesRegex(ValueError, 'بصمة ما نزل لا تطابق'): self.go()
        self.assertFalse((Path(self.p['desk']) / 'a.py').exists())

    def test_a_full_disk_says_so_before_it_starts(self):
        self.d.put('work', OLD, {'work/a.py': 'x' * 100})
        with mock.patch.object(E.shutil, 'disk_usage', lambda p: mock.Mock(free=10)), self.assertRaisesRegex(ValueError, 'القرص لا يكفي للجزء work'): self.go()
        self.assertEqual(self.d.asked, [])

    def test_the_first_machine_is_left_alone(self):
        desk = Path(self.p['desk']); (desk / 'lux').mkdir(parents=True); (desk / 'lux/a.py').write_text('الأصل'); os.utime(desk / 'lux/a.py', (1, 1)); self.d.put('work', NEW, {'work/lux/a.py': 'نسخة'})
        self.go(); self.assertEqual((desk / 'lux/a.py').read_text(), 'الأصل'); self.assertEqual(self.d.asked, [])

    def test_only_what_was_made_here_is_saved_and_once(self):
        self.d.cut = False; self.d.put('work', OLD, {'work/lux/a.py': 'قديم', 'work/lux/b.py': 'قديم'}); self.go(); desk = Path(self.p['desk']); (desk / 'lux/b.py').write_text('عُدّل'); (desk / 'lux/new.py').write_text('جديد'); (desk / 'old-trial').mkdir(); (desk / 'old-trial/x.py').write_text('تجربة'); (desk / 'lux/env').mkdir(); (desk / 'lux/env/y.py').write_text('حزمة'); (desk / 'crew/q').mkdir(parents=True); (desk / 'crew/q/1-a.json').write_text('{}')
        sent = []

        def run(cmd, **k):
            hold = Path(cmd[-1].split('=', 1)[1]); sent.append(sorted(p.relative_to(hold).as_posix() for p in hold.rglob('*') if p.is_file())); f = self.r / 'studio-state' / backup.REGISTER; f.write_text(json.dumps(json.loads(f.read_text()) + [dict(part=cmd[3], name=f'studio-{cmd[3]}-0123456789ab.zip', at='z')])); return mock.Mock(returncode=0)
        with mock.patch.object(E.subprocess, 'run', run), mock.patch.object(E, 'ground', lambda *a, g=E.ground(root=self.r, user=self.home): g), mock.patch.object(backup, 'LOCAL', self.r / '.studio-local'):
            self.assertEqual(len(E.save(say=lambda *a: 0)), 2); self.assertEqual(E.save(say=lambda *a: 0), [])
        self.assertEqual(sent, [['lux/b.py', 'lux/new.py']]); self.assertFalse(list(desk.glob('bk_*')))

    def test_a_missing_line_or_font_is_seen(self):
        from PIL import Image, ImageDraw
        a = Image.new('RGB', (54, 68), (200, 190, 180)); b = a.copy(); ImageDraw.Draw(b).rectangle((6, 10, 48, 13), fill=(30, 30, 30)); noise = a.copy(); noise.putpixel((3, 3), (120, 120, 120))
        self.assertGreater(E.far(a, b), E.SAME); self.assertLess(E.far(a, noise), E.SAME); self.assertEqual(E.far(a, a), 0)

    def test_an_ability_is_claimed_only_after_real_work(self):
        good = [(k, k, lambda: 'يعمل') for k in ('text', 'image', 'film', 'voice')]
        with mock.patch.object(E, 'basics', lambda g, box: good), mock.patch.object(E, 'ground', lambda p: dict(desk=self.t, repo=self.r, fonts=self.t, swap=[])), mock.patch('builtins.print'):
            can = E.check()['can']; self.assertEqual(can, dict(text=True, image=False, film=False, voice=True, publish=False)); self.assertEqual(E.able('doc'), ''); self.assertIn('لا عمل مسجّلاً', E.able('img'))          # تركيب ناجح بلا عمل يُقاس عليه لا يكفي
            self.p['probes'] = [dict(able=k, name=k, make=None) for k in ('image', 'film', 'publish')]; self.map(); secret = 'k' * 40

            def probe(x, *a):
                if x['able'] == 'publish': raise ValueError('رُفض ' + secret)
                return 'طابق أصله'
            with mock.patch.object(E, 'probe', probe), mock.patch.object(backup, 'hidden', lambda: [secret]), mock.patch.object(backup, 'leaks', lambda text, hide: any(h in text for h in hide)):
                d = E.check(); self.assertEqual(d['can'], dict(text=True, image=True, film=True, voice=True, publish=False)); self.assertNotIn(secret, json.dumps(d)); self.assertEqual((E.able('img'), E.able('film')), ('', ''))
                with mock.patch.object(E, 'basics', lambda g, box: [('voice', 'مفتاح الصوت', mock.Mock(side_effect=OSError('مرفوض')))]): self.assertEqual(E.check(['voice'])['can'], dict(text=True, image=True, film=True, voice=False, publish=False)); self.assertIn('توليد صوت. السبب: مفتاح الصوت (مرفوض)', E.able('film'))


if __name__ == '__main__': unittest.main()
