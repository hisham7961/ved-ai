"""اختبارات التخطيط: التقويم والحملات والمواعيد والنتائج، ببيانات مصطنعة معلومة الجواب. لا شبكة إلا خادماً محلياً في الدورة الكاملة."""
import contextlib, datetime as dt, http.server, io, json, os, pathlib, sys, threading, unittest
from types import SimpleNamespace
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / 'tests'): sys.path.insert(0, str(p))
import planner as L, publish as P, test_publish as T

NOW = dt.datetime.fromisoformat('2026-12-23T12:00:00+03:00')
AT = '2027-01-05T20:30:00+03:00'
VERIFIED = {'accounts': [{'platform': 'Instagram', 'status': 'verified', 'url': 'https://www.instagram.com/rayhan.demo'},
                         {'platform': 'TikTok', 'status': 'pending', 'url': 'https://www.tiktok.com/@rayhan.demo'}]}


class Case(T.Case):
    def setUp(self):
        super().setUp()
        self.ready(memory='')
        self.project('neighbour')
        self.write('studio-state/rayhan/board.json', {'name': 'مشتل', 'market': 'سوريا'})
        self.write('studio-state/rayhan/channels.json', VERIFIED)
        self.pack(status='reviewed', reviewedBy='مراجع')

    @property
    def st(self): return P.Studio(self.root)
    def cal(self, pid='rayhan'): return json.loads((self.root / f'studio-state/{pid}/calendar.json').read_text(encoding='utf-8'))
    def edit(self, change, pid='rayhan'):
        data = self.cal(pid)
        change(data)
        self.write(f'studio-state/{pid}/calendar.json', data)
    def slot(self, item='which-pot', at=AT, **k):
        if not L.load(self.st, 'rayhan')['accounts']: L.add_account(self.st, 'rayhan', 'instagram', 'social')
        return L.add_slot(self.st, 'rayhan', item, 'instagram', at, now=NOW, **k)
    def no(self, *parts, call=None):
        """يُرفض، وفي أسبابه كل ما في parts."""
        with self.assertRaises(L.Refused) as c: call()
        for x in parts: self.assertIn(x, '\n'.join(c.exception.why))
        return c.exception.why


class Calendar(Case):
    def plans(self, **files):
        for name, data in files.items(): self.write(f'studio-state/studio-overview/plans/data/{name}.json', data)
    def item(self, n, line, **k): return {'id': f'ra-{n:02}', 'project': 'rayhan', 'template': 'الرفّ', 'format': 'بوست وستوري', 'line1': line, 'line2': '', 'seq': n, **k}
    def got(self, pid=None): return L.calendar(self.st, pid, NOW)

    def test_nearest_deadline_first_from_every_source(self):
        self.write('studio-state/studio-overview/plans/seasons-2027-q1.json', {
            'dates': [{'moment': 'بداية رمضان', 'date': '2027-02-08', 'status': 'متوقّع', 'publishFrom': '2026-12-28', 'publishLast': '2027-01-25'}, {'moment': 'غبار', 'date': None}],
            'chosen': [{'id': 'rayhan/1', 'project': 'rayhan', 'hook': 'مين نسي الريحان ليلة رمضان؟', 'publishFrom': '2026-12-28', 'publishLast': '2027-01-20', 'stage': 'waiting-for-launch'}], 'reserve': []})
        self.write('studio-state/studio-overview/trends/2026-12-23.json', {'date': '2026-12-23', 'trends': [{'projects': ['rayhan'], 'signals': [{'title': 'موجة برد', 'recheck': '2026-12-26', 'idea': '(نُفّذ اليوم.) صورة'}],
                                                                                                         'dates': [{'name': 'عطلة', 'date': '٣١ كانون الأول ٢٠٢٦ و١ كانون الثاني ٢٠٢٧'}, {'name': 'مهرجان', 'date': 'بداية 2027'}]}]})
        self.plans(shop={'items': [self.item(1, 'أول الربيع سقاية', fix='تُنشر بين ٢٨ كانون الأول و٣ كانون الثاني.')]})
        self.slot(at='2026-12-24T20:30:00+03:00')
        got = self.got()
        self.assertEqual([(r['type'], str(r['last'])) for r in got['rows']], [('slot', '2026-12-24'), ('signal', '2026-12-26'), ('moment', '2027-01-01'), ('work', '2027-01-03'), ('work', '2027-01-20'), ('moment', '2027-02-08')])
        self.assertEqual((got['undated'], got['works']['all'], got['works']['hold']), (2, 2, 1))
        self.assertTrue(got['rows'][-1]['rough'])
        self.assertEqual(got['trouble'], [])

    def test_a_window_across_new_year_read_in_january(self):
        t = 'تُنشر بين ٢٨ كانون الأول و٣ كانون الثاني'; D = dt.date
        for today in (D(2026, 12, 23), D(2027, 1, 2)): self.assertEqual(L.spans(t, today), (D(2026, 12, 28), D(2027, 1, 3)))

    def test_day_and_hour_come_from_the_same_zone_and_a_stuck_slot_stays(self):
        self.write('studio-state/rayhan/board.json', {'name': 'مشتل', 'market': 'الإمارات'}); s, _ = self.slot(at='2027-01-06T00:30:00+04:00')
        row = next(r for r in self.got()['rows'] if r['type'] == 'slot'); self.assertEqual((str(row['last']), row['title'][-5:]), ('2027-01-06', '00:30')); self.assertIn('2027-01-06T00:30', L.slot_line(s, self.st, 'rayhan'))
        self.edit(lambda d: d['slots'][0].update(state='failed')); later = L.calendar(self.st, None, NOW + dt.timedelta(60)); self.assertTrue(any(r['type'] == 'slot' for r in later['rows']))

    def test_eight_at_once_and_one_wins(self):
        import concurrent.futures as c
        L.add_account(self.st, 'rayhan', 'instagram', 'social')
        def go(n):
            try: L.add_slot(P.Studio(self.root), 'rayhan', 'which-pot', 'instagram', AT, now=NOW); return 1
            except L.Refused: return 0
        with c.ThreadPoolExecutor(8) as x: self.assertEqual(sum(x.map(go, range(8))), 1)
        self.assertEqual(len(self.cal()['slots']), 1)

    def test_two_accounts_on_one_platform_must_be_named(self):
        rows = json.loads(json.dumps(VERIFIED)); a = next(x for x in rows['accounts'] if x['platform'].lower() == 'instagram'); rows['accounts'].append({**a, 'handle': 'rayhan.two', 'url': 'https://www.instagram.com/rayhan.two'})
        self.write('studio-state/rayhan/channels.json', rows)
        with self.assertRaisesRegex(L.Refused, 'أكثر من حساب'): L.add_account(self.st, 'rayhan', 'instagram')
        self.assertEqual(L.add_account(self.st, 'rayhan', 'instagram', name='rayhan.two')['handle'], 'rayhan.two')

    def test_a_post_on_another_account_is_not_ours(self):
        s, _ = self.slot(); go = lambda u: L.published(self.st, 'rayhan', s['id'], u, now=NOW + dt.timedelta(90))
        for u in ('https://www.instagram.com/', 'https://www.instagram.com/neighbour.shop/reel/abc/'):
            with self.assertRaises(L.Refused): go(u)
        self.assertEqual(go('https://www.instagram.com/reel/abc/')['state'], 'published')

    def test_window_is_read_only_beside_a_publishing_word(self):
        today, D = NOW.date(), dt.date
        for text, want in (('موعدها ٢١ آذار، عيد الأم.', (D(2027, 3, 21),) * 2), ('موسمه قبل رمضان: من 8 إلى 18 كانون الثاني، وآخر يوم 25، حسب الخطة.', (D(2027, 1, 8), D(2027, 1, 25))),
                           ('يُنشر من ٨ شباط ٢٠٢٧.', (D(2027, 2, 8), None)), ('يُنشر قبل آخر فبراير.', (None, D(2027, 2, 28))), ('أنسب وقت له من الحين لين نص يناير.', (None, D(2027, 1, 15))),
                           ('يُنشر قبل رمضان بأسبوعين.', (D(2026, 12, 28), D(2027, 1, 25))), ('فُحص الموقع ٢٣ ديسمبر ٢٠٢٦.', None), ('لا يُنشر قبل الإطلاق. فُحص ٢٣ ديسمبر.', None), ('يُنشر ٣٥ يناير', None), ('ولا يُنشر قبل ٥ يناير', None), (None, None)):
            self.assertEqual(L.window(text, today, (D(2026, 12, 28), D(2027, 1, 25))), want, text)

    def test_delivered_comes_from_receipts_and_shelved_is_not_delivered(self):
        self.deliver('rayhan-cold-night-ar-v1.mp4', video='cold-night', archived='2026-12-22', scenes=None)
        self.plans(shop={'items': [self.item(1, 'سطر أول هنا', rec='which-pot', fix='يُنشر ٣ يناير'), self.item(2, 'سطر ثان هناك', rec='cold-night', fix='يُنشر ٤ يناير', template='ب'), self.item(3, 'لكل أصيص يومه', fix='يُنشر ٥ يناير')]})
        rows = {r['id']: (r['state'], r['file']) for r in self.got()['rows'] if r['type'] == 'work'}
        self.assertEqual(rows, {'ra-01': ('delivered', 'which-pot'), 'ra-02': ('old', 'cold-night'), 'ra-03': ('delivered', 'which-pot')})

    def test_clashes(self):
        same = 'مين سقى الريحان ليلة السفر؟'
        self.plans(a={'items': [self.item(1, same, rec='tape', format='فيديو'), self.item(2, 'سطر مختلف تماماً هنا'), self.item(3, 'وهذا سطر آخر كلياً', template='ب', rec='tape', format='فيديو'),
                                self.item(4, same, decision='ندمجها'), self.item(5, same, template='-')]},
                   b=[{'project': 'rayhan', 'n': 1, 'hook': same, 'rec': 'tape'}, {'project': 'neighbour', 'n': 2, 'hook': same}])
        kinds = [k for k, _, _ in self.got()['clashes']]
        self.assertEqual(sorted(kinds), ['تسجيل', 'قالب', 'منسوخ', 'منسوخ'])        # السطر وفيلمه من التسجيل نفسه عمل واحد، والمدموج والمتروك لا يُعدّان
        self.plans(c={'items': [self.item(9, same, rec='')]})
        self.assertIn('مكرّر', [k for k, _, _ in self.got()['clashes']])

    def test_one_idea_in_two_forms_and_one_work_in_two_plans(self):
        """الصورة وفيلمها خطوتان من حملة، والبوست لا يحتاج التسجيل. وما كُتب sameAs عملٌ واحد يأخذ نافذته من خطة المواسم."""
        line = 'مين سقى الريحان ليلة السفر؟'; season = lambda **k: self.write('studio-state/studio-overview/plans/seasons-2027-q1.json', {'dates': [], 'chosen': [{'project': 'rayhan', 'id': 'rayhan/1', 'hook': line, 'publishFrom': '2027-01-02', 'publishLast': '2027-01-20', **k}]})
        self.plans(a={'items': [self.item(1, line, rec='tape'), self.item(2, 'سطر مختلف تماماً هنا', template='ب', rec='tape')]}, b=[{'project': 'rayhan', 'n': 7, 'hook': line, 'rec': 'tape'}])
        season(); self.assertEqual([k for k, _, _ in self.got()['clashes']], ['مكرّر'])
        season(sameAs='b/v7'); got = self.got(); self.assertEqual(got['clashes'], [])
        self.assertEqual([(str(r['from']), str(r['last'])) for r in got['rows'] if r.get('id') == 'b/v7'], [('2027-01-02', '2027-01-20')])

    def test_two_works_on_one_day_and_repeated_theme(self):
        self.image('rayhan-frost-poster-ar-v1.png'); self.image('rayhan-frost-story-ar-v1.png', 'story')
        self.write('studio-state/rayhan/themes.json', [{'item': 'which-pot', 'theme': 'arch'}, {'item': 'frost', 'theme': 'arch'}])
        self.slot('frost-poster'); self.slot('frost-story')
        self.assertEqual(self.got()['clashes'], [])                                      # بوست وستوريه عمل واحد
        _, notes = self.slot('which-pot')
        self.assertEqual(len(notes), 2)
        self.assertEqual(sorted(k for k, _, _ in self.got()['clashes']), ['قالب', 'يوم'])

    def test_reads_only_and_names_what_it_could_not_read(self):
        self.write('studio-state/studio-overview/plans/data/bad.json', '{')
        self.write('studio-state/neighbour/calendar.json', '{"version": 1')
        before = self.tree()
        trouble = ' '.join(self.got()['trouble'])
        self.assertIn('bad.json', trouble); self.assertIn('neighbour', trouble)
        self.assertEqual(before, self.tree())

    def test_board_shape(self):
        self.plans(shop={'items': [self.item(1, 'سطر أول هنا', fix='يُنشر ٣ يناير', hold='صورة'), self.item(2, 'سطر بعيد جداً', fix='يُنشر ١ آذار', template='ب')]})
        self.write('studio-state/neighbour/calendar.json', '{')
        got = L.board_data(['rayhan', 'neighbour', 'ghost'], self.st, NOW)
        self.assertEqual([(x['kind'], x['project'], x['end'], x['late']) for x in got['items']], [('work', 'rayhan', '2027-01-03', True), ('work', 'rayhan', '2027-03-01', False)])
        self.assertIn('ينتظر: صورة', got['items'][0]['why'])
        self.assertEqual((got['campaigns'], got['clashes'], len(got['trouble'])), ([], [], 1))
        json.dumps(got)

    def test_cli(self):
        code, out = self.run_cli('calendar', 'rayhan')
        self.assertEqual(code, 0); self.assertIn('التعارض: 0', out)
        code, out = self.run_cli('calendar', '--json')
        self.assertEqual((code, json.loads(out)['clashes']), (0, []))
        self.assertEqual(self.run_cli('calendar', 'nobody')[0], 1)
        self.assertEqual(self.run_cli('rayhan', 'slot', 'show'), (0, 'لا مواعيد بعد.\n'))


