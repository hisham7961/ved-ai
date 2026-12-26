"""دمج نسختين من ملف ذاكرة تفرّعتا من أصل واحد. يستعمله together.py وحده، وبلا شبكة ولا كتابة على القرص.

القاعدة: ما غيّره طرف واحد يُؤخذ منه، وما أضافه الطرفان يبقى كلّه، والعدّادات تُجمع زيادتاها. وما اختلفا فيه على القيمة
نفسها يُؤخذ فيه الأحدث ويُذكر مكانه، فيحفظ المستدعي نسخة الآخر جانباً: لا يضيع سطر بصمت."""
import json, os, re, subprocess, tempfile
from pathlib import Path

GONE = object()                             # غير موجود في هذه النسخة
KEYS = ('id', 'key', 'sha', 'sha256', 'fileId', 'name', 'work', 'file', 'path', 'url', 'slug', 'at', 'n')      # ما يميّز صفاً عن صف في قوائمنا (قيست على ٤٩٠٦ قوائم، ٢٦ ديسمبر ٢٠٢٦)
SUMS = {**dict.fromkeys(('studio-state/studio-overview/claude.json', 'studio-state/studio-overview/codex.json'), r'^\.(days|agents|near)\.'), '.studio-local/studio/cycle.json': r'\.(cycles|share\.done\.\w+)$'}      # أرقام تتراكم: زيادة هذا وزيادة ذاك معاً
LINES = ('.md', '.jsonl', '.srt', '.txt', '.csv', '.vtt')


def number(v): return isinstance(v, (int, float)) and not isinstance(v, bool)


def mark(*lists):
    """الحقل الذي يميّز صفوف هذه القوائم كلّها، بلا تكرار داخل قائمة واحدة. أو لا شيء."""
    if not all(isinstance(x, dict) for rows in lists for x in rows): return None
    return next((k for k in KEYS if all(isinstance(x.get(k), (str, int)) for rows in lists for x in rows) and all(len({x[k] for x in rows}) == len(rows) for rows in lists)), None)


class Blend:
    def __init__(self, path='', ours=True, me='b'):
        """ours: عند خلاف على قيمة واحدة تؤخذ قيمتنا (لأنها الأحدث) أو قيمة الآخر."""
        self.sums, self.ours, self.me, self.clashes, self.twins = SUMS.get(path), ours, me, [], False

    def value(self, was, mine, theirs, at=''):
        if mine is theirs or same(mine, theirs): return theirs
        if same(mine, was): return theirs
        if same(theirs, was): return mine
        if isinstance(mine, dict) and isinstance(theirs, dict): return self.table(was if isinstance(was, dict) else {}, mine, theirs, at)
        if isinstance(mine, list) and isinstance(theirs, list):
            got = self.rows(was if isinstance(was, list) else [], mine, theirs, at)
            if got is not GONE: return got
        if self.sums is not None and number(mine) and number(theirs) and re.search(self.sums, at):
            return round(mine + theirs - (was if number(was) else 0), 6)
        if mine is GONE or theirs is GONE: return theirs if mine is GONE else mine          # حذفه واحد وعدّله الآخر: التعديل يبقى
        self.clashes.append(at.lstrip('.') or 'الملف كلّه'); return mine if self.ours else theirs

    def table(self, was, mine, theirs, at):
        out = {}
        for k in [*theirs, *(k for k in mine if k not in theirs)]:
            v = self.value(was.get(k, GONE), mine.get(k, GONE), theirs.get(k, GONE), f'{at}.{k}')
            if v is not GONE: out[k] = v
        return out

    def rows(self, was, mine, theirs, at):
        """قائمة: بهوية صفوفها إن كانت لها هوية، وإلا صفّاً صفّاً (weave). وما عداهما قيمة واحدة لا تُخلط."""
        plain = all(not isinstance(x, (dict, list)) for x in was + mine + theirs)
        k = None if plain else mark(was, mine, theirs)
        if not plain and not k: return GONE if self.twins else weave(was, mine, theirs)          # ملف أنشأه الطرفان من الصفر: واحد منهما كاملاً، لا مشاهد من هذا ومشاهد من ذاك
        if plain and any(len(set(map(repr, x))) != len(x) for x in (was, mine, theirs)): return theirs + mine[len(was):] if mine[:len(was)] == was == theirs[:len(was)] else GONE
        name = (lambda x: x[k]) if k else lambda x: x
        old, my, new = ({name(x): x for x in rows} for rows in (was, mine, theirs)); out = []
        for x in theirs:
            n = name(x)
            if n not in my:
                if n not in old or not same(old[n], x): out.append(x)          # جديد عنده، أو حذفناه وهو عدّله
            elif not k: out.append(x)
            elif n in old or same(my[n], x): out.append(self.value(old.get(n, GONE), my[n], x, f'{at}[{n}]'))
            elif k in ('id', 'key', 'n'):                                     # رقم واحد أخذه صفّان مختلفان في الوقت نفسه: يبقيان معاً
                out += [x, {**my[n], k: self.other(n, {*my, *new})}]; self.clashes.append(f'{at.lstrip(".")}[{n}]')
            elif k == 'at': out += [x, my[n]]                                 # الوقت نفسه لحدثين: يبقيان معاً
            else: out.append(self.value(GONE, my[n], x, f'{at}[{n}]'))
        front, back, seen = [], [], False
        for x in mine:                                                        # ما أضفناه يبقى في الطرف الذي أضفناه فيه
            n = name(x)
            if n in new: seen = True
            elif n not in old or not same(old[n], x): (back if seen or not new else front).append(x)
        return front + out + back

    def other(self, n, used):
        if isinstance(n, int): return next(i for i in range(n + 1, n + 10 ** 6) if i not in used)
        return next(x for x in (f'{n}-{self.me}', *(f'{n}-{self.me}-{i}' for i in range(2, 99))) if x not in used)


