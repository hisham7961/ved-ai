"""مؤثرات الأفلام: القائمة تُفحص قبل الصوت، والتخمين يُرفض، والراوي يبقى بعلوّه."""
import json, math, pathlib, struct, subprocess, sys, tempfile, unittest, wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tools'))
import sfx


def tone(path, sec, freq=300, amp=.3, rate=48000):
    w = wave.open(str(path), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
    w.writeframes(b''.join(struct.pack('<h', int(32767 * amp * math.sin(2 * math.pi * freq * n / rate))) for n in range(int(sec * rate)))); w.close()


class Cues(unittest.TestCase):
    def test_good_list(self):
        self.assertEqual(sfx.check([dict(at=1, say='x'), dict(at=0, sound='tock/wood', kind='mark', pan=-1)], 5), [])

    def test_every_fault_is_named(self):
        for c in (dict(say='x'), dict(at=True, say='x'), dict(at=float('nan'), say='x'), dict(at=5, say='x'), dict(at=-1, say='x'), dict(at=1), dict(at=1, say='x', kind='boom'), dict(at=1, say='x', pan=2), dict(at=1, say='x', level=0), 'x'):
            self.assertTrue(sfx.check([c], 5), c)
        for c in ([], {}, None): self.assertTrue(sfx.check(c, 5))

    def test_crowd_is_refused(self):
        row = lambda n, gap: [dict(at=k * gap, say='x') for k in range(n)]
        self.assertEqual(sfx.check(row(12, .8), 60), []); self.assertTrue(sfx.check(row(13, .7), 60)); self.assertEqual(sfx.check(row(30, 1.5), 60), [])

    def test_pan_never_boosts(self):
        self.assertEqual((sfx.pan(0), sfx.pan(-1), sfx.pan(1)), ((1, 1), (1, 0), (0, 1)))


class Sound(unittest.TestCase):
    def setUp(self):
        self.d = pathlib.Path(tempfile.mkdtemp()); self.old = sfx.HOME, sfx.tool, sfx.run; sfx.HOME = self.d; sfx.tool = lambda: 'earshot'; self.said = 'a.wav: tock/wood'; self.ok = True
        def run(*a, **k):
            if a[0] != 'earshot': return self.old[2](*a, **k)
            out = a[a.index('-o') + 1]; tone(out, .4, 900, .8)
            return subprocess.CompletedProcess(a, 0, 'note\n' + json.dumps(dict(summary=self.said, sound='tock/wood', also=['a/b'], takes=[dict(peak_s=.1, lufs_max=-14, checks=dict(ok=self.ok, warnings=['clip']))])), '')
        sfx.run = run

    def tearDown(self): sfx.HOME, sfx.tool, sfx.run = self.old

    def test_guess_is_refused_unless_named(self):
        self.said = 'a.wav\nalso (the pick is a guess: earshot makes no x; it is only the nearest sound it has): paper/card (x). Name one with sound=<id>'
        with self.assertRaisesRegex(sfx.Bad, 'paper/card'): sfx.sound(dict(say='x'), 1)
        self.assertEqual(sfx.sound(dict(say='x', sound='tock/wood'), 1)[3], 'tock/wood')

    def test_unclean_is_refused(self):
        self.ok = False
        with self.assertRaises(sfx.Bad): sfx.sound(dict(say='x'), 1)

    def test_mix_keeps_voice_level_and_length(self):
        v, o = self.d / 'v.wav', self.d / 'o.wav'; tone(v, 4)
        base, now = sfx.mix(v, [dict(at=1, say='x', kind='object'), dict(at=.02, say='y', kind='move', pan=-.5)], o, False)
        self.assertLess(abs(now - base), 1); self.assertAlmostEqual(sfx.length(o), 4, delta=.1)
        with self.assertRaisesRegex(sfx.Bad, 'الأصل'): sfx.mix(v, [dict(at=1, say='x')], v, False)


if __name__ == '__main__': unittest.main()
