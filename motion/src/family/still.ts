/* صور العائلة الثابتة: بوستر وستوري وشرح، بالأدوات نفسها ومشاهد الفيديو نفسها مجمّدةً عند ثانية.
   كل نصّ ولون وشعار يأتي من ملف المواصفة: لا بيانات مشروع في هذا الملف. التشغيل: motion/still.mjs */
import {W, T, TR, TL, R, C, D, P, G, edge, fit, lead, width, withFont, picOf, type Ctx, type Pal} from './kit';
import {type Shot, type Skin} from './skin';
import {item, hand, GOLD, RED, GREEN, WOOD, BARK} from './goods';
import {env, bell, lock, rackbox, cursor, face, cal, cart, NAVY, BLUE, SKY, MIST, WH} from './gear';
import {pot, bust, lady, num} from './care';
import {ART, FREE, BAND, SKINS, drift, band, bare, digits, type Strip} from './index';
export {fontsOf} from './index';
import * as SHOPS from './still_shops'; import * as LYN from './still_lyn'; import * as LYN2 from './still_lyn2'; import * as LAV from './still_lavkoo'; import * as SYC from './still_sycos'; import * as IRAQ from './still_iraq';   // إضافات لكل دفعة: MINI وLAYOUT وOWN، وكل ملف لكاتب واحد
export type Step = {h: string; s: string; art: string};
export type Still = {kind: 'poster' | 'story' | 'explainer'; lang?: 'ar' | 'en'; palette: Pal; logo: string; logoOn: string; ratio: number; url: string; band?: boolean | Strip; /** هيئة العلامة من skins/، وبدونها الشكل الأول */ skin?: string; brand?: string; cta?: string; /** للمشروع تطبيق: الملصق والستوري يعرضان شارتي المتجرين حيث أعطتهما الهيئة مكاناً. `"app": ""` في المواصفة يخفيهما */ app?: string;
  /** الأرضية: نغمة من ألوان المشروع، أو `bg` لون من هويته الرسمية؛ ولون النص يُختار من سطوعها. */
  tone?: 'vivid' | 'light' | 'deep' | 'pop'; bg?: string; grain?: number;
  /** \n يكسر السطر حيث أراد الكاتب. سطر التذييل الأول عريض والثاني أخفّ. */
  title: string; line: string; size?: number;
  /** المشهد: اسمه وثانيته، و`cues` كلمة وثانيتها لتوقيت c.at، و`span` أعلى حبره وأسفله بإحداثياته فيملأ ما بين العنوان والتذييل ويقف على حافته، و`flip` يعكس اتجاهه، و`halo` نسبة قرص الخلفية (٠ بلا قرص)، و`hide` نصّ أو جزء من مسار يُحذف منه، و`swap` أزواج [نمط، بديل] تضبط الرسم نفسه حين لا تكفي لقطة الفيديو للصورة. */
  art?: string; at?: number; d?: number; cues?: Record<string, number>; span?: [number, number]; scale?: number; dx?: number; dy?: number; flip?: boolean; halo?: number; hide?: string[]; swap?: [string, string][];
  layout?: string; steps?: Step[]; total?: [string, string]; /** تنبيه لازم مع المنتج: يُكتب صغيراً وواضحاً */ note?: string; /** مفاتيح من pics تقف بطلةً في صورة الشرح. ورسمة الخطوة `"art": "pack:المفتاح"` تضع العبوة داخل خطوتها */ packs?: string[];
  /** صور منتجات حقيقية يستدعيها الرسم بـ c.pic(المفتاح): المسار في المواصفة نسبي إلى ‎.studio-local */ pics?: Record<string, string>; picRatio?: Record<string, number>};
export const tall = (s: Still) => s.kind === 'story' ? 1920 : 1350;
/** أعلى التذييل: الستوري كالفيديو تماماً، والبوستر والشرح ينتهي تذييلهما عند الحافة. */
const footAt = (s: Still) => s.kind === 'story' ? BAND : s.kind === 'explainer' ? 1160 : s.band ? 1074 : 1062;
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const look = (s: Still) => { const p = s.palette, bg = s.bg || p[s.tone || 'vivid'], light = lum(bg) > .4; return {bg, light, ink: light ? p.ink : bg === p.vivid ? p.on : WH}; };
const latin = (s: Still) => s.lang === 'en';
const ctx = (s: Still): Ctx => { const {bg, light, ink} = look(s), en = latin(s), t = s.at ?? 8;
  const at = (w: string, fb = .6) => { const want = w.split('|').map(bare), hit = Object.entries(s.cues || {}).find(([k]) => want.some((q) => bare(k).includes(q))); return hit ? hit[1] : fb; };
  return {t, d: s.d ?? t + 1, at, p: s.palette, hi: light ? s.palette.vivid : s.palette.pop, ink, bg, logo: light ? s.logo : s.logoOn, en: s.flip ? !en : en, S: (a, z) => en ? z : a, N: (n) => en ? String(n) : digits(n), pic: picOf(s)}; };

