import inspect
import unittest
from array import array
from unittest.mock import patch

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
        pcm = array('h', [9000 if i < 820 or i >= 950 else 0 for i in range(2000)])
        at = tt.quiet(pcm, rate, 1, .96, 0)
        self.assertTrue(820 <= at <= 955, at)
        self.assertEqual(pcm[at], 0)
        # وقفة أقصر من مئة جزء لا تُعدّ وقفة، فيُقصّ من أهدأ ما بين نهاية آخر حرف وبداية الجملة
        pcm = array('h', [9000 if i < 860 or i >= 950 else 0 for i in range(2000)])
        self.assertEqual(pcm[tt.quiet(pcm, rate, 1, .96, 0, .86)], 0)

    def test_the_cut_never_passes_the_start_of_the_sentence(self):
        """صمت يمتدّ بعد البداية المكتوبة: كان القصّ يقع بعدها بخمسة أجزاء من ألف، على كلمتها الأولى."""
        self.assertEqual(tt.quiet(array('h', [0] * 2000), 1000, 1, .96, 0), 960)

    def test_two_lines_without_a_pause_are_never_cut_inside_a_word(self):
        """أهدأ موضع بين سطرين متلاصقين وقفة حرف داخل آخر كلمة. مقيس على ٢٤٩٦ حدّاً: أربعة كانت تُقطع (always-on-38 بعد المشهد ١)."""
        rate, cues = 1000, [dict(startSec=0, endSec=.96), dict(startSec=.96, endSec=2)]
        word = array('h', [40 if 850 <= i < 865 else 3000 * (-1) ** i for i in range(2000)])
        self.assertGreaterEqual(tt.edge(word, rate, 1, cues, 1), 950)
        self.assertGreaterEqual(tt.edge(array('h', [2500 * (-1) ** i for i in range(2000)]), rate, 1, cues, 1), 950)       # لا أهدأ أصلاً
        tail = array('h', [3000 * (-1) ** i if i < 850 or i >= 960 else 20 for i in range(2000)])                           # الحرف الأخير يمتدّ في الصمت: لا يتغيّر شيء
        self.assertEqual(tt.edge(tail, rate, 1, cues, 1), tt.quiet(tail, rate, 1, .96, 0))

    def test_the_cut_follows_the_pause_that_is_heard_not_the_written_time(self):
        """التوقيت المكتوب يخطئ حتى ٢٠٠ جزء من ألف. أمثلة المراجع الثالث: كلمة بدأت قبل وقتها المكتوب، وكلمة امتدّت بعد نهايتها المكتوبة."""
        rate, say = 1000, lambda *quiet: array('h', [15 if any(a <= i < b for a, b in quiet) else 3000 * (-1) ** i for i in range(2000)])
        early = tt.edge(say((500, 800)), rate, 1, [dict(startSec=0, endSec=.6), dict(startSec=.96, endSec=2)], 1); self.assertTrue(500 <= early <= 805, early)             # أول كلمة تبدأ عند ٨٠٠ والمكتوب ٩٦٠
        late = tt.edge(say((620, 640), (900, 1200)), rate, 1, [dict(startSec=0, endSec=.75), dict(startSec=1.0, endSec=2)], 1); self.assertTrue(900 <= late <= 1000, late)   # آخر كلمة تمتدّ إلى ٩٠٠، وفيها وقفة حرف عند ٦٢٠

    def test_a_consonant_is_not_a_pause(self):
        """مقيس على ٢٤٩٦ حدّاً بخمسة أطوال: وقفة الحرف داخل «يكتب» ٤٠ جزءاً من ألف، وفي «خطوات» و«بيتِك» فوق ٨٠."""
        rate, cues, say = 1000, [dict(startSec=0, endSec=.93), dict(startSec=.96, endSec=2)], lambda a, b: array('h', [15 if a <= i < b else 3000 * (-1) ** i for i in range(2000)])
        [self.assertGreaterEqual(tt.edge(say(780, b), rate, 1, cues, 1), 925) for b in (825, 855, 870)]; self.assertTrue(780 <= tt.edge(say(780, 895), rate, 1, cues, 1) <= 900)

    def test_the_last_letter_spoken_after_a_long_pause_stays_with_its_word(self):
        """ضاد «أبيض» وقاف «العرق»: سكوت داخل الكلمة أطول من ١٠٠ جزء، ثم الحرف نفسه في ٥٠، ثم الوقفة الحقيقية."""
        rate, cues = 1000, [dict(startSec=0, endSec=.90), dict(startSec=1.0, endSec=2)]; mix = lambda b: array('h', [15 if 700 <= i < 840 or b <= i < 1000 else 3000 * (-1) ** i for i in range(2000)])
        self.assertTrue(885 <= tt.edge(mix(890), rate, 1, cues, 1) <= 1000)      # ٥٠ جزءاً تنتهي قبل نهاية الحرف: من الكلمة
        self.assertTrue(tt.edge(mix(940), rate, 1, cues, 1) < 845)               # مئة جزء ليست ذيل حرف، بل كلام

    def test_a_short_gap_that_ends_before_the_written_letter_is_a_known_limit(self):
        """حدّ معروف: سكوت لا يبلغ ١٠٠ ونهاية الحرف مكتوبة بعده، فالقصّ عند البداية المكتوبة داخل الصوت. لم يظهر في ٢٤٩٦ حدّاً."""
        pcm = array('h', [15 if 860 <= i < 940 else 3000 * (-1) ** i for i in range(2000)])
        self.assertTrue(945 <= tt.edge(pcm, 1000, 1, [dict(startSec=0, endSec=.95), dict(startSec=.96, endSec=2)], 1) <= 960)

    def test_main_uses_the_same_edge_for_what_it_removes_and_what_it_adds(self):
        """كل قصّ وكل وقفة من edge: لو رجع أحدهما إلى حساب آخر سقط هذا."""
        cues = [dict(startSec=float(i), endSec=i + .8) for i in range(5)]
        with patch.object(tt, 'edge', lambda pcm, rate, channels, cues, k: 100 * k):
            self.assertEqual(tt.gaps([], 1000, 1, cues, [1, 2]), [(100, 300)]); self.assertEqual(tt.spots([0] * 5000, 1000, 1, cues, [0, 3, 4], {0: .5, 4: .2}), [(100, 500), (5000, 200)])
        code = inspect.getsource(tt.main); self.assertIn('gaps(pcm', code); self.assertIn('spots(sound', code); self.assertNotIn('quiet(', code)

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


