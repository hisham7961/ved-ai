#!/usr/bin/env python3
"""قانون التشكيلة: لكل مشروع ثلاثة ثيمات على الأقل، ولا يتكرّر الثيم في عملين متتاليين.

الثابت في كل المشروع ألوانه وخطّه وشعاره، والثيم شكل العمل. القائمة في family.json الخاص بالمشروع:

    "skin": "alpha", "themes": [{"key": "alpha_arch", "name": "القوس", "since": "2026-12-22"}], "retired": ["alpha"]

و`skin` هو الثيم الأول، فيبقى من التشكيلة حتى يُكتب في retired. والهيئة التي تلبسها مشاريع كثيرة تُكتب قائمتها مرة واحدة،
بالحقلين themes وretired نفسيهما، في studio-state/SKIN/themes-family.json (مثل lynomia)، وتُقرأ لكل من skin عنده SKIN.

    python3 theme.py PROJECT               التشكيلة، وآخر استعمال لكل ثيم، والتالي المقترح
    python3 theme.py all                   المشاريع كلها، ومن ينقصه عن ثلاثة
    python3 theme.py PROJECT --drop ITEM   يشطب من السجل عملاً صُيّر ولن يخرج
    python3 theme.py --pick SPEC.json      ثيم صورة قبل رسمها، ويناديه motion/still.mjs
    python3 theme.py --log SPEC.json KEY   يقيّد الصورة بعد رسمها

الفيلم (creative.json) والصورة (مواصفتها) يطلبان ثيماً بعينه بحقل "theme"، ويخالفان القانون بسبب مكتوب في "themeWhy".
وبلا طلب يأخذ العمل أقدم الثيمات استعمالاً. والعمل واحد مهما تعدّدت ملفاته: العربي والإنجليزي والتصحيح ‎-v2 والبوستر
والستوري للموضوع نفسه بثيم واحد. وموضوع الصورة من حقل "topic"، وإلا من اسم ملفها: PROJECT-TOPIC-poster-ar.json.
مواصفة كتبت "skin" بيدها معاينة: لا يُختار لها ولا تُقيَّد.

السجل studio-state/PROJECT/themes.json سطر لكل ما خرج {item, kind, theme, at}، يُكتب عند بدء التصيير لا عند التخطيط.
وأول قراءة تملأ الماضي من إيصالات الأفلام وسجلّ الصور بالثيم الأول، فلا يبدأ التناوب من فراغ.
"""
import contextlib, datetime, fcntl, json, os, pathlib, re, sys

from check_form import base_id

ROOT = pathlib.Path(__file__).resolve().parent
LEAST = 3                                   # أقلّ ثيمات المشروع بقانون المالك
KINDS = 'poster|story|explainer|cover|carousel|card'
NONAME = 'بلا-موضوع'                       # صورة لا يُعرف موضوعها: كل واحدة عمل جديد، فلا يتجمّد ثيمها


def load(path, empty):
    return json.loads(path.read_text(encoding='utf-8')) if path.is_file() else empty


def state(project):
    return ROOT / 'studio-state' / project


def film(project, video):
    return ROOT / '.studio-local/projects' / project / 'videos' / video


def shared(ident):
    """قائمة الهيئة التي تلبسها مشاريع كثيرة، مكتوبة مرة واحدة."""
    return load(state(ident['skin']) / 'themes-family.json', {}) if ident.get('skin') else {}


def retired(ident):
    return [*(ident.get('retired') or []), *(shared(ident).get('retired') or [])]


def collection(ident):
    """تشكيلة المشروع بترتيبها وبلا متقاعد: الأول skin، ثم ثيمات العائلة، ثم ثيمات المشروع."""
    out = {ident['skin']: {'key': ident['skin']}} if ident.get('skin') else {}
    for t in [*(shared(ident).get('themes') or []), *(ident.get('themes') or [])]:
        t = {'key': t} if isinstance(t, str) else t
        if not re.fullmatch(r'[A-Za-z]\w*', t.get('key') or '', re.A):
            raise SystemExit(f'توقف: مفتاح ثيم غير صالح في القائمة: {t.get("key")!r}. حروف إنجليزية وأرقام و_ فقط.')
        out[t['key']] = {**out.get(t['key'], {}), **t}
    return [t for t in out.values() if t['key'] not in retired(ident)]


