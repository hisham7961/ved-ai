/* رسومات خطوات لافكو للشروحات التي بطلها عبوة حقيقية: رمز واحد لكل خطوة يُقرأ داخل لمبة صغيرة. حول الصفر بنصف قطر نحو ٨٠.
   هي رموز لا صور منتج: لا قوام كريم ولا شكل كبسولة ولا فوهة عبوة. */
import {C, D, G, P, R, type Ctx} from './kit';
import type {Lay} from './still';
const K = '#073524', WH = '#FFFFFF', PALE = '#E6EFE8', MINT = '#9FC4AE', LEAF = '#16A34A', MOSS = '#2E7D5B', BLUSH = '#FADBD1', CLAY = '#E39C89', CORAL = '#E9695A', BRICK = '#A8432F', GOLD = '#F2B233', SKIN = '#F2C79A';
const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
const drop = (x: number, y: number, s: number, f: string) => G(x, y, D('M0 -46 C22 -16 32 2 32 18 A32 32 0 0 1 -32 18 C-32 2 -22 -16 0 -46Z', f) + P('M-17 20 A17 17 0 0 0 -3 35', WH, 7, 'opacity=".85"'), s);
const rays = (n: number, a: number, b: number, w: number, f: string) => P(Array.from({length: n}, (_, i) => { const q = i * 2 * Math.PI / n; return `M${(Math.sin(q) * a).toFixed(1)} ${(-Math.cos(q) * a).toFixed(1)} L${(Math.sin(q) * b).toFixed(1)} ${(-Math.cos(q) * b).toFixed(1)}`; }).join(' '), f, w);
/** وجهها من قريب بحجابها المرجاني كما في أفلام المتجر، والأبيض مكان السيروم. under يغطّي تحت العين، وبدونه يبقى تحتها خالياً: هذا وحده الفرق بين الرمزين فهو أكبر ما فيهما */
const face = (under: boolean) => { const on = [-1, 1], id = `lvf${+under}`;
  return `<defs><clipPath id="${id}"><circle r="81"/></clipPath></defs><g clip-path="url(#${id})">` + C(0, 0, 82, CORAL) + el(0, 20, 70, 86, SKIN) + el(0, -51, 16, 8.5, WH) + on.map((s) => el(s * 43, 51, 15, 11, WH)).join('')
    + (under ? on.map((s) => D(`M${s * 9} 8 Q${s * 33} 25 ${s * 60} 4 C${s * 60} 27 ${s * 44} 36 ${s * 31} 35 C${s * 17} 34 ${s * 9} 23 ${s * 9} 8Z`, WH)).join('') : '')
    + on.map((s) => P(`M${s * 10} -14 Q${s * 32} 7 ${s * 55} -16`, K, 7) + P(`M${s * 55} -16 l${s * 9} -6 M${s * 46} -7 l${s * 9} 4`, K, 5.5) + P(`M${s * 12} -36 Q${s * 32} -47 ${s * 52} -36`, K, 6.5)).join('') + P('M-4 33 Q0 37 4 33', CLAY, 4.5) + P('M-13 58 Q0 68 13 58', BRICK, 6.5) + '</g>'; };
