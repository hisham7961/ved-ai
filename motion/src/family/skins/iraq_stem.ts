/* هيئة «الساق» لعراق كوزمتكس: خطّ نحاسي واحد من حرف I في الشعار. يبدأ بزهرته جنب أول كلمة في العنوان، وينزل على
   يمين الصفحة، وينحني مرة واحدة فيصير أرض المشهد. لا نافذة ولا جدار: صفحة بلون النغمة، وكل نصّ حبره على محور واحد.
   الزهرة تتفتّح مع تقدّم الفيلم، وبتلاتها تكبر من أسفل الصفحة فتكشف المشهد التالي، وفي الختام تمشي الساق إلى مكانها
   الحقيقي، حرف I، وتكشف بقية الشعار خلفها. في الشرح: رقم كل خطوة برعم على الخطّ نفسه. */
import {type Skin, type Shot, type Tone, W, R, T, place, clip, mark, stores, storesWide, mix, lum, width, withFont} from '../skin';
import {D, cl, e, io, lerp, fit, type Pal} from '../kit';
import {HANG, JOIN, fitPic, icon, keyOf, kufi, pictured, sill, wrap} from './kufi';
const CLEAR = 'Plex', f1 = (n: number) => +n.toFixed(1), AR = /[\u0600-\u06FF]/;
type Step = NonNullable<Shot['steps']>[number]; type Pack = NonNullable<Shot['packs']>[number];

/* ── قياس الحبر ── */
/** كوفام يقرّب الكلمات كثيراً: فراغ زائد بين كل كلمتين بنسبة من حجم الحرف. */
const AIR = .12;
let pen: CanvasRenderingContext2D | null = null; const inks = new Map<string, {w: number; a: number; d: number; l: number; r: number}>();
/** حبر نصّ عند حجم ١٠٠: عرضه، وعلوّه فوق الخطّ وتحته، والفراغ المخفي عن يساره ويمينه. */
const ink = (t: string, font = 'Kufam', w = 700) => { const key = font + w + t; let r = inks.get(key); if (!r) { pen ||= document.createElement('canvas').getContext('2d')!; pen.textAlign = 'left'; pen.direction = AR.test(t) ? 'rtl' : 'ltr'; pen.font = `${w} 100px ${font}`; const m = pen.measureText(t); inks.set(key, r = {w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, l: -m.actualBoundingBoxLeft, r: m.width - m.actualBoundingBoxRight}); } return r; };
const words = (row: string) => { let x = 0; return row.split(' ').map((w) => { const m = ink(w), o = {x, z: x + m.w, a: m.a / 100, d: m.d / 100}; x = o.z + ink(' ').w + 100 * AIR; return o; }); };
type Head = {rows: string[]; z: number; ys: number[]; up: number; down: number};
const heads = new Map<string, Head>();
/** أفضل كسر للعنوان وأكبر حجم داخل عرض max وارتفاع tall: الوقفة أولى بالكسر، بلا كلمة معلّقة ولا يتيمة، ولا سطر يلمس سطراً. */
const head = (text: string, max: number, tall: number, most: number): Head => { const key = [text, max, tall, most].join('|'), hit = heads.get(key); if (hit) return hit; const t = kufi(text), given = t.split('\n'), ws = t.split(' '), sets = given.length > 1 ? [given] : [[t], ...ws.slice(1).map((_, i) => [ws.slice(0, i + 1).join(' '), ws.slice(i + 1).join(' ')])];
  let best: Head = {rows: [t], z: 0, ys: [0], up: 0, down: 0}, v = -1;
  for (const rows of sets) { const q = rows.map(words), wide = q.map((r) => r[r.length - 1].z), most1 = Math.max(...wide), ys = [0]; for (let i = 1; i < q.length; i++) ys.push(ys[i - 1] + Math.max(1.04, ...q[i - 1].flatMap((a) => q[i].filter((b) => a.x < b.z - 4 && b.x < a.z - 4).map((b) => a.d + b.a + .06))));
    const up = Math.max(...q[0].map((r) => r.a)), down = Math.max(...q[q.length - 1].map((r) => r.d)), z = Math.min(most, max / most1 * 100, tall / (up + ys[ys.length - 1] + down));
    const k = z * (rows.length > 1 ? lerp(.7, 1, cl(Math.min(...wide) / most1 / .6)) * (/[،:.؟!]$/.test(rows[0]) ? 1.12 : 1) : .92) * (rows.slice(0, -1).some((r, i) => HANG.test(r) || JOIN(r, rows[i + 1])) ? .7 : 1); if (k > v) { v = k; best = {rows, z, ys, up, down}; } }
  heads.set(key, best); return best; };

