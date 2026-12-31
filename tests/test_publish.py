"""اختبارات أداة النشر `publish.py`.

المشاريع هنا متخيَّلة كلها، والمجلد مؤقت، وحدود المنصّات نسخة مصغّرة أرقامها أصغر من الحقيقية:
العدّ يُختبر بنصّ قصير، ولا يسقط اختبار حين يتغيّر رقم في `skills/publish-kit/platforms.json`.
"""
import contextlib, copy, csv, io, json, pathlib, re, struct, subprocess, sys, tempfile, time, unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import publish as P

LIMITS = {'checked': '2026-12-22', 'platforms': {
    'instagram': {'name': 'إنستغرام', 'core': True, 'byKind': {'video': ['reel'], 'image': ['image'], 'carousel': ['carousel'], 'story': ['story']},
                  'formats': {'reel': {'name': 'ريل', 'ratio': ['9:16'], 'maxSeconds': 1200, 'recommendedMaxSeconds': 180, 'fields': {'caption': {'visible': 44}}},
                              'image': {'ratio': ['4:5', '1:1']}, 'carousel': {'ratio': ['4:5'], 'maxItems': 3}, 'story': {'ratio': None, 'maxSeconds': 60}},
                  'fields': {'caption': {'max': 300, 'visible': 125, 'unit': 'chars', 'joined': ['hashtags'],
                                         'source': 'https://source.example.org', 'opened': True, 'seen': '2026-12-22'},
                             'hashtags': {'max': 5, 'unit': 'count'}, 'alt': {'max': 200, 'unit': 'chars'}, 'firstComment': {'max': None}, 'link': {'clickable': False}},
                  'profile': {'name': {'max': 30}, 'handle': {'max': 30}, 'bio': {'max': 80}, 'pinned': {'max': 3}, 'highlightTitle': {'max': 15, 'visible': 9}},
                  'ownerSteps': ['عاين الغلاف قبل النشر.'], 'api': {'caption': {'max': 9}}},
    'tiktok': {'name': 'تيك توك', 'core': True, 'byKind': {'video': ['video'], 'image': ['photo'], 'carousel': ['photo'], 'story': []},
               'formats': {'video': {'ratio': ['9:16'], 'maxSeconds': 3600},
                           'photo': {'ratio': ['9:16'], 'fields': {'title': {'max': 30, 'unit': 'utf16'},
                                                                   'caption': {'max': 400, 'visible': 100, 'unit': 'utf16'}, 'alt': {'max': 100}}}},
               'fields': {'caption': {'max': 200, 'visible': 100, 'unit': 'utf16', 'joined': ['hashtags']}, 'hashtags': {'max': 5, 'recommended': 3}, 'link': {'clickable': False}},
               'profile': {'name': {'max': 30}, 'handle': {'min': 2, 'max': 24}, 'bio': {'max': 40}, 'links': {'max': 1, 'followersNeeded': 1000}, 'playlistTitle': {'max': 25}}},
    'youtube': {'name': 'يوتيوب', 'core': True, 'byKind': {'video': ['short', 'video'], 'image': [], 'carousel': [], 'story': []},
                'formats': {'short': {'name': 'شورت', 'ratio': ['9:16', '1:1'], 'maxSeconds': 180}, 'video': {'ratio': ['16:9', '9:16'], 'maxSeconds': 900}},
                'fields': {'title': {'max': 60, 'visible': 40}, 'description': {'max': 400, 'visible': 100, 'joined': ['chapters', 'hashtags']},
                           'tags': {'max': 60, 'maxEach': 25, 'total': True}, 'hashtags': {'max': 60, 'recommended': 3}, 'playlist': {'max': 40},
                           'chapters': {'min': 3, 'minSeconds': 10, 'first': '00:00'}, 'pinnedComment': {'max': None}, 'link': {'clickable': {'short': False, 'video': True}}},
                'profile': {'name': {'max': 100, 'recommended': 30}, 'handle': {'min': 3, 'max': 30}, 'about': {'max': 200}, 'keywords': {'max': 40, 'total': True},
                            'playlistTitle': {'max': 40}, 'playlistDescription': {'max': 100}}},
    'facebook': {'name': 'فيسبوك', 'core': True, 'byKind': {'video': ['reel'], 'image': ['image'], 'carousel': ['image'], 'story': ['story']},
                 'formats': {'reel': {'ratio': ['9:16'], 'minSeconds': 3, 'maxSeconds': None},
                             'image': {'ratio': ['4:5'], 'fields': {'caption': {'max': 900, 'visible': 50}}}, 'story': {'ratio': ['9:16']}},
                 'fields': {'title': {'max': 60, 'visible': 55}, 'caption': {'max': 300, 'visible': 40, 'joined': ['hashtags']}, 'hashtags': {'max': None, 'recommended': 5},
                            'link': {'clickable': True, 'perMonth': 8}, 'firstComment': {'max': None}},
                 'profile': {'name': {'max': 75}, 'handle': {'min': 5}, 'intro': {'max': 60}, 'buttons': {'max': 1, 'options': ['MESSAGE', 'SHOP_NOW', 'LEARN_MORE', 'SIGN_UP']}}},
    'x': {'name': 'إكس', 'core': False, 'formats': {'post': {'maxSeconds': 140}}, 'fields': {'caption': {'max': 60, 'unit': 'x', 'perLink': 23, 'perEmoji': 2}}}}}

URL = 'rayhan.example.com'
SCENES = [{'line': 'سافرتِ أسبوع ورجعتِ والريحان يابس؟ مو غلط الجار.', 'caption': 'مين سقى الريحان؟', 'claim': 'سؤال', 'evidence': 'لا يحتاج دليل'},
          {'line': 'اكتب الدور مرة، والبطاقة تحمله.', 'caption': 'لكل أصيص يومه', 'claim': 'البطاقة تحمل دور سقي كل أصيص', 'evidence': 'صورة البطاقة المطبوعة'},
          {'line': 'ثلاثين بطاقة في العلبة.', 'caption': 'الدور على البطاقة', 'claim': 'في العلبة ثلاثون بطاقة', 'evidence': 'صفحة المنتج'}]
POSTS = {
    'instagram': {'format': 'reel', 'caption': 'رجعنا من السفر والريحان يابس.\n'
                                               'سقي الزرع وقت السفر يضيع حين لا يعرف الجار دور كل أصيص.\nمشتل ريحان يطبع الدور على بطاقة.\nشوف التفاصيل من رابط البايو.',
                  'hashtags': ['#سقي_الزرع', '#نباتات_البيت'], 'alt': 'رسمة جار يحمل إبريقاً أمام أصيص يابس.', 'firstComment': ''},
    'tiktok': {'format': 'video', 'caption': f'الجار واقف والإبريق بيده. سقي الزرع وقت السفر أسهل ببطاقة على كل أصيص، ومشتل ريحان يطبعها. التفاصيل على {URL}',
               'hashtags': ['#سقي_الزرع']},
    'youtube': {'format': 'short', 'title': 'سقي الزرع وقت السفر: الجار حاضر والدور ضايع',
                'description': 'سقي الزرع وقت السفر بلا ورقة على الثلاجة.\nبطاقات مشتل ريحان تحمل الدور. الرابط في صفحة القناة.',
                'tags': ['مشتل ريحان', 'سقي الزرع'], 'hashtags': ['#سقي_الزرع'], 'playlist': 'زرعك وأنت مسافر', 'chapters': [], 'pinnedComment': ''},
    'facebook': {'format': 'reel', 'title': 'سافرنا والزرع عند الجار',
                 'caption': 'الجار سقى الريحان مرتين ونسي النعنع.\nسقي الزرع وقت السفر يحتاج من يكتب الدور، وبطاقة مشتل ريحان تكتبه.',
                 'hashtags': [], 'link': '', 'firstComment': ''}}
CARE = '- لا وعد بنتيجة على البشرة.\n'
ARABIC_ONLY = '- 2026-01-01: **عربي فقط**: لا نسخة إنجليزية.\n'
SOON = '- الموقع يعرض هذه الخدمة «قريباً» (فُحص 2026-01-01).\n- لا كلمات مطلقة: «دائماً».\n'
RIVALS = '- 2026-01-01: ولا يُذكر اسم نرجس أو قُفّة في أي فيديو.\n'


class Case(unittest.TestCase):
    maxDiff = None

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = pathlib.Path(tmp.name).resolve() / 'studio'
        self.write('skills/publish-kit/platforms.json', LIMITS)
        self.images = []

    # — بناء الحالة —
    def write(self, path, data):
        f = self.root / path
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding='utf-8')
        return f

    def project(self, pid='rayhan', memory='', **family):
        self.write(f'studio-state/{pid}/family.json', {'url': URL, 'brand': {'ar': 'مشتل ريحان', 'en': 'Rayhan Nursery'},
                                                       'cta': {'ar': 'شوف التفاصيل', 'en': 'See the cards'}, **family})
        self.write(f'studio-state/{pid}/MEMORY.md', f'# ذاكرة\n{memory}')
        self.write(f'studio-state/{pid}/board.json', {'name': f'اسم {pid}'})
        return pid

    def deliver(self, name, pid='rayhan', video='which-pot', seconds=40.0, at='2026-01-01T00:00:00+03:00', scenes=SCENES, run='r1', **more):
        """إيصال فيديو، ونصّه المحلي إن وُجد."""
        self.write(f'studio-state/{pid}/receipts/{video}/{name}.json', {'name': name, 'fileId': 'id-' + name.split('.')[0], 'seconds': seconds,
                                                                        'verifiedAt': at, 'video': video, 'run': run, **more})
        if scenes: self.write(f'.studio-local/projects/{pid}/videos/{video}/edit/creative.json', {'scenes': scenes})

    def image(self, name, kind='image', pid='rayhan', **more):
        self.images.append({'project': pid, 'kind': kind, 'name': name, 'fileId': 'id-' + name.split('.')[0], 'match': True, **more})
        self.write('studio-state/images.json', self.images)

    def ready(self, pid='rayhan', memory='', **family):
        self.project(pid, memory, **family)
        self.deliver(f'{pid}-which-pot-ar-v1.mp4', pid)

    def pack(self, changes=None, pid='rayhan', item='which-pot', lang='ar', save=True, **top):
        """حزمة سليمة بلا رفض ولا إنذار، ثم التغييرات بمساراتها: {'instagram.caption': '…'}."""
        name = f'{pid}-{item}-{lang}-v1.mp4'
        d = {'schema': 1, 'project': pid, 'item': item, 'kind': 'video', 'lang': lang,
             'asset': {'name': name, 'fileId': 'id-' + name[:-4], 'url': P.drive('id-' + name[:-4]), 'seconds': 40.0, 'ratio': '9:16'},
             'message': 'الدور يُكتب مرة على بطاقة', 'audience': 'من يسافر ويترك زرعه عند جاره', 'keywords': ['سقي الزرع وقت السفر'],
             'cover': {'title': 'لكل أصيص يومه', 'scene': 1}, 'platforms': copy.deepcopy(POSTS),
             'claims': [{'text': 'البطاقة تحمل دور سقي كل أصيص', 'evidence': 'المشهد 2: صورة البطاقة'}],
             'status': 'draft', 'by': 'كاتب', 'reviewedBy': '', 'updatedAt': '2026-12-22', **top}
        for path, value in (changes or {}).items():
            at = d['platforms'] if path.split('.')[0] in LIMITS['platforms'] else d
            *way, last = path.split('.')
            for k in way: at = at[k]
            if value is None: at.pop(last, None)
            else: at[last] = value
        if save: self.write(f'studio-state/{pid}/posts/{item}-{lang}.json', d)
        return d

    # — القراءة —
    def found(self, changes=None, pid='rayhan', item='which-pot', lang='ar', **top):
        self.pack(changes, pid, item, lang, **top)
        return next(f for stem, _, _, f in P.Studio(self.root).judged(pid) if stem == f'{item}-{lang}')

    def expect(self, level, path, parts, changes=None, **where):
        """ملاحظة بهذا المستوى على هذا الحقل، وفي نصّها كل ما في `parts`."""
        got = self.found(changes, **where)
        self.assertTrue(any(f.level == level and f.path.startswith(path) and all(str(x) in f.why for x in parts) for f in got),
                        f'\nالمنتظر: {level} · {path} · {parts}\nالموجود:\n' + '\n'.join(f'  {f.level} · {f.path} · {f.why}' for f in got))

    def refuses(self, path, parts, changes=None, **where): self.expect(P.NO, path, parts, changes, **where)
    def warns(self, path, parts, changes=None, **where): self.expect(P.WARN, path, parts, changes, **where)

    def clean(self, changes=None, **where):
        got = self.found(changes, **where)
        self.assertEqual([], [f'{f.level} · {f.path} · {f.why}' for f in got])

    def run_cli(self, *args):
        out = io.StringIO()
        with mock.patch.object(P, 'ROOT', self.root), contextlib.redirect_stdout(out): code = P.main(list(args))
        return code, out.getvalue()

    def tree(self, where=''):
        return {str(f.relative_to(self.root)): f.read_bytes() for f in (self.root / where).rglob('*') if f.is_file()}


class Counting(unittest.TestCase):
    def test_counts_code_points(self):
        """يعدّ نقاط يونيكود، والإيموجي المركّب بكل نقاطه."""
        family = '👨\u200d👩\u200d👧'
        self.assertEqual(P.count('سلام'), 4)
        self.assertEqual(P.count('سَلام'), 5)                       # التشكيل محرف عند المنصّة
        self.assertEqual(P.count(family), 5)
        self.assertEqual(P.count(family, 'utf16'), 8)
        self.assertEqual(P.count('أ\r\nب'), 3)

    def test_shown_length_is_not_the_counted_one(self):
        """ما تراه العين غير ما تعدّه المنصّة."""
        self.assertEqual(P.shown('سَلام 👨\u200d👩\u200d👧'), 6)
        self.assertEqual(P.shown('🇸🇾👍🏽'), 2)

    def test_x_weighs_links_and_emoji(self):
        """عدّ إكس يحسب الرابط والإيموجي بوزنهما."""
        rule = {'perLink': 23, 'perEmoji': 2}
        self.assertEqual(P.count(f'شوف https://{URL}/a/very/long/path 👍🏽', 'x', rule), 4 + 23 + 1 + 2)

    def test_youtube_tags_count_commas_and_quotes(self):
        """علامات يوتيوب تُعدّ بفواصلها، وذات المسافة بعلامتي تنصيص."""
        self.assertEqual(P.tags_length(['زرع']), 3)
        self.assertEqual(P.tags_length(['سقي زرع', 'زرع']), 7 + 2 + 1 + 3)
        self.assertEqual(P.tags_length([]), 0)


