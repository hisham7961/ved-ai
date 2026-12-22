/* ثيم لافكو «الغلاف»: غلاف مجلة جمال. عنوان كبير كاسم المجلة على محور يمين واحد، ورسمة تقف على أرض لونية بعرض الصفحة،
   وخطّ تجليد واحد على حافة اليمين، ومن آخر الشعار يخرج خطّ رفيع على طرفه لانهاية تبتعد مع تقدّم الفيلم.
   الانتقال: الصفحة تُقلب نحو التجليد ومعها ظلّ طيّة واحدة. والختام الغلاف الخلفي: لون واحد وشعار كبير وفراغ. */
import {theme, R, G, P, io, lerp, W, uid, type Shot, type Size} from '../theme';

/** محور البداية، وحافة النهاية، وخطّ التجليد */
const RIGHT = 950, LEFT = 72, SPINE = 1016, WIDE = RIGHT - LEFT;
/** أول الأرض اللونية في كل شكل، قبل أن يرفعها التنبيه */
const FLOOR = {film: 1212, story: 1064, poster: 790, explainer: 1070};
const tall = (s: Shot) => s.H > 1500;
/** لون الأرض: صورة صفحتها خوخية تقف على أرض خضراء، فلا تذوب الأرض في الصفحة */
const ground = (s: Shot, L: {floor: string}) => s.kind !== 'explainer' && s.bg === L.floor ? s.p.vivid : L.floor;

/** ما يرفعه التنبيه من الأرض، ثم نافذة الرسمة بين العنوان والأرض: عنوان بسطر واحد يترك مكانه لها */
const warn = {w: WIDE, z: 42, least: 38, lines: 4}, lifted = (s: Shot, size: Size) => s.note ? size(s.note, warn, 'soft').h + 16 : 0;
const head = (s: Shot) => ({x: LEFT, w: WIDE, lead: 1.34, y: tall(s) ? 156 : 72, h: tall(s) ? 340 : 224, z: tall(s) ? 188 : 148});
const stage = (s: Shot, size: Size) => { const t = head(s), y = t.y + Math.min(t.h, size(s.title, t, 'title').h) + 64; return {x: 40, y, w: 936, h: FLOOR[s.kind] - lifted(s, size) - y}; };

/** خطّ من آخر الشعار على طرفه لانهاية رفيعة. k كم ابتعد الطرف: يبدأ بجانب الشعار وينتهي عند حافة الصفحة */
const loop = (x: number, y: number, end: number, c: string, k = 1) => { const r = 27, t = y - 32, m = lerp(x - r * 2.6, end + r * 1.72, k), v = (n: number) => n.toFixed(1), X = (q: number) => v(m + r * q);
  return P(`M${v(x)} ${v(y)}H${X(1)}C${X(.3)} ${v(y)} ${X(-.3)} ${v(t)} ${X(-1)} ${v(t)}C${X(-1.96)} ${v(t)} ${X(-1.96)} ${v(y)} ${X(-1)} ${v(y)}C${X(-.3)} ${v(y)} ${X(.3)} ${v(t)} ${X(1)} ${v(t)}C${X(1.96)} ${v(t)} ${X(1.96)} ${v(y)} ${X(1)} ${v(y)}`, c, 3.5); };
/** ظلّ الطيّة: شريط واحد يخفت مبتعداً عن حافة الصفحة المقلوبة */
const fold = (x: number, H: number, c: string, d: number, o: number) => { const id = uid('fold'), w = 90; return `<defs><linearGradient id="${id}" x1="${d > 0 ? 1 : 0}" x2="${d > 0 ? 0 : 1}"><stop offset="0" stop-color="${c}" stop-opacity="${(.34 * o).toFixed(3)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>` + R(d > 0 ? x - w : x, 0, w, H, 0, `url(#${id})`); };

