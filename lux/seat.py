"""مقاعد المعاينات: كل معاينة تحجز مقعداً قبل أن تحمّل Blender، ومن لا يجد مقعداً ينتظر بلا ذاكرة.
السبب مقيس ٢٠٢٦-١٢-٢٥: عشر معاينات معاً ملأت الذاكرة فأسقط النظام ثماني عمليات، بينها متصفّح مشهد نهائي.
النهائي لا يمرّ من هنا لأن عدده محدود في طابوره. LUX_SEATS يغيّر العدد، و0 يوقف الحجز."""
import fcntl, os, sys, time

_held = []      # الملف المفتوح هو الحجز نفسه، ويسقط وحده حين تنتهي العملية أو تُقتل


def take(folder, argv=None, seats=None, wait=1.0, say=True):
    argv = sys.argv if argv is None else argv
    name = os.path.basename(argv[0] if argv else '')
    if name.endswith('fin.py'): return None      # الإنهاء يفتح صورة لا مشهداً، وعامل الطابور ينتظره: وقف ربع ساعة على مقعد (٢٥ ديسمبر)
    lane = 'pack' if name.startswith('pk') else 'peek'
    n = int(os.environ.get('LUX_SEATS', 1 if lane == 'pack' else 3)) if seats is None else seats
    if n < 1 or 'final' in argv or _held: return None
    told = False
    while True:
        for i in range(n):
            f = open(os.path.join(folder, f'render.{lane}.seat{i}'), 'w')
            try:
                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); _held.append(f); return i
            except OSError: f.close()
        if say and not told: told = True; print(f'معاينة بالدور: {n} تعمل الآن', file=sys.stderr, flush=True)
        time.sleep(wait)
