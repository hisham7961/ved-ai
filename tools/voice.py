"""ElevenLabs-only Arabic voice generation. Never send a script from a dry run.

قبل كل توليد حارس: يقدّر الكلفة من النسبة المقيسة، ويوقف قبل الإرسال ما يتجاوز سقف الدفعة أو الرصيد الباقي، وما له تسجيل سابق
بالنصّ والراوي أنفسهما. الأرقام والسقف في cost.py، والشرح في docs/Meter.md."""
import argparse, base64, contextlib, datetime as dt, hashlib, itertools, json, math, os, re, shutil, subprocess, sys, unicodedata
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

class Held(Refused):
    """أوقفه حارسنا قبل الإرسال: تسجيل سابق، أو سقف، أو رصيد لا يكفي. لم يُرسل شيء، فتُعاد المحاولة بعد زوال السبب."""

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

# ——— التوجيه: كيف يُقال السطر، لا ماذا يقول ———
# line هو النصّ المعتمد، وعليه الترجمة والتوقيت. وsay ما يُرسل: الكلمات نفسها ومعها وسوم ووقفات وتشكيل.
ACTS=('eleven_v3','eleven_v4')   # يؤدّيان الوسم [sighs] والأبجدية الصوتية /…/، وغيرهما يقرؤهما كلاماً
RANGES={'stability':(0,1),'similarity_boost':(0,1),'style':(0,1),'speed':(.7,1.2)}
ACCEPTS={'eleven_v3':('stability',),'eleven_v4':('stability','similarity_boost'),'eleven_multilingual_v2':tuple(RANGES)}
V3_STABILITY=(0,.5,1)            # Creative وNatural وRobust، ولا قيمة بينها
MARKS='\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7\u06e8\u06ea-\u06ed\u200b-\u200f\u202a-\u202e\u2060-\u2069'
MARKUP=re.compile(r'\[[^\[\]\n]*\]|<break\b[^<>\n]*>',re.I)
IPA=re.compile(rf'(?<![\w{MARKS}/])/[^\s/\u0600-\u06ff]+/(?![\w{MARKS}/])')
WORD=re.compile(IPA.pattern+rf"|[^\W_](?:[^\W_]|[{MARKS}]|['’ʼ](?=[^\W_])|(?<=\d)[.,:/٫٬](?=\d))*|[%٪&@#+=$€£°]")

def tuned(model,settings):
    """إعدادات التوليد كما يقبلها هذا المحرّك وحده، بترتيب وصيغة ثابتين فلا تفرّق البصمة بين 1 و1.0. فارغة حين لا إعداد."""
    if not settings:return {}
    if not isinstance(settings,dict):raise ValueError('Settings are an object of names and numbers')
    model=model_id(model)
    left={k:v for k,v in settings.items() if v is not None}
    seed=left.pop('seed',None)
    out={}
    for key in ACCEPTS[model]:
        if key not in left:continue
        value=left.pop(key)
        lo,hi=RANGES[key]
        if type(value) not in (int,float) or not lo<=value<=hi:raise ValueError(f'{key} goes from {lo} to {hi}')
        if model=='eleven_v3' and value not in V3_STABILITY:raise ValueError('eleven_v3 has three stability values: 0, 0.5 and 1')
        out[key]=float(value) or 0.0
    if left:raise ValueError(f"{model} takes {', '.join(ACCEPTS[model])} and seed, not {', '.join(sorted(map(str,left)))}")
    if seed is not None:
        if type(seed) is not int or not 0<=seed<=4294967295:raise ValueError('seed is a whole number from 0 to 4294967295')
        out['seed']=seed
    return out

EDGES=re.compile(r'(\S*)(.*?)(\S*)\Z',re.S)

def words(text):
    """الكلمات المنطوقة ومواضعها [(الكلمة، أولها، ما بعد آخرها)]. الوسم والترقيم لا يُعدّان، والأبجدية الصوتية /…/ كلمة واحدة."""
    return [(m[0],m.start(),m.end()) for m in WORD.finditer(MARKUP.sub(lambda m:' '*len(m[0]),text))]

def bare(word):
    """الكلمة بلا تشكيل ولا كشيدة ولا حالة أحرف: «لِنوميا» و«لنوميا» كلمة واحدة، و«إلى» و«الى» كلمتان."""
    kept=''.join(c for c in unicodedata.normalize('NFKC',word) if c!='ـ' and unicodedata.category(c) not in ('Mn','Cf'))
    return kept.replace('’',"'").replace('ʼ',"'").casefold()

