"""فشل رفع عمل معتمد: يُعاد من ملفه نفسه ببصمته، بلا تصيير ولا صوت، ومن أول الطريق إلى Drive مزيّف على هذا الجهاز."""
import contextlib, datetime as dt, hashlib, http.server, io, json, re, threading, traceback, unittest, urllib.parse
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import patch
import board, deliver, drive_upload, image_kit
from tools import learn, uploads
from tests.test_lab import Base as Lab

FILM = b'\x00\x00\x00\x18ftypmp42' + b'approved film ' * 4000
SHA = hashlib.sha256(FILM).hexdigest()
FACTS = dict(video='film', cut='final-1', name='demo-film-ar-v1.mp4', note='ملاحظة', lang='ar', bleed='', land=False, lowest=1200, guard=2107, sha=SHA, secs=42.5)


class Drive(http.server.BaseHTTPRequestHandler):
    """Drive صغير: يجد، وينشئ مجلداً، ويستقبل الملف، ويردّ ببصمته. و`down` يُسقط كل طلب كشبكة مقطوعة."""
    files, down, lost, hits = {}, False, False, []
    def log_message(self, *a): pass
    def say(self, d, code=200, **h):
        b = json.dumps(d).encode(); self.send_response(code); [self.send_header(k, v) for k, v in h.items()]; self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def cut(self):
        self.hits.append(self.command)
        if type(self).down: self.close_connection = True; self.connection.close(); return True
    def do_GET(self):
        if self.cut(): return
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get('q', [''])[0]; n = re.search(r"name='([^']+)'", q)
        self.say({'files': [f for f in self.files.values() if not n or f['name'] == n[1] and ('folder' in q) == ('folder' in f['mimeType'])]})
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if self.cut(): return
        if self.path.startswith('/token'): return self.say({'access_token': 't'})
        meta = json.loads(body); i = f'id-{len(self.files) + 1}'
        if 'uploadType=resumable' in self.path: type(self).next = (i, meta['name'], self.headers['X-Upload-Content-Type']); return self.say({}, Location=f'http://127.0.0.1:{self.server.server_port}/put')
        self.files[i] = dict(id=i, name=meta['name'], mimeType=meta['mimeType']); self.say(self.files[i])
    def do_PUT(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if self.cut(): return
        i, name, mime = self.next; self.files[i] = dict(id=i, name=name, mimeType=mime, size=len(body), sha256Checksum=hashlib.sha256(body).hexdigest())
        if type(self).lost: type(self).lost = False; type(self).down = True; self.close_connection = True; self.connection.close(); return      # وصل الملف وضاع الجواب
        self.say(self.files[i])


class Base(Lab):
    def setUp(self):
        super().setUp(); Drive.files, Drive.down, Drive.lost, Drive.hits = {}, False, False, []; self.now = dt.datetime(2026, 12, 25, 10, tzinfo=board.TZ)
        s = http.server.HTTPServer(('127.0.0.1', 0), Drive); threading.Thread(target=s.serve_forever, daemon=True).start(); self.addCleanup(s.server_close); self.addCleanup(s.shutdown); u = f'http://127.0.0.1:{s.server_port}'
        for p in (patch.multiple(drive_upload, TOKEN_URL=u + '/token', UPLOAD_URL=u + '/upload', META_URL=u + '/files', RETRIES=1), patch.multiple(deliver, ROOT=self.r, P='demo', PARENT='home'), patch.object(board, 'now', lambda: self.now), patch.object(uploads.subprocess, 'run', self.tool), patch.dict('os.environ', {'GDRIVE_CLIENT_ID': 'a', 'GDRIVE_CLIENT_SECRET': 'b', 'GDRIVE_REFRESH_TOKEN': 'c', 'no_proxy': '127.0.0.1'})): p.start(); self.addCleanup(p.stop)
        self.put('studio-state/demo/board.json', json.dumps({'videos': [{'id': 'film', 'version': 'x', 'next': 'x'}]})); self.film = self.r / '.studio-local/projects/demo/videos/film/export/final-1.mp4'; self.film.parent.mkdir(parents=True); self.film.write_bytes(FILM); self.ran = []

    def tool(self, cmd, **k):
        """الأدوات الفرعية تعمل هنا داخل الاختبار: drive_upload حقيقية على Drive المزيّف، وdeliver --resume كما هي."""
        self.ran.append(cmd[1]); out, err = io.StringIO(), io.StringIO(); code = 0
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                if cmd[1] == 'drive_upload.py':
                    with patch('sys.argv', cmd[1:]): print(json.dumps(drive_upload.main(), ensure_ascii=False))
                elif cmd[1] == 'deliver.py': code = deliver.desk(cmd[2:])
                elif cmd[1] == 'image_kit.py': code = image_kit.main(cmd[2:])
                else: raise AssertionError(cmd)
            except SystemExit as e: code = e.code if isinstance(e.code, int) else 1; print(e, file=err)
            except Exception: code = 1; print(traceback.format_exc(), file=err)      # كما يخرج البرنامج المستقل حين يسقط
        return NS(returncode=code, stdout=out.getvalue(), stderr=err.getvalue())

    def quiet(self, f, *a, **k):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out): got = f(*a, **k)
        return got, out.getvalue()
    def later(self, m): self.now += dt.timedelta(minutes=m)
    def receipt(self): f = self.r / 'studio-state/demo/receipts/film/demo-film-ar-v1.mp4.json'; return json.loads(f.read_text(encoding='utf-8')) if f.is_file() else None
    def movies(self): return [f for f in Drive.files.values() if f['mimeType'] == 'video/mp4']


