"""خريطة موقع: يمشي على صفحاته كما يراها الزائر، ويقرأ ولا يلمس.

    from tools.explore import crawl, compare
    crawl('https://example.org/', ['example.org'], shots='DIR')      الخريطة بشكل docs/Access.md
    python3 tools/explore.py compare OLD.json NEW.json               ما تغيّر بين خريطتين

المستكشف بلا صلاحية من نفسه: access.py يفحص الإذن ثم يناديه.
GET وHEAD وحدهما. كل طلب آخر يُمنع ويُسجَّل مضيفه، ولا زرّ يُضغط إلا مبدّل اللغة.
الهاتف والبريد واسم صاحب التعليق تُستبدل في الصفحة نفسها قبل قراءتها وتصويرها، فلا تصل إلى النصّ ولا الصورة."""
import glob, hashlib, html, ipaddress, json, os, re, shutil, sys, time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit, urlunsplit
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

VIEWS = {'mobile': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=1.5, is_mobile=True, has_touch=True),
         'desktop': dict(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)}
LOCAL = ('127.0.0.1', 'localhost')
SAMPLE, SHOTS_MAX, TALL, STRIKES, CALM = 3, 25_000_000, 4200, 3, 250          # عيّنة كل نمط · وزن صور الجولة · أطول صورة · محاولات فاشلة متتالية · نبضة انتظار الهدوء (م.ث)
CODES = ('ar', 'en')
FILES = re.compile(r'(?i)\.(pdf|zip|apk|ipa|rar|exe|dmg|jpe?g|png|webp|gif|svg|ico|mp4|webm|mp3|csv|xlsx?|docx?|gz|css|js|json|xml|txt|woff2?)$')
UNSAFE = re.compile(r'(?i)/(log-?out|sign-?out|delete|remove|destroy|unsubscribe|deactivate|checkout|purchase|buy|pay|add-?to-?cart|add|reset|verify|confirm|activate|'
                    r'cancel|approve|impersonate|cdn-cgi)(/|$)|[?&](action|do|add-to-cart|remove[a-z_]*|delete[a-z_]*)=')
LEAVE = re.compile(r'(?i)^\s*(log ?out|sign ?out|delete|remove|unsubscribe|تسجيل الخروج|خروج|حذف|إلغاء الاشتراك)\s*$')
NOISE = re.compile(r'(?i)^(utm_\w+|fbclid|gclid|igsh\w*|ref|_ga|mc_\w+)$')
SOCIAL = {'instagram.com': 'instagram', 'facebook.com': 'facebook', 'fb.com': 'facebook', 'tiktok.com': 'tiktok', 'youtube.com': 'youtube', 'youtu.be': 'youtube', 'x.com': 'x',
          'twitter.com': 'x', 'linkedin.com': 'linkedin', 'snapchat.com': 'snapchat', 't.me': 'telegram', 'wa.me': 'whatsapp', 'whatsapp.com': 'whatsapp', 'threads.net': 'threads'}
FAKE = re.compile(r'(?i)lorem ipsum|dolor sit amet|\basdf|\bjohn doe\b|\btest product\b|\btest test\b|\[object Object\]|\bundefined\b|\bNaN\b|\{\{[^}]{1,40}\}\}|منتج تجريبي|بيانات تجريبية|نص تجريبي')
CODE = re.compile(r'/(?=[^/]*[A-Z])[A-Za-z0-9]{4,10}')
GONE = re.compile(r'(?i)\b404\b|page not found|الصفحة غير موجودة|لم يتم العثور على الصفحة')
SWAP = re.compile(r'(?i)/([a-z]+-)?(lang|languages?|locale)/[a-z]{2}([-_][a-z]{2,4})?/?$')
STOP = re.compile(r'(?i)just a moment|attention required|verify you are human|are you a robot')

# نمط واحد يقرؤه بايثون والمتصفّح معاً. التاريخ ومدى السنوات ليسا هاتفاً
_D = '[0-9\u0660-\u0669\u06f0-\u06f9]'
_S = '[ \u00a0()\\-\u200e\u200f\u202a-\u202e]{0,3}'
PHONE = (rf'(?<![0-9\u0660-\u0669\u06f0-\u06f9A-Za-z_#.,])(?!(?:19|20)\d\d[-/. ]\d\d?[-/. ]\d\d?(?!\d))(?!(?:19|20)\d\d ?[-/ ] ?(?:19|20)\d\d(?!\d))'
         rf'(?:(?:\+|00|٠٠){_S}{_D}(?:[.]?{_S}{_D}){{6,14}}|\(?[0٠]{_D}(?:{_S}{_D}){{6,12}}|{_D}{{4}}[ \-]{_D}{{4}}|{_D}{{3}}[ \-]{_D}{{3}}[ \-]{_D}{{4}}|{_D}{{8,15}})(?!{_D})')
MAIL = r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+'
WHO = ('[itemprop="author"],[rel="author"],[class*="reviewer" i],[class*="review-author" i],[class*="testimonial" i] [class*="name" i],[class*="author-name" i],'
       '[class*="customer-name" i],[class*="user-name" i],[class*="username" i]:not(input),[data-user-name]')

