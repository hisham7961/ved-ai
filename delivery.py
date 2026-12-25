"""مقياس الأداء الصوتي: أين الرتابة في التسجيل، بالرقم لا بالذوق.

python3 delivery.py measure FILE.mp3 TIMING.json [--lines timings.json] [--baseline FILE --narrator NAME] [--json]
python3 delivery.py baseline MEASURES.json OUT.json

TIMING.json هو raw-timing.json (زمن كل حرف)، و--lines ملف timings.json (زمن كل سطر). بلا --lines تُقسم الأسطر
حيث ينزل السطر في التوقيت. المخرج «مؤشّرات رتابة»: نغمة ضيّقة، سرعة واحدة، وقفات متساوية، نهايات متشابهة.
ومع خطّ الأساس يُقارَن التسجيل بما اعتدناه من **الراوي نفسه**: الإنذار يعني «أكثر رتابة من عادته»، لا «يشبه الآلة».
ويُبنى خطّ الأساس من قائمة نواتج measure --json، ومع كل ناتج حقل narrator.

لا يقول المقياس إن الصوت طبيعي ولا إن المعنى وصل، ولا يعرف نكتةً من معلومة: ذلك لأذن إنسان.
يُقرأ التسجيل ولا يُكتب إليه. numpy وffmpeg فقط."""
import argparse, json, re, subprocess, sys
from pathlib import Path

import numpy as np

VERSION = 1
SR, HOP, WIN = 16000, 160, 400    # إطار كل ١٠ م.ث، طوله ٢٥ م.ث
STEP = HOP / SR
PAUSE = .15       # أقصر وقفة: الصمت داخل الكلمة بلغها في ٣ من ٢٠٥ عندنا (قيس ٢٠٢٦-١٢-٢٢)
TAIL = .35        # نافذة النهاية: آخر ٣٥٠ م.ث مجهورة من السطر
MOVE = 1.5        # نصف تون: حركة أصغر منها في النافذة تُعدّ مستوية
LOW, HIGH, KEEP = 60., 600., 6    # مجال البحث عن النغمة بالهرتز، وعدد المرشّحين لكل إطار
UNVOICED, JUMP, FLIP = .40, .35, .14    # كلفة عدّ الإطار غير مجهور، وقفزة أوكتاف، وتبدّل الجهر
EXTRA = .2        # صوت مسموع لا كلمة تحته بهذا الطول: ضحكة أو تنهيدة أو وسم نُطق
NONE = 'بلا نغمة'
DOWN, UP, LEVEL = 'نازلة', 'صاعدة', 'مستوية'

# ---------------------------------------------------------------- الصوت


def decode(path):
    """موجة أحادية ١٦ كيلوهرتز."""
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, timeout=300)
    if out.returncode:
        raise ValueError('تعذّرت قراءة الصوت: ' + out.stderr.decode('utf8', 'replace').strip()[:200])
    return np.frombuffer(out.stdout, np.float32).copy()


