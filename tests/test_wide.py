"""النسخة العريضة: لا تُبنى بلا هيئة ولا بلا صوت الفيلم، وغلافها كلماته قليلة وملفّه خفيف، وتسليمها لا يختلط بالعمودية."""
import contextlib, io, json, os, pathlib, sys, tempfile, unittest
from types import SimpleNamespace as NS
from unittest import mock
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
os.environ['STUDIO_PROJECT'] = os.environ.get('STUDIO_PROJECT') or 'studio-test'
import project
with mock.patch.object(project, 'parent', return_value='home'):
    import deliver, film_kit as K, remotion_build as B, theme


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.root = pathlib.Path(t.name)
        for m in (deliver, K, B, theme): p = mock.patch.object(m, 'ROOT', self.root); p.start(); self.addCleanup(p.stop)

    def write(self, name, data=''):
        f = self.root / name; f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(data) if isinstance(data, bytes) else f.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding='utf-8'); return f

    def said(self, go):
        """ما طبعته الأداة وما رجعت به، ورسالة التوقف إن أوقفت نفسها."""
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            try: code = go()
            except SystemExit as e: code = e.code
        return code, out.getvalue() + (code if isinstance(code, str) else '')


class Build(Base):
    def test_a_wide_cut_needs_its_own_layout_its_own_name_and_the_film_voice(self):
        edit = self.root / 'edit/take-01'; edit.mkdir(parents=True); state = f'studio-state/{B.P}/family.json'
        self.assertIn('العائلة وحدها', B.landscape('proofBeats', edit, 'wide-01'))
        self.assertIn('wide-01', B.landscape('familyBeats', edit, 'cut-01'))
        self.write(state, {'skin': 'rubik'}); self.assertIn('لا هيئة عريضة للهيئة «rubik»', B.landscape('familyBeats', edit, 'wide-01'))
        self.write('motion/src/family/skins/lynomia_wide.ts'); self.write(state, {'skin': 'lynomia'})
        self.assertIn('voice.mp3', B.landscape('familyBeats', edit, 'wide-01'))
        for n in ('voice.mp3', 'timings.json', 'raw-timing.json'): (edit / n).write_text('x')
        self.assertEqual(B.landscape('familyBeats', edit, 'wide-01'), ''); self.assertEqual(B.landscape('familyBeats', edit, 'plan'), '')

    def test_a_wide_name_without_the_switch_stops_before_any_work(self):
        self.write(f'.studio-local/projects/{B.P}/videos/film/edit/creative.json', {'familyBeats': [], 'scenes': []})
        with mock.patch.object(B, 'run', side_effect=AssertionError('لا أمر يُشغَّل')):
            code, out = self.said(lambda: B.main('film', 'take-01', 'wide-01')); self.assertEqual(code, 1); self.assertIn('بلا --wide', out)

    def test_the_closing_card_is_long_enough_for_the_end_screen(self):
        self.assertGreaterEqual(B.WIDE_SIGN, 5 + 1); self.assertLessEqual(B.WIDE_SIGN, 20)


PLAN = {'fps': 60, 'frames': 60 * 15, 'sign': 7.0, 'lang': 'ar', 'shape': 'wide', 'captions': ['بايتة على العتبة', 'وين الاستقبال؟'],
        'cues': [{'start': 0, 'end': 4}, {'start': 4, 'end': 8}], 'beats': [{'art': 'a'}, {'art': 'b'}], 'words': [[{'w': 'باب', 's': .2}], [{'w': 'باب', 's': 4.2}]], 'phrases': []}


