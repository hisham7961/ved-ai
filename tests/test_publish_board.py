"""حارس قاموس العارض: ما لا يعرفه القالب المركّب خلف الرابط الدائم لا يُرفع إليه، فلا تظهر صفحة بيضاء."""
import contextlib, hashlib, io, json, re, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import publish_board as pb

OLD = {'roles': ['producer', 'writer'], 'stat': ['done'], 'mode': ['agent'], 'stage': ['ready']}


def report(role='producer', stage='ready'):
    return {'projects': [{'id': 'p', 'events': [{'id': 'e1', 'role': role, 'mode': 'agent', 'status': 'done'}],
                          'videos': [{'id': 'v', 'stage': stage}], 'competitors': []}]}


class Vocab(unittest.TestCase):
    def run_with(self, deployed, d):
        with tempfile.TemporaryDirectory() as t:
            f = Path(t) / 'deployed.json'
            if deployed is not None:
                f.write_text(json.dumps(deployed), encoding='utf-8')
            with mock.patch.object(pb, 'DEPLOYED', f):
                return pb.check_vocab(d)

    def test_known_role_passes(self):
        self.assertEqual(self.run_with(OLD, report()), [])

    def test_role_only_in_our_new_template_is_refused(self):
        ours = pb.template_dicts()
        new = {k: set(v) for k, v in ours.items()}; new['roles'] = new['roles'] | {'publish'}
        with mock.patch.object(pb, 'template_dicts', return_value=new):
            self.assertTrue(self.run_with(OLD, report('publish')))
            self.assertEqual(self.run_with({**OLD, 'roles': OLD['roles'] + ['publish']}, report('publish')), [])

    def test_unknown_stage_is_refused_even_without_a_record(self):
        self.assertTrue(self.run_with(None, report(stage='no-such-stage')))

    def test_the_real_record_is_part_of_our_template(self):
        there, here = json.loads(pb.DEPLOYED.read_text(encoding='utf-8')), pb.template_dicts()
        for k in pb.DICTS:
            self.assertLessEqual(set(there[k]), here[k], k)


class Room(unittest.TestCase):
    def test_limit_follows_what_the_owner_installed(self):
        with tempfile.TemporaryDirectory() as t:
            f = Path(t) / 'deployed.json'
            with mock.patch.object(pb, 'DEPLOYED', f), mock.patch('builtins.print'):
                self.assertEqual(pb.limit(), 5_000_000)
                f.write_text(json.dumps(OLD), encoding='utf-8')
                pb.installed()
                self.assertEqual(pb.limit(), 5_000_000)
                pb.installed(True)
                self.assertGreater(pb.limit(), 5_000_000)

    def test_page_and_script_accept_the_same_size(self):
        page = (pb.ROOT / 'google-app' / 'Dashboard.html').read_text(encoding='utf-8')
        code = (pb.ROOT / 'google-app' / 'Code.gs').read_text(encoding='utf-8')
        self.assertEqual(re.search(r'f\.size>(\d+)', page).group(1), re.search(r'getSize\(\)>(\d+)', code).group(1))


class Pictures(unittest.TestCase):
    """جهاز ثانٍ بلا لقطات الأعمال يبني لوحة سليمة الشكل: لا تحلّ محلّ لوحة كاملة عند المالك."""
    def test_a_board_that_lost_its_pictures_is_not_sent(self):
        d = lambda n: {'projects': [{'videos': [{'thumb': 'x'}] * n + [{'thumb': None}], 'pictures': [{'thumb': 'x'}, {}]}]}
        with tempfile.TemporaryDirectory() as t, mock.patch.object(pb, 'PUBLISHED', Path(t) / 'published.json'), mock.patch('builtins.print'):
            self.assertEqual((pb.pictures(d(9)), pb.before(), pb.poorer(d(0))), (10, 0, ''))                 # أول رفع لا سابق له
            pb.told(ok=True, name='a', seen=pb.pictures(d(9))); self.assertEqual((pb.before(), pb.poorer(d(8))), (10, '')); self.assertIn('زامن الذاكرة أولاً', pb.poorer(d(2)))
            pb.fail('انقطع الرفع'); self.assertEqual(pb.before(), 10); self.assertIs(json.loads(pb.PUBLISHED.read_text(encoding='utf-8'))['ok'], False)      # الفشل لا يمحو عدد ما عند المالك

    def test_the_guard_stands_before_the_upload(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t); (t / 'studio-20261227-0a0b0c0d.json').write_text(json.dumps({'schema': 2, 'demo': False, 'projects': [{'id': 'p', 'videos': [{'id': 'v', 'stage': 'ready', 'drive': 'x', 'thumb': None}]}]}), encoding='utf-8'); (t / 'published.json').write_text('{"seen": 100}')
            with mock.patch.object(pb, 'EXPORT', t), mock.patch.object(pb, 'PUBLISHED', t / 'published.json'), mock.patch.object(pb, 'fresh'), mock.patch.object(pb, 'build', return_value=mock.Mock(returncode=0)), mock.patch.object(pb, 'look', side_effect=AssertionError('رُفع شيء')), mock.patch('builtins.print'), mock.patch.object(sys, 'argv', ['publish_board.py']):
                self.assertEqual(pb.ship(), 1)
                with mock.patch.object(sys, 'argv', ['publish_board.py', '--fewer']), self.assertRaisesRegex(AssertionError, 'رُفع شيء'): pb.ship()


