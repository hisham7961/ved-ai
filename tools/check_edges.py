#!/usr/bin/env python3
"""هل يلمس محتوى الإطار حافّته اليمنى أو اليسرى؟

وُلد بعد الفيديو ٥٨: بطاقتان متجاورتان بلغتا ٩٫٣٥ وحدة وإطار Manim عرضه ٩،
فخرج طرفا السطر من الكادر ولم يُنذر شيء — `check_frames` رأسيٌّ وحده.
والعلاج الأصلي حارسُ عرضٍ في `fit_stage`، وهذا الفحص شاهدٌ عليه بعد التصيير.

    python3 tools/check_edges.py FILE.mp4 [FILE2.mp4 ...]
    python3 tools/check_edges.py --photo FILE.mp4 …      المشهد الواقعي

المشهد الواقعي يلمس الحافتين دائماً لأنه يملأ الإطار، وكلامه يحرسه `lux/shot.mjs` عند تصوير لوحه. فيبقى هنا عطب واحد:
شريط أسود على حافة من الأربع (مشهد أضيق من إطاره أو مزاح عنه). ويخرج بـ ١ إن وُجد.

يطبع اسم الملف ولحظات اللمس. **حدّ معلوم**: هالةُ الخلفية ورقائقُ الحدود
تلمس الشريط أحياناً بلا قصٍّ فعليّ، فاللحظة المطبوعة تُعاين بالعين قبل الحكم.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image

def edges(video, samples=10, tol=55, minpix=4, band=10):
    out = subprocess.run(['ffprobe','-v','error','-show_entries','format=duration',
                          '-of','csv=p=0',video],capture_output=True,text=True).stdout.strip()
    try: dur=float(out)
    except Exception: return None
    hits=[]
    with tempfile.TemporaryDirectory() as t:
        for i in range(samples):
            at=dur*(i+.5)/samples
            f=Path(t)/f'{i}.png'
            subprocess.run(['ffmpeg','-v','error','-ss',f'{at:.2f}','-i',video,
                            '-frames:v','1','-y',str(f)],capture_output=True)
            if not f.is_file(): continue
            a=np.asarray(Image.open(f).convert('L')).astype(int)
            bg=np.median(np.concatenate([a[:4].ravel(),a[-4:].ravel()]))
            d=np.abs(a-bg)>tol
            if d[:, :band].sum()>minpix or d[:, -band:].sum()>minpix:
                hits.append(round(at,1))
    return hits
def bars(a, band=.008, dark=10):
    """حوافّ الإطار التي عليها شريط أسود تماماً وما بعده مضيء. أغمق خامة عندنا (كحلي أو رخام أخضر) لا تنزل إلى هذا السواد."""
    h, w = a.shape; bx, by = max(2, round(w*band)), max(2, round(h*band))
    side = {'يمين': (a[:, -bx:], a[:, -w//4:]), 'يسار': (a[:, :bx], a[:, :w//4]), 'أعلى': (a[:by], a[:h//4]), 'أسفل': (a[-by:], a[-h//4:])}
    return [k for k, (e, n) in side.items() if np.percentile(e, 99) <= dark and np.percentile(n, 90) > 40]


def photo_bars(video, samples=10):
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video],
                               capture_output=True, text=True, check=True).stdout)
    out = []
    for i in range(samples):
        at = dur*(i+.5)/samples
        raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{at:.2f}', '-i', video, '-frames:v', '1', '-vf', 'scale=720:-2',
                              '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
        out += [(round(at, 1), k) for k in bars(np.frombuffer(raw, np.uint8).reshape(-1, 720).astype(int))]
    return out


if __name__=='__main__':
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    if '--photo' in sys.argv:
        found = {v: photo_bars(v) for v in sys.argv[1:] if v != '--photo'}
        for v, hit in found.items():
            print(Path(v).name, '· شريط أسود: ' + '، '.join(f'{side} عند {at}ث' for at, side in hit) if hit else '· الحوافّ سليمة')
        sys.exit(1 if any(found.values()) else 0)
    for v in sys.argv[1:]:
        h=edges(v)
        if h: print(Path(v).name, h)
