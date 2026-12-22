"""ElevenLabs-only Arabic voice generation. Never send a script from a dry run."""
import argparse, base64, hashlib, json, math, os, re, shutil, subprocess, sys
from pathlib import Path
from urllib import request, error, parse

PROVIDER='ElevenLabs'
MODELS=('eleven_v3','eleven_multilingual_v2','eleven_v4')
DEFAULT='eleven_v3'
def model_id(model=None):
    name=model or os.environ.get('ELEVENLABS_MODEL_ID') or DEFAULT
    if name not in MODELS:raise ValueError("Unsupported ElevenLabs model. Choose "+', '.join(MODELS))
    return name

def voice_id(value=None):
    v=value
    if not isinstance(v,str) or not re.fullmatch(r'[A-Za-z0-9_-]{4,100}',v) or v.lower().endswith('neural'):
        raise ValueError("Select an ElevenLabs voice ID for the project or set ELEVENLABS_VOICE_ID")
    return v

def secret():
    key=os.environ.get('ELEVENLABS_API_KEY','').strip()
    if not key or any(c.isspace() for c in key):raise ValueError("Set ELEVENLABS_API_KEY in private environment secrets")
    return key

class Refused(ValueError):
    """رفض صريح من ElevenLabs قبل أي توليد: لا صوت ولا كلفة، فلا يبقى أثر يمنع محاولة لاحقة."""

class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def api(path,body=None):
    key=secret()
    if not path.startswith(('/v1/','/v2/')):raise ValueError('Unexpected API path')
    payload=json.dumps(body,ensure_ascii=False).encode('utf8') if body is not None else None
    req=request.Request('https://api.elevenlabs.io'+path,data=payload,
        headers={'xi-api-key':key,'Content-Type':'application/json','Accept':'application/json'})
    try:
        with request.build_opener(NoRedirect()).open(req,timeout=120) as res:
            value=res.headers.get('character-cost','')
            content=json.load(res)
            if not isinstance(content,dict):raise ValueError('Invalid response')
            return content,int(value) if re.fullmatch(r'\d{1,12}',value) else None
    except error.HTTPError as exc:
        hint={401:'key or permissions',402:'plan or balance',403:'scope or access',404:'voice or API path',
              422:'model, language or input',429:'rate or quota'}.get(exc.code,'request failed')
        kind=Refused if 400<=exc.code<500 else ValueError
        raise kind(f'ElevenLabs HTTP {exc.code} ({hint}). No fallback or automatic retry.') from None
    except (OSError,ValueError,TimeoutError) as exc:
        raise ValueError('ElevenLabs response unavailable ('+type(exc).__name__+'). Check usage before retrying.') from None

def available(search=''):
    found=[]
    token=''
    for _ in range(10):
        args={'page_size':50,'include_total_count':'false'}
        if search:args['search']=search
        if token:args['next_page_token']=token
        data,_=api('/v2/voices?'+parse.urlencode(args))
        for row in data['voices']:
            labels=row.get('labels') or {}
            found.append(dict(id=row['voice_id'],name=row['name'],language=labels.get('language'),accent=labels.get('accent')))
        if not data.get('has_more'):return dict(voices=found,partial=False)
        token=data.get('next_page_token')
        if not token:break
    return dict(voices=found,partial=True)

def balance():
    r,_=api('/v1/user/subscription')
    return {k:r.get(k) for k in ('tier','character_count','character_limit','max_credit_limit_extension','next_character_count_reset_unix')}

def synth(text,vid,model):
    body={'text':text,'model_id':model_id(model)}
    if model in ('eleven_v3','eleven_v4'):body['language_code']='ar'
    obj,cost=api('/v1/text-to-speech/'+voice_id(vid)+'/with-timestamps?output_format=mp3_44100_128',body)
    audio=base64.b64decode(obj['audio_base64'],validate=True)
    if not audio:raise ValueError('Empty ElevenLabs audio. Check usage before retrying.')
    return audio,obj.get('alignment') or obj.get('normalized_alignment'),cost

def captions(alignment):
    chars=alignment["characters"]
    a=alignment["character_start_times_seconds"]
    b=alignment["character_end_times_seconds"]
    if not len(chars)==len(a)==len(b): raise ValueError("Incomplete alignment")
    cues=[]
    start=0
    for i,c in enumerate(chars):
        if c in (".","!","?","؟","،","؛","\n") or i==len(chars)-1 or (c.isspace() and (i-start>=29 or b[i]-a[start]>=2.4)):
            phrase="".join(chars[start:i+1]).strip()
            if phrase: cues.append({"text":phrase,"startSec":a[start],"endSec":b[i]})
            start=i+1
    return cues

PAD=0.25

def tidy(rows):
    """Trim the fixed pad an engine adds to a reported sentence duration.

    Some alignments include a small trailing pad, so a sentence can
    end a few hundredths of a second after the next one starts. Pull that end
    back to the next start, which is where export_cues already puts the frame
    edge. A wider overlap is not padding, so it stays for export_cues to refuse."""
    for first,second in zip(rows,rows[1:]):
        overlap=first["endSec"]-second["startSec"]
        if 0<overlap<=PAD and first["startSec"]<second["startSec"]:
            first["endSec"]=second["startSec"]
    return rows

