#!/usr/bin/env python3
"""يرفض تكرار الشكل قبل أي رصيد صوت أو تصيير.

بُني بعد حكم المالك ٢٠٢٦-١٢-١٩ («انت رجعت تبني بالطريقه القديمه والشكل القديمه
ومبايل وهيك؟» ثم «ما اعطيتك سكل واشكال تشتغل فيهم؟؟» ثم «لا تكرر هذا الخطا
نهائي»). الوعد لا يمنع التكرار؛ الفحص يمنعه. وكان العطب أن `support-cases-21`
و`sla-zero-22` بُنيا بالشكل نفسه — لقطات وثائق داخل إطار هاتف — ولا حقل في
المشروع يرصد ذلك، لأن قاعدة «لا يتكرّر القالب في ثلاثة متتالية» تفحص
`template` وحده، و`steps` و`contrast` قالبان مختلفان بالاسم متطابقان بالعين.

ثلاثة شروط، كلها رفض:
  ١. **بصمة الشكل** (`engine` + `surface`) لا تتكرّر في فيديوين متتاليين.
  ٢. **السطح `phone` ممنوع حين يكون الدليل وثيقةً** لا شاشةَ منتج: فقرة نصّ
     مصوَّرة داخل هاتف تجعل المشاهد يقرأ بدل أن يفهم.
  ٣. **لكل فيديو `form.skill`** يسمّي المهارة أو المرجع الذي بُني منه، من
     `skills/` أو `docs/Motion-Stack.md` — فلا يُبنى شيء بالعادة وحدها.

**عائلة البوستر مستثناة من الشرط الأول وحده** (توجيه المالك ٢٠٢٦-١٢-٢١: «بدي
الفيديوهات القادمه نفس الدزاين»): المحرّك والسطح ثابتان بأمره، فالتنويع يُقاس بما
تغيّر فعلاً وهو **المشاهد المرسومة**. يُرفض الفيديو إذا أخذ أكثر من نصف مشاهده من
أحد الثلاثة السابقة في المشروع نفسه.

    python3 check_form.py PROJECT VIDEO
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
# `contrast` أُضيف ٢٠٢٦-١٢-٢٠: عمودان متقابلان (في الحساب / على جوال،
# وكيل الدعم / المدير). كان مُدرَجاً في `atelier.FORMATS` قالباً ولم يكن
# سطحاً، فرفضه الحارس عند أول استعمال. السطح يُسجَّل حين يُستعمل، لا بعده.
SURFACES = {'phone', 'paper', 'diagram', 'counter', 'screen', 'stage', 'contrast'}


def base_id(v):
    """النسختان العربية والإنجليزية والتصحيح `-v2` فيديو واحد، فلا يُحسب أحدها تكراراً للآخر."""
    return re.sub(r'(-v\d+)?(-en)?$', '', v)


def arts(spec):
    """أسماء المشاهد المرسومة في فيديو العائلة، أو قائمة فارغة لغيره."""
    return [b.get('art') for b in spec.get('familyBeats') or []]


def reused(fam, prior):
    """الفيديو السابق الذي أُخذ منه أكثر من نصف المشاهد، مع عددها، أو None."""
    for vid, _, _, old in reversed(prior[-3:]):
        n = sum(a in old for a in fam)
        if n * 2 > len(fam):
            return vid, n
    return None


def forms(base, skip):
    """بصمات الفيديوهات المسلَّمة مرتّبةً بتاريخ تسليمها، أحدثها آخراً."""
    board = json.loads((ROOT / 'studio-state' / base.name / 'board.json')
                       .read_text(encoding='utf-8'))
    out = []
    for card in board.get('videos', []):
        vid = card.get('id')
        if not vid or base_id(vid) == base_id(skip) or card.get('stage') == 'hold':
            continue
        f = base / 'videos' / vid / 'edit/creative.json'
        if not f.is_file():
            continue
        spec = json.loads(f.read_text(encoding='utf-8'))
        form = spec.get('form') or {}
        out.append((vid, form.get('engine') or spec.get('engine') or 'reel',
                    form.get('surface') or ('phone' if not spec.get('engine') else '—'),
                    arts(spec)))
    return out


def main(pid, video):
    base = ROOT / '.studio-local/projects' / pid
    spec = json.loads((base / 'videos' / video / 'edit/creative.json')
                      .read_text(encoding='utf-8'))
    form = spec.get('form') or {}
    bad = []

    engine = form.get('engine') or spec.get('engine')
    surface = form.get('surface')
    skill = form.get('skill')
    evidence = form.get('evidence')

    if not engine or not surface or not skill or not evidence:
        bad.append('[رفض] ينقص `form`: يلزم engine وsurface وskill وevidence. '
                   'سمِّ المهارة أو المرجع الذي بنيتَ منه من `skills/` أو '
                   '`docs/Motion-Stack.md` — لا يُبنى شكل بالعادة وحدها.')
    if surface and surface not in SURFACES:
        bad.append(f'[رفض] سطح غير معروف: {surface} · المتاح {sorted(SURFACES)}')
    if surface == 'phone' and evidence == 'docs':
        bad.append('[رفض] الدليل وثيقة والسطح هاتف. فقرة نصّ داخل إطار هاتف '
                   'تجعل المشاهد يقرأ بدل أن يفهم. ارسم الاقتباس بمصدره '
                   'وتاريخه (surface=paper أو diagram) — إطار الهاتف لِما '
                   'يفعله المنتج على الشاشة فعلاً.')

    prior = forms(base, video)
    fam = arts(spec)
    if fam:
        hit = reused(fam, prior)
        if hit:
            bad.append(f'[رفض] {hit[1]} من {len(fam)} مشاهد مأخوذة من {hit[0]}. التصميم ثابت '
                       'بأمر المالك، والرسومات هي ما يتنوّع. ارسم مشاهد جديدة.')
    elif prior:
        vid, pe, ps, _ = prior[-1]
        if (pe, ps) == (engine, surface):
            bad.append(f'[رفض] الشكل نفسه مرّتين متتاليتين: {engine}/{surface} '
                       f'بُني به {vid} قبله مباشرة. نوِّع المحرّك أو السطح.')
    if not fam and len(prior) >= 2:
        last2 = {(e, s) for _, e, s, _ in prior[-2:]}
        if last2 == {(engine, surface)}:
            bad.append('[رفض] ثلاثة متتالية بالشكل نفسه.')

    if fam:      # ثيم متقاعد أو مكرّر يُرفض قبل رصيد الصوت
        from theme import trouble
        bad += [f'[رفض] {x}' for x in trouble(pid, video, spec)]

    for line in bad:
        print(line)
    if prior:
        tail = ' ← '.join(f'{e}/{s}' for _, e, s, _ in prior[-4:])
        print(f'\nالأربعة السابقة: {tail} ← [{engine}/{surface}]')
    print(f'النتيجة: {len(bad)} رفض')
    return 1 if bad else 0


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
