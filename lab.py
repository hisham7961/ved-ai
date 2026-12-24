"""المختبر: بطاقة لكل تجربة، وحال كل مهارة عندنا، وسجل ملاحظات المالك مع الفحص الذي يحرس كل واحدة.

  python3 lab.py add CARD.json              يحفظ بطاقة تجربة بعد فحصها (الشكل في docs/Lab.md)
  python3 lab.py list [skill|capability|tool]
  python3 lab.py show ID
  python3 lab.py check                      يفحص البطاقات كلها، وأن كل فحص يحرس ملاحظة ما زال موجوداً. يخرج بـ1 عند الرفض
  python3 lab.py skills [active|tried|untried|service]
  python3 lab.py feedback                   ملاحظات المالك: ما تكرّر بلا فحص أولاً
  python3 lab.py feedback add ID --words "كلامه" --at 2026-12-23 --scope "كل المشاريع" --rule "ما صارت إليه" [--guard deliver.py --proof "نصّ في الفحص"]
  python3 lab.py feedback again ID --words "كلامه الثاني" --at 2026-12-24
  python3 lab.py feedback guard ID --guard deliver.py --proof "نصّ في الفحص" --gap "ما لا يمسكه"

البيانات خاصة: studio-state/studio-overview/lab/ وfeedback.json. ولا يُقرأ سجل محادثات أبداً: الملاحظة تُكتب بيد من سمعها.
"""
import argparse, collections, json, re, sys
from pathlib import Path
import backup, board, studio
from tools import meter

SUBJECTS={'skill':'مهارة','capability':'قدرة','tool':'أداة'}
RESULTS={'works':'نجحت','partly':'نجحت جزئياً','fails':'لم تنجح','blocked':'محجوبة'}
VERDICTS={'adopt':'اعتُمدت','keep':'تبقى لوقتها','retry':'تُعاد'}
NEEDS=('local','npm','gpu','api','network','android')
STATES={'active':'نشطة','tried':'جُرّبت','untried':'لم تُجرَّب','service':'تحتاج خدمة خارجية'}
TEXTS=dict(name=80,source=200,question=300,setup=600,measure=300,found=900,use=400,next=300,by=80)
MUST=('name','question','measure','found','by')
EYE='بالعين'

def home(): return board.state()/'studio-overview'
def need(ok,message):
    if not ok:raise ValueError(message)

# ——— البطاقات ———
def valid(card):
    """البطاقة نظيفة كما تُحفظ، أو رفض يسمّي الحقل."""
    need(isinstance(card,dict),'البطاقة كائن JSON واحد')
    known={'id','at','subject','cost','output','result','projects','needs','verdict',*TEXTS}
    need(not set(card)-known,'حقول غير معروفة: '+'، '.join(sorted(set(card)-known)))
    need(not backup.leaks(json.dumps(card,ensure_ascii=False)),'في البطاقة ما يشبه مفتاحاً. احذفه')
    out={'id':studio.slug(str(card.get('id') or '')),'at':board.day(card.get('at') or board.now().date().isoformat())}
    for k,n in TEXTS.items():out[k]=board.clean(card.get(k),n)
    empty=[k for k in MUST if not out[k]]
    need(not empty,'ناقص في البطاقة: '+'، '.join(empty))
    for k,choices in (('subject',SUBJECTS),('result',RESULTS),('verdict',VERDICTS)):
        need(card.get(k) in choices,f"{k} واحد من: {'، '.join(choices)}")
        out[k]=card[k]
    lists={k:card.get(k) or [] for k in ('output','projects','needs')}
    need(all(isinstance(v,list) and all(isinstance(x,str) and x for x in v) for v in lists.values()),'output وprojects وneeds قوائم نصوص')
    need(set(lists['needs'])<=set(NEEDS),'needs من: '+'، '.join(NEEDS))
    lost=[p for p in lists['projects'] if not (board.state()/studio.slug(p)).is_dir()]
    need(not lost,'مشاريع غير موجودة: '+'، '.join(lost))
    cost=card.get('cost') or {}
    need(isinstance(cost,dict) and not set(cost)-{'seconds','credits'},'cost فيه seconds وcredits فقط')
    out.update(lists,cost={k:board.num(cost.get(k)) or 0 for k in ('seconds','credits')})
    need(out['result'] in ('fails','blocked') or out['output'],'تجربة نجحت بلا ناتج: اكتب مسار الملف في output')
    need(out['verdict']!='adopt' or out['result'] in ('works','partly'),'لا يُعتمد ما لم ينجح: verdict يصير keep أو retry')
    return out

