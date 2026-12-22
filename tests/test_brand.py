import unittest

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


if __name__ == "__main__":
    unittest.main()
