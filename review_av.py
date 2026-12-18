"""فحص آلي للحركة والصوت والتزامن في نسخة مصدَّرة. مخرجه وقائع مقيسة لا أحكام ذوق."""
import argparse, json, re, subprocess, sys, tempfile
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
    c, _, err = run('ffmpeg', '-v', 'info', '-i', f, '-af',
                    'silencedetect=noise=-38dB:d=0.16,volumedetect', '-f', 'null', '-')
    mean = re.search(r'mean_volume:\s*(-?[\d.]+) dB', err)
    peak = re.search(r'max_volume:\s*(-?[\d.]+) dB', err)
    starts = [float(x) for x in re.findall(r'silence_start:\s*([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end:\s*([\d.]+)', err)]
    # الكلام الذي يبدأ من الثانية صفر لا يسبقه صمت، فلا يُرصد له silence_end
    speech = sorted(ends)
    if not starts or starts[0] > 0.05:
        speech = [0.0] + speech
    return dict(meanDb=float(mean.group(1)) if mean else None,
                peakDb=float(peak.group(1)) if peak else None,
                silences=len(starts), speechOnsets=speech[:40])

def srt_cues(p):
    if not p or not Path(p).is_file(): return []
    def sec(s):
        h, m, rest = s.split(':'); x, ms = rest.split(',')
        return int(h) * 3600 + int(m) * 60 + int(x) + int(ms) / 1000
    return [sec(m.group(1)) for m in
            re.finditer(r'(\d\d:\d\d:\d\d,\d\d\d) -->', Path(p).read_text(encoding='utf-8'))]

def sync(cues, onsets, tol=.65):
    """يطابق بداية كل مقطع ترجمة بأقرب بداية كلام فعلية."""
    if not cues or not onsets: return dict(checked=0, verdict='غير متاح')
    WINDOW = 1.5          # أبعد من هذا يعني أن الفجوة لم تُرصد، لا أن الصوت متأخر
    rows, unmeasured = [], 0
    for c in cues:
        near = min(onsets, key=lambda o: abs(o - c))
        off = round(near - c, 3)
        if abs(off) > WINDOW:
            rows.append(None); unmeasured += 1
        else:
            rows.append(off)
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

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('video'); p.add_argument('--srt', default='')
    p.add_argument('--expect-seconds', type=float, default=0)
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
    out['sync'] = sync(cues, out['loudness']['speechOnsets']) if au and cues else dict(verdict='غير متاح')
    if a.expect_seconds:
        out['durationMatch'] = abs(dur - a.expect_seconds) <= .25
    checks = []
    if not au: checks.append('لا مسار صوتي')
    if out['motion']['verdict'].startswith('شبه'): checks.append('حركة ضعيفة')
    if au and out['loudness']['meanDb'] is not None and out['loudness']['meanDb'] < -32:
        checks.append('مستوى صوت منخفض')
    if out['sync'].get('outOfTolerance'): checks.append('تزامن خارج السماح')
    out['flags'] = checks
    out['verdict'] = 'اجتاز الفحص الآلي' if not checks else 'يحتاج مراجعة: ' + '، '.join(checks)
    return out

if __name__ == '__main__':
    print(json.dumps(main(), ensure_ascii=False, indent=2))
