"""يحذف مشاهد من تسجيل قائم أو يطيل وقفة بعد مشهد، بلا توليد جديد وبلا رصيد.

python3 trim_take.py PROJECT VIDEO TAKE NEWTAKE [--drop 8,20-25] [--pad 13:1.7,14:1] [--dry]

الأرقام من الصفر كما في familyBeats. يقصّ الصوت عند أهدأ لحظة قبل كل جملة، ويزيح التوقيت الخام معه، ويسجّل
التسجيل الجديد ببصمة السطور الباقية وبأصله، ثم يحذف المشاهد نفسها من creative.json. لا يمسّ التسجيل الأصلي.
الافتتاح والختام لا يُحذفان: من يريد غيرهما يكتب سطراً جديداً ويولّده.
والوقفة صمت يُضاف بعد كلام المشهد (بالثواني): سؤال قصير يحتاج لحظة تُرى فيها رسمته قبل الجواب."""
import itertools, argparse,json,subprocess,sys
from array import array
from tools import reel,voice
import atelier as lab
import board,studio

FADE=.012
PAUSE=20          # مئة جزء من ألف (نافذة كل خمسة): أقصر سكوت بين سطرين. وقفة الحرف داخل كلمة تتجاوز ٨٠: تاء «خطوات» وكاف «بيتِك» (winter-four وfull-drawer)، وعند الستين كان القصّ يأكل آخرهما

def picks(text,count):
    out=set()
    for part in text.split(','):
        a,_,b=part.partition('-')
        out|=set(range(int(a),int(b or a)+1))
    lab.require(out and min(out)>0 and max(out)<count-1,'Drop middle scenes only: the opening and the closing stay')
    return sorted(out)

def rests(text,count):
    """'13:1.7,14:1' -> {13:1.7,14:1.0}"""
    out={}
    for part in filter(None,(text or '').split(',')):
        i,_,sec=part.partition(':')
        out[int(i)]=float(sec)
    lab.require(all(0<=i<count and .1<=x<=4 for i,x in out.items()),'Pads are scene:seconds, between 0.1 and 4 seconds')
    return out

def runs(drop):
    """[8,20,21,22] -> [(8,8),(20,22)]"""
    out=[]
    for i in drop:
        if out and out[-1][1]==i-1:out[-1]=(out[-1][0],i)
        else:out.append((i,i))
    return out

def levels(pcm,rate,channels,a,b):
    """[(شدّة الصوت، موضعها بالعيّنات)] لنوافذ عشرة أجزاء من ألف، كل خمسة."""
    size=int(rate*.01);out=[];n=0
    while a+n*.005<=b:
        i=int((a+n*.005)*rate);chunk=pcm[i*channels:(i+size)*channels];n+=1
        if chunk:out.append(((sum(x*x for x in chunk)/len(chunk))**.5,i))
    return out

def quiet(pcm,rate,channels,at,floor,end=None):
    """موضع القصّ قبل جملة: من السكوت المسموع حول الحدّ، لا من نافذة ثابتة. at بدايتها المكتوبة، وend نهاية آخر حرف قبلها، والاثنان يخطئان حتى ٢٠٠ جزء من ألف.
    أطول سكوت قريب من الحدّ هو الوقفة، وأهدأ ما فيه موضع القصّ، ولا يقع بعد البداية المكتوبة. ولا سكوت: يُقصّ بعد آخر حرف. (٢٥ ديسمبر: أهدأ نقطة في نافذة
    ثابتة كانت تقع أحياناً على وقفة حرف داخل آخر كلمة، أو داخل أول كلمة بدأت قبل وقتها المكتوب.)"""
    end=at if end is None else min(end,at)
    seen=levels(pcm,rate,channels,max(floor,min(end,at)-.35),at+.25)
    last=int(at*rate);step=int(rate*.005)
    if not seen:return last
    loud=sorted(x for x,_ in seen)[int(len(seen)*.9)];bar=max(60,.06*loud)
    runs_=[];run=[]
    for x in seen+[(1e9,0)]:
        if x[0]<bar:run.append(x)
        else:
            if len(run)>=PAUSE:runs_.append(run)
            run=[]
    near=[r for r in runs_ if r[0][1]<=last and r[-1][1]>=(min(end,at)-.25)*rate]
    if near:
        run=max(near,key=len);inside=[x for x in run if (at-.18)*rate<=x[1]<=last] or [x for x in run if x[1]<=last]
        best=min(reversed(inside),key=lambda x:x[0])[1]+step;return min(release(seen,best,end,last,rate) or best,last)
    tail=[x for x in seen if end*rate<=x[1]<=last]
    return min(min(reversed(tail),key=lambda x:x[0])[1]+step,last) if tail else last