class Accounts(Case):
    def test_only_this_projects_verified_account(self):
        self.assertEqual(L.add_account(self.st, 'rayhan', 'instagram')['handle'], 'rayhan.demo')
        self.no('pending', call=lambda: L.add_account(self.st, 'rayhan', 'tiktok'))
        self.no('غير مكتوب', call=lambda: L.add_account(self.st, 'rayhan', 'facebook'))
        self.no('غير معروفة', call=lambda: L.add_account(self.st, 'rayhan', 'myspace'))

    def test_account_shared_with_another_project_is_refused(self):
        self.slot()
        self.write('studio-state/neighbour/channels.json', VERIFIED)
        self.no('neighbour', call=lambda: L.add_account(self.st, 'rayhan', 'instagram'))

    def test_hand_written_account_of_another_project_books_nothing(self):
        """من كتب في calendar.json حساب الجار بيده وسمّاه مؤكّداً لا يحجز عليه."""
        L.add_account(self.st, 'rayhan', 'instagram')
        self.edit(lambda d: d['accounts'][0].update(handle='neighbour.shop'))
        self.no('ليس حساب rayhan', call=self.slot)
        self.assertEqual(self.cal()['slots'], [])


class Slots(Case):
    def test_id_is_stable_and_same_file_is_refused(self):
        a, _ = self.slot()
        self.assertRegex(a['id'], r'^s-[0-9a-f]{16}$')
        self.no('المادة نفسها محجوزة', call=lambda: self.slot(at='2027-02-01T20:30:00+03:00'))
        L.cancel(self.st, 'rayhan', a['id'])
        self.assertEqual(self.slot()[0]['id'], a['id'])                                  # الملغى يُفتح بمعرّفه نفسه
        self.assertEqual(len(self.cal()['slots']), 1)

    def test_same_bytes_under_a_new_drive_id_and_a_newer_edition(self):
        self.deliver('rayhan-which-pot-ar-v1.mp4', sha256Checksum='a' * 64)
        a, _ = self.slot()
        self.deliver('rayhan-which-pot-ar-v1.mp4', sha256Checksum='a' * 64, fileId='another-id')
        self.no('المادة نفسها محجوزة', call=self.slot)
        self.deliver('rayhan-which-pot-ar-v2.mp4', sha256Checksum='b' * 64)
        self.no('نسخة أخرى', call=self.slot)

    def test_material_of_another_project_shelved_or_unknown(self):
        self.deliver('neighbour-door-ar-v1.mp4', 'neighbour', video='door')
        self.deliver('rayhan-old-ar-v1.mp4', video='old', archived='2026-12-22')
        self.no('مادة مشروع آخر (neighbour)', call=lambda: self.slot('door'))
        self.no('مؤجل غير صالح', call=lambda: self.slot('old'))
        self.no('لا مادة مسلَّمة', call=lambda: self.slot('nothing'))

    def test_time_platform_and_project(self):
        self.no('في الماضي', call=lambda: self.slot(at='2026-12-01T20:00:00+03:00'))
        self.no('ISO', call=lambda: self.slot(at='2027-01-05 20:30'))
        self.image('rayhan-leaf-poster-ar-v1.png')
        self.no('لا يأخذ', call=lambda: L.add_slot(self.st, 'rayhan', 'leaf-poster', 'youtube', AT, now=NOW))
        for bad in ('../rayhan', 'Rayhan', 'ghost'): self.no('مشروع', call=lambda: L.load(self.st, bad))
        self.write('studio-state/neighbour/calendar.json', {'version': 1, 'project': 'rayhan'})
        self.no('ليس لهذا المشروع', call=lambda: L.load(self.st, 'neighbour'))

    def test_refusal_writes_nothing(self):
        self.slot()
        before = self.tree()
        self.no('محجوزة', call=self.slot)
        self.assertEqual(before, self.tree())

    def test_states(self):
        a, _ = self.slot()
        self.no('كلام المالك', call=lambda: L.approve(self.st, 'rayhan', a['id'], ' '))
        self.assertEqual(L.approve(self.st, 'rayhan', a['id'], 'انشر هذا المنشور')['state'], 'approved')
        self.no('معتمد', call=lambda: L.approve(self.st, 'rayhan', a['id'], 'مرة ثانية'))
        self.edit(lambda d: d['slots'][0].update(state='failed'))
        self.no('--checked', call=lambda: L.approve(self.st, 'rayhan', a['id'], 'أعد المحاولة'))
        self.no('--checked', call=lambda: L.cancel(self.st, 'rayhan', a['id']))
        self.assertEqual(L.approve(self.st, 'rayhan', a['id'], 'أعد المحاولة', True)['state'], 'approved')
        later, url = NOW + dt.timedelta(30), 'https://www.instagram.com/reel/abc/'
        self.no('ليس على instagram', call=lambda: L.published(self.st, 'rayhan', a['id'], 'https://instagram.com.example.org/x', now=later))
        self.no('المستقبل', call=lambda: L.published(self.st, 'rayhan', a['id'], url, now=NOW))
        self.assertEqual(L.published(self.st, 'rayhan', a['id'], url, now=later)['state'], 'published')
        self.no('لا يُلغى', call=lambda: L.cancel(self.st, 'rayhan', a['id'], True))

    def test_suggested_time_says_its_reason_and_its_zone(self):
        w = L.when(self.st, 'rayhan', 'instagram', now=NOW)
        self.assertEqual((w['at'], w['zone'], w['basis']), ('2026-12-23T20:30:00+03:00', 'Asia/Damascus', 'rule'))
        self.assertIn('ليس رقماً مقيساً', w['why'])
        self.slot(at='2026-12-23T20:30:00+03:00')
        self.assertEqual(L.when(self.st, 'rayhan', 'instagram', now=NOW)['at'][:10], '2026-12-24')      # اليوم محجوز
        self.write('studio-state/rayhan/family.json', {'url': T.URL, 'timezone': 'Asia/Dubai'})
        self.assertEqual(L.when(self.st, 'rayhan', 'instagram', now=NOW)['at'], '2026-12-24T20:30:00+04:00')
        self.no('لا سوق معروفاً', call=lambda: L.when(self.st, 'neighbour', 'instagram', now=NOW))


