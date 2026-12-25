"""فحص خفيف بلا كلود: هل في شغل مستحق الآن، ومتى أقرب موعد؟ يقرأ ملفات الحالة وحدها. لا شبكة ولا نموذج ولا رصيد.

يُستدعى من cycle.py:
    python3 cycle.py due                    مستحق أم لا، ولماذا، وهل يُجدوَل استئناف ومتى. الخروج ٠ مستحق، و٣ لا شيء
    python3 cycle.py watch --minutes 100    الفحص نفسه في الخلفية حتى يستحق شغل، ويعيد رفع المعتمد الذي تعثّر وحده
    python3 cycle.py wake --id trig_… --at …   يقيّد المهمة المجدولة الوحيدة، وبلا --id يمحوها بعد حذفها

لماذا يسبق الفحص الجدولة ولا يتبعها: المجدوِل يفتح جلسة كلود أولاً ويعطيها الرسالة، ثم تعمل أول أداة. فمن يفحص بعد
الفتح دفع ثمن النداء (قيس ٢٥ ديسمبر ٢٠٢٦، والأرقام في docs/Autonomy.md). وكل ما يستحق هنا يُعرف موعده لحظة انتهاء الدورة:
ربع ساعة بعدها إن بقي طابور، ووقت رصد اليوم، ومحاولة الرفع القادمة. فإن لم يوجد موعد لا تُجدوَل مهمة ولا يُستدعى كلود.
"""
import datetime as dt, json
from pathlib import Path

GAP = 15                      # دقيقة بعد نهاية الدورة (توجيه المالك ٢٠٢٦-١٢-١٩)
TRENDS = (7, 42)              # رصد الصباح، وله مهمته اليومية المجدولة
LATE = 45                     # دقيقة تُترك لمهمة الصباح قبل أن يُعدّ رصد اليوم فائتاً
STUCK = 6                     # ساعات: قفل أقدم منها دورة انقطعت ولم تُغلق
THIN = 4                      # أفكار غير منفَّذة لمشروع: تحتها يُستحق بحث يملأ بنكه
DAYS = 60                     # أيام تبقى في سجل الفحوص


def when(v):
    try: t = dt.datetime.fromisoformat(str(v)); return t if t.tzinfo else None
    except ValueError: return None


def read(path, default):
    try: return json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


def ideas(home):
    """{المشروع: أفكار لم تُنفَّذ} من بيانات الخطة. المدموج والمتروك والموقوف لا يُعدّ."""
    out = {}
    for f in sorted((home / 'plans/data').glob('*.json')):
        d = read(f, None); d = d if isinstance(d, list) else [*(d.get('items') or []), *(d.get('videos') or [])] if isinstance(d, dict) else []
        for x in d:
            if not isinstance(x, dict) or not x.get('project'): continue
            live = not (x.get('made') or x.get('hold') or x.get('merge') or x.get('dupOf') or 'نترك' in str(x.get('decision')))
            out[x['project']] = out.get(x['project'], 0) + live
    return out


def facts(home):
    """ما يُقرأ من الذاكرة الخاصة (مجلد studio-overview) للفحص. ملف غائب أو معطوب لا يوقفه."""
    home = Path(home)
    last = max((f.stem for f in (home / 'trends').glob('20*.json')), default='')
    return dict(trends=last, ideas=ideas(home), uploads=[r for r in (read(home / 'uploads.json', {}) or {}).get('rows', []) if isinstance(r, dict) and r.get('state') != 'done'])