/* ── النص ── */
const side = (en: boolean) => en ? 'left' as const : 'right' as const;
const start = (en: boolean, ...a: Parameters<typeof TR>) => (en ? TL : TR)(...a);
/** عنوان حافته عند بداية القراءة، وend أسفل حبره، ولا يقلّ عن ذيل حرف نازل لتبقى الفسحة تحته واحدة. */
function title(s: Still, x: number, y: number, z: number, max: number, col: string) {
  const L = s.title.split('\n'), en = latin(s), f = {rows: L, z: Math.min(z, ...L.map((r) => one(r, z, max)))}; let yy = y + f.z * .92, o = '';
  f.rows.forEach((r, i) => { if (i) yy += lead(f.rows[i - 1], r, f.z, side(en), {base: 1.08, gap: f.z * .115}); o += start(en, x, yy, r, f.z, col); });
  return {svg: `<g data-p="head">${o}</g>`, end: yy + Math.max(f.z * .2, ...edge(f.rows[f.rows.length - 1], f.z, side(en), true).filter((v) => !isNaN(v)))};
}
const one = (s: string, z: number, max: number, w = 700) => Math.min(z, Math.floor(z * max / Math.max(1, width(s, z, w))));
/** عنوان خطوة وسطرها. */
const say = (c: Ctx, x: number, y: number, st: Step, max: number, col: string, z = 52, q = 37) => start(c.en, x, y, st.h, one(st.h, z, max), col) + start(c.en, x, y + q * 1.44, st.s, one(st.s, q, max, 500), col, 500);

/* ── التذييل ── */
/** تحت شريط الستوري منطقة أزرار المنصة: لا نصّ فيها، لكن أرضيتها تكمل ومربعات الهوية تتساقط من الشريط. */
const under = (s: Still, strip: Strip, en: boolean) => { const y = BAND + 276; return `<defs><clipPath id="under">${R(0, y, W, 1920 - y, 0, '#000')}</clipPath></defs><g clip-path="url(#under)">${drift(s.grain ?? 3, WH)}</g>` + [[36, 54, 0], [70, 20, 1], [104, 34, 0], [152, 22, 1]].map(([x, z, k]) => R(en ? x : W - x - z, y - 1, z, z * .4 + 14 * k, 0, k ? strip.line : strip.bg)).join(''); };
function foot(s: Still) {
  const {ink, light} = look(s), en = latin(s), y = footAt(s), p = s.palette, slim = s.kind === 'explainer';
  const strip: Strip | null = s.band ? (s.band === true ? {bg: '#fff', fg: p.ink, line: p.pop} : s.band) : null, fg = strip ? strip.fg : ink;
  // الشعار يملأ صندوقه: المربّع يأخذ الارتفاع والعريض يأخذ العرض
  const [mw, mh] = slim ? [strip ? 168 : 250, strip ? 142 : 156] : strip ? [232, 212] : [300, 206], lh = Math.min(mh, mw / s.ratio), lw = lh * s.ratio, bx = strip ? mw : lw, cy = y + (slim ? (strip ? 101 : 92) : strip ? 145 : 128), x = en ? 64 + bx + 36 : W - 64 - bx - 36, max = W - 164 - bx;
  const o = (!strip ? '' : slim ? R(0, y, W, 1350 - y, 0, strip.bg) + R(0, y, W, 12, 0, strip.line) : G(0, y - BAND, band(s.grain ?? 3, strip, p.ink, en)) + (s.kind === 'story' ? under(s, strip, en) : '')) + `<image href="${strip || light ? s.logo : s.logoOn}" x="${(en ? 64 : W - 64 - bx) + (bx - lw) / 2}" y="${cy - lh / 2}" width="${lw}" height="${lh}"/>`;
  const url = (yy: number, z: number) => T(en ? W - 64 : 64, yy, s.url, z, fg, en ? 'end' : 'start');
  if (slim) { const z = one(s.line, 44, max - width(s.url, 40) - 44); return z >= 36 ? o + start(en, x, cy + 15, s.line, z, fg) + url(cy + 14, 40) : o + start(en, x, cy - 14, s.line, one(s.line, 42, max), fg) + start(en, x, cy + 46, s.url, 40, fg, 500); }
  const L = s.line.split('\n'), f = L.length === 1 ? fit(s.line, max, 50, 2) : {rows: L, z: Math.min(...L.map((r, k) => one(r, 50, max, k ? 500 : 700)))}, base = y + (strip ? 40 : 36), step = f.rows.length > 1 ? lead(f.rows[0], f.rows[1], f.z, side(en), {base: 1.32, gap: f.z * .16}) : 0;
  return o + f.rows.map((r, k) => start(en, x, base + (f.rows.length === 1 ? 92 : 68 + f.z * 1.24 - step + (step - f.z * 1.24) * .3) + k * step, r, f.z, fg, k && L.length > 1 ? 500 : 700)).join('') + url(strip ? y + 246 : s.kind === 'story' ? base + 208 : 1294, 46);
}

/* ── المشهد البطل ── */
const DISC = /^<circle cx="540" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)" \/>/;
/** المشهد بتعديلات المواصفة (swap وhide وhalo)، بلا مكان ولا مقياس. */
function heroArt(s: Still) {
  if (!ART[s.art!]) throw new Error('لا مشهد بهذا الاسم: ' + s.art);
  let art = ART[s.art!](ctx(s)); (s.swap || []).forEach(([q, r]) => { const n = art.replace(new RegExp(q, 'g'), r); if (n === art) throw new Error('نمط swap لا يطابق شيئاً: ' + q); art = n; }); (s.hide || []).forEach((q) => { const x = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); art = art.replace(new RegExp(`<text [^>]*>${x}</text>|<path d="[^"]*${x}[^"]*"[^>]*/>`, 'g'), ''); });
  return s.halo === undefined ? art : art.replace(DISC, (_, y, r, c) => s.halo ? C(W / 2, +y, +r * s.halo, c) : '');
}
function hero(s: Still, top: number) {
  const name = s.art!, free = FREE.has(name) || name.endsWith('poster'), [a, z] = s.span || (free ? [590, 1290] : [596, 1400]), end = footAt(s) - (s.band ? 6 : 16) + (s.dy || 0), k = s.scale ?? Math.min(1.15, (end - top) / (z - a)); let art = heroArt(s), back = '';
  // قرص الخلفية ينزل عن العنوان إن صعد عليه
  const m = art.match(DISC); if (m) { const r = +m[2] * k; art = art.slice(m[0].length); back = C(W / 2, Math.max(end - (z - +m[1]) * k, top + r - 8), r, m[3]); }
  return back + `<g transform="translate(${W / 2 + (s.dx || 0)} ${end}) scale(${k}) translate(-540 ${-z})">${art}</g>`;
}

