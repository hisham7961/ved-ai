#!/usr/bin/env python3
"""أداة التشابه: هل عملنا هذا من قبل؟ وأين؟ وكم مرّة؟

    python3 alike.py used قطة "cat" …          كل فيلم ومشهد فيه هذا البطل أو الغرض أو النكتة، بعدده وآخر تاريخه
    python3 alike.py film PROJECT VIDEO        أقرب الأفلام إليه، وماذا يشتركان فيه بالضبط
    python3 alike.py idea FILE.json|"المشروع: الفكرة" …  الفحص نفسه لفكرة لم تصر فيلماً بعد، أو لعدّة ملفات معاً، وأيّها يلتقي بأختها
    python3 alike.py tired [--last 40]         ما تعب عندنا من أبطال وأغراض ونكات وافتتاحيات وصيغ عناوين
    python3 alike.py drawings [--draw]         رسمتان باسمين مختلفين وشكل واحد، عند علامتين مختلفتين

تقرأ السكربتات والرسمات والصور وبنك الأفكار، ولا تكتب إلا بصمات الرسمات في `.studio-local/alike/`.
العدّ على **الأعمال** لا على الملفات: النسخة الإنجليزية ترجمة، و`-v2` إعادة، ومنصّتا المتاجر تتشاركان
السكربت بقرار المالك؛ فالثلاثة عمل واحد ولا تُحسب تكراراً. والأداة تعدّ وتدلّ ولا تمنع: القرار للكاتب.
قاموس المرادفات هنا عام، ويزيده ملف خاص اختياري: `studio-state/studio-overview/alike.json` (docs/Alike.md).
"""
import argparse, collections, datetime, functools, hashlib, itertools, json, math, os, pathlib, re, shutil, subprocess, sys, tempfile
from types import SimpleNamespace as Box

ROOT = pathlib.Path(__file__).resolve().parent
SKIP = {'studio-demo', 'studio-test', 'studio-overview', 'voice-check'}
TWINS = [{'lynomia-stores', 'storesyria'}]      # منصّتان بسكربت واحد: قرار المالك
SHARED = .6                                     # نصيب الرسمات المشتركة الذي يجعل فيلمي التوأمين عملاً واحداً
FIXED = {'kit', 'skin', 'index', 'still', 'stores'}   # وحدات أدوات، لا مشاهد فيها

# ───────────────────────── العربية: كلمة داخل كلمة ─────────────────────────
MARKS = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]')
SAME = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي', 'ة': 'ه', 'گ': 'ك', 'ڤ': 'ف', 'پ': 'ب', '’': "'"})
TOKEN = re.compile("[ء-يچ]+|[a-z]+(?:'[a-z]+)?|[0-9٠-٩]+")
# ما يلتصق بأول الكلمة: و ف، ثم «الـ» وأخواتها، أو «للـ»، أو حرف جرّ وحده
PRE = [a + b for a in ('', 'و', 'ف') for b in ('', 'ب', 'ل', 'ك', 'لل', *(c + h + 'ال' for c in ('', 'ب', 'ك', 'ع', 'ل', 'ش', 'م') for h in ('', 'ه')))]
MINE = ('ه', 'ها', 'هم', 'هن', 'ك', 'كم', 'كن', 'ي', 'نا', 'و')
PLAIN = ('', *MINE, 'ين', 'ان', 'ون', 'ات', *('ات' + m for m in MINE))
ROUND = ('ه', 'ات', 'تين', 'تان', *('ت' + m for m in MINE), *('ات' + m for m in MINE))   # بعد كلمة آخرها تاء مربوطة
# أولها حرف أصلي يشبه حرف الجرّ. البقية تُعرف من نصوصنا نفسها: ما جاء كاملاً بعد «الـ» فحرفه الأول منه.
OWN = set('لقطه بكره كباب ورقه ورق كبير بطه كلام لوحه بلاط فطور كسره بدله وجه ورده ورد لبان بنات وسام كتف كنبه فقط لبس لبسه فرش بلد فلا بعثه فصوص كاميرا كاميره'.split())
# كلمة قائمة بنفسها وإن بدت كلمة أخرى بلاحقة: «وردي» لون لا وردة، و«كتابة» خطّ لا كتاب
WHOLE = set('حمامات درجات وردي ورديه برتقالي ليموني كتابه شمسي بيضاوي بحره تنوره بوابه كريمي بحرين لبنان لبنك جاري متروك مسبحه مهرجان نملك'.split())
# عبارات تخدع الأداة: دوّار الشمس ليس شمساً، وعطر بكبسة ليس غداءً، و«سؤال وردّ» ليس فيه ورد. وما بين قوسين يُخفى وحده: في «نظّارة شمس» نظّارة بلا شمس
MUTE = ['إكليل الجبل', 'لهالدرجة', 'بدرجة', 'دوّار شمس', 'كعكة شعر', 'عطر بكبسة', 'كبسة زر', 'بكبسة زر', 'أخد ورد', 'أخذ ورد', 'عدم جواز', 'واتساب السحابة', 'whatsapp cloud', 'الضابط الثاني', 'جدة jeddah', 'ميزان حرارة', 'سؤال ورد', 'رسالة ورد', 'إسناد ورد', 'السعر ورد', 'لوحة المفاتيح', 'لوحة مفاتيح', 'على (مفاتيحه)',
        'طاولة (القهوة)', 'طاولة (قهوة)', '(لعبة) الأكواب', 'نظّارة (شمس)', 'نضّارة (شمس)', 'نظّارة (شمسية)', 'نضّارة (شمسية)', 'عزّ (الشمس)', 'محروق من (الشمس)', 'محروقاً من (الشمس)', '(ولد) مين', 'يصرف (ولد)',
        'مسبح (أطفال)', 'حمّالة (أطفال)', 'تقعد (كومة)', '(cone) of light', '(cone) of phone light', 'traffic (cone)', '(glasses) of', 'tea (glasses)', 'row of (glasses)', 'two (glasses) are',
        'steaming (glasses)', '(glasses) tinkle', 'empty (glasses)', 'sinks into', 'sinks back', 'sinks slowly', 'sinks to', 'sinks down', 'fishes for', 'fishes out', 'flash drive', 'plants a', "bird's eye",
        'عالدرج', 'درج بطرفين', *(f'{x} (الدرج)' for x in ('يطلع', 'تطلع', 'طلع', 'ينزل', 'تنزل', 'نزل', 'على'))]
# كلام الرسّام عن الصنعة لا عن المرسوم: المرساة والمقياس وانعكاس النسخة الإنجليزية
CRAFT = re.compile('مرسا|مقياس|احداثي|انجليزي|ينعكس|يعكس|تعكس|معكوس|مراته|الكادر|بكسل|حبر')
NEVER = {'بلا', 'بدون', 'ولا', 'لا', 'مو', 'مش', 'بغير', 'no', 'without'}


def plain(s):
    """بلا تشكيل ولا تطويل، والهمزات والتاء المربوطة بشكل واحد، والهمزة الأخيرة ساقطة كما تُلفظ (هواء، هوا)."""
    s = re.sub('إ(در|قف)ا(?=[جل])', r'ا\1', MARKS.sub('', str(s or '')))      # «إدراج» الردّ ليس «أدراجاً»، و«إقفال» ليس «أقفالاً»
    return re.sub('(?<=[ء-ي]{2})اء(?![ء-ي])', 'ا', s.translate(SAME).lower())


def tokens(s):
    return TOKEN.findall(plain(s))


@functools.lru_cache(None)
def roots(tok):
    """كل ما قد تكونه الكلمة بعد نزع ما التصق بها: [(السابقة، الأصل)]. «وللقطط» ← (ولل، قطط) و(وللـ، …)."""
    if not 'ء' <= tok[0] <= 'ي' and tok[0] != 'چ':
        out = [('', tok)] + [('', tok[:-len(s)] + z) for s, z in (("'s", ''), ('ies', 'y'), ('es', ''), ('s', '')) if tok.endswith(s) and len(tok) - len(s) > 1]
        return tuple(dict.fromkeys(out))
    out = []
    for p in PRE:
        if not tok.startswith(p) or len(tok) - len(p) < 2: continue
        rest = tok[len(p):]
        out += [(p, rest[:len(rest) - len(s)]) for s in PLAIN if rest.endswith(s) and len(rest) - len(s) > 1]
        out += [(p, rest[:-len(s)] + 'ه') for s in ROUND if rest.endswith(s) and len(rest) - len(s) > 1]
    return tuple(dict.fromkeys(out))


def owned(texts):
    """الكلمات التي وردت بعد «الـ» في نصوصنا: أول حرف فيها أصلي، فـ«لقطة» ليست «لـ + قطة»."""
    seen = {t for x in texts for t in tokens(x) if t.startswith('ال') and len(t) > 4}
    return OWN | {r for t in seen for p, r in roots(t) if p == 'ال'}