def differs(line,say):
    """أول موضع يختلف فيه كلام التوجيه عن السطر (كلمة السطر، كلمة التوجيه)، أو None. الكلمة بأبجديتها الصوتية تُقبل مكان كلمتها."""
    for a,b in itertools.zip_longest(words(line),words(say)):
        a,b=(x[0] if x else '' for x in (a,b))
        if not (a and b and (b[0]=='/' or bare(a)==bare(b))):return a,b

def spoken(lines,say):
    """ما يُرسل سطراً سطراً، أو None حين لا يزيد التوجيه شيئاً. سطر بلا توجيه يُرسل كما هو، وكلمة مختلفة تُرفض قبل أي رصيد."""
    if not say:return None
    if len(say)!=len(lines):raise ValueError(f'{len(say)} directions for {len(lines)} lines')
    said=[s or line for line,s in zip(lines,say)]
    for n,(line,s) in enumerate(zip(lines,said),1):
        if '\n' in s or '\r' in s:raise ValueError(f'Direction {n} is one line')
        gap=differs(line,s)
        if gap:raise ValueError(f'Direction {n} changes the approved words: «{gap[0]}» became «{gap[1]}»')
    return None if said==list(lines) else said

def opening(line,options):
    """توجيه هذه الافتتاحية من بين ما كُتب: أول ما كلماته كلماتها، أو None. فالمكتوب قد يكون لافتتاحية بديلة."""
    return next((x for x in options if x and not differs(line,x)),None)

def direct(lines,model,say=None,settings=None):
    """(ما يُرسل سطراً سطراً أو None، الإعدادات) بعد رفض ما لا يفهمه هذا المحرّك، قبل أي طلب."""
    said=spoken(lines,say)
    joined='\n'.join(said or ())
    if model in ACTS and '<' in joined:raise ValueError('<break> belongs to eleven_multilingual_v2. Write [pause] here')
    if model not in ACTS and (re.search(r'[\[\]]',joined) or IPA.search(joined)):raise ValueError(model+' reads tags and phonetic spelling aloud. Direct it with punctuation')
    return said,tuned(model,settings)

class Misaligned(ValueError):
    """رجع التوقيت بكلمات غير كلمات النصّ المعتمد. الصوت محفوظ، ولا يُبنى عليه توقيت بالتخمين."""

def spread(n,a,b):
    """يوزّع مدّة على n حرفاً بالتساوي."""
    if n==1:return [(a,b)]
    at=[round(a+(b-a)*i/n,4) for i in range(n+1)] if n else []
    return list(zip(at,at[1:]))

def realign(lines,raw,said=None):
    """يردّ توقيت النصّ الموجَّه إلى النصّ المعتمد كلمة مقابل كلمة بالترتيب، فلا يرى ما بعده وسماً ولا ترقيماً زائداً.

    raw ما رجع من المحرّك: محاذاة واحدة، أو {alignment, normalized_alignment} وتُجرَّب الأولى أولاً.
    said ما أُرسل، وبه تُعرف الكلمات المكتوبة بأبجديتها الصوتية إن رجعت بلا شرطتين.
    كتابة لم تتغيّر تأخذ أزمنتها حرفاً حرفاً، وما تغيّرت كتابته يتوزّع زمن كلمته على حروفه، وزمن الوسم والوقفة يقع على الفراغ بين الكلمتين.
    وأول حرف في الفيلم يبدأ من الصفر ولو سبقه وسم: عليه يظهر المشهد الأول وترجمته، ولا إطار فارغ في أول الفيلم."""
    raw=raw or {}
    first=None
    for align in [raw] if 'characters' in raw else [raw.get('alignment'),raw.get('normalized_alignment')]:
        if not align:continue
        try:return onto(lines,align,said)
        except Misaligned as exc:first=first or exc
    raise first or Misaligned('No character timing came back.')

