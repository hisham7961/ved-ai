"""الحارس قبل الصرف، وحساب الهدر، والسقف. ناقل مزيّف: لا شبكة ولا رصيد."""
import base64, contextlib, datetime as dt, io, json, os, shutil, subprocess, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import board, check_voice, cost
from tools import meter, voice

MEDIA = shutil.which('ffmpeg') and shutil.which('ffprobe')
V3 = 'eleven_v3'


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.r = Path(t.name).resolve()
        for k, v in (('ROOT', self.r), ('STATE', self.r / '.studio-local')):
            p = patch.object(meter, k, v)
            p.start()
            self.addCleanup(p.stop)

    def edit(self, pid, vid): return meter.STATE / 'projects' / pid / 'videos' / vid / 'edit'

    def take(self, pid, vid, name, credits, chars, seconds, sig='', model=V3, at=None, ledger=True, **more):
        """تسجيل محفوظ كما تتركه الأداة: مجلده وإيصاله، وسطره في الدفتر."""
        folder = self.edit(pid, vid) / name
        digest = f'{pid}-{vid}-{name}-{credits}'
        x = dict(provider=voice.PROVIDER, model=model, characters=chars, credits=credits, fingerprint=sig or digest, digest=digest, **({'at': at} if at else {}), **more)
        board.write(folder / 'receipt.json', x)
        board.write(folder / 'timings.json', dict(duration=seconds))
        (folder / 'voice.mp3').write_bytes(b'x')
        if ledger:
            book = board.state() / pid / 'production.json'
            d = board.read(book, dict(narrations={}, takes={}))
            d['narrations'][x['fingerprint']] = dict(video=vid, take=name, at=at or '2026-01-02T10:00:00+03:00', status='ready', credits=credits, characters=chars, seconds=seconds,
                                                     digest=digest, model=model, **({'trimmedFrom': more['trimmedFrom']['take']} if 'trimmedFrom' in more else {}))
            board.write(book, d)
        return folder

    def sent(self, pid, vid, seconds, name='v1'):
        board.write(board.state() / pid / 'receipts' / vid / f'{pid}-{vid}-ar-{name}.mp4.json', dict(project=pid, video=vid, seconds=seconds, status='checksum-verified'))

    def states(self): return {(r['project'], r['video'], r['take']): r['state'] for r in cost.judge(voice.history())}


