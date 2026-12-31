#!/usr/bin/env python3
"""أداة النشر: حزمة بوست لكل مادة مسلَّمة على كل منصّة، مفحوصة ومرتّبة كما تُلصق.

**تجهيز وتخطيط.** لا تفتح حساباً، والإرسال `send` مغلق حتى يكتب المالك إذنه. وما أرسلته خدمة النشر يقيّده `sent`.

    python3 publish.py status [PROJECT]              كل مادة مسلَّمة وحزمتها وحالتها
    python3 publish.py PROJECT new ITEM [--lang en]  هيكل حزمة من الإيصال والسكربت، ونصوصه فارغة عمداً
    python3 publish.py PROJECT check [ITEM]          فحص الحزم وملف الصفحات. يخرج بـ1 عند أي رفض
    python3 publish.py PROJECT export [ITEM]         نصوص جاهزة للنسخ وملف CSV في .studio-local/publish/PROJECT/
    python3 publish.py data                          كائن JSON واحد للوحة الويب
    python3 publish.py calendar [PROJECT]            كل المواعيد بالأقرب فواتاً، والتعارض، وما سُلّم (قراءة)
    python3 publish.py PROJECT campaign|account|when|slot|send|results|learn …    التخطيط، وشرحه في planner.py

المصادر كلها ملفات، ولا اسم مشروع ولا حقيقة عنه مكتوبة هنا:
  • حدود المنصّات وأشكال كل نوع مادة من `skills/publish-kit/platforms.json`.
  • المسلَّم من إيصالات `studio-state/PROJECT/receipts/` ومن `studio-state/images.json`.
  • الاسم والرابط والفعل المطلوب من `family.json`، والقيود الدائمة من `MEMORY.md` و`rules.json`.

ثلاث قواعد تفسّر ما تراه:
  1. الأحدث يُعرف **برقم النسخة** لا بالتاريخ: تاريخ كثير من الإيصالات القديمة ثابت واحد.
  2. الرفض يمنع التصدير ويُنزل الحزمة إلى «مسوّدة» مهما كُتب فيها. والإنذار حكمُه للمراجع.
  3. «جاهزة» تعني: اجتازت الفحص وراجعها عضو غير كاتبها. ولا توجد حالة «منشورة»: أثر النشر في `calendar.json`، وتقرؤه `trail`.

اللوحة تستورد `board_data()`، ولنصّ كل خانة كما يُلصق `sections()`. القيم نصوص خام،
فمن يعرضها في HTML يهرّبها.
"""
import csv, datetime as dt, difflib, functools, io, json, math, os, pathlib, re, struct, subprocess, sys, unicodedata
from collections import namedtuple
from types import SimpleNamespace

import product_rules
from chapters import stamp
from lint_copy import brand_slip, claim, echoes, forbidden, gender_slip, gender_slips, lazim, num_values

ROOT = pathlib.Path(__file__).resolve().parent
TZ = dt.timezone(dt.timedelta(hours=3))
CORE = ('instagram', 'tiktok', 'youtube', 'facebook')
NO, WARN = 'رفض', 'إنذار'
STATUS = {'draft': 'مسوّدة', 'reviewed': 'مُراجَعة', 'ready': 'جاهزة', 'missing': 'بلا حزمة'}
KINDS = {'video': 'فيديو', 'image': 'صورة', 'carousel': 'كاروسيل', 'story': 'ستوري'}
LANGS = {'ar': 'عربي', 'en': 'إنجليزي'}
MOVING, STILL = {'reel', 'video', 'short', 'spotlight'}, {'image', 'photo', 'carousel'}   # story وpost للنوعين
FIELDS = ('title', 'caption', 'description', 'hashtags', 'chapters', 'playlist', 'tags', 'alt', 'link', 'poll', 'firstComment', 'pinnedComment')
LISTS = ('hashtags', 'tags', 'chapters')
SAID = ('title', 'caption', 'description', 'poll', 'firstComment', 'pinnedComment')               # ما يقرؤه الناس
JOINED = {'caption': ('hashtags',), 'description': ('chapters', 'hashtags')}
ONE_LINE = {'tiktok'}                                                                     # وصفه يُعرض متصلاً بلا أسطر
STICKER = {'instagram'}                                                                   # ستوريه يقبل ملصق رابط وملصق تصويت
NEXT_STORY = re.compile(r'ستوري (?:ثان|تان|واحد[ةه] ثان)|second story', re.I)                # التصويت في ستوري بعدها: لا مكان له على التصميم
OUR_IMAGE = '4:5'                                                                         # نسبة صورنا حين لا يُقاس الملف
LABEL = {'title': 'العنوان', 'caption': 'الكابشن', 'description': 'الوصف', 'hashtags': 'الوسوم', 'tags': 'العلامات',
         'alt': 'النص البديل', 'link': 'الرابط', 'poll': 'سؤال التصويت', 'firstComment': 'التعليق الأول', 'pinnedComment': 'التعليق المثبّت',
         'playlist': 'قائمة التشغيل', 'chapters': 'الفصول', 'format': 'الشكل', 'asset': 'الملف', 'cover': 'الغلاف',
         'claims': 'الادعاءات', 'status': 'الحالة', 'message': 'الرسالة', 'keywords': 'كلمات البحث', 'audience': 'الجمهور',
         'platforms': 'المنصّات', 'name': 'اسم الصفحة', 'bio': 'النبذة', 'about': 'عن الصفحة', 'intro': 'المقدّمة',
         'handleIdeas': 'اقتراح المعرّف', 'highlights': 'الهايلايت', 'pinned': 'المثبّت', 'grid': 'الشبكة',
         'playlists': 'قوائم التشغيل', 'banner': 'نصّ الغلاف', 'trailer': 'الفيديو التعريفي', 'category': 'الفئة',
         'button': 'الزر', 'strategy': 'الخطة', 'reviewedBy': 'المراجع', 'file': 'ملف الحزمة', 'limits': 'حدود المنصّات'}
PLANNING = ('campaign', 'account', 'when', 'slot', 'send', 'results', 'learn', 'lifecycle', 'roi', 'link')              # أوامر planner.py
SLUG = re.compile(r'[a-z0-9][a-z0-9_-]{0,63}')
SAFE_ID = re.compile(r'[\w-]{5,200}')
Finding = namedtuple('Finding', 'level path why text', defaults=('',))


# ——— قراءة آمنة: حزمة تالفة واحدة لا تُسقط اللوحة ———
def obj(x): return x if isinstance(x, dict) else {}
def seq(x): return x if isinstance(x, list) else []
def txt(x): return x if isinstance(x, str) else ''
def strs(x): return [s for s in seq(x) if isinstance(s, str) and s.strip()]
def num(x): return x if isinstance(x, (int, float)) and not isinstance(x, bool) else None


def read_json(path):
    """(الكائن، None) أو (None، السبب). والمحرف المعطوب (نصف إيموجي) عطبٌ في الملف لأنه يكسر الطباعة بعده."""
    def bad(name): raise ValueError(f'قيمة {name} ليست JSON')
    try:
        data = json.loads(path.read_text(encoding='utf-8-sig'), parse_constant=bad)
        json.dumps(data, ensure_ascii=False, allow_nan=False).encode('utf-8')
        return data, None
    except FileNotFoundError:
        return None, 'غير موجود'
    except json.JSONDecodeError as e:
        return None, f'JSON مكسور عند السطر {e.lineno} والعمود {e.colno}'
    except UnicodeEncodeError:
        return None, 'فيه محرف معطوب (نصف إيموجي): احذفه واكتبه من جديد'
    except (OSError, ValueError, RecursionError) as e:
        return None, str(e).split('\n')[0][:120]


# ——— النصّ: تسويته وعدّه ———
_MARKS = re.compile(r'[\u064B-\u0652\u0670\u0640]')
_HIDDEN = '\u00ad\u200b\u200c\u200d\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2060\u2066\u2067\u2068\u2069\ufeff'     # علامات اتجاه وفواصل لا تُرى، تأتي مع النصّ المنسوخ
_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')
_PLAIN = str.maketrans('یێکەہھ', 'ييكههه', _HIDDEN + 'ـٰ' + ''.join(map(chr, range(0x64B, 0x653))))     # وحروف لوحة مفاتيح أخرى تشبه حروفنا في العين وحدها
_FOLD = str.maketrans('أإآٱىةؤئ', 'اااايهوي') | _DIGITS
_WORD = re.compile(r"[\w']+")
_G = '[\U0001F1E6-\U0001F1FF]{2}|[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u231A-\u23FF]'
_EMOJI = re.compile(f'(?:{_G})(?:[\uFE0F\U0001F3FB-\U0001F3FF]|\u200D(?:{_G}))*')
_PILE = re.compile(f'(?:{_EMOJI.pattern}\\s*){{3,}}')
_TAG = re.compile(r'(?<![\w/&])#[^\s#.,،؛:!؟?()\[\]«»"]+')


@functools.lru_cache(8192)                                               # الفحص الواحد يسأل عن النصّ نفسه عشر مرات
def _plain(t): return t.translate(_PLAIN).lower()
@functools.lru_cache(8192)
def _folded(t): return _plain(t).translate(_FOLD)
def plain(text): return _plain(txt(text))
def fold(text): return _folded(txt(text))
@functools.lru_cache(8192)
def _words(t): return tuple(_WORD.findall(re.sub(r"['’]s\b", '', t).replace('_', ' ')))
def words(text): return list(_words(fold(text)))


def count(text, unit='chars', rule=None):
    """العدد كما تعدّه المنصّة: نقاط يونيكود، والإيموجي المركّب بكل نقاطه فلا نَعُدّ أقل مما تَعُدّ."""
    t = txt(text).replace('\r\n', '\n')
    if unit == 'utf16': return len(t.encode('utf-16-le', 'surrogatepass')) // 2
    if unit == 'x':
        t, links_ = _URL.subn('', t)
        t, faces = _EMOJI.subn('', t)
        return len(t) + links_ * (cap(rule, 'perLink') or 23) + faces * (cap(rule, 'perEmoji') or 2)
    return len(t)


def shown(text):
    """طول ما تراه العين في السطر: التشكيل لا يُحسب، والإيموجي المركّب واحد."""
    return sum(unicodedata.category(c) not in ('Mn', 'Me', 'Cf') for c in _EMOJI.sub('◆', txt(text)))


def excerpt(text, n=90):
    t = ' '.join(txt(text).split())
    return t if len(t) <= n else t[:n] + '…'


def title_line(text):
    """عنوان المشهد كما يُكتب: الشدّة تبقى والحركات تُسقط، والفاصلة الوسطى فاصلة."""
    return ' '.join(re.sub(r'\s*·\s*', '، ', re.sub('[\u064E\u064F\u0650\u0652]', '', txt(text))).split())


def on_screen(text, ctx):
    """السطر المنطوق بإملاء العين، بقاعدة `remotion_build.shown` نفسها: «طلبو» للصوت و«طلبه» للشاشة."""
    text = re.sub(r'[^\s،؟.,?!«»]+', lambda m: ctx.spell.get(m[0], m[0]), re.sub('[\u064C-\u0650\u0652]', '', txt(text)))
    for said, written in ctx.show.items(): text = text.replace(said, written)
    return text


# ——— حدود المنصّات ———
def rule_of(spec, fmt, field):
    """قاعدة الحقل: حقول الشكل نفسه تغلب حقول المنصّة."""
    over = obj(obj(obj(obj(spec).get('formats')).get(txt(fmt))).get('fields')).get(field)
    return {**obj(obj(obj(spec).get('fields')).get(field)), **obj(over)}


def cap(rule, key='max'): return num(obj(rule).get(key))


def seconds_at(at):
    """ثواني الطابع، أو None. بأرقام لاتينية وحدها: غيرها لا يقرؤه يوتيوب فصلاً."""
    m = re.fullmatch(r'(?:([0-9]{1,2}):)?([0-9]{1,2}):([0-9]{2})', txt(at).strip())
    return int(m[1] or 0) * 3600 + int(m[2]) * 60 + int(m[3]) if m and int(m[3]) < 60 else None


def glued(rule, field, post):
    """ما يُلصق مع الحقل في النصّ نفسه ويُحسب من حدّه: الفصول والوسوم."""
    return [x for x in strs(rule.get('joined')) or JOINED.get(field, ()) if post.get(x)]


def pasted(platform, post, field, rule):
    """النصّ كما يُلصق في الخانة: الحقل ثم ما ينضمّ إليه. وخانة بلا نصّها فارغة ولو كان عندها وسوم."""
    out = [txt(post.get(field)).strip()]
    if not out[0]: return ''
    for extra in glued(rule, field, post):
        if extra == 'chapters':
            out.append('\n'.join(f"{txt(c.get('at'))} {txt(c.get('t'))}" for c in map(obj, seq(post.get('chapters'))) if c))
        else:
            out.append(' '.join(strs(post.get(extra))) if extra in LISTS else txt(post.get(extra)).strip())
    return (' ' if platform in ONE_LINE else '\n\n').join(p for p in out if p)


def tags_length(tags):
    """العلامات بفواصلها، وذات المسافة تُحسب بعلامتي تنصيص كما يعدّها يوتيوب."""
    return sum(len(t) + 2 * (' ' in t) for t in tags) + max(0, len(tags) - 1)


def sections(platform, pack, limits):
    """خانات المنصّة بترتيب اللصق: [{field,label,text,count,max}]. منها التصدير والـCSV، وللّوحة أن تعرضها."""
    post, spec, out = obj(obj(pack.get('platforms')).get(platform)), obj(limits.get(platform)), []
    for field in FIELDS:
        rule = rule_of(spec, post.get('format'), field)
        label = 'نصّ ملصق الرابط' if post.get('format') == 'story' and field == 'caption' else LABEL[field]
        if field in ('hashtags', 'chapters'): continue       # داخل النصّ نفسه
        if field == 'tags':
            text, used = ', '.join(strs(post.get('tags'))), tags_length(strs(post.get('tags')))
        else:
            text = pasted(platform, post, field, rule)
            used = count(text, rule.get('unit'), rule)
        if text: out.append(dict(field=field, label=label + ''.join(' و' + LABEL.get(x, x) for x in glued(rule, field, post)), text=text, count=used, max=cap(rule)))
    return out


# ——— مفردات المنع ———
_W, _E = r'(?<![\u0621-\u064A])', r'(?![\u0621-\u064A])'
_CURRENCY = r'(?:دولار|ريال|درهم|دينار|لير[ةه]|جنيه|يورو|ل\.\s?س|د\.\s?[عكأإا]|ر\.\s?س)'
_CODES = r'(?:usd|sar|aed|syp|iqd|kwd|qar|egp|eur)'
_NUMBER_WORD = (r'(?:عشر[ةه]?|عشرين|[ثت]لا[ثت]ين|[أا]ربعين|خمسين|ستين|سبعين|[ثت]مانين|تسعين|مي[ةه]|مئ[ةه]|ميتين|[أا]لف(?:ين)?|'
                r'\w{2,5}[تط]ا?عشر?|آلاف|خمس[ةه]?|ست[ةه]?|سبع[ةه]?|[ثت]مان(?:ي[ةه])?|تسع[ةه]?|[ثت]لا[ثت][ةه]?|[أا]ربع[ةه]?)')
MONEY = re.compile(rf'\d[\d.,٫٬]*\s*(?:[أا]لف|آلاف|مليون)?\s*(?:{_CURRENCY}|[$€£]|{_CODES}\b)|[$€£]\s*\d[\d.,]*|\b{_CODES}\s*\d[\d.,]*'
                   rf'|{_W}[وب]?{_NUMBER_WORD}\s+{_CURRENCY}|(?:{_W}[وب]?(?:ال)?سعر(?:ها|ه|و)?|\bprice)\s*:?\s*(?:يبد[أا]\s+من\s+|من\s+|is\s+|from\s+)?\d[\d.,]*')
GRATIS = re.compile(rf'{_W}(?:ال|ب|و)*مجان(?:ا|ي[ةه]?){_E}|(?<![-\w])(?<!whoever is )(?<!who is )(?<!who\'s )free\b(?!\s+(?:up|time)\b)')
FREE = re.compile(rf'{GRATIS.pattern}|{_W}(?:ال|ب|و)*(?:خصم|تخفيض){_E}|\bdiscount')
DISCOUNT = re.compile(r'خصم\s*\d+|\d+\s*[%٪]\s*(?:خصم|off\b|discount)')

_THING = (r'(?:ال)?(?:منص(?:[ةه]|ات)|متجر|محل(?:ات)?|صيدلي[ةه]|متاجر|مو[ا]?قع|تطبيق(?:ات)?|نظام|خدم(?:[ةه]|ات)|شرك(?:[ةه]|ات)|برنامج|[أا]دا[ةه]|حل|خيار|وجه[ةه]|سعر|'
          r'[أا]سعار|منتج(?:ات)?|عروض|جود[ةه]|صال[ةه]|قاع[ةه]|كريم|سيروم)')
