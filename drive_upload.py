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

def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()

def find_existing(token, parent, name):
    """لا تُنشأ نسخة ثانية لملف موجود."""
    q = urllib.parse.quote(f"name='{name}' and '{parent}' in parents and trashed=false")
    url = f'{META_URL}?q={q}&fields=files(id,name,size,sha256Checksum)'
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read()).get('files', [])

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
    req = urllib.request.Request(UPLOAD_URL + '?uploadType=resumable&fields=id,name,size,sha256Checksum',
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
    if versioned:
        out['versioned'] = versioned
    return out

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('file')
    p.add_argument('--parent', required=True, help='معرّف مجلد Drive')
    p.add_argument('--subfolder', help='اسم مجلد داخل الأب — يُنشأ إن لم يوجد')
    p.add_argument('--name', default='')
    p.add_argument('--mime', default='video/mp4')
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
    out = upload(path, parent, a.name or path.name, a.mime)
    if a.subfolder:
        out['folder'] = {'name': a.subfolder, 'id': parent}
    return out

if __name__ == '__main__':
    print(json.dumps(main(), ensure_ascii=False, indent=2))
