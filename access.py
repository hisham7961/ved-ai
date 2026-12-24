"""مركز الوصول: لأي مشروع ينتمي الرابط أو التطبيق، وماذا يجوز لنا فيه، وماذا تغيّر.

    python3 access.py which https://example.org/a      لأي مشروع: رابط أو نطاق أو معرّف حزمة أو ملف
    python3 access.py add demo https://example.org/     يسجّل هدفاً. وملف APK يُنسخ محلياً وتُقرأ هويته
    python3 access.py seed                              يسجّل أهداف المشاريع من family.json وchannels.json بلا شبكة
    python3 access.py status [demo]                     الأهداف والأذون وآخر خريطة
    python3 access.py grant demo admin 3 --do draft,schedule --words "كلام المالك حرفياً" --for 7d
    python3 access.py revoke demo g1
    python3 access.py off demo admin                    يوقف هدفاً، وon يعيده
    python3 access.py use demo admin publish            قبل التنفيذ مباشرة: يسأل الصلاحية ويستهلك موافقة المستوى ٤
    python3 access.py explore demo site                 يمسح الموقع ويحفظ خريطته ويقارنها بالسابقة
    python3 access.py changes demo [site]
    python3 access.py app FILE.apk                      هوية ملف APK بلا تثبيت ولا تشغيل
    python3 access.py app --play com.example.app [--project demo]    ما تعرضه صفحة Google Play العامة
    python3 access.py app --apple com.example.app [--project demo]   ما تعرضه صفحة App Store العامة
    python3 access.py doctor [--local]                  ما تدعمه هذه البيئة الآن، وهل يفتح كل موقع

القرار كله في allowed() ويستورده الجميع: ما لم يُسمح به صراحةً مرفوض، وكل سؤال يُكتب في access.log.jsonl بلا محتوى.
"""
import argparse, contextlib, datetime as dt, fcntl, hashlib, html, json, os, re, shutil, struct, sys, time, urllib.error, urllib.request, zipfile
from collections import namedtuple
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import backup, board, studio, team

LEVELS = {1: 'المشاهدة والاستكشاف', 2: 'التصوير والاختبار', 3: 'تنفيذ العمليات المصرح بها', 4: 'الإدارة المتقدمة بموافقة خاصة'}
NEEDS = {'open': 1, 'read': 1, 'map': 1, 'insights': 1, 'status': 1,
         'shot': 2, 'record': 2, 'click': 2, 'fill': 2, 'login': 2, 'install': 2, 'test': 2,
         'draft': 3, 'upload': 3, 'schedule': 3, 'publish': 3, 'edit': 3, 'create': 3, 'cancel': 3,
         'delete': 4, 'settings': 4, 'users': 4, 'billing': 4, 'permissions': 4, 'export': 4}
NEVER = {'purchase', 'message', 'reply', 'comment', 'ads', 'bypass'}      # محظورات المالك الدائمة، لا يفتحها إذن في الملف
KINDS, LOGINS, STATUS = ('site', 'dashboard', 'app', 'api'), ('none', 'env', 'owner-device', 'oauth'), ('open', 'needs-login', 'blocked', 'off')
PUBLIC = 'توجيه المالك ٢٠٢٦-١٢-٢٣: صفحات عامة بلا دخول، GET وحده'
DAY = dt.timedelta(hours=24)
Decision = namedtuple('Decision', 'ok why grant')
BAD = (ValueError, KeyError, TypeError, AttributeError, OSError, argparse.ArgumentTypeError)


# ---- الملفات

def home(project):
    return board.state() / studio.slug(project)


def load(project):
    d = board.read(home(project) / 'access.json', None)
    if d is None: raise ValueError(f'المشروع «{project}» بلا access.json. سجّل هدفاً له: access.py add {project} URL')
    if d.get('project') != project: raise ValueError(f'ملف access.json في «{project}» يخصّ مشروعاً آخر. لا يُنقل بين المشاريع')
    return d


