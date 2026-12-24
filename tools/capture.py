"""Local capture helpers. Use only with a dedicated demo device/account on approved projects.

    python3 tools/capture.py demo reel-01 web PLAN [--tour] [--clip] [--login]      صور وتسجيل لصفحة واحدة
    python3 tools/capture.py demo reel-01 journey PLAN --target site [--record]     رحلة مستخدم خطوة خطوة، بتقرير لكل خطوة
    python3 tools/capture.py demo reel-01 android SERIAL store|shot|clip            هاتف اختبار

الرحلة: الصلاحية من access.py، والجلسة (إن كان للهدف دخول) من tools/vault.py. GET وHEAD وحدهما، فلا يصل نموذج ولو ضُغط زرّه.
وعند شاشة دخول أو رمز تحقّق أو captcha تقف وتكتب «يحتاج المالك». مثال الخطة: examples/journey.json"""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import argparse, base64, hashlib, json, re, secrets, shutil, subprocess, sys, time
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio import slug, project_dir

# بلا is_mobile: معه تبدأ صفحة عربية أعرض من الشاشة من طرفها الأيسر فيُقصّ أول الكلام، والهاتف الحقيقي يبدأ من اليمين
SCREENS={"mobile":dict(viewport={"width":360,"height":640},device_scale_factor=3,has_touch=True),
         "desktop":dict(viewport={"width":1280,"height":720},device_scale_factor=1.5)}
FPS,LONGEST,WAIT,ROLL=60,180,8000,200_000_000          # إطارات الفيديو في الثانية، وأطول رحلة بالثواني، وصبر العنصر (م.ث)، ووزن الإطارات المؤقتة

class Film:
    """تسجيل الشاشة بدقتها: إطارات المتصفّح نفسها بأوقاتها على القرص، ثم MP4 ثابت المعدّل بعد انتهاء الرحلة.
    الترميز بعد الرحلة لا معها: جهاز مشغول يبطّئ الترميز، ولا يبطّئ الرحلة ولا يغيّر توقيتها. بلا صوت."""
    def __init__(self,page,out,screen):
        s=SCREENS[screen]; k=s["device_scale_factor"]
        self.page,self.out,self.times,self.size=page,out,[],0
        self.rolls=out.with_suffix(".frames"); self.rolls.mkdir(mode=0o700)
        page.screencast.start(on_frame=self.frame,quality=90,size={n:round(v*k) for n,v in s["viewport"].items()})
    def frame(self,f):
        at=f["timestamp"]/1000
        if self.times and (at-self.times[-1]<(1/28 if self.size>ROLL else 0) or at-self.times[0]>LONGEST): return      # صفحة متحرّكة طويلة: إطارات أقل لا قرص ممتلئ
        self.times.append(at); self.size+=len(f["data"]); (self.rolls/f"{len(self.times):06d}.jpg").write_bytes(f["data"])
    def now(self): return round(max(0,time.time()-self.times[0]),2) if self.times else 0.0
    def stop(self):
        """يحوّل ثم يمحو الإطارات المؤقتة ثم يقيس الملف كما كُتب، لا كما طُلب."""
        try:
            try: self.page.screencast.stop()
            except Exception: pass
            if not self.times: raise ValueError("لم يصل من المتصفّح أي إطار")
            if self.out.exists(): raise ValueError("تعذّر تحويل التسجيل: الملف موجود من قبل")
            ends=self.times[1:]+[max(time.time(),self.times[-1]+1/FPS)]; rows=["ffconcat version 1.0"]
            for n,(x,y) in enumerate(zip(self.times,ends),1): rows+=[f"file {n:06d}.jpg","option framerate 1000",f"duration {max(y-x,.001):.4f}"]
            (self.rolls/"list").write_text("\n".join(rows))
            r=subprocess.run(["ffmpeg","-v","error","-n","-f","concat","-safe","0","-i",str(self.rolls/"list"),"-an","-vf",f"fps={FPS},tpad=stop_mode=clone:stop_duration={ends[-1]-self.times[-1]:.3f},scale=in_range=full:out_range=tv,format=yuv420p","-t",f"{ends[-1]-self.times[0]:.3f}",
                "-color_range","tv","-c:v","libx264","-preset","veryfast","-crf","17","-threads","2","-movflags","+faststart",str(self.out)],capture_output=True,timeout=900)
            if r.returncode: raise ValueError("تعذّر تحويل التسجيل: "+(r.stderr.decode(errors="ignore").strip().splitlines() or ["?"])[0][-120:])
            return dict(measure(self.out),painted=len(self.times))
        finally: shutil.rmtree(self.rolls,ignore_errors=True)

