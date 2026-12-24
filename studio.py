"""Run from the extracted folder. No pip dependencies for project records and meter."""
import argparse, json, os, re, shutil, sys
from pathlib import Path
from tools import meter

def slug(s):
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,59}",s) or re.fullmatch(r"con|prn|aux|nul|com[1-9]|lpt[1-9]",s):
        raise argparse.ArgumentTypeError("Use a short project/video id, e.g. demo-01")
    return s

def create(file, data):
    try:
        with file.open("x",encoding="utf-8") as f:
            f.write((data if isinstance(data,str) else json.dumps(data,indent=2,ensure_ascii=False))+"\n")
    except FileExistsError: pass

def project_dir(name):
    return meter.STATE/"projects"/slug(name)

def initialize(name):
    p=project_dir(name)
    (p/"research").mkdir(parents=True,exist_ok=True)
    (p/"videos").mkdir(exist_ok=True)
    create(p/"brand.json",dict(id=name,name=None,urls={},package=None,version=None,storeStatus="unknown",markets=[],
      audience=None,goal=None,channels=[],timezone=None,tone=None,dialect=None,voice=None,pronunciation={},
      logo=None,colors=[],fonts=[],cta=None,avoid=[],demoAccess="unconfigured",competitors=[],narrationProvider="ElevenLabs",additionalSpendUSD=0,externalBudgetUSD=0,publishing="draft-only"))
    create(p/"decisions.md","# سجل القرارات\n\n| التاريخ | النطاق | القرار ومصدره | ما تغيّر |\n|---|---|---|---|")
    create(p/"features.json",[])
    create(p/"NEXT.md","# نقطة الاستئناف\n\n- المرحلة الحالية\n- ما تم التحقق منه\n- آخر نسخة ومسارها\n- السؤال المفتوح\n- الخطوة التالية")
    return p

def new(name,v):
    p=initialize(name)/"videos"/slug(v)
    p.mkdir(exist_ok=True)
    for d in ("raw","clean","edit","export"): (p/d).mkdir(exist_ok=True)
    create(p/"brief.md","# "+v+"\n\n## الجمهور والهدف\n\n## السؤال ودليل الطلب\n\n## الادعاء وحدوده\n\n## النص والنطق\n\n## اللقطات\n\n| الزمن | الصوت | الدليل | نص الشاشة | الحركة |\n|---|---|---|---|---|\n\n## الدعوة والوصف\n\n## فحص النسخة")
    create(p/"shots.json",[])
    create(p/"review.json",dict(project=name,video=v,version=None,mp4=None,sha256=None,caption=None,cover=None,channels=[],
        scheduledAt=None,timezone=None,privacyChecked=False,rightsChecked=False,qa=[],status="draft",authorization=None,receipts=[]))
    create(p/"metrics.json",[])
    return p

def make_report(path,project,items,example=False):
    data=json.dumps(dict(project=project,items=items,demo=example),ensure_ascii=False,allow_nan=False)
    data=data.replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    template=(meter.ROOT/"tools"/"dashboard.html").read_text(encoding="utf-8")
    temp=path.with_suffix(".tmp")
    temp.write_text(template.replace("__STUDIO_DATA__",data),encoding="utf-8")
    temp.replace(path)
    return path

def doctor():
    import importlib.util
    print(f"Python {sys.version.split()[0]} / {sys.platform}")
    for name in "claude node npm ffmpeg ffprobe adb maestro scrcpy".split():
        print(name,"OK" if shutil.which(name) else "not on PATH")
    print("ElevenLabs key configured:",bool(os.getenv("ELEVENLABS_API_KEY")))
    for name in ("playwright",):
        print(name,"available" if importlib.util.find_spec(name) else "optional, absent")
    print("Meter:", "requested" if os.getenv("CS_METER")=="yes" else "off")
    print("No installs, login, paid actions or publishing performed.")

def main():
    if len(sys.argv)==3 and sys.argv[1]=="_line":
        try: print(meter.status(json.load(sys.stdin),meter.run_id(sys.argv[2])))
        except Exception: print("Studio | readings unavailable")
        return
    ap=argparse.ArgumentParser(description="Arabic Content Studio • local workflow")
    subs=ap.add_subparsers(dest="cmd",required=True)
    subs.add_parser("doctor")
    chat=subs.add_parser("chat")
    chat.add_argument("--meter",action="store_true",help="Enable 127.0.0.1 OTLP metrics receiver for this session")
    chat.add_argument("--resume",action="store_true")
    for command in ("init","new","begin","end","expense","report","status"):
        sub=subs.add_parser(command)
        sub.add_argument("project",type=slug)
        if command not in ("init","report","status"): sub.add_argument("video",type=slug)
        if command=="expense":
            sub.add_argument("ref",type=slug,help="unique non-secret local expense label")
            sub.add_argument("vendor",type=slug)
            sub.add_argument("value",type=float)
            sub.add_argument("unit",choices=["USD","KWD","SAR","EGP","AED","credits","characters","seconds"])
    a=ap.parse_args()
    if a.cmd=="doctor": return doctor()
    if a.cmd=="chat": return meter.launch(a.resume,a.meter)
    if a.cmd=="init": return print(initialize(a.project))
    if a.cmd=="new": return print(new(a.project,a.video))
    p=project_dir(a.project)
    if not p.is_dir(): raise ValueError("Initialize this project first.")
    if a.cmd=="status": return print((p/"NEXT.md").read_text(encoding="utf-8"))
    if a.cmd=="report":
        items=meter.entries(a.project)
        for video in sorted((p/"videos").iterdir(),key=lambda x:x.name,reverse=True):
            if video.is_dir() and not any(i["video"]==video.name for i in items):
                items.append(dict(video=video.name,segments=[],expenses=[]))
        print(make_report(p/"report.html",a.project,items))
        print(json.dumps(items,ensure_ascii=False))
        return
    if not (p/"videos"/a.video).is_dir(): raise ValueError("Create this video with new first.")
    if a.cmd in ("begin","end"):
        print(meter.mark(a.project,a.video,a.cmd=="begin"))
    elif a.cmd=="expense":
        if meter.valid(a.value) is None: raise ValueError("Invalid expense")
        with meter.db() as c:
            if not c.execute("INSERT OR IGNORE INTO expenses VALUES(?,?,?,?,?,?)",
                (a.project,a.video,a.ref,a.vendor,a.value,a.unit)).rowcount:
                raise ValueError("Expense reference already exists. Nothing added.")
        print("Saved.")
if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    if hasattr(sys.stdout,"reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    try: sys.exit(main())
    except (ValueError,OSError,meter.sqlite3.Error) as ex: sys.exit(str(ex))
