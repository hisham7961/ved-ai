"""Content Studio V2. Build mobile HTML + JSON + a private repository summary.
Creates no OAuth session, never calls the network and never commits a file.
"""
import argparse, datetime as dt, hashlib, json, math, re, sys, threading
from pathlib import Path
from tools import meter
import studio,team
from cloud import checkpoint

TZ=dt.timezone(dt.timedelta(hours=3))
STAGES={"idea":"فكرة","script":"كتابة","capture":"تصوير","edit":"مونتاج","review":"بانتظارك",
        "revise":"تعديل","ready":"معتمد","hold":"متوقف"}
CATEGORIES=("trend","competitor","plan","asset","lesson")
def now():
    return dt.datetime.now(TZ).replace(microsecond=0)
def state():
    return meter.ROOT/"studio-state"
def read(path,default):
    if not path.exists(): return default
    if path.is_symlink() or path.resolve()!=path.absolute(): raise ValueError("Linked state path refused")
    return json.loads(path.read_text(encoding="utf-8-sig"))
def write(path,data):
    if isinstance(data,str): text=data
    else: text=json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+"\n"
    path.parent.mkdir(parents=True,exist_ok=True)
    if path.absolute()!=path.resolve(): raise ValueError("Linked destination refused")
    import tempfile      # اسم مؤقت لكل كاتب: كاتبان معاً لا يخلطان نصّيهما
    fd,name=tempfile.mkstemp(prefix="."+path.name+".",suffix=".tmp",dir=path.parent); tmp=Path(name)
    try:
        with open(fd,"w",encoding="utf-8") as h: h.write(text)
        tmp.chmod(path.stat().st_mode&0o777 if path.exists() else 0o644)
        tmp.replace(path)
    finally: tmp.unlink(missing_ok=True)
import contextlib
_inside=threading.local()          # هل هذا الخيط داخل قفل كتابة الآن؟
@contextlib.contextmanager
def locked(name):
    """كاتب واحد لملف مشترك في كل لحظة: القراءة والتعديل والكتابة داخل القفل."""
    import fcntl
    f=meter.STATE/"locks"/f"{studio.slug(name)}.lock"; f.parent.mkdir(parents=True,exist_ok=True)
    with f.open("w") as h:
        fcntl.flock(h,fcntl.LOCK_EX)
        with gate(): yield
@contextlib.contextmanager
def gate(alone=False,wait=60):
    """باب الذاكرة: كل كاتب بقفله يمرّ مع غيره، ودمج ما وصل من عامل آخر (together.py) يمرّ وحده. فلا تقع قراءة قبل الدمج وكتابتها بعده."""
    import fcntl,time
    if alone and getattr(_inside,"n",0): raise ValueError("لا مزامنة من داخل كتابة مفتوحة: يكمل الكاتب أولاً")          # وإلا انتظر نفسه دقيقة
    f=meter.STATE/"locks"/"memory.gate"; f.parent.mkdir(parents=True,exist_ok=True)
    with f.open("w") as h:
        if not alone: fcntl.flock(h,fcntl.LOCK_SH)
        else:
            end=time.time()+wait
            while True:
                try: fcntl.flock(h,fcntl.LOCK_EX|fcntl.LOCK_NB); break
                except BlockingIOError:
                    if time.time()>end: raise ValueError("ملفات الذاكرة مشغولة بكاتب آخر على هذا الجهاز. أعد الأمر بعد دقيقة، ولم يضع شيء")
                    time.sleep(.05)
        _inside.n=getattr(_inside,"n",0)+(not alone)
        try: yield
        finally: _inside.n-=not alone
