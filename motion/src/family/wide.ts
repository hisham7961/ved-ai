/* ما تحتاجه كل هيئة عريضة (1920×1080 وحدة، تُصيَّر ٢٥٦٠×١٤٤٠). الهيئة نفسها في skins/*_wide.ts، وهذه أدواتها:
   المشاهد تُرسم كما هي بإحداثيات ١٠٨٠×١٩٢٠، فلا يُعاد رسم مشهد لأجل الإطار العريض. */
import {width} from './kit';
export const WW = 1920, WH = 1080;
/** حدود القراءة: معظم المشاهدين على جوال عمودي، فعرض الإطار كله هناك نحو ٣٩٠ نقطة، والوحدة خُمس نقطة. */
export const TITLE = 80, LINE = 62, LEAST = 40;
/** الزاوية السفلى اليمنى فارغة في أول مشهد وفي الغلاف: هناك تضع يوتيوب مدة الفيديو. تقدير منّا لا رقم رسمي. */
export const BADGE = [1684, 942] as const;
/** نافذة المشهد المعتادة على المسرح العريض، بإحداثيات المشهد. ما قُصّ فيها وكان كاملاً في العمودي يوسّعها له motion/view.mjs. */
export const VIEW: [number, number] = [-30, 1110];
const DANGLE = new Set('على في من إلى الى عن مع لا ما إلا أو ثم كل يا عند تحت فوق ورا قدام جنب مثل بدون غير وين كم أول آخر بس لو هذا هذي هذه لين حتى قبل بعد بين كان ولا وما أي إذا اذا هو هي مو اللي الي إن أن ان لأن لانه لأنه كأن of to in on at for and or but with by from is are no not it’s it\'s turns'.split(' ')), GLUE = new Set('a an the your my our his her their every'.split(' ')), PAUSE = /[،؛:.؟!?,…»]$/, STOP = /[.؟!?…] /g;
/** جودة الكسر بعد هذا السطر: وقفة الكلام أولى، وحرف جرّ في آخر السطر مكروه، وأداة تعريف انفصلت عن اسمها أسوأ. */
const joint = (row: string) => { const last = row.split(' ').pop()!.toLowerCase(); return PAUSE.test(row) ? 1.2 : GLUE.has(last) ? .66 : DANGLE.has(last) ? .8 : 1; };
const MORE = [1.07, .94, .6], memo = new Map<string, {z: number; rows: string[]}>();
/** يقسم نصّاً على أسطر متوازنة بمقاس بين z0 وz1. المعنى قبل المقاس: سطران كاملان أصغر قليلاً أحسن من ثلاثة أسطر مقطّعة
    أكبر حرفاً، وسطر ثالث يُستحقّ حين تقع كسراته على وقفات الكلام، ولا تبدأ جملة في وسط سطر إن أمكن. نصّ لا يسعه z1 يصغر حتى يدخل، وفاحص الإطار (reach) يرفضه.
    القسمة على المسافة العادية وحدها: اسم العلامة ملصوق بمسافة لا تنكسر (brand_names.py) فيبقى كتلة.
    least أقلّ عدد أسطر، للغلاف وحده: هناك المقاس أولى من قلّة الأسطر. */
export const wrap = (text: string, max: number, z0: number, z1: number, most = 3, w = 700, least = 1) => { const key = [text, max, z0, z1, most, w, least, width('Wم8', 97, w)].join('|'), old = memo.get(key); if (old) return old;
  const ws = text.trim().split(/ +/), W100 = new Map<string, number>(), wide = (s: string) => { let v = W100.get(s); if (v === undefined) W100.set(s, v = width(s, 100, w)); return v; }, paused = ws.slice(0, -1).some((x) => PAUSE.test(x));
  const cut = (i: number, n: number): string[][] => n === 1 ? [[ws.slice(i).join(' ')]] : Array.from({length: Math.max(0, ws.length - i - n + 1)}, (_, k) => cut(i + k + 1, n - 1).map((r) => [ws.slice(i, i + k + 1).join(' '), ...r])).flat();
  let out = {z: 0, rows: [text.trim()]}, best = 0;
  for (let n = least; n <= Math.min(most, ws.length); n++) for (const r of cut(0, n)) { const fit = max / Math.max(...r.map(wide)) * 100, z = Math.min(z0, fit), split = r.slice(0, -1);
    const score = z < z1 ? z / 1e3 : (z + .12 * Math.min(fit, 1.6 * z0)) * MORE[n - 1] * split.reduce((a, x) => a * joint(x), 1) * (paused && !split.some((x) => PAUSE.test(x)) ? .9 : 1) * r.reduce((a, x) => a * .8 ** (x.match(STOP) || []).length, 1); if (score > best) { best = score; out = {z: Math.floor(z), rows: r}; } }
  memo.set(key, out); return out; };
