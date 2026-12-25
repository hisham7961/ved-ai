"""Build immutable render instructions, prepare rights-cleared assets, mix original sounds."""
import pathlib, math, random, shutil, subprocess, sys, tempfile, time, wave
from array import array
from pathlib import Path
from tools import draft, meter, voice
import atelier as lab
import board, creative, studio

def folder(pid,vid):
    p=studio.project_dir(pid)/'videos'/studio.slug(vid)
    lab.require(p.is_dir() and p.absolute()==p.resolve(),'Create the video with studio.py new first')
    return p

def valid_asset(root,x,types):
    p=lab.local(root,x['file'],types)
    lab.require(lab.sha(p)==x['digest'],'Asset changed. Review it again.')
    return p

def audition(pid,text,options,approved):
    d=lab.load(pid)
    phrase=lab.short(text,220)
    lab.require(1<=len(options)<=5,'Compare up to five voices')
    parsed=[]
    for x in options:
        lab.require(bool(x.get('voice')),'Choose a real voice for each audition')
        parsed.append((studio.slug(x['id']),voice.voice_id(x['voice']),lab.short(x['dialect'],60),
                       voice.model_id(x.get('model')),lab.short(x.get('name') or x['id'],70)))
    lab.require(len({x[0] for x in parsed})==len(parsed),'Duplicate take')
    lab.require(len({(x[1],x[3]) for x in parsed})==len(parsed),'Duplicate voice and model')
    for k,v,l,m,n in parsed:
        lab.require(k not in d['takes'] and not (lab.media(pid)/'voices'/k).exists(),'Use a new sample id')
    if not approved:return dict(provider=voice.PROVIDER,sent=False,characters=len(phrase)*len(parsed),samples=len(parsed))
    out=[]
    for k,v,l,m,n in parsed:
        p=lab.local(lab.media(pid),'voices/'+k,exists=False)
        result=voice.generate(p,[phrase],v,m,True)
        lab.add(d,'takes',k,dict(voice=v,label=n,dialect=l,seconds=round(result['seconds'],3),
                digest=result['digest'],credits=result['credits'],provider=voice.PROVIDER,model=m))
        lab.save(d)
        out.append(result)
    return dict(sent=True,files=out)

def locked(b):
    return bool(b.get('provider')==voice.PROVIDER and b.get('voiceLocked') is True and b.get('voice') and b.get('model'))

def narrator(pid,b,spec):
    """الراوي المثبّت لهذه اللغة: العربية في دفتر المشروع، وما عداها في voices.json.

    يُستعمل في التوليد **وفي التخطيط معاً**: بصمة تُحسب بصوت لغة أخرى ترفض
    تسجيلاً سليماً، وهذا ما وقع فعلاً في أول نسخة إنجليزية."""
    lang=spec.get('lang')
    if lang and lang!='ar':
        reg=board.read(pathlib.Path('studio-state')/pid/'voices.json',{})
        pick=reg.get(lang) or {}
        lab.require(bool(pick.get('locked') is True and pick.get('voice')),
                    'Lock a narrator for language '+lang+' in studio-state/'+pid+'/voices.json first.')
        return pick['voice'],voice.model_id(pick.get('model')),pick.get('name'),True,lang
    return b.get('voice'),voice.model_id(b.get('model')),b.get('voiceLabel'),locked(b),'ar'

def delivery(spec,lines):
    """توجيه الأداء في creative.json لهذه الأسطر: (ما يُرسل لكل سطر، إعدادات المحرّك)، وكلاهما None في فيلم بلا توجيه.

    الافتتاحية في lines قد تكون البديلة، فيُؤخذ لها ما طابقت كلماته كلماتها من delivery.sayHook (نصّ، أو قائمة
    على ترتيب الافتتاحيات) أو من say المشهد الأول. وتوجيه كُتب لافتتاحية أخرى لا يُسقط بصمت."""
    note=spec.get('delivery') or {}
    lab.require(isinstance(note,dict),'delivery in creative.json is an object')
    hooks=note.get('sayHook')
    written=[lab.short(x,900) for x in [*(hooks if isinstance(hooks,list) else [hooks]),spec['scenes'][0].get('say')] if x]
    first=voice.opening(lines[0],written)
    lab.require(first or not written,'The direction was written for another opening. Write this one in delivery.sayHook with the same words')
    say=[first]+[lab.short(x['say'],900) if x.get('say') else None for x in spec['scenes'][1:]]
    return voice.spoken(lines,say),note.get('settings') or None