class Newest(Case):
    """أحدث نسخة مسلَّمة لكل مادة ولغة."""

    def best(self, pid='rayhan'): return {k: a['name'] for k, a in P.Studio(self.root).delivered(pid).items()}

    def test_newest_is_the_highest_version(self):
        """الأحدث برقم النسخة لا بالتاريخ ولا بالترتيب الأبجدي."""
        self.project()
        self.deliver('rayhan-which-pot-ar-v9.mp4', at='2026-06-01T00:00:00+03:00')
        self.deliver('rayhan-which-pot-ar-v10.mp4', at='2026-01-01T00:00:00+03:00')
        self.assertEqual(self.best(), {('which-pot', 'ar'): 'rayhan-which-pot-ar-v10.mp4'})

    def test_v2_folder_is_the_same_item(self):
        """مجلد ينتهي بـ-v2 نسخة لاحقة من المادة نفسها."""
        self.project()
        self.deliver('rayhan-which-pot-ar-v1.mp4')
        self.deliver('rayhan-which-pot-ar-v2.mp4', video='which-pot-v2')
        self.assertEqual(self.best(), {('which-pot', 'ar'): 'rayhan-which-pot-ar-v2.mp4'})
        self.assertEqual(P.Studio(self.root).delivered('rayhan')[('which-pot', 'ar')]['video'], 'which-pot-v2')

    def test_unversioned_name_takes_its_folder_version(self):
        """اسم بلا رقم نسخة يأخذ رقم مجلده."""
        self.project()
        self.deliver('rayhan-which-pot-ar.mp4')
        self.deliver('rayhan-which-pot-ar-new.mp4', video='which-pot-v3', lang='ar')
        self.assertEqual(self.best(), {('which-pot', 'ar'): 'rayhan-which-pot-ar-new.mp4'})

    def test_two_languages_unless_arabic_only(self):
        """اللغتان مادتان، والمشروع العربي فقط يُسقط الإنجليزي."""
        for pid, memory in (('rayhan', ''), ('rayhan-ar', ARABIC_ONLY)):
            self.project(pid, memory)
            for lang in ('ar', 'en'): self.deliver(f'{pid}-which-pot-{lang}-v1.mp4', pid)
        self.assertEqual({l for _, l in self.best()}, {'ar', 'en'})
        self.assertEqual({l for _, l in self.best('rayhan-ar')}, {'ar'})

    def test_newest_image_per_kind_and_language(self):
        """الصور: أحدث نسخة لكل نوع ولغة."""
        self.project()
        self.image('rayhan-poster-ar.png')
        self.image('rayhan-poster-ar-v2.png')
        self.image('rayhan-poster-en.png')
        self.image('rayhan-story-ar.png', 'story')
        self.image('rayhan-poster-ar-v3.png', match=False)          # لم تطابق بصمتها فليست مسلَّمة
        self.image('other-poster-ar-v9.png', pid='other')
        self.assertEqual(self.best(), {('poster', 'ar'): 'rayhan-poster-ar-v2.png', ('poster', 'en'): 'rayhan-poster-en.png', ('story', 'ar'): 'rayhan-story-ar.png'})

    def test_each_idea_is_its_own_image(self):
        """صورةٌ لفكرة جديدة مادة مستقلة: لا يحجبها بوستر قديم أعلى نسخة، ولا تحجب هي فيديو باسم فكرتها."""
        self.project()
        self.deliver('rayhan-dry-leaf-ar-v1.mp4', video='dry-leaf')
        self.image('rayhan-poster-ar-v2.png')
        self.image('rayhan-dry-leaf-poster-ar-v1.png')
        self.image('rayhan-dry-leaf-ar-v7.png')
        self.assertEqual({i: n for (i, _), n in self.best().items()}, {'dry-leaf': 'rayhan-dry-leaf-ar-v1.mp4', 'poster': 'rayhan-poster-ar-v2.png',
                                                                       'dry-leaf-poster': 'rayhan-dry-leaf-poster-ar-v1.png', 'dry-leaf-image': 'rayhan-dry-leaf-ar-v7.png'})

    def test_broken_receipt_is_skipped(self):
        """إيصال تالف أو بلا معرّف يُتجاوز."""
        self.project()
        self.deliver('rayhan-which-pot-ar-v1.mp4')
        self.write('studio-state/rayhan/receipts/which-pot/broken.json', '{')
        self.write('studio-state/rayhan/receipts/which-pot/list.json', [])
        self.write('studio-state/rayhan/receipts/which-pot/no-id.json', {'name': 'rayhan-which-pot-ar-v5.mp4'})
        self.assertEqual(self.best(), {('which-pot', 'ar'): 'rayhan-which-pot-ar-v1.mp4'})


