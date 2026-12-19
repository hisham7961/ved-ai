"""طابور الاستوديو وقفل الدورة وموعد الاستئناف. الحالة تُحفظ محلياً وتُرفع إلى Drive."""
import argparse, json, sys
from datetime import timedelta
from pathlib import Path
import board

ROOT = Path('.studio-local/studio')
STATE = ROOT / 'cycle.json'
GAP_MIN = 15
PRIORITIES = ('urgent', 'normal')
STATUSES = ('queued', 'running', 'done', 'blocked')

def now():
    return board.now()

def blank():
    return dict(version=1, stopped=False, lock=None, lastCycle=None, resumeAt=None,
                nextChoice=None, cycles=0, queue=[], history=[])

def load():
    if not STATE.is_file():
        return blank()
    d = json.loads(STATE.read_text(encoding='utf-8'))
    if d.get('version') != 1:
        raise ValueError('صيغة حالة غير معروفة')
    return d

def save(d):
    ROOT.mkdir(parents=True, exist_ok=True)
    d['updatedAt'] = now().isoformat()
    STATE.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8')
    return d

def need(v, msg):
    if not v:
        raise ValueError(msg)

def add(d, a):
    need(a.project and a.task, 'المشروع والمهمة مطلوبان')
    need(a.priority in PRIORITIES, 'الأولوية urgent أو normal')
    key = board.clean(a.id or (a.project + '-' + str(len(d['queue']) + 1)), 60)
    need(all(x['id'] != key for x in d['queue']), 'معرّف مستعمل: ' + key)
    d['queue'].append(dict(id=key, project=board.clean(a.project, 60), task=board.clean(a.task, 300),
                           priority=a.priority, status='queued', why=board.clean(a.why, 300),
                           createdAt=now().isoformat()))
    # العاجل يتقدّم، وما عداه يحتفظ بترتيب وصوله
    for i, x in enumerate(d['queue']):
        x.setdefault('seq', i)
    # العاجل يتقدّم، ثم ترتيب صريح لا يعتمد على دقة الطابع الزمني
    d['queue'].sort(key=lambda x: (x['priority'] != 'urgent', x['seq']))
    return save(d)

def start(d, a):
    need(not d['stopped'], 'الاستوديو موقوف بطلب المالك. استعمل resume أولاً.')
    if d['lock']:
        raise ValueError('دورة شغّالة منذ ' + d['lock']['since'] + ' على ' + d['lock']['task'] +
                         '. لا تشغّل نسخة ثانية.')
    row = next((x for x in d['queue'] if x['id'] == a.id), None) if a.id else \
          next((x for x in d['queue'] if x['status'] == 'queued'), None)
    need(row, 'لا مهمة في الطابور' if not a.id else 'لا مهمة بهذا المعرّف')
    need(row['status'] == 'queued', 'المهمة ليست في الانتظار: ' + row['status'])
    row['status'] = 'running'
    started = now()
    planned = d.get('resumeAt')
    drift = None
    if planned:
        from datetime import datetime
        drift = round((started - datetime.fromisoformat(planned)).total_seconds())
    d['lock'] = dict(task=row['id'], project=row['project'], since=started.isoformat(),
                     plannedAt=planned, driftSec=drift, trigger=a.trigger or 'session')
    d['resumeAt'] = None
    save(d)
    return dict(started=row['id'], project=row['project'], task=row['task'],
                plannedAt=planned, actualAt=started.isoformat(), driftSec=drift)

def end(d, a):
    need(d['lock'], 'لا دورة شغّالة')
    need(a.result, 'النتيجة مطلوبة')
    lock = d['lock']
    row = next((x for x in d['queue'] if x['id'] == lock['task']), None)
    need(row, 'المهمة المقفولة غير موجودة')
    need(a.status in ('done', 'blocked'), 'الحالة done أو blocked')
    row['status'] = a.status
    ended = now()
    resume = ended + timedelta(minutes=GAP_MIN)
    d['lastCycle'] = dict(id=lock['task'], project=lock['project'], startedAt=lock['since'],
                          plannedAt=lock.get('plannedAt'), driftSec=lock.get('driftSec'),
                          trigger=lock.get('trigger'), endedAt=ended.isoformat(), status=a.status,
                          result=board.clean(a.result, 600))
    d['history'].append(d['lastCycle'])
    d['history'] = d['history'][-40:]
    d['cycles'] += 1
    d['lock'] = None
    d['resumeAt'] = resume.isoformat()
    if a.next_project:
        need(a.reason, 'سبب اختيار المشروع التالي مطلوب')
        d['nextChoice'] = dict(project=board.clean(a.next_project, 60),
                               reason=board.clean(a.reason, 300),
                               chosenBy=board.clean(a.chosen_by or 'مدير المحتوى + مدير التصميم', 80),
                               at=ended.isoformat())
    save(d)
    return dict(ended=lock['task'], endedAt=ended.isoformat(), resumeAt=resume.isoformat(),
                nextChoice=d['nextChoice'])

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='op', required=True)
    sub.add_parser('show')
    sub.add_parser('stop')
    sub.add_parser('resume')
    t = sub.add_parser('retry', help='يعيد مهمة محجوبة إلى الانتظار بعد زوال سببها')
    t.add_argument('--id', required=True)
    t.add_argument('--why', required=True, help='ما الذي تغيّر')
    q = sub.add_parser('add')
    q.add_argument('--project', required=True)
    q.add_argument('--task', required=True)
    q.add_argument('--priority', default='normal', choices=PRIORITIES)
    q.add_argument('--why', default='')
    q.add_argument('--id', default='')
    s = sub.add_parser('start')
    s.add_argument('--id', default='')
    s.add_argument('--trigger', default='', help='scheduled أو session — من شغّل الدورة')
    e = sub.add_parser('end')
    e.add_argument('--result', required=True)
    e.add_argument('--status', default='done', choices=('done', 'blocked'))
    e.add_argument('--next-project', default='')
    e.add_argument('--reason', default='')
    e.add_argument('--chosen-by', default='')
    a = p.parse_args()
    d = load()
    if a.op == 'show':
        out = {k: d[k] for k in ('stopped', 'lock', 'resumeAt', 'nextChoice', 'cycles', 'lastCycle')}
        out['queue'] = [{k: x[k] for k in ('id', 'project', 'task', 'priority', 'status')} for x in d['queue']]
        return out
    if a.op == 'stop':
        d['stopped'] = True
        d['resumeAt'] = None
        save(d)
        return dict(stopped=True, note='لن يبدأ أي استئناف حتى resume')
    if a.op == 'resume':
        d['stopped'] = False
        save(d)
        return dict(stopped=False)
    if a.op == 'add':
        add(d, a)
        return dict(queued=len([x for x in d['queue'] if x['status'] == 'queued']))
    if a.op == 'retry':
        row = next((x for x in d['queue'] if x['id'] == a.id), None)
        need(row, 'لا مهمة بهذا المعرّف')
        need(row['status'] == 'blocked', 'المهمة ليست محجوبة: ' + row['status'])
        row['status'] = 'queued'
        row.setdefault('retries', []).append(dict(at=now().isoformat(), why=board.clean(a.why, 300)))
        save(d)
        return dict(requeued=a.id, attempts=len(row['retries']))
    if a.op == 'start':
        return start(d, a)
    if a.op == 'end':
        return end(d, a)

if __name__ == '__main__':
    try:
        print(json.dumps(main(), ensure_ascii=False, indent=2))
    except (ValueError, KeyError, TypeError, OSError) as e:
        sys.exit('توقف: ' + str(e))