class Made(Case):
    def test_a_work_marked_made_counts_even_when_its_title_changed(self):
        self.image('rayhan-frost-poster-ar-v1.png', 'image'); w = {'line': 'سطر لا يشبه شيئاً مسلَّماً', 'rec': None}
        self.assertEqual(L.done(self.st, 'rayhan', w)[0], None); self.assertEqual(L.done(self.st, 'rayhan', {**w, 'made': 'frost'}), ('delivered', 'frost-poster'))
        self.assertEqual(L.done(self.st, 'rayhan', {**w, 'made': 'fro'})[0], None)      # بداية اسم لا تكفي


class Soon(Case):
    def test_no_slot_for_a_product_that_has_not_launched(self):
        self.write('studio-state/rayhan/MEMORY.md', '- الموقع يعرض هذه الخدمة «قريباً» (فُحص 2026-01-01).\n- لا كلمات مطلقة: «دائماً».\n')
        self.no('«قريباً»', call=lambda: self.slot())


class Campaigns(Case):
    def setUp(self):
        super().setUp()
        for kind, k in (('poster', 'image'), ('story', 'story')): self.image(f'rayhan-frost-{kind}-ar-v1.png', k)
        self.image('rayhan-frost-carousel-ar-01-v1.png', 'carousel')
    def camp(self, **k):
        return {'id': 'frost', 'title': 'ليلة الصقيع', 'message': 'غطِّ أصيصك قبل النوم', 'goal': 'زيارات', 'from': '2027-01-01', 'to': '2027-01-10',
                'steps': [{'item': i, 'kind': t, 'role': 'دورها'} for i, t in (('frost-story', 'story'), ('frost-poster', 'image'), ('frost-carousel', 'carousel'), ('which-pot', 'video'))], **k}
    def new(self, **k): return L.new_campaign(self.st, 'rayhan', self.camp(**k))

    def test_sound_campaign_and_its_slots(self):
        self.assertEqual([s['n'] for s in self.new()['steps']], [1, 2, 3, 4])
        self.no('الخطوة 1', 'خارج مدّة', call=lambda: self.slot(at='2027-02-05T20:30:00+03:00', campaign='frost', step=1))
        self.assertEqual(self.slot(campaign='frost', step=4)[0]['campaign'], 'frost')
        self.no('مواعيد قائمة', call=lambda: L.cancel_campaign(self.st, 'rayhan', 'frost'))
        self.assertEqual(self.run_cli('rayhan', 'campaign', 'check')[0], 0)

    def test_every_fault_is_told_at_once(self):
        self.no('جملة واحدة', 'الأقل أربع', 'تنقص أنواع', 'بلا دور', 'ليس مادة مسلَّمة', 'نوعه ستوري', 'البداية قبل النهاية',
                call=lambda: self.new(message='غطِّ أصيصك. واشترِ بطاقة.', **{'from': '2027-02-01'}, steps=[{'item': 'frost-story', 'kind': 'image', 'role': 'أ'}, {'item': 'ghost', 'kind': 'image'}]))

    def test_no_work_in_two_campaigns(self):
        self.new()
        self.no('في حملة أخرى: frost', call=lambda: self.new(id='second'))
        L.cancel_campaign(self.st, 'rayhan', 'frost')
        self.assertEqual(self.new(id='second')['id'], 'second')
        self.no('موجودة', call=lambda: self.new(id='second'))


class Life(Case):
    def test_stage_comes_from_the_files_and_a_changed_proof_asks_for_a_refresh(self):
        at = lambda: {r['item']: (r['stage'], r['why']) for r in L.lifecycle(self.st, 'rayhan', NOW + dt.timedelta(120))}
        self.assertEqual(at()['which-pot'][0], 'جاهز للنشر')
        s, _ = self.slot(); self.assertEqual(at()['which-pot'][0], 'له موعد')
        L.published(self.st, 'rayhan', s['id'], 'https://www.instagram.com/reel/abc/', now=NOW + dt.timedelta(90)); self.assertEqual(at()['which-pot'], ('منشور', ''))
        self.write('studio-state/rayhan/knowledge.json', {'entries': [{'id': 'feature-card', 'status': 'old'}]}); self.pack(status='reviewed', reviewedBy='مراجع', claims=[{'text': 'البطاقة', 'evidence': 'feature-card'}])
        self.assertEqual(at()['which-pot'][0], 'يُحدَّث'); self.assertIn('feature-card', at()['which-pot'][1])

    def test_one_link_name_per_piece_and_platform(self):
        self.write('studio-state/rayhan/family.json', {'url': 'rayhan.example.org/pots?x=1'})
        got = L.link(self.st, 'rayhan', 'which-pot', 'instagram', 'ramadan-27')
        self.assertEqual(got, 'https://rayhan.example.org/pots?x=1&utm_source=instagram&utm_medium=organic&utm_campaign=ramadan-27&utm_content=which-pot')
        self.assertEqual(P.address(got), P.address('rayhan.example.org/pots?x=1'))
        for bad in (('Which-Pot', 'instagram'), ('which-pot', 'Insta'), ('which pot', 'instagram')):
            with self.assertRaises(ValueError): L.link(self.st, 'rayhan', *bad)

    def test_old_posts_are_looked_at_again(self):
        s, _ = self.slot(); L.published(self.st, 'rayhan', s['id'], 'https://www.instagram.com/reel/abc/', now=NOW + dt.timedelta(90))
        self.assertIn('يوماً', next(r for r in L.lifecycle(self.st, 'rayhan', NOW + dt.timedelta(400)) if r['item'] == 'which-pot')['why'])

    def test_what_a_piece_cost_and_what_came_back(self):
        s, _ = self.slot(); L.published(self.st, 'rayhan', s['id'], 'https://www.instagram.com/reel/abc/', now=NOW + dt.timedelta(20))
        bill = {'films': [{'project': 'rayhan', 'video': 'which-pot', 'credits': 200, 'waste': 40}, {'project': 'neighbour', 'video': 'which-pot', 'credits': 999, 'waste': 0}]}
        self.assertEqual([(r['credits'], r['views'], r['per1000']) for r in L.roi(self.st, 'rayhan', bill)], [(200, None, None)])      # بلا قراءة: غير متاح لا صفر
        for day, n in ((21, 1000), (24, 4000)): L.add_results(self.st, 'rayhan', [{'slot': s['id'], 'at': (NOW + dt.timedelta(day)).isoformat(), 'organic': 'true', 'views': str(n)}], source='screenshot', now=NOW + dt.timedelta(30))
        self.assertEqual([(r['credits'], r['wasted'], r['views'], r['per1000']) for r in L.roi(self.st, 'rayhan', bill)], [(200, 40, 4000, 50.0)])


