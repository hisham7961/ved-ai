#!/usr/bin/env python3
"""يبني props.json للنسخة من توقيت الصوت المقاس وتسمياتها ولغتها.

    python3 make_en.py VIDEO TAKE [ar|en]
"""
import json, pathlib, sys
from project import P
def main(video, take, lang='ar'):
    V=pathlib.Path('.studio-local/projects')/P/'videos'/video
    t=json.loads((V/'edit'/take/'timings.json').read_text(encoding='utf-8'))
    cues=[{'start':c['startSec'],'end':c['endSec']} for c in t['cues']]
    cues[-1]['end']=max(cues[-1]['end'], t['duration'])
    caps=[s['caption'] for s in json.loads((V/'edit/creative.json').read_text(encoding='utf-8'))['scenes']]
    if len(caps)!=len(cues):
        print(f'عدد غير مطابق: تسميات {len(caps)} · مقاطع {len(cues)}'); return 1
    (V/'props.json').write_text(json.dumps({'cues':cues,'captions':caps,'lang':lang},
                                            ensure_ascii=False,indent=1),encoding='utf-8')
    print(f'{video} · {len(cues)} مشهد · {round(cues[-1]["end"],2)}ث · {lang}')
    return 0
if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main(*sys.argv[1:]))