class Cover(Base):
    def setUp(self):
        super().setUp(); self.V = '.studio-local/projects/shop/videos/film/'
        self.write('studio-state/shop/family.json', {}); self.write(self.V + 'edit/creative.json', {'scenes': [{'caption': c, 'line': 'سطر.'} for c in PLAN['captions']]})

    def run_kit(self, *a): return self.said(lambda: K.main(['shop', 'film', '--wide', *a]))

    def test_it_asks_for_a_wide_plan_and_three_to_five_words(self):
        self.assertIn('لا نسخة عريضة', self.run_kit('--dry')[1])
        self.write(self.V + 'family-wide-plan.json', PLAN)
        self.assertEqual(self.run_kit('--dry')[0], 0)
        self.assertIn('2 كلمة', self.run_kit('--dry', '--cover', '1')[1]); self.assertIn('6 كلمة', self.run_kit('--dry', '--title', 'cover=وين نامت رسالة عميلك ليلة أمس')[1])
        code, out = self.run_kit('--dry', '--cover', '1', '--title', 'cover=وين  نامت\\nرسالتك؟', '--at', 'cover=2.5'); self.assertEqual(code, 0); self.assertIn('المشهد 1 عند 2.5 ث · وين نامت رسالتك؟', out)
        self.assertIn('لا مشهد برقم 9', self.run_kit('--dry', '--cover', '9')[1]); self.assertIn('ثلاثة أرقام', self.run_kit('--dry', '--focus', '540')[1])

    def test_its_choices_live_in_the_film_folder_and_do_not_break_the_vertical_kit(self):
        self.write(self.V + 'family-wide-plan.json', PLAN); saved = self.write(self.V + 'edit/kit.json', {'pick': [0], 'youtube': {'scene': 1, 'at': 1.5, 'title': 'وين الاستقبال يا جماعة؟', 'focus': [540, 1000, 1.1]}})
        self.assertIn('المشهد 1 عند 1.5 ث · وين الاستقبال يا جماعة؟', self.run_kit('--dry')[1]); self.assertIn('المشهد 0', self.run_kit('--dry', '--cover', '0')[1])
        self.assertEqual(K.choices(saved, NS(pick='', cover=None, title=[], line=[], at=[]))['pick'], [0])
        self.write(self.V + 'edit/kit.json', {'youtube': {'titel': 'x'}}); self.assertIn('حقل غير معروف في youtube: titel', self.run_kit('--dry')[1])

    def test_a_brand_name_stays_in_one_piece_on_the_cover(self):
        import brand_names
        self.write(self.V + 'family-wide-plan.json', PLAN); asked = []
        with mock.patch.object(brand_names, 'names', return_value=['لنوميا شات']), mock.patch.object(K.subprocess, 'run', side_effect=lambda a, **k: asked.append(a) or NS(returncode=1, stdout='', stderr='هنا نقف')):
            self.assertIn('هنا نقف', self.run_kit('--title', 'cover=رسائلك في لنوميا شات')[1])
        self.assertIn('رسائلك في لنوميا\u00a0شات', asked[0])

    def draw(self, args, **k):
        """يحلّ محلّ thumb.mjs: صورة مزدحمة يصعب ضغطها."""
        from PIL import Image
        self.args = args; im = Image.effect_noise((2560, 1440), 60).convert('RGB'); im.save(args[3]); return NS(returncode=0, stdout='رُسم', stderr='')

    def test_the_light_copy_is_under_the_limit_and_upload_needs_the_same_plan(self):
        import drive_upload as D
        from PIL import Image
        self.write(self.V + 'family-wide-plan.json', PLAN); font = pathlib.Path(__file__).resolve().parents[1] / 'motion/fonts/IBMPlexSansArabic-Bold.ttf'
        if not font.is_file(): self.skipTest('خطوط الحركة غير مثبّتة في هذه النسخة')
        self.write('motion/fonts/IBMPlexSansArabic-Bold.ttf', font.read_bytes()); kit = self.root / self.V / 'export/kit-wide'
        with mock.patch.object(K.subprocess, 'run', side_effect=self.draw): code, out = self.run_kit('--focus', '500,980,1.2')
        self.assertEqual(code, 0, out); self.assertEqual(self.args[-1], '500,980,1.2'); self.assertLess((kit / 'youtube.jpg').stat().st_size, K.HEAVY)
        for x in ('png', 'jpg'):
            with Image.open(kit / f'youtube.{x}') as im: self.assertEqual((im.size, im.mode), ((2560, 1440), 'RGB'))
        self.assertTrue((kit / 'sheet.png').is_file())
        names = []; up = lambda f, where, name, kind: names.append((where, name)) or {'match': True, 'files': [{'id': 'i', 'name': name}], 'localSha256': 'x'}
        with mock.patch.object(D, 'access_token', return_value='t'), mock.patch.object(D, 'ensure_folder', side_effect=lambda t, where, name: name), mock.patch.object(D, 'upload', side_effect=up), mock.patch.object(project, 'parent', return_value='home'):
            self.assertEqual(self.run_kit('--upload')[0], 0); self.assertEqual(names, [('film', 'shop-film-youtube-ar-v1.jpg'), ('film', 'shop-film-youtube-ar-v1.png')])
            self.write(self.V + 'family-wide-plan.json', {**PLAN, 'frames': 901}); self.assertIn('لا غلاف مرسوماً من هذه الخطة', self.run_kit('--upload')[1]); self.assertEqual(len(names), 2)