def measure(file):
    """الأبعاد والإطارات بفكّ الترميز فعلاً."""
    r=subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-count_frames","-show_entries","stream=codec_name,width,height,nb_read_frames,avg_frame_rate","-show_entries","format=duration",
        "-of","json",str(file)],capture_output=True,timeout=300)
    if r.returncode: raise ValueError("ملف التسجيل لا يُفكّ ترميزه")
    d=json.loads(r.stdout); v=d["streams"][0]; a,b=v["avg_frame_rate"].split("/")
    return dict(file=Path(file).name,codec=v["codec_name"],width=v["width"],height=v["height"],frames=int(v["nb_read_frames"]),fps=round(int(a)/int(b),3),seconds=round(float(d["format"]["duration"]),2))

def still(page,file):
    """الشاشة كما يراها الزائر الآن. من المتصفّح مباشرة: صورة Playwright تنزاح في صفحة عربية أعرض من الشاشة."""
    s=page.context.new_cdp_session(page)
    try: Path(file).write_bytes(base64.b64decode(s.send("Page.captureScreenshot",{"format":"png"})["data"]))
    finally: s.detach()

def webpage(url):
    u=urlsplit(url)
    if (u.scheme!="https" or not u.hostname or u.username or u.password or u.query or u.fragment or u.port not in (None,443)):
        raise ValueError("Use a clean, HTTPS project URL without credentials, tokens, query or fragment.")
    return u.hostname.lower()

def safe_plan(plan,brand):
    host=webpage(plan["url"])
    hosts=set()
    for url in brand.get("urls",{}).values():
        if isinstance(url,str):
            try: hosts.add(webpage(url))
            except ValueError: pass
    if host not in hosts: raise ValueError("Add the verified site origin to brand.json > urls first.")
    steps=plan["steps"]
    if not steps or len(steps)>50: raise ValueError("Expected 1 to 50 reviewed steps")
    for step in steps:
        if not isinstance(step,dict) or len(step)!=1: raise ValueError("One operation per step")
        op,arg=next(iter(step.items()))
        if op=="hold":
            if type(arg) is not int or not 100<=arg<=10000: raise ValueError("Hold should be 100..10000 ms")
        elif op=="shot": slug(arg)
        elif op in ("see","click","focus"):
            if not isinstance(arg,str) or not arg.strip(): raise ValueError("Expected a locator")
        else: raise ValueError("Unsupported action")
    if "see" not in steps[0] or not any("shot" in s for s in steps):
        raise ValueError("Start with a visible landmark and include a shot.")
    return host

def point(box,viewport):
    if not box or not viewport:raise ValueError("Focus not visible")
    x,y,w,h=(box[k] for k in ("x","y","width","height"))
    a,b=viewport["width"],viewport["height"]
    if not (0<=x<x+w<=a and 0<=y<y+h<=b):raise ValueError("Focus outside screen")
    return [round(i,6) for i in (x/a,y/b,w/a,h/b)]

def ask(project,acts,*,host="",package=""):
    """الإذن لأمرَي web وandroid: الهدف المسجَّل صاحب هذا المضيف أو هذه الحزمة، ثم allowed لكل فعل. بلا هدف مسجَّل لا تصوير."""
    from access import allowed, load
    same=lambda h:h.lower().removeprefix("www.")
    rows=[t for t in load(project)["targets"] if (package and t.get("package")==package) or (host and t["kind"] in ("site","dashboard") and same(host) in map(same,t["hosts"]))]
    if not rows: raise ValueError("لا هدف مسجَّل لهذا "+("التطبيق" if package else "الموقع")+" في المشروع. سجّله أولاً: python3 access.py add")
    why=""
    for t in rows:
        got=[allowed(project,t["id"],act) for act in acts]
        if all(d.ok for d in got): return t
        why=why or next(d.why for d in got if not d.ok)
    raise ValueError(why)

