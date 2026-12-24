#!/usr/bin/env python3
"""توجيه الأداء الصوتي: ما يكتبه مدرّب الأداء فوق النصّ المعتمد، عرضاً وفحصاً وكتابة. لا يولّد صوتاً ولا يرسل طلباً.

    python3 delivery_text.py show PROJECT VIDEO                       السطر وتوجيهه معاً، وما يُحسب من الرصيد
    python3 delivery_text.py check PROJECT VIDEO                      الفحص وحده. الخروج ١ عند أي رفض
    python3 delivery_text.py apply PROJECT VIDEO FILE.json [--retake] يكتب التوجيه في creative.json، أو يرفضه كله
    python3 delivery_text.py realign PROJECT VIDEO TAKE               يبني توقيت تسجيل محفوظ من محاذاته الخام

FILE.json كما يعيده المدرّب:
    {"guide": 1, "why": "سطر واحد", "settings": {"stability": 0.5},
     "say": ["سطر لكل مشهد", null], "sayHook": "توجيه افتتاحية بديلة، أو قائمة على ترتيب الافتتاحيات"}
وnull في say معناها: يُقال كما هو.

في creative.json يبقى `line` هو المعتمد، وعليه الترجمة والتوقيت. و`say` ما يُرسل إلى المحرّك: كلمات السطر نفسها
بترتيبها، ويزيد وسماً ووقفة وترقيماً وتشكيلاً، أو يكتب كلمة بأبجديتها الصوتية /…/. والوسوم المقبولة في
delivery_tags.json وحده. والتوجيه للقادم: فيلم له تسجيل لا يُكتب عليه إلا بـ--retake حين يُؤذن بتسجيل جديد.
"""
import argparse, difflib, fnmatch, json, pathlib, re, subprocess, sys
import board, studio
from tools import voice

BOOK = json.loads(pathlib.Path(__file__).with_name('delivery_tags.json').read_text(encoding='utf-8'))
ALLOWED = {tag: kind for kind, row in BOOK['allowed'].items() for tag in row}
LIMITS = BOOK['limits']
KEYS = ('guide', 'why', 'settings', 'say', 'sayHook')
STACK = re.compile(r'(?:\[[^\[\]]*\][^\w\[\]]*){%d,}' % (LIMITS['stack'] + 1))   # بلا كلمة بينها
PAUSE = re.compile(r'<break time="(\d+(?:\.\d+)?)s" ?/>')
MARK = re.compile('[\u064b-\u0652\u0670]')


def tags(text):
    return re.findall(r'\[([^\[\]]*)\]', text or '')


def refusal(tag):
    """سبب رفض الوسم، أو None إن كان من القائمة."""
    if tag in ALLOWED:
        return None
    for why, row in BOOK['refused'].items():
        if any(fnmatch.fnmatch(tag, p) for p in row):
            return why
    near = difflib.get_close_matches(tag, ALLOWED, 1, .6)
    return 'ليس في delivery_tags.json' + (f'. الأقرب إليه [{near[0]}]' if near else '')


def dropped(line, say):
    """كلمات شُكّلت في السطر لتُنطق صحيحة وسقط تشكيلها أو بعضه من التوجيه."""
    out = []
    for (a, *_), (b, *_) in zip(voice.words(line), voice.words(say)):
        kept = iter(MARK.findall(b))
        if b[0] != '/' and not all(m in kept for m in MARK.findall(a)):
            out.append(a)
    return out


