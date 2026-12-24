#!/usr/bin/env python3
"""تسوية الخفوت: راوٍ يبدأ الفيلم بقوّته وينهيه أهدأ بكثير، بلا قصد منه ولا منّا.

    python3 even.py IN.mp4                 يقيس فقط: كم خسر آخر الفيلم من شدّته
    python3 even.py IN.mp4 OUT.wav         يكتب صوته مسوّى، ولا يكتب شيئاً إن لم يكن خفوت

وnormalise.py يشغّلها وحده قبل ضبط الجهارة، و--as-is توقفها.

قيس ٢٠٢٦-١٢-٢٢ على ١٨١ تسجيلاً عندنا: ٢١ من ٧٠ للراوي الإنجليزي (multilingual_v2) خسرت ٣ ديسيبل فأكثر، وأسوؤها ٩،
ولا واحد من ١١١ عند الرواة العرب. والنزول درجات، كل درجة تقع بين جملتين (مقاطع النصّ داخل المحرّك)، لا ميل ناعم.
وnormalise.py كسب واحد على الملف كله فلا يراه.

الطريقة: شدّة كل عبارة بين صمتين، ثم الخطّ البطيء تحتها (وسيط متحرّك يتبع الدرجة ولا يتبع جملة هامسة وحدها)،
ثم كسب يعاكس الخطّ وحده. فالفرق بين جملة وجارتها يبقى كما أدّاه الراوي، والكسب لا يتبدّل إلا داخل الصمت.
لا توليد ولا رصيد. وما دون START ديسيبل لا يُلمس: التسوية علاج لا عادة.
"""
import json, pathlib, subprocess, sys

SR, HOP, WIN = 16000, 160, 400      # إطار كل ١٠ م.ث، طوله ٢٥ م.ث
QUIET = .18       # أقصر صمت يفصل عبارتين، بالثواني
SPAN = 9.0        # نصف نافذة الوسيط المتحرّك: أوسع من جملتين فلا يتبع جملة هامسة
START = 2.5       # أقل خفوت يُعالَج، بالديسيبل
MOST = 9.0        # أكبر كسب: ما بعده يرفع الضجيج أكثر مما يرفع الكلام


def decode(path, rate=SR, channels=1):
    import numpy as np
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vn', '-ac', str(channels), '-ar', str(rate),
                          '-f', 'f32le', '-'], capture_output=True, timeout=300)
    if out.returncode or not out.stdout:
        raise ValueError('تعذّرت قراءة الصوت: ' + out.stderr.decode('utf8', 'replace').strip()[:200])
    x = np.frombuffer(out.stdout, np.float32)
    return x.reshape(-1, channels) if channels > 1 else x


