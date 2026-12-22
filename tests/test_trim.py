import unittest
from array import array

import trim_take as tt


class Trim(unittest.TestCase):
    """حذف مشهد من التسجيل: القصّ في الصمت، والتوقيت ينزاح معه، ولا يُمسّ الافتتاح ولا الختام."""

    def test_picks_reads_ranges_and_protects_both_ends(self):
        self.assertEqual(tt.picks('8,20-22', 28), [8, 20, 21, 22])
        for bad in ('0', '27', '0-3', '26-27'):
            with self.assertRaises(ValueError):
                tt.picks(bad, 28)

    def test_runs_joins_neighbours(self):
        self.assertEqual(tt.runs([8, 20, 21, 22]), [(8, 8), (20, 22)])

    def test_cut_lands_in_the_silence_before_the_sentence(self):
        rate = 1000
        pcm = array('h', [9000 if i < 850 or i >= 950 else 0 for i in range(2000)])
        at = tt.quiet(pcm, rate, 1, .96, 0)
        self.assertTrue(850 <= at <= 955, at)
        self.assertEqual(pcm[at], 0)

    def test_splice_keeps_length_and_leaves_no_jump(self):
        rate = 1000
        pcm = array('h', [1000] * 400 + [0] * 200 + [-1000] * 400)
        out = tt.splice(pcm, rate, 1, [(400, 600)])
        self.assertEqual(len(out), 800)
        self.assertEqual((out[0], out[-1]), (1000, -1000))
        # بلا مزج يقفز الموج ٢٠٠٠ دفعة واحدة؛ والمزج يوزّعها
        self.assertLess(max(abs(out[i + 1] - out[i]) for i in range(len(out) - 1)), 1200)

    def test_timing_moves_with_the_sound(self):
        lines = ['ab', 'cd', 'ef']
        align = dict(characters=list('ab\ncd\nef'),
                     character_start_times_seconds=[0, .1, .2, 1, 1.1, 1.2, 2, 2.1],
                     character_end_times_seconds=[.1, .2, 1, 1.1, 1.2, 2, 2.1, 2.2])
        out = tt.shift(align, lines, {1}, [(950, 1950)], 1000)
        text = ''.join(''.join(out['characters']).split())
        self.assertEqual(text, 'abef')
        k = out['characters'].index('e')
        self.assertAlmostEqual(out['character_start_times_seconds'][k], 1.0, places=3)
        starts, ends = out['character_start_times_seconds'], out['character_end_times_seconds']
        self.assertTrue(all(b >= a for a, b in zip(starts, ends)))
        self.assertTrue(all(b >= a for a, b in zip(starts, starts[1:])))


if __name__ == '__main__':
    unittest.main()