# ───────────────────────── القاموس ─────────────────────────
# النوع | الاسم = كلماته بالعربية / كلماته بالإنجليزية.
# الاسم نفسه كلمة يُبحث عنها، إلا اسماً أوله «~» فهو عنوان فقط. و«=كلمة» كما هي، لا يلحقها إلا «الـ» وأخواتها.
# و«?كلمة» تُفهم إن سأل بها الكاتب ولا تُعدّ في النصوص لأنها تخدع («طائرة» صفة أيضاً: عباءة طائرة، و«نافذة» متصفّح).
WORDS = """
حيوان | قطة = قط، قطط، قطاوة، =بسّة، =البسّة، بسينة، هرّ، هرّة / cat, kitten, kitty
حيوان | كلب = كلاب، جرو / dog, puppy
حيوان | ~جمل = =الجمل، بعير، ناقة، هجن / camel
حيوان | خروف = خاروف، خرفان، غنم، غنمة، نعجة / sheep, lamb
حيوان | عنكبوت = عناكب / spider, cobweb, spiderweb
حيوان | عثّة = / moth
حيوان | ذبابة = ذباب / housefly
حيوان | نملة = نمل / ant
حيوان | حمامة = ?حمامات، حمام زاجل، كشّاش حمام، حمام السطح / pigeon, dove
حيوان | عصفور = عصافير، طيور، =الطير، فراخ، عشّ طيور / bird, sparrow, chick, nest
حيوان | صقر = صقور، شاهين / falcon, hawk
حيوان | نورس = نوارس / seagull, gull
حيوان | ~بطريق = =بطريق، =البطريق، بطاريق / penguin
حيوان | بطّة = =بط، =البط / duck
حيوان | فلامنجو = فلامينغو، فلامنغو / flamingo
حيوان | سمكة = سمك، أسماك / fish, goldfish
حيوان | أخطبوط = / octopus
حيوان | ثعلب = ثعالب / fox
حيوان | حلزون = / snail
حيوان | سلحفاة = سلاحف / turtle, tortoise
حيوان | دجاجة = دجاج، ديك، ديوك، صوص، صيصان / hen, chicken, rooster
حيوان | حصان = خيل، أحصنة، فرس / horse
حيوان | حمار = حمير / donkey
حيوان | بقرة = بقر / cow
حيوان | ماعز = عنزة، تيس / goat
حيوان | أرنب = أرانب / rabbit, bunny
حيوان | قرد = قرود، سعدان / monkey
حيوان | أسد = / lion
حيوان | فيل = فيلة / elephant
حيوان | ببغاء = ببغا / parrot
حيوان | نحلة = نحل / bee, beehive
حيوان | فراشة = فراشات / butterfly
حيوان | بومة = / owl
حيوان | ضفدع = ضفادع / frog
حيوان | قنفذ = / hedgehog
حيوان | صرصور = صراصير / cricket
حيوان | بعوضة = ناموس، ناموسة، برغش / mosquito
حيوان | ديناصور = / dinosaur
حيوان | ~حوت وقرش = حوت، قرش البحر، دلفين / whale, shark, dolphin
حيوان | زرافة = زرافات / giraffe
حيوان | نعامة = نعام / ostrich
حيوان | ~غزال = =غزال، =الغزال، غزالة، غزلان / gazelle, deer
حيوان | طاووس = طواويس / peacock
حيوان | ~دبّ = =دب، =الدب، باندا / panda, polar bear
حيوان | ذئب = ذئاب، =الذيب / wolf
حيوان | كنغر = كنغرو / kangaroo
حيوان | تمساح = تماسيح / crocodile
حيوان | خفّاش = وطواط / ?bat
حيوان | سنجاب = سناجب / squirrel
حيوان | ~فأر = =فأر، =الفأر، فئران / ?mouse, rat
حيوان | ~نسر = =نسر، =النسر، نسور / eagle
حيوان | سنونو = / ?swallow
حيوان | كناري = ?كنار، =الكنار / canary
حيوان | سرطان البحر = سلطعون / crab
حيوان | قنديل البحر = / jellyfish
حيوان | أفعى = ثعبان، ثعابين / snake
حيوان | ~حمار وحشي = حمار وحشي / zebra
شخص | ~الأم = والدة، =الأم، =أمّه، =أمّها، =أمّك، =أمّي، ماما / mom, mum, mother
شخص | ~الجدّ = =الجد، =جدّه، =جدّك، =جدو / grandpa, grandfather
شخص | ~الجدّة = =الجدة، تيتا، =ستّك، حبّوبة / grandma, grandmother
شخص | ~العمّ والخال = =العم، =الخال، خالو، =عمّو، =خالك، =عمّك / uncle
شخص | ~الخالة والعمّة = خالة، خالات، =العمّة، =عمّتك / aunt
شخص | ~الحماة = =حماتك، =حماتها، =الحماة / mother-in-law
شخص | ~عروس وعريس = عروس، عروسة، عريس، عرسان / bride, groom
شخص | جار = جيران، جارة / neighbor, neighbour
شخص | طفل = طفلة، أطفال، =ولد، =الولد، أولاد، بيبي / kid, child, ?baby, children
شخص | حارس = حرّاس، بوّاب / guard, watchman, doorman
شخص | شرطي = شرطة، ضابط / policeman, police, cop, officer
شخص | محقّق = تحقيق، مفتّش، مشتبه، مشتبهين / detective, suspect, inspector
شخص | حكواتي = / storyteller
شخص | حلّاق = حلاقة، صالون حلاقة، صالون نسائي، كوافير، كوافيرة / barber, haircut, hairdresser
شخص | ~خيّاط وخياطة = خيّاط، خياطة / tailor, seamstress, sewing
شخص | مصوّر = / photographer
شخص | طبيب = دكتور، دكتورة، ممرّض، عيادة، كشف طبي / doctor, dentist, nurse, clinic
شخص | قرصان = قراصنة / pirate
شخص | قبطان = كابتن / captain
شخص | ساحر = سحرة، خفّة يد / magician, wizard
شخص | رسّام = / painter
شخص | ~طبّاخ وخبّاز = طبّاخ، شيف، قبعة طباخ، خبّاز، مخبز، فرّان / chef, toque, baker, bakery
شخص | نادل = جرسون / waiter, butler
شخص | ~معلّم المدرسة = معلّم، أستاذ، أستاذة، معلّمة / teacher
شخص | صبّاغ = ?دهّان / house painter
شخص | بستاني = جنايني / gardener
شخص | ~مذيع ونشرة = مذيع، نشرة جوّية، نشرة الأخبار، مؤتمر صحفي، مقابلة صحفية / newsreader, press conference
شخص | رحّالة = مستكشف، مستكشفة / explorer
شخص | ~ملك وأميرة = =ملك، =الملك، =الملكة، أميرة / king, queen, prince, princess
شخص | شبح = أشباح / ghost
شخص | روبوت = / robot
شخص | مهرّج = / clown
شخص | كاوبوي = راعي بقر / cowboy
شخص | مسحّراتي = / musaharati
شخص | ~جنّي = ?جنّي، =الجنّي، مصباح علاء الدين، ثلاث أمنيات / genie
شخص | مصّاص دماء = دراكولا / vampire, dracula
شخص | سندريلا = / cinderella
شخص | جحا = /
شخص | شهرزاد = ألف ليلة وليلة / scheherazade
شخص | رجل ثلج = / snowman
شخص | ~بطل خارق = بطل خارق، سوبرمان، عباءة بطل / superhero, superman
شخص | ~تنّين = ?تنّين / dragon
شخص | كائن فضائي = =الفضائي، =فضائي / alien, ufo
شخص | ~كركوز ودمى متحرّكة = كركوز، عيواظ، أراجوز، خيال الظل، دمى متحرّكة / puppet, marionette
شخص | فزّاعة = خيال المآتة / scarecrow
شخص | تمثال = تماثيل / statue
شخص | إطفائي = سيارة إطفاء، رجل إطفاء / firefighter, fireman, fire truck
شخص | نجّار = / carpenter
شخص | حدّاد = سندان / blacksmith, anvil
شخص | خطّابة = / matchmaker
شخص | عطّار = / spice shop
شخص | راعي الغنم = / shepherd
شخص | ~سيرك وبهلوان = سيرك، بهلوان / circus, acrobat, tightrope, juggler
أكل | قهوة = فنجان، فناجين، دلّة، ركوة، إسبرسو / coffee, espresso
أكل | شاي = چاي، استكان، ستكانة، بيالة / tea, teacup, teapot
أكل | كيكة = كيك، كعكة، تورتة، =الكعك / cake
أكل | خبز = خبزة، رغيف، =تنّور، =التنّور، صمّون، صمونة / bread, loaf
أكل | ~آيس كريم = آيسكريم، آيس كريم، بوظة، =القمع، =قمع، أقماع / ice cream, cone
أكل | ~غداء العائلة = كبسة، منسف، عزيمة، صحن الرز / kabsa
أكل | حلويات = كنافة، بقلاوة، =معمول، =المعمول، حلاوة، سكاكر / kunafa, sweets, candy
أكل | مشاوي = أسياخ، سيخ، شوّاية، فحم، كباب، شاورما / barbecue, grill, skewer, shawarma
أكل | فاكهة = فواكه، بطّيخ، بطّيخة، برتقال، برتقالة، ليمون، ليمونة، رمّان، =التمر، حبّة تمر، صحن تمر، موز، تفّاح / fruit, lemon, watermelon, banana, apple
أكل | بيتزا = / pizza
أكل | ~بيض = بيضة، صحن بيض، صحن البيض، بيض مسلوق / egg
أكل | مخلّل = / pickle
أكل | فشار = بوشار / popcorn
أكل | حليب = لبن / milk
أكل | عصير = ليموناضة / juice, lemonade
أكل | ~فول وفلافل = فلافل، =فول، =الفول، فوّال / falafel
أكل | سمبوسة = سمبوسك / samosa, sambousek
أكل | زيتون = معصرة زيتون / olive
أكل | بوفيه = بوفيه مفتوح / buffet
ديكور | كرسي = كراسي / chair, armchair
ديكور | كنبة = كنب، كنباية، صوفا، فوتيل / sofa, couch
ديكور | سرير = أسرّة / bed
شيء | مخدّة = مخدّات، وسادة، خدادية / pillow, cushion
شيء | لحاف = بطّانية، لحف / blanket, quilt
شيء | ~باب له وجه = باب بوجه، وجه الباب / door with a face
شيء | جرس = أجراس / bell, doorbell
شيء | مفتاح = مفاتيح / key
شيء | قفل = أقفال / lock, padlock
شيء | خزنة = / vault
شيء | ~جارور أو درج = درج، جارور، جوارير، أدراج / drawer
شيء | ~سُلّم = =السلّم، =سلّم خشب، =سلّمه، سلالم / ladder, stairs, staircase
ديكور | خزانة = دولاب، خزاين / closet, wardrobe, cabinet
ديكور | ~صالون وغرفة قعدة = صالون، غرفة القعدة، غرفة الجلوس / living room
شيء | مراية = مرآة، مرايا / mirror
ديكور | شبّاك = شبابيك، ?نافذة / window
ديكور | ستارة = ستاير، برداية / curtain
ديكور | سجّادة = سجّاد / carpet, rug
شيء | دعّاسة = دوّاسة / doormat
شيء | ختم = أختام / stamp, seal
شيء | تاج = تيجان / crown, tiara
شيء | ~كأس وميدالية = ميدالية، ميداليات، وسام، وشاح، كأس البطولة / trophy, medal, sash
شيء | بالون = بالونة، بالونات، بوالين / balloon
ديكور | مظلّة = مظلّات، شمسيّة، شماسي / umbrella, parasol, parachute
ديكور | نظّارة = نظّارات، نضّارة، نضّارات / glasses, sunglasses, spectacles
ديكور | قبّعة = قبّعات، طاقية، طربوش، خوذة، برنيطة / hat, helmet, fez, tarboosh
شيء | ~شنب ولحية = شنب، شارب، شوارب، لحية / mustache, moustache, beard
شيء | بيجاما = / pajamas, pyjamas
شيء | شحّاطة = شبشب، نعال، صندل، زنّوبة / slipper, sandal
شيء | شنطة = شنط، حقيبة، حقائب / suitcase, luggage, handbag
شيء | خريطة = خرائط / map
شيء | ~عدسة مكبّرة = عدسة، =المكبّرة / magnifier, magnifying glass
شيء | منظار = ناظور / binoculars, telescope
شيء | ~فانوس وكشّاف = فانوس، كشّاف، فوانيس / lantern, flashlight, torch, spotlight
ديكور | مصباح = لمبة، أباجورة، ثريّا، مصابيح / lamp, bulb, chandelier
شيء | ~منبّه وساعة = منبّه، منبّهات، ?ساعة، ساعة حائط، ساعة جدار، ساعة بلا أرقام، ساعة هاربة، عقارب / clock, alarm clock
شيء | تقويم = رزنامة / calendar
شيء | ~مكبّر صوت = مكبّر صوت، مكرفون، ميكروفون / megaphone, microphone, loudspeaker
شيء | ميزان = موازين / weighing scale
شيء | صبّارة = صبّار / cactus
ديكور | نبتة = زرع، شتلة، شجرة، نخلة / plant, tree, palm tree
شيء | ورد = وردة، ورود، باقة، بوكيه، ياسمين، ياسمينة / flower, rose, bouquet, jasmine
شيء | ~دبدوب ولعبة = دبدوب، لعبة، ألعاب، دمية، دمى / teddy, toy, doll
شيء | ~صابون ورغوة = صابون، صابونة، رغوة / soap, foam, suds
شيء | منشفة = مناشف، فوطة / towel
شيء | ~سطل وممسحة = سطل، ممسحة، مكنسة / bucket, mop, broom
شيء | مقصّ = مقصّات / scissors
شيء | ~حبل غسيل = حبل غسيل، حبل الغسيل، غسيل، غسّالة / laundry, clothesline, washing machine
شيء | فستان = فساتين / dress
ديكور | معطف = كوت، مانطو، قبّوط، معاطف / coat, overcoat
شيء | جوارب = جورب / sock
ديكور | ~ربطة عنق = ربطة عنق، ببيونة، ببيون / necktie, bow tie, bowtie
شيء | فيونكة = فيونكات / ribbon bow
ديكور | قلم = أقلام / pen, pencil
ديكور | دفتر = دفاتر / notebook, ledger
شيء | كتاب = =الكتب / book
شيء | ~الشمس = =الشمس، =شمس / sun
شيء | ~القمر = =القمر، =قمر، هلال / moon
ديكور | غيمة = غيوم، سحابة / cloud
شيء | ثلج = ثلوج، جليد / snow
شيء | زنبرك = نابض، نوابض / coil
ديكور | سيارة = سيارات / car
ديكور | شاحنة = شاحنات / truck, van
شيء | موتور = درّاجة، بسكليت / motorbike, bike, scooter
شيء | طيّارة = ?طائرة، طيّارات، طائرة ورق، طائرة شحن / airplane, plane
شيء | قارب = قوارب، سفينة، =مركب، =المركب، شراع / boat, sailboat
شيء | غوّاصة = / submarine
شيء | باص = حافلة / bus
شيء | ~هودج وموكب = هودج، موكب، عربة ملكية / sedan chair, procession, carriage
شيء | كاسيت = / cassette
شيء | مروحة = مراوح /
شيء | ~تلفون قديم بسلك = تلفون قديم، التلفون القديم، تلفون المكتب، تلفون أرضي، سمّاعة التلفون، سلك التلفون، كشك الهاتف / rotary phone, landline, payphone
شيء | ~كنزة وحياكة = كنزة، بلوفر، =الشال، =شالاً، تحيك، حياكة / sweater, knitting
شيء | عوّامة = عوّامات، منقذ، =الإنقاذ / lifeguard, life ring
شيء | ~طابعة وآلة نسخ = طابعة، آلة تصوير، آلة نسخ / printer, photocopier
شيء | حصّالة = مطمورة / piggy bank
شيء | راديو = مذياع / ?radio
شيء | مدفع = مدفع الإفطار / cannon
شيء | ~طبل = =طبل، =الطبل، طبلة، طبّال، دربكّة / ?drum
شيء | بيانو = / piano
شيء | منطاد = / hot air balloon
شيء | ~ألعاب نارية = ألعاب نارية، مفرقعات / fireworks
شيء | صوبيا = مدفأة / ?stove, heater
شيء | عربة أطفال = / stroller, pram
مكان | مسرح = كواليس، ?جمهور / theater, theatre, =stage
مكان | متحف = / museum
مكان | ~مطار وجواز = مطار، جواز، جوازات، صالة المغادرين، صالة الوصول / airport, passport, departures
مكان | ~قطار ومترو = مترو، قطار، سكّة، محطّة القطار، رصيف المحطّة، ناظر المحطّة / metro, ?train, railway
مكان | مدرسة = سبّورة، تلميذ، تلميذة / school, blackboard, classroom
مكان | محكمة = قاضي، كاتب العدل، محامي، ميزان العدل، منصّة الشهادة / court, judge, notary
مكان | كهف = كهوف، مغارة / cave
مكان | منارة = فنار / lighthouse
مكان | ~صحراء وبرّ = صحراء، كثبان، خيمة، خيام، مخيّم، =البرّ / desert, tent, dune, camping
مكان | ~بحر وشاطئ = بحر، شاطئ، =الشط، =الموج / sea, beach
مكان | مسبح = مسابح / pool
مكان | ثلاجة = ثلّاجات، برّاد / fridge, refrigerator, freezer
مكان | مطبخ = طنجرة / kitchen
مكان | ~مغسلة وحمّام = مغسلة، =الدش، =دش، بانيو، حنفية، حنفيات / sink, shower, bathtub, faucet
مكان | مقهى = كوفي، كافيه، باريستا / cafe, barista
مكان | عرس = أعراس، زفّة، دبكة، معازيم / wedding
مكان | حفلة = حفلات، عيد ميلاد / party, birthday
مكان | ~سوق وبسطة = بسطة، بسطات، سوق شعبي / market stall, bazaar
مكان | ~سينما وتلفزيون = سينما، تلفزيون، مسلسل / cinema, television, tv
مكان | ~موقف سيارات = موقف السيارات، عدّاد الموقف، مخالفة، مخالفات / parking, parking meter
مكان | سباق = مضمار، خط النهاية، ماراتون / race, racetrack, finish line, marathon
مكان | ملاكمة = حلبة، ملاكم / boxing
مكان | ~رياضة ونادي = عضلات، حصّة رياضة، نادي رياضي، يوغا، ملعب / gym, muscles, yoga, stadium
مكان | ~فضاء = الفضاء، كوكب، رائد فضاء، صاروخ، على القمر، سطح القمر، فوق القمر، بالقمر / planet, astronaut, rocket
مكان | جبل = جبال، تسلّق، =تلّة، تلال / mountain, hill, climbing
مكان | ~سطح البيت = فوق السطح، سطوح، سطح البيت / rooftop
مكان | بلكون = شرفة، بلكونة / balcony
مكان | مصعد = أسانسير / elevator
مكان | ~فندق واستقبال = فندق، مكتب استقبال، موظف استقبال / hotel, reception desk
مكان | ~عرض أزياء = عرض أزياء، منصّة عرض / runway, catwalk
مكان | مغسلة سيارات = غسيل سيارات / car wash
مكان | مدينة ملاهي = ملاهي، دولاب الهوا، قطار الموت / amusement park, ferris wheel, roller coaster
مكان | بيت الرعب = بيت الأشباح / haunted house
مكان | حديقة حيوان = / zoo
مكان | باب دوّار = / revolving door
نكتة | ~شيء نايم ويشخر = نايم، نايمة، نايمين، نام، نامت، ينام، تنام، نوم، شخير، يشخر، تشخر، غفوة، قيلولة / sleep, asleep, snore, nap, sleeping
نكتة | ~حارس ليلي = حارس الليل، حارس ليل، حارس ليلي، ورديّة ليل، دوامها ليلي، دوامه ليلي / night guard, night watch, night shift
نكتة | ~وظيفة ودوام = مقابلة عمل، وظيفة، وظيفتين، يتوظّف، يداوم، عنده دوام، دوام الشمس، =دوامها، بدوامه، تبديل الدوام، ورديّات، تبديل الوردية، تسليم الوردية / job interview, hired, shift change
نكتة | طابور = طوابير / queue
نكتة | ~شرح على محطّات = محطّة / station
نكتة | ~قناع وتنكّر = قناع، أقنعة، متنكّر، متنكّرة، شوارب مستعارة / mask, disguise
نكتة | توأم = توائم / twin
نكتة | ~صفّارة وحكم = صفّارة، كرت أحمر، =الحكم / whistle, referee, red card
نكتة | ~راية بيضاء = راية بيضاء، راية بيضا، يستسلم، استسلام / white flag, surrender
نكتة | ~إجازة وتقاعد = إجازة، عطلة، تقاعد، يتقاعد / vacation, holiday, retired
نكتة | ~عطسة وزكام = عطسة، زكام، رشح / sneeze
نكتة | ~شيء له رجلان = وجه ورجلين، وجه ويدين ورجلين، له رجلين، لها رجلين، طلعله رجلين، على رجلين، له إجرين، لها إجرين، طلعله إجرين / own legs, shop legs
نكتة | ~شيء له وجه = له وجه، لها وجه، =بوجه، بعيون / with a face
نكتة | ~كومة وفوضى = كومة، أكوام / pile, heap, mess
نكتة | ~سيلفي وصورة جماعية = سيلفي، صورة عائلية، صورة فريق، فلاش / selfie, family photo, flash
نكتة | ~حلم وغيمة تفكير = حلم، أحلام، غيمة تفكير / dream, thought bubble
نكتة | ~كرة بلّور وحظّ = كرة بلّور، دولاب حظ، قارئة / crystal ball, fortune, wheel of fortune
نكتة | ~سجّادة حمراء = سجادة حمرا، سجّاد أحمر / red carpet
نكتة | ~كلٌّ يؤشّر على غيره = يأشّر على، يتّهم، يأشّرون، كل واحد يشير، كلهم يطالعوا السقف / pointing fingers, blame
نكتة | ~كورال وغناء = كورال، يغنّي، تغنّي، غناء / choir, singing
نكتة | ~شدّ الحبل وأرجوحة = شدّ الحبل، أرجوحة / tug of war, seesaw, see saw, ?swing
نكتة | رقص = يرقص، ترقص، رقصة، باليه / dance, ballet
نكتة | ~شيء عملاق = عملاق، عملاقة، عمالقة / giant
نكتة | ضيوف = =الضيف، ضيفة، =ضيفك / guests
نكتة | ~حاجب يتكلّم = حاجب، حواجب، حاجباها، حاجباه / eyebrow
نكتة | ~برنامج مسابقات = مسابقات، جواب نهائي / quiz show, game show
نكتة | ~صيد السمك = صنّارة، سنّارة، =القصبة، صيّاد السمك / fishing, fisherman
نكتة | ~أثر وبصمة = بصمة، بصمات، آثار أقدام، أثر قدم، أثر كف، أثر كفه / fingerprint, footprint
نكتة | سيارات متصادمة = / bumper cars
نكتة | مرايا الضحك = مرآة مشوّهة / funhouse mirror
نكتة | شطرنج = / chess
نكتة | ~ورق الشدّة = ورق الشدّة، بلوت، طرنيب، كوتشينة / playing cards, ?poker
نكتة | دومينو = / domino
نكتة | ~كلمات متقاطعة = كلمات متقاطعة / crossword
نكتة | ~لعبة الكراسي = لعبة الكراسي، كراسي موسيقية / musical chairs
نكتة | ~غمّيضة = غمّيضة، استغماية، طمّيمة / hide and seek
نكتة | ~حجلة = حجلة / hopscotch
نكتة | متاهة = متاهات / maze, labyrinth
نكتة | مزاد = / auction
نكتة | ~مدبلج ودوبلير = دوبلاج، دبلجة، مدبلج، دوبلير / dubbing, dubbed, stuntman, stunt double
نكتة | ~انقطاع الكهرباء = انقطاع الكهرباء، انقطعت الكهرباء، قطعت الكهرباء / power cut, blackout
عدّة | جوال = جوالات، موبايل، تلفون، هاتف، تلفونات / phone, mobile
عدّة | ~كمبيوتر = كمبيوتر، لابتوب / computer, laptop, keyboard
عدّة | ~كرتونة وطرد = كرتونة، كراتين، طرد، طرود، صندوق، صناديق / box, parcel, carton
عدّة | زبون = زبونة، زباين، زبائن، عميل، عملاء، عميلة / customer, client
عدّة | موظّف = موظّفين، موظّفة / employee, staff
عدّة | تاجر = صاحب المتجر، صاحب المحل، بيّاع، بائع / merchant, shopkeeper, seller
عدّة | متجر = محل، محلات، متاجر، دكّان، واجهة / shop, store, storefront
عدّة | ~عربة تسوّق = عربة، عربات، سلّة، سلال / cart, basket
عدّة | رسالة = رسايل، رسائل، محادثة، محادثات، فقاعة، ظرف / message, chat, envelope, bubble
عدّة | لوحة = لافتة، لوحات / sign, signboard, board
عدّة | ورقة = ورق، أوراق، قصاصة / paper, sheet, note
عدّة | ~ملصق وبطاقة = ملصق، بطاقة، بطاقات، ملصقات، لصاقة / label, sticker, tag, card
عدّة | كود = باركود، رمز، رموز / qr, code
عدّة | ~مندوب وسائق = مندوب، مناديب، سائق، سوّاق، توصيل / courier, driver, delivery
عدّة | فلوس = مصاري، ريال، دراهم، نقد، كاش، محفظة / money, cash, wallet
عدّة | ~فاتورة وكاشير = فاتورة، كاشير، حساب / invoice, bill, cashier, till
عدّة | علبة = علب، عبوة، عبوات، أنبوبة، برطمان / jar, tube, bottle, pack
عدّة | كوبون = خصم، حسم / coupon, discount
عدّة | ~بشرة وكريم = بشرة، كريم، واقي، غسول، سيروم / skin, cream, serum, sunscreen
عدّة | أنبوب = أنابيب، خرطوم / pipe, conveyor, hose
"""
KINDS = {'حيوان': 'حيوانات', 'شخص': 'شخصيات', 'أكل': 'أكل وشرب', 'شيء': 'أغراض', 'مكان': 'أماكن وعوالم', 'نكتة': 'نكات ومواقف', 'ديكور': 'أثاث ولبس', 'عدّة': 'أدوات العمل'}
QUIET = 'ديكور'       # كرسي وشبّاك وقبّعة: يُعدّ ويُعرض وحده، ونصف وزن في الشبه
WORK = 'عدّة'          # أدوات عملنا اليومية: طبيعي أن تتكرّر، فلا تدخل في الحكم
# حيلة تُرى ولا تُكتب: الرسّام نادراً ما يكتب أن للغرض وجهاً، فما تعدّه الأداة منها أقلّ من الواقع
UNSAID = {'شيء له وجه', 'شيء له رجلان'}
CROWD = 28            # فيلم طويل فيه خمسون بطلاً يلتقي بالجميع صدفةً، فما زاد على هذا العدد يخفّ وزنه
LEAD = 30             # كلمات أول الوصف التي يُؤخذ منها بطل مشهد لم يُرسم بعد
ALONG = {'حيوان', 'شخص', 'مكان', 'نكتة'}      # من رافق الفيلم في ثلاثة مشاهد بطل فيه وإن لم يُذكر، أما الغرض الذي في يده فلا


