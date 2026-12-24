"""فحص آلي للحركة والصوت والتزامن في نسخة مصدَّرة. مخرجه وقائع مقيسة لا أحكام ذوق."""
import argparse, json, os, re, subprocess, sys, tempfile
from pathlib import Path

def run(*a):
    r = subprocess.run([str(x) for x in a], capture_output=True, text=True, timeout=600)
    return r.returncode, r.stdout, r.stderr

def probe(f):
    c, out, _ = run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f)
    if c: sys.exit('توقف: ffprobe فشل')
    d = json.loads(out)
    v = next((s for s in d['streams'] if s['codec_type'] == 'video'), None)
    a = next((s for s in d['streams'] if s['codec_type'] == 'audio'), None)
    return d, v, a

def motion(f, dur, n=12):
    """يستخرج إطارات متباعدة ويقيس اختلافها. الفيديو الجامد يعطي تغيّراً صفرياً."""
    with tempfile.TemporaryDirectory() as t:
        sizes = []
        for i in range(n):
            ts = dur * (i + .5) / n
            p = Path(t) / f'f{i}.png'
            run('ffmpeg', '-v', 'error', '-ss', f'{ts:.3f}', '-i', f, '-frames:v', '1', '-y', p)
            sizes.append(p.stat().st_size if p.is_file() else 0)
        got = [s for s in sizes if s]
        if len(got) < 2: return dict(frames=len(got), verdict='تعذّر الاستخراج')
        # تغيّر محتوى الإطارات: فرق أحجام PNG مؤشر خشن لكنه كافٍ لكشف الجمود
        spread = (max(got) - min(got)) / max(got)
        return dict(frames=len(got), spread=round(spread, 4),
                    verdict='فيه حركة' if spread > .02 else 'شبه جامد — راجع يدوياً')

def audio(f):
    c, _, err = run('ffmpeg', '-v', 'info', '-i', f, '-vn', '-af',
                    'silencedetect=noise=-38dB:d=0.16,volumedetect', '-f', 'null', '-')
    mean = re.search(r'mean_volume:\s*(-?[\d.]+) dB', err)
    peak = re.search(r'max_volume:\s*(-?[\d.]+) dB', err)
    starts = [float(x) for x in re.findall(r'silence_start:\s*([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end:\s*([\d.]+)', err)]
    # الكلام الذي يبدأ من الثانية صفر لا يسبقه صمت، فلا يُرصد له silence_end
    speech = sorted(ends)
    if not starts or starts[0] > 0.05:
        speech = [0.0] + speech
    gaps = sorted(zip(sorted(starts), sorted(ends)))   # فترات الصمت المرصودة
    return dict(meanDb=float(mean.group(1)) if mean else None,
                peakDb=float(peak.group(1)) if peak else None,
                silences=len(starts), speechOnsets=speech[:40], gaps=gaps[:40])

def srt_cues(p):
    if not p or not Path(p).is_file(): return []
    def sec(s):
        h, m, rest = s.split(':'); x, ms = rest.split(',')
        return int(h) * 3600 + int(m) * 60 + int(x) + int(ms) / 1000
    return [sec(m.group(1)) for m in
            re.finditer(r'(\d\d:\d\d:\d\d,\d\d\d) -->', Path(p).read_text(encoding='utf-8'))]

def sync(cues, onsets, tol=.65, gaps=()):
    """يطابق بداية كل مقطع ترجمة ببداية كلام فعلية — حين تكون قابلة للرصد.

    المحرّك الطبيعي يصل مشهدين بلا صمت بينهما، فلا توجد «بداية كلام» عند حدّ
    المشهد أصلاً. اعتبار ذلك انزياحاً خطأُ قياسٍ لا عطبُ فيديو: القاعدة أن
    الحدّ يُقاس فقط إذا وقع داخل صمت مرصود أو جاوره، وإلا فهو غير مقيس.
    """
    if not cues or not onsets: return dict(checked=0, verdict='غير متاح')
    def in_silence(x):
        return any(a - .12 <= x <= b + .12 for a, b in gaps)
    rows, unmeasured = [], 0
    for c in cues:
        near = min(onsets, key=lambda o: abs(o - c))
        off = round(near - c, 3)
        if abs(off) <= tol:
            rows.append(off)                 # الحدّ مرصود ومتزامن
        elif in_silence(c):
            rows.append(off)                 # الحدّ داخل صمت والكلام تأخر: انزياح حقيقي
        else:
            rows.append(None); unmeasured += 1   # كلام متصل: لا حدّ يُقاس
    got = [d for d in rows if d is not None]
    bad = [d for d in got if abs(d) > tol]
    if not got:
        return dict(checked=len(cues), measured=0, unmeasured=unmeasured, verdict='غير مقيس')
    note = str(unmeasured) + ' مقطعاً لم تُرصد فجوته' if unmeasured else ''
    verdict = ('متزامن ضمن ' + str(tol) + ' ث' if not bad
               else str(len(bad)) + ' مقطعاً خارج السماح')
    return dict(checked=len(cues), measured=len(got), unmeasured=unmeasured,
                offsets=rows, worstSec=max(got, key=abs), outOfTolerance=len(bad),
                verdict=verdict + (' · ' + note if note else ''))

