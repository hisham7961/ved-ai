"""ذكاء التكلفة: أين ذهب رصيد الصوت، وكم ضاع منه، وما يُستعمل بلا دفع. يقرأ الموجود ولا يصرف شيئاً.

  python3 cost.py                                 التقرير، ويُكتب ملخّص اللوحة cost.json في الذاكرة الخاصة
  python3 cost.py show PROJECT                    مشروع واحد، فيلماً فيلماً
  python3 cost.py ready [PROJECT]                 تسجيلات جاهزة لم يأخذها فيلم جديد بعد
  python3 cost.py propose                         سقف مقترح من حجم الخطة والرصيد. اقتراح لا يوقف شيئاً
  python3 cost.py cap 3000 --words "كلام المالك"   سقف نافذ يبدأ عدّه الآن. المالك وحده يحدّده
  python3 cost.py cap --end                       ينهي سقف الدفعة

المصادر: narrations في production.json، وإيصالات tools/voice.py، ومصروف studio.py expense. وما غاب يُكتب «غير متاح».
قراءة الرصيد: python3 check_voice.py --balance. والحارس الذي يوقف الصرف في tools/voice.py.
"""
import argparse, collections, contextlib, datetime as dt, difflib, json, math, re, statistics, sys
from pathlib import Path
import board, studio
from tools import meter, voice

HOME='studio-overview'
NA='غير متاح'
TAILS=(0,.6,1,2)       # ما تضيفه محرّكاتنا بعد آخر كلمة، كما قيس على ٢٣١ نسخة مسلّمة لفيلم له تسجيل واحد
SECONDS=15             # فيلم مخطط بلا نصّ ولا مدّة: وسط ما كُتب لأمثاله في الخطة

def place(name): return board.state()/HOME/name

def budget(**change):
    """يقرأ ملف السقف والرصيد، ويكتب ما يُعطى فوقه. None يحذف الحقل."""
    if not change:return board.read(place('voice-budget.json'),{'version':1})
    with board.locked('voice-budget'):
        data=board.read(place('voice-budget.json'),{'version':1})
        for k,v in change.items():
            if v is None:data.pop(k,None)
            else:data[k]=v
        board.write(place('voice-budget.json'),data)
    return data

def remember(report):
    """قراءة check_voice.py --balance تُحفظ هنا بوقتها، فيعرف الحارس كم بقي بلا سؤال الحساب."""
    used,limit,ends=(report.get(k) for k in ('character_count','character_limit','next_character_count_reset_unix'))
    if type(used) is not int or type(limit) is not int:raise ValueError('لم ترجع قراءة الرصيد كاملة. الرصيد غير متاح، وليس صفراً')
    row=dict(limit=limit,used=used,left=max(0,limit-used),at=board.now().isoformat())
    if type(ends) is int:row['resets']=dt.datetime.fromtimestamp(ends,board.TZ).isoformat()
    return budget(balance=row)['balance']

# ——— ما سُلّم، وأي تسجيل دخله ———
def delivered():
    """{(مشروع، فيلم): [مدّة كل نسخة مسلّمة أو None]}، ومنها ما أُرشف بعد تسليمه: دُفع ثمنه وخرج للمالك."""
    out=collections.defaultdict(list)
    for f in board.state().glob('*/receipts/*/*.mp4.json'):
        x=voice.read(f)
        if x.get('status') in ('checksum-verified','metadata-only'):out[f.parents[2].name,x.get('video')].append(x.get('seconds'))
    return out

def reused():
    """تسجيلات أخذها فيلم جديد من فيلم سابق: حقل reuses في creative.json (مشروع/فيلم/محاولة) ← الفيلم الجديد."""
    out={}
    for f in (meter.STATE/'projects').glob('*/videos/*/edit/creative.json'):
        x=voice.read(f)
        if isinstance(x.get('reuses'),str):out[x['reuses']]=(f.parents[3].name,f.parents[1].name)
    return out

def fits(cut,take):
    """مدّة النسخة هي مدّة التسجيل ومعها ذيل معروف. بهذا يُعرف أي محاولة دخلت حين لا يذكرها الإيصال."""
    return bool(cut and take) and any(-.07<=cut-take-tail<=.05 for tail in TAILS)

