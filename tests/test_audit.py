"""ما كشفه اختبار كل أداة لوحدها ٢٠٢٦-١٢-٢٤: كل عيب هنا أُعيد إنتاجه ثم أُصلح."""
import contextlib, io, json, os, pathlib, shutil, subprocess, sys, tempfile, unittest
from unittest import mock
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
import backup, brand_names, check_lang, check_shots, publish
from tools import draft


class Audit(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.root = pathlib.Path(self.t.name); self.addCleanup(self.t.cleanup)

    def test_moving_real_files_needs_a_clear_word(self):
        """--help كان ينقل ملفات حقيقية."""
        for args in ([], ['--help'], ['--carousels'], ['--dry', '--oops']):
            r = subprocess.run([sys.executable, 'drive_organise.py', *args], cwd=ROOT, capture_output=True, text=True, env={'PATH': os.environ['PATH'], 'HOME': str(self.root), 'STUDIO_RUN': 'off'})
            self.assertEqual(r.returncode, 1); self.assertIn('--dry للمعاينة', r.stderr)

    def test_a_name_that_is_not_there_is_not_a_pass(self):
        with mock.patch.object(check_lang, 'ROOT', self.root): self.assertEqual(check_lang.main('rayhan', 'nothing-en'), 2)

    def test_a_film_never_carries_another_brand(self):
        d = self.root / 'studio-state/rayhan'; d.mkdir(parents=True); (d / 'family.json').write_text(json.dumps({'brand': {'ar': 'محل ريحان'}}), encoding='utf-8')
        self.assertEqual(brand_names.brand('rayhan', 'ar', self.root), 'محل ريحان')
        with self.assertRaises(ValueError): brand_names.brand('rayhan', 'en', self.root)
        with self.assertRaises(ValueError): brand_names.brand('other', 'ar', self.root)

    def test_a_cut_archive_is_written_again(self):
        (self.root / 'a.txt').write_text('نصّ'); rows = [('a.txt', self.root / 'a.txt')]
        first = backup.build('state', rows, self.root / 'out'); out = next((self.root / 'out').glob('*.zip')); whole = out.read_bytes()
        out.write_bytes(whole[:40]); backup.build('state', rows, self.root / 'out'); self.assertEqual(out.read_bytes(), whole)

    def test_best_shop_is_a_claim_too(self):
        for s in ('أفضل محل زرع', 'أحسن محل بدمشق', 'المحل الأول في سوريا'): self.assertTrue(publish.promise(s), s)
        self.assertFalse(publish.promise('أفضل وقت للسقي الصبح'))

    def test_captions_never_burn_with_a_font_that_drops_letters(self):
        edit = self.root / 'edit'; edit.mkdir(); (edit / 'a.srt').write_text('1\n00:00:00,000 --> 00:00:01,000\nأول سؤال\n', encoding='utf-8'); (edit / 'v.wav').write_bytes(b'x')
        with self.assertRaisesRegex(ValueError, 'Cairo'): draft.render(self.root, {'voice': 'v.wav', 'captions': 'a.srt', 'font': 'Cairo', 'shots': [{}]}, 'x', False)

    def test_two_commands_do_not_lose_a_task(self):
        for f in ROOT.glob('*.py'): (self.root / f.name).write_bytes(f.read_bytes())
        shutil.copytree(ROOT / 'tools', self.root / 'tools', ignore=shutil.ignore_patterns('__pycache__')); (self.root / 'studio-state/rayhan').mkdir(parents=True); (self.root / 'studio-state/rayhan/board.json').write_text('{}')
        ps = [subprocess.Popen([sys.executable, 'cycle.py', 'add', '--project', 'rayhan', '--task', f'مهمة {i}'], cwd=self.root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for i in range(6)]
        errs = [p.communicate()[1] for p in ps]; got = json.loads(subprocess.run([sys.executable, 'cycle.py', 'show'], cwd=self.root, capture_output=True, text=True).stdout)
        self.assertEqual(len(got['queue']), 6, errs)
        self.assertTrue(got['stopped'])          # طابور جديد يبدأ موقوفاً


    def test_a_restored_folder_goes_home_without_touching_what_is_there(self):
        src, home = self.root / 'src', self.root / 'home'
        for d, name, text in ((src, 'studio-state/rayhan/new.json', '1'), (src, 'studio-state/rayhan/same.json', '2'), (src, 'studio-state/rayhan/both.json', 'قديم'), (src, '.studio-local/studio/cycle.json', '{}'), (home, 'studio-state/rayhan/same.json', '2'), (home, 'studio-state/rayhan/both.json', 'أحدث')):
            f = d / name; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(text, encoding='utf-8')
        with contextlib.redirect_stdout(io.StringIO()): got = backup.place(src, home)
        self.assertEqual(got, (2, 1, ['studio-state/rayhan/both.json'])); self.assertEqual((home / 'studio-state/rayhan/both.json').read_text(encoding='utf-8'), 'أحدث')
        with self.assertRaises(SystemExit): backup.place(self.root / 'nothing', home)

    def test_a_fetched_copy_knows_it_is_a_copy(self):
        """بلا سجل نسخ قالت الصحة في جلسة جديدة إنه لا نسخة."""
        (self.root / 'a.json').write_text('{}'); out, *_ = backup.build('state', [('studio-state/a.json', self.root / 'a.json')], self.root / 'zip'); row = {'id': 'f1', 'name': out.name, 'size': '1', 'createdTime': '2026-12-24T08:00:00Z'}
        get = lambda url: io.BytesIO(out.read_bytes() if 'alt=media' in url else json.dumps({'files': [row]}).encode())
        with contextlib.redirect_stdout(io.StringIO()): backup.fetch(['state'], self.root / 'into', get)
        reg = json.loads((self.root / 'into/studio-state/backups.json').read_text(encoding='utf-8')); self.assertEqual((reg[0]['part'], reg[0]['fileId'], reg[0]['at']), ('state', 'f1', '2026-12-24T08:00:00+00:00'))

    def test_private_memory_is_never_tracked(self):
        got = subprocess.run(['git', 'ls-files', 'studio-state'], cwd=ROOT, capture_output=True, text=True).stdout.split()
        self.assertEqual([f for f in got if not f.startswith(('studio-state/studio-demo/', 'studio-state/studio-test/', 'studio-state/studio-overview/receipts/'))], [])


if __name__ == '__main__': unittest.main()
