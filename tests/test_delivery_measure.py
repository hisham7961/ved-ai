"""المقياس قبل أن يُصدَّق: إشارات نعرف نغمتها ووقفاتها ونهاياتها، فإن أخطأها لا يُقاس به تسجيل حقيقي."""
import contextlib, io, json, math, subprocess, tempfile, unittest
from pathlib import Path

import numpy as np

import delivery as d

BASE = 150.


def hum(hz, seconds=None):
    """نغمة غنيّة بالتوافقيات: رقم ثابت أو منحنى بالهرتز لكل عيّنة."""
    hz = np.full(int(seconds * d.SR), float(hz)) if seconds else np.asarray(hz, float)
    phase = 2 * np.pi * np.cumsum(hz) / d.SR
    x = sum(np.sin(h * phase) / h for h in range(1, int(7000 / hz.max())))
    return (x / np.abs(x).max() * .3).astype(np.float32)


def film(lines, beat=.2, gap=.4, seed=5):
    """فيلم مصنوع من مقاطع: كل مقطع حرفان في beat ثانية، أوّله ضعيف وبقيته مجهور.

    السطر: (عدد المقاطع، دالة النغمة بالنصف-تون على زمن السطر من ٠ إلى ١، {مقطع: طول وقفة بعده}).
    يعود بالموجة والمحاذاة والأسطر كما تصل من الخدمة."""
    rng = np.random.default_rng(seed)
    wave, chars, a, b, cues, now = [], [], [], [], [], 0.
    for k, (size, tune, holes) in enumerate(lines):
        start, text = now, ''
        total = size * beat + sum(holes.values())
        for i in range(size):
            n = int(beat * d.SR)
            t = (now - start + np.arange(n) / d.SR) / total
            x = hum(BASE * 2 ** (np.array([tune(v) for v in t[::80]]).repeat(80)[:n] / 12))
            rise = np.clip(np.arange(n) / n / .3, 0, 1)
            wave.append(x * (.06 + .94 * np.sin(rise * np.pi / 2) ** 2) * np.clip((n - np.arange(n)) / (.1 * n), .2, 1))
            comma = i in holes
            for j, c in enumerate('با' + ('،' if comma else '')):
                chars.append(c); a.append(now + min(j, 1) * beat / 2); b.append(now + (min(j, 1) + 1) * beat / 2)
                text += c
            now += beat
            if comma:
                wave.append(np.zeros(int(holes[i] * d.SR), np.float32)); now += holes[i]
            if (i % 2 or comma) and i < size - 1:
                chars.append(' '); a.append(now); b.append(now); text += ' '
        cues.append(dict(text=text, startSec=start, endSec=now))
        if k < len(lines) - 1:
            chars.append('\n'); a.append(now); b.append(now + gap)
            wave.append(np.zeros(int(gap * d.SR), np.float32)); now += gap
    x = np.concatenate(wave + [np.zeros(d.SR // 2, np.float32)]).astype(np.float32)
    x += rng.standard_normal(len(x)).astype(np.float32) * 1e-4
    return x, dict(characters=chars, character_start_times_seconds=a, character_end_times_seconds=b), cues


flat = lambda t: 0.
fall = lambda t: 0. if t < .8 else -6 * (t - .8) / .2
rise = lambda t: 0. if t < .8 else 6 * (t - .8) / .2
wave4 = lambda t: 4 * math.sin(4 * math.pi * t)


def insert(made, at, sound, tag=''):
    """يدسّ صوتاً في وسط الفيلم ويزيح ما بعده، ومعه وسم يحمل زمنه كما ترجعه الخدمة."""
    x, timing, cues = made
    n, late = int(at * d.SR), len(sound) / d.SR
    move = lambda v: v + late if v >= at - 1e-6 else v
    starts = timing['character_start_times_seconds']
    k = next((i for i, v in enumerate(starts) if v >= at - 1e-6), len(starts))
    return np.concatenate([x[:n], sound.astype(np.float32), x[n:]]), dict(
        characters=timing['characters'][:k] + list(tag) + timing['characters'][k:],
        character_start_times_seconds=[*starts[:k], *[at] * len(tag), *map(move, starts[k:])],
        character_end_times_seconds=[*(min(v, at) if v > at else v for v in timing['character_end_times_seconds'][:k]), *[at + late] * len(tag),
                                     *(v + late for v in timing['character_end_times_seconds'][k:])],
    ), [dict(c, startSec=move(c['startSec']), endSec=c['endSec'] + late if c['endSec'] > at else c['endSec']) for c in cues]


def save(x, folder, name, *extra):
    f = Path(folder) / name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(d.SR), '-ac', '1', '-i', '-', *extra, str(f)],
                   input=x.astype(np.float32).tobytes(), check=True, timeout=60)
    return f


class Pitch(unittest.TestCase):
    """نغمة نعرفها: كم يخطئ المتتبّع؟"""

    def test_steady_tones_from_low_man_to_high_woman(self):
        for hz in (80, 110, 163.3, 220, 331, 440):
            f = d.listen(hum(hz, 1.5))['f0']
            self.assertGreater(np.isfinite(f).mean(), .97, hz)
            self.assertLess(np.nanmax(np.abs(12 * np.log2(f[3:-3] / hz))), .1, hz)

    def test_octave_glide_is_followed(self):
        t = np.arange(2 * d.SR) / d.SR
        f = d.listen(hum(120 * 2 ** (t / 2)))['f0']
        want = 120 * 2 ** (np.array([d.clock(i) for i in range(len(f))]) / 2)
        self.assertLess(np.nanpercentile(np.abs(12 * np.log2(f / want)), 95), .1)

    def test_noise_has_no_pitch(self):
        x = np.random.default_rng(1).standard_normal(2 * d.SR).astype(np.float32) * .1
        self.assertLess(np.isfinite(d.listen(x)['f0']).mean(), .05)


class Line(unittest.TestCase):
    """سطر نعرف سرعته ووقفته ونهايته."""

    def test_rate_pause_and_range(self):
        x, timing, cues = film([(16, wave4, {7: .5}), (16, flat, {})])
        got = d.measure(x, timing, cues)
        one, two = got['lines']
        self.assertEqual((one['units'], two['units']), (32, 32))
        for r in (one, two):
            self.assertAlmostEqual(r['rate'], 10, delta=.5)
        self.assertEqual(len(one['pauses']), 1)
        self.assertEqual(one['pauses'][0]['mark'], '،')
        self.assertAlmostEqual(one['pauses'][0]['sec'], .5, delta=.06)
        self.assertEqual(two['pauses'], [])
        self.assertAlmostEqual(one['gapAfter'], .4, delta=.06)
        self.assertAlmostEqual(one['pitch']['range'], 8, delta=.6)
        self.assertLess(two['pitch']['range'], .3)
        self.assertAlmostEqual(two['pitch']['mid'], 12 * math.log2(BASE / 100), delta=.1)

    def test_endings_fall_rise_and_stay(self):
        x, timing, cues = film([(10, fall, {}), (10, rise, {}), (10, flat, {})])
        rows = d.measure(x, timing, cues)['lines']
        self.assertEqual([r['ending']['kind'] for r in rows], [d.DOWN, d.UP, d.LEVEL])
        self.assertAlmostEqual(rows[0]['ending']['slope'], -6 / .4, delta=2.5)    # ستة أنصاف في آخر خُمس من ثانيتين
        self.assertAlmostEqual(rows[1]['ending']['slope'], 6 / .4, delta=2.5)

    def test_tag_is_not_spoken_and_other_text_falls_back_to_time(self):
        x, timing, cues = film([(10, flat, {}), (10, flat, {})])
        tagged = {k: list(v) for k, v in timing.items()}
        for i, c in enumerate('[curious] '):
            tagged['characters'].insert(i, c)
            for k in ('character_start_times_seconds', 'character_end_times_seconds'):
                tagged[k].insert(i, 0.)
        self.assertEqual([r['units'] for r in d.measure(x, tagged)['lines']], [20, 20])
        cues[0]['text'] = 'نصّ لا يشبه التوقيت'
        rows = d.read_lines(timing, cues)
        self.assertEqual(sum(not c[0].isspace() for c in rows[0]['chars']), 20)

    def test_highest_word_is_the_raised_one(self):
        x, timing, cues = film([(12, lambda t: 5. if .5 < t < .66 else 0., {}), (12, lambda t: 5. if t < .16 else 0., {})])
        middle, first = (r['focus'] for r in d.measure(x, timing, cues)['lines'])
        self.assertGreater(min(middle['lead'], first['lead']), 3)
        self.assertEqual((middle['first'], first['first']), (False, True))

    def test_each_comma_carries_its_own_ending(self):
        down_up = lambda t: -6 * (t - .3) / .1 if .3 < t < .4 else 6 * (t - .68) / .1 if .68 < t < .78 else 0.
        x, timing, cues = film([(15, down_up, {5: .3, 11: .3})])
        self.assertEqual([p['ending'] for p in d.measure(x, timing, cues)['lines'][0]['pauses']], [d.DOWN, d.UP])

    def test_a_full_stop_heard_in_mid_sentence_is_counted_under_any_mark(self):
        ends = [1.2 / 5.7, 2.7 / 5.7, 4.2 / 5.7]
        x, timing, cues = film([(24, lambda t: sum(-6 * (t - e + .06) / .06 for e in ends if e - .06 < t < e + .01), {5: .3, 11: .3, 17: .3})])
        def got(mark):
            keep = [i for i, c in enumerate(timing['characters']) if mark or c != '،']
            swap = {k: [mark if v == '،' else v for v in (vs[i] for i in keep)] for k, vs in timing.items()}
            f = d.measure(x, swap, [dict(cues[0], text=cues[0]['text'].replace('،', mark))])['film']
            return f['commaFall'], round(f['midFalls'], 1)
        often = got('،')[1]
        self.assertAlmostEqual(often, 10 * 3 / 4.8, delta=.4)
        self.assertEqual([got(m) for m in ('،', '…', '...', '', '.')], [(1, often), (1, often), (1, often), (None, often), (None, 0)])

    def test_a_laugh_is_not_counted_as_words_or_melody(self):
        plain = film([(16, wave4, {7: .4}), (12, flat, {})])
        laugh = np.concatenate([np.zeros(2400), hum(420, .6) * np.repeat([1, .3, 1, .3], 2400), np.zeros(800)])
        a, b = d.measure(*plain), d.measure(*insert(plain, 2., laugh, '[laughs]'))
        self.assertEqual(a['film']['extra'], 0)
        self.assertAlmostEqual(b['film']['extra'], .6, delta=.08)
        for key in ('rate', 'pitch.range', 'pitch.mid'):
            self.assertAlmostEqual(d.pick(b['lines'][0], key), d.pick(a['lines'][0], key), delta=.4, msg=key)

    def test_vocal_creak_at_the_end_counts_as_falling(self):
        rng, tail = np.random.default_rng(2), np.zeros(3600)
        for at in np.cumsum(rng.integers(330, 700, 6)):         # نبضات متباعدة بلا انتظام: لا نغمة لها
            n = len(tail[at:at + 260])
            tail[at:at + 260] += np.sin(2 * np.pi * 280 * np.arange(n) / d.SR) * np.exp(-np.arange(n) / 60) * .3
        x, timing, cues = film([(10, flat, {}), (10, flat, {})])
        plain, creaky = d.measure(x, timing, cues), d.measure(*insert((x, timing, cues), 2., tail))
        self.assertEqual([r['ending']['kind'] for r in plain['lines']], [d.LEVEL, d.LEVEL])
        self.assertEqual([(r['ending']['kind'], r['ending']['creak']) for r in creaky['lines']], [(d.DOWN, True), (d.LEVEL, False)])

    def test_figures_written_as_digits_have_no_known_rate(self):
        x, timing, cues = film([(10, flat, {})])
        cues[0]['text'] = cues[0]['text'].replace('با', '25', 1)
        timing['characters'][:2] = '25'
        self.assertIsNone(d.measure(x, timing, cues)['lines'][0]['rate'])


class Film(unittest.TestCase):
    """ما بين الأسطر: فيلم رتيب وفيلم متنوّع لا يخرجان برقم واحد."""

    def test_monotone_film_differs_from_varied_film(self):
        dull = film([(12, fall, {5: .3})] * 6)
        live = [film([(n, tune, holes)], beat=beat) for n, tune, holes, beat in (
            (8, rise, {}, .16), (18, wave4, {5: .7}, .24), (6, fall, {}, .3), (14, lambda t: 6 * t, {3: .2}, .18), (10, flat, {}, .22), (20, wave4, {9: .4}, .15))]
        x, chars, a, b, cues, now = [], [], [], [], [], 0.
        for k, (w, t, c) in enumerate(live):
            x.append(w)
            chars += t['characters'] + ['\n']
            a += [now + v for v in t['character_start_times_seconds']] + [now + c[0]['endSec']]
            b += [now + v for v in t['character_end_times_seconds']] + [now + c[0]['endSec']]
            cues.append(dict(text=c[0]['text'], startSec=now, endSec=now + c[0]['endSec']))
            now += len(w) / d.SR
        one = d.measure(*dull)['film']
        two = d.measure(np.concatenate(x), dict(characters=chars, character_start_times_seconds=a, character_end_times_seconds=b), cues)['film']
        self.assertLess(one['rateCv'], .02)
        self.assertGreater(two['rateCv'], .15)
        self.assertEqual((one['sameEnding'], one['endingRun']), (1, 6))
        self.assertLess(two['sameEnding'], .7)
        self.assertGreater(one['twin'], .95)
        self.assertLess(two['twin'], .7)

    def test_drift_sees_a_slower_flatter_last_third(self):
        a = film([(12, wave4, {})] * 4)
        b = film([(12, flat, {})] * 4, beat=.25)
        shift = len(a[0]) / d.SR
        timing = {k: a[1][k] + ([' '] if k == 'characters' else [shift]) + [v if k == 'characters' else v + shift for v in b[1][k]] for k in a[1]}
        cues = a[2] + [dict(c, startSec=c['startSec'] + shift, endSec=c['endSec'] + shift) for c in b[2]]
        got = d.measure(np.concatenate([a[0], b[0]]), timing, cues)['film']['drift']
        self.assertAlmostEqual(got['rate'], -20, delta=4)
        self.assertLess(got['range'], -80)


def varied(seed):
    """فيلم فيه أخذ وردّ: سرعات ونهايات ووقفات مختلفة تتبدّل مع البذرة."""
    rng = np.random.default_rng(seed)
    tunes = [rise, fall, wave4, lambda t: 3 * math.cos(2 * math.pi * t), lambda t: 6 * t, lambda t: 5. if .4 < t < .6 else 0.]
    return [(int(rng.integers(10, 18)), tunes[k], {int(rng.integers(3, 6)): float(rng.uniform(.2, .8))}) for k in rng.permutation(6)]


class Baseline(unittest.TestCase):
    """خطّ الأساس من تسجيلات الراوي نفسه، والإنذار حين يخرج عنها إلى جهة الرتابة وحدها."""

    @classmethod
    def setUpClass(cls):
        cls.films = [dict(d.measure(*film(varied(k), beat=.17 + .01 * (k % 4), seed=k)), narrator='أول') for k in range(12)]
        cls.dull = film([(12, lambda t: fall(t) / 2, {5: .3})] * 6)

    def test_monotone_film_rings_and_a_usual_one_hardly_does(self):
        own = d.baseline(self.films)['أول']
        got = d.judge(d.measure(*self.dull), own)
        self.assertLessEqual({'sameEnding', 'pauseCv', 'lineRange', 'twin'}, {a['key'] for a in got['alarms']})
        usual = [len(d.alarms(f['film'], own)) for f in self.films]
        self.assertGreater(len(got['alarms']), max(usual))
        self.assertTrue(all(r['flat'] for r in got['lines']))
        self.assertLess(max(r['rank'] for r in got['lines']), own['rank']['median'])

    def test_rank_runs_from_the_flattest_line_to_the_liveliest(self):
        own = d.baseline(self.films)['أول']
        rows = [r for f in self.films for r in f['lines']]
        edge = lambda best: {'pitch': {k: best(r['pitch'][k] for r in rows) for k in ('range', 'motion')}, 'level': {'range': best(r['level']['range'] for r in rows)}}
        self.assertAlmostEqual(d.rank(edge(min), own), 0, delta=.1)
        self.assertAlmostEqual(d.rank(edge(max), own), 100, delta=.1)
        self.assertIsNone(d.rank({'pitch': {'range': None, 'motion': 1.}, 'level': {'range': 1.}}, own))
        flat = [r['flat'] for f in self.films for r in d.judge(json.loads(json.dumps(f)), own)['lines']]
        self.assertTrue(.1 <= np.mean(flat) <= .18, np.mean(flat))      # عُشر أسطره بالرتبة، وقليل بالنغمة وحدها

    def test_limits_come_from_the_recordings_themselves(self):
        own = d.baseline(self.films)['أول']
        v = [f['film']['lineRange'] for f in self.films]
        self.assertAlmostEqual(own['film']['lineRange']['low'], np.percentile(v, 10), places=2)
        self.assertNotIn('high', own['film']['lineRange'])       # السعة ليست عيباً
        self.assertIn('high', own['film']['twin'])
        self.assertEqual({'low', 'high'} & set(own['film']['drift.rate']), {'low', 'high'})
        few = d.baseline(self.films[:4])['أول']['film']['lineRange']
        self.assertTrue(few['few'])
        self.assertEqual(few['low'], min(v[:4]))

    def test_fading_voice_never_becomes_the_usual(self):
        faded = [dict(f, film=dict(f['film'], drift=dict(f['film']['drift'], level=-6. - k / 10))) for k, f in enumerate(self.films)]
        own = d.baseline(faded)['أول']
        self.assertEqual(own['film']['drift.level']['low'], -3)
        self.assertTrue(all('drift.level' in {a['key'] for a in d.alarms(f['film'], own)} for f in faded))
        self.assertGreater(d.baseline(self.films)['أول']['film']['drift.level']['low'], -3)

    def test_a_long_hole_rings_though_the_narrator_never_set_a_ceiling(self):
        own = d.baseline(self.films)['أول']
        self.assertNotIn('high', own['film']['pauseMax'])
        rings = lambda s: [a for a in d.alarms({**self.films[0]['film'], 'pauseMax': s}, own) if a['key'] == 'pauseMax' and a['limit'] == 2]
        self.assertTrue(rings(3.27)); self.assertFalse(rings(1.87))

    def test_cut_gaps_do_not_enter_the_baseline(self):
        marked = [dict(f, skip=['gapCv']) if i < 3 else f for i, f in enumerate(self.films)]
        self.assertEqual(d.baseline(marked)['أول']['film']['gapCv']['n'], 9)

    def test_commands_write_a_baseline_then_read_against_it(self):
        with tempfile.TemporaryDirectory() as box:
            box = Path(box)
            x, timing, cues = self.dull
            wav = save(x, box, 'dull.wav')
            for name, data in (('films', self.films), ('raw', timing), ('cues', dict(cues=cues))):
                (box / f'{name}.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
            def say(*args):
                out = io.StringIO()
                with contextlib.redirect_stdout(out):
                    d.main([str(a) for a in args])
                return out.getvalue()
            say('baseline', box / 'films.json', box / 'base.json')
            call = ('measure', wav, box / 'raw.json', '--lines', box / 'cues.json', '--baseline', box / 'base.json', '--narrator', 'أول')
            text, data = say(*call), json.loads(say(*call, '--json'))
            self.assertIn('! نصيب النهاية الغالبة: 1.0', text)
            self.assertIn(cues[0]['text'], text)
            self.assertEqual(len(data['lines']), 6)
            self.assertTrue(data['alarms'])
            self.assertIn('مدى النغمة', say('measure', wav, box / 'raw.json'))      # وبلا خطّ أساس يقيس ولا يحكم
            with self.assertRaises(ValueError):
                say(*call[:-1], 'غيره')


class Files(unittest.TestCase):
    """ملفات حقيقية على القرص تمرّ على ffmpeg: تبطيء ورفع وصمت وقراءتان."""

    def setUp(self):
        self.box = tempfile.TemporaryDirectory()
        self.addCleanup(self.box.cleanup)
        self.x, self.timing, self.cues = film([(14, wave4, {6: .5}), (14, fall, {}), (14, rise, {4: .4})])
        self.plain = save(self.x, self.box.name, 'plain.mp3', '-b:a', '128k')

    def stretch(self, k):
        t = {key: v if key == 'characters' else [x * k for x in v] for key, v in self.timing.items()}
        return t, [dict(c, startSec=c['startSec'] * k, endSec=c['endSec'] * k) for c in self.cues]

    def test_reading_twice_gives_the_same_numbers(self):
        one = d.measure(self.plain, self.timing, self.cues)
        self.assertEqual(json.dumps(one), json.dumps(d.measure(self.plain, self.timing, self.cues)))

    def test_slowed_file_is_slower_with_the_same_melody(self):
        slow = save(self.x, self.box.name, 'slow.mp3', '-af', 'atempo=0.8')
        a, b = d.measure(self.plain, self.timing, self.cues), d.measure(slow, *self.stretch(1.25))
        for r, s in zip(a['lines'], b['lines']):
            self.assertAlmostEqual(s['rate'] / r['rate'], .8, delta=.03)
            self.assertAlmostEqual(s['pitch']['mid'], r['pitch']['mid'], delta=.25)
        self.assertAlmostEqual(b['lines'][0]['pauses'][0]['sec'] / a['lines'][0]['pauses'][0]['sec'], 1.25, delta=.12)

    def test_raised_file_is_higher_with_the_same_rate_and_range(self):
        k = 2 ** (3 / 12)
        high = save(self.x, self.box.name, 'high.mp3', '-af', f'asetrate={d.SR * k:.0f},aresample={d.SR},atempo={1 / k:.6f}')
        a, b = d.measure(self.plain, self.timing, self.cues), d.measure(high, self.timing, self.cues)
        for r, s in zip(a['lines'], b['lines']):
            self.assertAlmostEqual(s['pitch']['mid'] - r['pitch']['mid'], 3, delta=.25)
            self.assertAlmostEqual(s['rate'] / r['rate'], 1, delta=.03)
            self.assertAlmostEqual(s['pitch']['range'], r['pitch']['range'], delta=.6)

    def test_silent_and_tiny_files_say_so_instead_of_crashing(self):
        mute = save(np.zeros(d.SR * 3, np.float32), self.box.name, 'mute.mp3')
        got = d.measure(mute, self.timing, self.cues)
        self.assertEqual((got['film'], got['lines']), (None, []))
        self.assertIn('لا كلام', got['note'])
        self.assertIsNone(d.measure(np.zeros(100, np.float32), self.timing, self.cues)['film'])

    def test_wrong_second_file_is_refused(self):
        with self.assertRaises(ValueError):
            d.measure(self.x, dict(cues=self.cues))
        with self.assertRaises(ValueError):
            d.measure(Path(self.box.name) / 'missing.mp3', self.timing)


if __name__ == '__main__':
    unittest.main()