def web(a,p,brand):
    plan=json.loads(Path(a.plan).read_text(encoding="utf-8-sig"))
    host=safe_plan(plan,brand)
    ops={next(iter(s)) for s in plan["steps"]}
    ask(a.project,["open","shot"]+["record"]*bool(a.clip)+["click"]*("click" in ops)+["login"]*bool(a.login),host=host)
    if any("click" in s for s in plan["steps"]) and not a.tour:
        raise ValueError("Review each click on the demo account, then pass --tour.")
    from playwright.sync_api import sync_playwright
    from tools.explore import guard, hostset, launch
    opts=dict(SCREENS["mobile"],locale=plan.get("locale","ar-KW"),accept_downloads=False,service_workers="block")
    def same(url):
        u=urlsplit(url)
        return u.scheme=="https" and u.hostname==host and not u.username and not u.password and u.port in (None,443)
    with sync_playwright() as pw:
        browser=launch(pw,3,headless=not a.login)
        if a.login:
            auth=browser.new_context(**opts)
            first=auth.new_page()
            first.goto(plan["url"],wait_until="domcontentloaded")
            input("Sign in manually with demo data. Return to the approved site, then press Enter here. ")
            if not same(first.url): raise ValueError("Return to the approved site before starting capture.")
            opts["storage_state"]=auth.storage_state()
            auth.close()
        ctx=browser.new_context(**opts)
        blocked=[]; guard(ctx,hostset([host]),blocked)
        page=ctx.new_page()
        page.set_default_timeout(12000)
        film=None
        try:
            page.goto(plan["url"],wait_until="domcontentloaded")
            if a.clip: film=Film(page,p/"clip.mp4","mobile")
            focus=None
            for step in plan["steps"]:
                if not same(page.url) or len(ctx.pages)!=1: raise ValueError("Unexpected navigation")
                op,value=next(iter(step.items()))
                if page.locator('input[type="password"]:visible').count():
                    raise ValueError("Login screen in recording context. Do not enter credentials.")
                if op=="see": page.locator(value).wait_for(state="visible")
                if op=="click": page.locator(value).click()
                if op=="hold": page.wait_for_timeout(value)
                if op=="focus":
                    focus=page.locator(value)
                    focus.wait_for(state="visible")
                if op=="shot":
                    target=p/(value+".png")
                    if target.exists(): raise ValueError("Duplicate shot id")
                    rect=point(focus.bounding_box(),page.viewport_size) if focus is not None else None
                    still(page,target)
                    if rect:
                        with (p/(value+".focus.json")).open("x",encoding="utf8") as j:
                            json.dump({"focus":rect,"sha256":hashlib.sha256(target.read_bytes()).hexdigest()},j)
                        focus=None
            if not same(page.url) or len(ctx.pages)!=1: raise ValueError("Unexpected navigation")
        finally:
            if film: film.stop()
            ctx.close()
            browser.close()
    return dict(source="mobile-web",origin=host,version=brand.get("version"),recorded=bool(a.clip),blocked=blocked)

OPS={"goto":"open","see":"open","expect":"open","hold":"open","scroll":"open","back":"open","focus":"open","shot":"shot","click":"click","press":"click","fill":"fill"}
KEYS=("Tab","Shift+Tab","Enter","Escape","Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","PageDown","PageUp","Home","End","Backspace")
HARM=re.compile(r"(?i)\b(buy|pay|checkout|place order|order now|purchase|submit|send|delete|remove|subscribe|confirm|log ?out|sign ?out)\b|شراء|اشتر|ادفع|الدفع|إتمام|أرسل|إرسال|ارسال|يرسل|حذف|احذف|إلغاء|تأكيد|تسجيل الخروج|اطلب الآن")

def fiction(v):
    """القيمة التي تُكتب في النموذج وهمية وواضحة الوهم: لا سرّ ولا بريد حقيقي ولا رقم يخصّ أحداً."""
    import backup
    from tools.explore import MAIL
    if not isinstance(v,str) or not v.strip() or len(v)>200: raise ValueError("قيمة fill نصّ قصير غير فارغ")
    if backup.leaks(v,backup.hidden()): raise ValueError("في قيمة fill ما يشبه سرّاً. اكتب قيمة وهمية")
    for m in re.findall(MAIL,v):
        if not re.search(r"(?i)@(.+\.)?example\.(org|com|net)$|\.(test|invalid)$",m): raise ValueError("بريد fill يكون تحت example.org")
    n=re.sub(r"\D","",v)
    if len(n)>=7 and not re.search(r"(\d)\1{4}",n): raise ValueError("رقم fill وهمي ظاهر مثل 0900000000")

