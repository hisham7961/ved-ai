import contextlib, importlib.util, io, json, pathlib, tempfile, unittest
from unittest import mock

import alike


class Words(unittest.TestCase):
    """الكلمة داخل الكلمة: ما يجب أن يُمسَك، وما يخدع."""
    def setUp(self): self.book = alike.Dictionary({}, alike.owned(['اللقطة الأخيرة']))

    def names(self, text, strict=False): return {c.name for c in self.book.find(text, strict)}

    def test_vowels_prefixes_plurals_and_taa_marbuta(self):
        for t in ('قطة', 'القِطّة', 'قطّتي', 'وللقطط بيت', 'بالقطة', 'قطـــة', 'قطاوة الحارة', 'cats', 'Kitty'): self.assertIn('قطة', self.names(t), t)
        for t in ('شنطتها', 'شنطتين', 'شنط'): self.assertIn('شنطة', self.names(t), t)
        for t in ('مرآة', 'المراية', 'مرايا'): self.assertIn('مراية', self.names(t), t)
        for t in ('الأم', 'والأمّ', 'أمّك'): self.assertIn('الأم', self.names(t), t)

    def test_look_alikes_are_not_the_word(self):
        for t in ('لقطة قريبة', 'اللقطة', 'قطعة قماش', 'نقطة', 'category', 'scatter'): self.assertNotIn('قطة', self.names(t), t)
        self.assertNotIn('ورد', self.names('لون وردي')); self.assertIn('ورد', self.names('وردة حمراء'))
        self.assertNotIn('الشمس', self.names('دوّار شمس')); self.assertEqual(self.names('شمسيّة'), {'مظلّة'})
        self.assertNotIn('حمامة', self.names('حمّامات البيت')); self.assertIn('حمامة', self.names('كشّاش حمام'))
        self.assertNotIn('منبّه وساعة', self.names('الساعة تسعة')); self.assertIn('منبّه وساعة', self.names('ساعة حائط'))
        for t in ('قبل إدراج الردّ', 'تدور بالدرجات'): self.assertNotIn('جارور أو درج', self.names(t), t)
        self.assertIn('جارور أو درج', self.names('في أدراجه')); self.assertNotIn('قفل', self.names('إقفال الحساب')); self.assertNotIn('ورد', self.names('سؤال وردّ')); self.assertIn('ورد', self.names('باب ورد'))

    def test_a_word_that_means_something_else_in_its_phrase(self):
        """«طاولة القهوة» أثاث، و«يطلع الدرج» سُلّم لا جارور، و«كل محطّة» خطوة لا قطار. وما بين القوسين وحده يُخفى: النظّارة تبقى."""
        for text, yes, no in (('جلس على طاولة القهوة', '', 'قهوة'), ('القهوة على الطاولة', 'قهوة', ''), ('نظّارة شمس', 'نظّارة', 'الشمس'), ('نضّارة شمسيّة', 'نظّارة', 'مظلّة'), ('الولد يطلع الدرج', 'طفل', 'جارور أو درج'), ('طلع من الدرج', 'جارور أو درج', ''),
                              ('نصلّح كل محطّة', 'شرح على محطّات', 'قطار ومترو'), ('ناظر المحطّة يصفّر', 'قطار ومترو', ''), ('ولد مين إنت', '', 'طفل'), ('يكتب على لوحة المفاتيح', '', 'مفتاح'), ('لعبة الأكواب', '', 'دبدوب ولعبة')):
            got = self.names(text); self.assertTrue(not yes or yes in got, (text, got)); self.assertNotIn(no, got, text)

    def test_a_long_phrase_owns_its_words(self):
        """«مغسلة السيارات» مكان واحد: لا مغسلة وجه ولا سيارة. ومن وُجد وحده في الجملة نفسها يُعدّ، وحارس الليل حارس."""
        self.assertEqual(self.names('كنبة بمغسلة السيارات'), {'كنبة', 'مغسلة سيارات'}); self.assertIn('سيارة', self.names('وصلت السيارة لمغسلة السيارات')); self.assertNotIn('متجر', self.names('صاحب المحل ساكت')); self.assertIn('متجر', self.names('المحل فاضي'))
        self.assertNotIn('حمار', self.names('حمار وحشي')); self.assertIn('حارس', self.names('حارس الليل نعسان')); names = {c.name for c in self.book.all.values()}
        self.assertLessEqual({n for k, v in alike.ALSO.items() for n in (k, *v)}, names); self.assertLessEqual(set().union(*alike.TOGETHER), names)      # الاسم المكتوب خطأ لا يعمل ولا يشتكي

    def test_a_first_letter_that_belongs_to_the_word(self):
        names = lambda book, t: {c.name for c in book.find(t)}; blank, taught = alike.Dictionary({}, alike.owned([])), alike.Dictionary({}, alike.owned(['وصل الكفيل']))
        self.assertEqual(names(blank, 'لقطة واسعة'), set()); self.assertEqual(names(taught, 'كفيل البناية'), set()); self.assertEqual(names(taught, 'مشى كالفيل'), {'فيل'})      # «الكفيل» في نصوصنا علّمتها أن الكاف منها

    def test_what_a_drawing_says_it_lacks_is_not_there(self):
        self.assertNotIn('نظّارة', self.names('شمس بلا نظّارة', True)); self.assertIn('نظّارة', self.names('شمس بنظّارة', True))

    def test_asking_by_any_name_gives_the_same_thing(self):
        for w in ('القطة', 'بسّة', 'cat', 'قطتي'): self.assertEqual([c.name for c in self.book.ask(w)], ['قطة'], w)
        self.assertEqual([c.name for c in self.book.ask('ساعة')], ['منبّه وساعة']); self.assertEqual([c.name for c in self.book.ask('أم')], ['الأم'])
        self.assertFalse(self.names('مزهرية')); self.assertEqual(self.book.ask('مزهريّة')[0].name, 'مزهريّة'); self.assertTrue(self.names('ومزهريتها'))      # كلمة ليست في القاموس تُقبل كما كُتبت، وتُعرف بعدها

    def test_words_with_an_everyday_twin(self):
        """جنيه مصر ليس جنّياً، و«تنين» بالشامي اثنان، و«الفارة» للكمبيوتر. والتشبيه الإنجليزي ليس في الرسمة."""
        for t, no in (('ألف جنيه', 'جنّي'), ('تنين بس', 'تنّين'), ('حرّك الفارة', 'فأر'), ('الراعي الرسمي', 'راعي الغنم'), ('نسرين تسأل', 'نسر'), ('مسابقة على حسابنا', 'برنامج مسابقات'), ('الجرسون محتار', 'جرس')): self.assertNotIn(no, self.names(t), t)
        for t, yes in (('زرافات', 'زرافة'), ('عيواظ يرقص', 'كركوز ودمى متحرّكة'), ('قطعت الكهرباء', 'انقطاع الكهرباء'), ('الجرسون محتار', 'نادل'), ('جرسين', 'جرس')): self.assertIn(yes, self.names(t), t)
        self.assertNotIn('زرافة', self.names('he stands there like a giraffe', True)); self.assertIn('زرافة', self.names('a giraffe at the door', True)); self.assertIn('قطة', self.names('it looks like him. A cat enters', True))

    def test_every_word_belongs_to_one_thing(self):
        own = {}
        for c in alike.Dictionary().all.values():
            for w in c.words: self.assertIs(own.setdefault(alike.plain(w).lstrip('=?'), c), c, w)

    def test_the_private_file_adds_drops_and_mutes(self):
        book = alike.Dictionary({'synonyms': {'قطة': ['كديس'], 'حكّاية البحر': {'kind': 'نكتة', 'words': ['سندباد']}}, 'drop': ['هرّ'], 'mute': ['قطة المفاتيح', 'صورة (بطريق)']}, alike.owned([])); names = lambda t: {c.name for c in book.find(t)}
        self.assertEqual(names('كديس صغير'), {'قطة'}); self.assertEqual(names('سندباد راجع'), {'حكّاية البحر'}); self.assertEqual(names('هرّ'), set()); self.assertNotIn('قطة', names('قطة المفاتيح')); self.assertNotIn('بطريق', names('صورة بطريق')); self.assertIn('بطريق', names('بطريق في صورة'))


