/* مشاهد «البيعة الثانية» من ٢ إلى ٧: البيعة ما تخلص عند الدفع. الأبطال من dresskit.ts أنفسهم: الزبونة وصاحب المتجر وفستان العرس.
   كل مشهد يُرسم باتجاه العربية، والإنجليزية تعكسه كاملاً، والنصّ خارج العكس. رسم توضيحي لا صورة شاشة، ولا رقم فيه ولا وعد. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, on, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {bell, truck, spark} from './gear';
import {WH, HAIR, TAN, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, X, over, torso, palm} from './folk';
import {cast, traits, visage, bustier, her, gown, hanger, purse, desk, owner, head, sole, type Gaze, type Gown, type Hands, type She} from './dresskit';
type Sc = (c: Ctx) => string;
const Q = [-1, 1], f1 = (n: number) => n.toFixed(1);
/** المشهد كله معكوساً في النسخة الإنجليزية. */
const flip = (c: Ctx, s: string) => c.en ? `<g transform="translate(1080 0) scale(-1 1)">${s}</g>` : s;
/** المشهد يُعكس كاملاً مرّة واحدة، فمن بداخله يُرسم عربياً. */
const ar = (c: Ctx): Ctx => ({...c, en: false});
const O = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}" ${x2}/>`;
const op = (v: number) => `opacity="${cl(v).toFixed(3)}"`;
/** مجموعة بمقياسين مختلفين: للانضغاط والدوران والانعكاس. */
const M = (x: number, y: number, s: string, sx = 1, sy = sx, r = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})">${s}</g>`;
/** يبدّل ألوان رسمة جاهزة: للضيوف كي لا يلبسوا ثوب الزبونة. */
const tint = (s: string, m: [string, string][]) => { m.forEach(([a], i) => { s = s.split(a).join(`@@${i}@@`); }); m.forEach(([, z], i) => { s = s.split(`@@${i}@@`).join(z); }); return s; };
/** ضوء ناعم يذوب عند طرفه: بقعة دائرية أو مخروط نازل. المعرّف باسم اللون والقوّة فلا يتكرّر معناه. */
const halo = (x: number, y: number, r: number, q: string, k: number) => { if (k <= 0) return ''; const id = `ssh${q.slice(1)}${Math.round(cl(k) * 100)}`; return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${q}" stop-opacity="${cl(k).toFixed(3)}"/><stop offset=".45" stop-color="${q}" stop-opacity="${(cl(k) * .42).toFixed(3)}"/><stop offset="1" stop-color="${q}" stop-opacity="0"/></radialGradient></defs>` + C(x, y, r, `url(#${id})`); };
const beam = (d: string, q: string, k: number) => { if (k <= 0) return ''; const id = `ssb${q.slice(1)}${Math.round(cl(k) * 100)}`; return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${q}" stop-opacity="${cl(k).toFixed(3)}"/><stop offset="1" stop-color="${q}" stop-opacity="${(cl(k) * .1).toFixed(3)}"/></linearGradient></defs>` + D(d, `url(#${id})`); };
/** خدّان محمرّان على قماش ملوّن: أبيض ثم أحمر شفّاف، فلا لون جديد. */
const rosy = (x: number, y: number, dx: number, rx: number, ry: number) => rx <= 0 ? '' : Q.map((s) => O(x + s * dx, y, rx, ry, WH, 'opacity=".88"') + O(x + s * dx, y, rx, ry, RED, 'opacity=".42"')).join('');
const HEART = 'M0 26 C-46 -6 -30 -40 0 -16 C30 -40 46 -6 0 26Z';

/* ── المشهد ٢ · فوانيس الطريق ── */
/** زجاج فانوس: المرساة أسفله، عرضه ٢٠٠ وارتفاعه ٢٥٠. k الإضاءة، وicon حالة الطلب داخل الزجاج. */
const glass = (c: Ctx, k: number, icon: string) => { const p = c.p, off = cast(c).dk ? p.vivid : p.pop, g = 'M-54 0 L-84 -160 H84 L54 0Z', q = STEEL;
  return halo(0, -84, 236, TAPE, .56 * k) + D(g, off) + (k > 0 ? D(g, CREAM, op(k)) : '') + G(0, -78, icon, 1, 0, lerp(.34, 1, cl(k))) + P(g, q, 11) + D('M-104 -160 H104 L48 -214 H-48Z', q) + D('M-104 -160 H104 L92 -172 H-92Z', '#000', 'opacity=".16"') + R(-24, -232, 48, 22, 8, q) + C(0, -240, 13, q) + R(-66, -8, 132, 22, 9, q); };
/** حالات الطلب الثلاث، كل واحدة غرض صغير: كرتونة ملصقة، وسيارة، وبيت ببابه. المرساة المركز. */
const step3 = (c: Ctx, i: number, hop = 0) => [
  () => G(0, -8 * hop, R(-46, -28, 92, 66, 7, WOOD) + D('M-46 -28 L-34 -44 H34 L46 -28Z', KRAFT) + R(-12, -44, 24, 82, 0, TAPE) + G(24, 20, D(HEART, RED), .3)),
  () => G(2, 34, G(0, 0, truck(cast(c).dk ? c.p.vivid : c.p.pop, RED, ''), .212)),
  () => G(0, -7 * hop, R(26, -52, 14, 30, 2, BARK) + R(-43, -10, 86, 54, 3, c.p.soft) + D('M-60 -6 L0 -60 L60 -6Z', RED) + D('M-17 44 V8 a17 17 0 0 1 34 0 V44Z', WOOD) + C(9, 24, 4, WH) + R(-54, 42, 108, 10, 4, BARK)),
][i]();
/** فانوس يتدلّى من ذراع عمود معقوف: المرساة على الأرض تحت الفانوس، وdx بُعد العمود عنه، وأسفل الزجاج عند y=-488. فمن يقف تحته لا يغطّيه العمود. */
const lamp = (c: Ctx, dx: number, k: number, icon: string, s = 1) => beam('M-42 -486 H42 L170 0 H-170Z', CREAM, .46 * k) + (k > 0 ? O(0, 0, 176, 23, CREAM, op(.32 * k)) : '') + P(`M${dx} -20 V-640 Q${dx} -712 ${dx - 74} -712 H42 Q0 -712 0 -676`, LEAD, 15) + D(`M${dx - 32} 0 L${dx - 20} -40 H${dx + 20} L${dx + 32} 0Z`, LEAD) + R(dx - 18, -250, 36, 13, 6, LEAD) + R(dx - 15, -640, 30, 12, 6, LEAD) + G(0, -488, glass(c, k, icon), s);
/** كرتونة الطلب ماشية على رجليها القصيرتين، والفستان على علّاقته الخشب واقف فيها: المرساة على الأرض، وطولها ٥٧٠، ونصف عرضها ١٩٠. ph طور الخطوة، وwalk قوّتها. */
const parcel = (c: Ctx, t: number, {ph = 0, walk = 0, ...o}: Gown & {ph?: number; walk?: number} = {}) => { const L = 60, H = 168, w = 144, y = -L - H - walk * 8 * Math.abs(Math.sin(ph)), sway = walk * 2.2 * Math.sin(ph);
  const leg = (s: number) => { const q = ph + (s > 0 ? Math.PI : 0), a = walk * 26 * Math.sin(q), up = walk * 17 * Math.max(0, Math.cos(q)); return P(`M${s * 72} ${y + H - 8} L${f1(s * 72 + a)} ${f1(-22 - up)}`, BARK, 27) + M(s * 72 + a, -up, D('M-46 0 V-12 C-46 -32 -24 -34 -10 -42 H16 Q25 -42 25 -32 V0Z', RED) + P('M-16 -34 l8 9 M-4 -38 l8 9', WH, 4) + R(-49, -10, 77, 11, 5, WH), 1, 1, a * .25); };
  return leg(1) + leg(-1) + G(0, 0, D(`M${-w} ${y} L${-w + 26} ${y - 32} H${w - 26} L${w} ${y}Z`, BARK) + G(0, y - 326, gown(c, t, {face: true, ...o}), .74) + D(`M${-w} ${y} L${-w - 46} ${y + 28} L${-w - 36} ${y + 52} L${-w} ${y + 28}Z M${w} ${y} L${w + 46} ${y + 28} L${w + 36} ${y + 52} L${w} ${y + 28}Z`, KRAFT)
    + R(-w, y, 2 * w, H, 12, WOOD) + R(w - 38, y, 38, H, 12, KRAFT) + D(`M${-w} ${y} H${w} L${w + 11} ${y + 42} H${-w - 11}Z`, TAPE) + P(`M${-w - 9} ${y + 43} H${w + 9}`, BARK, 5, 'opacity=".45"') + R(-24, y + 43, 48, 48, 0, TAPE) + D(`M-24 ${y + 91} l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10Z`, TAPE) + R(-116, y + 100, 92, 54, 8, WH) + G(-93, y + 129, D(HEART, RED), .42) + R(-72, y + 116, 38, 8, 4, LEAD) + R(-72, y + 132, 28, 8, 4, ASH), 1, sway); };
/** ناظورها: المرساة وسطه، عرضه ١٩٠. glint لمعة العدستين. */
const binos = (c: Ctx, glint = 0) => { const k = cast(c).dk ? c.p.ink : HAIR; return R(-22, -24, 44, 40, 10, k) + Q.map((s) => R(s * 50 - 40, -44, 80, 74, 20, k) + C(s * 50, 0, 46, k) + C(s * 50, 0, 38, GOLD) + C(s * 50, 0, 29, STEEL) + (glint > 0 ? C(s * 50, 0, 29, CREAM, op(glint)) : '') + P(`M${s * 50 - 16} -8 a18 18 0 0 1 12 -13`, WH, 6)).join(''); };

/* ── المشهد ٣ · الشال يروّح لحاله ── */
/** الشال الأخضر المثلّث بشراشيبه: المرساة رأسه السفلي، وطوله ٣٤٠، وعرضه ٢٦٠، ووجهه عند y=-190. ends طرفاه [يسار، يمين] يدان من القماش نفسه، وblush خجله. key اسم فريد لقصّه. */
const shawl = (t: number, g: Gaze, ends: Hands, blush: number, key: string) => { const body = 'M-132 -274 C-94 -302 -46 -340 0 -340 C46 -340 94 -302 132 -274 Q86 -108 13 2 Q0 18 -13 2 Q-86 -108 -132 -274Z', dk = 'opacity=".17"', tuft = (x: number, y: number, dx: number, dy: number) => P(`M${f1(x)} ${f1(y)} l${f1(dx)} ${f1(dy)}`, GREEN, 8) + C(x, y, 4.6, CREAM);
  const end = (i: number) => { const s = i ? 1 : -1, [x, h] = ends[i], A = [s * 104, -270], B = [s * 146 + (x - s * 128) * .34, (h - 270) / 2 + 20], n = 9, w = (u: number) => lerp(66, 30, u), pt = (u: number) => [0, 1].map((j) => (1 - u) ** 2 * A[j] + 2 * u * (1 - u) * B[j] + u * u * [x, h][j]), nr = (u: number) => { const d = [0, 1].map((j) => 2 * (1 - u) * (B[j] - A[j]) + 2 * u * ([x, h][j] - B[j])), l = Math.hypot(d[0], d[1]) || 1; return [-d[1] / l, d[0] / l, d[0] / l, d[1] / l]; };
    const side = (q: number, u0 = 0, u1 = 1) => Array.from({length: n}, (_, k) => { const u = lerp(u0, u1, k / (n - 1)), [a, b] = pt(u), [nx, ny] = nr(u); return `${f1(a + q * nx * w(u) / 2)} ${f1(b + q * ny * w(u) / 2)}`; }), band = (u0: number, u1: number) => `M${side(1, u0, u1).join(' L')} L${side(-1, u0, u1).reverse().join(' L')}Z`, low = nr(.6)[1] > 0 ? 1 : -1, [ex, ey] = pt(1), [mx, my, tx, ty] = nr(1);
    return [.4, .54, .68, .82].map((u, k) => { const [a, b] = pt(u), [nx, ny] = nr(u), v = Math.abs(ny) > .35 ? 1 : 0; return v ? tuft(a + low * nx * w(u) / 2, b + low * ny * w(u) / 2, 2 * sin(t, .8, k), 26) : ''; }).join('') + [-1, 0, 1].map((k) => tuft(ex + k * mx * 11, ey + k * my * 11, tx * 24 + k * mx * 5, ty * 24 + k * my * 5 + 8)).join('') + D(band(0, 1), GREEN) + D(band(.34, .5), '#000', dk) + D(band(.7, .86), '#000', dk) + P(`M${Array.from({length: n}, (_, k) => pt(k / (n - 1)).map(f1).join(' ')).join(' L')}`, CREAM, 4.5); };
  const hem = (s: number) => Array.from({length: 9}, (_, i) => { const u = .1 + i * .107, x = (1 - u) ** 2 * 132 + 2 * u * (1 - u) * 86 + u * u * 13, y = (1 - u) ** 2 * -274 + 2 * u * (1 - u) * -108 + u * u * 2; return tuft(s * x, y - 2, s * 7 + 3 * sin(t, .8, i), 32); }).join('');
  return hem(-1) + hem(1) + tuft(0, 8, 3 * sin(t, .8), 34) + end(0) + end(1) + `<clipPath id="${key}"><path d="${body}"/></clipPath>` + D(body, GREEN) + `<g clip-path="url(#${key})">` + [-88, 0, 88].map((x) => R(x - 14, -360, 28, 380, 0, '#000', dk)).join('') + [-268, -84].map((h) => R(-140, h - 14, 280, 28, 0, '#000', dk)).join('') + [-46, 46].map((x) => P(`M${x} -360 V20`, CREAM, 5)).join('') + P('M-140 -52 H140 M-140 -300 H140', CREAM, 5) + '</g>'
    + O(0, -190, 76, 62, GREEN) + rosy((g.look || 0) * 14, -168, 50, 19 * blush, 14 * blush) + G(0, -192, traits(t, g, WH), 1.02); };
/** كرتونة الطلب نفسها ترجع تاكسي: المرساة على الأرض، ومقدّمتها لليسار، عرضها ٣٦٠. k من ٠ كرتونة على الأرض إلى ١ تاكسي بدواليب ولوحة، وdoor فتح الباب، وroll دوران العجلات، وin1 راكبها. */
const cab = (c: Ctx, k: number, door: number, roll: number, in1: string) => { const p = c.p, a = door * 2.15, hx = -34, ww = 124 * Math.cos(a), z = 30 * Math.sin(a), q = cl(k), dy = 50 * (1 - k), wheel = (x: number) => k <= 0 ? '' : G(x, -38 * Math.min(1, k), C(0, 0, 40, HAIR) + C(0, 0, 19, STEEL) + P('M0 -15 V15 M-15 0 H15', HAIR, 5), k, -roll);
  const body = D('M-178 -240 L-150 -276 H150 L178 -240Z', BARK) + (q < 1 ? D('M-140 -236 L-116 -286 L-78 -262 L-44 -302 L-6 -266 L38 -298 L70 -262 L112 -284 L140 -236Z', WH, op(1 - q)) + D('M-140 -236 L-100 -262 L-62 -240 L-20 -272 L24 -242 L74 -268 L140 -236Z', TAPE, op(1 - q)) : '') + in1 + R(-178, -240, 356, 190, 14, WOOD) + R(130, -240, 48, 190, 14, KRAFT) + D('M-178 -240 L-228 -206 L-214 -184 L-178 -208Z M178 -240 L228 -206 L214 -184 L178 -208Z', KRAFT) + R(-178, -240, 356, 26, 10, TAPE)
    + (q < 1 ? `<g ${op(1 - q)}>` + R(-150, -170, 104, 66, 8, WH) + G(-124, -134, D(HEART, RED), .5) + R(-98, -152, 40, 9, 4, LEAD) + R(-98, -132, 28, 9, 4, ASH) + R(-22, -240, 46, 74, 0, TAPE) + D('M-22 -166 l7.7 10 l7.7 -10 l7.7 10 l7.7 -10 l7.7 10 l7.5 -10Z', TAPE) + '</g>' : '')
    + (q > 0 ? `<g ${op(q * 1.6)}>` + Array.from({length: 16}, (_, i) => R(-176 + i * 22, i % 2 ? -98 : -116, 22, 18, 0, p.ink) + R(-176 + i * 22, i % 2 ? -116 : -98, 22, 18, 0, WH)).join('')
    + (door > .02 ? R(hx, -206, 124, 148, 8, HAIR) + R(hx + 7, -199, 110, 134, 5, CREAM) + R(hx + 20, -122, 84, 57, 12, RED) + R(hx + 20, -168, 84, 60, 14, RED) : '') + D(`M${hx} -206 L${f1(hx + ww)} ${f1(-206 - z)} V${f1(-58 + z)} L${hx} -58Z`, door > .02 ? TAPE : WOOD, `stroke="${BARK}" stroke-width="7" stroke-linejoin="round"`) + (Math.cos(a) > .1 ? D(`M${f1(hx + ww * .16)} ${f1(-190 - z * .2)} L${f1(hx + ww * .84)} ${f1(-190 - z * .8)} V-140 L${f1(hx + ww * .16)} -140Z`, CREAM) + R(hx + ww * .72, -128, 18, 8, 4, GOLD) : '')
    + '</g>' + G(0, -61, R(-200, -11, 400, 22, 10, p.ink), q) + G(-176, -140, O(0, 0, 13, 20, GOLD) + O(-2, 0, 7, 13, WH), k) : '');
  return G(0, dy, body) + wheel(-108) + wheel(108)
    + (k > 0 ? G(-140, dy - 240, R(-5, -26, 10, 28, 0, LEAD) + R(-54, -80, 108, 58, 16, GOLD) + R(-54, -80, 108, 58, 16, 'none', `stroke="${p.ink}" stroke-width="7"`) + P('M-12 -62 H18 a12 12 0 0 1 0 24 H-14', p.ink, 9) + D('M-36 -62 L-10 -78 V-46Z', p.ink), k) : ''); };

/* ── المشهد ٤ · العرس وقف ── */
/** الزبونة نفسها والفستان عليها: قدماها على المرساة وطولها ٥٥٠، ووجه الفستان على تنّورته. hands كفّاها، وdress ملامح الفستان، وblush خجله. */
const wearer = (c: Ctx, t: number, o: Gaze & {hands: Hands; dress: Gaze; blush?: number; sway?: number; held?: string}) => { const q = cast(c), z = .96, g = gown(c, t, {hang: false, face: true, sway: o.sway ?? 1, ...o.dress}), body = g.slice(g.indexOf('<path d="M-60 236')), bl = o.blush || 0;
  const arm = ([x, y]: [number, number], i: number, part: number) => { const s = i ? 1 : -1, cx = s * 124 + (x - s * 112) * .3, cy = (y - 346) / 2 + 36, l = Math.hypot(x - cx, y - cy) || 1, ux = (x - cx) / l, uy = (y - cy) / l, w = `M${s * 70} -346 Q${f1(cx)} ${f1(cy)} ${f1(x)} ${f1(y)}`; return part ? C(x, y, 24.5, SKIN) : P(w, '#000', 50, 'opacity=".16"') + P(w, RED, 43) + P(`M${f1(x - ux * 22 - uy * 20)} ${f1(y - uy * 22 + ux * 20)} L${f1(x - ux * 22 + uy * 20)} ${f1(y - uy * 22 - ux * 20)}`, GOLD, 13); };
  const wrap = D('M-106 52 C-150 110 -164 152 -150 196 C-60 246 64 244 150 196 C164 152 150 110 106 52Z', q.scarf) + D('M-104 74 C-60 128 62 130 106 74 C112 92 114 104 114 116 C60 160 -62 158 -114 116 C-113 100 -110 88 -104 74Z', '#000', 'opacity=".1"') + P('M96 130 C40 176 -40 196 -120 192', '#000', 7, 'opacity=".13"') + P('M-104 128 C-70 160 -30 174 10 178', '#000', 6, 'opacity=".1"');
  return Q.map((s) => G(s * 34, -4, D('M-27 6 C-30 -22 24 -22 28 6Z', GOLD))).join('') + G(0, -480, body + rosy((o.dress.look || 0) * 14, 358, 50, 17 * bl, 12 * bl), z) + o.hands.map((h, i) => arm(h, i, 0)).join('') + G(0, -462, wrap, .56) + (o.held || '') + o.hands.map((h, i) => arm(h, i, 1)).join('') + G(0, -462, visage(c, t, o), .56); };
/** ضيفة بثوب وحجاب غير ثوب الزبونة: نفس رسم الزبونة بألوان أخرى. */
const guest = (c: Ctx, t: number, o: She, robe: string, scarf: string) => { const q = cast(c); return tint(her(c, t, o), [[GOLD, scarf], [q.robe, robe]]); };
/** عقد أضواء العرس بين نقطتين: sag ارتخاؤه، وk سطوعه، وon1 من ٠ لمبات مطفية إلى ١ مضاءة. */
const bulbs = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number, t: number, k: number, cols: string[], on1 = 1) => P(`M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + 2 * sag} ${x1} ${y1}`, STEEL, 6) + Array.from({length: n}, (_, i) => { const u = (i + .5) / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u) + 4 * sag * u * (1 - u), l = k * (.7 + .3 * sin(t, .9, i * 1.9)), q = cols[i % cols.length], d = `M${f1(x - 13)} ${f1(y + 16)} H${f1(x + 13)} C${f1(x + 26)} ${f1(y + 40)} ${f1(x + 12)} ${f1(y + 58)} ${f1(x)} ${f1(y + 58)} C${f1(x - 12)} ${f1(y + 58)} ${f1(x - 26)} ${f1(y + 40)} ${f1(x - 13)} ${f1(y + 16)}Z`; return halo(x, y + 36, 66, q, .5 * l) + R(x - 8, y - 2, 16, 18, 4, STEEL) + (on1 < 1 ? D(d, LEAD) : '') + (on1 > 0 ? D(d, q, on1 < 1 ? op(on1) : '') : '') + P(`M${f1(x - 7)} ${f1(y + 27)} q-5 12 2 20`, WH, 4, 'opacity=".8"'); }).join('');
/** نوتة موسيقية. */
const tune = (x: number, y: number, s: number, q: string, r = 0, two = false) => G(x, y, two ? P('M-20 0 V-66 L34 -78 V-12', q, 8) + D('M-24 -72 L38 -86 V-66 L-24 -52Z', q) + O(-33, 2, 16, 12, q, 'transform="rotate(-18 -33 2)"') + O(21, -10, 16, 12, q, 'transform="rotate(-18 21 -10)"') : P('M8 0 V-70 C10 -50 38 -50 32 -22', q, 8) + O(-5, 2, 16, 12, q, 'transform="rotate(-18 -5 2)"'), s, r);
/** كعكة العرس بثلاث طبقات ووجه: المرساة أسفلها، عرضها ٢٤٠ وارتفاعها ٣٣٠. lean ميلها بالدرجات نحو اليمين. */
const cake = (t: number, g: Gaze, lean: number, sq = 0) => { const tier = (w: number, h: number, y: number, n: number) => R(-w / 2, y - h, w, h, 14, CREAM) + R(w / 2 - w * .13, y - h, w * .13, h, 14, TAPE) + D(`M${-w / 2 - 6} ${y - h - 10} H${w / 2 + 6} V${y - h + 14} ` + Array.from({length: n}, (_, i) => `a${f1((w + 12) / n / 2)} ${f1(12 + (i % 2) * 7)} 0 0 1 ${f1(-(w + 12) / n)} 0`).join(' ') + 'Z', WH) + R(-w / 2 - 6, y - h - 16, w + 12, 16, 8, WH);
  return `<g transform="skewX(${f1(-lean)}) scale(${(1 + sq * .05).toFixed(3)} ${(1 - sq * .07).toFixed(3)})">` + tier(236, 122, 0, 8) + tier(168, 84, -122, 6) + tier(104, 62, -206, 4) + [-84, 0, 84].map((x) => G(x * .62, -160, D(HEART, RED), .3)).join('') + G(0, -238, D(HEART, RED), .36) + G(0, -300, P('M0 14 V-2', GOLD, 6) + C(-13, -20, 19, 'none', `stroke="${GOLD}" stroke-width="8"`) + C(13, -20, 19, 'none', `stroke="${GOLD}" stroke-width="8"`)) + G(0, -52, traits(t, g, HAIR, false), .86) + '</g>'; };
