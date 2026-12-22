/* هيئة دليفري سوريا: الكادر وجه كرتونة. العنوان على شريط لاصق يُسحب من حافة الشاشة، والرسمة مطبوعة على الكرتون،
   وتحتها ملصق الشحن: خانة المنطوق، ثم باركود يمشي عليه المندوب مع تقدّم الفيلم حتى يصل إلى الشعار، والرابط سطر الباركود. */
import {type Skin, type Shot, W, R, T, TL, TR, G, clip, place, mark, mix, stores, storesWide} from '../skin';
import {C, D, P, cl, io, lerp, sin, fit, width} from '../kit';
const WH = '#FFFFFF', KRAFT = '#F2D3A0', INK = '#1B1410', WOOD = '#D9A25E', GOLD = '#F2B233', SKIN = '#F2C79A';
const f1 = (v: number) => +v.toFixed(1);
/** ألوان كل كرتونة: لون شريطها وكلامه، وحبر ما طُبع على الكرتون نفسه. */
const look = (s: Shot) => s.tone === 'light' ? {tape: s.p.vivid, on: s.p.ink, print: '#C28842'} : s.tone === 'deep' ? {tape: s.p.vivid, on: s.p.ink, print: s.p.vivid} : {tape: s.p.ink, on: WH, print: s.p.deep};

/* ── الشريط اللاصق ── */
/** مسار شريط طرفه الأيسر مقصوص على أسنان البكرة. */
const strip = (x1: number, x2: number, y: number, h: number, dip = 13, pitch = 21) => { const n = Math.max(2, Math.round(h / pitch)), q = h / n / 2; return `M${f1(x2)} ${f1(y)} H${f1(x1)} ` + Array.from({length: n}, (_, i) => `L${f1(x1 - dip)} ${f1(y + (2 * i + 1) * q)} L${f1(x1)} ${f1(y + (2 * i + 2) * q)}`).join(' ') + ` H${f1(x2)}Z`; };
const tape = (x1: number, x2: number, y: number, h: number, f: string) => { const d = strip(x1, x2, y, h); return D(d, INK, 'opacity=".2" transform="translate(0 9)"') + D(d, f) + R(f1(x1), f1(y + h * .055), f1(x2 - x1), f1(h * .05), 0, WH, 'opacity=".15"'); };
/** نصّ على شريط لا يظهر منه إلا ما وصله السحب. */
const taped = (x: number, y: number, h: number, q: number, f: string, txt: string) => tape(x, 1160, y, h, f) + (q < 1 ? clip(`<path d="${strip(x, 1160, y, h)}"/>`, txt) : txt);