def judge(rows):
    """يكتب state لكل تسجيل: used دخل نسخة مسلّمة، waiting لفيلم لم يُسلَّم بعد، waste دُفع ولم يدخل، unknown لا دليل يكفي، sample عيّنة أو فحص."""
    done,moved,films=delivered(),reused(),collections.defaultdict(list)
    for r in rows:
        r['next']=None
        if r['kind']!='film':r['state']='sample'
        else:films[r['project'],r['video']].append(r)
    for (pid,vid),group in films.items():
        group.sort(key=lambda r:r['at'] or '')
        cuts=done.get((pid,vid))
        for r in group:
            r['next']=moved.get('/'.join((pid,vid,r['take'])))
            r['state']='unknown' if cuts and None in cuts else 'waste'
        for cut in cuts or ():
            hit=[r for r in group if fits(cut,r['seconds'])]
            if len(hit)==1:hit[0]['state']='used'
            else:
                for r in hit:
                    if r['state']!='used':r['state']='unknown'
        paid=[r for r in group if not r['trimmed']]
        if cuts and len(paid)==1:paid[0]['state']='used'
        if cuts and not any(r['state']=='used' for r in group):
            for r in group:r['state']='unknown'      # إحداها دخلت الفيلم حتماً، ولا دليل أيّها
        if not cuts:group[-1]['state']='waiting'
        taken=[r for r in group if r['next'] and r['next'] in done]
        if taken:taken[-1]['state']='used'      # الاسم نفسه قد تحمله محاولة سابقة كُتب فوقها، والباقية هي الأخيرة
        for r in group:
            if r['trimmed'] and r['state'] in ('used','waiting'):
                source=next((x for x in rows if x['digest'] and x['digest']==r['parent']),None)
                if source:source['state']=r['state']
    return rows

# ——— الجمع ———
def tally(rows):
    known=[r['credits'] for r in rows if r['credits'] is not None]
    return dict(credits=sum(known),takes=len(rows),unpriced=len(rows)-len(known))

def grouped(rows,key):
    out=collections.defaultdict(list)
    for r in rows:out[key(r)].append(r)
    return out

def day(row):
    when=voice.moment(row['at'])
    return when.astimezone(board.TZ).date().isoformat() if when else ''

def expenses():
    """مصروف studio.py expense: من usage.json المحفوظ، ومعه ما لم يُنقل إليه بعد من العدّاد المحلي."""
    out={}
    for f in board.state().glob('*/usage.json'):
        for vid,x in voice.read(f).items():
            for ref,e in (x.get('expenses') or {}).items():out[f.parent.name,ref]=dict(project=f.parent.name,video=vid,vendor=e['vendor'],value=e['value'],unit=e['unit'])
    if (meter.STATE/'usage.sqlite3').is_file():
        with meter.db() as c:
            for e in c.execute('SELECT * FROM expenses'):out[e['project'],e['ref']]={k:e[k] for k in ('project','video','vendor','value','unit')}
    return list(out.values())

def rates(rows):
    out=[]
    for m in voice.MODELS:
        seen=voice.ratios(m,rows)
        if seen:out.append(dict(model=m,n=len(seen),low=round(min(seen),3),median=round(statistics.median(seen),3),high=round(max(seen),3),now=round(max(seen[-voice.RECENT:]),3)))
    return out

def outside(rows):
    """ما خصمه الحساب في دورته الحالية ولا إيصال له عندنا (تفريغ، أو تجارب، أو استعمال الموقع). تقريب: بداية الدورة شهر قبل تجدّدها."""
    seen=budget().get('balance') or {}
    ends=voice.moment(seen.get('resets'))
    if not ends or voice.left(rows) is None:return None
    since=(ends.replace(day=1)-dt.timedelta(days=1)).replace(day=min(ends.day,28))
    known=sum(r['credits'] or 0 for r in rows if not day(r) or voice.moment(r['at'])>since)
    return dict(credits=max(0,seen['used']-known),since=since.isoformat())

def ready(rows):
    """تسجيل محفوظ دخل فيلماً أو ينتظره، ولم يأخذه فيلم جديد بعد. مادة للشكل المعتمد بلا رصيد."""
    plan=planned_recordings()
    out=[]
    for (pid,vid),group in sorted(grouped([r for r in rows if r['kind']=='film' and r['file'] and r['state'] in ('used','waiting') and not r['next']],lambda r:(r['project'],r['video'])).items()):
        r=group[-1]
        out.append(dict(project=pid,video=vid,take=r['take'],seconds=r['seconds'] and round(r['seconds'],1),lang='en' if vid.endswith('-en') else 'ar',planned=(pid,vid) in plan))
    return out

