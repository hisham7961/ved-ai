"""حارس قاموس العارض: ما لا يعرفه القالب المركّب خلف الرابط الدائم لا يُرفع إليه، فلا تظهر صفحة بيضاء."""
import json, re, sys, tempfile, unittest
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


if __name__ == '__main__':
    unittest.main()
