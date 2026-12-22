import unittest

import check_purpose as P


def film(n, at):
    return {'scenes': [{'line': 'لِنوميا شات يجمعها' if i in at else 'سطر عادي'} for i in range(1, n + 1)]}


class LateBrand(unittest.TestCase):
    def test_brand_only_at_the_end_of_a_medium_film_warns(self):
        self.assertTrue(P.late(film(13, [13])))
        self.assertEqual(P.first_named(film(13, [13])), (13, 13))

    def test_brand_in_the_first_half_passes(self):
        self.assertFalse(P.late(film(13, [3, 13])))
        self.assertFalse(P.late(film(12, [6])))

    def test_short_films_may_keep_it_for_the_end(self):
        self.assertFalse(P.late(film(7, [7])))

    def test_a_film_without_the_brand_is_refused_not_only_warned(self):
        self.assertEqual(P.first_named(film(12, [])), (0, 12))
        self.assertEqual(P.judge(film(12, []))[:2], (False, False))


if __name__ == '__main__':
    unittest.main()
