"""مركز التكاملات على خادم محلي يمثّل خدمة جدولة محتوى: دورة كاملة، ثم الأعطال واحداً واحداً. لا شبكة خارجية."""
import base64, hashlib, http.server, json, os, shutil, sys, tempfile, threading, time, unittest
from collections import namedtuple
from pathlib import Path
from types import SimpleNamespace
from unittest import mock
from urllib import parse
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import integrations as hub
from tools import meter

AT = '2099-01-05T18:00:00+03:00'
POST = dict(account='demo-page', text='نصّ تجربة')
HOOK = b'local-test-hook-0123456789'


class Social(http.server.BaseHTTPRequestHandler):
    """نظام جدولة صغير: يحترم Idempotency-Key، ورموزه قصيرة، ويمكن أن يُعطَّل عمداً عبر server.break_with."""
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def out(self, code, body, **headers):
        raw = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        for k, v in dict({'Content-Type': 'application/json', 'Content-Length': str(len(raw))}, **{k.replace('_', '-'): v for k, v in headers.items()}).items(): self.send_header(k, v)
        self.end_headers()
        try: self.wfile.write(raw)
        except OSError: pass                              # العميل ملّ وانصرف: هذا هو المقصود في تجربة المهلة
    def do_GET(self): self.serve()
    def do_POST(self): self.serve()
    def serve(self):
        s, u = self.server, parse.urlsplit(self.path)
        raw = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        s.hits.append((self.command, u.path, dict(self.headers), raw))
        if u.path == '/token': return self.token(parse.parse_qs(raw.decode()))
        if s.break_with:
            code, headers, late = s.break_with.pop(0)
            if code == 'done-then-500': self.create(json.loads(raw)); code = 500
            if late: time.sleep(late)
            if code: return self.out(code, dict(error='internal detail: ' + s.leak), **headers)
        if s.need_token and self.headers.get('Authorization') != 'Bearer ' + s.access: return self.out(401, dict(error='bad token'))
        parts = u.path.strip('/').split('/')[1:]
        if parts == ['accounts']: return self.out(200, dict(data=[dict(id='demo-page')]))
        if parts == ['posts'] and self.command == 'POST': return self.out(201, dict(data=self.create(json.loads(raw))))
        post = s.posts.get(parts[1]) if len(parts) > 1 else None
        if not post: return self.out(404, dict(error='none'))
        if parts[2:] == ['cancel']: post['state'] = 'cancelled'
        if parts[2:] == ['insights']: return self.out(200, dict(data=dict(at=AT, metrics=dict(views=120, saves=None))))
        self.out(200, dict(data=post))
    def create(self, body):
        s, key = self.server, self.headers.get('Idempotency-Key')
        if s.honour and key in s.keys: return s.keys[key]
        old = s.posts.pop(body.get('draft'), None)
        post = dict(body, id=old['id'] if old else 'p%d' % (len(s.posts) + 1), url='')
        s.posts[post['id']] = s.keys[key] = post
        return post
    def token(self, q):
        s, get = self.server, lambda k: q.get(k, [''])[0]
        if get('grant_type') == 'authorization_code':
            proof = base64.urlsafe_b64encode(hashlib.sha256(get('code_verifier').encode()).digest()).rstrip(b'=').decode()
            good = s.codes.pop(get('code'), None) == proof
        else: good = get('refresh_token') == s.refresh
        if not good: return self.out(400, dict(error='invalid_grant'))
        s.turn += 1; s.access, s.refresh = f'pretend-access-{s.turn}', f'pretend-refresh-{s.turn}'
        self.out(200, dict(access_token=s.access, refresh_token=s.refresh, expires_in=s.lives, token_type='Bearer'))


