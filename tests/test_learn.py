"""حلقة التحسين: لا يُغلق خطأ بلا اختبار، ولا يُعتمد تحسين بلا قياس، ولا يقيّم أحد نفسه، ولا يختلط مشروعان."""
import json, subprocess, sys
from unittest.mock import patch
import cycle, lab
from tools import learn
from tests.test_lab import Base as Lab


class Base(Lab):
    def setUp(self):
        super().setUp(); self.put('studio-state/other/board.json', '{}'); self.put('studio-state/other/family.json', json.dumps({'brand': {'ar': 'ياسمينة', 'en': 'Yasmina'}}, ensure_ascii=False))
        self.put('tests/__init__.py', ''); self.case('good', 'pass'); self.case('bad', 'self.fail("x")')
    def case(self, name, body): self.put(f'tests/test_{name}.py', f'import unittest\nclass T(unittest.TestCase):\n    def test_it(self): {body}\n')
    def no(self, words, f, *a, **k):
        with self.assertRaises(ValueError) as e: f(*a, **k)
        self.assertIn(words, str(e.exception))
    def slip(self, key='late', **k): return learn.error('add', key, **{**dict(what='العنوان خرج من الإطار', kind='execution', by='reviewer', tags='خط عنوان'), **k})


class Errors(Base):
    def test_closes_only_after_a_fix_and_a_check(self):
        self.slip(); self.no('قبل كتابة إصلاحه', learn.error, 'close', 'late', by='reviewer', test='tests.test_good')
        self.no('سبب جذري', learn.error, 'fix', 'late', fix='قياس', by='designer'); learn.error('fix', 'late', cause='خط أعرض', fix='قياس العرض', by='designer')
        self.no('بلا إعادة اختبار', learn.error, 'close', 'late', by='reviewer'); self.no('لا يشهد', learn.error, 'close', 'late', by='designer', proof='tests/test_good.py', note='سليم'); self.no('ملف موجود', learn.error, 'close', 'late', by='reviewer', proof='none.png', note='x')
        self.assertEqual(learn.error('close', 'late', by='reviewer', test='tests.test_good')['state'], 'closed'); self.assertTrue(learn.load()['errors'][0]['tries'][0]['ok'])

    def test_a_failing_or_empty_test_keeps_it_open(self):
        self.slip(cause='س', fix='ص'); self.no('بقي مفتوحاً', learn.error, 'close', 'late', by='editor', test='tests.test_bad'); self.assertEqual(learn.load()['errors'][0]['state'], 'open')
        self.put('tests/test_none.py', ''); self.no('بقي مفتوحاً', learn.error, 'close', 'late', by='editor', test='tests.test_none'); self.no('مجلد tests', learn.error, 'close', 'late', by='editor', test='os.system')

    def test_seen_twice_needs_an_automatic_test(self):
        self.slip(cause='س', fix='ص'); learn.error('again', 'late', what='رجع'); self.no('السابق لم يكفِ', learn.error, 'close', 'late', by='editor', test='tests.test_good'); learn.error('fix', 'late', fix='أقوى', by='designer')
        self.no('تكرّر 2', learn.error, 'close', 'late', by='editor', proof='tests/test_good.py', note='سليم'); learn.error('close', 'late', by='editor', test='tests.test_good')

    def test_an_empty_script_a_folder_or_an_expected_failure_proves_nothing(self):
        self.slip(cause='س', fix='ص', by='designer'); self.put('tests/none.cjs', ''); self.put('tests/test_exp.py', 'import unittest\nclass T(unittest.TestCase):\n    @unittest.expectedFailure\n    def test_it(self): self.fail()\n')
        for x in ('tests/none.cjs', 'tests.test_exp'): self.no('بقي مفتوحاً', learn.error, 'close', 'late', by='editor', test=x)
        self.no('ملف موجود', learn.error, 'close', 'late', by='editor', proof='.', note='x'); self.no('لا يشهد', learn.error, 'close', 'late', by=' Designer', proof='tests/test_good.py', note='x')

    def test_a_missing_test_reopens_instead_of_crashing(self):
        self.put('tests/ok.cjs', 'console.log("OK")'); self.slip(cause='س', fix='ص'); learn.error('close', 'late', by='editor', test='tests/ok.cjs'); (self.r / 'tests/ok.cjs').unlink(); self.assertFalse(learn.retest()['tests/ok.cjs']['ok']); self.assertEqual(learn.load()['errors'][0]['state'], 'open')

    def test_coming_back_while_checked_is_not_closed(self):
        self.slip(cause='س', fix='ص'); real = learn.check
        with patch.object(learn, 'check', lambda n: (learn.error('again', 'late', what='رجع'), real(n))[1]): self.no('أثناء اختباره', learn.error, 'close', 'late', by='editor', test='tests.test_good')

    def test_retest_reopens_what_came_back(self):
        self.slip(cause='س', fix='ص'); learn.error('close', 'late', by='editor', test='tests.test_good'); self.assertTrue(all(r['ok'] for r in learn.retest().values()))
        self.case('good', 'self.fail("back")'); self.assertFalse(learn.retest()['tests.test_good']['ok']); r = learn.load()['errors'][0]; self.assertEqual((r['state'], len(r['seen'])), ('open', 2))


