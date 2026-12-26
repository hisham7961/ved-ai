"""Read and validate the public business inputs and write-once activity records for V2."""
import re, json, argparse, datetime as dt
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl
from tools import meter
import studio
PLATFORMS=["Instagram","TikTok","Facebook","Snapchat","YouTube","X","LinkedIn"]
ROLES={"director":"مدير التسويق","social":"محلل التواصل","research":"باحث السوق","rivals":"محلل المنافسين",
       "trends":"راصد الترندات","writer":"كاتب المحتوى","script":"محرّر السكربت","producer":"مدير الإنتاج","editor":"المونتير","reviewer":"مراجع الجودة","analyst":"محلل الأداء","designer":"المصمم","publish":"مسؤول النشر","voice":"مدرّب الأداء الصوتي"}
def validate_url(s):
    if not s:return ""
    u=urlsplit(s)
    if (u.scheme!="https" or not re.fullmatch("[a-zA-Z0-9.-]+",u.hostname or "") or "@" in u.netloc or u.username or u.password or u.port not in (None,443)
        or re.search(r"[\s\\<>]",s) or any(re.search(r"token|secret|signature|password|auth|session|^key$|^sig$|credential|code$",k,re.I) for k,v in parse_qsl(u.query,keep_blank_values=True)+parse_qsl(u.fragment,keep_blank_values=True))):
        raise ValueError("Use a clean, public HTTPS source")
    return s
# رقم هاتف لا يدخل السجل ولا اللوحة: يبقى آخر ثلاثة أرقام منه، فيُعرف أيّ خط هو. والروابط لا تُمسّ
PHONE=re.compile(r"(?<![A-Za-z0-9_/=.+-])(?:\+|00)\d(?:[ -]?\d){7,13}(?!\d)")
def mask(s):return PHONE.sub(lambda m:"+…"+re.sub(r"\D","",m[0])[-3:],s)
def pack(project,read,clean,day,iso,state,entry=None):
    root=state()/studio.slug(project)
    def txt(x,n=250):return mask(clean(x,n))
    def link(s):return validate_url(clean(s,640))
    def src(r):
        return {"title":txt(r.get("title")),"url":link(r.get("url")),"date":day(r.get("date")),
                "observed":txt(r.get("observed"),400)}
    def profile(r):
        status=r.get("status","unknown")
        if status not in ("unknown","none","pending","verified","restricted"): raise ValueError("Invalid channel status")
        u=link(r.get("url"))
        if status=="verified" and not (u and day(r.get("checked"))): raise ValueError("Verified account URL required")
        return dict(platform=txt(r["platform"],40),handle=txt(r.get("handle"),90),url=u,status=status,
           checked=day(r.get("checked")),audience=txt(r.get("audience")),tone=txt(r.get("tone")),topics=txt(r.get("topics"),460),
           strength=txt(r.get("strength"),460),gap=txt(r.get("gap"),460),next=txt(r.get("next"),460),
           samples=[src(x) for x in r.get("samples",[])])
    data=read(root/"channels.json",{})
    channels=[profile(o) for o in data.get("accounts",[])]
    rivals=[]
    ids=set()
    for r in data.get("competitors",[]):
        rid=studio.slug(r["id"])
        if rid in ids:raise ValueError("Duplicate competitor")
        ids.add(rid)
        agent=r.get("role","rivals")
        if agent not in ROLES:raise ValueError("Competitor owner role")
        rivals.append({"id":rid,"name":txt(r["name"]),"type":txt(r.get("type")),"role":agent,"market":txt(r.get("market")),
                       "goal":txt(r.get("goal")),"url":link(r.get("url")),"strength":txt(r.get("strength"),460),
                       "gap":txt(r.get("gap"),460),"next":txt(r.get("next"),460),"review":day(r.get("review")),
                       "channels":[src(x) for x in r.get("channels",[])]})
    def event(r):
        eid=studio.slug(r["id"])
        status=r["status"]
        if status not in ("planned","working","done","blocked","review"): raise ValueError("Invalid run status")
        if r["role"] not in ROLES or r["mode"] not in ("role","agent","human","job"): raise ValueError("Role or mode")
        if not set(r.get("rivals",[])).issubset(ids):raise ValueError("Unknown rival in event")
        if not txt(r["title"]):raise ValueError("Empty event title")
        if r.get("research") is not None and not isinstance(r["research"],bool):raise ValueError("Expected true or false for research")
        if status=="done" and not (txt(r.get("action")) and txt(r.get("result"),1150)):raise ValueError("Need actual work and result")
        if r["mode"] in ("agent","job") and not txt(r.get("executor")):raise ValueError("Identify actual task or agent")
        sources=[src(x) for x in r.get("sources",[])]
        if r.get("research") and status=="done" and not any(x["url"] and x["date"] and x["observed"] for x in sources):
            raise ValueError("Completed live search requires source links")
        if r.get("research") and status=="done" and not any(txt(q) for q in r.get("queries",[])):raise ValueError("Search log missing")
        return dict(id=eid,supersedes=studio.slug(r["supersedes"]) if r.get("supersedes") else "",at=iso(r["at"]),role=r["role"],mode=r["mode"],status=status,title=txt(r["title"]),
            executor=txt(r.get("executor")),question=txt(r.get("question"),500),action=txt(r.get("action")),
            queries=[txt(x) for x in r.get("queries",[])],result=txt(r.get("result"),1150),
            decision=txt(r.get("decision"),600),next=txt(r.get("next"),500),limit=txt(r.get("limit"),500),
            rivals=r.get("rivals",[]),sources=sources,video=studio.slug(r["video"]) if r.get("video") else "",
            research=bool(r.get("research")),channel=txt(r.get("channel")),owner=txt(r.get("owner")))
    if entry is not None: return event(entry)
    logs=[]
    for p in (root/"work").glob("*.json"):
        e=event(read(p,{}))
        if p.stem!=e["id"]: raise ValueError("Event id should match filename")
        logs.append(e)
    index={e["id"]:e for e in logs}
    seen=set()
    for e in logs:
        sid=e["supersedes"]
        if sid:
            if sid in seen or sid not in index or e["at"]<=index[sid]["at"]: raise ValueError("Invalid previous event")
            seen.add(sid)
    return dict(accounts=channels,competitors=rivals,events=sorted(logs,key=lambda x:x["at"],reverse=True),
                website=link(data.get("website")),store=link(data.get("store")),ios=link(data.get("ios")))