/* ── الصفحة ── */
/** SX حافة الساق من جهة المشهد، وAX محور النصّ كله، وEDGE الهامش المقابل. */
const SX = 1004, AX = 924, EDGE = 56, BEND = 118;
type Look = {fg: string; line: string; on: boolean};
const look = (s: Shot): Look => lum(s.bg) < .36 ? {fg: '#FFFFFF', line: s.p.soft, on: true} : {fg: s.p.ink, line: s.p.vivid, on: false};
/** top أعلى العنوان وtall ارتفاعه، وroom أعلى جدار المشهد وfloor أرضه، وsay أول المنطوق وsz حجمه، ثم الشعار فالرابط فالشارتان. */
type Page = {top: number; tall: number; size: number; room: number; floor: number; sz: number; logo: number; lh: number; url: number};
const page = (s: Shot): Page => { const low = s.note ? 92 + wrap(s.note, AX - EDGE).H : 0, g = at(s, low); if (low && g.floor - g.room < 260) throw new Error('التنبيه لا يترك للمشهد مكاناً، اختصره: ' + s.note); return g; };
const at = (s: Shot, low: number): Page => s.kind === 'film' ? {top: 150, tall: 262, size: 156, room: 452, floor: 1104, sz: 58, logo: 1370, lh: 136, url: 1562}
  : s.kind === 'story' ? {top: 150, tall: 262, size: 156, room: 452, floor: 1050 - low, sz: 54, logo: 1301, lh: 104, url: 1462} : {top: EDGE, tall: 236, size: 136, room: 332, floor: 906 - low, sz: 46, logo: 1138, lh: 96, url: 1286};
/** سطر حبره على المحور بفارق صفر: يُطرح منه الفراغ المخفي بجنب حرفه الأول. */
const line = (s: Shot, y: number, t: string, z: number, c: string, w = 700, font = CLEAR, x = AX) => { const m = ink(t, font, w), ar = AR.test(t), gap = font === 'Kufam' ? `word-spacing="${f1(z * AIR)}"` : ''; return withFont(font, () => s.en ? T(f1(W - x - m.l * z / 100), f1(y), t, f1(z), c, ar ? 'end' : 'start', w, gap) : T(f1(x + m.r * z / 100), f1(y), t, f1(z), c, ar ? 'start' : 'end', w, gap)); };
/** ما بين سطري كلام: ١٫٢٨ من الحجم، ويزيد حين ينزل حرف من الأول على حرف طالع من الثاني. */
const pitch = (a: string, b: string, z: number, w = 700) => Math.max(z * 1.28, (ink(a, CLEAR, w).d + ink(b, CLEAR, w).a) * z / 100 - 2);
const flip = (s: Shot, inner: string) => s.en ? `<g transform="matrix(-1 0 0 1 ${W} 0)">${inner}</g>` : inner;