def line_faults(where, line, say, model):
    """أخطاء توجيه سطر واحد: [(رفض|إنذار، الموضع، السبب، النصّ)] بصيغة lint_copy."""
    if not isinstance(say, str) or not say.strip() or '\n' in say:
        return [('رفض', where, 'التوجيه نصّ في سطر واحد.', str(say))]
    out = []
    no = lambda why: out.append(('رفض', where, why, say))
    mind = lambda why: out.append(('إنذار', where, why, say))
    gap = voice.differs(line, say)
    if gap:
        no(f'التوجيه غيّر الكلام: في السطر «{gap[0] or "لا شيء"}» وفي التوجيه «{gap[1] or "لا شيء"}». '
           'اللفظ يُضبط بالتشكيل أو بالأبجدية الصوتية /…/، وتغيير الكلمة ملاحظة للمحرّر.')
    elif dropped(line, say):
        mind(f'سقط تشكيل كُتب في السطر ليُنطق صحيحاً: {"، ".join(dropped(line, say))}.')
    found = tags(say)
    breaks = re.findall(r'<break[^<>]*>', say, re.I)
    if model in voice.ACTS:
        for t in dict.fromkeys(found):
            if refusal(t):
                no(f'[{t}] {refusal(t)}.')
            elif ALLOWED[t] in BOOK['caution']:
                mind(f'[{t}] {BOOK["caution"][ALLOWED[t]]}.')
        if STACK.search(say):
            no(f'أكثر من {LIMITS["stack"]} وسمين متتاليين: اختر ما يصف الجملة.')
        if len(found) > LIMITS['line']:
            mind(f'{len(found)} وسوم في سطر واحد: بدّل الوسم حيث يتبدّل الأداء.')
        if breaks:
            no('<break> لمحرّك eleven_multilingual_v2 وحده. هنا اكتب [pause] أو «…».')
    else:
        if found:
            no(f'{model} يقرأ الوسم كلاماً مسموعاً. وجّهه بالترقيم وبـ<break time="0.6s" />.')
        if voice.IPA.search(say):
            no(f'{model} يقرأ الأبجدية الصوتية حروفاً. اترك الكلمة كما هي أو شكّلها.')
        if any(not (m := PAUSE.fullmatch(b)) or not 0 < float(m[1]) <= LIMITS['break'] for b in breaks):
            no(f'صيغة الوقفة <break time="0.6s" /> وحتى {LIMITS["break"]} ثوانٍ.')
    left = voice.IPA.sub(' ', voice.MARKUP.sub(' ', say))
    if re.search(r'[\[\]<>{}*_|\\]|(?<!\d)/|/(?!\d)', left):
        no('رمز لا يفهمه المحرّك أو قوس لم يُغلق أو شرطة مائلة ملتصقة بكلمة. '
           'الوسم [كذا]، والأبجدية الصوتية /كذا/ لكل كلمة وحدها وحولها فراغ.')
    return out


def script(spec):
    """الأسطر كما تُنطق: الافتتاحية المختارة ثم أسطر المشاهد."""
    hooks = spec.get('hooks') or ['']
    return [hooks[max(0, (spec.get('selected') or 1) - 1)]] + [s.get('line') or '' for s in spec.get('scenes', [])[1:]]


def openings(spec):
    said = (spec.get('delivery') or {}).get('sayHook')
    return [x for x in (said if isinstance(said, list) else [said]) if x]


def sent(spec):
    """ما يُرسل سطراً سطراً كما يختاره reel.speech: للافتتاحية ما كُتب لها في sayHook أو في المشهد الأول."""
    lines, say = script(spec), [str(s.get('say') or '') for s in spec.get('scenes', [])] or ['']
    say[0] = voice.opening(lines[0], [*map(str, openings(spec)), say[0]]) or say[0]
    return [s or line for s, line in zip(say, lines)]


