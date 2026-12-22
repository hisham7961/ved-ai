"""حزمة الفيلم: الأسطر تنكسر بمعناها، والترجمة تُقرأ ولا تتراكب، والغلاف يبقى داخل قصّ الشبكة."""
import json, os, pathlib, re, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
os.environ.setdefault('STUDIO_PROJECT', 'studio-test')
import film_kit as K

PLAN = {'fps': 60, 'frames': 60 * 12, 'sign': 2.0, 'lang': 'ar', 'captions': ['عنوان أول', 'عنوان ثاني'],
        'cues': [{'start': 0, 'end': 4}, {'start': 4, 'end': 10}], 'beats': [{'art': 'a'}, {'art': 'b'}],
        'words': [[{'w': 'باب', 's': .2}, {'w': 'ثم', 's': 1}, {'w': 'باب', 's': 3}], [{'w': 'كلمة', 's': 4.01}]],
        'phrases': [{'t': 'جملة قصيرة', 's': 0, 'e': .4}, {'t': 'جملة تأتي بسرعة', 's': .9, 'e': 3},
                    {'t': 'جملة أطول من سطر واحد على شاشة الهاتف، ولهذا تنقسم على سطرين', 's': 4, 'e': 6}]}
SPEC = {'scenes': [{'caption': 'عنوان أول', 'line': 'بابٌ، ثم باب.'}, {'caption': 'عنوان ثاني', 'line': 'كلمة.'}]}


class Kit(unittest.TestCase):
    def test_a_line_breaks_at_its_pause_first(self):
        self.assertEqual(K.rows('معه كاميرا، ومفتاح خزنتك'), 'معه كاميرا،\nومفتاح خزنتك')
        self.assertEqual(K.rows('كلمتين بس'), 'كلمتين بس')
        self.assertEqual(K.rows('كسر\nالكاتب نفسه يبقى كما هو'), 'كسر\nالكاتب نفسه يبقى كما هو')

    def test_a_long_line_keeps_whole_sentences_from_its_end(self):
        long = 'أ' * 50 + '. ' + 'ب' * 40 + '. ' + 'ج' * 30 + '.'
        self.assertEqual(K.brief(long), 'ب' * 40 + '. ' + 'ج' * 30)
        self.assertEqual(K.brief('سؤال؟ وجواب.'), 'سؤال؟ وجواب')

    def test_the_closing_card_is_not_part_of_the_last_scene(self):
        s = K.scenes(PLAN, SPEC, {})
        self.assertEqual([x['d'] for x in s], [4, 6])
        self.assertEqual(s[0]['cues']['باب'], .14)      # أول ورود يوقّت الرسمة، لا آخره
        self.assertTrue(all(0 < x['at'] < x['d'] for x in s))

    def test_a_script_changed_after_its_plan_is_refused(self):
        spec = json.loads(json.dumps(SPEC)); spec['scenes'][0]['caption'] = 'عنوان آخر'
        with self.assertRaises(SystemExit): K.scenes(PLAN, spec, {})

    def test_captions_are_readable_and_never_overlap(self):
        sec = lambda t: sum(float(x) * m for x, m in zip(t.replace(',', '.').split(':'), (3600, 60, 1)))
        got = [(sec(a), sec(b), t) for a, b, t in re.findall(r'(\S+) --> (\S+)\n((?:.+\n)+)', K.srt(PLAN))]
        self.assertEqual(len(got), 3)
        for (a, b, _), (c, _, _) in zip(got, got[1:]): self.assertLessEqual(b, c)
        self.assertGreater(got[0][1] - got[0][0], .8)
        self.assertTrue(all(len(r) <= K.ROW for *_, t in got for r in t.strip().split('\n')))

    def test_the_cover_keeps_the_poster_inside_the_grid_crop(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as d:
            a, b = pathlib.Path(d) / 'a.png', pathlib.Path(d) / 'b.png'
            im = Image.new('RGB', (400, 500), '#ffffff'); im.paste('#112233', (0, 0, 400, 10)); im.paste('#445566', (0, 490, 400, 500)); im.save(a)
            K.tall(a, b); c = Image.open(b); w, h = c.size
            self.assertEqual((w, h), (400, 711)); top = (h - 500) // 2
            self.assertEqual((c.getpixel((9, 2)), c.getpixel((9, h - 2))), ((0x11, 0x22, 0x33), (0x44, 0x55, 0x66)))
            crop = (h - w * 4 / 3) / 2
            self.assertLess(crop, top + 500 * .04)      # أعلى 3:4 يقع فوق عنوان البوستر

    def test_a_bare_kit_uploads_beside_the_film_and_opens_no_carousel_folder(self):
        from unittest import mock
        import drive_upload as D, project
        made = []
        with tempfile.TemporaryDirectory() as d, mock.patch.object(K, 'ROOT', pathlib.Path(d)), mock.patch.object(project, 'parent', return_value='home'), \
                mock.patch.object(D, 'access_token', return_value='t'), mock.patch.object(D, 'kind', return_value='image/png'), \
                mock.patch.object(D, 'ensure_folder', side_effect=lambda t, where, name: made.append(name) or name), \
                mock.patch.object(D, 'upload', side_effect=lambda f, where, name, kind: {'match': True, 'files': [{'id': where, 'name': name}], 'localSha256': 'x'}):
            state = pathlib.Path(d) / 'studio-state'; state.mkdir(); (state / 'drive.json').write_text('{"images": "img"}'); kit = pathlib.Path(d) / 'kit'; kit.mkdir()
            self.assertEqual(K.upload('shop', 'film-en', kit, {'lang': 'en', 'cards': []}), 0)
            rows = json.loads((state / 'images.json').read_text())
        self.assertEqual(made, ['film'])
        self.assertEqual([(r['kind'], r['name'], r['fileId']) for r in rows], [('cover', 'shop-film-cover-en-v1.png', 'film')])

    def test_options_need_a_scene_number(self):
        self.assertEqual(K.pairs(['3=سطر\\nثاني', 'cover=غلاف'], '--title'), {'3': 'سطر\nثاني', 'cover': 'غلاف'})
        with self.assertRaises(SystemExit): K.pairs(['بلا رقم'], '--title')

    def test_choices_come_from_the_film_folder_and_the_command_wins(self):
        import argparse, json, pathlib, tempfile
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / 'kit.json'; o = argparse.Namespace(pick='', cover=None, title=[], line=['2=من الأمر'], at=[])
            self.assertEqual(K.choices(f, o), {'title': {}, 'line': {'2': 'من الأمر'}, 'at': {}, 'pick': [], 'cover': 0})
            f.write_text(json.dumps({'pick': [0, 2], 'cover': 2, 'line': {'0': 'سطر\nثاني', '2': 'من الملف'}, 'at': {'2': 1.5}}))
            got = K.choices(f, o); self.assertEqual((got['pick'], got['cover'], got['line'], got['at']), ([0, 2], 2, {'0': 'سطر\nثاني', '2': 'من الأمر'}, {'2': '1.5'}))
            f.write_text(json.dumps({'picks': [0]}))
            with self.assertRaises(SystemExit): K.choices(f, o)


if __name__ == '__main__':
    unittest.main()
