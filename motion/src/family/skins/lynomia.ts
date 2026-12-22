/* هيئة عائلة لنوميا: أرضية بلون المنتج، وشريط أبيض بعرض الشاشة تتكسّر حافتاه إلى مربّعات الشعار نفسه.
   الشعار بألوانه الرسمية على الشريط بلا صندوق حوله، والرابط على سطره، والمنطوق وحده فوقه. وفي الختام
   يمتدّ الشريط مربّعاً مربّعاً حتى يملأ الشاشة، ويكبر الشعار نفسه إلى وسطها: توقيع واحد لا اثنان. */
import {type Skin, type Shot, W, R, T, TL, TR, G, place, rows, mark, stores, storesWide, enter, noise, halo} from '../skin';
import {cl, e, b, lerp, sin, width} from '../kit';
const Z = 54, COLS = 20;
export type Strip = {bg: string; fg: string; line: string; rail?: {k: string; c: string}[]};
export const strip = (s: Shot): Strip => s.band && s.band !== true ? s.band as Strip : {bg: '#FFFFFF', fg: s.p.ink, line: s.p.pop};
const X = (s: Shot, x: number) => s.en ? W - x : x;
/** اللوح شريط بعرض الشاشة ارتفاعه rows خانات: مصمت حول الشعار والرابط، وحافتاه تتكسّران إلى مربّعات تطير بعيداً عن الشعار. rise يمدّه إلى الشاشة كلها. */
const panel = (s: Shot, f: Strip, top: number, tall: number, rise = 0, near = 7) => { const n = Math.ceil((s.H - top) / Z), up = Math.ceil(top / Z), rail = f.rail || [], by: Record<string, string> = {}, foot = top + tall * Z >= s.H;
  for (let r = -up; r < n; r++) for (let c = 0; c < COLS; c++) { const h = noise(c + 3, r + 41), far = c - near + 1, core = r >= 0 && r < tall && (foot && r > 0 || c < near || (r > 0 && r < tall - 1));
    let k = core ? 1 : r === 0 ? (h < .16 ? 0 : cl(1.12 - far * .045 - h * .55)) : r === tall - 1 ? cl(1.2 - far * .03 - h * .5) : r === -1 && c < 4 ? (h > .36 ? .74 - c * .13 : 0) : r === -1 && c > 16 && h > .62 ? .3 : r === -2 && c < 2 && h > .4 ? .34
      : r === tall ? (h > .34 + Math.abs(c - 4) * .035 ? .72 - h * .3 : 0) : r === tall + 1 ? (h > .7 && c < 13 ? .36 : 0) : r === tall + 2 && h > .88 ? .2 : 0;
    const loose = k > 0 && !core; if (loose) k *= .88 + .12 * sin(s.T, .2, h * 7); if (rise) k = Math.max(k, cl((rise * 1.42 - (Math.max(0, -r / up, (r - tall + 1) / 9) * .82 + h * .3)) / .2)); if (k < .1) continue;
    const z = Z * k + (k >= 1 ? 1 : 0), x = s.en ? c * Z : W - (c + 1) * Z, y = top + r * Z, col = loose && !rise && rail.length ? rail[Math.floor(h * 97) % rail.length].c : f.bg;
    by[col] = (by[col] || '') + `M${(x + (Z - Z * k) / 2).toFixed(1)} ${(y + (Z - Z * k) / 2).toFixed(1)}h${z.toFixed(1)}v${z.toFixed(1)}h-${z.toFixed(1)}z`; }
  return Object.entries(by).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join(''); };
