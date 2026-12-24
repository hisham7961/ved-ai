"""Studio V3. Run from repository root. All input JSON stays in this project's private area."""
import pathlib
import argparse, json, sys, subprocess
import atelier as lab
import board, studio
from tools import reel, review3

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=studio.slug)
    sub=p.add_subparsers(dest='action',required=True)
    sub.add_parser('show')
    sub.add_parser('suggest').add_argument('video',type=studio.slug)
    for k in ('update','audition'):
        q=sub.add_parser(k)
        q.add_argument('file',help='JSON relative to .studio-local/projects/PROJECT/')
        if k=='audition':q.add_argument('--send-approved',action='store_true')
    q=sub.add_parser('reference')
    q.add_argument('id',type=studio.slug)
    q.add_argument('file',help='File relative to library/references/')
    q.add_argument('--reviewed',action='store_true')
    for k in ('plan','test','speak'):
        q=sub.add_parser(k)
        q.add_argument('video',type=studio.slug)
        q.add_argument('id',type=studio.slug)
        if k in ('plan','speak'):q.add_argument('--hook',type=int,choices=(1,2,3))
        if k=='speak':q.add_argument('--send-approved',action='store_true')
        else:q.add_argument('--full',action='store_true')
        if k!='speak':q.add_argument('--silent',action='store_true',help='Explicitly request a visual-only draft')
        if k=='plan':q.add_argument('--take',type=studio.slug)
        if k=='test':
            q.add_argument('--hooks',type=int,choices=(1,2,3),nargs='+',default=[1,2])
            q.add_argument('--hypothesis',required=True)
            q.add_argument('--minimum',type=int,default=100)
            q.add_argument('--takes',type=studio.slug,nargs='+')
    q=sub.add_parser('render')
    q.add_argument('id',type=studio.slug)
    q.add_argument('--engine',choices=['local','remotion'],default='local')
    q.add_argument('--free-license-confirmed',action='store_true')
    args=p.parse_args()
    pid=args.project
    d=lab.load(pid)
    op=args.action
    if op=='suggest':return reel.suggest(d,args.video)
    if op=='show':return lab.public_view(d)
    if op in ('audition','update'):
        f=lab.local(studio.project_dir(pid),args.file,{'.json'})
        lab.require(f.stat().st_size<=1000000,'Split this input first')
        data=board.read(f,{})
        if op=='update':return lab.update(pid,data)
        return reel.audition(pid,data['text'],data['voices'],args.send_approved)
    if op=='speak':return reel.speech(pid,args.video,args.id,args.hook,args.send_approved)
    if op=='reference':return review3.reference(d,args.id,args.file,args.reviewed)
    if op=='render':return reel.render(d,args.id,args.engine,args.free_license_confirmed)
    if op in ('test','plan'):
        audio=args.take if op=='plan' else args.takes
        if bool(audio)==args.silent:p.error('Select an ElevenLabs take or explicitly request --silent for a visual draft.')
    if op=='test':r=reel.experiment(d,args.video,args.id,args.hooks,args.hypothesis,args.minimum,args.full,args.takes)
    if op=='plan':r=reel.plan(d,args.video,args.id,args.hook,args.take,args.full)
    lab.save(d)
    return r

if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    try:print(json.dumps(main(),ensure_ascii=False,indent=2))
    except (KeyError,TypeError,ValueError,IndexError,ImportError,OSError,AttributeError,argparse.ArgumentTypeError,subprocess.SubprocessError) as e:
        # الرسالة وحدها لا تقول أين وقع العطب، فضاعت محاولات على «Use a nonempty
        # line of text» و«Check production settings» بلا دلالة على الحقل.
        # آخر إطار في التتبّع يسمّي الملف والسطر، وهو كل ما يلزم للوصول إليه.
        import traceback
        frame = traceback.extract_tb(e.__traceback__)[-1]
        where = f'{pathlib.Path(frame.filename).name}:{frame.lineno}'
        sys.exit(f'Check studio inputs or tools ({where}): {e}')
    except Exception as e:
        sys.exit('Stopped: '+type(e).__name__+'. Check local logs and partial takes. Nothing was published.')