/* ── رسومات الخطوات ── كل واحدة حول الصفر، نصف قطرها نحو ٨٠ */
const spin = (r: number, col: string, w: number, back = false) => `<g transform="scale(${back ? -1 : 1} 1)">` + P(`M${-r * .5} ${-r * .87} A${r} ${r} 0 1 1 ${-r * .94} ${-r * .34}`, col, w) + D(`M${-r * .5 - w * 2.1} ${-r * .87 - w * .3} L${-r * .5 + w * .9} ${-r * .87 - w * 1.9} L${-r * .5 + w * .7} ${-r * .87 + w * 1.7}Z`, col) + '</g>';
const tick = (col: string, w = 13) => P('M-24 2 L-6 20 L26 -18', col, w), tick2 = (col: string, w = 13) => P('M-52 4 L-26 30 L26 -30 M-8 26 L-4 30 L48 -30', col, w);
const shield = (col: string) => D('M0 -76 L62 -54 V2 Q62 54 0 80 Q-62 54 -62 2 V-54Z', col);
/** نافذة صغيرة بلا شريط عنوان: الشريط لا يُقرأ بهذا الحجم. */
const pane = (w: number, h: number, col: string) => R(-w / 2, -h / 2, w, h, 26, col) + D(`M${-w / 2 + 9} ${-h / 2 + 54} H${w / 2 - 9} V${h / 2 - 27} q0 18 -18 18 H${-w / 2 + 27} q-18 0 -18 -18Z`, WH) + [RED, GOLD, GREEN].map((q, i) => C(-w / 2 + 34 + i * 28, -h / 2 + 29, 9, q)).join('');
const MINI: Record<string, (c: Ctx) => string> = {
  ad: (c) => R(-60, -76, 120, 146, 18, NAVY) + R(-48, -64, 96, 88, 10, MIST) + G(0, -18, item.bag(GOLD), .62) + R(-36, 40, 72, 14, 7, c.p.pop) + cursor(26, 14, .95),
  funnel: (c) => D('M-82 -72 H82 L56 -24 H-56Z', BLUE) + D('M-52 -12 H52 L30 30 H-30Z', SKY) + D('M-26 42 H26 L16 78 H-16Z', c.p.pop) + C(58, 10, 27, RED) + R(41, 4, 34, 12, 4, WH),
  compare: (c) => R(-70, -4, 32, 62, 7, SKY) + R(-34, 12, 32, 46, 7, c.p.pop) + R(14, -20, 32, 78, 7, SKY) + R(50, -66, 32, 124, 7, c.p.pop) + R(-84, 62, 180, 9, 4, NAVY),
  report: (c) => G(0, 22, env(150, GOLD, 1, G(0, -52, R(-52, -46, 104, 120, 10, WH, `stroke="${NAVY}" stroke-width="6"`) + R(-34, -4, 16, 26, 4, SKY) + R(-8, -22, 16, 44, 4, c.p.pop) + R(18, -14, 16, 36, 4, BLUE)))),
  renew: (c) => G(0, 8, cal(136, 136, GOLD, G(0, 26, spin(27, c.p.pop, 11)))),
  bell: () => G(0, 4, bell(GOLD), .84, -9) + P('M-88 -34 q-14 24 -2 48 M88 -34 q14 24 2 48', GOLD, 9),
  lock: () => G(0, 4, lock(GOLD, 0, NAVY), .8),
  panel: (c) => pane(168, 142, NAVY) + [0, 1].map((i) => R(-62, 4 + i * 28, 88, 17, 8, i ? SKY : c.p.pop) + C(54, 12.5 + i * 28, 9, GREEN)).join(''),
  id: (c) => { const q = c.en ? 1 : -1; return R(-88, -64, 176, 122, 18, WH) + G(-44 * q, -4, face(38, c.p.pop, undefined, MIST)) + [0, 1].map((r) => [0, 1, 2, 3].map((k) => C((12 + k * 19) * q, -34 + r * 25, 6.5, r ? SKY : NAVY)).join('')).join('') + G(52 * q, 44, C(0, 0, 37, GOLD) + P('M-25 0 Q0 -29 25 0 Q0 29 -25 0Z', NAVY, 6) + C(0, 0, 8, NAVY) + P('M-19 19 L19 -19', GOLD, 17) + P('M-19 19 L19 -19', NAVY, 6.5)); },
  seal: (c) => Array.from({length: 12}, (_, i) => C(62 * Math.cos(i * Math.PI / 6), 62 * Math.sin(i * Math.PI / 6), 18, c.p.pop)).join('') + C(0, 0, 64, c.p.pop) + C(0, 0, 50, 'none', `stroke="${WH}" stroke-width="5"`) + tick(WH),
  blocks: (c) => R(-76, 26, 152, 46, 12, 'none', `stroke="${SKY}" stroke-width="7" stroke-dasharray="15 11"`) + R(-76, -76, 152, 38, 12, SKY) + G(8, 4, R(-76, -30, 152, 48, 12, c.p.pop), 1, -7) + cursor(28, 8, .95),
  cart: () => G(8, 2, cart(NAVY, G(-90, -130, item.shirt(GREEN), 1.05) + G(-4, -130, item.scent('#7C5CE0'), 1.05) + G(82, -130, item.bag(GOLD), 1.05)), .4),
  opened: () => G(-6, 26, env(136, GOLD, 1, G(0, -44, R(-46, -34, 92, 100, 8, WH, `stroke="${NAVY}" stroke-width="6"`) + R(-28, -14, 56, 9, 4, SKY) + R(-28, 6, 40, 9, 4, SKY)))) + cursor(34, 14, 1),
  clock: (c) => R(-13, -92, 26, 26, 6, SKY) + R(-24, -98, 48, 16, 8, SKY) + C(0, 6, 72, SKY) + C(0, 6, 57, WH) + D('M0 -51 A57 57 0 0 1 49 -22 L0 6Z', c.p.pop, 'opacity=".55"') + P('M0 6 V-28 M0 6 L24 20', NAVY, 10) + C(0, 6, 8, NAVY),
  climb: () => G(-42, 38, face(48, BLUE)) + G(44, -32, C(0, 0, 58, GOLD) + face(50, '#7C5CE0')) + P('M-52 -22 Q-50 -66 -22 -72', GOLD, 11) + D('M-28 -92 L4 -74 L-24 -52Z', GOLD),
  status: () => pane(168, 140, BLUE) + C(0, 24, 29, GOLD) + T(0, 42, '!', 50, NAVY),
  own: (c) => G(0, 24, rackbox(200, 2, NAVY, BLUE, 1), .68) + D('M-40 -46 L-48 -92 L-20 -70 L0 -100 L20 -70 L48 -92 L40 -46Z', GOLD) + C(0, -62, 6, c.p.pop),
  backup: (c) => [2, 1, 0].map((i) => R(-50, -48 + i * 34, 100, 34, 0, i % 2 ? SKY : BLUE) + `<ellipse cx="0" cy="${-14 + i * 34}" rx="50" ry="14" fill="${i % 2 ? SKY : BLUE}"/>`).join('') + `<ellipse cx="0" cy="-48" rx="50" ry="14" fill="${MIST}"/>` + G(48, 30, C(0, 0, 42, WH) + spin(23, c.p.pop, 10, true)),
  wall: (c) => [0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => R(-84 + k * 58, -66 + r * 36, 52, 30, 5, (k + r) % 2 ? '#E8946B' : '#D97B50')).join('')).join('') + G(4, 6, shield(WH), .9) + G(4, 6, shield(c.p.pop), .74) + G(4, 6, tick(WH), .95),
  grow: (c) => [0, 1, 2].map((i) => R(-76 + i * 54, 20 - i * 40, 46, 40 + i * 40, 8, [SKY, BLUE, c.p.pop][i])).join('') + C(-34, -42, 32, GOLD) + P('M-34 -58 V-26 M-50 -42 H-18', NAVY, 9) + R(-88, 64, 176, 9, 4, NAVY),
  order: (c) => G(-6, -6, item.bag(GOLD), 1.18) + G(40, 48, C(0, 0, 36, c.p.deep) + G(0, 0, tick2(WH), .52)),
  tap: (c) => R(-88, -68, 176, 54, 27, WH) + R(-52, -47, 74, 12, 6, c.p.deep) + R(-88, -4, 176, 54, 27, WH, 'opacity=".6"') + R(-52, 17, 50, 12, 6, c.p.deep, 'opacity=".6"') + hand(40, -30, .6),
  team: () => G(-54, 14, C(0, 0, 50, NAVY) + face(44, BLUE)) + G(54, 14, C(0, 0, 50, NAVY) + face(44, '#FF7A59')) + G(0, -14, C(0, 0, 58, NAVY) + face(52, '#7C5CE0')),
  seen: (c) => [MIST, '#CFF5DC', c.p.pop].map((f, i) => R(-82, -70 + i * 50, 164, 40, 20, f) + R(-14, -56 + i * 50, [70, 56, 84][i], 12, 6, i === 2 ? WH : '#9FB2C9')).join('') + G(-50, -50, tick('#7B8DA8', 13), .55) + G(-46, 0, tick2(c.p.deep, 15), .42) + G(-50, 50, P('M10 8 Q8 -8 -12 -6 M-4 -16 L-14 -6 L-4 4', WH, 7)),
  have: (c) => G(-56, -24, pot.lip('#B8344B'), .7) + G(-2, -16, pot.scent('#D64550'), .66) + G(56, -22, pot.tube('#E8806F', GOLD), .66) + R(-100, 18, 200, 70, 13, c.p.ink) + R(-22, 46, 44, 12, 6, GOLD),
  missing: (c) => G(-84, 26, pot.lip('#B8344B'), .6) + G(84, 26, pot.serum('#D64550', c.p.ink), .6) + D('M-30 -70 H30 V-34 H46 V78 Q46 86 38 86 H-38 Q-46 86 -46 78 V-34 H-30Z', WH, `fill-opacity=".55" stroke="${c.p.ink}" stroke-width="7" stroke-dasharray="15 11" stroke-linejoin="round"`) + T(0, 52, c.S('؟', '?'), 78, c.p.ink) + R(-122, 88, 244, 9, 4, c.p.ink),
  shade: (c) => ['#F6D5B5', '#A8683F', '#DDA877'].map((f, i) => G([-74, 74, 0][i], i === 2 ? -4 : 6, C(0, 0, i === 2 ? 62 : 42, WH) + C(0, 0, i === 2 ? 53 : 34, f))).join('') + G(0, 66, C(0, 0, 29, c.p.ink) + G(0, 0, tick(WH, 15), .56)),
  wash: () => pot.wash('#7FB7A6'), serum: () => pot.serum('#D9793B', '#4B2614'), cream: () => pot.jar('#F3E2CF', '#C9482E'), sun: () => pot.tube('#FFF8EC', '#4B2614') + C(0, -18, 27, GOLD) + Array.from({length: 8}, (_, i) => G(0, -18, D('M-6 -31 L6 -31 L0 -42Z', GOLD), 1, i * 45)).join(''),
};
const mini = (c: Ctx, st: Step, x: number, y: number, k = 1, r = 0) => { if (st.art.startsWith('pack:')) return G(x, y, `<g data-pack="${st.art.slice(5)}">${c.pic(st.art.slice(5), 0, 92, 184)}</g>`, k, r); if (!MINI[st.art]) throw new Error('لا رسمة خطوة بهذا الاسم: ' + st.art); return G(x, y, MINI[st.art](c), k, r); };

