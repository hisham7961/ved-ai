#!/usr/bin/env python3
"""خط الإنتاج: من الصوت إلى التسليم، بسجلّ واحد يُستأنف من حيث توقّف.

    python3 line.py voice PROJECT VIDEO…              التعليق الصوتي ثم الخطة، واحداً بعد واحد
    python3 line.py link ملف:اسم …                    يربط وحدة مشاهد بالمحرّك، ويرفض اسماً مكرراً أو خطأ أنواع
    python3 line.py check PROJECT VIDEO…              التلامس والكلمات على الخطة قبل حجز المعالج للتصيير
    python3 line.py cues PROJECT VIDEO [0,3]          كلمات كل مشهد بثوانيها داخله
    python3 line.py add PROJECT VIDEO… [--cut cut-02] [--take take-02] إلى طابور التصيير، وtake للتسجيل المعاد
    python3 line.py run [--idle 120]                  العامل في الخلفية: يصيّر، ويفحص ما خرج، ويسلّم ما أُذن به
    python3 line.py deliver PROJECT VIDEO "ملاحظة" [--name NAME.mp4]   بعد مشاهدة الورقة والإطارات
    python3 line.py status                            ماذا يعمل الآن، وماذا ينتظر المشاهدة، وماذا تعثّر
    python3 line.py job NAME "الأمر"                  أمر طويل يعمل منفصلاً. يعود النداء عند النهاية أو بعد أربع دقائق
    python3 line.py job NAME                          يكمل انتظار الأمر نفسه

لماذا أربع دقائق: ذاكرة كلود المؤقتة للموظف تعيش خمساً. قيس على ٩٠٠٠ نداء في ٢٤ و٢٥ ديسمبر ٢٠٢٦: بقيت في ٩٦٪ من الفجوات بين
٤ دقائق ونصف و٥، وماتت في ٩٣٪ منها بعد خمس ونصف. وموتها يعني كتابة المحادثة كلها من جديد، بخمسة وعشرين ضعف سعر قراءتها.

السجلّ في `.studio-local/line/log.jsonl` وحده مصدر الحالة: كل حدث سطر، ولا سطر يُعدَّل. العامل الذي يتوقف
يكمل من مكانه عند `run` التالي، ويقفل نفسه إذا بقي بلا عمل المدة المحددة. والتسليم لا يبدأ من تلقاء نفسه:
لا يخرج فيلم إلى Drive قبل أن يطلبه `deliver` بعد أن يُشاهَد.
"""
import argparse, concurrent.futures, datetime, json, os, pathlib, re, shutil, subprocess, sys, threading, time

ROOT = pathlib.Path(__file__).resolve().parent
LINE = ROOT / '.studio-local/line'
FAMILY = ROOT / 'motion/src/family'
TRIES, REST = 3, 90          # محاولات التصيير، والثواني بينها: مصدر قيد التعديل لحظتها يصحّ بعد قليل
HOLD, HAND = 240, 45       # أطول انتظار في نداء واحد بالثواني، والدقائق التي يصير بعدها التسليم والبدء من جديد أرخص من الانتظار
TARGETS = (None, '-14.6', '-15.2')   # مدى الأداء انكمش أكثر من الحدّ؟ ينزل الهدف درجة ولا يُرخى الحارس
lock = threading.Lock()


def run(args, project='', **kw):
    env = {**os.environ, **({'STUDIO_PROJECT': project} if project else {})}
    r = subprocess.run([str(a) for a in args], cwd=ROOT, env=env, capture_output=True, text=True, stdin=subprocess.DEVNULL, **kw)
    return r.returncode, (r.stdout or '') + (r.stderr or '')


def tail(text, n=3, most=400):
    return ' / '.join([x.strip() for x in text.strip().splitlines() if x.strip()][-n:])[-most:]


def home(p, v):
    return ROOT / '.studio-local/projects' / p / 'videos' / v


# ---------- السجلّ ----------
def log(kind, p='', v='', **more):
    row = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'kind': kind, 'project': p, 'video': v, **more}
    with lock:
        LINE.mkdir(parents=True, exist_ok=True)
        with (LINE / 'log.jsonl').open('a', encoding='utf-8') as f:
            f.write(json.dumps(row, ensure_ascii=False) + '\n')
    return row


