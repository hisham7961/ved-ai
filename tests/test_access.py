import contextlib, datetime as dt, hashlib, io, json, struct, sys, tempfile, threading, time, types, unittest, zipfile
from pathlib import Path
from unittest import mock
import access, board, tools
from tools import meter

SAID = 'تمام، جهّز المسودة وجدولها بنفسك'


# ---- مُرمِّز صغير: يبني ملف APK بمانيفست ثنائي وتوقيعات v1 وv2 وv3 من شهادة مختلقة

def pool(words, wide):
    body, offs = b'', []
    for w in words:
        offs.append(len(body)); raw = w.encode('utf-16-le' if wide else 'utf-8')
        size = lambda n: bytes([n]) if n < 128 else bytes([0x80 | n >> 8, n & 255])
        body += struct.pack('<H', len(w)) + raw + b'\0\0' if wide else size(len(w)) + size(len(raw)) + raw + b'\0'
    body += b'\0' * (-len(body) % 4); start = 28 + 4 * len(words)
    return struct.pack('<HHI5I', 1, 28, start + len(body), len(words), 0, 0 if wide else 0x100, start, 0) + struct.pack(f'<{len(words)}I', *offs) + body


def manifest(rows, wide=False, blind=False):
    """rows: [(العنصر، {الخاصية: قيمة})]. blind يحذف أسماء الخصائص كما تفعل أدوات التعمية، فيبقى رقمها وحده."""
    ids = {v: k for k, v in access.NAMES.items()}; known = [a for a in ids if any(a in r for _, r in rows)]; words = list(known)
    def w(s):
        if s not in words: words.append(s)
        return words.index(s)
    out = b''
    for tag, attrs in rows:
        body = b''
        for a, v in attrs.items():
            sort, value, raw = (3, w(v), w(v)) if isinstance(v, str) else (0x12, 0xffffffff if v else 0, 0xffffffff) if isinstance(v, bool) else (1, v[0], 0xffffffff) if isinstance(v, tuple) else (0x10, v, 0xffffffff)
            body += struct.pack('<IIIHBBI', 0xffffffff, w(a), raw, 8, 0, sort, value)
        out += struct.pack('<HHIII', 0x102, 16, 36 + len(body), 1, 0xffffffff) + struct.pack('<IIHHHHHH', 0xffffffff, w(tag), 20, 20, len(attrs), 0, 0, 0) + body
    names = ['' if blind and i < len(known) else s for i, s in enumerate(words)]
    out = pool(names, wide) + struct.pack(f'<HHI{len(known)}I', 0x180, 8, 8 + 4 * len(known), *[ids[a] for a in known]) + out
    return struct.pack('<HHI', 3, 8, 8 + len(out)) + out


def tlv(tag, *parts):
    b = b''.join(parts); n = len(b); return bytes([tag]) + (bytes([n]) if n < 128 else bytes([0x82]) + n.to_bytes(2, 'big')) + b
def cert(serial): return tlv(0x30, tlv(0x30, tlv(0xa0, tlv(2, b'\2')), tlv(2, bytes([serial])), tlv(0x30, b''), tlv(0x30, tlv(0x0c, b'demo')), b''.join(tlv(4, b'x' * 90) for _ in range(3))), tlv(3, b'\0'))
def pkcs7(leaf, *chain):
    signer = tlv(0x30, tlv(2, b'\1'), tlv(0x30, tlv(0x30, tlv(0x0c, b'demo')), tlv(2, bytes([leaf]))), tlv(0x30, b''))
    return tlv(0x30, tlv(6, b'\x2a'), tlv(0xa0, tlv(0x30, tlv(2, b'\1'), tlv(0x31, b''), tlv(0x30, b''), tlv(0xa0, *[cert(c) for c in (*chain, leaf)]), tlv(0x31, signer))))
def lp(b): return struct.pack('<I', len(b)) + b
def sha(n): return hashlib.sha256(cert(n)).hexdigest()


ROWS = [('manifest', dict(versionCode=7, versionCodeMajor=1, versionName='1.4.2', package='org.example.demo')), ('uses-sdk', dict(minSdkVersion=24, targetSdkVersion=35)),
        ('uses-permission', dict(name='android.permission.CAMERA')), ('uses-permission', dict(name='android.permission.INTERNET')), ('application', dict(label='تجربة', debuggable=False))]


