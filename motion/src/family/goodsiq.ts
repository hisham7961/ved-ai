/* عراق كوزمتكس: مشاهد صور المنتجات (بوستر وستوري). كل مشهد يعرض عبوة حقيقية بـ c.pic، ولا يرسم أرضاً ولا شعاراً.
   shineposter: نجمة مغرورة على دجّة الشباك تلمّع خدّها بقطنة وتشوف نفسها هي بمراية يد، والغسول واقف يمّها.
   shadeposter: ظلّ عبوة الواقي على أرض الحوش مظلّة بحر كبيرة، وبزونة نايمة بيه على ظهرها، نشوفها من فوق. */
import {R, C, D, P, G, type Ctx} from './kit';
import {mix} from './skin';
const WH = '#FFFFFF', CREAM = '#FFF3D2', GOLD = '#F2B233', ROSE = '#B5434E', BLUSH = '#E39488', FOLD = '#C46A63', SHINE = '#FFD061', f1 = (n: number) => +n.toFixed(1);
const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
const clip = (id: string, d: string, s: string) => `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${s}</g>`;
/** حجر الدجّة نفسه فوق أسفل الطاقة التي يرسمها الإطار ورا العبوة: خلفية المشهد تغطّي باقيها. */
const back = (stone: string) => D('M200 1250 H880 V1281 H200Z', stone);
/** داخل الشباك إلى حافة الدجّة الخلفية وحدها: الحجر تحتها من رسم الإطار. */
const inside = (s: string) => clip('iqin', 'M-500 200H1600V1256H-500Z', s);

/* ── النجمة ── */
/** نجمة خماسية بأطراف مستديرة: R1 إلى الأطراف وr1 إلى الخصر، وt1 وt2 استدارة كل منهما. */
const star = (R1: number, r1: number, t1: number, t2: number) => { const V = Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r1 : R1; return [q * Math.sin(a), -q * Math.cos(a)]; }), go = (v: number[], w: number[], t: number) => { const l = Math.hypot(w[0] - v[0], w[1] - v[1]); return `${f1(v[0] + (w[0] - v[0]) / l * t)} ${f1(v[1] + (w[1] - v[1]) / l * t)}`; };
  return V.map((v, i) => { const t = i % 2 ? t2 : t1; return `${i ? 'L' : 'M'}${go(v, V[(i + 9) % 10], t)}Q${f1(v[0])} ${f1(v[1])} ${go(v, V[(i + 1) % 10], t)}`; }).join('') + 'Z'; };
const glint = (x: number, y: number, r: number) => G(x, y, D(`M0 ${-r}Q${f1(r * .12)} ${f1(-r * .12)} ${r} 0Q${f1(r * .12)} ${f1(r * .12)} 0 ${r}Q${f1(-r * .12)} ${f1(r * .12)} ${-r} 0Q${f1(-r * .12)} ${f1(-r * .12)} 0 ${-r}Z`, WH));
const BODY = star(240, 124, 62, 34);
const eye = (s: number, k: string) => G(s * 46, -6, el(0, 0, 29, 33, WH) + C(10, 4, 16, k) + C(16, -3, 5.5, WH) + D('M-34 0 C-35 -50 35 -50 34 0 C15 -13 -15 -13 -34 0Z', GOLD) + P('M-33 -2 C-15 -14 15 -14 33 -2', k, 6.5) + `<g transform="scale(${s} 1)">${P('M32 -4 l14 -9 M24 -10 l9 -15', k, 5.5)}</g>` + P(s > 0 ? 'M-20 -64 q20 -20 40 -6' : 'M-20 -62 q18 -12 40 -2', k, 6.5));
/** ربطة الاستحمام: فيونكة كبيرة وسط العصبة، والمرساة عقدتها. */
const bow = [-1, 1].map((s) => D(`M0 0 C${s * 14} -40 ${s * 72} -52 ${s * 78} -10 C${s * 80} 34 ${s * 22} 32 0 0Z`, BLUSH) + D(`M${s * 20} -3 C${s * 34} -20 ${s * 54} -23 ${s * 56} -7 C${s * 56} 11 ${s * 34} 10 ${s * 20} -3Z`, FOLD)).join('') + R(-16, -20, 32, 38, 13, '#F2B0A2');
/** رأس النجمة كاملاً بوجهه وعصبته: نفسه يطلع بالمراية، فالمعرّف يفرّق قصّيهما. */
const head = (k: string, id: string) => D(BODY, GOLD) + clip(id, BODY, `<g transform="translate(-17 -10)">${D(BODY, SHINE)}</g>` + D('M-128 -90 C-66 -112 66 -112 128 -90 V-134 C66 -156 -66 -156 -128 -134Z', BLUSH))
  + P('M-182 -58 C-164 -64 -146 -68 -128 -71 M-104 -75 l1 -.2', WH, 13, 'opacity=".9"') + G(0, -122, bow, 1, -5)
  + eye(-1, k) + eye(1, k) + el(88, 42, 23, 15, '#F58F73', 'opacity=".75"') + D('M-22 66 C-13 51 -5 50 2 57 C9 50 17 51 26 66 C17 85 -13 85 -22 66Z', ROSE) + P('M-14 66 q16 8 32 0', '#8C2E3A', 4);
