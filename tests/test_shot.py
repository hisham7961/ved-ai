"""فحص التصوير lux/shot.mjs: صفحة سليمة تمرّ، وكل عطب مزروع يُرفض بسببه. صفحة مصنوعة هنا، بلا شبكة ولا مشهد حقيقي."""
import json, os, re, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BADGE = '<svg data-app="{}" width="200" height="84"><rect width="200" height="84"/></svg>'
PAGE = ('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>*{{margin:0}}body{{width:1080px;height:1350px;position:relative;'
        'background:linear-gradient(#EEE9E0,#D8CFC0);color:#123524;font-family:sans-serif}}div{{position:absolute;right:80px}}</style><body>{}</body></html>')
TITLE = '<div data-t style="top:80px;font-size:90px;font-weight:700">سطر أول واضح</div>'
LINE = '<div data-t style="top:240px;font-size:42px">سطر الشرح تحته</div>'
BOTH = '<div style="bottom:50px;display:flex;gap:24px">' + BADGE.format('APPLE') + BADGE.format('PLAY') + '</div>'
GOOD = TITLE + LINE + BOTH
DOTS = TITLE.replace('سطر أول واضح', 'الزبون اللي يسكت يمشي')          # نقاط ياءاته تحت مستطيله
MARK = '<img src="soft.logo.png" width="600" height="200" style="position:absolute;right:100px;top:{}px">'      # نصفه الأعلى شفاف
PLATES = (DOTS + MARK.format(130) + LINE.replace('240px', '470px') + '<div style="top:600px;width:900px;height:40px;background:#FFD98A;transform:rotate(20deg)"></div>'
          '<div data-t style="top:860px;padding:0 6px;border-radius:30px;background:#FFD98A;font-size:60px">سطر على حبّته</div>'
          '<div style="top:980px;width:700px;height:80px;background:#FFD98A"></div><div data-t style="top:984px;font-size:60px">سطر فوق لوحته</div>' + BOTH)

BROKEN = {                                              # العطب: (الصفحة، ما يجب أن يقوله الرفض)
    'خارج الإطار': (TITLE + LINE.replace('right:80px', '').replace('top:240px', 'right:-60px;top:240px') + BOTH, 'يخرج عن الإطار من اليمين'),
    'حرف صغير': (TITLE + LINE.replace('42px', '30px') + BOTH, 'حرف صغير 30.0'),
    'تباين ضعيف': (TITLE + LINE.replace('top:', 'color:#B9AE9A;top:') + BOTH, 'تباين ضعيف'),
    'حرف جر معلّق': (TITLE + '<div data-t style="top:240px;font-size:42px">كل طلب من<br>متجرك بمكانه</div>' + BOTH, 'سطر آخره «من»'),
    'صورة ناقصة': (GOOD + '<img src="nothing-here.png" width="10" height="10">', 'لم يُحمَّل'),
    'شارة بلا أختها': (TITLE + LINE + '<div style="bottom:50px">' + BADGE.format('APPLE') + '</div>', 'شارة Google Play ناقصة'),
    'لا شارات لمشروع له تطبيق': (TITLE + LINE, 'شارتا App Store وGoogle Play ناقصتان'),
    'شعار على لوحة': (GOOD + '<div style="top:420px;padding:20px;border-radius:24px;background:#9ABBE0"><img src="logo.png" width="200" height="80"></div>', 'الشعار على لوحة (logo.png)'),
    'نقطة تلمس السطر تحتها': (TITLE.replace('سطر أول واضح', 'الزبون اللي يسكت يمشي') + LINE.replace('240px', '184px') + BOTH, 'سطران متلاصقان'),
    'نقطة تلمس حبّة': (DOTS + '<div data-t style="top:188px;width:600px;padding:40px;border-radius:60px;background:#FFD98A;font-size:42px">سطر الشرح تحته</div>' + BOTH, 'سطر يلاصق لوحة ملوّنة'),
    'نقطة تلمس الشعار': (DOTS + MARK.format(88) + LINE.replace('240px', '420px') + BOTH, 'سطر يلاصق الشعار'),
    'كلام تمنعه القواعد': (TITLE + LINE.replace('سطر الشرح تحته', 'رقم · ٥ مكرّر') + BOTH, 'رفض'),
}


READY = shutil.which('node') and subprocess.run(['node', '-e', "require('playwright')"], cwd=ROOT, capture_output=True).returncode == 0


