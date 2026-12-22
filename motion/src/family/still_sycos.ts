/* سوريا كوزمتكس: أيقونات صور الشرح مع العبوات الحقيقية، يجمعها still.ts كبقية ملفات still_*.
   كل أيقونة حول الصفر ونصف قطرها نحو ٨٠، وبطلتها نقطة زيت بوجه: تمشي مع رفيقاتها، ثم تُدلَّك، ثم تنام نصف ساعة، ثم الدوش.
   لا قطّارة ولا فوهة ولا قاطع أمبولة: لا صورة لها عندنا فلا تُرسم. والأمبولة المرسومة شكل عام بلا اسم ولا ملصق، والحقيقية صورتها فوق علبتها. */
import {uid} from './skin';
import {R, C, D, P, G, type Ctx} from './kit';
import {GOLD, SKIN, RED} from './goods';
import {WH, HAIR, ASH, STEEL, TAN, RUST} from './folk';
const MAG = '#C026D3', two = (f: (s: number) => string) => f(-1) + f(1);
const E = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
const DROP = 'M0 -50 C18 -22 34 -8 34 14 A34 34 0 0 1 -34 14 C-34 -8 -18 -22 0 -50Z';
/** نقطة بوجه: العين مفتوحة أو نايمة. المرساة وسط بطنها. */
const drop = (f: string, eyes: 'open' | 'nap' | 'none' = 'open', rimc = '') => (rimc ? D(DROP, rimc, `stroke="${rimc}" stroke-width="13" stroke-linejoin="round"`) : '') + D(DROP, f) + P('M-21 2 C-22 -6 -17 -14 -12 -20', WH, 6, 'opacity=".75"')
  + (eyes === 'none' ? '' : two((s) => eyes === 'nap' ? P(`M${s * 12 - 7} 10 q7 7 14 0`, HAIR, 5) : C(s * 12, 8, 5.4, HAIR) + C(s * 12 + 1.8, 6, 1.9, WH)) + P(eyes === 'nap' ? 'M-4 24 q4 4 8 0' : 'M-9 20 q9 10 18 0', HAIR, 5));
/** صبية بعيون مغمضة مرتاحة: شعر بفرق من الوسط ونازل على كتفيها، وكنزة فوشيا. الصفر وسط وجهها. */
const back = () => D('M0 -62 C40 -62 56 -34 56 0 C56 34 60 60 74 104 H-74 C-60 60 -56 34 -56 0 C-56 -34 -40 -62 0 -62Z', HAIR);
const face = () => R(-15, 28, 30, 44, 8, TAN) + D('M-92 130 C-90 84 -58 74 -20 68 C-10 80 10 80 20 68 C58 74 90 84 92 130Z', MAG) + E(0, 0, 37, 43, SKIN) + two((s) => P(`M${s * 16 - 8} 3 q8 8 16 0`, HAIR, 4.6) + E(s * 23, 15, 7, 4.6, RED, 'fill-opacity=".24"')) + P('M-11 19 q11 11 22 0', HAIR, 4.6)
  + two((s) => D(`M0 -62 C${s * 34} -62 ${s * 54} -38 ${s * 50} 10 C${s * 38} -4 ${s * 30} -22 0 -40Z`, HAIR)) + P('M0 -61 V-42', SKIN, 5) + two((s) => P(`M${s * 14} -50 C${s * 28} -44 ${s * 38} -32 ${s * 43} -14`, '#60389E', 4.5));