def apk(file, rows=ROWS, v1=5, v2=5, v3=5, extra=(), **k):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        z.writestr('AndroidManifest.xml', manifest(rows, **k))
        if v1: z.writestr('META-INF/CERT.RSA', pkcs7(v1, 9))
        for n, body in extra: z.writestr(n, body)
    raw = b.getvalue(); at = struct.unpack_from('<I', raw, raw.rfind(b'PK\5\6') + 16)[0]; pairs = b''
    for number, c, tail in ((0x7109871a, v2, b''), (0xf05368c0, v3, struct.pack('<II', 24, 0x7fffffff) + lp(b''))):
        if c: body = lp(lp(lp(lp(b'digest')) + lp(lp(cert(c))) + tail)) and struct.pack('<I', number) + lp(lp(lp(lp(lp(b'digest')) + lp(lp(cert(c))) + tail))); pairs += struct.pack('<Q', len(body)) + body
    if pairs:
        n = struct.pack('<Q', len(pairs) + 24); sig = n + pairs + n + b'APK Sig Block 42'; end = bytearray(raw[at:]); i = end.rfind(b'PK\5\6'); struct.pack_into('<I', end, i + 16, at + len(sig)); raw = raw[:at] + sig + bytes(end)
    Path(file).write_bytes(raw); return Path(file)


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.r = Path(t.name).resolve(); self.s = self.r / 'studio-state'
        for p in (mock.patch.object(meter, 'ROOT', self.r), mock.patch.object(meter, 'STATE', self.r / '.studio-local')): p.start(); self.addCleanup(p.stop)
        self.project('demo', url='demo.example.org', apps=dict(play='https://play.google.com/store/apps/details?id=org.example.demo', playName='تجربة'))
        self.project('other', url='shared.example.org'); self.project('third', url='shared.example.org')
        access.seed()
        with access.edit('demo') as d: access.target(d, 'dashboard', 'https://admin.example.org/', id='admin', belongs='اختبار', login='env', status='needs-login')
    def project(self, name, **fam):
        (self.s / name).mkdir(parents=True); (self.s / name / 'family.json').write_text(json.dumps(fam), encoding='utf-8')
    def file(self, p='demo'): return json.loads((self.s / p / 'access.json').read_text(encoding='utf-8'))
    def log(self, p='demo'): return [json.loads(x) for x in (self.s / p / 'access.log.jsonl').read_text(encoding='utf-8').splitlines()]
    def no(self, d, has=''): self.assertFalse(d.ok, d); self.assertEqual(d.grant, ''); self.assertIn(has, d.why)
    def bend(self, **k):
        """يعدّل آخر إذن في الملف بيد، كما قد يفعل من يتجاوز الأداة."""
        d = self.file(); d['grants'][-1].update(k); (self.s / 'demo/access.json').write_text(json.dumps(d), encoding='utf-8')


class Closed(Base):
    def test_unknown_state_is_no(self):
        for bad in ('Off', 'paused', 'stopped', None):
            d = self.file(); d['targets'][0]['status'] = bad; (self.s / 'demo/access.json').write_text(json.dumps(d), encoding='utf-8'); self.no(access.allowed('demo', d['targets'][0]['id'], 'open'))

    def test_switch_and_password_in_words(self):
        access.switch('demo', 'admin', False); self.no(access.allowed('demo', 'admin', 'open'), 'موقوف'); self.assertEqual(access.switch('demo', 'admin', True), 'needs-login')
        with self.assertRaisesRegex(ValueError, 'كلمة سر'): access.grant('demo', 'admin', 2, 'أذنت لك، وكلمة المرور Zx9' + '!kkP2wq')

    def test_grant_numbers_never_repeat(self):
        a, b = (access.grant('demo', 'admin', 2, f'أذنت لك بالتصوير {n}') for n in (1, 2)); d = self.file(); d['grants'].pop(0); (self.s / 'demo/access.json').write_text(json.dumps(d), encoding='utf-8')
        self.assertEqual(access.grant('demo', 'admin', 2, 'أذنت لك بالتصوير ثالثاً')['id'], 'g3')
        d = self.file(); d['grants'].append(dict(d['grants'][0])); (self.s / 'demo/access.json').write_text(json.dumps(d), encoding='utf-8'); self.no(access.allowed('demo', 'admin', 'shot'), 'مكرّر')