# ——— حجم الخطة ———
def plans(faults=None):
    """أعمال الخطط الخاصة المصوّرة: (مشروع، اسم، تسجيل جاهز، أسطر، نصّ يذكر الصوت والمدّة).

    ملف تالف أو عنصر بلا مشروع لا يوقف مراقبة الرصيد كلها، ولا يسقط من الحساب بصمت: يُكتب في faults (٢٥ ديسمبر: صفّ بلا عنوان أوقفها ليلة،
    ثم أسقطه أول إصلاح من العدّ، فرفضه المراجع)."""
    faults=[] if faults is None else faults
    for f in sorted((place('plans')/'data').glob('*.json')):
        try:data=json.loads(f.read_text(encoding='utf-8-sig'))
        except (OSError,ValueError):data=None
        if not isinstance(data,(list,dict)):faults.append(f'{f.name}: ملف تالف أو فارغ');continue
        parts=[('videos',data)] if isinstance(data,list) else [(k,data[k]) for k in ('videos','items') if k in data]
        if all(isinstance(r,list) for _,r in parts) and not any(r for _,r in parts):faults.append(f'{f.name}: لا عنصر فيه في videos ولا items')      # ملف ضاع منه items وبقي videos فارغاً كان يمرّ سليماً
        for kind,rows in parts:
            if not isinstance(rows,list):faults.append(f'{f.name}: {kind} ليست قائمة');continue
            for n,v in enumerate(rows,1):
                if not isinstance(v,dict) or not v.get('project'):faults.append(f'{f.name}: العنصر {n} بلا مشروع');continue
                if 'فيديو' not in str(v.get('format','')) if kind=='items' or 'format' in v else not (v.get('title') or v.get('rec') or v.get('beats')):continue      # صورة، أو سطر فكرة بلا فيديو
                if not isinstance(v.get('beats') or [],list) or not all(isinstance(v.get(k) or '',str) for k in ('project','title','id','rec')):faults.append(f'{f.name}: العنصر {n} صيغته خاطئة');continue
                beats=[b['line'] for b in v.get('beats') or [] if isinstance(b,dict) and isinstance(b.get('line'),str) and b['line']]
                yield v['project'],v.get('title') or v.get('id') or f"{v.get('key')}/{v.get('folder')}",v.get('rec') or '',beats,'' if beats else ' '.join(str(v.get(k) or '') for k in ('scene','fix'))

def planned_recordings():return {(p,rec) for p,_,rec,*_ in plans() if rec}

def arabic_only(pid):
    with contextlib.suppress(OSError):return bool(re.search(r'^\s*-\s+(?:[\d-]+:\s*)?\*\*عربي فقط\*\*',(board.state()/pid/'MEMORY.md').read_text(encoding='utf-8'),re.M))
    return False

QUIET=re.compile(r'بلا تعليق|فيلم صامت|بصوت [^.،]{2,30} فقط')
SAID=re.compile(r'(?:صوت|نصّ)\s[^.]{0,60}?نحو (\d+) ثاني')

def changed(lines,file):
    """أسطر الخطة التي لا يقولها التسجيل الجاهز: تُسجَّل وحدها. والتوقيت غائباً لا يُخمَّن منه شيء."""
    said=voice.read(Path(file).with_name('raw-timing.json')).get('characters') if file else None
    flat=lambda text:' '+' '.join(voice.bare(w) for w,*_ in voice.words(text))+' '
    return [x for x in lines if any(flat(part) not in flat(''.join(said)) for part in x.split('…'))] if said else []

def written(pid,note,taped):
    """أسطر سيناريو جاهز بلا تسجيل تسمّيه الخطة باسم مجلّده."""
    for name in re.findall(r'[a-z][a-z0-9]*(?:-[a-z0-9]+)+',note):
        if (pid,name) in taped:continue
        spec=voice.read(meter.STATE/'projects'/pid/'videos'/name/'edit'/'creative.json')
        if spec.get('scenes'):return [x['line'] for x in spec['scenes'] if x.get('line')]
    return []

