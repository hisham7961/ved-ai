import io, json, sys, tempfile, threading, unittest
from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit
from tools import capture, explore, meter
import studio

NUM = '0933 ' + '123 456'                       # رقم مختلق يُركَّب هنا
HEAD = '<!doctype html><html lang="{lang}" dir="{dir}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title></head><body style="margin:0;font:16px sans-serif">{body}</body></html>'
NAV = '<nav><a href="/">الرئيسية</a> <a href="/contact">تواصل</a> <a href="/about">من نحن</a> <a href="/gone">قديم</a></nav>'
WORDS = 'نص عربي واضح يكفي لمعرفة لغة الصفحة من كلامها نفسه وليس من وسمها المكتوب في رأسها، وهذا سطر ثان يزيده طولاً قليلاً.'


class Site(BaseHTTPRequestHandler):
    hits, about, slow = [], 'النسخة الأولى', False
    def log_message(self, *a): pass
    def answer(self, code, body, kind='text/html; charset=utf-8', **head):
        raw = body.encode() if isinstance(body, str) else body
        self.send_response(code); self.send_header('Content-Type', kind); self.send_header('Content-Length', str(len(raw)))
        for k, v in head.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(raw)
    def page(self, title, body, lang='ar', dir='rtl', code=200): self.answer(code, HEAD.format(title=title, body=body, lang=lang, dir=dir))
    def do_POST(self): Site.hits.append(('POST', self.path)); self.answer(200, 'ok')
    def do_GET(self):
        p = urlsplit(self.path).path; Site.hits.append(('GET', p))
        if p == '/robots.txt': return self.answer(200, 'User-agent: *\nDisallow: /hidden\n', 'text/plain')
        if p == '/sitemap.xml': return self.answer(200, f'<urlset><url><loc>http://{self.headers["Host"]}/quiet</loc></url><url><loc>http://{self.headers["Host"]}/AbC12</loc></url></urlset>', 'application/xml')
        if p == '/': return self.page('الرئيسية', NAV + f'''<h1>أهلاً</h1><p>{WORDS} هاتف {NUM} وبريد someone@mail.example.org</p><div class="reviewer">فلان الفلاني</div><a href="tel:{NUM}">اتصل</a>
            <a href="/p/1">م١</a><a href="/p/2">م٢</a><a href="/p/3">م٣</a><a href="/p/4">م٤</a><a href="/p/5">م٥</a><a href="/logout">خروج</a><a href="/hidden">سر</a><a href="/x?token=abcdefghijkl">ر</a>
            <a href="/en">English</a><a href="https://play.google.com/store/apps/details?id=org.example.app&hl=ar">متجر</a><a href="https://www.instagram.com/example/">إ</a><button>ابدأ</button>
            <script>fetch('/track',{{method:'POST',body:'x'}}).catch(()=>{{}});navigator.sendBeacon('/beacon','x');try{{new WebSocket('ws://'+location.host+'/ws')}}catch(e){{}}</script>''')
        if p == '/contact': return self.page('تواصل', NAV + f'''<h1>راسلنا</h1><p>{WORDS}</p><form method="post" action="/send"><label for="m">بريدك</label><input id="m" name="email" type="email" required><textarea name="t" placeholder="رسالتك"></textarea><button>إرسال</button></form>
            <button id="js" onclick="fetch('/send',{{method:'POST'}}).catch(()=>{{document.title='مُنع'}})">جرّب</button><input type="password" id="hiddenpass" style="display:none">''')
        if p == '/about': return self.page('', NAV + f'<p>{Site.about}. lorem ipsum. {WORDS}</p><div style="width:620px;white-space:nowrap">{"سطر طويل يخرج " * 9}</div><img src="/no.png" width="80" height="80"><script>throw new Error("عطل مقصود")</script>')
        if p == '/en': return self.page('Home', '<h1>Welcome</h1><p>Plain English words that are long enough to tell the language of this page without its tag.</p>', 'en', 'ltr')
        if p == '/wide': return self.page('عريضة', '<h1>عريضة</h1><div style="width:560px;height:50px"></div><div style="position:absolute;right:0;top:0;width:40px;height:40px;background:#f00"></div>')
        if p == '/leave': return self.page('مغادرة', f'''<h1>مغادرة</h1><p>{WORDS}</p><a id="go" href="/quiet" ping="/ping">اذهب</a><script>addEventListener('pagehide',()=>{{navigator.sendBeacon('/hide-beacon','x');fetch('/hide-alive',{{method:'POST',body:'x',keepalive:true}});fetch(new Request('/hide-req',{{method:'POST',body:'x',keepalive:true}}))}})</script>''')
        if p == '/split': return self.page('مقسّم', f'''<h1>رقم</h1><p>{WORDS}</p><p id="s"><span>+966</span> <span>50</span> <span>123</span> <span>4567</span></p><div id="h"></div><iframe srcdoc="<p id=f>0507654321</p>"></iframe><script>document.getElementById('h').attachShadow({{mode:'open'}}).innerHTML='<b>0509998887</b>'</script>''')
        if p == '/inner': return self.page('داخلي', f'<h1>داخلي</h1><p>{WORDS}</p><iframe src="http://127.0.0.2:{self.server.server_port}/secret"></iframe>')
        if p == '/banner': return self.page('شريط', f'<h1>شريط</h1><p>{WORDS}</p>' + (f'<div style="position:fixed;bottom:0">We use cookies <button>Got it</button></div>' if Site.slow == 'banner' else '<div><i></i></div>'))
        if p == '/away': return self.answer(302, '', Location=f'http://localhost:{self.server.server_port}/quiet')
        if p == '/login': return self.page('دخول', '<h1>دخول</h1><form method="post"><input name="u"><input type="password" name="p"><button>دخول</button></form>')
        if p == '/members': return self.answer(302, '', Location='/login')
        if p.startswith('/p/') or p in ('/quiet', '/hidden', '/AbC12'): return self.page('صفحة ' + p, f'<h1>{p}</h1><p>{WORDS}</p><div style="height:1800px"></div><p id="end">آخر الصفحة</p>')
        return self.page('مفقودة', '<h1>404</h1>', code=404)