def there(path):
    p=Path(path)
    return (p if p.is_absolute() else meter.ROOT/p).exists()

def add(card):
    card=valid(card)
    gone=[x for x in card['output'] if not there(x)]
    need(not gone,'الناتج غير موجود: '+'، '.join(gone))
    path=home()/'lab'/(card['id']+'.json')
    need(not path.exists(),'بطاقة بهذا المعرّف موجودة. تجربة ثانية تأخذ معرّفاً جديداً')
    board.write(path,card)
    return card

def cards(subject=None):
    rows=[board.read(p,{}) for p in sorted((home()/'lab').glob('*.json'))]
    return sorted((c for c in rows if isinstance(c,dict) and subject in (None,c.get('subject'))),key=lambda c:(str(c.get('at')),str(c.get('id'))),reverse=True)

# ——— المهارات ———
def head(path):
    """name وdescription من رأس SKILL.md، والوصف قد يمتدّ أسطراً."""
    text=path.read_text(encoding='utf-8',errors='replace')
    top=text.split('---',2)[1] if text.startswith('---') and text.count('---')>1 else ''
    found=re.search(r'^description:\s*[>|]?-?\s*(.+?)(?=^\S[^\n]*:|\Z)',top,re.M|re.S)
    return ' '.join(found[1].split()).strip('"\'') if found else ''

def skills():
    """كل مهارة مرة واحدة بحالها. active دخلت الإنتاج أو اعتُمدت، tried لها بطاقة، service لا تعمل بلا خدمة خارجية. ولا حال هنا يحذف مهارة أو يعطّلها."""
    root=meter.ROOT
    made=(root/'docs/Motion-Stack.md').read_text(encoding='utf-8') if (root/'docs/Motion-Stack.md').is_file() else ''
    paid=board.read(root/'skills-lock.json',{}).get('skills') or {}
    tried={c['name']:c for c in reversed(cards('skill')) if c.get('name')}
    files=[(p,'vendor') for p in root.glob('skills/vendor/*/skills/**/SKILL.md')]+[(p,'own') for p in root.glob('skills/*/SKILL.md')]
    # .claude/skills روابط إلى .agents/skills، فتُقرأ أسماؤها من هنا مرة واحدة
    files+=[(p/'SKILL.md','own') for p in (root/'.claude/skills').glob('*') if (p/'SKILL.md').is_file()]
    out={}
    for path,kind in sorted(files,key=lambda x:str(x[0])):
        name,text=path.parent.name,path.read_text(encoding='utf-8',errors='replace')
        source=path.relative_to(root).parts[2] if kind=='vendor' else paid[name].get('source','') if name in paid else 'من عندنا'
        card=tried.get(name)
        needs=['api','network'] if name in paid else ['npm'] if re.search(r'\bnpx |npm i',text) else ['local']
        if card:state='active' if card['verdict']=='adopt' else 'service' if card['result']=='blocked' and 'api' in card['needs'] else 'tried'
        elif name in paid:state='service'
        elif kind=='own' or f'`{name}`' in made or f'/skills/{name}`' in made:state='active'
        else:state='untried'
        key=name if name not in out else f'{source}-{name}'
        out[key]=dict(id=key,name=name,source=source,state=state,use=(card or {}).get('use') or head(path)[:240],result=(card or {}).get('result',''),needs=(card or {}).get('needs') or needs)
    return sorted(out.values(),key=lambda x:(list(STATES).index(x['state']),x['source'],x['name']))

# ——— ملاحظات المالك ———
def notes():return board.read(home()/'feedback.json',{'version':1,'rows':[]})
def bare(row):return row.get('guard') in (None,'',EYE)

