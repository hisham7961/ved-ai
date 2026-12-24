"""مقاعد المعاينات lux/seat.py: العدد لا يُتجاوز، والمقعد يفرغ حين تُقتل العملية، والنهائي لا ينتظر. بلا Blender وبلا شبكة."""
import importlib.util, subprocess, sys, tempfile, time, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOLD = "import sys,time; sys.path.insert(0,{lux!r}); import seat; print(seat.take({box!r},argv=['b/x.py'],seats=2,say=False),flush=True); time.sleep(60)"


def fresh():
    spec = importlib.util.spec_from_file_location('seat_under_test', ROOT / 'lux/seat.py'); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod


class Seats(unittest.TestCase):
    def setUp(self):
        self.box = tempfile.TemporaryDirectory(); self.addCleanup(self.box.cleanup); self.live = []; self.addCleanup(lambda: [(p.kill(), p.wait(), p.stdout.close()) for p in self.live])

    def hold(self):
        p = subprocess.Popen([sys.executable, '-c', HOLD.format(lux=str(ROOT / 'lux'), box=self.box.name)], stdout=subprocess.PIPE, text=True); self.live.append(p); return p

    def test_a_third_preview_waits_until_a_seat_is_free(self):
        a = self.hold(); self.assertEqual(a.stdout.readline().strip(), '0'); b = self.hold(); self.assertEqual(b.stdout.readline().strip(), '1')
        c = self.hold(); time.sleep(1.5); self.assertIsNone(c.poll())
        import select; self.assertEqual(select.select([c.stdout], [], [], 0)[0], [])      # ما زال ينتظر
        a.kill(); a.wait()
        self.assertTrue(select.select([c.stdout], [], [], 10)[0]); self.assertEqual(c.stdout.readline().strip(), '0')      # مقعد المقتول فرغ وحده

    def test_finals_and_a_zero_limit_never_wait(self):
        for argv, seats in ((['b/x.py', 'final'], 2), (['b/x.py'], 0), (['b/fin.py', 'scene:.1'], 2), (['b/sfin.py', 'scene'], 2)):      # والإنهاء ليس معاينة
            self.assertIsNone(fresh().take(self.box.name, argv=argv, seats=seats))
        self.assertEqual(list(Path(self.box.name).iterdir()), [])

    def test_pack_tests_have_their_own_seat(self):
        self.assertEqual(fresh().take(self.box.name, argv=['b/pk_test.py'], seats=1), 0)
        self.assertEqual(fresh().take(self.box.name, argv=['b/x.py'], seats=1), 0)      # مسار آخر، فلا ينتظر
        self.assertEqual({p.name for p in Path(self.box.name).iterdir()}, {'render.pack.seat0', 'render.peek.seat0'})

    def test_one_process_takes_one_seat(self):
        m = fresh(); self.assertEqual(m.take(self.box.name, argv=['x.py'], seats=2), 0); self.assertIsNone(m.take(self.box.name, argv=['x.py'], seats=2))


if __name__ == '__main__': unittest.main()