HIDE_JS = r'''([phone,mail,who])=>{if(!document.body)return;const P=new RegExp(phone,'g'),M=new RegExp(mail,'g'),fix=s=>s.replace(M,'[بريد]').replace(P,'[هاتف]');
const roots=[document.body];for(let i=0;i<roots.length;i++)for(const e of roots[i].querySelectorAll('*'))if(e.shadowRoot)roots.push(e.shadowRoot);
for(const e of document.querySelectorAll(who)){if(e.textContent.trim()&&e.textContent.trim().length<60&&!e.querySelector('img,input'))e.textContent='[اسم]'}
const all=[];for(const r of roots){const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);while(w.nextNode())all.push(w.currentNode)}
for(const n of all){if(/^(SCRIPT|STYLE)$/.test(n.parentElement?.tagName))continue;const s=fix(n.data);if(s!==n.data)n.data=s}
for(const r of roots)for(const e of [...r.querySelectorAll('*')].reverse()){if(!e.children.length||/^(SCRIPT|STYLE)$/.test(e.tagName))continue;const s=e.textContent.replace(/\s+/g,' ').trim();if(s.length<60&&fix(s)!==s)e.textContent=fix(s)}      // رقم موزّع على عدة عناصر
for(const a of document.querySelectorAll('a[href^="tel:"],a[href*="wa.me/"],a[href^="mailto:"]'))if(!a.children.length&&/[0-9٠-٩]{3}|@/.test(a.textContent))a.textContent=a.href.startsWith('mailto:')?'[بريد]':'[هاتف]';
for(const i of document.querySelectorAll('input,textarea')){if(i.value)i.value=fix(i.value);if(i.placeholder)i.placeholder=fix(i.placeholder)}}'''

READ_JS = r'''()=>{const t=e=>(e.innerText||e.textContent||'').replace(/\s+/g,' ').trim(),q=(s,r=document)=>[...r.querySelectorAll(s)];
const seen=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05};
const W=document.documentElement.clientWidth,L=-scrollX,name=e=>t(e)||e.getAttribute('aria-label')||e.title||q('img',e)[0]?.alt||'';
for(const e of q('body *')){if(!/fixed|sticky/.test(getComputedStyle(e).position))continue;const s=e.innerText||'';if(s.length<700&&/cookie|كوكيز|ملفات تعريف الارتباط/i.test(s))e.remove()}   // شريط الكوكيز يظهر مرة ويغيب مرة
const links=q('a[href]').map(a=>({href:a.getAttribute('href'),text:name(a).slice(0,60),nav:!!a.closest('nav,header,footer,[role=navigation]')}));
const label=f=>(f.labels&&f.labels[0]&&t(f.labels[0]))||f.getAttribute('aria-label')||f.placeholder||f.name||'';
const field=f=>({label:label(f).slice(0,60),type:f.type||f.tagName.toLowerCase(),required:!!f.required});
const fs='input:not([type=hidden]):not([type=submit]):not([type=button]),textarea,select';
const forms=q('form').map(f=>({send:q('button,[type=submit]',f).map(name).filter(Boolean)[0]||'',fields:q(fs,f).map(field)}));
const loose=q(fs).filter(f=>!f.closest('form')&&seen(f)).map(field);if(loose.length)forms.push({send:'',fields:loose});
const skin=(e,d)=>d>7?'':e.tagName+'('+[...e.children].filter(c=>!/^(SCRIPT|STYLE|LINK|BR|TEMPLATE|NOSCRIPT|IFRAME)$/.test(c.tagName)).map(c=>skin(c,d+1)).filter((s,i,a)=>s!==a[i-1]).join('')+')';
const cut=[];const kids=document.body?q('body *'):[];
for(const e of kids){if(cut.length>4)break;if(e.closest('svg')||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;
 const r=e.getBoundingClientRect();if(!seen(e)||r.right<=L||r.left>=L+W||(r.left>=L-3&&r.right<=L+W+3))continue;
 let p=e.parentElement,ok=false;for(;p&&p.parentElement&&p.parentElement!==document.body&&p!==document.body;p=p.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)){ok=true;break}
 if(!ok)cut.push(t(e).slice(0,60))}
const dead=q('img').filter(i=>seen(i)&&(i.currentSrc||i.getAttribute('src'))&&i.complete&&!i.naturalWidth).map(i=>i.currentSrc||i.src);
return {title:document.title,lang:document.documentElement.lang||'',dir:document.documentElement.dir||getComputedStyle(document.body||document.documentElement).direction,
h1:q('h1').map(t).filter(Boolean).slice(0,6),h2:q('h2').map(t).filter(Boolean).slice(0,20),links,alt:q('link[rel=alternate][hreflang]').map(l=>({lang:l.hreflang,href:l.href})),
actions:[...new Set(q('button,[role=button],input[type=submit],a[class*=btn],a[class*=button]').filter(seen).map(e=>(name(e)||e.value||'').slice(0,60)).filter(Boolean))].slice(0,40),
forms,images:q('img').filter(seen).length,text:t(document.body||document.documentElement),shape:document.body?skin(document.body,0):'',
wide:Math.max(0,document.documentElement.scrollWidth-W),cut,dead}}'''

SWITCH_JS = r'''([want,press])=>{const N={english:'en',en:'en',eng:'en','العربية':'ar','عربي':'ar','عربى':'ar',ar:'ar','ع':'ar'};
const e=[...document.querySelectorAll('button,[role=button],[role=menuitem],[role=option],a[href="#"],a:not([href])')].find(b=>{const k=N[(b.innerText||b.textContent||'').trim().toLowerCase()];return k===want&&!b.closest('form')});
if(e&&press)e.click();return !!e}'''


def mask(s):
    """النصّ بلا هاتف ولا بريد."""
    return re.sub(PHONE, '[هاتف]', re.sub(MAIL, '[بريد]', s or ''))