class Local(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), Site); threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}'; cls.addClassCleanup(cls.server.server_close); cls.addClassCleanup(cls.server.shutdown)
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.dir = Path(t.name); Site.hits = []
        c = patch.object(explore, 'CALM', 40); c.start(); self.addCleanup(c.stop)
    def walk(self, **k): return explore.crawl(self.base + '/', ['127.0.0.1'], delay=0, log=lambda *_: 0, **k)
    def go(self, steps, start='/', **k): return capture.journey({'url': self.base + start, 'steps': steps}, self.dir, ['127.0.0.1'], log=lambda *_: 0, **k)


class Crawl(Local):
    def test_map(self):
        m = self.walk(shots=self.dir / 'shots', pages=14); by = {urlsplit(p['url']).path: p for p in m['pages']}; raw = json.dumps(m, ensure_ascii=False)
        self.assertEqual([p['url'] for p in m['pages']][0], self.base + '/')
        self.assertNotIn('123 456', raw); self.assertNotIn('someone@', raw); self.assertNotIn('فلان', raw); self.assertIn('[هاتف]', by['/']['text']); self.assertIn('[اسم]', by['/']['text'])
        self.assertEqual({r for r, _ in Site.hits}, {'GET'}, 'وصل الخادم طلب غير القراءة')
        self.assertEqual({b['method'] for b in m['blocked']}, {'POST', 'WS'}); self.assertEqual({b['host'] for b in m['blocked']}, {'127.0.0.1'})
        seen = {p for _, p in Site.hits}
        for no in ('/logout', '/hidden', '/x', '/AbC12'): self.assertNotIn(no, seen)
        self.assertEqual(len([p for p in by if p.startswith('/p/')]), 3)
        self.assertTrue(any('عيّنة 3 من 5' in s['why'] for s in m['skipped']))
        self.assertIn('/quiet', by); self.assertEqual(by['/en']['via'], 'en'); self.assertEqual(by['/en']['dir'], 'ltr')
        self.assertEqual(by['/gone']['status'], 404); self.assertTrue(any('رابط مكسور (404)' in i and '/gone' in i for i in m['issues']))
        about = ' | '.join(by['/about']['issues'])
        for want in ('بلا عنوان للصفحة', 'بلا عنوان رئيسي', 'أعرض من الشاشة', 'يخرج عن عرض الشاشة', 'صورة لا تظهر: /no.png', 'عطل مقصود', 'بيانات تجربة'): self.assertIn(want, about)
        self.assertEqual(by['/quiet']['issues'], [])
        form = by['/contact']['forms'][0]; self.assertEqual((form['purpose'], form['fields'][0]), ('تواصل', {'label': 'بريدك', 'type': 'email', 'required': True}))
        self.assertEqual(m['stores'], [{'store': 'play', 'url': 'https://play.google.com/store/apps/details?id=org.example.app'}]); self.assertEqual(m['social'][0]['platform'], 'instagram')
        from PIL import Image
        for p in m['pages']:
            with Image.open(self.dir / 'shots' / p['shot']) as i: self.assertEqual(i.format, 'JPEG'); self.assertGreaterEqual(i.width, 585)

    def test_change(self):
        go = lambda: explore.crawl(self.base + '/about', ['127.0.0.1'], pages=1, delay=0, log=lambda *_: 0)
        old = go(); Site.about = 'النسخة الثانية'; self.addCleanup(setattr, Site, 'about', 'النسخة الأولى'); d = explore.compare(old, go())
        self.assertEqual((d['added'], d['removed'], [c['url'] for c in d['changed']], d['changed'][0]['what'], d['same']), ([], [], [self.base + '/about'], ['text'], 0))
        self.assertIn('الأولى', d['changed'][0]['before']['text']); self.assertIn('الثانية', d['changed'][0]['after']['text'])
        self.assertEqual(explore.compare(old, old), {'added': [], 'removed': [], 'changed': [], 'same': 1})

    def test_a_cookie_bar_is_not_a_change(self):
        go = lambda: explore.crawl(self.base + '/banner', ['127.0.0.1'], pages=1, delay=0, log=lambda *_: 0)
        self.addCleanup(setattr, Site, 'slow', False); Site.slow = 'banner'; old = go(); Site.slow = False; d = explore.compare(old, go())
        self.assertEqual((d['changed'], d['same'], d['look']), ([], 1, [self.base + '/banner']))

    def test_refusals(self):
        for start, hosts in (('http://example.org/', ['example.org']), ('https://example.org.evil.test/', ['example.org']), ('https://u:p@example.org/', ['example.org']), ('https://example.org/', ['*'])):
            with self.assertRaises(ValueError): explore.crawl(start, hosts)


