/* قياس الكلام المشترك بين ثيمي عراق كوزمتكس «الرفّ» و«المسحة»: Kufam للعنوان والفعل والرابط، وPlex لما يُقرأ سطراً سطراً.
   كل مسافة هنا من حبر الخطّ نفسه لا من مربّعه، لأن الكوفي يطلع رأسه وينزل ذيله أكثر من غيره. */
import {type Shot, R, T, TL, TR, W, bleed, lum, uid, width, withFont} from '../skin';
import {cl, e, fit, lerp} from '../kit';
import {bounds} from '../theme';
export const CLEAR = 'Plex', n1 = (v: number) => +v.toFixed(1);
/** فراغ كلمات الكوفي ضيّق فتلتصق ببعضها: يُزاد خُمس الحرف تقريباً. */
const WS = .12;
/** الكوفي يركّب السنّ واللام فوق الحاء وأخواتها، فتُقرأ «ريحة» رتعة. تطويلة بينهما ترجع كل حرف إلى شكله. */
export const kufi = (t: string) => t.replace(/([بتثنيپئل][\u064B-\u0652]*)(?=[جحخچ])/g, '$1ـ');
type Ink = {w: number; a: number; d: number};
let pen: CanvasRenderingContext2D | null = null; const inks = new Map<string, Ink>();
const ink = (s: string): Ink => { let r = inks.get(s); if (!r) { pen ||= document.createElement('canvas').getContext('2d')!; pen.font = '700 100px Kufam'; const m = pen.measureText(s); inks.set(s, r = {w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent}); } return r; };
const words = (row: string) => { let x = 0; return row.split(' ').map((w) => { const m = ink(w), o = {x, z: x + m.w, a: m.a, d: m.d}; x = o.z + ink(' ').w + 100 * WS; return o; }); };
/** عرض سطر كوفي بحجم ١٠٠، وارتفاع حبره فوق السطر وتحته بوحدة الحرف. */
export const long = (row: string) => words(row).pop()!.z;
const high = (row: string) => Math.max(...words(row).map((q) => q.a)) / 100, low = (row: string) => Math.max(...words(row).map((q) => q.d)) / 100;
/** كلمة تطلب ما بعدها فلا يقف عندها السطر. */
export const HANG = /(^| )(من|عن|في|على|إلى|عند|يم|بين|قبل|بعد|بلا|لو|إذا|يا|ما|مو|لا|أو|كل|اللي|حتى|وهو|وهي|وما|ولا|مثل)$/;
/** «حارس / الليل»: مضاف في آخر سطر ومعرّف بأل بعده لا يفترقان. */
export const JOIN = (a: string, b: string) => /(^| )(?!ال)[^ ]*[^ ،:.؟!]$/.test(a) && /^ال/.test(b);
export type Head = {z: number; rows: string[]; ys: number[]; up: number; down: number; tall: number};
/** عنوان بسطر أو سطرين متقاربين داخل max × tall: يختار الكسر الذي يعطي أكبر حرف، بلا كلمة يتيمة ولا معلّقة، والوقفة أولى به. ys خطوط الكتابة من آخرها (صفر). */
export const headline = (text: string, max: number, tall: number, most: number): Head => {
  const t = kufi(text), given = t.split('\n'), ws = t.split(' '), sets = given.length > 1 ? [given] : [[t], ...ws.slice(1).map((_, i) => [ws.slice(0, i + 1).join(' '), ws.slice(i + 1).join(' ')])];
  let best: Head | null = null, top = -1;
  for (const L of sets) {
    const size = L.map(long), wide = Math.max(...size), gaps = L.map((r, i) => i ? Math.max(1.04, ...words(L[i - 1]).flatMap((p) => words(r).map((q) => (p.d + q.a) / 100 + .06))) : 0), span = gaps.reduce((a, b) => a + b, 0), up = high(L[0]), down = low(L[L.length - 1]), z = Math.min(most, max / wide * 100, tall / (up + span + down));
    const v = z * (L.length > 1 ? lerp(.7, 1, cl(Math.min(...size) / wide / .66)) * (/[،:.؟!]$/.test(L[0]) ? 1.12 : 1) * (HANG.test(L[0]) || JOIN(L[0], L[1]) ? .66 : 1) : 1);
    if (v > top) { top = v; let y = -span; best = {z, rows: L, ys: gaps.map((g) => (y += g) * z), up: up * z, down: down * z, tall: (up + span + down) * z}; }
  }
  return best!; };