/* ── الساق والزهرة ── */
/** ضربة خطّاط واحدة: تنزل دقيقة، وتثخن عند الانحناءة، ثم تدقّ وهي تصير أرضاً. حافتها الداخلية مستقيمة لأن المشهد يقف عليها، وثخانتها كلها لبرّا. */
const swash = (y0: number, floor: number, x1 = -20, r = BEND) => { const a = 7, b = 13, c = 17, d = 4, k = .6, L = floor - r - y0, M = SX - r - x1;
  return `M${SX} ${f1(y0)}H${SX + a}C${SX + a} ${f1(y0 + L * .5)} ${SX + b} ${f1(floor - r - L * .3)} ${SX + b} ${floor - r}C${SX + b} ${f1(floor - r + (r + c) * k)} ${f1(SX + b - (r + b) * (1 - k))} ${floor + c} ${SX - r} ${floor + c}C${f1(SX - r - M * .45)} ${floor + c} ${f1(x1 + M * .35)} ${floor + d} ${x1} ${floor + d}V${floor}H${SX - r}C${f1(SX - r + r * k)} ${floor} ${SX} ${f1(floor - r * k)} ${SX} ${floor - r}Z`; };
/** ما بين الساق وأرضها: عليه يُقصّ المشهد. */
const nook = (top: number, floor: number, r = BEND) => `M-20 ${top}H${SX}V${floor - r}C${SX} ${f1(floor - r * .4)} ${f1(SX - r * .4)} ${floor} ${SX - r} ${floor}H-20Z`;
/** زهرة الشعار من أصلها عند الصفر: بتلة قائمة وبتلتان على جانبيها. open من برعم مضموم إلى زهرة. */
const MID = 'M0 -18C-10 -28 -16 -38 -16 -46C-16 -54 -8 -64 0 -72C8 -64 16 -54 16 -46C16 -38 10 -28 0 -18Z', SIDE = 'M0 0C1 -24 14 -43 32 -43H43V-32C43 -13 26 0 0 0Z';
const flower = (x: number, y: number, k: number, open: number, c: string, bg: string, w = 7) => { const o = `stroke="${c}" stroke-width="${f1(w / k)}" stroke-linejoin="round"`, a = f1(lerp(-44, 0, open));
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})">` + [1, -1].map((q) => `<g transform="scale(${q} 1) rotate(${a})">${D(SIDE, bg, o)}</g>`).join('') + D(MID, bg, o) + '</g>'; };
const FK = .94, root = (g: {top: number}) => g.top + 72 * FK + 4;
/** رقم الخطوة برعم مصمت، أصله على الخطّ. */
const bud = (s: Shot, L: Look, x: number, y: number, n: string, k = 1) => `<g transform="translate(${f1(s.en ? W - x : x)} ${f1(y)}) scale(${k})">${D('M0 0C-20 -8 -33 -21 -33 -40C-33 -58 -15 -72 0 -88C15 -72 33 -58 33 -40C33 -21 20 -8 0 0Z', L.line)}${withFont(CLEAR, () => T(0, -25, n, 44, L.on ? s.p.ink : '#FFFFFF'))}</g>`;

/* ── المشهد ── */
/** للمشهد جدار من صنعه؟ يُقصّ على انحناءة الساق من أعلى room. والمشهد الحرّ واقف على الصفحة بلا سقف. */
const walled = (art: string) => [...art.matchAll(/<rect x="(-?[\d.]+)" y="[-\d.]+" width="([\d.]+)" height="([\d.]+)"/g)].some((m) => +m[1] <= 0 && (+m[2] >= 500 && +m[3] >= 400 || +m[3] >= 700));
/** أرض المشهد خطّ الساق، فما رسمه من خطّ أرض بعرض الشاشة يُشال، وكل عبوة واقفة يصير تحتها ظلّ تلامس فلا تطفو. */
const settle = (s: Shot) => { const low = s.span[1]; return sill(s.art)
  .replace(/<rect x="(\d+)" y="([\d.]+)" width="(\d+)" height="(\d+)"[^>]*\/>/g, (m, x, y, w, h) => +x <= 80 && +w >= 900 && +h <= 24 && +y > low - 40 ? '' : m)
  .replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\(-?0\.00\)"([^>]*)><image href="[^"]*" x="[^"]*" y="-([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, op, up, w, h) => up === h && Math.abs(+y - low) < 24 ? `<g${op}><ellipse cx="${x}" cy="${f1(+y - 4)}" rx="${f1(+w * .46)}" ry="12" fill="${s.p.ink}" opacity=".26"/></g>${m}` : m); };