class Refuses(Case):
    """كل ما ترفضه المواصفة. والرسالة تقول المنصّة والحقل والعدد والحدّ."""

    def setUp(self):
        super().setUp()
        self.ready()

    def test_good_pack_is_silent(self):
        """الحزمة السليمة بلا ملاحظة واحدة."""
        self.clean()

    def test_over_the_limit_says_how_much_to_cut(self):
        """تجاوز الحدّ يذكر العدد والحدّ وكم يُحذف."""
        self.refuses('instagram.alt', [207, 200, 'احذف 7'], {'instagram.alt': 'ن' * 207})
        self.refuses('youtube.title', [65, 60, 'احذف 5'], {'youtube.title': 'سقي الزرع وقت السفر ' + 'ن' * 45})

    def test_hashtags_count_in_the_text_they_join(self):
        """الوسوم تُحسب من حدّ النصّ الذي تُلصق فيه."""
        body = POSTS['instagram']['caption']
        fits = body + '\n' + 'ن' * (300 - len(body) - 1 - len('\n\n#سقي_الزرع #نباتات_البيت'))
        self.clean({'instagram.caption': fits})
        self.refuses('instagram.caption', ['الكابشن مع الوسوم', 301, 300], {'instagram.caption': fits + 'ن'})

    def test_utf16_counts_an_emoji_twice(self):
        """وحدة utf16 تحسب الإيموجي اثنتين."""
        tail = '\n' + 'ن' * (200 - len(POSTS['tiktok']['caption']) - 1 - len(' #سقي_الزرع') - 2)
        self.clean({'tiktok.caption': POSTS['tiktok']['caption'] + tail + '🌿'})
        self.refuses('tiktok.caption', [201, 200, 'الإيموجي وحدتان'], {'tiktok.caption': POSTS['tiktok']['caption'] + tail + 'ن🌿'})

    def test_too_many_hashtags(self):
        """عدد الوسوم في القائمة وفي النصّ معاً."""
        self.refuses('instagram.hashtags', [6, 'والحدّ 5', 'احذف 1'], {'instagram.hashtags': [f'#زرع_{x}' for x in 'أبتثجح']})
        self.refuses('instagram.hashtags', [6, 'في النصّ والتعليق معاً'],
                     {'instagram.hashtags': [f'#زرع_{x}' for x in 'أبتثج'], 'instagram.firstComment': '#زرع_ح'})

    def test_youtube_tags_total_and_each(self):
        """مجموع علامات يوتيوب، وطول الواحدة، والمكرّرة."""
        self.refuses('youtube.tags', ['مجموع العلامات', 60], {'youtube.tags': ['سقي زرع البيت أول', 'سقي زرع البيت ثاني', 'سقي زرع البيت ثالث']})
        self.refuses('youtube.tags', [26, 25], {'youtube.tags': ['ن' * 26]})
        self.refuses('youtube.tags', ['مكرّرة'], {'youtube.tags': ['سقي الزرع', 'سَقي الزرع']})
        self.refuses('youtube.tags', ['فاصلة'], {'youtube.tags': ['سقي، زرع']})

    def test_format_limits_win(self):
        """منشور صور تيك توك له كابشن أطول من الفيديو، وعنوان بحدّه."""
        self.image('rayhan-poster-ar.png')
        asset = {'name': 'rayhan-poster-ar.png', 'fileId': 'id-rayhan-poster-ar', 'url': P.drive('id-rayhan-poster-ar'), 'seconds': None, 'ratio': '4:5'}
        photo = {'format': 'photo', 'title': 'ن' * 31, 'caption': 'سقي الزرع وقت السفر. مشتل ريحان ' + 'ن' * 300, 'hashtags': [], 'alt': 'أصيص'}
        got = self.found({'tiktok': photo, 'youtube': None}, item='poster', kind='image', asset=asset)
        self.assertIn(('tiktok.title', True), [(f.path, '31' in f.why and '30' in f.why) for f in got if f.level == P.NO])
        self.assertNotIn('tiktok.caption', [f.path for f in got if f.level == P.NO])

    def test_same_text_on_two_platforms(self):
        """نصّ متطابق بين منصّتين يُرفض ولو اختلفت الوسوم والتشكيل والرابط."""
        same = 'الجار سقى الرَّيحان مرتين ونسي النعنع!\nسقي الزرع وقت السفر يحتاج من يكتب الدور، وبطاقة مشتل ريحان تكتبه. ' + f'https://{URL} #زرع'
        self.refuses('facebook.caption', ['النصّ نفسه في إنستغرام · الكابشن'], {'instagram.caption': same})
        self.refuses('facebook.title', ['النصّ نفسه في يوتيوب · العنوان'], {'facebook.title': POSTS['youtube']['title']})

    def test_misspelled_brand(self):
        """اسم العلامة بحرف زائد أو ناقص أو مبدَّل."""
        for wrong in ('مشتل ريحات', 'مشتل الريحان', 'مشتل رحان'):
            with self.subTest(wrong):
                self.refuses('facebook.caption', [f'اسم العلامة مكتوب «{P.fold(wrong)}»', 'مشتل ريحان'], {'facebook.caption': f'سقي الزرع وقت السفر أسهل مع {wrong}.'})
        self.refuses('youtube.tags', ['Rayhan Nursery'], {'youtube.tags': ['Rayhan Nursary']})
        with mock.patch.object(P, 'brand_slip', lambda t: 'ريحان' if 'رايحان' in t else None):        # الإملاء الذي رفضه المالك، من lint_copy
            for wrong in ('رايحان', 'رایحان', 'را\u200cيحان', 'رَايـحان'):
                with self.subTest(wrong): self.refuses('facebook.caption', ['اسم العلامة يُكتب «ريحان»'], {'facebook.caption': f'سقي الزرع وقت السفر عند {wrong}.'})
        self.warns('facebook.caption', ['«ی»', 'لوحة مفاتيح أخرى'], {'facebook.caption': 'سقي الزرع وقت السفر عند مشتل ریحان.'})
        self.assertIsNone(P.misnamed('عند لاوركيد', ['اوركيد الشام']))                                        # السابقة ليست خطأ
        self.assertEqual(P.misnamed('عند اوريكيدا', ['اوركيد الشام']), ('اوريكيدا', 'اوركيد', False))                          # حرفان زائدان
        self.assertIsNone(P.misnamed('بمشتل ريحان، ولمشتل ريحان، ومشتل ريحان، Rayhan Nursery\'s cards', ['مشتل ريحان', 'Rayhan Nursery']))

    def test_spoken_spelling(self):
        """كتابة النطق في ملف الهوية لا تُكتب في بوست."""
        self.project(show={'رايحان': 'ريحان'})
        self.refuses('facebook.caption', ['«رايحان» كتابةُ النطق', 'ريحان'], {'facebook.caption': 'سقي الزرع وقت السفر عند رايحان.'})

    def test_voice_spelling_is_for_the_ear(self):
        """السطر المنطوق مكتوب للصوت: يُعرض للكاتب بإملاء العين، ومن نسخه كما هو يُنبَّه."""
        self.project(spell={'بيئول': 'بيقول', 'كلّ': 'كل'})
        self.deliver('rayhan-which-pot-ar-v1.mp4', scenes=[{**SCENES[0], 'line': 'الجَار بيئول نِسي. كلّ أصيص له يوم.'}] + SCENES[1:])
        self.warns('facebook.caption', ['«بيئول»', '«بيقول»'], {'facebook.caption': 'الجار بيئول نسي النعنع.\nسقي الزرع وقت السفر مع مشتل ريحان.'})
        self.warns('facebook.caption', ['أول جملة منطوقة'], {'facebook.caption': 'الجار بيقول نسي\nسقي الزرع وقت السفر مع مشتل ريحان.'})
        self.clean({'facebook.caption': 'كلّ أصيص له دور مكتوب.\nسقي الزرع وقت السفر مع مشتل ريحان.'})
        (self.root / 'studio-state/rayhan/posts/which-pot-ar.json').unlink()
        self.assertIn('1. الجار بيقول نسي. كل أصيص له يوم.', self.run_cli('rayhan', 'new', 'which-pot')[1])

    def test_phone_and_mail_anywhere(self):
        """هاتف أو بريد في أي خانة، والتاريخ والمبلغ والساعة ليست هواتف."""
        for text in ('0912 345 678', '+963 (912) 345-678', '٠٩١٢٣٤٥٦٧٨'):
            for path in ('instagram.caption', 'youtube.pinnedComment', 'message'):
                with self.subTest(text=text, path=path): self.refuses(path, ['يشبه الهاتف'], {path: f'سقي الزرع وقت السفر. اسأل على {text}'})
        for text in ('091/2345678', '0912/345/678', '0912_345_678', '0912–345–678', '0912\u200f345\u200f678'):
            with self.subTest(text): self.assertTrue(P.phone(f'اسأل على {text}'))
        self.refuses('facebook.firstComment', ['بريد إلكتروني'], {'facebook.firstComment': 'اكتب إلى someone@mail.example'})
        self.assertIsNone(P.phone('2026-12-22 و24/7 و187٬500 و10:30 و2025 2026 و2025/2026 و5/10/15 و1080×1920'))

    def test_foreign_link(self):
        """رابط غير رابط المشروع، ووسوم التتبّع لا تغيّره."""
        for bad in ('https://other.example.org', 'wa.me/123', 'bit.ly/abc', f'https://{URL}/offer', 'www.other.com'):
            with self.subTest(bad): self.refuses('tiktok.caption', ['رابط غير رابط المشروع', f'https://{URL}'], {'tiktok.caption': f'سقي الزرع وقت السفر عند مشتل ريحان. {bad}'})
        for bad in (URL.replace('.com', '.con'), 'rayhan.jo', 'rayhan.website', f'الموقع.other.{URL}', URL.replace('rayhan.', 'rayhan .')):
            with self.subTest(bad): self.refuses('tiktok.caption', ['رابط غير رابط المشروع'], {'tiktok.caption': f'سقي الزرع وقت السفر عند مشتل ريحان. {bad}'})
        self.assertEqual(P.links('e.g. at 9 a.m. 3.5kg report.pdf @my.shop.page وبعدها...نكمل'), [])
        self.refuses('facebook.link', ['رابط غير رابط المشروع'], {'facebook.link': 'https://other.example.org'})
        self.refuses('facebook.link', ['اكتبه كاملاً'], {'facebook.link': URL})
        app = 'https://store.example.org/details?id=rayhan'
        self.refuses('facebook.link', ['رابط غير رابط المشروع'], {'facebook.link': app})
        self.project(apps={'play': app, 'apple': '', 'checked': '2026-01-01'})
        self.clean({'facebook.link': app})
        self.refuses('facebook.link', ['رابط غير رابط المشروع'], {'facebook.link': app + '2'})
        self.project()
        self.clean({'facebook.link': f'https://{URL}/?utm_source=facebook'})
        self.project(url='')
        self.refuses('tiktok.caption', ['ولا رابط مسجَّلاً', 'family.json'])

    def test_app_without_a_registered_link(self):
        """«من التطبيق» بلا رابط مسجَّل إنذار واحد في الملف، ويسكت حين يُسجَّل. وتطبيق غيرنا ليس تطبيقنا."""
        said = {'facebook.caption': 'سقي الزرع وقت السفر بلا سؤال كل يوم.\nعند مشتل ريحان بطاقة لكل أصيص، من الموقع أو من التطبيق.',
                'youtube.pinnedComment': 'جرّبت تطبيقنا؟'}
        got = [f for f in self.found(said) if 'يذكر التطبيق' in f.why]
        self.assertEqual([(f.level, f.path) for f in got], [(P.WARN, 'youtube.pinnedComment')])
        self.project(apps={'play': 'https://store.example.org/details?id=rayhan', 'apple': ''})
        self.assertFalse([f for f in self.found(said) if 'يذكر التطبيق' in f.why])
        self.project()
        for text in ('إلها موقع وتطبيق، والرابط بالصفحة', 'في تطبيق؟', 'order it from the app'):
            with self.subTest(text): self.assertTrue(P.OUR_APP.search(P.plain(text)))
        for text in ('وصلتك رسالة على تطبيق واتساب', 'كل يوم تطبيقات جديدة', 'the WhatsApp app'):
            with self.subTest(text): self.assertFalse(P.OUR_APP.search(P.plain(text)))

    def test_english_in_an_arabic_only_project(self):
        """نصّ إنجليزي لمشروع عربي فقط، واسم مطبوع على المنتج يُراجَع."""
        self.ready('rayhan-ar', ARABIC_ONLY)
        for path, value in (('instagram.caption', 'سقي الزرع وقت السفر. مشتل ريحان.\nVisit our shop'), ('facebook.hashtags', ['#plants']), ('youtube.tags', ['watering plants'])):
            with self.subTest(path): self.refuses(path, ['إنجليزي في مشروع عربي فقط'], {path: value}, pid='rayhan-ar')
        self.warns('facebook.caption', ['حروف لاتينية «SPF»'], {'facebook.caption': 'سقي الزرع وقت السفر، ومشتل ريحان يكتب SPF على البطاقة.'}, pid='rayhan-ar')
        self.clean(pid='rayhan-ar')
        self.deliver('rayhan-ar-which-pot-en-v1.mp4', 'rayhan-ar')
        self.refuses('file', ['لا حزمة إنجليزية'], pid='rayhan-ar', lang='en')

    def test_text_in_the_other_language(self):
        """لغة النصّ غير لغة الحزمة."""
        self.refuses('facebook.caption', ['الحزمة عربية وهذا النصّ إنجليزي'], {'facebook.caption': 'The neighbour watered the basil twice this week.'})

    def test_upcoming_product(self):
        """منتج «قريباً»: لا تسجيل ولا سعر، والكلمة نفسها تُشال."""
        self.ready('rayhan-soon', SOON)
        for text in ('سجّل الآن', 'سجل اسمك', 'اشترك معنا', 'جرّبها مجاناً', 'افتح حسابك'):
            with self.subTest(text):
                self.refuses('facebook.caption', ['المنتج «قريباً»', 'شوف التفاصيل'], {'facebook.caption': f'سقي الزرع وقت السفر قريباً عند مشتل ريحان. {text}'}, pid='rayhan-soon')
        for text in ('انضمّ لقائمة الانتظار', 'احصل عليها الآن', 'خذ نسختك', 'فعّل حسابك', 'التسجيل مفتوح', 'رابط التسجيل في البايو', 'متاحة الآن', 'صارت جاهزة',
                     'بلّش اليوم', 'اطلب عرض سعر', 'available now', "it's live", 'get early access'):
            with self.subTest(text): self.assertTrue(P.signup(text))
        for text in ('أول ما تكون متاحة نقول لك', 'ما صارت متاحة بعد', 'موظف جديد انضم للفريق', 'سجّل رقم الطلب في ورقة', 'احصل على جواب من جارك', 'live chat'):
            with self.subTest(text): self.assertIsNone(P.signup(text))
        self.warns('facebook.caption', ['تحميل التطبيق'], {'facebook.caption': 'سقي الزرع وقت السفر قريباً عند مشتل ريحان. حمّل التطبيق.'}, pid='rayhan-soon')
        for text in ('بـ٢٠ دولار', 'مجاناً أول شهر', 'خصم للأوائل'):
            with self.subTest(text):
                self.refuses('facebook.caption', ['لا سعر له بعد'], {'facebook.caption': f'سقي الزرع وقت السفر قريباً عند مشتل ريحان، {text}.'}, pid='rayhan-soon')
        # «خصم» عن بطاقة يرسلها غيرنا: ادعاء مسجَّل برابط مصدره يجعله تنبيهاً، ولا يفتح باباً لسعر ولا لـ«مجاناً»
        said = 'سقي الزرع وقت السفر: سطر خصم واحد على البطاقة صار إعلاناً.'
        proof = {'text': 'سطر خصم واحد على البطاقة صار إعلاناً', 'evidence': 'دليل البطاقات: https://example.org/cards · قُرئ'}
        self.warns('facebook.caption', ['كلمة «خصم»', 'claims'], {'facebook.caption': said}, pid='rayhan-soon', claims=[proof])
        self.refuses('facebook.caption', ['لا سعر له بعد'], {'facebook.caption': said}, pid='rayhan-soon', claims=[{**proof, 'evidence': 'المشهد 2'}])
        for text in ('سطر خصم واحد، والبطاقة بـ٢٠ دولار', 'سطر خصم واحد، وأول بطاقة مجاناً'):
            with self.subTest(text): self.refuses('facebook.caption', ['لا سعر له بعد'], {'facebook.caption': f'سقي الزرع وقت السفر: {text}.'}, pid='rayhan-soon', claims=[proof])
        for text in ('اللي سجّل في موقعك', 'سجّل دخوله من جوال غريب', 'اشترك بنطاق ونسي يجدده', 'خالد سجّل بالموقع أمس', 'سجل الطلبات قدامك'):
            with self.subTest(text): self.assertIsNone(P.signup(text))
        # المالك ٢٠٢٦-١٢-٢٧: «شيل قريبا». غيابها لا يُرفض، ووجودها يُنبَّه إليه
        self.assertNotIn('اكتب «قريباً»', pathlib.Path(P.__file__).read_text(encoding='utf-8'))
        self.warns('facebook.caption', ['المالك طلب شيلها'], {'facebook.caption': 'سقي الزرع وقت السفر قريباً عند مشتل ريحان.'}, pid='rayhan-soon')
        self.refuses('instagram.caption', ['كلمة مطلقة «دائما»'], {'instagram.caption': 'سقي الزرع وقت السفر دائماً. قريباً عند مشتل ريحان.'}, pid='rayhan-soon')

    def test_price_needs_a_recorded_claim(self):
        """لا سعر في بوست إلا مبلغاً سُجّل بدليله."""
        text = 'سقي الزرع وقت السفر عند مشتل ريحان. الغرامة ٥٠ ريال.'
        self.refuses('facebook.caption', ['سعر «50 ريال»', 'claims'], {'facebook.caption': text})
        for price in ('سعرها 15', 'بخمستعش دولار', '٢٠ ألف ل.س', '٥ د.ك', 'price: 15'):
            with self.subTest(price): self.assertTrue(P.money(price))
        for word in ('سعر البطاقة عند الجار', 'خمس بطاقات', 'مشهد 5'):
            with self.subTest(word): self.assertIsNone(P.money(word))
        self.warns('facebook.caption', ['خصم برقم'], {'facebook.caption': 'سقي الزرع وقت السفر عند مشتل ريحان. خصم ٢٠٪.'})
        gift = {'facebook.caption': 'سقي الزرع وقت السفر عند مشتل ريحان.\nأول بطاقة مجانية.'}
        self.warns('facebook.caption', ['«مجانية» بلا ادعاء مسجَّل'], gift)
        self.clean(gift, claims=[{'text': 'أول بطاقة مجانية', 'evidence': 'صفحة المنتج'}])
        self.assertIsNone(P.GRATIS.search('ask whoever is free?'))
        self.warns('facebook.caption', ['مبلغ في النصّ «50 ريال»'], {'facebook.caption': text}, claims=[{'text': 'الغرامة ٥٠ ريال', 'evidence': 'وثيقة البلدية'}])

    def test_promise_or_superiority(self):
        """وعد أو تفوّق. والنفي والسؤال والمقارنة ليست وعوداً."""
        for text in ('الأفضل في الزرع', 'أفضل منصة للزرع', 'نضمن لك زرعاً حياً', 'نتيجة مضمونة', 'الأول في سوريا', 'رقم ١ في السوق', 'المتجر الأول',
                     'أنت الأول، ومتجر الوحيد', '١٠٠٪ حي', 'رح يزيد مبيعاتك', 'مبيعاتك رح تزيد',
                     'منضمنلك زرعاً حياً', 'الأسرع بالتوصيل', 'أرخص الأسعار', 'أحسن من غيرها', 'الأكثر ثقة', 'المتجر الرائد', 'متجر رقم واحد', 'بلا منافس', 'ما له مثيل',
                     'الخيار المثالي', 'الأول عربياً', 'نتائج مذهلة', 'موثوق من آلاف التجار', 'زبائننا بيقولوا', 'trusted by 500 stores', 'award-winning', 'the fastest.',
                     'the best nursery in town, the best.', 'guaranteed green', 'grow your sales'):
            with self.subTest(text): self.assertTrue(P.promise(text))
        for text in ('ما نضمن لك شيئاً', 'مين يضمن؟', 'مضمون الرسالة', 'من الأفضل إنك تسأل', 'المتجر الأول كبير والثاني صغير', 'أول أصيص', 'افتح موقعك الأول',
                     'لا نتيجة مضمونة', "we don't guarantee it", 'the best time to water',
                     'اكتب مضمون رسالتك', 'المتجر الأول لك', 'رقم ١ في الطابور', 'مبيعاتك تزيد في المواسم والرد يتأخر',
                     'رقم واحد لكل الفروع', 'بديت من الأحدث واخترت الأسهل', 'أكبر الأبناء', 'رواد الأعمال', 'the cheapest evidence you have is time'):
            with self.subTest(text): self.assertIsNone(P.promise(text))
        for text in ('بأقل سعر', 'عملاء أكثر', 'ما تضيع أي رسالة', 'آلاف التجار يستخدمونها', 'الأكثر مبيعاً', 'أسعار مناسبة', 'never miss a message', 'instant replies'):
            with self.subTest(text): self.assertTrue(P.promise(text, P.DOUBT))
        self.warns('facebook.caption', ['يُقرأ وعداً', 'زباين أكثر'], {'facebook.caption': 'سقي الزرع وقت السفر. مشتل ريحان وزباين أكثر.'})
        self.refuses('facebook.caption', ['تفوّق بلا قياس', '«أفضل متجر»'], {'facebook.caption': 'سقي الزرع وقت السفر. مشتل ريحان أفضل متجر.'})
        cotton = {'facebook.caption': 'سقي الزرع وقت السفر. بطاقة مشتل ريحان قطن ١٠٠٪.'}
        self.refuses('facebook.caption', ['رقم مطلق'], cotton)
        self.warns('facebook.caption', ['رقم مطلق', 'وصف مثبت'], cotton, claims=[{'text': 'البطاقة قطن 100%', 'evidence': 'صفحة المنتج'}])
        self.refuses('cover', ['وعد بضمان'], {'cover.title': 'زرعك مضمون عندنا'})

    def test_generic_repeated_or_broken_hashtag(self):
        """وسم عام أو مكرّر أو مكسور."""
        for tag in ('#fyp', '#fypシ', '#Explore', '#إكسبلور', '#اكسبلور_الزرع', '#ترند'):
            with self.subTest(tag): self.refuses('tiktok.hashtags', ['وسم عام', tag], {'tiktok.hashtags': [tag]})
        self.refuses('tiktok.hashtags', ['وسم مكرّر'], {'tiktok.hashtags': ['#سقي_الزرع', '#سقي_الزّرع'.replace('ّ', '')]})
        self.refuses('tiktok.hashtags', ['في القائمة وفي النصّ معاً'], {'tiktok.caption': POSTS['tiktok']['caption'] + ' #سقي_الزرع'})
        for tag in ('سقي', '#سقي الزرع', '#2026', '#سقي،'):
            with self.subTest(tag): self.refuses('tiktok.hashtags', ['وسم مكسور'], {'tiktok.hashtags': [tag]})

    def test_no_receipt_or_an_older_version(self):
        """حزمة بلا إيصال، أو على نسخة ليست الأحدث."""
        self.refuses('asset', ['لا إيصال تسليم', 'which-pot'], item='which-pots')
        self.refuses('asset', ['لا إيصال تسليم'], lang='en')
        self.deliver('rayhan-which-pot-ar-v2.mp4', video='which-pot-v2')
        self.refuses('asset', ['which-pot-ar-v1.mp4', 'أحدث نسخة', 'which-pot-ar-v2.mp4', 'id-rayhan-which-pot-ar-v2'])

    def test_wide_cut_is_youtube_only(self):
        """النسخة العريضة: إيصالها في receipts-wide، ومنصّتها يوتيوب وحده، ولا تدخل قائمة المسلَّم ولا تغيّر فحص العمودية."""
        only = {'item': 'which-pot-wide', 'platforms': {'youtube': copy.deepcopy(POSTS['youtube'])}}
        self.refuses('asset', ['لا إيصال تسليم'], **only)
        name = 'rayhan-which-pot-wide-ar-v1.mp4'
        self.write(f'studio-state/rayhan/receipts-wide/which-pot/{name}.json', {'name': name, 'fileId': 'id-' + name[:-4], 'seconds': 40.0, 'video': 'which-pot',
                                                                               'verifiedAt': '2026-01-02T00:00:00+03:00', 'run': 'r1', 'lang': 'ar', 'shape': 'wide'})
        self.assertEqual([], [f'{f.path} · {f.why}' for f in self.found(**only) if f.level == P.NO])
        self.refuses('youtube', ['المنصّة ناقصة'], item='which-pot-wide', platforms={'instagram': copy.deepcopy(POSTS['instagram'])})
        self.assertNotIn(('which-pot-wide', 'ar'), P.Studio(self.root).delivered('rayhan'))
        self.refuses('facebook', ['المنصّة ناقصة', 'reel'], {'facebook': None})

    def test_video_needs_the_four_platforms(self):
        """المنصّات الأربع واجبة للفيديو."""
        self.refuses('facebook', ['المنصّة ناقصة', 'reel'], {'facebook': None})
        self.refuses('platforms', ['لا منصّة'], platforms={})
        self.refuses('myspace', ['غير معروفة', 'instagram'], platforms={**POSTS, 'myspace': {}})

    def test_format_fits_kind_and_length(self):
        """الشكل يناسب نوع المادة ومدّتها."""
        self.refuses('instagram.format', ['غير معروف', 'reel'], {'instagram.format': 'clip'})
        self.refuses('instagram.format', ['لا يناسب', 'فيديو'], {'instagram.format': 'image'})
        self.deliver('rayhan-which-pot-ar-v1.mp4', seconds=200.0)
        self.refuses('youtube.format', ['200', '180', 'غيّر الشكل إلى video'])
        self.warns('instagram.format', ['200', 'الموصى به حتى 180'])
        self.deliver('rayhan-which-pot-ar-v1.mp4', seconds=2.0)
        self.refuses('facebook.format', ['2 ث', 'أقل مدة 3'])

    def test_text_not_written_yet(self):
        """نصّ لم يُكتب بعد."""
        self.refuses('youtube.title', ['لم يُكتب بعد', 'العنوان', 'الوصف'], {'youtube.title': '', 'youtube.description': ' '})
        self.refuses('tiktok.caption', ['لم يُكتب بعد'], {'tiktok.caption': None})
        self.refuses('message', ['فارغة'], message='')

    def test_youtube_refuses_angle_brackets(self):
        """يوتيوب يرفض < و> في العنوان."""
        self.refuses('youtube.title', ['< أو >'], {'youtube.title': 'سقي الزرع وقت السفر <3'})

    def test_chapters_meet_every_condition(self):
        """شرط واحد ناقص يلغي قائمة الفصول كلها."""
        self.deliver('rayhan-which-pot-ar-v1.mp4', seconds=200.0)
        good = [{'at': '00:00', 't': 'الزرع يبس'}, {'at': '00:40', 't': 'دور كل أصيص'}, {'at': '01:30', 't': 'البطاقة عند الجار'}]
        def chapters(rows): return {'youtube.format': 'video', 'youtube.chapters': rows}
        self.warns('youtube.chapters', ['بلا فصول', 'chapters.py'], chapters([]))
        self.assertFalse([f for f in self.found(chapters(good)) if f.level == P.NO])
        for rows, parts in ((good[:2], ['2 فصول', 'الحدّ الأدنى 3']), ([{'at': '00:05', 't': 'أ'}] + good[1:], ['00:05', '00:00']),
                            (good[:2] + [{'at': '00:45', 't': 'قريب'}], ['الفصل 3', 'بعد 5 ث', '10']), (good[:2] + [{'at': '٠١:٣٠', 't': 'أ'}], ['الفصل 3', 'بأرقام لاتينية']),
                            (good[:2] + [{'at': '03:15', 't': 'آخر'}], ['آخر فصل', '5 ث']), (good[:2] + [{'at': '01:30', 't': ''}], ['بلا عنوان'])):
            with self.subTest(rows): self.refuses('youtube.chapters', parts, chapters(rows))
        self.deliver('rayhan-which-pot-ar-v1.mp4')
        self.warns('youtube.chapters', ['لا تظهر في Short'], {'youtube.chapters': [
            {'at': '00:00', 't': 'الزرع يبس'}, {'at': '00:12', 't': 'الدور'}, {'at': '00:25', 't': 'البطاقة'}]})

    def test_status_needs_another_reviewer(self):
        """لا حالة «منشور»، والمراجع غير الكاتب."""
        self.refuses('status', ['published', 'المالك وحده'], status='published')
        self.refuses('reviewedBy', ['بلا مراجع'], status='ready')
        self.refuses('status', ['من كتب'], status='ready', by='', reviewedBy='مراجع')
        self.refuses('reviewedBy', ['المراجع هو الكاتب نفسه'], status='reviewed', reviewedBy='كاتب ')
        self.clean(status='ready', reviewedBy='مراجع')

    def test_claim_needs_evidence(self):
        """ادعاء بلا نصّ أو بلا دليل، أو دليله مشهد غير موجود."""
        self.refuses('claims[0]', ['بلا نصّ'], claims=[{'text': '', 'evidence': 'المشهد 1'}])
        self.refuses('claims[0]', ['بلا دليل'], claims=[{'text': 'البطاقة تحمل الدور', 'evidence': ' '}])
        self.refuses('claims[0]', ['المشهد 9', '3 مشاهد'], claims=[{'text': 'البطاقة تحمل الدور', 'evidence': 'المشهد ٩'}])

    def test_owner_rules_file(self):
        """قاعدة المالك من ملفها الخاص، وملفٌ مكسور رفض."""
        self.write('studio-state/rayhan/rules.json', {'never': [{'re': 'صبار', 'allow': 'بلا صبار', 'why': 'المالك لا يبيع الصبّار'}]})
        self.refuses('facebook.caption', ['المالك لا يبيع الصبّار'], {'facebook.caption': 'سقي الزرع وقت السفر. صبّار من مشتل ريحان.'})
        self.clean({'facebook.caption': 'سقي الزرع وقت السفر.\nبلا صبّار من مشتل ريحان.'})
        self.write('studio-state/rayhan/rules.json', '{"never":[{"re":"("}]}')
        self.refuses('file', ['rules.json'])

    def test_cosmetics_claim_nothing_medical(self):
        """مادة تجميل: لا علاج ولا مدّة ولا نتيجة."""
        for text in ('يعالج الحبوب', 'النتيجة خلال أسبوع', 'رح تلاحظي الفرق', 'أيام قليلة وتشوفين الفرق', 'بعد ٣ أيام',
                     'يزيل التجاعيد', 'خلال أسبوع البشرة تصفى', 'heals dry skin'):
            with self.subTest(text): self.assertTrue(P.care_claim(text))
        for text in ('هذا مو علاج', 'التوصيل خلال يومين', 'ضعيه صباحاً ومساءً', 'استرجاع خلال أسبوع', 'بشرتك تتعب في أيام الصيف', 'في شهر رمضان', 'بأسبوع التخفيضات',
                     'اسألي طبيبك قبل أي علاج', 'شو الفرق؟ بتشوفي الفرق بين النوعين بالملمس'):
            with self.subTest(text): self.assertIsNone(P.care_claim(text))
        self.ready('rayhan-care', CARE)
        self.refuses('facebook.caption', ['كلام علاج', 'ما على العبوة'], {'facebook.caption': 'سقي الزرع وقت السفر. كريم مشتل ريحان يعالج البشرة.'}, pid='rayhan-care')

    def test_rival_name_from_memory(self):
        """اسم منافس من ذاكرة المشروع، والسياق يفصله عن الكلمة العادية."""
        self.ready('rayhan-shop', RIVALS)
        for text in ('بدل نرجس وقفة', 'متجر قفة', 'منصة نرجس'):
            with self.subTest(text): self.refuses('facebook.caption', ['منصّة منافسة'], {'facebook.caption': f'سقي الزرع وقت السفر عند مشتل ريحان، {text}.'}, pid='rayhan-shop')
        for text in ('قفة مشتريات', 'أصيص نرجس'):
            with self.subTest(text): self.assertIsNone(P.rival(text, ['نرجس', 'قفة']))
        self.assertIsNone(P.rival('متجر قفة', []))

    def test_shape_of_a_pack(self):
        """شكل الحزمة: المنصّة كائن، وكل حقل بنوعه، والنوع والرابط كما في الإيصال."""
        self.refuses('tiktok', ['كائناً'], {'tiktok': 'نصّ'})
        self.refuses('tiktok.hashtags', ['المطلوب قائمة'], {'tiktok.hashtags': '#سقي_الزرع'})
        self.refuses('tiktok.caption', ['المطلوب نصّ'], {'tiktok.caption': ['سطر']})
        self.warns('tiktok.captions', ['حقل لا تعرفه الأداة'], {'tiktok.captions': 'سقي الزرع'})
        self.refuses('file', ['«clip»', 'video'], kind='clip')
        self.refuses('file', ['«image»', 'المسلَّم «video»'], kind='image')
        self.refuses('asset', ['الرابط لا يطابق', P.drive('id-rayhan-which-pot-ar-v1')], {'asset.url': P.drive('id-other')})

    def test_broken_or_mismatched_file(self):
        """ملف مكسور، أو اسمه لا يطابق ما فيه."""
        self.write('studio-state/rayhan/posts/which-pot-ar.json', '{"schema": 1,\n "item": }')
        self.assertIn('السطر 2', P.Studio(self.root).judged('rayhan')[0][3][0].why)
        self.write('studio-state/rayhan/posts/which-pot-ar.json', {})
        self.write('studio-state/rayhan/posts/Which.json', self.pack(save=False))
        self.assertIn('ITEM-LANG.json', ' '.join(f.why for f in P.Studio(self.root).judged('rayhan')[0][3]))
        self.refuses('file', ['item', 'other', 'which-pot'], {'item': 'other'})
        self.refuses('file', ['schema'], schema=2)

    def test_missing_memory_or_limits_is_refused(self):
        """غياب الذاكرة أو حدود المنصّات رفض لا صمت."""
        (self.root / 'studio-state/rayhan/MEMORY.md').unlink()
        self.refuses('file', ['MEMORY.md', 'قيود المشروع'])
        self.write('studio-state/rayhan/MEMORY.md', '')
        (self.root / 'skills/publish-kit/platforms.json').unlink()
        self.refuses('limits', ['platforms.json', 'غير موجود'])