# اسمان لشيء واحد في الحكاية: العرس وعروسه، والنايم ومخدّته. فيلمان يشتركان فيهما معاً اشتركا في شيء واحد لا في اثنين
TOGETHER = [set(x.split('، ')) for x in ('عرس، عروس وعريس', 'شيء نايم ويشخر، سرير، لحاف، مخدّة', 'مغسلة وحمّام، صابون ورغوة', 'مقصّ، حلّاق', 'قفل، مفتاح', 'ثلج، رجل ثلج', 'مدرسة، معلّم المدرسة',
                                         'مطبخ، طبّاخ وخبّاز', 'قهوة، مقهى', 'صحراء وبرّ، جمل', 'كيكة، حفلة', 'سينما وتلفزيون، فشار')]


# «مغسلة السيارات» مكان واحد: لا مغسلة وجه ولا سيارة. العبارة تأخذ كلماتها، إلا ما كان من جنسها حقاً: حارس الليل حارس
ALSO = {'شيء له رجلان': {'شيء له وجه'}, 'حارس ليلي': {'حارس', 'وظيفة ودوام'}, 'وظيفة ودوام': {'الشمس'}, 'باب له وجه': {'شيء له وجه'}, 'قناع وتنكّر': {'شنب ولحية'}, 'فضاء': {'القمر'}, 'موقف سيارات': {'سيارة'}, 'رجل ثلج': {'ثلج'},
        'راعي الغنم': {'خروف'}, 'طبّاخ وخبّاز': {'قبّعة'}, 'صيد السمك': {'سمكة'}, 'مرايا الضحك': {'مراية'}}


class Concept:
    def __init__(self, name, kind): self.name, self.kind, self.words = name, kind, []
    def __repr__(self): return self.name


class Dictionary:
    """مفاهيم بكلماتها: يجد المفهوم في نصّ مهما التصق بالكلمة، ويقبل كلمة ليست فيه كما كُتبت."""

    def __init__(self, extra=None, own=OWN):
        extra = extra or {}; self.own, self.all, self.index, self.mute = own, {}, collections.defaultdict(list), [(tokens(m), tokens(' '.join(re.findall(r'\(([^)]*)', m)) or m)) for m in MUTE + list(extra.get('mute') or [])]
        gone = {plain(w).lstrip('=?') for w in extra.get('drop') or []}; self.notes = {plain(k): (k, str(v)) for k, v in (extra.get('notes') or {}).items()}      # ملاحظة بخطّ إنسان، كعدّ بالعين
        for line in WORDS.strip().splitlines():
            kind, rest = line.split(' | ', 1); name, rest = rest.split(' =', 1); ar, _, en = rest.partition('/')
            said = [x.strip() for x in ar.split('،')] + [x.strip() for x in en.split(',')]
            self.add(name.lstrip('~'), kind, ([] if name.startswith('~') else [name]) + [w for w in said if w and plain(w).lstrip('=?') not in gone])
        for name, more in (extra.get('synonyms') or {}).items():
            more = more if isinstance(more, dict) else {'words': more}; found = next((c for c in self.all.values() if plain(c.name) == plain(name)), None) or (next(iter(self.find(name)), None) if len(tokens(name)) == 1 else None)
            if found: self.add(found.name, found.kind, more.get('words') or [])
            else: self.add(name, more.get('kind') if more.get('kind') in KINDS else 'شيء', [name, *(more.get('words') or [])])

    def add(self, name, kind, said):
        c = self.all.setdefault(name, Concept(name, kind)); self.known, self.told = {}, {}      # كلمة جديدة في القاموس: ما حُفظ قبلها يُنسى
        for w in said:
            if w in c.words: continue
            c.words.append(w); first, *rest = tokens(w) or ['']
            if first and w[0] != '?': self.index[('=' if w.startswith('=') else '') + first].append((c, rest))
        return c

    def alone(self, tok, strict):
        """ما تعنيه الكلمة بنفسها: [(المفهوم، بقية كلماته)]. تُحفظ، فالكلمة الواحدة تعود آلاف المرات."""
        if (tok, strict) not in self.known:
            ways = roots(tok); whole = [r for p, r in ways if r in WHOLE or p + r == tok and any(not more for _, more in self.index.get(r, ()))]      # «الجرسون» نادل، وليس جرساً
            got = [*self.index.get('=' + re.sub('^[وف]?(?:[بكعشم]?ه?ال|لل)', 'ال', tok), ())]
            for p, r in ways:
                if r not in self.index or whole and len(r) < max(map(len, whole)): continue
                # «لقطة»: لو نزعنا اللام لصارت قطة، وهي كلمة قائمة بنفسها
                if p[-1:] and p[-1] in 'وفبلك' and any(q == p[:-1] and w in self.own and w[0] == p[-1] for q, w in ways) and (strict or not p.endswith('لل')): continue
                got += self.index[r]
            self.known[tok, strict] = got
        return self.known[tok, strict]

    def at(self, toks, i, strict=False):
        """المفاهيم التي تبدأ عند الكلمة i وعدد كلماتها. strict لشرح الرسمات: «للقطة» فيها لقطة تصوير، و«بلا نظارة» ليست نظارة."""
        got = self.alone(toks[i], strict)
        if got and strict and i:
            if toks[i - 1] in NEVER or toks[max(0, i - 2):i] in (['ما', 'في'], ['ما', 'فيه'], ['ما', 'فيها'], ['من', 'غير']): return []
            # ‎stands like a giraffe تشبيه لا زرافة: ١٥ من ١٥ في نصوصنا. أما «مثل» العربية فكثيراً ما يرسمها الرسّام فعلاً
            if any(toks[j] == 'like' and (j == i - 1 or toks[j + 1] in ('a', 'an', 'the')) for j in range(max(0, i - 3), i)): return []
        return [(c, 1 + len(rest)) for c, rest in got if all(i + 1 + k < len(toks) and any(r == w for _, r in roots(toks[i + 1 + k])) for k, w in enumerate(rest))]

    def find(self, text, strict=False):
        """{المفهوم: الكلمات كما وردت}"""
        if (text, strict) in self.told: return self.told[text, strict]
        toks, out = tokens(text), {}; whole = ' '.join(toks)
        for m, hide in self.mute:
            if m[0] not in whole or m[-1][:-1] not in whole: continue
            for i in range(len(toks) - len(m) + 1):
                if all(any(r == w for _, r in roots(t)) for t, w in zip(toks[i:], m)): toks[i:i + len(m)] = ['-' if w in hide else t for t, w in zip(toks[i:], m)]
        got = [(i, k, c) for i, t in enumerate(toks) if t != '-' for c, k in self.at(toks, i, strict)]; long = [g for g in got if g[1] > 1]
        for i, k, c in got:
            if any(a <= i and i + k <= a + n and k < n and c is not d and c.name not in ALSO.get(d.name, ()) for a, n, d in long): continue
            w = ' '.join(toks[i:i + k])
            if w not in out.setdefault(c, []): out[c].append(w)
        self.told[text, strict] = out; return out

    def ask(self, word):
        """ما يقصده السائل: مفهوم من القاموس بأي كلمة من كلماته، وإلا فالكلمة نفسها بكل ما يلتصق بها."""
        t = tokens(word); t = [t, [re.sub('^ال(?=..)', '', t[0]), *t[1:]], ['ال' + t[0], *t[1:]]] if t else [[]]; same = [c for c in self.all.values() if any(tokens(w) in t for w in (c.name, *c.words))]
        return same or (list(self.find(word)) if len(t[0]) == 1 else []) or [self.add(word, 'شيء', [word])]


# ───────────────────────── ما عندنا: الأفلام والرسمات والصور والأفكار ─────────────────────────
def load(path, other=None):
    try: return json.loads(pathlib.Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError): return other


@functools.lru_cache(None)
def speller(project):
    """السطر مكتوب كما يُنطق («الأهوِة»)، وهوية المشروع تعرف كيف يُكتب («القهوة»)."""
    d = load(ROOT / 'studio-state' / project / 'family.json', {}) or {}; bare = lambda x: MARKS.sub('', x)
    spell, show = {bare(k): v for k, v in (d.get('spell') or {}).items()}, list((d.get('show') or {}).items())

    def say(text):
        text = re.sub('[\u064c-\u0650\u0652]', '', str(text or ''))
        text = re.sub(r'[^\s،؟.,?!«»]+', lambda m: spell.get(bare(m[0]), m[0]), text)
        for a, b in show: text = text.replace(a, b)
        return text
    return say


@functools.lru_cache(None)
def called(project):
    return (load(ROOT / 'studio-state' / project / 'board.json', {}) or {}).get('name') or project


def home(text, projects):
    """«دار العروس: بروفا عرس…» فكرة لدار العروس. يكفي من الاسم ما يميّزه: «روبك: …». [المشروع أو لا شيء، نصّ الفكرة]"""
    m = re.match(r'\s*([^:.؟?!،\n]{2,30}):\s+(?=\S)', text); said = set(tokens(m[1])) if m else set()
    got = [p for p in projects if said and (said == set(tokens(called(p))) or m[1].strip().lower() == p.lower())] or [p for p in projects if said and said <= set(tokens(called(p)))]
    return (got[0], text[m.end():]) if len(got) == 1 else ('', text)


def day(path):
    return datetime.datetime.fromtimestamp(path.stat().st_mtime, datetime.timezone.utc).isoformat()[:19]


def films():
    """كل سكربت له مشاهد، بإملاء الشاشة، ومعه رسماته وترتيب ألوانه وتاريخه (تاريخ الفحص إن سُلّم، وإلا آخر تعديل)."""
    out = []
    for f in sorted((ROOT / '.studio-local/projects').glob('*/videos/*/edit/creative.json')):
        project, video, d = f.parts[-5], f.parts[-3], load(f)
        if project in SKIP or not isinstance(d, dict) or not d.get('scenes'): continue
        say, beats, en = speller(project), d.get('familyBeats') or [], d.get('lang') == 'en' or video.endswith('-en')
        was = d['translatedFrom'] if isinstance(d.get('translatedFrom'), str) else video
        done = [str(r.get('verifiedAt') or r.get('checkedAt') or '')[:19] for r in map(load, (ROOT / 'studio-state' / project / 'receipts' / video).glob('*.json')) if isinstance(r, dict)]
        scenes = [Box(n=i, title=say(s.get('title') or s.get('caption')), line=say(s.get('line')), brief=re.sub(r'[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+', ' ', ' '.join(str(s.get(k) or '') for k in ('visual', 'shot'))),
                      art=beats[i].get('art', '') if i < len(beats) else '', tone=beats[i].get('tone', '') if i < len(beats) else '') for i, s in enumerate(d['scenes'])]
        out.append(Box(project=project, video=video, en=en, base=re.sub(r'-v\d+$', '', re.sub(r'-en$', '', was)), take=int((re.search(r'-v(\d+)$', video) or [0, 1])[1]),
                       scenes=scenes, done=bool(done), at=(at := max(done, default='') or day(f)), born=min(filter(None, done), default=at), date=at[:10], plan=f.parent.parent / 'family-plan.json'))
    return out


RECORD = re.compile(r'export const ([A-Z][A-Z0-9_]*): Record<string, ?[^=]*?(?:=> ?string)?>? = \{(.*)')
DEFINE = re.compile(r'(?:export )?(?:const|function|let) (\w+)')
IMPORT = re.compile(r"^import \{(.*?)\} from '\./(\w+)'", re.M)
LABEL = re.compile(r"""\bS\(\s*(['"`])((?:\\.|(?!\1).)*)\1\s*,\s*(['"`])((?:\\.|(?!\3).)*)\3""")
VALUE = re.compile(r"""(?:export )?(?:const|let) \w+(?:: [^=]+)? = (?:['"]#|\[?-?[\d.])""")   # لون أو رقم، لا رسمة
SAYS = re.compile(r'/\*+(.*?)\*/|(?<![:\'"`/])//([^\n]*)', re.S)
PART = re.compile(r'/\*(?!\*)\s*(?:[─═*-]{2,}|[\d٠-٩]+\s)')   # عنوان قسم: مرقّم برقم المشهد أو بين خطّين


def module(src):
    """وحدة مشاهد مكتوبة بأسلوبنا (كل تعريف في أول السطر): أدواتها ومشاهدها، ولكلٍّ شرحه فوقه ومتنه، وأسماء سجلاتها."""
    defs, scenes, records, listed, parts, lines, doc, now, rec, i = {}, {}, {}, [], [['', []]], src.split('\n'), '', None, '', 0
    while i < len(lines):
        l = lines[i]; i += 1
        if re.match(r'\s*/\*' if rec or now is None else r'/\*', l):
            while '*/' not in l and i < len(lines): l += ' ' + lines[i].strip(); i += 1
            if i > 1: doc = (doc + ' ' + l.strip()).strip()
            if not rec: now = None
            if not rec and PART.match(l): parts.append([l.strip(), []])
            continue
        if rec:
            if l.startswith('}'): rec = ''; now = None; doc = ''; continue
            k = re.match(r' {0,2}(\w+): (?!\s*\w+\s*[,}])', l)
            if k: now = scenes[k[1]] = [doc, l]; records[rec].append(k[1]); doc = ''; continue
            if re.fullmatch(r'\s*(\w+, ?)*\w+,?\s*', l): names = re.findall(r'\w+', l); listed += names; records[rec] += names; continue
            if now: now[1] += '\n' + l
            continue
        m = RECORD.match(l)
        if m:
            now, doc, names = None, '', re.findall(r'\w+', m[2].split('}')[0]); listed += names; records[m[1]] = names; rec = '' if '}' in m[2] else m[1]; continue
        k = DEFINE.match(l)
        if k: now = defs[k[1]] = [doc, l]; doc = ''; parts[-1][1].append(k[1]); continue
        if l.startswith('//'): doc = (doc + ' ' + l).strip(); now = None; continue
        if now and l.strip(): now[1] += '\n' + l
    for k in listed:
        if k in defs: scenes[k] = defs.pop(k)
    for text, names in parts:   # «٤ · السرير حصان» فوق أدوات المشهد، والمشهد بعدها: الشرح للمشهد لا لأول أداة تحته
        mine = [k for k in names if k in scenes]
        if text and len(mine) == 1 and mine[0] != names[0]:
            scenes[mine[0]][0] = (text + ' ' + scenes[mine[0]][0]).strip()
            if names[0] in defs: defs[names[0]][0] = defs[names[0]][0].replace(text, '').strip()
    return Box(defs=defs, scenes=scenes, records=records, uses={y.split(' as ')[-1].strip(): (u, y.split(' as ')[0].strip()) for x, u in IMPORT.findall(src) for y in x.split(',') if y.strip() and not y.strip().startswith('type ')})