def clean(v,n=200):
    if v is None: return ""
    if not isinstance(v,str): raise ValueError("Expected short text, got "+type(v).__name__)
    # الرسالة الصامتة كلّفت دورتَي تتبّع لحقلٍ لم تسمّه: تذكر الآن الطول والحدّ
    # وأول الحقل، فيُعرف أيّه رُفض من السطر وحده.
    if len(v)>n: raise ValueError(f"Expected short text: {len(v)} > {n} · «{v[:40]}…»")
    # `refresh_token` كان يُطابَق اسماً مجرّداً، فحجب نسخة الاستئناف كلها لأن
    # الذاكرة تذكر **أسماء** المتغيّرات كما طلب المالك («أرسل أسماء المتغيّرات
    # فقط»). الحارس يمنع قيمة لا كلمة، فصار يشترط إسناداً كبقية الأنماط.
    if re.search(r'(?i)(Bearer\s+\S+|private[_ -]?key\s*[:=]|api[_ -]?key\s*[:=]|'
                 r'(?:access|refresh)[_ -]?token\s*[:=]|-----BEGIN|'
                 r'https?://\S+\?\S*(signature|token|auth|key)=)',v):
        raise ValueError("Possible credential in board fields. Remove it.")
    return " ".join(v.split())
def num(v,maxvalue=1e15):
    if v is None: return None
    if type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<=maxvalue: raise ValueError("Expected finite nonnegative amount")
    return v
def day(s):
    return dt.date.fromisoformat(s).isoformat() if s else ""
def iso(s):
    t=dt.datetime.fromisoformat(s.replace("Z","+00:00"))
    if t.tzinfo is None: raise ValueError("Use ISO time including offset")
    return t.astimezone(TZ).isoformat(timespec="seconds")
def account(data):
    if not data: return {}
    result={"at":iso(data["at"]),"source":clean(data.get("source","manual"),30)}
    for key in ("week","session"):
        if data.get(key) is not None:
            result[key]=num(data[key],100)
            result[key+"Reset"]=iso(data[key+"Reset"])
            if result[key+"Reset"]<=result["at"]: raise ValueError("Reset must follow reading")
    return result
def init(project,name=None):
    p=checkpoint(project)
    team.setup(p)
    f=p/"board.json"
    if not f.exists():
        write(f,{"name":name or project,"goal":"","market":"","dialect":"","monthlyBudget":None,
            "next":"","videos":[],"notes":[]})
    return f
def receipt(project,video,filename):
    if not filename: return None
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}\.(mp4|png|jpg|mp3|srt|vtt|txt)",filename):
        raise ValueError("Expected a versioned filename")
    # الإيصالان — العربي والإنجليزي — في مجلد الفيديو الأساسي نفسه، لأن
    # `deliver.py` يُسقط لاحقة `-en` عند تسمية المجلد ليبقى الزوج معاً كما
    # على Drive. فالبحث يسقطها كذلك، وإلا خرجت كل بطاقة إنجليزية بلا رابط.
    folder = video[:-3] if video.endswith("-en") else video
    r=read(state()/project/"receipts"/folder/(filename+".json"),{})
    if not r: return None
    if r.get("video")!=video or r.get("project")!=project or r.get("name")!=filename or r.get("status") not in ("metadata-only","checksum-verified"):
        raise ValueError("Invalid receipt identity or status")
    if not re.fullmatch(r"[-_A-Za-z0-9]{6,200}",r.get("fileId","")) or not re.fullmatch("[0-9a-f]{64}",r.get("sha256Checksum","")):
        raise ValueError("Invalid receipt ID or digest")
    return {"id":r["fileId"],"status":r["status"],"hash":r["sha256Checksum"]}
def summarize(item):
    """Sums only available values. The latest weekly segment is a window delta, never a sum."""
    ss=item.get("segments",[])
    def add(k):
        nums=[num(s[k]) for s in ss if s.get(k) is not None]
        return round(sum(nums),6) if nums else None
    kinds=[add(k) for k in meter.KINDS]
    return {"tokens":sum(v for v in kinds if v is not None) if any(v is not None for v in kinds) else None,
        "usd":add("usd"),"partial":not ss or bool(item.get("open")) or any(s.get(k) is None for s in ss for k in (*meter.KINDS,"usd")),
        "lastDelta":num(ss[-1].get("w"),100) if ss else None}
