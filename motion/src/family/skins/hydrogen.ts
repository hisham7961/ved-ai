/* هيئة هايدروجين: مختبر هادئ في الليل، والعدسة التي ننظر منها هي علامة + الشعار نفسها، بميلها، وبحجم الشاشة.
   الرسمة في ذراعها الأفقية، والعنوان والمنطوق والتوقيع في عمودها على حافة مائلة واحدة: ميل ساق الـH هو طريق
   العين العربية من أعلى اليمين إلى أسفل اليسار. وخارج العدسة سائل يعلو مع كل مشهد على تدريج كؤوس المختبر:
   «القيمة في الإضافة». كل مشهد يفتح من علامة + الشعار، وفي الختام تنطوي العدسة كلها إليها. */
import {type Skin, type Shot, type Tone, W, R, T, TL, TR, place, clip, mark, mix, noise, grade} from '../skin';
import {cl, e, lerp, sin, width, lead, edge as profile, D, P, C, shade, type Pal} from '../kit';
type Step = NonNullable<Shot['steps']>[0];
type Pack = NonNullable<Shot['packs']>[0];
const M = .197, WH = '#FFFFFF', BK = '#000000', f1 = (n: number) => n.toFixed(1), ease = (k: number) => { k = cl(k); return k * k * k * (k * (6 * k - 15) + 10); };
/** مضلّع بزوايا مستديرة. */
const bend = (q: number[][], r: number) => q.map((c, i) => { const go = (z: number[]) => { const L = Math.hypot(z[0] - c[0], z[1] - c[1]) || 1, k = Math.min(r, L / 2) / L; return f1(c[0] + (z[0] - c[0]) * k) + ' ' + f1(c[1] + (z[1] - c[1]) * k); }; return `${i ? 'L' : 'M'}${go(q[(i + q.length - 1) % q.length])}Q${f1(c[0])} ${f1(c[1])} ${go(q[(i + 1) % q.length])}`; }).join('') + 'Z';
/** علامة + مائلة: v نصف عرض العمود، h نصف ارتفاع الرفّ، X وY مدى الذراعين، r استدارة الزوايا، d إزاحة إلى الداخل. */
type Plus = {x: number; y: number; v: number; h: number; X: number; Y: number; r: number};
const plus = ({x, y, v, h, X, Y, r}: Plus, d = 0) => { v -= d; h -= d; X -= d; Y -= d; return bend([[-v, -Y], [v, -Y], [v, -h], [X, -h], [X, h], [v, h], [v, Y], [-v, Y], [-v, h], [-X, h], [-X, -h], [-v, -h]].map(([a, b]) => [x + a - b * M, y + b]), r); };
/** علامة + داخل الشعار كما هي في ملفه الرسمي، والشعار مركزه x وy وعرضه w وارتفاعه H. */
const core = (x: number, y: number, w: number, H: number): Plus => ({x: x + w * .2192, y: y - H * .0184, v: H * .0824, h: H * .0824, X: H * .2151, Y: H * .2238, r: 0});
const mid = (a: Plus, b: Plus, k: number): Plus => { const g = (p: number, q: number) => p * Math.pow(q / p, k); return {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), v: g(a.v, b.v), h: g(a.h, b.h), X: g(a.X, b.X), Y: g(a.Y, b.Y), r: lerp(a.r, b.r, k)}; };
/* ── الألوان ── كلها مزج بين ألوان المشروع نفسها. الرسمة على سلّم ليلكي هادئ يضيء فيه بنفسجي العلامة، والناس بلون بشرتهم، والذهبي لعنصر واحد. */
const look = (s: Shot) => { const p = s.p, night = mix(p.vivid, BK, .4), haze = mix(p.light, p.soft, .42), deep = s.tone === 'deep'; return s.tone === 'light' ? {out: haze, low: p.soft, edge: p.deep, say: mix(p.vivid, p.deep, .12), url: p.deep, on: false, end: haze}
  : {out: deep ? mix(p.vivid, p.deep, .6) : night, low: deep ? p.deep : mix(p.vivid, p.deep, .46), edge: p.soft, say: mix(p.soft, WH, .7), url: p.soft, on: true, end: night}; };
/** البشرة وظلالها تبقى دافئة، وعليها ثلث من ليلكي الليل حتى لا تصرخ: وجوه حيّة لا رمادية. */
const SKIN = ['#F2C79A', '#E3B388', '#D9A56F', '#D79C6C'], GOLD = '#F2B233';
/** الذهبي لعنصر واحد في المشهد: ما يلفّه كاتب المشهد بـ<g data-gold="1">، وإلا فغطاء أول مرطبان، أي المنتج نفسه. وما سواه rest: ينزل على السلّم.
    لا يُختار آلياً غيرُ هذين: «أول ذهبي» أو «أكبره» يقفز من شيء إلى شيء وسط المشهد كلما دخل عنصر جديد. */
const gilt = (art: string, rest = '#F2B232') => { const lid = /<rect x="-72" y="-22" width="144" height="42" rx="10" fill="#F2B233"/.exec(art); let a = art.search(/<\w+ [^>]*data-gold/), z = a;
  if (a < 0) { a = lid ? lid.index : -1; z = lid ? a + lid[0].length : -1; } else { let d = 0; for (const m of art.slice(a).matchAll(/<(\/?)\w+[^>]*?(\/?)>/g)) { d += m[1] ? -1 : m[2] ? 0 : 1; if (d <= 0) { z = a + m.index + m[0].length; break; } } }
  return art.replace(/#F2B233/gi, (_, i) => i >= a && i < z ? GOLD : rest); };
/** العدسة وحدها إطار الرسمة: اللوح الخلفي الشفّاف بعرض الرسمة يُحذف ومعه ما عُلّق بزاويتيه، والرفّ وخطّ الأرض يكملان إلى ما وراء حافتي الشاشة. */
const wide = (art: string) => { const pin: number[][] = [];
  const o = art.replace(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fill="([^"]*)" ([^>]*)\/>/g, (m, x, y, w, h, r, f, q) => { if (+x > 60 || +x + +w < 1020) return m;
    if (+h > 260 && +r > 0 && /opacity="\.[1-5]/.test(q)) { pin.push([+x, +y], [+x + +w, +y]); return ''; } return +h > 40 ? m : `<rect x="-800" y="${y}" width="2680" height="${h}" rx="0" fill="${f}" ${q}/>`; });
  return pin.length ? o.replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)[^>]*>(?:(?!<\/?g\b).)*<\/g>/g, (m, x, y) => pin.some(([a, b]) => Math.abs(a - x) < 16 && Math.abs(b - y) < 16) ? '' : m) : o; };