export default theme({
  arabic: true,
  font: 'Messiri',
  wipeDur: .6,
  look: (p, _tone, plate) => ({floor: plate?.bg ?? p.pop, back: plate?.bg ?? p.pop}),

  page: (s, L, size) => {
    const body = s.kind === 'explainer', up = tall(s), sheet = body ? s.p.light : L.page, under = ground(s, L), on = under === s.p.vivid;
    const title = {...head(s), under: sheet, c: L.on(sheet, sheet === s.p.light ? s.p.ink : s.p.pop)};
    if (body) return {
      title: {...title, y: 72, h: 200, z: 116},
      steps: {x: LEFT, y: 312, w: WIDE, h: 718, way: ['rows', 'grid'], gap: 40, nz: 1.6, under: sheet},
      note: {under: sheet}, total: {under: sheet},
      say: {x: LEFT + 318, y: 1102, w: WIDE - 318, h: 104, z: 44, least: 38, v: 'bottom', under},
      url: {x: LEFT + 318, y: 1226, w: WIDE - 318, h: 50, z: 40, under},
      logo: {x: LEFT, y: 1144, w: 270, h: 90, a: 'end', under, on},
    };
    const lift = lifted(s, size), at = FLOOR[s.kind], floor = at - lift, film = s.kind === 'film', low = at + (film ? 246 : 224);
    return {
      title,
      art: {...stage(s, size), shadow: s.p.ink},
      say: {x: LEFT, y: floor + 40, w: WIDE, h: film ? 150 : 128, z: film ? 60 : up ? 54 : 48, v: 'top', under},
      ...(lift ? {note: {...warn, x: LEFT, y: low - lift - 40, h: lift - 16, v: 'top', under}} : {}),
      logo: {x: RIGHT - 360, y: low, w: 360, h: film ? 112 : up ? 104 : 86, under, on},
      ...(film ? {} : {
        stores: {x: LEFT, y: low + (up ? 128 : 110), w: WIDE, h: 88},
        url: {x: LEFT, y: low + (up ? 238 : 218), w: WIDE, h: 52, z: 42, under},
      }),
    };
  },

  back: (s, L, g) => {
    const y = g.art?.floor ?? FLOOR[s.kind], body = s.kind === 'explainer', q = g.logo;
    return (body ? R(0, 0, W, y, 0, s.p.light) : '') + R(0, y, W, s.H - y, 0, ground(s, L)) + R(SPINE, 0, 3, s.H, 0, s.p.soft)
      + (body || (s.off || 0) > .24 ? '' : `<g opacity="${(1 - (s.off || 0) * 4).toFixed(2)}">` + loop(q.x - 28, q.y + q.h * .62, LEFT, L.on(ground(s, L), s.p.ink), s.kind === 'film' ? s.k : 1) + '</g>');
  },
  enter: () => ({}),                       // الصفحة تُقلب وعنوانها مطبوع عليها

  sign: (s, L, size) => { const box = {x: LEFT, w: WIDE, under: L.back}; return {
    logo: {...box, x: RIGHT - 540, w: 540, y: 500, h: 171, on: false},
    cta: {...box, y: 811, h: 130, z: 104, at: .6, lines: 1, v: 'bottom'},
    url: {...box, y: 985, h: 72, z: 58, at: .7},
    stores: {...box, y: 1131, h: 100, at: .78},
    art: stage(s, size),                   // الرسمة تبقى مكانها حتى تغطّيها الطيّة
  }; },
  signBack: (s, L, k) => { const q = 1 - (1 - k) ** 2.2, x = W * q;      // تسبق الشعار، فلا يعبر فوق الصفحة القديمة
    return R(0, 0, x, s.H, 0, L.back) + (q > .01 && q < 1 ? fold(x, s.H, s.p.ink, 1, 1 - q) : ''); },

  wipe: (a, b, k, s) => { const q = io(k, 0, 1), d = s.en ? -1 : 1, x = d * W * q;
    return b.all + fold(d > 0 ? x : W + x, s.H, s.p.ink, d, 1 - q * q) + G(x, 0, a.all); },
});
