"""Git-safe checkpoints and original-file Google Drive delivery for Claude Code on the web.
No tokens are accepted as arguments. Optional REST path expects an external network secret.
"""
import argparse, datetime, hashlib, json, re, subprocess, sys
from pathlib import Path
from urllib import request, error, parse
import studio
from tools import meter

BASE="https://www.googleapis.com"
API=BASE+"/drive/v3/files"
FIELDS="id,name,mimeType,size,sha256Checksum,md5Checksum,parents,trashed,webViewLink"
TYPES={".mp4":"video/mp4",".png":"image/png",".jpg":"image/jpeg",".srt":"application/x-subrip",
       ".txt":"text/plain",".mp3":"audio/mpeg",".vtt":"text/vtt"}
CHUNK=4*1024*1024
def identifier(value):
    if not isinstance(value,str) or not re.fullmatch(r"[-_A-Za-z0-9]{6,200}",value):
        raise ValueError("Expected a Drive ID, not a link or token.")
    return value

def checkpoint(project):
    p=meter.ROOT/"studio-state"/studio.slug(project)
    if p.is_symlink() or p.parent.is_symlink(): raise ValueError("Unexpected link in state path.")
    (p/"receipts").mkdir(parents=True,exist_ok=True)
    studio.create(p/"MEMORY.md","# "+project+"\n\n## الهدف والسوق واللهجة\n\n## الروابط العامة والمميزات المثبتة\n\n## قرارات قابلة للحفظ في المستودع الخاص\n\n## آخر نسخة والخطوة القادمة\n\n## دروس الأداء")
    return p

def probe():
    p=studio.new("studio-test","connection")/"export"/"connection-v1.mp4"
    if not p.exists():
        subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-n","-f","lavfi","-i",
            "color=c=0x12454d:s=180x320:r=24:d=1","-f","lavfi","-i","anullsrc=r=48000:cl=stereo",
            "-t","1","-c:v","libx264","-threads","1","-pix_fmt","yuv420p","-c:a","aac","-movflags","+faststart",str(p)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(p),"-f","null","-"],check=True)
    return p

def describe(project,video,filename):
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}\.[a-z0-9]{1,5}",filename): raise ValueError("Use a short versioned filename, e.g. final-v01.mp4.")
    target=studio.project_dir(project)/"videos"/studio.slug(video)/"export"/filename
    dashboard=project=="studio-overview" and video=="dashboard" and re.fullmatch(r"studio-[0-9]{8}-[a-f0-9]{8}\.(html|json)",filename)
    backup=video=="studio-backup" and re.fullmatch(r"memory-[a-f0-9]{16}\.json",filename)
    types={".html":"text/html",".json":"application/json"} if dashboard else ({".json":"application/json"} if backup else TYPES)
    if target.suffix not in types or not target.is_file() or target.resolve()!=target.absolute():
        raise ValueError("Use a reviewed regular media file inside this video's export folder.")
    h=hashlib.sha256()
    md5=hashlib.md5(usedforsecurity=False)
    n=0
    with target.open("rb") as src:
        for part in iter(lambda:src.read(1024*1024),b""):
            h.update(part)
            md5.update(part)
            n+=len(part)
    if n<1: raise ValueError("Empty output.")
    info={"project":project,"video":video,"name":filename,"size":n,"mimeType":types[target.suffix],
          "sha256Checksum":h.hexdigest(),"md5Checksum":md5.hexdigest()}
    return target,info

