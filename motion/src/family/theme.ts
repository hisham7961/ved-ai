/* شاسيه الثيمات: يحمل القياس والقراءة والعقد، والثيم يصف شكله وحده (README.md بجانبه، صفحة واحدة).
   الثيم يكتب صناديق بإحداثيات الصفحة العربية، فالبداية يمين. الشاسيه يقيس الحبر، ويكسر الأسطر، ويعكس الصفحة كلها
   للإنجليزية، ويرتّب الشرح بعبواته وتنبيهه، وينقل الشعار من مكانه إلى بطاقة الختام. ولا يرسم زخرفاً واحداً من عنده. */
import {W, G, T, R, bleed, lum, mark, mix, stores, storesWide, uid, withFont, type Shot, type Skin, type Tone} from './skin';
import {cl, e, io, lerp, type Pal} from './kit';
export {W, G, T, R, clip, grade, halo, hex, lum, mix, noise, stores, storesWide, uid, withFont, type Shot, type Skin, type Tone} from './skin';
export {b, C, cl, D, e, io, lerp, P, PD, shade, sin, type Pal} from './kit';

/* ═══ ما يكتبه الثيم ═══ */
export type Box = {x: number; y: number; w: number; h: number};
/** نصّ في صندوق: يكبر حتى z، ولا يخرج حبره عن الصندوق. a بداية القراءة أو الوسط أو آخرها، وv أعلى الصندوق أو وسطه أو أسفله. */
export type Text = Box & {z: number; /** أصغر حجم قبل أن يزيد سطراً */ least?: number; /** لون، أو لون لكل سطر */ c?: string | string[]; /** لون ما تحته إن لم يكن لون الصفحة: منه يختار الشاسيه لوناً يُقرأ */ under?: string; a?: 'start' | 'middle' | 'end'; v?: 'top' | 'mid' | 'bottom'; lines?: number; lead?: number;
  /** في الختام وحده: متى يظهر، من ٠ إلى ١. وبلا at ينتظر حتى يعبر الشعار مكانه */ at?: number};
/** مكان الشعار أو الشارتين. under لون ما تحت الشعار: منه تُختار نسخته بألوانه أو نسخة اللون الواحد، وon يفرضها. */
export type Seat = Box & {a?: 'start' | 'middle' | 'end'; under?: string; on?: boolean};
/** نافذة الرسم. clip شكل النافذة: مسار d أو عناصر SVG. وبلا clip تأخذ الرسمة عرض الشاشة، ويُقصّ ما فاض فوق الصندوق أو تحته: يُترك له حتى ٢٤ فوق و١٢ تحت ما بقي بينه وبين أقرب كلام أربعون، وspill يفرضهما. وفي الحالين تمتدّ أرض المشهد وخلفيته إلى الحافة، إلا مع bleed: false. shadow لون ظلّ تلامس تحت كل منتج واقف. */
export type Art = Box & {clip?: string; spill?: [number, number]; mid?: boolean; max?: number; pad?: number; bleed?: boolean; shadow?: string};
export type Way = 'rows' | 'cols' | 'grid';
/** منطقة الشرح كلها: الشاسيه يقسمها بين الخطوات والعبوات والخلاصة والتنبيه. way واحد أو أكثر يختار بينها ما يُقرأ أكبر. */
export type Steps = Box & {way?: Way | Way[]; gap?: number; pad?: number; a?: 'start' | 'middle'; pic?: 'start' | 'end' | 'top' | 'none'; num?: 'start' | 'top' | 'none'; /** حجم الرقم من حجم الاسم */ nz?: number;
  z?: number; c?: string; under?: string; /** لون سطر الخطوة ولون رقمها */ soft?: string; nc?: string; /** جهة العبوة الواحدة */ side?: 'start' | 'end'; /** لون ظلّ العبوة، وفراغ يلغيه */ shadow?: string};
export type Page = {title: Text; say: Text; logo: Seat; art?: Art; url?: Text; stores?: Seat; /** التنبيه والخلاصة: لونهما أو صندوقهما. بلا صندوق يأخذان مكانهما من أسفل الشرح أو الرسمة */ note?: Partial<Text>; total?: Partial<Text>; packs?: Box; steps?: Steps};
export type Sign = {logo: Seat; cta: Text; url: Text; stores: Seat & {at?: number}; /** تبقى الرسمة في الختام وتنتقل إلى هذا الصندوق */ art?: Box};
/** نصّ مقيس: صندوق حبره وأسطره. */
export type Ink = Box & {z: number; F: Face; /** المحاذاة على الشاشة: ‏١ يميناً، ‎-١ يساراً، ٠ وسطاً */ side: number; rows: {t: string; x: number; y: number; w: number; r: Row}[]};
export type Cell = Box & {i: number; head: Ink; line: Ink | null; num: Ink | null; pic: Box | null};
export type Stand = {key: string; /** مركز العبوة وأرضها */ x: number; y: number; w: number; h: number};
export type Look<X = unknown> = X & {bg: string; ink: string; hi: string; /** لون الصفحة خارج نافذة الرسم */ page: string; p: Pal; /** أرضية لا يُسمح للشعار بغيرها، أو فراغ */ plate: {bg: string; fg: string; line: string} | null;
  /** لون من اللوحة يُقرأ فوق under بتباين ٤٫٥ على الأقل: أول ما يصلح من want، ثم من ألوان المشروع */ on: (under: string, ...want: string[]) => string};
/** يقيس نصّاً قبل أن تحجز له مكاناً: h هو ارتفاع الصندوق الذي يكفيه بهذا العرض والحجم. */
export type Size = (t: string, box: Partial<Text> & {w: number; z: number}, face?: 'title' | 'say' | 'soft') => Ink;
/** ما قاسه الشاسيه، بإحداثيات الصفحة العربية نفسها: الثيم يرسم تحته وفوقه وهو يعرف أين وقف كل شيء. */
export type Geo = {title: Ink | null; say: Ink | null; note: Ink | null; url: Ink | null; total: (Box & {a: Ink; z: Ink | null}) | null; cta: Ink | null; logo: Box; stores: Box | null; art: (Box & {floor: number; k: number}) | null; cells: Cell[]; packs: Stand[]; /** الصناديق التي أعادتها page، لمن يرسم نافذة أو أرضاً حول واحد منها */ page: Page;
  size: Size; /** نصّ إضافي في صندوق، يُقرأ صحيحاً في اللغتين حتى داخل back وover */ write: (t: string, box: Text, face?: 'title' | 'say' | 'soft') => string};
export type Move = {o: number; x: number; y: number};
/** الإطار مقطّعاً إلى أجزائه لمن يحرّك بعضها وحده في الانتقال. all كله. */
export type Parts = {all: string; base: string; back: string; art: string; over: string; title: string; say: string; note: string; url: string; stores: string; logo: string; steps: string};
export type Def<X extends object = {}> = {
  font: string; more?: string[]; artFont?: string; faces?: Partial<Faces>;
  /** ألوان الثيم من لوحة المشروع. bg لون مستوٍ تحت الرسمة لأن المشاهد ترسم الجفون والفتحات به، وpage لون الصفحة حولها. plate أرضية الشعار الملزمة لبعض العلامات: لوّن بها ما تحته. */
  look?: (p: Pal, tone: Tone, plate: Look['plate']) => X & {bg?: string; ink?: string; hi?: string; page?: string};
  page: (s: Shot, L: Look<X>, size: Size) => Page;
  back?: (s: Shot, L: Look<X>, g: Geo) => string; over?: (s: Shot, L: Look<X>, g: Geo) => string;
  /** يعدّل الرسمة قبل وضعها، كصبغها بـ grade */ paint?: (art: string, s: Shot, L: Look<X>) => string;
  /** دخول سطر العنوان i من n في الفيلم: شفافيته وإزاحته */ enter?: (s: Shot, i: number, n: number) => Partial<Move>;
  /** شرح يرسمه الثيم بيده داخل صندوق steps بدل ترتيب الشاسيه */ steps?: (s: Shot, L: Look<X>, g: Geo, box: Steps) => string;
  sign: (s: Shot, L: Look<X>, size: Size) => Sign; /** أرضية الختام: k من ٠ إلى ١ */ signBack?: (s: Shot, L: Look<X>, k: number, g: Geo) => string;
  wipe?: (a: Parts, b: Parts, k: number, s: Shot, L: Look<X>) => string; wipeDur?: number; melt?: boolean; arabic?: boolean};
