"""Vertical Arabic title-card video from a local scene file. No network, no paid service.

Chromium shapes the Arabic text and handles RTL, then FFmpeg encodes the frames.
Use this for intro/outro cards and readiness clips. For videos built from real product
screens and a narrator track use tools/draft.py; for layered motion use Remotion.

    python3 tools/cardgen.py PROJECT VIDEO NAME [--fps 30] [--preview]

Reads   .studio-local/projects/PROJECT/videos/VIDEO/edit/NAME.card.json
Writes  .studio-local/projects/PROJECT/videos/VIDEO/export/NAME.mp4 (+ NAME.qa.json)
"""
import argparse, hashlib, json, shutil, subprocess, sys, tempfile
from fractions import Fraction
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from studio import project_dir, slug  # noqa: E402
from tools import meter  # noqa: E402

FONT_DIR = meter.STATE / "fonts"
TEMPLATE = Path(__file__).resolve().parent / "card.html"
DRIVER = Path(__file__).resolve().parent / "cardgen.cjs"


def fonts():
    regular, bold = FONT_DIR / "Cairo-Regular.ttf", FONT_DIR / "Cairo-Bold.ttf"
    missing = [p.name for p in (regular, bold) if not p.is_file()]
    if missing:
        raise ValueError(
            "Missing Arabic font file(s) in .studio-local/fonts/: " + ", ".join(missing)
            + ". Place a licensed Arabic family there before rendering text."
        )
    return {"regular": regular.resolve().as_uri(), "bold": bold.resolve().as_uri()}


def load(folder, name):
    spec = folder / "edit" / (name + ".card.json")
    if not spec.is_file() or spec.resolve() != spec.absolute():
        raise ValueError("Write the scene file first: edit/" + name + ".card.json")
    data = json.loads(spec.read_text(encoding="utf-8-sig"))
    scenes = data.get("scenes")
    if not isinstance(scenes, list) or not 1 <= len(scenes) <= 40:
        raise ValueError("Provide 1 to 40 scenes.")
    at = 0.0
    for s in scenes:
        hold = float(s.get("hold", 0))
        if hold < 0.4:
            raise ValueError("Each scene needs at least 0.4s of hold.")
        s["at"], at = at, at + hold
        s["hold"] = hold
    data["duration"] = round(at, 3)
    if not 1 <= data["duration"] <= 180:
        raise ValueError("Total duration must stay between 1s and 180s.")
    return data


def build_page(data, workdir):
    payload = json.dumps({**data, "fontFile": fonts()}, ensure_ascii=False, allow_nan=False)
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    page = workdir / "card.html"
    page.write_text(TEMPLATE.read_text(encoding="utf-8").replace("__CARD_DATA__", payload), encoding="utf-8")
    return page


def encode(frames, out, fps, duration, scale):
    silent = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    chain = "format=yuv420p" if scale == 1 else f"scale={1080 // scale}:{1920 // scale}:flags=lanczos,format=yuv420p"
    subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-y",
         "-framerate", str(fps), "-i", str(frames / "f%05d.png"), *silent,
         "-vf", chain, "-c:v", "libx264", "-preset", "medium", "-crf", "19",
         "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(fps),
         "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
         "-shortest", "-t", f"{duration:.3f}", "-movflags", "+faststart", str(out)],
        check=True)
    return out


def verify(out, fps, duration, scale):
    info = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(out)]))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    want = (1080 // scale, 1920 // scale)
    if (v["width"], v["height"]) != want:
        raise ValueError(f"Frame size {v['width']}x{v['height']} is not {want[0]}x{want[1]}")
    if (v["codec_name"], v["pix_fmt"]) != ("h264", "yuv420p"):
        raise ValueError("Video stream is not H.264 yuv420p")
    if Fraction(v["avg_frame_rate"]) != fps:
        raise ValueError("Frame rate does not match the target")
    if (a["codec_name"], a["sample_rate"], a["channels"]) != ("aac", "48000", 2):
        raise ValueError("Audio stream is not stereo 48k AAC")
    if abs(float(info["format"]["duration"]) - duration) > max(0.12, 2 / fps):
        raise ValueError("Duration does not match the scene plan")
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(out), "-f", "null", "-"], check=True)
    digest = hashlib.sha256()
    with out.open("rb") as f:
        for part in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(part)
    return {"file": out.name, "width": want[0], "height": want[1], "fps": int(fps),
            "duration": round(float(info["format"]["duration"]), 3),
            "sizeBytes": int(info["format"]["size"]), "sha256": digest.hexdigest(),
            "videoCodec": "h264/yuv420p", "audioCodec": "aac 48000 stereo (silent)",
            "decode": "passed", "technical": "passed", "humanReview": "pending",
            "audioTrack": "silent placeholder - no narration recorded",
            "contains": "text cards only - no product screens, no real data"}


def main():
    ap = argparse.ArgumentParser(description="Arabic title-card renderer")
    ap.add_argument("project", type=slug)
    ap.add_argument("video", type=slug)
    ap.add_argument("name", type=slug)
    ap.add_argument("--fps", type=int, default=30, choices=[24, 25, 30, 60])
    ap.add_argument("--preview", action="store_true", help="render at half size for a quick look")
    a = ap.parse_args()

    folder = project_dir(a.project) / "videos" / a.video
    if not folder.is_dir():
        raise ValueError("Create this video with: python3 studio.py new PROJECT VIDEO")
    for binary in ("ffmpeg", "ffprobe", "node"):
        if not shutil.which(binary):
            raise ValueError(binary + " is not on PATH.")

    data = load(folder, a.name)
    fps, scale = a.fps, 2 if a.preview else 1
    stem = a.name + "-preview" if a.preview else a.name
    out = folder / "export" / (stem + ".mp4")
    if out.exists():
        raise ValueError("That version already exists. Choose a new numbered name, e.g. " + a.name + "b.")

    with tempfile.TemporaryDirectory(prefix="cardgen-") as tmp:
        work = Path(tmp)
        (work / "frames").mkdir()
        page = build_page(data, work)
        captured = subprocess.run([shutil.which("node"), str(DRIVER), str(page), str(work / "frames"),
                                   str(fps), str(data["duration"])],
                                  capture_output=True, text=True)
        if captured.returncode:
            raise ValueError("Frame capture failed: " + (captured.stderr.strip() or "unknown error"))
        encode(work / "frames", out, fps, data["duration"], scale)

    qa = verify(out, fps, data["duration"], scale)
    qa["frames"] = json.loads(captured.stdout)["frames"]
    qa["preview"] = bool(a.preview)
    (folder / "export" / (stem + ".qa.json")).write_text(
        json.dumps(qa, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(out), **qa}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.exit(main())
    except (ValueError, OSError, subprocess.CalledProcessError) as ex:
        sys.exit(str(ex))