class Warns(Case):
    def setUp(self):
        super().setUp()
        self.ready()

    def test_first_line_longer_than_visible(self):
        """أول سطر أطول من الظاهر، وفي تيك توك أول جملة."""
        long = 'رجعنا من السفر بعد أسبوعين كاملين فوجدنا الريحان كله يابساً على الشبّاك'
        self.warns('instagram.caption', ['أول سطر', P.shown(long), 'والظاهر 44'], {'instagram.caption': long + '\nسقي الزرع وقت السفر. مشتل ريحان.'})
        self.warns('tiktok.caption', ['أول جملة', 'والظاهر 100'], {'tiktok.caption': 'سقي الزرع وقت السفر ' + 'مع الجار والجارة ' * 6 + 'عند مشتل ريحان.'})

    def test_more_than_one_call_to_action(self):
        """أكثر من فعل مطلوب."""
        body = 'سقي الزرع وقت السفر أسهل مع مشتل ريحان.\n'
        self.warns('facebook.caption', ['2 أفعال'], {'facebook.caption': body + 'زور الموقع.\nراسلنا عالصفحة.'})
        self.assertEqual(len(P.calls('ادخل الموقع وجرّبها')), 1)                     # جملة واحدة دعوة واحدة
        self.assertEqual(len(P.calls('جرّبها.\nشوف التفاصيل.\nوجرّبها الآن.')), 2)
        self.assertEqual(P.calls('الجار سقى الريحان مرتين.'), [])

    def test_keyword_missing_from_the_opening(self):
        """عبارة البحث ليست في أول سطرين ولا في عنوان يوتيوب."""
        self.warns('facebook.caption', ['سقي الزرع وقت السفر', 'أول سطرين'], {'facebook.caption': 'الجار نسي النعنع.\nوالريحان يبس.\nسقي الزرع وقت السفر عند مشتل ريحان.'})
        self.warns('tiktok.caption', ['أول 100 حرف'], {'tiktok.caption': 'الجار نسي النعنع. ' * 7 + 'سقي الزرع وقت السفر عند مشتل ريحان.'})
        self.warns('youtube.title', ['ليست في العنوان'], {'youtube.title': 'الجار حاضر والدور ضايع'})
        self.warns('youtube.title', ['بعد أول 40 حرفاً'], {'youtube.title': 'الجار حاضر والإبريق بيده والدور ضايع: سقي الزرع وقت السفر'})
        for keyword, text in (('سقي الزرع وقت السفر', 'لسقي زرعك بوقت سفرك'), ('رد تلقائي', 'جهّز للرد التلقائي'), ('qr code for flyers', 'A QR code on a flyer')):
            with self.subTest(keyword): self.assertTrue(P.says(keyword, text))        # السوابق واللواحق وحروف الجر لا تمنع
        self.assertFalse(P.says('سقي الزرع وقت السفر', 'الجار نسي النعنع'))

    def test_missing_alt_keyword_or_claim(self):
        """بلا نصّ بديل، أو كلمة بحث، أو ادعاء."""
        self.warns('instagram.alt', ['بلا نصّ بديل'], {'instagram.alt': ''})
        self.warns('keywords', ['لا عبارة بحث'], keywords=[])
        self.warns('claims', ['لا ادعاء مسجَّلاً'], claims=[])

    def test_platform_manners(self):
        """ما تكرهه كل منصّة، وكل حالة إنذار لا رفض."""
        base = 'سقي الزرع وقت السفر أسهل مع مشتل ريحان.\n'
        for path, value, part in (
                ('facebook.caption', base + 'تابعونا على الصفحة.', 'طلب متابعة'), ('facebook.caption', base + 'اكتب «تم» ونرسل لك.', 'طلب تفاعل مصطنع'),
                ('facebook.caption', base + '🌿🌿🌿', 'رصّ إيموجي'), ('facebook.caption', base + 'الزَّرعُ يَبِسَ', 'تشكيل زائد'),
                ('facebook.caption', 'هل تبحث عن سقي الزرع وقت السفر؟ مشتل ريحان.', 'افتتاح محفوظ'),
                ('facebook.caption', 'سقي الزرع وقت السفر يحتاج من يكتب الدور.', 'لا اسم العلامة ولا رابطها'),
                ('facebook.caption', base + 'العلبة فيها ٧٧ بطاقة.', 'الرقم 77 بلا أصل'),
                ('facebook.caption', base + 'صفحة @someone_else.', 'منشن @someone_else'), ('facebook.caption', base + 'هذا FREE عندنا.', 'بأحرف كبيرة'),
                ('instagram.caption', base + f'التفاصيل {URL}', 'لا يُضغط هنا'), ('tiktok.caption', base + 'الرابط في البايو.', 'يحتاج 1000 متابع'),
                ('youtube.description', base + f'https://{URL}', 'لا يُضغط: اكتب اسم الموقع'), ('youtube.title', 'سقي الزرع وقت السفر، من يسقي؟', 'العنوان سؤال'),
                ('tiktok.hashtags', ['#يوتيوب'], 'اسم منصّة وسماً'), ('facebook.caption', base + 'الرسالة وصلتهم.', 'راجع النحو'),
                ('youtube.description', base + '00:00 الزرع يبس\n00:20 الدور', 'فصول مكتوبة داخل الوصف'),
                ('youtube.hashtags', ['#زرع_أ', '#زرع_ب', '#زرع_ج', '#زرع_د'], '4 وسوم والموصى به 3'),
                ('instagram.caption', 'لكل أصيص يومه\nسقي الزرع وقت السفر. مشتل ريحان.', 'عنوان الغلاف')):
            with self.subTest(part): self.warns(path.split('.')[0], [part], {path: value})
        self.clean({'facebook.caption': base + 'في العلبة ٣٠ بطاقة.'})                # الرقم من السكربت: «ثلاثين»

    def test_cover_is_the_title_of_its_scene(self):
        """الغلاف عنوان مشهده، من ثلاث إلى خمس كلمات."""
        self.warns('cover', ['مكتوب «لكل أصيص يومه»'], {'cover.title': 'الجار نسي الريحان'})
        self.warns('cover', ['المشهد 9', 'من 0 إلى 2'], {'cover.scene': 9})
        self.warns('cover', ['2 كلمات'], {'cover.title': 'لكل أصيص'})
        self.warns('cover', ['بلا عنوان غلاف'], {'cover.title': ''})

    def test_first_line_says_something_new(self):
        """أول سطر غير الغلاف وغير أول جملة منطوقة، وسطر طويل تقع فيه كلمات الغلاف ليس إعادة."""
        for first, cover, same in (('لكل أصيص يومه', 'لكل أصيص يومه', True), ('يومه لكل أصيص عندك', 'لكل أصيص يومه', True), ('الجار نسي النعنع', 'لكل أصيص يومه', False),
                                   ('بطاقة على كل أصيص تقول للجار يومه ودوره وكم يحتاج من الماء كل مرة', 'لكل أصيص يومه', False)):
            with self.subTest(first): self.assertEqual(P.again(first, cover), same)

    def test_text_copied_from_another_pack(self):
        """نصّ منسوخ من حزمة مشروع شقيق، أو بتبديل كلمتين."""
        self.ready('rayhan-two')
        self.pack(pid='rayhan-two')
        self.warns('tiktok.caption', ['النصّ نفسه في حزمة rayhan-two/which-pot-ar'])
        self.warns('facebook.caption', ['يطابق إنستغرام', '%'], {
            'facebook.caption': 'رجعنا من السفر والريحان يابس.\nسقي الزرع وقت السفر يضيع حين لا يعرف الجار دور كل أصيص.\nمشتل ريحان يطبع الدور على بطاقة.'})

    def test_every_platform_has_its_own_opening(self):
        """أول سطر واحد على منصّتين، ونصّ مقصوص من نصّ منصّة أخرى."""
        first, *rest = POSTS['instagram']['caption'].split('\n')
        self.warns('facebook', ['أول سطر هو نفسه في إنستغرام'], {'facebook.caption': first + '\n' + POSTS['facebook']['caption']})
        self.warns('tiktok.caption', ['يطابق إنستغرام', '%'], {'tiktok.caption': ' '.join([first] + rest[:2])})

    def test_seconds_as_in_the_receipt(self):
        """مدة مكتوبة غير مدة الملف المسلَّم."""
        self.warns('asset', ['99', '40', 'seconds'], {'asset.seconds': 99})

    def test_number_banned_in_memory(self):
        """رقم وارد في «ما لا يُقال»، إلا سطراً يأمر بذكره."""
        self.project(memory='- في العلبة 30 بطاقة.\n## ما لا يُقال\n- «سقينا 5000 أصيص».\n- «تكفي 45 يوماً» يُذكر حين نتكلم عن العلبة.\n- «سقينا 60 حديقة» لا يُذكر.\n')
        for n in (5000, 60): self.warns('facebook.caption', [n, 'ما لا يُقال'], {'facebook.caption': f'سقي الزرع وقت السفر مع مشتل ريحان، و{n} أصيص.'})
        self.clean({'facebook.caption': 'سقي الزرع وقت السفر مع مشتل ريحان.\nوالعلبة تكفي 45 يوماً.'})