_WHO = r'(?:(?:ال)?(?:منص[ةه]|متجر|محل|صيدلي[ةه]|موقع|تطبيق|نظام|شرك[ةه]|وجه[ةه]|خيار)|وجهتك|خيارك)'
_EN_THING = r'(?:platform|tool|store|shop|app|system|service|solution|choice|software|company|brand|price)s?'
_WHERE = r'(?:سوريا|السعودي[ةه]|الخليج|العراق|الشام|العالم|السوق|المنطق[ةه]|الوطن|مجال\w*)'
_PEOPLE = r'(?:عملاء|زبا[ئي]ن|تجار|متاجر|شركات|مستخدمين|مبيعات|[أا]رباح|طلبات)'
_GUARANTEE, _SUPERIOR, _RESULT, _TOTAL, _PRAISE = 'وعد بضمان', 'تفوّق بلا قياس', 'وعد بنتيجة', 'رقم مطلق', 'شهادة زبون'
PROMISE = [(re.compile(rx), reach, why) for rx, reach, why in (
    # (النمط، كم كلمة قبله يكفي النفي فيها ليصير الكلام صدقاً، السبب)
    (rf'{_W}[وف]?(?:ب|م|ح)?[نأا]ضمن(?:ل(?:ك|كم|كن))?{_E}', 1, _GUARANTEE),
    (rf'{_W}[وف]?ب?يضمن(?:ل(?:ك|كم|كن))?{_E}', 3, _GUARANTEE),
    (rf'{_W}(?:ال|ب|و)*مضمون(?:[ةه]|ين|ات)?{_E}', 2, _GUARANTEE),
    (rf'{_W}[وبل]?ضمان\s+(?:ال)?(?:نتيج[ةه]|نتائج|نتايج|وصول|نجاح|مبيعات|استلام)', 2, _GUARANTEE),
    (r'(?:نتيج[ةه]|نتائج|نتايج|مبيعات|نجاح|وصول)\s+(?:[أا]كيد[ةه]?|م[ؤو]كد[ةه]?|محسوم[ةه]?)', 2, _GUARANTEE),
    (r'(?<!\d)100\s*[%٪]|[%٪]\s*100(?!\d)|(?:مي[ةه]|مئ[ةه])\s+(?:ب|في\s+)(?:ال)?(?:مي[ةه]|مئ[ةه])', 2, _TOTAL),
    (rf'{_W}[وفبلك]*ال[أا](?:فضل|سرع|رخص|قو[ىي]|جود|وفر|شهر|وثق){_E}', 1, _SUPERIOR),
    (rf'{_W}[وفبلك]*(?:[أا]فضل|[أا]قو[ىي]|[أا]سرع|[أا]رخص|[أا]حسن)\s+من\s+(?:غير(?:نا|ها|ه)|باقي|كل|[أا]ي)\b', 1, _SUPERIOR),
    (rf'{_W}ال[أا]كثر\s+(?:[ثت]ق[ةه]|شهر[ةه]|انتشارا|استخداما|موثوقي[ةه])', 1, _SUPERIOR),
    (rf'{_WHO}\s+(?:ال)?رائد[ةه]?{_E}|{_W}(?:ال)?رائد[ةه]?\s+في\s|{_WHO}\s+رقم\s*(?:1(?!\d)|واحد{_E})', 1, _SUPERIOR),
    (rf'{_W}(?:بلا|بدون|من\s+غير)\s+(?:منافس|مثيل)|{_W}(?:ما|لا)\s+(?:[إا]?ل(?:ه|ها|و)\s+)?(?:مثيل|منافس){_E}', 1, _SUPERIOR),
    (r'(?:خيار|حل|منص[ةه]|متجر|تطبيق)\s+(?:ال)?(?:مثالي[ةه]?|[أا]مثل|سحري[ةه]?)', 1, _SUPERIOR),
    (r'(?:نتيج[ةه]|نتائج|نتايج)\s+(?:فوري|مذهل|خيالي|مبهر|سحري)', 1, _RESULT),
    (r'(?:موثوق|معتمد)\w*\s+من\s+(?:آلاف|مئات|ملايين|عشرات|كبار)', 1, _PRAISE),
    (r'(?:عملا[ؤئ]نا|زبا[ئي]ننا|زبوناتنا|عميلاتنا)\s+[يتب]*(?:قول|حب|شكر|مدح)|\bour (?:customers|clients) (?:say|love)\b|\btrusted by\b', 1, _PRAISE),
    (rf'{_W}[وفبلك]*(?:[أا]فضل|[أا]قوى|[أا]سرع|[أا]رخص|[أا]حسن|[أا]كبر|[أا]شهر)\s+{_THING}{_E}', 1, _SUPERIOR),
    (rf'{_W}[وفبلك]*ال[أا]ول[ىي]?\s+(?:من\s+نوع|على\s+مستوى|(?:في\s+|ب){_WHERE}|عربيا|عالميا|محليا|خليجيا)', 1, _SUPERIOR),
    (rf'{_W}رقم\s*(?:1(?!\d)|واحد)\s+(?:(?:في\s+|ب){_WHERE}|على\s+مستوى|عربيا|عالميا)', 1, _SUPERIOR),
    (r'(?:ضاعف|[يتن]ضاعف)\s+(?:\w+\s+)?(?:ال)?(?:مبيعات|[أا]رباح|زبا[ئي]ن|عملاء|دخل|طلبات)', 1, _RESULT),
    (rf'{_W}(?:رح\s|راح\s|ب|س|ح)?[يتن]?(?:زيد|زد|زود|رفع)\s+(?:لك\s+|[إا]لك\s+)?(?:مبيعات|[أا]رباح)', 1, _RESULT),
    (r'(?:مبيعات|[أا]رباح)(?:ك|كم)\s+(?:(?:رح|راح)\s+ت|[سح]ت)(?:زيد|زداد|ت?ضاعف|رتفع)', 1, _RESULT),
    (r'\bguarantee(?:d|s)?\b', 3, _GUARANTEE),
    (rf'\bthe (?:best|fastest|cheapest|strongest|smartest|ultimate)(?=\s*(?:$|[.!,;:\n]|in\b|for your\b))|\baward[- ]winning\b'
     rf'|\bmost (?:trusted|popular|loved|advanced|powerful)\b|\b(?:best|fastest|cheapest|leading|unbeatable)\s+{_EN_THING}\b', 1, _SUPERIOR),
    (rf'(?<!\w)#\s?1\b|\bno\.\s?1\b|\bnumber one\s+(?:in|{_EN_THING})\b|\bthe only\s+{_EN_THING}\b', 1, _SUPERIOR),
    (r'\b(?:double|triple|boost|increase|skyrocket|multiply|grow)\s+your\s+(?:sales|revenue|profits?|orders|followers|engagement|reach)\b',
     1, _RESULT))]
# ما يحتمل الوعد ويحتمل الحكاية: يُراجَع ولا يُرفض.
DOUBT = [(re.compile(rx), 1, 'يُقرأ وعداً أو تفوّقاً') for rx in (
    rf'{_W}[وفبلك]*ال[أا](?:حسن|كبر|ذك[ىي]){_E}|{_W}ال[أا]كثر\s+(?:مبيعا|طلبا|تحميلا)|{_W}[وفبلك]*[أا]قل\s+(?:ال)?(?:سعر|[أا]سعار)|[أا]?سعا?ر\s+(?:رمزي|مناسب|منافس|تنافسي|معقول)',
    rf'{_W}[وفبل]*(?:ال)?{_PEOPLE}\s+[أا]كثر{_E}|{_W}[وب]?[أا]كثر\s+{_PEOPLE}|{_W}[وبل]?(?:آلاف|مئات|ملايين)\s+(?:ال)?{_PEOPLE}',
    r'(?:ما|لن)\s+(?:رح\s+|راح\s+|ح)?[يتبن]*(?:ضيع|فوت)\w*\s+(?:علي\w+\s+|من\w+\s+)?(?:[أا]ي|ولا)\s|ولا\s+(?:رسال[ةه]|طلب|عميل|زبون)\s+(?:رح\s+|راح\s+)?[يتب]*ضيع',
    r"\bnever (?:miss|lose) (?:a|an|another|any)\b|\bthousands of (?:stores|merchants|customers|businesses|teams)\b|\binstant (?:replies|results|answers)\b|\b(?:sell more|more (?:sales|customers|orders))\b")]
# «المتجر الأول» مقارنةٌ حين يليه «الثاني»، وخبرٌ في «المتجر الأول لك»، وتفوّقٌ حين يقف وحده.
FIRST_OR_ONLY = re.compile(rf'{_W}[وفبل]*{_WHO}\s+(ال[أا]ول[ىي]?|الوحيد[ةه]?){_E}(?!\s+[إا]?ل(?:ك|ي|ه|ها|هم|نا){_E})')
SECOND = re.compile(r'ال[ثت]اني')
# سؤال الزبون «إنتم مضمونين؟» و«مين يضمن؟»، و«مضمون الرسالة» أي محتواها، و«من الأفضل إنك»: ليست وعوداً.
NOT_A_PROMISE = re.compile(r'(?:[إأا]نت[مو]|هم|هو|هي)\s+مضمون\w*\s*؟|(?:مين|منو|من)\s+(?:اللي\s+)?ب?يضمن|من\s+ال[أا]فضل\s+(?:[أإا]ن\w*|لو|ت\w+)'
                           r'|مضمون\s+(?:ال(?!نتيج|نتائج|نتايج|وصول|استلام|جود|فعالي|مفعول)|رسا[لئ]|منشور|بوست|[إا]علان|كلام|عقد|محادث)')
ABSOLUTE = re.compile(rf'{_W}(?:دا[ئي]ما|لل[أا]بد|(?:بدون|بلا)\s+(?:[أا]ي\s+)?توقف){_E}|\b(?:always|forever|zero downtime|the best)\b')
_NOT = {'ما', 'لا', 'مو', 'مش', 'مب', 'ليس', 'ليست', 'لن', 'لم', 'غير', 'بلا', 'بدون', 'دون', 'no', 'not', 'never', 'without', 'cannot'}

_VOWELS = re.compile(r'[\u064B-\u0650\u0652\u0670\u0640]')       # كل التشكيل إلا الشدّة
_NOW = r'(?:ال[آأا]ن|اليوم|هل[أق]|الحين|هس[ةه])'
_IT = r'(?:ها|ه|وها|يها)'
SIGNUP = re.compile(
    rf'{_W}[وف]?سج\u0651ل(?:ي|وا)?(?![\u0621-\u0651])'
    rf'|{_W}[وف]?سجل(?:ي|وا)?\s+(?:{_NOW}|مجان|حساب|معنا|عنا|عندنا|اهتمام|اسمك|بريد|[إا]يميل|قبل|عبر|بالرابط|من\s+(?:الموقع|هنا|خلال|الرابط)|في\s+(?:الموقع|القائم[ةه]))'
    rf'|{_W}[وف]?اشترك(?:ي|وا)?{_E}|{_W}[وف]?(?:[أا]نش[ئيى]\w*|افتح\w*)\s+حساب'
    rf'|{_W}[وف]?جر\u0651?ب(?:{_IT}|ي|وا)?\s+(?:{_NOW}|مجان|الخدم[ةه])'
    rf'|{_W}[وف]?جر\u0651?ب{_IT}(?=\s*(?:$|[.!؟\n]|(?:من|عبر)\s+(?:ال)?(?:رابط|موقع|هنا)|(?:على|من)\s+[a-z]))'
    rf'|{_W}[وف]?ابد[أاء]\w*\s+(?:{_NOW}|مجان|تجربتك)|{_W}[وف]?(?:اطلب|احجز)(?:{_IT}|ي|وا)?\s+(?:{_NOW}|مكانك|نسختك)'
    rf'|{_W}[وف]?انضم\u0651?(?:ي|وا)?\s+(?:{_NOW}|[إا]لينا|لنا|معنا|(?:[إا]لى\s+|ل)(?:ال)?(?:قائم|لقائم|انتظار|لانتظار))|{_W}[وف]?(?:احصل|خذ|خد)(?:ي|وا)?\s+(?:علي[هة]ا?|على\s+نسخ|نسخت)'
    rf'|{_W}[وف]?(?:فع\u0651?ل|استخدم|استعمل|شغ\u0651ل)(?:{_IT}|ي|وا)?\s+(?:حسابك|(?:من\s+)?{_NOW})|{_W}[وف]?(?:بل\u0651?ش|انطلق)(?:ي|وا)?\s+(?:{_NOW}|معنا|مجان)'
    rf'|{_W}(?:باب|رابط|صفح[ةه])\s+(?:ال)?(?:تسجيل|اشتراك){_E}|{_W}(?:ال)?(?:تسجيل|اشتراك)\s+(?:مفتوح|متاح|{_NOW}|من\s+الرابط|مجان)'
    rf'|{_W}لل(?:تسجيل|اشتراك|حجز|تجرب[ةه])\s+(?:{_NOW}|اضغط|ادخل|زور|راسل|تواصل|من|عبر|على)|{_W}اطلب(?:ي|وا)?\s+(?:عرض|تجرب[ةه]|نسخ[ةه])'
    rf'|{_W}[وف]?(?:متاح|متوفر|جاهز)[ةه]?\s+(?:{_NOW}|لل(?:استخدام|استعمال|تجرب[ةه]|تحميل|جميع|كل))|{_W}[وف]?صارت?\s+(?:متاح|متوفر|جاهز)[ةه]?{_E}|{_W}[وف]?[أا]طلقنا'
    r"|\b(?:now available|available (?:now|today)|early access|now live|live now|get it (?:now|today)|just launched|we launched|out now)\b|\b(?:is|it's|are|we're) live\b(?! chat)"
    r'|(?:^|[.!?:;\n])\s*(?:(?:and|then|so)\s+)?(?:(?:register|subscribe|sign up|buy)\b|join (?:us|the (?:waitlist|list|beta))\b|(?:book|order) (?:your|it|a|one|from|here)\b)'
    r'|\b(?:get started|start (?:now|today|free)|try it|join the waitlist|create (?:an|your) account|sign up (?:now|today|here|free|for free)|'
    r'(?:register|subscribe|book|order|buy|join|try) (?:now|today|here|free))\b')
# «اللي سجّل في موقعك» خبرٌ عن زبون، و«سجّل فيه بنفسك» تجربةُ التاجر لموقعه، و«سجّل دخوله أمس» حكاية. لا دعوة إلى منتجنا فيها.
SIGNUP_FINE = (re.compile(r'(?:اللي|يلي|الذي|من|مين|لمن|[إا]ذا|لما|كل|حدا|[أا]حد|زبون|الزبون|عميل|العميل|ما)\s+$'),
               re.compile(r'\s+(?:فيه|(?:رقم|عدد|مصدر|وقت|تاريخ)\s|في\s+موقعك|بموقعك|على\s+موقعك|دخول(?:ه|ها|هم)(?![\u0621-\u064A])|'
                          r'(?:[^\s.!؟?\n]+\s+){0,3}(?:و?نسي\w*|[أا]مس|[إا]?مبارح)(?![\u0621-\u064A])|'
                          r'(?:on|at|in|to)\s+your\s+(?:own\s+)?(?:site|website|store|shop|page))'))
APP = re.compile(rf'{_W}[وف]?(?:حم\u0651?ل|نز\u0651?ل)(?:{_IT}|ي|وا)?\s+(?:ال)?(?:تطبيق|برنامج)|\b(?:download|get) (?:the|our) app\b')
# ذكر تطبيقنا نحن: «من التطبيق» و«تطبيقنا» و«موقع وتطبيق». و«تطبيق واتساب» لغيرنا فلا يدخل.
OUR_APP = re.compile(rf'{_W}[وفبك]?(?:ال|لل)تطبيق{_E}|{_W}[وفبل]?تطبيق(?:نا|ها|ه|هم){_E}|{_W}(?:و|في\s+|الها\s+|اله\s+|عنا\s+|عندنا\s+)تطبيق{_E}(?!\s+[\u0621-\u064A])|'
                     r'\b(?:the|our|its|mobile) app\b')
SOON = re.compile(rf'{_W}[وف]?قريبا{_E}|\bcoming soon\b|\bsoon\b|\bnot (?:yet )?available\b')
OPENERS = re.compile(r'\W*(?:مرحبا|[أا]هلا|السلام عليكم|هل تبحث|تبحث عن|نقدم لكم|في هذا الفيديو|بهالفيديو|'
                     r'hi\b|hello\b|hey\b|are you looking for|in this video|introducing\b|welcome\b)')

_TREAT = re.compile(rf'{_W}(?:و|ف|ب|ل|ك|ال)*(?:[يتن]عالج|علاج(?:ي[ةه]?)?|معالج[ةه]?|[يت]شفي|شفاء|دواء|[أا]دوي[ةه]){_E}'
                    rf'|{_W}ب?(?:[يت]قضي\s+على|[يت]زيل|[يت]محي|[يت]خلصك\s+من)\s+(?:ال)?(?:تجاعيد|كلف|حبوب|حب\s+الشباب|ندبات|بقع|هالات|قشر[ةه]|تساقط)'
                    r'|\b(?:cures?|treats?|heals?)\b')
_SPAN = r'(?:يومين|[أا]يام|[أا]سبوع(?:ين)?|[أا]سابيع|شهر(?:ين)?|[أا]شهر|شهور|ليالي|استعمالات)'
_WHEN = re.compile(rf'(?:خلال|بعد|في|ب)\s*(?:[أا]ول\s+)?(?:(?:\d+|{_NUMBER_WORD})\s*)?{_SPAN}{_E}|خلال\s+يوم{_E}|من\s+[أا]ول\s+(?:استعمال|استخدام|مر[ةه]|يوم)'
                   rf'|(?:خلال|بعد)\s+(?:\d+|{_NUMBER_WORD})\s*يوم')
_NOTICE = re.compile(rf'{_W}(?:رح\s+|راح\s+)?[وف]?(?:ب|ح)?ت(?:لاحظ|شوف|حس)(?:ي|ين|وا)?\s+(?:ب)?(?:ال)?(?:فرق(?!\s+بين)|نتيج[ةه])')
_SHIPPING = re.compile(r'توصيل|شحن|[يتن]وصل|طلب|استرجاع|استبدال|تبديل')     # مدّة التوصيل ليست مدّة نتيجة
_ADVICE = re.compile(r'استشير|(?:اس[أا]ل|راجع)\w*\s+(?:ال)?(?:طبيب|دكتور)|تحت\s+(?:ال)?علاج')     # «اسألي طبيبك» نصيحة لا ادعاء
# «أيام الصيف» و«شهر رمضان» و«أسبوع التخفيضات» أوقاتٌ لا مُدَد.
_SEASON = re.compile(r'[بل]?(?:(?:[أا]يام|ليالي|[أا]سابيع)\s+(?:ال(?!نتيج|نتائ|نتاي|فرق|بشر|شعر|حبوب|تجاعيد|هالات|بقع|كلف|استعمال|استخدام)|رمضان|عيد)'
                     r'|شهر\s+(?:رمضان|شعبان|شوال|محرم|رجب|ال(?:عسل|صيام))|[أا]سبوع\s+ال(?:تخفيض|عروض|موض|عيد|عرس|خطوب|تجهيز))')
FOLLOW = re.compile(r'تابعونا|تابعينا|تابعنا|لا\s+تنس\w*\s+(?:ال)?متابع|\bfollow us\b|\bfollow for more\b')
BAIT = re.compile(r'(?:اكتب|علق|حط)\w*\s+[«"]?(?:تم|نقط[ةه])\b|منشن|(?:لايك|شير)\s+[إا]ذا|(?:اعمل|حط|طق)\w*\s+(?:لايك|شير)|شارك\w*\s+(?:ال)?(?:بوست|منشور)'
                  r'|\btag a friend\b|\blike if\b|\bcomment (?:yes|below)\b|\bshare this post\b')
GENERIC = set('fyp foryou foryoupage fypage explore explorepage viral viralvideo viralreels trending trend reels reel shorts short '
              'ytshorts instagood instadaily love follow followme like likes like4like follow4follow l4l f4f video videos '
              'اكسبلور اكسبلورر الاكسبلور ترند الترند تريند ترندات فوريو فوريوبيج لايك لايكات فولو متابعه تابعنا ريلز ريل شورتس شورت '
              'فيديو فيديوهات انتشار هاشتاق هاشتاغ'.split())
