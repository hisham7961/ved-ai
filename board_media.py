"""ما تحتاجه لوحة الاستوديو لتُرى لا لتُقرأ فقط.

شعار كل مشروع ولونه، وعنوان كل فيلم ولقطته وغلافه، والصور المسلَّمة بصفحاتها، ونصوص
النشر، وما ينتظر المالك فعلاً. كل سطر من ملف حقيقي: إيصال تسليم أو نصّ الفيلم أو سجلّ
الفريق، وما لا ملف له يُترك فارغاً ولا يُخمَّن. لا شبكة، ولا كتابة خارج `.studio-local/thumbs`.

    python3 board_media.py --seconds 30     يجهّز اللقطات الناقصة دفعةً بعد دفعة
"""
import argparse, base64, datetime as dt, gzip, hashlib, io, json, os, pathlib, re, subprocess, sys, time, zlib
import board, studio
from tools import meter
try: from PIL import Image, ImageChops, ImageFilter, ImageOps
except ImportError: Image=None   # بلا مكتبة الصور يخرج التقرير بما في المخزن، ولا يتوقف

# العنوان مكتمل عند هذه الثانية، ومعظم الأفلام تبدّل مشهدها بعدها
MOMENT=1.5
# إطار لا يبلغ رسمه هذه الحصّة من مساحته يُقرَّب إلى رسمه. و`CUT` رقم هذه القاعدة في اسم اللقطة المحفوظة: يتغيّر فتُعاد كلها
SPARSE,CUT=.2,".2"
# كتبت `deliver.py` هذا الوقت نفسه على كل رفع حتى 2026-12-21، فهو في الإيصال ثابت لا وقت تسليم
STUCK="2026-12-19T17:00:00+03:00"
# حدّ كل صورة وهي نصّ داخل التقرير
FILM,PICTURE,PAGE,LOGO=5120,6144,2048,6144
# سعة العارض المركّب عند المالك من سجلّه، وتحتها هامش. تكبر وحدها حين يركّب النسخة الجديدة ونسجّل ذلك.
SEAT=pathlib.Path(__file__).resolve().parent/"google-app"/"deployed.json"   # بجانب الكود لا بجانب الحالة: الاختبار ينقل الحالة وحدها
seat=json.loads(SEAT.read_text(encoding="utf-8")) if SEAT.is_file() else {}
REPORT=int(seat.get("limit",5_000_000)*.96)
# العارض الذي يأخذ شكله من المجلد يفكّ التقرير المضغوط، فالحدّ على المضغوط. وقبله على التقرير كما هو
PACKED=bool(seat.get("drive"))
# وحين يضيق التقرير يخفّ وزن الأقدم إلى نحو نصفه قبل أن تُترك لقطة: الحدّ، ثم العرض وأقلّ جودة له
LIGHT=dict(page=(1100,((104,25),(92,12),(84,4),(72,1))),film=(2700,((140,40),(130,25),(120,12),(110,4))),picture=(2900,((150,40),(140,25),(125,12),(110,4))))
KINDS={"explainer":"شرح","poster":"ملصق","story":"ستوري","carousel":"صور متتابعة","cover":"غلاف فيديو"}
PLATFORMS=dict(Instagram="إنستغرام",TikTok="تيك توك",Facebook="فيسبوك",Snapchat="سناب شات",YouTube="يوتيوب",X="إكس",LinkedIn="لينكدإن")
# الخطوة التالية من موضع الفيلم نفسه، لأفلام لم يُكتب لها سطر في لوحة مشروعها بعد
NEXT={"script":"تسجيل الصوت","voice":"تركيب المشاهد على الصوت","rendered":"المشاهدة والفحص ثم التسليم"}
STAGE={"script":"script","voice":"edit","rendered":"edit"}
HEX=re.compile(r"#[0-9A-Fa-f]{6}")
WORKSHOP=r"#[0-9A-Fa-f]{6}|\blibrary/|\.studio-local|studio-state|\.json|جواب المالك|^- (?:\*\*)?(?:النطاقات|اللون|الحسابات|نصّ المالك)"
# نهيٌ عن قول شيء أو عرضه. يُطابَق بعد إسقاط الحركات، فـ«لا يُقال» و«لا يقال» سواء
BAN=re.compile(r"(?<!\w)[وف]?لا [يتن](?:ذكر|قال|قول|صور|ستعمل|عرض|قتبس|عد(?!\w)|سوق|سمي|سمى|كرر|وضع|نسب|بيع|رسم|كتب|نشر)")
NOTHING=re.compile(r"(?<!\w)[وف]?لا (?:سعر|أسعار|وعد|رقم|كلمات|أدوية|عدد)(?!\w)")
# سطر بين المميزات يصف حدّاً أو شرطاً، لا ميزة تُقال
LIMIT=re.compile("حد:|حدود|قراءة فقط|[يت]حتاج|الشروط|الموقع نفسه")
SHOPS=dict(play=("Google Play","play.google.com"),apple=("App Store","apps.apple.com"))
DRIVE=re.compile(r"[-_A-Za-z0-9]{6,200}")
ARABIC=re.compile("[\u0621-\u064a]")
# «بقرار المالك» قرارٌ صدر، و«قرار المالك» و«يؤكد المالك» سؤالٌ ينتظره
ASKED=re.compile("(?<!ب)قرار المالك|يؤكّ?د المالك|ينتظر[^.]*المالك")
EASTERN=str.maketrans("0123456789","٠١٢٣٤٥٦٧٨٩")

def soft(v,n=200):
    """نصّ للعرض: يُقصّ عند آخر جملة ثم آخر كلمة بدل أن يوقف التقرير كله، ويُحجب ما يشبه سرّاً."""
    if not isinstance(v,str): return ""
    try: t=board.clean(v,10**6).replace("لينوميا","لنوميا")   # تصحيح المالك لاسم العلامة
    except ValueError: return ""
    if len(t)<=n: return t
    ends=[m.end() for m in re.finditer(r"[؟.!؛](?=\s)",t[:n])]
    if ends and ends[-1]>=n*.4: return t[:ends[-1]]
    return t[:n-1].rsplit(" ",1)[0].rstrip(" ،,·:—-(«")+"…"
def shown(text,ident):
    """النصّ كما يظهر على الشاشة، بقاعدة `remotion_build.shown` نفسها: بلا حركات الصوت وبإملاء العلامة."""
    if not isinstance(text,str): return ""
    text=re.sub("[\u064C-\u0650\u0652]","",text)
    spell=ident.get("spell") or {}
    if spell: text=re.sub(r"[^\s،؟.,?!«»]+",lambda m:spell.get(m[0],m[0]),text)
    for said,written in (ident.get("show") or {}).items(): text=text.replace(said,written)
    return text
def clock(stamp):
    return dt.datetime.fromtimestamp(stamp,board.TZ).isoformat(timespec="seconds")