/** hole مساحة لا تدخلها المربعات: تذوب قبلها بستين وحدة وترجع بعدها، فيبقى حول الشعار والشارتين فراغهما. */
const drift = (T0: number, ink: string, op = .055, n = 14, hole?: number[]) => { let o = ''; for (let k = 0; k < n; k++) { const z = 34 + (k * 13) % 54, y = 1980 - ((T0 * (26 + (k * 7) % 22) + k * 331) % 2060), x = (k * 197 + 60) % 1040 + 16 * sin(T0, .11, k), far = hole ? cl(Math.max(hole[0] - x - z, x - hole[2], hole[1] - y - z, y - hole[3]) / 60) : 1; if (far > 0) o += R(+x.toFixed(1), +y.toFixed(1), z, z, 0, ink, `opacity="${far < 1 ? (op * far).toFixed(3) : op}"`); } return o; };
function compose(s: Shot) {
  const f = strip(s), H = s.H, film = H === 1920, slim = s.kind === 'explainer', o0 = R(0, 0, W, H, 0, s.bg) + drift(s.T, s.ink);
  // خطوط الصفحة: لوح أعلاه top، ومركز سطر التوقيع cy، وصندوق الشعار
  const app = s.app && s.kind !== 'film' && !slim ? Z : 0, top = (film ? 1391 : slim ? 1188 : 1134) - app, cy = film ? 1490 - app / 3 : slim ? 1268 : 1242, bw = slim ? 190 : 264, bh = slim ? 134 : film ? 172 : 186, lw = Math.min(bw, bh * s.ratio), lx = X(s, 1016 - lw / 2);
  if (slim) { const x = X(s, 1016 - lw - 40), max = W - 168 - lw, z = Math.min(44, (max - width(s.url, 40) - 44) / width(s.say, 100) * 100), S = s.en ? TL : TR;
    return o0 + s.art + panel(s, f, top, 3, 0, COLS) + mark(s, lx, cy, bw, bh) + (z >= 35 ? S(x, cy + 15, s.say, z, f.fg) + T(X(s, 64), cy + 14, s.url, 40, f.fg, s.en ? 'end' : 'start') : S(x, cy - 12, s.say, Math.min(42, max / width(s.say, 100) * 100), f.fg) + S(x, cy + 48, s.url, 40, f.fg, 500)); }
  let o = o0; if (s.off < 1) {
    const z = film ? 134 : 128, one = rows(s.title, {x: 0, y: 0, max: 952, z, c: s.ink, en: s.en}).n === 1, y0 = film ? (one ? 402 : 330) : one ? 196 : 152;
    o += place(s, 60, film ? 552 : 344, 960, (film ? 654 : 596) - app, {max: film ? .92 : 1, bleed: true}) + rows(s.title, {x: X(s, 1016), y: y0, max: 952, z, lead: 1.15, c: s.ink, en: s.en, enter: ((q) => (i: number) => q(i) * (1 - (s.gone || 0)))(enter(s)), rise: 46}).svg;
    const c = {x: 540, max: 820, z: film ? 51 : 46, lead: 1.16, gap: 12, c: s.ink, a: 'middle' as const, en: s.en, x2: halo(s.bg)}, y = (film ? 1318 : 1040) - app;
    if (s.say) o += `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${rows(s.say, {...c, y: rows(s.say, {...c, y: 0}).n === 1 ? y : y - (film ? 12 : 26)}).svg}</g>`;
  }
  // امتداد الشريط ثم الشعار: ما كان في السطر يكبر إلى المركز
  const k = b(s.off, .3, .7); o += panel(s, f, top, app ? 5 : 4, cl(s.off / .7)); if (s.off >= 1) o += drift(s.T, s.p.vivid === f.bg ? f.line : s.p.vivid, .09, 9, [130, 500, 950, 1540]);
  o += mark(s, lerp(lx, 540, k), lerp(cy, 760, k), lerp(bw, 640, k), lerp(bh, 560, k));
  if (s.off) { const u = e(s.off, .55, .45), dark = s.p.vivid === f.bg, w = width(s.url, 66) + 130; o += G(540, 1262, R(-w / 2, -72, w, 144, 0, dark ? f.line : s.p.vivid) + T(0, 23, s.url, 66, dark ? f.fg : s.p.on), lerp(.86, 1, u), 0, u) + (s.cta ? T(540, 1140, s.cta, 60, f.fg, 'middle', 700, `opacity="${u.toFixed(2)}"`) : '') + stores(s, 540, 1446, 112, u); }
  if (app) { const h = film ? 76 : 84; o += T(X(s, 64), top + (film ? 96 : 108), s.url, 44, f.fg, s.en ? 'end' : 'start') + stores(s, X(s, 64 + storesWide(h) / 2), top + (film ? 160 : 178), h); }
  else if (s.off < .3) o += T(X(s, 64), cy + 15, s.url, 44, f.fg, s.en ? 'end' : 'start', 700, s.off ? `opacity="${(1 - s.off / .3).toFixed(2)}"` : '');
  return o;
}
const wipe = (prev: string, next: string, k: number, s: Shot) => { const n = 8, z = W / n, m = Math.ceil(s.H / z); let d = ''; for (let x = 0; x < n; x++) for (let y = 0; y < m; y++) { const o = ((s.en ? x : n - 1 - x) / n) * .55 + (((x * 5 + y * 3) % 7) / 7) * .25, q = cl((k - o) / .2); if (q > 0) d += `<rect x="${(x * z + z / 2 * (1 - q) - 1).toFixed(1)}" y="${(y * z + z / 2 * (1 - q) - 1).toFixed(1)}" width="${(z * q + 2).toFixed(1)}" height="${(z * q + 2).toFixed(1)}"/>`; }
  return prev + `<defs><clipPath id="lnw">${d}</clipPath></defs><g clip-path="url(#lnw)">${next}</g>`; };
export default {font: 'Plex', compose, wipe, wipeDur: .5, melt: true} as Skin;
