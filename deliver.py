#!/usr/bin/env python3
"""يسلّم نسخة بعد مشاهدتها: يرفعها بالملف الأصلي، ويطابق البصمة، ويسجّل الإيصال واللوحة.

لا يُشغَّل إلا بعد مشاهدة الإطارات — الأداة لا تفحص ذلك ولا تستطيع.

بنية Drive (توجيه المالك ٢٠٢٦-١٢-١٩): مجلد المشروع / **مجلد لكل فيديو** /
النسختان العربية والإنجليزية معاً فيه. المجلد يُنشأ إن لم يوجد، ولا يتكرّر.

    python3 deliver.py VIDEO CUT اسم-الملف.mp4 "ملاحظة" [ar|en]
"""
import hashlib, json, pathlib, shutil, subprocess, sys

P, PARENT = 'lynomia-chat', '1Fiq57xQLXoQFtJKWA8XF3ZYrNG83ErJ-'
ROOT = pathlib.Path(__file__).parent

def main(video, cut, name, note='', lang='ar'):
    src = ROOT / '.studio-local/projects' / P / 'videos' / video / 'export' / f'{cut}.mp4'
    if not src.is_file(): print('لا ملف:', src); return 1
    data = src.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    secs = json.loads(subprocess.run(
        ['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(src)],
        capture_output=True, text=True).stdout)['format']['duration']

    tmp = pathlib.Path('/tmp/claude-0/s/674975012569/scratchpad') / name
    shutil.copy(src, tmp)
    r = subprocess.run(['python3','drive_upload.py',str(tmp),'--parent',PARENT,
                        # اللاحقة تُسقط: النسختان في مجلد الفيديو الواحد
                        '--subfolder', video[:-3] if video.endswith('-en') else video,
                        '--expect-sha256',sha],
                       capture_output=True, text=True, cwd=ROOT)
    out = r.stdout[r.stdout.find('{'):]
    try: res = json.loads(out)
    except Exception: print('فشل الرفع:', r.stdout[-300:], r.stderr[-300:]); return 1
    if not res.get('match'): print('البصمة لم تطابق — لم يُسجَّل شيء'); return 1

    rec = ROOT / 'studio-state' / P / 'receipts' / (video[:-3] if video.endswith('-en') else video)
    rec.mkdir(parents=True, exist_ok=True)
    (rec / f'{name}.json').write_text(json.dumps({
        'project': P, 'video': video, 'name': name,
        'fileId': res['drive']['id'], 'sha256Checksum': sha, 'size': len(data),
        'status': 'checksum-verified', 'verifiedAt': '2026-12-19T17:00:00+03:00',
        'run': cut, 'seconds': round(float(secs), 2), 'lang': lang,
        'folder': res.get('folder', {}),
        'approvedBy': 'خبير الفيديو · وكيل ذكاء اصطناعي (ليس إنساناً)',
        'ownerReview': 'pending', 'note': note,
    }, ensure_ascii=False, indent=2), encoding='utf-8')

    bp = ROOT / 'studio-state' / P / 'board.json'
    b = json.loads(bp.read_text(encoding='utf-8'))
    for v in b['videos']:
        if v['id'] == video:
            v.update(version=cut, seconds=round(float(secs), 2), filename=name, note=note or v.get('note',''),
                     next='سُلّمت بالبصمة بعد المشاهدة · النسخ السابقة باقية · الفحص السمعي البشري معلّق')
    bp.write_text(json.dumps(b, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"{name}  ·  {round(float(secs),2)} ث  ·  {sha[:12]}  ·  {res['drive']['id']}")
    return 0

if __name__ == '__main__':
    if len(sys.argv) < 4: print(__doc__); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