def look(d, f, at):
    """الحكم. d حال الطابور كما يحفظها cycle.py، وf من facts، وat الوقت. دالة بلا قراءة ولا كتابة، فتُختبر بأي وقت وحال."""
    due, ahead = [], []                                             # المستحق الآن، والقادم: (الوقت، النوع، الوصف)
    if d.get('stopped', True):
        return dict(at=at.isoformat(timespec='seconds'), due=False, stopped=True, reasons=[], why='موقوف بطلب المالك. لا فحص يستأنف قبل كلامه', next='', kind='', schedule='')
    waiting = [x for x in d.get('queue', []) if x.get('status') == 'queued']; lock = d.get('lock')
    if lock:
        end = (when(lock.get('since')) or at) + dt.timedelta(hours=STUCK)
        (due.append(('stuck', f"دورة لم تُغلق منذ {lock.get('since')} على {lock.get('task')}")) if end <= at else ahead.append((end, 'stuck', 'دورة شغّالة الآن')))
    elif waiting:
        t = when(d.get('resumeAt')) or ((when((d.get('lastCycle') or {}).get('endedAt')) or at - dt.timedelta(minutes=GAP)) + dt.timedelta(minutes=GAP))
        (due.append(('queue', f'{len(waiting)} مهمة بالطابور، ومرّت {GAP} دقيقة على آخر دورة')) if t <= at else ahead.append((t, 'queue', f'استئناف الطابور ({len(waiting)} مهمة)')))
    morning = at.replace(hour=TRENDS[0], minute=TRENDS[1], second=0, microsecond=0); today = at.date().isoformat()
    if f.get('trends', '') < today:
        (due.append(('research', 'رصد اليوم لم يُحفظ وفات موعده')) if at >= morning + dt.timedelta(minutes=LATE) else ahead.append((max(morning, at), 'trends', 'رصد الصباح')))
    else: ahead.append((morning + dt.timedelta(days=1), 'trends', 'رصد الصباح'))
    thin = sorted(p for p, n in f.get('ideas', {}).items() if n < THIN)
    if thin: due.append(('research', f"بنك الأفكار قارب على النفاد ({len(thin)} مشروع): " + '، '.join(thin[:6])))
    for r in f.get('uploads', []):
        if r.get('state') in ('stuck', 'lost'): due.append(('upload', f"رفع {r.get('name')} تعثّر ويحتاج نظرة: {str(r.get('why') or '')[:120]}"))
        elif when(r.get('next')): ahead.append((max(when(r['next']), at), 'retry', f"إعادة رفع {r.get('name')}"))
    ahead.sort(key=lambda x: x[0]); first = ahead[0] if ahead else None
    plan = next((x for x in ahead if x[1] in ('queue', 'stuck')), None)         # الرصد له مهمته، والرفع يعيده السكربت وحده
    return dict(at=at.isoformat(timespec='seconds'), due=bool(due), stopped=False, reasons=[dict(kind=k, what=w) for k, w in due],
                why='، ثم '.join(w for _, w in due) if due else 'دورة شغّالة الآن' if lock else 'الطابور فاضٍ' if not waiting else 'لم يحن موعد الاستئناف',
                next=first[0].isoformat(timespec='seconds') if first else '', kind=first[2] if first else '', schedule='' if due or not plan else plan[0].isoformat(timespec='seconds'))


# ——— سجل الفحوص: عدد لكل يوم، لا سطر لكل فحص ———
def note(home, r, by='session'):
    """يعدّ الفحص في يومه. by: session قبل نهاية الدور، وwatch في الخلفية، وwake فحص أول بعد أن فتح المجدوِل كلود."""
    import board
    f = Path(home) / 'checks.json'
    if not f.parent.is_dir(): return
    with board.locked('checks'):
        d = read(f, {}) or {}; day = d.setdefault('days', {}).setdefault(r['at'][:10], {}); k = day.setdefault(by, dict(n=0, due=0))
        k['n'] += 1; k['due'] += bool(r['due']); d['days'] = dict(sorted(d['days'].items())[-DAYS:])
        d['last'] = {**{x: r[x] for x in ('at', 'due', 'stopped', 'why', 'next', 'kind', 'schedule')}, 'by': by}; board.write(f, d)


def data(home):
    """للوحة: الفحوص في آخر سبعة أيام، وكم فتح المجدوِل كلود بلا شغل."""
    d = read(Path(home) / 'checks.json', {}) or {}; days = list((d.get('days') or {}).items())[-7:]
    if not days: return None
    add = lambda by, k: sum((x.get(by) or {}).get(k, 0) for _, x in days)
    light = add('session', 'n') + add('watch', 'n')
    return dict(since=days[0][0], light=light, idle=light - add('session', 'due') - add('watch', 'due'), wakes=add('wake', 'n'), empty=add('wake', 'n') - add('wake', 'due'), last=d.get('last'))
