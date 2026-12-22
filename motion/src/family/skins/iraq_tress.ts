/* هيئة «الخصلة» لعراق كوزمتكس: خصلة شعر واحدة من داخل حرف Q في الشعار. كتلة لون تملأ أعلى الصفحة وعليها العنوان،
   تنزل على يسار المشهد وتنتهي بطرف مدبّب يعبر أرضه. تحتها ورقة فاتحة ثابتة عليها المنطوق والشعار بألوانه، وكل شيء على
   وسط واحد. الانتقال هو الشعر نفسه: يدخل من اليمين فيغطّي الصفحة، ويُقرأ عليه العنوان الجديد وحده، ثم يُرفع إلى مكانه
   خصلةً عن المشهد. والختام هو الحركة نفسها: الدعوة مكان العنوان، والشعار بألوانه مكان المشهد. */
import {type Skin, type Shot, type Tone, W, R, T, place, clip, mark, stores, badge, mix, lum, width, withFont} from '../skin';
import {D, cl, e, io, lerp, fit, sin, type Pal} from '../kit';
import {HANG, JOIN, fitPic, icon, keyOf, kufi, pictured, sill, wrap} from './kufi';
const CLEAR = 'Plex', f1 = (n: number) => +n.toFixed(1), AR = /[\u0600-\u06FF]/, MID = W / 2, EDGE = 56;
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
/** أفضل كسر لعنوان موسّط وأكبر حجم داخل عرض max وارتفاع tall: الوقفة أولى بالكسر، والسطران متقاربان، ولا سطر يلمس سطراً. */
const head = (text: string, max: number, tall: number, most: number): Head => { const key = [text, max, tall, most].join('|'), hit = heads.get(key); if (hit) return hit; const t = kufi(text), given = t.split('\n'), ws = t.split(' '), sets = given.length > 1 ? [given] : [[t], ...ws.slice(1).map((_, i) => [ws.slice(0, i + 1).join(' '), ws.slice(i + 1).join(' ')])];
  let best: Head = {rows: [t], z: 0, ys: [0], up: 0, down: 0}, v = -1;
  for (const rows of sets) { const q = rows.map((r) => { const o = words(r), c = o[o.length - 1].z / 2; return o.map((m) => ({...m, x: m.x - c, z: m.z - c})); }), wide = q.map((r) => 2 * r[r.length - 1].z), most1 = Math.max(...wide), ys = [0]; for (let i = 1; i < q.length; i++) ys.push(ys[i - 1] + Math.max(1.04, ...q[i - 1].flatMap((a) => q[i].filter((b) => a.x < b.z - 4 && b.x < a.z - 4).map((b) => a.d + b.a + .06))));
    const up = Math.max(...q[0].map((r) => r.a)), down = Math.max(...q[q.length - 1].map((r) => r.d)), z = Math.min(most, max / most1 * 100, tall / (up + ys[ys.length - 1] + down));
    const k = z * (rows.length > 1 ? lerp(.6, 1, cl(Math.min(...wide) / most1 / .7)) * (/[،:.؟!]$/.test(rows[0]) ? 1.12 : 1) : 1) * (rows.slice(0, -1).some((r, i) => HANG.test(r) || JOIN(r, rows[i + 1])) ? .7 : 1); if (k > v) { v = k; best = {rows, z, ys, up, down}; } }
  heads.set(key, best); return best; };
/** سطر حبره موسّط على x بفارق صفر: يُطرح فرق الفراغ المخفي بين طرفيه. */
const line = (y: number, t: string, z: number, c: string, w = 700, font = CLEAR, x = MID) => { const m = ink(t, font, w); return withFont(font, () => T(f1(x + (m.r - m.l) * z / 200), f1(y), t, f1(z), c, 'middle', w, font === 'Kufam' ? `word-spacing="${f1(z * AIR)}"` : '')); };
/** ما بين سطري كلام: ١٫٢٨ من الحجم، ويزيد حين ينزل حرف من الأول على حرف طالع من الثاني. */
const pitch = (a: string, b: string, z: number, w = 700) => Math.max(z * 1.28, (ink(a, CLEAR, w).d + ink(b, CLEAR, w).a) * z / 100 - 2);
const flip = (s: Shot, inner: string) => s.en ? `<g transform="matrix(-1 0 0 1 ${W} 0)">${inner}</g>` : inner;

