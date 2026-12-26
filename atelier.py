"""Per-project production ledger. Only small, typed records enter the private checkpoint."""
import difflib, hashlib, json, re
from pathlib import Path
import board, creative, studio, team
from tools import draft, voice

FORMATS = ('hero-3d','steps','contrast','counter','screen')
SETTINGS = {'pace':('calm','normal','fast'),'motion':('soft','normal','punch'),
            'pointer':('on','off'),'effects':('on','off'),'template':('auto',)+FORMATS}
MOVIES = {'.mp4','.mov','.webm'}
STILLS = {'.jpg','.jpeg','.png'}
FONTS = {'.ttf','.otf','.woff','.woff2'}
TABLES = ('shots','ideas','feedback','references','takes','runs','tests','results','reviews')
def require(ok,message):
    if not ok: raise ValueError(message)
def local(root,name,extensions=None,exists=True):
    root=Path(root).absolute()
    require(isinstance(name,str) and name and not re.search(r'[\x00-\x1f\\:]',name),'Unsafe name')
    rel=Path(name)
    require(not rel.is_absolute() and '..' not in rel.parts and rel.parts,'Relative name required')
    p=root/rel
    require(p.absolute()==p.resolve() and p.is_relative_to(root),'Linked path refused')
    if extensions: require(p.suffix.lower() in extensions,'Wrong extension')
    if exists: require(p.is_file(),'Missing local asset: '+p.name)
    return p
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1<<20),b''): h.update(b)
    return h.hexdigest()
def short(t,n=220):
    t=board.clean(t,n)
    require(t,'Missing text')
    return t
def date(t):
    v=board.day(t)
    require(v and v<=board.now().date().isoformat(),'Use the actual observation date')
    return v
def normal(t):
    s=' '.join(creative.words(t)).casefold().translate(str.maketrans('أإآىة','ااايه'))
    require(s,'Empty phrase')
    return s
def similarity(a,b):
    a,b=normal(a),normal(b)
    x,y=set(a.split()),set(b.split())
    return max(len(x&y)/len(x|y),difflib.SequenceMatcher(None,a,b).ratio())
def base(pid):
    studio.slug(pid)
    require(pid not in {'studio-demo','studio-test','studio-overview','studio-backup'},'Use a real project id')
    p=board.state()/pid
    require(p.resolve()==p.absolute() and local(p,'board.json').is_file(),'Restore or init project first')
    return p
class Ledger(dict):
    revision=None

def load(pid):
    p=base(pid)
    store=p/'production.json'
    revision=sha(store) if store.is_file() and not store.is_symlink() else None
    data=board.read(store,None)
    if data is None:
        data=dict(version=3,project=pid,brand={},**{k:{} for k in TABLES})
    require(data.get('version')==3 and data.get('project')==pid,'Wrong ledger identity')
    require(all(isinstance(data.get(k),dict) for k in (*TABLES,'brand')),'Unknown ledger format')
    # Upgrade V3 preferences lazily. Keep historical runs and samples for audit.
    b=data['brand']
    if b and b.get('provider')!=voice.PROVIDER:
        for key in ['voice','voiceReason','voiceLabel','model']:b.pop(key,None)
        b['provider']=voice.PROVIDER
    require(isinstance(data.setdefault('narrations',{}),dict),'Invalid narration records')
    result=Ledger(data)
    result.revision=revision
    return result
def save(d):
    require(len(json.dumps(d,ensure_ascii=False).encode())<3000000,'Archive old work before continuing')
    path=base(d['project'])/'production.json'
    with board.locked('ledger-'+d['project']):          # قفل يموت مع صاحبه: ملف القفل القديم كان يبقى بعد القتل ويمنع كل حفظ
        require(not path.is_symlink() and (sha(path) if path.is_file() else None)==d.revision,
                'Another update has been saved. Refresh this project before retrying.')
        board.write(path,d)
        d.revision=sha(path)
def media(pid):
    return studio.project_dir(pid)/'library'
def settings(v):
    require(isinstance(v,dict) and all(k in SETTINGS and x in SETTINGS[k] for k,x in v.items()),'Check production settings')
    return v
def today():return board.now().date().isoformat()
def add(d,table,key,data):
    require(studio.slug(key) not in d[table],'ID already used: '+key)
    d[table][key]=dict(data,id=key,at=board.now().isoformat())
    return d[table][key]
def item(d,table,key):
    require(studio.slug(key) in d[table],'Unknown '+table+' ID '+key)
    return d[table][key]
def upload_meta(root,name,ext):
    f=local(root,name,ext)
    return dict(file=name,digest=sha(f))