class Parcel(unittest.TestCase):
    """ما يُرفع مضغوط، ويُفكّ قبل الرفع، ولا يُرفع إلى شكل لا يقرؤه."""
    D = {'schema': 2, 'demo': False, 'at': '2026-12-27T09:00:00+03:00', 'projects': [{'id': 'p', 'name': 'منيو', 'videos': [{'id': 'v', 'stage': 'ready', 'drive': 'x', 'thumb': 'data:image/webp;base64,AAAA'}], 'notes': [{'text': 'موقف يتكرّر. ' * 400}]}]}

    def room(self, t):
        t = Path(t); (t / 'studio-20261227-0a0b0c0d.json').write_text(json.dumps(self.D, ensure_ascii=False), encoding='utf-8'); return t

    def test_the_parcel_opens_as_the_report_and_only_the_last_one_stays(self):
        import board_media
        with tempfile.TemporaryDirectory() as t, mock.patch.object(pb, 'EXPORT', self.room(t)):
            t = Path(t); (t / 'sent').mkdir(); (t / 'sent' / 'studio-20261226-aaaaaaaa.json').write_text('قديم', encoding='utf-8'); src = t / 'studio-20261227-0a0b0c0d.json'
            out = pb.parcel(src, self.D); raw = out.read_bytes()
            self.assertRegex(out.name, pb.NAME); self.assertEqual(out.name, f'studio-20261227-{hashlib.sha256(raw).hexdigest()[:8]}.json')
            self.assertEqual(board_media.unpack(json.loads(raw)), self.D); self.assertLess(len(raw), src.stat().st_size / 2)
            self.assertEqual([x.name for x in (t / 'sent').iterdir()], [out.name]); self.assertTrue(src.is_file())
            with mock.patch.object(board_media, 'unpack', return_value={}), self.assertRaisesRegex(ValueError, 'لا يعود إلى أصله'): pb.parcel(src, self.D)

    def test_the_page_on_the_link_decides_the_form(self):
        ours = (pb.ROOT / 'google-app' / 'Dashboard.html').read_bytes(); mine = f'template-{hashlib.sha256(ours).hexdigest()[:12]}.html'; other = {'id': 'b', 'name': 'template-0123456789ab.html'}
        def ask(top, page=b''):
            with mock.patch.object(pb, 'uploader', return_value=mock.Mock(META_URL='x', access_token=lambda: 't')), mock.patch.object(pb, 'newest', return_value=top), mock.patch.object(pb, 'fetch', return_value=page): return pb.reader()
        self.assertEqual([ask({'id': 'a', 'name': mine}), ask(other, b'function assign(d){}'), ask(other, b'function unpack(d){}'), ask(None)], [True, False, True, False])

    def test_the_link_keeps_the_design_of_the_main_branch(self):
        """الرابط يفتح أحدث شكل في المجلد مهما كان رافعه."""
        page = pb.ROOT / 'google-app' / 'Dashboard.html'; sha = hashlib.sha256(page.read_bytes()).hexdigest(); mine = {'id': 'a', 'name': f'template-{sha[:12]}.html'}; other = {'id': 'b', 'name': 'template-0123456789ab.html'}
        def go(row, top, official=False, hang=True):
            done = []
            with tempfile.TemporaryDirectory() as t, mock.patch.object(pb, 'DEPLOYED', Path(t) / 'deployed.json'), mock.patch.object(pb, 'newest', side_effect=lambda: top if not isinstance(top, Exception) else (_ for _ in ()).throw(top)), mock.patch.object(pb, 'official', return_value=official),                     mock.patch.object(pb, 'hang', side_effect=lambda p, n: done.append(('رفع', n)) or hang), mock.patch.object(pb, 'front', side_effect=lambda p, n: done.append(('أول', n))), mock.patch.object(pb, 'installed', side_effect=lambda code: done.append('قُيّد')), contextlib.redirect_stdout(io.StringIO()) as out:
                pb.DEPLOYED.write_text(json.dumps(row)); return pb.look(), done, out.getvalue()
        here, before = {'drive': True, 'sha256': sha}, {'drive': True, 'sha256': 'قديم'}
        self.assertEqual(go({'sha256': 'قديم'}, None)[:2], (None, []))                                                    # عارض لا يأخذ شكله من المجلد
        self.assertEqual(go(here, mine), (None, [], '')); self.assertEqual(go(before, mine)[:2], (None, [('رفع', mine['name']), 'قُيّد']))
        self.assertEqual(go(before, other)[:2], (None, [('رفع', mine['name']), ('أول', mine['name']), 'قُيّد']))           # شكل رُفع من قبل ثم رُجع إليه
        self.assertEqual(go(here, other, official=True)[:2], (None, [('أول', mine['name'])]))
        why, done, said = go(here, other); self.assertEqual((why, done), (None, [])); self.assertIn('خذ آخره ثم انشر', said)      # كود متأخر لا يُرجع الشكل
        self.assertIn('لم يتأكّد', go(before, mine, hang=False)[0]); self.assertIn('انقطع', go(here, OSError('انقطع'))[0])

    def test_newest_reads_only_templates_and_front_makes_no_second_copy(self):
        asked = []
        def fetch(url, token, data=None): asked.append((url, data)); return json.dumps({'files': [{'id': 'n', 'name': 'template-notes.html'}, {'id': 'b', 'name': 'template-0123456789ab.html'}]}).encode()
        have = [{'id': 'old', 'name': 'x'}]; du = mock.Mock(META_URL='https://x.example/files', access_token=lambda: 't', find_existing=lambda *a: have)
        with mock.patch.object(pb, 'uploader', return_value=du), mock.patch.object(pb, 'fetch', fetch), mock.patch.object(pb, 'hang', return_value=True) as hang:
            self.assertEqual(pb.newest()['id'], 'b'); self.assertIn('orderBy=modifiedTime%20desc', asked[0][0]); self.assertIn(pb.REPORTS, asked[0][0])
            pb.front('page', 'x'); self.assertIn('/old?', asked[1][0]); self.assertEqual(list(json.loads(asked[1][1])), ['modifiedTime']); hang.assert_not_called()
            have.clear(); pb.front('page', 'x'); hang.assert_called_once()

    def test_an_old_page_gets_the_plain_report_and_a_broken_check_stops_it(self):
        for form, want in ((True, 'sent'), (False, '')):
            with self.subTest(form=form), tempfile.TemporaryDirectory() as t:
                t = self.room(t); calls = []
                def up(cmd, **k): calls.append(Path(cmd[2])); return mock.Mock(returncode=0, stdout=json.dumps({'drive': {'id': 'f' * 20}, 'match': True}), stderr='')
                with self.ready(t), mock.patch.object(pb, 'reader', return_value=form), mock.patch.object(pb.subprocess, 'run', up), mock.patch.object(pb, 'uploader', return_value=mock.Mock(META_URL='x', access_token=lambda: 't')), mock.patch.object(pb, 'fetch', lambda *a: calls[0].read_bytes()), mock.patch.object(pb.sys, 'argv', ['publish_board.py']):
                    self.assertEqual(pb.ship(), 0)
                self.assertEqual(calls[0].parent.name if want else calls[0].name, want or 'studio-20261227-0a0b0c0d.json'); self.assertEqual(json.loads((t / 'published.json').read_text(encoding='utf-8'))['name'], calls[0].name)
        with tempfile.TemporaryDirectory() as t:
            t = self.room(t)
            with self.ready(t), mock.patch.object(pb, 'reader', side_effect=OSError('انقطع')), mock.patch.object(pb.subprocess, 'run', side_effect=AssertionError('رُفع شيء')), mock.patch.object(pb.sys, 'argv', ['publish_board.py']): self.assertEqual(pb.ship(), 1)
            self.assertIn('تجهيز ملف الرفع', (t / 'published.json').read_text(encoding='utf-8'))

    @contextlib.contextmanager
    def ready(self, t):
        with mock.patch.object(pb, 'EXPORT', t), mock.patch.object(pb, 'PUBLISHED', t / 'published.json'), mock.patch.object(pb, 'fresh'), mock.patch.object(pb, 'build', return_value=mock.Mock(returncode=0)), mock.patch.object(pb, 'look', return_value=None), mock.patch('badges.missing', return_value=[]), mock.patch('builtins.print'): yield


if __name__ == '__main__':
    unittest.main()
