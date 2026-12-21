/* مشاهد البريد: عربة تُركت تحت عمود النور، ورسالة تعرف طريقها. كل بريد هنا مرسوم، لا صورة من لوحة حقيقية. */
import {T, TR, TL, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, chip, check, cross, lines, type Ctx} from './kit';
import {item, person, RED, GREEN, GOLD, SKIN} from './goods';
import {NAVY, BLUE, SKY, MIST, WH, disc, win, env, coin, cart, face, glow, ringq, plane, spark, cursor} from './gear';
type Sc = (c: Ctx) => string;
const K = '#FF7A59', KD = '#C94A2A', KL = '#FFE3DA';
/** حمولة العربة: تُرسم خلف الشبك فتبدو داخلها. */
const goods = (k = 1) => ([['shirt', GREEN, -92, -122, -8], ['scent', '#7C5CE0', -16, -128, 4], ['bag', K, 62, -124, 6], ['shoe', RED, 118, -96, -12]] as [string, string, number, number, number][]).map(([n, q, x, y, r], i) => G(x, y + 40 * (1 - cl(k * 4 - i)), item[n](q), 1.15 * cl(k * 4 - i), r)).join('');
/** ختم مسنّن الحافة يحمل علامة صح. */
const seal = (x: number, y: number, r: number, k: number, c = K) => k <= 0 ? '' : G(x, y, Array.from({length: 14}, (_, i) => C(r * .9 * Math.cos(i / 14 * 6.283), r * .9 * Math.sin(i / 14 * 6.283), r * .24, c)).join('') + C(0, 0, r * .94, c) + C(0, 0, r * .72, 'none', `stroke="${WH}" stroke-width="${r * .06}" opacity=".7"`) + P(`M${-r * .38} ${r * .04} L${-r * .08} ${r * .34} L${r * .42} ${-r * .3}`, WH, r * .19), lerp(2.2, 1, cl(k)), -10 * (1 - k) - 6, cl(k * 2));
const mailbox = (c: string, flag = 0) => R(-12, 60, 24, 260, 6, '#5B6884') + D('M-120 80 V-20 a90 90 0 0 1 90 -90 H50 a90 90 0 0 1 90 90 V80Z', c) + D('M-120 80 V-20 a90 90 0 0 1 180 0 V80Z', '#163E72') + R(-84, -14, 108, 20, 10, NAVY) + G(126, -40, R(-6, -92, 14, 100, 6, GOLD) + R(-6, -96, 66, 40, 6, GOLD), 1, lerp(88, 0, flag));
const bin = (c: Ctx, lid: number, shake: number) => G(0, 0, D('M-150 -130 H150 L122 190 H-122Z', '#6B7A92') + [-70, 0, 70].map((x) => P(`M${x} -90 L${x * .82} 150`, '#54627A', 14)).join('') + R(-118, -34, 236, 96, 16, WH) + T(0, 34, c.S('المزعج', 'Spam'), 58, RED) + G(-160, -140, G(160, 0, R(-172, -22, 344, 40, 16, '#54627A') + R(-46, -46, 92, 30, 12, '#54627A')), 1, -46 * lid), 1, 3 * shake);
export const MAIL: Record<string, Sc> = {
  lonelycart: (c) => { const {t, S} = c, go = c.at('وراح|then', 1.2), q = c.at('مين|Who', 2.1), k = cl((t - go) / 1.7), on1 = t > .15 ? (t < .5 && Math.floor(t * 18) % 2 ? .4 : 1) : 0; let o = disc(1010, 420, '#163E72');
    o += D('M486 668 H610 L850 1372 H250Z', GOLD, `opacity="${.2 * on1}"`) + D('M520 668 H578 L700 1372 H396Z', GOLD, `opacity="${.16 * on1}"`) + P('M880 1372 V760 Q880 636 760 636 H566', '#5E7FA8', 26) + R(826, 1350, 108, 30, 12, '#5E7FA8') + D('M474 672 q0 -62 74 -62 q74 0 74 62Z', SKY) + C(548, 676, 26, on1 ? '#FFE9B8' : SKY);
    o += P('M90 1376 H990', '#5E7FA8', 12) + G(560, 1206, cart(WH, goods(cl(t / .7 + .2)), t, 0), 1.18);
    o += person(lerp(236, -120, k), 1196, 1.5, K, t, t > go && k < 1 ? 1 : 0, '', SKY);
    return o + ringq(560, 900, b(t, q, .45), GOLD, NAVY, S('؟', '?'), 78 + 3 * sin(t, .6)); },
  spambin: (c) => { const {t, S} = c, g = c.at('إيميل|email', .8), s = c.at('المزعج|spam', 2), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * x, d = `M${X(330)} 640 C${X(330)} 820 ${X(250)} 930 ${X(120)} 830 C${X(20)} 750 ${X(-190)} 740 ${X(-250)} 980`, k = io(t, g - .5, Math.max(.9, s - g + .6)); let o = '';
    const lid = b(t, s - .5, .4) - e(t, s + .7, .25), sh = t > s + .3 && t < s + 1 ? Math.sin(t * 50) * (1 - (t - s - .3) / .7) : 0;
    o += G(X(250), 1190, R(-190, 40, 380, 130, 24, BLUE) + D('M-190 60 L-150 -80 H150 L190 60Z', '#DCE7F4') + D('M-190 60 H-80 q0 50 40 50 H40 q40 0 40 -50 H190 V170 H-190Z', BLUE) + T(0, 158, S('الوارد', 'Inbox'), 52, WH) + P('M-90 -18 H90 M-90 22 H50', '#B9C9DE', 14, 'opacity=".55"'));
    o += PD(d, '#B9C9DE', 8, k * .98).replace('stroke-dasharray', 'opacity=".9" stroke-dasharray'); const q = on(d, k);
    const e1 = G(q.x, q.y, env(230, KL, 0, '', KD) + C(70, 40, 26, K), 1 - .28 * k, sg * lerp(-8, 26, k));
    o += k < .97 ? e1 : ''; o += G(X(-250), 1190, bin(c, cl(lid), sh), 1.08);
    if (t > s) o += [0, 1, 2].map((i) => { const a = t * 3 + i * 2.1; return G(X(-250) + 150 * Math.cos(a), 900 + 44 * Math.sin(a * 1.7), C(0, 0, 9, NAVY) + C(-9, -9, 7, SKY) + C(9, -9, 7, SKY), b(t, s + .4 + i * .1, .3)); }).join('');
    return o + (t > s + .5 ? cross(X(250), 1010, 60, b(t, s + .5, .35)) : ''); },
  sealed: (c) => { const {t, S} = c, v = c.at('توثّق|verifies', .5), w = c.at('يعرف|know', 1.8), sg = c.en ? 1 : -1, X = (x: number) => 540 + sg * x, op = io(t, w - .1, .5), mv = io(t, w + .45, .8), fl = b(t, w + 1.2, .35); let o = disc(1000, 430, '#163E72') + P('M90 1376 H990', '#5E7FA8', 12);
    o += `<g transform="translate(${X(330)} 1056) scale(${sg} 1)">` + mailbox(K, cl(fl)) + '</g>';
    o += `<g transform="translate(${X(120)} 1376) scale(${sg} 1)">` + R(-24, -330, 48, 330, 10, SKY) + G(0, -300, R(-450, -24, 470, 48, 18, WH) + [0, 1, 2, 3].map((i) => D(`M${-420 + i * 108} -24 h52 l-30 48 h-52Z`, op > .5 ? GREEN : RED)).join(''), 1, 84 * op) + C(0, -300, 34, NAVY) + C(0, -300, 14, WH) + '</g>';
    if (mv < 1) o += G(lerp(X(-214), X(330), mv), lerp(916, 1040, mv) - 120 * Math.sin(mv * Math.PI), env(520, WH, 0, '', NAVY) + (t > v - .1 ? chip(0, -236, 'yourshop.com', NAVY, WH, 52, b(t, v - .3, .35)) : '') + seal(150, 92, 86, cl((t - v) / .3)) + (mv > 0 ? '' : spark(150, 92, (t - v - .2) / .5, GOLD, 110, 170)), lerp(.88, .2, mv), -3 * sg);
    return o + (fl > 0 ? check(X(330) + sg * 0, 860, 58, fl) : ''); },
  rails: (c) => { const {t, S} = c, on1 = c.at('مرة|once', .9), w = c.at('ترحيب|welcome', 1.8), r = c.at('السلة|cart', 3), sg = c.en ? 1 : -1, tg = io(t, on1, .3); let o = '';
    o += G(540, 672, R(-270, -64, 540, 128, 64, NAVY) + T(c.en ? -226 : 226, 20, S('مرة وحدة', 'Set up once'), 56, WH, 'start') + R(c.en ? 112 : -250, -42, 140, 84, 42, tg > .5 ? GREEN : '#7C8AA3') + C((c.en ? 112 : -250) + 42 + 56 * tg, 0, 33, WH), b(t, -.1, .4));
    const row = (y: number, a: number, name: string, ic: string, en1: string) => { const k = b(t, y < 1000 ? .1 : .28, .45), X = (x: number) => sg * x, run = (t - a) * .55, d = `M${X(-250)} 30 H${X(210)}`; let z = R(-456, -138, 912, 276, 36, WH) + P(d, '#C6D1E3', 10, 'stroke-dasharray="4 24"');
      z += G(X(-330), 30, C(0, 0, 92, KL) + ic) + T(0, -76, name, 56, NAVY) + (t > a ? [0, 1].map((j) => { const f = (run + j * .5) % 1, q = lerp(X(-230), X(196), f); return run + j * .5 < 0 ? '' : G(q, 30, env(104, K, 0, '', KD), .5 + .5 * Math.sin(Math.min(1, f * 1.2) * Math.PI)); }).join('') : '') + G(X(326), 30, env(196, KL, 1, G(0, -74, R(-74, -62, 148, 124, 12, WH, `stroke="${MIST}" stroke-width="5"`) + en1), KD), b(t, a + .2, .45)); return G(540, y, z, k, 0, t > a - .3 ? 1 : .55 + .45 * cl((t - a + .6) / .3)); };
    o += row(918, w, S('ترحيب', 'Welcome'), face(74, BLUE, '#2B2320', WH), T(0, 8, S('أهلاً', 'Hello'), 50, K));
    return o + row(1226, r, S('سلة متروكة', 'Cart left behind'), G(-4, 8, cart(NAVY, '', t, 0), .36), G(4, 6, cart(K, '', t, 0), .27)); },
  blocks: (c) => { const {t, S} = c, g = c.at('بالسحب|drag', 1), tm = c.at('قوالب|templates', 2.3), sg = c.en ? -1 : 1, PX = 540 - sg * 200, SX = 540 + sg * 268; let o = disc(990, 430);
    const B: [number, number, (w: number) => string][] = [[-206, 190, (w) => R(-w / 2, -95, w, 190, 14, KL) + G(0, 4, cart(K, goods(1), 0, 0), .46)], [-70, 72, (w) => T(0, 22, S('سلتك بانتظارك', 'Your cart is waiting'), c.en ? 48 : 56, NAVY)], [24, 90, (w) => lines(-w / 2 + 30, -34, [w - 60, w - 60, w - 150], '#C6D1E3', 16, 32)], [146, 96, (w) => R(-160, -46, 320, 92, 46, K) + T(0, 18, S('كمّل الطلب', 'Finish order'), 50, WH)]];
    o += G(PX, 1010, R(-262, -372, 524, 744, 26, '#000', 'opacity=".2" transform="translate(0 12)"') + R(-262, -372, 524, 744, 26, WH) + R(-262, -372, 524, 60, 26, K) + R(-262, -340, 524, 28, 0, K), b(t, -.2, .45));
    const st = Math.max(.42, (tm - g) / 3.4), at = (i: number) => g - .3 + i * st; let hx = 0, hy = 0, hp = 0;
    B.forEach(([y, h, f], i) => { const a = at(i), k = io(t, a, .42), sx = SX, sy = 760 + i * 160, ty = 1010 + y - 20 + (i > 0 ? 46 : 0); if (k < 1) o += G(PX, ty, R(-226, -h / 2, 452, h, 16, 'none', `stroke="${SKY}" stroke-width="6" stroke-dasharray="18 14"`), b(t, .1 + i * .06, .3)); });
    B.forEach(([y, h, f], i) => { const a = at(i), k = io(t, a, .42), sy = 730 + i * 172, ty = 1010 + y - 20 + (i > 0 ? 46 : 0), s0 = [.42, .5, .5, .62][i], x = lerp(SX, PX, k), yy = lerp(sy, ty, k) - 60 * Math.sin(k * Math.PI); o += G(x, yy, (k < 1 ? R(-250, -h / 2 - 20, 500, h + 40, 24, WH, `opacity="${1 - k}"`) : '') + f(452), lerp(s0, 1, k) * b(t, i * .08, .35), 0); if (t >= a - .25 && t < a + st - .02) { hx = x; hy = yy; hp = k > 0 && k < 1 ? 1 : 0; } });
    if (hx) o += cursor(hx + 30, hy + 6, 1.5, hp);
    return o + (t > tm ? chip(SX, 1010, S('قالب عربي', 'Arabic template'), GREEN, WH, c.en ? 42 : 52, b(t, tm + .1, .4)) : ''); },
  opens: (c) => { const {t, S} = c, o1 = c.at('فتح|opened', 1), k1 = c.at('ضغط|clicked', 2.2), OP = [1, 0, 2, 3, 5, 6, 8, 10], CK = [2, 5, 8, 3]; let o = '';
    for (let i = 0; i < 12; i++) { const x = 180 + (i % 4) * 240, y = 730 + Math.floor(i / 4) * 214, oi = OP.indexOf(i), ci = CK.indexOf(i), ok = oi < 0 ? 0 : io(t, o1 + oi * .09, .35), ck = ci < 0 ? 0 : b(t, k1 + ci * .14, .35);
      o += G(x, y, env(188, ok > .5 ? '#FFD2C4' : WH, ok, G(0, -70 * ok + 6, R(-66, -56, 132, 112, 10, WH, `stroke="${ck > 0 ? K : MIST}" stroke-width="6"`) + (ck > 0 ? '' : lines(-44, -30, [88, 88, 54], '#C6D1E3', 11, 24)) + (ck > 0 ? R(-48, -18, 96, 40, 20, K) : ''), .96), KD) + (ok > .5 ? '' : R(-94, -60, 188, 120, 9, 'none', `stroke="#B9C9DE" stroke-width="5"`)), b(t, -.2 + i * .03, .35));
      if (ck > 0) o += cursor(x + 14, y - 68, 1.1 * ck, t < k1 + ci * .14 + .5 ? 1 : 0) + spark(x, y - 68, (t - k1 - ci * .14) / .5, K, 60, 100, 8); }
    return o + chip(c.en ? 330 : 750, 1348, S('فتحوا', 'Opened'), '#FFD2C4', NAVY, 54, b(t, o1, .4)) + chip(c.en ? 750 : 330, 1348, S('ضغطوا', 'Clicked'), K, WH, 54, b(t, k1, .4)); },
  cartposter: (c) => { const {t, S} = c, m = c.at('رسالة|message', 1.4), y = 10 * sin(t, .4), px = 300, py = 640 + y; let o = disc(930, 400, '#163E72') + glow(660, 1010, 250, K, .1);
    o += [[180, 900], [120, 1060], [860, 620], [940, 800]].map(([x, yy], i) => P(`M${x} ${yy} h${60 + i * 14}`, '#5E7FA8', 9, `opacity=".7" transform="translate(${((t * 120 + i * 60) % 120).toFixed(1)} 0)"`)).join('');
    const cx = 640, cy = 1064 - y * .5, h: [number, number] = [cx - 256, cy - 196];
    o += P(`M${px + 90} ${py + 60} Q${lerp(px, h[0], .4) - 30} ${lerp(py, h[1], .7)} ${h[0]} ${h[1]}`, GOLD, 11) + G(cx, cy, cart(WH, goods(1) + G(-10, -196, env(250, WH, 0, '', NAVY) + seal(74, 40, 44, 1), b(t, m, .5), -7), t, 1), 1.28, -4 + 1.2 * sin(t, .4, 1));
    return o + `<g transform="translate(${px} ${py}) scale(-1 1)">` + plane(K, KD) + '</g>' + P('M120 1262 H960', '#5E7FA8', 10, 'stroke-dasharray="70 40"') + C(h[0], h[1], 17, GOLD); },
};
export {TR, TL, win, coin, SKIN, D};