def onto(lines,align,said):
    text='\n'.join(lines)
    try:chars,starts,ends=(align[k] for k in ('characters','character_start_times_seconds','character_end_times_seconds'))
    except (KeyError,TypeError):raise Misaligned('The timing has no characters.') from None
    if not chars or not len(chars)==len(starts)==len(ends):raise Misaligned('The timing is incomplete.')
    cells=[(c,*t) for part,a,b in zip(chars,starts,ends) for c,t in zip(part,spread(len(part),a,b))]
    heard=''.join(c for c,_,_ in cells)
    want,got=words(text),words(heard)
    if not want:raise Misaligned('The script has no words.')
    phonetic={i for i,w in enumerate(words('\n'.join(said or ()))) if w[0][0]=='/'}
    for i,(a,b) in enumerate(itertools.zip_longest(want,got)):
        if a and b and (i in phonetic or b[0][0]=='/' or bare(a[0])==bare(b[0])):continue
        row=text.count('\n',0,(a or want[-1])[1])+1
        raise Misaligned(f"Line {row}: the script has «{a[0] if a else ''}», the timing has «{b[0] if b else ''}» ({len(want)} words against {len(got)}).")
    times=[]
    def put(piece,x,y,a,b):
        """حروف لم تتغيّر كتابتها تأخذ أزمنتها كما رجعت، وغيرها يتوزّع عليها ما بين a وb."""
        times.extend([(s,e) for _,s,e in cells[x:y]] if heard[x:y]==piece else spread(len(piece),a,max(a,b)))
    hush=MARKUP.sub(lambda m:' '*len(m[0]),heard)
    top,x=want[0][1],got[0][1]
    put(text[:top],x-top,x,cells[x][1],cells[x][1])
    for (word,_,b),(_,x,y),(_,c,_),(_,z,_) in zip(want,got,want[1:]+[('',len(text),0)],got[1:]+[('',len(cells),0)]):
        put(word,x,y,cells[x][1],cells[y-1][2])
        # ما بين الكلمتين: ترقيم لاصق بالأولى، ثم فراغ، ثم ترقيم لاصق بالثانية
        tail,space,lead=EDGES.match(text,b,c).groups()
        after,_,before=EDGES.match(hush,y,z).groups()
        k,n=y+len(after)*bool(tail),z-len(before)*bool(lead)
        end=max(cells[y-1][2],cells[k-1][2])
        begin=cells[z][1] if z<len(cells) else end
        opens=cells[n][1] if n<z else begin
        put(tail,y,k,cells[y-1][2],end)
        put(space,k,n,end,opens)
        put(lead,n,z,opens,begin)
    return dict(characters=list(text),character_start_times_seconds=[0.0]+[a for a,_ in times[1:]],character_end_times_seconds=[b for _,b in times])

def synth(text,vid,model,settings=None,both=False,lang='ar'):
    """طلب واحد: (الصوت، المحاذاة، الكلفة). both تعيد المحاذاتين كما رجعتا {alignment, normalized_alignment}، وهو ما تحتاجه realign."""
    body={'text':text,'model_id':model_id(model)}
    if model in ACTS:body['language_code']=lang
    settings=tuned(model,settings)
    if 'seed' in settings:body['seed']=settings.pop('seed')
    if settings:body['voice_settings']=settings
    obj,cost=api('/v1/text-to-speech/'+voice_id(vid)+'/with-timestamps?output_format=mp3_44100_128',body)
    audio=base64.b64decode(obj['audio_base64'],validate=True)
    if not audio:raise ValueError('Empty ElevenLabs audio. Check usage before retrying.')
    if both:return audio,{k:obj.get(k) for k in ('alignment','normalized_alignment')},cost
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

def fingerprint(lines,vid,model,say=None,settings=None):
    """هوية التسجيل: به يُعرف القائم فلا يُولَّد مرتين. التوجيه والإعدادات تدخل حين توجد فقط، فتبقى بصمة كل قديم كما هي."""
    extra={k:v for k,v in (('say',spoken(lines,say)),('settings',tuned(model,settings))) if v}
    data=json.dumps([PROVIDER,vid,model,lines]+([extra] if extra else []),ensure_ascii=False,separators=(',',':'))
    return hashlib.sha256(data.encode('utf8')).hexdigest()

# ——— قبل الصرف: ما دُفع سابقاً، وكم يكلّف النصّ، وهل يتّسع له السقف والرصيد ———
RECENT=30   # النسبة تتبدّل (تبدّلت مرة في ديسمبر ٢٠٢٦)، فالتقدير من آخر القياسات وحدها

def read(path):
    try:data=json.loads(path.read_text(encoding='utf-8-sig'))
    except (OSError,ValueError):return {}
    return data if isinstance(data,dict) else {}

def moment(text):
    """وقت بمنطقته، أو None. ما لا تاريخ له لا يُخمَّن."""
    try:when=dt.datetime.fromisoformat(text)
    except (TypeError,ValueError):return None
    return when if when.tzinfo else None