def speech(pid,vid,take,hook,approved):
    d=lab.load(pid)
    edit=folder(pid,vid)/'edit'
    spec=board.read(lab.local(edit,'creative.json'),{})
    creative.plan(spec)
    k=hook or spec['selected']
    name=studio.slug(take)
    lines=[lab.short(line,360) for line in [spec['hooks'][k-1]]+[x['line'] for x in spec['scenes'][1:]]]
    b=d['brand']
    # راوٍ لكل لغة: العربية في دفتر المشروع، وما عداها في voices.json الخاص به.
    # لا يُقبل معرّف حرّ — يجب أن يكون مثبّتاً هناك باختيار المالك، فيبقى قيد
    # «لا تختَر صوتاً عن المالك» قائماً على اللغتين معاً.
    # ويُحسب **قبل** معاينة الجفاف: معاينة تسمّي راوياً غير الذي سيُستعمل كذبة.
    raw,model,label,ready,lang=narrator(pid,b,spec)
    # ما صحّحه المالك في هذا المشروع يُراجع هنا، في النصّ، قبل الصوت والمونتاج: مقدمة طويلة رُفضت مرة لا يُصرف عليها ثانية
    from tools import learn
    held=[f'{key}: {note}' for key,ok,note in learn.gate(vid,pid,lines,' '.join(str(spec.get(x) or '') for x in ('title','why')),lang) if not ok]
    said,settings=voice.direct(lines,model,*delivery(spec,lines))
    extra={k:v for k,v in (('say',said),('settings',settings)) if v}
    if not approved:
        # المحسوب من الرصيد هو ما يُرسل: الوسوم والوقفات حروف مدفوعة
        note=dict(lineCharacters=len('\n'.join(lines)),directed=sum(a!=b for a,b in zip(lines,said or lines)),
                  settings=settings) if extra else {}
        return dict(sent=False,provider=voice.PROVIDER,model=model,characters=len('\n'.join(said or lines)),
                    selected=ready,name=label,lang=lang,**note,**({'review':held} if held else {}))
    lab.require(ready,'Choose and lock a narrator for this project before generating a video.')
    v=voice.voice_id(raw)
    if hook:lab.require(hook in spec.get('reviewedHooks',[]),'Review the alternative narration first')
    lab.require(spec.get('visualReview') is True and not spec.get('example'),'Unreviewed script')
    lab.require(all(x.get('privacyOK') is True and x.get('rightsOK') is True and
        (not x.get('claim') or x.get('verified') is True and x.get('evidence')) for x in spec['scenes']),
        'Check rights, privacy and claims before spending credits')
    sig=voice.fingerprint(lines,v,model,**extra)
    index=d.setdefault('narrations',{})
    lab.require(sig in index or not held,'توقف قبل الصرف، والنصّ يُصلَح أولاً:\n- '+'\n- '.join(held))
    prior=index.get(sig)
    path=lab.local(edit,name,exists=False)
    if prior:
        original=folder(pid,prior['video'])/'edit'/studio.slug(prior['take'])
        src=lab.local(original,'voice.mp3',{'.mp3'})
        lab.require(lab.sha(src)==prior['digest'],'Restore the original take before retrying')
        if original!=path and not path.exists():
            files=[lab.local(original,k) for k in ('voice.mp3','raw-timing.json','timings.json','captions.srt','request.json','receipt.json')]
            files+=[f for f in [original/'raw-timing.said.json'] if f.is_file()]
            path.mkdir()
            for f in files:shutil.copyfile(f,path/f.name)
        lab.require(lab.sha(lab.local(path,'voice.mp3'))==prior['digest'] and
                    board.read(lab.local(path,'receipt.json'),{})['fingerprint']==sig,'A different recording already exists')
        return dict(sent=False,reused=True,credits=0,file=str(path/'voice.mp3'),provider=voice.PROVIDER)
    marker=lab.local(studio.project_dir(pid),'speech-requests/'+sig+'.json',exists=False)
    lab.require(not marker.exists(),'Prior request found. Check saved audio and usage before any new synthesis.')
    voice.secret()
    lab.require(not path.exists(),'Take exists. Check its script and choose a new name if needed.')
    lab.require(all(shutil.which(t) for t in ('ffmpeg','ffprobe')),'Install media tools before synthesis')
    marker.parent.mkdir(parents=True,exist_ok=True)
    voice.write_json(marker,dict(video=vid,take=name,at=board.now().isoformat()))
    try:
        result=voice.generate(path,lines,v,model,True,**extra,**({} if lang=='ar' else {'lang':lang}))
    except voice.Refused as e:
        marker.unlink();learn.tried(vid,pid,'voice',False,str(e)[:200] or 'رفضته الخدمة',lang=lang)
        raise
    except Exception:
        if (path/'receipt.json').is_file():
            receipt=board.read(lab.local(path,'receipt.json'),{})
            enter(d,sig,dict(receipt,video=vid,take=name,narrator=label,status='check',at=board.now().isoformat()))
        raise
    enter(d,sig,dict(video=vid,take=name,narrator=label,at=board.now().isoformat(),status='ready',provider=voice.PROVIDER,
            credits=result['credits'],characters=result['characters'],seconds=result['seconds'],digest=result['digest'],model=model))
    learn.tried(vid,pid,'voice',True,by='voice',lang=lang)
    return result

