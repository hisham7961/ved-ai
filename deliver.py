#!/usr/bin/env python3
"""يسلّم نسخة بعد مشاهدتها: يرفعها بالملف الأصلي، ويطابق البصمة، ويسجّل الإيصال واللوحة.

لا يُشغَّل إلا بعد مشاهدة الإطارات — الأداة لا تفحص ذلك ولا تستطيع.

بنية Drive (توجيه المالك ٢٠٢٦-١٢-١٩): مجلد المشروع / **مجلد لكل فيديو** /
النسختان العربية والإنجليزية معاً فيه. المجلد يُنشأ إن لم يوجد، ولا يتكرّر.

    python3 deliver.py VIDEO CUT اسم-الملف.mp4 "ملاحظة" [ar|en]

النسخة العريضة (docs/Wide.md) تُعرف من مقاسها: اسمها فيه ‎-wide-، وتنزل في مجلد فيلمها نفسه على Drive، وإيصالها في
receipts-wide فلا تحلّ محلّ العمودية في اللوحة ولا في حزم النشر.
"""
import datetime, hashlib, json, math, pathlib, re, shutil, subprocess, sys, tempfile

from project import P, parent
PARENT = parent()
ROOT = pathlib.Path(__file__).parent

def shape(src):
    """مقاس الفيديو كما هو في ملفه: (العرض، الارتفاع)."""
    q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', str(src)],
                       capture_output=True, text=True)
    s = json.loads(q.stdout)['streams'][0]
    return int(s['width']), int(s['height'])


def looks(plan):
    """كم لحظة تُفحص ألوانها في العريض: ثمانٍ، أو أقل فتقع كلها قبل بطاقة الختام.
    البطاقة شعار رسمي وشارتا متجرين بألوانها هي لا بألوان اللوحة، وتبقى سبع ثوانٍ، فعيّنة عليها ترفض فيلماً سليماً."""
    total, sign = plan['frames'] / plan['fps'], plan.get('sign') or 0
    return max(1, min(8, math.ceil(total / sign / 2) - 1)) if sign else 8


