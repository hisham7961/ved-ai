"""تسوية الخفوت: تصلح ما ينزل ببطء، وتترك ما قصده الراوي."""
import pathlib, subprocess, sys, tempfile, unittest

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import even, normalise

SR = even.SR


def talk(levels, say=2.2, gap=.4, room=-70):
    """عبارات من ضجيج مصفّى يشبه الكلام، كل واحدة بشدّتها (ديسيبل)، وبينها صمت غرفة."""
    rng = np.random.default_rng(7)
    out = []
    for g in levels:
        n = int(say * SR)
        wave = np.convolve(rng.standard_normal(n), np.ones(6) / 6, 'same') * (.6 + .4 * np.sin(np.arange(n) * 2 * np.pi * 4 / SR))
        wave *= 10 ** (g / 20) / np.sqrt(np.mean(wave ** 2))
        out += [wave, rng.standard_normal(int(gap * SR)) * 10 ** (room / 20)]
    return np.concatenate(out).astype(np.float32)


def lines(x):
    return np.array([r[2] for r in even.phrases(x)])


class Even(unittest.TestCase):
    def fix(self, x):
        lost, knots = even.plan(x)
        return lost, knots, (x * even.curve(knots, len(x), SR) if knots else x)

    def test_drop_by_steps_is_levelled(self):
        x = talk([-20] * 6 + [-23] * 6 + [-26.5] * 6)
        lost, knots, y = self.fix(x)
        self.assertGreater(lost, 5.5)
        got = lines(y)
        self.assertEqual(len(got), 18)
        self.assertLess(got.max() - got.min(), 1.6)

    def test_neighbours_keep_their_difference(self):
        """الجملة الهامسة تبقى هامسة بعد التسوية."""
        levels = [-20, -20, -20, -20, -20, -20, -24, -24, -30, -24, -24, -24, -27, -27, -27, -27, -27, -27]
        x = talk(levels)
        _, knots, y = self.fix(x)
        self.assertIsNotNone(knots)
        before, after = lines(x), lines(y)
        self.assertAlmostEqual(before[7] - before[8], after[7] - after[8], delta=1.2)

    def test_steady_take_is_left_alone(self):
        rng = np.random.default_rng(3)
        lost, knots, _ = self.fix(talk(-20 + rng.uniform(-1.5, 1.5, 16)))
        self.assertIsNone(knots)
        self.assertLess(abs(lost), 1.5)

    def test_gain_moves_only_in_silence(self):
        x = talk([-20] * 6 + [-27] * 8)
        _, knots, _ = self.fix(x)
        gain = 20 * np.log10(even.curve(knots, len(x), SR))
        for a, b, _ in even.phrases(x):
            inside = gain[int(a * SR):int(b * SR)]
            self.assertLess(inside.max() - inside.min(), 1e-6)

    def test_gain_has_a_ceiling_and_silence_is_safe(self):
        _, knots, _ = self.fix(talk([-15] * 9 + [-42] * 9))
        self.assertLessEqual(max(abs(g) for _, g in knots or [(0, 0)]), even.MOST)
        self.assertEqual(even.plan(np.zeros(SR * 5, np.float32)), (0.0, None))
        self.assertEqual(even.plan(np.zeros(0, np.float32)), (0.0, None))


class Film(unittest.TestCase):
    def film(self, box, x):
        p = pathlib.Path(box) / 'in.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f'color=c=navy:s=64x64:r=10:d={len(x) / SR}', '-f', 'f32le', '-ar', str(SR),
                        '-ac', '1', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-b:a', '128k', str(p)],
                       input=x.tobytes(), check=True)
        return p

    def spread(self, path):
        got = lines(even.decode(path))
        return got[:4].mean() - got[-4:].mean()

    def test_fading_film_comes_out_level_with_its_picture(self):
        with tempfile.TemporaryDirectory() as box:
            src, out = self.film(box, talk([-20] * 5 + [-27] * 5, 1.4)), pathlib.Path(box) / 'out.mp4'
            keep = src.read_bytes()
            self.assertGreater(self.spread(src), 5)
            self.assertEqual(normalise.main(src, out, target=-21, limiter=True), 0)
            self.assertLess(abs(self.spread(out)), 1)
            self.assertEqual(src.read_bytes(), keep)
            info = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'csv=p=0', str(out)],
                                  capture_output=True, text=True).stdout.split()
            kinds = {r.split(',')[0]: float(r.split(',')[1]) for r in info}
            self.assertEqual(set(kinds), {'video', 'audio'})
            self.assertAlmostEqual(kinds['video'], kinds['audio'], delta=.15)

    def test_as_is_keeps_the_fade(self):
        with tempfile.TemporaryDirectory() as box:
            src, out = self.film(box, talk([-20] * 5 + [-27] * 5, 1.4)), pathlib.Path(box) / 'out.mp4'
            normalise.main(src, out, target=-21, limiter=True, level=False)
            self.assertGreater(self.spread(out if out.exists() else src), 4)


if __name__ == '__main__':
    unittest.main()