def sync(project):
    """Import measured sessions once. Merge across fresh cloud VMs by stable segment and expense IDs."""
    if not (meter.STATE/"usage.sqlite3").exists(): return
    init(project)
    f=state()/project/"usage.json"
    data=read(f,{})
    for row in meter.entries(project):
        vid=studio.slug(row["video"])
        rec=data.setdefault(vid,{"parts":{},"expenses":{}})
        for s in row["segments"]:
            key=str(s["start"])+"-"+str(s["end"])
            part={k:s.get(k) for k in (*meter.KINDS,"usd","w")}
            if not any(v is not None for v in part.values()): continue
            part["month"]=dt.datetime.fromtimestamp(s["end"],TZ).strftime("%Y-%m")
            if key in rec["parts"] and rec["parts"][key]!=part: raise ValueError("Meter segment conflict")
            rec["parts"][key]=part
    with meter.db() as c:
        for row in c.execute("SELECT video,ref,vendor,value,unit FROM expenses WHERE project=?",(project,)):
            dest=data.setdefault(studio.slug(row["video"]),{"parts":{},"expenses":{}})["expenses"]
            value={k:row[k] for k in ("vendor","value","unit")}
            if row["ref"] in dest:
                if any(dest[row["ref"]].get(k)!=v for k,v in value.items()): raise ValueError("Expense reference conflict")
            else: dest[row["ref"]]={**value,"month":now().strftime("%Y-%m")}
    write(f,data)
def project_data(pid):
    p=state()/studio.slug(pid)
    b=read(p/"board.json",{})
    usage=read(p/"usage.json",{})
    out={k:clean(b.get(k)) for k in ("name","goal","market","dialect","next")}
    out.update(id=pid,monthlyBudget=num(b.get("monthlyBudget")),videos=[],notes=[])
    out["name"]=out["name"] or pid
    import atelier,board_media
    seen=set()
    videos=list(b.get("videos",[]))
    listed={r["id"] for r in videos}
    extras=set(usage)|set(board_media.receipts(pid))
    if (p/"receipts").is_dir(): extras.update(x.name for x in (p/"receipts").iterdir() if x.is_dir() and x.name!="studio-backup")
    local=studio.project_dir(pid)/"videos"
    if local.is_dir(): extras.update(x.name for x in local.iterdir() if x.is_dir() and x.name!="studio-backup")
    # فيلم بلا سطر في لوحة مشروعه كان يظهر للمالك «متوقف» بمعرّفه اللاتيني ولو كان
    # مسلَّماً: `board_media.dress` يقرأ عنوانه وحاله من ملفاته.
    for vid in sorted(extras-listed):
        videos.append(dict(id=vid,title=vid,stage="idea"))
    away=board_media.archived(pid)
    for row in videos:
        vid=studio.slug(row["id"])
        if vid in away: continue
        if vid in seen or row.get("stage") not in STAGES: raise ValueError("Check video id and stage in "+pid)
        seen.add(vid)
        v={k:clean(row.get(k)) for k in ("title","channel","next","version","filename","owner","note")}
        v.update(id=vid,stage=row["stage"],date=day(row.get("date")),seconds=num(row.get("seconds")),
                 views=num(row.get("views")),retention=num(row.get("retention"),100))
        v["title"]=v["title"] or vid
        v["drive"]=receipt(pid,vid,v["filename"])
        rec=usage.get(vid,{})
        parts=[s for _,s in sorted(rec.get("parts",{}).items())]
        v["meter"]=summarize(dict(segments=parts))
        v["fees"]=[]
        for fee in rec.get("expenses",{}).values():
            if fee["unit"] not in ["USD","KWD","AED","EGP","SAR","credits","characters","seconds"]: raise ValueError("Check unit")
            if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])",fee.get("month","")): raise ValueError("Expense month required")
            if fee.get("value") is None: raise ValueError("Expense amount required")
            v["fees"].append(dict(value=num(fee["value"]),unit=fee["unit"],vendor=clean(fee["vendor"],55),month=fee["month"]))
        out["videos"].append(v)
    for row in b.get("notes",[]):
        if row.get("kind") not in CATEGORIES: raise ValueError("Check note kind")
        url=clean(row.get("url"),600)
        if url: team.validate_url(url)
        if url and not re.fullmatch(r'https://[A-Za-z0-9.-]+(?::443)?(?:/[^\s]*)?',url): raise ValueError("Only verified public HTTPS sources")
        trend=row["kind"]=="trend"
        note=dict(kind=row["kind"],title=clean(row["title"]),text=clean(row.get("text"),1300 if trend else 640),
            date=day(row.get("date")),url=url)
        if trend: note.update(what=clean(row.get("what"),1300),idea=clean(row.get("idea"),1300),
            strength=clean(row.get("strength"),20),until=day(row.get("until")))
        out["notes"].append(note)
    out.update(team.pack(pid,read,clean,day,iso,state))
    out["studio"]=atelier.dashboard(pid)
    board_media.dress(out,listed)
    return out
