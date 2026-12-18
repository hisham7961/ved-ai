import copy,json,sys,shutil,tempfile,subprocess,unittest
from pathlib import Path
from unittest.mock import patch
import board,cloud,creative,handoff,studio
from tools import meter,draft
FILE=Path(__file__).resolve().parents[1]/'examples/creative-example.json'
class Creative(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup)
        self.r=Path(t.name).resolve()
        for k,v in [('ROOT',self.r),('STATE',self.r/'.studio-local')]:
            c=patch.object(meter,k,v);c.start();self.addCleanup(c.stop)
        self.spec=json.loads(FILE.read_text(encoding='utf8'))
        self.g=self.spec['comparisons'][0]
    def test_arabic(self):
        self.assertEqual(creative.hook(self.spec['hooks'][0]),{'words':7,'seconds':2.8,'notes':[]})
        self.assertEqual(creative.words('تكلفة ١٢٫٥ دينار مع QR؟'),['تكلفة','١٢٫٥','دينار','مع','QR'])
        self.assertIn('غيّرت',creative.plan(self.spec)['scenes'][0]['caption'])
        self.assertTrue(creative.hook('أهلاً وسهلاً بالجميع')['notes'])
        with self.assertRaises(ValueError): creative.hook('؟')
    def test_times_and_options(self):
        self.assertEqual(creative.plan(self.spec)['screenSeconds'],20)
        for change in [dict(selected=0),dict(selected=2),dict(wpm=0),dict(hooks=['أ','ب','أ'])]:
            with self.assertRaises(ValueError):creative.plan({**self.spec,**change})
    def test_median(self):
        self.assertEqual(creative.compare(self.g)['multiple'],6)
        self.g['baseline']+= [self.g['baseline'][0],self.g['item'],dict(channel='TikTok',views=500000,url='https://example.org/tt',organic=True)]
        self.assertEqual(creative.compare(self.g)['n'],5)
        self.g['baseline'][0]['organic']=False
        self.assertIsNone(creative.compare(self.g)['multiple'])
    def test_unavailable_metrics(self):
        for s in self.g['baseline']:s['views']=0
        self.assertIsNone(creative.compare(self.g)['multiple'])
        self.g['item']['organic']=False
        self.assertIsNone(creative.compare(self.g)['multiple'])
    def test_backup_roundtrip(self):
        b=board.init('menu','قائمة').parent
        board.write(b/"STYLE.md","لهجة شامية")
        board.write(b/".env","not intended for export")
        z=handoff.pack("menu")
        self.assertNotIn('not intended',z.read_text())
        self.assertEqual(cloud.describe('menu','studio-backup',z.name)[1]["mimeType"],"application/json")
        self.assertEqual(board.project_data('menu')['videos'],[])
        with self.assertRaises(ValueError): handoff.restore("menu",z)
        b.rename(b.parent/"old")
        handoff.restore("menu",z)
        self.assertEqual((b/"STYLE.md").read_text(encoding="utf8"),"لهجة شامية")
        with self.assertRaises(ValueError):handoff.read_snapshot("other",z)
        z.write_bytes(z.read_bytes()+b" ")
        with self.assertRaises(ValueError):handoff.read_snapshot("menu",z)
    def test_guards(self):
        for n in ['../file','work/../../data','work/1.py','receipts/studio-backup/key.json','.env','client.mp4','work\\\\bad.json']:
            self.assertFalse(handoff.filesafe(n))
        board.init("studio-demo")
        self.assertEqual(board.collect()["projects"],[])
    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg needed')
    def test_silent_real_renderer(self):
        p=studio.new('menu','a')
        spec=self.spec;spec.update(visualReview=True,example=False,font="Noto Sans Arabic")
        spec['scenes']=spec['scenes'][:2]
        for s in spec['scenes']:s.update(hold=1,privacyOK=True,rightsOK=True,file='test.png')
        subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=c=0x254D55:s=360x640:r=30:d=1','-frames:v','1','-threads','1',str(p/'clean/test.png')],check=True)
        spec['scenes'][1]['privacyOK']=False
        with self.assertRaises(ValueError):creative.silent_cut(p,spec,creative.plan(spec),'take')
        spec['scenes'][1].update(privacyOK=True,claim='ميزة تجريبية')
        with self.assertRaises(ValueError):creative.silent_cut(p,spec,creative.plan(spec),'take')
        spec['scenes'][1].update(verified=True,evidence='demo-only')
        cut=creative.silent_cut(p,spec,creative.plan(spec),'take')
        with self.assertRaises(FileExistsError):creative.silent_cut(p,spec,creative.plan(spec),'take')
        out,r=draft.render(p,json.loads(cut.read_text()),'preview',False)
        self.assertAlmostEqual(r['duration'],2)
        pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(out),'-map','0:a','-f','s16le','-'])
        self.assertTrue(pcm)
        self.assertFalse(any(pcm))

    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg needed')
    def test_eleven_check_fixtures(self):
        import check_voice
        signal=subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=1.0','-f','mp3','-'])
        import os
        def fake(text,name,model):
            self.assertEqual(name,'test-sample')
            self.assertEqual(text,check_voice.SAMPLE)
            n=len(text)
            return signal,dict(characters=list(text),character_start_times_seconds=[.1+i*.8/n for i in range(n)],
                character_end_times_seconds=[.1+(i+1)*.8/n for i in range(n)]),None
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'test-key'}),patch.object(check_voice.voice,"synth",fake),patch('builtins.print'):
            folder=check_voice.run('test-sample')
        for n in ['voice.mp3','captions.srt','raw-timing.json','timings.json']:
            self.assertTrue((folder/n).exists())
        self.assertEqual(json.loads((folder/'timings.json').read_text())['cues'][0]['startFrame'],6)
    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg needed')
    def test_voiced_card_render(self):
        import voice_card,hashlib
        p=studio.new('cards','test')
        clip=p/'export'/'base.mp4'
        take=p/'edit'/'take-01'
        take.mkdir()
        subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=blue:s=270x480:r=30:d=2','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','2','-pix_fmt','yuv420p','-c:v','libx264','-c:a','aac',str(clip)],check=True)
        meta=dict(sha256=hashlib.sha256(clip.read_bytes()).hexdigest(),fps=30,technical='passed',audioTrack='silent placeholder')
        clip.with_suffix('.qa.json').write_text(json.dumps(meta))
        for length in [3,1.5]:
            subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','sine=frequency=440:duration='+str(length),str(take/'voice.mp3')],check=True)
            if length==3:
                with self.assertRaises(ValueError):voice_card.combine(p,'base','take-01','voiced')
        out=voice_card.combine(p,'base','take-01','voiced')
        self.assertTrue(out.is_file())
        self.assertEqual(meta['sha256'],hashlib.sha256(clip.read_bytes()).hexdigest())
        with self.assertRaises(ValueError):voice_card.combine(p,'base','take-01','voiced')
