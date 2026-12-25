import json, tempfile, unittest
from pathlib import Path
import trends


def sig(**k): return dict(dict(title='عنوان', what='وصف', strength='مؤكد', url='https://example.org/a', date='2026-12-20', idea='فكرة', recheck='2027-01-05', verdict='ثابت'), **k)
def day(*s, projects=('demo',), at='2026-12-22'): return dict(date=at, trends=[dict(projects=list(projects), market='سوق', searched=['عبارة'], signals=list(s), dates=[])])


class Trends(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.s = Path(self.t.name); (self.s / 'demo').mkdir(); self.f = self.s / 'demo' / 'board.json'
        self.f.write_text(json.dumps(dict(name='x', notes=[dict(kind='plan', title='خطة', text='', date='2026-12-01', url='')])), encoding='utf-8')
    def tearDown(self): self.t.cleanup()
    def notes(self): return json.loads(self.f.read_text(encoding='utf-8'))['notes']

    def test_saves_to_board_and_role_file_and_keeps_other_notes(self):
        self.assertEqual(trends.save(day(sig()), self.s), {'demo': 1}); n = self.notes(); self.assertEqual([x['kind'] for x in n], ['plan', 'trend'])
        self.assertIn('مؤكد', n[1]['text']); self.assertIn('https://example.org/a', (self.s / 'demo/roles/trends.md').read_text(encoding='utf-8'))

    def test_second_save_same_day_does_not_repeat(self):
        for _ in (1, 2): trends.save(day(sig()), self.s)
        self.assertEqual(len(self.notes()), 2); self.assertEqual((self.s / 'demo/roles/trends.md').read_text(encoding='utf-8').count('## 2026-12-22'), 1)

    def test_refuted_dropped_weak_downgraded_unopened_off_board(self):
        trends.save(day(sig(title='أ', verdict='لا يثبت'), sig(title='ب', verdict='أضعف مما قيل'), sig(title='ج', verdict='تعذّر الفتح')), self.s); t = [x for x in self.notes() if x['kind'] == 'trend']
        self.assertEqual([x['title'] for x in t], ['ب']); self.assertTrue(t[0]['text'].startswith('إشارة'))
        kept = json.loads((self.s / 'studio-overview/trends/2026-12-22.json').read_text(encoding='utf-8'))['trends'][0]['signals']; self.assertEqual([x['title'] for x in kept], ['ب', 'ج']); self.assertEqual(kept[1]['strength'], 'فرضية')

    def test_search_backed_signal_reaches_board_as_signal_not_confirmed(self):
        trends.save(day(sig(verdict='مؤيّد بالبحث')), self.s); self.assertTrue([x for x in self.notes() if x['kind'] == 'trend'][0]['text'].startswith('إشارة'))

    def test_rejects_bad_rows(self):
        for bad in (dict(url='http://example.org'), dict(url=''), dict(strength='رائج'), dict(recheck='2026-12-22'), dict(recheck='قريباً'), dict(title=' '), dict(verdict=None), dict(verdict='أكيد')):
            with self.subTest(bad), self.assertRaises(ValueError): trends.save(day(sig(**bad)), self.s)
        with self.assertRaises(ValueError): trends.save(day(sig(), projects=('nobody',)), self.s)
        self.assertEqual(len(self.notes()), 1)

    def test_board_keeps_newest_only(self):
        trends.save(day(*[sig(title=f'ق{i}') for i in range(10)]), self.s); trends.save(day(*[sig(title=f'ج{i}') for i in range(6)], at='2026-12-23'), self.s); t = [x['title'] for x in self.notes() if x['kind'] == 'trend']
        self.assertEqual(len(t), trends.KEEP); self.assertEqual(t[:6], [f'ج{i}' for i in range(6)])

    def test_long_idea_is_never_cut_and_too_long_is_refused(self):
        long = 'مشهد ' * 180 + 'النهاية'; trends.save(day(sig(idea=long)), self.s); n = [x for x in self.notes() if x['kind'] == 'trend'][0]
        self.assertTrue(n['text'].endswith('النهاية')); self.assertEqual((n['idea'], n['what'], n['strength'], n['until']), (long, 'وصف', 'مؤكد', '2027-01-05'))
        with self.assertRaises(ValueError): trends.save(day(sig(idea='كلمة ' * 400)), self.s)

    def test_own_market_comes_before_shared_and_bad_project_writes_nothing(self):
        d = dict(date='2026-12-22', trends=[dict(projects=['demo'], market='سوق', signals=[sig(title='خاص')]), dict(projects=['demo'], market='صيغ', signals=[sig(title='مشترك')])])
        trends.save(d, self.s); self.assertEqual([x['title'] for x in self.notes() if x['kind'] == 'trend'], ['خاص', 'مشترك'])
        with self.assertRaises(ValueError): trends.save(day(sig(title='جديد'), projects=('demo', 'nobody'), at='2026-12-24'), self.s)
        self.assertFalse((self.s / 'studio-overview/trends/2026-12-24.json').exists()); self.assertNotIn('جديد', [x['title'] for x in self.notes()])

    def test_due_splits_by_recheck_date(self):
        trends.save(day(sig(title='قريب', recheck='2026-12-25'), sig(title='بعيد', recheck='2027-02-01')), self.s); a, b = trends.due('2026-12-26', self.s)
        self.assertEqual([x[2] for x in a], ['قريب']); self.assertEqual([x[2] for x in b], ['بعيد'])

    def test_a_rechecked_or_ended_signal_does_not_come_back_every_day(self):
        u = 'https://example.org/'
        trends.save(day(sig(title='موجة', url=u + 'cold', recheck='2026-12-23'), sig(title='بدر', url=u + 'moon', recheck='2026-12-23'), sig(title='غبار', url=u + 'dust', recheck='2026-12-23')), self.s)
        self.assertEqual(len(trends.due('2026-12-24', self.s)[0]), 3)
        new = dict(day(sig(title='موجة ثانية', url=u + 'cold', recheck='2026-12-28'), at='2026-12-24'), ended=[dict(url=u + 'moon', why='مضى موعده')]); trends.save(new, self.s)
        a, b = trends.due('2026-12-24', self.s); self.assertEqual([x[2] for x in a], ['غبار']); self.assertEqual([x[2] for x in b], ['موجة ثانية'])
        self.assertNotIn('بدر', [n['title'] for n in self.notes()]); self.assertIn('غبار', [n['title'] for n in self.notes()])
        for bad in ([u + 'moon'], [dict(url=u + 'moon')], [dict(url='moon', why='x')]):
            with self.assertRaises(ValueError): trends.save(dict(new, ended=bad), self.s)

    def test_ended_leaves_the_board_of_a_project_with_nothing_new(self):
        trends.save(day(sig(title='بدر')), self.s); (self.s / 'other').mkdir(); (self.s / 'other/board.json').write_text(json.dumps(dict(name='y', notes=[])), encoding='utf-8')
        trends.save(dict(day(sig(title='جديد', url='https://example.org/new'), projects=('other',), at='2026-12-23'), ended=[dict(url='https://example.org/a', why='مضى')]), self.s)
        self.assertEqual([n['title'] for n in self.notes()], ['خطة'])


class Craft(unittest.TestCase):
    row = dict(title='كوب ينسكب ببطء', maker='مثال', medium='film', url='https://example.org/ad', opened='2026-12-23', seen='لقطة واحدة بلا قطع', principle='السائل يحكي القوام قبل أي كلمة', ours='قطرة سيروم على حجر', leave='الموسيقى والعبارة والعبوة', fits=['product'])

    def test_a_study_needs_an_opened_page_a_principle_and_what_we_leave(self):
        got = trends.craft_check([self.row]); self.assertEqual((got[0]['id'], got[0]['used']), ('craft-example-org-ad', []))
        for bad in (dict(leave=''), dict(principle=''), dict(url='http://example.org/ad'), dict(medium='poster'), dict(opened='أمس'), dict(fits='product'), dict(ours='x' * 401)):
            with self.assertRaises(ValueError): trends.craft_check([{**self.row, **bad}])
        for again in (self.row, {**self.row, 'url': 'https://example.org/ad/'}):
            with self.assertRaises(ValueError): trends.craft_check([again], got)

    def test_studies_are_kept_newest_first(self):
        with tempfile.TemporaryDirectory() as d:
            s = Path(d); trends.craft_save(trends.craft_check([self.row]), s); two = trends.craft_check([{**self.row, 'url': 'https://example.org/two'}], trends.craft(s)); trends.craft_save(two + trends.craft(s), s)
            self.assertEqual([x['url'][-3:] for x in trends.craft(s)], ['two', '/ad'])


if __name__ == '__main__': unittest.main()
