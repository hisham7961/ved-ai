"""عاملان على أدوات الاستوديو نفسها: الطابور والبطاقة والتسليم والصوت والرصد. لكل عامل مجلده وذاكرته، وبينهما Drive وهمي."""
import contextlib, io, json, os, shutil, tempfile, unittest
from datetime import timedelta
from pathlib import Path
from types import SimpleNamespace as NS
from unittest import mock
import backup, board, cycle, together as T
from tools import card, codex_files, due, learn, meter, uploads, vault
from tests.test_together import Fake

NS_START = NS(id='', trigger='')


class Tools(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp()).resolve(); self.addCleanup(shutil.rmtree, self.tmp); self.drive = Fake(); self.shift = timedelta(0); real = board.now
        for p in (mock.patch.dict(os.environ, STUDIO_RUN='test'), mock.patch.object(T, 'Drive', lambda box='': self.drive), mock.patch.object(backup, 'memory', self.files), mock.patch.object(board, 'now', lambda: real() + self.shift), mock.patch.object(learn, 'recall', lambda *a, **k: {}), mock.patch.object(learn, 'passed', lambda *a, **k: (True, ''))): p.start(); self.addCleanup(p.stop)
        os.environ.pop('STUDIO_OWNER_SAID', None); os.environ.pop('STUDIO_CHAIN', None)
        facts = due.facts; p = mock.patch.object(due, 'facts', lambda home: {**facts(home), 'trends': board.now().date().isoformat()}); p.start(); self.addCleanup(p.stop)   # رصد اليوم محفوظ: وإلا سقط الفحص كل يوم بعد ٨:٢٧ صباحاً
        for w in ('a', 'b'): (self.tmp / w / 'studio-state/studio-overview').mkdir(parents=True); (self.tmp / w / '.studio-local/studio').mkdir(parents=True); self.can(w)
        with self.on('a'):
            for p in ('rayhan', 'warda'): (board.state() / p).mkdir(); board.write(board.state() / p / 'board.json', dict(name=p, videos=[]))
            d = cycle.blank(); d['stopped'] = False; cycle.save(d); [cycle.add(cycle.load(), NS(project=p, task=t, id=i, why='', priority='normal', at='', to='')) for p, i, t in (('rayhan', 'r-img-1', 'بوست أول'), ('warda', 'w-img-1', 'بوست ثانٍ'), ('rayhan', 'r-img-2', 'بوست ثالث'))]
            T.Shared().first('claude-1', 'claude')
        with self.on('b'): T.Shared().enter('', 'codex')

    def can(self, w, *lack, why='المحرّك غير مركّب'):
        """ما يستطيعه جهاز هذا العامل، كما يكتبه tools/equip.py بعد فحصه."""
        from tools import equip
        f = self.tmp / w / '.studio-local/equip/ready.json'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(dict(at=board.now().isoformat(), can={k: k not in lack for k in equip.ABLE}, rows=[dict(able=k, name='فحص', ok=k not in lack, note=why if k in lack else 'يعمل') for k in equip.ABLE])), encoding='utf-8')

    def files(self): root = meter.ROOT; return [(p.relative_to(root).as_posix(), p) for p in sorted(root.rglob('*')) if p.is_file() and not p.name.endswith('.tmp') and (p.relative_to(root).parts[0] == 'studio-state' or p.name == 'cycle.json' or 'edit' in p.parts and p.suffix == '.json')]

    @contextlib.contextmanager
    def on(self, w):
        """كأننا على جهاز هذا العامل: مجلده وذاكرته وحدهما."""
        r = self.tmp / w
        with mock.patch.object(meter, 'ROOT', r), mock.patch.object(meter, 'STATE', r / '.studio-local'), mock.patch.object(T, 'ROOT', r), mock.patch.object(cycle, 'ROOT', r / '.studio-local/studio'), mock.patch.object(cycle, 'STATE', r / '.studio-local/studio/cycle.json'): yield
    def do(self, w, fn, a=None, must=False):
        with self.on(w): return T.deal(lambda: fn(cycle.load(), a) if a is not None else fn(), 'cycle', [cycle.STATE], must)
    def start(self, w, **k): return self.do(w, cycle.start, NS(**{**NS_START.__dict__, **k}), True)
    def end(self, w, **k): return self.do(w, cycle.end, NS(**{**dict(result='تمّ', status='done', maker='maker', next_project='', reason='', chosen_by=''), **k}))

    # ── الطابور الواحد ──
    def test_two_workers_never_get_one_task(self):
        got = [self.start('a')['started'], self.start('b')['started']]; self.assertEqual(sorted(got), ['r-img-1', 'w-img-1'])                    # ولا مشروعاً واحداً ما دام غيره جاهزاً
        with self.assertRaisesRegex(ValueError, 'ليست في الانتظار'): self.start('b', id='r-img-1') if self.end('b') else None
        self.end('a'); self.assertEqual(self.start('b')['started'], 'r-img-2')
        with self.assertRaisesRegex(ValueError, 'لا مهمة في الطابور'): self.start('a')

    def test_stop_said_to_one_stops_the_other(self):
        self.do('a', cycle.stop, NS(scope='production', words='وقّف'))
        with self.assertRaisesRegex(ValueError, 'موقوف بطلب المالك'): self.start('b')

    def test_the_waiting_guard_hears_what_was_said_to_the_other(self):
        """الحارس يعمل في الخلفية ساعات: «وقّف» تصله من عامل آخر وهو يعمل، لا بعد أن ينتهي."""
        with self.on('b'):
            d = cycle.load()
            for x in d['queue']: x['enterAt'] = (board.now() + timedelta(minutes=40)).isoformat()
            T.deal(lambda: cycle.save(d), 'cycle', [cycle.STATE]); turns = []
            def rest(_): turns.append(1); self.do('a', cycle.stop, NS(scope='production', words='وقّف')); self.shift += timedelta(minutes=5)
            r = cycle.watch(120, 60, rest)
        self.assertEqual((len(turns), r['stopped'], r['due']), (1, True, False))

    def test_each_keeps_its_own_cycle_and_the_board_shows_both(self):
        a, b = self.start('a')['started'], self.start('b')['started']
        with self.on('b'): d = cycle.load(); self.assertEqual((d['lock']['task'], cycle.elsewhere(d)['claude-1']['task']), (b, a)); self.assertEqual(cycle.raw()['version'], 2)
        self.end('b')
        with self.on('a'): T.sync(); d = cycle.load(); self.assertEqual((d['lock']['task'], cycle.elsewhere(d)), (a, {})); self.assertEqual({x['id']: x['status'] for x in d['queue']}[b], 'done')

    def test_a_task_given_to_one_is_not_taken_by_the_other(self):
        self.do('a', cycle.give, NS(id='r-img-1', to='codex')); self.do('a', cycle.give, NS(id='r-img-2', to='codex-1'))
        self.assertEqual(self.start('a')['started'], 'w-img-1'); self.assertEqual(self.start('b')['started'], 'r-img-1'); self.end('a')                 # المخصّص له قبل غيره، ولو كان مشروعه أكثر إنتاجاً
        with self.assertRaisesRegex(ValueError, r'1 مخصّصة لغيرنا: codex-1'): self.start('a')
        with self.assertRaisesRegex(ValueError, 'مخصّصة لـcodex-1'): self.start('a', id='r-img-2')
        with self.on('a'): self.assertEqual(cycle.check(cycle.load(), quiet=True)['schedule'], '')                                                     # ولا يُجدوَل استئناف لمهمة ليست لنا
        self.do('a', cycle.give, NS(id='r-img-2', to='')); self.assertEqual(self.start('a')['started'], 'r-img-2')

    def test_a_task_goes_only_to_a_name_we_know(self):
        with self.assertRaisesRegex(ValueError, 'لا عامل ولا منصّة'): self.do('a', cycle.give, NS(id='r-img-1', to='gemini'))
        self.do('a', cycle.add, NS(project='warda', task='كاروسيل', id='w-car-9', why='', priority='normal', at='', to='codex')); self.assertEqual(self.start('b')['started'], 'w-car-9')

    def test_a_machine_takes_only_what_it_can_make(self):
        """المالك ٢٠٢٦-١٢-٢٧ «اعطيه كل شي كانه انت»: الجهازان سواء حين يستطيعان. وجهاز ينقصه شيء لا يقف على مهمة لا يقدرها، ويقول ما ينقصه."""
        self.do('a', cycle.add, NS(project='warda', task='فيلم', id='w-film-1', why='', priority='urgent', at='', to='')); self.do('a', cycle.add, NS(project='warda', task='بحث في الأدوات', id='dev-1', why='', priority='normal', at='', to=''))
        self.can('b', 'voice', why='المفتاح ناقص'); self.assertNotEqual(self.start('b')['started'], 'w-film-1'); self.end('b')                        # عاجلة، لكن بلا صوت لا فيلم: يأخذ صورة
        with self.assertRaisesRegex(ValueError, r'لا يستطيع بعد: توليد صوت.*المفتاح ناقص.*equip\.py check'): self.start('b', id='w-film-1')
        self.can('b', 'image', 'film'); self.assertEqual(self.start('b')['started'], 'dev-1'); self.end('b')                                          # بلا محرّك: النصّ والأدوات وحدها
        with self.assertRaisesRegex(ValueError, r'3 لا يستطيعها هذا الجهاز'): self.start('b')
        with self.on('b'): self.assertFalse(cycle.check(cycle.load(), quiet=True)['due'])                                                          # ولا تُجدوَل له جلسة على ما لا يقدره
        self.assertEqual(self.start('a')['started'], 'w-film-1')                                                                                      # ومن يستطيع يأخذها
        with self.on('b'): (meter.STATE / 'equip/ready.json').unlink()
        with self.assertRaisesRegex(ValueError, r'لم يُجهَّز للإنتاج بعد: bash tools/setup\.sh all'): self.start('b')

    def test_everyone_sees_what_each_machine_can_do(self):
        self.can('b', 'publish')
        with self.on('b'): s = T.Shared(); s.deal(lambda: T.edit(s.table, lambda d: T.mine(d, s.me)), 'look', [s.table])
        with self.on('a'): T.sync(); self.assertEqual(T.table()['workers']['codex-1']['can'], ['text', 'image', 'film', 'voice']); self.assertIn('لا يستطيع بعد: نشر', T.status(T.Shared()))

    def test_alone_nothing_changes(self):
        with self.on('a'), mock.patch.dict(os.environ, STUDIO_SHARED='off'):
            shutil.rmtree(self.tmp / 'a/.studio-local/shared'); cycle.STATE.unlink(); d = cycle.blank(); d['stopped'] = False; d['queue'] = [dict(id='x-img-1', project='rayhan', task='x', priority='normal', status='queued', seq=0, **{'for': 'codex'})]; cycle.save(d)
            self.assertEqual(cycle.start(cycle.load(), NS_START)['started'], 'x-img-1'); self.assertEqual((cycle.raw()['version'], 'at' in cycle.raw()), (1, False)); self.assertEqual(cycle.desk().name, 'now.json')

    def test_a_worker_who_left_midway_hands_over_only_after_absence(self):
        a = self.start('a')['started']; self.assertFalse('abandoned' in self.start('b')); self.end('b')
        with self.assertRaisesRegex(ValueError, 'ما زال يعمل'): self.do('b', cycle.take, NS(id=a, why='أكمله'), True)
        self.shift = timedelta(hours=7); self.assertEqual(self.do('b', cycle.take, NS(id=a, why='غاب'), True)['of'], 'claude-1'); self.end('b')
        with self.on('b'): self.assertEqual({x['id']: x['status'] for x in cycle.load()['queue']}[a], 'done')

    # ── العمل الواحد ──
    def test_one_work_one_worker_in_both_languages(self):
        with self.on('a'): T.fence('rayhan', T.base('scan-ar'), 'فيلم المسح')
        with self.on('b'), self.assertRaisesRegex(ValueError, 'بيد claude-1.*فيلم المسح'): T.fence('rayhan', T.base('scan-en'), 'تسليم')
        f = self.tmp / 'scan-en.png'; f.write_bytes(b'x')
        with self.on('b'), self.assertRaisesRegex(ValueError, 'بيد claude-1'): uploads.begin('image', 'rayhan', 'scan-en.png', f, 'f' * 64, {}, 'scan-en')                       # ولا يُسلَّم من عنده
        with self.on('b'): self.assertEqual(uploads.rows(), [])

    def test_the_card_takes_the_work(self):
        args = lambda work: NS(cmd='card', project='rayhan', role='maker', task='مشهد واحد', work=work, files=[])
        with self.on('a'), mock.patch.object(card, 'card', lambda *a: ''): self.start('a'); card.run(args('scan-ar')); self.assertEqual(T.table()['claims']['rayhan/scan']['task'], 'r-img-1')
        with self.on('b'), mock.patch.object(card, 'card', lambda *a: ''), self.assertRaisesRegex(ValueError, 'بيد claude-1'): card.run(args('scan'))
        self.end('a')                                                                                                                                # أُغلقت المهمة: ما حُجز لها يعود متاحاً
        with self.on('b'), mock.patch.object(card, 'card', lambda *a: ''): card.run(args('scan')); self.assertEqual(T.table()['claims']['rayhan/scan']['by'], 'codex-1')

    # ── ما يفعله عامل واحد في كل لحظة ──
    def test_one_publisher_and_one_trend_watcher(self):
        with self.on('a'), T.holding('publish', 'إرسال'):
            with self.on('b'), self.assertRaisesRegex(ValueError, 'النشر بيد claude-1'): T.holding('publish').__enter__()
        with self.on('b'), T.holding('publish'): self.assertEqual(T.table()['holds']['publish']['by'], 'codex-1')
        with self.on('a'): T.sync(); self.assertEqual(T.table()['holds'], {})

    def test_a_session_that_never_joined_cannot_repeat_anyones_work(self):
        """«واهم شي عدم تداخل او تكرار العمل» (المالك، ٢٦ ديسمبر ٢٠٢٦): جهاز استعاد الذاكرة من نسخة ولم يدخل، وجهاز فارغ تماماً."""
        shutil.copytree(self.tmp / 'a/studio-state', self.tmp / 'c/studio-state'); (self.tmp / 'c/.studio-local/studio').mkdir(parents=True); shutil.copy2(self.tmp / 'a/.studio-local/studio/cycle.json', self.tmp / 'c/.studio-local/studio/cycle.json')
        (self.tmp / 'd/studio-state/studio-overview').mkdir(parents=True); (self.tmp / 'd/.studio-local/studio').mkdir(parents=True)
        with self.on('c'): board.write(board.state() / 'drive.json', dict(root='r', shared='box')); had = cycle.STATE.read_bytes()
        args = NS(cmd='card', project='rayhan', work='scan', role='producer', task='نصّ', files=[])
        for w, env in (('c', {}), ('d', dict(GDRIVE_REFRESH_TOKEN='x'))):
            with mock.patch.dict(os.environ, env):
                with self.assertRaisesRegex(ValueError, 'لم تدخلها بعد'): self.start(w)
                with self.on(w):
                    for hold in ('publish', 'board'):
                        with self.assertRaisesRegex(ValueError, 'لم تدخلها بعد'): T.holding(hold).__enter__()
                    with self.assertRaisesRegex(ValueError, 'لم تدخلها بعد'): T.fence('rayhan', 'scan')
                    with mock.patch.object(card, 'card', lambda *a: self.fail('بطاقة لجلسة لم تدخل')), self.assertRaisesRegex(ValueError, 'لم تدخلها بعد'): card.run(args)
        with self.on('c'): self.assertEqual(cycle.STATE.read_bytes(), had)
        said = io.StringIO()
        with contextlib.redirect_stderr(said): self.do('c', cycle.stop, NS(scope='production', words='وقّف'))                                          # كلمة المالك لا تُردّ، ويُقال إنها بقيت هنا
        self.assertIn('ادخل ثم أعد الأمر', said.getvalue())
        with self.on('c'): self.assertTrue(cycle.load()['stopped']); T.Shared().enter('', 'claude')
        self.can('c'); self.assertTrue(self.start('c')['started'])
        with self.on('d'): board.write(board.state() / 'drive.json', dict(root='r')); T.lone(); self.assertIsNone(T.fence('rayhan', 'scan'))              # ذاكرة لم تصبح مشتركة: عامل وحيد كما كان

    def test_code_is_not_saved_while_the_other_is_editing_the_tools(self):
        """«او اخلي شات gpt يعدل الجيت هب» (المالك، ٢٦ ديسمبر ٢٠٢٦): فحص ما قبل كل حفظ يسأل من بيده التعديل."""
        def scan(w, where='--staged'):
            with self.on(w), mock.patch.object(vault, 'staged', lambda: []), mock.patch.object(vault, 'tracked', lambda: []), mock.patch('sys.argv', ['vault.py', 'scan', where]), contextlib.redirect_stdout(io.StringIO()): vault.main()
        scan('a'); scan('b')
        with self.on('a'), T.holding('code', 'الطابور'):
            with self.assertRaisesRegex(ValueError, 'تعديل الأدوات بيد claude-1'): scan('b')
            scan('b', '--tracked'); scan('a')
            with mock.patch.object(vault, 'sweep', lambda items: ([('tests/old.py', 9, 'مثال')], 1, 0)):                                      # مثال اختبار مكتشف لا يسبق السؤال
                with self.assertRaisesRegex(ValueError, 'تعديل الأدوات بيد claude-1'): scan('b')
                with self.assertRaises(SystemExit): scan('a')
        scan('b')

    def test_what_a_machine_spent_is_kept_before_it_leaves(self):
        """مهمة Codex السحابية جهاز يزول، وسجلّ استهلاكه يزول معه: خرج أول Codex حقيقي (٢٧ ديسمبر ٢٠٢٦) ولم يُقرأ سجله، لأنه كان يُقرأ عند نشر اللوحة وحده."""
        real, asked = T.subprocess.run, []
        def fake(cmd, **k):
            if not str(cmd[1]).endswith('_use.py'): return real(cmd, **k)
            asked.append(Path(cmd[1]).stem)
            if 'codex' in cmd[1]: board.write(board.state() / 'studio-overview/codex.json', dict(days={'2026-01-02': 1}))
        with self.on('b'), mock.patch.dict(os.environ, STUDIO_RUN='production'), mock.patch.object(T.subprocess, 'run', fake), mock.patch('sys.argv', ['together.py', 'leave']): self.assertIn('خرج codex-1', T.main())
        self.assertEqual(asked, ['claude_use', 'codex_use'])
        with self.on('a'): T.sync(); self.assertEqual(board.read(board.state() / 'studio-overview/codex.json', {}), dict(days={'2026-01-02': 1}))
        order = []
        with self.on('a'), mock.patch.object(T, 'spent', lambda every=0: order.append(('spent', every))), mock.patch.object(T, 'deal', lambda *a, **k: order.append(a[1])), mock.patch.object(T, 'sync', lambda *a, **k: order.append(a[0])):
            cycle.obey('end'); cycle.obey('add')
            with contextlib.redirect_stdout(io.StringIO()): card.run(NS(cmd='handoff', project='rayhan', work='tea', stage='text', by='writer', out=['studio-state/rayhan/board.json'], decision='نصّ أول', next='voice', waits=''))
        self.assertEqual(order, [('spent', 0), 'cycle end', 'cycle add', ('spent', 10), 'handoff'])

    def test_the_daily_watch_has_one_owner(self):
        self.do('a', cycle.daily, NS(id='trig_demo', off=False))
        with self.on('b'): T.sync(); r = cycle.check(cycle.load(), quiet=True); self.assertFalse(any(x['kind'] == 'research' for x in r['reasons'])); self.assertNotIn('trig_demo', r['todo'])                 # مجدولة عند غيره: لا يبحث مرتين ولا يطلب تعطيل ما ليس عنده
        self.do('b', cycle.stop, NS(scope='all', words='وقّف الكل'))
        with self.on('b'): self.assertIn('مجدولة عند claude-1', cycle.check(cycle.load(), quiet=True)['todo'])

    def test_an_upload_is_retried_by_whoever_has_the_file(self):
        rows = [dict(name='x', by='claude-1'), dict(name='y', by='codex-1'), dict(name='old')]
        with self.on('b'): self.assertEqual([r['name'] for r in uploads.ours(rows)], ['y', 'old'])

    def test_a_voice_paid_for_once_is_heard_by_both(self):
        with self.on('a'): f = meter.STATE / 'projects/rayhan/videos/scan/edit/take-1/voice.mp3'; f.parent.mkdir(parents=True); f.write_bytes(b'mp3' * 40); sha = T.store(f)
        with self.on('b'): to = meter.STATE / 'projects/rayhan/videos/scan/edit/take-1/voice.mp3'; self.assertEqual(T.bring('0' * 64, to), ''); self.assertEqual(T.bring(sha, to), str(to)); self.assertEqual(to.read_bytes(), f.read_bytes())

    def test_a_rehearsal_chain_never_meets_the_real_one(self):
        with mock.patch.dict(os.environ, STUDIO_CHAIN='rehearsal'):
            (self.tmp / 'c/studio-state/studio-overview').mkdir(parents=True)
            with self.on('c'), self.assertRaisesRegex(ValueError, 'لا ذاكرة مشتركة'): T.Shared().enter('', 'claude')
        with self.on('a'), mock.patch.dict(os.environ, STUDIO_CHAIN='rehearsal'): self.assertEqual(T.Shared().chain, 'main')                             # من دخل سلسلة بقي فيها


    # ── اللوحة من أي جهاز ──
    def test_the_small_pictures_travel_and_are_never_lost_by_one_machine(self):
        """أصولها على جهاز من صنعها وحده. جُرّب ٢٧ ديسمبر ٢٠٢٦: لوحة العامل الآخر خرجت بلا ٥٣٧ صورة."""
        box = lambda w: self.tmp / w / '.studio-local/thumbs'; names = lambda w: sorted(f.name for f in box(w).glob('*')); box('a').mkdir()
        for i in range(40): (box('a') / f'picture-{i:016x}-10-{1000 + i}.webp').write_bytes(b'RIFF%d' % i)
        (box('a') / 'light-00-5-5.webp').write_bytes(b'x'); (box('a') / 'half.webp.77.tmp').write_bytes(b'x'); all_ = [n for n in names('a') if n.startswith('picture')]
        for w in 'ab':
            with self.on(w): T.sync(quiet=False)
        self.assertEqual(names('b'), all_); shutil.rmtree(box('b'))                                                       # ضاع المجلد من جهاز واحد: يعود إليه، ولا يُحذف من عند غيره
        with self.on('b'): (board.state() / 'rayhan/n.json').write_text('{}'); T.sync(quiet=False)
        self.assertEqual(names('b'), all_)
        (box('b') / all_[0]).unlink(); (box('b') / 'picture-0000000000000000-11-2000.webp').write_bytes(b'RIFFnew')         # الأصل تغيّر فصُنع أحدث منها
        for w in 'ba':
            with self.on(w): T.sync(quiet=False)
        self.assertEqual([n for n in names('a') if n.startswith('picture')], sorted(all_[1:] + ['picture-0000000000000000-11-2000.webp']))
        with self.on('a'): self.assertTrue(T.allowed('.studio-local/thumbs/a-1-2.webp')); self.assertFalse(T.allowed('.studio-local/thumbs/a.py')); self.assertFalse(T.allowed('.studio-local/thumbs/../x.webp'))


class Codex(unittest.TestCase):
    def test_codex_reads_the_same_rules_and_the_same_team(self): self.assertEqual(codex_files.wrong(), [])
    def test_the_rules_fit_what_codex_reads(self): self.assertLess(len((Path(cycle.__file__).parent / 'AGENTS.md').read_bytes()), 32 * 1024)


if __name__ == '__main__': unittest.main()
