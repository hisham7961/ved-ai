#!/usr/bin/env python3
"""حزمة الفيلم: غلاف 9:16، وكاروسيل 4:5 من مشاهده، وملف ترجمة بإملاء الشاشة.

كلها من خطة الفيلم نفسها (family-plan.json) وبهيئة العلامة نفسها، فلا يُكتب فيها ادّعاء لم يمرّ على السكربت.

    python3 film_kit.py PROJECT VIDEO                  عشرة مشاهد أو أقل: الحزمة كاملة
    python3 film_kit.py PROJECT VIDEO --pick 0,2,5,12  مشاهد الكاروسيل بترتيبها، ويلزم لما زاد عن عشرة
    python3 film_kit.py PROJECT VIDEO --upload         بعد المشاهدة: الغلاف والترجمة إلى مجلد الفيلم، والكاروسيل إلى مجلد الصور

    --cover N        مشهد الغلاف، والأول إن لم يُسمَّ غيره
    --title N=نص     عنوان غير عنوان المشهد (\\n يكسر السطر)، وللغلاف: --title cover=نص
    --line N=نص      سطر غير منطوق المشهد، وللغلاف: --line cover=نص
    --at N=ثانية      لحظة الرسمة من بداية المشهد، وللغلاف: --at cover=ثانية
    --dry            الجدول وحده بلا رسم
    --bare           الغلاف والترجمة وحدهما: لفيلم سُلّم قبل الحزمة، فتنتظم شبكة الصفحة ولا يُمسّ الفيلم
    --wide           غلاف يوتيوب 16:9 للنسخة العريضة (docs/Wide.md): --title cover="ثلاث إلى خمس كلمات"، ومعه --cover و--at cover=
    --focus x,y,k    مع --wide: مركز الرسمة بإحداثيات المشهد وتكبيرها

الاختيارات نفسها تُكتب مرة في edit/kit.json بجانب السكربت: {"pick": [0, 2], "cover": 0, "title": {"2": "…"}, "line": {"2": "…"}, "at": {}}،
وغلاف يوتيوب في حقله: "youtube": {"scene": 0, "at": 2.5, "title": "…", "focus": [540, 1000, 1.1]}،
فتخرج الحزمة فور خروج الفيلم. وما يُكتب في الأمر يغلب الملف.

الناتج في export/kit/: cover.png (٢١٦٠×٣٨٤٠)، وcard-01.png … (٢١٦٠×٢٧٠٠)، وcaptions.srt، وsheet.png للمشاهدة، وkit.json.
ومع --wide في export/kit-wide/: youtube.png (٢٥٦٠×١٤٤٠)، وyoutube.jpg (أقل من ٢ م.ب)، وsheet.png، وkit.json.
"""
import argparse, hashlib, json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
CARDS, ROW, SAY, LONG = 10, 42, 84, 38      # بطاقات بلا اختيار، ومحارف سطر الترجمة، ومحارف سطر البطاقة كله، ثم أطول صفّ فيه
HEAVY = 2_000_000                            # غلاف يوتيوب بصيغة JPEG أخفّ من هذا بالبايت
LEAST, GAP, PACE = 1.0, .04, 17   # أقصر كتلة ترجمة، والفسحة بين كتلتين، ومحارف مقروءة بالثانية


def rows(text, least=13):
    """سطران متوازنان: الكسر بعد علامة وقف إن قاربت المنتصف، وإلا قبل حرف ربط."""
    from remotion_build import LINK
    w = text.split(' ')   # المسافة العادية وحدها: اسم العلامة ملصوق فلا ينكسر
    if '\n' in text or len(w) < 2 or len(text) < least:
        return text
    def cost(k):
        a, b = ' '.join(w[:k]), ' '.join(w[k:])
        link = re.sub('[\u064B-\u0652]', '', w[k]).lower() in LINK
        return abs(len(a) - len(b)) - (26 if a[-1] in '،.؟!,?:' else 8 * link)
    k = min(range(1, len(w)), key=cost)
    return ' '.join(w[:k]) + '\n' + ' '.join(w[k:])