GENERIC_HEAD = re.compile('fyp|foryou|explorepage|(?:ال)?اكسبلور')       # ومعها أي ذيل: #fypシ و#اكسبلور_كذا
VENUES = set('instagram tiktok youtube facebook snapchat انستغرام انستقرام انستجرام تيكتوك يوتيوب فيسبوك سناب سنابشات'.split())
# الأفعال المطلوبة أصنافاً: فعلان من صنف واحد دعوة واحدة، وكذلك ما اجتمع في جملة واحدة.
ACTIONS = {name: re.compile(rx) for name, rx in {
    'زيارة': rf'{_W}[وف]?(?:زور(?:وا?|ي)?|تفضل\w*)\s|(?:ادخل|فوت)\w*\s+(?:على\s+|ع)?(?:ال)?موقع|\bvisit\b',
    'تجربة': rf'{_W}[وف]?(?:سجل(?:ي|وا)?\s+(?:{_NOW}|مجان|حساب|معنا|من)|اشترك(?:ي|وا)?{_E}|جرب(?:{_IT}|ي|وا)?{_E}|ابد[أاء]\w*\s+(?:{_NOW}|مجان)|افتح\w*\s+(?:متجرك|حساب))'
             r'|\bsign up\b|\btry (?:it|now)\b|\bget started\b|\bopen your store\b|\bstart (?:now|today|free)\b',
    'طلب': rf'{_W}[وف]?(?:راسل(?:نا|ونا|ينا)|تواصل\w*\s+مع|اتصل\w*\s+(?:ب|في)|احجز(?:ي|وا)?{_E}|اطلب(?:ي|وا|{_IT})?{_E}|تسوق(?:ي|وا)?{_E}|كلمونا)'
           r'|\b(?:message|contact|call) us\b|\bbook (?:now|your|a)\b|\b(?:order|shop|buy) (?:now|today|from)\b',
    'حفظ أو مشاركة': rf'{_W}[وف]?(?:احفظ\w*\s+(?:ال)?(?:بوست|منشور|فيديو|ريل)|شارك\w*\s+(?:ال)?(?:بوست|منشور|فيديو)|منشن|اكتب\w*\s+(?:لنا\s+)?(?:في|ب)ال(?:تعليقات|كومنت))'
                     r'|\bsave this\b|\bshare this\b|\btag a\b|\bcomment (?:yes|below)\b',
    'متابعة': FOLLOW.pattern,
    'تعرّف': rf'{_W}[وف]?(?:تعرف(?:ي|وا)?\s+(?:على|علي|ع)|اعرف\w*\s+[أا]كثر|اكتشف(?:ي|وا)?\s|شوف(?:ي|وا)?\s+(?:ال)?(?:تشكيل|موقع|تفاصيل))'
             r'|\blearn more\b|\bsee what it\b|\bdiscover\b',
}.items()}

_TLD = r'(?!(?:js|py|md|json|csv|pdf|png|jpe?g|webp|svg|gif|mp[34]|mov|srt|html?|css|txt|xlsx?|docx?|zip|apk)\b)[a-z]{2,}'
_STOP = r'[^\s<>«»"\'،؛؟…)\u200e\u200f\u202a-\u202e\u2066-\u2069]'       # ما يلتصق بالرابط وليس منه، وفيه علامات الاتجاه الخفية
_URL = re.compile(rf'(?<![a-z0-9_@.])(?:https?://|www\.){_STOP}+'
                  rf'|(?<![a-z0-9_@/-])(?<![a-z0-9_]\.)(?:[a-z0-9-]+\.)+{_TLD}(?![a-z0-9_-])(?:/{_STOP}*)?', re.I)
_MAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
_DATE = re.compile(r'(?<!\d)(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})(?!\d)')
_CLOCK = re.compile(r'(?<!\d)\d{1,2}(?::\d{2}){1,2}(?!\d)')
_PHONE = re.compile(r'(?<![\d.,])\+?\(?\d(?:[ \u00a0()./_\u2010-\u2015-]{0,2}\d){7,14}(?!\d)')
_HANDLE = re.compile(r'(?<![\w.@])@([A-Za-z0-9_.]{3,})')
_NUMBER = re.compile(r'(?<![A-Za-z\d#/._-])(?:24\s?/\s?7|\d[\d,٬]*(?:[.٫]\d+)?)(?![A-Za-z\d/_])\s*[%٪]?')
_EN_PLAIN = set('now order buy visit discover learn follow free sale your our you us how what why with for and get new'.split())
_TENS = dict(zip('عشر عشره عشرين ثلاثين تلاتين اربعين خمسين ستين سبعين ثمانين تمانين تسعين ميه مئه الف '
                 'ten twenty thirty forty fifty sixty seventy eighty ninety hundred thousand'.split(),
                 (10, 10, 20, 30, 30, 40, 50, 60, 70, 80, 80, 90, 100, 100, 1000, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 1000)))


def negated(text, at, reach):
    """هل نُفي ما عند `at` في جملته نفسها؟ «ما يضمن» صدقٌ و«نضمن» وعد."""
    before = re.split(r'[.!؟?،,؛;:\n]', text[:at])[-1].split()[-reach:]
    return any(w in _NOT or w.lstrip('وف') in _NOT or w.endswith("n't") for w in before)


@functools.lru_cache(8192)                                               # والوعد يُسأل عنه مرتين: للنصّ وللسطر الأول
def _promise(text, sure):
    rows = PROMISE if sure else DOUBT
    bare = plain(text).translate(_DIGITS)
    fine = [m.span() for m in NOT_A_PROMISE.finditer(bare)]
    for rx, reach, why in rows:
        for m in rx.finditer(bare):
            if not negated(bare, m.start(), reach) and not any(a < m.end() and m.start() < b for a, b in fine):
                return m[0].strip(), why
    m = FIRST_OR_ONLY.search(bare) if rows is PROMISE else None
    if m and not negated(bare, m.start(), 1) and not (m[1].startswith(('الا', 'الأ')) and SECOND.search(bare)):
        return m[0].strip(), _SUPERIOR
    return None


def promise(text, rows=PROMISE):
    """(العبارة، السبب) لأول وعد أو تفوّق غير منفي، أو None. و`rows=DOUBT` لما يُراجَع ولا يُرفض."""
    return _promise(text, rows is PROMISE)


def money(text):
    m = MONEY.search(plain(text).translate(_DIGITS))
    return m[0].strip(' .,٫٬') if m else None


def signup(text, names=()):
    """دعوة إلى تسجيل أو تجربة، أو None. تُطابَق والشدّة باقية: هي ما يفصل «سجّل» الفعل عن «سجل» الدفتر."""
    t = _VOWELS.sub('', txt(text).lower())
    own = '|'.join(re.escape(_VOWELS.sub('', n.lower())) for n in names if n)
    for rx in (SIGNUP, re.compile(rf'{_W}[وف]?جر\u0651?ب(?:ي|وا)?\s+(?:{own}){_E}|\btry (?:{own})\b')) if own else (SIGNUP,):
        for m in rx.finditer(t):
            before, after = _MARKS.sub('', t[:m.start()]), _MARKS.sub('', t[m.end():])
            if not (SIGNUP_FINE[0].search(before) or SIGNUP_FINE[1].match(after) or negated(t, m.start(), 1)):
                return m[0].strip(' \n.!?:;')
    return None


def care_claim(text):
    """(العبارة، السبب) لادعاء علاج أو مدّة أو نتيجة في مادة تجميل، أو None."""
    for part in re.split(r'[.!؟?\n]+', plain(text).translate(_DIGITS)):
        for rx, why, fine in ((_TREAT, 'كلام علاج', _ADVICE), (_WHEN, 'مدّة نتيجة', _SHIPPING), (_NOTICE, _RESULT, None)):
            if fine and fine.search(part): continue
            for m in rx.finditer(part):
                season = rx is _WHEN and _SEASON.match(part, m.end() - len(m[0].split()[-1]))
                if not season and not negated(part, m.start(), 2): return m[0].strip(), why
    return None


def rival(text, names):
    """(العبارة، أهي المنصّة يقيناً؟) حين يُذكر اسم منافس، أو None.

    الأسماء من ذاكرة المشروع، وبعضها كلمات عادية: سلّة مشتريات وفعل أمر. فالسياق يحكم لا الكلمة."""
    if not names: return None
    t, any_ = fold(text), '|'.join(re.escape(fold(n)) for n in names)
    cart = rf'{_E}(?!\s+(?:ال)?(?:مشتريات|تسوق|شراء|متروك|فاضي|مليان))'
    m = re.search(rf'{_W}(?:{any_})\s+(?:و\s?|او\s+|ولا\s+)(?:{any_}){_E}|{_W}(?:ال)?(?:منصه|منصات|متجر|متاجر|موقع|شركه|تطبيق)\s+(?:{any_}){cart}', t)
    if m: return m[0], True
    m = re.search(rf'{_W}(?:مثل|زي|متل|بدل|عن|علي|من|عند|مع)\s+(?:{any_}){cart}', t)
    return (m[0], False) if m else None


def address(url):
    """الرابط بلا بروتوكول ولا www ولا وسوم تتبّع utm: ما يبقى هو الوجهة."""
    u, _, query = re.sub(r'^(?:https?://)?(?:www\.)?', '', txt(url).strip(), flags=re.I).partition('?')
    query = '&'.join(q for q in query.split('&') if q and not q.lower().startswith('utm_'))
    return u.rstrip('/').lower() + ('?' + query if query else '')


def handle(account):
    """معرّف حساب من channels.json: المكتوب، وإلا فمن رابطه إن كان الرابط معرّفاً وحده."""
    m = re.fullmatch(r'[^/]+/@?([\w.-]+)', address(account.get('url')))
    return txt(account.get('handle')).lstrip('@') or (m[1] if m else '')


def links(text): return [m[0].rstrip('.,:;!?') for m in _URL.finditer(txt(text))]


def phone(text):
    t = _DATE.sub(' ', _URL.sub(' ', plain(text).translate(_DIGITS)))
    for m in _PHONE.finditer(t):
        groups = re.findall(r'\d+', m[0])
        if len(groups) == 1 or not all(re.fullmatch(r'(?:19|20)\d\d', g) for g in groups):   # «2025 2026» موسم لا هاتف
            return m[0].strip()
    return None


def numbers(text):
    """أرقام النصّ قيَماً. السنوات والساعات وأجزاء الروابط والوسوم خارجها."""
    t = _CLOCK.sub(' ', _DATE.sub(' ', _URL.sub(' ', txt(text).translate(_DIGITS))))
    got = {re.sub(r'[\s,٬]', '', n).replace('٫', '.').replace('٪', '%') for n in _NUMBER.findall(t)}
    return {n for n in got if not re.fullmatch(r'(?:19|20)\d\d', n)}


def spoken_numbers(text):
    """الأعداد المكتوبة كلاماً: السكربت يقول «ثلاثين» والكابشن يكتب «٣٠»."""
    got = {w if w in _TENS else w.lstrip('وب') for w in words(text)}
    return {str(n) for n in num_values(text)} | {str(_TENS[w]) for w in got if w in _TENS}


def english(text, names=()):
    """(المقطع، أهو كلام إنجليزي يقيناً؟) في نصّ عربي فقط، أو None. اسم على عبوة أو اختصار يُراجَع ولا يُرفض."""
    t = _URL.sub(' ', txt(text).replace('_', ' '))
    for n in names:
        t = re.sub(r'\s*'.join(map(re.escape, n.split())), ' ', t, flags=re.I)
    m = re.search(r"(?<![\w'’])[a-z]{3,}(?![\w'’])", t)
    if m: return m[0], True
    runs = [m[0] for m in re.finditer(r"[A-Za-z][\w'’-]*(?:\s+[A-Za-z][\w'’-]*)*", t)]
    sure = next((r for r in runs if _EN_PLAIN & set(r.lower().split())), None)
    latin, arabic = len(re.findall('[A-Za-z]', t)), len(re.findall('[\u0621-\u064A]', t))
    if sure or (latin >= 12 and latin > arabic): return sure or excerpt(t, 50), True
    return (runs[0], False) if runs else None


def far(a, b, most):
    """مسافة التحرير بين كلمتين، أو most+1 إن زادت عليه."""
    if abs(len(a) - len(b)) > most or len(set(a) ^ set(b)) > 2 * most: return most + 1       # كل تعديل يغيّر حرفين من المجموعة على الأكثر
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return min(row[-1], most + 1)


def bare_forms(w):
    """الكلمة، ثم هي بلا سوابقها الملتصقة: الاسم نفسه بعد باء أو لام أو واو. وبالإنجليزية بلا علامة الجمع."""
    if w.isascii(): return [w, w[:-1]] if len(w) > 4 and w[-1] == 's' else [w]
    out = [w]
    while len(out) < 3 and out[-1][:1] in tuple('وفبكل') and len(out[-1]) > 4: out.append(out[-1][1:])
    return out


def misnamed(text, names):
    """(المكتوب، الصحيح، أهو الاسم كله؟) حين يُكتب اسم العلامة بحرف زائد أو ناقص أو مبدَّل، أو None.

    كلمةٌ واحدة تخالف وبقية الاسم مطابقة فهو الاسم مكتوباً خطأً. وأول الاسم وحده إن طال ستة أحرف شبهةٌ لا حكم."""
    got = [bare_forms(w) for w in words(text)]
    for name in names:
        want = words(name)
        if not want: continue
        for i in range(len(got) - len(want) + 1):
            off = [(f, w) for f, w in zip(got[i:i + len(want)], want) if w not in f]
            if len(off) != 1: continue
            forms, w = off[0]
            most = 2 if len(w) >= 6 and len(want) > 1 else 1
            if len(w) >= (4 if len(want) > 1 else 6) and min(far(x, w, most) for f in forms for x in (f, f.removeprefix('ال'))) <= most:
                return ' '.join(f[0] for f in got[i:i + len(want)]), name, True
        w = want[0]
        if len(want) > 1 and len(w) >= 6:
            for forms in got:
                kin = w.isascii() and any(f.startswith(w) or w.startswith(f) for f in forms)       # deliver وdelivery كلمة من عائلتها
                if w not in forms and not kin and min(far(f, w, 2) for f in forms) <= 2: return forms[0], name.split()[0], False
    return None


_SMALL = set('من في علي عن مع الي كل ما لا او هل يا عند كيف for the and with your how to of in on at is it my an or by'.split())


@functools.lru_cache(8192)
def _root(w):
    bare = re.sub(r'^[وف]?(?:[بك]?ال|لل)', '', w)
    w = bare if len(bare) > 1 else w
    return re.sub(r'(?:ات|ين|ون|ها|كم|ك|ه|ي|s)$', '', w) if len(w) > 4 else w


def says(keyword, text):
    """هل في النصّ ثلاثة أرباع كلمات عبارة البحث فأكثر؟ أل والسوابق واللواحق القصيرة لا تمنع المطابقة."""
    need, have = [_root(w) for w in words(keyword) if w not in _SMALL], [_root(x) for w in words(text) for x in (w, w[1:] if w[0] in 'وفبكل' and len(w) > 3 else w)]
    hit = sum(any(h == w or (min(len(h), len(w)) >= 3 and (h.startswith(w) or w.startswith(h))) for h in have) for w in need)
    return hit >= math.ceil(.75 * len(need)) if need else True


def calls(text):
    """كم فعلاً مطلوباً مختلفاً في النصّ؟ أصناف الجملة الواحدة فعل واحد: «ادخل الموقع وجرّبها»."""
    groups = []
    for part in re.split(r'[.!؟?\n]+', plain(text)):
        kinds = {k for k, rx in ACTIONS.items() if rx.search(part)}
        if kinds:
            groups, rest = [g for g in groups if not g & kinds], [g for g in groups if g & kinds]
            groups.append(kinds.union(*rest))
    return groups


def essence(text): return ' '.join(words(_TAG.sub(' ', _URL.sub(' ', txt(text)))))


def again(first, said):
    """هل يعيد أول سطر ما قيل أو كُتب على الغلاف؟ سطرٌ طويل تقع فيه كلمات العنوان ليس إعادة."""
    a, b = essence(first).split(), essence(said).split()
    return a == b or echoes(first, said) or (len(a) <= 1.5 * len(b) and echoes(said, first))


def alike(a, b):
    """1 تطابق، وما دونه كم من مقاطع أقصرهما الثلاثية في الآخر: المقصوص من نصّ منصّة أخرى يُرى كالمنسوخ."""
    x, y = a.split(), b.split()
    if x == y: return 1.0
    p, q = ({tuple(z[i:i + 3]) for i in range(len(z) - 2)} for z in (x, y))
    return min(.99, len(p & q) / min(len(p), len(q))) if p and q else 0.0


# ——— الاستوديو: ما سُلِّم وما كُتب له ———
def edition(name):
    m = re.search(r'-v(\d+)(?:\.\w+)?$', txt(name))
    return int(m[1]) if m else 0


def base_item(name):
    """`which-ad-v2` نسخة لاحقة من `which-ad`، لا مادة ثانية. يرجع (المادة، اللغة إن كُتبت)."""
    name = re.sub(r'-v\d+$', '', name)
    lang = re.search(r'-(ar|en)$', name)
    return re.sub(r'-v\d+$', '', re.sub(r'-(?:ar|en)$', '', name)), lang[1] if lang else None


# سطر في MEMORY.md يقول إن الموقع يعرض بيانات تجربة أو لا يفتح: النصّ سليم، والزائر يصل إلى ما يحرج.
SITE_ISSUE = re.compile(r'الموقع(?!\w)[^\n.]{0,90}?(?:بيانات تجربه|للتجربه|اسماء تجربه|خطا من الخادم|(?<!\d)50\d(?!\d))')
SITE_FIXED = re.compile(r'(?<!\w)[وف]?(?:ا?ت?ن[ظض]ف|ا?ت?صلح|انحل|(?:لا|بلا|بدون) بيانات)')
# شريحة كاروسيل: `IDEA-carousel-ar-03-v1`. الشرائح كلها منشور واحد.
SLIDE = re.compile(r'(.+-carousel)(?:-(ar|en))?-(\d{1,2})(?:-v\d+)?')


def split(stem):
    """اسم ملف الحزمة `ITEM-LANG` إلى جزأيه."""
    m = re.fullmatch(r'(.+)-(ar|en)', stem)
    return m.groups() if m else (stem, '')


