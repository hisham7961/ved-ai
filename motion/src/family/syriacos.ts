/* مشاهد سوريا كوزمتكس: توأم علب لا يفرّقهما النظر، والجواب بسؤال «من وين؟» لا بشكل العلبة.
   كل العلب «كريم» بلا ماركة، والمحلات والوجوه مرسومة. لا دواء ولا وعد بنتيجة. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, chip, bubble, check, box, type Ctx} from './kit';
import {front, note, person, GOLD, GREEN, RED, SKIN, WOOD} from './goods';
import {pot} from './care';
type Sc = (c: Ctx) => string;
type Mood = 'whistle' | 'smile' | 'sweat' | 'calm';
const WH = '#FFFFFF', MAG = '#C026D3', HAIR = '#2B2320', CREAM = '#FFF3D2';
const O = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${x2}/>`;
const flip = (s: string) => `<g transform="scale(-1 1)">${s}</g>`;
/** قفزة واحدة: صفر، ذروة، صفر. */
const hop = (t: number, a: number, d = .45) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
const poly = (r: number, n: number, q: number, r0 = 0) => 'M' + Array.from({length: n * 2}, (_, i) => { const a = i * Math.PI / n + r0, z = i % 2 ? r * q : r; return `${(z * Math.cos(a)).toFixed(1)} ${(z * Math.sin(a)).toFixed(1)}`; }).join(' L') + 'Z';
const star5 = (r: number, c: string) => D(poly(r, 5, .46, -Math.PI / 2), c, `stroke="${c}" stroke-width="${r * .18}" stroke-linejoin="round"`);
const seal18 = (r: number, c: string) => D(poly(r, 18, .88), c);
const drop = (x: number, y: number, s: number, c: string, op = 1) => G(x, y, D('M0 -26 C16 -4 20 6 20 14 A20 20 0 0 1 -20 14 C-20 6 -16 -4 0 -26Z', c), s, 0, op);
const tune = (c: string) => C(0, 0, 13, c) + R(8, -52, 7, 54, 3, c) + D('M8 -52 q30 6 30 32 q-10 -15 -30 -15Z', c);

/** وجه العلبة: المرساة بين العينين، و(lx,ly) اتجاه النظر من -١ إلى ١. */
const mug = (c: Ctx, m: Mood, lx = 0, ly = 0) => { const K = c.p.ink, bl = (c.t + 1.3) % 2.9 < .13 ? .1 : 1, sw = m === 'sweat';
  const eye = (x: number) => G(x, 0, O(0, 0, 37, 37 * bl, WH) + (bl < 1 ? P('M-34 0 H34', K, 8) : C(lx * 15, ly * 15, sw ? 12 : 18, K) + C(lx * 15 - 6, ly * 15 - 7, sw ? 4 : 6, WH)));
  const brow = {whistle: 'M-90 -58 q30 -30 62 -10 M28 -68 q32 -20 62 10', smile: 'M-88 -56 q30 -22 60 -6 M28 -62 q30 -16 60 6', calm: 'M-88 -56 q30 -14 60 0 M28 -56 q30 -14 60 0', sweat: 'M-92 -46 L-34 -72 M34 -72 L92 -46'}[m];
  const mouth = {whistle: G(lx * 20, 82, C(0, 0, 19, MAG) + C(0, 0, 9, K)), smile: D('M-52 60 Q0 74 52 60 Q44 118 0 118 Q-44 118 -52 60Z', K) + D('M-28 104 Q0 82 28 104 Q14 118 0 118 Q-14 118 -28 104Z', MAG), calm: P('M-28 82 q28 14 56 0', K, 9), sweat: P('M-46 88 q11.5 -18 23 0 t23 0 t23 0 t23 0', K, 9)}[m];
  return eye(-58) + eye(58) + P(brow, K, 10) + O(-108, 50, 23, 15, MAG, 'opacity=".42"') + O(108, 50, 23, 15, MAG, 'opacity=".42"') + mouth; };
/** كرتونة كريم بلا ماركة: المرساة أسفل منتصف وجهها. */
const carton = (c: Ctx, w: number, h: number, inner = '') => { const x = w / 2, dx = w * .125, dy = w * .085, l = h * .13, side = (a: number, z: number) => `M${x - 2} ${-a} L${x + dx} ${-a - dy} V${-z - dy} L${x - 2} ${-z}Z`;
  return D(side(h, 0), c.p.pop) + D(side(h, h - l), MAG) + D(side(h, 0), c.p.ink, 'opacity=".36"') + D(`M${-x} ${-h + 1} L${-x + dx} ${-h - dy} H${x + dx} L${x} ${-h + 1}Z`, c.p.soft) + R(-x, -h, w, h, 5, c.p.pop) + D(`M${-x} ${-h + l} V${-h + 5} q0 -5 5 -5 H${x - 5} q5 0 5 5 V${-h + l}Z`, MAG) + D(`M${-w * .11} ${-h} A${w * .11} ${w * .11} 0 0 0 ${w * .11} ${-h}Z`, c.p.deep) + inner; };
