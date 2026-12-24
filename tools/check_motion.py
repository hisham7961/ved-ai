"""Isolated, non-commercial two-second integration test with a tone, test chart and still."""
import argparse, json, os, shutil, sys, tempfile
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import atelier as lab
import board, studio
from tools import meter, reel, draft, voice

def test(engine,font,eligible,full,mode):
    # Keep all generated data in a disposable private project. No client data is read.
    meter.STATE.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='verify-v3-',dir=meter.STATE) as td, \
            patch.object(meter,'STATE',Path(td)),patch.object(board,'state',return_value=Path(td)/'records'):
        pid,vid='fictional','demo'
        library=lab.media(pid)
        library.mkdir(parents=True)
        state=board.state()/pid
        board.write(state/'board.json',dict(name='اختبار مؤقت'))
        f=studio.new(pid,vid)
        face='test'+font.suffix.lower()
        shutil.copyfile(font,library/face)
        audio=f/'edit'/'test'
        audio.mkdir()
        def gen(source,*args):
            reel.cmd('ffmpeg','-v','error','-f','lavfi','-i',source,*args)
        gen('color=c=0x588dd1:s=360x640:d=1','-threads','1','-frames:v','1',library/'test.png')
        gen('testsrc2=s=360x640:d=2:r=30','-c:v','libx264','-pix_fmt','yuv420p',library/'test.mp4')
        gen('sine=f=440:d=1:r=48000','-c:a','libmp3lame',audio/'voice.mp3')
        # This isolated tone is a test double for a verified recording, never a client asset.
        duration=float(draft.probe(audio/'voice.mp3')['format']['duration'])
        hooks=['فحص بصري','مراجعة عينة','شاهد النتيجة']
        lines=[hooks[0],'نهاية الفحص']
        board.write(audio/'receipt.json',dict(provider='ElevenLabs',digest=lab.sha(audio/'voice.mp3'),
            fingerprint=voice.fingerprint(lines,'test-narrator','eleven_v3'),fixture=True))
        board.write(audio/'timings.json',dict(duration=duration,cues=[dict(text=line,startSec=i*.5,endSec=i*.5+.46) for i,line in enumerate(lines)]))
        events=[dict(op='brand',reviewed=True,name='اختبار',build='test',audience='فحص',dialect='عربية',colors=['#171439','#91eae9'],logo='test.png',font=face),
          dict(op='idea',id='intro',title='فيلم فحص',market='عينة',kind='question',angle='فحص الآلة',evidence='رسم هندسي',seen=lab.today())]
        for name,ext in [('first','png'),('next','mp4')]:
            events.append(dict(op='shot',id=name,feature='أشكال',build='test',seen=lab.today(),rightsOK=True,privacyOK=True,
                focus=[.32,.45,.3,.12],file='test.'+ext,proof='أنماط مولّدة للاختبار'))
        events.append(dict(op='voice',id='fixture',heard=True,ownerChoice=True,name='عينة اختبار',reason='تجربة معزولة',
                           voice='test-narrator',model='eleven_v3'))
        lab.update(pid,events)
        scenes=[dict(line=text,visual='بطاقة',shot=k,hold=1,privacyOK=True,rightsOK=True) for text,k in zip(lines,['first','next'])]
        if mode=='contrast':scenes[1]['also']='first'
        board.write(f/'edit'/'creative.json',dict(hooks=hooks,selected=1,why='عينة',visualReview=True,idea='intro',
            settings=dict(template=mode),scenes=scenes))
        d=lab.load(pid)
        reel.plan(d,vid,'a',take='test',full=full)
        lab.save(d)
        result=reel.render(d,'a',engine,eligible)
        lab.require(all(Path(result[k]).stat().st_size>0 for k in ('output','review','captions','cover')),'Missing export')
        r=lab.load(pid)['reviews']['a']
        lab.require(r['technical']=='passed' and r['humanReview']=='pending','Check reviewer states')
        return dict(engine=engine,template=mode,technical=r['technical'],humanReview=r['humanReview'],
            audio='generated test tone',fps=r['fps'],width=r['width'],height=r['height'],video='generated test chart')

if __name__=='__main__':
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    parser=argparse.ArgumentParser()
    parser.add_argument('--engine',choices=['local','remotion'],default='local')
    parser.add_argument('--free-license-confirmed',action='store_true')
    parser.add_argument('--full',action='store_true')
    parser.add_argument('--template',choices=lab.FORMATS,default='contrast')
    parser.add_argument('--font',type=Path,default=meter.STATE/'fonts'/'Cairo-Bold.ttf')
    args=parser.parse_args()
    print(json.dumps(test(args.engine,args.font,args.free_license_confirmed,args.full,args.template),indent=2))