Decision = namedtuple('Decision', 'ok why grant')


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.root = Path(t.name).resolve()
        self.p = self.root / 'studio-state/demo'; self.p.mkdir(parents=True); (self.root / 'studio-state/other').mkdir()
        s = self.s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Social); s.daemon_threads = True
        s.hits, s.posts, s.keys, s.break_with, s.codes = [], {}, {}, [], {}
        s.honour, s.need_token, s.access, s.refresh, s.turn, s.lives, s.leak = True, False, '', '', 0, 3600, 'pretend-secret-value-77'
        threading.Thread(target=s.serve_forever, kwargs=dict(poll_interval=.02), daemon=True).start()
        self.addCleanup(s.server_close); self.addCleanup(s.shutdown)
        self.base = f'http://127.0.0.1:{s.server_port}'
        self.may, self.asked, self.used, self.slept, self.still = {'read', 'draft', 'schedule', 'status', 'insights', 'cancel', 'login', 'shot'}, [], [], [], True
        stub = SimpleNamespace(allowed=self.allowed, use=self.use, NEVER={'purchase', 'message'},
                               NEEDS=dict(read=1, status=1, insights=1, shot=2, record=2, login=2, draft=3, create=3, schedule=3, cancel=3, publish=3, delete=4))
        for m in (mock.patch.object(meter, 'ROOT', self.root), mock.patch.object(meter, 'STATE', self.root / '.studio-local'),
                  mock.patch.dict(sys.modules, access=stub), mock.patch.object(hub, 'sleep', self.slept.append), mock.patch.object(hub, 'TIMEOUT', 5)):
            m.start(); self.addCleanup(m.stop)
        self.hosts('127.0.0.1'); self.put()
    def allowed(self, project, target, act, *, at=None):
        self.asked.append((project, target, act)); return Decision(act in self.may, '' if act in self.may else 'لا إذن', 'g1')
    def use(self, *a): self.used.append(a); return Decision(self.still, '' if self.still else 'سُحب', 'g1')
    def hosts(self, *h): (self.p / 'access.json').write_text(json.dumps(dict(version=1, project='demo', targets=[dict(id='social', kind='api', hosts=list(h))], grants=[])), encoding='utf-8')
    def put(self, **k):
        row = dict(dict(id='social', service='جدولة تجريبية', kind='api', base=self.base, connector='mock-social', auth=dict(type='none'),
                        can=['accounts', 'draft', 'schedule', 'status', 'insights', 'cancel'], target='social', status='ready', note=''), **k)
        (self.p / 'integrations.json').write_text(json.dumps(dict(version=1, project='demo', services=[row]), ensure_ascii=False), encoding='utf-8')
    def send(self, op, data=None, **k): return hub.call('demo', 'social', op, data, dry=False, **k)
    def refuse(self, code, f, *a, **k):
        with self.assertRaises(hub.Refused) as c: f(*a, **k)
        self.assertEqual(c.exception.code, code, str(c.exception)); return str(c.exception)
    def log(self): return [json.loads(x) for x in (self.p / 'integrations.log.jsonl').read_text(encoding='utf-8').splitlines()]


class Cycle(Base):
    def test_draft_schedule_status_insights_cancel(self):
        self.assertEqual(self.send('accounts')['data']['accounts'][0]['id'], 'demo-page')
        d = self.send('draft', POST)['data']; self.assertEqual((d['id'], d['state']), ('p1', 'draft'))
        w = self.send('schedule', dict(POST, draft='p1', at=AT))['data']; self.assertEqual((w['id'], w['state'], w['at']), ('p1', 'scheduled', AT))
        self.assertEqual(self.send('status', dict(id='p1'))['data']['state'], 'scheduled')
        self.assertEqual(self.send('insights', dict(id='p1'))['data']['metrics'], dict(views=120, saves=None))
        self.assertEqual(self.send('cancel', dict(id='p1'))['data']['state'], 'cancelled')
        self.assertEqual(len(self.s.posts), 1)
        text = (self.p / 'integrations.log.jsonl').read_text(encoding='utf-8'); self.assertNotIn('نصّ', text); self.assertNotIn('demo-page', text)

    def test_dry_is_the_default_and_sends_nothing(self):
        r = hub.call('demo', 'social', 'draft', POST); self.assertTrue(r['dry']); self.assertEqual(r['request']['body'], dict(state='draft', **POST))
        self.assertEqual(self.s.hits, []); self.assertFalse((self.p / 'integrations.log.jsonl').exists())
        self.send('draft', POST); self.assertEqual(self.s.hits[0][2]['Idempotency-Key'], r['key'])

    def test_same_work_twice_is_one_post(self):
        a = self.send('schedule', dict(POST, at=AT)); b = self.send('schedule', dict(at=AT, **POST))
        self.assertTrue(b['replayed']); self.assertEqual(b['data']['id'], a['data']['id']); self.assertEqual((len(self.s.posts), len(self.s.hits)), (1, 1))
        hub.release('demo', 'social', a['key']); self.assertFalse(self.send('schedule', dict(POST, at=AT)).get('replayed'))