/** توأم: علبة بوجه ورجلين. المرساة على الأرض بين القدمين. */
const twin = (c: Ctx, m: Mood, lx: number, ly: number, up = 0, tag = 0) => { const {p} = c, foot = P('M58 -84 V-26', p.soft, 26) + D('M40 0 V-18 Q40 -38 60 -38 Q78 -38 90 -24 Q112 -20 112 0Z', WH);
  return O(18, 0, 196 - up, 14, p.deep) + G(0, -up, foot + flip(foot) + G(0, -66, carton(c, 316, 548, G(0, -366, mug(c, m, lx, ly)) + G(0, -112, R(-122, -74, 244, 148, 18, WH, tag > 0 ? `stroke="${GOLD}" stroke-width="${(16 * tag).toFixed(1)}"` : '') + T(0, 14, 'كريم', 92, p.vivid) + R(-62, 42, 124, 12, 6, p.soft), 1 + .1 * tag)))); };
/** عدسة تكبّر ما تحتها فعلاً: inner هو المشهد نفسه، والمقبض يتدلّى بزاوية ang. */
const glass = (c: Ctx, x: number, y: number, r: number, ang: number, m: number, inner: string) => `<defs><clipPath id="scl"><circle r="${r}"/></clipPath></defs>` + G(x, y, G(0, 0, R(-16, r + 6, 32, 46, 6, GOLD) + R(-27, r + 40, 54, 176, 27, WH) + R(-27, r + 40, 54, 30, 8, MAG), 1, ang) + `<g clip-path="url(#scl)">` + C(0, 0, r, c.bg) + `<g transform="scale(${m}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})">${inner}</g>` + C(0, 0, r, WH, 'opacity=".08"') + '</g>' + C(0, 0, r + 8, 'none', `stroke="${GOLD}" stroke-width="26"`) + P(`M${-r * .72} ${-r * .3} A${r * .78} ${r * .78} 0 0 1 ${-r * .2} ${-r * .75}`, WH, 13, 'opacity=".75"'));
/** حائط التعارف: خطوط طول أفقية بلا أرقام. */
const wall = (c: Ctx, y0: number, n: number, g: number) => Array.from({length: n}, (_, i) => R(-80, y0 + i * g, 1240, i % 2 ? 5 : 10, 0, c.p.soft, 'opacity=".2"')).join('');

/** الزبونة نفسها في كل المشاهد: فستان وشال. القدمان عند ١٦٦، والوجه عند -٨٠. */
const girl = (c: Ctx, x: number, y: number, s: number, m: 'worry' | 'glad', arms = '', gx = -1) => { const {t, p} = c, K = p.ink, sc = p.vivid, bl = (t + .9) % 3.1 < .12 ? .12 : 1;
  const eyes = m === 'worry' ? [-15, 15].map((q) => O(q, -80, 10.5, 11.5 * bl, WH) + (bl < 1 ? '' : C(q + gx * 4.4, -82, 5.4, K))).join('') + P('M-29 -95 L-9 -102 M9 -102 L29 -95', K, 4.6) + R(-13, -60, 26, 10, 4, WH, `stroke="${K}" stroke-width="3.4"`) + P('M-4.5 -59 V-51 M4.5 -59 V-51', K, 2.2) : P('M-24 -80 q9 -11 18 0 M6 -80 q9 -11 18 0', K, 4.8) + D('M-15 -64 Q0 -58 15 -64 Q12 -45 0 -45 Q-12 -45 -15 -64Z', K) + P('M-28 -99 q10 -7 19 -2 M9 -101 q10 -5 19 2', K, 4);
  return G(x, y, [-18, 18].map((q) => R(q - 9, 124, 18, 34, 8, SKIN) + D(`M${q - 15} 166 V160 Q${q - 15} 148 ${q} 148 Q${q + 15} 148 ${q + 15} 160 V166Z`, sc)).join('') + D('M-48 10 C-68 -50 -60 -140 0 -142 C60 -140 68 -50 48 10Z', sc) + D('M-42 -18 C-42 -36 42 -36 42 -18 L38 40 L78 142 H-78 L-38 40Z', MAG) + D('M-46 -52 C-54 0 -40 26 0 36 C40 26 54 0 46 -52Z', sc) + O(0, -80, 38, 43, SKIN) + D('M-37 -92 C-34 -132 34 -132 37 -92 C20 -112 -20 -112 -37 -92Z', p.soft) + O(-25, -64, 7, 5, MAG, 'opacity=".35"') + O(25, -64, 7, 5, MAG, 'opacity=".35"') + eyes + arms, s); };
