"""الفحص الخفيف قبل كلود: ما يستحق وما لا يستحق، ومتى تُجدوَل مهمة ومتى لا تُجدوَل. كله بحال مؤقتة: طابور المالك الحقيقي لا يُلمس."""
import contextlib, datetime as dt, hashlib, io, json, os, sys, unittest
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import patch
import board, cycle
from tools import due, uploads
from tests.test_lab import Base as Lab

REAL = Path(cycle.__file__).resolve().parent / '.studio-local/studio/cycle.json'
T = lambda h, m=0, d=25: dt.datetime(2026, 12, d, h, m, tzinfo=board.TZ)
JOB = dict(id='demo-img', project='demo', task='عشرة بوستات', priority='normal', status='queued', seq=0)
FULL = dict(trends='2026-12-25', ideas={'demo': 9}, uploads=[])


def state(**k): return {**cycle.blank(), 'stopped': False, **k}


class Look(unittest.TestCase):
    """الحكم وحده: لا ملف ولا ساعة."""
    def test_an_empty_queue_wants_nothing_and_schedules_nothing(self):
        r = due.look(state(), FULL, T(10)); self.assertFalse(r['due']); self.assertEqual((r['schedule'], r['why']), ('', 'الطابور فاضٍ')); self.assertTrue(r['next'].startswith('2026-12-26T07:42'))      # الرصد له مهمته اليومية

    def test_fifteen_minutes_after_the_last_cycle(self):
        d = state(queue=[JOB], resumeAt=T(10, 15).isoformat())
        r = due.look(d, FULL, T(10, 14)); self.assertFalse(r['due']); self.assertEqual(r['schedule'], T(10, 15).isoformat())
        r = due.look(d, FULL, T(10, 15)); self.assertTrue(r['due']); self.assertEqual(r['reasons'][0]['kind'], 'queue')
        self.assertTrue(due.look(state(queue=[JOB]), FULL, T(10))['due'])                                      # طابور ولا دورة سابقة: لا انتظار

    def test_a_stop_wins_over_everything(self):
        d = state(stopped=True, queue=[JOB], resumeAt=T(1).isoformat()); r = due.look(d, dict(trends='', ideas={'demo': 0}, uploads=[dict(name='x', state='stuck')]), T(10))
        self.assertEqual((r['due'], r['stopped'], r['schedule'], r['next']), (False, True, '', '')); self.assertTrue(due.look({}, FULL, T(10))['stopped'])      # بلا ملف حال: موقوف
        self.assertEqual((r['scope'], due.look({}, FULL, T(10))['scope']), ('all', 'all'))                                                       # توقّف بلا نطاق مكتوب: الكل

    def test_stop_production_keeps_the_daily_watch_alone(self):
        """المالك ٢٥ ديسمبر: «وقّف» يوقف الإنتاج ويبقى الرصد مرة في اليوم، و«وقّف الكل» يوقف كل استدعاء مجدول."""
        d = state(stopped=True, scope='production', queue=[JOB], resumeAt=T(1).isoformat(), lock=dict(task='x', since=T(1).isoformat())); bad = dict(trends='2026-12-24', ideas={'demo': 0}, uploads=[dict(name='x', state='stuck')])
        r = due.look(d, bad, T(7)); self.assertEqual((r['due'], r['stopped'], r['scope'], r['schedule'], r['kind']), (False, True, 'production', '', 'رصد الصباح')); self.assertIn('الرصد', r['why'])
        r = due.look(d, bad, T(9)); self.assertTrue(r['due']); self.assertEqual([x['kind'] for x in r['reasons']], ['research']); self.assertIn('رصد اليوم', r['why'])      # فات رصد اليوم: هو وحده المستحق
        self.assertFalse(due.look({**d, 'scope': 'all'}, bad, T(9))['due'])

    def test_a_task_with_a_known_entry_time_is_booked_not_waited_for(self):
        d = state(queue=[{**JOB, 'enterAt': T(11).isoformat()}]); r = due.look(d, FULL, T(10)); self.assertEqual((r['due'], r['schedule']), (False, T(11).isoformat())); self.assertIn('لم يحن', r['why'])
        self.assertTrue(due.look(d, FULL, T(11))['due']); d['resumeAt'] = T(11, 10).isoformat(); self.assertEqual(due.look(d, FULL, T(10))['schedule'], T(11, 10).isoformat())
        r = due.look(state(queue=[{**JOB, 'needs': 'صورة العبوة'}]), FULL, T(10)); self.assertEqual((r['due'], r['schedule']), (False, '')); self.assertIn('مادة ناقصة', r['why'])

    def test_a_running_cycle_waits_and_a_broken_one_is_told(self):
        lock = dict(task='demo-img', project='demo', since=T(4).isoformat()); d = state(queue=[JOB], lock=lock)
        self.assertFalse(due.look(d, FULL, T(9, 59))['due']); r = due.look(d, FULL, T(10)); self.assertTrue(r['due']); self.assertEqual(r['reasons'][0]['kind'], 'stuck')

    def test_research_only_when_it_is_due(self):
        old = {**FULL, 'trends': '2026-12-24'}; self.assertFalse(due.look(state(), old, T(7))['due']); self.assertFalse(due.look(state(), old, T(8, 26))['due'])      # مهلة لمهمة الصباح نفسها
        r = due.look(state(), old, T(8, 27)); self.assertEqual(r['reasons'][0]['kind'], 'research')
        r = due.look(state(), {**FULL, 'ideas': {'demo': 3, 'other': 20}}, T(10)); self.assertIn('demo', r['why']); self.assertNotIn('other', r['why'])

    def test_a_failed_upload_is_the_scripts_business_until_it_gives_up(self):
        row = dict(name='f.mp4', state='waiting', next=T(10, 5).isoformat()); r = due.look(state(), {**FULL, 'uploads': [row]}, T(10)); self.assertFalse(r['due']); self.assertEqual((r['next'], r['schedule']), (T(10, 5).isoformat(), ''))
        r = due.look(state(), {**FULL, 'uploads': [{**row, 'state': 'stuck', 'why': 'انقطاع'}]}, T(10)); self.assertTrue(r['due']); self.assertIn('انقطاع', r['why'])

    def test_ideas_are_counted_from_the_plan(self):
        import tempfile
        with tempfile.TemporaryDirectory() as t:
            d = Path(t) / 'plans/data'; d.mkdir(parents=True); (d / 'a.json').write_text(json.dumps([dict(project='demo'), dict(project='demo', made='x'), dict(project='demo', hold='x'), dict(project='demo', decision='نتركها')])); (d / 'b.json').write_text(json.dumps(dict(items=[dict(project='demo', merge='2')], videos=[dict(project='two')]))); (d / 'c.json').write_text('{')
            self.assertEqual(due.ideas(Path(t)), {'demo': 1, 'two': 1})


