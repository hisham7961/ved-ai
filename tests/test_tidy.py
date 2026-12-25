import os, pathlib, tempfile, time, unittest

from tools import tidy


class Bundles(unittest.TestCase):
    def test_only_old_render_bundles_go(self):
        """٢٥ ديسمبر: ثلاث وثلاثون حزمة متروكة أخذت ١٫٧ غ.ب والقرص على وشك أن يوقف Blender."""
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d); names = ('remotion-webpack-bundle-old', 'remotion-webpack-bundle-new', 'other')
            for n in names: (d / n).mkdir(); (d / n / 'a.js').write_text('x')
            for n in ('remotion-webpack-bundle-old', 'other'): os.utime(d / n, (time.time() - 7200,) * 2)
            (d / 'remotion-webpack-bundle-link').symlink_to(d / 'other')
            self.assertEqual([p.name for p in tidy.bundles(d)], ['remotion-webpack-bundle-old'])
