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


    def test_who_fixed_it_does_not_close_it_and_a_wrong_closing_is_undone(self):
        """٢٥ ديسمبر: المدير أغلق إصلاحه باسم المراجع قبل أن يراجعه أحد، والمراجع حين رآه رفضه."""
        self.slip(kind='tool', cause='س', fix='ص', by='المدير'); good = dict(test='tests.test_good'); say = lambda result, by='مراجع الكود', note='شغّلته على القديم والجديد': learn.error('verdict', 'late', by=by, result=result, note=note)
        for name in ('المدير', 'director', 'Manager', 'مدير صناعة المحتوى'):      # أسماء مختلفة لمن أصلح نفسه
            self.no('من أصلح لا يغلق', learn.error, 'close', 'late', by=name, **good); self.no('من غير من أصلح', say, 'accept', name)
        self.no('ما الذي جرّبته', learn.error, 'verdict', 'late', by='reviewer', result='accept'); self.no('accept أو reject', say, 'ليس مقبولاً بعد'); self.no('أحدث من إصلاحه', learn.error, 'close', 'late', by='reviewer', **good)
        say('accept'); self.no('اختبار آلي', learn.error, 'close', 'late', by='reviewer', proof='tests/test_good.py', note='سليم')      # الحكم وحده لا يكفي لعطل أداة
        with patch.object(learn, 'now', lambda: '2099-01-01T00:00:00+03:00'): learn.error('fix', 'late', fix='إصلاح ثانٍ', by='المدير')
        self.no('أحدث من إصلاحه', learn.error, 'close', 'late', by='reviewer', **good)                                                         # حكم على إصلاح أقدم
        with patch.object(learn, 'now', lambda: '2099-01-02T00:00:00+03:00'):
            r = say('reject'); self.assertEqual((r['state'], r['fix'], r['refused']), ('open', '', ['إصلاح ثانٍ'])); self.no('لا إصلاح ينتظر', say, 'accept'); learn.error('fix', 'late', fix='إصلاح ثالث', by='المدير'); say('accept')
            r = learn.error('close', 'late', by='reviewer', note='سقط على القديم', **good)
        self.assertEqual((r['state'], r['tries'][-1]['note'], r['tries'][-1]['ok'], len(r['verdicts'])), ('closed', 'سقط على القديم', True, 3))      # ما كُتب في الملاحظة يُحفظ مع نتيجة الاختبار
        self.no('ولماذا', learn.error, 'reopen', 'late', by='reviewer'); r = learn.error('reopen', 'late', by='reviewer', note='الإصلاح يخفي العرض')
        self.assertEqual((r['state'], r['fix'], r['refused'], r['tries'][-1]['ok']), ('open', '', ['إصلاح ثانٍ', 'إصلاح ثالث'], False)); self.assertEqual(learn.data()['counts']['back'], 0)      # ليس رجوعاً للخطأ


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

    def test_a_wide_film_is_not_a_reel(self):
        self.assertEqual([cycle.shape(k) for k in ('demo-wide-01', 'demo-film-wide-01', 'demo-film-01')], ['wide', 'wide', 'film'])


class Rates(Base):
    def rate(self, score=5, work='w1', by='reviewer', name='designer', **k): return learn.rate(name, 'staff', work, score, by, project='demo', **k)

    def test_one_look_by_the_manager_closes_a_work(self):
        """المالك ٢٧ ديسمبر: «قلل كميه المراجعات الموضوع صار بطيئ»."""
        self.assertFalse(learn.passed('demo', 'one', 'designer')[0]); learn.rate('designer', 'staff', 'one', 5, 'manager', project='demo')
        self.assertTrue(learn.passed('demo', 'one', 'designer')[0]); self.assertFalse(learn.passed('demo', 'one', 'designer editor')[0])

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