class Images(Case):
    """الصورة والستوري لهما أشكالهما، ولا يُطلب لهما ما لا يناسبهما."""

    def setUp(self):
        super().setUp()
        self.project()
        self.image('rayhan-poster-ar.png')
        self.image('rayhan-story-ar.png', 'story')

    def shot(self, item, posts, kind, ratio):
        name = f'rayhan-{item}-ar.png'
        asset = {'name': name, 'fileId': 'id-' + name[:-4], 'url': P.drive('id-' + name[:-4]), 'seconds': None, 'ratio': ratio}
        return dict(item=item, kind=kind, asset=asset, platforms=posts, claims=[])

    def test_poster_platforms(self):
        """البوستر على إنستغرام وفيسبوك، ولا يوتيوب."""
        two = {'instagram': {**POSTS['instagram'], 'format': 'image'}, 'facebook': {**POSTS['facebook'], 'format': 'image'}}
        self.clean(**self.shot('poster', two, 'image', '4:5'))
        self.refuses('youtube', ['لا حزمة هنا', 'صورة'], **self.shot('poster', {**two, 'youtube': POSTS['youtube']}, 'image', '4:5'))
        self.warns('facebook', ['المنصّة ناقصة'], **self.shot('poster', {'instagram': two['instagram']}, 'image', '4:5'))
        self.warns('tiktok', ['المنصّة ناقصة', 'photo'], **self.shot('poster', two, 'image', '9:16'))

    def test_carousel_slides_are_one_post(self):
        """شرائح الكاروسيل مادة واحدة بترتيبها وبأحدث نسخة من كل شريحة، واللغتان مادتان."""
        for n, v in ((2, 1), (1, 1), (3, 1), (2, 2)): self.image(f'rayhan-which-pot-carousel-ar-0{n}-v{v}.png', 'carousel', topic='which-pot')
        self.image('rayhan-which-pot-carousel-en-01-v1.png', 'carousel', topic='which-pot')
        got = P.Studio(self.root).delivered('rayhan')
        self.assertEqual(sorted(got), [('poster', 'ar'), ('story', 'ar'), ('which-pot-carousel', 'ar'), ('which-pot-carousel', 'en')])
        deck = got['which-pot-carousel', 'ar']
        self.assertEqual([x['name'][-9:-4] for x in deck['slides']], ['01-v1', '02-v2', '03-v1'])
        self.assertEqual((deck['kind'], deck['name'], deck['version']), ('carousel', 'rayhan-which-pot-carousel-ar-01-v1.png', 2))
        code, out = self.run_cli('status', 'rayhan')
        self.assertIn('which-pot-carousel-ar · كاروسيل من 3 شرائح', out)
        self.assertEqual(self.run_cli('rayhan', 'new', 'which-pot-carousel')[0], 0)
        pack = json.loads((self.root / 'studio-state/rayhan/posts/which-pot-carousel-ar.json').read_text(encoding='utf-8'))
        self.assertEqual((pack['kind'], list(pack['platforms'])), ('carousel', ['instagram', 'facebook']))
        two = {'instagram': {**POSTS['instagram'], 'format': 'carousel'}, 'facebook': {**POSTS['facebook'], 'format': 'image'}}
        pack.update(platforms=two, message='الدور على البطاقة', audience='من يسافر', keywords=['سقي الزرع وقت السفر'], cover={'title': 'لكل أصيص يومه', 'scene': 0})
        self.write('studio-state/rayhan/posts/which-pot-carousel-ar.json', pack)
        self.assertEqual(self.run_cli('rayhan', 'export', 'which-pot-carousel')[0], 0)
        sheet = (self.root / '.studio-local/publish/rayhan/which-pot-carousel-ar/instagram.txt').read_text(encoding='utf-8')
        self.assertLess(sheet.index('ar-01-v1.png'), sheet.index('ar-02-v2.png'))
        with (self.root / '.studio-local/publish/rayhan/rayhan.csv').open(encoding='utf-8-sig', newline='') as f: row = next(csv.DictReader(f))
        self.assertEqual(len(row['media_url'].split(', ')), 3)
        item = next(x for x in P.board_data(self.root)['projects'][0]['items'] if x['item'] == 'which-pot-carousel' and x['lang'] == 'ar')
        self.assertEqual(len(item['asset']['slides']), 3)
        self.image('rayhan-which-pot-carousel-ar-04-v1.png', 'carousel', topic='which-pot')
        found = next(f for stem, _, _, f in P.Studio(self.root).judged('rayhan') if stem == 'which-pot-carousel-ar')
        self.assertEqual([(f.level, f.path) for f in found if 'شريحة' in f.why], [(P.NO, 'instagram.format')])

    def test_tall_design_where_the_poster_does_not_fit(self):
        """تيك توك لا يأخذ 4:5: ورقته تسمّي ستوري التصميم نفسه، وإنستغرام يبقى على البوستر. ونسخة مختلفة ليست التصميم نفسه."""
        post = {'format': 'photo', 'title': 'جار وخمسة أصص', 'caption': f'سقي الزرع وقت السفر عند مشتل ريحان: {URL}', 'hashtags': ['#سقي_الزرع'], 'alt': 'رسمة لجار أمام خمسة أصص.'}
        three = {'instagram': {**POSTS['instagram'], 'format': 'image'}, 'facebook': {**POSTS['facebook'], 'format': 'image'}, 'tiktok': post}
        shot = self.shot('poster', three, 'image', '4:5')
        self.clean(**shot)
        self.assertEqual(self.run_cli('rayhan', 'export', 'poster')[0], 0)
        home = self.root / '.studio-local/publish/rayhan'
        sheet = {p: (home / 'poster-ar' / f'{p}.txt').read_text(encoding='utf-8') for p in three}
        self.assertIn('الملف: rayhan-story-ar.png · نسخة 9:16', sheet['tiktok'])
        self.assertIn('الملف: rayhan-poster-ar.png\n', sheet['instagram'])
        with (home / 'rayhan.csv').open(encoding='utf-8-sig', newline='') as f: used = {r['platform']: r['media_name'] for r in csv.DictReader(f)}
        self.assertEqual(used, {'instagram': 'rayhan-poster-ar.png', 'facebook': 'rayhan-poster-ar.png', 'tiktok': 'rayhan-story-ar.png'})
        self.image('rayhan-story-ar-v2.png', 'story')
        self.warns('tiktok.format', ['النسبة 4:5', '9:16'], **shot)

    def test_cover_image_belongs_to_its_film(self):
        """صورة الغلاف تُرفع مع فيلمها، فلا تُعدّ منشوراً ناقصاً. وبلا فيلم تبقى ظاهرة."""
        self.image('rayhan-which-pot-cover-ar-v1.png', 'cover', topic='which-pot')
        self.assertIn(('which-pot-cover', 'ar'), P.Studio(self.root).delivered('rayhan'))
        self.deliver('rayhan-which-pot-ar-v1.mp4')
        got = P.Studio(self.root).delivered('rayhan')
        self.assertNotIn(('which-pot-cover', 'ar'), got)
        self.assertEqual(got['which-pot', 'ar']['coverFile']['name'], 'rayhan-which-pot-cover-ar-v1.png')
        self.pack()
        self.assertEqual(self.run_cli('rayhan', 'export', 'which-pot')[0], 0)
        self.assertIn('صورة الغلاف جاهزة: rayhan-which-pot-cover-ar-v1.png', (self.root / '.studio-local/publish/rayhan/which-pot-ar/youtube.txt').read_text(encoding='utf-8'))

    def test_cover_of_a_second_edition(self):
        """فيلم أُعيد بنسخة ثانية فحمل غلافه `-v2` في وسط اسمه: هو غلاف الفيلم نفسه لا مادة بلا حزمة."""
        self.deliver('rayhan-which-pot-ar-v2.mp4')
        self.image('rayhan-which-pot-v2-cover-ar-v1.png', 'cover', topic='which-pot-v2')
        got = P.Studio(self.root).delivered('rayhan')
        self.assertEqual([k for k in got if 'cover' in k[0]], [])
        self.assertEqual(got['which-pot', 'ar']['coverFile']['name'], 'rayhan-which-pot-v2-cover-ar-v1.png')

    def test_story_is_a_link_sticker(self):
        """الستوري ملصق رابط لا كابشن."""
        insta = {'format': 'story', 'caption': 'شوف البطاقات', 'link': f'https://{URL}'}
        self.clean(**self.shot('story', {'instagram': insta, 'facebook': {'format': 'story'}}, 'story', '9:16'))
        for post, path, part in (({**insta, 'caption': 'شوف كل البطاقات عندنا اليوم'}, 'instagram.caption', 'من كلمتين إلى أربع'),
                                 ({**insta, 'link': ''}, 'instagram.link', 'بلا رابط'),
                                 ({**insta, 'hashtags': ['#زرع']}, 'instagram.hashtags', 'بلا وسوم')):
            with self.subTest(part): self.warns(path, [part], **self.shot('story', {'instagram': post, 'facebook': {'format': 'story'}}, 'story', '9:16'))
        self.warns('facebook', ['لا ملصق رابط'], **self.shot('story', {'instagram': insta, 'facebook': insta}, 'story', '9:16'))

    def test_story_poll(self):
        """التصويت سؤال ثم خيارات بينها «/»، وسؤال بلا خيارات ملصق أسئلة، ولا تصويت خارج الستوري."""
        shot = lambda **more: self.shot('story', {'instagram': {'format': 'story', 'caption': 'شوف البطاقات', 'link': f'https://{URL}', **more}, 'facebook': {'format': 'story'}}, 'story', '9:16')
        for good in ('مين سقى الريحان؟ أنا / الجار', 'شو اسم ريحانتك؟'):
            with self.subTest(good): self.clean(**shot(poll=good))
        for bad, part in (('مين سقى الريحان؟ أنا', 'من ٢ إلى ٤'), ('سقيتي؟ إي / لأ / يمكن / بكرا / نسيت', 'من ٢ إلى ٤'), ('مين سقى الريحان', 'السؤال بعلامته'),
                          ('مين سقاه؟ أنا / الجار اللي ساكن فوق السطوح من زمان', 'خيار طويل')):
            with self.subTest(bad): self.warns('instagram.poll', [part], **shot(poll=bad))
        self.assertIn('poll', P.Studio(self.root).blank('instagram', 'story'))
        self.assertNotIn('poll', P.Studio(self.root).blank('facebook', 'story'))

    def test_the_poll_needs_an_empty_place_above_the_buttons(self):
        """مكان الملصق يُقاس من الصورة: تصميم ممتلئ يُقال عنه ذلك قبل المراجعة لا بعدها، ومن كتب أن التصويت في ستوري ثانية فقد حلّه."""
        try: import numpy as np; from PIL import Image
        except ImportError: self.skipTest('لا مكتبة صور هنا')
        from tools.text_low import spot
        busy = (np.random.default_rng(3).integers(0, 2, (240, 135, 1)) * 255).repeat(3, 2).astype('uint8'); f = self.root / 'one.png'; Image.fromarray(busy).resize((1080, 1920), Image.NEAREST).save(f); self.assertEqual(spot(f), [])
        a = np.asarray(Image.open(f)).copy(); a[700:1040, 490:1030] = 90; Image.fromarray(a).save(f); x, y = spot(f); self.assertTrue(44 <= x <= 49 and 36 <= y <= 40, (x, y)); self.assertIn('يمين', P.place([x, y]))
        a[700:1040, 490:1030] = np.asarray(Image.open(f))[0:340, 0:540]; a[1600:1910, 60:1000] = 90; Image.fromarray(a).save(f); self.assertEqual(spot(f), [], 'الفراغ تحت خطّ الأزرار ليس مكاناً')
        # والحزمة نفسها: تُنبَّه على تصميم ممتلئ، وتسكت حين تكتب أن التصويت في ستوري ثانية (كان اسم النمط مستعملاً لغيره في الملف، فلم يسكت التنبيه)
        pack = lambda **more: self.shot('story', {'instagram': {'format': 'story', 'caption': 'شوف البطاقات', 'link': f'https://{URL}', 'poll': 'مين سقاه؟ أنا / الجار'}, 'facebook': {'format': 'story'}}, 'story', '9:16') | more
        for name in {x['name'] for x in json.loads((self.root / 'studio-state/images.json').read_text(encoding='utf-8')) if 'story' in x['name']} | {'rayhan-story-ar.png'}: (self.root / '.studio-local/images').mkdir(parents=True, exist_ok=True); Image.fromarray(busy).resize((1080, 1920), Image.NEAREST).save(self.root / '.studio-local/images' / name)
        self.warns('instagram.poll', ['لا مساحة فاضية'], **pack()); self.clean(**pack(notes='التصويت في ستوري ثانية بعدها.'))


class Shelf(Case):
    """ما قال عنه المالك «مؤجل غير صالح» لا يظهر جاهزاً للنشر، ولا يُحذف."""

    def test_shelved_film_and_its_pack_leave_the_board_but_stay_on_disk(self):
        self.ready(); self.deliver('rayhan-old-look-ar-v1.mp4', video='old-look', archived='2026-12-22')
        self.pack(); self.pack(item='old-look')
        s = P.Studio(self.root)
        self.assertEqual(sorted(s.delivered('rayhan')), [('which-pot', 'ar')]); self.assertEqual(s.shelved('rayhan'), {('old-look', 'ar')})
        self.assertEqual([stem for stem, *_ in s.judged('rayhan')], ['which-pot-ar'])
        self.assertEqual([x['item'] for x in s.board()['projects'][0]['items']], ['which-pot'])
        self.assertTrue((self.root / 'studio-state/rayhan/posts/old-look-ar.json').is_file())

    def test_a_newer_live_version_brings_the_item_back(self):
        self.ready(); self.deliver('rayhan-which-pot-ar-v2.mp4', archived='2026-12-22')
        s = P.Studio(self.root)
        self.assertEqual(s.delivered('rayhan')['which-pot', 'ar']['version'], 1); self.assertEqual(s.shelved('rayhan'), set())

    def test_shelved_carousel_and_image(self):
        self.project()
        for n in (1, 2): self.image(f'rayhan-old-carousel-ar-0{n}-v1.png', 'carousel', archived='2026-12-22'); self.image(f'rayhan-new-carousel-ar-0{n}-v1.png', 'carousel')
        self.image('rayhan-poster-ar-v1.png', 'poster', archived='2026-12-22')
        s = P.Studio(self.root)
        self.assertEqual(sorted(s.delivered('rayhan')), [('new-carousel', 'ar')]); self.assertEqual(s.shelved('rayhan'), {('old-carousel', 'ar'), ('poster', 'ar')})


