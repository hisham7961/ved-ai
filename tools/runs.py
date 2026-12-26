"""سجل التشغيل الفعلي، وحارس المساحة قبل كل عملية ثقيلة.

كل أداة من أدوات الاستوديو تكتب سطراً واحداً عن كل تشغيل لها، وحدها وبلا تذكير: اسمها، والمشروع، والموظف، والحال،
والنتيجة، والزمن، والرصيد، ونوع الاستعمال. السطر يكتبه مراقب خارج الأداة، فيُسجَّل ما انهار وما قُتل أيضاً.

نوع الاستعمال (mode):
  production  تشغيل لعمل حقيقي بعد «ابدا العمل»، أو لعمل طلبه المالك بعينه (STUDIO_OWNER_SAID)
  test        تجربة أو فحص، ومنه كل تشغيل للإنتاج والطابور موقوف
  upkeep      لوحة ونسخة احتياطية ومعرفة وصحة: تشغيل حقيقي ليس إنتاجاً
يُغلب بـ STUDIO_RUN=production|test|upkeep، وoff لا يسجّل (الاختبارات الآلية). والموظف من STUDIO_WHO، وبلاه صاحب الأداة المعتاد.

    python3 tools/runs.py show [--mode test] [--name NAME] [--project P]   آخر التشغيلات
    python3 tools/runs.py sum                                             لكل أداة: كم مرة وبأي نوع وكم تعثّرت
    python3 tools/runs.py add NAME --who ROLE --project P --item I [--kind staff]   لمهارة تُقرأ أو موظف يُكلَّف: ما لا يُشغَّل كأداة
    python3 tools/runs.py room                                            المساحة، وما تحتاجه كل عملية، وأكبر المجلدات. لا يحذف

السجل خاص: studio-state/studio-overview/runs/YYYY-MM.jsonl. لا يُكتب فيه نصّ الأمر ولا كلام ولا مسار، بل اسم الأمر الفرعي وحده.
"""
import collections, datetime as dt, json, os, re, shutil, signal, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TZ = dt.timezone(dt.timedelta(hours=3))
GB = 2 ** 30
FLOOR = 1.5          # يبقى فاضياً دائماً: تحته تتعطّل كتابة الذاكرة نفسها
LOW = .8             # أثناء عمل ثقيل: ينزل الفاضي تحت هذا فتُوقف العملية بدل أن يمتلئ القرص
BUSY = 75            # رمز الخروج حين لا تكفي المساحة
MODES = ('production', 'test', 'upkeep')
# ما تحتاجه العملية من مساحة مؤقتة بالغيغا، فوق FLOOR. الأسماء كما يكتبها السجل، و«اسم:أمر» لأمر بعينه
NEED = {'remotion_build.py': 1.2, 'manim_build.py': .8, 'rebuild.py': 1.5, 'remaster.py': .6, 'line.py': 1.5, 'film_kit.py': .5, 'v3.py:render': .8, 'normalise.py': .3,
        'backup.py': 1.2, 'tools/draft.py': .4, 'tools/reel.py': .8, 'tools/capture.py': .4, 'deliver.py': .3, 'even.py': .2, 'voice_card.py': .3, 'creative.py:build': .4,
        'motion/render.mjs': 1.0, 'motion/family.mjs': .8, 'motion/fast.mjs': .6, 'motion/paper.mjs': .8, 'motion/proof.mjs': .8, 'motion/samples.mjs': .8, 'motion/sheet.mjs': .5, 'Blender': .5}
UPKEEP = {'board.py', 'board_hub.py', 'board_media.py', 'publish_board.py', 'backup.py', 'handoff.py', 'cycle.py', 'cost.py', 'knowledge.py', 'lab.py', 'trends.py', 'team.py', 'access.py', 'integrations.py',
          'check_voice.py', 'drive_organise.py', 'cloud.py', 'studio.py', 'tools/vault.py', 'badges.py', 'theme.py', 'planner.py'}