class Film(Base):
    def test_a_failed_upload_of_an_approved_film_is_sent_again_from_its_own_file(self):
        """الحالة الثانية التي طلبها المالك."""
        Drive.down = True; code, said = self.quiet(deliver.send, str(self.film), dict(FACTS)); self.assertEqual(code, 1); self.assertIn('محفوظ للإعادة', said); self.assertIsNone(self.receipt()); r = uploads.rows()[0]
        self.assertEqual((r['state'], r['sha256'], len(r['tries']), r['next']), ('waiting', SHA, 1, (self.now + dt.timedelta(minutes=1)).isoformat())); self.assertEqual(r['why'], 'انقطع الاتصال بـDrive'); before = self.film.stat().st_mtime_ns; self.ran.clear()
        self.assertEqual(uploads.retry(), [])                                                           # لم يحن موعده
        self.later(1); self.assertEqual(uploads.retry()[0][1], 'waiting'); self.assertEqual(len(uploads.rows()[0]['tries']), 2); self.assertEqual(self.movies(), [])      # الشبكة ما زالت مقطوعة
        Drive.down = False; self.later(5); self.assertEqual(uploads.retry()[0][1], 'done')
        self.assertEqual([(f['name'], f['sha256Checksum']) for f in self.movies()], [('demo-film-ar-v1.mp4', SHA)]); self.assertEqual((self.receipt()['sha256Checksum'], self.receipt()['seconds']), (SHA, 42.5))
        self.assertEqual(self.film.stat().st_mtime_ns, before); self.assertEqual(set(self.ran), {'deliver.py', 'drive_upload.py'})      # لا تصيير ولا صوت ولا قياس ثانٍ: التسليم والرفع وحدهما
        self.assertEqual([(t['n'], t['ok']) for t in learn.works('demo')['film']['tries']], [(1, False), (2, False), (3, True)]); self.assertEqual(list((self.r / '.studio-local/held').iterdir()), [])

    def test_the_answer_was_lost_but_the_film_arrived(self):
        """وصل الملف وانقطع الجواب: الإعادة تجده ببصمته ولا تضع نسخة ثانية."""
        Drive.lost = True; self.assertEqual(self.quiet(deliver.send, str(self.film), dict(FACTS))[0], 1); self.assertEqual(len(self.movies()), 1)
        Drive.down = False; self.later(1); self.assertEqual(uploads.retry()[0][1], 'done'); self.assertEqual(len(self.movies()), 1); self.assertEqual(self.receipt()['fileId'], self.movies()[0]['id'])

    def test_a_changed_or_missing_file_is_never_sent(self):
        Drive.down = True; self.quiet(deliver.send, str(self.film), dict(FACTS)); Drive.down = False; held = Path(uploads.rows()[0]['held']); self.assertTrue(held.samefile(self.film))
        self.film.unlink(); self.later(1); self.assertEqual(uploads.retry()[0][1], 'done')                    # نُظّف مجلد التصدير: الرابط الصلب يكفي
        self.film.write_bytes(FILM + b'x'); facts = {**FACTS, 'name': 'demo-film-ar-v2.mp4'}; Drive.down = True; self.quiet(deliver.send, str(self.film), facts); Drive.down = False
        with self.film.open('ab') as f: f.write(b'y')
        self.later(1); name, state, why = uploads.retry()[0]; self.assertEqual(state, 'lost'); self.assertIn('تغيّر', why); self.assertEqual(len(self.movies()), 1)

    def test_it_stops_after_the_last_try_and_asks(self):
        Drive.down = True; self.quiet(deliver.send, str(self.film), dict(FACTS))
        for m in uploads.WAIT: self.later(m); uploads.retry()
        r = uploads.rows()[0]; self.assertEqual((r['state'], len(r['tries'])), ('stuck', len(uploads.WAIT) + 1)); self.later(999); self.assertEqual(uploads.retry(), []); Drive.down = False
        with uploads.book() as rows: rows[0].update(state='waiting', next=board.now().isoformat())
        self.assertEqual(uploads.retry()[0][1], 'done')

    def test_a_process_killed_while_sending_leaves_its_row(self):
        key = uploads.begin('film', 'demo', FACTS['name'], self.film, SHA, dict(FACTS), 'film'); self.assertEqual(uploads.retry(now=True), []); self.later(uploads.BUSY); self.assertEqual(uploads.retry()[0][1], 'done')
        self.assertIn('انقطعت', uploads.find(key)['tries'][0]['why'])

    def test_a_clean_delivery_leaves_no_row(self):
        self.assertEqual(self.quiet(deliver.send, str(self.film), dict(FACTS))[0], 0); self.assertEqual(uploads.rows(), []); self.assertEqual(self.receipt()['status'], 'checksum-verified')

    def test_the_cover_and_the_captions_travel_with_the_film(self):
        self.put('studio-state/demo/posts/film-ar.json', '{"asset": {}}'); kit = {}
        for k, name, body in (('cover', 'cover.png', b'\x89PNG\r\n\x1a\n' + b'\x00' * 8 + (4).to_bytes(4, 'big') * 2 + b'x'), ('captions', 'captions.srt', '1\n00:00:00,000 --> 00:00:01,000\nسلام\n'.encode())):
            f = self.film.parents[1] / 'kit' / name; f.parent.mkdir(exist_ok=True); f.write_bytes(body); kit[k] = dict(file=str(f), sha=hashlib.sha256(body).hexdigest())
        with patch.object(drive_upload, 'opened', lambda *a, **k: True), patch.object(image_kit, 'thumb'): code, said = self.quiet(deliver.send, str(self.film), {**FACTS, 'kit': dict(title='عنوان', **kit)})
        self.assertEqual(code, 0, said); self.assertLessEqual({'demo-film-cover-ar-v1.png', 'demo-film-ar-v1.srt'}, {f['name'] for f in Drive.files.values()}); self.assertEqual(json.loads((self.r / 'studio-state/images.json').read_text(encoding='utf-8'))[0]['kind'], 'cover')
        self.assertIn('/view', json.loads((self.r / 'studio-state/demo/posts/film-ar.json').read_text(encoding='utf-8'))['asset']['url'])


