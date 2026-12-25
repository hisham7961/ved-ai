import json, os, pathlib, tempfile, time, unittest
from unittest import mock

import line

NAP = time.sleep


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); root = pathlib.Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup); self.root = root; self.calls = []
        for k, v in {'ROOT': root, 'LINE': root / '.studio-local/line', 'FAMILY': root / 'motion/src/family'}.items():
            p = mock.patch.object(line, k, v); p.start(); self.addCleanup(p.stop)
        p = mock.patch.object(line.time, 'sleep', lambda s: self.calls.append(['نوم', s])); p.start(); self.addCleanup(p.stop)
        p = mock.patch.object(line, 'run', self.run_fake); p.start(); self.addCleanup(p.stop)
        self.fail, self.said = {}, {}

    def film(self, p='demo', v='one'):
        d = self.root / '.studio-local/projects' / p / 'videos' / v; (d / 'edit').mkdir(parents=True); (d / 'export').mkdir()
        (d / 'edit/creative.json').write_text('{}'); return d

    def run_fake(self, args, project='', **kw):
        a = [str(x) for x in args]; self.calls.append(a); tool = a[1]
        if self.fail.get(tool, 0) > 0: self.fail[tool] -= 1; return 1, self.said.get(tool, 'تعطّل')
        if tool == 'remotion_build.py' and a[4] != 'plan': (self.root / '.studio-local/projects' / project / 'videos' / a[2] / 'export' / f'{a[4]}.mp4').write_text('v')
        if tool == 'normalise.py': pathlib.Path(a[3]).write_text('v')
        return 0, self.said.get(tool, '')

    def done(self, tool): return [c for c in self.calls if len(c) > 1 and c[1] == tool]


class Log(Base):
    def test_state_comes_from_the_log_alone_and_keeps_queue_order(self):
        for p, v in (('a', 'x'), ('a', 'y'), ('b', 'z')): line.log('add', p, v, cut='cut-01')
        line.log('start', 'a', 'x', cut='cut-01', attempt=1); line.log('rendered', 'a', 'x', cut='cut-01')
        self.assertEqual([(w, j['stage']) for w, j in line.jobs().items()], [(('a', 'x'), 'rendered'), (('a', 'y'), 'queued'), (('b', 'z'), 'queued')])
        self.assertEqual(line.due(('queued', 'start'))[0], ('a', 'y'))

    def test_a_render_cut_short_is_picked_again(self):
        line.log('add', 'a', 'x', cut='cut-01'); line.log('start', 'a', 'x', cut='cut-01', attempt=1)
        self.assertEqual(line.due(('queued', 'start'))[0], ('a', 'x'))

    def test_a_broken_line_does_not_stop_the_queue(self):
        line.log('add', 'a', 'x', cut='cut-01')
        with (line.LINE / 'log.jsonl').open('a') as f: f.write('{"at": "2026-12-22T0')
        self.assertEqual(len(line.jobs()), 1)

    def test_a_second_cut_starts_over_at_the_end_of_the_queue(self):
        line.log('add', 'a', 'x', cut='cut-01'); line.log('failed', 'a', 'x', cut='cut-01', why='…'); line.log('add', 'a', 'y', cut='cut-01'); line.log('add', 'a', 'x', cut='cut-02')
        self.assertEqual(list(line.jobs()), [('a', 'y'), ('a', 'x')]); self.assertEqual(line.jobs()[('a', 'x')], {'stage': 'queued', 'cut': 'cut-02', 'take': 'take-01', 'at': mock.ANY})