ENGINE = {'remotion_build.py': 'Remotion', 'rebuild.py': 'Remotion', 'motion/render.mjs': 'المحرّك المحلي', 'motion/family.mjs': 'Remotion', 'motion/paper.mjs': 'Remotion', 'motion/proof.mjs': 'Remotion', 'motion/samples.mjs': 'Remotion',
          'motion/fast.mjs': 'المصيّر السريع', 'motion/still.mjs': 'المصيّر السريع', 'manim_build.py': 'Manim', 'tools/reel.py': 'المحرّك المحلي', 'line.py': 'المصيّر السريع', 'v3.py:render': 'المحرّك المحلي',
          'normalise.py': 'ffmpeg', 'even.py': 'ffmpeg', 'check_frames.py': 'ffmpeg', 'tools/draft.py': 'ffmpeg', 'review_av.py': 'ffmpeg', 'trim_take.py': 'ffmpeg', 'motion_trace.py': 'ffmpeg', 'deliver.py': 'ffmpeg'}
OWNER = {'reviewer': 'check_brand.py check_form.py check_frames.py check_lang.py check_purpose.py check_shots.py lint_copy.py product_rules.py review_av.py badges.py verify_shots.py alike.py motion_trace.py tools/vault.py tools/check_edges.py tools/check_motion.py lux/shot.mjs motion/words.mjs motion/rules.mjs'.split(),
         'voice': 'tools/voice.py even.py normalise.py remaster.py trim_take.py delivery.py voice_card.py'.split(), 'script': 'delivery_text.py stamp_captions.py srt_split.py'.split(), 'publish': 'publish.py film_kit.py planner.py'.split(),
         'designer': 'theme.py manim_build.py tools/cardgen.py Blender motion/still.mjs motion/sheet.mjs motion/thumb.mjs'.split(), 'editor': 'remotion_build.py rebuild.py tools/reel.py tools/draft.py chapters.py motion/family.mjs motion/fast.mjs motion/render.mjs motion/paper.mjs motion/proof.mjs'.split(),
         'trends': ['trends.py'], 'analyst': ['cost.py']}
WHO = {t: w for w, l in OWNER.items() for t in l}
_note = {}


def now(): return dt.datetime.now(TZ).isoformat(timespec='seconds')
def book(): return ROOT / 'studio-state/studio-overview/runs'


def free():
    """الفاضي فعلاً بالغيغا، في مكان العمل وفي المؤقت معاً: الأقل يحكم."""
    import tempfile
    got = [shutil.disk_usage(p).free / GB for p in {str(ROOT), tempfile.gettempdir()} if os.path.isdir(p)]
    return min(got)


def room(name, need=None):
    """None إن كفت المساحة، وإلا سبب الإيقاف بكلام مفهوم. لا يحذف شيئاً ولا يقترح حذف شيء بعينه."""
    need = NEED.get(name, 0) if need is None else need
    if not need: return None
    floor = max(FLOOR, float(os.environ.get('STUDIO_FLOOR_GB') or 0)); have = free()
    if have >= floor + need: return None
    return f'توقف قبل البدء: المساحة لا تكفي لـ{name}. الفاضي {have:.1f} غ.ب، ويلزم {floor + need:.1f} ({need:.1f} للعملية و{floor:.1f} تبقى فاضية). لم يُحذف شيء ولم يبدأ شيء. شوف الأكبر: python3 tools/runs.py room'


def write(row):
    """سطر واحد بكتابة واحدة في آخر الملف: كاتبان معاً لا يخلطان سطريهما."""
    if not (ROOT / 'studio-state').is_dir(): return False
    d = book(); d.mkdir(parents=True, exist_ok=True)
    fd = os.open(d / f"{row['at'][:7]}.jsonl", os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o644)
    try: os.write(fd, (json.dumps({k: v for k, v in row.items() if v not in (None, '')}, ensure_ascii=False) + '\n').encode())
    finally: os.close(fd)
    return True


def stopped():
    try: return bool(json.loads((ROOT / '.studio-local/studio/cycle.json').read_text(encoding='utf-8')).get('stopped', True))
    except (OSError, ValueError): return True


def mode(name):
    m = os.environ.get('STUDIO_RUN', '')
    if m in MODES: return m
    if name in UPKEEP: return 'upkeep'
    return 'production' if os.environ.get('STUDIO_OWNER_SAID', '').strip() or not stopped() else 'test'


def project(argv):
    names = lambda s: s and re.fullmatch(r'[a-z0-9][a-z0-9-]{1,40}', s) and (ROOT / 'studio-state' / s / 'board.json').is_file()
    return next((a for a in (os.environ.get('STUDIO_PROJECT', ''), *argv[1:4]) if names(a)), '')


def verb(argv):
    """الأمر الفرعي وحده إن كان كلمة إنجليزية قصيرة وليس مشروعاً: لا نصّ ولا مسار."""
    return next((a for a in argv[1:4] if re.fullmatch(r'[a-z]{2,14}', a) and not (ROOT / 'studio-state' / a).is_dir()), '')


