/* عراق كوزمتكس: مشاهد صور المنتجات (بوستر وستوري). كل مشهد يعرض عبوة حقيقية بـ c.pic، ولا يرسم أرضاً ولا شعاراً.
   shineposter: نجمة مغرورة نزلت على دجّة الشباك تلمّع خدّها بقطنة وتشوف نفسها بمراية يد، والغسول واقف يمّها.
   shadeposter: ظلّ عبوة الواقي على الجدار مظلّة بحر كبيرة، وبزونة نايمة تحتها على ظهرها. */
import {R, C, D, P, G, type Ctx} from './kit';
const WH = '#FFFFFF', CREAM = '#FFF3D2', GOLD = '#F2B233', ROSE = '#B5434E', BLUSH = '#D98A80', f1 = (n: number) => +n.toFixed(1);
const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
const clip = (id: string, d: string, s: string) => `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${s}</g>`;
/** داخل الشباك إلى حافة الدجّة الخلفية وحدها: الحجر تحتها من رسم الإطار. */
const inside = (s: string) => clip('iqin', 'M-500 200H1600V1256H-500Z', s);

/* ── النجمة ── */
/** نجمة خماسية بأطراف مستديرة: R1 إلى الأطراف وr1 إلى الخصر، وt1 وt2 استدارة كل منهما. */
const star = (R1: number, r1: number, t1: number, t2: number) => { const V = Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r1 : R1; return [q * Math.sin(a), -q * Math.cos(a)]; }), go = (v: number[], w: number[], t: number) => { const l = Math.hypot(w[0] - v[0], w[1] - v[1]); return `${f1(v[0] + (w[0] - v[0]) / l * t)} ${f1(v[1] + (w[1] - v[1]) / l * t)}`; };
  return V.map((v, i) => { const t = i % 2 ? t2 : t1; return `${i ? 'L' : 'M'}${go(v, V[(i + 9) % 10], t)}Q${f1(v[0])} ${f1(v[1])} ${go(v, V[(i + 1) % 10], t)}`; }).join('') + 'Z'; };
const glint = (x: number, y: number, r: number) => G(x, y, D(`M0 ${-r}Q${f1(r * .12)} ${f1(-r * .12)} ${r} 0Q${f1(r * .12)} ${f1(r * .12)} 0 ${r}Q${f1(-r * .12)} ${f1(r * .12)} ${-r} 0Q${f1(-r * .12)} ${f1(-r * .12)} 0 ${-r}Z`, WH));
const BODY = star(240, 124, 62, 34);
const eye = (s: number, k: string) => G(s * 46, -6, el(0, 0, 29, 33, WH) + C(10, 4, 16, k) + C(16, -3, 5.5, WH) + D('M-34 0 C-35 -50 35 -50 34 0 C15 -13 -15 -13 -34 0Z', GOLD) + P('M-33 -2 C-15 -14 15 -14 33 -2', k, 6.5) + `<g transform="scale(${s} 1)">${P('M32 -4 l14 -9 M24 -10 l9 -15', k, 5.5)}</g>` + P(s > 0 ? 'M-20 -64 q20 -20 40 -6' : 'M-20 -62 q18 -12 40 -2', k, 6.5));
const mirror = (k: string, frame: string) => D('M-14 66 H14 L18 164 Q0 178 -18 164Z', frame) + el(0, 0, 70, 82, frame) + el(0, 0, 55, 67, '#D8F0EC') + D(star(39, 20, 10, 5), '#FFC861', 'transform="translate(-2 6)"') + C(-11, 5, 4, k) + C(8, 5, 4, k) + P('M-8 16 q6 5 12 0', k, 3.5) + D('M-40 -38 L-8 -62 L6 -62 L-46 -22Z', WH, 'opacity=".75"');
const vain = (c: Ctx) => { const k = c.p.ink;
  return P('M-104 160 L-120 222 M102 160 L108 222', GOLD, 27) + [-126, 116].map((x) => D(`M${x - 44} 248 C${x - 48} 212 ${x + 36} 206 ${x + 46} 248Z`, BLUSH) + C(x + 4, 219, 16, CREAM)).join('')
    + D(BODY, GOLD) + clip('iqstar', BODY, `<g transform="translate(-17 -10)">${D(BODY, c.p.pop)}</g>` + D('M-96 -82 C-50 -106 50 -106 96 -82 V-116 C50 -146 -50 -146 -96 -116Z', BLUSH))
    + G(52, -124, D('M0 0 C-14 -42 -60 -38 -54 -6 C-52 18 -16 16 0 0 C10 22 48 28 52 2 C54 -26 18 -32 0 0Z', BLUSH) + C(0, 0, 13, '#C46A63'), 1, 14)
    + eye(-1, k) + eye(1, k) + el(90, 40, 21, 15, ROSE, 'opacity=".28"') + D('M-22 66 C-13 51 -5 50 2 57 C9 50 17 51 26 66 C17 85 -13 85 -22 66Z', ROSE) + P('M-14 66 q16 8 32 0', '#8C2E3A', 4); };