export type Theme = Skin & {sheet: (s: Shot) => Geo & {look: Look}};

/* ═══ الخطوط ═══ خطّ كل هوية كما يُكتب: وزنه وفراغ كلماته وما يصلحه. الثيم يذكر اسم الخطّ وحده. */
export type Face = {font: string; wt: number; /** فراغ يُزاد بين الكلمات، من الحجم */ ws?: number; /** تغليظ بحدّ من لون الحرف، من الحجم */ bold?: number; /** أقلّ مسافة بين سطرين، من الحجم */ lead: number; fix?: (t: string) => string};
export type Faces = {title: Face; say: Face; soft: Face; art?: string};
/** الكوفي يركّب السنّ واللام فوق الحاء وأخواتها، فتُقرأ «بخور» بغور. تطويلة بينهما ترجع كل حرف إلى شكله. */
const kufi = (t: string) => t.replace(/([بتثنيپئل][\u064B-\u0652]*)(?=[جحخچ])/g, '$1ـ');
const trio = (font: string, a: number, b: number, c: number): Faces => ({title: {font, wt: a, lead: 1.08}, say: {font, wt: b, lead: 1.3}, soft: {font, wt: c, lead: 1.38}});
const amiri = {font: 'Amiri', wt: 700, ws: -.06, bold: .025, lead: 1.26};
export const FONTS: Record<string, Faces> = {Plex: trio('Plex', 700, 700, 500), Baloo: trio('Baloo', 800, 600, 600), Changa: trio('Changa', 800, 600, 600), Rubik: trio('Rubik', 800, 500, 500), Messiri: trio('Messiri', 700, 700, 500), Readex: trio('Readex', 700, 700, 400), Tajawal: trio('Tajawal', 800, 500, 500), Alexandria: trio('Alexandria', 800, 500, 500),
  Kufam: {...trio('Plex', 700, 700, 500), title: {font: 'Kufam', wt: 700, ws: .12, lead: 1.06, fix: kufi}, art: 'Plex'}, Ruqaa: {title: {font: 'Ruqaa', wt: 700, lead: 1.2}, say: amiri, soft: amiri, art: 'Ruqaa'}};

/* ═══ قياس الحبر ═══ كل قياس مرة واحدة للنصّ نفسه، ثم يُحفظ. */
const store = new Map<string, unknown>();
const memo = <Q,>(k: string, f: () => Q): Q => { const old = store.get(k); if (old !== undefined) return old as Q; if (store.size > 9000) store.clear(); const v = f(); store.set(k, v); return v; };
const AR = /[\u0600-\u06FF]/, CW = 1800, CH = 170, Y0 = 100, X0 = 16;
type Pen = CanvasRenderingContext2D & {wordSpacing: string}; let pen: Pen | null = null;
const hold = (F: Face, t: string, z: number) => { pen ||= Object.assign(document.createElement('canvas'), {width: CW, height: CH}).getContext('2d', {willReadFrequently: true}) as unknown as Pen; pen.font = `${F.wt} ${z}px ${F.font}${F.wt}, ${F.font}`; pen.wordSpacing = `${(F.ws || 0) * z}px`; pen.direction = AR.test(t) ? 'rtl' : 'ltr'; pen.textAlign = 'left'; pen.textBaseline = 'alphabetic'; return pen; };
/** سطر بحجم ١٠٠: عرضه، وأول حبره وآخره من يسار عرضه، وأعلاه وأدناه. */
export type Row = {t: string; w: number; l: number; r: number; up: number; dn: number};
const row = (F: Face, t: string): Row => memo(['r', F.font, F.wt, F.ws, t].join('|'), () => { const m = hold(F, t, 400).measureText(t); return {t, w: m.width / 4, l: -m.actualBoundingBoxLeft / 4, r: m.actualBoundingBoxRight / 4, up: m.actualBoundingBoxAscent / 4, dn: m.actualBoundingBoxDescent / 4}; });
/** حبر السطر عموداً عموداً بنصف الدقة: أعلى نقطة فوق خطّ الكتابة وأدنى نقطة تحته. */
const prof = (F: Face, t: string) => memo(['p', F.font, F.wt, F.ws, t].join('|'), () => { const n = Math.min(CW, Math.ceil(row(F, t).w / 2) + 2 * X0), c = hold(F, t, 50); c.clearRect(0, 0, CW, CH); c.fillStyle = '#000'; c.fillText(t, X0, Y0); const d = c.getImageData(0, 0, n, CH).data, hi = new Float32Array(n).fill(-1e3), lo = new Float32Array(n).fill(-1e3);
  for (let x = 0; x < n; x++) for (let y = 0; y < CH; y++) if (d[(y * n + x) * 4 + 3] > 90) { if (hi[x] < -900) hi[x] = (Y0 - y) * 2; lo[x] = (y + 1 - Y0) * 2; } return {hi, lo, n}; });
/** أقلّ مسافة بين خطّي كتابة سطرين قبل أن يتلامس حبرهما. side: ‏١ متحاذيان يميناً، ‎-١ يساراً، ٠ موسّطان. */
const touch = (A: Face, a: string, za: number, B: Face, b: string, zb: number, side: number) => { const p = row(A, a), q = row(B, b), P1 = prof(A, a), Q1 = prof(B, b), n = Math.min((p.r - p.l) * za, (q.r - q.l) * zb) / 100, at = (r: Row, z: number, x: number) => Math.round((side > 0 ? r.r - x * 100 / z : side < 0 ? r.l + x * 100 / z : (r.l + r.r) / 2 + x * 100 / z) / 2) + X0; let slack = Math.min(A.wt, B.wt) < 700 ? .015 : 0, need = -1e3;
  for (let x = side ? 0 : -n / 2; x <= (side ? n : n / 2); x += Math.max(1, za / 50)) { const i = at(p, za, x), j = at(q, zb, x), m = 3 + Math.round(Math.abs(x) * 100 / za * slack); let v = -1e3, u = -1e3; for (let k = -m; k <= m; k++) { v = Math.max(v, P1.lo[i + k] ?? -1e3); u = Math.max(u, Q1.hi[j + k] ?? -1e3); } if (v > -900 && u > -900) need = Math.max(need, (v * za + u * zb) / 100); } return need; };