def extras(asset):
    """ما يُرفع مع الملف أو بدله حين يوجد: شرائح الكاروسيل بترتيبها، وغلاف الفيلم، ونسخة 9:16 من تصميم البوستر."""
    return {k: asset[k] for k in ('slides', 'coverFile', 'tall') if asset.get(k)}


def drive(file_id): return f'https://drive.google.com/file/d/{file_id}/view'


def aspect(w, h):
    known = {'9:16': 9 / 16, '16:9': 16 / 9, '4:5': .8, '3:4': .75, '1:1': 1, '2:3': 2 / 3, '1.91:1': 1.91}
    if not w or not h: return ''
    return next((k for k, v in known.items() if abs(w / h - v) < .01 * v), f'{w // math.gcd(w, h)}:{h // math.gcd(w, h)}')


def measure(path):
    """نسبة أبعاد الملف المحلي مقيسةً منه، أو فراغ إن لم يكن على هذا الجهاز."""
    if not path or not path.is_file(): return ''
    try:
        if path.suffix.lower() == '.png':
            with path.open('rb') as f: head = f.read(24)
            return aspect(*struct.unpack('>II', head[16:24])) if head[:8] == b'\x89PNG\r\n\x1a\n' else ''
        out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', str(path)],
                             capture_output=True, text=True, timeout=20).stdout
        return aspect(*map(int, re.findall(r'\d+', out)[:2]))
    except (OSError, ValueError, TypeError, struct.error, subprocess.SubprocessError):
        return ''


class Studio:
    """يقرأ حالة الاستوديو من `root`. لا يكتب إلا حزمةً جديدة في `posts/` والتصديرَ في `.studio-local/publish/`."""

    def __init__(self, root=None):
        self.root = pathlib.Path(root or ROOT).resolve()
        self.state, self.local = self.root / 'studio-state', self.root / '.studio-local'
        data, why = read_json(self.root / 'skills/publish-kit/platforms.json')
        self.checked = txt(obj(data).get('checked')) or None
        self.limits = {k: v for k, v in obj(obj(data).get('platforms')).items() if isinstance(v, dict)}
        lost = [p for p in CORE if p not in self.limits]
        self.limits_error = f'skills/publish-kit/platforms.json: {why or "ينقصه " + "، ".join(lost)}' if why or lost else None
        self._ctx, self._assets, self._shelf, self._wide, self._plans, self._packs, self._twins = {}, {}, {}, {}, {}, {}, None
        self._images = [r for r in seq(read_json(self.state / 'images.json')[0]) if isinstance(r, dict)]

    # — المنصّات —
    def core(self): return [p for p, v in self.limits.items() if v.get('core', p in CORE)]

    def shapes(self, p, kind):
        """أشكال هذا النوع على المنصّة بترتيب التفضيل. الفارغة: لا حزمة له هناك. وNone: لا قرار مكتوباً."""
        by = obj(self.limits.get(p)).get('byKind')
        return strs(by.get(kind)) if isinstance(by, dict) and kind in by else None

    def fitting(self, p, kind, seconds, ratio):
        """أول شكل تسعه المدة والنسبة. الفيديو له شكل على كل منصّة فيؤخذ آخرها، والصورة التي لا تسعها المنصّة لا حزمة لها هناك."""
        row = self.shapes(p, kind) or []
        ratio = ratio or (OUR_IMAGE if kind in ('image', 'carousel') else '')
        for fmt in row:
            shape = obj(obj(self.limits[p].get('formats')).get(fmt))
            top, fits = cap(shape, 'maxSeconds'), strs(shape.get('ratio'))
            if not (seconds and top and seconds > top) and not (ratio and fits and ratio not in fits): return fmt
        return row[-1] if row and kind == 'video' else None

    def blank(self, p, fmt):
        """حقول الشكل فارغة، كما تعرّفها المنصّة في ملف الحدود. والستوري ملصق رابط وملصق تصويت لا غير، حيث يوجد ملصق."""
        if fmt == 'story': return {'format': fmt, **({'caption': '', 'link': '', 'poll': ''} if p in STICKER else {})}
        have = {**obj(self.limits[p].get('fields')), **obj(obj(obj(self.limits[p].get('formats')).get(fmt)).get('fields'))}
        return {'format': fmt, **{f: [] if f in LISTS else '' for f in FIELDS if f in have and (f != 'link' or obj(have[f]).get('clickable') is True)}}

    # — المشروع —
    def projects(self):
        return sorted(d.name for d in self.state.iterdir() if (d / 'family.json').is_file()) if self.state.is_dir() else []

    def context(self, pid):
        """هوية المشروع وقيوده. كل قيد يُشتقّ من ملفه الخاص، فلا قائمة مشاريع في الكود العام."""
        if pid in self._ctx: return self._ctx[pid]
        home = self.state / pid
        fam, why = read_json(home / 'family.json')
        fam = obj(fam)
        try: raw, lost = (home / 'MEMORY.md').read_text(encoding='utf-8'), None
        except (OSError, ValueError): raw, lost = '', 'MEMORY.md غير مقروء: لا تُعرف قيود المشروع بدونه'
        bare = plain(raw)
        brand = {k: v.strip() for k, v in obj(fam.get('brand')).items() if txt(v).strip()}
        said, banned, forbidden_part = [], [], False
        for line in raw.splitlines():
            if line.startswith('#'): forbidden_part = 'لا يقال' in plain(line)
            (banned if forbidden_part and not re.search(r'(?<!لا )يذكر', plain(line)) else said).append(line)      # «الرقم كذا يُذكر حين…» أمرٌ بقوله
        rules, broken = [], None
        data, trouble = read_json(home / 'rules.json')
        try:
            rules = [(re.compile(r['re']), re.compile(r['allow']) if r.get('allow') else None, r['why']) for r in obj(data).get('never', [])]
        except (re.error, KeyError, TypeError, AttributeError) as e:
            broken = f'rules.json لا يُقرأ: {e}'
        if trouble and trouble != 'غير موجود': broken = f'rules.json: {trouble}'
        channels = obj(read_json(home / 'channels.json')[0])
        spell, bare_word = {k: v for k, v in obj(fam.get('spell')).items() if k and txt(v)}, lambda w: _MARKS.sub('', w)
        rivals = {n for m in re.finditer(r'لا يذكر اسم (\w+(?:\s+(?:أو|ولا|و)\s*\w+)*)', bare)
                  for n in re.split(r'\s+(?:أو|ولا|و)\s*', m[1]) if not n.startswith('ال')}
        ctx = self._ctx[pid] = SimpleNamespace(
            id=pid, brand=brand, url=address(fam.get('url')), apps={address(v) for v in obj(fam.get('apps')).values() if links(v)}, cta=obj(fam.get('cta')), rules=rules, rivals=sorted(rivals),
            show={k: v for k, v in obj(fam.get('show')).items() if k and txt(v)}, spell=spell,
            spoken={bare_word(k): v for k, v in spell.items() if bare_word(k) != bare_word(v)},
            name=txt(obj(read_json(home / 'board.json')[0]).get('name')) or brand.get('ar') or pid,
            broken=[x for x in (f'family.json: {why}' if why else None, broken, lost) if x],
            arabic_only=bool(re.search(r'^\s*-\s+(?:[\d-]+:\s*)?\*\*عربي فقط\*\*', raw, re.M)),
            soon=bool(re.search(r'هذ(?:ه الخدم[ةه]|ا المنتج)[^\n.]{0,40}«?قريبا', bare)),
            care=bool(re.search(r'لا وعد (?:ب?نتيج[ةه]|علاجي|طبي)', bare)),
            absolute='لا كلمات مطلق' in bare,
            site=next((excerpt(line.replace('*', '').strip().removeprefix('-'), 120) for line in raw.splitlines() if SITE_ISSUE.search(fold(line)) and not SITE_FIXED.search(fold(line))), ''),
            handles={txt(a.get('handle')).lstrip('@').lower() for a in map(obj, seq(channels.get('accounts'))) if a.get('status') == 'verified'},
            accounts={txt(a.get('platform')).lower(): h for a in map(obj, seq(channels.get('accounts'))) if a.get('status') in ('verified', 'pending') and (h := handle(a))},
            known=numbers('\n'.join(said)), banned=numbers(' '.join(re.findall(r'«([^»]*)»', '\n'.join(banned)))))
        return ctx

    def flags(self, ctx):
        return [n for n, on in (('عربي فقط', ctx.arabic_only), ('المنتج «قريباً»', ctx.soon), ('لا ادعاء تجميلياً', ctx.care),
                                ('لا أسماء منصّات منافسة', ctx.rivals), ('لا كلمات مطلقة', ctx.absolute)) if on]

    # — المسلَّم —
    def delivered(self, pid):
        """{(المادة، اللغة): أحدث ملف مسلَّم}، بلا ما أرشفه المالك."""
        if pid not in self._assets: self._assets[pid] = self.collect(pid)
        return self._assets[pid]

    def shelved(self, pid):
        """ما نقله المالك إلى «مؤجل غير صالح» ولا نسخة حيّة له: إيصاله أو صفّه يحمل `archived`. لا يُعرض ولا يُصدَّر، وحزمته تبقى في ملفها."""
        if pid not in self._shelf: self._shelf[pid] = set(self.collect(pid, True)) - set(self.delivered(pid))
        return self._shelf[pid]

    def wide(self, pid):
        """النسخة العريضة ليوتيوب (docs/Wide.md): {(الفيلم-wide، اللغة): ملفها}. إيصالها في receipts-wide، فتبقى خارج `delivered`
        ولا تُعدّ فيلماً ثانياً في اللوحة ولا في الجدول. ويجدها هنا فحص حزمتها وحده: `planner.py` لا يحجزها بعد."""
        if pid in self._wide: return self._wide[pid]
        best = self._wide[pid] = {}
        if not self.context(pid): return best
        for f in sorted((self.state / pid / 'receipts-wide').glob('*/*.json')):
            r = obj(read_json(f)[0])
            m = re.search(r'-wide(?:-(ar|en))?(?:-v(\d+))?\.(?:mp4|mov)$', txt(r.get('name')))
            if not m or not txt(r.get('fileId')) or r.get('archived'): continue
            key, sec = (base_item(f.parent.name)[0] + '-wide', m[1] or (r['lang'] if txt(r.get('lang')) in LANGS else 'ar')), num(r.get('seconds'))
            asset = dict(name=r['name'], fileId=r['fileId'], url=drive(r['fileId']), seconds=round(sec, 1) if sec else None, kind='video', version=int(m[2] or 0),
                         at=txt(r.get('verifiedAt')), video=txt(r.get('video')) or f.parent.name, run=txt(r.get('run')))
            if key not in best or (asset['version'], asset['at']) > (best[key]['version'], best[key]['at']): best[key] = asset
        return best

    def collect(self, pid, shelf=False):
        """والإنجليزي القديم لمشروع عربي فقط لا حزمة له.

        شرائح الكاروسيل مادة واحدة في `slides` بترتيبها، وصورة الغلاف تلحق فيلمها في `coverFile`: لا تُنشر وحدها.
        والبوستر يحمل في `tall` ستوري التصميم نفسه بنسخته نفسها، لمنصّة لا تأخذ 4:5."""
        only, best, decks, covers = self.context(pid).arabic_only, {}, {}, {}

        def offer(key, asset):
            if only and key[1] != 'ar': return
            if key not in best or (asset['version'], asset['at']) > (best[key]['version'], best[key]['at']): best[key] = asset
        for f in sorted((self.state / pid / 'receipts').glob('*/*.json')):
            r = obj(read_json(f)[0])
            m = re.search(r'(?:-(ar|en))?(?:-v(\d+))?\.(?:mp4|mov)$', txt(r.get('name')))
            if not m or not txt(r.get('fileId')) or bool(r.get('archived')) != shelf: continue
            sec = num(r.get('seconds'))
            offer((base_item(f.parent.name)[0], m[1] or (r['lang'] if txt(r.get('lang')) in LANGS else 'ar')), dict(
                name=r['name'], fileId=r['fileId'], url=drive(r['fileId']), seconds=round(sec, 1) if sec else None, kind='video',
                version=int(m[2] or 0) or edition(f.parent.name), at=txt(r.get('verifiedAt')), video=txt(r.get('video')) or f.parent.name, run=txt(r.get('run'))))
        for r in self._images:
            if r.get('project') != pid or not txt(r.get('name')) or not txt(r.get('fileId')) or r.get('match') is False or bool(r.get('archived')) != shelf: continue
            stem = re.sub(r'\.\w+$', '', r['name'])
            item, lang = base_item(stem)
            item, lang = item.removeprefix(pid + '-'), lang or 'ar'       # `poster`، أو `IDEA-poster` حين تكون للصورة فكرتها
            asset = dict(name=r['name'], fileId=r['fileId'], url=drive(r['fileId']), seconds=None, kind=r['kind'] if txt(r.get('kind')) in KINDS else 'image',
                         version=edition(stem), at=txt(r.get('verifiedAt')), video='', run='', **({'products': strs(r['products'])} if r.get('products') else {}))
            newer = lambda old: old is None or (asset['version'], asset['at']) >= (old['version'], old['at'])
            if slide := SLIDE.fullmatch(stem):
                deck, n = decks.setdefault((slide[1].removeprefix(pid + '-'), slide[2] or 'ar'), {}), int(slide[3])
                if newer(deck.get(n)): deck[n] = asset
                continue
            topic = item.removesuffix('-cover')                            # `which-ad-v2-cover` غلاف الفيلم `which-ad` بنسخته الثانية
            film = next((k for k in ((topic, lang), (base_item(topic)[0], lang)) if best.get(k, {}).get('kind') == 'video'), None)
            if r.get('kind') == 'cover' and film:
                if newer(covers.get(film)): covers[film] = asset
                continue
            if best.get((item, lang), {}).get('kind') == 'video': item += '-' + (txt(r.get('kind')) or 'image')
            offer((item, lang), asset)
        public = lambda a: {k: a[k] for k in ('name', 'fileId', 'url')}
        for key, deck in decks.items():
            rows = [deck[n] for n in sorted(deck)]
            offer(key, {**rows[0], 'kind': 'carousel', 'version': max(a['version'] for a in rows), 'at': max(a['at'] for a in rows), 'slides': [public(a) for a in rows]})
        for film, asset in covers.items(): best[film]['coverFile'] = public(asset)
        for (item, lang), asset in best.items():
            twin = best.get((re.sub(r'(^|-)poster$', r'\1story', item), lang), {})
            if asset['kind'] == 'image' and twin.get('kind') == 'story' and twin['version'] == asset['version']: asset['tall'] = public(twin)
        return best

    def swaps(self, p, fmt, ratio, asset):
        """هل تُرفع هنا نسخة 9:16 بدل ملف الحزمة؟"""
        fits = strs(obj(obj(obj(self.limits.get(p)).get('formats')).get(fmt)).get('ratio'))
        return bool(asset and asset.get('tall') and ratio and ratio not in fits and '9:16' in fits)

    def files(self, p, pack, asset):
        """ما يُرفع على هذه المنصّة بترتيبه."""
        swap = self.swaps(p, obj(obj(pack.get('platforms')).get(p)).get('format'), txt(obj(pack.get('asset')).get('ratio')), asset)
        return asset.get('slides') or [asset['tall'] if swap else asset]

    def local_file(self, pid, asset):
        if asset['kind'] == 'video':
            return self.local / 'projects' / pid / 'videos' / asset['video'] / 'export' / f"{asset['run']}.mp4" if asset['run'] else None
        # الصور الأولى حُفظت محلياً بلا لغة ولا رقم نسخة، والتصميم الواحد مقاسه واحد.
        names = [asset['name'], re.sub(r'-v\d+(?=\.\w+$)', '', asset['name']), re.sub(r'-(?:ar|en)(?:-v\d+)?(?=\.\w+$)', '', asset['name'])]
        return next((f for f in (self.local / 'images' / n for n in names) if f.is_file()), None)

    def spot(self, pid, asset):
        """مكان ملصق التصويت على الستوري كما قيس من صورته. None: الملف ليس على هذا الجهاز أو لا مكتبة صور. والقياس مرة واحدة لكل نسخة."""
        path = self.local_file(pid, asset) if asset else None
        if not path: return None
        keep = self.local / 'publish/spots.json'; seen = obj(read_json(keep)[0]) if keep.is_file() else {}; key = f'{asset["name"]}:{path.stat().st_size}'
        if key not in seen:
            try: from tools.text_low import spot; seen[key] = spot(path)
            except (ImportError, OSError, ValueError): return None
            keep.parent.mkdir(parents=True, exist_ok=True); keep.write_text(json.dumps(seen, ensure_ascii=False), encoding='utf-8')
        return seen[key]

    def products(self, pid, asset):
        """المنتجات الحقيقية الظاهرة في المادة: من صور السكربت، أو من صفّ الصورة في السجلّ."""
        if not asset or not asset.get('video'): return strs(obj(asset).get('products'))
        data, _ = read_json(self.local / 'projects' / pid / 'videos' / asset['video'] / 'edit/creative.json')
        return strs(list(obj(obj(data).get('familyPics'))))

    def plan(self, pid, asset):
        """مشاهد السكربت الذي خرج منه الملف بإملاء الشاشة، أو قائمة فارغة إن لم يكن على هذا الجهاز."""
        if not asset or not asset.get('video'): return []
        key = (pid, asset['video'])
        if key not in self._plans:
            data, _ = read_json(self.local / 'projects' / pid / 'videos' / asset['video'] / 'edit/creative.json')
            ctx, read = self.context(pid), ('line', 'caption', 'title', 'chapter')
            self._plans[key] = [{**s, **{f: on_screen(s[f], ctx) for f in read if txt(s.get(f))}} for s in seq(obj(data).get('scenes')) if isinstance(s, dict)]
        return self._plans[key]

    def chapters(self, pid, asset):
        """فصول مقيسة من توقيت التوليد الذي طابقت مدّته الملف المسلَّم، أو فراغ. الطابع يُقرأ ولا يُقدَّر."""
        scenes, takes = self.plan(pid, asset), []
        if not scenes or not asset['seconds']: return []
        for f in (self.local / 'projects' / pid / 'videos' / asset['video'] / 'edit').glob('*/timings.json'):
            t = obj(read_json(f)[0])
            cues, length = [num(obj(c).get('startSec')) for c in seq(t.get('cues'))], num(t.get('duration'))
            if length and len(cues) == len(scenes) and None not in cues: takes.append((abs(length - asset['seconds']), cues))
        if not takes or min(takes)[0] > 1.5: return []
        rows = [((txt(s.get('chapter')) or txt(s.get('title'))).strip(), at) for s, at in zip(scenes, min(takes)[1])]
        out = [{'at': stamp(at), 't': title_line(t)} for t, at in rows if t != '-']
        return out if not chapter_faults(out, asset['seconds'], {}) else []

    # — الحزم —
    def packs(self, pid):
        """[(اسم الملف بلا لاحقة، الحزمة، سبب التعذّر)] بترتيب ثابت."""
        if pid not in self._packs:
            out, folder = [], self.state / pid / 'posts'
            for f in sorted(folder.glob('*.json')) if folder.is_dir() else ():
                if split(f.stem) in self.shelved(pid): continue
                data, why = read_json(f)
                out.append((f.stem, obj(data), why or (None if isinstance(data, dict) else 'ليس كائن JSON')))
            self._packs[pid] = out
        return self._packs[pid]

    def twins(self):
        """{(المنصّة، اللغة، جوهر النصّ): أصحابه} في كل المشاريع: المنسوخ يُرى ولو من مشروع شقيق."""
        if self._twins is None:
            self._twins = {}
            for pid in self.projects():
                for stem, pack, _ in self.packs(pid):
                    for p, post in obj(pack.get('platforms')).items():
                        for f in ('caption', 'description'):
                            self._twins.setdefault((p, split(stem)[1], essence(obj(post).get(f))), []).append(f'{pid}/{stem}')
        return self._twins

    def verdict(self, check):
        """ملاحظات الفحص. وعطبٌ في الفحص نفسه رفضٌ ظاهر: لا يُسقط اللوحة ولا يمرّ بصمت."""
        try: return check().run()
        except Exception as e: return [Finding(NO, 'file', f'تعطّل الفحص ({type(e).__name__}: {e}). أبلغ المدير: الخلل في publish.py أو في شكل الملف.')]

    def judged(self, pid):
        """كل حزمة وما وُجد فيها: [(الاسم، الحزمة، الأصل الأحدث، الملاحظات)]."""
        return [(stem, pack, self.delivered(pid).get(split(stem)),
                 [Finding(NO, 'file', f'لا يُقرأ: {why}.')] if why else self.verdict(lambda: Check(self, pid, stem, pack)))
                for stem, pack, why in self.packs(pid)]

    def pages(self, pid):
        """(ملف الصفحات، ملاحظاته) أو (None، [])."""
        data, why = read_json(self.state / pid / 'pages.json')
        if why == 'غير موجود': return None, []
        if why or not isinstance(data, dict): return {}, [Finding(NO, 'file', f'pages.json لا يُقرأ: {why or "ليس كائن JSON"}.')]
        return data, self.verdict(lambda: PagesCheck(self, pid, data))

    def place(self, path):
        """«instagram.caption» كما يقرؤها إنسان: «إنستغرام · الكابشن»."""
        parts = [txt(obj(self.limits.get(x)).get('name')) or LABEL.get(x, x) for x in re.sub(r'\[\d+\]', '', path).split('.')]
        return ' · '.join(dict.fromkeys(parts))

    # — اللوحة —
    def trail(self, pid):
        """{(المادة، اللغة): [{site, at, state, url}]} من مواعيد المشروع: أين أُرسلت كل مادة ومتى، وهل نزلت. ما لم يُرسَل بعد ليس هنا."""
        out = {}
        for s in map(obj, seq(obj(read_json(self.state / pid / 'calendar.json')[0]).get('slots'))):
            if s.get('state') in ('scheduled', 'published', 'failed') and txt(obj(s.get('post')).get('id')) + txt(obj(s.get('post')).get('url')):
                out.setdefault((s.get('item'), s.get('lang')), []).append(dict(site=s.get('platform'), at=s.get('at'), state=s['state'], **({'url': s['post']['url']} if txt(s['post'].get('url')) else {})))
        return {k: sorted(l, key=lambda x: txt(x['at'])) for k, l in out.items()}

    def lines(self, found, level): return [f'{self.place(f.path)}: {f.why}' for f in found if f.level == level]

    def board(self):
        projects = []
        for pid in self.projects():
            ctx, best, items, trail = self.context(pid), self.delivered(pid), [], self.trail(pid)
            for stem, pack, asset, found in self.judged(pid):
                (item, lang), mine = split(stem), obj(pack.get('asset'))
                file = asset or dict(name=txt(mine.get('name')), fileId=txt(mine.get('fileId')), seconds=num(mine.get('seconds')),
                                     url=drive(mine['fileId']) if SAFE_ID.fullmatch(txt(mine.get('fileId'))) else '')
                kind = pack['kind'] if txt(pack.get('kind')) in KINDS else (asset or {}).get('kind', 'video')
                items.append(dict(item=item, kind=kind, lang=lang or txt(pack.get('lang')),
                                  asset={**{k: file.get(k) for k in ('name', 'fileId', 'url', 'seconds')}, 'ratio': txt(mine.get('ratio')) or None, **extras(file)},
                                  message=txt(pack.get('message')), before=before(ctx, pack), cover=obj(pack.get('cover')) or None, platforms=obj(pack.get('platforms')),
                                  status=standing(pack, found), problems=self.lines(found, NO), warnings=self.lines(found, WARN), **({'posted': trail[item, lang]} if (item, lang) in trail else {})))
            have = {(x['item'], x['lang']) for x in items}
            items += [dict(item=item, kind=a['kind'], lang=lang, asset={**{k: a[k] for k in ('name', 'fileId', 'url', 'seconds')}, 'ratio': None, **extras(a)},
                           message='', cover=None, platforms={}, status='missing', problems=[], warnings=[]) for (item, lang), a in best.items() if (item, lang) not in have]
            items.sort(key=lambda x: (x['lang'], x['item']))
            items.sort(key=lambda x: best.get((x['item'], x['lang']), {}).get('at', ''), reverse=True)   # الأحدث تسليماً أولاً
            pages, found = self.pages(pid)
            if pages is not None:
                pages = {**pages, 'status': standing(pages, found), 'problems': self.lines(found, NO), 'warnings': self.lines(found, WARN)}
            tally = [x['status'] for x in items]
            projects.append(dict(id=pid, name=ctx.name, url='https://' + ctx.url if ctx.url else '', pages=pages, items=items,
                                 counts=dict(delivered=len(best), **{s: tally.count(s) for s in ('draft', 'reviewed', 'ready', 'missing')})))
        return dict(schema=1, checked=self.checked, projects=projects, platforms={k: lean(v) for k, v in self.limits.items()})

    # — التصدير —
    def out(self, *parts):
        """مسار داخل `.studio-local/publish/` حصراً. ما خرج عنه بـ.. أو برابط رمزي يُرفض."""
        base = self.local / 'publish'
        path = base.joinpath(*parts)
        if base.resolve() not in path.resolve().parents: raise SystemExit(f'مسار خارج مجلد التصدير: {path}')
        return path

    def write(self, text, *parts, encoding='utf-8'):
        path = self.out(*parts)
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(f'{path.name}.{os.getpid()}.part')
        with open(part, 'w', encoding=encoding, newline='') as f: f.write(text)
        os.replace(part, path)
        return path


