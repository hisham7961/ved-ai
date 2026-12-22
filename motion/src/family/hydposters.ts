/* بوسترا هايدروجين بعبوتين حقيقيتين: «واجهتك مو بحرية» و«هالزيت للراس». رسم توضيحي بلا كلمة ولا رقم داخله، والعبوة صورتها كما هي.
   هيئة هايدروجين تردّ كل لون إلى الليلكي، فالأحمر المحروق وأكل الفطور يُكتبان rgb() ليبقيا بلونهما. */
import {R, C, D, P, G, sin, shade, type Ctx} from './kit';
import {GOLD} from './goods';
import {WH} from './folk';
type Sc = (c: Ctx) => string;
const BURN = 'rgb(225,29,72)', BURN2 = 'rgb(178,16,54)', PALE = 'rgb(255,205,214)', HERB = 'rgb(22,163,74)', HERB2 = 'rgb(12,104,48)', LOAF = 'rgb(247,232,226)', TOAST = 'rgb(206,164,158)', TEA = 'rgb(122,38,34)';
const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
const cut = (id: string, shape: string, s: string) => `<defs><clipPath id="${id}">${shape}</clipPath></defs><g clip-path="url(#${id})">${s}</g>`;
/** علامة + بميل الشعار. */
const plus = (x: number, y: number, k: number, f: string) => { const v = k * .34, m = .197; return D([[-v, -k], [v, -k], [v, -v], [k, -v], [k, v], [v, v], [v, k], [-v, k], [-v, v], [-k, v], [-k, -v], [-v, -v]].map(([a, b], i) => `${i ? 'L' : 'M'}${(x + a - b * m).toFixed(1)} ${(y + b).toFixed(1)}`).join('') + 'Z', f); };

/* ── الواجهة البحرية ── */
/** كرسي بحر مقلّم، والعلبة ممدّدة عليه: w وh مقاس العلبة، ويميل لليسار. المرساة على الرمل تحت وسطه. */
const TILT = -17;
const chair = (c: Ctx, w: number, h: number) => { const {p} = c, W = w + 34, H = h + 34; return P(`M${-w * .62} 0 L${w * .4} -96 M${w * .58} 0 L${-w * .4} -96`, p.vivid, 12)
  + G(-6, -66, R(-W / 2, -H, W, H, 10, WH) + [0, 1, 2, 3].map((i) => R(-W / 2 + 8 + i * (W - 16) / 3.5, -H, (W - 16) / 7, H, 0, p.pop)).join('') + P(`M${-W / 2 - 8} ${-H} H${W / 2 + 8} M${-W / 2 - 8} 0 H${W / 2 + 8}`, p.vivid, 12), 1, TILT); };
/** علبة عادية محروقة من الشمس، نظّارة وصندل راح وبقي أثره. المرساة وسط قاعدتها، وتميل لليسار. */
const burnt = (c: Ctx, w: number, h: number, mouth: string, open = false) => { const k = c.p.vivid;
  return (open ? D(`M${-w / 2 + 3} ${-h + 4} l12 -22 H${w / 2 - 15} l12 22Z`, 'rgb(108,8,38)') : '') + R(-w / 2, -h, w, h, 9, BURN) + D(`M${w / 2 - 24} ${-h} H${w / 2 - 9} q9 0 9 9 V-9 q0 9 -9 9 H${w / 2 - 24}Z`, BURN2) + D(`M${-w / 2 + 6} ${-h + 30} H${w / 2 - 24} v5 H${-w / 2 + 6}Z`, BURN2)
    + P(`M${-w / 2 + 2} ${-h * .66} H${w / 2 - 26}`, k, 8) + two((s) => D(`M${s * 30 - 36} ${-h * .7} h50 v16 q0 24 -25 24 q-25 0 -25 -24Z`, k) + P(`M${s * 30 - 26} ${-h * .7 + 12} l12 0`, WH, 6)) + mouth; };
