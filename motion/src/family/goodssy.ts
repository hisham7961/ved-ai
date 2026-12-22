/* سوريا كوزمتكس: مشاهد صور المنتجات (بوستر وستوري). كل مشهد يعرض عبوة حقيقية بـ c.pic في وسط العلبة فتصير جسم الفراشة،
   ولا يرسم أرضاً ولا شعاراً ولا ظلّ عبوة: الهيئة ترسمها. الشخصيات كرتون مقصوص بحافّة بيضاء كجناحي العلبة. */
import {R, C, D, P, G, type Ctx} from './kit';
import {GOLD, RED, WOOD} from './goods';
import {WH, HAIR, ASH, STEEL, LEAD, RUST, KRAFT} from './folk';
const MAG = '#C026D3', FOAM = '#D7C8F2';
const f1 = (n: number) => +n.toFixed(1);
const E = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}" ${q}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
/** حافّة بيضاء حول الرسمة كلها كأنها مقصوصة من كرتون العلبة. */
const rim = (s: string, w = 9, col = WH) => s.replace(/<(path|circle|rect|ellipse)\b([^>]*?)\/>/g, (_, n, a) => { const none = /fill="none"/.test(a), sw = /stroke="(?!none)/.test(a) ? +(/stroke-width="([\d.]+)"/.exec(a)?.[1] ?? 1) : 0;
  return `<${n}${a.replace(/\s(fill|stroke|stroke-width|stroke-linejoin|opacity)="[^"]*"/g, '')} fill="${none ? 'none' : col}" stroke="${col}" stroke-width="${f1(sw + w * 2)}" stroke-linejoin="round"/>`; }) + s;

/* ═══ المشط يغنّي ═══ */
/** المشط: المرساة وسط الأرض، عرضه ٣٠٠. أسنانه مستدقّة وبينها فراغ يُرى ما وراءه، والحافّة البيضاء حول محيطه الخارجي وحده. */
const TOP = 'V-318 C-150 -368 -104 -384 0 -384 C104 -384 150 -368 150 -318 V';
const comb = () => { const n = 7, p = 300 / n; let d = `M-150 -20 ${TOP}-20`;
  for (let i = n - 1; i >= 0; i--) { const x = -150 + p * (i + .5), out = i === 0 ? -1 : i === n - 1 ? 1 : 0, l = out < 0 ? -150 : x - 9, r = out > 0 ? 150 : x + 9, L = out < 0 ? -150 : x - 13.5;
    d += ` Q${f1(r)} 0 ${f1((l + r) / 2)} 0 Q${f1(l)} 0 ${f1(l)} -14 L${f1(L)} -186`; if (i) d += ` Q${f1(x - p / 2)} -214 ${f1(x - p + 13.5)} -186 L${f1(i === 1 ? x - p + 11 : x - p + 9)} -14`; }
  return D(d + 'Z', GOLD); };