class Goods(Case):
    """المنتج الحقيقي: قواعد عبوته تُفحص في كل منصّة. المنتجات هنا متخيَّلة."""
    RULES = {'hold': {'ladder': 'حتى يقرّر المالك'}, 'apart': [[['tonic', 'pill'], 'المكوّن نفسه في الاثنين']],
             'any': {'never': [{'re': 'مضمون', 'why': 'لا نتيجة مضمونة'}]},
             'products': {'tonic': {'must': [{'re': 'خارجي', 'say': 'للاستعمال الخارجي'}], 'never': [{'re': 'يطول', 'why': 'لا وعد بطول'}]}, 'pill': {}, 'ladder': {}}}
    SAY = '\nللاستعمال الخارجي فقط.'

    def setUp(self):
        super().setUp()
        self.ready()
        self.write('studio-state/products/rules.json', self.RULES)

    def all_say(self, *leave):
        """الجملة اللازمة في منصّات الحزمة كلها إلا ما يُترك."""
        return {f'{p}.{b}': POSTS[p][b] + self.SAY for p, b in (('instagram', 'caption'), ('tiktok', 'caption'), ('youtube', 'description'), ('facebook', 'caption')) if p not in leave}

    def test_required_sentence_in_every_platform(self):
        """الجملة اللازمة تغيب عن منصّة واحدة فتُرفض تلك وحدها."""
        self.clean(self.all_say(), products=['tonic'])
        got = self.found(self.all_say('tiktok'), products=['tonic'])
        self.assertEqual([f.path for f in got if 'للاستعمال الخارجي' in f.why], ['tiktok'])
        self.clean()                                                                    # ومادة بلا منتج لا تُسأل عنها

    def test_forbidden_word_in_any_field(self):
        """الممنوع يُرفض في النصّ والوسم وعنوان الغلاف."""
        self.refuses('instagram.hashtags', ['لا وعد بطول'], {**self.all_say(), 'instagram.hashtags': ['#زرع_يطول']}, products=['tonic'])
        self.refuses('youtube.title', ['لا نتيجة مضمونة'], {**self.all_say(), 'youtube.title': 'سقي الزرع وقت السفر، نموّه مضمون'}, products=['tonic'])
        self.refuses('cover', ['لا وعد بطول'], {**self.all_say(), 'cover': {'title': 'كل أصيص يطول اليوم'}}, products=['tonic'])

    def test_products_come_from_the_film(self):
        """المنتج في صور السكربت يُفحص وإن لم تذكره الحزمة، والهيكل الجديد يكتبه ويذكّر بجمله."""
        self.write('.studio-local/projects/rayhan/videos/which-pot/edit/creative.json', {'scenes': SCENES, 'familyPics': {'tonic': 'x.png'}})
        self.refuses('instagram', ['للاستعمال الخارجي'])
        (self.root / 'studio-state/rayhan/posts/which-pot-ar.json').unlink()
        code, out = self.run_cli('rayhan', 'new', 'which-pot')
        self.assertEqual((code, json.loads((self.root / 'studio-state/rayhan/posts/which-pot-ar.json').read_text(encoding='utf-8'))['products']), (0, ['tonic']))
        self.assertIn('للاستعمال الخارجي', out)

    def test_products_come_from_the_picture(self):
        """صفّ الصورة في السجلّ يسمّي منتجاتها."""
        self.image('rayhan-poster-ar-v1.png', products=['ladder'])
        self.run_cli('rayhan', 'new', 'poster-ar')
        got = next(f for stem, _, _, f in P.Studio(self.root).judged('rayhan') if stem == 'poster-ar')
        self.assertTrue(any(f.path == 'products' and 'موقوف' in f.why for f in got), got)

    def test_story_is_a_sticker(self):
        """الستوري ملصق رابط: لا جمل لازمة، والممنوع يبقى ممنوعاً."""
        self.image('rayhan-story-ar-v1.png', kind='story', products=['tonic'])
        self.run_cli('rayhan', 'new', 'story-ar')
        found = lambda: next(f for stem, _, _, f in P.Studio(self.root).judged('rayhan') if stem == 'story-ar')
        self.assertFalse([f for f in found() if 'للاستعمال الخارجي' in f.why])
        path = self.root / 'studio-state/rayhan/posts/story-ar.json'
        d = json.loads(path.read_text(encoding='utf-8')); d['platforms']['instagram'].update(caption='نموّ مضمون', link=f'https://{URL}')
        self.write(str(path.relative_to(self.root)), d)
        self.assertTrue([f for f in found() if 'لا نتيجة مضمونة' in f.why])

    def test_pair_and_missing_rules(self):
        """منتجان لا يجتمعان يُرفضان، ومادة منتج بلا ملف قواعد لا تُعتمد."""
        self.refuses('products', ['المكوّن نفسه'], self.all_say(), products=['tonic', 'pill'])
        (self.root / 'studio-state/products/rules.json').unlink()
        self.refuses('products', ['tonic', 'اكتبها من دليل المنتج'], self.all_say(), products=['tonic'])
        self.write('studio-state/products/rules.json', '{')
        self.refuses('products', ['لا يُقرأ'], self.all_say(), products=['tonic'])


class New(Case):
    def setUp(self):
        super().setUp()
        self.ready()

    def made(self, item='which-pot-ar', pid='rayhan'): return json.loads((self.root / f'studio-state/{pid}/posts/{item}.json').read_text(encoding='utf-8'))

    def test_skeleton_invents_nothing(self):
        """هيكل من الإيصال والسكربت، ونصوصه فارغة."""
        code, out = self.run_cli('rayhan', 'new', 'which-pot')
        d = self.made()
        self.assertEqual(code, 0)
        self.assertEqual({k: d[k] for k in ('schema', 'project', 'item', 'kind', 'lang', 'status', 'reviewedBy', 'message', 'audience', 'keywords')},
                         {'schema': 1, 'project': 'rayhan', 'item': 'which-pot', 'kind': 'video', 'lang': 'ar', 'status': 'draft',
                          'reviewedBy': '', 'message': '', 'audience': '', 'keywords': []})
        self.assertEqual(d['asset'], {'name': 'rayhan-which-pot-ar-v1.mp4', 'fileId': 'id-rayhan-which-pot-ar-v1',
                                      'url': P.drive('id-rayhan-which-pot-ar-v1'), 'seconds': 40.0, 'ratio': ''})
        self.assertEqual({p: v['format'] for p, v in d['platforms'].items()}, {'instagram': 'reel', 'tiktok': 'video', 'youtube': 'short', 'facebook': 'reel'})
        for p, post in d['platforms'].items():
            self.assertFalse([v for k, v in post.items() if k != 'format' and v], p)
            self.assertEqual(set(post), set(POSTS[p]), p)                                  # الحقول كما في المواصفة
        self.assertEqual(d['cover'], {'title': 'لكل أصيص يومه', 'scene': 1})               # أول عنوان مقروء وليس سؤالاً
        self.assertEqual([c['evidence'] for c in d['claims']], ['المشهد 2: صورة البطاقة المطبوعة', 'المشهد 3: صفحة المنتج'])
        self.assertIn(f'https://{URL}', out)
        self.assertIn('caption 300 والظاهر 44'.replace('caption', 'الكابشن'), out)

    def test_never_overwrites_a_pack(self):
        """لا يستبدل حزمة موجودة."""
        self.pack()
        before = self.tree()
        code, out = self.run_cli('rayhan', 'new', 'which-pot')
        self.assertEqual((code, self.tree()), (1, before))
        self.assertIn('لن تُستبدل', out)

    def test_empty_skeleton_fails_the_check(self):
        """الهيكل الفارغ لا يمرّ من الفحص."""
        self.run_cli('rayhan', 'new', 'which-pot')
        code, out = self.run_cli('rayhan', 'check', 'which-pot')
        self.assertEqual(code, 1)
        self.assertEqual(out.count('لم يُكتب بعد'), 4)

    def test_long_video_gets_measured_chapters(self):
        """فيديو طويل بفصول مقيسة من توقيت توليده."""
        scenes = [{**s, 'chapter': c} for s, c in zip(SCENES, ('الزرع يبس', 'لكل أصيص · يومه', 'البطاقة عند الجار'))]
        self.deliver('rayhan-long-ar-v1.mp4', video='long', seconds=200.4, scenes=scenes)
        edit = '.studio-local/projects/rayhan/videos/long/edit/'
        self.write(edit + 'old/timings.json', {'duration': 150, 'cues': [{'startSec': 0}, {'startSec': 20}, {'startSec': 50}]})
        self.write(edit + 'r1/timings.json', {'duration': 200.0, 'cues': [{'startSec': 0}, {'startSec': 61.2}, {'startSec': 130.9}]})
        self.run_cli('rayhan', 'new', 'long')
        yt = self.made('long-ar')['platforms']['youtube']
        self.assertEqual((yt['format'], yt['chapters']), ('video', [
            {'at': '00:00', 't': 'الزرع يبس'}, {'at': '01:01', 't': 'لكل أصيص، يومه'}, {'at': '02:10', 't': 'البطاقة عند الجار'}]))
        self.write(edit + 'r1/timings.json', {'duration': 100, 'cues': [{'startSec': 0}, {'startSec': 30}, {'startSec': 60}]})
        self.assertEqual(P.Studio(self.root).chapters('rayhan', P.Studio(self.root).delivered('rayhan')[('long', 'ar')]), [])   # لا توقيت يطابق المدة

    def test_refused_skeletons(self):
        """مادة غير مسلَّمة، أو إنجليزي لمشروع عربي فقط: لا هيكل ولا ملف."""
        self.ready('rayhan-ar', ARABIC_ONLY)
        self.deliver('rayhan-ar-which-pot-en-v1.mp4', 'rayhan-ar')
        before = self.tree()
        for args, part in ((('rayhan', 'new', 'which-pit'), 'which-pot'), (('rayhan', 'new', 'which-pot', '--lang', 'en'), 'عربي'),
                           (('rayhan-ar', 'new', 'which-pot', '--lang', 'en'), 'عربي فقط')):
            code, out = self.run_cli(*args)
            with self.subTest(args): self.assertEqual((code, part in out), (1, True))
        self.assertEqual(self.tree(), before)

    def test_image_and_story_skeletons(self):
        """صورة وستوري بأشكالهما، والنسبة مقيسة من الملف."""
        self.image('rayhan-poster-ar-v2.png')
        self.image('rayhan-story-ar.png', 'story')
        png = b'\x89PNG\r\n\x1a\n' + struct.pack('>I', 13) + b'IHDR' + struct.pack('>II', 2160, 2700)
        (self.root / '.studio-local/images').mkdir(parents=True)
        (self.root / '.studio-local/images/rayhan-poster-ar.png').write_bytes(png)        # محفوظة محلياً بلا رقم نسخة
        self.run_cli('rayhan', 'new', 'poster')
        self.run_cli('rayhan', 'new', 'story')
        poster, story = self.made('poster-ar'), self.made('story-ar')
        self.assertEqual((poster['asset']['name'], poster['asset']['ratio'], poster['kind']), ('rayhan-poster-ar-v2.png', '4:5', 'image'))
        self.assertEqual({p: v['format'] for p, v in poster['platforms'].items()}, {'instagram': 'image', 'facebook': 'image'})
        self.assertEqual(story['platforms'], {'instagram': {'format': 'story', 'caption': '', 'link': '', 'poll': ''}, 'facebook': {'format': 'story'}})