/* ── الباركود والمندوب ── */
const BARS = [3, 1, 2, 1, 1, 3, 1, 1, 4, 1, 1, 2, 2, 1, 1, 1, 3, 2, 1, 1, 1, 4, 1, 2, 2, 1, 3, 1, 1, 1, 2, 1, 1, 3, 1, 2, 4, 1, 1, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 1, 1, 2, 1, 1, 4, 1, 2, 1, 3], SUM = BARS.reduce((a, v) => a + v, 0);
/** باركود زخرفي: ما قطعه المندوب منه صار بلون العلامة. */
const barcode = (x: number, y: number, w: number, h: number, at: number, ink: string, hot: string) => { const u = w / SUM, d = ['', '']; let q = x; BARS.forEach((v, i) => { const z = v * u; if (i % 2 === 0) d[q + z / 2 > at ? 1 : 0] += `M${f1(q)} ${f1(y)}h${f1(z)}v${f1(h)}h-${f1(z)}z`; q += z; }); return (d[0] && D(d[0], ink)) + (d[1] && D(d[1], hot)); };
/** مندوب على موتوره، وجهه لليسار. المرساة على الأرض بين العجلتين، وطوله ١٣١. */
const rider = (t: number, ink: string, hot: string, go = 1) => { const a = -t * 9 * go;
  return (go > 0 ? [0, 1, 2].map((i) => { const k = (t * 1.6 + i * .37) % 1; return R(f1(84 + 30 * k), -86 + i * 28, f1(30 - 16 * k), 6, 3, hot, `opacity="${(.9 * go * (1 - k)).toFixed(2)}"`); }).join('') : '')
    + G(0, f1(-1.6 * go * Math.abs(sin(t, 2.3))), R(30, -106, 46, 46, 5, WOOD) + R(48, -106, 10, 46, 0, KRAFT) + D('M2 -18 C4 -44 16 -52 30 -52 H54 C62 -40 58 -22 50 -16 H6Z', hot) + R(8, -60, 44, 10, 5, ink) + R(-26, -26, 36, 10, 4, hot) + D('M-33 -62 L-20 -62 L-8 -18 H-24Z', hot) + P('M-40 -16 L-27 -64 M-38 -66 H-20', ink, 7)
      + P('M18 -62 L-6 -52 L-8 -30', ink, 13) + D('M28 -58 C34 -82 24 -102 6 -106 C-8 -108 -14 -98 -10 -86 L2 -58Z', ink) + P('M-6 -76 L26 -80', GOLD, 7) + P('M2 -94 L-14 -74 L-28 -68', ink, 11) + C(-29, -68, 5.5, SKIN) + C(-8, -116, 13, SKIN) + P('M-19 -110 H-9', ink, 5) + D('M-23 -117 A16 16 0 0 1 8 -117Z', GOLD) + P('M-28 -118 H-16', GOLD, 5))
    + [-40, 38].map((x) => C(x, -14, 14, ink) + C(x, -14, 7.5, WH) + C(f1(x + 7 * Math.cos(a)), f1(-14 + 7 * Math.sin(a)), 3, ink)).join(''); };

/* ── الكرتونة ── */
const MARKS: ((c: string) => string)[] = [
  (c) => P('M-38 48 H38 M-17 38 V-30 M17 38 V-30', c, 9) + D('M-17 -54 L-35 -22 H1Z M17 -54 L-1 -22 H35Z', c),
  (c) => D('M-28 -52 H28 C30 -16 20 6 5 11 V40 H22 V50 H-22 V40 H-5 V11 C-20 6 -30 -16 -28 -52Z', c),
  (c) => D('M-50 -6 C-48 -64 48 -64 50 -6 C39 -18 26 -18 17 -6 C9 -18 -9 -18 -17 -6 C-26 -18 -39 -18 -50 -6Z', c) + P('M0 -12 V34 q0 15 14 15 q13 0 13 -13', c, 8),
  (c) => R(-26, -50, 52, 46, 3, c) + P('M-50 -8 V22 q0 8 7 13 L-22 48 M50 -8 V22 q0 8 -7 13 L22 48 M-38 6 L-24 22 M38 6 L24 22', c, 10),
];
const carton = (s: Shot, c: string) => { const film = s.H === 1920, h = film ? 96 : 0, drop = strip(-150, 0, 0, 170);
  return R(0, 0, W, s.H, 0, s.bg) + (film ? R(0, 0, W, h, 0, WH, 'opacity=".13"') + R(0, h - 4, W, 4, 0, c, 'opacity=".55"') + `<g transform="translate(455 0) rotate(-90)" opacity=".3">${D(drop, WH)}</g>` : '')
    + (film ? `<g opacity=".7">${MARKS.map((m, i) => G(896 - i * 238, 1770, m(c), 1.12)).join('')}</g>` : ''); };

