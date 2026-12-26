#!/usr/bin/env python3
"""التخطيط فوق أداة النشر: تقويم يُقرأ، وحملات، ومواعيد، ونتائج نتعلّم منها.

    python3 publish.py calendar [PROJECT] [--days 45] [--json]    كل المواعيد بالأقرب فواتاً، والتعارض، وما سُلّم
    python3 publish.py PROJECT campaign new FILE.json | show | check [ID] | cancel ID
    python3 publish.py PROJECT account add PLATFORM [--service ID] | show
    python3 publish.py PROJECT when PLATFORM [KIND]               وقت مقترح بسببه وحدوده
    python3 publish.py PROJECT slot add ITEM PLATFORM --at ISO|auto [--lang ar] [--campaign ID --step 1]
    python3 publish.py PROJECT slot show | approve ID --words "كلام المالك" [--checked] | cancel ID [--checked]
    python3 publish.py PROJECT slot published ID --url URL | --words "كلام المالك" [--at ISO]    نزل: برابطه، أو رآه المالك
    python3 publish.py sent FILE.json                             ما أرسلته خدمة النشر: كل منشور إلى مواعيد مشروعه برقمه عندها
    python3 publish.py sent --seen "كلام المالك" [--until ISO] [--project P] [--platform X]    رآه المالك على صفحاته: يصير «منشوراً»
    python3 publish.py PROJECT send ID [--live]                   مغلق: يعدّد كل ما ينقص. وبلا --live يعرض الطلب فقط
    python3 publish.py PROJECT results add FILE.json|FILE.csv | pull SLOT --organic|--paid | show
    python3 publish.py report FILE.csv                            ملف التقرير من لنوميا سوشال: كل حساب إلى مشروعه، ومعه منشوراته
    python3 publish.py PROJECT learn                              وسيط حسابنا، وتجربة واحدة بمتغيّر واحد

البيانات في studio-state/PROJECT/calendar.json. التقويم يقرأ ولا يكتب، والمواعيد لا تُطلق شيئاً وحدها.
قواعد لا تُكسر: معرّف الموعد من المشروع والمنصّة والحساب وبصمة الملف، فالمادة لا تُحجز مرتين. والحساب من
channels.json المؤكّد لهذا المشروع وحده، والمنتج `a-b` ينشر من صفحات مشروعه الأمّ `a`. والإرسال بإذن مكتوب من المالك
في access.json. وما مضى موعده «مُرسَل» لا «منشور» حتى يصل رابطه أو يراه المالك. والغائب من النتائج null لا صفر.
"""
import argparse, collections, contextlib, csv, datetime as dt, fcntl, hashlib, json, math, os, pathlib, re, statistics, sys, zoneinfo

import backup, board, creative, publish, studio as ids, team, theme
from publish import KINDS, LANGS, fold, obj, read_json, seq, txt

STATES = {'planned': 'مخطَّط', 'approved': 'معتمد', 'scheduled': 'مجدوَل', 'published': 'منشور', 'failed': 'تعثّر', 'cancelled': 'ملغى'}
HELD = ('planned', 'approved', 'scheduled', 'published', 'failed')          # الملغى وحده يترك مكانه
TARDY = 3 * 3600                                                          # أبعد تأخّر لطابور الخدمة عن الموعد
COVERED = ('instagram', 'youtube')                                          # تأخذ الغلاف مع الفيلم. بلا غلاف تختار المنصّة لقطة من وسطه
SENT = ('scheduled', 'published')                                           # خرج من عندنا إلى الخدمة: رقمه عندها
METRICS = ('views', 'reach', 'likes', 'comments', 'shares', 'saves', 'watch3s', 'avgWatch', 'clicks', 'conversions')
WINDOWS = {'24h': (18, 36), '72h': (60, 96), '7d': (144, 216), '28d': (600, 744)}     # عمر القراءة بالساعات. ما بينها لا يُقارن
SOURCES = ('api', 'csv', 'screenshot')
EASTERN = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
GAUGES = ('followers', 'posts', 'views', 'likes', 'comments', 'reach')                  # أرقام الحساب كله، لا منشور واحد
SEEN = (*SOURCES, 'page')                                                              # page: صفحة الحساب العامة كما تظهر بلا دخول
# ملف تقرير لنوميا سوشال: اسم المقياس عند المنصّة ومقابله عندنا، للحساب ثم للمنشور. ما سواها يُذكر ولا يُخمَّن. والوقت في الملف بلا منطقة، ونحسبه UTC
NAMED = {'page_follows': 'followers', 'followers_count': 'followers', 'follower_count': 'followers', 'subscriber_count': 'followers', 'media_count': 'posts', 'video_count': 'posts', 'view_count': 'views'}
TOLD = {'views': 'views', 'reach': 'reach', 'likes': 'likes', 'comments': 'comments', 'shares': 'shares', 'saved': 'saves', 'averageViewDuration': 'avgWatch'}
SHOT = {'VIDEO': 'video', 'IMAGE': 'image', 'CAROUSEL_ALBUM': 'carousel'}
POSTED = ['معرّف المنشور', 'معرّف الحساب', 'الحساب', 'الشبكة', 'تاريخ النشر', 'النوع', 'الرسالة', 'الرابط الدائم']
LANDS = {'سوريا': 'SY', 'العراق': 'IQ', 'السعودية': 'SA', 'الكويت': 'KW', 'الإمارات': 'AE', 'الخليج': 'SA KW AE QA BH OM', 'الشام': 'SY LB JO PS'}
LEAST = 5                                                                              # حدّ creative.compare نفسه
MEASURES = {'views': 'المشاهدات', 'liked': 'الإعجابات لكل ألف مشاهدة', 'kept': 'الحفظ والمشاركة لكل ألف مشاهدة'}
FLOOR = 100                                                                            # تحت مئة مشاهدة لا معدّل: إعجابان من عشر مشاهدات ليسا دليلاً
BLANK = ('', '-', '—', 'null', 'none', 'n/a', 'غير متاح')


class Refused(ValueError):
    """رفض بأسبابه كلها، لا بأولها."""
    def __init__(self, *why):
        self.why = [w for w in why if w]
        super().__init__(' '.join(self.why))


def need(ok, why):
    if not ok: raise Refused(why)


# ——— ملف المشروع ———
def home(st, pid):
    """مجلد المشروع بعد التأكّد أن المعرّف سليم ومسجَّل."""
    try: ids.slug(pid)
    except (argparse.ArgumentTypeError, TypeError): raise Refused(f'معرّف مشروع غير سليم: {pid}')
    need(pid in st.projects(), f'لا مشروع بهذا المعرّف: {pid}.')
    return st.state / pid


def load(st, pid):
    try: data = board.read(home(st, pid) / 'calendar.json', None)
    except json.JSONDecodeError as e: raise Refused(f'calendar.json مكسور عند السطر {e.lineno}: أصلحه، ولن أكتب فوقه.')
    if data is None: data = {'version': 1, 'project': pid}
    need(isinstance(data, dict) and data.get('version') == 1 and data.get('project') == pid, f'calendar.json ليس لهذا المشروع أو صيغته غير معروفة: {pid}.')
    for k in ('accounts', 'campaigns', 'slots', 'results', 'growth'):
        need(isinstance(data.setdefault(k, []), list) and all(isinstance(x, dict) for x in data[k]), f'calendar.json: الحقل {k} ليس قائمة سجلات.')
    return data