class Plans(Base):
    def rows(self, **files):
        d = self.r / 'studio-state/studio-overview/plans/data'; d.mkdir(parents=True, exist_ok=True); [p.unlink() for p in d.glob('*.json')]
        for k, v in files.items(): (d / f'{k}.json').write_text(v if isinstance(v, str) else json.dumps(v, ensure_ascii=False), encoding='utf-8')
        faults = []; return [tuple(x[:3]) for x in cost.plans(faults)], faults

    def test_an_addition_without_titles_is_counted_and_does_not_stop_the_watch(self):
        """صفّ فيديو بلا عنوان أوقف مراقبة الرصيد كلها ليلة ٢٤ ديسمبر. وأول إصلاح أسقطه من العدّ بصمت، فرفضه المراجع."""
        got, faults = self.rows(videos=[dict(project='demo', title='فيلم', rec='one', beats=[dict(line='سطر')])], add=[dict(project='demo', id='x-1', line1='بوست', format='صورة'), dict(project='demo', id='x-2', format='فيديو', rec='two')])
        self.assertEqual(sorted(got), [('demo', 'x-2', 'two'), ('demo', 'فيلم', 'one')]); self.assertEqual(faults, []); self.assertEqual(cost.planned_recordings(), {('demo', 'one'), ('demo', 'two')})

    def test_a_broken_plan_is_told_and_the_rest_is_still_counted(self):
        got, faults = self.rows(a='{', b='null', c=[], d=[7, dict(title='بلا مشروع')], e=dict(videos=[dict(project='demo', title='فيلم', beats=[None, dict(line='س')])], items=[dict(project='demo', id='i', format='فيديو'), dict(project='demo', id='no')]), f=dict(videos=None, items=None))
        self.assertEqual(sorted(got), [('demo', 'i', ''), ('demo', 'فيلم', '')]); self.assertEqual(len(faults), 7); self.assertTrue(all(any(f'{k}.json' in x for x in faults) for k in 'abcdf')); self.assertFalse(any('e.json' in x for x in faults))

    def test_whoever_reads_the_number_hears_that_a_plan_was_not_read(self):
        """المراجع: نصف ملف مقصوصاً أنزل الحاجة من ٥٢٨٤ إلى ٣٢١٥، والمراقبة والسقف المقترح صامتان."""
        film = dict(project='demo', title='فيلم', beats=[dict(line='سطر أول'), dict(line='سطر ثانٍ')])
        _, faults = self.rows(videos=[film], cosm='{"videos": [{"proj'); self.assertEqual(len(faults), 1); got = []; self.assertEqual(len(cost.needed([], got)), 2 - cost.arabic_only('demo')); self.assertEqual(got, faults)
        for r in (cost.watch([])['alerts'], cost.propose([])['why']): self.assertIn('cosm.json', json.dumps(r, ensure_ascii=False)); self.assertIn('أكبر من المكتوب', json.dumps(r, ensure_ascii=False))
        for bad in ({'items': {}}, {'items': 'x'}, {'items': None}, {'rows': [film]}, {'videos': []}, {'videos': [], 'questions': [1]}, [], [{**film, 'beats': 6}], [{**film, 'rec': ['a']}], [{**film, 'title': 5}], [7]):      # صيغ المراجع الثالث: كانت تُنقص الحاجة أو توقف المراقبة بلا كلمة
            _, faults = self.rows(videos=[film], cosm=bad); self.assertEqual(len(faults), 1, bad); self.assertEqual(sum(x['name'] == 'فيلم' for x in cost.needed([])), 2 - cost.arabic_only('demo')); self.assertIn('cosm.json', json.dumps([cost.watch([])['alerts'], cost.propose([])['why']], ensure_ascii=False))
        _, faults = self.rows(videos='\ufeff' + json.dumps([film], ensure_ascii=False)); self.assertEqual(faults, []); self.assertNotIn('أكبر من المكتوب', json.dumps(cost.watch([]), ensure_ascii=False))      # علامة ترتيب البايتات ليست تلفاً