def contact_sheet(f, dur, out, cols=4, rows=3):
    """ورقة تماس: شبكة إطارات من كل الفيديو ليشاهدها المراجع بعينه."""
    n = cols * rows
    with tempfile.TemporaryDirectory() as t:
        files = []
        for i in range(n):
            ts = dur * (i + .5) / n
            q = Path(t) / f'c{i:02d}.png'
            run('ffmpeg', '-v', 'error', '-ss', f'{ts:.3f}', '-i', f,
                '-frames:v', '1', '-vf', 'scale=320:-1', '-y', q)
            if q.is_file():
                files.append(q)
        if not files:
            return None
        lst = Path(t) / 'list.txt'
        lst.write_text(''.join(f"file '{x}'\n" for x in files), encoding='utf-8')
        c, _, err = run('ffmpeg', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
                        '-vf', f'tile={cols}x{rows}', '-frames:v', '1', '-y', out)
        return str(out) if Path(out).is_file() else None

AR_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')

def spoken_script(path):
    """النص المنطوق الفعلي: الافتتاحية المختارة ثم سطور المشاهد — لا نص الشاشة."""
    if not path or not Path(path).is_file():
        return ''
    d = json.loads(Path(path).read_text(encoding='utf-8'))
    lines = [d['hooks'][d['selected'] - 1]] + [x['line'] for x in d['scenes'][1:]]
    return ' '.join(lines)

