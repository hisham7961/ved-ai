import {type Shot, type Skin, bleed} from './skin';
import {skins} from './skins';
/* تركيب العائلة: خلفية اللون، افتتاحية العنوان، شعار ثابت، ثم مشهد مرسوم لكل سطر.
   الانتقال يذوب بمربّعات من شعار لنوميا نفسه. */
import {W, H, T, TR, TL, R, cl, e, sin, fit, lead, type Ctx, type Pal, withFont, picOf} from './kit';
import {QR} from './qr';
import {TRACK} from './track';
import {OTP} from './otp';
import {SOCIAL} from './social';
import {STORE} from './store';
import {DELIVERY} from './delivery';
import {RUBIK} from './rubik';
import {LAVKOO} from './lavkoo';
import {ANALYSIS} from './analysis';
import {DOMAINS} from './domains';
import {MAIL} from './mail';
import {WATCH} from './watch';
import {SERVERS} from './servers';
import {WAPI} from './wapi';
import {IRAQ} from './iraq';
import {SYRIACOS} from './syriacos';
import {AROUS} from './arous';
import {HYDROGEN} from './hydrogen';
import {NEXORA} from './nexora';
import {PAPER} from './paper';
import {BELLS} from './bells';
import {PRICECUBE} from './pricecube';
import {KEYS} from './keys';
import {OLDPHONE} from './oldphone';
import {CASHLINE} from './cashline';
import {FLYERS} from './flyers';
import {REPLAY} from './replay';
import {FIVEDOORS} from './fivedoors';
import {WALLET} from './wallet';
import {KEYRING} from './keyring';
import {UPSTAIRS} from './upstairs';
import {TOYSHELF} from './toyshelf';
import {DRESSA} from './dressa';
import {DRESSB} from './dressb';
import {DAYSHOP} from './dayshop';
import {GUESTS} from './guests';
import {COMPANYDAY} from './companyday';
import {GOODSLAV} from './goodslav';
import {GOODSIQ} from './goodsiq';
import {GOODSSY} from './goodssy';
import {HAKAWATI} from './hakawati';
import {BARBERWAIT} from './barberwait';
import {ROADJAM} from './roadjam';
import {UNDOFRIDAY} from './undofriday';
import {LOCKNAME} from './lockname';
import {FIRSTHELLO} from './firsthello';
import {SECONDSALE} from './secondsale';
import {FIVEMINUTES} from './fiveminutes';
import {MAKEUPOFF} from './makeupoff';
import {READBOX} from './readbox';
import {THEREST} from './therest';
import {DIARYA} from './diarya';
import {DIARYB} from './diaryb';
import {ICEPROMISE} from './icepromise';
import {CASHEND} from './cashend';
import {TODAMASCUS} from './todamascus';
import {ONECLIENT} from './oneclient';
import {SERUMFIRST} from './serumfirst';
import {NIGHTSHIFT} from './nightshift';
import {PARKINGSUN} from './parkingsun';
import {TWOLIDS} from './twolids';
import {LITTLEFACE} from './littleface';
import {FOURDROPS} from './fourdrops';
import {MIDNIGHTPRICES} from './midnightprices';
import {PEELINGPRICES} from './peelingprices';
import {FRIDGEDIG} from './fridgedig';
import {ASKTHREE} from './askthree';
import {HYDPOSTERS} from './hydposters';
import {HOWLONGLINK} from './howlonglink';
import {STRANGENUMBER} from './strangenumber';
import {STRANGECUSTOMER} from './strangecustomer';
import {DOCTORSHAND} from './doctorshand';
import {FRIDGEHOTEL} from './fridgehotel';
import {DAYSHOP2} from './dayshop2';
export type Beat = {art: string; tone?: 'vivid' | 'light' | 'deep'; mark?: string};
export type Word = {w: string; s: number};
/** شريط الشعار: true = أبيض رسمي، أو ألوان محددة حين لا يعيش الشعار على الأبيض. rail: ألوان منتجات العائلة على حافته، يضيء منها ما نتكلم عنه. */
export type Strip = {bg: string; fg: string; line: string; rail?: {k: string; c: string}[]};
/** علامة فرعية: فيلم المنظومة يلبس في كل فصل لون منتجه وشعاره ورابطه. */
export type Mark = {palette: Pal; logo: string; logoOn: string; url: string; band?: boolean | Strip; ratio?: number; wide?: number};
export type FamilyPlan = {/** الإطار: عمودي ما لم يُذكر، و'wide' هو 16:9 ليوتيوب (docs/Wide.md) */ shape?: 'wide'; /** نافذة كل مشهد على المسرح العريض كما قاسها view.mjs */ view?: ([number, number] | null)[]; skin?: string; cta?: string; app?: string; ratio?: number; wide?: number; /** ثواني بطاقة الختام بعد آخر كلمة */ sign?: number; /** صور المنتجات الحقيقية ونسبة عرض كل واحدة إلى ارتفاعها */ pics?: Record<string, string>; picRatio?: Record<string, number>; fps: number; frames: number; lang?: 'ar' | 'en'; palette: Pal; logo: string; logoOn: string; brand: string; url: string; example?: string; band?: boolean | Strip; marks?: Record<string, Mark>;
  cues: {start: number; end: number}[]; words: Word[][]; phrases: {t: string; s: number; e: number}[]; captions: string[]; beats: Beat[]};