/** الغرفة تملأ الإطار: جدار بعرض الشاشة يصعد إلى أعلاه، وأرض سميكة تنزل إلى أسفله. وخطّ الأرض الرفيع يبقى خطاً.
    وشكل القصّ (بلا لون) يبقى كما رُسم فلا يظهر ما أخفاه المشهد، إلا ما كان بعرض الشاشة كلها ويبدأ من أعلى منطقة
    الرسم: ذاك حدّ الهيئة العمودية بين العنوان والشريط لا حدّ شيء مرسوم، فيصعد هنا إلى أعلى الإطار. وإن كان نازلاً إلى
    مكان الشريط (بعد 1400) ينزل إلى أسفله، بقدر نزوله حتى لا يقفز وهو يتحرّك. */
const FRAMED = /<rect\b(?![^>]*\bfill=)[^>]*?>/g, at = (m: string, k: string) => +(new RegExp(`\\b${k}="(-?[\\d.]+)"`).exec(m)?.[1] ?? NaN);
/** ما رُسم من حافة العمودي إلى حافته (من ٠ إلى ١٠٨٠) يكمل إلى حدّ المشهد، فلا يظهر طرف سماء أو أرض شريطاً رفيعاً على جانبي المسرح. */
const whole = (art: string, by = 560) => art.replace(/<rect\b[^>]*?>/g, (m) => { const x = at(m, 'x'), z = x + at(m, 'width'); return x > -58 && x <= 2 && z >= 1078 && z < 1138 && !(at(m, 'rx') > 0) ? m.replace(/ x="[^"]*"/, ' x="-60"').replace(/ width="[^"]*"/, ' width="1200"') : m; })
  .replace(/\bd="M(-?[\d.]+) (\d{3,4}(?:\.\d+)?) ?V([\d.]+)([^"]*)"/g, (m, x, y, v, rest: string) => +x > -58 && +x <= 2 && +y >= 600 ? `d="M${+x - by} ${y} V${v} H${x}${rest.replace(/H(10[89]\d|11[0-3]\d) ?(V[\d.]+ ?Z)$/, (_, z, end) => `H${+z + by} ${end}`)}"` : m);
export const room = (drawn: string, by = 400) => { let art = whole(drawn).replace(FRAMED, (m) => { const y = at(m, 'y'), h = at(m, 'height'); if (!(at(m, 'x') <= -58 && at(m, 'x') + at(m, 'width') >= 1138 && h > 400 && y >= 480 && y <= 680)) return m;
    return m.replace(/ y="[^"]*"/, ` y="${y - by}"`).replace(/ height="[^"]*"/, ` height="${(h + by + Math.max(0, y + h - 1400) * 7).toFixed(1)}"`); });
  const all = [...art.matchAll(/<rect\b[^>]*?\bx="(-?[\d.]+)"[^>]*?\by="(-?[\d.]+)"[^>]*?\bwidth="([\d.]+)"[^>]*?\bheight="([\d.]+)"[^>]*?>/g)].filter((m) => +m[1] <= -58 && +m[1] + +m[3] >= 1138 && /\bfill="#/.test(m[0]));
  const foot = Math.max(0, ...all.map((m) => +m[2] + +m[4])), last = all.filter((m) => foot - +m[2] - +m[4] < 14), thick = foot >= 1340 && last.every((m) => +m[4] >= 36);
  for (const m of all) { const y = +m[2], h = +m[4], up = h > 480 && y < 680 ? by : 0, down = thick && last.includes(m) ? by : 0; if (up || down) art = art.replace(m[0], m[0].replace(` y="${m[2]}"`, ` y="${y - up}"`).replace(` height="${m[4]}"`, ` height="${h + up + down}"`)); }
  // التلال والطريق تنزل إلى أسفل الإطار، والطريق يتّسع على ميله نفسه
  return art.replace(/\bd="(M-\d+ [-\d.]+ [^"MZ]*?[ A-Z]1[12]\d\d [-\d.]+ ?)V(1[34]\d\d(?:\.\d+)?)( ?H-\d+ ?Z)"/g, (_, a, v, z) => `d="${a.replace(/([A-Z])(?=1[12]\d\d [-\d.]+ ?$)/, '$1 ')}V${+v + by}${z}"`)
    .replace(/\bd="M([\d.]+) ([\d.]+) ?H([\d.]+) ?L([\d.]+) (1[34]\d\d) ?H(\d+) ?Z"/g, (m, a, y, b, c, z, d) => z < 1380 || c - d < 600 || b - a > 120 ? m : `d="M${a} ${y} H${b} L${(+c + (c - b) * by / (z - y)).toFixed(1)} ${+z + by} H${(+d - (a - d) * by / (z - y)).toFixed(1)}Z"`); };
