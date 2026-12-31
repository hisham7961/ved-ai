import json, tempfile, unittest
from pathlib import Path
from unittest import mock

import board_hub as hub
import publish
from tools import meter


class Hub(unittest.TestCase):
    """ما تقرؤه اللوحة عن المنظومة: لا سرّ يمرّ، ولا مشروع يظهر في غيره، ولا ملف معطوب يوقف التقرير."""

    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = Path(t.name).resolve(); self.s = self.r / 'studio-state'
        for p in ('studio-overview', 'one', 'two'): (self.s / p).mkdir(parents=True)
        for m in (mock.patch.object(meter, 'ROOT', self.r), mock.patch.object(meter, 'STATE', self.r / '.studio-local')): m.start(); self.addCleanup(m.stop)

    def put(self, path, data): p = self.s / path; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding='utf-8')

    def test_nothing_recorded_is_no_section(self):
        self.assertEqual(hub.project('one'), {}); got = hub.hub(['one', 'two'])
        for k in ('services', 'craft', 'notes', 'quality', 'cost', 'growth', 'lab'): self.assertNotIn(k, got)

    def test_broken_files_empty_their_own_section_only(self):
        for n in ('access.json', 'apps.json', 'knowledge.json', 'calendar.json', 'integrations.json'): self.put('one/' + n, '{"half": ')
        for n in ('craft.json', 'cost.json', 'feedback.json', 'development.json', 'engines.json', 'reach.json', 'lab/x.json', 'quality/x.json'): self.put('studio-overview/' + n, '[{')
        self.put('two/knowledge.json', {'entries': [{'kind': 'feature', 'title': 'ميزة', 'text': 'نصّ', 'proof': {'level': 'seen', 'at': '2026-12-23'}}]})
        with mock.patch('builtins.print') as said:
            self.assertEqual(hub.project('one'), {}); hub.hub(['one', 'two']); self.assertEqual(hub.project('two')['knowledge']['total'], 1)
        self.assertTrue(any('knowledge.json' in str(c) for c in said.call_args_list), 'الملف المعطوب يُذكر باسمه')

    def test_a_wrong_shape_empties_its_section_and_the_report_goes_on(self):
        for n, bad in (('one/access.json', {'targets': [{'id': 'a', 'login': 'x'}], 'grants': 7}), ('one/knowledge.json', []), ('one/calendar.json', []), ('one/integrations.json', []), ('studio-overview/lab/x.json', []), ('studio-overview/quality/x.json', [])): self.put(n, bad)
        self.put('two/integrations.json', {'project': 'two', 'services': [{'id': 's', 'service': 'خدمة', 'kind': 'api', 'status': 'planned'}]})
        with mock.patch('builtins.print') as said: self.assertNotIn('knowledge', hub.project('one')); got = hub.hub(['one', 'two'])
        self.assertEqual([s['project'] for s in got['services']], ['two']); self.assertTrue(said.called)

    def test_a_secret_in_any_text_is_dropped_and_named(self):
        for t in ('gh' + 'p_' + 'a1' * 18, 'كلمة السر: Zx9' + '!kkP2wq', 'ACCESS_DEMO_SITE_' + 'PASS', 'انسخ الحقل api_' + 'key: من اللوحة'):
            with mock.patch('builtins.print') as said: self.assertEqual(hub.say(t), '', t[:9]); self.assertTrue(said.called)
        self.assertEqual(hub.say('لا تُكتب كلمة السر هنا'), 'لا تُكتب كلمة السر هنا')

    def test_owner_words_stay_home_and_a_closed_target_has_no_level(self):
        self.put('studio-overview/cost.json', {'credits': 5, 'cap': {'credits': 9, 'words': 'كلام المالك'}}); self.assertEqual(hub.money()['cap'], {'credits': 9})
        self.put('one/access.json', {'targets': [{'id': 'site', 'kind': 'site', 'status': 'off'}, {'id': 'b', 'kind': 'site', 'status': 'open'}]})
        self.assertEqual([(t['level'], t['levelName']) for t in hub.project('one')['access']['targets']], [(0, 'موقوف'), (2, 'التصوير والاختبار')])

    def test_a_cut_line_in_the_change_log_is_skipped(self):
        self.put('one/access.json', {'targets': [{'id': 'site', 'kind': 'site', 'name': 'الموقع', 'url': 'https://one.example.org/', 'status': 'open'}]})
        self.put('one/access/site/changes.jsonl', '{"at": "2026-12-22", "added": ["/a", "/b"], "removed": []}\n{"at": "2026-12-2')
        self.assertEqual(hub.project('one')['access']['targets'][0]['change'], {'at': '2026-12-22', 'added': 2, 'removed': 0, 'changed': 0})

    def test_login_details_never_reach_the_report(self):
        login = {'method': 'env', 'userEnv': 'ACCESS_ONE_ADMIN_USER', 'passEnv': 'ACCESS_ONE_ADMIN_PASS'}
        self.put('one/access.json', {'targets': [{'id': 'admin', 'kind': 'dashboard', 'name': 'لوحة', 'url': 'https://one.example.org/admin', 'status': 'needs-login', 'login': login}], 'grants': [{'id': 'g1', 'target': 'admin', 'level': 3, 'words': 'كلام المالك'}]})
        self.put('one/integrations.json', {'services': [{'id': 's', 'service': 'خدمة', 'kind': 'api', 'status': 'planned', 'can': ['read'], 'base': 'https://api.one.example.org', 'auth': {'type': 'network-secret', 'host': 'api.one.example.org', 'header': 'X-Private-Header', 'saved': False}}]})
        text = json.dumps([hub.project('one'), hub.hub(['one'])], ensure_ascii=False)
        for x in ('ACCESS_ONE', 'X-Private-Header', 'api.one.example.org', 'userEnv', 'كلام المالك'): self.assertNotIn(x, text)
        self.assertIn('حساب تجريبي', text)

    def test_one_project_never_shows_in_another(self):
        for p in ('one', 'two'):
            self.put(p + '/knowledge.json', {'entries': [{'kind': 'feature', 'title': 'ميزة ' + p, 'text': 'نصّ ' + p, 'proof': {'level': 'seen'}}]})
            self.put(p + '/apps.json', {'apps': [{'package': 'org.example.' + p, 'name': p, 'apple': {'url': 'https://apps.apple.com/app/id1', 'version': '2.0', 'updated': '2026-12-01'}}]})
        a = json.dumps(hub.project('one'), ensure_ascii=False); self.assertIn('ميزة one', a); self.assertNotIn('two', a); self.assertIn('"version": "2.0"', a)

    def test_long_knowledge_is_counted_whole_and_shown_in_part(self):
        self.put('one/knowledge.json', {'entries': [{'kind': 'idea', 'title': f'فكرة {i}', 'text': 'نصّ'} for i in range(300)] + [{'kind': 'limit', 'title': 'قيد', 'text': 'لا يُقال'}, {'kind': 'feature', 'title': 'قديم', 'text': 'x', 'status': 'old'}]})
        k = hub.project('one')['knowledge']; self.assertEqual((k['total'], k['count']['idea']), (301, 300)); self.assertLessEqual(len(k['rows']), hub.SHOWN); self.assertEqual(k['rows'][0]['kind'], 'limit'); self.assertNotIn('قديم', json.dumps(k, ensure_ascii=False))

    def test_account_numbers_are_read_and_a_shared_account_shows_once(self):
        shared = {'platform': 'Instagram', 'status': 'verified', 'url': 'https://www.instagram.com/both.demo'}
        self.put('one/family.json', {}); self.put('two/family.json', {})
        self.put('one/channels.json', {'accounts': [shared, {'platform': 'TikTok', 'status': 'pending', 'url': 'https://www.tiktok.com/@one.demo'}]})
        self.put('two/channels.json', {'accounts': [{**shared, 'socialId': 7}, {'platform': 'YouTube', 'status': 'verified', 'url': 'https://www.youtube.com/@two.demo'}]})
        self.put('two/calendar.json', {'version': 1, 'project': 'two', 'growth': [{'platform': 'youtube', 'handle': 'two.demo', 'at': '2026-12-20T09:00:00+03:00', 'days': None, 'source': 'page', 'metrics': {'followers': None, 'posts': 4, 'views': 48}}]})
        here = publish.Studio(self.r)
        with mock.patch.object(publish, 'Studio', lambda: here): got = hub.fans(['one', 'two'])
        self.assertEqual([(x['project'], x['platform'], x['handle'], len(x['rows'])) for x in got], [('two', 'instagram', 'both.demo', 0), ('two', 'youtube', 'two.demo', 1)])
        self.assertEqual(got[1]['rows'][0], {'at': '2026-12-20T09:00:00+03:00', 'days': None, 'source': 'page', 'posts': 4, 'views': 48}, 'الغائب لا يُكتب صفراً'); self.assertNotIn('where', got[1])

    def test_followers_by_country_are_a_floor_and_a_missing_market_stays_missing(self):
        self.put('one/family.json', {}); self.put('one/board.json', {'market': 'سوريا'}); self.put('one/channels.json', {'accounts': [{'platform': 'Facebook', 'status': 'verified', 'url': 'https://www.facebook.com/one.demo'}]})
        row = lambda d, c: {'platform': 'facebook', 'handle': 'one.demo', 'at': f'2026-12-{d}T12:00:00+03:00', 'days': None, 'source': 'csv', 'metrics': {'followers': None}, 'countries': c}
        self.put('one/calendar.json', {'version': 1, 'project': 'one', 'growth': [row(10, {'BR': 60, 'SY': 4}), row(20, {'BR': 50, 'JP': 9, 'KE': 9, 'PE': 3, 'NZ': 2, 'IS': 1})]})
        here = publish.Studio(self.r)
        with mock.patch.object(publish, 'Studio', lambda: here): got = hub.fans(['one'])[0]
        self.assertEqual([(r['followers'], r['least']) for r in got['rows']], [(64, True), (74, True)])
        self.assertEqual(got['where'], {'of': 6, 'sum': 74, 'top': [('BR', 50), ('JP', 9), ('KE', 9), ('PE', 3), ('NZ', 2)], 'home': [('SY', None)]})

    def test_daily_readings_leave_one_a_week_and_an_empty_reading_adds_no_row(self):
        self.put('one/family.json', {}); self.put('one/channels.json', {'accounts': [{'platform': 'YouTube', 'status': 'verified', 'url': 'https://www.youtube.com/@one.demo'}]})
        row = lambda d, source='csv', **m: {'platform': 'youtube', 'handle': 'one.demo', 'at': f'2026-12-{d:02d}T00:00:00+00:00', 'days': None, 'source': source, 'metrics': {'followers': None, 'posts': 4, 'views': None, **m}}
        here = publish.Studio(self.r)
        def got(l):
            self.put('one/calendar.json', {'version': 1, 'project': 'one', 'growth': l})
            with mock.patch.object(publish, 'Studio', lambda: here): x = hub.fans(['one'])[0]
            return x['read'], [(r['at'][8:10], r.get('followers')) for r in x['rows']]
        self.assertEqual(got([row(d, followers=100 + d) for d in range(1, 27)] + [row(27, 'page')]), (26, [('01', 101), ('05', 105), ('12', 112), ('19', 119), ('26', 126)]), 'الأولى والأخيرة وواحدة لكل أسبوع بينهما')
        self.assertEqual(got([row(d, followers=0) for d in (1, 2, 3)]), (3, [('01', 0), ('02', 0), ('03', 0)]), 'القليل يظهر كله، والصفر الحقيقي قراءة'); self.assertEqual(got([row(3, 'page')]), (1, [('03', None)]), 'لا غيرها فتبقى')

    def test_a_post_from_outside_reaches_the_page_with_its_link(self):
        post = {'url': 'https://www.instagram.com/p/DgX/', 'published': '2026-12-03T10:00:00+03:00', 'kind': 'video', 'title': 'كيف تختار القهوة؟', 'account': 'one.demo'}
        self.put('one/calendar.json', {'version': 1, 'project': 'one', 'results': [{'slot': '', 'item': '', 'platform': 'instagram', 'at': '2026-12-20T09:00:00+00:00', 'ageHours': 407.0, 'organic': None, 'source': 'csv', 'metrics': {'likes': 6, 'views': None}, 'post': post}]})
        r = hub.project('one')['performance']['results'][0]; self.assertEqual((r['post'], r['metrics'], r['organic']), ({k: post[k] for k in ('published', 'kind', 'title', 'url')}, {'likes': 6}, None))

    def test_studied_references(self):
        self.put('studio-overview/craft.json', [{'id': 'craft-a', 'title': 'عمل', 'maker': 'مثال', 'medium': 'film', 'url': 'https://example.org/a', 'opened': '2026-12-23', 'seen': 'ما رأيناه', 'principle': 'مبدأ', 'ours': 'فكرتنا', 'leave': 'العبارة', 'fits': ['product'], 'used': []}])
        got = hub.hub([])['craft'][0]; self.assertEqual((got['medium'], got['principle'], got['fits']), ('فيلم', 'مبدأ', ['product'])); self.assertNotIn('seen', got)