def standing(pack, found):
    """الحالة الفعلية: ما فيه رفض مسوّدة، مهما كُتب في الملف."""
    said = pack.get('status')
    return said if said in ('draft', 'reviewed', 'ready') and not any(f.level == NO for f in found) else 'draft'


def lean(spec):
    """حدود المنصّة للعرض: بلا روابط المصادر وحدود الجدولة."""
    if isinstance(spec, dict): return {k: lean(v) for k, v in spec.items() if k not in ('source', 'sources', 'opened', 'seen', 'api')}
    return [lean(x) for x in spec] if isinstance(spec, list) else spec


def board_data(root=None):
    """ما تعرضه اللوحة: كل مادة مسلَّمة وحزمتها. `root` لمن حالتُه في مجلد آخر (اختبارات اللوحة)."""
    return Studio(root).board()


# ——— الفحص ———
def chapter_faults(chapters, seconds, rule):
    """مخالفات الفصول نصوصاً. شرط واحد ناقص يلغي قائمة يوتيوب كلها."""
    least, gap = int(cap(rule, 'min') or 3), cap(rule, 'minSeconds') or 10
    at, out = [seconds_at(obj(c).get('at')) for c in chapters], []
    if None in at:
        i = at.index(None)
        return [f'الفصل {i + 1} توقيته «{txt(obj(chapters[i]).get("at"))}»: اكتبه دقائق:ثواني بأرقام لاتينية مثل 01:20.']
    if any(not txt(obj(c).get('t')).strip() for c in chapters): out.append('فصل بلا عنوان.')
    if len(at) < least: out.append(f'{len(at)} فصول والحدّ الأدنى {least}: زِد الفصول أو احذف القائمة.')
    if at and at[0] != 0: out.append(f'أول فصل عند {chapters[0]["at"]}: يجب أن يبدأ من {txt(rule.get("first")) or "00:00"}.')
    for i in range(1, len(at)):
        if at[i] - at[i - 1] < gap: out.append(f'الفصل {i + 1} يبدأ بعد {at[i] - at[i - 1]} ث من سابقه والحدّ الأدنى {gap:g}: ادمجهما.')
    if at and seconds and seconds - at[-1] < gap: out.append(f'آخر فصل يترك {seconds - at[-1]:.0f} ث قبل النهاية والحدّ الأدنى {gap:g}: ادمجه بسابقه.')
    return out


class Report:
    """يجمع الملاحظات. كل رفض يقول أين (المنصّة والحقل) وكم العدد والحدّ وماذا يُصلَح."""

    def __init__(self, studio, pid, claims=()):
        self.studio, self.ctx, self.found, self.app = studio, studio.context(pid), [], False
        self.filed = plain(' '.join(txt(obj(c).get('text')) for c in claims)).translate(_DIGITS)     # ما سُجّل بدليله
        self.sourced = plain(' '.join(txt(obj(c).get('text')) for c in claims if re.search(r'https?://\S+\.\S', txt(obj(c).get('evidence'))))).translate(_DIGITS)     # وما دليله رابط يُفتح

    def no(self, path, why, text=''): self._add(NO, path, why, text)
    def warn(self, path, why, text=''): self._add(WARN, path, why, text)

    def _add(self, level, path, why, text):
        f = Finding(level, path, why, excerpt(text))
        if f not in self.found: self.found.append(f)

    def result(self): return sorted(self.found, key=lambda f: f.level != NO)

    def private(self, path, text):
        """ما لا يظهر في أي نصّ، منشوراً كان أو داخلياً: الاسم الخطأ والهاتف والبريد وقواعد المالك."""
        ctx = self.ctx
        right = brand_slip(plain(text))
        if right: self.no(path, f'اسم العلامة يُكتب «{right}».', text)
        for wrong, ok in ctx.show.items():
            if re.search(rf'(?<!\w)[وفبل]*{re.escape(wrong)}(?!\w)', txt(text)): self.no(path, f'«{wrong}» كتابةُ النطق. اكتبها «{ok}».', text)
        if _MAIL.search(txt(text)): self.no(path, 'بريد إلكتروني في النصّ: احذفه.', text)
        call = phone(text)
        if call: self.no(path, f'رقم يشبه الهاتف «{call}»: احذفه.', text)
        why = forbidden(txt(text), ctx.rules)
        if why: self.no(path, f'ممنوع بقاعدة المالك: {why}.', text)

    def wording(self, path, text, lang=''):
        """كل ما يُفحص في نصّ يراه الناس، أياً كانت خانته. `lang` فارغة حيث تجتمع اللغتان: الصفحات والعلامات."""
        ctx, bare = self.ctx, plain(text)
        if not bare.strip(): return
        self.private(path, text)
        said = next((w for w in re.findall(r'\w+', _MARKS.sub('', text)) if w in ctx.spoken), None)
        if said: self.warn(path, f'«{said}» إملاءُ الصوت، وللعين «{ctx.spoken[said]}».', text)
        wrong = None if brand_slip(bare) else misnamed(_URL.sub(' ', text), ctx.brand.values())
        if wrong: (self.no if wrong[2] else self.warn)(path, f'اسم العلامة مكتوب «{wrong[0]}» وهو «{wrong[1]}».', text)
        for u in links(text):
            if not ctx.url: self.no(path, f'رابط «{u}» ولا رابط مسجَّلاً للمشروع في family.json.', text)
            elif address(u) not in ctx.apps | {ctx.url}:
                self.no(path, f'رابط غير رابط المشروع: «{u}». الرابط الوحيد https://{ctx.url}' + (' وصفحتا التطبيق في family.json' if ctx.apps else '') + '. وإن لم يكن رابطاً فضع مسافة بعد النقطة.', text)
        for h in _HANDLE.findall(_MAIL.sub(' ', text)):
            if h.lower().rstrip('.') not in ctx.handles: self.warn(path, f'منشن @{h} لحساب لم يُؤكَّد في channels.json: قد يقود إلى غريب.', text)
        self.language(path, text, lang)
        hit = promise(text)
        if hit and hit[1] == _TOTAL and re.search(r'100|مي[ةه]|مئ[ةه]', self.filed): self.warn(path, f'رقم مطلق «{hit[0]}»: تأكّد أنه وصف مثبت لا وعد.', text)
        elif hit: self.no(path, f'{hit[1]}: «{hit[0]}». احذفها أو اكتب ما يفعله المنتج.', text)
        elif hit := promise(text, DOUBT): self.warn(path, f'{hit[1]}: «{hit[0]}». تأكّد أنه حكاية لا وصف لمنتجنا.', text)
        for kind, hit, why in claim(text): self.warn(path, f'ادعاء {kind} «{hit}»: {why}. ودليله في claims إن بقي.', text)
        self.price(path, text)
        hit = signup(text, ctx.brand.values()) if ctx.soon else None
        if hit: self.no(path, f'«{hit}» والمنتج «قريباً»: لا تسجيل ولا تجربة بعد. الفعل المطلوب «{txt(ctx.cta.get(lang or "ar")) or "تعرّف عليها"}».', text)
        elif ctx.soon and APP.search(_VOWELS.sub('', text.lower())): self.warn(path, 'دعوة إلى تحميل التطبيق والمنتج «قريباً»: تأكّد أن هذه الخدمة تعمل فيه اليوم.', text)
        if not ctx.apps and not self.app and OUR_APP.search(bare):
            self.app = True         # مرة واحدة في الملف: السبب واحد، وحلّه تسجيل الرابط
            self.warn(path, 'يذكر التطبيق ولا رابط له مسجَّلاً في family.json (apps): من يبحث عنه قد لا يجده. سجّل الرابط أو اكتفِ بالموقع.', text)
        hit = care_claim(text) if ctx.care else None
        if hit: self.no(path, f'{hit[1]} في مادة تجميل: «{hit[0]}». اكتب ما على العبوة: ما هو وكيف يُستعمل.', text)
        hit = rival(text, ctx.rivals)
        if hit: (self.no if hit[1] else self.warn)(path, f'اسم منصّة منافسة «{hit[0]}»: لا يُذكر في هذا المشروع.', text)
        loud = [w for w in re.findall(r'\b[A-Z]{4,}\b', _URL.sub(' ', text)) if w.lower() not in words(' '.join(ctx.brand.values()))]
        if loud: self.warn(path, f'كلمة بأحرف كبيرة كلها «{loud[0]}»: اكتبها بحروف عادية إلا إن كانت اختصاراً معروفاً.', text)
        hit = next((m for m in ABSOLUTE.finditer(bare) if not negated(bare, m.start(), 1)), None)
        if hit: (self.no if ctx.absolute else self.warn)(path, f'كلمة مطلقة «{hit[0]}»: قل ما يحدث فعلاً.', text)
        faces, vowels = len(_EMOJI.findall(text)), len(re.findall('[\u064E\u064F\u0650\u0652]', text))
        if _PILE.search(text) or faces > 4: self.warn(path, f'رصّ إيموجي ({faces}): أبقِ واحداً أو اثنين حيث يفيدان.', text)
        alien = re.search('[یێکەہھ]', text)
        if alien: self.warn(path, f'الحرف «{alien[0]}» من لوحة مفاتيح أخرى: يشبه حرفنا ولا يطابقه البحث ولا الوسم. أعد كتابة الكلمة.', text)
        if vowels > 2: self.warn(path, f'تشكيل زائد ({vowels} حركات): المكتوب بلا تشكيل إلا ما يمنع اللبس.', text)
        slip = lazim(text) or gender_slip(text) or next(iter(gender_slips(text)), None)
        if slip: self.warn(path, f'راجع النحو عند «{slip}».', text)

    def language(self, path, text, lang):
        if self.ctx.arabic_only:
            hit = english(text, [n for k, n in self.ctx.brand.items() if k != 'ar'])
            if hit and hit[1]: self.no(path, f'إنجليزي في مشروع عربي فقط: «{hit[0]}». اكتبه بالعربية أو احذفه.', text)
            elif hit: self.warn(path, f'حروف لاتينية «{hit[0]}» في مشروع عربي فقط: تُقبل لاسم مطبوع على المنتج، وغيره يُكتب بالعربية.', text)
            return
        t = _URL.sub(' ', _TAG.sub(' ', text))
        latin, arabic = len(re.findall('[A-Za-z]', t)), len(re.findall('[\u0621-\u064A]', t))
        if lang == 'ar' and latin >= 20 and latin > 2 * arabic: self.no(path, 'الحزمة عربية وهذا النصّ إنجليزي.', text)
        if lang == 'en' and arabic >= 12 and arabic > latin: self.no(path, 'الحزمة إنجليزية وهذا النصّ عربي.', text)

    def price(self, path, text):
        total = money(text)
        if self.ctx.soon:
            free = FREE.search(plain(text)); word = free[0].strip() if free else ''
            # الكلمة وحدها، بلا مبلغ ولا «مجاناً»، قد تصف رسالة العميل لا عرضنا: يفصل بينهما ادعاء مسجَّل بمصدره
            told = word and not total and not GRATIS.search(plain(text)) and FREE.search(self.sourced)
            if told: self.warn(path, f'كلمة «{word}» والمنتج «قريباً»: مقبولة لأن claims يسجّلها بمصدرها. تأكّد أنها لا تُقرأ عرضاً منّا.', text)
            elif total or free: self.no(path, f'سعر أو عرض «{total or word}» لمنتج «قريباً»: لا سعر له بعد.', text)
        elif total and total in self.filed: self.warn(path, f'مبلغ في النصّ «{total}»: مقبول إن لم يكن سعر منتجنا.', text)
        elif total: self.no(path, f'سعر «{total}»: لا أسعار في البوستات. وإن كان المبلغ من خارج المنتج فسجّله في claims بدليله.', text)
        elif DISCOUNT.search(plain(text).translate(_DIGITS)): self.warn(path, 'خصم برقم: لا يُكتب بلا قرار من المالك.', text)
        elif (free := GRATIS.search(plain(text))) and not GRATIS.search(self.filed): self.warn(path, f'«{free[0].strip()}» بلا ادعاء مسجَّل: اكتب في claims ما المجاني بدليله، أو احذفها.', text)

    def limit(self, path, used, rule, what, unit='حرفاً'):
        top = cap(rule)
        if top is not None and used > top: self.no(path, f'{what} {used} {unit} والحدّ {top:g}: احذف {used - top:g}.')

    def state(self, data, author=True):
        said = data.get('status')
        if self.ctx.site: self.warn('link', f'الرابط يفتح موقعاً عليه ملاحظة في MEMORY.md: «{self.ctx.site}». لا تُرفع إلى جاهزة قبل فتحه من جوال وتحديث السطر.')
        if said not in ('draft', 'reviewed', 'ready'):
            return self.no('status', f'الحالة «{said}» غير معروفة: draft أو reviewed أو ready. والنشر يسجّله المالك وحده.')
        by, reviewer = txt(data.get('by')).strip(), txt(data.get('reviewedBy')).strip()
        if said == 'draft': return
        if author and not by: self.no('status', 'اكتب by: من كتب الحزمة؟')
        if not reviewer: self.no('reviewedBy', f'الحالة «{STATUS[said]}» بلا مراجع: اكتب اسم من راجعها، أو أعدها draft.')
        elif reviewer.lower() == by.lower(): self.no('reviewedBy', f'المراجع هو الكاتب نفسه «{by}»: يراجعها عضو غيره.')