def setup(p):
    studio.create(p/"channels.json",dict(website="",store="",ios="",accounts=[{"platform":k,"status":"unknown","url":""} for k in PLATFORMS],competitors=[]))
def record(project,source):
    import board
    f=Path(source)
    if not f.resolve().is_relative_to(meter.STATE.resolve()):raise ValueError("Keep inputs in .studio-local")
    board.init(project)
    e=pack(project,board.read,board.clean,board.day,board.iso,board.state,entry=board.read(f,{}))
    folder=board.state()/project/"work"
    folder.mkdir(exist_ok=True)
    if e["supersedes"]:
        events=pack(project,board.read,board.clean,board.day,board.iso,board.state)["events"]
        prior=next((v for v in events if v["id"]==e["supersedes"]),None)
        if not prior or e["at"]<=prior["at"] or any(v["supersedes"]==prior["id"] for v in events):
            raise ValueError("Use the last existing record and a later time")
    target=folder/(e["id"]+".json")
    if target.resolve()!=target.absolute(): raise ValueError("Invalid event path")
    with target.open("x",encoding="utf-8") as out: json.dump(e,out,ensure_ascii=False,indent=2)
    return target
def report(p):
    from board import STAGES
    def esc(v):
        import html
        return re.sub(r"([\\\[\]|*`_#])",r"\\\1",html.escape(str(v)))
    def ref(url,label="الرابط"):
        if not url:return ""
        return " · ["+label+"]("+url.replace(")","%29").replace("(","%28").replace("[","%5B").replace("]","%5D")+")"
    def details(record,fields):
        for k,label in fields:
            if record.get(k): lines.extend(["","**"+label+"**  "+esc(record[k])])
    def sources(items):
        for r in items:
            lines.extend(["","- "+esc(r["title"] or "مرجع")+ref(r["url"])+" · "+esc(r["date"] or "بلا تاريخ")+"  "+esc(r["observed"])])
    lines=["# "+esc(p["name"]), "", "[جميع المشاريع](../../.studio-local/OVERVIEW.md) · [ذاكرة المشروع](MEMORY.md)"+
           ref(p["website"],"الموقع")+ref(p["store"],"المتجر")+ref(p["ios"],"App Store"),""]
    details(p,[("market","السوق"),("goal","الهدف"),("dialect","اللهجة"),("next","الخطوة التالية")])
    lines.extend(["","## قيد المراجعة أو التعطّل",""])
    pending=[esc(v["title"])+" · "+esc(v["next"] or STAGES[v["stage"]]) for v in p["videos"] if v["stage"] in ("hold","review","revise")]
    historical={e.get("supersedes") for e in p["events"]}
    pending += [esc(e["title"])+" · "+esc(e["next"] or e["limit"]) for e in p["events"] if e["id"] not in historical and e["status"] in ("review","blocked") and not e["video"]]
    for title in (pending or ["لا توجد طلبات مسجّلة."]): lines.append("- "+title)
    lines.extend(["","## الحسابات الرسمية",""])
    st=dict(unknown="بانتظار رابط",none="لا يوجد",pending="قيد التحقق",verified="موثّق للمشروع",restricted="وصول محدود")
    for x in p["accounts"]:
        lines.extend(["","### "+esc(x["platform"])+" · "+st[x["status"]],"",esc(x["handle"])+ref(x["url"])])
        details(x,[("checked","تاريخ الفحص"),("audience","الجمهور"),("tone","النبرة"),("topics","المحتوى والعينة"),("strength","ما ينجح"),("gap","فرصة"),("next","التالي")])
        sources(x["samples"])
    lines.extend(["","## المنافسون",""])
    rivals={x["id"]:x["name"] for x in p["competitors"]}
    for x in p["competitors"]:
        lines.extend(["","### "+esc(x["name"]),"",ROLES[x["role"]]+ref(x["url"])])
        details(x,[("market","السوق"),("type","المنافسة"),("goal","سبب المتابعة"),("strength","نقطة القوة"),("gap","حدود المقارنة"),("next","التجربة"),("review","المراجعة المقترحة")])
        sources(x["channels"])
        for e in p["events"]:
            if x["id"] in e["rivals"]:
                lines.extend(["","- "+esc(e["at"][:10])+" · "+esc(e["title"])+" · [السجل](work/"+e["id"]+".json)"])
    if not rivals:lines.append("لا يوجد منافسون مسجّلون بعد.")
    lines.extend(["","## الفيديوهات",""])
    for v in p["videos"]:
        lines+=["","### "+esc(v["title"]),""," · ".join(esc(t) for t in (v["id"],STAGES[v["stage"]],v["version"],v["channel"],v["owner"],v["date"]) if t)]
        details(v,[("next","المطلوب"),("note","الملاحظة")])
        if v["drive"]: lines+=["",esc(v["drive"]["status"])+ref("https://drive.google.com/file/d/"+v["drive"]["id"]+"/view","نسخة Drive")]
    lines.extend(["","## الخطط والدروس والأصول",""])
    for n in p["notes"]:lines+=["- "+esc(n["date"])+" · **"+esc(n["title"])+"**  "+esc(n["text"])+ref(n["url"])]
    lines+=["","## سجل الفريق",""]
    modes={"role":"دور في الحوار","human":"عضو فريق","job":"مهمة مجدولة","agent":"وكيل مستقل"}
    states={"planned":"مخطط","blocked":"متعثر","done":"مكتمل","working":"قيد العمل","review":"للمراجعة"}
    for x in p["events"]:
        lines += ["",f'### {x["at"][:16].replace("T"," ")} · {ROLES[x["role"]]} · {esc(x["title"])}',"",
            " · ".join([states[x["status"]],modes[x["mode"]],"[الملف](work/"+x["id"]+".json)"])]
        if x.get("supersedes"):lines+=["","[السجل السابق](work/"+x["supersedes"]+".json)"]
        details(x,[("executor","المنفذ"),("channel","القناة"),("video","الفيديو"),("question","سؤال البحث"),("action","ما تم"),("result","النتيجة"),("limit","حدود الدليل"),("decision","القرار"),("owner","مسؤول المتابعة"),("next","التالي")])
        if x["queries"]:lines+=["","عبارات البحث · "+"، ".join(esc(a) for a in x["queries"])]
        if x["rivals"]:lines+=["","المنافسون · "+"، ".join(esc(rivals[k]) for k in x["rivals"])]
        sources(x["sources"])
    return "\n".join(lines)+"\n"

if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    import board
    ap=argparse.ArgumentParser()
    ap.add_argument("project",type=studio.slug)
    ap.add_argument("--record",type=Path)
    a=ap.parse_args()
    if a.record:
        try: print(record(a.project,a.record))
        except (ValueError,OSError) as e: raise SystemExit(f'توقف: {e}')
    else:
        board.init(a.project)
        d=board.project_data(a.project)
        print("Accounts requiring a response:",[x["platform"] for x in d["accounts"] if x["status"]=="unknown"])
        print("Competitors:",len(d["competitors"]),"Events:",len(d["events"]))
