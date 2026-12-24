import contextlib, io, json, pathlib, shutil, subprocess, sys, tempfile, unittest
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import check_brand as cb


class Brand(unittest.TestCase):
    """الحساب المختصر بالألوان الفريدة يجب أن يطابق حساب كل بكسل على حدة."""

    def slow(self, px):
        import numpy as np
        p = px.reshape(-1, 3).astype(float)
        near = np.stack([cb.residual(p, c) for c in cb.PALETTE.values()]).argmin(axis=0)
        on = cb.residual_palette(p) <= 24
        return float((~on).mean()), {n: float(((near == i) & on).mean()) for i, n in enumerate(cb.PALETTE)}

    def test_same_answer_as_pixel_by_pixel(self):
        import numpy as np
        rng = np.random.default_rng(7)
        base = np.array(list(cb.PALETTE.values()), dtype=float)
        a, b = base[rng.integers(0, len(base), 6000)], base[rng.integers(0, len(base), 6000)]
        px = a + (b - a) * rng.random((6000, 1))
        px[:900] = rng.integers(0, 256, (900, 3))
        px = px.round().astype("uint8").reshape(60, 100, 3)
        off, acc, share = cb.measure(px)
        want, parts = self.slow(px)
        self.assertGreater(off, 0)
        self.assertAlmostEqual(off, want, places=9)
        self.assertAlmostEqual(acc, parts[cb.ACCENT], places=9)
        for name, value in parts.items():
            self.assertAlmostEqual(share[name], value, places=9)

    def test_foreign_colour_is_counted(self):
        import numpy as np
        px = np.full((40, 40, 3), 255, dtype="uint8")
        px[:4] = (0xE1, 0xAD, 0x01)      # الخردلي المرفوض
        self.assertAlmostEqual(cb.measure(px)[0], .1, places=9)

    def test_a_real_pack_brings_its_own_colours_only(self):
        import pathlib, tempfile
        import numpy as np
        from PIL import Image
        kept = dict(cb.PALETTE)
        try:
            with tempfile.TemporaryDirectory() as tmp:
                pack = np.zeros((60, 40, 4), dtype="uint8")
                pack[5:55, 5:35] = (255, 255, 255, 255)      # جسم أبيض: في اللوحة أصلاً
                pack[20:50, 5:35] = (0x5B, 0x2A, 0x9D, 255)  # ملصق بنفسجي
                f = pathlib.Path(tmp) / "front.png"
                Image.fromarray(pack).save(f)
                self.assertEqual([tuple(c) for c in cb.pack_colours(f)], [(0x5B, 0x2A, 0x9D)])
                px = np.full((40, 40, 3), 255, dtype="uint8")
                px[:4], px[4:8] = (0x5B, 0x2A, 0x9D), (0xE1, 0xAD, 0x01)
                self.assertAlmostEqual(cb.measure(px)[0], .1, places=9)   # البنفسجي قُبل، والخردلي ما زال غريباً
        finally:
            cb.PALETTE.clear()
            cb.PALETTE.update(kept)


class Photo(unittest.TestCase):
    """المشهد الواقعي: يُقاس حبر الكلام والشعار وحده، لا ألوان المشهد."""
    GREEN, BROWN = (5, 53, 34), (75, 38, 20)

    def scene(self, ink=None, w=1080, h=1920):
        import numpy as np
        rng = np.random.default_rng(3); wall = np.linspace(190, 230, h)[:, None, None] + np.array([10, 0, -20]) + rng.integers(-2, 3, (h, w, 1))
        a = np.clip(wall, 0, 255).astype("uint8")
        a[1300:] = (rng.random((h - 1300, w, 1)) * 40 + np.array(self.GREEN)).astype("uint8")      # رخام بلون الحبر نفسه: ليس كلاماً
        if ink:
            for x in range(200, 900, 45): a[300:420, x:x + 16] = ink
        return a

    def test_ink_is_counted_in_letters_and_not_in_the_scene(self):
        self.assertLess(cb.ink(self.scene(), [self.GREEN]), 200)
        self.assertGreater(cb.ink(self.scene(self.GREEN), [self.GREEN]), cb.INK_PIXELS)
        self.assertEqual(cb.ink(self.scene(self.GREEN), [self.BROWN]), 0)

    @unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg")
    def test_a_lone_broken_frame_is_caught_and_a_cut_is_not(self):
        import check_frames, numpy as np
        from PIL import Image
        with tempfile.TemporaryDirectory() as tmp:
            y, x = np.mgrid[0:320, 0:180]; one = ((x + y) % 97 * 2).astype("uint8"); two = (250 - (x // 9) * 9).astype("uint8"); bad = np.repeat(one[:1], 320, 0)
            for i in range(40): Image.fromarray(bad if i in (11, 12, 27) else one if i < 22 else two).save(f"{tmp}/{i:02d}.png")
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-framerate", "30", "-i", f"{tmp}/%02d.png", "-pix_fmt", "yuv420p", "-crf", "14", f"{tmp}/a.mp4"], check=True)
            self.assertEqual(check_frames.glitches(f"{tmp}/a.mp4"), ([11, 12, 27], 40))

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg")
    def test_a_film_passes_with_its_own_ink_and_not_with_another(self):
        import check_frames
        from PIL import Image
        from tools import check_edges
        with tempfile.TemporaryDirectory() as tmp:
            def film(name, *frames):
                for i, f in enumerate(frames): Image.fromarray(f).save(f"{tmp}/{name}{i}.png")
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-framerate", "2", "-i", f"{tmp}/{name}%d.png", "-r", "8", "-preset", "ultrafast", "-crf", "20", "-pix_fmt", "yuv420p", "-y", f"{tmp}/{name}.mp4"], check=True)
                return f"{tmp}/{name}.mp4"

            def run(f, *a):
                with mock.patch.object(sys, "argv", ["x", *a]), contextlib.redirect_stdout(io.StringIO()) as out: code = f()
                return code, out.getvalue()
            told = self.scene(self.GREEN)[::2, ::2]; black = told * 0
            good = film("good", told, told); hollow = film("hollow", told, black)
            framed = told.copy(); framed[:, :24] = 0; framed = film("framed", framed, framed)
            green, brown = {"ink": ["#053522", "#FFFFFF"]}, {"ink": ["#4B2614"]}
            self.assertEqual(run(lambda: cb.photo(good, green, 4))[0], 0)
            code, out = run(lambda: cb.photo(good, brown, 4)); self.assertEqual(code, 1); self.assertIn("ليس بحبر المشروع", out)
            self.assertEqual(run(lambda: cb.photo(good, {}, 4))[0], 1)
            self.assertEqual(run(check_frames.main, good, "--photo", "--width", "540", "--samples", "4")[0], 0)
            self.assertEqual(run(check_frames.main, good, "--samples", "4")[0], 1)       # بلا النمط: المشهد الممتلئ خرق للهامش كما كان
            code, out = run(check_frames.main, hollow, "--photo", "--width", "540", "--samples", "4"); self.assertEqual(code, 1); self.assertTrue(json.loads(out)["blanks"])
            code, out = run(check_frames.main, good, "--photo", "--samples", "4"); self.assertEqual(code, 1); self.assertIn("1440", json.loads(out)["small"])
            self.assertEqual(check_edges.photo_bars(good, 3), []); self.assertEqual({k for _, k in check_edges.photo_bars(framed, 3)}, {"يسار"})


if __name__ == "__main__":
    unittest.main()
