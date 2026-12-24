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
from drive_upload import access_token, ensure_folder, FOLDER_MIME, META_URL

from project import P, parent
PARENT = parent()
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

DECKS, OLD, PREFIX = 'كاروسيل', 'مؤجل غير صالح', 'carousel-'


def deck_name(name):
    """`carousel-key-ring-ar` داخل مجلد «كاروسيل» يكفيه `key-ring-ar`."""
    return name[len(PREFIX):] if name.startswith(PREFIX) else name


def deck_moves(tree):
    """ما يُنقل: [(المشروع، من، إلى، معرّف المجلد، اسمه الجديد)]. tree: {المشروع: {'images': [مجلدات], 'old': [مجلدات]}}."""
    return [(p, side, f['id'], f['name'], deck_name(f['name'])) for p in sorted(tree) for side in ('images', 'old') for f in tree[p].get(side) or [] if f['name'].startswith(PREFIX)]


def children(token, pid, only_folders=False):
    out, page = [], ''
    while True:
        q = {'q': f"'{pid}' in parents and trashed=false" + (f" and mimeType='{FOLDER_MIME}'" if only_folders else ''), 'fields': 'nextPageToken,files(id,name,mimeType)', 'pageSize': '200'}
        if page: q['pageToken'] = page
        with urllib.request.urlopen(urllib.request.Request(META_URL + '?' + urllib.parse.urlencode(q), headers={'Authorization': 'Bearer ' + token}), timeout=60) as r: d = json.loads(r.read())
        out += d['files']; page = d.get('nextPageToken')
        if not page: return out


def rename(token, fid, name):
    req = urllib.request.Request(f'{META_URL}/{fid}?fields=id,name', json.dumps({'name': name}).encode(), method='PATCH', headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read())


def carousels(dry=False):
    """توجيه المالك ٢٠٢٦-١٢-٢٢: «كل كاروسيل مجموعة صوره بملف لحاله جوا ملف الكاروسيل… عممه ع كل».

        مجلد المشروع / كاروسيل / اسم الكاروسيل / شرائحه

    يجمع ما كان في مجلد الصور العام، وما أُرشف يبقى داخل «مؤجل غير صالح» بالترتيب نفسه. نقل لا حذف."""
    token = access_token(); book = json.loads((ROOT / 'studio-state/drive.json').read_text(encoding='utf-8')); images = {f['name']: f['id'] for f in children(token, book['images'], True)}
    homes = {p: v for p, v in book.items() if p != 'images' and isinstance(v, str)}; homes.setdefault('lynomia-chat', '1Fiq57xQLXoQFtJKWA8XF3ZYrNG83ErJ-'); tree, src = {}, {}
    for p, home in homes.items():
        tree[p] = {}
        if p in images: src[p, 'images'] = images[p], home; tree[p]['images'] = children(token, images[p], True)
        box = next((f['id'] for f in children(token, home, True) if f['name'] == OLD), None); pics = box and next((f['id'] for f in children(token, box, True) if f['name'] == 'صور'), None)
        if pics: src[p, 'old'] = pics, box; tree[p]['old'] = children(token, pics, True)
    log, deck = [], {}
    for p, side, fid, was, name in deck_moves(tree):
        here, home = src[p, side]; print(('سيُنقل' if dry else 'يُنقل'), p, was, '→', (OLD + '/' if side == 'old' else '') + DECKS + '/' + name)
        if dry: continue
        if (p, side) not in deck: deck[p, side] = ensure_folder(token, home, DECKS)
        r = move(token, fid, deck[p, side], [here]); rename(token, fid, name); log.append({'project': p, 'id': fid, 'was': was, 'name': name, 'from': here, 'to': deck[p, side], 'ok': r['parents'] == [deck[p, side]]})
    if log:
        f = ROOT / 'studio-state/studio-overview/receipts/carousel-folders.json'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding='utf-8')
    print('المجموع', len(log), 'وكلها في مكانها' if all(x['ok'] for x in log) else 'وفيها ما لم ينتقل'); return log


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
    from tools import runs; runs.start(__file__)
    extra = [a for a in sys.argv[1:] if a not in ('--carousels', '--dry', '--go')]
    if extra or not {'--dry', '--go'} & set(sys.argv): sys.exit(f'{__doc__ or ""}\nينقل ملفات حقيقية على Drive: --dry للمعاينة و--go للتنفيذ، ومعهما --carousels للكاروسيل.')
    if '--carousels' in sys.argv: carousels('--dry' in sys.argv)
    else: main('--dry' in sys.argv)
