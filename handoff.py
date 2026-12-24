"""A per-project JSON checkpoint. Transport through the user's private Drive is a separate step."""
import argparse, json, hashlib, re, tempfile, sys
from pathlib import Path
import board, studio
from tools import meter
RESERVED={"studio-test","studio-demo","studio-overview"}
def checked(project):
    studio.slug(project)
    if project in RESERVED:raise ValueError('Reserved project')
    base=board.state()/project
    if base.absolute()!=base.resolve():raise ValueError('Linked state directory')
    return base
def filesafe(name):
    key=r'[a-z0-9][a-z0-9_-]{0,59}'
    return (name in {'MEMORY.md','STYLE.md','production.json','board.json','channels.json','usage.json'} or
            bool(re.fullmatch('work/'+key+r'\.json',name)) or
            bool(re.fullmatch('receipts/(?!studio-backup/)'+key+r'/[a-z0-9][a-z0-9_-]{0,63}\.(?:mp4|jpg|png|mp3|txt|srt|vtt)\.json',name)))
def validate(data,project):
    if data.get('project')!=project or data.get('format')!='studio-state-1':raise ValueError('Wrong project or format')
    m=data['files']
    if not isinstance(m,dict) or not {'MEMORY.md','board.json','channels.json'}<=m.keys():raise ValueError('Incomplete checkpoint')
    for n,t in m.items():
        if not filesafe(n) or not isinstance(t,str):raise ValueError('Invalid checkpoint file')
        board.clean(t,5000000)
        if n.endswith('.json') and not isinstance(json.loads(t),dict):raise ValueError('Invalid JSON object')
        if n=='production.json':
            import atelier
            ledger=json.loads(t)
            if (ledger.get('project')!=project or ledger.get('version')!=3 or
                not all(isinstance(ledger.get(k),dict) for k in (*atelier.TABLES,'brand'))):
                raise ValueError('Production snapshot belongs to a different project or version')
    return m
def pack(project):
    base=checked(project)
    if not base.is_dir():raise ValueError('Unknown project')
    board.project_data(project)
    m={}
    for p in sorted(base.rglob('*')):
        if p.is_symlink():raise ValueError('Linked file')
        n=p.relative_to(base).as_posix()
        if p.is_file() and filesafe(n):m[n]=p.read_text(encoding='utf8')
    data=dict(format='studio-state-1',project=project,files=m)
    validate(data,project)
    raw=json.dumps(data,ensure_ascii=False,sort_keys=True).encode('utf8')
    if len(raw)>5000000:raise ValueError('Review or archive the oldest records')
    name='memory-'+hashlib.sha256(raw).hexdigest()[:16]+'.json'
    p=studio.project_dir(project)/'videos'/'studio-backup'/'export'/name
    if p.resolve()!=p.absolute():raise ValueError('Linked export path')
    p.parent.mkdir(exist_ok=True,parents=True)
    if not p.exists():
        with p.open('xb') as f:f.write(raw)
    if p.read_bytes()!=raw:raise ValueError('Unexpected existing export')
    return p
def read_snapshot(project,path):
    checked(project)
    p=Path(path).absolute()
    if p.resolve()!=p or not p.is_relative_to(meter.STATE.resolve()) or p.stat().st_size>5000000:raise ValueError('Use original checkpoint inside .studio-local')
    raw=p.read_bytes()
    if p.name!='memory-'+hashlib.sha256(raw).hexdigest()[:16]+'.json':raise ValueError('Name or contents changed')
    return validate(json.loads(raw.decode('utf8')),project)
def restore(project,path):
    base=checked(project)
    m=read_snapshot(project,path)
    if base.exists():raise ValueError('Existing project. Review differences manually. Nothing replaced.')
    base.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=base.parent,prefix='.restore-') as t:
        tmp=Path(t)/project
        for name,body in m.items():board.write(tmp/name,body)
        if base.exists():raise ValueError('State has changed')
        tmp.rename(base)
    return base
if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    ap=argparse.ArgumentParser()
    ap.add_argument("action",choices=['pack','inspect','restore'])
    ap.add_argument("project",type=studio.slug)
    ap.add_argument("file",nargs='?')
    ap.add_argument('--reviewed',action="store_true")
    a=ap.parse_args()
    try:
        if a.action=='pack':print(pack(a.project))
        elif not a.file:ap.error('Select a checkpoint')
        elif a.action=='inspect':print(json.dumps(list(read_snapshot(a.project,a.file)),indent=2))
        elif a.reviewed:print(restore(a.project,a.file))
        else:ap.error('Check source and review the checkpoint first')
    except (KeyError,AttributeError,ValueError,TypeError,OSError) as exc:sys.exit("Check project checkpoint: "+str(exc))
