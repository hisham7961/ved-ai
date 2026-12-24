"""توجيه الأداء: يُرسل إلى المحرّك نصّ غير المعتمد، والترجمة والتوقيت يبقيان على المعتمد، وما لا توجيه له لا يتغيّر فيه شيء.

المحاذاة هنا مصنوعة، ولا شبكة ولا رصيد."""
import base64, contextlib, hashlib, io, json, shutil, subprocess, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

import atelier as lab
import board, delivery_text as dt, english, lint_copy, remotion_build, studio, trim_take
from tools import meter, reel, voice

V2, V3, V4 = 'eleven_multilingual_v2', 'eleven_v3', 'eleven_v4'
A, B = 'character_start_times_seconds', 'character_end_times_seconds'
MEDIA = shutil.which('ffmpeg') and shutil.which('ffprobe')


def timed(text, step=.05):
    """محاذاة بخطوة ثابتة لكل حرف، كما يعيدها المحرّك."""
    return {'characters': list(text), A: [round(i * step, 3) for i in range(len(text))],
            B: [round((i + 1) * step, 3) for i in range(len(text))]}


def silent_tags(align):
    """المحرّك أدّى الوسم ولم يُعده في الحروف: تبقى أزمنة ما حوله وتغيب حروفه."""
    text = ''.join(align['characters'])
    gone = {i for m in voice.MARKUP.finditer(text) for i in range(m.start(), m.end() + (text[m.end():m.end() + 1] == ' '))}
    return {k: [x for i, x in enumerate(v) if i not in gone] for k, v in align.items()}


def when(align, word, nth=0):
    """(بداية الكلمة، نهايتها) في محاذاة."""
    _, a, b = [w for w in voice.words(''.join(align['characters'])) if voice.bare(w[0]) == voice.bare(word)][nth]
    return align[A][a], align[B][b - 1]


class Request(unittest.TestCase):
    """ما يخرج إلى الشبكة: بلا توجيه حرفاً بحرف كما كان، ومعه ما يقبله المحرّك وحده."""

    def send(self, *args, reply=None, **more):
        class Reply(io.BytesIO):
            headers = {'character-cost': '9'}
        seen = []
        opener = type('Opener', (), {'open': lambda _, req, timeout: seen.append(req.data) or Reply(json.dumps(
            reply or dict(audio_base64=base64.b64encode(b'mp3').decode(), alignment=None, normalized_alignment={'n': 1})).encode())})
        with patch.dict('os.environ', {'ELEVENLABS_API_KEY': 'test-only'}), patch.object(voice.request, 'build_opener', lambda *_: opener()):
            out = voice.synth(*args, **more)
        return seen[0].decode(), out

    def test_a_bare_request_and_its_fingerprint_are_byte_for_byte_the_old_ones(self):
        for model, tail in ((V3, ', "language_code": "ar"}'), (V4, ', "language_code": "ar"}'), (V2, '}')):
            body, out = self.send('مرحبا\nالسعر تغيّر.', 'voice-one', model)
            self.assertEqual(body, '{"text": "مرحبا\\nالسعر تغيّر.", "model_id": "' + model + '"' + tail)
            self.assertEqual(out, (b'mp3', {'n': 1}, 9))
            old = hashlib.sha256(f'["ElevenLabs","voice-one","{model}",["مرحبا","السعر تغيّر."]]'.encode()).hexdigest()
            lines = ['مرحبا', 'السعر تغيّر.']
            for none in ({}, dict(say=None, settings=None), dict(say=[None, ''], settings={}), dict(say=list(lines)), dict(settings={'seed': None})):
                self.assertEqual(voice.fingerprint(lines, 'voice-one', model, **none), old, none)

    def test_settings_go_where_the_engine_reads_them(self):
        body, _ = self.send('م', 'voice-one', V2, {'speed': 1, 'seed': 7, 'stability': .4, 'style': 0})
        self.assertEqual(json.loads(body), {'text': 'م', 'model_id': V2, 'seed': 7,
                                            'voice_settings': {'stability': .4, 'style': 0, 'speed': 1}})
        body, _ = self.send('م', 'voice-one', V3, {'seed': 7})
        self.assertNotIn('voice_settings', json.loads(body))

    def test_each_engine_takes_only_its_own_settings(self):
        fine = [(V3, {'stability': 0}), (V3, {'stability': .5, 'seed': 0}), (V4, {'stability': .35, 'similarity_boost': .85}),
                (V2, {'stability': .4, 'similarity_boost': .8, 'style': .1, 'speed': .95, 'seed': 4294967295})]
        for model, row in fine:
            self.assertEqual(voice.tuned(model, row), row)
        for model, row in [(V3, {'stability': .3}), (V3, {'similarity_boost': .8}), (V3, {'speed': 1}), (V4, {'speed': 1.1}), (V4, {'style': .2}),
                           (V2, {'speed': 1.3}), (V2, {'stability': True}), (V2, {'stability': '0.5'}), (V4, {'stability': float('nan')}),
                           (V4, {'seed': -1}), (V4, {'seed': 1.5}), (V4, {'stabilty': .5}), (V4, 'calm')]:
            with self.subTest(model, row=row), self.assertRaises(ValueError):
                voice.tuned(model, row)

    def test_direction_and_settings_make_another_recording(self):
        lines, sig = ['كم سعره؟', 'اسأل.'], lambda **k: voice.fingerprint(['كم سعره؟', 'اسأل.'], 'voice-one', V4, **k)
        every = [sig(), sig(say=['[curious] كم سعره؟', None]), sig(say=['كم… سعره؟', None]), sig(settings={'stability': .4}),
                 sig(say=['كم… سعره؟', None], settings={'stability': .4}), sig(settings={'seed': 4})]
        self.assertEqual(len(set(every)), len(every))
        self.assertEqual(sig(settings={'stability': 1}), sig(settings={'stability': 1.0, 'seed': None}))
        self.assertEqual(sig(say=['كم… سعره؟', None]), sig(say=['كم… سعره؟', lines[1]]))
        with self.assertRaises(ValueError):
            sig(say=['كم ثمنه؟', None])

    def test_a_narrator_of_another_language_is_not_told_to_speak_arabic(self):
        self.assertEqual(json.loads(self.send('Hi', 'voice-one', V4, lang='en')[0])['language_code'], 'en')
        self.assertNotIn('language_code', json.loads(self.send('Hi', 'voice-one', V2, lang='en')[0]))

    def test_both_alignments_come_back_as_they_were_sent(self):
        reply = dict(audio_base64=base64.b64encode(b'mp3').decode(), alignment=None, normalized_alignment={'n': 1}, other=1)
        self.assertEqual(self.send('م', 'voice-one', V4, both=True, reply=reply)[1][1], {'alignment': None, 'normalized_alignment': {'n': 1}})