class Check(Report):
    """فحص حزمة مادة واحدة."""

    def __init__(self, studio, pid, stem, pack):
        super().__init__(studio, pid, seq(pack.get('claims')))
        self.stem, self.pack, self.kind = stem, pack, txt(pack.get('kind'))
        self.lang = pack['lang'] if txt(pack.get('lang')) in LANGS else 'ar'
        self.broad = split(stem)[0].endswith('-wide')            # نسخة يوتيوب العريضة: منصّتها يوتيوب وحده
        self.asset, self.mine = (studio.wide(pid) if self.broad else studio.delivered(pid)).get(split(stem)), obj(pack.get('asset'))
        self.seconds = num((self.asset or self.mine).get('seconds'))
        self.scenes = studio.plan(pid, self.asset)
        self.cover = txt(obj(pack.get('cover')).get('title')).strip()

    def run(self):
        for why in self.ctx.broken: self.no('file', f'{why}.')
        if self.studio.limits_error: self.no('limits', f'{self.studio.limits_error}. لا تُفحص الحدود بدونه.')
        self.identity(); self.latest(); self.state(self.pack); self.evidence(); self.front()
        posts = obj(self.pack.get('platforms'))
        if not posts: self.no('platforms', 'لا منصّة في الحزمة.')
        for p in ['youtube'] if self.broad else self.studio.core():
            fmt = self.studio.fitting(p, self.kind, self.seconds, txt(self.mine.get('ratio')))
            if fmt and p not in posts: (self.no if self.kind == 'video' else self.warn)(p, f'المنصّة ناقصة: مادة نوعها «{KINDS[self.kind]}» لها حزمة هنا بشكل {fmt}.')
        for p, post in posts.items():
            if p not in self.studio.limits:
                if not self.studio.limits_error: self.no(p, f'منصّة غير معروفة. المعروف: {"، ".join(self.studio.limits)}.')
            elif not isinstance(post, dict): self.no(p, 'يجب أن تكون كائناً فيه format والنصوص.')
            else: self.platform(p, post, self.studio.limits[p])
        self.repeats(posts)
        self.figures(posts)
        self.goods(posts)
        return self.result()

    def goods(self, posts):
        """المنتج الحقيقي: الجمل اللازمة في نصّ كل منصّة، والممنوع في كل خانة حتى الوسوم. والستوري ملصق رابط، فلا جمل لازمة فيه."""
        ids = list(dict.fromkeys(strs(self.pack.get('products')) + self.studio.products(self.ctx.id, self.asset)))
        if not ids: return
        try: rules = product_rules.load(self.studio.root)
        except (OSError, ValueError) as e: return self.no('products', f'studio-state/products/rules.json لا يُقرأ: {e}. لا تُعتمد مادة منتج بلا قواعده.')
        if not rules: return self.no('products', f'مادة تعرض {"، ".join(ids)} ولا قواعد منتجات في studio-state/products/rules.json: اكتبها من دليل المنتج أولاً.')
        texts = [('cover', [('cover', self.cover)], False)] + [
            (p, [(f'{p}.{f}', txt(post.get(f))) for f in SAID] + [(f'{p}.{f}', ' '.join(strs(post.get(f))).replace('_', ' ')) for f in ('hashtags', 'tags')], post.get('format') != 'story')
            for p, post in posts.items() if isinstance(post, dict)]
        for p, units, every in texts:
            for level, where, why, text in product_rules.faults(ids, units, rules, every):
                (self.no if level == NO else self.warn)('products' if where == 'المنتجات' else where if '.' in where or where == 'cover' else p, why, text)

    def identity(self):
        pack, m = self.pack, re.fullmatch(r'([a-z0-9][a-z0-9_-]*)-(ar|en)', self.stem)
        if not m: return self.no('file', f'اسم الملف «{self.stem}.json» لا يطابق ITEM-LANG.json.')
        if pack.get('schema') != 1: self.no('file', 'schema يجب أن يكون 1.')
        for key, want in (('project', self.ctx.id), ('item', m[1]), ('lang', m[2])):
            if pack.get(key) != want: self.no('file', f'{key} مكتوب «{pack.get(key)}» والملف يقول «{want}».')
        if self.ctx.arabic_only and m[2] == 'en': self.no('file', 'المشروع عربي فقط بقرار المالك: لا حزمة إنجليزية له. احذف الملف.')
        if self.kind not in KINDS: self.no('file', f'kind مكتوب «{pack.get("kind")}»: المقبول {"، ".join(KINDS)}.')

    def latest(self):
        if self.ctx.arabic_only and self.stem.endswith('-en'): return
        if not self.asset:
            near = difflib.get_close_matches(split(self.stem)[0], [i for i, _ in self.studio.delivered(self.ctx.id)], 3)
            return self.no('asset', 'لا إيصال تسليم لهذه المادة بهذه اللغة: سلّمها أولاً أو صحّح اسم الملف'
                           + (f'. الأقرب: {"، ".join(dict.fromkeys(near))}.' if near else '.'))
        a, mine = self.asset, self.mine
        if mine.get('name') != a['name'] or mine.get('fileId') != a['fileId']:
            self.no('asset', f'الحزمة على «{txt(mine.get("name")) or "لا ملف"}» وأحدث نسخة مسلَّمة «{a["name"]}»: '
                             f'انقل name وfileId ({a["fileId"]}) وurl وseconds وراجع النصّ عليها.')
        elif address(mine.get('url')) != address(a['url']): self.no('asset', f'الرابط لا يطابق الملف: اكتب {a["url"]}.')
        if a['seconds'] and num(mine.get('seconds')) != a['seconds']: self.warn('asset', f'المدة المكتوبة {mine.get("seconds")} ث والإيصال يقول {a["seconds"]:g}: صحّح seconds.')
        if self.kind in KINDS and self.kind != a['kind'] and not {self.kind, a['kind']} <= {'image', 'carousel'}:
            self.no('file', f'kind مكتوب «{self.kind}» والمسلَّم «{a["kind"]}».')

    def evidence(self):
        claims = seq(self.pack.get('claims'))
        for i, c in enumerate(claims):
            text, proof = txt(obj(c).get('text')).strip(), txt(obj(c).get('evidence')).strip()
            self.private(f'claims[{i}]', text)
            if not text: self.no(f'claims[{i}]', 'ادعاء بلا نصّ: اكتبه أو احذفه.')
            elif not proof: self.no(f'claims[{i}]', 'ادعاء بلا دليل: اكتب evidence من MEMORY.md أو رقم المشهد، أو احذف الادعاء من النصوص.', text)
            scene = re.search(r'المشهد\s+(\d{1,4})', proof.translate(_DIGITS))
            if scene and self.scenes and int(scene[1]) > len(self.scenes):
                self.no(f'claims[{i}]', f'الدليل «المشهد {scene[1]}» والسكربت {len(self.scenes)} مشاهد فقط.', text)
        if not claims and self.kind == 'video': self.warn('claims', 'لا ادعاء مسجَّلاً: كل ما يُقال عن المنتج يُكتب هنا بدليله.')

    def front(self):
        """ما يُكتب قبل النصوص: الرسالة وكلمات البحث والغلاف."""
        if not txt(self.pack.get('message')).strip(): self.no('message', 'فارغة: اكتب الفكرة الواحدة في جملة.')
        if not strs(self.pack.get('keywords')): self.warn('keywords', 'لا عبارة بحث: بدونها لا يُفحص ظهورها في أول السطر.')
        for path in ('message', 'audience'): self.private(path, self.pack.get(path))
        for k in strs(self.pack.get('keywords')): self.private('keywords', k)
        self.wording('cover', self.cover, self.lang)
        if self.kind != 'video': return
        n, at = len(words(self.cover)), num(obj(self.pack.get('cover')).get('scene'))
        if not n: self.warn('cover', 'بلا عنوان غلاف: من 3 إلى 5 كلمات تُقرأ في الشبكة.')
        elif not 3 <= n <= 5: self.warn('cover', f'عنوان الغلاف {n} كلمات، والمقروء في الشبكة من 3 إلى 5.', self.cover)
        if not self.scenes or at is None: return
        if at not in range(len(self.scenes)): self.warn('cover', f'المشهد {at:g} خارج السكربت: العدّ هنا من 0 إلى {len(self.scenes) - 1}.')
        elif n and essence(self.cover) != essence(self.scenes[int(at)].get('caption')):
            self.warn('cover', f'الغلاف إطار من الفيلم، وعلى شاشة المشهد {at:g} مكتوب «{title_line(self.scenes[int(at)].get("caption"))}».', self.cover)

    # — منصّة واحدة —
    def platform(self, p, post, spec):
        fmt, shapes = txt(post.get('format')), obj(spec.get('formats'))
        wanted = self.studio.shapes(p, self.kind)
        if shapes and fmt not in shapes: self.no(f'{p}.format', f'الشكل «{post.get("format")}» غير معروف هنا: المقبول {"، ".join(wanted or shapes)}.')
        elif wanted == []: self.no(p, f'لا حزمة هنا لمادة نوعها «{KINDS.get(self.kind, self.kind)}»: احذف المنصّة.')
        elif (wanted and fmt not in wanted) or (self.kind == 'video' and fmt in STILL) or (self.kind in KINDS and self.kind != 'video' and fmt in MOVING):
            self.no(f'{p}.format', f'الشكل «{fmt}» لا يناسب مادة نوعها «{KINDS[self.kind]}»' + (f': المقبول {"، ".join(wanted)}.' if wanted else '.'))
        for field, value in post.items():
            if field != 'format' and field not in FIELDS: self.warn(f'{p}.{field}', f'حقل لا تعرفه الأداة فلا يُصدَّر: «{field}».')
            elif value is not None and not isinstance(value, list if field in LISTS else str):
                self.no(f'{p}.{field}', f'نوعه خاطئ: المطلوب {"قائمة" if field in LISTS else "نصّ"}.')
        self.media(p, fmt, obj(shapes.get(fmt)))
        for field in FIELDS:
            rule = rule_of(spec, fmt, field)
            if field == 'tags': self.tags(p, strs(post.get('tags')), rule)
            text = txt(post.get(field)).strip()
            if field in LISTS or not text: continue
            self.limit(f'{p}.{field}', count(pasted(p, post, field, rule), rule.get('unit'), rule), rule,
                       LABEL[field] + ''.join(' مع ' + LABEL.get(x, x) for x in glued(rule, field, post)),
                       'وحدة (الإيموجي وحدتان)' if rule.get('unit') == 'utf16' else 'حرفاً')
            if field != 'link': self.wording(f'{p}.{field}', text, self.lang)
        link = txt(post.get('link')).strip()
        if link and address(link) not in self.ctx.apps | {self.ctx.url}: self.no(f'{p}.link', f'رابط غير رابط المشروع: «{link}». الرابط الوحيد https://{self.ctx.url}.')
        elif link and not link.startswith('https://'): self.no(f'{p}.link', f'اكتبه كاملاً: https://{self.ctx.url}.')
        self.hashtags(p, post, rule_of(spec, fmt, 'hashtags'))
        if fmt == 'story':
            label = txt(post.get('caption')).strip()
            if p not in STICKER and (label or link): self.warn(p, 'لا ملصق رابط في هذا الستوري: اتركه فارغاً.', label)
            elif len(words(label)) > 4: self.warn(f'{p}.caption', 'الستوري بلا كابشن: هنا نصّ ملصق الرابط وحده، من كلمتين إلى أربع.', label)
            elif label and not link: self.warn(f'{p}.link', 'نصّ الملصق مكتوب بلا رابط: ضع رابط المشروع في link.', label)
            if post.get('hashtags'): self.warn(f'{p}.hashtags', 'الستوري بلا وسوم.')
            self.poll(p, txt(post.get('poll')).strip())
            return
        if txt(post.get('poll')).strip(): self.warn(f'{p}.poll', 'ملصق التصويت للستوري وحده.', post['poll'])
        body = 'description' if 'description' in obj(spec.get('fields')) else 'caption'
        empty = [f for f in (('title', body) if body == 'description' else (body,)) if not txt(post.get(f)).strip()]
        if empty: self.no(f'{p}.{empty[0]}', f'لم يُكتب بعد: {"، ".join(LABEL[f] for f in empty)}.')
        self.opening(p, post, spec, fmt)
        self.chapter_list(p, post, rule_of(spec, fmt, 'chapters'), fmt)
        self.manners(p, post, spec, fmt, body)

    def poll(self, p, text):
        """«سؤال؟ خيار / خيار». وسؤال بلا خيارات ملصق أسئلة يجيبه المتابع بكلامه."""
        if not text: return
        if p not in STICKER: return self.warn(f'{p}.poll', 'لا ملصق تصويت في هذا الستوري: اتركه فارغاً.', text)
        ask, mark, rest = re.match(r'([^؟?]*)([؟?]?)(.*)', text, re.S).groups()
        picks = [x.strip() for x in rest.split('/')] if rest.strip() else []
        if not ask.strip() or not mark: self.warn(f'{p}.poll', 'اكتبه هكذا: السؤال بعلامته، ثم الخيارات بينها « / ».', text)
        elif picks and not (2 <= len(picks) <= 4 and all(picks)): self.warn(f'{p}.poll', f'الخيارات من ٢ إلى ٤ بينها « / »، وهنا {len(picks)}.', text)
        for x in picks:
            if shown(x) > 26: self.warn(f'{p}.poll', f'خيار طويل على الملصق ({shown(x)} حرفاً): اختصره إلى ٢٦.', x)
        if self.studio.spot(self.ctx.id, self.asset) == [] and not NEXT_STORY.search(txt(self.pack.get('notes'))):
            self.warn(f'{p}.poll', 'لا مساحة فاضية للملصق فوق خطّ الأزرار: اترك له مكاناً في التصميم، أو اكتب في الملاحظات أن التصويت في ستوري ثانية بعدها.', text)

    def media(self, p, fmt, shape):
        sec, top, low, good = self.seconds, cap(shape, 'maxSeconds'), cap(shape, 'minSeconds'), cap(shape, 'recommendedMaxSeconds')
        ratio, fits = txt(self.mine.get('ratio')), strs(shape.get('ratio'))
        better = self.studio.fitting(p, self.kind, sec, ratio)
        if sec and self.kind == 'video':
            if top and sec > top:
                self.no(f'{p}.format', f'الفيديو {sec:g} ث وحدّ «{txt(shape.get("name")) or fmt}» {top:g} ث: '
                        + (f'غيّر الشكل إلى {better}.' if better not in (fmt, None) else 'سلّم نسخة أقصر.'))
            elif low and sec < low: self.no(f'{p}.format', f'الفيديو {sec:g} ث وأقل مدة {low:g} ث.')
            elif good and sec > good: self.warn(f'{p}.format', f'الفيديو {sec:g} ث والموصى به حتى {good:g} ث.' + (f' {shape["note"]}' if txt(shape.get('note')) else ''))
            elif better not in (fmt, None): self.warn(f'{p}.format', f'المناسب لهذه المدة والنسبة «{better}».')
        cards, room = len(seq(obj(self.asset).get('slides'))), cap(shape, 'maxItems')
        if cards and room and cards > room: self.no(f'{p}.format', f'الكاروسيل {cards} شريحة والحدّ هنا {room:g}: احذف {cards - room:g}.')
        if ratio and fits and ratio not in fits and not self.studio.swaps(p, fmt, ratio, self.asset):
            self.warn(f'{p}.format', f'النسبة {ratio} والمناسب هنا {" أو ".join(fits)}: '
                      + ('قد تُقصّ أو تُحاط بفراغ.' if self.kind == 'video' else 'ارفع ملف التصميم نفسه بهذه النسبة.'))

    def opening(self, p, post, spec, fmt):
        """أول ما يُرى: طول السطر الأول، وعبارة البحث في أول سطرين وفي العنوان."""
        key, rule = next(iter(strs(self.pack.get('keywords'))), ''), rule_of(spec, fmt, 'title')
        title, see = txt(post.get('title')).strip(), cap(rule, 'visible')
        if p == 'youtube':
            for f in ('title', 'playlist'):
                if re.search('[<>]', txt(post.get(f))): self.no(f'{p}.{f}', f'{LABEL[f]} فيه < أو >: يوتيوب يرفضهما.', post[f])
            if re.search('[؟?]', title): self.warn(f'{p}.title', 'العنوان سؤال: ابدأ بعبارة البحث ثم الموقف ونقيضه. السؤال مكانه أول جملة منطوقة.', title)
            if title and key and not says(key, title): self.warn(f'{p}.title', f'عبارة البحث «{key}» ليست في العنوان.', title)
            elif title and key and see and not says(key, title[:int(see)]): self.warn(f'{p}.title', f'عبارة البحث «{key}» بعد أول {see:g} حرفاً من العنوان: قدّمها.', title)
        if title and see and shown(title) > see and not (p == 'youtube' and key):
            self.warn(f'{p}.title', f'العنوان {shown(title)} حرفاً والظاهر {see:g}: قدّم أهم الكلمات.', title)
        spoken = txt(self.scenes[0].get('line')) if self.scenes else ''
        heard = [x for x in (self.cover, re.split(r'(?<=[.!؟?])\s', spoken)[0]) if x.strip()]
        for field in ('caption', 'description'):
            lines, see = [x.strip() for x in txt(post.get(field)).splitlines() if x.strip()], cap(rule_of(spec, fmt, field), 'visible')
            if not lines: continue
            flat, path = p in ONE_LINE, f'{p}.{field}'       # لا أسطر هناك: الجملة الأولى هي السطر، والظاهر هو النافذة كلها
            first = re.split(r'(?<=[.!؟?])\s', lines[0])[0] if flat else lines[0]
            if see and shown(first) > see:
                self.warn(path, f'{"أول جملة" if flat else "أول سطر"} {shown(first)} حرفاً والظاهر {see:g}: اجعل الموقف كاملاً قبل «المزيد».', first)
            window = ' '.join(lines)[:int(see)] if flat and see else ' '.join(lines[:2])[:int(max(120, 2 * (see or 60)))]
            if key and not says(key, window): self.warn(path, f'عبارة البحث «{key}» ليست في {f"أول {see:g} حرف" if flat and see else "أول سطرين"}.', first)
            if any(again(first, x) for x in heard):
                self.warn(path, 'أول سطر يعيد عنوان الغلاف أو أول جملة منطوقة: الثلاثة تصل إلى القارئ معاً.', first)
            if OPENERS.match(plain(first)): self.warn(path, 'افتتاح محفوظ: ابدأ بموقف يعيشه القارئ.', first)

    def tags(self, p, tags, rule):
        if not tags: return
        self.limit(f'{p}.tags', tags_length(tags), rule, 'مجموع العلامات بفواصلها')
        each = cap(rule, 'maxEach')
        for t in tags:
            if each and len(t) > each: self.no(f'{p}.tags', f'علامة طولها {len(t)} والحدّ {each:g}: قصّرها.', t)
            if ',' in t or '،' in t: self.no(f'{p}.tags', 'فاصلة داخل علامة: اجعلها عنصرين.', t)
            self.wording(f'{p}.tags', t)
        flat = [essence(t) for t in tags]
        twice = sorted({t for t in flat if t and flat.count(t) > 1})
        if twice: self.no(f'{p}.tags', f'علامة مكرّرة: {"، ".join(twice)}.')

    def hashtags(self, p, post, rule):
        listed, path, seen = strs(post.get('hashtags')), f'{p}.hashtags', set()
        inline = [h for f in SAID for h in _TAG.findall(txt(post.get(f)))]
        for h in listed:
            if not re.fullmatch(r'#\w+', h) or not re.search(r'[^\W\d_]', h):
                self.no(path, f'وسم مكسور «{h}»: يبدأ بـ# وبلا مسافة ولا تشكيل ولا ترقيم، والشرطة السفلية بين الكلمات.')
            self.wording(path, h.lstrip('#').replace('_', ' '))
        for h in listed + inline:
            key = fold(h).lstrip('#').replace('_', '')
            if key in GENERIC or GENERIC_HEAD.match(key): self.no(path, f'وسم عام «{h}»: لا يجلب زبوناً. ضع وسماً يخصّ الموضوع أو المدينة.')
            elif key in VENUES: self.warn(path, f'اسم منصّة وسماً «{h}»: عامٌّ إلا إن كانت المنصّة موضوع الفيديو.')
            if key in seen: self.no(path, f'وسم مكرّر «{h}»' + (' (هو في القائمة وفي النصّ معاً).' if h in inline else '.'))
            elif h in inline: self.warn(path, f'وسم داخل النصّ «{h}»: مكانه قائمة الوسوم.')
            seen.add(key)
        n, top, good = len(listed + inline), cap(rule), cap(rule, 'recommended')
        if top is not None and n > top: self.no(path, f'{n} وسوم والحدّ {top:g}{" في النصّ والتعليق معاً" if inline else ""}: احذف {n - top:g}.')
        elif good is not None and n > good: self.warn(path, f'{n} وسوم والموصى به {good:g}.')

    def chapter_list(self, p, post, rule, fmt):
        rows, path = [obj(c) for c in seq(post.get('chapters'))], f'{p}.chapters'
        if len(re.findall(r'(?m)^\s*\d{1,2}:\d{2}\b', txt(post.get('description')).translate(_DIGITS))) > 1:
            self.warn(path, 'فصول مكتوبة داخل الوصف: انقلها إلى chapters فتُفحص ولا تتكرّر.')
        if not rows:
            if rule and fmt == 'video' and (self.seconds or 0) >= 60: self.warn(path, 'فيديو بلا فصول: خذها مقيسة من chapters.py.')
            return
        if fmt == 'short': self.warn(path, 'الفصول لا تظهر في Short: احذفها.')
        for why in chapter_faults(rows, self.seconds, rule): self.no(path, why)
        for c in rows: self.wording(path, txt(c.get('t')), self.lang)

    def manners(self, p, post, spec, fmt, body):
        """ما يخصّ البوست كله لا خانةً منه."""
        ctx, path, said = self.ctx, f'{p}.{body}', '\n'.join(txt(post.get(f)) for f in SAID)
        if not said.strip(): return
        whole = said + '\n' + ' '.join(strs(post.get('hashtags')))
        if rule_of(spec, fmt, 'alt') and not txt(post.get('alt')).strip(): self.warn(f'{p}.alt', 'بلا نصّ بديل: صف ما يُرى لمن لا يراه.')
        groups = calls('\n'.join(txt(post.get(f)) for f in SAID if f != 'title'))
        if len(groups) > 1: self.warn(path, f'{len(groups)} أفعال مطلوبة ({"، ".join("+".join(sorted(g)) for g in groups)}): أبقِ واحداً.')
        if FOLLOW.search(plain(said)): self.warn(path, 'طلب متابعة: لا يُكتب في كل بوست.')
        if BAIT.search(plain(said)): self.warn(path, 'طلب تفاعل مصطنع: ميتا تُنزل وصوله. اسأل سؤالاً يهمّ الزبون.')
        if ctx.soon:
            # المالك ٢٠٢٦-١٢-٢٧: «شيل قريبا». الشرط يبقى في الفعل المطلوب: لا تسجيل ولا سعر، فوق
            if SOON.search(plain(whole)): self.warn(path, 'كلمة «قريباً»: المالك طلب شيلها. لا موعد ولا توافر مفترض.')
        joined = ''.join(words(whole))
        if ctx.brand and not any(''.join(words(b)) in joined for b in ctx.brand.values()) and not links(whole) and not post.get('link'):
            self.warn(path, 'لا اسم العلامة ولا رابطها في البوست: من يقرأ لا يعرف منتج مَن.')
        clicks = rule_of(spec, fmt, 'link').get('clickable')
        if (clicks.get(fmt) if isinstance(clicks, dict) else clicks) is False:
            if p == 'instagram' and links(said): self.warn(path, 'رابط مكتوب لا يُضغط هنا: احذفه ووجّه إلى رابط البايو.')
            elif re.search(r'https?://', said): self.warn(path, 'الرابط المكتوب هنا لا يُضغط: اكتب اسم الموقع بلا https.')
        fans = cap(obj(obj(spec.get('profile')).get('links')), 'followersNeeded')
        if fans and re.search(r'بايو|\bbio\b', plain(said)): self.warn(path, f'رابط البايو هنا يحتاج {fans:g} متابع: اكتب اسم الموقع إلى أن يظهر الرابط فعلاً.')
        if p == 'instagram' and _TAG.search(txt(post.get('firstComment'))): self.warn(f'{p}.firstComment', 'وسوم في التعليق الأول: البحث يقرأ الكابشن لا التعليقات.')

    # — بين المنصّات —
    def repeats(self, posts):
        """النصّ الواحد لا يُكرّر بين منصّتين، ولا يُنسخ من حزمة إلى أخرى. وملصق الستوري وتعليقٌ من كلمتين يتشابهان بلا نسخ."""
        rows = [(p, f, essence(obj(post).get(f))) for p, post in posts.items() if obj(post).get('format') != 'story' for f in SAID]
        rows = [(p, f, t) for p, f, t in rows if len(t.split()) >= (4 if f.endswith('Comment') else 2)]
        heads, near = {}, set()
        for i, (p, f, a) in enumerate(rows):
            for q, g, b in rows[:i]:
                same = alike(a, b) if p != q else 0
                if same >= .6: near.add(p)
                if same == 1: self.no(f'{p}.{f}', f'النصّ نفسه في {self.studio.place(f"{q}.{g}")}: اكتبه من جديد لهذه المنصّة.')
                elif same >= .6: self.warn(f'{p}.{f}', f'يطابق {self.studio.place(f"{q}.{g}")} بنسبة {same:.0%}: غيّر المدخل لا كلمتين.')
            others = [x for x in self.studio.twins().get((p, split(self.stem)[1], a), ()) if x != f'{self.ctx.id}/{self.stem}']
            if f in ('caption', 'description') and others: self.warn(f'{p}.{f}', f'النصّ نفسه في حزمة {others[0]}: لكل مادة نصّها.')
        for p, post in posts.items():
            first = essence(next((x for f in ('caption', 'description') for x in txt(obj(post).get(f)).splitlines() if x.strip()), ''))
            if first and obj(post).get('format') != 'story' and heads.setdefault(first, p) != p and p not in near:
                self.warn(p, f'أول سطر هو نفسه في {self.studio.place(heads[first])}: لكل منصّة مدخلها.')

    def figures(self, posts):
        """رقم في البوست لا أصل له في الادعاءات ولا السكربت ولا الذاكرة: يُراجَع قبل أن يُقال."""
        ctx, base, risky = self.ctx, None, {b.rstrip('%') for b in self.ctx.banned if '%' in b or '.' in b}
        for p, post in posts.items():
            for f in SAID + ('alt',):
                for n in sorted(numbers(obj(post).get(f))):
                    if n in ctx.banned or n.rstrip('%') in risky:
                        self.warn(f'{p}.{f}', f'الرقم {n} وارد في «ما لا يُقال» في MEMORY.md.', obj(post).get(f))
                        continue
                    if '%' not in n and '/' not in n and float(n) < 10: continue
                    if base is None:
                        said = [txt(obj(c).get(k)) for c in seq(self.pack.get('claims')) for k in ('text', 'evidence')]
                        said += [txt(s.get(k)) for s in self.scenes for k in ('line', 'caption', 'title')]
                        base = {x.rstrip('%') for t in said for x in numbers(t) | spoken_numbers(t)} | {x.rstrip('%') for x in ctx.known}
                    if n.rstrip('%') not in base: self.warn(f'{p}.{f}', f'الرقم {n} بلا أصل في claims ولا السكربت ولا MEMORY.md.', obj(post).get(f))