def faults(spec, model, recorded=False):
    """فحص توجيه فيلم كامل. recorded: له تسجيل، فلا يُنبَّه على خلوّه من التوجيه (المُسلَّم لا يُعاد)."""
    note, out = spec.get('delivery') or {}, []
    if not isinstance(note, dict):
        return [('رفض', 'delivery', 'delivery كائن فيه settings وguide وwhy، لا نصّ.', str(note))]
    settings = note.get('settings') or None
    try:
        voice.tuned(model, settings)
    except ValueError as exc:
        out.append(('رفض', 'delivery.settings', f'إعداد لا يقبله المحرّك: {exc}.', json.dumps(settings, ensure_ascii=False)))
    lines, scenes = script(spec), spec.get('scenes', [])
    said = [(f'مشهد {n} · say', line, s['say']) for n, (s, line) in enumerate(zip(scenes, lines), 1) if s.get('say')]
    for say in openings(spec):
        twin = next((h for h in spec.get('hooks', []) if not voice.differs(h, str(say))), None)
        if twin:
            said.append(('delivery.sayHook', twin, say))
        else:
            out.append(('رفض', 'delivery.sayHook', 'كلماته لا تطابق أي افتتاحية من الثلاث.', str(say)))
    for where, line, say in said:
        out += line_faults(where, line, say, model)
    if len({say for _, line, say in said if line == lines[0] and isinstance(say, str) and not voice.differs(line, say)}) > 1:
        out.append(('رفض', 'delivery.sayHook', 'للافتتاحية المختارة توجيهان مختلفان: أبقِ واحداً، في sayHook أو في المشهد الأول.', lines[0]))
    for line in dict.fromkeys([*lines, *spec.get('hooks', [])]):
        if voice.MARKUP.search(line or ''):
            out.append(('رفض', 'line', 'الوسم مكانه say. وline هو المكتوب على الشاشة.', line))
    count = sum(len(tags(s)) for s in sent(spec))
    if count > LIMITS['film'] * len(lines):
        out.append(('إنذار', 'التوجيه', 'كثرت الوسوم: الوسم يبقى سارياً حتى الذي بعده، فبدّله حيث يتبدّل الأداء لا في كل جملة.',
                    f'{count} وسماً في {len(lines)} سطراً'))
    if not recorded and not settings and all(say == line for _, line, say in said):
        out.append(('إنذار', 'التوجيه', 'فيلم بلا توجيه أداء: مرّره على مدرّب الأداء (studio-voice) قبل التوليد.', f'{len(lines)} سطراً'))
    return out


def narrator(project, spec):
    """(المحرّك، اسم الراوي) كما سيُستعملان لهذه اللغة."""
    home, lang = board.state() / project, spec.get('lang') or 'ar'
    if lang == 'ar':
        row = board.read(home / 'production.json', {}).get('brand') or {}
    else:
        row = board.read(home / 'voices.json', {}).get(lang) or {}
    return row.get('model') or voice.model_id(), row.get('voiceLabel') or row.get('name')


def need(ok, why):
    if not ok:
        raise ValueError(why)


def load(project, video):
    edit = studio.project_dir(project) / 'videos' / studio.slug(video) / 'edit'
    spec = board.read(edit / 'creative.json', None)
    need(spec, f'لا يوجد {edit / "creative.json"}')
    need(isinstance(spec.get('delivery') or {}, dict), 'delivery في creative.json كائن لا نصّ')
    return edit, spec


def takes(edit):
    return sorted(p.parent.name for p in edit.glob('*/voice.mp3'))


def tell(rows):
    for level, where, why, text in rows:
        print(f'[{level}] {where}\n    {why}\n    «{text}»')
    bad = sum(r[0] == 'رفض' for r in rows)
    print(f'التوجيه: {bad} رفض · {len(rows) - bad} إنذار')
    return 1 if bad else 0


def total(spec):
    """سطر الحساب: المحسوب من الرصيد هو ما يُرسل، والوسم والوقفة حروف مدفوعة."""
    lines, said = script(spec), sent(spec)
    return (f'يُحسب من الرصيد {len(chr(10).join(said))} حرفاً، والسطور وحدها {len(chr(10).join(lines))} · '
            f'موجَّه {sum(a != b for a, b in zip(said, lines))} من {len(lines)} · الوسوم {sum(len(tags(s)) for s in said)}')


def show(project, video):
    edit, spec = load(project, video)
    model, label = narrator(project, spec)
    note = spec.get('delivery') or {}
    print(f'{project}/{video} · {label or "بلا راوٍ مثبَّت"} · {model} · الإعدادات {json.dumps(note.get("settings") or {})}'
          + (f' · الدليل {note["guide"]}' if note.get('guide') else '') + (f'\n{note["why"]}' if note.get('why') else ''))
    lines, said = script(spec), sent(spec)
    for n, (line, say) in enumerate(zip(lines, said), 1):
        same = say == line
        print(f'\n{n:>2} line  {line}\n   say   {"(كما هو)" if same else say}   [{len(line)}{"" if same else f" ← {len(say)}"}]')
    for say in openings(spec):
        if say != said[0]:
            print(f'\n   sayHook لافتتاحية بديلة   {say}   [{len(say)}]')
    print('\n' + total(spec))
    return 0