def launch(pw, scale=0, headless=True, extra=()):
    """كروم المثبّت: ما تعرفه Playwright أولاً، ثم STUDIO_CHROME، ثم المثبّت على الجهاز.
    scale يساوي device_scale_factor في السياق: بلاه يخرج الفيديو بمقاس CSS، وتصغر صورة الصفحة الأعرض من الشاشة."""
    args = [*extra, *([f'--force-device-scale-factor={scale}'] if scale else [])]
    root = os.getenv('PLAYWRIGHT_BROWSERS_PATH') or str(Path.home() / '.cache/ms-playwright')
    paths = [os.getenv('STUDIO_CHROME'), None, *sorted(glob.glob(root + '/chromium_headless_shell*/*/chrome-headless-shell'), reverse=True)[:1 if headless else 0],
             *sorted(glob.glob(root + '/chromium-*/*/chrome'), reverse=True)[:1], shutil.which('google-chrome'), shutil.which('chromium')]
    if not paths[0]: paths.pop(0)
    last = None
    for p in paths:
        if p is None and last is not None: continue
        try: return pw.chromium.launch(headless=headless, args=args, **({'executable_path': p} if p else {}))
        except Exception as e:
            last = e
            if "Executable doesn't exist" not in str(e) and 'ENOENT' not in str(e): break
    raise ValueError('لا متصفّح يعمل. ثبّت: python3 -m playwright install chromium، أو ضع مساره في STUDIO_CHROME') from last


def hostset(hosts):
    """المضيفات المأذونة، ومعها www لكل واحد. ما ليس اسم مضيف يُرفض."""
    out = set()
    for h in hosts:
        h = h.lower().strip()
        if not re.fullmatch(r'[a-z0-9.-]+', h): raise ValueError(f'مضيف غير سليم: {h[:60]}')
        out |= {h} if h in LOCAL else {h, h[4:] if h.startswith('www.') else 'www.' + h}
    return out


def inside(url, hosts):
    u = urlsplit(url)
    try: port = u.port
    except ValueError: return False
    if u.username or u.password or (u.hostname or '') not in hosts: return False
    return u.scheme in ('http', 'https') if u.hostname in LOCAL else u.scheme == 'https' and port in (None, 443)


# ما يُرسل عند مغادرة الصفحة (sendBeacon وkeepalive وping) لا يمرّ على اعتراض الطلبات، فيُعطَّل من داخل الصفحة قبل أي كود لها
QUIET_JS = """(()=>{try{Object.defineProperty(Navigator.prototype,'sendBeacon',{value:()=>true,writable:false,configurable:false})}catch{}
let gone=false;for(const n of ['pagehide','unload'])addEventListener(n,()=>{gone=true},true);const safe=m=>/^(GET|HEAD)$/i.test(m||'GET');
const X=XMLHttpRequest.prototype,O=X.open,S=X.send;X.open=function(m){this.__m=m;return O.apply(this,arguments)};X.send=function(){if(gone&&!safe(this.__m))return;return S.apply(this,arguments)};
const F=window.fetch;window.fetch=function(a,o){if(gone&&!safe(o&&o.method||a instanceof Request&&a.method))return Promise.reject(new TypeError('blocked'));if(o&&o.keepalive)o={...o,keepalive:false};if(a instanceof Request&&a.keepalive)a=new Request(a,{keepalive:false});return F.call(this,a,o)};
addEventListener('click',e=>{for(const n of e.composedPath())if(n.removeAttribute&&n.tagName==='A')n.removeAttribute('ping')},true)})()"""


def private(host):
    """عنوان على الجهاز نفسه أو شبكته الداخلية."""
    if host == 'localhost' or host.endswith('.localhost'): return True
    try: ip = ipaddress.ip_address(host.strip('[]'))
    except ValueError: return False
    return not ip.is_global


def guard(ctx, hosts, blocked):
    """يمنع كل ما ليس GET أو HEAD، وكل انتقال للصفحة خارج المضيفات. الممنوع يُسجَّل بطريقته ومضيفه وحدهما."""
    def note(method, url):
        row = {'method': method, 'host': urlsplit(url).hostname or ''}
        if row not in blocked: blocked.append(row)
    def rule(route):
        r = route.request
        if r.method not in ('GET', 'HEAD'): note(r.method, r.url); return route.abort('blockedbyclient')
        if r.is_navigation_request() and r.frame.parent_frame is None and not inside(r.url, hosts): note('GET خارج الموقع', r.url); return route.abort('blockedbyclient')
        host = urlsplit(r.url).hostname or ''
        if private(host) and host not in hosts: note('GET داخلي', r.url); return route.abort('blockedbyclient')
        route.continue_()
    ctx.add_init_script(QUIET_JS); ctx.route('**/*', rule)
    ctx.route_web_socket(re.compile('.*'), lambda ws: note('WS', ws.url))          # لا يُوصل بالخادم


def settle(page, most=5.0):
    """ينتظر التحميل ثم ثبات النصّ نصف ثانية."""
    try: page.wait_for_load_state('load', timeout=8000)
    except Exception: pass
    last, calm, end = -1, 0, time.time() + most
    while calm < 2 and time.time() < end:
        page.wait_for_timeout(CALM)
        n = page.evaluate("()=>document.body?document.body.innerText.length:0")
        calm, last = (calm + 1 if n == last and n else 0), n


