"""النسخة الاحتياطية: المحتوى نفسه ببصمة واحدة، ولا سرّ يدخل، والفكّ لا يمسّ مجلداً فيه شيء."""
import io, json, tempfile, unittest, zipfile
from pathlib import Path
import backup


class Backup(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.d = Path(self.t.name)
        (self.d / 'a.json').write_text('{"line": "سؤال"}', encoding='utf-8'); (self.d / 'pic.png').write_bytes(b'\x89PNG\r\n\x1a\n' + b'x' * 50)

    def tearDown(self):
        self.t.cleanup()

    def rows(self, *names):
        return [(n, self.d / n) for n in names]

    def test_same_content_same_name(self):
        one, n, left = backup.build('t', self.rows('a.json', 'pic.png'), self.d / 'o1'); (self.d / 'a.json').touch()
        two, _, _ = backup.build('t', self.rows('a.json', 'pic.png'), self.d / 'o2')
        self.assertEqual((one.name, n, left), (two.name, 2, []))

    def test_secret_is_left_out_and_named(self):
        (self.d / 'k.md').write_text('api_key: ' + 'A1b2C3d4' * 3, encoding='utf-8'); (self.d / 'v.md').write_text('قيمة قيمةسرية123', encoding='utf-8')
        out, n, left = backup.build('t', self.rows('a.json', 'k.md', 'v.md'), self.d / 'o', ['قيمةسرية123'])
        self.assertEqual((n, left), (1, ['k.md', 'v.md'])); self.assertEqual(zipfile.ZipFile(out).namelist(), ['a.json'])

    def test_variable_names_are_not_secrets(self):
        self.assertFalse(backup.leaks('الأسماء فقط: GDRIVE_CLIENT_SECRET و`GDRIVE_REFRESH_TOKEN`، وكلمة password في نصّ.'))
        self.assertTrue(backup.leaks('Authorization: Bearer abcdefghijklmnop')); self.assertTrue(backup.leaks('https://x.test/f?signature=abcdefgh12'))
        self.assertEqual(backup.hidden({'MY_TOKEN': '12345678', 'KEY_FILE': '/tmp/aaaaaaa', 'SHORT_KEY': '1', 'NAME': 'xxxxxxxxxx'}), ['12345678'])
        self.assertEqual(backup.hidden({'ACCESS_DEMO_PATH_PASS': 'abcdefgh', 'ACCESS_DEMO_SITE_USER': 'someone1'}), ['abcdefgh'])      # كلمة سرّ دخول يضيفها المالك بيده

    def test_paid_voice_trials_are_kept(self):
        d = self.d / 'state/voice/trials-1'; d.mkdir(parents=True); (d / 'A1.mp3').write_bytes(b'x'); (d / 'A1.txt').write_text('نصّ', encoding='utf-8')
        old = backup.STATE, backup.LOCAL, backup.R; backup.STATE, backup.LOCAL, backup.R = self.d / 'state', self.d / 'local', self.d
        try:
            got = backup.parts()
        finally:
            backup.STATE, backup.LOCAL, backup.R = old
        self.assertEqual(([n for n, _ in got['voice']], [n for n, _ in got['state']]), (['state/voice/trials-1/A1.mp3'], ['state/voice/trials-1/A1.txt']))

    def test_work_folder_loses_nothing_in_silence(self):
        """ملف أنماط سقط يوماً بلا كلمة، وكل البوستات تعتمد عليه. ما لا يدخل يُذكر باسمه."""
        w = self.d / 'work'; (w / 'a/b/c/d').mkdir(parents=True)
        for n in ('type.css', 'cut.c', 'web.package-lock.json', 'a/b/c/deep.py', 'a/b/c/d/deeper.py'): (w / n).write_text('x', encoding='utf-8')
        (w / 'huge.html').write_text('x' * backup.BIG, encoding='utf-8'); (w / 'shot.exr').write_bytes(b'x')
        kept = [n for n, _ in backup.parts([('work', w)])['work']]
        self.assertEqual(kept, ['work/a/b/c/deep.py', 'work/cut.c', 'work/type.css', 'work/web.package-lock.json'])
        big, kinds = backup.missed(w)
        self.assertEqual((big, dict(kinds)), (['a/b/c/d/deeper.py', 'huge.html'], {'.exr': 1}))

    def test_chosen_folder_goes_in_whole(self):
        w = self.d / 'assets'; (w / 'b').mkdir(parents=True)
        for n in ('font.ttf', 'b/cloth.npy', 'b/tile.png'): (w / n).write_bytes(b'x' * (backup.BIG + 1))
        self.assertEqual([n for n, _ in backup.parts(whole=[('assets', w)])['assets']], ['assets/b/cloth.npy', 'assets/b/tile.png', 'assets/font.ttf'])

    def test_sessions_never_enter_a_backup(self):
        v = self.d / 'local/vault/demo'; v.mkdir(parents=True); (v / 'site.age').write_bytes(b'x'); (self.d / 'local/note.txt').write_text('x', encoding='utf-8')
        old, backup.LOCAL = backup.LOCAL, self.d / 'local'
        try:
            self.assertEqual([n for n, _ in backup.parts(whole=[('x', self.d / 'local')])['x']], ['x/note.txt'])
        finally:
            backup.LOCAL = old

    def test_open_only_into_new_folder(self):
        out, _, _ = backup.build('t', self.rows('a.json'), self.d / 'o')
        self.assertEqual(backup.unpack(out, self.d / 'new'), 1); self.assertEqual(json.loads((self.d / 'new/a.json').read_text(encoding='utf-8'))['line'], 'سؤال')
        with self.assertRaises(SystemExit):
            backup.unpack(out, self.d / 'new')
        bad = self.d / 'bad.zip'
        with zipfile.ZipFile(bad, 'w') as z:
            z.writestr('../out.txt', 'x')
        with self.assertRaises(SystemExit):
            backup.unpack(bad, self.d / 'new2')

    def test_fetch_needs_no_local_register_and_checks_the_print(self):
        """جهاز جديد فارغ: القائمة من Drive، والبصمة من اسم الملف، والأحدث وحده."""
        new, _, _ = backup.build('work', self.rows('a.json'), self.d / 'o'); body = new.read_bytes(); asked = []

        def drive(names, content):
            def get(url):
                asked.append(url)
                return io.BytesIO(json.dumps({'files': [{'id': str(i), 'name': n, 'createdTime': '2026-12-23T18:00:00Z'} for i, n in enumerate(names)]}).encode() if 'alt=media' not in url else content)
            return get
        self.assertEqual(backup.fetch(['work'], self.d / 'back', drive(['studio-work-notes.zip', new.name, 'studio-work-000000000000.zip'], body)), {'work': 1})
        self.assertIn('/1?alt=media', asked[-1])
        self.assertTrue((self.d / 'back/a.json').is_file())
        for rows, content in ([[], body], [[new.name], body + b'x']):
            with self.assertRaises(SystemExit):
                backup.fetch(['work'], self.d / 'other', drive(rows, content))
        with self.assertRaises(SystemExit):
            backup.fetch(['work'], self.d / 'back', drive([new.name], body))


class Same(unittest.TestCase):
    """حارس واحد قبل الذاكرة وDrive وGitHub. القيم مختلقة وتُركَّب هنا."""
    def test_known_service_keys_and_sessions(self):
        for t in ('gh' + 'p_' + 'a1' * 18, 's' + 'k_' + 'b2' * 14, 'ey' + 'J' + 'a' * 10 + '.ey' + 'J' + 'b' * 10 + '.' + 'c' * 12, 'https://u' + ':pass1234@x.example', '{"coo' + 'kies": [{'): self.assertTrue(backup.leaks(t), t[:12])

    def test_password_inside_spoken_words(self):
        for t in ('ادخل بكلمة السر Zx9' + '!kkP2wq', 'pass' + 'word: Zx9' + '!kkP2wq', 'كلمة المرور هي ab12' + 'cd34'): self.assertTrue(backup.says_password(t), t)
        for t in ('خليه عام، وكلمة السر أعطيك ياها بعدين', 'لا كلمة سر في المحادثة', 'اضغط password ثم Enter'): self.assertFalse(backup.says_password(t), t)

    def test_any_text_file_is_checked_whatever_its_name(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d); (d / '.env').write_text('X=1'); (d / 'c.yaml').write_text('api_' + 'key: ' + 'a1b2' * 5); (d / 'ok.yaml').write_text('a: 1'); (d / 'f.ttf').write_bytes(b'\0\1' * 40)
            _, n, skipped = backup.build('t', [('a/' + p.name, p) for p in sorted(d.iterdir())], d / 'out'); self.assertEqual((n, sorted(skipped)), (2, ['a/.env', 'a/c.yaml']))

    def test_value_as_json_writes_it(self):
        v = 'q"w' + chr(92) + 'e12'; self.assertTrue(backup.leaks('{"a": "' + v.replace(chr(92), chr(92) * 2).replace('"', chr(92) + '"') + '"}', backup.hidden({'ACCESS_DEMO_X_PASS': v})))


if __name__ == '__main__':
    unittest.main()
