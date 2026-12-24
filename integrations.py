#!/usr/bin/env python3
"""مركز التكاملات: كل خدمة خارجية مسجّلة في مشروعها، وكل طلب إليها من باب واحد.

    python3 integrations.py list [PROJECT]                     الخدمات وحالها وما ينقصها
    python3 integrations.py ready [PROJECT]                    جاهزية الربط القادم: لنوميا سوشال، والمواقع، واللوحات، والتطبيقات
    python3 integrations.py check                              يفحص السجلات وملفات connectors. يخرج بـ1 عند خطأ
    python3 integrations.py PROJECT add SERVICE.json           يضيف خدمة أو يحدّثها من ملف وصفها
    python3 integrations.py PROJECT call SERVICE OP [--data F.json] [--send]
                                                               بلا --send يعرض الطلب كما سيخرج ولا يرسله
    python3 integrations.py PROJECT release SERVICE KEY        بعد أن تتأكد من الخدمة أن العمل لم يحصل: يسمح بإعادته
    python3 integrations.py PROJECT oauth SERVICE start|finish|refresh

ترتيب الفحص ثابت: الصلاحية (access.py)، ثم المضيف المسموح، ثم شكل الطلب، ثم منع التكرار، ثم الإرسال.
المفتاح لا يمرّ بنا: وسيط البيئة يضيفه إلى الطلب. ورموز OAuth في tools/vault.py وحده.
السجل `studio-state/PROJECT/integrations.log.jsonl` فيه الوقت والعملية ومفتاحها والنتيجة، بلا محتوى ولا نصّ خطأ.
"""
import argparse, base64, contextlib, datetime as dt, email.utils, hashlib, hmac, http.client, json, os, re, secrets, sys, time
from pathlib import Path
from urllib import error, parse, request

import backup, board, studio

CONNECTORS = Path(__file__).resolve().parent / 'connectors'
KINDS = {'api': 'واجهة برمجية', 'mcp': 'موصّل في الجلسة', 'oauth': 'واجهة بتفويض OAuth', 'webhook': 'إشعارات واردة', 'browser': 'متصفّح'}
STATUS = {'planned': 'بانتظار البيانات', 'testing': 'قيد التجربة', 'ready': 'جاهزة', 'paused': 'موقوفة'}
AUTH = ('none', 'network-secret', 'oauth2', 'session', 'env')   # env: مفتاح في البيئة تقرؤه أداة قائمة مثل tools/voice.py، ولا يقرؤه هذا الملف
LOOPBACK = ('127.0.0.1', 'localhost')
TIMEOUT, TRIES, LONGEST, BIGGEST = 30, 4, 60, 2_000_000     # ثوانٍ، ومحاولات، وأطول انتظار بينها، وأكبر ردّ
TRYOUT = ('draft', 'cancel')                                # ما يُسمح بكتابته والخدمة «قيد التجربة»
NAME = re.compile(r'[a-z0-9][a-z0-9_-]{0,59}')
SLOT = re.compile(r'\{([A-Za-z][A-Za-z0-9_]*)(\??)\}')
sleep = time.sleep


class Refused(ValueError):
    """رفض مفهوم. `code` للبرامج، والنصّ للناس، ولا قيمة حساسة في أيّهما."""
    def __init__(self, code, text, **more):
        super().__init__(text); self.code, self.more = code, more


def need(ok, code, text):
    if not ok: raise Refused(code, text)


# ——— السجل والوصف ———
def folder(project):
    try: studio.slug(project)
    except Exception: raise Refused('project', 'معرّف المشروع غير سليم. المثال: demo') from None
    p = board.state() / project
    need(p.is_dir(), 'project', f'لا مشروع بهذا المعرّف: {project}')
    return p


def registry(project):
    d = board.read(folder(project) / 'integrations.json', {'version': 1, 'project': project, 'services': []})
    need(d.get('project') == project, 'project', f'سجل التكاملات في {project} مكتوب لمشروع آخر')
    return d


def service(project, sid):
    row = next((s for s in registry(project)['services'] if s.get('id') == sid), None)
    need(row, 'service', f'لا خدمة باسم {sid!r} في {project}. شغّل: python3 integrations.py list {project}')
    bad = problems(row)
    need(not bad, 'service', 'وصف الخدمة ناقص: ' + '؛ '.join(bad))
    return row


def connector(name):
    need(NAME.fullmatch(name or ''), 'connector', 'اسم ملف الواجهة غير سليم')
    f = CONNECTORS / (name + '.json')
    need(f.is_file(), 'connector', f'لا ملف connectors/{name}.json')
    c = json.loads(f.read_text(encoding='utf-8'))
    bad = connector_problems(name, c)
    need(not bad, 'connector', f'connectors/{name}.json: ' + '؛ '.join(bad))
    return c


def gate():
    try:
        import access
        return access
    except ImportError:
        raise Refused('access', 'نظام الصلاحيات (access.py) غير موجود، فلا طلب يخرج بلا فحصه') from None


