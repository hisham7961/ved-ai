"""Local shot-change estimates and a contact sheet for a human or multimodal reviewer.

    python3 tools/review3.py look OUT.jpg ملف.png  ملف.png:x,y,w,h  فيلم.mp4@12.5  فيلم.mp4@12.5:x,y,w,h  فيلم.mp4@0-28/14 … [--max 1300]

look ورقة نظر واحدة من صور وقصّات وإطارات أفلام، بحجم محدود. الإحداثيات على عرض ١٠٨٠ مهما كان مقاس الملف. وجدنا في ٢٥ ديسمبر ٢٠٢٦
عشر نسخ من سكربت قصّ كتبها كل موظف لنفسه، و٣٢٤ سكربتاً مرتجلاً في ست ساعات. ثم Read للورقة في الرسالة نفسها.
"""
import html, math, re, statistics, subprocess, sys
from pathlib import Path
if __name__=='__main__':sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools import draft
import atelier as lab
import board

def ff(f,*args):
    return subprocess.check_output(['ffmpeg','-v','error','-nostdin','-threads','2','-i',str(f),*map(str,args)],timeout=360)
def fades(f,seconds):
    s=subprocess.run(['ffmpeg','-v','info','-nostdin','-i',str(f),'-af','silencedetect=n=-38dB:d=0.32',
        '-vn','-f','null','-'],capture_output=True,text=True,timeout=300,check=True).stderr
    starts=[float(x) for x in re.findall(r'silence_start: ([0-9.]+)',s)]
    ends=[float(x) for x in re.findall(r'silence_end: ([0-9.]+)',s)]
    return [[round(a,3),round(b,3)] for a,b in zip(starts,ends+[seconds])]

