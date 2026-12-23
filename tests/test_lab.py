"""المختبر: البطاقة تُرفض ناقصة، والمهارة بحالها، والملاحظة لا تُسمّى محروسة إلا وفحصها موجود."""
import contextlib, io, json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import board, lab
from tools import meter


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.r = Path(t.name).resolve()
        for k, v in (('ROOT', self.r), ('STATE', self.r / '.studio-local')):
            p = patch.object(meter, k, v)
            p.start()
            self.addCleanup(p.stop)
        self.put('studio-state/demo/board.json', '{}')
        self.put('.studio-local/lab/out.png', 'x')

    def put(self, path, text):
        p = self.r / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding='utf-8')

    def card(self, **change):
        return {**dict(id='camera-move', at='2026-12-23', subject='skill', name='camera-move', source='demo', question='هل تصلح للعربي؟', setup='مشهد واحد', cost=dict(seconds=40, credits=0),
                       output=['.studio-local/lab/out.png'], measure='لا حرف ينكسر', result='works', found='سليم في ٣ إطارات', use='حركة كاميرا', projects=['demo'], needs=['local'], verdict='keep', next='', by='مختبِر'), **change}

    def run_tool(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out): code = lab.main(list(args))
        return code, out.getvalue()


class Cards(Base):
    def test_a_card_goes_in_and_comes_back(self):
        self.put('card.json', json.dumps(self.card()))
        self.assertIn('نجحت', self.run_tool('add', str(self.r / 'card.json'))[1])
        self.assertIn('camera-move', self.run_tool('list', 'skill')[1])
        self.assertIn('0 بطاقة', self.run_tool('list', 'tool')[1])
        self.assertEqual(json.loads(self.run_tool('show', 'camera-move')[1])['cost'], {'seconds': 40, 'credits': 0})
        with self.assertRaises(ValueError): lab.add(self.card())      # لا تُستبدل بطاقة قائمة
        with self.assertRaises(ValueError): self.run_tool('show', 'missing')

    def test_what_is_refused(self):
        secret = 'api_' + 'key=' + 'Z' * 20
        for change in (dict(id='../x'), dict(result='great'), dict(subject='x'), dict(verdict='adopt', result='fails'), dict(measure=''), dict(by=None), dict(found=secret), dict(output=[]),
                       dict(output=['.studio-local/lab/none.png']), dict(projects=['ghost']), dict(projects=['../demo']), dict(needs=['magic']), dict(cost=dict(usd=3)), dict(extra=1), dict(at='أمس')):
            with self.subTest(change), self.assertRaises((ValueError, lab.argparse.ArgumentTypeError)): lab.add(self.card(**change))
        self.assertEqual(lab.cards(), [])
        lab.add(self.card(id='failed-one', result='blocked', output=[], needs=['api']))      # الفشل يُسجَّل بلا ناتج

    def test_check_finds_a_card_broken_by_hand(self):
        lab.add(self.card())
        self.assertEqual(self.run_tool('check')[0], 0)
        (self.r / '.studio-local/lab/out.png').unlink()
        code, said = self.run_tool('check')
        self.assertEqual((code, 'تنبيه' in said), (0, True))
        self.put('studio-state/studio-overview/lab/camera-move.json', json.dumps(self.card(result='nice')))
        code, said = self.run_tool('check')
        self.assertEqual((code, 'رفض: camera-move' in said), (1, True))