@contextlib.contextmanager
def editing(st, pid):
    """قراءة ثم كتابة بقفل على مجلد المشروع: أمران معاً لا يحجزان الموعد نفسه. والرفض لا يكتب شيئاً."""
    fd = os.open(home(st, pid), os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        data = load(st, pid)
        yield data
        board.write(st.state / pid / 'calendar.json', data)
    finally: os.close(fd)


def moment(text, what='الموعد'):
    try: return dt.datetime.fromisoformat(board.iso(text))
    except (ValueError, AttributeError, TypeError): raise Refused(f'{what} بصيغة ISO مع المنطقة، مثل 2027-01-05T20:30:00+03:00. وصل: {text}')


def clock(now=None): return now or board.now()


# ——— المادة والحساب ———
def material(st, pid, item, lang):
    """المادة المسلَّمة من هذا المشروع وحده، أو رفض يقول أين هي."""
    asset = st.delivered(pid).get((item, lang))
    if asset: return asset
    if (item, lang) in st.shelved(pid): raise Refused(f'«{item}» في «مؤجل غير صالح» بقرار المالك.')
    owner = next((p for p in st.projects() if p != pid and (item, lang) in st.delivered(p)), None)
    raise Refused(f'«{item}» مادة مشروع آخر ({owner}) لا {pid}.' if owner else f'لا مادة مسلَّمة باسم «{item}» ({LANGS.get(lang, lang)}) في {pid}. الموعد لما سُلّم وحده.')


def stamps(st, pid):
    """{معرّف الملف: بصمته} من الإيصالات وسجلّ الصور."""
    out = {r['fileId']: r['sha256'] for r in st._images if txt(r.get('fileId')) and txt(r.get('sha256'))}
    for f in (st.state / pid / 'receipts').glob('*/*.json'):
        r = obj(read_json(f)[0])
        if txt(r.get('fileId')) and txt(r.get('sha256Checksum')): out[r['fileId']] = r['sha256Checksum']
    return out


def fingerprint(st, pid, asset):
    """بصمة المادة: بصمات ملفاتها بترتيبها. وملف بلا بصمة مقيسة يُعرف بمعرّفه على Drive."""
    known = stamps(st, pid)
    return [known.get(f['fileId'], 'file:' + f['fileId']) for f in asset.get('slides') or [asset]]


def slot_id(pid, platform, account, marks):
    return 's-' + hashlib.sha256('\n'.join([pid, platform, account.lower(), *marks]).encode()).hexdigest()[:16]


def registered(st, pid):
    """{المنصّة: [(المعرّف، حالته)]} من channels.json، وهو المرجع الوحيد لما أكّده المالك. وقد يكون لكل سوق حساب."""
    rows = map(obj, seq(obj(read_json(st.state / pid / 'channels.json')[0]).get('accounts')))
    out = collections.defaultdict(list)
    for a in rows:
        if publish.handle(a): out[txt(a.get('platform')).lower()].append((publish.handle(a), txt(a.get('status'))))
    return dict(out)


def house(st, pid):
    """المشروع صاحب صفحات العائلة: المنتج `a-b` ينشر من صفحات `a` إن كان مشروعاً مسجَّلاً، وما سواه صاحب صفحاته وحده."""
    return next((p for p in sorted(st.projects(), key=len) if pid.startswith(p + '-')), pid)


def account_faults(st, pid, platform, name):
    """لماذا لا يُستعمل هذا الحساب لهذا المشروع. فارغة: مؤكّد له أو لبيته، وليس لمشروع من خارجه."""
    out, same, root = [], lambda x: x.lower() == name.lower(), house(st, pid)
    rows = [r for p in dict.fromkeys((pid, root)) for r in registered(st, p).get(platform, []) if same(r[0])]
    mine, state = next((r for r in rows if r[1] == 'verified'), rows[0] if rows else ('', ''))
    if not name or not same(mine): out.append(f'الحساب {name or "غير مكتوب"} ليس حساب {pid} على {platform} في channels.json.')
    elif state != 'verified': out.append(f'حساب {name} على {platform} حالته «{state}»: يؤكّده المالك أولاً، وتُكتب verified في channels.json.')
    others = [p for p in st.projects() if house(st, p) != root and name and any(same(r[0]) for r in registered(st, p).get(platform, []))]
    if others: out.append(f'حساب {name} مسجَّل أيضاً لمشروع آخر: {"، ".join(others)}. يُحسم صاحبه قبل أي موعد.')
    return out


def add_account(st, pid, platform, service='', name=''):
    need(platform in st.limits, f'منصّة غير معروفة: {platform}. المعروف: {"، ".join(st.limits)}.')
    ours = [r[0] for r in registered(st, pid).get(platform) or registered(st, house(st, pid)).get(platform, [])]
    need(name or len(ours) < 2, f'للمشروع أكثر من حساب على {platform}: {"، ".join(ours)}. سمّه بـ --handle.')
    name = name.lstrip('@') or (ours[0] if ours else '')
    faults = account_faults(st, pid, platform, name)
    if faults: raise Refused(*faults)
    with editing(st, pid) as data:
        row = {'platform': platform, 'handle': name, 'verified': True, 'service': board.clean(service, 60)}
        data['accounts'] = [a for a in data['accounts'] if a.get('platform') != platform] + [row]
    return row


# ——— قراءة نافذة من نصّ الخطة ———
_MONTHS = {n: i for i, names in enumerate((
    'يناير|كانون الثاني', 'فبراير|شباط', 'مارس|اذار', 'ابريل|نيسان', 'مايو|ايار', 'يونيو|حزيران', 'يوليو|تموز', 'اغسطس|اب',
    'سبتمبر|ايلول', 'اكتوبر|تشرين الاول', 'نوفمبر|تشرين الثاني', 'ديسمبر|كانون الاول'), 1) for n in names.split('|')}
_M = '(' + '|'.join(sorted(_MONTHS, key=len, reverse=True)) + r')(?![\w])'
_Y = r'(?:\s+(20\d\d))?'
_CUE = re.compile(r'(?<!\w)[وف]?(?:[يتن]نشر|[يتن]جدول|موعد(?:ه|ها)|موسم(?:ه|ها)|(?:افضل|انسب) وقت)')
_SEASONS = re.compile(r'(?:خطه|احتياط) (?:خطه )?(?:ال)?(?:مواسم|موسم)')
_ISO = re.compile(r'(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)')
_ROUGH = re.compile(r'متوقع|تقريبا|محسوب|حساب مني|حسابنا|يختلف|(?<!\w)نحو|لم (?:تفتح|يعلن)')


def _on(day, month, year, today):
    """تاريخ بيوم وشهر، وسنته المكتوبة أو الأقرب التي لم يمضِ عليها شهران."""
    try:
        if year: return dt.date(int(year), month, int(day))
        d = dt.date(today.year, month, int(day))
        return d if d >= today - dt.timedelta(60) else dt.date(today.year + 1, month, int(day))
    except ValueError: return None


def spans(text, today):
    """كل (من، إلى) في نصّ: ISO أولاً ثم يوم وشهر بالعربية، بأسماء الشام والخليج."""
    t = fold(text)
    got = [dt.date(*map(int, m)) for m in _ISO.findall(t) if 1 <= int(m[1]) <= 12 and 1 <= int(m[2]) <= 28 or _valid(m)]
    if got: return got[0], (got[1] if len(got) > 1 and re.search(r'\d\s*(?:الي|و|-)\s*20', t) else got[0])
    if m := re.search(rf'(\d{{1,2}})(?:\s+{_M})?{_Y}\s*(?:الي|حتي|لين|و|-)\s*(\d{{1,2}})\s+{_M}{_Y}', t):
        b = _on(m[4], _MONTHS[m[5]], m[6], today)
        a = _on(m[1], _MONTHS[m[2] or m[5]], m[3] or (m[6] if not m[2] or _MONTHS[m[2]] <= _MONTHS[m[5]] else None), today)
        if a and b and a > b and not m[3]: a = _on(m[1], a.month, b.year - (a.month > b.month), today)      # نافذة تعبر رأس السنة
        if a and b: return a, b
    if m := re.search(rf'(\d{{1,2}})\s+{_M}{_Y}', t):
        d = _on(m[1], _MONTHS[m[2]], m[3], today)
        if d: return d, d
    return None


def _valid(m):
    try: return bool(dt.date(*map(int, m)))
    except ValueError: return False


def window(text, today, ramadan=None):
    """نافذة نشر من جملة فيها كلمة نشر أو موسم. (من، إلى) وأحدهما قد يكون None. وبلا كلمة لا يُخمَّن شيء."""
    for part in re.split(r'[.؛\n]', fold(text)):
        if not (cue := _CUE.search(part)) or re.search(r'(?<!\w)[وف]?(?:لا|ما|لم|لن)\s+$', part[:cue.start()]): continue      # «لا يُنشر قبل كذا» ليست نافذة
        said = part[cue.start():]
        got = spans(said, today)
        if got:
            a, b = got
            if a == b and re.search(rf'(?<!\w)من\s+(?:يوم\s+)?{a.day}\s', said): return a, None
            if m := re.search(r'(?:اخر يوم|واخرها)\s+(\d{1,2})', said): b = _on(m[1], b.month, b.year, today) or b
            return a, b
        if m := re.search(rf'قبل (?:اخر|نهايه)\s+{_M}', said):
            first = _on(1, _MONTHS[m[1]], None, today)
            return None, (first.replace(day=28) + dt.timedelta(4)).replace(day=1) - dt.timedelta(1)
        if m := re.search(rf'(?:(لين|حتي|الي)\s+)?(?:(من)\s+)?(?:نص|منتصف)\s+{_M}', said):
            mid = _on(15, _MONTHS[m[3]], None, today)
            return (None, mid) if m[1] else (mid, None) if m[2] else (mid - dt.timedelta(4), mid + dt.timedelta(5))
        if re.search(r'قبل رمضان', said) and ramadan: return ramadan
    return None


# ——— الأعمال والمواعيد من ملفاتها ———
def _date(text):
    try: return dt.date.fromisoformat(text) if text else None
    except (TypeError, ValueError): return None


def ramadan_window(seasons):
    for d in map(obj, seq(seasons.get('dates'))):
        if 'رمضان' in txt(d.get('moment')) and 'بدايه' in fold(d.get('moment')): return _date(d.get('publishFrom')), _date(d.get('publishLast'))


def works(st, today, trouble):
    """كل عمل مكتوب في الخطط، بنافذته إن وُجدت: (المشروع، المعرّف، السطر، المكان، من، إلى، القالب، الترتيب، التسجيل، ما يوقفه، ما يبعد عنه)."""
    plans, out = st.state / 'studio-overview' / 'plans', []
    row = lambda **k: out.append({**dict.fromkeys(('project', 'id', 'line', 'where', 'from', 'last', 'template', 'seq', 'rec', 'made', 'hold', 'apart', 'kind', 'film', 'season')), 'film': False, **k})
    ramadan, same = None, {}                                          # same: عمل في خطة المواسم حُسم أنه هو نفسه عمل في خطة أخرى (sameAs)، فيُعدّ مرة واحدة بنافذة المواسم
    for f in sorted(plans.glob('seasons-*.json')):
        data, why = read_json(f)
        if why: trouble.append(f'{f.name}: {why}')
        data = obj(data)
        ramadan = ramadan or ramadan_window(data)
        for part in ('chosen', 'reserve'):
            for x in map(obj, seq(data.get(part))):
                if txt(x.get('sameAs')):
                    same[txt(x.get('project')), txt(x['sameAs'])] = _date(x.get('publishFrom')), _date(x.get('publishLast'))
                    continue
                row(project=txt(x.get('project')), id=txt(x.get('id')), line=txt(x.get('hook')), where=f.stem + (' · احتياط' if part == 'reserve' else ''),
                    **{'from': _date(x.get('publishFrom')), 'last': _date(x.get('publishLast'))}, kind='video', film=True,
                    hold='إطلاق الخدمة' if x.get('stage') == 'waiting-for-launch' else None)
    for f in sorted((plans / 'data').glob('*.json')):
        data, why = read_json(f)
        if why:
            trouble.append(f'{f.name}: {why}')
            continue
        rows = [(x, None) for x in (seq(data) or seq(obj(data).get('items')))] + [(x, 'video') for x in seq(obj(data).get('videos'))]
        for n, (x, kind) in enumerate(rows, 1):
            x = obj(x)
            if txt(x.get('template')) == '-' or txt(x.get('decision')) in ('ندمجها', 'نتركها'): continue      # حُسم في الخطة ألّا يُنتج وحده
            film = bool(kind or 'hook' in x)
            own = _date(x.get('publishFrom')), _date(x.get('publishLast'))
            if not any(own):
                own = next((w for k in ('publish', 'check', 'fix', 'why', 'note', 'review') if (w := window(x.get(k), today, ramadan))), (None, None))
            key = txt(x.get('id')) or (f"{x['key']}/{x['folder']}" if x.get('key') and x.get('folder') else f"{f.stem}/v{x.get('n') or n}")
            link = same.get((txt(x.get('project')), key))
            if link and not any(own): own = link
            row(project=txt(x.get('project')), id=key, line=txt(x.get('hook')) or ' '.join(filter(None, (txt(x.get('line1')), txt(x.get('line2'))))),
                where=f'plans/data/{f.name}' + (' · فيديو' if film else ''), **{'from': own[0], 'last': own[1]}, template=txt(x.get('template')) or None,
                seq=int(str(x['seq'])) if str(x.get('seq', '')).isdecimal() else None, rec=txt(x.get('rec')).split()[0] if txt(x.get('rec')).strip() else None,
                made=txt(x.get('made')) or None, hold=txt(x.get('hold')) or None, apart=[a for a in seq(x.get('apart')) if txt(a)], kind='video' if film else txt(x.get('format')), film=film,
                season=not link and any(_SEASONS.search(fold(x.get(k))) for k in ('check', 'fix')))
    return out


def moments(st, today, trouble):
    """المناسبات والرصد. المناسبة نفسها من ملفين أو لمشروعين سطر واحد."""
    out, undated = {}, 0
    def put(what, title, a, b, where, projects=(), rough=False, state=None):
        words = set(publish.words(title))
        same = next((r for r in out.values() if r['type'] == what and r['from'] == a and r['last'] == b and overlap(words, r['words']) >= .5), None)
        row = same or out.setdefault(len(out), dict(type=what, title=title, line='', **{'from': a, 'last': b}, where=where, projects=[], rough=rough, words=words, state=state))
        row['projects'] += [p for p in projects if p not in row['projects']]
    for f in sorted((st.state / 'studio-overview' / 'plans').glob('seasons-*.json')):
        for d in map(obj, seq(obj(read_json(f)[0]).get('dates'))):
            day = _date(d.get('date'))
            if day: put('moment', txt(d.get('moment')), day, day, f.stem, rough=not txt(d.get('status')).startswith(('مؤك', 'رسمي', 'من التقويم')))
            else: undated += 1
    days = sorted((st.state / 'studio-overview' / 'trends').glob('*.json'), reverse=True)
    for f in days[:7]:
        data, why = read_json(f)
        if why: trouble.append(f'{f.name}: {why}')
        for m in map(obj, seq(obj(data).get('trends'))):
            for d in map(obj, seq(m.get('dates'))):
                got = spans(d.get('date'), today)
                if got: put('moment', txt(d.get('name')), *got, 'رصد ' + f.stem, seq(m.get('projects')), bool(_ROUGH.search(fold(d.get('date')))))
                else: undated += 1
            for s in map(obj, seq(m.get('signals'))):
                until = _date(s.get('recheck'))
                if until: put('signal', txt(s.get('title')), None, until, 'رصد ' + f.stem, seq(m.get('projects')), state='made' if fold(s.get('idea')).startswith('(نفذ') else None)
    return list(out.values()), undated


def overlap(a, b): return len(a & b) / min(len(a), len(b)) if a and b else 0


def alike_lines(a, b):
    """سطران لعمل واحد: ثلاث كلمات مشتركة على الأقل وأربعة أخماس الاثنين."""
    x, y = set(publish.words(a)), set(publish.words(b))
    return x == y and len(x) > 1 or len(x & y) >= 3 and len(x & y) >= .8 * max(len(x), len(y))


def done(st, pid, work):
    """(الحال، الاسم): ما تقوله الإيصالات وسجلّ الصور عن هذا العمل. والمؤرشف لا يُحسب مسلَّماً."""
    if pid not in st.projects(): return None, ''
    live, old = st.delivered(pid), {i for i, _ in st.shelved(pid)}
    names = {i for i, _ in live}
    if made := txt(work.get('made')):                                  # كُتب في الخطة أيّ مادة نفّذتها: لا يُترك للشبه بين العنوانين، فالعنوان قد يُحسَّن وقت التنفيذ
        if hit := next((n for n in sorted(names) if n == made or n.startswith(made + '-')), None): return 'delivered', hit
    rec = publish.base_item(work['rec'])[0] if work.get('rec') else ''
    if rec:
        for n in (rec + '-new', rec):
            if n in names: return 'delivered', n
    said = sorted(i for i, lines in _titles(st, pid).items() if any(alike_lines(work['line'], t) for t in lines))
    if hit := next((i for i in said if i in names), None): return 'delivered', hit
    hit = rec if rec in old else next((i for i in said if i in old), None)
    return ('old', hit) if hit else (None, '')


def _titles(st, pid):
    """{المادة: أسطرها المعروفة}: عنوان سجلّ الصور، وغلاف الحزمة، وأول مشهد في الفيلم."""
    memo = st.__dict__.setdefault('_planner_titles', {})
    if pid not in memo:
        out = memo[pid] = collections.defaultdict(list)
        by_name = {txt(r.get('name')): txt(r.get('title')) for r in st._images if r.get('project') == pid}
        for (item, _), a in [*st.collect(pid, True).items(), *st.delivered(pid).items()]:
            out[item] += [t for t in (by_name.get(a['name']), *(txt(s.get('line')) for s in st.plan(pid, a)[:1])) if t]
        for stem, pack, _ in st.packs(pid):
            if t := txt(obj(pack.get('cover')).get('title')): out[publish.split(stem)[0]].append(t)
    return memo[pid]


def template_of(st, pid, item):
    """قالب المادة من سجلّ الثيمات themes.json، أو None: لا يُخمَّن."""
    rows, topic = seq(read_json(st.state / pid / 'themes.json')[0]), theme.topic({}, item, pid)
    return next((txt(r.get('theme')) for r in reversed(rows) if isinstance(r, dict) and txt(r.get('item')) in (item, topic) and txt(r.get('theme'))), None)


def same_work(pid, a, b): return theme.topic({}, a, pid) == theme.topic({}, b, pid)


def local(st, pid, at):
    """الوقت بمنطقة سوق المشروع: منه اليوم والساعة معاً، فلا يفترقان."""
    zone = zone_of(st, pid)[0]
    return moment(at).astimezone(zoneinfo.ZoneInfo(zone) if zone else board.TZ)


def local_day(st, pid, at): return local(st, pid, at).date()


# ——— التقويم والتعارض ———
def clashes(st, pids, plan, books):
    """[(النوع، المشروع، الشرح)]. المرتَّب في الخطة أنه مدموج أو متروك لا يُعدّ تكراراً."""
    out, live, group = [], [w for w in plan if w['line']], {}
    root = lambda i: i if group.get(i, i) == i else root(group[i])
    twin, close = set(), set()                                       # twin: سطر الخطة وتفصيل فيلمه من التسجيل نفسه، وهو عمل واحد لا تكرار
    for i, a in enumerate(live):
        for j in range(i + 1, len(live)):
            b = live[j]
            if not {a['project'], b['project']} & pids: continue
            if a['project'] != b['project']:
                if alike_lines(a['line'], b['line']): out.append(('منسوخ', a['project'], f"السطر نفسه لمشروعين: {a['id']} ({a['project']}) و{b['id']} ({b['project']}): «{publish.excerpt(a['line'], 60)}»"))
            elif a['film'] != b['film'] and (a['rec'] and a['rec'] == b['rec'] or alike_lines(a['line'], b['line'])): twin.add((i, j))      # الفكرة نفسها فيلماً وصورة: خطوتان من حملة
            elif alike_lines(a['line'], b['line']): close.add((i, j))
    for i, j in twin | close: group[root(i)] = root(j)
    packs_ = collections.defaultdict(list)
    for i, w in enumerate(live): packs_[root(i)].append(i)
    for rows in packs_.values():
        if any(i in rows for i, _ in close):
            out.append(('مكرّر', live[rows[0]]['project'], 'العمل نفسه في أكثر من مكان: ' + '، '.join(f"{live[i]['id']} ({live[i]['where']})" for i in rows) + f": «{publish.excerpt(live[rows[0]]['line'], 60)}»"))
    for w in plan:
        if w['season'] and w['project'] in pids: out.append(('مكرّر', w['project'], f"{w['id']} مكتوب في خطته أنه من خطة المواسم أيضاً: يُربط بصاحبه هناك ({'، '.join(x['id'] for x in plan if x['where'].startswith('seasons') and x['project'] == w['project']) or 'لا يظهر'})"))
    recs = collections.defaultdict(list)
    for w in plan:
        if w['rec'] and w['project'] in pids and (w['film'] or w['kind'] in ('video', 'فيديو')): recs[w['project'], publish.base_item(w['rec'])[0], w['film']].append(w['id'])
    out += [('تسجيل', p, f'التسجيل {rec} مطلوب لعملين من النوع نفسه: {"، ".join(who)}') for (p, rec, _), who in sorted(recs.items()) if len(who) > 1]
    lanes = collections.defaultdict(list)
    for w in plan:
        if w['seq'] is not None and w['template'] and w['project'] in pids: lanes[w['project'], w['where']].append(w)
    for (p, _), rows in sorted(lanes.items()):
        rows.sort(key=lambda w: w['seq'])
        for a, b in zip(rows, rows[1:]):
            if a['template'] == b['template']: out.append(('قالب', p, f"القالب «{a['template']}» في عملين متتاليين: {a['id']} (ترتيبه {a['seq']}) ثم {b['id']} (ترتيبه {b['seq']})"))
    for p in sorted(pids & set(books)):
        data = books[p]
        held = sorted((s for s in data['slots'] if s.get('state') in HELD), key=lambda s: moment(s['at']))
        days, free = collections.defaultdict(list), {(s['platform'], s['item']) for s in held if s['state'] in ('planned', 'approved')}      # ما أُرسل أو تعثّر لا يُبدَّل هنا، فلا يُنبَّه إلى اثنين منه
        ahead = {i for _, i in free}
        for s in held: days[s['platform'], local_day(st, p, s['at'])].append(s['item'])
        for (platform, day), items in days.items():
            if any((platform, i) in free for i in items) and len({theme.topic({}, i, p) for i in items}) > 1: out.append(('يوم', p, f'عملان في اليوم والمنصّة نفسيهما: {day} على {platform}: {"، ".join(items)}'))
        line = list(dict.fromkeys((s['item'], template_of(st, p, s['item'])) for s in held)) if ahead else []
        for (a, x), (b, y) in zip(line, line[1:]):
            if x and x == y and ahead & {a, b} and not same_work(p, a, b): out.append(('قالب', p, f'القالب «{x}» في موعدين متتاليين: {a} ثم {b}'))
        used = collections.defaultdict(list)
        for c in data['campaigns']:
            if c.get('status') != 'cancelled':
                for s in seq(c.get('steps')): used[txt(obj(s).get('item'))].append(txt(c.get('id')))
        out += [('حملة', p, f'العمل {i} في أكثر من مكان: {"، ".join(who)}') for i, who in used.items() if i and len(who) > 1]
    return out


def calendar(st=None, pid=None, now=None):
    """للقراءة: كل المواعيد من ملفاتها بالأقرب فواتاً. {today, rows, late, clashes, works, undated, apart, trouble}. اللوحة تقرأ منها."""
    st = st or publish.Studio()
    today, trouble, books = clock(now).date(), [], {}
    if pid: home(st, pid)
    pids = {pid} if pid else set(st.projects())
    for p in sorted(pids):
        try: books[p] = load(st, p)
        except ValueError as e: trouble.append(f'{p}: {e}')
    plan, rows = works(st, today, trouble), []
    stray = {w['project'] for w in plan} - set(st.projects())
    if stray: trouble.append('أعمال بمشروع غير مسجَّل: ' + '، '.join(sorted(stray)))
    mine = [w for w in plan if w['project'] in pids]
    for w in mine:
        if not (w['from'] or w['last']): continue
        state, name = done(st, w['project'], w)
        rows.append({**{k: w[k] for k in ('from', 'last', 'where', 'hold', 'kind', 'id')}, 'type': 'work', 'title': w['line'], 'projects': [w['project']], 'state': state, 'file': name, 'rough': False})
    marks, undated = moments(st, today, trouble)
    rows += [{k: v for k, v in m.items() if k not in ('words', 'line')} for m in marks if not pid or not m['projects'] or pid in m['projects']]
    lined = collections.defaultdict(collections.Counter)                                 # {اليوم: {المشروع: كم منشوراً مجدولاً}}
    for p, data in books.items():
        for s in data['slots']:
            if s.get('state') == 'scheduled': lined[local_day(st, p, s['at'])][p] += 1
            elif s.get('state') in ('planned', 'approved', 'failed'):
                day = local_day(st, p, s['at'])
                rows.append({'type': 'slot', 'title': f"{s['item']} · {s['platform']} · {local(st, p, s['at']):%H:%M}", 'from': day, 'last': day, 'where': 'calendar.json', 'projects': [p], 'state': s['state'], 'id': s['id'], 'rough': False})
        for c in data['campaigns']:
            if c.get('status') in ('planned', 'running'):
                rows.append({'type': 'campaign', 'title': txt(c.get('title')), 'from': _date(c.get('from')), 'last': _date(c.get('to')), 'where': 'calendar.json', 'projects': [p], 'state': c['status'], 'id': c['id'], 'rough': False})
    rows += [{'type': 'slot', 'title': f'منشورات مجدولة: {sum(n.values())}', 'from': day, 'last': day, 'where': 'calendar.json', 'projects': sorted(n), 'state': 'scheduled', 'id': '', 'rough': False, 'of': dict(n.most_common())} for day, n in lined.items()]
    rows.sort(key=lambda r: (r['last'] or dt.date.max, r['from'] or dt.date.max, r['type'] != 'work', r['projects']))
    stuck = lambda r: r['type'] == 'slot' and r['state'] in ('failed', 'approved')      # تعثّر أو اعتُمد ولم يُرسل: يبقى ظاهراً حتى يُحسم
    gone = [r for r in rows if r['last'] and r['last'] < today and not stuck(r)]
    return dict(today=today, rows=[r for r in rows if r not in gone], late=gone, clashes=clashes(st, pids, plan, books), trouble=trouble,
                works=dict(all=len(mine), dated=sum(1 for w in mine if w['from'] or w['last']), hold=sum(1 for w in mine if w['hold'])), undated=undated,
                apart=sorted({tuple(sorted((w['id'], a))) for w in mine for a in w['apart'] or ()}))


TYPES = {'work': 'عمل', 'moment': 'مناسبة', 'signal': 'رصد يُعاد', 'slot': 'موعد', 'campaign': 'حملة'}


def show_calendar(got, days, out=print):
    today, name = got['today'], lambda d: f'{d:%m-%d}' if d else '…'
    out(f"تقويم {today} · الأقرب فواتاً أولاً")
    shown = [r for r in got['rows'] if (r['last'] or r['from']) - today <= dt.timedelta(days)]
    for r in shown:
        left = (r['last'] - today).days if r['last'] else None
        state = status_line(r)
        out(' · '.join(filter(None, ('بلا آخر يوم' if left is None else f'فات قبل {-left} يوم ويحتاج حسماً' if left < 0 else f'باقي {left} يوم', f"{name(r['from'])}←{name(r['last'])}" if r['from'] != r['last'] else name(r['last']), TYPES[r['type']],
                                     '، '.join(r['projects']), r.get('id') if r['type'] == 'work' else '', publish.excerpt(r['title'], 70), 'تقريبي' if r['rough'] else '', state,
                                     f"ينتظر: {publish.excerpt(r['hold'], 60)}" if r.get('hold') else ''))))
    w = got['works']
    out(f"\nظهر {len(shown)} من {len(got['rows'])} خلال {days} يوماً، وفات {len(got['late'])}. الأعمال {w['all']}، منها {w['dated']} بنافذة مكتوبة، و{w['hold']} ينتظر شيئاً. ومناسبات بلا يوم محدّد: {got['undated']}.")
    out(f"التعارض: {len(got['clashes'])}")
    for kind, p, why in got['clashes']: out(f'  [{kind}] {p}: {why}')
    if got['apart']: out(f"أعمال كُتب أنها تتباعد ({len(got['apart'])} زوجاً): " + '، '.join(f'{a}/{b}' for a, b in got['apart']))
    for t in got['trouble']: out('  تعذّرت قراءته: ' + t)


def status_line(r):
    """حال السطر كما يُقرأ: سُلّم باسمه، أو تسجيله وحده موجود، أو حال الموعد."""
    return {'delivered': f"سُلّم: {r.get('file')}", 'old': f"تسجيله موجود ({r.get('file')})، ولم يُسلَّم بالشكل الجديد", 'made': 'مكتوب في الرصد أنه نُفّذ'}.get(r.get('state')) or STATES.get(r.get('state')) or ('لم يُسلَّم' if r['type'] == 'work' else '')


def spoken(st, pid, text, plan=()):
    """السطر كما يقرؤه المالك: المعرّف يصير عنوانه، والمنصّة اسمها بالعربية، والعدد بأرقامها. وما لا عنوان له يبقى كما هو."""
    arabic = lambda lines: next((s if '«' in s else f'«{s}»' for s in (publish.excerpt(t, 40) for t in lines) if re.search('[ء-ي]', s)), '')
    names = {p: txt(v.get('name')) for p, v in st.limits.items()} | {p: st.context(p).name for p in st.projects()} | {i: arabic(lines) for i, lines in _titles(st, pid).items()}
    names |= {w['id']: arabic([w['line']]) for w in sorted(plan, key=lambda w: w['project'] == pid)}      # رقم العمل في خطته، ولصاحب السطر الكلمة الأخيرة
    text = re.sub(r'[A-Za-z][\w./-]*', lambda m: names.get(m[0]) or m[0], text)
    return re.sub(r'(?<![\w-])\d+(?![\w-])', lambda m: m[0].translate(EASTERN), text)


def board_data(pids=None, st=None, now=None):
    """للوحة: {items, campaigns, clashes}. ما يُعاد رصده يبقى في قسم الترندات، و«يفوت قريباً» عمل لم يُسلَّم وبقي له أسبوعان."""
    st = st or publish.Studio(board.state().parent)
    got, day = calendar(st, now=now), lambda d: d.isoformat() if d else ''
    plan = works(st, got['today'], [])
    keep = set(pids if pids is not None else st.projects())
    mine = lambda r: not r['projects'] or keep & set(r['projects'])
    kind = lambda r: {'moment': 'trend' if r['where'].startswith('رصد') else 'season', 'work': 'film' if r.get('kind') == 'video' else 'work'}.get(r['type'], r['type'])
    items = [dict(title=spoken(st, r['projects'][0], r['title']) if r['type'] == 'slot' and r['id'] else r['title'], project='' if len(r.get('of') or ()) > 1 else next((p for p in r['projects'] if p in keep), ''), kind=kind(r), **({'of': {p: n for p, n in r['of'].items() if p in keep}} if r.get('of') else {}), start=day(r['from']), end=day(r['last']), state=txt(r.get('state')), item=txt(r.get('file')) or txt(r.get('id')),
                  why='، '.join(filter(None, (status_line(r), f"ينتظر: {r['hold']}" if r.get('hold') else '', 'تاريخ تقريبي' if r['rough'] else ''))),
                  late=bool(r['type'] == 'slot' and r['last'] and r['last'] < got['today'] or r['type'] == 'work' and r['last'] and r.get('state') != 'delivered' and r['last'] - got['today'] <= dt.timedelta(14)))
             for r in got['rows'] if r['type'] not in ('signal', 'campaign') and mine(r)]
    camps = [dict(id=c['id'], title=c['title'], project=p, message=c['message'], goal=txt(c.get('goal')), start=c['from'], end=c['to'], status=c['status'], steps=[{**s, 'title': s['item']} for s in c['steps']])
             for p in sorted(keep & set(st.projects())) for c in _campaigns(st, p) if c.get('status') != 'cancelled']
    return dict(items=items, campaigns=camps, clashes=[f'{st.context(p).name}: {spoken(st, p, why, plan)}' for _, p, why in got['clashes'] if p in keep], trouble=got['trouble'])


def _campaigns(st, pid):
    try: return load(st, pid)['campaigns']
    except ValueError: return []                                      # وسببه في trouble


# ——— الحملات ———
def campaign_faults(st, pid, data, c):
    """كل ما ينقص الحملة. فارغة: سليمة."""
    out, steps = [], [obj(s) for s in seq(c.get('steps'))]
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,40}', txt(c.get('id'))): out.append('المعرّف id: حروف لاتينية صغيرة وأرقام وشرطة.')
    for k, label in (('title', 'العنوان'), ('message', 'الرسالة'), ('goal', 'الهدف')):
        if not txt(c.get(k)).strip(): out.append(f'{label} ({k}) فارغ.')
    said = txt(c.get('message')).strip()
    if '\n' in said or len([p for p in re.split(r'[.!؟?؛]+(?:\s|$)', said) if p.strip()]) > 1: out.append('للحملة رسالة واحدة: جملة واحدة لا أكثر.')
    if not (a := _date(c.get('from'))) or not (b := _date(c.get('to'))) or a > b: out.append('المدّة from وto بصيغة 2027-01-05، والبداية قبل النهاية.')
    if len(steps) < 4: out.append(f'الخطوات {len(steps)}، والأقل أربع.')
    kinds = {s.get('kind') for s in steps if s.get('kind') in KINDS}
    if bad := [str(s.get('kind')) for s in steps if s.get('kind') not in KINDS]: out.append(f'نوع غير معروف: {"، ".join(bad)}. المسموح: {"، ".join(KINDS)}.')
    if len(kinds) < 4: out.append(f'تنقص أنواع: {"، ".join(KINDS[k] for k in KINDS if k not in kinds)}. الحملة صورة وستوري وكاروسيل وفيديو على الأقل.')
    if [s.get('n') for s in steps] != list(range(1, len(steps) + 1)): out.append('ترقيم الخطوات n من ١ بالترتيب.')
    items, plan = [txt(s.get('item')) for s in steps], {w['id'] for w in works(st, board.now().date(), []) if w['project'] == pid}
    live = {i: a['kind'] for (i, _), a in st.delivered(pid).items()}
    for s, i in zip(steps, items):
        if not i: out.append(f"الخطوة {s.get('n')} بلا عمل item.")
        elif i in live and s.get('kind') != live[i]: out.append(f'«{i}» نوعه {KINDS[live[i]]}، والمكتوب {KINDS.get(s.get("kind"), s.get("kind"))}.')
        elif i not in live and i not in plan: out.append(f'«{i}» ليس مادة مسلَّمة ولا عملاً في خطة {pid}.')
        if not txt(s.get('role')).strip(): out.append(f"الخطوة {s.get('n')} بلا دور role: ماذا تضيف إلى الرسالة؟")
    out += [f'«{i}» مكرّر داخل الحملة.' for i, n in collections.Counter(filter(None, items)).items() if n > 1]
    for other in data['campaigns']:
        if other.get('id') != c.get('id') and other.get('status') != 'cancelled':
            out += [f"«{i}» في حملة أخرى: {other['id']}." for i in sorted(set(items) & {txt(obj(s).get('item')) for s in seq(other.get('steps'))} - {''})]
    return out


