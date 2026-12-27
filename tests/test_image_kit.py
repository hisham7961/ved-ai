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

    def test_a_page_built_on_a_preview_scene_is_refused(self):
        self.app(True); page = self.f.with_suffix('.html'); pair = '<svg data-app="APPLE"><svg data-app="PLAY">'
        for kind in ('pre', 'pbg', 'ptall'): page.write_text(pair + f'<div style="background:url(file:///x/b/car.rb.k5.{kind}.png)">'); self.no('معاينة', 'p', 'story', self.f)
        page.write_text(pair + '<div style="background:url(file:///x/b/car.rb.k5.tall.png)">'); self.assertTrue(K.ready('p', 'story', self.f))

    def test_a_scheduled_work_is_not_changed(self):
        home = self.f.parent / 'p'; home.mkdir(); (home / 'calendar.json').write_text('{"slots": [{"item": "x-story", "lang": "ar", "state": "scheduled"}, {"item": "y-story", "lang": "ar", "state": "planned"}]}')
        ask = lambda item, lang: K.badges.booked('p', item, lang, self.f.parent)
        self.assertTrue(ask('x-story', 'ar')); self.assertFalse(ask('x-story', 'en')); self.assertFalse(ask('y-story', 'ar')); self.assertFalse(K.badges.booked('none', 'x-story', 'ar', self.f.parent))
        with patch.object(K.board, 'state', lambda: self.f.parent), self.assertRaises(SystemExit) as e: K.main(['p', 'x', 'story', str(self.f), '--title', 't', '--dry'])
        self.assertIn('المجدول لا يُعدَّل', str(e.exception))

    def test_a_delivered_version_is_never_reused(self):
        rows = [{'name': 'p-x-story-ar-v1.png'}, {'name': 'p-x-story-ar-v3.png'}]; self.assertEqual(K.name_for(rows, 'p', 'x', 'story', 0), 'p-x-story-ar-v4.png'); self.assertEqual(K.name_for(rows, 'p', 'x', 'carousel', 2), 'p-x-carousel-ar-02-v1.png')

    def test_a_delivered_picture_has_its_board_thumb_at_once(self):
        import board_media as M
        from tools import meter
        with patch.object(meter, 'STATE', self.f.parent): self.assertTrue(K.thumb(self.f, 'a' * 64).is_file()); self.assertTrue(M.Shelf(0).kept('picture', 'a' * 64))


class Build(unittest.TestCase):
    def test_the_board_is_built_again_when_a_thumb_is_missing(self):
        import publish_board as B
        from types import SimpleNamespace as N
        ran = []
        def run(cmd, **k): ran.append(cmd[1]); return N(returncode=0, stderr='', stdout='بقي 7 بلا لقطة' if len(ran) == 1 else 'تم')
        with patch.object(B.subprocess, 'run', run): B.build()
        self.assertEqual(ran, ['board.py', 'board_media.py', 'board.py'])