/** عبوة تقف على أضيق من عرضها، كالأنبوب على غطائه: نصيب قاعدتها من عرض صورتها. */
const FOOT: Record<string, number> = {'medee-hydra': .64};
const pack = (s: Shot, q: Pack, x: number, y: number, h: number) => `<ellipse cx="${f1(x)}" cy="${f1(y - 3)}" rx="${f1(q.ratio * h * .485 * (FOOT[q.key] || 1))}" ry="11" fill="${s.p.ink}" opacity=".3"/>` + q.draw(x, y, h);

/* ── الكلام ── */
const title = (s: Shot, L: Look, g: Page) => { const h = head(s.title, AX - EDGE, g.tall, g.size); return h.rows.map((t, i) => { const q = s.kind === 'film' && s.i ? e(s.t, .06 + i * .08, .4) : 1; return q <= 0 ? '' : `<g opacity="${q.toFixed(3)}">${line(s, g.top + (h.up + h.ys[i]) * h.z + (1 - q) * 30, t, h.z, L.fg, 700, 'Kufam')}</g>`; }).join(''); };
/** سطور بخطّ واضح تبدأ من y (أعلى الحبر): كما كسرها الكاتب، وإلا سطر واحد ما دام يُقرأ. bottom خطّ آخر سطر. */
const talk = (s: Shot, y: number, t: string, z: number, c: string, w = 700, lines = 2, max = AX - EDGE) => withFont(CLEAR, () => { const L = t.split('\n'), f = L.length > 1 ? {rows: L, z: Math.min(z, ...L.map((r) => max / width(r, 100, w) * 100))} : fit(t, max, z, lines, w), ys = [y + f.z * .74]; f.rows.slice(1).forEach((r, i) => ys.push(ys[i] + pitch(f.rows[i], r, f.z, w)));
  return {bottom: ys[ys.length - 1], svg: f.rows.map((r, i) => line(s, ys[i], r, f.z, c, w)).join('')}; });
/** التنبيه عريض على المحور نفسه، وفراغه وحده يفصله. يزيد سطراً ولا يصغر. y خطّ أول سطر. */
const notice = (s: Shot, L: Look, y: number) => { const q = wrap(s.note!, AX - EDGE); return `<g data-note="1">${q.rows.map((r, i) => line(s, y + i * q.lead, r, q.z, L.fg)).join('')}</g>`; };
const logo = (s: Shot, L: Look, y: number, h: number) => { const w = h * s.ratio; return mark(s, s.en ? W - AX + w / 2 : AX - w / 2, y + h / 2, w, h, L.on); };

/* ── الختام ── الشعار والدعوة والرابط والشارتان كتلة واحدة بين حافتين. ونسب I والزهرة مقيسة من ملف الشعار (٩٠٠ وحدة)، ومنه نحاس الحرف نفسه:
   به تنتهي الساق على الأرضية الفاتحة، فلا يُرى فرق حين يحلّ الشعار محلّها. */
