"""قانون التشكيلة: التناوب، والمتقاعد، والعمل الواحد بثيم واحد، والسجل. كلها على مستودع مصنوع في مجلد مؤقت."""
import contextlib, io, json, sys, tempfile, threading, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import theme as T

THREE = {'skin': 'one', 'themes': [{'key': 'one', 'name': 'الأول'}, {'key': 'two', 'name': 'الثاني'}, {'key': 'three', 'name': 'الثالث', 'since': '2026-12-22'}]}


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup); self.root = Path(self.tmp.name)
        p = mock.patch.object(T, 'ROOT', self.root); p.start(); self.addCleanup(p.stop)
        self.write('motion/src/family/skins/index.ts', "import one from './one';\nexport const skins: Record<string, Skin> = {one, two, three, four, 'five': f};\n")

    def write(self, path, data):
        f = self.root / path; f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding='utf-8'); return f

    def project(self, ident=THREE, name='shop', log=()):
        self.write(f'studio-state/{name}/family.json', ident)
        if log is not None:
            self.write(f'studio-state/{name}/themes.json', [{'item': i, 'kind': k, 'theme': t, 'at': f'2026-12-{n:02d}'} for n, (i, k, t) in enumerate(log, 1)])
        return ident

    def pick(self, item, spec=None, kind='film', ident=THREE, name='shop'):
        self.said = []; return T.pick(ident, spec or {}, name, item, kind, self.said.append)

    def refused(self, *a, **k):
        with self.assertRaises(SystemExit) as e:
            self.pick(*a, **k)
        self.assertTrue(str(e.exception).startswith('توقف: ')); return str(e.exception)

    def cli(self, *args):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = T.main(list(args))
        return code, out.getvalue(), err.getvalue()


class Rotation(Case):
    def test_unused_first_in_order_then_least_recent(self):
        self.project()
        for item, want in [('a', 'one'), ('b', 'two'), ('c', 'three'), ('d', 'one'), ('e', 'two')]:
            self.assertEqual(self.pick(item), want); T.record('shop', item, 'film', want)

    def test_nothing_is_written_when_planning(self):
        self.project(log=None); self.pick('a'); self.pick('b')
        self.assertFalse((self.root / 'studio-state/shop/themes.json').exists())

    def test_versions_and_formats_of_one_work_share_its_theme(self):
        self.project(log=[('sale', 'film', 'two'), ('door', 'film', 'one')])
        for item, kind in [('sale-en', 'film'), ('sale-v2', 'film'), ('sale-v2-en', 'film'), ('sale', 'poster'), ('sale', 'story'), ('sale', 'film')]:
            self.assertEqual(self.pick(item, kind=kind), 'two', (item, kind))

    def test_late_translation_does_not_move_its_film_forward(self):
        self.project(log=[('a', 'film', 'one'), ('b', 'film', 'two'), ('a-en', 'film', 'one')])
        self.assertIn('العمل السابق b', self.refused('c', {'theme': 'two'}))
        self.assertEqual(self.pick('c'), 'three')

    def test_two_themes_alternate(self):
        two = {'skin': 'one', 'themes': ['two']}; self.project(two, log=[('a', 'film', 'one'), ('b', 'film', 'two'), ('a-en', 'film', 'one')])
        self.assertEqual(self.pick('c', ident=two), 'one')

    def test_plan_keeps_the_theme_it_was_previewed_with(self):
        self.project(log=[('a', 'film', 'one')])
        self.write('.studio-local/projects/shop/videos/b/family-plan.json', {'skin': 'three'})
        self.assertEqual(self.pick('b'), 'three')
        T.record('shop', 'x', 'film', 'three')          # خرج قبله عمل بالثيم نفسه: الخطة لا تغلب القانون
        self.assertEqual(self.pick('b'), 'two')