/* ── تخطيطات الشرح ── كل واحد شكلٌ يحمل الخطوات، من top إلى end. يُرسم بترتيب العربية، وX وmir يعكسانه للإنجليزي. */
export type Lay = (c: Ctx, st: Step[], s: Still, top: number, end: number, X: (x: number) => number, mir: (z: string) => string) => string;
const LAYOUT: Record<string, Lay> = {
  /** فاتورة تخرج من الطابعة: الخطوات بنودها، والخلاصة مجموعها. */
  receipt: (c, st, s, top, end, X) => { const {pop, deep} = s.palette, y0 = top + 26, pap = y0 + 46, bot = end - 34, tot = s.total ? 176 : 76, rh = (bot - tot - pap - 24) / st.length;
    let o = R(64, y0, 952, 96, 34, NAVY) + R(108, y0 + 36, 864, 24, 12, '#051626') + C(X(100), y0 + 22, 8, pop) + D(`M136 ${pap} H944 V${bot} ` + Array.from({length: 16}, (_, i) => `L${944 - i * 50.5 - 25.25} ${bot + 26} L${944 - (i + 1) * 50.5} ${bot}`).join(' ') + 'Z', WH) + R(136, pap, 808, 12, 0, '#C9D5E4');
    st.forEach((q, i) => { const y = pap + 24 + i * rh, m = y + rh / 2; o += num(X(876), m, c.N(i + 1), i % 2 ? NAVY : deep, WH, 1, 37) + say(c, X(818), m - 6, q, 480, NAVY) + mini(c, q, X(236), m, Math.min(1, rh / 196)) + (i < st.length - 1 || !s.total ? P(`M172 ${y + rh} H908`, '#B4C3D6', 5, 'stroke-dasharray="1 15"') : ''); });
    const y = pap + 24 + st.length * rh; if (s.total) o += R(172, y, 736, 7, 3, NAVY) + start(c.en, X(904), y + 72, s.total[0], 54, NAVY) + start(!c.en, X(176), y + 71, s.total[1], one(s.total[1], 46, 500), deep);
    let x = 330; [6, 12, 5, 5, 16, 7, 5, 12, 6, 18, 5, 9, 6, 6, 14, 5, 10, 5, 16, 6, 5, 12, 7, 5, 14, 6].forEach((w, i) => { if (x < 750) o += R(x, bot - 66, w, 46, 0, NAVY); x += w + (i % 3 ? 7 : 11); }); return o; },
  /** عمود إرشاد: كل خطوة لوحة سهم تشير يميناً ثم يساراً. */
  signpost: (c, st, s, top, end, X, mir) => { const {pop, deep} = s.palette, a = top + 112, gap = 24, h = (end - 34 - a - gap * (st.length - 1)) / st.length;
    let o = D(`M-20 ${end + 4} C180 ${end - 74} 420 ${end - 92} 620 ${end - 60} S980 ${end - 70} 1100 ${end - 30} V${end + 4}Z`, '#CFE0F2') + R(514, top + 70, 52, end - top - 70, 0, WOOD) + R(550, top + 70, 16, end - top - 70, 0, BARK) + G(540, top + 62, C(0, 0, 40, BLUE) + `<ellipse cx="0" cy="0" rx="17" ry="38" fill="none" stroke="${WH}" stroke-width="5"/>` + P('M-38 0 H38', WH, 5));
    st.forEach((q, i) => { const y = a + i * (h + gap), left = i % 2 === 0, x1 = left ? 134 : 56, x2 = left ? 1024 : 946, f = [pop, NAVY, deep, BLUE][i % 4], nx = left ? 960 : 880;
      const d = left ? `M${x1 + 56} ${y} H${x2 - 16} q16 0 16 16 V${y + h - 16} q0 16 -16 16 H${x1 + 56} L${x1 - 24} ${y + h / 2}Z` : `M${x2 - 56} ${y} H${x1 + 16} q-16 0 -16 16 V${y + h - 16} q0 16 16 16 H${x2 - 56} L${x2 + 24} ${y + h / 2}Z`;
      o += `<g transform="rotate(${[-1.1, .9, -.7, 1][i % 4] * (c.en ? -1 : 1)} 540 ${y + h / 2})">` + mir(`<g transform="translate(0 9)" opacity=".16">${D(d, NAVY)}</g>` + D(d, f)) + num(X(nx), y + h / 2, c.N(i + 1), WH, f, 1, 38) + say(c, X(nx - 62), y + h / 2 - 6, q, 540, WH) + mini(c, q, X(left ? 250 : 164), y + h / 2, Math.min(1, h / 214)) + '</g>'; });
    return o; },
  /** رسالة مطويّة كالأكورديون تخرج من ظرفها: كل طيّة خطوة. */
  letter: (c, st, s, top, end, X) => { const {pop, deep} = s.palette, a = top + 26, h = (end - 128 - a) / st.length, L = (i: number) => i % 2 ? 176 : 132;
    let o = D(`M84 ${end - 150} L540 ${end - 420} L996 ${end - 150} V${end} H84Z`, deep);
    [...st, null].forEach((q, i) => { const y = a + i * h, y2 = q ? y + h : end, m = y + h / 2; o += D(`M${L(i)} ${y} H${W - L(i)} L${W - L(i + 1)} ${y2} H${L(i + 1)}Z`, i % 2 ? '#DEE9F6' : WH) + (i ? P(`M${L(i)} ${y} H${W - L(i)}`, '#B9CADF', 4) : '');
      if (q) o += num(X(868), m, c.N(i + 1), i % 2 ? NAVY : deep, WH, 1, 37) + say(c, X(810), m - 6, q, 458, NAVY) + mini(c, q, X(250), m, Math.min(1, h / 200)); });
    const lip = `M84 ${end + 4} L470 ${end - 74} Q540 ${end - 98} 610 ${end - 74} L996 ${end + 4}Z`; return o + D(`M84 ${end - 150} L540 ${end - 40} L996 ${end - 150} V${end + 4} H84Z`, pop) + D(lip, pop) + D(lip, deep, 'opacity=".42"'); },
  /** منارة: كل حزام في برجها خطوة، ورسمته في السماء بجنبه. */
  lighthouse: (c, st, s, top, end, X, mir) => { const {pop, deep} = s.palette, ax = 400, ty = top + (c.en ? 196 : 178), h = (end - ty) / st.length, half = (y: number) => 262 + (y - ty) / (end - ty) * 118;
    let o = `<g opacity=".2">` + D(`M${ax} ${ty - 84} L1080 ${ty - 158} V${ty + 40}Z`, GOLD) + D(`M${ax} ${ty - 84} L0 ${ty - 146} V${ty - 6}Z`, GOLD) + '</g>' + [[1030, 640], [70, 560], [1000, 900], [40, 760], [1010, 480]].map(([x, y]) => C(x, y, 5, WH, 'opacity=".55"')).join('');
    st.forEach((_, i) => { const y = ty + i * h, e1 = half(y), e2 = half(y + h); o += D(`M${ax - e1} ${y} H${ax + e1} L${ax + e2} ${y + h + 1} H${ax - e2}Z`, i % 2 ? deep : WH); });
    o = mir(o + R(ax - 304, ty - 24, 608, 32, 10, '#5E7FA8') + R(ax - 118, ty - 142, 236, 120, 6, '#FFE9B8') + C(ax, ty - 84, 40, GOLD) + [-118, -44, 32, 106].map((x) => R(ax + x, ty - 142, 12, 120, 0, '#5E7FA8')).join('') + D(`M${ax - 146} ${ty - 138} L${ax} ${ty - 236} L${ax + 146} ${ty - 138}Z`, pop) + C(ax, ty - 240, 11, GOLD));
    st.forEach((q, i) => { const m = ty + (i + .5) * h, e1 = half(ty + i * h), odd = i % 2; o += num(X(ax + e1 - 54), m, c.N(i + 1), odd ? WH : deep, odd ? deep : WH, 1, 35) + say(c, X(ax + e1 - 108), m - 6, q, e1 * 2 - 150, odd ? WH : NAVY, 50, 36) + mini(c, q, X(ax + half(m) + 152 - i * 6), m, Math.min(1, h / 204)); });
    return o; },
  /** بيت مقطوع نرى غرفه: كل غرفة خطوة. */
  house: (c, st, s, top, end, X, mir) => { const {pop, deep} = s.palette, ry = top + (s.title.includes('\n') ? 206 : 246), fl = 18, h = (end - ry - fl * 2) / 2, w = 442;
    let o = mir(R(772, top + 66, 78, 124, 6, '#D97B50') + R(757, top + 50, 108, 30, 6, '#B85F38') + D(`M16 ${ry + 8} L540 ${top + 20} L1064 ${ry + 8}Z`, deep) + D(`M100 ${ry + 8} L540 ${top + 62} L980 ${ry + 8}Z`, pop)) + G(540, ry - 70, C(0, 0, 60, NAVY) + C(0, 0, 47, '#FFE9B8') + R(-5, -47, 10, 94, 0, NAVY) + R(-47, -5, 94, 10, 0, NAVY)) + R(70, ry, 940, end - ry + 4, 0, NAVY);
    st.forEach((q, i) => { const cx = X(i % 2 ? 310 : 770), y = ry + fl + (i > 1 ? h + fl : 0), sg = c.en ? 1 : -1, x0 = cx - sg * (w / 2 - 28), k = Math.min(1.08, (h - 166) / 184); o += R(cx - w / 2, y, w, h, 0, [MIST, '#FBE7BF', '#CDEFEA', '#F9D9CB'][i]) + R(cx - w / 2, y + h - 12, w, 12, 0, WOOD) + mini(c, q, cx + sg * 30, y + 24 + 98 * k, k) + num(x0 + sg * 36, y + 54, c.N(i + 1), NAVY, WH, 1, 36) + say(c, x0, y + h - 84, q, w - 52, NAVY, 50, 36); });
    return o; },
  /** محادثة: كل خطوة فقاعة من طرف. */
  chat: (c, st, s, top, end, X, mir) => { const {pop, deep} = s.palette, a = top + 30, gap = 34, h = (end - 40 - a - gap * (st.length - 1)) / st.length; let o = '';
    st.forEach((q, i) => { const y = a + i * (h + gap), right = i % 2 === 0, x1 = right ? 60 : 176, x2 = right ? 904 : 1020, m = y + h / 2, bg = [WH, pop, '#D9FBE4', GOLD][i % 4], sg = right ? 1 : -1, tx = right ? x2 : x1;
      o += mir(R(x1, y, x2 - x1, h, 40, bg) + D(`M${tx - sg * 62} ${y + h - 4} Q${tx + sg * 6} ${y + h - 2} ${tx + sg * 38} ${y + h + 22} Q${tx + sg * 4} ${y + h - 22} ${tx} ${y + h - 64}Z`, bg)) + G(X(right ? 976 : 104), y + h - 34, C(0, 0, 60, '#163E72') + face(54, [deep, '#7C5CE0', BLUE, '#FF7A59'][i % 4]))
        + num(X(x2 - 62), m, c.N(i + 1), NAVY, WH, 1, 36) + say(c, X(x2 - 116), m - 6, q, 478, NAVY) + mini(c, q, X(x1 + 126), m, Math.min(1, h / 200)); });
    return o; },
};
/** تخطيطات ترسم عنوانها بنفسها لأنه جزء من الشكل. */
const OWN: Record<string, (c: Ctx, st: Step[], s: Still, end: number) => string> = {
  /** علبة ظلال مفتوحة: العنوان والوجه في المرآة، وكل خطوة لون في العلبة. */
  palette: (c, st, s, end) => { const p = s.palette, K = p.vivid, y1 = 588, y2 = end - 34, glass = R(92, 76, 896, 462, 44, '#EEF6F3'), w = 278, h = y2 - y1 - 158, py = y1 + 48, by = y2 - 62, hz = Math.min(...st.map((q) => one(q.h, 50, w - 54))), sub = (x: string) => { const z = one(x, 33, w - 50, 500); return z >= 30 ? {z, rows: [x]} : fit(x, w - 50, 33, 2, 500); };
    let o = R(56, 40, 968, 534, 74, K) + glass + `<defs><clipPath id="glass">${glass}</clipPath></defs><g clip-path="url(#glass)">` + D('M560 40 L700 40 L380 580 L240 580Z', WH, 'opacity=".75"') + D('M740 40 L778 40 L458 580 L420 580Z', WH, 'opacity=".75"') + G(304, 372, bust('#2B2320', p.pop, false, 0) + C(57, -166, 7, '#2B2320'), .84) + '</g>';
    o += title(s, 938, 98, s.size || 98, 480, p.ink).svg + [190, 780].map((x) => R(x, 560, 110, 42, 12, GOLD)).join('') + R(56, y1, 968, y2 - y1, 74, K) + R(78, y1 + 22, 924, y2 - y1 - 44, 54, 'none', `stroke="${p.pop}" stroke-width="4" opacity=".5"`);
    st.forEach((q, i) => { const x = 827 - i * (w + 20) + 11, f = sub(q.s); o += R(x - w / 2, py, w, h, 34, ['#FBE6DF', '#F7CDC1', '#F0AD9B'][i]) + R(x - w / 2 + 9, py + 9, w - 18, h - 18, 26, 'none', `stroke="${WH}" stroke-width="4" opacity=".7"`) + mini(c, q, x - 6, py + h * .375, .94) + num(x + w / 2 - 42, py + 42, c.N(i + 1), K, WH, 1, 29)
      + T(x, py + h - 106, q.h, hz, p.ink) + f.rows.map((r, k) => T(x, py + h - 58 + k * 38 + (f.rows.length === 1 ? 8 : 0), r, f.z, p.ink, 'middle', 500)).join(''); });
    return o + R(150, by - 25, 780, 50, 25, p.deep) + R(300, by - 9, 560, 18, 9, p.pop) + R(262, by - 14, 62, 28, 6, GOLD) + D(`M264 ${by - 14} C230 ${by - 34} 186 ${by - 20} 170 ${by} C186 ${by + 20} 230 ${by + 34} 264 ${by + 14}Z`, '#F19C9C'); },
  /** درج نازل للباب: كل درجة خطوة، وتحت الدرج أدراجه، والشمس تنتظر برّا. */
  stairs: (c, st, s, end) => { const p = s.palette, n = st.length, w = 208, x0 = 1046, rise = 82, low = 268, g = end - 14, sx = 200, sy = 498, SUN = '#FFF6E6';
    let o = C(sx, sy, 106, SUN) + Array.from({length: 12}, (_, i) => G(sx, sy, D('M-15 -126 L15 -126 L0 -164Z', SUN), 1, i * 30)).join('') + title(s, W - 64, 52, s.size || 112, 952, look(s).ink).svg;
    o += G(114, g, R(-96, -404, 192, 404, 12, p.ink) + R(-78, -386, 156, 386, 4, SUN) + D('M-78 -386 L-40 -352 V0 H-78Z', p.vivid) + C(-50, -178, 8, GOLD)) + lady(134, g - 158, .95, '#C9482E', '#2B2320', 0, 0, '');
    st.forEach((q, i) => { const x2 = x0 - i * w, H = low + (n - 1 - i) * rise, y = g - H, cx = x2 - w / 2, f = fit(q.s, w - 14, 35, 2, 500); o += R(x2 - w, y, w + 1, H, 0, i % 2 ? '#B96D43' : p.vivid) + R(x2 - w - 14, y, w + 14, 20, 6, p.ink) + mini(c, q, cx - 4, y - 96, .96) + num(cx, y + 62, c.N(i + 1), p.pop, p.ink, 1, 30)
      + T(cx, y + 147, q.h, one(q.h, 58, w - 16), WH) + f.rows.map((r, k) => T(cx, y + 197 + k * 41, r, f.z, WH, 'middle', 500)).join('') + Array.from({length: n - 1 - i}, (_, k) => R(x2 - w + 16, g - (k + 1) * rise + 8, w - 32, rise - 16, 9, p.deep, 'opacity=".5"') + C(cx, g - (k + .5) * rise, 9, p.pop)).join(''); });
    return o + R(0, g, W, 18, 0, p.deep); },
};
for (const m of [SHOPS, LYN, LYN2, LAV, SYC, IRAQ]) { Object.assign(MINI, m.MINI); Object.assign(LAYOUT, m.LAYOUT); Object.assign(OWN, m.OWN); }
/** للكتّاب في ملفاتهم: أدوات النص والخطوات والأيقونات نفسها. */
export {title, say, mini, one, start, look, footAt, spin, tick, tick2, shield, pane};
function explain(s: Still) {
  const c = ctx(s), st = s.steps || [], end = footAt(s), en = latin(s); if (OWN[s.layout!]) return OWN[s.layout!](c, st, s, end);
  if (!LAYOUT[s.layout!]) throw new Error(`لا تخطيط بهذا الاسم: ${s.layout}. المتاح: ${[...Object.keys(LAYOUT), ...Object.keys(OWN)].join('، ')}`);
  const h = title(s, en ? 64 : W - 64, 52, s.size || 106, 952, look(s).ink);
  return LAYOUT[s.layout!](c, st, s, h.end, end, (x) => en ? W - x : x, (z) => en ? `<g transform="translate(${W} 0) scale(-1 1)">${z}</g>` : z) + h.svg;
}
/** الصورة بهيئة العلامة: المشهد والنصوص والخطوات تُسلَّم للهيئة جاهزة، وهي تركّب الإطار والتوقيع. */
function dressed(s: Still, skin: Skin): string {
  const tone = s.tone === 'light' || s.tone === 'deep' ? s.tone : 'vivid', own = s.bg || s.tone === 'pop' ? {} : skin.ground?.(s.palette, tone) || {}, l = look(s), g = {bg: l.bg, ink: l.ink, hi: l.light ? s.palette.vivid : s.palette.pop, ...own}, q: Still = {...s, bg: g.bg}, art = <Q,>(fn: () => Q) => withFont(skin.artFont || skin.font, fn, true);
  const free = !!s.art && (FREE.has(s.art) || s.art.endsWith('poster')), c = {...ctx(q), ink: g.ink, hi: g.hi}, seen = art(() => s.kind !== 'explainer' ? heroArt(q) : s.packs?.length || s.note ? '' : explain(q)), n = (s.steps || []).length;
  const shot: Shot = {kind: s.kind, H: tall(s), T: s.grain ?? 3, t: s.at ?? 8, d: (s.at ?? 8) + 1, i: 0, n: 1, last: true, k: 1, en: latin(s), tone, p: s.palette, ...g, title: s.title, say: s.line, sayIn: 1, sub: '', note: s.note || '', packs: (s.packs || []).map((key) => ({key, ratio: s.picRatio?.[key] || 1, draw: (x, y, h) => `<g data-pack="${key}">${c.pic(key, x, y, h)}</g>`})), url: s.url, brand: s.brand || '', cta: s.cta || '', app: s.app, logo: s.logo, logoOn: s.logoOn, ratio: s.ratio, band: s.band,
    name: s.art || s.layout || '', mark: '', art: seen, free, span: s.span || (free ? [590, 1290] : [596, 1400]), off: 0, total: s.total, steps: n ? s.steps!.map((x, i) => ({n: c.N(i + 1), h: x.h, s: x.s, pic: (a, b, k = 1, r = 0) => art(() => mini(c, x, a, b, k, r))})) : undefined};
  const out = skin.compose(shot); if (s.note && !out.includes('data-note')) throw new Error('الهيئة لم تكتب التنبيه اللازم: ' + s.note);
  const gone = [...(s.packs || []), ...(s.steps || []).filter((x) => x.art.startsWith('pack:')).map((x) => x.art.slice(5))].filter((k) => !out.includes(`data-pack="${k}"`)); if (gone.length) throw new Error('عبوة لم تظهر في الصورة: ' + gone.join('، '));
  return out;
}
export function still(s: Still): string {
  if (s.skin) { const k = SKINS[s.skin]; if (!k) throw new Error('هيئة غير معروفة: ' + s.skin); return withFont(k.font, () => dressed(s, k)); }
  const {bg, ink} = look(s), H = tall(s), en = latin(s), base = R(0, 0, W, H, 0, bg) + (s.grain === 0 ? '' : drift(s.grain ?? 3, ink)), tail = `<g data-p="foot" data-y="${footAt(s)}">${foot(s)}</g>`;
  if (s.kind === 'explainer') return base + `<g data-p="art">${explain(s)}</g>` + tail;
  const story = s.kind === 'story', h = title(s, en ? 64 : W - 64, story ? (s.title.includes('\n') ? 186 : 260) : 48, s.size || (story ? 146 : 130), 952, ink);
  return base + `<g data-p="art">${hero(s, h.end + (story ? 44 : 30))}</g>` + h.svg + tail;
}