/** تسريحة الرغوة: خصلة مغنٍّ ملفوفة لقدّام، وكرات على حافّتها. */
const QUIFF: number[][] = [[-60, -512, 44], [-6, -502, 40], [46, -478, 40], [94, -446, 40], [132, -410, 36], [-114, -506, 42], [-156, -474, 40], [-172, -432, 34], [-24, -450, 60], [54, -428, 54], [-104, -448, 58], [150, -374, 30], [108, -388, 42], [54, -384, 40], [2, -388, 42], [-52, -382, 40], [-106, -384, 42], [-150, -370, 30]];
const suds = (L: number[][]) => L.map(([x, y, r]) => C(x, y, r, FOAM) + C(f1(x - r * .07), f1(y - r * .12), f1(r * .88), WH)).join('');
/** نوتة بيضاء بحافّة بنفسجية: تُقرأ فوق الجناح وفوق اللوح. */
const tune = (c: Ctx, x: number, y: number, k: number, r: number) => G(x, y, rim(E(-16, 26, 20, 15, WH, 'transform="rotate(-18 -16 26)"') + P('M1 22 V-40 C18 -30 38 -22 30 6', WH, 11), 7, c.p.vivid), k, r);
/** يوم من الأسبوع: ورقة رزنامة بوجه يغنّي مع المشط، داخل فقاعة. بلا نقطة على الورقة: الرزنامة مع نقطة أيقونة تطبيقات أخرى. m شكل الفم. */
const day = (c: Ctx, x: number, y: number, r: number, a = 0, m = 0) => { const V = c.p.vivid;
  const lips = [D('M-15 20 H15 C15 44 -15 44 -15 20Z', HAIR) + E(0, 34, 8.5, 5, RED), E(0, 30, 10.5, 13, HAIR) + E(0, 36, 6.5, 5.5, RED), P('M-15 22 Q0 40 15 22', HAIR, 7)][m % 3];
  return G(x, y, C(0, 0, 84, WH, 'fill-opacity=".34"') + G(0, 5, R(-54, -52, 108, 106, 20, WH, `stroke="${V}" stroke-width="9"`) + D('M-54 -20 V-32 q0 -20 20 -20 H34 q20 0 20 20 V-20Z', MAG) + two((s) => R(s * 27 - 6.5, -66, 13, 30, 6.5, V)) + two((s) => P(`M${s * 26 - 11} 7 q11 -14 22 0`, HAIR, 7) + E(s * 39, 20, 7.5, 5.5, MAG, 'opacity=".3"')) + lips, 1, a)
    + C(0, 0, 84, 'none', `stroke="${WH}" stroke-width="7"`) + P('M-67 -28 A73 73 0 0 1 -34 -64', WH, 10), r / 84); };
/** السبعة كورال على الجناح الشمال: مواضعها محسوبة لتبقى داخله في البوستر والستوري، وبين كل فقاعتين فسحة. */
const week: number[][] = [[161, 734, 65, -6, 0], [306, 752, 59, 6, 1], [223, 862, 58, 5, 2], [361, 881, 61, -7, 0], [309, 1014, 62, 6, 0], [204, 1115, 64, -5, 1], [350, 1156, 67, 5, 2]];

/* ═══ ورق الألمنيوم يودّع ═══ */
/** طرف مشرشر من نقطة لنقطة. */
const zig = (x0: number, y0: number, x1: number, y1: number, n: number, a: number) => Array.from({length: n * 2}, (_, i) => { const q = (i + 1) / (n * 2), o = i % 2 ? 0 : a; return `L${f1(x0 + (x1 - x0) * q + o)} ${f1(y0 + (y1 - y0) * q)}`; }).join(' ');
/** رول القصدير نازع برنيطته ومودّع: المرساة بين القدمين على الأرض. طويل ونحيف ووجوهه مكسّرة بأربع درجات معدن وطرفه مشرشر،
    حتى لا يُقرأ رول محارم. من فوق حلقة الكرتون وفتحتها. */
