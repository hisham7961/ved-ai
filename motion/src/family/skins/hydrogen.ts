/* هيئة هايدروجين: مختبر هادئ في الليل، والعدسة التي ننظر منها هي علامة + الشعار نفسها، بميلها، وبحجم الشاشة.
   الرسمة في ذراعها الأفقية، والعنوان والمنطوق والتوقيع في عمودها على حافة مائلة واحدة: ميل ساق الـH هو طريق
   العين العربية من أعلى اليمين إلى أسفل اليسار. وخارج العدسة سائل يعلو مع كل مشهد على تدريج كؤوس المختبر:
   «القيمة في الإضافة». كل مشهد يفتح من علامة + الشعار، وفي الختام تنطوي العدسة كلها إليها. */
import {type Skin, type Shot, type Tone, W, R, T, TL, TR, place, clip, mark, mix, noise, grade} from '../skin';
import {cl, e, lerp, sin, width, D, P, C, type Pal} from '../kit';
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
/* ── الشرح ── أربع خطوات في أرباع العلامة نفسها، وكل خطوة تزيد لونها درجة. وغير الأربع على ساق مائلة، كل خطوة علامة + عليها. */
function explain(s: Shot) {
  const c = look(s), p = s.p, st = s.steps!, n = st.length, dark = s.tone !== 'light', ink = dark ? WH : p.vivid, top = 348, bot = 1146, cy = (top + bot) / 2, h = (bot - top) / 2, cut = (y: number, d = 0) => 540 + d - (y - cy) * M, low = s.tone === 'deep' ? mix(p.vivid, p.deep, .7) : c.low;
  let o = R(0, 0, W, s.H, 0, s.bg);
  /** عنوان الخطوة وسطرها حول y: سطر واحد ما دام لا يصغر عن ٣٦، وإلا سطران. m ميل المحاذاة. */
  const words = (x: number, y: number, q: {h: string; s: string}, max: number, m: number, z1: number, z2: number, lift = 0) => { const q1 = q.s.replace(/\n/g, ' '), one = max / Math.max(1, width(q1, 100, 500)) * 100, f = one >= 36 ? {rows: [q1], z: Math.min(z2, one)} : lines(q.s, max, z2, 500), two = f.rows.length - 1, up = two * (z2 * .58 + lift), z = Math.min(z1, max / width(q.h, 100, 800) * 100);
    return {two, svg: TR(+f1(x), +f1(y - z1 * .19 - up), q.h, +f1(z), ink, 800) + f.rows.map((r, j) => { const d = z1 * .19 + z2 * (.76 + j * 1.16); return TR(+f1(x - (d + z1 * .19) * m), +f1(y + d - up), r, +f1(f.z), c.say, 500); }).join('')}; };
  /** رسمة الخطوة: الذهبي لواحدة، آخر رسمة فيها ذهبي وليست وجهاً. وما كان بلون الأرضية تحته يبتعد عنها درجة: الكحليّ بنفسجياً على الغامق، والليلكي أغمق على الفاتح. */
  const lamp = Math.max(...st.map((q, i) => { const r = q.pic(0, 0, 1); return r.includes(GOLD) && !r.includes(SKIN[0]) ? i : -1; }));
  const pic = (q: typeof st[0], i: number, x: number, y: number, k: number) => { const swap = (r: string, a: string, b: string) => r.split(a).join(b), r = q.pic(x, y, k), z = tint(s, i === lamp ? `<g data-gold="1">${r}</g>` : r, dark ? undefined : p.pop);
    return dark ? swap(z, p.vivid, p.pop) : swap(z, p.soft, mix(p.soft, p.deep, .25)); };
  if (n === 4) { const at = st.map((q, i) => { const right = !(i % 2), a = i < 2 ? top : cy + 23, b = i < 2 ? cy - 23 : bot, d = right ? 23 : -23, x = right ? 1012 : cut(b - 96, d) - 40; return {right, a, b, d, w: words(x, b - 72, q, right ? 1012 - cut(b - 60, d) - 34 : x - 72, right ? 0 : M, 58, 40, 20)}; }), k = at.some((q) => q.w.two) ? 1.15 : 1.33;
    st.forEach((q, i) => { const {right, a, b, d, w} = at[i], far = right ? W + 60 : -60;
      o += D(bend([[cut(a, d), a], [far, a], [far, b], [cut(b, d), b]], 34), mix(s.bg, low, .25 + i * .25)) + pic(q, i, right ? 784 : 212, a + 17 + 78 * k, k) + TR(+f1(right ? 1012 : cut(a + 60, d) - 40), a + 92, q.n, 92, c.edge, 800) + w.svg; });
    o += D(plus({x: 540, y: cy, v: 14, h: 14, X: 1500, Y: h, r: 5}), dark ? p.pop : p.deep); }
  else { const rh = (bot - top) / n, leg = (y: number) => 930 - (y - top) * M, z1 = Math.min(62, rh * .37), z2 = Math.max(35, Math.min(42, rh * .28)); o += D(`M${f1(leg(top) - 13)} ${top}h26L${f1(leg(bot) + 13)} ${bot}h-26Z`, p.deep);
    st.forEach((q, i) => { const y = top + (i + .5) * rh, x = leg(y); o += (i ? P(`M64 ${f1(y - rh / 2)}H${f1(leg(y - rh / 2) - 44)}`, c.edge, 2.5, 'stroke-opacity=".35"') : '') + D(plus({x, y, v: 13, h: 13, X: 46, Y: 46, r: 0}), p.deep) + TL(+f1(x + 72), +f1(y + 25), q.n, 84, c.edge, 800) + words(x - 80, y, q, x - 80 - 352, M, z1, z2).svg + pic(q, i, 186, y, Math.min(1.35, rh / 184)); }); }
  // ركن السائل من الفيلم والبوستر يطلّ من أعلى اليسار ما دام العنوان يترك له مكانه
  const short = lines(s.title, 690, 118, 800, 500), nook = short.z >= 100, f = nook ? short : lines(s.title, 940, 118, 800, 500), lead = f.z * 1.1, r2 = f.rows.length - 1;
  if (nook) { const at = (y: number) => 262 - y * M, box = (d: number) => bend([[-90, -90], [at(-90) + d, -90], [at(290 + d) + d, 290 + d], [-90, 290 + d]], 46 + d / 2); let m = ''; for (let i = 0, a = 216; a > -10; a -= 30, i++) m += `M${f1(at(a) - 14)} ${a}h${i % 5 ? -18 : -40}`;
    o += D(box(0), low) + P(m, c.edge, 3, 'stroke-opacity=".5"') + [[70, 236, 13], [118, 168, 8], [60, 96, 16], [150, 60, 6]].map(([x, y, r]) => C(x, y, r, 'none', `stroke="${c.edge}" stroke-width="3" stroke-opacity=".6"`)).join('') + P(box(0), c.edge, 4, 'stroke-opacity=".85"') + P(box(16), c.edge, 2.5, 'stroke-opacity=".3"'); }
  o += f.rows.map((r, i) => TR(+f1(1016 - i * lead * M), +f1((r2 ? 286 : 250) - (r2 - i) * lead), r, +f1(f.z), s.ink, r2 && !i ? 500 : 800)).join('');
  const lh = 142, lw = lh * s.ratio, x = 1016 - lw - 44, say = [s.say, s.total?.join(' ')].filter(Boolean).join(' · ').replace(/\n/g, ' '), z = Math.min(48, (x - 64 - width(s.url, 42, 500) - 50) / Math.max(1, width(say, 100, 800)) * 100);
  return o + mark(s, 1016 - lw / 2, 1246, lw, lh, c.on) + (z > 36 ? TR(+f1(x), 1262, say, +f1(z), s.ink, 800) + T(64, 1262, s.url, 42, c.url, 'start', 500) : TR(+f1(x), 1230, say, +f1(Math.min(46, (x - 64) / width(say, 100, 800) * 100)), s.ink, 800) + TR(+f1(x), 1292, s.url, 42, c.url, 500));
}
function compose(s: Shot) {
  if (s.kind === 'explainer') return s.steps ? explain(s) : R(0, 0, W, s.H, 0, s.bg) + s.art;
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
