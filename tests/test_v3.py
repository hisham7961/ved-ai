import contextlib, copy, io, json, os, shutil, subprocess, tempfile, unittest
from pathlib import Path
from unittest.mock import patch, AsyncMock
import atelier as lab
import board, handoff, studio
from tools import capture, meter, reel, review3, voice

ROOT=Path(__file__).resolve().parents[1]

class Production(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.r=Path(tmp.name).resolve()
        for k,v in [('ROOT',self.r),('STATE',self.r/'.studio-local')]:
            m=patch.object(meter,k,v)
            m.start()
            self.addCleanup(m.stop)
        shutil.copytree(ROOT/'google-app',self.r/'google-app')
        self.p=board.init('menu').parent
        self.folder=studio.new('menu','latte')
        self.media=lab.media('menu')
        self.media.mkdir()
        self.font=self.media/'font.ttf'
        self.font.write_bytes(b'test-font')
        self.file=self.media/'button.png'
        self.file.write_bytes(b'stub')
        self.brand=dict(op='brand',name='اختبار',build='one',colors=['#271353','#86F5DD'],audience='أصحاب المقاهي',
            dialect='عربية',reviewed=True,font='font.ttf')
        self.shot=dict(op='shot',id='edit',feature='تعديل السعر',proof='مثال',file='button.png',build='one',
            seen=lab.today(),focus=[.1,.3,.5,.12],rightsOK=True,privacyOK=True)
        self.idea=dict(op='idea',id='latte',title='تغيير سعر كوب اللاتيه',market='تجربة',angle='ابدأ بالمشكلة',
            seen=lab.today(),kind='question',evidence='تجربة')
        self.hooks=['سعر اللاتيه تغيّر؟','راجع لوحة المقهى.','شو بيشوف الزبون؟']
        self.spec=dict(hooks=self.hooks,selected=1,reviewedHooks=[1,2,3],why='سؤال',idea='latte',visualReview=True,
          scenes=[dict(line=t,visual='تعديل السعر',shot='edit',title='قهوة',hold=1,privacyOK=True,rightsOK=True)
                  for t in [self.hooks[0],'راقب السعر.']])
        self.specfile=self.folder/'edit/creative.json'
        board.write(self.specfile,self.spec)
        with patch('tools.draft.probe',return_value={'streams':[dict(codec_type='video',width=540,height=960)]}):
            lab.update('menu',[self.brand,self.shot,self.idea])
    def plan(self,key='cut',d=None):
        d=lab.load('menu') if d is None else d
        r=reel.plan(d,'latte',key)
        lab.save(d)
        return r
    def test_private_and_restorable(self):
        self.plan()
        z=handoff.pack('menu')
        data=handoff.read_snapshot('menu',z)
        self.assertIn('production.json',data)
        self.assertNotIn('button.png',data)
        self.p.rename(self.r/'original')
        handoff.restore('menu',z)
        self.assertEqual(lab.load('menu')['runs']['cut']['frames'],60)
        board.init('second')
        self.assertFalse(lab.load('second')['shots'])
        with contextlib.redirect_stdout(io.StringIO()):board.build()
        html=(meter.STATE/'dashboard.html').read_text()
        self.assertIn('تعديل السعر',html)
        self.assertNotIn('button.png',html)
        self.assertNotIn(lab.sha(self.font),html)
    def test_reject_cross_project_snapshot(self):
        z=handoff.pack('menu')
        obj=json.loads(z.read_text())
        other=json.loads(obj['files']['production.json'])
        other['project']='elsewhere'
        obj['files']['production.json']=json.dumps(other)
        with self.assertRaises(ValueError):handoff.validate(obj,'menu')
    def test_concurrent_state_and_bad_batch(self):
        old=lab.load('menu')
        lab.update('menu',[dict(self.brand,build='two')])
        with self.assertRaises(ValueError):lab.save(old)
        with self.assertRaises(ValueError):lab.update('menu',[self.brand,{'op':'wrong','id':'bad'}])
        self.assertEqual(lab.load('menu')['brand']['build'],'two')
    def test_asset_integrity(self):
        self.file.write_bytes(b'changed')
        self.assertEqual(lab.dashboard('menu')['shots'][0]['status'],'changed')
        with self.assertRaises(ValueError):self.plan()
        self.file.unlink()
        self.assertEqual(lab.dashboard('menu')['shots'][0]['status'],'missing')
        with patch('together.on',lambda:True):self.assertEqual(lab.dashboard('menu')['shots'][0]['status'],'away')      # محفوظة على جهاز من صوّرها
        lab.update('menu',[dict(self.brand,build='two')])
        self.assertEqual(lab.dashboard('menu')['shots'][0]['status'],'outdated')
    def test_unsafe_paths_and_unreviewed(self):
        (self.media/'link.png').symlink_to(self.file)
        for name in ['../button.png','link.png','http://a','/tmp/stolen','a\\b']:
            with self.subTest(name=name),self.assertRaises(ValueError):lab.local(self.media,name)
        for row in [dict(self.shot,id='unsafe',rightsOK=False),dict(self.brand,colors=['fff','red']),
                  dict(self.idea,id='new',title='آخر سؤال',url='https://example.org/?token=test')]:
            with self.assertRaises(ValueError):lab.update('menu',[row])
    def test_idea_dedup_and_expiry(self):
        for title in ['تَغيير سعر كوب اللاتيه!','تغيير سعر كوب اللاتية','سعر كوب اللاتيه تغيير']:
            with self.assertRaises(ValueError):lab.update('menu',[dict(self.idea,id='copy',title=title)])
        lab.update('menu',[dict(self.idea,id='trend',title='إشارة تجريبية',kind='trend',url='https://example.org',seen='2024-05-03',until='2024-05-10')])
        board.write(self.specfile,dict(self.spec,idea='trend'))
        with self.assertRaises(ValueError):self.plan()
        lab.update('menu',[dict(op='refresh',id='trend',seen=lab.today(),until=lab.today(),url='https://example.org/v2',evidence='عينة جديدة')])
        self.assertEqual(self.plan()['idea'],'trend')
    def test_director_preferences(self):
        self.assertEqual(self.plan()['settings']['template'],'hero-3d')
        row=dict(op='feedback',id='f1',run='cut',decision='reject',note='بدّل القالب وخفف الحركة',scope='project',second=1.3,apply={'motion':'soft'})
        with self.assertRaises(ValueError):lab.update('menu',[row])
        lab.update('menu',[dict(row,owner=True)])
        out=self.plan('again')
        self.assertEqual(out['settings']['motion'],'soft')
        self.assertEqual(out['settings']['template'],'steps')
        self.assertEqual(lab.load('menu')['runs']['cut']['settings']['motion'],'normal')
        with self.assertRaises(ValueError):lab.update('menu',[dict(row,owner=True,id='f2',second=2.5)])
    def test_verified_focus(self):
        viewport={'width':360,'height':640}
        self.assertEqual(capture.point(dict(x=36,y=64,width=180,height=128),viewport),[.1,.1,.5,.2])
        for x in ([0,0,1,1.02],[0,0,0,1],[0,-.1,1,1],[0,0,1,float('nan')]):
            with self.assertRaises(ValueError):lab.rectangle(x)
        with self.assertRaises(ValueError):capture.point(dict(x=-2,y=4,width=20,height=12),viewport)
    def test_suggestions_need_review(self):
        self.spec['scenes'][0].pop('shot')
        board.write(self.specfile,self.spec)
        a=reel.suggest(lab.load('menu'),'latte')
        self.assertEqual(a['scenes'][0]['shot'],'edit')
        self.assertFalse(a['visualReview'])
        self.assertTrue(a['scenes'][0]['requiresReview'])
        self.assertNotIn('shot',board.read(self.specfile,{})['scenes'][0])
    def test_unverified_claim_and_render_license(self):
        self.spec['scenes'][1]['claim']='وفر 100%'
        board.write(self.specfile,self.spec)
        with self.assertRaises(ValueError):self.plan()
        board.write(self.specfile,dict(self.spec,scenes=[dict(r,verified=True,evidence='مثال') for r in self.spec['scenes']]))
        self.plan()
        with self.assertRaises(ValueError):reel.render(lab.load('menu'),'cut','remotion')
    def test_compare_holds_body_fixed(self):
        d=lab.load('menu')
        t=reel.experiment(d,'latte','ab',[1,2,3],'تأثير الافتتاحية',100)
        plans=list(d['runs'].values())
        self.assertEqual([x['opening'] for x in plans],self.hooks)
        self.assertEqual(plans[0]['timeline'][1:],plans[2]['timeline'][1:])
        self.assertEqual(lab.trial(d,t)['status'],'waiting')
        for i,r in enumerate(plans):
            row=dict(op='result',id='r'+str(i),test='ab',run=r['id'],date=lab.today(),source='مقياس اختباري',observed=True,
                organic=True,account='a',channel='b',market='c',audience='d',hours=24,starts=120,held3s=70+5*i)
            with self.assertRaises(ValueError):lab.ingest(d,row)
            r['outputHash']='simulation'
            lab.ingest(d,row)
        self.assertEqual(lab.trial(d,t)['leader'],'ab-3')
        d['results']['r2']['hours']=48
        self.assertEqual(lab.trial(d,t)['status'],'different')
        d['results']['r2'].update(hours=24,starts=99)
        self.assertEqual(lab.trial(d,t)['status'],'small')
        d['results']['r2'].update(starts=120,held3s=75)
        self.assertEqual(lab.trial(d,t)['status'],'tie')
    def test_audio_preview_no_send(self):
        with patch('tools.voice.synth') as m:
            self.assertFalse(reel.audition('menu','تجربة',[dict(id='voice-one',voice='test-id',dialect='إماراتي')],False)['sent'])
            self.assertFalse(reel.speech('menu','latte','t',None,False)['sent'])
            m.assert_not_called()
    def test_only_eleven_old_state_and_fallback(self):
        from tools import voice
        d=lab.load('menu')
        d['brand'].pop('provider')
        d['brand']['voice']='legacy-id'
        lab.add(d,'takes','old',dict(voice='legacy-id',dialect='قديمة'))
        lab.save(d)
        self.assertNotIn('voice',lab.load('menu')['brand'])
        self.assertFalse(lab.dashboard('menu')['takes'])
        with self.assertRaises(ValueError):lab.update('menu',[dict(op='choose',id='old',ownerChoice=True,heard=True,reason='old')])
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'','ELEVENLABS_VOICE_ID':'selected'}),patch.object(voice,'api') as api:
            with self.assertRaises(ValueError):reel.speech('menu','latte','no-key',None,True)
            api.assert_not_called()
        with self.assertRaises(ValueError):voice.voice_id('ar-AA-FakeNeural')
    def test_single_attempt_and_hidden_key(self):
        from tools import voice
        from urllib.error import HTTPError
        from unittest.mock import MagicMock
        client=MagicMock()
        client.open.side_effect=HTTPError('url',429,'test-secret-key',None,None)
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'test-secret-key'}),patch.object(voice.request,'build_opener',return_value=client):
            with self.assertRaises(ValueError) as err:voice.synth('تجربة','voice-one','eleven_v3')
            self.assertIn('429',str(err.exception))
            self.assertNotIn('test-secret-key',str(err.exception))
            self.assertEqual(client.open.call_count,1)
    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg needed')
    def test_choose_generate_reuse_and_no_double_count(self):
        from tools import voice
        signal=subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=2','-f','mp3','-'])
        def fake(text,vid,model):
            self.assertEqual(vid,'private-voice-001')
            self.assertEqual(model,'eleven_v3')
            length=len(text)
            return signal,dict(characters=list(text),character_start_times_seconds=[i*1.8/length for i in range(length)],
                   character_end_times_seconds=[(i+1)*1.8/length for i in range(length)]),23
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'test-only','ELEVENLABS_MODEL_ID':''}),patch.object(voice,'synth',side_effect=fake) as m:
            reel.audition('menu','عينة صوت',[dict(id='one',voice='private-voice-001',name='عينة عربية',dialect='شامية')],True)
            lab.update('menu',[dict(op='choose',id='one',ownerChoice=True,heard=True,reason='عينة'),self.brand])
            first=reel.speech('menu','latte','voice-a',None,True)
            self.assertEqual(first['credits'],23)
            second=reel.speech('menu','latte','voice-b',None,True)
            self.assertEqual(second['credits'],0)
            self.assertTrue(second['reused'])
            r=reel.plan(lab.load('menu'),'latte','output',take='voice-b')
            self.assertEqual(r['audio']['provider'],'ElevenLabs')
            self.assertEqual(m.call_count,2)
            self.pick(voice='speaker-2',replace=True)
            with self.assertRaises(ValueError):reel.plan(lab.load('menu'),'latte','bad',take='voice-b')
        view=lab.dashboard('menu')
        self.assertEqual(len(view['narrations']),1)
        self.assertEqual(view['narrations'][0]['narrator'],'عينة عربية')
        self.assertEqual(view['brand']['voice'],'الراوي الأول')
        self.assertNotIn('private-voice-001',json.dumps(view))
        self.assertNotIn('test-only',json.dumps(view))
    def pick(self,pid='menu',**overrides):
        choice=dict(op='voice',id='selection',heard=True,ownerChoice=True,voice='speaker-one',model='eleven_v3',
           name='الراوي الأول',dialect='شامية',tone='هادئ',reason='اختيار المالك')
        lab.update(pid,[dict(choice,**overrides)])
    def test_voice_lock_per_project_and_restore(self):
        with patch.dict(os.environ,{'ELEVENLABS_VOICE_ID':'global-must-not-apply'}),patch.object(voice,'generate') as generate:
            with self.assertRaises(ValueError):reel.speech('menu','latte','a',None,True)
            generate.assert_not_called()
        with self.assertRaises(ValueError):self.pick(heard=False)
        self.pick()
        with self.assertRaises(ValueError):self.pick(voice='speaker-two')
        board.init('second')
        other=lab.media('second');other.mkdir(parents=True)
        shutil.copy(self.font,other/'font.ttf')
        lab.update('second',[self.brand])
        self.assertFalse(reel.locked(lab.load('second')['brand']))
        self.pick('second',voice='another-voice')
        z=handoff.pack('menu')
        self.p.rename(self.r/'old')
        handoff.restore('menu',z)
        self.assertEqual(lab.load('menu')['brand']['voice'],'speaker-one')
        self.assertEqual(lab.load('menu')['brand']['voiceProfile']['tone'],'هادئ')
        self.pick(voice='speaker-three',replace=True)
        self.assertEqual(lab.load('second')['brand']['voice'],'another-voice')
        self.assertEqual(len(lab.load('menu')['voiceHistory']),1)
    def test_ambiguous_call_not_repeated(self):
        self.pick()
        from tools import voice
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'test-only','ELEVENLABS_VOICE_ID':'voice-a'}),patch.object(voice,'synth',side_effect=TimeoutError) as m:
            with self.assertRaises(TimeoutError):reel.speech('menu','latte','first',None,True)
            with self.assertRaises(ValueError):reel.speech('menu','latte','second',None,True)
            self.assertEqual(m.call_count,1)
    @unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg needed')
    def test_clear_refusal_leaves_no_block(self):
        # ٤٢٩ رفض قبل التوليد: لا مجلد ولا علامة، والمحاولة التالية تصل إلى المزوّد
        self.pick()
        from tools import voice
        from urllib.error import HTTPError
        from unittest.mock import MagicMock
        client=MagicMock()
        client.open.side_effect=HTTPError('url',429,'busy',None,None)
        with patch.dict(os.environ,{'ELEVENLABS_API_KEY':'test-only','ELEVENLABS_VOICE_ID':'voice-a'}),patch.object(voice.request,'build_opener',return_value=client):
            for _ in range(2):
                with self.assertRaises(voice.Refused):reel.speech('menu','latte','first',None,True)
            self.assertEqual(client.open.call_count,2)
            self.assertFalse((self.folder/'edit/first').exists())
            client.open.side_effect=HTTPError('url',500,'down',None,None)
            for _ in range(2):
                with self.assertRaises(ValueError):reel.speech('menu','latte','first',None,True)
            self.assertEqual(client.open.call_count,3)
    def test_audio_alignment(self):
        self.pick()
        folder=self.folder/'edit/rec'
        folder.mkdir()
        (folder/'voice.mp3').write_bytes(b'test')
        board.write(folder/'receipt.json',dict(provider='ElevenLabs',digest=lab.sha(folder/'voice.mp3'),fingerprint=voice.fingerprint([x['line'] for x in self.spec['scenes']],'speaker-one','eleven_v3')))
        rows=[dict(text=x['line'],startSec=i+.1,endSec=i+.8) for i,x in enumerate(self.spec['scenes'])]
        board.write(folder/'timings.json',dict(duration=2,cues=rows))
        with patch('tools.draft.probe',return_value={'format':{'duration':'2'}}):
            d=lab.load('menu')
            run=reel.plan(d,'latte','v',take='rec',full=True)
            self.assertEqual(run['frames'],180)
            self.assertEqual(run['timeline'][0]['cueStart'],6)
            rows[1]['startSec']=.5
            board.write(folder/'timings.json',dict(duration=2,cues=rows))
            with self.assertRaises(ValueError):reel.plan(d,'latte','v2',take='rec')
    def test_reference_governs_new_work(self):
        d=lab.load('menu')
        lab.add(d,'references','r',dict(cuts=[1.2,2.4],median=1.2))
        lab.ingest(d,dict(op='reading',id='r',inspected=True,hook='النتيجة في أول لحظة',transitions='قص',story='مشكلة',adaptation='حركة أسرع',settings={}))
        lab.ingest(d,dict(self.idea,id='try',title='اختبار الطلب',kind='reference',reference='r'))
        out=lab.direct(d,'latte',dict(self.spec,idea='try'))
        self.assertEqual(out[0]['pace'],'fast')
        with self.assertRaises(ValueError):lab.direct(d,'latte',dict(self.spec,idea='try',hooks=['النتيجة في أول لحظة']))
    @unittest.skipUnless(shutil.which('ffmpeg'),'FFmpeg needed')
    def test_real_reference_and_black(self):
        d=lab.load('menu')
        refs=self.media/'references';refs.mkdir()
        subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=black:s=90x160:d=1',
            '-f','lavfi','-i','color=white:s=90x160:d=1','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0',
            '-c:v','libx264',str(refs/'test.mp4')],check=True)
        with self.assertRaises(ValueError):review3.reference(d,'reel','test.mp4',False)
        out=review3.reference(d,'reel','test.mp4',True)
        self.assertEqual(out['cuts'],[1.0])
        self.assertTrue(Path(out['review']).exists())
        self.assertTrue(d['references']['reel']['dark'])
        self.assertNotIn('reading',d['references']['reel'])
    def test_quality_review_does_not_approve(self):
        run=self.plan()
        report=review3.warnings(run,dict(dark=[0],frozen=[0],motion=[63],hasAudio=True),[[0,.8]])
        self.assertTrue(any('سكون' in x for x in report))
        self.assertTrue(any('داكنة' in x for x in report))
        self.assertTrue(any('الحركة' in x for x in report))
        d=lab.load('menu')
        d['runs']['cut']['outputHash']='demo'
        lab.add(d,'reviews','cut',dict(sha256='demo',humanReview='pending'))
        row=dict(op='review',decision='approved',id='cut',note='تمت المراجعة',owner=True,sha256='other')
        with self.assertRaises(ValueError):lab.ingest(d,row)
        lab.ingest(d,dict(row,sha256='demo'))
        self.assertEqual(d['reviews']['cut']['humanReview'],'approved')

if __name__=='__main__':unittest.main()