def brief(text, most=SAY):
    """آخر جمل المنطوق التي يحملها سطر البطاقة. السطر الذي قُصّ يُعلَن في الجدول."""
    parts, out = re.findall(r'[^.؟?!]+[.؟?!]*', text), ''
    for p in reversed(parts):
        if out and len(p) + len(out) > most:
            break
        out = p + out
    return out.strip().rstrip('.')


def scenes(plan, spec, ident):
    """كل مشهد بمدّته المرئية ومنطوقه بإملاء الشاشة. بطاقة التوقيع بعد آخر كلمة ليست من المشهد."""
    from brand_names import glue, names, plain
    from remotion_build import shown
    known = names()
    cues, end, out = plan['cues'], plan['frames'] / plan['fps'] - plan.get('sign', 0), []
    if [shown(s['caption'], ident) for s in spec['scenes']] != [plain(c) for c in plan['captions']]:
        sys.exit('توقف: الخطة أقدم من السكربت. ابنها من جديد: remotion_build.py VIDEO take plan')
    for i, c in enumerate(cues):
        d = (cues[i + 1]['start'] if i + 1 < len(cues) else end) - c['start']
        heard = {}
        for w in plan['words'][i]:      # أول ورود للكلمة هو الذي يوقّت الرسمة، كما في الفيديو
            heard.setdefault(w['w'], round(max(0, w['s'] - c['start'] - .06), 2))
        out.append({'i': i, 'd': round(d, 2), 'at': round(max(.1, min(d * .9, d - .35)), 2), 'cues': heard,
                    'title': glue(plan['captions'][i], known), 'say': glue(shown(spec['scenes'][i]['line'], ident), known), 'beat': plan['beats'][i]})
    return out


