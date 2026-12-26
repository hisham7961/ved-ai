"""ما يحتاجه Codex ليعمل بقواعد الاستوديو نفسها، من مصدر واحد: ملفات كلود.

    python3 tools/codex_files.py            يكتب .codex/agents من .claude/agents، ويربط AGENTS.md بـCLAUDE.md والمهارة بمكانها
    python3 tools/codex_files.py --check    هل ما زالت مطابقة؟ (يفحصها الاختبار أيضاً)

لا تُكتب قاعدة هنا ولا في .codex بيد أحد: تُعدَّل في CLAUDE.md أو .claude/agents ثم يُشغَّل هذا. AGENTS.md وصلة لا نسخة، فلا يفترق الملفان.
الصيغة من صفحات Codex الرسمية (developers.openai.com/codex: agents-md، وsubagents، وskills)، وجُرّبت على البرنامج نفسه ٢٧ ديسمبر ٢٠٢٦. docs/Together.md"""
import os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LINKS = {'AGENTS.md': 'CLAUDE.md', '.agents/skills/studio': '../../.claude/skills/studio'}
LOOKS = 'أنت تقرأ وتحكم فقط: لا تكتب ملفاً، ولا تشغّل أمراً يغيّر شيئاً أو يرسله.'
HERE = 'أنت على Codex. حيث تُذكر أدوات كلود (Read وBash وWrite وEdit وWebSearch وWebFetch) فالمقصود ما يقابلها عندك، والصورة تفتحها بأداة عرض الصور وتنظر إليها فعلاً. ومهلة الدقائق الأربع والذاكرة المؤقتة تخصّان كلود.'


def agent(text):
    """تعريف موظف كلود -> ملف TOML لـCodex. الأدوات لا تُحصر في ملف الموظف هناك، فتُقال له."""
    head, body = re.fullmatch(r'---\n(.*?)\n---\n(.*)', text, re.S).groups(); f = dict(re.findall(r'^(\w+): *(.*)$', head, re.M)); say = f['description'].strip('"')
    reads = not {'Bash', 'Write', 'Edit'} & set(re.split(r',\s*', f['tools'])); body = '\n\n'.join([HERE + (' ' + LOOKS if reads else ''), body.strip()])
    if "'''" in body or '"' in say or '\\' in say: raise ValueError(f"{f['name']}: نصّ لا يدخل TOML كما هو")
    return f"# مولَّد من .claude/agents/{f['name']}.md بأمر tools/codex_files.py. عدّل هناك لا هنا\nname = \"{f['name']}\"\ndescription = \"{say}\"\ndeveloper_instructions = '''\n{body}\n'''\n"


def built(root=ROOT): return {f'.codex/agents/{f.stem}.toml': agent(f.read_text(encoding='utf-8')) for f in sorted((root / '.claude/agents').glob('*.md'))}


def wrong(root=ROOT):
    """ما لا يطابق مصدره. والملف المنسوخ مكان الوصلة (ويندوز بلا وصلات مثلاً) خطأ يُقال: لا يقرأ Codex منه شيئاً."""
    want = built(root); out = [p for p, t in want.items() if not (root / p).is_file() or (root / p).read_text(encoding='utf-8') != t]
    out += [str(f.relative_to(root)) for f in (root / '.codex/agents').glob('*.toml') if str(f.relative_to(root)) not in want]
    return out + [p for p, to in LINKS.items() if not (root / p).exists() or (root / p).resolve() != (root / p).parent.joinpath(to).resolve()]


def write(root=ROOT):
    for p, t in built(root).items(): f = root / p; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(t, encoding='utf-8')
    for p, to in LINKS.items():
        f = root / p
        if f.is_symlink() and os.readlink(f) == to: continue
        if f.exists() or f.is_symlink(): raise ValueError(f'{p} موجود وليس وصلة إلى {to}. انظر فيه قبل أن يُستبدل')
        f.parent.mkdir(parents=True, exist_ok=True); f.symlink_to(to)


if __name__ == '__main__':
    if '--check' not in sys.argv: write()
    bad = wrong(); print('لا يطابق مصدره: ' + '، '.join(bad) if bad else f'مطابق: {len(built())} موظفاً، والتعليمات، والمهارة'); sys.exit(bool(bad))
