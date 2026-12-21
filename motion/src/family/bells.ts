/* مشاهد لنوميا شات: عميل واحد يدقّ ثلاثة أبواب ولا أحد يفتح، ثم باب واحد يستقبله.
   رسم توضيحي: رموز القنوات أشكال عامة لا شعار أحد، ولا شيء هنا صورة شاشة. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, width, chip, check, type Ctx} from './kit';
import {RED, GREEN, WOOD, BARK, SKIN} from './goods';
type Sc = (c: Ctx) => string;
const WH = '#FFFFFF', INK = '#0A2846', BLUE = '#1C59A4', HAIR = '#2B2320';
/** مواعيد الكلمات بالترتيب؛ وإن تغيّرت كلمة في النص أخذنا نسبة من طول المشهد. */
const cue = (c: Ctx, ...k: [string, number][]) => { let m = -1; return k.map(([w, f]) => (m = Math.max(m + .35, c.at(w, c.d * f)))); };
/** مجموعة تُعكس أفقياً حين يكون sx سالباً. */
const M = (x: number, y: number, s: string, sx = 1, r = 0, sy = Math.abs(sx)) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})">${s}</g>`;
const oval = (x: number, y: number, rx: number, ry: number, f: string, e2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${Math.max(0, ry)}" fill="${f}" ${e2}/>`;
/** جدار طوب وردي بعرض الكادر: بعض الطوب أفتح من الأرضية بدرجة. */
const wall = (y0: number, y1: number, x0 = -60, w = 1200) => { let o = ''; for (let r = 0, y = y0; y < y1; r++, y += 66) for (let k = 0, x = x0 - (r % 2) * 88; x < x0 + w; k++, x += 176) if ((r * 7 + k * 5 + r * k) % 11 < 5) o += R(x, y, 164, 54, 7, WH, `opacity="${(.055 + .022 * ((r + k * 3) % 3)).toFixed(3)}"`); return o; };
const arch = (w: number, h: number) => `M${-w / 2} 0 V${-h + w * .46} C${-w / 2} ${-h + w * .13} ${-w * .3} ${-h} 0 ${-h} C${w * .3} ${-h} ${w / 2} ${-h + w * .13} ${w / 2} ${-h + w * .46} V0Z`;

/* ─── الناس ─── منشأ الشخص بين كتفيه وقدماه عند y+166·s، ووجهته dir. الذراع زاويتان: كتف ثم كوع.
   العميل مقلّم بقبعة، والفريق كله بالأزرق وعليه سمّاعة، فيُعرف كلٌّ من أول نظرة في كل مشهد. */
type Fig = {c?: string; stripe?: string; leg?: string; shoe?: string; dir?: number; cap?: string; scarf?: string; beard?: boolean; set?: string; mood?: string; look?: number; A?: number[]; B?: number[]; one?: boolean; hA?: string; hB?: string; walk?: number; seat?: boolean; tilt?: number; ph?: number; far?: number};
const arm = (x: number, a: number[], c: string, hold = '', stripe = '', n = 1) => G(x, 8, R(-12, -12, 24, 20 + 38 * n, 12, c) + (stripe ? R(-12, 6, 24, 10, 0, stripe) + R(-12, 26, 24, 10, 0, stripe) : '') + G(0, 38 * n, R(-10.5, -10, 21, 8 + 42 * n, 10.5, stripe ? SKIN : c) + C(0, 42 * n, 13, SKIN) + (hold ? G(0, 44 * n, hold, 1, -a[0] - a[1]) : ''), 1, a[1]), 1, a[0]);
const look = (t: number, mood: string, lk: number, ph: number, lip = HAIR) => { const X = lk * 9, shut = mood === 'joy' || Math.sin(t * 1.4 + ph * 2) > .975;
  return (shut ? P(`M${X - 21} -64 q7 -9 14 0 M${X + 7} -64 q7 -9 14 0`, HAIR, 4.6) : C(X - 14, -67, 5, HAIR) + C(X + 14, -67, 5, HAIR))
    + (mood === 'sad' ? P(`M${X - 9} -44 q9 -9 18 0`, lip, 4.6) : mood === 'flat' ? P(`M${X - 8} -47 h16`, lip, 4.6) : mood === 'oh' ? C(X, -46, 6, lip) : mood === 'smile' ? P(`M${X - 11} -52 q11 12 22 0`, lip, 4.6) : D(`M${X - 14} -54 h28 q-2 18 -14 18 t-14 -18Z`, lip)); };
const fig = (x: number, y: number, s: number, t: number, o: Fig) => { const w = o.walk || 0, k = w * 24 * sin(t, 1.9), col = o.c || BLUE, L = o.leg || INK, sh = o.shoe || WH, ph = o.ph || 0, gown = o.scarf && !o.seat, A = o.A || (gown ? [17 - k * .2, 4] : [6 - k * .7, 0]), B = o.B || (gown ? [-17 + k * .2, -4] : [-6 + k * .7, 0]), lk = o.look || 0;
  const leg = (q: number, a: number) => o.seat ? G(q * 20, 82, R(-14, -10, 28, 44, 13, L) + R(-12, 14, 24, 58, 8, L) + D('M-12 62 H12 L27 70 Q31 80 21 80 H-12Z', sh)) : G(q * 16, 74, R(-14, 0, 28, 84, 9, L) + D('M-14 76 H14 L28 84 Q32 92 22 92 H-14Z', sh), 1, a);
  const torso = D('M-52 94 V10 C-52 -40 52 -40 52 10 V94Z', col) + (o.stripe ? D('M-47 -6 L-38 -18 H38 L47 -6Z', o.stripe) + [12, 37, 62].map((q) => R(-52, q, 104, 12.5, 0, o.stripe!)).join('') : '');
  const head = o.scarf ? D('M-44 -58 C-50 -128 50 -128 44 -58 C48 -20 40 12 0 16 C-40 12 -48 -20 -44 -58Z', o.scarf) + oval(lk * 3, -64, 29, 33, SKIN) + P('M-36 -30 Q4 2 38 -36', WH, 5, 'opacity=".28"')
    : C(-36, -64, 9, SKIN) + C(36, -64, 9, SKIN) + C(0, -68, 38, SKIN) + (o.beard ? D('M-38 -66 C-40 -14 40 -14 38 -66 C28 -50 20 -57 0 -57 C-20 -57 -28 -50 -38 -66Z', HAIR) : '') + (o.cap ? D('M-39 -74 C-42 -50 -34 -50 -30 -52 L-26 -80Z', HAIR) + D('M-41 -78 C-44 -128 44 -128 41 -78Z', o.cap) + R(-8, -88, 68, 14, 7, o.cap) + P('M-4 -75 H54', INK, 4, 'opacity=".25"') + C(0, -116, 6, o.cap) : D('M-38 -72 C-40 -124 40 -124 38 -72 C20 -92 -20 -92 -38 -72Z', HAIR));
  const set = o.set ? P('M-40 -68 C-45 -128 45 -128 40 -68', o.set, 8) + R(-49, -84, 16, 32, 8, o.set) + R(33, -84, 16, 32, 8, o.set) + P('M42 -56 C42 -34 30 -34 20 -37', o.set, 5) + C(18, -37, 6, o.set) : '';
  return M(x, y - w * 8 * Math.abs(sin(t, 1.9)) * s, (gown ? [-1, 1].map((q) => G(q * 23 + q * k * .7, 74, R(-17, 72, 36, 21, 9, sh))).join('') + D(`M-52 80 C-54 108 -60 130 ${(-66 + k * .25).toFixed(1)} 152 Q0 162 ${(66 + k * .25).toFixed(1)} 152 C60 130 54 108 52 80Z`, col) : leg(-1, k) + leg(1, -k)) + G(0, 1.4 * sin(t, .45, ph), R(-12, -42, 24, 26, 8, SKIN) + (o.far ? arm(44, B, col, o.hB, o.stripe, o.far) : '') + torso + G(0, -36, G(0, 36, head + look(t, o.mood || 'smile', lk, ph, o.beard ? WH : HAIR) + set), 1, o.tilt || 0) + arm(-44, A, col, o.hA, o.stripe) + (o.far || o.one ? '' : arm(44, B, col, o.hB, o.stripe))), s * (o.dir || 1), 0, s); };
const cust = (c: Ctx, x: number, y: number, s: number, o: Fig = {}) => fig(x, y, s, c.t, {c: WH, stripe: c.p.deep, cap: c.p.pop, shoe: c.p.pop, ...o});
/** موظف من ظهره، ورأسه يميل. */
const back = (x: number, y: number, s: number, set: string, scarf = '', tilt = 0) => M(x, y, [-1, 1].map((q) => G(q * 17, 74, (scarf ? '' : R(-14, 0, 28, 84, 9, INK)) + R(-16, 78, 32, 14, 7, WH))).join('') + (scarf ? D('M-52 80 C-54 108 -60 130 -64 154 Q0 162 64 154 C60 130 54 108 52 80Z', BLUE) : '') + D('M-52 94 V10 C-52 -40 52 -40 52 10 V94Z', BLUE) + (scarf ? '' : R(-14, -40, 28, 22, 8, SKIN) + P('M-22 -23 Q0 -12 22 -23', WH, 6)) + G(0, -30, G(0, 30, (scarf ? D('M-44 -58 C-50 -128 50 -128 44 -58 C48 -20 40 12 0 16 C-40 12 -48 -20 -44 -58Z', scarf) + P('M-30 -20 Q0 -2 30 -20', WH, 5, 'opacity=".28"') : C(-37, -64, 9, SKIN) + C(37, -64, 9, SKIN) + D('M-39 -68 C-43 -127 43 -127 39 -68 C38 -20 -38 -20 -39 -68Z', HAIR)) + P('M-40 -68 C-45 -128 45 -128 40 -68', set, 8) + R(-49, -84, 16, 32, 8, set) + R(33, -84, 16, 32, 8, set)), 1, tilt), s);
/** وجه العميل داخل دائرة: يوقّع رسالته في كل مكان. */
const ava = (c: Ctx, r: number) => G(0, 0, C(0, 0, 100, c.p.soft) + D('M-66 76 C-62 6 62 6 66 76 C44 108 -44 108 -66 76Z', WH) + P('M-52 40 H52 M-64 66 H64', c.p.deep, 13) + G(0, 56, C(0, -68, 38, SKIN) + D('M-41 -78 C-44 -128 44 -128 41 -78Z', c.p.pop) + R(-8, -88, 68, 14, 7, c.p.pop) + look(c.t, 'flat', .4, 0), 1.06), r / 100);
/** يد تشير إلى اليمين. */
const point = R(-22, -27, 24, 54, 6, WH) + C(16, 2, 24, SKIN) + R(14, -15, 56, 19, 9.5, SKIN) + G(12, -20, R(-8, -20, 17, 30, 8, SKIN), 1, 24);

/* ─── القنوات ─── */
const ICON: Record<string, (f: string, g: string) => string> = {
  chat: (f, g) => D('M0 -32 C22 -32 36 -18 36 0 C36 19 21 31 0 31 C-6 31 -12 30 -17 28 L-36 36 L-30 17 C-34 12 -36 6 -36 0 C-36 -18 -22 -32 0 -32Z', f) + [-16, 0, 16].map((x) => C(x, 0, 5.4, g)).join(''),
  web: (f, g) => C(0, 0, 34, f) + oval(0, 0, 14, 34, 'none', `stroke="${g}" stroke-width="5"`) + P('M-32 0 H32 M-27 -18 H27 M-27 18 H27', g, 4.5),
  mail: (f, g) => R(-38, -27, 76, 54, 9, f) + P('M-30 -19 L0 7 L30 -19', g, 6),
  sms: (f, g) => R(-22, -37, 44, 74, 9, f) + R(-15, -27, 30, 42, 3, g) + P('M-8 -17 H8 M-8 -6 H3', f, 5) + C(0, 26, 4.4, g),
  tele: (f, g) => R(-40, -32, 54, 40, 13, f) + D('M-30 4 L-37 22 L-12 7Z', f) + R(-14, -8, 54, 40, 13, f, `stroke="${g}" stroke-width="6"`) + D('M30 28 L38 44 L12 31Z', f) + P('M0 6 H26 M0 18 H16', g, 5),
};
/** جرس نحاسي معلّق من أعلاه: ثلاثة أشكال. ring شدّة الرنين. */
const gong = (c: string, t: number, ring: number, kind = 0, mark = '') => { const q = Math.sin(t * 25);
  return G(0, 0, C(13 * ring * q, 136, 15, INK) + (kind === 0 ? D('M-58 124 C-42 106 -46 76 -42 54 C-37 18 -20 6 0 6 C20 6 37 18 42 54 C46 76 42 106 58 124Z', c) : kind === 1 ? P('M-15 16 V4 a15 13 0 0 1 30 0 V16', c, 10) + D('M-58 126 L-37 24 Q-35 12 -24 12 H24 Q35 12 37 24 L58 126Z', c) : R(-10, 4, 20, 26, 6, c) + D('M-66 122 C-66 52 -40 24 0 24 C40 24 66 52 66 122Z', c)) + R(-68, 116, 136, 18, 9, c) + C(0, 2, 11, c) + P(kind === 2 ? 'M-44 92 Q-42 56 -18 44' : 'M-24 60 Q-28 36 -12 26', WH, 7, 'opacity=".55"') + mark, 1, 13 * ring * q); };
const waves = (x: number, y: number, k: number) => k <= .02 ? '' : [-1, 1].map((s) => P(`M${x + s * 84} ${y - 30} q${s * 22} 30 0 60 M${x + s * 112} ${y - 48} q${s * 34} 48 0 96`, WH, 9, `opacity="${k.toFixed(2)}"`)).join('');
/** عينان في الظلام: k الفتح، lx اتجاه النظر. */
const peep = (k: number, lx: number, y = 0) => k <= 0 ? '' : [-1, 1].map((s) => oval(s * 19, y, 15, 15 * cl(k), WH) + C(s * 19 + 6.5 * lx, y + 1, 7 * cl(k), INK)).join('');
/** نافذة الباب بشكل القناة: ظلام خلفها. */
const HOLE: Record<string, string> = {
  chat: D('M0 -54 C37 -54 62 -31 62 0 C62 32 36 53 0 53 C-10 53 -20 51 -28 48 L-62 62 L-51 30 C-58 21 -62 11 -62 0 C-62 -31 -37 -54 0 -54Z', INK, `stroke="${WH}" stroke-width="9" stroke-linejoin="round"`),
  web: C(0, 0, 58, INK, `stroke="${WH}" stroke-width="9"`) + oval(0, 0, 25, 56, 'none', `stroke="${WH}" stroke-width="4" opacity=".45"`) + P('M-54 0 H54 M-46 -30 H46 M-46 30 H46', WH, 4, 'opacity=".45"'),
  mail: R(-66, -48, 132, 96, 13, INK, `stroke="${WH}" stroke-width="9"`) + P('M-60 -40 L0 8 L60 -40', WH, 6, 'opacity=".5"'),
};

/** قطّة اسمها محادثة: جسمها فقاعة وذيلها ذيل الفقاعة وخطوطها سطور الرسالة. تنظر لليمين، والأرض عند y=230. */
const cat = (p: Ctx['p'], t: number, walk: number, glad: number, v = p.vivid, d = p.deep, ln = WH) => { const a = walk * 20 * sin(t, 1.9), leg = (x: number, q: number, f: string) => G(x, 116, R(-24, -12, 48, 126, 22, f) + R(-26, 88, 62, 26, 13, f), 1, q), lk = glad > .5 ? .7 : 1.2 * sin(t, .5), ear = (x: number, r: number) => G(x, -128, D('M-50 14 L-20 -78 Q-14 -90 -4 -80 L52 8Z', v) + D('M-28 6 L-13 -54 L26 4Z', p.soft), 1, r + (glad > .5 ? 3 * sin(t, 1.9) : 0));
  return leg(-112, -a, d) + leg(164, a, d) + G(-192, -46, D('M44 60 C-58 62 -126 6 -112 -132 C-108 -150 -88 -148 -84 -130 C-74 -76 -40 -54 60 -58Z', v), 1, glad > .5 ? 9 * sin(t, 1.4) : 3 * sin(t, .5)) + G(0, -4 * Math.abs(a) / 10, leg(-168, a, v) + leg(104, -a, v) + ear(70, -9) + ear(186, 17) + R(-230, -150, 460, 300, 112, v)
    + [[-186, -66, 176], [-186, -14, 176], [-186, 38, 112]].map(([x, y, w]) => R(x, y, w, 27, 13.5, ln)).join('')
    + G(-13, 0, P(`M206 34 L278 ${20 + 3 * sin(t, .8)} M206 48 L282 50 M206 62 L274 ${80 - 3 * sin(t, .8)}`, INK, 5) + P('M86 34 L30 24 M86 48 L26 50 M86 62 L32 78', ln === WH ? WH : INK, 5, 'opacity=".75"')
    + oval(122, 52, 34, 28, p.soft) + oval(174, 52, 34, 28, p.soft) + D('M134 24 H162 Q166 24 163 29 L152 41 Q148 45 144 41 L133 29 Q130 24 134 24Z', INK) + P(glad > .5 ? 'M148 44 V50 M118 50 Q133 72 148 52 Q163 72 178 50' : 'M148 44 V54 M124 66 Q148 48 172 66', INK, 6)
    + [96, 200].map((x) => C(x, -34, 33, WH) + C(x + 11 * lk, -32 + (glad > .5 ? 0 : 7), 19, INK) + C(x + 11 * lk + 6, -40, 6.5, WH)).join(''))); };

export const BELLS: Record<string, Sc> = {
  threedoorbells: (c) => { const {t, S, p} = c, u = c.en ? 1 : -1, A = cue(c, ['واتساب|WhatsApp', .25], ['الموقع|website', .43], ['البريد|email', .58], ['مين|Who', .75]), w = A[3], X = c.en ? [215, 540, 865] : [865, 540, 215], N = [S('واتساب', 'WhatsApp'), S('الموقع', 'Website'), S('البريد', 'Email')], K = ['chat', 'web', 'mail'], GY = 1386;
    let o = wall(-26, GY) + R(-60, GY, 1200, 60, 0, p.deep);
    const beat = (i: number) => t < A[i] ? 0 : Math.exp(-((t - A[i]) % 1.3) * 2.4), px = (i: number) => X[i] - u * 105;
    // الأبواب الثلاثة ولافتاتها وأجراسها: موجودة من أول إطار
    X.forEach((x, i) => { const dx = x + u * 75, rx = x - u * 44, r = beat(i), lit = cl((t - A[i]) / .15), pw = Math.max(186, width(N[i], c.en ? 42 : 48) + 40), eye = cl((t - A[i] - .45) / .16), side = i === 1 ? (sin(t, .9) > 0 ? 1 : -1) : i ? -u : u;
      o += G(dx, GY, R(-104, -10, 208, 18, 5, p.soft) + D(arch(196, 492), WH) + D(arch(166, 477), BLUE) + G(0, -372, HOLE[K[i]] + peep(eye, t > w ? -side : .5 * -u, K[i] === 'mail' ? 12 : 0)) + [[-62, -248], [6, -248], [-62, -130], [6, -130]].map(([a, d]) => R(a, d, 56, 104, 8, INK, 'opacity=".3"')).join('') + C(-u * 66, -262, 10, p.pop));
      o += G(dx + u * Math.max(0, pw - 196) / 2, 846, R(-pw / 2, -39, pw, 78, 18, lit > 0 ? p.pop : WH) + T(0, c.en ? 15 : 17, N[i], c.en ? 42 : 48, INK), 1 + .06 * r);
      o += R(rx - 40, 598, 80, 14, 7, WH) + R(rx - 6, 598, 12, 30, 6, WH) + waves(rx, 700, r * cl((w - t) / .2)) + P(`M${rx} 744 V${1040 + 12 * r}`, WH, 7) + C(rx, 1044 + 12 * r, 13, p.pop) + G(rx, 624, gong(p.pop, t, r, i), .92); });
    // العميل نفسه: يركض من باب إلى باب، ونسخته باقية عند كل جرس
    X.forEach((x, i) => { const go = i ? A[i] - .6 : -.1, k = io(t, go, i ? .5 : .95), r = beat(i); if (i && t < go) return; const cx = lerp(i ? px(i - 1) : px(0) - u * 70, px(i), k), up = e(t, A[i] - .25, .22), dn = 12 * r, oy = GY - 166 * 1.32 + dn * .6;
      o += cust(c, cx, oy, 1.32, {dir: u, look: 1, mood: t > w ? 'oh' : up > 0 ? 'flat' : 'smile', walk: cl((1 - k) * 8), ph: i, B: up > 0 ? [lerp(-20, -176, up), 0] : undefined, far: up > 0 ? lerp(1, 1.42, up) : 0, A: [-26, -78], hA: [R(-24, -40, 48, 80, 10, INK, `stroke="${WH}" stroke-width="5"`) + R(-15, -28, 30, 22, 7, p.vivid) + R(-15, 0, 22, 14, 5, p.soft), R(-42, -30, 84, 60, 10, WH, `stroke="${BLUE}" stroke-width="5"`) + R(-42, -30, 84, 18, 6, BLUE) + R(-30, -2, 60, 8, 4, p.vivid) + R(-30, 12, 38, 8, 4, p.soft), R(-40, -28, 80, 56, 8, p.pop) + P('M-33 -21 L0 6 L33 -21', INK, 5)][i]}); });
    // «مين ردّ؟»: علامة فوق كل باب، والعيون خلفه تتبادل النظر
    return o + X.map((x, i) => { const k = b(t, w + i * .13, .35); return k <= 0 ? '' : G(x + u * 97, 722 + 5 * sin(t, .7, i), C(0, 0, 60, WH) + T(0, c.en ? 37 : 34, S('؟', '?'), 106, p.vivid), k); }).join(''); },

  shrug3: (c) => { const {t, S, p} = c, [m, h0] = cue(c, ['موظف|someone', .24], ['حسب|thought', .49]), h = h0 - .25, q1 = cl((c.d - h - .45) / 1.35, .55, 1), u = c.en ? 1 : -1, TOP = 1104, y = 930, s = 1.9;
    const W: [number, string, Fig][] = [[-300, 'chat', {look: 1, ph: 3}], [0, 'web', {scarf: p.vivid, look: 1, ph: 1}], [300, 'mail', {beard: true, look: -1, ph: 5}]], T0 = [h, h + .28 * q1, h + .56 * q1], du = cl(t / Math.max(1.5, c.d - .6));
    // كل واحد يشير للي بعده، والأخير ذراعه تلفّ فوق الرؤوس وترجع للأول
    const arms = [-300, 0].map((x) => `M${x + 72} 962 C${x + 110} 1008 ${x + 92} 920 ${x + 134} 896`).concat('M364 940 C470 944 500 880 496 800 C492 690 440 640 350 640 H-350 C-440 640 -500 676 -500 744 C-500 782 -490 788 -468 796');
    let g = C(0, 950, 272, p.soft, 'opacity=".32"');
    W.forEach(([x, , o], i) => { const on1 = t > T0[i], hit = t > T0[(i + 2) % 3] + (i ? .25 : .7) * q1; g += fig(x, y - 10 * b(t, T0[i], .3), s, t, {...o, set: INK, one: on1, look: on1 ? o.look : 0, mood: hit ? 'oh' : 'flat', tilt: hit ? (i === 0 ? 5 : -4) * sin(t, 1.1, i) : 0}); });
    g += R(-520, TOP + 30, 1040, 300, 0, p.soft) + [-346, 0, 346].map((x) => R(x - 150, TOP + 66, 300, 190, 16, p.vivid, 'opacity=".16"')).join('');
    // خيط عنكبوت بين الرسالة والمكتب
    const wx = 268, wy = TOP + 38, sp = [0, 27, 58, 90].map((d) => d * Math.PI / 180), pt = (a: number, r: number) => `${(wx + r * Math.cos(a)).toFixed(0)} ${(wy + r * Math.sin(a)).toFixed(0)}`, L0 = 132 * (.45 + .55 * du);
    g += P(sp.map((a) => `M${wx} ${wy} L${pt(a, L0)}`).join(' ') + [.42, .7, .95].map((q) => ` M${pt(sp[0], L0 * q)} ` + sp.slice(1).map((a, i) => `Q${pt((a + sp[i]) / 2, L0 * q * .84)} ${pt(a, L0 * q)}`).join(' ')).join(''), INK, 3.4, 'opacity=".42"');
    W.forEach(([x, ic], i) => { const pg = Math.sin(cl((t - m - i * .13) / .4) * Math.PI); g += G(x, TOP + 2, R(-103, -112, 206, 114, 14, INK) + G(0, -54, ICON[ic](p.pop, INK), 1.02 + .3 * pg)); });
    g += R(-530, TOP, 1060, 24, 8, WOOD) + R(-530, TOP + 22, 1060, 10, 0, BARK);
    arms.forEach((d, i) => { const k = io(t, T0[i], (i < 2 ? .3 : .72) * q1); if (k <= 0) return; const q = on(d, k); g += PD(d, p.light, 62, k) + PD(d, BLUE, 48, k) + (([ox, oy]) => C(ox, oy, 33 * cl(k * 6), BLUE))(d.slice(1).split(' ').map(Number)) + G(q.x, q.y, point, 1.06, q.a); });
    let o = M(540, 0, g, u);
    // الرسالة قدّام الكل، وعليها غبار يكثر
    const hp = .5 + .5 * du, tops = [22, 34, 26, 46, 30, 40, 24, 22], dust = 'M-246 -84 Q-250 -98 -240 -98 ' + tops.map((r) => `a${r} ${(r * .8 * hp).toFixed(1)} 0 0 1 ${2 * r} 0`).join(' ') + ' Q260 -98 254 -84 Q150 -76 60 -82 T-120 -80 T-246 -84Z';
    o += G(540, 1282, R(-270, -84, 540, 200, 46, INK, 'opacity=".13"') + R(-270, -98, 540, 200, 46, WH) + D(`M${-u * 176} 96 L${-u * 220} 122 L${-u * 100} 98Z`, WH) + G(-u * 188, 6, ava(c, 62)) + [[-38, 292], [4, 214]].map(([y1, w]) => R(u > 0 ? -94 : 94 - w, y1 - 12, w, 25, 12.5, p.soft)).join('') + D(dust, WH) + D(dust, INK, 'opacity=".24"') + [[-30, -50, 7], [6, -56, 5], [120, -58, 6], [-96, -60, 5]].map(([x, y1, r]) => C(u * x, y1, r * hp, INK, 'opacity=".2"')).join('') + C(u * 256, -80, 27 + 2 * sin(t, 1), RED, `stroke="${WH}" stroke-width="8"`));
    const no = b(t, h + q1, .35); o += no > 0 ? chip(540 + u * 56, 1338, S('بدون رد', 'No reply'), p.vivid, WH, 42, no) : [0, 1, 2].map((i) => C(540 - u * (-i * 38 + 70), 1338, 10, INK, `opacity="${(.25 + .35 * Math.max(0, sin(t, .8, -i * .9))).toFixed(2)}"`)).join('');
    return o + Array.from({length: 8}, (_, i) => { const k = (t * .2 + i / 8) % 1; return C(540 + [-210, -120, -30, 70, 150, 230, -170, 110][i] + 12 * sin(t, .3, i), 1080 + 70 * k, 4 + (i % 3) * 2.4, INK, `opacity="${(.34 * Math.sin(k * Math.PI)).toFixed(2)}"`); }).join(''); },

  onedoor: (c) => { const {t, S, p} = c, [a, d1, z] = cue(c, ['قنوات|channels', .28], ['باب|door', .57], ['صندوق|inbox', .77]), d = Math.min(d1, a + 1.1), q1 = cl((c.d - d - .75) / .96, .5, 1), u = c.en ? 1 : -1, GY = 1386, Y0 = 846;
    // خمس قنوات: ثلاث من فوق واثنتان من الجنبين، وكلها تصبّ في الباب نفسه
    const L: [string, string, number, number, string][] = [['chat', S('واتساب', 'WhatsApp'), -364, 706, 'M-364 706 V860 Q-364 944 -280 944 H-90'], ['web', S('الموقع', 'Website'), 0, 656, 'M0 656 V900'], ['mail', S('البريد', 'Email'), 364, 706, 'M364 706 V860 Q364 944 280 944 H90'], ['sms', 'SMS', -416, 1052, 'M-416 1052 H-90'], ['tele', S('تيليجرام', 'Telegram'), 416, 1052, 'M416 1052 H90']];
    let g = L.map((q) => P(q[4], WH, 74)).join('') + L.map((q) => P(q[4], p.deep, 52)).join('');
    L.forEach((q, i) => [0, 1, 2].forEach((j) => { const sp = i === 1 || i > 2 ? .85 : .62, k = (t - .15 - i * .1) * sp - j / 3; if (k < 0) return; const f = k % 1, h = on(q[4], f); g += G(h.x, h.y, R(-19, -14, 38, 28, 9, j % 2 ? WH : p.pop), Math.min(1, f * 8), i === 1 ? 90 : 0); }));
    g += L.map((q, i) => P(q[4], WH, 7, `opacity=".26" transform="translate(${i % 3 === 0 || i === 1 ? -13 : 13} -14)"`)).join('');
    // الباب: ينتبه حين تصل الرسائل
    const lit = cl(.18 + (t - d + .2) / .25), hit = t > d ? Math.exp(-((t - d) % (.24 * q1)) * 9) * (t < d + 1.2 * q1 ? 1 : 0) : 0, h = GY - Y0;
    g += [[-1, 944], [1, 944], [-1, 1052], [1, 1052]].map(([q, y]) => R(q * 194 - 15, y - 45, 30, 90, 10, WH)).join('') + R(-50, Y0 - 24, 100, 34, 10, WH);
    g += G(0, GY, D(arch(384, h), WH) + D(arch(344, h - 20), INK) + G(0, -h + 184, D(arch(240, 134), p.deep) + D(arch(240, 134), p.pop, `opacity="${lit.toFixed(2)}"`) + [-1, 0, 1].map((i) => C(i * 53, -48 - 9 * Math.max(0, sin(t, .9, -i * .9)) * lit, 17, INK)).join('')) + R(-134, -h + 202, 268, 112, 16, BLUE) + R(-102, -h + 236, 204, 46, 23, INK) + R(-134, -h + 328, 128, 200, 14, BLUE) + R(6, -h + 328, 128, 200, 14, BLUE), 1 + .012 * hit);
    let o = wall(-26, GY) + R(-60, GY, 1200, 60, 0, p.deep) + M(540, 0, g, u);
    L.forEach(([k, s, x, y], i) => { const pg = t > a - .3 ? 1 + .12 * Math.max(0, Math.sin(cl((t - a + .3 - i * .13) / .35) * Math.PI)) : 1, w = width(s, 44) + 34; o += G(540 + u * x, y, C(0, 0, 60, WH) + G(0, 0, ICON[k](p.vivid, WH), 1.08), pg) + G(540 + u * x, y + 88, R(-w / 2, -33, w, 66, 16, p.pop) + T(0, 15.5, s, 44, INK), pg); });
    // الفتحة ترمي بطاقة من كل قناة، وتصطفّ في صندوق واحد
    const card = (k: string) => R(-57, -78, 114, 160, 15, WH) + R(-57, -78, 114, 15, 6, p.soft) + G(0, -18, ICON[k](p.vivid, WH), 1.04); let cards = '', fly = '';
    [2, 0, 3, 1, 4].forEach((q, i) => { const k = ['chat', 'web', 'sms', 'mail', 'tele'][q], f = io(t, d - .05 + i * .24 * q1, .4), ex = 540 + u * (q - 2) * 124; if (f <= 0) return; const v = G(lerp(540, ex, f), lerp(Y0 + 259, 1252, f * f) - 40 * Math.sin(f * Math.PI), card(k), lerp(.35, 1, f), (q - 2) * u * 7 * Math.sin(f * Math.PI)); if (f < 1) fly += v; else cards += v; });
    const zz = Math.sin(cl((t - z) / .3) * Math.PI);
    return o + R(172, 1244, 736, 70, 14, p.deep) + cards + fly + G(540, 1332, R(-384, -54, 768, 110, 22, BLUE) + R(-384, -54, 768, 15, 7, WH, 'opacity=".28"') + T(0, 27, S('صندوق واحد', 'One inbox'), 64, WH), 1 + .04 * zz); },

  nametagged: (c) => { const {t, S, p} = c, [a, m, w] = cue(c, ['يتولا|takes', .17], ['محادثة|conversation', .43], ['صاحب|owner', .6]), u = c.en ? 1 : -1, X = (x: number) => 540 - u * (x - 540), go = io(t, w - .1, .3), step = 26 * io(t, w, 1.2), tied = b(t, m, .35), glad = tied > .5 ? 1 : 0, GY = 1388;
    // حديقة وردية: تلّة ومقعد وشجرة، واثنان مرتاحان
    let o = D('M-60 1040 Q300 936 620 976 T1140 1010 V1430 H-60Z', p.soft, 'opacity=".38"') + R(-60, GY - 4, 1200, 60, 0, p.soft);
    o += G(X(446), 990, R(-13, -150, 26, 154, 8, BARK) + C(0, -224, 104, p.soft) + C(-66, -170, 66, p.soft) + C(70, -172, 70, p.soft) + C(26, -250, 48, p.vivid, 'opacity=".25"') + C(-52, -196, 30, p.vivid, 'opacity=".25"'), 1, .8 * sin(t, .25));
    const bx = X(790), chill = t > w ? 'joy' : 'smile', cup = (s: string) => R(-15, -30, 30, 34, 6, s) + P('M15 -22 q14 6 0 16', s, 5) + P(`M-5 -38 q${5 * sin(t, .6)} -8 0 -16 M6 -38 q${-5 * sin(t, .6)} -8 0 -16`, p.deep, 3.6, 'opacity=".5"');
    o += R(bx - 176, 812, 352, 24, 8, WOOD) + R(bx - 176, 848, 352, 24, 8, WOOD) + P(`M${bx - 140} 812 V966 M${bx + 140} 812 V966`, BARK, 14) + fig(bx - 82, 802, .98, t, {set: INK, seat: true, mood: chill, ph: 2, look: .5, A: [12, 0], B: [-30, -95], hB: cup(p.pop)}) + fig(bx + 82, 802, .98, t, {beard: true, set: INK, seat: true, mood: chill, ph: 4, look: -.5, dir: -1, A: [12, 0], B: [-30, -95], hB: cup(WH)}) + R(bx - 180, 884, 360, 18, 6, WOOD);
    // «يتولاها»: مؤشّر ينزل فوق واحد فقط
    const s = 1.6, ox = X(192) + u * step, oy = GY - 166 * s, mk = b(t, a - .1, .4), hold = cl(e(t, w - .32, .28)), bob = 4 * Math.abs(20 * go * sin(t, 1.9)) / 10, px = X(706) + u * step, py = GY - 230;
    o += oval(ox, GY + 2, 122, 17, p.pop, `opacity="${cl(mk).toFixed(2)}"`) + M(px, py, cat(p, t, go, glad), u);
    // الحبل بيده الخلفية، والطوق عليه اسم القسم
    const A = [lerp(8, 62, hold), lerp(0, 34, hold)], q0 = A[0] * Math.PI / 180, q1 = (A[0] + A[1]) * Math.PI / 180, wb = go * 8 * Math.abs(sin(t, 1.9)) * s, hx = ox + u * s * (-44 - 38 * Math.sin(q0) - 42 * Math.sin(q1)), hy = oy - wb + s * (8 + 38 * Math.cos(q0) + 42 * Math.cos(q1)), lx = px + u * 226, ly = py + 92 - bob;
    o += fig(ox, oy, s, t, {scarf: p.deep, set: INK, dir: u, walk: go, mood: mk > .5 ? 'joy' : 'flat', look: mk > .5 ? -.3 * go : -.6, A, ph: 1});
    if (hold > 0) o += PD(`M${hx.toFixed(1)} ${hy.toFixed(1)} C${hx - u * 20} ${hy + 96} ${lx + u * 50} ${ly + 40} ${lx} ${ly}`, INK, 9, hold) + C(hx, hy, 13 * s, SKIN);
    if (mk > 0) o += G(ox, 850 + 7 * sin(t, .9) - 170 * (1 - Math.min(1, mk)) - wb, D('M0 78 L-56 4 A64 64 0 1 1 56 4Z', p.pop) + C(0, -34, 43, WH) + P('M-20 -34 L-5 -18 L22 -49', GREEN, 12), Math.min(1.05, mk));
    const tag = S('الدعم', 'Support'), z = c.en ? 56 : 66, tw = width(tag, z) + 54;
    return o + (tied > 0 ? P(`M${px + u * 34} ${py + 84 - bob} Q${px + u * 140} ${py + 152 - bob} ${lx} ${ly}`, p.pop, 24 * cl(tied)) + G(px + u * 128, py + 118 - bob, C(0, 0, 13, 'none', `stroke="${INK}" stroke-width="7"`) + G(0, 62, R(-tw / 2, -52, tw, 104, 22, p.pop) + R(-tw / 2 + 9, -43, tw - 18, 86, 15, 'none', `stroke="${WH}" stroke-width="5"`) + T(0, z * .34, tag, z, INK)), tied, 4 * sin(t, .9) * (1 + go)) : ''); },

  whisper: (c) => { const {t, S, p} = c, [n, i2, f, z] = cue(c, ['ملاحظة|note', .29], ['محادثة|conversation', .45], ['فريق|sees', .57], ['عميل|customer', .77]), u = c.en ? 1 : -1, TOP = 1010, WX = 540 - u * 328, RX = 540 + u * 328, y = 1020, s = 2.2;
    // فوق الطاولة عالم العميل، وتحتها عالم الفريق
    let o = C(540, 850, 246, p.deep, 'opacity=".5"') + cust(c, 540, 925, 1.96, {mood: t > z - .05 ? 'joy' : 'smile', look: t > z - .05 ? 0 : .5 * sin(t, .3), A: [50, -125], B: [-50, 125], tilt: 2.5 * sin(t, .35)});
    o += R(-60, TOP + 40, 1200, 400, 0, p.light) + R(306, TOP + 88, 468, 262, 20, p.soft, 'opacity=".36"') + R(-60, 1378, 1200, 60, 0, p.deep) + R(-60, TOP, 1200, 44, 0, WOOD) + R(-60, TOP + 44, 1200, 12, 0, BARK);
    const ask = e(t, .35, .4) * (1 - e(t, n + .3, .4)), reach = e(t, i2 - .15, .5), mv = io(t, i2, .6), nx = lerp(540 - u * 96, 540, mv), ny = 1216 + 4 * sin(t, .5);
    o += back(WX, y, s, WH, '', u * 9 * ask) + back(RX, y, s, WH, p.soft, -u * 9 * ask);
    // الورقة تمرّ خلف الظهر، والعميل ما يرى إلا الابتسامة
    const k = b(t, n - .1, .35), hx = lerp(RX - u * 128, nx + u * 118, reach), hy = lerp(1262, ny + 36, reach), sleeve = (sx: number, d: number, x: number, yy: number) => P(`M${sx + d * 92} 1058 C${sx + d * 96} 1160 ${sx + d * 96} 1230 ${x - d * 6} ${yy}`, BLUE, 50), grip = (x: number, yy: number, d: number) => C(x, yy, 31, SKIN) + [-24, -2, 20].map((q) => R(d > 0 ? x : x - 46, yy + q - 8, 46, 18, 9, SKIN)).join('');
    o += sleeve(WX, u, nx - u * 118, ny + 36) + sleeve(RX, -u, hx, hy);
    [WX, RX].forEach((x) => { o += T(x, y + 132, S('الفريق', 'Team'), c.en ? 72 : 66, WH); });
    o += G(nx, ny, R(-106, -96, 224, 210, 6, INK, 'opacity=".16"') + D('M-112 -106 H112 V60 L66 106 H-112Z', p.pop) + D('M112 60 L66 106 V60Z', WH, 'opacity=".6"') + (k > 0 ? G(0, -44, T(0, c.en ? 18 : 14, S('ملاحظة', 'Note'), c.en ? 78 : 66, INK), Math.min(k, 1.06)) + [[22, 150], [56, 96]].map(([yy, w]) => R(c.en ? -78 : 78 - w * cl((t - n - .15) * 2.4), yy - 6, w * cl((t - n - .15) * 2.4), 14, 7, INK, 'opacity=".4"')).join('') : T(0, 46, S('؟', '?'), 140, INK)), 1 + .05 * Math.sin(cl((t - i2 - .5) / .3) * Math.PI), -5 * u + 2 * sin(t, .4));
    o += grip(nx - u * 122, ny + 36, u) + grip(hx, hy, -u);
    const eye = (x: number, yy: number, q: number, open: boolean, r = 1) => q <= 0 ? '' : G(x, yy, C(0, 0, 58, open ? WH : INK) + (open ? D('M-40 0 Q0 -42 40 0 Q0 42 -40 0Z', INK) + C(0, 0, 16, WH) + C(0, 0, 8.5, INK) : P('M-36 -8 Q0 28 36 -8 M-25 9 L-34 22 M0 15 V31 M25 9 L34 22', WH, 7.5)), q * r);
    return o + eye(WX, 694, b(t, f, .4), true) + eye(RX, 694, b(t, f + .15, .4), true) + eye(540, 638, b(t, z, .4), false, .72); },

  savedanswer: (c) => { const {t, S, p} = c, [q0, sv, pk] = cue(c, ['سؤال|question', .02], ['جواب|answer', .43], ['اختار|pick', .63]), u = c.en ? 1 : -1, GY = 1312, W = 352;
    // السؤال نفسه يمرّ على السير مرة بعد مرة؛ وبعد حفظ الجواب ينزل عليه الختم نفسه كل مرة
    const N = Math.max(1, Math.floor((sv - q0 - .25) / .62)), per = .64, st = pk - .12, ph = t < st ? -1 : ((t - st) % per) / per, n = t < st ? 0 : Math.floor((t - st) / per); let mv = 0;
    for (let i = 0; i < N; i++) mv += io(t, q0 + .1 + i * .62, .42);
    if (t >= st) mv += n + io(ph, .5, .46);
    const hit = ph < 0 ? 0 : ph < .22 ? ph / .22 : ph < .32 ? 1 : cl(1 - (ph - .32) / .24), dn = hit * hit * (3 - 2 * hit), word = S('الجواب', 'Answer'), hop = (i: number) => 10 * Math.abs(sin(t, .8, i * .8));
    const ask = (x: number, done: boolean, i: number) => G(x, GY - 134 - (t < sv ? hop(i) : 0), done ? R(-132, -106, 264, 204, 46, WH, `stroke="${p.vivid}" stroke-width="10"`) + D(`M${-u * 78} 94 L${-u * 104} 130 L${-u * 20} 98Z`, p.vivid) + G(0, -6, R(-108, -54, 216, 104, 16, 'none', `stroke="${p.vivid}" stroke-width="8"`) + T(0, c.en ? 17 : 21, word, c.en ? 50 : 64, p.vivid), 1, -6) + check(u * 112, -96, 38, 1) : R(-132, -106, 264, 204, 46, BLUE) + D(`M${-u * 78} 90 L${-u * 104} 130 L${-u * 20} 96Z`, BLUE) + T(0, 42, S('؟', '?'), 152, WH));
    let o = R(-60, GY + 76, 1200, 60, 0, p.soft);
    for (let i = Math.floor(mv) - 2; i < mv + 3; i++) { const slot = i - mv, x = 540 - u * slot * W; if (x < -200 || x > 1280) continue; const j = i - N; o += ask(x, t >= st && j >= 0 && (j < n || (j === n && ph > .24)), i); }
    o += R(-60, GY, 1200, 76, 0, INK) + Array.from({length: 15}, (_, i) => { const x = -100 + ((i * 88 + mv * W) % 1320), q = c.en ? x : 1080 - x; return C(q, GY + 43, 21, BLUE) + C(q, GY + 43, 8, p.pop); }).join('') + R(-60, GY, 1200, 13, 0, p.pop);
    const an = mv * Math.PI, sky = (q: number, s2: string) => G(u * 66 * Math.sin(an) * q, -58 * Math.cos(an) * q, s2, cl(Math.cos(an) * q * 2.4)), night = cl(.5 - Math.cos(an) * 1.6), dome = 'M-104 0 A104 104 0 0 1 104 0Z';
    o += G(540 + u * 362, 812, D(dome, p.soft, `stroke="${INK}" stroke-width="22" stroke-linejoin="round"`) + D(dome, INK, `opacity="${night.toFixed(2)}"`) + [[-62, -30], [58, -34], [30, -82], [-28, -86]].map(([a, d]) => C(a, d, 4.5, WH, `opacity="${night.toFixed(2)}"`)).join('') + sky(1, C(0, 0, 31, p.pop) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => R(-4, -48, 8, 11, 4, p.pop, `transform="rotate(${a})"`)).join('')) + sky(-1, D('M12 -31 A33 33 0 1 0 31 14 A27 27 0 0 1 12 -31Z', WH)) + R(-120, -4, 240, 24, 8, WOOD) + R(-120, 18, 240, 9, 4, BARK));
    const y = 958 + 210 * dn, saved = b(t, sv - .1, .4), jolt = ph > .22 && ph < .34 ? 5 * Math.sin(t * 70) : 0, ray = ph > .22 && ph < .55 ? 1 - (ph - .22) / .33 : 0;
    if (ray > 0) o += [-1, 1].map((q) => P(`M${540 + q * 206} ${GY - 214} l${q * 50} -30 M${540 + q * 214} ${GY - 160} l${q * 60} 0`, p.pop, 14, `opacity="${ray.toFixed(2)}"`)).join('');
    o += `<g transform="translate(${(540 + jolt).toFixed(1)} ${y.toFixed(1)})">` + R(-46, -224, 92, 150, 18, BARK) + C(0, -248, 74, WOOD) + R(-178, -92, 356, 112, 24, INK) + R(-158, 14, 316, 26, 7, p.vivid) + (saved > 0 ? G(0, -36, R(-154, -42, 308, 84, 15, p.pop) + T(0, c.en ? 20 : 22, word, c.en ? 62 : 68, INK), saved) : R(-154, -78, 308, 84, 15, 'none', `stroke="${WH}" stroke-width="5" stroke-dasharray="18 14"`))
      + M(0, -248, P('M66 0 C210 -4 360 -26 700 -34', BLUE, 104) + R(86, -54, 36, 108, 8, WH, 'transform="rotate(-3 100 0)"') + C(26, 2, 64, SKIN) + [-38, -8, 22].map((q) => R(-62, q - 8, 82, 27, 13.5, SKIN, `stroke="${INK}" stroke-opacity=".13" stroke-width="3"`)).join(''), -u) + '</g>';
    return o + (saved > 0 ? check(540 + u * 176, y - 92, 44, b(t, sv + .1, .35)) : ''); },

  doorposter: (c) => { const {t, S, p} = c, [m, d1] = cue(c, ['رسايل|رسائل|messages', .08], ['باب|door', .35]), d = Math.min(d1, m + 1.2), u = c.en ? 1 : -1, op = io(t, d - .4, .7), GY = 1284, mir = (s: string) => M(540, 0, s, u);
    const L: [string, string, number, number][] = [['chat', S('واتساب', 'WhatsApp'), -388, 690], ['web', S('الموقع', 'Website'), -388, 934], ['mail', S('البريد', 'Email'), 388, 634], ['tele', S('تيليجرام', 'Telegram'), 388, 842], ['sms', 'SMS', 388, 1050]];
    let o = wall(0, GY, 0, 1080) + R(0, GY, 1080, 24, 0, p.deep);
    // خمسة أجراس، وكل سلك ينتهي عند الباب نفسه
    L.forEach(([k, s, x0, y], i) => { const s0 = m + i * .2, q = ((t - s0) % 1.6) / .7, r = t < s0 ? .14 : .16 + .84 * Math.exp(-((t - s0) % 1.6) * 2), x = 540 + u * x0, x1 = 540 + u * Math.sign(x0) * 60; o += P(`M${x} ${y - 20} H${x1}`, p.deep, 16) + P(`M${x} ${y - 20} H${x1}`, p.soft, 6) + (t > s0 && q < 1 ? C(lerp(x, 540 + u * Math.sign(x0) * 230, q), y - 20, 12, p.pop) : '') + waves(x, y + 54, .6 * (r - .16)) + G(x, y - 22, gong(p.pop, t, r * .7, 0, G(0, 78, ICON[k](INK, p.pop), .84)), .88) + T(x, y + 146, s, c.en ? 40 : 46, WH); });
    // الباب داخل فقاعة محادثة
    const bub = `M-250 860 C-250 664 -150 586 0 586 C150 586 250 664 250 860 V1200 Q250 1248 202 1248 H176 L232 ${GY + 8} L84 1248 H-202 Q-250 1248 -250 1200Z`, H = 398, Y0 = 1222 - H, th = lerp(0, 102, op) * Math.PI / 180, dep = 376 * Math.sin(th), pk = 1 + dep * .00028, fx = 188 - 376 * Math.cos(th), fy0 = 950 + (Y0 - 950) * pk, fy1 = 950 + 272 * pk;
    const q = (a: number, v: number) => `${lerp(188, fx, a).toFixed(1)} ${lerp(lerp(Y0, fy0, a), lerp(1222, fy1, a), v).toFixed(1)}`, quad = (a0: number, v0: number, a1: number, v1: number, f: string, x2 = '') => D(`M${q(a0, v0)} L${q(a1, v0)} L${q(a1, v1)} L${q(a0, v1)}Z`, f, x2);
    let g = D(bub, p.deep, 'transform="translate(0 16)"') + D(bub, WH) + G(0, 1222, D(arch(436, 604), INK) + G(0, -418, D(arch(300, 150), p.pop) + [-1, 0, 1].map((i) => C(i * 54, -56 - 9 * Math.max(0, sin(t, .8, -i * .9)), 17, INK)).join('')));
    g += R(-188, Y0, 376, H, 4, WH) + R(-188, Y0, 376, H, 4, p.pop, 'opacity=".42"') + D('M-188 1222 L-128 1150 H128 L188 1222Z', p.soft);
    g += fig(80, 1212 - 166 * 1.3, 1.3, t, {set: INK, dir: -1, mood: 'joy', ph: 1, B: [-56, -24], A: [150, 26 + 9 * sin(t, 1.3)]});
    g += quad(0, 0, 1, 1, op > .82 ? INK : BLUE) + quad(.06, .03, .94, .97, BLUE) + [[.14, .07, .46, .42], [.54, .07, .86, .42], [.14, .56, .46, .93], [.54, .56, .86, .93]].map(([a, v, a1, v1]) => quad(a, v, a1, v1, INK, 'opacity=".3"')).join('') + quad(.3, .455, .7, .515, INK) + `<g transform="translate(${q(.91, .49)})">` + C(0, 0, 11, p.pop) + '</g>';
    g += D('M-188 1222 H188 L204 1248 H-204Z', p.soft, `opacity="${(.5 * op).toFixed(2)}"`) + M(-366, 1284 - 230 * .4, cat(p, t, 0, op > .6 ? 1 : 0, WH, p.soft, p.vivid) + P('M34 84 Q140 152 226 92', p.pop, 26) + C(136, 134, 24, p.pop, `stroke="${INK}" stroke-width="8"`), .4);
    // العميل نفسه من أول مشهد
    g += cust(c, -104, 1246 - 166 * 1.46, 1.46, {look: .5, mood: op > .6 ? 'joy' : 'smile', ph: 0, B: [lerp(-8, -52, op), lerp(0, -28, op)], A: [-26, -78], hA: R(-24, -40, 48, 80, 10, INK, `stroke="${WH}" stroke-width="5"`) + R(-15, -28, 30, 22, 7, p.vivid) + R(-15, 0, 22, 14, 5, p.soft)});
    return o + mir(g); },
};
