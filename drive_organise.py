#!/usr/bin/env python3
"""ينقل كل نسخة مسلَّمة إلى مجلد الفيديو الخاص بها على Drive.

البنية المعتمدة (توجيه المالك ٢٠٢٦-١٢-١٩):
    مجلد المشروع / مجلد الفيديو / النسخة العربية والنسخة الإنجليزية معاً

يقرأ الإيصالات تحت `studio-state/PROJECT/receipts/VIDEO/` فيعرف أي ملف لأي فيديو،
ثم ينقله بتبديل الأب. ولا ينقل ما هو في مكانه، ولا يلمس ما ليس في الإيصالات.
يحدّث كل إيصال بمعرّف مجلده بعد النقل الفعلي، لا قبله.
"""
import json, os, pathlib, sys, urllib.parse, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from drive_upload import access_token, ensure_folder, META_URL

P, PARENT = 'lynomia-chat', '1Fiq57xQLXoQFtJKWA8XF3ZYrNG83ErJ-'
ROOT = pathlib.Path(__file__).parent

def parents_of(token, file_id):
    req = urllib.request.Request(f'{META_URL}/{file_id}?fields=id,name,parents',
                                 headers={'Authorization': 'Bearer ' + token})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())

def move(token, file_id, add, remove):
    q = urllib.parse.urlencode({'addParents': add, 'removeParents': ','.join(remove),
                                'fields': 'id,name,parents'})
    req = urllib.request.Request(f'{META_URL}/{file_id}?{q}', b'{}', method='PATCH',
                                 headers={'Authorization': 'Bearer ' + token,
                                          'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())

def main(dry=False):
    token = access_token()
    base = ROOT / 'studio-state' / P / 'receipts'
    folders, moved, already, missing = {}, [], [], []
    for rec in sorted(base.glob('*/*.json')):
        video = rec.parent.name
        d = json.loads(rec.read_text(encoding='utf-8'))
        fid = d.get('fileId')
        if not fid:
            missing.append(rec.name); continue
        if video not in folders:
            folders[video] = ensure_folder(token, PARENT, video)
        target = folders[video]
        info = parents_of(token, fid)
        cur = info.get('parents', [])
        if target in cur:
            already.append(info['name']); continue
        if dry:
            moved.append(info['name'] + ' → ' + video); continue
        move(token, fid, target, [p for p in cur if p != target])
        d['folder'] = {'name': video, 'id': target}
        rec.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8')
        moved.append(info['name'] + ' → ' + video)
    print(json.dumps({'folders': len(folders), 'moved': moved,
                      'alreadyInPlace': len(already), 'noFileId': missing},
                     ensure_ascii=False, indent=1))
    return 0

if __name__ == '__main__':
    sys.exit(main(dry='--dry' in sys.argv))