def new_campaign(st, pid, c):
    need(isinstance(c, dict), 'ملف الحملة كائن JSON واحد.')
    row = {k: board.clean(c.get(k), 300) for k in ('id', 'title', 'goal', 'from', 'to')}
    row['message'] = txt(c.get('message')).strip()
    board.clean(row['message'], 300)
    row['steps'] = [{'n': s.get('n', i), 'item': board.clean(s.get('item'), 80), 'kind': s.get('kind'), 'role': board.clean(s.get('role'), 200)} for i, s in enumerate(map(obj, seq(c.get('steps'))), 1)]
    row['status'] = 'planned'
    with editing(st, pid) as data:
        need(all(x.get('id') != row['id'] for x in data['campaigns']), f'حملة بهذا المعرّف موجودة: {row["id"]}.')
        faults = campaign_faults(st, pid, data, row)
        if faults: raise Refused(*faults)
        data['campaigns'].append(row)
    return row


def cancel_campaign(st, pid, cid):
    with editing(st, pid) as data:
        row = next((c for c in data['campaigns'] if c.get('id') == cid), None)
        need(row, f'لا حملة بهذا المعرّف: {cid}.')
        busy = [s['id'] for s in data['slots'] if s.get('campaign') == cid and s.get('state') in ('planned', 'approved', 'scheduled', 'failed')]
        need(not busy, f'للحملة مواعيد قائمة تُلغى أولاً: {"، ".join(busy)}.')
        row['status'] = 'cancelled'
    return row


# ——— الوقت المقترح ———
_ZONES = (('سوريا|الشام|دمشق', 'Asia/Damascus', 'سوريا'), ('العراق|بغداد', 'Asia/Baghdad', 'العراق'), ('الامارات|دبي', 'Asia/Dubai', 'الإمارات'), ('الكويت', 'Asia/Kuwait', 'الكويت'),
          ('قطر', 'Asia/Qatar', 'قطر'), ('البحرين', 'Asia/Bahrain', 'البحرين'), ('الاردن', 'Asia/Amman', 'الأردن'), ('لبنان', 'Asia/Beirut', 'لبنان'), ('مصر', 'Africa/Cairo', 'مصر'), ('السعوديه|الخليج', 'Asia/Riyadh', 'السعودية والخليج'))