class Sending(Case):
    """الباب المغلق، ثم دورة كاملة بالوحدتين الحقيقيتين access وintegrations على خادم محلي."""
    def setUp(self): super().setUp(); self.image('rayhan-which-pot-cover-ar-v1.png', 'cover')

    def test_a_film_never_leaves_without_its_cover(self):
        """المالك ٢٠٢٦-١٢-٢٦ حين خرجت أفلام يوتيوب بلقطة من وسطها: «لا تنسى مره ثانيه»."""
        sid, _ = self.world(); self.permit('schedule'); slot = self.cal()['slots'][0]
        self.assertTrue(L.parcel(self.st, 'rayhan', slot)['cover'].endswith('id-rayhan-which-pot-cover-ar-v1/view')); self.assertIn('cover', L.send(self.st, 'rayhan', sid)['unsent'])
        self.images.clear(); self.write('studio-state/images.json', [])
        self.no('فيلم بلا صورة غلاف', 'بعد الاعتماد', call=lambda: L.send(self.st, 'rayhan', sid, True)); self.assertEqual(self.box.posts, [])
        self.assertEqual({p for p in L.COVERED if 'فيلم بلا صورة غلاف' in ' '.join(L.barriers(self.st, 'rayhan', self.cal(), {**slot, 'platform': p})[0])}, {'instagram', 'youtube'})

    def test_closed_by_default_and_lists_every_reason(self):
        a, _ = self.slot()
        self.pack(status='draft')
        self.write('studio-state/rayhan/integrations.json', {'services': [{'id': 'social', 'status': 'testing', 'can': ['draft'], 'target': 'social'}]})
        never = mock.Mock(side_effect=AssertionError('خرج طلب'))
        shut = SimpleNamespace(allowed=lambda *a, **k: SimpleNamespace(ok=False, why='لا إذن مكتوب', grant=''))
        with mock.patch.dict(sys.modules, access=shut, integrations=SimpleNamespace(call=never)):
            why = self.no('مخطَّط', 'مسوّدة', 'ليست جاهزة: testing', 'لا تعرف الفعل schedule', 'لا إذن من المالك', call=lambda: L.send(self.st, 'rayhan', a['id'], True, NOW))
        self.assertEqual(len(why), 5)
        self.assertEqual(self.cal()['slots'][0]['state'], 'planned')

    def test_no_access_module_means_no(self):
        a, _ = self.slot()
        with mock.patch.dict(sys.modules, access=None): self.no('access.py غير موجود', call=lambda: L.send(self.st, 'rayhan', a['id'], True, NOW))

    def test_changed_file_and_lost_account_stop_an_approved_slot(self):
        a, _ = self.slot()
        L.approve(self.st, 'rayhan', a['id'], 'انشر هذا المنشور')
        self.deliver('rayhan-which-pot-ar-v2.mp4')
        self.write('studio-state/rayhan/channels.json', {'accounts': [{**VERIFIED['accounts'][0], 'status': 'unknown'}]})
        self.no('الملف تغيّر', 'حالته «unknown»', call=lambda: L.send(self.st, 'rayhan', a['id'], True, NOW))
        self.no('فات موعده', call=lambda: L.send(self.st, 'rayhan', a['id'], True, NOW + dt.timedelta(60)))

    def world(self):
        """خدمة محلية تقبل الجدولة، ومشروع كل شروطه مكتملة إلا الإذن."""
        try: import access, integrations
        except ImportError as e: self.skipTest(f'وحدة زميلة غير موجودة: {e}')
        from tools import meter
        box = self.box = SimpleNamespace(posts=[], fail=False)

        class Mock(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def reply(self, body, code=200):
                raw = json.dumps(body).encode()
                self.send_response(code); self.send_header('Content-Length', str(len(raw))); self.end_headers(); self.wfile.write(raw)
            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                if box.fail: return self.reply({}, 500)
                box.posts.append(body); self.reply({'data': {'id': f'p{len(box.posts)}', 'state': 'scheduled', 'at': body['at']}}, 201)
            def do_GET(self): box.path = self.path; self.reply({'data': {'at': '', 'metrics': {'followers': 900, 'views': 4000, 'likes': None} if '/accounts/' in self.path else {'views': 120, 'saves': None}}})
        server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Mock)
        threading.Thread(target=server.serve_forever, kwargs={'poll_interval': .02}, daemon=True).start()
        self.addCleanup(server.server_close); self.addCleanup(server.shutdown)
        for m in (mock.patch.object(meter, 'ROOT', self.root), mock.patch.object(meter, 'STATE', self.root / '.studio-local'), mock.patch.object(integrations, 'sleep', lambda s: None)):
            m.start(); self.addCleanup(m.stop)
        self.write('studio-state/rayhan/access.json', {'version': 1, 'project': 'rayhan', 'grants': [], 'targets': [{'id': 'social', 'kind': 'api', 'name': 'جدولة تجريبية', 'url': f'http://127.0.0.1:{server.server_port}', 'package': '',
                       'hosts': ['127.0.0.1'], 'belongs': 'اختبار', 'login': {'method': 'none', 'twoFactor': None}, 'status': 'open', 'added': '2026-12-23', 'notes': ''}]})
        self.write('studio-state/rayhan/integrations.json', {'version': 1, 'project': 'rayhan', 'services': [{'id': 'social', 'service': 'جدولة تجريبية', 'kind': 'api', 'base': f'http://127.0.0.1:{server.server_port}', 'connector': 'mock-social',
                       'auth': {'type': 'none'}, 'can': ['schedule', 'insights', 'growth'], 'target': 'social', 'status': 'ready', 'note': ''}]})
        now = L.board.now()
        a, _ = self.slot(at=(now + dt.timedelta(2)).isoformat())
        L.approve(self.st, 'rayhan', a['id'], 'جدول هذا المنشور')
        return a['id'], access

    def permit(self, action):
        data = json.loads((self.root / 'studio-state/rayhan/access.json').read_text(encoding='utf-8'))
        data['grants'].append({'id': 'g-' + action, 'target': 'social', 'level': 1 if action == 'insights' else 3, 'actions': [action], 'words': 'أذنت لك بهذا الفعل وحده', 'at': '2026-01-01T00:00:00+03:00', 'until': '2099-01-01T00:00:00+03:00'})
        self.write('studio-state/rayhan/access.json', data)

    def test_full_cycle_against_a_local_service(self):
        sid, _ = self.world()
        self.assertEqual(len(self.no('لا إذن من المالك', call=lambda: L.send(self.st, 'rayhan', sid, True))), 1)       # كل شيء مكتمل إلا الإذن
        self.permit('publish')
        self.no('لا إذن من المالك', call=lambda: L.send(self.st, 'rayhan', sid, True))                                   # إذن بفعل آخر لا يكفي
        self.assertEqual(self.box.posts, [])
        self.permit('schedule')
        dry = L.send(self.st, 'rayhan', sid)
        self.assertTrue(dry['dry']); self.assertIn('alt', dry['unsent']); self.assertEqual((self.box.posts, self.cal()['slots'][0]['state']), ([], 'approved'))
        self.assertEqual(L.send(self.st, 'rayhan', sid, True)['post'], 'p1')
        slot = self.cal()['slots'][0]
        self.assertEqual((slot['state'], slot['post']['id'], self.box.posts[0]['account']), ('scheduled', 'p1', 'rayhan.demo'))
        self.assertIn('الريحان يابس', self.box.posts[0]['text'])
        self.no('مجدوَل', call=lambda: L.send(self.st, 'rayhan', sid, True))                                             # لا إرسال ثانياً
        self.assertEqual(len(self.box.posts), 1)

    def test_words_changed_after_the_owner_agreed_are_not_sent(self):
        sid, _ = self.world(); self.permit('schedule'); f = next((self.root / 'studio-state/rayhan/posts').glob('*.json')); d = json.loads(f.read_text(encoding='utf-8'))
        d['platforms']['instagram']['caption'] = 'نصّ آخر لم يره المالك. ' + d['platforms']['instagram']['caption']; f.write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8')
        self.no('بعد الاعتماد', call=lambda: L.send(self.st, 'rayhan', sid, True)); self.assertEqual(self.box.posts, [])

    def test_unclear_answer_locks_the_slot(self):
        sid, _ = self.world()
        self.permit('schedule')
        self.box.fail = True
        self.no('تعثّر', call=lambda: L.send(self.st, 'rayhan', sid, True))
        self.box.fail = False
        self.no('تعثّر', call=lambda: L.send(self.st, 'rayhan', sid, True))
        self.assertEqual((self.box.posts, self.cal()['slots'][0]['state']), ([], 'failed'))

    def test_pull_insights(self):
        sid, _ = self.world()
        ago = (L.board.now() - dt.timedelta(hours=72)).isoformat()
        self.edit(lambda d: d['slots'][0].update(state='published', at=ago, post={'id': 'p1', 'url': 'https://www.instagram.com/reel/a/', 'checkedAt': ''}))
        self.no('الصلاحية', call=lambda: L.pull(self.st, 'rayhan', sid, True))
        self.permit('insights')
        self.assertEqual(L.pull(self.st, 'rayhan', sid, True), (1, 0))
        r = self.cal()['results'][0]
        self.assertEqual((r['source'], r['organic'], r['metrics']['views'], r['metrics']['saves'], round(r['ageHours'])), ('api', True, 120, None, 72))

    def test_pull_the_whole_account(self):
        self.world(); self.no('الصلاحية', call=lambda: L.pull_account(self.st, 'rayhan', 'instagram')); self.permit('insights')
        self.write('studio-state/rayhan/channels.json', {'accounts': [{**VERIFIED['accounts'][0], 'socialId': 41}, VERIFIED['accounts'][1]]})
        self.assertEqual(L.pull_account(self.st, 'rayhan', 'instagram'), (1, 0)); self.assertEqual(self.box.path, '/v1/accounts/41/insights?days=28')
        r = L.growth(self.st, 'rayhan')[0]['rows'][0]; self.assertEqual((r['source'], r['days'], r['metrics']['followers'], r['metrics']['views'], r['metrics']['likes']), ('api', 28, 900, 4000, None))
        self.no('لا خدمة', call=lambda: L.pull_account(self.st, 'rayhan', 'tiktok'))