class Pure(unittest.TestCase):
    def test_mask(self):
        for s in (NUM, '+963 11 ' + '222 3333', '٠٩٣٣' + '١٢٣٤٥٦', '(011) 222-' + '3333', '2222 ' + '3333', 'a@b.example.org'): self.assertRegex(explore.mask('قبل ' + s + ' بعد'), r'^قبل \[(هاتف|بريد)\] بعد$')
        for s in ('2026-12-23', '2020-2026', '23/12/2026', 'السعر 1,250,000', 'v2.0.0', '12 500', '3.14159265'): self.assertEqual(explore.mask(s), s)
    def test_links(self):
        self.assertEqual(explore.show('tel:0999', 'https://example.org/'), 'tel:[هاتف]'); self.assertEqual(explore.show('https://wa.me/' + '9' * 11, 'https://example.org/'), 'https://wa.me/[هاتف]')
        self.assertEqual(explore.tidy('https://Example.org/a?utm_source=x&id=2&plan=' + 'k' * 60 + '#z'), 'https://example.org/a?id=2')
        self.assertEqual([explore.pattern('https://example.org' + p) for p in ('/about', '/shop/red', '/en/shop/red', '/item?id=4')], ['/about', '/shop/*', '/en/shop/*', '/item?id'])
        self.assertEqual([explore.tongue('https://example.org' + p) for p in ('/en/a', '/change-languages/ar', '/entry', '/a?lang=en')], ['en', 'ar', '', 'en'])
    def test_limit_is_not_removal(self):
        page = lambda u: dict(url='https://example.org' + u, title='', status=200, actions=[], forms=[], text='', words=0, hash=dict(text='', shape=''))
        old = dict(pages=[page('/'), page('/a'), page('/shop/x'), page('/late')], skipped=[]); new = dict(pages=[page('/'), page('/b')], skipped=[{'url': '/shop/*', 'why': ''}, {'url': '/late', 'why': ''}])
        d = explore.compare(old, new); self.assertEqual((d['added'], d['removed'], d['same']), (['https://example.org/b'], ['https://example.org/a'], 1))


