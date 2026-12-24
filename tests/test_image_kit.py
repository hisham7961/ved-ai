import tempfile, unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import image_kit as K


class Kit(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.f = Path(t.name) / 'post.png'; Image.new('RGB', (2160, 3840)).save(self.f)
    def app(self, has): p = patch.object(K.badges, 'has_app', lambda *a: has); p.start(); self.addCleanup(p.stop)
    def no(self, words, *a, **k):
        with self.assertRaises(SystemExit) as e: K.ready(*a, **k)
        self.assertIn(words, str(e.exception))

    def test_size_and_the_badge_pair(self):
        self.app(True); self.no('المقاس', 'p', 'poster', self.f); self.no('شارة', 'p', 'story', self.f); self.f.with_suffix('.html').write_text('<svg data-app="APPLE">'); self.no('شارة', 'p', 'story', self.f)
        self.f.with_suffix('.html').write_text('<svg data-app="APPLE"><svg data-app="PLAY">'); self.assertTrue(K.ready('p', 'story', self.f))

    def test_no_badge_without_an_app(self): self.app(False); self.assertFalse(K.ready('p', 'story', self.f)); self.f.with_suffix('.html').write_text('<svg data-app="PLAY">'); self.no('بلا تطبيق', 'p', 'story', self.f)

    def test_a_delivered_version_is_never_reused(self):
        rows = [{'name': 'p-x-story-ar-v1.png'}, {'name': 'p-x-story-ar-v3.png'}]; self.assertEqual(K.name_for(rows, 'p', 'x', 'story', 0), 'p-x-story-ar-v4.png'); self.assertEqual(K.name_for(rows, 'p', 'x', 'carousel', 2), 'p-x-carousel-ar-02-v1.png')
