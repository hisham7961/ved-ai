/* مشاهد هايدروجين: علبة ساكتة عالرفّ، لحدّ ما ينضاف إلها مين يحكي عنها.
   خيطان بصريّان: علامة + المائلة كما في الشعار، ولاصق الفم ✕ الذي يدور ٤٥ درجة فيصير +. رسم توضيحي بلا اسم ماركة. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, width, type Ctx, type Pal} from './kit';
import {GOLD, RED, WOOD, BARK, SKIN} from './goods';
import {pot, rack} from './care';
import {face} from './gear';
type Sc = (c: Ctx) => string;
const WH = '#FFFFFF', HAIR = '#2B2320', CARD = '#D9A25E', CARD2 = '#C28842', TAPE = '#F2D3A0', SK = .197;
const f1 = (n: number) => n.toFixed(1), poly = (a: number[][]) => 'M' + a.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L') + 'Z';
/** علامة + بميل الشعار نفسه: r نصف ارتفاعها. */
const plusD = (r: number) => { const a = r * .37, w = r * .97; return poly([[-a, -r], [a, -r], [a, -a], [w, -a], [w, a], [a, a], [a, r], [-a, r], [-a, a], [-w, a], [-w, -a], [-a, -a]].map(([x, y]) => [x - y * SK, y])); };
const plus = (x: number, y: number, r: number, c: string, k = 1, rot = 0, x2 = '') => G(x, y, D(plusD(r), c, x2), k, rot);
const sk = (x: number, y: number, s: string) => `<g transform="translate(${f1(x)} ${f1(y)}) skewX(-11.1)">${s}</g>`;
const xy = (x: number, y: number, sx: number, sy: number, s: string, r = 0) => Math.abs(sx) < .01 || Math.abs(sy) < .01 ? '' : `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
/** عبوة واقفة: مرساتها القاعدة. */
const put = (s: string, x: number, y: number, k = 1, r = 0) => G(x, y, G(0, -100, s), k, r);
const el = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${x2}/>`;
/** بيت عنكبوت في زاوية: ينفتح نحو اليمين والأسفل. */
const web = (L: number, c: string, w = 4) => { const A = [0, 23, 46, 68, 90].map((a) => a * Math.PI / 180), q = (r: number, a: number) => f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a));
  return P(A.map((a) => `M0 0L${q(L, a)}`).join('') + [.36, .62, .88].map((k) => 'M' + q(L * k, 0) + A.slice(1).map((a, i) => `Q${q(L * k * .82, (a + A[i]) / 2)} ${q(L * k, a)}`).join('')).join(''), c, w); };
/** عين بجفن: lid من ٠ مفتوحة إلى ١ مغمضة. */
const eye = (x: number, r: number, lid: number, px: number, py: number, p: Pal) => { const c = -r + 2 * r * cl(lid, 0, .97), q = Math.sqrt(Math.max(0, r * r - c * c)); return G(x, 0, C(0, 0, r, WH) + C(px, py, r * .5, p.ink) + C(px - r * .17, py - r * .2, r * .15, WH) + (lid > .02 ? D(`M${f1(-q)} ${f1(c)}A${r} ${r} 0 ${c > 0 ? 1 : 0} 1 ${f1(q)} ${f1(c)}Z`, p.deep, `stroke="${p.deep}" stroke-width="5"`) + P(`M${f1(-q - 2)} ${f1(c)}H${f1(q + 2)}`, p.ink, 6) : '')); };
type Mood = {lid?: number; px?: number; py?: number; brow?: number; up?: number; arc?: number; mouth?: string};
/** العلبة البطلة: مرساتها منتصف القاعدة، ٣٠٠×٣٩٠، وجهها هو الحكاية. brow موجب = حزن. */
const carton = (p: Pal, m: Mood) => { const {lid = 0, px = 0, py = 0, brow = 0, up = 0, arc = 0, mouth = ''} = m, w = -330 - up;
  return D('M146 0L196 -34V-424L146 -388Z', p.deep) + D('M-150 -386L-104 -424H196L150 -386Z', p.soft) + R(-150, -392, 300, 392, 8, p.pop) + P('M-150 -356H150', p.deep, 5, 'opacity=".5"')
    + R(-116, -92, 232, 72, 13, WH) + G(-70, -60, pot.jar(p.deep, GOLD), .35) + R(-24, -76, 116, 13, 6.5, p.soft) + R(-24, -50, 76, 13, 6.5, p.soft)
    + G(0, -268, eye(-64, 40, lid, px, py, p) + eye(64, 40, lid, px, py, p)) + P([-1, 1].map((i) => `M${104 * i} ${f1(w + 11 * brow)}Q${73 * i} ${f1(w - 2 * arc)} ${42 * i} ${f1(w - 11 * brow)}`).join(''), p.ink, 10) + mouth; };