@unittest.skipUnless(MEDIA, 'FFmpeg needed')
class Guard(Base):
    LINES = ['وين راح الزبون؟', 'رجع بعد شوي.']

    def setUp(self):
        super().setUp()
        self.audio = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.0', '-f', 'mp3', '-'])
        self.asked = []

        def api(path, body=None):
            self.asked.append(body)
            n = len(body['text'])
            return dict(audio_base64=base64.b64encode(self.audio).decode(), alignment=dict(characters=list(body['text']),
                        character_start_times_seconds=[i * .9 / n for i in range(n)], character_end_times_seconds=[(i + 1) * .9 / n for i in range(n)])), 13
        for p in (patch.object(voice, 'api', api), patch.dict(os.environ, {'ELEVENLABS_API_KEY': 'fixture'})):
            p.start()
            self.addCleanup(p.stop)

    def speak(self, name='take-01', lines=None, **more):
        return voice.generate(self.edit('demo', 'latte') / name, lines or self.LINES, 'voice-one', V3, True, **more)

    def cap(self, n): cost.budget(cap={'credits': n, 'words': 'كلام مختلق', 'from': (board.now() - dt.timedelta(minutes=1)).isoformat()})

    def test_without_cap_or_reading_the_request_is_the_old_one_and_the_receipt_is_dated(self):
        out = self.speak()
        self.assertEqual(self.asked, [{'text': '\n'.join(self.LINES), 'model_id': V3, 'language_code': 'ar'}])
        self.assertEqual((out['sent'], out['credits']), (True, 13))
        at = voice.moment(voice.read(self.edit('demo', 'latte') / 'take-01/receipt.json')['at'])
        self.assertLess(abs((dt.datetime.now(dt.timezone.utc) - at).total_seconds()), 60)

    def test_the_same_words_and_narrator_are_offered_from_any_project_instead_of_paid_again(self):
        old = self.take('other', 'tea', 'take-07', 20, 50, 9, sig=voice.fingerprint(self.LINES, 'voice-one', V3))
        with self.assertRaises(voice.Held) as err: self.speak()
        self.assertIn(str(old / 'voice.mp3'), str(err.exception))
        (old / 'voice.mp3').unlink()
        with self.assertRaises(voice.Held) as err: self.speak()
        self.assertIn('النسخة الاحتياطية', str(err.exception))
        self.assertEqual(self.asked, [])
        self.assertFalse((self.edit('demo', 'latte') / 'take-01').exists())
        self.speak(settings={'seed': 3})      # محاولة ثانية مقصودة لها بصمتها
        self.assertEqual(len(self.asked), 1)

    def test_the_cap_stops_before_sending_and_counts_what_the_batch_spent(self):
        need = len('\n'.join(self.LINES))                       # بلا قياس يُحسب الحرف برصيد
        self.cap(need - 1)
        with self.assertRaises(voice.Held) as err: self.speak()
        self.assertIn('لا قياس لهذا المحرّك', str(err.exception))
        self.assertEqual(self.asked, [])
        self.cap(need)
        self.speak()
        self.cap(20)                                            # صُرف ١٣، والتالي بالنسبة نفسها يتجاوز
        with self.assertRaises(voice.Held) as err: self.speak('take-02', ['سطر آخر تماماً.', 'وهذا غيره.'])
        self.assertIn('صُرف من الدفعة 13 من سقف 20', str(err.exception))
        self.assertEqual(len(self.asked), 1)
        cost.budget(cap=None)
        self.speak('take-02', ['سطر آخر تماماً.', 'وهذا غيره.'])
        self.assertEqual(len(self.asked), 2)

    def test_a_request_with_no_receipt_yet_is_counted(self):
        self.take('demo', 'past', 'take-01', 44, 100, 9, at='2026-01-01T10:00:00+03:00')
        self.cap(100)
        self.assertEqual(voice.spent(voice.moment(cost.budget()['cap']['from']), voice.history()), 0)
        board.write(self.edit('demo', 'other') / 'take-01/request.json', dict(provider=voice.PROVIDER, model=V3, characters=220))
        self.assertEqual(voice.spent(voice.moment(cost.budget()['cap']['from']), voice.history()), 97)
        with self.assertRaises(voice.Held): self.speak()
        self.assertEqual(self.asked, [])

    def test_a_broken_cap_stops_and_never_means_no_cap(self):
        for bad in ({'credits': '100', 'from': board.now().isoformat()}, {'credits': 100}, {'credits': 100, 'from': 'اليوم'}):
            cost.budget(cap=bad)
            with self.assertRaises(voice.Held) as err: self.speak()
            self.assertIn('غير مقروء', str(err.exception))
        self.assertEqual(self.asked, [])

    def test_a_file_cut_in_half_stops_the_spending(self):
        self.cap(1); f = cost.place('voice-budget.json'); f.write_text(f.read_text(encoding='utf-8')[:30], encoding='utf-8')
        with self.assertRaisesRegex(voice.Held, 'ولا يُقرأ'): self.speak()
        self.assertEqual(self.asked, [])

    def test_a_request_without_a_receipt_is_not_paid_twice(self):
        with patch.object(voice, 'api', side_effect=TimeoutError):
            with self.assertRaises(Exception): self.speak('take-01')
        with self.assertRaisesRegex(voice.Held, 'لم يرجع إيصاله'): self.speak('take-02')
        self.assertEqual(self.asked, [])

    def test_a_stopped_studio_spends_nothing_until_the_owner_says(self):
        board.write(cost.meter.STATE / 'studio/cycle.json', {'version': 1, 'stopped': True, 'queue': []})
        with self.assertRaisesRegex(voice.Held, 'ابدا العمل'): self.speak()
        self.assertEqual(self.asked, [])
        with patch.dict(os.environ, {'STUDIO_OWNER_SAID': 'بدي هالصوت'}): self.speak()
        self.assertEqual(len(self.asked), 1)

    def test_a_near_twin_is_named_before_paying_and_never_blocks(self):
        import contextlib, io
        out = self.edit('demo', 'old') / 'take-01'; self.take('demo', 'old', 'take-01', 100, 100, 8.0); (out / 'voice.mp3').write_bytes(b'x')
        board.write(out / 'timings.json', {'duration': 8.0, 'cues': [{'text': 'نبتتِك عطشانة، ولّا غرقانة؟'}, {'text': 'حطّي إصبعِك بالتراب وشوفي'}]})
        self.assertEqual(cost.alike('نبتتك عطشانة ولا غرقانة؟ حطي إصبعك بالتراب وشوفي')[0]['match'], 1)
        self.assertEqual(cost.alike('عطشانة إصبعك وشوفي شي تاني كليا ما اله علاقة'), [])
        err = io.StringIO()
        with contextlib.redirect_stderr(err): self.speak(lines=['نبتتك عطشانة ولا غرقانة؟', 'حطي إصبعك بالتراب وشوفي هلق'])
        self.assertIn('demo/old/take-01', err.getvalue()); self.assertEqual(len(self.asked), 1)

    def test_the_watch_warns_by_measure_and_never_sets_a_cap(self):
        now = board.now(); balance = lambda left: cost.budget(balance={'limit': 1000, 'used': 1000 - left, 'left': left, 'at': now.isoformat(), 'resets': (now + dt.timedelta(20)).isoformat()})
        balance(900); w = cost.watch([], now); self.assertEqual((w['state'], w['alerts']), ('ok', [])); self.assertIn('لا سقف نافذ', w['noCap']); self.assertNotIn('cap', cost.budget())
        balance(200); self.assertEqual(cost.watch([], now)['state'], 'warn'); balance(90); self.assertEqual(cost.watch([], now)['state'], 'bad')
        balance(900); cost.budget(proposed={'credits': 950, 'base': 800}); self.assertIn('لا يكفي الخطة', cost.watch([], now)['alerts'][0]['text']); cost.budget(proposed=None)
        row = lambda n, d: dict(at=(now - dt.timedelta(d)).isoformat(), credits=n, trimmed=None, characters=n, model=V3)
        busy = [row(700, 1)]; w = cost.watch(busy, now); self.assertEqual((w['week'], w['pace'], w['lasts']), (700, 100, 9)); self.assertEqual(w['state'], 'warn')
        cost.budget(proposed={'credits': 300, 'base': 250}); w = cost.watch(busy, now); self.assertEqual(w['state'], 'ok'); self.assertIn('250 فقط', w['forecast'])

    def test_two_writers_lose_nothing(self):
        import threading
        t = [threading.Thread(target=cost.budget, kwargs={f'k{i}': i}) for i in range(12)]; [x.start() for x in t]; [x.join() for x in t]
        self.assertEqual({k: v for k, v in cost.budget().items() if k.startswith('k')}, {f'k{i}': i for i in range(12)})

    def test_the_balance_reading_minus_what_was_spent_after_it(self):
        reset = int((board.now() + dt.timedelta(days=9)).timestamp())
        cost.remember(dict(character_count=990, character_limit=1000, next_character_count_reset_unix=reset))
        with self.assertRaises(voice.Held) as err: self.speak()
        self.assertIn('لا شراء رصيد', str(err.exception))
        self.assertEqual(self.asked, [])
        seen = dict(cost.budget()['balance'], left=500, at=(board.now() - dt.timedelta(minutes=5)).isoformat())
        cost.budget(balance=seen)
        self.speak()
        self.assertEqual(voice.left(voice.history()), 487)
        cost.budget(balance=dict(seen, resets=(board.now() - dt.timedelta(minutes=1)).isoformat()))
        self.assertIsNone(voice.left(voice.history()))          # تجدّد الرصيد، والقراءة القديمة لا تقول شيئاً

    def test_a_held_request_leaves_no_marker_behind(self):
        """reel.speech يمحو علامة المحاولة حين ترجع Refused، فالحارس منها."""
        self.assertTrue(issubclass(voice.Held, voice.Refused))


