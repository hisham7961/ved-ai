"""سجل التشغيل الفعلي وحارس المساحة: على أدوات حقيقية صغيرة في مجلد مؤقت."""
import io, json, os, pathlib, signal, subprocess, sys, tempfile, time, unittest
from unittest import mock
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from tools import runs

HEAD = "import sys, time, os\nfrom tools import runs\nif __name__ == '__main__':\n    runs.start(__file__)\n"


class Runs(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.root = pathlib.Path(t.name).resolve()
        (self.root / 'tools').mkdir(); (self.root / 'tools/runs.py').write_text((ROOT / 'tools/runs.py').read_text(encoding='utf-8'), encoding='utf-8')
        (self.root / 'studio-state/rayhan').mkdir(parents=True); (self.root / 'studio-state/rayhan/board.json').write_text('{}'); self.cycle(True)

    def cycle(self, stopped):
        f = self.root / '.studio-local/studio/cycle.json'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps({'stopped': stopped}))

    def env(self, **more): return {'PATH': os.environ['PATH'], 'HOME': str(self.root), **more}

    def tool(self, body, *args, name='toy.py', **env):
        (self.root / name).write_text(HEAD + ''.join(f'    {l}\n' for l in body.splitlines()), encoding='utf-8')
        return subprocess.run([sys.executable, name, *args], cwd=self.root, env=self.env(**env), capture_output=True, text=True, timeout=30)

    def rows(self): return [json.loads(l) for f in sorted((self.root / 'studio-state/studio-overview/runs').glob('*.jsonl')) for l in f.read_text(encoding='utf-8').splitlines()]

    def test_every_ending_is_written_and_the_exit_code_is_kept(self):
        for body, code, result in (("print('x')", 0, 'ok'), ("sys.exit('لا')", 1, 'refused'), ("raise SystemExit(2)", 2, 'refused'), ("1/0", 1, 'failed'), ("os.kill(os.getpid(), 9)", 137, 'killed')):
            r = self.tool(body, 'rayhan', 'plan', '/home/secret/كلام'); self.assertEqual(r.returncode, code, r.stderr); got = self.rows()[-1]
            self.assertEqual((got['name'], got['project'], got['op'], got['result'], got['who'], got['byDefault']), ('toy.py', 'rayhan', 'plan', result, 'producer', 1)); self.assertNotIn('secret', json.dumps(got, ensure_ascii=False))

    def test_a_trial_is_never_counted_as_production(self):
        self.tool("pass", 'rayhan'); self.cycle(False); self.tool("pass", 'rayhan'); self.cycle(True); self.tool("pass", 'rayhan', STUDIO_OWNER_SAID='بدي هالفيلم', STUDIO_WHO='editor'); self.tool("pass", name='board.py'); self.tool("pass", STUDIO_RUN='off')
        self.assertEqual([r['mode'] for r in self.rows()], ['test', 'production', 'production', 'upkeep']); self.assertEqual(self.rows()[2]['who'], 'editor'); self.assertNotIn('byDefault', self.rows()[2])
        (self.root / '.studio-local/studio/cycle.json').unlink(); self.tool("pass"); self.assertEqual(self.rows()[-1]['mode'], 'test')          # بلا طابور: موقوف

    def test_cost_and_nested_tools(self):
        self.tool("runs.note(credits=120, item='which-pot')"); self.assertEqual((self.rows()[-1]['credits'], self.rows()[-1]['item']), (120, 'which-pot'))
        (self.root / 'inner.py').write_text(HEAD + "    pass\n"); self.tool("import subprocess; subprocess.run([sys.executable, 'inner.py'], check=True)")
        self.assertEqual([(r['name'], r.get('via')) for r in self.rows()[-2:]], [('inner.py', 'toy.py'), ('toy.py', None)])

    def test_no_room_means_nothing_starts_and_nothing_is_deleted(self):
        keep = self.root / 'old.mp4'; keep.write_bytes(b'x' * 1000)
        r = self.tool("open('touched', 'w').close()", name='remotion_build.py', STUDIO_FLOOR_GB='999999'); self.assertEqual(r.returncode, 75); self.assertIn('لم يُحذف شيء', r.stderr)
        self.assertFalse((self.root / 'touched').exists()); self.assertTrue(keep.exists()); self.assertEqual(self.rows()[-1]['result'], 'space')
        self.assertEqual(self.tool("pass", 'rayhan', name='toy.py', STUDIO_FLOOR_GB='999999').returncode, 0)          # الخفيف لا يتأثر

    def test_a_heavy_job_is_stopped_with_its_children_when_the_disk_fills(self):
        (self.root / 'remotion_build.py').write_text("import sys, subprocess, itertools\nfrom tools import runs\nn = itertools.count()\nruns.free = lambda: 50 if next(n) < 3 else .1\nif __name__ == '__main__':\n    runs.start(__file__)\n    p = subprocess.Popen(['sleep', '60']); open('child', 'w').write(str(p.pid)); p.wait()\n")
        t = time.time(); r = subprocess.run([sys.executable, 'remotion_build.py'], cwd=self.root, env=self.env(), capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 75, r.stderr); self.assertLess(time.time() - t, 20); self.assertEqual(self.rows()[-1]['result'], 'space')
        f = self.root / 'child'
        if f.is_file() and f.read_text():
            time.sleep(.3); state = pathlib.Path(f'/proc/{f.read_text()}/stat'); self.assertTrue(not state.exists() or state.read_text().split(') ')[1][0] == 'Z')

    def test_a_cut_line_does_not_hide_the_rest(self):
        self.tool("pass"); f = next((self.root / 'studio-state/studio-overview/runs').glob('*.jsonl')); f.write_text(f.read_text(encoding='utf-8') + '{"at":"2026\n', encoding='utf-8'); self.tool("pass")
        with mock.patch.object(runs, 'ROOT', self.root): self.assertEqual(len(runs.rows()), 2); self.assertEqual(runs.tally(runs.rows())['toy.py']['test'], 2)

    def test_a_skill_or_a_colleague_is_added_by_hand(self):
        r = subprocess.run([sys.executable, 'tools/runs.py', 'add', 'analytics', '--who', 'analyst', '--project', 'rayhan', '--item', 'which-pot'], cwd=self.root, env=self.env(), capture_output=True, text=True); self.assertEqual(r.returncode, 0, r.stderr)
        got = self.rows()[-1]; self.assertEqual((got['name'], got['who'], got['project'], got['item'], got['mode'], got['kind']), ('analytics', 'analyst', 'rayhan', 'which-pot', 'test', 'skill'))


class Names(unittest.TestCase):
    def test_the_trace_never_hides_a_function_of_the_tool(self):
        """أداتان للصوت توقّفتا من سطر الأوامر: استيراد السجل باسم runs غطّى دالة في الملف اسمها runs (٢٥ ديسمبر ٢٠٢٦)."""
        import ast
        for f in (*ROOT.glob('*.py'), *(ROOT / 'tools').glob('*.py')):
            t = f.read_text(encoding='utf-8')
            if 'from tools import runs; runs.start' not in t: continue
            tops = {n.name for n in ast.parse(t).body if isinstance(n, (ast.FunctionDef, ast.ClassDef))} | {x.id for n in ast.parse(t).body if isinstance(n, ast.Assign) for x in n.targets if isinstance(x, ast.Name)}
            self.assertNotIn('runs', tops, f'{f.name}: استورده باسم آخر')


if __name__ == '__main__': unittest.main()