/** ساق تنزل من الكرسي إلى الرمل، وعلى القدم أثر سيور الصندل. */
const leg = (x: number, y: number, x1: number, y1: number) => P(`M${x} ${y} Q${x1 - 4} ${y - 14} ${x1} ${y1 - 20}`, BURN, 21) + D(`M${x1 - 14} ${y1 - 34} h26 C${x1 + 18} ${y1 - 18} ${x1 + 54} ${y1 - 22} ${x1 + 54} ${y1} H${x1 - 14}Z`, BURN) + P(`M${x1 + 8} ${y1 - 24} L${x1 + 36} ${y1 - 8} M${x1 + 30} ${y1 - 20} L${x1 + 18} ${y1 - 3} M${x1 - 9} ${y1 - 34} h18`, PALE, 6);
const sandal = (x: number, y: number, r: number, c: Ctx) => G(x, y, el(0, 0, 30, 10, c.p.deep) + P('M12 -1 Q0 -20 -12 -2 M12 -1 Q2 -14 -4 5', WH, 5), 1, r);
const seafrontposter: Sc = (c) => { const {t, p} = c, x0 = 62, y0 = 592, x1 = 1018, y1 = 1262, m = .197, at = (y: number) => 645 - (y - 937) * m, bx = 862, by = 1226;
  const day = 'rgb(224,209,255)', beam = 'rgb(243,236,255)', sand = WH, dune = 'rgb(205,185,248)';
  const sun = `<g data-gold="1">` + G(194, 750, Array.from({length: 14}, (_, i) => `<g transform="rotate(${i * 360 / 14 + 4 * sin(t, .1)})">${D('M-17 -116 L0 -158 L17 -116Z', GOLD)}</g>`).join('') + D('M-114 0 C-114 -66 -64 -114 0 -114 C60 -114 100 -78 105 -30 C108 0 108 24 103 46 C90 90 50 114 0 114 C-62 114 -114 62 -114 0Z', GOLD)) + '</g>'
    + G(194, 750, el(84, 24, 54, 66, WH, 'opacity=".5"') + el(80, 24, 36, 48, 'rgb(255,138,112)', 'opacity=".9"') + P('M118 -34 q9 58 -2 112', WH, 6)
      + P('M-40 -26 q19 -21 38 0 M30 -38 q14 -15 30 2', p.vivid, 11) + D('M-28 30 Q8 50 38 34 C38 80 -14 88 -28 30Z', p.vivid) + D('M-12 60 Q8 48 26 56 Q10 78 -12 60Z', BURN)
      + G(-96, 6, D('M-22 0 C-20 -30 30 -34 38 -6 L44 150 H-34Z', p.deep) + [30, 62, 94].map((y) => D(`M${-22 - y * .08} ${y} H${39 + y * .035} v14 H${-23 - y * .08}Z`, WH)).join('') + P('M-30 152 v14 M-14 152 v14 M4 152 v14 M22 152 v14 M38 152 v14', p.deep, 7), 1, 8));
  const stand = G(376, 1190, D('M-72 0 V-306 Q-72 -328 -50 -328 H50 Q72 -328 72 -306 V0Z', p.pop, 'transform="translate(11 -5)"') + D('M-72 0 V-306 Q-72 -328 -50 -328 H50 Q72 -328 72 -306 V0Z', p.soft) + plus(0, -262, 50, p.deep));
  const smile = P('M-26 -46 q18 16 40 -2', WH, 8), phew = el(-6, -42, 13, 11, WH);
  const left = G(212, 1222, chair(c, 126, 182) + leg(34, -70, 78, 2) + leg(14, -64, 28, 14) + G(-6, -70, burnt(c, 126, 182, phew, true), 1, TILT)
    + P('M40 -128 Q96 -108 98 -146', BURN, 18) + G(100, -150, R(-40, -74, 80, 78, 6, BURN) + D('M-28 -74 L-22 -92 H22 L28 -74Z', BURN2) + R(-30, -64, 60, 54, 3, 'none', `stroke="${PALE}" stroke-width="5"`), 1, 14 + 5 * sin(t, 1.4)) + P(' M166 -218 q22 12 20 40', p.deep, 7));
  const right = G(490, 1216, `<g transform="scale(-1 1)">` + chair(c, 116, 166) + leg(34, -70, 62, 4) + leg(18, -66, 92, -10) + G(-6, -70, burnt(c, 116, 166, ''), 1, TILT) + '</g>' + G(6, -70, smile, 1, -TILT)
    + G(-104, 14, D('M-42 -84 H42 L32 0 H-32Z', WH, 'opacity=".5"') + D('M-38 -50 H38 L32 0 H-32Z', p.pop, 'opacity=".55"') + P('M-42 -84 L-32 0 H32 L42 -84', p.deep, 6) + P('M-22 -104 q-12 -14 0 -28 M4 -108 q-12 -14 0 -28', p.deep, 6)));
  const bucket = G(116, 1254, G(18, -44, P('M0 0 L16 -46', p.pop, 9) + P('M4 -50 L30 -42', p.pop, 10)) + D('M-34 -52 H34 L26 0 H-26Z', p.deep) + el(0, -52, 34, 8, p.soft) + P('M-33 -52 C-28 -6 28 -6 33 -52', WH, 5));
  const warm = R(x0, y0, x1 - x0, y1 - y0, 0, day) + [[250, 420], [520, 690]].map(([a, b]) => D(`M${a} ${y0} H${b} L${b - 330} ${y1} H${a - 330}Z`, beam)).join('') + D(`M${x0} 1150 C200 1112 300 1168 420 1140 C520 1118 580 1130 700 1120 V${y1} H${x0}Z`, dune) + D(`M${x0} 1186 C180 1160 330 1196 460 1176 C560 1164 600 1172 700 1168 V${y1} H${x0}Z`, sand);
  const cool = D(`M${at(y0)} ${y0} H${x1} V${y1} H${at(y1)}Z`, p.vivid) + P(`M${at(y0)} ${y0} L${at(y1)} ${y1}`, p.pop, 7);
  const therm = G(690, 1100, R(-31, -98, 62, 196, 26, p.soft) + R(-9, -82, 18, 104, 9, WH) + R(-4, -18, 8, 50, 4, p.deep) + [-66, -48, -30, -12].map((y) => P(`M15 ${y} h7`, p.deep, 4)).join('') + C(0, 52, 28, p.deep) + two((s) => P(`M${s * 12 - 6} 48 q6 7 12 0`, WH, 4)) + P('M-6 62 q6 6 12 0', WH, 4));
  return cut('hp-win', `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="16"/>`, warm + stand + left + right + bucket + sandal(462, 1244, -6, c) + sandal(528, 1240, 8, c) + cool
      + R(650, by, 356, 18, 5, p.pop) + R(650, by + 16, 356, 24, 0, p.deep) + therm)
    + R(x0, y0, x1 - x0, y1 - y0, 16, 'none', `stroke="${p.deep}" stroke-width="18"`) + D(`M46 ${y1 - 6} H1034 q8 0 8 8 v14 q0 8 -8 8 H46 q-8 0 -8 -8 v-14 q0 -8 8 -8Z`, p.deep) + sun + shade(bx, by, 260, '#000000', .5) + c.pic('cleanser-combined-oily-skin', bx, by, 592); };

