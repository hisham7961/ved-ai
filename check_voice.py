"""Read-only ElevenLabs checks by default. No key values in the report."""
import argparse, json, os, shutil, sys, uuid
import cost
from tools import voice,meter
SAMPLE='غيّرت السعر، شو شاف الزبون؟ افتح المنيو من موبايل تاني.'

def run(vid=None,model=None):
    p=meter.STATE/'voice-tests'/('eleven-'+uuid.uuid4().hex[:10])
    result=voice.generate(p,[SAMPLE],vid,model,True)
    print(json.dumps(result,ensure_ascii=False))
    return p

def main():
    p=argparse.ArgumentParser(description=__doc__)
    action=p.add_mutually_exclusive_group()
    action.add_argument('--voices',action='store_true')
    action.add_argument('--balance',action='store_true')
    action.add_argument('--send-approved',action='store_true',help='Generate the displayed sample once using subscription credits')
    p.add_argument('--search',default='')
    p.add_argument('--voice')
    p.add_argument('--model',choices=voice.MODELS)
    a=p.parse_args()
    if a.voices:report=voice.available(a.search)
    elif a.balance:
        report=voice.balance()
        cost.remember(report)      # الحارس في tools/voice.py يقارن بهذه القراءة
    elif a.send_approved:
        run(a.voice,a.model)
        return
    else:
        report=dict(provider=voice.PROVIDER,model=voice.model_id(a.model),sample=SAMPLE,
            keyConfigured=bool(os.environ.get('ELEVENLABS_API_KEY','').strip()),
            selection='per-project',
            missing=[k for k in ('ffmpeg','ffprobe') if not shutil.which(k)],network=False)
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=='__main__':
    from tools import runs; runs.start(__file__)
    try:main()
    except (ValueError,OSError) as e:sys.exit(str(e))
    except Exception as e:sys.exit('ElevenLabs check stopped: '+type(e).__name__)