def connector_problems(name, c):
    a, bad = gate(), []
    if c.get('name') != name: bad.append('الحقل name لا يطابق اسم الملف')
    if type(c.get('verified')) is not bool: bad.append('verified يجب أن يكون true أو false')
    for op, s in (c.get('ops') or {}).items():
        act, level = s.get('action'), a.NEEDS.get(s.get('action'))
        if act in a.NEVER or level is None: bad.append(f'{op}: الفعل {act!r} ممنوع أو غير معروف'); continue
        if 'journey' in s: continue
        method, path = s.get('method'), s.get('path') or ''
        if method not in ('GET', 'POST', 'PUT', 'PATCH', 'DELETE'): bad.append(f'{op}: طريقة غير معروفة')
        # فعل قراءة بطريقة كتابة يمرّ بإذن المشاهدة وهو يغيّر عند الخدمة: هذا باب خلفي، فيُرفض من أصله.
        elif method != 'GET' and level < 3: bad.append(f'{op}: الطريقة {method} تغيّر عند الخدمة والفعل {act} للمشاهدة')
        if not path.startswith('/') or path.startswith('//') or re.search(r'[\s\\?#]|\.\.', SLOT.sub('x', path)): bad.append(f'{op}: مسار غير سليم')
        if re.search(r'\{\w+\?\}', path): bad.append(f'{op}: حقل اختياري داخل المسار')
    return bad if c.get('ops') else bad + ['بلا عمليات']


def problems(s):
    bad, auth, host = [], s.get('auth') or {}, ''
    if not NAME.fullmatch(s.get('id') or '') or len(s['id']) > 50: bad.append('id غير سليم')
    if s.get('kind') not in KINDS: bad.append('kind غير معروف')
    if s.get('status') not in STATUS: bad.append('status غير معروف')
    if auth.get('type') not in AUTH: bad.append('auth.type غير معروف')
    if type(s.get('can')) is not list or type(s.get('needs', [])) is not list: bad.append('can وneeds قائمتان')
    try:
        for x in [s.get(k) for k in ('service', 'note', 'role', 'tool')] + list(s.get('needs') or []): board.clean(x, 900)
    except ValueError: bad.append('نصّ طويل جداً أو فيه ما يشبه سراً')
    if backup.leaks(json.dumps(s, ensure_ascii=False), backup.hidden()): bad.append('فيه ما يشبه مفتاحاً. المفتاح يُحفظ في بطاقة البيئة، لا هنا')
    if s.get('base'):
        host = hostname(s['base'], bool(s.get('connector')) and is_local(s['connector']))
        if not host: bad.append('base يجب أن يكون https://اسم-نطاق بلا دخول ولا معاملات')
    if s.get('status') in ('testing', 'ready') and s.get('kind') in ('api', 'oauth', 'browser') and not (s.get('connector') or s.get('tool')): bad.append('تحتاج connector أو tool')
    if auth.get('type') == 'network-secret' and auth.get('host') and host and auth['host'] != host: bad.append('مضيف المفتاح غير مضيف الخدمة')
    if auth.get('secretEnv') and not re.fullmatch(r'[A-Z][A-Z0-9_]{2,60}', auth['secretEnv']): bad.append('secretEnv اسم متغيّر بيئة لا قيمته')
    return bad


def is_local(name):
    f = CONNECTORS / (name + '.json')
    return bool(NAME.fullmatch(name) and f.is_file() and json.loads(f.read_text(encoding='utf-8')).get('local') is True)


def hostname(url, local=False):
    """اسم المضيف إن كان العنوان مقبولاً، وإلا فراغ. العنوان المحلي لواجهة التجربة وحدها، والعكس صحيح."""
    try: u = parse.urlsplit(url or ''); host, port = (u.hostname or ''), u.port
    except ValueError: return ''
    if u.username or u.password or u.query or u.fragment or re.search(r'[\s\\]', url): return ''
    if local: return host if u.scheme == 'http' and host in LOOPBACK else ''
    named = re.fullmatch(r'(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*', host)
    return host if u.scheme == 'https' and named and port in (None, 443) else ''


def save(project, row):
    bad = problems(row)
    need(not bad, 'service', '؛ '.join(bad))
    if row.get('connector') and row['status'] == 'ready':
        need(connector(row['connector'])['verified'], 'connector', 'لا تصير «جاهزة» قبل أن تُجرَّب واجهتها فعلاً (verified)')
    with locked(project):
        d = registry(project)
        d['services'] = [s for s in d['services'] if s.get('id') != row['id']] + [row]
        board.write(folder(project) / 'integrations.json', d)
    return row


# ——— السجل ومنع التكرار ———
@contextlib.contextmanager
def locked(project):
    import fcntl
    p = board.meter.STATE / 'projects' / studio.slug(project)
    p.mkdir(parents=True, exist_ok=True)
    with (p / 'integrations.lock').open('w') as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        yield


def journal(project): return folder(project) / 'integrations.log.jsonl'