def sketches():
    """{اسم الرسمة: ما كُتب في الكود عمّا رُسم فيها}: شرح المشهد وتعليقاته ولافتاته، ثم أسماء الأدوات التي يستعملها (قطة، فانوس، بابا بوجه …)."""
    units, out = {}, {}
    for f in sorted((ROOT / 'motion/src/family').glob('*.ts')):
        if f.stem in FIXED: continue
        try: units[f.stem] = module(f.read_text(encoding='utf-8'))
        except (OSError, ValueError): continue

    @functools.lru_cache(None)
    def calls(unit, body):
        u = units[unit]; code = re.sub(r"'(?:\\.|[^'\\\n])*'|//[^\n]*", '', body); names = re.findall(r'(?<![\w$.\'"])([A-Za-z_$][\w$]*)(\(?)', code); used_ = {q for q, call in names if call}
        # اسم عُرّف داخل المشهد نفسه يحجب الأداة التي بالاسم ذاته: front قد تكون واجهة محلّ، وقد تكون مقدّمة ثلاجة
        inside = set(re.findall(r'(?<![\w$])([\w$]+) =(?!=)', code)) | {y for a, b in re.findall(r'\{([^{}()]*)\} = |\(([^()]*)\) =>', code) for y in re.findall(r'(?<![\w$])([\w$]+)(?= ?[,:=?]|$)', a or b)}
        made = set(re.findall(r'(?<![\w$])([\w$]+) = (?:\([^()]*\)|[\w$]+)(?:: ?\w+)? =>', code)); free = dict.fromkeys(q for q, _ in names if q not in inside or q in used_ - made)
        return tuple((unit, q) if q in u.defs else u.uses[q] for q in free if q in u.defs or q in u.uses and u.uses[q][0] in units and u.uses[q][1] in units[u.uses[q][0]].defs)

    def reach(unit, body):
        seen, todo = {}, list(calls(unit, body))
        while todo:
            k = todo.pop(0)
            if k in seen: continue
            seen[k] = 1; todo += calls(k[0], units[k[0]].defs[k[1]][1])
        return seen
    for name, u in units.items():
        for k, (doc, body) in u.scenes.items():
            said = [a or b for a, b in SAYS.findall(doc)] + [a or b for a, b in SAYS.findall(body)]
            tools, kit = [], set()
            for m, q in reach(name, body):
                if VALUE.match(units[m].defs[q][1]): continue
                if units[m].defs[q][0].strip() and len(units[m].defs[q][1]) > 150: kit.add((m, q))
                d = SAYS.findall(units[m].defs[q][0])
                tools.append(re.split(r'[:.؛]', (d[-1][0] or d[-1][1]).strip(' *─═'))[0][:70] if d else ' '.join(re.findall('[A-Z]?[a-z]+|[A-Z]{3,}', q)).lower())
            said = [x for x in re.split(r'[.،؛:]|[─═*]+', ' . '.join(said)) if not CRAFT.search(plain(x))]; tools = [x for x in tools if not CRAFT.search(plain(x)) and x not in ('mirror', 'wave', 'waves', 'ghost', 'crown')]
            out[k] = Box(unit=name, doc=' '.join(a or b for a, b in SAYS.findall(doc)).strip(), said=re.sub(r'\s+', ' ', ' . '.join(said)).strip(), signs=' . '.join(x for _, a, _, b in LABEL.findall(body) for x in (a, b)), tools=tools, kit=kit)
    return out, units


def works(all_films, twins=TWINS):
    """الأعمال: كل حكاية مرة واحدة بكل نسخها. لكل مشروع نسخته الأحدث بالعربية، وهي التي تُقارَن."""
    groups, out = collections.defaultdict(list), []
    for f in all_films: groups[f.project, f.base].append(f)
    for (p, base), fs in sorted(groups.items()):
        main, arts = max(fs, key=lambda f: (not f.en, f.take, f.video)), {s.art for f in fs for s in f.scenes if s.art}
        w = None
        for t in twins:
            if p in t: w = next((o for o in out if p not in o.mains and t & set(o.mains) and (o.base == base or arts and o.arts and len(arts & o.arts) >= SHARED * min(len(arts), len(o.arts)))), None)
        if not w: w = Box(base=base, mains={}, films=[], arts=set()); out.append(w)
        w.mains[p] = main; w.films += fs; w.arts |= arts
    for w in out:
        w.main = next(iter(w.mains.values())); w.at, w.born = max(f.at for f in w.films), min(f.born for f in w.films); w.date = w.at[:10]; w.done = any(f.done for f in w.films); w.projects = tuple(w.mains); w.screen = w.done and not w.arts
        mine = {s.art for s in w.main.scenes}; w.scenes = w.main.scenes + [s for f in list(w.mains.values())[1:] for s in f.scenes if s.art and s.art not in mine]
        w.where = ' و'.join(map(called, w.projects)); w.title = next((s.title for s in w.main.scenes if s.title), w.base); w.key = w.projects[0] + '/' + w.base
    return out


def pictures():
    """الصور المسلَّمة: نصّها البديل، ووصف مصمّمها، ثم عنوانها في سجلّ الصور إن لم يرد قبله: [المشروع، الاسم، الوصف، التاريخ]. صور الأفلام نفسها (غلاف وكاروسيل) لا تُعدّ مرتين."""
    out = []
    for f in sorted((ROOT / 'studio-state').glob('*/posts/*.json')):
        d = load(f, {})
        if not isinstance(d, dict) or d.get('kind') != 'image' or d.get('lang') == 'en': continue
        alt = next((x.get('alt') for x in (d.get('platforms') or {}).values() if isinstance(x, dict) and x.get('alt')), '')
        out.append(Box(project=f.parts[-3], name=d.get('item') or f.stem, text=' . '.join([str((d.get('cover') or {}).get('title') or ''), alt]), date=str(d.get('updatedAt') or day(f))[:10]))
    for f in sorted((ROOT / 'studio-state').glob('*/work/*.json')):
        d = load(f, {}) if re.search('stills|images', f.name) else {}
        if isinstance(d, dict) and d.get('action'): out.append(Box(project=f.parts[-3], name=d.get('title') or f.stem, text=f"{d.get('title') or ''} . {d['action']}", date=str(d.get('at') or day(f))[:10]))
    said = plain(' . '.join(x.text for x in out)); rows = load(ROOT / 'studio-state/images.json', [])
    for x in rows if isinstance(rows, list) else []:
        title = str(x.get('title') or '') if isinstance(x, dict) and x.get('kind') in ('poster', 'story', 'explainer') and x.get('lang') != 'en' else ''
        if re.search('[ء-ي]', title) and plain(title) not in said: said += ' . ' + plain(title); out.append(Box(project=x.get('project') or '', name=f'«{title}»', text=title, date=''))
    return out


def bank():
    """بنك الأفكار: كل فكرة مسجّلة بعنوانها وزاويتها ودليلها."""
    out = []
    for f in sorted((ROOT / 'studio-state').glob('*/production.json')):
        if f.parts[-2] in SKIP: continue
        for k, v in ((load(f, {}) or {}).get('ideas') or {}).items():
            if isinstance(v, dict): out.append(Box(project=f.parts[-2], id=k, title=str(v.get('title') or k), text=' . '.join(str(v.get(x) or '') for x in ('title', 'angle')), date=str(v.get('at') or '')[:10]))
    import together
    for k, c in (together.table()['claims'].items() if together.on() else ()):      # ما يعمل عليه عامل آخر الآن ولم يصل إلى البنك بعد
        if c['by'] != together.me() and c.get('what'): out.append(Box(project=k.split('/')[0], id=k.split('/')[1], title=f"{c['what'][:60]} (بيد {c['by']} الآن)", text=c['what'], date=c['at'][:10]))
    return out


# ───────────────────────── الصيغ: كيف نفتتح ونعنون ونختم ─────────────────────────
# تُقاس على النصّ بعد plain(): بلا تشكيل، والهمزة ألف، والتاء المربوطة هاء.
FORMS = [(name, re.compile(rx)) for name, rx in (
    ('حتى فلان …', r'^و?حتي '),
    ('كذا، مو كذا', r'[،,·] ?(?:مو|مش|موب|لا(?! (?:احد|حدا|شي))|ليس|بس مو) |^(?!(?:انا|انت\w*|انتي|هو|هي|هاد\w*|هذا|هذي|هاي|نحنا|احنا) ).*(?<=\w) (?:مو|مش) \w+$'),      # «المنشفة مو ليفة» صيغة، و«أنا مو موجود» جملة عادية
    ('كل … / لكل …', r'^و?(?:ل?كل) '),
    ('أخيراً، …', r'(?:^|، ?)اخيرا'),
    ('تصبح على خير', r'تصبح\w* علي خير'),
    ('كذا صار كذا', r'^(?!.*[؟?]).*(?:^| )(?:صار|صارت|صاروا|صرنا) '),
    ('عدد + شيء (ثلاثة أسئلة)', r'^(?:ال)?(?:[0-9٠-٩]+|اثن\w+|ثلاث\w*|تلات\w*|تلت|اربع\w*|خمس\w*|ست|سته|سبع\w*|عشر\w*|ميه|الف) (?!و?[0-9٠-٩]|مبروك|شكر|عمر|(?:ال|بال|عال)?(?:صبح|ظهر|عصر|مغرب|عشا|ليل|فجر)\b)'),
    ('… واحد / وحدة', r'(?:^| )(?:واحد|واحده|وحده)[.!]?$'),
    ('مبروك …', r'^مبروك'),
    ('ولا …', r'^ولا '),
    ('سؤال وحده', r'^[^؟?]+[؟?]$'),
    ('سؤال ثم جوابه', r'[؟?] ?\w.*[^؟?]$'),
    ('جملة. وجملة', r'\w\. ?و\w'),
    ('بلا / بدون …', r'(?:^| )(?:بلا|بدون|من غير|ببلاش) ?'),
    ('أول … / آخر …', r'^(?:ال)?(?:اول|اخر) '),
    ('خلّ / خلّي …', r'^خل(?:ي|وا|ها|يها|يه|وها)? '),
    ('اسأل / لا تسأل …', r'^(?:لا )?(?:ت|ا)سال'),
    ('ما … (نفي)', r'^ما '),
    ('لا … (نهي أو نفي)', r'^لا '),
    ('مهمة اليوم / شغل اليوم', r'^(?:مهمه|شغل|خطوه) اليوم'),
    ('الحمد لله على السلامة / مع السلامة', r'علي السلامه|مع السلامه'),
    ('يا فلان', r'(?:^| )يا (?!هلا|سلام|ريت|رب\b|عيني)\w+'),
)]
CLOSES = [(name, re.compile(rx)) for name, rx in (
    ('الليلة / اليوم، افعل كذا', r'(?:^|[.،؟!] *)(?:الليله|اليوم|هالخميس|بكره?ا? الصبح)[،, ]|\w (?:اليوم|الليله)[.،؟]'),
    ('المرة الجاية …', r'(?:^|[.،؟!] *)(?:ال\w+|قبل ال\w+) الجاي'),
    ('لا تسأل كذا. اسأل كذا', r'لا تسال\w* .*اسال'),
    ('هذا عليك، وهذا علينا', r'علي(?:ك|كي|ج)[،,].*علينا|، والباقي '),
    ('خلّ كذا …', r'(?:^|[.،؟!] *)و?خل(?:ي|ه|ها|ك|يها)? '),
    ('افتح كذا', r'(?:^|[.،؟!] *)(?:و|وانت )?افتحي? '),
    ('جرّب كذا', r'(?:^|[.،؟!] *)و?جربي? '),
    ('شوف كذا', r'(?:^|[.،؟!] *)و?شوفي? '),
    ('اقرأ / راجع كذا', r'(?:^|[.،؟!] *)و?(?:اقرا|راجع)ي? '),
    ('ابدأ من كذا', r'(?:^|[.،؟!] *)و?(?:ابدا|بلشي?) '),
    ('اطلبي / اختاري من كذا', r'(?:^|[.،؟!] *)و?(?:اطلب|اختار|اختر|احجز|جدد)(?:ي|يه|يهم)? '),
    ('جهّز / اربط / سجّل كذا', r'(?:^|[.،؟!] *)و?(?:جهز|اربط|سجل|اكتب)ي? '),
)]
ASKING = [(name, set(words.split())) for name, words in (('كم', 'كم بكم قديش'), ('ليش', 'ليش ليه لماذا'), ('وين', 'وين وينه وينك اين فين منين'), ('مين', 'مين منو'), ('أي', 'اي ايهم'), ('وش / شو', 'وش شو شنو ايش ماذا وشو'), ('كيف', 'كيف شلون'), ('متى', 'متي ايمتي امتي'))]


def forms(text, table=FORMS):
    t = plain(text).strip(); return [name for name, rx in table if rx.search(t)]


def opening(line):
    """أول ما يُسمع: (كلمة السؤال، شكل الافتتاحية، أول كلمتين). «مطبخك مقلوب. وين الملعقة؟» ← (وين، جملة ثم سؤال، مطبخك مقلوب)."""
    parts = [x.strip() for x in re.findall(r'[^.؟?!]+[.؟?!]*', plain(line)) if TOKEN.search(x)][:3]
    asked = next((i for i, x in enumerate(parts) if x[-1] in '؟?'), None); words = tokens(line)[:2]
    if asked is None: return Box(ask='', shape='بلا سؤال', words=words)
    ts = tokens(parts[asked]); hit = next((name for t in ts for name, ws in ASKING if t in ws or t[1:] in ws and t[0] in 'وفبل'), 'نعم أو لا')
    two = asked + 1 < len(parts) and parts[asked + 1][-1] in '؟?'
    return Box(ask=hit, shape='جملة ثم سؤال' if asked else 'سؤالان متتاليان' if two else 'سؤال من أول كلمة', words=words)


