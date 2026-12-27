"""الشغل المشترك: عاملان بمجلدين منفصلين وDrive وهمي يطبّق قاعدته الوحيدة: معرّف واحد لا يُنشأ مرتين."""
import contextlib, hashlib, io, json, os, shutil, tempfile, threading, unittest
from datetime import timedelta
from pathlib import Path
from unittest import mock
import board, together as T
from tools.blend import blend


class Fake(T.Drive):
    """Drive في الذاكرة. down: انقطاع. lost: يصل القيد وينقطع الردّ. dead: أرقام لم تعد صالحة."""
    def __init__(self): self.rows, self.n, self.lock, self.down, self.lost, self.dead, self.calls, self.box, self.unseen, self.asked = {}, 0, threading.Lock(), False, False, set(), 0, 'box', set(), []
    def up(self):
        self.calls += 1
        if self.down: raise T.Away('Drive لا يُوصل الآن: تجربة')
    def ids(self, n=60):
        self.up()
        with self.lock: self.n += n; return [f'id{self.n - i:05d}' for i in range(n)]
    def look(self, key): self.up(); self.asked.append(key); r = self.rows.get(key); return None if not r else {**r['props'], 'id': key, 'at': r['at']}
    def body(self, key): self.up(); return self.rows[key]['body']
    def create(self, key, name, props, body):
        self.up(); assert all(len((k + v).encode()) <= 124 for k, v in props.items()) and len(props) <= 30, props
        with self.lock:
            if key in self.dead: return None
            if key in self.rows: return False
            self.rows[key] = dict(name=name, props=dict(props), body=body, at=board.now().replace(microsecond=len(self.rows)).isoformat(), n=len(self.rows))
        if self.lost: self.lost = False; return False          # أعاد urllib الطلب نفسه بعد انقطاع: ٤٠٩ على قيدنا نحن
        return True
    def found(self, chain, since='', **more): self.up(); return sorted(({**r['props'], 'id': k, 'at': r['at'], 'n': r['n']} for k, r in self.rows.items() if k not in self.unseen and r['at'] > since and all(r['props'].get(a) == b for a, b in dict(chain=chain, **more).items())), key=lambda r: -r['n'])
    def renext(self, key, to): self.up(); self.rows[key]['props']['next'] = to; return to
    def trash(self, key): self.up(); del self.rows[key]


@contextlib.contextmanager
def nogate(alone=False): yield