def enter(d,sig,row):
    """يقيّد تسجيلاً دُفع ثمنه ولا يضيّعه: فيلمان للمشروع نفسه يُسجَّلان معاً، فالثاني يعيد قراءة الدفتر ويضيف سطره وحده."""
    for n in range(8):
        d.setdefault('narrations',{})[sig]=row
        try:return lab.save(d)
        except (ValueError,FileExistsError):
            if n==7:raise
            time.sleep(.2*(n+1));d=lab.load(d['project'])

def timeline(spec,report,edit,take,fps):
    if not take:
        return [(round(s['start']*fps),round(s['end']*fps),round(s['end']*fps)) for s in report['scenes']],None
    prefix=studio.slug(take)+'/'
    t=lab.local(edit,prefix+'timings.json')
    f=lab.local(edit,prefix+'voice.mp3')
    receipt=board.read(lab.local(edit,prefix+'receipt.json'),{})
    lab.require(receipt.get('provider')==voice.PROVIDER and receipt.get('digest')==lab.sha(f),
                'Select a verified ElevenLabs recording and receipt. No other provider is accepted.')
    duration=float(draft.probe(f)['format']['duration'])
    meta=board.read(t,{})
    cues=meta['cues']
    lab.require(abs(duration-meta['duration'])<.15 and len(cues)==len(spec['scenes']),'Match one real cue per scene. Check audio duration.')
    spans=[]
    end=0
    for i,(s,c) in enumerate(zip(spec['scenes'],cues)):
        a,b=c['startSec'],c['endSec']
        lab.require(lab.normal(c['text'])==lab.normal(s['line']),'Recording and script differ')
        lab.require(end<=a<b<=duration+.1,'Overlapping or late speech cues')
        until=cues[i+1]['startSec'] if i+1<len(cues) else duration+1
        spans.append((round(a*fps),round(b*fps),round(until*fps)))
        end=b
    return spans,dict(provider=voice.PROVIDER,file=prefix+'voice.mp3',digest=lab.sha(f),timingHash=lab.sha(t),duration=duration)