def note(project, **row):
    f = journal(project)
    need(not f.is_symlink(), 'log', 'السجل وصلة لا ملف')
    with f.open('a', encoding='utf-8') as h: h.write(json.dumps(dict(at=board.now().isoformat(), **row), ensure_ascii=False) + '\n')


def last(project, key):
    f, found = journal(project), None
    for n, line in enumerate(f.read_text(encoding='utf-8').splitlines() if f.exists() else [], 1):
        try: row = json.loads(line)
        except ValueError: raise Refused('log', f'سطر {n} في السجل تالف. أصلحه قبل الإرسال، فمنه نعرف ما أُرسل') from None
        if row.get('key') == key: found = row
    return found


def key_of(project, sid, op, data, fields=None):
    """المفتاح نفسه للعمل نفسه في أي جلسة. `key` في وصف العملية يحدّد حقول الهوية، وبدونه كل البيانات."""
    same = {k: data.get(k) for k in fields} if fields else data
    raw = json.dumps([project, sid, op, same], ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    return 'studio-' + hashlib.sha256(raw.encode()).hexdigest()[:40]


# ——— بناء الطلب ———
def fill(shape, data, used):
    if isinstance(shape, dict):
        out = {k: fill(v, data, used) for k, v in shape.items()}
        return {k: v for k, v in out.items() if v is not None}
    if isinstance(shape, list): return [fill(v, data, used) for v in shape]
    m = SLOT.fullmatch(shape) if isinstance(shape, str) else None
    if not m: return shape
    used.add(m[1]); value = data.get(m[1])
    need(value not in (None, '') or m[2], 'data', f'ينقص الحقل: {m[1]}')
    return None if value == '' else value


def build(base, spec, data):
    need(isinstance(data, dict), 'data', 'البيانات يجب أن تكون كائن JSON')
    used = set()
    def part(m):
        value = fill(m[0], data, used)
        need(type(value) in (str, int) and str(value) not in ('.', '..'), 'data', f'قيمة لا تصلح في المسار: {m[1]}')
        return parse.quote(str(value), safe='')
    url = base.rstrip('/') + SLOT.sub(part, spec['path'])
    query = fill(spec.get('query') or {}, data, used)
    if query: url += '?' + parse.urlencode(query)
    body = fill(spec['body'], data, used) if 'body' in spec else None
    extra = sorted(set(data) - used)
    need(not extra, 'data', 'حقول لا تعرفها هذه العملية: ' + '، '.join(extra))
    text = json.dumps(data, ensure_ascii=False)
    need(not backup.leaks(text, backup.hidden()), 'data', 'في البيانات ما يشبه مفتاحاً أو سراً، فلم يُبنَ الطلب')
    return url, body


def moment(data):
    try: when = dt.datetime.fromisoformat(board.iso(str(data.get('at') or '')))
    except ValueError: raise Refused('data', 'الموعد at يُكتب كاملاً مع فرق التوقيت، مثل 2027-01-05T18:00:00+03:00') from None
    need(when > board.now(), 'data', 'الموعد مضى')


# ——— الإرسال ———
def transport_urllib(req, timeout):
    from tools.voice import NoRedirect                      # التحويل قد يحمل الرمز إلى مضيف آخر، فلا نتبعه
    try:
        with request.build_opener(NoRedirect()).open(req, timeout=timeout) as r: return r.status, dict(r.headers), r.read(BIGGEST + 1)
    except error.HTTPError as e:
        with e: return e.code, dict(e.headers or {}), e.read(BIGGEST)


def wait_for(headers, n):
    """Retry-After بالثواني أو بتاريخ، وإلا ١ ثم ٢ ثم ٤."""
    raw = next((v for k, v in headers.items() if k.lower() == 'retry-after'), '').strip()
    if re.fullmatch(r'[0-9]{1,9}', raw): return int(raw)
    if raw:
        with contextlib.suppress(ValueError, TypeError): return max(0, email.utils.parsedate_to_datetime(raw).timestamp() - time.time())
    return 2 ** n


def never_left(e):
    """أعطاب تقع قبل وصول الطلب إلى الخدمة، فالإعادة بعدها آمنة."""
    import socket
    why = getattr(e, 'reason', e)
    return isinstance(why, (ConnectionRefusedError, socket.gaierror)) or 'Tunnel connection failed' in str(why)


def deliver(make, *, again, transport):
    """يرسل ويعيد ما تجوز إعادته وحده. يرجّع (الحالة، الرؤوس، المتن، المحاولات)، والحالة ٠ تعني لم يصل، و-١ لا نعرف."""
    n = 0
    while True:
        n += 1
        try: code, headers, raw = transport(make(), TIMEOUT)
        except (OSError, http.client.HTTPException, ValueError) as e:
            code, headers, raw = (0 if never_left(e) else -1), {}, b''
        if code in (429, 0, -1) or code >= 500:
            pause = wait_for(headers, n - 1)
            if again and n < TRIES and pause <= LONGEST: sleep(pause); continue
        return code, headers, raw, n


def why(code, svc, headers):
    kind, more = (svc.get('auth') or {}).get('type'), ''
    if code == 429: more = f' بعد {int(wait_for(headers, 0))} ثانية'
    return {0: 'لم يصل الطلب: المضيف مغلق أو غير مضاف إلى شبكة البيئة', -1: 'انتهت المهلة أو انقطع الاتصال',
            400: 'رفضت الخدمة شكل البيانات', 401: 'التفويض غير مقبول: ' + ('أعد الربط' if kind == 'oauth2' else 'تحقّق من المفتاح في بطاقة البيئة'),
            403: 'الخدمة تمنع هذه العملية على هذا التفويض', 404: 'العنصر أو المسار غير موجود', 409: 'تعارض: العمل نفسه موجود عندها أو تغيّر',
            422: 'رفضت الخدمة قيمة في البيانات', 429: 'تجاوزنا حدّ الطلبات. أعد المحاولة' + more}.get(code, 'عطل عند الخدمة' if code >= 500 else 'ردّ غير متوقّع')


def pick(raw, returns):
    try: root = json.loads(raw) if len(raw) <= BIGGEST else None
    except ValueError: root = None
    def walk(path):
        node = root
        for k in path.split('.'):
            node = node.get(k) if isinstance(node, dict) else node[int(k)] if isinstance(node, list) and k.isdigit() and int(k) < len(node) else None
        return node
    out = {k: walk(p) for k, p in (returns or {}).items()}
    return out, [k for k, v in out.items() if v is None]


def target_of(svc): return svc.get('target') or svc['id']


def aim(project, svc):
    rows = board.read(folder(project) / 'access.json', {}).get('targets', [])
    return next((t for t in rows if t.get('id') == target_of(svc)), {})


def permit(project, svc, act):
    a = gate()
    # الصفحات العامة مفتوحة للمشاهدة بلا إذن. خدمة بمفتاح ليست صفحة عامة، فلا ترث ذلك الباب.
    need(svc['auth']['type'] == 'none' or aim(project, svc).get('kind') != 'site', 'access', 'خدمة بتفويض لا تُسند إلى هدف موقع عام. سجّل لها هدفاً نوعه api أو dashboard')
    d = a.allowed(project, target_of(svc), act)
    need(d.ok, 'access', f'الصلاحية لا تسمح بـ{act}: {d.why}')
    return a, d


def reach(project, svc, url, local):
    """المضيف مسموح إن كان مضيف الخدمة في سجلها، ومكتوباً في هدفها داخل access.json."""
    host = hostname(url, local)
    need(host and host in (aim(project, svc).get('hosts') or []), 'host', f'المضيف غير مسموح لهذه الخدمة: {parse.urlsplit(url).hostname or "فارغ"}')
    return host


def call(project, service_id, op, data=None, *, dry=True, transport=None):
    data, svc = dict(data or {}), service(project, service_id)
    need(svc['status'] != 'paused', 'status', 'الخدمة موقوفة')
    if svc['kind'] == 'mcp': raise Refused('manager', f'{svc["service"]} موصّل في الجلسة: يستدعيه المدير بأدواته، لا الكود')
    need(svc['kind'] != 'webhook', 'service', 'خدمة إشعارات واردة: لا طلب يُرسل إليها، وتُفحص بـ verify_webhook')
    need(svc.get('connector'), 'connector', f'بلا ملف واجهة. {"تُستعمل عبر " + svc["tool"] if svc.get("tool") else svc.get("note", "")}')
    c = connector(svc['connector']); spec = c['ops'].get(op)
    need(spec and op in svc['can'], 'op', f'العملية {op!r} غير مفعّلة لهذه الخدمة. المتاح: ' + '، '.join(k for k in svc['can'] if k in c['ops']))
    act = spec['action']
    a, grant = permit(project, svc, act)
    if 'journey' in spec: return journey(project, svc, spec, data)
    local = c.get('local') is True
    reach(project, svc, svc['base'], local)
    if act == 'schedule': moment(data); data['at'] = board.iso(data['at'])      # لحظة واحدة بصيغة واحدة: فرق توقيت مكتوب آخر لا يصير منشوراً ثانياً
    url, body = build(svc['base'], spec, data)
    write, auth = spec['method'] != 'GET', (svc.get('auth') or {}).get('type')
    need(auth not in ('session', 'env'), 'auth', 'خدمة بجلسة متصفّح أو بمفتاح في البيئة لا تُستدعى من هنا: لها أداتها')
    key = key_of(project, service_id, op, data, spec.get('key')) if write else ''
    headers = {'Accept': 'application/json', 'User-Agent': 'content-studio/1'}
    if body is not None: headers['Content-Type'] = 'application/json; charset=utf-8'
    if key: headers[c.get('idempotencyHeader', 'Idempotency-Key')] = key
    if dry:
        by = {'none': '', 'network-secret': 'يضيفه وسيط البيئة', 'oauth2': 'رمز محفوظ في الخزنة'}[auth]
        return dict(ok=True, dry=True, action=act, key=key, auth=by, request=dict(method=spec['method'], url=url, headers=headers, body=body))

    need(svc['status'] in ('testing', 'ready'), 'status', 'الخدمة بانتظار بيانات الربط من المالك، فلا إرسال')
    need(svc['status'] == 'ready' or not write or act in TRYOUT, 'status', f'الخدمة قيد التجربة: القراءة والمسوّدة فقط، لا {act}')
    need(c['verified'] or not write or act in TRYOUT, 'connector', 'واجهة لم تُجرَّب بعد على الخدمة نفسها')
    again = not write or spec.get('idempotent') is True
    line = dict(service=service_id, op=op, key=key, grant=grant.grant)
    token = {'v': bearer(project, svc, local, transport) if auth == 'oauth2' else ''}     # قبل قيد الإرسال: خدمة غير مربوطة لا تترك أثراً معلّقاً
    if write:
        with locked(project):
            old = last(project, key) or {}
            if old.get('result') == 'done': return dict(ok=True, dry=False, replayed=True, key=key, data=dict(id=old.get('id', '')))
            need(old.get('result') not in ('sending', 'unknown') or again, 'unknown',
                 f'محاولة سابقة لا نعرف نتيجتها. افتح الخدمة وتأكّد، ثم إن لم يحصل العمل: python3 integrations.py {project} release {service_id} {key}')
            now = a.use(project, target_of(svc), act)       # يسأل ثانية ويستهلك موافقة المرة الواحدة قبل الإرسال لا بعده
            need(now.ok, 'access', f'الصلاحية لا تسمح بـ{act}: {now.why}')
            note(project, **line, result='sending')
    def make():
        h = dict(headers, **({'Authorization': 'Bearer ' + token['v']} if token['v'] else {}))
        return request.Request(url, None if body is None else json.dumps(body, ensure_ascii=False).encode(), h, method=spec['method'])
    began, go = time.monotonic(), transport or transport_urllib
    code, got, raw, tries = deliver(make, again=again, transport=go)
    if code == 401 and auth == 'oauth2':                    # ٤٠١ يعني لم يُنفَّذ شيء، فالإعادة برمز جديد آمنة مرة واحدة
        try: token['v'] = _refresh(project, svc, local, transport, stale=token['v'])
        except Refused: note(project, **line, result='failed', status=401, tries=tries); raise
        code, got, raw, more = deliver(make, again=again, transport=go); tries += more
    good = 200 <= code < 300
    result, missing = pick(raw, spec.get('returns')) if good else ({}, [])
    lost = code == -1 or code >= 500
    ident = str(result.get('id') or '')[:120]
    note(project, **line, result='done' if good else 'unknown' if lost and write else 'failed', status=max(code, 0), tries=tries,
         ms=int((time.monotonic() - began) * 1000), id='' if backup.leaks(ident, backup.hidden()) else ident)
    if good: return dict(ok=True, dry=False, status=code, tries=tries, key=key, data=result, missing=missing)
    tail = '. لا نعرف إن كان العمل حصل عندها: افحص الحالة قبل الإعادة' if lost and write else ''
    raise Refused({0: 'offline', -1: 'timeout', 401: 'auth', 403: 'auth', 429: 'rate'}.get(code, 'server' if code >= 500 else 'rejected'),
                  f'{service_id}.{op}: {why(code, svc, got)} (HTTP {max(code, 0) or "—"}، محاولات {tries}){tail}', status=max(code, 0), tries=tries, key=key)


def journey(project, svc, spec, data):
    name = data.get('journey') or ''
    need(NAME.fullmatch(name), 'data', 'اسم الرحلة غير سليم')
    f = folder(project) / 'journeys' / (name + '.json')
    need(f.is_file() and not f.is_symlink(), 'data', f'لا رحلة بهذا الاسم: studio-state/{project}/journeys/{name}.json')
    return dict(ok=True, dry=True, action=spec['action'], browser=True, target=target_of(svc), journey=str(f), tool='tools/capture.py')


def release(project, sid, key):
    """المالك أو المدير تأكّد من الخدمة أن العمل لم يحصل، أو أُلغي، فيُسمح به من جديد."""
    service(project, sid)
    with locked(project):
        row = last(project, key)
        need(row and row.get('service') == sid, 'log', 'لا عمل بهذا المفتاح لهذه الخدمة')
        note(project, service=sid, op=row['op'], key=key, result='released')


# ——— OAuth 2: رمز مع PKCE S256 وstate ———
def vault():
    try:
        from tools import vault as v
        return v
    except ImportError:
        raise Refused('vault', 'خزنة الجلسات (tools/vault.py) غير موجودة، ولا مكان آخر لحفظ الرموز') from None


def oauth_service(project, sid):
    svc = service(project, sid); auth = svc['auth']
    need(auth['type'] == 'oauth2' and svc['status'] in ('testing', 'ready'), 'status', 'الخدمة ليست OAuth، أو لم يفتحها المالك بعد')
    need(all(auth.get(k) for k in ('authorize', 'token', 'clientId', 'redirect')), 'service', 'ينقص auth: authorize وtoken وclientId وredirect')
    local = bool(svc.get('connector')) and is_local(svc['connector'])
    permit(project, svc, 'login')
    for k in ('authorize', 'token'): reach(project, svc, auth[k], local)
    return svc, auth, local


def oauth_start(project, sid):
    """يرجّع رابط الموافقة ليفتحه المالك بنفسه. السرّ المؤقّت يبقى في الخزنة ولا يُعرض."""
    svc, auth, _ = oauth_service(project, sid)
    verifier, state = secrets.token_urlsafe(48), secrets.token_urlsafe(24)
    vault().save(project, sid + '-start', dict(verifier=verifier, state=state, at=time.time()), hours=1)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b'=').decode()
    ask = dict(response_type='code', client_id=auth['clientId'], redirect_uri=auth['redirect'], scope=' '.join(auth.get('scopes') or []),
               state=state, code_challenge=challenge, code_challenge_method='S256')
    return dict(url=auth['authorize'] + '?' + parse.urlencode({k: v for k, v in ask.items() if v}))