def label(file):
    p = Path(file).resolve()
    try: return p.relative_to(ROOT).as_posix()
    except ValueError: return p.name


def note(**fields):
    """تكتبه الأداة أثناء عملها: credits للرصيد، وitem للعمل. يصل إلى المراقب عبر ملف صغير يمحوه هو."""
    _note.update(fields); f = os.environ.get('STUDIO_RUN_NOTE')
    if f:
        try: Path(f).write_text(json.dumps(_note), encoding='utf-8')
        except OSError: pass


def row(name, began, code, argv, extra=None, before=None):
    who = os.environ.get('STUDIO_WHO', ''); extra = extra or {}
    crash = extra.pop('crash', 0)
    r = dict(at=now(), name=name, kind='tool', op=verb(argv), project=extra.pop('project', '') or project(argv), who=who or WHO.get(name, 'producer'), byDefault=None if who else 1, mode=mode(name),
             result='ok' if code == 0 else 'space' if code == BUSY else 'refused' if code in (1, 2) and not crash else 'killed' if code < 0 or code > 128 else 'failed', code=code or None, seconds=round(time.time() - began, 1),
             engine=ENGINE.get(f'{name}:{verb(argv)}') or ENGINE.get(name), via=os.environ.get('STUDIO_RUN_VIA'), **extra)
    if before is not None and NEED.get(name): r['disk'] = round(before - free(), 2)
    return r


def start(file):
    """أول سطر في main كل أداة. الابن يكمل عمل الأداة، والأب ينتظره ويسجّل نتيجته ويخرج برمزه نفسه."""
    argv = sys.argv; name = label(file); began = time.time(); op = f'{name}:{verb(argv)}'
    if os.environ.get('STUDIO_RUN') == 'off' or {'-h', '--help'} & set(argv): return
    need = NEED.get(op, NEED.get(name, 0) if not any(k.startswith(name + ':') for k in NEED) else 0)
    why = room(name, need)
    if why:
        write(row(name, began, BUSY, argv)); print(why, file=sys.stderr); sys.exit(BUSY)
    if not hasattr(os, 'fork') or not (ROOT / 'studio-state').is_dir(): return
    import tempfile
    sys.stdout.flush(); sys.stderr.flush(); before = free() if need else None
    fd, path = tempfile.mkstemp(prefix='run-', suffix='.json'); os.close(fd)
    pid = os.fork()
    if not pid:
        first = not os.environ.get('STUDIO_RUN_VIA'); os.environ.update(STUDIO_RUN_NOTE=path, STUDIO_RUN_VIA=name)
        if first and name not in ('together.py', 'cycle.py') and (ROOT / '.studio-local/shared/me.json').is_file():          # شغل مشترك: ما وصل من عامل آخر يُقرأ قبل العمل، وكلمة «وقّف» أولها
            try: import together; together.beat()
            except Exception as e: print('لم تُقرأ الذاكرة المشتركة:', type(e).__name__, file=sys.stderr)
        old = sys.excepthook; sys.excepthook = lambda *a: (note(crash=1), old(*a))          # انهيار لا رفض: رمز الاثنين ١
        if need: os.setpgid(0, 0)          # عملية ثقيلة: تُوقف هي وما ولّدته معاً
        return
    kill = lambda s: (os.killpg if need else os.kill)(pid, s)
    for s in (signal.SIGTERM, signal.SIGHUP, *([signal.SIGINT] if need else [])): signal.signal(s, lambda n, _: kill(n))
    if not need: signal.signal(signal.SIGINT, signal.SIG_IGN)
    full = False; status = None
    while status is None:
        try:
            got, st = os.waitpid(pid, os.WNOHANG if need else 0)
            if got: status = st; break
        except InterruptedError: continue
        time.sleep(min(2, .05 + (time.time() - began) / 20))
        if not full and free() < LOW:
            full = True; print(f'وُقفت {name}: الفاضي نزل تحت {LOW} غ.ب أثناء العمل. لم يُحذف شيء.', file=sys.stderr)
            try: kill(signal.SIGTERM)
            except ProcessLookupError: pass
    code = BUSY if full else os.waitstatus_to_exitcode(status)
    try: extra = json.loads(Path(path).read_text(encoding='utf-8') or '{}')
    except (OSError, ValueError): extra = {}
    try: os.unlink(path)
    except OSError: pass
    try: write(row(name, began, code, argv, {k: extra[k] for k in ('credits', 'item', 'project', 'crash') if k in extra}, before))
    except OSError as e: print('لم يُكتب سطر السجل:', e, file=sys.stderr)          # السجل لا يُسقط عملاً خرج
    sys.stdout.flush(); os._exit(code if code >= 0 else 128 - code)