def wall(page):
    """سبب الوقوف: دخول أو رمز تحقّق أو captcha ظاهرة. فارغ إن كان الطريق مفتوحاً. لا نتجاوز أيّاً منها."""
    if STOP.search(page.title() or ''): return 'فحص «هل أنت إنسان»'
    return page.evaluate(r'''()=>{const v=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>40&&r.height>10&&c.visibility!=='hidden'&&c.display!=='none'};
const has=s=>[...document.querySelectorAll(s)].some(v);
if(has('input[type=password]'))return 'شاشة دخول';
if(has('input[autocomplete="one-time-code"],input[name*="otp" i],input[id*="otp" i],input[name*="verification" i]'))return 'رمز تحقّق';
if([...document.querySelectorAll('iframe[src*="captcha" i],iframe[src*="challenges.cloudflare.com"],.g-recaptcha,.h-captcha,.cf-turnstile')].some(e=>v(e)&&!e.closest('.grecaptcha-badge')&&!/size=invisible/.test(e.src||'')))return 'captcha';
return ''}''')


def tidy(url):
    """الرابط بلا وسوم تتبّع ولا قيمة طويلة متغيّرة ولا مرساة (إلا مسار ‎#/ ‎في تطبيق صفحة واحدة)."""
    u = urlsplit(url)
    q = urlencode([(k, v) for k, v in parse_qsl(u.query, keep_blank_values=True) if not NOISE.match(k) and len(v) <= 40])
    return urlunsplit((u.scheme, u.netloc.lower(), u.path or '/', q, u.fragment if u.fragment.startswith(('/', '!/')) else ''))


def show(href, base):
    """الرابط كما يُحفظ: بلا رقم ولا بريد ولا قيمة سرّية."""
    h = (href or '').strip()
    if h.lower().startswith(('tel:', 'sms:')): return 'tel:[هاتف]'
    if h.lower().startswith('mailto:'): return 'mailto:[بريد]'
    if h.lower().startswith('javascript:'): return ''
    try: u = urljoin(base, h); host = urlsplit(u).hostname or ''
    except ValueError: return ''
    if host.endswith(('wa.me', 'whatsapp.com')): return re.sub(r'\d{6,}', '[هاتف]', u.split('&text')[0].split('?text')[0])
    return re.sub(MAIL, '[بريد]', tidy(u))[:300] if clean_link(u) else urlunsplit(urlsplit(u)._replace(query='', fragment=''))[:300]


def clean_link(url):
    """يرفض رابطاً في معاملاته رمز أو كلمة سرّ (شرط team.validate_url)."""
    from team import validate_url
    u = urlsplit(url)
    try: validate_url(urlunsplit(('https', 'x.example', u.path or '/', u.query, u.fragment))); return True
    except ValueError: return False


def tongue(url):
    """لغة الرابط إن حملها مساره أو معامله."""
    u = urlsplit(url); bits = [b for b in u.path.lower().split('/') if b]
    for v in bits[:1] + bits[-1:] * bool(SWAP.search(u.path)) + [v.lower() for k, v in parse_qsl(u.query) if k in ('lang', 'locale', 'hl')]:
        if re.fullmatch(r'(ar|en)([-_][a-z]{2})?', v): return v[:2]
    return ''


def pattern(url):
    """نمط المسار: آخره نجمة إن كان أعمق من مستوى، والرقم نجمة دائماً."""
    u = urlsplit(url); bits = [b for b in u.path.split('/') if b]; head = bits[:1] if bits and tongue(url) == bits[0].lower()[:2] else []
    rest = ['*' if re.search(r'\d{2,}|^\d+$', b) or len(b) > 40 else b for b in bits[len(head):]]
    if len(rest) > 1: rest[-1] = '*'
    keys = sorted({k for k, _ in parse_qsl(u.query)})
    return '/' + '/'.join(head + rest) + ('?' + '&'.join(keys) if keys else '')


def speaks(text):
    """لغة الكلام نفسه، لا المعلنة."""
    ar, en = len(re.findall('[\u0621-\u064a]', text)), len(re.findall('[A-Za-z]', text))
    return '' if ar + en < 60 else 'ar' if ar > en else 'en'


def purpose(form):
    kinds = [f['type'] for f in form['fields']]; words = ' '.join(f['label'] for f in form['fields']).lower() + ' ' + form['send'].lower()
    if kinds.count('password') > 1 or ('password' in kinds and re.search(r'سجّ?ل الآن|إنشاء|register|sign ?up|تأكيد', words)): return 'إنشاء حساب'
    if 'password' in kinds: return 'تسجيل دخول'
    if 'search' in kinds or re.search(r'بحث|search', words): return 'بحث'
    if 'textarea' in kinds: return 'تواصل'
    if 'email' in kinds and len(kinds) < 3: return 'اشتراك بريدي'
    if kinds and set(kinds) <= {'select-one', 'radio', 'checkbox', 'range'}: return 'اختيار'
    return mask(form['send'])[:40] or 'غير محدّد'


def digest(s): return hashlib.sha256(s.encode()).hexdigest()[:16]