const SIGN = {w: 640, x: 220, y: 424}, LOGO = {w: 900, cx: 45.6, bar: 49, root: 71, top: 86, foot: 432, ink: '#B97B57'};
function sign(s: Shot, L: Look, g: Page) {
  const {w, x, y} = SIGN, q = w / LOGO.w, h = w / s.ratio, m = io(s.off, .16, .52), done = e(s.off, .66, .14), y0 = lerp(root(g), y + LOGO.root * q, m), a = lerp(9, LOGO.bar * q, m), top = lerp(root(g) - 2, y + LOGO.top * q, m), foot = lerp(g.floor - BEND, y + LOGO.foot * q, m), c = mix(L.line, L.on ? '#FFFFFF' : LOGO.ink, m), at = (v: number) => mark(s, x + w / 2, y + h / 2, w, h, L.on, v);
  const cx = lerp(s.en ? W - SX - 5 : SX + 5, x + LOGO.cx * q, m), seen = (s.en ? R(f1(cx), 0, f1((x + w - cx) * m), s.H, 0, '#000') : R(f1(cx), 0, W, s.H, 0, '#000'))
    + (m > .8 ? R(x, f1(y + (LOGO.foot + 8) * q), w, s.H, 0, '#000') : '');   // السطر الصغير تحت الحروف كلمة كاملة من أول ما يُقرأ
  const row = (y: number, t: string, k: number, wt: number, font: string) => { const n = ink(t, font, wt), sp = font === CLEAR ? 0 : AIR * (t.split(' ').length - 1), z = w / ((n.w - n.l - n.r) / 100 + sp); return k <= 0 ? '' : `<g opacity="${k.toFixed(3)}">${line(s, y + (1 - k) * 26, t, z, L.fg, wt, font, s.en ? W - x : x + w)}</g>`; };
  return (done < 1 ? clip(seen, at(1)) + R(f1(cx - a / 2), f1(top), f1(a), f1(foot - top), 0, c) + R(f1(cx - 2.5 * q), f1(y0 - 2), f1(5 * q), f1(top - y0 + 4), 0, c) + flower(cx, y0, lerp(FK, q, m), 1, c, s.bg, lerp(7, 5 * q, m)) : '') + (done > 0 ? at(done) : '')
    + row(y + h + 150, kufi(s.cta), e(s.off, .5, .34), 700, 'Kufam') + row(y + h + 256, s.url, e(s.off, .58, .34), 700, CLEAR) + stores(s, x + w / 2, y + h + 368, w / storesWide(1), e(s.off, .66, .34)); }

/* ── الشرح ── */
/** العبوات الواقفة: ما ذُكر في packs، وما سمّته خطوة رسمةً لها. */
const packs = (s: Shot): Pack[] => (s.steps || []).reduce<Pack[]>((all, q) => { const [, key, w, h] = /data-pack="([^"]+)"[^]*? width="([\d.]+)" height="([\d.]+)"/.exec(icon(q)) || []; return key && !all.some((a) => a.key === key) ? [...all, {key, ratio: +w / +h, draw: (x, y, tall) => q.pic(x, y - tall / 2, tall / +h)}] : all; }, [...(s.packs || [])]);
/** كلام الخطوات بمقاس واحد: الاسم سطر، وسطره سطر أو سطران. */
const copy = (st: Step[], max: number, z1: number, z2: number, lines = 2) => withFont(CLEAR, () => { const a = Math.min(z1, ...st.map((q) => max / width(q.h, 100) * 100)), S = st.map((q) => fit(q.s, max, z2, lines, 500)), b = Math.min(...S.map((q) => q.z)); return {a, b, rows: S.map((q) => q.rows), H: S.map((q) => a * 1.02 + b * (.42 + q.rows.length * 1.24))}; });
type Copy = ReturnType<typeof copy>;
const put = (s: Shot, L: Look, c: Copy, i: number, y: number, x: number) => line(s, y + c.a * .74, s.steps![i].h, c.a, L.fg, 700, CLEAR, x) + c.rows[i].map((r, j) => line(s, y + c.a * 1.02 + c.b * (1.18 + j * 1.24), r, c.b, L.fg, 500, CLEAR, x)).join('');
/** عبوة لكل خطوة: تقف العبوات صفّاً على أرض الساق، ورقم كل واحدة برعم يمينها لا يغطّيها وفوقه رسمة خطوته إن وُجدت، وكلامها تحتها. */
const array = (s: Shot, L: Look, list: Pack[], top: number, end: number) => { const n = list.length, cw = (AX - EDGE + 24) / n, z = .84, pics = pictured(s.steps!), pw = Math.min(150, cw * .38), side = pics ? pw + 16 : 66 * z + 12, c = copy(s.steps!, cw - 24, 54, 40), floor = f1(end - Math.max(...c.H) - 54), h = Math.min(floor - top, ...list.map((q) => (cw - 24 - side) / q.ratio)), X = (x: number) => s.en ? W - x : x, b = pics ? pw / 2 : 33 * z;
  if (floor - top < 200 || c.b < 34) throw tight(s);
  return {floor, svg: list.map((q, i) => pack(s, q, X(AX - i * cw - side - (cw - 24 - side) / 2), floor, h) + (pics ? fitPic(s.steps![i], X(AX - i * cw - b), floor - 88 * z - 30 - pw / 2, pw, pw) : '') + put(s, L, c, i, floor + 54, AX - i * cw)).join(''), over: s.steps!.map((q, i) => bud(s, L, AX - i * cw - b, floor + 4, q.n, z)).join('')}; };