def suggest(d,vid):
    """Recommend approved assets by feature and text. Human review stays open."""
    edit=folder(d['project'],vid)/'edit'
    spec=board.read(lab.local(edit,'creative.json'),{})
    creative.plan(spec)
    prefs,why=lab.direct(d,vid,spec)
    bank=[x for x in d['shots'].values() if lab.shot_status(d,x)=='ready']
    matches=[]
    seconds={'calm':4.5,'normal':3.5,'fast':2.5}[prefs['pace']]
    for i,row in enumerate(spec['scenes']):
        goal=lab.normal(row['visual']+' '+row['line'])
        def score(x):
            words=set(lab.normal(x['feature']).split())
            overlap=len(words&set(goal.split()))/len(words)
            return (int(row.get('shot')==x['id']),overlap,x['seen'])
        good=[x for x in sorted(bank,key=score,reverse=True) if score(x)[0] or score(x)[1]>=.5]
        chosen=good[0] if good else None
        hold=round(max(seconds,len(creative.words(row.get('caption') or row['line']))/3),2)
        focus=bool(chosen and chosen['focus'])
        action='تكبير على الهدف' if focus else 'تثبيت الشاشة'
        if focus and prefs['pointer']=='on':action+=' مع مؤشر لمس'
        matches.append(dict(scene=i+1,visual=row['visual'],shot=chosen['id'] if chosen else None,
          alternatives=[x['id'] for x in good[1:4]],evidence=chosen['proof'] if chosen else None,
          recommendedHold=hold,move=action if chosen else 'تحتاج لقطة موثقة',requiresReview=True))
    out=dict(settings=prefs,reasons=why,scenes=matches,visualReview=False)
    board.write(edit/'director.json',out)
    return out