/* ── العنوان ── */
const pull = (s: Shot, i: number) => (s.kind === 'film' && s.i ? io(s.t, .12 + i * .1, .42) : 1) * (1 - io(s.off, 0, .3));
/** سطر أم سطران؟ والعنوان بسطرين تنزل رسمته حتى لا يلامسها الشريط. */
const twoRows = (s: Shot, big: number) => s.title.includes('\n') || fit(s.title, 880, big, 2, 800).rows.length > 1;
/** كل سطر على شريطه: يبدأ من حافة الشاشة وينتهي مقصوصاً بعد آخر حرف. least أقصر شريط مقبول. */
function title(s: Shot, top: number, bot: number, big: number, solo = 150, least = 0) {
  const k = look(s), whole = s.title.replace('\n', ' '), L = least && 900 / width(whole, 100, 800) * 100 >= 108 ? [whole] : s.title.split('\n'), f = L.length > 1 ? {rows: L, z: Math.min(big, (bot - top - 10 * L.length) / L.length / 1.46, ...L.map((r) => 880 / width(r, 100, 800) * 100))} : fit(s.title, 880, big, 2, 800), one = f.rows.length === 1, z = f1(one ? Math.min(solo, 900 / width(f.rows[0], 100, 800) * 100) : f.z), h = z * 1.46, gap = 10, all = f.rows.length * h + (f.rows.length - 1) * gap, y0 = top + (bot - top - all) * (one && s.H === 1920 ? .36 : .5);
  return `<g transform="rotate(1.5 1080 ${f1(y0 + all / 2)})">` + f.rows.map((r, i) => { const q = pull(s, i), y = y0 + i * (h + gap); return q <= 0 ? '' : taped(lerp(1160, Math.min(W - least, 1016 - width(r, z, 800) - 46), q), y, h, q, k.tape, TR(1016, f1(y + h * .685), r, z, k.on, 800)); }).join('') + '</g>';
}