def cycle_state(at=None):
    """حالة دورات الاستوديو: القفل وآخر دورة وموعد الاستئناف والمشروع التالي.

    أوقف المالك الجدولة ويعمل مع الاستوديو داخل المحادثة، وبقي في الملف قفل دورة لم
    تُغلَق، فعرضته اللوحة أياماً «شغّالة». الدورة شغّالة إن بدأت قبل أقل من ست ساعات
    من وقت التقرير، وما فوقها يُنقل إلى `stale` بنصّه ولا يُعرض عملاً جارياً."""
    f=meter.STATE/"studio"/"cycle.json"
    if not f.is_file(): return None
    c=read(f,{})
    if c.get("version") not in (1,2): raise ValueError("Unknown cycle state")
    keep=lambda r,ks:{k:r[k] for k in ks.split() if k in r} if r else None
    locks=sorted([{**x["lock"],"worker":n} for n,x in (c.get("at") or {}).items() if x.get("lock")],key=lambda x:x["since"],reverse=True) if c["version"]==2 else [c["lock"]] if c.get("lock") else []      # في الشغل المشترك (together.py) لكل عامل قفله
    if c["version"]==2: c["resumeAt"]=min((x["resumeAt"] for x in c.get("at",{}).values() if x.get("resumeAt")),default=None)
    out=dict(stopped=bool(c.get("stopped")),cycles=num(c.get("cycles")) or 0,
        running=keep(locks[0] if locks else None,"task project since plannedAt driftSec trigger worker"),
        last=keep(c.get("lastCycle"),"id project startedAt plannedAt driftSec trigger endedAt status result"),
        resumeAt=clean(c.get("resumeAt"),40),
        nextChoice=keep(c.get("nextChoice"),"project reason chosenBy at"),
        queue=[{k:x[k] for k in ("id","project","task","priority","status")}
               for x in c.get("queue",[]) if x.get("status")!="done"][:12],stale=None)
    at=at or now()
    def ago(s):
        try: return at-dt.datetime.fromisoformat(iso(s))
        except (ValueError,AttributeError): return None
    fresh=lambda x:(lambda s:s is not None and dt.timedelta(0)<=s<dt.timedelta(hours=6))(ago((x or {}).get("since")))
    live=fresh(out["running"]); out["also"]=[keep(x,"task project since worker") for x in locks[1:] if fresh(x)]; alive={x["task"] for x in locks if fresh(x)}
    if out["running"] and not live:
        out["stale"]={**out["running"],"nextChoice":out["nextChoice"]}
        out.update(running=None,nextChoice=None)
    for x in out["queue"]:
        if x["status"]=="running" and x["id"] not in alive: x["status"]="blocked"
    due=ago(out["resumeAt"])
    out["mode"]="cycles" if not out["stopped"] and (live or due is not None and due<dt.timedelta(0)) else "conversation"
    return out