type Scene = (c: Ctx) => string;
const ART: Record<string, Scene> = {...QR, ...TRACK, ...OTP, ...SOCIAL, ...STORE, ...DELIVERY, ...RUBIK, ...LAVKOO, ...ANALYSIS, ...DOMAINS, ...MAIL, ...WATCH, ...SERVERS, ...WAPI, ...IRAQ, ...SYRIACOS, ...AROUS, ...HYDROGEN, ...NEXORA, ...PAPER, ...BELLS, ...PRICECUBE, ...KEYS, ...OLDPHONE, ...CASHLINE, ...FLYERS, ...REPLAY, ...FIVEDOORS, ...WALLET, ...KEYRING, ...UPSTAIRS, ...TOYSHELF, ...DRESSA, ...DRESSB, ...DAYSHOP, ...DAYSHOP2, ...GUESTS, ...COMPANYDAY, ...GOODSLAV, ...GOODSIQ, ...GOODSSY, ...HAKAWATI, ...BARBERWAIT, ...ROADJAM, ...UNDOFRIDAY, ...LOCKNAME, ...FIRSTHELLO, ...SECONDSALE, ...FIVEMINUTES, ...MAKEUPOFF, ...READBOX, ...THEREST, ...DIARYA, ...DIARYB, ...ICEPROMISE, ...CASHEND, ...TODAMASCUS, ...ONECLIENT, ...SERUMFIRST, ...NIGHTSHIFT, ...PARKINGSUN, ...TWOLIDS, ...LITTLEFACE, ...FOURDROPS, ...MIDNIGHTPRICES, ...PEELINGPRICES, ...FRIDGEDIG, ...ASKTHREE, ...HYDPOSTERS, ...HOWLONGLINK, ...STRANGENUMBER, ...STRANGECUSTOMER, ...DOCTORSHAND, ...FRIDGEHOTEL};
const bare = (s: string) => s.replace(/[\u064B-\u0652\u0640،؟.,?!«»]/g, '').toLowerCase();
/** كلمات انتظرتها رسمة ولم ينطقها سطر مشهدها، فوقعت على توقيتها الاحتياطي بصمت: يقرؤها reach.mjs ويسمّيها. */
const MISS = new Map<number, Set<string>>();
const cue = (p: FamilyPlan, i: number, start: number) => (w: string, fb = .6) => { const want = w.split('|').map(bare), hit = p.words[i].find((x) => want.some((q) => bare(x.w).includes(q))); if (hit) return Math.max(0, hit.s - start - .06); MISS.set(i, (MISS.get(i) || new Set()).add(w)); return fb; };
const AR = (n: number | string) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const FADE = .5;
const look = (p: FamilyPlan, i: number): FamilyPlan => { const m = p.marks?.[p.beats[i].mark || '']; return m ? {...p, ...m} : p; };
const ground = (p: FamilyPlan, i: number) => { const tone = p.beats[i].tone || 'light'; return {bg: p.palette[tone], ink: tone === 'light' ? p.palette.ink : tone === 'deep' ? '#FFFFFF' : p.palette.on}; };
/* مربّعات الشعار تطفو على الخلفية: حركة هادئة دائمة، فرقها خفيف عن الأرضية. */
const drift = (t: number, ink: string) => { let o = ''; for (let k = 0; k < 16; k++) { const sp = 26 + (k * 7) % 22, z = 34 + (k * 13) % 54, y = 1980 - ((t * sp + k * 331) % 2060), x = (k * 197 + 60) % 1040; o += `<rect x="${(x + 16 * sin(t, .11, k)).toFixed(1)}" y="${y.toFixed(1)}" width="${z}" height="${z}" fill="${ink}" opacity=".055"/>`; } return o; };
/* تخطيط البوستر: عنوان كبير فوق، رسمة بطلة، ثم مربّع الشعار وبجنبه المنطوق سطرين. */
const FOOT = 1344, BAND = 1304, BASE = 1580;
/* شريط أبيض بعرض الكادر يحمل الشعار بألوانه: حافته العليا بلون المنتج، وتصعد منه مربّعات الشعار، وتحته أرضية كحلية لأزرار المنصّة. */
const band = (t: number, {bg, line: pop, rail}: Strip, base: string, en: boolean, on = '') => [[36, 54, .16], [104, 34, .22], [152, 22, .3], [70, 20, .4]].map(([x, z, sp], k) => { const y = BAND - z * .4 - 16 * (k % 2) - 7 * sin(t, sp, k), xx = en ? W - x - z : x; return `<rect x="${xx}" y="${y.toFixed(1)}" width="${z}" height="${z}" fill="${k % 2 ? pop : bg}"/>`; }).join('') + R(0, BAND, W, H - BAND, 0, base) + R(0, BAND, W, BASE - BAND, 0, bg) + (rail ? rail.map(({k, c}, n) => { const w = W / rail.length, x = en ? n * w : W - (n + 1) * w, h = on === k ? 26 : 12; return R(x, BAND - (h - 12), w + 1, h, 0, c, on && on !== k ? 'opacity=".28"' : ''); }).join('') : R(0, BAND, W, 12, 0, pop));
const FREE = new Set(['road', 'posterqr', 'posterotp', 'posterbox', 'empty', 'drag', 'nightposter', 'cubeclean', 'tubedoor', 'donelist', 'reveal']);
/** هيئات العلامات: skin في الخطة يختارها، وبدونها يبقى الشكل الأول الذي سُلّمت به الأفلام السابقة. */
export const SKINS: Record<string, Skin> = {...skins};
/** مقاس الإطار بوحدات الرسم. المشاهد نفسها تُرسم دائماً بإحداثيات ١٠٨٠×١٩٢٠، والهيئة تضعها في إطارها. */
export const sizeOf = (p: {shape?: string}): [number, number] => p.shape === 'wide' ? [1920, 1080] : [W, H];
/** هيئة الخطة، أو رسالة واضحة: العريض تركيب يُصمَّم لكل علامة، ولا يُرتجل من العمودي. */
const skinOf = (p: FamilyPlan, fallback = '') => { const k = p.skin || fallback, skin = SKINS[k]; if (k && !skin) throw new Error('هيئة غير معروفة: ' + k);
  if (p.shape === 'wide' && !skin?.wide) throw new Error(`لا هيئة عريضة ${k ? `للهيئة «${k}»` : 'لفيلم بلا هيئة'} بعد، والموجودة: ${Object.keys(SKINS).filter((x) => SKINS[x].wide).join('، ')}. صمّمها في motion/src/family/skins/ أولاً، أو أخرج الفيلم عمودياً.`); return skin; };