def safe_journey(plan,hosts):
    """يفحص الخطة كلها قبل فتح المتصفّح. يرجّع (رابط البداية، الأفعال المطلوبة)."""
    from tools.explore import UNSAFE, clean_link, hostset, inside
    from urllib.parse import urljoin
    known=hostset(hosts); start=plan["url"]; steps=plan["steps"]
    def page(u):
        if not inside(u,known) or UNSAFE.search(u) or not clean_link(u): raise ValueError("رابط خارج الهدف، أو قد يغيّر شيئاً، أو فيه رمز: "+u[:80])
        return u
    page(start)
    if plan.get("screen","mobile") not in SCREENS: raise ValueError("screen: mobile أو desktop")
    if not isinstance(steps,list) or not 1<=len(steps)<=60: raise ValueError("الخطوات من ١ إلى ٦٠")
    shots=[]
    for n,step in enumerate(steps,1):
        try:
            if not isinstance(step,dict) or len(step)!=1 or next(iter(step)) not in OPS: raise ValueError("خطوة واحدة من: "+" ".join(OPS))
            op,v=next(iter(step.items()))
            text=lambda x:isinstance(x,str) and 0<len(x.strip())<=300
            if op=="goto":
                if not text(v) or not v.startswith("/") or v.startswith("//"): raise ValueError("goto مسار يبدأ بـ /")
                page(urljoin(start,v))
            elif op=="hold" and (type(v) is not int or not 100<=v<=10000): raise ValueError("hold بين 100 و10000 مللي ثانية")
            elif op=="scroll" and not (v in ("top","bottom") or text(v) or type(v) is int and 0<abs(v)<=20000): raise ValueError("scroll بكسل أو top أو bottom أو محدّد عنصر")
            elif op=="press" and v not in KEYS: raise ValueError("المفاتيح: "+" ".join(KEYS))
            elif op=="back" and v is not True: raise ValueError("back قيمته true")
            elif op=="shot": shots.append(slug(v))
            elif op in ("see","click","focus") and not text(v): raise ValueError(op+" يحتاج محدّد عنصر")
            elif op=="fill":
                if not isinstance(v,dict) or set(v)!={"on","value"} or not text(v["on"]): raise ValueError('fill: {"on": محدّد, "value": قيمة وهمية}')
                fiction(v["value"])
            elif op=="expect" and (not isinstance(v,dict) or not v or not set(v)<={"text","path","on"} or not all(map(text,v.values()))): raise ValueError('expect: {"text"} أو {"path"} أو {"on"}')
        except (ValueError,argparse.ArgumentTypeError) as e: raise ValueError(f"الخطوة {n}: {e}") from None
    if len(set(shots))!=len(shots): raise ValueError("اسم صورة مكرّر")
    return start,sorted({OPS[next(iter(s))] for s in steps}|{"open"})