type Side = 'start' | 'middle';
/** لكل حرف فراغ حوله، فيقف سطران على محور واحد وحبرهما متباعد ببكسلات. هذه إزاحة السطر (بوحدة الحرف) حتى يقف حبره نفسه على المحور: حافته من جهة القراءة، أو وسطه. */
const flush = (t: string, font: string, w: number, a: Side, en: boolean) => { ink(' '); const c = pen!; c.font = `${w} 100px ${font}`; c.direction = /[\u0600-\u06FF]/.test(t) ? 'rtl' : 'ltr'; c.textAlign = a === 'middle' ? 'center' : en ? 'left' : 'right'; const m = c.measureText(t), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; c.textAlign = 'start'; return (a === 'middle' ? (l - r) / 2 : en ? l : -r) / 100; };
/** سطر كوفي واحد يبدأ عند x أو يتوسّطه، ولا يتجاوز max. */
export const kline = (s: Shot, x: number, y: number, text: string, z: number, c: string, a: Side = 'start', max = 1e9) => { const r = kufi(text), q = n1(Math.min(z, max / long(r) * 100)), ws = `word-spacing="${n1(q * WS)}"`, u = n1(x + flush(r, 'Kufam', 700, a, s.en) * q); return a === 'middle' ? T(u, n1(y), r, q, c, 'middle', 700, ws) : (s.en ? TL : TR)(u, n1(y), r, q, c, 700, ws); };
/** يكتب العنوان وآخر حبر فيه على foot. q تقدّم دخول كل سطر، يصعد معه rise. */
export const write = (s: Shot, h: Head, x: number, foot: number, c: string, a: Side, q: (i: number) => number = () => 1, rise = 32) => h.rows.map((r, i) => { const k = q(i), t = k > 0 ? kline(s, x, foot - h.down + h.ys[i] + (1 - k) * rise, r, h.z, c, a) : ''; return k > 0 && k < 1 ? `<g opacity="${k.toFixed(3)}">${t}</g>` : t; }).join('');
/** سطر واضح واحد أو سطران داخل max: يرجع حجمه وأسطره ليُحسب مكانه قبل رسمه. */
export const clear = (t: string, max: number, z: number, lines = 1, w = 700) => withFont(CLEAR, () => fit(t, max, z, lines, w));
export const plain = (s: Shot, x: number, y: number, t: string, z: number, c: string, a: Side = 'start', w = 700) => withFont(CLEAR, () => { const u = n1(x + flush(t, CLEAR, w, a, s.en) * z); return a === 'middle' ? T(u, n1(y), t, n1(z), c, 'middle', w) : (s.en ? TL : TR)(u, n1(y), t, n1(z), c, w); });
/** المسافة إلى السطر التالي: ذيل هذا ونقاطه لا تلمس شدّة ذاك. */
const drop = (a: string, b: string, z: number) => { ink(' '); const c = pen!; c.font = `700 100px ${CLEAR}`; return z * cl((c.measureText(a).actualBoundingBoxDescent + c.measureText(b).actualBoundingBoxAscent) / 100 - .08, 1.32, 1.46); };
/** المنطوق بخطّ واضح: سطر أو سطران (أو lines)، وأول سطر على y. */
export const speak = (s: Shot, t: string, x: number, y: number, max: number, z: number, c: string, a: Side, lines = 2) => { if (!t) return ''; const L = t.split('\n'), f = L.length > 1 ? {rows: L, z: withFont(CLEAR, () => Math.min(z, ...L.map((r) => max / width(r, 100) * 100)))} : clear(t, max, z, lines); let v = y; return f.rows.map((r, i) => plain(s, x, v += i ? drop(f.rows[i - 1], r, f.z) : 0, r, f.z, c, a)).join(''); };
/** دخول السطر i من نصّ المشهد: أول مشهد حاضر من أول إطار. from ثانية بدئه. */
export const arrive = (s: Shot, from: number, step = .08, dur = .42) => (i: number) => s.kind === 'film' && s.i ? e(s.t, from + i * step, dur) : 1;
/** قطعة تقف: وسطها x وقاعدتها على y بارتفاع h. العبوات الحقيقية ورسمات الخطوات كلها كذلك. */
export type Item = {key: string; ratio: number; draw: (x: number, y: number, h: number) => string};
/** قطع واقفة على خطّ واحد y بارتفاع واحد: أكبر ما يدخل في wide × tall، وبينها gap. بلا ظلّ: الأرض خطّ حادّ والقطعة عليه. */
export const stand = (all: Item[], x: number, y: number, wide: number, tall: number, gap = 0) => { const sum = all.reduce((a, q) => a + q.ratio, 0), h = Math.min(tall, (wide - gap * (all.length - 1)) / sum), w = sum * h + gap * (all.length - 1); let r = x + w / 2;
  return {h, w, svg: all.map((q) => { const v = q.ratio * h, m = r - v / 2; r -= v + gap; return q.draw(n1(m), y, n1(h)); }).join('')}; };