def plan(d,vid,key,variant=None,take=None,full=False):
    lab.require(key not in d['runs'],'Use a fresh version name')
    pid=d['project']
    edit=folder(pid,vid)/'edit'
    spec=board.read(lab.local(edit,'creative.json'),{})
    lab.require(spec.get('visualReview') is True and not spec.get('example'),'Owner inputs and visual proof must be reviewed')
    if variant is not None:
        lab.require(variant in (1,2,3),'Select one of three hooks')
        spec['selected']=variant
        spec['scenes'][0]['line']=spec['hooks'][variant-1]
        spec['scenes'][0]['caption']=spec['hooks'][variant-1]
    report=creative.plan(spec)
    prefs,why=lab.direct(d,vid,spec)
    if variant is not None:
        lab.require(variant in spec.get('reviewedHooks',[]),'Review claims, rights and visual match for this opening')
    fps=60 if full else 30
    if take:
        b=d['brand']
        vid_,model_,_lbl,ready_,_lang=narrator(pid,b,spec)
        lab.require(ready_,'Select the narrator with the owner first.')
        lines_=[lab.short(x['line'],360) for x in spec['scenes']]
        expected=voice.fingerprint(lines_,voice.voice_id(vid_),model_,*delivery(spec,lines_))
        receipt=board.read(lab.local(edit,studio.slug(take)+'/receipt.json'),{})
        lab.require(receipt.get('fingerprint')==expected,'This recording does not match the locked voice, model, script or delivery')
    times,audio=timeline(spec,report,edit,take,fps)
    b=d['brand']
    # اسم العلامة يتبع لغة النسخة: اسم عربي على شاشة إنجليزية عطبٌ رآه المدير
    # في أول نسخة إنجليزية. والاسم اللاتيني يُقرأ من locales.json ولا يُترجَم هنا.
    lang=spec.get('lang') or 'ar'
    name=b['name']
    if lang!='ar':
        loc=board.read(pathlib.Path('studio-state')/pid/'locales.json',{}).get(lang) or {}
        lab.require(bool(loc.get('brand')),
                    'Record the brand name for language '+lang+' in studio-state/'+pid+'/locales.json first.')
        name=loc['brand']
    brand=dict(name=name,colors=b['colors'],font=b['font'])
    if b.get('logo'):brand['logo']=b['logo']
    valid_asset(lab.media(pid),brand['font'],lab.FONTS)
    if 'logo' in brand:valid_asset(lab.media(pid),brand['logo'],lab.STILLS)
    if audio:audio['signature']=expected
    rows=[]
    prev=0
    for i,(s,line,t) in enumerate(zip(spec['scenes'],report['scenes'],times)):
        start,stop,end=t
        lab.require(prev<=start<stop<=end and stop-start>=fps*.35,'Unreadable or overlapping caption timing')
        lab.require(s.get('privacyOK') is True and s.get('rightsOK') is True,'Review every scene')
        lab.require(not s.get('claim') or (s.get('verified') is True and lab.short(s['evidence'])),'Unverified product claim')
        shot=lab.item(d,'shots',s['shot'])
        lab.require(lab.shot_status(d,shot)=='ready','Review shot '+shot['id']+' or update its build')
        offset=board.num(s.get('from',0),600)
        duration=(end-prev)/fps
        lab.require(offset is not None and (not offset or shot['seconds'] is not None),'Clip offset requires video')
        if shot['seconds'] is not None:lab.require(offset+duration<=shot['seconds']+.015,'Select a longer clip. No looping.')
        caption=lab.short(line['caption'],110)
        lab.require('-->' not in caption and not set('<>{}').intersection(caption),'Use plain caption text')
        title=lab.short(s.get('title') or shot['feature'],44)
        other=s.get('also')
        if other:
            extra=lab.item(d,'shots',other)
            lab.require(extra['seconds'] is None and lab.shot_status(d,extra)=='ready','A comparison needs a valid second still')
        focus=lab.rectangle(s.get('focus',shot.get('focus')))
        rows.append(dict(shot=shot['id'],also=other,focus=focus,offset=offset,title=title,caption=caption,
                         start=prev,end=end,cueStart=start,cueEnd=stop,feature=shot['feature']))
        prev=end
    if prefs['template']=='contrast':lab.require(any(x['also'] for x in rows),'Supply at least one second verified comparison still using also')
    lab.require(1<=prev/fps<=180,'Use 1–180 seconds of footage')
    return lab.add(d,'runs',key,dict(video=vid,opening=rows[0]['caption'],idea=spec['idea'],settings=prefs,
        why=why+[lab.short(spec['why'],500)],timeline=rows,brand=brand,fps=fps,width=1080 if full else 540,
        frames=prev,seconds=round(prev/fps,4),lang=lang,narrator=voice.fingerprint([],b['voice'],b['model']) if audio else None,audio=audio,build=b['build'],status='planned'))

def experiment(d,vid,key,variants,hypothesis,minimum,full=False,takes=None):
    lab.require(2<=len(set(variants))==len(variants)<=3 and 1<=minimum<=10**7,'Choose 2–3 different hooks and a sample threshold')
    if takes:lab.require(len(takes)==len(variants),'Supply one take per variant')
    rows=[plan(d,vid,key+'-'+str(h),h,takes[i] if takes else None,full) for i,h in enumerate(variants)]
    lab.require(all(x['timeline'][1:]==rows[0]['timeline'][1:] and x['settings']==rows[0]['settings'] for x in rows),'Keep timing and body identical for opening tests')
    return lab.add(d,'tests',key,dict(video=vid,runs=[r['id'] for r in rows],minimum=minimum,hypothesis=lab.short(hypothesis)))