def shot_status(d,shot,verify=True):
    if shot.get('retired') or shot['build']!=d['brand'].get('build'):return 'outdated'
    try:p=local(media(d['project']),shot['file'],MOVIES|STILLS)
    except (OSError,ValueError):return 'missing'
    return 'changed' if verify and sha(p)!=shot['digest'] else 'ready'
def rectangle(box):
    if box is None:return None
    require(isinstance(box,list) and len(box)==4 and all(board.num(n,1)!=None for n in box),'Normalized [x,y,width,height] expected')
    x,y,w,h=box
    require(w>0 and h>0 and x+w<=1.000001 and y+h<=1.000001,'Focus outside screenshot')
    return box
def ingest(d,r):
    pid=d['project']
    op=r['op']
    root=media(pid)
    b=d['brand']
    if op=='brand':
        require(r.get('reviewed') is True,'Review brand assets and usage rights')
        colors=r['colors']
        require(len(colors)==2 and all(re.fullmatch('#[0-9A-Fa-f]{6}',c) for c in colors),'Two hex colors needed')
        new=dict(name=short(r['name'],32),build=short(r['build'],64),audience=short(r['audience']),
                 dialect=short(r['dialect'],60),colors=colors,settings=settings(r.get('settings',{})),
                 fontName=short(r.get('fontName','Cairo'),60),provider=voice.PROVIDER,
                 font=upload_meta(root,r['font'],FONTS))
        if r.get('logo'):new['logo']=upload_meta(root,r['logo'],STILLS)
        for field in ('voice','voiceLabel','model','voiceReason','voiceProfile','voiceLocked','voiceAt','voiceDialect','voiceSample'):
            if field in b:new[field]=b[field]
        d['brand']=new
        return
    key=studio.slug(r['id'])
    if op=='shot':
        require(r.get('rightsOK') is True and r.get('privacyOK') is True,'Review usage and privacy first')
        require(r['build']==b['build'],'Wrong build')
        asset=upload_meta(root,r['file'],STILLS|MOVIES)
        f=root/r['file']
        info=draft.probe(f)
        stream=next((s for s in info['streams'] if s['codec_type']=='video'),None)
        require(stream and 0<stream['width']<=8192 and 0<stream['height']<=8192,'Check source dimensions')
        clip=f.suffix.lower() in MOVIES
        length=board.num(float(info['format']['duration']),600) if clip else None
        require(not clip or length>0,'Empty clip')
        add(d,'shots',key,dict(**asset,feature=short(r['feature']),proof=short(r['proof']),
            build=b['build'],seen=date(r['seen']),focus=rectangle(r.get('focus')),
            width=stream['width'],height=stream['height'],seconds=length))
    elif op=='retire':
        item(d,'shots',key)['retired']=short(r['reason'])
    elif op=='idea':
        title=short(r['title'])
        for old in d['ideas'].values():
            if similarity(title,old['title'])>=.84:
                require(normal(title)!=normal(old['title']) and r.get('retestOf')==old['id'] and r.get('change'),
                        'Similar idea: '+old['id']+'. State a different hypothesis and retestOf.')
        kind=r['kind']
        require(kind in ('trend','rival','question','tutorial','reference'),'Unknown idea source')
        source=team.validate_url(board.clean(r.get('url'),600))
        seen=date(r['seen'])
        exp=board.day(r.get('until'))
        require(not exp or exp>=seen,'Invalid expiry')
        if kind=='trend':require(exp and source,'Date the signal, cite it and set a review date')
        rival=board.clean(r.get('rival'),60)
        if kind=='rival':
            require(source and rival in [x['id'] for x in board.read(base(pid)/'channels.json',{}).get('competitors',[])],'Link a registered rival and its source')
        ref=board.clean(r.get('reference'),60)
        if kind=='reference':
            require(item(d,'references',ref).get('reading'),'Review reference before adapting it')
        add(d,'ideas',key,dict(title=title,kind=kind,angle=short(r['angle']),evidence=short(r['evidence']),
            seen=seen,until=exp,reference=ref,market=short(r['market']),url=source,rival=rival,
            change=board.clean(r.get('change')),retestOf=board.clean(r.get('retestOf'),60)))
    elif op=='refresh':
        row=item(d,'ideas',key)
        day=date(r['seen'])
        exp=board.day(r['until'])
        require(day>=row['seen'] and exp>=day,'Check the next review date')
        source=team.validate_url(short(r['url'],600))
        row.setdefault('history',[]).append({k:row[k] for k in ('seen','until','url','evidence')})
        row.update(seen=day,until=exp,url=source,evidence=short(r['evidence']))
    elif op=='review':
        row=item(d,'reviews',key)
        run=item(d,'runs',key)
        require(r.get('owner') is True and r['decision'] in ('approved','revise','rejected'),'Use a specific owner decision')
        require(r.get('sha256')==run.get('outputHash')==row['sha256'],'Review the same exported file')
        row['humanReview']=r['decision']
        row.setdefault('history',[]).append(dict(at=board.now().isoformat(),decision=r['decision'],note=short(r['note'])))
    elif op=='reading':
        row=item(d,'references',key)
        require(not row.get('reading') and r.get('inspected') is True,'Inspect the actual reference and frames first')
        row['reading']={k:short(r[k],360) for k in ('hook','story','transitions','adaptation')}
        row['reading']['settings']=settings(r.get('settings',{}))

    elif op in ('voice','choose'):
        require(b and r.get('ownerChoice') is True and r.get('heard') is True,
                'The owner must hear and select a narrator for this project.')
        if b.get('voiceLocked'):
            require(r.get('replace') is True,'Voice locked. Change only on explicit owner request.')
        if op=='choose':
            t=item(d,'takes',key)
            require(t.get('provider')==voice.PROVIDER,'Choose an ElevenLabs audition for this project')
            chosen=t['voice']
            label=t['label']
            dialect=t['dialect']
            model=t['model']
        else:
            chosen=r['voice']
            label=short(r['name'],70)
            dialect=short(r.get('dialect') or b['dialect'],60)
            model=r.get('model')
        require(bool(chosen),'An explicit project voice is required')
        profile={k:short(r[k],100) for k in ('gender','tone','pace') if r.get(k)}
        if r.get('pronunciation'):profile['pronunciation']=short(r['pronunciation'],320)
        if b.get('voiceLocked'):
            d.setdefault('voiceHistory',[]).append({k:b[k] for k in ('voice','model','voiceLabel','voiceAt','voiceProfile','voiceDialect') if k in b})
        b.update(provider=voice.PROVIDER,voice=voice.voice_id(chosen),voiceLabel=label,voiceLocked=True,
            voiceAt=board.now().isoformat(),model=voice.model_id(model),voiceDialect=dialect,voiceProfile=profile,
            voiceSample=key if op=='choose' else None,voiceReason=short(r['reason']))
    elif op=='feedback':
        run=item(d,'runs',r['run'])
        require(r.get('owner') is True and r['decision'] in ('like','change','reject'),'Only actual owner feedback')
        t=board.num(r.get('second'),run['seconds'])
        scope=r.get('scope','video')
        require(scope in ('video','project'),'Check feedback scope')
        add(d,'feedback',key,dict(run=run['id'],video=run['video'],second=t,decision=r['decision'],
            note=short(r['note'],400),scope=scope,apply=settings(r.get('apply',{}))))
    elif op=='result':
        test=item(d,'tests',r['test'])
        run=item(d,'runs',r['run'])
        require(run['id'] in test['runs'] and run.get('outputHash'),'Measure a rendered test variant')
        require(not any(x['run']==run['id'] and x['test']==test['id'] for x in d['results'].values()),'One reading per variant')
        require(r.get('organic') is True and r.get('observed') is True,'Only actual organic observations')
        require(all(creative.count(r[k]) for k in ('starts','held3s','hours')) and 0<r['hours']<=8760 and
                0<=r['held3s']<=r['starts'] and r['starts']>0,'Check counts and window')
        scope={k:short(r[k],80) for k in ('account','channel','market','audience')}
        add(d,'results',key,dict(test=test['id'],run=run['id'],date=date(r['date']),source=short(r['source']),
            scope=scope,hours=r['hours'],starts=r['starts'],held3s=r['held3s']))
    else:raise ValueError('Unknown operation: '+str(op))