class PublicContracts(Base):
    def test_short_links_contract_reads_the_documented_answers(self):
        """وصف كُتب من وثيقة عامة: الطلب كما تصفه، والردّ كما تعرضه. ولا كتابة قبل تجربته بمفتاح حقيقي."""
        self.hosts('links.example.org'); self.put(connector='short-links', base='https://links.example.org', status='testing', can=['links', 'insights', 'campaigns', 'link', 'campaign']); self.may |= {'create'}; seen = []
        def answer(body):
            def go(req, timeout): seen.append((req.get_method(), req.full_url)); return 200, {'Content-Type': 'application/json'}, json.dumps(body).encode()
            return go
        got = self.send('insights', dict(id='7'), transport=answer({'error': 0, 'id': 7, 'details': {'id': 7, 'shorturl': 'https://links.example.org/pot', 'longurl': 'https://example.org/'}, 'data': {'clicks': 31, 'uniqueClicks': 19}}))
        self.assertEqual({k: got['data'][k] if 'data' in got else got[k] for k in ('clicks', 'unique', 'url')}, {'clicks': 31, 'unique': 19, 'url': 'https://links.example.org/pot'})
        self.send('links', dict(limit=2), transport=answer({'error': '0', 'data': {'result': 1, 'urls': [{'id': 7, 'clicks': 31}]}}))
        self.assertEqual(seen, [('GET', 'https://links.example.org/api/url/7'), ('GET', 'https://links.example.org/api/urls?limit=2')])
        with self.assertRaises(hub.Refused): self.send('link', dict(url='https://example.org/'), transport=answer({'error': 0, 'id': 8, 'shorturl': 'x'}))
        self.assertEqual(len(seen), 2)


class Trouble(Base):
    def test_401_is_not_retried_and_nothing_leaks(self):
        self.s.break_with = [(401, {}, 0)]; m = self.refuse('auth', self.send, 'draft', POST)
        self.assertNotIn(self.s.leak, m); self.assertNotIn('internal', m); self.assertNotIn(self.s.leak, json.dumps(self.log())); self.assertEqual(len(self.s.hits), 1)

    def test_429_waits_as_told_then_succeeds_once(self):
        self.s.break_with = [(429, dict(Retry_After='7'), 0)]; r = self.send('draft', POST)
        self.assertEqual((r['tries'], self.slept, len(self.s.posts)), (2, [7], 1)); self.assertEqual(self.s.hits[0][2]['Idempotency-Key'], self.s.hits[1][2]['Idempotency-Key'])

    def test_429_with_a_long_wait_stops_and_says_when(self):
        self.s.break_with = [(429, dict(Retry_After='900'), 0)]; self.assertIn('900', self.refuse('rate', self.send, 'draft', POST)); self.assertEqual(self.slept, [])

    def test_retry_after_as_a_date(self):
        from email.utils import formatdate
        self.assertAlmostEqual(hub.wait_for({'retry-after': formatdate(time.time() + 20, usegmt=True)}, 0), 20, delta=2); self.assertEqual(hub.wait_for({'Retry-After': 'junk'}, 2), 4)

    def test_repeated_500_gives_up_after_the_limit(self):
        self.s.break_with = [(500, {}, 0)] * 9; self.refuse('server', self.send, 'draft', POST)
        self.assertEqual((len(self.s.hits), self.slept), (hub.TRIES, [1, 2, 4])); self.assertEqual([x['result'] for x in self.log()], ['sending', 'unknown'])
        self.s.break_with = []; self.assertTrue(self.send('draft', POST)['ok']); self.assertEqual(len(self.s.posts), 1)

    def test_lost_answer_does_not_make_a_second_post(self):
        self.s.break_with = [('done-then-500', {}, 0)]; r = self.send('draft', POST); self.assertEqual((r['tries'], len(self.s.posts)), (2, 1))
        self.s.honour = False; self.s.break_with = [('done-then-500', {}, 0)]; self.send('draft', dict(POST, text='آخر')); self.assertEqual(len(self.s.posts), 3)   # خدمة لا تحترم المفتاح تكرّر: لهذا idempotent يُكتب بعد التجربة

    def test_timeout_on_unrepeatable_op_is_sent_once_and_blocks_until_checked(self):
        self.send('draft', POST); self.s.hits.clear(); self.s.break_with = [(0, {}, .5)]
        with mock.patch.object(hub, 'TIMEOUT', .15): m = self.refuse('timeout', self.send, 'cancel', dict(id='p1'))
        self.assertIn('لا نعرف', m); self.assertEqual((len(self.s.hits), self.slept), (1, []))
        self.assertIn('release', self.refuse('unknown', self.send, 'cancel', dict(id='p1'))); self.assertEqual(len(self.s.hits), 1)
        hub.release('demo', 'social', self.log()[-1]['key']); self.assertTrue(self.send('cancel', dict(id='p1'))['ok'])

    def test_timeout_on_repeatable_op_recovers(self):
        self.s.break_with = [(0, {}, .5)]
        with mock.patch.object(hub, 'TIMEOUT', .15): r = self.send('draft', POST)
        time.sleep(.45); self.assertEqual((r['tries'], len(self.s.posts)), (2, 1))

    def test_closed_port_is_a_clean_failure_not_unknown(self):
        self.s.shutdown(); self.s.server_close(); self.refuse('offline', self.send, 'cancel', dict(id='p1')); self.assertEqual(self.log()[-1]['result'], 'failed')

    def test_redirect_is_never_followed(self):
        self.s.break_with = [(302, dict(Location=self.base + '/v1/accounts'), 0)]; self.refuse('rejected', self.send, 'accounts'); self.assertEqual(len(self.s.hits), 1)

    def test_crash_in_the_middle_leaves_a_trace(self):
        self.send('draft', POST)
        with self.assertRaises(KeyboardInterrupt): self.send('cancel', dict(id='p1'), transport=mock.Mock(side_effect=KeyboardInterrupt))
        self.assertEqual(self.log()[-1]['result'], 'sending'); self.refuse('unknown', self.send, 'cancel', dict(id='p1'))

    def test_damaged_log_stops_writes(self):
        self.send('draft', POST); f = self.p / 'integrations.log.jsonl'; f.write_text(f.read_text(encoding='utf-8') + '{oops\n', encoding='utf-8'); self.refuse('log', self.send, 'draft', dict(POST, text='غيره'))