def oauth_finish(project, sid, answer, *, transport=None):
    """`answer` رابط العودة كاملاً. يُستعمل مرة واحدة، وخلال عشر دقائق من البداية."""
    svc, auth, local = oauth_service(project, sid)
    v = vault(); began = v.load(project, sid + '-start')
    need(began, 'state', 'لا ربط مفتوح لهذه الخدمة. ابدأ من oauth start')
    v.drop(project, sid + '-start')                         # يُحرق قبل الفحص: محاولة واحدة لكل بداية
    got = {k: x[0] for k, x in parse.parse_qs(parse.urlsplit(answer).query).items()}
    need(time.time() - began['at'] < 600, 'state', 'مضى على البداية أكثر من عشر دقائق. ابدأ من جديد')
    need(answer.split('?')[0] == auth['redirect'], 'state', 'رابط العودة ليس الرابط المسجّل')
    need(hmac.compare_digest(got.get('state', '').encode(), began['state'].encode()), 'state', 'state لا يطابق: هذا الرد ليس لطلبنا')
    need(got.get('code') and 'error' not in got, 'auth', 'لم تُعطَ الموافقة')
    keep(project, sid, exchange(svc, auth, dict(grant_type='authorization_code', code=got['code'], redirect_uri=auth['redirect'], code_verifier=began['verifier']), transport))
    return dict(ok=True, connected=True)