def update(pid,rows):
    d=load(pid)
    require(isinstance(rows,list) and 0<len(rows)<=200,'Expected a list of up to 200 changes')
    for r in rows:ingest(d,r)
    save(d)
    return {'recorded':len(rows),'project':pid}
def trial(d,t):
    rs=[x for x in d['results'].values() if x['test']==t['id']]
    rates={x['run']:round(100*x['held3s']/x['starts'],2) for x in rs}
    out=dict(id=t['id'],video=t['video'],runs=t['runs'],rates=rates,hypothesis=t['hypothesis'],
             counts={x['run']:x['starts'] for x in rs},status='waiting',leader=None)
    if len(rs)<len(t['runs']):return out
    if any(r['scope']!=rs[0]['scope'] or r['hours']!=rs[0]['hours'] for r in rs):out['status']='different'
    elif min(r['starts'] for r in rs)<t['minimum']:out['status']='small'
    elif list(rates.values()).count(max(rates.values()))>1:out['status']='tie'
    else:out.update(status='observed',leader=max(rates,key=rates.get))
    return out
def expired(x):
    return bool(x.get('until') and x['until']<today())
def direct(d,video,spec):
    """Rule-based suggestions for a director. Explicit owner edits have the last word."""
    b=d['brand']
    require(b,'Configure brand first')
    a=item(d,'ideas',spec['idea'])
    require(not expired(a),'Research expired. Recheck the source or use another idea.')
    text=normal(a['title']+' '+a['angle']+' '+b['audience'])
    kind='contrast' if any(k in text for k in ('مقارنه','الفرق','مقابل','قبل وبعد')) else (
        'steps' if a['kind']=='tutorial' or any(k in text for k in ('كيف','خطوه','مبتد')) else
        ('counter' if len(spec['scenes'])>=7 or a['kind']=='trend' else 'hero-3d'))
    prefs=dict(pace='normal',motion='normal',pointer='on',effects='on',template='auto')
    prefs.update(b['settings'])
    why=[a['angle'],b['audience']]
    if a['reference']:
        ref=item(d,'references',a['reference'])
        reading=ref['reading']
        require(similarity(spec['hooks'][spec['selected']-1],reading['hook'])<.80,'Rewrite the opening in your own words')
        prefs.update(reading['settings'])
        if 'pace' not in reading['settings'] and ref['cuts']:
            prefs['pace']='fast' if ref['median']<2.4 else 'calm' if ref['median']>4 else 'normal'
        why.append(reading['adaptation'])
    prefs.update(settings(spec.get('settings',{})))
    for feedback in d['feedback'].values():
        if feedback['video']==video or feedback['scope']=='project':
            previous=item(d,'runs',feedback['run'])['settings']['template']
            if feedback['decision']=='like':prefs['template']=previous
            if feedback['decision']=='reject' and (kind if prefs['template']=='auto' else prefs['template'])==previous:
                prefs['template']='steps' if previous!='steps' else 'hero-3d'
            prefs.update(feedback['apply'])
            why.append(feedback['note'])
    if prefs['template']=='auto':prefs['template']=kind
    # Observations can suggest a new opening. They never auto-approve it.
    for t in list(d['tests'].values())[::-1]:
        report=trial(d,t)
        if report['leader']:
            why.append('لاختبار لاحق فقط · '+item(d,'runs',report['leader'])['opening'])
            break
    return prefs,why