class Doors(Base):
    def test_permission_comes_first(self):
        self.may = {'read'}; self.hosts('example.org'); self.refuse('access', self.send, 'schedule', dict(POST, at=AT)); self.refuse('access', hub.call, 'demo', 'social', 'draft', POST)
        self.assertEqual(self.asked[0], ('demo', 'social', 'schedule')); self.assertEqual(self.s.hits, [])

    def test_permission_withdrawn_at_the_last_moment(self):
        self.still = False; self.refuse('access', self.send, 'draft', POST); self.assertEqual(self.s.hits, []); self.assertFalse((self.p / 'integrations.log.jsonl').exists())

    def test_no_access_module_means_no(self):
        with mock.patch.dict(sys.modules, access=None): self.refuse('access', hub.call, 'demo', 'social', 'accounts')

    def test_host_must_be_in_the_register(self):
        self.hosts('example.org'); self.refuse('host', self.send, 'accounts'); (self.p / 'access.json').unlink(); self.refuse('host', self.send, 'accounts'); self.assertEqual(self.s.hits, [])

    def test_addresses(self):
        for u in ('http://api.example.org', 'https://a@api.example.org', 'https://127.0.0.1', 'https://169.254.169.254', 'https://localhost', 'https://api.example.org:8443', 'https://api.example.org/?token=x', 'https://api.example.org\\@evil.example', 'file:///etc/passwd', 'https://[bad'):
            self.assertEqual(hub.hostname(u), '', u)
        self.assertEqual(hub.hostname('https://api.example.org/v1'), 'api.example.org')
        self.assertEqual(hub.hostname('https://api.example.org', True), '')            # واجهة التجربة لا تخرج إلى الشبكة

    def test_planned_paused_and_testing(self):
        self.put(status='planned'); self.assertTrue(hub.call('demo', 'social', 'draft', POST)['dry']); self.refuse('status', self.send, 'accounts')
        self.put(status='paused'); self.refuse('status', hub.call, 'demo', 'social', 'accounts')
        self.put(status='testing'); self.send('accounts'); self.send('draft', POST); self.refuse('status', self.send, 'schedule', dict(POST, at=AT)); self.assertEqual([x['state'] for x in self.s.posts.values()], ['draft'])

    def test_bad_data_never_leaves(self):
        for op, d in (('draft', dict(text='x')), ('draft', dict(POST, extra=1)), ('schedule', dict(POST, at='2099-01-05')), ('schedule', dict(POST, at='2020-01-05T10:00:00+03:00')), ('status', dict(id='..')), ('status', {}),
                      ('draft', dict(POST, text='Bear' + 'er ' + 'x' * 20))): self.refuse('data', self.send, op, d)
        self.assertEqual(self.s.hits, []); self.assertIn('/v1/posts/a%2F..%2Fb', hub.call('demo', 'social', 'status', dict(id='a/../b'))['request']['url'])

    def test_ops_kinds_and_projects(self):
        self.refuse('op', self.send, 'publish'); self.put(can=['draft']); self.refuse('op', self.send, 'accounts')
        self.put(kind='mcp'); self.refuse('manager', self.send, 'draft', POST); self.put(kind='webhook'); self.refuse('service', self.send, 'draft', POST)
        self.put(auth=dict(type='session')); self.refuse('auth', self.send, 'draft', POST)
        for bad in ('../demo', 'Demo', 'none-such'): self.refuse('project', hub.call, bad, 'social', 'accounts')
        shutil.copy(self.p / 'integrations.json', self.root / 'studio-state/other/integrations.json'); self.refuse('project', hub.call, 'other', 'social', 'accounts')

    def test_browser_op_points_to_a_journey_file(self):
        self.put(kind='browser', connector='browser-journey', base='', can=['shots'], auth=dict(type='session'))
        self.refuse('data', hub.call, 'demo', 'social', 'shots', dict(journey='../x')); self.refuse('data', hub.call, 'demo', 'social', 'shots', dict(journey='home'))
        (self.p / 'journeys').mkdir(); (self.p / 'journeys/home.json').write_text('{}'); r = hub.call('demo', 'social', 'shots', dict(journey='home')); self.assertTrue(r['browser'] and r['tool'] == 'tools/capture.py')

    def test_one_time_approval_is_spent_before_sending(self):
        c = json.loads((hub.CONNECTORS / 'mock-social.json').read_text(encoding='utf-8')); c['ops'] = dict(remove=dict(action='delete', method='POST', path='/v1/posts/{id}/cancel', returns=dict(id='data.id')))
        d = self.root / 'connectors'; d.mkdir(); (d / 'mock-social.json').write_text(json.dumps(c)); self.may.add('delete'); self.put(can=['remove'])
        with mock.patch.object(hub, 'CONNECTORS', d): self.refuse('rejected', self.send, 'remove', dict(id='p9'))
        self.assertEqual(self.used, [('demo', 'social', 'delete')])