/** كلمة تطلب ما بعدها فلا يقف عندها السطر، والوقفة أولى بمكان الكسر. */
const HANG = /(^| )(من|عن|في|على|إلى|عند|يم|بين|قبل|بعد|بلا|لو|إذا|يا|ما|مو|لا|أو|كل|اللي|حتى|the|a|an|of|to|in|on|for|your|my|and|or|with|is|not)$/i, STOP = /[،:.؟!,?]$/, FULL = /[.؟!?] \S/, HALF = /[،:,] \S/, QUOTE = /«[^»]*$|^[^«]*»/;
const split = (w: string[], n: number): string[][] => n === 1 ? [[w.join(' ')]] : w.slice(0, w.length - n + 1).flatMap((_, i) => split(w.slice(i + 1), n - 1).map((r) => [w.slice(0, i + 1).join(' '), ...r]));
const wideOf = (F: Face, L: string[]) => Math.max(...L.map((t) => { const r = row(F, t); return r.r - r.l; }));
/** أحسن كسر إلى n أسطر: سطور متقاربة، بلا كلمة يتيمة ولا معلّقة، ولا جملة تنتهي في وسط سطر، ولا قوس يُفتح في سطر ويُغلق في آخر. */
const breaks = (F: Face, t: string, n: number) => memo(['b', F.font, F.wt, n, t].join('|'), () => { let best: string[] = [t], v = Infinity; const w = t.split(' ').filter(Boolean); if (n > w.length) return {rows: [t], wide: Infinity};
  for (const L of split(w, n)) { const q = L.map((r) => wideOf(F, [r])), wide = Math.max(...q), thin = Math.min(...q) / wide, up = L.slice(0, -1), z = wide * (up.some((r) => HANG.test(r)) ? 1.15 : 1) * (up.length && up.every((r) => STOP.test(r)) ? .86 : 1) * (L.some((r) => FULL.test(r) || QUOTE.test(r)) ? 1.25 : n > 1 && L.some((r) => HALF.test(r)) ? 1.08 : 1) * lerp(1.42, 1, cl(thin / .66)); if (z < v) { v = z; best = L; } } return {rows: best, wide: wideOf(F, best)}; });
const REF = {ar: 'أطلجّي الصبح كلّ', en: 'Ahgpy'}, nominal = (F: Face, en: boolean) => row(F, en ? REF.en : REF.ar);
const turn = (a: Text['a'], en: boolean) => a === 'middle' ? 0 : (a === 'end') === en ? 1 : -1;
/** المسافات بين أسطر نصّ واحد: العنوان يضيق حيث يسمح حبره، والكلام الجاري مسافته واحدة. وصندوقا حبر سطرين لا يتداخلان، ففاحص الصور يقيس الصندوق لا الحرف. */
const leads = (F: Face, L: string[], side: number, base: number, air: number) => { const g = L.slice(1).map((t, i) => Math.max(base, (touch(F, L[i], 100, F, t, 100, side) + air) / 100, (row(F, L[i]).dn + row(F, t).up - (air > 9 ? 9 : 3)) / 100)); return air > 9 ? g.map(() => Math.max(...g)) : g; };
/** يضع أسطراً بحجم معلوم: أول خطّ كتابة y، والمحاذاة بحافة الحبر نفسها فتستقيم كل البدايات على خطّ واحد. */
const stack = (en: boolean, F: Face, L: string[], z: number, b: Box & {a?: Text['a']}, y: number, base: number, air: number): Ink => { const side = turn(b.a, en), gaps = leads(F, L, side, base, air); let at = y;
  const rows = L.map((t, i) => { if (i) at += gaps[i - 1] * z; const r = row(F, t), w = (r.r - r.l) * z / 100; return {t, r, w, y: at, x: b.a === 'middle' ? b.x + (b.w - w) / 2 : b.a === 'end' ? b.x : b.x + b.w - w}; });
  const x = Math.min(...rows.map((o) => o.x)), top = Math.min(...rows.map((o) => o.y - o.r.up * z / 100)); return {F, z, side, rows, x, y: top, w: Math.max(...rows.map((o) => o.x + o.w)) - x, h: Math.max(...rows.map((o) => o.y + o.r.dn * z / 100)) - top}; };
/** نصّ في صندوقه. العنوان يُقاس بحبره ويأخذ أكبر حجم، والمنطوق ثابت الحجم وخطّ الكتابة بين جملة وجملة. */
const seat = (en: boolean, text: string, b: Text, F: Face, big: boolean): Ink => memo(['s', en, big, F.font, F.wt, F.lead, b.x, b.y, b.w, b.h, b.z, b.least, b.a, b.v, b.lines, b.lead, text].join('|'), () => { const t = (F.fix || String)(text.trim()), flat = t.replace(/\s*\n\s*/g, ' '), side = turn(b.a, en), base = b.lead ?? (AR.test(t) ? F.lead : Math.min(F.lead, big ? 1.08 : 1.24)), air = big ? 6 : 13, ref = nominal(F, !AR.test(t)), most = b.lines ?? 2, given = t.split('\n').map((r) => r.trim());
  const gaps = (L: string[]) => leads(F, L, side, base, air).reduce((a, q) => a + q, 0), real = (L: string[]) => (row(F, L[0]).up + row(F, L[L.length - 1]).dn) / 100 + gaps(L), tall = (L: string[]) => big ? real(L) : (Math.max(ref.up, row(F, L[0]).up) + Math.max(ref.dn, row(F, L[L.length - 1]).dn)) / 100 + gaps(L), low = b.least ?? b.z * .85;
  /** الكلام الجاري يحجز ارتفاع خطّه كاملاً فلا يقفز بين جملة وجملة. وإن ضاق به الصندوق حُسب بحبره هو قبل أن يصغر عن أقلّه. */
  const size = (L: string[]) => Math.min(b.z, b.w / wideOf(F, L) * 100, Math.max(b.h / tall(L), Math.min(low, b.h / real(L))));
  const free = Array.from({length: Math.min(most, flat.split(' ').length)}, (_, i) => breaks(F, flat, i + 1).rows).map((L) => ({L, z: size(L)})), top = Math.max(...free.map((q) => q.z)); let pick = given.length > 1 ? {L: given, z: size(given)} : null;
  if (!pick || (pick.z < (b.least ?? b.z * .55) && top > pick.z * 1.12)) pick = big ? free.reduce((a, q) => { const v = (o: typeof q) => o.z * (o.L.length === 1 ? o.z > b.z * .97 ? 1.12 : .9 : o.L.length > 2 ? .93 : 1) * (o.L.length > 1 && STOP.test(o.L[0]) ? 1.12 : 1); return v(q) > v(a) ? q : a; }) : free.find((q) => q.z >= Math.max(top * .96, Math.min(top, b.least ?? 0)))!;
  const {L, z} = pick, h = tall(L) * z, up = (big ? row(F, L[0]).up : ref.up) * z / 100, v = b.v ?? (big ? 'top' : 'mid'), o = stack(en, F, L, z, b, b.y + (v === 'top' ? 0 : v === 'mid' ? (b.h - h) / 2 : b.h - h) + up, base, air), off = o.y < b.y ? b.y - o.y : Math.min(0, b.y + b.h - o.y - o.h);
  return off ? {...o, y: o.y + off, rows: o.rows.map((r) => ({...r, y: r.y + off}))} : o; });
const f1 = (n: number) => +n.toFixed(1);
/** كل سطر يُثبَّت من طرفه المحاذى نفسه، فلا يزيح خطأُ قياسٍ في عرضه حافتَه. */
const draw = (en: boolean, k: Ink | null, c: string | string[], move?: (i: number, n: number) => Partial<Move>) => !k ? '' : withFont(k.F.font, () => k.rows.map((o, i) => { const m = {o: 1, x: 0, y: 0, ...move?.(i, k.rows.length)}, z = k.z / 100, l = (en ? W - o.x - o.w : o.x) + (en ? -m.x : m.x), ar = AR.test(o.t), col = typeof c === 'string' ? c : c[Math.min(i, c.length - 1)]; if (m.o <= .004) return '';
  const x = k.side > 0 ? l + o.w + (o.r.w - o.r.r) * z : k.side < 0 ? l - o.r.l * z : l + o.w / 2 + (o.r.w - o.r.l - o.r.r) / 2 * z, t = T(f1(x), f1(o.y + m.y), o.t, f1(k.z), col, k.side ? (k.side > 0) === ar ? 'start' : 'end' : 'middle', k.F.wt, (k.F.ws ? `word-spacing="${f1(k.F.ws * k.z)}"` : '') + (k.F.bold ? ` stroke="${col}" stroke-width="${f1(k.F.bold * k.z)}" stroke-linejoin="round"` : '')); return m.o < 1 ? `<g opacity="${m.o.toFixed(3)}">${t}</g>` : t; }).join(''));