class Words(unittest.TestCase):
    """الكلمات من شأن المحرّر: التوجيه يزيد حولها ولا يمسّها."""

    def test_what_may_be_added(self):
        for line, say in [('ليش زبونك يختفي؟', '[curious] ليش… زبونك — يختفي؟!'), ('لنوميا شات', '[warmly] لِنوميا شات.'),
                          ("It's gone, isn't it?", "It’s GONE... [sighs] isn't it?"), ('Auto-resolve closes it.', 'Auto resolve closes it.'),
                          ('السعر ١٬٥٠٠ ليرة', '[pause] السعر، ١٬٥٠٠ ليرة'), ('افتح 24/7 دايماً', 'افتح 24/7… دايمًا'),
                          ('قالت «أو» وسكتت', 'قالت: أو. وسكتت'), ('زبونة من سوريا', 'زبونة من /suːrjaː/'),
                          ('wait here', 'wait <break time="0.6s" /> here')]:
            self.assertIsNone(voice.differs(line, say), say)

    def test_what_is_another_word(self):
        for line, say, gap in [('كم سعره؟', 'كم ثمنه؟', ('سعره', 'ثمنه')), ('كم سعره؟', 'سعره كم؟', ('كم', 'سعره')),
                               ('كم سعره؟', 'كم؟', ('سعره', '')), ('كم؟', 'كم يعني؟', ('', 'يعني')), ('روح إلى البيت', 'روح الى البيت', ('إلى', 'الى')),
                               ('عندك 10 طلبات', 'عندك 12 طلبات', ('10', '12')), ('خصم 10%', 'خصم 10', ('%', '')),
                               ('كم سعره؟', 'كم /ثمنه/؟', ('سعره', 'ثمنه'))]:
            self.assertEqual(voice.differs(line, say), gap)

    def test_sent_lines_fall_back_to_the_approved_text(self):
        self.assertEqual(voice.spoken(['ألف.', 'باء.'], ['[sighs] ألف.', None]), ['[sighs] ألف.', 'باء.'])
        for say in (['ألف.'], ['ألف.\nباء.', 'باء.'], ['ألف.', 'تاء.']):
            with self.assertRaises(ValueError):
                voice.spoken(['ألف.', 'باء.'], say)