class Studio:
    """كل ما عندنا في مكان واحد: الأعمال بمشاهدها، وماذا رُسم وقيل في كل مشهد، وكم يشبه عمل عملاً."""

    def __init__(self):
        extra = load(ROOT / 'studio-state/studio-overview/alike.json', {}) or {}
        self.twins = TWINS + [set(x) for x in extra.get('twins') or []]; self.films = films(); self.works = works(self.films, self.twins); self.art, self.units = sketches()
        spoken = [x for f in self.films for s in f.scenes for x in (s.title, s.line)]
        self.book = Dictionary(extra, owned(spoken + [x for a in self.art.values() for x in (a.said, a.signs, ' . '.join(a.tools))]))
        self.english = {t for x in spoken + [a.signs for a in self.art.values()] for t in tokens(x) if t.isascii() and t.isalpha() and len(t) > 2} | {t for c in self.book.all.values() for w in c.words for t in tokens(w) if t.isascii() and len(t) > 2}
        known = {t for x in spoken for t in tokens(x)}; self.known, self.stem, self.memo = known | {t[2:] for t in known if t.startswith('ال') and len(t) > 4}, {}, {}; self.fresh = ()
        self.look = {plain(w): w for x in spoken for w in re.findall(r'[^\W\d_]+', MARKS.sub('', x))}

    # ── ماذا في المشهد ──
    def split(self, name):
        """camelarrival ← camel arrival. اسم المشهد يقول أحياناً ما لا يقوله شرحه."""
        best = [''] + [None] * len(name)
        for j in range(1, len(name) + 1):
            ways = [best[i] + ' ' + name[i:j] for i in range(j) if best[i] is not None and (name[i:j] in self.english or name[i:j] in ('to', 'my', 'in', 'on', 'of', 'at', 'up', 'no', 'it', 'is', 'a', 'so'))]
            best[j] = min(ways, key=lambda w: w.count(' '), default=None)
        return (best[-1] or '').strip()

    def seen(self, s):
        """{المفهوم: مكانه}. «بطل»: في اسم المشهد أو شرحه أو عنوانه، أو قيل ورُسم معاً. «خلفية»: رُسم فقط. «كلام»: قيل فقط."""
        k = id(s)
        if k not in self.memo:
            a, find = self.art.get(s.art), self.book.find
            brief = s.brief.split(); said, head = find(s.line), find(s.title) | find(' . '.join([a.doc, self.split(s.art)]) if a else ' '.join(brief[:LEAD]), True)
            back = find(' . '.join([a.said, a.signs, *a.tools]) if a else ' '.join(brief[LEAD:]), True)      # وصف طويل لمشهد لم يُرسم: أوله بطله، والباقي حوله
            self.memo[k] = (s, {c: 'بطل' if c in head or c in said and c in back else 'خلفية' if c in back else 'كلام' for c in (*head, *back, *said)})
        return self.memo[k][1]

    def tally(self, w):
        """{المفهوم: عدد المشاهد التي يُرى فيها}. المذكور في الكلام وحده لا يُحسب."""
        return collections.Counter(c for s in w.scenes for c, where in self.seen(s).items() if where != 'كلام')

    def leads(self, w):
        """أبطال العمل: ما كان بطلاً في مشهد، أو شخصية أو مكان رافق ثلاثة مشاهد. وفيلم لقطات الشاشة بلا أبطال: «المفتاح» فيه زرّ."""
        n = {} if getattr(w, 'screen', False) else self.tally(w); return {c: n[c] for c in n if n[c] > 2 and c.kind in ALONG or any(self.seen(s).get(c) == 'بطل' for s in w.scenes)}

    def words(self, texts):
        """كلمات النصّ بأصل واحد لكل كلمة («عميلك» و«والعميل» ← عميل): أقصر أصل ورد وحده في نصوصنا."""
        out = collections.Counter()
        for x in texts:
            for t in tokens(x):
                if len(t) < 3 or t[0] in '0123456789٠١٢٣٤٥٦٧٨٩': continue
                if t not in self.stem:
                    own = [r for _, r in roots(t) if len(r) > 2]; pool = self.known if any(r in self.known for r in own) else self.fresh      # كلمة لم نقلها قطّ: أصلها من الأفكار الجديدة نفسها
                    self.stem[t] = min((r for r in own if r == t or r in pool), key=len, default=t)
                out[self.stem[t]] += 1
        return out

    images, ideas = functools.cached_property(lambda self: pictures()), functools.cached_property(lambda self: bank())      # تُقرأ الملفات مرة واحدة في كل أمر

    @functools.cached_property
    def heads(self):
        """عناوين الصور المسلَّمة: [(الصورة، عنوانها، كلماته بأصولها)]، ومعها ندرة الكلمة بينها. البوست وستوريه عنوان واحد."""
        rows, at = {}, collections.defaultdict(set)
        for x in self.images:
            title = x.text.split(' . ')[0].strip(' «»')
            if title: rows.setdefault((x.project, plain(title)), (x, title, self.stems(title)))
        for i, (_, _, words) in enumerate(rows.values()):
            for r in set().union(*words): at[r].add(i)
        return list(rows.values()), lambda w: math.log((len(rows) + 1) / (len(set().union(*(at[r] for r in w if r in at))) + .5))

    @staticmethod
    def stems(text):
        """كلمات النصّ، كل كلمة بكل ما قد يكون أصلها: «والأرنب» و«الأرنب» يلتقيان في «أرنب» وإن لم يردا في فيلم."""
        return list({frozenset(r for _, r in roots(t) if len(r) > 2) or frozenset([t]) for t in tokens(text) if len(t) > 2 and not t[0].isdigit()})

    def said(self, text, name=''):
        """الصور التي سبق أن قال عنوانها هذه الفكرة: [(الدرجة، الصورة، العنوان)] من الأقرب. الدرجة: كم من العنوان في الفكرة، وكم من الفكرة في العنوان."""
        rows, rare = self.heads; words = self.stems(text); mine, whole, out = set().union(*words), sum(map(rare, words)) or 1, []
        for x, title, said in rows:
            both = [w for w in said if w & mine]
            if len(both) < 2 or name and x.name == name: continue
            weight = sum(map(rare, both)); cover = weight / sum(map(rare, said))
            out.append((cover if len(both) > 2 and weight >= HEAVY else math.sqrt(cover * min(1, weight / whole)), x, title))      # عنوان كامل داخل وصف طويل يبقى العنوان نفسه
        return sorted(out, key=lambda r: -r[0])

    @functools.cached_property
    def loose(self):
        """{رسمة لا يعرضها فيلم: كل ما كُتب عنها}"""
        linked = {s.art for f in self.films for s in f.scenes}; return {k: ' . '.join([a.doc, a.said, a.signs, self.split(k), *a.tools]) for k, a in self.art.items() if k not in linked}

    @functools.cached_property
    def heard(self):
        """كل كلمة قيلت عندنا بكل أصولها، والفعل بلا ضميره: من «صوته» نعرف «الصوت»، ومن «ينزل» نعرف «ننزل»."""
        got = {r for t in self.known for _, r in roots(t) if len(r) > 2}; return got | {r[1:] for r in got if r[0] in 'يتنا' and len(r) > 3}

    def strange(self, text, known=()):
        """كلمات عربية لم ترد في أفلامنا، كل كلمة مرة وإن تصرّفت: «فرزت» و«فرزته» واحدة. والإنجليزي لا يُقارَن."""
        out, seen = [], {*known, 'بطل', 'بطله', 'بطلان', 'كادر', 'مشهد', 'لقطه'}      # كلام الكاتب عن مشهده ليس من الحكاية
        for w in re.findall(r'[\w\u064b-\u0652]+', text):
            for k in tokens(w)[:1]:
                base = {k, *(r for _, r in roots(k) if len(r) > 2)}; base |= {r[1:] for r in base if r[0] in 'يتنا' and len(r) > 3}
                if len(bare(w)) > 3 and not w.isascii() and not base & (self.heard | seen): out.append(bare(w)); seen |= base
        return out

    def spelt(self, k):
        """الأصل كما يُكتب: خريطه ← خريطة. فإن لم يرد إلا بالـ أُخذ منها."""
        return self.look.get(k) or self.look.get('ال' + k, 'ال' + k)[2:]

    # ── كم يشبه عمل عملاً ──
    def traits(self, w):
        """بصمة العمل: كلماته، وأبطاله، وصيغ عناوينه، وافتتاحيته، وختامه، وترتيب ألوانه، ورسماته."""
        lines = [s.line for s in w.main.scenes if s.line]
        end = ' '.join(x.strip() for x in re.findall(r'[^.؟?!]+[.؟?!]*', lines[-1])[-3:]) if lines else ''
        return Box(words=self.words(x for s in w.main.scenes for x in (s.title, s.line)), tally={c: n for c, n in self.tally(w).items() if c.kind != WORK}, leads=set(self.leads(w)),
                   titles={x: s.title for s in reversed(w.main.scenes) for x in forms(s.title)}, start=opening(lines[0]) if lines else opening(''), first=lines[0] if lines else '',
                   closes=forms(end, CLOSES), end=end, tones=tuple(s.tone for s in w.main.scenes), arts=set(w.arts))

    @functools.cached_property
    def index(self):
        """بصمات كل الأعمال وندرة كل شيء فيها: ما نكرّره دائماً لا يثقل، والنادر المشترك يثقل."""
        T = [self.traits(w) for w in self.works]; count = lambda xs: collections.Counter(x for t in xs for x in t); own, told, size = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter), collections.Counter()
        for w, t in zip(self.works, T):
            say = {c for s in w.main.scenes for c in self.book.find(f'{s.title} . {s.line}')}
            for p in w.projects: own[p].update(set(t.words)); told[p].update(say); size[p] += 1
        # شغل المشروع: ما تذكره سكربتاته في أكثر أفلامه لأنه بضاعته، كالفستان والعرس عند متجر العرائس. والنكتة المتكرّرة ليست منه
        roots_ = lambda c: {r for w in c.words for t in tokens(w)[:1] for _, r in roots(t)}
        trade = {p: {c: roots_(c) for c, n in told[p].items() if size[p] > 2 and n >= .7 * size[p] and c.kind not in ('نكتة', WORK)} for p in size}
        return Box(trade=trade, traits=T, n=max(2, len(T)), drawn=max(2, sum(bool(w.arts) for w in self.works)), words=count(set(t.words) for t in T), props=count(t.tally for w, t in zip(self.works, T) if w.arts),
                   titles=count(t.titles for t in T), starts=count([(t.start.ask, t.start.shape)] for t in T), closes=count(t.closes for t in T), own=own, size=size)

    def weigh(self, t, project='', guest=()):
        """أوزان الكلمات والأبطال. كلمة في كل أفلام المشروع (اسمه مثلاً) لا وزن لها، ولا كلمة لم ترد إلا هنا. guest كلمات فكرة ليست في العدّ بعد."""
        x = self.index; brand = {k for k, n in x.own[project].items() if x.size[project] > 1 and n >= max(2, .6 * x.size[project])}
        w = {k: (1 + math.log(n)) * math.log(x.n / d) for k, n in t.words.items() for d in [x.words[k] + (k in guest)] if d > 1 and x.words[k] <= max(2, x.n * .25) and k not in brand}
        return w, {c: self.rare(c) * (1 if c in t.leads else .35) for c in t.tally}

    def rare(self, c):
        return math.log(max(1.1, self.index.drawn / max(1, self.index.props[c]))) * (.5 if c.kind == QUIET else 1)

    def compare(self, a, b, pa='', pb='', guest=()):
        """درجة الشبه بين بصمتين من ٠ إلى ١، وما اشتركا فيه بالاسم. الأوزان والحدود عُويرت على أزواج حقيقية قُرئت (docs/Alike.md)."""
        x = self.index; (wa, ha), (wb, hb) = self.weigh(a, pa, guest), self.weigh(b, pb if pa == pb or not guest else '', guest); size = lambda v: math.sqrt(sum(k * k for k in v.values())) or 1
        both = [c for c in ha if c in hb]; dull = x.trade.get(pb, {}) if pa in (pb, '') else {}      # فكرة لم يُذكر مشروعها قد تكون لصاحب الفيلم نفسه: شغله ليس دليلاً عليها
        if dull: said = set().union(*dull.values()); (wa, ha), (wb, hb) = [({k: n for k, n in w.items() if k not in said}, {c: n for c, n in h.items() if c not in dull}) for w, h in ((wa, ha), (wb, hb))]
        words = {k: wa[k] * wb[k] for k in wa if k in wb}; topic = sum(words.values()) / size(wa) / size(wb)
        props = {c: self.rare(c) * (1 if c in a.leads and c in b.leads else .35 if c in a.leads or c in b.leads else .1) for c in ha if c in hb}
        for one in TOGETHER:
            for c in sorted((c for c in props if c.name in one), key=lambda c: -ha[c] * hb[c])[1:]: del props[c]
        cast = sum(ha[c] * hb[c] for c in props) / size(ha) / size(hb) * min(1, sum(props.values()) / 8) * min(1, CROWD / (math.sqrt(len(a.leads) * len(b.leads)) or 1))
        same, f = [], 0
        for k in a.titles:
            if k in b.titles: f += .5 * math.log(x.n / max(1, x.titles[k])); same.append(('عنوان', k, a.titles[k], b.titles[k]))
        if a.start.ask and (a.start.ask, a.start.shape) == (b.start.ask, b.start.shape): f += .6 * math.log(x.n / max(1, x.starts[a.start.ask, a.start.shape])); same.append(('افتتاحية', 'سؤال «' + a.start.ask + '»، ' + a.start.shape, a.first, b.first))
        if len(a.start.words) == 2 and a.start.words == b.start.words: f += 3; same.append(('أول كلمتين', ' '.join(a.start.words), a.first, b.first))
        for k in a.closes:
            if k in b.closes: f += .6 * math.log(x.n / max(1, x.closes[k])); same.append(('ختام', k, a.end, b.end))
        if len(a.tones) > 5 and len(set(a.tones)) > 2 and a.tones == b.tones: f += 2; same.append(('ألوان', 'ترتيب ألوان المشاهد نفسه', '', ''))
        arts = a.arts & b.arts; art = min(1, 1.5 * len(arts) / max(1, min(len(a.arts), len(b.arts))))
        score = 1 - (1 - .85 * min(1, topic / .42)) * (1 - .75 * min(1, cast / .45)) * (1 - .35 * min(1, f / 7)) * (1 - .8 * art)
        return Box(score=score, topic=topic, cast=cast, form=f, same=same, arts=arts, both=both, words=sorted(words, key=words.get, reverse=True), rare=[k for k in words if x.words[k] <= max(2, .1 * x.n)], props=sorted((c for c in props if c in a.leads or c in b.leads), key=props.get, reverse=True))

    def near(self, t, project='', skip=(), guest=()):
        """الأعمال من الأقرب إلى الأبعد: [(الشبه، العمل)]"""
        out = [(self.compare(t, o, project, w.projects[0], guest), w) for w, o in zip(self.works, self.index.traits) if w not in skip]
        return sorted(out, key=lambda p: -p[0].score)

    def find(self, project, video):
        """العمل الذي فيه هذا الفيلم، والنسخة العربية التي تُقارَن."""
        return next((w for w in self.works if any(f.project == project and f.video == video for f in w.films)), None)


# ───────────────────────── الكلام مع الكاتب ─────────────────────────
TIRED, SEEN = 6, 3      # بطل في ٦ أعمال فأكثر «متعب»، وفي ٣ «مألوف». نصف مفاهيمنا في عمل أو اثنين فقط
SAID, NEARLY, HEAVY = .55, .38, 12      # عنوان صورة مسلَّمة تقوله الفكرة: فوق الأولى «سبق عملها»، وبينهما «افتحه قبل الكتابة». عُويرت على ٤٦٩ فكرة من قوائمنا القديمة
CLOSE, KIN = .68, .5    # درجة الشبه: فوق الأولى «قريب»، وبينهما «قرابة». عُشر أعمالنا أقرب جارٍ له فوق ٠٫٦٨، ونصفها فوق ٠٫٥٣
DIGITS = str.maketrans('0123456789.%', '٠١٢٣٤٥٦٧٨٩٫٪')
COUNT = {'فيلم': ('فيلم واحد', 'فيلمان', 'أفلام', 'فيلماً', 'فيلم'), 'مشهد': ('مشهد واحد', 'مشهدان', 'مشاهد', 'مشهداً', 'مشهد'), 'صورة': ('صورة واحدة', 'صورتان', 'صور', 'صورة', 'صورة'),
         'فكرة': ('فكرة واحدة', 'فكرتان', 'أفكار', 'فكرة', 'فكرة'), 'زوج': ('زوج واحد', 'زوجان', 'أزواج', 'زوجاً', 'زوج'), 'رسمة': ('رسمة واحدة', 'رسمتان', 'رسمات', 'رسمة', 'رسمة'),
         'مشروع': ('مشروع واحد', 'مشروعان', 'مشاريع', 'مشروعاً', 'مشروع'), 'علامة': ('علامة واحدة', 'علامتان', 'علامات', 'علامة', 'علامة')}


def ar(x):
    return str(x).translate(DIGITS)


def many(n, what='فيلم', oblique=False):
    """فيلم واحد، فيلمان، ٣ أفلام، ١١ فيلماً، ١٠٠ فيلم"""
    one, two, few, lots, hundred = COUNT[what]
    return one if n == 1 else (two[:-2] + 'ين' if oblique else two) if n == 2 else f'{ar(n)} {few if 3 <= n % 100 <= 10 else hundred if n % 100 < 3 else lots}'


def short(text, n=70):
    text = re.sub(r'\s+', ' ', MARKS.sub('', str(text or ''))).strip(' .·'); return text if len(text) <= n else text[:n].rsplit(' ', 1)[0] + ' …'


def spread(ws, top=4):
    """لنوميا شات ٣، روبك سوريا ٢، … و٩ مشاريع أخرى"""
    rows = collections.Counter(w if isinstance(w, str) else w.where for w in ws).most_common(); rest = len(rows) - top
    return '، '.join(f'{k} {ar(n)}' for k, n in rows[:top + (rest == 1)]) + (f'، و{many(rest, "مشروع")} {"آخران" if rest == 2 else "أخرى" if rest < 11 else "آخر"}' if rest > 1 else '')


def level(n, seen=0):
    return 'متعب' if n >= TIRED else 'مألوف' if n >= SEEN else 'نادر عندنا' if n else 'خلفية فقط' if seen else 'جديد'


def fresh(studio, kind, most=8):
    """من الباب نفسه: ما لم يرد عندنا في كلام ولا رسم ولا صورة، ثم ما ظهر في الخلفية وحدها."""
    used = {c for w in studio.works for c in studio.leads(w)}; idle = [c for c in studio.book.all.values() if c.kind == kind and c not in used]
    seen = {c for c in idle if any(hits(studio, c)[k] for k in (0, 1, 3))}
    never, behind = [[c.name for c in idle if (c in seen) == way][:most] for way in (False, True)]
    return [f'{say}: {"، ".join(names)}' for say, names in (('لم يرد قط', never), ('في الخلفية فقط', behind)) if names]