def ordered(rows):
    """ما قاله مرتين ولا فحص يحرسه أولاً، ثم ما يُراجع بالعين، ثم المحروس. والأحدث قبل الأقدم."""
    return sorted(sorted(rows,key=lambda r:r['at'],reverse=True),key=lambda r:(not(bare(r) and r['times']>1),not bare(r),-r['times']))

def guarded(guard,proof):
    """الفحص موجود وفيه النصّ الذي يحرس القاعدة. اسم ملف وحده لا يكفي: يبقى الملف وتُحذف منه القاعدة."""
    names=[x.strip() for x in guard.split('،')]
    return [x for x in names if not (meter.ROOT/x).is_file()] or ([] if proof and any(proof in (meter.ROOT/x).read_text(encoding='utf-8') for x in names) else [f'{guard} (لا أثر فيه لـ«{proof}»)'])

def fault(row):
    for k in ('id','at','words','scope','rule'):
        if not row.get(k):return 'ناقص: '+k
    if row.get('times')!=len(row.get('said') or []):return 'times لا يساوي عدد ما في said'
    if not bare(row):
        lost=guarded(row['guard'],row.get('proof') or '')
        if lost:return 'فحصها غير موجود: '+'، '.join(lost)

def note(op,key,*rest,**more):
    with board.locked('feedback'):return _note(op,key,*rest,**more)

def _note(op,key,words='',at='',scope='',rule='',guard='',proof='',gap=''):
    data=notes()
    row=next((r for r in data['rows'] if r['id']==key),None)
    need((row is None)==(op=='add'),'معرّف مستعمل. لتكرار الملاحظة: feedback again' if row else 'لا ملاحظة بهذا المعرّف')
    if op!='guard':
        words,at=board.clean(words,400),board.day(at)
        need(not backup.says_password(words),'في كلامه ما يشبه كلمة سر. احذف القيمة واكتب الباقي')
        need(words and at,'اكتب كلامه حرفياً في --words وتاريخه في --at')
    if op=='add':
        row=dict(id=studio.slug(key),scope=board.clean(scope,120),rule=board.clean(rule,400),said=[],guard=EYE,proof='')
        data['rows'].append(row)
    if op!='guard':
        row['said'].append(dict(at=at,words=words))
        row.update(words=words,at=at,times=len(row['said']))
    if guard:row.update(guard=board.clean(guard,120),proof=proof)
    if gap:row['gap']=board.clean(gap,300)
    wrong=fault(row)
    need(not wrong,wrong or '')
    data['rows']=ordered(data['rows'])
    board.write(home()/'feedback.json',data)
    return row

def check():
    """(الرفض، التنبيه) على كل المحفوظ."""
    bad,warn=[],[]
    for p in sorted((home()/'lab').glob('*.json')):
        try:
            card=valid(board.read(p,{}))
            need(p.stem==card['id'],'اسم الملف غير المعرّف')
            warn+=[f'{p.stem}: ناتج غير موجود على هذا الجهاز: {x}' for x in card['output'] if not there(x)]
        except (ValueError,argparse.ArgumentTypeError) as e:bad.append(f'{p.stem}: {e}')
    rows=notes()['rows']
    bad+=[f"{r.get('id','؟')}: {w}" for r in rows if (w:=fault(r))]
    bad+=[f'معرّف مكرّر في الملاحظات: {k}' for k,n in collections.Counter(r.get('id') for r in rows).items() if n>1]
    warn+=[f"{r['id']}: قالها {r['times']} مرات ولا فحص يحرسها" for r in rows if bare(r) and r.get('times',0)>1]
    return bad,warn

def used(name,project,item,what,at=''):
    """استعمال حقيقي في عمل مسلَّم، لا تجربة. السطر نفسه مرتين يُكتب مرة."""
    f=board.state()/'studio-overview'/'uses.json'
    if not (board.state()/studio.slug(project)).is_dir(): raise ValueError(f'مشروع غير معروف: {project}')
    if not name.strip() or not item.strip() or not what.strip(): raise ValueError('الاسم والعمل وما أدّته واجبة')
    with board.locked('uses'):
        rows=json.loads(f.read_text(encoding='utf-8')) if f.is_file() else []
        if any((r['name'],r['project'],r['item'])==(name,project,item) for r in rows): return f'مسجّل من قبل: {name} · {item}'
        rows.append(dict(name=name,project=project,item=item,what=board.clean(what,200),at=at or board.now().isoformat())); board.write(f,rows)
    return f'سُجّل: {name} · {project} · {item}'