def collect(seconds=9):
    """كل ما في التقرير. الصور المصغّرة تُصنع مرة وتُحفظ، و`seconds` حدّ ما يُصنع منها في هذا البناء."""
    import board_media
    d=state()
    d.mkdir(exist_ok=True)
    ids=[p.name for p in sorted(d.iterdir()) if p.is_dir() and p.name not in ["studio-test","studio-overview","studio-demo"] and
         any((p/f).exists() for f in ("MEMORY.md","board.json","receipts","usage.json"))]
    for pid in ids:
        if (meter.STATE/"usage.sqlite3").exists(): sync(pid)
    at=now()
    data={"schema":2,"demo":False,"at":at.isoformat(),"account":account(read(d/"account.json",{})),
          "cycle":cycle_state(at),"projects":[project_data(p) for p in ids]}
    import board_hub
    data["hub"]=board_hub.hub(ids)
    for p in data["projects"]: p["hub"]=board_hub.project(p["id"])
    left=board_media.finish(data,seconds)
    if left: print(f"بقي {left} بلا لقطة لضيق الوقت. أكملها: python3 board_media.py")
    return data
def summary(data):
    def esc(v):
        return re.sub(r'([|<>*_\[\]()#`])',r'\\\1',str(v)).replace("\n"," ")
    lines=["# استوديو المحتوى · V2","",f"آخر تحديث بتوقيت الكويت {data['at'][:16].replace('T',' ')}",""]
    a=data["account"]
    def consumption():
        return ["آخر قراءة للحساب بتاريخ "+a["at"][:16]+" | الأسبوع "+(str(a["week"])+"%" if "week" in a else "غير متاح")+" | خمس ساعات "+(str(a["session"])+"%" if "session" in a else "غير متاح"),""]
    if not data["projects"]: lines+=["لا توجد مشاريع مسجّلة بعد.",""]
    for p in data["projects"]:
        lines.extend([f'## {esc(p["name"])}',"","[سجل الفريق والحسابات والمنافسين](../studio-state/"+p["id"]+"/REPORT.md)","",esc(p["goal"]),"","**التالي**  "+esc(p["next"] or "لم يحدّد بعد"),""])
        lines+=["الحسابات المؤكّدة "+str(sum(a["status"]=="verified" for a in p["accounts"]))+" · المنافسون "+("، ".join(esc(r["name"]) for r in p["competitors"]) or "لم يحدّدوا بعد"),""]
        for e in p["events"][:3]:
            lines+=["- "+e["at"][:10]+" · "+team.ROLES[e["role"]]+" · "+esc(e["title"])+" · "+esc((e["result"] or e["next"] or e["status"])[:150])]
        lines+=["","| الفيديو | الحالة | الموعد | المسؤول | المطلوب | النسخة |","|---|---|---|---|---|---|"]
        for v in p["videos"]:
            link="[Drive](https://drive.google.com/file/d/"+v["drive"]["id"]+"/view)" if v["drive"] else "—"
            lines.append(f'| {esc(v["title"])} | {STAGES[v["stage"]]} | {v["date"] or "—"} | {esc(v["owner"] or "—")} | {esc(v["next"] or "—")} | {link} |')
        lines.append("")
        for v in p["videos"]:
            if v["stage"] in ("review","hold","revise"):
                lines.append(f'- {esc(v["title"])} · {esc(v["next"] or STAGES[v["stage"]])}')
        lines.append("")
    lines+=["الأرقام تخص الفترات المقاسة وقد تكون جزئية. تقدير Claude لا يشمل رسوم المزوّدين. لا توجد موافقة ضمنية على النشر.",""]
    if a: lines.extend(consumption())
    return "\n".join(lines)
def html(data):
    raw=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(",",":"))
    raw=raw.replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    t=(meter.ROOT/"google-app"/"Dashboard.html").read_text(encoding="utf-8")
    if t.count("__STUDIO_V2__")!=1: raise ValueError("Invalid template")
    return t.replace("__STUDIO_V2__",raw)
