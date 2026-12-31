"""لقطات اللوحة وحال أفلامها. كل البيانات هنا مخترعة لمقهى تجريبي."""
import base64, datetime as dt, hashlib, io, json, os, random, re, shutil, subprocess, tempfile, unittest, zlib
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch
from tools import meter
import board, board_media as m, studio
try: from PIL import Image
except ImportError: Image=None
ROOT=Path(__file__).resolve().parents[1]
NOW=dt.datetime(2026,12,22,9,0,tzinfo=board.TZ)
TODAY="2026-12-22T08:00:00+03:00"
def ago(**k): return (NOW-dt.timedelta(**k)).isoformat()
def binary(uri):
    return base64.b64decode(uri.split(",",1)[1])

class Case(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.r=Path(tmp.name).resolve()
        for target,name,value in ((meter,"ROOT",self.r),(meter,"STATE",self.r/".studio-local"),(board,"now",lambda:NOW)):
            p=patch.object(target,name,value)
            p.start()
            self.addCleanup(p.stop)
        shutil.copytree(ROOT/"google-app",self.r/"google-app")
        self.p=board.init("menu","منيو").parent
        self.count=0
    def card(self,*videos,**k):
        board.write(self.p/"board.json",dict(name="منيو",videos=list(videos),**k))
    def script(self,vid,line="كم طاولة عم تنتظر؟",title="الطاولة تنتظر",old=dt.timedelta(hours=1)):
        f=studio.new("menu",vid)/"edit"/"creative.json"
        board.write(f,dict(scenes=[dict(line=line,caption=title,title=title),dict(line="تابع")]))
        self.age(f,old)
        return f.parent.parent
    def age(self,f,old):
        t=(NOW-old).timestamp()
        os.utime(f,(t,t))
    def deliver(self,vid,name,at=TODAY,**k):
        self.count+=1
        folder=vid[:-3] if vid.endswith("-en") else vid
        f=self.p/"receipts"/folder/(name+".json")
        board.write(f,dict(dict(project="menu",video=vid,name=name,status="checksum-verified",fileId=f"file-{self.count:04d}",
            sha256Checksum="a"*64,verifiedAt=at,seconds=21.5,run="cut-01",lang="en" if vid.endswith("-en") else "ar"),**k))
        return f
    def event(self,eid,title,**k):
        board.write(self.p/"work"/(eid+".json"),dict(dict(id=eid,title=title,at=TODAY,role="designer",mode="role",status="done",
            action="رسم المشاهد",result="المشاهد مقروءة"),**k))
    def project(self): return board.project_data("menu")
    def film(self,vid): return next(v for v in self.project()["videos"] if v["id"]==vid)
    def collect(self,seconds=20):
        with redirect_stdout(io.StringIO()): return board.collect(seconds)

class Text(Case):
    def test_ids_and_versions(self):
        for vid,want in {"x":("x","ar",1),"x-v2":("x","ar",2),"x-en":("x","en",1),"x-v3-en":("x","en",3),"x-en-v2":("x","en",2),"menu-07":("menu-07","ar",1)}.items():
            self.assertEqual(m.parts(vid),want)
        self.assertEqual([m.edition(x) for x in ("a-en-v12.mp4","final-v02.mp4","final.mp4","")],[12,2,0,0])
    def test_long_text_is_cut_and_secrets_never_pass(self):
        t="الجملة الأولى تكفي وحدها. والثانية أطول من الحدّ المتاح لها هنا"
        self.assertEqual(m.soft(t,34),"الجملة الأولى تكفي وحدها.")
        self.assertEqual(m.soft("كلمة ثم كلمة ثم كلمة طويلة",15),"كلمة ثم كلمة…")
        self.assertEqual(m.soft("Bearer abc123"),"")
        self.assertEqual(m.soft(None),"")
    def test_facts_leave_decisions_voices_and_paths_behind(self):
        (self.p/"MEMORY.md").write_text("""# ذاكرة
## المميزات · قُرئ 2026-12-20
- **منيو رقمي** من [الصفحة](https://example.org/menu)
- الألوان #112233 من `library/logo.png`
- الملف `.studio-local/projects/menu/features.json`
- حدّ: لا نذكر سعراً
## ما لا يُقال
- لا وعد بزيادة المبيعات
## الراوي
- المعرّف SECRETVOICE1234567890
## قرارات
- 2026-12-21: **عربي فقط** بطلبه
- 2026-12-21: قرار داخلي
""",encoding="utf-8")
        p=self.project()
        self.assertEqual(p["facts"],["منيو رقمي من الصفحة"])
        self.assertEqual(p["avoid"],["لا نذكر سعراً","لا وعد بزيادة المبيعات"])
        self.assertEqual((p["factsAt"],p["factsNote"],p["arabicOnly"]),("2026-12-20","",True))
        s=json.dumps(p,ensure_ascii=False)
        for hidden in ("SECRETVOICE","قرار داخلي","features.json"): self.assertNotIn(hidden,s)
    def test_every_line_goes_to_the_list_that_fits_it(self):
        """القيد («السحب يدوي») ليس ممنوعاً ولا ميزة، والنهي بين المميزات يخرج منها، والدليل يُقال مرة واحدة."""
        (self.p/"MEMORY.md").write_text("""## المميزات
https://example.org/ · قُرئ 2026-12-20 · كل ميزة «موثّقة فقط»، لم تُجرَّب من داخل حساب.

- حجز طاولة بلا حساب.
- يحتاج جهازاً عند الباب.
- قراءة فقط: لا إلغاء من هنا، ولا رقم تتبع.
- الحبوب من بلدين، فلا يُقال «محلية» عن كلها.
- وصل الملف يوم 2026-12-21.
- حدّ: الطلب المسبق مشروط بالباقة.
## ما لا يُقال
- كل ميزة هنا «موثّقة فقط»، لم تُجرَّب.
- السحب يدوي: «لا يوجد تحويل آلي».
- الموعد تقريبي، ولا يضمن الطاولة.
- الصفحة فيها أسماء تجربة: لا تُصوَّر.
- «ألف زبون» لا تُقتبس.
""",encoding="utf-8")
        p=self.project()
        self.assertEqual(p["facts"],["حجز طاولة بلا حساب.","وصل الملف يوم 2026-12-21."])
        self.assertEqual(p["avoid"],["الحبوب من بلدين، فلا يُقال «محلية» عن كلها.","الصفحة فيها أسماء تجربة: لا تُصوَّر.","«ألف زبون» لا تُقتبس."])
        self.assertEqual(p["mind"],["يحتاج جهازاً عند الباب.","قراءة فقط: لا إلغاء من هنا، ولا رقم تتبع.","الطلب المسبق مشروط بالباقة.",
            "السحب يدوي: «لا يوجد تحويل آلي».","الموعد تقريبي، ولا يضمن الطاولة."])
        self.assertEqual((p["factsAt"],p["factsNote"]),("2026-12-20","كل ميزة «موثّقة فقط»، لم تُجرَّب من داخل حساب."))
    def test_what_we_avoid_may_live_in_the_style_guide(self):
        (self.p/"STYLE.md").write_text("## النبرة\n- هادئة\n## ما نتجنّبه\n- أي رقم عن **سرعة** الخدمة.\n- صور من منافس.\n## البصريات\n- لون واحد\n",encoding="utf-8")
        self.assertEqual(self.project()["avoid"],["أي رقم عن سرعة الخدمة.","صور من منافس."])
        (self.p/"MEMORY.md").write_text("## ما لا يُقال\n- لا سعر.\n",encoding="utf-8")
        self.assertEqual(self.project()["avoid"],["لا سعر."])
    RULE="""## قاعدة نافذة · الكعك ليس عندنا (٢٠٢٦-١٢-٢٢)
- نصّ المالك: «بلا كعك».
- **لا نبيع الكعك.** لا يكون بطل رسمة.
- الصحيح: كل شيء غير الكعك.
- الخبز موجود، ويُذكر وحده.
- المواد السابقة (فيلم `table` v1، والبوستر v1) تركّز على الكعك، والأفضل ألا تُنشر.
"""
    def test_a_standing_rule_marks_the_older_works_it_covers(self):
        (self.p/"MEMORY.md").write_text(self.RULE,encoding="utf-8")
        for vid in ("table","table-v2","queue"): self.deliver(vid,vid+"-v1.mp4" if vid!="table-v2" else "table-v2.mp4")
        board.write(board.state()/"images.json",[dict(project="menu",kind=k,name=n,fileId=f"picture-{i}",match=True,sha256=str(i)*64)
            for i,(k,n) in enumerate((("poster","menu-poster-ar-v1.png"),("poster","menu-poster-en-v2.png"),("poster","menu-poster-bread-ar.png"),("story","menu-story-ar.png")))])
        p=self.collect()["projects"][0]
        self.assertEqual((p["facts"],p["avoid"],p["mind"]),(["كل شيء غير الكعك."],["لا نبيع الكعك. لا يكون بطل رسمة."],["الخبز موجود، ويُذكر وحده."]))
        why="الكعك ليس عندنا"
        self.assertEqual({v["id"]:v["hold"] for v in p["videos"]},{"table":why,"table-v2":"","queue":""})
        self.assertEqual({x["id"]:x["hold"] for x in p["pictures"]},{"menu-poster-ar":why,"menu-poster-en":"","menu-poster-bread-ar":"","menu-story-ar":""})
        self.assertNotIn("shelved",p)
    def test_app_pages_come_from_the_official_stores_only(self):
        look=dict(app=dict(ar="والتطبيق على المتجرين"),apps=dict(play="https://play.google.com/store/apps/details?id=org.example.menu",playName="Menu",apple="https://apps.example.org/menu"))
        board.write(self.p/"family.json",look)
        p=self.project()
        self.assertEqual((p["apps"],p["appsMissing"]),([dict(shop="play",name="Menu",url=look["apps"]["play"])],["apple"]))
        board.write(self.p/"family.json",dict(apps=dict(play="javascript:alert(1)")))
        self.assertEqual([self.project()[k] for k in ("apps","appsMissing")],[[],[]])
    def test_narrators_follow_the_language_decision(self):
        board.write(self.p/"voices.json",dict(en=dict(name="Sample Reader",locked=True,chosenAt="2026-12-19T10:00:00+03:00",voice="HIDDENID")))
        p=dict(id="menu",arabicOnly=False,studio=dict(brand=dict(voice="Sample Arabic",voiceDialect="شامية",voiceLocked=True,voiceAt="2026-12-20T10:00:00+03:00")))
        self.assertEqual([(n["lang"],n["name"],n["at"]) for n in m.narrators(p)],[("ar","Sample Arabic","2026-12-20"),("en","Sample Reader","2026-12-19")])
        self.assertNotIn("HIDDENID",json.dumps(m.narrators(p)))
        self.assertEqual(len(m.narrators(dict(p,arabicOnly=True))),1)
        self.assertEqual(m.narrators(dict(id="menu",arabicOnly=False,studio={}))[0]["lang"],"en")

class Films(Case):
    def test_title_follows_the_language_of_the_film(self):
        self.card(dict(id="table",title="حساب الطاولة · فكرة أولى",stage="idea"),dict(id="table-en",title="حساب الطاولة · EN",stage="idea"))
        self.script("table")
        self.script("table-en","How long does a table wait?","A table is waiting")
        self.script("queue","مين آخر الدور؟","آخر الدور")
        got={v["id"]:(v["title"],v["lang"],v["pair"],v["opening"]) for v in self.project()["videos"]}
        self.assertEqual(got["table"],("حساب الطاولة · فكرة أولى","ar","table","كم طاولة عم تنتظر؟"))
        self.assertEqual(got["table-en"],("A table is waiting","en","table","How long does a table wait?"))
        self.assertEqual(got["queue"][0],"آخر الدور")
    def test_screen_text_uses_the_written_spelling(self):
        board.write(self.p/"family.json",dict(show={"مِنيو":"منيو"},spell={"أهوة":"قهوة"}))
        self.script("cup","مِنيو والأهوة؟ أهوة","فنجان")
        self.assertEqual(self.film("cup")["opening"],"منيو والأهوة؟ قهوة")
    def test_delivered_film_without_a_board_card(self):
        self.script("table")
        self.deliver("table","menu-table-ar-v1.mp4",run="cut-02")
        v=self.film("table")
        self.assertEqual((v["title"],v["stage"],v["state"],v["next"]),("الطاولة تنتظر","ready","delivered",""))
        self.assertEqual((v["drive"]["id"],v["deliveredAt"],v["seconds"],v["edition"],v["version"]),("file-0001",TODAY,21.5,1,"cut-02"))
    def test_newest_receipt_wins_but_never_an_older_one_for_a_newer_card(self):
        self.deliver("table","menu-table-v1.mp4")
        f=self.deliver("table","menu-table-v2.mp4")
        self.assertEqual((self.film("table")["drive"]["id"],self.film("table")["edition"]),("file-0002",2))
        self.card(dict(id="table",title="الطاولة",stage="review",filename="menu-table-v3.mp4"))
        v=self.film("table")
        self.assertEqual((v["delivered"],v["drive"],v["state"]),(False,None,"planned"))
        self.card(dict(id="table",title="الطاولة",stage="ready",filename="menu-table-v2.mp4"))
        board.write(f,dict(board.read(f,{}),sha256Checksum="wrong"))
        with self.assertRaises(ValueError): self.project()
    def test_a_damaged_receipt_hides_the_film_not_the_report(self):
        self.script("table")
        f=self.deliver("table","menu-table-v1.mp4")
        board.write(f,dict(board.read(f,{}),fileId="bad id"))
        self.assertEqual(self.film("table")["delivered"],False)
    def test_a_second_edition_replaces_the_first(self):
        for vid in ("table","table-v2","table-en"): self.deliver(vid,vid+"-v1.mp4")
        got={v["id"]:(v["state"],v["replacedBy"]) for v in self.project()["videos"]}
        self.assertEqual(got,{"table":("replaced","table-v2"),"table-v2":("delivered",None),"table-en":("delivered",None)})
    def test_state_of_unfinished_films_comes_from_their_files(self):
        self.card(dict(id="held",title="موقوف",stage="hold"),dict(id="menu-07",title="سابع",stage="edit"))
        self.event("stop","إيقاف الفيديو ٧ بطلب صاحبه".replace("٧","7"),status="blocked",action="",result="")
        self.script("fresh")
        voice=self.script("voiced")/"edit"/"take-01"/"voice.mp3"
        board.write(voice,"x")
        self.age(voice,dt.timedelta(hours=2))
        self.script("quiet",old=dt.timedelta(days=9))
        self.script("menu-07")
        studio.new("menu","blank")
        got={v["id"]:(v["state"],v["step"],v["stage"]) for v in self.project()["videos"]}
        self.assertEqual(got,{"held":("stopped","","hold"),"menu-07":("stopped","script","edit"),"fresh":("making","script","script"),
            "voiced":("making","voice","edit"),"quiet":("paused","script","script"),"blank":("planned","","idea")})
        self.assertEqual((self.film("voiced")["next"],self.film("voiced")["workedAt"]),("تركيب المشاهد على الصوت",ago(hours=2)))
        self.assertEqual(self.film("quiet")["next"],"")
    def test_the_fixed_stamp_is_not_a_delivery_time(self):
        f=self.deliver("table","menu-table-v1.mp4",m.STUCK)
        self.age(f,dt.timedelta(hours=20))
        for day,want in (("2026-12-21",ago(hours=20)),("2026-12-20",ago(hours=20)),("2026-12-12",None),(None,None)):
            self.card(dict(id="table",title="الطاولة",stage="ready",filename="menu-table-v1.mp4",date=day))
            self.assertEqual(self.film("table")["deliveredAt"],want,day)
            self.assertTrue(self.film("table")["delivered"])
        self.card()   # بلا سطر في اللوحة لا يومَ يُقارن به الوقت، فيبقى مجهولاً
        self.assertEqual([self.film("table")[k] for k in ("delivered","deliveredAt","date")],[True,None,""])
    def test_stale_next_step(self):
        self.script("table")
        self.card(next="أول فيديو: الطاولة تنتظر")
        self.assertEqual(self.project()["next"],"أول فيديو: الطاولة تنتظر")
        self.deliver("table","menu-table-v1.mp4")
        self.assertEqual(self.project()["next"],"")
        self.script("queue",title="آخر الدور")
        self.assertEqual(self.project()["next"],"يُجهَّز الآن: «آخر الدور»")
        off=board.meter.STATE/"studio"/"cycle.json"
        off.parent.mkdir(parents=True,exist_ok=True)
        off.write_text('{"version":1,"stopped":true}',encoding="utf-8")
        self.assertEqual(self.project()["next"],"متوقّف بطلبك، ويكمل حين تقول «كمّل»: «آخر الدور»")
        off.unlink()
        self.card(next="الفيديو الثاني عن الدور")
        self.assertEqual(self.project()["next"],"الفيديو الثاني عن الدور")
        p=dict(next="تصوير المقهى · ينتظر اختيارك للصوت",videos=[],studio=dict(brand=dict(voiceLocked=True)))
        self.assertEqual(m.upcoming(p),"تصوير المقهى")

class Shelf(Case):
    """ما أرشفه المالك يخرج من اللوحة، والنسخة الحيّة تبقيه."""
    def test_archived_film_leaves_the_board_even_when_its_files_are_local(self):
        self.card(dict(id="old-look",title="قديم",stage="hold"),dict(id="new-look",title="جديد",stage="ready",filename="menu-new-look-ar-v1.mp4"))
        self.script("old-look"); self.deliver("old-look","menu-old-look-ar-v1.mp4",archived="2026-12-22"); self.deliver("new-look","menu-new-look-ar-v1.mp4")
        self.assertEqual([v["id"] for v in self.project()["videos"]],["new-look"]); self.assertEqual(m.archived("menu"),{"old-look"})
    def test_a_live_version_keeps_the_film(self):
        self.deliver("which","menu-which-ar-v1.mp4",archived="2026-12-22"); self.deliver("which","menu-which-ar-v2.mp4")
        self.assertEqual(m.archived("menu"),set())


class Studio(Case):
    def cycle(self,since,**k):
        board.write(meter.STATE/"studio"/"cycle.json",dict(dict(version=1,cycles=3,lock=dict(task="t1",project="menu",since=since,trigger="owner"),
            nextChoice=dict(project="menu",reason="تجربة"),queue=[dict(id="t1",project="menu",task="مونتاج",priority="normal",status="running")]),**k))
        return board.cycle_state(NOW)
    def test_an_old_lock_is_stale_not_running(self):
        c=self.cycle(ago(days=3))
        self.assertEqual((c["running"],c["nextChoice"],c["mode"],c["queue"][0]["status"]),(None,None,"conversation","blocked"))
        self.assertEqual((c["stale"]["task"],c["stale"]["nextChoice"]["reason"]),("t1","تجربة"))
        self.assertIsNone(self.cycle(ago(hours=6))["running"])
        self.assertIsNone(self.cycle(ago(hours=-1))["running"])
        self.assertIsNone(self.cycle("غير معروف")["running"])
    def test_a_live_cycle_stays_running(self):
        c=self.cycle(ago(hours=5,minutes=59))
        self.assertEqual((c["running"]["task"],c["stale"],c["mode"],c["queue"][0]["status"]),("t1",None,"cycles","running"))
        self.assertEqual(self.cycle(None,lock=None,stopped=True,resumeAt=ago(hours=-1))["mode"],"conversation")
        self.assertEqual(self.cycle(None,lock=None,resumeAt=ago(hours=-1))["mode"],"cycles")
    def test_waiting_lists_only_what_the_owner_must_settle(self):
        self.assertEqual(self.collect()["waiting"],[])
        ask=dict(status="review",owner="المالك",action="",result="",next="أي لون للواجهة؟")
        self.event("ask","سؤال اللون",at=ago(hours=4),**ask)
        self.event("team","سؤال للفريق",at=ago(hours=4),**dict(ask,owner="المونتير"))
        self.card(dict(id="table",title="الطاولة",stage="review",date="2026-12-21",next="رأيك بالافتتاحية"))
        board.write(self.p/"channels.json",dict(accounts=[dict(platform="Instagram",status="verified",url="https://example.org/menu",checked="2026-12-19",
            next="الهوية مؤكدة. يبقى قرار المالك: حساب واحد أم حسابان؟"),dict(platform="TikTok",status="unknown",checked="2026-12-18",next="يؤكد المالك وجوده"),
            dict(platform="X",status="unknown"),dict(platform="Facebook",status="verified",url="https://example.org/page",checked="2026-12-20",next="حساب واحد بقرار المالك")]))
        got={x["kind"]:(x["title"],x["text"],x["since"]) for x in self.collect()["waiting"]}
        self.assertEqual(got,{"question":("سؤال اللون","أي لون للواجهة؟","2026-12-22"),"film":("الطاولة","رأيك بالافتتاحية","2026-12-21"),
            "account":("حسابات التواصل","حساب واحد أم حسابان؟ بلا رابط مؤكّد: تيك توك","2026-12-19")})
        self.deliver("table","menu-table-v1.mp4")
        self.assertEqual([x["kind"] for x in self.collect()["waiting"]],["account"])
        p=dict(id="menu",videos=[],events=[],accounts=[],studio=dict(brand=dict(voiceLocked=False),takes=[dict(at=TODAY)]))
        self.assertEqual([(x["kind"],x["since"]) for x in m.waiting([p])],[("voice","2026-12-22")])
        p["studio"]["brand"]["voiceLocked"]=True
        self.assertEqual(m.waiting([p]),[])
    def test_waiting_for_what_only_the_owner_can_send(self):
        self.card(dict(id="table",title="الطاولة",stage="hold",date="2026-12-19",next="ينتظر طاولة للتصوير — قرار المالك"),
            dict(id="queue",title="آخر الدور",stage="hold",next="متوقف بقرار المالك"))
        board.write(self.p/"family.json",dict(app=dict(ar="والتطبيق"),apps=dict(play="https://play.google.com/store/apps/details?id=org.example.menu")))
        board.write(board.init("bakery","فرن").parent/"family.json",dict(app=dict(ar="والتطبيق")))
        board.init("stall","كشك")
        self.assertEqual([(x["project"],x["kind"],x["title"],x["text"]) for x in self.collect()["waiting"]],
            [("menu","film","الطاولة","ينتظر طاولة للتصوير — قرار المالك"),
             ("","apps","روابط التطبيقات","بلا صفحة مؤكّدة على أي من المتجرين: فرن. على Google Play وحده: منيو.")])
    def test_numbered_asks_come_first_and_stay_until_he_answers(self):
        self.card(dict(id="table",title="الطاولة",stage="hold",date="2026-12-19",next="ينتظر طاولة للتصوير — قرار المالك"))
        self.event("ask","سؤال قديم",at=ago(hours=4),status="review",owner="المالك",action="",result="",next="أي لون؟")
        book=dict(at=TODAY,covers=["ask"],asks=[dict(n=1,part="يوقف شغلاً",project="menu",title="الأسعار",text="متى تُصحَّح؟\nأ) اليوم؟",until="لا ننشر.",films=["table",3],
                links=[dict(title="القرار",url="https://example.org/a"),dict(title="مكسور",url="javascript:alert(1)")]),
            dict(n=2,project="menu",title="الطاولة",text="وين الطاولة؟",kind="film",video="table"),dict(n=3,project="غريب",title="عام",text="سؤال",since="2027-01-06"),
            dict(n=4,project="menu",title="مجاب",text="سؤال",answer="نعم"),dict(title="بلا رقم",text="سؤال"),"نصّ شارد"])
        file=board.state()/"studio-overview"/"asks.json"; board.write(file,book); got=self.collect()["waiting"]
        self.assertEqual([(x["project"],x["kind"],x["video"],x["title"],x["text"],x["since"]) for x in got],[("menu","question-1","","١. الأسعار","متى تُصحَّح؟\nأ) اليوم؟\nلحد ما تجاوب: لا ننشر.",""),
            ("menu","film","table","٢. الطاولة","وين الطاولة؟",""),("","question-3","","٣. عام","سؤال","2027-01-06")])
        self.assertEqual((got[0]["part"],got[0]["films"],got[0]["links"]),("يوقف شغلاً",["table"],[dict(title="القرار",url="https://example.org/a")]))
        book["asks"][1]["answer"]="هذه صورتها"; book["covers"]=[]; board.write(file,book)
        self.assertEqual([x["title"] for x in self.collect()["waiting"]],["١. الأسعار","٣. عام","سؤال قديم","الطاولة"])
        file.write_text("تالف",encoding="utf-8"); self.assertEqual([x["title"] for x in self.collect()["waiting"]],["سؤال قديم","الطاولة"])
    def test_empty_studio_and_round_trip(self):
        shutil.rmtree(self.p)
        d=self.collect()
        self.assertEqual((d["projects"],d["waiting"]),([],[]))
        board.init("menu","منيو </script>")
        self.script("table",title="الطاولة </script><script>alert(1)</script>")
        self.deliver("table","menu-table-v1.mp4")
        with redirect_stdout(io.StringIO()): d=board.build()
        raw=(meter.STATE/"dashboard.json").read_text(encoding="utf-8")
        self.assertEqual((json.loads(raw),d["schema"],d["demo"]),(d,2,False))
        page=(meter.STATE/"dashboard.html").read_text(encoding="utf-8")
        self.assertEqual(json.loads(re.search(r'type="application/json">(.*?)</script>',page,re.S)[1]),d)
    def test_size_guard_drops_old_pictures_and_keeps_words(self):
        film=lambda i,state,at:dict(id=i,state=state,deliveredAt=at,thumb="x"*1000)
        d=dict(projects=[dict(videos=[film("new","delivered",TODAY),film("old","delivered",ago(days=3)),film("gone","replaced",TODAY)],
            pictures=[dict(id="p",madeAt=TODAY,thumb="y"*1000)])])
        size=len(json.dumps(d,ensure_ascii=False,separators=(",",":")))
        m.fit(d,size)
        self.assertTrue(all(v["thumb"] for v in d["projects"][0]["videos"]))
        m.fit(d,size-1500)
        self.assertEqual({v["id"]:bool(v["thumb"]) for v in d["projects"][0]["videos"]},{"new":True,"old":False,"gone":False})
        self.assertTrue(d["projects"][0]["pictures"][0]["thumb"])
        page=lambda:dict(title="صفحة",thumb="z"*1000)
        d["projects"][0]["pictures"]+=[dict(id="late",madeAt=TODAY,thumb="y"*1000,slides=[page()]),dict(id="early",madeAt=ago(days=5),thumb="y"*1000,slides=[page()])]
        m.fit(d,len(json.dumps(d,ensure_ascii=False,separators=(",",":")).encode())-1500)   # الصفحات قبل أي عمل، وأقدمها أولاً
        self.assertEqual([(x["id"],bool(x["thumb"]),[bool(s["thumb"]) for s in x.get("slides",[])]) for x in d["projects"][0]["pictures"]],
            [("p",True,[]),("late",True,[False]),("early",True,[False])])
        self.assertTrue(d["projects"][0]["videos"][0]["thumb"])
    def test_the_packed_report_is_smaller_and_opens_as_the_same_report(self):
        shot=lambda n:"data:image/webp;base64,"+n*400
        d=dict(schema=2,demo=False,at=TODAY,hub=dict(note="نصّ يتكرّر "*900),projects=[
            dict(id="menu",name="منيو </script>",videos=[dict(id="a",thumb=shot("A")),dict(id="b",thumb=None),dict(id="c",thumb="")],
                pictures=[dict(id="p",thumb=shot("A"),slides=[dict(title="أولى",thumb=shot("B")),dict(title="ثانية",thumb=None)])]),
            dict(id="empty")])
        kept=json.dumps(d,ensure_ascii=False)
        small=m.pack(d)
        text=m.line(small)
        self.assertEqual((small["schema"],small["demo"],small["at"],small["projects"]),(2,False,TODAY,[]))   # ما يفحصه العارض قبل أن يعرض
        self.assertEqual(small["t"],[shot("A"),shot("B")])   # لقطة في موضعين تُكتب مرة
        self.assertLess(len(text.encode()),len(m.line(d).encode())/3)
        self.assertEqual(m.unpack(json.loads(text)),d)
        self.assertEqual((json.dumps(d,ensure_ascii=False),m.line(m.pack(d))),(kept,text))   # الأصل لا يُمسّ، والضغط نفسه كل مرة
        self.assertIs(m.unpack(d),d)
    def test_words_never_push_the_pictures_out(self):
        d=lambda:dict(schema=2,demo=False,at=TODAY,projects=[dict(id="menu",notes=[dict(text="موقف يتكرّر بكلمات قريبة. "*2000)],
            videos=[dict(id=str(i),state="delivered",deliveredAt=ago(days=i),thumb=f"{i}"*3000) for i in range(9)],pictures=[])])
        shown=lambda x:[v["id"] for v in x["projects"][0]["videos"] if v["thumb"]]
        size=lambda x:len(m.line(m.pack(x)).encode())
        with patch.object(m,"PACKED",True),patch.object(m,"REPORT",40_000):   # كله فوق مئة ألف، ومضغوطاً تحت الحدّ
            x=d();self.assertGreater(len(m.line(x).encode()),110_000)
            m.trim(x,lambda text:None)
            self.assertEqual(x,d())
        with patch.object(m,"PACKED",True),patch.object(m,"REPORT",20_000):   # وحين يزيد المضغوط نفسه: الأقدم أولاً، والباقي تحت الحدّ
            x=d();m.trim(x,lambda text:None)
            self.assertLessEqual(size(x),20_000)
            self.assertEqual(shown(x),[str(i) for i in range(len(shown(x)))])
            self.assertGreater(len(shown(x)),3)
        with patch.object(m,"PACKED",False),patch.object(m,"REPORT",110_000):   # عارض لا يفكّ: الحدّ على التقرير كما هو
            x=d();m.trim(x,lambda text:None)
            self.assertLessEqual(len(m.line(x).encode()),110_000)
            self.assertTrue(3<len(shown(x))<9,shown(x))
    def test_the_page_knows_every_role_of_the_team(self):
        import publish_board,team   # دور لا يعرفه القالب يوقف رفع التقرير كله
        self.assertEqual(publish_board.template_dicts()["roles"],set(team.ROLES))
    def test_publishing_text_is_slim_and_never_stops_the_report(self):
        import publish
        item=lambda i,status,**k:dict(dict(item=i,kind="video",lang="ar",asset=dict(name=i+".mp4",fileId="file-"+i,url="https://example.org",seconds=20,ratio=None),message="رسالة",
            cover=dict(title="غلاف",scene=3),platforms=dict(instagram=dict(caption="نص")),status=status,problems=["داخلي"],warnings=["داخلي"]),**k)
        full=dict(schema=1,checked="2026-12-20",projects=[dict(id="menu",name="منيو",url="https://example.org",counts={},
            pages=dict(status="reviewed",strategy="خطة",platforms=dict(instagram=dict(bio="نبذة")),warnings=["داخلي"],reviewedBy="محرر"),
            items=[item("table","reviewed",posted=[dict(site="instagram",at="2026-12-20T10:00:00+03:00",state="published")]),item("queue","missing",cover=None),item("cup","draft",cover=None)])],
            platforms=dict(instagram=dict(name="إنستغرام",core=True,fields=dict(caption=dict(max=2200,joined=["hashtags"]),alt=dict(max=100)),formats=dict(reel=dict(maxSeconds=90)))))
        with patch.object(publish,"board_data",lambda root:full if root==self.r else None): d=self.collect()["publish"]
        self.assertEqual(d["platforms"],dict(instagram=dict(name="إنستغرام",fields=dict(caption=dict(joined=["hashtags"])),formats={})))
        p=d["projects"][0]
        self.assertEqual((p["missing"],[x["item"] for x in p["items"]],p["items"][0]["asset"],p["items"][0]["cover"]),(1,["table","cup"],dict(fileId="file-table"),dict(title="غلاف")))
        self.assertEqual([x.get("posted") for x in p["items"]],[[dict(site="instagram",at="2026-12-20T10:00:00+03:00",state="published")],None])
        self.assertEqual(p["pages"],dict(status="reviewed",strategy="خطة",platforms=dict(instagram=dict(bio="نبذة"))))
        self.assertNotIn("داخلي",json.dumps(d,ensure_ascii=False))
        said=io.StringIO()
        with patch.object(publish,"board_data",side_effect=KeyError("x")),redirect_stderr(said): d=self.collect()
        self.assertEqual((d["projects"][0]["id"],"publish" in d),("menu",False))
        self.assertIn("قسم النشر",said.getvalue())

@unittest.skipUnless(Image,"Pillow")
class Pictures(Case):
    def art(self,size=(540,960),grain=60):
        """بقع ألوان ثابتة البذرة: كلما كبرت حبّتها قلّ ازدحام الصورة وسهل ضغطها."""
        w,h=size[0]//grain,size[1]//grain
        return Image.frombytes("RGB",(w,h),random.Random(grain).randbytes(w*h*3)).resize(size,Image.BICUBIC)
    def test_every_kind_fits_its_limit(self):
        f=self.r/"a.png"
        for grain,least in ((90,170),(4,100)):   # رسم مسطّح، ثم أزحم ما يمكن: لا تبقى صورة بلا لقطة
            self.art(grain=grain).save(f)
            raw=m.picture(f)
            self.assertTrue(m.fits(raw,m.PICTURE))
            self.assertGreaterEqual(Image.open(io.BytesIO(raw)).width,least)
        logo=self.art((600,300),6).convert("RGBA")
        logo.putalpha(Image.new("L",(600,300),255).rotate(20))
        logo.save(f)
        self.assertTrue(m.fits(m.emblem(f),m.LOGO))
        self.assertEqual(Image.open(io.BytesIO(m.emblem(f))).mode,"RGBA")
    def test_a_thumbnail_is_made_once_and_follows_its_source(self):
        f=self.r/"a.png"
        self.art().save(f)
        made=[]
        def make(x):
            made.append(x)
            return m.picture(x)
        first=m.Shelf(9).get("picture","k",f,make)
        self.assertEqual((m.Shelf(9).get("picture","k",f,make),len(made)),(first,1))
        os.utime(f,(1,1))
        late=m.Shelf(0)
        self.assertEqual((late.get("picture","k",f,make),late.left,len(made)),(first,1,1))
        second=m.Shelf(9).get("picture","k",f,make)
        self.assertNotEqual(second,first)
        self.assertEqual((len(made),[x.name for x in (meter.STATE/"thumbs").iterdir()]),(2,[second.name]))
        self.assertEqual(m.Shelf(9).get("picture","k",None,make),second)
        self.assertEqual(m.Shelf(9).get("picture","k",f,lambda x:(_ for _ in ()).throw(OSError())),second)
        self.assertIsNone(m.Shelf(9).get("picture","other",None,make))
        self.assertEqual(m.Shelf(9).get("picture","k",self.r/"deleted.png",make),second)
        gone=self.r/"thumb-1-1.webp"   # حذفها بناء آخر بين الفهرسة والقراءة
        self.assertEqual((m.uri(gone),m.area(gone),m.ground(gone,{})),(None,(None,None),None))
    def test_a_film_rendered_on_another_machine_is_not_sent_back_to_recording(self):
        """الفيلم على جهاز من صدّره، ولا يصل غيره إلا لقطته وتوقيت كلامه: بلاهما كانت لوحته تقول «تسجيل الصوت» لفيلم جاهز."""
        film=self.script("tables-01")
        self.assertEqual(m.progress("menu","tables-01")[0],"script")
        f=film/"edit"/"take-01"/"timings.json"
        board.write(f,{})
        self.age(f,dt.timedelta(minutes=30))
        self.assertEqual(m.progress("menu","tables-01"),("voice",m.clock((NOW-dt.timedelta(minutes=30)).timestamp())))
        head="film-"+hashlib.sha256(b"menu/tables-01").hexdigest()[:16]
        (meter.STATE/"thumbs").mkdir(parents=True)
        (meter.STATE/"thumbs"/f"{head}-500-{int(NOW.timestamp())}.2.webp").write_bytes(b"x")
        self.assertEqual(m.progress("menu","tables-01"),("rendered",m.clock(NOW.timestamp())))
        self.assertEqual(m.progress("menu","chairs-01")[0],"")
    def test_one_logo_on_two_machines_is_one_thumbnail(self):
        """وقت الملف يختلف بين جهازين، فكان كل منهما يعيد صنع لقطة الآخر في كل بناء."""
        f=self.r/"logo.png"
        self.art().save(f)
        crc=lambda x:zlib.crc32(x.read_bytes())
        first=m.Shelf(9).get("logo","menu",f,m.emblem,mark=crc)
        os.utime(f,(1,1))
        self.assertEqual(m.Shelf(0).get("logo","menu",f,m.emblem,mark=crc),first)
        self.art(grain=7).save(f)
        self.assertNotEqual(m.Shelf(9).get("logo","menu",f,m.emblem,mark=crc),first)
    def test_a_new_cutting_rule_remakes_what_was_kept(self):
        f=self.r/"a.png"
        self.art().save(f)
        old=m.Shelf(9).get("film","k",f,m.picture)
        late=m.Shelf(0)
        self.assertEqual((late.get("film","k",f,m.picture,".9"),late.left),(old,1))   # لا وقت الآن: القديمة تبقى معروضة
        new=m.Shelf(9).get("film","k",f,m.picture,".9")
        self.assertNotEqual(new,old)
        self.assertEqual(([x.name for x in (meter.STATE/"thumbs").iterdir()],m.Shelf(9).kept("film","k")),([new.name],new))
    def test_a_nearly_empty_frame_is_brought_close_to_its_drawing(self):
        dark,pink,white=(8,22,49),(220,40,120),(240,240,240)
        im=Image.new("RGB",(540,960),dark)
        im.paste(white,(380,30,500,48))      # ترويسة
        im.paste(pink,(40,760,130,764))      # خطّ التقدّم
        im.paste(white,(200,380,340,520))    # الرسم
        im.paste(pink,(180,560,360,590))     # عنوانه
        z=m.closeup(im)
        self.assertEqual((z.width<=300,round(z.width/z.height,2)),(True,.56))
        count=lambda x,c:sum(n for n,v in x.getcolors(1<<20) if v==c)
        self.assertEqual((count(z,white),count(z,pink)),(140*140,180*30))
        im.paste(white,(20,600,520,640))     # رسم بعرض الإطار لا يُقصّ منه شيء
        self.assertEqual(m.closeup(im).size,im.size)
        for full in (self.art(),Image.new("RGB",(540,960),dark)): self.assertEqual(m.closeup(full).size,full.size)
    def test_gallery_shows_the_newest_uploaded_edition_once(self):
        folder=meter.STATE/"images"
        folder.mkdir(parents=True)
        rows=[]
        for i,(name,k) in enumerate({"menu-poster-ar.png":{},"menu-poster-ar-v2.png":{},"menu-poster-en.png":{},"menu-story-ar.png":dict(match=False),
                "../menu.png":{},"other-poster-ar.png":dict(project="other")}.items()):
            f=folder/f"local-{i}.png"
            self.art((216,270),20+i).save(f)
            rows.append(dict(dict(project="menu",kind="poster",name=name,fileId=f"picture-{i}",match=True,sha256=hashlib.sha256(f.read_bytes()).hexdigest()),**k))
        board.write(board.state()/"images.json",rows)
        got=self.collect()["projects"][0]["pictures"]
        self.assertEqual({x["id"]:(x["edition"],x["lang"],x["label"],x["drive"]["id"]) for x in got},
            {"menu-poster-ar":(2,"ar","ملصق","picture-1"),"menu-poster-en":(1,"en","ملصق","picture-2")})
        for x in got:
            im=Image.open(io.BytesIO(binary(x["thumb"])))
            self.assertEqual((im.size,round(x["w"]/x["h"],1)),((x["w"],x["h"]),.8))
            self.assertLessEqual(len(x["thumb"]),m.PICTURE)
        shutil.rmtree(folder)
        self.assertEqual(self.collect()["projects"][0]["pictures"],got)
    def kit(self,vid,pages,upload=True,**k):
        """حزمة فيلم كما تكتبها film_kit.py: صور في مجلد تصديره، وسجلّ ما رُفع منها، وسطر لكل صورة في سجل الصور."""
        folder=studio.new("menu",vid)/"export"/"kit"
        folder.mkdir(parents=True)
        lang="en" if vid.endswith("-en") else "ar"
        topic=vid.removesuffix("-en")
        files=[("cover.png","cover",f"menu-{topic}-cover-{lang}-v1.png")]+[(f"card-{i:02d}.png","carousel",f"menu-{topic}-carousel-{lang}-{i:02d}-v1.png") for i in range(1,pages+1)]
        rows,sent=[],[]
        for i,(file,kind,name) in enumerate(files):
            self.art((216,384 if kind=="cover" else 270),18+i+len(vid)).save(folder/file)
            self.age(folder/file,dt.timedelta(hours=3))
            sha=hashlib.sha256((folder/file).read_bytes()).hexdigest()
            sent.append(dict(file=file,name=name,fileId=f"{vid}-{i:03d}",sha256=sha))
            rows.append(dict(dict(project="menu",kind=kind,topic=topic,lang=lang,name=name,fileId=f"{vid}-{i:03d}",sha256=sha,match=True),**k))
        sent.append(dict(file="captions.srt",name="x.srt",fileId=vid+"-srt",sha256="b"*64))
        board.write(folder/"kit.json",dict(project="menu",video=vid,cards=[dict(file=f"card-{i:02d}.png",title=f"صفحة\n{i}") for i in range(1,pages+1)],**(dict(drive=sent) if upload else {})))
        f=board.state()/"images.json"
        board.write(f,board.read(f,[])+rows)
        return folder
    def test_a_carousel_is_one_work_and_a_cover_belongs_to_its_film(self):
        self.script("table",title="الطاولة تنتظر")
        self.script("table-en","How long?","A table is waiting")
        for vid in ("table","table-en"): self.deliver(vid,vid+"-v1.mp4")
        self.kit("table",3)
        self.kit("table-en",2)
        p=self.collect()["projects"][0]
        got={x["id"]:(x["label"],x["title"],x["lang"],x["video"],x["madeAt"],[s["title"] for s in x["slides"]]) for x in p["pictures"]}
        self.assertEqual(got,{"menu-table-carousel-ar":("صور متتابعة","الطاولة تنتظر","ar","table",ago(hours=3),["صفحة 1","صفحة 2","صفحة 3"]),
            "menu-table-carousel-en":("صور متتابعة","A table is waiting","en","table-en",ago(hours=3),["صفحة 1","صفحة 2"])})
        x=next(x for x in p["pictures"] if x["lang"]=="ar")
        self.assertEqual(([s["drive"]["id"] for s in x["slides"]],x["drive"]["id"]),(["table-001","table-002","table-003"],"table-001"))
        self.assertIsNone(x["slides"][0]["thumb"])   # هي صورة العمل نفسها
        for s in x["slides"][1:]: self.assertLessEqual(len(s["thumb"]),m.PAGE)
        self.assertEqual({v["id"]:(v["cover"],v["captions"]) for v in p["videos"]},
            {"table":(dict(id="table-000"),dict(id="table-srt")),"table-en":(dict(id="table-en-000"),dict(id="table-en-srt"))})
    def test_carousel_pages_keep_their_order_and_newest_edition(self):
        rows=[("menu-queue-carousel-ar-02-v1.png","page-2-old"),("menu-queue-carousel-ar-02-v2.png","page-2-new"),("menu-queue-carousel-ar-10-v1.png","page-10"),
            ("menu-queue-carousel-ar-01-v1.png","page-1-one"),("menu-queue-cover-en-v1.png","cover-lost")]
        board.write(board.state()/"images.json",[dict(project="menu",kind="cover" if "cover" in n else "carousel",name=n,fileId=i,match=True,sha256=hashlib.sha256(n.encode()).hexdigest()) for n,i in rows])
        got={x["id"]:x for x in self.collect()["projects"][0]["pictures"]}
        x=got["menu-queue-carousel-ar"]
        self.assertEqual(([s["drive"]["id"] for s in x["slides"]],x["edition"],x["madeAt"],x["title"],x["video"]),(["page-1-one","page-2-new","page-10"],2,None,"",""))
        # غلاف لا فيلم له هنا يبقى صورة، ولا يضيع
        self.assertEqual([got["menu-queue-cover-en"][k] for k in ("label","lang","video")],["غلاف فيديو","en",""])
    def test_a_full_report_gets_lighter_pictures_before_any_is_left_out(self):
        size=lambda d:len(json.dumps(d,ensure_ascii=False,separators=(",",":")).encode())
        shelf,names=m.Shelf(30),{}
        def thumb(kind,key,make,grain):
            f=self.r/(key+".png")
            self.art(grain=grain).save(f)
            text=shelf.uri(shelf.get(kind,key,f,make))
            names[key]=text
            return text
        still=lambda f:m.squeeze(Image.open(f).convert("RGB"),((180,62),(120,4)),m.FILM)
        film=lambda i,state,at,grain:dict(id=i,state=state,deliveredAt=at,thumb=thumb("film",i,still,grain))
        d=dict(projects=[dict(videos=[film("new","delivered",TODAY,40),film("old","delivered",ago(days=3),44),film("gone","replaced",ago(days=4),48)],
            pictures=[dict(id="set",madeAt=ago(days=5),thumb=thumb("picture","set",m.picture,41),slides=[dict(title="أولى",thumb=None),dict(title="ثانية",thumb=thumb("page","two",m.leaf,42))])])])
        of=lambda:{**{v["id"]:v["thumb"] for v in d["projects"][0]["videos"]},"set":d["projects"][0]["pictures"][0]["thumb"],"two":d["projects"][0]["pictures"][0]["slides"][1]["thumb"]}
        order=[]
        while any(of().values()):   # حدّ أصغر ببايت واحد يغيّر لقطة واحدة، فيظهر الترتيب خطوة خطوة
            was=of()
            m.fit(d,size(d)-1,shelf.light)
            changed=[k for k,v in of().items() if v!=was[k]]
            self.assertEqual(len(changed),1)
            order.append((changed[0],"أخفّ" if of()[changed[0]] else "تُركت"))
            if order[-1][1]=="أخفّ": self.assertLess(len(of()[changed[0]]),.7*len(names[changed[0]]))
        self.assertEqual(order,[(k,"أخفّ") for k in ("gone","set","old","new","two")]+[(k,"تُركت") for k in ("gone","two","set","old","new")])
        made=lambda:sorted((x.name,x.stat().st_mtime_ns) for x in (m.meter.STATE/"thumbs").glob("light-*"))
        kept,again=made(),m.Shelf(0)   # المحفوظ يكفي بلا وقت، ولا يُصنع مرتين
        self.assertEqual(len(kept),5)
        self.assertEqual(again.uri(again.kept("film","old")),names["old"])
        self.assertIsNotNone(again.light(names["old"]))
        self.assertEqual(made(),kept)
        self.assertIsNone(again.light("data:image/webp;base64,AAAA"))
    def test_edit_plans_keep_what_the_page_shows(self):
        d=[dict(studio=dict(runs=[dict(id="cut",timeline=[dict(shot="a",title="أول",caption="نص",feature="ميزة",start=0,end=60,also=None,offset=2,cueStart=1,cueEnd=50,focus=[1,2,3,4]),
            dict(shot="b",title="ثان",caption="",feature="ميزة",start=60,end=90,focus=None)])])),dict(studio=None),dict()]
        m.plans(d)
        self.assertEqual(d[0]["studio"]["runs"][0]["timeline"],[dict(shot="a",title="أول",caption="نص",feature="ميزة",start=0,end=60,focus=True),dict(shot="b",title="ثان",caption="",feature="ميزة",start=60,end=90)])
    def test_pages_wait_for_time_without_reading_the_originals(self):
        self.script("table")
        self.deliver("table","table-v1.mp4")
        self.kit("table",3)
        d=self.collect(0)["projects"][0]["pictures"][0]
        self.assertEqual((d["thumb"],d["madeAt"],[s["thumb"] for s in d["slides"]]),(None,ago(hours=3),[None]*3))   # الوقت من الأصل ولو لم تُصنع لقطته
        read=[]
        late=m.Shelf(0)
        self.assertIsNone(late.once("page","k",lambda:read.append(1),m.leaf))
        self.assertEqual((late.left,read),(1,[]))
    def test_logo_family_and_a_ground_that_shows_it(self):
        library=studio.initialize("menu")/"library"
        library.mkdir(exist_ok=True)
        mark=Image.new("RGBA",(400,200),(0,0,0,0))
        mark.paste((255,255,255,255),(60,60,340,140))
        mark.save(library/"white.png")
        mark.paste((20,30,60,255),(60,60,340,140))
        mark.save(library/"dark.png")
        look=dict(palette=dict(vivid="#12AB90",ink="#0A2030",bad="red"),logo="white.png")
        for logo,ground in (("white.png","#0A2030"),("dark.png","#FFFFFF")):
            board.write(self.p/"family.json",dict(look,logo=logo))
            p=self.collect()["projects"][0]
            self.assertEqual((p["logoGround"],p["family"],p["color"]),(ground,"independent",dict(vivid="#12AB90",ink="#0A2030")))
            self.assertLessEqual(len(p["logo"]),m.LOGO)
        self.assertGreater(Image.open(io.BytesIO(binary(p["logo"]))).width/Image.open(io.BytesIO(binary(p["logo"]))).height,3)
        for bad in ("../white.png","missing.png",None):
            board.write(self.p/"family.json",dict(look,logo=bad))
            shutil.rmtree(meter.STATE/"thumbs",ignore_errors=True)
            self.assertEqual([self.collect()["projects"][0][k] for k in ("logo","logoGround")],[None,None])
        self.assertEqual(board.init("lynomia-sample") and board.project_data("lynomia-sample")["family"],"lynomia")
    def test_report_survives_without_the_image_library(self):
        self.script("table")
        with patch.object(m,"Image",None): d=self.collect()
        self.assertIsNone(d["projects"][0]["videos"][0]["thumb"])
    @unittest.skipUnless(shutil.which("ffmpeg"),"ffmpeg")
    def test_frame_is_taken_before_an_early_second_scene(self):
        folder=self.script("table")
        movie=folder/"export"/"cut-01.mp4"
        subprocess.run(["ffmpeg","-v","error","-nostdin","-f","lavfi","-i","color=red:s=270x480:r=30:d=1.2","-f","lavfi","-i","color=blue:s=270x480:r=30:d=1.3",
            "-filter_complex","[0][1]concat","-pix_fmt","yuv420p",str(movie)],check=True,timeout=30)
        def colour():
            shutil.rmtree(meter.STATE/"thumbs",ignore_errors=True)
            v=self.collect()["projects"][0]["videos"][0]
            self.assertLessEqual(len(v["thumb"]),m.FILM)
            im=Image.open(io.BytesIO(binary(v["thumb"])))
            self.assertEqual(round(im.width/im.height,2),.56)
            r,g,b=im.convert("RGB").getpixel((im.width//2,im.height//2))
            return "red" if r>b else "blue"
        self.assertEqual(colour(),"blue")
        board.write(folder/"edit"/"take-01"/"timings.json",dict(cues=[dict(startSec=0),dict(startSec=1.2)]))
        self.assertEqual(colour(),"red")
        (folder/"export"/"cut-01.srt").write_text("1\n00:00:00,000 --> 00:00:02,000\nأ\n\n2\n00:00:02,100 --> 00:00:02,400\nب\n",encoding="utf-8")
        self.assertEqual(colour(),"blue")
        self.deliver("table","menu-table-v1.mp4",run="cut-01-lufs")
        self.assertEqual(m.movie("menu","table","cut-01-lufs"),movie)

if __name__=="__main__": unittest.main()
