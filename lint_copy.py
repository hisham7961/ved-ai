#!/usr/bin/env python3
"""فاحص التسميات ونص التعليق — يُشغَّل قبل التوليد الصوتي وقبل التصيير.

يمنع ستة عيوب وقعت فعلاً في الدفعة الأولى ولم يمنعها أي فحص قائم:
  1. الفاصلة الوسطى · مجاورةً لرقم عربي-هندي  (tl-cut-03: «١٠ في ٣٠ يوم · ١» قُرئت «١٠ في ٢٤ ساعة»)
  2. سهم داخل تسمية عربية                      (cs: السهم التفّ إلى حافة السطر فصار معلّقاً)
  3. أكثر من فاصلة وسطى بلا علامة اقتران       (ta-cut-02: أي كلمة تقابل أيها؟)
  4. لفظ إداري مسرَّب من دفتر الإنتاج إلى الشاشة (cr-cut-02: «إطار منقّح» صارت عنوان مشهد)
  5. افتتاحية طويلة                             (درس ٢)
  6. فعل أمر بضمير متصل في نص التعليق           (cr-cut-03: «فاختره» نُطقت «فاختارَه» فانقلبت ماضياً)
  7. كلمة لاتينية داخل نص منطوق                  (campaign-skip-10: «View analytics» و«Skipped» و«Failed» نُطقت بصوتيات عربية)

الاستعمال:  python3 lint_copy.py PROJECT VIDEO
الخروج ١ عند أي رفض. الإنذار لا يوقف.
"""
import json, pathlib, re, sys

AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
# ألفاظ دفتر الإنتاج التي لا مكان لها على الشاشة
ADMIN = ['منقّح', 'منقح', 'إطار منقّح', 'دفتر', 'لقطة حقيقية', 'مكبّر', 'نص مكبّر',
         'رُصدت', 'build', 'cut-', 'placeholder']

def check_caption(text, where, out):
    if not text:
        return
    # ١ · الفاصلة الوسطى بجوار رقم عربي-هندي
    if re.search(f'[{AR_DIGITS}0-9]\\s*·|·\\s*[{AR_DIGITS}0-9]', text):
        out.append(('رفض', where, 'فاصلة وسطى مجاورة لخانة رقمية — تُقرأ خانةً. استعمل نقطتين أو فاصلة عادية.', text))
    # ٢ · الأسهم
    if re.search(r'[←→⟵⟶]', text):
        out.append(('رفض', where, 'سهم داخل تسمية — يلتفّ عند نهاية السطر فيُبهم الاقتران. اكتب الاقتران بالترقيم.', text))
    # ٣ · تعدد الفواصل الوسطى بلا علامة اقتران
    if text.count('·') > 1 and '؟' not in text:
        out.append(('إنذار', where, 'أكثر من فاصلة وسطى بلا علامة اقتران — يُبهم أي طرف يقابل أيّاً.', text))
    # ٤ · لفظ إداري
    # الفعل اللازم منصوباً بعده اسم بلا حرف جر — يُفحص في المنطوق والتسمية معاً
    if LAZIM.search(text):
        out.append(('رفض', where, 'فعل لازم يليه اسم بلا حرف جر («وصل» وأخواتها). أضف حرف الجر: «توصل لأحد».', text))
    for w in ADMIN:
        if w in text:
            out.append(('رفض', where, f'لفظ من دفتر الإنتاج على الشاشة: «{w}». اكتب title صريحاً للمشهد.', text))
            break

# فعل أمر بضمير متصل: «فاختره» تُقرأ «فاختارَه». أسقط الضمير وسمِّ المفعول.
# «وصل» وأخواتها أفعال لازمة. نجا هذا الخطأ ثلاث مرات: مرة في سطر منطوق
# اقتبسها المالك، ومرة ثانية في سطر آخر، ومرة ثالثة في تسمية مكتوبة.
LAZIM = re.compile(r'\b(?:ي|ت|)(?:وصل|صل)(?:ت|)\s+(?!إلى|الى|لـ|ل[^\s]|على|في|من|عن|حتى|بـ|ب[^\s])'
                   r'(?:ال[\u0600-\u06FF]{2,}|[\u0600-\u06FF]{3,})')

WAW_OK = {'وين','وكيل','وكلاء','وسم','وقت','وجود','واتساب','واحد','وحدة',
          'وثائق','وصل','وصلت','وجه','واجهة','وضع','وراء','وسط'}

CLITIC = re.compile(r'^(?:ف|و|فا|وا)?ا[\u0600-\u06FF]{2,6}(?:ه|ها|هم|هن)$')

# «الفصحى المتسربة»: تنوين نصب على اسم، وصيغة مثنى في الفعل، داخل سطر لهجته محكية.
# وقعت في «ماسنجر وإنستغرام يحتاجان إعداداً أولياً» — وهي عائلة «من وين جاك» نفسها.
# التنوين على الظرف طبيعي في الخليجية المنطوقة، فلا يُحسب: «فعلاً» و«أولاً» و«فوراً».
# الإنذار عند اسمين منوّنين فأكثر خارج هذه القائمة، وهي بصمة انتقال المستوى لا زلّة مفردة.
TANWEEN = re.compile(r'[\u0600-\u06FF]+[\u064B\u064C\u064D]')
ADVERB_OK = {'فعلاً','أولاً','ثانياً','ثالثاً','فوراً','أيضاً','أبداً','دائماً','مثلاً','تقريباً',
             'جداً','حالياً','مجاناً','شهرياً','يومياً','سنوياً','شيئاً','أحداً','ألفاً','أربعاً',
             'خمساً','صباحاً','مساءً','فجراً','ظهراً','عصراً','ليلاً','غداً','أمساً'}