const palm = (x: number, y: number, h: number, f: string, k = 1) => G(x, y, P(`M0 0 C${f1(h * .02)} ${f1(-h * .4)} ${f1(-h * .05)} ${f1(-h * .7)} 0 ${-h}`, f, 13) + G(0, -h, [-168, -132, -98, -62, -28, 8, 192].map((r, i) => G(0, 0, D('M0 -4 C26 -34 74 -34 104 6 C74 -10 34 -6 0 6Z', f), i % 2 ? .92 : 1.05, r)).join('')), k);

/* ── البزونة: نايمة على ظهرها، والمرساة على الدجّة تحت بطنها ── */
const sleeper = (c: Ctx) => { const COAT = c.p.deep, MARK = c.p.ink, PAD = '#E59A8E', leg = (d: string, f: string, w = 36) => P(d, f, w);
  return P('M138 -24 C206 -2 244 -36 226 -88', COAT, 28)
    + leg('M-34 -112 C-40 -156 -30 -184 -12 -196 q20 -8 26 12', MARK, 32) + leg('M92 -110 L116 -186', MARK, 36) + el(122, -204, 22, 27, MARK)
    + D('M-160 -20 C-178 -90 -120 -146 -20 -152 C70 -156 160 -138 172 -74 C180 -26 160 0 120 0 H-110 C-140 0 -156 -6 -160 -20Z', COAT)
    + D('M-122 -112 C-90 -140 -50 -150 -6 -152 C60 -154 118 -148 150 -122 C120 -84 30 -78 -30 -80 C-76 -82 -110 -92 -122 -112Z', CREAM)
    + P('M-22 -8 C-26 -24 -26 -36 -22 -50 M20 -8 C16 -26 16 -40 20 -56 M62 -8 C58 -24 58 -36 62 -50', MARK, 14)
    + leg('M-86 -106 C-94 -156 -86 -186 -66 -200 q22 -10 28 12', COAT, 38) + el(116, -70, 56, 52, COAT) + leg('M138 -92 L160 -170', COAT, 42)
    + G(168, -196, el(0, 0, 28, 35, COAT) + el(-1, 8, 12, 12, PAD) + [[-14, -10], [-1, -17], [13, -10]].map(([x, y]) => C(x, y, 5.5, PAD)).join(''), 1, 14)
    + G(-196, -74, D('M-70 -14 L-68 -98 L-12 -58Z M70 -14 L68 -98 L12 -58Z', COAT) + D('M-58 -42 L-57 -76 L-30 -56Z M58 -42 L57 -76 L30 -56Z', PAD) + el(0, 0, 80, 66, COAT) + P('M-19 -60 v20 M0 -63 v25 M19 -60 v20', MARK, 10) + P('M-54 -6 q18 19 36 0 M18 -6 q18 19 36 0', CREAM, 8) + el(0, 30, 37, 24, CREAM) + D('M-11 16 H11 L0 29Z', PAD) + P('M-13 36 q6.5 9 13 0 q6.5 9 13 0', MARK, 5) + P('M42 26 l42 -10 M42 37 l42 5 M-42 26 l-42 -10 M-42 37 l-42 5', CREAM, 4), 1, -64); };