class Walk:
    """جولة واحدة: الطابور والعيّنات والحدود."""
    def __init__(self, hosts, cap):
        self.hosts, self.cap, self.queue, self.known, self.count, self.over, self.skipped, self.from_, self.read = hosts, cap, [], set(), {}, {}, [], {}, set()

    def key(self, url): return urlunsplit(urlsplit(url)._replace(scheme='', path=urlsplit(url).path.rstrip('/') or '/')).replace('//www.', '//')

    def skip(self, url, why):
        row = {'url': show(url, url), 'why': why}
        if row not in self.skipped and len(self.skipped) < 200: self.skipped.append(row)

    def add(self, href, base, hop, rank, text='', group=''):
        if not href or href.strip().lower().startswith(('tel:', 'mailto:', 'sms:', 'javascript:', 'data:', 'blob:', 'whatsapp:', '#')) and not href.startswith('#/'): return
        try: url = tidy(urljoin(base, href.strip()))
        except ValueError: return
        if not inside(url, self.hosts): return
        k = self.key(url)
        if k in self.known:                                                         # رابط ظهر في الصفحات يسبق نفسه في الخريطة
            self.queue = [(min(q[0], rank), *q[1:]) if q[3] == k else q for q in self.queue]; return
        self.known.add(k); self.from_[k] = base
        if FILES.search(urlsplit(url).path): return self.skip(url, 'ملف لا صفحة')
        if UNSAFE.search(url) or LEAVE.match(text): return self.skip(url, 'رابط قد يغيّر شيئاً')
        if SWAP.search(urlsplit(url).path) and not tongue(url): return self.skip(url, 'لغة أخرى')
        if not clean_link(url): return self.skip(url, 'في الرابط رمز أو قيمة سرّية')
        if hop > self.cap: return self.skip(url, 'أعمق من الحدّ')
        self.queue.append((rank, len([b for b in urlsplit(url).path.split('/') if b]) + bool(urlsplit(url).query), len(self.known), k, url, hop, group))

    def group(self, q): return f'{q[6]} {re.sub("[^/]+$", "*", pattern(q[4]))}' if q[0] > 1 else pattern(q[4])

    def next(self, want=lambda u: True):
        """الأقصر مساراً أولاً، والقائمة قبل المتن، وما لا رابط له في صفحة أخيراً. وثلاثة من كل نمط."""
        for q in sorted(self.queue, key=lambda q: (q[0] > 1, q[1], q[0], q[2])):
            if not want(q[4]): continue
            self.queue.remove(q)
            p = self.group(q)
            if q[0] > 1 and CODE.fullmatch(urlsplit(q[4]).path): self.over[p] = self.over.get(p, 0) + 1; continue      # قد يكون رابط عميل، وزيارته تُحسب عليه
            deep = q[0] > 1 or '*' in p or '?' in p
            if deep and self.count.get(p, 0) >= SAMPLE: self.over[p] = self.over.get(p, 0) + 1; continue
            self.count[p] = self.count.get(p, 0) + 1
            return q[4], q[5]
        return None