class PagesCheck(Report):
    """فحص `pages.json`: حدود خانات الصفحة، والمواد المذكورة فيها مسلَّمة."""
    TEXT = ('name', 'bio', 'about', 'intro', 'banner')
    EAGER = {'SIGN_UP', 'SHOP_NOW', 'BOOK_NOW', 'OPEN_APP'}          # أزرار تعد بمنتج متاح

    def __init__(self, studio, pid, data):
        super().__init__(studio, pid)
        self.data = data
        self.items = {i for i, _ in studio.delivered(pid)}

    def run(self):
        d, rows = self.data, obj(self.data.get('platforms'))
        for why in self.ctx.broken: self.no('file', f'{why}.')
        if self.studio.limits_error: self.no('limits', f'{self.studio.limits_error}. لا تُفحص الحدود بدونه.')
        if d.get('schema') != 1: self.no('file', 'pages.json: schema يجب أن يكون 1.')
        if d.get('project') != self.ctx.id: self.no('file', f'pages.json: project مكتوب «{d.get("project")}» والمجلد «{self.ctx.id}».')
        self.state(d, author=False)
        self.private('strategy', d.get('strategy'))
        if not rows: self.no('platforms', 'لا صفحة في الملف.')
        for p in self.studio.core():
            if rows and p not in rows: self.warn(p, 'لا ترتيب لصفحة هذه المنصّة بعد.')
        for p, page in rows.items():
            if p not in self.studio.limits: self.warn(p, 'منصّة لا حدود لها في platforms.json.')
            if isinstance(page, dict): self.page(p, page, obj(obj(self.studio.limits.get(p)).get('profile')))
            else: self.no(p, 'يجب أن تكون كائناً.')
        return self.result()

    def page(self, p, page, spec):
        for f in self.TEXT:
            text = txt(page.get(f)).strip()
            self.fits(f'{p}.{f}', text, obj(spec.get(f)), LABEL[f])
            self.wording(f'{p}.{f}', text)
        extra = set(words(page.get('name'))) - set(words(' '.join(self.ctx.brand.values())))
        if p == 'facebook' and extra: self.warn(f'{p}.name', f'اسم صفحة فيسبوك هو العلامة وحدها، وفيه زيادة: {"، ".join(sorted(extra))}.')
        self.private(f'{p}.category', page.get('category'))
        link = txt(page.get('link')).strip()
        if link and address(link) != self.ctx.url: self.no(f'{p}.link', f'رابط غير رابط المشروع: «{link}». الرابط الوحيد https://{self.ctx.url}.')
        rule = obj(spec.get('handle'))
        ideas, mine = strs(page.get('handleIdeas')), self.ctx.accounts.get(p, '')
        if mine and mine.lower() not in {h.lstrip('@').lower() for h in ideas}:
            self.warn(f'{p}.handleIdeas', f'في channels.json حساب قائم هنا: «{mine}». اكتبه أول اقتراح ورتّبه بدل فتح غيره، أو خذ قرار المالك بحساب مستقل.')
        for h in ideas:
            name, low, top = h.lstrip('@'), cap(rule, 'min') or 1, cap(rule) or 10**6
            if not low <= len(name) <= top: self.no(f'{p}.handleIdeas', f'«{h}» طوله {len(name)} والمقبول ' + (f'من {low:g} إلى {top:g}.' if cap(rule) else f'{low:g} فأكثر.'))
            if not re.fullmatch(r'[A-Za-z0-9._-]+', name): self.no(f'{p}.handleIdeas', f'«{h}» فيه محرف لا يُقبل: حروف لاتينية وأرقام.')
            elif not name.isalnum() and name.lower() != mine.lower(): self.warn(f'{p}.handleIdeas', f'«{h}»: ليصلح المعرّف نفسه لكل المنصّات اكتبه بحروف وأرقام فقط.')
        button, options = txt(page.get('button')).strip(), strs(obj(spec.get('buttons')).get('options'))
        if button and options and button not in options: self.warn(f'{p}.button', f'زر غير معروف «{button}»: المقبول {"، ".join(options)}.')
        if self.ctx.soon and button in self.EAGER: self.no(f'{p}.button', f'الزر «{button}» والمنتج «قريباً»: استعمل LEARN_MORE.')
        for row in seq(page.get('highlights')):
            title = txt(obj(row).get('title')) or txt(row)
            self.fits(f'{p}.highlights', title, obj(spec.get('highlightTitle')), f'عنوان الهايلايت «{title}»')
            for t in (title, txt(obj(row).get('what'))): self.wording(f'{p}.highlights', t)
        pinned, top = seq(page.get('pinned')), cap(obj(spec.get('pinned')))
        if top is not None and len(pinned) > top: self.no(f'{p}.pinned', f'{len(pinned)} منشورات مثبّتة والحدّ {top:g}: احذف {len(pinned) - top:g}.')
        grid = [txt(obj(x).get('item')) or txt(x) for x in seq(page.get('grid'))]
        for x in pinned: self.exists(f'{p}.pinned', txt(obj(x).get('item')) or txt(x), self.no)
        for x in grid: self.exists(f'{p}.grid', x, self.no)
        for f, x in [('pinned', txt(obj(x).get('why'))) for x in pinned] + [('grid', x) for x in grid]: self.private(f'{p}.{f}', x)
        twice = sorted({x for x in grid if x and grid.count(x) > 1})
        if twice: self.no(f'{p}.grid', f'مادة مكرّرة في الشبكة: {"، ".join(twice)}.')
        for row in map(obj, seq(page.get('playlists'))):
            title, about = txt(row.get('title')).strip(), txt(row.get('description')).strip()
            if not title: self.no(f'{p}.playlists', 'قائمة بلا عنوان.')
            self.fits(f'{p}.playlists', title, obj(spec.get('playlistTitle')), f'عنوان القائمة «{excerpt(title, 30)}»')
            self.fits(f'{p}.playlists', about, obj(spec.get('playlistDescription')), f'وصف القائمة «{excerpt(title, 30)}»')
            for t in (title, about): self.wording(f'{p}.playlists', t)
            for x in strs(row.get('items')): self.exists(f'{p}.playlists', x, self.warn)
        keys = strs(page.get('keywords'))
        self.limit(f'{p}.keywords', tags_length(keys), obj(spec.get('keywords')), 'مجموع كلمات القناة بفواصلها')
        for k in keys: self.wording(f'{p}.keywords', k)
        self.exists(f'{p}.trailer', txt(page.get('trailer')), self.no)

    def fits(self, path, text, rule, what):
        used, see = count(text, rule.get('unit'), rule), cap(rule, 'visible') or cap(rule, 'recommended')
        self.limit(path, used, rule, what)
        if see and shown(text) > see and used <= (cap(rule) or used): self.warn(path, f'{what} {shown(text)} حرفاً والظاهر {see:g}.')

    def exists(self, path, item, tell_):
        """معرّف مادة بلا إيصال وعدٌ بما لم يُسلَّم. والوصف بالعربية (منشور ترحيب) ليس معرّفاً فيمرّ."""
        item = item.strip()
        if SLUG.fullmatch(item) and item not in self.items and base_item(item)[0] not in self.items:
            near = difflib.get_close_matches(base_item(item)[0], sorted(self.items), 1)
            tell_(path, f'المادة «{item}» بلا إيصال تسليم' + (f'. الأقرب: {near[0]}.' if near else ': ضع مادة مسلَّمة.'))


# ——— الأوامر ———
def tell(where, found):
    for f in found: print(f'[{f.level}] {where} · {f.path}\n    {f.why}' + (f'\n    «{f.text}»' if f.text else ''))
    return sum(f.level == NO for f in found), sum(f.level == WARN for f in found)