def check(project, video):
    edit, spec = load(project, video)
    return tell(faults(spec, narrator(project, spec)[0], bool(takes(edit))))


def apply(project, video, file, retake=False):
    """يكتب التوجيه كله أو لا يكتب شيئاً."""
    edit, spec = load(project, video)
    given = json.loads(pathlib.Path(file).read_text(encoding='utf-8-sig'))
    need(isinstance(given, dict) and not set(given) - set(KEYS), f'المفاتيح المقبولة: {"، ".join(KEYS)}')
    rows, say = spec['scenes'], given.get('say')
    need(isinstance(say, list) and len(say) == len(rows),
         f'say قائمة فيها سطر لكل مشهد ({len(rows)})، وnull لما يُقال كما هو. وصل {len(say) if isinstance(say, list) else "غيرها"}')
    need(given.get('guide') is None or type(given['guide']) is int, 'guide رقم إصدار الدليل')
    need(retake or not takes(edit), f'لهذا الفيلم تسجيل ({"، ".join(takes(edit))})، والتوجيه للقادم وحده. '
         'وإن أُذن بتسجيل جديد فأعد الأمر مع --retake')
    note = dict(coach='studio-voice', guide=given.get('guide'), settings=given.get('settings'),
                why=board.clean(given.get('why'), 300), sayHook=given.get('sayHook'))
    spec['delivery'] = {k: v for k, v in note.items() if v}
    for i, (row, line, s) in enumerate(zip(rows, script(spec), say)):
        s = ' '.join(s.split()) if isinstance(s, str) else s
        rows[i] = fresh = {}
        for k, v in row.items():
            if k != 'say':
                fresh[k] = v
            if k == 'line' and s and s != line:
                fresh['say'] = s
    if tell(faults(spec, narrator(project, spec)[0], True)):
        print('لم يُكتب شيء.')
        return 1
    board.write(edit / 'creative.json', spec)
    print(f'كُتب في {edit / "creative.json"}\n{total(spec)}')
    return 0


def realign(project, video, take):
    """بعد تسجيل حُفظ صوته وتعذّرت محاذاته: يعيد الردّ من الملفات المحفوظة، بلا توليد ولا رصيد."""
    folder = load(project, video)[0] / studio.slug(take)
    asked, raw = (board.read(folder / n, None) for n in ('request.json', 'raw-timing.said.json'))
    need(asked and raw and asked.get('said'), 'لا محاذاة خام محفوظة لهذا التسجيل')
    need(not (folder / 'raw-timing.json').exists(), 'توقيته مبنيّ أصلاً')
    align = voice.realign(asked['lines'], raw, asked['said'])
    seconds, cues = voice.settle(folder, asked['lines'], align, 60)
    voice.write_json(folder / 'raw-timing.json', align)
    import atelier
    ledger = atelier.load(project)
    row = ledger['narrations'].get(asked['fingerprint'])
    if row and row['status'] == 'check':
        row.update(status='ready', seconds=seconds)
        atelier.save(ledger)
    print(f'{take}: {len(cues)} سطراً في {seconds:.2f} ث، بلا رصيد')
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='do', required=True)
    for name, extra in (('show', ()), ('check', ()), ('apply', ('file',)), ('realign', ('take',))):
        q = sub.add_parser(name)
        for k in ('project', 'video', *extra):
            q.add_argument(k)
        if name == 'apply':
            q.add_argument('--retake', action='store_true')
    o = vars(p.parse_args(argv))
    return globals()[o.pop('do')](**o)


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    try:
        sys.exit(main())
    except (ValueError, KeyError, TypeError, OSError, argparse.ArgumentTypeError, subprocess.SubprocessError) as exc:
        sys.exit(f'توقّف: {exc}')