/** طفلة العرس ترقص على رجل واحدة: المرساة على الأرض، وطولها ٣٥٠. k رفع الرجل، وtip ميلها. */
const kid = (c: Ctx, t: number, g: Gaze, k: number, tip: number, flap: number) => { const p = c.p, q = p.pop, z = WH, leg = (d: string) => P(d, WH, 21), shoe = (x: number, y: number, r: number) => G(x, y, D('M-19 8 V-6 Q-18 -14 -8 -14 H6 Q26 -12 28 8Z', RED), 1, r);
  return G(0, 0, leg('M-14 -96 L-10 -14') + shoe(-10, -8, 0) + leg(`M16 -96 Q${f1(26 + 44 * k)} ${f1(-60 - 26 * k)} ${f1(18 + 22 * k)} ${f1(-16 - 44 * k)}`) + shoe(18 + 24 * k, -8 - 44 * k, 34 * k)
    + Q.map((s) => P(`M${s * 34} -196 Q${s * 76} ${f1(-196 - 26 * flap)} ${s * 104} ${f1(-206 - 62 * flap)}`, q, 25) + C(s * 106, -210 - 62 * flap, 15, SKIN)).join('') + D('M-36 -214 H36 L78 -84 Q58 -70 39 -82 Q20 -70 0 -82 Q-20 -70 -39 -82 Q-58 -70 -78 -84Z', q) + R(-40, -160, 80, 13, 6, z) + [[-44, -106], [-12, -112], [22, -104], [50, -110], [-22, -136], [16, -132]].map(([x, y]) => C(x, y, 5, z)).join('') + R(-13, -232, 26, 30, 10, SKIN)
    + G(0, -284, Q.map((s) => C(s * 58, -34, 25, HAIR) + D('M0 0 C-14 -16 -28 -8 -26 2 C-24 12 -10 8 0 0Z M0 0 C14 -16 28 -8 26 2 C24 12 10 8 0 0Z', RED, `transform="translate(${s * 44} -44) rotate(${s * 30})"`)).join('') + Q.map((s) => C(s * 57, 6, 11, SKIN)).join('') + O(0, 0, 58, 60, SKIN) + D('M-60 0 C-64 -84 64 -84 60 0 C52 -26 30 -36 0 -36 C-30 -36 -52 -26 -60 0Z', HAIR) + G(0, 8, traits(t, g, HAIR, false), .72)), 1, tip); };