/** رسمات الخطوات فيها أبيض يضيع على الورق الفاتح: عليه وحده تجلس الرسمة على قرص بلون الساق الفاتح. */
const seat = (s: Shot, L: Look, q: Step, x: number, y: number, w: number, h: number, up?: number) => { const d = Math.min(w, h); return L.on ? fitPic(q, x, y, w, h, up) : `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(d / 2)}" fill="${s.p.soft}"/>` + fitPic(q, x, y, d * .74, d * .74, up); };
const tight = (s: Shot) => new Error('الشرح لا يتّسع، خفّف خطواته أو عبواته أو كلامه: ' + s.steps!.map((q) => q.h).join('، '));
/** الخطوات على الساق: كل رقم برعم على الخطّ وبجنبه رسمة الخطوة ثم كلامها، والعبوة البطلة واقفة على الأرض وسط ما بقي يسارها. وبلا عبوة تقف هناك رسمات الخطوات.
    يُجرَّب الأوسع للعبوة والرسمة أولاً، ثم يضيقان قبل أن يصغر الكلام عمّا يُقرأ. */
const climb = (s: Shot, L: Look, list: Pack[], top: number, floor: number) => { const st = s.steps!, n = st.length, gap = 28, sum = list.reduce((a, q) => a + q.ratio, 0), air = gap * (list.length - 1), tall = floor - top, step = (tall - 40) / n, mini = list.length > 0 && pictured(st), alone = !list.length && st.every(icon);
  const plan = (side0: number, pw: number, k: number, lines: number) => { const side = list.length ? Math.min(side0, sum * tall + air) : side0, max = AX - EDGE - (side ? side + 48 : 0) - (pw ? pw + 22 : 0), c = copy(st, max, 60 * k, Math.max(35, 44 * k), lines); return {side, pw, max, c, h: list.length ? Math.min(tall, (side - air) / sum) : 0, ok: max > 180 && c.a >= 36 && c.b >= 34 && Math.max(...c.H) <= step - 18}; };
  const sizes = list.length ? [...(list.length > 1 ? [470, 400] : []), 340, 290, 240, 190] : [alone ? 210 : 0], icons = mini ? [118, 96, 78] : [0], all = sizes.flatMap((a) => [1, 2].flatMap((lines) => icons.flatMap((b) => [1, .92, .84, .76, .68].map((k) => [a, b, k, lines])))); let best: ReturnType<typeof plan> | null = null;
  for (const [a, b, k, lines] of all) { const q = plan(a, b, k, lines); if (q.ok) { best = q; break; } } if (!best) throw tight(s); const {side, pw, c, h} = best, tx = AX - (pw ? pw + 22 : 0), X = (x: number) => s.en ? W - x : x;
  const wide = withFont(CLEAR, () => Math.max(...st.map((q, i) => Math.max(width(q.h, c.a), ...c.rows[i].map((r) => width(r, c.b, 500)))))), mid = Math.max(EDGE + side / 2, (EDGE + tx - wide - 24) / 2); let u = mid - (sum * h + air) / 2;
  return {floor, svg: list.map((q) => { const w = q.ratio * h, at = u + w / 2; u += w + gap; return pack(s, q, X(at), floor, h); }).join('') + st.map((q, i) => { const y = top + step * (i + .5); return (alone ? seat(s, L, q, X(mid), y, 200, step - 24, 1.25) : pw ? seat(s, L, q, X(AX - pw / 2), y, pw, Math.min(pw, step - 16)) : '') + put(s, L, c, i, y - c.H[i] / 2, tx); }).join(''), over: st.map((q, i) => bud(s, L, SX + 6, top + step * (i + .5) + 44, q.n)).join('')}; };