def rows():
    f = LINE / 'log.jsonl'
    out = []
    for x in f.read_text(encoding='utf-8').splitlines() if f.is_file() else []:
        try: out.append(json.loads(x))
        except ValueError: pass      # سطر انقطع في منتصف كتابته لا يوقف الخط
    return out


def jobs(log_rows=None):
    """حالة كل فيلم من سجلّه وحده، بترتيب إضافته إلى الطابور."""
    out = {}
    for r in rows() if log_rows is None else log_rows:
        k, who = r.get('kind'), (r.get('project'), r.get('video'))
        if not who[1]: continue
        if k == 'add':
            out.pop(who, None); out[who] = {'stage': 'queued', 'cut': r.get('cut', 'cut-01'), 'take': r.get('take', 'take-01'), 'at': r['at']}
            continue
        j = out.setdefault(who, {'cut': r.get('cut', 'cut-01')})
        if k == 'ask': j['ask'] = r
        elif k in ('delivered', 'refused'): j.pop('ask', None); j.update(stage=k, at=r['at'], why=r.get('why', ''), file=r.get('name', ''))
        else: j.update({x: y for x, y in r.items() if x not in ('project', 'video', 'kind')}, stage=k)
    return out


def due(stages, all_jobs=None):
    return next(((w, j) for w, j in (jobs() if all_jobs is None else all_jobs).items() if j.get('stage') in stages), None)


# ---------- المراحل ----------
def render(p, v, cut='cut-01', take='take-01', rest=REST):
    out, said = home(p, v) / 'export' / f'{cut}.mp4', ''
    if out.is_file(): return log('rendered', p, v, cut=cut, note='موجود من قبل، لم يُعَد')
    for n in range(1, TRIES + 1):
        log('start', p, v, cut=cut, attempt=n)
        _, said = run(['python3', 'remotion_build.py', v, take, cut], p)
        if out.is_file(): return log('rendered', p, v, cut=cut)
        if n < TRIES: time.sleep(rest)
    return log('failed', p, v, cut=cut, why=tail(said))


def inspect(p, v, cut='cut-01'):
    """ما كان يُفحص باليد بعد كل تصيير: الجهارة، والمسموع مقابل المكتوب، والحوافّ، والألوان، وورقة للمشاهدة."""
    X, said = home(p, v) / 'export', []
    src, out = X / f'{cut}.mp4', X / f'{cut}-lufs.mp4'
    for t in TARGETS:
        if out.is_file(): break
        said.append(run(['python3', 'normalise.py', src, out, '--limiter', *(['--target', t] if t else [])])[1])
    if not out.is_file():
        return log('failed', p, v, cut=cut, why='الجهارة: ' + tail(said[-1]))
    said.append(run(['python3', 'review_av.py', out, '--transcribe', '--script', home(p, v) / 'edit/creative.json'])[1])
    said.append(run(['python3', 'tools/check_edges.py', out])[1])
    said.append(run(['python3', 'check_brand.py', out, '--project', p])[1])
    qa = LINE / 'qa'; qa.mkdir(parents=True, exist_ok=True)
    secs = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src])[1].strip() or '1'
    run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-vf', f'fps=32/{secs},scale=230:-1,tile=8x4', '-frames:v', '1', qa / f'{p}-{v}.png'])
    text = '\n'.join(said); (qa / f'{p}-{v}.txt').write_text(text, encoding='utf-8')
    got = lambda pat, d='': (re.findall(pat, text) or [d])[-1]
    return log('checked', p, v, cut=cut, coverage=got(r'"coverage": ([\d.]+)'), brand=got(r'النتيجة: ([^\n]+)'), loud=got(r'(-[\d.]+) LUFS'))


def named(p, v):
    """اسم الملف المُسلَّم: مشروع-فيلم-لغة-نسخة، والنسخة بعد آخر نسخة لها إيصال."""
    en = v.endswith('-en'); base = v[:-3] if en else v; lang = 'en' if en else 'ar'
    got = [int(m[1]) for f in (ROOT / 'studio-state' / p / 'receipts').rglob('*.json') if (m := re.fullmatch(re.escape(f'{p}-{base}-{lang}-v') + r'(\d+)\.mp4\.json', f.name))]
    return f'{p}-{base}-{lang}-v{max(got, default=0) + 1}.mp4', lang


