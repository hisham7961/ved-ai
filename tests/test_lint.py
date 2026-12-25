"""فحص النصوص: ما يُرفض وما يمرّ. كل حالة هنا وقعت فعلاً في سطر أو عنوان."""
import re, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import lint_copy


class Lazim(unittest.TestCase):
    def test_clitic_then_subject_is_correct(self):
        for t in ('وصلكم الطلب؟', 'وصلني الطلب متأخر', 'يوصله التأكيد لحظة ما يطلب'):
            self.assertIsNone(lint_copy.lazim(t), t)

    def test_clitic_without_subject_is_rejected(self):
        for t in ('أرسلتَ تحيةً ووصلته بلا اسم', 'الرسالة وصلتهم'):
            self.assertIsNotNone(lint_copy.lazim(t), t)

    def test_direct_object_is_rejected(self):
        self.assertIsNotNone(lint_copy.lazim('وصلت جمهورك كله'))

    def test_subject_or_preposition_passes(self):
        for t in ('وصلت الرسالة', 'وصلت إلى العميل'):
            self.assertIsNone(lint_copy.lazim(t), t)


class Ledger(unittest.TestCase):
    """ما كُتب لدفتر الإنتاج لا يُعرض. و«دفتر» وحدها كلمة من يوم التاجر رُفضت غلطاً."""
    def said(self, t): out = []; lint_copy.check_caption(t, 'سطر', out); return [x for x in out if 'لفظ من دفتر الإنتاج' in x[2]]

    def test_the_word_itself_passes_and_the_ledger_does_not(self):
        for t in ('دفتر الطلبات', 'عند إم العروس دفتر ما عم يتسكّر', 'صفحة من دفترك'): self.assertEqual(self.said(t), [], t)
        for t in ('إطار منقّح من الوثيقة', 'من دفتر الإنتاج', 'دفتر اللقطات ٣'): self.assertTrue(self.said(t), t)


class Brand(unittest.TestCase):
    """المالك صحّح الاسمين بنفسه، فلا يمرّ الإملاء القديم إلى صوت ولا شاشة."""
    def test_wrong_spelling_is_caught_even_with_marks(self):
        for t in ('مع لينوميا شات', 'خوادم لِينوميا', 'روبيك سوريا'):
            self.assertIsNotNone(lint_copy.brand_slip(t), t)

    def test_right_spelling_passes(self):
        for t in ('مع لِنوميا شات', 'لنوميا', 'روبك سوريا', 'Lynomia'):
            self.assertIsNone(lint_copy.brand_slip(t), t)

    def test_spoken_name_needs_its_kasra(self):
        self.assertTrue(lint_copy.bare_lam('خوادم لنوميا.'))
        self.assertTrue(lint_copy.bare_lam('خوادم لَنوميا.'))
        self.assertFalse(lint_copy.bare_lam('خوادم لِنوميا.'))



class Owner(unittest.TestCase):
    """قاعدة المالك لمشروع واحد: عبارة ممنوعة ولو بتشكيل، وعبارة تجعلها سليمة."""
    RULES = [(re.compile('فستان'), re.compile('الفستان من (مكانه|مشغله)'), 'لا نبيعه')]

    def test_forbidden_even_with_marks(self):
        self.assertEqual(lint_copy.forbidden('بلّشي بالفُسْتان', self.RULES), 'لا نبيعه')

    def test_allowed_phrase_and_clean_line_pass(self):
        for t in ('جبتِ الفستان من مكانه، والباقي عنا', 'طرحة وبخور وشموع', '', None):
            self.assertIsNone(lint_copy.forbidden(t, self.RULES), t)

    def test_project_without_rules(self):
        self.assertEqual(lint_copy.owner_rules('no-such-project'), [])


class Melted(unittest.TestCase):
    def test_bas_before_sheen_or_seen_warns(self):
        for t in ('بطاريته تعبانة، بس شريحته تشتغل.', 'بَسّ سائقك وصل'):
            self.assertTrue(lint_copy.melted_s(t), t)

    def test_other_words_pass(self):
        for t in ('لكن الشريحة تشتغل', 'بس كل واحد له عدّاد', 'لبس شال', 'خذ اللي تحتاجه بس'):
            self.assertFalse(lint_copy.melted_s(t), t)