class Journey(Local):
    def test_walk_and_film(self):
        r = self.go([{'see': 'h1'}, {'shot': 'home'}, {'goto': '/p/1'}, {'scroll': 'bottom'}, {'see': '#end'}, {'shot': 'end'}, {'back': True}, {'expect': {'path': '/'}}], record=True)
        self.assertTrue(r['ok'], r); v = r['video']; self.assertEqual((v['width'], v['height'], v['codec'], v['fps']), (1080, 1920, 'h264', 60)); self.assertGreater(v['painted'], 3)
        self.assertAlmostEqual(v['frames'] / 60, v['seconds'], delta=.05); self.assertGreaterEqual(v['seconds'], r['steps'][-1]['at'])
        from PIL import Image
        with Image.open(self.dir / 'end.png') as i: self.assertEqual(i.size, (1080, 1920))
        self.assertTrue(all(0 <= x <= 1 for x in r['steps'][0]['point']))
    def test_arabic_page_starts_from_the_right(self):
        """صفحة عربية أعرض من الشاشة: الصورة تبدأ من يمينها، حيث أول الكلام."""
        from PIL import Image
        self.assertTrue(self.go([{'shot': 'wide'}], '/wide')['ok'])
        with Image.open(self.dir / 'wide.png') as i: self.assertEqual((i.size, i.convert('RGB').getpixel((1060, 20))), ((1080, 1920), (255, 0, 0)))
    def test_film_fails_loudly(self):
        (self.dir / 'journey.mp4').write_bytes(b'x'); r = self.go([{'hold': 400}, {'shot': 'a'}], record=True)
        self.assertFalse(r['ok']); self.assertIsNone(r['video']); self.assertIn('تعذّر تحويل التسجيل', r['stopped'])
    def test_fill_never_sends(self):
        r = self.go([{'fill': {'on': '[name=email]', 'value': 'demo@example.org'}}, {'shot': 'filled'}, {'click': '#js'}, {'click': 'text=إرسال'}, {'shot': 'never'}], '/contact')
        self.assertEqual([s['ok'] for s in r['steps']], [True, True, True, False, None]); self.assertIn('يرسل نموذجاً', r['stopped']); self.assertTrue((self.dir / 'fail-04.png').exists()); self.assertFalse((self.dir / 'never.png').exists())
        self.assertIn({'method': 'POST', 'host': '127.0.0.1'}, r['blocked']); self.assertNotIn('POST', {m for m, _ in Site.hits})
    def test_leaving_a_page_sends_nothing(self):
        r = self.go([{'click': '#go'}, {'expect': {'path': '/quiet'}}, {'goto': '/leave'}, {'goto': '/quiet'}], start='/leave'); self.assertTrue(r['ok'], r)
        self.assertEqual([h for h in Site.hits if h[0] != 'GET'], [])

    def test_a_start_that_leaves_the_site_is_never_shot(self):
        r = self.go([{'shot': 'home'}], start='/away'); self.assertFalse(r['ok']); self.assertIn('خارج الموقع', r['stopped']); self.assertEqual(list(self.dir.glob('*.png')), [])

    def test_no_frame_into_this_machine(self):
        self.go([{'see': 'h1'}], start='/inner'); self.assertNotIn(('GET', '/secret'), Site.hits)

    def test_numbers_in_pieces_frames_and_shadow(self):
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            b = explore.launch(pw); page = b.new_page(); page.goto(self.base + '/split')
            for f in page.frames: f.evaluate(explore.HIDE_JS, [explore.PHONE, explore.MAIL, explore.WHO])
            self.assertEqual(page.locator('#s').inner_text(), '[هاتف]'); self.assertEqual(page.evaluate("document.getElementById('h').shadowRoot.textContent"), '[هاتف]')
            self.assertEqual(page.frames[1].locator('#f').inner_text(), '[هاتف]'); self.assertIn(WORDS[:30], page.inner_text('body')); b.close()

    def test_wall(self):
        r = self.go([{'see': 'h1'}, {'goto': '/members'}, {'shot': 'inside'}])
        self.assertEqual(r['stopped'], 'يحتاج المالك: شاشة دخول'); self.assertFalse(list(self.dir.glob('*.png')))
    def test_failures_say_why(self):
        r = self.go([{'expect': {'path': '/'}}, {'goto': '/gone'}, {'shot': 'x'}]); self.assertIn('الخطوة 2: ردّ 404', r['stopped']); self.assertEqual(r['steps'][2]['why'], 'لم تُنفَّذ')
        with patch.object(capture, 'WAIT', 300): self.assertIn('لم يظهر العنصر', self.go([{'see': '#nothing'}])['stopped'])