export const GOODSIQ: Record<string, (c: Ctx) => string> = {
  shineposter: (c) => { const NIGHT = '#0E3138', NEAR = '#154049', NEAR2 = '#1B4D55', ROOF = '#0A242A', x = 306;
    let o = R(-500, 200, 2100, 1100, 0, NIGHT) + C(x, 1020, 480, NEAR) + C(x, 1020, 356, NEAR2);
    o += [[112, 746, 5], [196, 664, 7], [398, 640, 5], [486, 606, 6], [560, 716, 8], [636, 606, 5], [944, 700, 7], [984, 850, 5], [622, 850, 5], [54, 900, 5]].map(([x, y, r]) => C(x, y, r, CREAM, 'opacity=".85"')).join('');
    o += palm(968, 1250, 250, ROOF, 1.05) + D('M-500 1300 V1168 H36 V1132 H140 V1168 H250 V1194 H470 V1160 H560 V1140 H650 V1194 H720 V1160 H900 V1194 H1010 V1160 H1140 V1190 H1600 V1300Z', ROOF);
    o = inside(o + [[66, 1184], [98, 1184], [588, 1170], [618, 1170], [1040, 1192]].map(([x, y]) => R(x, y, 16, 26, 8, c.p.pop, 'opacity=".9"')).join(''));
    o += G(x, 1037, P('M-108 84 C-150 132 -226 130 -216 82 C-208 54 -170 46 -136 48', GOLD, 28) + vain(c) + G(-98, 36, C(0, 0, 45, WH) + C(0, 0, 31, 'none', 'stroke="#E6D3C2" stroke-width="5" stroke-dasharray="7 9"')) + C(-142, 46, 25, GOLD)
      + P('M112 66 C156 112 200 128 240 112', GOLD, 28) + G(272, 26, mirror(c.p.ink, c.p.soft), 1, 10) + C(246, 110, 26, GOLD));
    o += glint(x, 762, 40) + glint(516, 930, 26) + glint(92, 960, 20);
    return o + c.pic('cleanser-combined-oily-skin', 800, 1285, 660); },
  shadeposter: (c) => { const HOT = '#FFD584', dark = (d: string, op: number) => D(d, c.p.deep, `opacity="${op}"`), brick = '#F3C46F';
    // الجدار تحت شمس قوية: ظلّ إطار الشباك على يساره وأعلاه، وطابوق متفرّق يبان من تحت الظلّ
    let o = R(-500, 200, 2100, 1100, 0, HOT) + [[470, 760], [532, 790], [900, 700], [120, 900], [96, 930], [180, 1130], [480, 1060], [930, 1010], [990, 980], [740, 650], [700, 980], [636, 880], [820, 830]].map(([x, y]) => R(x, y, 88, 24, 4, brick)).join('');
    o += dark('M-500 200 H1600 V640 H1100 C1010 640 960 640 900 628 L586 598 L300 636 C150 652 86 720 86 850 V1300 H-500Z', .3);
    const N = 7, WW = 306, HH = 176, rib = (i: number) => { const a = (-90 + i * 180 / N) * Math.PI / 180, x = WW * Math.sin(a), y = 34 * Math.cos(a); return {x, y, c1: [x * .5, -HH], c2: [x * .96, -HH * .56]}; }, S: string[] = ['', ''];
    for (let i = 0; i < N; i++) { const a = rib(i), b = rib(i + 1), m = 24 + 10 * Math.sin((i + .5) / N * Math.PI); S[i % 2] += `M0 ${-HH}C${f1(a.c1[0])} ${a.c1[1]} ${f1(a.c2[0])} ${f1(a.c2[1])} ${f1(a.x)} ${f1(a.y)}L${f1(a.x)} ${f1(a.y + 10)}Q${f1((a.x + b.x) / 2)} ${f1((a.y + b.y) / 2 + 10 + 2 * m)} ${f1(b.x)} ${f1(b.y + 10)}L${f1(b.x)} ${f1(b.y)}C${f1(b.c2[0])} ${f1(b.c2[1])} ${f1(b.c1[0])} ${b.c1[1]} 0 ${-HH}Z`; }
    o = inside(o + `<g transform="translate(560 1262) rotate(13)">${dark('M-9 -330 H9 V60 H-9Z', .68)}<g transform="translate(0 -372)">${dark(S[0], .7)}${dark(S[1], .52)}${dark(`M-9 ${-HH + 1} V${-HH - 16} a9 9 0 0 1 18 0 V${-HH + 1}Z`, .68)}</g></g>`);
    o += dark('M300 1288 H384 L571 1256 H550 L330 1262Z', .5);
    return o + G(816, 1285, sleeper(c)) + c.pic('aquafluid-whitening-spf50', 286, 1285, 650); },
};