def srt(plan):
    """كتلة لكل جملة على الشاشة: تبقى ما يكفي لقراءتها ولا تركب على التي بعدها."""
    from brand_names import plain
    ph, end, out = plan['phrases'], plan['frames'] / plan['fps'], []
    clock = lambda x: '%02d:%02d:%02d,%03d' % (x // 3600, x // 60 % 60, x % 60, round(x % 1 * 1000) % 1000)
    for i, x in enumerate(ph):
        z = min(max(x['e'], x['s'] + LEAST, x['s'] + len(x['t']) / PACE),
                ph[i + 1]['s'] - GAP if i + 1 < len(ph) else end)
        text = plain(x['t'] if len(x['t']) <= ROW else rows(x['t']))
        out.append(f"{i + 1}\n{clock(x['s'])} --> {clock(z)}\n{text}\n")
    return '\n'.join(out)


def tall(card, out):
    """البوستر 4:5 يُمدّ إلى 9:16 بحافتيه هو: العنوان والشعار يبقيان داخل قصّ الشبكة 3:4."""
    from PIL import Image
    im = Image.open(card).convert('RGB'); w, h = im.size; H = w * 16 // 9; top = (H - h) // 2
    full = Image.new('RGB', (w, H)); full.paste(im, (0, top))
    full.paste(im.crop((0, 2, w, 3)).resize((w, top)), (0, 0))
    full.paste(im.crop((0, h - 3, w, h - 2)).resize((w, H - top - h)), (0, top + h))
    full.save(out)


def sheet(kit, names, out):
    """ورقة مشاهدة: الغلاف وعليه حدّ قصّ الشبكة 3:4، ثم البطاقات بترتيبها."""
    from PIL import Image, ImageDraw
    cw, ch, per = 360, 450, 5
    lines = -(-len(names) // per); H = max(768, lines * (ch + 10)) + 10
    page = Image.new('RGB', (452 + per * (cw + 10), H), '#3c3c3c')
    cover = Image.open(kit / 'cover.png').resize((432, 768)); d = ImageDraw.Draw(cover)
    d.rectangle((0, 96, 431, 671), outline='#ff2d78', width=2); page.paste(cover, (10, 10))
    for k, n in enumerate(names):
        page.paste(Image.open(kit / n).convert('RGB').resize((cw, ch)), (452 + k % per * (cw + 10), 10 + k // per * (ch + 10)))
    page.save(out)


def pairs(items, name):
    out = {}
    for x in items:
        k, _, v = x.partition('=')
        if not v or not (k.isdigit() or k == 'cover'):
            sys.exit(f'توقف: {name} يُكتب N=قيمة، أو cover=قيمة.')
        out[k] = v.replace('\\n', '\n')
    return out


def choices(file, o):
    """اختيارات الحزمة: من edit/kit.json، ثم ما كُتب في الأمر فوقه."""
    saved = json.loads(file.read_text(encoding='utf-8')) if file.is_file() else {}
    odd = set(saved) - {'pick', 'cover', 'title', 'line', 'at', 'youtube'}
    if odd:
        sys.exit(f'توقف: حقل غير معروف في {file.name}: {"، ".join(sorted(odd))}')
    out = {k: {**pairs([f'{a}={b}' for a, b in (saved.get(k) or {}).items()], f'{k} في {file.name}'), **pairs(getattr(o, k), f'--{k}')} for k in ('title', 'line', 'at')}
    return {**out, 'pick': [int(x) for x in o.pick.split(',') if x.strip()] if o.pick else list(saved.get('pick') or []), 'cover': saved.get('cover', 0) if o.cover is None else o.cover}


def send(kit, todo):
    """كل ملف إلى مجلده باسمه، وببصمة تطابق ما على الجهاز."""
    import drive_upload as D
    done = []
    for f, where, name in todo:
        r = D.upload(kit / f, where, name, D.kind(kit / f))
        if not r.get('match'):
            sys.exit(f'توقف: بصمة {name} لم تطابق على Drive.')
        got = r.get('drive') or r['files'][0]
        done.append({'file': f, 'name': got.get('name', name), 'fileId': got['id'], 'sha256': r['localSha256']})
        print(done[-1]['name'], done[-1]['fileId'])
    return done


def upload(project, video, kit, meta):
    """الغلاف والترجمة بجانب الفيلم، والبطاقات في مجلد الصور وحده. كل ملف ببصمته."""
    import drive_upload as D
    from project import parent
    home, token = video[:-3] if video.endswith('-en') else video, D.access_token()
    images = json.loads((ROOT / 'studio-state/drive.json').read_text(encoding='utf-8'))['images']
    film = D.ensure_folder(token, parent(), home)
    deck = meta['cards'] and D.ensure_folder(token, D.ensure_folder(token, images, project), f"carousel-{home}-{meta['lang']}")
    base, reg = f"{project}-{home}", ROOT / 'studio-state/images.json'
    todo = [('cover.png', film, f"{base}-cover-{meta['lang']}-v1.png"), ('captions.srt', film, f"{base}-captions-{meta['lang']}-v1.srt")]
    todo += [(c['file'], deck, f"{base}-carousel-{meta['lang']}-{k:02d}-v1.png") for k, c in enumerate(meta['cards'], 1)]
    done = meta['drive'] = send(kit, todo)
    (kit / 'kit.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    have = json.loads(reg.read_text(encoding='utf-8')) if reg.is_file() else []
    fresh = [{'project': project, 'kind': 'cover' if x['file'] == 'cover.png' else 'carousel', 'topic': home, 'lang': meta['lang'],
              'name': x['name'], 'fileId': x['fileId'], 'sha256': x['sha256'], 'match': True, **({'products': meta['products']} if meta.get('products') else {})}
             for x in done if x['file'].endswith('.png')]
    names = {x['name'] for x in fresh}
    reg.write_text(json.dumps([x for x in have if x['name'] not in names] + fresh, ensure_ascii=False, indent=1), encoding='utf-8')
    return 0


def label(im, shown, text='2:22'):
    """مدة الفيديو كما تضعها يوتيوب فوق الغلاف، للمشاهدة وحدها. ارتفاعها ٢٠ بكسلاً تقريباً (تقدير منّا) مهما كان shown، عرض الغلاف على الشاشة: فالصغير يُغطّى منه أكثر."""
    from PIL import ImageDraw, ImageFont
    im = im.copy(); w, h = im.size; k = w / shown; d = ImageDraw.Draw(im)
    d.rounded_rectangle((w - 40 * k, h - 26 * k, w - 6 * k, h - 6 * k), 4 * k, fill='#0f0f0f')
    d.text((w - 23 * k, h - 16 * k), text, fill='#ffffff', anchor='mm', font=ImageFont.truetype(str(ROOT / 'motion/fonts/IBMPlexSansArabic-Bold.ttf'), 12 * k)); return im


def youtube(o, V):
    """غلاف يوتيوب من خطة النسخة العريضة: PNG كامل، وJPEG خفيف، وورقة تُريه بالمقاس الذي يراه الناس."""
    from PIL import Image
    file, kit = V / 'family-wide-plan.json', V / 'export/kit-wide'
    if not file.is_file():
        sys.exit('توقف: لا نسخة عريضة لهذا الفيلم. ابن خطتها أولاً: remotion_build.py VIDEO take plan --wide')
    raw = file.read_bytes(); plan, stamp = json.loads(raw), hashlib.sha256(raw).hexdigest()
    if o.upload:
        import drive_upload as D
        from project import parent
        meta = json.loads((kit / 'kit.json').read_text(encoding='utf-8')) if (kit / 'kit.json').is_file() else None
        if not meta or meta['plan'] != stamp:
            sys.exit('توقف: لا غلاف مرسوماً من هذه الخطة. ارسمه وشاهده قبل رفعه.')
        home = o.video[:-3] if o.video.endswith('-en') else o.video; film = D.ensure_folder(D.access_token(), parent(), home)
        meta['drive'] = send(kit, [(f, film, f"{o.project}-{home}-youtube-{meta['lang']}-v1.{f[-3:]}") for f in ('youtube.jpg', 'youtube.png')])
        (kit / 'kit.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
        return 0
    ident = json.loads((ROOT / 'studio-state' / o.project / 'family.json').read_text(encoding='utf-8'))
    S = scenes(plan, json.loads((V / 'edit/creative.json').read_text(encoding='utf-8')), ident)
    saved = V / 'edit/kit.json'; mine = (json.loads(saved.read_text(encoding='utf-8')) if saved.is_file() else {}).get('youtube') or {}
    odd = set(mine) - {'scene', 'at', 'title', 'focus'}
    if odd:
        sys.exit(f'توقف: حقل غير معروف في youtube: {"، ".join(sorted(odd))}')
    i = mine.get('scene', 0) if o.cover is None else o.cover
    if not 0 <= i < len(S):
        sys.exit(f'توقف: لا مشهد برقم {i}. المشاهد من 0 إلى {len(S) - 1}.')
    title = ' '.join((pairs(o.title, '--title').get('cover') or mine.get('title') or S[i]['title']).split())
    at = min(float(pairs(o.at, '--at').get('cover') or mine.get('at') or S[i]['at']), S[i]['d'])
    focus = o.focus or ','.join(str(x) for x in mine.get('focus') or [])
    if focus and not re.fullmatch(r'-?[\d.]+,-?[\d.]+,[\d.]+', focus):
        sys.exit('توقف: --focus ثلاثة أرقام: x,y,k')
    if not 3 <= len(title.split()) <= 5:
        sys.exit(f'توقف: «{title}» {len(title.split())} كلمة، وغلاف يوتيوب من ثلاث إلى خمس. اكتبه: --title cover="…" أو youtube.title في edit/kit.json.')
    if o.dry:
        print(f'غلاف يوتيوب · المشهد {i} عند {at} ث · {title}'); return 0
    kit.mkdir(parents=True, exist_ok=True)
    from brand_names import glue
    r = subprocess.run(['node', 'motion/thumb.mjs', str(file), str(kit / 'youtube.png'), str(i), str(at), glue(title), *([focus] if focus else [])], capture_output=True, text=True, cwd=ROOT)
    print(r.stdout.rstrip())
    if r.returncode:
        sys.exit('توقف: ' + (r.stderr[-400:] or 'الغلاف لا يُقرأ صغيراً، فلم يُعتمد.'))
    im = Image.open(kit / 'youtube.png').convert('RGB'); im.save(kit / 'youtube.png', optimize=True)
    for q in (95, 92, 88, 84, 78, 70, 60):
        im.save(kit / 'youtube.jpg', quality=q, subsampling=0, optimize=True, progressive=True)
        if (kit / 'youtube.jpg').stat().st_size < HEAVY:
            break
    page = Image.new('RGB', (1280, 720 + 200), '#ffffff'); page.paste('#0f0f0f', (640, 720, 1280, 920)); page.paste(label(im.resize((1280, 720), Image.LANCZOS), 640), (0, 0))
    for x in (0, 640):      # على صفحة فاتحة ثم داكنة، بعرض ٣٢٠ ثم ١٦٠
        page.paste(label(im.resize((320, 180), Image.LANCZOS), 320), (x + 10, 730)); page.paste(label(im.resize((160, 90), Image.LANCZOS), 160), (x + 350, 730))
    page.save(kit / 'sheet.png')
    size = (kit / 'youtube.jpg').stat().st_size
    (kit / 'kit.json').write_text(json.dumps({'project': o.project, 'video': o.video, 'lang': plan['lang'], 'plan': stamp,
        'youtube': {'scene': i, 'at': at, 'title': title, **({'focus': focus} if focus else {}), 'jpgBytes': size, 'jpgQuality': q}}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'غلاف يوتيوب: {kit} · JPEG {size / 1e6:.2f} م.ب بجودة {q}\n** شاهد sheet.png قبل --upload. **')
    return 0 if size < HEAVY else 1


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('project'); a.add_argument('video'); a.add_argument('--pick', default=''); a.add_argument('--cover', type=int)
    for f in ('--title', '--line', '--at'): a.add_argument(f, action='append', default=[])
    a.add_argument('--dry', action='store_true'); a.add_argument('--upload', action='store_true')
    a.add_argument('--bare', action='store_true', help='الغلاف والترجمة وحدهما: لفيلم سُلّم قبل الحزمة')
    a.add_argument('--wide', action='store_true', help='غلاف يوتيوب 16:9 للنسخة العريضة'); a.add_argument('--focus', default='', help='x,y,k مع --wide')
    o = a.parse_args(argv)
    os.environ['STUDIO_PROJECT'] = o.project
    V = ROOT / '.studio-local/projects' / o.project / 'videos' / o.video; kit = V / 'export/kit'
    if o.wide:
        return youtube(o, V)
    if not (V / 'family-plan.json').is_file():
        sys.exit('توقف: لا خطة لهذا الفيلم. ابنها أولاً: remotion_build.py VIDEO take plan')
    raw = (V / 'family-plan.json').read_bytes(); plan, stamp = json.loads(raw), hashlib.sha256(raw).hexdigest()
    if o.upload:
        meta = json.loads((kit / 'kit.json').read_text(encoding='utf-8')) if (kit / 'kit.json').is_file() else None
        if not meta or meta['plan'] != stamp:
            sys.exit('توقف: لا حزمة مرسومة من هذه الخطة. ارسمها وشاهدها قبل رفعها.')
        return upload(o.project, o.video, kit, meta)
    ident = json.loads((ROOT / 'studio-state' / o.project / 'family.json').read_text(encoding='utf-8'))
    spec = json.loads((V / 'edit/creative.json').read_text(encoding='utf-8'))
    S, mine = scenes(plan, spec, ident), choices(V / 'edit/kit.json', o); T, L, A, front = mine['title'], mine['line'], mine['at'], mine['cover']
    picks = [] if o.bare else mine['pick'] or [s['i'] for s in S]
    bad = [i for i in picks + [front] + [int(k) for d in (T, L, A) for k in d if k != 'cover'] if not 0 <= i < len(S)]
    if bad:
        sys.exit(f'توقف: لا مشهد برقم {bad[0]}. المشاهد من 0 إلى {len(S) - 1}.')
    last = picks[-1] if picks else -1
    for s in S:
        k = str(s['i']); s['head'] = T.get(k, s['title']); s['foot'] = L.get(k) or brief(s['say'])
        s['at'] = min(float(A.get(k, s['at'])), s['d'])
        cut = k not in L and len(brief(s['say'])) < len(s['say'].rstrip('.'))
        print(('▣' if s['i'] in picks else '·'), f"{s['i']:>2}", f"{s['at']:>5}/{s['d']:<5}", s['head'].replace('\n', ' / '), '|', rows(s['foot'], 34).replace('\n', ' / ') + (' (قُصّ أول الكلام)' if cut else '') + (f' (سطر طويل: {most})' if (most := max(map(len, rows(s['foot'], 34).split(chr(10))))) > LONG else ''))
    if o.dry:
        return 0
    if len(picks) > CARDS and not mine['pick']:
        sys.exit(f'{len(S)} مشهداً: اختر حتى {CARDS} بطاقات بـ --pick أو في edit/kit.json، واقرأها متتابعة كحكاية واحدة.')
    kit.mkdir(parents=True, exist_ok=True)
    marks = ident.get('marks') or {}

    def still(s, title, line, app, at):
        own = (marks.get(s['beat'].get('mark')) or {}).get('project', o.project)      # فصل منتج في فيلم المنظومة يلبس هويته
        x = {'project': own, 'kind': 'poster', 'lang': plan['lang'], 'title': rows(title), 'line': rows(line, 34), 'art': s['beat']['art'],
             'tone': s['beat'].get('tone', 'light'), **({'skin': plan['skin']} if plan.get('skin') else {}), 'at': at, 'd': s['d'], 'cues': s['cues'], 'pics': spec.get('familyPics') or {}}
        return x if app else {**x, 'app': ''}      # الشارتان على البطاقة الأخيرة وحدها
    c = S[front]
    jobs = [('cover', still(c, T.get('cover', c['head']), L.get('cover', c['foot']), False, min(float(A.get('cover', c['at'])), c['d'])))]
    jobs += [(f'card-{k:02d}', still(S[i], S[i]['head'], S[i]['foot'], i == last, S[i]['at'])) for k, i in enumerate(picks, 1)]
    for old in kit.glob('card-*'): old.unlink()
    args = []
    for n, x in jobs:
        (kit / f'{n}.json').write_text(json.dumps(x, ensure_ascii=False), encoding='utf-8'); args += [str(kit / f'{n}.json'), str(kit / f'{n}.png')]
    r = subprocess.run(['node', 'motion/still.mjs', *args], capture_output=True, text=True, cwd=ROOT)
    print('\n'.join(x for x in r.stdout.splitlines() if not x.startswith('رُسم')))
    if r.returncode:
        sys.exit('توقف: ' + (r.stderr or r.stdout)[-500:])
    tall(kit / 'cover.png', kit / 'cover.png')
    (kit / 'captions.srt').write_text(srt(plan), encoding='utf-8')
    cards = [{'file': f'card-{k:02d}.png', 'scene': i, 'title': jobs[k][1]['title'], 'line': jobs[k][1]['line']} for k, i in enumerate(picks, 1)]
    sheet(kit, [x['file'] for x in cards], kit / 'sheet.png')
    (kit / 'kit.json').write_text(json.dumps({'project': o.project, 'video': o.video, 'lang': plan['lang'], 'plan': stamp,
        'cover': {'file': 'cover.png', 'scene': front, 'title': jobs[0][1]['title']}, 'cards': cards, 'srt': 'captions.srt',
        **({'products': list(spec['familyPics'])} if spec.get('familyPics') else {})}, ensure_ascii=False, indent=1), encoding='utf-8')
    for f in kit.glob('*.json'):
        if f.name != 'kit.json': f.unlink()
    print(f'الحزمة: {kit}\n** شاهد sheet.png والغلاف قبل --upload. **')
    return 0


if __name__ == '__main__':
    sys.exit(main())