class Lessons(Base):
    def one(self, key='width', project='', **k): return learn.lesson('add', key, project, **{**dict(what='قِس عرض العنوان بخطّه', source='late', by='reviewer', tags='خط عنوان'), **k})

    def test_projects_never_mix(self):
        self.one(); self.one('own', 'other', what='العنوان عند ياسمينة كحلي'); ids = lambda p: [x['id'] for x in learn.recall('عنوان', p)['lessons']]
        self.assertEqual(ids('demo'), ['width']); self.assertEqual(set(ids('other')), {'width', 'own'}); self.no('اسم مشروع', self.one, 'x', what='عنوان ياسمينة'); self.no('اسم مشروع', learn.lesson, 'share', 'own', 'other')
        self.assertEqual(learn.lesson('share', 'own', 'other', what='لون العنوان من الشعار')['text'], 'لون العنوان من الشعار')

    def test_no_name_in_any_general_field(self):
        for x in ('لياسمينة', 'ياسمينه', 'والياسمينة', 'YASMINA', 'other'): self.no('اسم مشروع', self.one, 'x', what=f'عنوان {x} كحلي')
        self.no('اسم مشروع', self.one, 'x', source='فيلم ياسمينة'); self.no('اسم مشروع', self.slip, what='عنوان ياسمينة'); self.no('اسم مشروع', learn.rate, 'designer', 'staff', 'w', 3, 'reviewer', bad=['ياسمينة أعتم'])
        self.put('studio-state/demo/board.json', '{"name": "بستان"}'); self.no('اسم مشروع', self.one, 'x', what='عنوان بستان')

    def test_the_owners_scope(self):
        self.put('studio-state/demo-two/board.json', '{}'); c = learn.covers; self.assertTrue(c('كل المشاريع', 'demo')); self.assertFalse(c('كل المشاريع إلا ياسمينة', 'other')); self.assertTrue(c('كل المشاريع إلا ياسمينة', 'demo')); self.assertFalse(c('demo-two', 'demo')); self.assertTrue(c('demo', 'demo')); self.assertTrue(c('متاجر التجميل', 'demo'))

    def test_the_owner_comes_first_and_the_unrelated_stays_out(self):
        self.put('studio-state/studio-overview/feedback.json', json.dumps({'rows': [dict(id='o', at='2026-12-01', scope='كل المشاريع', rule='العنوان سطران', words='سطرين')]}, ensure_ascii=False)); self.one(); self.one('sound', what='الصوت قبل الموسيقى', tags='صوت'); self.slip()
        got = learn.recall('عنوان بوست', 'demo'); self.assertEqual([x['id'] for x in got['lessons']], ['width']); self.assertEqual(got['errors'][0]['id'], 'late'); self.assertLess(learn.told(got).index('المالك'), learn.told(got).index('أخطاء')); self.assertIn('ما زال مفتوحاً', learn.told(got))
        learn.lesson('retire', 'width', what='لم يثبت'); self.assertEqual(learn.recall('عنوان')['lessons'], [])


