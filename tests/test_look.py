"""ورقة النظر: قصّة بمكانها على أي مقاس، وإطار بثانيته، وحجم لا يتجاوز الحدّ."""
import pathlib, subprocess, tempfile, unittest
from PIL import Image, ImageDraw
from tools import review3 as R


class Look(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.d = pathlib.Path(t.name)

    def page(self, name, width, spot=(540, 960)):
        """أرضية بيضاء ومربّع أحمر ١٠٠×١٠٠ مركزه spot على عرض ١٠٨٠."""
        k = width / 1080; im = Image.new('RGB', (width, int(1920 * k)), 'white'); x, y = spot; ImageDraw.Draw(im).rectangle([int((x - 50) * k), int((y - 50) * k), int((x + 50) * k), int((y + 50) * k)], fill='red'); im.save(self.d / name); return self.d / name

    def red(self, f, x, y): r, g, b = Image.open(f).convert('RGB').getpixel((x, y)); return r > 180 and g < 90 and b < 90

    def test_the_same_crop_lands_on_the_same_thing_at_any_size(self):
        for w in (540, 1080, 2160):
            out, size, n = R.look(self.d / f'o{w}.jpg', [f'{self.page(f"p{w}.png", w)}:490,910,100,100']); self.assertTrue(self.red(out, size[0] // 2, size[1] // 2), w); self.assertTrue(self.red(out, 6, 6), w)

    def test_a_sheet_never_passes_its_limit(self):
        f = self.page('a.png', 2160)
        for n in (1, 2, 5, 11):
            for cap in (600, 1300):
                out, size, guess = R.look(self.d / 'o.jpg', [str(f)] * n, cap); self.assertLessEqual(guess, cap * 1.08, (n, cap)); self.assertGreater(guess, cap * .5, (n, cap)); self.assertLessEqual(max(size), 1700)

    def test_frames_come_at_their_second(self):
        film = self.d / 'f.mp4'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=blue:s=270x480:r=10:d=2', '-f', 'lavfi', '-i', 'color=red:s=270x480:r=10:d=2', '-filter_complex', '[0][1]concat=n=2:v=1', '-pix_fmt', 'yuv420p', str(film)], check=True)
        out, size, _ = R.look(self.d / 'o.jpg', [f'{film}@3:0,0,1080,1920']); self.assertTrue(self.red(out, size[0] // 2, size[1] // 2)); out, size, _ = R.look(self.d / 'p.jpg', [f'{film}@1']); self.assertFalse(self.red(out, size[0] // 2, size[1] // 2))
        self.assertEqual([round(p[1], 1) for p in R.pieces(f'{film}@0-4/4')], [.5, 1.5, 2.5, 3.5])

    def test_a_wrong_request_is_said(self):
        f = self.page('a.png', 540); film = self.d / 'g.mp4'; film.write_bytes(b'x')
        for bad in (str(self.d / 'ghost.png'), f'{f}@3', str(film), f'{f}:0,0,0,50', f'{film}@5-2/4', f'{film}@0-9/90', f'{f}:5000,0,100,100'):
            with self.assertRaises(ValueError, msg=bad): R.look(self.d / 'o.jpg', [bad])


if __name__ == '__main__': unittest.main()
