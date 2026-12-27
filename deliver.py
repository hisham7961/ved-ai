#!/usr/bin/env python3
"""يسلّم نسخة بعد مشاهدتها: يرفعها بالملف الأصلي، ويطابق البصمة، ويسجّل الإيصال واللوحة.

لا يُشغَّل إلا بعد مشاهدة الإطارات — الأداة لا تفحص ذلك ولا تستطيع.

بنية Drive (توجيه المالك ٢٠٢٦-١٢-١٩): مجلد المشروع / **مجلد لكل فيديو** /
النسختان العربية والإنجليزية معاً فيه. المجلد يُنشأ إن لم يوجد، ولا يتكرّر.

    python3 deliver.py VIDEO CUT اسم-الملف.mp4 "ملاحظة" [ar|en]
    … --kit "عنوان الفيلم"          ومعه kit/cover.png وkit/captions.srt من مجلده، ورابطه في حزمة نشره
    python3 deliver.py --pending | --retry [--now] | --verify [--days 3]

وإن فشل الرفع بعد نجاح الفحوص يُقيَّد الملف المعتمد وما قيس عنه في الدفتر (tools/uploads.py)، ويُعاد رفعه هو نفسه: لا تصيير ثانياً ولا صوت.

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


def main(video, cut, name, note='', lang='ar', bleed='', kit=''):
    src = ROOT / '.studio-local/projects' / P / 'videos' / video / 'export' / f'{cut}.mp4'
    if not src.is_file(): print('لا ملف:', src); return 1
    import together
    together.fence(P, together.base(video), 'تسليم')          # قبل أول فحص: عمل بيد عامل آخر لا يُفحص هنا ولا يُرفع

    # اسم الملف يُفحص **قبل الرفع**، بقاعدة اللوحة نفسها: `board.receipt` يرفض
    # كل اسم خارج [a-z0-9_-]، فاسمٌ عربي يُرفع بنجاح ثم تنهار اللوحة عليه،
    # والصلاحيات لا تسمح بإعادة تسميته على Drive (قيس ٢٠٢٦-١٢-٢١ على ٤٩).
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,63}\.(mp4|png|jpg|mp3|srt|vtt|txt)', name):
        print(f'اسم غير مقبول: «{name}». الصيغة: '
              f'{P}-slug-{{ar|en}}-vN.mp4 بحروف لاتينية صغيرة.')
        return 1

    # العريض والعمودي نسختان من فيلم واحد، والاسم هو ما يميّزهما عند من يفتح المجلد
    land = (lambda w, h: w > h)(*shape(src))
    import badges, board
    if not land and badges.booked(P, video.removesuffix('-en'), lang, board.state()): print('توقف: هذا الفيلم مجدول، والمجدول لا يُعدَّل (المالك ٢٧ ديسمبر)'); return 1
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
    # ما قيس قبل الرفع يكفي لإكماله لاحقاً من الملف نفسه، فلا يُعاد قياس ولا تصيير
    facts = dict(video=video, cut=cut, name=name, note=note, lang=lang, bleed=bleed, land=land, lowest=lowest, guard=guard, sha=sha, secs=round(float(secs), 2))
    if kit:
        box = src.parents[1] / 'kit'; both = {k: box / f for k, f in (('cover', 'cover.png'), ('captions', 'captions.srt'))}; lost = [f.name for f in both.values() if not f.is_file()]
        if lost: print('توقف: ناقص مع الفيلم:', '، '.join(lost)); return 1
        facts['kit'] = dict(title=kit, **{k: dict(file=str(f), sha=hashlib.sha256(f.read_bytes()).hexdigest()) for k, f in both.items()})
    return send(str(src), facts)


def beside(kit, folder, video, name, lang):
    """الغلاف والترجمة في مجلد الفيلم نفسه، والغلاف في سجل الصور ومعرض اللوحة. ما وصل منها من قبل لا يتكرّر. يعيد سبب التعذّر أو ''."""
    import drive_upload as D, badges, backup, board, fcntl, image_kit
    base, n = video[:-3] if video.endswith('-en') else video, re.search(r'-v(\d+)\.mp4$', name); v = n.group(1) if n else '1'
    for k, to in (('cover', f'{P}-{base}-cover-{lang}-v{v}.png'), ('captions', f'{P}-{base}-{lang}-v{v}.srt')):
        f = pathlib.Path(kit[k]['file'])
        if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest() != kit[k]['sha']: return f'{f.name} غاب أو تغيّر بعد المراجعة'
        try: q = D.upload(f, folder, to, D.kind(f))
        except (SystemExit, OSError) as e: return f'{to}: {e}'
        if not q.get('match'): return f'{to}: البصمة لم تطابق'
        if k == 'cover':
            reg = board.state() / 'images.json'; got = q.get('drive') or q['files'][0]; keep = ROOT / '.studio-local/images'; keep.mkdir(parents=True, exist_ok=True); shutil.copy(f, keep / to)
            with open(board.state() / '.images.lock', 'w') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX); rows = badges.load(reg, [])
                if all(r.get('name') != to for r in rows): rows.append(dict(project=P, kind='cover', topic=base, title=kit['title'], lang=lang, name=to, fileId=got['id'], sha256=kit[k]['sha'], match=True, products=[], look='realistic-2026-12')); backup.put(reg, rows)
            image_kit.thumb(keep / to, kit[k]['sha'])
    return ''


def linked(video, lang, name, file_id, secs):
    """رابط الفيلم ومدّته في حزمة نشره إن وُجدت."""
    import board
    pack = ROOT / 'studio-state' / P / 'posts' / f"{video[:-3] if video.endswith('-en') else video}-{lang}.json"
    if not pack.is_file(): return
    d = board.read(pack, {}); d['asset'] = {**(d.get('asset') or {}), 'name': name, 'fileId': file_id, 'url': f'https://drive.google.com/file/d/{file_id}/view', 'seconds': round(float(secs), 1)}; board.write(pack, d)


def send(src, facts):
    """يرفع الملف المعتمد ويقيّد إيصاله ولوحته. فشل الرفع يُقيَّد في الدفتر ليُعاد من الملف نفسه."""
    from tools import uploads
    video, cut, name, note, lang, bleed, land, lowest, guard, sha, secs = (facts[k] for k in ('video', 'cut', 'name', 'note', 'lang', 'bleed', 'land', 'lowest', 'guard', 'sha', 'secs'))
    key = uploads.begin('film', P, name, src, sha, facts, video)
    def failed(why):
        r = uploads.failed(key, why)
        print(f"فشل الرفع: {r['why']}\n  الملف المعتمد محفوظ للإعادة (محاولة {len(r['tries'])}). بلا إعادة إنتاج: python3 deliver.py --retry"); return 1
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
    except Exception: return failed((r.stderr or r.stdout).strip()[-300:])
    if not res.get('match'): return failed('البصمة لم تطابق بعد الرفع، فلم يُسجَّل شيء')
    res['drive'] = res.get('drive') or res['files'][0]      # وصل في محاولة سابقة انقطع جوابها: لا نسخة ثانية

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
        'fileId': res['drive']['id'], 'sha256Checksum': sha, 'size': pathlib.Path(src).stat().st_size,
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
    if facts.get('kit'):
        why = beside(facts['kit'], res['folder']['id'], video, name, lang)
        if why: return failed(why)
        linked(video, lang, name, res['drive']['id'], secs)
    uploads.settle(key, res['drive']['id'])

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

def resume(key):
    """يكمل تسليماً تعثّر رفعه، من ملفه المعتمد وما قيس عنه."""
    from tools import uploads
    r = uploads.find(key)
    if not r or r['kind'] != 'film' or r['project'] != P: print('لا رفع معلّقاً بهذا المعرّف في', P); return 1
    src, why = uploads.source(r)
    if not src: print('توقف:', why); return 1
    return send(src, r['facts'])


def desk(argv):
    """أوامر الدفتر: ما ينتظر، وإعادته، ومطابقة ما على Drive."""
    from tools import uploads
    if argv[0] == '--resume': return resume(argv[1])
    if argv[0] == '--pending': uploads.show(); return 0
    if argv[0] == '--retry':
        got = uploads.retry('--now' in argv)
        for name, state, why in got: print(name, '·', uploads.STATES[state], '·' if why else '', why)
        if not got: print('لا رفع حان موعده')
        return int(any(s != 'done' for _, s, _ in got))
    d = uploads.verify(int(argv[argv.index('--days') + 1]) if '--days' in argv else 0)
    for x in d['bad']: print(x['project'], '·', x['name'], '·', x['why'], '· ملفه المعتمد عندنا' if x['local'] else '')
    print(f"طابقنا {d['checked']} ملفاً مع Drive · الخلل {len(d['bad'])}"); return int(bool(d['bad']))


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if sys.argv[1:2] and sys.argv[1] in ('--resume', '--pending', '--retry', '--verify'): sys.exit(desk(sys.argv[1:]))
    argv, kit = sys.argv[1:], ''
    if '--kit' in argv: i = argv.index('--kit'); kit = argv[i + 1]; del argv[i:i + 2]
    if len(argv) < 3: print(__doc__); sys.exit(2)
    try: code = main(*argv, **({'kit': kit} if kit else {}))
    except ValueError as e: sys.exit(f'توقف: {e}')
    __import__('together').sync('deliver', note=argv[0]); sys.exit(code)