/** نصف ما يُرى من مشهد فيلم مفتوح (بوحدة الرسم): صندوقه ٤٨٠، وما ينتظر دوره بعد ٥٧٠ لا يظهر. وما بينهما يذوب في لون الأرض c، فمن يدخل من الجانب لا ينقصّ بخطّ. */
export const SEEN = 570;
export const sides = (m: number, k: number, top: number, foot: number, c: string) => [0, 1].map((d) => { const id = uid('side'), w = (SEEN - 480) * k; return `<linearGradient id="${id}" x1="${d}" x2="${1 - d}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>` + R(n1(d ? m + 480 * k : m - SEEN * k), top, n1(w), foot - top, 0, `url(#${id})`); }).join('');
/** يعكس المكان للإنجليزي. */
export const flip = (s: Shot) => (x: number) => s.en ? W - x : x;

/* ── خطوات الشرح ── */
export type Step = NonNullable<Shot['steps']>[number];
/** حدود حبر رسمة من وسومها، بقارئ الشاسيه نفسه. رسمة بلا شكل لا حدود لها، وقياس معطوب يوقف التصيير بدل أن تطير الرسمة. */
export const box = (svg: string) => { if (!/<(path|rect|circle|ellipse|image)\b/.test(svg)) return null; const b = bounds(svg); if (![b.l, b.t, b.r, b.b].every(Number.isFinite)) throw new Error('حدود الرسمة لا تُقاس: ' + svg.slice(0, 120)); return b; };
/** رسمة الخطوة إن سمّتها المواصفة، وإلا فراغ. ومفتاح عبوتها إن كانت عبوة. */
export const icon = (q: Step) => { try { const z = q.pic(0, 0, 1); return /<(path|rect|circle|ellipse|image)/.test(z) ? z : ''; } catch { return ''; } };
export const keyOf = (svg: string) => /data-pack="([^"]+)"/.exec(svg)?.[1] || '';
/** لكل خطوة رسمة، وليست كلها عبوات: لا تسقط الرسمات وإن وقفت بجنبها عبوة. */
export const pictured = (st: Step[]) => { const z = st.map(icon); return z.every(Boolean) && z.some((q) => !keyOf(q)); };
/** رسمة خطوة في وسط صندوق w × h، بأكبر ما يسعه حبرها. */
export const fitPic = (q: Step, x: number, y: number, w: number, h: number, most = 1.4) => { const b = box(icon(q)); if (!b) return ''; const k = Math.min(most, w / (b.r - b.l), h / (b.b - b.t)); return q.pic(n1(x - (b.l + b.r) / 2 * k), n1(y - (b.t + b.b) / 2 * k), +k.toFixed(3)); };
/** مشهدان رُسما لعتبة الشبّاك المتقاعد وينتهيان عندها: تُشال العتبة ويمتدّ جدارهما إلى الأرض. */
export const sill = (art: string) => art.replace(/<path d="M200 1250 H880 V1281 H200Z"[^>]*\/>/, '').replace('H1600V1256H-500Z', 'H1600V1310H-500Z');
/** التنبيه بحجم z، ولا ينزل عن least: يزيد سطراً بدل أن يصغر، وسطوره متقاربة ولا تقف على كلمة تطلب ما بعدها. */
export const wrap = (t: string, max: number, z = 42, least = 38, most = 5, w = 700) => withFont(CLEAR, () => { const ws = t.trim().split(/\s+/), n = ws.length, wide = (a: number, b: number) => width(ws.slice(a, b).join(' '), 100, w) * (b < n && HANG.test(ws[b - 1]) ? 1.15 : 1);
  for (let k = 1; k <= Math.min(most, n); k++) { let best: {v: number; at: number[]}[] = ws.map((_, i) => ({v: wide(0, i + 1), at: [i + 1]})); for (let q = 1; q < k; q++) best = ws.map((_, i) => { let o = {v: 1e9, at: [i + 1]}; for (let j = q - 1; j < i; j++) { const v = Math.max(best[j].v, wide(j + 1, i + 1)); if (v < o.v) o = {v, at: [...best[j].at, i + 1]}; } return o; });
    const o = best[n - 1], rows = o.at.map((b, i) => ws.slice(i ? o.at[i - 1] : 0, b).join(' ')), size = Math.min(z, max / Math.max(...rows.map((r) => width(r, 100, w))) * 100); if (size >= least) return {z: size, rows, lead: size * 1.34, H: size * 1.34 * (rows.length - 1)}; }
  throw new Error('التنبيه أطول مما يتّسع له مكانه بحجم يُقرأ، اختصره: ' + t); });
