import json, tempfile, unittest, shutil, re, io
from unittest.mock import patch
from contextlib import redirect_stdout
from pathlib import Path
from tools import meter
import board, team, studio, cloud
ROOT=Path(__file__).resolve().parents[1]
EX=ROOT/"examples"/"onboarding"
class Board(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.r=Path(tmp.name).resolve()
        for k,v in (("ROOT",self.r),("STATE",self.r/".studio-local")):
            p=patch.object(meter,k,v)
            p.start()
            self.addCleanup(p.stop)
        shutil.copytree(ROOT/"google-app",self.r/"google-app")
        self.p=board.init("menu","منيو").parent
        self.ent=meter.STATE/"entry.json"
    def sample(self):
        for f in ("board.json","channels.json"):shutil.copyfile(EX/f,self.p/f)
        return board.read(EX/"qr-review.json",{})
    def record(self,change):
        board.write(self.ent,change)
        return team.record("menu",self.ent)
    def build(self):
        with redirect_stdout(io.StringIO()): return board.build()
    def test_blank_upgrade(self):
        self.assertEqual(len(board.project_data("menu")["accounts"]),7)
        self.assertEqual(board.project_data("menu")["name"],"منيو")
        cloud.checkpoint("other")
        cloud.checkpoint("studio-test")
        d=self.build()
        self.assertFalse(d["demo"])
        self.assertEqual([x["id"] for x in d["projects"]],["menu","other"])
        self.assertFalse((self.r/"dashboard.json").exists())
        self.assertTrue((meter.STATE/"dashboard.html").exists())
    def test_provenance_separation_and_dashboard(self):
        (self.r/"OVERVIEW.md").write_text("original demo",encoding="utf8")
        path=self.record(self.sample())
        board.init("alpha")
        d=self.build()
        self.assertEqual(d["projects"][0]["events"],[])
        self.assertEqual(d["projects"][1]["events"][0]["id"],"qr-review")
        self.assertEqual(board.read(path,{})["video"],"scan")
        s=(self.p/"REPORT.md").read_text(encoding="utf8")
        self.assertIn("Foodics free QR setup menu",s)
        self.assertIn("المسح",s)
        self.assertIn("هدف",s)
        self.assertNotIn("Zyda",(self.r/"studio-state"/"alpha"/"REPORT.md").read_text(encoding="utf8"))
        self.assertIn("../studio-state/menu/REPORT.md",(meter.STATE/"OVERVIEW.md").read_text(encoding="utf8"))
        self.assertEqual((self.r/"OVERVIEW.md").read_text(encoding="utf8"),"original demo")
        f=next((studio.project_dir("studio-overview")/"videos"/"dashboard"/"export").glob("*.json"))
        self.assertEqual(json.loads(f.read_text(encoding="utf8")),d)
        self.assertEqual(cloud.describe("studio-overview","dashboard",f.name)[1]["mimeType"],"application/json")
        folder=studio.new("menu","scan")/"export"
        shutil.copy(f,folder/f.name)
        with self.assertRaises(ValueError):cloud.describe("menu","scan",f.name)
    def test_duplicate_logs_and_invalid_done(self):
        x=self.sample()
        for mod in [dict(queries=[]),dict(queries=[" "]),dict(sources=[]),dict(result=""),dict(mode="agent"),dict(mode="job"),dict(role="boss"),dict(rivals=["unknown"]),dict(at="2026-10-10"),dict(sources=[dict(url="https://example.org/")])]:
            with self.subTest(mod=mod),self.assertRaises(ValueError):self.record(dict(x,**mod))
        f=self.record(x)
        with self.assertRaises(FileExistsError):self.record(dict(x,title="modified"))
        self.assertEqual(board.read(f,{})["title"],x["title"])
        with self.assertRaises(ValueError):team.record("menu",EX/"qr-review.json")
    def test_phone_numbers_stay_out(self):
        for raw,out in (("خط +999 1112 2233 موصول","خط +…233 موصول"),("00999-1112-2233","+…233"),("زاد +1425 يوم 2026-12-20 الساعة +03:00","زاد +1425 يوم 2026-12-20 الساعة +03:00"),("https://example.org/00999111222333?p=+99911122233","https://example.org/00999111222333?p=+99911122233")):
            self.assertEqual(team.mask(raw),out)
        x=self.sample();x["sources"][0]["observed"]="خطّان موصولان: +99911122233 و+99911122244"
        saved=board.read(self.record(x),{});self.assertEqual(saved["sources"][0]["observed"],"خطّان موصولان: +…233 و+…244");self.assertEqual(saved["sources"][0]["url"],x["sources"][0]["url"])
        # سجل قديم كُتب قبل الحارس: يبقى ملفه كما هو، ولا يصل الرقم إلى التقرير
        old=self.p/"work"/"qr-review.json";board.write(old,dict(saved,result=saved["result"]+" +99911122255"))
        self.assertNotIn("99911122255",json.dumps(self.build(),ensure_ascii=False));self.assertIn("99911122255",old.read_text(encoding="utf8"))
    def test_account_status_and_secrets(self):
        for bad in ["file:///tmp/x","https://name:pass@example.org","http://x.net","https://example.org/?token=secret","javascript:alert(1)","https://example.org/#access_token=123"]:
            with self.assertRaises(ValueError):team.validate_url(bad)
        with self.assertRaises(ValueError): board.clean("Bearer secret")
        board.write(self.p/"channels.json",dict(accounts=[dict(platform="TikTok",status="verified")]))
        with self.assertRaises(ValueError):board.project_data("menu")
    def test_html_injection(self):
        test='</script><script>alert("XSS")</script> & <a href="https://example.org">'
        board.write(self.p/"board.json",dict(name=test))
        d=self.build()
        h=board.html(d)
        self.assertNotIn(test,h)
        self.assertNotIn("__STUDIO_V2__",h)
        self.assertEqual(json.loads(re.search(r'type="application/json">(.*?)</script>',h,re.S)[1]),d)
        self.assertNotIn("<script>",(self.p/"REPORT.md").read_text(encoding="utf8"))
    def test_video_receipt(self):
        row=dict(id="video1",title="v1",stage="review",filename="final-v02.mp4")
        board.write(self.p/"board.json",dict(videos=[row]))
        def get(): return board.project_data("menu")["videos"][0]["drive"]
        f=studio.new("menu","video1")/"export"
        for i in (1,2):
            file="final-v0%d.mp4"%i
            (f/file).write_bytes(b"local")
            _,meta=cloud.describe("menu","video1",file)
            cloud.save(meta,{**meta,"id":"file123"+str(i),"parents":["folder111"]},"folder111")
            if i==1:self.assertIsNone(get())
        self.assertEqual(get()["id"],"file1232")
        self.assertEqual(get()["status"],"checksum-verified")
        board.write(self.p/"board.json",dict(videos=[row,row]))
        with self.assertRaises(ValueError):board.project_data("menu")
    def test_optional_meter_and_estimates(self):
        with meter.db() as c:
            c.execute("INSERT INTO expenses VALUES(?,?,?,?,?,?)",("menu","reel","ext01","vendor",7.5,"USD"))
        board.sync("menu")
        board.sync("menu")
        v=board.project_data("menu")["videos"][0]
        self.assertIsNone(v["meter"]["tokens"])
        self.assertEqual([7.5],[item["value"] for item in v["fees"]])
        self.assertTrue(v["meter"]["partial"])
        with self.assertRaises(ValueError):board.account(dict(at="2026-12-12T12:00:00+03:00",week=101,weekReset="2026-12-19T00:00:00Z"))
        with self.assertRaises(ValueError):board.account(dict(at="2026-12-12T12:00:00+03:00",week=22,weekReset="2026-12-11T00:00:00Z"))
    def test_measurement_persisted_once(self):
        with meter.db():pass
        mock=dict(video="v1",segments=[dict(start=1700000000,end=1700000041,usd=0.1,input=9,output=8,cacheRead=5,cacheCreation=0,w=0.2)])
        with patch.object(meter,"entries",return_value=[mock]):
            board.sync("menu")
            board.sync("menu")
        v=board.project_data("menu")["videos"][0]
        self.assertEqual(v["meter"],dict(tokens=22,usd=.1,partial=False,lastDelta=.2))
    def test_review_lifecycle_and_owner_readme(self):
        x=dict(self.sample(),video="",status="review")
        self.record(x)
        self.build()
        self.assertTrue((self.p/"README.md").exists())
        board.write(self.p/"README.md","private note")
        y=dict(x,id="reply",supersedes=x["id"],at="2026-12-18T12:05:00+03:00",status="done")
        self.record(y)
        with self.assertRaises(ValueError):self.record(dict(y,id="extra"))
        data=self.build()
        self.assertEqual((self.p/"README.md").read_text(encoding="utf8"),"private note")
        self.assertEqual([e["id"] for e in data["projects"][0]["events"]],["reply"])
        report=(self.p/"REPORT.md").read_text(encoding="utf8")
        self.assertIn("work/qr-review.json",report)
        self.assertIn("work/reply.json",report)
        pending=report.split("## قيد المراجعة أو التعطّل")[1].split("## الحسابات الرسمية")[0]
        self.assertNotIn(x["title"],pending)
        self.assertIn("من الطاولة إلى المنيو",pending)
    def test_assignment_files(self):
        files=list((ROOT/".claude"/"agents").glob("*.md"))
        self.assertEqual({f.stem for f in files},{'studio-'+role for role in team.ROLES})
        for f in files:
            header=f.read_text(encoding="utf8").split("---")[1]
            self.assertIn("name: "+f.stem,header)
            tools={x.strip() for x in next(l for l in header.splitlines() if l.startswith("tools:"))[6:].split(",")}
            # المالك ٢٥ ديسمبر ٢٠٢٦: «اعتمد التعريف الخفيف». المنتج وحده بهذه الأربع لا غيرها، وكل من عداه للقراءة
            if f.stem=="studio-producer":self.assertEqual(tools,{"Bash","Read","Write","Edit"});self.assertIn("لا نشر ولا جدولة",f.read_text(encoding="utf8"))
            else:self.assertNotRegex(header,"Write|Edit|Bash")
            self.assertIn(f.stem.replace("studio-",""),team.ROLES)