class Skills(Base):
    def skill(self, path, text=''): self.put(path + '/SKILL.md', f'---\nname: x\ndescription: "وصف {path.split("/")[-1]}"\nlicense: MIT\n---\n{text}')

    def test_every_skill_once_with_its_state(self):
        for p in ('skills/vendor/pack/skills/zoom', 'skills/vendor/pack/skills/used', 'skills/vendor/pack/skills/camera-move', 'skills/vendor/pack/skills/group/deep', 'skills/ours', '.agents/skills/paid-one', '.claude/skills/house'): self.skill(p)
        self.skill('skills/vendor/pack/skills/cli', 'npx tool render')
        (self.r / '.claude/skills/paid-one').symlink_to(self.r / '.agents/skills/paid-one')
        self.put('skills-lock.json', json.dumps(dict(skills={'paid-one': dict(source='maker/skills')})))
        self.put('docs/Motion-Stack.md', '**المصدر:** `skills/vendor/pack/skills/used`')
        got = {s['id']: s for s in lab.skills()}
        self.assertEqual({k: v['state'] for k, v in got.items()}, {'ours': 'active', 'house': 'active', 'used': 'active', 'zoom': 'untried', 'camera-move': 'untried', 'deep': 'untried', 'cli': 'untried', 'paid-one': 'service'})
        self.assertEqual((got['zoom']['use'], got['zoom']['source'], got['cli']['needs'], got['paid-one']['source']), ('وصف zoom', 'pack', ['npm'], 'maker/skills'))
        lab.add(self.card())
        lab.add(self.card(id='zoom-1', name='zoom', verdict='adopt', at='2026-12-24'))
        got = {s['id']: s for s in lab.skills()}
        self.assertEqual((got['camera-move']['state'], got['camera-move']['use'], got['zoom']['state']), ('tried', 'حركة كاميرا', 'active'))
        lab.add(self.card(id='zoom-2', name='zoom', verdict='retry', at='2026-12-25'))      # الأحدث يحكم
        self.assertEqual({s['id']: s['state'] for s in lab.skills()}['zoom'], 'tried')


class Notes(Base):
    def test_said_twice_with_no_check_comes_first(self):
        self.put('guard.py', 'if wide < need: stop()')
        lab.note('add', 'sharp', 'بدي دقة', '2026-12-20', 'الكل', 'عرض ١٤٤٠', 'guard.py', 'wide < need')
        lab.note('add', 'calm', 'رتّب', '2026-12-22', 'الكل', 'إطار أهدأ')
        lab.note('add', 'logo', 'الشعار غريب', '2026-12-19', 'الكل', 'الشعار توقيع')
        lab.note('again', 'logo', 'رجع الشعار غريب', '2026-12-21')
        rows = board.read(lab.home() / 'feedback.json', {})['rows']
        self.assertEqual([(r['id'], r['times'], r['guard']) for r in rows], [('logo', 2, 'بالعين'), ('calm', 1, 'بالعين'), ('sharp', 1, 'guard.py')])
        self.assertIn('تكرّرت بلا فحص 1', self.run_tool('feedback')[1])
        code, said = self.run_tool('check')
        self.assertEqual((code, 'logo: قالها 2 مرات' in said), (0, True))

    def test_a_guard_must_exist_and_hold_the_rule(self):
        with self.assertRaises(ValueError): lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة', 'ghost.py', 'x')
        self.put('guard.py', 'if wide < need: stop()')
        with self.assertRaises(ValueError): lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة', 'guard.py')
        with self.assertRaises(ValueError): lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة', 'guard.py', 'غير موجود')
        self.assertEqual(lab.notes()['rows'], [])
        lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة', 'guard.py', 'wide < need')
        self.assertEqual(self.run_tool('check')[0], 0)
        self.put('guard.py', 'pass')                            # حُذفت القاعدة وبقي الملف
        code, said = self.run_tool('check')
        self.assertEqual((code, 'فحصها غير موجود' in said), (1, True))

    def test_words_and_date_are_required_and_ids_are_not_reused(self):
        for words, at in (('', '2026-12-20'), ('كلام', '')):
            with self.assertRaises(ValueError): lab.note('add', 'a', words, at, 'الكل', 'قاعدة')
        lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة')
        with self.assertRaises(ValueError): lab.note('add', 'a', 'كلام', '2026-12-20', 'الكل', 'قاعدة')
        with self.assertRaises(ValueError): lab.note('again', 'b', 'كلام', '2026-12-20')


if __name__ == '__main__':
    unittest.main()
