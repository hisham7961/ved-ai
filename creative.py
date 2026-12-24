"""Local planning for spoken Arabic and caption-only product reels. No network or model API."""
import argparse, datetime as dt, json, math, re, statistics, sys, unicodedata, wave
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl
import studio, team
from tools import meter

def plain(s):
    if not isinstance(s,str) or not s.strip():
        raise ValueError("Use a nonempty line of text")
    s=unicodedata.normalize("NFKC",s)
    return " ".join("".join(c for c in s if c!="ـ" and unicodedata.category(c) not in ("Mn","Cf")).split())

def words(text):
    text=re.sub(r"(?<=\d)[,٬](?=\d{3}(?:\D|$))","",plain(text))
    # Written tokens, not a phonetic transcription. Count ١٫٥ and 3.5 once.
    return re.findall(r"\d+(?:[.٫]\d+)?|[^\W\d_]+(?:['’][^\W\d_]+)*",text,flags=re.U)

def hook(text,wpm=150):
    tokens=words(text)
    if not tokens or not 60<=wpm<=300:raise ValueError("Check text and speech rate")
    first=plain(text).casefold()
    flags=[]
    if re.match(r"^(?:[اأ]هلا|مرحبا|هلا فيكم|السلام عليكم|في (?:هذا|هال) ?(?:الفيديو|فيديو)|النهارده هنتكلم|اليوم (?:رح|سوف|حنتكلم)|welcome|hey everyone)\b",first):
        flags.append("ابدأ بالمشكلة أو النتيجة قبل التحية")
    if re.search(r"مضمون|الأفضل|الافضل|دائما|مستحيل|مئة بالمئة|[١1][٠0][٠0]\s*[%٪]",first):
        flags.append("راجع الوعد المطلق والدليل")
    if re.search(r"علق|علّق|كومنت|رسالة خاصة|ابعتلي|راسلنا",first):
        flags.append("راجع الدعوة للتفاعل واستبدلها بخطوة يتعلمها المشاهد")
    if len(tokens)*60/wpm>3:flags.append("جرّب اختصار الافتتاحية أو تقديم النتيجة بصرياً")
    if len(first)>58:flags.append("خفف نص الشاشة")
    return dict(words=len(tokens),seconds=round(len(tokens)*60/wpm,2),notes=flags)

def count(v):
    return type(v) is int and 0<=v<=10**12

def compare(x):
    """One item versus previously verified comparables, bounded by declared scope."""
    group=('account','channel','market','format','ageWindow')
    if not all(isinstance(x.get(k),str) and x[k].strip() for k in group):raise ValueError("Missing comparison scope")
    day=dt.date.fromisoformat(x['checked'])
    if day>dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).date():raise ValueError("Cannot report future observations")
    seen=set()
    def accepted(o):
        if o.get('organic') is not True or not count(o.get('views')):return False
        for k in group:
            if o.get(k,x[k])!=x[k]:return False
        url=team.validate_url(o.get('url'))
        if not url:return False
        u=urlsplit(url)
        # Remove tracking queries but retain the video ID in watch links.
        sig=(u.hostname,u.path.rstrip('/'),dict(parse_qsl(u.query)).get('v',''))
        if sig in seen:return False
        seen.add(sig)
        return True
    if not accepted(x['item']):return dict(n=0,multiple=None,reason="الرابط أو المشاهدات أو المقارنة العضوية غير مؤكدة")
    base=[o['views'] for o in x['baseline'] if accepted(o)]
    if len(base)<5:return dict(n=len(base),multiple=None,reason="نحتاج خمس عينات مقارنة صالحة على الأقل وفق إعداد الاستوديو")
    m=statistics.median(base)
    if m==0:return dict(n=len(base),multiple=None,reason="الوسيط صفر")
    return dict(n=len(base),median=m,multiple=round(x['item']['views']/m,2),reason="مؤشر للمراجعة ضمن العينة، لا يثبت سبب النجاح")

def plan(d):
    wpm=d.get('wpm',150)
    if type(wpm) not in (float,int) or not 60<=wpm<=300:raise ValueError("Speech rate range 60..300")
    hooks=d["hooks"]
    if len(hooks)!=3 or len(set(plain(s) for s in hooks))!=3:raise ValueError("Provide three distinct openings")
    selected=d["selected"]
    if type(selected) is not int or not 1<=selected<=3:raise ValueError("Use a one-based selection")
    plain(d['why'])
    results=[hook(h,wpm) for h in hooks]
    scenes=d['scenes']
    if not 2<=len(scenes)<=40 or plain(scenes[0]['line'])!=plain(hooks[selected-1]):raise ValueError("Opening must match scene 1")
    speaking=0; elapsed=0
    rows=[]
    for scene in scenes:
        h=hook(scene['line'],wpm)
        caption=' '.join((scene.get('caption') or scene['line']).split())
        plain(caption)
        plain(scene['visual'])
        flags=[]
        hold=scene.get("hold")
        if hold is None:hold=max(1.5,len(words(caption))*60/wpm)
        if type(hold) not in (int,float) or not .5<=hold<=60:raise ValueError("Check hold in seconds")
        if hold>5:flags.append("راجع تغيير المشهد")
        if len(caption)>65 or len(words(caption))/hold>3.5:flags.append("راجع سهولة القراءة")
        if scene.get('claim') and not (scene.get('evidence') and scene.get('verified') is True):flags.append("ادعاء يحتاج إثباتاً")
        rows.append(dict(start=elapsed,end=round(elapsed+hold,3),caption=caption,words=h['words'],notes=flags))
        elapsed=rows[-1]['end'];speaking+=h['words']
    return dict(openings=results,selected=selected,spokenWords=speaking,estimatedSpeech=round(speaking*60/wpm,2),
        screenSeconds=elapsed,shortRange=17<=elapsed<=28,scenes=rows,comparisons=[compare(x) for x in d.get('comparisons',[])])