class Picture(Base):
    def setUp(self):
        super().setUp(); self.png = self.r / 'post.png'; self.png.write_bytes(b'\x89PNG\r\n\x1a\n' + b'\x00' * 8 + (4).to_bytes(4, 'big') * 2 + b'picture'); self.sha = hashlib.sha256(self.png.read_bytes()).hexdigest(); self.put('studio-state/drive.json', '{"demo": "home"}')
        for p in (patch.object(drive_upload, 'opened', lambda *a, **k: True), patch.object(image_kit, 'thumb'), patch.object(image_kit, 'ROOT', self.r)): p.start(); self.addCleanup(p.stop)
        self.facts = dict(project='demo', topic='tea', kind='poster', title='شاي', products=[], slide=0, lang='ar', folder='', pair=True)
    def names(self): f = self.r / 'studio-state/images.json'; return [r['name'] for r in json.loads(f.read_text(encoding='utf-8'))] if f.is_file() else []

    def test_a_picture_waits_and_goes_again_once(self):
        Drive.down = True; self.assertEqual(self.quiet(image_kit.send, self.png, self.sha, 'demo-tea-poster-ar-v1.png', self.facts)[0], 1); self.assertEqual(self.names(), []); Drive.down = False; self.later(1)
        self.assertEqual(uploads.retry()[0][1], 'done'); self.assertEqual(self.names(), ['demo-tea-poster-ar-v1.png']); self.assertEqual(sum(f['mimeType'] == 'image/png' for f in Drive.files.values()), 1)

    def test_a_version_number_taken_meanwhile_moves_on(self):
        Drive.down = True; self.quiet(image_kit.send, self.png, self.sha, 'demo-tea-poster-ar-v1.png', self.facts); Drive.down = False; self.put('studio-state/images.json', json.dumps([dict(name='demo-tea-poster-ar-v1.png', sha256='z')])); self.later(1)
        uploads.retry(); self.assertEqual(self.names()[-1], 'demo-tea-poster-ar-v2.png'); self.assertEqual([r['state'] for r in uploads.rows()], ['done'])


class Verify(Base):
    def test_what_is_on_drive_is_compared_with_its_receipt(self):
        self.quiet(deliver.send, str(self.film), dict(FACTS)); i = self.movies()[0]['id']; there = lambda **k: {i: {**Drive.files[i], **k}}
        self.assertEqual(uploads.verify(listing=there())['bad'], [])
        for listing, why in (({}, 'غير موجود'), (there(trashed=True), 'سلّة'), (there(sha256Checksum='0' * 64), 'بصمته'), (there(mimeType='text/plain'), 'نوعه')): self.assertIn(why, uploads.verify(listing=listing)['bad'][0]['why'])
        self.assertEqual(uploads.data()['check']['n'], 1); self.assertEqual(uploads.verify(listing=drive_upload.everything('t'))['bad'], [])

    def test_a_list_kept_among_the_receipts_does_not_stop_the_check(self):
        """٢٥ ديسمبر: قائمة ما حُذف من الجهاز بعد وصوله حُفظت في مجلد الإيصالات، فتوقّفت المطابقة كلها على Drive يوماً."""
        self.quiet(deliver.send, str(self.film), dict(FACTS)); board.write(board.state() / 'studio-overview' / 'receipts' / 'disk' / 'films.json', [dict(path='x', drive='y', sha256='0' * 64, size=1)])
        d = uploads.verify(listing=drive_upload.everything('t')); self.assertEqual((d['checked'], d['bad']), (1, []))


if __name__ == '__main__': unittest.main()
