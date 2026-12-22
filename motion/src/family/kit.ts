/* أدوات رسم عائلة لنوميا: دوالّ خالصة تعيد SVG نصّاً. الإطار = دالة في الزمن وحده،
   فالمعاينة والتصيير يعطيان الصورة نفسها. لا صورة شاشة هنا: كل ما يُرسم توضيحي. */
import QR from 'qrcode';
export const W = 1080, H = 1920;
export type Pal = {vivid: string; light: string; ink: string; on: string; pop: string; soft: string; deep: string};
export type Ctx = {t: number; d: number; at: (w: string, fallback?: number) => number; p: Pal; hi: string; ink: string; bg: string; logo: string; S: (ar: string, en: string) => string; N: (n: number | string) => string; en: boolean;
  /** صورة منتج حقيقية بخلفية شفافة، كما هي بلا تلوين ولا رسم على ملصقها: المفتاح من familyPics، ثم مركز القاعدة (أو المركز مع mid) والارتفاع. */ pic: Pic};
/** ظلّ أرضي ناعم تحت منتج أو غرض: تدرّج لا ترشيح، فلا يبطئ التصيير. */
export const shade = (x: number, y: number, w: number, c = '#000000', op = .3, k = .13) => { const id = 'sh' + c.slice(1); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="1"/><stop offset=".55" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${(w * k / 2).toFixed(1)}" fill="url(#${id})" opacity="${op}"/>`; };
export type Pic = (key: string, x: number, y: number, h: number, o?: {rot?: number; op?: number; mid?: boolean}) => string;
export const picOf = (p: {pics?: Record<string, string>; picRatio?: Record<string, number>}): Pic => (key, x, y, h, {rot = 0, op = 1, mid = false} = {}) => { const u = p.pics?.[key], r = p.picRatio?.[key]; if (!u || !r) throw new Error('صورة غير مذكورة في familyPics: ' + key); const w = h * r;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)})"${op < 1 ? ` opacity="${Math.max(0, op).toFixed(3)}"` : ''}><image href="${u}" x="${(-w / 2).toFixed(1)}" y="${(mid ? -h / 2 : -h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></g>`; };
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const AR = /[\u0600-\u06FF]/;
type Anc = 'start' | 'middle' | 'end';
/* الخطّ الجاري: كل هوية ترسم نصّها بخطّها (المفاتيح في motion/fonts/faces.mjs). same يساوي عرض الكلمة بعرضها في Plex،
   فكلمات المشاهد المرسومة سلفاً تلبس خطّ العلامة ولا تفيض عن أشكالها. */
let FF = 'Plex', FK = 1; const even = new Map<string, number>();
export const withFont = <Q,>(f: string, fn: () => Q, same = false): Q => { const a = FF, z = FK; if (same && f !== 'Plex' && !even.has(f)) { const w = 'كل الطلبات بمكان واحد'; FK = 1; FF = 'Plex'; const p = width(w, 100); FF = f; even.set(f, cl(p / width(w, 100), .74, 1.14)); }
  FF = f; FK = same ? even.get(f) ?? 1 : 1; try { return fn(); } finally { FF = a; FK = z; } };
/** نصّ: الاتجاه يُستنتج من محتواه. مع العربية start = الحافة اليمنى. */
export const T = (x: number, y: number, s: string, z: number, c = '#fff', a: Anc = 'middle', w = 700, x2 = '') =>
  `<text x="${x}" y="${y}" direction="${AR.test(s) ? 'rtl' : 'ltr'}" text-anchor="${a}" font-family="${FF}" font-weight="${w}" font-size="${FK === 1 ? z : (z * FK).toFixed(1)}" fill="${c}" ${x2}>${esc(s)}</text>`;
/** نصّ ملتصق بحافة يمنى مهما كانت لغته. */
export const TR = (x: number, y: number, s: string, z: number, c: string, w = 700, x2 = '') => T(x, y, s, z, c, AR.test(s) ? 'start' : 'end', w, x2);
export const TL = (x: number, y: number, s: string, z: number, c: string, w = 700, x2 = '') => T(x, y, s, z, c, AR.test(s) ? 'end' : 'start', w, x2);
export const R = (x: number, y: number, w: number, h: number, r: number, f: string, e = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="${f}" ${e}/>`;
export const C = (x: number, y: number, r: number, f: string, e = '') => `<circle cx="${x}" cy="${y}" r="${Math.max(0, r)}" fill="${f}" ${e}/>`;
export const D = (d: string, f: string, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
export const P = (d: string, s: string, w: number, e = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
/** خطّ يُرسم تدريجياً: k من ٠ إلى ١. */
export const PD = (d: string, s: string, w: number, k: number) => k <= 0 ? '' : P(d, s, w, `pathLength="1" stroke-dasharray="${Math.min(1, k)} 2"`);
export const G = (x: number, y: number, s: string, sc = 1, r = 0, op = 1) => op <= 0 || sc <= 0 ? '' : `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sc})" opacity="${op}">${s}</g>`;
export const IMG = (href: string, x: number, y: number, w: number, h = w) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
export const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** خروج هادئ. */
export const e = (t: number, a: number, dur = .5) => 1 - Math.pow(1 - cl((t - a) / dur), 3);
/** دخول وخروج هادئان. */
export const io = (t: number, a: number, dur = .6) => { const k = cl((t - a) / dur); return k < .5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; };
/** قفزة صغيرة ترتدّ. */
export const b = (t: number, a: number, dur = .5) => { const k = cl((t - a) / dur); if (k <= 0) return 0; if (k >= 1) return 1; const c = 1.55; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const sin = (t: number, sp = 1, ph = 0) => Math.sin(t * sp * Math.PI * 2 + ph);
const cache = new Map<string, string>();
export const qr = (txt: string, size: number, col: string, lvl: 'M' | 'H' = 'M') => {
  const key = [txt, size, lvl].join('|'); let d = cache.get(key);
  if (!d) { const q = QR.create(txt, {errorCorrectionLevel: lvl}), n = q.modules.size, m = size / n; d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) d += `M${(c * m).toFixed(2)} ${(r * m).toFixed(2)}h${(m + .4).toFixed(2)}v${(m + .4).toFixed(2)}h-${(m + .4).toFixed(2)}z`;
    cache.set(key, d); }
  return D(d, col);
};
const paths = new Map<string, SVGPathElement>();
/** نقطة وزاوية على مسار عند نسبة k. */
export const on = (d: string, k: number) => {
  let el = paths.get(d); if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d); paths.set(d, el); }
  const L = el.getTotalLength(), s = cl(k) * L, p = el.getPointAtLength(s), q = el.getPointAtLength(Math.min(L, s + 2)), o = el.getPointAtLength(Math.max(0, s - 2));
  return {x: p.x, y: p.y, a: Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI};
};
let cv: CanvasRenderingContext2D | null = null;
export const width = (s: string, z: number, w = 700) => { cv ||= document.createElement('canvas').getContext('2d')!; cv.font = `${w} ${z * FK}px ${FF}`; return cv.measureText(s).width; };
/** حبر سطر عموداً عموداً بنصف الدقة وبالخطّ الجاري: أدنى نقطة تحت خطّ الكتابة (low) أو أعلى نقطة فوقه. */
const inked = new Map<string, number[]>();
export type Side = 'left' | 'right' | 'center';
export const edge = (s: string, z: number, side: Side, low: boolean, w = 700): number[] => { const key = [FF, FK, w, z.toFixed(1), side, low, s].join('|'), old = inked.get(key); if (old) return old;
  const m = W / 2, h = Math.ceil(z * 1.3), y0 = Math.round(z * .74), g = Object.assign(document.createElement('canvas'), {width: m, height: h}).getContext('2d', {willReadFrequently: true})! as CanvasRenderingContext2D;
  g.font = `${w} ${z * FK / 2}px ${FF}`; g.direction = AR.test(s) ? 'rtl' : 'ltr'; g.textAlign = side; g.fillText(s, side === 'left' ? 4 : side === 'right' ? m - 4 : m / 2, y0); const d = g.getImageData(0, 0, m, h).data, on = (x: number, y: number) => d[(y * m + x) * 4 + 3] > 90;
  const out = Array.from({length: m}, (_, x) => { for (let i = 0; i < h; i++) { const y = low ? h - 1 - i : i; if (on(x, y)) return (y - y0) * 2; } return NaN; }); inked.set(key, out); return out; };
/** المسافة بين سطرين تُقاس بالحبر: لا تقلّ عن base، وتزيد حتى يبقى gap بين نقاط الأول وهمزات الثاني. */
export const lead = (a: string, b: string, z: number, side: Side, o: {base?: number; gap?: number; most?: number; w?: number} = {}) => { const A = edge(a, z, side, true, o.w), B = edge(b, z, side, false, o.w); let need = 0; A.forEach((v, x) => { for (let k = -6; k <= 6; k++) { const q = v - B[x + k]; if (q > need) need = q; } }); return Math.min(z * (o.most ?? 1.46), Math.max(z * (o.base ?? 1.12), need + (o.gap ?? z * .075))); };
/** يكسر الجملة سطوراً ضمن عرض، ويصغّر الحجم عند اللزوم. */
export const fit = (s: string, max: number, z: number, lines = 2, w = 700): {z: number; rows: string[]} => {
  for (let size = z; size > 30; size -= 4) {
    const rows: string[] = []; let cur = '';
    for (const word of s.split(' ')) { const next = cur ? cur + ' ' + word : word; if (width(next, size, w) > max && cur) { rows.push(cur); cur = word; } else cur = next; }
    rows.push(cur);
    // توازن السطرين: لا كلمة يتيمة في السطر الثاني، والوقفة أولى بمكان الكسر («المحطة ٣:» لا «المحطة»)
    if (rows.length === 2 && lines === 2) { const ws = s.split(' '); let best = Infinity; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), z = ws.slice(i).join(' '), raw = Math.max(width(a, size, w), width(z, size, w)), m = raw > max ? raw * 9 : /[،:.؟,?!]$/.test(a) ? raw * .76 : raw; if (m < best) { best = m; rows[0] = a; rows[1] = z; } } }
    if (rows.length <= lines && rows.every((r) => width(r, size, w) <= max)) return {z: size, rows};
  }
  return {z: 30, rows: [s]};
};
/** شارة نصّ بحجم محتواها، موضعها المركز. */
export const chip = (x: number, y: number, s: string, bg: string, fg: string, z = 46, k = 1, r = 22) => { const w = width(s, z) + z * 1.3, h = z * 1.85; return G(x, y, R(-w / 2, -h / 2, w, h, r, bg) + T(0, z * .34, s, z, fg), k); };
export const check = (x: number, y: number, r: number, k: number, c = '#16A34A') => G(x, y, C(0, 0, r, c) + PD(`M${-r * .42} ${r * .04} L${-r * .1} ${r * .36} L${r * .46} ${-r * .3}`, '#fff', r * .2, k), b(k, 0, 1));
export const cross = (x: number, y: number, r: number, k: number, c = '#E11D48') => G(x, y, C(0, 0, r, c) + P(`M${-r * .34} ${-r * .34} L${r * .34} ${r * .34} M${r * .34} ${-r * .34} L${-r * .34} ${r * .34}`, '#fff', r * .2), b(k, 0, 1));
export const stamp = (x: number, y: number, s: string, c: string, k: number, r = -9, z = 92) => { const w = width(s, z) + 90; return G(x, y, `<g opacity=".95">` + R(-w / 2, -z * .95, w, z * 1.9, 18, '#fff', `fill-opacity=".86" stroke="${c}" stroke-width="12"`) + R(-w / 2 + 17, -z * .95 + 17, w - 34, z * 1.9 - 34, 8, 'none', `stroke="${c}" stroke-width="4"`) + T(0, z * .33, s, z, c) + '</g>', k <= 0 ? 0 : lerp(2.1, 1, e(k, 0, 1)), r, cl(k * 3)); };
export const pin = (x: number, y: number, s: number, c: string, inner = '#fff') => G(x, y, D('M0 0 C-26 -32 -36 -46 -36 -62 A36 36 0 1 1 36 -62 C36 -46 26 -32 0 0Z', c, 'stroke="#fff" stroke-width="6"') + C(0, -62, 14, inner), s);
export const car = (x: number, y: number, a: number, c: string, s = 2.6) => G(x, y, R(-21, -11.5, 42, 23, 8, '#fff') + R(-18, -9, 36, 18, 6, c) + R(-7, -7.5, 15, 15, 3, '#0B2A6F') + R(-4, -6, 8, 12, 2, c), s, a);
export const box = (x: number, y: number, s: number, r = 0) => G(x, y, D('M-86 -50 L0 -84 L86 -50 V50 L0 86 L-86 50Z', '#D9A25E') + D('M-86 -50 L0 -16 V86 L-86 50Z', '#C28842') + D('M-44 -67 L42 -33 V4 L20 -4 V-24 L-66 -58Z', '#F2D3A0'), s, r);
export const paper = (w: number, h: number, inner: string, x2 = '') => R(-w / 2 + 8, -h / 2 + 12, w, h, 10, '#000', 'opacity=".16"') + R(-w / 2, -h / 2, w, h, 10, '#fff', x2) + inner;
export const lines = (x: number, y: number, ws: number[], c = '#D5DDEB', h = 18, g = 40) => ws.map((w, i) => R(x, y + i * g, w, h, h / 2, c)).join('');
export const bubble = (x: number, y: number, s: string, bg: string, fg: string, side: 1 | -1, k: number, z = 50) => { const w = width(s, z) + 84, h = z * 2.1; return G(x, y, R(-w / 2, -h / 2, w, h, 30, bg) + D(`M${side * (w / 2 - 70)} ${h / 2 - 6} L${side * (w / 2 - 26)} ${h / 2 + 40} L${side * (w / 2 - 24)} ${h / 2 - 20}Z`, bg) + T(0, z * .34, s, z, fg), b(k, 0, 1), 0); };