def needed(rows,faults=None):
    """[{مشروع، اسم، لغة، حروف أو None، ثوانٍ، رصيد مقدّر}] لكل عمل مخطط يحتاج صوتاً جديداً. ما عنده تسجيل لا يُحسب، إلا أسطراً غيّرتها الخطة."""
    films=[r for r in rows if r['kind']=='film' and r['credits'] and r['seconds'] and r['characters']]
    speed=lambda pick:statistics.median([r['credits']/r['seconds'] for r in films if pick(r)] or [r['credits']/r['seconds'] for r in films] or [0])
    by={(r['project'],r['video']):r for r in films}
    pairs=[by[p,v+'-en']['characters']/r['characters'] for (p,v),r in by.items() if (p,v+'-en') in by]
    longer=statistics.median(pairs) if pairs else 1
    price=max((x['now'] for x in rates(rows)),default=1)
    out=[]
    for pid,name,rec,lines,note in plans(faults):
        note=note.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789'))
        if rec:
            lines=changed(lines,(by.get((pid,rec)) or {}).get('file'))
            if not lines:continue
        elif not lines and QUIET.search(note):continue
        lines=lines or written(pid,note,by)
        if lines:
            n=len('\n'.join(lines))
            out.append(dict(project=pid,name=name,lang='ar',characters=n,seconds=None,credits=math.ceil(n*price)))
            if not rec and not arabic_only(pid):out.append(dict(project=pid,name=name,lang='en',characters=round(n*longer),seconds=None,credits=math.ceil(n*longer*price)))
        else:
            said=SAID.search(note)
            seconds=int(said[1]) if said else SECONDS
            out.append(dict(project=pid,name=name,lang='ar',characters=None,seconds=seconds,guess=not said,credits=math.ceil(seconds*speed(lambda r:r['project']==pid))))
    return out

def short(faults):return f"الخطة لم تُقرأ كاملة، فالحاجة الحقيقية أكبر من المكتوب: {'؛ '.join(faults[:4])}"+(f' و{len(faults)-4} غيرها' if len(faults)>4 else '')

def propose(rows):
    """سقف مقترح بسطرين: حجم الخطة، ثم هامش الإعادة كما حدث فعلاً، مقابل الباقي. قيمة للمالك لا للحارس."""
    work=needed(rows,faults:=[])
    base=sum(x['credits'] for x in work)
    films=[r for r in rows if r['kind']=='film' and r['credits']]
    settled=[r for r in films if r['state'] in ('used','waste')]
    good=sum(r['credits'] for r in settled if r['state']=='used')
    extra=sum(r['credits'] for r in settled)/good-1 if good else 0
    credits=math.ceil(base*(1+extra)/500)*500
    rest=voice.left(rows)
    known=sum(x['characters'] is not None for x in work)
    why=[f"{len(work)} تسجيلاً جديداً في الخطة كلها تكلّف نحو {base}: {known} نصّها مكتوب فحُسبت بحروفها، و{len(work)-known} بلا نصّ فقُدّرت بمدّتها. وما عنده تسجيل جاهز ({len(planned_recordings())}) لم يُحسب.",
         f"ومعها هامش إعادة {round(extra*100)}% كما حدث في أفلامنا، فالسقف {credits} مقرَّباً لأعلى."+(f' والباقي في الحساب نحو {rest}، فيبقى بعده {rest-credits}.' if rest is not None else ' والباقي في الحساب غير متاح.')]
    return dict(credits=credits,base=base,margin=round(extra,3),items=len(work),why=why+([short(faults)] if faults else []),faults=faults,at=board.now().isoformat(),status='مقترح · القرار للمالك')

# ——— إعادة الاستعمال والمراقبة ———
def plain(text):
    """الكلمات بلا تشكيل ولا ترقيم وبهمزة واحدة: نصّان يُسمعان واحداً لا يفرّقهما الرسم."""
    text=re.sub('[\u064b-\u0652\u0670\u0640]','',text or '').lower()
    return re.sub('[^\\w ]+',' ',text.translate(str.maketrans('أإآٱىة','اااايه'))).split()

def spoken():
    """[(مجلد التسجيل، المشروع، الفيلم، الكلمات)] لكل تسجيل فيلم محفوظ هنا."""
    for folder,pid,name,kind in voice.takes():
        words=[w for c in voice.read(folder/'timings.json').get('cues') or [] for w in plain(c.get('text'))]
        if kind=='film' and words and (folder/'voice.mp3').is_file():yield folder,pid,name,words