def main(video, cut, name, note='', lang='ar', bleed=''):
    src = ROOT / '.studio-local/projects' / P / 'videos' / video / 'export' / f'{cut}.mp4'
    if not src.is_file(): print('لا ملف:', src); return 1

    # اسم الملف يُفحص **قبل الرفع**، بقاعدة اللوحة نفسها: `board.receipt` يرفض
    # كل اسم خارج [a-z0-9_-]، فاسمٌ عربي يُرفع بنجاح ثم تنهار اللوحة عليه،
    # والصلاحيات لا تسمح بإعادة تسميته على Drive (قيس ٢٠٢٦-١٢-٢١ على ٤٩).
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,63}\.(mp4|png|jpg|mp3|srt|vtt|txt)', name):
        print(f'اسم غير مقبول: «{name}». الصيغة: '
              f'{P}-slug-{{ar|en}}-vN.mp4 بحروف لاتينية صغيرة.')
        return 1

    # العريض والعمودي نسختان من فيلم واحد، والاسم هو ما يميّزهما عند من يفتح المجلد
    land = (lambda w, h: w > h)(*shape(src))
    if land != ('-wide-' in name):
        print(f"توقف: الفيديو {'عريض واسمه يحتاج' if land else 'عمودي واسمه لا يحمل'} ‎-wide-، مثل {P}-slug-{'wide-' if land else ''}{lang}-v1.mp4."); return 1

    # الحدّ السفلي يُقاس هنا، لا بالثقة ولا برقم النسخة. سُلّمت نسخة معطوبة
    # لأن حسابها جرى بأرقام النسخ: الفيديو كان عنده v3 فعُدّ منجزاً، وv3 نفسها
    # هي القطع الذي سبق الإصلاح. فالقياس يسبق الرفع ويُكتب في الإيصال.
    # هوية العلامة — على الأسطح المرسومة وحدها. الفيديو الحامل للقطة حقيقية
    # يحمل ألوان واجهة المنتج، وهي دليل لا تصميم.
    DRAWN = {'paper', 'diagram', 'counter', 'stage'}
    spec_file = ROOT / '.studio-local/projects' / P / 'videos' / video / 'edit/creative.json'
    surface = ''
    if spec_file.is_file():
        surface = (json.loads(spec_file.read_text(encoding='utf-8'))
                   .get('form', {}).get('surface', ''))
    if surface in DRAWN:
        card = spec_file.parents[1] / 'family-wide-plan.json'
        few = ['--frames', str(looks(json.loads(card.read_text(encoding='utf-8'))))] if land and card.is_file() else []
        b = subprocess.run(['python3', 'check_brand.py', str(src), '--project', P, *few],
                           capture_output=True, text=True, cwd=ROOT)
        print(b.stdout.rstrip())
        if b.returncode == 1:
            print('توقف: الإطار خارج لوحة العلامة. راجع `STYLE.md`.'); return 1
    elif surface:
        print(f'هوية العلامة: لم تُفحص — السطح {surface} يحمل لقطة حقيقية بألوان المنتج.')

    # أزرار الريلز لا تقع فوق العريض: يُقاس مقروؤه من خطته تحت، وهنا إطاراته الفارغة وحدها
    g = subprocess.run(['python3', 'check_frames.py', str(src), *(['--guard', '0'] if land else [])],
                       capture_output=True, text=True, cwd=ROOT)
    try:
        frames = json.loads(g.stdout)
        lowest = max(x['lowest'] for x in frames['frames']); guard = frames['limit']
        blank = [x['at'] for x in frames['frames'] if x['spread'] < 2]
    except Exception:
        print('تعذّر فحص الإطارات — لا رفع بلا قياس:', g.stderr[-300:] or g.stdout[-300:]); return 1
    # الدقّة تُقاس قبل الرفع (المالك ٢٠٢٦-١٢-٢٢: «اهتم بالدقه»). اللقطة الحقيقية ١٠٨٠ عموداً على الأقل،
    # والمرسوم كله متجهيّ فلا عذر لأقل من ١٤٤٠، ولا لأقل من ٢٥٦٠ في العريض.
    plan = ROOT / '.studio-local/projects' / P / 'videos' / video / ('family-wide-plan.json' if land else 'family-plan.json')
    wide, need = int(frames['size'].split('x')[0]), (2560 if land else 1440) if plan.is_file() else 1920 if land else 1080
    if wide < need:
        print(f'توقف: عرض الفيديو {wide} والمطلوب {need} على الأقل. أعد التصيير بدقّة أعلى قبل الرفع.'); return 1
    print(f"الدقّة: {frames['size']} · سليم")
    if (lowest > guard or land) and plan.is_file():
        # زخرفة الأرضية تصل إلى الحافة، فالمقيس هنا آخر نصّ أو شعار من الخطة نفسها، لا آخر بكسل
        q = subprocess.run(['node', 'motion/safe.mjs', str(plan)], capture_output=True, text=True, cwd=ROOT)
        try: q = json.loads(q.stdout)
        except Exception: print('تعذّر قياس المقروء من الخطة:', q.stderr[-200:]); return 1
        if not q.get('corner', True):
            print('توقف: ركن مدة الفيديو أسفل اليمين مشغول في أول مشهد، ويوتيوب ستغطّيه.'); return 1
        if not q['ok']:
            print(f"توقف: نصّ أو شعار عند {q['lowest']} تحت الحدّ {q['limit']} (الثانية {q['at']})."); return 1
        if land: print(f"المقروء: أدنى نصّ أو شعار {q['lowest']} من {q['limit']} · الهامش الجانبي {q['side']} · سليم")
        else: bleed = f"زخرفة الأرضية وحدها تحت الحدّ: أدنى نصّ أو شعار عند {q['lowest']} من {q['limit']}، قيس في {q['samples']} لحظة من الخطة"
    if lowest > guard and surface == 'photo' and not land:
        # المشهد الواقعي يملأ الحافة: الاستثناء رقم مقيس من طبقات الكلام، لا جملة يكتبها من صنع الفيلم
        from tools import text_low
        record = spec_file.parent / 'text-low.json'
        why = text_low.verdict(src, record)
        if why: print('توقف:', why); return 1
        m = json.loads(record.read_text(encoding='utf-8'))
        bleed = f"مشهد واقعي يملأ الإطار، وأدنى كلام فيه عند {m['lowest']:.1%} من الارتفاع والحدّ {text_low.SHARE:.1%}، قيس من {m['layers']} طبقة"
    if lowest > guard:
        # الحارس يمنع أن يقع نصٌّ يجب أن يُقرأ تحت واجهة المنصّة. ولقطةٌ
        # فوتوغرافية تملأ الإطار حتى حافته تخرقه بلا خطر، لأنها بلا نصّ.
        # الاستثناء يوجب سبباً مكتوباً ويُسجَّل في الإيصال — لا تجاوز صامت.
        if not bleed:
            print(f'توقف: أدنى بكسل {lowest} يتجاوز الحدّ {guard}. أعد التصيير قبل الرفع.')
            print('  إن كانت لقطةً تملأ الإطار بلا نصّ، مرّر سبب الاستثناء وسيطاً سادساً.')
            return 1
        if len(bleed) < 25:
            print('توقف: سبب الاستثناء قصير — اكتب لماذا لا نصّ في المنطقة السفلية.'); return 1
        print(f'الحدّ السفلي: أدنى {lowest} فوق الحدّ {guard} · **استثناء مسجَّل**: {bleed}')
    if blank:
        print(f'توقف: إطارات شبه فارغة عند {blank[:4]}.'); return 1
    if lowest <= guard and not land:
        print(f'الحدّ السفلي: أدنى {lowest} · الحدّ {guard} · سليم')

    data = src.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    secs = json.loads(subprocess.run(
        ['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(src)],
        capture_output=True, text=True).stdout)['format']['duration']

    tmp = pathlib.Path(tempfile.mkdtemp(prefix='deliver-')) / name
    shutil.copy(src, tmp)
    r = subprocess.run(['python3','drive_upload.py',str(tmp),'--parent',PARENT,
                        # اللاحقة تُسقط: النسختان في مجلد الفيديو الواحد
                        '--subfolder', video[:-3] if video.endswith('-en') else video,
                        '--expect-sha256',sha],
                       capture_output=True, text=True, cwd=ROOT)
    shutil.rmtree(tmp.parent, ignore_errors=True)
    out = r.stdout[r.stdout.find('{'):]
    try: res = json.loads(out)
    except Exception: print('فشل الرفع:', r.stdout[-300:], r.stderr[-300:]); return 1
    if not res.get('match'): print('البصمة لم تطابق — لم يُسجَّل شيء'); return 1

    rec = ROOT / 'studio-state' / P / ('receipts-wide' if land else 'receipts') / (video[:-3] if video.endswith('-en') else video)
    rec.mkdir(parents=True, exist_ok=True)
    # النسخة التي تحلّ محلّها هذه: بلا هذا الحقل يقرأ كلُّ إيصال نفسَه حالياً،
    # فتبدو النسخة المسحوبة سليمة كالنسخة الحالية.
    same = [f for f in rec.glob('*.json')
            if (('-en-' in f.name) == (lang == 'en')) and f.name != f'{name}.json']
    prior = max((f.stem for f in same), default=None,
                key=lambda n: int(re.search(r'-v(\d+)\.mp4$', n).group(1))
                if re.search(r'-v(\d+)\.mp4$', n) else 0)
    (rec / f'{name}.json').write_text(json.dumps({
        'project': P, 'video': video, 'name': name,
        'fileId': res['drive']['id'], 'sha256Checksum': sha, 'size': len(data),
        'status': 'checksum-verified', 'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
        'run': cut, 'seconds': round(float(secs), 2), 'lang': lang,
        'bottomGuard': {'lowestPixel': lowest, 'limit': guard,
                        'verdict': 'سليم' if lowest <= guard else 'استثناء مسجَّل',
                        'exemption': bleed or ''},
        'supersedes': prior,
        **({'shape': 'wide'} if land else {}),
        'folder': res.get('folder', {}),
        'approvedBy': 'خبير الفيديو · وكيل ذكاء اصطناعي (ليس إنساناً)',
        'ownerReview': 'pending', 'note': note,
    }, ensure_ascii=False, indent=2), encoding='utf-8')

    if land:      # بطاقة الفيلم في اللوحة تبقى على نسخته العمودية
        print(f"{name}  ·  {round(float(secs),2)} ث  ·  {sha[:12]}  ·  {res['drive']['id']}"); return 0
    bp = ROOT / 'studio-state' / P / 'board.json'
    import board
    with board.locked(f'board-{P}'):
        b = json.loads(bp.read_text(encoding='utf-8'))
        for v in b['videos']:
            if v['id'] == video:
                v.update(version=cut, seconds=round(float(secs), 2), filename=name, note=note or v.get('note',''),
                         next='سُلّمت بالبصمة بعد المشاهدة · النسخ السابقة باقية · الفحص السمعي البشري معلّق')
        board.write(bp, b)
    print(f"{name}  ·  {round(float(secs),2)} ث  ·  {sha[:12]}  ·  {res['drive']['id']}")
    return 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) < 4: print(__doc__); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