/** علبة مكمّلات: غطاء غامق حتى تُرى على الزجاج الأبيض. */
const jarOf = (c: string, lid: string) => R(-58, -44, 116, 144, 20, c) + R(-62, -88, 124, 52, 12, lid) + [-34, 0, 34].map((x) => P(`M${x} -76V-50`, WH, 5, 'opacity=".5"')).join('') + R(-58, 2, 116, 60, 0, WH) + C(-24, 32, 12, GOLD) + C(6, 32, 12, c) + C(34, 32, 12, GOLD);
/** ذراع وكفّ بلون أفتح. */
const arm = (d: string, x: number, y: number, c: string, glove: string) => P(d, c, 19) + C(x, y, 21, glove);
const strip = (L: number, h: number, c: string) => D(`M${-L} ${-h}H${L}l-9 ${h / 2}l9 ${h / 2}l-9 ${h / 2}l9 ${h / 2}H${-L}l9 ${-h / 2}l-9 ${-h / 2}l9 ${-h / 2}Z`, c);
/** اللاصق: شريطان متقاطعان. a=45 يعني ✕ وa=0 يعني +. */
const tape = (L: number, h: number, a: number) => G(0, 0, strip(L, h, CARD), 1, a) + G(0, 0, strip(L, h, TAPE), 1, a + 90);
/** ناس من الجنب بلا ملامح، وجههم لليمين وdir=-1 لليسار. tilt موجب = راسه لتحت. low أسفل الجذع. */
type Who = {k: 'cap' | 'scarf' | 'old' | 'man'; top: string; head?: string; tilt?: number; dir?: number; look?: number; low?: number; over?: string; legs?: string};
const NOSE = D('M26 -50C38 -44 48 -34 46 -28C44 -21 33 -21 26 -22Z', SKIN) + el(12, -14, 22, 17, SKIN);
const HEADS: Record<Who['k'], (c: string) => string> = {
  man: (c) => C(0, -36, 37, SKIN) + NOSE + D('M32 -52C28 -86 -44 -88 -41 -32C-40 -12 -32 0 -22 4C-24 -14 -18 -26 -8 -34C8 -36 24 -42 32 -52Z', c) + C(-9, -28, 8, SKIN),
  cap: (c) => C(0, -36, 37, SKIN) + NOSE + D('M-38 -44C-40 -14 -32 -2 -23 3C-24 -16 -20 -30 -8 -40Z', HAIR) + D('M-39 -42C-42 -90 34 -92 36 -50L66 -45Q71 -36 60 -36L-36 -37Z', c) + C(-9, -26, 8, SKIN),
  old: (c) => C(0, -36, 37, SKIN) + NOSE + D('M-30 -58C-50 -46 -44 0 -24 4C-24 -12 -16 -20 -10 -32C-14 -44 -20 -54 -30 -58Z', c) + el(33, -17, 15, 6.5, c, 'transform="rotate(12 33 -17)"') + P('M22 -54L36 -50', c, 7) + C(-9, -28, 8, SKIN),
  scarf: (c) => D('M34 -64C6 -92 -50 -78 -47 -32C-46 -6 -56 10 -58 34C-30 56 26 54 48 34C42 22 34 12 26 2C36 -10 40 -46 34 -64Z', c) + el(14, -34, 24, 30, SKIN) + D('M26 -50C38 -44 46 -34 44 -29C42 -23 34 -22 27 -23Z', SKIN),
};
const side = (x: number, y: number, s: number, w: Who) => xy(x, y, s * (w.dir || 1), s, (w.legs ? R(-32, 70, 27, 96, 10, w.legs) + R(5, 70, 27, 96, 10, w.legs) + R(-32, 150, 40, 16, 8, w.legs) + R(5, 150, 42, 16, 8, w.legs) : '') + R(-13, -60, 27, 40, 10, SKIN) + D(`M-48 ${w.low || 92}V4C-48 -30 -24 -38 2 -38C32 -38 46 -14 46 12V${w.low || 92}Z`, w.top) + G(0, -42, xy(0, 0, w.look ?? 1, 1, HEADS[w.k](w.head || HAIR)), 1, w.tilt || 0) + (w.over || ''));
/** ذراع قريبة: خطّ أغمق حولها حتى تُرى فوق الجذع. */
const near = (d: string, c: string, edge: string) => P(d, edge, 30, 'opacity=".35"') + P(d, c, 23);
const CROWD = (p: Pal): Who[] => [{k: 'cap', top: WH, head: GOLD}, {k: 'scarf', top: p.pop, head: p.soft}, {k: 'old', top: GOLD, head: WH}, {k: 'man', top: p.soft}];