def hand(p, v, ask):
    cut, name = ask.get('cut', 'cut-01'), ask['name']
    code, said = run(['python3', 'deliver.py', v, f'{cut}-lufs', name, ask.get('note', ''), ask['lang']], p)
    (LINE / 'qa').mkdir(parents=True, exist_ok=True); (LINE / 'qa' / f'{name}.txt').write_text(said, encoding='utf-8')
    if code: return log('refused', p, v, cut=cut, name=name, why=tail(said))
    chat = ROOT / '.studio-local/chat'; chat.mkdir(parents=True, exist_ok=True); shutil.copy(home(p, v) / 'export' / f'{cut}-lufs.mp4', chat / name)
    return log('delivered', p, v, cut=cut, name=name, why=tail(said, 1))


# ---------- العامل ----------
def step(name):
    """خطوة واحدة من مرحلة، وترجع هل وُجد عمل. كل مرحلة في خيطها، فالتسليم لا ينتظر التصيير."""
    all_jobs = jobs()
    if name == 'render' and (x := due(('queued', 'start'), all_jobs)): render(*x[0], x[1]['cut'], x[1].get('take', 'take-01')); return True
    if name == 'check' and (x := due(('rendered',), all_jobs)): inspect(*x[0], x[1]['cut']); return True
    if name == 'deliver' and (x := next(((w, j) for w, j in all_jobs.items() if j.get('ask')), None)): hand(*x[0], x[1]['ask']); return True
    return False


def alive():
    f = LINE / 'run.pid'
    try: pid = int(f.read_text())
    except (OSError, ValueError): return 0
    try: line = pathlib.Path(f'/proc/{pid}/cmdline').read_bytes().decode(errors='replace')
    except OSError: return 0
    return pid if 'line.py' in line else 0


def worker(idle):
    (LINE / 'run.pid').write_text(str(os.getpid()))
    # التصيير أولى بالمعالج من المعاينات: الجهاز يقسم الوقت بين مجموعات الجلسات، فالأولوية تُكتب للمجموعة كلها
    for f in (lambda: os.nice(-5), lambda: pathlib.Path('/proc/self/autogroup').write_text('-8')):
        try: f()
        except OSError: pass
    last, end = [time.time()], threading.Event()

    def loop(name):
        while not end.is_set():
            try: busy = step(name)
            except Exception as e: log('error', why=f'{name}: {type(e).__name__}: {e}'[:300]); busy = False; time.sleep(30)
            if busy: last[0] = time.time()
            else: end.wait(8)
    crew = [threading.Thread(target=loop, args=(n,), daemon=True) for n in ('render', 'check', 'deliver')]
    for t in crew: t.start()
    while time.time() - last[0] < idle * 60 or due(('queued', 'start', 'rendered')) or any(j.get('ask') for j in jobs().values()): time.sleep(15)
    end.set(); log('idle', why=f'بلا عمل {idle} دقيقة، وتوقف العامل'); (LINE / 'run.pid').unlink(missing_ok=True)


# ---------- الربط ----------
def link(pairs):
    f = FAMILY / 'index.ts'; keep = t = f.read_text(encoding='utf-8')
    for a in pairs:
        file, name = a.split(':')
        if not re.fullmatch('[a-z]+', file) or not re.fullmatch('[A-Z]+', name) or not (FAMILY / f'{file}.ts').is_file():
            sys.exit(f'توقف: {a} لا يصلح. الصيغة ملف:اسم، والملف في motion/src/family')
        if f'import {{{name}}}' in t: print(name, 'مربوط من قبل'); continue
        last = list(re.finditer(r"^import \{[A-Z]+\} from '\./[a-z]+';$", t, re.M))[-1]
        t = t[:last.end()] + f"\nimport {{{name}}} from './{file}';" + t[last.end():]
        t = re.sub(r'(const ART: Record<string, Scene> = \{.*?)\};', lambda m: m[1] + f', ...{name}}};', t, count=1)
    put = lambda text: (f.with_suffix('.tmp').write_text(text, encoding='utf-8'), f.with_suffix('.tmp').replace(f))   # ذرّياً: التصيير يقرأ هذا الملف
    put(t)
    for args in (['node', 'motion/scenes.mjs'], ['node', 'motion/node_modules/typescript/bin/tsc', '--noEmit', '-p', 'motion']):
        code, said = run(args)
        if code: put(keep); sys.exit(f'توقف، ورجع الملف كما كان:\n{said.strip()[-900:]}')
        if said.strip(): print(said.strip()[-200:])