def release(seen,cut,end,last,rate):
    """آخر حرف نُطق بعد سكوت طويل داخل الكلمة نفسها: ضاد «أبيض» وقاف «العرق». نطق لا يزيد على ٨٠ جزءاً من ألف، ينتهي قبل نهاية آخر حرف
    المكتوبة + ٢٠، ويتبعه هدوء ٣٠: هو من الكلمة، فيُقصّ من الهدوء الذي بعده. (قاعدة مراجع الكود، مقيسة على ١١٨ حدّاً)"""
    near=sorted(x for x,i in seen if cut-.06*rate<=i<=cut+.005*rate) or [60];loud=max(2.2*near[len(near)//2],150);after=[x for x in seen if x[1]>cut]
    a=next((j for j,x in enumerate(after) if x[0]>=loud),None)
    if a is None:return None
    b=next((j for j in range(a,len(after)-5) if all(x[0]<loud for x in after[j:j+6])),None)
    if b is None or after[b][1]-after[a][1]>.08*rate or after[b][1]>min((end+.02)*rate,last):return None
    calm=list(itertools.takewhile(lambda x:x[0]<loud and x[1]<=last,after[b:]))      # الهدوء كله حتى بداية الجملة، لا أوله
    return min(calm,key=lambda x:x[0])[1]

def edge(pcm,rate,channels,cues,k):return quiet(pcm,rate,channels,cues[k]['startSec'],cues[k-1]['startSec'],cues[k-1]['endSec'])
def gaps(pcm,rate,channels,cues,drop):return [(edge(pcm,rate,channels,cues,a),edge(pcm,rate,channels,cues,b+1)) for a,b in runs(drop)]
def spots(sound,rate,channels,now,kept,pads):return [(edge(sound,rate,channels,now,k+1) if k+1<len(kept) else len(sound)//channels,int(pads[i]*rate)) for k,i in enumerate(kept) if i in pads]

def splice(pcm,rate,channels,cuts):
    """يحذف المقاطع [(من،إلى)] بالعيّنات ويمزج الحافتين مزجاً قصيراً فلا تُسمع طقّة."""
    out=array('h')
    pos=0
    for a,b in cuts:
        out.extend(pcm[pos*channels:a*channels])
        n=min(int(rate*FADE),a-pos,len(pcm)//channels-b)
        for i in range(n):
            k=(i+1)/(n+1)
            for ch in range(channels):
                j=(len(out)//channels-n+i)*channels+ch
                out[j]=int(out[j]*(1-k)+pcm[(b-n+i)*channels+ch]*k)
        pos=b
    out.extend(pcm[pos*channels:])
    return out

def soft(part,channels,n,start,end):
    """يخفت أول المقطع أو آخره على n عيّنة."""
    n=min(n,len(part)//channels)
    for i in range(n):
        for ch in range(channels):
            for j in ([i*channels+ch] if start else [])+([len(part)-(i+1)*channels+ch] if end else []):
                part[j]=int(part[j]*i/n)
    return part

def stretch(pcm,align,rate,channels,pads):
    """يُدخل صمتاً [(موضع بالعيّنات، طوله)] ويؤخّر ما بعده: الحافتان تخفتان وتعودان فلا طقّة، والحرف الذي يعبر الموضع يمتدّ."""
    out=array('h')
    pos=0
    n=int(rate*FADE)
    for at,size in sorted(pads):
        out.extend(soft(pcm[pos*channels:at*channels],channels,n,pos>0,True))
        out.extend(array('h',bytes(2*size*channels)))
        pos=at
    out.extend(soft(pcm[pos*channels:],channels,n,pos>0,False))
    late=lambda t:round(t+sum(size for at,size in pads if t*rate>=at)/rate,4)
    chars=align['characters'];a0,a1=([late(t) for t in align[k]] for k in ('character_start_times_seconds','character_end_times_seconds'))
    for i,(c,a,b) in enumerate(zip(chars,align['character_start_times_seconds'],align['character_end_times_seconds'])):
        for at,size in pads:                # الصمت بين سطرين، فحرف يعبره صوته في جهة واحدة: أول حرف في السطر بعده، وآخر حرف قبله (٢٥ ديسمبر: سطر كُتبت بدايته قبل صوته بثانية)
            if c.isspace() or not a*rate<at<=b*rate:continue
            before=sum(s for x,s in pads if x<at)
            if i==0 or chars[i-1]=='\n':a0[i]=round((at+before+size)/rate,4);a1[i]=max(a0[i],a1[i])
            elif i+1==len(chars) or chars[i+1]=='\n':a1[i]=round((at+before)/rate,4)
    return out,dict(align,character_start_times_seconds=a0,character_end_times_seconds=a1)

def shift(align,lines,drop,cuts,rate):
    """التوقيت الخام بلا حروف المشاهد المحذوفة، وما بعد كل قصّة يتقدّم بطولها."""
    size=[len(''.join(x.split())) for x in lines]
    owner=[]
    for i,n in enumerate(size):owner+=[i]*n
    chars,a0,a1=[],[],[]
    # لحظة داخل القصّة تقع على حافتها، وما بعدها يتقدّم بطول ما حُذف قبله: الترتيب يبقى صاعداً دائماً
    at=lambda t:round(t-sum(max(0,min(t,y/rate)-x/rate) for x,y in cuts),4)
    n=0
    for c,a,b in zip(align['characters'],align['character_start_times_seconds'],align['character_end_times_seconds']):
        row=owner[min(n,len(owner)-1)]
        n+=len(''.join(c.split()))
        if row in drop:continue
        chars.append(c)
        a0.append(at(a))
        a1.append(at(b))
    return dict(characters=chars,character_start_times_seconds=a0,character_end_times_seconds=a1)

def main(pid,vid,take,new,which='',dry=False,pad=''):
    d=lab.load(pid)
    edit=reel.folder(pid,vid)/'edit'
    spec=board.read(lab.local(edit,'creative.json'),{})
    rows=spec['scenes']
    lines=[lab.short(x,360) for x in [spec['hooks'][spec['selected']-1]]+[r['line'] for r in rows[1:]]]
    raw,model,label,ready,lang=reel.narrator(pid,d['brand'],spec)
    lab.require(ready,'Choose and lock a narrator first')
    v=voice.voice_id(raw)
    src=edit/studio.slug(take)
    receipt=board.read(lab.local(src,'receipt.json'),{})
    lab.require(receipt.get('digest')==lab.sha(lab.local(src,'voice.mp3')),'Recording and receipt differ')
    said,settings=reel.delivery(spec,lines)
    lab.require(receipt.get('fingerprint')==voice.fingerprint(lines,v,model,said,settings),'This recording was made from another script or direction. Restore its lines before trimming')
    drop=picks(which,len(rows)) if which else []
    pads=rests(pad,len(rows))
    lab.require(drop or pads,'Name scenes to drop or pauses to add')
    lab.require(not set(pads)&set(drop),'A dropped scene cannot take a pause')
    align=board.read(lab.local(src,'raw-timing.json'),{})
    cues=voice.scene_cues(lines,align)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=sample_rate,channels','-of','json',str(src/'voice.mp3')],timeout=20))['streams'][0]
    rate,channels=int(probe['sample_rate']),int(probe['channels'])
    pcm=array('h')
    pcm.frombytes(subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(src/'voice.mp3'),'-f','s16le','-'],timeout=60))
    if sys.byteorder!='little':pcm.byteswap()
    cuts=gaps(pcm,rate,channels,cues,drop)
    left=[x for i,x in enumerate(lines) if i not in drop]
    gone=sum(b-a for a,b in cuts)/rate
    more=sum(pads.values())
    print(f'{pid}/{vid}: يحذف {len(drop)} من {len(lines)} مشاهد ({gone:.2f} ث) ويطيل {len(pads)} وقفات ({more:.2f} ث) من {len(pcm)/channels/rate:.2f} ث')
    if dry:return dict(seconds=len(pcm)/channels/rate-gone+more,cuts=cuts)
    dst=lab.local(edit,studio.slug(new),exists=False)
    lab.require(not dst.exists(),'Take exists. Choose a new name')
    dst.mkdir()
    sound=splice(pcm,rate,channels,cuts)
    timing=shift(align,lines,set(drop),cuts,rate)
    if pads:
        now=voice.scene_cues(left,timing)
        kept=[i for i in range(len(lines)) if i not in drop]
        sound,timing=stretch(sound,timing,rate,channels,spots(sound,rate,channels,now,kept,pads))
    if sys.byteorder!='little':sound.byteswap()
    subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(rate),'-ac',str(channels),'-i','-','-c:a','libmp3lame','-b:a','192k',str(dst/'voice.mp3')],input=sound.tobytes(),check=True,timeout=60)
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dst/'voice.mp3')],timeout=15))
    # توجيه المشاهد الباقية يبقى معها: البصمة هي ما ستحسبه الخطة من creative.json بعد الحذف
    left_said=voice.spoken(left,[x for i,x in enumerate(said or lines) if i not in drop])
    sig=voice.fingerprint(left,v,model,left_said,settings)
    meta=dict(provider=voice.PROVIDER,model=model,characters=len('\n'.join(left_said or left)),fingerprint=sig)
    if 'settings' in receipt:meta['settings']=receipt['settings']
    voice.write_json(dst/'request.json',dict(meta,lines=left,said=left_said) if left_said else meta)
    meta.update(credits=0,digest=lab.sha(dst/'voice.mp3'),trimmedFrom=dict(take=studio.slug(take),digest=receipt['digest'],scenes=drop,**({'pads':{str(k):v for k,v in pads.items()}} if pads else {})))
    voice.write_json(dst/'receipt.json',meta)
    voice.write_json(dst/'raw-timing.json',timing)
    voice.export_cues(voice.scene_cues(left,timing),duration,60,dst)
    d.setdefault('narrations',{})[sig]=dict(video=vid,take=studio.slug(new),narrator=d['brand'].get('voiceLabel'),at=board.now().isoformat(),status='ready',provider=voice.PROVIDER,
        credits=0,characters=meta['characters'],seconds=duration,digest=meta['digest'],model=model,trimmedFrom=studio.slug(take))
    lab.save(d)
    for key in ('scenes','familyBeats'):
        if key in spec:
            lab.require(len(spec[key])==len(lines),'Unexpected length of '+key)
            spec[key]=[x for i,x in enumerate(spec[key]) if i not in drop]
    board.write(edit/'creative.json',spec)
    print(f'  {new}: {duration:.2f} ث، بلا رصيد. أعد الختم والخطة: stamp_captions.py ثم remotion_build.py {vid} {new} plan')
    return dict(seconds=duration,cuts=cuts)

if __name__=='__main__':
    from tools import runs as trace; trace.start(__file__)      # في الملف دالة اسمها runs
    ap=argparse.ArgumentParser(usage=__doc__)
    for k in ('project','video','take','newtake'):ap.add_argument(k)
    ap.add_argument('--drop',default='')
    ap.add_argument('--pad',default='')
    ap.add_argument('--dry',action='store_true')
    o=ap.parse_args()
    try:main(o.project,o.video,o.take,o.newtake,o.drop,o.dry,o.pad)
    except (ValueError,OSError,KeyError,subprocess.SubprocessError) as exc:sys.exit('توقّف: '+str(exc))