/** يد بإصبعين متصالبين، ارتفاعها نحو ١٢٠ والرسغ عند الصفر. */
const luck = (x: number, y: number, s: number, r: number, left = false) => { const f = (d: string, w: number) => P(d, HAIR, w + 7, 'opacity=".5"') + P(d, SKIN, w), h = R(-29, -58, 58, 62, 24, HAIR, 'opacity=".5"') + R(-25.5, -54.5, 51, 58, 21, SKIN) + f('M7 -48 L-15 -104', 18) + f('M-10 -46 L17 -106', 18) + O(17, -108, 6, 8, MAG, 'transform="rotate(22 17 -108)"') + f('M19 -40 V-24', 13) + f('M-17 -26 L9 -24', 14); return G(x, y, left ? flip(h) : h, s, r); };
/** ياسمين الشام على الباب: زهرة بخمس بتلات. */
const jas = (r: number, st: string) => Array.from({length: 5}, (_, i) => G(0, 0, O(0, -r * .6, r * .36, r * .5, WH, `stroke="${st}" stroke-width="${(r * .1).toFixed(1)}"`), 1, i * 72)).join('') + C(0, 0, r * .22, GOLD);
const leaf = (x: number, y: number, s: number, r: number) => G(x, y, D('M0 0 C14 -20 44 -20 62 0 C44 20 14 20 0 0Z', GREEN), s, r);
const comb = (c: string) => R(-84, -40, 168, 34, 14, c) + Array.from({length: 9}, (_, i) => R(-80 + i * 18.5, -14, 11, 62, 5, c)).join('');
/** فيتامينات: مرطبان بشريحة ليمون، لا حبوب ولا كبسولات. */
const vita = (c: Ctx, k: number) => R(-74, -58, 148, 158, 26, k > 0 ? GOLD : c.p.soft) + R(-80, -100, 160, 48, 12, WH) + [-48, -24, 0, 24, 48].map((x) => R(x - 3, -90, 6, 28, 3, c.p.soft)).join('') + C(0, 24, 50, WH) + G(0, 24, C(0, 0, 40, GOLD) + Array.from({length: 6}, (_, i) => G(0, 0, D('M0 -5 L-12 -33 Q0 -39 12 -33Z', WH), 1, i * 60)).join(''), k, 60 * k);
/** ختم على صفحة جواز: k من ٠ إلى ١ لحظة الدقّة. */
const visa = (x: number, y: number, s: string, c: string, k: number, r: number, w: number) => G(x, y, R(-w / 2, -44, w, 88, 17, WH, `stroke="${c}" stroke-width="9"`) + R(-w / 2 + 13, -32, w - 26, 64, 9, 'none', `stroke="${c}" stroke-width="4"`) + T(0, 18, s, 54, c), k <= 0 ? 0 : lerp(1.9, 1, e(k, 0, 1)), r, cl(k * 3));