def public_view(d):
    """A private dashboard projection with no file names, digests or raw media."""
    def keep(r,keys):return {k:r[k] for k in keys.split() if k in r}
    b=d['brand']
    import together
    here=lambda s:'away' if s=='missing' and together.on() else s      # الملف على جهاز العامل الذي صوّره، لا ضائع
    return dict(brand=dict(keep(b,'name build audience dialect fontName colors settings voiceReason voiceLocked voiceAt voiceProfile voiceDialect voiceSample'),provider=voice.PROVIDER,voice=b.get('voiceLabel',''),model=b.get('model') or voice.model_id(),logo=bool(b.get('logo'))),
        shots=[dict(keep(x,'id feature build seen focus proof'),status=here(shot_status(d,x))) for x in d['shots'].values()],
        ideas=[dict(keep(x,'id kind title angle evidence market seen until url rival reference'),expired=expired(x)) for x in d['ideas'].values()],
        references=[keep(x,'id seconds cuts median pace motion pauses reading') for x in d['references'].values()],
        feedback=[keep(x,'id video run decision scope note second apply at') for x in d['feedback'].values()],
        narrations=[keep(x,'video take narrator at status model credits characters seconds') for x in d['narrations'].values()],
        takes=[dict(keep(x,'id dialect seconds at model credits'),voice=x['label']) for x in d['takes'].values() if x.get('provider')==voice.PROVIDER],
        tests=[trial(d,x) for x in d['tests'].values()],
        runs=[keep(x,'id video idea seconds opening settings why timeline engine status fps') for x in d['runs'].values()],
        reviews=[keep(x,'id run warnings status humanReview width height fps seconds') for x in d['reviews'].values()])
def dashboard(pid):
    p=board.state()/pid/'production.json'
    if not p.exists():return {}
    return public_view(load(pid))
def report(p):
    v=p.get('studio') or {}
    if not v:return ''
    b=v['brand']
    return ('\n## غرفة الإنتاج V3\n\n'+
        f"اللقطات الصالحة {sum(x['status'] in ('ready','away') for x in v['shots'])} من {len(v['shots'])} · "+
        f"الأفكار {len(v['ideas'])} · المراجع {len(v['references'])} · نسخ المونتاج {len(v['runs'])} · التجارب {len(v['tests'])}\n\n"+
        f"مراجعات تقنية {len(v['reviews'])} · ملاحظات المالك {len(v['feedback'])}. افتح تقرير HTML الخاص للتفاصيل.\n")