class Work(Base):
    def test_render_tries_again_then_says_why(self):
        self.film(); self.fail['remotion_build.py'] = 2; line.log('add', 'demo', 'one', cut='cut-01')
        self.assertTrue(line.step('render')); self.assertEqual(line.jobs()[('demo', 'one')]['stage'], 'rendered'); self.assertEqual(len(self.done('remotion_build.py')), 3)
        self.film(v='two'); self.fail['remotion_build.py'] = 9; self.said['remotion_build.py'] = 'أول\nقفل متغيّر مغلق'; line.log('add', 'demo', 'two', cut='cut-01'); line.step('render')
        j = line.jobs()[('demo', 'two')]; self.assertEqual(j['stage'], 'failed'); self.assertIn('قفل', j['why'])

    def test_a_ready_file_is_never_rendered_twice(self):
        d = self.film(); (d / 'export/cut-01.mp4').write_text('v'); line.render('demo', 'one'); self.assertEqual(self.done('remotion_build.py'), []); self.assertEqual(line.jobs()[('demo', 'one')]['stage'], 'rendered')

    def test_check_lowers_the_target_and_reads_the_results(self):
        d = self.film(); (d / 'export/cut-01.mp4').write_text('v'); self.fail['normalise.py'] = 1
        self.said.update({'review_av.py': '{"coverage": 0.97}', 'check_brand.py': 'النتيجة: 0 رفض', 'tools/check_edges.py': 'بعد -14.1 LUFS'})
        line.log('add', 'demo', 'one', cut='cut-01'); line.log('rendered', 'demo', 'one', cut='cut-01'); self.assertTrue(line.step('check'))
        j = line.jobs()[('demo', 'one')]; self.assertEqual((j['stage'], j['coverage'], j['brand'], j['loud']), ('checked', '0.97', '0 رفض', '-14.1')); self.assertEqual([c[-2:] for c in self.done('normalise.py')][1], ['--target', '-14.6'])

    def test_no_sound_level_no_check(self):
        d = self.film(); (d / 'export/cut-01.mp4').write_text('v'); self.fail['normalise.py'] = 9; self.assertEqual(line.inspect('demo', 'one')['kind'], 'failed'); self.assertEqual(self.done('review_av.py'), [])


class Hand(Base):
    def ready(self, v='one'):
        d = self.film(v=v); (d / 'export/cut-01-lufs.mp4').write_text('v'); line.log('add', 'demo', v, cut='cut-01'); return d

    def test_nothing_leaves_before_it_is_checked_and_asked_for(self):
        self.ready(); line.log('rendered', 'demo', 'one', cut='cut-01'); self.assertFalse(line.step('deliver'))
        with self.assertRaises(SystemExit): line.main(['deliver', 'demo', 'one', 'ملاحظة'])
        line.log('checked', 'demo', 'one', cut='cut-01'); self.assertFalse(line.step('deliver')); self.assertEqual(self.done('deliver.py'), [])
        line.main(['deliver', 'demo', 'one', 'ملاحظة']); self.assertTrue(line.step('deliver'))
        self.assertEqual(self.done('deliver.py')[0][2:], ['one', 'cut-01-lufs', 'demo-one-ar-v1.mp4', 'ملاحظة', 'ar']); self.assertTrue((self.root / '.studio-local/chat/demo-one-ar-v1.mp4').is_file())
        self.assertFalse(line.step('deliver')); self.assertEqual(line.jobs()[('demo', 'one')]['stage'], 'delivered')

    def test_version_follows_the_last_receipt_and_language_the_suffix(self):
        r = self.root / 'studio-state/demo/receipts/one'; r.mkdir(parents=True)
        for n in ('demo-one-ar-v1.mp4.json', 'demo-one-ar-v2.mp4.json', 'demo-one-en-v4.mp4.json', 'demo-one-more-ar-v9.mp4.json'): (r / n).write_text('{}')
        self.assertEqual(line.named('demo', 'one'), ('demo-one-ar-v3.mp4', 'ar')); self.assertEqual(line.named('demo', 'one-en'), ('demo-one-en-v5.mp4', 'en')); self.assertEqual(line.named('demo', 'two')[0], 'demo-two-ar-v1.mp4')

    def test_a_refused_delivery_stays_and_can_be_asked_again(self):
        self.ready(); line.log('checked', 'demo', 'one', cut='cut-01'); self.fail['deliver.py'] = 1; self.said['deliver.py'] = 'توقف: الدقّة أقل'
        line.main(['deliver', 'demo', 'one', 'م']); line.step('deliver'); j = line.jobs()[('demo', 'one')]; self.assertEqual(j['stage'], 'refused'); self.assertIn('الدقّة', j['why']); self.assertNotIn('ask', j)
        line.main(['deliver', 'demo', 'one', 'م']); line.step('deliver'); self.assertEqual(line.jobs()[('demo', 'one')]['stage'], 'delivered')


