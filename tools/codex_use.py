"""استهلاك Codex الفعلي من سجله على هذا الجهاز: أرقام فقط، ولا يُقرأ كلام. توأم tools/claude_use.py وبالحقول نفسها.

    python3 tools/codex_use.py              يقرأ ما جدّ منذ آخر مرة ويطبع الملخّص

Codex يكتب بعد كل جواب سطر token_usage_record فيه أعداده ومعرّف الجواب، وبعده token_count وفيه نسبة الاشتراك المستهلكة وموعد تجدّدها
(قُرئ هذا من سجل البرنامج نفسه، نسخة 0.180.0، ٢٧ ديسمبر ٢٠٢٦). لكل محادثة ملف، وللموظف الذي تطلقه ملفه، وفي أوله من أطلقه.
العمل يُعرف من أمر بطاقته: ما بعد «lab.py card P … --work W» في المحادثة نفسها لذلك العمل، حتى تُفتح بطاقة غيره.
لا تُقرأ إلا محادثات هذا المستودع. والمجموع في studio-state/studio-overview/codex.json، ومواضع القراءة في .studio-local وحدها."""
import json, os, re, sys
from pathlib import Path

if __name__ == '__main__': sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import board
from tools import claude_use as C, meter

LOGS = Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex') / 'sessions'
CALL, SAID, COUNT, DONE = b'"type":"function_call"', b'"type":"token_usage_record"', b'"type":"token_count"', b'cycle.py end'


def home(): return board.state() / 'studio-overview' / 'codex.json'


def counts(u):
    """أعداد Codex بحقولنا. الإدخال عنده يشمل المقروء من الذاكرة المؤقتة والمكتوب فيها، فيُفصلان."""
    old, new = u.get('cached_input_tokens') or 0, u.get('cache_write_input_tokens') or 0
    return dict(fresh=max(0, (u.get('input_tokens') or 0) - old - new), write=new, read=old, out=u.get('output_tokens') or 0)


def ours(cwd, root): return bool(cwd) and (Path(cwd) == root or root in Path(cwd).parents)


def scan(f, s, root):
    """ما زاد على ملف محادثة. s موضعنا فيه وما عرفناه عنه. يعيد [(الوقت، العمل، الأعداد)] وآخر نسبة للاشتراك."""
    calls, share = [], None
    with open(f, 'rb') as h:
        h.seek(s['at'])
        for line in h:
            if not line.endswith(b'\n'): break                                # سطر لم تكتمل كتابته بعد
            s['at'] += len(line)
            if b'"type":"session_meta"' in line[:200]:
                m = json.loads(line)['payload']; s.update(ours=ours(m.get('cwd'), root), id=m.get('id') or f.stem[-36:], sub=bool(m.get('parent_thread_id')), type=str(m.get('agent_role') or '')[:60])
            if not s.get('ours'): continue
            if CALL in line:
                if w := C.cards(line): s['work'] = w[-1]
                elif DONE in line: s['work'] = ''                              # أُغلقت الدورة: ما بعدها ليس لعمل بعينه
            elif SAID in line[:200]: p = json.loads(line); s['rec'] = True; calls.append((p['timestamp'], s.get('work', ''), counts(p['payload']['usage'])))
            elif COUNT in line[:200]:
                p = json.loads(line); r = p['payload'].get('rate_limits') or {}; last = (p['payload'].get('info') or {}).get('last_token_usage')
                if last and not s.get('rec'): calls.append((p['timestamp'], s.get('work', ''), counts(last)))          # نسخة أقدم بلا token_usage_record
                w = [dict(used=x['used_percent'], minutes=x.get('window_minutes'), resets=x.get('resets_at')) for x in (r.get('primary'), r.get('secondary')) if x and x.get('used_percent') is not None]
                if w: share = dict(at=p['timestamp'], windows=w)
    return calls, share


def update(root=None):
    keep, root = meter.STATE / 'codex-use.json', (root or meter.ROOT).resolve()
    if not LOGS.is_dir(): return board.read(home(), {})
    import together
    with board.locked('codex-use'):
        d = board.read(home(), {}) or dict(days={}, agents={}, works={}, since=''); k = board.read(keep, {}) or dict(files={}); who = together.me()
        for f in sorted(LOGS.rglob('*.jsonl')):
            name = str(f.relative_to(LOGS)); s = k['files'].get(name) or dict(at=0)
            if f.stat().st_size <= s['at']: continue
            calls, share = scan(f, s, root); k['files'][name] = s
            for t, work, n in calls:
                C.put(d, t, n, s['sub'], who); d['since'] = min(filter(None, (d['since'], t)))
                if s['sub'] or work:                                          # محادثة عملت على أكثر من عمل: لكل عمل سطره
                    a = f"{s['id']}{'#' + work.split('/')[1] if work else ''}"; C.add(d['agents'].setdefault(a, {'type': s['type'], 'at': t, **({'by': who} if who else {})}), n)
                    if work: d['works'][a] = [work]
            if share and share['at'] > (d.get('share') or {}).get('at', ''): d['share'] = share
        board.write(keep, k)
        if d['days']: d['at'] = board.now().isoformat(); d['days'] = dict(sorted(d['days'].items())[-120:]); board.write(home(), d)
    return d


def data(days=14):
    """للوحة، بحقول كلود نفسها. None إن لم يعمل Codex هنا بعد."""
    d = board.read(home(), {})
    if not d.get('days'): return None
    last = dict(sorted(d['days'].items())[-days:]); sums = lambda w: {k: sum((x.get(w) or {}).get(k, 0) for x in last.values()) for k in C.KEYS}; main, agents = sums('main'), sums('agents')
    return dict(at=d['at'], since=d['since'], main={**main, 'total': C.total(main)}, agents={**agents, 'total': C.total(agents)}, share=d.get('share'),
                days=[dict(day=k, main=C.total(x.get('main') or {}), agents=C.total(x.get('agents') or {})) for k, x in last.items()])


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    update(); g = data(); m = lambda n: f'{n / 1e6:.1f}م'
    if not g: print('غير متاح: لا سجل لـCodex على هذا الجهاز'); sys.exit(0)
    print(f"منذ {g['since'][:16]} · المدير {g['main']['calls']} نداء و{m(g['main']['total'])} وحدة · الموظفون {g['agents']['calls']} نداء و{m(g['agents']['total'])}")
    print('الاشتراك: ' + (' · '.join(f"{w['used']:g}% من نافذة {round((w['minutes'] or 0) / 60)} ساعة" for w in g['share']['windows']) if g['share'] else 'غير متاح في السجل'))