/* ═══ اللون ═══ */
export const ratio = (a: string, b: string) => { const x = lum(a) + .05, y = lum(b) + .05; return x > y ? x / y : y / x; };
const reader = (p: Pal) => (under: string, ...want: string[]) => { const all = [...want, p.on, p.ink, p.deep, p.light, '#FFFFFF']; return all.find((c) => ratio(c, under) >= 4.5) || all.reduce((a, c) => ratio(c, under) > ratio(a, under) ? c : a); };

/* ═══ الرسمة ═══ */
/** يوقف المنتج على أرض الثيم: خطّ أرض رقيق بعرض المشهد يُشال، وظلّ القدم المصمت يخفّ، وتحت كل صورة منتج واقفة ظلّ تلامس فلا تطفو. */
export const grounded = (art: string, low: number, c: string) => art
  .replace(/<rect x="(\d+)" y="([\d.]+)" width="(\d+)" height="(\d+)"[^>]*\/>/g, (m, x, y, w, h) => +x <= 80 && +w >= 900 && +w < 1080 && +h <= 24 && +y > low - 40 ? '' : m)
  .replace(/<ellipse cx="[\d.-]+" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#\w+"(?=\/>)/g, (m, y, rx, ry) => +y > low - 30 && +ry <= 16 && +rx > 4 * +ry ? m + ' opacity=".3"' : m)
  .replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\(-?0\.00\)"([^>]*)><image href="[^"]*" x="[^"]*" y="-([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, op, up, w, h) => up === h && Math.abs(+y - low) < 24 ? `<g${op}>${foot(+x, +y, +w, c)}</g>${m}` : m);
/** ظلّ تلامس بعرض القاعدة: بيضة مسطّحة بلا ترشيح. */
export const foot = (x: number, y: number, w: number, c: string, op = .24) => c ? `<ellipse cx="${f1(x)}" cy="${f1(y - 5)}" rx="${f1(w * .46)}" ry="${f1(Math.min(13, w * .06))}" fill="${c}" opacity="${op}"/>` : '';
const artBox = (s: Shot, b: Art) => { const [a, z] = s.span, pad = b.pad ?? 0, k = Math.min(b.max ?? 1.2, (b.w - 2 * pad) / 960, (b.h - pad) / (z - a)), floor = b.mid ? b.y + b.h / 2 + (z - a) * k / 2 : b.y + b.h; return {x: b.x + b.w / 2 - 480 * k, y: floor - (z - a) * k, w: 960 * k, h: (z - a) * k, floor, k}; };
/** أرض المشهد وخلفيته تصلان إلى حافة الشاشة أو النافذة مهما صغرت الرسمة: ما مدّه bleed يُكمَل حتى تنتهي الشاشة بمقياسها. */
const reach = (art: string, k: number) => { const v = bleed(art), far = Math.ceil(540 / k) + 20, lo = 540 - far, hi = 540 + far; return far < 850 ? v : v
  .replace(/(<rect\b[^>]*?\bx=")(-?[\d.]+)("[^>]*?\bwidth=")([\d.]+)(")/g, (m, a, x, b, w, c) => { const l = +x, r = l + +w, L = l <= -318 && r >= 1080 ? Math.min(l, lo) : l, Q = r >= 1398 && l < 880 ? Math.max(r, hi) : r; return L === l && Q === r ? m : a + L + b + (Q - L) + c; })
  .replace(/\bd="([^"]*)"/g, (m, d: string) => { const X = [...d.matchAll(/[MH](-?[\d.]+)/g)].map((q) => +q[1]); return X.some((x) => x <= -318) && X.some((x) => x >= 1398) ? `d="${d.replace(/([MH])(-?[\d.]+)/g, (q, c, x) => +x <= -318 ? c + Math.min(+x, lo) : +x >= 1398 ? c + Math.max(+x, hi) : q)}"` : m; }); };
/** كم يطلع من الرسمة فوق صندوقها وتحت أرضها: ما بقي بعد أربعين من أقرب كلام أو شعار، ولا يزيد عن ٢٤ و١٢. */
const slack = (g: Geo, a: Box): [number, number] => { const near = [g.title, g.say, g.note, g.url, g.logo, g.stores].filter((q): q is Box => !!q), end = a.y + a.h; return [cl((a.y - 40 - Math.max(-1e3, ...near.map((q) => q.y + q.h).filter((v) => v <= a.y))) / 24) * 24, cl((Math.min(1e4, ...near.map((q) => q.y).filter((v) => v >= end)) - 40 - end) / 12) * 12]; };
const flipX = `matrix(-1 0 0 1 ${W} 0)`, mirror = (en: boolean, v: string) => v && en ? `<g transform="${flipX}">${v}</g>` : v;
const drawArt = (s: Shot, b: Art, k: {x: number; w: number; floor: number; k: number}, art: string, en: boolean) => { const cx = k.x + k.w / 2, own = `<g transform="translate(${f1(en ? W - cx : cx)} ${f1(k.floor)}) scale(${k.k.toFixed(4)}) translate(-540 ${-s.span[1]})">${b.bleed === false ? art : reach(art, k.k)}</g>`, id = uid('w'), [up, dn] = b.spill!, hole = b.clip || `M-400 ${f1(b.y - up)}H${W + 400}V${f1(Math.max(k.floor, b.y + b.h) + dn)}H-400Z`;
  return `<defs><clipPath id="${id}"${en ? ` transform="${flipX}"` : ''}>${hole.startsWith('<') ? hole : `<path d="${hole}"/>`}</clipPath></defs><g clip-path="url(#${id})">${own}</g>`; };

/* ═══ الشرح ═══ */
type Step = NonNullable<Shot['steps']>[number]; type Pack = NonNullable<Shot['packs']>[number];
/** نقاط على قوس SVG بين نقطتين، ليُعرف أين يصل بطنه لا طرفاه وحدهما. */
const arc = (x1: number, y1: number, [a0, b0, tilt, big, way, x2, y2]: number[]) => { const q = tilt * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), u = c * (x1 - x2) / 2 + s * (y1 - y2) / 2, v = c * (y1 - y2) / 2 - s * (x1 - x2) / 2; if (!a0 || !b0 || (!u && !v)) return []; const grow = Math.max(1, Math.hypot(u / a0, v / b0)), a = a0 * grow, b = b0 * grow, m = (big === way ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - a * a * v * v - b * b * u * u) / (a * a * v * v + b * b * u * u))), cx = m * a * v / b, cy = -m * b * u / a, t0 = Math.atan2((v - cy) / b, (u - cx) / a); let d = Math.atan2((-v - cy) / b, (-u - cx) / a) - t0; if (way && d < 0) d += 2 * Math.PI; if (!way && d > 0) d -= 2 * Math.PI;
  return Array.from({length: 11}, (_, i) => { const t = t0 + d * (i + 1) / 12, X = cx + a * Math.cos(t), Y = cy + b * Math.sin(t); return [c * X - s * Y + (x1 + x2) / 2, s * X + c * Y + (y1 + y2) / 2]; }); };