const GLASS = 'M-66 0 A66 80 0 0 1 66 0 A66 80 0 0 1 -66 0Z';
const mirror = (k: string, frame: string) => D('M-15 82 H15 L18 160 Q0 176 -18 160Z', frame) + el(0, 0, 82, 96, frame) + D(GLASS, '#D8F0EC') + clip('iqglass', GLASS, `<g transform="translate(2 12) scale(-.33 .33)">${head(k, 'iqtwin')}</g>` + D('M-60 -26 L-10 -84 L10 -84 L-60 -4Z', WH, 'opacity=".55"'));
const vain = (c: Ctx) => P('M-104 160 L-120 222 M102 160 L108 222', GOLD, 27) + [-126, 116].map((x) => D(`M${x - 44} 248 C${x - 48} 212 ${x + 36} 206 ${x + 46} 248Z`, BLUSH) + C(x + 4, 219, 16, CREAM)).join('') + head(c.p.ink, 'iqstar');
const palm = (x: number, y: number, h: number, f: string, k = 1) => G(x, y, P(`M0 0 C${f1(h * .02)} ${f1(-h * .4)} ${f1(-h * .05)} ${f1(-h * .7)} 0 ${-h}`, f, 13) + G(0, -h, [-168, -132, -98, -62, -28, 8, 192].map((r, i) => G(0, 0, D('M0 -4 C26 -34 74 -34 104 6 C74 -10 34 -6 0 6Z', f), i % 2 ? .92 : 1.05, r)).join('')), k);

/* ── البزونة ── نايمة على ظهرها ونشوفها من فوق: الراس فوق والأكفّ الأربعة للسما. المرساة وسط بطنها، وطولها ٤٠٠. */
const TUMMY = 'M-54 -92 C-92 -50 -98 60 -84 112 C-72 158 72 158 84 112 C98 60 92 -50 54 -92Z';
const napper = (c: Ctx) => { const K = c.p.ink, FUR = '#FFF1DC', GIN = '#F0A24A', RUST = '#C66F2E', PAD = '#E58F86', both = (f: (s: number) => string) => f(-1) + f(1);
  const paw = (x: number, y: number, k: number, r: number) => G(x, y, el(0, 0, 29, 33, FUR) + el(0, 8, 13, 11, PAD) + [[-15, -9], [0, -17], [15, -9]].map(([a, b]) => C(a, b, 5.8, PAD)).join(''), k, r);
  return P('M20 118 C54 204 150 190 142 112 C138 88 152 72 172 78', GIN, 30) + P('M84 176 l8 -27 M127 162 l-18 -20 M154 116 l-26 3', RUST, 9)
    + both((s) => P(`M${s * 50} 104 L${s * 84} 138`, FUR, 62))
    + D(TUMMY, FUR) + clip('iqcat', TUMMY, el(0, -84, 74, 34, '#EFD0A6') + both((s) => D(`M${s * 110} -110 C${s * 52} -80 ${s * 58} 40 ${s * 70} 150 L${s * 130} 160Z`, GIN)) + both((s) => P(`M${s * 104} -34 L${s * 72} -26 M${s * 104} 8 L${s * 74} 14 M${s * 104} 50 L${s * 76} 54`, RUST, 12)))
    + both((s) => P(`M${s * 52} -58 L${s * 74} -50`, FUR, 50)) + both((s) => paw(s * 80, -46, 1, s * 16)) + both((s) => paw(s * 100, 150, 1.14, s * 30))
    + G(0, -142, both((s) => D(`M${s * 80} -14 L${s * 74} -96 Q${s * 72} -106 ${s * 62} -100 L${s * 10} -58Z`, GIN) + D(`M${s * 68} -46 L${s * 64} -82 L${s * 34} -62Z`, PAD)) + el(0, 0, 90, 70, FUR) + clip('iqhead', 'M-90 0 A90 70 0 0 1 90 0 A90 70 0 0 1 -90 0Z', D('M-96 -80 H-14 C-10 -40 -34 -24 -96 -10Z', GIN) + D('M96 -80 H14 C10 -40 34 -24 96 -10Z', GIN)) + P('M-24 -62 v18 M0 -68 v26 M24 -62 v18', RUST, 9)
      + both((s) => P(`M${s * 42 - 20} 2 q20 20 40 0`, K, 8.5) + el(s * 60, 28, 15, 10, PAD, 'opacity=".55"') + P(`M${s * 58} 18 l${s * 46} -8 M${s * 58} 31 l${s * 46} 5`, K, 3.6, 'opacity=".75"')) + D('M-10 20 Q0 15 10 20 Q9 29 0 33 Q-9 29 -10 20Z', PAD) + P('M-16 38 q8 10 16 0 q8 10 16 0', K, 5.5)); };

