#!/usr/bin/env python3
"""يتحقق أن كل لقطة مسجّلة في دفتر المشروع ما زال ملفها مطابقاً لبصمتها.

السجل يرفض إعادة تسجيل معرّف مستعمل، لكنه لا يمنع الكتابة فوق الملف نفسه.
فالتصادم في أسماء الملفات يكسر البصمة بصمت، ولا يظهر إلا عند إعادة التصيير.
يُشغَّل بعد كل دورة التقاط:  python3 verify_shots.py PROJECT
"""
import hashlib, json, pathlib, sys

def main(project):
    ledger = pathlib.Path('studio-state') / project / 'production.json'
    if not ledger.is_file():
        print(f'لا دفتر لهذا المشروع: {ledger}'); return 2
    shots = json.loads(ledger.read_text(encoding='utf-8')).get('shots', {})
    base = pathlib.Path('.studio-local/projects') / project / 'library'
    missing, mismatch, retired = [], [], []
    for name, rec in shots.items():
        # اللقطة المتقاعدة قد يكون ملفها حُذف عمداً، فغيابه ليس عطباً.
        if rec.get('retired'):
            retired.append(name); continue
        f = base / rec['file']
        if not f.is_file():
            missing.append(name); continue
        if hashlib.sha256(f.read_bytes()).hexdigest() != rec['digest']:
            mismatch.append(name)
    print(json.dumps({
        'project': project, 'shots': len(shots), 'retired': len(retired),
        'missing': missing, 'mismatch': mismatch,
        'ok': not (missing or mismatch),
    }, ensure_ascii=False, indent=1))
    return 1 if (missing or mismatch) else 0

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    if len(sys.argv) != 2:
        print('usage: verify_shots.py PROJECT'); sys.exit(2)
    sys.exit(main(sys.argv[1]))
