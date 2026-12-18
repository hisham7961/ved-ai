"""One optional, fixed, non-sensitive voice test. No user text is read, no upload to Drive."""
import argparse,asyncio,datetime,importlib.util,json,math,shutil,subprocess,sys,tempfile
from pathlib import Path
from tools import voice,meter
SAMPLE="صباح الخير. هذي تجربة للصوت العربي في استوديو المحتوى."
VOICE="ar-AE-HamdanNeural"
def run():
    dest=meter.STATE/'voice-tests'
    if dest.resolve()!=dest.absolute():raise ValueError("Linked voice directory")
    dest.mkdir(parents=True,exist_ok=True)
    folder=Path(tempfile.mkdtemp(dir=dest,prefix="hamdan-"))
    async def request():
        return await asyncio.wait_for(voice.edge(SAMPLE,VOICE),timeout=55)
    audio,rows,raw=asyncio.run(request())
    if not audio:raise ValueError("No audio received")
    media=folder/"voice.mp3"
    media.write_bytes(audio)
    (folder/"raw-timing.json").write_text(json.dumps(raw or rows,ensure_ascii=False),encoding='utf8')
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(media)],timeout=10))
    duration=float(info['format']['duration'])
    if not 0<duration<90 or not any(s.get("codec_name")=="mp3" for s in info["streams"]):raise ValueError("Unexpected audio")
    pcm=subprocess.check_output(["ffmpeg","-loglevel","error","-xerror","-i",str(media),"-ac","1","-ar","16000","-f","s16le","-"],timeout=15)
    if not any(pcm):raise ValueError("Empty or completely silent sample")
    status="timing-review-needed"
    try:
        voice.export_cues(rows,duration,60,folder)
        status="files-ready-for-review"
    except (KeyError,TypeError,ValueError):
        pass
    print(json.dumps({"status":status,"voice":VOICE,"duration":duration,"audio":str(media),"cues":len(rows),"humanReview":"pending"},indent=2))
    return folder
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--send-approved",action="store_true",help="Only after approval to send the displayed test to the online voice service")
    args=parser.parse_args()
    missing=[b for b in ("ffprobe","ffmpeg") if not shutil.which(b)]
    if importlib.util.find_spec('edge_tts') is None:missing.append('edge-tts')
    print(VOICE,"+6%","-1Hz","·",SAMPLE,flush=True)
    if missing:sys.exit("Missing: "+", ".join(missing)+" · No request made")
    if not args.send_approved:
        print("Local preflight only. No text sent.")
        return
    try:run()
    except Exception as e:sys.exit("Voice test stopped: "+type(e).__name__+". Check package, connection and available voice. No paid fallback.")
if __name__=='__main__':main()