function explainer(s: Shot, L: Look, bg: string) {
  const g = {top: EDGE, tall: 214, size: 124, room: 0, floor: 0, sz: 40, logo: 1148, lh: 84, url: 1286}, foot = logo(s, L, g.logo, g.lh) + line(s, g.url, s.url, 40, L.fg, 500);
  if (!s.steps?.length) return R(0, 0, W, 1160, 0, bg) + s.art + flip(s, R(0, 1160, W, 4, 0, L.line)) + foot + (s.say ? line(s, 1262, s.say, 38, L.fg, 700, CLEAR, AX - 180) : '');
  const h = head(s.title, AX - EDGE, g.tall, g.size), y = g.top + (h.up + h.ys[h.ys.length - 1] + h.down) * h.z, sub = s.say ? talk(s, y + 24, s.say.replace(/\n/g, ' '), g.sz, L.fg, 500, 1) : {bottom: y, svg: ''}, top = sub.bottom + 48, foot1 = g.logo - 60 - (s.note ? wrap(s.note, AX - EDGE).H : 0), foot0 = s.note ? foot1 - 66 : foot1, end = s.total ? foot0 - 54 : s.note ? foot1 - 54 : g.logo - 56, list = packs(s), sum = s.total?.filter(Boolean).join('  ') || '', b = list.length > 1 && list.length === s.steps.length ? array(s, L, list, top, end) : climb(s, L, list, top, end - 20);
  return flip(s, D(swash(root(g), b.floor), L.line)) + b.svg + b.over + flip(s, flower(SX + 4, root(g), FK, 1, L.line, s.bg)) + title(s, L, g) + sub.svg + (s.note ? notice(s, L, foot1) : '') + (sum ? line(s, foot0, sum, Math.min(44, (AX - EDGE) / ink(sum, CLEAR).w * 100), L.fg) : '') + foot; }

/** الورق بنغمته دائماً. ولون الخلفية الذي تطلبه المواصفة يلوّن المشهد وحده، في الفراغ الذي بين الساق وأرضها. */
function compose(own: Shot) {
  const s = {...own, bg: ground(own.p, own.tone).bg}, tinted = own.bg !== s.bg, L = look(s), g = page(s), off = s.off, paper = R(0, 0, W, s.H, 0, s.bg); if (s.kind === 'explainer') return paper + explainer(s, L, own.bg);
  const gone = 1 - cl(off / .2), fade = (x: string) => gone >= 1 ? x : `<g opacity="${gone.toFixed(3)}">${x}</g>`, full = tinted || walled(s.art), film = s.kind === 'film', open = film ? lerp(.2, 1, s.k) : 1;
  const stem = D(swash(root(g), g.floor), L.line), bloom = flower(SX + 4, root(g), FK, open, L.line, s.bg), art = clip(`<path d="${nook(full ? g.room : 0, g.floor)}"${s.en ? ` transform="matrix(-1 0 0 1 ${W} 0)"` : ''}/>`, (tinted ? R(0, g.room, W, g.floor - g.room, 0, own.bg) : '') + place({...own, art: settle(own)}, s.en ? W - SX + 24 : 40, g.room + 26, SX - 64, g.floor - g.room - 24, {max: .87, bleed: full}));
  if (off >= .2) return paper + sign(s, L, g);
  let o = paper + fade(art) + flip(s, off ? clip(R(f1(lerp(-20, SX - 1, io(off, 0, .2))), 0, W, s.H, 0, '#000'), stem) + bloom : stem + bloom) + fade(INK[0] + title(s, L, g) + INK[1] + logo(s, L, g.logo, g.lh) + line(s, g.url, s.url, s.kind === 'story' ? 42 : 40, L.fg, 500));
  if (s.say) { const t = talk(s, g.floor + (film ? 74 : 62), s.say, g.sz, L.fg); o += INK[0] + `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${t.svg}</g>` + INK[1] + (s.note ? notice(s, L, t.bottom + 92) : ''); }
  if (!film) o += s.kind === 'story' ? stores(s, s.en ? W - AX + storesWide(92) / 2 : AX - storesWide(92) / 2, 1534, 92) : stores(s, s.en ? W - EDGE - storesWide(86) / 2 : EDGE + storesWide(86) / 2, g.logo + g.lh / 2, 86);
  return o;
}