DUAL_VERB = re.compile(r'\b(?:ي|ت)[\u0600-\u06FF]{2,}ان\b')

def main(project, video):
    base = pathlib.Path('.studio-local/projects') / project / 'videos' / video / 'edit'
    cj = base / 'creative.json'
    if not cj.is_file():
        print(f'لا يوجد {cj}'); return 2
    c = json.loads(cj.read_text(encoding='utf-8'))
    led = pathlib.Path('studio-state') / project / 'production.json'
    shots = json.loads(led.read_text(encoding='utf-8')).get('shots', {}) if led.is_file() else {}

    out = []
    for i, h in enumerate(c.get('hooks', []), 1):
        if len(h.split()) > 8:
            out.append(('إنذار', f'افتتاحية {i}', 'افتتاحية طويلة — قدّم المشكلة أو النتيجة بأقل كلام.', h))
    for n, s in enumerate(c.get('scenes', []), 1):
        check_caption(s.get('caption'), f'مشهد {n} · caption', out)
        check_caption(s.get('title'),   f'مشهد {n} · title', out)
        # عنوان المشهد يرث feature اللقطة عند غياب title — وهو مكتوب للدفتر لا للشاشة
        if not s.get('title'):
            feat = shots.get(s.get('shot', ''), {}).get('feature', '')
            check_caption(feat, f'مشهد {n} · feature موروث ({s.get("shot")})', out)
        # كلمة لاتينية داخل نص منطوق: المحرّك يقرؤها بصوتيات عربية فتخرج غريبة.
        # القاعدة: الاسم اللاتيني على الشاشة، والوظيفة بالعربية في الصوت.
        if LAZIM.search(s.get('line') or ''):
            out.append(('رفض', f'مشهد {n} · line',
                        'فعل لازم يليه اسم بلا حرف جر. أضف حرف الجر.', s['line']))
        latin = re.findall(r'[A-Za-z]{2,}', s.get('line') or '')
        if latin:
            out.append(('رفض', f'مشهد {n} · line',
                        f'كلمات لاتينية في نص منطوق: {sorted(set(latin))}. ضعها على الشاشة وقل وظيفتها بالعربية.',
                        s['line']))
        # ٨ · واو عطف في مطلع مشهد: eleven_v3 يصله بالمشهد السابق بلا وقفة فينكسر التزامن.
        #     مقيس في المشروع: ٤٤ من ١١١ سطراً منطوقاً.
        line = (s.get('line') or '').strip()
        first = re.split(r'[\s.,،؟!]', line)[0] if line else ''
        if line.startswith('و') and first not in WAW_OK:
            out.append(('رفض', f'مشهد {n} · line',
                        'مطلع المشهد واو عطف — يُوصَل بالمشهد السابق بلا وقفة فينكسر التزامن. ابدأ باسم أو فعل.',
                        line))
        # ٩ · النقطتان لا يحترمهما المحرّك وقفةً فينهار التعداد إلى نَفَس واحد. مقيس: ٢١ من ١١١.
        if ':' in line:
            out.append(('رفض', f'مشهد {n} · line',
                        'نقطتان في سطر منطوق — لا تُنطق وقفةً. حوّلها إلى جملة اسمية تامة أو جملتين.',
                        line))
        # ١١ · الفصحى المتسربة: المستوى ينتقل داخل السطر فيثقل في الأذن الخليجية.
        nouns = [w.strip('.,،؟!:«»"') for w in TANWEEN.findall(line)]
        nouns = [w for w in nouns if w not in ADVERB_OK]
        if len(nouns) > 1:
            out.append(('إنذار', f'مشهد {n} · line',
                        'اسمان منوّنان فأكثر داخل سطر محكي — وحّد المستوى أو أعد بناء الفاعل مفرداً.',
                        ' · '.join(nouns)))
        m = DUAL_VERB.search(line)
        if m:
            out.append(('إنذار', f'مشهد {n} · line',
                        f'«{m.group()}» مضارع مثنى — لا يُنطق في الخليجية البيضاء. اجعل الفاعل مفرداً.',
                        line))
        for w in (s.get('line') or '').split():
            w = w.strip('.,،؟!:«»"')
            if CLITIC.match(w):
                out.append(('إنذار', f'مشهد {n} · line',
                            f'«{w}» فعل أمر بضمير متصل — قد يُنطق ماضياً. أسقط الضمير وسمِّ المفعول.', s['line']))

    # ١٠ · لقطة واحدة في أكثر من مشهد: نصف الفيديو يخرج ساكناً والفحص الآلي لا يراه.
    #      مقيس: سبعة من ستة عشر فيديو، وأحدها بلقطتين لستة مشاهد.
    import collections
    cnt = collections.Counter(s.get('shot') for s in c.get('scenes', []) if s.get('shot'))
    for shot, n in cnt.items():
        if n > 1:
            idx = [i for i, s in enumerate(c['scenes'], 1) if s.get('shot') == shot]
            out.append(('رفض', f'لقطة {shot}',
                        f'اللقطة نفسها في {n} مشاهد {idx} — الصورة تثبت والمشاهد يظنّ الفيديو متوقفاً. '
                        f'التقط لكل مشهد لقطته.', shot))

    rejects = [o for o in out if o[0] == 'رفض']
    for lvl, where, why, txt in out:
        print(f'[{lvl}] {where}\n    {why}\n    «{txt}»')
    print(f'\nالنتيجة: {len(rejects)} رفض · {len(out)-len(rejects)} إنذار')
    return 1 if rejects else 0

if __name__ == '__main__':
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