class RealAccess(Base):
    """البوابة الحقيقية مكان البديل: الاتفاق بين الملفين هو المفحوص هنا."""
    def setUp(self):
        super().setUp(); sys.modules.pop('access', None)
        try: import access
        except ImportError: self.skipTest('access.py غير موجود')
        self.a = access
    def grants(self, *rows, kind='api', login='env'):
        g = [dict(id=f'g{i}', target='social', level=lv, actions=list(acts), words='كلام تجربة من المالك', at='2020-01-01T00:00:00+03:00' if lv < 4 else self.now(-1), until='2099-01-01T00:00:00+03:00' if lv < 4 else self.now(2)) for i, (lv, acts) in enumerate(rows, 1)]
        (self.p / 'access.json').write_text(json.dumps(dict(version=1, project='demo', targets=[dict(id='social', kind=kind, name='x', url='', hosts=['127.0.0.1'], login=dict(method=login), status='open')], grants=g)), encoding='utf-8')
    def now(self, hours): return (hub.board.now() + hub.dt.timedelta(hours=hours)).isoformat()
    def test_level_by_level(self):
        self.grants(); self.refuse('access', self.send, 'accounts'); self.assertEqual(self.s.hits, [])
        self.grants((1, ())); self.send('accounts'); self.refuse('access', self.send, 'draft', POST)
        self.grants((1, ()), (3, ('draft',))); self.send('draft', POST); self.refuse('access', self.send, 'schedule', dict(POST, at=AT)); self.assertEqual(self.log()[-1]['grant'], 'g2')
    def test_level_four_works_once(self):
        c = json.loads((hub.CONNECTORS / 'mock-social.json').read_text(encoding='utf-8')); c['ops'] = dict(remove=dict(action='delete', method='POST', path='/v1/posts/{id}/cancel', returns=dict(id='data.id')))
        d = self.root / 'connectors'; d.mkdir(); (d / 'mock-social.json').write_text(json.dumps(c)); self.put(can=['remove']); self.grants((4, ('delete',))); self.s.posts.update(p1=dict(id='p1'), p2=dict(id='p2'))
        with mock.patch.object(hub, 'CONNECTORS', d): self.assertTrue(self.send('remove', dict(id='p1'))['ok']); self.refuse('access', self.send, 'remove', dict(id='p2'))
        self.assertEqual(len(self.s.hits), 1)
    def test_keyed_service_does_not_ride_on_a_public_site(self):
        self.grants(kind='site', login='none'); self.assertTrue(self.send('accounts')['ok']); self.put(auth=dict(type='network-secret', host='127.0.0.1', header='Authorization', saved=True)); self.refuse('access', self.send, 'accounts')