def pick(rows, item, lang):
    """الحزم المطلوبة بالاسم: `which-ad` أو `which-ad-en` أو `which-ad-v2`. وبلا اسم كلها."""
    name, said = base_item(item) if item else (None, None)
    return [r for r in rows if (not name or split(r[0])[0] == name) and (said or lang) in (None, split(r[0])[1])]


def cmd_check(studio, pid, item, lang):
    ctx, rows = studio.context(pid), pick(studio.judged(pid), item, lang)
    print(' · '.join([ctx.name, pid] + studio.flags(ctx)))
    pages, found = studio.pages(pid) if not item else (None, [])
    if not rows and pages is None:
        print(f'لا حزمة لـ«{item}»: أنشئها بـ python3 publish.py {pid} new {item}' if item else 'لا حزم ولا ملف صفحات بعد. لم يُفحص شيء.')
        return 1 if item else 0
    totals = [tell(f'{pid}/{stem}', f) for stem, _, _, f in rows] + ([tell(f'{pid}/pages', found)] if pages is not None else [])
    no, warn = map(sum, zip(*totals))
    print(f'فُحصت {len(rows)} حزمة' + (' وملف الصفحات' if pages is not None else '') + f'\nالنتيجة: {no} رفض · {warn} إنذار')
    return 1 if no else 0


def cmd_status(studio, pid=None):
    total = dict.fromkeys(STATUS, 0)
    for p in [pid] if pid else studio.projects():
        ctx, best = studio.context(p), studio.delivered(p)
        rows = {stem: (pack, found) for stem, pack, _, found in studio.judged(p)}
        print('\n' + ' · '.join([ctx.name, p] + studio.flags(ctx)))
        for key in sorted(best, key=lambda k: (best[k]['kind'] != 'video', k)):
            a, stem = best[key], '-'.join(key)
            pack, found = rows.pop(stem, (None, []))
            state = 'missing' if pack is None else standing(pack, found)
            total[state] += 1
            marks = [f'{n} {level}' for level in (NO, WARN) if (n := sum(f.level == level for f in found))]
            print('  ' + ' · '.join([STATUS[state], stem, KINDS[a['kind']] + (f" {a['seconds']:g} ث" if a['seconds'] else '') + (f" من {len(a['slides'])} " + ('شرائح' if len(a['slides']) <= 10 else 'شريحة') if a.get('slides') else ''), a['name']]
                                    + ['معه غلاف'] * bool(a.get('coverFile')) + marks))
        for stem, (_, found) in rows.items():
            total['draft'] += 1
            print(f'  {STATUS["draft"]} · {stem} · بلا إيصال تسليم · {sum(f.level == NO for f in found)} رفض')
        if away := len(studio.shelved(p)): print(f'  مؤجل غير صالح: {away} مادة، بقرار المالك')
        pages, found = studio.pages(p)
        if pages is not None: print(f'  الصفحات: {STATUS[standing(pages, found)]}' + ''.join(f' · {n} {lv}' for lv in (NO, WARN) if (n := sum(f.level == lv for f in found))))
    print('\n' + ' · '.join(f'{STATUS[s]} {n}' for s, n in total.items()))
    return 0


# ما يكتبه السكربت في خانتي الادعاء والدليل حين لا ادعاء: سؤال وموقف ودعوة ورأي.
NOT_A_CLAIM = re.compile(r'(?:لا\s+(?:يحتاج|مصدر|ينطبق|ادعاء)|رأي|موقف|سؤال|دعوة|no source|not needed|opinion|a practical invitation)(?![\u0621-\u064Aa-z])', re.I)


def cover_of(scenes):
    """أول عنوان على الشاشة من ٣ إلى ٥ كلمات وليس سؤالاً، وإلا فالأول. الكاتب يبدّله إن وجد أقوى."""
    titles = [title_line(txt(s.get('caption')) or txt(s.get('title'))) for s in scenes] or ['']
    at = next((i for i, t in enumerate(titles) if 3 <= len(words(t)) <= 5 and t[-1:] not in '؟?'), 0)
    return {'title': titles[at], 'scene': at}


def cmd_new(studio, pid, item, lang):
    ctx, (name, said) = studio.context(pid), base_item(item)
    lang = said or lang or 'ar'
    if lang == 'en' and ctx.arabic_only:
        print('المشروع عربي فقط بقرار المالك: لا حزمة إنجليزية له.')
        return 1
    best = studio.delivered(pid)
    asset = best.get((name, lang))
    if not asset:
        other, near = [l for i, l in best if i == name], difflib.get_close_matches(name, sorted({i for i, _ in best}), 5, .4)
        print(f'لا إيصال تسليم لـ«{name}» ({LANGS[lang]}) في {pid}.' + (f' المسلَّم منها: {"، ".join(LANGS[l] for l in other)}.' if other else ''))
        if near and not other: print('الأقرب:', '، '.join(near))
        return 1
    if studio.limits_error:
        print(f'{studio.limits_error}. لا هيكل بلا أشكال المنصّات وحقولها.')
        return 1
    kind, scenes, ratio = asset['kind'], studio.plan(pid, asset), measure(studio.local_file(pid, asset))
    posts = {p: studio.blank(p, fmt) for p in studio.core() if (fmt := studio.fitting(p, kind, asset['seconds'], ratio))}
    if not posts:
        print(f'لا شكل مكتوباً لمادة نوعها «{KINDS[kind]}» على أي منصّة: راجع byKind في platforms.json.')
        return 1
    chaptered = [p for p, post in posts.items() if 'chapters' in post and post['format'] == 'video']
    for p in chaptered: posts[p]['chapters'] = studio.chapters(pid, asset)
    proofs = [(i, txt(s.get('claim')).strip(), txt(s.get('evidence')).strip()) for i, s in enumerate(scenes, 1)]
    pack = {'schema': 1, 'project': pid, 'item': name, 'kind': kind, 'lang': lang,
            'asset': {'name': asset['name'], 'fileId': asset['fileId'], 'url': asset['url'], 'seconds': asset['seconds'], 'ratio': ratio},
            'message': '', 'audience': '', 'keywords': [], 'cover': cover_of(scenes), 'platforms': posts,
            'claims': [{'text': c, 'evidence': f'المشهد {i}: {e}'} for i, c, e in proofs if c and e and not NOT_A_CLAIM.match(c) and not NOT_A_CLAIM.match(e)],
            **({'products': goods} if (goods := studio.products(pid, asset)) else {}),
            'status': 'draft', 'by': 'studio-publish', 'reviewedBy': '', 'updatedAt': dt.datetime.now(TZ).date().isoformat()}
    path = studio.state / pid / 'posts' / f'{name}-{lang}.json'
    path.parent.mkdir(exist_ok=True)
    try:
        with open(path, 'x', encoding='utf-8') as f: f.write(json.dumps(pack, ensure_ascii=False, indent=1) + '\n')
    except FileExistsError:
        print(f'الحزمة موجودة ولن تُستبدل: {path}')
        return 1
    print(f'أُنشئت: {path}\nالنصوص فارغة عمداً: تُكتب ثم تُفحص بـ python3 publish.py {pid} check {name}')
    print(' · '.join([f'الاسم «{ctx.brand.get(lang) or ctx.name}»', f'الرابط الوحيد https://{ctx.url}', f'الفعل المعتمد «{txt(ctx.cta.get(lang))}»'] + studio.flags(ctx)))
    for p, post in posts.items():
        spec = studio.limits[p]
        rules = [(LABEL[f], rule_of(spec, post['format'], f)) for f in post if f != 'format']
        print(f'  {txt(spec.get("name")) or p} ({post["format"]}): ' + ' · '.join(
            f'{f} {cap(r):g}' + (f' والظاهر {cap(r, "visible"):g}' if cap(r, 'visible') else '') for f, r in rules if cap(r)))
    if goods:
        rules = product_rules.load(studio.root).get('products', {})
        need = [f'{k}: ' + ' · '.join(r['say'] for r in obj(rules.get(k)).get('must', [])) for k in dict.fromkeys(product_rules.product(g, {'products': rules}) for g in goods) if obj(rules.get(k)).get('must')]
        print(f'  المنتجات في المادة: {"، ".join(goods)}.' + (' وتُذكر في كل منصّة: ' + ' | '.join(need) if need else ''))
    if not ratio: print('  النسبة لم تُقس (الملف ليس على هذا الجهاز): اكتبها في asset.ratio.')
    if any(not posts[p]['chapters'] for p in chaptered): print('  الفصول لم تُستخرج: شغّل chapters.py ثم انقل توقيتاتها المقيسة.')
    if scenes: print('المشاهد، وعدّها في الأدلة من 1 وفي cover.scene من 0:')
    for i, s in enumerate(scenes, 1): print(f'  {i}. {txt(s.get("line"))}  [{txt(s.get("caption"))}]')
    return 0


def place(at):
    """مكان الملصق بكلام الناشر."""
    return f'{"يسار" if at[0] < 20 else "يمين" if at[0] > 34 else "وسط"} الشاشة، ويبدأ عند {at[1]}٪ من ارتفاعها من فوق'


def before(ctx, pack):
    """ما يُنتبه له قبل النشر: المنتج الذي لم يُطلق، ثم ملاحظة الحزمة نفسها."""
    return ' '.join(filter(None, ('المنتج «قريباً»: يُنشر مع إطلاقه لا قبله.' if ctx.soon else '', txt(pack.get('notes')).strip())))


def sheet(studio, ctx, pack, asset, p):
    """ورقة منصّة واحدة: ما يُلصق أولاً ثم ما بعده، وآخرها خطوات الناشر."""
    spec, post, files = obj(studio.limits.get(p)), pack['platforms'][p], studio.files(p, pack, asset)
    shape = txt(obj(obj(spec.get('formats')).get(post.get('format'))).get('name')) or txt(post.get('format'))
    note = {'ready': 'جاهزة. راجعها ' + txt(pack.get('reviewedBy')), 'reviewed': f'راجعها {txt(pack.get("reviewedBy"))} ولم تُعتمد جاهزة بعد'}
    out = [f'{ctx.name} · {pack["item"]} · {LANGS[pack["lang"]]} · {txt(spec.get("name")) or p} ({shape})',
           f'الحالة: {note.get(pack["status"], "مسوّدة لم يراجعها عضو آخر. لا تُنشر")}.', *([f'قبل النشر: {before(ctx, pack)}'] if before(ctx, pack) else []),
           *([f'الشرائح {len(files)}، ترفعها بهذا الترتيب:'] + [f'{i}. {x["name"]}  {x["url"]}' for i, x in enumerate(files, 1)] if asset.get('slides') else
             [f'الملف: {files[0]["name"]}' + (f' · {asset["seconds"]:g} ث' if asset['seconds'] else '') + (' · نسخة 9:16 من التصميم نفسه' if files[0] is asset.get('tall') else ''), files[0]['url']])]
    if asset.get('coverFile'): out.append(f'صورة الغلاف جاهزة: {asset["coverFile"]["name"]}  {asset["coverFile"]["url"]}')
    cover = obj(pack.get('cover'))
    scene = cover.get('scene') if pack['kind'] == 'video' else None
    if txt(cover.get('title')): out.append(f'الغلاف: «{cover["title"].strip("«»")}»' + (f' من المشهد {scene + 1}' if type(scene) is int and scene >= 0 else ''))
    boxes = sections(p, pack, studio.limits)
    for s in boxes: out += ['', f'━━━ {s["label"]} · {s["count"]}' + (f' من {s["max"]:g}' if s['max'] else '') + ' ━━━', s['text']]
    if not boxes: out += ['', 'لا نصّ يُلصق هنا: ارفع الملف كما هو.']
    if txt(post.get('poll')).strip() and studio.spot(ctx.id, asset): out += ['', 'مكان ملصق التصويت: ' + place(studio.spot(ctx.id, asset)) + '.']
    steps = strs(spec.get('ownerSteps'))
    if steps: out += ['', '━━━ بيد الناشر داخل التطبيق ━━━'] + [f'{i}. {x}' for i, x in enumerate(steps, 1)]
    return '\n'.join(out) + '\n'


def page_sheet(ctx, p, page, spec):
    """ورقة ترتيب صفحة واحدة."""
    out, profile = [f'{ctx.name} · صفحة {txt(spec.get("name")) or p}'], obj(spec.get('profile'))
    for f, v in page.items():
        if not v: continue
        top = cap(obj(profile.get(f))) if isinstance(v, str) else None
        out += ['', f'━━━ {LABEL.get(f, f)}' + (f' · {len(v)} من {top:g}' if top else '') + ' ━━━']
        for x in v if isinstance(v, list) else [v]:
            line = ' · '.join('، '.join(map(str, y)) if isinstance(y, list) else str(y) for y in x.values() if y) if isinstance(x, dict) else str(x)
            out.append(('• ' if isinstance(v, list) else '') + line)
    return '\n'.join(out) + '\n'


COLUMNS = ('project', 'item', 'lang', 'kind', 'status', 'platform', 'format', 'title', 'text', 'hashtags', 'tags', 'playlist', 'link',
           'first_comment', 'alt', 'cover_title', 'media_name', 'media_url', 'seconds')


def csv_rows(studio, pid, pack, asset):
    for p, post in pack['platforms'].items():
        got = {s['field']: s['text'] for s in sections(p, pack, studio.limits)}
        yield dict(zip(COLUMNS, (pid, pack['item'], pack['lang'], pack['kind'], pack['status'], p, txt(post.get('format')), got.get('title', ''),
                                 got.get('caption') or got.get('description', ''), ' '.join(strs(post.get('hashtags'))), got.get('tags', ''),
                                 got.get('playlist', ''), got.get('link', ''), got.get('firstComment') or got.get('pinnedComment', ''), got.get('alt', ''),
                                 txt(obj(pack.get('cover')).get('title')), *(', '.join(x[k] for x in studio.files(p, pack, asset)) for k in ('name', 'url')), asset['seconds'] or '')))


def cmd_export(studio, pid, item, lang):
    """يصدّر ما خلا من الرفض. وما رُفض أو حُذفت حزمته تُزال أوراقه القديمة كي لا يُنسخ منها نصّ مسحوب."""
    def sweep(folder, keep=()):
        for p in studio.limits:
            if p not in keep: studio.out(pid, folder, f'{p}.txt').unlink(missing_ok=True)
    ctx, rows = studio.context(pid), studio.judged(pid)
    wanted, home = {r[0] for r in pick(rows, item, lang)}, studio.out(pid)
    if item and not wanted:
        print(f'لا حزمة لـ«{item}»: أنشئها بـ python3 publish.py {pid} new {item}')
        return 1
    table, refused, done = [], [], 0
    for stem, pack, asset, found in rows:
        bad = [f for f in found if f.level == NO]
        if not bad: table += csv_rows(studio, pid, pack, asset)
        if stem not in wanted: continue
        sweep(stem, () if bad else pack['platforms'])
        if bad:
            refused.append(stem)
            tell(f'{pid}/{stem}', bad)
            continue
        for p in pack['platforms']: studio.write(sheet(studio, ctx, pack, asset, p), pid, stem, f'{p}.txt')
        done += 1
    pages, found = studio.pages(pid) if not item else (None, [])
    if pages is not None:
        bad = [f for f in found if f.level == NO]
        if bad:
            refused.append('pages')
            tell(f'{pid}/pages', bad)
        sweep('pages', () if bad else obj(pages.get('platforms')))
        for p, page in obj(pages.get('platforms')).items() if not bad else ():
            if p in studio.limits: studio.write(page_sheet(ctx, p, page, studio.limits[p]), pid, 'pages', f'{p}.txt')
    if not item and home.is_dir():
        for old in home.iterdir():
            if old.is_dir() and old.name not in {r[0] for r in rows} | ({'pages'} if pages is not None else set()): sweep(old.name)
    if not rows and pages is None:
        print('لا حزم ولا ملف صفحات بعد. لم يُصدَّر شيء.')
        return 0
    if rows:
        text = io.StringIO(newline='')
        w = csv.DictWriter(text, COLUMNS)
        w.writeheader()
        w.writerows(sorted(table, key=lambda r: (('ready', 'reviewed', 'draft').index(r['status']), r['item'], r['lang'])))
        path = studio.write(text.getvalue(), pid, f'{pid}.csv', encoding='utf-8-sig')
        print(f'{path}: {len(table)} صفاً' + ('' if all(r['status'] == 'ready' for r in table) else '، وفيها ما لم يُعتمد جاهزاً: صفِّ بعمود status'))
    print(f'صُدّرت {done} حزمة' + (' وورق الصفحات' if pages is not None and 'pages' not in refused else '') + f' إلى {home}'
          + (f' · رُفض {len(refused)}: {"، ".join(refused)}' if refused else ''))
    return 1 if refused else 0


def main(argv=None):
    a, lang = list(sys.argv[1:] if argv is None else argv), None
    if a[:1] in (['calendar'], ['report'], ['sent'], ['lifecycle'], ['roi']) or len(a) > 1 and a[1] in PLANNING:
        import planner
        return planner.main(a, Studio())
    if '--lang' in a:
        i = a.index('--lang')
        lang = a[i + 1] if i + 1 < len(a) else ''
        if lang not in LANGS:
            print('--lang يقبل ar أو en.')
            return 2
        del a[i:i + 2]
    studio, commands = Studio(), {'new': cmd_new, 'check': cmd_check, 'export': cmd_export}
    if a == ['data'] and not lang:
        print(json.dumps(studio.board(), ensure_ascii=False))
        return 0
    status = a[:1] == ['status'] and len(a) <= 2 and not lang
    if not status and not (len(a) in (2, 3) and a[1] in commands and (len(a) == 3 or a[1] != 'new')):
        print(__doc__)
        return 0 if a in (['-h'], ['--help']) else 2
    pid, item = (a[1] if len(a) > 1 else None, None) if status else (a[0], a[2] if len(a) > 2 else None)
    if pid is not None and pid not in studio.projects():
        near = difflib.get_close_matches(pid, studio.projects(), 3, .5)
        print(f'لا مشروع بهذا المعرّف: {pid}' + (f'. الأقرب: {"، ".join(near)}' if near else ''))
        return 2
    if item is not None and not SLUG.fullmatch(item):
        print(f'معرّف مادة غير صالح: {item}. حروف لاتينية صغيرة وأرقام وشرطة.')
        return 2
    return cmd_status(studio, pid) if status else commands[a[1]](studio, pid, item, lang)


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try:
        code = main()
        sys.stdout.flush()
    except BrokenPipeError:                                     # أغلق «| head» الأنبوب: ليس عطلاً
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
        code = 141
    sys.exit(code)