class Lines(unittest.TestCase):
    def test_openings_titles_and_closings(self):
        for line, ask, shape in (('ليش الباب مفتوح؟ الجواب بسيط.', 'ليش', 'سؤال من أول كلمة'), ('المطر نازل. وين المظلة؟', 'وين', 'جملة ثم سؤال'), ('كم مرة؟ مين حسبها؟', 'كم', 'سؤالان متتاليان'), ('عندك وقت؟', 'نعم أو لا', 'سؤال من أول كلمة'), ('اليوم نطبخ.', '', 'بلا سؤال')):
            o = alike.opening(line); self.assertEqual((o.ask, o.shape), (ask, shape), line)
        self.assertEqual(alike.opening('كَم مرّة نسيت؟').words, ['كم', 'مره'])
        self.assertIn('حتى فلان …', alike.forms('حتى الجبل تعب')); self.assertIn('كذا، مو كذا', alike.forms('بحر، مو مسبح')); self.assertEqual(alike.forms('يوم هادئ'), [])
        self.assertIn('خلّ كذا …', alike.forms('خلّي الباب مفتوح.', alike.CLOSES))

    def test_a_plain_title_is_not_a_formula(self):
        """«ألف مبروك» ليست عدداً، و«٧ الصبح:» ساعة، و«أنا مو طبّاخ» جملة عادية، وسؤالان متتاليان ليسا سؤالاً وجوابه."""
        for title, form in (('ألف مبروك للجيران', 'عدد + شيء (ثلاثة أسئلة)'), ('٧ الصبح: الفرن شغّال', 'عدد + شيء (ثلاثة أسئلة)'), ('عِشرة عمر', 'عدد + شيء (ثلاثة أسئلة)'), ('أنا مو طبّاخ', 'كذا، مو كذا'), ('هذا بيتي، لا أحد يدخله', 'كذا، مو كذا'),
                            ('وين صار القارب؟', 'كذا صار كذا'), ('كم بحّار؟ وكم مجداف؟', 'سؤال ثم جوابه'), ('مين وصل؟ يا هلا!', 'يا فلان')): self.assertNotIn(form, alike.forms(title), title)
        for title, form in (('سبع موجات', 'عدد + شيء (ثلاثة أسئلة)'), ('٣ موجات بلا صوت', 'عدد + شيء (ثلاثة أسئلة)'), ('الموجة مو جبل', 'كذا، مو كذا'), ('اسبح، لا تركض', 'كذا، مو كذا'), ('القارب صار مطبخ', 'كذا صار كذا'), ('كم بحّار؟ سبعة', 'سؤال ثم جوابه'), ('نام يا بحر', 'يا فلان')): self.assertIn(form, alike.forms(title), title)

    def test_counting_in_arabic(self):
        self.assertEqual([alike.many(n) for n in (1, 2, 3, 11, 100, 103)], ['فيلم واحد', 'فيلمان', '٣ أفلام', '١١ فيلماً', '١٠٠ فيلم', '١٠٣ أفلام']); self.assertEqual(alike.many(2, oblique=True), 'فيلمين')
        self.assertEqual(alike.spread(['أ', 'أ', 'ب']), 'أ ٢، ب ١'); self.assertTrue(alike.spread(list('ابتثجح')).endswith('ومشروعان آخران'))


CODE = """import {{R, C, type Ctx}} from './kit';
import {{puss}} from './zoo';
/* ─── مشهد فيه {what} ─── */
const {a}: Sc = (c) => G(0, 0, puss(c) + c.S('مرحبا', 'Hello'));
/* مركب ورقي في نهر */
const {b}: Sc = (c) => {{ const puss = C(0, 0, 5, '#000'); return R(0, 0, 9, 9, 1, '#fff') + puss; }};
export const {rec}: Record<string, Sc> = {{{a}, {b}}};
"""
ZOO = """/* وحدة الحيوانات */
/** القطّ نفسه نايم: مرساته أسفله. */
export const puss = (c: Ctx, t = 0) => G(0, 0, P('M0 0 C10 10 20 20 30 30 C40 40 50 50 60 60 C70 70 80 80 90 90 C10 10 20 20 30 30 C40 40 50 50 60 60Z', '#F2A33A') + C(10, 10, 4, '#000') + C(30, 10, 4, '#000') + c.p.ink);
"""