/** طبلة كبيرة معلّقة: المرساة مركزها، وعرضها ٢٠٠. */
const tabl = (q: string) => P('M-84 -30 C-70 -150 70 -150 84 -30', BARK, 11) + R(-94, -56, 188, 112, 24, q) + P('M-84 -46 L-50 46 L-16 -46 L18 46 L52 -46 L84 46', CREAM, 6) + R(-104, -62, 26, 124, 12, CREAM) + R(78, -62, 26, 124, 12, CREAM) + R(-96, -62, 8, 124, 0, GOLD) + R(88, -62, 8, 124, 0, GOLD);

/* ── المشهد ٥ · باب المتجر في شنطتها ── */
/** قلم حمرة بوجه: المرساة أسفله داخل الشنطة، عرضه ١٣٠ وارتفاعه ٣٣٠. */
const rouge = (c: Ctx, t: number, g: Gaze) => { const q = c.p.pop, k = over(c, q); return D('M-42 -196 V-282 Q-40 -322 34 -338 Q42 -338 42 -326 V-196Z', RED) + D('M-42 -282 Q-40 -322 34 -338 Q42 -338 42 -326 Q-6 -318 -20 -268 V-196 H-42Z', WH, 'opacity=".22"') + R(-54, -206, 108, 46, 8, GOLD) + R(-54, -206, 24, 46, 8, WH, 'opacity=".4"') + R(-66, -168, 132, 240, 14, q) + R(38, -168, 28, 240, 14, '#000', 'opacity=".14"') + G(0, -92, traits(t, g, k), 1.02); };
/** مشط بوجه على ظهره المقوّس، وأسنانه الطويلة نازلة في الشنطة: المرساة أسفله، عرضه ١٦٤ وارتفاعه ٣٤٠. */
const comb = (c: Ctx, t: number, g: Gaze) => { const q = cast(c).dk ? c.p.vivid : c.p.ink, k = over(c, q); return Array.from({length: 7}, (_, i) => R(-55.5 + i * 17, -214, 9, 240, 4, q)).join('') + Q.map((s) => R(s * 72 - 10, -230, 20, 256, 8, q)).join('') + D('M-82 -204 V-262 Q-82 -340 0 -340 Q82 -340 82 -262 V-204 Q82 -194 72 -194 H-72 Q-82 -194 -82 -204Z', q) + P('M-63 -268 Q-58 -318 -8 -323', WH, 8, 'opacity=".3"') + R(-82, -212, 164, 18, 8, '#000', 'opacity=".12"') + G(0, -268, traits(t, g, k), .92); };
/** واجهة متجر صغيرة: المرساة وسط العتبة، عرضها ٤٣٠ وارتفاعها ٣٤٠. open فتح بابها، وman صاحبها على العتبة. */
const shopette = (c: Ctx, t: number, open: number, ring: number, man: string) => { const p = c.p, k = cast(c).dk ? p.vivid : p.pop, a = open * 1.95, ww = 206 * Math.cos(a), z = 38 * Math.sin(a), hx = -103, show = (x: number, s: string) => R(x - 45, -222, 90, 158, 8, WH) + R(x - 38, -215, 76, 144, 5, CREAM) + s;
  return R(-215, -300, 430, 300, 10, k) + R(-215, -40, 430, 40, 0, '#000', 'opacity=".18"') + show(-158, G(-158, -212, gown(c, t, {hang: true}), .235)) + show(158, G(158, -108, D('M-24 -20 H24 L28 32 H-28Z', p.pop) + P('M-12 -20 C-12 -48 12 -48 12 -20', BARK, 6), 1.02))
    + R(-115, -252, 230, 252, 8, WH) + R(-103, -240, 206, 240, 4, HAIR) + R(-103, -240, 206, 240, 4, CREAM, op(open)) + halo(0, -110, 190, GOLD, .75 * open) + man
    + D(`M${hx} -240 L${f1(hx + ww)} ${f1(-240 - z)} V${f1(z)} L${hx} 0Z`, WOOD) + D(`M${f1(hx + ww * .16)} ${f1(-212 - z * .3)} L${f1(hx + ww * .84)} ${f1(-212 - z * .7)} V${f1(-104)} L${f1(hx + ww * .16)} -104Z`, open > .5 ? KRAFT : CREAM) + D(`M${f1(hx + ww * .16)} -80 H${f1(hx + ww * .84)} V${f1(-24 + z * .6)} H${f1(hx + ww * .16)}Z`, BARK, 'opacity=".4"') + C(hx + ww * .86, -116, 9, GOLD)
    + P('M-62 -250 V-232', RUST, 6) + G(-62, -162, bell(GOLD, t, ring), .4)
    + Array.from({length: 8}, (_, i) => D(`M${-244 + i * 61} -346 h61.6 v66 a30.6 25 0 0 1 -61.6 0Z`, i % 2 ? WH : RED) + (i % 2 ? '' : '')).join('') + R(-244, -290, 488, 12, 0, '#000', 'opacity=".08"') + R(-254, -362, 508, 26, 9, p.ink); };

/* ── المشهد ٦ · كوبون في سوارها ── */
/** ظهر كفّها اليمين والأصابع لفوق، والإبهام يسار: المرساة الرسغ، وارتفاعها ٢١٥ وأظافرها بلون الفستان. fan تباعد الأصابع حين تنشدّ يدها. */
const showhand = (fan = 0) => { const F = [[40, -84, 50 + 18 * fan, -168 + 6 * fan, 25], [17, -98, 22 + 9 * fan, -201, 29], [-9, -102, -11 - 2 * fan, -212, 30], [-34, -92, -44 - 13 * fan, -193, 29]];
  const nail = (x: number, y: number, a: number, k = 1) => O(x, y, 8.5 * k, 11.5 * k, RED, `transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"`), th = `M-30 -26 Q${f1(-66 - 6 * fan)} -46 ${f1(-84 - 16 * fan)} ${f1(-104 + 4 * fan)}`;
  return P(th, TAN, 36) + P(th, SKIN, 30) + nail(-85 - 16 * fan, -108 + 4 * fan, -24) + F.map(([x, y, u, v, w]) => { const d = `M${x} ${y} Q${f1((x + u) / 2 + (u - x) * .1)} ${f1((y + v) / 2)} ${f1(u)} ${f1(v)}`; return P(d, TAN, w + 6) + P(d, SKIN, w) + nail(u + (u - x) * .02, v - 3, Math.atan2(u - x, y - v) * 57.3, w / 29); }).join('')
    + D('M-32 30 V-6 C-36 -30 -54 -52 -52 -80 C-50 -112 -20 -122 4 -120 C32 -118 54 -104 54 -80 C54 -50 36 -30 32 -6 V30Z', SKIN) + P('M-22 -108 q6 5 12 0 M4 -112 q6 5 12 0 M29 -102 q5 5 11 1', TAN, 4); };
/** سلسلة ذهبية على مسار. */
const chain = (w: string, n: number, r = 8) => Array.from({length: n}, (_, i) => { const q = on(w, (i + .5) / n); return C(q.x, q.y, r, 'none', `stroke="${RUST}" stroke-width="${f1(r * .95)}"`) + C(q.x, q.y, r, 'none', `stroke="${i % 2 ? GOLD : TAPE}" stroke-width="${f1(r * .62)}"`); }).join('');
/** كوبون ورقي بوجه ورجلين وحدّ مقطّع، ومقصّ يمشي على خطّه: المرساة الأرض بين قدميه، عرضه ٢٣٠ وحلقته عند y=-204. snip فتح المقص، وph طور الجري، وrun قوّته. */
const slip = (c: Ctx, t: number, g: Gaze, snip: number, ph: number, run: number) => { const w = c.S('كوبون', 'Coupon'), leg = (s: number) => { const q = ph + (s > 0 ? Math.PI : 0), a = run * 30 * Math.sin(q), u = run * 18 * Math.max(0, Math.cos(q)); return P(`M${s * 44} -46 Q${f1(s * 44 + a * .2 - 8 * run)} ${f1(-28 - u * .6)} ${f1(s * 44 + a)} ${f1(-14 - u)}`, WH, 14) + G(s * 44 + a, -u, D('M-28 0 C-30 -22 -8 -27 15 -24 V0Z', RED), 1, a * .4); };
  return leg(1) + leg(-1) + D('M-100 -196 H100 q15 0 15 15 V-138 a19 19 0 0 0 0 38 V-55 q0 15 -15 15 H-100 q-15 0 -15 -15 V-100 a19 19 0 0 0 0 -38 V-181 q0 -15 15 -15Z', WH) + P('M-88 -181 H88 q12 0 12 12 V-67 q0 12 -12 12 H-88 q-12 0 -12 -12 V-169 q0 -12 12 -12Z', RED, 5.5, 'stroke-dasharray="14 11"')
    + `<g transform="translate(0 -126) scale(${c.en ? -1 : 1} 1)">${T(0, 0, w, c.en ? 47 : 54, c.p.ink)}</g>` + G(0, -86, traits(t, g, HAIR, false), .72)
    + G(-86, -181, [1, -1].map((q) => `<g transform="rotate(${f1(q * (5 + 13 * snip))})">` + D('M-6 -5.5 H54 L63 0 L54 5.5 H-6Z', LEAD) + C(-25, -q * 10, 13.5, WH) + C(-25, -q * 10, 13.5, 'none', `stroke="${c.p.pop}" stroke-width="9.5"`) + '</g>').join('') + C(0, 0, 5.5, WH), 1) + C(0, -204, 11, 'none', `stroke="${RUST}" stroke-width="11"`) + C(0, -204, 11, 'none', `stroke="${GOLD}" stroke-width="6.5"`); };
