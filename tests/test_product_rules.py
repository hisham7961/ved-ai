"""قواعد المنتجات: الجملة اللازمة لا تسقط، والممنوع لا يمرّ. المنتجات هنا متخيَّلة، والحقيقية في حالة المالك الخاصة."""
import contextlib, io, json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import lint_copy, product_rules as R

RULES = {
    'hold': {'needle': 'حتى يقرّر المالك'},
    'apart': [[['night', 'pill'], 'المكوّن نفسه في الاثنين']],
    'any': {'never': [{'re': r'(?<!\w)(ي|ت)?عالج', 'why': 'لا علاج'}]},
    'products': {
        'night': {'must': [{'re': 'ليل', 'say': 'يوضع ليلاً'}, {'re': 'حامل', 'say': 'ليس للحامل'}],
                  'with': [{'if': 'مسام', 'need': 'مظهر', 'why': 'مظهر المسام'}]},
        'wash': {'never': [{'re': 'بلا كحول', 'why': 'فيه كحول', 'unless': ['wash-kids']}]},
        'wash-kids': {}, 'pill': {}, 'needle': {}}}


def why(keys, *texts, **kw): return [w for _, _, w, _ in R.faults(keys, [('سطر', t) for t in texts], RULES, **kw)]


class Rules(unittest.TestCase):
    def test_every_required_sentence_is_named_when_missing(self):
        got = why(['night'], 'خلّيه للّيل')
        self.assertEqual(len(got), 1); self.assertIn('ليس للحامل', got[0]); self.assertNotIn('يوضع ليلاً', got[0])
        self.assertEqual(why(['night'], 'خلّيه للّيل', 'مو للحامِل'), [])            # الجملتان في سطرين، والتشكيل لا يخفي الكلمة
        self.assertEqual(why(['night'], 'كريم', every=False), [])

    def test_forbidden_words_ignore_marks_and_hamza(self):
        self.assertEqual(why(['pill'], 'يُعالِجُ الجفاف'), ['لا علاج'])
        self.assertEqual(why(['pill'], 'ناعم عالبشرة'), [])

    def test_lost_qualifier(self):
        self.assertEqual(why(['night'], 'ليل حامل', 'يقلّل المسام'), ['night: مظهر المسام'])
        self.assertEqual(why(['night'], 'ليل حامل', 'يقلّل مظهر المسام'), [])

    def test_unless_another_product_is_there(self):
        self.assertEqual(why(['wash'], 'بلا كحول'), ['wash: فيه كحول'])
        self.assertEqual(why(['wash', 'wash-kids'], 'بلا كحول'), [])

    def test_pairs_and_holds(self):
        self.assertTrue(any('night مع pill' in w for w in why(['night', 'pill'], 'ليل حامل')))
        self.assertTrue(any('موقوف' in w for w in why(['needle'], 'شي')))

    def test_picture_name_after_the_product(self):
        self.assertEqual(R.product('wash-kids-back', RULES), 'wash-kids')               # الأطول يغلب
        self.assertEqual(R.product('wash-back', RULES), 'wash')
        self.assertTrue(any('بلا قواعد' in w for w in why(['washing'], 'شي')))          # اسم يشبهه وليس هو

    def test_nothing_to_say_without_products_or_rules(self):
        self.assertEqual(R.faults([], [('x', 'يعالج')], RULES), [])
        self.assertEqual(R.faults(['night'], [('x', 'يعالج')], {}), [])
        self.assertEqual(R.load(tempfile.gettempdir() + '/no-such-root'), {})

    def test_a_step_is_one_line_to_the_reader(self):
        self.assertIn(('خطوة 1', 'بلا كحول ناعم'), R.spec_units({'title': 'ع', 'steps': [{'h': 'بلا كحول', 's': 'ناعم'}]}))


class Film(unittest.TestCase):
    """السطر الأول المنطوق هو الافتتاحية المختارة، لا سطر المشهد الأول."""
    def run_lint(self, hook, line):
        with tempfile.TemporaryDirectory() as d, contextlib.chdir(d):
            base = Path('.studio-local/projects/shop/videos/v/edit'); base.mkdir(parents=True)
            scene = lambda t: {'line': t, 'caption': 'عنوان', 'title': 'عنوان', 'chapter': 'عنوان', 'claim': 'x', 'evidence': 'x', 'verified': True, 'hold': 2}
            (base / 'creative.json').write_text(json.dumps({'title': 'فيلم', 'selected': 1, 'hooks': [hook], 'familyPics': {'night': 'p.png'},
                                                            'scenes': [scene('سطر آخر'), scene(line)]}), encoding='utf-8')
            out = io.StringIO()
            with mock.patch.object(R, 'load', lambda *a: RULES), contextlib.redirect_stdout(out): code = lint_copy.main('shop', 'v')
            return code, out.getvalue()

    def test_missing_sentence_stops_the_film_before_the_voice(self):
        code, text = self.run_lint('تحطّينه الصبح؟', 'كريم ناعم')
        self.assertEqual(code, 1); self.assertIn('يوضع ليلاً', text); self.assertIn('ليس للحامل', text)

    def test_hook_counts(self):
        self.assertNotIn('غاب ما يُذكر', self.run_lint('كريم الليل؟', 'مو للحامل')[1])


if __name__ == '__main__': unittest.main()