class Requests(Case):
    def test_a_named_theme_is_taken(self):
        self.project(log=[('a', 'film', 'one')])
        self.assertEqual(self.pick('b', {'theme': 'three'}), 'three')

    def test_same_theme_twice_in_a_row_needs_a_written_reason(self):
        self.project(log=[('a', 'film', 'two')])
        self.assertIn('متتاليين', self.refused('b', {'theme': 'two'}))
        self.assertIn('متتاليين', self.refused('b', {'theme': 'two', 'themeWhy': '  '}))
        self.assertEqual(self.pick('b', {'theme': 'two', 'themeWhy': 'جزء ثانٍ من الحكاية نفسها'}), 'two')

    def test_retired_unknown_and_undrawn_are_refused_whatever_the_reason(self):
        ident = {**THREE, 'retired': ['one'], 'themes': THREE['themes'] + ['ghost']}; self.project(ident)
        self.assertIn('متقاعد', self.refused('b', {'theme': 'one', 'themeWhy': 'أحبه'}, ident=ident))
        self.assertIn('ليس في تشكيلة', self.refused('b', {'theme': 'nine', 'themeWhy': 'أحبه'}, ident=ident))
        self.assertIn('ليس في محرّك الحركة', self.refused('b', {'theme': 'ghost', 'themeWhy': 'أحبه'}, ident=ident))

    def test_one_work_does_not_split_between_two_themes(self):
        self.project(log=[('sale', 'film', 'two'), ('door', 'film', 'one')])
        self.assertIn('--drop sale', self.refused('sale-en', {'theme': 'three'}))
        self.assertEqual(self.pick('sale', {'theme': 'three'}), 'three')     # إعادة الفيلم نفسه بثيم آخر قرار صاحبه

    def test_no_reason_is_needed_when_there_is_only_one_theme(self):
        only = {'skin': 'one'}; self.project(only, log=[('a', 'film', 'one')])
        self.assertEqual(self.pick('b', {'theme': 'one'}, ident=only), 'one')


class Collection(Case):
    def test_single_theme_works_as_before_with_one_warning(self):
        only = {'skin': 'one'}; self.project(only, log=[('a', 'film', 'one')])
        self.assertEqual(self.pick('b', ident=only), 'one')
        self.assertEqual(sum('تنبيه' in x for x in self.said), 1)

    def test_full_collection_has_no_warning(self):
        self.project(); self.pick('a'); self.assertFalse(any('تنبيه' in x for x in self.said))

    def test_retired_leaves_the_rotation_and_its_old_work_moves_on(self):
        ident = {**THREE, 'retired': ['one']}; self.project(ident, log=[('old', 'film', 'one')])
        self.assertEqual([t['key'] for t in T.collection(ident)], ['two', 'three'])
        self.assertEqual(self.pick('old-v2', ident=ident), 'two')

    def test_all_retired_is_said_not_crashed(self):
        ident = {'skin': 'one', 'retired': ['one']}; self.project(ident)
        self.assertIn('لا ثيم متاح', self.refused('a', ident=ident))

    def test_theme_not_drawn_yet_is_skipped(self):
        ident = {'skin': 'one', 'themes': ['ghost', 'two']}; self.project(ident, log=[('a', 'film', 'one')])
        self.assertEqual(self.pick('b', ident=ident), 'two')

    def test_shared_skin_reads_one_list_for_every_project(self):
        self.write('studio-state/one/themes-family.json', {'themes': [{'key': 'two'}, {'key': 'three'}], 'retired': ['one']})
        for name in ('shop-a', 'shop-b'):
            ident = self.project({'skin': 'one'}, name)
            self.assertEqual([t['key'] for t in T.collection(ident)], ['two', 'three'])
            self.assertEqual(self.pick('a', ident=ident, name=name), 'two')

    def test_a_project_without_a_skin_has_no_theme(self):
        self.assertIsNone(self.pick('a', ident={}))

    def test_a_bad_key_never_reaches_a_file_name(self):
        with self.assertRaises(SystemExit):
            T.collection({'skin': 'one', 'themes': ['../x']})


class Registry(Case):
    def test_keys_are_read_even_when_a_skin_is_an_object(self):
        self.assertEqual(T.drawn(), {'one', 'two', 'three', 'four', 'five'})
        self.write('motion/src/family/skins/index.ts', "export const skins: Record<string, Skin> = {one: {...one, wide, wipe: (a, b) => (s.W ? w : one.w!)(a, b)}, two,\n  three};\n")
        self.assertEqual(T.drawn(), {'one', 'two', 'three'})
        (self.root / 'motion/src/family/skins/index.ts').unlink(); self.assertIsNone(T.drawn())


