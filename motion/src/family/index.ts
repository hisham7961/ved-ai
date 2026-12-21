/* تركيب العائلة: خلفية اللون، افتتاحية العنوان، شعار ثابت، ثم مشهد مرسوم لكل سطر.
   الانتقال يذوب بمربّعات من شعار لينوميا نفسه. */
import {W, H, T, TR, TL, R, cl, e, sin, fit, type Ctx, type Pal} from './kit';
import {QR} from './qr';
import {TRACK} from './track';
import {OTP} from './otp';
import {SOCIAL} from './social';
export type Beat = {art: string; tone?: 'vivid' | 'light' | 'deep'};
export type Word = {w: string; s: number};
export type FamilyPlan = {fps: number; frames: number; lang?: 'ar' | 'en'; palette: Pal; logo: string; logoOn: string; brand: string; url: string; example?: string;
  cues: {start: number; end: number}[]; words: Word[][]; phrases: {t: string; s: number; e: number}[]; captions: string[]; beats: Beat[]};
type Scene = (c: Ctx) => string;
const ART: Record<string, Scene> = {...QR, ...TRACK, ...OTP, ...SOCIAL};
const bare = (s: string) => s.replace(/[\u064B-\u0652\u0640،؟.,?!«»]/g, '').toLowerCase();
const AR = (n: number | string) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const FADE = .5;
const ground = (p: FamilyPlan, i: number) => { const tone = p.beats[i].tone || 'light'; return {bg: p.palette[tone], ink: tone === 'light' ? p.palette.ink : tone === 'deep' ? '#FFFFFF' : p.palette.on}; };
/* مربّعات الشعار تطفو على الخلفية: حركة هادئة دائمة، فرقها خفيف عن الأرضية. */
const drift = (t: number, ink: string) => { let o = ''; for (let k = 0; k < 16; k++) { const sp = 26 + (k * 7) % 22, z = 34 + (k * 13) % 54, y = 1980 - ((t * sp + k * 331) % 2060), x = (k * 197 + 60) % 1040; o += `<rect x="${(x + 16 * sin(t, .11, k)).toFixed(1)}" y="${y.toFixed(1)}" width="${z}" height="${z}" fill="${ink}" opacity=".055"/>`; } return o; };
/* تخطيط البوستر: عنوان كبير فوق، رسمة بطلة، ثم مربّع الشعار وبجنبه المنطوق سطرين. */
const FOOT = 1344;
const FREE = new Set(['road', 'posterqr', 'posterotp', 'posterbox', 'empty', 'drag']);
function scene(p: FamilyPlan, i: number, T0: number) {
  const {start} = p.cues[i], next = i + 1 < p.cues.length ? p.cues[i + 1].start : p.frames / p.fps;
  const t = T0 - start, d = next - start, {bg, ink} = ground(p, i), en = p.lang === 'en', tone = p.beats[i].tone || 'light';
  const at = (w: string, fb = .6) => { const want = w.split('|').map(bare); const hit = p.words[i].find((x) => want.some((q) => bare(x.w).includes(q))); return hit ? Math.max(0, hit.s - start - .06) : fb; };
  const c: Ctx = {t, d, at, p: p.palette, hi: tone === 'light' ? p.palette.vivid : p.palette.pop, ink, logo: tone === 'light' ? p.logo : p.logoOn, bg, en, S: (a, z) => en ? z : a, N: (n) => en ? String(n) : AR(n)};
  const art = p.beats[i].art; let o = R(0, 0, W, H, 0, bg) + drift(T0, ink);
  const free = FREE.has(art); o += free ? ART[art](c) : `<g transform="translate(540 960) scale(.9) translate(-540 -1040)">${ART[art](c)}</g>`;
  const cap = fit(p.captions[i], 952, 146, 2), y0 = cap.rows.length === 1 ? 410 : 326;
  cap.rows.forEach((r, k) => { const q = i ? e(t, .08 + k * .09, .45) : 1, y = y0 + k * cap.z * 1.12 + (1 - q) * 46;
    o += `<g opacity="${q}">${en ? TL(64, y, r, cap.z, ink) : TR(1016, y, r, cap.z, ink)}</g>`; });
  // الشعار مفرّغ بلا خلفية: لون واحد على الأرضية القوية وألوانه الأصلية على الفاتحة
  o += `<image href="${tone === 'light' ? p.logo : p.logoOn}" x="${en ? 64 : W - 64 - 204}" y="${FOOT + 10}" width="204" height="216" preserveAspectRatio="xMidYMid meet"/>`;
  const last = i === p.cues.length - 1, ph = p.phrases.filter((x) => x.s < next - .02 && x.s >= start - .05 && T0 >= x.s).pop();
  if (ph) { const q = T0 < .5 ? 1 : e(T0, ph.s, .22), f = fit(ph.t, 700, last ? 50 : 54, 2), y = FOOT + (f.rows.length === 1 ? 104 : 72), x = en ? 304 : W - 304;
    o += `<g opacity="${.25 + .75 * q}">` + f.rows.map((r, k) => en ? TL(x, y + k * 62, r, f.z, ink) : TR(x, y + k * 62, r, f.z, ink)).join('') + '</g>'; }
  o += en ? T(1016, FOOT + 208, p.url, last ? 50 : 36, ink, 'end', last ? 700 : 500) : T(64, FOOT + 208, p.url, last ? 50 : 36, ink, 'start', last ? 700 : 500);
  return o;
}
export function frame(p: FamilyPlan, t: number): string {
  let i = 0; while (i + 1 < p.cues.length && t >= p.cues[i + 1].start) i++;
  const local = t - p.cues[i].start; let o = '';
  if (i && local < FADE) {
    // المشهد السابق يبقى تحت مربّعات تُكشف من جهة بداية القراءة
    const n = 8, z = W / n, m = Math.ceil(H / z); let cells = '';
    for (let x = 0; x < n; x++) for (let y = 0; y < m; y++) { const order = ((p.lang === 'en' ? x : n - 1 - x) / n) * .55 + (((x * 5 + y * 3) % 7) / 7) * .25, k = cl((local / FADE - order) / .2); if (k > 0) cells += `<rect x="${x * z + z / 2 * (1 - k) - 1}" y="${y * z + z / 2 * (1 - k) - 1}" width="${z * k + 2}" height="${z * k + 2}"/>`; }
    o = scene(p, i - 1, p.cues[i].start - .001) + `<defs><clipPath id="px">${cells}</clipPath></defs><g clip-path="url(#px)">${scene(p, i, t)}</g>`;
  } else o = scene(p, i, t);
  return o;
}
export {W, H};