export const HYDROGEN: Record<string, Sc> = {
  silentbox: (c) => { const {t, p} = c, h = c.at('حدا', 1.7), sad = io(t, h - .2, .6), ph = (t / 2.4 + .3) % 1, look = ph < .8 ? lerp(1, -1, ph / .8) : lerp(-1, 1, io(ph, .8, .2));
    const nb = (x: number, w: number, hh: number) => D(`M${x + w / 2 - 3} 1046l26 -18v${-hh}l-26 18Z`, p.vivid, 'opacity=".55"') + D(`M${x - w / 2} ${1046 - hh}l24 -18h${w + 2}l-26 18Z`, p.pop, 'opacity=".8"') + R(x - w / 2, 1046 - hh, w, hh, 6, p.deep) + R(x - w / 2 + 16, 1046 - hh * .5, w - 32, hh * .28, 8, p.soft, 'opacity=".55"') + R(x - w / 2 + 16, 1046 - hh * .8, w - 52, 12, 6, p.soft, 'opacity=".55"');
    let o = R(60, 608, 960, 444, 28, p.deep, 'opacity=".38"') + nb(138, 118, 268) + nb(262, 92, 190) + nb(828, 100, 222) + nb(944, 108, 300) + rack(60, 1046, 960) + G(1010, 616, web(170, p.soft, 4), 1, 90, .75);
    const m = lerp(12, -22, sad), breath = 1 + .009 * sin(t, .35), lean = 2.2 * sad;
    o += xy(540, 1046, 1.02, 1.02 * breath, G(-148, -4, web(118, p.soft, 4.4), 1, 180, .9) + carton(p, {lid: lerp(.3, .56, sad), px: 15 * look, py: lerp(10, 17, sad), brow: lerp(.4, 1.2, sad), mouth: P(`M-34 -166q34 ${f1(m)} 68 0`, p.ink, 11)}) + G(150, -390, web(104, WH, 4.2), 1, 90, .85), -lean);
    CROWD(p).forEach((w, i) => { const x = 1250 - ((t * 170 + i * 400 + 130) % 1600), bob = 7 * Math.abs(sin(t, 1.5, i)), ph1 = i !== 1;
      o += side(x, 1262 - bob, 1.46, {...w, dir: -1, tilt: ph1 ? 17 : 4, low: 92 + bob / 1.46 - 2, over: ph1 ? near('M-6 0L6 48L44 26', w.top, p.ink) + C(50, 22, 13, SKIN) + G(60, 6, R(-8, -26, 16, 50, 5, p.ink) + R(-11, -20, 5, 38, 2, WH), 1, -14) : near('M-4 0L-2 60L14 84', w.top, p.ink)}); });
    return o + R(-70, 1386, 1220, 12, 0, p.deep); },
  mutebox: (c) => { const {t, p} = c, sp = c.at('بتحكي|تحكي', 1.3), cu = c.at('الزبون|زبون', 1.8), who = c.at('حدا', 2.6), sh = c.at('شو', 3.4);
    const push = Math.max(0, sin(t, 1.7)), pan = io(t, cu - .75, .85), s = lerp(1.46, 1.38, pan), bx = lerp(548, 728, pan), go = io(t, cu - .7, .85), q = b(t, sh - .12, .35), hx = 74 + 12 * push, hy = -110 + 5 * push;
    let o = el(540, 1392, 480, 18, p.vivid, 'opacity=".14"');
    // العلبة لحالها بالنصّ، تشدّ اللاصق عن تمّها. ثم تنزاح الكاميرا للزبون
    o += xy(bx, 1392, s * (1 + .012 * push), s * (1 - .012 * push), carton(p, {px: lerp(0, -15, pan) + 8 * sin(t, .6) * (1 - pan), py: 5, brow: .9, up: 6 + 6 * push}) + G(0, -166, C(0, 0, 30 + 10 * push, p.ink) + tape(80 + 7 * push, 21, 45)) + [-1, 1].map((i) => arm(i < 0 ? `M-148 -146Q-200 -104 -176 -66T${-hx} ${hy}` : `M172 -62Q150 -28 ${hx} ${hy}`, hx * i, hy, p.deep, p.soft)).join(''));
    const dots = [0, 1, 2].map((i) => C(-58 + i * 58, 8 - 20 * Math.max(0, sin(t, 1.3, -i * .9)), 17, WH)).join('');
    o += G(bx + 122, 676, R(-126, -60, 252, 118, 42, p.vivid) + D('M-50 50L-34 102L18 50Z', p.vivid) + dots, b(t, sp - .5, .4));
    // اللي ناقص: مكان فاضي لحدا يشرح
    const g = b(t, who - .12, .4), ds = `fill-opacity=".4" stroke="${p.deep}" stroke-width="6" stroke-dasharray="16 13" stroke-dashoffset="${f1(-t * 22)}"`; o += G(382, 1392, G(0, -166, D('M-46 166V6C-46 -28 -24 -38 0 -38C24 -38 46 -28 46 6V166Z', p.soft, ds) + C(0, -80, 37, p.soft, ds) + T(0, 76, '؟', 92, p.deep)), 1.68 * g);
    // الزبون
    const cx = lerp(-250, 162, go), w = go < 1 ? 1 : 0; o += side(cx, 1392 - 166 * 1.86 - w * 9 * Math.abs(sin(t, 1.7)), 1.86, {k: 'cap', top: GOLD, head: p.deep, tilt: -9 + 2 * sin(t, .5), legs: p.vivid, over: near('M-4 2L4 54L34 6', GOLD, p.ink) + C(36, -2, 13, SKIN)});
    o += q > 0 ? G(250, 742, R(-190, -72, 380, 136, 40, p.deep) + D('M-86 56L-70 112L-22 56Z', p.deep) + T(0, 26, 'شو فيها؟', 76, WH), q, 2 * sin(t, .5)) : G(188, 790, C(0, 0, 58, p.deep) + D('M-26 46L-14 92L16 50Z', p.deep) + T(0, 24, '؟', 76, WH), b(t, cu, .35));
    return o; },
  plusglass: (c) => { const {t, p} = c, th = c.at('تلات|ثلاث', 1.2), X = 540, Y = 1000, W0 = 292, H0 = 284, V0 = 238, gp = 8, dy = H0 / 2 + gp + V0 / 2;
    const Z = [c.at('فرنسا|فرنسة', 3.3), c.at('إيطاليا|ايطاليا', 5.9), c.at('السويد|سويد', 8.7)], A = [c.at('للبشرة|بشرة', 2.55), c.at('للعناية|عناية', 4.5), c.at('للشعر|شعر', 7.3), c.at('المكمّلات|مكمّلات', 7.7)];
    const lamp = (a: number) => t < a ? 0 : t < a + .24 ? (Math.sin((t - a) * 52) > 0 ? .9 : .25) : 1, hit = Z.reduce((q, a) => q + (t > a ? Math.exp(-(t - a) * 5) : 0), 0), all = lamp(Z[2]);
    const out = (m: number) => poly([[-W0 / 2, -dy - V0 / 2], [W0 / 2, -dy - V0 / 2], [W0 / 2, -H0 / 2], [W0 * 1.5 + gp, -H0 / 2], [W0 * 1.5 + gp, H0 / 2], [W0 / 2, H0 / 2], [W0 / 2, dy + V0 / 2], [-W0 / 2, dy + V0 / 2], [-W0 / 2, H0 / 2], [-W0 * 1.5 - gp, H0 / 2], [-W0 * 1.5 - gp, -H0 / 2], [-W0 / 2, -H0 / 2]].map(([x, y]) => [(x - y * SK) * m, y * m]));
    const small = io(t, th - .5, .5), run = (q: number) => P(out(1), WH, 9, `pathLength="1" stroke-dasharray=".05 .95" stroke-dashoffset="${(-(t * .16 + q) % 1).toFixed(4)}" opacity=".85"`);
    let o = C(X, Y, 418 + 6 * sin(t, .3), p.deep, `opacity="${(.26 + .1 * all + .1 * Math.min(1, hit)).toFixed(3)}"`) + G(X, Y, PD(out(1), p.pop, 7, io(t, th - .7, .9)));
    // خزانة زجاج مائلة بميل الشعار، والعبوة داخلها واقفة
    const vit = (x: number, y: number, w: number, h: number, lit: number, item: string, k: number) => k <= 0 ? '' : sk(x, y, `<g opacity="${cl(k * 2).toFixed(2)}">` + R(-w / 2, -h / 2, w, h, 20, p.deep) + R(-w / 2, -h / 2, w, h, 20, p.pop, `opacity="${lit}"`) + R(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 12, p.vivid) + R(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 12, p.pop, 'opacity=".2"') + R(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 12, p.light, `opacity="${lit}"`) + R(-w / 2 + 13, h / 2 - 35, w - 26, 22, 6, p.soft, `opacity="${.25 + .75 * lit}"`) + R(-w / 2 + 24 + (w - 90) * (.5 + .5 * sin(t, .13, x)), -h / 2 + 13, 38, h - 48, 0, WH, `opacity="${.08 + .3 * lit}"`) + '</g>') + item;
    const drop = (s: string, x: number, base: number, sc: number, a: number, lit: number) => { const q = b(t, a - .1, .42), gh = .2 * cl((t - th - .7) * 3); return q <= 0 ? (gh > 0 ? `<g opacity="${gh.toFixed(3)}">${put(s, x, base, sc, 0)}</g>` : '') : `<g opacity="${((.72 + .28 * lit) * Math.max(gh, cl((t - a + .1) * 8))).toFixed(3)}">` + put(s, x, base - 110 * (1 - q), sc, 2.4 * sin(t, .33, x)) + '</g>'; };
    const kv = (i: number) => b(t, th - .1 + i * .17, .5), L = Z.map(lamp), off = (k: number, d: number) => d * (1 - k);
    const k0 = kv(0), k1 = kv(1), k2 = kv(2), ty = Y - dy, by = Y + dy;
    o += vit(X + dy * SK, ty + off(k2, 200), W0, V0, L[2], drop(pot.wash(GOLD, p.vivid), X + dy * SK - 12, ty + V0 / 2 - 32, 1.08, A[2], L[2]), k2) + vit(X - dy * SK, by - off(k2, 200), W0, V0, L[2], drop(jarOf(p.pop, p.vivid), X - dy * SK - 14, by + V0 / 2 - 32, .98, A[3], L[2]), k2);
    o += vit(X + W0 + gp + off(k0, 330), Y, W0, H0, L[0], drop(pot.jar(p.pop, GOLD), X + W0 + gp - 8, Y + H0 / 2 - 32, 1.3, A[0], L[0]), k0) + vit(X - W0 - gp - off(k1, 330), Y, W0, H0, L[1], drop(pot.tube(p.deep, GOLD), X - W0 - gp - 16, Y + H0 / 2 - 32, 1.12, A[1], L[1]), k1);
    // القلب: هايدروجين
    o += (k0 > .9 && k1 > .9 && k2 > .9 ? G(X, Y, run(0) + run(.5)) : '') + `<g opacity="${small}">` + sk(X, Y, R(-W0 / 2, -H0 / 2, W0, H0, 20, p.deep) + R(-W0 / 2 + 13, -H0 / 2 + 13, W0 - 26, H0 - 26, 12, p.pop, `opacity="${(.25 + .4 * Math.min(1, hit)).toFixed(2)}"`)) + '</g>' + plus(X, Y, lerp(286, 96, small) * (1 + .1 * Math.min(1, hit) + .03 * sin(t, .7)), WH);
    const join = (x: number, y: number, w: number, h: number, on: number) => sk(x, y, R(-w / 2, -h / 2, w, h, 6, on > 0 ? GOLD : p.pop));
    if (k0 > .9) o += join(X + W0 / 2 + 4, Y, 22, 74, L[0]); if (k1 > .9) o += join(X - W0 / 2 - 4, Y, 22, 74, L[1]); if (k2 > .9) o += join(X + (H0 / 2 + 4) * SK, Y - H0 / 2 - 4, 74, 22, L[2]) + join(X - (H0 / 2 + 4) * SK, Y + H0 / 2 + 4, 74, 22, L[2]);
    const tag = (x: number, y: number, s: string, a: number, i: number) => { const w = width(s, 62) + 84; return G(x, y, P(`M${-w * .28} 0V40M${w * .28} 0V40`, p.soft, 6) + R(-w / 2, 38, w, 104, 24, GOLD) + T(0, 111, s, 62, p.vivid), b(t, a - .04, .42), 3 * sin(t, .42, i)); };
    o += tag(862, Y + H0 / 2 - 4, 'فرنسا', Z[0], 0) + tag(196, Y + H0 / 2 - 4, 'إيطاليا', Z[1], 2) + (t > Z[2] - .05 ? P(`M${X - 110} ${ty - 40}H112`, p.soft, 9, `opacity="${cl((t - Z[2] + .05) * 6)}"`) : '') + tag(238, ty - 38, 'السويد', Z[2], 4);
    const r = cl((t - Z[2] - .1) / .7); return o + (r > 0 && r < 1 ? G(X, Y, P(out(1 + .1 * r), WH, 12 * (1 - r), `opacity="${(1 - r).toFixed(2)}"`)) : ''); },
  guidekit: (c) => { const {t, p} = c, op = c.at('بيجيك|يجيك', 1) - .3, gd = c.at('دليل', 1.4), mt = c.at('مواد', 2.4), sh = c.at('عرض', 2.85), ph = c.at('صيدلي', 3.15);
    const k = io(t, op, .55), an = k * Math.PI / 2, H = lerp(430, 250, k), a = 236, d = 190, ju = t < op ? 1.6 * Math.sin(t * 17) * Math.exp(-((t * 1.6) % 1) * 3) : 0;
    const S0 = Math.sin(.245), C0 = Math.cos(.245), pr = (x: number, y: number, zz: number) => { const z = zz * C0 + y * S0, q = 2400 / (2400 - z); return [540 + x * q, 1272 - (y * C0 - zz * S0) * q]; };
    const quad = (v: number[][], f: string, e2 = '') => D(poly(v.map(([x, y, z]) => pr(x, y, z))), f, e2), cs = H * Math.cos(an), sn = H * Math.sin(an), ed = `stroke="${CARD2}" stroke-width="5" stroke-linejoin="round"`;
    let o = el(540, 1376, 470, 18, p.vivid, 'opacity=".12"');
    if (k > 0) o += quad([[-a, 0, -d], [a, 0, -d], [a, cs, -d - sn], [-a, cs, -d - sn]], CARD, ed) + quad([[-a, 0, d], [-a, 0, -d], [-a - sn, cs, -d], [-a - sn, cs, d]], CARD, ed) + quad([[a, 0, d], [a, 0, -d], [a + sn, cs, -d], [a + sn, cs, d]], CARD, ed) + quad([[-a, 0, d], [a, 0, d], [a, 0, -d], [-a, 0, -d]], TAPE, ed);
    // المظلّة: صارت صيدلية
    const up = b(t, ph - .16, .5), n = 9, aw = 90, tb = 1150; if (up > 0) o += `<g transform="translate(540 ${tb}) scale(1 ${up.toFixed(4)}) translate(0 ${-tb})">` + P('M-374 700V1140M374 700V1140', p.vivid, 18) + Array.from({length: n}, (_, i) => D(`M${-405 + i * aw} 672H${-405 + i * aw + aw + .5}V748A${aw / 2} 38 0 0 1 ${-405 + i * aw} 748Z`, i % 2 ? p.soft : p.deep)).join('') + R(-420, 650, 840, 32, 10, p.vivid) + '</g>';
    // الدليل يطلع مسكّراً من الكرتونة، ثم ينفتح غلافه لليمين (كعبه عاليمين ككل كتاب عربي)، وورقة منه ترفّ
    const kb = b(t, gd - .42, .38), q = io(t, gd - .06, .5), bw = 262; if (kb > 0) { const sx = -Math.cos(q * Math.PI), sw = Math.abs(sx), fl = ((t - gd - .5) / 1.5) % 1, fx = t > gd + .5 && fl < .5 ? -1 + .34 * Math.sin(fl * 2 * Math.PI) : -1;
      const leaf = (sd: number, f: string, x2 = '') => xy(0, 0, sd, 1, D(`M0 -20L${bw} -10V-346L0 -364Z`, f, x2)), cover = (sd: number) => xy(0, 0, sd, 1, D(`M0 -6L${bw + 16} 6V-358L0 -380Z`, p.deep));
      o += xy(540 + 139 * (1 - q), tb, 1, kb, cover(-1) + leaf(-1, WH) + (fx > -1 ? R(-214, -300, 170, 15, 7, p.soft) + R(-184, -266, 140, 15, 7, p.soft) + leaf(fx, WH, `stroke="${p.soft}" stroke-width="5" stroke-linejoin="round"`) : '')
        + xy(0, 0, Math.abs(fx), 1, C(-126, -250, 72, p.soft, 'opacity=".55"') + put(pot.jar(p.pop, GOLD), -126, -202, .92) + R(-200, -160, 150, 15, 7, p.soft) + R(-164, -128, 114, 15, 7, p.soft))
        + (sx > 0 ? cover(sx) + leaf(sx, WH) + xy(0, 0, sw, 1, T(110, -268, 'دليل', 74, p.vivid) + T(110, -188, 'المنتج', 70, p.vivid) + R(36, -158, 148, 12, 6, GOLD) + R(36, -120, 160, 15, 7, p.soft) + R(76, -88, 120, 15, 7, p.soft)) + R(-7, -372, 14, 356, 6, p.soft)
          : cover(sx) + xy(0, 0, sw, 1, plus(-139, -216, 78, WH) + R(-209, -96, 140, 14, 7, GOLD) + R(-22, -372, 22, 364, 4, p.vivid, 'opacity=".45"')))); }
    // الطاولة
    const kc = b(t, op + .3, .42); o += xy(540, 1318, 1, kc, R(-262, -152, 524, 152, 14, p.vivid) + plus(0, -66, 54, p.pop) + R(-396, -176, 792, 34, 12, p.deep));
    // حامل العرض ثم حامل النشرات
    const km = b(t, mt - .12, .42), kl = b(t, sh - .12, .42);
    o += xy(234, tb - 6, 1, km, D('M-112 0V-196C-112 -284 112 -284 112 -196V0Z', p.pop) + plus(0, -208, 34, WH) + put(pot.serum(GOLD, p.vivid), -68, -26, .7) + put(pot.tube(WH, p.vivid), 2, -26, .7) + put(pot.wash(p.vivid, GOLD), 74, -26, .7) + R(-124, -34, 248, 34, 9, p.vivid));
    o += xy(872, tb - 6, 1, kl, [-10, 8, -1].map((r, i) => G(0, -20, R(-66, -236, 132, 230, 8, [p.soft, GOLD, WH][i], i === 2 ? `stroke="${p.soft}" stroke-width="4"` : '') + (i === 2 ? R(-66, -236, 132, 76, 8, p.deep) + plus(0, -198, 25, WH) + R(-44, -138, 88, 13, 6, p.soft) + R(-44, -112, 62, 13, 6, p.soft) : ''), 1, r + (i < 2 ? 1.5 * sin(t, .4, i) : 0))).join('') + D('M-92 -92H92L80 0H-80Z', p.pop) + plus(0, -48, 24, WH));
    if (up > 0) o += G(540, 662, R(-184, -54, 368, 104, 24, GOLD) + T(0, 21, 'صيدليّتك', 70, p.vivid), up, 1.5 * sin(t, .4));
    // وجه الكرتونة الأمامي: مسكّر ومطبوع، ثم ينزل عالأرض
    const fr = [[-a, 0, d], [a, 0, d], [a, cs, d + sn], [-a, cs, d + sn]], inside = k > .84; o += quad(fr, CARD, ed);
    if (!inside) { const pt = plusD(98).slice(1, -1).split('L').map((q) => q.split(' ').map(Number)); o += D(poly(pt.map(([x, y]) => { const h = (206 - y) * H / 430; return pr(x, h * Math.cos(an), d + h * Math.sin(an)); })), p.deep) + quad([[-34, H * .82 * Math.cos(an), d + H * .82 * Math.sin(an)], [34, H * .82 * Math.cos(an), d + H * .82 * Math.sin(an)], [34, cs, d + sn], [-34, cs, d + sn]], TAPE); }
    const lid = cl((t - op) / .28); if (lid < 1) { const y1 = H + 120 * lid; o += `<g opacity="${1 - lid}">` + quad([[-a, y1, d], [a, y1, d], [a, y1, -d], [-a, y1, -d]], TAPE, ed) + quad([[-34, y1, d], [34, y1, d], [34, y1, -d], [-34, y1, -d]], WH, 'opacity=".45"') + '</g>'; }
    const top = pr(0, 430, 20)[1], hp = (i: number) => 14 * Math.abs(sin(t, 1.1, i * .9)), fly = io(t, op - .05, .4); if (fly < .62) o += [pot.jar(p.pop, GOLD), pot.tube(p.deep, WH), pot.wash(GOLD, p.vivid)].map((s, i) => put(s, 716 - i * 176, top - hp(i) - 90 * fly, 1 * (1 - fly), 6 * fly * (1 - i))).join('');
    return xy(540, 1330, 1, 1, G(-540, -1330, o), ju); },
  plainwords: (c) => { const {t, p} = c, ex = c.at('مشروحة', .7), lg = c.at('لغة', 1.2), ez = c.at('سهلة', 1.6), pw = c.at('وعود', 2.5), boom = Math.min(c.at('زايدة|زايده', 2.9) + .1, c.d - .6);
    const lx = 306, ly = 806, bx = 772, by = 800, u = Math.pow(cl((t - ex + .2) / Math.max(.8, pw - ex - .15)), 1.7), draw = io(t, -.35, .95);
    // خيط معقّد يدخل العدسة ويطلع حبل غسيل مرتّب
    const N = 380, q = 1 - u, pts: number[][] = []; for (let i = 0; i <= N; i++) { const s = i / N, th = s * 6.283 * lerp(.6, 4.6, q), w = cl((s - .86) / .14), ww = w * w * (3 - 2 * w), A = .35 + .65 * q; pts.push([lerp(bx + (185 * Math.sin(1.43 * th + .6 + t * .5) + 58 * Math.sin(3.7 * th + 1)) * A, lx + 150, ww), lerp(by + (108 * Math.cos(1.93 * th + .2) + 54 * Math.sin(4.3 * th + t * .6)) * A, ly, ww)]); }
    const knot = 'M' + pts.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L'), rope = `M${lx - 120} ${ly}C40 ${ly - 6} 24 960 74 1066Q540 1112 1010 1066`;
    let o = C(lx, ly, 214 + 5 * sin(t, .4), p.deep, 'opacity=".5"') + (u < 1 ? P(knot, p.pop, 12, `opacity="${cl((1 - u) * 5).toFixed(2)}"`) : '');
    const hex = (r: number, x: string) => P('M' + [0, 1, 2, 3, 4, 5].map((i) => f1(r * Math.sin(i * 1.0472)) + ' ' + f1(-r * Math.cos(i * 1.0472))).join('L') + 'Z', x, 11) + P(`M${f1(r * .56)} ${f1(-r * .32)}V${f1(r * .32)}M${f1(-r * .56)} ${f1(-r * .32)}V${f1(r * .32)}`, x, 7);
    o += [[640, 690, 50], [850, 716, 62], [930, 860, 48], [742, 912, 58], [634, 850, 40]].map(([x, y, r], i) => { const k = io(t, ex + .02 + i * .27, .5); return G(lerp(x, lx + 70, k), lerp(y, ly, k) - 40 * Math.sin(k * Math.PI) + 5 * sin(t, .5, i), hex(r, [p.soft, WH, p.soft, WH, p.soft][i]), lerp(1, .25, k), 20 * sin(t, .16, i) + 90 * k, 1 - cl((k - .8) * 5)); }).join('');
    o += P('M74 1066V1040M1010 1066V1040', p.soft, 14) + PD(rope, GOLD, 13, draw);
    // العدسة: علامة + المائلة
    o += D(plusD(172), p.deep, `transform="translate(${lx} ${ly})" stroke="${WH}" stroke-width="30" stroke-linejoin="round"`) + G(lx, ly, D(plusD(150), p.pop, `opacity="${(.45 + .15 * sin(t, .9)).toFixed(2)}"`) + P(`M150 0H-134`, GOLD, 17) + P(`M-20 -118L-34 -52`, WH, 13, 'opacity=".7"') + P('M150 0H-134', WH, 6, `stroke-dasharray="26 40" stroke-dashoffset="${f1(t * 150)}"`));
    // أسئلة قصيرة بلغة الناس
    const card = (x: number, s: string, a: number, i: number, ic: string) => { const y = 1066 + 23 * (1 - ((x - 540) / 470) ** 2); return G(x, y, R(-150, 6, 300, 298, 24, WH) + R(-84, -22, 18, 54, 6, WOOD) + R(66, -22, 18, 54, 6, WOOD) + C(0, 106, 68, p.soft, 'opacity=".6"') + ic + T(0, 260, s, 70, p.vivid), b(t, a - .12, .42), 2 * sin(t, .38, i)); };
    o += card(868, 'شو فيها؟', ex, 0, put(pot.jar(p.deep, GOLD), 0, 150, .8)) + card(540, 'لمين؟', lg, 2, G(0, 106, face(62, p.deep, HAIR, 'none'))) + card(212, 'كيف؟', ez, 4, G(10, 124, R(-17, -38, 34, 92, 17, SKIN) + R(-11, -32, 22, 24, 10, WH, 'opacity=".55"') + C(-2, -50, 17, p.deep) + C(9, -62, 9, p.deep), 1, -32));
    // بالون المبالغة ينتفخ، ويفقع عند «زايدة»
    const g = io(t, pw - .5, Math.max(.4, boom - pw + .5)), after = t - boom; if (t > pw - .5 && after < 0) { const r = lerp(46, 172, g), ir = lerp(.52, .7, g), sh = g > .8 ? 5 * Math.sin(t * 60) * (g - .8) * 5 : 0, st = poly(Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * ir : r; return [k * Math.cos(a), k * Math.sin(a)]; }));
      o += P(`M${bx} ${by + r + 12}C${bx + 60} ${by + 230} ${bx + 160} ${by + 180} 1004 1052`, p.soft, 5) + G(bx + sh, by, D('M-16 0L0 -26L16 0Z', GOLD, `transform="translate(0 ${f1(r + 32)})"`) + D(st, GOLD, `stroke="${GOLD}" stroke-width="${f1(44 * (.3 + .7 * g))}" stroke-linejoin="round"`) + P(`M${f1(-r * .5)} ${f1(-r * .28)}Q${f1(-r * .3)} ${f1(-r * .5)} ${f1(-r * .1)} ${f1(-r * .62)}`, WH, 13 * g, 'opacity=".75"') + T(0, r * .32, '!!!', r * .82, p.vivid), 1, 4 * sin(t, .7)); }
    if (after >= 0) { const k = e(t, boom, .4), dr = 26 * cl(after / 1.2), fz = (.86 + .3 * k) * (1 - cl((after - .07) / .2) ** 2); if (fz > 0) o += D(poly(Array.from({length: 24}, (_, i) => { const a = i / 24 * 6.283, r = (i % 2 ? 96 : 168) * fz; return [bx + r * Math.cos(a), by + r * Math.sin(a)]; })), WH);
      o += Array.from({length: 13}, (_, i) => { const a = i / 13 * 6.283 + .2, r = (i % 2 ? 132 : 186) * k; return G(bx + r * Math.cos(a), by + r * .92 * Math.sin(a) + dr, D(i % 3 ? 'M-20 -12L22 -4L-6 22Z' : 'M-16 -18Q22 -14 20 14L-14 16Z', GOLD), 1, i * 47 + 130 * k + 6 * sin(t, .4, i)); }).join('') + Array.from({length: 8}, (_, i) => { const a = i / 8 * 6.283 + .5; return P(`M${f1(bx + 62 * Math.cos(a))} ${f1(by + 62 * Math.sin(a))}L${f1(bx + (62 + 46 * k) * Math.cos(a))} ${f1(by + (62 + 46 * k) * Math.sin(a))}`, WH, 10); }).join('') + [-1, 0, 1].map((i) => { const f = cl((after - .05 - .05 * (i + 1)) / .42), g = f * f, x = bx - 10 + i * 78 + 40 * f * i; return G(x, lerp(by - 10, [1034, 1043, 1047][i + 1], g), T(0, 46, '!', 134, GOLD), 1, (58 + 16 * i) * g + (f >= 1 ? 3 * sin(t, .6, i) : 0)); }).join(''); }
    return o; },
  threedoors: (c) => { const {t, p} = c, a1 = c.at('صيدلية|صيدلي', .4), a2 = c.at('عيادة', 1.3), a3 = c.at('توزيع|شركة', 2.3), co = c.at('تتعاون|تعاون', 3.3), hy = c.at('هايدروجين', 4), Y = 1390, op = (a: number) => io(t, a - .12, .55), k1 = op(a1), k2 = op(a2), k3 = op(a3), jig = (a: number) => t < a - .15 ? .8 * sin(t, 3.1, a) : 0;
    let o = R(40, Y - 6, 1000, 14, 7, p.vivid);
    // صيدلية: باب زجاج ينفتح على الجهتين
    const rowsY = [-398, -266, -134, -4], shelf3 = [[pot.jar(p.pop, GOLD), pot.tube(p.deep, GOLD), pot.serum(GOLD)], [pot.wash(p.deep, GOLD), jarOf(p.pop, p.vivid), pot.jar(p.soft, p.deep)], [pot.tube(GOLD, p.vivid), pot.wash(p.pop, p.vivid), pot.serum(p.deep, GOLD)], [jarOf(GOLD, p.deep), pot.jar(p.deep, GOLD), pot.tube(p.pop, p.vivid)]].map((r, i) => r.map((q, j) => put(q, -72 + j * 72, rowsY[i], .54)).join('') + R(-117, rowsY[i], 234, 12, 0, WOOD)).join('');
    const pane = 117 * (1 - .86 * k1), glass = (x: number, h: number) => R(x, -520, pane, 514, 4, p.soft) + R(x + 8, -512, Math.max(0, pane - 16), 498, 3, WH, 'opacity=".5"') + (k1 < .5 ? R(h, -280, 9, 84, 4, p.vivid) : '');
    o += G(866, Y, R(-143, -700, 286, 700, 14, p.vivid) + R(-117, -520, 234, 514, 0, WH) + shelf3 + glass(-117, -24) + glass(117 - pane, 15) + Array.from({length: 5}, (_, i) => D(`M${-155 + i * 62} -548h62.5v${f1(46 + 4 * sin(t, .55, i * .9))}a31 26 0 0 1 -62.5 0Z`, i % 2 ? p.soft : p.pop)).join('') + R(-155, -560, 310, 16, 6, p.pop) + T(0, -606, 'صيدلية', 70, WH), 1, jig(a1) * .4);
    // عيادة: باب يلفّ على مفصلته، وراه كرسي الفحص
    const arch = 'M-114 0V-470C-114 -574 114 -574 114 -470V0Z';
    const chair = R(-13, -128, 26, 104, 6, p.vivid) + R(-66, -30, 132, 22, 10, p.vivid) + P('M-86 -78L-34 -148H36L74 -262', p.deep, 42) + P('M81 -300L86 -316', p.pop, 38) + P('M-14 -196H40', p.vivid, 15);
    const lampA = G(-6, -520, D('M-2 92L-102 400H98Z', GOLD, `opacity="${(.38 * k2).toFixed(2)}"`) + P('M0 0V74', p.vivid, 10) + D('M-50 96C-50 46 50 46 50 96Z', GOLD), 1, 3.2 * sin(t, .42));
    o += G(540, Y, D('M-143 0V-600C-143 -780 143 -780 143 -600V0Z', p.deep) + D(arch, WH) + lampA + chair + xy(-114, 0, lerp(1, .16, k2), 1, G(114, 0, D(arch, p.pop) + C(0, -392, 48, p.light) + R(-70, -274, 140, 212, 16, p.deep, 'opacity=".35"') + C(84, -244, 13, GOLD))) + T(0, -622, 'عيادة', 74, WH), 1, jig(a2) * .4);
    // موزّع: باب يلتفّ لفوق
    const cb = (x: number, y: number, w: number, h: number) => R(x, y - h, w, h, 5, CARD) + R(x + w / 2 - 11, y - h, 22, h, 0, TAPE) + R(x, y - 5, w, 5, 0, CARD2), dn = 490 * (1 - .92 * k3);
    o += G(214, Y, R(-143, -664, 286, 664, 10, p.pop) + R(-117, -526, 234, 490, 0, p.vivid) + cb(-114, -36, 110, 104) + cb(0, -36, 114, 116) + cb(-106, -143, 98, 96) + cb(4, -155, 104, 92) + cb(-112, -242, 104, 88) + cb(8, -250, 96, 96) + cb(-58, -349, 104, 84) + R(-117, -526, 234, dn, 0, p.soft) + Array.from({length: Math.floor(dn / 34)}, (_, i) => R(-117, -526 + dn - 34 * (i + 1), 234, 6, 0, p.pop)).join('') + R(-122, -532 + dn, 244, 18, 6, p.vivid) + R(-143, -36, 286, 36, 0, GOLD) + Array.from({length: 6}, (_, i) => D(`M${-138 + i * 48} 0l22 -36h22l-22 36Z`, p.vivid)).join('') + T(0, -574, 'توزيع', 74, WH), 1, jig(a3) * .4);
    // هايدروجين هي علامة + بينهم
    const pl = (x: number, i: number) => G(x, 956, C(0, 0, 82, WH) + C(0, 0, 82, 'none', `stroke="${p.deep}" stroke-width="9"`) + D(plusD(55), p.deep), b(t, co - .1 + i * .16, .45) * (1 + .05 * sin(t, .9, i) + .16 * (t > hy ? Math.exp(-(t - hy) * 4) : 0)));
    return o + pl(703, 0) + pl(377, 1); },
  talkposter: (c) => { const {t, p} = c, w = c.at('صار', .3), tk = c.at('يحكي', 1.1), al = c.at('العلبة|علبة', 1.7), ad = c.at('الإضافة|اضافة|إضافة', 3.1);
    const on = e(t, .1, .45), hx = 766, by = 986, fly = io(t, tk - .15, .7), glad = io(t, tk + .1, .4), px = 470, py = 752, pulse = 1 + .03 * sin(t, .8), z = io(t, tk + .32, .3), bub = b(t, tk + .1, .45);
    let o = R(60, 590, 960, 402, 26, p.deep, 'opacity=".38"') + D(`M${hx - 92} 590H${hx + 128}L${hx + 236} ${by}H${hx - 214}Z`, WH, `opacity="${(.2 * on).toFixed(3)}"`);
    if (t > ad - .05) o += Array.from({length: 14}, (_, i) => { const a = i / 14 * 6.283 + .22, k = e(t, ad - .05, .5), r0 = 138 + 20 * k + 5 * sin(t, .8), r1 = r0 + 36 * k; return Math.abs(Math.cos(a)) > .9 ? '' : P(`M${f1(px + r0 * Math.cos(a))} ${f1(py + r0 * Math.sin(a))}L${f1(px + r1 * Math.cos(a))} ${f1(py + r1 * Math.sin(a))}`, GOLD, 10); }).join('');
    o += R(60, by, 960, 20, 3, WOOD) + R(60, by + 20, 960, 9, 0, BARK) + el(hx + 20, by + 6, 214, 11, WH, `opacity="${(.4 * on).toFixed(3)}"`);
    const hop = Math.abs(sin(t, .9)) * 8 * glad;
    o += xy(hx, by - hop, .87, .87 * (1 + .012 * sin(t, .9) * glad), arm(`M170 -140C226 -130 ${f1(lerp(236, 262, glad))} ${f1(lerp(-90, -180, glad))} ${f1(lerp(216, 244, glad))} ${f1(lerp(-60, -250, glad))}`, lerp(216, 244, glad), lerp(-60, -256, glad) - 12 * glad * sin(t, 1.4), p.pop, p.soft) + carton(p, {lid: lerp(.3, 0, glad), px: lerp(-16, -11, glad), py: lerp(4, 0, glad), brow: lerp(.9, 0, glad), up: 8 * glad, arc: 12 * glad, mouth: glad > .3 ? D('M-52 -200H52C52 -122 -52 -122 -52 -200Z', p.ink) + D('M-31 -157C-14 -173 14 -173 31 -157C16 -138 -16 -138 -31 -157Z', RED) : ''}));
    // الزباين لفّوا راسهم على العلبة
    const turn = io(t, al - .25, .35), K: [number, Who, number][] = [[500, {k: 'old', top: GOLD, head: WH}, 1], [712, {k: 'cap', top: WH, head: GOLD}, 1], [924, {k: 'scarf', top: p.pop, head: p.soft}, -1]];
    K.forEach(([x, k, d], i) => { const f = lerp(-d, d, io(t, al - .3 + i * .1, .32)); o += side(x, 1177 + 3 * sin(t, .5, i), 1.17, {...k, look: (f < 0 ? -1 : 1) * Math.max(.62, Math.abs(f)), tilt: -d * lerp(14, 24, turn) + 2 * sin(t, .4, i), low: 92}); });
    // الصيدلانية: معطف أبيض، وكلامها هو علامة +
    const sx = lerp(-160, 200, e(t, w - .25, .55)); o += side(sx, 884 + 3 * sin(t, .45), 2.02, {k: 'scarf', top: WH, head: p.soft, tilt: -4 + 3 * sin(t, .8), low: 198, over: D('M22 -34L46 -4L40 34Z', p.pop) + P('M20 -34L34 40V198', p.soft, 5) + R(-30, 92, 40, 46, 6, p.light) + R(-30, 92, 40, 8, 3, p.soft) + P('M-16 78V98', p.deep, 6) + near(`M-10 0L22 64L96 ${f1(34 + 4 * sin(t, .5))}`, WH, p.vivid) + D('M98 22C116 14 138 8 150 10C156 14 150 20 142 24C132 36 112 48 98 46Z', SKIN)});
    o += G(px, py, C(0, 0, 128, p.pop) + D('M-104 -52L-172 6L-96 62Z', p.pop) + C(0, 0, 128, 'none', `stroke="${WH}" stroke-width="7" opacity="${(.55 * e(t, ad - .05, .4)).toFixed(2)}"`), bub * pulse);
    const x = lerp(hx, px, fly), y = lerp(by - 144, py, fly) - 80 * Math.sin(fly * Math.PI);
    return o + (z < 1 ? `<g transform="translate(${f1(x)} ${f1(y)}) skewX(${f1(-11.1 * z)})">${tape(lerp(70, 92, fly), lerp(18.5, 33, fly), 45 - 45 * fly)}</g>` : '') + plus(px, py, 96 * pulse * (1 + .12 * (t > ad ? Math.exp(-(t - ad) * 4) : 0)), WH, z > 0 ? 1 : 0, 0, `opacity="${z.toFixed(3)}"`) + R(0, 1281, 1080, 11, 0, p.deep); },
};
