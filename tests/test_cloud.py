import json, tempfile, unittest
from unittest.mock import patch
from pathlib import Path
import cloud,studio
from tools import meter

class Web(unittest.TestCase):
    def setUp(self):
        self.work=tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        r=Path(self.work.name).resolve()
        for key,val in (("ROOT",r),("STATE",r/".studio-local")):
            ctx=patch.object(meter,key,val)
            ctx.start()
            self.addCleanup(ctx.stop)
        self.folder="drive_folder_123"
        self.p=studio.new("demo","reel")/"export"/"v1.mp4"
        self.p.write_bytes(b"test-binary")
        _,self.info=cloud.describe("demo","reel","v1.mp4")
        self.remote=dict(self.info,id="video_1234",parents=[self.folder],trashed=False)
    def test_sanitized(self):
        p=cloud.checkpoint("demo")/"MEMORY.md"
        p.write_text("Keep me",encoding="utf8")
        self.assertEqual((cloud.checkpoint("demo")/"MEMORY.md").read_text(),"Keep me")
        r=cloud.save(self.info,{**self.remote,"other":"DONT_STORE"},self.folder)
        self.assertNotIn("DONT_STORE",json.dumps(r))
        self.assertEqual(r["status"],"checksum-verified")
        self.assertEqual(r,cloud.save(self.info,self.remote,self.folder))
    def test_metadata_only(self):
        data={k:v for k,v in self.remote.items() if "Checksum" not in k}
        self.assertEqual(cloud.verify(self.info,data,self.folder)["status"],"metadata-only")
    def test_mismatches(self):
        for change in [dict(sha256Checksum='abc'),dict(size=100),dict(parents=['another']),dict(trashed=True),dict(mimeType='application/pdf')]:
            with self.assertRaises(ValueError):
                cloud.verify(self.info,{**self.remote,**change},self.folder)
    def test_private(self):
        with patch.object(cloud,"get",return_value={"mimeType":"application/vnd.google-apps.folder","shared":True,"capabilities":{"canAddChildren":True}}):
            with self.assertRaises(ValueError): cloud.upload(self.p,self.info,self.folder)
    def test_not_an_export(self):
        for n in ['../raw/a.mp4','A.mp4','.env','bad.py','v1.mp4.txt','/tmp/secret.mp4']:
            with self.assertRaises(ValueError): cloud.describe("demo","reel",n)
    def test_existing(self):
        with patch.object(cloud,'call',return_value=(200,{},{"files":[self.remote]})):
            self.assertEqual(cloud.existing(self.folder,self.info),self.remote)
        with patch.object(cloud,'call',return_value=(200,{},{"files":[self.remote,self.remote]})):
            with self.assertRaises(ValueError): cloud.existing(self.folder,self.info)
    def test_upload_in_pieces(self):
        folder={"mimeType":"application/vnd.google-apps.folder","shared":False,"capabilities":{"canAddChildren":True}}
        status=[(200,{},folder),(200,{},{"files":[]}),
                (200,{"Location":"https://www.googleapis.com/upload/drive/v3/files?upload_id=abc"},{}),
                (308,{"Range":"bytes=0-5"},{}),(200,{},{"id":"video_1234"}),(200,{},self.remote)]
        with patch.object(cloud,"call",side_effect=status) as api,patch.object(cloud,"CHUNK",6):
            actual=cloud.upload(self.p,self.info,self.folder)
            calls=api.call_args_list
            self.assertEqual(actual,self.remote)
            self.assertEqual(calls[3].args[2]+calls[4].args[2],self.p.read_bytes())
            self.assertEqual(calls[4].args[3]['Content-Range'],'bytes 6-10/11')
    def test_url(self):
        for bad in ['https://other.invalid/drive/v3/files','http://www.googleapis.com/drive/v3/files','https://www.googleapis.com@invalid.test/upload/drive/v3/files']:
            with self.assertRaises(ValueError):cloud.call('POST',bad)