def sounds(path,r):
    """Write deterministic original mono SFX on the actual scene timeline."""
    rng=random.Random(483)
    hz=48000
    data=array('f',[0])*round(hz*r['frames']/r['fps'])
    def cue(start,duration,kind):
        lo=round(hz*start)
        z=0
        for i in range(round(hz*duration)):
            if not 0<=lo+i<len(data):continue
            t=i/hz
            a=t/duration
            if kind=='air':
                z=.73*z+.27*rng.uniform(-1,1)
                v=.35*z*math.sin(math.pi*a)**2
            elif kind=='tap':
                v=.14*math.sin(2*math.pi*(700*t-1300*t*t))*math.exp(-26*t)*min(1,300*t)
            else:
                v=.075*(math.sin(2*math.pi*880*t)+.67*math.sin(2*math.pi*1320*t))*math.exp(-5*t)*min(1,90*t)
            data[lo+i]+=v*min(1,(duration-t)*75)
    if r['settings']['effects']=='on':
        for i,x in enumerate(r['timeline']):
            t=x['start']/r['fps']
            if i:cue(t-.14,.32,'air')
            if i==len(r['timeline'])-1:cue(t+.08,.65,'bell')
            elif x['focus'] and r['settings']['pointer']=='on':cue(t+min(.72,(x['end']-x['start'])/r['fps']*.38),.14,'tap')
            elif r['settings']['template'] in ('steps','counter'):cue(t+.1,.14,'tap')
    with wave.open(str(path),'wb') as w:
        w.setparams((1,2,hz,0,'NONE',''))
        buf=array('h',(max(-32767,min(32767,int(v*32767))) for v in data))
        if sys.byteorder!='little':buf.byteswap()
        w.writeframes(buf.tobytes())

def cmd(*a):
    subprocess.run([str(x) for x in a],check=True,timeout=3600)

def prepare(d,r,work):
    pid=d['project']
    root=lab.media(pid)
    data=work/'assets'
    data.mkdir()
    scenes=[]
    assets={}
    def stage(key):
        if key in assets:return assets[key]
        x=lab.item(d,'shots',key)
        lab.require(lab.shot_status(d,x)=='ready' and x['build']==r['build'],'Source changed since planning')
        path=lab.local(root,x['file'],lab.STILLS|lab.MOVIES)
        target='shot-'+key+path.suffix.lower()
        shutil.copyfile(path,data/target)
        assets[key]=dict(file=target,clip=x['seconds'] is not None,w=x['width'],h=x['height'])
        return assets[key]
    for x in r['timeline']:
        scenes.append(dict(x,asset=stage(x['shot']),second=stage(x['also']) if x['also'] else None))
    b=r['brand']
    brand=dict(name=lab.short(b['name'],32),colors=b['colors'])
    for field,ext in [('font',lab.FONTS),('logo',lab.STILLS)]:
        if field in b:
            src=valid_asset(root,b[field],ext)
            brand[field]=field+src.suffix.lower()
            shutil.copyfile(src,data/brand[field])
    settings=lab.settings(r['settings'])
    # اللغة تُمرَّر إلى المحرّك: بدونها يرسم Reel.tsx بالاتجاه العربي دائماً،
    # فتنقلب التسمية الإنجليزية وتقفز النقطتان إلى أول السطر.
    props=dict(brand=brand,prefs=settings,scenes=scenes,fps=r['fps'],frames=r['frames'],
               width=r['width'],lang=r.get('lang','ar'))
    board.write(work/'props.json',props)
    sounds(work/'fx.wav',r)
    voicefile=None
    if r['audio']:
        lab.require(r['audio'].get('provider')==voice.PROVIDER and locked(d['brand']),
                    'Archived narration. Plan a new ElevenLabs version.')
        lab.require(r.get('narrator')==voice.fingerprint([],d['brand']['voice'],d['brand']['model']),
                    'Narrator changed. Review this plan before rendering.')
        voicefile=valid_asset(folder(pid,r['video'])/'edit',r['audio'],{'.mp3'})
        timing=lab.local(voicefile.parent,'timings.json')
        lab.require(r['audio']['timingHash']==lab.sha(timing),'Timing file changed. Plan a new version.')
    return props,voicefile