class Run(Lab):
    """الأوامر نفسها على مجلد مؤقت، بساعة نحرّكها."""
    def setUp(self):
        super().setUp(); self.now = T(10); f = self.r / '.studio-local/studio/cycle.json'
        for p in (patch.object(cycle, 'ROOT', f.parent), patch.object(cycle, 'STATE', f), patch.object(board, 'now', lambda: self.now)): p.start(); self.addCleanup(p.stop)
        self.put('studio-state/studio-overview/trends/2026-12-25.json', '{}'); self.slept = []

    def keep(self, **k): cycle.save(state(**k))
    def nap(self, s): self.slept.append(s); self.now += dt.timedelta(seconds=s)
    def log(self): return json.loads((self.r / 'studio-state/studio-overview/checks.json').read_text(encoding='utf-8'))

    def test_the_watcher_ends_at_once_when_nothing_can_come(self):
        """الحالة الأولى التي طلبها المالك: طابور فاضٍ ولا بحث مستحق. فحص واحد، ولا انتظار ينتهي فيوقظ كلود بلا شيء."""
        self.keep(); r = cycle.watch(100, 60, self.nap); self.assertFalse(r['due']); self.assertEqual(self.slept, []); self.assertEqual(r['schedule'], ''); self.assertIn('لا تجدول شيئاً', cycle.check(cycle.load(), quiet=True)['todo'])
        self.assertEqual(self.log()['days']['2026-12-25']['watch'], dict(n=1, due=0))

    def test_the_watcher_wakes_exactly_when_work_is_due(self):
        self.keep(queue=[JOB], resumeAt=T(10, 15).isoformat()); r = cycle.watch(100, 60, self.nap); self.assertTrue(r['due']); self.assertEqual(self.now, T(10, 15)); self.assertEqual(len(self.slept), 15); self.assertEqual(self.log()['days']['2026-12-25']['watch'], dict(n=16, due=1))

    def test_a_stop_during_the_wait_ends_it_without_work(self):
        self.keep(queue=[JOB], resumeAt=T(10, 15).isoformat())
        def nap(s):
            self.nap(s)
            if len(self.slept) == 3: cycle.save({**cycle.load(), 'stopped': True})
        r = cycle.watch(100, 60, nap); self.assertEqual((r['due'], r['stopped'], len(self.slept)), (False, True, 3)); self.assertTrue(cycle.load()['stopped'])

    def test_the_watcher_sends_the_approved_file_again_and_calls_nobody(self):
        self.keep(); f = self.r / 'final.mp4'; f.write_bytes(b'approved'); sha = hashlib.sha256(b'approved').hexdigest(); key = uploads.begin('film', 'demo', 'demo-x-ar-v1.mp4', f, sha, {}); uploads.failed(key, 'انقطاع'); ran = []
        def tool(cmd, **k): ran.append(cmd); uploads.settle(cmd[-1], 'drive-1'); return NS(returncode=0, stdout='', stderr='')
        with patch.object(uploads.subprocess, 'run', tool): r = cycle.watch(100, 30, self.nap)
        self.assertEqual(len(ran), 1); self.assertEqual(uploads.find(key)['state'], 'done'); self.assertFalse(r['due'])

    def test_one_scheduled_wake_at_most_and_none_for_an_empty_queue(self):
        self.keep(queue=[JOB], resumeAt=T(10, 15).isoformat()); r = cycle.check(cycle.load(), quiet=True); self.assertIn('جدول استئنافاً واحداً', r['todo'])
        cycle.wake(cycle.load(), NS(id='trig_1', at=T(10, 15).isoformat())); self.assertIn('محجوز', cycle.check(cycle.load(), quiet=True)['todo'])
        cycle.save({**cycle.load(), 'queue': []}); self.assertEqual(cycle.check(cycle.load(), quiet=True)['todo'], 'احذف المهمة المجدولة trig_1')
        cycle.wake(cycle.load(), NS(id='', at='')); self.assertIn('لا تجدول شيئاً', cycle.check(cycle.load(), quiet=True)['todo'])
        with self.assertRaises(ValueError): cycle.wake(cycle.load(), NS(id='trig_2', at='غداً'))

    def test_half_for_the_old_queue_until_it_is_empty(self):
        """المالك ٢٥ ديسمبر: نصف للقديم حتى يخلص ثم يرجع الترتيب الطبيعي، ونصف للجديد."""
        job = lambda i, day, **k: {**JOB, 'id': i, 'seq': int(i[1:]), 'createdAt': f'2026-12-{day}T10:00:00+03:00', **k}; self.keep(queue=[job(f'o{i}', 23) for i in range(3)] + [job(f'n{i}', 25) for i in range(10, 16)])
        with self.assertRaises(ValueError): cycle.share(cycle.load(), NS(old=50, before='2026-12-24', words=''))
        self.assertEqual(cycle.share(cycle.load(), NS(old=50, before='2026-12-24', words='كلامه'))['waiting'], dict(old=3, new=6)); got = []
        for _ in range(8):
            d = cycle.load(); row = cycle.turn(d); got.append(row['id'][0]); d['lock'] = dict(task=row['id'], project='demo', since=self.now.isoformat()); next(x for x in d['queue'] if x['id'] == row['id'])['status'] = 'running'; cycle.save(d)
            with patch.object(cycle.board, 'clean', lambda v, n=0: v), patch('tools.learn.passed', lambda *a: (True, '')): cycle.end(cycle.load(), NS(result='تم', status='done', maker='editor', next_project='', reason='', chosen_by=''))
        self.assertEqual(''.join(got), 'ononon'[:5] + 'nnn'); self.assertIsNone(cycle.load()['share'])
        cycle.share(cycle.load(), NS(old=50, before='2026-12-26', words='كلامه')); d = cycle.load(); d['queue'].append(job('u99', 26, priority='urgent')); self.assertEqual(cycle.turn(d)['id'], 'u99')      # العاجل فوق القسمة

    def test_the_ready_side_goes_on_while_the_other_waits_for_material(self):
        """«إذا طرف ناطر مادة ناقصة، كمّل من الطرف الجاهز»، ولا يُطالَب الجاهز بما أنجزه وحده بعد وصول المادة."""
        job = lambda i, day, **k: {**JOB, 'id': i, 'seq': int(i[1:]), 'createdAt': f'2026-12-{day}T10:00:00+03:00', **k}; self.keep(queue=[job('o1', 23, needs='صورة العبوة'), job('o2', 23, needs='صورة'), *(job(f'n{i}', 25) for i in range(3, 9))])
        cycle.share(cycle.load(), NS(old=50, before='2026-12-24', words='كلامه')); got = []
        def turn(id=''):
            row = next(x for x in cycle.load()['queue'] if x['id'] == id) if id else cycle.turn(cycle.load()); d = cycle.load(); got.append(row['id']); d['lock'] = dict(task=row['id'], project='demo', since=self.now.isoformat()); next(x for x in d['queue'] if x['id'] == row['id'])['status'] = 'running'; cycle.save(d)
            with patch.object(cycle.board, 'clean', lambda v, n=0: v), patch('tools.learn.passed', lambda *a: (True, '')): cycle.end(cycle.load(), NS(result='تم', status='done', maker='editor', next_project='', reason='', chosen_by=''))
        turn(); turn(); self.assertEqual(got, ['n3', 'n4']); self.assertEqual(cycle.load()['share']['done'], dict(old=0, new=0))
        with self.assertRaises(ValueError): cycle.start(cycle.load(), NS(id='o1', trigger=''))
        for i in ('o1', 'o2'): cycle.hold(cycle.load(), NS(id=i, needs=''))
        turn(); turn(); turn(); self.assertEqual(got[2:], ['o1', 'n5', 'o2'])                                    # رجعت مناصفة من الآن، لا دورين متتاليين يعوّضان الانتظار

    def test_a_task_that_cannot_start_leaves_no_lock(self):
        """اختبار الاستئناف ٢٥ ديسمبر: المجدوِل أيقظ الجلسة، والالتقاط سقط على مشروع بلا مجلد بعد أن قُفل الطابور."""
        self.keep(queue=[{**JOB, 'project': 'ghost', 'priority': 'urgent'}, {**JOB, 'id': 'after'}])
        with self.assertRaisesRegex(ValueError, 'تُركت'): cycle.start(cycle.load(), NS(id='', trigger='scheduled'))
        d = cycle.load(); self.assertIsNone(d['lock']); self.assertEqual(d['queue'][0]['status'], 'queued'); self.assertIn('ghost', d['queue'][0]['needs']); self.assertTrue(cycle.check(d, quiet=True)['due'])
        self.assertEqual(cycle.start(d, NS(id='', trigger='scheduled'))['started'], 'after')           # المراجع: كانت تُختار ثلاثاً من ثلاث فيقف الطابور عليها
        self.keep()
        for bad in ('ghost', JOB['project'] + '/', './' + JOB['project'], '.', '..', JOB['project'].upper()):
            with self.assertRaisesRegex(ValueError, 'بلا ذاكرة'): cycle.add(cycle.load(), NS(project=bad, task='فيلم', priority='normal', id='', why='', at=''))
        self.assertEqual(cycle.load()['queue'], [])
        self.keep(queue=[JOB]); (self.r / 'studio-state/studio-overview/learn.json').write_text('[1', encoding='utf-8'); r = cycle.start(cycle.load(), NS(id='', trigger='scheduled'))      # ملف دروس مشترك تالف لا يوقف مهمة سليمة
        self.assertIn('تعذّرت قراءة الدروس', r['before']['fault']); (self.r / 'studio-state/studio-overview/learn.json').unlink()
        self.keep(queue=[JOB]); r = cycle.start(cycle.load(), NS(id='', trigger='scheduled')); self.assertEqual(cycle.load()['lock']['trigger'], 'scheduled'); self.assertIn('before', r)

    def test_the_two_stop_words(self):
        self.keep(queue=[JOB]); cycle.wake(cycle.load(), NS(id='trig_1', at=T(11).isoformat())); cycle.daily(cycle.load(), NS(id='trig_day', off=False))
        r = cycle.stop(cycle.load(), NS(scope='production', words='وقّف')); self.assertEqual(r['todo'], 'احذف المهمة المجدولة trig_1'); cycle.wake(cycle.load(), NS(id='', at='')); self.assertIn('مهمته اليومية', cycle.check(cycle.load(), quiet=True)['todo'])
        with self.assertRaises(ValueError): cycle.start(cycle.load(), NS(id='', trigger=''))
        r = cycle.stop(cycle.load(), NS(scope='all', words='وقّف الكل')); self.assertEqual(r['todo'], 'عطّل مهمة الرصد اليومية trig_day'); self.assertIn('قائمة المجدوِل', r['also'])
        r = cycle.daily(cycle.load(), NS(id='', off=True)); self.assertIn('استأنف', r['todo']); self.assertEqual(cycle.check(cycle.load(), quiet=True)['schedule'], '')
        with patch.object(sys, 'argv', ['cycle.py', 'resume']): self.assertEqual(cycle.main()['todo'], 'فعّل مهمة الرصد اليومية trig_day، ثم ابدأ الآن')

    def test_what_the_board_shows(self):
        self.keep(); home = self.r / 'studio-state/studio-overview'; self.assertIsNone(due.data(home)); cycle.check(cycle.load()); cycle.check(cycle.load(), 'wake'); self.keep(queue=[JOB]); cycle.check(cycle.load(), 'wake')
        self.assertEqual({k: v for k, v in due.data(home).items() if k in ('light', 'idle', 'wakes', 'empty')}, dict(light=1, idle=1, wakes=2, empty=1))

    def test_the_commands_and_their_exit_codes(self):
        def run(*a):
            out = io.StringIO()
            with patch.object(sys, 'argv', ['cycle.py', *a]), contextlib.redirect_stdout(out): got = cycle.main(); return got
        self.keep(queue=[JOB]); self.assertTrue(run('due')['due']); self.assertIn('todo', run('stop')); self.assertFalse(run('due')['due']); self.assertEqual(run('wake', '--id', 't1', '--at', T(11).isoformat())['wake']['id'], 't1'); self.assertEqual(run('show')['wake']['id'], 't1')


class Untouched(unittest.TestCase):
    def test_the_owners_real_queue_is_not_written_by_these_tests(self):
        """«واحترم حالة الإيقاف الحالية أثناء الاختبار»: البصمة قبل كل اختبارات هذا الملف وبعدها واحدة."""
        if not REAL.is_file(): self.skipTest('لا طابور على هذا الجهاز')
        d = json.loads(REAL.read_text(encoding='utf-8')); before = {k: d.get(k) for k in ('stopped', 'cycles', 'lock', 'wake')}
        for c in (Look, Run): unittest.TextTestRunner(stream=io.StringIO()).run(unittest.defaultTestLoader.loadTestsFromTestCase(c))
        d = json.loads(REAL.read_text(encoding='utf-8')); self.assertEqual({k: d.get(k) for k in before}, before)


if __name__ == '__main__': unittest.main()
