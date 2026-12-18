"""Render the shared React scene with local Chromium + FFmpeg. No Remotion imports."""
import os, subprocess
from playwright.sync_api import sync_playwright

def frames(work,props):
    from tools.reel import cmd
    # Some browser builds cannot decode H.264. Only the staged clip is transcoded.
    converted={}
    for x in props['scenes']:
        a=x['asset']
        if a['clip']:
            old=a['file']
            if old not in converted:
                target='proxy-'+str(len(converted))+'.webm'
                cmd('ffmpeg','-v','error','-i',work/'assets'/old,'-an','-c:v','libvpx-vp9','-deadline','realtime',
                    '-cpu-used','5','-crf','22','-b:v','0','-pix_fmt','yuv420p','-g','12',work/'assets'/target)
                converted[old]=target
            a['file']=converted[old]
    with sync_playwright() as pw:
        opts={'headless':True,'args':['--font-render-hinting=none','--disable-background-networking']}
        if os.getenv('STUDIO_CHROME'):opts['executable_path']=os.environ['STUDIO_CHROME']
        browser=pw.chromium.launch(**opts)
        try:
            page=browser.new_page(viewport={'width':1080,'height':1920},device_scale_factor=props['width']/1080)
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(work.as_uri()+'/') else r.abort())
            page.goto((work/'index.html').as_uri())
            page.evaluate('p=>window.start(p)',props)
            # Stop on actual browser text overflow before encoding.
            for row in props['scenes']:page.evaluate('f=>window.paint(f)',(row['cueStart']+row['cueEnd'])//2)
            args=['ffmpeg','-v','error','-f','image2pipe','-framerate',str(props['fps']),'-c:v','mjpeg','-i','-',
                  '-vf','scale=in_range=full:out_range=tv,format=yuv420p','-color_range','tv','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-threads','3',str(work/'silent.mp4')]
            with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
                try:
                    for i in range(props['frames']):
                        page.evaluate('f=>window.paint(f)',i)
                        enc.stdin.write(page.screenshot(type='jpeg',quality=96,timeout=25000))
                finally:enc.stdin.close()
                if enc.wait(timeout=180):raise ValueError('Could not encode local frames')
        except Exception as e:
            err=str(e).splitlines()[0][:200]
            if 'overflow:' in err or 'safe zone' in err:raise ValueError(err) from e
            raise ValueError('Local renderer failed. Check font, media and browser: '+type(e).__name__) from e
        finally:browser.close()
