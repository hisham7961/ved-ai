"""استثناء الحدّ السفلي في المشهد الواقعي رقم مقيس لا جملة مكتوبة (٢٠٢٦-١٢-٢٤: رابط سُلّم تحت الخط بجملة تقول إنه فوقه)."""
import json, pathlib, sys, tempfile, unittest
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from tools import text_low


class TextLow(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.d = pathlib.Path(t.name)
        self.film = self.d / 'f.mp4'; self.film.write_bytes(b'one'); self.rec = self.d / 'text-low.json'

    def layer(self, name, bottom):
        im = Image.new('RGBA', (108, 192)); ImageDraw.Draw(im).rectangle((20, bottom - 8, 80, bottom - 1), fill=(0, 0, 0, 255))
        p = self.d / name; im.save(p); return p

    def save(self, *layers): self.rec.write_text(json.dumps(text_low.measure(self.film, layers)))

    def test_link_below_the_line_is_refused_and_named(self):
        self.save(self.layer('title.png', 40), self.layer('link.png', 168))
        why = text_low.verdict(self.film, self.rec); self.assertIn('link.png', why)

    def test_text_above_the_line_passes(self):
        self.save(self.layer('title.png', 40), self.layer('link.png', 157)); self.assertEqual(text_low.verdict(self.film, self.rec), '')

    def test_no_measure_no_delivery(self): self.assertIn('بلا قياس', text_low.verdict(self.film, self.rec))

    def test_measure_of_another_cut_is_refused(self):
        self.save(self.layer('title.png', 40)); self.film.write_bytes(b'two'); self.assertIn('نسخة أخرى', text_low.verdict(self.film, self.rec))

    def test_broken_record_is_refused(self): self.rec.write_text('{}'); self.assertIn('تالف', text_low.verdict(self.film, self.rec))

    def test_deliver_asks_for_it_before_upload(self):
        t = (ROOT / 'deliver.py').read_text(encoding='utf-8'); self.assertLess(t.index('text_low.verdict(src, record)'), t.index('data = src.read_bytes()') if 'data = src.read_bytes()' in t else len(t))


if __name__ == '__main__': unittest.main()