class Misheard(unittest.TestCase):
    def test_lines_the_ear_took_wrong(self):
        for t in ('الزبونة ضيّعتها قبل الكاشير', 'لا تنسين الواقي', 'خطّ عالورقة بألم، ودوّر عالأَلَم', 'دور ودور، الاثنين حالتهم وحدة',
                  'Walk her route again', 'خلّي الواقي يَمّ الباب'):
            self.assertTrue(lint_copy.misheard(t), t)

    def test_clear_wording_passes(self):
        for t in ('ضاعت منك قبل الكاشير', 'لا تنسين واقي الشمس', 'والواقي الشمسي بالشنطة', 'موعدها الاثنين.', 'يوم الاثنين الصبح',
                  'Open the route', 'مع كل بيعة', '', None):
            self.assertEqual(lint_copy.misheard(t), [], t)


class LoneHour(unittest.TestCase):
    def test_time_without_an_hour_warns(self):
        for t in ('المغرب. غيّرت العرض، والكود مطبوع.', 'الظهر. جاك طلب كبير.', 'الليل. لحقت العشا مع أهلك.'):
            self.assertTrue(lint_copy.lone_hour(t), t)

    def test_named_hour_passes(self):
        for t in ('الساعة ست المغرب. غيّرت العرض.', 'سكّرت المحل، وتجهّز العَشا.', 'بعد صلاة العشاء نفتح.', 'الظهران مدينة.'):
            self.assertFalse(lint_copy.lone_hour(t), t)


class TitleEcho(unittest.TestCase):
    def test_a_title_that_repeats_its_line_warns(self):
        self.assertTrue(lint_copy.echoes('سعر التوصيل مخبّى', 'سعر التوصيل كان مخبّى، ونطّ في وجهها.'))
        self.assertTrue(lint_copy.echoes('The answer is written', 'The answer is on your page, written and clear.'))

    def test_a_joke_about_the_drawing_passes(self):
        self.assertFalse(lint_copy.echoes('الكيكة لابسة حزام الأمان', 'عندك شاب يوصّل بدرّاجته.'))
        self.assertFalse(lint_copy.echoes('وين زبونك؟', 'وين راح زبونك أمس؟'))

    def test_levantine_line_is_compared_by_its_screen_spelling(self):
        line, spell = 'المَوقِع بيئول موجود.', {'بيئول': 'بيقول'}
        self.assertTrue(lint_copy.echoes('الموقع يقول موجود', line, spell))
        self.assertFalse(lint_copy.echoes('الموقع يقول موجود', line.replace('موجود', 'خالص'), {}))
        self.assertTrue(lint_copy.echoes('قلبتوا الطرود كلها', 'عم تقلبوا الطرود كلها؟ قلبتوا الطرود كلّها.'))

    def test_a_reply_to_the_line_passes(self):
        self.assertFalse(lint_copy.echoes('ابن إختك طلع بريء', 'البيّاع باع الدبدوب، ونسي يسجّله.'))


class NamePlace(unittest.TestCase):
    """قيس على تفريغ تسجيلات الراوي العربي ٢٠٢٦-١٢-٢٢: بعد حرف الجر لم ينفصل الاسم، وفي غيره انفصل ٥ من ٣١."""
    def test_after_a_preposition_passes(self):
        for t in ('ولأن المفتاح واحد في لِنوميا أو تي بي', 'مع لِنوميا شات كل محادثة لها صاحب', 'ابدأ من لِنوميا ستور.', 'بلا اسم'):
            self.assertIsNone(lint_copy.loose_name(t), t)

    def test_elsewhere_warns_with_the_word_before(self):
        self.assertEqual(lint_copy.loose_name('نقلنا الموقع إلى خوادم لِنوميا.'), 'خوادم')
        self.assertEqual(lint_copy.loose_name('جرّبها. لِنوميا شات يوصلك'), 'أول الجملة')
        self.assertEqual(lint_copy.loose_name('لِنوميا شات'), 'أول الجملة')

    def test_flat_closing(self):
        for t in ('افتح تطبيق المتجر', 'افتحي الدرج', 'Open the app'):
            self.assertTrue(lint_copy._FLAT_CLOSE.match(t), t)
        for t in ('الليلة، افتح الدرج', 'مفتوح لك', 'Openly'):
            self.assertFalse(lint_copy._FLAT_CLOSE.match(t), t)


if __name__ == '__main__':
    unittest.main()