class Realign(unittest.TestCase):
    """يرجع التوقيت بنصّ ليس نصّنا، فيُردّ إليه كلمة مقابل كلمة، ويعمل عليه كل ما بعده كما كان."""
    LINES = ['ليش زبونك يختفي، بعد أول سؤال؟', 'لأن الردّ تأخّر.', 'جرّب لِنوميا شات.']
    SAID = ['[curious] ليش زبونك… يختفي بعد أول سؤال؟!', '[sighs] لأن الرَدّ — تأخّر. [short pause]', '[warmly] جرّب /linoːmja/ شات']

    def check(self, raw, out):
        text = '\n'.join(self.LINES)
        self.assertEqual(''.join(out['characters']), text)
        self.assertEqual({len(v) for v in out.values()}, {len(text)})
        self.assertTrue(all(a <= b for a, b in zip(out[A], out[B])) and all(a <= b for a, b in zip(out[A], out[A][1:])))
        for w in ('زبونك', 'يختفي', 'سؤال', 'لأن', 'تأخّر', 'شات'):
            self.assertEqual(when(out, w), when(raw, w), w)
        cues = voice.scene_cues(self.LINES, out)
        self.assertEqual([c['text'] for c in cues], self.LINES)
        # المشهد يتبدّل مع أول كلمة، والأول يظهر من أول إطار ولو سبق كلامه وسم
        self.assertEqual([c['startSec'] for c in cues], [0, when(raw, 'لأن')[0], when(raw, 'جرّب')[0]])
        self.assertEqual(when(out, 'ليش')[1], when(raw, 'ليش')[1])
        self.assertGreater(when(raw, 'ليش')[0], 0)
        with tempfile.TemporaryDirectory() as t:
            voice.export_cues(cues, raw[B][-1], 60, Path(t))
        self.assertTrue(voice.captions(out))

    def test_tags_come_back_among_the_letters(self):
        raw = timed('\n'.join(self.SAID))
        for given in (raw, dict(alignment=raw, normalized_alignment=None), dict(alignment=raw, normalized_alignment=timed('x'))):
            self.check(raw, voice.realign(self.LINES, given, self.SAID))

    def test_tags_were_dropped_from_the_letters(self):
        raw = silent_tags(timed('\n'.join(self.SAID)))
        self.assertNotIn('[', raw['characters'])
        self.check(raw, voice.realign(self.LINES, dict(alignment=raw, normalized_alignment=None), self.SAID))

    def test_only_the_normalised_timing_came_back_or_only_it_matches(self):
        raw = timed('\n'.join(self.SAID))
        for other in (None, {}, timed('كلام ثانٍ'), {'characters': ['x']}):
            self.check(raw, voice.realign(self.LINES, dict(alignment=other, normalized_alignment=raw), self.SAID))

    def test_a_phonetic_word_keeps_its_time_with_or_without_slashes(self):
        for said in (self.SAID, [s.replace('/', '') for s in self.SAID]):
            raw = timed('\n'.join(said))
            out = voice.realign(self.LINES, raw, self.SAID)
            self.assertEqual(when(out, 'لنوميا'), when(raw, '/linoːmja/' if '/' in said[2] else 'linoːmja'))
        with self.assertRaises(voice.Misaligned):
            voice.realign(self.LINES, raw)

    def test_text_that_did_not_change_keeps_every_letter(self):
        raw = timed('\n'.join(self.LINES))
        self.assertEqual(voice.realign(self.LINES, raw), raw)
        tagged = timed('[curious] ' + '\n[sighs] '.join(self.LINES))
        out = voice.realign(self.LINES, tagged)
        text = ''.join(tagged['characters'])
        self.assertEqual(out[A][1:5], tagged[A][text.index('ليش'):][1:5])
        self.assertEqual(out[B][:5], tagged[B][text.index('ليش'):][:5])

    def test_the_time_of_a_tag_belongs_to_no_word(self):
        out = voice.realign(['لا. نعم'], timed('لا. [laughs] نعم'))
        self.assertEqual((out[B][2], out[A][3], out[B][3], out[A][4]), (.15, .15, .65, .65))
        out = voice.realign(['لا.', 'نعم'], timed('لا [laughs].\nنعم'))
        self.assertEqual(voice.scene_cues(['لا.', 'نعم'], out)[0]['endSec'], .1)

    def test_marks_and_quotes_only_the_script_has(self):
        out = voice.realign(['«أو» كَم؟'], timed('أو… كم'))
        self.assertEqual(''.join(out['characters']), '«أو» كَم؟')
        self.assertEqual((out[A][0], when(out, 'أو'), when(out, 'كم')), (0, (0, .1), (.2, .3)))

    def test_a_cell_may_hold_more_than_one_letter(self):
        raw = {'characters': ['[pause]', ' ', 'لا', ' ', 'نعم.'], A: [0, .5, .6, .8, .9], B: [.5, .6, .8, .9, 1.3]}
        out = voice.realign(['لا نعم.'], raw)
        self.assertEqual((out[A][:2], out[B][:2], when(out, 'نعم')), ([0, .7], [.7, .8], (.9, 1.2)))

    def test_another_count_or_another_word_is_refused_with_its_place(self):
        for heard, line, words in [('ليش زبونك يختفي، بعد أول سؤال؟\nلأن تأخّر.\nجرّب لِنوميا شات.', 2, ('الردّ', 'تأخّر')),
                                   ('\n'.join(self.LINES) + ' الحين', 3, ('الحين',)), ('ليش زبونك يختفي، بعد أول سؤال؟', 2, ('لأن',)),
                                   ('\n'.join(self.LINES).replace('زبونك', 'عميلك'), 1, ('زبونك', 'عميلك'))]:
            with self.subTest(heard), self.assertRaises(voice.Misaligned) as err:
                voice.realign(self.LINES, timed(heard))
            self.assertIn(f'Line {line}:', str(err.exception))
            for w in words:
                self.assertIn(w, str(err.exception))
        for raw in (None, {}, dict(alignment=None, normalized_alignment=None), dict(characters=[]), dict(characters=['a'], **{A: [0], B: []})):
            with self.assertRaises(voice.Misaligned):
                voice.realign(self.LINES, raw)