const lady = (y: number, k = 1) => G(0, y, back() + face(), k);
/** بلاطة الهيئة نفسها: الصبية مقصوصة على حافّتها لا في الهواء، ولو رسمها قالب لا يقصّ. */
const inTile = (q: string) => { const id = uid('sti'); return `<defs><clipPath id="${id}"><path d="M-35 -98 H77 a21 21 0 0 1 21 21 V35 a63 63 0 0 1 -63 63 H-77 a21 21 0 0 1 -21 -21 V-35 a63 63 0 0 1 63 -63Z"/></clipPath></defs><g clip-path="url(#${id})">${q}</g>`; };
const rose = (y: number, k = 1) => G(0, y, P('M0 -40 V-18', ASH, 14) + D('M-44 6 C-44 -16 -22 -26 0 -26 C22 -26 44 -16 44 6Z', STEEL) + R(-50, 2, 100, 15, 7.5, ASH), k);
const rain = (c: Ctx, y1: number, y2: number, xs: number[]) => xs.map((x, i) => P(`M${x} ${y1 + (i % 2) * 9} V${y2 - ((i + 1) % 2) * 9}`, c.p.pop, 8, 'stroke-dasharray="17 15"')).join('');
/** ساعة نصّها ملوّن: ثلاثون دقيقة من فوق لتحت. */
const half = (c: Ctx, r: number) => C(0, 0, r, c.p.vivid) + C(0, 0, r - 10, WH) + D(`M0 ${17 - r} A${r - 17} ${r - 17} 0 0 1 0 ${r - 17}Z`, GOLD) + [0, 90, 180, 270].map((a) => P(`M0 ${15 - r} V${25 - r}`, c.p.vivid, 6, `transform="rotate(${a})"`)).join('') + P(`M0 ${28 - r} V${r - 28}`, c.p.vivid, 8) + C(0, 0, 8, c.p.vivid);
/** ذراع مرفوعة بكمّها، وأصابعها على الشعر من فوق. */
const arm = (s: number) => `<g transform="scale(${s} 1)">` + P('M92 124 L90 44 L62 -22', MAG, 32, 'stroke-linejoin="round"') + P('M66 -12 L59 -28', '#E4D9F6', 32, 'stroke-linecap="butt"') + P('M52 -40 L24 -52 M50 -46 L28 -64 M52 -36 L24 -40 M54 -32 L30 -28', TAN, 15) + C(52, -40, 18, TAN) + P('M52 -40 L24 -52 M50 -46 L28 -64 M52 -36 L24 -40 M54 -32 L30 -28', SKIN, 10) + C(52, -40, 15.5, SKIN) + '</g>';
export const MINI: Record<string, (c: Ctx) => string> = {
  /** بلا رسمة: الهيئة تكتب رقم الخطوة مكانها. */
  syorder: () => '',
  /** أمبولة انفتحت: راسها طار عنها، والنقطة جوّاتها فرحانة. */
  syampoule: (c) => { const g = '#CDE8FB', o = `stroke="${c.p.vivid}" stroke-width="7" stroke-linejoin="round"`; return G(14, 0, D('M-32 14 C-32 -14 -11 -10 -10 -34 H10 C11 -10 32 -14 32 14 V74 a14 14 0 0 1 -14 14 H-18 a14 14 0 0 1 -14 -14Z', g, o) + D('M-24 22 H24 V71 a9 9 0 0 1 -9 9 H-15 a9 9 0 0 1 -9 -9Z', GOLD) + P('M-21 6 C-19 -2 -13 -4 -10 -12', WH, 6) + two((s) => C(s * 10.5, 44, 5.4, HAIR) + C(s * 10.5 + 1.8, 42, 1.8, WH)) + P('M-8 57 q8 9 16 0', HAIR, 5)
    + G(-34, -52, D('M-10 20 C-9 10 -13 2 -13 -14 C-13 -42 13 -42 13 -14 C13 2 9 10 10 20Z', g, o) + P('M-3 -20 V0', WH, 6), 1, -52) + P('M-42 -10 L-58 -4 M-2 -54 L-2 -72', c.p.pop, 7), 1.02, 0); },
  /** أربع نقط، والخامسة منقّطة: لمن يحتاجها. */
  sydrops: () => G(-52, 40, drop(GOLD), .78) + G(52, 40, drop(GOLD), .78) + G(0, 46, drop(GOLD), .78) + G(-28, -36, drop(GOLD), .78) + G(30, -36, D(DROP, WH, `stroke="${RUST}" stroke-width="7" stroke-dasharray="13 11" stroke-linecap="round"`), .74),
  /** نقط على فرق الشعر. */
  syscalp: () => inTile(lady(38, .94)) + G(-2, -52, drop(GOLD), .74) + G(-56, -44, drop(GOLD, 'none'), .46) + G(45, -24, drop(GOLD, 'none'), .4),
  symassage: (c) => inTile(lady(18) + G(0, 18, two(arm))) + two((s) => P(`M${s * 26} -66 q${s * 16} 0 ${s * 24} 12`, c.p.pop, 7)),
  /** نصف ساعة والنقطة نايمة جنبها. */
  syhalf: (c) => G(12, 8, half(c, 70)) + G(-52, 46, drop(GOLD, 'nap', WH), .84),
  syrinse: (c) => inTile(lady(46, .86)) + rain(c, -44, 0, [-44, -22, 0, 22, 44]) + rose(-62, .94),
  /** نصف ساعة ثم الدوش. */
  syrest: (c) => G(16, 12, half(c, 66)) + G(-46, 46, drop(c.p.pop, 'open', WH), .86) + G(-66, -26, drop(c.p.pop, 'none', WH), .46),
  /* دلائل الأعمدة: ثلاث شخصيات بحجم واحد تقف جنب العبوات، تفرّق البشرات بلا وجه إنسان ولا طفل */
  /** نقطة زيت سمينة. */
  syoil: () => G(-13, 12, drop(GOLD, 'open', WH), 1.42),
  /** ريشة زغب نايمة: اللطف نفسه. بلا ساق طويلة حتى لا تُقرأ ريشة كتابة. */
  syfeather: (c) => { const L = 'M-3 54 C-18 53 -32 46 -40 34 L-27 28 C-39 24 -47 13 -49 -2 L-33 -4 C-46 -14 -48 -32 -42 -48 C-32 -70 -10 -82 14 -88', Q = 'C31 -72 41 -50 40 -28 L25 -21 L39 -12 C38 8 32 24 22 36 L12 32 L17 44 C11 51 4 54 -3 54Z'; return `<g transform="translate(-15 0) rotate(9)">` + D(`${L} ${Q}`, WH, `stroke="${WH}" stroke-width="15" stroke-linejoin="round"`) + P('M-3 40 V88', WH, 20) + D(`${L} ${Q}`, '#E4D9F6') + D(`M-3 54 C-8 10 -2 -50 14 -88 ${Q}`, c.p.soft) + P('M-3 88 C-3 70 -4 54 -2 36 M13 -84 C8 -70 5 -58 3 -46', c.p.vivid, 6, 'stroke-opacity=".55"') + P('M22 -56 L31 -64 M-22 -50 L-32 -44 M27 4 L18 12 M-20 38 L-28 34', c.p.vivid, 4.5, 'stroke-opacity=".4"')
    + two((s) => P(`M${s * 17 - 9} -16 q9 9 18 0`, HAIR, 5.6) + E(s * 30, -1, 6.5, 4.6, MAG, 'fill-opacity=".28"')) + P('M-6 0 q6 7 12 0', HAIR, 5.6) + '</g>'; },
  /** بطّة الحمّام: لعمر الأطفال بلا أن يُرسم طفل. */
  syduck: () => { const body = 'M-80 26 C-76 6 -40 2 -4 2 C32 2 54 0 66 -24 C76 -14 80 4 74 26 C60 78 -72 76 -80 26Z', beak = 'M-18 -35 C-28 -47 -52 -48 -68 -38 C-77 -32 -75 -22 -65 -20 C-46 -14 -24 -17 -18 -35Z', eye = (x: number, y: number) => C(x, y, 7.8, HAIR) + C(x + 2.6, y - 2.6, 2.9, WH), edge = `stroke="${WH}" stroke-width="18" stroke-linejoin="round"`; return G(0, 21, D(body + ' ' + beak, WH, edge) + C(-2, -44, 50, WH) + D(body, GOLD) + D('M-34 -20 H30 C30 -4 38 2 52 3 L48 16 H-46 L-52 5 C-38 2 -34 -6 -34 -20Z', GOLD) + C(-2, -44, 41, GOLD) + P('M-6 32 C6 54 42 50 50 20', RUST, 7) + eye(-24, -56) + eye(8, -54) + D(beak, RUST) + P('M-62 -31 C-50 -26 -36 -26 -25 -33', HAIR, 4.5) + C(24, -36, 6.5, RED, 'fill-opacity=".34"'), .82); },
};
export const LAYOUT = {};
export const OWN = {};
