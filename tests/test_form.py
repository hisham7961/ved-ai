"""فحص الشكل: التصميم ثابت في فيديوهات العائلة، والمشاهد هي ما يجب أن يتنوّع."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check_form as F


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


if __name__ == '__main__':
    unittest.main()
