"""Create a NEW local voice take and timing data from an approved, non-sensitive script."""
import argparse, asyncio, base64, http.client, json, math, os, re, subprocess, sys
from pathlib import Path

def captions(alignment):
    chars=alignment["characters"]
    a=alignment["character_start_times_seconds"]
    b=alignment["character_end_times_seconds"]
    if not len(chars)==len(a)==len(b): raise ValueError("Incomplete alignment")
    cues=[]
    start=0
    for i,c in enumerate(chars):
        if c in (".","!","?","؟","،","؛","\n") or i==len(chars)-1 or (c.isspace() and (i-start>=29 or b[i]-a[start]>=2.4)):
            phrase="".join(chars[start:i+1]).strip()
            if phrase: cues.append({"text":phrase,"startSec":a[start],"endSec":b[i]})
            start=i+1
    return cues

def eleven(text,voice,model):
    if not voice or not re.fullmatch("[A-Za-z0-9_-]{1,100}",voice): raise ValueError("Specify a valid voice ID")
    key=os.environ.get("ELEVENLABS_API_KEY")
    if not key: raise ValueError("Set the API key privately in your environment or use the MCP route.")
    body=json.dumps({"text":text,"model_id":model},ensure_ascii=False).encode("utf-8")
    c=http.client.HTTPSConnection("api.elevenlabs.io",timeout=120)
    try:
        c.request("POST","/v1/text-to-speech/"+voice+"/with-timestamps?output_format=mp3_44100_128",body=body,
                  headers={"Content-Type":"application/json","xi-api-key":key})
        response=c.getresponse()
        if response.status!=200: raise ValueError("Speech service returned HTTP "+str(response.status)+". Check usage before retrying.")
        obj=json.loads(response.read())
    finally: c.close()
    align=obj.get("alignment") or obj.get("normalized_alignment")
    audio=base64.b64decode(obj["audio_base64"],validate=True)
    try: timings=captions(align) if align else []
    except (TypeError,KeyError,ValueError): timings=[]
    return audio,timings,align

PAD=0.25

def tidy(rows):
    """Trim the fixed pad an engine adds to a reported sentence duration.

    Edge gives each sentence an offset plus a padded duration, so a sentence can
    end a few hundredths of a second after the next one starts. Pull that end
    back to the next start, which is where export_cues already puts the frame
    edge. A wider overlap is not padding, so it stays for export_cues to refuse."""
    for first,second in zip(rows,rows[1:]):
        overlap=first["endSec"]-second["startSec"]
        if 0<overlap<=PAD and first["startSec"]<second["startSec"]:
            first["endSec"]=second["startSec"]
    return rows

async def edge(text,voice):
    import edge_tts
    # aiohttp ignores the proxy environment variables, so a sandboxed or corporate
    # network needs it passed in. Absent one, this stays a direct connection.
    proxy=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy") or None
    request=edge_tts.Communicate(text,voice,rate="+6%",pitch="-1Hz",boundary="SentenceBoundary",proxy=proxy)
    audio=bytearray()
    timings=[]
    async for x in request.stream():
        if x["type"]=="audio": audio.extend(x["data"])
        if x["type"]=="SentenceBoundary":
            timings.append(dict(text=x["text"],startSec=x["offset"]/10000000,endSec=(x["offset"]+x["duration"])/10000000))
    return audio,tidy([dict(t) for t in timings]),timings

def frametime(t): 
    ms=round(t*1000)
    h,ms=divmod(ms,3600000)
    m,ms=divmod(ms,60000)
    s,ms=divmod(ms,1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

def export_cues(rows,duration,fps,folder):
    if not rows: raise ValueError("No timing events. Keep audio and align it separately.")
    end=0
    subs=[]
    for idx,c in enumerate(rows,1):
        a,b=float(c["startSec"]),float(c["endSec"])
        if not (math.isfinite(duration) and 0<=end<=a<b<=duration+0.15 and c["text"].strip()):
            raise ValueError("Check missing, overlapping, or late cues. Keep audio.")
        b=min(b,duration)
        if a>=b: raise ValueError("Empty cue")
        end=b
        c.update(startFrame=math.floor(a*fps),endFrameExclusive=math.ceil(b*fps))
        if idx>1:
            rows[idx-2]["endFrameExclusive"]=min(rows[idx-2]["endFrameExclusive"],c["startFrame"])
            if rows[idx-2]["endFrameExclusive"]<=rows[idx-2]["startFrame"]:
                raise ValueError("Merge very short cues before exporting frames.")
        subs.append(f"{idx}\n{frametime(a)} --> {frametime(b)}\n{c['text'].strip()}\n")
    (folder/"captions.srt").write_text("\n".join(subs),encoding="utf-8")
    (folder/"timings.json").write_text(json.dumps({"fps":fps,"duration":duration,"cues":rows},indent=2,ensure_ascii=False),encoding="utf-8")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("engine",choices=["eleven","edge"])
    p.add_argument("script",type=Path)
    p.add_argument("folder",type=Path)
    p.add_argument("--fps",type=int,choices=(24,25,30,50,60),default=60)
    p.add_argument("--voice")
    p.add_argument("--model",default="eleven_multilingual_v2")
    p.add_argument("--send-approved",action="store_true")
    a=p.parse_args()
    text=a.script.read_text(encoding="utf-8-sig").strip()
    if not text: raise ValueError("Empty script")
    if not a.send_approved: raise ValueError(f"Preview only. {len(text)} characters. No service contacted. Check budget and approve before --send-approved.")
    if a.folder.exists(): raise ValueError("Use a NEW take folder")
    a.folder.mkdir(parents=True)
    if a.engine=="edge": audio,rows,align=asyncio.run(edge(text,a.voice or "ar-AE-HamdanNeural"))
    else: audio,rows,align=eleven(text,a.voice,a.model)
    if not audio: raise ValueError("No audio. Check provider usage.")
    path=a.folder/"voice.mp3"
    path.write_bytes(audio)
    (a.folder/"raw-timing.json").write_text(json.dumps(align or rows,ensure_ascii=False),encoding="utf-8")
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))
    export_cues(rows,duration,a.fps,a.folder)
    print(f"Review voice, pronunciation and timing: {duration:.3f}s, {len(rows)} cues. With a 1s tail: {math.ceil((duration+1)*a.fps)} frames.")
if __name__=="__main__":
    try: main()
    except (ValueError,FileNotFoundError,ModuleNotFoundError) as e: sys.exit(str(e))
    except Exception as e: sys.exit("Could not finish ("+type(e).__name__+"). Inspect take and provider usage before retrying.")
