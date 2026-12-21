#!/usr/bin/env python3
"""هل يلمس محتوى الإطار حافّته اليمنى أو اليسرى؟

وُلد بعد الفيديو ٥٨: بطاقتان متجاورتان بلغتا ٩٫٣٥ وحدة وإطار Manim عرضه ٩،
فخرج طرفا السطر من الكادر ولم يُنذر شيء — `check_frames` رأسيٌّ وحده.
والعلاج الأصلي حارسُ عرضٍ في `fit_stage`، وهذا الفحص شاهدٌ عليه بعد التصيير.

    python3 tools/check_edges.py FILE.mp4 [FILE2.mp4 ...]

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
if __name__=='__main__':
    for v in sys.argv[1:]:
        h=edges(v)
        if h: print(Path(v).name, h)
