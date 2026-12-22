/* «النجمة»: صفحة بلون، ونصفها الأسفل أرض بلون ثانٍ يقف عليها المشهد. وعلى خطّ الأرض نجمة شعار سوريا كوزمتكس وحدها:
   تمشي من أول الفيلم إلى آخره، وتكبر بين مشهدين فيُفتح التالي من داخلها، وفي الختام ترتفع مع الأرض وتستقرّ في مكانها من الشعار. */
import {theme, R, D, io, lerp, uid, lum, W, type Shot} from '../theme';

/** أين الأرض في كل شكل، قبل أن يرفعها التنبيه. */
const FLOOR = {film: 1130, story: 1070, poster: 840, explainer: 1106};
/** نصف قطر النجمة، وأول طريقها وآخره على محور الكلام. */
const BIT = 40, FROM = 910, TO = 170;
/** نجمة الشعار الرباعية حول x وy بنصف قطر r. */
const star = (x: number, y: number, r: number) => { const p = (a: number, b: number) => `${(x + a * r).toFixed(1)} ${(y + b * r).toFixed(1)}`, q = .17;
  return `M${p(0, -1)}Q${p(q, -q)} ${p(1, 0)}Q${p(q, q)} ${p(0, 1)}Q${p(-q, q)} ${p(-1, 0)}Q${p(-q, -q)} ${p(0, -1)}Z`; };
const walk = (k: number) => lerp(FROM, TO, k);
/** بطاقة الختام: أين يستقرّ الشعار. */
const REST = {x: 110, y: 440, w: 860, h: 410};
/** مكان الشعار في الفيلم. */
const SEAT = {x: 610, y: 1446, w: 340, h: 132};
/** مكان النجمة داخل ملفّ الشعار، بنسبة عرضه وارتفاعه: نسخة اللون الواحد، ثم نسخة الألوان. */
const SPOT = {mono: [.351, .324, .032], full: [.289, .341, .04]};

export default theme({
  font: 'Readex', wipeDur: .8,
  look: (p, tone, plate) => { const floor = plate?.bg ?? (tone === 'light' ? p.vivid : p.light); return {floor, star: lum(floor) < .62 ? p.pop : p.vivid}; },

  page: (s, L, size) => {
    const tall = s.H > 1500, right = tall ? 950 : 1010, left = W - right, w = right - left, under = L.floor;
    if (s.kind === 'explainer') return {
      title: {x: left, y: 64, w, h: 210, z: 120},
      steps: {x: left, y: 324, w, h: 742, way: ['rows', 'grid'], gap: 32, nz: 1.7},
      say: {x: left + 280, y: 1132, w: w - 280, h: 100, z: 44, under},
      url: {x: left + 280, y: 1240, w: w - 280, h: 50, z: 40, under},
      logo: {x: left, y: 1162, w: 230, h: 116, a: 'end', under},
    };
    const film = s.kind === 'film', warn = {w, z: 42, least: 38, lines: 4}, lift = s.note ? size(s.note, warn, 'soft').h + 24 : 0;
    const floor = FLOOR[s.kind] - lift, top = tall ? 512 : 372, low = FLOOR[s.kind] + (tall ? 200 : 168);
    return {
      title: {x: left, y: tall ? 150 : 64, w, h: tall ? 278 : 224, z: tall ? 168 : 136},
      art: {x: 60, y: top, w: 960, h: floor - top, shadow: s.p.ink, spill: [44, 0]},
      // النجمة تمشي تحت الخطّ في الفيلم فينزل الكلام عنها، وفي الصور تقف آخر السطر فيقصر عنها
      say: film ? {x: left, y: floor + 114, w, h: 146, z: 58, least: 54, v: 'top', under} : {x: left + 120, y: floor + 44, w: w - 120, h: tall ? 150 : 120, z: tall ? 56 : 46, v: 'top', under},
      logo: film ? {...SEAT, under} : {x: right - 340, y: low + 54, w: 340, h: 118, under},
      ...(lift ? {note: {...warn, x: left, y: low - lift + 12, h: lift - 24, v: 'top', under}} : {}),
      ...(s.kind === 'poster' ? {
        url: {x: left, y: low + 210, w, h: 52, z: 42, under},
        stores: {x: left, y: low + 69, w: 560, h: 88, a: 'end'},
      } : s.kind === 'story' ? {
        url: {x: left, y: low + 87, w: 440, h: 52, z: 42, a: 'end', under},
        stores: {x: left, y: low + 214, w, h: 92},
      } : {}),
    };
  },

  back: (s, L, g) => { const y = g.art?.floor ?? FLOOR[s.kind];
    const at = s.kind === 'film' ? walk(s.k) : s.kind === 'story' ? 130 + BIT : 70 + BIT;
    return R(0, y, W, s.H - y, 0, L.floor) + (s.off || s.kind === 'explainer' ? '' : D(star(at, y + 8 + BIT, BIT), L.star)); },

  enter: (s, i) => { const q = io(s.t, .2 + i * .08, .5); return {o: q, y: (1 - q) * 30}; },

  sign: (s, L) => { const box = {x: 130, w: 820, under: L.floor, a: 'middle' as const};
    return {logo: {...REST, a: 'middle', under: L.floor}, cta: {...box, y: 910, h: 150, z: 116, lines: 1, v: 'bottom'}, url: {...box, y: 1130, h: 80, z: 62}, stores: {...box, y: 1290, h: 104}}; },
  // الأرض ترتفع فتصير هي الصفحة، والنجمة تلحق الشعار وهو يكبر وتستقرّ تحت نجمته نفسها بمقاسها
  signBack: (s, L, k) => { const y = lerp(FLOOR.film, 0, k), [u, v, r] = !s.band && lum(L.floor) < .62 ? SPOT.mono : SPOT.full, go = io(s.off, .06, .72), q = io(s.off, 0, .46);
    const fit = (b: typeof REST) => Math.min(b.h, Math.min(b.w, s.wide || b.w) / s.ratio), h0 = fit(SEAT), h1 = fit(REST), h = lerp(h0, h1, go), w = h * s.ratio;
    const cx = lerp(SEAT.x + SEAT.w - h0 * s.ratio / 2, W / 2, go), cy = lerp(SEAT.y + SEAT.h / 2, REST.y + REST.h / 2, go), off = (u - .5) * w, x = cx + (s.en ? -off : off);   // الصفحة تُعكس في الإنجليزية والشعار لا
    const big = lerp(BIT, r * w * .9, q) + 56 * Math.sin(Math.PI * q);
    return R(0, y, W, s.H - y, 0, L.floor) + (q < 1 ? D(star(lerp(walk(s.k), x, q), lerp(FLOOR.film + 8 + BIT, cy + (v - .5) * h, q), big), L.star) : ''); },

  // النجمة تكبر من مكانها على الخطّ، والمشهد التالي كله داخلها، وحولها حافّة من لونها
  wipe: (a, b, k, s: Shot, L) => { const id = uid('sts'), x = s.en ? W - walk(s.k) : walk(s.k), y = FLOOR.film + 8 + BIT, r = BIT + 4160 * Math.pow(k, 2.3), rim = Math.min(1, k * 5);
    return a.all + D(star(x, y, r * (1 + .14 * rim) + 10 * rim), L.star) + `<clipPath id="${id}"><path d="${star(x, y, r)}"/></clipPath><g clip-path="url(#${id})">${b.all}</g>`; },
});
