/* مشاهد التحليلات: ثلاث إعلانات تصبّ في سطل واحد، والأنابيب لا تقول من أين جاء البيع حتى تصير زجاجاً. */
import {T, TR, TL, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, chip, bubble, check, cross, lines, type Ctx} from './kit';
import {item, person, note, hand, RED, GREEN, GOLD} from './goods';
import {NAVY, BLUE, SKY, MIST, WH, disc, win, env, bell, coin, gauge, ringq, face, glow, spark} from './gear';
type Sc = (c: Ctx) => string;
const X3 = (c: Ctx) => c.en ? [230, 540, 850] : [850, 540, 230];
const GOODS: [string, string][] = [['shoe', RED], ['bag', GOLD], ['scent', '#7C5CE0']];
/** بطاقة إعلان بلا أسماء ولا أرقام مشاهدات. */
const ad = (c: Ctx, i: number, lit = 1) => { const [n, q] = GOODS[i]; return `<g opacity="${lit}">` + R(-122, -128, 244, 270, 26, '#000', 'opacity=".18" transform="translate(0 10)"') + R(-122, -128, 244, 270, 26, WH) + R(-104, -110, 208, 150, 16, MIST) + G(0, -34, item[n](q), 1.05) + T(0, 86, c.S('إعلان ', 'Ad ') + c.N(i + 1), 44, NAVY) + R(-60, 106, 120, 14, 7, c.p.pop) + '</g>'; };
const PIPE = ['M230 0 V150 Q230 230 310 230 H460 Q540 230 540 310 V330', 'M540 0 V330', 'M850 0 V150 Q850 230 770 230 H620 Q540 230 540 310 V330'];
const bucket = (fill: number, glass = false) => D('M-150 0 H150 L118 190 H-118Z', glass ? '#CFE3F7' : SKY) + D('M-128 24 H128 L104 172 H-104Z', NAVY, 'opacity=".22"') + (fill > 0 ? `<g>` + Array.from({length: 9}, (_, i) => i / 9 < fill ? coin([-66, 0, 66, -38, 34, -78, 78, 6, -30][i], [140, 146, 140, 96, 98, 60, 62, 52, 26][i], 32) : '').join('') + '</g>' : '') + R(-164, -14, 328, 30, 15, glass ? WH : MIST);
const drops = (t: number, y0: number, y1: number, x = 540, n = 3, sp = 1) => Array.from({length: n}, (_, i) => { const k = (t * sp + i / n) % 1; return coin(x, lerp(y0, y1, k * k), 26, Math.abs(Math.cos(t * 5 + i))); }).join('');
export const ANALYSIS: Record<string, Sc> = {
  adpipes: (c) => { const {t, S} = c, X = X3(c), q = c.at('أي|which', 1.8), paid = c.at('ثلاث|three', .5); let o = disc(1010, 420);
    o += G(0, 800, PIPE.map((d) => P(d, '#5E7FA8', 74) + P(d, SKY, 58) + P(d, WH, 10, 'opacity=".55" transform="translate(-14 0)"')).join('') + R(482, 322, 116, 40, 10, '#5E7FA8'));
    o += drops(t, 1160, 1260) + G(540, 1230, bucket(.35 + .4 * cl(t / c.d)));
    [0, 1, 2].forEach((i) => { const k = b(t, -.2 + i * .12, .45); o += G(X[i], 690, ad(c, i), k) + (t > paid && t < paid + 1.6 ? note(X[i] + 74, 596 - 20 * e(t, paid + i * .18, .4), .82 * b(t, paid + i * .18, .35), 12) : '') + ringq(X[i], 930, b(t, q + i * .14, .4), GOLD, NAVY, S('؟', '?'), 60); });
    return o; },
  guess: (c) => { const {t, S} = c, X = c.en ? [850, 230] : [230, 850], more = c.at('وتزيد|more', 1.6), bad = c.at('الغلط|wrong', 2.5); let o = '';
    const pile = Math.min(7, Math.max(0, Math.floor((t - more) / .16) + 1));
    o += G(X[0], 830, ad(c, 2), 1.1) + G(X[1], 830, ad(c, 0, .55), 1.1) + chip(X[1], 1060, S('باع فعلاً', 'Actually sold'), GREEN, WH, 38, b(t, bad + .3, .4));
    for (let i = 0; i < pile; i++) o += note(X[0] + (i % 2 ? 16 : -14), 1190 - i * 30, 1.05, (i * 7) % 11 - 5);
    const f = ((t - more) % .32) / .32; if (t > more && t < more + 1.4) o += note(lerp(540, X[0], f), lerp(980, 1060, f) - 90 * Math.sin(f * Math.PI), .9, f * 40);
    o += person(540, 1160, 1.7, BLUE, t, 0) + G(540, 1160, R(-41, -84, 82, 28, 6, NAVY) + D('M36 -80 L66 -96 L62 -76 L70 -58 L36 -64Z', NAVY), 1.7);
    return o + bubble(540, 850, S('إحساسي يقول هذا', 'My gut says this'), WH, NAVY, c.en ? 1 : -1, b(t, .2, .4), 40) + cross(X[0] + 104, 700, 62, b(t, bad, .4)); },
  sources: (c) => { const {t, S} = c, a = c.at('الزو|visitor', 1.2), w = c.at('وين|where', 1.7), m = c.at('حملة|campaign', 3), X = X3(c), Q = [GOLD, SKY, c.p.pop], N = [S('البحث', 'Search'), S('السوشال', 'Social'), S('الحملة', 'Campaign')]; let o = disc(1000, 430);
    const L = ['M230 760 C230 900 420 900 500 1080', 'M540 760 V1080', 'M850 760 C850 900 660 900 580 1080'], ord = c.en ? [0, 1, 2] : [2, 1, 0];
    ord.forEach((p, i) => { const glowc = i === 2 && t > m; o += P(L[p], glowc ? WH : NAVY, glowc ? 84 : 74, `opacity="${glowc ? .35 : .5}"`) + PD(L[p], Q[i], 14, io(t, .1 + i * .12, .8)); for (let k = 0; k < 3; k++) { const z = (t * .28 + k / 3 + i * .13) % 1, q = on(L[p], z); if (t > a - .4) o += G(q.x, q.y - 26, face(46, Q[i]), .4 + .75 * Math.sin(z * Math.PI)); } });
    ord.forEach((_, i) => { o += chip(X[i], 690, N[i], Q[i], i === 1 ? NAVY : i === 2 ? WH : NAVY, 52, b(t, Math.min(w, .4) + i * .18, .4) * (i === 2 && t > m ? 1.1 + .04 * sin(t, 1.4) : 1)); });
    return o + G(540, 1230, win(620, 290, S('موقعك', 'Your website'), R(-280, -66, 560, 100, 16, MIST) + [0, 1, 2].map((i) => G(-186 + i * 186, 92, item[GOODS[i][0]](GOODS[i][1]), .62)).join('') + T(0, 2, S('أهلاً وسهلاً', 'Welcome'), 46, NAVY)), b(t, -.2, .45)); },
  funnel: (c) => { const {t, S} = c, a = c.at('يوقفون|stop', 1.2), pay = c.at('الدفع|pay', 1.9), N = [S('الصفحة', 'Page'), S('السلة', 'Cart'), S('العنوان', 'Address'), S('الدفع', 'Payment')], W4 = [900, 760, 600, 440], M = [6, 5, 2, 1]; let o = '';
    N.forEach((n, i) => { const k = b(t, -.1 + i * .16, .4), y = 690 + i * 184; o += G(540, y, D(`M${-W4[i] / 2} -78 H${W4[i] / 2} L${W4[i] / 2 - 58} 78 H${-W4[i] / 2 + 58}Z`, i === 3 ? GREEN : [NAVY, BLUE, SKY][i]) + T((c.en ? -1 : 1) * (W4[i] / 2 - 88), 20, n, i === 3 ? 48 : 56, i === 2 ? NAVY : WH, 'start') + Array.from({length: M[i]}, (_, j) => { const x = (c.en ? 1 : -1) * (W4[i] / 2 - 106 - j * 62); return Math.abs(x) < W4[i] / 2 && (c.en ? x > -W4[i] / 2 + 300 : x < W4[i] / 2 - 300) || i > 1 ? G(i > 1 ? (c.en ? 1 : -1) * (W4[i] / 2 - 100 - j * 62) : x, 0, face(30, i === 3 ? WH : c.p.pop, '#2B2320', i === 3 ? '#0F7A37' : WH), 1) : ''; }).join(''), k); });
    // ثلاثة يخرجون بين السلة والعنوان
    for (let j = 0; j < 3; j++) { const z = io(t, a + j * .12, .9); if (z > 0) o += G((c.en ? 1 : -1) * (300 + 120 * z + j * 30) + 540, 958 + 150 * z * z + j * 14, face(34, RED), 1, (c.en ? 1 : -1) * 60 * z, 1 - z * .55); }
    const r = b(t, a, .45); return o + (r > 0 ? `<ellipse cx="540" cy="966" rx="${430 * r}" ry="${84 * r}" fill="none" stroke="${RED}" stroke-width="16"/>` : '') + chip(c.en ? 250 : 830, 1346, S('يوقفون هنا', 'They stop here'), RED, WH, 50, b(t, Math.max(a + .3, pay - .4), .4)) + (r > .5 ? PD(c.en ? 'M280 1270 C240 1180 250 1100 300 1056' : 'M800 1270 C840 1180 830 1100 780 1056', RED, 12, io(t, Math.max(a + .5, pay - .2), .5)) : ''); },
  panel: (c) => { const {t, S} = c, one = c.at('شاشة|screen', 1.1), r = c.at('وتقرير|report', 2.4), m = c.at('بريد|inbox', 3.4), sg = c.en ? -1 : 1; let o = disc(1000, 430); const g = (k: number) => cl(e(t, .2 + k * .2, .9));
    const pr = io(t, r - .1, .7), go = io(t, m - .15, .6);
    o += G(540, 850, win(880, 520, S('لوحتك', 'Your dashboard'), [-270, 0, 270].map((x, i) => G(x, 30, gauge(104, [.72, .5, .86][i] * g(i) + .015 * sin(t, .8, i), [c.p.pop, GOLD, BLUE][i]))).join('') + [0, 1, 2, 3, 4, 5].map((i) => R(-390 + i * 66, 214 - [60, 90, 74, 118, 96, 138][i] * g(i * .3), 46, [60, 90, 74, 118, 96, 138][i] * g(i * .3), 8, i === 5 ? c.p.pop : SKY)).join('') + PD('M60 196 L130 160 L200 176 L270 120 L340 132 L396 84', BLUE, 12, io(t, one - .3, 1))), b(t, -.15, .45));
    if (pr > 0 && go < 1) { const y = lerp(960, 1180, pr); o += G(lerp(540 + sg * 150, 540 - sg * 170, go), lerp(y, 1230, go), R(-130, -160, 260, 320, 14, '#000', 'opacity=".2" transform="translate(6 10)"') + R(-130, -160, 260, 320, 14, WH) + T(0, -96, S('تقرير', 'Report'), 48, NAVY) + lines(-90, -60, [180, 140], MIST, 16, 34) + [0, 1, 2, 3].map((i) => R(-88 + i * 46, 110 - 26 * (i + 1), 32, 26 * (i + 1), 5, i === 3 ? c.p.pop : SKY)).join(''), 1 - .62 * go, -6 * pr); }
    const en1 = b(t, r + .2, .4); o += G(540 - sg * 190, 1250, env(330, WH, 1 - io(t, m + .45, .35), '', NAVY) + chip(0, 62, S('الإدارة', 'Management'), NAVY, WH, 40), en1) + spark(540 - sg * 190, 1250, (t - m - .7) / .6, c.p.pop, 190, 250);
    return o; },
  spike: (c) => { const {t, S} = c, a = c.at('غريب|strange|off', 1.1), al = c.at('تنبيه|alert', 2); let o = R(80, 620, 920, 600, 36, NAVY, 'opacity=".1" transform="translate(0 12)"') + R(80, 620, 920, 600, 36, WH) + R(110, 930, 860, 170, 14, '#D6F2ED') + T(c.en ? 140 : 940, 1160, S('المعتاد', 'Normal'), 44, '#0B6E66', 'start');
    const M = c.en ? 1 : -1, xs = (k: number) => 540 + M * (-400 + k * 114), Y = [1010, 1040, 990, 1026, 1000, 1034], line = 'M' + Y.map((y, i) => `${xs(i)} ${y}`).join(' L'); o += PD(line, BLUE, 16, io(t, -.2, 1.1));
    const up = io(t, a - .1, .5), px = lerp(xs(5), xs(6.6), up), py = lerp(1034, 716, up); if (up > 0) o += P(`M${xs(5)} 1034 L${px} ${py}`, RED, 18) + C(px, py, 30 + 5 * sin(t, 1.6), RED) + C(px, py, 13, WH);
    const rg = t > al ? Math.max(0, 1 - (t - al) / 1.4) * .9 + .12 : 0; o += G(540 - M * 235, 1250, C(0, 0, 150, NAVY) + bell(GOLD, t, rg), b(t, al - .15, .4)) + chip(540 + M * 130, 1300, S('رقم غير معتاد', 'Unusual number'), RED, WH, 52, b(t, al + .15, .4));
    return o; },
  adposter: (c) => { const {t, S} = c, a = c.at('باع|find', 2), X = X3(c), win1 = 1, k = io(t, a - .5, .7); let o = disc(900, 400) + glow(540, 1120, 230 * k, GOLD, .16);
    o += G(0, 700, PIPE.map((d, i) => { const sold = i === win1; return P(d, k > .5 ? '#7FA6D6' : '#5E7FA8', 78) + P(d, k > .5 ? '#DDEBFA' : SKY, 62) + P(d, WH, 10, 'opacity=".7" transform="translate(-16 0)"') + (k > .5 && sold ? Array.from({length: 6}, (_, j) => { const q = on(d, (t * .55 + j / 6) % 1); return coin(q.x, q.y, 25, Math.abs(Math.cos(t * 4 + j)) * .6 + .4); }).join('') : ''); }).join('') + R(480, 322, 120, 40, 10, '#7FA6D6'));
    o += G(540, 1078, bucket(.95, true)) + X.map((x, i) => G(x, 600, ad(c, i, k > .5 && i !== win1 ? .5 : 1), (i === win1 ? 1 + .1 * k : 1 - .06 * k))).join('');
    return '<g transform="translate(540 1284) scale(.86) translate(-540 -1236)">' + o + check(648, 486, 60, b(t, a, .45)) + spark(540, 600, (t - a) / .7, GOLD, 170, 260, 12) + '</g>'; },
};
export {TR, TL, hand, D, BLUE};