class Ledger(Case):
    def test_the_past_is_filled_from_receipts_and_images(self):
        ident = {**THREE, 'retired': ['one']}; self.project(ident, log=None)
        for v, at, spec, plan in [('b', '2026-12-21T10', {'familyBeats': []}, None), ('a', '2026-12-20T10', {'familyBeats': []}, {'skin': 'two'}), ('phone', '2026-12-19T10', {}, None)]:
            self.write(f'studio-state/shop/receipts/{v}/shop-{v}-ar-v1.mp4.json', {'video': v, 'verifiedAt': at})
            self.write(f'.studio-local/projects/shop/videos/{v}/edit/creative.json', spec)
            if plan: self.write(f'.studio-local/projects/shop/videos/{v}/family-plan.json', plan)
        self.write('studio-state/images.json', [{'project': 'shop', 'kind': 'poster', 'name': 'shop-moon-poster-ar-v1.png'}, {'project': 'shop', 'kind': 'cover', 'topic': 'a', 'name': 'x'}, {'project': 'else', 'kind': 'poster', 'topic': 'z', 'name': 'x'}])
        self.assertEqual([(r['item'], r['kind'], r['theme']) for r in T.history('shop', ident)], [('moon', 'poster', 'one'), ('a', 'film', 'one'), ('b', 'film', 'one')])      # خطة a بُنيت من جديد بثيم آخر ولم تخرج به
        T.record('shop', 'c', 'film', 'two')
        rows = json.loads((self.root / 'studio-state/shop/themes.json').read_text(encoding='utf-8'))
        self.assertEqual([r['item'] for r in rows], ['moon', 'a', 'b', 'c']); self.assertTrue(rows[-1]['at'].startswith('20'))

    def test_one_line_per_release_and_a_rerender_keeps_its_place(self):
        self.project(log=[('a', 'film', 'one'), ('b', 'film', 'two')]); T.record('shop', 'a', 'film', 'one')
        self.assertEqual([r['item'] for r in T.history('shop', THREE)], ['a', 'b'])
        T.record('shop', 'a', 'film', 'three')
        self.assertEqual([(r['item'], r['theme']) for r in T.history('shop', THREE)], [('b', 'two'), ('a', 'three')])
        self.assertEqual((self.root / 'studio-state/shop/themes.json').read_text(encoding='utf-8').count('\n{'), 2)

    def test_two_films_prepared_together_do_not_share_a_theme(self):
        self.project(log=[('old', 'film', 'three')]); self.assertEqual([self.pick('a'), self.pick('b')], ['one', 'one'])
        T.claim('shop', 'a', 'one', {})
        with self.assertRaises(SystemExit) as e: T.claim('shop', 'b', 'one', {})
        self.assertIn('أعد الأمر', str(e.exception)); self.assertEqual([r['item'] for r in T.history('shop', THREE)], ['old', 'a'])
        self.assertEqual(self.pick('b'), 'two'); T.claim('shop', 'b', 'two', {}); T.claim('shop', 'a-en', 'one', {}); T.claim('shop', 'a', 'one', {})
        T.claim('shop', 'c', 'two', {'themeWhy': 'جزء ثانٍ'}); self.assertEqual([r['item'] for r in T.history('shop', THREE)], ['old', 'a', 'b', 'a-en', 'c'])

    def test_a_film_from_before_the_law_can_be_rendered_again_as_it_was(self):
        self.project(log=[('a', 'film', 'one'), ('b', 'film', 'one')]); self.assertEqual(self.pick('b'), 'one'); T.claim('shop', 'b', 'one', {}); T.claim('shop', 'b-v2', 'one', {})

    def test_parallel_renders_lose_nothing(self):
        self.project(); L = [threading.Thread(target=T.record, args=('shop', f'v{chr(97 + i)}', 'film', 'one')) for i in range(20)]
        for t in L: t.start()
        for t in L: t.join()
        self.assertEqual(len(T.history('shop', THREE)), 20)
        self.assertEqual([f.name for f in (self.root / 'studio-state/shop').iterdir() if f.name.startswith('.')], [])


class Stills(Case):
    def test_topic_comes_from_the_field_or_the_file_name(self):
        for name, want in [('shop-shade-bottle-poster-ar', 'shade-bottle'), ('shop-three-in-order-explainer-en-v2', 'three-in-order'), ('shop-poster-ar', T.NONAME), ('shop-story-of-a-card-poster-ar', 'story-of-a-card'), ('moon', 'moon')]:
            self.assertEqual(T.topic({}, f'/x/{name}.json', 'shop'), want, name)
        self.assertEqual(T.topic({'topic': 'eid'}, 'shop-moon-poster-ar.json', 'shop'), 'eid')

    def test_pick_prints_the_key_alone_then_log_writes_it(self):
        self.project(log=[('a', 'film', 'one')]); pair = [self.write(f'specs/shop-moon-{k}-ar.json', {'project': 'shop', 'kind': k}) for k in ('poster', 'story')]
        for f in pair:
            code, out, err = self.cli('--pick', str(f)); self.assertEqual((code, out), (0, 'two\n')); self.assertIn('الثيم: two', err)
            self.assertEqual(self.cli('--log', str(f), 'two')[0], 0)
        self.assertEqual([(r['item'], r['kind']) for r in T.history('shop', THREE)][1:], [('moon', 'poster'), ('moon', 'story')])

    def test_a_preview_with_its_own_skin_is_neither_picked_nor_logged(self):
        self.project(); f = self.write('shop-moon-poster-ar.json', {'project': 'shop', 'kind': 'poster', 'skin': 'draft'})
        self.assertEqual(self.cli('--pick', str(f))[1], 'draft\n'); self.cli('--log', str(f), 'draft')
        self.assertEqual(T.history('shop', THREE), [])

    def test_unnamed_pictures_still_rotate_and_say_so(self):
        self.project(); f = self.write('specs/shop-poster-ar.json', {'project': 'shop', 'kind': 'poster'}); got = []
        for _ in range(3):
            code, out, err = self.cli('--pick', str(f)); self.assertIn('لا موضوع', err); got.append(out.strip()); self.cli('--log', str(f), out.strip())
        self.assertEqual(got, ['one', 'two', 'three'])