/** حدود حبر رسمة صغيرة من وسومها، بحدّها المرسوم، فتُكبَّر إلى مقاس مكانها وتقف قاعدتها على أرضه. */
export const bounds = (svg: string) => { const rad = Math.PI / 180; let m = [1, 0, 0, 1, 0, 0], l = 1e9, t = 1e9, r = -1e9, b = -1e9, fat = 0; const deep: number[][] = [], num = (s: string) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number), by = (A: number[], B: number[]) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  const put = (x: number, y: number) => { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5], w = fat * Math.hypot(m[0], m[1]); l = Math.min(l, X - w); r = Math.max(r, X + w); t = Math.min(t, Y - w); b = Math.max(b, Y + w); };
  for (const [, end, tag, at] of svg.replace(/<(defs|clipPath)\b[\s\S]*?<\/\1>/g, '').matchAll(/<(\/?)(g|rect|image|circle|ellipse|path)\b([^>]*)>/g)) { if (end) { m = deep.pop() || m; continue; } const v = (k: string) => +(new RegExp(`\\s${k}="(-?[\\d.]+)`).exec(at)?.[1] ?? 0);
    if (tag === 'g') { deep.push(m); for (const [, k, z] of (/transform="([^"]*)"/.exec(at)?.[1] || '').matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)) { const [p, q] = num(z), w = p * rad; m = by(m, k === 'translate' ? [1, 0, 0, 1, p, q || 0] : k === 'scale' ? [p, 0, 0, q ?? p, 0, 0] : [Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w), 0, 0]); } continue; }
    if (/\s(opacity|fill-opacity)="0?(\.0\d*)?"/.test(at)) continue; fat = /\sstroke="(?!none)/.test(at) ? (v('stroke-width') || 1) / 2 : 0;
    if (tag === 'rect' || tag === 'image') { const x = v('x'), y = v('y'), w = v('width'), h = v('height'); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x + i * w, y + j * h); continue; }
    if (tag !== 'path') { const x = v('cx'), y = v('cy'), rx = v('rx') || v('r'), ry = v('ry') || v('r'); for (let i = 0; i < 8; i++) put(x + rx * Math.cos(i * Math.PI / 4), y + ry * Math.sin(i * Math.PI / 4)); continue; }
    let x = 0, y = 0, x0 = 0, y0 = 0; for (const [, c, z] of (/\sd="([^"]*)"/.exec(at)?.[1] || '').matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) { const n = num(z), u = c.toUpperCase(), k = {M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7}[u] || 0, own = c !== u; if (!k) { x = x0; y = y0; continue; }
      for (let i = 0; i + k <= n.length; i += k) { const ox = own ? x : 0, oy = own ? y : 0, px = x, py = y; if (u === 'H') x = ox + n[i]; else if (u === 'V') y = oy + n[i]; else { x = ox + n[i + k - 2]; y = oy + n[i + k - 1]; } if (u === 'M' && !i) { x0 = x; y0 = y; }
        if (u === 'C') for (const f of [.2, .35, .5, .65, .8]) { const g = 1 - f; put(g ** 3 * px + 3 * g * g * f * (ox + n[i]) + 3 * g * f * f * (ox + n[i + 2]) + f ** 3 * x, g ** 3 * py + 3 * g * g * f * (oy + n[i + 1]) + 3 * g * f * f * (oy + n[i + 3]) + f ** 3 * y); }
        if (u === 'Q') for (const f of [.3, .5, .7]) { const g = 1 - f; put(g * g * px + 2 * g * f * (ox + n[i]) + f * f * x, g * g * py + 2 * g * f * (oy + n[i + 1]) + f * f * y); } if (u === 'A') for (const [X, Y] of arc(px, py, [...n.slice(i, i + 5), x, y])) put(X, Y); put(x, y); } } }
  return r > l ? {l, t, r, b} : {l: -80, t: -80, r: 80, b: 80}; };