class Places(Base):
    """كل تصحيح بمكانه: تفضيل المشروع في ذاكرته، والعطل المشترك على مستوى الاستوديو."""
    def setUp(self):
        super().setUp(); self.put('studio-state/lynomia/board.json', '{"name": "لنوميا"}'); self.put('studio-state/lynomia-chat/board.json', '{"name": "لنوميا شات"}')
    def say(self, key='long-intro', **k): return lab.note('add', key, **{**dict(words='المقدمة طويلة', at='2026-12-25', scope='ياسمينة', rule='المقدمة جملة واحدة قصيرة', project='other', stage='text'), **k})
    def has(self, p): return [r['id'] for r in lab.notes(p)['rows']]

    def test_a_correction_goes_to_its_own_project(self):
        self.no('--project other', self.say, project=''); self.say(); self.assertEqual((self.has('other'), self.has('')), (['long-intro'], [])); self.no('بلا --project', self.say, 'x', scope='كل المشاريع'); self.no('مكان آخر', self.say, project='demo', scope='دمو')
        self.say('all', project='', scope='كل المشاريع', rule='الشعار مفرّغ'); ids = lambda p: {r['id'] for r in learn.said(p)}; self.assertEqual((ids('other'), ids('demo')), ({'long-intro', 'all'}, {'all'}))
        lab.note('again', 'long-intro', words='لسه طويلة', at='2026-12-26'); self.assertEqual(lab.notes('other')['rows'][0]['times'], 2)      # بلا إعادة اسم المشروع

    def test_the_family_keeps_one_memory(self):
        self.no('--project lynomia', self.say, 'fam', project='', scope='عائلة لنوميا'); self.say('fam', project='lynomia', scope='عائلة لنوميا'); self.say('mother', project='lynomia', scope='لنوميا'); self.say('chat', project='lynomia-chat', scope='لنوميا شات')
        ids = lambda p: {r['id'] for r in learn.said(p)}; self.assertEqual((ids('lynomia-chat'), ids('lynomia'), ids('other')), ({'fam', 'chat'}, {'fam', 'mother'}, set()))

    def test_a_shared_fault_stays_with_the_studio(self): self.no('مستوى الاستوديو', self.slip, project='other', kind='tool'); self.assertEqual(self.slip(kind='tool')['state'], 'open'); self.slip('own', project='other', what='صورة بلا شارة على رفّ')

    def test_a_newer_word_retires_the_old_one(self):
        self.say('old', project='', scope='كل المشاريع', rule='العنوان سطر'); lab.note('over', 'old', words='سطرين', at='2026-12-26'); self.assertEqual(learn.said('demo'), []); self.assertEqual(lab.check()[0], []); lab.note('again', 'old', words='رجّعه', at='2026-12-27'); self.assertEqual(len(learn.said('demo')), 1)

    def test_one_in_the_wrong_place_is_found_and_moved(self):
        self.put('studio-state/studio-overview/feedback.json', json.dumps({'rows': [dict(id='o', at='2026-12-01', scope='ياسمينة', rule='كحلي', words='كحلي', said=[dict(at='2026-12-01', words='كحلي')], times=1, guard='بالعين')]}, ensure_ascii=False)); self.assertIn('ذاكرة other', lab.check()[0][0])
        lab.note('move', 'o', project='other'); self.assertEqual((self.has('other'), self.has(''), lab.check()[0]), (['o'], [], []))


