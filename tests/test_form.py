"""فحص الشكل: التصميم ثابت في فيديوهات العائلة، والمشاهد هي ما يجب أن يتنوّع."""
import contextlib, io, json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check_form as F
import theme as T


class SameVideo(unittest.TestCase):
    def test_translation_and_correction_are_one_video(self):
        for v in ('sale-day', 'sale-day-en', 'sale-day-v2', 'sale-day-v2-en'):
            self.assertEqual(F.base_id(v), 'sale-day', v)

    def test_a_name_ending_in_digits_is_kept(self):
        self.assertEqual(F.base_id('unified-inbox-01'), 'unified-inbox-01')


class Reused(unittest.TestCase):
    prior = [('old', 'remotion', 'stage', ['a', 'b', 'c']), ('last', 'remotion', 'stage', ['d', 'e', 'f'])]

    def test_new_drawings_pass_even_with_the_same_design(self):
        self.assertIsNone(F.reused(['x', 'y', 'z'], self.prior))

    def test_half_is_allowed_and_more_is_not(self):
        self.assertIsNone(F.reused(['a', 'b', 'x', 'y'], self.prior))
        self.assertEqual(F.reused(['a', 'b', 'x'], self.prior), ('old', 2))


class Photo(unittest.TestCase):
    """المشهد الواقعي: القالب هو الشكل، والمُسلَّم قبل القاعدة يُنبَّه ولا يُرفض."""
    LOOK = {'skin': 'one', 'look': {'since': '2026-12-22', 'templates': [{'key': 'glass', 'name': 'الزجاج'}, {'key': 'shelf', 'name': 'الرفّ'}, {'key': 'tip', 'name': 'النصيحة'}, {'key': 'sale', 'name': 'البيع', 'for': ['sale']}]}}

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup); self.root = Path(self.tmp.name)
        for m in (F, T):
            p = mock.patch.object(m, 'ROOT', self.root); p.start(); self.addCleanup(p.stop)
        self.write('studio-state/shop/family.json', self.LOOK); self.write('studio-state/shop/board.json', {'videos': [{'id': 'old'}, {'id': 'new'}]})

    def write(self, path, data):
        f = self.root / path; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')

    def film(self, video, sent=False, **form):
        self.write(f'.studio-local/projects/shop/videos/{video}/edit/creative.json', {'form': {'surface': 'photo', **form}, 'familyPics': {}})
        if sent: self.write(f'studio-state/shop/receipts/{video}/r.json', {'video': video, 'status': 'checksum-verified', 'verifiedAt': '2026-12-23'})

    def check(self, video):
        out = io.StringIO()
        with contextlib.redirect_stdout(out): code = F.main('shop', video)
        return code, out.getvalue()

    def test_a_new_film_needs_its_template_and_evidence(self):
        self.film('new'); code, out = self.check('new'); self.assertEqual(code, 1); self.assertIn('template وevidence', out); self.assertIn('الزجاج', out)
        self.film('new', template='الزجاج', evidence='product'); self.assertEqual(self.check('new')[0], 0)
        self.film('new', template='مخترع', evidence='product'); self.assertEqual(self.check('new')[0], 1)
        self.film('new', template='glass', evidence='product', engine='remotion'); self.assertEqual(self.check('new')[0], 1)

    def test_repetition_is_measured_by_template_not_engine_and_surface(self):
        self.film('old', sent=True, template='glass', evidence='product'); self.film('new', template='shelf', evidence='product')
        self.assertEqual(self.check('new')[0], 0)                      # المحرّك والسطح نفساهما، والقالب آخر
        self.film('new', template='glass', evidence='product'); code, out = self.check('new'); self.assertEqual(code, 1); self.assertIn('متتالياً', out)
        self.film('new', template='glass', evidence='product', templateWhy='جزء ثانٍ'); self.assertEqual(self.check('new')[0], 0)

    def test_what_was_delivered_before_the_rule_is_noted_not_refused(self):
        self.film('old', sent=True); code, out = self.check('old'); self.assertEqual(code, 0); self.assertIn('[تنبيه]', out)

    def test_a_drawn_film_is_refused_for_this_project(self):
        self.write('.studio-local/projects/shop/videos/new/edit/creative.json', {'form': {'engine': 'remotion', 'surface': 'stage', 'skill': 'x', 'evidence': 'product'}, 'familyBeats': [{'art': 'a'}]})
        code, out = self.check('new'); self.assertEqual(code, 1); self.assertIn('المعتمد واقعي', out)


if __name__ == '__main__':
    unittest.main()