class Numbers(Base):
    def test_the_estimate_follows_the_recent_ratio(self):
        for n in range(voice.RECENT + 5):
            self.take('demo', f'film-{n:02}', 'take-01', 40 if n < 5 else 44, 100, 9, at=f'2026-01-{n // 24 + 1:02}T{n % 24:02}:00:00+03:00')
        self.assertEqual(voice.estimate(1000, V3, voice.history()), (440, True))
        self.assertEqual(voice.estimate(1000, 'eleven_v4', voice.history()), (1000, False))
        rate, = cost.rates(voice.history())
        self.assertEqual((rate['low'], rate['now'], rate['n']), (.4, .44, voice.RECENT + 5))

    def test_what_entered_a_delivered_film_and_what_did_not(self):
        self.take('demo', 'latte', 'take-01', 100, 250, 20.0, at='2026-01-01T10:00:00+03:00')
        self.take('demo', 'latte', 'take-02', 110, 250, 26.0, at='2026-01-01T11:00:00+03:00')
        self.sent('demo', 'latte', 28.01)                       # المحاولة الثانية ومعها ذيل ثانيتين
        self.take('demo', 'solo', 'take-01', 50, 120, 9.0)
        self.sent('demo', 'solo', 14.3)                         # محاولة وحيدة: هي التي دخلت ولو اختلف الذيل
        self.take('demo', 'soon', 'take-01', 60, 120, 9.0)
        self.take('demo', 'twins', 'take-01', 30, 70, 12.0, at='2026-01-01T10:00:00+03:00')
        self.take('demo', 'twins', 'take-02', 31, 70, 12.0, at='2026-01-01T11:00:00+03:00')
        self.sent('demo', 'twins', 13.0)
        got = self.states()
        self.assertEqual({k[1:]: v for k, v in got.items()}, {('latte', 'take-01'): 'waste', ('latte', 'take-02'): 'used', ('solo', 'take-01'): 'used',
                         ('soon', 'take-01'): 'waiting', ('twins', 'take-01'): 'unknown', ('twins', 'take-02'): 'unknown'})
        d = cost.build()
        self.assertEqual((d['credits'], d['wasted'], d['takes']), (381, 100, 6))
        self.assertEqual(next(x for x in d['films'] if x['video'] == 'latte')['retakes'], 1)

    def test_a_local_trim_and_a_new_film_save_the_source(self):
        self.take('demo', 'long', 'old-take-01-a', 300, 700, 60.0, at='2026-01-01T10:00:00+03:00')
        self.take('demo', 'long', 'take-01', 0, 500, 45.0, at='2026-01-01T12:00:00+03:00', trimmedFrom=dict(take='old-take-01-a', digest='demo-long-old-take-01-a-300'))
        self.sent('demo', 'long', 47.0)
        self.take('demo', 'first', 'take-01', 80, 200, 15.0)
        board.write(self.edit('demo', 'first-new') / 'creative.json', dict(reuses='demo/first/take-01', scenes=[]))
        self.sent('demo', 'first-new', 17.0)
        self.assertEqual(set(self.states().values()), {'used'})
        d = cost.build()
        self.assertEqual((d['wasted'], d['credits']), (0, 380))
        self.assertEqual([x['video'] for x in cost.ready(cost.judge(voice.history()))], ['long'])      # الثاني أخذه فيلم جديد

    def test_a_paid_take_missing_from_the_ledger_is_still_counted_once(self):
        self.take('demo', 'latte', 'take-01', 100, 250, 20.0, ledger=False)
        shutil.copytree(self.edit('demo', 'latte') / 'take-01', self.edit('demo', 'latte') / 'copy')
        d = cost.build()
        self.assertEqual((d['credits'], d['takes'], d['days'][0]['day']), (100, 1, 'غير متاح'))

    def test_absent_numbers_are_named_not_zero(self):
        d = cost.build()
        self.assertEqual((d['balance'], d['render'], d['cap']), (None, None, None))
        self.assertTrue(any('وقت التصيير غير متاح' in x for x in d['missing']) and any('الرصيد الباقي غير متاح' in x for x in d['missing']))
        with self.assertRaises(ValueError): cost.remember({'tier': 'creator'})
        with meter.db() as c: c.execute("INSERT INTO expenses VALUES('demo','latte','render-01','render',312,'seconds')")
        self.assertEqual(cost.build()['render'], {'seconds': 312, 'count': 1})

    def test_the_proposal_counts_only_what_needs_a_new_voice(self):
        self.take('demo', 'have', 'take-01', 44, 100, 10.0)
        board.write(self.edit('demo', 'have') / 'take-01/raw-timing.json', dict(characters=list('وين راح الزبون؟\nرجع.')))
        self.take('demo', 'have-en', 'take-01', 88, 200, 14.0)
        (board.state() / 'solo').mkdir()
        (board.state() / 'solo/MEMORY.md').write_text('- **عربي فقط**: لا نسخة إنجليزية.\n')
        line = 'س' * 100
        films = [dict(project='demo', title='جاهز', rec='have', beats=[dict(line='وين راح … الزبون؟'), dict(line='رجع.')]),
                 dict(project='demo', title='سطر تغيّر', rec='have', beats=[dict(line='وين راح الزبون؟'), dict(line='ما رجع أبداً.')]),
                 dict(project='demo', title='جديد', rec='', beats=[dict(line=line)]), dict(project='solo', title='عربي', rec='', beats=[dict(line=line)])]
        items = [dict(project='solo', id='a', format='فيديو', rec='', fix='صوت الراوية جديد نحو ٢٠ ثانية.'), dict(project='solo', id='b', format='فيديو', rec='', fix='بلا تعليق، ٨ ثوانٍ.'),
                 dict(project='solo', id='c', format='بوست', rec='', fix=''), dict(project='solo', id='d', format='فيديو', rec='', fix='')]
        board.write(cost.place('plans') / 'data/one.json', dict(items=items, videos=films))
        rows = cost.judge(voice.history())
        got = {(x['name'], x['lang']): x['credits'] for x in cost.needed(rows)}
        self.assertEqual(got, {('سطر تغيّر', 'ar'): 6, ('جديد', 'ar'): 44, ('جديد', 'en'): 88, ('عربي', 'ar'): 44, ('a', 'ar'): 107, ('d', 'ar'): 81})
        p = cost.propose(rows)
        self.assertEqual((p['base'], p['credits'], len(p['why'])), (370, 500, 2))

    def test_a_proposal_is_not_a_cap_and_a_cap_needs_the_owners_words(self):
        with contextlib.redirect_stdout(io.StringIO()):
            cost.main(['propose'])
            self.assertNotIn('cap', cost.budget())
            for args in (['cap', '500'], ['cap', '--words', 'كلام'], ['cap', '-5', '--words', 'كلام']):
                with self.assertRaises((ValueError, SystemExit)), contextlib.redirect_stderr(io.StringIO()): cost.main(args)
            cost.main(['cap', '500', '--words', 'خمسمية بتكفي'])
            self.assertEqual((cost.budget()['cap']['credits'], cost.build()['cap']['used']), (500, 0))
            cost.main(['cap', '--end'])
        self.assertNotIn('cap', cost.budget())
        self.assertEqual(json.loads(cost.place('cost.json').read_text())['version'], 1)

    def test_reading_the_balance_saves_it(self):
        with patch.object(voice, 'balance', lambda: dict(character_count=100, character_limit=900, next_character_count_reset_unix=None)), patch('sys.argv', ['check_voice.py', '--balance']), contextlib.redirect_stdout(io.StringIO()):
            check_voice.main()
        self.assertEqual(voice.left(voice.history()), 800)


if __name__ == '__main__':
    unittest.main()