def verify(info,remote,folder):
    folder=identifier(folder)
    fid=identifier(remote.get("id"))
    if remote.get("trashed") or remote.get("name")!=info["name"] or folder not in (remote.get("parents") or []):
        raise ValueError("Remote name, folder or status mismatch.")
    if str(remote.get("size"))!=str(info["size"]): raise ValueError("Missing or different remote byte count.")
    mime=remote.get("mimeType","")
    if mime.startswith("application/vnd.google-apps.") or (info["mimeType"]=="video/mp4" and mime!="video/mp4"):
        raise ValueError("Wrong Drive file type or automatic conversion.")
    verified=[]
    for k in ("sha256Checksum","md5Checksum"):
        if remote.get(k):
            if str(remote[k]).lower()!=info[k]: raise ValueError("Drive checksum mismatch.")
            verified.append(k)
    return {"fileId":fid,"folderId":folder,"verifiedBy":verified or ["name","parent","byteCount","fileId"],
            "status":"checksum-verified" if verified else "metadata-only",
            "view":"https://drive.google.com/file/d/"+fid+"/view"}

def save(info,remote,folder):
    receipt=verify(info,remote,folder)
    p=checkpoint(info["project"])/"receipts"/info["video"]
    if p.is_symlink() or p.parent.is_symlink(): raise ValueError("Invalid receipt destination.")
    p.mkdir(exist_ok=True)
    out=p/(info["name"]+".json")
    if out.exists():
        old=json.loads(out.read_text(encoding="utf-8"))
        if any(old.get(k)!=v for k,v in {**info,"fileId":receipt["fileId"],"folderId":folder}.items()):
            raise ValueError("This version already has a different receipt. Reconcile it before using a new version.")
        # Avoid treating a previous metadata-only receipt as a checksum verification.
        return old
    result={**info,**receipt,"checkedAt":datetime.datetime.now(datetime.timezone.utc).isoformat()}
    with out.open("x",encoding="utf-8") as f: json.dump(result,f,indent=2)
    return result

class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None

def call(method,url,data=None,headers=None):
    u=parse.urlsplit(url)
    if u.scheme!="https" or u.netloc!="www.googleapis.com" or not u.path.startswith(("/drive/v3/files","/upload/drive/v3/files")):
        raise ValueError("Unexpected Drive endpoint.")
    req=request.Request(url,data=data,method=method,headers=headers or {})
    try:
        reply=request.build_opener(NoRedirect()).open(req,timeout=90)
    except error.HTTPError as exc:
        if exc.code!=308:
            exc.close()
            raise ValueError(f"Drive returned HTTP {exc.code}. Check authorization and remote state before retrying.") from None
        reply=exc
    with reply:
        b=reply.read(2*1024*1024)
        return reply.status,reply.headers,json.loads(b) if b and reply.status!=308 else {}

def get(fileid,fields=FIELDS):
    _,_,data=call("GET",API+"/"+identifier(fileid)+"?"+parse.urlencode({"fields":fields,"supportsAllDrives":"true"}))
    return data

def existing(folder,info):
    q=f"'{identifier(folder)}' in parents and trashed = false and name = '{info['name']}'"
    params=dict(q=q,fields="nextPageToken,incompleteSearch,files("+FIELDS+")",pageSize=10,
                supportsAllDrives="true",includeItemsFromAllDrives="true")
    _,_,res=call("GET",API+"?"+parse.urlencode(params))
    entries=res.get("files",[])
    if res.get("nextPageToken") or res.get("incompleteSearch") or len(entries)>1:
        raise ValueError("Ambiguous Drive listing. Resolve duplicate names first.")
    if entries:
        checked=verify(info,entries[0],folder)
        if checked["status"]!="checksum-verified": raise ValueError("Existing file needs content verification.")
        return entries[0]