class Link(Base):
    INDEX = "import {ONE} from './one';\nimport {frame} from './x';\nconst ART: Record<string, Scene> = {...ONE};\n"

    def setUp(self):
        super().setUp(); line.FAMILY.mkdir(parents=True); self.f = line.FAMILY / 'index.ts'; self.f.write_text(self.INDEX)
        for n in ('one', 'two'): (line.FAMILY / f'{n}.ts').write_text('')

    def test_link_adds_import_and_scenes_once(self):
        line.link(['two:TWO']); t = self.f.read_text(); self.assertIn("import {TWO} from './two';", t); self.assertIn('{...ONE, ...TWO}', t); line.link(['two:TWO']); self.assertEqual(self.f.read_text(), t)

    def test_a_clash_puts_the_file_back(self):
        self.fail['motion/scenes.mjs'] = 1
        with self.assertRaises(SystemExit): line.link(['two:TWO'])
        self.assertEqual(self.f.read_text(), self.INDEX)

    def test_a_missing_module_is_refused(self):
        with self.assertRaises(SystemExit): line.link(['none:NONE'])
        self.assertEqual(self.f.read_text(), self.INDEX)


class Add(Base):
    def test_add_refuses_a_cut_that_exists_or_a_film_without_script(self):
        d = self.film(); (d / 'export/cut-01.mp4').write_text('v')
        for a in (['add', 'demo', 'one'], ['add', 'demo', 'nothing']):
            with self.assertRaises(SystemExit): line.main(a)
        self.assertEqual(line.main(['add', 'demo', 'one', '--cut', 'cut-02', '--take', 'take-02']), 0); self.assertEqual([line.jobs()[('demo', 'one')][k] for k in ('cut', 'take')], ['cut-02', 'take-02'])



class Job(Base):
    """الأمر الطويل: يعمل منفصلاً، ولا يحبس النداء حتى تموت الذاكرة المؤقتة."""
    def setUp(self):
        super().setUp(); self.said = []; p = mock.patch.object(line.time, 'sleep', NAP); p.start(); self.addCleanup(p.stop); self.show = mock.patch('builtins.print', lambda *a, **k: self.said.append(' '.join(map(str, a)))); self.show.start(); self.addCleanup(self.show.stop)

    def test_a_long_command_gives_the_call_back_then_finishes(self):
        with mock.patch.object(line, 'HOLD', .6):
            began = time.time(); self.assertEqual(line.job('slow', 'echo بدأ; sleep 2; echo خلص'), 0); self.assertLess(time.time() - began, 1.9)
            self.assertIn('يعمل: slow', self.said[-1]); self.assertIn('line.py job slow', self.said[-1])
            for _ in range(8):
                line.job('slow')
                if 'تمّ' in self.said[-1]: break
        self.assertIn('تمّ: slow · رمز 0', self.said[-1]); self.assertIn('خلص', self.said[-1])

    def test_a_failure_keeps_its_code_and_last_words(self):
        self.assertEqual(line.job('bad', 'echo السبب; exit 3'), 3); self.assertIn('فشل: bad · رمز 3', self.said[-1]); self.assertIn('السبب', self.said[-1]); self.assertIn('jobs/bad.log', self.said[-1])

    def test_a_killed_command_is_said_not_waited_for(self):
        with mock.patch.object(line, 'HOLD', .4): line.job('cut', 'sleep 30')
        pid = json.loads((line.LINE / 'jobs/cut.json').read_text())['pid']; os.killpg(pid, 9); os.waitpid(pid, 0)
        self.assertEqual(line.job('cut'), 1); self.assertIn('انقطع: cut', self.said[-1])

    def test_a_name_in_use_or_unknown_or_unsafe_is_refused(self):
        with mock.patch.object(line, 'HOLD', .3):
            line.job('one', 'sleep 3')
            with self.assertRaises(SystemExit): line.job('one', 'echo آخر')
            line.job('one', 'sleep 3')
        for bad in ('ghost', '../x', 'A b'):
            with self.assertRaises(SystemExit): line.job(bad)
        self.assertLess(line.HOLD, 300 - 45)      # تبقى للنموذج مهلة يكتب فيها نداءه التالي قبل الخمس

if __name__ == '__main__':
    unittest.main()