const foilman = (c: Ctx) => { const V = c.p.vivid, o = (s: string, w = 8) => rim(s, w, V), F = (col: string, ...d: string[]) => D(d.join(' '), col);
  const shoe = (x: number, y: number, r: number) => G(x, y, D('M20 0 H-46 C-52 -24 -26 -30 -12 -34 L-8 -50 H20Z', MAG), 1, r);
  const legs = o(P('M40 -92 C50 -68 58 -58 68 -46', LEAD, 25) + shoe(68, -10, -24)) + o(P('M-34 -92 C-40 -68 -46 -54 -48 -36', LEAD, 25) + shoe(-48, 0, 0));
  const roll = 'M-82 -424 C-82 -400 82 -400 82 -424 V-104 C82 -78 -82 -78 -82 -104Z', flap = `M44 -418 C74 -412 98 -400 114 -380 ${zig(114, -380, 126, -100, 7, 13)} C102 -86 76 -80 44 -80Z`;
  const body = D(roll, ASH) + F(LEAD, 'M-82 -424 L-62 -414 L-74 -372 L-56 -316 L-72 -258 L-54 -200 L-70 -146 L-58 -86 L-82 -96Z', 'M4 -148 L42 -160 L30 -116 L-2 -108Z', 'M8 -410 L40 -412 L30 -384 L6 -376Z')
    + F(STEEL, 'M-62 -414 L-40 -409 L-52 -360 L-36 -322 L-56 -316 L-74 -372Z M-56 -316 L-36 -322 L-48 -262 L-34 -200 L-54 -200 L-72 -258Z M-54 -200 L-34 -200 L-46 -150 L-30 -83 L-58 -86 L-70 -146Z', 'M-2 -108 L30 -116 L42 -82 L-6 -82Z', 'M40 -412 L52 -414 L52 -350 L30 -384Z', 'M42 -160 L52 -166 V-100 L30 -116Z')
    + F(WH, 'M-40 -409 L-14 -406 L-32 -366 L-22 -334 L-36 -322 L-52 -360Z', 'M-34 -200 L-14 -172 L-28 -138 L-10 -82 L-30 -83 L-46 -150Z', 'M-36 -322 L-28 -300 L-36 -262 L-28 -222 L-34 -200 L-48 -262Z');
  const tail = D(flap, STEEL) + F(LEAD, 'M44 -418 L56 -416 L50 -350 L60 -280 L50 -210 L60 -140 L50 -80 H44Z', 'M100 -392 L114 -380 L128 -368 L120 -340 L104 -330 L110 -270 L98 -210 L110 -150 L100 -92 L88 -86 L96 -150 L84 -210 L96 -270 L88 -330Z')
    + F(WH, 'M56 -416 L78 -408 L70 -350 L80 -280 L70 -210 L80 -140 L70 -82 L50 -80 L60 -140 L50 -210 L60 -280 L50 -350Z');
  const top = E(0, -424, 82, 22, LEAD) + E(0, -424, 72, 18.5, WH) + E(0, -424, 62, 15.5, STEEL) + D('M-52 -438 V-424 C-52 -407 52 -407 52 -424 V-438Z', KRAFT) + E(0, -438, 52, 13, WOOD) + E(0, -438, 38, 9, HAIR);
  const face = G(6, -278, two((s) => E(s * 34, -14, 14, 18, HAIR) + C(s * 34 + 6, -20, 5.6, WH) + P(`M${s * 34 - 17} -50 q17 -15 34 0`, HAIR, 8) + E(s * 56, 17, 13, 9.5, MAG, 'opacity=".34"')) + D('M-25 13 H25 C25 47 -25 47 -25 13Z', HAIR) + E(0, 32, 13, 7, RED));
  const tie = G(4, -192, D('M0 0 L-38 -20 V20Z M0 0 L38 -20 V20Z', MAG) + R(-11, -12, 22, 24, 7, V));
  const hat = G(22, -528, D('M-50 0 C-50 -72 50 -72 50 0Z', MAG) + D('M-50 -2 C-49 -12 -49 -17 -47 -24 H47 C49 -17 49 -12 50 -2Z', V) + R(-78, -10, 156, 20, 10, MAG), 1, 15);
  const up = P('M78 -290 C136 -304 146 -400 94 -486', LEAD, 25), hand = G(88, -506, C(0, 0, 22, WH) + P('M-15 -6 L-15 -28 M0 -9 L1 -31 M14 -5 L17 -26', WH, 14.5) + P('M-15 7 L-31 0', WH, 13), 1, 4);
  const down = P('M-76 -290 C-116 -280 -124 -232 -106 -182', LEAD, 25), fist = R(-127, -190, 46, 42, 19, WH);
  const bag = G(-102, -152, P('M-24 6 V-6 Q-24 -18 -12 -18 H12 Q24 -18 24 -6 V6', V, 11) + R(-56, 4, 122, 98, 15, GOLD) + R(-34, 4, 15, 98, 0, RUST) + R(29, 4, 15, 98, 0, RUST) + R(-4, 38, 18, 22, 5, WH) + R(-56, 4, 122, 98, 15, 'none', `stroke="${V}" stroke-width="8"`));
  return legs + o(hat + up + down) + o(D(roll, ASH) + D(flap, ASH) + top) + body + tail + top + face + tie + hat + o(hand, 6) + down + bag + o(fist, 6); };