class Register(Base):
    def test_connector_that_hides_a_write_behind_a_read_is_refused(self):
        good = dict(name='x', verified=False, ops=dict(a=dict(action='read', method='GET', path='/a')))
        self.assertEqual(hub.connector_problems('x', good), [])
        for op in (dict(action='read', method='POST', path='/a'), dict(action='purchase', method='POST', path='/a'), dict(action='invent', method='GET', path='/a'), dict(action='read', method='GET', path='//evil.example/a'), dict(action='read', method='GET', path='/a?x=1')):
            self.assertTrue(hub.connector_problems('x', dict(good, ops=dict(a=op))), op)

    def test_no_key_enters_the_register_and_unverified_is_not_ready(self):
        row = hub.registry('demo')['services'][0]
        self.refuse('service', hub.save, 'demo', dict(row, note='api_' + 'key: ' + 'z' * 20))
        with mock.patch.dict(os.environ, DEMO_SERVICE_TOKEN='pretend-value-5512'): self.refuse('service', hub.save, 'demo', dict(row, note='pretend-value-5512'))
        self.refuse('connector', hub.save, 'demo', dict(row, connector='browser-journey', base='', kind='browser', can=['shots']))
        hub.save('demo', dict(row, note='سليم')); self.assertEqual(len(hub.registry('demo')['services']), 1); self.assertEqual(hub.check(), [])
        self.put(can=['fly']); self.assertTrue(any('fly' in b for b in hub.check()))

    def test_board_shows_no_address(self):
        self.send('draft', POST); d = hub.board_data(); self.assertEqual((d[0]['last']['op'], d[0]['last']['result'], d[0]['statusText']), ('draft', 'done', 'جاهزة')); self.assertNotIn('127.0.0.1', json.dumps(d))