def project_home(p,marker):
    import html
    def esc(text):
        return re.sub(r"([\\\[\]|*`_#])",r"\\\1",html.escape(str(text)))
    parts=[
        marker,"","# "+esc(p["name"]),"",
        "[تقرير المشروع الكامل](REPORT.md) · [الذاكرة](MEMORY.md) · [كل المشاريع](../../.studio-local/OVERVIEW.md)","",
        esc(p["goal"]),"","**الخطوة التالية**  "+esc(p["next"] or "تحتاج إلى تحديد"),"",
        "## الحسابات والمنافسون","",
        "الحسابات المؤكدة · "+("، ".join(esc(x["platform"]) for x in p["accounts"] if x["status"]=="verified") or "لم يتم تأكيد أي حساب بعد"),"",
        "المنافسون · "+("، ".join(esc(x["name"]) for x in p["competitors"]) or "لا يوجد رصد مسجل بعد"),"",
        "## آخر أعمال الفريق",""
    ]
    for e in p["events"][:8]:
        parts.append("- "+e["at"][:10]+" · "+team.ROLES[e["role"]]+" · ["+esc(e["title"])+"](work/"+e["id"]+".json)")
    if not p["events"]:parts.append("لا توجد سجلات بعد.")
    return "\n".join(parts)+"\n"

def build():
    data=collect()
    report=summary(data)
    write(meter.STATE/"OVERVIEW.md",report)
    for p in data["projects"]:
        folder=state()/p["id"]
        import atelier
        write(folder/"REPORT.md",team.report(p)+atelier.report(p))
        landing=folder/"README.md"
        marker="<!-- studio-v2-auto -->"
        if not landing.exists() or (not landing.is_symlink() and landing.read_text(encoding="utf8").startswith(marker)):
            write(landing,project_home(p,marker))
        # The dashboard shows the current state of each task. REPORT.md retains every event.
        old={e.get("supersedes") for e in p["events"]}
        p["events"]=[e for e in p["events"] if e["id"] not in old]
    base=studio.new("studio-overview","dashboard")/"export"
    digest=hashlib.sha256(json.dumps(data,ensure_ascii=False).encode()).hexdigest()[:8]
    name="studio-"+data["at"][:10].replace("-","")+"-"+digest
    # بلا مسافات تنسيق: كانت ثلث حجم التقرير، والعارض يرفض ما فوق خمسة ملايين بايت
    raw=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(",",":"))+"\n"
    page=html(data)
    for target in (base/name,meter.STATE/"dashboard"):
        write(target.with_suffix(".html"),page)
        write(target.with_suffix(".json"),raw)
    print(report)
    print("PRIVATE HTML / JSON:",base/name)
    return data
def main():
    ap=argparse.ArgumentParser(description="V2 mobile dashboard")
    sub=ap.add_subparsers(dest="cmd",required=True)
    p=sub.add_parser("init")
    p.add_argument("project",type=studio.slug)
    p.add_argument("--name")
    sub.add_parser("build")
    p=sub.add_parser("account")
    p.add_argument("--at",required=True)
    for k in ("week","session"):
        p.add_argument("--"+k,type=float)
        p.add_argument("--"+k+"-reset")
    a=ap.parse_args()
    if a.cmd=="build":build()
    elif a.cmd=="init":
        studio.initialize(a.project)
        print(init(a.project,clean(a.name)))
    else:
        if a.week is None and a.session is None: raise ValueError("At least one reading is required.")
        d=account(dict(at=a.at,week=a.week,weekReset=a.week_reset,session=a.session,sessionReset=a.session_reset,source="manual"))
        write(state()/"account.json",d)
        print("Snapshot saved. Run board.py build")
if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    try:main()
    except (KeyError,TypeError,ValueError,AttributeError,OSError,argparse.ArgumentTypeError) as ex:
        sys.exit("Check V2 inputs: "+str(ex))