class Pause(unittest.TestCase):
    """وقفة بعد سؤال: صمت يُضاف، وما بعده وحده يتأخّر بطوله."""

    def test_rests_reads_pairs_and_refuses_odd_ones(self):
        self.assertEqual(tt.rests('13:1.7,14:1', 15), {13: 1.7, 14: 1.0})
        for bad in ('15:1', '3:9', '3:0'):
            with self.assertRaises(ValueError):
                tt.rests(bad, 15)

    def test_silence_goes_in_and_only_later_letters_move(self):
        rate = 1000
        pcm = array('h', [1000] * 2000)
        align = dict(characters=list('ab\ncd'),
                     character_start_times_seconds=[0, .5, .9, 1.2, 1.6],
                     character_end_times_seconds=[.5, .9, 1.2, 1.6, 2])
        out, late = tt.stretch(pcm, align, rate, 1, [(1100, 700)])
        self.assertEqual(len(out), 2700)
        self.assertEqual(set(out[1100:1800]), {0})
        self.assertEqual((out[0], out[1900]), (1000, 1000))
        # الحافة تخفت قبل الصمت وتعود بعده
        self.assertLess(out[1099], 200)
        self.assertLess(out[1800], 200)
        self.assertEqual(late['character_start_times_seconds'], [0, .5, .9, 1.9, 2.3])
        self.assertEqual(late['character_end_times_seconds'], [.5, .9, 1.9, 2.3, 2.7])

    def test_a_silence_that_falls_on_a_letter_puts_it_on_the_side_of_its_sound(self):
        """الموضع الهادئ وقع داخل أول حرف من السطر الثاني، فكُتبت بدايته قبل صوته والقطع كان سيسبق الكلام."""
        align = dict(characters=list('ab\ncd.\ne'), character_start_times_seconds=[0, .5, .9, 1.0, 1.2, 1.4, 1.6, 1.7], character_end_times_seconds=[.5, .9, 1.0, 1.2, 1.4, 1.6, 1.7, 2])
        out, late = tt.stretch(array('h', [1000] * 2000), align, 1000, 1, [(1050, 800), (1550, 300)])
        self.assertEqual(late['character_start_times_seconds'][3:6], [1.85, 2.0, 2.2]); self.assertEqual(late['character_end_times_seconds'][2:6], [1.0, 2.0, 2.2, 2.35]); self.assertEqual(late['character_start_times_seconds'][7], 2.8); self.assertEqual(len(out), 3100)

    def test_pause_after_the_last_line_lengthens_the_end(self):
        pcm = array('h', [500] * 100)
        out, late = tt.stretch(pcm, dict(characters=['a'], character_start_times_seconds=[0], character_end_times_seconds=[.09]), 1000, 1, [(100, 50)])
        self.assertEqual(len(out), 150)
        self.assertEqual(late['character_end_times_seconds'], [.09])


if __name__ == '__main__':
    unittest.main()