class Sent(Case):
    """ما أرسلته الخدمة خارج `send`: من سجلها إلى مواعيد مشروعه، ثم «منشور» بكلام المالك أو برابطه."""
    def row(self, n=1, **k): return {'project': 'rayhan', 'item': 'which-pot', 'lang': 'ar', 'platform': 'instagram', 'handle': 'rayhan.demo', 'at': '2026-12-22T19:00:00+03:00', 'id': str(n), 'state': 'scheduled', **k}
    def put(self, *rows, now=NOW): return L.sent(self.st, list(rows), now)
    def slots(self, pid='rayhan'): return [(s['item'], s['state'], s['post']['id']) for s in self.cal(pid)['slots']]

    def test_a_past_and_a_coming_post_are_entered_once(self):
        self.image('rayhan-leaf-poster-ar-v1.png')
        rows = [self.row(), self.row(2, item='leaf-poster', at='2026-12-30T19:00:00+03:00')]
        self.assertEqual(self.put(*rows), ({'rayhan': (2, 0)}, [])); before = self.tree()
        self.assertEqual(self.put(*rows), ({'rayhan': (0, 2)}, [])); self.assertEqual(before, self.tree())
        self.assertEqual(self.slots(), [('which-pot', 'scheduled', '1'), ('leaf-poster', 'scheduled', '2')])
        self.assertEqual(self.cal()['slots'][0]['id'], L.slot_id('rayhan', 'instagram', 'rayhan.demo', L.fingerprint(self.st, 'rayhan', L.material(self.st, 'rayhan', 'which-pot', 'ar'))))

    def test_one_bad_row_stops_its_project_only_and_says_where(self):
        self.deliver('neighbour-door-ar-v1.mp4', 'neighbour', video='door')
        self.write('studio-state/neighbour/channels.json', {'accounts': [{'platform': 'Instagram', 'status': 'verified', 'url': 'https://www.instagram.com/neighbour.shop'}]})
        took, bad = self.put(self.row(), self.row(2, item='ghost'), self.row(3, project='neighbour', item='door', handle='@neighbour.shop'))
        self.assertEqual(took, {'neighbour': (1, 0)}); self.assertEqual(len(bad), 1); self.assertIn('السطر 2 (ghost)', bad[0]); self.assertFalse((self.root / 'studio-state/rayhan/calendar.json').exists())
        for k, why in (({'handle': 'neighbour.shop'}, 'ليس حساب rayhan'), ({'platform': 'tiktok'}, 'pending'), ({'platform': 'myspace'}, 'غير معروفة'), ({'lang': ''}, 'اللغة'), ({'state': 'planned'}, 'state'), ({'id': ''}, 'رقم المنشور'), ({'at': 'أمس'}, 'ISO'),
                       ({'state': 'published', 'at': '2027-01-01T10:00:00+03:00'}, 'لم يأتِ'), ({'url': 'https://example.org/x', 'state': 'published'}, 'ليس على'), ({'project': '../rayhan'}, 'مشروع'), ({'token': 'x'}, 'أعمدة')):
            took, bad = self.put(self.row(**k)); self.assertEqual(took, {}, k); self.assertIn(why, ' '.join(bad), k)
        with self.assertRaises(L.Refused): L.sent(self.st, [])

    def test_the_same_material_does_not_go_twice_and_published_never_goes_back(self):
        self.put(self.row()); _, bad = self.put(self.row(2)); self.assertIn('أُرسلت إلى الحساب نفسه', bad[0])
        self.put(self.row(state='published', words='نزل')); self.assertEqual(self.put(self.row()), ({'rayhan': (0, 1)}, [])); self.assertEqual(self.slots(), [('which-pot', 'published', '1')])
        self.image('rayhan-leaf-poster-ar-v1.png'); _, bad = self.put(self.row(item='leaf-poster')); self.assertIn('مقيَّد لمادة أخرى', bad[0])
        self.edit(lambda d: d['slots'][0].update(state='failed')); self.assertEqual(self.put(self.row(9, at='2026-12-23T09:00:00+03:00'))[1], []); self.assertEqual(self.slots(), [('which-pot', 'scheduled', '9')])      # ما تعثّر يُعاد إرساله في مكانه

    def test_the_owner_saw_what_is_past_only(self):
        self.image('rayhan-leaf-poster-ar-v1.png'); self.image('rayhan-frost-poster-ar-v1.png')
        self.put(self.row(), self.row(2, item='leaf-poster', at='2026-12-23T11:00:00+03:00'), self.row(3, item='frost-poster', at='2026-12-23T19:00:00+03:00'))
        self.no('كلام المالك', call=lambda: L.seen(self.st, ' ', now=NOW)); self.no('كلمة سر', call=lambda: L.seen(self.st, 'نزل وكلمة السر: Abc12345!', now=NOW))
        self.no('لا مُرسَل', call=lambda: L.seen(self.st, 'نزل', platform='youtube', now=NOW))
        self.assertEqual(L.seen(self.st, 'نزل', until='2026-12-22T23:59:00+03:00', now=NOW), {'rayhan': 1}); self.assertEqual([s[1] for s in self.slots()], ['published', 'scheduled', 'scheduled'])
        self.assertEqual(L.seen(self.st, 'نزلوا', until='2027-06-01T00:00:00+03:00', now=NOW), {'rayhan': 1}); self.assertEqual([s[1] for s in self.slots()], ['published', 'published', 'scheduled'])        # ما لم يأتِ موعده لا يُؤكَّد
        self.assertEqual([s['post'].get('words') for s in self.cal()['slots']], ['نزل', 'نزلوا', None])

    def test_the_link_comes_after_the_word_once(self):
        self.put(self.row()); sid = self.cal()['slots'][0]['id']; url = 'https://www.instagram.com/p/abc/'; go = lambda **k: L.published(self.st, 'rayhan', sid, now=NOW, **k)
        self.no('بلا دليل', call=go); self.assertEqual(go(words='نزل')['post']['url'], ''); self.no('منشور', call=lambda: go(words='نزل'))
        got = go(url=url); self.assertEqual((got['state'], got['post']['id'], got['post']['url'], got['post']['words']), ('published', '1', url, 'نزل')); self.no('منشور', call=lambda: go(url=url))
        self.assertEqual(L.learn(self.st, 'rayhan', now=NOW), L.learn(self.st, 'rayhan', now=NOW))

    def test_the_exported_report_brings_the_links_of_what_was_sent(self):
        self.write('studio-state/rayhan/channels.json', {'accounts': [{**VERIFIED['accounts'][0], 'socialId': 70}]})
        self.image('rayhan-leaf-poster-ar-v1.png'); say = lambda item: L.headline(next(s['text'] for s in P.sections('instagram', json.loads((self.root / f'studio-state/rayhan/posts/{item}-ar.json').read_text(encoding='utf-8')), self.st.limits) if s['field'] == 'caption'))
        self.put(self.row(), self.row(2, item='leaf-poster', at='2026-12-22T21:00:00+03:00'))
        post = lambda at, title, code='A', **k: {'url': f'https://www.instagram.com/p/{code}/', 'published': at, 'kind': 'video', 'title': title, **k}
        tie = lambda *posts, who='70': L.tie(self.st, {who: {'platform': 'instagram', 'days': {}, 'posts': list(posts)}}, now=NOW)
        film = say('which-pot'); on = '2026-12-22T16:04:00+00:00'
        for bad in ((post(on, 'كلام آخر'),), (post('2026-12-22T23:30:00+00:00', film),), (post('2026-12-22T15:00:00+00:00', film),), (post(on, ''),), (post(on, film), post(on, film, 'B'))): self.assertEqual(tie(*bad), {}, bad)
        self.assertEqual(tie(post(on, film), who='99'), {}); self.assertEqual({s[1] for s in self.slots()}, {'scheduled'})
        self.assertEqual(tie(post(on, film)), {'rayhan': 1}); s = self.cal()['slots'][0]
        self.assertEqual((s['state'], s['post']['url'], s['post']['id'], s['at']), ('published', 'https://www.instagram.com/p/A/', '1', '2026-12-22T19:04:00+03:00')); self.assertEqual(self.slots()[1][1], 'scheduled')
        self.assertEqual(tie(post(on, film)), {})

    def test_a_product_posts_from_its_house_and_a_stranger_does_not(self):
        self.project('rayhan-shop'); self.deliver('rayhan-shop-door-ar-v1.mp4', 'rayhan-shop', video='door')
        self.assertEqual((L.house(self.st, 'rayhan-shop'), L.house(self.st, 'rayhan'), L.house(self.st, 'neighbour')), ('rayhan', 'rayhan', 'neighbour'))
        self.assertEqual(self.put(self.row(project='rayhan-shop', item='door')), ({'rayhan-shop': (1, 0)}, [])); self.assertEqual(L.add_account(self.st, 'rayhan-shop', 'instagram')['handle'], 'rayhan.demo')
        self.assertEqual(L.add_account(self.st, 'rayhan', 'instagram')['handle'], 'rayhan.demo')
        self.no('غير مكتوب', call=lambda: L.add_account(self.st, 'neighbour', 'instagram'))

    def test_calendar_counts_sent_posts_by_day_and_quarrels_only_with_what_can_move(self):
        self.image('rayhan-leaf-poster-ar-v1.png'); self.image('rayhan-frost-poster-ar-v1.png'); day = '2026-12-30T'
        self.write('studio-state/rayhan/themes.json', [{'item': i, 'theme': 'arch'} for i in ('which-pot', 'leaf', 'frost')])
        self.put(self.row(at=day + '10:00:00+03:00'), self.row(2, item='leaf-poster', at=day + '20:00:00+03:00'))
        got = L.calendar(self.st, None, NOW); self.assertEqual(([(r['title'], r['of'], str(r['last'])) for r in got['rows']], got['clashes']), ([('منشورات مجدولة: 2', {'rayhan': 2}, '2026-12-30')], []))
        items = L.board_data(['rayhan'], self.st, NOW)['items']; self.assertEqual([(x['title'], x['project'], x['of'], x['late'], x['state']) for x in items], [('منشورات مجدولة: 2', 'rayhan', {'rayhan': 2}, False, 'scheduled')])
        self.slot('frost-poster', at=day + '12:00:00+03:00'); self.assertEqual({k for k, _, _ in L.calendar(self.st, None, NOW)['clashes']}, {'قالب', 'يوم'})

    def test_board_speaks_arabic_and_a_failed_post_does_not_quarrel(self):
        self.image('rayhan-leaf-poster-ar-v1.png'); day = '2026-12-30T'
        self.put(self.row(at=day + '10:00:00+03:00'), self.row(2, item='leaf-poster', at=day + '20:00:00+03:00'))
        with L.editing(self.st, 'rayhan') as data: data['slots'][0].update(state='failed')
        st = self.st; st._planner_titles = {'rayhan': {'which-pot': ['Which pot?', 'أي أصيص؟'], 'leaf-poster': ['«ورقة» وحدة'], 'frost': []}}
        got = L.board_data(['rayhan'], st, NOW); self.assertEqual(got['clashes'], [])
        self.assertEqual([x['title'] for x in got['items'] if x['kind'] == 'slot' and not x.get('of')], ['«أي أصيص؟» · إنستغرام · ١٠:٠٠'])
        plan = [{'project': 'neighbour', 'id': 'n-1', 'line': 'سطر الجيران'}, {'project': 'rayhan', 'id': 'n-1', 'line': 'سطرنا'}]
        self.assertEqual(L.spoken(st, 'rayhan', 'n-1 (ترتيبه 21) ثم leaf-poster وfrost على instagram: 2026-12-30', plan), '«سطرنا» (ترتيبه ٢١) ثم «ورقة» وحدة وfrost على إنستغرام: 2026-12-30')

    def test_board_trail_and_cli(self):
        log = self.root / 'log.json'; self.write('log.json', [self.row(at='2026-01-05T10:00:00+03:00')])
        self.assertEqual(self.run_cli('sent', str(log)), (0, 'rayhan: قُيّد 1 ومكرّر 0\n')); self.assertEqual(self.run_cli('sent')[0], 1)
        one = lambda: next(i for i in self.st.board()['projects'] if i['id'] == 'rayhan')['items'][0]
        self.assertEqual(one()['posted'], [{'site': 'instagram', 'at': '2026-01-05T10:00:00+03:00', 'state': 'scheduled'}])
        self.assertEqual(self.run_cli('sent', '--seen', 'نزل', '--project', 'rayhan')[0], 0); self.assertEqual(one()['posted'][0]['state'], 'published')
        self.edit(lambda d: d.update(slots=[{**d['slots'][0], 'state': 'planned'}])); self.assertNotIn('posted', one())                     # الخطة ليست أثراً