class OAuth(Base):
    BACK = 'https://studio.example.org/back'
    def setUp(self):
        super().setUp(); self.s.need_token = True; self.link()
        if shutil.which('age') and Path('/dev/shm').is_dir():
            from tools import vault
            t = tempfile.TemporaryDirectory(dir='/dev/shm'); self.addCleanup(t.cleanup)
            for m in (mock.patch.object(vault, 'MEMORY', Path(t.name) / 'keys'), mock.patch.dict(os.environ, STUDIO_VAULT_KEY='')): m.start(); self.addCleanup(m.stop)
        else:
            box = {}; fake = SimpleNamespace(save=lambda p, t, s, hours=12: box.__setitem__((p, t), s), load=lambda p, t: box.get((p, t)), drop=lambda p, t: box.pop((p, t), None))
            m = mock.patch.object(hub, 'vault', lambda: fake); m.start(); self.addCleanup(m.stop)
    def link(self, **k): self.put(kind='oauth', auth=dict(type='oauth2', authorize=self.base + '/authorize', token=self.base + '/token', clientId='demo-studio', scopes=['posts'], redirect=self.BACK), **k)
    def approve(self, state=None):
        q = {k: v[0] for k, v in parse.parse_qs(parse.urlsplit(hub.oauth_start('demo', 'social')['url']).query).items()}
        self.assertEqual(q['code_challenge_method'], 'S256'); self.s.codes['c1'] = q['code_challenge']
        return self.BACK + '?' + parse.urlencode(dict(code='c1', state=state or q['state']))
    def test_connect_use_expire_refresh_and_no_token_on_disk(self):
        self.refuse('auth', self.send, 'accounts'); back = self.approve(); self.assertTrue(hub.oauth_finish('demo', 'social', back)['connected']); self.refuse('state', hub.oauth_finish, 'demo', 'social', back)
        self.assertTrue(self.send('accounts')['ok']); self.s.access = 'pretend-other'                      # الخدمة أبطلت الرمز قبل موعده
        r = self.send('draft', POST); self.assertEqual((r['tries'], self.s.turn, len(self.s.posts)), (2, 2, 1))
        with mock.patch.object(hub.time, 'time', return_value=time.time() + 3590): self.send('accounts')
        self.assertEqual(self.s.turn, 3)
        for f in self.root.rglob('*'):
            if f.is_file(): self.assertNotIn(b'pretend-', f.read_bytes(), f)
        self.assertNotIn('pretend-', json.dumps(hub.call('demo', 'social', 'draft', dict(POST, text='ثان')), ensure_ascii=False))
    def test_wrong_state_wrong_verifier_and_denial(self):
        self.refuse('state', hub.oauth_finish, 'demo', 'social', self.approve('forged')); self.refuse('state', hub.oauth_finish, 'demo', 'social', self.BACK + '?code=c1&state=forged')
        back = self.approve(); self.s.codes['c1'] = 'another'; self.refuse('auth', hub.oauth_finish, 'demo', 'social', back)
        back = self.approve(); self.refuse('state', hub.oauth_finish, 'demo', 'social', back.replace('studio.example.org', 'evil.example.org'))
        back = self.approve(); self.refuse('auth', hub.oauth_finish, 'demo', 'social', back.replace('code=c1', 'error=access_denied')); self.refuse('auth', self.send, 'accounts')
    def test_dead_refresh_asks_to_reconnect(self):
        hub.oauth_finish('demo', 'social', self.approve()); self.s.access = self.s.refresh = 'pretend-gone'; m = self.refuse('auth', self.send, 'draft', POST); self.assertIn('من جديد', m); self.assertEqual(self.s.posts, {})
        self.assertEqual(self.log()[-1]['result'], 'failed')
    def test_needs_permission_and_opened_service(self):
        self.may.discard('login'); self.refuse('access', hub.oauth_start, 'demo', 'social'); self.link(status='planned'); self.refuse('status', hub.oauth_start, 'demo', 'social')


class Webhook(unittest.TestCase):
    BODY = json.dumps(dict(type='post.published', id='p1')).encode()
    def headers(self, at=None, ident='evt_1', body=None, secret=HOOK):
        at = str(int(at or time.time())); return {'Webhook-Id': ident, 'Webhook-Timestamp': at, 'Webhook-Signature': hub.sign(secret, ident, at, body or self.BODY)}
    def test_good_then_replayed(self):
        seen, h = set(), self.headers(); r = hub.verify_webhook(self.BODY, h, HOOK, seen=seen); self.assertEqual((r['ok'], r['event']['id'], r['replay']), (True, 'p1', 'checked'))
        self.assertFalse(hub.verify_webhook(self.BODY, h, HOOK, seen=seen)['ok']); self.assertEqual(hub.verify_webhook(self.BODY, h, HOOK)['replay'], 'unchecked')
    def test_forged_changed_old_future_missing(self):
        seen = set(); bad = lambda b, h, s=HOOK: self.assertFalse(hub.verify_webhook(b, h, s, seen=seen)['ok'])
        bad(self.BODY, self.headers(secret=b'someone-else-0123456789')); bad(self.BODY + b' ', self.headers()); bad(self.BODY, self.headers(time.time() - 301)); bad(self.BODY, self.headers(time.time() + 400))
        bad(self.BODY, dict(self.headers(), **{'Webhook-Timestamp': str(int(time.time()) + 5)})); bad(self.BODY, dict(self.headers(), **{'Webhook-Id': 'evt_2'})); bad(self.BODY, {}); bad(self.BODY, dict(self.headers(), **{'Webhook-Signature': 'v1,é'}))
        bad(self.BODY, self.headers(secret=b''), b''); bad(b'not json', self.headers(body=b'not json', ident='evt_9')); self.assertNotIn('evt_1', seen)       # المزوّر لا يحرق رقم الإشعار الحقيقي
    def test_rotated_secret_list(self):
        h = self.headers(); h['Webhook-Signature'] = 'v1,AAAA ' + h['Webhook-Signature']; self.assertTrue(hub.verify_webhook(self.BODY, h, HOOK)['ok'])


if __name__ == '__main__': unittest.main()