class Improve(Base):
    def setUp(self):
        super().setUp(); g = lambda *a: subprocess.run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', *a], cwd=self.r, check=True, capture_output=True)
        self.put('skills/own.md', 'old'); g('init', '-q'); g('add', 'skills/own.md'); g('commit', '-qm', 'x')
    def go(self, op, key='fast', **k): return learn.improve(op, key, **k)
    def start(self, **k): return self.go('propose', **{**dict(subject='skill', name='own', what='أقصر', by='designer', files=['skills/own.md']), **k})

    def test_adopted_by_measure_then_taken_back(self):
        self.start(); self.no('قبل التحسين أولاً', self.go, 'after', quality=5, measure='سطور من ٥'); self.go('before', quality=3, measure='سطور من ٥'); self.no('ما لم يُقس', self.go, 'adopt', by='reviewer', evidence='skills/own.md')
        self.put('skills/own.md', 'new'); self.no('المقياس', self.go, 'after', quality=5, measure='شيء آخر'); self.go('after', quality=5, measure='سطور من ٥'); self.no('لا يعتمد اقتراحه', self.go, 'adopt', by='designer', evidence='skills/own.md'); self.no('الدليل', self.go, 'adopt', by='reviewer', evidence='no.txt')
        self.assertEqual(self.go('adopt', by='reviewer', evidence='skills/own.md')['better'], ['quality']); self.no('حُسم', self.go, 'reject', what='x')
        self.put('skills/own.md', 'newer'); self.no('يمحو عمل غيره', self.go, 'revert', what='عطل'); self.put('skills/own.md', 'new'); self.assertEqual(self.go('revert', what='عطل')['state'], 'reverted'); self.assertEqual((self.r / 'skills/own.md').read_text(), 'old'); self.assertEqual([h['op'] for h in learn.load()['changes'][0]['history']], ['propose', 'before', 'after', 'adopt', 'revert'])

    def test_no_gain_or_worse_quality_is_not_adopted(self):
        self.start(); self.go('before', quality=4, measure='م', credits=100); self.go('after', quality=3, measure='م', credits=10); self.no('الجودة نزلت', self.go, 'adopt', by='reviewer', evidence='skills/own.md')
        self.go('after', quality=4, measure='م', credits=99); self.no('لا فرق', self.go, 'adopt', by='reviewer', evidence='skills/own.md')

    def test_outside_code_and_identity_are_guarded(self):
        self.no('الخارجية', self.start, files=['skills/vendor/a/SKILL.md']); self.no('الخارجية', self.start, files=['skills/../skills/vendor/a']); self.no('خارج كودنا', self.start, files=['../x']); self.no('كلامه', self.start, files=['studio-state/demo/family.json'])

    def test_holes_the_reviewer_found(self):
        M = dict(measure='م'); self.start(); self.go('before', quality=5, credits=9, **M); self.put('skills/own.md', 'new'); self.no('كل ما قِسته', self.go, 'after', quality=5, **M); self.go('after', quality=3, credits=1, **M); self.no('فلا يُعاد', self.go, 'before', quality=1, **M)
        self.go('after', quality=6, credits=1, **M); self.put('skills/own.md', 'later'); self.no('بعد قياسه', self.go, 'adopt', by='reviewer', evidence='skills/own.md'); self.no('غير محفوظ', self.start, key='two')
        self.put('skills/own.md', 'new'); self.no('لا يعتمد اقتراحه', self.go, 'adopt', by=' Designer', evidence='skills/own.md'); self.no('الدليل', self.go, 'adopt', by='reviewer', evidence='skills')
        g = lambda *a: subprocess.run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', *a], cwd=self.r, check=True, capture_output=True); self.put('skills/own.md', 'other'); g('commit', '-qam', 'y'); self.put('skills/own.md', 'new'); self.no('حفظ غيرك', self.go, 'adopt', by='reviewer', evidence='skills/own.md')

    def test_no_folder_no_outside_no_private(self):
        for f in ('skills/vendor', 'x/node_modules/a.js', '.agents'): self.no('الخارجية', self.start, files=[f])
        self.no('لا المجلدات', self.start, files=['skills']); self.no('بلا ملف', self.start, files=[]); self.no('كلامه', self.start, files=['studio-state/demo/channels.json'])

    def test_a_new_file_is_taken_back_too(self):
        self.start(files=['skills/fresh.md']); self.go('before', quality=1, measure='م'); self.put('skills/fresh.md', 'x'); self.go('after', quality=2, measure='م'); self.go('adopt', by='reviewer', evidence='skills/own.md'); self.go('revert', what='لا يلزم'); self.assertFalse((self.r / 'skills/fresh.md').exists())

    def test_time_is_measured_not_typed(self): self.start(); self.no('جودة', self.go, 'before', cmd=f'{sys.executable} -c 1'); r = self.go('before', cmd=f'{sys.executable} -c 1', quality=5, measure='م'); self.assertGreater(r['before']['seconds'], 0); self.no('سقط', self.go, 'after', cmd=f'{sys.executable} -c 1/0')