def level(x):
    """شدّة كل إطار بالديسيبل."""
    import numpy as np
    n = max(0, 1 + (len(x) - WIN) // HOP)
    c = np.concatenate([[0.], np.cumsum(x.astype(np.float64) ** 2)])
    i = np.arange(n) * HOP
    return 10 * np.log10((c[i + WIN] - c[i]) / WIN + 1e-12)


def phrases(x):
    """العبارات بين صمتين: [(أولها، آخرها، شدّتها)] بالثواني والديسيبل. الشدّة متوسط الطاقة، وما قصر عن ٠٫٣ ث يُترك."""
    import numpy as np
    db = level(x)
    if not len(db) or db.max() < -60:
        return []
    top, floor = np.percentile(db[db > db.max() - 45], 90), np.percentile(db, 3)
    gate = top - 30 if top - floor < 12 else max(top - 38, floor + .3 * (top - floor))
    loud = db > gate
    edge = np.diff(np.concatenate([[0], loud.astype(int), [0]]))
    runs = list(zip(np.flatnonzero(edge == 1).tolist(), np.flatnonzero(edge == -1).tolist()))
    joined = []
    for a, b in runs:
        if joined and (a - joined[-1][1]) * HOP < QUIET * SR:
            joined[-1][1] = b
        else:
            joined.append([a, b])
    out = []
    for a, b in joined:
        q = db[a:b][loud[a:b]]
        if (b - a) * HOP >= .3 * SR:
            out.append((a * HOP / SR, (b * HOP + WIN - HOP) / SR, float(10 * np.log10(np.mean(10 ** (q / 10))))))
    return out


def middle(values, weights):
    """وسيط موزون."""
    rows, half, run = sorted(zip(values, weights)), sum(weights) / 2, 0
    for v, w in rows:
        run += w
        if run >= half:
            return v
    return rows[-1][0]


def trend(rows):
    """الخطّ البطيء تحت شدّة العبارات: وسيط موزون بالطول لما حولها."""
    mid = [(a + b) / 2 for a, b, _ in rows]
    return [middle([r[2] for r, m in zip(rows, mid) if abs(m - t) <= SPAN],
                   [r[1] - r[0] for r, m in zip(rows, mid) if abs(m - t) <= SPAN]) for t in mid]


def fade(rows, line):
    """كم خسر الثلث الأخير من شدّة الأول على الخطّ البطيء (موجب: خفوت)."""
    a, b = rows[0][0], rows[-1][1]
    third = (b - a) / 3
    side = lambda ok: middle(*zip(*[(v, r[1] - r[0]) for r, v in zip(rows, line) if ok((r[0] + r[1]) / 2)] or [(0, 1)]))
    return side(lambda t: t <= a + third) - side(lambda t: t >= b - third)


def plan(x):
    """(الخفوت بالديسيبل، [(زمن، كسب)]) أو (الخفوت، None) حين لا شيء يستحقّ. الكسب ثابت داخل العبارة ويتبدّل في الصمت بعدها."""
    rows = phrases(x)
    if len(rows) < 3:
        return 0.0, None
    line = trend(rows)
    lost = fade(rows, line)
    if max(abs(lost), max(line) - min(line)) < START:
        return lost, None
    ref = middle(line, [b - a for a, b, _ in rows])
    gain = [max(-MOST, min(MOST, ref - v)) for v in line]
    knots = [(0.0, gain[0])]
    for (a, b, _), (c, _, _), g, h in zip(rows, rows[1:], gain, gain[1:]):
        knots += [(b, g), (c, h)]
    return lost, knots


def curve(knots, n, rate):
    """كسب كل عيّنة: خطّي بالديسيبل بين العقد، وثابت بعد آخرها."""
    import numpy as np
    t, g = zip(*knots)
    return 10 ** (np.interp(np.arange(n) / rate, t, g) / 20)


def even(src, dst=None):
    """يقيس الخفوت، ويكتب الصوت مسوّى في dst (‎.wav) إن أُعطي ووُجد خفوت. يعيد (الخفوت قبل، الخفوت بعد أو None)."""
    import numpy as np
    x = decode(src)
    lost, knots = plan(x)
    if not knots or dst is None:
        return lost, None
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,start_time,sample_rate,channels',
                                      '-of', 'json', str(src)], capture_output=True, text=True, check=True).stdout)['streams']
    sound = next(s for s in info if s['codec_type'] == 'audio')
    rate, ch = int(sound['sample_rate']), int(sound['channels'])
    y = decode(src, rate, ch).reshape(-1, ch)
    y = y * curve(knots, len(y), rate)[:, None]
    top = float(np.abs(y).max())
    if top > .98:                                  # لا قصّ هنا: الجهارة لها normalise.py بعده
        y = y * (.98 / top)
    starts = [float(s.get('start_time') or 0) for s in info]
    late = float(sound.get('start_time') or 0) - min(starts)
    if late > .001:                                # صوت يبدأ بعد الصورة: تأخيره يبقى معه
        y = np.concatenate([np.zeros((round(late * rate), ch), y.dtype), y])
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', str(ch), '-i', '-',
                        '-c:a', 'pcm_s24le', str(dst)], input=y.astype(np.float32).tobytes(), capture_output=True, timeout=300)
    if r.returncode:
        pathlib.Path(dst).unlink(missing_ok=True)
        raise ValueError('تعذّرت الكتابة: ' + r.stderr.decode('utf8', 'replace').strip()[:200])
    after = phrases(decode(dst))
    return lost, fade(after, trend(after))


def say(was, now=None):
    return (f'الثلث الأخير {"أهدأ" if was >= 0 else "أعلى"} من الأول بـ{abs(was):.1f} ديسيبل'
            + (f' · بعد التسوية {abs(now):.1f}' if now is not None else ''))


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    args = sys.argv[1:]
    if not args or args[0].startswith('-'):
        print(__doc__); sys.exit(2)
    try:
        was, now = even(args[0], args[1] if len(args) > 1 else None)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        sys.exit(f'توقّف: {exc}')
    print(say(was, now) + (' · لا يحتاج تسوية' if now is None and len(args) > 1 else ''))