def oauth_refresh(project, sid, *, transport=None):
    svc, _, local = oauth_service(project, sid)
    _refresh(project, svc, local, transport)
    return dict(ok=True)


def exchange(svc, auth, form, transport):
    form = dict(form, client_id=auth['clientId'])
    if auth.get('secretEnv'):
        need(os.environ.get(auth['secretEnv']), 'auth', f'المتغيّر {auth["secretEnv"]} غير موجود في البيئة')
        form['client_secret'] = os.environ[auth['secretEnv']]
    make = lambda: request.Request(auth['token'], parse.urlencode(form).encode(), {'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'content-studio/1'}, method='POST')
    code, _, raw, _ = deliver(make, again=False, transport=transport or transport_urllib)     # رمز الموافقة ورمز التجديد يُستعملان مرة
    out, _ = pick(raw, dict(access='access_token', refresh='refresh_token', seconds='expires_in', type='token_type'))
    need(code == 200 and out['access'] and str(out['type'] or 'bearer').lower() == 'bearer', 'auth', f'لم تُصدر الخدمة رمزاً (HTTP {max(code, 0) or "—"}). ابدأ الربط من جديد')
    return out


def keep(project, sid, got, old=None):
    seconds = got['seconds'] if type(got['seconds']) in (int, float) else 3600
    vault().save(project, sid + '-token', dict(access=got['access'], refresh=got['refresh'] or (old or {}).get('refresh') or '', until=time.time() + seconds), hours=24 * 90)


def bearer(project, svc, local, transport):
    t = vault().load(project, svc['id'] + '-token')
    need(t, 'auth', 'الخدمة غير مربوطة. ابدأ من oauth start')
    return t['access'] if t['until'] - time.time() > 60 else _refresh(project, svc, local, transport, stale=t['access'])


def _refresh(project, svc, local, transport, stale=None):
    reach(project, svc, svc['auth']['token'], local)
    with locked(project):                                   # عمليتان تجدّدان معاً تُبطل إحداهما الأخرى عند خدمة تدوّر الرمز
        t = vault().load(project, svc['id'] + '-token')
        need(t, 'auth', 'الخدمة غير مربوطة. ابدأ من oauth start')
        if stale and t['access'] != stale: return t['access']
        need(t.get('refresh'), 'auth', 'انتهى الرمز ولا رمز تجديد معه. أعد الربط')
        got = exchange(svc, svc['auth'], dict(grant_type='refresh_token', refresh_token=t['refresh']), transport)
        keep(project, svc['id'], got, t)
        return got['access']


# ——— Webhooks: بصيغة Standard Webhooks ———
def sign(secret, ident, stamp, body):
    return 'v1,' + base64.b64encode(hmac.new(secret, f'{ident}.{stamp}.'.encode() + body, hashlib.sha256).digest()).decode()


def verify_webhook(body, headers, secret, *, window=300, seen=None):
    """`seen` مجموعة أو أي كائن فيه in وadd، يحفظه المستقبِل. بدونها لا يُكشف المعاد، ويقول الرد ذلك في `replay`."""
    h = {k.lower(): str(v) for k, v in dict(headers).items()}
    ident, stamp, sent = (h.get('webhook-' + k, '') for k in ('id', 'timestamp', 'signature'))
    no = lambda text: dict(ok=False, why=text)
    if not secret or len(secret) < 16: return no('سرّ التوقيع غير مضبوط أو قصير')
    if not (re.fullmatch(r'[\w-]{1,120}', ident, re.A) and re.fullmatch(r'\d{1,12}', stamp, re.A) and sent): return no('رؤوس التوقيع ناقصة')
    good = sign(secret, ident, stamp, body).encode()
    if not any([hmac.compare_digest(good, s.encode()) for s in sent.split(' ')[:8]]): return no('التوقيع لا يطابق')
    if abs(time.time() - int(stamp)) > window: return no('الإشعار خارج نافذة الوقت')
    if seen is not None:
        if ident in seen: return no('الإشعار نفسه وصل من قبل')
        seen.add(ident)
    try: event = json.loads(body)
    except ValueError: return no('المتن ليس JSON')
    return dict(ok=True, why='', id=ident, at=int(stamp), event=event, replay='unchecked' if seen is None else 'checked')


# ——— العرض ———
def projects(): return sorted(p.name for p in board.state().iterdir() if (p / 'integrations.json').is_file())


def board_data(ids=None):
    """للوحة ولأمر `list`: وصف الخدمات وآخر نتيجة لكل واحدة، بلا عنوان ولا مفتاح ولا اسم متغيّر."""
    out, have = [], projects()
    for p in ids or have:
        if p not in have: continue
        f = journal(p); runs = {}
        for line in f.read_text(encoding='utf-8').splitlines() if f.exists() else []:
            with contextlib.suppress(ValueError, AttributeError): row = json.loads(line); runs[row.get('service')] = {k: row.get(k) for k in ('at', 'op', 'result', 'status')}
        for s in registry(p).get('services') or []:
            auth = s.get('auth') if isinstance(s.get('auth'), dict) else {}
            out.append(dict(project=p, id=s.get('id', ''), service=str(s.get('service') or ''), kind=KINDS.get(s.get('kind'), str(s.get('kind') or '')), status=s.get('status', ''), statusText=STATUS.get(s.get('status'), ''),
                            role=str(s.get('role') or ''), can=s.get('can') or [], needs=s.get('needs') or [], note=str(s.get('note') or ''), checkedAt=s.get('checkedAt', ''), saved=bool(auth.get('saved')), open=auth.get('type', 'none') == 'none', last=runs.get(s.get('id'))))
    return out


def check():
    bad = []
    for f in sorted(CONNECTORS.glob('*.json')):
        try: c = connector(f.stem); leak = backup.leaks(json.dumps(c, ensure_ascii=False), backup.hidden())
        except ValueError as e: bad.append(f'connectors/{f.name}: {e}'); continue
        if leak: bad.append(f'connectors/{f.name}: فيه ما يشبه سراً')
    for p in projects():
        ids = [s.get('id') for s in registry(p)['services']]
        if len(ids) != len(set(ids)): bad.append(f'{p}: معرّف خدمة مكرّر')
        for s in registry(p)['services']:
            bad += [f'{p}/{s.get("id")}: {b}' for b in problems(s)]
            if s.get('connector'):
                try: ops = connector(s['connector'])['ops']; bad += [f'{p}/{s["id"]}: {o} غير موجودة في {s["connector"]}' for o in s.get('can', []) if o not in ops]
                except ValueError as e: bad.append(f'{p}/{s["id"]}: {e}')
    return bad


def bridges(projects=None):
    """جاهزية كل ربط قادم من السجلات نفسها: ما تمّ، وما ينقص، ومن عنده النقص. قراءة فقط: لا يفتح عنواناً ولا يربط شيئاً."""
    from tools import meter
    import shutil
    root = meter.ROOT / 'studio-state'; read = lambda f: json.loads(f.read_text(encoding='utf-8')) if f.is_file() else {}
    pids = projects or sorted(p.parent.name for p in root.glob('*/access.json')); site, app, panel, packs, verified = [], [], [], [], []
    for p in pids:
        acc = read(root / p / 'access.json'); targets = acc.get('targets') or []; seen = {k: [t for t in targets if t.get('kind') == k] for k in ('site', 'dashboard', 'app')}
        site += [p] if seen['site'] else []; app += [p] if seen['app'] else []; panel += [p] if seen['dashboard'] else []
        packs += [p] if any((root / p / 'posts').glob('*.json')) else []; verified += [p] if any(a.get('status') == 'verified' for a in read(root / p / 'channels.json').get('accounts') or []) else []
    social = [f for f in (meter.ROOT / 'connectors').glob('*lynomia*.json')]
    services = [s for p in pids for s in read(root / p / 'integrations.json').get('services') or [] if 'schedule' in (s.get('can') or []) and s.get('status') in ('testing', 'ready')]
    n, of = len(pids), lambda l: f'{len(l)} من {len(pids)}'
    row = lambda id, name, done, need: dict(id=id, name=name, done=done, need=need, state='connected' if not need else 'ready')
    return [
        row('social', 'النشر عبر لنوميا سوشال', [f'نصوص نشر محضّرة لكل منصّة في {of(packs)}', 'الجدولة والإلغاء ومنع التكرار وقراءة النتائج مجرّبة على خادم محلي'],
            ([] if social else ['توثيق واجهة لنوميا سوشال للمطوّرين: العناوين والحقول']) + ([] if services else ['حساب تجربة، ومفتاحه تضيفه أنت في إعدادات البيئة']) + ([] if len(verified) == n else [f'تأكيد حسابات الصفحات: مؤكَّد {of(verified)}']) + ['إذن مكتوب لكل فعل: مسوّدة، ثم جدولة، ثم نشر']),
        row('site', 'المواقع', [f'مسجّلة في {of(site)}، وتُستكشف وتُصوَّر ويُلاحظ ما تغيّر فيها', 'بلا دخول: الصفحات المفتوحة للزائر وحدها'], [] if len(site) == n else [f'رابط الموقع لـ{n - len(site)} مشاريع']),
        row('dashboard', 'لوحات التحكم من الداخل', ['الدخول وحفظ الجلسة مشفّرة لكل مشروع وحده مجرّبان على موقع تجريبي'] + ([f'مسجّلة في {of(panel)}'] if panel else []), ['رابط اللوحة وحساب عرض ببيانات وهمية لكل مشروع تريد تصويره من الداخل']),
        row('app', 'التطبيقات وملفات APK', [f'صفحة المتجر معروفة في {of(app)}', 'قراءة ملف APK وبصمته ونسبته إلى مشروعه مجرّبة بلا تثبيت'], ['ملف APK من عندك'] + ([] if shutil.which('adb') else ['هاتف أندرويد للتصوير، أو تسجيل شاشة منك: لا محاكي في بيئة العمل'])),
    ]


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    show = lambda x: print(json.dumps(x, ensure_ascii=False, indent=1))
    if argv[:1] == ['list']:
        for s in board_data():
            if len(argv) < 2 or s['project'] == argv[1]: print(f'{s["project"]:<16} {s["id"]:<18} {s["kind"]:<16} {s["statusText"]:<16} {s["service"]}')
        return
    if argv[:1] == ['ready']:
        for b in bridges(argv[1:2] or None): print(b['name']); [print('  ✓', x) for x in b['done']]; [print('  ينتظر:', x) for x in b['need']]
        return
    if argv[:1] == ['check']:
        bad = check(); print('\n'.join(bad) or 'سليم'); return sys.exit(1) if bad else None
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('project'); sub = p.add_subparsers(dest='do', required=True)
    x = sub.add_parser('add'); x.add_argument('file')
    x = sub.add_parser('call'); x.add_argument('service'); x.add_argument('op'); x.add_argument('--data'); x.add_argument('--send', action='store_true')
    x = sub.add_parser('release'); x.add_argument('service'); x.add_argument('key')
    x = sub.add_parser('oauth'); x.add_argument('service'); x.add_argument('step', choices=('start', 'finish', 'refresh'))
    a = p.parse_args(argv)
    load = lambda f: json.loads(Path(f).read_text(encoding='utf-8'))
    if a.do == 'add': print('حُفظت:', save(a.project, load(a.file))['id'])
    elif a.do == 'call': show(call(a.project, a.service, a.op, load(a.data) if a.data else {}, dry=not a.send))
    elif a.do == 'release': release(a.project, a.service, a.key); print('يمكن إعادة العمل الآن')
    elif a.step == 'start': show(oauth_start(a.project, a.service))
    elif a.step == 'refresh': show(oauth_refresh(a.project, a.service))
    else:
        import getpass
        need(sys.stdin.isatty(), 'auth', 'رابط العودة يُلصق في طرفية على جهاز المالك، لا في المحادثة ولا في أمر')
        show(oauth_finish(a.project, a.service, getpass.getpass('ألصق رابط العودة (لن يظهر): ')))


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try: main()
    except (ValueError, OSError) as e: sys.exit('توقف: ' + str(e))