def takes():
    """مجلدات المحاولات على هذا الجهاز: [(المجلد، المشروع، الفيلم أو العيّنة، النوع)]."""
    from tools import meter
    base=meter.STATE/'projects'
    rows=[(p,p.parents[3].name,p.parents[1].name,'film') for p in base.glob('*/videos/*/edit/*') if p.is_dir()]
    rows+=[(p,p.parents[2].name,p.name,'sample') for p in base.glob('*/library/voices/*') if p.is_dir()]
    return rows+[(p,'',p.name,'test') for p in (meter.STATE/'voice-tests').glob('*') if p.is_dir()]

def history():
    """كل تسجيل معروف مرة واحدة: دفاتر المشاريع (narrations وtakes) وإيصالات المحاولات. النسخة المنقولة لا تُعدّ مرتين."""
    from tools import meter
    found={}
    for book in sorted((meter.ROOT/'studio-state').glob('*/production.json')):
        data,pid=read(book),book.parent.name
        rows=[(sig,'film',x) for sig,x in (data.get('narrations') or {}).items()]+[(None,'sample',x) for x in (data.get('takes') or {}).values() if x.get('provider')==PROVIDER]
        for sig,kind,x in rows:
            row=dict(project=pid,video=x.get('video') or '',take=x.get('take') or x.get('id') or '',kind=kind,fingerprint=sig,file=None)
            row.update({k:x.get(k) for k in ('model','characters','credits','seconds','digest','at')},trimmed=x.get('trimmedFrom') and str(x['trimmedFrom']),parent=None)
            found[x.get('digest') or (pid,kind,sig or row['take'])]=row
    for folder,pid,name,kind in takes():
        x=read(folder/'receipt.json')
        if x.get('provider')!=PROVIDER:continue
        row=found.setdefault(x.get('digest') or str(folder),dict(project=pid,video=name,take=folder.name,kind=kind,fingerprint=None,file=None,seconds=None,trimmed=None,parent=None,at=None,model=None,characters=None,credits=None,digest=x.get('digest')))
        for k,v in dict(model=x.get('model'),characters=x.get('characters'),credits=x.get('credits',x.get('cost')),fingerprint=x.get('fingerprint'),at=x.get('at')).items():
            if row[k] is None:row[k]=v
        if row['seconds'] is None:row['seconds']=read(folder/'timings.json').get('duration')
        if isinstance(x.get('trimmedFrom'),dict):row.update(trimmed=x['trimmedFrom'].get('take'),parent=x['trimmedFrom'].get('digest'))
        if row['file'] is None and (folder/'voice.mp3').is_file():row['file']=str(folder/'voice.mp3')
    return list(found.values())

def ratios(model,rows):
    """نسب الرصيد إلى الحرف لهذا المحرّك كما قيست، الأقدم أولاً. ما قُصّ محلياً بلا رصيد لا يدخل."""
    seen=[(moment(r['at']) or dt.datetime.min.replace(tzinfo=dt.timezone.utc),r['credits']/r['characters']) for r in rows if r['model']==model and r['credits'] and r['characters'] and not r['trimmed']]
    return [x for _,x in sorted(seen)]

def estimate(characters,model,rows):
    """(الكلفة المقدّرة، أهي من قياس؟): بأعلى نسبة حديثة. وبلا قياس يُحسب الحرف برصيد كامل، وهو احتياط لا قياس."""
    seen=ratios(model,rows)[-RECENT:]
    return math.ceil(characters*(max(seen) if seen else 1)-1e-9),bool(seen)

def budget():
    """السقف وقراءة الرصيد كما كتبهما cost.py في الذاكرة الخاصة."""
    from tools import meter
    path=meter.ROOT/'studio-state/studio-overview/voice-budget.json'
    if path.exists():
        try:
            if not isinstance(json.loads(path.read_text(encoding='utf-8-sig')),dict):raise ValueError
        except (OSError,ValueError):raise Held('توقف قبل الإرسال: ملف السقف والرصيد موجود ولا يُقرأ، ولا يُعامل كأنه لا سقف. أصلحه أو استعده: '+path.name) from None
    return read(path)

def spent(since,rows):
    """ما صُرف منذ هذا الوقت، ومعه تقدير كل طلب أُرسل ولم يرجع إيصاله بعد (أربعة أصوات قد تُسجَّل معاً)."""
    paid=[r for r in rows if not r['trimmed'] and (moment(r['at']) or since)>since]
    total=sum(r['credits'] if r['credits'] is not None else estimate(r['characters'] or 0,r['model'],rows)[0] for r in paid)
    for folder,*_ in takes():
        ask=folder/'request.json'
        if ask.is_file() and not (folder/'receipt.json').exists() and ask.stat().st_mtime>since.timestamp():
            x=read(ask)
            total+=estimate(x.get('characters') or 0,x.get('model'),rows)[0]
    return total