def check(p, videos):
    def one(v):
        plan = home(p, v) / 'family-plan.json'
        if not plan.is_file(): return v, 1, 'بلا خطة: شغّل voice أولاً'
        a, x = run(['node', 'motion/reach.mjs', plan, '3']); b, y = run(['node', 'motion/words.mjs', plan])
        return v, a or b, (x + y).strip()
    bad = 0
    with concurrent.futures.ThreadPoolExecutor(2) as e:
        for v, code, said in e.map(one, videos): bad |= bool(code); print('==', p, v, 'توقّف' if code else 'سليم'); print(said)
    return bad


def cues(p, v, only=''):
    d = json.loads((home(p, v) / 'family-plan.json').read_text(encoding='utf-8')); D = d['frames'] / d['fps']; C = d['cues']
    print(p, v, f'{D:.2f} ث', d.get('skin') or '')
    for i in [int(x) for x in only.split(',')] if only else range(len(C)):
        a, z = C[i]['start'], C[i + 1]['start'] if i + 1 < len(C) else D
        print(f"{i:>2} {d['beats'][i]['art']:<16} {z - a:.2f} ث «{' '.join(d['captions'][i].split())}» | " + ' '.join(f"{w['w']}@{w['s'] - a:.2f}" for w in d['words'][i]))


