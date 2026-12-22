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


if __name__ == "__main__":
    unittest.main()
