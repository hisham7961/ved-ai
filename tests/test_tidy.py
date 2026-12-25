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


class Twins(unittest.TestCase):
    def test_only_a_passed_over_copy_with_a_live_twin_goes(self):
        """القاعدة: آخر نسخة تبقى، وما ليس على Drive بالبصمة نفسها يبقى ولو كان قديماً."""
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d); box = d / 'projects/demo/videos/film'; img = d / 'images'; [(p).mkdir(parents=True) for p in (box / 'export', box / 'export-old', img, d / 'projects/studio-overview/videos/dashboard/export')]
            F = {'export/final-1.mp4': 9, 'export/final-2.mp4': 8, 'export/final-3.mp4': 7, 'export-old/cut-01.mp4': 9}; put = lambda p, x, h: (p.write_bytes(x), os.utime(p, (time.time() - h * 3600,) * 2))
            for n, h in F.items(): put(box / n, n.encode(), h)
            for n, h in (('a-v1.png', 9), ('a-v2.png', 9), ('b-v1.png', 9), ('c-v1.png', 1), ('c-v2.png', 0)): put(img / n, n.encode(), h)
            for n in ('x-1.mp4', 'x-2.mp4'): put(d / 'projects/studio-overview/videos/dashboard/export' / n, n.encode(), 9)
            on = lambda *p: {tidy.sha(q): q.stat().st_size for q in p}; every = [p for p in d.rglob('*') if p.is_file()]
            self.assertEqual(sorted(p.name for p, _ in tidy.twins(on(*every), d)), ['a-v1.png', 'cut-01.mp4', 'final-1.mp4', 'final-2.mp4'])
            self.assertEqual([p.name for p, _ in tidy.twins(on(box / 'export/final-1.mp4', box / 'export/final-3.mp4'), d)], ['final-1.mp4'])
            self.assertEqual(tidy.twins({}, d), [])

    def test_the_last_image_goes_only_when_its_thumbnail_is_kept(self):
        """اللوحة تعرض المصغّرة، والأصل على Drive. ما لا مصغّرة له، أو عمره أقل من نصف يوم، أو لا توأم له يبقى."""
        import hashlib
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d); img = d / 'images'; box = d / 'thumbs'; img.mkdir(); box.mkdir(); F = {}
            for n, h in (('old-v1.png', 20), ('bare-v1.png', 20), ('new-v1.png', 3), ('lone-v1.png', 20)): F[n] = p = img / n; p.write_bytes(n.encode()); os.utime(p, (time.time() - h * 3600,) * 2)
            for n in ('old-v1.png', 'new-v1.png', 'lone-v1.png'): (box / f"picture-{hashlib.sha256(tidy.sha(F[n]).encode()).hexdigest()[:16]}-9-9.webp").write_bytes(b'x')
            on = {tidy.sha(p): p.stat().st_size for n, p in F.items() if n != 'lone-v1.png'}
            self.assertEqual([p.name for p, _ in tidy.twins(on, d)], ['old-v1.png'])
