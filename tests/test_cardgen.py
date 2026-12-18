"""Checks for the Arabic title-card renderer.

The end-to-end render is skipped unless node, playwright, ffmpeg and a local
Arabic font are all present, so the suite still runs on a bare machine.
"""
import io
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import studio  # noqa: E402
from tools import cardgen, meter  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
REAL_FONTS = ROOT / ".studio-local" / "fonts"
STUB = b"\x00\x01\x00\x00stub font bytes"


def _playwright_ready():
    if not all(shutil.which(b) for b in ("node", "ffmpeg", "ffprobe")):
        return False
    return subprocess.run(["node", "-e", "require('playwright')"],
                          cwd=str(ROOT), capture_output=True).returncode == 0


class Cardgen(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        state = Path(self.tmp.name) / "local test"
        self.fonts = state / "fonts"
        self.fonts.mkdir(parents=True)
        for p in (patch.object(meter, "STATE", state),
                  patch.object(cardgen, "FONT_DIR", self.fonts)):
            p.start()
            self.addCleanup(p.stop)
        self.addCleanup(self.tmp.cleanup)
        self.folder = studio.new("demo", "clip")

    def write(self, scenes, name="take-01"):
        (self.folder / "edit" / (name + ".card.json")).write_text(
            json.dumps({"scenes": scenes}, ensure_ascii=False), encoding="utf-8")

    def stub_fonts(self):
        for name in ("Cairo-Regular.ttf", "Cairo-Bold.ttf"):
            (self.fonts / name).write_bytes(STUB)

    def run_cli(self, *args):
        """Call the tool the way the command line would, capturing its report."""
        out = io.StringIO()
        with patch.object(sys, "argv", ["cardgen.py", *args]), redirect_stdout(out):
            cardgen.main()
        return json.loads(out.getvalue())

    # ---- scene file handling -------------------------------------------------

    def test_missing_spec_is_reported(self):
        with self.assertRaises(ValueError):
            cardgen.load(self.folder, "take-01")

    def test_scene_timings_are_laid_end_to_end(self):
        self.write([{"hold": 1.5, "title": "أ"}, {"hold": 2.0, "title": "ب"}])
        data = cardgen.load(self.folder, "take-01")
        self.assertEqual([s["at"] for s in data["scenes"]], [0.0, 1.5])
        self.assertEqual(data["duration"], 3.5)

    def test_rejects_too_short_or_empty_scenes(self):
        self.write([{"hold": 0.1, "title": "أ"}])
        with self.assertRaises(ValueError):
            cardgen.load(self.folder, "take-01")
        self.write([])
        with self.assertRaises(ValueError):
            cardgen.load(self.folder, "take-01")

    # ---- fonts and page safety ----------------------------------------------

    def test_missing_font_names_the_file(self):
        with self.assertRaises(ValueError) as caught:
            cardgen.fonts()
        self.assertIn("Cairo-Regular.ttf", str(caught.exception))

    def test_page_escapes_markup_in_text(self):
        self.stub_fonts()
        self.write([{"hold": 1.0, "title": "<script>alert(1)</script>"}])
        data = cardgen.load(self.folder, "take-01")
        with tempfile.TemporaryDirectory() as work:
            html = cardgen.build_page(data, Path(work)).read_text(encoding="utf-8")
        self.assertNotIn("<script>alert(1)</script>", html)
        self.assertIn("\\u003cscript\\u003e", html)

    def test_page_points_at_the_local_font_files(self):
        self.stub_fonts()
        self.write([{"hold": 1.0, "title": "أ"}])
        data = cardgen.load(self.folder, "take-01")
        with tempfile.TemporaryDirectory() as work:
            html = cardgen.build_page(data, Path(work)).read_text(encoding="utf-8")
        self.assertIn("Cairo-Bold.ttf", html)
        self.assertNotIn("https://", html)

    # ---- end to end ----------------------------------------------------------

    @unittest.skipUnless(_playwright_ready(), "node, playwright or ffmpeg unavailable")
    def test_renders_and_verifies_a_real_file(self):
        if not (REAL_FONTS / "Cairo-Bold.ttf").is_file():
            self.skipTest("no local Arabic font to render with")
        for name in ("Cairo-Regular.ttf", "Cairo-Bold.ttf"):
            shutil.copyfile(REAL_FONTS / name, self.fonts / name)
        self.write([{"hold": 1.0, "kicker": "فحص", "title": "اختبار [[Studio]]"}])
        report = self.run_cli("demo", "clip", "take-01", "--fps", "24", "--preview")
        self.assertEqual((report["width"], report["height"]), (540, 960))
        self.assertEqual(report["frames"], 24)
        self.assertEqual(report["decode"], "passed")
        self.assertEqual(report["humanReview"], "pending")
        self.assertTrue(Path(report["output"]).is_file())
        qa = json.loads((self.folder / "export" / "take-01-preview.qa.json")
                        .read_text(encoding="utf-8"))
        self.assertEqual(qa["sha256"], report["sha256"])

    def test_refuses_to_overwrite_an_existing_version(self):
        self.stub_fonts()
        (self.folder / "export" / "take-01-preview.mp4").write_bytes(b"x")
        self.write([{"hold": 1.0, "title": "أ"}])
        with self.assertRaises(ValueError) as caught:
            self.run_cli("demo", "clip", "take-01", "--preview")
        self.assertIn("already exists", str(caught.exception))


if __name__ == "__main__":
    unittest.main()