@contextlib.contextmanager
def edit(project, name='access.json'):
    """قراءة وتعديل وكتابة تحت قفل واحد، فلا يمحو أمر ما كتبه أمر، ولا تُستهلك موافقة مرتين."""
    here = home(project)
    if not any((here / f).is_file() for f in ('board.json', 'family.json', 'access.json')):
        raise ValueError(f'لا مشروع باسم «{project}» في الذاكرة. أنشئه أولاً: python3 board.py init {project} --name "الاسم"')
    fd = os.open(here, os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        d = load(project) if name == 'access.json' and (here / name).exists() else \
            board.read(here / name, {'version': 1, 'project': project, 'targets': [], 'grants': []} if name == 'access.json' else {'version': 1, 'apps': []})
        before = json.dumps(d, ensure_ascii=False)
        yield d
        if json.dumps(d, ensure_ascii=False) != before or not (here / name).exists(): board.write(here / name, d)
    finally:
        os.close(fd)


def find(data, target):
    t = next((x for x in data['targets'] if x['id'] == target), None)
    if t is None: raise ValueError(f'لا هدف باسم «{target}» في {data["project"]}. الموجود: ' + ('، '.join(x['id'] for x in data['targets']) or 'لا شيء'))
    return t


# ---- الصلاحيات

def spoiled(g, at):
    """لماذا لا يصلح هذا الإذن الآن؟ فارغ يعني أنه يصلح. يُفحص عند كل سؤال لأن الملف قد يُكتب بيد."""
    if g.get('level') not in LEVELS: return 'مستواه غير معروف'
    if len(re.findall(r'\w', str(g.get('words') or ''))) < 3: return 'بلا كلام المالك'
    acts = g.get('actions') or []
    if not isinstance(acts, list) or any(a not in NEEDS or NEEDS[a] > g['level'] for a in acts): return 'فيه فعل غير معروف أو أعلى من مستواه'
    if g['level'] >= 3 and not acts: return 'لا يسمّي الأفعال المأذونة'
    if g.get('revoked'): return 'سُحب'
    if g.get('used'): return 'استُهلك، فهو لمرة واحدة'
    if not g.get('at') or not g.get('until'): return 'بلا وقت بداية أو نهاية'
    born, end = (dt.datetime.fromisoformat(board.iso(g[k])) for k in ('at', 'until'))
    if at < born: return 'لم يبدأ بعد'
    if at >= end: return 'انتهى'
    if g['level'] == 4 and (len(acts) != 1 or end - born > DAY): return 'موافقة المستوى ٤ لفعل واحد ولمدة ٢٤ ساعة على الأكثر'
    return ''


def covers(g, action):
    """المستويان ٣ و٤ يسمحان بما كُتب وحده. ١ و٢ يسمحان بما دونهما، إلا إن حُدّدت أفعال."""
    return action in g['actions'] if g.get('actions') else g.get('level') in (1, 2) and NEEDS[action] <= g['level']


def judge(project, target, action, at):
    no = lambda why: Decision(False, why, '')
    if action in NEVER: return no(f'«{action}» محظور دائماً بقرار المالك، ولا يفتحه إذن')
    if action not in NEEDS: return no('فعل غير معروف. المعروف: ' + '، '.join(NEEDS))
    data = load(project); t = find(data, target)
    if t.get('status') not in STATUS: return no(f'حال الهدف «{target}» غير معروف، والشكّ رفض')
    if len({g.get('id') for g in data.get('grants', [])}) != len(data.get('grants', [])): return no('رقم إذن مكرّر في الملف: صحّحه أولاً')
    if t.get('status') == 'off': return no(f'الهدف «{target}» موقوف')
    if t.get('status') == 'blocked' and action not in ('open', 'status'): return no(f'الموقع ردّ على «{target}» بالمنع، فيُترك كما هو')
    if t['kind'] == 'site' and t['login']['method'] == 'none' and NEEDS[action] <= 2 and action not in ('login', 'install'):
        return Decision(True, PUBLIC, '')
    at = dt.datetime.fromisoformat(at.replace('Z', '+00:00')) if isinstance(at, str) else at or board.now()
    if at.tzinfo is None: raise ValueError('الوقت بلا منطقة زمنية')
    old = ''
    for g in reversed(data.get('grants', [])):
        if g.get('target') != target or g.get('level') not in LEVELS or not covers(g, action): continue
        why = spoiled(g, at)
        if not why: return Decision(True, f'إذن المالك {g["id"]} · المستوى {g["level"]}', g['id'])
        old = old or f'الإذن {g["id"]}: {why}. '
    return no(f'{old}«{action}» يحتاج المستوى {NEEDS[action]} ({LEVELS[NEEDS[action]]}) على {project}/{target}. اطلبه من المالك وسجّل كلامه بـ grant')


def note(project, target, action, result, gid=''):
    """سطر واحد بلا محتوى: ما ليس معرّفاً سليماً يُكتب «?» فلا يتسرّب إلى السجل نصّ أُرسل خطأً."""
    safe = lambda v, ok: v if ok else '?'
    row = dict(at=board.now().isoformat(), target=safe(target, isinstance(target, str) and re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,59}', target)),
               action=safe(action, isinstance(action, str) and (action in NEEDS or action in NEVER)), result=result, grant=gid)
    f = home(project) / 'access.log.jsonl'
    if f.is_symlink(): raise ValueError('سجل الوصول رابط رمزي')
    with f.open('a', encoding='utf-8') as out: out.write(json.dumps(row, ensure_ascii=False) + '\n')


def settle(project, target, action, d, done='ok'):
    try:
        if home(project).is_dir(): note(project, target, action, done if d.ok else 'no', d.grant)
    except BAD as e:
        if d.ok: return Decision(False, f'لا إذن بلا أثر: تعذّر كتابة سجل الوصول ({type(e).__name__})', '')
    return d


def allowed(project, target, action, *, at=None):
    """السؤال الوحيد قبل أي فعل. الشكّ رفض: ملف تالف أو مشروع غريب أو وقت غير سليم كلها «لا»."""
    try: d = judge(project, target, action, at)
    except BAD as e: d = Decision(False, str(e) or type(e).__name__, '')
    return settle(project, target, action, d)


def use(project, target, action):
    """يُستدعى قبل التنفيذ مباشرة. موافقة المستوى ٤ تُعلَّم مستهلكة هنا ولو فشل التنفيذ بعدها."""
    try:
        with edit(project) as data:
            d = judge(project, target, action, None)
            if d.ok and d.grant:
                g = next(x for x in data['grants'] if x['id'] == d.grant)
                if g['level'] == 4: g['used'] = board.now().isoformat()
    except BAD as e: d = Decision(False, str(e) or type(e).__name__, '')
    return settle(project, target, action, d, 'used')


def grant(project, target, level, words, actions=(), until=None):
    words = board.clean(words, 600)
    if backup.leaks(words, backup.hidden()) or backup.says_password(words): raise ValueError('في كلام المالك ما يشبه مفتاحاً أو كلمة سر. احذف القيمة واكتب الباقي')
    now = board.now()
    with edit(project) as d:
        find(d, target)
        g = dict(id=f'g{1 + max([int(m[1]) for x in d["grants"] if (m := re.fullmatch(r"g([0-9]+)", str(x.get("id"))))], default=0)}', target=target, level=level, actions=list(dict.fromkeys(actions)), words=words, at=now.isoformat(),
                 until=board.iso(until) if until else (now + (DAY if level == 4 else 30 * DAY)).isoformat())
        hit = [a for a in g['actions'] if a in NEVER]
        if hit: raise ValueError(f'محظور دائماً بقرار المالك: {"، ".join(hit)}. لا يُكتب في إذن')
        why = spoiled(g, now)
        if why: raise ValueError(f'رُفض الإذن: {why}' + ('. انقل عبارته من المحادثة حرفياً في --words' if 'كلام' in why else ''))
        if level == 4 and NEEDS[g['actions'][0]] < 4: raise ValueError(f'«{g["actions"][0]}» لا يحتاج المستوى ٤. سجّله بمستواه {NEEDS[g["actions"][0]]}')
        if level == 4 and any(o['level'] == 4 and (o['target'], o['actions'], o['words']) == (target, g['actions'], words) for o in d['grants']):
            raise ValueError('هذه الموافقة سُجّلت من قبل بالكلام نفسه، والمستوى ٤ لمرة واحدة. تلزم موافقة جديدة من المالك')
        d['grants'].append(g)
    return g


def switch(project, target, on):
    """يوقف هدفاً أو يعيده. لا يفتح ما يحتاج دخولاً: يعود إلى «يحتاج دخولاً»."""
    with edit(project) as d:
        t = find(d, target); t['status'] = 'off' if not on else 'open' if t['login']['method'] == 'none' else 'needs-login'
    return t['status']


def revoke(project, gid):
    with edit(project) as d:
        g = next((x for x in d['grants'] if x['id'] == gid), None)
        if g is None: raise ValueError(f'لا إذن برقم «{gid}» في {project}')
        g.setdefault('revoked', board.now().isoformat())
    return g


# ---- لأي مشروع

SOCIAL = {'instagram.com', 'facebook.com', 'tiktok.com', 'youtube.com', 'x.com', 'twitter.com', 'linkedin.com', 'snapchat.com'}
PACKAGE = r'[A-Za-z]\w*(?:\.[A-Za-z]\w*)+'


def key(url):
    """ما يميّز صاحب الرابط: النطاق، إلا في المنصات العامة فالحساب أو التطبيق."""
    u = urlsplit(url); host = re.sub(r'^(www|m)\.', '', (u.hostname or '').lower()); parts = [p for p in u.path.split('/') if p]
    if host == 'play.google.com': return 'app:' + ''.join(parse_qs(u.query).get('id', []))[:200]
    if host in ('apps.apple.com', 'itunes.apple.com'): return 'apple:' + ''.join(re.findall(r'/id(\d+)', u.path)[:1])
    if host not in SOCIAL: return host
    who = ''.join(parse_qs(u.query).get('id', [])) if parts[:1] == ['profile.php'] else '/'.join(parts[:2 if parts[:1] and parts[0] in ('channel', 'c', 'user', 'company', 'in', 'add') else 1])
    return f'{host}/{who.lower()}'


def known():
    """{مشروع: {مفتاح: من أين عرفناه}} من ملفات الذاكرة وحدها."""
    out = {}
    for here in sorted(p for p in board.state().iterdir() if p.is_dir() and not p.is_symlink()) if board.state().is_dir() else []:
        fam, ch, acc, apps = (board.read(here / f, {}) for f in ('family.json', 'channels.json', 'access.json', 'apps.json')); rows = {}
        def put(url, why):
            if isinstance(url, str) and url.strip():
                k = key(url if '://' in url else 'https://' + url)
                if k and not k.endswith((':', '/')): rows.setdefault(k, why)
        if not isinstance(fam, dict) or not isinstance(ch, dict): continue
        put(fam.get('url'), 'family.json · url')
        for s in ('play', 'apple'): put((fam.get('apps') or {}).get(s), f'family.json · apps.{s}')
        for s in ('website', 'store', 'ios'): put(ch.get(s), f'channels.json · {s}')
        for a in ch.get('accounts', []): put(a.get('url'), f'channels.json · {a.get("platform")} ({a.get("status")})')
        for t in acc.get('targets', []):
            for h in t.get('hosts', []):
                if t['kind'] != 'app': put(h, f'access.json · {t["id"]}')
            put(t.get('url'), f'access.json · {t["id"]}')
            if t.get('package'): rows.setdefault('app:' + t['package'], f'access.json · {t["id"]}')
        for a in apps.get('apps', []):
            rows.setdefault('app:' + a['package'], 'apps.json')
            for b in a.get('builds', []):
                rows.setdefault('file:' + b['sha256'], 'apps.json · الملف نفسه')
                for c in b.get('certSha256', []): rows.setdefault('cert:' + c, f'apps.json · شهادة {a["package"]}')
        if rows: out[here.name] = rows
    return out


def which(thing, seen=None):
    """يذكر كل المشاريع المطابقة ولا يختار بينها. near ما يوحي ولا يُثبت: نطاق أب أو فرعي أو شهادة التوقيع نفسها."""
    rows, near, thing = known(), {}, str(thing).strip(); f = Path(thing).expanduser()
    pick = lambda ks: {p: next(r[k] for k in ks if k in r) for p, r in rows.items() if any(k in r for k in ks)}
    if '://' not in thing and f.is_file():
        inside = next((f.resolve().relative_to(root).parts[0] for root in (board.state().resolve(), (studio.meter.STATE / 'projects').resolve()) if f.resolve().is_relative_to(root) and f.resolve() != root), '')
        if inside in rows: return dict(kind='file', exact={inside: 'مكانه داخل مجلد المشروع'}, near={})
        if f.suffix.lower() != '.apk': raise ValueError('الملف خارج مجلدات المشاريع ولا يحمل هوية تُقرأ. يُعرف من محتواه: رابط، أو نطاق، أو ملف APK')
        a = seen or app(f)
        return dict(kind='apk', exact=pick(['app:' + a['package'], 'file:' + a['sha256']]), near=pick(['cert:' + c for c in a['certSha256']]))
    if '://' in thing: ks = [key(thing)]
    elif re.fullmatch(r'[\w.@-]+\.[\w-]+(/\S*)?', thing): ks = ['app:' + thing, key('https://' + thing)]
    else: raise ValueError('ليس رابطاً ولا نطاقاً ولا معرّف حزمة ولا ملفاً موجوداً: ' + thing[:80])
    exact, host = pick(ks), ks[-1]
    if not exact and '/' not in host and ':' not in host:
        for p, r in rows.items():
            for k, why in r.items():
                if '/' in k or ':' in k: continue
                if host.endswith('.' + k): near[p] = f'النطاق فرع من {k} · {why}'
                elif k.endswith('.' + host): near.setdefault(p, f'له فرع مسجّل {k} · {why}')
    return dict(kind='link', exact=exact, near=near)


# ---- تسجيل الأهداف

def names(url):
    h = urlsplit(url).hostname.lower(); bare = h.removeprefix('www.')
    return [h, bare] if h != bare else [h, 'www.' + h] if h.count('.') == 1 else [h]


def address(url):
    if not url.startswith(('http://', 'https://')) and re.search(r'\.(?:apk|xapk|apkm|apks|aab|ipa)$', url, re.I): raise ValueError('الملف غير موجود في هذا المسار: ' + url)
    try: team.validate_url(url)
    except ValueError: raise ValueError('رابط غير نظيف: https وحده، بلا اسم دخول ولا رمز أو مفتاح داخله') from None
    host = urlsplit(url).hostname or ''
    if not re.fullmatch(r'(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]+', host.lower()) or host.lower().endswith(('.local', '.internal', '.localhost')):
        raise ValueError('العنوان ليس نطاقاً عاماً: ' + host)
    return url


def owner(project, found, why):
    """سبب الإسناد، أو رفض. مشروع آخر أو أكثر من احتمال أو لا شيء: لا نخمّن، والسبب يُكتب بيد من يعرف."""
    exact, near = found['exact'], found['near']; others = [p for p in exact if p != project]
    if project in exact: return exact[project] + (f' · يشترك فيه {len(others)} غيره: ' + '، '.join(others) if others else '') + (f' · {why}' if why else '')
    if why: return why + (f' · مسجّل أيضاً عند: {"، ".join(others)}' if others else '')
    if others: raise ValueError(f'هذا مسجّل لمشروع آخر: {"، ".join(others)}. إن كان لـ{project} فعلاً فأعد الأمر ومعه --why "السبب"')
    if list(near) == [project]: return near[project]
    raise ValueError((f'يحتمل أكثر من مشروع: {"، ".join(near)}' if near else 'لا شيء في الذاكرة يربطه بمشروع') + f'. أكّد أنه لـ{project} بـ --why "السبب"')


def target(data, kind, url='', package='', *, id='', name='', belongs='', login='none', status='open', notes=''):
    """يضيف هدفاً أو يرجّع الموجود نفسه. (الهدف، هل أُضيف؟)"""
    same = next((t for t in data['targets'] if (t.get('url') or '').rstrip('/') == url.rstrip('/') and url or package and t.get('package') == package), None)
    if same: return same, False
    base = studio.slug(id or kind); used = {t['id'] for t in data['targets']}
    if id and id in used: raise ValueError(f'المعرّف «{id}» مستعمل في {data["project"]}. اختر غيره بـ --id')
    n = next(x for x in [base] + [f'{base}-{i}' for i in range(2, 999)] if x not in used)
    label = {'site': 'الموقع', 'dashboard': 'لوحة التحكم', 'app': 'التطبيق', 'api': 'الواجهة البرمجية'}[kind]
    t = dict(id=n, kind=kind, name=board.clean(name or label, 80), url=url, package=package, hosts=names(url) if url and kind != 'app' else [], belongs=board.clean(belongs, 400),
             login=dict(method=login, twoFactor=None), status=status, added=board.now().date().isoformat(), notes=board.clean(notes, 300))
    data['targets'].append(t); return t, True


def add(project, thing, *, id='', name='', kind='', why='', login='', source=''):
    with edit(project): pass                                # المشروع موجود وملفه سليم قبل أي نسخ
    if '://' not in thing and Path(thing).expanduser().is_file(): return build(project, Path(thing).expanduser(), why=why, source=source, name=name)
    address(thing); k = key(thing); belongs = owner(project, which(thing), why)
    if k.split('/')[0] in SOCIAL: raise ValueError('حساب تواصل: مكانه channels.json في المشروع، لا أهداف الوصول')
    store = k.startswith(('app:', 'apple:'))
    if store and k.endswith(':'): raise ValueError('رابط متجر بلا معرّف تطبيق')
    if not kind: kind = 'app' if store else 'dashboard' if re.search(r'(^https://|[./])(admin|dashboard|panel|cpanel|console|wp-admin|login)([./]|$)', thing) else 'site'
    if kind not in KINDS or (login or 'none') not in LOGINS: raise ValueError(f'النوع أحد {KINDS}، والدخول أحد {LOGINS}')
    login = login or ('env' if kind == 'dashboard' else 'none')
    with edit(project) as d:
        return target(d, kind, thing, k[4:] if k.startswith('app:') else '', id=id or ('app-ios' if k.startswith('apple:') else ''), name=name, belongs=belongs, login=login,
                      status='needs-login' if login != 'none' else 'open')


def record(data, package, name=''):
    a = next((x for x in data['apps'] if x['package'] == package), None)
    if a is None:
        a = dict(package=package, name='', store=dict(url='', version='', updated='', publisher='', checkedAt=''), builds=[]); data['apps'].append(a)
    a['name'] = a['name'] or board.clean(name, 80); return a


def build(project, file, *, why='', source='', name=''):
    """يحفظ ملف APK محلياً باسم فيه بصمته، ويسجّل هويته. شهادة غير شهادة ما سبق تُرفض: قد لا يكون الناشر نفسه."""
    if not source.strip(): raise ValueError('من أين الملف؟ أعد الأمر ومعه --from "المالك" أو رابط مصدره الرسمي')
    a = app(file); belongs = owner(project, which(file, a), why)
    with edit(project, 'apps.json') as d:
        r = record(d, a['package'], name or a['name']); old = [b for b in r['builds'] if b['certSha256']]
        if any(b['sha256'] == a['sha256'] for b in r['builds']): fresh = False
        else:
            if old and not set(old[-1]['certSha256']) & set(a['certSha256']) and not why:
                raise ValueError('شهادة التوقيع تختلف عن الإصدار المسجّل قبله. لا تثبّته حتى يؤكّد المالك مصدره، ثم أعد الأمر ومعه --why')
            folder = studio.project_dir(project) / 'apk'; folder.mkdir(parents=True, exist_ok=True)
            keep = folder / f'{a["package"]}-{a["versionCode"]}-{a["sha256"][:12]}.apk'
            if not keep.exists():
                tmp = keep.with_suffix('.part'); shutil.copyfile(file, tmp); tmp.replace(keep); keep.chmod(0o600)
            r['builds'].append({**{k: a[k] for k in ('sha256', 'bytes', 'versionName', 'versionCode', 'minSdk', 'targetSdk', 'certSha256', 'permissions', 'debuggable', 'issues')},
                                'file': keep.name, 'from': board.clean(source, 300), 'at': board.now().isoformat()}); fresh = True
    with edit(project) as d: t, _ = target(d, 'app', package=a['package'], name=name or a['name'], belongs=belongs)
    return t, fresh


def seed(projects=None):
    """أهداف كل مشروع له family.json، من الذاكرة وحدها. ما سُجّل لا يُكرَّر ولا يُمسّ."""
    out = {}
    for f in sorted(board.state().glob('*/family.json')):
        p = f.parent.name
        if projects and p not in projects: continue
        fam, ch = board.read(f, {}), board.read(f.parent / 'channels.json', {}); shops = fam.get('apps') or {}
        with edit(p) as d:
            def put(kind, url, why, **k):
                if not url: return False
                url = address(url if '://' in url else f'https://{url}/')
                return target(d, kind, url, key(url)[4:] if key(url).startswith('app:') else '', belongs=why, notes='سُجّل من ملفات المشروع ولم يُفتح', **k)[1]
            site, web = fam.get('url') or '', ch.get('website') or ''
            same = web and site and key(web) == key('https://' + site.removeprefix('https://'))
            new = [put('site', web if same or not site else site, 'family.json · url' if site else 'channels.json · website')]
            if web and site and not same: new.append(put('site', web, 'channels.json · website'))
            play = shops.get('play') or ch.get('store') or ''
            new += [put('app', play, 'family.json · apps.play' if shops.get('play') else 'channels.json · store', name=shops.get('playName', '')),
                    put('app', shops.get('apple') or ch.get('ios') or '', 'family.json · apps.apple' if shops.get('apple') else 'channels.json · ios', id='app-ios', name=shops.get('appleName', ''))]
            out[p] = (sum(new), len(d['targets']))
        if key(play).startswith('app:') and len(key(play)) > 4:
            with edit(p, 'apps.json') as d:
                r = record(d, key(play)[4:], shops.get('playName', '')); r['store']['url'] = r['store']['url'] or play
    return out


# ---- الاستكشاف والتغيّر

def maps(project, tid):
    return sorted((home(project) / 'access' / studio.slug(tid)).glob('map-*.json'), key=lambda p: p.stem)


def mark(project, tid, code):
    """حال الهدف من ردّ الموقع نفسه: ٤٠١ يطلب دخولاً، ٤٠٣ منع نتركه، و٢٠٠ مفتوح."""
    new = {401: 'needs-login', 403: 'blocked'}.get(code) or ('open' if 200 <= code < 300 else '')
    with edit(project) as d:
        t = find(d, tid)
        if new and t['status'] != 'off' and not (new == 'open' and t['login']['method'] != 'none'): t['status'] = new


def explore(project, tid, *, pages=40, depth=3, viewport='mobile', delay=1.0, log=print):
    for action in ('map', 'shot'):
        d = allowed(project, tid, action)
        if not d.ok: raise ValueError(d.why)
    t = find(load(project), tid); sess = None
    if t['kind'] not in ('site', 'dashboard'): raise ValueError(f'«{tid}» نوعه {t["kind"]}، والاستكشاف للمواقع واللوحات')
    address(t['url'])
    if t['login']['method'] != 'none':
        d = allowed(project, tid, 'login')
        if not d.ok: raise ValueError(d.why)
        from tools import vault
        sess = vault.load(project, tid)
        if not sess: raise ValueError('الهدف يحتاج دخولاً ولا جلسة محفوظة له. راجع docs/Secrets.md')
    try: from tools import explore as explorer
    except ImportError: raise ValueError('tools/explore.py غير موجود في هذه النسخة') from None
    stamp = board.now().strftime('%Y%m%d-%H%M'); folder = home(project) / 'access' / tid
    stamp = next(s for s in [stamp] + [f'{stamp}-{i}' for i in range(2, 99)] if not (folder / f'map-{s}.json').exists())
    m = explorer.crawl(t['url'], t['hosts'], pages=pages, depth=depth, shots=studio.project_dir(project) / 'access' / tid / stamp, viewport=viewport, state=sess, delay=delay, log=log)
    first = m['pages'][0]['status'] if m.get('pages') else 0
    if first: mark(project, tid, first)
    if not any(200 <= (p.get('status') or 0) < 400 for p in m.get('pages', [])):
        raise ValueError(f'لم تُفتح أي صفحة (رد {first or "لا رد"})، فلم تُحفظ خريطة ولم تُقارن: {"، ".join(map(str, m.get("issues", [])))[:200]}')
    if backup.leaks(json.dumps(m, ensure_ascii=False), backup.hidden()): raise ValueError('في الخريطة ما يشبه مفتاحاً أو رمز جلسة، فلم تُحفظ')
    alike = lambda o: all(o.get(k) == m.get(k) for k in ('start', 'viewport', 'limits'))
    old = next((f for f in reversed(maps(project, tid)) if alike(board.read(f, {}))), None)
    new = folder / f'map-{stamp}.json'; board.write(new, m)
    if old is None: return new, None
    diff = explorer.compare(board.read(old, {}), m); row = dict(at=board.now().isoformat(), old=old.name, new=new.name, **diff)
    if len(m['pages']) >= pages: row['capped'] = True       # الحدّ بلغ منتهاه، فالزائد والناقص قد يكونان من ترتيب المسح
    if any(diff[k] for k in ('added', 'removed', 'changed')):
        with (folder / 'changes.jsonl').open('a', encoding='utf-8') as f: f.write(json.dumps(row, ensure_ascii=False) + '\n')
    return new, row


def changes(project, tid=''):
    out = []
    for f in sorted((home(project) / 'access').glob(f'{studio.slug(tid) if tid else "*"}/changes.jsonl')):
        out += [dict(json.loads(line), target=f.parent.name) for line in f.read_text(encoding='utf-8').splitlines() if line.strip()]
    return sorted(out, key=lambda r: r['at'])


# ---- هوية ملف APK

NAMES = {0x01010001: 'label', 0x01010003: 'name', 0x0101000f: 'debuggable', 0x0101020c: 'minSdkVersion', 0x01010270: 'targetSdkVersion',
         0x0101021b: 'versionCode', 0x0101021c: 'versionName', 0x01010576: 'versionCodeMajor'}


def strings(b, at):
    n, _, flags, start = struct.unpack_from('<4I', b, at + 8); head = struct.unpack_from('<H', b, at + 2)[0]; out = []
    def size(i, wide):                                      # الطول في وحدة أو وحدتين بحسب أعلى بت
        a = struct.unpack_from('<H' if wide else '<B', b, i)[0]; top = 0x8000 if wide else 0x80; step = 2 if wide else 1
        return (((a & (top - 1)) << (16 if wide else 8)) | struct.unpack_from('<H' if wide else '<B', b, i + step)[0], i + 2 * step) if a & top else (a, i + step)
    for k in range(min(n, 200_000)):
        i = at + start + struct.unpack_from('<I', b, at + head + 4 * k)[0]
        if flags & 0x100: _, i = size(i, False); z, i = size(i, False); out.append(b[i:i + z].decode('utf-8', 'replace'))
        else: z, i = size(i, True); out.append(b[i:i + 2 * z].decode('utf-16-le', 'replace'))
    return out


def tags(b):
    """عناصر AndroidManifest الثنائي: (اسم العنصر، {الخاصية: قيمتها}). الخاصية تُعرف برقمها لا باسمها، فالاسم قد يُحذف."""
    kind, head, total = struct.unpack_from('<HHI', b, 0)
    if kind != 3: raise ValueError('AndroidManifest ليس بالصيغة الثنائية')
    i, words, ids = head, [], []
    while i + 8 <= min(total, len(b)):
        kind, _, size = struct.unpack_from('<HHI', b, i)
        if size < 8: raise ValueError('AndroidManifest تالف')
        if kind == 1: words = strings(b, i)
        elif kind == 0x180: ids = struct.unpack_from(f'<{(size - 8) // 4}I', b, i + 8)
        elif kind == 0x102:
            tag, start, step, count = struct.unpack_from('<IHHH', b, i + 20); got = {}
            for k in range(count):
                _, name, raw, _, _, sort, value = struct.unpack_from('<IIIHBBI', b, i + 16 + start + k * step)
                label = NAMES.get(ids[name]) if name < len(ids) and ids[name] else words[name]
                if label: got.setdefault(label, words[value] if sort == 3 else value != 0 if sort == 0x12 else value if sort in (0x10, 0x11) else words[raw] if raw < len(words) else None)
            yield words[tag], got
        i += size


def der(b, i=0):
    """عنصر ASN.1 واحد: (الوسم، بداية قيمته، نهايتها)."""
    tag, n, i = b[i], b[i + 1], i + 2
    if n & 0x80: k = n & 0x7f; n = int.from_bytes(b[i:i + k], 'big'); i += k
    if i + n > len(b): raise ValueError('شهادة مقطوعة')
    return tag, i, i + n


def kids(b, i, end):
    out = []
    while i < end:
        tag, a, z = der(b, i); out.append((tag, i, a, z)); i = z
    return out


def pkcs7(b):
    """شهادة كل موقّع في ملف META-INF، لا سلسلة الشهادات كلها."""
    _, a, z = der(b); wrap = kids(b, a, z)[1]; _, a, z = der(b, wrap[2]); body = kids(b, a, z); certs, signers = {}, []
    for tag, _, a, z in body[3:]:
        if tag == 0xa0:
            for _, s, i, e in kids(b, a, z):
                _, i, e2 = der(b, i); f = [x for x in kids(b, i, e2) if x[0] != 0xa0]
                certs[b[f[2][1]:f[2][3]], b[f[0][1]:f[0][3]]] = b[s:e]
        elif tag == 0x31:
            for _, _, i, e in kids(b, a, z):
                sid = kids(b, i, e)[1]; f = kids(b, sid[2], sid[3])
                if len(f) == 2: signers.append((b[f[0][1]:f[0][3]], b[f[1][1]:f[1][3]]))
    return [certs[s] for s in signers if s in certs]


def chunks(b):
    i = 0
    while i + 4 <= len(b):
        n = struct.unpack_from('<I', b, i)[0]
        if i + 4 + n > len(b): raise ValueError('كتلة توقيع مقطوعة')
        yield b[i + 4:i + 4 + n]; i += 4 + n


def block(f):
    """{رقم: قيمة} من كتلة التوقيع التي تسبق فهرس الملف المضغوط. فارغ إن لم توجد."""
    f.seek(0, 2); size = f.tell(); f.seek(max(0, size - 65557)); tail = f.read(); at = tail.rfind(b'PK\5\6')
    if at < 0: raise ValueError('ليس ملفاً مضغوطاً سليماً')
    start = struct.unpack_from('<I', tail, at + 16)[0]
    if start < 32: return {}
    f.seek(start - 24); foot = f.read(24)
    if foot[8:] != b'APK Sig Block 42': return {}
    n = struct.unpack_from('<Q', foot)[0]
    if not 24 <= n <= min(start - 8, 64_000_000): raise ValueError('كتلة التوقيع تالفة')
    f.seek(start - n); b = f.read(n - 24); out, i = {}, 0
    while i + 12 <= len(b):
        z, k = struct.unpack_from('<QI', b, i)
        if z < 4 or i + 8 + z > len(b): raise ValueError('كتلة التوقيع تالفة')
        out[k] = b[i + 12:i + 8 + z]; i += 8 + z
    return out


def app(file):
    """هوية الملف كما كُتبت فيه. قراءة لا تحقّق: البصمة بصمة الشهادة المرفقة، وصحة التوقيع نفسه يفحصها نظام أندرويد عند التثبيت."""
    file, issues, signed = Path(file), [], {}
    if not zipfile.is_zipfile(file): raise ValueError(f'«{file.name}» ليس ملف APK')
    with file.open('rb') as f:
        sha = hashlib.file_digest(f, 'sha256').hexdigest(); blocks = block(f)
    with zipfile.ZipFile(file) as z:
        inside = z.namelist()
        if inside.count('AndroidManifest.xml') != 1:
            raise ValueError('حزمة AAB لا ملف APK. اطلب ملف APK عاماً' if 'BundleConfig.pb' in inside else 'أرشيف فيه عدة APK. استخرج base.apk منه' if any(n.endswith('.apk') for n in inside) else 'لا AndroidManifest واحداً في الملف، فهو تالف أو ملفّق')
        if z.getinfo('AndroidManifest.xml').file_size > 20_000_000: raise ValueError('AndroidManifest أكبر من المعقول')
        try: rows = list(tags(z.read('AndroidManifest.xml')))
        except (struct.error, IndexError) as e: raise ValueError('AndroidManifest تالف') from e
        for n in inside:
            if re.fullmatch(r'META-INF/[^/]+\.(RSA|DSA|EC)', n, re.I):
                try: signed.setdefault('v1', []).extend(pkcs7(z.read(n)))
                except (IndexError, ValueError): issues.append(f'تعذّرت قراءة شهادة {n}')
    for label, number in (('v2', 0x7109871a), ('v3', 0xf05368c0), ('v3.1', 0x1b93ad61)):
        if number not in blocks: continue
        def leaf(signer):                                   # البيانات الموقّعة: بصمات ثم شهادات، وفي v3 أرقام بعدهما ليست مقاطع
            body = chunks(next(chunks(signer))); next(body); return next(chunks(next(body)))
        try: signed[label] = [leaf(signer) for signer in list(chunks(next(chunks(blocks[number]))))]
        except (StopIteration, RuntimeError, IndexError, ValueError): issues.append(f'تعذّرت قراءة شهادة {label}')
    marks = {k: list(dict.fromkeys(hashlib.sha256(c).hexdigest() for c in v)) for k, v in signed.items() if v}
    first = lambda tag: next((a for t, a in rows if t == tag), {}); top, main, sdk = first('manifest'), first('application'), first('uses-sdk')
    whole = lambda v, d=0: v if type(v) is int else int(v) if str(v or '').isdigit() else d
    package = str(top.get('package') or '')
    if not re.fullmatch(PACKAGE, package): raise ValueError('لا معرّف حزمة سليماً في الملف')
    if top.get('split'): raise ValueError('هذا جزء من تطبيق مقسّم لا الملف الأساسي. اطلب base.apk')
    if not marks: issues.append('بلا توقيع مقروء: لا يُثبَّت ولا يُنسب إلى ناشر')
    elif len({tuple(v) for v in marks.values()}) > 1: issues.append('الشهادة تختلف بين صيغ التوقيع: قد يكون تبديل مفتاح، فتأكّد من المصدر')
    if main.get('debuggable') is True: issues.append('نسخة تطوير (debuggable): لا تُعدّ إصداراً منشوراً')
    if not isinstance(top.get('versionName'), str): issues.append('اسم الإصدار غير مكتوب نصاً في الملف')
    low = whole(sdk.get('minSdkVersion'), 1)
    return dict(package=package, name=main['label'] if isinstance(main.get('label'), str) else '', sha256=sha, bytes=file.stat().st_size,
                versionName=top['versionName'] if isinstance(top.get('versionName'), str) else '', versionCode=(whole(top.get('versionCodeMajor')) << 32) | whole(top.get('versionCode')),
                minSdk=low, targetSdk=whole(sdk.get('targetSdkVersion'), low), permissions=list(dict.fromkeys(a['name'] for t, a in rows if t in ('uses-permission', 'uses-permission-sdk-23') and isinstance(a.get('name'), str))),
                debuggable=main.get('debuggable') is True, certSha256=list(dict.fromkeys(c for v in marks.values() for c in v)), signed=marks, issues=issues)


# ---- المتجر والبيئة

def fetch(url, limit=6_000_000, hosts=None):
    """GET واحد بلا كوكيز. (الرد، النص). المنع والغياب يرجعان برقمهما، والرقم صفر يعني بلا رد، أو ردّ من مضيف خارج hosts."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en'}), timeout=25) as r:
            if hosts is not None and (urlsplit(r.url).hostname or '').removeprefix('www.') not in {h.removeprefix('www.') for h in hosts}: return 0, 'يحوّل إلى مضيف آخر'
            return r.status, r.read(limit).decode('utf-8', 'replace')
    except urllib.error.HTTPError as e: return e.code, ''
    except (OSError, ValueError) as e: return 0, str(e)[:120]


def listing(page, package):
    """ما تعرضه صفحة المتجر فعلاً. الغائب يبقى فارغاً. الإصدار يُقرأ من بيانات الصفحة نفسها، فموضعه قد يتغيّر بتغيير المتجر لها."""
    if f'id={package}' not in page: raise ValueError(f'الصفحة لا تخصّ {package}')
    take = lambda rx: html.unescape(re.sub(r'<[^>]+>', '', m[1])).strip() if (m := re.search(rx, page, re.S)) else ''
    when = re.search(r'"146":\[\["[^"]*",\[(\d{9,11})', page); shown = take(r'>Updated on</div><div[^>]*>([^<]+)<')
    try: updated = dt.datetime.strptime(shown, '%b %d, %Y').date().isoformat()
    except ValueError: updated = dt.datetime.fromtimestamp(int(when[1]), dt.timezone.utc).date().isoformat() if when else ''
    return dict(name=take(r'itemprop="name"[^>]*>(.*?)</'), publisher=take(r'href="/store/apps/dev(?:eloper)?\?id=[^"]*"[^>]*>(.*?)</a>'),
                updated=updated, version=take(r'"141":\[\[\["([^"\\]{1,40})"\]\]'))


def play(thing, project=''):
    package = key(thing)[4:] if '://' in thing else thing
    if not re.fullmatch(PACKAGE, package): raise ValueError('أعطِ معرّف حزمة أو رابط Google Play')
    owners = [p for p, r in known().items() if 'app:' + package in r]
    if project and project not in owners: raise ValueError(f'{package} غير مسجّل في {project}' + (f'، بل في {"، ".join(owners)}' if owners else '') + '. أضفه أولاً بـ add')
    url = f'https://play.google.com/store/apps/details?id={package}'; code, page = fetch(url + '&hl=en&gl=US')
    if code != 200: raise ValueError(f'لا صفحة متاحة لـ{package} على Google Play من هنا (رد {code or page})')
    got = listing(page, package)
    if project:
        with edit(project, 'apps.json') as d:
            r = record(d, package); old = r['store'].get('version')
            r['name'] = got['name'] or r['name']; r['store'].update({k: board.clean(got[k], 120) for k in ('publisher', 'updated', 'version')}, url=url, checkedAt=board.now().isoformat())
        if old and got['version'] and old != got['version']: got['was'] = old
    return dict(package=package, url=url, projects=owners, **got)


APPLE = 'https://itunes.apple.com/lookup?'                  # واجهة Apple العامة: لا دخول ولا مفتاح
COUNTRIES = ('sa', 'ae', 'kw', 'iq', 'sy', 'us')


def apple(thing, project='', *, why='', get=None):
    """ما يعرضه App Store فعلاً: الاسم والإصدار وتاريخه وموقع الناشر، من رابط التطبيق أو معرّف حزمته. اسم الشخص الناشر لا يُحفظ."""
    number = re.search(r'/id(\d{6,12})(?!\d)', thing) if '://' in thing else None
    if not number and not re.fullmatch(PACKAGE, thing): raise ValueError('أعطِ معرّف حزمة أو رابط App Store')
    ask = 'id=' + number[1] if number else 'bundleId=' + thing; get = get or (lambda url: fetch(url, 400_000)); x = None
    for land in COUNTRIES:
        code, page = get(f'{APPLE}{ask}&country={land}')
        if code != 200: continue
        x = next((a for a in (json.loads(page).get('results') or []) if a.get('bundleId')), None)
        if x: break
    if not x: raise ValueError('لا صفحة لهذا التطبيق على App Store في: ' + '، '.join(COUNTRIES))
    site = key(x['sellerUrl']) if x.get('sellerUrl') else ''; package = x['bundleId']; url = 'https://apps.apple.com/app/id' + str(x['trackId'])
    got = dict(package=package, name=board.clean(x.get('trackName', ''), 80), version=board.clean(str(x.get('version', '')), 40), updated=str(x.get('currentVersionReleaseDate', ''))[:10], url=url, site=site, land=land)
    if project:
        mine = known().get(project, {}); proof = next((f'موقع الناشر على App Store هو {site}، وهو {mine[site]}' for _ in [0] if site and site in mine), '') or next((f'الحزمة نفسها: {mine["app:" + package]}' for _ in [0] if 'app:' + package in mine), '')
        if not proof and not why: raise ValueError(f'{package} لا يربطه بـ{project} شيء في الذاكرة' + (f'، وموقع ناشره {site}' if site else ' ولا موقع لناشره') + '. أكّده بـ --why "السبب"')
        with edit(project) as d:
            if not any(key(t.get('url') or 'https://-') == key(url) for t in d['targets']): target(d, 'app', url, '', id='app-ios' if not any(t['id'] == 'app-ios' for t in d['targets']) else '', name=got['name'] + ' · App Store', belongs=' · '.join(filter(None, (proof, why))))
        with edit(project, 'apps.json') as d:
            a = record(d, package, got['name']); old = (a.get('apple') or {}).get('version')
            a['apple'] = dict(url=url, version=got['version'], updated=got['updated'], site=site, checkedAt=board.now().isoformat())
        if old and old != got['version']: got['was'] = old
    return got


def tool(name, *args):
    import subprocess
    path = shutil.which(name)
    if not path: return False, 'غير مثبّت'
    try: r = subprocess.run([path, *args], capture_output=True, text=True, timeout=20)
    except (OSError, subprocess.TimeoutExpired) as e: return False, f'موجود ولا يعمل: {type(e).__name__}'
    return r.returncode == 0, ((r.stdout or r.stderr).strip().splitlines() or [''])[0][:80]


def browser():
    try:
        from playwright.sync_api import sync_playwright
        from tools.explore import launch                    # الفتح نفسه الذي يستعمله المستكشف، فلا يقول الفحص غير ما يحصل
        with sync_playwright() as pw:
            b = launch(pw); page = b.new_page(); page.set_content('<p dir=rtl>سلام</p>'); ok = page.inner_text('p') == 'سلام'; v = b.version; b.close()
        return ok, f'Chromium {v} فتح صفحة فعلاً'
    except Exception as e: return False, f'لا يعمل: {(str(e).strip().splitlines() or [type(e).__name__])[0][:120]}'


def doctor(net=True, delay=1.0):
    """[(الاسم، هل يعمل، التفصيل)] بفحص حقيقي الآن، لا من ذاكرة. فتح المواقع GET واحد لكل رابط مهما تكرّر بين المشاريع."""
    kvm = Path('/dev/kvm'); out = [('المتصفّح', *browser()), ('adb', *tool('adb', 'version')),
        ('kvm', kvm.exists() and os.access(kvm, os.R_OK | os.W_OK), 'متاح: محاكي أندرويد بسرعته' if kvm.exists() else 'لا /dev/kvm: المحاكي بلا تسريع عتاد'), ('age', *tool('age', '--version'))]
    seen = {}
    for p in sorted(x.parent.name for x in board.state().glob('*/access.json')) if net else []:
        for t in load(p)['targets']:
            if t['kind'] != 'site' or t['login']['method'] != 'none' or t['status'] == 'off' or not allowed(p, t['id'], 'open').ok: continue
            if t['url'] not in seen:
                if seen: time.sleep(delay)
                seen[t['url']] = fetch(t['url'], 200_000, t['hosts'])
            code, _ = seen[t['url']]; mark(p, t['id'], code)
            out.append((f'{p}/{t["id"]}', 200 <= code < 300, f'{t["url"]} رد {code or "لا رد"}'))
    return out


# ---- العرض والأوامر

def status(project):
    """ملخص للعرض واللوحة، بلا كلام المالك ولا سرّ."""
    d, now, out = load(project), board.now(), []
    for t in d['targets']:
        last = maps(project, t['id']); m = board.read(last[-1], {}) if last else {}
        out.append(dict(id=t['id'], kind=t['kind'], name=t['name'], url=t['url'], package=t['package'], status=t['status'], login=t['login']['method'],
                        map=board.iso(m['at']) if m.get('at') else '', pages=len(m.get('pages', [])), changes=len(changes(project, t['id'])),
                        public=t['kind'] == 'site' and t['login']['method'] == 'none'))
    grants = [dict(id=g['id'], target=g['target'], level=g['level'], actions=g.get('actions', []), until=g.get('until', ''), state=spoiled(g, now) or 'سارٍ') for g in d['grants']]
    return dict(project=project, targets=out, grants=grants)


def show(s):
    print(f'\n{s["project"]}')
    words = {'open': 'مفتوح', 'needs-login': 'يحتاج دخولاً', 'blocked': 'يمنعنا', 'off': 'موقوف'}
    for t in s['targets']:
        live = [g for g in s['grants'] if g['target'] == t['id'] and g['state'] == 'سارٍ']
        may = '، '.join(f'{g["id"]} مستوى {g["level"]}' for g in live) or ('عام حتى المستوى ٢' if t['public'] else 'بلا إذن')
        seen = f'خريطة {t["map"][:16]} · {t["pages"]} صفحة · {t["changes"]} تغيّر' if t['map'] else 'لم يُستكشف'
        print(f'  {t["id"]:<11}{t["name"]} · {t["url"] or t["package"]} · {words[t["status"]]} · {may}' + (f' · {seen}' if t['kind'] != 'app' else ''))
    for g in s['grants']: print(f'  إذن {g["id"]}: {g["target"]} · المستوى {g["level"]} · {"، ".join(g["actions"]) or "كل ما فيه"} · حتى {g["until"][:16]} · {g["state"]}')


def span(text):
    m = re.fullmatch(r'(\d{1,3})([hd])', text)
    if not m: raise ValueError('المدة مثل 12h أو 7d')
    return (board.now() + dt.timedelta(**{'hours' if m[2] == 'h' else 'days': int(m[1])})).isoformat()


def run(o):
    if o.do == 'which':
        w = which(o.thing)
        for p, why in w['exact'].items(): print(f'{p} · {why}')
        for p, why in w['near'].items(): print(f'ربما {p} · {why}')
        if len(w['exact']) > 1: print(f'مشترك بين {len(w["exact"])} مشاريع: حدّد أيّها قبل add، ولا نخمّن.')
        if not w['exact'] and not w['near']: print('لا مشروع مسجّلاً له.')
        return 0 if w['exact'] else 1
    if o.do == 'add':
        t, fresh = add(o.project, o.thing, id=o.id, name=o.name, kind=o.kind, why=o.why, login=o.login, source=o.source)
        print(f'{"سُجّل" if fresh else "مسجّل أصلاً"}: {o.project}/{t["id"]} · {t["kind"]} · {t["belongs"]}')
    elif o.do == 'seed':
        got = seed(o.projects)
        for p, (n, all_) in got.items(): print(f'{p}: أُضيف {n} · المجموع {all_}')
        print(f'{len(got)} مشروعاً · {sum(n for n, _ in got.values())} هدفاً جديداً')
    elif o.do == 'status':
        for p in [o.project] if o.project else sorted(f.parent.name for f in board.state().glob('*/access.json')): show(status(p))
    elif o.do == 'grant':
        g = grant(o.project, o.target, o.level, o.words, [a.strip() for a in o.actions.split(',') if a.strip()], span(o.span) if o.span else None)
        print(f'إذن {g["id"]} · {o.project}/{g["target"]} · {LEVELS[g["level"]]} · حتى {g["until"]}')
    elif o.do in ('off', 'on'): print(f'{o.target}: {switch(o.project, o.target, o.do == "on")}')
    elif o.do == 'revoke': print(f'سُحب {revoke(o.project, o.grant)["id"]}')
    elif o.do == 'use':
        d = use(o.project, o.target, o.action); print(('مسموح: ' if d.ok else 'مرفوض: ') + d.why); return 0 if d.ok else 1
    elif o.do == 'explore':
        f, row = explore(o.project, o.target, pages=o.pages, depth=o.depth, viewport=o.viewport)
        print(f'الخريطة: {f}'); print('أول خريطة بهذه الإعدادات، فلا مقارنة بعد.' if row is None else tell(row))
    elif o.do == 'changes':
        rows = changes(o.project, o.target)
        for r in rows: print(tell(r))
        if not rows: print('لا تغيّر مسجّلاً.')
    elif o.do == 'app':
        print(json.dumps(play(o.thing, o.project) if o.play else apple(o.thing, o.project, why=o.why) if o.apple else app(o.thing), ensure_ascii=False, indent=1))
    elif o.do == 'doctor':
        rows = doctor(not o.local)
        for n, ok, why in rows: print(f'{"نعم" if ok else "لا":<4}{n} · {why}')
    return 0


def tell(r):
    head = f'{r["at"][:16]} {r.get("target", "")} · زاد {len(r["added"])} · نقص {len(r["removed"])} · تغيّر {len(r["changed"])} · كما هو {r["same"]}' + (' · بلغ حدّ الصفحات، فالزائد والناقص قد يكونان من ترتيب المسح' if r.get('capped') else '')
    return '\n'.join([head] + [f'  + {u}' for u in r['added'][:20]] + [f'  - {u}' for u in r['removed'][:20]] + [f'  ~ {c["url"]} ({"، ".join(c["what"])})' for c in r['changed'][:20]])


def main(args=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0]); sub = ap.add_subparsers(dest='do', required=True)
    def cmd(name, *pos):
        c = sub.add_parser(name)
        for x in pos: c.add_argument(x)
        return c
    c = cmd('add', 'project', 'thing')
    for f in ('id', 'name', 'kind', 'why', 'login'): c.add_argument('--' + f, default='')
    c.add_argument('--from', dest='source', default='')
    cmd('which', 'thing'); cmd('seed').add_argument('projects', nargs='*'); cmd('status').add_argument('project', nargs='?')
    c = cmd('grant', 'project', 'target'); c.add_argument('level', type=int); c.add_argument('--words', default=''); c.add_argument('--do', dest='actions', default=''); c.add_argument('--for', dest='span', default='')
    cmd('off', 'project', 'target'); cmd('on', 'project', 'target'); cmd('revoke', 'project', 'grant'); cmd('use', 'project', 'target', 'action')
    c = cmd('explore', 'project', 'target'); c.add_argument('--pages', type=int, default=40); c.add_argument('--depth', type=int, default=3); c.add_argument('--viewport', choices=('mobile', 'desktop'), default='mobile')
    cmd('changes', 'project').add_argument('target', nargs='?', default='')
    c = cmd('app', 'thing'); c.add_argument('--play', action='store_true'); c.add_argument('--apple', action='store_true'); c.add_argument('--why', default=''); c.add_argument('--project', default='')
    cmd('doctor').add_argument('--local', action='store_true')
    try: return run(ap.parse_args(args))
    except BAD as e: print(f'مرفوض: {e}', file=sys.stderr); return 1


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main())