class Crew(unittest.TestCase):
    """عمّال على ذاكرة واحدة: من حاضر، وما بيده، وما صرفه كل عمل على كل منصّة."""
    put = Hub.put

    def setUp(self):
        Hub.setUp(self); import cycle
        p = mock.patch.object(cycle, 'STATE', self.r / '.studio-local/studio/cycle.json'); p.start(); self.addCleanup(p.stop)

    def at(self, **k): import board; from datetime import timedelta; return (board.now() - timedelta(**k)).isoformat()

    def shared(self):
        w = lambda platform, **k: dict(platform=platform, token='t' * 12, since=self.at(days=1), **k)
        self.put('studio-overview/together.json', dict(version=1, holds={}, done=[dict(key='one/old', by='claude-1', at=self.at(hours=9), end=self.at(hours=8))],
                 workers={'claude-1': w('claude', at=self.at(minutes=1)), 'codex-1': w('codex', at=self.at(hours=20)), 'claude-2': w('claude', at=self.at(hours=30), left=self.at(hours=30))},
                 claims={'one/menu': dict(by='claude-1', at=self.at(hours=1), what='مشهد', task='t-1'), 'two/film': dict(by='codex-1', at=self.at(hours=21))}))
        task = dict(id='t-1', project='one', task='صورة: المنيو', priority='normal', status='active', seq=1)
        self.put('../.studio-local/studio/cycle.json', dict(version=2, stopped=False, queue=[task, dict(id='t-2', project='two', task='فيلم', priority='normal', status='queued', seq=2, **{'for': 'codex'})], at={'claude-1': dict(lock=dict(task='t-1', project='one', since=self.at(hours=1)))}, cycles=[]))

    def test_alone_there_is_no_crew(self): self.assertIsNone(hub.crew()); self.assertNotIn('crew', hub.hub(['one', 'two'])); self.assertNotIn('codex', hub.hub(['one', 'two']))

    def test_who_works_on_what(self):
        self.shared(); got = {x['id']: x for x in hub.crew()}; self.assertEqual({k: x['state'] for k, x in got.items()}, {'claude-1': 'here', 'codex-1': 'away'})          # من خرج وليس بيده شيء لا يُعرض
        self.assertEqual((got['claude-1']['job']['what'], got['claude-1']['done'], [w['work'] for w in got['claude-1']['works']]), ('صورة: المنيو', 1, ['menu'])); self.assertEqual([w['project'] for w in got['codex-1']['works']], ['two']); self.assertNotIn('job', got['codex-1'])
        self.assertNotIn('t' * 12, json.dumps(hub.crew()))                                                                                                              # رمز الجلسة لا يصل إلى اللوحة

    def test_held_work_is_read_by_its_title_not_by_a_file_path(self):
        self.shared(); t = json.loads((self.r / 'studio-state/studio-overview/together.json').read_text('utf-8')); t['claims']['one/menu']['what'] = 'التكليف: /tmp/a/hand/menu.md'; self.put('studio-overview/together.json', t)
        self.put('images.json', [dict(project='one', topic='menu', lang='en', title='Winter menu'), dict(project='one', topic='menu', lang='ar', title='المنيو الشتوي'), dict(project='two', topic='menu', title='غيره')])
        got = {w['work']: w for x in hub.crew() for w in x['works']}; self.assertEqual((got['menu']['title'], got['menu']['what'], got['film']['title']), ('المنيو الشتوي', '', '')); self.assertNotIn('/tmp/', json.dumps(hub.crew()))

    def test_a_task_given_by_name_says_so(self): self.shared(); self.assertEqual([x.get('for') for x in hub.ops(['one', 'two'])['next']], ['codex'])

    def test_each_video_shows_what_each_platform_spent(self):
        n = lambda calls, **k: dict(calls=calls, fresh=100, write=0, read=900, out=10, **k); self.put('one/board.json', dict(videos=[dict(id='menu-ar', title='المنيو'), dict(id='menu-en', title='Menu')]))
        self.put('studio-overview/claude.json', dict(days={}, agents=dict(a1=n(4), a2=n(6)), works=dict(a1=['one/menu-ar'], a2=['one/menu-ar', 'one/menu-en']), near={'one/menu': n(2.4), 'two/x': n(1)}))
        self.put('studio-overview/codex.json', dict(days={}, agents={'c1#menu-en': n(5)}, works={'c1#menu-en': ['one/menu-en']}))
        got = hub.made('one'); self.assertEqual({k: [x for x in ('claude', 'codex', 'near') if x in v] for k, v in got.items()}, {'menu-ar': ['claude', 'near'], 'menu-en': ['claude', 'codex']})          # حصّة المدير مرة واحدة، لا مرة لكل لغة
        self.assertEqual((got['menu-ar']['claude']['calls'], got['menu-en']['claude']['calls'], got['menu-en']['codex']['calls'], got['menu-ar']['near']['calls']), (7, 3, 5, 2)); self.assertNotIn('codex', hub.made('two').get('x', {}))


if __name__ == '__main__':
    unittest.main()