class Results(Case):
    LATER = NOW + dt.timedelta(60)
    def live(self):
        a, _ = self.slot()
        L.published(self.st, 'rayhan', a['id'], 'https://www.instagram.com/reel/abc/', now=self.LATER)
        return a['id']
    def add(self, rows, source='csv'): return L.add_results(self.st, 'rayhan', rows, source, self.LATER)

    def test_csv_blank_is_null_and_age_is_computed(self):
        sid = self.live()
        f = self.root / 'r.csv'
        f.write_text(f'\ufeffslot,at,organic,views,likes,saves,avgWatch\n{sid},2027-01-08T20:30:00+03:00,true,"1,200",,غير متاح,4.25\n', encoding='utf-8')
        self.assertEqual(self.add(*L.read_results(f)), (1, 0))
        r = self.cal()['results'][0]
        self.assertEqual((r['ageHours'], r['source'], r['item'], r['platform']), (72.0, 'csv', 'which-pot', 'instagram'))
        self.assertEqual((r['metrics']['views'], r['metrics']['likes'], r['metrics']['saves'], r['metrics']['avgWatch'], r['metrics']['clicks']), (1200, None, None, 4.25, None))
        self.assertEqual(self.add(*L.read_results(f)), (0, 1))

    def test_numbers_that_could_be_read_two_ways_are_refused(self):
        for name, v in (('views', '12.000'), ('views', '1,5'), ('avgWatch', '7,5')):
            with self.assertRaises(L.Refused): L.metric(name, v)
        self.assertEqual([L.metric('views', x) for x in ('12,000', '٬'.join(('1', '200')), '40', '40.0')], [12000, 1200, 40, 40]); self.assertEqual(L.metric('avgWatch', '7.5'), 7.5)

    def test_bad_rows_refuse_the_whole_batch(self):
        sid, ok = self.live(), {'at': '2027-01-08T20:30:00+03:00', 'organic': True, 'views': 5}
        for row, why in (({'organic': None}, 'organic'), ({'views': -1}, 'غير صالح'), ({'views': 'كثير'}, 'ليس رقماً'), ({'views': 1.5}, 'عدد صحيح'), ({'views': None}, 'بلا أي رقم'), ({'impressions': 3}, 'غير معروفة'),
                         ({'at': '2027-01-04T00:00:00+03:00'}, 'قبل وقت النشر'), ({'at': '2030-01-01T00:00:00+03:00'}, 'المستقبل'), ({'source': 'ظنّ'}, 'مصدر'), ({'item': 'other'}, 'لا تطابق'), ({'slot': 's-0'}, 'لا موعد')):
            self.no('السطر 2', why, call=lambda: self.add([{**ok, 'slot': sid}, {**ok, 'slot': sid, **row}]))
        self.no('ageHours', call=lambda: self.add([{**ok, 'item': 'which-pot', 'platform': 'instagram'}]))
        self.no('ليست مادة', call=lambda: self.add([{**ok, 'item': 'ghost', 'platform': 'instagram', 'ageHours': 5}]))
        self.assertEqual(self.cal()['results'], [])

    def test_no_result_before_publishing(self):
        a, _ = self.slot()
        self.no('لا نتائج قبل النشر', call=lambda: self.add([{'slot': a['id'], 'at': '2027-01-08T20:30:00+03:00', 'organic': True, 'views': 5}]))