def changed(f):
    """وقت آخر تغيير، وصفر لملف حذفه المونتاج بين الفهرسة والقراءة."""
    try: return f.stat().st_mtime
    except OSError: return 0
def parts(vid):
    """أصل الفيلم ولغته ونسخته من معرّفه: `x-v2` نسخة ثانية من `x`، و`x-en` توأمه الإنجليزي."""
    n=re.search(r"-v(\d+)(?=-en$|$)",vid)
    base=re.sub(r"-en(?=-v\d+$|$)|-v\d+(?=-en$|$)","",vid)
    return base,"en" if re.search(r"-en(?=-v\d+$|$)",vid) else "ar",int(n[1]) if n else 1
def edition(name):
    """رقم النسخة من اسم ملف Drive، وصفر إن لم يحمل الاسم رقماً."""
    n=re.search(r"-v(\d+)\.[a-z0-9]+$",name or "")
    return int(n[1]) if n else 0
def stored(path,default):
    """ملف حالة للعرض: التالف منه لا يوقف التقرير."""
    try: d=board.read(path,default)
    except (ValueError,OSError): return default
    return d if isinstance(d,type(default)) else default
def identity(pid):
    return stored(board.state()/pid/"family.json",{})
def home(pid,vid):
    return studio.project_dir(pid)/"videos"/vid

# ---- الأفلام -------------------------------------------------------------
def receipts(pid):
    """إيصالات أفلام المشروع، الأقدم فالأحدث لكل فيلم. الإيصال الناقص يُترك هنا ولا يوقف التقرير."""
    out={}
    for f in sorted((board.state()/pid/"receipts").glob("*/*.mp4.json")):
        try:
            r=board.read(f,{})
            vid=studio.slug(r["video"])
            link=board.receipt(pid,vid,r["name"])
            at=r.get("verifiedAt") or r.get("checkedAt")
            real=at!=STUCK
            row=dict(drive=link,name=r["name"],at=(board.iso(at) if at else None) if real else clock(changed(f)),real=real,
                     seconds=board.num(r.get("seconds")),run=board.clean(r.get("run")),lang=r.get("lang"))
        except (KeyError,TypeError,ValueError,AttributeError,argparse.ArgumentTypeError): continue
        if link: out.setdefault(vid,[]).append(row)
    for rows in out.values(): rows.sort(key=lambda r:(edition(r["name"]),r["at"] or ""))
    return out
def archived(pid):
    """أفلام نقلها المالك إلى «مؤجل غير صالح»: كل إيصالاتها تحمل `archived`. تخرج من اللوحة، وملفاتها وإيصالاتها باقية."""
    out={}
    for f in (board.state()/pid/"receipts").glob("*/*.mp4.json"):
        try:
            r=board.read(f,{})
            out.setdefault(studio.slug(r["video"]),[]).append(bool(r.get("archived")))
        except (KeyError,TypeError,ValueError,AttributeError,argparse.ArgumentTypeError): continue
    return {vid for vid,rows in out.items() if all(rows)}
def opening(pid,vid):
    """المشهد الأول من نصّ الفيلم المحلي."""
    s=stored(home(pid,vid)/"edit"/"creative.json",{}).get("scenes")
    return s[0] if isinstance(s,list) and s and isinstance(s[0],dict) else {}
def exported(pid,vid):
    """وقت آخر تصدير من اسم لقطته: الفيلم على جهاز من صدّره وحده، ولقطته تصل كل جهاز مع الذاكرة."""
    head="film-"+hashlib.sha256((pid+"/"+vid).encode()).hexdigest()[:16]
    return [int(m[1]) for f in (meter.STATE/"thumbs").glob(head+"-*.webp") if (m:=re.search(r"-\d+-(\d+)(?:\.\d+)?\.webp$",f.name))]
def progress(pid,vid):
    """أين وصل فيلم لم يُسلَّم: صُدِّر، أو سُجّل صوته، أو كُتب نصّه. والوقت وقت آخر ملف من تلك الخطوة.

    وتوقيت الكلمات يُكتب مع كل تسجيل ويسافر مع الذاكرة، فيدلّ عليه وملفه على جهاز عامل آخر."""
    d=home(pid,vid)
    for step,found in (("rendered","export/*.mp4"),("voice","edit/*/voice.mp3"),("voice","edit/*/timings.json"),("script","edit/creative.json")):
        times=[changed(f) for f in d.glob(found) if "silent" not in f.name] or (exported(pid,vid) if step=="rendered" else [])
        if times: return step,clock(max(times))
    return "",None
def halted(p):
    """أرقام أفلام سجّل الفريق إيقافها ولم يأتِ بعد السجلِّ سجلٌّ يلغيه."""
    old={e["supersedes"] for e in p["events"]}
    found=(re.search(r"إيقاف الفيديو\s+(\d+)",e["title"]) for e in p["events"] if e["status"]=="blocked" and e["id"] not in old)
    return {int(m[1]) for m in found if m}
def handed(r,day):
    """وقت التسليم: من الإيصال، أو من وقت كتابة ملفه ما دام يوافق يوم اللوحة، فالنسخة المستعادة ملفاتها كلها بوقت الاستعادة."""
    if r["real"]: return r["at"]
    try: apart=dt.date.fromisoformat(r["at"][:10])-dt.date.fromisoformat(day or "")
    except ValueError: return None
    return r["at"] if abs(apart.days)<2 else None
def recent(at,**age):
    return bool(at) and board.now()-dt.datetime.fromisoformat(at)<dt.timedelta(**age)
def film(pid,v,rows,ident,listed,off):
    """عنوان يُقرأ، وأول جملة، ورابط أحدث نسخة مسلَّمة، وحالة من الملفات لا من التخمين.

    عنوان اللوحة كُتب ليُقرأ وحده فيتقدّم ما دام بلغة الفيلم، وعنوان الشاشة الأولى جزء من مشهد
    («جواب بلا رقم») فيأتي بعده. والأفلام الإنجليزية الأقدم عنوانها في اللوحة عربي، فعنوانها من شاشتها."""
    base,lang,_=parts(v["id"])
    # لوحة تسمّي نسخة أحدث مما رُفع: القديمة ليست هي المطلوبة، فلا تُعرض مسلَّمة
    r=rows[-1] if rows and edition(rows[-1]["name"])>=edition(v["filename"]) else None
    if r and r["lang"] in ("ar","en"): lang=r["lang"]
    s=opening(pid,v["id"])
    title=re.sub(r"\s*·\s*EN$","",v["title"])
    names=[soft(t,120) for t in ("" if title==v["id"] else title,shown(s.get("caption"),ident),shown(s.get("title"),ident))]
    names=[t for t in names if t]
    v["title"]=next((t for t in names if bool(ARABIC.search(t))==(lang=="ar")),names[0] if names else v["id"])
    step,at=("",None) if r else progress(pid,v["id"])
    number=re.search(r"-0*(\d+)$",base)
    if r: state="delivered"
    elif v["stage"]=="hold" or number and int(number[1]) in off: state="stopped"
    elif step: state="making" if recent(at,days=7) else "paused"
    else: state="planned"
    given=handed(r,v["date"]) if r else None
    if not listed:
        v["stage"]="ready" if r else "hold" if state=="stopped" else STAGE.get(step,"idea")
        v["next"]=NEXT.get(step,"") if state=="making" else ""
        if r: v.update(filename=r["name"],version=r["run"],date=(given or "")[:10])
    v.update(opening=soft(shown(s.get("line"),ident),160),lang=lang,pair=base,state=state,step=step,workedAt=at,
             seconds=(r and r["seconds"]) or v["seconds"],edition=(edition(r["name"]) or 1) if r else None,
             delivered=bool(r),deliveredAt=given,drive=r["drive"] if r else v["drive"],replacedBy=None,cover=None,captions=None,hold="")