def drawn():
    """مفاتيح الهيئات التي يعرفها المحرّك من سجلّه skins/index.ts، أو None إن لم يُقرأ."""
    f = ROOT / 'motion/src/family/skins/index.ts'
    m = re.search(r'\bskins\b[^=\n]*=\s*\{(.*)', f.read_text(encoding='utf-8'), re.S) if f.is_file() else None
    if not m:
        return None
    depth, parts = 1, ['']
    for c in m[1]:                          # قيمة الهيئة قد تكون كائناً داخله أقواس، فالمفتاح أول كلمة في كل خانة خارجية
        depth += (c in '{([') - (c in '})]')
        if not depth:
            break
        if c == ',' and depth == 1:
            parts.append('')
        else:
            parts[-1] += c
    return {k[1] for p in parts if (k := re.match(r"\s*['\"]?([A-Za-z_]\w*)", p))}


def ready(ident):
    """ما يُستعمل الآن من التشكيلة: غير متقاعد، ومرسوم في المحرّك."""
    known = drawn(); return [t['key'] for t in collection(ident) if known is None or t['key'] in known]


def topic(spec, file, project):
    """موضوع الصورة: حقل topic، وإلا اسم ملفها بلا المشروع والنوع واللغة والنسخة."""
    name = re.sub(rf'^{re.escape(project)}(?=[-_]|$)', '', pathlib.Path(file).stem)
    name = re.sub(r'[-_]v\d+$', '', name)
    name = re.sub(r'[-_](ar|en)$', '', name)
    return spec.get('topic') or re.sub(rf'(^|[-_])({KINDS})$', '', name).strip('-_') or NONAME


def past(project, ident):
    """ما خرج قبل السجل: أفلام العائلة من إيصالاتها، والصور من images.json بلا تاريخ لأنه لا يحمله.
    وكله بالثيم الأول، لأن المشروع لم يكن له غيره. ولا تُسأل الخطة المحلية: قد تكون أُعيد بناؤها بثيم جديد لم يخرج."""
    first, out = [*retired(ident), ident.get('skin')][0], {}
    for x in load(ROOT / 'studio-state/images.json', []):
        if x.get('project') == project and x.get('kind') in ('poster', 'story', 'explainer'):
            item = x.get('topic') or topic({}, x.get('name', ''), project)
            out.setdefault((item, x['kind']), {'item': item, 'kind': x['kind'], 'theme': first, 'at': ''})
    for f in sorted(state(project).glob('receipts/*/*.json')):
        d = load(f, {}); v, at = d.get('video'), d.get('verifiedAt') or ''
        spec = load(film(project, v) / 'edit/creative.json', None) if v else {}
        if spec is not None and 'familyBeats' not in spec:
            continue                        # فيلم بلا هيئة: لا ثيم له
        old = out.get((v, 'film'))
        out[(v, 'film')] = {'item': v, 'kind': 'film', 'theme': first, 'at': min(at, old['at']) if old else at}
    return sorted(out.values(), key=lambda r: r['at'])


def history(project, ident):
    f = state(project) / 'themes.json'
    return load(f, []) if f.is_file() else past(project, ident)