@unittest.skipUnless(READY, 'يلزمه node وPlaywright')
class Shot(unittest.TestCase):
    """متصفّح لكل حالة، فالحالات في صفحات متوازية قليلة."""
    @classmethod
    def setUpClass(cls):
        from concurrent.futures import ThreadPoolExecutor
        cls.tmp = tempfile.TemporaryDirectory(); cls.addClassCleanup(cls.tmp.cleanup); cls.home = Path(cls.tmp.name)
        for f in [*ROOT.glob('*.py'), *ROOT.glob('*.json'), ROOT / 'tools', ROOT / 'node_modules']:       # مستودع مصغّر بمشروع مصنوع
            if f.exists(): os.symlink(f, cls.home / f.name)
        for name, ident in {'demo': {'app': {'ar': 'التطبيق'}}, 'noapp': {}}.items():
            (cls.home / 'studio-state' / name).mkdir(parents=True); (cls.home / 'studio-state' / name / 'family.json').write_text(json.dumps(ident), encoding='utf-8')
        from PIL import Image; Image.new('RGBA', (200, 80), (20, 60, 120, 255)).save(cls.home / 'logo.png')
        soft = Image.new('RGBA', (600, 200)); soft.paste((255, 217, 138, 255), (0, 100, 600, 200)); soft.save(cls.home / 'soft.logo.png')
        jobs = {**{k: (v[0], ['--project', 'demo']) for k, v in BROKEN.items()}, 'سليم': (GOOD, ['--project', 'demo']), 'شريحة': (TITLE + LINE, ['--project', 'demo', '--kind', 'slide']), 'لوحات': (PLATES, ['--project', 'demo']),
                'شعار بهالة': (GOOD + '<div style="top:420px;padding:60px;background:radial-gradient(closest-side,rgba(5,36,20,.5),transparent)"><img src="logo.png" width="200" height="80"></div>', ['--project', 'demo']),
                'بلا تطبيق': (GOOD, ['--project', 'noapp']), 'بلا فحص': (BROKEN['حرف صغير'][0], ['--no-check']), 'خامة': ('<p>بلا كلام معلّم</p>', []),
                'ستوري': ('<p data-t style="position:absolute;top:60px;right:80px;font-size:60px;color:#111">سطر تحت الاسم</p><p data-t style="position:absolute;top:900px;right:80px;font-size:60px;color:#111">سطر في النصف</p>', ['1080', '1920', '--project', 'noapp'])}
        cls.said = dict(zip(jobs, ThreadPoolExecutor(3).map(lambda j: cls.shoot(*j), [(i, *j) for i, j in enumerate(jobs.values())])))

    @classmethod
    def shoot(cls, i, body, more):
        page = cls.home / f'{i}.html'; page.write_text(PAGE.format(body), encoding='utf-8')
        r = subprocess.run(['node', str(ROOT / 'lux/shot.mjs'), str(page), str(cls.home / f'{i}.png'), *more], capture_output=True, text=True, env={**os.environ, 'STUDIO_ROOT': str(cls.home)}, timeout=120)
        return r.returncode, r.stdout + r.stderr, (cls.home / f'{i}.png').is_file()

    def test_a_sound_page_passes(self):
        for k in ('سليم', 'شريحة', 'لوحات', 'شعار بهالة', 'بلا فحص', 'خامة'):
            with self.subTest(k): self.assertEqual((self.said[k][0], 'رفض' in self.said[k][1], self.said[k][2]), (0, False, True), self.said[k][1])

    def test_each_fault_is_refused_for_its_own_reason_only(self):
        for k, (_, word) in BROKEN.items():
            with self.subTest(k):
                code, text, wrote = self.said[k]; self.assertEqual((code, wrote), (1, True), text); self.assertIn(word, text)
                self.assertLessEqual(len(re.findall(r'^رفض:', text, re.M)), 1, text)

    def test_what_the_platform_covers_is_named_not_refused(self):
        code, text, _ = self.said['ستوري']; self.assertEqual(code, 0, text); self.assertIn('أعلى الشاشة): «سطر تحت الاسم»', text); self.assertEqual(text.count('واجهة المنصّة'), 1)

    def test_a_project_without_an_app_takes_no_badges(self):
        self.assertIn('مشروع بلا تطبيق', self.said['بلا تطبيق'][1])


if __name__ == '__main__':
    unittest.main()
