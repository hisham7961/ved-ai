"""فحص شارتي المتجرين في سجل الصور. كله على مجلد مؤقّت، بلا شبكة ولا مسّ للسجل الحقيقي."""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import badges as B


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup); self.state = Path(self.tmp.name)
        self.ident('shop', app={'ar': 'التطبيق'}); self.ident('agent')

    def ident(self, name, **k):
        f = self.state / name / 'family.json'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(dict(skin='x', **k)), encoding='utf-8')

    def rows(self, *rows):
        (self.state / 'images.json').write_text(json.dumps([dict(dict(project='shop', kind='poster', lang='ar', topic='t'), **r) for r in rows]), encoding='utf-8')

    def test_single_images_need_the_pair(self):
        self.rows(dict(name='a'), dict(name='b', kind='story'), dict(name='c', badges=True), dict(name='d', kind='story', badges=True))
        self.assertEqual(B.missing(self.state), ['a', 'b'])

    def test_only_the_last_slide_of_a_deck(self):
        self.rows(*[dict(name=f's-0{i}', kind='carousel') for i in (1, 3, 2)])
        self.assertEqual(B.missing(self.state), ['s-03'])
        self.assertEqual(B.mark(['s-03'], self.state), 1); self.assertEqual(B.missing(self.state), [])

    def test_two_languages_are_two_decks(self):
        self.rows(dict(name='ar-02', kind='carousel', badges=True), dict(name='ar-01', kind='carousel'), dict(name='en-02', kind='carousel', lang='en'), dict(name='en-01', kind='carousel', lang='en'))
        self.assertEqual(B.missing(self.state), ['en-02'])

    def test_what_stays_out(self):
        self.rows(dict(name='old', archived='2026-12-23'), dict(name='explain', kind='explainer'), dict(name='cover', kind='cover'), dict(name='agent', project='agent'), dict(name='nobody', project='gone'))
        self.assertEqual(B.missing(self.state), [])

    def test_mark_refuses_a_name_it_does_not_know(self):
        self.rows(dict(name='a'))
        with self.assertRaises(SystemExit):
            B.mark(['a', 'zzz'], self.state)
        self.assertEqual(B.missing(self.state), ['a'])

    def test_no_register_is_not_a_failure(self):
        self.assertEqual(B.missing(self.state), [])


if __name__ == '__main__':
    unittest.main()