def upload(path,info,folder):
    meta=get(folder,"id,mimeType,trashed,shared,capabilities(canAddChildren),permissions(type)")
    if meta.get("mimeType")!="application/vnd.google-apps.folder" or meta.get("trashed") or not meta.get("capabilities",{}).get("canAddChildren"):
        raise ValueError("Choose a writable private folder.")
    if meta.get("shared") is not False or any(p.get("type") in ("anyone","domain") for p in meta.get("permissions",[])):
        raise ValueError("REST uploads require a verified unshared folder in My Drive.")
    found=existing(folder,info)
    if found: return found
    target=BASE+"/upload/drive/v3/files?uploadType=resumable&fields=id&supportsAllDrives=true"
    data=json.dumps(dict(name=info["name"],mimeType=info["mimeType"],parents=[folder])).encode()
    _,headers,_=call("POST",target,data,{"Content-Type":"application/json; charset=UTF-8",
        "X-Upload-Content-Type":info["mimeType"],"X-Upload-Content-Length":str(info["size"])})
    url=headers.get("Location","")
    if not url.startswith(BASE+"/upload/drive/v3/files?"): raise ValueError("Unexpected upload location.")
    start=0
    n=info["size"]
    with path.open("rb") as f:
        while start<n:
            f.seek(start)
            piece=f.read(min(n-start,CHUNK))
            if not piece: raise ValueError("Source file changed.")
            end=start+len(piece)-1
            code,heads,body=call("PUT",url,piece,{"Content-Type":info["mimeType"],"Content-Range":f"bytes {start}-{end}/{n}"})
            if code in (200,201) and end+1==n:
                return get(body.get("id"))
            ack=re.fullmatch(r"bytes=0-([0-9]+)",heads.get("Range",""))
            if code!=308 or not ack or not start<=int(ack[1])<=end: raise ValueError("Unconfirmed upload. Check Drive before retry.")
            start=int(ack[1])+1
    raise ValueError("No final acknowledgment. Check Drive before retry.")

def main():
    parser=argparse.ArgumentParser(description="Cloud studio file handoff")
    sub=parser.add_subparsers(dest="action",required=True)
    sub.add_parser("probe")
    for action in ("init","prepare","confirm","send"):
        p=sub.add_parser(action)
        p.add_argument("project",type=studio.slug)
        if action=="init": continue
        p.add_argument("video",type=studio.slug)
        p.add_argument("filename")
        if action in ("send","confirm"): p.add_argument("--folder",required=True,type=identifier)
        if action=="confirm": p.add_argument("--metadata",required=True,type=Path)
        if action=="send": p.add_argument("--reviewed",action="store_true",required=True)
    a=parser.parse_args()
    if a.action=="init":
        studio.initialize(a.project)
        print(checkpoint(a.project)/"MEMORY.md")
        return
    if a.action=="probe":
        probe()
        path,info=describe("studio-test","connection","connection-v1.mp4")
    else: path,info=describe(a.project,a.video,a.filename)
    if a.action in ("prepare","probe"):
        print(json.dumps({"local":str(path),"upload":info,"folderPath":"Content Studio/"+info["project"]+"/"+info["video"]},indent=2))
        return
    prior=meter.ROOT/"studio-state"/a.project/"receipts"/a.video/(a.filename+".json")
    if prior.exists():
        old=json.loads(prior.read_text(encoding="utf-8"))
        if old.get("sha256Checksum")!=info["sha256Checksum"] or old.get("folderId")!=a.folder:
            raise ValueError("Receipt conflict. Use a new version or verify the original folder.")
    if a.action=="confirm":
        if not a.metadata.resolve().is_relative_to(meter.STATE.resolve()) or a.metadata.suffix!=".json":
            raise ValueError("Store the unmodified Drive metadata JSON under .studio-local/")
        remote=json.loads(a.metadata.read_text(encoding="utf-8-sig"))
    elif prior.exists():
        remote=get(old.get("fileId"))
    else:
        remote=upload(path,info,a.folder)
    print(json.dumps(save(info,remote,a.folder),indent=2))

if __name__=="__main__":
    from tools import runs; runs.start(__file__)
    try: main()
    except (ValueError,argparse.ArgumentTypeError) as e: sys.exit(str(e))
    except Exception as e:
        sys.exit("Stopped ("+type(e).__name__+"). Check prerequisites and remote state. Never paste tokens, private responses or session URLs.")