def left(rows,now=None):
    """الرصيد الباقي: آخر قراءة ناقص ما صُرف بعدها، أو None إن لم يُقرأ أو تجدّد بعد القراءة."""
    seen=budget().get('balance') or {}
    at,ends=moment(seen.get('at')),moment(seen.get('resets'))
    if type(seen.get('left')) is not int or not at or (ends and (now or dt.datetime.now(dt.timezone.utc))>=ends):return None
    return max(0,seen['left']-spent(at,rows))

def stopped():
    """«وقّف» توقف الصرف أيضاً لا الطابور وحده. ما يطلبه المالك بعينه أثناء التوقف يُشغَّل بكلامه في STUDIO_OWNER_SAID."""
    from tools import meter
    f=meter.STATE/'studio'/'cycle.json'
    if os.environ.get('STUDIO_OWNER_SAID','').strip() or not f.is_file():return
    if read(f).get('stopped',True):raise Held('توقف قبل الإرسال: الاستوديو موقوف حتى يقول المالك «ابدا العمل». وإن طلب هذا الصوت بعينه: STUDIO_OWNER_SAID="كلامه"')

def guard(sig,model,characters):
    """آخر بوابة قبل الإرسال. ترفع Held بسببه وبما العمل، وإلا فتعيد الكلفة المقدّرة."""
    stopped()
    rows=history()
    old=next((r for r in rows if r['fingerprint']==sig),None)
    if old:
        if not old['file'] and old['kind']=='film':      # سجّله عامل آخر: يُجلب ملفه إلى مكانه نفسه بدل أن يُدفع ثمنه مرتين
            import together
            from tools import meter
            old['file']=together.bring(old['digest'],meter.STATE/'projects'/old['project']/'videos'/old['video']/'edit'/old['take']/'voice.mp3')
        where=old['file'] or f"{old['project']}/{old['video']}/{old['take']} وملفه غير موجود هنا، فاستعده من النسخة الاحتياطية"
        raise Held('توقف قبل الإرسال: هذا النصّ مسجّل سابقاً بالراوي والمحرّك والتوجيه نفسها. أعد استعماله بلا رصيد: '+where)
    for folder,*_ in takes():
        if not (folder/'receipt.json').exists() and read(folder/'request.json').get('fingerprint')==sig:
            raise Held(f'توقف قبل الإرسال: طلب سابق للنصّ نفسه لم يرجع إيصاله ({folder.name})، وقد يكون خُصم ثمنه. افحص الاستهلاك أولاً، ثم احذف مجلده إن لم يُخصم')
    cost,known=estimate(characters,model,rows)
    note=f"الكلفة المقدّرة {cost} من الرصيد لـ{characters} حرفاً"+('' if known else ' (لا قياس لهذا المحرّك، فحُسب الحرف برصيد)')
    cap=budget().get('cap') or {}
    if cap:
        limit,since=cap.get('credits'),moment(cap.get('from'))
        if type(limit) is not int or limit<0 or not since:raise Held('توقف قبل الإرسال: سقف الدفعة المحفوظ غير مقروء. صحّحه: python3 cost.py cap')
        used=spent(since,rows)
        if used+cost>limit:raise Held(f'توقف قبل الإرسال: {note}، وصُرف من الدفعة {used} من سقف {limit}. السقف يغيّره المالك وحده: python3 cost.py cap')
    rest=left(rows)
    if rest is not None and cost>rest:raise Held(f'توقف قبل الإرسال: {note}، والباقي في الحساب نحو {rest}. لا شراء رصيد. حدّث القراءة: python3 check_voice.py --balance')
    return cost

def near(text):
    """تسجيل قريب جداً محفوظ عندنا يُذكر قبل الصرف: تغيّرت كلمة أو علامة فلم تمسكه البصمة. يُنبّه ولا يوقف، فإعادة الأداء مقصودة أحياناً."""
    try:
        import cost
        for x in cost.alike(text,floor=.85)[:3]:print(f"تنبيه قبل الصرف: تسجيل يشبهه {x['match']:.0%} جاهز بلا رصيد · {x['project']}/{x['video']}/{x['take']}",file=sys.stderr)
    except (ImportError,OSError,ValueError,KeyError,TypeError) as e:print('لم يُفحص التشابه:',type(e).__name__,file=sys.stderr)