def hits(studio, c):
    """أين ظهر المفهوم: [(العمل، بطل؟، مشاهده)] من الأحدث، والصور، والأفكار."""
    out = []
    for w in studio.works:
        at = [(s, where) for s in w.scenes for where in [studio.seen(s).get(c)] if where and where != 'كلام']
        if at: out.append((w, c in studio.leads(w), at))
    look = lambda xs: [x for x in xs if c in studio.book.find(x.text)]; loose = [k for k, about in studio.loose.items() if c in studio.book.find(about, True)]
    return sorted(out, key=lambda h: h[0].at, reverse=True), look(studio.images), look(studio.ideas), loose


ADVICE = {'متعب': 'خذ غيره هذه المرة، أو أعطه دوراً لم يلعبه في المشاهد التي فوق.', 'مألوف': 'يصلح إن اختلفت النكتة عن المشاهد التي فوق.', 'نادر عندنا': 'يصلح. انظر المشاهد التي فوق حتى لا تعود النكتة نفسها.', 'خلفية فقط': 'لم يكن بطلاً عندنا بعد. يصلح.', 'جديد': 'لم نستعمله. خذه.'}


def used(studio, words, full=False):
    """used: كل فيلم ومشهد فيه هذا، مجموعاً بالمشروع."""
    asked, raw, out = {}, [], []
    for w in filter(tokens, words):
        got = studio.book.ask(w)
        if len(got) == 1 and got[0].name == w and got[0].words == [w]: raw.append(w)
        else: asked.update(dict.fromkeys(got))
    if raw:      # كلمات ليست في القاموس: تُفهم مرادفات لشيء واحد
        c = studio.book.add(raw[0], 'شيء', raw); studio.memo.clear()
        for w in raw[1:]: studio.book.all.pop(w, None)
        studio.english |= {t for w in raw for t in tokens(w) if t.isascii() and len(t) > 2}      # «chalk» تُعرف الآن داخل chalklines
        asked[c] = None
    for c in asked:
        films_, images, ideas, loose = hits(studio, c); hero = [h for h in films_ if h[1]]; scenes = sum(len(h[2]) for h in films_)
        rank = level(len(hero), len(films_) + len(loose) + len(images)); head = f'«{c.name}» · {rank}'
        if not films_ and not images and not loose: head += ' · لم يظهر في أي فيلم أو صورة'
        else:
            screens = sum(h[0].screen for h in films_); behind = len(films_) - len(hero) - screens
            says = [f'{x} {many(n, oblique=True)}{y}' for x, n, y in (('بطل في', len(hero), ''), ('في خلفية', behind, ''), ('مذكور في', screens, ' لقطات شاشة')) if n]; head += ' · ' + '، و'.join(says) if says else ''
            if films_: head += f' · {many(scenes, "مشهد")} · آخرها {ar(films_[0][0].date)}'
        out += [head, f'   أبحث عن: {"، ".join(x.lstrip("=?") for x in c.words[:12])}']
        if c.name in UNSAID: out.append('   انتبه: الواقع أكثر من هذا العدد. الرسّام نادراً ما يكتب أن للغرض وجهاً أو رجلين.')
        if plain(c.name) in studio.book.notes: out.append(f'   ملاحظة: {studio.book.notes[plain(c.name)][1]}')
        groups = collections.defaultdict(list)
        for h in films_: groups[h[0].where].append(h)
        for where, hs in sorted(groups.items(), key=lambda g: -len(g[1])):
            out.append(f'\n   {where} · {many(len(hs))}')
            for w, lead, at in hs if full else hs[:6]:
                strong = lead and [s for s, x in at if x == 'بطل'] or [s for s, _ in at]; rest = len(at) - len(strong)
                say = f'{w.base} · {ar(w.date)} · ' + ('' if lead else 'لقطات شاشة · ' if w.screen else 'خلفية · ') + ('المشهد ' if len(strong) == 1 else 'المشاهد ') + '، '.join(ar(s.n + 1) for s in strong[:6]) + (' …' if len(strong) > 6 else '') + (f'، وخلفية في {many(rest, "مشهد", True)}' if rest else '')
                title = next((s for s in strong if s.title), None); out.append('     ' + say + (f' · «{short(title.title, 50)}»' + (f' ({title.art})' if title.art else '') if title and (lead or w.screen) else ''))
            if len(hs) > 6 and not full: out.append(f'     و{many(len(hs) - 6)} أقدم (‎--all يعرضها كلها)')
        if images: out.append('\n   في الصور · ' + '، '.join(f'{short(x.name, 40)} ({called(x.project)})' for x in images[:8]) + (' …' if len(images) > 8 else ''))
        if loose: out.append(('' if images else '\n') + '   في رسمات خارج الأفلام (صور، أو مشاهد لم تدخل فيلماً) · ' + '، '.join(loose[:8]) + (' …' if len(loose) > 8 else ''))
        if ideas: out.append(('' if images or loose else '\n') + '   في بنك الأفكار · ' + '، '.join(f'{x.id} ({called(x.project)})' for x in ideas[:8]) + (' …' if len(ideas) > 8 else ''))
        out.append('\n   النصيحة: ' + ADVICE[rank]); other = fresh(studio, c.kind) if c.kind not in (WORK, QUIET) and len(hero) >= SEEN else []
        if other: out.append(f'   وفي بابه ({KINDS[c.kind]}) · ' + ' · '.join(other))
        out.append('')
    return '\n'.join(out).rstrip()


def shares(studio, r, limit=8):
    """ما يشترك فيه فيلمان، بالاسم."""
    out = []
    if r.arts: out.append(f'الرسمة نفسها في {many(len(r.arts), "مشهد", True)}: {"، ".join(sorted(r.arts)[:5])}')
    if r.topic >= .2: out.append(('الموضوع نفسه تقريباً: ' if r.topic >= .35 else 'موضوع قريب: ') + '، '.join(map(studio.spelt, r.words[:6])))
    if r.props: out.append('أبطال وأغراض ونكات: ' + '، '.join(c.name for c in r.props[:limit]) + (' وغيرها' if len(r.props) > limit else ''))
    for kind, name, a, b in r.same:
        out.append(f'{kind}: {name}' + (f' ← «{short(a, 38)}» و«{short(b, 38)}»' if a and kind == 'عنوان' else ''))
    return out or ['كلمات: ' + '، '.join(map(studio.spelt, r.words[:5]))] * bool(r.words)


def verdict(score):
    return 'قريب من عمل عندنا. غيّر شيئاً واحداً على الأقل ممّا يلي قبل الرسم.' if score >= CLOSE else 'بينه وبين عمل عندنا قرابة. الحكاية قد تكون مختلفة، والقائمة تقول أين يلتقيان.' if score >= KIN else 'لا يشبه عملاً بعينه. المشترك من النوع العادي.'


def film(studio, project, video, top=4):
    """film: أقرب الأعمال إلى هذا الفيلم وماذا يشتركان فيه."""
    w = studio.find(project, video)
    if not w: return f'لم أجد {project}/{video} بين السكربتات. الموجود في هذا المشروع: ' + ('، '.join(sorted({f.base for f in studio.films if f.project == project})) or 'لا شيء')
    t, out = studio.index.traits[studio.works.index(w)], [f'{w.where} · {w.base} · «{short(w.title, 60)}»']
    kin = [f for f in w.films if (f.project, f.video) != (project, video)]
    if kin: out.append(f'   (نسخه الأخرى من العمل نفسه ولا تُحسب: {"، ".join((called(f.project) + "/" if f.project != project else "") + f.video for f in kin)})')
    near = studio.near(t, w.projects[0], [w]); best = near[0][0].score if near else 0
    out.append('الحكم: ' + verdict(best) if near else 'الحكم: لا عمل آخر أقارنه به بعد.')
    for r, o in [p for p in near[:top] if p[0].score >= .3] or near[:1]:
        out.append(f'\n{ar(round(100 * r.score))}% · {o.where} · {o.base} · {ar(o.date)} · «{short(o.title, 50)}»'); out += ['   ' + x for x in shares(studio, r)]
    own = studio.index.trade.get(w.projects[0], {})
    tired_ = [(c, n) for c in t.leads if c.kind not in (WORK, QUIET) and c not in own for n in [sum(c in x.leads for x in studio.index.traits)] if n >= TIRED]
    if tired_: out.append('\nفيه ممّا تعب عندنا: ' + '، '.join(f'{c.name} (بطل في {ar(n)})' for c, n in sorted(tired_, key=lambda x: (-x[1], x[0].name))))
    if own.keys() & t.tally.keys(): out.append('شغل المشروع نفسه، لا يُعدّ تكراراً: ' + '، '.join(sorted(c.name for c in own if c in t.tally)))
    T = thumbs(studio); todo = {a: x for a, x in T.items() if x.work is w and not x.file.is_file()}
    try:
        if todo: numbers(); draw(studio, todo, 20)       # رسمات هذا الفيلم وحده، ثوانٍ قليلة
        like = [p for p in looks(studio) if p.score >= LOOK[0] and w in (p.wa, p.wb) and not set(p.wa.projects) & set(p.wb.projects)] if w.arts else []
    except ImportError: like = []
    if like: out.append('\nرسمات عند غيره بشكل قريب (يصدق في نحو ٨ من كل ١٠، فانظر)'); out += [f'   {a} ↔ {place(T, b)}' for p in like[:6] for a, b in [(p.a, p.b) if p.wa is w else (p.b, p.a)]]
    return '\n'.join(out)


def tired(studio, last=0):
    """tired: ما تعب عندنا، من الأكثر إلى الأقل، ليتجنّبه الكاتب التالي."""
    ws = sorted(studio.works, key=lambda w: w.born, reverse=True)      # عمر العمل من أول نسخة له: ترجمته المتأخّرة لا تجعله جديداً
    if last: ws = ws[:last]
    if not ws: return 'لا أفلام بعد، فلا شيء متعب.'
    pairs = [(w, t) for w, t in zip(studio.works, studio.index.traits) if w in ws]; drawn = [p for p in pairs if p[0].arts]
    out = [f'ما تكرّر في ' + (f'أحدث {ar(len(ws))} عملاً' if last else 'كل ما عندنا') + f' · {many(len(ws))}، منها {ar(len(drawn))} مرسومة. النسخ والترجمة ومنصّتا المتاجر تُعدّ عملاً واحداً.']

    def table(title, rows, n, note=''):
        rows = [r for r in rows if len(r[1]) > 1][:n]
        if rows: out.append(f'\n{title}' + (f' ({note})' if note else '')); out.extend(f'{ar(i).rjust(3)} · {name} · {ar(len(own))}{extra} · {spread(own)}' for i, (name, own, extra) in enumerate(rows, 1))

    def by(get, among=pairs):
        d = collections.defaultdict(list)
        for w, t in among:
            for k in dict.fromkeys(get(t)): d[k].append(w)
        return d
    lead, seen = by(lambda t: t.leads), by(lambda t: t.tally)
    more = lambda c: (f' (ويظهر في {ar(len(seen[c]))})' if len(seen[c]) > len(lead[c]) else '') + (' · والواقع أكثر' if c.name in UNSAID else '')
    props = lambda keep: [(c.name, own, more(c)) for c, own in sorted(lead.items(), key=lambda kv: (-len(kv[1]), -len(seen[kv[0]]))) if keep(c)]
    table('أبطال وأغراض ونكات', props(lambda c: c.kind not in (WORK, QUIET)), 25, 'العدد: أعمال كان فيها بطلاً')
    table('لبس وأثاث يعود كثيراً', props(lambda c: c.kind == QUIET), 6)
    table('كلمة السؤال في الافتتاحية', [(f'«{k}»', v, '') for k, v in sorted(by(lambda t: [t.start.ask] if t.start.ask else []).items(), key=lambda kv: -len(kv[1]))], 10)
    table('أول كلمتين', [(f'«{k}»', v, '') for k, v in sorted(by(lambda t: [' '.join(studio.look.get(x, x) for x in t.start.words)] if len(t.start.words) == 2 else []).items(), key=lambda kv: -len(kv[1]))], 10)
    table('شكل الافتتاحية', [(k, v, '') for k, v in sorted(by(lambda t: [t.start.shape]).items(), key=lambda kv: -len(kv[1]))], 4)
    table('ما تذكره الجملة الأولى', [(c.name, v, '') for c, v in sorted(by(lambda t: studio.book.find(t.first)).items(), key=lambda kv: -len(kv[1]))], 5)
    table('صيغ العناوين', [(k, v, '') for k, v in sorted(by(lambda t: t.titles).items(), key=lambda kv: -len(kv[1]))], 12, 'أفلام فيها عنوان بهذه الصيغة')
    asks = [w for w, _ in pairs if any('؟' in x.title for x in w.main.scenes[:1])]
    if len(asks) > 1: out.append(f'   وعنوان المشهد الأول سؤال في {ar(len(asks))} من {ar(len(pairs))}')
    table('صيغ الختام', [(k, v, '') for k, v in sorted(by(lambda t: t.closes).items(), key=lambda kv: -len(kv[1]))], 8)
    rest = [f'{KINDS[k]} · ' + ' · '.join(says) for k in KINDS if k not in (WORK, QUIET) for says in [fresh(studio, k, 12)] if says]
    if rest: out.append('\nما لم يكن بطلاً عندنا (بحسب المكتوب. انظر الرسمات قبل أن تقول «لأول مرة»)'); out += ['   ' + r for r in rest]
    if studio.book.notes: out.append('\nملاحظات كتبها إنسان'); out += [f'   {k}: {v}' for k, v in studio.book.notes.values()]
    return '\n'.join(out)


# حقول تتكلّم عن الفكرة ولا تحكيها: دليلها وخطرها ومدّتها وموعدها. لو قُرئت لصار «دليل المنتج» نكتة مشتركة
NOTE = re.compile(r'id|key|at|file|url|sources?|logo|marks|pics|project|video|tone|art|len|length|for|packs?|proof\w*|risks?|notes?|\w*(?:Note|Evidence|Window)|evidence|condition|publish\w*|readyBy|stage|status|dates?|seen'
                  r'|markets?|rival|until|retestOf|change|kind\w*|lang\w*|why|when|moment|season\w*|twin|testBefore\w*|freshness|order|cta\w*|checked\w*|alike')
LISTS = ('ideas', 'films', 'chosen', 'reserve', 'posters', 'bank', 'posterBank')      # قوائم الأفكار في ملف الكاتب. أولها هو الأصل، والباقي يُذكر منه ما يستحقّ


def texts(d):
    """كل نصّ يحكي الفكرة، وأوله جملتها الأولى. ملاحظات الكاتب عنها ليست منها."""
    if isinstance(d, str): return [d] if len(d.split()) > 1 or re.search('[ء-ي]', d) else []
    if isinstance(d, dict): return [x for k, v in sorted(d.items(), key=lambda p: (p[0] != 'hook', p[0] != 'title')) if not NOTE.fullmatch(k) for x in texts(v)]
    return [x for v in d for x in texts(v)] if isinstance(d, list) else []


def read_ideas(given):
    """الفكرة نصّ، أو ملف JSON: فكرة واحدة، أو قائمة، أو بنك أفكار، أو سكربت بمشاهده، أو ملف كاتب فيه أفلام وبوسترات. [Box: name, scenes, project, src: من أي ملف، side: من قائمة جانبية]"""
    path = pathlib.Path(given)
    try: d = json.loads(path.read_text(encoding='utf-8')) if given.endswith('.json') else path.read_text(encoding='utf-8') if len(given) < 300 and path.is_file() else given
    except FileNotFoundError: raise SystemExit(f'لا يوجد ملف بهذا الاسم: {given}')
    except (OSError, ValueError) as e: raise SystemExit(f'الملف {given} ليس JSON سليماً: {e}')
    src, owner = path.stem if given.endswith('.json') else '', d.get('project') or '' if isinstance(d, dict) else ''; out = []
    for i, part in enumerate([d[k] for k in LISTS if isinstance(d.get(k), (dict, list)) and d[k]] or [d] if isinstance(d, dict) else [d]):
        if isinstance(part, dict) and part and all(isinstance(v, dict) for v in part.values()): many_ = list(part.items())
        elif isinstance(part, list): many_ = [(next((str(v[k]) for k in ('id', 'video', 'name', 'title') if isinstance(v, dict) and v.get(k)), str(n + 1)), v) for n, v in enumerate(part)]
        else: many_ = [('الفكرة', part)]
        for name, v in many_:
            ss = v.get('scenes') if isinstance(v, dict) else None
            if isinstance(ss, list) and ss and all(isinstance(s, dict) for s in ss):
                scenes = [Box(n=n, title=str(s.get('title') or s.get('caption') or ''), line=str(s.get('line') or s.get('ar') or ''), brief=' . '.join(x for k in ('visual', 'shot', 'drawing', 'scene', 'picture', 'idea') for x in texts(s.get(k) or '')), art='', tone=str(s.get('tone') or '')) for n, s in enumerate(ss)]
            else: said = ' . '.join(texts(v)); scenes = [Box(n=0, title='', line=said, brief=said, art='', tone='')]
            out.append(Box(name=name, scenes=scenes, project=str(v.get('project') or owner) if isinstance(v, dict) else owner, src=src, side=i > 0))
    return out