class Film(unittest.TestCase):
    """من creative.json إلى التسجيل فالخطة، في مجلد مؤقّت ومحرّك مزيّف."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.r = Path(tmp.name).resolve()
        for k, v in (('ROOT', self.r), ('STATE', self.r / '.studio-local')):
            m = patch.object(meter, k, v); m.start(); self.addCleanup(m.stop)
        self.p = board.init('menu').parent
        self.edit = studio.new('menu', 'latte') / 'edit'
        lab.media('menu').mkdir()
        (lab.media('menu') / 'font.ttf').write_bytes(b'font')
        (lab.media('menu') / 'cup.png').write_bytes(b'cup')
        self.hooks = ['ليش الزبون يختفي؟', 'وين راح الزبون؟', 'كم زبون راح اليوم؟']
        self.lines = [self.hooks[0], 'سأل عن السعر، وما ردّ أحد.', 'جرّب القائمة الجديدة.']
        self.spec = dict(hooks=self.hooks, selected=1, reviewedHooks=[1, 2, 3], why='سؤال', idea='latte', visualReview=True,
                         scenes=[dict(line=t, visual='فنجان', shot='cup', title='قهوة', hold=1, privacyOK=True, rightsOK=True) for t in self.lines])
        self.save()
        with patch('tools.draft.probe', return_value={'streams': [dict(codec_type='video', width=540, height=960)]}):
            lab.update('menu', [
                dict(op='brand', name='تجربة', build='one', colors=['#271353', '#86F5DD'], audience='مقاهٍ', dialect='عربية', reviewed=True, font='font.ttf'),
                dict(op='shot', id='cup', feature='القائمة', proof='مثال', file='cup.png', build='one', seen=lab.today(), focus=None, rightsOK=True, privacyOK=True),
                dict(op='idea', id='latte', title='زبون يختفي', market='تجربة', angle='سؤال', seen=lab.today(), kind='question', evidence='تجربة'),
                dict(op='voice', id='pick', heard=True, ownerChoice=True, voice='speaker-one', model=V3, name='الراوي', dialect='خليجية', tone='دافئ', reason='اختيار المالك')])
        self.asked = []

    def save(self, **more):
        board.write(self.edit / 'creative.json', dict(self.spec, **more))

    def read(self):
        return json.loads((self.edit / 'creative.json').read_text(encoding='utf-8'))

    def give(self, say, **more):
        """ملف المدرّب، ثم apply. يعيد (رمز الخروج، ما طُبع)."""
        f = self.r / 'coach.json'
        f.write_text(json.dumps(dict(dict(guide=1, why='سؤال ثم تنهيدة', settings={'stability': .5}, say=say), **more), ensure_ascii=False), encoding='utf-8')
        return self.run_tool('apply', 'menu', 'latte', str(f))

    def run_tool(self, *args):
        with contextlib.redirect_stdout(io.StringIO()) as said:
            code = dt.main(list(args))
        return code, said.getvalue()

    SAY = ['[curious] ليش الزبون… يختفي؟', 'سأل عن السعر، [sighs] وما ردّ أحد.', None]

    def engine(self, change=lambda x: x):
        """محرّك مزيّف: صوت حقيقي الطول، ومحاذاة للنصّ الذي وصله بوسومه."""
        sound = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=4', '-f', 'mp3', '-'])

        def fake(text, vid, model, *_, both=False, **more):
            self.asked.append((text, model, more))
            align = timed(change(text), 3.8 / len(text))
            return sound, dict(alignment=align, normalized_alignment=None) if both else align, 31
        self.enterContext(patch.dict('os.environ', {'ELEVENLABS_API_KEY': 'test-only', 'ELEVENLABS_MODEL_ID': ''}))
        self.enterContext(patch.object(voice, 'synth', fake))

    def test_apply_writes_the_coach_direction_beside_the_line(self):
        code, said = self.give(self.SAY)
        self.assertEqual(code, 0, said)
        now = self.read()
        self.assertEqual([s['line'] for s in now['scenes']], self.lines)
        self.assertEqual([s.get('say') for s in now['scenes']], self.SAY)
        self.assertEqual(list(now['scenes'][0])[:2], ['line', 'say'])
        self.assertEqual(now['delivery'], dict(coach='studio-voice', guide=1, settings={'stability': .5}, why='سؤال ثم تنهيدة'))
        sent = len('\n'.join(s or line for s, line in zip(self.SAY, self.lines)))
        for text in (said, self.run_tool('show', 'menu', 'latte')[1]):
            self.assertIn(f'يُحسب من الرصيد {sent} حرفاً، والسطور وحدها {len(chr(10).join(self.lines))}', text)
            self.assertIn('موجَّه 2 من 3 · الوسوم 2', text)
        self.assertEqual(self.run_tool('check', 'menu', 'latte')[0], 0)
        self.assertEqual(self.give([None, None, '[warmly] جرّب القائمة الجديدة.'], settings={}, why='')[0], 0)
        self.assertEqual(self.read()['delivery'], dict(coach='studio-voice', guide=1))
        self.assertEqual([s.get('say') for s in self.read()['scenes']], [None, None, '[warmly] جرّب القائمة الجديدة.'])

    def test_apply_refuses_all_of_it_or_nothing(self):
        before = (self.edit / 'creative.json').read_bytes()
        for say, more, why in [(['ليش العميل يختفي؟', None, None], {}, '«الزبون»'), ([self.SAY[0], '[grinning] سأل عن السعر، وما ردّ أحد.', None], {}, 'لا يُؤدّى'),
                               (self.SAY, {'settings': {'stability': .4}}, 'eleven_v3'), (self.SAY, {'sayHook': 'كم الساعة؟'}, 'لا تطابق'), ([5, None, None], {}, 'نصّ')]:
            code, said = self.give(say, **more)
            self.assertEqual((code, (self.edit / 'creative.json').read_bytes()), (1, before), said)
            self.assertIn(why, said)
        for say, more in [(self.SAY[:2], {}), ('كلام', {}), (self.SAY, {'setings': {}}), (self.SAY, {'guide': 'one'})]:
            with self.assertRaises(ValueError):
                self.give(say, **more)
        self.assertEqual((self.edit / 'creative.json').read_bytes(), before)

    def test_the_opening_may_be_directed_in_either_place_but_not_in_both(self):
        chosen = '[surprised] ' + self.hooks[0]
        self.assertEqual(self.give([None, None, None], sayHook=chosen)[0], 0)
        said = self.run_tool('show', 'menu', 'latte')[1]
        self.assertIn(f'say   {chosen}', said)
        self.assertNotIn('بديلة', said)
        dry = reel.speech('menu', 'latte', 'take-01', None, False)
        self.assertEqual((dry['characters'], dry['directed']), (len('\n'.join(self.lines)) + len('[surprised] '), 1))
        self.assertIn(f"يُحسب من الرصيد {dry['characters']} حرفاً", said)
        self.assertEqual(self.give([None, None, None], sayHook=[None, None, '[curious] كم زبون راح اليوم؟'])[0], 0)
        self.assertIn('sayHook لافتتاحية بديلة   [curious] كم زبون', self.run_tool('show', 'menu', 'latte')[1])
        code, said = self.give(self.SAY, sayHook=chosen)
        self.assertEqual(code, 1)
        self.assertIn('توجيهان مختلفان', said)

    def test_apply_leaves_a_recorded_film_alone(self):
        (self.edit / 'take-01').mkdir()
        (self.edit / 'take-01/voice.mp3').write_bytes(b'x')
        with self.assertRaises(ValueError):
            self.give(self.SAY)
        self.assertNotIn('delivery', self.read())
        self.assertEqual(self.run_tool('apply', 'menu', 'latte', str(self.r / 'coach.json'), '--retake')[0], 0)

    def test_the_dry_run_counts_what_will_be_paid_for(self):
        plain = reel.speech('menu', 'latte', 'take-01', None, False)
        self.assertEqual(plain, dict(sent=False, provider='ElevenLabs', model=V3, characters=len('\n'.join(self.lines)), selected=True, name='الراوي', lang='ar'))
        self.give(self.SAY)
        dry = reel.speech('menu', 'latte', 'take-01', None, False)
        self.assertEqual((dry['characters'], dry['lineCharacters'], dry['directed'], dry['settings']),
                         (len('\n'.join(s or line for s, line in zip(self.SAY, self.lines))), plain['characters'], 2, {'stability': .5}))
        self.assertFalse((self.edit / 'take-01').exists())

    def test_what_the_engine_cannot_take_stops_before_a_request_is_noted(self):
        self.save(delivery=dict(settings={'speed': 1.1}))
        for do in (False, True):
            with self.assertRaises(ValueError):
                reel.speech('menu', 'latte', 'take-01', None, do)
        self.spec['scenes'][1]['say'] = 'سأل عن السعر، <break time="1s" /> وما ردّ أحد.'
        self.save()
        for do in (False, True):
            with self.assertRaises(ValueError) as err:
                reel.speech('menu', 'latte', 'take-01', None, do)
            self.assertIn('[pause]', str(err.exception))
        self.assertFalse((studio.project_dir('menu') / 'speech-requests').exists())

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_directed_recording_is_paid_once_and_timed_on_the_approved_text(self):
        self.engine()
        self.give(self.SAY)
        got = reel.speech('menu', 'latte', 'take-01', None, True)
        sent = [s or line for s, line in zip(self.SAY, self.lines)]
        self.assertEqual(self.asked, [('\n'.join(sent), V3, {'settings': {'stability': .5}})])
        take = self.edit / 'take-01'
        load = lambda n: json.loads((take / n).read_text(encoding='utf-8'))
        self.assertEqual((got['characters'], got['credits'], load('receipt.json')['settings']), (len('\n'.join(sent)), 31, {'stability': .5}))
        self.assertEqual((load('request.json')['said'], load('request.json')['lines']), (sent, self.lines))
        self.assertEqual(''.join(load('raw-timing.said.json')['alignment']['characters']), '\n'.join(sent))
        self.assertEqual(''.join(load('raw-timing.json')['characters']), '\n'.join(self.lines))
        self.assertEqual([c['text'] for c in load('timings.json')['cues']], self.lines)
        self.assertNotIn('[', (take / 'captions.srt').read_text(encoding='utf-8'))
        plan = reel.plan(lab.load('menu'), 'latte', 'cut', take='take-01')
        self.assertEqual(plan['audio']['signature'], load('receipt.json')['fingerprint'])
        again = reel.speech('menu', 'latte', 'take-02', None, True)
        self.assertTrue(again['reused'] and (self.edit / 'take-02/raw-timing.said.json').is_file())
        self.assertEqual(len(self.asked), 1)
        spec = self.read(); spec['scenes'][1]['say'] = 'سأل عن السعر… وما ردّ أحد.'
        board.write(self.edit / 'creative.json', spec)
        with self.assertRaises(ValueError):
            reel.plan(lab.load('menu'), 'latte', 'other', take='take-01')

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_a_film_without_direction_writes_the_files_it_always_wrote(self):
        self.engine()
        reel.speech('menu', 'latte', 'take-01', None, True)
        self.assertEqual(self.asked, [('\n'.join(self.lines), V3, {})])
        self.assertEqual(sorted(f.name for f in (self.edit / 'take-01').iterdir()),
                         ['captions.srt', 'raw-timing.json', 'receipt.json', 'request.json', 'timings.json', 'voice.mp3'])
        self.assertEqual(set(json.loads((self.edit / 'take-01/request.json').read_text())), {'provider', 'model', 'characters', 'fingerprint'})

    def test_two_films_recorded_at_the_same_time_both_enter_the_ledger(self):
        mine, theirs = lab.load('menu'), lab.load('menu')
        theirs['narrations']['other'] = {'video': 'tea', 'status': 'ready'}
        lab.save(theirs)
        reel.enter(mine, 'sig', {'video': 'latte', 'status': 'ready'})
        self.assertEqual({k: v['video'] for k, v in lab.load('menu')['narrations'].items()}, {'other': 'tea', 'sig': 'latte'})

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_timing_that_does_not_match_keeps_the_audio_and_is_mended_without_credits(self):
        self.engine(lambda text: text.replace('السعر', ''))
        self.give(self.SAY)
        with self.assertRaises(voice.Misaligned) as err:
            reel.speech('menu', 'latte', 'take-01', None, True)
        for part in ('Line 2', 'السعر', 'do not regenerate', 'delivery_text.py realign'):
            self.assertIn(part, str(err.exception))
        take = self.edit / 'take-01'
        self.assertEqual(sorted(f.name for f in take.iterdir()), ['raw-timing.said.json', 'receipt.json', 'request.json', 'voice.mp3'])
        self.assertEqual([x['status'] for x in lab.load('menu')['narrations'].values()], ['check'])
        self.assertTrue(reel.speech('menu', 'latte', 'take-01', None, True)['reused'])
        self.assertEqual(len(self.asked), 1)
        sent = json.loads((take / 'request.json').read_text(encoding='utf-8'))['said']
        board.write(take / 'raw-timing.said.json', dict(alignment=None, normalized_alignment=timed('\n'.join(sent), .04)))
        self.assertEqual(self.run_tool('realign', 'menu', 'latte', 'take-01')[0], 0)
        self.assertEqual([x['status'] for x in lab.load('menu')['narrations'].values()], ['ready'])
        self.assertEqual(len(reel.plan(lab.load('menu'), 'latte', 'cut', take='take-01')['timeline']), 3)
        with self.assertRaises(ValueError):
            self.run_tool('realign', 'menu', 'latte', 'take-01')

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_timing_of_an_unknown_shape_still_keeps_the_paid_audio(self):
        self.engine()
        self.give(self.SAY)
        broken = timed('\n'.join(s or line for s, line in zip(self.SAY, self.lines)))
        broken[A][20:] = [None] * (len(broken[A]) - 20)
        for n, reply in enumerate((None, dict(alignment=[1]), dict(alignment=broken)), 1):
            with patch.object(voice, 'synth', lambda *a, **k: (b'mp3', reply, 9)), self.assertRaises(voice.Misaligned):
                voice.generate(self.r / f'take-{n}', self.lines, 'speaker-one', V3, True, say=self.SAY)
            self.assertTrue((self.r / f'take-{n}/voice.mp3').is_file() and (self.r / f'take-{n}/receipt.json').is_file())

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_another_opening_carries_its_own_direction(self):
        self.engine()
        self.give(self.SAY)
        for do in (False, True):
            with self.assertRaises(ValueError) as err:
                reel.speech('menu', 'latte', 'take-02', 2, do)
            self.assertIn('sayHook', str(err.exception))
        self.assertEqual(self.asked, [])
        for hooks in ('[surprised] وين راح الزبون؟', [None, '[surprised] وين راح الزبون؟', None]):
            self.assertEqual(self.give(self.SAY, sayHook=hooks)[0], 0)
            self.assertEqual(reel.speech('menu', 'latte', 'take-02', 2, False)['directed'], 2)
        reel.speech('menu', 'latte', 'take-02', 2, True)
        self.assertTrue(self.asked[0][0].startswith('[surprised] وين راح الزبون؟\nسأل عن السعر، [sighs]'))
        self.assertEqual(reel.plan(lab.load('menu'), 'latte', 'cut-2', 2, 'take-02')['timeline'][0]['caption'], self.hooks[1])
        self.assertTrue(reel.speech('menu', 'latte', 'take-01', None, False)['characters'])

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_an_english_film_reaches_its_own_narrator_in_english(self):
        self.engine()
        board.write(self.p / 'voices.json', {'en': dict(voice='speaker-two', model=V4, name='Reader', locked=True)})
        lines = ['Where did they go?', 'They asked. No one answered.', 'Try the new menu.']
        for scene, line in zip(self.spec['scenes'], lines):
            scene['line'] = line
        self.spec['scenes'][1]['say'] = 'They asked… [sighs] No one answered.'
        self.save(lang='en', hooks=[lines[0], 'Who left?', 'Who came?'])
        self.assertEqual(self.run_tool('check', 'menu', 'latte')[0], 0)
        self.assertIn(f'Reader · {V4}', self.run_tool('show', 'menu', 'latte')[1])
        with contextlib.chdir(self.r):
            reel.speech('menu', 'latte', 'take-01', None, True)
        self.assertEqual(self.asked, [('Where did they go?\nThey asked… [sighs] No one answered.\nTry the new menu.', V4, {'lang': 'en'})])
        self.assertEqual([r['narrator'] for r in lab.load('menu')['narrations'].values()], ['Reader'])

    @unittest.skipUnless(MEDIA, 'FFmpeg needed')
    def test_dropping_a_scene_keeps_the_direction_of_the_rest(self):
        self.engine()
        self.give(self.SAY)
        reel.speech('menu', 'latte', 'take-01', None, True)
        with contextlib.redirect_stdout(io.StringIO()):
            trim_take.main('menu', 'latte', 'take-01', 'take-02', '1')
        self.assertEqual([s.get('say') for s in self.read()['scenes']], [self.SAY[0], None])
        self.assertEqual(reel.plan(lab.load('menu'), 'latte', 'cut', take='take-02')['audio']['file'], 'take-02/voice.mp3')
        self.assertEqual(json.loads((self.edit / 'take-02/receipt.json').read_text())['settings'], {'stability': .5})

    def test_the_film_builder_reads_the_words_and_not_the_tags(self):
        raw = voice.realign(self.lines, timed('\n'.join(s or line for s, line in zip(self.SAY, self.lines))))
        (self.r / 'studio-state/menu/family.json').write_text(json.dumps(dict(brand={'ar': 'تجربة'}, palette={}, url='', logo='l.png', logoOn='l.png')))
        (self.r / '.studio-local/projects/menu/library/l.png').write_bytes(bytes(16) + (1).to_bytes(4, 'big') * 2)
        board.write(self.edit / 'raw-timing.json', raw)
        spec = dict(scenes=[dict(line=x, caption=x) for x in self.lines])
        with patch.object(remotion_build, 'ROOT', self.r), patch.object(remotion_build, 'P', 'menu'):
            out = remotion_build.family(self.edit, spec, [], 'ar')
        self.assertEqual([[w['w'] for w in row] for row in out['words']], [line.split() for line in self.lines])
        self.assertNotIn('[', ''.join(p['t'] for p in out['phrases']))

    def test_the_english_copy_does_not_inherit_the_arabic_direction(self):
        self.give(self.SAY)
        rows = self.r / 'en.json'
        rows.write_text(json.dumps([dict(line=x, caption=x) for x in ('Where did they go?', 'No one answered.', 'Try it.')]))
        with patch.object(english, 'BASE', self.edit.parents[1]), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(english.main('latte', str(rows)), 0)
        copy = json.loads((self.edit.parents[1] / 'latte-en/edit/creative.json').read_text(encoding='utf-8'))
        self.assertNotIn('delivery', copy)
        self.assertFalse([s for s in copy['scenes'] if 'say' in s])

    def test_the_script_lint_stops_a_bad_direction_before_any_credit(self):
        def lint():
            with contextlib.chdir(self.r), contextlib.redirect_stdout(io.StringIO()) as said:
                return lint_copy.main('menu', 'latte'), said.getvalue()
        self.spec['scenes'][1]['shot'] = self.spec['scenes'][2]['shot'] = ''
        self.save()
        code, said = lint()
        self.assertEqual(code, 0, said)
        self.assertIn('فيلم بلا توجيه أداء', said)
        self.assertEqual(self.give(self.SAY)[0], 0)
        self.assertNotIn('توجيه أداء', lint()[1])
        spec = self.read(); spec['scenes'][1]['say'] = 'سأل عن السعر وما ردّ حد.'
        board.write(self.edit / 'creative.json', spec)
        code, said = lint()
        self.assertEqual(code, 1)
        self.assertIn('[رفض] مشهد 2 · say', said)


class Rules(unittest.TestCase):
    """قائمة وسوم واحدة، ولكل محرّك ما يفهمه."""
    LINE = 'ليش زبونك يختفي؟'

    def rows(self, say, model=V3, line=LINE):
        return dt.line_faults('هنا', line, say, model)

    def refused(self, say, model=V3, line=LINE):
        return [why for level, _, why, _ in self.rows(say, model, line) if level == 'رفض']

    def test_the_list_follows_the_official_guide(self):
        self.assertEqual(self.rows('[curious] ليش زبونك… [sighs] يختفي؟'), [])
        for tag in ('grinning', 'pacing', 'music', 'singing', 'sing-song', 'high-pitched', 'applause', 'interrupting', 'strong Syrian accent', 'بفضول', 'whisper', 'Curious', ' sighs', ''):
            self.assertTrue(self.refused(f'[{tag}] {self.LINE}'), tag)
            self.assertTrue(self.refused(f'[{tag}] {self.LINE}', V4), tag)
        self.assertIn('[whispers]', self.refused(f'[whisper] {self.LINE}')[0])
        every = [t for row in dt.BOOK['allowed'].values() for t in row]
        self.assertEqual(len(every), len(set(every)))
        self.assertFalse(set(every) & {t for row in dt.BOOK['refused'].values() for t in row})
        self.assertFalse([t for t in every if self.refused(f'[{t}] {self.LINE}')])

    def test_a_tag_that_changes_the_narrator_is_flagged(self):
        self.assertEqual([r[0] for r in self.rows(f'[childlike voice] {self.LINE}')], ['إنذار'])

    def test_two_tags_in_a_row_and_no_more(self):
        self.assertFalse(self.refused(f'[sad] [whispers] {self.LINE}'))
        self.assertTrue(self.refused(f'[sad] [softly][whispers] {self.LINE}'))
        self.assertTrue(self.refused(f'[sad]… [softly] — [whispers] {self.LINE}'))
        self.assertFalse(self.refused('[sad] ليش [softly] زبونك [whispers] يختفي؟'))

    def test_the_older_engine_reads_tags_aloud(self):
        self.assertFalse(self.refused('ليش زبونك… <break time="0.6s" /> يختفي؟', V2))
        for say in (f'[curious] {self.LINE}', 'ليش /zbuːnak/ يختفي؟', 'ليش <break time="4s" /> زبونك يختفي؟', 'ليش <break> زبونك يختفي؟'):
            self.assertTrue(self.refused(say, V2), say)
        for model, say in ((V2, f'[curious] {self.LINE}'), (V2, 'ليش /zbuːnak/ يختفي؟'), (V4, 'ليش <break time="1s" /> زبونك يختفي؟')):
            with tempfile.TemporaryDirectory() as t, self.assertRaises(ValueError):
                voice.generate(Path(t).resolve() / 'x', [self.LINE], 'voice-one', model, say=[say])
        self.assertTrue(self.refused('ليش <break time="1s" /> زبونك يختفي؟', V4))
        self.assertFalse(self.refused('ليش /zbuːnak/ يختفي؟', V4))

    def test_broken_markup_is_caught(self):
        for say in ('[curious ليش زبونك يختفي؟', 'ليش] زبونك يختفي؟', 'ليش *زبونك* يختفي؟', 'ليش زبونك/ يختفي؟', 'ليش /زبونك/ يختفي؟', 'ليش\nزبونك يختفي؟'):
            self.assertTrue(self.refused(say), say)
        self.assertFalse(self.refused('[pause] افتح 24/7…', line='افتح 24/7'))

    def test_phonetic_spelling_is_one_word_at_a_time(self):
        line = 'تعال على بيت القهوة اليوم'
        self.assertFalse(self.refused('تعال على /beːt/ /ilʔahwe/ اليوم', line=line))
        self.assertIn('لكل كلمة وحدها', ' '.join(self.refused('تعال على /beːt ilʔahwe/ اليوم', line=line)))

    def test_a_tag_in_the_script_itself_would_reach_the_screen(self):
        spec = dict(hooks=[self.LINE] * 3, selected=1, scenes=[dict(line=self.LINE), dict(line='[sighs] تعبت.')])
        self.assertIn(('رفض', 'line'), [(a, b) for a, b, *_ in dt.faults(spec, V3)])

    def test_a_mark_the_script_relied_on_may_not_vanish_unseen(self):
        line = 'جرّب لِنوميا شات'
        self.assertIn('لِنوميا', self.rows('جرّب لنوميا شات', line=line)[0][2])
        self.assertFalse(self.rows('[warmly] جَرّب لِنُوميا شات', line=line))
        self.assertTrue(lint_copy.bare_lam('جرّب لنوميا شات'))

    def test_a_film_full_of_tags_or_with_none_is_pointed_out(self):
        film = lambda *say, **more: dict(hooks=[self.LINE] * 3, selected=1, scenes=[dict(line=self.LINE, say=s) for s in say], **more)
        tell = lambda spec, **k: [(a, b) for a, b, *_ in dt.faults(spec, V3, **k)]
        busy = f'[curious] {self.LINE}'
        self.assertEqual(tell(film(busy, None, None)), [])
        self.assertEqual(tell(film(busy, busy, busy)), [('إنذار', 'التوجيه')])
        self.assertEqual(tell(film(None, self.LINE, None)), [('إنذار', 'التوجيه')])
        self.assertEqual(tell(film(None, None, None), recorded=True), [])
        self.assertEqual(tell(film(None, None, None, delivery={'settings': {'stability': 1}})), [])
        self.assertEqual(tell(film(None, None, None, delivery={'settings': {'speed': 1}}))[0], ('رفض', 'delivery.settings'))
        self.assertEqual(tell(film(busy, delivery='calm')), [('رفض', 'delivery')])


if __name__ == '__main__':
    unittest.main()
