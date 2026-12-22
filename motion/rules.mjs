/* أنماط `rules.json` تُكتب مرة واحدة بلغة بايثون، ويقرؤها lint_copy.py وpublish.py وهذا الملف بالمعنى نفسه.
   الفرق بين اللغتين ثلاثة: (?i) في أول النمط علمٌ لا نصّ، و\w في جافاسكربت لاتيني وحده، و\b مثله، فلا يريان العربية. */
const W = '\\p{L}\\p{N}_';
export function rule(src) {
  const loose = src.startsWith('(?i)'), s = loose ? src.slice(4) : src; let out = '', box = false;
  for (let k = 0; k < s.length; k++) { const c = s[k], n = s[k + 1];
    if (c === '\\') { k++; out += n === 'w' ? box ? W : `[${W}]` : n === 'W' && !box ? `[^${W}]` : n === 'b' && !box ? `(?:(?<=[${W}])(?![${W}])|(?<![${W}])(?=[${W}]))` : c + n; continue; }
    if (c === '[') box = true; else if (c === ']') box = false;
    out += c; }
  try { return new RegExp(out, loose ? 'iu' : 'u'); } catch (e) { throw new Error('rules.json: نمط لا يُقرأ · ' + src.slice(0, 80) + ' · ' + e.message); }
}
/** أول قاعدة يخالفها النصّ، أو undefined. الحركات والتطويل تُحذف قبل المطابقة كما في بايثون. */
export const broken = (text, never = []) => { const bare = text.replace(/[\u064B-\u0652\u0640]/g, ''); return never.find((r) => rule(r.re).test(bare) && !(r.allow && rule(r.allow).test(bare))); };