def do(page,op,v,start,known):
    """ينفّذ خطوة. الخطأ برسالته هو سبب الفشل في التقرير."""
    from tools.explore import UNSAFE, inside, settle
    from urllib.parse import urljoin
    def one(q):
        e=page.locator(q).first; e.wait_for(state="visible"); return e
    def box(e):
        try: return point(e.bounding_box(),page.viewport_size)
        except ValueError: return None
    if op=="goto":
        r=page.goto(urljoin(start,v),wait_until="domcontentloaded",timeout=25000); settle(page)
        if r and r.status>=400: raise ValueError(f"ردّ {r.status}")
    elif op=="back":
        if page.evaluate("history.length")<2: raise ValueError("لا صفحة سابقة")
        page.go_back(wait_until="domcontentloaded"); settle(page)
        if page.url=="about:blank": raise ValueError("لا صفحة سابقة")
    elif op in ("see","focus"): return box(one(v))
    elif op=="hold": page.wait_for_timeout(v)
    elif op=="scroll":
        to=v if type(v) is int else None
        if v in ("top","bottom"): to=-10**6 if v=="top" else 10**6
        elif to is None:
            e=page.locator(v).first; e.wait_for(state="attached"); b=e.bounding_box()
            if not b: raise ValueError("العنصر غير ظاهر")
            to=round(b["y"]-page.viewport_size["height"]*.25)
        page.evaluate("""by=>new Promise(done=>{const H=document.documentElement.scrollHeight-innerHeight,a=scrollY,b=Math.max(0,Math.min(H,a+by)),T=Math.min(2600,Math.max(450,Math.abs(b-a)*.9)),t0=performance.now();
const f=t=>{const k=Math.min(1,(t-t0)/T),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;scrollTo({top:a+(b-a)*e,behavior:'instant'});k<1?requestAnimationFrame(f):done()};requestAnimationFrame(f)})""",to)
    elif op=="click":
        e=one(v); e.scroll_into_view_if_needed()
        d=e.evaluate("""e=>{const c=e.closest('a,button,[role=button],input,label,summary')||e,f=c.closest('form');return {text:(c.innerText||c.value||c.getAttribute('aria-label')||'').trim().slice(0,120),href:c.tagName==='A'&&c.getAttribute('href')?c.href:'',
send:!!f&&(c.type==='submit'||c.type==='image')&&(f.method||'get').toLowerCase()!=='get'}}""")
        if d["send"]: raise ValueError("زرّ يرسل نموذجاً، ولا نرسل")
        if HARM.search(d["text"]) and not (d["href"] and inside(d["href"],known) and not UNSAFE.search(d["href"])): raise ValueError("زرّ قد يرسل أو يشتري أو يحذف: «"+d["text"][:40]+"»")
        if d["href"].startswith("http") and (not inside(d["href"],known) or UNSAFE.search(d["href"])): raise ValueError("رابط خارج الهدف أو قد يغيّر شيئاً")
        at=box(e); e.click(); page.wait_for_timeout(200); settle(page,3); return at
    elif op=="press":
        if v in ("Enter","Space") and page.evaluate("()=>{const f=document.activeElement?.closest('form');return !!f&&(f.method||'get').toLowerCase()!=='get'}"): raise ValueError("المفتاح يرسل نموذجاً، ولا نرسل")
        page.keyboard.press(v); page.wait_for_timeout(200); settle(page,2)
    elif op=="fill":
        e=one(v["on"])
        if e.evaluate("e=>e.type==='password'||/one-time|cc-|current-password|new-password/.test(e.autocomplete||'')||/otp|card|cvv|cvc|iban|password/i.test(e.name+' '+e.id)"): raise ValueError("حقل كلمة سرّ أو رمز أو بطاقة، ولا نكتب فيه")
        at=box(e); e.click(); e.fill(""); e.press_sequentially(v["value"],delay=45); return at
    elif op=="expect":
        if "text" in v: one("body").get_by_text(v["text"]).first.wait_for(state="visible")
        if "on" in v: one(v["on"])
        if "path" in v and urlsplit(page.url).path.rstrip("/")!=v["path"].rstrip("/"): raise ValueError("المسار الآن "+urlsplit(page.url).path[:80])