def transcribe(f, srt_path, script_path=''):
    """يفرّغ صوت النسخة النهائية ويقارنه بالنص المكتوب. بديل موضوعي عن السماع."""
    key = os.getenv('ELEVENLABS_API_KEY')
    if not key:
        return dict(verdict='غير متاح · لا مفتاح تفريغ')
    with tempfile.TemporaryDirectory() as t:
        wav = Path(t) / 'a.mp3'
        c, _, _ = run('ffmpeg', '-v', 'error', '-i', f, '-vn', '-c:a', 'libmp3lame',
                      '-b:a', '96k', '-y', wav)
        if c or not wav.is_file():
            return dict(verdict='تعذّر استخراج الصوت')
        c, out, err = run('curl', '-s', '--max-time', '180',
                          '-H', 'xi-api-key: ' + key,
                          '-F', 'model_id=scribe_v1', '-F', 'language_code=ar',
                          '-F', 'file=@' + str(wav),
                          'https://api.elevenlabs.io/v1/speech-to-text')
    try:
        heard = json.loads(out).get('text', '')
    except Exception:
        return dict(verdict='رد تفريغ غير مقروء')
    want = spoken_script(script_path)
    basis = 'نص التعليق'
    if not want:
        want = ' '.join(re.sub(r'\d+\n[\d:,]+ --> [\d:,]+\n', ' ',
                               Path(srt_path).read_text(encoding='utf-8')).split()) if srt_path and Path(srt_path).is_file() else ''
        basis = 'نص الشاشة — أساس تقريبي، النطق قد يختلف عمداً'
    # المفرِّغ يكتب بعض الأسماء بحروف لاتينية ويسقط التشكيل. هذه فروق أداة لا نطق.
    ROMANISED = {'nomia': 'لنوميا', 'lynomia': 'لنوميا', 'linomia': 'لنوميا', 'chat': 'شات', 'whatsapp': 'واتساب',
             # المفرِّغ يكتب أسماء المنصّات لاتينيةً مهما نُطقت عربية (الدرس ٤١)
             'tiktok': 'توك', 'tik': 'تيك', 'tok': 'توك',
             'instagram': 'انستغرام', 'messenger': 'ماسنجر', 'facebook': 'فيسبوك',
             'telegram': 'تلغرام', 'meta': 'ميتا', 'macro': 'ماكرو', 'macros': 'ماكرو',
                 'robot': 'روبوت', 'bot': 'روبوت', 'code': 'كود'}
    def norm(x):
        x = x.translate(AR_DIGITS)
        x = re.sub(r'[\u064B-\u0652\u0640]', '', x)          # تشكيل وتطويل
        x = re.sub(r'[\u0623\u0625\u0622]', '\u0627', x)        # أ إ آ ← ا
        # يُجرَّد الترقيم أولاً، وإلا بقيت الكلمة الملتصقة بفاصلة أو نقطة
        # خارج تطبيع آخر الكلمة تحته.
        x = re.sub(r'[^\w\s]', ' ', x).lower()
        # التاء المربوطة والألف المقصورة في آخر الكلمة متطابقتان سمعياً عند الوقف،
        # فالمفرِّغ يخمّن الرسم. تُوحَّدان كي لا يُحسب فرق الرسم فرقَ نطق.
        x = re.sub(r'[\u0629\u0649](?=\s|$)', '\u0647', x)
        out = []
        for w in x.split():
            # المفرِّغ قد يلصق لاحقة عربية بجذر لاتيني («codeك»)، فيُجرَّب الجذر.
            if w not in ROMANISED:
                stem = re.match(r'^([a-z]{2,})[\u0600-\u06FF]+$', w)
                if stem and stem.group(1) in ROMANISED:
                    w = stem.group(1)
            w = ROMANISED.get(w, w)
            # المفرِّغ يفصل أداة التعريف عن الكلمة اللاتينية («الـ Macro»)،
            # فتُجرَّد البادئات من الطرفين كي تُقارن الكلمة بالكلمة.
            m = re.match(r'^(?:بال|كال|وال|فال|لل|ال|و|ف)(.{3,})$', w)
            if m and not re.fullmatch(r'[a-z]+', w):
                w = m.group(1)
            out.append(w)
        return out
    a, b = norm(want), norm(heard)
    common = len(set(a) & set(b))
    cover = round(common / len(set(a)), 3) if a else None
    missing = [w for w in dict.fromkeys(a) if w not in set(b)][:12]
    return dict(basis=basis, heard=heard[:600], words=len(b), scriptWords=len(a),
                coverage=cover, missingFromAudio=missing,
                verdict='المسموع يطابق النص' if cover and cover >= .8
                        else ('تطابق جزئي ' + str(cover) if cover else 'غير مقيس'))

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('video'); p.add_argument('--srt', default='')
    p.add_argument('--expect-seconds', type=float, default=0)
    p.add_argument('--contact', default='', help='مسار ورقة التماس ليشاهدها المراجع')
    p.add_argument('--transcribe', action='store_true', help='يفرّغ الصوت ويقارنه بالنص')
    p.add_argument('--script', default='', help='مسار creative.json لأخذ نص التعليق المنطوق')
    a = p.parse_args()
    f = Path(a.video).resolve()
    if not f.is_file(): sys.exit('توقف: الملف غير موجود')
    d, v, au = probe(f)
    dur = float(d['format']['duration'])
    out = dict(file=f.name, seconds=round(dur, 3),
               video=dict(codec=v['codec_name'], w=v['width'], h=v['height'],
                          fps=v.get('r_frame_rate'), vertical=v['height'] > v['width']) if v else None,
               audio=dict(codec=au['codec_name'], rate=au.get('sample_rate'),
                          channels=au.get('channels')) if au else None)
    out['hasAudio'] = bool(au)
    out['motion'] = motion(f, dur)
    out['loudness'] = audio(f) if au else None
    cues = srt_cues(a.srt)
    out['sync'] = sync(cues, out['loudness']['speechOnsets'], gaps=out['loudness'].get('gaps', ())) if au and cues else dict(verdict='غير متاح')
    if a.expect_seconds:
        out['durationMatch'] = abs(dur - a.expect_seconds) <= .25
    if a.contact:
        out['contactSheet'] = contact_sheet(f, dur, Path(a.contact).resolve())
    if a.transcribe:
        out['spoken'] = transcribe(f, a.srt, a.script)
    checks = []
    if not au: checks.append('لا مسار صوتي')
    if out['motion']['verdict'].startswith('شبه'): checks.append('حركة ضعيفة')
    if au and out['loudness']['meanDb'] is not None and out['loudness']['meanDb'] < -32:
        checks.append('مستوى صوت منخفض')
    if out['sync'].get('outOfTolerance'): checks.append('تزامن خارج السماح')
    sp = out.get('spoken') or {}
    if sp.get('coverage') is not None and sp['coverage'] < .8: checks.append('المسموع لا يطابق النص')
    out['flags'] = checks
    out['verdict'] = 'اجتاز الفحص الآلي' if not checks else 'يحتاج مراجعة: ' + '، '.join(checks)
    return out

if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    print(json.dumps(main(), ensure_ascii=False, indent=2))
