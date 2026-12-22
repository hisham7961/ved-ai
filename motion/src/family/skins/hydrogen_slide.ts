/* «الشريحة»: شريحة مجهر زجاجية واحدة تحت ضوء ساكن. طرفها المصنفر خانة الملصق وفيها العنوان، وتحته نافذة العيّنة
   وفيها الرسمة واقفة على حافتها، وما بقي زجاج نظيف للكلام والشعار. كل شيء مكتوب على الشريحة، فيتحرّك معها.
   الانتقال: تنسحب الشريحة أفقياً وتدخل التالية تحت الضوء نفسه. الختام: تُرفع العيّنة، فتبقى شريحة نظيفة والشعار في وسطها. */
import {theme, grade, mix, G, R, C, cl, io, W, type Pal, type Shot, type Theme} from '../theme';

/* ── الصبغ، كما في hydrogen.ts ── الرسمة على سلّم بنفسجي، والبشرة دافئة، وقطعة واحدة ذهبية. وصور العبوات لا تُمسّ لأن الصبغ للألوان المكتوبة وحدها. */
const BK = '#000000', GOLD = '#F2B233', SKIN = ['#F2C79A', '#E3B388', '#D9A56F', '#D79C6C'];
const gilt = (art: string, rest = '#F2B232') => { const lid = /<rect x="-72" y="-22" width="144" height="42" rx="10" fill="#F2B233"/.exec(art); let a = art.search(/<\w+ [^>]*data-gold/), z = a;
  if (a < 0) { a = lid ? lid.index : -1; z = lid ? a + lid[0].length : -1; } else { let d = 0; for (const m of art.slice(a).matchAll(/<(\/?)\w+[^>]*?(\/?)>/g)) { d += m[1] ? -1 : m[2] ? 0 : 1; if (d <= 0) { z = a + m.index! + m[0].length; break; } } }
  return art.replace(/#F2B233/gi, (_, i) => i >= a && i < z ? GOLD : rest); };
/** النافذة وحدها إطار الرسمة: اللوح الشفّاف خلف المشهد يُشال ومعه ما عُلّق بزاويتيه. */
const bare = (art: string) => { const pin: number[][] = [];
  const o = art.replace(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fill="([^"]*)" ([^>]*)\/>/g, (m, x, y, w, h, r, _f, q) => { if (+x > 60 || +x + +w < 1020 || +h <= 260 || !+r || !/opacity="\.[1-5]/.test(q)) return m; pin.push([+x, +y], [+x + +w, +y]); return ''; });
  return pin.length ? o.replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)[^>]*>(?:(?!<\/?g\b).)*<\/g>/g, (m, x, y) => pin.some(([a, b]) => Math.abs(a - x) < 16 && Math.abs(b - y) < 16) ? '' : m) : o; };