/* ── الزيت والزعتر ── */
/** عنزة على الطاولة، رأسها لليسار. المرساة مركز رأسها. */
const goat = (c: Ctx, t: number) => { const {p} = c, coat = p.soft, lite = '#EFE7FF', horn = '#F6F0FF', jaw = 7 * sin(t, .9);
  const hornAt = (x: number, y: number, k: number, r: number) => G(x, y, D('M-26 8 C-34 -70 6 -128 92 -128 C50 -104 32 -58 28 8Z', horn) + P('M-24 -28 L26 -18 M-14 -62 L32 -46 M10 -92 L46 -72', p.pop, 7), k, r);
  return D('M-96 -48 C-150 -74 -196 -56 -214 -16 C-176 0 -130 2 -92 -14Z', p.pop) + hornAt(-44, -96, .9, -12)
    + D('M92 -56 C150 -92 214 -66 232 -10 C190 16 130 14 92 -4Z', coat) + D('M112 -44 C150 -64 188 -48 206 -14 C172 -2 136 -2 112 -14Z', p.pop)
    + hornAt(34, -104, 1, 6)
    + D(`M-124 142 C-122 206 -98 246 -84 274 C-60 238 -34 200 -36 138Z`, p.pop)
    + D('M-66 -112 C4 -142 92 -120 106 -48 C118 14 92 62 52 96 C16 130 -20 166 -84 170 C-152 174 -192 138 -186 86 C-180 42 -136 26 -120 -18 C-110 -56 -104 -96 -66 -112Z', coat)
    + D(`M-186 86 C-180 48 -146 32 -110 36 C-58 42 -18 70 -16 108 C-18 146 -44 168 -84 170 C-152 174 -192 138 -186 86Z`, lite)
    + el(-158, 78, 9, 13, p.vivid, 'transform="rotate(24 -158 78)"') + el(-118, 72, 9, 13, p.vivid, 'transform="rotate(24 -118 72)"')
    + P(`M-168 124 Q-140 ${134 + jaw} -112 126 T-52 ${112 + jaw}`, p.vivid, 9) + C(-34, 112, 22, 'rgb(240,150,180)', 'opacity=".55"')
    + D('M-40 -120 C-58 -160 -30 -186 4 -172 C40 -184 62 -150 46 -118 C30 -96 -20 -92 -40 -120Z', p.pop)
    + [[-92, -40, 40], [0, -42, 50]].map(([x, y, r]) => C(x, y, r, WH, `stroke="${p.vivid}" stroke-width="6"`) + R(x - r + 3, y - 8, r * .95, 22, 10, p.vivid) + C(x - r + 13, y - 2, 4, WH)).join('')
    + P('M-128 -92 q18 -20 40 -12', p.pop, 9); };