def weave(was, mine, theirs):
    """قائمة بلا هوية لصفوفها، كما يدمج git الأسطر: ما أضافه الطرفان يبقى في مكانه. وصفّ واحد غيّراه معاً لا يُخلط، فتبقى القائمة لواحد منهما."""
    rows = {}
    def text(l): got = [json.dumps(x, ensure_ascii=False) for x in l]; rows.update(zip(got, l)); return ''.join(s + '\n' for s in got).encode()
    out, part, side = [], None, ''
    for s in merged(text(was), text(mine), text(theirs), '--diff3').decode().split('\n')[:-1]:
        mark_ = s[:7] if s[:7] in ('<<<<<<<', '|||||||', '=======', '>>>>>>>') else ''          # صفوفنا JSON، فلا يبدأ صفّ بهذه
        if mark_ == '<<<<<<<': part, side = dict(mine=[], was=[], theirs=[]), 'mine'
        elif mark_ in ('|||||||', '======='): side = 'was' if mark_[0] == '|' else 'theirs'
        elif mark_:
            if part['was']: return GONE
            out += part['theirs'] + [x for x in part['mine'] if x not in part['theirs']]; part = None
        elif part is not None: part[side].append(s)
        else: out.append(s)
    return [rows[s] for s in out]


def same(a, b): return a is b or a is not GONE and b is not GONE and type(a) is type(b) and a == b


def style(raw):
    """طريقة كتابة الملف نفسها: المسافات والسطر الأخير والحروف. حتى لا يتغيّر ما لم يتغيّر."""
    s = raw.decode('utf-8-sig'); m = re.match(r'[\[{]\n( +)', s)
    return dict(indent=len(m[1]) if m else None, ensure_ascii='\\u06' in s, separators=None if m or ': ' in s[:4000] or ', ' in s[:4000] else (',', ':')), s.endswith('\n')


def lines(was, mine, theirs):
    """نصّ أو سجل أسطر: إضافتا الطرفين تبقيان معاً."""
    return merged(*(b if not b or b.endswith(b'\n') else b + b'\n' for b in (was, mine, theirs)), '--union')


def merged(was, mine, theirs, how):
    """git merge-file: دمج ثلاثي للأسطر."""
    with tempfile.TemporaryDirectory() as t:
        f = [Path(t) / n for n in ('mine', 'was', 'theirs')]
        for p, b in zip(f, (mine, was, theirs)): p.write_bytes(b)
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        r = subprocess.run(['git', 'merge-file', '-p', how, *map(str, f)], capture_output=True, env=env, cwd=t)
        if r.returncode not in range(0, 128): raise ValueError('تعذّر دمج النصّ: ' + r.stderr.decode('utf-8', 'replace')[-200:])
    return r.stdout


def blend(path, was, mine, theirs, ours=True, me='b'):
    """(الناتج، مواضع الخلاف). was قد يكون None: أضاف الطرفان الملف نفسه."""
    end = Path(path).suffix
    if end == '.json':
        try: a, b, c = (json.loads(x.decode('utf-8-sig')) if x else GONE for x in (was, mine, theirs))
        except ValueError: return (mine if ours else theirs), ['ملف لا يُقرأ']
        w = Blend(path, ours, me); w.twins = a is GONE; out = w.value(a, b, c); how, tail = style(theirs)
        return (json.dumps(out, allow_nan=False, **how) + '\n' * tail).encode(), w.clashes
    if end in LINES and b'\0' not in mine[:8192] + theirs[:8192]: return lines(was or b'', mine, theirs), []
    return (mine if ours else theirs), ['ملف لا يُدمج']