class Plan(unittest.TestCase):
    def test_example(self):
        plan = json.loads((meter.ROOT / 'examples/journey.json').read_text(encoding='utf-8'))
        self.assertEqual(capture.safe_journey(plan, ['example.org']), ('https://example.org/', ['click', 'fill', 'open', 'shot']))
    def test_rejected(self):
        bad = [{'goto': 'https://other.test/'}, {'goto': '//other.test'}, {'goto': '/cart/add/3'}, {'goto': '/a?token=abcdefghijkl'}, {'press': 'F12'}, {'back': 1}, {'hold': 5}, {'scroll': 0}, {'eval': 'x'}, {'shot': '../x'}, {'expect': {}},
               {'fill': {'on': '#a', 'value': 'real@' + 'mail.com'}}, {'fill': {'on': '#a', 'value': NUM}}, {'fill': {'on': '#a', 'value': 'api_key=' + 'abcd' * 5}}, {'fill': '#a'}]
        for step in bad:
            with self.assertRaises(ValueError, msg=step) as e: capture.safe_journey({'url': 'https://example.org/', 'steps': [step]}, ['example.org'])
            self.assertIn('الخطوة 1', str(e.exception))
        with self.assertRaises(ValueError): capture.safe_journey({'url': 'https://other.test/', 'steps': [{'hold': 500}]}, ['example.org'])
        with self.assertRaises(ValueError): capture.safe_journey({'url': 'https://example.org/', 'steps': [{'shot': 'a'}, {'shot': 'a'}]}, ['example.org'])


class Command(Local):
    """الأمر كاملاً مع access.py الحقيقي على مشروع مؤقت."""
    def setUp(self):
        super().setUp(); import board
        for p in (patch.object(meter, 'STATE', self.dir / 'local'), patch.object(board, 'state', lambda: self.dir / 'state')): p.start(); self.addCleanup(p.stop)
        studio.new('demo', 'reel-01'); self.plan = self.dir / 'plan.json'; self.target('none')
        self.plan.write_text(json.dumps({'url': self.base + '/', 'steps': [{'see': 'h1'}, {'shot': 'home'}]}), encoding='utf-8')
    def target(self, method):
        f = self.dir / 'state/demo/access.json'; f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(dict(version=1, project='demo', targets=[dict(id='site', kind='site', name='الموقع', url=self.base + '/', package='', hosts=['127.0.0.1'], belongs='اختبار', login=dict(method=method, twoFactor=None), status='open', added='2026-12-23', notes='')], grants=[])), encoding='utf-8')
    def run_it(self, *more):
        with patch.object(sys, 'argv', ['capture.py', 'demo', 'reel-01', 'journey', str(self.plan), '--target', 'site', *more]), redirect_stdout(io.StringIO()): capture.main()
        return sorted((studio.project_dir('demo') / 'videos/reel-01/raw').iterdir())
    def test_command(self):
        folder = self.run_it()[0]; r = json.loads((folder / 'capture.json').read_text(encoding='utf-8'))
        self.assertEqual((r['ok'], r['target'], r['verified'], [f['file'] for f in r['files']]), (True, 'site', False, ['home.png']))
        log = (self.dir / 'state/demo/access.log.jsonl').read_text(encoding='utf-8'); self.assertIn('"shot"', log)
    def test_no_grant_no_browser(self):
        self.target('owner-device')
        with patch('playwright.sync_api.sync_playwright', side_effect=AssertionError('فُتح متصفّح بلا إذن')), self.assertRaises(ValueError) as e: self.run_it()
        self.assertIn('المستوى', str(e.exception)); self.assertFalse(list((studio.project_dir('demo') / 'videos/reel-01/raw').iterdir()))
    def test_no_access_module(self):
        with patch.dict(sys.modules, {'access': None}), self.assertRaises(ValueError) as e: self.run_it()
        self.assertIn('access.py', str(e.exception))
    def test_failed_journey_keeps_report(self):
        self.plan.write_text(json.dumps({'url': self.base + '/', 'steps': [{'goto': '/login'}, {'shot': 'x'}]}), encoding='utf-8')
        with self.assertRaises(ValueError) as e: self.run_it()
        self.assertIn('يحتاج المالك', str(e.exception)); folder = next((studio.project_dir('demo') / 'videos/reel-01/raw').iterdir())
        self.assertEqual([p.name for p in folder.iterdir()], ['capture.json'])


if __name__ == '__main__': unittest.main()