/** علبة خاتم مفتوحة: المرساة حلقتها، عرضها ١١٠ وارتفاعها ١١٨. */
const ringbox = (c: Ctx, k: number) => C(0, 8, 9, 'none', `stroke="${GOLD}" stroke-width="6"`) + D('M-54 74 L-48 28 Q-46 16 -34 16 H34 Q46 16 48 28 L54 74Z', GREEN) + D('M-43 70 L-38 32 Q-37 26 -30 26 H30 Q37 26 38 32 L43 70Z', CREAM) + C(0, 62, 19, 'none', `stroke="${RUST}" stroke-width="11"`) + C(0, 62, 19, 'none', `stroke="${GOLD}" stroke-width="7"`) + D('M-15 36 L-8 26 H8 L15 36 L0 52Z', c.p.soft) + D('M-8 26 H8 L4 36 H-4Z', WH) + R(-54, 72, 108, 44, 9, GREEN) + R(-54, 72, 108, 12, 6, WH, 'opacity=".28"') + (k > 0 ? spark(0, 34, k, CREAM, 26, 48, 8) : '');
/** باب المتجر الصغير نفسه: المرساة وسط عتبته، عرضه ٢١٠ وارتفاعه ٤٠٠. man صاحبه خلف الزجاج، وglow نور الداخل. */
const minidoor = (c: Ctx, t: number, ring: number, glow: number, man: string) => { const p = c.p;
  return halo(0, -190, 260, CREAM, .2 + .3 * glow) + R(-106, -346, 212, 346, 8, WH) + R(-92, -332, 184, 332, 4, WOOD) + R(-72, -312, 144, 196, 6, CREAM) + `<clipPath id="ss6pane"><rect x="-72" y="-312" width="144" height="196" rx="6"/></clipPath><g clip-path="url(#ss6pane)">${halo(0, -200, 130, GOLD, .35 + .45 * glow)}${D('M-72 -190 L10 -312 H44 L-72 -146Z', WH, 'opacity=".5"')}${man}</g>` + R(-72, -98, 144, 72, 6, BARK, 'opacity=".42"') + C(78, -108, 9, GOLD) + R(-92, -9, 184, 9, 0, CREAM)
    + Array.from({length: 5}, (_, i) => D(`M${-125 + i * 50} -392 h50.6 v52 a25 21 0 0 1 -50.6 0Z`, i % 2 ? WH : RED)).join('') + R(-134, -408, 268, 24, 9, p.ink) + P('M118 -388 H146 V-334', RUST, 7) + G(146, -296, bell(GOLD, t, ring), .42); };
/** دعوة عرس جديدة: المرساة أسفلها، عرضها ١٩٦ وارتفاعها ١٢٨. pop طلوع بطاقتها من الظرف وعليها خاتمان. */
const invite = (t: number, g: Gaze, pop: number) => (pop > 0 ? D('M-96 -118 L0 -176 L96 -118Z', TAPE) + G(0, 78 - 78 * pop, R(-80, -206, 160, 150, 10, WH) + R(-70, -196, 140, 130, 6, 'none', `stroke="${RED}" stroke-width="4"`) + Q.map((s) => C(s * 17, -160, 23, 'none', `stroke="${RUST}" stroke-width="13"`)).join('') + Q.map((s) => C(s * 17, -160, 23, 'none', `stroke="${GOLD}" stroke-width="8"`)).join('')) : '')
  + R(-98, -128, 196, 128, 12, CREAM) + (pop > 0 ? D('M-98 -116 Q-98 -128 -86 -124 L0 -66 L86 -124 Q98 -128 98 -116 V-20 H-98Z', CREAM) + P('M-92 -122 L0 -62 L92 -122', TAPE, 7) : D('M-96 -120 Q-96 -128 -86 -128 H86 Q96 -128 96 -120 L12 -66 Q0 -58 -12 -66Z', TAPE) + G(0, -70, D(HEART, RED), .62)) + G(0, pop > 0 ? -36 : -32, traits(t, g, HAIR, false), .62);

/* ── المشهد ٧ · مدّ رجولك ── */
/** ساق صاحب المتجر من الركبة لأصابعه بجوربه الأحمر نفسه: المرساة الركبة، والقدم لليسار حين up=1، ونازلة على الأرض حين up=0. hole ثقب الجورب. */
const shin = (c: Ctx, up: number, hole: boolean, wig = 0) => `<g transform="rotate(${f1(-90 * (1 - up))}) translate(-118 0) scale(.84)">` + D('M144 34 H64 V-34 H144 a34 34 0 0 1 0 68Z', c.p.ink) + `<g transform="rotate(${f1(wig)} 40 0)">` + D('M70 34 H20 C-6 34 -30 26 -44 6 C-60 -22 -76 -66 -70 -92 C-62 -112 -30 -108 -20 -86 C-10 -62 0 -40 26 -34 H70Z', RED) + (hole ? C(-52, -94, 15, SKIN) : '') + '</g>' + R(62, -36, 20, 72, 6, WH) + '</g>';
/** القطّ نفسه على البوف: المرساة أسفله. نايم بعرض ٢٩٠، وsq يلمّه إلى ١٦٠ ويرفع راسه، وwake يفتح عينيه. */
const puss = (t: number, wake: number, sq: number, look = 1) => { const br = 1 + .014 * sin(t, .4);
  return M(0, 0, D('M-128 0 C-150 -92 -58 -132 34 -124 C126 -114 156 -52 140 0Z', GOLD) + P('M18 -122 v30 M54 -118 v32 M90 -102 v28', RUST, 13) + P('M126 -16 C70 12 -10 8 -52 -8', RUST, 28), lerp(1, .62, sq), lerp(1, 1.26, sq) * br)
    + G(lerp(-92, -22, sq), lerp(-58, -142, sq) + 1.5 * sin(t, .4), D('M-60 -22 L-54 -86 L-10 -48Z M58 -22 L50 -86 L8 -48Z', GOLD) + D('M-49 -40 L-46 -68 L-25 -48Z M47 -40 L43 -68 L23 -48Z', RUST) + O(0, 0, 66, 54, GOLD) + P('M-14 -50 v16 M2 -52 v20 M18 -50 v16', RUST, 8) + (wake > .5 ? Q.map((s) => C(-3 + s * 27, -4, 16, WH) + C(-3 + s * 27 + 6 * look, -2, 9, HAIR)).join('') : P('M-44 -6 q14 14 28 0 M10 -6 q14 14 28 0', HAIR, 8)) + O(-6, 24, 30, 18, WH) + D('M-15 11 H3 L-6 22Z', HAIR) + (wake > .5 ? P('M-18 27 q6 8 12 0 q6 8 12 0', HAIR, 4) : ''), 1, -4); };
/** الشال الراجع مطويّ على رفّه: المرساة أسفله، عرضه ٢٥٠ وارتفاعه ١١٦. */
const stowed = (t: number, g: Gaze) => R(-125, -60, 250, 60, 22, GREEN) + R(-125, -22, 250, 22, 11, '#000', 'opacity=".16"') + R(-118, -116, 236, 72, 24, GREEN) + [-84, 84].map((x) => R(x - 10, -116, 20, 116, 0, '#000', 'opacity=".15"')).join('') + P('M-118 -52 H118', CREAM, 5) + P('M-62 -116 V-2 M62 -116 V-2', CREAM, 5) + Array.from({length: 5}, (_, i) => P(`M-122 ${-50 + i * 11} l-19 ${f1(3 + 1.5 * sin(t, .8, i))}`, GREEN, 6.5) + C(-121, -50 + i * 11, 3.8, CREAM)).join('') + O(0, -72, 66, 43, GREEN) + rosy((g.look || 0) * 10, -62, 36, 13, 9) + G(0, -80, traits(t, g, WH, false), .68);