@contextlib.contextmanager
def ledger(project):
    """السجل للكتابة: قفل على مجلد المشروع لأن التصيير متوازٍ، واستبدال دفعة واحدة فلا يُقرأ ملف ناقص."""
    here = state(project); fd = os.open(here, os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        rows = history(project, load(here / 'family.json', {}))
        yield rows
        tmp = here / f'.themes-{os.getpid()}.json'
        tmp.write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n', encoding='utf-8')
        os.replace(tmp, here / 'themes.json')
    finally:
        os.close(fd)


def write(rows, item, kind, theme):
    """سطر العمل. إعادة التصيير بالثيم نفسه تُبقيه مكانه، وما خرج بثيم آخر يُكتب من جديد آخراً."""
    old = [r for r in rows if (r['item'], r['kind']) == (item, kind) and item != NONAME]
    if any(r['theme'] == theme for r in old):
        return
    rows[:] = [r for r in rows if r not in old]
    rows.append({'item': item, 'kind': kind, 'theme': theme,
                 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')})


def record(project, item, kind, theme):
    with ledger(project) as rows:
        write(rows, item, kind, theme)


def claim(project, item, theme, spec):
    """يقيّد الفيلم عند بدء تصييره. وفيلمان يُجهَّزان معاً قد يختاران الثيم نفسه: الثاني يتوقف هنا قبل دقائق التصيير لا بعدها."""
    with ledger(project) as rows:
        work = base_id(item); prior, last = before(rows, work); again = any(base_id(r['item']) == work and r['theme'] == theme for r in rows)
        if theme == last and not again and not str(spec.get('themeWhy') or '').strip() and len(ready(load(state(project) / 'family.json', {}))) > 1:
            raise SystemExit(f'توقف: {prior} أخذ الثيم {theme} أثناء تجهيز هذا الفيلم. أعد الأمر نفسه فيأخذ التالي بالدور.')
        write(rows, item, 'film', theme)


def before(rows, work):
    """آخر عمل غيره: موضوعه وثيمه. مكان العمل أول ظهوره بثيمه، فنسخة إنجليزية متأخّرة لا تقفز بفيلمها إلى الأمام."""
    works = {}
    for r in rows:
        name = base_id(r['item'])
        if name != work and works.get(name) != r['theme']:
            works.pop(name, None); works[name] = r['theme']
    return list(works.items())[-1] if works else (None, None)


def ranked(keys, rows, last):
    """التشكيلة من الأقدم استعمالاً: ما لم يُستعمل أولاً بترتيب القائمة، وثيم العمل السابق أبعد الخيارات."""
    seen = {r['theme']: i for i, r in enumerate(rows)}
    return sorted(keys, key=lambda k: (k == last, seen.get(k, -1)))


def choose(ident, spec, project, item, kind):
    """(المفتاح، ولماذا، وما يمنعه إن وُجد). لا يكتب شيئاً ولا يطبع."""
    keys, off, able = [t['key'] for t in collection(ident)], retired(ident), ready(ident)
    rows, work = history(project, ident), None if item == NONAME else base_id(item)
    want, why = spec.get('theme'), str(spec.get('themeWhy') or '').strip()
    kin = [r for r in rows if base_id(r['item']) == work and (r['item'], r['kind']) != (item, kind) and r['theme'] in able]
    own = [r for r in rows if work and (r['item'], r['kind']) == (item, kind) and r['theme'] in able]
    prior, last = before(rows, work); have = '، '.join(able) or 'لا شيء'
    if want:
        if want in off:
            return want, '', f'الثيم {want} متقاعد، فلا يُستعمل في عمل قادم. المتاح: {have}'
        if want not in keys:
            return want, '', f'الثيم {want} ليس في تشكيلة {project}. المتاح: {have}'
        if want not in able:
            return want, '', f'الثيم {want} في القائمة وليس في محرّك الحركة بعد (skins/index.ts). المتاح: {have}'
        if kin and kin[-1]['theme'] != want and not why:
            return want, '', (f"{work} خرج منه {kin[-1]['kind']} بثيم {kin[-1]['theme']}، والعمل الواحد بثيم واحد. احذف theme، أو اكتب السبب "
                              f'في themeWhy، أو اشطب القديم إن لم يخرج: python3 theme.py {project} --drop {work}')
        if want == last and len(able) > 1 and not why:
            return want, '', (f'الثيم {want} أخذه العمل السابق {prior}، ولا يتكرّر في عملين متتاليين. التالي بالدور: '
                              f'{ranked(able, rows, last)[0]}. وإن كان مقصوداً فاكتب السبب في themeWhy')
        return want, f'مطلوب · {why}' if why else 'مطلوب', ''
    if not able:
        return None, '', f'لا ثيم متاح في {project}: كلها متقاعدة أو خارج المحرّك. أضف واحداً في family.json'
    for r in [*kin[-1:], *own[-1:]]:
        return r['theme'], f"العمل نفسه خرج به ({r['item']} · {r['kind']})", ''
    plan = load(film(project, item) / 'family-plan.json', {}).get('skin') if kind == 'film' else None
    if plan in able and plan != last:
        return plan, 'خطته السابقة به', ''   # ما عوينت به المشاهد لا يتبدّل بين الخطة والتصيير
    return ranked(able, rows, last)[0], 'الأقدم استعمالاً', ''


def pick(ident, spec, project, item, kind, say=print):
    """مفتاح ثيم هذا العمل، أو توقّف بسببه. مشروع بلا skin لا ثيم له."""
    if not ident.get('skin'):
        return None
    key, why, stop = choose(ident, spec, project, item, kind)
    if stop:
        raise SystemExit('توقف: ' + stop)
    n = len(collection(ident))
    say(f'الثيم: {key} · {why}' + (f' · تنبيه: تشكيلة {project} فيها {n} والقانون {LEAST} على الأقل' if n < LEAST else ''))
    return key


def trouble(project, video, spec):
    """لفحص الشكل قبل الصوت: قائمة فيها سبب الرفض، أو فارغة."""
    ident = load(state(project) / 'family.json', {})
    stop = choose(ident, spec, project, video, 'film')[2] if ident.get('skin') else ''
    return [stop] if stop else []


def still(file):
    """مواصفة صورة: (المواصفة، المشروع، الموضوع)، أو مشروع فارغ لمعاينة كتبت هيئتها بيدها."""
    spec = json.loads(pathlib.Path(file).read_text(encoding='utf-8')); project = spec.get('project')
    return (spec, project, topic(spec, file, project)) if project and not spec.get('skin') else (spec, None, '')


def many(n, one, two, few, lots):
    return one if n == 1 else two if n == 2 else f'{n} {few if n % 100 in range(3, 11) else lots}'


def show(project, ident):
    rows, keys = history(project, ident), collection(ident); prior, last = before(rows, None); known = drawn()
    print(f"{project} · {many(len(keys), 'ثيم واحد', 'ثيمان', 'ثيمات', 'ثيماً')}" + ('' if len(keys) >= LEAST else f" · ينقصه {many(LEAST - len(keys), 'ثيم', 'ثيمان', 'ثيمات', 'ثيماً')} عن القانون"))
    for t in [*keys, *({'key': k, 'name': 'متقاعد'} for k in dict.fromkeys(retired(ident)))]:
        use = [r for r in rows if r['theme'] == t['key']]; works = list(dict.fromkeys(base_id(r['item']) for r in use))
        print(f"  {t['key']:<20} {t.get('name', ''):<16} " + (f"{many(len(works), 'عمل واحد', 'عملان', 'أعمال', 'عملاً')} · آخرها {works[-1]} · {(use[-1]['at'] or 'قبل السجل')[:10]}" if use else 'لم يُستعمل')
              + ('' if known is None or t['key'] in known else ' · ليس في محرّك الحركة بعد'))
    able = ready(ident)
    print(f"  العمل السابق: {prior or 'لا شيء'}{f' بثيم {last}' if last else ''} · التالي المقترح: {ranked(able, rows, last)[0] if able else 'لا شيء'}")


def table():
    homes = sorted(f.parent.name for f in (ROOT / 'studio-state').glob('*/family.json')); short = []
    for p in homes:
        ident = load(state(p) / 'family.json', {})
        if not ident.get('skin'):
            continue
        keys, able, rows = [t['key'] for t in collection(ident)], ready(ident), history(p, ident); _, last = before(rows, None)
        if len(keys) < LEAST:
            short.append(p)
        print(f"{'✓' if len(keys) >= LEAST else '✗'} {p:<22} {len(keys)}  {'، '.join(keys) or '—'}  ·  السابق {last or '—'}  ·  التالي {(ranked(able, rows, last) or ['—'])[0]}")
    print(f'\nينقصها ثيمات عن {LEAST}: {"، ".join(short)}' if short else f'\nكل المشاريع عندها {LEAST} فأكثر')


def main(args):
    if args[:1] == ['--pick'] and len(args) == 2:
        spec, project, item = still(args[1]); key = None
        if project:
            say = lambda x: print(x, file=sys.stderr)
            if item == NONAME:
                say('تنبيه: لا موضوع في اسم ملف الصورة ولا في حقل topic، فلا يُعرف أن بوسترها وستوريها عمل واحد')
            key = pick(load(state(project) / 'family.json', {}), spec, project, item, spec.get('kind') or 'poster', say)
        print(key or spec.get('skin') or ''); return 0
    if args[:1] == ['--log'] and len(args) == 3:
        spec, project, item = still(args[1])
        if project and args[2]:
            record(project, item, spec.get('kind') or 'poster', args[2])
        return 0
    if args == ['all']:
        table(); return 0
    if not args or args[0].startswith('-') or not (state(args[0]) / 'family.json').is_file():
        print(__doc__ if not args or args[0].startswith('-') else f'لا مشروع باسم {args[0]} في studio-state'); return 2
    if args[1:2] == ['--drop'] and len(args) == 3:
        with ledger(args[0]) as rows:
            left = [r for r in rows if base_id(r['item']) != base_id(args[2])]; gone = len(rows) - len(left); rows[:] = left
        print(f'شُطب {gone} من السجل' if gone else f'لا عمل باسم {args[2]} في السجل'); return 0 if gone else 1
    if len(args) != 1:
        print(__doc__); return 2
    show(args[0], load(state(args[0]) / 'family.json', {})); return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