class Deliver(Base):
    def setUp(self):
        super().setUp(); self.V = f'.studio-local/projects/{deliver.P}/videos/film/'; self.size, self.corner, self.sent, self.asked = (2560, 1440), True, [], []
        self.board = self.write(f'studio-state/{deliver.P}/board.json', {'videos': [{'id': 'film', 'version': 'cut-01', 'next': 'x'}]})
        for c in ('wide-01', 'cut-02'): self.write(self.V + f'export/{c}.mp4', c)
        self.write(self.V + 'family-wide-plan.json', {}); self.write(self.V + 'family-plan.json', {})
        for p in (mock.patch.object(deliver.subprocess, 'run', side_effect=self.tool), mock.patch.object(deliver.shutil, 'copy')): p.start(); self.addCleanup(p.stop)

    def tool(self, args, **k):
        self.asked.append([str(a) for a in args]); a, (w, h) = args, self.size
        if a[0] == 'ffprobe': return NS(stdout=json.dumps({'streams': [{'width': w, 'height': h}], 'format': {'duration': '147.5'}}), returncode=0, stderr='')
        if a[1] == 'check_frames.py': return NS(stdout=json.dumps({'size': f'{w}x{h}', 'limit': h if '--guard' in a else h - round(340 * h / 1920), 'frames': [{'at': 1, 'lowest': h - 1 if w > h else 2000, 'spread': 90}]}), returncode=0, stderr='')
        if a[1] == 'motion/safe.mjs': return NS(stdout=json.dumps({'lowest': 928, 'at': 3, 'limit': 1040, 'side': 56, 'corner': self.corner, 'samples': 24, 'ok': self.corner}), returncode=0, stderr='')
        if a[1] == 'check_brand.py': return NS(stdout='', returncode=0, stderr='')
        if a[1] == 'drive_upload.py': self.sent.append(a); return NS(stdout=json.dumps({'match': True, 'drive': {'id': 'file-1'}, 'folder': {}}), returncode=0, stderr='')
        raise AssertionError(a)

    def go(self, cut, name): return self.said(lambda: deliver.main('film', cut, name))

    def test_the_name_says_which_shape_it_is(self):
        code, out = self.go('wide-01', 'shop-film-ar-v1.mp4'); self.assertEqual(code, 1); self.assertIn('عريض', out)
        self.size = (1440, 2560); code, out = self.go('cut-02', 'shop-film-wide-ar-v1.mp4'); self.assertEqual(code, 1); self.assertIn('عمودي', out); self.assertEqual(self.sent, [])

    def test_a_small_or_a_covered_wide_film_is_refused(self):
        self.size = (1920, 1080); code, out = self.go('wide-01', 'shop-film-wide-ar-v1.mp4'); self.assertEqual(code, 1); self.assertIn('2560', out)
        self.size, self.corner = (2560, 1440), False; code, out = self.go('wide-01', 'shop-film-wide-ar-v1.mp4'); self.assertEqual(code, 1); self.assertIn('ركن مدة الفيديو', out); self.assertEqual(self.sent, [])

    def test_a_wide_receipt_never_replaces_the_vertical_one(self):
        before = self.board.read_text(encoding='utf-8'); code, out = self.go('wide-01', 'shop-film-wide-ar-v1.mp4'); self.assertEqual(code, 0, out)
        got = json.loads((self.root / f'studio-state/{deliver.P}/receipts-wide/film/shop-film-wide-ar-v1.mp4.json').read_text(encoding='utf-8')); self.assertEqual((got['shape'], got['seconds'], got['video']), ('wide', 147.5, 'film'))
        self.assertEqual(self.board.read_text(encoding='utf-8'), before); self.assertFalse((self.root / f'studio-state/{deliver.P}/receipts').exists()); self.assertIn('film', self.sent[0])
        self.assertTrue(any('family-wide-plan.json' in x for a in self.asked for x in a)); self.assertFalse(any(x.endswith('/family-plan.json') for a in self.asked for x in a))

    def test_the_colours_are_judged_before_the_closing_card(self):
        """على البطاقة شعار رسمي وشارتان بألوانها هي: لحظة تقع عليها ترفض فيلماً سليماً."""
        self.write(self.V + 'edit/creative.json', {'form': {'surface': 'stage'}})
        for total in (60, 78.5, 100, 112, 119, 147.6):
            with self.subTest(total):
                self.asked.clear(); self.write(self.V + 'family-wide-plan.json', {'frames': round(total * 60), 'fps': 60, 'sign': 7}); code, out = self.go('wide-01', 'shop-film-wide-ar-v1.mp4'); self.assertEqual(code, 0, out)
                a = next(a for a in self.asked if a[1] == 'check_brand.py'); n = int(a[a.index('--frames') + 1]); self.assertLess(total * (n - .5) / n, total - 7); self.assertGreaterEqual(n, min(8, int(total / 14) - 1))
        self.assertEqual(n, 8); self.size = (1440, 2560); self.asked.clear(); code, out = self.go('cut-02', 'shop-film-ar-v2.mp4'); self.assertEqual(code, 0, out)
        self.assertNotIn('--frames', next(a for a in self.asked if a[1] == 'check_brand.py'))

    def test_the_vertical_path_is_as_it_was(self):
        self.size = (1440, 2560); code, out = self.go('cut-02', 'shop-film-ar-v2.mp4'); self.assertEqual(code, 0, out)
        got = json.loads((self.root / f'studio-state/{deliver.P}/receipts/film/shop-film-ar-v2.mp4.json').read_text(encoding='utf-8')); self.assertNotIn('shape', got); self.assertEqual(json.loads(self.board.read_text(encoding='utf-8'))['videos'][0]['version'], 'cut-02')
        self.assertFalse(any('--guard' in a or 'motion/safe.mjs' in a for a in self.asked))


if __name__ == '__main__':
    unittest.main()