def job(name, cmd=''):
    """يبدأ أمراً طويلاً منفصلاً عن النداء، أو يكمل انتظاره. رمز الخروج رمز الأمر، والصفر وهو يعمل."""
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,40}', name): sys.exit('توقف: اسم بسيط بحروف إنجليزية صغيرة وأرقام')
    d = LINE / 'jobs'; d.mkdir(parents=True, exist_ok=True); card, out, code = (d / f'{name}.{x}' for x in ('json', 'log', 'rc')); child = None
    old = json.loads(card.read_text(encoding='utf-8')) if card.is_file() else None
    def lives(pid):
        if child: return child.poll() is None
        try: os.kill(pid, 0); return True
        except OSError: return False
    if cmd:
        if old and not code.is_file() and lives(old['pid']):
            if old['cmd'] != cmd: sys.exit(f'توقف: {name} يعمل بأمر آخر. اختر اسماً آخر أو انتظره: python3 line.py job {name}')
        else:
            code.unlink(missing_ok=True); part = code.with_suffix('.part')
            child = subprocess.Popen(['bash', '-c', 'bash -c "$0" > "$1" 2>&1; echo $? > "$2" && mv "$2" "$3"', cmd, str(out), str(part), str(code)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
            old = dict(cmd=cmd, pid=child.pid, at=time.time()); card.write_text(json.dumps(old, ensure_ascii=False), encoding='utf-8')
    if not old: sys.exit(f'توقف: لا أمر باسم {name}. ابدأه: python3 line.py job {name} "الأمر"')
    end = time.time() + HOLD
    while not code.is_file() and lives(old['pid']) and time.time() < end: time.sleep(.5)
    if not code.is_file() and not lives(old['pid']): time.sleep(.5)      # كتابة الرمز آخر ما يفعله، وقد تسبقها هذه النظرة
    said = tail(out.read_text(encoding='utf-8', errors='replace') if out.is_file() else ''); took = int((code.stat().st_mtime if code.is_file() else time.time()) - old['at'])
    if code.is_file(): rc = int(code.read_text().strip() or 1); print(f"{'تمّ' if not rc else 'فشل'}: {name} · رمز {rc} · {took} ث · {said}" + (f'\nالسجل كاملاً: {out}' if rc else '')); return rc
    if not lives(old['pid']): print(f'انقطع: {name} بعد {took} ث بلا رمز خروج · {said}'); return 1
    print(f'يعمل: {name} · {took} ث · {said}\nأعد النداء نفسه: python3 line.py job {name}' + (f' · صار فوق {HAND} دقيقة: سجّل التسليم وانتهِ، فالبدء من جديد أرخص' if took > HAND * 60 else '')); return 0


def ago(at):
    m = int((datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(at)).total_seconds() // 60)
    return 'الآن' if m < 1 else f'منذ {m} د' if m < 90 else f'منذ {m // 60} س'


def status():
    J, pid = jobs(), alive(); part = lambda s: [(w, j) for w, j in J.items() if j.get('stage') == s]
    print('العامل:', f'يعمل ({pid})' if pid else 'متوقف · python3 line.py run')
    for (p, v), j in part('start'): print('يُصيَّر الآن:', p, v, ago(j['at']), f"محاولة {j.get('attempt', 1)}")
    q = part('queued'); print(f'في الطابور ({len(q)}):', ' · '.join(' '.join(w) for w, _ in q) or 'لا شيء')
    for (p, v), j in part('checked'):
        print('ينتظر المشاهدة:' if not j.get('ask') else 'يُسلَّم:', p, v, f"تغطية {j.get('coverage') or '؟'} · {j.get('brand') or 'بلا نتيجة لون'} · {j.get('loud') or '؟'} LUFS · .studio-local/line/qa/{p}-{v}.png")
    for s, say in (('failed', 'تعثّر:'), ('refused', 'رُفض تسليمه:')):
        for (p, v), j in part(s): print(say, p, v, '·', j.get('why', ''))
    print('سُلّم:', len(part('delivered')))


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = a.add_subparsers(dest='do', required=True)
    for n in ('voice', 'check', 'add'):
        x = s.add_parser(n); x.add_argument('project'); x.add_argument('videos', nargs='+')
        if n == 'add': x.add_argument('--cut', default='cut-01'); x.add_argument('--take', default='take-01')
    x = s.add_parser('link'); x.add_argument('pairs', nargs='+')
    x = s.add_parser('cues'); x.add_argument('project'); x.add_argument('video'); x.add_argument('only', nargs='?', default='')
    x = s.add_parser('deliver'); x.add_argument('project'); x.add_argument('video'); x.add_argument('note'); x.add_argument('--name', default='')
    for n in ('run', '_worker'): s.add_parser(n).add_argument('--idle', type=int, default=120)
    x = s.add_parser('job'); x.add_argument('name'); x.add_argument('cmd', nargs='?', default='')
    s.add_parser('status'); o = a.parse_args(argv)
    if o.do == 'job': return job(o.name, o.cmd)
    if o.do == 'voice':
        bad = 0
        for v in o.videos: code, said = run(['python3', 'remotion_build.py', v, 'take-01', 'plan'], o.project); bad |= bool(code); print(o.project, v, 'تمّ' if not code else 'توقّف', '·', tail(said, 2))
        return bad
    if o.do == 'link': return link(o.pairs)
    if o.do == 'check': return check(o.project, o.videos)
    if o.do == 'cues': return cues(o.project, o.video, o.only)
    if o.do == 'add':
        for v in o.videos:
            if not (home(o.project, v) / 'edit/creative.json').is_file(): sys.exit(f'توقف: لا سكربت في {home(o.project, v)}')
            if (home(o.project, v) / 'export' / f'{o.cut}.mp4').is_file(): sys.exit(f'توقف: {o.cut} موجود للفيلم {v}. نسخة جديدة؟ أضف --cut cut-02')
            log('add', o.project, v, cut=o.cut, take=o.take); print('إلى الطابور:', o.project, v)
        if not alive(): print('العامل متوقف: python3 line.py run')
        return 0
    if o.do == 'deliver':
        j = jobs().get((o.project, o.video)) or {}
        if j.get('stage') not in ('checked', 'refused', 'delivered'): sys.exit(f'توقف: {o.project} {o.video} لم يُفحص بعد، وحالته {j.get("stage", "خارج الخط")}')
        name, lang = named(o.project, o.video); name = o.name or name
        log('ask', o.project, o.video, cut=j['cut'], name=name, lang=lang, note=o.note); print('إلى التسليم:', name); return 0
    if o.do == 'run':
        if (pid := alive()): print('يعمل أصلاً', pid); return 0
        LINE.mkdir(parents=True, exist_ok=True)
        with (LINE / 'worker.out').open('a') as f: p = subprocess.Popen([sys.executable, str(ROOT / 'line.py'), '_worker', '--idle', str(o.idle)], cwd=ROOT, stdin=subprocess.DEVNULL, stdout=f, stderr=f, start_new_session=True)
        print('بدأ العامل', p.pid); return 0
    if o.do == '_worker': return worker(o.idle)
    return status()


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    sys.exit(main())