class Turns(Base):
    def test_every_project_gets_a_turn_and_the_shape_changes(self):
        row = lambda i, k: dict(id=i, project=i.split('-')[0], task='x', priority=k, status='queued', seq=int(i[-1])); d = {**cycle.blank(), 'queue': [row('a-img-1', 'normal'), row('a-film-2', 'normal'), row('b-img-3', 'normal'), row('b-film-4', 'normal')]}
        got = []
        for _ in range(4): x = cycle.turn(d); got.append(x['id']); d.setdefault('served', []).append([x['project'], cycle.shape(x['id'])]); x['status'] = 'done'
        self.assertEqual(got, ['a-img-1', 'b-film-4', 'a-film-2', 'b-img-3']); self.assertIsNone(cycle.turn(d)); d['queue'].append(row('b-car-5', 'urgent')); d['queue'].append(row('a-sty-6', 'normal')); self.assertEqual(cycle.turn(d)['id'], 'b-car-5')


class Rates(Base):
    def rate(self, score=5, work='w1', by='reviewer', name='designer', **k): return learn.rate(name, 'staff', work, score, by, project='demo', **k)

    def test_nobody_judges_their_own_work(self):
        self.no('بنفسه', self.rate, by='designer'); self.no('بلا سبب', self.rate, 3); self.assertFalse(learn.passed('demo', 'w1', 'designer')[0]); self.rate(by='editor'); self.assertFalse(learn.passed('demo', 'w1', 'designer')[0])
        self.rate(3, bad=['الختام سريع']); self.assertIn('الختام سريع', learn.passed('demo', 'w1', 'designer')[1]); self.assertEqual(learn.recall('', 'demo', 'designer')['weak'], ['الختام سريع']); self.assertEqual(learn.recall('', 'other', 'designer')['weak'], [])
        learn.rate('designer', 'staff', 'w1', 5, 'human', project='demo'); self.assertTrue(learn.passed('demo', 'w1', 'designer')[0]); self.assertFalse(learn.passed('other', 'w1', 'designer')[0])

    def test_the_maker_must_be_named_and_a_refused_work_is_seen_again_today(self):
        learn.rate('analyst', 'staff', 'w1', 5, 'reviewer', project='demo'); self.assertFalse(learn.passed('demo', 'w1', 'designer')[0]); self.assertFalse(learn.passed('demo', 'w1', '')[0]); self.rate(3, bad=['أعتم']); self.rate(5); self.assertTrue(learn.passed('demo', 'w1', 'designer')[0]); self.assertFalse(learn.passed('demo', 'w1', 'designer,writer')[0])
        self.no('ولا يقيّمها هو', learn.rate, 'own', 'skill', 'w', 5, 'designer', maker='Designer')

    def test_no_trend_from_a_small_sample(self):
        row = lambda s, i: dict(score=s, at=str(i)); self.assertNotIn('was', learn.trend([row(3, i) for i in range(5)])); t = learn.trend([row(s, i) for i, s in enumerate((3, 3, 3, 4, 5, 5))]); self.assertEqual((t['was'], t['now']), (3, 4.7))

    def test_a_cycle_ends_only_with_an_independent_review(self):
        with patch.object(cycle, 'FILE', self.r / 'cycle.json', create=True), patch.object(cycle, 'load', lambda: self.d), patch.object(cycle, 'save', lambda d: d):
            from argparse import Namespace as N
            self.d = {**cycle.blank(), 'stopped': False, 'queue': [dict(id='w1', project='demo', task='بوست عنوان', priority='normal', status='queued')]}; learn.lesson('add', 'width', what='قِس العنوان', source='x', by='editor', tags='عنوان')
            self.assertEqual(cycle.start(self.d, N(id='', trigger=''))['before']['lessons'][0]['id'], 'width'); done = N(status='done', result='تم', next_project='', reason='', chosen_by='', maker='designer'); self.no('لا مراجعة مستقلة', cycle.end, self.d, done); self.assertTrue(self.d['lock']); self.rate(); self.assertEqual(cycle.end(self.d, done)['ended'], 'w1')

    def test_the_board_gets_no_owner_words(self):
        self.start = self.slip(); learn.rate('own', 'skill', 'w', 4, 'editor', setting='خمس كلمات', maker='designer'); d = learn.data(['demo']); self.assertEqual((d['counts']['found'], d['counts']['open'], d['rates'][0]['setting']), (1, 1, 'خمس كلمات')); self.assertNotIn('words', json.dumps(d))