class BeforeTheVoice(Places):
    """المقدمة التي رُفضت لطولها تُقاس في النصّ، قبل الصوت والمونتاج."""
    def setUp(self): super().setUp(); self.put('tools/learn.py', 'def gate(')      # الفحص الذي يحرس الحدّ، كما يطلب lab.check وجوده
    LONG, SHORT = 'هل تعرف كم مرة في اليوم يسألك الزبون نفسه السؤال نفسه ولا تجد له جواباً جاهزاً؟', 'كم مرة سألك زبونك؟'
    def gate(self, first, p='other', **k): return {i: (ok, note) for i, ok, note in learn.gate('film', p, [first, 'السطر الثاني'], **k)}

    def test_a_long_opening_is_stopped_in_the_text(self):
        self.say(limit='opening=2.5'); ok, note = self.gate(self.LONG)['long-intro']; self.assertFalse(ok); self.assertIn('المقدمة طويلة', note); self.assertIn('قبل الصوت', note); self.assertTrue(self.gate(self.SHORT)['long-intro'][0]); self.assertEqual(self.gate(self.LONG, 'demo'), {})      # ولا يُطبَّق على غير مشروعه

    def test_the_narrators_own_pace_decides(self):
        self.say(limit='opening=2.5'); self.assertEqual(learn.pace('other'), 150)
        for i in range(3): self.put(f'.studio-local/projects/other/videos/v{i}/edit/take-01/timings.json', json.dumps(dict(cues=[dict(text='واحد اثنان ثلاثة أربعة', startSec=0, endSec=4)])))
        self.assertEqual(learn.pace('other'), 60); self.assertFalse(self.gate(self.SHORT)['long-intro'][0])      # راوٍ بطيء: الأربع كلمات أطول من الحدّ

    def test_words_and_the_question(self):
        self.say('name', limit='avoid=ياسمينه'); self.say('ask', project='', scope='كل المشاريع', rule='أول جملة سؤال', limit='question=1'); g = self.gate('ياسمينة عندها جواب'); self.assertFalse(g['name'][0]); self.assertFalse(g['ask'][0]); g = self.gate(self.SHORT); self.assertTrue(g['name'][0] and g['ask'][0])

    def test_what_cannot_be_measured_needs_an_answer(self):
        self.say(rule='لا نوحي أن الفستان عندنا'); self.assertFalse(self.gate(self.SHORT)['long-intro'][0]); self.no('كيف طُبّق', learn.apply, 'film', 'other', 'long-intro', 'نعم', 'writer'); learn.apply('film', 'other', 'long-intro', 'قلنا إلّا الفستان في السطر الثالث', 'writer'); self.assertTrue(self.gate(self.SHORT)['long-intro'][0])
        self.assertEqual(learn.works('other')['film']['lessons'][0]['how'], 'قلنا إلّا الفستان في السطر الثالث'); self.no('لا درس', learn.apply, 'film', 'demo', 'long-intro', 'كلمات تكفي هنا', 'writer')

    def test_no_credit_is_spent_on_a_text_the_owner_already_refused(self):
        """الطريق كله: v3 speak يتوقف قبل الخدمة، ويصرف بعد إصلاح النصّ."""
        from tools import reel, voice
        self.say(limit='opening=2.5'); spec = dict(hooks=[self.LONG, 'ب ب ب', 'ج ج ج'], selected=1, why='س', visualReview=True, scenes=[dict(line=self.LONG, visual='م', privacyOK=True, rightsOK=True), dict(line='السطر الثاني', visual='م', privacyOK=True, rightsOK=True)])
        f = '.studio-local/projects/other/videos/film/edit/creative.json'; self.put(f, json.dumps(spec, ensure_ascii=False)); sent = []
        with patch.object(reel.lab, 'load', lambda p: dict(brand={}, project='other')), patch.object(reel, 'narrator', lambda *a: ('v' * 20, 'eleven_v3', 'راوٍ', True, 'ar')), patch.object(voice, 'secret'), patch.object(voice, 'direct', lambda *a: (None, None)), patch.object(reel, 'enter'), patch.object(voice, 'generate', lambda *a, **k: sent.append(a) or dict(credits=1, characters=1, seconds=1, digest='d')):
            self.assertIn('المقدمة', reel.speech('other', 'film', 'take-01', None, False)['review'][0]); self.no('يُصلَح أولاً', reel.speech, 'other', 'film', 'take-01', None, True); self.assertEqual(sent, [])
            spec['hooks'][0] = spec['scenes'][0]['line'] = self.SHORT; self.put(f, json.dumps(spec, ensure_ascii=False)); reel.speech('other', 'film', 'take-01', None, True); self.assertEqual(len(sent), 1)
        self.assertEqual([(t['step'], t['ok']) for t in learn.works('other')['film']['tries']], [('voice', True)])


class Tries(Base):
    def test_each_attempt_with_its_reason(self):
        self.no('بلا سبب', learn.tried, 'film', 'other', 'review', False); learn.tried('film', 'other', 'review', False, 'العنوان ملاصق', 'reviewer', 1); learn.tried('film', 'other', 'review', False, 'العنوان ملاصق جداً', 'reviewer', 1); learn.tried('film', 'other', 'review', True, by='reviewer', n=2); w = learn.works('other')['film']['tries']
        self.assertEqual([(t['n'], t['ok'], t.get('why')) for t in w], [(1, False, 'العنوان ملاصق جداً'), (2, True, None)]); self.assertEqual(learn.works('demo'), {})      # الجولة نفسها لا تُعدّ مرتين، ولا تظهر عند غيره

    def test_a_fault_that_returns_after_its_fix_is_counted(self):
        self.slip(cause='س', fix='قياس العرض'); learn.error('close', 'late', by='editor', test='tests.test_good'); self.assertEqual((learn.data()['counts']['back'], learn.data()['back']), (0, [])); learn.error('again', 'late', what='رجع بفيلم ثانٍ')
        b = learn.data()['back'][0]; self.assertEqual((b['was'], b['state'], b['times'], b['note']), ('قياس العرض', 'open', 1, 'رجع بفيلم ثانٍ')); self.assertEqual(learn.data()['counts']['back'], 1)

    def test_the_same_fault_is_not_written_as_a_new_one(self):
        self.slip(cause='خط أعرض من الإطار'); self.no('error again late', self.slip, 'again-late', what='العنوان خرج من الإطار ثانية', cause='خط أعرض'); self.assertEqual(self.slip('apart', what='العنوان خرج من الإطار ثانية', cause='خط أعرض', apart='في الصور لا الأفلام')['id'], 'apart')

    def test_recall_by_stage(self):
        for k, s in (('t', 'text'), ('d', 'delivery')): learn.lesson('add', k, what=f'عنوان الفيلم يُراجع {k}', source='x', by='reviewer', tags='عنوان', stage=s)
        ids = lambda **k: {r['id'] for r in learn.recall('عنوان', 'demo', **k)['lessons']}; self.assertEqual((ids(), ids(stage='text')), ({'t', 'd'}, {'t'}))