def dress(p,listed):
    """يُلبس المشروع هويته ويقرأ حال أفلامه. نصّ فقط: الصور في `finish`."""
    pid=p["id"]
    ident,got,off=identity(pid),receipts(pid),halted(p)
    for v in p["videos"]: film(pid,v,got.get(v["id"],[]),ident,v["id"] in listed,off)
    twins={}
    for v in p["videos"]:
        if v["delivered"]: twins.setdefault((v["pair"],v["lang"]),[]).append(v)
    for rows in twins.values():
        rows.sort(key=lambda v:(parts(v["id"])[2],v["deliveredAt"] or ""))
        for v in rows[:-1]: v.update(state="replaced",replacedBy=rows[-1]["id"])
    colors={k:v for k,v in (ident.get("palette") or {}).items() if isinstance(v,str) and HEX.fullmatch(v)}
    folder=stored(board.state()/"drive.json",{}).get(pid)
    apps=shops(ident)
    p.update(family="lynomia" if pid.startswith("lynomia") else "independent",color=colors or None,
             folder=folder if isinstance(folder,str) and DRIVE.fullmatch(folder) else None,
             apps=apps,appsMissing=[k for k in SHOPS if ident.get("app") and k not in {a["shop"] for a in apps}],**memory(pid))
    for v in p["videos"]: v["hold"]=held_back(p,v["pair"],v["edition"])
    p["narrators"]=narrators(p)
    p["next"]=upcoming(p,bool((board.cycle_state() or {}).get("stopped")))

# ---- المشروع -------------------------------------------------------------
def shops(ident):
    """صفحات التطبيق المسجَّلة في هوية المشروع، على متجريهما الرسميين وحدهما."""
    a=ident.get("apps") if isinstance(ident.get("apps"),dict) else {}
    return [dict(shop=k,name=soft(a.get(k+"Name"),80),url=a[k]) for k,(_,host) in SHOPS.items()
            if isinstance(a.get(k),str) and re.fullmatch(rf"https://{re.escape(host)}/[^\s\"'<>]+",a[k])]
def bare(t):
    """بلا حركات ولا علامات تنسيق، للمطابقة وحدها."""
    return re.sub("[\u064B-\u0652\u0640*`]","",t)
def belongs(part,line):
    """قائمة السطر: ما نقوله، أو ما لا نقوله، أو قيد يُنتبه له وليس ميزة ولا ممنوعاً («السحب يدوي»)."""
    if part=="shun" or BAN.search(line) or NOTHING.search(line) and (part!="facts" or line.startswith("حد:")): return "avoid"
    if part=="facts": return "mind" if LIMIT.match(line) else "facts"
    return "facts" if part=="rule" and line.startswith("الصحيح:") else "mind"
def shelved(line,why):
    """ما كُتب في قاعدة نافذة أن الأفضل ألا يُنشر: أفلام بمعرّفها وصور بنوعها، مع آخر نسخة يشملها القول."""
    if not re.search("ألا [يت]نشر",bare(line)): return []
    kinds=[k for word,k in (("بوستر|ملصق","poster"),("ستوري","story"),("شرح","explainer")) if re.search(word,line)]
    last=max((int(n) for n in re.findall(r"\bv(\d+)\b",line)),default=0)
    return [dict(what=x,edition=last,why=why) for x in [*re.findall(r"`([a-z0-9][a-z0-9_-]*)`",line),*kinds]] if last else []
def held_back(p,what,edition):
    return next((x["why"] for x in p["shelved"] if x["what"]==what and (edition or 0)<=x["edition"]),"") if edition else ""
def memory(pid):
    """ما نقوله عن المشروع وما لا نقوله وما يُنتبه له، من ذاكرته. القرارات والأصوات والمسارات لا تخرج منها.

    `factsNote` ما كتبته الذاكرة عن دليلها («موثّقة فقط، لم تُجرَّب»): تُعرض مع القائمة، وإلا ظُنّ أن المميزات مجرَّبة."""
    out=dict(facts=[],avoid=[],mind=[],factsAt="",factsNote="",arabicOnly=False,shelved=[])
    part,why,today="","",board.now().date().isoformat()
    def lines(name):
        f=board.state()/pid/name
        return [] if f.is_symlink() or not f.is_file() else f.read_text(encoding="utf-8-sig").splitlines()
    def keep(to,t):
        t=soft(re.sub(r"^(?:حدّ?|الصحيح):\s*","",re.sub(r"\*\*|`","",t)),420)
        if t and t not in out[to] and len(out[to])<14: out[to].append(t)
    for line in lines("MEMORY.md"):
        if line.startswith("## "):
            name=bare(line)
            part="facts" if re.search("المميزات|الملف التعريفي|ملف المشروع التعريفي",name) else "avoid" if "ما لا يقال" in name else "rule" if "قاعدة نافذة" in name else ""
            why=re.sub(r"\s*\([^)]*\)\s*$","",line[3:].split("·",1)[-1]).strip()
        out["arabicOnly"]|=bool(re.match(r"- \d{4}-\d\d-\d\d: \*\*عربي فقط\*\*",line))
        if part=="facts": out["factsAt"]=max([out["factsAt"],*(x for x in re.findall(r"(?:قرئت?|فحصت?) (\d{4}-\d\d-\d\d)",bare(line)) if x<=today)])
        if part=="facts" and line and not re.match("[-#]",line) and not out["factsNote"]:
            said=[x for x in line.split(" · ") if not re.match("(?:الموقع: )?https?://|قرئ",bare(x))]
            out["factsNote"]=soft(re.sub(r"\*\*|`",""," · ".join(said)),200)
        if part=="rule": out["shelved"]+=shelved(line,why)
        # الألوان والملفات والحسابات كلام الورشة، لا ميزة يبحث عنها المالك
        if not part or not line.startswith("- ") or re.search(WORKSHOP,line) or part=="rule" and shelved(line,why): continue
        t=re.sub(r"\[([^\]]*)\]\([^)]*\)",r"\1",line[2:])
        # السطر الذي يكرّر أن المميزات موثّقة لم تُجرَّب تقوله `factsNote` مرة واحدة
        if part=="avoid" and re.search("(?:موثقة فقط|لم تجرب)",bare(t)) and not BAN.search(bare(t)) and out["factsNote"]: continue
        keep(belongs(part,bare(t)),t)
    # مشروع كُتب ما يتجنّبه في دليل أسلوبه لا في ذاكرته
    if not out["avoid"]:
        for line in lines("STYLE.md"):
            if line.startswith("## "): part="shun" if "ما نتجنبه" in bare(line) else ""
            if part=="shun" and line.startswith("- ") and not re.search(WORKSHOP,line): keep("avoid",line[2:])
    return out