/** مشهد مفتوح: لا خلفية له تمتدّ من طرف إلى طرف. وفي الفيلم يُعدّ مفتوحاً أيضاً من جداره بلون الأرض نفسه، فهو لا يُرى. */
export const airy = (s: Shot) => { const a = s.kind === 'film' ? s.art.replace(/<rect\b[^>]*>/g, (r) => r.includes(`fill="${s.bg}"`) ? '' : r) : s.art; return bleed(a) === a; };
/** أعلى حبر في الرسمة: في الصور قد يطلع رأس فوق حدّ المشهد المعلن فيُحسب. والفيلم على حدّه المعلن، فلا يكبر ويصغر مع الحركة. */
export const roof = (s: Shot) => { const a = s.span[0], o = s.kind === 'film' ? null : box(s.art); return o ? Math.max(a - 140, Math.min(a, o.t - 8)) : a; };
/** رسمة الخطوة كقطعة واقفة، أو لا شيء إن لم تسمّها المواصفة. */
const item = (q: Step): Item | null => { try { const z = q.pic(0, 0, 1), o = box(z), t = o ? o.b - o.t : 0; return o ? {key: /data-pack="([^"]+)"/.exec(z)?.[1] || '', ratio: (o.r - o.l) / t, draw: (x, y, h) => q.pic(x - (o.l + o.r) / 2 * h / t, y - o.b * h / t, h / t)} : null; } catch { return null; } };
/** رسمة لا غامق فيها: بيضاء أو فاتحة كلها. */
const faint = (svg: string) => ![...svg.matchAll(/(?:fill|stroke)="(#[\da-f]{6})"/gi)].some((m) => lum(m[1]) < .3);
/** كيف ينقسم الشرح: each حين يكون لكل خطوة قطعتها فتقف فوق كلامها. وإلا فالعبوات hero، والخطوات قائمة بأرقامها أو برسماتها. pale جدار أبيض تضيع عليه الرسمة التي لا غامق فيها، فتحلّ الأرقام محلّ الرسمات. */
export const plan = (s: Shot, pale = false): {each: Item[] | null; hero: Item[]; art: (Item | null)[]} => { let art = s.steps!.map(item); if (pale && art.some((q) => q && !q.key && faint(q.draw(0, 0, 100)))) art = art.map((q) => q?.key ? q : null); const hero = (s.packs || []).filter((q) => !art.some((a) => a?.key === q.key)), own = art.every(Boolean) && !hero.length, pair = hero.length > 1 && hero.length === art.length && !art.some(Boolean); return {each: own ? art as Item[] : pair ? hero : null, hero: pair ? [] : hero, art: pair ? hero : art}; };
/** كلام الخطوات بمقاس واحد لكلها داخل max: الاسم بسطر واحد (وسطران إن نزل عن ٤٠)، وشرحه بسطر واحد ما دام ٣٥ فأكثر. wide أعرض سطر، وH ارتفاع أطول كتلة، وdraw ترسم الخطوة i من أعلى حبرها، ومعها رقمها إن أُعطي لونه hi. */
export const copy = (s: Shot, max: number, z1: number, z2: number) => {
  const st = s.steps!, fitAll = (t: string[], z: number, w: number, least: number) => { const one = withFont(CLEAR, () => Math.min(z, ...t.map((r) => max / width(r || '.', 100, w) * 100))), F = t.map((r) => one >= Math.min(least, z) ? {z: one, rows: [r]} : clear(r, max, Math.min(z, 46), 2, w)); return {z: Math.min(...F.map((f) => f.z)), rows: F.map((f) => f.rows)}; };
  const A = fitAll(st.map((q) => q.h), z1, 700, 40), B = fitAll(st.map((q) => q.s), z2, 500, 35), a = A.z * .78, first = A.z * .46 + B.z * .84, more = (i: number) => A.z * 1.24 * (A.rows[i].length - 1), tall = (i: number) => a + more(i) + first + B.z * 1.3 * (B.rows[i].length - 1) + B.z * .28;
  return {two: a + first, least: Math.min(A.z, B.z), tall, H: Math.max(...st.map((_, i) => tall(i))), wide: withFont(CLEAR, () => Math.max(...st.flatMap((_, i) => [...A.rows[i].map((r) => width(r, A.z)), ...B.rows[i].map((r) => width(r, B.z, 500))]))),
    draw: (i: number, x: number, top: number, side: Side, c: string, hi = '') => (hi && A.rows[i].length < 2 ? named(s, i, x, top + a, A.z, c, hi) : A.rows[i].map((r, j) => plain(s, x, top + a + j * A.z * 1.24, r, A.z, c, side)).join('')) + B.rows[i].map((r, j) => plain(s, x, top + a + more(i) + first + j * B.z * 1.3, r, B.z, c, side, 500)).join('')}; };
/** قائمة خطوات: رقم بارتفاع سطرين عند الحافة x، ثم رسمة الخطوة إن وُجدت، ثم اسمها وشرحها، وبين كل خطوتين الفراغ نفسه مهما طال كلامها. shy يصغّر الكلام. ترجع عرضها الفعلي لتُوسَّط به، وok: لا كلام يتلامس ولا يصغر عمّا يُقرأ. */
export const list = (s: Shot, art: (Item | null)[], top: number, bottom: number, max: number, c: string, hi: string, shy = 1) => { const n = art.length, st = s.steps!, h = Math.min(196, (bottom - top) / n), z = Math.min(54, h * .38) * shy, side = Math.min(128, h - 24) * shy, pic = art.some(Boolean), num = z * (pic ? 1.5 : 2.1), nw = Math.max(...st.map((q) => long(q.n))) * num / 100, col = pic ? nw + 20 + side : nw, C = copy(s, max - col - 32, z, Math.max(35, z * .8)), H = st.map((_, i) => Math.max(pic ? side : 0, C.tall(i))), all = H.reduce((a, b) => a + b, 0), gap = h - all / n, sg = s.en ? 1 : -1, y0 = (top + bottom - all - gap * (n - 1)) / 2, mid = H.map((v, i) => y0 + H.slice(0, i).reduce((a, b) => a + b + gap, 0) + v / 2);
  return {wide: col + 32 + C.wide, ok: gap >= 18 && C.least >= 34.5, draw: (x: number) => art.map((q, i) => { const m = mid[i], t = m - C.tall(i) / 2; return (q ? stand([q], x + sg * (nw + 20 + side / 2), m + side / 2, side, side).svg : '') + kline(s, x, pic ? m + num * .39 : t + (C.two + num * .78) / 2, st[i].n, num, hi) + C.draw(i, x + sg * (col + 32), t, 'start', c); }).join('')}; };
/** رقم الخطوة واسمها في سطر واحد وسطه x: للرفوف التي لا تتّسع لرقم فوق كل اسم. */
export const named = (s: Shot, i: number, x: number, y: number, z: number, c: string, hi: string) => { const q = s.steps![i], a = long(q.n) * z * .0125, b = withFont(CLEAR, () => width(q.h, z)), g = z * .36, sg = s.en ? 1 : -1, r = x - sg * (a + g + b) / 2; return kline(s, r, y, q.n, z * 1.25, hi) + plain(s, r + sg * (a + g), y, q.h, z, c); };
/** آخر الشرح من تحت لفوق: التنبيه اللازم ثم الخلاصة، كل واحد بسطره. bottom آخر حبرهما، وترجع أول ما يشغلانه. */
export const closing = (s: Shot, x: number, bottom: number, max: number, c: string, hi: string, a: Side) => { let y = bottom, svg = '';
  if (s.note) { const f = wrap(s.note, max, 44, 38), h = f.lead; y -= f.z * .28 + h * (f.rows.length - 1); svg += `<g data-note="1">${f.rows.map((r, i) => plain(s, x, y + i * h, r, f.z, c, a)).join('')}</g>`; y -= f.z * .8 + 28; }
  if (s.total) { const [p, v] = s.total, one = withFont(CLEAR, () => [width(p, 100), width(v, 100, 500)]), z = Math.min(48, max / (one[0] + (v ? one[1] + 34 : 0)) * 100), w = (one[0] + (v ? one[1] + 34 : 0)) * z / 100, sg = s.en ? 1 : -1, r = a === 'middle' ? x - sg * w / 2 : x; y -= z * .28; svg += plain(s, r, y, p, z, hi) + (v ? plain(s, r + sg * (one[0] + 34) * z / 100, y, v, z, c, 'start', 500) : ''); y -= z * .8 + 28; }
  return {y, svg}; };
