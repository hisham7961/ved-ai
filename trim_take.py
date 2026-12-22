"""يحذف مشاهد من تسجيل قائم بلا توليد جديد وبلا رصيد.

python3 trim_take.py PROJECT VIDEO TAKE NEWTAKE --drop 8,20-25 [--dry]

الأرقام من الصفر كما في familyBeats. يقصّ الصوت عند أهدأ لحظة قبل كل جملة، ويزيح التوقيت الخام معه، ويسجّل
التسجيل الجديد ببصمة السطور الباقية وبأصله، ثم يحذف المشاهد نفسها من creative.json. لا يمسّ التسجيل الأصلي.
الافتتاح والختام لا يُحذفان: من يريد غيرهما يكتب سطراً جديداً ويولّده."""
import json,subprocess,sys
from array import array
from tools import reel,voice
import atelier as lab
import board,studio

FADE=.012

def picks(text,count):
    out=set()
    for part in text.split(','):
        a,_,b=part.partition('-')
        out|=set(range(int(a),int(b or a)+1))
    lab.require(out and min(out)>0 and max(out)<count-1,'Drop middle scenes only: the opening and the closing stay')
    return sorted(out)

def runs(drop):
    """[8,20,21,22] -> [(8,8),(20,22)]"""
    out=[]
    for i in drop:
        if out and out[-1][1]==i-1:out[-1]=(out[-1][0],i)
        else:out.append((i,i))
    return out

def quiet(pcm,rate,channels,at,floor):
    """أهدأ عشرة أجزاء من ألف قبل بداية الجملة: القصّ وسط الصمت لا على أول حرف."""
    step=int(rate*.005)
    size=int(rate*.01)
    best=None
    lo=max(floor,at-.18)
    n=0
    while lo+n*.005<=at:
        i=int((lo+n*.005)*rate)
        chunk=pcm[i*channels:(i+size)*channels]
        level=sum(x*x for x in chunk)/max(1,len(chunk))
        if best is None or level<=best[0]:best=(level,i)
        n+=1
    return (best[1] if best else int(at*rate))+step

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

def main(pid,vid,take,new,which,dry=False):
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
    lab.require(receipt.get('fingerprint')==voice.fingerprint(lines,v,model),'This recording was made from another script. Restore its lines before trimming')
    drop=picks(which,len(rows))
    align=board.read(lab.local(src,'raw-timing.json'),{})
    cues=voice.scene_cues(lines,align)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=sample_rate,channels','-of','json',str(src/'voice.mp3')],timeout=20))['streams'][0]
    rate,channels=int(probe['sample_rate']),int(probe['channels'])
    pcm=array('h')
    pcm.frombytes(subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(src/'voice.mp3'),'-f','s16le','-'],timeout=60))
    if sys.byteorder!='little':pcm.byteswap()
    cuts=[(quiet(pcm,rate,channels,cues[a]['startSec'],cues[a-1]['startSec']),quiet(pcm,rate,channels,cues[b+1]['startSec'],cues[b]['startSec'])) for a,b in runs(drop)]
    left=[x for i,x in enumerate(lines) if i not in drop]
    gone=sum(b-a for a,b in cuts)/rate
    note=f'{pid}/{vid}: يحذف {len(drop)} من {len(lines)} مشاهد، {gone:.2f} ث من {len(pcm)/channels/rate:.2f} ث'
    print(note)
    if dry:return dict(seconds=len(pcm)/channels/rate-gone,cuts=cuts)
    dst=lab.local(edit,studio.slug(new),exists=False)
    lab.require(not dst.exists(),'Take exists. Choose a new name')
    dst.mkdir()
    sound=splice(pcm,rate,channels,cuts)
    if sys.byteorder!='little':sound.byteswap()
    subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(rate),'-ac',str(channels),'-i','-','-c:a','libmp3lame','-b:a','192k',str(dst/'voice.mp3')],input=sound.tobytes(),check=True,timeout=60)
    timing=shift(align,lines,set(drop),cuts,rate)
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dst/'voice.mp3')],timeout=15))
    sig=voice.fingerprint(left,v,model)
    meta=dict(provider=voice.PROVIDER,model=model,characters=len('\n'.join(left)),fingerprint=sig)
    voice.write_json(dst/'request.json',meta)
    meta.update(credits=0,digest=lab.sha(dst/'voice.mp3'),trimmedFrom=dict(take=studio.slug(take),digest=receipt['digest'],scenes=drop))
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
    args=[a for a in sys.argv[1:] if a!='--dry']
    if len(args)!=6 or args[4]!='--drop':sys.exit(__doc__)
    try:main(args[0],args[1],args[2],args[3],args[5],'--dry' in sys.argv)
    except (ValueError,OSError,KeyError,subprocess.SubprocessError) as exc:sys.exit('توقّف: '+str(exc))