def alike(text,floor=.55,only=None):
    """أقرب التسجيلات المحفوظة إلى نصّ: قبل أي صرف. النسبة من تطابق الكلمات وترتيبها، لا حكم على المعنى."""
    want=plain(text)
    if not want:return []
    out=[]
    for folder,pid,name,words in spoken():
        if only and pid!=only:continue
        m=difflib.SequenceMatcher(None,want,words,autojunk=False)
        if m.real_quick_ratio()<floor and len(want)*2>len(words):continue
        blocks=[b.size for b in m.get_matching_blocks()]
        whole,inside=2*sum(blocks)/(len(want)+len(words)),sum(b for b in blocks if b>=3)/len(want)          # كلمات متفرّقة ليست جملة. inside: نصّ قصير موجود كاملاً داخل تسجيل أطول
        if max(whole,inside if len(want)>=4 else 0)>=floor:out.append(dict(project=pid,video=name,take=folder.name,match=round(max(whole,inside),2),whole=round(whole,2),file=str(folder/'voice.mp3')))
    return sorted(out,key=lambda x:(-x['match'],-x['whole']))[:8]

def watch(rows,now=None):
    """مراقبة الاستهلاك من القياس وحده: سرعة الصرف، ومتى ينفد، وهل تكفي الخطة، وما وفّرته الإعادة. تنبّه ولا توقف: التوقف للسقف النافذ والرصيد في الحارس."""
    now=now or board.now(); saved=budget(); seen=saved.get('balance') or {}; rest=voice.left(rows); ends=voice.moment(seen.get('resets')); plan=(saved.get('proposed') or {}).get('credits')
    dated=[(voice.moment(r['at']),r) for r in rows if voice.moment(r['at']) and r['credits'] and not r['trimmed']]
    span=lambda d:sum(r['credits'] for t,r in dated if t>now-dt.timedelta(days=d))
    week,days=span(7),max(1,(ends-now).days) if ends else None; pace=round(week/7)
    out=dict(at=now.isoformat(),today=sum(r['credits'] for t,r in dated if t.astimezone(board.TZ).date()==now.astimezone(board.TZ).date()),week=week,pace=pace,left=rest,daysToReset=days,
        lasts=None if rest is None or not pace else round(rest/pace),need=(saved.get('proposed') or {}).get('base'),
        reused=dict(takes=sum(bool(r.get('next')) for r in rows),credits=sum(r['credits'] or 0 for r in rows if r.get('next'))),alerts=[])
    say=lambda level,text:out['alerts'].append(dict(level=level,text=text)); age=(now-voice.moment(seen['at'])).total_seconds()/3600 if voice.moment(seen.get('at')) else None
    collections.deque(plans(faults:=[]),0)
    if faults:say('warn',short(faults))
    if rest is None:say('warn','الرصيد الباقي غير معروف: حدّث القراءة python3 check_voice.py --balance')
    else:
        limit=seen.get('limit') or 0
        if limit and rest<limit*.1:say('bad',f'باقي أقل من عُشر الرصيد: {rest} من {limit}')
        elif limit and rest<limit*.25:say('warn',f'باقي أقل من ربع الرصيد: {rest} من {limit}')
        if plan and rest<plan:say('bad',f'الباقي {rest} لا يكفي الخطة وهامشها ({plan})')
        if days and out['lasts'] is not None and out['lasts']<days:
            text=f"لو استمرّت سرعة آخر أسبوع ({pace} في اليوم) ينفد بعد {out['lasts']} يوماً، والتجدّد بعد {days}"
            if out['need'] and out['need']*1.2<=rest:out['forecast']=text+f". والخطة الباقية كلها تحتاج {out['need']} فقط"          # معلومة لا إنذار: الخطة أقل من الرصيد بكثير
            else:say('warn',text)
    if age and age>72:say('warn',f'قراءة الرصيد عمرها {round(age/24)} أيام')
    cap=saved.get('cap')
    if cap and type(cap.get('credits')) is int and cap['credits']:
        used=voice.spent(voice.moment(cap['from']),rows)/cap['credits']
        if used>=.8:say('bad' if used>=1 else 'warn',f'صُرف {used:.0%} من السقف النافذ {cap["credits"]}')
    if not cap:out['noCap']='لا سقف نافذ. المقترح لا يوقف شيئاً حتى يقرّره المالك، والحارس يوقف عند الرصيد الباقي'
    out['state']='bad' if any(a['level']=='bad' for a in out['alerts']) else 'warn' if out['alerts'] else 'ok'
    return out

