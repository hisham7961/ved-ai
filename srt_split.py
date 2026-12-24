#!/usr/bin/env python3
"""يقسّم الترجمة إلى أسطر تُقرأ، بزمنٍ مقيس من توقيت الحرف لا مقسوم بالتساوي.

الدرس: أول شرح طويل سُلّم و`captions.srt` فيه مقطعٌ واحد لكل مشهد، أطولها
**٢٥٫٩٦ ثانية** يحمل خمس جمل كاملة. صالحٌ مرجعاً للتوقيت، لا يصلح ترجمةً
تُقرأ: الجملة الخامسة تظهر على الشاشة قبل أن تُنطق بعشرين ثانية.

والقسمة بالتساوي على عدد الجمل كذبٌ مرتّب: الجمل تختلف طولاً ونَفَساً.
فالتوقيت يُقرأ من `raw-timing.json` — وفيه زمن بدء ونهاية **لكل حرف** —
ويُبحث عن الجملة داخل النصّ الكامل بموضعها لا بمطابقة تقريبية.

    python3 srt_split.py PROJECT VIDEO TAKE [--max-chars 84] [--max-secs 6]

يكتب `captions-split.srt` بجانب الأصلي ولا يحذفه: الأصلي مرجع التوقيت
للمشاهد، والمقسوم للنشر. ويرفض إن لم يجد حرفاً واحداً في مكانه.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
# الفاصلة العربية والنقطة وعلامتا الاستفهام والتعجّب: مواضع وقفٍ في الأداء.
BREAK_AR = re.compile(r'(?<=[.؟!])\s+|(?<=،)\s+')
# والإنجليزية فاصلتها غير العربية، وجملتها أطول. أُضيفت بعد قياس: النصّ
# الإنجليزي بقاعدة العربية أخرج مقطعاً عرضه ٢٠٣ أحرف ومدّته ١٢٫٦٥ ث.
BREAK_EN = re.compile(r'(?<=[.?!])\s+|(?<=[,;:])\s+|\s+(?=—\s)')
ARABIC = re.compile(r'[\u0621-\u064A]')


def stamp(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


def pieces(text, arabic):
    """يقطع عند كل وقفة بقاعدة اللغة. الضمّ يأتي بعد التوقيت، لا قبله."""
    rx = BREAK_AR if arabic else BREAK_EN
    return [p for p in rx.split(text) if p.strip()]


def main(pid, video, take, max_chars=84, max_secs=6.0):
    base = ROOT / '.studio-local/projects' / pid / 'videos' / video / 'edit' / take
    raw = json.loads((base / 'raw-timing.json').read_text(encoding='utf-8'))
    tim = json.loads((base / 'timings.json').read_text(encoding='utf-8'))
    chars = raw['characters']
    starts = raw['character_start_times_seconds']
    ends = raw['character_end_times_seconds']
    full = ''.join(chars)
    # اللغة تُستنتج من النصّ المولَّد نفسه، لا من اسم المجلّد: المجلّد يُعاد
    # تسميته واللاحقة تُنسى، أمّا الحروف فلا تكذب.
    arabic = len(ARABIC.findall(full)) > len(full) / 4

    rows, cursor, long_left = [], 0, 0
    for cue in tim['cues']:
        for piece in pieces(cue['text'], arabic):
            at = full.find(piece, cursor)
            if at < 0:
                at = full.find(piece)          # تجاوزٌ نادر: نصّ تكرّر حرفياً
            if at < 0:
                print('لم يُعثر على المقطع في النصّ الكامل:', piece[:50]); return 1
            fin = at + len(piece) - 1
            rows.append([starts[at], ends[fin], piece])
            cursor = fin + 1

    # الضمّ بعد التوقيت: المقطع القصير يُضمّ إلى جاره فقط إذا بقي الناتج تحت
    # حدّي العرض **والزمن** معاً. الضمّ قبل التوقيت يراعي الحرف وحده، فيُخرج
    # مقاطع عريضها سليم وزمنها ثماني ثوانٍ — وهذا ما وقع في أول قياس.
    merged = []
    for a, b, txt in rows:
        if merged:
            pa, pb, pt = merged[-1]
            if len(pt) + 1 + len(txt) <= max_chars and b - pa <= max_secs:
                merged[-1] = [pa, b, pt + ' ' + txt]
                continue
        merged.append([a, b, txt])
    rows = merged
    for a, b, _ in rows:
        if b - a > max_secs:
            long_left += 1

    out = base / 'captions-split.srt'
    with out.open('w', encoding='utf-8') as f:
        for i, (a, b, txt) in enumerate(rows, 1):
            f.write(f'{i}\n{stamp(a)} --> {stamp(b)}\n{txt}\n\n')
    longest = max(b - a for a, b, _ in rows)
    widest = max(len(t) for _, _, t in rows)
    print(f'{out}')
    print(f'اللغة: {"عربية" if arabic else "إنجليزية"}')
    print(f'المقاطع: {len(rows)} · أطولها {longest:.2f} ث · أعرضها {widest} حرفاً')
    if long_left:
        print(f'تنبيه: {long_left} مقطعاً يتجاوز {max_secs:g} ث — جملة واحدة طويلة '
              'لا وقفة فيها. اقطعها في السكربت لا هنا.')
    print('** التوقيت مقيس من توقيت الحرف. راجعه سماعاً قبل النشر. **')
    return 0


if __name__ == '__main__':
    from tools import runs; runs.start(__file__)
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    mc, ms = 84, 6.0
    for i, x in enumerate(sys.argv):
        if x == '--max-chars': mc = int(sys.argv[i + 1])
        elif x == '--max-secs': ms = float(sys.argv[i + 1])
    if len(a) != 3: sys.exit(__doc__)
    sys.exit(main(a[0], a[1], a[2], mc, ms))
