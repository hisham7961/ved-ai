"""موسيقى الأفلام: القطعة تبدأ على مواعيد الفيلم، ولا تخرج عن آلاتها ولا عن طوله، ولا تتكرر بين فيلمين."""
import pathlib, sys, tempfile, unittest
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tools'))
import music

S = lambda **k: {**dict(bpm=120, seed=7, lead='harp', sections=[dict(at=0, feel='question', chords=['Dm', 'Bb']), dict(at=16, feel='answer', chords=['D', 'G'])]), **k}


class Score(unittest.TestCase):
    def test_faults_are_named(self):
        self.assertEqual(music.check(S(), 21), [])
        for s in ({}, [], S(sections=[]), S(bpm=300), S(bpm=True), S(lead='piano'), S(sections=[dict(at=1, chords=['C'])]), S(sections=[dict(at=0, chords=['H'])]), S(sections=[dict(at=0, chords=[])]), S(sections=[dict(at=0, feel='loud', chords=['C'])]),
                  S(sections=[dict(at=0, chords=['C']), dict(at=30, chords=['C'])]), S(sections=[dict(at=0, chords=['C']), dict(at=9, chords=['C']), dict(at=5, chords=['C'])]), S(sections=['x'])):
            self.assertTrue(music.check(s, 21), s)

    def test_each_section_lands_on_its_second(self):
        for bpm in (77, 96, 120):
            at = {e[0] for e in music.compose(S(bpm=bpm), 21)}; self.assertTrue({0, 16} <= at)

    def test_notes_stay_inside_the_film_and_the_chord(self):
        for end in (6.3, 21, 72.5):
            rows = music.compose(S(sections=[dict(at=0, chords=['C']), dict(at=end / 2, feel='breath', chords=['C']), dict(at=end * .7, feel='answer', chords=['C'])]), end)
            for t, inst, p, d, v, pan, g in rows:
                self.assertTrue(0 <= t < end and d > 0 and t + d <= end + .01 and 0 < v < 1 and -1 <= pan <= 1, (t, d, end)); self.assertIn(p % 12, (0, 4, 7)); self.assertIn(inst, {'cellos_pizz', 'violins_pizz', 'cellos', 'violins', 'harp'})

    def test_same_score_same_music_and_another_seed_another_tune(self):
        self.assertEqual(music.compose(S(), 21), music.compose(S(), 21)); self.assertNotEqual(music.compose(S(), 21), music.compose(S(seed=8), 21))

    def test_refusals_leave_no_file(self):
        d = pathlib.Path(tempfile.mkdtemp())
        with mock.patch.object(music, 'HOME', d / 'none'):
            with self.assertRaisesRegex(music.Bad, 'setup'): music.play(S(), 21, d / 'o.wav')
        with self.assertRaisesRegex(music.Bad, 'الأصل'): music.film(d / 'a.mp4', S(), d / 'a.mp4')
        self.assertEqual(list(d.iterdir()), [])


if __name__ == '__main__': unittest.main()