START_HOUR = (20, 30)
BANDS = {'صباح': (5, 11), 'ظهر': (11, 15), 'عصر': (15, 19), 'مساء': (19, 24)}


def zone_of(st, pid):
    """(المنطقة الزمنية، من أين عُرفت) من بيانات المشروع، أو (None، السبب)."""
    for f in (st.state / pid / 'family.json', st.local / 'projects' / pid / 'brand.json'):
        name = txt(obj(read_json(f)[0]).get('timezone'))
        if name:
            try: return zoneinfo.ZoneInfo(name).key, f'timezone في {f.name}'
            except (zoneinfo.ZoneInfoNotFoundError, ValueError): return None, f'منطقة زمنية غير معروفة في {f.name}: {name}'
    market = txt(obj(read_json(st.state / pid / 'board.json')[0]).get('market'))
    hits = sorted((m.start(), zone, land) for rx, zone, land in _ZONES if (m := re.search(rx, fold(market))))
    if not hits: return None, f'لا سوق معروفاً في board.json ({market or "الحقل market فارغ"}): اكتب البلد أولاً'
    return hits[0][1], f'السوق «{market}»، وأُخذ أول بلد فيه: {hits[0][2]}'


def when(st, pid, platform, kind='', now=None):
    """وقت مقترح: {at, zone, basis, why, limits}. من نتائجنا إن كفت عيّنتان زمنيّتان، وإلا قاعدة انطلاق مكتوبة بسببها."""
    need(platform in st.limits, f'منصّة غير معروفة: {platform}.')
    zone, source = zone_of(st, pid)
    need(zone, source + '.')
    data, (hour, minute), basis = load(st, pid), START_HOUR, 'rule'
    why = 'المساء بعد الدوام والعشاء، حين يفرغ الناس لجوالاتهم. اختيار تحريري نبدأ به، وليس رقماً مقيساً ولا من مصدر.'
    limits = [f'يحتاج {LEAST} منشورات منشورة على الأقل في كل من فترتين من اليوم ليصير من نتائجنا.', 'في رمضان والأعياد يتغيّر يوم الناس: راجعه بعينك.']
    best = [r for r in effects(posts(st, pid, data), 'band', platform, kind or None, clock(now)) if r['enough'] and r['multiple'] > 1]
    if best:
        top = max(best, key=lambda r: r['multiple'])
        lo, hi = BANDS[top['value']]
        hours = [p['local'].hour * 60 + p['local'].minute for p in top['posts']]
        hour, minute = divmod(int(statistics.median(hours)) // 5 * 5, 60)
        basis, why = 'results', f"من نتائجنا: وسيط «{top['value']}» يساوي {top['multiple']} من وسيط بقية الأوقات، في {top['n']} منشوراً مقابل {top['rest']}، عند عمر {top['window']}."
        limits = ['مؤشّر ضمن عيّنتنا، ولا يثبت أن الوقت هو السبب.']
    tz = zoneinfo.ZoneInfo(zone)
    today = clock(now).astimezone(tz)
    at = today.replace(hour=hour, minute=minute, second=0, microsecond=0)
    busy = {local_day(st, pid, s['at']) for s in data['slots'] if s.get('platform') == platform and s.get('state') in HELD}
    while at <= today + dt.timedelta(hours=1) or at.date() in busy: at += dt.timedelta(days=1)
    return dict(at=at.isoformat(), zone=zone, zoneFrom=source, basis=basis, why=why, limits=limits)


# ——— المواعيد ———
def find_slot(data, sid):
    row = next((s for s in data['slots'] if s.get('id') == sid), None)
    need(row, f'لا موعد بهذا المعرّف: {sid}.')
    return row


def add_slot(st, pid, item, platform, at, lang='ar', campaign='', step=0, now=None):
    """يحجز موعداً لمادة مسلَّمة على حساب مؤكّد. يعيد (السجل، تنبيهات). لا يجدول شيئاً في أي خدمة."""
    need(lang in LANGS, 'اللغة ar أو en.')
    need(platform in st.limits, f'منصّة غير معروفة: {platform}. المعروف: {"، ".join(st.limits)}.')
    asset, soon = material(st, pid, item, lang), clock(now)
    need(st.shapes(platform, asset['kind']) != [], f'{platform} لا يأخذ {KINDS[asset["kind"]]} بحسب platforms.json.')
    if at == 'auto': at = when(st, pid, platform, asset['kind'], soon)['at']
    time_ = moment(at)
    with editing(st, pid) as data:
        row = next((a for a in data['accounts'] if a.get('platform') == platform), None)
        need(row, f'لا حساب {platform} مسجَّلاً في تقويم {pid}: python3 publish.py {pid} account add {platform}')
        name = txt(row.get('handle'))
        why = account_faults(st, pid, platform, name) + ([] if row.get('verified') is True else ['الحساب غير مؤكّد في calendar.json.'])
        if time_ <= soon: why.append(f'الموعد في الماضي: {at}.')
        if st.context(pid).soon: why.append('المنتج «قريباً»: لا موعد قبل إطلاقه.')
        sid = slot_id(pid, platform, name, fingerprint(st, pid, asset))
        for s in data['slots']:
            if s.get('state') not in HELD: continue
            if s['id'] == sid: why.append(f'المادة نفسها محجوزة على الحساب نفسه: {sid}، {s["at"]}، {STATES[s["state"]]}.')
            elif (s['item'], s['lang'], s['platform'], s['account'].lower()) == (item, lang, platform, name.lower()):
                why.append(f'نسخة أخرى من «{item}» محجوزة على الحساب نفسه: {s["id"]}، {STATES[s["state"]]}.')
        if campaign:
            c = next((c for c in data['campaigns'] if c.get('id') == campaign and c.get('status') != 'cancelled'), None)
            if not c: why.append(f'لا حملة قائمة بهذا المعرّف: {campaign}.')
            else:
                if not any(s['n'] == step and s['item'] == item for s in c['steps']): why.append(f'الخطوة {step} في {campaign} ليست «{item}».')
                if not c['from'] <= local_day(st, pid, at).isoformat() <= c['to']: why.append(f'الموعد خارج مدّة الحملة ({c["from"]} إلى {c["to"]}).')
        if why: raise Refused(*why)
        day = local_day(st, pid, at)
        notes = [f'في اليوم نفسه على {platform} عمل آخر: {s["item"]}.' for s in data['slots']
                 if s.get('state') in HELD and s['platform'] == platform and local_day(st, pid, s['at']) == day and not same_work(pid, s['item'], item)]
        new = {'id': sid, 'item': item, 'kind': asset['kind'], 'lang': lang, 'platform': platform, 'account': name, 'at': time_.isoformat(), 'campaign': campaign, 'step': step,
               'state': 'planned', 'post': {'id': '', 'url': '', 'checkedAt': ''}}
        data['slots'] = [s for s in data['slots'] if s['id'] != sid] + [new]          # الملغى يُفتح من جديد بمعرّفه نفسه
    return new, notes


def approve(st, pid, sid, words, checked=False, now=None):
    """اعتماد المالك للموعد بكلامه. وما تعثّر إرساله لا يُعتمد ثانية قبل التأكّد أنه لم ينزل."""
    need(txt(words).strip(), 'الاعتماد يحمل كلام المالك حرفياً: --words "…". ولا يعتمد أحد عنه.')
    with editing(st, pid) as data:
        s = find_slot(data, sid)
        need(s['state'] in ('planned', 'failed'), f'الموعد {STATES[s["state"]]}: لا يُعتمد من هذه الحال.')
        need(s['state'] != 'failed' or checked, 'تعثّر إرساله وقد يكون نزل. افتح الحساب والخدمة، وإن لم تجده فأعد الأمر مع --checked.')
        s.update(state='approved', approval={'words': said(words), 'at': clock(now).isoformat(), 'seal': seal(st, pid, s)})
    return s


def seal(st, pid, slot):
    """بصمة ما رآه المالك كله: النصّ والعنوان والتعليق والوسائط والوقت. وبلا حزمة فارغة، فلا يُرسل بها شيء."""
    pack, _, asset = pack_of(st, pid, slot)
    if not pack or not asset or slot['platform'] not in obj(pack.get('platforms')): return ''
    return hashlib.sha256(json.dumps(parcel(st, pid, slot), ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:24]


def cancel(st, pid, sid, checked=False):
    with editing(st, pid) as data:
        s = find_slot(data, sid)
        need(s['state'] not in ('published', 'cancelled'), f'الموعد {STATES[s["state"]]}: لا يُلغى.')
        need(s['state'] not in ('scheduled', 'failed') or checked, 'قد يكون مجدولاً عند الخدمة: يُلغى هناك أولاً، ثم يُعاد الأمر مع --checked.')
        s['state'] = 'cancelled'
    return s


HOSTS = {'instagram': 'instagram.com', 'tiktok': 'tiktok.com', 'youtube': 'youtube.com youtu.be', 'facebook': 'facebook.com fb.watch', 'x': 'x.com twitter.com', 'snapchat': 'snapchat.com', 'linkedin': 'linkedin.com'}


def on_platform(url, platform):
    """رابط منشور على المنصّة نفسها، ويعيد أجزاء مساره."""
    try: need(team.validate_url(url), 'رابط المنشور مطلوب.')
    except Refused: raise
    except ValueError: raise Refused('رابط المنشور https نظيف بلا رموز.')
    host = re.sub(r'^https://([^/?#]+).*', r'\1', url).lower()
    need(any(host == h or host.endswith('.' + h) for h in HOSTS.get(platform, '').split()), f'الرابط ليس على {platform}: {host}.')
    path = [x for x in re.sub(r'^https://[^/?#]+', '', url).split('?')[0].split('#')[0].split('/') if x]
    need(path or 'v=' in url, 'هذا رابط المنصّة لا رابط منشور.')
    return path


def published(st, pid, sid, url='', at=None, now=None, words=''):
    """يقيّد أن المادة نزلت: برابطها على المنصّة نفسها، أو بكلام المالك الذي رآها. وما قُيّد بكلامه يأخذ رابطه حين يصل."""
    need(url or txt(words).strip(), 'لا يُكتب «منشور» بلا دليل: --url رابطه، أو --words كلام المالك الذي رآه.')
    with editing(st, pid) as data:
        s = find_slot(data, sid); path = on_platform(url, s['platform']) if url else []
        need(s['state'] in ('planned', 'approved', 'scheduled', 'failed') or url and not obj(s.get('post')).get('url') and s['state'] == 'published', f'الموعد {STATES[s["state"]]}.')
        who = path[0].lstrip('@') if path and (path[0].startswith('@') or len(path) > 2 and path[1] in ('reel', 'p', 'tv', 'video', 'videos', 'posts', 'status', 'reels')) else ''
        need(not who or who.lower() == s['account'].lower(), f'الرابط لحساب {who} لا لحساب الموعد {s["account"]}.')
        form = lambda u: re.sub(r'^https://(?:www\.|m\.)?', '', txt(u)).split('#')[0].rstrip('/').replace('/?', '?')
        need(not url or all(form(obj(x.get('post')).get('url')) != form(url) for x in data['slots'] if obj(x.get('post')).get('url')), 'الرابط مقيَّد لموعد آخر.')
        time_ = moment(at, 'وقت النشر') if at else moment(s['at'])
        need(time_ <= clock(now), 'وقت النشر الفعلي في المستقبل: اكتبه في --at.')
        s.update(state='published', at=time_.isoformat(), post={**obj(s.get('post')), 'url': url, 'checkedAt': clock(now).isoformat(), **({'words': said(words)} if txt(words).strip() else {})})
    return s


def said(words):
    """كلام المالك كما قاله، بلا كلمة سر فيه."""
    need(not backup.says_password(words), 'في الكلام ما يشبه كلمة سر. احذف القيمة واكتب الباقي.')
    return board.clean(words, 300)


# ——— ما أرسلته الخدمة ———
TICKET = ('project', 'item', 'lang', 'platform', 'handle', 'at', 'id', 'state', 'url', 'words')


def enter(st, pid, data, raw, now=None):
    """سطر واحد من سجل الخدمة إلى مواعيد المشروع. يعيد هل تغيّر شيء. ورقم المنشور عندها يعرّفه، فإعادة السطر لا تكرّره، و«منشور» لا يرجع «مجدولاً»."""
    if odd := sorted(set(raw) - set(TICKET)): raise Refused(f'أعمدة غير معروفة: {"، ".join(odd)}. المعروف: {", ".join(TICKET)}.')
    item, lang, platform, name, post, state, url = (txt(raw.get(k)).strip() for k in ('item', 'lang', 'platform', 'handle', 'id', 'state', 'url'))
    need(lang in LANGS, 'اللغة ar أو en.'); need(platform in st.limits, f'منصّة غير معروفة: {platform or "فارغة"}.')
    need(state in (*SENT, 'failed'), 'الحال state: scheduled أو published أو failed.'); need(post, 'بلا رقم المنشور عند الخدمة id.')
    at = moment(raw.get('at')); name = name.lstrip('@'); why = account_faults(st, pid, platform, name)
    if state != 'scheduled' and at > clock(now): why.append('موعده لم يأتِ بعد: لا يكون نزل ولا تعثّر.')
    if why: raise Refused(*why)
    if url: on_platform(url, platform)
    new = {'at': at.isoformat(), 'state': state, 'post': {'id': post, 'url': url, 'checkedAt': clock(now).isoformat(), **({'words': said(raw['words'])} if txt(raw.get('words')).strip() else {})}}
    old = next((s for s in data['slots'] if s['platform'] == platform and obj(s.get('post')).get('id') == post), None)
    if old:
        need((old['item'], old['lang']) == (item, lang), f'الرقم {post} مقيَّد لمادة أخرى: {old["item"]}.')
        if old['state'] == state and old['at'] == new['at'] and url in ('', old['post'].get('url')) or old['state'] == 'published' and state == 'scheduled': return False
        old.update(new, post={**old['post'], **{k: v for k, v in new['post'].items() if v}}); return True
    asset = material(st, pid, item, lang); sid = slot_id(pid, platform, name, fingerprint(st, pid, asset))
    held = next((s for s in data['slots'] if s['id'] == sid and s['state'] in SENT), None)
    need(not held, f'المادة نفسها أُرسلت إلى الحساب نفسه من قبل: {held and held["post"].get("id")}.')
    data['slots'] = [s for s in data['slots'] if s['id'] != sid] + [{'id': sid, 'item': item, 'kind': asset['kind'], 'lang': lang, 'platform': platform, 'account': name, 'campaign': '', 'step': 0, **new}]
    return True


def sent(st, rows, now=None):
    """يقيّد ما أرسلته الخدمة خارج `send`، كل سطر في مشروعه. الكل أو لا شيء لكل مشروع، ورفض مشروع لا يوقف غيره. يعيد ({المشروع: (المضاف، المكرّر)}، الأسباب)."""
    need(rows and all(isinstance(r, dict) for r in rows), 'الملف قائمة أسطر، ولكل سطر: ' + ', '.join(TICKET))
    by, took, bad = collections.defaultdict(list), {}, []
    for i, r in enumerate(rows, 1): by[txt(r.get('project'))].append((i, r))
    for p, mine in by.items():
        try:
            with editing(st, p) as data:
                why, new = [], 0
                for i, r in mine:
                    try: new += enter(st, p, data, r, now)
                    except Refused as e: why += [f'السطر {i} ({txt(r.get("item"))}): {w}' for w in e.why]
                if why: raise Refused(*why)
            took[p] = (new, len(mine) - new)
        except Refused as e: bad += [f'{p or "بلا مشروع"}: {w}' for w in e.why]
    return took, bad


def seen(st, words, until=None, only=None, platform=None, now=None):
    """المالك رأى ما مضى موعده على صفحاته: كل مُرسَل إلى هذا الوقت يصير منشوراً بكلامه، ورابطه يُضاف حين يصل. يعيد {المشروع: العدد}."""
    need(txt(words).strip(), 'التأكيد يحمل كلام المالك حرفياً: --seen "…". ولا يؤكّد أحد عنه.'); words = said(words)
    need(not platform or platform in st.limits, f'منصّة غير معروفة: {platform}.')
    till, out = min(moment(until) if until else clock(now), clock(now)), {}
    due = lambda data: [s for s in data['slots'] if s.get('state') == 'scheduled' and moment(s['at']) <= till and platform in (None, '', s['platform'])]
    for p in [only] if only else st.projects():
        if not due(load(st, p)): continue
        with editing(st, p) as data:
            hit = due(data)
            for s in hit: s.update(state='published', post={**obj(s.get('post')), 'words': words, 'checkedAt': clock(now).isoformat()})
        out[p] = len(hit)
    need(out, 'لا مُرسَل مضى موعده بهذا الاختيار.')
    return out


# ——— الإرسال: مغلق حتى تجتمع الشروط كلها ———
def find_service(st, pid, sid):
    """الخدمة من integrations.json للمشروع نفسه. integrations.call لا يرى غيره."""
    rows = map(obj, seq(obj(read_json(st.state / pid / 'integrations.json')[0]).get('services')))
    return next((s for s in rows if sid and s.get('id') == sid), {})


def pack_of(st, pid, slot):
    """(الحزمة، حالتها بعد الفحص، الأصل) أو (None، ''، None)."""
    return next(((pack, publish.standing(pack, found), asset) for stem, pack, asset, found in st.judged(pid) if publish.split(stem) == (slot['item'], slot['lang'])), (None, '', None))


def barriers(st, pid, data, slot, now=None):
    """(كل ما يمنع الإرسال، الفعل المطلوب). لا تتوقّف عند أول سبب."""
    out, soon, platform, at = [], clock(now), slot['platform'], moment(slot['at'])
    act = 'schedule' if at > soon + dt.timedelta(minutes=5) else 'publish'
    if slot['state'] != 'approved': out.append(f'الموعد {STATES.get(slot["state"], slot["state"])}، ولا يُرسل إلا المعتمد بكلام المالك.')
    elif not txt(obj(slot.get('approval')).get('words')): out.append('الموعد معتمد بلا كلام المالك.')
    if at < soon - dt.timedelta(hours=24): out.append(f'فات موعده: {slot["at"]}.')
    pack, state, asset = pack_of(st, pid, slot)
    if not pack: out.append('لا حزمة نشر للمادة.')
    else:
        if state not in ('reviewed', 'ready'): out.append('حزمة النشر مسوّدة: تُراجَع وتُفحص أولاً.')
        if platform not in obj(pack.get('platforms')): out.append(f'الحزمة بلا نصّ لمنصّة {platform}.')
    if slot['state'] == 'approved' and pack and asset and (obj(slot.get('approval')).get('seal') or '-') != seal(st, pid, slot): out.append('تغيّر النصّ أو الموعد بعد الاعتماد: اعرضه على المالك من جديد.')
    if asset and slot['kind'] == 'video' and platform in COVERED and not obj(asset.get('coverFile')).get('url'): out.append(f'فيلم بلا صورة غلاف: لا يُرسل إلى {txt(st.limits[platform].get("name"))}. سلّم الغلاف أولاً: python3 film_kit.py.')
    if not asset: out.append('المادة لم تعد بين المسلَّم.')
    elif slot_id(pid, platform, slot['account'], fingerprint(st, pid, asset)) != slot['id']: out.append('الملف تغيّر بعد حجز الموعد: ألغِ الموعد واحجز للنسخة الجديدة.')
    row = next((a for a in data['accounts'] if a.get('platform') == platform), {})
    if row.get('verified') is not True or txt(row.get('handle')).lower() != slot['account'].lower(): out.append('حساب الموعد ليس الحساب المسجَّل المؤكّد في التقويم.')
    out += account_faults(st, pid, platform, slot['account'])
    service = find_service(st, pid, txt(row.get('service')))
    if not service: out.append('لا خدمة نشر مربوطة بهذا الحساب في integrations.json.')
    else:
        if service.get('status') != 'ready': out.append(f'الخدمة {service["id"]} ليست جاهزة: {service.get("status") or "بلا حال"}.')
        if act not in seq(service.get('can')): out.append(f'الخدمة {service["id"]} لا تعرف الفعل {act}.')
    try:
        import access
        verdict = access.allowed(pid, txt(service.get('target')) or txt(service.get('id')), act, at=soon)
        if not verdict.ok: out.append(f'لا إذن من المالك بالفعل {act}: {verdict.why}')
    except ImportError: out.append('access.py غير موجود: لا إذن يُقرأ، فلا إرسال.')
    except Exception as e: out.append(f'تعذّر فحص الإذن ({type(e).__name__}): لا إرسال.')
    return list(dict.fromkeys(out)), act


def parcel(st, pid, slot):
    """ما تحتاجه الخدمة من الحزمة، بنصوصها كما تُلصق. ومفتاح عدم التكرار معرّف الموعد نفسه."""
    pack, _, asset = pack_of(st, pid, slot)
    got = {s['field']: s['text'] for s in publish.sections(slot['platform'], pack, st.limits)}
    return dict(key=slot['id'], platform=slot['platform'], account=slot['account'], at=slot['at'], kind=slot['kind'], lang=slot['lang'], title=got.get('title', ''), text=got.get('caption') or got.get('description', ''),
                cover=txt(obj(obj(asset).get('coverFile')).get('url')), alt=got.get('alt', ''), link=got.get('link', ''), comment=got.get('firstComment') or got.get('pinnedComment', ''), media=[f['url'] for f in st.files(slot['platform'], pack, asset)])


def fitted(integrations, service, act, body):
    """(ما تطلبه واجهة الخدمة من الطرد، ما فيه نصّ ولا مكان له عندها). والخدمة ترفض الحقل الزائد."""
    spec = json.dumps(integrations.connector(txt(service.get('connector')))['ops'].get(act) or {}, ensure_ascii=False)
    asked = set(re.findall(r'\{([A-Za-z]\w*)\??\}', spec))
    return {k: v for k, v in body.items() if k in asked}, [k for k, v in body.items() if v and k not in asked and k not in ('key', 'lang', 'kind', 'platform')]


def send(st, pid, sid, live=False, now=None):
    """يعرض الطلب، ومع live يرسله. يُبنى جافاً أولاً، ثم يُقيَّد «تعثّر» قبل الإرسال: انقطاعٌ في المنتصف لا يُرسل المادة مرتين."""
    with editing(st, pid) as data:
        slot = find_slot(data, sid)
        why, act = barriers(st, pid, data, slot, now)
        if why: raise Refused(*why)
        import integrations
        service = find_service(st, pid, next(a for a in data['accounts'] if a['platform'] == slot['platform'])['service'])
        try:
            body, lost = fitted(integrations, service, act, parcel(st, pid, slot))
            need('text' in body and 'account' in body, 'واجهة الخدمة لا تأخذ النصّ أو الحساب: لا يُرسل إليها.')
            request = integrations.call(pid, service['id'], act, body, dry=True)
        except ValueError as e: raise Refused(f'الطلب لا يُبنى: {e}')
        if not live: return dict(dry=True, action=act, request=request, unsent=lost)
        slot['state'] = 'failed'
    try: got = integrations.call(pid, service['id'], act, body, dry=False)
    except Exception as e: raise Refused(f'لم يكتمل الإرسال ({publish.excerpt(str(e), 200)}) قُيّد الموعد «تعثّر»: افتح الحساب قبل أي محاولة ثانية.')
    post, link = answer(got, 'id'), answer(got, 'url')
    need(got.get('ok') is not False and post, 'الخدمة لم تُعد رقم المنشور. قُيّد الموعد «تعثّر»: افتح الحساب قبل أي محاولة ثانية.')
    with editing(st, pid) as data:
        find_slot(data, sid).update(state='scheduled' if act == 'schedule' else 'published', post={'id': str(post), 'url': txt(link), 'checkedAt': clock(now).isoformat()})
    return dict(dry=False, action=act, post=str(post), unsent=lost)


def answer(got, key):
    """قيمة من جواب integrations.call: في الجذر أو داخل returns أو data."""
    for box in (obj(got).get('returns'), obj(got).get('data'), got):
        if obj(box).get(key) not in (None, ''): return box[key]


# ——— النتائج ———
def metric(name, v):
    """رقم أو null. الفراغ «غير متاح» لا صفر، والكسر لمتوسط المشاهدة وحده."""
    if v is None or isinstance(v, str) and v.strip().lower() in BLANK: return None
    if isinstance(v, str):
        t = v.strip().replace('٬', ',')
        if not re.fullmatch(r'\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?', t) or name != 'avgWatch' and '.' in t and not re.search(r'\.0{1,2}$', t): raise Refused(f'{name}: «{v}» ليس رقماً يُقرأ بيقين. اكتبه أرقاماً بلا فواصل، أو اتركه فارغاً.')
        try: v = float(t.replace(',', ''))
        except ValueError: raise Refused(f'{name}: «{v}» ليس رقماً. اتركه فارغاً إن لم يكن متاحاً.')
    need(type(v) in (int, float) and math.isfinite(v) and 0 <= v <= 1e12, f'{name}: رقم غير صالح ({v}).')
    if name == 'avgWatch': return round(float(v), 2)
    need(v == int(v), f'{name}: عدد صحيح، ووصل {v}.')
    return int(v)


def reading(st, pid, data, raw, source, now=None):
    """قراءة واحدة بعد الفحص. ما لا يُعرف عمره أو مصدره أو هل هو عضوي لا يُحفظ."""
    raw = {k: (v.strip() if isinstance(v, str) else v) for k, v in obj(raw).items() if k}
    nums = {**{k: raw[k] for k in METRICS if k in raw}, **obj(raw.get('metrics'))}
    if odd := sorted((set(raw) - {'slot', 'item', 'lang', 'platform', 'at', 'ageHours', 'organic', 'source', 'metrics', *(('url', 'published', 'kind', 'title', 'handle') if raw.get('url') else ()), *METRICS}) | (set(nums) - set(METRICS))): raise Refused(f'أعمدة غير معروفة: {"، ".join(odd)}. المعروف: slot, item, platform, at, ageHours, organic, source, {", ".join(METRICS)}.')
    slot = find_slot(data, raw['slot']) if raw.get('slot') else None
    item, platform = (slot['item'], slot['platform']) if slot else (txt(raw.get('item')), txt(raw.get('platform')))
    need(not slot or raw.get('item') in (None, '', item) and raw.get('platform') in (None, '', platform), 'المادة أو المنصّة لا تطابق الموعد.')
    need(platform in st.limits, f'منصّة غير معروفة: {platform or "فارغة"}.')
    hand = {} if slot or not raw.get('url') else {'url': raw['url'], 'published': moment(raw.get('published'), 'وقت النشر').isoformat(), 'kind': txt(raw.get('kind')), 'title': txt(raw.get('title'))[:90], 'account': txt(raw.get('handle'))}
    if hand:
        on_platform(hand['url'], platform); need(not item, 'منشور باليد له رابطه، لا اسم مادة.'); need(hand['kind'] in ('', *KINDS), f'نوع المنشور واحد من: {"، ".join(KINDS)}.')
        need(any(h.lower() == hand['account'].lower() and state == 'verified' for h, state in registered(st, pid).get(platform, [])), f'الحساب {hand["account"] or "غير مكتوب"} ليس حساباً مؤكّداً لمشروع {pid} على {platform}.')
    elif not slot and not any(i == item for i, _ in [*st.delivered(pid), *st.shelved(pid)]): raise Refused(f'«{item}» ليست مادة من {pid}.')
    at = moment(raw.get('at'), 'وقت القراءة')
    need(at <= clock(now), 'وقت القراءة في المستقبل.')
    if slot:
        need(slot['state'] == 'published', f'الموعد {STATES[slot["state"]]}: لا نتائج قبل النشر.')
        age = (at - moment(slot['at'])).total_seconds() / 3600
        need(age >= 0, 'القراءة قبل وقت النشر.')
    elif hand:
        age = (at - moment(hand['published'])).total_seconds() / 3600
        need(age >= 0, 'القراءة قبل وقت النشر.')
    else:
        try: age = float(raw.get('ageHours'))
        except (TypeError, ValueError): raise Refused('عمر القراءة ageHours مطلوب حين لا يُذكر الموعد slot.')
        need(math.isfinite(age) and age >= 0, 'عمر القراءة غير صالح.')
    flag = raw.get('organic')
    flag = {'true': True, '1': True, 'false': False, '0': False}.get(flag.lower()) if isinstance(flag, str) else flag
    if hand and raw.get('organic') in (None, ''): flag = None    # منشور باليد لا نعرف إن موِّل: يُعرض ولا يدخل المقارنة
    else: need(type(flag) is bool, 'organic مطلوب: true للعضوي وfalse للمدفوع. لا يُفترض.')
    source = txt(raw.get('source')) or source
    need(source in SOURCES, f'مصدر القراءة source واحد من: {"، ".join(SOURCES)}.')
    values = {k: metric(k, nums.get(k)) for k in METRICS}
    need(any(v is not None for v in values.values()), 'قراءة بلا أي رقم.')
    return {'slot': slot['id'] if slot else '', 'item': item, 'platform': platform, 'at': at.isoformat(), 'ageHours': round(age, 1), 'organic': flag, 'source': source, 'metrics': values, **({'post': hand} if hand else {})}


def add_results(st, pid, rows, source='', now=None, replace=False):
    """يحفظ الدفعة كلها أو لا شيء. القراءة المكرّرة تُعدّ ولا تُكتب مرتين. يعيد (المضاف، المكرّر)."""
    with editing(st, pid) as data:
        key = lambda r: (r['slot'], r['item'], r['platform'], r['at'], r['organic'], obj(r.get('post')).get('url'))
        have, bad, new, twice = {key(r): r for r in data['results']}, [], [], 0
        need(rows, 'الملف بلا قراءات.')
        for i, raw in enumerate(rows, 1):
            try: r = reading(st, pid, data, raw, source, now)
            except ValueError as e:
                bad.append(f'السطر {i}: {e}')
                continue
            old = have.get(key(r))
            if old and old['metrics'] == r['metrics']: twice += 1
            elif old and not replace: bad.append(f'السطر {i}: قراءة محفوظة بالوقت نفسه وأرقام أخرى (المحفوظ {old["metrics"]}). للتصحيح أعد الأمر مع --replace.')
            elif old: old['metrics'] = r['metrics']; twice += 1
            else: new.append(r); have[key(r)] = r
        if bad: raise Refused(*bad)
        data['results'] += new
    return len(new), twice


def read_results(path):
    path = pathlib.Path(path)
    need(path.is_file() and path.stat().st_size < 5_000_000, f'لا ملف نتائج: {path}')
    if path.suffix.lower() == '.csv':
        with path.open(encoding='utf-8-sig', newline='') as f: rows = list(csv.DictReader(f))
        need(all(None not in r for r in rows), 'سطر في CSV أعمدته أكثر من الترويسة.')
        return rows, 'csv'
    data, why = read_json(path)
    need(not why, f'{path.name}: {why}')
    return seq(obj(data).get('results')) or seq(data), ''


def pull(st, pid, sid, organic, now=None):
    """قراءة أرقام منشور واحد من الخدمة عبر integrations، بإذنها هي. وهل هو عضوي يقوله من يعرف، لا الخدمة."""
    data = load(st, pid)
    slot = find_slot(data, sid)
    need(slot['state'] == 'published', f'الموعد {STATES[slot["state"]]}: لا نتائج قبل النشر.')
    service = next((txt(a.get('service')) for a in data['accounts'] if a.get('platform') == slot['platform']), '')
    need(service, 'لا خدمة مربوطة بهذا الحساب.')
    post = txt(obj(slot.get('post')).get('id'))
    need(post, 'لا رقم منشور عند الخدمة، فقد نُشر باليد: تُضاف أرقامه بملف.')
    return add_results(st, pid, [{'slot': sid, 'at': clock(now).isoformat(), 'organic': organic, 'metrics': asked(pid, service, 'insights', {'id': post}, METRICS)}], 'api', now)


def asked(pid, service, op, data, names):
    """أرقام من الخدمة بأسمائنا وحدها، بإذن القراءة. الغائب لا يُكتب."""
    try: import integrations
    except ImportError: raise Refused('integrations.py غير موجود بعد.')
    try: got = integrations.call(pid, service, op, data, dry=False)
    except Exception as e: raise Refused(f'لم تُقرأ النتائج ({type(e).__name__}: {publish.excerpt(str(e), 160)}).')
    nums = {**{k: answer(got, k) for k in names}, **obj(answer(got, 'metrics'))}
    known = {k: v for k, v in nums.items() if k in names and v is not None}
    need(known, f'لا رقم نعرفه في جواب الخدمة. وصل: {"، ".join(nums) or "لا شيء"}. تُطابَق الأسماء في ملف connectors.')
    return known


# ——— أرقام الحسابات ———
def gauge(st, pid, raw, source='', now=None):
    """قراءة حساب كامل في يومها. المتابعون والمنشورات عدد قائم، وما سواهما مجموع: days أيام فترته، والفارغ منذ فُتح الحساب."""
    raw = {k: (v.strip() if isinstance(v, str) else v) for k, v in obj(raw).items() if k}
    nums = {**{k: raw[k] for k in GAUGES if k in raw}, **obj(raw.get('metrics'))}
    if odd := sorted((set(raw) - {'platform', 'handle', 'at', 'days', 'source', 'metrics', 'countries', *GAUGES}) | (set(nums) - set(GAUGES))): raise Refused(f'أعمدة غير معروفة: {"، ".join(odd)}. المعروف: platform, handle, at, days, source, countries, {", ".join(GAUGES)}.')
    platform = txt(raw.get('platform')).lower()
    ours = [h for h, state in registered(st, pid).get(platform, []) if state == 'verified']
    name = txt(raw.get('handle')).lstrip('@')
    need(name or len(ours) < 2, f'للمشروع أكثر من حساب على {platform}: {"، ".join(ours)}. اكتب handle.')
    name = name or (ours[0] if ours else '')
    need(any(h.lower() == name.lower() for h in ours), f'الحساب {name or "غير مكتوب"} ليس حساباً مؤكّداً لمشروع {pid} على {platform or "منصّة غير مكتوبة"} في channels.json.')
    at, days = moment(raw.get('at'), 'وقت القراءة'), metric('days', raw.get('days'))
    need(at <= clock(now), 'وقت القراءة في المستقبل.')
    need(days is None or 1 <= days <= 366, 'days من ١ إلى ٣٦٦، أو فارغ للمجموع منذ فُتح الحساب.')
    source = txt(raw.get('source')) or source
    need(source in SEEN, f'مصدر القراءة source واحد من: {"، ".join(SEEN)}.')
    values = {k: metric(k, nums.get(k)) for k in GAUGES}
    lands = {k: metric(k, v) for k, v in obj(raw.get('countries')).items()}
    need(all(re.fullmatch('[A-Z]{2}', k) for k in lands), 'countries: رمز الدولة حرفان كبيران، مثل SY.')
    lands = {k: v for k, v in lands.items() if v is not None}
    need(lands or any(v is not None for v in values.values()), 'قراءة بلا أي رقم.')
    return {'platform': platform, 'handle': next(h for h in ours if h.lower() == name.lower()), 'at': at.isoformat(), 'days': days, 'source': source, 'metrics': values, **({'countries': lands} if lands else {})}


def add_growth(st, pid, rows, source='', now=None, replace=False):
    """يحفظ الدفعة كلها أو لا شيء. يعيد (المضاف، المكرّر)."""
    with editing(st, pid) as data:
        key = lambda r: (r['platform'], r['handle'].lower(), r['at'], r['days'])
        have, bad, new, twice = {key(r): r for r in data['growth']}, [], [], 0
        need(rows, 'الملف بلا قراءات.')
        for i, raw in enumerate(rows, 1):
            try: r = gauge(st, pid, raw, source, now)
            except ValueError as e:
                bad.append(f'السطر {i}: {e}')
                continue
            old = have.get(key(r))
            if old and (old['metrics'], old.get('countries')) == (r['metrics'], r.get('countries')): twice += 1
            elif old and not replace: bad.append(f'السطر {i}: قراءة محفوظة بالوقت نفسه وأرقام أخرى (المحفوظ {old["metrics"]}). للتصحيح أعد الأمر مع --replace.')
            elif old: old.pop('countries', None); old.update(r); twice += 1
            else: new.append(r); have[key(r)] = r
        if bad: raise Refused(*bad)
        data['growth'] += new
    return len(new), twice


def market_lands(market):
    """رموز بلاد السوق المكتوب في اللوحة: «سوريا» بلد، و«الخليج والشام» عشرة."""
    return list(dict.fromkeys(c for k, v in LANDS.items() if k in txt(market) for c in v.split()))


def is_export(path):
    path = pathlib.Path(path)
    if path.suffix.lower() != '.csv' or not path.is_file(): return False
    with path.open(encoding='utf-8-sig', newline='') as f: return next(csv.reader(f), [''])[:1] == ['# المقاييس اليومية']


def read_export(path):
    """ملف التقرير المنزَّل من لنوميا سوشال: أقسام يفتح كلاً منها سطر #، والقياس سطر لكل يوم وحساب، والمنشور سطر بأرقامه. يعيد ({رقم الحساب: منصّته وأيامه ومنشوراته}، ما بقي بلا قراءة). الاسم الذي لا نعرفه يُذكر ولا يُخمَّن."""
    path = pathlib.Path(path)
    need(is_export(path) and path.stat().st_size < 50_000_000, f'ليس ملف تقرير من لنوميا سوشال: {path}')
    part, parts, got, left = '', collections.defaultdict(list), {}, collections.Counter()
    with path.open(encoding='utf-8-sig', newline='') as f:
        for r in csv.reader(f):
            if len(r) == 3 and r[0].startswith('# '): part = r[0][2:].strip()
            elif any(map(str.strip, r)) and not r[0].startswith('#'): parts[part].append(r)
    box = lambda ident, net: got.setdefault(ident, {'platform': net, 'days': collections.defaultdict(dict), 'posts': []})
    for i, r in enumerate(parts['المقاييس اليومية'][1:], 1):
        need(len(r) == 6, f'المقاييس اليومية، السطر {i}: وصل {len(r)} خانات والمعروف ٦.')
        day, ident, _, net, what, value = map(str.strip, r); days = box(ident, net)['days']; what, _, land = what.partition('.')
        if land and what == 'page_follows_country': days[day].setdefault('countries', {})[land] = value
        elif not land and what in NAMED: days[day][NAMED[what]] = value
        else: left[what] += 1
    head = parts['المنشورات'][0] if parts['المنشورات'] else []
    need(not head or head[:8] == POSTED, f'قسم المنشورات بأعمدة غير المعروفة: {"، ".join(head[:8])}.')
    for i, r in enumerate(parts['المنشورات'][1:], 1):
        need(len(r) == len(head), f'المنشورات، السطر {i}: وصل {len(r)} خانات والترويسة {len(head)}.')
        x = dict(zip(head, map(str.strip, r)))
        if not x['الرابط الدائم'] or not any(x[k] for k in head if k in TOLD): left['منشور بلا رابط أو بلا أي رقم'] += 1; continue
        box(x['معرّف الحساب'], x['الشبكة'])['posts'].append({'url': x['الرابط الدائم'], 'published': x['تاريخ النشر'].replace(' ', 'T') + '+00:00', 'kind': SHOT.get(x['النوع'].upper(), ''), 'title': headline(x['الرسالة']), **{TOLD[k]: v for k, v in x.items() if k in TOLD}})
        left.update(k for k in head[8:] if k not in TOLD and x[k])
    return got, [f'{k}: {n}' for k, n in left.most_common()]


def headline(text):
    """أول المنشور كما كُتب، بلا رموز ولا وسوم ولا أرقام اتصال."""
    t = re.sub(r'https?://\S+|#\S+|\S+@\S+|\+?\(?\d[\d\s().-]{6,}\d', ' ', txt(text)); t = ' '.join(re.sub(r'[^\w\s.,،؛:؟!?«»()%٪+&|/\u064b-\u0652-]', ' ', t).split()).strip(' :|-،')
    return t if len(t) <= 80 else t[:80].rsplit(' ', 1)[0] + '…'


def take_export(st, pid, got, at, now=None, replace=False):
    """نصيب مشروع واحد من ملف التقرير: حساباته المؤكّدة بأرقامها socialId، وما سواها لا يُمسّ. يعيد ((مضاف، مكرّر) للحساب، ومثله للمنشورات)، أو None إن لم يكن له فيه حساب."""
    mine = [(got[str(a.get('socialId'))], a) for a in map(obj, seq(obj(read_json(st.state / pid / 'channels.json')[0]).get('accounts'))) if str(a.get('socialId')) in got and a.get('status') == 'verified']
    for b, a in mine: need(b['platform'] == txt(a.get('platform')).lower(), f'الحساب {a["socialId"]} في الملف على {b["platform"]} وفي channels.json على {a.get("platform")}.')
    who = lambda b, a: {'platform': b['platform'], 'handle': publish.handle(a), 'source': 'csv'}
    rows = [{**who(b, a), 'at': day + 'T00:00:00+00:00', **v} for b, a in mine for day, v in sorted(b['days'].items())]
    seen = [{**who(b, a), 'at': at, **x} for b, a in mine for x in b['posts']]
    return (add_growth(st, pid, rows, now=now, replace=replace) if rows else (0, 0), add_results(st, pid, seen, now=now, replace=replace) if seen else (0, 0)) if mine else None


def tie(st, got, only=None, now=None):
    """روابط ما أرسلناه من ملف التقرير: الحساب نفسه، وأول الكلام نفسه، ووقت النشر بعد موعده بما لا يزيد على TARDY. وما له أكثر من احتمال يُترك. يعيد {المشروع: العدد}."""
    who = {str(a['socialId']): publish.handle(a).lower() for p in st.projects() for a in map(obj, seq(obj(read_json(st.state / p / 'channels.json')[0]).get('accounts'))) if a.get('socialId') and a.get('status') == 'verified'}
    came = [(b['platform'], who[i], x) for i, b in got.items() if i in who for x in b['posts'] if x['title']]
    out = {}
    for p in [only] if only else st.projects():
        wait = lambda data: [s for s in data['slots'] if s.get('state') in SENT and not obj(s.get('post')).get('url')]
        if not came or not wait(load(st, p)): continue
        packs = {publish.split(stem): pack for stem, pack, _ in st.packs(p)}
        first = lambda s: {headline(x['text']) for x in publish.sections(s['platform'], packs.get((s['item'], s['lang'])) or {}, st.limits) if x['field'] in ('caption', 'title', 'description')} - {''}
        with editing(st, p) as data:
            used = {txt(obj(s.get('post')).get('url')) for s in data['slots']}; pairs = []
            for s in wait(data):
                fits = [x for net, name, x in came if net == s['platform'] and name == s['account'].lower() and x['url'] not in used and x['title'] in first(s) and -60 <= (moment(x['published']) - moment(s['at'])).total_seconds() <= TARDY]
                if len(fits) == 1: pairs.append((s, fits[0]))
            for s, x in pairs:
                if sum(y is x for _, y in pairs) > 1: continue
                on_platform(x['url'], s['platform'])
                s.update(state='published', at=moment(x['published']).isoformat(), post={**obj(s.get('post')), 'url': x['url'], 'checkedAt': clock(now).isoformat()}); out[p] = out.get(p, 0) + 1
    return out


def report(st, path, only=None, replace=False):
    """يوزّع ملف التقرير على المشاريع ويطبع نصيب كل واحد، وما لا مشروع له يُعدّ ولا يُحفظ. ورفض مشروع لا يوقف غيره، ويُقال في الآخر."""
    got, left = read_export(path); at = dt.datetime.fromtimestamp(pathlib.Path(path).stat().st_mtime, dt.timezone.utc).replace(microsecond=0).isoformat()
    took, bad = {}, []
    for p in [only] if only else st.projects():
        try: x = take_export(st, p, got, at, replace=replace)
        except Refused as e: bad += [f'{p}: {r}' for r in e.why]; continue
        if x: took[p] = x
    need(took or bad, 'لا حساب في هذا الملف مؤكّد ومعه socialId في channels.json' + (f' لمشروع {only}.' if only else ' لأي مشروع.'))
    for p, (a, b) in took.items(): print(f'{p}: حسابات أُضيف {a[0]} ومكرّر {a[1]} · منشورات أُضيف {b[0]} ومكرّر {b[1]}')
    for p, n in tie(st, got, only).items(): print(f'{p}: وصل رابط {n} مما أرسلناه')
    ours = {str(a.get('socialId')) for p in st.projects() for a in map(obj, seq(obj(read_json(st.state / p / 'channels.json')[0]).get('accounts'))) if a.get('status') == 'verified'}
    if rest := sorted(f'{b["platform"]} {i}' for i, b in got.items() if i not in ours): print('حسابات لا مشروع لها هنا، لم تُحفظ:', '، '.join(rest))
    if left: print('في الملف ولم يُحفظ:', '، '.join(left))
    if bad: raise Refused(*bad)


def pull_account(st, pid, platform, days=28, now=None):
    """أرقام الحساب كله من الخدمة المربوطة به. رقمه عندها socialId في channels.json، وإلا معرّفه."""
    row = next((a for a in load(st, pid)['accounts'] if a.get('platform') == platform), {})
    need(row.get('service'), 'لا خدمة مربوطة بهذا الحساب.')
    seen = map(obj, seq(obj(read_json(st.state / pid / 'channels.json')[0]).get('accounts')))
    ident = next((a.get('socialId') for a in seen if txt(a.get('platform')).lower() == platform and publish.handle(a).lower() == txt(row.get('handle')).lower()), None) or row['handle']
    return add_growth(st, pid, [{'platform': platform, 'handle': row['handle'], 'at': clock(now).isoformat(), 'days': days, 'metrics': asked(pid, row['service'], 'growth', {'account': ident, 'days': days}, GAUGES)}], 'api', now)


def growth(st, pid):
    """كل حساب مؤكّد للمشروع وقراءاته بترتيب وقتها. الحساب بلا قراءة قائمته فارغة، لا أصفار."""
    seen = load(st, pid)['growth']
    return [{'platform': p, 'handle': h, 'rows': sorted((r for r in seen if r.get('platform') == p and txt(r.get('handle')).lower() == h.lower()), key=lambda r: moment(r['at']))}
            for p, l in registered(st, pid).items() for h, state in l if state == 'verified']


# ——— التعلّم ———
def title_form(text):
    """صيغة العنوان: سؤال، أو فيه رقم، أو جملة."""
    t = txt(text).strip()
    return None if not t else 'سؤال' if re.search(r'[؟?]', t) else 'رقم' if re.search(r'\d', fold(t)) else 'جملة'


def length_of(s):
    return None if not isinstance(s, (int, float)) or s <= 0 else 'قصير' if s < 30 else 'متوسط' if s < 90 else 'طويل'


def score(m, measure):
    """قيمة المنشور بهذا المقياس. الإعجاب والحفظ نسبةٌ لكل ألف مشاهدة، فلا يربح منشور لأنه وصل إلى ناس أكثر. الناقص None لا صفر."""
    views = m.get('views')
    if measure == 'views': return views
    parts = [m.get('likes')] if measure == 'liked' else [m.get('saves'), m.get('shares')]
    return None if views is None or views < FLOOR or None in parts else round(1000 * sum(parts) / views, 1)


def posts(st, pid, data):
    """منشوراتنا المقيسة: صفّ لكل منشور ونافذة عمر، بأقرب قراءة عضوية إلى وسطها. بلا رابط أو مشاهدات لا يدخل."""
    zone, slots, best = zone_of(st, pid)[0], {s['id']: s for s in data['slots']}, {}
    titles = {publish.split(stem): txt(obj(pack.get('cover')).get('title')) for stem, pack, _ in st.packs(pid)}
    film = {v.get('id'): v for v in map(obj, seq(obj(read_json(st.state / pid / 'board.json')[0]).get('videos')))}; made = obj(read_json(st.state / pid / 'production.json')[0])
    told = {txt(obj(n).get('video')): txt(obj(n).get('narrator')) for n in obj(made.get('narrations')).values()}
    for r in data['results']:
        s = slots.get(r.get('slot'))
        name = next((n for n, (lo, hi) in WINDOWS.items() if lo <= r.get('ageHours', -1) <= hi), None)
        if not s or not name or r.get('organic') is not True or obj(r.get('metrics')).get('views') is None or not obj(s.get('post')).get('url'): continue
        far = abs(r['ageHours'] - sum(WINDOWS[name]) / 2)
        if (s['id'], name) in best and best[s['id'], name]['far'] <= far: continue
        own = s['item'] + ('-en' if s['lang'] == 'en' else '')
        local = moment(s['at']).astimezone(zoneinfo.ZoneInfo(zone) if zone else board.TZ)
        best[s['id'], name] = dict(far=far, slot=s['id'], item=s['item'], kind=s['kind'], platform=s['platform'], account=s['account'], window=name, **{m: score(r['metrics'], m) for m in MEASURES}, url=s['post']['url'], local=local,
                                   template=template_of(st, pid, s['item']), voice=told.get(own) or None, length=length_of(obj(film.get(own)).get('seconds')), title=title_form(titles.get((s['item'], s['lang']))), market=zone or 'غير محدّد',
                                   band=next((b for b, (lo, hi) in BANDS.items() if lo <= local.hour < hi), None))
    return list(best.values())


FIELDS = {'title': 'صيغة العنوان', 'template': 'القالب', 'kind': 'النوع', 'band': 'وقت النشر', 'voice': 'الصوت', 'length': 'المدّة'}


def effects(rows, field, platform=None, kind=None, now=None, measure='views'):
    """لكل قيمة في الحقل: وسيط منشوراتها مقابل بقية منشورات الحساب نفسه والمنصّة والنوع والعمر، بحساب creative.compare.
    تحت خمس عيّنات في أي جهة: enough=False وسببه."""
    lanes, out = collections.defaultdict(list), []
    for p in rows:
        if p[field] and p[measure] is not None and (not platform or p['platform'] == platform) and (not kind or p['kind'] == kind):
            lanes[p['account'], p['platform'], p['window'], 'كل الأنواع' if field == 'kind' else p['kind']].append(p)
    for (account, plat, win, shape), lane in lanes.items():
        def against(p, others):
            as_row = lambda x: {'organic': True, 'views': round(x[measure] * (1 if measure == 'views' else 10)), 'url': x['url'], 'account': x['account'], 'channel': x['platform'], 'ageWindow': x['window'], 'market': x['market']}
            return creative.compare(dict(account=account, channel=plat, market=p['market'], format=shape, ageWindow=win, checked=clock(now).date().isoformat(), item=as_row(p), baseline=[as_row(o) for o in others]))
        for value in sorted({p[field] for p in lane}):
            mine, rest = [p for p in lane if p[field] == value], [p for p in lane if p[field] != value]
            got = [against(p, rest) for p in mine]
            ratios = [g['multiple'] for g in got if g['multiple'] is not None]
            enough = len(ratios) >= LEAST
            out.append(dict(measure=measure, field=field, value=value, account=account, platform=plat, window=win, kind=shape, n=len(mine), rest=len(rest), posts=mine, enough=enough,
                            median=statistics.median(p[measure] for p in mine) if len(mine) >= LEAST else None, multiple=round(statistics.median(ratios), 2) if enough else None,
                            reason='مؤشّر ضمن عيّنتنا، ولا يثبت السبب' if enough else f'لا يكفي: {len(mine)} مقابل {len(rest)}، والأقل {LEAST} في كل جهة' if min(len(mine), len(rest)) < LEAST else 'لا يكفي: ' + next(g['reason'] for g in got if g['multiple'] is None)))
    return out


def top(rows, measure, n=3):
    """أعلى منشوراتنا بهذا المقياس في عمر واحد: أكثر الأعمار قراءات. times كم ضعفاً من وسيط بقية منشورات حسابه ونوعه، وNone تحت خمسة."""
    got = [p for p in rows if p[measure] is not None]
    if not got: return []
    ages = list(WINDOWS); win = max(ages, key=lambda w: (sum(p['window'] == w for p in got), ages.index(w))); lane = lambda p: (p['account'], p['platform'], p['kind'])
    got, out = [p for p in got if p['window'] == win], []
    for p in sorted(got, key=lambda p: -p[measure])[:n]:
        rest = [o[measure] for o in got if o is not p and lane(o) == lane(p)]; mid = statistics.median(rest) if len(rest) >= LEAST else 0
        out.append(dict(measure=measure, item=p['item'], platform=p['platform'], kind=p['kind'], window=win, value=p[measure], views=p['views'], times=round(p[measure] / mid, 2) if mid else None, url=p['url']))
    return out


def learn(st, pid, now=None):
    """{readings, posts, findings, loved, top, experiment}: ما جلب المشاهدات، وما أحبّه الناس، ثم تجربة واحدة بمتغيّر واحد."""
    data = load(st, pid)
    rows = posts(st, pid, data)
    found = [r for m in MEASURES for f in FIELDS for r in effects(rows, f, now=now, measure=m)]; seen = [r for r in found if r['measure'] == 'views']
    return dict(readings=len(data['results']), posts=len({p['slot'] for p in rows}), findings=seen, loved=[r for r in found if r['measure'] != 'views'], top=[r for m in MEASURES for r in top(rows, m)], experiment=experiment(rows, seen))


CLEAR = 1.2                                     # أقل من خُمس زيادة لا يُسمّى فرقاً


def proven(got, fields=tuple(FIELDS)):
    """ما ظهر أعلى من البقية بفرق واضح وعيّنة كافية، والأعلى أولاً. وما دونه لا يُذكر لأحد على أنه نتيجة."""
    return sorted((r for r in got['findings'] + got['loved'] if r['enough'] and r['field'] in fields and r['multiple'] >= CLEAR), key=lambda r: -r['multiple'])


def named(field, value): return KINDS.get(value, value) if field == 'kind' else value


def told(r):
    return f"{FIELDS[r['field']]} «{named(r['field'], r['value'])}» على {r['platform']}: {r['multiple']:g} من وسيط بقية المنشورات في {MEASURES[r['measure']]} ({r['n']} مقابل {r['rest']}، عند {r['window']})"


def experiment(rows, found):
    """تجربة واحدة: ما ظهر فرقه يُعاد للتأكّد، وإلا أقرب مقارنة إلى الاكتمال، وإلا صيغة العنوان لأنها أرخص ما يُبدَّل."""
    strong = [r for r in found if r['enough'] and r['multiple'] > 1]
    if strong: pick, why = max(strong, key=lambda r: r['multiple']), 'ظهر فرق ضمن العيّنة، والتجربة تؤكّده أو تنفيه.'
    elif found: pick, why = max(found, key=lambda r: (min(r['n'], r['rest']), r['n'] + r['rest'])), 'أقرب مقارنة عندنا إلى الاكتمال.'
    else: pick, why = None, 'لا منشورات مقيسة بعد. صيغة العنوان أرخص ما يُبدَّل: الصورة نفسها بسطر آخر.'
    field, a = (pick['field'], pick['value']) if pick else ('title', 'سؤال')
    others = collections.Counter(p[field] for p in rows if p[field] and p[field] != a and (not pick or (p['platform'], p['window'], p['account']) == (pick['platform'], pick['window'], pick['account'])))
    b = others.most_common(1)[0][0] if others else {'title': 'جملة' if a != 'جملة' else 'سؤال', 'kind': 'نوع آخر', 'template': 'قالب آخر', 'band': 'وقت آخر', 'voice': 'صوت آخر', 'length': 'مدّة أخرى'}[field]
    have = collections.Counter(p[field] for p in rows if pick and p in pick['posts']) + collections.Counter({b: others.get(b, 0)})
    return dict(variable=FIELDS[field], a=a, b=b, fixed=[FIELDS[f] for f in FIELDS if f != field] + ['المنصّة', 'الحساب'], need={v: max(0, LEAST - have.get(v, 0)) or 1 for v in (a, b)},
                window=pick['window'] if pick else '72h', measure='المشاهدات العضوية', why=why)


# ——— دورة حياة المحتوى وعائده ———
STAGES = ('مخطَّط', 'موقوف', 'مُسلَّم بلا حزمة', 'حزمته مسوّدة', 'جاهز للنشر', 'له موعد', 'منشور', 'مقيس', 'يُحدَّث', 'مؤرشف')
STALE_DAYS = 180


def lifecycle(st, pid, now=None):
    """[{item, title, stage, why}]: أين وصل كل عمل، من ملفاته لا من حقل يُكتب بيد. و«يُحدَّث» لمنشور تغيّر ما بُني عليه."""
    now, data = clock(now), load(st, pid); today = now.date(); out, seen = [], set()
    know = {e['id']: e for e in map(obj, seq(obj(read_json(st.state / pid / 'knowledge.json')[0]).get('entries'))) if e.get('id')}
    packs = {}
    for stem, pack, _ in st.packs(pid): packs.setdefault(publish.split(stem)[0], pack)
    slots = collections.defaultdict(list); [slots[s['item']].append(s) for s in data['slots'] if s['state'] != 'cancelled']
    read = {r['item'] for r in data['results']}; shelf = {i for i, _ in st.shelved(pid)}
    for item in dict.fromkeys(i for i, _ in st.delivered(pid)):
        seen.add(item); pack, mine = packs.get(item), slots.get(item, []); live = [s for s in mine if s['state'] == 'published']
        gone = sorted({c['evidence'] for c in map(obj, seq(obj(pack).get('claims'))) if know.get(txt(c.get('evidence')), {}).get('status') in ('old', 'hold')})
        why = f'دليل فيه تغيّر أو توقّف: {"، ".join(gone)}' if gone else ''
        if live:
            age = (today - min(local_day(st, pid, obj(s.get('post')).get('at') or s['at']) for s in live)).days
            if not why and age > STALE_DAYS: why = f'منشور منذ {age} يوماً: راجع السعر والميزة والموسم'
            stage = 'يُحدَّث' if why else 'مقيس' if item in read else 'منشور'
        elif mine: stage = 'له موعد'
        elif pack: stage = 'جاهز للنشر' if pack.get('status') in ('ready', 'reviewed') and not why else 'حزمته مسوّدة'
        else: stage = 'مُسلَّم بلا حزمة'
        out.append(dict(item=item, title=txt(obj(obj(pack).get('cover')).get('title')) or item, stage=stage, why=why))
    out += [dict(item=i, title=i, stage='مؤرشف', why='') for i in sorted(shelf - seen)]
    for w in works(st, today, []):
        if w['project'] == pid and done(st, pid, w)[0] is None: out.append(dict(item=w['id'], title=w['line'], stage='موقوف' if w['hold'] else 'مخطَّط', why=w['hold'] or ''))
    return out


def roi(st, pid, bill=None):
    """[{item, credits, wasted, views, clicks, conversions, per1000}]: ما كلّفه كل عمل وما رجع. الغائب None لا صفراً، والعضوي وحده، وآخر قراءة لكل منشور."""
    bill = obj(read_json(st.state / 'studio-overview' / 'cost.json')[0]) if bill is None else bill; cost = {}
    for f in map(obj, seq(bill.get('films'))):
        if f.get('project') == pid:
            c = cost.setdefault(publish.base_item(txt(f.get('video')))[0], dict(credits=0, wasted=0)); c['credits'] += f.get('credits') or 0; c['wasted'] += f.get('waste') or 0
    last = {}
    for r in load(st, pid)['results']:
        if r['organic'] and r['at'] >= last.get((r['slot'], r['platform']), {'at': ''})['at']: last[r['slot'], r['platform']] = r
    got = collections.defaultdict(lambda: collections.defaultdict(list)); [got[r['item']][k].append(v) for r in last.values() for k, v in r['metrics'].items() if v is not None]
    total = lambda i, k: sum(got[i][k]) if got[i][k] else None
    rows = [dict(item=i, credits=cost.get(i, {}).get('credits'), wasted=cost.get(i, {}).get('wasted'), views=total(i, 'views'), clicks=total(i, 'clicks'), conversions=total(i, 'conversions')) for i in sorted({*cost, *(r['item'] for r in last.values())})]
    for r in rows: r['per1000'] = round(r['credits'] * 1000 / r['views'], 1) if r['credits'] and r['views'] else None
    return sorted(rows, key=lambda r: (r['views'] is None, -(r['views'] or 0), -(r['credits'] or 0)))


def link(st, pid, item, platform, campaign=''):
    """رابط باسم ثابت لكل مادة ومنصّة: به يُعرف من أين جاء الطلب حين تُربط التحليلات. الوجهة نفسها، و`publish` يتجاهل الوسوم عند المطابقة."""
    need(platform in st.limits, f'منصّة غير معروفة: {platform}. المعروف: {"، ".join(st.limits)}.')
    for x in (item, campaign):
        if x and not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,79}', x): raise ValueError(f'الاسم حروف إنجليزية صغيرة وأرقام وشرطة فقط: {x!r}. اسم واحد بحرفين مختلفين يصير مصدرين في التقرير')
    f = st.root / 'studio-state' / pid / 'family.json'; url = txt(json.loads(f.read_text(encoding='utf-8')).get('url')) if f.is_file() else ''
    if not url: raise ValueError(f'لا رابط رسمياً لـ{pid} في family.json')
    url = url if '://' in url else 'https://' + url; at, _, tail = url.partition('#'); at += '/' * (at.count('/') == 2 and '?' not in at)
    return at + ('&' if '?' in at else '?') + f'utm_source={platform}&utm_medium=organic&utm_campaign={campaign or "always"}&utm_content={item}' + (f'#{tail}' if tail else '')


def show_life(st, pids, out=print):
    for p in pids:
        rows = lifecycle(st, p); n = collections.Counter(r['stage'] for r in rows)
        out(f'{p}: ' + ' · '.join(f'{s} {n[s]}' for s in STAGES if n[s]))
        for r in rows:
            if r['stage'] == 'يُحدَّث' or r['why'] and r['stage'] == 'حزمته مسوّدة': out(f"  {r['stage']} · {r['item']} · {r['why']}")


def show_roi(st, pids, out=print):
    na = lambda v: 'غير متاح' if v is None else f'{v:,}'
    for p in pids:
        rows = roi(st, p); seen = [r for r in rows if r['views'] is not None]
        out(f'{p}: {len(rows)} عملاً له تكلفة، و{len(seen)} له أرقام')
        for r in (seen or rows[:5]): out(f"  {r['item']} · رصيد {na(r['credits'])} (أُهدر {na(r['wasted'])}) · مشاهدات {na(r['views'])} · نقرات {na(r['clicks'])} · طلبات {na(r['conversions'])} · رصيد لكل ألف مشاهدة {na(r['per1000'])}")


# ——— الأوامر ———
def parser():
    ap = argparse.ArgumentParser(prog='publish.py PROJECT', description='التخطيط والمواعيد والنتائج')
    top = ap.add_subparsers(dest='cmd', required=True)
    c = top.add_parser('campaign').add_subparsers(dest='op', required=True)
    c.add_parser('new').add_argument('file')
    c.add_parser('show')
    c.add_parser('check').add_argument('id', nargs='?')
    c.add_parser('cancel').add_argument('id')
    a = top.add_parser('account').add_subparsers(dest='op', required=True)
    x = a.add_parser('add'); x.add_argument('platform'); x.add_argument('--service', default=''); x.add_argument('--handle', default='')
    a.add_parser('show')
    x = a.add_parser('read'); x.add_argument('file'); x.add_argument('--replace', action='store_true')
    a.add_parser('numbers')
    x = a.add_parser('pull'); x.add_argument('platform'); x.add_argument('--days', type=int, default=28)
    x = top.add_parser('when'); x.add_argument('platform'); x.add_argument('kind', nargs='?', default='', choices=('', *KINDS))
    s = top.add_parser('slot').add_subparsers(dest='op', required=True)
    x = s.add_parser('add'); x.add_argument('item'); x.add_argument('platform'); x.add_argument('--at', required=True); x.add_argument('--lang', default='ar'); x.add_argument('--campaign', default=''); x.add_argument('--step', type=int, default=0)
    s.add_parser('show')
    x = s.add_parser('approve'); x.add_argument('id'); x.add_argument('--words', default=''); x.add_argument('--checked', action='store_true')
    x = s.add_parser('cancel'); x.add_argument('id'); x.add_argument('--checked', action='store_true')
    x = s.add_parser('published'); x.add_argument('id'); x.add_argument('--url', default=''); x.add_argument('--words', default=''); x.add_argument('--at')
    x = top.add_parser('send'); x.add_argument('id'); x.add_argument('--live', action='store_true')
    r = top.add_parser('results').add_subparsers(dest='op', required=True)
    x = r.add_parser('add'); x.add_argument('file'); x.add_argument('--replace', action='store_true')
    x = r.add_parser('pull'); x.add_argument('id'); how = x.add_mutually_exclusive_group(required=True)
    how.add_argument('--organic', dest='organic', action='store_true'); how.add_argument('--paid', dest='organic', action='store_false')
    r.add_parser('show')
    top.add_parser('learn'); top.add_parser('lifecycle'); top.add_parser('roi')
    x = top.add_parser('link'); x.add_argument('item'); x.add_argument('platform'); x.add_argument('--campaign', default='')
    return ap


def slot_line(s, st, pid): return f"{s['id']} · {local(st, pid, s['at']):%Y-%m-%dT%H:%M} ({(zone_of(st, pid)[0] or 'Asia/Riyadh').split('/')[-1]}) · {s['platform']} @{s['account']} · {s['item']} ({s['lang']}) · {STATES.get(s['state'], s['state'])}" + (f" · {s['campaign']}/{s['step']}" if s.get('campaign') else '') + (f" · {s['post']['url']}" if obj(s.get('post')).get('url') else '')


def run(st, pid, a):
    line = lambda s: slot_line(s, st, pid)
    act = (a.cmd, getattr(a, 'op', None))
    if act == ('campaign', 'new'):
        data, why = read_json(pathlib.Path(a.file))
        need(not why, f'{a.file}: {why}')
        print('أُنشئت الحملة: ' + new_campaign(st, pid, data)['id'])
    elif act == ('campaign', 'cancel'): print('أُلغيت: ' + cancel_campaign(st, pid, a.id)['id'])
    elif a.cmd == 'campaign':
        data = load(st, pid)
        rows = [c for c in data['campaigns'] if not getattr(a, 'id', None) or c.get('id') == a.id]
        need(rows or not getattr(a, 'id', None), f'لا حملة بهذا المعرّف: {getattr(a, "id", "")}.')
        if not rows: print('لا حملات بعد.')
        bad, live = 0, {i for i, _ in st.delivered(pid)}
        for c in rows:
            print(f"{c['id']} · {c['title']} · {c['from']} إلى {c['to']} · {c['status']}\n  الرسالة: {c['message']}")
            for s in c['steps']: print(f"  {s['n']}. {KINDS.get(s['kind'], s['kind'])} · {s['item']} · {s['role']} · {'سُلّم' if s['item'] in live else 'لم يُسلَّم'}")
            if a.op == 'check' and c['status'] != 'cancelled':
                faults = campaign_faults(st, pid, data, c)
                bad += bool(faults)
                print('\n'.join('  رفض: ' + f for f in faults) or '  سليمة.')
        return 1 if bad else 0
    elif act == ('account', 'add'): print('سُجّل: {platform} @{handle}'.format(**add_account(st, pid, a.platform, a.service, a.handle)))
    elif act == ('account', 'read') and is_export(a.file): report(st, a.file, pid, a.replace)
    elif act == ('account', 'read'): print('أُضيف {}، ومكرّر {}.'.format(*add_growth(st, pid, *read_results(a.file), replace=a.replace)))
    elif act == ('account', 'pull'): print('أُضيف {}، ومكرّر {}.'.format(*pull_account(st, pid, a.platform, a.days)))
    elif act == ('account', 'numbers'):
        for x in growth(st, pid):
            last = x['rows'][-1] if x['rows'] else None
            print(f"{x['platform']} @{x['handle']} · " + (f"{len(x['rows'])} قراءة، آخرها {last['at'][:16]} · {'منذ فُتح الحساب' if last['days'] is None else str(last['days']) + ' يوماً'} · {last['source']} · " + ' '.join(f'{k}={"غير متاح" if v is None else v}' for k, v in last['metrics'].items()) + (f" · من {len(last['countries'])} دولة، ومجموعها {sum(last['countries'].values())}" if last.get('countries') else '') if last else 'لا قراءة بعد'))
    elif a.cmd == 'account':
        rows = load(st, pid)['accounts']
        for r in rows: print(f"{r['platform']} @{r['handle']} · {'مؤكّد' if not account_faults(st, pid, r['platform'], txt(r['handle'])) else 'لم يعد مؤكّداً'} · الخدمة: {r.get('service') or 'لا يوجد'}")
        for p, name, state in ((p, *r) for p, l in registered(st, pid).items() for r in l):
            if all(r['platform'] != p for r in rows): print(f'{p} @{name} · {state} في channels.json، وليس في التقويم')
        if not rows: print('لا حساب في تقويم المشروع بعد.')
    elif a.cmd == 'when':
        w = when(st, pid, a.platform, a.kind)
        print(f"{w['at']} ({w['zone']}، من {w['zoneFrom']})\nالسبب: {w['why']}\nحدوده: " + ' '.join(w['limits']))
    elif act == ('slot', 'add'):
        s, notes = add_slot(st, pid, a.item, a.platform, a.at, a.lang, a.campaign, a.step)
        print('حُجز: ' + line(s))
        for n in notes: print('  إنذار: ' + n)
    elif act == ('slot', 'show'): print('\n'.join(map(line, sorted(load(st, pid)['slots'], key=lambda s: s['at']))) or 'لا مواعيد بعد.')
    elif act == ('slot', 'approve'): print('اعتُمد: ' + line(approve(st, pid, a.id, a.words, a.checked)))
    elif act == ('slot', 'cancel'): print('أُلغي: ' + line(cancel(st, pid, a.id, a.checked)))
    elif act == ('slot', 'published'): print('قُيّد: ' + line(published(st, pid, a.id, a.url, a.at, words=a.words)))
    elif a.cmd == 'send':
        got = send(st, pid, a.id, a.live)
        print(json.dumps(got, ensure_ascii=False, indent=1, default=str) if got['dry'] else f"وصل إلى الخدمة: {got['post']}")
    elif act == ('results', 'add'): print('أُضيف {}، ومكرّر {}.'.format(*add_results(st, pid, *read_results(a.file), replace=a.replace)))
    elif act == ('results', 'pull'): print('أُضيف {}، ومكرّر {}.'.format(*pull(st, pid, a.id, a.organic)))
    elif a.cmd == 'results':
        rows = load(st, pid)['results']
        for r in rows: print(f"{r['at'][:16]} · {r['platform']} · {r['item'] or obj(r.get('post')).get('url')} · عمرها {r['ageHours']:g} ساعة · {r['source']} · {'عضوي' if r['organic'] else 'مدفوع' if r['organic'] is False else 'لا نعرف إن موِّل'} · " + ' '.join(f'{k}={"غير متاح" if v is None else v}' for k, v in r['metrics'].items()))
        if not rows: print('لا قراءات بعد.')
    elif a.cmd == 'lifecycle': show_life(st, [pid])
    elif a.cmd == 'roi': show_roi(st, [pid])
    elif a.cmd == 'link': print(link(st, pid, a.item, a.platform, a.campaign))
    elif a.cmd == 'learn':
        got = learn(st, pid)
        print(f"{got['readings']} قراءة، منها {got['posts']} منشوراً صالحاً للمقارنة.")
        for r in got['top']: print(f"  الأعلى في {MEASURES[r['measure']]}: {r['item']} · {r['platform']} · عند {r['window']}: {r['value']:g}" + (f" · {r['times']:g} من وسيط بقية منشورات الحساب" if r['times'] else ''))
        for r in got['findings'] + [r for r in got['loved'] if r['enough']]: print(f"  {MEASURES[r['measure']]} · {FIELDS[r['field']]} «{r['value']}» · {r['platform']} · {KINDS.get(r['kind'], r['kind'])} · عند {r['window']}: " + (f"{r['multiple']} من وسيط البقية ({r['n']} مقابل {r['rest']}). {r['reason']}." if r['enough'] else r['reason'] + '.'))
        e = got['experiment']
        print(f"التجربة التالية: {e['variable']} وحده، «{e['a']}» مقابل «{e['b']}». يبقى ثابتاً: {'، '.join(e['fixed'])}.\n  ينقص: " + '، '.join(f'{v} {n}' for v, n in e['need'].items()) + f". تُقرأ {e['measure']} عند {e['window']}. {e['why']}")
    return 0


def main(argv, st=None):
    """يناديها publish.py. يخرج بـ1 عند الرفض و2 عند خطأ في الأمر."""
    st = st or publish.Studio()
    try:
        if argv[:1] in (['lifecycle'], ['roi']):
            (show_life if argv[0] == 'lifecycle' else show_roi)(st, argv[1:2] or st.projects()); return 0
        if argv[:1] == ['report']:
            ap = argparse.ArgumentParser(prog='publish.py report'); ap.add_argument('file'); ap.add_argument('--replace', action='store_true'); a = ap.parse_args(argv[1:])
            report(st, a.file, replace=a.replace); return 0
        if argv[:1] == ['sent']:
            ap = argparse.ArgumentParser(prog='publish.py sent'); ap.add_argument('file', nargs='?'); ap.add_argument('--seen', default=''); ap.add_argument('--until'); ap.add_argument('--project'); ap.add_argument('--platform'); a = ap.parse_args(argv[1:])
            need(bool(a.file) != bool(a.seen), 'ملف سجل الخدمة، أو --seen بكلام المالك.')
            if a.seen: print('صار منشوراً بكلام المالك: ' + '، '.join(f'{p} {n}' for p, n in seen(st, a.seen, a.until, a.project, a.platform).items())); return 0
            rows, why = read_json(pathlib.Path(a.file)); need(not why, f'{a.file}: {why}'); took, bad = sent(st, seq(rows))
            for p, (n, twice) in took.items(): print(f'{p}: قُيّد {n} ومكرّر {twice}')
            if bad: raise Refused(*bad)
            return 0
        if argv[:1] == ['calendar']:
            ap = argparse.ArgumentParser(prog='publish.py calendar')
            ap.add_argument('project', nargs='?'); ap.add_argument('--days', type=int, default=45); ap.add_argument('--json', action='store_true')
            a = ap.parse_args(argv[1:])
            got = calendar(st, a.project)
            print(json.dumps(got, ensure_ascii=False, default=str)) if a.json else show_calendar(got, a.days)
            return 0
        home(st, argv[0])
        return run(st, argv[0], parser().parse_args(argv[1:]))
    except Refused as e:
        for w in e.why: print('رفض: ' + w)
        return 1
    except ValueError as e:
        print('رفض: ' + str(e))
        return 1


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main(sys.argv[1:]) if len(sys.argv) > 1 else __doc__)
