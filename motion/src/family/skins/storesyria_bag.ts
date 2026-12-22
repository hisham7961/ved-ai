/* ثيم ستور سيريا «الكيس»: كيس تسوّق واحد واقف على أرض مستوية. وجهه نافذة الرسمة، وأسفله الأبيض أرضها، وعليه يُطبع
   المنطوق والشعار بألوانه (وفي الصور الرابط والشارتان تحته)، ويداه قوسان بلون الوجه، والعنوان فوقهما، وكل شيء على وسط الكيس. قطعته اليسرى المشطوفة
   وكتفه الأيمن المدوّر من الشعار نفسه. الانتقال: الكيس يُحمل إلى اليمين كما يجري في الشعار، ووراءه خطوط السرعة الثلاثة،
   والتالي يحلّ مكانه. والختام: الكيس الأبيض يكبر حتى يملأ الشاشة، والشعار كبير على وجهه. */
import {theme, R, G, D, P, cl, e, io, lerp, mix, W, type Shot} from '../theme';

const WHITE = '#FFFFFF', X0 = 88, X1 = 992, MID = {x: 130, w: 820, a: 'middle' as const};
/** top فم الكيس، وfloor أول الأبيض وهو أرض المشهد، وend قاعدة الكيس، وhand ارتفاع اليدين */
type Bag = {top: number; floor: number; end: number; hand: number; x0: number; x1: number; fold: number};
const BAGS: Record<Shot['kind'], [number, number, number, number]> = {film: [588, 1216, 1616, 124], story: [560, 1088, 1620, 120], poster: [372, 860, 1400, 84], explainer: [330, 1028, 1400, 68]};
/** المطبوع على الأبيض تحت المنطوق، كله على وسط الكيس: [أعلى الشعار، ارتفاعه، أعلى الرابط، أعلى الشارتين] */
const PRINT = {film: [1446, 134, 0, 0], story: [1298, 100, 1424, 1490], poster: [1044, 80, 1144, 1210], explainer: [1158, 76, 1256, 0]};
const bagOf = (s: Shot, lift = 0): Bag => { const [top, floor, end, hand] = BAGS[s.kind]; return {top, floor: floor - lift, end, hand, x0: X0, x1: X1, fold: 44}; };

/** وجه الكيس من فمه إلى y: الكتف الأيمن مدوّر كما في الشعار */
const face = (b: Bag, y: number) => `M${b.x0} ${b.top}H${b.x1 - 64}Q${b.x1} ${b.top} ${b.x1} ${b.top + 64}V${y}H${b.x0}Z`;
/** يدان: قوسان بسماكة واحدة ولون واحد، يتقاطعان مرة واحدة فوق وسط الكيس */
const hands = (b: Bag, c: string) => { const cx = (b.x0 + b.x1) / 2, z = b.hand * .2, h = b.hand - z / 2, r = h * 1.16, v = h * .98, arch = (x: number) => P(`M${x - r} ${b.top + 4}V${b.top - h + v}A${r} ${v} 0 0 1 ${x + r} ${b.top - h + v}V${b.top + 4}`, c, z); return arch(cx + r * .46) + arch(cx - r * .46); };
/** الكيس كله: طيّة جانبه، ثم وجهه، ثم أبيضه */
const bag = (b: Bag, c: string, ink: string) => { const side = b.x0 - b.fold, cut = b.fold * 1.1;
  return hands(b, c) + D(`M${b.x0} ${b.top}L${side} ${b.top + cut}V${b.floor}H${b.x0}Z`, mix(c, ink, .3)) + D(`M${side} ${b.floor}H${b.x0}V${b.end}L${side} ${b.end - b.fold * .5}Z`, mix(WHITE, ink, .2))
    + D(face(b, b.floor + 1), c) + R(b.x0, b.floor, b.x1 - b.x0, b.end - b.floor, 0, WHITE); };
/** الأرض تحت الكيس بوسم يخصّها: تبقى مكانها حين يُحمل */
const FLOOR = /<g data-floor="1">[\s\S]*?<\/g>/, ground = (v: string) => FLOOR.exec(v)?.[0] || '', carried = (v: string) => v.replace(FLOOR, '');