def scan(f):
    meta=draft.probe(f)
    sec=float(meta['format']['duration'])
    lab.require(0.35<=sec<=181 and any(x['codec_type']=='video' for x in meta['streams']),'Use a local video of up to three minutes')
    hz=8
    raw=ff(f,'-an','-vf',f'fps={hz},scale=48:64:flags=area,format=gray','-f','rawvideo','-')
    n=48*64
    prev=None
    delta=[]
    dark=[]
    for i in range(len(raw)//n):
        a=raw[i*n:i*n+n]
        if sum(a)/n<7:dark.append(i/hz)
        if prev is not None:delta.append(sum(abs(x-y) for x,y in zip(prev,a))/n)
        prev=a
    lab.require(bool(delta),'Too few decodable frames')
    threshold=max(12,statistics.median(delta)*5)
    cuts=[]
    frozen=[]
    still=0
    for i,x in enumerate(delta):
        t=(i+1)/hz
        if x>=threshold and x==max(delta[max(0,i-1):i+2]) and (not cuts or t-cuts[-1]>=.375):cuts.append(t)
        still=still+1 if x<.35 else 0
        if still==hz*2:frozen.append(round(t-2,2))
    delays=[b-a for a,b in zip([0]+cuts,cuts+[sec])]
    motion=[round(statistics.mean(delta[i:i+hz]),2) for i in range(0,len(delta),hz)]
    audio=any(x['codec_type']=='audio' for x in meta['streams'])
    pauses=fades(f,sec) if audio else []
    return dict(seconds=round(sec,3),cuts=cuts,median=round(statistics.median(delays),2),pace=round(60*len(cuts)/sec,2),
        motion=motion,pauses=pauses,hasAudio=audio,dark=dark[:16],frozen=frozen[:16])

def sheet(f,out,times,summary,notes,rows=None):
    out.mkdir(parents=True,exist_ok=False)
    cards=[]
    for i,t in enumerate(sorted(set(round(min(max(0,t),max(0,summary['seconds']-.15)),3) for t in times))):
        pic=f'frame-{i:03}.jpg'
        subprocess.run(['ffmpeg','-v','error','-nostdin','-ss',str(t),'-i',str(f),'-frames:v','1','-vf',
            'scale=420:-2','-q:v','2',str(out/pic)],check=True,timeout=75)
        lab.require((out/pic).is_file(),'Could not extract a review frame')
        label=''
        if rows:
            label=next((x['caption'] for x in rows if x['start']<=t<x['end']),'')
        cards.append('<figure><img alt="" src="'+pic+'"><figcaption><b>'+str(t)+' ث</b> '+html.escape(label)+'</figcaption></figure>')
    doc='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>فحص اللقطات</title><style>body{font:17px/1.7 Tahoma,Arial;background:#121827;color:#e9edff;margin:5%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px}figure{margin:0}img{width:100%;border-radius:16px}b{color:#76edcb}</style>
    <h1>معاينة اللقطات · بانتظار المراجعة</h1><p>تحقّق من النص، الحركة، موضع اللمسة، والخصوصية. شغّل الفيديو لسماع النطق ومعاينة الانتقالات.</p>'''
    doc+='<p>تغيّرات بصرية محتملة بالثواني <b>'+html.escape(str(summary['cuts'][:60]))+'</b></p>'
    doc+=''.join('<p>'+html.escape(s)+'</p>' for s in notes)+'<main>'+''.join(cards)+'</main></html>'
    board.write(out/'review.html',doc)
    board.write(out/'signals.json',summary)

def reference(d,key,name,approved):
    lab.require(approved,'Confirm permission to analyze this local reference')
    f=lab.local(lab.media(d['project'])/'references',name,lab.MOVIES)
    folder=lab.local(f.parent,lab.studio.slug(key)+'-review',exists=False)
    lab.require(key not in d['references'] and not folder.exists(),'Use a new reference ID')
    result=scan(f)
    times=[0,.35,.9,1.5,2.5,result['seconds']-.35]+[x+.12 for x in result['cuts'][:16]]
    times+=[result['seconds']*i/6 for i in range(1,6)]
    sheet(f,folder,times,result,['تقدير بصري بمعدل ثماني عينات في الثانية. استخدم الفيديو الأصلي لتحديد الحكاية ونوع الانتقال.'])
    lab.add(d,'references',key,dict(result,digest=lab.sha(f)))
    lab.save(d)
    return dict(seconds=result['seconds'],cuts=result['cuts'],review=str(folder/'review.html'),status='needs-reading')

def warnings(r,stats,pauses):
    messages=[]
    fps=r['fps']
    if not 17<=r['seconds']<=28:messages.append('المدة خارج نطاق 17–28 ثانية. راجع الهدف.')
    if stats['dark']:messages.append('راجع لقطة داكنة عند '+str(stats['dark'][0])+' ث')
    if stats['frozen']:messages.append('تغيّر بصري ضعيف لثانيتين من '+str(stats['frozen'][0])+' ث')
    if max(stats['motion'],default=0)>38:messages.append('راجع الحركة السريعة أو الومضات')
    if r.get('audio') and not stats['hasAudio']:messages.append('مسار الصوت مفقود')
    prev=0
    for i,x in enumerate(r['timeline'],1):
        a,b=x['cueStart']/fps,x['cueEnd']/fps
        if not (prev==x['start']<=x['cueStart']<x['cueEnd']<=x['end']<=r['frames']):messages.append('تداخل أو فراغ زمني في المشهد '+str(i))
        prev=x['end']
        if len(x['caption'])>62 or len(x['caption'].split())>max(.1,b-a)*3.6:messages.append('راجع سرعة قراءة النص في المشهد '+str(i))
        if any(max(0,min(q,b)-max(p,a))>.55*(b-a) for p,q in pauses):messages.append('تداخل الترجمة مع سكون الراوي في المشهد '+str(i))
        if (x['end']-x['start'])/fps>5.5:messages.append('راجع طول المشهد '+str(i))
    return messages

def review(f,r,out,tech,voicefile):
    stats=scan(f)
    pauses=fades(voicefile,r['audio']['duration']) if voicefile else []
    messages=warnings(r,stats,pauses)
    rows=[dict(start=x['cueStart']/r['fps'],end=x['cueEnd']/r['fps'],caption=x['caption']) for x in r['timeline']]
    times=[0,.5,1,r['seconds']-.2]+[t for x in rows for t in (x['start']+.14,(x['start']+x['end'])/2)]
    sheet(f,out,times,stats,messages,rows)
    report=dict(tech,run=r['id'],seconds=r['seconds'],warnings=messages,status='check' if messages else 'passed',
                humanReview='pending',alignment='sentence' if voicefile else 'screen',sourcePauses=pauses)
    board.write(out/'technical.json',report)
    return report


SPEC=re.compile(r'(?P<file>.+?)(?:@(?P<at>[0-9.]+)(?:-(?P<to>[0-9.]+)/(?P<n>[0-9]+))?)?(?::(?P<box>[0-9.]+(?:,[0-9.]+){3}))?')
FILMS=('.mp4','.mov','.webm','.mkv')
def pieces(spec):
    """يفكّ وصفاً واحداً إلى (ملف، ثانية أو None، قصّة أو None، اسم قصير)."""
    m=SPEC.fullmatch(spec); f=Path(m['file']) if m else None
    if not f or not f.is_file():raise ValueError(f'لا ملف بهذا الوصف: {spec}')
    if (f.suffix.lower() in FILMS)!=bool(m['at']):raise ValueError(f'الفيلم يلزمه ثانية بعد @، والصورة لا ثانية لها: {spec}')
    box=[float(x) for x in m['box'].split(',')] if m['box'] else None; a=float(m['at']) if m['at'] else None
    if box and not(box[2]>0 and box[3]>0):raise ValueError(f'قصّة بلا عرض أو ارتفاع: {spec}')
    if m['n']:
        n,b=int(m['n']),float(m['to'])
        if not(1<n<=24 and b>a):raise ValueError(f'المدى من ثانية إلى أبعد منها، ومن إطارين إلى ٢٤: {spec}')
        times=[a+(b-a)*(i+.5)/n for i in range(n)]
    else:times=[a]
    return [(f,s,box,(f.stem[-22:] if s is None else f'{s:.1f}s')+(' '+m['box'] if box and s is None else '')) for s in times]
def grid(shapes,area):
    """أفضل توزيع لصور بمقاساتها على ورقة مساحتها محدودة: (عرض الخانة، ارتفاعها، الأعمدة)."""
    best=None
    for cols in range(1,len(shapes)+1):
        rows=math.ceil(len(shapes)/cols); r=statistics.median(w/h for w,h in shapes); ch=math.sqrt(area/(cols*rows*r)); cw=ch*r
        if max(cw*cols,ch*rows)>1568:k=1568/max(cw*cols,ch*rows);cw,ch=cw*k,ch*k
        used=sum(w*h*min(cw/w,ch/h)**2 for w,h in shapes)
        if best is None or used>best[0]*1.02:best=(used,cw,ch,cols)
    return max(24,int(best[1])),max(24,int(best[2])),best[3]
def look(out,specs,tokens=1300):
    """ورقة واحدة لا تتجاوز tokens تقريباً (العرض × الارتفاع ÷ ٧٥٠). تعيد (المسار، المقاس، التقدير)."""
    import concurrent.futures,io
    from PIL import Image,ImageDraw
    parts=[p for s in specs for p in pieces(s)]
    if not parts:raise ValueError('لا شيء يُنظر إليه')
    def one(p):
        f,at,box,_=p; im=Image.open(io.BytesIO(ff(f,'-frames:v','1','-f','image2pipe','-c:v','png','-')) if at is None and f.suffix.lower() in FILMS else f if at is None else io.BytesIO(subprocess.check_output(['ffmpeg','-v','error','-nostdin','-ss',f'{at:.3f}','-i',str(f),'-frames:v','1','-f','image2pipe','-c:v','png','-'],timeout=60)))
        if im.mode in('RGBA','LA','P'):im=im.convert('RGBA');under=Image.new('RGBA',im.size,'#b9b9b9');im=Image.alpha_composite(under,im)
        im=im.convert('RGB')
        if box:k=im.width/1080;x,y,w,h=(v*k for v in box);im=im.crop((int(x),int(y),min(im.width,int(x+w)),min(im.height,int(y+h))))
        if min(im.size)<2:raise ValueError(f'القصّة خارج الصورة: {f.name}')
        return im
    with concurrent.futures.ThreadPoolExecutor(3) as pool:ims=list(pool.map(one,parts))
    tag=16 if len(ims)>1 else 0; cw,ch,cols=grid([i.size for i in ims],tokens*750*.94); rows=math.ceil(len(ims)/cols); ims=[i.resize((max(1,int(i.width*k)),max(1,int(i.height*k))),Image.LANCZOS) for i in ims for k in [min((cw-(4 if tag else 0))/i.width,ch/i.height,4)]]; cw,ch=max(i.width for i in ims)+(4 if tag else 0),max(i.height for i in ims); page=Image.new('RGB',(cw*cols,(ch+tag)*rows),'#ececec'); d=ImageDraw.Draw(page)
    for i,(im,p) in enumerate(zip(ims,parts)):
        x,y=i%cols*cw,i//cols*(ch+tag)
        if tag:d.text((x+4,y+2),p[3].encode('ascii','replace').decode(),fill='#333')
        page.paste(im,(x+(cw-im.width)//2,y+tag+(ch-im.height)//2))
    out=Path(out); out.parent.mkdir(parents=True,exist_ok=True); page.save(out,quality=88); return out,page.size,round(page.width*page.height/750)


if __name__=='__main__':
    import argparse
    a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); s=a.add_subparsers(dest='op',required=True); x=s.add_parser('look'); x.add_argument('out'); x.add_argument('specs',nargs='+'); x.add_argument('--max',type=int,default=1300); o=a.parse_args()
    try:f,size,n=look(o.out,o.specs,o.max); print(f'انظر: {f} · {size[0]}×{size[1]} · نحو {n} وحدة')
    except (ValueError,OSError,subprocess.SubprocessError) as e:sys.exit('توقف: '+str(e)[:300])