def journey(plan,p,hosts,*,record=False,state=None,log=print):
    """يمشي الرحلة ويرجّع تقريرها: كل خطوة نجحت أو فشلت أو لم تُنفَّذ، ولماذا. تقف عند أول فشل."""
    from playwright.sync_api import sync_playwright
    from tools.explore import LOCAL, guard, hostset, inside, launch, mask, settle, show, wall
    start,_=safe_journey(plan,hosts); known=hostset(hosts); screen=plan.get("screen","mobile"); steps=plan["steps"]
    out=dict(source=screen+"-web",origin=urlsplit(start).hostname,screen=screen,steps=[],blocked=[],stopped="",video=None,ok=False)
    for n,s in enumerate(steps,1):
        op,v=next(iter(s.items())); out["steps"].append(dict(n=n,op=op,what=v["on"] if op=="fill" else v,ok=None,why="لم تُنفَّذ"))
    with sync_playwright() as pw:
        browser=launch(pw,SCREENS[screen]["device_scale_factor"]); film=None
        try:
            ctx=browser.new_context(**SCREENS[screen],locale=plan.get("locale","ar"),accept_downloads=False,service_workers="block",**({"storage_state":state} if state else {}))
            guard(ctx,known,out["blocked"]); page=ctx.new_page(); page.set_default_timeout(WAIT)
            try: r=page.goto(start,wait_until="domcontentloaded",timeout=25000); settle(page)
            except Exception as e: out["stopped"]="لم تفتح صفحة البداية: "+type(e).__name__; return out
            if not inside(page.url,known): out["stopped"]="صفحة البداية تحوّل خارج الموقع المأذون"; return out
            out["stopped"]=f"ردّ {r.status} من صفحة البداية" if r and r.status>=400 else "يحتاج المالك: "+wall(page) if wall(page) else ""
            if out["stopped"]: return out
            if record: film=Film(page,p/"journey.mp4",screen)
            begun=last=time.time(); gap=0 if out["origin"] in LOCAL else 1
            for row,s in zip(out["steps"],steps):
                op,v=next(iter(s.items())); t=time.time()
                if op in ("goto","click","back"): page.wait_for_timeout(max(0,round((last+gap-time.time())*1000))); last=time.time()       # تنقّل كل ثانية على الأكثر
                row["at"]=film.now() if film else round(t-begun,2)
                try:
                    if t-begun>LONGEST: raise ValueError("تجاوزت الرحلة أطول وقت")
                    if not inside(page.url,known): raise ValueError("خرج من الموقع المأذون")
                    if op=="shot": still(page,p/(v+".png")); row["shot"]=v+".png"
                    else:
                        at=do(page,op,v,start,known)
                        if at: row["point"]=at
                    if len(ctx.pages)!=1: raise ValueError("فتح نافذة أخرى")
                    if not inside(page.url,known): raise ValueError("خرج من الموقع المأذون")
                    row.update(ok=True,why="")
                except Exception as e:
                    m=str(e).split("Call log")[0].strip().split("\n")[0]
                    row.update(ok=False,why="لم يظهر العنصر أو لم يستجب خلال ٨ ثوانٍ" if "Timeout" in m else mask(m)[:200])
                row.update(ms=round((time.time()-t)*1000),url=show(page.url,start))
                stop=wall(page)
                if stop: out["stopped"]="يحتاج المالك: "+stop; row.update(ok=False,why=out["stopped"])            # لا صورة لشاشة دخول
                log(f'{row["n"]:>2} {"نجحت" if row["ok"] else "فشلت"} {op} {row["why"]}')
                if not row["ok"]:
                    out["stopped"]=out["stopped"] or f'الخطوة {row["n"]}: {row["why"]}'
                    if not stop and inside(page.url,known): still(page,p/f'fail-{row["n"]:02d}.png'); row["shot"]=f'fail-{row["n"]:02d}.png'
                    break
            out["ok"]=all(r["ok"] for r in out["steps"])
        finally:
            try:
                if film: out["video"]=film.stop()
            except ValueError as e: out.update(ok=False,stopped=out["stopped"] or str(e))
            finally: browser.close()
    return out

def walkthrough(a,p,brand):
    """الأمر journey: الإذن لكل فعل في الخطة قبل فتح المتصفّح."""
    plan=json.loads(Path(a.plan).read_text(encoding="utf-8-sig"))
    try: from access import allowed, find, load
    except ImportError: raise ValueError("access.py غير موجود، ولا رحلة بلا صلاحية") from None
    target=find(load(a.project),a.target); _,acts=safe_journey(plan,target["hosts"]); state=None
    entry=target.get("login",{}).get("method","none")!="none"
    for act in acts+["record"]*bool(a.record)+["login"]*entry:
        d=allowed(a.project,a.target,act)
        if not d.ok: raise ValueError(d.why)
    if entry:
        from tools import vault
        state=vault.load(a.project,a.target)
        if not state: raise ValueError("الهدف يحتاج دخولاً ولا جلسة محفوظة له: يحتاج المالك. راجع docs/Secrets.md")
    p.mkdir(mode=0o700)
    out=journey(plan,p,target["hosts"],record=a.record,state=state)
    return dict(out,target=a.target,version=brand.get("version"),recorded=bool(out["video"]))

def package(s):
    if str(s).startswith("https://"):
        u=urlsplit(s)
        if u.netloc!="play.google.com" or u.path!="/store/apps/details": raise ValueError("Invalid Play listing")
        ids=parse_qs(u.query).get("id",[])
        s=ids[0] if len(ids)==1 else ""
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+",s or ""):
        raise ValueError("Verify package in brand.json first.")
    return s