class Growth(Case):
    """أرقام الحساب كله: لحساب مؤكّد وحده، بتاريخ ومصدر، والغائب يبقى غائباً."""
    AT = '2026-12-20T09:00:00+03:00'
    def add(self, *rows, **k): return L.add_growth(self.st, 'rayhan', [{'platform': 'Instagram', 'at': self.AT, 'source': 'screenshot', **r} for r in rows], now=NOW, **k)

    def test_reading_is_kept_in_order_and_unread_is_not_zero(self):
        self.assertEqual([(x['handle'], x['rows']) for x in L.growth(self.st, 'rayhan')], [('rayhan.demo', [])])
        self.assertEqual(self.add({'at': '2026-12-22T09:00:00+03:00', 'days': 28, 'followers': '1,240', 'views': 900}, {'days': 28, 'followers': 1200, 'likes': ''}), (2, 0))
        got = L.growth(self.st, 'rayhan')
        self.assertEqual([(r['metrics']['followers'], r['metrics']['views'], r['metrics']['likes']) for r in got[0]['rows']], [(1200, None, None), (1240, 900, None)])
        self.assertEqual(self.add({'days': 28, 'followers': 1200}), (0, 1))

    def test_a_correction_needs_replace(self):
        self.add({'followers': 10})
        self.no('--replace', call=lambda: self.add({'followers': 11}))
        self.assertEqual(self.add({'followers': 11}, replace=True), (0, 1)); self.assertEqual(L.growth(self.st, 'rayhan')[0]['rows'][0]['metrics']['followers'], 11)

    def test_one_bad_row_refuses_all(self):
        for row, why in (({'platform': 'TikTok'}, 'ليس حساباً مؤكّداً'), ({'handle': 'someone'}, 'ليس حساباً مؤكّداً'), ({'at': '2027-01-01T00:00:00+03:00'}, 'المستقبل'), ({'days': 400}, 'days'), ({'days': 0}, 'days'),
                         ({'source': 'ظنّ'}, 'مصدر'), ({'followers': None}, 'بلا أي رقم'), ({'followers': 'كثير'}, 'ليس رقماً'), ({'followers': -1}, 'غير صالح'), ({'saves': 4}, 'غير معروفة')):
            self.no('السطر 2', why, call=lambda: self.add({'followers': 5}, {'followers': 5, 'at': '2026-12-21T09:00:00+03:00', **row}))
        self.assertEqual(L.growth(self.st, 'rayhan')[0]['rows'], [])

    def test_two_accounts_on_one_platform_are_read_by_name(self):
        self.write('studio-state/rayhan/channels.json', {'accounts': [*VERIFIED['accounts'], {'platform': 'Instagram', 'status': 'verified', 'url': 'https://www.instagram.com/rayhan.two'}]})
        self.no('أكثر من حساب', call=lambda: self.add({'followers': 5}))
        self.add({'handle': '@Rayhan.Two', 'followers': 5}); self.assertEqual({x['handle']: len(x['rows']) for x in L.growth(self.st, 'rayhan')}, {'rayhan.demo': 0, 'rayhan.two': 1})


    REPORT = ['"# المقاييس اليومية",2026-12-01,2026-12-20', 'التاريخ,"معرّف الحساب",الحساب,الشبكة,المقياس,القيمة', '2026-12-01,70,"Rayhan Demo",instagram,page_follows_country.BR,60',
              '2026-12-01,70,"Rayhan Demo",instagram,page_follows_country.SY,40', '2026-12-02,70,"Rayhan Demo",instagram,follower_count,155', '2026-12-02,70,"Rayhan Demo",instagram,media_count,0', '2026-12-02,70,"Rayhan Demo",instagram,page_media_view,900',
              '2026-12-02,99,"Someone Else",instagram,follower_count,7', '', '"# المنشورات",2026-12-01,2026-12-20',
              '"معرّف المنشور","معرّف الحساب",الحساب,الشبكة,"تاريخ النشر",النوع,الرسالة,"الرابط الدائم",averageViewDuration,comments,estimatedMinutesWatched,likes,shares,views',
              '901,70,"Rayhan Demo",instagram,"2026-12-03 10:00:00",VIDEO,"📞 للطلب: 0911 222 333 💜 كيف تختار القهوة؟ #قهوة https://example.org/x",https://www.instagram.com/reel/DgX/,,2,,6,,',
              '902,99,"Someone Else",instagram,"2026-12-04 10:00:00",IMAGE,"غيرنا",https://www.instagram.com/p/DgY/,,0,,1,,', '903,70,"Rayhan Demo",instagram,"2026-12-05 10:00:00",IMAGE,"بلا رابط",,,0,,1,,', '', '"# الحملات",2026-12-01,2026-12-20', '"# لا توجد بيانات لهذه الفترة."']
    def report(self, *lines, ident=70):
        self.write('studio-state/rayhan/channels.json', {'accounts': [{**VERIFIED['accounts'][0], 'socialId': ident}]})
        p = self.root / 'report.csv'; p.write_text('\ufeff' + '\n'.join(lines or self.REPORT) + '\n', encoding='utf-8'); return p
    def take(self, got, **k): return L.take_export(self.st, 'rayhan', got, '2026-12-20T09:00:00+00:00', now=NOW, **k)

    def test_the_exported_report_gives_each_project_its_own_accounts(self):
        p = self.report(); self.assertTrue(L.is_export(p)); got, left = L.read_export(p); self.assertEqual((sorted(got), left), (['70', '99'], ['page_media_view: 1', 'منشور بلا رابط أو بلا أي رقم: 1']))
        self.assertEqual(self.take(got), ((2, 0), (1, 0))); self.assertEqual(self.take(got), ((0, 2), (0, 1)), 'الملف نفسه مرتين لا يُضاف مرتين')
        rows = L.growth(self.st, 'rayhan')[0]['rows']; self.assertEqual([(r['at'][:10], r.get('countries'), r['metrics']['followers'], r['metrics']['posts'], r['source']) for r in rows], [('2026-12-01', {'BR': 60, 'SY': 40}, None, None, 'csv'), ('2026-12-02', None, 155, 0, 'csv')], 'مجموع الدول لا يُكتب متابعين كاملين')
        self.assertNotIn('Someone', json.dumps(L.load(self.st, 'rayhan'))); got['70']['days']['2026-12-02']['followers'] = '156'; self.no('--replace', call=lambda: self.take(got)); self.take(got, replace=True); self.assertEqual(L.growth(self.st, 'rayhan')[0]['rows'][1]['metrics']['followers'], 156)

    def test_a_post_made_by_hand_keeps_its_link_and_stays_out_of_the_comparison(self):
        self.take(L.read_export(self.report())[0]); data = L.load(self.st, 'rayhan'); r = data['results'][0]
        self.assertEqual((r['item'], r['slot'], r['organic'], r['ageHours'], r['metrics']['likes'], r['metrics']['comments'], r['metrics']['views']), ('', '', None, 407.0, 6, 2, None))
        self.assertEqual(r['post'], {'url': 'https://www.instagram.com/reel/DgX/', 'published': '2026-12-03T13:00:00+03:00', 'kind': 'video', 'title': 'للطلب: كيف تختار القهوة؟', 'account': 'rayhan.demo'}, 'لا رقم اتصال ولا وسم')
        self.assertEqual(L.posts(self.st, 'rayhan', data), []); self.assertEqual(L.learn(self.st, 'rayhan', NOW)['posts'], 0)
        row = dict(platform='instagram', at='2026-12-20T09:00:00+00:00', published='2026-12-03T10:00:00+00:00', source='csv', likes=1, handle='rayhan.demo', url='https://www.instagram.com/p/DgZ/')
        for bad, why in ((dict(url='https://example.org/p/1/'), 'ليس على'), (dict(url='https://www.instagram.com/'), 'لا رابط منشور'), (dict(handle='other'), 'ليس حساباً مؤكّداً'), (dict(kind='reel'), 'نوع المنشور'), (dict(published='2026-12-21T09:00:00+00:00'), 'قبل وقت النشر'), (dict(url=''), 'غير معروفة'), (dict(organic='ربما'), 'organic')):
            self.no(why, call=lambda: L.add_results(self.st, 'rayhan', [{**row, **bad}], now=NOW))

    def test_a_report_of_another_shape_or_nobody_is_refused(self):
        self.assertIsNone(self.take(L.read_export(self.report(ident=71))[0])); self.no('لا حساب في هذا الملف', call=lambda: L.report(self.st, self.report(ident=71)))
        self.no('خانات', call=lambda: L.read_export(self.report(*self.REPORT[:3], '2026-12-01,70,x'))); self.no('أعمدة غير المعروفة', call=lambda: L.read_export(self.report(*self.REPORT[:10], 'a,b,c,d,e,f,g,h,i')))
        self.no('ليس ملف تقرير', call=lambda: L.read_export(self.report('platform,at,followers', 'instagram,2026-12-01,4')))
        self.no('channels.json على', call=lambda: self.take({'70': {'platform': 'facebook', 'days': {}, 'posts': []}})); self.no('حرفان', call=lambda: self.add({'countries': {'Syria': 4}}))

    def test_the_report_command_says_what_it_left(self):
        p, here = self.report(), self.st; os.utime(p, (NOW.timestamp() - 3600,) * 2)
        with contextlib.redirect_stdout(io.StringIO()) as out, mock.patch.object(L, 'clock', lambda now=None: now or NOW), mock.patch.object(P, 'Studio', lambda *a: here): P.main(['report', str(p)])
        t = out.getvalue(); self.assertIn('rayhan: حسابات أُضيف 2 ومكرّر 0 · منشورات أُضيف 1 ومكرّر 0', t); self.assertIn('حسابات لا مشروع لها هنا، لم تُحفظ: instagram 99', t); self.assertIn('page_media_view: 1', t); self.assertNotIn('Someone', t)
        self.write('studio-state/neighbour/channels.json', {'accounts': [{**VERIFIED['accounts'][1], 'status': 'verified', 'socialId': 99}]})
        with contextlib.redirect_stdout(io.StringIO()) as out, mock.patch.object(L, 'clock', lambda now=None: now or NOW): self.no('neighbour: الحساب 99 في الملف على instagram', call=lambda: L.report(self.st, p))
        self.assertIn('rayhan: حسابات أُضيف 0 ومكرّر 2', out.getvalue(), 'رفض مشروع لا يوقف غيره')

    def test_a_title_carries_no_contact(self):
        for text, title in (('اطلب الآن (0911) 222-333 أو order@example.org 🛒 قهوة مختصة', 'اطلب الآن أو قهوة مختصة'), ('٠٩١١٢٢٢٣٣٣ خصم 50٪ لغاية 2026', 'خصم 50٪ لغاية 2026'), ('🔥🔥', ''), (None, ''), ('كلمة ' * 40, 'كلمة ' * 15 + 'كلمة…')): self.assertEqual(L.headline(text), title)

    def test_market_becomes_countries(self):
        self.assertEqual((L.market_lands('سوريا'), L.market_lands('الخليج والشام')[:2], len(L.market_lands('الخليج والشام')), L.market_lands('لا ينطبق')), (['SY'], ['SA', 'KW'], 10, []))