def narrators(p):
    """الراوي الذي ثبّته المالك لكل لغة. مشروع «عربي فقط» لا راوي إنجليزياً له."""
    b=(p.get("studio") or {}).get("brand") or {}
    out=[dict(lang="ar",name=b["voice"],dialect=b.get("voiceDialect") or "",locked=bool(b.get("voiceLocked")),at=(b.get("voiceAt") or "")[:10])] if b.get("voice") else []
    en=stored(board.state()/p["id"]/"voices.json",{}).get("en")
    if not p["arabicOnly"] and isinstance(en,dict) and en.get("name"):
        out.append(dict(lang="en",name=soft(en["name"],80),dialect="",locked=bool(en.get("locked")),at=soft(en.get("chosenAt"))[:10]))
    return out
def upcoming(p,stopped=False):
    """الخطوة التالية كما كُتبت، إلا إن كذّبتها السجلات: طلب صوت وقد ثُبّت، أو «أول فيديو» وقد سُلّم.

    بقيت سبع عشرة لوحة تقول «أول فيديو» بعد تسليمه، واثنتان تطلبان من المالك صوتاً اختاره."""
    t=p["next"]
    done=[v for v in p["videos"] if v["delivered"]]
    n=re.search(r"الفيديو\s+(\d+)",t)
    old=done and (re.search("أول فيديو|الفيديو الأول",t) or n and any(re.search(rf"-0*{int(n[1])}$",v["pair"]) for v in done))
    if ((p.get("studio") or {}).get("brand") or {}).get("voiceLocked"):
        t=" · ".join(x for x in t.split(" · ") if not re.search("(ينتظر|بانتظار).*(صوت|راوي)",x))
    if t and not old: return t
    now=list(dict.fromkeys(v["title"] for v in p["videos"] if v["state"]=="making" and v["lang"]=="ar"))
    head="متوقّف بطلبك، ويكمل حين تقول «كمّل»: " if stopped else "يُجهَّز الآن: "   # أوقف المالك العمل، فلا يُقال إنه جارٍ
    return soft(head+"، ".join("«"+x+"»" for x in now[:3]),200) if now else ""

# ---- الصور المصغّرة -------------------------------------------------------
class Shelf:
    """مخزن اللقطات: اسم الملف يحمل حجم الأصل ووقته، فلا تُصنع لقطة مرتين ولا تبقى قديمة.

    وما لم يُصنع في الوقت المتاح يبقى للمرّة التالية، فلا يبطؤ `board.py build` بدفعة أفلام."""
    def __init__(self,seconds):
        self.dir,self.end,self.left,self.have,self.files=meter.STATE/"thumbs",time.monotonic()+seconds,0,{},{}
        for f in sorted(self.dir.glob("*.webp")) if self.dir.is_dir() and not self.dir.is_symlink() else []:
            self.have.setdefault(f.name.rsplit("-",2)[0],[]).append(f)
    def kept(self,kind,key):
        rows=self.have.get(kind+"-"+hashlib.sha256(key.encode()).hexdigest()[:16])
        return rows[-1] if rows else None
    def get(self,kind,key,source,make,cut="",mark=None):
        """mark: بصمة الأصل مكان وقته، لملف منه نسخة على كل جهاز (الشعار): وقته يختلف بينها، فيعيد كل جهاز صنع لقطة غيره."""
        old=self.kept(kind,key)
        if source is None or Image is None: return old   # الأصل غاب عن الجهاز: آخر ما صُنع منه يكفي للعرض
        try: st=source.stat()
        except OSError: return old
        head=kind+"-"+hashlib.sha256(key.encode()).hexdigest()[:16]
        f=self.dir/f"{head}-{st.st_size}-{mark(source) if mark else int(st.st_mtime)}{cut}.webp"
        if f in self.have.get(head,[]): return f
        if time.monotonic()>=self.end:
            self.left+=1
            return old
        try: raw=make(source)
        except (OSError,ValueError,subprocess.SubprocessError): raw=None
        if not raw: return old
        self.dir.mkdir(parents=True,exist_ok=True)
        tmp=self.dir/f"{f.name}.{os.getpid()}.tmp"
        tmp.write_bytes(raw)
        tmp.replace(f)
        for x in self.have.get(head,[]): x.unlink(missing_ok=True)
        self.have[head]=[f]
        return f
    def once(self,kind,key,find,make):
        """لقطة مفتاحها بصمة أصلها: المحفوظ منها نهائي، ولا يُبحث عن الأصل ولا يُقرأ إلا وفي الوقت متّسع."""
        old=self.kept(kind,key)
        if old or Image is None: return old
        if time.monotonic()<self.end: return self.get(kind,key,find(),make)
        self.left+=1
    def uri(self,f):
        """اللقطة نصّاً، ويُحفظ ملفها ليُصنع منه الأخفّ إن ضاق التقرير."""
        text=uri(f)
        if text: self.files[text]=f
        return text
    def light(self,text):
        """اللقطة نفسها بنحو نصف وزنها: صورة أنعم أنفع للمالك من مربع ملوّن فارغ."""
        f=self.files.get(text)
        return uri(self.get("light",f.name.rsplit("-",2)[0],f,light)) if f else None
def uri(f):
    try: return "data:image/webp;base64,"+base64.b64encode(f.read_bytes()).decode() if f else None
    except OSError: return None   # بدّلها بناء آخر يعمل في اللحظة نفسها
def area(f):
    if not f or Image is None: return None,None
    try:
        with Image.open(f) as im: return im.size
    except OSError: return None,None
def made(f):
    """وقت الأصل من اسم لقطته، فيبقى صحيحاً ولو نُسخ المخزن إلى جهاز آخر."""
    return clock(int(f.stem.rsplit("-",1)[1])) if f else None
def fits(raw,limit):
    return len("data:image/webp;base64,")+(len(raw)+2)//3*4<=limit
