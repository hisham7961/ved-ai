"""Add an existing approved MP3 to a silent cardgen render. New version, explicit timing review."""
import argparse,hashlib,json,math,subprocess,tempfile,sys
from pathlib import Path
from tools import draft
from studio import project_dir,slug

def combine(folder,source,take,version):
    folder=Path(folder)
    movie=folder/'export'/(slug(source)+'.mp4')
    qa=movie.with_suffix('.qa.json')
    audio=folder/'edit'/slug(take)/'voice.mp3'
    out=folder/'export'/(slug(version)+'.mp4')
    for f in [movie,qa,audio,out]:
        if f.resolve()!=f.absolute():raise ValueError('Use unlinked project files')
    if out.exists() or out.with_suffix('.qa.json').exists():raise ValueError('Choose a new version')
    meta=json.loads(qa.read_text(encoding='utf8'))
    if (meta.get('sha256')!=hashlib.sha256(movie.read_bytes()).hexdigest() or meta.get("technical")!="passed"
        or not meta.get("audioTrack","").startswith("silent")):raise ValueError("Select a verified silent cardgen export")
    v=next(s for s in draft.probe(movie)['streams'] if s['codec_type']=='video')
    length=float(v['duration'])
    speech=float(draft.probe(audio)['format']['duration'])
    if not (0<speech<=length<=181 and length-speech<=2.0):
        raise ValueError("Retiming required. Adjust card holds to leave 0..2 seconds after narration")
    pcm=subprocess.check_output(["ffmpeg","-loglevel","error","-xerror","-i",str(audio),"-ac","1","-ar","16000","-f","s16le","-"])
    if not any(pcm):raise ValueError('Narration is empty or silent')
    with tempfile.TemporaryDirectory(dir=out.parent) as t:
        tmp=Path(t)/'combined.mp4'
        subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-i',str(movie),'-i',str(audio),'-map','0:v:0','-map','1:a:0',
          '-map_metadata','-1','-c:v','copy','-af','apad','-t',str(length),'-ar','48000','-ac','2','-c:a','aac','-b:a','160k',
          '-movflags','+faststart',str(tmp)],check=True)
        result=draft.check(tmp,v['width'],v['height'],meta['fps'],length)
        result.update(audioTrack='voiceover',source=source,voiceDuration=speech,timingReview='pending')
        with out.open('xb') as handle:handle.write(tmp.read_bytes())
    with out.with_suffix('.qa.json').open('x',encoding='utf8') as handle:
        json.dump(result,handle,indent=2)
    return out
if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    p=argparse.ArgumentParser()
    for key in ['project','video','source','take','version']: p.add_argument(key,type=slug)
    p.add_argument('--timing-reviewed',action='store_true',required=True)
    a=p.parse_args()
    try:print(combine(project_dir(a.project)/'videos'/a.video,a.source,a.take,a.version))
    except (OSError,ValueError,KeyError,StopIteration,subprocess.CalledProcessError) as exc:sys.exit("Card voice check failed: "+str(exc))