def mux(work,voicefile,r):
    args=['ffmpeg','-v','error','-i',work/'silent.mp4','-i',work/'fx.wav']
    if voicefile:
        args+=['-i',voicefile,'-filter_complex',
          '[2:a]loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[vo];[1:a][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9:level=false:latency=1[mix]',
          '-map','0:v:0','-map','[mix]']
    else:args+=['-map','0:v:0','-map','1:a:0']
    # Encoders differ on the JPEG input range. Normalize full-range intermediates before QA.
    video=['-c:v','copy']
    stream=next(x for x in draft.probe(work/'silent.mp4')['streams'] if x['codec_type']=='video')
    if stream['pix_fmt'].startswith('yuvj') or stream.get('color_range')=='pc':
        video=['-vf','scale=in_range=full:out_range=tv,format=yuv420p','-color_range','tv',
               '-c:v','libx264','-crf','16','-preset','fast']
    cmd(*args,'-t',str(r['frames']/r['fps']),*video,'-c:a','aac','-ar','48000','-ac','2','-b:a','192k',
        '-movflags','+faststart',work/'final.mp4')

def render(d,key,engine='local',eligible=False):
    from tools import review3
    r=lab.item(d,'runs',key)
    lab.require(r['width'] in (540,1080) and r['fps'] in (30,60) and
        type(r['frames']) is int and 1<=r['frames']<=180*r['fps'] and
        2<=len(r['timeline'])<=40,'Check restored render limits')
    lab.require(engine in ('local','remotion'),'Choose a local rendering engine')
    lab.require(engine!='remotion' or eligible,'Confirm free license eligibility first or use the default local engine')
    lab.require(not r.get('outputHash'),'Create a new version instead of overwriting')
    dest=folder(d['project'],r['video'])/'export'
    out=lab.local(dest,key+'.mp4',exists=False)
    qa=lab.local(dest,key+'-review',exists=False)
    cover=lab.local(dest,key+'.jpg',exists=False)
    subs=lab.local(dest,key+'.srt',exists=False)
    lab.require(not any(f.exists() for f in (out,qa,cover,subs)),'Output exists')
    with tempfile.TemporaryDirectory(prefix='.reel-',dir=dest) as temp:
        work=Path(temp)
        props,voicefile=prepare(d,r,work)
        motion=meter.ROOT/'motion'
        cmd('node',motion/'render.mjs',work,engine)
        if engine=='local':
            from tools.local_frames import frames
            frames(work,props)
        mux(work,voicefile,r)
        tech=draft.check(work/'final.mp4',r['width'],r['width']*16//9,r['fps'],r['frames']/r['fps'])
        report=review3.review(work/'final.mp4',r,work/'review',tech,voicefile)
        subtext=[]
        for i,row in enumerate(r['timeline'],1):
            start=creative.timestamp(row['cueStart']/r['fps'])
            end=creative.timestamp(row['cueEnd']/r['fps'])
            subtext.append(str(i)+'\n'+start+' --> '+end+'\n'+row['caption'])
        board.write(work/'captions.srt','\n\n'.join(subtext)+'\n')
        first=r['timeline'][0]
        timecode=(first['cueStart']+min(.24*r['fps'],(first['cueEnd']-first['cueStart'])/2))/r['fps']
        cmd('ffmpeg','-v','error','-ss',str(timecode),'-i',work/'final.mp4','-frames:v','1','-q:v','2',work/'cover.jpg')
        # A concurrent note must not be lost during a long render.
        fresh=lab.load(d['project'])
        lab.require(fresh['runs'][key]==r and fresh['brand']['build']==d['brand']['build'],
                    'Version or build changed during render. Inspect the latest state.')
        for scene in r['timeline']:
            for shot in (scene['shot'],scene.get('also')):
                if shot:lab.require(lab.shot_status(fresh,lab.item(fresh,'shots',shot))=='ready','Shot changed while rendering')
        d=fresh
        r=d['runs'][key]
        lab.add(d,'reviews',key,report)
        r.update(outputHash=tech['sha256'],engine=engine,status='review')
        (work/'cover.jpg').rename(cover)
        (work/'captions.srt').rename(subs)
        (work/'review').rename(qa)
        (work/'final.mp4').rename(out)
        lab.save(d)
    return dict(output=str(out),cover=str(cover),captions=str(subs),review=str(qa/'review.html'),warnings=report['warnings'],humanReview='pending')