def squeeze(im,sizes,limit):
    """أوضح نسخة تدخل في الحدّ: العرض الأكبر أولاً ما دامت جودته مقبولة، ثم الأصغر، وآخرها لصورة مزدحمة جداً."""
    if im.width>=sizes[0][0]*6: im=im.reduce(im.width//(sizes[0][0]*3))   # أصل بعرض ٢١٦٠ يُختصر مرة واحدة بدل مرة لكل مقاس
    for width,lowest in sizes:
        s=im.resize((width,max(1,round(im.height*width/im.width))),Image.LANCZOS)
        def at(q):
            b=io.BytesIO()
            s.save(b,"WEBP",quality=q,method=6)
            return b.getvalue() if fits(b.getvalue(),limit) else None
        best,low,high=at(lowest),lowest,88
        if not best: continue
        while high-low>3:   # الحجم يزيد مع الجودة، فتنصيف المدى يغني عن تجربة كل درجة
            q=(low+high)//2
            raw=at(q)
            if raw: best,low=raw,q
            else: high=q
        return best
    return None
def moment(movie):
    """قبل المشهد الثاني بلحظة إن دخل باكراً، وإلا خرجت اللقطة وسط الانتقال. توقيته من ترجمة النسخة أو صوتها."""
    srt=movie.with_name(re.sub("-lufs$","",movie.stem)+".srt")
    found=re.findall(r"(\d\d):(\d\d):(\d\d),(\d{3}) -->",srt.read_text(encoding="utf-8",errors="ignore")) if srt.is_file() else []
    if len(found)>1: second=sum(int(x)*k for x,k in zip(found[1],(3600,60,1,.001)))
    else:
        voice=max(movie.parent.parent.glob("edit/*/timings.json"),key=changed,default=None)
        cues=stored(voice,{}).get("cues") if voice else None
        second=(board.num(cues[1].get("startSec")) if isinstance(cues,list) and len(cues)>1 and isinstance(cues[1],dict) else None) or 0
    return round(second-.15,3) if .9<=second<MOMENT+.15 else MOMENT
def closeup(im):
    """إطار شبه فارغ، رسمه الصغير وسط أرضية واحدة، يُقرَّب إلى الرسم وعنوانه بنسبة الفيلم نفسها، وإلا تشابهت الأغلفة. وغيره يبقى كما هو."""
    s=im.resize((135,240),Image.BOX)
    q=s.quantize(24)
    ground=tuple(q.getpalette()[3*max(q.getcolors())[1]:][:3])
    r,g,b=ImageChops.difference(s,Image.new("RGB",s.size,ground)).split()
    ink=ImageChops.lighter(ImageChops.lighter(r,g),b).point(lambda v:255*(v>20))
    w,h=s.size
    if ink.histogram()[255]>SPARSE*w*h: return im
    bands=[]
    for y in (y for y in range(h) if ink.crop((0,y,w,y+1)).getbbox()):
        if bands and y-bands[-1][1]<3: bands[-1][1]=y
        else: bands.append([y,y])
    # سطر الترويسة في أعلى الإطار وخطّ التقدّم في أسفله ليسا من الرسم
    main=[x for x in bands if x[1]-x[0]>1 and x[1]>=h*.1 and x[0]<=h*.9]
    if not main: return im
    top,low,above=main[0][0],main[-1][1]+1,max([x[1]+2 for x in bands if x[1]<main[0][0]],default=0)
    left,_,right,_=ink.crop((0,top,w,low)).getbbox()
    wide=max((right-left)*1.12,(low-top)*1.21*w/h,w/2)
    if wide>w*.95: return im
    tall,k=wide*h/w,im.width/w
    # أسفل الغلاف تكتب اللوحة عليه المدة، فيبقى سُبعه الأخير بلا كلام من الفيلم
    x,y=min(max(0,(left+right-wide)/2),w-wide),min(max(above,(top+low-tall)/2,low-.86*tall),h-tall)
    return im.crop([round(v*k) for v in (x,y,x+wide,y+tall)])
def frame(movie):
    """لقطة من الفيلم عند اكتمال عنوانه."""
    r=subprocess.run(["ffmpeg","-v","error","-nostdin","-threads","2","-ss",str(moment(movie)),"-i",str(movie),"-frames:v","1",
        "-vf","scale=540:-2:flags=area","-f","image2pipe","-c:v","png","-"],capture_output=True,timeout=25)
    if r.returncode or not r.stdout: return None
    return squeeze(closeup(Image.open(io.BytesIO(r.stdout)).convert("RGB")),((180,62),(165,50),(150,13),(120,4)),FILM)
def picture(file):
    with Image.open(file) as im: return squeeze(im.convert("RGB"),((210,62),(190,50),(170,13),(120,4)),PICTURE)
def leaf(file):
    """صفحة من صور متتابعة: أصغر من الصورة الواحدة، ويبقى عنوانها مقروءاً."""
    with Image.open(file) as im: return squeeze(im.convert("RGB"),((130,45),(120,30),(110,12),(90,4)),PAGE)
def light(file):
    """لقطة محفوظة تُضغط مرة ثانية بحدّ نوعها في `LIGHT`."""
    limit,sizes=LIGHT[file.name.split("-",1)[0]]
    with Image.open(file) as im: return squeeze(im.convert("RGB"),sizes,limit)
def emblem(file):
    """الشعار بلا هوامش فارغة وبخلفيته المفرّغة."""
    with Image.open(file) as im: im=im.convert("RGBA")
    im=im.crop(im.getchannel("A").getbbox() or (0,0,*im.size))
    for scale in (1,.85,.7,.6,.5,.4):
        k=min(280*scale/im.width,132*scale/im.height,1)
        s=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
        for how in (dict(lossless=True),dict(quality=90),dict(quality=78)):
            b=io.BytesIO()
            s.save(b,"WEBP",method=4,**how)   # الطريقة ٦ مع الشفافية تأخذ ثانيتين للشعار ولا توفّر بايتاً يُذكر
            if fits(b.getvalue(),LOGO): return b.getvalue()
    return None
def ground(file,ident):
    """أرضية يُقرأ عليها الشعار: ما حافّته بيضاء يضيع على الأبيض، فيأخذ لون شريطه أو أغمق ألوان هويته."""
    if not file or Image is None: return None
    try:
        with Image.open(file) as im: im=ImageOps.expand(im.convert("RGBA"),3,(0,0,0,0))
    except OSError: return None
    solid=im.getchannel("A").point(lambda a:255 if a>150 else 0)
    edge=ImageChops.subtract(solid,solid.filter(ImageFilter.MinFilter(3)))
    pale=im.convert("L").point(lambda x:255 if x>228 else 0)
    count=lambda x:x.histogram()[255]
    if not count(edge) or count(ImageChops.multiply(edge,pale))<.2*count(edge): return "#FFFFFF"
    band=ident.get("band")
    for c in (band.get("bg") if isinstance(band,dict) else None,(ident.get("palette") or {}).get("ink"),"#0B1220"):
        if isinstance(c,str) and HEX.fullmatch(c) and sum(int(c[i:i+2],16) for i in (1,3,5))<300: return c
def movie(pid,vid,run):
    """ملف الفيلم المحلي. نسخة ضبط الجهارة `-lufs` صورتها مطابقة لأصلها، فيكفي ما بقي منهما."""
    d=home(pid,vid)/"export"
    for name in (run,re.sub("-lufs$","",run)) if re.fullmatch(r"[A-Za-z0-9][\w.-]*",run or "") else ():
        if (d/(name+".mp4")).is_file(): return d/(name+".mp4")
    return max((f for f in d.glob("*.mp4") if "silent" not in f.name),key=changed,default=None)
def kit(pid,vid):
    """حزمة الفيلم على هذا الجهاز كما رُفعت: ملف كل صورة وعنوانها ببصمتها، وملف الترجمة على Drive."""
    d=home(pid,vid)/"export"/"kit"
    k=stored(d/"kit.json",{})
    names={c["file"]:soft(c.get("title"),120) for c in k.get("cards") or [] if isinstance(c,dict) and isinstance(c.get("file"),str)}
    out=dict(files={},titles={},captions=None)
    for x in k.get("drive") or []:
        name,sha=(x.get("file"),x.get("sha256")) if isinstance(x,dict) else (None,None)
        if not re.fullmatch(r"[\w.-]+",str(name)) or not re.fullmatch("[0-9a-f]{64}",str(sha)): continue
        out["files"][sha],out["titles"][sha]=d/name,names.get(name,"")
        if name.endswith(".srt") and DRIVE.fullmatch(str(x.get("fileId"))): out["captions"]={"id":x["fileId"]}
    return out
def filmed(p,topic,lang):
    """الفيلم الذي أُخذت منه الصورة: معرّفه نفسه بلغته، وإلا المسلَّم من أصله."""
    same=[v for v in p["videos"] if v["lang"]==lang]
    return next((v for v in same if v["id"] in (topic,topic+"-en")),None) or next((v for v in same if v["state"]=="delivered" and v["pair"]==parts(topic)[0]),None)
def gallery(shelf,p,register,find):
    """أحدث نسخة من كل صورة مرفوعة للمشروع. ما لم يُسجَّل رفعه ومطابقة بصمته لا يظهر.

    الصور المتتابعة لفيلم واحد عملٌ واحد بصفحاته. وغلاف الفيلم إطار من الفيلم نفسه، فيُعلَّق عليه رابطاً
    ولا يتكرر صورةً بجانبه. ومع القائمة ما بقي من الصفحات بلا لقطة، لتُصنع بعد صور المشاريع كلها."""
    pid,best,out,sets,later=p["id"],{},[],{},[]
    for r in register:
        if not isinstance(r,dict) or r.get("project")!=pid or r.get("match") is not True: continue
        m=re.fullmatch(r"([a-z0-9][a-z0-9_-]*?)(?:-v(\d+))?\.(?:png|jpe?g|webp)",str(r.get("name")))
        if not m or not DRIVE.fullmatch(str(r.get("fileId"))) or not re.fullmatch("[0-9a-f]{64}",str(r.get("sha256"))): continue
        if m[1] not in best or int(m[2] or 1)>=best[m[1]][0]: best[m[1]]=(int(m[2] or 1),r)
    kits={v["id"]:kit(pid,v["id"]) for v in p["videos"] if v["delivered"]}
    for v in p["videos"]: v["captions"]=kits[v["id"]]["captions"] if v["delivered"] else None
    def entry(name,r,n,lang,film,**k):
        """الوقت وقت الأصل: من اسم لقطته، أو من ملفه ما دامت لقطته لم تُصنع بعد."""
        kind,sha=str(r.get("kind")),r["sha256"]
        source=None if shelf.kept("picture",sha) else find(sha,kits)
        f=shelf.kept("picture",sha) or shelf.get("picture",sha,source,picture)
        w,h=area(f)
        return dict(dict(id=name,kind=kind,label=KINDS.get(kind,"صورة"),title=soft(r.get("title"),120) or (film or {}).get("title",""),lang=lang,
            edition=n,madeAt=made(f) or (clock(changed(source)) if source else None),drive={"id":r["fileId"]},thumb=shelf.uri(f),w=w,h=h,
            video=film["id"] if film else "",hold=film["hold"] if film else held_back(p,kind,n) if re.fullmatch(f"{pid}-{kind}(?:-(?:ar|en))?",name) else ""),**k)
    for stem,(n,r) in best.items():
        kind=str(r.get("kind"))
        said=re.search(r"-(ar|en)(?=-\d+$|$)",stem)
        lang=r["lang"] if r.get("lang") in ("ar","en") else said[1] if said else "ar"
        topic=r["topic"] if isinstance(r.get("topic"),str) else stem.removeprefix(pid+"-").split(f"-{kind}-")[0] if kind in ("cover","carousel") else ""
        film=filmed(p,topic,lang) if topic else None
        page=re.fullmatch(r"(.+)-(\d{1,3})",stem) if kind=="carousel" else None
        if kind=="cover" and film: film["cover"]={"id":r["fileId"]}
        elif page: sets.setdefault((page[1],lang),[]).append((int(page[2]),n,r,film))
        else: out.append(entry(stem,r,n,lang,film,topic=topic))
    for (stem,lang),rows in sets.items():
        rows.sort(key=lambda x:x[0])
        film=rows[0][3]
        titles=kits.get(film["id"],{}).get("titles",{}) if film else {}
        slides=[dict(drive={"id":r["fileId"]},title=titles.get(r["sha256"],""),thumb=None) for _,_,r,_ in rows]
        out.append(entry(stem,rows[0][2],max(x[1] for x in rows),lang,film,slides=slides,topic=rows[0][2].get("topic") or ""))
        # الصفحة الأولى هي صورة العمل نفسها، فلا تُحفظ مرتين
        later+=[(out[-1]["madeAt"] or "",s,r["sha256"],kits) for s,(_,_,r,_) in zip(slides[1:],rows[1:])]
    return sorted(sorted(out,key=lambda x:x["id"]),key=lambda x:x["madeAt"] or "",reverse=True),later
def originals():
    """أصول الصور المحلية ببصماتها لا بأسمائها: حزمة الفيلم أولاً، ثم مجلد الصور، وعشر منه حُفظت باسم بلا رقم نسخة."""
    seen={}
    def same(f,sha):
        try: return f.is_file() and not f.is_symlink() and hashlib.sha256(f.read_bytes()).hexdigest()==sha
        except OSError: return False
    def find(sha,kits):
        f=next((k["files"][sha] for k in kits.values() if sha in k["files"]),None)
        if f and same(f,sha): return f
        if not seen:
            seen[""]=None
            for f in sorted((meter.STATE/"images").glob("*")):
                if f.suffix in (".png",".jpg",".jpeg",".webp") and f.is_file() and not f.is_symlink():
                    seen[hashlib.sha256(f.read_bytes()).hexdigest()]=f
        return seen.get(sha)
    return find

# ---- ما ينتظر المالك ------------------------------------------------------
def accounts(p):
    """ما كُتب على حسابات المشروع أنه قرار المالك: سطر واحد للمشروع لا سطر لكل منصة."""
    own=[a for a in p["accounts"] if a["status"]!="none" and ASKED.search(a["next"])]
    choice=next((m[1] for m in (re.search(r"قرار المالك:\s*([^؟]+؟)",a["next"]) for a in own) if m),"")
    lost=[PLATFORMS.get(a["platform"],a["platform"]) for a in own if a["status"]=="unknown"]
    text=" ".join(x for x in (choice,"بلا رابط مؤكّد: "+"، ".join(lost) if lost else "") if x)
    return [dict(project=p["id"],kind="account",video="",title="حسابات التواصل",text=soft(text,300),since=max(a["checked"] for a in own))] if text else []
def lacking(projects):
    """تطبيقات أكّد المالك وجودها ولم نؤكّد صفحتها: طلب واحد لكل المشاريع لا سطر في كل مشروع."""
    named=lambda *miss:"، ".join(p["name"] for p in projects if p.get("appsMissing")==list(miss))
    text=[f"{said}: {names}." for said,names in (("بلا صفحة مؤكّدة على أي من المتجرين",named("play","apple")),
        ("على Google Play وحده",named("apple")),("على App Store وحده",named("play"))) if names]
    return [dict(project="",kind="apps",video="",title="روابط التطبيقات",text=" ".join(text),since="")] if text else []
def asked(projects):
    """أسئلة المدير للمالك من ملفها الواحد `studio-overview/asks.json`: بترقيمها وترتيبها لا بتاريخها، ولا يختفي سؤال
    حتى يُكتب في `answer` جوابُه بكلامه. ومعها `covers`: أسئلة سُجّلت حدثاً في مشروعها ودخلت الملف، فلا تُعرض مرتين."""
    book,known,out=stored(board.state()/"studio-overview"/"asks.json",{}),{p["id"] for p in projects},[]
    rows=lambda v:v if isinstance(v,list) else []
    for a in rows(book.get("asks")):
        if not isinstance(a,dict) or a.get("answer") or type(a.get("n")) is not int: continue
        says=f"{a.get('text') or ''}\n{'لحد ما تجاوب: '+a['until'] if a.get('until') else ''}".split("\n")
        out.append(dict(project=a["project"] if a.get("project") in known else "",kind=a.get("kind") or f"question-{a['n']}",video=a.get("video") or "",
            title=f"{a['n']}. ".translate(EASTERN)+soft(a.get("title"),120),text="\n".join(filter(None,(soft(x,700) for x in says))),since=a.get("since") or "",
            part=soft(a.get("part"),60),films=[x for x in rows(a.get("films")) if isinstance(x,str)],
            links=[dict(title=soft(x.get("title"),60),url=x["url"]) for x in rows(a.get("links")) if isinstance(x,dict) and str(x.get("url")).startswith("https://")]))
    return out,set(filter(lambda x:isinstance(x,str),rows(book.get("covers"))))
def waiting(projects):
    """ما لا يأتي إلا من المالك: أسئلة المدير المرقّمة أولاً، ثم فيلم على لوحته بانتظار رأيه أو متوقف على شيء منه، أو صوت
    عُرضت عيّناته ولم يُختر، أو حساب كُتب عليه أن قراره له، أو سؤال مسجَّل لم يتجاوزه عمل بعده، أو روابط تطبيقات لم نجدها.
    ما له سؤال مرقّم بنوعه وفيديوه لا تُعاد بطاقته. قائمة فارغة جواب صحيح، ولا تُملأ بسجلات قديمة."""
    (asks,covered),out=asked(projects),[]
    for p in projects:
        out+=accounts(p)
        done=[v["deliveredAt"] for v in p["videos"] if v["deliveredAt"]]
        for v in p["videos"]:
            if not v["delivered"] and (v["stage"]=="review" or v["stage"]=="hold" and ASKED.search(v["next"])):
                out.append(dict(project=p["id"],kind="film",video=v["id"],title=v["title"],text=v["next"] or v["note"],since=v["date"]))
        s=p.get("studio") or {}
        if s.get("takes") and not (s.get("brand") or {}).get("voiceLocked"):
            out.append(dict(project=p["id"],kind="voice",video="",title="اختيار صوت الراوي",text="العيّنات جاهزة للاستماع",
                since=max(t["at"] for t in s["takes"])[:10]))
        old={e["supersedes"] for e in p["events"]}
        for e in p["events"]:
            if e["status"]=="review" and e["id"] not in old|covered and e["owner"].startswith("المالك") and not any(x>e["at"] for x in done):
                out.append(dict(project=p["id"],kind="question",video=e["video"],title=soft(e["title"],120),text=soft(e["next"] or e["question"],300),since=e["at"][:10]))
    key=lambda x:(x["project"],x["kind"],x["video"]); taken={key(x) for x in asks}
    return asks+[x for x in sorted(out,key=lambda x:x["since"] or "",reverse=True)+lacking(projects) if key(x) not in taken]

# ---- نصوص النشر ----------------------------------------------------------
def posts():
    """نصوص `publish.py` بما تعرضه اللوحة وحده: ما يُنسخ وحال مراجعته. ما بلا نص يُعدّ ولا يُسرد، وملاحظات الفحص للفريق.

    تعطّل الأداة لا يوقف التقرير: يخرج بلا هذا القسم ويُقال السبب."""
    try:
        import publish
        d=publish.board_data(board.state().parent)
        joined=lambda x:{k:dict(joined=v["joined"]) for k,v in (x or {}).items() if isinstance(v,dict) and v.get("joined")}
        spec=lambda x:dict(fields=joined(x.get("fields")))
        return dict(schema=d["schema"],
            platforms={k:dict(name=v.get("name"),**spec(v),formats={f:spec(x) for f,x in (v.get("formats") or {}).items() if isinstance(x,dict) and joined(x.get("fields"))}) for k,v in d["platforms"].items()},
            projects=[dict(id=p["id"],missing=sum(x["status"]=="missing" for x in p["items"]),
                pages={k:p["pages"].get(k) for k in ("status","strategy","platforms")} if p["pages"] else None,
                items=[dict({k:x[k] for k in ("item","kind","lang","status","message","platforms","before","posted") if k not in ("before","posted") or x.get(k)},asset=dict(fileId=x["asset"].get("fileId")),
                    cover=dict(title=x["cover"].get("title")) if x["cover"] else None) for x in p["items"] if x["status"]!="missing"]) for p in d["projects"]])
    except Exception as e:   # ملفات يكتبها البشر: أي خلل فيها يخصّ قسمه وحده
        print(f"قسم النشر خرج من التقرير: {type(e).__name__}: {e}",file=sys.stderr)
        return None

# ---- الحجم والتجميع ------------------------------------------------------
def plans(projects):
    """خطط المونتاج بما يعرضه القالب، القديم منه والجديد: توقيت القصّ الداخلي ومناطق التكبير للمونتير لا للمالك."""
    for r in (r for p in projects for r in (p.get("studio") or {}).get("runs") or []):
        r["timeline"]=[dict({k:x[k] for k in ("shot","title","caption","feature","start","end") if k in x},**({"focus":True} if x.get("focus") else {})) for x in r.get("timeline") or [] if isinstance(x,dict)]
line=lambda d:json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(",",":"))
def thumbed(data):
    """كل ما له لقطة في التقرير: الأفلام والصور، وصفحات المتتابعة."""
    for x in (x for p in data["projects"] for x in (*p.get("videos",[]),*p.get("pictures",[]))):
        yield x
        yield from x.get("slides") or []
