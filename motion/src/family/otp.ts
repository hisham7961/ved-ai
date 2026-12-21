import {W, T, TR, R, C, D, P, PD, G, IMG, b, e, io, cl, lerp, sin, chip, bubble, stamp, check, cross, box, lines, type Ctx} from './kit';
const K = '#141B2E', RD = '#E11D48', BL = '#1D4ED8', GR = '#16A34A';
const code = ['٨', '٤', '٢', '٩', '٠', '١'];
const cells = (c: Ctx, y: number, z: number, n: number, ok = 0, bg = '#fff', fg = K) => { const w = z * .86, g = z * .16, tot = 6 * w + 5 * g; return code.map((d, i) => { const x = 540 - tot / 2 + i * (w + g) + w / 2, v = cl(n - i), h = cl(ok - i); return G(x, y - (h > 0 && h < 1 ? 16 * Math.sin(h * Math.PI) : 0), R(-w / 2, -z / 2, w, z, z * .16, h > .5 ? GR : bg) + (v > 0 ? G(0, 0, T(0, z * .27, c.en ? '842901'[i] : d, z * .74, h > .5 ? '#fff' : fg), b(v, 0, 1)) : R(-w * .22, z * .22, w * .44, 7, 3, '#C6D0E0'))); }).join(''); };
const label = (c: Ctx, red: number) => R(-240 + 8, -150 + 12, 480, 300, 12, '#000', 'opacity=".22"') + R(-240, -150, 480, 300, 12, '#fff') + R(-240, -150, 480, 62, 12, K) + T(0, -106, c.S('بوليصة توصيل', 'Delivery label'), 36) + T(0, -26, c.S('الجوال', 'Mobile'), 32, '#7A8499', 'middle', 500) + T(0, 40, '05X XXX XXXX', 58, K) + lines(-200, 86, [400, 260], '#D9DEE8', 14, 28) + PD('M-206 20 C-196 -52 190 -58 212 14 C224 82 -190 92 -212 40 C-222 2 -90 -40 60 -42', RD, 10, red);
const shop = (x: number, y: number, s: number, c: string) => G(x, y, R(-120, -40, 240, 160, 6, '#fff') + D('M-140 -40 L-116 -112 H116 L140 -40Z', c) + [-2, -1, 0, 1, 2].map((i) => D(`M${i * 56 - 28} -40 h56 v14 a28 28 0 0 1 -56 0Z`, i % 2 ? '#fff' : c)).join('') + R(-92, 14, 90, 60, 4, '#CFE3FF') + R(26, 10, 62, 110, 4, K), s);
const house = (x: number, y: number, s: number) => G(x, y, D('M-130 -20 L0 -124 L130 -20Z', K) + R(-104, -26, 208, 146, 4, '#fff') + R(-30, 20, 60, 100, 4, RD) + C(18, 72, 5, '#fff'), s);
const van = (x: number, y: number, s: number, t: number, flip = 1) => `<g transform="translate(${x} ${y + 2 * sin(t, 4)}) scale(${s * flip} ${s})">` + D('M-190 60 V-70 Q-190 -96 -164 -96 H60 V60Z', '#fff') + D('M60 60 V-66 H120 Q138 -66 148 -50 L186 6 Q192 14 192 26 V60Z', BL) + D('M80 -44 H116 Q124 -44 130 -34 L152 2 H80Z', '#CFE3FF') + R(-190, 20, 250, 22, 0, BL) + [-110, 118].map((a) => C(a, 66, 40, K) + C(a, 66, 16, '#D5DDEB')).join('') + '</g>';
export const OTP: Record<string, (c: Ctx) => string> = {
  /* البوستر نفسه: البوليصة والأرقام الستة، وهذه المرة الرقم مؤكّد */
  posterotp: (c) => { const {t} = c; return G(540, 820, label(c, 0) + check(214, 128, 56, cl((t - 1.3) / .4)), 1.62 * b(t, 0, .45), -5 + 1.2 * sin(t, .4)) + G(0, 0, cells(c, 1220, 134, cl((t - .3) / .7) * 6, cl((t - 1.2) / .8) * 6)); },
  /* سير تغليف لا يتوقف، والرقم على البوليصة غلط */
  boxes: (c) => { const {t} = c, k = c.at('والرقم|wrong', 1.2); let o = ''; const mv = Math.min(t, k) * 260 + Math.max(0, t - k) * 40;
    for (let i = -2; i < 5; i++) { const x = ((i * 330 + mv) % 1980) - 200; o += box(x + 60, 1240, 1.45); }
    o += R(0, 1366, W, 46, 0, K) + [...Array(14)].map((_, i) => C(((i * 84 + mv) % 1176) - 48, 1389, 15, '#51607F')).join('');
    return o + G(540, 900, label(c, e(t, k, .55)), 1.5 * b(t, -.1, .4), -4 + 1.4 * sin(t, .5) + 3 * sin(t, 8) * Math.exp(-Math.max(0, t - k) * 3) * (t > k ? 1 : 0)); },
  /* رحلة ذهاب بلا ردّ، ثم رجوع */
  back: (c) => { const {t, S, p} = c, r = c.at('يرد|answer', 1.4), g = c.at('يرجع|back', 3), f = c.at('وأجرة|delivery fee|fee', 4.8), X = (x: number) => c.en ? W - x : x, dir = c.en ? 1 : -1; const go = io(t, -.3, 1.3), rt = io(t, g - .2, 1.3); const x = lerp(lerp(840, 420, go), 800, rt); let o = '';
    o += shop(X(900), 830, 1.15 * b(t, -.1, .4), c.hi) + house(X(190), 830, 1.15 * b(t, 0, .4)) + P(`M${X(80)} 1206 H${X(1000)}`, K, 16) + P(`M${X(80)} 1206 H${X(1000)}`, '#F7C948', 4, `stroke-dasharray="26 24" stroke-dashoffset="${t * 40}"`);
    o += van(X(x), 1100, 1.05, t, (t > g - .2 ? -1 : 1) * dir);
    for (let i = 0; i < 3; i++) { const z = (t * 1.1 + i / 3) % 1; if (t < g - .2 && t > .7) o += C(X(190), 700, 30 + z * 90, 'none', `stroke="${RD}" stroke-width="8" opacity="${1 - z}"`); }
    if (t < g) o += bubble(X(560), 690, S('ما أحد يرد', 'No answer'), '#fff', K, c.en ? 1 : -1, cl((t - r) / .35), 58);
    o += stamp(540, 1010, S('رجع الطلب', 'Returned'), BL, cl((t - g - .55) / .28), -8, 118);
    o += G(540, 1370, R(-330, -72, 660, 144, 24, K) + G(c.en ? -250 : 250, 0, C(0, 0, 44, '#F7C948') + C(0, 0, 32, 'none', 'stroke="#B98900" stroke-width="5"') + T(0, 14, S('ر.س', 'SAR').slice(0, 3), 26, '#7A5A00')) + T(c.en ? 40 : -40, 20, S('غالباً الأجرة عليك', 'Often, you pay'), 54), b(t, f, .45)); return o; },
  /* رقم، ثم رمز، ثم خانات */
  steps: (c) => { const {t, S, N, p} = c, a = c.at('يكتب|enters|types', 2.6), m = c.at('ويجيه|gets|receives', 4.4), w = c.at('يكتبه|types it|back', 6.2); let o = ''; const num = '05X XXX XXXX', n = Math.floor(cl((t - a) / 1) * num.length), sd = c.en ? 130 : 950;
    const card = (y: number, k: number, i: number, s: string) => k <= 0 ? '' : G(540, y, R(-460 + 8, -122 + 12, 920, 244, 28, '#000', 'opacity=".12"') + R(-460, -122, 920, 244, 28, '#fff'), k) + G(sd, y - 122, C(0, 0, 44, p.vivid) + T(0, 20, N(i), 58), k) + s;
    o += card(750, b(t, Math.min(a - .6, .15), .4), 1, t > Math.min(a - .6, .15) + .25 ? R(200, 700, 680, 100, 18, '#EEF3FF', `stroke="${BL}" stroke-width="6"`) + T(540, 772, n ? num.slice(0, n) : S('رقم الجوال', 'Mobile number'), n ? 66 : 48, n ? K : '#9AA7C4') + (n && Math.floor(t * 2.5) % 2 && n < num.length ? R(540 + n * 17, 722, 6, 56, 3, BL) : '') : '');
    o += card(1040, b(t, m - .25, .4), 2, t > m - .1 ? G(540, 1040, D('M-250 -70 q0 -24 24 -24 h452 q24 0 24 24 v116 q0 24 -24 24 h-360 l-52 44 v-44 h-40 q-24 0 -24 -24z', BL) + T(0, -26, S('رمز التحقق', 'Your code'), 38, '#CFE0FF', 'middle', 500) + T(0, 44, c.en ? '842901' : '٨٤٢٩٠١', 74), b(t, m, .4)) : '');
    if (t > w - .4) o += card(1330, b(t, w - .4, .4), 3, G(0, 0, cells(c, 1330, 120, cl((t - w + .1) / .75) * 6, 0, '#EEF3FF'), 1)); return o; },
  /* الخانات تخضرّ، ثم يظهر معناها */
  verify: (c) => { const {t, S} = c, k = .35, m = c.at('شغّال|works|active', 2.2), g = c.at('ويستقبل|receives', 3.1); let o = cells(c, 800, 168, 6, cl((t - k) / .8) * 6);
    o += G(540, 1150, R(-130 + 8, -200 + 12, 260, 400, 42, '#000', 'opacity=".15"') + R(-130, -200, 260, 400, 42, K) + R(-112, -182, 224, 364, 28, '#fff') + G(0, -40, check(0, 0, 74, cl((t - m) / .4))), b(t, .6, .45));
    for (let i = 0; i < 3; i++) { const z = (t * .7 + i / 3) % 1; if (t > m) o += P(`M${540 + 170 + z * 120} ${1070} q46 80 0 160 M${540 - 170 - z * 120} ${1070} q-46 80 0 160`, GR, 14, `opacity="${1 - z}"`); }
    for (let i = 0; i < 2; i++) o += G(540, 1220 + i * 62, R(-86, -22, 172, 44, 14, i ? '#DDF5E5' : '#CFE0FF') + R(-62, -6, 100, 12, 6, i ? GR : BL), b(t, g + i * .3, .35));
    return o + chip(c.en ? 200 : 880, 1330, S('الرقم شغّال', 'Active'), GR, '#fff', 44, b(t, m + .1, .4)) + chip(c.en ? 880 : 200, 1330, S('يستقبل رسائل', 'Gets texts'), BL, '#fff', 44, b(t, g + .1, .4)); },
  /* قابس الخدمة يدخل في المتجر، والرموز تمشي */
  plug: (c) => { const {t, S, p} = c, k = c.at('يربط|connect', 4), X = (x: number) => c.en ? W - x : x, q = io(t, k - .1, .55), on = t > k + .45; let o = ''; const gap = lerp(110, 0, q);
    o += G(X(800), 900, `<image href="${c.logo}" x="-170" y="-170" width="340" height="340"/>`, b(t, 0, .45)) + G(X(270), 900, R(-190 + 8, -170 + 12, 380, 340, 30, '#000', 'opacity=".14"') + R(-190, -170, 380, 340, 30, '#FFE4E2') + shop(0, 10, 1.15, BL), b(t, .15, .45));
    const y = 1252, s = c.en ? -1 : 1; o += P(`M${X(800)} 1070 V${y - 40} Q${X(800)} ${y} ${X(760)} ${y} H${X(620 + gap)}`, K, 18) + P(`M${X(270)} 1070 V${y - 40} Q${X(270)} ${y} ${X(310)} ${y} H${X(450 - gap)}`, K, 18);
    o += `<g transform="translate(${X(590 + gap)} ${y}) scale(${s} 1)">` + R(-48, -52, 96, 104, 20, BL) + R(-84, -30, 40, 16, 6, '#8794AE') + R(-84, 14, 40, 16, 6, '#8794AE') + '</g>' + `<g transform="translate(${X(480 - gap)} ${y}) scale(${s} 1)">` + R(-48, -60, 100, 120, 22, K) + '</g>';
    if (on) for (let i = 0; i < 2; i++) { const z = ((t - k) * .5 + i / 2) % 1; o += G(lerp(X(730), X(330), z), y - 100 - 14 * Math.sin(z * Math.PI), R(-86, -34, 172, 68, 18, GR) + T(0, 17, c.en ? '842901' : '٨٤٢٩٠١', 44), Math.sin(z * Math.PI) ** .4); }
    
    for (let i = 0; i < 1 && !on; i++) { const z = (t * .6) % 1; o += G(X(800), 690 - z * 60, R(-86, -34, 172, 68, 18, BL) + T(0, 17, c.en ? '842901' : '٨٤٢٩٠١', 44), 1, 0, Math.sin(z * Math.PI)); }
    return o + chip(540, 1392, S('المبرمج يربطها بمتجرك', 'Your developer connects it'), K, '#fff', 48, b(t, k + .3, .4)); },
  /* ما يثبته الرمز وما لا يثبته */
  limits: (c) => { const {t, S} = c, a = c.at('يضمن|guarantee', .5), k = c.at('يكشف|reveals|catches', 3.4), n = c.at('باقي|still', 5); let o = ''; const X = c.en ? 170 : 910;
    const row = (y: number, s: string, g: number) => G(540, y, R(-460 + 8, -90 + 12, 920, 180, 28, '#000', 'opacity=".12"') + R(-460, -90, 920, 180, 28, '#fff') + T(c.en ? 70 : -60, 24, s, s.length > 20 ? 58 : 66, K), g);
    o += row(740, S('يضمن الاستلام', 'Guarantees delivery'), b(t, .05, .4)) + cross(X, 740, 52, cl((t - a - .15) / .35)) + PD(`M${c.en ? 330 : 750} 748 H${c.en ? 880 : 210}`, RD, 12, (t - a - .35) / .35);
    o += row(970, S('يكشف الرقم الغلط', 'Catches wrong numbers'), b(t, k - .4, .4)) + check(X, 970, 52, cl((t - k) / .35));
    const y = 1310; o += G(540, y + 104, R(-420, -14, 840, 28, 14, K) + R(-360, 10, 26, 40, 0, K) + R(334, 10, 26, 40, 0, K), b(t, k + .3, .4)); if (t > k + .3) o += [-260, 0, 260].map((x, i) => box(540 + x, y - 24 + 5 * sin(t, .5, i), 1.25 * b(t, k + .5 + i * .14, .45))).join('');
    return o + chip(540, y - 150, S('الطلب باقي عندك', 'The order stays with you'), GR, '#fff', 48, b(t, n, .4)); },
};
void [TR, PD];