# ——— المخرجات ———
def build():
    rows=judge(voice.history())
    films=grouped([r for r in rows if r['kind']=='film'],lambda r:(r['project'],r['video']))
    waste,unknown=[r for r in rows if r['state']=='waste'],[r for r in rows if r['state']=='unknown']
    total,lost,open_=tally(rows),tally(waste),tally(unknown)
    spend=expenses()
    drawn=[e for e in spend if e['unit']=='seconds']
    saved,ratio=budget(),lambda x:round(x/total['credits'],3) if total['credits'] else None
    cap=dict(saved['cap'],used=voice.spent(voice.moment(saved['cap']['from']),rows)) if saved.get('cap') else None
    left=ready(rows)
    seen=saved.get('balance') or {}
    look=watch(rows)
    # أول سطرين ما تعرضه اللوحة، والباقي تفصيله
    return dict(version=1,watch=look,at=board.now().isoformat(),credits=total['credits'],takes=total['takes'],wasted=lost['credits'],reusable=len(left),balance=voice.left(rows),limit=seen.get('limit'),
        resets=seen.get('resets'),cap=cap,proposed=saved.get('proposed'),render=dict(seconds=sum(e['value'] for e in drawn),count=len(drawn)) if drawn else None,
        days=[dict(day=k or NA,**tally(v)) for k,v in sorted(grouped(rows,day).items())],models=rates(rows),
        waste=dict(lost,share=ratio(lost['credits'])),unknown=dict(open_,share=ratio(open_['credits'])),samples=tally([r for r in rows if r['state']=='sample']),outside=outside(rows),
        projects=sorted((dict(project=k or 'فحص الربط',**tally(v),waste=tally([r for r in v if r['state']=='waste'])['credits']) for k,v in grouped(rows,lambda r:r['project']).items()),key=lambda x:-x['credits']),
        films=sorted((dict(project=p,video=v,**tally(g),seconds=round(sum(r['seconds'] or 0 for r in g if r['state'] in ('used','waiting') and not r['trimmed']),1),
            retakes=sum(not r['trimmed'] for r in g)-1,waste=tally([r for r in g if r['state']=='waste'])['credits']) for (p,v),g in films.items()),key=lambda x:-x['credits']),
        ready=[dict(project=k,takes=len(v),seconds=round(sum(x['seconds'] or 0 for x in v),1),planned=sum(x['planned'] for x in v)) for k,v in grouped(left,lambda x:x['project']).items()],
        expenses=[e for e in spend if e['unit']!='seconds'],
        missing=[t for t,gone in (('وقت التصيير '+NA+': لم يُسجَّل لأي فيلم',not drawn),(f"{total['unpriced']} تسجيلاً بلا كلفة مسجّلة",total['unpriced']),
            (f"{sum(not day(r) for r in rows)} تسجيلات بلا تاريخ",any(not day(r) for r in rows)),('الرصيد الباقي '+NA,voice.left(rows) is None)) if gone])