class Two(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, self.tmp); self.drive = Fake(); os.environ.pop('STUDIO_OWNER_SAID', None)
        e = mock.patch.object(T.board, 'clean', board.clean); e.start(); self.addCleanup(e.stop)
        self.a = self.worker('a'); self.put(self.a, 'rayhan/MEMORY.md', 'سطر أول\n'); self.put(self.a, 'rayhan/board.json', dict(items=[dict(id='one', s=1)])); self.a.first('claude-1', 'claude')
        self.b = self.worker('b'); self.b.enter('', 'codex')

    def worker(self, name):
        root = self.tmp / name; (root / 'studio-state/studio-overview').mkdir(parents=True)
        def files(): return [(p.relative_to(root).as_posix(), p) for p in sorted(root.rglob('*')) if p.is_file() and (p.relative_to(root).parts[0] == 'studio-state' or p.name == 'cycle.json') and not p.name.endswith('.tmp')]
        return T.Shared(root, self.drive, files, 'test', nogate)
    def put(self, w, name, data): f = w.root / 'studio-state' / name; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    def get(self, w, name): f = w.root / 'studio-state' / name; return (json.loads(f.read_text(encoding='utf-8')) if name.endswith('.json') else f.read_text(encoding='utf-8')) if f.is_file() else None
    def sync(self, w, really=False): return w.deal(lambda: None, 'sync', really=really)
    def claim(self, w, work, **k): return w.deal(lambda: T.edit(w.table, lambda d: T.claim(d, w.me, 'rayhan', work, **k)), 'claim', [w.table], must=True)
    def later(self, hours): n = board.now() + timedelta(hours=hours); return mock.patch.object(T.board, 'now', lambda: n)

    # ── الذاكرة الواحدة ──
    def test_joiner_gets_the_memory_and_a_free_name(self):
        self.assertEqual(self.b.me['name'], 'codex-1'); self.assertEqual(self.get(self.b, 'rayhan/MEMORY.md'), 'سطر أول\n'); self.sync(self.a)
        self.assertEqual(set(T.read(self.a.table)['workers']), {'claude-1', 'codex-1'}); self.assertEqual(T.read(self.a.table), T.read(self.b.table))

    def test_a_new_machine_learns_the_folder_from_the_memory_itself(self):
        """جهاز جديد لا يعرف مجلد السلسلة على Drive. جُرّب ٢٧ ديسمبر ٢٠٢٦: كتب أول قيد له بلا مجلد."""
        self.put(self.a, 'drive.json', {'shared': 'box'}); self.sync(self.a); c = self.worker('c'); c.drive = fresh = Fake(); fresh.rows, fresh.box = self.drive.rows, ''; fresh.n = 5000
        c.enter('', 'claude'); self.assertEqual((fresh.box, c.kept('chain.json')['box'], c.me['name']), ('box', 'box', 'claude-2'))
        self.put(self.a, 'drive.json', {}); self.sync(self.a); d = self.worker('d'); d.drive = bare = Fake(); bare.rows, bare.box = self.drive.rows, ''; bare.n = 9000
        with self.assertRaisesRegex(ValueError, 'ليس فيها مجلد السلسلة'): d.enter('', 'claude')
        self.assertEqual(d.me, {})

    def test_a_file_arrives_with_the_time_it_was_written(self):
        """اللوحة تقرأ من وقت الملف متى عُمل على الفيلم: بلا هذا يصير كل قديم وصل اليوم عملَ اليوم."""
        f = self.a.root / 'studio-state/rayhan/old.json'; self.put(self.a, 'rayhan/old.json', {'x': 1}); os.utime(f, (1_700_000_000,) * 2); self.sync(self.a); self.a.full(self.a.kept('chain.json')); self.put(self.a, 'rayhan/late.json', {'x': 1}); self.sync(self.a)
        c = self.worker('c'); c.enter('', 'claude'); at = lambda w, n: int((w.root / 'studio-state/rayhan' / n).stat().st_mtime); self.assertEqual(at(c, 'old.json'), 1_700_000_000); self.assertLess(abs(at(c, 'late.json') - at(self.a, 'late.json')), 5)
        n = board.now(); g = self.a.root / 'studio-state/rayhan/new.json'; self.put(self.a, 'rayhan/new.json', {'x': 2})
        with mock.patch.object(T.board, 'now', lambda: n - timedelta(hours=9)): self.sync(self.a)
        self.sync(self.b); self.assertLess(abs(at(self.b, 'new.json') - (n - timedelta(hours=9)).timestamp()), 5)

    def test_what_one_writes_reaches_the_other_and_both_additions_stay(self):
        self.put(self.a, 'rayhan/MEMORY.md', 'سطر أول\nمن الأول\n'); self.put(self.b, 'rayhan/MEMORY.md', 'سطر أول\nمن الثاني\n')
        self.put(self.a, 'rayhan/board.json', dict(items=[dict(id='one', s=2)])); self.put(self.b, 'rayhan/board.json', dict(items=[dict(id='one', s=1), dict(id='two', s=1)])); self.put(self.b, 'rayhan/new.json', {'x': 1})
        self.sync(self.a); self.sync(self.b); self.sync(self.a)
        for w in (self.a, self.b): self.assertEqual(sorted(self.get(w, 'rayhan/MEMORY.md').split()), sorted('سطر أول من الأول من الثاني'.split())); self.assertEqual(self.get(w, 'rayhan/board.json'), {'items': [{'id': 'one', 's': 2}, {'id': 'two', 's': 1}]}); self.assertEqual(self.get(w, 'rayhan/new.json'), {'x': 1})

    def test_one_value_two_answers_keeps_the_other_aside(self):
        self.put(self.a, 'rayhan/style.json', {'look': 'أ'}); self.sync(self.a); self.sync(self.b)
        self.put(self.a, 'rayhan/style.json', {'look': 'ب'}); self.sync(self.a); self.put(self.b, 'rayhan/style.json', {'look': 'ج'}); f = self.b.root / 'studio-state/rayhan/style.json'; os.utime(f, (f.stat().st_mtime + 9,) * 2); self.sync(self.b); self.sync(self.a)
        self.assertEqual([self.get(w, 'rayhan/style.json') for w in (self.a, self.b)], [{'look': 'ج'}] * 2); kept = [p.read_text(encoding='utf-8') for p in (self.b.home / 'aside').rglob('style.json')]; self.assertEqual(len(kept), 1); self.assertIn('ب', kept[0]); self.assertIn('style.json · look', (self.b.home / 'log.jsonl').read_text(encoding='utf-8'))

    def test_deleting_travels_but_a_lost_memory_does_not(self):
        for i in range(40): self.put(self.a, f'rayhan/posts/{i}.json', {'i': i})
        self.sync(self.a); self.sync(self.b); (self.b.root / 'studio-state/rayhan/posts/3.json').unlink(); self.sync(self.b); self.sync(self.a); self.assertIsNone(self.get(self.a, 'rayhan/posts/3.json'))
        shutil.rmtree(self.b.root / 'studio-state/rayhan')
        with self.assertRaisesRegex(ValueError, 'ناقصاً من ذاكرة هذا الجهاز'): self.sync(self.b)
        self.sync(self.a); self.assertEqual(self.get(self.a, 'rayhan/posts/7.json'), {'i': 7}); self.sync(self.b, really=True); self.sync(self.a); self.assertIsNone(self.get(self.a, 'rayhan/posts/7.json'))

    def test_edited_here_and_deleted_there_stays(self):
        self.put(self.a, 'rayhan/x.json', {'v': 1}); self.sync(self.a); self.sync(self.b); (self.a.root / 'studio-state/rayhan/x.json').unlink(); self.sync(self.a); self.put(self.b, 'rayhan/x.json', {'v': 2}); self.sync(self.b); self.sync(self.a); self.assertEqual(self.get(self.a, 'rayhan/x.json'), {'v': 2})

    def test_key_shaped_text_and_half_written_json_stay_here(self):
        self.put(self.a, 'rayhan/leak.md', 'token: ' + 'gh' + 'p_' + 'A1b2' * 9 + '\n'); (self.a.root / 'studio-state/rayhan/half.json').write_text('{"a": ', encoding='utf-8'); self.put(self.a, 'rayhan/ok.json', {'a': 1})
        with contextlib.redirect_stderr(io.StringIO()) as err: self.sync(self.a)
        self.sync(self.b); self.assertIsNone(self.get(self.b, 'rayhan/leak.md')); self.assertIsNone(self.b.root.joinpath('studio-state/rayhan/half.json').exists() or None); self.assertEqual(self.get(self.b, 'rayhan/ok.json'), {'a': 1}); self.assertIn('leak.md', err.getvalue()); self.assertNotIn('A1b2', err.getvalue())
        (self.a.root / 'studio-state/rayhan/half.json').write_text('{"a": 5}', encoding='utf-8')
        with contextlib.redirect_stderr(io.StringIO()): self.sync(self.a)
        self.sync(self.b); self.assertEqual(self.get(self.b, 'rayhan/half.json'), {'a': 5})

    def test_only_memory_paths_are_written(self):
        for bad in ('../x.json', '/etc/x', 'board.py', '.claude/settings.json', '.studio-local/shared/me.json', 'studio-state/../board.py', 'studio-state/x/cookies.json', '.studio-local/projects/p/library/a.json', ''): self.assertFalse(T.allowed(bad), bad)
        for ok in ('studio-state/rayhan/board.json', '.studio-local/studio/cycle.json', '.studio-local/projects/rayhan/videos/v/edit/scene.json'): self.assertTrue(T.allowed(ok), ok)

    # ── لا تداخل ──
    def test_the_same_work_goes_to_one_worker(self):
        self.claim(self.a, 'winter-sun', what='كاروسيل')
        with self.assertRaisesRegex(ValueError, 'بيد claude-1.*كاروسيل.*خذ عملاً غيره'): self.claim(self.b, 'winter-sun')
        self.claim(self.b, 'two-lids'); self.claim(self.a, 'winter-sun'); self.assertEqual({k: c['by'] for k, c in T.read(self.a.table)['claims'].items()}, {'rayhan/winter-sun': 'claude-1', 'rayhan/two-lids': 'codex-1'})

    def test_a_real_race_has_one_winner_every_time(self):
        for n in range(6):
            got = {}; go = threading.Barrier(2)
            def run(w, name):
                go.wait()
                try: got[name] = self.claim(w, f'work-{n}')['by']
                except ValueError as e: got[name] = str(e)
            ts = [threading.Thread(target=run, args=(w, k)) for w, k in ((self.a, 'a'), (self.b, 'b'))]; [t.start() for t in ts]; [t.join() for t in ts]
            won = [v for v in got.values() if v in ('claude-1', 'codex-1')]; self.assertEqual(len(won), 1, got); self.assertTrue(any('خذ عملاً غيره' in v for v in got.values()), got)
        self.sync(self.a); self.sync(self.b); self.assertEqual(T.read(self.a.table)['claims'], T.read(self.b.table)['claims'])

    def test_losing_the_race_undoes_the_decision_and_repeats_it(self):
        seen = []; f = self.b.root / '.studio-local/studio/cycle.json'
        def decide():
            seen.append(1)
            if len(seen) == 1: self.put(self.a, 'rayhan/late.json', {'n': 1}); self.sync(self.a)          # الأول يسبق بين القراءة والتثبيت
            T.edit(self.b.table, lambda d: T.claim(d, self.b.me, 'rayhan', 'once')); return len(seen)
        self.assertEqual(self.b.deal(decide, 'claim', [self.b.table], must=True), 2); self.assertEqual(self.get(self.b, 'rayhan/late.json'), {'n': 1}); self.sync(self.a); self.assertEqual(T.read(self.a.table)['claims']['rayhan/once']['by'], 'codex-1')

    def test_an_answer_lost_on_the_way_is_not_a_lost_race(self):
        self.drive.lost = True; self.claim(self.a, 'kept'); n = len(self.drive.rows); self.sync(self.b); self.assertEqual(T.read(self.b.table)['claims']['rayhan/kept']['by'], 'claude-1'); self.assertEqual(len(self.drive.rows), n)

    def test_abandoned_work_is_taken_only_after_absence_or_by_the_owner(self):
        self.claim(self.a, 'long')
        with self.assertRaisesRegex(ValueError, 'بكلام المالك'): self.claim(self.b, 'long', take='تأخر')
        with self.later(7): self.claim(self.b, 'long', take='غاب'); self.assertEqual(T.read(self.b.table)['claims']['rayhan/long']['by'], 'codex-1')
        self.claim(self.a, 'other')
        with mock.patch.dict(os.environ, STUDIO_OWNER_SAID='خلّي الثاني يكملها'): self.claim(self.b, 'other', take='بكلام المالك')
        with self.assertRaisesRegex(ValueError, 'بيد codex-1'): self.claim(self.a, 'other')

    def test_release_and_history(self):
        self.claim(self.a, 'x1', task='t9'); self.a.deal(lambda: T.edit(self.a.table, lambda d: T.release(d, self.a.me, ['rayhan/x1'])), 'release', [self.a.table]); self.claim(self.b, 'x1'); d = T.read(self.b.table); self.assertEqual((d['done'][0]['by'], d['done'][0]['task']), ('claude-1', 't9'))

    def test_one_publisher_at_a_time_and_a_forgotten_hold_ends(self):
        put = lambda w: w.deal(lambda: T.edit(w.table, lambda d: T.hold(d, w.me, 'publish')), 'hold', [w.table], must=True); put(self.a)
        with self.assertRaisesRegex(ValueError, 'النشر بيد claude-1'): put(self.b)
        with self.later(1): put(self.b)

    # ── الانقطاع والجلسات ──
    def test_offline_never_starts_but_keeps_what_was_written(self):
        self.drive.down = True
        with self.assertRaisesRegex(ValueError, 'لا يبدأ عمل مشترك بلا اتصال'): self.claim(self.b, 'z')
        self.assertEqual(T.read(self.b.table)['claims'], {}); self.put(self.b, 'rayhan/off.json', {'v': 1})
        with contextlib.redirect_stderr(io.StringIO()): self.sync(self.b)
        self.drive.down = False; self.sync(self.b); self.sync(self.a); self.assertEqual(self.get(self.a, 'rayhan/off.json'), {'v': 1})

    def test_a_newer_session_takes_the_name_and_the_old_one_stops(self):
        self.claim(self.a, 'mid'); c = self.worker('c')
        with self.assertRaisesRegex(ValueError, 'لعامل آخر'): c.enter('claude-1', 'claude')
        with self.assertRaisesRegex(ValueError, 'قد تكون جلسته تعمل'): c.enter('', 'claude', again='claude-1', why='الحاوية تجدّدت')
        with mock.patch.dict(os.environ, STUDIO_OWNER_SAID='كمّل'): c.enter('', 'claude', again='claude-1', why='الحاوية تجدّدت')
        self.assertEqual(c.me['name'], 'claude-1'); self.claim(c, 'mid')
        with self.assertRaisesRegex(ValueError, 'صار لجلسة أحدث'): self.claim(self.a, 'mid2')
        self.assertNotIn('rayhan/mid2', T.read(self.b.table)['claims'])

    def test_a_copied_machine_takes_its_own_name(self):
        """بيئة Codex المحفوظة تُنسخ لكل مهمة جديدة ومعها الاسم والرمز: نسختان باسم واحد تعملان العمل مرتين (٢٧ ديسمبر ٢٠٢٦)."""
        self.sync(self.b); shutil.copytree(self.b.root, self.tmp / 'twin'); c = self.worker('twin-files'); c.__init__(self.tmp / 'twin', self.drive, lambda r=self.tmp / 'twin': [(p.relative_to(r).as_posix(), p) for p in sorted(r.rglob('*')) if p.is_file() and p.relative_to(r).parts[0] == 'studio-state' and not p.name.endswith('.tmp')], 'test', nogate)
        self.assertEqual(c.me['name'], 'codex-1'); self.claim(self.b, 'mine')
        with self.assertRaises(T.Twin): self.claim(c, 'mine')
        with self.assertRaises(T.Twin): self.sync(c)                                                       # ولا يُنسى بعد أول مرة
        self.assertEqual(c.fork(), 'codex-1'); self.assertEqual(c.me['name'], 'codex-2'); self.claim(c, 'other')
        with self.assertRaisesRegex(ValueError, 'بيد codex-1'): self.claim(c, 'mine')
        self.claim(self.b, 'third'); self.sync(self.a); self.assertEqual({k: x['by'] for k, x in T.read(self.a.table)['claims'].items()}, {'rayhan/mine': 'codex-1', 'rayhan/other': 'codex-2', 'rayhan/third': 'codex-1'}); self.assertFalse((c.home / 'aside').exists())

    def test_two_copies_never_write_with_one_reserved_number(self):
        """النسختان ومعهما أرقام Drive المحجوزة نفسها: ملف من إحداهما كان يقع في مكان القيد التالي فتقف السلسلة على الجميع."""
        self.claim(self.b, 'first'); ids = self.b.kept('ids.json'); self.assertTrue(ids['ids']); mine = self.b.spare(); self.b.keep('ids.json', ids)
        with mock.patch.object(T, 'hardware', lambda: 'other'): self.assertNotEqual(self.b.spare(), mine)
        self.assertEqual(len(T.hardware()), 16); self.assertEqual(T.hardware(), T.hardware())

    def test_its_own_unanswered_entry_is_not_a_twin(self):
        real = self.drive.create
        def cut(*a): real(*a); raise T.Away('انقطع بعد أن وصل')
        with mock.patch.object(self.drive, 'create', cut), self.assertRaisesRegex(ValueError, 'لم يبدأ شيء'): self.claim(self.a, 'far')
        self.claim(self.a, 'far'); self.assertEqual(T.read(self.a.table)['claims']['rayhan/far']['by'], 'claude-1')

    def test_joining_with_an_older_memory_moves_it_aside(self):
        c = self.worker('c'); self.put(c, 'rayhan/MEMORY.md', 'قديم\n'); self.put(c, 'rayhan/ghost.json', {'g': 1}); r = c.enter('', 'claude'); self.assertEqual((r['name'], r['aside']), ('claude-2', 2)); self.assertEqual(self.get(c, 'rayhan/MEMORY.md'), 'سطر أول\n'); self.assertIsNone(self.get(c, 'rayhan/ghost.json'))
        self.assertEqual(sorted(p.name for p in (c.home / 'aside').rglob('*') if p.is_file()), ['MEMORY.md', 'ghost.json']); self.sync(self.a); self.assertIsNone(self.get(self.a, 'rayhan/ghost.json'))

    def test_a_dead_reserved_number_is_replaced(self):
        self.drive.dead.add(self.a.kept('chain.json')['next']); self.sync(self.a); self.drive.dead.add(self.a.kept('chain.json')['next']); self.claim(self.a, 'after-dead')
        with self.assertRaisesRegex(ValueError, 'بيد claude-1'): self.claim(self.b, 'after-dead')          # يكتشف الاستبدال عند أول كتابة
        self.drive.dead.add(self.a.kept('chain.json')['next']); self.put(self.a, 'rayhan/quiet.json', {'q': 1}); self.sync(self.a)
        with self.later(13): self.sync(self.b)          # ومن يقرأ وحده يسأل بعد سكون طويل
        self.assertEqual(self.get(self.b, 'rayhan/quiet.json'), {'q': 1})

    def test_a_new_full_copy_shortens_the_way_for_newcomers(self):
        with mock.patch.object(T, 'FULL', 5):
            for i in range(12): self.put(self.a if i % 2 else self.b, 'rayhan/n.json', {'i': i}); self.sync(self.a if i % 2 else self.b)
        fulls = self.drive.found('test', kind='full'); self.assertEqual((len(fulls), fulls[-1]['of']), (3, 'self')); before = self.drive.calls; c = self.worker('c'); c.enter('', 'codex'); self.assertEqual(c.me['name'], 'codex-2'); self.assertEqual(self.get(c, 'rayhan/n.json'), {'i': 11}); self.assertLess(self.drive.calls - before, 22)
        self.put(c, 'rayhan/n.json', {'i': 99}); self.sync(c); self.sync(self.a); self.assertEqual(self.get(self.a, 'rayhan/n.json'), {'i': 99})

    def test_whoever_comes_late_reads_the_rest_in_one_go(self):
        """٤٨ قيداً واحداً واحداً: ٢٣ ثانية (٢٧ ديسمبر ٢٠٢٦). وما لم يظهر في البحث بعد يُقرأ برقمه، فلا يضيع ولا يُقفز فوقه."""
        for i in range(20): self.put(self.a, f'rayhan/{i}.json', {'i': i}); self.sync(self.a)
        self.drive.asked.clear(); steps = sorted((r['n'], k) for k, r in self.drive.rows.items()); self.drive.unseen = {steps[-1][1], steps[-9][1]}; self.sync(self.b)
        self.assertEqual([self.get(self.b, f'rayhan/{i}.json') for i in range(20)], [{'i': i} for i in range(20)]); self.assertLess(len(self.drive.asked), 12); self.assertEqual(self.b.near, {})
        self.drive.asked.clear(); c = self.worker('c'); c.enter('', 'claude'); self.assertEqual(self.get(c, 'rayhan/19.json'), {'i': 19}); self.assertLess(len(self.drive.asked), 12); self.sync(self.a); self.assertEqual(T.read(self.a.table), T.read(c.table))

    def test_a_second_chain_is_refused(self):
        with self.assertRaisesRegex(ValueError, 'موجودة على Drive'): self.worker('d').first('claude-9', 'claude')

    def test_no_change_no_entry(self):
        self.sync(self.a); n = len(self.drive.rows); [self.sync(self.a) for _ in range(3)]; self.assertEqual(len(self.drive.rows), n)