export const MINI: Record<string, (c: Ctx) => string> = {
  /** عشرون دقيقة: شريحة من الثانية عشرة إلى الرابعة */
  lvwait: () => C(0, 0, 64, WH, `stroke="${K}" stroke-width="11"`) + D('M0 0 V-50 A50 50 0 0 1 43.3 25Z', GOLD) + P('M0 -50 v6 M50 0 h-6 M0 50 v-6 M-50 0 h6', K, 6) + P('M0 0 V-34 M0 0 L33 19', K, 9) + C(0, 0, 8, K),
  /** كثّري: قطرة كبيرة وحولها قطرات */
  lvplenty: () => drop(-45, -22, .5, MINT) + drop(44, -26, .44, MINT) + drop(-43, 32, .44, MINT) + drop(45, 29, .5, MINT) + drop(0, 4, 1.18, MOSS),
  /** كل ساعتين: الشمس وسهم يدور حولها */
  lvagain: () => G(1, 1, C(0, 0, 22, GOLD) + rays(8, 30, 39, 7, GOLD) + P('M-44 -44 A62 62 0 1 1 -62 6', K, 11) + D('M-60 -66 L-26 -52 L-50 -24Z', K), .93),
  /** بعد السباحة: عوّامة على الموج */
  lvswim: () => { const ring = (q: string, w: number, m = '') => C(0, -12, 41, 'none', `stroke="${q}" stroke-width="${w}" ${m}`); return ring(CLAY, 34) + ring(WH, 29) + ring(CORAL, 29, 'stroke-dasharray="32.2 32.2"') + `<defs><clipPath id="lvw"><circle r="86"/></clipPath></defs><g clip-path="url(#lvw)">` + D('M-104 22 q13 -13 26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 V100 H-104Z', MINT) + P('M-60 47 q12 -11 24 0 t24 0 t24 0 t24 0 t24 0', WH, 7) + '</g>'; },
  /** مع الأكل: صحن غدا فيه رز وورقة خضرا وحبّة طماطم، وشوكته جنبه */
  lvplate: () => C(16, 3, 49, WH, `stroke="${MINT}" stroke-width="8"`) + D('M-12 12 C-19 -11 0 -28 19 -22 C41 -24 49 -2 38 13 C31 33 -6 35 -12 12Z', GOLD) + P('M0 2 l6 -3 M10 17 l6 -3 M8 -11 l6 2', WH, 4.5) + G(35, -6, D('M0 20 C-16 6 -13 -16 7 -24 C22 -9 16 11 0 20Z', LEAF) + P('M1 12 L6 -13', WH, 3.5, 'opacity=".7"'), 1, 22) + C(31, 23, 12, CORAL) + P('M-65 -34 V-17 M-56 -34 V-17 M-47 -34 V-17', K, 5) + P('M-65 -17 Q-65 -4 -56 -4 Q-47 -4 -47 -17 M-56 -4 V41', K, 7.5),
  /** وجبة ثابتة: منبّه رنّان على ساعة الغدا */
  lvalarm: () => G(0, 0, [-1, 1].map((s) => G(s * 40, -46, el(0, 0, 22, 14, CORAL), 1, s * 40) + P(`M${s * 30} 50 L${s * 42} 66`, K, 10)).join('') + P('M0 -60 V-52', K, 9) + C(0, 4, 54, WH, `stroke="${K}" stroke-width="10"`) + P('M0 4 V-25 M0 4 L18 -7', K, 8) + C(0, 4, 6.5, K) + P('M0 -38 v5 M34 4 h-5 M0 46 v-5 M-34 4 h5', MINT, 5), .92),
  /** الأساس أكلها المتنوّع: زبدية خضار */
  lvbowl: () => D('M-18 6 C-44 -8 -50 -40 -30 -62 C-8 -50 -4 -20 -10 6Z', LEAF) + P('M-28 -50 Q-20 -24 -16 2', WH, 4, 'opacity=".7"') + C(16, -18, 25, CORAL) + D('M16 -41 l-9 -7 M16 -41 l0 -10 M16 -41 l9 -7', 'none', `stroke="${MOSS}" stroke-width="5" stroke-linecap="round"`) + C(48, -4, 17, GOLD) + el(-46, -2, 15, 17, MINT) + D('M-72 4 H72 C70 46 42 66 0 66 C-42 66 -70 46 -72 4Z', K) + P('M-54 24 C-48 40 -36 48 -24 52', WH, 6, 'opacity=".45"'),
  /** مو لكل وحدة: كفّ هادئ بكمّها */
  lvpalm: () => G(10, -9, [[-27, -34, 40], [-9, -50, 54], [9, -46, 50], [27, -30, 36]].map(([x, y, h]) => R(x - 8.5, y, 17, h + 20, 8.5, SKIN)).join('') + D('M-36 2 H36 V22 C36 40 24 48 0 48 C-24 48 -36 40 -36 22Z', SKIN) + D('M-34 26 C-50 18 -58 4 -62 -8 C-64 -18 -50 -20 -46 -12 C-42 -2 -38 4 -30 8Z', SKIN) + R(-34, 44, 68, 34, 8, CORAL) + R(-38, 44, 76, 13, 6.5, BLUSH), .9),
  /** الوجه وتحت العين */
  lveye: () => face(true),
  /** الوجه من غير تحت العين */
  lvnoeye: () => face(false),
};
export const LAYOUT: Record<string, Lay> = {};
export const OWN: Record<string, Lay> = {};
