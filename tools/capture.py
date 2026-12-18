"""Local capture helpers. Use only with a dedicated demo device/account on approved projects."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import argparse, hashlib, json, re, secrets, subprocess, sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio import slug, project_dir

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

def web(a,p,brand):
    plan=json.loads(Path(a.plan).read_text(encoding="utf-8-sig"))
    host=safe_plan(plan,brand)
    if any("click" in s for s in plan["steps"]) and not a.tour:
        raise ValueError("Review each click on the demo account, then pass --tour.")
    from playwright.sync_api import sync_playwright
    opts=dict(viewport={"width":360,"height":640},device_scale_factor=3,is_mobile=True,
              has_touch=True,locale=plan.get("locale","ar-KW"),accept_downloads=False,service_workers="block")
    def same(url):
        u=urlsplit(url)
        return u.scheme=="https" and u.hostname==host and not u.username and not u.password and u.port in (None,443)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=not a.login)
        if a.login:
            auth=browser.new_context(**opts)
            first=auth.new_page()
            first.goto(plan["url"],wait_until="domcontentloaded")
            input("Sign in manually with demo data. Return to the approved site, then press Enter here. ")
            if not same(first.url): raise ValueError("Return to the approved site before starting capture.")
            opts["storage_state"]=auth.storage_state()
            auth.close()
        if a.clip:
            opts.update(record_video_dir=str(p),record_video_size={"width":1080,"height":1920})
        ctx=browser.new_context(**opts)
        def guard(route):
            req=route.request
            if req.is_navigation_request() and not same(req.url): route.abort()
            else: route.continue_()
        ctx.route("**/*",guard)
        page=ctx.new_page()
        page.set_default_timeout(12000)
        try:
            page.goto(plan["url"],wait_until="domcontentloaded")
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
                    page.screenshot(path=str(target),full_page=False,animations="disabled")
                    if rect:
                        with (p/(value+".focus.json")).open("x",encoding="utf8") as j:
                            json.dump({"focus":rect,"sha256":hashlib.sha256(target.read_bytes()).hexdigest()},j)
                        focus=None
            if not same(page.url) or len(ctx.pages)!=1: raise ValueError("Unexpected navigation")
        finally:
            ctx.close()
            browser.close()
    return dict(source="mobile-web",origin=host,version=brand.get("version"),recorded=bool(a.clip))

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
    if not (a.platform=="android" and a.action=="store"): p.mkdir(mode=0o700)
    result=web(a,p,brand) if a.platform=="web" else android(a,p,brand)
    if result is None: return
    result.update(time=now.isoformat(),privacy="unreviewed",verified=False,files=[])
    for f in sorted(p.iterdir()):
        if not f.is_file() or not f.stat().st_size: continue
        h=hashlib.sha256()
        with f.open("rb") as fd:
            for chunk in iter(lambda:fd.read(1048576),b""): h.update(chunk)
        result["files"].append(dict(file=f.name,sha256=h.hexdigest()))
    if not result["files"] or (result["recorded"] and not any(t["file"].endswith((".webm",".mp4")) for t in result["files"])):
        raise ValueError("Expected capture missing.")
    (p/"capture.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
    print("RAW / local review required:",p)
if __name__=="__main__":
    try: main()
    except (ValueError,FileNotFoundError,ModuleNotFoundError,KeyError,argparse.ArgumentTypeError) as err:
        sys.exit(str(err))
    except Exception as err:
        sys.exit("Capture stopped ("+type(err).__name__+"). Check setup locally. Discard unverified output.")
