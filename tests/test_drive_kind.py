"""نوع الملف المرفوع يُقرأ من محتواه: صورة مرفوعة بنوع فيديو تصل كاملة البصمة وتُفتح مكسورة."""
import pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import drive_upload as D

PNG = b'\x89PNG\r\n\x1a\n' + b'\0' * 32
MP4 = b'\0\0\0\x20ftypisom' + b'\0' * 32


class Kind(unittest.TestCase):
    def put(self, name, data):
        p = pathlib.Path(self.d.name) / name; p.write_bytes(data); return p

    def setUp(self):
        self.d = tempfile.TemporaryDirectory(); self.addCleanup(self.d.cleanup)

    def test_each_file_gets_its_own_type(self):
        for name, data, mime in [('a.png', PNG, 'image/png'), ('a.mp4', MP4, 'video/mp4'), ('a.json', b'{"x":1}', 'application/json'),
                                 ('a.jpg', b'\xff\xd8\xff\xe0', 'image/jpeg'), ('a.pdf', b'%PDF-1.7', 'application/pdf')]:
            self.assertEqual(D.kind(self.put(name, data)), mime)

    def test_content_must_agree_with_the_name(self):
        for name, data in [('a.png', MP4), ('a.mp4', PNG), ('a.xyz', PNG)]:
            with self.assertRaises(SystemExit):
                D.kind(self.put(name, data))

    def test_no_default_type_left(self):
        src = pathlib.Path(D.__file__).read_text(encoding='utf-8')
        self.assertNotIn("default='video/mp4'", src)


if __name__ == '__main__':
    unittest.main()