class Learning(Case):
    """منشورات مصطنعة: السؤال ٣٠٠ مشاهدة والجملة ١٠٠، فالجواب المعروف ٣."""
    NOW, FIRST = NOW, NOW - dt.timedelta(60)
    def feed(self, questions, plain, hour=lambda i: 20, organic=True, age=72, more=lambda i, ask: {}):
        slots, results = [], []
        for i in range(questions + plain):
            ask, item = i < questions, f'film-{i}'
            self.pack({'cover': {'title': 'مين سقى الريحان؟' if ask else 'الريحان عند الجار', 'scene': 1}}, item=item)
            at = self.FIRST.replace(hour=hour(i)) + dt.timedelta(i)
            slots.append({'id': f's-{i}', 'item': item, 'kind': 'video', 'lang': 'ar', 'platform': 'instagram', 'account': 'rayhan.demo', 'at': at.isoformat(), 'campaign': '', 'step': 0, 'state': 'published',
                          'post': {'id': '', 'url': f'https://www.instagram.com/reel/{i}/', 'checkedAt': ''}})
            results.append({'slot': f's-{i}', 'item': item, 'platform': 'instagram', 'at': (at + dt.timedelta(hours=age)).isoformat(), 'ageHours': age, 'organic': organic, 'source': 'csv',
                            'metrics': {'views': (300 if ask else 100) + i, **more(i, ask)}})
        self.write('studio-state/rayhan/calendar.json', {'version': 1, 'project': 'rayhan', 'accounts': [], 'campaigns': [], 'slots': slots, 'results': results})
    def learn(self): return L.learn(self.st, 'rayhan', self.NOW)
    def title(self, got): return {r['value']: r for r in got['findings'] if r['field'] == 'title'}

    def test_known_answer_with_five_each(self):
        self.feed(5, 5)
        got = self.learn()
        q, s = self.title(got)['سؤال'], self.title(got)['جملة']
        self.assertEqual((q['median'], q['multiple'], q['n'], q['rest']), (302, round(302 / 107, 2), 5, 5))
        self.assertLess(s['multiple'], 1)
        e = got['experiment']
        self.assertEqual((e['variable'], e['a'], e['b'], e['window']), ('صيغة العنوان', 'سؤال', 'جملة', '72h'))
        self.assertNotIn('صيغة العنوان', e['fixed'])

    def test_four_is_not_enough(self):
        self.feed(5, 4)
        got = self.learn()
        for r in self.title(got).values():
            self.assertFalse(r['enough']); self.assertIsNone(r['multiple']); self.assertIn('لا يكفي', r['reason'])
        self.assertEqual(got['experiment']['need'], {'جملة': 1, 'سؤال': 1})
        code, out = self.run_cli('rayhan', 'learn')
        self.assertEqual(code, 0); self.assertIn('لا يكفي', out)

    def test_voice_and_length_are_compared_too(self):
        self.feed(5, 5); names = [f'film-{i}' for i in range(10)]
        self.write('studio-state/rayhan/board.json', {'name': 'مشتل', 'market': 'سوريا', 'videos': [{'id': n, 'seconds': 20 if i < 5 else 95} for i, n in enumerate(names)]}); self.write('studio-state/rayhan/production.json', {'narrations': {n: {'video': n, 'narrator': 'سلمى' if i < 5 else 'كرم'} for i, n in enumerate(names)}})
        got = {(r['field'], r['value']): r['multiple'] for r in self.learn()['findings']}
        self.assertGreater(got['voice', 'سلمى'], 1); self.assertGreater(got['length', 'قصير'], 1); self.assertLess(got['length', 'طويل'], 1)

    def test_what_people_liked_is_not_what_reached_more(self):
        """السؤال يصل إلى ثلاثة أضعاف الناس، والجملة يُعجب بها ضعفان لكل ألف مشاهدة: جوابان مختلفان لا جواب واحد."""
        self.feed(5, 5, more=lambda i, ask: {'views': 3000 if ask else 1000, 'likes': 60 if ask else 40, 'saves': None, 'shares': 9})
        got = self.learn(); loved = {(r['measure'], r['field'], r['value']): r for r in got['loved']}
        self.assertEqual((self.title(got)['سؤال']['multiple'], loved['liked', 'title', 'جملة']['multiple'], loved['liked', 'title', 'جملة']['median']), (3, 2, 40))
        self.assertFalse([k for k in loved if k[0] == 'kept'], 'الحفظ غائب، فلا يُحسب كأنه صفر')
        self.assertEqual([(r['measure'], r['value']) for r in L.proven(got, ('title',))], [('views', 'سؤال'), ('liked', 'جملة')]); self.assertIn('الإعجابات لكل ألف مشاهدة (5 مقابل 5', L.told(L.proven(got, ('title',))[1]))
        best = {r['measure']: r for r in reversed(got['top'])}; self.assertEqual((best['views']['value'], best['liked']['value'], best['liked']['item']), (3000, 40, 'film-5'))
        code, out = self.run_cli('rayhan', 'learn'); self.assertEqual(code, 0); self.assertIn('الأعلى في الإعجابات لكل ألف مشاهدة: film-5', out)

    def test_a_handful_of_views_has_no_rate(self):
        self.assertIsNone(L.score({'views': 10, 'likes': 5}, 'liked')); self.assertEqual(L.score({'views': 200, 'likes': 5}, 'liked'), 25); self.assertEqual(L.score({'views': 1000, 'saves': 4, 'shares': 2}, 'kept'), 6)
        self.feed(1, 1, more=lambda i, ask: {'views': 40, 'likes': 30}); got = self.learn(); self.assertEqual((got['loved'], [r['measure'] for r in got['top']]), ([], ['views', 'views']))
        self.assertIsNone(got['top'][0]['times'], 'لا ضعف بلا خمسة نقارن بها')

    def test_paid_and_odd_ages_do_not_enter(self):
        self.feed(5, 5, organic=False); self.assertEqual(self.learn()['posts'], 0)
        self.feed(5, 5, age=50); self.assertEqual(self.learn()['posts'], 0)
        self.assertEqual(self.learn()['experiment']['variable'], 'صيغة العنوان')

    def test_time_comes_from_results_once_enough(self):
        self.feed(5, 5, hour=lambda i: 12 if i < 5 else 20)
        w = L.when(self.st, 'rayhan', 'instagram', 'video', self.NOW)
        self.assertEqual((w['basis'], w['at'][11:16]), ('results', '12:00'))
        self.assertIn('لا يثبت', ' '.join(w['limits']))


if __name__ == '__main__': unittest.main()