/* ── ملصق الشحن ── */
const paper = (y: number, h: number) => R(44, f1(y + 12), 992, f1(h), 12, INK, 'opacity=".2"') + R(44, f1(y), 992, f1(h), 12, WH) + R(56.5, f1(y + 12.5), 967, f1(h - 25), 4, 'none', `stroke="${INK}" stroke-width="5"`);
/** أسطر المنطوق: كما كسرها الكاتب، وإلا سطران متوازنان. */
const said = (t: string, max: number, z: number) => { const L = t.split('\n'); return L.length > 1 ? {rows: L, z: Math.min(z, ...L.map((r) => max / width(r, 100, 800) * 100))} : fit(t, max, z, 2, 800); };
/** سطر الفعل في الصور ملتصقاً بـx: الدعوة مفرّغة على حبر كما تُطبع خانات الملصق، وبعدها الرابط. */
function foot(s: Shot, x: number, cy: number, max: number, h = 56) {
  const ink = s.p.ink, a = s.cta ? width(s.cta, 38, 800) + 38 : 0, k = Math.min(1, (max - (a && 20)) / (a + width(s.url, 42, 800))), w = a * k;
  return (a ? R(f1(x - w), cy - h / 2, f1(w), h, 5, ink) + T(f1(x - w / 2), f1(cy + 11), s.cta, f1(38 * k), WH, 'middle', 800) : '') + TR(f1(x - (w && w + 20)), cy + 12, s.url, f1(42 * k), ink, 800);
}
/** ملصق الفيلم. off يكبّره إلى بطاقة الختام: الشعار نفسه يصعد من مكانه ثم يكبر في الوسط، والباركود والرابط يكبران بعده. */
function label(s: Shot, y: number, h: number) {
  const o = s.off, k = io(o, .04, .56), up = io(o, .06, .55), kx = io(o, .2, .5), kb = io(o, .32, .46), {tape: tp, on} = look(s), ink = s.p.ink, hot = s.p.vivid, low = y + h, act = s.kind !== 'film' && !!s.cta;
  let out = paper(lerp(y, 158, k), lerp(h, low - 158, k));
  if (s.say && !o) { const g = said(s.say, 860, 60), n = g.rows.length, f = n > 1 ? {rows: g.rows, z: Math.min(g.z, 54)} : g, c = y + (n > 1 ? 100 : 104); out += `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">` + f.rows.map((q, i) => T(540, f1(c + f.z * .27 + (i - (n - 1) / 2) * f.z * 1.34), q, f.z, ink, 'middle', 800)).join('') + '</g>'; }
  const bx = lerp(316, 170, kb), bw = lerp(672, 740, kb), by = lerp(low - 158, s.app ? 1262 : 1300, kb), at = bx + bw * lerp(lerp(.88, .075, cl(s.k)), 0, io(o, .5, .4));
  out += barcode(bx, by, bw, act ? 42 : lerp(58, s.app ? 112 : 124, kb), at, ink, hot) + G(f1(at), f1(by), rider(s.T, ink, hot, 1 - kb), lerp(.7, 1.2, kb)) + (act ? foot(s, 988, low - 72, 672, 54) : T(f1(bx + bw / 2), f1(lerp(low - 54, s.app ? 1462 : 1514, kb)), s.url, f1(lerp(44, 74, kb)), ink, 'middle', 800));
  out += mark(s, lerp(184, 540, kx), lerp(low - 150, 474, up), lerp(188, 440, kx), lerp(200, 468, kx));
  if (o) { out += stores(s, 540, 1540, 86, cl(kb * 2 - 1)); const q = io(o, .46, .5), u = io(o, .36, .3); if (u > 0) out += `<g opacity="${u.toFixed(2)}">${T(540, 842, s.brand, 104, ink, 'middle', 800)}</g>`; if (q > 0 && s.cta) out += taped(lerp(1160, -40, q), 930, 142, q, tp, T(540, 1028, s.cta, 78, on, 'middle', 800)); }
  return out;
}
/** ملصق الصورة: لا زمن فيه، فالباركود عمود على حافة البداية، ثم الكلام وسطر الفعل، والشعار وحده في الطرف. */
function stub(s: Shot, y: number, h: number) {
  const ink = s.p.ink, X = 916, f = said(s.say, 600, 48), two = s.say.includes('\n'), n = f.rows.length, c = y + 84, big = s.app ? 214 : 180;
  return paper(y, h) + `<g transform="translate(1012 ${y + 24}) rotate(90)">${barcode(0, 0, h - 48, 60, 1e5, ink, ink)}</g>`
    + f.rows.map((r, i) => TR(X, f1(c + f.z * .27 + (i - (n - 1) / 2) * f.z * 1.22), r, f.z, ink, i && two ? 600 : 800)).join('') + (s.app ? foot(s, X, y + 186, 596) + stores(s, X - storesWide(68) / 2, y + 270, 68) : foot(s, X, y + h - 58, 596)) + mark(s, 180, y + h / 2, big, 191 / 180 * big);
}
/** رسومات الخطوات المشتركة كحلية وزرقاء: تلبس هنا ألوان المشروع. */
const dress = (svg: string, p: Shot['p']) => { const m: Record<string, string> = {'#0A2846': p.ink, '#1C59A4': p.deep, '#8FB4DC': p.soft, '#DCE7F4': '#FFF3D2', '#7C5CE0': GOLD, '#FF7A59': p.vivid, '#C98A12': GOLD}; return svg.replace(/#[0-9A-Fa-f]{6}/g, (h) => m[h.toUpperCase()] || h); };
/** بوليصة الشرح: كل خطوة محطة على طريق ينزل من فوق، والمندوب في آخره عند الشعار. الخطّ يضيق مع كثرة الخطوات ولا ينزل عن ٣٤. */
function waybill(s: Shot, y: number) {
  const ink = s.p.ink, hot = s.p.vivid, st = s.steps || [], n = st.length || 1, a = y + 24, tot = s.total ? 72 : 0, end = 1034 - tot, h = (end - a) / n, X = 946, m = (i: number) => a + (i + .5) * h, road = `M${X} ${f1(m(0))} V1078 q0 44 -44 44 H296`;
  const line = (t: string, max: number, z: number, w: number) => { const f = width(t, z, w) <= max ? {rows: [t], z} : fit(t, max, z, 1, w); return f.z >= 34 ? f : fit(t, max, 34, 2, w); }, zh = f1(Math.min(52, h * .37)), zs = f1(Math.min(37, Math.max(34, h * .24)));
  const step = (q: NonNullable<Shot['steps']>[number], i: number) => { const c = m(i), H = line(q.h, 580, zh, 800), S = line(q.s, 580, zs, 600), up = S.rows.length > 1 ? S.z * .5 : 0, cell = Math.min(h - 20, 156);
    return (i ? P(`M84 ${f1(c - h / 2)} H880`, '#C28842', 4, 'stroke-dasharray="1 15"') : '') + C(X, f1(c), 40, WH) + C(X, f1(c), 33, hot) + T(X, f1(c + 15), q.n, 44, ink, 'middle', 800) + TR(874, f1(c - H.z * .17 - up), q.h, H.z, ink, 800) + S.rows.map((r, j) => TR(874, f1(c + S.z * 1.2 - up + j * S.z * 1.16), r, S.z, ink, 600)).join('')
      + R(84, f1(c - cell / 2), 184, f1(cell), 10, KRAFT) + dress(q.pic(176, f1(c), f1(cell / 182 * 100) / 100), s.p); };
  const F = line(s.say.replace(/\n/g, ' '), 690, 44, 800), two = F.rows.length > 1;
  return paper(y, 1306 - y) + P(road, ink, 24) + P(road, WH, 4, 'stroke-dasharray="16 18"') + st.map(step).join('')
    + (s.total ? R(84, end - 2, 796, 62, 6, ink) + TR(858, end + 43, s.total[0], 42, WH, 800) + TL(106, end + 43, s.total[1], f1(Math.min(42, 380 / width(s.total[1], 100, 800) * 100)), GOLD, 800) : '')
    + G(420, 1110, rider(3, ink, hot, 0), .62) + F.rows.map((r, i) => TR(986, (two ? 1172 : 1190) + i * 42, r, F.z, ink, 800)).join('') + foot(s, 986, two ? 1256 : 1246, 690, two ? 50 : 56) + mark(s, 172, 1200, 146, 155);
}

function compose(s: Shot) {
  const k = look(s), film = s.H === 1920, o = carton(s, k.print);
  if (s.kind === 'explainer' && s.steps) return o + title(s, 40, 338, 124, 124, 648) + waybill(s, 350);
  const more = s.app ? 78 : 0; if (!film) return o + place(s, 60, 354, 960, 686 - more, {max: 1}) + title(s, 40, 352, 104, 136) + stub(s, 1048 - more, 262 + more);
  const seen = 1 - io(s.off, .28, .36), low = twoRows(s, 110) ? 25 : 0, up = s.kind === 'story' && s.app ? 112 : 0, art = seen > 0 ? place(s, 60, 489 + low, 960, 686 - low - up, {max: .92}) : '';
  return o + (seen < 1 && art ? `<g opacity="${seen.toFixed(2)}">${art}</g>` : art) + (s.off < .3 ? title(s, 170, 498, 110) : '') + label(s, 1196 - up, 426) + (up ? stores(s, 540, 1582, 88) : '');
}

/* ── الانتقال ── شريط بعرض الكرتونة يُسحب من اليمين: قدّامه المشهد القديم ووراءه الكرتونة التالية */
const wipe = (prev: string, next: string, k: number, s: Shot) => {
  const q = k * k * (3 - 2 * k), c = s.p.ink, x = lerp(W + 550, -180, q), a = 150, w = 330, H = s.H, at = (y: number) => x + a * (1 - 2 * y / H), n = Math.round(H / 54), edge = (d: number, dip: number) => Array.from({length: n + 1}, (_, i) => `L${f1(at(i / n * H) - d)} ${f1(i / n * H)}` + (i < n ? ` L${f1(at((i + .5) / n * H) - d - dip)} ${f1((i + .5) / n * H)}` : '')).join(' ');
  const band = (d0: number, d1: number, dip: number, f: string, x2 = '') => D(`M${f1(at(0) - d0)} 0 ${edge(d1, dip)} L${f1(at(H) - d0)} ${H}Z`, f, x2);
  return prev + clip(`<path d="M${f1(at(0))} 0 H${W} V${H} H${f1(at(H))}Z"/>`, next) + band(-22, 0, 0, INK, 'opacity=".2"') + band(0, w + 40, 28, INK, 'opacity=".2"') + band(0, w, 28, c) + band(w * .16, w * .22, 0, s.p.vivid) + band(w * .28, w * .31, 0, s.p.vivid) + band(w * .02, w * .07, 0, mix(c, WH, .22));
};
export default {font: 'Changa', compose, wipe, wipeDur: .6, ground: (_, tone) => tone === 'light' ? {bg: KRAFT} : {}} as Skin;