def event(name, result='ok', seconds=None, **more):
    """تشغيل يعرفه مستدعيه: لقطة Blender، أو مهارة قُرئت، أو موظف أنهى."""
    if os.environ.get('STUDIO_RUN') == 'off': return False
    who = more.pop('who', '') or os.environ.get('STUDIO_WHO', ''); return write(dict(dict(at=now(), name=name, kind='engine', project=project(sys.argv), who=who or WHO.get(name, 'producer'), byDefault=None if who else 1, mode=mode(name), result=result, seconds=seconds and round(seconds, 1)), **more))


def rows(months=None):
    out = []
    for f in sorted(book().glob('20*.jsonl'))[-(months or 99):]:
        for l in f.read_text(encoding='utf-8').splitlines():
            try: r = json.loads(l)
            except ValueError: continue          # سطر انقطعت كتابته لا يُسقط الباقي
            if isinstance(r, dict) and r.get('name') and r.get('at'): out.append(r)
    return out


def tally(data):
    """{الاسم: أعداد كل نوع، والمتعثّر، والرصيد، والزمن، وآخر مرة}. والمحرّك يُعدّ من أدواته."""
    out = {}
    for r in data:
        for n in dict.fromkeys([r['name'], r.get('engine')]):
            if not n: continue
            t = out.setdefault(n, dict(production=0, test=0, upkeep=0, bad=0, credits=0, seconds=0, projects=[], who=[], last=''))
            t[r.get('mode') if r.get('mode') in MODES else 'test'] += 1; t['bad'] += r.get('result') not in ('ok', 'refused', 'started'); t['credits'] += r.get('credits') or 0; t['seconds'] += r.get('seconds') or 0; t['last'] = max(t['last'], r['at'])
            for k, v in (('projects', r.get('project')), ('who', r.get('who'))):
                if v and v not in t[k]: t[k].append(v)
    return out


def main():
    a = sys.argv[1:]; opt = lambda k, d='': a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d
    if a[:1] == ['add'] and len(a) > 1:
        ok = event(a[1], opt('--result', 'ok'), kind=opt('--kind', 'skill'), item=opt('--item'), who=opt('--who'), **({'project': opt('--project')} if '--project' in a else {}), **({'mode': opt('--mode')} if opt('--mode') in MODES else {})); print('سُجّل' if ok else 'لم يُسجَّل'); return 0 if ok else 1
    if a[:1] == ['room']:
        print(f'الفاضي {free():.1f} غ.ب، ويبقى منها {FLOOR} دائماً. لا يُحذف شيء من هنا.')
        for n, g in sorted(NEED.items(), key=lambda x: -x[1]): print(f"  {'تكفي ' if not room(n, g) else 'لا تكفي'} {n} · {g} غ.ب")
        for d in ('.studio-local', 'motion/node_modules', '.venv-manim'):
            if (ROOT / d).is_dir(): print('  ', subprocess.run(['du', '-sh', str(ROOT / d)], capture_output=True, text=True).stdout.strip())
        return 0
    data = [r for r in rows() if all(not opt(k) or r.get(f) == opt(k) for k, f in (('--mode', 'mode'), ('--name', 'name'), ('--project', 'project')))]
    if a[:1] == ['sum']:
        for n, t in sorted(tally(data).items(), key=lambda x: -sum(x[1][m] for m in MODES)): print(f"{n:28s} إنتاج {t['production']} · تجربة {t['test']} · صيانة {t['upkeep']} · تعثّر {t['bad']} · رصيد {t['credits']} · {t['seconds']:.0f} ث · آخرها {t['last'][:16]}")
        return 0
    if a[:1] == ['show']:
        for r in data[-40:]: print(' · '.join(str(r.get(k) or '-') for k in ('at', 'name', 'op', 'project', 'who', 'mode', 'result', 'seconds', 'credits')))
        print(len(data), 'تشغيلاً'); return 0
    print(__doc__); return 2


if __name__ == '__main__': sys.exit(main())
