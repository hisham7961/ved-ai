#!/usr/bin/env python3
"""يُخرج فصول يوتيوب بتوقيتات **مقيسة** من ملف التوقيت، لا مقدَّرة من طول النصّ.

الدرس: أول شرح طويل (٢٩) سُلِّم ووصفه يحمل ثمانية طوابع زمنية حُسبت من عدد
الحروف قبل التوليد. فُرق أحدها عن المقاس أربع ثوانٍ، وطابعٌ واحد خاطئ ينقل
المشاهد إلى منتصف جملة. الطابع لا يُقدَّر، يُقرأ من `timings.json` بعد
التوليد، ويُطابق مدّة الملف المُسلَّم نفسه.

ويفحص شروط يوتيوب، **مقروءةً من صفحته** (`support.google.com/youtube/answer/9884579`،
فُتحت ٢٠٢٦-١٢-٢٠) بنصّها:
  • «Make sure that the first timestamp you list starts with 00:00.»
  • «Your video should have at least three timestamps listed in ascending order.»
  • «The minimum length for video chapters is 10 seconds.»

وحدٌّ واحد يبقى مسجَّلاً: **أثر مخالفة فصلٍ واحد لا تذكره الصفحة.** كنتُ
أكتب أن يوتيوب «يرفض القائمة كلّها بصمت»، وهذا غير مثبت من المصدر — فسُحب.
الأداة ترفض المخالف لأن الشرط منصوص، لا لأن العاقبة معروفة.

ويطابق عدد العناوين بعدد المشاهد، فالعنوان الزائد أو الناقص يزيح كل ما بعده —
وهذا وحده مقيس من ملفاتنا لا منقول.

    python3 chapters.py PROJECT VIDEO TAKE [--video-file PATH] [--offset SEC]
                        [--merge-last N]

العناوين تُقرأ من `edit/creative.json` من حقل `chapter` لكل مشهد، وإن غاب
فمن `title`. ومشهدٌ حقله `chapter` = `"-"` يُضمّ إلى الفصل قبله ولا يفتح
فصلاً جديداً — وهو العلاج حين يقصر فصلٌ في **وسط** الفيديو عن الحدّ، لأن
`--merge-last` لا يبلغ إلا آخره. و`--offset` لفيديو رُكِّبت له افتتاحية قبل الصوت. و`--merge-last N` يدمج آخر
N مشهداً في فصل واحد يحمل عنوان أوّلها — العلاج حين يقصر آخر فصل عن الحدّ.
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).parent


def stamp(sec):
    sec = int(sec)
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f'{h}:{m:02d}:{s:02d}' if h else f'{m:02d}:{s:02d}'


def probe(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
         '-of', 'default=nw=1:nk=1', str(path)],
        capture_output=True, text=True)
    if out.returncode != 0:
        return None
    try:
        return float(out.stdout.strip())
    except ValueError:
        return None


def main(pid, video, take, video_file=None, offset=0.0, merge_last=1):
    base = ROOT / '.studio-local/projects' / pid / 'videos' / video
    tp = base / 'edit' / take / 'timings.json'
    cp = base / 'edit/creative.json'
    if not tp.is_file():
        print('لا ملف توقيت:', tp); return 2
    if not cp.is_file():
        print('لا خطة:', cp); return 2
    cues = json.loads(tp.read_text(encoding='utf-8'))['cues']
    scenes = json.loads(cp.read_text(encoding='utf-8'))['scenes']

    if len(scenes) != len(cues):
        print(f'عدد المشاهد {len(scenes)} لا يطابق عدد المقاطع {len(cues)}')
        return 1
    titles = [(s.get('chapter') or s.get('title') or '').strip() for s in scenes]
    missing = [i + 1 for i, t in enumerate(titles) if not t]
    if missing:
        print('مشاهد بلا عنوان فصل:', missing); return 1

    starts = [round(c['startSec'] + offset, 3) for c in cues]
    joined = [i for i, x in enumerate(titles) if x == '-']
    if joined:
        if 0 in joined:
            print('المشهد الأول لا يُضمّ: لا فصل قبله'); return 1
        keep = [i for i in range(len(titles)) if i not in joined]
        starts = [starts[i] for i in keep]
        titles = [titles[i] for i in keep]
        print(f'ضُمّت {len(joined)} مشاهد إلى الفصل السابق لها')
    if merge_last > 1:
        if merge_last > len(starts) - 2:
            print('الدمج يترك أقل من فصلين'); return 1
        starts = starts[:-(merge_last - 1)]
        titles = titles[:-(merge_last - 1)]
        print(f'دُمج آخر {merge_last} مشاهد في فصل واحد')
    dur = None
    if video_file:
        vp = pathlib.Path(video_file)
        if not vp.is_absolute():
            vp = base / 'export' / video_file
        dur = probe(vp)
        if dur is None:
            print('تعذّرت قراءة مدّة الملف:', vp); return 2
    else:
        dur = json.loads(tp.read_text(encoding='utf-8')).get('duration')

    bad = []
    if starts[0] > 0.5:
        bad.append(f'أول فصل عند {starts[0]:.2f} ث لا عند الصفر')
    if len(starts) < 3:
        bad.append(f'يوتيوب يطلب ثلاثة فصول فأكثر، وهنا {len(starts)}')
    for i in range(1, len(starts)):
        gap = starts[i] - starts[i - 1]
        if gap < 10:
            bad.append(f'الفصل {i + 1} يبدأ بعد {gap:.2f} ث من سابقه — الحدّ عشر')
    if dur is not None and dur - starts[-1] < 10:
        bad.append(f'آخر فصل يترك {dur - starts[-1]:.2f} ث قبل النهاية — الحدّ عشر')
    if dur is not None and starts[-1] >= dur:
        bad.append('آخر فصل يبدأ بعد نهاية الملف')

    print(f'المدّة: {dur:.2f} ث' if dur is not None else 'المدّة: غير مقيسة')
    print(f'الفصول: {len(starts)}' + (f' · الإزاحة {offset:g} ث' if offset else ''))
    print()
    for s, t in zip(starts, titles):
        print(f'{stamp(s)}  {t}')
    print()
    if bad:
        for b in bad:
            print('✕', b)
        if any('قبل النهاية' in b for b in bad):
            print('  العلاج: ادمج آخر فصلين في عنوان واحد بـ--merge-last 2،')
            print('  أو اكتب chapter = "-" على المشهد الذي يُضمّ إلى ما قبله.')
        return 1
    print('✓ مطابق لشروط يوتيوب المنصوصة. انسخ الكتلة أعلاه إلى الوصف.')
    print('** الطوابع مقيسة من التوليد الصوتي. راجعها سماعاً قبل النشر. **')
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    a = sys.argv[1:]
    vf, off, ml = None, None, None
    for flag, name in (('--video-file', 'vf'), ('--offset', 'off'),
                       ('--merge-last', 'ml')):
        if flag in a:
            i = a.index(flag)
            val = a[i + 1]
            if name == 'vf':
                vf = val
            elif name == 'off':
                off = float(val)
            else:
                ml = int(val)
            del a[i:i + 2]
    if len(a) != 3:
        sys.exit(__doc__)
    sys.exit(main(a[0], a[1], a[2], vf, off or 0.0, ml or 1))