class Rights(Base):
    def test_public_site_is_open_to_level_two_without_login(self):
        for a in ('open', 'map', 'shot', 'record', 'click'): self.assertTrue(access.allowed('demo', 'site', a).ok)
        for a in ('login', 'install', 'draft', 'publish', 'delete'): self.no(access.allowed('demo', 'site', a), 'يحتاج المستوى')

    def test_nothing_else_without_a_written_grant(self):
        for t in ('admin', 'app'):
            for a in access.NEEDS: self.no(access.allowed('demo', t, a))

    def test_level_opens_what_is_below_it_only(self):
        access.grant('demo', 'admin', 2, SAID)
        for a in ('open', 'login', 'shot'): self.assertTrue(access.allowed('demo', 'admin', a).ok)
        for a in ('draft', 'publish', 'delete'): self.no(access.allowed('demo', 'admin', a), 'يحتاج المستوى')
        for n, a in ((3, 'delete'), (2, 'publish'), (1, 'shot')):
            with self.subTest(a), self.assertRaisesRegex(ValueError, 'أعلى من مستواه'): access.grant('demo', 'admin', n, SAID, [a])
        access.grant('demo', 'admin', 3, SAID, ['draft', 'schedule'])
        self.assertEqual(access.allowed('demo', 'admin', 'schedule').grant, 'g2'); self.no(access.allowed('demo', 'admin', 'publish'))

    def test_a_grant_stays_in_its_project_and_target(self):
        access.grant('demo', 'admin', 3, SAID, ['publish'])
        self.no(access.allowed('demo', 'app', 'publish')); self.no(access.allowed('other', 'admin', 'publish'), 'لا هدف'); self.no(access.allowed('other', 'site', 'publish'))
        (self.s / 'other/access.json').write_text((self.s / 'demo/access.json').read_text(encoding='utf-8'), encoding='utf-8')
        self.no(access.allowed('other', 'admin', 'publish'), 'يخصّ مشروعاً آخر')

    def test_expired_early_and_revoked(self):
        access.grant('demo', 'admin', 3, SAID, ['publish'], (board.now() + dt.timedelta(hours=2)).isoformat())
        self.assertTrue(access.allowed('demo', 'admin', 'publish').ok)
        self.no(access.allowed('demo', 'admin', 'publish', at=board.now() + dt.timedelta(hours=3)), 'انتهى'); self.no(access.allowed('demo', 'admin', 'publish', at=board.now() - dt.timedelta(hours=1)), 'لم يبدأ')
        self.no(access.allowed('demo', 'admin', 'publish', at='2026-12-23T10:00:00')); self.no(access.allowed('demo', 'admin', 'publish', at='غداً'))
        access.revoke('demo', 'g1'); self.no(access.allowed('demo', 'admin', 'publish'), 'سُحب')
        with self.assertRaisesRegex(ValueError, 'انتهى'): access.grant('demo', 'admin', 1, SAID, until=board.now().isoformat())

    def test_level_four_is_one_action_once(self):
        for acts in ([], ['delete', 'users'], ['publish']):
            with self.subTest(acts), self.assertRaises(ValueError): access.grant('demo', 'admin', 4, SAID, acts)
        with self.assertRaisesRegex(ValueError, '٢٤'): access.grant('demo', 'admin', 4, SAID, ['delete'], (board.now() + dt.timedelta(hours=30)).isoformat())
        access.grant('demo', 'admin', 4, 'احذف التجربة القديمة', ['delete'])
        self.assertTrue(access.allowed('demo', 'admin', 'delete').ok); self.assertTrue(access.allowed('demo', 'admin', 'delete').ok)      # السؤال لا يستهلك
        self.assertTrue(access.use('demo', 'admin', 'delete').ok)
        self.no(access.use('demo', 'admin', 'delete'), 'استُهلك'); self.no(access.allowed('demo', 'admin', 'delete'), 'استُهلك')
        with self.assertRaisesRegex(ValueError, 'جديدة'): access.grant('demo', 'admin', 4, 'احذف  التجربة القديمة', ['delete'])         # الكلام نفسه لا يُعاد استعماله

    def test_two_at_once_spend_one_approval(self):
        access.grant('demo', 'admin', 4, 'احذف التجربة القديمة', ['delete']); got = []
        slow = board.write; start = threading.Barrier(8)
        def go(): start.wait(); got.append(access.use('demo', 'admin', 'delete').ok)
        with mock.patch.object(board, 'write', side_effect=lambda *a: (time.sleep(.05), slow(*a))):
            ts = [threading.Thread(target=go) for _ in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
        self.assertEqual(sorted(got), [False] * 7 + [True])

    def test_a_reusable_grant_is_not_spent(self):
        access.grant('demo', 'admin', 3, SAID, ['draft']); self.assertTrue(access.use('demo', 'admin', 'draft').ok); self.assertTrue(access.use('demo', 'admin', 'draft').ok)

    def test_owner_words_are_required_even_in_a_hand_edited_file(self):
        for w in ('', '   ', '...', '؟!'):
            with self.subTest(w), self.assertRaisesRegex(ValueError, 'كلام المالك'): access.grant('demo', 'admin', 3, w, ['draft'])
        self.assertEqual(self.file()['grants'], [])
        access.grant('demo', 'admin', 3, SAID, ['draft'])
        for k, back in ((dict(words=''), dict(words=SAID)), (dict(until=''), None), (dict(level=9), dict(level=3)), (dict(actions=[]), dict(actions=['draft'])), (dict(actions=['draft', 'purchase']), None)):
            keep = self.file()['grants'][-1]; self.bend(**k); self.no(access.allowed('demo', 'admin', 'draft')); self.bend(**(back or keep)); self.assertTrue(access.allowed('demo', 'admin', 'draft').ok)

    def test_forbidden_forever_and_unknown(self):
        for a in access.NEVER:
            self.no(access.allowed('demo', 'site', a), 'محظور')
            with self.assertRaisesRegex(ValueError, 'محظور'): access.grant('demo', 'admin', 3, SAID, ['draft', a])
        access.grant('demo', 'admin', 3, SAID, ['draft']); self.bend(actions=['draft', 'message']); self.no(access.allowed('demo', 'admin', 'message'), 'محظور')
        for a in ('dance', '', None, ['open']): self.no(access.allowed('demo', 'site', a))

    def test_doubt_is_refusal(self):
        for p in ('../demo', 'nobody', '', None): self.no(access.allowed(p, 'site', 'open'))
        self.no(access.allowed('demo', '../site', 'open')); self.assertFalse((self.s / 'nobody').exists())
        (self.s / 'demo/access.json').write_text('{تالف', encoding='utf-8'); self.no(access.allowed('demo', 'site', 'open')); self.no(access.use('demo', 'site', 'open'))

    def test_a_blocked_or_stopped_target_is_left_alone(self):
        for st, still in (('blocked', True), ('off', False)):
            with access.edit('demo') as d: access.find(d, 'site')['status'] = st
            self.no(access.allowed('demo', 'site', 'map')); self.assertEqual(access.allowed('demo', 'site', 'open').ok, still)

    def test_every_decision_leaves_one_line_without_content(self):
        access.grant('demo', 'admin', 4, 'احذف التجربة القديمة', ['delete'])
        access.allowed('demo', 'site', 'open'); access.allowed('demo', 'admin', 'publish'); access.use('demo', 'admin', 'delete'); access.allowed('demo', 'كلمة سر مختلقة', 'نصّ طويل')
        rows = self.log(); self.assertEqual([(r['target'], r['action'], r['result'], r['grant']) for r in rows],
            [('site', 'open', 'ok', ''), ('admin', 'publish', 'no', ''), ('admin', 'delete', 'used', 'g1'), ('?', '?', 'no', '')])
        self.assertTrue(all(set(r) == {'at', 'target', 'action', 'result', 'grant'} for r in rows)); self.assertNotIn('مختلقة', (self.s / 'demo/access.log.jsonl').read_text(encoding='utf-8'))

    def test_no_trace_no_permission(self):
        (self.s / 'demo/access.log.jsonl').mkdir(); self.no(access.allowed('demo', 'site', 'open'), 'بلا أثر')

    def test_a_key_in_the_owner_words_is_not_stored(self):
        with self.assertRaises(ValueError): access.grant('demo', 'admin', 1, 'ادخل ' + 'api_' + 'key: ' + 'x1' * 9)
        self.assertEqual(self.file()['grants'], [])


class Belongs(Base):
    def test_shared_host_names_everyone(self):
        w = access.which('https://www.shared.example.org/page?x=1'); self.assertEqual(sorted(w['exact']), ['other', 'third'])
        self.assertEqual(list(access.which('org.example.demo')['exact']), ['demo']); self.assertEqual(list(access.which('demo.example.org')['exact']), ['demo'])
        w = access.which('https://new.demo.example.org/'); self.assertEqual((w['exact'], list(w['near'])), ({}, ['demo']))
        self.assertEqual(access.which('https://example.com/'), dict(kind='link', exact={}, near={}))
        w = access.which('https://notdemo.example.org'); self.assertNotIn('demo', w['near'])

    def test_social_and_store_links_belong_by_account_not_by_platform(self):
        (self.s / 'demo/channels.json').write_text(json.dumps(dict(accounts=[dict(platform='Instagram', status='verified', url='https://www.instagram.com/Demo.Page')])), encoding='utf-8')
        self.assertEqual(list(access.which('https://instagram.com/demo.page/')['exact']), ['demo'])
        for x in ('https://instagram.com/', 'https://instagram.com/someone', 'https://play.google.com/store/apps/details?id=org.example.else', 'https://play.google.com/store'): self.assertEqual(access.which(x)['exact'], {}, x)

    def test_add_never_guesses(self):
        for url, has in (('https://shared.example.org/a', 'لمشروع آخر'), ('https://example.com/', 'لا شيء')):
            with self.subTest(url), self.assertRaisesRegex(ValueError, has): access.add('demo', url)
        with access.edit('third') as d: access.target(d, 'site', 'https://demo.example.org/x', belongs='اختبار')
        with self.assertRaisesRegex(ValueError, 'أكثر من مشروع'): access.add('demo', 'https://new.demo.example.org/')
        t, fresh = access.add('demo', 'https://example.com/admin/', why='أرسله المالك للمشروع'); self.assertTrue(fresh)
        self.assertEqual((t['kind'], t['status'], t['login']['method'], t['hosts']), ('dashboard', 'needs-login', 'env', ['example.com', 'www.example.com'])); self.no(access.allowed('demo', t['id'], 'open'))
        self.assertFalse(access.add('demo', 'https://example.com/admin')[1])

    def test_add_refuses_unsafe_addresses(self):
        for url in ('http://demo.example.org/', 'https://a:b@demo.example.org/', 'https://demo.example.org/?' + 'token=abc', 'https://127.0.0.1/', 'https://localhost/', 'https://box.internal/', 'file:///etc/hosts'):
            with self.subTest(url), self.assertRaises(ValueError): access.add('demo', url, why='سبب')
        with self.assertRaisesRegex(ValueError, 'channels'): access.add('demo', 'https://instagram.com/x', why='سبب')
        with self.assertRaisesRegex(ValueError, 'لا مشروع'): access.add('nobody', 'https://example.com/', why='سبب')

    def test_seed_twice_adds_nothing_and_keeps_grants(self):
        access.grant('demo', 'admin', 1, SAID); before = self.file(); self.assertEqual(access.seed()['demo'], (0, 3)); self.assertEqual(self.file(), before)
        self.assertEqual([(t['id'], t['package']) for t in before['targets']], [('site', ''), ('app', 'org.example.demo'), ('admin', '')])


class Package(Base):
    def test_reads_every_field_in_both_encodings_and_without_names(self):
        for k in ({}, dict(wide=True), dict(blind=True)):
            with self.subTest(k):
                f = apk(self.r / 'a.apk', **k); a = access.app(f)
                self.assertEqual((a['package'], a['versionName'], a['versionCode'], a['minSdk'], a['targetSdk'], a['debuggable'], a['name']), ('org.example.demo', '1.4.2', (1 << 32) + 7, 24, 35, False, 'تجربة'))
                self.assertEqual(a['permissions'], ['android.permission.CAMERA', 'android.permission.INTERNET']); self.assertEqual(a['sha256'], hashlib.sha256(f.read_bytes()).hexdigest())
                self.assertEqual(a['signed'], dict(v1=[sha(5)], v2=[sha(5)], v3=[sha(5)])); self.assertEqual((a['certSha256'], a['issues']), ([sha(5)], []))

    def test_says_what_is_wrong(self):
        a = access.app(apk(self.r / 'a.apk', v1=0, v2=0, v3=0)); self.assertEqual(a['certSha256'], []); self.assertIn('بلا توقيع', ' '.join(a['issues']))
        a = access.app(apk(self.r / 'a.apk', v3=6)); self.assertEqual(a['certSha256'], [sha(5), sha(6)]); self.assertIn('تختلف', ' '.join(a['issues']))
        rows = [('manifest', dict(package='org.example.demo', versionCode=1, versionName=(0x7f010001,))), ('application', dict(debuggable=True))]
        a = access.app(apk(self.r / 'a.apk', rows)); self.assertEqual((a['versionName'], a['debuggable'], a['minSdk'], a['targetSdk']), ('', True, 1, 1)); self.assertEqual(len(a['issues']), 2)

    def test_refuses_broken_split_and_bundles(self):
        f = self.r / 'a.apk'; f.write_bytes(b'not a zip'); self.assertRaises(ValueError, access.app, f)
        good = apk(f).read_bytes(); f.write_bytes(good[:len(good) // 2]); self.assertRaises(ValueError, access.app, f)
        with self.assertRaisesRegex(ValueError, 'base.apk'): access.app(apk(f, [('manifest', dict(package='org.example.demo', split='config.ar'))]))
        for names, has in ((['BundleConfig.pb'], 'AAB'), (['base.apk', 'x.apk'], 'عدة APK'), (['a.txt'], 'AndroidManifest')):
            with zipfile.ZipFile(f, 'w') as z: [z.writestr(n, 'x') for n in names]
            with self.subTest(has), self.assertRaisesRegex(ValueError, has): access.app(f)
        with zipfile.ZipFile(f, 'w') as z: z.writestr('AndroidManifest.xml', manifest(ROWS)[:150])
        with self.assertRaisesRegex(ValueError, 'تالف'): access.app(f)
        import warnings
        with warnings.catch_warnings(), zipfile.ZipFile(f, 'w') as z: warnings.simplefilter('ignore'); [z.writestr('AndroidManifest.xml', manifest(ROWS)) for _ in (1, 2)]
        with self.assertRaisesRegex(ValueError, 'واحداً'): access.app(f)

    def test_file_goes_to_its_project_and_a_new_signer_stops_it(self):
        f = apk(self.r / 'a.apk')
        with self.assertRaisesRegex(ValueError, 'من أين'): access.add('demo', str(f))
        with self.assertRaisesRegex(ValueError, 'لمشروع آخر'): access.add('other', str(f), source='المالك')
        t, fresh = access.add('demo', str(f), source='المالك'); self.assertTrue(fresh); self.assertEqual(t['id'], 'app'); self.assertFalse(access.add('demo', str(f), source='المالك')[1])
        b = json.loads((self.s / 'demo/apps.json').read_text(encoding='utf-8'))['apps'][0]['builds']; self.assertEqual((len(b), b[0]['from']), (1, 'المالك'))
        kept = self.r / '.studio-local/projects/demo/apk' / b[0]['file']; self.assertEqual(kept.read_bytes(), f.read_bytes()); self.assertFalse((self.s / 'other/apps.json').exists())
        new = [('manifest', dict(ROWS[0][1], versionCode=8)), *ROWS[1:]]; bad = apk(self.r / 'b.apk', new, v1=6, v2=6, v3=6)
        with self.assertRaisesRegex(ValueError, 'شهادة التوقيع تختلف'): access.add('demo', str(bad), source='رابط')
        self.assertTrue(access.add('demo', str(apk(bad, new)), source='المالك')[1]); self.no(access.allowed('demo', 'app', 'install'))
        twin = apk(self.r / 'c.apk', [('manifest', dict(package='org.example.twin', versionCode=1))]); w = access.which(str(twin)); self.assertEqual((w['exact'], list(w['near'])), ({}, ['demo']))


PAGE = ('<a href="/store/apps/details?id=org.example.demo">x</a><h1><span itemprop="name">تجربة &amp; اسم</span></h1><a href="/store/apps/developer?id=Demo"><span>Demo LLC</span></a>'
        '<div class="a">Updated on</div><div class="b">Nov 11, 2026</div>"141":[[["3.1.0"]],[[[36]]')


class Store(Base):
    def test_only_what_the_page_shows(self):
        self.assertEqual(access.listing(PAGE, 'org.example.demo'), dict(name='تجربة & اسم', publisher='Demo LLC', updated='2026-11-11', version='3.1.0'))
        self.assertEqual(access.listing('id=org.example.demo', 'org.example.demo'), dict(name='', publisher='', updated='', version=''))
        with self.assertRaises(ValueError): access.listing(PAGE, 'org.example.else')

    def test_saved_under_its_project_and_reports_a_new_version(self):
        with mock.patch.object(access, 'fetch', return_value=(200, PAGE)):
            self.assertNotIn('was', access.play('org.example.demo', 'demo'))
            with self.assertRaisesRegex(ValueError, 'غير مسجّل'): access.play('org.example.demo', 'other')
        with mock.patch.object(access, 'fetch', return_value=(200, PAGE.replace('3.1.0', '3.2.0'))): self.assertEqual(access.play('org.example.demo', 'demo')['was'], '3.1.0')
        s = json.loads((self.s / 'demo/apps.json').read_text(encoding='utf-8'))['apps'][0]['store']; self.assertEqual((s['version'], s['publisher']), ('3.2.0', 'Demo LLC'))
        with mock.patch.object(access, 'fetch', return_value=(404, '')), self.assertRaisesRegex(ValueError, 'رد 404'): access.play('org.example.demo')

    def test_app_store_page_needs_proof_that_it_is_ours(self):
        """الناشر على موقعنا، أو الحزمة نفسها، أو سبب مكتوب. واسم الشخص الناشر لا يُحفظ."""
        def shop(version='1.0', site='https://demo.example.org/x', bundle='org.example.seller', land='ae'):
            row = dict(bundleId=bundle, trackId=1234567890, trackName='بائع', version=version, currentVersionReleaseDate='2026-12-05T08:00:00Z', artistName='Some Person', sellerName='Some Person', **({'sellerUrl': site} if site else {}))
            return lambda url: (200, json.dumps({'results': [row] if f'country={land}' in url else []}))
        got = access.apple('org.example.seller', 'demo', get=shop()); self.assertEqual((got['version'], got['updated'], got['land']), ('1.0', '2026-12-05', 'ae'))
        self.assertEqual(access.apple('https://apps.apple.com/sa/app/x/id1234567890', 'demo', get=shop('1.1'))['was'], '1.0')
        apps = (self.s / 'demo/apps.json').read_text(encoding='utf-8'); self.assertNotIn('Some Person', apps + (self.s / 'demo/access.json').read_text(encoding='utf-8'))
        self.assertEqual(sum(t.get('url') == 'https://apps.apple.com/app/id1234567890' for t in self.file()['targets']), 1)
        for site in ('https://else.example.net/', ''):
            with self.assertRaisesRegex(ValueError, 'لا يربطه'): access.apple('org.example.seller', 'other', get=shop(site=site))
        self.assertEqual(access.apple('org.example.seller', 'other', why='قاله المالك', get=shop(site=''))['version'], '1.0')
        self.assertEqual(access.apple('org.example.demo', 'demo', get=shop(site='', bundle='org.example.demo'))['name'], 'بائع')
        with self.assertRaisesRegex(ValueError, 'لا صفحة'): access.apple('org.example.none', get=lambda url: (200, '{"results": []}'))


class Explore(Base):
    def setUp(self):
        super().setUp(); self.pages = {'https://demo.example.org/': 'أ', 'https://demo.example.org/b': 'ب'}; self.code = 200; self.calls = []
        def crawl(start, hosts, **k):
            self.calls.append((start, hosts, k)); return dict(version=1, start=start, at=board.now().isoformat(), viewport=k['viewport'], limits=dict(pages=k['pages'], depth=k['depth']), pages=[dict(url=u, status=self.code, title=t) for u, t in self.pages.items()], issues=[])
        def compare(a, b):
            a, b = ({p['url']: p['title'] for p in m['pages']} for m in (a, b)); both = set(a) & set(b)
            return dict(added=sorted(set(b) - set(a)), removed=sorted(set(a) - set(b)), changed=[dict(url=u, what=['title'], before=a[u], after=b[u]) for u in both if a[u] != b[u]], same=sum(a[u] == b[u] for u in both))
        fake = types.SimpleNamespace(crawl=crawl, compare=compare)
        for p in (mock.patch.dict(sys.modules, {'tools.explore': fake}), mock.patch.object(tools, 'explore', fake, create=True)): p.start(); self.addCleanup(p.stop)
    def go(self, **k): return access.explore('demo', 'site', log=lambda *_: 0, **k)

    def test_a_made_up_change_is_caught_and_written(self):
        f, row = self.go(); self.assertIsNone(row); self.assertTrue(f.is_file()); self.assertEqual(self.go()[1]['same'], 2); self.assertEqual(access.changes('demo'), [])
        self.pages = {'https://demo.example.org/': 'أ جديد', 'https://demo.example.org/c': 'ج'}; _, row = self.go()
        self.assertEqual((len(row['added']), len(row['removed']), len(row['changed'])), (1, 1, 1)); self.assertEqual(len(access.changes('demo', 'site')), 1); self.assertEqual(len(access.maps('demo', 'site')), 3)
        self.assertEqual(self.calls[0][1], ['demo.example.org']); self.assertTrue(str(self.calls[0][2]['shots']).startswith(str(self.r / '.studio-local/projects/demo/access/site')))
        t = access.status('demo')['targets'][0]; self.assertEqual((t['pages'], t['changes']), (2, 1))

    def test_other_settings_are_not_compared_and_a_full_round_says_so(self):
        self.go(); self.assertIsNone(self.go(viewport='desktop')[1]); self.assertIsNone(self.go(pages=2)[1]); self.assertTrue(self.go(pages=2)[1]['capped'])

    def test_a_dead_site_does_not_look_like_deleted_pages(self):
        self.go(); self.code = 503
        with self.assertRaisesRegex(ValueError, 'لم تُفتح'): self.go()
        self.assertEqual((len(access.maps('demo', 'site')), access.changes('demo')), (1, [])); self.code = 403
        with self.assertRaises(ValueError): self.go()
        self.assertEqual(self.file()['targets'][0]['status'], 'blocked')
        with self.assertRaisesRegex(ValueError, 'المنع'): self.go()
        self.assertEqual(len(self.calls), 3)

    def test_asks_first_and_keeps_secrets_out(self):
        for p, t in (('demo', 'app'), ('demo', 'admin'), ('other', 'admin')):
            with self.subTest(t), self.assertRaises(ValueError): access.explore(p, t)
        self.assertEqual(self.calls, []); self.pages = {'https://demo.example.org/': 'access_' + 'token: ' + 'q7' * 9}
        with self.assertRaisesRegex(ValueError, 'لم تُحفظ|فلم تُحفظ'): self.go()
        self.assertEqual(access.maps('demo', 'site'), [])


class Shell(Base):
    def run_(self, *a):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err): code = access.main(list(a))
        return code, out.getvalue() + err.getvalue()
    def test_exit_codes_and_plain_messages(self):
        self.assertEqual(self.run_('which', 'https://demo.example.org/')[0], 0); self.assertEqual(self.run_('which', 'https://example.com/')[0], 1)
        c, t = self.run_('which', 'shared.example.org'); self.assertIn('مشترك بين 2', t)
        c, t = self.run_('grant', 'demo', 'admin', '3', '--do', 'draft'); self.assertEqual(c, 1); self.assertIn('--words', t)
        c, t = self.run_('grant', 'demo', 'admin', '3', '--do', 'draft', '--words', SAID, '--for', '7d'); self.assertEqual(c, 0); self.assertNotIn(SAID, t)
        self.assertEqual(self.run_('use', 'demo', 'admin', 'draft')[0], 0); self.assertEqual(self.run_('use', 'demo', 'admin', 'publish')[0], 1); self.assertEqual(self.run_('revoke', 'demo', 'g1')[0], 0); self.assertEqual(self.run_('use', 'demo', 'admin', 'draft')[0], 1)
        c, t = self.run_('status', 'demo'); self.assertEqual(c, 0); self.assertIn('سُحب', t); self.assertNotIn(SAID, t)

    def test_doctor_opens_a_shared_site_once_and_marks_what_it_saw(self):
        with mock.patch.object(access, 'browser', return_value=(True, 'x')), mock.patch.object(access, 'fetch', side_effect=lambda u, n, h=None: (403 if 'demo' in u else 200, '')) as got: rows = access.doctor(delay=0)
        self.assertEqual(got.call_count, 2); self.assertEqual([r[:2] for r in rows if '/' in r[0]], [('demo/site', False), ('other/site', True), ('third/site', True)]); self.assertEqual(self.file()['targets'][0]['status'], 'blocked')
        with mock.patch.object(access, 'browser', return_value=(True, 'x')), mock.patch.object(access, 'fetch', return_value=(200, '')): access.doctor(delay=0)
        self.assertEqual(self.file()['targets'][0]['status'], 'open')


if __name__ == '__main__': unittest.main()