def things(r):
    """كم شيئاً مختلفاً يشتركان فيه: «نملة» بطلاً وكلمةً شيء واحد. فكرة بسطر تلتقي مع فيلم في كلمة واحدة نادرة ليست تكراراً له."""
    named_ = {x for c in r.both for w in c.words for t in tokens(w) for _, x in roots(t)}; return len(r.props) + len(r.arts) + sum(k not in named_ and not any(x in named_ for _, x in roots(k)) for k in r.rare)


def bare(w):
    """«والأم» ← الأم، «ويصحّيه» ← يصحيه: الكلمة كما كُتبت بلا واو العطف وحركاتها."""
    return re.sub('^[وف](?=ال|لل|بال|[يتن][^ء-ي]*[ء-ي]{3})', '', MARKS.sub('', w))


def idea(studio, given, top=3):
    """idea: الفحص نفسه لفكرة لم تصر فيلماً، أو لعدّة أفكار وملفات معاً: ما فيها ممّا تعب، وما فيها من جديد، وأقرب ما عندنا، وأيّها يلتقي بأختها."""
    ideas = [x for g in ([given] if isinstance(given, str) else given) for x in read_ideas(g)]; out, aside, pool, images = [], [], studio.ideas, studio.images
    studio.fresh = {r for x in ideas for s in x.scenes for t in tokens(f'{s.title} {s.line}') for r in (t, t[2:] if t.startswith('ال') and len(t) > 4 else t)}
    if sum(x.name == 'الفكرة' for x in ideas) > 1:
        for i, x in enumerate(ideas, 1): x.name = f'الفكرة {ar(i)}' if x.name == 'الفكرة' else x.name
    places = {f.project for f in studio.films} | {p.parent.name for p in (ROOT / 'studio-state').glob('*/board.json')}
    for x in ideas:
        if not x.project and x.src == '' and len(x.scenes) == 1: x.project, x.scenes[0].line = home(x.scenes[0].line, places); x.scenes[0].brief = x.scenes[0].line
        name, scenes, project = x.name, x.scenes, x.project; own = studio.index.trade.get(project, {}); w = Box(scenes=scenes, arts=set(), projects=(project,)); w.main = w; t = x.traits = studio.traits(w)
        mine = x.heroes = {c for c in t.leads if c.kind not in (WORK, QUIET)}
        if len(scenes) == 1 and '؟' not in scenes[0].line[:90]: t.start = opening('')
        if len(scenes) == 1: t.titles, t.closes = {}, []
        near = [p for p in studio.near(t, project, guest=t.words) if not (project and name in [f.base for f in p[1].films] and project in p[1].projects)]; close = [p for p in near[:12] if p[0].score >= .3 and things(p[0]) > 1]; best = close[0][0].score if close else 0; close = close[:top if best >= KIN else 1]
        # عنوان صورة مسلَّمة يقول الفكرة نفسها: للمشروع أو توأمه تكرار، ولغيرهما خبر
        kin = lambda y: not project or y.project == project or any({y.project, project} <= z for z in studio.twins)
        told = studio.said(f'{scenes[0].title} . {scenes[0].line}', name) if scenes else []; same = next((r for r in told if kin(r[1])), None); far = next((r for r in told if not kin(r[1]) and r[0] >= SAID), None)
        cite = lambda r: f'«{short(r[2], 60)}» (' + ' · '.join(x for x in (called(r[1].project), '' if r[1].name.startswith('«') else short(r[1].name, 40), r[1].date) if x) + ')'
        if x.side:      # بوستر أو فكرة احتياط: سطر واحد إن كان قريباً، وإلا فلا شيء
            if same and same[0] >= SAID: aside.append((same[0], f'   {short(name, 40)} · سبق عملها: {cite(same)}'))
            elif best >= KIN: aside.append((best, f'   {short(name, 40)} · {ar(round(100 * best))}% مع {close[0][1].base} · {(shares(studio, close[0][0], 5) or [""])[0]}'))
            continue
        out.append((f'{called(project)} · ' if project else '') + f'{name} · «{short(scenes[0].line or scenes[0].title, 80)}»')
        done = same and same[0] >= SAID
        out.append('الحكم: ' + (f'سبق عملها صورة: {cite(same)}. خذ فكرة غيرها، أو زاوية لا يقولها ذلك العنوان.' if done else verdict(best) if near else 'لا أفلام بعد أقارنها بها. الفكرة جديدة عندنا.'))
        if same and not done and same[0] >= NEARLY: out.append(f'   عنوان صورة قريب، افتحه قبل الكتابة: {cite(same)}')
        if far: out.append(f'   قيلت لمشروع آخر: {cite(far)}')
        # أبطالها: كم مرة كان كلٌّ منهم بطلاً عندنا
        count = [(c, sum(c in y.leads for y in studio.index.traits)) for c in t.leads if c in mine and c not in own]
        back = {c for y in studio.index.traits for c in y.tally}; say = lambda rows: '، '.join(f'{c.name} ({ar(n) if n else "خلفية فقط"})' for c, n in sorted(rows, key=lambda r: (-r[1], r[0].name)))
        for label, rows in (('متعب عندنا', [r for r in count if r[1] >= TIRED]), ('مألوف', [r for r in count if SEEN <= r[1] < TIRED]), ('نادر', [r for r in count if r[1] < SEEN and r[0] in back])):
            if rows: out.append(f'   {label}: {say(rows)}')
        if own.keys() & t.tally.keys(): out.append('   شغل المشروع نفسه، لا يُعدّ تكراراً: ' + '، '.join(sorted(c.name for c in own if c in t.tally)))
        known = {r for c in t.tally for z in c.words for y in tokens(z) for _, r in roots(y)}
        new = [c.name for c, _ in count if c not in back] + studio.strange(' '.join(f'{s.title} {s.line}' for s in scenes), known)
        if new: out.append('   لم يرد في أفلامنا: ' + '، '.join(list(dict.fromkeys(new))[:8]))
        for r, o in close:
            out.append(f'   {ar(round(100 * r.score))}% · {o.where} · {o.base} · «{short(o.title, 46)}»'); out += ['      ' + y for y in shares(studio, r, 6)[:4]]
        # بنك الأفكار والصور: من يشاركها بطلين فأكثر، أو بطلاً نادراً
        for label, xs, key in (('في بنك الأفكار', pool, 'id'), ('في الصور', images, 'name')):
            got = [(y, both) for y in xs if not (y.project == project and getattr(y, key) == name) for both in [mine & set(studio.book.find(y.text))] if len(both) > 1 or both and max(map(studio.rare, both)) > 2.6]
            if got: out.append(f'   {label}: ' + '، '.join(f'{short(getattr(y, key), 30)} ({called(y.project)}: {"، ".join(c.name for c in both)})' for y, both in sorted(got, key=lambda g: -sum(map(studio.rare, g[1])))[:4]))
        out.append('')
    if aside: out += [f'ومن البوسترات والأفكار الأخرى في الملف، {ar(len(aside))} تشبه عملاً عندنا'] + [x for _, x in sorted(aside, reverse=True)[:6]] + ['']
    met = meetings(studio, ideas)
    if met: out += ['أفكار هنا تلتقي فيما بينها'] + met
    return '\n'.join(out).rstrip()


def meetings(studio, ideas, top=8):
    """الأفكار الجديدة بعضها مع بعض: بطل واحد لم نرسمه قطّ واختاره كاتبان، أو بطلان مشتركان، أو بطل نادر ومعه كلمة نادرة. والكلمات وحدها لا تكفي إلا بين نصّين قصيرين. بلا نسبة لأنها لم تُعاير. والتوأمان مستثنيان، وبوستر الكاتب من فيلمه."""
    x, met, told, seen = studio.index, [], set(), set(); led = {c for t in x.traits for c in t.leads}; file = collections.Counter(k for y in ideas if not y.side for k in y.traits.words); many_ = len({y.src for y in ideas}) > 1      # «رمضان» في ملف عن رمضان ليست تكراراً
    one = lambda y: (y.name, next((min(t) for t in studio.twins if y.project in t), y.project)); stems = lambda w: {r for _, r in roots(w)}
    who = lambda y: short(y.name, 40) + (f' ({called(y.project)})' if y.project and y.project not in y.name else f' ({y.src})' if many_ and y.src and not y.project else '')
    for a, b in itertools.combinations(ideas, 2):
        pair, ta, tb = frozenset((one(a), one(b))), a.traits, b.traits
        if a.project != b.project and any({a.project, b.project} <= t for t in studio.twins) or pair in told or a.src == b.src and a.src and (a.side or b.side): continue      # نصّ التوأمين واحد، فيُذكر مرة
        if min(len(a.scenes), len(b.scenes)) > 3:      # سكربتان كاملان: ميزان الأفلام نفسه
            r = studio.compare(ta, tb, a.project, b.project, set(ta.words) & set(tb.words))
            if r.score >= KIN: told.add(pair); met.append((9 * r.score, a, b, [c.name for c in r.props[:5]] + [studio.spelt(k) for k in r.words[:3]]))
            continue
        both = sorted(a.heroes & b.heroes, key=lambda c: x.props[c]); said = {r for c in both for w in c.words for k in tokens(w) for r in stems(k)}; rare = []
        for k in sorted((k for k in ta.words if k in tb.words and x.words[k] <= max(2, .05 * x.n) and file[k] < 4), key=lambda k: -min(ta.words[k], tb.words[k])):
            if min(map(len, stems(k))) > 3 and not stems(k) & said: rare.append(k); said |= stems(k)      # «معها» و«وهي» و«هاد» لا تصنع لقاءً
        weight = sum(studio.rare(c) if c in led else 5 for c in both)      # بطل لم يكن بطلاً عندنا قطّ واختاره كاتبان: أهمّ من كل ما عداه
        if len(both) > 1 or weight >= 5 or weight > 2.4 and rare or len(rare) > 1 and len(rare) >= min(len(ta.words), len(tb.words)) / 3: told.add(pair); met.append((weight + min(len(rare), 4) / 4, a, b, [c.name for c in both] + [studio.spelt(k) for k in rare][:4]))
    out = []
    for _, a, b, names in sorted(met, key=lambda m: (m[1].side or m[2].side, -m[0])):
        names = list(dict.fromkeys(names))
        if (a.side or b.side) and set(names) <= seen: continue      # بوستر عن البطل نفسه لا يزيد خبراً
        seen |= set(names); out.append(f'   {who(a)} و{who(b)} · ' + '، '.join(names[:6]))
    return out[:top]


# ───────────────────────── الرسمات: شكل واحد باسمين ─────────────────────────
# كل مشهد يُرسم مرة واحدة صغيراً (١٠٨×١٩٢) عند منتصف وقته، رسمته وحدها بلا عنوان ولا شعار ولا أرضية.
DRAW = r"""
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {painter, raster} from './fast.mjs';
const job = JSON.parse(fs.readFileSync(process.argv[1], 'utf8')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alike-')), bad = [];
const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
let done = 0, left = 0, tool, linked = true; const from = Date.now();
try {
  const all = path.join(tmp, 'all.ts'), src = job.family; fs.writeFileSync(all, [`export * from '${src}/index.ts';`, `import {ART} from '${src}/index.ts';`, ...job.extra.map(([m, r]) => `import {${r}} from '${src}/${m}.ts';`), `Object.assign(ART, ${job.extra.map(([, r]) => r).join(', ') || '{}'});`].join('\n'));
  try { tool = await painter(tmp, all, {}); } catch (e) { linked = false; const w2 = fs.mkdtempSync(path.join(tmp, 'b')); tool = await painter(w2, undefined, {}); }
  const {mod, svg, font} = tool;
  for (const g of job.plans) { if (Date.now() - from > job.ms) { left += g.scenes.length; continue; }
    const plan = JSON.parse(fs.readFileSync(g.plan, 'utf8')); plan.logo = plan.logoOn = DOT; for (const m of Object.values(plan.marks || {})) m.logo = m.logoOn = DOT;
    mod.SKINS.alike = {...mod.SKINS[plan.skin || 'lynomia'], compose: (s) => s.art};
    for (const [name, i, file] of g.scenes) { if (Date.now() - from > job.ms) { left++; continue; }
      try { if (!mod.ART[name]) throw new Error('غير مربوطة'); const c = plan.cues, a = c[i].start, z = i + 1 < c.length ? c[i + 1].start : plan.frames / plan.fps - (plan.sign || 0);
        fs.writeFileSync(file, raster(svg(mod.layers({...plan, skin: 'alike'}, (a + z) / 2).full), font, job.width).asPng()); done++; } catch (e) { bad.push([name, String(e.message || e).split('\n')[0].slice(0, 90)]); } } }
} catch (e) { bad.push(['*', String(e.message || e).split('\n')[0].slice(0, 160)]); }
fs.rmSync(tmp, {recursive: true, force: true}); console.log(JSON.stringify({done, left, bad, linked}));
"""
BOX = (108, 192)


def store():
    return ROOT / '.studio-local/alike'


def shot(x):
    """صورة المشهد: الحالية، أو آخر صورة معروفة له حين يكون رسمه قيد التعديل. فلا يخرج من المقارنة كلما لمسه رسّام."""
    if x.file.is_file(): return x.file
    return max(store().glob(f'{x.file.stem[:-8]}????????.png'), key=lambda f: f.stat().st_mtime, default=None)


def thumbs(studio):
    """{اسم الرسمة: عملها وفيلمها ورقم مشهدها وصورتها الصغيرة}. اسم الملف فيه بصمة كود المشهد، فمن تغيّر كوده يُرسم من جديد."""
    out = {}
    for w in studio.works:
        for f in sorted(w.films, key=lambda f: (not f.en, f.take)):       # الأحدث بالعربية يغلب
            if not f.plan.is_file(): continue
            for i, s in enumerate(f.scenes):
                a = studio.art.get(s.art)
                if a: out[s.art] = Box(work=w, film=f, n=i, file=store() / f'{s.art}-{hashlib.sha1(chr(10).join(studio.units[a.unit].scenes[s.art]).encode()).hexdigest()[:8]}.png')
    return out


def draw(studio, todo, seconds):
    """يرسم ما نقص، بأدبٍ مع الجهاز: عملية واحدة بأقل أولوية، وتقف عند المدة وتكمل في المرة القادمة."""
    store().mkdir(parents=True, exist_ok=True); plans = collections.defaultdict(list); fam = ROOT / 'motion/src/family'
    for art, x in todo.items(): plans[x.film.plan].append([art, x.n, str(x.file)])
    index = (fam / 'index.ts').read_text(encoding='utf-8'); extra = [(m, r) for m, u in studio.units.items() if not m.startswith('still') for r, names in u.records.items() if f"'./{m}'" not in index and set(names) & set(todo)]
    with tempfile.TemporaryDirectory() as tmp:
        job = pathlib.Path(tmp, 'job.json'); job.write_text(json.dumps({'family': str(fam), 'extra': extra, 'width': BOX[0], 'ms': int(seconds * 1000), 'plans': [{'plan': str(p), 'scenes': s} for p, s in plans.items()]}), encoding='utf-8')
        try: r = subprocess.run([*(['nice', '-n', '19'] if shutil.which('nice') else []), 'node', '--input-type=module', '-e', DRAW, str(job)], cwd=ROOT / 'motion', capture_output=True, text=True)
        except OSError as e: return Box(done=0, left=len(todo), bad=[['*', str(e)[:160]]], linked=True)
    try: d = json.loads(r.stdout.strip().splitlines()[-1])
    except (IndexError, ValueError): return Box(done=0, left=len(todo), bad=[['*', ((r.stderr or '').strip().splitlines() or ['لم يجب node'])[-1][:160]]], linked=True)
    for art, x in todo.items():      # النسخ القديمة من المشهد نفسه
        if x.file.is_file():
            for old in store().glob(f'{art}-*.png'):
                if old != x.file and re.fullmatch(re.escape(art) + r'-[0-9a-f]{8}\.png', old.name): old.unlink()
    return Box(**d)


def numbers():
    """numpy بخيط واحد: على جهاز مشغول، الخيوط الكثيرة تنتظر بعضها فتبطئ عشر مرات."""
    for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(k, '1')
    import numpy; return numpy