def show(d,pid=None):
    w=d['waste']
    print(f"رصيد الصوت المسجَّل: {d['credits']} في {d['takes']} تسجيلاً · الباقي في الحساب "+(f"نحو {d['balance']} من {d['limit']}" if d['balance'] is not None else NA))
    if d['credits']:print(f"لم يدخل نسخة مسلّمة: {w['credits']} ({w['share']:.0%}) في {w['takes']} تسجيلاً · بلا دليل يحسم: {d['unknown']['credits']} في {d['unknown']['takes']} · عيّنات وفحص: {d['samples']['credits']}")
    if not pid:
        if d['outside']:print(f"خصمه الحساب بلا إيصال عندنا: نحو {d['outside']['credits']} منذ {d['outside']['since'][:10]} (تفريغ وتجارب واستعمال خارج الأداة)")
        print('\nكل يوم: '+' · '.join(f"{x['day']} {x['credits']}" for x in d['days']))
        print('\nكل مشروع:')
        for x in d['projects']:print(f"  {x['project']}: {x['credits']} في {x['takes']} · لم يدخل {x['waste']}")
    rows=[x for x in d['films'] if not pid or x['project']==pid]
    print('\nالأفلام:' if pid else '\nأُعيد تسجيلها أكثر من مرة:')
    for x in rows if pid else [x for x in rows if x['retakes']>1]:print(f"  {x['project']}/{x['video']}: {x['credits']} · {x['retakes']+1} محاولات · لم يدخل {x['waste']}")
    if pid:return
    print('\nالرصيد لكل حرف، بالقياس:')
    for x in d['models']:print(f"  {x['model']}: {x['now']} الآن · وسيط {x['median']} · بين {x['low']} و{x['high']} ({x['n']} قياساً)")
    print(f"\nجاهز لإعادة الاستعمال: {d['reusable']} تسجيلاً، {round(sum(x['seconds'] for x in d['ready'])/60)} دقيقة، منها {sum(x['planned'] for x in d['ready'])} في الخطة (cost.py ready)")
    if d['proposed']:print('\nالسقف المقترح:',d['proposed']['credits'],'·',d['proposed']['status'])
    print('السقف النافذ:',f"{d['cap']['credits']} · صُرف منه {d['cap']['used']}" if d['cap'] else 'لا يوجد. الحارس يقارن بالرصيد الباقي وحده')
    for x in d['missing']:print('ناقص:',x)

def main(argv=None):
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    subs=ap.add_subparsers(dest='cmd')
    subs.add_parser('show').add_argument('project',type=studio.slug)
    subs.add_parser('ready').add_argument('project',type=studio.slug,nargs='?')
    subs.add_parser('propose');subs.add_parser('watch')
    f=subs.add_parser('find');f.add_argument('text');f.add_argument('--project',type=studio.slug)
    c=subs.add_parser('cap')
    c.add_argument('credits',type=int,nargs='?')
    c.add_argument('--words',default='')
    c.add_argument('--end',action='store_true')
    a=ap.parse_args(argv)
    if a.cmd=='propose':
        p=propose(judge(voice.history()))
        budget(proposed=p)
        print(f"السقف المقترح: {p['credits']}\n"+'\n'.join(p['why'])+'\nلا يوقف شيئاً حتى يقرّره المالك: python3 cost.py cap N --words "كلامه"')
    elif a.cmd=='cap':
        if a.end:budget(cap=None)
        else:
            words=board.clean(a.words,300)
            if a.credits is None or a.credits<0 or not words:raise ValueError('السقف قرار المالك: اكتب الرقم وكلامه حرفياً. cost.py cap 3000 --words "..."')
            budget(cap=dict(credits=a.credits,words=words,**{'from':board.now().isoformat()}))
        print('لا سقف نافذ.' if a.end else f'السقف النافذ {a.credits}، ويبدأ عدّه الآن.')
    if a.cmd=='find':
        got=alike(a.text,only=a.project)
        for x in got:print(f"{x['match']:.0%} · {x['project']}/{x['video']}/{x['take']} · {x['file']}")
        return print('' if got else 'لا تسجيل قريباً محفوظاً هنا.')
    d=build()
    board.write(place('cost.json'),d)
    if a.cmd=='ready':
        for x in ready(judge(voice.history())):
            if a.project in (None,x['project']):print(f"{x['project']}/{x['video']}/{x['take']} · {str(x['seconds'])+' ث' if x['seconds'] else 'المدّة '+NA} · {x['lang']}"+(' · في الخطة' if x['planned'] else ''))
    elif a.cmd=='watch':
        w=d['watch'];print(f"اليوم {w['today']} · آخر أسبوع {w['week']} · الباقي {w['left'] if w['left'] is not None else NA} · التجدّد بعد {w['daysToReset'] or NA} يوماً · الخطة تحتاج {w['need'] or NA}")
        print(f"أُعيد استعمال {w['reused']['takes']} تسجيلاً كانت كلفتها {w['reused']['credits']}")
        for x in w['alerts']:print('تنبيه:',x['text'])
        if w.get('forecast'):print(w['forecast'])
        if w.get('noCap'):print(w['noCap'])
    elif a.cmd in (None,'show'):show(d,getattr(a,'project',None))

if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    try:main()
    except (ValueError,OSError,argparse.ArgumentTypeError,meter.sqlite3.Error) as e:sys.exit('توقف: '+str(e))
