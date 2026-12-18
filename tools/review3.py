"""Local shot-change estimates and a contact sheet for a human or multimodal reviewer."""
import html, math, re, statistics, subprocess
from pathlib import Path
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
