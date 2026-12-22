import importlib, os, unittest
os.environ.setdefault('STUDIO_PROJECT', 'lynomia-chat')
O = importlib.import_module('drive_organise')


class CarouselLayout(unittest.TestCase):
    def test_prefix_is_dropped_once(self):
        self.assertEqual(O.deck_name('carousel-key-ring-ar'), 'key-ring-ar'); self.assertEqual(O.deck_name('بشرتك تنشف كل شتاء'), 'بشرتك تنشف كل شتاء'); self.assertEqual(O.deck_name('carousel-carousel-x'), 'carousel-x')

    def test_only_carousel_folders_move_and_each_project_keeps_its_own(self):
        tree = {'b': {'images': [dict(id='1', name='carousel-a-ar'), dict(id='2', name='نسخ سابقة')]}, 'a': {'images': [dict(id='3', name='carousel-a-ar')], 'old': [dict(id='4', name='carousel-z-ar')]}, 'c': {}}
        self.assertEqual(O.deck_moves(tree), [('a', 'images', '3', 'carousel-a-ar', 'a-ar'), ('a', 'old', '4', 'carousel-z-ar', 'z-ar'), ('b', 'images', '1', 'carousel-a-ar', 'a-ar')])


if __name__ == '__main__': unittest.main()
