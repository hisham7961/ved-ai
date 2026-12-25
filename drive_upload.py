"""رفع مباشر قابل للاستئناف إلى Google Drive. يقرأ الملف من القرص ولا يمرّ بوصلة MCP.

التفويض: OAuth بصلاحية drive.file وحدها — لا يرى إلا ما ينشئه هذا الاستوديو.
رمز الوصول يُجدَّد تلقائياً من refresh_token قبل كل رفع.
الأسرار تُقرأ من بيئة التشغيل ولا تُطبع ولا تُكتب في أي سجل.
"""
import argparse, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

TOKEN_URL = 'https://oauth2.googleapis.com/token'
UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
META_URL = 'https://www.googleapis.com/drive/v3/files'
SCOPE = 'https://www.googleapis.com/auth/drive.file'
CHUNK = 8 * 1024 * 1024          # مضاعف 256 كيلوبايت كما تشترط Google
RETRIES = 5

def need(ok, msg):
    if not ok:
        sys.exit('توقف: ' + msg)

def post(url, data, headers=None):
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, body, headers or {}, method='POST')
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())

def access_token():
    """يبدّل refresh_token برمز وصول جديد. لا يُطبع الرمز أبداً."""
    cid = os.getenv('GDRIVE_CLIENT_ID')
    sec = os.getenv('GDRIVE_CLIENT_SECRET')
    ref = os.getenv('GDRIVE_REFRESH_TOKEN')
    need(cid and sec and ref,
         'ينقص تفويض Drive. المطلوب في بيئة التشغيل: GDRIVE_CLIENT_ID و GDRIVE_CLIENT_SECRET و GDRIVE_REFRESH_TOKEN')
    try:
        out = post(TOKEN_URL, dict(client_id=cid, client_secret=sec,
                                   refresh_token=ref, grant_type='refresh_token'))
    except urllib.error.HTTPError as e:
        sys.exit('توقف: تجديد رمز الوصول فشل · HTTP ' + str(e.code) +
                 ' · ' + e.read().decode('utf-8', 'replace')[:200])
    need(out.get('access_token'), 'الرد لا يحمل رمز وصول')
    return out['access_token']

# نوع الملف يُقرأ من محتواه لا من قيمة افتراضية. في ٢٠٢٦-١٢-٢٢ رُفعت ٩٢ صورة بنوع
# video/mp4 لأن الأداة كانت تفترض الفيديو، ففتحها المالك من Drive مكسورة مع أن بصمتها
# مطابقة: البصمة تثبت البايتات ولا تثبت أن Drive سيعرضها.
KINDS = {'.mp4': ('video/mp4', lambda b: b[4:8] == b'ftyp'), '.png': ('image/png', lambda b: b[:8] == b'\x89PNG\r\n\x1a\n'),
         '.jpg': ('image/jpeg', lambda b: b[:3] == b'\xff\xd8\xff'), '.jpeg': ('image/jpeg', lambda b: b[:3] == b'\xff\xd8\xff'),
         '.webp': ('image/webp', lambda b: b[:4] == b'RIFF' and b[8:12] == b'WEBP'), '.pdf': ('application/pdf', lambda b: b[:5] == b'%PDF-'),
         '.mp3': ('audio/mpeg', lambda b: b[:3] == b'ID3' or b[:1] == b'\xff'), '.json': ('application/json', lambda b: b.lstrip()[:1] in b'{['),
         '.zip': ('application/zip', lambda b: b[:4] == b'PK\x03\x04'),
         '.svg': ('image/svg+xml', lambda b: b'<svg' in b or b'<?xml' in b), '.html': ('text/html', lambda b: b'<' in b),
         '.srt': ('application/x-subrip', lambda b: b'-->' in b), '.md': ('text/markdown', lambda b: True), '.txt': ('text/plain', lambda b: True)}

def kind(path):
    """نوع MIME من الامتداد، بشرط أن يصدّقه محتوى الملف نفسه."""
    known = KINDS.get(Path(path).suffix.lower())
    need(known, 'امتداد غير معروف للرفع: ' + Path(path).name)
    with open(path, 'rb') as f:
        head = f.read(4096)
    need(known[1](head), 'محتوى الملف لا يطابق امتداده: ' + Path(path).name)
    return known[0]

def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()

