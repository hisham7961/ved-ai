import io, json, os, tempfile, time, unittest, urllib.request, subprocess, sys, shutil
from pathlib import Path
from unittest.mock import patch
from contextlib import redirect_stdout
import studio
from tools import meter,capture,draft,voice

RUN="b"*16
def payload(n, style=2):
    pts=[{"attributes":[{"key":"type","value":{"stringValue":k}},{"key":"private","value":{"stringValue":"secret-user"}}],
          "startTimeUnixNano":"1781913287878","asInt":str(n+i)} for i,k in enumerate(meter.KINDS)]
    return {"resourceMetrics":[{"scopeMetrics":[{"metrics":[{"name":"claude_code.token.usage","sum":{"aggregationTemporality":style,"dataPoints":pts}}]}]}]}

def status(n,session="test-session",reset=2900000000):
    return dict(cost={"total_cost_usd":n/10},session_id=session,transcript_path="secret-user.jsonl",context_window={"total_input_tokens":100000},
        rate_limits={"seven_day":{"used_percentage":n,"resets_at":reset},"five_hour":{"used_percentage":n+1,"resets_at":reset}})

class Studio(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        p=patch.object(meter,"STATE",Path(self.tmp.name)/"local test")
        p.start()
        self.addCleanup(p.stop)
    def cli(self,*args):
        out=io.StringIO()
        with patch.object(sys,"argv",["studio.py",*args]),redirect_stdout(out): studio.main()
        return out.getvalue()
    def test_isolation(self):
        p=studio.new("one","v1")
        f=p/"brief.md"
        f.write_text("keep")
        studio.new("one","v1")
        self.assertEqual(f.read_text(),"keep")
        self.assertNotEqual(studio.new("two","v1"),p)
        self.assertNotIn("keep",(studio.new("two","v1")/"brief.md").read_text())
        for s in ("../test","con","a/b","bad word","..","X"):
            with self.assertRaises(Exception): studio.slug(s)
    def test_expenses(self):
        self.cli("new","one","v1")
        self.cli("expense","one","v1","a1","eleven","17","credits")
        with self.assertRaises(ValueError): self.cli("expense","one","v1","a1","eleven","17","credits")
        self.assertEqual(meter.entries("two"),[])
        self.assertIn("17",self.cli("report","one"))
        page=(studio.project_dir("one")/"report.html").read_text(encoding="utf-8")
        self.assertNotIn("__STUDIO_DATA__",page)
    def test_receiver(self):
        srv,url=meter.collector(RUN)
        try:
            for k in [12,12,25]:
                req=urllib.request.Request(url,data=json.dumps(payload(k)).encode(),headers={"Content-Type":"application/json"})
                with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=4) as response:
                    self.assertEqual(response.status,200)
            with meter.db() as c: self.assertEqual(meter.snapshot(c,RUN)["tokens"]["input"],25)
        finally: srv.shutdown();srv.server_close()
    def test_measure(self):
        meter.record_metrics(payload(123),RUN)
        meter.status(status(11),RUN)
        meter.mark("one","v1",True,RUN)
        meter.mark("one","v1",True,RUN)
        with self.assertRaises(ValueError): meter.mark("two","v1",True,RUN)
        with self.assertRaises(ValueError): meter.mark("two","v1",False,RUN)
        meter.record_metrics(payload(125),RUN)
        meter.record_metrics(payload(125),RUN)
        meter.record_metrics(payload(999,1),RUN)
        meter.status(status(12.5),RUN)
        meter.mark("one","v1",False,RUN)
        r=meter.entries("one")[0]["segments"][0]
        self.assertEqual((r["w"],r["input"],r["output"],r["cacheRead"],r["cacheCreation"],r["usd"]),(1.5,2,2,2,2,.15))
        self.assertNotIn(b"secret-user",(meter.STATE/"usage.sqlite3").read_bytes())
    def test_missing_and_reset(self):
        for case in [status(20,reset=2911111111),status(9),status(13,"other"),{}]:
            meter.status(status(12),RUN)
            meter.mark("demo","id",True,RUN)
            meter.status(case,RUN)
            meter.mark("demo","id",False,RUN)
            r=meter.entries("demo")[0]["segments"][-1]
            self.assertIsNone(r["w"])
            self.assertIsNone(r["input"])
    def test_plan(self):
        brand=dict(urls={"web":"https://example.org"})
        plan=json.loads((meter.ROOT/"examples/web.json").read_text(encoding="utf-8"))
        self.assertEqual(capture.safe_plan(plan,brand),"example.org")
        for v in ["http://example.org","https://user:pass@example.org","https://example.org.evil.net/","https://example.org/?token=fake"]:
            with self.assertRaises(ValueError): capture.safe_plan(dict(plan,url=v),brand)
        self.assertEqual(capture.package("https://play.google.com/store/apps/details?id=org.demo.app&hl=ar"),"org.demo.app")
        with self.assertRaises(ValueError): capture.package("org.demo;bad")
    def test_android_stub(self):
        class A:
            action="shot"
            serial="emulator-5554"
        class R:
            returncode=0
            def __init__(self,s): self.stdout=s
        def fake(args,**kwargs):
            if "package" in args: return R(b"versionName=2.0")
            if "window" in args: return R(b"mCurrentFocus=Window{ 0 org.example.test/.Main }")
            return R(b"\x89PNG\r\n\x1a\nTEST")
        testfolder=Path(self.tmp.name)
        with patch.object(capture.subprocess,"run",side_effect=fake):
            self.assertEqual(capture.android(A(),testfolder,dict(package="org.example.test"))["version"],"2.0")
            with self.assertRaises(ValueError): capture.android(A(),testfolder,dict(package="org.another.app"))
    def test_timing(self):
        align=dict(characters=list("نعم؟"),character_start_times_seconds=[0,.11,.35,.5],character_end_times_seconds=[.1,.25,.46,.75])
        cues=voice.captions(align)
        voice.export_cues(cues,1,60,Path(self.tmp.name))
        self.assertEqual(cues[0]["endFrameExclusive"],45)
        self.assertEqual(voice.frametime(59.9999),"00:01:00,000")
        with self.assertRaises(ValueError):voice.export_cues(cues,.2,60,Path(self.tmp.name))
    def test_eleven_stub(self):
        import base64
        from unittest.mock import MagicMock
        mock=MagicMock()
        response=mock.return_value.getresponse.return_value
        response.status=200
        response.read.return_value=json.dumps({"audio_base64":base64.b64encode(b"sample").decode(),"alignment":{"characters":["م"],"character_start_times_seconds":[0],"character_end_times_seconds":[.3]}}).encode()
        with patch.dict(os.environ,{"ELEVENLABS_API_KEY":"test-only"}),patch.object(voice.http.client,"HTTPSConnection",mock):
            audio,rows,_=voice.eleven("م","demo","eleven_multilingual_v2")
            self.assertEqual(audio,b"sample")
            self.assertEqual(rows[0]["text"],"م")
            self.assertIn("with-timestamps",mock.return_value.request.call_args.args[1])
    def test_edge_stub(self):
        import types,asyncio
        async def fake_stream():
            yield {"type":"audio","data":b"sample"}
            yield {"type":"SentenceBoundary","text":"جملة","offset":1000000,"duration":5000000}
        def create(text,voice,**kw):
            self.assertEqual(kw["boundary"],"SentenceBoundary")
            return types.SimpleNamespace(stream=fake_stream)
        with patch.dict(sys.modules,{"edge_tts":types.SimpleNamespace(Communicate=create)}):
            audio,rows,_=asyncio.run(voice.edge("جملة","test"))
            self.assertEqual(audio,b"sample")
            self.assertEqual([rows[0]["startSec"],rows[0]["endSec"]],[.1,.6])
    def test_edge_pad_trimmed(self):
        import types,asyncio
        async def fake_stream():
            yield {"type":"audio","data":b"sample"}
            yield {"type":"SentenceBoundary","text":"صباح الخير.","offset":1000000,"duration":19981629}
            yield {"type":"SentenceBoundary","text":"هذي تجربة.","offset":20481629,"duration":42080438}
        with patch.dict(sys.modules,{"edge_tts":types.SimpleNamespace(Communicate=lambda *a,**k:types.SimpleNamespace(stream=fake_stream))}):
            audio,rows,raw=asyncio.run(voice.edge("جملة","test"))
        self.assertAlmostEqual(raw[0]["endSec"]-raw[1]["startSec"],.05,places=6)
        self.assertEqual(rows[0]["endSec"],rows[1]["startSec"])
        self.assertEqual(rows[1]["endSec"],raw[1]["endSec"])
        voice.export_cues(rows,6.312,60,Path(self.tmp.name))
        self.assertIn("00:00:00,100 --> 00:00:02,048",(Path(self.tmp.name)/"captions.srt").read_text(encoding="utf-8"))
        wide=voice.tidy([dict(text="أ",startSec=0,endSec=2.9),dict(text="ب",startSec=2,endSec=4)])
        self.assertEqual(wide[0]["endSec"],2.9)
        with self.assertRaises(ValueError): voice.export_cues(wide,5,60,Path(self.tmp.name))
    def test_missing_not_zero(self):
        t=int(time.time())
        row=meter.segment(dict(session="same",time=t,usd=2,w=0,wr=t+60),dict(session="same",time=t+10,usd=2,w=0,wr=t+60))
        self.assertEqual(row["w"],0)
        self.assertEqual(row["usd"],0)
        self.assertIsNone(row["input"])
    def test_chat_mock(self):
        def fake(command,cwd,env):
            self.assertEqual(env['OTEL_LOGS_EXPORTER'],"none")
            self.assertTrue(env['OTEL_EXPORTER_OTLP_METRICS_ENDPOINT'].startswith("http://127.0.0.1:"))
            self.assertIn("_line",json.loads(Path(command[2]).read_text())["statusLine"]["command"])
            self.assertEqual(command[-1],"--resume")
            return 0
        with patch.dict(os.environ,{},clear=True),patch.object(shutil,"which",return_value="claude"),patch.object(subprocess,"call",side_effect=fake):
            self.assertEqual(meter.launch(True,True),0)
        self.assertEqual(list(meter.STATE.glob("line-*.json")),[])
    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"optional FFmpeg integration")
    def test_render(self):
        p=studio.new("demo","video")
        def generate(src,target,*args):
            subprocess.run(["ffmpeg","-loglevel","error","-f","lavfi","-i",src,*args,"-threads","1",str(target)],check=True)
        generate("color=c=0x254D55:s=360x640:r=30:d=1",p/"clean/a.png","-frames:v","1")
        generate("testsrc2=s=360x640:r=30:d=2",p/"clean/b.mp4","-an","-c:v","libx264")
        generate("sine=frequency=440:duration=1.8",p/"edit/a.wav")
        voice.export_cues([dict(text="وضوح النص العربي",startSec=0,endSec=.91),dict(text="الخطوة التالية",startSec=.95,endSec=1.7)],1.8,60,p/"edit")
        spec=dict(voice="a.wav",captions="captions.srt",font="Noto Sans Arabic",tail=.2,shots=[
            dict(file="a.png",until=1,privacyOK=False,rightsOK=True),dict(file="b.mp4",privacyOK=True,rightsOK=True)])
        with self.assertRaises(ValueError):draft.render(p,spec,"blocked",False)
        spec["shots"][0]["privacyOK"]=True
        for full in [False,True]:
            path,r=draft.render(p,spec,"full" if full else "preview",full)
            self.assertEqual(r["fps"],60 if full else 30)
            self.assertAlmostEqual(r["duration"],2)
            self.assertTrue(path.with_suffix(".qa.json").exists())
if __name__=="__main__": unittest.main()