class Export(Case):
    def setUp(self):
        super().setUp()
        self.ready()
        self.out = self.root / '.studio-local/publish/rayhan'

    def test_sheet_follows_the_paste_order(self):
        """ورقة لكل منصّة بترتيب اللصق."""
        self.pack({'youtube.pinnedComment': 'أي زرعة عندك تعطش أول؟'}, status='ready', reviewedBy='مراجع')
        code, _ = self.run_cli('rayhan', 'export')
        self.assertEqual(code, 0)
        self.assertEqual({f.name for f in (self.out / 'which-pot-ar').iterdir()}, {f'{p}.txt' for p in POSTS})
        yt = (self.out / 'which-pot-ar/youtube.txt').read_text(encoding='utf-8')
        order = [yt.index(x) for x in ('جاهزة. راجعها مراجع', 'rayhan-which-pot-ar-v1.mp4', 'الغلاف: «لكل أصيص يومه» من المشهد 2', POSTS['youtube']['title'],
                                       POSTS['youtube']['description'] + '\n\n#سقي_الزرع', 'مشتل ريحان, سقي الزرع', 'أي زرعة عندك تعطش أول؟')]
        self.assertEqual(order, sorted(order))
        def boxes(p): return re.findall(r'━━━ (.+?)(?: · .*)? ━━━', (self.out / f'which-pot-ar/{p}.txt').read_text(encoding='utf-8'))
        self.assertEqual({p: boxes(p) for p in POSTS}, {
            'instagram': ['الكابشن والوسوم', 'النص البديل', 'بيد الناشر داخل التطبيق'], 'tiktok': ['الكابشن والوسوم'],
            'youtube': ['العنوان', 'الوصف والوسوم', 'قائمة التشغيل', 'العلامات', 'التعليق المثبّت'], 'facebook': ['العنوان', 'الكابشن']})
        self.assertIn(POSTS['tiktok']['caption'] + ' #سقي_الزرع', (self.out / 'which-pot-ar/tiktok.txt').read_text(encoding='utf-8'))      # سطر واحد
        self.assertIn('1. عاين الغلاف قبل النشر.', (self.out / 'which-pot-ar/instagram.txt').read_text(encoding='utf-8'))
        self.pack({'cover.title': '«لكل أصيص يومه»'})
        self.run_cli('rayhan', 'export')
        self.assertIn('الغلاف: «لكل أصيص يومه» من', (self.out / 'which-pot-ar/youtube.txt').read_text(encoding='utf-8'))

    def test_what_to_mind_before_publishing_travels_with_the_text(self):
        """شرط النشر يصل مع النصّ نفسه: ملاحظة الحزمة، والمنتج الذي لم يُطلق."""
        read = lambda pid: (self.root / f'.studio-local/publish/{pid}/which-pot-ar/facebook.txt').read_text(encoding='utf-8')
        self.pack(status='ready', reviewedBy='مراجع'); self.run_cli('rayhan', 'export'); self.assertNotIn('قبل النشر:', read('rayhan'))
        self.pack({'notes': 'لا يُنشر في أسبوع «الدور» نفسه.'}); self.run_cli('rayhan', 'export')
        text = read('rayhan'); self.assertLess(text.index('قبل النشر: لا يُنشر في أسبوع «الدور» نفسه.'), text.index('الملف: '))
        studio = P.Studio(self.root); ctx = studio.context('rayhan'); ctx.soon = True
        self.assertEqual(P.before(ctx, {'notes': 'تأكّد من التوفّر.'}), 'المنتج «قريباً»: يُنشر مع إطلاقه لا قبله. تأكّد من التوفّر.')
        self.assertIn('لا يُنشر في أسبوع', next(x for p in P.board_data(self.root)['projects'] for x in p['items'] if x['item'] == 'which-pot')['before'])

    def test_chapters_are_pasted_in_the_description(self):
        """الفصول تُلصق داخل الوصف."""
        self.deliver('rayhan-which-pot-ar-v1.mp4', seconds=200.0)
        rows = [{'at': '00:00', 't': 'الزرع يبس'}, {'at': '00:40', 't': 'الدور'}, {'at': '01:30', 't': 'البطاقة'}]
        self.pack({'youtube.format': 'video', 'youtube.chapters': rows})
        self.run_cli('rayhan', 'export')
        self.assertIn('\n\n00:00 الزرع يبس\n00:40 الدور\n01:30 البطاقة\n\n#سقي_الزرع', (self.out / 'which-pot-ar/youtube.txt').read_text(encoding='utf-8'))

    def test_one_neutral_csv(self):
        """ملف CSV واحد محايد يقرؤه إكسل."""
        self.pack(status='ready', reviewedBy='مراجع')
        self.deliver('rayhan-dry-ar-v1.mp4', video='dry')
        self.pack({'instagram.caption': 'سقي الزرع وقت السفر، "بفاصلة"\nوسطر ثانٍ عند مشتل ريحان.'}, item='dry')
        self.run_cli('rayhan', 'export')
        raw = (self.out / 'rayhan.csv').read_bytes()
        self.assertTrue(raw.startswith(b'\xef\xbb\xbf'))
        rows = list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'), newline='')))
        self.assertEqual((len(rows), tuple(rows[0])), (8, P.COLUMNS))
        self.assertEqual([r['status'] for r in rows], ['ready'] * 4 + ['draft'] * 4)
        insta = next(r for r in rows if r['item'] == 'dry' and r['platform'] == 'instagram')
        self.assertEqual(insta['text'], 'سقي الزرع وقت السفر، "بفاصلة"\nوسطر ثانٍ عند مشتل ريحان.\n\n#سقي_الزرع #نباتات_البيت')
        self.assertEqual((insta['media_name'], insta['media_url']), ('rayhan-dry-ar-v1.mp4', P.drive('id-rayhan-dry-ar-v1')))
        yt = next(r for r in rows if r['item'] == 'which-pot' and r['platform'] == 'youtube')
        self.assertEqual({k: yt[k] for k in ('title', 'text', 'hashtags', 'tags', 'playlist', 'cover_title', 'format', 'seconds')}, {
            'title': POSTS['youtube']['title'], 'text': POSTS['youtube']['description'] + '\n\n#سقي_الزرع', 'hashtags': '#سقي_الزرع', 'tags': 'مشتل ريحان, سقي الزرع',
            'playlist': 'زرعك وأنت مسافر', 'cover_title': 'لكل أصيص يومه', 'format': 'short', 'seconds': '40.0'})

    def test_refused_pack_loses_its_old_sheets(self):
        """المرفوض لا يُصدَّر، وورقه القديم يُزال، وما ليس من الأداة يبقى."""
        self.pack()
        self.run_cli('rayhan', 'export')
        note = self.out / 'which-pot-ar/ملاحظتي.txt'
        note.write_text('ليست من الأداة', encoding='utf-8')
        self.pack({'facebook.caption': 'سقي الزرع وقت السفر. مشتل ريحان الأفضل.'})
        code, out = self.run_cli('rayhan', 'export')
        self.assertEqual(code, 1)
        self.assertIn('رُفض 1: which-pot-ar', out)
        self.assertEqual([f.name for f in (self.out / 'which-pot-ar').iterdir()], [note.name])
        self.assertEqual(len(list(csv.reader(io.StringIO((self.out / 'rayhan.csv').read_text(encoding='utf-8-sig'), newline='')))), 1)

    def test_deleted_pack_loses_its_sheets(self):
        """حزمة حُذفت يُزال ورقها."""
        self.pack()
        self.run_cli('rayhan', 'export')
        (self.root / 'studio-state/rayhan/posts/which-pot-ar.json').unlink()
        self.assertEqual(self.run_cli('rayhan', 'export')[0], 0)
        self.assertEqual(list(self.out.rglob('*.txt')), [])

    def test_writes_only_in_its_folder(self):
        """التصدير لا يكتب خارج مجلده."""
        self.pack()
        before = self.tree()
        self.run_cli('rayhan', 'export')
        changed = {k for k, v in self.tree().items() if before.get(k) != v}
        self.assertTrue(changed and all(k.startswith('.studio-local/publish/rayhan/') for k in changed), changed)
        self.assertFalse(set(before) - set(self.tree()))

    def test_symlink_out_of_the_folder_is_refused(self):
        """رابط رمزي يخرج عن المجلد يُرفض."""
        self.pack()
        away = self.root / 'away'
        away.mkdir()
        self.out.parent.mkdir(parents=True)
        self.out.symlink_to(away)
        with self.assertRaises(SystemExit): self.run_cli('rayhan', 'export')
        self.assertEqual(list(away.iterdir()), [])

    def test_one_item_or_no_packs(self):
        """مادة واحدة تكتب ورقها وحدها والـCSV يبقى للمشروع كله. وبلا حزم لا يُكتب شيء."""
        self.assertEqual(self.run_cli('rayhan', 'export')[0], 0)
        self.assertFalse(self.out.exists())
        self.assertEqual(self.run_cli('rayhan', 'export', 'which-pot')[0], 1)
        self.deliver('rayhan-dry-ar-v1.mp4', video='dry')
        self.pack()
        self.pack({f'{p}.{f}': POSTS[p][f] + ' والنعنع' for p, f in (
            ('instagram', 'caption'), ('youtube', 'description'), ('tiktok', 'caption'), ('facebook', 'caption'))}, item='dry')
        self.assertEqual(self.run_cli('rayhan', 'export', 'dry')[0], 0)
        self.assertEqual({f.name for f in self.out.iterdir()}, {'dry-ar', 'rayhan.csv'})
        self.assertEqual(len(list(csv.DictReader(io.StringIO((self.out / 'rayhan.csv').read_text(encoding='utf-8-sig'), newline='')))), 8)


class Board(Case):
    def test_data_without_packs(self):
        """بلا أي حزمة: كل مسلَّم مادة بلا حزمة."""
        self.ready()
        self.image('rayhan-poster-ar.png')
        d = P.board_data(self.root)
        self.assertEqual((d['schema'], d['checked'], [p['id'] for p in d['projects']]), (1, '2026-12-22', ['rayhan']))
        p = d['projects'][0]
        self.assertEqual({k: p[k] for k in ('name', 'url', 'pages', 'counts')},
                         {'name': 'اسم rayhan', 'url': f'https://{URL}', 'pages': None, 'counts': {'delivered': 2, 'draft': 0, 'reviewed': 0, 'ready': 0, 'missing': 2}})
        self.assertEqual({x['item'] for x in p['items']}, {'which-pot', 'poster'})
        for x in p['items']:
            self.assertEqual(list(x), ['item', 'kind', 'lang', 'asset', 'message', 'cover', 'platforms', 'status', 'problems', 'warnings'])
            self.assertEqual((x['status'], x['platforms'], x['asset']['url']), ('missing', {}, P.drive(x['asset']['fileId'])))

    def test_data_without_projects(self):
        """بلا مشاريع ولا حدود."""
        self.assertEqual(P.board_data(self.root / 'nowhere'), {'schema': 1, 'checked': None, 'projects': [], 'platforms': {}})

    def test_effective_status_not_the_written_one(self):
        """الحالة الفعلية لا المكتوبة: ما فيه رفض مسوّدة."""
        self.ready()
        self.pack(status='ready', reviewedBy='مراجع')
        item = P.board_data(self.root)['projects'][0]['items'][0]
        self.assertEqual((item['status'], item['problems'], item['platforms']), ('ready', [], POSTS))
        self.pack({'facebook.caption': 'سقي الزرع وقت السفر. مشتل ريحان الأفضل.', 'instagram.alt': ''}, status='ready', reviewedBy='مراجع')
        p = P.board_data(self.root)['projects'][0]
        self.assertEqual((p['items'][0]['status'], p['counts']['draft'], p['counts']['ready']), ('draft', 1, 0))
        self.assertTrue(p['items'][0]['problems'][0].startswith('فيسبوك · الكابشن: '), p['items'][0]['problems'])
        self.assertTrue(p['items'][0]['warnings'][0].startswith('إنستغرام · النص البديل: '), p['items'][0]['warnings'])

    def test_limits_for_display(self):
        """حدود المنصّات للعرض بلا مصادرها، ومنها نصّ كل خانة كما يُلصق."""
        caption = P.board_data(self.root)['platforms']['instagram']['fields']['caption']
        self.assertEqual(caption, {'max': 300, 'visible': 125, 'unit': 'chars', 'joined': ['hashtags']})
        self.assertNotIn('api', P.board_data(self.root)['platforms']['instagram'])
        self.ready()
        self.pack()
        d = P.board_data(self.root)
        self.assertEqual(P.sections('tiktok', d['projects'][0]['items'][0], d['platforms']), [
            {'field': 'caption', 'label': 'الكابشن والوسوم', 'text': (text := POSTS['tiktok']['caption'] + ' #سقي_الزرع'), 'count': len(text), 'max': 200}])

    def test_broken_files_do_not_break_the_board(self):
        """ملف تالف لا يُسقط اللوحة، ويظهر سببه."""
        self.ready()
        self.write('studio-state/rayhan/posts/which-pot-ar.json', '{')
        self.write('studio-state/rayhan/posts/ghost-ar.json', '[]')
        self.write('studio-state/rayhan/posts/half-ar.json', '{"message": "\\ud83c"}')           # نصف إيموجي
        self.write('studio-state/rayhan/posts/huge-ar.json', '{"cover": {"scene": 1e400}}')        # لا نهاية: ليست JSON في المتصفّح
        self.write('studio-state/rayhan/pages.json', 'x')
        p = P.board_data(self.root)['projects'][0]
        json.dumps(p, ensure_ascii=False, allow_nan=False).encode('utf-8')
        self.assertEqual({x['item']: (x['status'], len(x['problems'])) for x in p['items']},
                         {'which-pot': ('draft', 1), 'ghost': ('draft', 1), 'half': ('draft', 1), 'huge': ('draft', 1)})
        self.assertEqual((p['pages']['status'], len(p['pages']['problems'])), ('draft', 1))

    def test_wrong_types_never_raise(self):
        """كل حقل في الحزمة وفي ملف الصفحات يأخذ كل نوع خاطئ. لا الفحص يتعطّل ولا اللوحة ولا التصدير."""
        self.ready()
        junk = (None, -7, 'نصّ', [None, 3, {}], {'a': [1]})
        def ways(x, way=()):
            for k, v in x.items() if isinstance(x, dict) else enumerate(x) if isinstance(x, list) else ():
                yield way + (k,)
                yield from ways(v, way + (k,))
        def spoil(good):
            for way in ways(good):
                for bad in junk:
                    d = at = copy.deepcopy(good)
                    for k in way[:-1]: at = at[k]
                    at[way[-1]] = bad
                    yield way, bad, d
        studio = P.Studio(self.root)
        asset = studio.delivered('rayhan')[('which-pot', 'ar')]
        for way, bad, d in spoil(self.pack(save=False)):
            studio._packs, studio._twins = {'rayhan': [('which-pot-ar', d, None)]}, None
            with self.subTest(way=way, bad=bad):
                item = studio.board()['projects'][0]['items'][0]
                self.assertNotIn('تعطّل', ' '.join(item['problems']))
                if not item['problems']:
                    list(P.csv_rows(studio, 'rayhan', d, asset))
                    for p in d['platforms']: P.sheet(studio, studio.context('rayhan'), d, asset, p)
        pages = {'schema': 1, 'project': 'rayhan', 'status': 'draft', 'strategy': 'س', 'platforms': {'facebook': {
            'name': 'مشتل ريحان', 'handleIdeas': ['rayhan'], 'bio': 'س', 'link': f'https://{URL}', 'button': 'MESSAGE',
            'highlights': [{'title': 'من نحن', 'what': 'س'}], 'pinned': [{'item': 'which-pot'}],
            'grid': ['which-pot'], 'keywords': ['زرع'], 'playlists': [{'title': 'س', 'description': 'س', 'items': ['which-pot']}], 'trailer': 'which-pot'}}}
        for way, bad, d in spoil(pages):
            with self.subTest(way=way, bad=bad):
                found = studio.verdict(lambda: P.PagesCheck(studio, 'rayhan', d))
                self.assertNotIn('تعطّل', ' '.join(f.why for f in found))
                if not any(f.level == P.NO for f in found):
                    for p, page in d['platforms'].items(): P.page_sheet(studio.context('rayhan'), p, page, studio.limits[p])

    def test_crash_in_a_check_is_a_visible_refusal(self):
        """عطب في الفحص نفسه رفض ظاهر."""
        self.ready()
        self.pack()
        with mock.patch.object(P.Check, 'figures', side_effect=RuntimeError('عطل')):
            item = P.board_data(self.root)['projects'][0]['items'][0]
        self.assertEqual((item['status'], len(item['problems'])), ('draft', 1))
        self.assertIn('تعطّل الفحص', item['problems'][0])

    def test_data_is_fast(self):
        """مئتان وأربعون حزمة في أقل من ثانيتين."""
        for n in range(20):
            pid = self.project(f'rayhan-{n}')
            for i in range(12):
                self.deliver(f'{pid}-v{i}x-ar-v1.mp4', pid, f'v{i}x', scenes=None)
                self.pack({f'{p}.{f}': POSTS[p][f] + f' {n} {i}' for p, f in (('instagram', 'caption'), ('youtube', 'description'), ('facebook', 'caption'))}, pid, f'v{i}x')
        for _ in range(4):          # جهاز مشغول يبطئ القياس لا الأداة: تكفي مرة تحت الحدّ، والذاكرة المؤقتة تُفرَّغ قبل كل مرة
            for f in (P._plain, P._folded, P._root): f.cache_clear()
            start = time.process_time()
            d = P.board_data(self.root)
            spent = time.process_time() - start
            if spent < 2: break
        self.assertLess(spent, 2)
        self.assertEqual(sum(len(p['items']) for p in d['projects']), 240)