export default theme({
  font: 'Baloo', wipeDur: .6,
  look: (p, tone) => ({page: tone === 'light' ? p.vivid : p.pop, low: tone === 'light' ? p.pop : p.ink, face: p[tone] as string}),

  page: (s, L, size) => {
    const warn = {w: 860, z: 42, least: 38, lines: 4, a: 'middle' as const}, lift = s.note && s.kind !== 'explainer' ? size(s.note, warn, 'soft').h + 20 : 0, b = bagOf(s, lift), under = WHITE;
    if (s.kind === 'explainer') return {
      title: {x: 70, w: 940, a: 'middle', y: 58, h: 190, z: 112},
      steps: {x: 120, w: 840, y: b.top + 32, h: b.floor - b.top - 56, way: ['grid', 'rows'], gap: 28, under: L.face, nz: 1.5},
      note: {under: L.face}, total: {under: L.face},
      say: {...MID, x: 110, w: 860, y: b.floor + 18, h: 54, z: 46, lines: 1, v: 'top', under},
      logo: {...MID, y: PRINT.explainer[0], h: PRINT.explainer[1], under},
      url: {...MID, y: PRINT.explainer[2], h: 42, z: 40, under},
    };
    const tall = s.H > 1500, low = b.floor + lift, [ly, lh, uy, sy] = PRINT[s.kind], down = s.kind === 'film' || s.app ? 0 : 48;
    return {
      title: {x: 70, w: 940, a: 'middle', y: tall ? 156 : 58, h: b.top - b.hand - (tall ? 156 : 58) - 24, z: tall ? 150 : 124},
      art: {x: 104, w: 872, y: b.top + 24, h: b.floor - b.top - 24, clip: face(b, b.floor), shadow: s.p.ink},
      say: {...MID, y: low + (s.kind === 'poster' ? 38 : 42), h: s.kind === 'film' ? 132 : tall ? 114 : 92, z: s.kind === 'film' ? 58 : tall ? 54 : 46, under},
      logo: {...MID, y: ly + down, h: lh, under},
      ...(lift ? {note: {...warn, x: 110, y: b.floor + 22, h: lift - 20, under}} : {}),
      ...(s.kind === 'film' ? {} : {
        url: {...MID, y: uy + down, h: 46, z: 42, under},
        stores: {...MID, y: sy, h: 84},
      }),
    };
  },

  back: (s, L, g) => { const b = bagOf(s), y = g.art?.floor ?? b.floor, q = {...b, floor: y};
    return `<g data-floor="1">${R(0, b.end - 34, W, Math.max(0, s.H - b.end + 34), 0, L.low)}</g>` + bag(q, L.face, s.p.ink); },

  enter: (s, i) => { const q = e(s.t, .26 + i * .08, .4); return {o: q, y: (1 - q) * 34}; },

  // الختام: الأبيض يصعد على الوجه والكيس يكبر معاً
  sign: () => ({
    logo: {...MID, y: 430, h: 550, under: WHITE},
    cta: {...MID, y: 1040, h: 160, z: 144, lines: 1, v: 'mid', under: WHITE},
    url: {...MID, y: 1232, h: 80, z: 66, under: WHITE},
    stores: {...MID, y: 1390, h: 112},
  }),
  signBack: (s, L, k) => { const a = bagOf(s), b: Bag = {top: lerp(a.top, 330, k), floor: lerp(a.floor, 330, k), end: lerp(a.end, 2000, k), hand: lerp(a.hand, 230, k), x0: lerp(a.x0, -64, k), x1: lerp(a.x1, W + 64, k), fold: 44};
    return R(0, 0, W, s.H, 0, L.page) + bag(b, mix(L.face, WHITE, k), s.p.ink); },

  wipe: (a, b, k, s, L) => {
    const go = io(k, 0, .62), come = e(k, .3, .7), out = 1160 * go, into = -1160 * (1 - come), up = Math.sin(Math.PI * cl(k / .8)) * 30, own = (q: typeof a) => carried(q.back) + q.art + q.over + q.say + q.note + q.logo, dash = Math.sin(Math.PI * cl(k)), x = out + 20;
    const lines = [[700, 330], [860, 520], [1020, 260]].map(([y, w]) => R(x - w * dash, y - up, w * dash, 26, 13, s.tone === 'light' ? L.p.ink : L.p.soft)).join('');
    return a.base + ground(a.back) + `<g opacity="${cl(k * 2.2).toFixed(3)}">${b.base + ground(b.back)}</g>`
      + (k < 1 ? lines : '') + G(into, 0, own(b)) + G(out, -up, own(a)) + `<g opacity="${cl(1 - k * 4.4).toFixed(3)}">${a.title}</g>` + b.title;
  },
});