def frametime(t):
    ms=round(t*1000)
    h,ms=divmod(ms,3600000)
    m,ms=divmod(ms,60000)
    s,ms=divmod(ms,1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

def export_cues(rows,duration,fps,folder):
    if not rows: raise ValueError("No timing events. Keep audio and align it separately.")
    end=0
    subs=[]
    for idx,c in enumerate(rows,1):
        a,b=float(c["startSec"]),float(c["endSec"])
        if not (math.isfinite(duration) and 0<=end<=a<b<=duration+0.15 and c["text"].strip()):
            raise ValueError("Check missing, overlapping, or late cues. Keep audio.")
        b=min(b,duration)
        if a>=b: raise ValueError("Empty cue")
        end=b
        c.update(startFrame=math.floor(a*fps),endFrameExclusive=math.ceil(b*fps))
        if idx>1:
            rows[idx-2]["endFrameExclusive"]=min(rows[idx-2]["endFrameExclusive"],c["startFrame"])
            if rows[idx-2]["endFrameExclusive"]<=rows[idx-2]["startFrame"]:
                raise ValueError("Merge very short cues before exporting frames.")
        subs.append(f"{idx}\n{frametime(a)} --> {frametime(b)}\n{c['text'].strip()}\n")
    (folder/"captions.srt").write_text("\n".join(subs),encoding="utf-8")
    (folder/"timings.json").write_text(json.dumps({"fps":fps,"duration":duration,"cues":rows},indent=2,ensure_ascii=False),encoding="utf-8")

def scene_cues(lines,align):
    """Match the spoken lines against raw characters, regardless of Arabic punctuation inside a line."""
    chars=align['characters']
    starts=align['character_start_times_seconds']
    ends=align['character_end_times_seconds']
    if not chars or len(chars)!=len(starts) or len(chars)!=len(ends):raise ValueError('Missing character timings')
    letters=[(c,i) for i,part in enumerate(chars) for c in part if not c.isspace()]
    def compact(x):return ''.join(x.split())
    if ''.join(c for c,_ in letters)!=compact(''.join(lines)):raise ValueError('Alignment text differs from script')
    cues=[]
    n=0
    for line in lines:
        length=len(compact(line))
        if not length:raise ValueError('Empty line')
        a=starts[letters[n][1]]
        n+=length
        b=ends[letters[n-1][1]]
        cues.append(dict(text=line,startSec=a,endSec=b))
    return tidy(cues)

def eleven(text,voice,model):
    audio,align,_=synth(text,voice,model)
    try:rows=scene_cues(text.splitlines(),align)
    except (KeyError,ValueError,IndexError,TypeError):rows=[]
    return audio,rows,align

def write_json(path,obj):
    with path.open('x',encoding='utf8') as f:json.dump(obj,f,ensure_ascii=False,indent=2,allow_nan=False)

def fingerprint(lines,vid,model):
    data=json.dumps([PROVIDER,vid,model,lines],ensure_ascii=False,separators=(',',':'))
    return hashlib.sha256(data.encode('utf8')).hexdigest()

def generate(folder,lines,vid,model,approved=False,fps=60):
    folder=Path(folder).absolute()
    if folder.resolve()!=folder:raise ValueError('Use unlinked private storage')
    vid=voice_id(vid)
    model=model_id(model)
    if not lines or any(not line.strip() or '\n' in line or '\r' in line for line in lines):raise ValueError('One nonempty line per scene')
    text='\n'.join(lines)
    if len(text)>5000:raise ValueError('Split long scripts before generation')
    sig=fingerprint(lines,vid,model)
    meta=dict(provider=PROVIDER,model=model,characters=len(text),fingerprint=sig)
    if not approved:return dict(meta,sent=False)
    secret()
    if not all(shutil.which(k) for k in ('ffmpeg','ffprobe')):raise ValueError('Install ffmpeg and ffprobe before synthesis')
    if folder.exists():raise FileExistsError('Take already exists. Reuse it or inspect before trying another take.')
    folder.mkdir(parents=True)
    write_json(folder/'request.json',meta)
    try:audio,align,cost=synth(text,vid,model)
    except Refused:
        (folder/'request.json').unlink()
        folder.rmdir()
        raise
    media=folder/'voice.mp3'
    media.write_bytes(audio)
    meta.update(credits=cost,digest=hashlib.sha256(audio).hexdigest())
    write_json(folder/'receipt.json',meta)
    write_json(folder/'raw-timing.json',align)
    try:
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(media)],timeout=15))
        if not math.isfinite(duration) or not 0<duration<=600:raise ValueError('Unexpected length')
        pcm=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(media),'-ac','1','-ar','16000','-f','s16le','-'],timeout=45)
        if not any(pcm):raise ValueError('Silent recording')
        cues=scene_cues(lines,align)
        export_cues(cues,duration,fps,folder)
    except (ValueError,IndexError,KeyError,TypeError,subprocess.SubprocessError) as exc:
        raise ValueError('Audio and receipt saved. Inspect the take and correct alignment locally. Do not regenerate. '+type(exc).__name__) from None
    return dict(meta,sent=True,seconds=duration,cues=len(cues),file=str(media))

if __name__=='__main__':
    sys.exit('Use v3.py PROJECT speak VIDEO TAKE. Select a narrator for that project first.')