/** لوح الصابون زميله: أصغر منه وأهدأ، قاعد برغوته ويلوّح له بمنديل وعينه عليه. المرساة أسفل الرغوة. */
const soap = (c: Ctx) => { const V = c.p.vivid, S = '#CDE8FB', B = c.p.pop, o = (s: string, w = 8) => rim(s, w, V);
  const bar = R(-122, -206, 244, 166, 60, B) + R(-122, -226, 244, 158, 60, S), arm = P('M-108 -180 C-142 -192 -146 -234 -120 -276', S, 26), side = P('M112 -150 C152 -156 170 -190 162 -226', S, 26);
  const foam: number[][] = [[-148, -21, 21], [146, -20, 20], [-114, -34, 34], [114, -32, 32], [-70, -39, 39], [70, -36, 36], [-22, -34, 34], [28, -39, 39]];
  const hanky = G(-122, -286, D('M-8 6 C8 -30 34 -66 78 -62 C108 -60 122 -88 150 -84 C142 -58 160 -34 150 -8 C122 -12 104 18 72 14 C44 10 26 22 6 18Z', WH, `stroke="${V}" stroke-width="17" stroke-linejoin="round" paint-order="stroke"`) + P('M14 -6 C44 -34 72 -22 98 -36 C116 -46 126 -50 138 -50', FOAM, 8));
  const face = two((s) => E(s * 40, -12, 14.5, 18, HAIR) + C(s * 40 - 6, -18, 5.6, WH) + E(s * 68, 16, 14, 10, MAG, 'opacity=".32"')) + P('M-25 13 q25 27 50 0', HAIR, 9);
  return hanky + G(0, 0, o(bar + arm + side) + bar + R(-90, -204, 180, 114, 40, 'none', `stroke="${B}" stroke-width="7" opacity=".5"`) + side + arm + G(-8, -146, face), 1, -4)
    + o(foam.map(([x, y, r]) => C(x, y, r, WH)).join('')) + suds(foam); };
/** نجمة شعار المتجر برؤوسها الأربعة. */
const star = (x: number, y: number, r: number, f: string) => D(`M${x} ${y - r} Q${x + r * .14} ${y - r * .14} ${x + r} ${y} Q${x + r * .14} ${y + r * .14} ${x} ${y + r} Q${x - r * .14} ${y + r * .14} ${x - r} ${y} Q${x - r * .14} ${y - r * .14} ${x} ${y - r}Z`, f);

