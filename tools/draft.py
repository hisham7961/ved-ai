"""Local draft with approved real stills/clips and burned Arabic captions. No API required."""
import argparse, hashlib, json, math, re, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio import project_dir, slug

def probe(file):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(file)]))

def asset(root,name,allowed):
    p=(root/name).resolve()
    if not p.is_relative_to(root.resolve()) or p.suffix.lower() not in allowed or not p.is_file():
        raise ValueError("Missing asset or file outside the assigned folder.")
    return p

def check(file,w,h,fps,total):
    info=probe(file)
    v=next(s for s in info["streams"] if s["codec_type"]=="video")
    a=next(s for s in info["streams"] if s["codec_type"]=="audio")
    from fractions import Fraction
    if (v["width"],v["height"],v["codec_name"],v["pix_fmt"],Fraction(v["avg_frame_rate"]))!=(w,h,"h264","yuv420p",fps):
        raise ValueError("Video stream does not match target")
    if a["codec_name"]!="aac" or a["sample_rate"]!="48000" or a["channels"]!=2: raise ValueError("Unexpected audio")
    if any(abs(float(s["duration"])-total)>max(.12,2/fps) for s in (a,v)): raise ValueError("Duration mismatch")
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(file),"-f","null","-"],check=True)
    digest=hashlib.sha256()
    with file.open("rb") as f:
        for part in iter(lambda:f.read(1024*1024),b""):digest.update(part)
    return {"width":w,"height":h,"fps":fps,"duration":total,"sha256":digest.hexdigest(),"technical":"passed","humanReview":"pending"}

def render(folder,plan,name,full):
    edit=folder/"edit"
    voice=asset(edit,plan["voice"],{".mp3",".m4a",".wav"})
    srt=asset(edit,plan["captions"],{".srt"})
    text=srt.read_text(encoding="utf-8-sig")
    font=plan.get("font","IBM Plex Sans Arabic")          # Cairo مع libass يُسقط الأحرف المنفردة: أ و ل ع (٢٠٢٦-١٢-٢٤)
    if font=="Cairo" and re.search("[؀-ۿ]",text): raise ValueError("Cairo drops lone Arabic letters in burned captions. Use IBM Plex Sans Arabic")
    if not re.fullmatch(r"[A-Za-z0-9 -]{1,50}",font): raise ValueError("Use a locally installed font family")
    if not plan.get("shots") or len(plan["shots"])>60: raise ValueError("Select 1 to 60 clean shots")
    info=probe(voice)
    duration=float(info["format"]["duration"])
    if not any(s["codec_type"]=="audio" for s in info["streams"]) or not 0<duration<1800: raise ValueError("Check narration file")
    tail=float(plan.get("tail",1))
    if not 0<=tail<=5: raise ValueError("Tail must be 0..5 seconds")
    w,h,fps=(1080,1920,60) if full else (540,960,30)
    frames=math.ceil((duration+tail)*fps)
    total=frames/fps
    times=re.findall(r"(\d\d):(\d\d):(\d\d),(\d{3})\s+-->\s+(\d\d):(\d\d):(\d\d),(\d{3})",text)
    def t(parts):
        hr,mi,s,ms=map(int,parts)
        return hr*3600+mi*60+s+ms/1000
    last=0
    if not times: raise ValueError("Expected valid SRT with timings")
    for match in times:
        a,b=t(match[:4]),t(match[4:])
        if not (last<=a<b<=total+.04): raise ValueError("Check subtitle times")
        last=b
    out=folder/"export"/(slug(name)+".mp4")
    if out.exists() or out.with_suffix(".qa.json").exists(): raise ValueError("Choose a new output name")
    cmd=["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-n","-filter_complex_threads","2"]
    filters=[]
    inputs=[]
    shots=plan["shots"]
    prev=0
    for i,s in enumerate(shots):
        if s.get("privacyOK") is not True or s.get("rightsOK") is not True: raise ValueError("Review each clean shot for privacy and rights first")
        path=asset(folder/"clean",s["file"],{".png",".jpeg",".jpg",".mp4",".mov",".webm"})
        end=frames if i==len(shots)-1 else round(float(s["until"])*fps)
        if not prev<end<=frames: raise ValueError("Increasing absolute shot endpoints required")
        count=end-prev
        prev=end
        if path.suffix.lower() in (".jpg",".jpeg",".png"):
            cmd+=["-loop","1","-framerate",str(fps),"-t",str((count+1)/fps),"-i",str(path)]
        else:
            start=float(s.get("from",0))
            source=probe(path)
            v=next(st for st in source["streams"] if st["codec_type"]=="video")
            length=float(v.get("duration") or source["format"]["duration"])
            if not (0<=start and start+count/fps<=length+0.02): raise ValueError("Source clip too short for planned shot")
            cmd+=["-ss",str(start),"-t",str((count+1)/fps),"-i",str(path)]
        scale=2 if full else 1
        filters.append(f"[{i}:v]fps={fps},trim=end_frame={count},setpts=PTS-STARTPTS,scale={464*scale}:{628*scale}:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,pad={w}:{h}:(ow-iw)/2:{46*scale}:color=0x102831,format=yuv420p[v{i}]")
        inputs.append(f"[v{i}]")
    cmd+=["-i",str(voice)]
    fonts=Path(__file__).resolve().parents[1]/"motion/fonts"
    subs="subtitles=filename=cues.srt:"+(f"fontsdir={fonts}:" if any(fonts.glob("*.ttf")) and re.fullmatch(r"[\w./-]+",str(fonts)) else "")+"force_style='FontName="+font+",FontSize=16,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00102028,Outline=1,Shadow=0,MarginV=50,MarginL=10,MarginR=10,Alignment=2'"
    filters.append("".join(inputs)+f"concat=n={len(inputs)}:v=1:a=0,{subs}[out]")
    filters.append(f"[{len(inputs)}:a]aresample=48000,apad,atrim=duration={total}[sound]")
    cmd+=["-filter_complex",";".join(filters),"-map","[out]","-map","[sound]","-map_metadata","-1","-fps_mode","cfr","-r",str(fps),
          "-c:v","libx264","-g",str(2*fps),"-preset","veryfast","-threads","3","-crf","18","-pix_fmt","yuv420p",
          "-c:a","aac","-ar","48000","-ac","2","-b:a","128k","-maxrate:v","20M","-bufsize:v","24M","-movflags","+faststart","-t",str(total),str(out.resolve())]
    with tempfile.TemporaryDirectory() as scratch:
        (Path(scratch)/"cues.srt").write_text(text,encoding="utf-8")
        subprocess.run(cmd,cwd=scratch,check=True)
    verdict=check(out,w,h,fps,total)
    out.with_suffix(".qa.json").write_text(json.dumps(verdict,indent=2),encoding="utf-8")
    return out,verdict

if __name__=="__main__":
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    p=argparse.ArgumentParser()
    p.add_argument("project",type=slug)
    p.add_argument("video",type=slug)
    p.add_argument("name",type=slug)
    p.add_argument("--full",action="store_true")
    p.add_argument("--plan",default="cut.json")
    a=p.parse_args()
    folder=project_dir(a.project)/"videos"/a.video
    try:
        plan=json.loads(asset(folder/"edit",a.plan,{".json"}).read_text(encoding="utf-8-sig"))
        print(*render(folder,plan,a.name,a.full))
    except Exception as e: sys.exit("Review draft inputs or failed output: "+str(e))