def settle(folder,lines,align,fps):
    """المدّة من الملف نفسه، ثم timings.json وcaptions.srt من المحاذاة."""
    media=str(folder/'voice.mp3')
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',media],timeout=15))
    if not math.isfinite(duration) or not 0<duration<=600:raise ValueError('Unexpected length')
    pcm=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',media,'-ac','1','-ar','16000','-f','s16le','-'],timeout=45)
    if not any(pcm):raise ValueError('Silent recording')
    cues=scene_cues(lines,align)
    export_cues(cues,duration,fps,folder)
    return duration,cues

@contextlib.contextmanager
def turn():
    import fcntl
    from tools import meter
    f=meter.STATE/'locks'/'voice.lock';f.parent.mkdir(parents=True,exist_ok=True)
    with f.open('w') as h:fcntl.flock(h,fcntl.LOCK_EX);yield

def generate(folder,lines,vid,model,approved=False,fps=60,say=None,settings=None,lang='ar'):
    """يولّد مرة واحدة ويحفظ كل ما رجع. say توجيه لكل سطر وsettings إعدادات المحرّك؛ وبلاهما الطلب والبصمة والملفات كما كانت حرفاً بحرف."""
    folder=Path(folder).absolute()
    if folder.resolve()!=folder:raise ValueError('Use unlinked private storage')
    vid=voice_id(vid)
    model=model_id(model)
    if not lines or any(not line.strip() or '\n' in line or '\r' in line for line in lines):raise ValueError('One nonempty line per scene')
    said,settings=direct(lines,model,say,settings)
    text='\n'.join(said or lines)
    if len(text)>5000:raise ValueError('Split long scripts before generation')
    sig=fingerprint(lines,vid,model,said,settings)
    meta=dict(provider=PROVIDER,model=model,characters=len(text),fingerprint=sig)
    if settings:meta['settings']=settings
    if not approved:return dict(meta,sent=False)
    secret()
    if not all(shutil.which(k) for k in ('ffmpeg','ffprobe')):raise ValueError('Install ffmpeg and ffprobe before synthesis')
    if folder.exists():raise FileExistsError('Take already exists. Reuse it or inspect before trying another take.')
    near(text)
    import together
    def ask():
        with turn():                                 # الحكم وكتابة الطلب معاً: أصوات متزامنة لا تتجاوز السقف معاً
            guard(sig,model,len(text))
            folder.mkdir(parents=True,exist_ok=True)
            write_json(folder/'request.json',dict(meta,lines=lines,said=said) if said else meta)
    together.deal(ask,'voice',[folder/'request.json'],must=True)      # وفي الشغل المشترك يراه العمّال كلهم قبل أن يُصرف: لا يُسجَّل نصّ واحد مرتين
    extra={}
    if settings:extra['settings']=settings
    if said:extra['both']=True
    if model in ACTS and lang!='ar':extra['lang']=lang
    try:audio,align,cost=synth(text,vid,model,**extra)
    except Refused:
        (folder/'request.json').unlink()
        folder.rmdir()
        raise
    media=folder/'voice.mp3'
    media.write_bytes(audio)
    meta.update(credits=cost,digest=hashlib.sha256(audio).hexdigest(),at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'))
    write_json(folder/'receipt.json',meta)
    from tools import runs
    runs.note(credits=cost)                          # الكلفة في سطر هذا التشغيل من السجل
    together.store(media);together.sync('voice')     # ما دُفع ثمنه يصل بملفه إلى العامل الآخر
    if said:
        write_json(folder/'raw-timing.said.json',align)
        try:align=realign(lines,align,said)
        except (ValueError,IndexError,KeyError,TypeError) as exc:
            raise Misaligned('Audio, receipt and raw-timing.said.json saved, do not regenerate. '+str(exc)+' Once the mapping is fixed: python3 delivery_text.py realign PROJECT VIDEO TAKE') from None
    write_json(folder/'raw-timing.json',align)
    try:duration,cues=settle(folder,lines,align,fps)
    except (ValueError,IndexError,KeyError,TypeError,subprocess.SubprocessError) as exc:
        raise ValueError('Audio and receipt saved. Inspect the take and correct alignment locally. Do not regenerate. '+type(exc).__name__) from None
    return dict(meta,sent=True,seconds=duration,cues=len(cues),file=str(media))

if __name__=='__main__':
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    sys.exit('Use v3.py PROJECT speak VIDEO TAKE. Select a narrator for that project first.')