REAL = {**THREE, 'look': {'since': '2026-12-22', 'templates': [{'key': 'glass', 'name': 'الزجاج', 'for': ['poster', 'story', 'film'], 'sample': ['first']}, {'key': 'shelf', 'name': 'الرفّ', 'for': ['poster', 'film', 'carousel']},
        {'key': 'tip', 'name': 'النصيحة', 'for': ['poster', 'film', 'tip']}, {'key': 'offer', 'name': 'البيع', 'for': ['poster', 'sale']}]}}
PHOTO = {'form': {'surface': 'photo'}}


class Look(Case):
    """مشروع شكله واقعي: تناوب على القوالب، ولا هيئة مرسومة تُقترح له."""
    def go(self, item, kind='poster', **form):
        spec = {'form': {'surface': 'photo', **{k: v for k, v in form.items() if k != 'products'}}, 'products': form.get('products', [])}
        return self.pick(item, spec, kind, REAL)

    def test_templates_rotate_and_the_sale_waits_to_be_asked(self):
        self.project(REAL, log=[('old', 'film', 'one')])
        for item, want in [('a', 'glass'), ('b', 'shelf'), ('c', 'tip'), ('d', 'glass')]:
            self.assertEqual(self.go(item), want); T.record('shop', item, 'poster', want)
        self.assertEqual(self.go('e', about='sale'), 'offer'); self.assertEqual(self.go('e', about='tip'), 'shelf')
        self.assertEqual(self.go('e', kind='carousel'), 'shelf')

    def test_no_drawn_skin_is_offered_unless_asked_by_name_with_a_reason(self):
        self.project(REAL)
        text = self.refused('a', ident=REAL); self.assertIn('واقعي', text); self.assertIn('glass', text)
        self.refused('a', {'theme': 'two'}, ident=REAL)
        self.assertEqual(self.pick('a', {'theme': 'two', 'themeWhy': 'طلبها المالك'}, ident=REAL), 'two')
        self.assertEqual({t['key'] for t in T.collection(REAL)}, {'one', 'two', 'three'})       # باقية لا تُحذف

    def test_same_template_twice_is_refused_by_key_or_arabic_name(self):
        self.project(REAL, log=[('a', 'film', 'shelf')])
        for word in ('shelf', 'الرفّ'):
            with self.assertRaises(SystemExit) as e: self.go('b', template=word)
            self.assertIn('متتالياً', str(e.exception)); self.assertIn('الزجاج', str(e.exception))
        self.assertEqual(self.go('b', template='shelf', templateWhy='جزء ثانٍ'), 'shelf')
        with self.assertRaises(SystemExit) as e: self.go('b', template='قالب مخترع')
        self.assertIn('المعتمدة', str(e.exception))

    def test_a_product_does_not_get_its_last_template_again(self):
        self.project(REAL); T.record('shop', 'a', 'poster', 'glass', ['serum']); T.record('shop', 'b', 'poster', 'shelf', ['oil'])
        with self.assertRaises(SystemExit) as e: self.go('c', template='glass', products=['serum'])
        self.assertIn('المنتج نفسه', str(e.exception)); self.assertEqual(self.go('c', template='glass', products=['cream']), 'glass')
        T.record('shop', 'c', 'poster', 'tip', ['cream']); self.assertEqual(self.go('d', products=['serum']), 'shelf'); self.assertEqual(self.go('d', products=['cream']), 'glass')

    def test_one_work_keeps_its_template_in_every_format(self):
        self.project(REAL, log=[('a', 'poster', 'shelf'), ('b', 'poster', 'tip')])
        self.assertEqual([self.go('a', kind='story'), self.go('a-en'), self.go('a-v2', kind='film')], ['shelf'] * 3)

    def test_the_past_comes_from_images_receipts_and_approved_samples(self):
        self.project(REAL, log=None)
        self.write('studio-state/images.json', [{'project': 'shop', 'kind': 'poster', 'topic': 'first', 'look': 'r', 'products': ['oil']}, {'project': 'shop', 'kind': 'poster', 'topic': 'x', 'look': 'r', 'template': 'الرفّ'},
                                                {'project': 'shop', 'kind': 'poster', 'topic': 'gone', 'look': 'r', 'template': 'tip', 'archived': 1}, {'project': 'shop', 'kind': 'poster', 'topic': 'unknown', 'look': 'r'}])
        self.write('studio-state/shop/receipts/m/r.json', {'video': 'm', 'verifiedAt': '2026-12-23'}); self.write('.studio-local/projects/shop/videos/m/edit/creative.json', {'form': {'surface': 'photo', 'template': 'offer'}})
        self.assertEqual([(r['item'], r['theme']) for r in T.shot('shop', REAL)], [('first', 'glass'), ('x', 'shelf'), ('m', 'offer')]); self.assertEqual(self.go('n'), 'tip')

    def test_when_only_the_last_template_fits_it_says_so(self):
        self.project(REAL, log=[('a', 'poster', 'offer')])
        with self.assertRaises(SystemExit) as e: self.go('b', about='sale')
        self.assertIn('ضع عملاً بينهما', str(e.exception))

    def test_spec_file_pick_log_show_and_table(self):
        self.project(REAL); self.project(THREE, 'drawn'); f = self.write('specs/shop-moon-poster-ar.json', {'project': 'shop', 'kind': 'poster', 'surface': 'photo', 'products': ['oil']})
        self.assertEqual(self.cli('--pick', str(f))[1], 'glass\n'); self.cli('--log', str(f), 'glass')
        self.assertEqual([(r['theme'], r['products']) for r in T.shot('shop', REAL)], [('glass', ['oil'])])
        out = self.cli('shop')[1]; self.assertIn('التالي المقترح: shelf', out); self.assertIn('ولا تُقترح', out)
        out = self.cli('all')[1]; self.assertIn('✓ shop', out); self.assertIn('واقعي: glass', out); self.assertIn('✓ drawn', out)

    def test_a_project_without_templates_is_told(self):
        self.project(THREE); self.assertIn('لا قوالب واقعية', self.refused('a', PHOTO))


