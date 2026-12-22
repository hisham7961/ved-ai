/* اسم العلامة المركّب كتلة واحدة لا تنكسر على سطرين. النسخة الأولى في brand_names.py (للأفلام)، وهذه للصور (still.mjs). */
import fs from 'node:fs'; import path from 'node:path';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), find = (n, gap) => new RegExp(`(?<![\\p{L}\\p{N}_])[وفبلك]{0,2}${n.split(' ').map(esc).join(gap)}(?![\\p{L}\\p{N}_])`, 'giu');
/** كل اسم من كلمتين فأكثر في هويات المشاريع، بلغتيه، والأطول أولاً. */
export const names = (repo) => { const at = path.join(repo, 'studio-state'), out = new Set();
  for (const p of fs.existsSync(at) ? fs.readdirSync(at) : []) { const f = path.join(at, p, 'family.json'); if (!fs.existsSync(f)) continue; for (const n of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).brand || {})) if (n.trim().includes(' ')) out.add(n.trim().split(/\s+/).join(' ')); }
  return [...out].sort((a, b) => b.length - a.length || (a < b ? -1 : 1)); };
/** النصّ نفسه وأسماء العلامات فيه ملصوقة بمسافة لا تنكسر. */
export const glue = (s, known) => known.reduce((t, n) => t.replace(find(n, '[ \\u00a0]+'), (m) => m.replace(/[ \u00a0]+/g, '\u00a0')), s);
/** أول اسم كسره سطر جديد مكتوب باليد، أو فارغ. */
export const broken = (s, known) => known.find((n) => [...s.matchAll(find(n, '\\s+'))].some((m) => m[0].includes('\n'))) || '';