export const GOODSSY: Record<string, (c: Ctx) => string> = {
  /** كل يوم دوش: المشط يغنّي تحت الدوش وعلى راسه تسريحة رغوة، وسبع أوراق رزنامة تطير بالفقاعات. */
  showerposter: (c) => { const V = c.p.vivid, cx = 867, k = .94;
    const rose = P('M1700 636 H912 Q852 636 852 672', ASH, 24) + D('M786 702 C786 668 818 654 852 654 C886 654 918 668 918 702Z', STEEL) + R(778, 696, 148, 20, 10, ASH);
    const water = [-60, -36, -12, 12, 36, 60].map((x, i) => P(`M${852 + x} 730 L${f1(852 + x * 1.5)} 850`, i % 2 ? c.p.pop : WH, 10, `stroke-dasharray="26 24" stroke-dashoffset="${(i * 19) % 50}"`)).join('');
    const face = two((s) => P(`M${s * 66 - 25} -290 q25 -30 50 0`, HAIR, 11) + P(`M${s * 42} -328 q${s * 24} -15 ${s * 46} -2`, HAIR, 8.5)) + C(118, -258, 17, RED, 'opacity=".35"') + D('M-52 -272 H52 C52 -196 -52 -196 -52 -272Z', HAIR) + D('M-31 -231 C-15 -251 15 -251 31 -231 C15 -211 -15 -211 -31 -231Z', RED) + D('M-38 -272 H38 V-268 Q38 -259 29 -259 H-29 Q-38 -259 -38 -268Z', WH);
    const ball = Array.from({length: 11}, (_, i) => C(f1(30 * Math.cos(i * .5712)), f1(30 * Math.sin(i * .5712)), 11, c.p.pop)).join('') + C(0, 0, 31, c.p.pop), net = P('M-26 -12 Q0 -28 26 -12 M-32 6 Q0 -10 32 6 M-24 24 Q0 10 24 24', WH, 5);
    const stick = P('M-106 -214 L-162 -100', WH, 20);
    const armL = P('M-146 -244 C-198 -232 -206 -160 -152 -136', GOLD, 26), armR = P('M146 -226 C190 -216 214 -246 210 -292', GOLD, 26);
    const handR = G(210, -298, P('M-16 -10 L-27 -40 M-3 -14 L-6 -49 M11 -12 L16 -45 M21 2 L42 -16', GOLD, 14) + C(0, 0, 22, GOLD));
    const fist = R(-168, -160, 46, 44, 20, GOLD) + P('M-152 -146 h22 M-152 -132 h20', RUST, 5);
    return rim(rose, 8, V) + water + week.map(([x, y, r, a, m]) => day(c, x, y, r, a, m)).join('')
      + G(cx, 1285, rim(armR + handR, 9) + P(`M-150 -8 ${TOP}-8`, WH, 18) + rim(armL, 9) + armR + comb() + P('M-130 -205 H130', RUST, 6, 'opacity=".5"') + face + suds(QUIFF) + P('M-60 -442 C-54 -482 -118 -496 -142 -460 C-158 -428 -118 -402 -94 -426', FOAM, 9) + [[70, -442, 9], [96, -418, 6], [16, -480, 7], [-20, -410, 8], [122, -388, 7]].map(([x, y, r]) => C(x, y, r, 'none', `stroke="${FOAM}" stroke-width="5"`)).join('')
        + rim(stick, 6, V) + armL + G(-99, -228, rim(ball, 6) + net) + rim(fist, 0), k)
      + tune(c, 88, 1000, .96, -12) + tune(c, 701, 724, 1.04, 8) + c.pic('feme-hair-shampoo', 540, 1285, 650); },
  /** الألمنيوم ضبّ شنطته: رول القصدير نازع برنيطته ورايح على باب صغير بالكرتون، ولوح الصابون يودّعه، والمزيل الحقيقي باقي بمحلّه. */
  foilposter: (c) => { const V = c.p.vivid, x0 = 128, x1 = 344, top = 772, lx = 64;
    const door = R(x0, top, x1 - x0, 1285 - top, 24, V, `stroke="${WH}" stroke-width="26"`) + R(x0, top, x1 - x0, 1285 - top, 24, V);
    const leaf = D(`M${x0} 1285 V${top} L${lx} ${top - 34} V1310Z`, c.p.soft, `stroke="${WH}" stroke-width="13" stroke-linejoin="round"`) + D(`M${x0 - 14} ${top + 34} L${lx + 14} ${top + 10} V990 L${x0 - 14} 990Z M${x0 - 14} 1080 L${lx + 14} 1082 V1274 L${x0 - 14} 1252Z`, V, 'opacity=".2"') + C(lx + 17, 1020, 10, GOLD);
    return door + leaf + G(896, 1285, soap(c), 1.06) + G(226, 1285, foilman(c), 1.05) + star(150, 838, 25, WH) + c.pic('deodorant', 540, 1285, 640); },
};