def pack(data):
    """التقرير كما يُرفع: نصّه مضغوط في `z`، ولقطاته بدقّتها في `t`، مرة لكل لقطة ومكانها في النصّ رقمها. يفكّه القالب، و`unpack` هنا.
    النصّ أكثر من نصف الحجم ويكبر كل يوم: بلا ضغط كان يأخذ مكان اللقطات حتى تُخفَّف ثم تُترك (٢٧ ديسمبر ٢٠٢٦)."""
    slim,at=json.loads(line(data)),{}
    for x in thumbed(slim):
        if x.get("thumb"): x["thumb"]=at.setdefault(x["thumb"],len(at))
    return dict(schema=data.get("schema"),demo=data.get("demo"),at=data.get("at"),projects=[],
                z=base64.b64encode(gzip.compress(line(slim).encode(),9,mtime=0)).decode(),t=list(at))
def unpack(data):
    """أصل التقرير المضغوط، والعادي كما هو."""
    if "z" not in data: return data
    out=json.loads(gzip.decompress(base64.b64decode(data["z"])))
    for x in thumbed(out):
        if type(x.get("thumb")) is int: x["thumb"]=data["t"][x["thumb"]]
    return out
def fit(data,limit,light=lambda text:None):
    """يُبقي التقرير تحت حدّه بترتيب ما لا يفتقده المالك، والأقدم أولاً في كل خطوة: يخفّ وزن اللقطات كلها قبل أن تُترك
    واحدة، ثم تُترك لقطات النسخ المستبدلة، ثم صفحات الصور المتتابعة بعد الأولى، ثم ما بقي. النصوص والروابط لا تُمسّ."""
    over=len(json.dumps(data,ensure_ascii=False,separators=(",",":")).encode())-limit
    when=lambda x:x.get("deliveredAt") or x.get("workedAt") or x.get("madeAt") or ""
    films=[v for p in data["projects"] for v in p["videos"]]
    pictures=sorted((x for p in data["projects"] for x in p["pictures"]),key=when)
    past=[v for v in films if v["state"]=="replaced"]
    pages=[s for x in pictures for s in x.get("slides",[])]
    works=sorted([v for v in films if v["state"]!="replaced"]+pictures,key=when)
    for rows,how in ((past,light),(works,light),(pages,light),(past,None),(pages,None),(works,None)):
        for x in rows:
            if over<=0: return
            old=x["thumb"]
            new=how(old) if how and old else None
            if not old or how and (not new or len(new)>=len(old)): continue
            x["thumb"]=new
            over-=len(old)-len(new or "")