def crawl(start, hosts, *, pages=40, depth=3, shots=None, viewport='mobile', state=None, delay=1.0, log=print):
    """يرجّع الخريطة. shots مجلد الصور (بلا صور إن غاب). state جلسة محفوظة من الخزنة."""
    from playwright.sync_api import sync_playwright
    hosts = hostset(hosts); start = tidy(start)
    if viewport not in VIEWS: raise ValueError('المقاس mobile أو desktop')
    if not inside(start, hosts): raise ValueError('رابط البداية خارج المضيفات المأذونة، أو ليس https نظيفاً')
    if not 1 <= pages <= 200 or not 0 <= depth <= 8: raise ValueError('الصفحات من ١ إلى ٢٠٠، والعمق من ٠ إلى ٨')
    delay = delay if urlsplit(start).hostname in LOCAL else max(delay, 1.0)
    out = {'version': 1, 'start': start, 'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'viewport': viewport, 'limits': {'pages': pages, 'depth': depth},
           'pages': [], 'stores': [], 'social': [], 'blocked': [], 'skipped': [], 'issues': []}
    walk, weight, fails, last = Walk(hosts, depth), 0, 0, 0.0
    if shots: shots = Path(shots); shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = launch(pw, VIEWS[viewport]['device_scale_factor'])
        try:
            ctx = browser.new_context(**VIEWS[viewport], locale='ar', accept_downloads=False, service_workers='block', **({'storage_state': state} if state else {}))
            guard(ctx, hosts, out['blocked'])
            page = ctx.new_page(); page.set_default_timeout(12000); errors, lost = [], []
            page.on('pageerror', lambda e: errors.append(mask(str(e)).split('\n')[0][:140]))
            page.on('requestfailed', lambda r: lost.append((r.resource_type, r.url, 'انقطع')) if r.method == 'GET' and 'blockedbyclient' not in (r.failure or '').lower() else None)
            page.on('response', lambda r: lost.append((r.request.resource_type, r.url, r.status)) if r.status >= 400 and not r.request.is_navigation_request() else None)

            def go(url, came=None):
                nonlocal last
                time.sleep(max(0, last + delay - time.time())); errors.clear(); lost.clear(); last = time.time()
                try: return page.goto(url, wait_until='domcontentloaded', timeout=25000, referer=came), ''
                except Exception as e: return None, re.sub(r'https?://\S+', '', str(e).split('\n')[0].replace('Page.goto: ', '')).strip()[:90]
                finally: last = max(last, time.time() - delay / 2)

            def plain(path):
                """نصّ ملف عام (robots وsitemap)، أو فارغ."""
                r, _ = go(path)
                try: return r.text()[:2_000_000] if r and r.status == 200 and inside(page.url, hosts) and 'html' not in r.headers.get('content-type', '') else ''
                except Exception: return ''

            def take(url, hop, via='', loaded=None):
                """يقرأ صفحة واحدة ويضيف روابطها. يرجّع سجلها أو None."""
                nonlocal weight, fails
                t = time.time(); r, why = loaded or go(url)
                row = {'url': show(url, url), 'status': r.status if r else 0, 'title': '', 'lang': '', 'dir': '', 'h1': [], 'h2': [], 'nav': [], 'actions': [], 'forms': [], 'images': 0,
                       'words': 0, 'text': '', 'hash': {'text': '', 'shape': ''}, 'shot': '', 'ms': 0, 'issues': []}
                if via: row['via'] = via
                if why and 'ERR_ABORTED' in why or not inside(page.url, hosts) and page.url != 'about:blank':
                    walk.skip(url, 'يحوّل إلى خارج الموقع أو ملف'); return None
                if why: fails += 1; row['issues'].append('لم تفتح: ' + why); out['pages'].append(row); return row
                settle(page); fails = 0; end = walk.key(tidy(page.url))
                if via: row['url'] = show(page.url, page.url)
                elif end != walk.key(url):
                    if end in walk.read: walk.skip(url, 'تحوّل إلى صفحة مقروءة'); return None
                    walk.known.add(end); row['url'] = show(page.url, page.url)
                page.evaluate('''async(ms)=>{const H=document.documentElement.scrollHeight,go=y=>{scrollTo({top:y,behavior:'instant'});return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,ms))))};
for(let y=0,i=0;y<H&&i<14;y+=innerHeight*.9,i++)await go(y);await go(0)}''', CALM // 2)                # صور كسولة وأقسام تظهر عند الوصول إليها
                try:
                    for f in page.frames: f.evaluate(HIDE_JS, [PHONE, MAIL, WHO])
                except Exception: walk.skip(url, 'تعذّر إخفاء الأرقام، فلم تُحفظ'); return None
                d = page.evaluate(READ_JS); text = mask(d['text']); row['ms'] = round((time.time() - t) * 1000)
                nav, seen = [], set()
                for a in d['links']:
                    n = (mask(a['text']), show(a['href'], page.url))
                    if a['nav'] and n[1] and n not in seen: seen.add(n); nav.append({'text': n[0], 'href': n[1]})
                row.update(title=mask(d['title'])[:160], lang=d['lang'], dir=d['dir'], h1=[mask(x)[:160] for x in d['h1']], h2=[mask(x)[:160] for x in d['h2']], nav=nav[:40],
                           actions=[mask(x) for x in d['actions']], images=d['images'], words=len(text.split()), text=text[:800], hash={'text': digest(text), 'shape': digest(d['shape'])},
                           forms=[{'purpose': purpose(f), 'fields': [dict(x, label=mask(x['label'])) for x in f['fields']][:20]} for f in d['forms'] if f['fields']][:10])
                row['issues'] = faults(row, d, errors, lost, hosts, bool(out['blocked']))
                stop = wall(page)
                if stop and stop != 'captcha' and (hop == 0 and not via or end != walk.key(url)): row['issues'].append(f'يحتاج المالك: {stop}')     # صفحة الدخول نفسها ليست مشكلة، والتحويل إليها هو المشكلة
                if shots and weight < SHOTS_MAX:
                    body = snap(page)
                    if weight + len(body) <= SHOTS_MAX:
                        row['shot'] = f'{len(out["pages"]) + 1:02d}{"-" + via if via else ""}.jpg'; (shots / row['shot']).write_bytes(body); weight += len(body)
                    else: weight = SHOTS_MAX; out['issues'].append('توقّف حفظ الصور عند حدّ الوزن')
                for a in d['links']: outside(out, a['href'], page.url)
                out['pages'].append(row); walk.read |= {walk.key(url), end}; log(f'{len(out["pages"]):>3} {row["status"]} {row["url"]}  {len(row["issues"])} ملاحظة')
                if row['status'] < 400:
                    for a in d['links']: walk.add(a['href'], page.url, hop + 1, 0 if a['nav'] else 1, a['text'])
                    row['_alt'] = d['alt']
                return row

            rules = robots(plain(urljoin(start, '/robots.txt'))) if state is None else None
            known = plain(urljoin(start, '/sitemap.xml')); maps = [m for m in locs(known) if urlsplit(m).path.endswith('.xml')][:5]
            children = [(m, plain(m)) for m in maps if inside(m, hosts)] if '<sitemapindex' in known else [('', known)]
            may = lambda u: rules is None or rules.can_fetch('*', u)
            walk.known.add(walk.key(start)); first = take(start, 0)
            for name, body in children:
                for u in locs(body)[:300]: walk.add(u, start, 1, 2, group=urlsplit(name).path)
            home = ((first or {}).get('lang') or '')[:2].lower() or ('ar' if (first or {}).get('dir') == 'rtl' else 'en')
            other = 'en' if home == 'ar' else 'ar'; button = False
            if first and first['status'] < 400:
                for a in first.get('_alt', []):
                    if a['lang'][:2].lower() == other: walk.add(a['href'], start, 1, 0)
                button = page.evaluate(SWITCH_JS, [other, False])
            other_urls = lambda: any(tongue(q[4]) == other for q in walk.queue)
            base = lambda u: tongue(u) in ('', home) and not SWAP.search(urlsplit(u).path)
            closed = lambda: fails >= STRIKES or (out['pages'] and out['pages'][-1]['status'] in (429, 503)) or (first and first['status'] in (401, 403, 429))
            while first and not closed():
                keep = min(5, pages // 4) if button or other_urls() else 0
                if len(out['pages']) >= pages - keep: break
                got = walk.next(base)
                if not got: break
                u = urlsplit(got[0]); bare = '/' + u.path.strip('/').partition('/')[2]
                if tongue(got[0]) == home and u.path.strip('/')[:2].lower() == home and walk.key(urlunsplit(u._replace(path=bare))) in walk.read: walk.skip(got[0], 'نسخة اللغة نفسها من صفحة مقروءة'); continue
                if not may(got[0]): walk.skip(got[0], 'يمنعه robots.txt'); continue
                take(*got)
            tongues = [speaks(p['text']) for p in out['pages'] if p['status'] == 200]      # الغالب لا الأولى: صفحة رئيسية قد تعلن لغة غير لغتها
            if tongues.count(other) > len(tongues) / 2: home, other = other, home
            if first and not closed() and len(out['pages']) < pages and (button or other_urls()): second(page, walk, out, take, go, start, button, other, pages, other_urls)
            if closed(): out['issues'].append(f'توقّفت الجولة: {"الموقع لا يستجيب" if fails >= STRIKES else "ردّ الخادم " + str(out["pages"][-1]["status"]) + "، ولم نلتفّ عليه"}')
        finally:
            browser.close()
    left = {}
    for q in walk.queue: left[walk.group(q)] = left.get(walk.group(q), 0) + 1
    for p, n in walk.over.items(): out['skipped'].append({'url': p, 'why': f'عيّنة {walk.count.get(p, 0)} من {walk.count.get(p, 0) + n}'})
    for p, n in sorted(left.items()): out['skipped'].append({'url': p, 'why': f'خارج حدّ الصفحات ({n})'})
    out['skipped'] += walk.skipped
    for p in out['pages']:
        p.pop('_alt', None)
        if p['status'] in (404, 410) or p['status'] >= 500: out['issues'].append(f'رابط مكسور ({p["status"]}): {p["url"]} · ظهر في {show(walk.from_.get(walk.key(p["url"]), start), start)}')
    return out


def second(page, walk, out, take, go, start, button, other, pages, other_urls):
    """اللغة الثانية: يبدّلها برابطها ثم بزرّها، ثم يقرأ روابطها، أو الصفحات نفسها إن كانت اللغة محفوظة في الجلسة."""
    good = lambda row: row and row['status'] < 400 and speaks(row['text']) == other
    row, full = None, lambda: len(out['pages']) >= pages
    got = walk.next(lambda u: SWAP.search(urlsplit(u).path) and tongue(u) == other) or walk.next(lambda u: tongue(u) == other)
    if got: row = take(got[0], got[1], other, go(got[0], start))                            # المبدّل يعيد إلى الصفحة التي جاء منها
    if not good(row) and not full():
        r, why = go(start)
        if not why: settle(page)
        if not why and page.evaluate(SWITCH_JS, [other, True]):
            page.wait_for_timeout(CALM * 2); row = take(page.url, 0, other, (r, ''))
    if not good(row):
        out['issues'].append(f'مبدّل اللغة ظاهر ولم يُظهر النسخة الثانية ({other})'); return
    again = [p['url'] for p in out['pages'] if p['status'] == 200 and not p.get('via')][1:5]
    while not full() and other_urls():
        got = walk.next(lambda u: tongue(u) == other)
        if not got: break
        take(*got, other); again = []
    for u in again:
        if full() or not good(take(u, 1, other)): break
    while len(out['pages']) > 1 and out['pages'][-1].get('via') and speaks(out['pages'][-1]['text']) not in ('', other): out['pages'].pop()      # بقيت بلغتها الأولى، فهي مكرّرة


def snap(page):
    """الصفحة من أولها حتى حدّ الطول، JPEG خفيفة."""
    full = page.evaluate('()=>[Math.min(document.documentElement.scrollWidth,1600),Math.max(document.documentElement.scrollHeight,innerHeight)]')
    return page.screenshot(type='jpeg', quality=58, full_page=True, animations='disabled', clip={'x': 0, 'y': 0, 'width': full[0], 'height': min(full[1], TALL)}, timeout=20000)


def faults(row, d, errors, lost, hosts, muted):
    """ملاحظات الصفحة. ما سببه منعنا نحن أو شبكتنا لا يُحسب على الموقع."""
    out = []
    if row['status'] >= 400: return [f'ردّ {row["status"]}']
    if not row['title'].strip(): out.append('بلا عنوان للصفحة (title)')
    if not row['h1']: out.append('بلا عنوان رئيسي (h1)')
    if GONE.search(row['title'] + ' ' + ' '.join(row['h1'])): out.append('صفحة خطأ بردّ ٢٠٠')
    if d['wide'] > 2: out.append(f'الصفحة أعرض من الشاشة بـ {d["wide"]} بكسل')
    out += [f'نصّ يخرج عن عرض الشاشة: «{mask(t)[:50]}»' for t in d['cut'][:3]]
    mine = lambda u: (urlsplit(u).hostname or '') in hosts
    dead = {u for u in d['dead']} | {u for k, u, _ in lost if k == 'image'}
    out += [f'صورة لا تظهر: {urlsplit(u).path[-70:]}' for u in sorted(dead) if mine(u)][:5]
    away = sorted({urlsplit(u).hostname for u in dead if not mine(u) and urlsplit(u).hostname})
    if away: out.append('صورة من مضيف آخر لم تصل إلينا، وقد يكون المنع من شبكتنا: ' + '، '.join(away[:3]))
    files, told = {}, {u for _, u, s in lost if s != 'انقطع'}
    for k, u, s in lost:
        if s == 'انقطع' and u in told: continue
        if k in ('script', 'stylesheet', 'font', 'xhr', 'fetch') and mine(u): files.setdefault((k, s, urlsplit(u).path.rsplit('/', 1)[0]), set()).add(urlsplit(u).path)
    out += [f'لا يُحمَّل ({s}): {min(v)[-80:]}' + (f' ومعه {len(v) - 1} من المجلد نفسه' if len(v) > 1 else '') for (k, s, _), v in files.items()][:5]
    out += [f'خطأ في الصفحة: {e}' for e in dict.fromkeys(errors) if not (muted and re.search(r'(?i)fetch|network|axios|xhr|timed? ?out', e))][:3]
    if row['lang'][:2].lower() in CODES and speaks(d['text']) not in ('', row['lang'][:2].lower()): out.append(f'لغة الصفحة المعلنة {row["lang"]} ونصّها {speaks(d["text"])}')
    fake = FAKE.search(d['text'])
    if fake: out.append(f'بيانات تجربة ظاهرة: «{fake.group()[:40]}»')
    return out


def outside(out, href, base):
    """روابط المتجرين والحسابات الاجتماعية، بلا روابط المشاركة."""
    try: u = urlsplit(urljoin(base, href or ''))
    except ValueError: return
    h = (u.hostname or '').lower().removeprefix('www.').removeprefix('m.'); row = None
    if h == 'play.google.com' and 'id=' in u.query: row = ('stores', {'store': 'play', 'url': 'https://play.google.com/store/apps/details?id=' + re.sub(r'[^\w.]', '', dict(parse_qsl(u.query)).get('id', ''))})
    elif h in ('apps.apple.com', 'itunes.apple.com') and '/id' in u.path: row = ('stores', {'store': 'apple', 'url': 'https://apps.apple.com' + u.path})
    else:
        for site, name in SOCIAL.items():
            if (h == site or h.endswith('.' + site)) and u.path.strip('/') and not re.search(r'(?i)/(sharer?|intent|shareArticle|dialog|plugins)\b|sharer\.php', u.path):
                row = ('social', {'platform': name, 'url': show(href, base).split('?')[0]})
    if row and row[1] not in out[row[0]]: out[row[0]].append(row[1])


def locs(xml): return [html.unescape(x.strip()) for x in re.findall(r'<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>', xml or '', re.S)]


def robots(text):
    from urllib.robotparser import RobotFileParser
    r = RobotFileParser(); r.parse((text or '').splitlines()); return r


def compare(old, new):
    """ما زاد وما نقص وما تغيّر. صفحة لم نزرها هذه المرة لحدّ أو عيّنة لا تُعدّ محذوفة ولا جديدة."""
    key = lambda p: p['url'] + (f' [{p["via"]}]' if p.get('via') else '')
    a, b = {key(p): p for p in old['pages']}, {key(p): p for p in new['pages']}
    def unseen(url, m):
        raw = url.split(' [')[0]
        return any(s['url'].split(' ')[-1] in (raw, pattern(raw)) for s in m.get('skipped', []))
    out = {'added': [u for u in b if u not in a and not unseen(u, old)], 'removed': [u for u in a if u not in b and not unseen(u, new)], 'changed': [], 'same': 0}
    view = {'title': lambda p: p['title'], 'status': lambda p: p['status'], 'actions': lambda p: p['actions'], 'forms': lambda p: p['forms'], 'text': lambda p: p['hash']['text'], 'shape': lambda p: p['hash']['shape']}
    for u in a:
        if u not in b: continue
        what = [w for w in ('text', 'shape', 'title', 'actions', 'forms', 'status') if view[w](a[u]) != view[w](b[u])]
        if what in ([], ['shape']):                 # النصّ والأزرار نفسها: هيكل تبدّله أدوات الصفحة وحدها يُذكر ولا يُعدّ تغييراً
            out['same'] += 1
            if what: out.setdefault('look', []).append(u)
            continue
        out['changed'].append({'url': u, 'what': what, 'before': brief(a[u], b[u], what), 'after': brief(b[u], a[u], what)})
    return out


def brief(p, q, what):
    """قيمة قصيرة لكل ما تغيّر من جهة صفحة واحدة."""
    out = {}
    for w in what:
        if w == 'text':
            i = next((i for i, (x, y) in enumerate(zip(p['text'], q['text'])) if x != y), min(len(p['text']), len(q['text'])))
            out[w] = p['text'][max(0, i - 25):i + 95] if p['text'] != q['text'] else f'{p["words"]} كلمة، والتغيّر بعد أول ٨٠٠ حرف'
        elif w == 'actions': out[w] = [x for x in p['actions'] if x not in q['actions']][:10]
        elif w == 'forms': out[w] = [f'{f["purpose"]}: ' + '، '.join(x['label'] for x in f['fields']) for f in p['forms'] if f not in q['forms']][:5]
        elif w == 'shape': out[w] = p['hash']['shape']
        else: out[w] = p[w]
    return out


def main():
    if len(sys.argv) != 4 or sys.argv[1] != 'compare': sys.exit(__doc__)
    old, new = (json.loads(Path(p).read_text('utf-8')) for p in sys.argv[2:])
    print(json.dumps(compare(old, new), ensure_ascii=False, indent=1))


if __name__ == '__main__':
    import pathlib as _p, sys as _s; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1])); from tools import runs; runs.start(__file__)
    try: main()
    except (ValueError, OSError, KeyError) as e: sys.exit('رُفض: ' + str(e))
