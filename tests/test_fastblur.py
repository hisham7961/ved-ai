"""الضباب السريع lux/fastblur.py يطابق cv2.GaussianBlur: وهج ضيّق وواسع، وحافة، وصورة رمادية. بلا شبكة."""
import importlib.util, unittest
from pathlib import Path

try: import cv2, numpy as np
except ImportError: cv2 = None

ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(cv2, 'cv2 غير مثبّتة هنا (موجودة في بيئة محرك المشاهد)')
class FastBlur(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        spec = importlib.util.spec_from_file_location('fastblur', ROOT / 'lux/fastblur.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); cls.G = staticmethod(mod.G)
        rng = np.random.default_rng(1); x = np.zeros((960, 540, 3), np.float32)
        for _ in range(40): cv2.circle(x, (int(rng.integers(0, 540)), int(rng.integers(0, 960))), int(rng.integers(3, 26)), tuple(float(v) for v in rng.uniform(.02, .12, 3)), -1)      # وهج عند الحافة أيضاً
        cls.x = x

    def same(self, x, s):
        d = np.abs(cv2.GaussianBlur(x, (0, 0), s) - self.G(x, (0, 0), s)) * 255
        self.assertLess(float(d.max()), 1.0, f'σ {s}'); self.assertEqual(self.G(x, (0, 0), s).shape, x.shape)

    def test_wide_glow_matches_within_one_level(self):
        for s in (10, 24, 45): self.same(self.x, s)

    def test_small_radius_is_the_original(self):
        self.assertTrue(np.array_equal(self.G(self.x, (0, 0), 1.6), cv2.GaussianBlur(self.x, (0, 0), 1.6)))

    def test_grey_image(self): self.same(self.x[..., 0], 24)

    def test_a_bright_picture_matches_up_to_its_edges(self):
        rng = np.random.default_rng(2); y = np.linspace(.35, .95, 961, dtype=np.float32)[:, None, None] * np.ones((1, 541, 3), np.float32)      # مقاس لا يقبل القسمة على عامل التصغير
        for i in range(24): cv2.rectangle(y, (int(rng.integers(0, 540)), int(rng.integers(0, 960))), (int(rng.integers(0, 540)), int(rng.integers(0, 960))), tuple(float(v) for v in rng.uniform(.1, 1, 3)), 3)
        for s in (18, 40, 90): self.same(y, s)


if __name__ == '__main__': unittest.main()