def trim(data,light):
    """يقيس الملف كما يُرفع، ولا يمسّ لقطة ما دام تحت الحدّ. لقطة تتكرّر في موضعين لا توفّر إلا مرة، فيُعاد القياس."""
    for _ in range(4):
        over=len(line(pack(data) if PACKED else data).encode())-REPORT
        if over<=0: return
        fit(data,len(line(data).encode())-over,light)
def finish(data,seconds=9):
    """يضيف الشعارات واللقطات والصور ونصوص النشر وما ينتظر المالك، ويعيد عدد ما بقي بلا لقطة لضيق الوقت."""
    shelf,projects=Shelf(seconds),data["projects"]
    data["waiting"]=waiting(projects)
    for p in projects:
        ident=identity(p["id"])
        f=studio.project_dir(p["id"])/"library"/str(ident.get("logo") or "-")
        safe=re.fullmatch(r"[\w.-]+\.(?:png|webp|jpe?g)",f.name) and f.is_file() and not f.is_symlink()
        f=shelf.get("logo",p["id"],f if safe else None,emblem,mark=lambda x:zlib.crc32(x.read_bytes()))
        p.update(logo=uri(f),logoGround=ground(f,ident))
    films=[(p["id"],v) for p in projects for v in p["videos"]]
    runs={(p["id"],vid):rows[-1]["run"] for p in projects for vid,rows in receipts(p["id"]).items()}
    for pid,v in sorted(films,key=lambda x:x[1]["deliveredAt"] or x[1]["workedAt"] or "",reverse=True):
        source=movie(pid,v["id"],runs.get((pid,v["id"])) if v["delivered"] else "")
        v["thumb"]=shelf.uri(shelf.get("film",pid+"/"+v["id"],source,frame,CUT))
    register,find,later=[r for r in stored(board.state()/"images.json",[]) if not (isinstance(r,dict) and r.get("archived"))],originals(),[]
    for p in projects:
        p["pictures"],rest=gallery(shelf,p,register,find)
        later+=rest
        del p["shelved"]   # قاعدة داخلية: أثرها على الأعمال التي تشملها، لا هي
    for _,slide,sha,kits in sorted(later,key=lambda x:x[0],reverse=True):
        slide["thumb"]=shelf.uri(shelf.once("page",sha,lambda:find(sha,kits),leaf))
    if text:=posts(): data["publish"]=text
    plans(projects)
    shelf.end=max(shelf.end,time.monotonic()+seconds*.6)   # للتخفيف وقته: يأتي أخيراً، وبدونه تُترك لقطات بلا حاجة
    trim(data,shelf.light)
    return shelf.left

if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    ap=argparse.ArgumentParser(description="لقطات لوحة الاستوديو المصغّرة")
    ap.add_argument("--seconds",type=float,default=30)
    d=board.collect(ap.parse_args().seconds)
    films=[v for p in d["projects"] for v in p["videos"]]
    pictures=[x for p in d["projects"] for x in p["pictures"]]
    # الصفحة الأولى من كل صور متتابعة هي صورتها نفسها، فلا لقطة ثانية لها
    pages=[s for x in pictures for s in x.get("slides",[])[1:]]
    has=lambda l:f"{sum(bool(x['thumb']) for x in l)} من {len(l)}"
    print(f"الأفلام بلقطة {has(films)} · الصور {has(pictures)} · صفحات الصور المتتابعة {has(pages)}"
          f" · الشعارات {sum(bool(p['logo']) for p in d['projects'])} من {len(d['projects'])}")