export const GOODSIQ: Record<string, (c: Ctx) => string> = {
  shineposter: (c) => { const NIGHT = '#0E3138', ROOF = '#0A242A', x = 306;
    let o = R(-500, 200, 2100, 1100, 0, NIGHT) + [[490, '#144048'], [370, '#1B4F57'], [262, '#2B676B']].map(([r, f]) => C(x, 1024, +r, String(f))).join('');
    o += [[112, 746, 5], [196, 664, 7], [398, 640, 5], [486, 606, 6], [560, 716, 8], [636, 606, 5], [944, 700, 7], [996, 838, 5], [622, 850, 5]].map(([x, y, r]) => C(x, y, r, CREAM, 'opacity=".85"')).join('');
    o += palm(1012, 1250, 250, ROOF, .84) + D('M-500 1300 V1168 H36 V1132 H140 V1168 H250 V1194 H470 V1160 H560 V1140 H650 V1194 H720 V1160 H900 V1194 H1010 V1160 H1140 V1190 H1600 V1300Z', ROOF);
    o = back(c.p.light) + inside(o + [[66, 1184], [98, 1184], [470, 1206], [940, 1212]].map(([x, y]) => R(x, y, 16, 26, 8, c.p.pop, 'opacity=".9"')).join(''));
    o += G(x, 1037, P('M-108 84 C-150 132 -226 130 -220 86 C-212 58 -176 50 -142 54', GOLD, 28) + vain(c) + G(-104, 42, C(0, 0, 45, WH) + C(0, 0, 31, 'none', 'stroke="#E6D3C2" stroke-width="5" stroke-dasharray="7 9"')) + C(-148, 52, 25, GOLD)
      + P('M112 66 C156 118 206 138 250 126', GOLD, 28) + G(284, 28, mirror(c.p.ink, c.p.soft), 1, 10) + C(262, 124, 26, GOLD));
    o += glint(x + 12, 806, 52) + glint(520, 906, 30) + glint(84, 912, 24);
    return o + c.pic('cleanser-combined-oily-skin', 822, 1285, 660); },
  shadeposter: (c) => { const SUN = '#FFD37C', LINE = '#EDB458', WALL = '#F1B862', EDGE = '#DD9C48', SHADE = '#A9663F', VP = 260, FAR = 688, NEAR = 1258, N = 5;
    // الحوش من فوق: طابوق فرشي مربّع يضيق كلما بعد، وآخره جدار
    const rows = Array.from({length: N + 1}, (_, i) => f1(VP + 1 / (1 / (FAR - VP) + (1 / (NEAR - VP) - 1 / (FAR - VP)) * i / N))), cols = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((i) => { const x = (i + .5) * 226; return `M${f1(540 + x)} ${NEAR}L${f1(540 + x * (FAR - VP) / (NEAR - VP))} ${FAR}`; }).join('');
    const lines = P(cols + rows.slice(1).map((y) => `M-500 ${y}H1600`).join(''), LINE, 5);
    // الظلّ قطعة واحدة بلون واحد: يبدأ من قدم العبوة، عموده ثم قبّته المموّجة ورأسها، ومضغوط قليلاً لأنه على الأرض
    const a = 338, h = 296, L = 440, n = 5, w = 2 * a / n, dome = `M${-a} 0 C${-a * .97} ${-h * .66} ${-a * .54} ${-h} 0 ${-h} C${a * .54} ${-h} ${a * .97} ${-h * .66} ${a} 0` + Array.from({length: n}, (_, i) => `Q${f1(a - (i + .5) * w)} ${-52} ${f1(a - (i + 1) * w)} 0`).join('') + 'Z';
    const at = `translate(322 1262) scale(1 .86) rotate(47)`, parasol = `M-15 0 L-11 ${-L - 60} H11 L15 0Z M-10 ${-L - h + 8} V${-L - h - 20} a10 10 0 0 1 20 0 V${-L - h + 8}Z`;
    const ground = R(-500, 200, 2100, 1100, 0, SUN) + lines + R(-500, 200, 2100, FAR - 200, 0, WALL) + R(-500, FAR - 12, 2100, 12, 0, EDGE);
    const shadow = `<g transform="${at}">${D(parasol, SHADE)}<g transform="translate(0 ${-L})">${D(dome, SHADE)}</g></g>`;
    const o = back(mix(c.p.light, '#FFFFFF', .6)) + inside(ground) + `<g opacity=".78">${shadow}</g>`;
    return o + G(757, 946, napper(c), .8, -50) + c.pic('aquafluid-whitening-spf50', 236, 1285, 650); },
};