class Gate(unittest.TestCase):
    def test_a_writer_never_waits_for_itself(self):
        import board, time
        from tools import meter
        with tempfile.TemporaryDirectory() as t, mock.patch.object(meter, 'STATE', Path(t)):
            start = time.time()
            with board.locked('x'):
                with self.assertRaisesRegex(ValueError, 'من داخل كتابة'):
                    with board.gate(alone=True): pass
            with board.gate(alone=True): pass
            self.assertLess(time.time() - start, 2)


class Rules(unittest.TestCase):
    def mix(self, was, a, b, path='x.json', **k): out, why = blend(path, None if was is None else json.dumps(was).encode(), json.dumps(a).encode(), json.dumps(b).encode(), **k); return json.loads(out), why
    def test_counters_add_up(self): self.assertEqual(self.mix({'days': {'d': {'calls': 10}}}, {'days': {'d': {'calls': 15}}}, {'days': {'d': {'calls': 13}}}, 'studio-state/studio-overview/claude.json')[0], {'days': {'d': {'calls': 18}}})
    def test_an_ordinary_number_is_not_added(self): self.assertEqual(self.mix({'v': 1}, {'v': 2}, {'v': 3}), ({'v': 2}, ['v']))
    def test_two_records_with_one_number_both_stay(self): self.assertEqual(self.mix([], [{'id': 'e1', 'x': 1}], [{'id': 'e1', 'x': 2}], me='codex-1')[0], [{'id': 'e1', 'x': 2}, {'id': 'e1-codex-1', 'x': 1}])
    def test_deleted_by_one_untouched_by_the_other(self): self.assertEqual(self.mix({'q': [{'id': 1}, {'id': 2}]}, {'q': [{'id': 1}]}, {'q': [{'id': 1}, {'id': 2}], 'k': 1})[0], {'q': [{'id': 1}], 'k': 1})
    def test_scenes_of_a_film_are_never_mixed(self): out, why = self.mix({'scenes': [{'t': 1}, {'t': 1}]}, {'scenes': [{'t': 2}, {'t': 1}]}, {'scenes': [{'t': 1}, {'t': 5}]}); self.assertEqual((out['scenes'], why), ([{'t': 2}, {'t': 1}], ['scenes']))
    def test_two_notes_at_the_top_of_one_list_both_stay(self):
        old = [{'t': 'قديم', 'd': 1}, {'t': 'قديم', 'd': 1}]; out, why = self.mix({'notes': old}, {'notes': [{'t': 'أ'}, *old]}, {'notes': [{'t': 'ب'}, *old]}); self.assertEqual((out['notes'], why), ([{'t': 'ب'}, {'t': 'أ'}, *old], []))
    def test_two_events_in_one_second_both_stay(self): self.assertEqual(self.mix([{'at': 1}], [{'at': 1}, {'at': 2, 'by': 'a'}], [{'at': 1}, {'at': 2, 'by': 'b'}])[0], [{'at': 1}, {'at': 2, 'by': 'b'}, {'at': 2, 'by': 'a'}])
    def test_edits_far_apart_in_a_plain_list_both_stay(self): rows = [{'t': i // 2} for i in range(12)]; a, b = [{'t': 'أ'}, *rows[1:]], [*rows[:-1], {'t': 'ب'}]; self.assertEqual(self.mix(rows, a, b), ([{'t': 'أ'}, *rows[1:-1], {'t': 'ب'}], []))
    def test_a_list_both_started_keeps_both(self): self.assertEqual(self.mix({'k': 1}, {'k': 1, 'notes': [{'t': 'أ', 'x': [1]}]}, {'k': 1, 'notes': [{'t': 'ب', 'x': [1]}]})[0]['notes'], [{'t': 'ب', 'x': [1]}, {'t': 'أ', 'x': [1]}])
    def test_one_file_made_twice_from_nothing_is_one_of_them_whole(self): self.assertEqual(self.mix(None, {'scenes': [{'t': 1}]}, {'scenes': [{'t': 2}]}), ({'scenes': [{'t': 1}]}, ['scenes']))
    def test_the_file_keeps_its_own_look(self): self.assertEqual(blend('x.json', '{\n "a": "س"\n}'.encode(), '{\n "a": "س",\n "b": 1\n}'.encode(), '{\n "a": "س",\n "c": 1\n}'.encode())[0].decode(), '{\n "a": "س",\n "c": 1,\n "b": 1\n}')
    def test_log_lines_from_both(self): self.assertEqual(blend('r.jsonl', b'1\n', b'1\n2\n', b'1\n3\n')[0].split(), [b'1', b'2', b'3'])


if __name__ == '__main__': unittest.main()