def find_existing(token, parent, name):
    """لا تُنشأ نسخة ثانية لملف موجود."""
    q = urllib.parse.quote(f"name='{name}' and '{parent}' in parents and trashed=false")
    url = f'{META_URL}?q={q}&fields=files(id,name,size,sha256Checksum,mimeType)'
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read()).get('files', [])

def everything(token):
    """كل ما رفعه الاستوديو، بمعرّفه: الاسم والبصمة والنوع وهل حُذف. قائمة بصفحات من ألف، لا طلب لكل ملف."""
    out, page = {}, ''
    while True:
        url = f'{META_URL}?pageSize=1000&spaces=drive&fields=nextPageToken,files(id,name,trashed,size,sha256Checksum,mimeType)' + ('&pageToken=' + urllib.parse.quote(page) if page else '')
        req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
        with urllib.request.urlopen(req, timeout=60) as r:
            d = json.loads(r.read())
        out.update((f['id'], f) for f in d.get('files', []))
        page = d.get('nextPageToken')
        if not page:
            return out

FOLDER_MIME = 'application/vnd.google-apps.folder'

def ensure_folder(token, parent, name):
    """يجد مجلداً باسمه داخل الأب أو ينشئه. لا يُنشأ مجلدان بالاسم نفسه.

    بنية Drive المعتمدة (توجيه المالك ٢٠٢٦-١٢-١٩):
        مجلد المشروع / مجلد الفيديو / النسخة العربية والنسخة الإنجليزية
    """
    q = urllib.parse.quote(
        f"name='{name}' and '{parent}' in parents and mimeType='{FOLDER_MIME}' and trashed=false")
    url = f'{META_URL}?q={q}&fields=files(id,name)'
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
    with urllib.request.urlopen(req, timeout=60) as r:
        hits = json.loads(r.read()).get('files', [])
    if hits:
        return hits[0]['id']
    meta = json.dumps({'name': name, 'parents': [parent], 'mimeType': FOLDER_MIME}).encode()
    req = urllib.request.Request(META_URL + '?fields=id,name', meta, method='POST', headers={
        'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())['id']

def start_session(token, parent, name, size, mime):
    meta = json.dumps({'name': name, 'parents': [parent]}).encode()
    req = urllib.request.Request(UPLOAD_URL + '?uploadType=resumable&fields=id,name,size,sha256Checksum,mimeType',
                                 meta, method='POST', headers={
        'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': str(size)})
    with urllib.request.urlopen(req, timeout=60) as r:
        loc = r.headers.get('Location')
    need(loc, 'الخادم لم يعطِ رابط جلسة رفع')
    return loc

def put_chunk(session, data, start, total):
    rng = f'bytes {start}-{start + len(data) - 1}/{total}'
    req = urllib.request.Request(session, data, method='PUT',
                                 headers={'Content-Length': str(len(data)), 'Content-Range': rng})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        if e.code == 308:                      # الجزء قُبل، تابع
            return 308, {}
        raise

def resume_point(session, total):
    """يسأل الخادم كم استلم فعلاً، فيُستأنف من حيث انقطع."""
    req = urllib.request.Request(session, b'', method='PUT',
                                 headers={'Content-Range': f'bytes */{total}'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return total if r.status in (200, 201) else 0
    except urllib.error.HTTPError as e:
        if e.code == 308:
            rng = e.headers.get('Range')
            return int(rng.split('-')[1]) + 1 if rng else 0
        raise

def version_name(name, n):
    stem, dot, ext = name.rpartition('.')
    return (stem or name) + '-v' + str(n) + (dot + ext if dot else '')

def upload(path, parent, name, mime):
    size = path.stat().st_size
    local = digest(path)
    token = access_token()
    # الاسم وحده لا يكفي: التسليم يثبت بالبصمة الكاملة.
    same = find_existing(token, parent, name)
    match = [f for f in same if f.get('sha256Checksum') == local]
    wrong = [f for f in match if f.get('mimeType') not in (None, mime)]
    need(not wrong, 'الملف موجود على Drive بنوع خاطئ (' + str(wrong and wrong[0].get('mimeType')) + ')، فلن يُفتح. صحّح نوعه أولاً.')
    if match:
        return dict(skipped=True, reason='مُسلّم سابقاً · البصمة الكاملة مطابقة',
                    files=match, localSha256=local, match=True)
    if same:
        # اسم مكرر ببصمة مختلفة: يُحفظ إصداراً مستقلاً كي تبقى النسخة المعتمدة سليمة.
        original, n = name, 2
        while n < 100:
            name = version_name(original, n)
            taken = find_existing(token, parent, name)
            hit = [f for f in taken if f.get('sha256Checksum') == local]
            if hit:
                return dict(skipped=True, reason='مُسلّم سابقاً تحت ' + name,
                            files=hit, localSha256=local, match=True)
            if not taken:
                break
            n += 1
        need(n < 100, 'كثرة إصدارات بنفس الاسم. راجع التسمية.')
        versioned = dict(asVersionOf=original, savedAs=name,
                         existing=[{k: f.get(k) for k in ('id', 'sha256Checksum')} for f in same])
    else:
        versioned = None
    session = start_session(token, parent, name, size, mime)
    sent, result = 0, {}
    with open(path, 'rb') as f:
        while sent < size:
            f.seek(sent)
            data = f.read(CHUNK)
            for attempt in range(RETRIES):
                try:
                    status, result = put_chunk(session, data, sent, size)
                    break
                except (urllib.error.HTTPError, urllib.error.URLError, OSError) as e:
                    if attempt == RETRIES - 1:
                        sys.exit('توقف: الرفع فشل عند ' + str(sent) + ' · ' + str(e))
                    time.sleep(2 ** attempt)
                    sent = resume_point(session, size)   # استأنف من نقطة الخادم
                    f.seek(sent)
                    data = f.read(CHUNK)
            sent += len(data)
            print(f'  {sent*100//size}%  ({sent:,}/{size:,})', file=sys.stderr)
    out = dict(skipped=False, localSha256=local, size=size, drive=result,
               match=result.get('sha256Checksum') == local if result.get('sha256Checksum') else None)
    # التسليم يثبت بشرطين: البايتات نفسها، ونوع يفتحه Drive على حقيقته
    need(result.get('mimeType') in (None, mime), 'Drive سجّل الملف بنوع ' + str(result.get('mimeType')) + ' بدل ' + mime)
    out['opened'] = opened(token, result['id'], path, mime) if result.get('id') else None
    if out['opened'] is False:
        out['match'] = False      # البايتات وصلت، لكن Drive لم يقرأها صورةً: ليس تسليماً
    if versioned:
        out['versioned'] = versioned
    return out

def opened(token, fid, path, mime, tries=8):
    """هل يفتح Drive الصورة فعلاً؟ يقرأ أبعادها من عنده ويقارنها بالملف. غير الصور: None."""
    if mime != 'image/png':
        return None
    head = Path(path).read_bytes()[16:24]
    want = (int.from_bytes(head[:4], 'big'), int.from_bytes(head[4:], 'big'))
    for _ in range(tries):
        req = urllib.request.Request(f'{META_URL}/{fid}?fields=mimeType,hasThumbnail,imageMediaMetadata(width,height)',
                                     headers={'Authorization': 'Bearer ' + token})
        with urllib.request.urlopen(req, timeout=60) as r:
            got = json.loads(r.read())
        size = got.get('imageMediaMetadata') or {}
        if got.get('hasThumbnail') and (size.get('width'), size.get('height')) == want:
            return True
        time.sleep(2)
    return False

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('file')
    p.add_argument('--parent', required=True, help='معرّف مجلد Drive')
    p.add_argument('--subfolder', help='اسم مجلد داخل الأب — يُنشأ إن لم يوجد')
    p.add_argument('--name', default='')
    p.add_argument('--mime', default='', help='يُستنتج من الملف؛ لا يُكتب إلا لنوع لا تعرفه الأداة')
    p.add_argument('--expect-sha256', default='', help='البصمة المعتمدة؛ يتوقف إن لم تطابق')
    a = p.parse_args()
    path = Path(a.file).resolve()
    need(path.is_file(), 'الملف غير موجود: ' + str(path))
    if a.expect_sha256:
        d = digest(path)
        need(d == a.expect_sha256, 'البصمة لا تطابق المعتمد. المحلي ' + d)
    parent = a.parent
    if a.subfolder:
        parent = ensure_folder(access_token(), a.parent, a.subfolder)
    out = upload(path, parent, a.name or path.name, a.mime or kind(path))
    if a.subfolder:
        out['folder'] = {'name': a.subfolder, 'id': parent}
    return out

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    print(json.dumps(main(), ensure_ascii=False, indent=2))