def android(a,p,brand):
    pkg=package(brand.get("package"))
    if not re.fullmatch("[a-zA-Z0-9._:-]+",a.serial): raise ValueError("Invalid serial")
    ask(a.project,{"store":["install"],"shot":["shot"],"clip":["record"]}[a.action],package=pkg)
    def adb(*args,t=20):
        result=subprocess.run(["adb","-s",a.serial,*args],capture_output=True,timeout=t)
        if result.returncode: raise ValueError("ADB failed. Check the device, authorization and command.")
        return result.stdout
    if a.action=="store":
        adb("shell","am","start","-a","android.intent.action.VIEW","-d","https://play.google.com/store/apps/details?id="+pkg,"-p","com.android.vending")
        print("Requested Google Play listing. Verify the publisher and install on the test device.")
        return
    def visible():
        lines=adb("shell","dumpsys","window","windows").decode(errors="ignore").splitlines()
        if not any("mCurrentFocus" in l and (" "+pkg+"/") in l for l in lines):
            full=adb("shell","dumpsys","window").decode(errors="ignore").splitlines()
            if not any("mCurrentFocus" in l and (" "+pkg+"/") in l for l in full):
                raise ValueError("Expected package is not confirmed in foreground. No usable capture.")
    data=adb("shell","dumpsys","package",pkg).decode(errors="ignore")
    version=re.search(r"\bversionName=([^\s]+)",data)
    if not version: raise ValueError("Package or version not found.")
    visible()
    if a.action=="shot":
        raw=adb("exec-out","screencap","-p")
        if not raw.startswith(b"\x89PNG\r\n\x1a\n"): raise ValueError("Invalid screenshot")
        (p/"screen.png").write_bytes(raw)
    else:
        remote="/sdcard/Studio-"+secrets.token_hex(10)+".mp4"
        try:
            adb("shell","screenrecord","--time-limit",str(a.seconds),remote,t=a.seconds+25)
            adb("pull",remote,str(p/"screen.mp4"),t=90)
        finally:
            adb("shell","rm","-f",remote) # only our own random temporary recording
    visible()
    return dict(source="android",package=pkg,version=version.group(1),recorded=a.action=="clip")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("project",type=slug)
    parser.add_argument("video",type=slug)
    sub=parser.add_subparsers(dest="platform",required=True)
    w=sub.add_parser("web")
    w.add_argument("plan")
    w.add_argument("--clip",action="store_true")
    w.add_argument("--login",action="store_true")
    w.add_argument("--tour",action="store_true",help="Permit reviewed demo clicks")
    j=sub.add_parser("journey")
    j.add_argument("plan")
    j.add_argument("--target",required=True,type=slug,help="معرّف الهدف في access.json")
    j.add_argument("--record",action="store_true",help="تسجيل الرحلة MP4")
    d=sub.add_parser("android")
    d.add_argument("serial")
    d.add_argument("action",choices=["store","shot","clip"])
    d.add_argument("--seconds",type=int,choices=range(1,91),default=12,metavar="1..90")
    a=parser.parse_args()
    project=project_dir(a.project)
    root=project/"videos"/a.video/"raw"
    if not root.is_dir(): raise ValueError("Run studio.py new first.")
    brand=json.loads((project/"brand.json").read_text(encoding="utf-8-sig"))
    now=datetime.now(timezone.utc)
    p=root/(now.strftime("%Y%m%dT%H%M%SZ")+"-"+secrets.token_hex(3))
    if a.platform!="journey" and not (a.platform=="android" and a.action=="store"): p.mkdir(mode=0o700)
    result=dict(web=web,journey=walkthrough,android=android)[a.platform](a,p,brand)
    if result is None: return
    result.update(time=now.isoformat(),privacy="unreviewed",verified=False,files=[])
    for f in sorted(p.iterdir()):
        if not f.is_file() or not f.stat().st_size: continue
        h=hashlib.sha256()
        with f.open("rb") as fd:
            for chunk in iter(lambda:fd.read(1048576),b""): h.update(chunk)
        result["files"].append(dict(file=f.name,sha256=h.hexdigest()))
    if not result["files"] and result.get("ok",True) or (result["recorded"] and not any(t["file"].endswith((".webm",".mp4")) for t in result["files"])):
        raise ValueError("Expected capture missing.")
    (p/"capture.json").write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding="utf-8")
    print("RAW / local review required:",p)
    if not result.get("ok",True): raise ValueError("توقّفت الرحلة. "+result["stopped"]+" · التقرير: "+str(p/"capture.json"))
if __name__=="__main__":
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    try: main()
    except (ValueError,FileNotFoundError,ModuleNotFoundError,KeyError,argparse.ArgumentTypeError) as err:
        sys.exit(str(err))
    except Exception as err:
        sys.exit("Capture stopped ("+type(err).__name__+"). Check setup locally. Discard unverified output.")