class Studio(unittest.TestCase):
    """استوديو صغير مخترع، لا شيء فيه من بياناتنا."""
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup); self.root = pathlib.Path(tmp.name)
        p = mock.patch.object(alike, 'ROOT', self.root); p.start(); self.addCleanup(p.stop)
        for f in (alike.speller, alike.called): f.cache_clear(); self.addCleanup(f.cache_clear)

    def put(self, path, data):
        f = self.root / path; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding='utf-8'); return f

    def film(self, project, video, *scenes, arts=(), **more):
        self.put(f'.studio-local/projects/{project}/videos/{video}/edit/creative.json', {'scenes': [{'title': t, 'line': l} for t, l in scenes], 'familyBeats': [{'art': a, 'tone': 'brand'} for a in arts], **more})

    def boats(self, project, video, **more):
        self.film(project, video, ('حتى البحر تعب', 'ليش القارب واقف؟ لأن المرساة نايمة.'), ('الملّاح والخريطة', 'الملّاح قلب الخريطة، والقارب دار حول المنارة.'), ('الشراع يعرف', 'خلّي الشراع مفتوح.'), **more)

    def strangers(self, n):
        """أفلام غريبة لكل منها كلماته، ليكون للكلمة النادرة معنى."""
        for i in range(n): a, b = ('غ' + 'بتثجحدرسشصضطعف'[i % 14] + x for x in ('ديس', 'روز')); self.film('shop-z', f'z{i}', (f'{a} و{b}', f'{a}، ثم {b}.'))

    def run_(self, *argv):
        out = io.StringIO()
        with contextlib.redirect_stdout(out): alike.main(list(argv))
        return out.getvalue()

    def test_an_empty_studio_answers_calmly(self):
        self.assertIn('لم يظهر في أي فيلم', self.run_('used', 'قطة')); self.assertIn('لا أفلام بعد', self.run_('tired')); self.assertIn('لم أجد', self.run_('film', 'shop', 'one'))
        self.assertIn('جديدة عندنا', self.run_('idea', 'سلحفاة توصل الطلبات')); self.assertIn('لا مشاهد مرسومة', self.run_('drawings')); self.assertEqual(list(self.root.rglob('*')), [])

    def test_a_translation_a_retake_and_the_store_twin_are_one_work(self):
        for p, v, more in (('lynomia-stores', 'boat', {}), ('storesyria', 'boat', {}), ('lynomia-stores', 'boat-en', {'lang': 'en', 'translatedFrom': 'boat'}), ('lynomia-stores', 'boat-v2', {})): self.boats(p, v, arts=('sail', 'sea', 'end'), **more)
        self.film('other', 'garden', ('شجرة وظلّ', 'مين زرع الشجرة؟ الجدّ زرعها.'), ('ظلّ طويل', 'والظلّ صار أطول من البيت.'))
        self.film('other', 'garden-en', ('A tree', 'Who planted the tree?'), lang='en')
        s = alike.Studio(); self.assertEqual(sorted(w.base for w in s.works), ['boat', 'garden']); boat = next(w for w in s.works if w.base == 'boat'); self.assertEqual((boat.projects, len(boat.films)), (('lynomia-stores', 'storesyria'), 4))
        for p, v in (('lynomia-stores', 'boat-en'), ('storesyria', 'boat')):
            say = self.run_('film', p, v); self.assertIn('لا يشبه عملاً بعينه', say); self.assertIn('ولا تُحسب', say)
        self.assertIn('بطل في فيلم واحد', self.run_('used', 'قارب'))

    def test_who_is_a_hero_and_who_only_passes_by(self):
        """القطة رفيقة الفيلم بطلة وإن لم تُذكر، والفانوس في يد صاحبها لا. وفيلم لقطات الشاشة المُسلَّم لا أبطال فيه، والسكربت الذي لم يُرسم بعد له أبطاله."""
        scene = "/* مشهد هادئ */\nconst {}: Sc = (c) => G(0, 0, R(0, 0, 9, 9, 1, '#fff') /* قطة تمشي . فانوس صغير */);\n"; names = ('calmone', 'calmtwo', 'calmthree')
        self.put('motion/src/family/calm.ts', ''.join(map(scene.format, names)) + f"export const CALM: Record<string, Sc> = {{{', '.join(names)}}};\n")
        self.film('shop-a', 'calm', ('ليل', 'مين صاحي؟'), ('نهار', 'الكل.'), ('مساء', 'تصبحون على خير.'), arts=names)
        for v in ('screens', 'written'): self.film('shop-b', v, ('مفتاح الردود', 'وين المفتاح؟ فوق.'))
        self.put('studio-state/shop-b/receipts/screens/one.json', {'checkedAt': '2026-01-05T10:00:00Z'})
        s = alike.Studio(); lead = {w.base: {c.name for c in s.leads(w)} for w in s.works}; self.assertEqual(lead, {'calm': {'قطة'}, 'screens': set(), 'written': {'مفتاح'}})
        self.assertIn('خلفية', self.run_('used', 'فانوس')); say = self.run_('used', 'مفتاح'); self.assertIn('بطل في فيلم واحد، ومذكور في فيلم واحد لقطات شاشة', say)

    def test_dates_come_from_the_delivery_and_a_late_translation_is_not_a_new_film(self):
        """التاريخ يوم التسليم لا يوم آخر لمسة على الملف، والأحدث يُعرف بأول نسخة منه."""
        for v, title, line, more in (('old', 'بطيخة بالسطل', 'كم وحدة بالسطل؟', {}), ('old-en', 'The melon', 'How many?', {'lang': 'en', 'translatedFrom': 'old'}), ('mid', 'القارب رجع', 'مين ركب فيه؟', {}), ('new', 'المجداف', 'مين سرقه؟', {})): self.film('shop-a', v, (title, line), ('ثاني', 'والباقي نام.'), **more)
        for v, at in (('old', '03T08'), ('mid', '03T09'), ('new', '03T10'), ('old-en', '04T09')): self.put(f'studio-state/shop-a/receipts/{v}/one.json', {'verifiedAt': f'2026-01-{at}:00:00+00:00'})
        self.assertIn('آخرها ٢٠٢٦-٠١-٠٣', self.run_('used', 'قارب')); self.assertIn('آخرها ٢٠٢٦-٠١-٠٤', self.run_('used', 'بطيخة')); self.assertIn('«مين» · ٢', self.run_('tired', '--last', '2'))

    def test_pictures_are_known_by_their_texts_and_by_the_registry(self):
        """عنوان الصورة في السجلّ يكفي ليُعرف بطلها. والبوستر وستوريه مرة واحدة، والإنجليزي وغلاف الفيلم وملفّ لا صور فيه لا تُعدّ."""
        self.put('studio-state/images.json', [{'project': 'shop-a', 'kind': k, 'title': title, **more} for k, title, more in (('poster', 'الأرنب سبق الكل', {}), ('story', 'الأرنب سبق الكل', {}), ('poster', 'The rabbit won', {'lang': 'en'}), ('cover', 'أرنب الغلاف', {}))])
        self.put('studio-state/shop-b/work/new-images-1.json', {'title': 'دفعة جديدة', 'action': 'بوستر فيه سلحفاة على درّاجة'}); self.put('studio-state/shop-b/work/note-1.json', {'title': 'بحث', 'action': 'أرنب في ملفّ لا صور فيه'})
        self.assertEqual([x.text for x in alike.pictures() if 'رنب' in x.text], ['الأرنب سبق الكل']); self.assertIn('في الصور · «الأرنب سبق الكل»', self.run_('used', 'أرنب')); self.assertIn('دفعة جديدة', self.run_('used', 'سلحفاة'))

    def test_an_idea_already_told_by_a_delivered_picture_is_called_out(self):
        """عنوان صورة مسلَّمة يقول الفكرة نفسها: للمشروع وتوأمه «سبق عملها»، ولغيرهما خبر، والقريب يُفتح قبل الكتابة."""
        post = lambda project, name, title: self.put(f'studio-state/{project}/posts/{name}.json', {'kind': 'image', 'item': name, 'updatedAt': '2026-12-24', 'cover': {'title': title}, 'platforms': {'instagram': {'alt': 'أرض بلاط وفوقها خطّ أبيض'}}})
        post('shop-a', 'rabbit-poster', 'الأرنب سبق السلحفاة، ووصل نايم'); post('shop-a', 'rabbit-story', 'الأرنب سبق السلحفاة، ووصل نايم'); post('storesyria', 'lantern-poster', 'الفانوس مطفي، والحارس صاحي')
        for i, x in enumerate(('القنفذ يعدّ النجوم', 'البومة تقرأ الجريدة', 'السلّم أقصر من الشجرة', 'الجرس بلا صوت')): post('shop-z', f'z{i}', x)
        ask = lambda project, line, **more: self.run_('idea', str(self.put('one.json', {'project': project, 'line': line, **more})))
        same = ask('shop-a', 'الأرنب سبق السلحفاة ووصل نايم، تحت شجرة كبيرة وقمر أصفر'); self.assertIn('سبق عملها صورة: «الأرنب سبق السلحفاة، ووصل نايم»', same); self.assertIn('rabbit-poster · 2026-12-24', same)
        other = ask('shop-b', 'الأرنب سبق السلحفاة ووصل نايم'); self.assertNotIn('سبق عملها', other); self.assertIn('قيلت لمشروع آخر: «الأرنب سبق السلحفاة', other)
        self.assertIn('سبق عملها صورة: «الفانوس مطفي', ask('lynomia-stores', 'الفانوس مطفي والحارس صاحي'))      # توأما المتاجر نصّ واحد
        near = ask('shop-a', 'السلحفاة سبقت، والأرنب نايم عند الباب'); self.assertNotIn('سبق عملها', near); self.assertIn('عنوان صورة قريب، افتحه قبل الكتابة: «الأرنب سبق السلحفاة', near)
        new = ask('shop-a', 'القطار تأخّر، والمحطّة نايمة'); self.assertNotIn('سبق عملها', new); self.assertNotIn('عنوان صورة قريب', new)
        side = self.run_('idea', str(self.put('wave.json', {'films': [{'project': 'shop-a', 'video': 'train', 'scenes': [{'title': 'القطار تأخّر', 'line': 'مين نسي المحطّة؟'}]}], 'posters': [{'project': 'shop-a', 'title': 'الأرنب سبق السلحفاة ووصل نايم'}]})))
        self.assertIn('تشبه عملاً عندنا', side); self.assertIn('سبق عملها: «الأرنب سبق السلحفاة', side)

    def test_openings_that_name_the_same_person_and_first_titles_that_ask(self):
        self.film('shop-a', 'one', ('وين راح؟', 'وين راح الشرطي؟'), ('باب', 'الباب مفتوح.')); self.film('shop-b', 'two', ('مين دقّ؟', 'مين دقّ على الشرطي؟'), ('درب', 'الدرب طويل.')); self.film('shop-c', 'three', ('حتى الغيم تعب', 'ليش الغيم واقف؟'), ('سؤال؟', 'والريح نامت.'))
        say = self.run_('tired'); self.assertRegex(say.split('ما تذكره الجملة الأولى')[1].split('صيغ')[0], 'شرطي · ٢'); self.assertIn('وعنوان المشهد الأول سؤال في ٢ من ٣', say)

    def test_never_seen_is_not_the_same_as_seen_behind_and_the_eye_may_add_a_note(self):
        """«لم يرد قط» لما لم يُكتب ولم يُرسم. والأرنب في الخلفية ورد. وما عُدّ بالعين يُكتب ملاحظة في الملف الخاص."""
        self.put('motion/src/family/calm.ts', "/* حديقة الجدّ */\nconst yard: Sc = (c) => G(0, 0, R(0, 0, 9, 9, 1, '#fff') /* أرنب بعيد */);\nexport const CALM: Record<string, Sc> = {yard};\n")
        self.film('shop-a', 'calm', ('ليل', 'مين صاحي؟'), arts=('yard',)); self.put('studio-state/studio-overview/alike.json', {'notes': {'شيء له وجه': 'سبعة من تسعة، عُدّت بالعين'}})
        row = next(l for l in self.run_('tired').splitlines() if l.strip().startswith('حيوانات')); never, behind = row.split('في الخلفية فقط'); self.assertIn('جمل', never); self.assertNotIn('أرنب', never); self.assertIn('أرنب', behind)
        self.assertIn('شيء له وجه: سبعة من تسعة', self.run_('tired')); say = self.run_('used', 'له وجه'); self.assertIn('ملاحظة: سبعة من تسعة', say); self.assertIn('الواقع أكثر', say)

    def test_a_title_above_the_props_describes_the_scene_that_follows_them(self):
        """«١ · السرير حصان» فوق أدوات المشهد: الشرح للمشهد، لا لأول أداة تحته ولا لمن استعارها."""
        self.put('motion/src/family/bed.ts', "/* ١ · السرير حصان صبور. */\n/** شرّابة. */\nconst tassel = (k: string) => P('M0 0', k, 4);\nconst bed: Sc = (c) => G(0, 0, tassel('#111'));\n/* ─── ٢ · آخر الليل ─── */\nconst lamp = (k: string) => P('M1 1', k, 4);\nconst view: Sc = (c) => G(0, 0, lamp('#222') + tassel('#333'));\nexport const BED: Record<string, Sc> = {bed, view};\n")
        self.film('shop-a', 'sleep', ('مساء', 'مين نعسان؟'), ('صباح', 'طلع النهار.'), arts=('bed', 'view')); s = alike.Studio()
        self.assertIn('حصان', s.art['bed'].doc); self.assertIn('آخر الليل', s.art['view'].doc); self.assertNotIn('حصان', s.art['view'].doc + ' '.join(s.art['view'].tools)); self.assertEqual(s.art['view'].tools, ['lamp', 'شرّابة'])
        say = self.run_('used', 'حصان'); self.assertIn('بطل في فيلم واحد', say); self.assertIn('المشهد ١ · «مساء» (bed)', say)

    def test_twins_with_other_names_join_by_their_drawings_and_strangers_do_not(self):
        self.boats('lynomia-stores', 'boat', arts=('sail', 'sea', 'end')); self.boats('storesyria', 'harbour', arts=('sail', 'sea', 'bye')); self.boats('shop-a', 'boat', arts=('sail2', 'sea2', 'end2'))
        self.assertEqual(len(alike.Studio().works), 2)

    def test_the_same_story_in_two_projects_is_called_out_with_what_is_shared(self):
        self.boats('shop-a', 'boat'); self.boats('shop-b', 'sailor')
        for i, w in enumerate(('خبز وفرن', 'مطر وشبّاك', 'درس ومدرسة', 'نجّار وخشب')): self.film('shop-c', f'v{i}', (w, f'عندك {w}؟ الجواب عند الجيران.'), (w + ' من جديد', 'والباقي حكاية ثانية.'))
        say = self.run_('film', 'shop-a', 'boat'); self.assertIn('قريب من عمل عندنا', say); self.assertIn('shop-b', say); self.assertIn('حتى فلان', say); self.assertIn('ملاح', say)
        same = self.run_('idea', 'الملّاح نايم، والقارب يدور حول المنارة، والخريطة مقلوبة'); self.assertIn('sailor', same); new = self.run_('idea', 'سلحفاة تفتح ورشة ساعات'); self.assertIn('لا يشبه عملاً بعينه', new); self.assertIn('سلحفاة', new.split('لم يرد في أفلامنا')[1])
        self.assertIn('لا يشبه عملاً بعينه', self.run_('idea', 'نجّار أحمر'))      # كلمة واحدة نادرة ترفع الدرجة ولا تصنع تكراراً

    def test_one_studio_answers_many_questions(self):
        """سؤال ثانٍ على الاستوديو نفسه عن كلمة ليست في القاموس لا يأخذ جواب ما قبلها."""
        self.boats('shop-a', 'boat'); self.film('shop-b', 'vase', ('مزهرية جدّتي', 'مين كسر المزهرية؟')); s = alike.Studio(); self.assertIn('boat', alike.used(s, ['قارب'])); self.assertIn('vase', alike.used(s, ['مزهرية']))

    def test_a_crowd_of_heroes_is_nobody_in_particular(self):
        """فيلم فيه عشرات الأبطال يلتقي بالجميع صدفةً: الشراكة نفسها أخفّ حين يكثرون."""
        self.boats('shop-a', 'boat'); s = alike.Studio(); t = s.index.traits[0]; crowd = {c for c in s.book.all.values() if c.kind == 'شيء'}
        big = alike.Box(**{**vars(t), 'tally': {**t.tally, **{c: 1 for c in crowd}}, 'leads': t.leads | crowd}); few, lots = s.compare(t, t).cast, s.compare(big, big).cast
        with mock.patch.object(alike, 'CROWD', 10 ** 6): self.assertEqual(s.compare(t, t).cast, few); self.assertLess(lots, s.compare(big, big).cast / 1.5)

    def test_one_shared_word_is_one_thing_and_no_kinship(self):
        self.boats('shop-a', 'boat'); s = alike.Studio(); idea = lambda q: alike.Box(scenes=[alike.Box(n=0, title='', line=q, brief=q, art='', tone='')], arts=set(), projects=('',))
        def meet(q): w = idea(q); w.main = w; return s.compare(s.traits(w), s.index.traits[0], guest=s.traits(w).words)
        self.strangers(14)
        for i in range(3): self.film('shop-c', f'sad{i}', ('زعلان', f'مين زعلان اليوم؟ صاحب الدكّان {i}.'))
        self.film('shop-d', 'both', ('قارب زعلان', 'مين زعلان؟ صاحب القارب.')); again = alike.Studio(); w = idea('قارب زعلان'); w.main = w; t = again.traits(w); r = again.compare(t, next(x for f, x in zip(again.works, again.index.traits) if f.base == 'both'), guest=t.words)
        self.assertEqual(len(r.words), 2); self.assertEqual(alike.things(r), 1)      # «زعلان» في كل مكان، فلا يُعدّ شيئاً مشتركاً
        self.assertEqual(alike.things(meet('قارب أحمر')), 1); self.assertEqual(alike.things(meet('قارب وخريطة ومنارة')), 3); self.assertEqual(s.spelt('خريطه'), 'خريطة'); self.assertEqual(s.spelt('مناره'), 'منارة')

    def test_two_names_of_one_thing_are_one_thing(self):
        """العرس وعروسه شيء واحد: فكرة بسطر فيها الاسمان لا تصير نسخة عن كل فيلم فيه زفاف."""
        self.film('shop-a', 'ring', ('العرس بلا خاتم', 'مين ضيّع خاتم العرس؟ العروس عم تدوّر.'), ('والعروس ساكتة', 'الخاتم بجيب الجار.')); self.boats('shop-b', 'boat'); s = alike.Studio()
        w = alike.Box(scenes=[alike.Box(n=0, title='', line=q, brief=q, art='', tone='') for q in ['عرس فوق السطح، والعروس نسيت السلّم']], arts=set(), projects=('',)); w.main = w; r = s.compare(s.traits(w), next(t for f, t in zip(s.works, s.index.traits) if f.base == 'ring'), guest=s.traits(w).words)
        self.assertEqual(len(r.props), 1); self.assertEqual(alike.things(r), 1); self.assertNotIn('ring', self.run_('idea', 'عرس فوق السطح، والعروس نسيت السلّم'))

    def test_the_shops_own_trade_is_not_a_repetition(self):
        """متجر بضاعته القوارب: القارب في كل أفلامه، فلا يُحسب على فكرته الرابعة. ومن أخذه من غير بضاعته يُقال له. واسم المشروع قبل النقطتين يكفي."""
        self.put('studio-state/shop-a/board.json', {'name': 'متجر القوارب'})
        for v, (a, b) in {'oar': ('مجداف', 'خبز'), 'rain': ('مطر', 'مظلّة'), 'price': ('حصّالة', 'جار')}.items(): self.film('shop-a', v, (f'{a} وقارب', f'مين نسي القارب؟ جنبه {b}.'), (f'{b} من جديد', f'القارب مليان {a}.'))
        self.film('shop-b', 'pier', ('الرصيف نعسان', 'قارب، وفانوس، وصفّارة.')); self.strangers(14); s = alike.Studio(); self.assertEqual({c.name for c in s.index.trade['shop-a']}, {'قارب'}); self.assertFalse(s.index.trade['shop-b'])
        own, other = self.run_('idea', 'متجر القوارب: قارب نايم فوق خزانة'), self.run_('idea', str(self.put('i.json', {'project': 'shop-b', 'line': 'قارب نايم فوق خزانة'})))
        self.assertIn('شغل المشروع نفسه، لا يُعدّ تكراراً: قارب', own); self.assertIn('متجر القوارب', own.splitlines()[0]); self.assertNotIn('قارب (', own); self.assertNotIn('شغل المشروع', other); self.assertIn('قارب (٣)', other)
        self.assertEqual(alike.home('القوارب: قارب نايم', ['shop-a', 'shop-b']), ('shop-a', 'قارب نايم')); self.assertEqual(alike.home('shop-b: قارب', ['shop-a', 'shop-b']), ('shop-b', 'قارب'))
        w = alike.Box(scenes=[alike.Box(n=0, title='', line=q, brief=q, art='', tone='') for q in ['قارب نايم']], arts=set(), projects=('',)); w.main = w; t = s.traits(w); oar = next(t for f, t in zip(s.works, s.index.traits) if f.base == 'oar')
        for project, counts in (('', False), ('shop-a', False), ('shop-b', True)): r = s.compare(t, oar, project, 'shop-a', guest=t.words); self.assertEqual(('قارب' in {c.name for c in r.props}, any('قارب' in k for k in r.words)), (counts, counts), project)
        self.put('studio-state/shop-c/board.json', {'name': 'ورشة القوارب'}); self.assertEqual(alike.home('القوارب: قارب نايم', ['shop-a', 'shop-b', 'shop-c']), ('', 'القوارب: قارب نايم')); self.assertEqual(alike.home('ورشة القوارب: قارب', ['shop-a', 'shop-c'])[0], 'shop-c')      # اسمان يشتركان في كلمة: لا نخمّن
        for text in ('المشكلة: قارب نايم', 'قارب نايم', 'الساعة ١٠:٣٠ والقارب نايم'): self.assertEqual(alike.home(text, ['shop-a', 'shop-b']), ('', text))
        self.assertIn('شغل المشروع نفسه', self.run_('film', 'shop-a', 'oar'))

    def test_idea_files_banks_and_scripts(self):
        self.boats('shop-a', 'boat'); f = self.put('ideas.json', {'ideas': {'one': {'title': 'قارب ومنارة', 'angle': 'الملّاح ينام'}, 'two': {'title': 'قنفذ في المصعد'}}}); say = self.run_('idea', str(f)); self.assertIn('one', say); self.assertIn('قنفذ', say)
        f = self.put('script.json', {'scenes': [{'title': 'حتى القنفذ', 'line': 'ليش المصعد واقف؟', 'visual': 'قنفذ في مصعد'}]}); self.assertIn('المصعد', self.run_('idea', str(f)))
        # ملف كاتب فيه عدّة أفلام: كل فيلم وحده باسم مشروعه، وكلامه في ar، ووصف رسمته إنجليزي في idea
        film = lambda video, ar, idea: {'project': 'shop-b', 'video': video, 'scenes': [{'ar': ar, 'en': 'The kettle sings', 'idea': idea}]}
        say = self.run_('idea', str(self.put('wave.json', {'films': [film('kettle', 'مين نسي الإبريق عالنار؟', 'An owl flips the kettle'), film('porter', 'العتّال ضيّع حبله', 'A porter under crates')]})))
        self.assertEqual(say.count('الحكم'), 2); self.assertIn('shop-b · kettle', say); self.assertIn('العتال', say.split('porter')[1]); self.assertIn('بومة', say.split('porter')[0]); self.assertNotIn('kettle sings', say); self.assertNotIn('crates', say)
        with self.assertRaises(SystemExit) as e: self.run_('idea', str(self.root / 'missing.json'))
        self.assertIn('لا يوجد ملف', str(e.exception)); f.write_text('{')
        with self.assertRaises(SystemExit): self.run_('idea', str(f))

    def test_two_ideas_in_one_file_that_meet_and_new_words_said_once(self):
        """فكرتان في ملف واحد بحكاية واحدة تُذكران، إلا التوأمين. والكلمة الجديدة تُكتب مرة، والفعل المعروف بضمير آخر ليس جديداً."""
        self.film('shop-c', 'rain', ('الجار والمطر', 'مين ينزل السلّم؟ الجار بصوته العالي.')); tale = lambda p, w: {'project': p, 'line': f'قنفذ يحضن بالوناً {w}'}
        ideas = lambda *who: self.run_('idea', str(self.put('ideas.json', {f'{p}-{i}': tale(p, w) for i, (p, w) in enumerate(who)})))
        say = ideas(('shop-a', 'عند الباب'), ('shop-b', 'فوق السطح')); self.assertIn('أفكار هنا تلتقي', say); met = say.split('تلتقي')[1]; self.assertIn('shop-a-0', met); self.assertIn('shop-b-1', met); self.assertIn('قنفذ', met)
        self.assertNotIn('تلتقي', ideas(('lynomia-stores', 'عند الباب'), ('storesyria', 'فوق السطح'))); self.assertNotIn('تلتقي', self.run_('idea', 'قنفذ يحضن بالوناً'))
        same = [{'id': 'one-text', **tale(p, 'عند الباب')} for p in ('lynomia-stores', 'storesyria')] + [{'id': 'other', **tale('shop-a', 'فوق السطح')}]
        self.assertEqual(len(self.run_('idea', str(self.put('ideas.json', same))).split('فيما بينها')[1].strip().splitlines()), 1)      # نصّ التوأمين مع ثالث: مرة واحدة
        # فكرتان من ملفين، ونصّان، وكلمات بلا علامتي تنصيص
        a, b = self.put('a.json', [tale('shop-a', 'عند الباب')]), self.put('b.json', [tale('shop-b', 'فوق السطح')]); self.assertIn('تلتقي', self.run_('idea', str(a), str(b)))
        say = self.run_('idea', 'قنفذ يحضن بالوناً عند الباب', 'قنفذ يحضن بالوناً فوق السطح'); self.assertIn('الفكرة ١ والفكرة ٢', say); say = self.run_('idea', 'قنفذ', 'يحضن', 'بالوناً'); self.assertEqual(say.count('الحكم'), 1); self.assertIn('قنفذ يحضن بالونا', say)
        # بطل واحد عادي مشترك ليس لقاء، ولا كلمات الوصل، ولا الكلمة التي الملف كله عنها. وبطل لم نرسمه قطّ لقاء ولو كان وحده
        one = lambda *lines: self.run_('idea', str(self.put('ideas.json', {f'i{i}': {'project': f'shop-{i}', 'line': x} for i, x in enumerate(lines)})))
        self.assertNotIn('تلتقي', one('جار يصبغ', 'جارة تطبخ')); self.assertIn('تلتقي', one('ديناصور يصبغ', 'ديناصور يطبخ')); self.assertNotIn('تلتقي', one('راحت معها وهي زعلانة', 'رجعت معها وهي مبسوطة')); self.assertIn('تلتقي', one('مهرجان الطوابع بالساحة', 'طوابع مهرجان المدينة'))
        self.assertNotIn('تلتقي', one(*[f'مهرجان {x} والكرنفال' for x in ('الصابون', 'الزعتر', 'الطوابع', 'الأقفال')]))
        long = 'الرجل واقف قدام بيته وماسك كيس أبيض ويسأل عن الطريق ويرجع يسأل مرة ثانية {} ويضحك'; self.assertNotIn('تلتقي', one(long.format('عن المهرجان والطوابع'), 'البنت راكضة ورا أخوها بيدها عصير ومعها ورقة صغيرة فيها طلبات كثيرة عن الطوابع والمهرجان وتغني'))      # كلمتان في نصّين طويلين صدفة
        new = self.run_('idea', 'فرزت السمبوسة وفرزته سمبوسة، ننزل والصوت عالي quokka').split('لم يرد في أفلامنا')[1].splitlines()[0]; self.assertEqual((new.count('فرزت'), new.count('سمبوسة')), (1, 1)); self.assertNotIn('ننزل', new); self.assertNotIn('الصوت', new); self.assertNotIn('quokka', new); self.assertNotIn('بطل', self.run_('idea', 'كادر أول: البطلة قنفذ خجول').split('لم يرد في أفلامنا')[1])

    def test_a_writers_notes_are_not_the_story(self):
        """دليل الكاتب وتحفّظه ليسا من الحكاية. وبوستراته تُذكر إن اقتربت من فيلم. والبطل الذي اختاره كاتبان يتقدّم."""
        self.boats('shop-a', 'boat')
        for i, w in enumerate(('خبز وفرن', 'مطر وشبّاك', 'درس ومدرسة')): self.film('shop-c', f'v{i}', (w, f'عندك {w}؟ الجواب عند الجيران.'), (w + ' من جديد', 'والباقي حكاية ثانية.'))
        a = self.put('a.json', {'films': [{'name': 'tall-one', 'angle': 'زرافة عند باب المطعم، والقارب محتار', 'hook': 'مين أطول زبون؟', 'proof': 'سلحفاة في صفحة الدليل', 'risk': 'قنفذ قد يزعج', 'packs': ['علبة ديناصور']}],
                                'posters': [{'title': 'حتى الملّاح نايم', 'picture': 'قارب ومنارة وخريطة، والملّاح نايم'}, {'title': 'فستان أخضر', 'picture': 'فستان على حبل غسيل'}], 'dropped': ['بومة قديمة']})
        b = self.put('b.json', {'films': [{'name': 'slow-one', 'hook': 'مين عند باب المطعم؟', 'joke': 'القارب محتار بالحساب'}, {'name': 'long-neck', 'hook': 'وين راس الزرافة؟', 'joke': 'رقبتها طالعة من المدخنة'}]})
        say = self.run_('idea', str(a), str(b)); self.assertIn('tall-one · «مين أطول زبون', say)
        for w in ('سلحفاة', 'قنفذ', 'ديناصور', 'بومة', 'فستان'): self.assertNotIn(w, say)
        self.assertIn('حتى الملاح نايم · ', say.split('ومن البوسترات')[1]); met = say.split('تلتقي فيما بينها')[1].strip().splitlines()
        self.assertIn('tall-one (a) وlong-neck (b) · زرافة', met[0]); self.assertEqual(len(met), 1)      # وقارب وحده، وقد رسمناه من قبل، ليس لقاء
        self.assertNotIn('تلتقي', self.run_('idea', str(self.put('c.json', {'films': [{'name': 'nut', 'hook': 'سنجاب عند الباب؟'}], 'posters': [{'title': 'السنجاب وصل'}]}))))      # بوستر الكاتب من فيلمه

    def draws(self):
        self.put('motion/src/family/zoo.ts', ZOO); self.put('motion/src/family/one.ts', CODE.format(what='سلحفاة تحت مطر', a='shellrain', b='paperboat', rec='ONE')); self.put('motion/src/family/two.ts', CODE.format(what='بومة على غصن', a='owlnight', b='riverboat', rec='TWO'))
        self.film('shop-a', 'rain', ('مطر', 'كم مرة نزل المطر؟'), ('نهر', 'والنهر ماشي.'), arts=('shellrain', 'paperboat')); self.film('shop-b', 'night', ('ليل', 'مين صاحي الليلة؟'), arts=('owlnight',))

    def test_drawings_are_searched_too(self):
        self.draws(); say = self.run_('used', 'سلحفاة'); self.assertIn('shop-a', say); self.assertIn('shellrain', say); self.assertIn('shop-b', self.run_('used', 'owl'))
        self.assertIn('riverboat', self.run_('used', 'قارب').split('خارج الأفلام')[1])          # رسمة لم تدخل فيلماً
        s = alike.Studio(); self.assertEqual({k for k, a in s.art.items() if ('zoo', 'puss') in a.kit}, {'shellrain', 'owlnight'})      # الاسم المعرّف داخل المشهد ليس الأداة
        self.assertEqual([(r.brands, r.scenes) for r in alike.pieces(s, 2)], [(2, 2)]); self.assertEqual(alike.pieces(s, 2)[0].name, 'القطّ نفسه نايم')

    def test_only_trusted_pairs_are_shown_and_the_weak_ones_on_request(self):
        self.draws(); [self.put(f'.studio-local/projects/{v}/family-plan.json', {}) for v in ('shop-a/videos/rain', 'shop-b/videos/night')]; s = alike.Studio(); rain, night = (next(w for w in s.works if w.base == b) for b in ('rain', 'night'))
        pair = lambda score, a: alike.Box(score=score, a=a, b='owlnight', wa=rain, wb=night, both=[]); good, weak = pair(alike.LOOK[0] + .1, 'shellrain'), pair(alike.LOOK[0] - .1, 'paperboat')
        with mock.patch.object(alike, 'looks', lambda _: [good, weak]), mock.patch.object(alike, 'draw'), mock.patch.object(alike, 'numbers'):
            for say in (self.run_('drawings'), self.run_('film', 'shop-a', 'rain')): self.assertIn('shellrain', say); self.assertNotIn('paperboat', say)
            self.assertIn('زوج واحد أضعف', self.run_('drawings')); say = self.run_('drawings', '--all'); self.assertIn('paperboat', say.split('ربما')[1]); self.assertIn('ما لا صورة له بعد وبقي خارج المقارنة: ٣ مشاهد', say)

    @unittest.skipUnless(importlib.util.find_spec('numpy') and importlib.util.find_spec('PIL'), 'numpy وPillow')
    def test_one_shape_under_two_names_is_found_and_kept(self):
        from PIL import Image, ImageDraw
        self.draws(); s = alike.Studio(); T = {}; alike.store().mkdir(parents=True)

        def picture(i, draw):
            im = Image.new('RGBA', alike.BOX, (0, 0, 0, 0)); draw(ImageDraw.Draw(im)); f = alike.store() / f'a{i}-{i:08x}.png'; im.save(f); return f
        shop = lambda d, c: (d.rectangle((10, 60, 98, 140), fill=c, outline='#112244', width=4), [d.line((10, y, 98, y), fill='#112244', width=3) for y in (85, 110)], d.rectangle((6, 48, 102, 62), fill='#cc3322', outline='#112244', width=3))
        blob = lambda d, i: [d.ellipse((8 + 7 * k * i % 60, 40 + 13 * k * (i + 1) % 80, 40 + 7 * k * i % 60, 70 + 13 * k * (i + 1) % 80), fill=f'#{(i * 37 + k * 60) % 256:02x}88{(k * 90) % 256:02x}', outline='#112244', width=3) for k in range(4)]
        works = [alike.Box(projects=(f'shop{i}',), key=f'shop{i}/v', base='v') for i in range(14)]; s.works = works
        for i in range(14):
            name = f'a{i}'; s.art[name] = alike.Box(kit=set(), unit='one', doc='', said='', signs='', tools=[]); T[name] = alike.Box(work=works[i], film=None, n=0, file=picture(i, (lambda d: shop(d, '#ffeecc')) if i == 3 else (lambda d: shop(d, '#ffe0dd')) if i == 9 else lambda d: blob(d, i)))
        with mock.patch.object(alike, 'thumbs', lambda _: T):
            top = alike.looks(s)[0]; self.assertEqual({top.a, top.b}, {'a3', 'a9'}); self.assertGreater(top.score, alike.LOOK[0])
            with mock.patch.object(alike, 'measure', side_effect=AssertionError('أُعيد الحساب بلا حاجة')): self.assertEqual(alike.looks(s)[0].score, top.score)
            # رسمة تُعدَّل الآن تبقى في المقارنة بآخر صورة لها، والجديدة بلا صورة وحدها خارجها
            T['a9'].file = alike.store() / 'a9-ffffffff.png'; T['a10'].file = alike.store() / 'a10b-ffffffff.png'; self.assertEqual({alike.looks(s)[0].a, alike.looks(s)[0].b}, {'a3', 'a9'}); self.assertEqual(alike.shot(T['a9']).name, 'a9-00000009.png'); self.assertIsNone(alike.shot(T['a10']))


if __name__ == '__main__':
    unittest.main()