/* ── الخصلة ── */
type Look = {hair: string; strand: string; page: string; fg: string; ink: string};
const look = (s: Shot): Look => ({hair: s.tone === 'vivid' ? s.p.ink : s.p.vivid, strand: s.p.soft, page: s.p.light, fg: '#FFFFFF', ink: s.p.ink});
/** الخصلة في مكانها: كتلة العنوان، وطرفها المدبّب نازل على اليسار، وخطّا ضوء يتبعانها ويتفرّقان. yr نزولها عند يمين الصفحة، وtip ارتفاع طرفها، وslim يلصقها بالحافة حين يلزم مكانها، وdy ترفع كلها أو تنزل. */
const lock = (L: Look, yr: number, tip: number, {sway = 0, slim = 0, dy = 0} = {}) => { const ky = (tip - yr) / 782, c = (...a: number[]) => 'C' + [0, 2, 4].map((i) => p(a[i], a[i + 1])).join(' ');
  const p = (x: number, y: number) => `${f1(x - slim * cl((560 - x) / 420) + sway * cl((y - 600) / 580) ** 2)} ${f1(yr + (y - 398) * (y > 398 ? ky : 1) + dy)}`;
  return D(`M-20 -20H1100L${p(1100, 398)}${c(940, 452, 780, 470, 600, 452)}${c(372, 430, 214, 480, 150, 636)}${c(100, 758, 66, 890, 88, 1030)}${c(98, 1092, 118, 1140, 150, 1180)}${c(84, 1150, 36, 1094, 16, 1010)}${c(2, 950, -10, 900, -20, 860)}Z`, L.hair)
    + D(`M${p(1100, 372)}${c(940, 424, 780, 442, 600, 424)}${c(352, 402, 184, 458, 118, 624)}${c(66, 754, 32, 890, 62, 1024)}${c(72, 1066, 88, 1100, 112, 1132)}${c(72, 1102, 48, 1066, 38, 1022)}${c(8, 890, 42, 748, 94, 612)}${c(166, 424, 352, 380, 600, 408)}${c(780, 428, 940, 410, 1100, 358)}Z`, L.strand)
    + D(`M${p(430, 412)}${c(250, 402, 128, 500, 66, 640)}${c(30, 724, 8, 830, 10, 930)}${c(-6, 820, 6, 712, 44, 624)}${c(104, 484, 250, 410, 430, 412)}Z`, L.strand); };
/** أدنى الخصلة عند x: تحته يبدأ ما لا يجوز أن تغطّيه. من منحنيي حافتها السفلى نفسيهما. */
const under = (yr: number, tip: number, slim: number, x: number) => { const ky = (tip - yr) / 782, seg = [[1100, 398, 940, 452, 780, 470, 600, 452], [600, 452, 372, 430, 214, 480, 150, 636], [150, 636, 100, 758, 66, 890, 88, 1030]]; let low = yr;
  for (const q of seg) for (let i = 0; i <= 24; i++) { const t = i / 24, m = 1 - t, at = (k: number) => m ** 3 * q[k] + 3 * m * m * t * q[k + 2] + 3 * m * t * t * q[k + 4] + t ** 3 * q[k + 6], X = at(0) - slim * cl((560 - at(0)) / 420), Y = at(1); if (X >= x - 16) low = Math.max(low, yr + (Y - 398) * (Y > 398 ? ky : 1)); } return low; };
/** الشعر داخلاً من اليمين: حافته الأولى منحنى S، وخطّا الضوء يتبعانها. x موضع حافته. */
const swing = (L: Look, x: number) => { const p = (...a: number[]) => a.map((v, i) => f1(i % 2 ? v : v + x)).join(' ');
  return D(`M${p(120, -20)}C${p(-120, 360, 210, 800, 30, 1230)}C${p(-60, 1450, -70, 1700, 40, 1960)}H1120V-20Z`, L.hair)
    + D(`M${p(158, -20)}C${p(-76, 370, 252, 800, 70, 1240)}C${p(-10, 1440, -22, 1700, 88, 1960)}H${f1(x + 74)}C${p(-44, 1700, -30, 1440, 52, 1240)}C${p(226, 800, -104, 370, 140, -20)}Z`, L.strand)
    + D(`M${p(236, -20)}C${p(40, 300, 210, 620, 196, 900)}C${p(190, 1040, 160, 1140, 116, 1250)}C${p(148, 1130, 172, 1030, 178, 900)}C${p(190, 620, 20, 300, 222, -20)}Z`, L.strand); };