const tint = (s: Shot, art: string, rest?: string) => { const p = s.p, lit = s.tone === 'light', warm = SKIN.map((c) => mix(c, p.soft, .35).toUpperCase());
  return grade(gilt(wide(art), rest).replace(/#(F2C79A|E3B388|D9A56F|D79C6C)/gi, (c) => warm[SKIN.indexOf(c.toUpperCase())]), [[0, lit ? mix(p.vivid, BK, .3) : mix(p.vivid, p.soft, .16)], [.14, mix(p.vivid, p.soft, lit ? .06 : .24)], [.55, mix(p.vivid, mix(p.soft, p.light, .4), .6)], [.72, mix(p.vivid, mix(p.soft, p.light, .55), .84)], [1, WH]], [s.bg, p.deep, p.pop, p.soft, GOLD, ...warm]); };
/* ── خطوط الصفحة ── cy مركز العدسة، وt آخر سطر في العنوان، وsay أول سطر منطوق، وl مركز الشعار */
const LAY = {tall: {cy: 818, v: 356, h: 336, t: 426, z: 142, say: 1212, sz: 60, l: 1470, lh: 200}, short: {cy: 636, v: 362, h: 296, t: 288, z: 126, say: 986, sz: 50, l: 1206, lh: 172}}, PAD = 44;
type Lay = typeof LAY.tall;
const lay = (s: Shot): Lay => s.H > 1500 ? LAY.tall : LAY.short, lens = (g: Lay): Plus => ({x: 540, y: g.cy, v: g.v, h: g.h, X: 1500, Y: 1700, r: 28});
/** حافة بداية الكلام عند ارتفاع y: خطّ واحد بميل الشعار، والشعار يلمسها بطرف علامته. */
const rim = (g: Lay, y: number) => 540 + g.v - PAD - (y - g.cy) * M, spot = (g: Lay, w: number) => rim(g, g.l - g.lh * .103) - w / 2;
/** سطر أو سطران: الوقفة أولى بمكان الكسر، ثم أكبر خطّ يتّسع له العمود. */
const lines = (t: string, max: number, z: number, w: number, w1 = w) => { const size = (r: string[]) => Math.min(z, ...r.map((x, i) => max / width(x, 100, r[1] && !i ? w1 : w) * 100)), L = t.split('\n'), ws = t.split(' '); let best = {rows: L, z: size(L)}, top = 0; if (L.length > 1 || best.z >= z) return best;
  for (let i = 1; i < ws.length; i++) { const r = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')], q = size(r), v = q * (/[،:.؟,?!]$/.test(r[0]) ? 1.22 : 1) - Math.abs(width(r[0], 100, w1) - width(r[1], 100, w)) / 40; if (v > top) { top = v; best = {rows: r, z: q}; } } return best; };
const put = (g: Lay, y: number, t: string, z: number, c: string, w: number) => TR(+f1(rim(g, y)), +f1(y), t, +f1(z), c, w);
/** ما هو خارج العدسة: سائل يعلو مع الفيلم، سطحه يتموّج وفقاعاته تصعد بميل الشعار، وتدريج على حافة الزجاج. */
const tank = (s: Shot, g: Lay, c: ReturnType<typeof look>) => { const top = g.cy - g.h, bot = g.cy + g.h, k = cl(s.k), y = k < .5 ? lerp(s.H + 10, bot - 40, k * 2) : lerp(top + 40, -50, k * 2 - 1);
  const wave = Array.from({length: 37}, (_, i) => `${i ? 'L' : 'M'}${i * 30} ${f1(y + 6 * sin(s.T, .2, i * .28) + 4 * sin(s.T, .33, i * .61))}`).join('');
  let o = R(0, 0, W, s.H, 0, c.out) + D(`${wave}V${s.H + 5}H0Z`, c.low) + P(wave, c.edge, 4, 'stroke-opacity=".75"'), d = '';
  for (let i = 0, a = bot + 74; a < s.H + 20; a += 30, i++) d += `M${f1(540 + g.v + 14 - (a - g.cy) * M)} ${a}h${i % 5 ? 18 : 40}`;
  for (let i = 0, a = top - 74; a > -20; a -= 30, i++) d += `M${f1(540 - g.v - 14 - (a - g.cy) * M)} ${a}h${i % 5 ? -18 : -40}`;
  o += P(d, c.edge, 3, 'stroke-opacity=".5"');
  for (let i = 0; i < 9; i++) { const up = i > 5, r = 5 + 13 * noise(i, 7), a = up ? top - r - 18 : s.H + 40, b = Math.max(up ? -40 : bot + r + 18, y + r + 14), z = a - ((s.T * (34 + 30 * noise(i, 3)) + 900 * noise(i, 1)) % (a - (up ? -40 : bot + r + 18))), side = 88 + (i % 3) * 62 + 40 * noise(i, 5), v = cl(Math.min(z - b, a - z) / 50); if (v <= 0) continue;
    const x = (up ? 540 - g.v - side : 540 + g.v + side) - (z - g.cy) * M + 5 * sin(s.T, .3, i); o += C(+f1(x), +f1(z), +f1(r), 'none', `stroke="${c.edge}" stroke-width="3" stroke-opacity="${(.6 * v).toFixed(2)}"`); }
  return o; };
/** حافة الزجاج: خطّ مضيء، وخطّ داخلي أخفّ لسماكته. */
const glass = (p: Plus, edge: string) => P(plus(p), edge, 4, 'stroke-opacity=".85"') + P(plus(p, 16), edge, 2.5, 'stroke-opacity=".3"');
/** العنوان: سطره الأول أهدأ، والثاني عريض هو الضربة. يدخل كل سطر على ميل الشعار. */
const title = (s: Shot, g: Lay) => { const f = lines(s.title, 628, g.z, 800, 500), n = f.rows.length, lead = f.z * 1.1; return f.rows.map((r, i) => { const k = s.kind === 'film' && s.i ? e(s.t, .14 + i * .1, .5) : 1, dy = (1 - k) * 60; return k <= 0 ? '' : `<g opacity="${k.toFixed(3)}" transform="translate(${f1(-dy * M)} ${f1(dy)})">${put(g, g.t - (n - 1 - i) * lead, r, f.z, s.ink, n > 1 && !i ? 500 : 800)}</g>`; }).join(''); };
type Ink = ReturnType<typeof look>;
/* ── ما تشترك فيه صورة الشرح وبطاقة السؤال ── */
const wet = (s: Shot, c: Ink) => s.tone === 'deep' ? mix(s.p.vivid, s.p.deep, .7) : c.low;
/** ركن السائل من الفيلم والبوستر يطلّ من أعلى اليسار: x حافته عند أعلى الصفحة، وinner ما بداخله، وa وb طول درجات تدريجه. */
const nook = (x: number, low: string, edge: string, inner: string, a = 18, b = 40) => { const at = (y: number) => x - y * M, box = (d: number) => bend([[-90, -90], [at(-90) + d, -90], [at(290 + d) + d, 290 + d], [-90, 290 + d]], 46 + d / 2); let m = ''; for (let i = 0, y = 216; y > -10; y -= 30, i++) m += `M${f1(at(y) - 14)} ${y}h${i % 5 ? -a : -b}`;
  return D(box(0), low) + P(m, edge, 3, 'stroke-opacity=".5"') + inner + P(box(0), edge, 4, 'stroke-opacity=".85"') + P(box(16), edge, 2.5, 'stroke-opacity=".3"'); };
/** التوقيع: الشعار في مكانه أسفل اليمين، وبجنبه السطر، والرابط على الطرف الآخر، أو تحته حين يطول السطر أو يطلب low ذلك. */
const sign = (s: Shot, c: Ink, low = false) => { const lh = 142, lw = lh * s.ratio, x = 1016 - lw - 44, say = [s.say, s.total?.join(' ')].filter(Boolean).join(' · ').replace(/\n/g, ' '), z = Math.min(48, (x - 64 - width(s.url, 42, 500) - 50) / Math.max(1, width(say, 100, 800)) * 100);
  return mark(s, 1016 - lw / 2, 1246, lw, lh, c.on) + (z > 36 && !low ? TR(+f1(x), 1262, say, +f1(z), s.ink, 800) + T(64, 1262, s.url, 42, c.url, 'start', 500) : TR(+f1(x), 1230, say, +f1(Math.min(46, (x - 64) / width(say, 100, 800) * 100)), s.ink, 800) + TR(+f1(x), 1292, s.url, 42, c.url, 500)); };
/** رسمة خطوة، والخطوة بلا رسمة لا تُوقف الصورة. */
const small = (q: Step, x: number, y: number, k = 1) => { try { return q.pic(x, y, k); } catch (e) { if (/: $/.test((e as Error).message)) return ''; throw e; } };
/** كل طريقة لتوزيع الكلمات على k أسطر. */
const cuts = (a: string[], k: number): string[][] => k < 2 ? [[a.join(' ')]] : a.slice(1).flatMap((_, i) => cuts(a.slice(i + 1), k - 1).map((r) => [a.slice(0, i + 1).join(' '), ...r]));
/** كلام بحرف z في عرض max: أقلّ عدد من الأسطر ثم أعدلها طولاً، والوقفة أولى بمكان الكسر. */
const wrap = (t: string, max: number, z: number, w: number): string[] => t.split('\n').flatMap((l) => { const ws = l.split(' ');
  for (let k = 1; k <= Math.min(5, ws.length); k++) { let best: string[] | null = null, top = 1e9; for (const r of cuts(ws, k)) { const m = Math.max(...r.map((x) => width(x, z, w))), v = m - r.slice(0, -1).filter((x) => /[،:.؟؛]$/.test(x)).length * max * .2; if (m <= max && v < top) { top = v; best = r; } } if (best) return best; }
  return [l]; });
/** علامة + صغيرة بلون واحد: بين خطوة وخطوة، وفي رأس التنبيه. */
const tiny = (x: number, y: number, k: number, f: string) => D(plus({x, y, v: k * .3, h: k * .3, X: k, Y: k, r: 0}), f);
/** عمود الأرقام، وحافة الكلام بجنبه: الخطوات والتنبيه على خطّ واحد. */
const NUM = 990, EDGE = 932;
/** التنبيه اللازم، وآخر سطوره على y: أقلّ أسطر ثم أكبر حرف، من ٤٢ ولا ينزل عن ٣٨. علامته + لأنه آخر ما يُضاف، لا إشارة خطر. */
const caution = (s: Shot, y: number, ink: string) => { if (!s.note) return {h: 0, svg: ''}; let z = 42, r = wrap(s.note, EDGE - 64, z, 500); for (let q = 41; q > 37 && r.length > 1; q--) { const a = wrap(s.note, EDGE - 64, q, 500); if (a.length < r.length) { r = a; z = q; } }
  const h = (r.length - 1) * z * 1.24 + z * .78, at = +f1(y - h + z * .3); return {h, svg: `<g data-note="1">${C(NUM, at, 25, s.p.deep)}${tiny(NUM, at, 13.5, WH)}${r.map((t, i) => TR(EDGE, +f1(y - (r.length - 1 - i) * z * 1.24), t, z, ink, 500)).join('')}</g>`}; };
/* ── الشرح ── أربع خطوات في أرباع العلامة نفسها، وكل خطوة تزيد لونها درجة. وغير الأربع على ساق مائلة، كل خطوة علامة + عليها. */
function explain(s: Shot) {
  const c = look(s), p = s.p, st = s.steps!, n = st.length, dark = s.tone !== 'light', ink = dark ? WH : p.vivid, note = caution(s, 1106, ink), top = 348, bot = note.h ? 1106 - note.h - 46 : 1146, cy = (top + bot) / 2, h = (bot - top) / 2, cut = (y: number, d = 0) => 540 + d - (y - cy) * M, low = wet(s, c);
  let o = R(0, 0, W, s.H, 0, s.bg);
  /** عنوان الخطوة وسطرها حول y: سطر واحد ما دام لا يصغر عن ٣٦، وإلا سطران. m ميل المحاذاة. */
  const words = (x: number, y: number, q: {h: string; s: string}, max: number, m: number, z1: number, z2: number, lift = 0) => { const q1 = q.s.replace(/\n/g, ' '), one = max / Math.max(1, width(q1, 100, 500)) * 100, f = one >= 36 ? {rows: [q1], z: Math.min(z2, one)} : lines(q.s, max, z2, 500), two = f.rows.length - 1, up = two * (z2 * .58 + lift), z = Math.min(z1, max / width(q.h, 100, 800) * 100);
    return {two, svg: TR(+f1(x), +f1(y - z1 * .19 - up), q.h, +f1(z), ink, 800) + f.rows.map((r, j) => { const d = z1 * .19 + z2 * (.76 + j * 1.16); return TR(+f1(x - (d + z1 * .19) * m), +f1(y + d - up), r, +f1(f.z), c.say, 500); }).join('')}; };
  /** رسمة الخطوة: الذهبي لواحدة، آخر رسمة فيها ذهبي وليست وجهاً. وما كان بلون الأرضية تحته يبتعد عنها درجة: الكحليّ بنفسجياً على الغامق، والليلكي أغمق على الفاتح. */
  const lamp = Math.max(...st.map((q, i) => { const r = small(q, 0, 0); return r.includes(GOLD) && !r.includes(SKIN[0]) ? i : -1; }));
  const pic = (q: typeof st[0], i: number, x: number, y: number, k: number) => { const swap = (r: string, a: string, b: string) => r.split(a).join(b), r = small(q, x, y, k), z = tint(s, i === lamp ? `<g data-gold="1">${r}</g>` : r, dark ? undefined : p.pop);
    return dark ? swap(z, p.vivid, p.pop) : swap(z, p.soft, mix(p.soft, p.deep, .25)); };
  if (n === 4) { const at = st.map((q, i) => { const right = !(i % 2), a = i < 2 ? top : cy + 23, b = i < 2 ? cy - 23 : bot, d = right ? 23 : -23, x = right ? 1012 : cut(b - 96, d) - 40; return {right, a, b, d, w: words(x, b - 72, q, right ? 1012 - cut(b - 60, d) - 34 : x - 72, right ? 0 : M, 58, 40, 20)}; }), two = at.some((q) => q.w.two), k = Math.min(two ? 1.15 : 1.33, note.h ? (cy - top - (two ? 209 : 166)) / 176 : 9);
    st.forEach((q, i) => { const {right, a, b, d, w} = at[i], far = right ? W + 60 : -60;
      o += D(bend([[cut(a, d), a], [far, a], [far, b], [cut(b, d), b]], 34), mix(s.bg, low, .25 + i * .25)) + pic(q, i, right ? 784 : 212, a + 17 + 78 * k, k) + TR(+f1(right ? 1012 : cut(a + 60, d) - 40), a + 92, q.n, 92, c.edge, 800) + w.svg; });
    o += D(plus({x: 540, y: cy, v: 14, h: 14, X: 1500, Y: h, r: 5}), dark ? p.pop : p.deep); }
  else { const rh = (bot - top) / n, leg = (y: number) => 930 - (y - top) * M, z1 = Math.min(62, rh * .37), z2 = Math.max(35, Math.min(42, rh * .28)); o += D(`M${f1(leg(top) - 13)} ${top}h26L${f1(leg(bot) + 13)} ${bot}h-26Z`, p.deep);
    st.forEach((q, i) => { const y = top + (i + .5) * rh, x = leg(y); o += (i ? P(`M64 ${f1(y - rh / 2)}H${f1(leg(y - rh / 2) - 44)}`, c.edge, 2.5, 'stroke-opacity=".35"') : '') + D(plus({x, y, v: 13, h: 13, X: 46, Y: 46, r: 0}), p.deep) + TL(+f1(x + 72), +f1(y + 25), q.n, 84, c.edge, 800) + words(x - 80, y, q, x - 80 - 352, M, z1, z2).svg + pic(q, i, 186, y, Math.min(1.35, rh / 184)); }); }
  // ركن السائل من الفيلم والبوستر يطلّ من أعلى اليسار ما دام العنوان يترك له مكانه
  const short = lines(s.title, 690, 118, 800, 500), corner = short.z >= 100, f = corner ? short : lines(s.title, 940, 118, 800, 500), lead = f.z * 1.1, r2 = f.rows.length - 1;
  if (corner) o += nook(262, low, c.edge, [[70, 236, 13], [118, 168, 8], [60, 96, 16], [150, 60, 6]].map(([x, y, r]) => C(x, y, r, 'none', `stroke="${c.edge}" stroke-width="3" stroke-opacity=".6"`)).join(''));
  o += f.rows.map((r, i) => TR(+f1(1016 - i * lead * M), +f1((r2 ? 286 : 250) - (r2 - i) * lead), r, +f1(f.z), s.ink, r2 && !i ? 500 : 800)).join('');
  return o + note.svg + sign(s, c);
}
/* ── «سؤال عالكاونتر» ── صورة شرح بعبوات حقيقية: سؤال الزبون عنوانها، والعبوة كما هي واقفة على الكاونتر أمام علامة + الشعار وفيها السائل، والجواب خطوات تُجمع: ١ + ٢ + ٣.
   والتنبيه اللازم آخر ما يُجمع، على وجه الكاونتر. الذهبي في السلسلة كلها جرس الكاونتر وحده، ومكانه لا يتغيّر. رسوم الخطوات الصغيرة لا تظهر هنا: البطل العبوة، والكلام قليل. */
/** جرس الكاونتر وقد رُنّ للتوّ: وسط قاعدته صفر، وعرضها ١٣٦. */
const bell = (ring: string, night: string) => { const low = mix(GOLD, night, .34); return P('M-74 -84L-92 -102M74 -84L92 -102M-88 -52L-112 -58M88 -52L112 -58', ring, 7) + R(-9, -102, 18, 22, 7, low) + R(-20, -112, 40, 18, 9, GOLD) + D('M-58 -22C-58 -62 -34 -86 0 -86S58 -62 58 -22Z', GOLD) + P('M-40 -34C-38 -54 -27 -66 -10 -71', mix(GOLD, WH, .55), 8) + R(-68, -24, 136, 24, 10, low); };
/** علامة + الشعار وعاءَ زجاج: مركزها x وy ومداها r، والسائل قرب رأسها على تدريجه. arm ذراع أطول حين تقف فيها عدّة عبوات، وv وh نصفا عرض العمود والذراع. */
const vessel = (s: Shot, c: Ink, x: number, y: number, r: number, arm = 0, v = r * .383, h = r * .383) => { const p = s.p, q: Plus = {x, y, v, h, X: arm || r, Y: r * 1.04, r: Math.min(26, r * .08)}, X = q.X * 1.1 + 40, top = y - r * .76, wave = Array.from({length: Math.ceil(X / 6) + 1}, (_, i) => `${i ? 'L' : 'M'}${f1(x - X + i * 12)} ${f1(top + 4.5 * Math.sin(i * .62 + x))}`).join('');
  const dots = arm ? [[-452, -.2, 12], [-338, .2, 17], [-186, -.24, 8], [196, .18, 14], [344, -.22, 10], [462, .12, 17]] : [[-.8, .1, .045], [-.62, -.16, .028], [.72, .17, .045], [.84, -.1, .028], [.58, -.21, .022]].map(([a, b, k]) => [a * r, b, k * r]); let d = ''; for (let i = 0, a = y - h - r * .1; a > y - r * .96; a -= r * .075, i++) d += `M${f1(x + v - 12 - (a - y) * M)} ${f1(a)}h${f1(-r * (i % 5 ? .055 : .12))}`;
  return clip(`<path d="${plus(q)}"/>`, R(+f1(x - X), +f1(y - r * 1.2), +f1(2 * X), +f1(r * 2.4), 0, mix(s.bg, p.deep, s.tone === 'light' ? .34 : .5)) + D(`${wave}V${f1(y + r * 1.2)}H${f1(x - X)}Z`, p.deep) + P(wave, p.soft, 4) + P(d, p.soft, 3, 'stroke-opacity=".6"')
    + dots.map(([a, b, k]) => C(+f1(x + a), +f1(y + b * r), +f1(k), 'none', `stroke="${p.soft}" stroke-width="3" stroke-opacity=".7"`)).join('')) + P(plus(q), c.edge, 4, 'stroke-opacity=".85"') + P(plus(q, -12), c.edge, 2.5, 'stroke-opacity=".3"'); };
/** الكاونتر من y إلى آخر الصفحة: سطحه خطّ مضيء، ووجهه يحمل ما تحته. */
const counter = (s: Shot, y: number) => { const p = s.p, dark = s.tone !== 'light', f = dark ? mix(p.vivid, BK, .36) : mix(p.light, p.soft, .42); return R(0, +f1(y), W, +f1(s.H - y), 0, f) + R(0, +f1(y), W, 18, 0, dark ? p.pop : p.soft) + R(0, +f1(y + 18), W, 7, 0, mix(f, dark ? BK : p.vivid, dark ? .3 : .1)); };
/** العبوة على السطح، وظلّها عليه وحده لا على الجدار. */
const stand = (s: Shot, q: Pack, x: number, y: number, h: number) => clip(`<rect x="-9" y="${f1(y)}" width="1098" height="60"/>`, shade(x, y + 8, h * q.ratio + 110, s.p.vivid, s.tone === 'light' ? .42 : .8)) + q.draw(x, y + 7, h);
/** السؤال بجنب ركن السلسلة: وقفة الكاتب لا تُلغى، وسطره الأول خفيف كله ولو انكسر، والسؤال الطويل تُزاد له وقفة أو اثنتان إن كبّرته زيادة تُرى، حتى ثلاثة أسطر. end أول ما يجوز أن يُرسم تحته. */
const question = (s: Shot) => { const L = s.title.split('\n').map((t) => t.split(' ')), own = L.map((a) => a.join(' ')), thin = (r: string[]) => { let k = +(r.length > 1); while (L.length > 1 && k < r.length - 1 && r.slice(0, k).join(' ') !== own[0]) k++; return k; }, size = (r: string[]) => Math.min(r.length > 2 ? Math.min(84, 268 / (1.14 * r.length - .34)) : 116, ...r.map((x, i) => 656 / width(x, 100, i < thin(r) ? 500 : 800) * 100));
  const all = (i: number, left: number): string[][] => i >= L.length ? [[]] : Array.from({length: Math.max(1, Math.min(L[i].length, left - L.length + 1 + i))}, (_, k) => cuts(L[i], k + 1)).flat().flatMap((a) => all(i + 1, left - a.length).map((b) => [...a, ...b])), step = size(own) < 76 ? 1.04 : 1.12;
  const worth = (r: string[]) => { const ws = r.map((x) => width(x, 100, 800)), even = Math.min(...ws) / Math.max(...ws); return size(r) * (r.length > 2 ? .93 : 1) * (even < .4 ? .87 : .95 + .05 * even) / step ** (r.length - L.length); }, r = all(0, 3).reduce((a, b) => worth(b) > worth(a) + .01 ? b : a, own);
  const z = size(r), n = r.length - 1, y = [230, 280 - (116 - z) * .45, 292][n] ?? 292, gap = n === 1 ? lead(r[0], r[1], z, 'right', {base: 1.1, most: 1.28, w: 800}) : z * 1.14; return {z, end: Math.max(342, y + z * .36 + 40), svg: r.map((t, i) => TR(+f1(1016 - i * gap * M), +f1(y - (n - i) * gap), t, +f1(z), s.ink, i < thin(r) ? 500 : 800)).join('')}; };
/** كتلة خطوة: عنوانها ثم سطرها، وارتفاعها، وكم زادت كلمة عن العرض. hit جواب بنعم أو لا: له لوحة، فله هواء فوقه وتحته، وfoot قاعها تحت أعمق نقطة في حروفه. */
type Block = {a: string[]; b: string[]; ys: number[]; h: number; over: number; z1: number; z2: number; w: number; hit: boolean; foot: number};
const block = (q: Step, w: number, z1: number, z2: number, hit = false): Block => { const a = wrap(q.h, w - (hit ? 24 : 0), z1, 800), b = q.s ? wrap(q.s, w, z2, 500) : [], ys: number[] = [], foot = hit ? Math.max(z1 * .36, z1 * .15 + Math.max(0, ...profile(a[a.length - 1], z1, 'right', true, 800).filter((v) => v > 0))) : 0; let y = z1 * (hit ? .9 : .74); a.forEach((_, i) => ys.push(y += i ? z1 * 1.15 : 0)); y += b.length ? z2 * 1.28 + (hit ? foot - z1 * .06 : z1 * .12) : hit ? foot : z1 * .1; b.forEach((_, i) => ys.push(y += i ? z2 * 1.22 : 0));
  const all = [...a.map((r) => width(r, z1, 800) + (hit ? 24 : 0)), ...b.map((r) => width(r, z2, 500))]; return {a, b, ys, h: y + z2 * .24, over: Math.max(0, ...all) - Math.min(w, Math.max(0, ...all)), z1, z2, w: Math.max(0, ...all), hit, foot}; };
const words = (b: Block, x: number, y: number, ink: string, soft: string, mid = false) => [...b.a, ...b.b].map((r, i) => { const h = i < b.a.length, a = [+f1(x), +f1(y + b.ys[i])] as const, z = +f1(h ? b.z1 : b.z2), w = h ? 800 : 500, f = h ? ink : soft; return mid ? T(...a, r, z, f, 'middle', w) : TR(...a, r, z, f, w); }).join('');
/** أكبر حرف تتّسع له الخطوات: العنوان والسطر يكبران كلٌّ وحده، وسطر زائد أغلى من حرف أصغر، والثالث لا يُقبل ما دام سطران يكفيان. lay ترصّ الكتل وتقول كم زادت عن مكانها. */
const pick = <K extends {bs: Block[]; over: number}>([a0, a1]: number[], [b0, b1]: number[], fold: number, soft: number, lay: (z1: number, z2: number) => K): K => { let top = -1e9, out!: K; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const z1 = lerp(a0, a1, i / 8), k = lay(z1, Math.min(z1 * .76, lerp(b0, b1, j / 5)));
  const v = i / 8 * .7 + j / 5 * .3 - k.bs.reduce((q, b) => q + (b.a.length - 1) * (b.hit ? 1.4 : fold) + Math.max(0, b.b.length - 1) * soft + Math.max(0, b.a.length - 2, b.b.length - 2) * 2, 0) / Math.max(1, k.bs.length) - k.over / 30 - k.bs.reduce((q, b) => q + b.over, 0) / 12; if (v > top) { top = v; out = k; } } return out; };
/** عبوة واحدة على هامش اليسار والخطوات بجنبها. B أعلى الجسم وY سطح الكاونتر، وbig حرف السؤال. العلامة تكبر إلى حيث يتركها الكلام، وما بمحاذاة ذراعها أضيق مما فوقها وتحتها. */
const solo = (s: Shot, c: Ink, ink: string, q: Pack, B: number, Y: number, big: number) => { const st = s.steps || [], n = st.length, room = Y - 24 - B, h = Math.min(620, Y - 386, (q.ratio > .8 ? 380 : 304) / q.ratio), w = h * q.ratio, x = Math.max(64 + w / 2, 160), t0 = 350, many = n > 4, hot = s.tone === 'deep' ? WH : s.p.deep, r0 = q.ratio > .8 ? w / 2 + (n > 3 ? 28 : 40) : q.ratio > .45 ? n > 3 ? 222 : 244 : 262;
  const reach = (r: number, a: number, z: number) => { const y = t0 + r * 1.04, d = r * .383 + 14; return x + Math.max(w / 2 + 12, z > y - d && a < y + d ? r * 1.075 : r * .383 + (y - a) * M) + 40; }, hit = /^(لأ|إي|إيه|أيوا|أيوه|أكيد)(?![\u0621-\u064a])|^(لا|نعم|أي نعم)\s*([،.!]|$)/.test(st[0]?.h || '');
  const lay = (z1: number, z2: number) => { let ws = st.map(() => 900); for (;;) { const bs = st.map((q, i) => block(q, ws[i], z1, z2, hit && !i)), sum = bs.reduce((k, b) => k + b.h, 0), gap = Math.min(n < 4 ? 112 : 84, (room - sum) / Math.max(1, n)); let y = B + (room - sum - gap * (n - 1)) / 2;
    const tops = bs.map((b) => { const a = y; y += b.h + gap; return a; }), next = bs.map((b, i) => Math.min(ws[i], EDGE - reach(r0, tops[i], tops[i] + b.h))); if (next.every((v, i) => v > ws[i] - 1)) return {bs, tops, over: Math.max(0, sum + (many ? 22 : 26) * (n - 1) - room)}; ws = next; } };
  const {bs, tops} = pick([50, Math.min(n < 3 ? 74 : many ? 54 : 64, Math.max(52, big * .74))], [38, n < 3 ? 50 : 46], n < 3 ? .3 : 1.4, n < 3 ? .35 : .55, lay); let r = Math.min(340, (Y + 30 - t0) / 2.08); while (r > r0 && !bs.every((b, i) => EDGE - b.w >= reach(r, tops[i], tops[i] + b.h) - 1)) r -= 4;
  const mids = bs.map((b, i) => tops[i] + b.h / 2);
  return vessel(s, c, x, t0 + r * 1.04, r) + counter(s, Y) + stand(s, q, x, Y, h) + bs.map((b, i) => { const y = tops[i], yes = hit && !i; let o = ''; if (yes) { const l = EDGE - Math.max(...b.a.map((t) => width(t, b.z1, 800))) - 24, z = y + b.ys[b.a.length - 1] + b.foot, g = (z - y) * M / 2; o = D(bend([[l + g, y], [EDGE + 18 + g, y], [EDGE + 18 - g, z], [l - g, z]], 12), hot); }
    return o + words(b, EDGE, y, yes ? mix(s.p.deep, WH, +(hot !== WH)) : ink, c.say) + (n > 1 ? T(NUM, +f1(mids[i] + (many ? 23 : 29)), st[i].n, many ? 66 : 82, c.edge, 'middle', 800) : '') + (i && mids[i] - mids[i - 1] > (many ? 140 : 118) ? tiny(NUM, (mids[i] + mids[i - 1]) / 2, 15, s.tone === 'light' ? s.p.deep : s.p.pop) : ''); }).join(''); };
/** عدّة عبوات، الأولى يميناً، ولكل واحدة عمود كلامها تحتها على وجه الكاونتر. عبوتان لكل منهما علامتها، وثلاث في علامة واحدة ذراعها بعرض البطاقة. وما زاد من الخطوات على القسمة كلامٌ للجميع: سطر تحتهم بعرض البطاقة.
    الأرقام حين يسأل العنوان عن ترتيب، أو layout اسمه order: على العبوة خطوتها، أو في أول كل عنوان إن كانت خطواتها أكثر؛ وchoose يمنعها. */
const group = (s: Shot, c: Ink, ink: string, packs: Pack[], B: number, foot: number) => { let st = s.steps || []; const m = packs.length, n = st.length, many = m > 2, gx = many ? 34 : 44, cw = (952 - (m - 1) * gx) / m, per = Math.floor(n / m), GAP = 52, on = s.tone === 'light' ? s.p.deep : s.p.pop, order = s.name === 'order' || s.name !== 'choose' && /(^|\s)(ال)?[أا]وّ?ل(?![\u0621-\u064a])|ترتيب|خطو/.test(s.title);
  // لمن الخطوة: لمن سمّته رسمتها art:"pack:…" ثم ما بعدها، وإلا فبالتساوي وبالترتيب. و-1 للجميع
  const key = st.map((q) => { const z = small(q, 0, 0); return packs.findIndex((a) => z.includes(`data-pack="${a.key}"`)); }), told = key.some((k) => k >= 0); let last = 0;
  const of = st.map((_, j) => !told ? j < per * m ? Math.floor(j / per) : -1 : key[j] >= 0 ? (last = key[j]) : n % m && key.slice(j).every((k) => k < 0) ? -1 : last), col = packs.map((_, i) => of.flatMap((k, j) => k === i ? [j] : [])), all = of.flatMap((k, j) => k < 0 ? [j] : []), deep = Math.max(0, ...col.map((a) => a.length)), tab = order && deep < 2 ? 62 : 0; if (order && deep > 1) st = st.map((q) => ({...q, h: `${q.n}. ${q.h}`}));
  // كلام الجميع: عنوانه وسطره على سطر واحد ما داما يتّسعان، وإلا تحت بعضهما
  const one = (q: Step, z1: number, z2: number) => width(q.h, z1, 800) + 22 + width(q.s, z2, 500) <= 940;
  const lay = (z1: number, z2: number) => { const bs = st.map((q, j) => block(q, of[j] < 0 ? 940 : cw + (many ? 4 : 10), z1, z2)), hs = [...Array.from({length: deep}, (_, j) => Math.max(0, ...col.map((a) => j < a.length ? bs[a[j]].h : 0))), ...all.map((j) => one(st[j], z1, z2) ? z1 * 1.04 : bs[j].h)], sum = hs.reduce((k, h) => k + h + GAP, -GAP); return {bs, hs, sum, over: Math.max(0, sum + (many ? 830 : 770) + 40 + tab - foot)}; };
  const {bs, hs, sum} = pick([50, many ? 54 : 62], [38, many ? 40 : 44], 1.4, .9, lay), y1 = foot - Math.max(0, sum), Y = Math.min(916, y1 - 40 - tab), at = packs.map((q, i) => ({q, x: 1016 - cw / 2 - i * (cw + gx), h: Math.min(560, Y + 6 - B, cw * .86 / q.ratio)})), r = Math.min(many ? 999 : ((cw + gx) / 2 - 20) / 1.075, (Y - B - 20) / 2.08), cy = Y - 8 - r * 1.04, core = at[(m - 1) >> 1];
  let o = many ? vessel(s, c, 540, cy, r, 1500, Math.max(170, core.h * core.q.ratio / 2 + 74), Math.min(132, r * .5)) : at.map((a) => vessel(s, c, a.x, cy, r)).join(''); o += counter(s, Y);
  at.forEach(({q, x, h}, i) => { o += stand(s, q, x, Y, h) + (tab && col[i].length ? D(bend([[x - 33, Y + 18], [x + 47, Y + 18], [x + 33, Y + 86], [x - 47, Y + 86]], 8), s.p.deep) + T(+f1(x), +f1(Y + 74), st[col[i][0]].n, 60, WH, 'middle', 800) : ''); let y = y1; col[i].forEach((k, j) => { o += (j ? tiny(x, y - GAP / 2, 14, on) : '') + words(bs[k], x, y, ink, c.say, true); y += hs[j] + GAP; }); });
  let y = y1 + hs.slice(0, deep).reduce((k, h) => k + h + GAP, 0); all.forEach((j, i) => { const b = bs[j], z = [b.z1, b.z2], w1 = width(st[j].h, z[0], 800), w2 = width(st[j].s, z[1], 500), x = 540 + (w1 + 22 + w2) / 2; if (deep || i) o += P(`M64 ${f1(y - GAP / 2)}H502M578 ${f1(y - GAP / 2)}H1016`, c.edge, 2.5, 'stroke-opacity=".35"') + tiny(540, y - GAP / 2, 14, on);
    o += one(st[j], z[0], z[1]) ? TR(+f1(x), +f1(y + z[0] * .74), st[j].h, +f1(z[0]), ink, 800) + TR(+f1(x - w1 - 22), +f1(y + z[0] * .74), st[j].s, +f1(z[1]), c.say, 500) : words(b, 540, y, ink, c.say, true); y += hs[deep + i] + GAP; });
  return o; };
/** الدرجات الثلاث تُميَّز في صفّ الصفحة: فاتح ليلكي، وvivid جدار الليل، وdeep جدار بنفسجي فوق الكاونتر الليلي نفسه. */
function ask(s: Shot) { const c = look(s), p = s.p; if (s.tone === 'deep') s = {...s, bg: mix(p.vivid, p.deep, .5)}; const ink = s.tone === 'light' ? p.vivid : WH, note = caution(s, 1106, ink), t = question(s), foot = 1106 - note.h, packs = [...s.packs!], asks = /[؟?]/.test(s.title);
  // عبوة سمّتها خطوة ولم تُذكر في packs تقف مع البقية
  for (const q of s.steps || []) { const [, key, w, h] = /data-pack="([^"]+)"[^]*? width="([\d.]+)" height="([\d.]+)"/.exec(small(q, 0, 0)) || []; if (key && !packs.some((a) => a.key === key)) packs.push({key, ratio: +w / +h, draw: (x, y, h) => q.pic(x, y - h / 2, h / 184)}); }
  return R(0, 0, W, s.H, 0, s.bg) + (packs.length > 1 ? group(s, c, ink, packs, t.end, note.h ? foot - 38 : 1120) : solo(s, c, ink, packs[0], t.end, note.h ? foot - 50 : 1130, t.z))
    + nook(326, wet(s, c), c.edge, asks ? `<g transform="translate(150 158) scale(.92)">${bell(c.edge, p.vivid)}</g>` + T(148, 212, 'سؤال', 44, ink, 'middle', 500) + T(140, 258, 'عالكاونتر', 44, ink, 'middle', 800) : `<g transform="translate(134 204) scale(.98)">${bell(c.edge, p.vivid)}</g>`, 14, 30) + t.svg + note.svg + sign(s, c, true); }
function compose(s: Shot) {
  if (s.kind === 'explainer') return s.packs?.length ? ask(s) : s.steps ? explain(s) : R(0, 0, W, s.H, 0, s.bg) + s.art;
  const g = lay(s), c = look(s), L0 = lens(g), lh = g.lh, lw = lh * s.ratio, x0 = spot(g, lw), H1 = Math.min(500, (s.wide || 999) / s.ratio), w1 = H1 * s.ratio, u = ease(s.off / .84);
  let o = tank(s, g, c), body = s.off >= .36 ? '' : title(s, g) + place({...s, art: tint(s, s.art)}, 40, g.cy - g.h + 24, 1000, 2 * g.h - 48, {max: 1, bleed: true});
  if (s.say && s.off < .36) { const v = lines(s.sub ? `${s.say}\n${s.sub}` : s.say, 624, g.sz, 500), y = g.say + (v.rows.length === 1 ? 28 : 0); body += `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${v.rows.map((r, i) => put(g, y + i * v.z * 1.2, r, v.z, c.say, 500)).join('')}</g>`; }
  const sx = x0 - lw / 2 - 36, sy = g.l + lh / 2 - 3, sign = TR(+f1(sx), sy, s.url, g.sz > 55 ? 48 : 44, c.url, 500) + (s.cta && s.kind !== 'film' ? TR(+f1(sx + 62 * M), sy - 62, s.cta, 46, s.ink, 800) : '');
  if (!s.off) return o + D(plus(L0), s.bg) + glass(L0, c.edge) + body + sign + mark(s, x0, g.l, lw, lh, c.on);
  // الختام: العدسة تنطوي حتى تصير علامة + الشعار، وحوافها تبقى خطوط بنائه، والشعار نفسه يكبر من مكانه إليها
  const w = lerp(lw, w1, u), h = lerp(lh, H1, u), x = lerp(x0, 540, u), y = lerp(g.l, 700, u), now = core(x, y, w, h), v = ease(s.off / .56), end = core(540, 700, w1, H1), P0 = {...mid(L0, end, u), x: lerp(L0.x, now.x, v), y: lerp(L0.y, now.y, v)}, a = e(s.off, .62, .38), z = e(s.off, .72, .28), rip = cl((s.off - .76) / .24), bw = width(s.cta, 60, 800) + 124;
  // خطوط البناء تخفت وتترك الشعار وحده: الأفقيان ينفتحان عنه بمساحة أمانه، والمائلان ينزلان إلى ما وراء الزرّ
  const yb = lerp(s.H + 10, s.cta ? 1064 : 1036, u), gap = u * (w1 / 2 + 60), rail = [-1, 1].map((q) => { const hy = f1(P0.y + q * P0.h); return `M${f1(P0.x + q * P0.v + (P0.y + 10) * M)} -10L${f1(P0.x + q * P0.v - (yb - P0.y) * M)} ${f1(yb)}M-10 ${hy}H${f1(540 - gap)}M${f1(540 + gap)} ${hy}H${W + 10}`; }).join('');
  o = (u < 1 ? o : '') + R(0, 0, W, s.H, 0, c.end, `fill-opacity="${u.toFixed(3)}"`) + P(rail, c.edge, 3.5, `stroke-opacity="${lerp(.85, .14, u).toFixed(2)}"`) + D(plus(P0), mix(s.bg, s.p.deep, cl(u * 1.6)));
  if (s.off < .36) o += `<g opacity="${(1 - s.off / .36).toFixed(3)}">${clip(`<path d="${plus(P0)}"/>`, body)}${sign}</g>`;
  if (rip > 0 && rip < 1) o += P(plus(end, -70 * rip), s.p.pop, 5, `stroke-opacity="${(1 - rip).toFixed(2)}"`);
  return o + mark(s, x, y, w, h, c.on)
    + (s.cta ? `<g opacity="${a.toFixed(2)}" transform="translate(${f1(540 - 40 * (1 - a) * M)} ${f1(1128 + 40 * (1 - a))})">${D(bend([[-bw / 2 + 13, -64], [bw / 2 + 13, -64], [bw / 2 - 13, 64], [-bw / 2 - 13, 64]], 14), s.p.deep)}${T(0, 21, s.cta, 60, WH, 'middle', 800)}</g>` : '') + T(540, 1296, s.url, 62, c.on ? WH : s.ink, 'middle', 500, `fill-opacity="${z.toFixed(2)}"`);
}
/** الانتقال: علامة + الشعار نفسها تكبر من مكانها حتى تصير الشاشة، وفي قلبها المشهد التالي. */
const wipe = (prev: string, next: string, k: number, s: Shot) => { const g = lay(s), w = g.lh * s.ratio, a = core(spot(g, w), g.l, w, g.lh), z: Plus = {x: 540, y: g.cy, v: 1300, h: 1300, X: 3400, Y: 3500, r: 120}, at = (q: number) => plus(mid(a, z, ease(q))), q = (k - .1) / .9;
  return (k > .7 ? '' : prev) + D(at(k / .9), s.p.deep) + (q > 0 ? clip(`<path d="${at(q)}"/>`, next) + P(at(q), s.p.soft, 6, `stroke-opacity="${(1 - k).toFixed(2)}"`) : ''); };
export default {font: 'Tajawal', compose, wipe, wipeDur: .6, ground: (p: Pal, tone: Tone) => tone === 'light' ? {bg: p.light, ink: p.vivid, hi: p.deep} : {bg: p.vivid, ink: WH, hi: p.pop}} as Skin;