/** رسمة الخطوة إن وُجدت: مواصفة بلا أيقونة ترمي خطأ، فالخطوة تبقى نصّاً. */
const picture = (q: Step) => { try { const svg = q.pic(0, 0, 1); return /<(path|rect|circle|ellipse|image)\b/.test(svg) ? {key: /data-pack="([^"]+)"/.exec(svg)?.[1], b: bounds(svg)} : null; } catch { return null; } };
/** عبوة تقف على أضيق من عرضها، كالأنبوب على غطائه: نصيب قاعدتها من عرض صورتها. */
const BASE: Record<string, number> = {'medee-hydra': .64};
/** سلّم أحجام الخطوات: اسمها وسطرها. لا ينزل عمّا يُقرأ على الجوال. */
const SCALE = [[76, 52], [72, 50], [68, 48], [64, 46], [60, 44], [56, 42], [52, 40], [50, 38], [48, 36], [46, 35], [44, 34], [42, 34], [39, 34], [36, 34]];
/** عبوات واقفة على أرض صندوق: مساحاتها متساوية تقريباً مهما اختلفت نسبها، فلا تبتلع العريضة الطويلة. */
const line = (P: Pack[], b: Box, gap = 40): Stand[] => { if (!P.length) return []; const w = (b.w - gap * (P.length - 1)) / P.length, k = Math.min(...P.map((q) => Math.min(b.h, w / q.ratio) * Math.sqrt(q.ratio))); return P.map((q, i) => { const h = Math.min(b.h, k / Math.sqrt(q.ratio)); return {key: q.key, h, w: h * q.ratio, y: b.y + b.h, x: b.x + b.w - w / 2 - i * (w + gap)}; }); };
type Plan = {v: number; cells: Cell[]; packs: Stand[]};
const plan = (s: Shot, o: Steps, F: Faces, own?: Box, slim = false): Plan | null => { const st = s.steps!, n = st.length, en = s.en, a = o.a ?? 'start', gap = o.gap ?? 24, H = F.title, S = F.soft, pics = st.map(picture), icons = pics.some(Boolean) && o.pic !== 'none', some = icons, kept = pics.map((q) => q?.key), hero = (s.packs || []).filter((q) => !kept.includes(q.key)), k = hero.length, want = o.num ?? 'start', nz = o.nz ?? 1.3;
  const up = nominal(H, en), sup = nominal(S, en), nwide = Math.max(...st.map((q) => wideOf(H, [q.n]))), head = (t: string, w: number, z: number) => fold(H, t, w, z, 2), text = (t: string, w: number, z: number) => fold(S, slim ? t.replace(/\s*\n\s*/g, ' ') : t, w, z, 3);
  /** كتلة خطوة: اسمها ثم سطرها، من أعلاها. */
  const block = (q: Step, b: Box, z1: number, z2: number, top: number) => { const A = head(q.h, b.w, z1), B = q.s ? text(q.s, b.w, z2) : []; if (!A || !B) return null; const one = stack(en, H, A, z1, {...b, a}, top + (slim ? row(H, A[0]).up : up.up) * z1 / 100, H.lead, 8), y1 = one.rows[one.rows.length - 1].y; if (!B.length) return {head: one, line: null, low: y1 + up.dn * z1 / 100};
    const two = stack(en, S, B, z2, {...b, a}, y1 + Math.max(z1 * (slim ? .16 : .3) + z2 * (slim ? .92 : .98), touch(H, A[A.length - 1], z1, S, B[0], z2, turn(a, en)) + 10, (row(H, A[A.length - 1]).dn * z1 + row(S, B[0]).up * z2) / 100 - 5), slim ? 1.24 : S.lead, 13); return {head: one, line: two, low: two.rows[two.rows.length - 1].y + (slim ? row(S, B[B.length - 1]).dn : sup.dn) * z2 / 100}; };
  const shape = (B: Box[], z1: number, z2: number, way: Way, pic: NonNullable<Steps['pic']>, mode: NonNullable<Steps['num']>, least = 120, eased = false): Cell[] | null => { const zn = Math.max(34, z1 * nz), some = icons && pic !== 'none', pad = Math.min(o.pad ?? 0, ...B.map((b) => b.w * .08)), py = Math.min(o.pad ?? 0, Math.max(14, Math.min(...B.map((b) => b.h * (slim ? .09 : .15))))), out: (Cell & {top: number; low: number; need: number; tx: number; tw: number})[] = [], ask: number[] = []; let over = false;
    for (const [i, q] of st.entries()) { const b = B[i], I = {x: b.x + pad, y: b.y + py, w: b.w - 2 * pad, h: b.h - 2 * py}; let {x, w} = I, spot: Box | null = null, high = 0; if (mode === 'start') w -= nwide * zn / 100 + 28; if (mode === 'top' && !(some && pic === 'top')) high = up.up * zn / 100 + 20;
      if (some && pic !== 'top') { const pw = Math.min(I.h, 250, I.w * .32); if (pic === 'start') { spot = {x: x + w - pw, y: I.y, w: pw, h: I.h}; w -= pw + 30; } else { spot = {x, y: I.y, w: pw, h: I.h}; x += pw + 30; w -= pw + 30; } }
      const t = w > 60 ? block(q, {...I, x, w}, z1, z2, high) : null; if (!t) return null; const need = t.low; ask[i] = need + (some && pic === 'top' ? 26 + least : 0) + 2 * py; if (ask[i] > b.h) { if (!slim || eased) return null; over = true; } out.push({...b, i, head: t.head, line: t.line, num: null, pic: pics[i] ? spot : null, top: I.y, low: I.y + I.h, need, tx: x, tw: w}); }
    // ضاق المكان: كل صفّ يأخذ ارتفاعه من كلامه، بدل صفوف متساوية بعضها فارغ
    if (over) { const Y = [...new Set(B.map((b) => b.y))].sort((p, q) => p - q), N = Y.map((y) => Math.max(...B.map((b, i) => b.y === y ? ask[i] : 0))), spare = (Y.reduce((s, y) => s + B.find((b) => b.y === y)!.h, 0) - N.reduce((s, v) => s + v, 0)) / Y.length; if (spare < 0) return null; let y = Y[0]; const at = new Map(Y.map((v, r) => { const h = N[r] + spare, o = {y, h}; y += h + gap; return [v, o]; })); return shape(B.map((b) => ({...b, ...at.get(b.y)!})), z1, z2, way, pic, mode, least, true); }
    // الخلايا المتجاورة تبدأ أسماؤها من خطّ واحد
    return out.map((c) => { const same = out.filter((q) => Math.abs(q.y - c.y) < 1), need = Math.max(...same.map((q) => q.need)), at = some && pic === 'top' ? c.low - need : way === 'rows' ? c.top + (c.low - c.top - c.need) / 2 : c.top + (some ? 0 : Math.max(0, (c.low - c.top - need) / 2)), mv = (v: Ink | null) => v && {...v, y: v.y + at, rows: v.rows.map((r) => ({...r, y: r.y + at}))}, I = {x: c.x + pad, w: c.w - 2 * pad}, h1 = mv(c.head)!, l1 = mv(c.line), r = row(H, st[c.i].n), mid = (h1.y + (l1 ? l1.y + l1.h : h1.y + h1.h)) / 2;
      const corner = some && pic === 'top', base = mode === 'top' ? corner ? c.top + r.up * zn / 100 : at + r.up * zn / 100 : mid + (r.up - r.dn) * zn / 200, num = mode === 'none' ? null : stack(en, H, [st[c.i].n], zn, mode === 'top' && !corner ? {...c, x: c.tx, w: c.tw, a} : {...c, ...I, a: 'start'}, base, 1, 0);
      const nw = num ? num.w + 26 : 0, mid2 = a === 'middle', ph = at - c.top - 26, room = I.w - (mid2 ? 2 : 1) * nw, q = pics[c.i]?.b, tight = q ? Math.min(room, (q.r - q.l) * Math.min(ph / (q.b - q.t), pics[c.i]!.key ? 9 : 1.5)) : 0, box = some && pic === 'top' && q ? {x: mid2 ? I.x + nw : num ? I.x : I.x + I.w - tight, y: c.top, w: mid2 ? room : tight, h: ph} : c.pic; return {x: c.x, y: c.y, w: c.w, h: c.h, i: c.i, head: h1, line: l1, num, pic: box}; }); };
  const range = (m: number) => Array.from({length: m}, (_, i) => i), tile = (b: Box, way: Way, n = st.length): Box[] => { const m = way === 'rows' ? 1 : way === 'cols' ? n : 2, r = Math.ceil(n / m), w = (b.w - gap * (m - 1)) / m, h = (b.h - gap * (r - 1)) / r; return range(n).map((i) => { const alone = m === 2 && n % 2 === 1 && i === n - 1; return {x: alone ? b.x : b.x + b.w - w - (i % m) * (w + gap), y: b.y + Math.floor(i / m) * (h + gap), w: alone ? b.w : w, h}; }); };
  // كل خطة: أين تقف العبوات وأين الخطوات. تُجرَّب كلها ويُختار ما يُقرأ أكبر وعبوته أوضح
  const plans: {cells: Box[]; way: Way; packs: Stand[]; /** خانة العبوة حين تكمل الشبكة */ hole?: Box}[] = [], ways: Way[] = ([] as Way[]).concat(o.way ?? ['rows', 'grid', 'cols']), top = (f: number) => ({...o, h: o.h * f}), under = (f: number): Box => ({x: o.x, w: o.w, y: o.y + o.h * f + 34, h: o.h * (1 - f) - 34});
  if (!k || own) for (const way of ways) plans.push({way, cells: tile(o, way), packs: own ? line(hero, own) : []});
  else if (k > 1) { if (n % k === 0) { const per = n / k, g2 = 40, w = (o.w - g2 * (k - 1)) / k; for (const f of [.62, .58, .54, .5, .46, .42, .38, .34, ...(slim ? [.3] : [])]) { const u = under(f), h = (u.h - gap * (per - 1)) / per; plans.push({way: 'cols', packs: line(hero, top(f), g2), cells: range(n).map((i) => ({x: o.x + o.w - w - Math.floor(i / per) * (w + g2), y: u.y + (i % per) * (h + gap), w, h}))}); } }
    // خطوات كل عبوة تبقى تحتها. القائمة العامة لمن لا تُقسم خطواته على عبواته، أو لخطوة واحدة لكل عبوة
    if (n % k || (slim && n === k)) for (const f of [.46, .42, .38, .34, .3]) for (const way of ways) plans.push({way, packs: line(hero, top(f)), cells: tile(under(f), way)}); }
  else { const q = hero[0], far = o.side !== 'start'; for (const f of [.42, .38, .34, .3, .26, ...(slim ? [.22] : [])]) { const w = o.w * f, h = Math.min(o.h * .94, w * .94 / q.ratio); for (const way of [...new Set<Way>(['rows', ...ways])]) plans.push({way, packs: [{key: q.key, h, w: h * q.ratio, x: far ? o.x + w / 2 : o.x + o.w - w / 2, y: o.y + o.h / 2 + h / 2}], cells: tile({...o, x: far ? o.x + w + 40 : o.x, w: o.w - w - 40}, way)}); }
    // عدد فردي من الخطوات: العبوة تكمل الشبكة خليّةً أخيرة
    if (n % 2) { const T = tile(o, 'grid', n + 1); plans.push({way: 'grid', packs: [], hole: T[far ? n : 0], cells: far ? T.slice(0, n) : T.slice(1)}); }
    if (q.ratio > .85) for (const f of [.46, .42, .38, .34]) for (const way of ways) plans.push({way, packs: line(hero, top(f)), cells: tile(under(f), way)}); }
  /** لكل تقسيم: مكان رسمة الخطوة ومكان رقمها، الأولى فالأولى */
  const ways2 = (way: Way) => { type A = NonNullable<Steps['pic']>; type N = NonNullable<Steps['num']>; const P: A[] = !some ? ['none'] : [...new Set<A>([o.pic && o.pic !== 'none' && !(o.pic === 'top' && way === 'rows') ? o.pic : way === 'rows' ? 'end' : 'top', 'end', ...(kept.some(Boolean) ? [] : ['none' as const])])]; return P.flatMap((p) => (want === 'none' ? [want] : way === 'rows' || (p === 'end' || p === 'start') && want !== 'top' ? ['start'] : way === 'cols' || want === 'top' ? ['top', 'start'] : ['start', 'top']).map((m) => [p, m] as [A, N])); };
  let best: Plan | null = null;
  for (const p of plans) for (const [j, [pic, num]] of ways2(p.way).entries()) for (const [z1, z2] of SCALE) { if (z1 > (o.z ?? 72) && z1 > 42 || z1 < 42 && !slim) continue; const cells = shape(p.cells, z1, z2, p.way, pic, num); if (!cells) continue; const mate = p.hole && cells[p.cells.findIndex((b) => b.y === p.hole!.y)], packs = mate ? line(hero, {...p.hole!, y: mate.y, h: mate.h}) : p.packs;
    const seen = cells.filter((c) => c.pic).map((c) => Math.min(c.pic!.w, c.pic!.h, 260)), tiers = cells.reduce((a, c) => a + 3 * (c.head.rows.length - 1) + 3 * Math.max(0, (c.line?.rows.length ?? 0) - 2), 0) / n, v = z1 + z2 * 1.6 - j * 30 - tiers * 4 - (seen.length && seen.length < n && p.way !== 'rows' ? 40 : 0) - Math.max(0, ways.indexOf(p.way)) * 8 + (seen.length ? Math.min(...seen) * .16 : 0) + (packs.length ? Math.min(...packs.map((q) => { const m = Math.sqrt(q.w * q.h); return m * .22 - Math.max(0, 170 - m) * .45; })) : 0); if (!best || v > best.v) best = {v, cells, packs}; break; }
  return best; };
/** يرتّب الشرح في صندوقه. وإن ضاق المكان ضيّق الفراغات، ثم جرّب الصفوف، قبل أن يرفض. */
const lay = (s: Shot, o: Steps, F: Faces, own?: Box) => { const slim = {...o, gap: (o.gap ?? 24) / 2, pad: (o.pad ?? 0) * .75}, got = plan(s, o, F, own) || plan(s, slim, F, own, true) || plan(s, {...slim, way: 'rows'}, F, own, true); if (!got) throw new Error('الشرح لا يتّسع في صندوقه: ' + s.steps!.map((q) => q.h).join('، ')); return got; };
/** أقلّ أسطر يتّسع بها النصّ بحجم معلوم، أو فراغ إن لم يتّسع. */
const fold = (F: Face, t: string, w: number, z: number, most: number): string[] | null => { const fix = (F.fix || String)(t.trim()), own = fix.split('\n').map((r) => r.trim()), max = w / z * 100; if (own.length > 1 && wideOf(F, own) <= max) return own; const flat = own.join(' '); for (let n = 1; n <= most; n++) { const q = breaks(F, flat, n); if (q.wide <= max) return q.rows; } return null; };
const drawPic = (s: Shot, q: Step, b: Box, floor: Stand[]) => { const p = picture(q)!, w = p.b.r - p.b.l, h = p.b.b - p.b.t, k = Math.min(b.w / w, b.h / h, p.key ? 9 : 1.5), cx = b.x + b.w / 2, x = s.en ? W - cx : cx, y = p.key ? b.y + b.h - p.b.b * k : b.y + b.h / 2 - (p.b.t + p.b.b) / 2 * k; if (p.key) floor.push({key: p.key, x: cx, y: b.y + b.h, w: w * k, h: h * k}); return q.pic(f1(x - (p.b.l + p.b.r) / 2 * k), f1(y), +k.toFixed(4)); };

/* ═══ الثيم ═══ */
const tag = (k: string, v: string) => v ? `<!--${k}-->${v}<!--/${k}-->` : '', NONE = {base: '', back: '', art: '', over: '', title: '', say: '', note: '', url: '', stores: '', logo: '', steps: ''};
const cut = (all: string): Parts => ({...NONE, ...Object.fromEntries([...all.matchAll(/<!--(\w+)-->([\s\S]*?)<!--\/\1-->/g)].map(([, k, v]) => [k, v])), all});
const gulf = (a: Box, b: Box) => Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h);
const lerpBox = (a: Box, b: Box, k: number): Box => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k)});
export const theme = <X extends object = {}>(d: Def<X>): Theme => { const F: Faces = {...(FONTS[d.font] || trio(d.font, 700, 500, 500)), ...d.faces}, more = [...new Set([...(d.more || []), F.title.font, F.say.font, F.soft.font])].filter((f) => f !== d.font), artFont = d.artFont || F.art;
  const tint = (s: Shot): Look<X> => { const plate = !s.band ? null : s.band === true ? {bg: '#FFFFFF', fg: s.p.ink, line: s.p.pop} : s.band as Look['plate'], own = d.look?.(s.p, s.tone, plate); return {...(own || {} as X), page: own?.page ?? s.bg, bg: s.bg, ink: s.ink, hi: s.hi, p: s.p, plate, on: reader(s.p)} as Look<X>; };
  const ink = (L: Look<X>, b?: {c?: string | string[]; under?: string}) => b?.c || L.on(b?.under ?? L.page, L.ink);
  const sizer = (en: boolean): Size => (t, b, f = 'title') => { const o = seat(en, t, {x: 0, y: 0, h: 1e4, ...b}, F[f], f === 'title'), q = nominal(F[f], !AR.test(t)); const last = o.rows[o.rows.length - 1]; return f === 'title' ? o : {...o, h: Math.ceil(last.y - o.rows[0].y + (Math.max(q.up, o.rows[0].r.up) + Math.max(q.dn, last.r.dn)) * o.z / 100) + 1}; };
  const chair = (s: Shot, b: Seat): Box => { const h = Math.min(b.h, Math.min(b.w, s.wide || b.w) / s.ratio), w = h * s.ratio; return {w, h, y: b.y + (b.h - h) / 2, x: b.a === 'middle' ? b.x + (b.w - w) / 2 : b.a === 'end' ? b.x : b.x + b.w - w}; };
  const shelf = (s: Shot, b?: Seat): Box | null => { if (!b || !s.app) return null; const h = Math.min(b.h, b.w / storesWide(1)), w = storesWide(h); return {w, h, y: b.y + (b.h - h) / 2, x: b.a === 'middle' ? b.x + (b.w - w) / 2 : b.a === 'end' ? b.x : b.x + b.w - w}; };
  const badges = (s: Shot, b: Box | null, op = 1) => b ? stores(s, f1(s.en ? W - b.x - b.w / 2 : b.x + b.w / 2), f1(b.y + b.h / 2), f1(b.h), op) : '';
  const sheet = (s: Shot): Geo & {look: Look<X>} => { const L = tint(s), en = s.en, size = sizer(en), P = {...d.page(s, L, size)}, put = (t: string | undefined, b: Text | undefined, f: keyof Faces = 'say') => t && b ? seat(en, t, b, F[f] as Face, f === 'title') : null, body = s.kind === 'explainer', st = body && !!s.steps?.length;
    // التنبيه والخلاصة: لهما صندوقهما، وإلا أخذا مكانهما من أسفل الشرح أو من أسفل الرسمة
    const room = body ? P.steps && (P.steps = {...P.steps}) : P.art && (P.art = {...P.art}), low = (h: number, gap: number): Box => { const b = room!, y = b.y + b.h - h - (body ? 0 : 24), A = body ? b : P.say; b.h -= h + gap + (body ? 0 : 24); return {x: Math.max(A.x, 56), w: Math.min(A.w, 968), y, h}; }, a = (body ? P.steps?.a : P.say.a) ?? 'start';
    if (s.note && P.note?.w === undefined && room) { const t = {a, z: 42, least: 38, lines: 4, w: Math.min(body ? room.w : P.say.w, 968), under: body ? P.steps?.under && undefined : P.art?.clip ? L.bg : undefined, ...P.note}, h = size(s.note, t, 'soft').h; P.note = {...t, ...low(h, 34)}; }
    let total: Geo['total'] = null; if (st && s.total) { const b = {z: 48, ...P.total, ...(P.total?.w === undefined ? low(76, 26) : {})} as Text, [k, v] = s.total, w = (b.w - 40) / 2, one = seat(en, k, {...b, x: b.x + b.w - (v ? w : b.w), w: v ? w : b.w, a: 'start', v: 'mid', lines: 1}, F.say, false); P.total = b; total = {x: b.x, y: b.y, w: b.w, h: b.h, a: one, z: v ? seat(en, v, {...b, w, a: 'end', v: 'mid', lines: 1}, F.say, false) : null}; }
    const headline = body && !s.steps ? null : put(s.title, P.title, 'title'); if (st && P.steps && headline) P.steps.z = Math.min(P.steps.z ?? 72, headline.z * .86); // العنوان يبقى أكبر ما في الصفحة
    const made = st && P.steps && !d.steps ? lay(s, P.steps, F, P.packs) : null, loose = !made && s.packs?.length ? line(s.packs, P.packs || (P.art ?? P.steps)!) : [];
    return {page: P, look: L, size, title: headline, say: put(s.say, P.say), note: put(s.note, P.note as Text, 'soft'), url: s.kind === 'film' ? null : put(s.url, P.url, 'soft'), total, cta: null, logo: chair(s, P.logo), stores: s.kind === 'film' ? null : shelf(s, P.stores), art: P.art && !body ? artBox(s, P.art) : null, cells: made?.cells || [], packs: made?.packs || loose,
      write: (t, b, f = 'say') => mirror(en, draw(en, seat(en, t, b, F[f], f === 'title'), ink(L, b)))}; };
  const compose = (s: Shot): string => { const g = sheet(s), {page: P, look: L} = g, en = s.en, off = s.off, out = 1 - e(off, 0, .28), dim = (v: string, o: number) => o <= .004 || !v ? '' : o < 1 ? `<g opacity="${o.toFixed(3)}">${v}</g>` : v, on = (b: Seat) => !s.band && (b.on ?? lum(b.under ?? L.page) < .62), fresh = s.kind === 'film' && s.i;
    const enter = (i: number, n: number): Partial<Move> => { const m = fresh ? d.enter?.(s, i, n) ?? (() => { const q = e(s.t, .08 + i * .09, .45); return {o: q, y: (1 - q) * 40}; })() : {}; return {...m, o: (m.o ?? 1) * (1 - (s.gone || 0)) * out}; };
    let o = tag('base', R(0, 0, W, s.H, 0, L.page)), end: Sign | null = null; if (off) { end = d.sign(s, L, g.size); if (s.cta) g.cta = seat(en, s.cta, end.cta, F.title, true); if (s.url) g.url = seat(en, s.url, end.url, F.say, false); g.stores = shelf(s, end.stores); }
    // رسمة المشهد، أو جسم الشرح الجاهز لمن لا خطوات له
    const paint = (v: string) => d.paint ? d.paint(v, s, L) : v, body = s.kind === 'explainer', walls: Stand[] = [], pics = body ? g.cells.map((c) => c.pic && picture(s.steps![c.i]) ? drawPic(s, s.steps![c.i], c.pic, walls) : '').join('') : '', packs = [...g.packs]; g.packs.push(...walls); const feet = P.steps?.shadow ?? L.p.ink;
    o += tag('back', mirror(en, d.back?.(s, L, g) || ''));
    if (P.art && g.art && (out > 0 || end?.art)) { const a = end?.art ? {...P.art, ...lerpBox(P.art, end.art, io(off, .05, .7)), clip: off ? undefined : P.art.clip} : P.art; o += tag('art', dim(drawArt(s, {...a, spill: P.art.spill ?? slack(g, P.art)}, end?.art ? artBox(s, a) : g.art, paint(P.art.shadow ? grounded(s.art, s.span[1], P.art.shadow) : s.art), en), end?.art ? 1 : out)); }
    if (body && !s.steps) o += tag('art', s.art);
    if (body && s.steps && P.steps) o += tag('steps', d.steps ? mirror(en, d.steps(s, L, g, P.steps)) : mirror(en, g.packs.map((q) => foot(q.x, q.y, q.w * (BASE[q.key] ?? 1), feet)).join('')) + packs.map((q) => s.packs!.find((x) => x.key === q.key)!.draw(f1(en ? W - q.x : q.x), f1(q.y), f1(q.h))).join('') + pics + g.cells.map((c) => draw(en, c.num, P.steps!.nc || L.on(P.steps!.under ?? L.page, L.hi)) + draw(en, c.head, ink(L, P.steps)) + draw(en, c.line, P.steps!.soft || ink(L, P.steps))).join(''));
    else if (packs.length) o += tag('steps', packs.map((q) => mirror(en, foot(q.x, q.y, q.w, feet)) + s.packs!.find((x) => x.key === q.key)!.draw(f1(en ? W - q.x : q.x), f1(q.y), f1(q.h))).join(''));
    o += tag('over', mirror(en, d.over?.(s, L, g) || '')); if (g.total) o += draw(en, g.total.a, ink(L, P.total)) + draw(en, g.total.z, ink(L, P.total));
    o += tag('title', draw(en, g.title, ink(L, P.title), enter)); if (g.say) o += tag('say', dim(draw(en, g.say, ink(L, P.say)), (.25 + .75 * s.sayIn) * out)); if (g.note) o += tag('note', `<g data-note="1">${draw(en, g.note, ink(L, P.note))}</g>`);
    if (off && end) o += mirror(en, d.signBack?.(s, L, io(off, 0, .62), g) || '');
    // الشعار نفسه يكبر من مكانه إلى الختام، ثم الدعوة فالرابط فالشارتان
    const k = off ? io(off, .06, .72) : 0, box = end ? lerpBox(g.logo, chair(s, end.logo), k) : g.logo, m1 = on(P.logo), m2 = end ? !s.band && (end.logo.on ?? m1) : m1, img = (v: boolean, q: number) => q <= .004 ? '' : mark(s, f1(en ? W - box.x - box.w / 2 : box.x + box.w / 2), f1(box.y + box.h / 2), box.w + .01, box.h + .01, v, q); o += tag('logo', m1 === m2 ? img(m1, 1) : img(m1, 1 - cl(k * 2)) + img(m2, cl(k * 2)));
    if (!off || !end) return o + tag('url', draw(en, g.url, ink(L, P.url))) + tag('stores', badges(s, g.stores)); const rest = chair(s, end.logo), away = (q: Box | null, t: number) => { while (q && t < .7 && gulf(lerpBox(g.logo, rest, io(t, .06, .72)), q) < 40) t += .02; return t; }, pop = (t: number) => e(off, t, Math.min(.38, 1 - t));      // الكلام ينتظر حتى يعبر الشعار مكانه، والدعوة قبل الرابط قبل الشارتين
    const t1 = end.cta.at ?? away(g.cta, .42), t2 = end.url.at ?? Math.max(away(g.url, .52), t1 + .08), t3 = end.stores.at ?? Math.max(away(g.stores, .62), t2 + .08), q1 = pop(t1), q2 = pop(t2), q3 = pop(t3); return o + draw(en, g.cta, ink(L, end.cta), () => ({o: q1, y: (1 - q1) * 26})) + draw(en, g.url, ink(L, end.url), () => ({o: q2, y: (1 - q2) * 26})) + badges(s, g.stores, q3); };
  const wipe = d.wipe && ((a: string, b: string, k: number, s: Shot) => d.wipe!(cut(a), cut(b), k, s, tint(s)));
  return {font: d.font, ...(d.arabic ? {arabic: true} : {}), ...(more.length ? {more} : {}), ...(artFont ? {artFont} : {}), ...(d.look ? {ground: (p: Pal, tone: Tone) => { const {bg, ink, hi} = d.look!(p, tone, null); return {...(bg ? {bg} : {}), ...(ink ? {ink} : {}), ...(hi ? {hi} : {})}; }} : {}), compose, sheet, ...(wipe ? {wipe} : {}), ...(d.wipeDur ? {wipeDur: d.wipeDur} : {}), ...(d.melt ? {melt: true} : {})}; };