def main(argv=None):
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    subs=ap.add_subparsers(dest='cmd',required=True)
    subs.add_parser('add').add_argument('file',type=Path)
    subs.add_parser('list').add_argument('subject',choices=SUBJECTS,nargs='?')
    subs.add_parser('show').add_argument('id',type=studio.slug)
    subs.add_parser('check')
    subs.add_parser('skills').add_argument('state',choices=STATES,nargs='?')
    u=subs.add_parser('used',help='يسجّل أن مهارة أو محرّكاً دخل عملاً مسلَّماً، ليظهر في صفحته في اللوحة'); u.add_argument('name'); u.add_argument('--project',required=True); u.add_argument('--item',required=True); u.add_argument('--what',required=True); u.add_argument('--at',default='')
    f=subs.add_parser('feedback')
    f.add_argument('op',choices=('add','again','guard'),nargs='?')
    f.add_argument('id',nargs='?',default='')
    for k in ('words','at','scope','rule','guard','proof','gap'):f.add_argument('--'+k,default='')
    from tools import learn; learn.add(subs)
    a=ap.parse_args(argv)
    if a.cmd in ('error','lesson','recall','improve','rate'): return learn.run(a)
    if a.cmd=='used': print(used(a.name,a.project,a.item,a.what,a.at))
    elif a.cmd=='add':
        c=add(json.loads(a.file.read_text(encoding='utf-8-sig')))
        print(f"حُفظت: {c['id']} · {RESULTS[c['result']]} · {VERDICTS[c['verdict']]}")
    elif a.cmd=='list':
        rows=cards(a.subject)
        for c in rows:print(f"{c['at']} {c['id']} · {SUBJECTS[c['subject']]} {c['name']} · {RESULTS[c['result']]} · {VERDICTS[c['verdict']]}")
        print(f'{len(rows)} بطاقة')
    elif a.cmd=='show':
        c=next((c for c in cards() if c['id']==a.id),None)
        need(c,'لا بطاقة بهذا المعرّف')
        print(json.dumps(c,ensure_ascii=False,indent=2))
    elif a.cmd=='skills':
        rows=skills()
        for s in rows:
            if a.state in (None,s['state']):print(f"{STATES[s['state']]} · {s['name']} · {s['source']} · {'، '.join(s['needs'])}"+(f" · {RESULTS[s['result']]}" if s['result'] else ''))
        print(' · '.join(f"{STATES[k]} {n}" for k,n in collections.Counter(s['state'] for s in rows).items()))
    elif a.cmd=='feedback' and a.op:
        r=note(a.op,a.id,a.words,a.at,a.scope,a.rule,a.guard,a.proof,a.gap)
        print(f"حُفظت: {r['id']} · قالها {r['times']} · يحرسها: {r['guard']}")
    elif a.cmd=='feedback':
        rows=ordered(notes()['rows'])
        for r in rows:print(f"{'!' if bare(r) and r['times']>1 else ' '} {r['at']} {r['id']} ×{r['times']} · «{r['words']}»\n     {r['rule']}\n     يحرسها: {r['guard'] or EYE} · {r['scope']}"+(f"\n     لا يمسك: {r['gap']}" if r.get('gap') else ''))
        print(f"{len(rows)} ملاحظة · يحرسها فحص {sum(not bare(r) for r in rows)} · بالعين {sum(bare(r) for r in rows)} · تكرّرت بلا فحص {sum(bare(r) and r['times']>1 for r in rows)}")
    else:
        bad,warn=check()
        for x in warn:print('تنبيه:',x)
        for x in bad:print('رفض:',x)
        print(f"{len(cards())} بطاقة و{len(notes()['rows'])} ملاحظة · {len(bad)} رفض و{len(warn)} تنبيه")
        return 1 if bad else 0

if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    try:sys.exit(main())
    except (ValueError,OSError,argparse.ArgumentTypeError) as e:sys.exit('توقف: '+str(e))
