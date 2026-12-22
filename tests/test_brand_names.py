import json, pathlib, subprocess, sys, tempfile, unittest
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import brand_names as bn, film_kit, remotion_build as rb

KNOWN = ['آي آر كيو كوزمتكس', 'لنوميا أو تي بي', 'Lynomia Chat', 'لنوميا ستور', 'لنوميا شات']
N = bn.GLUE
CASES = [('لنوميا شات يرد عنك', f'لنوميا{N}شات يرد عنك'), ('جرّب بلنوميا شات، الحين', f'جرّب بلنوميا{N}شات، الحين'),
         ('من آي آر كيو كوزمتكس.', f'من آي{N}آر{N}كيو{N}كوزمتكس.'), ('With LYNOMIA CHAT, done', f'With LYNOMIA{N}CHAT, done'),
         ('لنوميا شاتات كثيرة', 'لنوميا شاتات كثيرة'), ('لنوميا بدون ستور', 'لنوميا بدون ستور'), ('Lynomia Chats', 'Lynomia Chats'),
         (f'لنوميا{N}ستور', f'لنوميا{N}ستور'), ('سطر\nلنوميا أو تي بي\nسطر', f'سطر\nلنوميا{N}أو{N}تي{N}بي\nسطر')]


class Names(unittest.TestCase):
    def test_glue(self):
        for raw, want in CASES:
            self.assertEqual(bn.glue(raw, KNOWN), want)
            self.assertEqual(bn.plain(want), ' '.join(raw.split(N)))

    def test_broken_by_hand(self):
        self.assertEqual(bn.broken('مع لنوميا\nستور', KNOWN), 'لنوميا ستور')
        self.assertEqual(bn.broken('لنوميا ستور\nأسهل', KNOWN), '')

    def test_reads_every_identity(self):
        with tempfile.TemporaryDirectory() as t:
            for p, b in (('a', {'ar': 'دار العروس', 'en': 'Dar Al Arous'}), ('b', {'ar': 'لافكو'})):
                d = pathlib.Path(t) / 'studio-state' / p; d.mkdir(parents=True)
                (d / 'family.json').write_text(json.dumps({'brand': b}, ensure_ascii=False), encoding='utf-8')
            self.assertEqual(bn.names(t), ['Dar Al Arous', 'دار العروس'])

    def test_same_answer_in_the_stills_engine(self):
        js = "import {glue, broken} from './motion/names.mjs'; const {k, c, h} = JSON.parse(process.argv[1]); console.log(JSON.stringify([c.map((x) => glue(x, k)), h.map((x) => broken(x, k))]))"
        hand = ['مع لنوميا\nستور', 'لنوميا ستور\nأسهل']
        r = subprocess.run(['node', '--input-type=module', '-e', js, json.dumps({'k': KNOWN, 'c': [c for c, _ in CASES], 'h': hand})],
                           cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout), [[w for _, w in CASES], [bn.broken(h, KNOWN) for h in hand]])