def fingerprint(np, path):
    """ثلاث بصمات لرسمة صغيرة: خطوطها (أين تمرّ وبأي ميل)، وكتل لونها، ومواضع الوجوه والأيدي."""
    from PIL import Image
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32)[36:156] / 255; al = a[..., 3:]; c = a[..., :3] * al + .62 * (1 - al); H, W = c.shape[:2]
    gy, gx = np.gradient(c, axis=(0, 1)); mag = np.hypot(gx, gy); k = mag.argmax(-1)[..., None]; gy, gx, mag = (np.take_along_axis(m, k, -1)[..., 0] for m in (gy, gx, mag)); mag = np.minimum(.5, mag)
    turn = np.arctan2(gy, gx) % np.pi / np.pi * 8; lo = np.floor(turn).astype(int); f = turn - lo; y, x = np.mgrid[:H, :W] // 6; at = (y * (W // 6) + x) * 8
    edges = sum(np.bincount((at + b % 8).ravel(), (mag * w).ravel(), H * W // 36 * 8) for b, w in ((lo, 1 - f), (lo + 1, f))).reshape(H // 6, W // 6, 8) / 36
    r, g, b = (a[..., i] for i in range(3)); skin = (a[..., 3] > .5) & (r > .72) & (g > .48) & (g < .88) & (b > .32) & (b < .8) & (r > g) & (g > b) & (r - b > .12) & (r - b < .52)
    box = lambda m: m.reshape(H // 12, 12, W // 12, 12, -1).mean((1, 3)); return edges.astype(np.float32), box(c), box(skin[..., None].astype(np.float32))


def prints(np, files):
    path, old = store() / 'prints.npz', {}
    try:
        with np.load(path) as z: old = dict(zip(z['names'].tolist(), zip(z['edges'], z['colour'], z['skin'])))
    except Exception: pass                          # لا ملف بعد، أو ملف ناقص: تُحسب من جديد
    got = {f.stem: old[f.stem] if f.stem in old else fingerprint(np, f) for f in files}; sets = [np.stack([got[f.stem][k] for f in files]) for k in range(3)]
    if set(got) - set(old):
        try: tmp = path.with_name(f'prints-{os.getpid()}.npz'); np.savez(tmp, names=[f.stem for f in files], edges=sets[0], colour=sets[1], skin=sets[2]); os.replace(tmp, path)
        except OSError: pass
    return sets


LOOK = (-.47, -.8)      # درجة الشكل: فوق الأولى ١٢ زوجاً من ١٣ متشابهة بالعين، وبينهما ٢ من ١٣ (docs/Alike.md)
EYE = (30.8, 7.2, 2.25, 4.9, -5.5)      # أوزان الخطوط والقطع المشتركة والوجوه والألوان، ثم الثابت: من ٣٤٥ زوجاً حُكم عليها بالعين


def looks(studio):
    """المشاهد المتشابهة شكلاً في عملين مختلفين، من الأشبه: [Box(score, a, b, wa, wb, both)]. تُحسب مرة وتُحفظ ما لم يتغيّر رسم."""
    T = {a: Box(**{**vars(x), 'file': f}) for a, x in thumbs(studio).items() for f in [shot(x)] if f}; path = store() / 'looks.json'
    key = hashlib.sha1(repr((LOOK, EYE, [(x.file.stem, x.work.key, sorted(studio.art[a].kit)) for a, x in T.items()])).encode()).hexdigest(); old = load(path, {}) or {}
    rows = old['pairs'] if old.get('key') == key else measure(studio, T) if len(T) > 11 else []
    if old.get('key') != key:
        try: store().mkdir(parents=True, exist_ok=True); path.write_text(json.dumps({'key': key, 'pairs': rows}), encoding='utf-8')
        except OSError: pass
    size = lambda k: len(studio.units[k[0]].defs[k[1]][1])
    return [Box(score=s, a=a, b=b, wa=T[a].work, wb=T[b].work, both=sorted(studio.art[a].kit & studio.art[b].kit, key=size, reverse=True)) for s, a, b in rows]


def measure(studio, T):
    """[(الدرجة، رسمة، رسمة)]: كل زوج من عملين مختلفين، بخطوطه وألوانه ووجوهه والقطع المشتركة في كوده."""
    np = numbers(); names = list(T); n = len(names)
    E, C, K = prints(np, [T[a].file for a in names]); ink = E.reshape(n, -1).sum(1); unit = lambda M: M.reshape(n, -1) / np.maximum(1e-9, np.linalg.norm(M.reshape(n, -1), axis=1, keepdims=True))

    def soft(M):                                    # خطّ انزاح قليلاً يبقى الخطّ نفسه
        P = np.pad(M, ((0, 0), (1, 1), (1, 1), (0, 0))); H, W = M.shape[1:3]; return sum(w * P[:, 1 + y:1 + y + H, 1 + x:1 + x + W] for y in (-1, 0, 1) for x in (-1, 0, 1) for w in [4 >> abs(x) + abs(y)]) / 16
    X, Y = (unit(np.sqrt(soft(M))) for M in (E, E[:, :, ::-1][..., [(8 - k) % 8 for k in range(8)]])); D = X @ Y.T; cos = np.maximum(X @ X.T, np.maximum(D, D.T))       # والمعكوس كالأصل
    work = np.array([studio.works.index(T[a].work) for a in names]); other = work[:, None] != work[None, :]
    crowd = np.sort(np.where(other, cos, 0), 1)[:, -10:].mean(1); line = cos - (crowd[:, None] + crowd[None, :]) / 2       # المشهد المزدحم يشبه كل مزدحم: يُطرح ما يشبه به الجميع
    I, J = np.nonzero(np.triu(other & (line > -.062) & (ink[:, None] >= 14) & (ink[None, :] >= 14), 1)); S = soft(K); face = S.reshape(n, -1).sum(1)
    if not len(I): return []
    met = lambda B: np.minimum(S[I], B[J]).reshape(len(I), -1).sum(1); same = np.maximum(met(S), met(S[:, :, ::-1])); faces = same / (face[I] + face[J] - same + 1e-6) * np.minimum(1, np.minimum(face[I], face[J]) / 4)
    colour = 1 - 4 * np.minimum(*(np.abs(C[I] - B[J]).reshape(len(I), -1).mean(1) for B in (C, C[:, :, ::-1])))
    df = collections.Counter(k for a in studio.art.values() for k in a.kit); heft = {k: math.log(len(studio.art) / d) * min(1, len(studio.units[k[0]].defs[k[1]][1]) / 500) for k, d in df.items()}
    kits = [studio.art[a].kit for a in names]; norm = [math.sqrt(sum(heft[k] ** 2 for k in kit) + 10) for kit in kits]; kit = np.array([sum(heft[k] ** 2 for k in kits[i] & kits[j]) / norm[i] / norm[j] for i, j in zip(I, J)])
    score = EYE[0] * line[I, J] + EYE[1] * kit + EYE[2] * faces + EYE[3] * colour + EYE[4]
    return [(round(float(score[q]), 3), names[I[q]], names[J[q]]) for q in np.argsort(-score) if score[q] >= LOOK[1]]


def skins(project):
    return (load(ROOT / 'studio-state' / project / 'family.json', {}) or {}).get('skin') or project


def related(a, b):
    """عملان من عائلة بهوية واحدة (منتجات لنوميا مثلاً): تشابه رسمهما مقصود بقرار المالك."""
    return bool(set(map(skins, a.projects)) & set(map(skins, b.projects)))


def named(studio, k):
    d = SAYS.findall(studio.units[k[0]].defs[k[1]][0]); return re.sub(r'[ًٌٍَُِْ]| (?:ب?ارتفاع|ب?عرض|ب?طول|نحو) ?.*$| (?:ارتفاع|عرض|طول)ه?ا .*$', '', re.split(r'[:.؛،]', (d[-1][0] or d[-1][1]).strip(' *─═'))[0]).strip()[:48] if d else k[1]


def pieces(studio, least=3):
    """قطع الرسم المشتركة: أداة رسم واحدة (شخصية، واجهة، قطّ) في أكثر من علامة. من الكود نفسه، فلا ظنّ فيها."""
    use, rows, got = collections.defaultdict(lambda: collections.defaultdict(set)), [], []
    for w in studio.works:
        for s in w.scenes:
            for k in studio.art[s.art].kit if s.art in studio.art else (): use[k][w.where].add(s.art)
    for k, at in sorted(use.items(), key=lambda kv: (-len(kv[1]), -sum(map(len, kv[1].values())))):
        name = named(studio, k); about, arts = set(studio.book.find(name, True)), set().union(*at.values())
        if len(at) >= least and about and not any(about & b and arts <= a for b, a in got): got.append((about, arts)); rows.append(Box(name=name, at=[p for p, v in at.items() for _ in v], brands=len(at), scenes=len(arts)))
    return rows


def groups(pairs):
    """أزواج متصلة تصير مجموعة: خمس واجهات محلّ متشابهة خبر واحد، لا عشرة أخبار. [(الرسمات، أزواجها)]"""
    up, out = {}, collections.defaultdict(list)

    def root(x):
        while up.setdefault(x, x) != x: x = up[x]
        return x
    for p in pairs: up[root(p.a)] = root(p.b)
    for p in pairs: out[root(p.a)].append(p)
    return [(list(dict.fromkeys(x for p in g for x in (p.a, p.b))), g) for g in out.values()]


def sheet(pairs, T, path, cols=4):
    """الأزواج متجاورة في صورة واحدة، ليحكم الكاتب بعينه."""
    from PIL import Image, ImageDraw
    W, H = 162, 180; im = Image.new('RGB', (cols * (2 * W + 14), -(-len(pairs) // cols) * (H + 30)), (150, 150, 150)); d = ImageDraw.Draw(im)
    for k, p in enumerate(pairs):
        x, y = k % cols * (2 * W + 14), k // cols * (H + 30)
        for i, a in enumerate((p.a, p.b)):
            t = Image.open(shot(T[a])).convert('RGBA').crop((0, 36, 108, 156)).resize((W, H), Image.LANCZOS); im.paste(t, (x + i * (W + 2), y), t)
        d.text((x + 3, y + H + 2), f'{k + 1})  {p.a}  |  {p.b}', fill='white'); d.text((x + 3, y + H + 15), f'{p.wa.key[:26]}  |  {p.wb.key[:26]}', fill='yellow')
    im.save(path)


def place(T, a):
    """اسم الرسمة · العلامة · الفيلم، المشهد ٣ · «العنوان»"""
    x = T[a]; title = short(x.film.scenes[x.n].title, 44); return f'{a} · {called(x.film.project)} · {x.work.base}، المشهد {ar(x.n + 1)}' + (f' · «{title}»' if title else '')


def drawings(studio, redraw=False, seconds=30, path='', every=False):
    """drawings: القطع المشتركة من الكود، ثم المشاهد المتشابهة شكلاً: العلامات المستقلة أولاً، ثم ما داخل عائلة لنوميا."""
    T, rows, out, note = thumbs(studio), pieces(studio), [], []; todo = {a: x for a, x in T.items() if not x.file.is_file()}
    if not T: return 'لا مشاهد مرسومة بعد، فلا شيء أقارنه.'
    if redraw and todo:
        r = draw(studio, todo, seconds); todo = {a: x for a, x in T.items() if not x.file.is_file()}
        note.append(f'صُغّر الآن {many(r.done, "مشهد")}.' + (f' وتعذّر {many(len(r.bad), "مشهد")}: ' + '، '.join(f'{a} ({why})' for a, why in r.bad[:3]) if r.bad else ''))
    absent = [a for a, x in todo.items() if not shot(x)]
    if todo: out.append('قبل القراءة. ' + ''.join(f'{what}: {many(n, "مشهد")}. ' for what, n in (('ما لا صورة له بعد وبقي خارج المقارنة', len(absent)), ('ما تغيّر رسمه وقُورن بصورته السابقة', len(todo) - len(absent))) if n) + 'للتحديث: python3 alike.py drawings --draw\n')
    if rows:
        out.append('قطعة رسم واحدة عند ثلاث علامات فأكثر (من ملفات الرسم نفسها، فلا ظنّ فيها)')
        out += [f'{ar(i).rjust(3)} · {r.name} · {many(r.brands, "علامة")}، {many(r.scenes, "مشهد")} · {spread(r.at)}' for i, r in enumerate(rows, 1)]
    try: pairs = [p for p in looks(studio)]
    except ImportError: return '\n'.join(out + ['', 'لمقارنة الأشكال تلزم مكتبتا numpy وPillow، وليستا على هذا الجهاز.'])
    same = [p for p in pairs if set(p.wa.projects) & set(p.wb.projects)]; pairs = [p for p in pairs if p not in same]; kin = [p for p in pairs if related(p.wa, p.wb)]; apart = [p for p in pairs if p not in kin]

    def table(title, among):
        if among: out.append('\n' + title)
        for i, (names, g) in enumerate(groups(among), 1):
            about = list(dict.fromkeys(named(studio, k) for p in g for k in p.both if studio.book.find(named(studio, k), True)))[:3]
            out.append(f'{ar(i).rjust(3)} · {many(len(names), "مشهد")}' + (f' · القطعة المشتركة: {"، ".join(about)}' if about else '')); out.extend('       ' + place(T, a) for a in names)
    sure = lambda xs: [p for p in xs if p.score >= LOOK[0]]; maybe = [p for p in apart + kin if p.score < LOOK[0]]
    table('شكل واحد عند علامتين مستقلتين: غيّر إحداهما قبل أن تعيدها (يصدق في نحو ٨ من كل ١٠، فانظر)', sure(apart)); table('شكل واحد داخل عائلة لنوميا: مسموح بقرار المالك، وللعلم', sure(kin))
    if maybe and not every: out.append(f'\nو{many(len(maybe), "زوج")} أضعف، لا يتشابه منها حقاً إلا نحو ٢ من كل ١٠: أضف --all لتراها.')
    if maybe and every: out.append('\nربما، وأكثرها لا يتشابه (نظرنا مرّتين في ١٣ زوجاً من هذه الدرجة: ٢ متشابهان في كل مرة)'); out += [f'   · {p.a} ({called(p.wa.projects[0])}) و{p.b} ({called(p.wb.projects[0])})' for p in maybe]
    if not pairs: out.append('\nلا مشهدان متشابهان في الشكل عند علامتين مختلفتين.')
    if same: out.append(f'\nوداخل العلامة الواحدة {many(len(same), "زوج")} بين فيلمين لها. الشخصيات العائدة هناك مقصودة، فلا تُعدّ.')
    if path and (every and maybe or sure(apart + kin)): sheet(sure(apart) + sure(kin) + maybe * every, T, path); note.append(f'الأزواج متجاورة في صورة واحدة: {path}')
    return '\n'.join(out + ([''] + note if note else []))


def main(argv=None):
    q = argparse.ArgumentParser(description='أداة التشابه: هل عملنا هذا من قبل؟ وأين؟ وكم مرّة؟'); sub = q.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('used', help='أين استعملنا هذا البطل أو الغرض أو النكتة'); c.add_argument('words', nargs='+'); c.add_argument('--all', action='store_true', help='كل الأفلام بلا اختصار')
    c = sub.add_parser('film', help='أقرب الأفلام إلى فيلم، وماذا يشتركان فيه'); c.add_argument('project'); c.add_argument('video')
    c = sub.add_parser('idea', help='الفحص نفسه لفكرة لم تصر فيلماً، أو لعدّة ملفات معاً'); c.add_argument('idea', nargs='+', metavar='FILE.json|نصّ', help='ملف، أو فكرة بسطر. ابدأها باسم مشروعها ونقطتين إن عرفته')
    c = sub.add_parser('tired', help='ما تعب عندنا'); c.add_argument('--last', type=int, default=0, metavar='N', help='أحدث N عملاً فقط')
    c = sub.add_parser('drawings', help='مشهدان بشكل واحد عند علامتين'); c.add_argument('--draw', action='store_true', help='يُصغّر المشاهد الجديدة أولاً'); c.add_argument('--seconds', type=float, default=30, help='أقصى مدة للتصغير، ويكمل في المرة القادمة'); c.add_argument('--sheet', default='', metavar='FILE.png', help='الأزواج متجاورة في صورة'); c.add_argument('--all', action='store_true', help='والأزواج الأضعف أيضاً')
    a = q.parse_args(argv); s = Studio()
    if a.cmd == 'idea' and not any(' ' in x or x.endswith('.json') or pathlib.Path(x).is_file() for x in a.idea): a.idea = [' '.join(a.idea)]      # كلمات بلا علامتي تنصيص: فكرة واحدة
    say = ({'used': lambda: used(s, a.words, a.all), 'film': lambda: film(s, a.project, a.video), 'idea': lambda: idea(s, a.idea), 'tired': lambda: tired(s, a.last), 'drawings': lambda: drawings(s, a.draw, a.seconds, a.sheet, a.all)}[a.cmd]())
    try: print(say, flush=True)
    except BrokenPipeError: os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())      # القارئ اكتفى بأول الأسطر


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    main()
