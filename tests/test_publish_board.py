"""حارس قاموس العارض: ما لا يعرفه القالب المركّب خلف الرابط الدائم لا يُرفع إليه، فلا تظهر صفحة بيضاء."""
import json, sys, tempfile, unittest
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


if __name__ == '__main__':
    unittest.main()