/* ── الانتقال ── ثلاث بتلات كبيرة تطلع من تحت الصفحة وتتفتّح، والمشهد التالي داخلها. وكلام المشهد القديم يذوب في أول ثلثها، فلا يلتقي عنوانان. */
const INK = ['<!--ink-->', '<!--/ink-->'] as const;
const HALF = [[0, 0, -46, -14, -62, -50, -30, -88], [-30, -88, -21, -97, -8, -104, 0, -112]].flatMap((q, j) => Array.from({length: j ? 16 : 48}, (_, i) => { const t = i / (j ? 16 : 48), m = 1 - t; return [0, 1].map((k) => m ** 3 * q[k] + 3 * m * m * t * q[k + 2] + 3 * m * t * t * q[k + 4] + t ** 3 * q[k + 6]); })), RIM = [...HALF, [0, -112], ...HALF.slice(1).reverse().map(([x, y]) => [-x, y])];
/** بتلة بحجم k وميل deg، أصلها تحت الصفحة. ما خرج بعيداً عن الشاشة يُردّ إلى جنبها، فلا يحتاج التصيير لوحة أوسع. */
const petal = (H: number, k: number, deg: number, dip: number) => { const r = deg * Math.PI / 180, c = Math.cos(r) * k, n = Math.sin(r) * k, near = (v: number, to: number) => f1(Math.max(-90, Math.min(to, v))); return 'M' + RIM.map(([x, y]) => `${near(W / 2 + x * c - y * n, W + 90)} ${near(H + dip + x * n + y * c, H + 240)}`).join('L') + 'Z'; };
const wipe = (prev: string, next: string, k: number, s: Shot) => { const t = io(k, 0, 1), K = lerp(4.6, 23.5, t), c = look(s).line, open = lerp(27, 36, t), parts = [-1, 1, 0].map((q) => petal(s.H, K * (q ? .92 : 1), q * open, lerp(530, 180, t))), bye = 1 - cl(k / .3);
  return prev.replace(/<!--ink-->([\s\S]*?)<!--\/ink-->/g, (_, v) => bye <= 0 ? '' : `<g opacity="${bye.toFixed(3)}">${v}</g>`) + parts.map((d) => D(d, c, `stroke="${c}" stroke-width="18" stroke-linejoin="round"`)).join('') + clip(parts.map((d) => `<path d="${d}"/>`).join(''), next); };
const ground = (p: Pal, tone: Tone) => tone === 'light' ? {bg: p.light, ink: p.ink, hi: p.vivid} : tone === 'vivid' ? {bg: p.vivid, ink: '#FFFFFF', hi: p.pop} : {bg: p.ink, ink: '#FFFFFF', hi: p.pop};
export default {arabic: true, font: 'Kufam', artFont: CLEAR, more: [CLEAR], compose, wipe, wipeDur: .62, ground} as Skin;