def loudness(x):
    """شدّة كل إطار بالديسيبل."""
    n = max(0, 1 + (len(x) - WIN) // HOP)
    c = np.concatenate([[0.], np.cumsum(x.astype(np.float64) ** 2)])
    i = np.arange(n) * HOP
    return 10 * np.log10((c[i + WIN] - c[i]) / WIN + 1e-12)


def gate(db):
    """حدّ الصمت لهذا الملف: تحت الكلام بثلاثين، أو فوق ضجيج الغرفة بثلث المسافة. None إن كان الملف صامتاً."""
    if not len(db) or db.max() < -60:
        return None
    top = np.percentile(db[db > db.max() - 45], 90)
    floor = np.percentile(db, 3)
    if top - floor < 12:        # لا صمت في الملف أصلاً
        return float(top - 30)
    return float(max(top - 30, floor + .3 * (top - floor)))


def runs(mask):
    """[بداية، نهاية) كل امتداد متّصل."""
    d = np.diff(np.concatenate([[0], np.asarray(mask, int), [0]]))
    return list(zip(np.flatnonzero(d == 1).tolist(), np.flatnonzero(d == -1).tolist()))

# ---------------------------------------------------------------- النغمة


def candidates(x, n):
    """أعمق قيعان دالة YIN في كل إطار: تردّد وكلفة (de Cheveigné & Kawahara 2002)، ومعها نصيب ما تحت ١ ك.هـ من طاقته."""
    top, short, size = int(SR / LOW) + 2, int(SR / HIGH), 1024
    y = np.concatenate([np.zeros(70, np.float32), x, np.zeros(size, np.float32)])    # مركز النغمة على مركز الشدّة
    lag = np.arange(top + 1)
    prefer = .01 * np.log2(np.arange(1, top) / short).clip(0)           # الأقصر أولى عند التساوي
    hz, cost, low = np.zeros((n, KEEP)), np.full((n, KEEP), np.inf), np.zeros(n)
    for a in range(0, n, 2000):
        b = min(n, a + 2000)
        f = y[(np.arange(a, b) * HOP)[:, None] + np.arange(WIN + top)[None]]
        f = f - f.mean(1, keepdims=True)
        spectrum = np.fft.rfft(f, size)
        power = np.abs(spectrum) ** 2
        low[a:b] = power[:, :size * 1000 // SR].sum(1) / (power.sum(1) + 1e-12)
        r = np.fft.irfft(np.conj(np.fft.rfft(f[:, :WIN], size)) * spectrum, size)[:, :top + 1]
        e = np.concatenate([np.zeros((b - a, 1)), np.cumsum(f.astype(np.float64) ** 2, 1)], 1)
        d = np.maximum(e[:, WIN:WIN + 1] + e[:, WIN + lag] - e[:, lag] - 2 * r, 0)
        d[:, 0] = 0
        m = np.cumsum(d, 1)
        q = np.where(m > 1e-12, d * lag / np.where(m > 1e-12, m, 1), 1.)
        q[:, 0] = 1
        mid = q[:, 1:-1]
        dip = (mid < q[:, :-2]) & (mid <= q[:, 2:])
        dip[:, :short - 1] = False
        score = np.where(dip, mid + prefer, np.inf)
        k = np.argpartition(score, KEEP, 1)[:, :KEEP]
        row = np.arange(b - a)[:, None]
        p0, p1, p2 = q[row, k], q[row, k + 1], q[row, k + 2]
        den = p0 - 2 * p1 + p2
        hz[a:b] = SR / (k + 1 + (.5 * (p0 - p2) / np.where(den > 1e-12, den, np.inf)).clip(-.5, .5))
        cost[a:b] = score[row, k]
    return hz, cost, low


def pitch(db, floor, hz, cost):
    """نغمة كل إطار بالهرتز، وnan حيث لا جهر. مجالها يُضبط على المتكلّم نفسه ثم يُختار المسار الأرخص (Viterbi)."""
    n = len(db)
    f0 = np.full(n, np.nan)
    loud = db > floor
    sure = loud & (cost.min(1) < .12)
    if sure.sum() < 10:
        return f0
    lo, hi = np.percentile(hz[np.arange(n), cost.argmin(1)][sure], [35, 65]) * (.55, 2.4)
    fits = (hz >= max(LOW, lo)) & (hz <= min(HIGH, hi)) & loud[:, None]
    price = np.column_stack([np.where(fits, cost, 9.).clip(max=9.), np.full(n, UNVOICED)])
    log = np.log2(hz)
    turn = np.zeros((KEEP + 1, KEEP + 1))
    turn[-1, :-1] = turn[:-1, -1] = FLIP
    back = np.zeros((n, KEEP + 1), np.int8)
    total = price[0].copy()
    cols = np.arange(KEEP + 1)
    for i in range(1, n):
        turn[:-1, :-1] = JUMP * np.abs(log[i - 1][:, None] - log[i])
        way = total[:, None] + turn
        j = way.argmin(0)
        back[i] = j
        total = way[j, cols] + price[i]
    s = int(total.argmin())
    for i in range(n - 1, -1, -1):
        if s < KEEP and fits[i, s]:
            f0[i] = hz[i, s]
        s = int(back[i, s])
    return f0


def semitones(f0):
    """نصف-تون فوق ١٠٠ هرتز، بعد تنعيم ٥٠ م.ث وإسقاط شظايا الأوكتاف القصيرة."""
    st = 12 * np.log2(f0 / 100)
    out = np.full(len(st), np.nan)
    for a, b in runs(np.isfinite(st)):
        if b - a < 3:
            continue
        near = st[max(0, a - 60):b + 60]
        gap = abs(np.nanmedian(st[a:b]) - np.nanmedian(near))
        if gap > 9 and b - a < 12:        # قطعة أقصر من ١٢٠ م.ث على بعد ٩ أنصاف: أوكتاف خاطئ لا نبرة
            continue
        pad = np.pad(st[a:b], 2, 'edge')
        out[a:b] = np.median(np.lib.stride_tricks.sliding_window_view(pad, 5), 1)
    return out

# ---------------------------------------------------------------- النص


MARKS = re.compile('[\u0640\u064b-\u065f\u0670]')
LETTERS = re.compile('[A-Za-z\u00c0-\u024f\u0621-\u064a\u0671-\u06d3]')
STOPS = '.،؛:؟!,;?…—\n'
FINAL = set('.؟?!؛;\n')    # ما ينهي الجملة. وما سواه وسطها: الفاصلة و«…» و«—» والوقفة بلا علامة


def bare(text):
    """النص بلا وسوم ولا حركات."""
    return MARKS.sub('', re.sub(r'\[[^\]]*\]', ' ', text))


def units(text):
    """كم حرفاً مكتوباً نُطق، بلا وسوم ولا حركات ولا ترقيم. الشدّة لا تُعدّ لأن كتابتها ليست ثابتة في نصوصنا.
    الحرف لا المقطع: عندنا يفسّر زمن النطق أدقّ حتى في الإنجليزي (ر² ٠٫٩٠ للحرف و٠٫٨٧ للمقطع)."""
    return len(LETTERS.findall(bare(text)))


def read_lines(raw, cues=None):
    """أسطر الفيلم وحروف كل سطر بأزمنتها. الوسم بين [] لا يُنطق فلا يُحسب."""
    chars, tagged = [], False
    for part, a, b in zip(raw['characters'], raw['character_start_times_seconds'], raw['character_end_times_seconds']):
        for c in part:
            tagged = tagged or c == '['
            if not tagged:
                chars.append((c, float(a), float(b)))
            tagged = tagged and c != ']'
    if not cues:
        rows, cur = [], []
        for c in chars + [('\n', 0, 0)]:
            if c[0] == '\n':
                if any(not k[0].isspace() for k in cur):
                    rows.append(cur)
                cur = []
            else:
                cur.append(c)
        out = []
        for row in rows:
            solid = [c for c in row if not c[0].isspace()]
            out.append(dict(text=''.join(c[0] for c in row).strip(), start=solid[0][1], end=solid[-1][2], chars=row))
        return out
    out, k = [], 0
    for cue in cues:
        want, k0, got = ''.join(bare(cue['text']).split()), k, ''
        while k < len(chars) and len(got) < len(want):
            c = chars[k][0]
            if not c.isspace() and not MARKS.match(c):
                got += c
            k += 1
        while k < len(chars) and MARKS.match(chars[k][0]):
            k += 1
        a, b = float(cue['startSec']), float(cue['endSec'])
        row = chars[k0:k]
        if got != want:         # توقيت مكتوب بنصّ آخر: يُوزَّع بالزمن
            row = [c for c in chars if a - .02 <= (c[1] + c[2]) / 2 <= b + .02]
        out.append(dict(text=cue['text'], start=a, end=b, chars=row))
    return out


def words(chars):
    """كلمات السطر بأزمنتها، والعلامة الملاصقة لآخرها."""
    out, cur = [], None
    for c, a, b in chars:
        if c.isspace():
            cur = None
        elif cur is None:
            cur = dict(w=c, start=a, end=b)
            out.append(cur)
        else:
            cur['w'] += c
            cur['end'] = b
    return out

# ---------------------------------------------------------------- السطر


def frame(t):
    return int(round((t * SR - WIN / 2) / HOP))


def clock(i):
    return (i * HOP + WIN / 2) / SR


def place(lines, quiet):
    """أول إطار وآخر إطار مسموع لكل سطر، والصمت الذي بعده. الحدّ حيث الصمت لا حيث يقول التوقيت."""
    n, last = len(quiet), len(lines) - 1
    still = [(a, b) for a, b in runs(quiet) if b - a >= 6]
    first = [min(max(0, frame(r['start'])), n) for r in lines]
    final = [min(max(0, frame(r['end'])), n) for r in lines]
    gaps = [0.] * len(lines)
    for i in range(last):
        lo, hi = sorted((final[i], first[i + 1]))
        room = (first[i] + final[i]) // 2, (first[i + 1] + final[i + 1]) // 2      # لا يتعدّى الحدّ نصف السطر
        near = [(max(0, a - hi, lo - b), a, b) for a, b in still if a > room[0] and b < room[1] and a < hi + 30 and b > lo - 30]
        if near:            # أطول صمت يلاصق الحدّ (١٢٠ م.ث)، وإلا فالأقرب
            touch = [(b - a, a, b) for far, a, b in near if far <= 12]
            _, a, b = max(touch) if touch else min(near)
            final[i], first[i + 1], gaps[i] = a, b, (b - a) * STEP
        else:
            final[i] = first[i + 1]
    if lines:
        heard = [(a, b) for a, b in runs(~quiet) if b - a >= 3]
        head = [a for a, b in heard if b > max(0, first[0] - 30)]
        first[0] = min(head[0], final[0]) if head else first[0]
        tail = [b for a, b in heard if a < final[last] + 60]
        final[last] = max(tail[-1], first[last]) if tail else final[last]
    return first, final, gaps


def ending(st, a, b, loud, low):
    """آخر ٣٥٠ م.ث منغَّمة: ميلها وحركتها وأين حطّت من وسط السطر.

    بعدها قد يأتي حرف مهموس، أو خشخشة حبال (صوت مسموع منخفض بلا نغمة): والخشخشة قاع النزول، فتُعدّ نازلة."""
    out = dict(kind=NONE, slope=None, move=None, land=None, creak=False)
    part = st[a:b]
    v = np.flatnonzero(np.isfinite(part))
    if not len(v) or (len(part) - 1 - v[-1]) * STEP > .6:
        return out
    tail = slice(a + v[-1] + 1, b)
    out['creak'] = bool((loud[tail] & (low[tail] > .8)).sum() >= 6)
    v = v[v > v[-1] - TAIL / STEP]
    if len(v) >= 10:
        slope = np.polyfit(v * STEP, part[v], 1)[0]
        move = slope * (v[-1] - v[0]) * STEP
        out.update(kind=LEVEL if abs(move) < MOVE else UP if move > 0 else DOWN, slope=float(slope), move=float(move),
                   land=float(part[v[-8:]].mean() - np.nanmedian(part)))
    if out['creak'] and out['kind'] in (NONE, LEVEL):
        out['kind'] = DOWN
    return out


def focus(chars, st):
    """أعلى كلمة في السطر: بكم تعلو قمّة نغمتها وسيط قمم أخواتها، وهل هي أولاهنّ."""
    peaks = []
    for w in words(chars):
        a, b = frame(w['start']), frame(w['end']) + 1
        p = st[max(0, a):b]
        if np.isfinite(p).sum() >= 4:
            peaks.append((float(np.nanpercentile(p, 95)), re.sub('[' + STOPS + '"«»()]', '', w['w'])))
    if len(peaks) < 3:
        return dict(word=None, lead=None, first=None)
    top = max(range(len(peaks)), key=lambda i: peaks[i][0])
    return dict(word=peaks[top][1], lead=peaks[top][0] - float(np.median([p for i, (p, _) in enumerate(peaks) if i != top])), first=top == 0)


def spread(v):
    return float(np.percentile(v, 95) - np.percentile(v, 5))


def wordless(chars, a, b, quiet):
    """صوت مسموع لا كلمة تحته بين الإطارين: ضحكة أو تنهيدة أو وسم نُطق. لا يُحسب نطقاً ولا نغمة."""
    seat = words(chars)
    said = np.zeros(b - a, bool)
    for w in seat:
        said[max(0, frame(w['start']) - 5 - a):max(0, frame(w['end']) + 6 - a)] = True
    return [(a + s, a + e) for s, e in runs(~quiet[a:b] & ~said) if (e - s) * STEP >= EXTRA] if seat else []


def line_facts(line, a, b, extra, st, db, low, quiet):
    """قياس سطر واحد بين إطارَي a وb. extra أصوات بلا كلمة، ونغمتها محذوفة من st قبل الوصول إلى هنا."""
    text, seat = line['text'], words(line['chars'])
    holes = [(a + s, a + e) for s, e in runs(quiet[a:b]) if (e - s) * STEP >= PAUSE]
    pauses, since = [], a
    for s, e in holes:
        prev = [w for w in seat if (w['start'] + w['end']) / 2 <= clock((s + e) / 2)]
        tail = prev[-1]['w'] if prev else ''
        pauses.append(dict(at=round(clock(s), 2), sec=(e - s) * STEP, after=tail, mark='…' if tail.endswith('..') else tail[-1] if tail and tail[-1] in STOPS else '',
                           ending=ending(st, since, s, ~quiet, low)['kind']))
        since = e
    idle = np.zeros(b - a, bool)
    for s, e in holes + extra:
        idle[s - a:e - a] = True
    talk, count = float((~idle).sum() * STEP), units(text)
    known = not re.search(r'\d', text)          # ما كُتب أرقاماً لا نعرف كم حرفاً نُطق
    chunks = []
    for s, e in runs(~idle):
        t0, t1 = clock(a + s) - .05, clock(a + e) + .05
        u = units(''.join(c for c, x, y in line['chars'] if t0 <= (x + y) / 2 <= t1))
        if known and u >= 12 and (e - s) * STEP >= .5:
            chunks.append(u / ((e - s) * STEP))
    v = np.isfinite(st[a:b])
    p, loud = st[a:b][v], db[a:b][v]
    tune, power = dict.fromkeys(('mid', 'low', 'high', 'range', 'sd', 'motion')), dict.fromkeys(('range', 'sd', 'mid'))
    if len(p) >= 20:
        path = np.abs(np.diff(st[a:b]))
        tune = dict(mid=float(np.median(p)), low=float(np.percentile(p, 5)), high=float(np.percentile(p, 95)), range=spread(p),
                    sd=float(p.std()), motion=float(np.nansum(path) / (np.isfinite(path).sum() * STEP)))
        power = dict(range=spread(loud), sd=float(loud.std()), mid=float(np.median(loud)))
    stop = extra[-1][0] if extra and extra[-1][1] >= b - 3 else b
    while stop > a + 1 and quiet[stop - 1]:
        stop -= 1
    return dict(text=text, start=round(clock(a), 2), end=round(clock(b), 2), seconds=(b - a) * STEP, units=count, pauses=pauses,
                extra=[dict(at=round(clock(s), 2), sec=(e - s) * STEP) for s, e in extra], talk=talk,
                rate=count / talk if known and talk >= .5 and count >= 6 else None, chunks=chunks,
                stretch=max((e - s) * STEP for s, e in runs(~idle)) if talk else 0.,
                pitch=dict(tune, voiced=round(len(p) * STEP, 2)), level=power,
                ending=ending(st, a, stop, ~quiet, low), focus=focus(line['chars'], st))

# ---------------------------------------------------------------- الفيلم


def shape(st, a, b, size=30):
    """منحنى السطر حول وسطه على ثلاثين نقطة، أياً كان طوله."""
    v = np.flatnonzero(np.isfinite(st[a:b]))
    if len(v) < 30:
        return None
    c = np.interp(np.linspace(v[0], v[-1], size), v, st[a:b][v])
    return c - c.mean()


def alike(one, two):
    """شبه منحنيين: ارتباطهما من −١ إلى ١."""
    if one is None or two is None or one.std() < .05 or two.std() < .05:
        return None
    return float((one * two).mean() / (one.std() * two.std()))


def cv(v):
    """التفاوت: الانحراف على المتوسّط."""
    v = [x for x in v if x is not None]
    return float(np.std(v, ddof=1) / np.mean(v)) if len(v) >= 3 and np.mean(v) > 0 else None


def middle(v):
    v = [x for x in v if x is not None]
    return float(np.median(v)) if v else None


def streak(kinds):
    """أطول سلسلة نهايات من نوع واحد متتابعة."""
    best = now = 0
    for i, k in enumerate(kinds):
        now = now + 1 if i and k == kinds[i - 1] and k != NONE else int(k != NONE)
        best = max(best, now)
    return best


def drift(rows, lines, first, final, st, db, quiet, other):
    """من الثلث الأول إلى الأخير بالزمن: السرعة والنغمة ومداها والشدّة والوقفات."""
    keys = ('rate', 'pitch', 'range', 'level', 'pause')
    a, b = first[0], final[-1]
    if (b - a) * STEP < 18 or len(rows) < 4:
        return dict.fromkeys(keys)
    size = (b - a) // 3
    got = []
    for s, e in ((a, a + size), (b - size, b)):
        t0, t1 = clock(s), clock(e)
        still = sum(y - x for x, y in runs(quiet[s:e]) if (y - x) * STEP >= PAUSE)
        p = st[s:e][np.isfinite(st[s:e])]
        talk = (e - s - still - other[s:e].sum()) * STEP
        if len(p) < 50 or talk < 3:
            return dict.fromkeys(keys)
        u = units(''.join(c for r in lines for c, x, y in [*r['chars'], (' ', r['end'], r['end'])] if t0 <= (x + y) / 2 < t1))
        got.append((u / talk, np.median(p), p.std(), np.median(db[s:e][np.isfinite(st[s:e])]), still / (e - s)))
    (r0, m0, s0, l0, h0), (r1, m1, s1, l1, h1) = got
    return dict(rate=float(100 * (r1 / r0 - 1)), pitch=float(m1 - m0), range=float(100 * (s1 / s0 - 1)), level=float(l1 - l0),
                pause=float(100 * (h1 - h0)))


def film_facts(rows, lines, first, final, gaps, st, db, quiet, other):
    """ما لا يظهر إلا بين الأسطر: هل كلها بسرعة واحدة ووقفة واحدة ونهاية واحدة؟"""
    kinds = [r['ending']['kind'] for r in rows]
    known = [k for k in kinds if k != NONE]
    most = max((DOWN, UP, LEVEL), key=known.count) if known else None
    inner = [p['sec'] for r in rows for p in r['pauses']]
    curves = [shape(st, a, b) for a, b in zip(first, final)]
    twins = [t for t in (alike(x, y) for x, y in zip(curves, curves[1:])) if t is not None]
    commas = sum(len(re.findall('[،,:…—](?=.)', r['text'])) for r in rows)
    inside = [p for r in rows for p in r['pauses'] if p['mark'] not in FINAL]
    held = [p['ending'] for p in inside if p['mark']]       # «…» مكان الفاصلة تُحسب معها، فتُقارن القراءتان
    tuned = [k for k in held if k != NONE]
    front = [r['focus']['first'] for r in rows if r['focus']['word']]
    talk = sum(r['talk'] for r in rows)
    p = st[first[0]:final[-1]]
    p = p[np.isfinite(p)]
    return dict(
        lines=len(rows), talk=talk,
        rate=middle([r['rate'] for r in rows]), rateCv=cv([r['rate'] for r in rows]), chunkCv=cv([c for r in rows for c in r['chunks']]),
        longest=max(r['stretch'] for r in rows), extra=sum(x['sec'] for r in rows for x in r['extra']),
        pauses=len(inner), pauseMid=middle(inner), pauseCv=cv(inner), pauseShare=sum(inner) / (sum(inner) + talk) if talk else None,
        gapMid=middle(gaps[:-1]), gapCv=cv(gaps[:-1]), pauseMax=max([*inner, *gaps[:-1]], default=None),
        commas=commas, commasHeld=len(held) / commas if commas else None, commaFall=tuned.count(DOWN) / len(tuned) if len(tuned) >= 3 else None,
        midFalls=10 * sum(p['ending'] == DOWN for p in inside) / talk if talk else None,    # وبلا علامة أيضاً: لمن حذف الفاصلة
        pitchMid=float(np.median(p)) if len(p) else None, pitchSd=float(p.std()) if len(p) else None,
        lineRange=middle([r['pitch']['range'] for r in rows]), lineMotion=middle([r['pitch']['motion'] for r in rows]),
        lineLevel=middle([r['level']['range'] for r in rows]), midSd=float(np.std([r['pitch']['mid'] for r in rows if r['pitch']['mid'] is not None], ddof=1))
        if sum(r['pitch']['mid'] is not None for r in rows) >= 3 else None,
        endings={k: kinds.count(k) for k in (DOWN, LEVEL, UP, NONE)}, sameEnding=known.count(most) / len(known) if len(known) >= 3 else None,
        endingKind=most, endingRun=streak(kinds), landSd=float(np.std([r['ending']['land'] for r in rows if r['ending']['land'] is not None], ddof=1))
        if len(known) >= 3 else None,
        twin=middle(twins), lead=middle([r['focus']['lead'] for r in rows]), frontPeak=sum(front) / len(front) if len(front) >= 3 else None,
        drift=drift(rows, lines, first, final, st, db, quiet, other))


def tidy(x):
    """أرقام مقروءة قابلة للحفظ."""
    if isinstance(x, dict):
        return {k: tidy(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [tidy(v) for v in x]
    if isinstance(x, (float, np.floating)):
        return round(float(x), 3) if np.isfinite(x) else None
    return int(x) if isinstance(x, np.integer) else x


def listen(audio):
    """ما يُسمع من الملف إطاراً إطاراً: الشدّة، وحدّ الصمت، والنغمة، ونصيب الترددات المنخفضة. الجزء الثقيل، فيُحفظ ويُعاد استعماله."""
    x = audio if isinstance(audio, np.ndarray) else decode(audio)
    db = loudness(x)
    floor = gate(db)
    if floor is None:
        return dict(seconds=len(x) / SR, db=db, floor=None, f0=np.full(len(db), np.nan), low=np.zeros(len(db)))
    hz, cost, low = candidates(x, len(db))
    return dict(seconds=len(x) / SR, db=db, floor=floor, f0=pitch(db, floor, hz, cost), low=low)


def hush(db, floor):
    """الإطارات الصامتة. طقّة أقصر من ٤٠ م.ث وسط صمت لا تقسمه."""
    quiet = db <= floor
    for a, b in runs(~quiet):
        if b - a <= 4 and quiet[max(0, a - 6):a].sum() >= 5 and quiet[b:b + 6].sum() >= 5:
            quiet[a:b] = True
    return quiet


def measure(audio, timing, cues=None, heard=None):
    """audio مسار أو موجة ١٦ ك.هـ؛ timing محاذاة الحروف؛ cues أسطر timings.json؛ heard ناتج listen إن وُجد."""
    if 'characters' not in timing:
        raise ValueError('الملف الثاني هو raw-timing.json (زمن كل حرف)، وtimings.json يُمرَّر في --lines')
    h = heard or listen(audio)
    lines = read_lines(timing, cues)
    base = dict(tool=VERSION, seconds=round(h['seconds'], 2))
    if h['floor'] is None or not lines:
        return dict(base, note='لا كلام مسموع في الملف' if lines else 'لا أسطر في التوقيت', film=None, lines=[])
    db, quiet, st = h['db'], hush(h['db'], h['floor']), semitones(h['f0'])
    first, final, gaps = place(lines, quiet)
    final = [max(b, a + 1) for a, b in zip(first, final)]
    extra = [wordless(r['chars'], a, b, quiet) for r, a, b in zip(lines, first, final)]
    other = np.zeros(len(quiet), bool)
    for s, e in sum(extra, []):
        st[s:e], other[s:e] = np.nan, True
    rows = [line_facts(r, a, b, x, st, db, h['low'], quiet) for r, a, b, x in zip(lines, first, final, extra)]
    for i, r in enumerate(rows):
        r['line'], r['gapAfter'] = i + 1, gaps[i] if i < len(rows) - 1 else None
    return tidy(dict(base, film=film_facts(rows, lines, first, final, gaps, st, db, quiet, other), lines=rows))


# ---------------------------------------------------------------- خطّ الأساس والإنذار

# المؤشّر: اسمه، ووحدته، وأي طرف منه رتابة (١- الناقص، ١ الزائد، ٠ الطرفان)
FILM = {
    'commaFall': ('فواصل تنزل نغمتها كالنقطة', 'نسبة', 1),
    'sameEnding': ('نصيب النهاية الغالبة', 'نسبة', 1),
    'frontPeak': ('أسطر أعلى كلمة فيها هي الأولى', 'نسبة', 1),
    'pauseMax': ('أطول وقفة في الفيلم', 'ث', -1),
    'pauseCv': ('تفاوت الوقفات داخل الأسطر', 'نسبة', -1),
    'gapCv': ('تفاوت الصمت بين الأسطر', 'نسبة', -1),
    'rateCv': ('تفاوت السرعة بين الأسطر', 'نسبة', -1),
    'lineRange': ('مدى النغمة داخل السطر', 'نصف تون', -1),
    'lineMotion': ('حركة النغمة', 'نصف تون/ث', -1),
    'lineLevel': ('مدى الشدّة داخل السطر', 'ديسيبل', -1),
    'lead': ('علوّ أعلى كلمة عن أخواتها', 'نصف تون', -1),
    'midSd': ('تفاوت طبقة الأسطر', 'نصف تون', -1),
    'landSd': ('تفاوت موضع النهاية', 'نصف تون', -1),
    'twin': ('شبه لحن السطر بلحن جاره', 'ارتباط', 1),
    'drift.range': ('تنوّع النغمة: آخر ثلث عن أوله', '٪', -1),
    'drift.level': ('الشدّة: آخر ثلث عن أوله', 'ديسيبل', -1),
    'drift.pitch': ('الطبقة: آخر ثلث عن أوله', 'نصف تون', 0),
    'drift.rate': ('السرعة: آخر ثلث عن أوله', '٪', 0),
}
LINE = {
    'pitch.range': ('مدى النغمة', 'نصف تون', -1),
    'pitch.motion': ('حركة النغمة', 'نصف تون/ث', -1),
    'level.range': ('مدى الشدّة', 'ديسيبل', -1),
    'focus.lead': ('علوّ أعلى كلمة', 'نصف تون', -1),
    'rate': ('السرعة', 'حرف/ث', 0),
    'stretch': ('أطول كلام بلا وقفة', 'ث', 1),
}
MIX = ('pitch.range', 'pitch.motion', 'level.range')    # رتبة السطر: وسط مواضعه الثلاثة بين أسطر الراوي
FEW = 10        # دون هذا العدد لا يُحسب عُشر: الحدّ أدنى ما سُجّل أو أعلاه، ويُكتب مؤقّتاً
# خفوت الصوت عطب لا أسلوب، فلا يُعدّ عادةً وإن كثر: بلغ ٣ ديسيبل في ٢١ من ٧٠ تسجيلاً لراوٍ واحد، ولم يبلغها أيٌّ من ١١١ عند غيره
FAULT = {'drift.level': -3.}
# وفراغ طويل يسمعه المشاهد انقطاعاً، ولا سقف له عند الراوي نفسه. أطول وقفة سليمة في ١٨١ تسجيلاً ١٫٨٧ ث، وخرجت ٣٫٢٧ ث من ‎[pause] على v3 بلا إنذار
CAP = {'pauseMax': 2.}
GRID = np.arange(0, 101, 5)


def pick(row, key):
    for k in key.split('.'):
        row = None if row is None else row.get(k)
    return row


def fence(v, side):
    """توزيع مؤشّر عند راوٍ، وحدّ إنذاره: العُشر الأكثر رتابة من تسجيلاته، أو نصف عُشر من كل طرف إن كان الطرفان عيباً."""
    v = np.array([x for x in v if x is not None], float)
    if not len(v):
        return None
    few, cut = len(v) < FEW, 5 if side == 0 else 10
    out = dict(n=len(v), median=np.median(v), p10=np.percentile(v, 10), p90=np.percentile(v, 90), min=v.min(), max=v.max())
    if side <= 0:
        out['low'] = v.min() if few else np.percentile(v, cut)
    if side >= 0:
        out['high'] = v.max() if few else np.percentile(v, 100 - cut)
    return tidy(dict(out, few=True) if few else out)


def rank(row, own):
    """موضع السطر بين أسطر الراوي نفسه: ٠ أشدّها رتابة و١٠٠ أكثرها تنوّعاً."""
    v = [pick(row, k) for k in MIX]
    return None if None in v else float(np.mean([np.interp(x, own['grid'][k], GRID) for k, x in zip(MIX, v)]))


def beyond(x, f):
    """أيّ الحدّين بلغه الرقم؟ والحدّ المؤقّت (أدنى ما سُجّل أو أعلاه) لا بدّ من تجاوزه."""
    if x is None or not f:
        return None
    slack = 1e-9 if f.get('few') else -1e-9
    return 'low' if x < f.get('low', -np.inf) - slack else 'high' if x > f.get('high', np.inf) + slack else None


def bounds(own, key):
    """توزيع المؤشّر عند الراوي بحدّيه، ومعه السقف الذي لا يأتي من عادته."""
    f = own['film'].get(key)
    return {**f, 'high': CAP[key]} if f and key in CAP else f


def alarms(film, own, skip=()):
    out = []
    for key in FILM:
        f, x = bounds(own, key), pick(film, key)
        side = None if key in skip else beyond(x, f)
        if side:
            out.append(dict(key=key, value=x, limit=f[side], usual=f['median']))
    return out


def baseline(films):
    """خطّ أساس لكل راوٍ من تسجيلاته. film فيه narrator وfilm وlines، وقد يحمل skip: مؤشّرات أفسدها مونتاج لاحق."""
    book = {}
    for name in sorted({f['narrator'] for f in films}):
        mine = [f for f in films if f['narrator'] == name and f['film']]
        rows = [r for f in mine for r in f['lines']]
        own = dict(films=len(mine), lines=len(rows), tool=VERSION)
        own['film'] = {k: fence([pick(f['film'], k) for f in mine if k not in f.get('skip', ())], side) for k, (_, _, side) in FILM.items()}
        for k, limit in FAULT.items():
            if own['film'][k]:
                own['film'][k]['low'] = max(own['film'][k]['low'], limit)
        own['line'] = {k: fence([pick(r, k) for r in rows], side) for k, (_, _, side) in LINE.items()}
        own['grid'] = {k: tidy(list(np.percentile([pick(r, k) for r in rows if pick(r, k) is not None], GRID))) for k in MIX}
        own['rank'] = fence([rank(r, own) for r in rows], -1)
        count = [len(alarms(f['film'], own, f.get('skip', ()))) for f in mine]
        own['alarms'] = tidy(dict(median=np.median(count), p90=np.percentile(count, 90), max=max(count)))
        book[name] = own
    return book


def judge(got, own):
    """يضيف إلى القياس إنذارات الفيلم ورتبة كل سطر بين أسطر راويه."""
    got['alarms'] = alarms(got['film'], own)
    got['usualAlarms'] = own['alarms']
    for r in got['lines']:
        x = rank(r, own)
        r['alarms'] = [k for k in LINE if beyond(pick(r, k), own['line'][k])]
        # رتيب: رتبته في أدنى عُشر، أو نغمته ضيّقة وراكدة معاً ولو علا صوته وانخفض
        r['rank'], r['flat'] = tidy(x), beyond(x, own['rank']) == 'low' or {'pitch.range', 'pitch.motion'} <= set(r['alarms'])
    return got


def number(x, wide=0):
    return ('—' if x is None else f'{x:.2f}' if abs(x) < 1 else f'{x:.1f}').rjust(wide)


def report(got, own=None):
    """التقرير للقراءة: ما خرج عن عادة الراوي أولاً، ثم سطراً سطراً."""
    f = got['film']
    if not f:
        return got['note']
    out = [f"مؤشّرات رتابة · {got['seconds']:.1f} ث · أسطر {f['lines']} · {number(f['rate'])} حرف/ث · وقفات {f['pauses']}، وسيطها {number(f['pauseMid'])} ث · "
           + '، '.join(f'{k} {n}' for k, n in f['endings'].items() if n) + f" · نزول وسط الجملة {number(f['midFalls'])} في 10 ث"]
    if f['extra']:
        out.append(f"صوت بلا كلمة: {number(f['extra'])} ث (ضحكة أو تنهيدة أو وسم نُطق، ولا يُعرف أيّها إلا بالسمع)")
    hit = {a['key'] for a in got.get('alarms', ())}
    for key, (label, unit, _) in FILM.items():
        x, usual = pick(f, key), own and bounds(own, key)
        line = f"{'!' if key in hit else ' '} {label}: {number(x)} {unit}"
        if usual:
            limit = ' أو '.join(number(usual[k]) for k in ('low', 'high') if k in usual)
            line += f" (المعتاد {number(usual['median'])}، والحدّ {limit}{'، مؤقّت' if usual.get('few') else ''})"
        out.append(line)
    if own:
        u = own['alarms']
        out.append(f"إنذارات الفيلم {len(hit)}. عادة هذا الراوي {number(u['median'])}، وعُشر أفلامه فوق {number(u['p90'])}. "
                   'إنذار واحد يقع بالصدفة؛ اجتماعها هو العلامة.')
    out.append('الأسطر' + (' (الرتبة: 0 أشدّ أسطر الراوي رتابة، 100 أكثرها تنوّعاً)' if own else ''))
    for r in got['lines']:
        out.append(f"{'!' if r.get('flat') else ' '} {r['line']}. " + (f"رتبة {number(r['rank'])} · " if own else '')
                   + f"مدى {number(r['pitch']['range'])} · {number(r['rate'])} حرف/ث · وقفات {len(r['pauses'])} · {r['ending']['kind']}"
                   + (f" · أعلى كلمة «{r['focus']['word']}»" if r['focus']['word'] else '') + f" | {r['text']}")
    return '\n'.join(out)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='do', required=True)
    m = sub.add_parser('measure')
    m.add_argument('audio')
    m.add_argument('timing')
    m.add_argument('--lines')
    m.add_argument('--baseline')
    m.add_argument('--narrator')
    m.add_argument('--json', action='store_true')
    b = sub.add_parser('baseline')
    b.add_argument('measures')
    b.add_argument('out')
    o = ap.parse_args(argv)
    load = lambda p: json.loads(Path(p).read_text(encoding='utf-8'))
    if o.do == 'baseline':
        got = baseline(load(o.measures))
        Path(o.out).write_text(json.dumps(got, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        return print('، '.join(f"{k}: {v['films']} فيلماً" for k, v in got.items()))
    own = None
    if o.baseline:
        book = load(o.baseline)
        if o.narrator not in book:
            raise ValueError(f"اكتب --narrator واحداً من: {'، '.join(book)}")
        own = book[o.narrator]
    timing = load(o.timing)
    got = measure(o.audio, timing.get('alignment') or timing, load(o.lines)['cues'] if o.lines else None)
    if o.narrator:
        got['narrator'] = o.narrator
    if own and got['film']:
        judge(got, own)
    print(json.dumps(got, ensure_ascii=False, indent=1) if o.json else report(got, own if got['film'] else None))


if __name__ == '__main__':
    from tools import runs as trace; trace.start(__file__)      # في الملف دالة اسمها runs
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.SubprocessError) as exc:
        sys.exit('توقّف: ' + str(exc))