export const SECONDSALE: Record<string, Sc> = {
  /* الطلب يمشي لبيتها على رجليه والفستان على علّاقته فيه، وكل فانوس يضوّي وقت يوصل تحته، والأخير فوق بابها */
  lamppath: (c) => { const {t, d, p} = c, k = cast(c), z = ar(c), A1 = .3, A2 = cl(c.at('خطوة|step', d * .45), 1.4, d - 2.6), A3 = Math.max(A2 + 1.2, Math.min(c.at('باب|door', d * .86), d - 1.1)), PK = c.at('التجهيز|packing', d * .66), lift = (a: number) => b(t, a - .06, .4);
    const x0 = 952, x1 = 880, x2 = 604, x3 = 448, Z = .88, go2 = Math.max(A2 + .4, A3 - 1.62), arr = A3 - .1, go = (a: number, z1: number) => cl((t - a) / Math.max(.3, z1 - a)), x = t < A1 ? lerp(x0, x1, go(-.4, A1)) : t < A2 ? lerp(x1, x2, go(A1, A2)) : lerp(x2, x3, go(go2, arr)), still = (t >= A2 && t < go2) || t > arr, ph = (x0 - x) / 46 * Math.PI;
    const hill = k.dk ? p.vivid : p.pop, home = cl((t - A3 + .06) / .35), hop = (a: number) => Math.max(0, Math.sin(cl((t - a) / .5) * Math.PI)), GY = 1326, PY = 1378, H0 = 160;
    // قبّة الغسق: نجوم وتلّتان وبيوت نايمة
    let o = D('M-170 1412 V850 C-170 660 200 600 540 600 S1250 660 1250 850 V1412Z', p.ink) + [[420, 676, 5], [484, 792, 3.6], [806, 668, 4.4], [1076, 742, 4], [724, 812, 4], [1000, 850, 3.4], [1100, 930, 4.6]].map(([a, y, r], i) => C(a, y, r * (1 + .4 * sin(t, .5, i * 2)), CREAM, 'opacity=".85"')).join('');
    o += D('M-170 1180 Q230 1010 560 1070 T1250 1010 V1412 H-170Z', hill, 'opacity=".34"');
    const hut = (a: number, y: number, w: number, h: number, lit: number) => R(a - w / 2, y - h, w, h, 4, hill) + D(`M${a - w / 2 - 14} ${y - h + 4} L${a} ${y - h - w * .42} L${a + w / 2 + 14} ${y - h + 4}Z`, p.soft, 'opacity=".45"') + R(a - 17, y - h * .7, 34, 32, 4, p.ink) + (lit > 0 ? R(a - 17, y - h * .7, 34, 32, 4, GOLD, op(lit)) : '') + R(a - 1.5, y - h * .7, 3, 32, 0, hill);
    o += D('M-170 1218 H1250 V1412 H-170Z', hill, 'opacity=".5"') + hut(424, 1290, 112, 96, cl((t - A2 - .3) / .3)) + hut(664, 1290, 116, 104, cl((t - A1 - .6) / .3)) + hut(1086, 1290, 120, 100, 1);
    // الرصيف وحافته
    o += R(-70, 1288, 1220, 124, 0, hill) + R(-70, 1288, 1220, 9, 0, p.soft, 'opacity=".55"') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => P(`M${-20 + i * 160} 1300 L${-52 + i * 160} 1410`, p.ink, 5, 'opacity=".32"')).join('');
    o += G(x1, GY, lamp(c, 148, lift(A1), step3(c, 0, hop(PK)), .8 + .05 * hop(PK))) + G(x2, GY, lamp(c, 148, lift(A2), step3(c, 1), .8 + .05 * hop(A2) + .05 * hop(PK + .5)));
    // آثار خطواته تبقى مضيئة وراءه
    for (let i = 0; i < 15; i++) { const fx = 1090 - i * 46; if (fx < x + 84) break; o += sole(fx, PY + (i % 2 ? 9 : -7), 180, GOLD, 1, .62); }
    // بيتها: حائط بإفريز فاتح، وباب مفتوح وهي فيه، والفانوس الثالث يتدلّى من الإفريز فوقه
    const low = io(t, A2 + .15, .5), near = io(t, A3 - .34, .4), X3 = x3 - 166 * Z, hd: [number, number] = [(X3 + 7 - H0) / Z, (PY - (60 + 168 + 178) * Z - 1352) / Z], hands: Hands = near > 0 ? [[lerp(-58, -96, near), lerp(-246, -290, near)], [lerp(58, hd[0], near), lerp(-246, hd[1], near)]] : [[lerp(-50, -58, low), lerp(-452, -246, low)], [lerp(50, 58, low), lerp(-452, -246, low)]];
    const worn = low > .5 ? P('M-50 -392 C-46 -340 -38 -316 -28 -298 M50 -392 C46 -340 38 -316 28 -298', RUST, 8) + G(0, -272, binos(c, home), .58) : '';
    o += R(-150, 614, 502, 750, 0, p.soft) + [0, 1, 2, 3, 4].map((i) => R([-34, 286, 292, -44, 298][i], [690, 716, 1010, 900, 1190][i], 48, 18, 5, p.ink, 'opacity=".1"')).join('') + R(-150, 628, 502, 8, 0, p.ink, 'opacity=".16"') + R(-150, 602, 520, 28, 7, p.soft) + R(-150, 602, 520, 28, 7, p.ink, 'opacity=".34"') + spark(H0, 752, (t - A3) / .5, CREAM, 96, 146, 12);
    o += R(H0 - 146, 842, 292, 516, 10, k.dk ? WH : p.ink) + R(H0 - 128, 858, 256, 500, 4, CREAM) + R(H0 - 128, 858, 256, 500, 4, GOLD, op(.16 + .3 * home)) + R(H0 - 128, 858, 256, 500, 4, p.ink, op(.62 * (1 - Math.max(home, .55 * low))));
    o += G(H0, 1352, her(z, t, {look: 1, up: near > .5 ? .2 : 0, mood: home > .3 ? 'grin' : 'smile', arms: hands, side: 1, held: worn}) + (low < .5 ? G(10, -462, binos(c, .3 + .55 * cl(lift(A1))), .74) + Q.map((s) => C(s * 62 + 10, -452, 24.5, SKIN)).join('') : ''), Z);
    o += D(`M${H0 - 128} 858 L${H0 - 178} 840 V1378 L${H0 - 128} 1358Z`, k.dk ? p.pop : p.ink) + C(H0 - 164, 1120, 9, GOLD) + R(H0 - 162, 1352, 332, 24, 6, STEEL) + (home > 0 ? D(`M${H0 - 128} 1376 H${H0 + 128} L${H0 + 300} 1410 H${H0 - 230}Z`, GOLD, op(.3 * home)) : '');
    o += P(`M${H0} 628 V650`, LEAD, 9) + G(H0, 832, glass(c, lift(A3), step3(c, 2, hop(A3))), .75 + .04 * hop(A3));
    // الطلب: يقف تحت الفانوس الثاني ويلوّح لها، ثم يمدّ لها كمّه عند الباب
    const hey = io(t, A2 + .05, .25) * (1 - io(t, go2 - .15, .3)), swing = still ? 0 : 1;
    o += G(x, PY - 10 * hop(A2 + .02) - 12 * hop(A3 + .1), parcel(z, t, {ph, walk: swing, look: -1, up: t > A2 && t < A2 + .5 ? -.8 : 0, mood: t > A3 - .1 || hey > .5 ? 'grin' : 'smile', sl: lerp(lerp(22 + 12 * Math.sin(ph) * swing, 104 + 14 * sin(t, 1.7), hey), 60, near), sr: lerp(22 - 12 * Math.sin(ph) * swing, 78 + 12 * sin(t, 1.6), near)}), Z);
    if (near > .6) { const hx = H0 + lerp(58, hd[0], near) * Z, hy = 1352 + lerp(-246, hd[1], near) * Z; o += C(hx, hy, 22, SKIN) + P(`M${f1(hx + 2)} ${f1(hy - 14)} l22 -5 M${f1(hx + 4)} ${f1(hy + 2)} l24 -1`, SKIN, 14); }
    o += spark(x1, 780, (t - A1) / .5, CREAM, 112, 168, 11) + spark(x2, 780, (t - A2) / .5, CREAM, 112, 168, 11);
    return flip(c, o); },
  /* الشال ما ناسبها: تهزّ راسها له بلطف، فتوقف له كرتونة الإرجاع كتاكسي وتفتح بابها، ويروّح وحده والفستان مكانه */
  shawlhome: (c) => { const {t, d, p, S} = c, z = ar(c), no = Math.min(c.at('ناسب|suit', d * .3), d - 3.6) - .1, wr = Math.min(c.at('اكتب|خلي|say', d * .44), d - 2.9) - .1, po = Math.max(wr + .35, c.at('سياسة|policy', d * .54) - .05), go = Math.max(po + .9, Math.min(c.at('ترجع|send', d * .78), d - 1.5) - .15), bye = Math.max(go + .45, Math.min(c.at('وحد|لحال|just', d * .9), d - .9) - .05), GY = 1392;
    const HX = 362, HY = 806, SZ = 1.18, CX = 184, jump = cl((t - go - .1) / .45), off = jump > 0, inn = jump >= 1, come = b(t, go - 1.05, .5), shut = io(t, bye - .1, .3), away = 34 * io(t, bye + .2, 1.2), cx = CX - away, sad = cl((t - no) / .3), wav = io(t, bye, .3);
    let o = C(612, 1000, 366, p.soft, 'opacity=".3"') + R(-70, GY - 2, 1220, 14, 6, p.soft);
    // الفستان على ماسورته، فخور بنفسه
    const proud = io(t, bye - .05, .35);
    o += Q.map((s) => C(882 + s * 150, 632, 15, LEAD)).join('') + R(732, 625, 300, 14, 7, LEAD) + G(882, 640, gown(z, t, {face: true, look: off ? -1 : -.7, up: off && !inn ? .4 : 0, mood: proud > .4 ? 'grin' : t > no && t < no + 1.1 ? 'calm' : 'smile', sl: lerp(12, 27, proud) + 3 * sin(t, .5), sr: lerp(12, 33, proud) + (3 + 4 * proud) * sin(t, .5 + proud, 1)}), 1.12, 1.6 * sin(t, .33));
    // هي بينهما
    const sh = t > no && t < no + 1.15 ? Math.sin((t - no) * 11) * (1 - (t - no) / 1.15) : 0, up1 = wav, hx = lerp(HX, 398 + 18 * sin(t, 1.7), wav), hy = lerp(HY, 822, wav);
    o += G(566, GY, her(z, t, {look: sh ? sh * .95 : off ? -.9 : -.75, up: off ? .35 : .1, mood: t > no && t < no + .95 ? 'shut' : t > bye - .1 ? 'grin' : t < no ? 'doubt' : 'smile', side: -1, arms: [[(hx - 566) / SZ, (hy - GY) / SZ], [lerp(34, 26, up1), lerp(-330, -306, up1)]]}), SZ);
    // الشال: على العلّاقة بيدها، ثم في التاكسي
    const sw = off ? 5 * Math.sin((t - go) * 7) * Math.exp(-(t - go) * 1.6) : 2.4 * sin(t, .4) + (sh ? sh * 5 : 0), hang = (s: string) => G(HX, HY, s, 1, sw), y0 = HY + 400, tx = cx + 16, ty = GY - 150;
    const face: Gaze = inn ? {look: t > bye ? .8 : .5, up: -.2, mood: t > bye - .05 ? 'grin' : 'smile'} : off ? {look: -.4, up: .4, mood: 'wow'} : {look: sad > .5 ? -.7 : .7, up: sad > .5 ? .5 : -.1, mood: sad > .5 ? 'sad' : 'worry'};
    const him = shawl(t, face, inn ? [[lerp(-158, -140 + 16 * sin(t, 1.7), wav), lerp(-168, -384, wav)], [158, -168]] : off ? [[-206, -352], [206, -352]] : [[lerp(-150, -120, sad), lerp(-104, -72, sad)], [lerp(150, 120, sad), lerp(-104, -72, sad)]], inn ? .55 : lerp(.7, 1.15, sad), 'ss3shawl');
    o += off ? G(hx, hy, hanger(), 1, 7 * Math.sin((t - go) * 9) * Math.exp(-(t - go) * 1.8) + 2 * sin(t, .6)) : hang(hanger() + G(0, 400, him));
    const door = io(t, go - .2, .3) * (1 - shut), taxi = (r: string) => G(cx, GY - 34 * Math.sin(cl((t - go + 1.1) / .42) * Math.PI) - (inn ? 7 * Math.abs(sin(t, 1.6)) * (t < bye + .2 ? 0 : 1) : 0) + (jump >= 1 ? 10 * Math.exp(-(t - go - .55) * 7) * Math.sin((t - go - .55) * 26) : 0), cab(c, come, door, (cx - CX) * 1.45, r), 1, come > 0 && come < 1 ? 3 * Math.sin((t - go) * 26) : 0);
    o += taxi(inn ? G(16, -150, him) : '');
    if (off && !inn) o += G(lerp(HX, tx, jump), lerp(y0, ty, jump * jump) - 8 * Math.sin(jump * Math.PI), him, 1, -10 * Math.sin(jump * Math.PI));
    o += C(hx, hy, 24.5 * SZ, SKIN);
    // ورقة السياسة تتثبّت على الحائط
    const q = e(t, wr, .4), pinned = b(t, po, .3), px = X(c, 176), txt = S('سياسة الإرجاع', 'Return policy'), zt = c.en ? 47 : 50, side = c.en ? -1 : 1;
    const sheet = q > 0 ? G(px, lerp(556, 700, q), R(-152, -96, 304, 188, 12, '#000', 'opacity=".12"') + R(-156, -104, 312, 188, 12, WH) + T(0, -18, txt, zt, p.ink) + R(-126, 8, 252, 17, 8, p.soft) + R(side > 0 ? -44 : -126, 42, 170, 17, 8, p.soft) + (pinned > 0 ? G(0, -88, D('M-4 0 L0 26 L4 0Z', LEAD) + C(0, -4, 17, RED) + C(-5, -9, 5, WH), lerp(1.9, 1, cl(pinned))) : ''), 1, side * (pinned > 0 ? 2.5 * Math.exp(-(t - po) * 3) * Math.sin((t - po) * 14) - 1.5 : lerp(-9, -5, q)), cl(q * 2)) : '';
    return flip(c, o) + sheet; },
  /* عرس شغّال وهنّ يدبكن يداً بيد، وبنت خالتها تترك يدها وتسأل عن الفستان: على الكلمة يوقف كل شي مكانه، والعصيّ بالهوا والكعكة مايلة تسمع */
  whosedress: (c) => { const {t, d, p} = c, z = ar(c), k = cast(c), ask = c.at('سأل|question', d * .4) - .05, F = Math.max(ask + .8, Math.min(c.at('فستان|dress', d * .78), d - 1.05) - .04), m = Math.min(t, F), fz = cl((t - F) / .22), after = t - F, GY = 1392, beat = Math.abs(Math.sin(m * Math.PI * 2.1)), who = io(t, ask - .15, .4), stare = fz > 0;
    // القاعة: أرضية وأضواء، وضوء واحد ينزل عليها حين يسكتون
    let o = O(530, 1010, 520, 330, p.soft, 'opacity=".2"') + R(-70, GY - 74, 1220, 92, 0, k.dk ? p.ink : p.pop, 'opacity=".5"') + R(-70, GY - 76, 1220, 8, 0, p.soft, 'opacity=".7"');
    o += (k.dk ? O(540, 1004, 640, 384, p.ink, op(.42 * fz)) : R(-240, 380, 1560, 1100, 0, p.ink, op(.46 * fz))) + beam('M466 640 H558 L776 1400 H248Z', WH, .62 * fz) + (fz > 0 ? O(512, GY + 2, 264, 26, WH, op(.36 * fz)) : '');
    o += bulbs(-160, 598, 1240, 598, 52, 13, m, lerp(1, .5, fz), [GOLD, RED, CREAM, GREEN]);
    // كشّاف القاعة: يفتح عليها لحظة السؤال
    o += G(512, 636, P('M0 -16 V-30', STEEL, 9) + D('M-30 -26 H30 L50 10 H-50Z', STEEL) + D('M-50 10 H50 L46 20 H-46Z', fz > 0 ? CREAM : LEAD), 1 + .08 * Math.exp(-Math.max(0, after) * 6) * fz);
    // نوتات وقصاصات: تطير مع الطبل ثم تعلق مكانها
    const cols = [GOLD, RED, WH, GREEN, p.soft]; o += Array.from({length: 22}, (_, i) => { const x = 40 + (i * 397) % 1010, v = 60 + (i * 53) % 70, y = 716 + ((i * 131) % 560 + m * v) % 560, r = i * 40 + m * 160; return y > 1280 ? '' : G(x + 14 * Math.sin(m * 2 + i), y, i % 3 ? R(-10, -6, 20, 12, 3, cols[i % 5]) : C(0, 0, 9, cols[i % 5]), 1, r); }).join('');
    o += [[404, .62, .8, 0], [690, .3, .8, 1], [150, .46, .74, 1]].map(([x, a, s, two], i) => { const u = (((m - F) * .42 + a) % 1 + 1) % 1; return tune(x + 20 * Math.sin(m * 1.6 + i * 2), 900 - 190 * u, s * Math.min(1, u * 6, (1 - u) * 6 + .3), CREAM, -10 + 8 * Math.sin(m * 2 + i), !!two); }).join('');
    // الطبّالة خلفهم: عصا فوق وعصا تحت، ثم الثنتان معلّقتان بالهوا
    const play = (i: number) => .5 + .5 * Math.sin(m * Math.PI * 4.2 + i * Math.PI), hl: [number, number] = [lerp(-126, -112, fz), lerp(lerp(-214, -340, play(0)), -404, fz)], hr: [number, number] = [lerp(126, 98, fz), lerp(lerp(-214, -340, play(1)), -404, fz)];
    o += R(176, GY - 104, 290, 106, 10, k.dk ? p.pop : WH) + R(176, GY - 104, 290, 18, 8, '#000', 'opacity=".12"') + G(316, GY - 102, guest(z, m, {look: stare ? 1 : .2, up: stare ? 0 : .3, mood: stare ? 'wow' : 'grin', arms: [hl, hr], held: G(0, -206, tabl(RED)) + [hl, hr].map(([x, y], i) => { const s = i ? 1 : -1, a = lerp(lerp(44, 0, play(i)), i ? -4 : 6, fz); return G(x, y, P('M0 26 V-118', TAPE, 14) + C(0, -122, 17, WH), 1, s * -a); }).join('')}, p.light, k.dk ? p.soft : p.pop), .88);
    // الكعكة على طاولتها
    o += G(112, GY, D('M-104 -126 H104 L118 0 H-118Z', WH) + [-70, -24, 24, 70].map((x) => P(`M${x} -114 L${x * 1.1} -8`, ASH, 6)).join('') + R(-118, -140, 236, 22, 10, k.dk ? RED : p.pop) + G(0, -140, cake(t, stare ? {look: 1, up: -.2, mood: 'wow'} : {look: .5, mood: 'grin'}, lerp(3 * Math.sin(m * Math.PI * 2.1), 14 + 1.5 * sin(t, .5), b(t, F, .4)), stare ? 0 : beat), .9));
    // الزبونة والفستان عليها
    const warm = b(t, F + .16, .45), step = Math.sin(m * Math.PI * 2.1), sw = stare ? 0 : 2 * step, jig = 13 * beat * (1 - who), rot = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a * Math.PI / 180) - y * Math.sin(a * Math.PI / 180), x * Math.sin(a * Math.PI / 180) + y * Math.cos(a * Math.PI / 180)];
    o += G(512, GY - jig, wearer(z, t, {look: stare ? .2 : who > .4 ? .9 : -.2, up: 0, mood: stare ? 'grin' : who > .4 ? 'smile' : 'grin', hands: [[lerp(-138, -128, cl(warm)), lerp(-250 - 26 * (stare ? 0 : beat), -212, cl(warm))], [lerp(136, 34, cl(warm)), lerp(-250 - 26 * (stare ? 0 : beat), -312, cl(warm))]], dress: stare ? {look: -.25, up: .1, mood: 'shut'} : {look: who > .4 ? .8 : 0, up: -.2, mood: 'smile'}, blush: warm, sway: stare ? .3 : 2.4}), 1.17, sw);
    // بنت خالتها تشير بكفّها المفتوحة، وقدّامها الطفلة على رجل واحدة
    const S1 = 1.1, hx = -166, hy = -262, flap = stare ? .9 : .3 + .7 * beat, tilt = stare ? -6 + 2.4 * Math.sin(after * 8) * Math.exp(-after * .9) : 8 * step, [wx, wy] = rot(136 * 1.17, (-250 - 26 * beat) * 1.17, 2 * step), [vx, vy] = rot(-106 * .96, (-210 - 62 * flap) * .96, tilt);
    // قبل السؤال يدها بيد الزبونة واليد الثانية بيد الطفلة
    const [gx, gy] = rot((512 + wx - 846) / S1, (GY - jig + wy - GY + 6 + jig) / S1, -2 * step * (1 - who)), [kx1, ky1] = rot((974 + vx - 846) / S1, (4 - 24 * beat + vy + 6 + jig) / S1, -2 * step * (1 - who));
    o += G(846, GY - 6 - jig, guest(z, stare ? F : t, {look: -1, up: who > .4 ? .35 : 0, mood: who > .4 ? 'wow' : 'grin', side: -1, arms: [[lerp(gx, hx, who), lerp(gy, hy, who)], [lerp(kx1, 40, who), lerp(ky1, -330, who)]]}, CREAM, GREEN) + (who > .3 ? palm(hx + 4, hy, .66, -98) : ''), S1, 2 * step * (1 - who));
    o += G(974, GY + 4 - (stare ? 0 : 24 * beat), kid(z, m, stare ? {look: -1, up: -.5, mood: 'wow'} : {look: -.3, mood: 'grin'}, stare ? 1 : .5 + .5 * step, tilt, flap), .96);
    // الفستان يلمع من الفخر
    o += [[388, 1180, 0], [648, 1214, .12], [420, 1312, .22]].map(([x, y, a]) => { const q = b(t, F + .3 + a, .35) * (1 + .2 * sin(t, 1.2, x)); return q <= 0 ? '' : G(x, y, D('M0 -26 C4 -6 6 -4 24 0 C6 4 4 6 0 26 C-4 6 -6 4 -24 0 C-6 -4 -4 -6 0 -26Z', CREAM), q); }).join('');
    return flip(c, o); },
  /* شنطتها المفتوحة شارع صغير: المشط وقلم الحمرة جيران فضوليون، وصفحة المتجر في جوالها تصير باباً حقيقياً */
  bagdoor: (c) => { const {t, d, p} = c, z = ar(c), k = cast(c), ph = Math.min(c.at('فتح|opens', d * .15), d - 3.2) - .12, dr = Math.max(ph + .9, Math.min(c.at('باب|door', d * .55), d - 1.9) - .12), hb = Math.max(dr + .7, Math.min(c.at('شنط|جزدان|handbag', d * .83), d - .85) - .1), up = b(t, ph, .5), lit = cl((t - ph) / .22), open = io(t, dr + .08, .45), grow = b(t, dr, .5), hi = b(t, dr + .32, .45), B = 500, RY = 1118, Z = 1.13;
    const nosy = Math.sin(t * 1.9), hop = t > hb && t < hb + .55 ? .028 * Math.sin((t - hb) * 22) * (1 - (t - hb) / .55) : 0, ring = open > .5 ? Math.max(.25, Math.exp(-(t - dr - .3) * .9)) : 0;
    let o = halo(B, 900, 470, k.dk ? p.soft : p.vivid, .55) + R(-70, 1388, 1220, 14, 6, p.soft), g = '';
    // المسكة خلف كل شي، ثم جوف الشنطة
    g += P(`M206 ${RY} C206 470 794 470 794 ${RY}`, BARK, 38) + P(`M206 ${RY} C206 470 794 470 794 ${RY}`, WOOD, 18) + D(`M66 ${RY} L118 ${RY - 62} Q${B} ${RY - 84} 882 ${RY - 62} L934 ${RY}Z`, BARK) + D(`M84 ${RY} L128 ${RY - 50} Q${B} ${RY - 70} 872 ${RY - 50} L916 ${RY}Z`, HAIR) + D(`M84 ${RY} L128 ${RY - 50} Q${B} ${RY - 70} 872 ${RY - 50} L916 ${RY}Z`, GOLD, op(.12 + .3 * lit * .4 + .4 * open));
    // الجاران يتلصّصان على الجوال
    const eye: Gaze = t > hb ? {up: -.1, mood: 'grin'} : t > dr + .1 ? {up: -.1, mood: 'wow'} : t > ph ? {up: -.2, mood: 'smile'} : {up: .1, mood: 'doubt'};
    g += G(lerp(164, 158, grow), RY + 12 - 18 * lit + 5 * nosy, comb(z, t, {...eye, look: 1}), 1.12, lerp(-3 + 4 * lit, -5, grow) + 2 * nosy) + G(857, RY - 18 - 14 * lit - 5 * nosy, rouge(z, t, {...eye, look: -1}), 1.14, 3 - 5 * lit + 2 * nosy);
    // الجوال: صفحة متصفّح فيها قفل وشريط فاضي، وتحتها واجهة المتجر
    const py = 200 * (1 - up), s1 = lerp(.76, .98, grow) * Z;
    g += G(B, RY + py, R(-206, -432, 412, 470, 50, p.ink) + R(-188, -414, 376, 450, 34, lit > 0 ? WH : HAIR) + (lit > 0 ? `<g opacity="${lit.toFixed(2)}">` + R(-188, -414, 376, 450, 34, WH) + D('M-188 -340 V-380 q0 -34 34 -34 H154 q34 0 34 34 V-340Z', p.light) + R(-164, -400, 328, 48, 24, WH) + G(136, -374, P('M-8 -2 V-9 a8 8 0 0 1 16 0 V-2', GREEN, 5) + R(-13, -3, 26, 20, 5, GREEN), 1.05 * b(t, ph + .2, .35)) + R(-70, -384, 176, 15, 7, STEEL) + R(-188, -340, 376, 4, 0, ASH) + '</g>' : ''), Z);
    if (up > .1) g += G(B, RY + py + lerp(-12, 0, grow), shopette(z, t, open, ring, hi > 0 ? G(22, 4 + 90 * (1 - Math.min(1, hi)), owner(z, t, {look: {x: t > hb ? .6 : -.2, mouth: 'grin', brow: .6}, hands: [[-128, -200], [lerp(124, 150, hi), lerp(-200, -470, hi) + 16 * sin(t, 1.6)]]}), .405) : ''), s1);
    // وجه الشنطة: حافة، وخياطة، وقفل، وميدالية، وضوء الباب نازل عليه
    g += D(`M66 ${RY - 4} H934 L962 1322 Q970 1394 912 1394 H88 Q30 1394 38 1322Z`, WOOD) + D('M38 1322 L41 1312 H959 L962 1322 Q970 1394 912 1394 H88 Q30 1394 38 1322Z', BARK) + P(`M96 ${RY + 42} L74 1286 H926 L904 ${RY + 42}`, BARK, 6, 'stroke-dasharray="18 15"') + beam(`M${B - 100} ${RY} H${B + 100} L${B + 214} 1392 H${B - 214}Z`, CREAM, .72 * open) + R(60, RY - 18, 880, 36, 16, BARK) + (open > 0 ? D(`M${B - 100} ${RY - 18} H${B + 100} L${B + 112} ${RY + 24} H${B - 112}Z`, RED, op(open)) + R(B - 112, RY + 22, 224, 9, 4, GOLD, op(open)) : '');
    g += G(B, RY + 76, R(-66, -40, 132, 88, 20, RUST) + R(-58, -32, 116, 72, 15, GOLD) + C(0, 4, 21, RUST) + C(0, 4, 12, CREAM), 1) + G(214, RY + 10, P('M0 0 C-6 24 -4 44 0 60', LEAD, 6) + G(0, 94, D(HEART, WH, `stroke="${WH}" stroke-width="14" stroke-linejoin="round"`) + D(HEART, RED), 1.4), 1, 7 * sin(t, .5, 1));
    // كفّها وكمّها يمسكان الشنطة من طرفها
    const hx = 962, hy = RY + 100, arm1 = 'M1200 1330 C1140 1318 1070 1286 1002 1248'; g += P(arm1, k.rim, 134, 'opacity=".4"') + P(arm1, k.robe, 122) + P('M972 1300 L1046 1200', k.trim, 15) + C(hx, hy, 52, SKIN) + [0, 1, 2, 3].map((i) => P(`M${hx - 4} ${hy - 38 + i * 29} h${-(74 - Math.abs(i - 1.3) * 9)}`, SKIN, 29) + P(`M${hx - 12} ${hy - 23 + i * 29} h-50`, TAN, 4) + O(hx - 76 + Math.abs(i - 1.3) * 9, hy - 38 + i * 29, 12, 9, RED)).join('');
    o += M(B, 1394, G(-B, -1394, g), 1 + hop, 1 - hop);
    if (t > hb) o += [[236, 664, .8], [792, 650, .9], [986, 760, .7]].map(([x, y, q], i) => G(x, y + 7 * sin(t, .5, i), D(HEART, RED), q * b(t, hb + i * .1, .35), 9 * sin(t, .4, i))).join('');
    return flip(c, o); },
  /* الكوبون ينطّ من باب المتجر ويشبك نفسه بسوارها، ثم يشدّ يدها لبابه مثل جرو متحمّس، ودعوة عرس جديدة تدخل من تحت الباب */
  couponcharm: (c) => { const {t, d, p} = c, z = ar(c), k = cast(c), cp = Math.max(.42, Math.min(c.at('كوبون|coupon', .4), d - 3)), tug = Math.max(cp + .9, Math.min(c.at('ترجع|come', d * .4), d - 1.8) - .06), wed = Math.max(tug + .7, Math.min(c.at('العرس|wedding', d * .7), d - .95) - .1), TY = 1236, GY = TY + 30;
    const pull = b(t, tug, .42), jerk = t > tug ? 3 * Math.sin((t - tug) * 7.4) * Math.exp(-(t - tug) * .5) : 0, nudge = t < tug ? Math.max(0, Math.sin((t - cp - .55) * 7)) * (t > cp + .55 ? 1 : 0) : 0, a = -7 - 30 * pull - .5 * jerk - 1.6 * nudge + 1 * sin(t, .4), ar0 = a * Math.PI / 180, EX = 704 - 16 * pull, EY = 1258, at = (x: number, y: number): [number, number] => [EX + x * Math.cos(ar0) - y * Math.sin(ar0), EY + x * Math.sin(ar0) + y * Math.cos(ar0)], wow = t > tug - .02 && t < tug + .75, seen = t > wed + .25, hop = (q: number) => t < q ? 0 : Math.abs(Math.sin((t - q) * 7)) * Math.exp(-(t - q) * 2.4);
    const party = io(t, wed - .1, .3); let o = halo(640, 930, 520, p.soft, .5);
    // زينة العرس فوقهم مطفية، وتضوّي على كلمة العرس
    o += bulbs(-160, 598, 1240, 598, 46, 13, t, party, [GOLD, RED, CREAM, GREEN], party);
    // هي خلف الطاولة، ويدها الثانية عليها
    const lean = -24 * pull, fx = 926 + lean, fy = 800 + 3 * sin(t, .35) - 10 * hop(wed + .25);
    o += G(fx, fy, bustier(z, t, {look: -1, up: seen ? .8 : t > tug ? .45 : .4, mood: seen ? 'grin' : wow ? 'wow' : t < cp + .1 ? 'smile' : 'grin'}, 400), 1.16, -2.4 * pull);
    // باب المتجر على طرف الطاولة وصاحبه خلف زجاجه
    const hi = b(t, tug + .1, .4), ring = t > wed ? Math.exp(-(t - wed) * 1.5) : t > tug ? .8 * Math.exp(-(t - tug) * 1.6) : 0;
    o += R(-70, TY - 8, 1220, 170, 0, WOOD) + R(-70, TY - 8, 1220, 16, 0, TAPE) + R(-70, 1392, 1220, 14, 0, BARK) + P('M-70 1306 H1150 M330 1352 H1150', BARK, 4, 'opacity=".28"');
    o += G(134, TY, minidoor(z, t, ring, hi, G(-4, -62, owner(z, t, {look: hi > .3 ? {x: .8, mouth: 'grin', brow: .5} : {x: .7, y: .4, mouth: 'smile'}, hands: [[-128, -200], [lerp(120, 132, hi), lerp(-200, -470, hi) + 18 * hi * sin(t, 1.6)]]}), .43)), .98);
    // ذراعها: الكوع على الطاولة والرسغ فوق
    const U = `M${f1(768 + lean)} 1096 C${f1(762 + lean)} 1176 ${f1(EX + 50)} 1252 ${f1(EX)} ${EY}`, V = `M${f1(1088 + lean)} 1096 C${f1(1134 + lean)} 1186 1094 1258 1008 1264`;
    o += P(V, k.rim, 104, 'opacity=".35"') + P(V, k.robe, 94) + P('M1010 1218 L1006 1308', k.trim, 11) + D('M1008 1228 C968 1222 920 1236 914 1258 C910 1286 958 1300 1008 1300Z', SKIN) + P('M924 1258 h40 M930 1276 h36', TAN, 4) + P(U, k.rim, 132, 'opacity=".35"') + P(U, k.robe, 122);
    // السوار: نصفه الخلفي، ثم الساعد، ثم نصفه الأمامي وتعليقاته
    const WY = -264, RX = 78, RY = 21, rim = (u: number, s: number): [number, number] => { const v = Math.PI * (1 - u); return at(RX * Math.cos(v) - 9 * pull * (1 - u), WY + s * RY * Math.sin(v) + 7 * pull * (1 - u)); }, arc = (s: number) => 'M' + Array.from({length: 13}, (_, i) => rim(i / 12, s).map(f1).join(' ')).join(' L');
    o += chain(arc(-1), 12, 8.5) + `<g transform="translate(${f1(EX)} ${EY}) rotate(${a.toFixed(2)})">` + G(0, -280, showhand(cl(pull) * (.55 + .45 * Math.exp(-Math.max(0, t - tug) * 1.4))), 1.02, 13 * pull + 1.6 * jerk) + D('M-34 -218 L-32 -300 H32 L34 -218Z', SKIN) + D('M-66 0 A66 66 0 0 0 66 0 L56 -232 H-56Z', k.rim, 'opacity=".35"') + D('M-61 0 A61 61 0 0 0 61 0 L51 -232 H-51Z', k.robe) + P('M-55 -232 Q0 -221 55 -232', k.trim, 13) + '</g>' + chain(arc(1), 14, 8.5);
    const sw = (i: number) => 4 * sin(t, .7, i * 1.7) + 9 * Math.exp(-Math.max(0, t - cp) * 2.6) * (t > cp ? Math.sin((t - cp) * 15 + i) : 0) + jerk * 2.6 + 9 * pull * Math.exp(-Math.max(0, t - tug) * 1.2), joy = hop(cp + .05) + hop(tug) + hop(wed + .3);
    const [dx, dy] = rim(.96, 1), [bx, by] = rim(.4, 1), [cx, cy] = rim(.04, 1);
    o += chain(`M${bx} ${by} L${bx} ${by + 26}`, 2, 6.5) + G(bx, by + 26, ringbox(c, t > cp ? (t - cp - .25) / .6 : 0), .8, sw(2)) + chain(`M${dx} ${dy} L${dx + 1} ${dy + 24}`, 2, 6.5) + G(dx + 1, dy + 22, gown(z, t, {hang: true, face: true, look: seen ? -.8 : -.7, up: seen ? .7 : .1, mood: seen || t > tug ? 'grin' : 'smile', sl: 26 + 70 * joy, sr: 26 + 70 * joy}), .33, sw(1));
    // الكوبون: ينطّ من عند الباب ويشبك نفسه، ثم يجري وسلسلته مشدودة
    const fly = io(t, cp - .5, .5), run = pull > .55 ? 1 : 0, home = 452, x = t < cp ? lerp(250, home, fly) : lerp(home, 316, pull) - 5 * nudge - (run ? 6 * Math.abs(sin(t, 2.2)) : 0), y = GY - (t < cp ? 190 * Math.sin(fly * Math.PI) : 16 * hop(cp + .1) + 9 * nudge + (run ? 5 * Math.abs(Math.sin(t * 15)) : 0)), tip = t < cp ? lerp(-26, 0, fly) : -13 * pull - 3 * nudge, tr = tip * Math.PI / 180, lx = x + 204 * Math.sin(tr), ly = y - 204 * Math.cos(tr);
    if (t > cp - .1) o += chain(`M${f1(cx)} ${f1(cy)} Q${f1((cx + lx) / 2)} ${f1((cy + ly) / 2 + 62 * Math.max(0, 1 - pull))} ${f1(lx + 6)} ${f1(ly)}`, Math.round(lerp(10, 11, pull)), 7.5);
    o += run ? [0, 1, 2].map((i) => { const q = ((t - tug) * 1.9 + i / 3) % 1; return C(x + 96 + 70 * q, GY - 6 - 32 * q, 7 + 14 * q, TAPE, op(.8 * (1 - q))); }).join('') : '';
    o += O(x, GY + 2, 92 - .2 * (GY - y), 9, '#000', 'opacity=".16"') + G(x, y, slip(c, t, t < cp ? {look: .9, up: .1, mood: 'wow'} : {look: seen ? -.6 : run || nudge > .2 ? -.95 : .7, up: seen ? .5 : run ? 0 : -.35, mood: 'grin'}, .5 + .5 * sin(t, 1.5), t * 15, run), 1, tip);
    if (t > cp) o += spark(cx, cy, (t - cp) / .5, CREAM, 30, 92, 10);
    // دعوة جديدة تنزلق من تحت الباب ثم تقف وتفتح نفسها
    const sl = io(t, wed, .32), st = b(t, wed + .26, .34), IX = 118; if (sl > 0) o += `<clipPath id="ss6slit"><rect x="-70" y="${TY - 2}" width="700" height="240"/></clipPath><g clip-path="url(#ss6slit)">` + (st > 0 ? '' : M(IX, lerp(TY - 6, 1366, sl), invite(t, {}, 0), 1, .46)) + '</g>' + (st > 0 ? M(IX, 1382 - 22 * hop(wed + .5), O(0, 2, 104, 10, '#000', 'opacity=".16"') + invite(t, {look: .8, up: -.3, mood: 'grin'}, b(t, wed + .42, .4)), 1.04, 1.04 * lerp(.46, 1, st)) : '');
    return flip(c, o); },
  /* الختام: الزبونة رجعت ومعها بنت خالتها، فيُفرش لهما الطريق، والقطّ يفسح مكاناً ويمدّ صاحب المتجر رجليه أخيراً */
  feetdoneposter: (c) => { const {t, d, p} = c, z = ar(c), k = cast(c), pv = Math.max(1.9, Math.min(c.at('جهز|pave', d * .37), d - 3.9)) - .05, nm = Math.max(pv + 1, Math.min(c.at('لنوميا|ستور|lynomia', d * .56), d - 2.6)), ft = Math.min(nm, pv + .9), FL = 1285, MX = 504, FY = 868, S0 = .84;
    const wake = cl((t - ft + .96) / .1), scoot = b(t, ft - .76, .34), legs = b(t, ft - .5, .62), rest = io(t, ft - .1, .5), ding = t > nm - .06 ? Math.exp(-(t - nm) * .75) : 0, by = 4 * sin(t, .35);
    // الحائط والأرض، ورفّ عليه الشال، وبرواز القلب
    let o = R(-70, 1176, 1220, FL - 1176, 0, p.soft, 'opacity=".3"') + R(-70, 1168, 1220, 10, 0, p.soft);
    o += G(196, 846, stowed(t, {look: t > .7 && t < pv ? .8 : .2, up: t > nm ? .5 : 0, mood: t > .8 ? 'grin' : 'smile'}), 1) + R(56, 846, 280, 18, 6, BARK) + Q.map((s) => P(`M${196 + s * 96} 864 V884 L${196 + s * 70} 864`, BARK, 9)).join('');
    o += G(MX, 656, R(-72, -65, 144, 130, 12, p.pop) + R(-59, -52, 118, 104, 7, WH) + G(0, 5, D(HEART, RED), 1.3 + .07 * sin(t, .8)));
    // باب المحل: مفتوح على برّا، والجرس فوقه
    const a = 1.36 * io(t, -.35, .8), lx = 724 + 300 * Math.cos(a), lz = 30 * Math.sin(a);
    o += R(704, 700, 340, 508, 10, k.dk ? p.ink : p.pop) + `<clipPath id="ss7door"><rect x="724" y="720" width="300" height="700"/></clipPath>` + R(724, 720, 300, 488, 3, p.vivid) + `<g clip-path="url(#ss7door)">` + R(724, 1120, 300, 88, 0, p.ink, 'opacity=".28"') + '</g>' + R(724, 720, 300, 488, 3, CREAM, 'opacity=".12"');
    o += D(`M724 720 L${f1(lx)} ${f1(720 + lz)} V${f1(1208 - lz)} L724 1208Z`, WOOD) + D(`M${f1(lerp(724, lx, .16))} ${f1(752 + lz * .2)} L${f1(lerp(724, lx, .84))} ${f1(752 + lz * .8)} V1000 L${f1(lerp(724, lx, .16))} 1000Z`, CREAM) + R(716, 1200, 316, 12, 4, STEEL);
    o += C(826, 606, 10, LEAD) + P('M826 606 H874 V616', LEAD, 7) + G(874, 654, bell(GOLD, t, ding), .52) + (ding > .12 ? Q.map((s) => [0, 1].map((i) => P(`M${874 + s * (58 + i * 24)} ${628 - i * 8} q${s * 14} 24 0 ${48 + i * 16}`, p.pop, 7, op(ding * (1 - .35 * i)))).join('')).join('') : '');
    // طريقها مفروش: سجادة تنفرد من عنده لعندها
    const run = io(t, pv, .75), xe = lerp(676, 1100, run); if (run > 0) o += D(`M684 1232 H${f1(xe)} L${f1(xe + 8)} 1277 H668Z`, RED) + D(`M681 1239 H${f1(xe + 1)} v5 H680Z M672 1265 H${f1(xe + 6)} v5 H670Z`, GOLD);
    // الزبونة وبنت خالتها على ذراعها
    const bump = (x: number) => { const u = cl((xe - x + 40) / 80); return run > 0 && run < 1 ? 20 * Math.sin(u * Math.PI) : 0; }, q1 = io(t, -.45, 1.1), q2 = io(t, .3, 1.15), lady = (q: number, x0: number, x1: number, s: string) => { const g = G(lerp(x0, x1, q), lerp(1200, 1258, q) - bump(x1), s, lerp(.74, .85, q)); return q < .55 ? `<g clip-path="url(#ss7door)">${g}</g>` : g; };
    const moving = (q: number) => q > 0 && q < 1 ? 1 : 0, hey = t < pv + .2 || t > nm;
    o += q2 > 0 ? lady(q2, 926, 948, guest(z, t, {look: t > nm ? -.8 : t > 1.6 && t < pv ? -.2 : -.8, up: t > 1.6 && t < pv ? -.5 : 0, mood: t > 1.5 ? 'grin' : 'wow', side: -1, walk: moving(q2), arms: [[-78, -262], [100, -204]], held: G(100, -90, purse(c), .56, 3 * sin(t, .8, 1))}, CREAM, GREEN)) : '';
    o += lady(q1, 840, 812, her(z, t, {look: t > .75 && t < 1.7 ? .85 : -.85, up: 0, mood: 'grin', side: 1, walk: moving(q1), arms: [[-140 + 5 * sin(t, hey ? 1.7 : .6), -456 + (hey ? 12 : 4) * sin(t, hey ? 1.7 : .6)], [lerp(116, 128, cl(q2)), lerp(-198, -276, cl(q2))]], held: G(-112, -384, G(0, 116, purse(c), .56), 1, 4 * sin(t, .8))}));
    if (run > 0 && run < 1) o += G(xe + 4, 1240, C(0, 0, lerp(38, 16, run), RED) + P('M0 0 m-14 0 a14 14 0 1 1 14 14 a22 22 0 0 1 -22 -22', CREAM, 5), lerp(1, .5, run), xe * 2);
    // المكتب نفسه وعليه كاسة شاي
    o += G(436, 1200, desk(c, 380, 170)) + G(286, 1032, P('M-9 -58 q-10 -16 0 -30 t0 -30', p.soft, 6, op(.55 + .3 * sin(t, .5))) + P('M11 -60 q10 -14 0 -28 t0 -28', p.soft, 6, op(.55 + .3 * sin(t, .5, 2))) + D('M-22 -46 H22 L15 0 H-15Z', RUST) + D('M-24 -54 H24 L22 -40 H-22Z', WH, 'opacity=".9"') + R(-28, -5, 56, 8, 4, WH));
    // البوف والقطّ
    o += R(40, 1141, 230, 118, 26, k.dk ? p.vivid : p.pop) + R(40, 1190, 230, 11, 0, WH, 'opacity=".3"') + Q.map((s) => R(155 + s * 84 - 10, 1256, 20, 29, 5, BARK)).join('');
    o += G(lerp(152, 100, scoot), 1146, puss(t, wake * (t > nm + 1.1 ? 0 : 1), scoot), .78);
    // كرسيه نفسه
    o += R(MX - 124, 762, 248, 400, 82, p.soft) + R(MX - 100, 786, 200, 340, 64, '#000', 'opacity=".07"');
    const arm = (s: number, e1: [number, number], h1: [number, number]) => P(`M${f1(MX + s * 116)} ${f1(FY + 156 + by)} L${f1(MX + e1[0])} ${f1(FY + e1[1] + by)} L${f1(MX + h1[0])} ${f1(FY + h1[1] + by)}`, p.pop, 53) + C(MX + h1[0], FY + h1[1] + by, 28, SKIN);
    const back = rest > .45, la = arm(-1, [lerp(-176, -202, rest), lerp(238, 72, rest)], [lerp(-128, -84, rest), lerp(262, -4, rest)]);
    if (back) o += la;
    o += G(MX, FY + by, torso(c, 330) + head(t, rest > .5 ? {x: 0, y: -.1, eyes: 'calm', mouth: 'smile'} : t < pv ? {x: .9, y: 0, mouth: 'grin', brow: .7} : t < ft - .5 ? {x: .55, y: .7, mouth: 'smile'} : {x: -.9, y: .8, mouth: 'smile', brow: .5}), S0, lerp(0, -2.4, rest));
    // المقعد، ثم رجلاه من الأرض إلى البوف
    o += R(MX - 134, 1140, 268, 56, 24, p.soft) + R(MX - 134, 1174, 268, 22, 11, '#000', 'opacity=".1"') + Q.map((s) => P(`M${MX + s * 104} 1194 L${MX + s * 116} 1276`, BARK, 17)).join('');
    const kx = 350, ky = lerp(1112, 1112, legs), wig = t > ft + .2 ? 5 * sin(t, 1.4) : 0; o += R(MX - 92, 1086, 178, 72, 34, p.ink);
    o += [[22, -13, 0], [0, 0, 1]].map(([dx, dy, i]) => P(`M${MX - 40 + dx} ${1118 + dy} L${kx + dx} ${ky + dy}`, p.ink, 57) + G(kx + dx, ky + dy, shin(c, cl(legs) + (legs > 1 ? (legs - 1) * .5 : 0), !!i, i ? wig : -wig))).join('');
    if (!back) o += la;
    // الجوال بيده وظهره لنا
    const tap = t > pv - .35 && t < ft ? 1 : 0, hx = MX + lerp(92, 74, rest), hy = FY + lerp(196, 214, rest) + by;
    o += P(`M${MX + 116} ${f1(FY + 156 + by)} L${MX + 146} ${f1(FY + 250 + by)} L${f1(hx + 18)} ${f1(hy + 40)}`, p.pop, 53) + G(hx, hy, R(-33, -62, 66, 122, 13, ASH) + R(-33, -62, 60, 122, 13, WH) + R(-24, -53, 24, 34, 9, LEAD) + C(-12, -43, 5, HAIR) + C(-12, -30, 5, HAIR), 1 + (tap ? .03 * sin(t, 1.8) : 0), lerp(-9, -24, rest)) + C(hx + 16, hy + 40, 28, SKIN) + [0, 1, 2].map((i) => P(`M${f1(hx + 26 - i * 2)} ${f1(hy + 12 + i * 17)} h-30`, SKIN, 15)).join('');
    const app = c.at('تطبيق|app', nm - .6); o += spark(hx, hy - 6, (t - pv + .25) / .55, k.dk ? p.pop : p.vivid, 74, 112, 9) + spark(hx, hy - 6, (t - app) / .55, k.dk ? p.pop : p.vivid, 74, 112, 9);
    if (t > nm + .1) o += [[84, 948, .62], [150, 912, .46]].map(([x, y, q], i) => { const u = ((t - nm - .1) * .55 + i * .45) % 1; return G(x + 8 * Math.sin(u * 7), y + 40 - 60 * u, D(HEART, RED), q * Math.min(1, u * 5), 8 * Math.sin(u * 6), Math.min(1, (1 - u) * 3)); }).join('');
    return flip(c, o); },
};
