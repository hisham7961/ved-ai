#!/usr/bin/env python3
"""يحدّث بصمة لقطةٍ أُعيد التقاطها عمداً — **بالاسم، واحدةً واحدة**.

`verify_shots.py` يمسك الكتابة فوق ملف لقطة مسجّلة، وهذا صواب: التصادم في
الأسماء يكسر الدليل بصمت. لكن **إعادة الالتقاط المقصودة** تقع كثيراً —
قصٌّ أضيق، إخفاءٌ أشمل، حالةُ شاشة أخرى — والسجل يرفض إعادة تسجيل معرّف
مستعمل، فتبقى البصمة قديمة و`ok` يبقى `false` إلى الأبد.

فالأداة تحدّث البصمة **للمعرّفات المسمّاة في سطر الأوامر فقط**، وتطبع
القديمة والجديدة والسبب. ولا `--all`: التحديث الشامل يعيد العطب الذي
يحرسه الفحص.

    python3 restamp_shots.py PROJECT ID [ID…] --why "سبب الالتقاط الجديد"
"""
import hashlib, json, pathlib, sys


def main(project, ids, why):
    led = pathlib.Path('studio-state') / project / 'production.json'
    if not led.is_file():
        print('لا دفتر:', led); return 2
    doc = json.loads(led.read_text(encoding='utf-8'))
    shots = doc.get('shots', {})
    base = pathlib.Path('.studio-local/projects') / project / 'library'
    done, skipped = [], []
    for sid in ids:
        rec = shots.get(sid)
        if not rec:
            print('✕ غير مسجّلة:', sid); return 1
        f = base / rec['file']
        if not f.is_file():
            print('✕ لا ملف:', f); return 1
        new = hashlib.sha256(f.read_bytes()).hexdigest()
        if new == rec['digest']:
            skipped.append(sid); continue
        print(f'{sid}: {rec["digest"][:12]} → {new[:12]}')
        rec['digest'] = new
        rec['restamped'] = {'why': why}
        done.append(sid)
    if done:
        led.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'حُدّثت {len(done)} · مطابقة أصلاً {len(skipped)}')
    print('** البصمة تُحدَّث لالتقاطٍ مقصود فقط. السبب مقيَّد في الدفتر. **')
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    a = sys.argv[1:]
    why = ''
    if '--why' in a:
        i = a.index('--why'); why = a[i + 1]; del a[i:i + 2]
    if len(a) < 2 or not why:
        sys.exit(__doc__)
    sys.exit(main(a[0], a[1:], why))