const LOW: [number, number] = [600, 1400], FULL: [number, number] = [590, 1285];
const isFree = (art: string) => FREE.has(art) || art.endsWith('poster');
export const fontsOf = (p: {skin?: string}) => { const k = SKINS[p.skin || '']; return k ? [k.font, ...(k.artFont ? [k.artFont] : []), ...(k.more || [])] : []; };
function shot(p0: FamilyPlan, i: number, T0: number, skin: Skin): Shot {
  const p = look(p0, i), end = p.frames / p.fps, {start} = p.cues[i], next = i + 1 < p.cues.length ? p.cues[i + 1].start : end, last = i === p.cues.length - 1, en = p.lang === 'en', tone = p.beats[i].tone || 'light';
  const g = {...ground(p, i), hi: tone === 'light' ? p.palette.vivid : p.palette.pop, ...skin.ground?.(p.palette, tone)}, t = T0 - start, d = next - start, name = p.beats[i].art, sg = last ? p0.sign ?? 0 : 0, off = sg ? cl((T0 - (end - sg)) / Math.min(.9, sg * .5)) : 0;
  const at = cue(p, i, start);
  const c: Ctx = {t, d, at, p: p.palette, hi: g.hi, ink: g.ink, logo: tone === 'light' ? p.logo : p.logoOn, bg: g.bg, en, S: (a, z) => en ? z : a, N: (n) => en ? String(n) : AR(n), pic: picOf(p0)};
  const v = T0 >= next && !last ? i + 1 : i, vs = p.cues[v].start, vn = v + 1 < p.cues.length ? p.cues[v + 1].start : end, ph = off ? undefined : p.phrases.filter((x) => x.s < vn - .02 && x.s >= vs - .05 && T0 >= x.s).pop();
  return {gone: last ? 0 : cl((T0 - next) / .16), kind: 'film', H: sizeOf(p0)[1], ...(p0.shape === 'wide' ? {W: sizeOf(p0)[0], view: p0.view?.[i] || undefined} : {}), T: T0, t, d, i, n: p.cues.length, last, k: T0 / end, en, tone, p: p.palette, ...g, title: p.captions[i], say: ph?.t || '', sayIn: ph ? T0 < .5 ? 1 : e(T0, ph.s, .22) : 0, sub: '', url: p.url, brand: p.brand, cta: p.cta || '', app: p0.app, logo: p.logo, logoOn: p.logoOn, ratio: p.ratio || 1, wide: p.wide, name, mark: p.beats[i].mark || '', band: p.band, free: isFree(name), span: isFree(name) ? FULL : LOW, off, art: withFont(skin.artFont || skin.font, () => ART[name](c), true)};
}
const put = (s: Shot, skin: Skin) => withFont(skin.font, () => s.W ? skin.wide!(s) : skin.compose(s));
const dressed = (p: FamilyPlan, i: number, T0: number, skin: Skin) => put(shot(p, i, T0, skin), skin);
function scene(p0: FamilyPlan, i: number, T0: number) {
  const p = look(p0, i);
  const {start} = p.cues[i], next = i + 1 < p.cues.length ? p.cues[i + 1].start : p.frames / p.fps;
  const t = T0 - start, d = next - start, {bg, ink} = ground(p, i), en = p.lang === 'en', tone = p.beats[i].tone || 'light';
  const at = cue(p, i, start);
  const c: Ctx = {t, d, at, p: p.palette, hi: tone === 'light' ? p.palette.vivid : p.palette.pop, ink, logo: tone === 'light' ? p.logo : p.logoOn, bg, en, S: (a, z) => en ? z : a, N: (n) => en ? String(n) : AR(n), pic: picOf(p0)};
  const art = p.beats[i].art; let o = R(0, 0, W, H, 0, bg) + drift(T0, ink);
  const free = FREE.has(art) || art.endsWith('poster'); o += free ? ART[art](c) : `<g transform="translate(540 960) scale(.9) translate(-540 -1040)">${ART[art](c)}</g>`;
  const cap = fit(p.captions[i], 952, 146, 2), y0 = cap.rows.length === 1 ? 410 : 326;
  const tail = y0 + (cap.rows.length - 1) * cap.z * 1.12, rise = cap.rows.length > 1 ? lead(cap.rows[0], cap.rows[1], cap.z, en ? 'left' : 'right') : 0;
  cap.rows.forEach((r, k) => { const q = i ? e(t, .08 + k * .09, .45) : 1, y = (k === cap.rows.length - 1 ? tail : tail - rise) + (1 - q) * 46;
    o += `<g opacity="${q}">${en ? TL(64, y, r, cap.z, ink) : TR(1016, y, r, cap.z, ink)}</g>`; });
  // الشعار مفرّغ بلا خلفية: لون واحد على الأرضية القوية وألوانه الأصلية على الفاتحة.
  // band: هوية لنوميا الرسمية لا تسمح بالشعار إلا بألوانه على أبيض، فأسفل الفيديو كله شريط أبيض بحافة من لون المنتج.
  const strip: Strip | null = p.band ? (p.band === true ? {bg: '#fff', fg: p.palette.ink, line: p.palette.pop} : p.band) : null, fi = strip ? strip.fg : ink, lw = p.band ? 236 : 204, lh = p.band ? 226 : 216;
  if (strip) o += band(T0, strip, p.palette.ink, en, p.beats[i].mark);
  o += `<image href="${p.band || tone === 'light' ? p.logo : p.logoOn}" x="${en ? 64 : W - 64 - lw}" y="${FOOT + (p.band ? 2 : 10)}" width="${lw}" height="${lh}" preserveAspectRatio="xMidYMid meet"/>`;
  const last = i === p.cues.length - 1, ph = p.phrases.filter((x) => x.s < next - .02 && x.s >= start - .05 && T0 >= x.s).pop();
  if (ph) { const q = T0 < .5 ? 1 : e(T0, ph.s, .22), f = fit(ph.t, p.band ? 670 : 700, last ? 50 : 54, 2), gap = f.rows.length > 1 ? lead(f.rows[0], f.rows[1], f.z, en ? 'left' : 'right', {base: 62 / f.z}) : 62, y = FOOT + (f.rows.length === 1 ? 104 : 134 - gap), x = en ? 100 + lw : W - 100 - lw;
    o += `<g opacity="${.25 + .75 * q}">` + f.rows.map((r, k) => en ? TL(x, y + k * gap, r, f.z, fi) : TR(x, y + k * gap, r, f.z, fi)).join('') + '</g>'; }
  o += en ? T(1016, FOOT + 208, p.url, last ? 50 : 36, fi, 'end', last ? 700 : 500) : T(64, FOOT + 208, p.url, last ? 50 : 36, fi, 'start', last ? 700 : 500);
  return o;
}
export function frame(p: FamilyPlan, t: number): string {
  let i = 0; while (i + 1 < p.cues.length && t >= p.cues[i + 1].start) i++;
  const skin = skinOf(p); if (skin) { const l = t - p.cues[i].start, dur = skin.wipeDur ?? .5, now = dressed(p, i, t, skin);
    return i && skin.wipe && l < dur ? withFont(skin.font, () => skin.wipe!(dressed(p, i - 1, skin.melt ? t : p.cues[i].start - .001, skin), now, cl(l / dur), shot(p, i, t, skin))) : now; }
  const local = t - p.cues[i].start; let o = '';
  if (i && local < FADE) {
    // المشهد السابق يبقى تحت مربّعات تُكشف من جهة بداية القراءة
    const n = 8, z = W / n, m = Math.ceil(H / z); let cells = '';
    for (let x = 0; x < n; x++) for (let y = 0; y < m; y++) { const order = ((p.lang === 'en' ? x : n - 1 - x) / n) * .55 + (((x * 5 + y * 3) % 7) / 7) * .25, k = cl((local / FADE - order) / .2); if (k > 0) cells += `<rect x="${x * z + z / 2 * (1 - k) - 1}" y="${y * z + z / 2 * (1 - k) - 1}" width="${z * k + 2}" height="${z * k + 2}"/>`; }
    o = scene(p, i - 1, p.cues[i].start - .001) + `<defs><clipPath id="px">${cells}</clipPath></defs><g clip-path="url(#px)">${scene(p, i, t)}</g>`;
  } else o = scene(p, i, t);
  return o;
}
/** الإطار مرتين عند لحظة، برسمته وبدونها: لأداة تقيس هل تلامس الرسمة العنوان أو سطر الكلام */
export const layers = (p: FamilyPlan, t: number) => { let i = 0; while (i + 1 < p.cues.length && t >= p.cues[i + 1].start) i++; const skin = skinOf(p, 'lynomia'), s = shot(p, i, t, skin), go = (x: Shot) => put(x, skin), floor = bleed(s.art) === s.art ? '' : '<rect x="-60" y="1398" width="1200" height="2" fill="none"/>'; /* مشهد بأرض ممتدّة يبدّل بعض الهيئات تخطيطها له، فيبقى الأصل المقارَن به بأرض لا تُرى */ return {i, name: s.name, art: s.art, full: go(s), bare: go({...s, art: floor})}; };
/** غلاف يوتيوب من مشهد i عند الثانية sec منه، بعنوان الغلاف لا بعنوان المشهد. */
export const thumb = (p: FamilyPlan, i: number, sec: number, title: string, focus?: [number, number, number]) => { const skin = skinOf({...p, shape: 'wide'}); if (!skin?.thumb) throw new Error(`لا غلاف يوتيوب للهيئة «${p.skin}» بعد.`); const s = shot({...p, shape: 'wide'}, i, p.cues[i].start + sec, skin); return withFont(skin.font, () => skin.thumb!({...s, title}, focus)); };
export {W, H, ART, FREE, BAND, MISS, drift, band, bare, AR as digits};
