/* ثيم روبك «الزجاج»: الصفحة زجاج بلون المشروع، ومسحة واحدة عريضة نظّفته من اليمين، وفيها المشهد واقفاً على حافتها.
   آخر المسحة زاوية واحدة تقف عندها المسّاحة. الانتقال: المسّاحة تخرج من اليسار وتدخل من اليمين فتكشف المشهد التالي وراءها.
   والختام: مسحة أخيرة بطول الصفحة تتركها نظيفة، والشعار كبيراً عليها. */
import {theme, cl, io, lerp, clip, W} from '../theme';

/** ميل المسّاحة: كم تبتعد حافتها يميناً كلما صعدت وحدة. زاوية واحدة في الثيم كله. */
const LEAN = .15;
/** المسحة في كل شكل: أعلاها وأسفلها، قبل أن يرفع التنبيه أسفلها. وأسفل حافة المسّاحة عند REST. */
const BAND = {film: [488, 1184], story: [472, 1090], poster: [336, 868], explainer: [310, 1092]} as const, REST = 58;
/** ما مُسح: من الحافة المائلة إلى يمين الصفحة، بين y0 وy1. وc موضع الحافة عند by. */
const swept = (c: number, y0: number, y1: number, by: number) => `M${W + 700} ${y0}V${y1}H${(c + (by - y1) * LEAN).toFixed(1)}L${(c + (by - y0) * LEAN).toFixed(1)} ${y0}Z`;
/** المسّاحة: شفرة، وحاملها، ومقبض عمودي عليها. وفي الختام بلا مقبض. */
const P = (d: string, c: string, w: number) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const blade = (c: number, y0: number, y1: number, by: number, pop: string, ink: string, grip = 1) => {
  const at = (y: number, d = 0) => `${(c + (by - y) * LEAN - d).toFixed(1)} ${y.toFixed(1)}`, my = (y0 + y1) / 2;
  return (grip > .02 ? P(`M${at(my, 24)} l${(-420 * grip).toFixed(1)} ${(-420 * LEAN * grip).toFixed(1)}`, pop, 34) : '')
    + P(`M${at(y0 - 6, 5)} L${at(y1 + 6, 5)}`, ink, 12) + P(`M${at(y0 + 14, 23)} L${at(y1 - 14, 23)}`, pop, 26);
};

export default theme({
  font: 'Rubik',
  wipeDur: .7,
  look: (p) => ({page: p.vivid, bg: p.light, ink: p.ink, clean: p.light, pop: p.pop}),

  page: (s, L, size) => {
    const tall = s.H > 1500, right = tall ? 950 : 1016, left = W - right, w = right - left, [y0, y1] = BAND[s.kind];
    if (s.kind === 'explainer') return {
      title: {x: left, y: 56, w, h: 214, z: 124},
      steps: {x: 196, y: y0 + 32, w: right - 196, h: y1 - y0 - 64, way: ['rows', 'grid'], gap: 28, nz: 1.6, under: L.clean, nc: L.on(L.clean, s.p.vivid, s.p.deep)},
      say: {x: left, y: 1140, w: w - 250, h: 74, z: 46, a: 'end'},
      url: {x: left, y: 1226, w: w - 250, h: 52, z: 42, a: 'end'},
      logo: {x: right - 220, y: 1140, w: 220, h: 144},
      note: {under: L.clean}, total: {under: L.clean},
    };
    const warn = {w, z: 42, least: 38, lines: 4}, lift = s.note ? size(s.note, warn, 'soft').h + 24 : 0, foot = y1 - lift;
    return {
      title: {x: left, y: tall ? 152 : 56, w, h: tall ? 296 : 232, z: tall ? 176 : 146},
      art: {x: 96, y: y0 + 20, w: 952, h: foot - y0 - 20, clip: swept(REST, y0, foot, foot)},
      say: {x: left, y: foot + 44, w, h: s.kind === 'film' ? 142 : tall ? 152 : 122, z: s.kind === 'film' ? 62 : tall ? 64 : 48, v: 'top'},
      ...(lift ? {note: {...warn, x: left, y: y1 + (tall ? 212 : 170) - lift + 4, h: lift - 24, v: 'top' as const}} : {}),
      ...(s.kind === 'film' ? {logo: {x: right - 340, y: 1424, w: 340, h: 156}} : s.kind === 'story' ? {
        logo: {x: right - 240, y: 1376, w: 240, h: 186},
        url: {x: left, y: 1376, w: 540, h: 54, z: 46, a: 'end' as const},
        stores: {x: left, y: 1470, w: 560, h: 92, a: 'end' as const},
      } : {
        logo: {x: right - 260, y: 1100, w: 260, h: 186},
        url: {x: left, y: 1100, w: 560, h: 54, z: 46, a: 'end' as const},
        stores: {x: left, y: 1194, w: 640, h: 92, a: 'end' as const},
      }),
    };
  },

  back: (s, L, g) => { const [y0, y1] = BAND[s.kind], y = g.art?.floor ?? y1; return `<path d="${swept(REST, y0, y, y)}" fill="${L.clean}"/>`; },
  over: (s, L, g) => { const [y0, y1] = BAND[s.kind], y = g.art?.floor ?? y1, gone = -300 * io(s.off, 0, .2); return gone > -299 ? blade(REST + gone, y0, y, y, L.pop, L.ink) : ''; },

  // العنوان تكشفه المسحة نفسها، فلا حركة ثانية له
  enter: () => ({o: 1}),

  sign: (s, L) => {
    const box = {x: 130, w: 820, under: L.clean};
    return {
      logo: {...box, y: 236, h: 610, on: false},
      cta: {...box, y: 922, h: 170, z: 136, lines: 1, v: 'bottom'},
      url: {...box, y: 1150, h: 90, z: 80, c: L.on(L.clean, s.p.vivid, s.p.deep)},
      stores: {...box, y: 1310, h: 112},
    };
  },
  signBack: (s, L, k) => { const c = lerp(W + 60, REST - 120, cl((k - .14) / .86)), by = 1590; return `<path d="${swept(c, 0, s.H, by)}" fill="${L.clean}"/>` + blade(c, -40, s.H + 40, by, L.pop, L.ink, 0); },

  // المسّاحة بطول الصفحة وهي تعبر الكلام، وتقصر إلى طول المسحة حين تقف
  wipe: (a, b, k, s, L) => {
    const [y0, y1] = BAND.film, near = io(k, .46, .32), q = io(k, 0, .96), c = lerp(W + 170, -420, q), gone = -300 * io(k, 0, .3), flip = (v: string) => s.en ? `<g transform="translate(${W} 0) scale(-1 1)">${v}</g>` : v;
    const seen = `<path d="${swept(c, 0, s.H, y1)}"${s.en ? ` transform="translate(${W} 0) scale(-1 1)"` : ''}/>`, fixed = a.logo === b.logo;
    return a.base + a.back + a.art + a.title + a.say + a.note + clip(seen, b.base + b.back + b.art + b.title + b.say + b.note)
      + (gone > -299 ? flip(blade(REST + gone, y0, y1, y1, L.pop, L.ink)) : '') + (fixed ? b.logo : k < .5 ? a.logo : b.logo) + flip(blade(Math.max(c, REST), lerp(-40, y0, near), lerp(s.H + 40, y1, near), y1, L.pop, L.ink, near));
  },
});