def timestamp(s):
    seconds,ms=divmod(round(s*1000),1000)
    return f"{seconds//3600:02}:{seconds//60%60:02}:{seconds%60:02},{ms:03}"

def silent_cut(folder,spec,report,version):
    """Time a caption-only reel from the actual shot plan and create input for tools/draft.py."""
    from tools.draft import asset
    version=studio.slug(version)
    if not 1<=report["screenSeconds"]<=180:raise ValueError("Use 1 to 180 seconds for caption-only cuts")
    if spec.get('example'):raise ValueError('Create a real, verified project plan before rendering')
    if spec.get('visualReview') is not True:raise ValueError("Verify scenes, captions and product evidence first")
    shots=[];subs=[]
    for i,(s,row) in enumerate(zip(spec['scenes'],report['scenes']),1):
        if not s.get("hold") or s.get('privacyOK') is not True or s.get('rightsOK') is not True:
            raise ValueError("Set explicit hold, reviewed rights and privacy for each shot")
        if s.get('claim') and not (isinstance(s.get('evidence'),str) and s.get("evidence").strip() and s.get('verified') is True):
            raise ValueError("Unverified claim in shot "+str(i))
        source=asset(folder/'clean',s['file'],{'.png','.jpg','.jpeg','.mp4','.webm','.mov'})
        if (folder/'clean').resolve()!=(folder/'clean').absolute():raise ValueError('Linked clean folder')
        start=s.get('from',0)
        if type(start) not in (int,float) or not math.isfinite(start) or start<0:raise ValueError('Bad shot offset')
        shots.append(dict(file=str(source.relative_to((folder/'clean').resolve())),until=row['end'],privacyOK=True,rightsOK=True,**{'from':start}))
        if re.search(r'[{}<>]|-->|\x00|\\[Nnh]',row["caption"]):raise ValueError("Use plain captions only")
        subs.append(str(i)+"\n"+timestamp(row["start"])+" --> "+timestamp(row["end"])+"\n"+row["caption"])
    dest=folder/'edit'/version
    if dest.resolve()!=dest.absolute():raise ValueError("Linked destination")
    dest.mkdir(exist_ok=False)
    with wave.open(str(dest/'silence.wav'),'wb') as wav:
        wav.setparams((1,2,48000,0,'NONE','not compressed'))
        wav.writeframes(b'\0\0'*round(48000*report['screenSeconds']))
    (dest/'captions.srt').write_text('\n\n'.join(subs)+'\n',encoding='utf8')
    cut=dict(voice=version+'/silence.wav',captions=version+'/captions.srt',font=spec.get('font','IBM Plex Sans Arabic'),tail=0,shots=shots)
    (dest/'cut.json').write_text(json.dumps(cut,ensure_ascii=False,indent=2),encoding="utf8")
    return dest/'cut.json'

def main():
    ap=argparse.ArgumentParser(description="Arabic script and research checks")
    sub=ap.add_subparsers(dest='action',required=True)
    a=sub.add_parser('hook');a.add_argument('line');a.add_argument('--wpm',type=float,default=150)
    sub.add_parser('example')
    a=sub.add_parser('plan');a.add_argument('project',type=studio.slug);a.add_argument('video',type=studio.slug)
    a.add_argument('--silent-cut',type=studio.slug)
    args=ap.parse_args()
    if args.action=='hook':res=hook(args.line,args.wpm)
    else:
        folder=None
        if args.action=='example':p=meter.ROOT/'examples'/'creative-example.json'
        else:
            folder=studio.project_dir(args.project)/'videos'/args.video
            p=folder/'edit'/'creative.json'
        if p.resolve()!=p.absolute() or p.stat().st_size>2000000:raise ValueError('Use regular local project JSON')
        spec=json.loads(p.read_text(encoding="utf-8-sig"))
        res=plan(spec)
        if folder:
            if args.silent_cut:
                res["cut"]=str(silent_cut(folder,spec,res,args.silent_cut))
            out=folder/'edit'/'creative-check.json'
            if out.is_symlink():raise ValueError("Linked output")
            out.write_text(json.dumps(res,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps(res,ensure_ascii=False,indent=2))

if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    try:main()
    except (KeyError,TypeError,ValueError,OSError,AttributeError,argparse.ArgumentTypeError) as e:sys.exit("Review inputs: "+str(e))
