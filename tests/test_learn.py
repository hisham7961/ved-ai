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
        self.slip(cause='س', fix='ص'); learn.error('again', 'late', what='رجع'); self.assertEqual(learn.load()['errors'][0]['state'], 'open')
        self.no('تكرّر 2', learn.error, 'close', 'late', by='editor', proof='tests/test_good.py', note='سليم'); learn.error('close', 'late', by='editor', test='tests.test_good')

    def test_retest_reopens_what_came_back(self):
        self.slip(cause='س', fix='ص'); learn.error('close', 'late', by='editor', test='tests.test_good'); self.assertTrue(all(r['ok'] for r in learn.retest().values()))
        self.case('good', 'self.fail("back")'); self.assertFalse(learn.retest()['tests.test_good']['ok']); r = learn.load()['errors'][0]; self.assertEqual((r['state'], len(r['seen'])), ('open', 2))


class Lessons(Base):
    def one(self, key='width', project='', **k): return learn.lesson('add', key, project, **{**dict(what='قِس عرض العنوان بخطّه', source='late', by='reviewer', tags='خط عنوان'), **k})

    def test_projects_never_mix(self):
        self.one(); self.one('own', 'other', what='العنوان عند ياسمينة كحلي'); ids = lambda p: [x['id'] for x in learn.recall('عنوان', p)['lessons']]
        self.assertEqual(ids('demo'), ['width']); self.assertEqual(set(ids('other')), {'width', 'own'}); self.no('اسم مشروع', self.one, 'x', what='عنوان ياسمينة'); self.no('اسم مشروع', learn.lesson, 'share', 'own', 'other')
        self.assertEqual(learn.lesson('share', 'own', 'other', what='لون العنوان من الشعار')['text'], 'لون العنوان من الشعار')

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

    def test_time_is_measured_not_typed(self): self.start(); r = self.go('before', cmd=f'{sys.executable} -c 1'); self.assertGreater(r['before']['seconds'], 0); self.no('سقط', self.go, 'after', cmd=f'{sys.executable} -c 1/0')


class Rates(Base):
    def rate(self, score=5, work='w1', by='reviewer', name='designer', **k): return learn.rate(name, 'staff', work, score, by, project='demo', **k)

    def test_nobody_judges_their_own_work(self):
        self.no('بنفسه', self.rate, by='designer'); self.no('بلا سبب', self.rate, 3); self.assertFalse(learn.passed('demo', 'w1')[0]); self.rate(by='editor'); self.assertFalse(learn.passed('demo', 'w1')[0])
        self.rate(3, bad=['الختام سريع']); self.assertIn('الختام سريع', learn.passed('demo', 'w1')[1]); self.assertEqual(learn.recall('', 'demo', 'designer')['weak'], ['الختام سريع']); self.assertEqual(learn.recall('', 'other', 'designer')['weak'], [])
        learn.rate('designer', 'staff', 'w1', 5, 'human', project='demo'); self.assertTrue(learn.passed('demo', 'w1')[0]); self.assertFalse(learn.passed('other', 'w1')[0])

    def test_no_trend_from_a_small_sample(self):
        row = lambda s, i: dict(score=s, at=str(i)); self.assertNotIn('was', learn.trend([row(3, i) for i in range(5)])); t = learn.trend([row(s, i) for i, s in enumerate((3, 3, 3, 4, 5, 5))]); self.assertEqual((t['was'], t['now']), (3, 4.7))

    def test_a_cycle_ends_only_with_an_independent_review(self):
        with patch.object(cycle, 'FILE', self.r / 'cycle.json', create=True), patch.object(cycle, 'load', lambda: self.d), patch.object(cycle, 'save', lambda d: d):
            from argparse import Namespace as N
            self.d = {**cycle.blank(), 'stopped': False, 'queue': [dict(id='w1', project='demo', task='بوست عنوان', priority='normal', status='queued')]}; learn.lesson('add', 'width', what='قِس العنوان', source='x', by='editor', tags='عنوان')
            self.assertEqual(cycle.start(self.d, N(id='', trigger=''))['before']['lessons'][0]['id'], 'width'); done = N(status='done', result='تم', next_project='', reason='', chosen_by=''); self.no('لا مراجعة مستقلة', cycle.end, self.d, done); self.assertTrue(self.d['lock']); self.rate(); self.assertEqual(cycle.end(self.d, done)['ended'], 'w1')

    def test_the_board_gets_no_owner_words(self):
        self.start = self.slip(); learn.rate('own', 'skill', 'w', 4, 'editor', setting='خمس كلمات'); d = learn.data(['demo']); self.assertEqual((d['counts']['found'], d['counts']['open'], d['rates'][0]['setting']), (1, 1, 'خمس كلمات')); self.assertNotIn('words', json.dumps(d))