export const SYRIACOS: Record<string, Sc> = {
  /* توأمان بالوجه نفسه: العدسة تنتقل بينهما، والاثنان يصفّران ببراءة */
  twinbox: (c) => { const {t, p} = c, k1 = c.at('علب', 2.2), k2 = c.at('اسم|إسم', 3.2), q = (t + .5) / 1.75, n = Math.floor(q), f = io(q - n, .5, .5), s = n % 2 ? 1 - f : f, X = [800, 238], lx = lerp(X[0] - 6, X[1] + 6, s), ly = 956 + 70 * Math.sin(s * Math.PI), up = 46 * hop(t, k1 - .05), tag = cl((t - k2 + .1) / .2) * (.8 + .2 * sin(t, 1.4));
    const back = wall(c, 640, 7, 120) + R(-80, 1396, 1240, 12, 0, p.deep) + T(530, 832, '؟', 310, GOLD, 'middle', 700, `transform="rotate(${(5 * sin(t, .4)).toFixed(2)} 530 740)"`);
    const one = (x: number, sg: number) => G(x, 1396, twin(c, 'whistle', lerp(-1, 1, s), -.55, up, tag) + [0, 1].map((j) => { const z = (t * .5 + j * .5) % 1; return G(sg * (176 + 24 * z) + 14, -500 - 190 * z, tune(WH), 1, 12 * Math.sin(z * 6), Math.sin(z * Math.PI)); }).join(''));
    return back + one(X[1], -1) + one(X[0], 1) + glass(c, lx, ly, 166, lerp(40, -40, s), 1.42, back + X.filter((x) => Math.abs(x - lx) < 330).map((x) => one(x, x > 540 ? 1 : -1)).join('')); },
  /* دولاب حظ محوره صفحة بلا وجه، والمؤشر يرجف بين كلمتين */
  mystery: (c) => { const {t, p} = c, w = c.at('الله', 1.9), x = 382, y = 1008, r = 296, T1 = w + .3, k = cl((t + .3) / (T1 + .3)), rest = Math.max(0, t - T1), sh = rest > 0 ? (2.4 + 4 * Math.exp(-rest * 1.4)) * Math.sin(rest * 9) : 0, a = -640 * (1 - k) ** 3 + sh, wob = rest > 0 ? 2.2 * Math.sin(t * 13) : 0, dz = (t * .7) % 1;
    const pt = (q: number, d: number) => `${(q * Math.sin(d * Math.PI / 180)).toFixed(1)} ${(-q * Math.cos(d * Math.PI / 180)).toFixed(1)}`;
    let o = O(560, 1398, 460, 15, p.soft, 'opacity=".4"') + P(`M${x} ${y} L${x - 186} 1370 M${x} ${y} L${x + 186} 1370`, p.ink, 34);
    o += G(x, y, C(0, 0, r + 26, p.ink) + G(0, 0, Array.from({length: 6}, (_, i) => D(`M0 0 L${pt(r, i * 60)} A${r} ${r} 0 0 1 ${pt(r, i * 60 + 60)}Z`, i % 2 ? p.pop : p.vivid) + G(0, 0, T(0, -r * .65, i % 2 ? 'تقليد؟' : 'أصلي؟', 74, i % 2 ? p.ink : WH), 1, i * 60 + 30)).join('') + Array.from({length: 12}, (_, i) => G(0, 0, C(0, -r - 12, 9, GOLD), 1, i * 30)).join(''), 1, a));
    o += G(x, y, C(0, 0, 112, WH) + C(0, 0, 98, p.soft) + `<defs><clipPath id="sch"><circle r="98"/></clipPath></defs><g clip-path="url(#sch)">` + D('M-84 110 C-84 24 84 24 84 110Z', p.deep) + '</g>' + C(0, -16, 47, p.deep) + T(0, 8, '؟', 70, WH));
    o += G(x, y - r - 50, D('M-30 -6 Q0 -34 30 -6 L0 82Z', RED, `stroke="${WH}" stroke-width="8" stroke-linejoin="round"`) + C(0, -1, 11, WH), 1, k < 1 ? -16 * Math.abs(Math.sin(a * .105)) : -sh * 2.6);
    o += girl(c, 862 + wob * .5, 1031, 2.2, 'worry', [-1, 1].map((q) => P(`M${q * 42} -6 L${q * 62} 46 L${q * 33} 38`, MAG, 21)).join('') + luck(-27, 42, .56, -7 + wob, true) + luck(27, 42, .56, 7 - wob) + drop(46, -112 + 22 * dz, .46, p.pop, 1 - dz ** 3));
    return o + chip(x, 1350, 'صفحة ما بتعرفيها', p.ink, WH, 54, b(t, .1, .4), 20); },
  /* علبة واحدة بين إيدين، وثلاث إشارات تنزل عليها مع الكلام */
  threecheck: (c) => { const {t, p} = c, a1 = c.at('مختوم', .9), a2 = c.at('تاريخ|صلاحي', 2.2), a3 = c.at('وكيل', 3.7), lk = io(t, a2 - .3, .3), l3 = io(t, a3 - .3, .3), lx = lerp(.75 * lk, -.75, l3), ly = lerp(-.85, .9, lk);
    const slot = (x: number, y: number, r: number, a: number) => t < a - .16 ? C(x, y, r, 'none', `stroke="${WH}" stroke-width="8" stroke-dasharray="22 18" opacity=".75"`) : '';
    const arm = D('M430 -96 L760 -56 V150 L424 112Z', MAG) + D('M398 -106 L452 -100 L446 120 L392 112Z', WH) + D('M296 -92 Q356 -132 414 -104 L406 104 Q340 118 296 76Z', SKIN), thumb = P('M362 6 L276 -34', SKIN, 58) + O(266, -40, 17, 14, MAG, 'transform="rotate(25 266 -40)"');
    const cale = R(-124, -112, 248, 236, 24, WH) + D('M-124 -30 V-88 q0 -24 24 -24 H100 q24 0 24 24 V-30Z', p.vivid) + T(0, -50, 'الصلاحية', 54, WH) + [-66, 66].map((q) => R(q - 9, -134, 18, 40, 9, p.soft)).join('') + Array.from({length: 8}, (_, i) => R(-100 + (i % 4) * 52, -8 + Math.floor(i / 4) * 58, 44, 44, 9, i === 5 ? GREEN : p.soft, i === 5 ? '' : 'opacity=".5"')).join('');
    const agent = C(0, 0, 126, WH) + C(0, 0, 112, 'none', `stroke="${MAG}" stroke-width="10"`) + C(0, 0, 93, 'none', `stroke="${MAG}" stroke-width="4"`) + T(0, 23, 'الوكيل', 68, MAG) + G(0, -58, star5(16, MAG)) + G(0, 62, star5(16, MAG));
    const seal = seal18(98, GOLD) + C(0, 0, 72, 'none', `stroke="${WH}" stroke-width="6"`) + R(-172, -46, 344, 92, 16, WH) + T(0, 24, c.at('مختومة', -1) < 0 ? 'مختوم' : 'مختومة', 74, p.vivid);
    const land = (x: number, y: number, a: number, s: string, r: number) => t > a - .16 ? G(x, y, s, lerp(1.7, 1, e(t, a - .16, .22)), r, cl((t - a + .16) * 9)) : '';
    const body = G(0, 330, carton(c, 616, 660)) + slot(0, -246, 92, a1) + slot(152, 178, 112, a2) + slot(-152, 178, 112, a3) + G(0, -76, mug(c, t > a3 + .3 ? 'smile' : 'calm', lx, ly), .95) + land(0, -246, a1, seal, -3) + land(154, 182, a2, cale, 0) + land(-154, 180, a3, agent, -10) + check(172, -302, 52, b(t, a1 + .18, .35)) + check(280, 296, 52, b(t, a2 + .18, .35)) + check(-262, 284, 52, b(t, a3 + .1, .3));
    return C(540, 1034, 436, p.soft, 'opacity=".16"') + G(540, 1046 + 10 * (hop(t, a1, .25) + hop(t, a2, .25) + hop(t, a3, .25)), arm + flip(`<g transform="translate(-26 0)">${arm}</g>`) + body + thumb + flip(`<g transform="translate(-26 0)">${thumb}</g>`), 1, 2 * sin(t, .28)); },
  /* شريط واحد يطوّق المتجر: من الماركة أو من وكيلها، ومنه لباب البيت */
  chain: (c) => { const {t, p} = c, a1 = c.at('مارك', 2.3), a2 = c.at('وكيل', 3.4), K = p.ink, right = 'M722 884 H910 C1056 884 1056 1070 910 1070 H800', left = 'M722 884 H230 C12 884 12 1070 230 1070 H540', fromAgent = 'M200 884 H230 C12 884 12 1070 230 1070 H540', out = 'M600 1372 H190';
    const house = (x: number, w: number, w0: string, roof: string, name: string, a: number) => { const on1 = t > a - .1; return G(x, 862, R(-w / 2, -164, w, 164, 6, w0) + roof + R(-w / 2 + 16, -150, w - 32, 86, 14, on1 ? WH : p.soft) + T(0, -86, name, 64, on1 ? p.vivid : K) + R(-32, -50, 64, 50, 6, on1 ? GOLD : K) + [-1, 1].map((q) => R(q * w * .32 - 27, -50, 54, 32, 6, on1 ? GOLD : K)).join(''), 1 + .09 * hop(t, a - .1, .4)); };
    const ride = (d: string, a: number, n: number, k0: number) => Array.from({length: n}, (_, i) => { const k = k0 + Math.max(0, t - a) / 1.3 - i * .48; if (k <= 0 || k >= 1) return ''; const q = on(d, k); return G(q.x, q.y - 20 - (t < a ? 8 * Math.abs(sin(t, .9, k0 * 9)) : 0), carton(c, 100, 126, G(0, -62, mug(c, 'smile', 0, 0), .4)), 1, t < a ? 0 : 4 * Math.sin(k * 16) * (1 - k)); }).join('');
    const st = ['serum', 'jar', 'tube'], cs = [p.pop, MAG, p.soft], go = io(t, Math.min(a1 + .75, c.d - 1.15), .75), all = [left, right, out];
    let o = all.map((d) => P(d, p.soft, 50)).join('') + PD(left, MAG, 50, io(t, a2 - .35, .8)) + PD(right, MAG, 50, io(t, a1 - .1, .8)) + PD(out, MAG, 50, io(t, a1 + .55, .45)) + all.map((d) => P(d, WH, 8, `stroke-dasharray="2 40" stroke-dashoffset="${(-t * 70).toFixed(1)}"`)).join('') + ride(right, a1, 7, .39) + ride(fromAgent, a2, 5, .2);
    o += house(722, 326, p.vivid, D('M-196 -160 L0 -232 L196 -160Z', MAG) + G(0, -186, star5(19, GOLD)), 'الماركة', a1) + house(318, 300, p.pop, R(-162, -182, 324, 26, 8, K) + G(0, -190, seal18(36, GOLD) + P('M-15 0 L-4 11 L16 -11', WH, 8)), 'وكيلها', a2);
    o += G(190, 1396, D('M-140 -214 L0 -300 L140 -214Z', p.vivid) + R(-114, -216, 228, 216, 0, p.soft) + R(-66, -196, 132, 196, 10, CREAM) + girl(c, 0, -98 - 14 * hop(t, a1 + 1.4, .4), .58, go > .9 ? 'glad' : 'worry', '', 1)) + (go > 0 ? G(lerp(600, 312, go), 1390, carton(c, 96, 134, G(0, -66, mug(c, 'smile', 0, 0), .39))) : '');
    return o + G(706, 1004, front(c, 460, 392, 1, R(-230, 60, 460, 332, 0, CREAM) + [0, 1].map((r) => R(-206, 206 + r * 124, 412, 10, 0, WOOD) + [0, 1, 2].map((i) => G(-128 + i * 128, 206 + r * 124 - 52, pot[st[(i + r) % 3]](cs[(i + r) % 3], p.vivid), .52)).join('')).join(''), '', MAG, p.vivid)) + G(706, 1004, R(-252, -100, 504, 108, 20, p.vivid) + T(0, -26, 'سوريا كوزمتكس', 66, WH)); },
  /* متجر صغير يفتح جناحين: كل جناح عائلة، والفيتامينات راس الفراشة */
  wings: (c) => { const {t, p} = c, A = [c.at('بشر', .4), c.at('شعر', 1), c.at('مكياج', 1.6), c.at('عطور|عطر', 2.2), c.at('فيتامين', 2.8)], z = c.at('كل', 3.6), K = p.ink, fl = 1 - .03 * (1 + sin(t, .55)) - .15 * hop(t, z, .5) - .12 * hop(t, z + .5, .45);
    const up = 'M30 0 C60 -190 170 -424 368 -434 C474 -438 494 -320 462 -206 C432 -96 330 6 30 40Z', dn = 'M30 50 C190 26 350 46 396 132 C432 214 358 366 246 374 C150 378 66 250 30 116Z';
    const wing = (i: number, art: string, name: string, tx: number, ty: number) => { const sg = i % 2 ? -1 : 1, d = i < 2 ? up : dn, k = b(t, A[i] - .14, .45), m = (s: string) => sg < 0 ? flip(s) : s; return `<g transform="scale(${fl.toFixed(3)} 1)">` + m(P(d, p.soft, 8, 'stroke-dasharray="18 20" opacity=".6"')) + G(0, 0, m(D(d, p.light, `stroke="${i < 2 ? p.pop : MAG}" stroke-width="30" stroke-linejoin="round"`) + P(d, WH, 8, 'stroke-dasharray="1 38"')) + art + T(sg * tx, ty, name, 62, K), Math.max(0, k), (1 - Math.min(1, k)) * -34 * sg) + '</g>'; };
    const g = (n: string, x: number, y: number, s: number, r: number, q: string, d?: string) => G(x, y, pot[n](q, d), s, r + 1.6 * sin(t, .5, x));
    let o = O(540, 1398, 300, 15, p.deep);
    o += G(540, 1006 + 9 * sin(t, .45), wing(0, g('tube', 392, -288, 1.02, 9, MAG, p.vivid) + g('serum', 276, -280, 1.12, -4, p.pop) + g('jar', 172, -88, .76, 0, p.soft, p.vivid), 'بشرة', 312, -98)
      + wing(1, g('wash', -384, -274, 1.12, 5, MAG, p.vivid) + G(-262, -272, comb(p.vivid), .92, -62) + g('wash', -186, -112, .84, 0, p.pop, p.vivid), 'شعر', 304, -98)
      + wing(2, g('lip', 168, 160, .92, 6, MAG) + g('compact', 262, 150, .92, 0, p.vivid) + g('wand', 350, 160, .82, 12, p.pop), 'مكياج', 240, 330) + wing(3, g('scent', -176, 156, .98, -4, p.soft) + g('scent', -304, 156, .98, 6, p.pop), 'عطور', 240, 330)
      + P('M-22 -190 C-26 -260 -70 -310 -112 -290 M22 -190 C26 -260 70 -310 112 -290', WH, 11) + C(-114, -288, 15, GOLD) + C(114, -288, 15, GOLD) + G(0, -26 - 100 * (1 + .1 * hop(t, A[4] - .1, .4)), vita(c, b(t, A[4] - .1, .4)), 1 + .1 * hop(t, A[4] - .1, .4)) + chip(0, -374, 'فيتامينات', GOLD, K, 54, b(t, A[4], .4), 22)
      + R(-108, -20, 216, 394, 10, WH) + T(0, 134, 'متجر', 74, p.vivid) + T(0, 214, 'واحد', 74, p.vivid) + D('M-40 374 V286 a40 40 0 0 1 80 0 V374Z', p.vivid) + C(20, 316, 7, GOLD) + [0, 1, 2, 3, 4].map((i) => D(`M${-120 + i * 48} -26 h48 V34 a24 20 0 0 1 -48 0Z`, i % 2 ? WH : MAG)).join('') + R(-128, -38, 256, 22, 8, p.pop) + R(-118, 372, 236, 16, 6, p.pop));
    return o; },
  /* إيد بإيد: الطلب بيوصل، والمصاري بتنتقل بنفس اللحظة، والياسمين على الباب */
  doorpay: (c) => { const {t, p} = c, a = cl(c.at('طلب', 1.2), .7, Math.max(.7, c.d - 1.4)), K = p.ink, w = io(t, -.45, a + .4), wk = w < .98 ? 1 : 0, ex = io(t, a - .05, .5), cx = lerp(1170, 752, w), hx = 306, gy = 1108, cy = 1078, bob = wk * 9 * Math.abs(sin(t, 1.7));
    const vine = 'M34 742 C70 640 210 604 356 628 S600 690 760 640 S960 628 1050 690';
    let o = O(540, 1396, 480, 18, p.soft, 'opacity=".45"') + R(64, 652, 420, 744, 20, p.vivid) + R(98, 686, 352, 710, 8, CREAM) + D('M98 686 L176 724 V1412 L98 1396Z', p.soft) + C(158, 1070, 10, GOLD);
    o += P(vine, GREEN, 13) + Array.from({length: 15}, (_, i) => { const q = on(vine, .03 + i * .067), up = i % 2 ? 1 : -1; return leaf(q.x, q.y, .86 + .2 * ((i * 7) % 3) / 2, q.a + up * (58 + 5 * sin(t, .4, i))); }).join('') + Array.from({length: 9}, (_, i) => { const q = on(vine, .06 + i * .11); return G(q.x, q.y + (i % 2 ? 22 : -14), jas(30 + (i % 3) * 5, p.soft), b(t, -.2 + i * .05, .4), 8 * sin(t, .3, i) + i * 20); }).join('');
    o += [0, 1, 2].map((i) => { const z = (t * .28 + i * .37) % 1; return G(560 + i * 170 + 26 * Math.sin(z * 9 + i), 700 + 600 * z, jas(17, p.soft), 1, z * 220, .95 * Math.sin(z * Math.PI)); }).join('');
    const hd = (x: number, y: number) => C(x, y, 13, SKIN), h1 = [lerp(102, 86, ex), lerp(-8, 62, ex)], h2 = [lerp(-94, -84, ex), lerp(56, 4, ex)];
    o += girl(c, hx, gy, 1.74, 'glad', P(`M42 -4 L72 40 L${h1[0]} ${h1[1]}`, MAG, 21) + P('M-42 -4 L-62 40 L-40 66', MAG, 21) + hd(-36, 66) + hd(h1[0] + 4, h1[1] - 6));
    o += person(cx, cy, 1.92, p.pop, t, wk, '', K) + G(cx, cy - bob, D('M-40 -78 C-40 -128 40 -128 40 -78Z', p.vivid) + R(-72, -86, 76, 15, 7, p.vivid) + P('M-26 -62 q7 -9 14 0 M4 -62 q7 -9 14 0', K, 4.4) + P('M-18 -46 q10 9 20 0', K, 4.4) + P(`M-42 8 L-62 48 L${h2[0]} ${h2[1]}`, p.pop, 22) + hd(h2[0] - 4, h2[1]), 1.92);
    o += box(lerp(cx - 176, hx + 128, ex), lerp(1176 - bob, 1206, ex) + 34 * Math.sin(ex * Math.PI), 1.04) + note(lerp(hx + 196, cx - 170, ex), lerp(1062, 1062, ex) - 96 * Math.sin(ex * Math.PI), 1.1, -8 + 16 * ex + 3 * sin(t, .6));
    return o + check(574, 800, 66, b(t, a + .5, .35)); },
  /* الاثنان بيقولوا «أصلي»، بس وحدة بس عندها جواب «من وين» */
  reveal: (c) => { const {t, p} = c, q = c.at('أصلي', 1.9), a = c.at('اسألي|إسألي', 2.9), w = c.at('وين', a + .5), z = c.at('سوريا', w + .5), k = io(t, a - .15, .55), say = t < a - .1 ? b(t, q - .1, .35) : 1 - e(t, a - .1, .2), wd = t > w + .05;
    // الجواز: غلاف مغلق، ثم صفحتان. المرساة مركزه
    const pass = (inner: string) => k < .5 ? `<g transform="scale(${(1 - k * 1.6).toFixed(3)} 1)">` + R(-122, -138, 244, 276, 22, p.vivid, `stroke="${WH}" stroke-width="7"`) + C(0, -36, 60, 'none', `stroke="${GOLD}" stroke-width="7"`) + G(0, -36, star5(30, GOLD)) + T(0, 94, 'جواز سفر', 56, GOLD) + '</g>' : `<g transform="scale(${lerp(.2, 1, e(k, .5, .5)).toFixed(3)} 1)">` + R(-266, -138, 532, 276, 24, p.vivid, `stroke="${WH}" stroke-width="7"`) + R(-248, -122, 246, 244, 12, WH) + R(2, -122, 246, 244, 12, WH) + [-226, 24].map((x) => [-88, -44, 0, 44, 88].map((y) => R(x, y - 3, 202, 6, 3, p.soft, 'opacity=".4"')).join('')).join('') + inner + '</g>';
    const hold = (x: number) => C(-x, 40, 25, WH, `stroke="${p.soft}" stroke-width="6"`) + C(x, 40, 25, WH, `stroke="${p.soft}" stroke-width="6"`), hw = k < .5 ? 124 : lerp(60, 262, e(k, .5, .5));
    const s1 = lerp(.9, 1.06, k), s2 = lerp(.9, .8, k), x1 = lerp(788, 740, k), x2 = lerp(262, 226, k), sm = q < a && t > q - .1 && t < a ? 'smile' : 'calm';
    const bad = G(x2, 1282, twin(c, k > .5 ? 'sweat' : sm, k > .5 ? .9 : 0, k > .5 ? .15 : 0, 22 * hop(t, q - .1)) + G(0, lerp(-160, -172, k), pass(T(0, 74, '؟', 230, RED)) + hold(hw), lerp(1, .84, k)) + (k > .5 ? [[-176, -560, 1.3, 0], [226, -520, 1.5, .4], [-196, -430, 1, .7]].map(([dx, dy, ds, ph]) => { const v = (t * .8 + ph) % 1; return drop(dx + Math.sign(dx) * 14 * v, dy + 46 * v, ds, p.pop, 1 - v ** 3); }).join('') : ''), s2);
    const good = G(x1, 1282, twin(c, wd ? 'smile' : k > .5 ? 'calm' : sm, 0, k > .5 ? .5 : 0, 22 * hop(t, q - .1)) + G(0, -160, pass(visa(76, -60, 'من الماركة', MAG, cl((t - w + .1) / .22), -4, 310) + visa(-78, 62, 'من الوكيل', p.vivid, cl((t - w - .2) / .22), 3, 296)) + hold(hw)), s1);
    return wall(c, 610, 6, 112) + R(0, 1282, 1080, 10, 0, p.deep) + bad + good + (say > 0 ? bubble(x2, 636, 'أصلي!', WH, p.vivid, 1, say, 62) + bubble(x1, 636, 'أصلي!', WH, p.vivid, -1, say, 62) : '') + check(986, 866, 54, b(t, z, .4)); },
};