/* ── الصفحة ── */
/** top أعلى العنوان وtall ارتفاعه، وyr وtip للخصلة، وroom أعلى المشهد وfloor أرضه، ثم المنطوق فالشعار فالرابط. */
type Page = {top: number; tall: number; size: number; yr: number; tip: number; room: number; floor: number; sz: number; logo: number; lh: number; url: number};
const page = (s: Shot): Page => { const low = s.note ? 74 + wrap(s.note, NOTE).H : 0, g = at(s, low); if (low && g.floor - g.room < 260) throw new Error('التنبيه لا يترك للمشهد مكاناً، اختصره: ' + s.note); return g; };
const NOTE = 880, at = (s: Shot, low: number): Page => s.kind === 'poster' ? {top: 56, tall: 200, size: 130, yr: 296, tip: 912 - low, room: 384, floor: 872 - low, sz: 46, logo: 1102, lh: 114, url: 1279}
  : {top: 150, tall: 236, size: 150, yr: 428, tip: (s.kind === 'film' ? 1178 : 1084) - low, room: 520, ...(s.kind === 'film' ? {floor: 1136, sz: 58, logo: 1388, lh: 118, url: 1561} : {floor: 1046 - low, sz: 54, logo: 1285, lh: 110, url: 1451})};
/** طريق الشعر بين مشهدين: يدخل من اليمين حتى يغطّي الصفحة (k إلى ٠٫٤٦)، ثم يُرفع إلى مكانه خصلةً فوق المشهد. */
const sweep = (L: Look, g: Page, k: number) => k < .48 ? swing(L, lerp(1200, -260, io(k, 0, .46))) : lock(L, g.yr, g.tip, {dy: lerp(1560, 0, io(k, .5, .5))});