const hoof = (x: number, y: number, r: number, c: Ctx) => G(x, y, D('M-30 -30 H30 L36 26 H-36Z', c.p.deep) + P('M0 -4 V26', c.p.vivid, 6), 1, r);
const loaf = (x: number, y: number, w: number, i: number) => el(x, y + 7, w, 17, TOAST) + el(x, y, w, 17, LOAF) + [-.5, -.1, .35].map((k, j) => el(x + w * k + i * 7, y - 3 + (j % 2) * 7, 11, 3.5, TOAST)).join('');
const steam = (x: number, y: number, k: number, t: number) => P(`M${x} ${y} q${-16 + 4 * sin(t, .4, x)} -20 0 -40 t0 -40`, WH, k, 'opacity=".75"');
const zaatarposter: Sc = (c) => { const {t, p} = c, bx = 186, by = 1206, gx = 826, gy = 838, look = 2 * sin(t, .3);
  const seat = R(676, 880, 344, 300, 40, p.deep) + R(706, 912, 284, 240, 24, 'rgb(84,38,172)');
  const body = D('M676 1180 C668 1050 716 976 800 968 H880 C966 976 1012 1050 1006 1180Z', p.soft) + D('M770 930 H916 L926 1010 H760Z', p.soft);
  const bib = D('M742 984 C790 1020 890 1020 946 972 C968 1050 944 1112 900 1160 H764 C724 1100 726 1040 742 984Z', WH) + D('M936 960 L1004 930 L992 984Z M936 966 L1010 1000 L966 1026Z', WH) + C(942, 972, 15, '#E3D5FF') + P('M784 1034 q8 50 2 96 M858 1040 q4 50 -4 98 M912 1026 q0 50 -18 92', '#D9C8FF', 5);
  const arm = P('M712 1096 Q632 1140 608 1052', p.soft, 54) + G(590, 1014, D('M-62 6 C-70 -58 -22 -96 34 -84 C62 -50 50 10 14 40Z', LOAF) + P('M-62 6 C-70 -58 -22 -96 34 -84', TOAST, 7) + el(-20, -34, 13, 6, TOAST, 'transform="rotate(-40 -20 -34)"') + el(12, -52, 11, 5, TOAST, 'transform="rotate(-40 12 -52)"'), 1, 2 * sin(t, .5)) + hoof(604, 1046, -14, c);
  const table = D('M60 1186 L96 1138 H984 L1020 1186 V1240 H60Z', 'rgb(172,142,244)') + D('M60 1222 H1020 V1262 ' + Array.from({length: 12}, (_, i) => `a40 23 0 0 1 -80 0`).join(' ') + 'Z', p.pop) + P('M64 1222 H1016', WH, 8);
  const oil = G(432, 1186, el(0, 10, 50, 10, p.vivid, 'opacity=".3"') + D('M-50 -20 C-46 14 46 14 50 -20Z', WH) + el(0, -20, 50, 14, '#EFE7FF') + el(0, -18, 40, 9, p.pop));
  const herb = G(744, 1186, el(0, 14, 88, 12, p.vivid, 'opacity=".3"') + el(0, 4, 86, 17, WH) + el(0, 0, 66, 11, '#D9C8FF') + D('M-60 2 C-44 -26 -22 -66 2 -70 C26 -64 46 -26 60 2 C40 14 -40 14 -60 2Z', HERB) + D('M2 -70 C26 -64 46 -26 60 2 C44 12 20 13 4 11 C24 -10 20 -46 2 -70Z', HERB2) + [[-30, -10], [-12, -34], [4, -52], [10, -18], [30, -8], [-6, -6], [-22, -26], [24, -30]].map(([x, y]) => el(x, y, 5, 3, WH)).join(''));
  const bread = G(584, 1186, el(0, 14, 92, 12, p.vivid, 'opacity=".3"') + loaf(2, 2, 84, 0) + loaf(-5, -18, 82, 1) + loaf(5, -38, 80, -1) + loaf(-2, -58, 78, 2));
  const glassOf = (x: number) => G(x, 1192, el(0, 4, 38, 8, WH) + D('M-25 -76 C-20 -50 -15 -44 -18 -28 C-22 -14 -14 0 0 0 C14 0 22 -14 18 -28 C15 -44 20 -50 25 -76Z', WH) + D('M-19 -62 C-15 -46 -10 -42 -13 -27 C-16 -14 -10 -5 0 -5 C10 -5 16 -14 13 -27 C10 -42 15 -46 19 -62Z', TEA) + el(0, -62, 19, 5, 'rgb(160,62,50)'));
  const olive = (x: number, y: number) => el(x, y, 19, 15, HERB2) + C(x - 3, y - 1, 5, BURN);
  const olives = G(962, 1190, el(0, 0, 54, 13, WH) + olive(34, -12) + olive(-34, -12) + G(0, -26, el(0, 0, 28, 24, HERB2) + el(9, -13, 8, 4, HERB, 'transform="rotate(24 9 -13)"') + two((q) => C(-6 + q * 11, -1, 10, WH) + C(-10 + q * 11, -1, 5, p.vivid)) + P('M-12 14 h9', WH, 4), 1, -8));
  return seat + G(0, 0, body + bib) + G(gx + look, gy, goat(c, t), 1.02, -3) + table + bread + arm + oil + herb + glassOf(844) + glassOf(890) + olives + steam(478, 1110, 8, t) + steam(506, 1092, 8, t)
    + shade(bx, by, 330, '#000000', .45) + c.pic('feme-hair-rosemary-oil', bx, by, 606); };
export const HYDPOSTERS: Record<string, Sc> = {seafrontposter, zaatarposter};