class Pages(Case):
    def setUp(self):
        super().setUp()
        self.ready()

    def page(self, changes=None, pid='rayhan', **top):
        d = {'schema': 1, 'project': pid, 'updatedAt': '2026-12-22', 'strategy': 'زائر يفهم أننا نبيع بطاقات سقي.', 'status': 'draft', 'platforms': {
            'instagram': {'name': 'مشتل ريحان | سقي الزرع', 'handleIdeas': ['rayhannursery'], 'bio': 'دور كل أصيص على بطاقة عند جارك.', 'link': f'https://{URL}',
                          'highlights': [{'title': 'من نحن', 'what': 'تعريف قصير'}], 'pinned': [{'item': 'which-pot', 'why': 'أوضح دليل'}], 'grid': ['which-pot']},
            'tiktok': {'name': 'مشتل ريحان', 'handleIdeas': ['rayhannursery'], 'bio': 'بطاقات سقي الزرع', 'pinned': [], 'playlists': []},
            'youtube': {'name': 'مشتل ريحان', 'about': 'زرع البيت وقت السفر.', 'keywords': ['سقي الزرع'],
                        'playlists': [{'title': 'زرعك وأنت مسافر', 'description': 'حلول قصيرة', 'items': ['which-pot']}], 'trailer': 'which-pot'},
            'facebook': {'name': 'مشتل ريحان', 'intro': 'بطاقات سقي الزرع', 'button': 'SHOP_NOW', 'pinned': []}}, **top}
        for path, value in (changes or {}).items():
            p, f = path.split('.')
            d['platforms'][p][f] = value
        self.write(f'studio-state/{pid}/pages.json', d)
        return P.Studio(self.root).pages(pid)[1]

    def has(self, level, path, parts, changes=None, **top):
        got = self.page(changes, **top)
        self.assertTrue(any(f.level == level and f.path == path and all(str(x) in f.why for x in parts) for f in got), f'{path} {parts}\n{got}')

    def test_good_pages_are_silent(self):
        """صفحات سليمة بلا ملاحظة."""
        self.assertEqual(self.page(), [])

    def test_page_limits(self):
        """حدود خانات الصفحة."""
        self.has(P.NO, 'instagram.bio', [85, 80, 'احذف 5'], {'instagram.bio': 'ن' * 85})
        self.has(P.NO, 'tiktok.bio', [45, 40], {'tiktok.bio': 'ن' * 45})
        self.has(P.NO, 'instagram.pinned', [4, 3], {'instagram.pinned': [{'item': 'which-pot'}] * 4})
        self.has(P.NO, 'instagram.highlights', [16, 15], {'instagram.highlights': [{'title': 'ن' * 16}]})
        self.has(P.WARN, 'instagram.highlights', [12, 'والظاهر 9'], {'instagram.highlights': [{'title': 'ن' * 12}]})
        self.has(P.NO, 'youtube.keywords', ['كلمات القناة', 40], {'youtube.keywords': ['سقي زرع البيت', 'سقي زرع السفر', 'سقي زرع الجار']})
        self.has(P.NO, 'tiktok.handleIdeas', ['من 2 إلى 24'], {'tiktok.handleIdeas': ['r' * 25]})
        self.has(P.NO, 'instagram.handleIdeas', ['حروف لاتينية'], {'instagram.handleIdeas': ['مشتل ريحان']})
        self.has(P.WARN, 'youtube.name', ['والظاهر 30'], {'youtube.name': 'مشتل ريحان ' + 'ن' * 30})

    def test_existing_account_before_a_new_one(self):
        """حساب قائم في channels.json يسبق أي معرّف جديد، ونقطته لا تُحسب عليه. وما لا دليل عليه يسكت."""
        account = lambda **x: self.write('studio-state/rayhan/channels.json', {'accounts': [{'platform': 'Instagram', **x}]})
        for x in ({'status': 'pending', 'url': 'https://www.instagram.com/rayhan.nursery/'}, {'status': 'verified', 'handle': '@rayhan.nursery'}):
            account(**x)
            self.has(P.WARN, 'instagram.handleIdeas', ['rayhan.nursery', 'حساب قائم'])
            self.assertEqual(self.page({'instagram.handleIdeas': ['Rayhan.Nursery', 'rayhannursery']}), [])
        for x in ({'status': 'none', 'url': ''}, {'status': 'unknown', 'handle': 'rayhan.guess'}, {'status': 'pending', 'url': 'https://www.youtube.com/channel/UC123'}):
            account(**x)
            self.assertEqual(self.page(), [], x)

    def test_pinned_and_grid_are_delivered(self):
        """المثبّت والشبكة مواد مسلَّمة، والوصف بالعربية ليس معرّفاً."""
        self.has(P.NO, 'instagram.grid', ['which-pots', 'الأقرب: which-pot'], {'instagram.grid': ['which-pots']})
        self.has(P.NO, 'instagram.pinned', ['بلا إيصال'], {'instagram.pinned': [{'item': 'opening', 'why': 'ترحيب'}]})
        self.has(P.NO, 'instagram.grid', ['مكرّرة'], {'instagram.grid': ['which-pot', 'which-pot']})
        self.has(P.NO, 'youtube.trailer', ['بلا إيصال'], {'youtube.trailer': 'opening'})
        self.has(P.WARN, 'youtube.playlists', ['بلا إيصال'], {'youtube.playlists': [{'title': 'قائمة', 'items': ['opening']}]})
        self.assertEqual(self.page({'facebook.pinned': [{'item': 'منشور ترحيب', 'why': 'أول ما يُرى'}], 'instagram.grid': [{'item': 'which-pot-ar'}]}), [])

    def test_wording_rules_apply_to_pages(self):
        """قواعد النصوص تسري على الصفحة."""
        self.has(P.NO, 'instagram.bio', ['تفوّق'], {'instagram.bio': 'الأول في مجاله'})
        self.has(P.NO, 'instagram.link', ['رابط غير رابط المشروع'], {'instagram.link': 'https://other.example.org'})
        self.has(P.NO, 'facebook.intro', ['الهاتف'], {'facebook.intro': 'اتصل 0912345678'})
        self.has(P.WARN, 'facebook.name', ['العلامة وحدها', 'سقي'], {'facebook.name': 'مشتل ريحان سقي'})
        self.has(P.WARN, 'facebook.button', ['زر غير معروف'], {'facebook.button': 'CLICK'})
        self.has(P.NO, 'status', ['غير معروفة'], status='live')
        self.has(P.WARN, 'tiktok.handleIdeas', ['بحروف وأرقام فقط'], {'tiktok.handleIdeas': ['rayhan.nursery']})
        self.has(P.NO, 'instagram.pinned', ['الهاتف'], {'instagram.pinned': [{'item': 'which-pot', 'why': 'اتصل 0912345678'}]})      # يُصدَّر في ورقة الصفحة
        self.has(P.NO, 'instagram.grid', ['بريد'], {'instagram.grid': ['منشور someone@mail.example']})

    def test_site_that_shows_trial_data(self):
        """النصّ سليم والرابط يفتح على متاجر تجربة: إنذار واحد في الحزمة وفي الصفحات حتى يتغيّر سطر الذاكرة."""
        for line in ('الموقع فيه بيانات تجربة (متجر اسمه «تت»).', 'صفحة الموقع الرئيسية ترجع خطأ من الخادم.', 'الموقع نفسه رجّع 503 يوم الفحص.',
                     'الموقع يعرض أصصاً، وفيه بائعون بأسماء تجربة.'):
            with self.subTest(line=line):
                self.project(memory=f'## ما لا يُقال\n- {line}\n')
                self.warns('link', ['MEMORY.md', line[:20], 'جاهزة'])
                self.write('studio-state/rayhan/pages.json', {'schema': 1, 'project': 'rayhan', 'status': 'draft', 'platforms': {'instagram': {'name': 'مشتل ريحان'}}})
                self.assertEqual([f.path for f in P.Studio(self.root).pages("rayhan")[1] if "جاهزة" in f.why], ['link'])
        for line in ('الموقع يعمل، فُحص 2026-12-18.', 'الموقع نُظّف من بيانات تجربة كانت فيه.', 'الموقع مرتّب وبلا بيانات تجربة.', 'التوصيل خلال 503 دقائق، والموقع يعمل.'):
            with self.subTest(line=line):
                self.project(memory=f'- {line}\n')
                self.clean()

    def test_reviewed_pages_name_their_reviewer(self):
        """صفحة «روجعت» أو «جاهزة» بلا اسم مراجع رفض، والمراجع غير الكاتب إن كُتب اسمه."""
        self.has(P.NO, 'reviewedBy', ['بلا مراجع'], status='reviewed')
        self.has(P.NO, 'reviewedBy', ['هو الكاتب نفسه'], status='ready', by='كاتب', reviewedBy='كاتب')
        self.assertEqual(self.page(status='reviewed', reviewedBy='مراجع'), [])

    def test_app_on_a_page_needs_its_link(self):
        """«احجز من التطبيق» في النبذة ولا رابط له: إنذار."""
        self.has(P.WARN, 'instagram.bio', ['يذكر التطبيق'], {'instagram.bio': 'دور كل أصيص على بطاقة، من الموقع أو من التطبيق.'})

    def test_shape_of_the_pages_file(self):
        """شكل ملف الصفحات: مشروعه ومنصّاته، وغياب الذاكرة أو الحدود رفض."""
        self.has(P.NO, 'file', ['schema'], schema=2)
        self.has(P.NO, 'file', ['other', 'rayhan'], project='other')
        self.has(P.NO, 'platforms', ['لا صفحة'], platforms={})
        self.has(P.WARN, 'tiktok', ['لا ترتيب'], platforms={'facebook': {'name': 'مشتل ريحان'}})
        self.has(P.WARN, 'myspace', ['لا حدود لها'], platforms={'myspace': {'name': 'مشتل ريحان'}})
        self.has(P.NO, 'facebook', ['كائناً'], platforms={'facebook': 'مشتل ريحان'})
        self.has(P.NO, 'youtube.playlists', ['بلا عنوان'], {'youtube.playlists': [{'title': '', 'items': []}]})
        (self.root / 'studio-state/rayhan/MEMORY.md').unlink()
        (self.root / 'skills/publish-kit/platforms.json').unlink()
        self.has(P.NO, 'file', ['MEMORY.md'])
        self.has(P.NO, 'limits', ['platforms.json'])

    def test_button_of_an_upcoming_product(self):
        """زر لا يعد بمنتج لم يُطلق."""
        self.ready('rayhan-soon', SOON)
        self.has(P.NO, 'facebook.button', ['LEARN_MORE'], {'facebook.button': 'SIGN_UP'}, pid='rayhan-soon')

    def test_page_sheets(self):
        """ورق الصفحات، والرفض يمنعه ويزيل القديم."""
        self.page()
        self.assertEqual(self.run_cli('rayhan', 'export')[0], 0)
        folder = self.root / '.studio-local/publish/rayhan/pages'
        self.assertEqual({f.stem for f in folder.iterdir()}, set(POSTS))
        self.assertIn('━━━ النبذة · 31 من 80 ━━━\nدور كل أصيص', (folder / 'instagram.txt').read_text(encoding='utf-8'))
        self.page({'instagram.bio': 'ن' * 85})
        self.assertEqual((self.run_cli('rayhan', 'export')[0], self.run_cli('rayhan', 'check')[0], list(folder.iterdir())), (1, 1, []))


class Commands(Case):
    def setUp(self):
        super().setUp()
        self.ready()

    def test_exit_codes(self):
        """رموز الخروج: الرفض وحده يُسقط الفحص."""
        self.assertEqual(self.run_cli('rayhan', 'check')[0], 0)                       # لا حزم بعد: لا رفض
        self.assertEqual(self.run_cli('rayhan', 'check', 'which-pot')[0], 1)          # طُلبت بعينها وليست موجودة
        self.pack({'instagram.alt': ''})
        self.assertEqual(self.run_cli('rayhan', 'check')[0], 0)                       # إنذار وحده لا يُسقط
        self.pack({'instagram.hashtags': ['#fyp']})
        code, out = self.run_cli('rayhan', 'check', 'which-pot')
        self.assertEqual(code, 1)
        self.assertIn('النتيجة: 1 رفض · 0 إنذار', out)
        self.assertIn('[رفض] rayhan/which-pot-ar · instagram.hashtags', out)

    def test_wrong_usage(self):
        """استعمال خاطئ يشرح ولا ينفّذ."""
        for args in ((), ('rayhan',), ('rayhan', 'publish'), ('rayhan', 'new'), ('rayhan', 'new', '../x'),
                     ('../x', 'check'), ('rayhan', 'check', 'a', 'b'), ('rayhan', 'check', '--lang', 'fr'),
                     ('rayhann', 'check'), ('status', 'nobody'), ('data', 'x')):
            with self.subTest(args): self.assertEqual(self.run_cli(*args)[0], 2)
        self.assertIn('الأقرب: rayhan', self.run_cli('rayhann', 'check')[1])
        self.assertEqual(self.run_cli('--help')[0], 0)

    def test_item_with_a_suffix(self):
        """المادة بلاحقة لغتها أو نسختها."""
        self.deliver('rayhan-which-pot-en-v1.mp4')
        self.pack()
        self.pack(lang='en')
        for args, n in ((('which-pot',), 2), (('which-pot-ar',), 1), (('which-pot-v2',), 2), (('which-pot', '--lang', 'ar'), 1)):
            with self.subTest(args): self.assertIn(f'فُحصت {n} حزمة', self.run_cli('rayhan', 'check', *args)[1])

    def test_status_table_and_data(self):
        """جدول الحالة وبيانات اللوحة."""
        self.image('rayhan-poster-ar.png')
        self.pack(status='reviewed', reviewedBy='مراجع')
        code, out = self.run_cli('status', 'rayhan')
        self.assertEqual(code, 0)
        self.assertRegex(out, r'مُراجَعة · which-pot-ar · فيديو 40 ث · rayhan-which-pot-ar-v1\.mp4')
        self.assertIn('بلا حزمة · poster-ar', out)
        self.assertIn('مسوّدة 0 · مُراجَعة 1 · جاهزة 0 · بلا حزمة 1', out)
        code, out = self.run_cli('data')
        self.assertEqual((code, json.loads(out)), (0, P.board_data(self.root)))

    def test_reading_commands_write_nothing(self):
        """الفحص والحالة والبيانات لا تكتب شيئاً."""
        self.pack()
        before = self.tree()
        for args in (('rayhan', 'check'), ('status',), ('data',)): self.run_cli(*args)
        self.assertEqual(self.tree(), before)


class Real(unittest.TestCase):
    """ملف الحدود الحقيقي، والكود العام بلا بيانات مشروع."""

    def test_real_limits_file(self):
        """ملف الحدود الحقيقي كما تتوقّعه الأداة: أشكاله وحقوله ووحداته."""
        studio = P.Studio(ROOT)
        self.assertIsNone(studio.limits_error)
        self.assertEqual(set(studio.core()), set(P.CORE))
        for p in studio.core():
            formats = studio.limits[p]['formats']
            for kind in P.KINDS:
                self.assertIsNotNone(studio.shapes(p, kind), f'{p}: byKind بلا {kind}')
                self.assertLessEqual(set(studio.shapes(p, kind)), set(formats), f'{p}.byKind.{kind}')
            for f in studio.limits[p]['fields']: self.assertIn(f, P.FIELDS + ('mentions',), f'{p}.{f}: حقل لا تعرفه الأداة')
            for fmt in formats:
                for f in P.FIELDS:
                    rule = P.rule_of(studio.limits[p], fmt, f)
                    self.assertIn(rule.get('unit', 'chars'), ('chars', 'utf16', 'count', 'x'), f'{p}.{fmt}.{f}')
                    self.assertLessEqual(set(P.strs(rule.get('joined'))), set(P.FIELDS), f'{p}.{fmt}.{f}')
        self.assertEqual({p: studio.fitting(p, 'video', 45, '9:16') for p in studio.core()}, {'instagram': 'reel', 'tiktok': 'video', 'youtube': 'short', 'facebook': 'reel'})
        self.assertEqual(studio.fitting('youtube', 'video', 240, '9:16'), 'video')
        for p in studio.core(): self.assertLessEqual({'caption', 'description'} & set(studio.blank(p, studio.fitting(p, 'video', 45, '9:16'))), set(P.SAID))

    def test_import_is_silent_and_offline(self):
        """الاستيراد صامت، ولا يستورد اللوحة ولا مكتبة شبكة."""
        done = subprocess.run([sys.executable, '-c', 'import publish'], cwd=ROOT, capture_output=True, text=True, timeout=60)
        self.assertEqual((done.returncode, done.stdout, done.stderr), (0, '', ''))
        self.assertNotRegex((ROOT / 'publish.py').read_text(encoding='utf-8'), r'(?m)^\s*(?:import|from)\s+(?:board|board_media|atelier|requests|urllib|http|socket)\b')

    def test_no_project_name_in_public_code(self):
        """لا اسم مشروع ولا رابطه في الكود العام."""
        names = set()
        for f in (ROOT / 'studio-state').glob('*/family.json'):
            d = P.obj(P.read_json(f)[0])
            names |= {f.parent.name, P.address(d.get('url')).split('/')[0], *P.obj(d.get('brand')).values()}
        names = {n for n in names if P.txt(n)}
        if not names: self.skipTest('لا حالة خاصة على هذا الجهاز')
        for path in ('publish.py', 'tests/test_publish.py'):
            text = (ROOT / path).read_text(encoding='utf-8').lower()
            self.assertEqual([], [n for n in names if re.search(rf'(?<!\w){re.escape(n.lower())}(?!\w)', text)], path)


if __name__ == '__main__':
    unittest.main()