/* ── المشهد ── */
/** للمشهد جدار من صنعه؟ يُمدّ إلى حافتي الصفحة. */
const walled = (art: string) => [...art.matchAll(/<rect x="(-?[\d.]+)" y="[-\d.]+" width="([\d.]+)" height="([\d.]+)"/g)].some((m) => +m[1] <= 0 && (+m[2] >= 500 && +m[3] >= 400 || +m[3] >= 700));
/** أرض المشهد حافة الورقة، فما رسمه من خطّ أرض بعرض الشاشة يُشال، وكل عبوة واقفة يصير تحتها ظلّ تلامس فلا تطفو. */
const settle = (s: Shot) => { const low = s.span[1]; return sill(s.art)
  .replace(/<rect x="(-?[\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, w, h) => +x <= 0 && +x > -320 && +w >= 1000 && +h >= 400 ? `<rect x="-400" y="${y}" width="${f1(Math.max(1880, +w + +x + 400))}" height="${h}"` : m)   // المشهد يُزاح ويُصغَّر، فجداره يُمدّ حتى حافتي الصفحة ولا يظهر لون النغمة في زاويتها
  .replace(/<rect x="(-?[\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, w, h) => { const gap = low - (+y + +h); return +x <= 0 && +w >= 1000 && +h >= 400 && gap > 0 && gap < 60 ? `<rect x="${x}" y="${y}" width="${w}" height="${f1(+h + gap + 4)}"` : m; })   // جدار يقف قبل الأرض بقليل يُكمَل إليها، فلا يبقى بينه وبين الورقة شريط
  .replace(/<rect x="(\d+)" y="([\d.]+)" width="(\d+)" height="(\d+)"[^>]*\/>/g, (m, x, y, w, h) => +x <= 80 && +w >= 900 && +h <= 24 && +y > low - 40 ? '' : m)
  .replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\(-?0\.00\)"([^>]*)><image href="[^"]*" x="[^"]*" y="-([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, op, up, w, h) => up === h && Math.abs(+y - low) < 24 ? `<g${op}><ellipse cx="${x}" cy="${f1(+y - 4)}" rx="${f1(+w * .46)}" ry="12" fill="${s.p.ink}" opacity=".26"/></g>${m}` : m); };
/** عبوة تقف على أضيق من عرضها، كالأنبوب على غطائه: نصيب قاعدتها من عرض صورتها. */
const FOOT: Record<string, number> = {'medee-hydra': .64};
const pack = (s: Shot, q: Pack, x: number, y: number, h: number) => `<ellipse cx="${f1(x)}" cy="${f1(y - 5)}" rx="${f1(q.ratio * h * .485 * (FOOT[q.key] || 1))}" ry="11" fill="${s.p.ink}" opacity=".36"/>` + q.draw(x, y, h);
/** مشهد على أرض الورقة، خلفه لون النغمة. */
const stage = (s: Shot, floor: number, inner: string) => clip(R(0, 0, W, floor, 0, '#000'), R(0, 0, W, floor, 0, s.bg) + inner);

/** الخصلة تأخذ يسار النافذة، فوسط ما بقي منها أقرب إلى اليمين: المشهد يُزاح إليه، فلا يلاصق الخصلة، ويصل ما رُسم إلى حافة الصفحة إليها بلا قصّة عمودية. */
const NUDGE = 48;

/* ── الكلام ── */
const title = (L: Look, g: Page, text: string, k = 1) => { const h = head(text, W - 2 * 72, g.tall, g.size), y = g.top + (g.tall - (h.up + h.ys[h.ys.length - 1] + h.down) * h.z) / 2 + h.up * h.z; return k <= 0 ? '' : `<g opacity="${k.toFixed(3)}">${h.rows.map((t, i) => line(y + h.ys[i] * h.z, t, h.z, L.fg, 700, 'Kufam')).join('')}</g>`; };
/** سطور موسّطة بخطّ واضح تبدأ من y (أعلى الحبر): كما كسرها الكاتب، وإلا سطر واحد ما دام يُقرأ. end آخر حبرها. */
const talk = (y: number, t: string, z: number, c: string, w = 700, lines = 2, max = 740) => withFont(CLEAR, () => { const L = t.split('\n'), f = L.length > 1 ? {rows: L, z: Math.min(z, ...L.map((r) => max / width(r, 100, w) * 100))} : fit(t, max, z, lines, w), ys = [y + f.z * .74];
  f.rows.slice(1).forEach((r, i) => ys.push(ys[i] + pitch(f.rows[i], r, f.z, w))); return {end: ys[ys.length - 1] + f.z * .28, svg: f.rows.map((r, i) => line(ys[i], r, f.z, c, w)).join('')}; });
/** التنبيه عريض على الوسط نفسه، وفراغه وحده يفصله. يزيد سطراً ولا يصغر. y خطّ أول سطر. */
const notice = (s: Shot, L: Look, y: number) => { const q = wrap(s.note!, NOTE); return `<g data-note="1">${q.rows.map((r, i) => line(y + i * q.lead, r, q.z, L.ink)).join('')}</g>`; };
const HEAD = ['<!--head-->', '<!--/head-->'] as const;
/** الشعر يغطّي، والعنوان الجديد أول ما يُقرأ عليه، ثم يُرفع الشعر عن المشهد. */
const wipe = (prev: string, next: string, k: number, s: Shot) => { const t = next.split(HEAD[0])[1]?.split(HEAD[1])[0] || ''; return (k < .49 ? prev : next) + flip(s, sweep(look(s), page(s), k)) + (k > .3 ? `<g opacity="${cl((k - .3) / .16).toFixed(3)}">${t}</g>` : ''); };

/* ── الشرح ── */
/** العبوات الواقفة: ما ذُكر في packs، وما سمّته خطوة رسمةً لها. */
const packs = (s: Shot): Pack[] => (s.steps || []).reduce<Pack[]>((all, q) => { const [, key, w, h] = /data-pack="([^"]+)"[^]*? width="([\d.]+)" height="([\d.]+)"/.exec(icon(q)) || []; return key && !all.some((a) => a.key === key) ? [...all, {key, ratio: +w / +h, draw: (x, y, tall) => q.pic(x, y - tall / 2, tall / +h)}] : all; }, [...(s.packs || [])]);
/** كلام الخطوات كلها بمقاس واحد داخل عرض max: كل اسم وكل شرح سطر واحد ما دام يُقرأ، وإلا سطران. H ارتفاع كل خطوة. */
const copy = (names: string[], lines: string[], max: number, z1: number, z2: number) => withFont(CLEAR, () => { const set = (ts: string[], z: number, w: number, low: number) => { const one = Math.min(z, ...ts.map((t) => max / width(t, 100, w) * 100)), S = ts.map((t) => one >= low ? {rows: [t], z: one} : fit(t, max, z, 2, w)); return {z: Math.min(...S.map((q) => q.z)), rows: S.map((q) => q.rows)}; }, a = set(names, z1, 700, 38), b = set(lines, z2, 500, 36);
  return {a, b, H: names.map((_, i) => a.z * (1.18 * a.rows[i].length - .16) + b.z * (1.24 * b.rows[i].length + .1))}; });
const put = (c: ReturnType<typeof copy>, i: number, x: number, y: number, col: string) => { const {a, b} = c, y1 = y + a.z * .74, y2 = y1 + (a.rows[i].length - 1) * a.z * 1.18 + a.z * .28 + b.z * 1.06; return a.rows[i].map((r, j) => line(y1 + j * a.z * 1.18, r, a.z, col, 700, CLEAR, x)).join('') + b.rows[i].map((r, j) => line(y2 + j * b.z * 1.24, r, b.z, col, 500, CLEAR, x)).join(''); };
type Band = {svg: string; floor: number};
/** الخصلة أقرب إلى الحافة في الشرح، ولون الأرقام الكبيرة يُقرأ على لون النغمة. */
const SLIM = 62, read = (a: string, b: string) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05), num = (s: Shot, L: Look) => [L.strand, s.p.deep, L.fg].find((c) => read(c, s.bg) >= 4.5) || L.fg;
const tight = (s: Shot) => new Error('الشرح لا يتّسع، خفّف خطواته أو عبواته أو كلامه: ' + s.steps!.map((q) => q.h).join('، '));
/** عبوات أو رسمات صفّاً على أرض الورقة، وكلام كل واحدة تحتها على وسطها. والعبوات بارتفاع واحد لا تصل إلى الخصلة. ومع العبوات تبقى رسمة كل خطوة مع كلامها: فوقه، أو بجنبه حين يصير الكلام صفّين. */
function row(s: Shot, L: Look, list: Pack[], low: number, yr: number): Band {
  const st = s.steps!, n = st.length, m = list.length || n, cols = m === n || n < 4 ? n : 2, side = 104, X = (i: number, k: number) => W - side - (W - 2 * side) / k * (i % k + .5), on = (x: number) => s.en ? W - x : x, cw = (W - 2 * side) / cols, mini = list.length > 0 && pictured(st), beside = mini && cols < n, p = beside ? 84 : 96, over = mini && !beside ? p + 16 : 0, aside = beside ? p + 18 : 0;
  const fits = [[48, 40], [42, 37], [38, 35]].map(([z1, z2]) => { const c = copy(st.map((q) => `${q.n} · ${q.h}`), st.map((q) => q.s), cw - 36 - aside, z1, z2), H = Array.from({length: Math.ceil(n / cols)}, (_, r) => over + Math.max(...c.H.slice(r * cols, r * cols + cols))), floor = Math.round(low - H.reduce((a, b) => a + b, 0) - 28 * (H.length - 1) - 44), roof = (x: number) => Math.max(432, under(yr, floor + 32, SLIM, x) + 28);
  let h = list.length ? Math.min(floor - roof(MID), ...list.map((q) => ((W - 2 * side) / m - 36) / q.ratio)) : floor - 432; while (h > 0 && list.some((q, i) => floor - h < roof(X(i, m) - q.ratio * h / 2))) h -= 4; return {c, H, floor, h, ok: Math.min(c.a.z, c.b.z) >= 34 && floor - 432 >= 200}; }).filter((q) => q.ok), most = fits.find((q) => q.h >= 220) || fits.reduce<typeof fits[0] | null>((a, q) => a && a.h >= q.h ? a : q, null); if (!most || most.h < 110) throw tight(s); const {c, H, floor, h} = most;
  const stand = list.length ? list.map((q, i) => pack(s, q, on(X(i, m)), floor, h)) : st.map((q, i) => icon(q) ? fitPic(q, on(X(i, n)), floor - 150, cw - 48, 220, 1.9) : line(floor - 40, q.n, 280, num(s, L), 700, CLEAR, on(X(i, n))));
  return {floor, svg: stage(s, floor, stand.join('')) + st.map((q, i) => { const r = Math.floor(i / cols), y = floor + 44 + H.slice(0, r).reduce((a, b) => a + b + 28, 0), x = X(i, cols); return (!mini ? '' : beside ? fitPic(q, on(x + (cw - 36 - p) / 2), y + c.H[i] / 2, p, p) : fitPic(q, on(x), y + p / 2, p * 1.5, p)) + put(c, i, on(x - aside / 2), y + over, L.ink); }).join('')}; }
/** العبوة البطلة في الوسط، وخطواتها على جانبيها صفوفاً متقابلة: اليمين أولاً. وبلا عبوة عمودان.
    رسمة الخطوة أو رقمها فوق الاسم ما دام المكان يكفي، ولا رسمة تسقط: تصغر، ثم تقف العبوة يساراً والخطوات عمود واحد بجنبها. ولا كلام يلامس الخصلة. */
function flank(s: Shot, L: Look, q: Pack | undefined, floor: number, yr: number): Band {
  const st = s.steps!, n = st.length, rows = Math.ceil(n / 2), roof = 432, out = 112, tip = floor + 32, clear = (x: number) => Math.max(roof, under(yr, tip, SLIM, x) + 28), fg = lum(s.bg) < .36 ? L.fg : L.ink, pics = st.every((o) => icon(o)), on = (x: number) => s.en ? W - x : x, wide = (c: ReturnType<typeof copy>, i: number) => Math.max(...c.a.rows[i].map((r) => ink(r, CLEAR).w * c.a.z / 100), ...c.b.rows[i].map((r) => ink(r, CLEAR, 500).w * c.b.z / 100));
  /** p ارتفاع رسمة الخطوة فوق كلامها، ودونها رقم كبير، أو لا شيء فيُكتب الرقم قبل الاسم. */
  const plan = (h: number, p: number, big: boolean, y0: number) => { const half = q ? q.ratio * h / 2 + 36 : 28, max = MID - half - out, x = MID - out - max / 2, c = copy(st.map((o) => big ? o.h : `${o.n} · ${o.h}`), st.map((o) => o.s), max, 46, 38), top = p ? p + 16 : big ? 66 : 0, tall = top + Math.max(...c.H), room = floor - 40 - y0, gap = (room - rows * tall) / Math.max(1, rows - 1), g = Math.min(72, gap), y1 = y0 + Math.max(0, room - rows * tall - g * (rows - 1)) / 2;
    const free = st.every((_, i) => { if (i < rows) return true; const y = y1 + (i % rows) * (tall + g); return y + top >= clear(MID - x - wide(c, i) / 2) - 8 && (!top || y >= clear(MID - x - (p || 40) * .6) - 8); }); return {h, x, c, p, big, top, tall, y1, g, ok: Math.min(c.a.z, c.b.z) >= 34 && room >= rows * tall && (rows < 2 || gap >= 28) && free}; };
  const most = Math.min(620, floor - roof), kinds: [number, boolean][] = pics ? [[118, false], [100, false], [84, false]] : [[0, true], [0, false]], tries = kinds.flatMap(([p, big]) => (q ? [0, 60, 120, 180] : [0]).flatMap((cut) => [32, 64, 96, 140].map((dy) => plan(most - cut, p, big, roof + dy)))), a = tries.find((o) => o.ok);
  if (a) { const {h, x, c, p, big, top, tall, y1, g} = a;
    return {floor, svg: stage(s, floor, (q ? pack(s, q, MID, floor, h) : '') + st.map((o, i) => { const at = on(MID + (i < rows ? x : -x)), y = y1 + (i % rows) * (tall + g); return (p ? fitPic(o, at, y + p / 2, p * 1.6, p) : big ? line(y + 48, o.n, 66, num(s, L), 700, CLEAR, at) : '') + put(c, i, at, y + top, fg); }).join(''))}; }
  const y0 = roof + 32, room = floor - 40 - y0, hold = [230, 190, 150].map((v) => q ? Math.min(v, q.ratio * (floor - clear(150))) : 0), left0 = q ? 150 : 176;
  for (const w of hold) for (const p of pics ? [92, 78] : [0]) for (const z of [46, 43, 40, 38, 36]) { const left = left0 + (w ? w + 44 : 0), cw = W - 72 - left - (p ? p + 20 : 0), c = copy(st.map((o) => `${o.n} · ${o.h}`), st.map((o) => o.s), cw, z, Math.max(34, z - 6)), H = c.H.map((v) => Math.max(v, p)), sum = H.reduce((a, v) => a + v, 0), g = Math.min(40, (room - sum) / (n - 1)); if (g < 16 || Math.min(c.a.z, c.b.z) < 34) continue; let y = y0 + (room - sum - g * (n - 1)) / 2;
    return {floor, svg: stage(s, floor, (q ? pack(s, q, on(150 + w / 2), floor, w / q.ratio) : '') + st.map((o, i) => { const t = (p ? fitPic(o, on(W - 72 - p / 2), y + H[i] / 2, p, p) : '') + put(c, i, on(left + cw / 2), y + (H[i] - c.H[i]) / 2, fg); y += H[i] + g; return t; }).join(''))}; }
  throw tight(s); }
function explainer(s: Shot, L: Look) {
  const n = s.steps?.length || 0, list = packs(s), m = list.length; if (!n) return s.art + R(0, 1160, W, s.H - 1160, 0, L.page) + mark(s, MID, 1222, 88 * s.ratio, 88) + line(1306, s.url, 36, L.ink, 500);
  const g = {...page(s), top: EDGE, tall: s.say ? 176 : 224, size: 118}, yr = 330, tail = s.total?.filter(Boolean).join('  ') || '', foot1 = 1072 - (s.note ? wrap(s.note, NOTE).H : 0), foot0 = s.note ? foot1 - 72 : foot1, low = tail ? foot0 - 80 : s.note ? foot1 - 80 : 1086, b = m === 1 || !m && n > 3 ? flank(s, L, list[0], low, yr) : row(s, L, list, low, yr);
  return b.svg + flip(s, lock(L, yr, b.floor + 32, {slim: SLIM})) + title(L, g, s.title) + (s.say ? talk(g.top + g.tall + 24, s.say.replace(/\n/g, ' '), 40, L.fg, 500, 1, 860).svg : '')
    + (s.note ? notice(s, L, foot1) : '') + (tail ? line(foot0, tail, Math.min(44, NOTE / ink(tail, CLEAR).w * 100), L.ink) : '') + mark(s, MID, 1185, 96 * s.ratio, 96) + line(1286, s.url, 38, L.ink, 500); }

function compose(s: Shot) {
  const L = look(s), g = page(s), off = s.off, film = s.kind === 'film', paper = R(0, 0, W, s.H, 0, L.page); if (s.kind === 'explainer') return paper + explainer(s, L);
  // الختام: الشعر يغطّي المشهد الأخير وعليه الدعوة، ثم يُرفع عن الشعار بألوانه
  const k = cl(off / .92), hair = off ? flip(s, sweep(L, g, k)) : '';
  if (k >= .49) return paper + mark(s, MID, 806, 640 * lerp(.88, 1, e(k, .5, .5)), 600) + line(1148, s.url, 66, L.ink, 500) + stores(s, MID, 1268, 100) + hair + title(L, g, s.cta);
  const said = s.say ? talk(g.floor + (s.kind === "film" ? 64 : 60), s.say, g.sz, L.ink) : null, seat = (far: boolean) => badge(s, far, far === !s.en ? EDGE + 142 : W - EDGE - (far ? 142 : 126), 1186, 84);
  return paper + stage(s, g.floor, place({...s, art: settle(s)}, 60 + (s.en ? -NUDGE : NUDGE), g.room, 960, g.floor - g.room + 2, {max: .86, bleed: walled(s.art)})) + (said ? `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${said.svg}</g>` : '') + (s.note && said ? notice(s, L, said.end + 62) : '')
    + mark(s, MID, g.logo + g.lh / 2, g.lh * s.ratio, g.lh) + line(g.url, s.url, 40, L.ink, 500) + (s.kind === 'story' ? stores(s, MID, 1534, 92) : film ? '' : seat(false) + seat(true))
    + flip(s, lock(L, g.yr, g.tip, {sway: film ? 7 * sin(s.T, .16) : 0})) + HEAD[0] + title(L, g, s.title) + HEAD[1] + hair + (off ? title(L, g, s.cta, (k - .3) / .16) : ''); }
export default {arabic: true, font: 'Kufam', artFont: CLEAR, more: [CLEAR], compose, wipe, wipeDur: .6, ground: (p: Pal, tone: Tone) => tone === 'light' ? {bg: mix(p.light, p.soft, .55), ink: p.ink, hi: p.vivid} : tone === 'vivid' ? {bg: p.vivid, ink: '#FFFFFF', hi: p.pop} : {bg: p.deep, ink: '#FFFFFF', hi: p.pop}} as Skin;