class Command(Case):
    def test_show_all_and_drop(self):
        self.project(log=[('a', 'film', 'one'), ('a-en', 'film', 'one')]); self.project({'skin': 'four'}, 'lone')
        code, out, _ = self.cli('shop'); self.assertEqual(code, 0); self.assertIn('التالي المقترح: two', out); self.assertIn('الثالث', out); self.assertNotIn('ينقصه', out)
        code, out, _ = self.cli('all'); self.assertIn('✓ shop', out); self.assertIn('✗ lone', out); self.assertIn('عن 3: lone', out)
        self.assertEqual(self.cli('shop', '--drop', 'a')[0], 0); self.assertEqual(T.history('shop', THREE), []); self.assertEqual(self.cli('shop', '--drop', 'a')[0], 1)
        self.assertEqual(self.cli('nowhere')[0], 2); self.assertEqual(self.cli()[0], 2)

    def test_the_form_check_hears_the_refusal_before_the_voice_is_paid(self):
        self.project(log=[('a', 'film', 'two')])
        self.assertEqual(T.trouble('shop', 'b', {}), []); self.assertIn('متتاليين', T.trouble('shop', 'b', {'theme': 'two'})[0])


class Wired(unittest.TestCase):
    """الأدوات تسأل theme.py فعلاً، فلا تسقط الوصلة في دمج لاحق. تُترك قبل أن تُركّب بجانبها."""
    def test_the_tools_ask_and_the_renders_are_logged(self):
        root = Path(T.__file__).resolve().parent
        for name, words in {'remotion_build.py': ["skin = pick(ident, spec, P,", "claim(P, video, plan['skin'], spec)", 'from theme import load, pick'], 'check_form.py': ['trouble(pid, video, spec)'],
                            'film_kit.py': ["{'skin': plan['skin']}"], 'motion/still.mjs': ["'--pick'", "'--log'", 'skin: dress(']}.items():
            if not (root / name).is_file():
                self.skipTest('theme.py ليس بجانب أدوات الاستوديو بعد')
            text = (root / name).read_text(encoding='utf-8')
            for w in words:
                with self.subTest(name, w=w): self.assertIn(w, text)


if __name__ == '__main__':
    unittest.main()
