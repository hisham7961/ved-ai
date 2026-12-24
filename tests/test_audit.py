"""ما كشفه اختبار كل أداة لوحدها ٢٠٢٦-١٢-٢٤: كل عيب هنا أُعيد إنتاجه ثم أُصلح."""
import json, os, pathlib, subprocess, sys, tempfile, unittest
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
            r = subprocess.run([sys.executable, 'drive_organise.py', *args], cwd=ROOT, capture_output=True, text=True, env={'PATH': os.environ['PATH'], 'HOME': str(self.root)})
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
        (self.root / 'tools').symlink_to(ROOT / 'tools'); (self.root / 'studio-state/rayhan').mkdir(parents=True); (self.root / 'studio-state/rayhan/board.json').write_text('{}')
        ps = [subprocess.Popen([sys.executable, 'cycle.py', 'add', '--project', 'rayhan', '--task', f'مهمة {i}'], cwd=self.root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for i in range(6)]
        errs = [p.communicate()[1] for p in ps]; got = json.loads(subprocess.run([sys.executable, 'cycle.py', 'show'], cwd=self.root, capture_output=True, text=True).stdout)
        self.assertEqual(len(got['queue']), 6, errs)
        self.assertTrue(got['stopped'])          # طابور جديد يبدأ موقوفاً


if __name__ == '__main__': unittest.main()