/** جدار المشهد يبدأ عند ٦٠٠ في صفحته الأصلية، فيُمدّ صعوداً حتى حافة النافذة ولا يبقى فوقه شريط فارغ. */
const wall = (art: string) => art.replace(/<rect x="(-?[\d.]+)" y="600" width="([\d.]+)" height="([\d.]+)"/g, (m, x, w, h) => +x <= -58 || +x + +w >= 1138 ? `<rect x="${x}" y="300" width="${w}" height="${+h + 300}"` : m)
  .replace(/d="M(-?[\d.]+) 600V/g, 'd="M$1 300V');
const dye = (s: Shot, art: string, rest?: string) => { const p = s.p, lit = s.tone === 'light', warm = SKIN.map((c) => mix(c, p.soft, .35).toUpperCase());
  return grade(gilt(wall(bare(art)), rest).replace(/#(F2C79A|E3B388|D9A56F|D79C6C)/gi, (c) => warm[SKIN.indexOf(c.toUpperCase())]), [[0, lit ? mix(p.vivid, BK, .3) : mix(p.vivid, p.soft, .16)], [.14, mix(p.vivid, p.soft, lit ? .06 : .24)], [.55, mix(p.vivid, mix(p.soft, p.light, .4), .6)], [.72, mix(p.vivid, mix(p.soft, p.light, .55), .84)], [1, '#FFFFFF']], [s.bg, p.deep, p.pop, p.soft, GOLD, ...warm]); };
/** رسومات الخطوات تُصبغ مثل المشهد، والذهبي لواحدة منها: آخر رسمة فيها ذهبي وليست وجهاً. */
const dyed = (s: Shot): Shot => { if (!s.steps?.length) return s; const raw = s.steps.map((q) => { try { return q.pic(0, 0, 1); } catch { return ''; } }), lamp = Math.max(...raw.map((r, i) => r.includes(GOLD) && !r.includes(SKIN[0]) ? i : -1)), {p} = s, dark = s.tone !== 'light', swap = (r: string, a: string, b: string) => r.split(a).join(b);
  return {...s, steps: s.steps.map((q, i) => ({...q, pic: (...a: Parameters<typeof q.pic>) => { const r = q.pic(...a), z = dye(s, i === lamp ? `<g data-gold="1">${r}</g>` : r, dark ? undefined : p.pop); return dark ? swap(z, p.vivid, p.pop) : swap(z, p.soft, mix(p.soft, p.deep, .25)); }}))}; };

/* ── الشريحة ── حافتها، وأين ينتهي الملصق، ونافذة العيّنة. الفراغات من ٢٤ و٤٠ و٦٤. */
const X0 = 40, X1 = 1040, SW = X1 - X0, IN = 24, RAD = 28;
const SLIDE = {tall: {y: 112, b: 1624, tag: 500, win: 1184}, short: {y: 48, b: 1302, tag: 336, win: 924}};
const of = (s: Shot) => s.H > 1500 ? SLIDE.tall : SLIDE.short;
type Glass = {cell: string; glass: string; tag: string; lamp: string};
/** اللوح: زجاجه، ثم طرفه المصنفر. */
const slab = (L: Glass, y: number, b: number, tag: number) => R(X0, y, SW, b - y, RAD, L.glass)
  + `<path d="M${X0} ${tag}V${y + RAD}a${RAD} ${RAD} 0 0 1 ${RAD} ${-RAD}H${X1 - RAD}a${RAD} ${RAD} 0 0 1 ${RAD} ${RAD}V${tag}Z" fill="${L.tag}"/>`;
const CUT = '<!--slab-->';

const slide = theme<Glass>({
  font: 'Tajawal',
  wipeDur: .6,

  look: (p: Pal, tone) => tone === 'light'
    ? {cell: mix(p.light, p.soft, .12), bg: p.light, ink: p.vivid, hi: p.deep, page: p.soft, lamp: mix(p.soft, p.light, .5), glass: p.on, tag: p.deep}
    : {cell: p.vivid, bg: p.vivid, ink: p.on, hi: p.pop, page: mix(p.vivid, BK, .45), lamp: mix(p.vivid, BK, .3), glass: mix(p.vivid, p.deep, .34), tag: p.deep},

  page: (s, L, size) => {
    const S = of(s), tall = s.H > 1500, right = tall ? 950 : 968, left = W - right, w = right - left, under = L.glass;
    const title = {x: left, w, y: S.y + 40, h: S.tag - S.y - 80, z: tall ? 164 : 132, v: 'mid' as const, under: L.tag};
    if (s.kind === 'explainer') {
      // التنبيه والخلاصة على محور العنوان نفسه، لا على حافة الخانات
      const small = {w, z: 42, least: 38, lines: 4}, nh = s.note ? size(s.note, small, 'soft').h : 0, low = 1018 - (nh ? nh + 32 : 0), end = low - (s.total ? 76 + 24 : 0);
      return {
      title: {...title, h: 176, z: 104},
      steps: {x: X0 + IN, y: 312 + IN, w: SW - 2 * IN, h: end - 312 - IN, way: ['grid', 'rows'], gap: 16, pad: 32, under: L.cell, nz: 1.4},
      note: {...small, x: left, y: 1018 - nh, h: nh, v: 'top', under}, total: {x: left, y: low - 76, w, h: 76, z: 48, under},
      say: {x: left, y: 1054, w, h: 60, z: 48, lines: 1, v: 'top', under},
      logo: {x: right - 300, y: 1168, w: 300, h: 96, under},
      url: {x: left, y: 1208, w: 500, h: 56, z: 42, a: 'end', v: 'bottom', under},
    }; }
    const warn = {w, z: 42, least: 38, lines: 4}, lift = s.note ? size(s.note, warn, 'soft').h + 24 : 0, win = S.win - lift, top = S.tag;
    const hole = {x: X0, y: top, w: SW, h: win - top}, say = win + 40, foot = tall ? 1440 : 1142;
    return {
      title,
      art: {...hole, pad: 56, shadow: s.p.vivid, clip: `M${X0} ${top}H${X1}V${win}H${X0}Z`},
      say: {x: left, y: say, w, h: tall ? 154 : 112, z: tall ? 60 : 48, v: 'top', under},
      ...(lift ? {note: {...warn, x: left, y: S.win + (tall ? 176 : 132) - lift + 24, h: lift - 24, v: 'top', under}} : {}),
      logo: {x: right - 300, y: foot, w: 300, h: tall ? 138 : 116, under},
      url: {x: left, y: s.app ? foot - 10 : foot + (tall ? 80 : 66), w: 500, h: 56, z: 42, a: 'end', v: s.app ? 'top' : 'bottom', under},
      stores: {x: left, y: foot + (tall ? 54 : 58), w: 590, h: 86, a: 'end'},
    };
  },

  // الضوء ساكن، وما بعد CUT هو الشريحة نفسها
  back: (s, L, g) => {
    const S = of(s), a = g.page.art, body = s.kind === 'explainer';
    return C(540, (S.y + S.b) / 2, s.H > 1500 ? 880 : 700, L.lamp) + CUT + slab(L, S.y, S.b, body ? 312 : S.tag)
      + (a && !body ? R(a.x, a.y, a.w, a.h, 0, L.bg) : '') + g.cells.map((c) => R(c.x, c.y, c.w, c.h, 16, L.cell)).join('');
  },

  enter: () => ({o: 1, x: 0, y: 0}),        // العنوان مكتوب على الملصق، فيدخل معه

  sign: (s, L) => ({
    cta: {x: 130, y: SLIDE.tall.y + 40, w: 820, h: SLIDE.tall.tag - SLIDE.tall.y - 80, z: 132, a: 'middle', v: 'mid', lines: 2, under: L.tag},
    logo: {x: 130, y: 640, w: 820, h: 560, a: 'middle', under: L.glass},
    url: {x: 130, y: 1330, w: 820, h: 96, z: 72, a: 'middle', under: L.glass},
    stores: {x: 130, y: 1470, w: 820, h: 100, a: 'middle'},
  }),
  // تُرفع العيّنة: زجاج نظيف يغطّي مكانها
  signBack: (s, L, k) => `<g opacity="${cl(k * 1.6).toFixed(3)}">${slab(L, SLIDE.tall.y, SLIDE.tall.b, SLIDE.tall.tag)}</g>`,

  wipe: (a, b, k, s) => {
    const q = io(k, 0, 1), d = s.en ? -1 : 1, cut = (v: string) => { const i = v.indexOf(CUT); return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + CUT.length)]; };
    const [l1, s1] = cut(a.back), [l2, s2] = cut(b.back), whole = (p: typeof a, back: string) => back + p.art + p.over + p.title + p.say + p.note + p.url + p.stores + p.logo;
    return a.base + l1 + `<g opacity="${q.toFixed(3)}">${b.base + l2}</g>` + G(d * W * q, 0, whole(a, s1)) + G(d * W * (q - 1), 0, whole(b, s2));
  },

  paint: (art, s) => dye(s, art),
});

export default {...slide, arabic: true, compose: (s: Shot) => slide.compose(dyed(s)), sheet: (s: Shot) => slide.sheet(dyed(s))} as Theme;
