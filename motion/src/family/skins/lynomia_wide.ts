/* لنوميا بالعرض (يوتيوب 16:9): شريط الهوية نفسه أعلى عمود الكلام، وتملك الرسمة بقيّة الشاشة بارتفاعها كله.
   العين تبدأ بالعنوان، ثم السطر المنطوق تحته في مكان واحد لا يتحرّك، ثم تعبر إلى الرسمة من الركن الذي تتكسّر فيه
   حافة العمود مربّعات. الشعار توقيع أعلى العمود على محاذاة العنوان، والركن السفلي الخارجي فارغ لمدة الفيديو.
   وفي الختام ترجع الرسمة إلى الخلف فتصير صورة 16:9 ما زالت تتحرّك، وتنكسر من طرفها مربّعة كبيرة: مكانان لعناصر
   شاشة يوتيوب الختامية، وشكلهما مكتمل إن لم يُستعملا. */
import {type Shot, R, T, G, clip, bleed, rows, mark, stores, storesWide, enter, noise, mix, lum} from '../skin';
import {cl, e, b, lerp, sin, width} from '../kit';
import {WW, WH, TITLE, LINE, VIEW, wrap, room} from '../wide';
import {strip, type Strip} from './lynomia';
/** الأرض تمتدّ حتى آخر مربّعة في الركن المكسور، ولو صغرت رسمة المشهد. */
const FAR = 560;
const Z = 60, COLS = WW / Z, ROWS = WH / Z, N = 13, BAND = 4, STAGE = WW - N * Z, RIM = 72, TEXT = N * Z - RIM - 44, HINGE = 632, SAY = HINGE + 128;
/** مكانا شاشة الختام على شبكة المربّعات نفسها: صورة 16:9 بهامش حولها، ومربّعة للقناة أو الاشتراك. */
export const ZONES = {video: [120, 120, 840, 480], channel: [120, 660, 300, 300]} as const;
const X = (s: Shot, x: number) => s.en ? WW - x : x, left = (s: Shot, x: number, w: number) => s.en ? WW - x - w : x;
/** حافة العمود لكل صفّ بالخانات: مستقيمة بجانب الكلام، وتتراجع في الركن الأبعد عن الشعار فتتكسّر هناك. */
const EDGE = [...Array(16).fill(13), 11, 9];
const squares = (by: Record<string, string>) => Object.entries(by).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('');
const cell = (by: Record<string, string>, c: string, x: number, y: number, z: number) => { by[c] = (by[c] || '') + `M${x.toFixed(1)} ${y.toFixed(1)}h${z.toFixed(1)}v${z.toFixed(1)}h-${z.toFixed(1)}z`; };
/** لون عمود الكلام ضدّ أرضية المشهد: أبيض بجانب لون العلامة القوي، ولون العلامة بجانب الأرضية الفاتحة. بلا ذلك يختفي حدّ
    الرسمة على الفاتح فتبدو مقطوعة عند جدار لا يُرى. والشريط غير الأبيض (لنوميا الأم) يبقى لوناً واحداً. */
const column = (s: Shot, f: Strip) => lum(f.bg) > .8 && lum(s.bg) > .6 ? {bg: s.p.vivid, fg: s.p.on} : {bg: f.bg, fg: f.fg};
type Col = ReturnType<typeof column>;
/** العمود، وفوقه شريط الشعار حين يختلف لونهما. المربّعات الطائرة تبقى تحت الرسمة وعلى حدّ العمود، ولا تقع على ما رُسم:
    الرسمة بين y ‏140 و940. heal يلئم الركن المكسور قبل الختام، وmelt يذيب العمود مربّعة مربّعة من الشريط إلى الأسفل. */
const panel = (s: Shot, f: Strip, c: Col, heal = 0, melt = 0) => { const rail = f.rail || [], by: Record<string, string> = {}, two = c.bg !== f.bg, tall = wrap(s.title, TEXT, 128, TITLE).rows.length > 2, put = (col: string, q: number, r: number, k: number) => k < .12 ? 0 : cell(by, col, (s.en ? q * Z : WW - (q + 1) * Z) + (Z - Z * k) / 2, r * Z + (Z - Z * k) / 2, Z * k + (k >= 1 ? 1 : 0));
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const h = noise(q + 5, r + 23), far = q + 1 - EDGE[r];
    let k = far <= 0 ? 1 : r > 15 ? cl(1.02 - far * .115 - h * .34) * (far > 2 && h > .74 ? 0 : 1) : 0;
    if (far > 0) { k *= .9 + .1 * sin(s.T, .2, h * 7); if (heal) k = q < N ? lerp(k, 1, cl(heal * 1.6 - h * .6)) : k * (1 - heal); }
    // الشعار يكبر في الختام: ما تحته من لون العمود يذوب أولاً، فلا يقف إلا على لون شريطه
    if (melt) k *= 1 - cl((melt * (q < 9 && r < BAND + 3 ? 4 : 1.25) - Math.max(0, r - BAND) / ROWS * .6 - h * .3) / .35);
    put(far > 0 && rail.length && k < .99 ? rail[Math.floor(h * 97) % rail.length].c : c.bg, q, r, k); }
  // الشريط: مصمت تحت الشعار والرابط، وتتكسّر حافته السفلى بعيداً عن الشعار. وعنوان من ثلاثة أسطر يصعد إليها فلا مربّعة طائرة فوقه
  if (two) for (let r = 0; r < BAND + 1; r++) for (let q = 0; q < N; q++) { const h = noise(q + 11, r + 5); put(f.bg, q, r, r < BAND - 1 || r < BAND && q < 7 ? 1 : (r < BAND ? cl(1.12 - (q - 6) * .1 - h * .42) : q > 3 && h > .42 && !tall ? .56 - Math.abs(q - 7) * .06 : 0) * (.92 + .08 * sin(s.T, .2, h * 7))); }
  return squares(by); };
/** أرضية المسرح: لون المشهد نفسه، إلا إن كان لون العمود (كحلي على كحلي) فتميل قليلاً إلى لون العلامة العميق: بلا ذلك تبدو الرسمة مقطوعة عند جدار لا يُرى. */
const ground = (s: Shot, c: Col) => s.bg.toUpperCase() === c.bg.toUpperCase() ? mix(s.bg, s.p.deep, .3) : s.bg;
/** مربّعات الأرضية تصعد داخل المسرح وحده، فلا يظهر طرف منها في خانات العمود المكسورة. */
const drift = (s: Shot, op = .055, n = 10) => { let o = ''; for (let k = 0; k < n; k++) { const z = 34 + (k * 13) % 54, y = 1140 - ((s.T * (22 + (k * 7) % 20) + k * 331) % 1240), x = (k * 293 + 60) % (STAGE - 130) + 20 + 16 * sin(s.T, .11, k); o += R(+left(s, x, z).toFixed(1), +y.toFixed(1), z, z, 0, s.ink, `opacity="${op}"`); } return o; };
/** الكلام بين علامتين: الانتقال يرفعه فوق المربّعات، فلا تقطع مربّعةٌ حرفاً. */
const OPEN = '<!--w-->', SHUT = '<!--/w-->', lift = (o: string): [string, string] => { const a = o.indexOf(OPEN), z = o.indexOf(SHUT); return a < 0 ? [o, ''] : [o.slice(0, a) + o.slice(z + SHUT.length), o.slice(a + OPEN.length, z)]; };
/** الكلام: العنوان يصعد من المفصل والسطر المنطوق ينزل منه، فمكان السطر لا يتحرّك بين المشاهد، ولو احتاج سطراه فسحة أكبر. */
export const words = (s: Shot, ink: string, op = 1) => { const out = (1 - (s.gone || 0)) * op, q = enter(s, .15, .07, .42), t = wrap(s.title, TEXT, 128, TITLE), z = Math.min(t.z, t.rows.length > 2 ? 112 : 128), o = {x: X(s, WW - RIM), max: TEXT, c: ink, en: s.en};
  let v = rows(t.rows.join('\n'), {...o, y: HINGE - (t.rows.length - 1) * 1.14 * z, z, lead: 1.14, enter: (i) => q(i) * out, rise: 40}).svg;
  if (s.say) { const l = wrap(s.say, TEXT, 66, LINE), at = {...o, y: SAY, z: l.z, lead: 1.2, gap: 12}, text = l.rows.join('\n'); v += `<g opacity="${((.2 + .8 * s.sayIn) * out * (s.i ? e(s.t, .14, .2) : 1)).toFixed(2)}">${rows(text, {...at, y: 2 * SAY - rows(text, at).top}).svg}</g>`; }
  return OPEN + v + SHUT; };
/** الرسمة في مستطيل من الشاشة: k تكبيرها وmid وسطها، والأرض والجدران تملأ ما حولها. */
const middle = (s: Shot) => { const [l, r] = s.view || VIEW; return (l + r) / 2; }, full = (s: Shot) => { const [l, r] = s.view || VIEW; return Math.min(1, STAGE / (r - l)); };
const art = (s: Shot, x: number, y: number, w: number, h: number, k: number, mid = middle(s)) => `<g transform="translate(${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)}) scale(${k.toFixed(4)}) translate(${(-mid).toFixed(1)} ${-(s.span[0] + s.span[1]) / 2})">${bleed(room(s.art), FAR)}</g>`;
/** الانتقال: يتبدّل العمود أولاً، ثم تعبر المربّعات المسرح مبتعدة عنه، والكلام فوقها كاملاً: القديم خرج والجديد يدخل. */
export const wipe = (prev: string, next: string, k: number, s: Shot) => { const [a, old] = lift(prev), [c, now] = lift(next), z = 120, n = WW / z; let d = '';
  for (let x = 0; x < n; x++) for (let y = 0; y < WH / z; y++) { const h = ((x * 5 + y * 3) % 7) / 7, far = (s.en ? x : n - 1 - x) - 6, q = cl((k - (far <= 0 ? h * .2 : .06 + far * .05 + h * .24)) / .2); if (q > 0) d += `<rect x="${(x * z + z / 2 * (1 - q) - 1).toFixed(1)}" y="${(y * z + z / 2 * (1 - q) - 1).toFixed(1)}" width="${(z * q + 2).toFixed(1)}" height="${(z * q + 2).toFixed(1)}"/>`; }
  return a + clip(d, c) + old + now; };
/** بطاقة الختام: off من ٠ إلى ١، ثم تبقى حتى آخر إطار. */
const close = (s: Shot, f: Strip, col: Col) => { const k = e(s.off, 0, .62), [vx, vy, vw, vh] = ZONES.video, [cx, cy, cw, ch] = ZONES.channel, dark = s.p.vivid === f.bg, hot = dark ? f.line : s.p.vivid;
  // الرسمة ترجع إلى الخلف: من ملء المسرح إلى صورة بإطارها. تملأ الصورة بما رُسم وحده (من −58 إلى 1138)، فلا يظهر طرف جدار أو سماء انتهى عنده الرسم
  const x = lerp(0, vx, k), y = lerp(0, vy, k), w = lerp(STAGE, vw, k), h = lerp(WH, vh, k), sx = left(s, x, w);
  let o = R(0, 0, WW, WH, 0, f.bg) + (col.bg !== f.bg && s.off < .5 ? panel(s, f, col, 1, cl(s.off / .5)) : '') + clip(R(+sx.toFixed(1), +y.toFixed(1), +w.toFixed(1), +h.toFixed(1), 0, '#000').replace(/ fill="[^"]*"/, ''), R(0, 0, WW, WH, 0, ground(s, col)) + drift(s) + art(s, sx, y, w, h, lerp(full(s), vw / 1196, k), lerp(middle(s), 540, k)));
  // المربّعة الكبيرة انكسرت من طرف الصورة، وخلفها ما طار منها
  const by: Record<string, string> = {}, u = b(s.off, .42, .5), tail = [hot, s.p.pop, f.line].filter((c) => c !== f.bg);
  for (let r = 0; r < 5; r++) for (let c = 5; c < 13; c++) { const n = noise(c + 31, r + 7), v = cl(.98 - (c - 4) * .1 - Math.abs(r - 1.4) * .13 - n * .34) * e(s.off, .5 + (c - 5) * .045, .3); if (v < .14) continue; const z = Z * v * (.92 + .08 * sin(s.T, .2, n * 7)), gx = cx + c * Z + (Z - z) / 2; cell(by, f.rail?.length ? f.rail[Math.floor(n * 97) % f.rail.length].c : tail[Math.floor(n * 97) % tail.length], left(s, gx, z), cy + r * Z + (Z - z) / 2, z); }
  return o + squares(by) + G(left(s, cx, cw) + cw / 2, cy + ch / 2, R(-cw / 2, -ch / 2, cw, ch, 0, hot), Math.max(0, u)); };
export function wide(s: Shot) { const f = strip(s), c = column(s, f), x = X(s, WW - RIM), S = s.en ? 'start' : 'end', logo = Math.min(220, 150 * s.ratio), off = cl((s.off - .16) / .84);
  // ما قبل الختام، وأوله: يلتئم ركن العمود المكسور قبل أن ترجع الرسمة إلى الخلف
  if (!off) { const gone = cl(1 - s.off / .16); return R(0, 0, WW, WH, 0, ground(s, c)) + drift(s) + art(s, s.en ? WW - STAGE : 0, 0, STAGE, WH, full(s)) + panel(s, f, c, 1 - gone) + mark(s, X(s, WW - RIM - logo / 2), 122, 220, 150) + T(X(s, WW - RIM - logo - 32), 136, s.url, 42, f.fg, S, 500, gone < 1 ? `opacity="${gone.toFixed(2)}"` : '') + words(s, c.fg, gone); }
  // الختام: الشعار نفسه يكبر على محاذاته، وتحته فعل واحد ثم الرابط والشارتان. الصفّ العلوي بارتفاع الصورة والسفلي بارتفاع المربّعة
  const k = b(off, .06, .7), big = Math.min(430, 270 * s.ratio), lw = lerp(logo, big, k), lh = lerp(150, 270, k), u = e(off, .4, .45), v = e(off, .55, .4), dark = s.p.vivid === f.bg, h = Math.min(104, TEXT / storesWide(1)), cta = s.cta ? wrap(s.cta, TEXT, 84, LINE, 2) : null, cw = width(s.url, 58) + 96;
  let o = close({...s, off}, f, c) + mark(s, X(s, WW - RIM - lw / 2), lerp(122, 255, k), lw, lh);
  if (cta) o += `<g opacity="${u.toFixed(2)}">${rows(cta.rows.join('\n'), {x, y: 576 - (cta.rows.length - 1) * 100 + (1 - u) * 26, max: TEXT, z: cta.z, lead: 1.18, c: f.fg, en: s.en}).svg}</g>`;
  return o + G(X(s, WW - RIM - cw / 2), s.app ? 720 : 810, R(-cw / 2, -60, cw, 120, 0, dark ? f.line : s.p.vivid) + T(0, 20, s.url, 58, dark ? f.fg : s.p.on), lerp(.9, 1, v), 0, v) + stores(s, X(s, WW - RIM - storesWide(h) / 2), 960 - h / 2, h, v); }

/* غلاف يوتيوب: يُرى بعرض ١٦٠ بكسل، فكلماته قليلة وحرفه كبير على لون العلامة، وتحته ذيل بعرض الغلاف كله كما في بوستراتنا:
   الشعار والرابط على شريط الهوية نفسه لا في صندوق، وطرف الذيل الأيمن فارغ لمدة الفيديو. مدة الفيديو بكسلات ثابتة تقريباً،
   فتغطّي من الغلاف الصغير أكثر: آخر سطر من العنوان يقف فوق DURATION. */
const COVER = 1020, FOOT = 900;
/** أوسع مكان تغطّيه مدة الفيديو من الغلاف، حين يُعرض بعرض ١٦٠ بكسل (تقدير منّا: ٤٠×٢٦ بكسلاً من الركن). */
export const DURATION = [1440, 768] as const;
export function thumb(s: Shot, focus?: [number, number, number]) { const f = strip(s), same = (a: string, c: string) => a.toUpperCase() === c.toUpperCase(), hot = same(s.p.vivid, f.bg) ? mix(s.p.vivid, s.p.deep, .55) : s.p.vivid, stage = same(s.bg, s.p.vivid) ? same(hot, s.p.vivid) ? mix(hot, s.p.deep, s.p.deep === s.p.ink || hot === s.p.ink ? .3 : .6) : s.bg : s.bg;
  const [l, r] = s.view || VIEW, [fx, fy, k] = focus || [(l + r) / 2, (s.span[0] + s.span[1]) / 2, Math.min(COVER / (r - l), (FOOT - 40) / (s.span[1] - s.span[0]))], ax = left(s, 0, COVER), max = WW - COVER - RIM - 44;
  const two = wrap(s.title, max, 250, 190, 2), three = wrap(s.title, max, 206, 168, 3, 700, 3), t = two.z >= 190 || two.z >= three.z ? two : three, n = t.rows.length, z = Math.min(t.z, n > 2 ? 206 : 250), lw = Math.min(300, 136 * s.ratio), by: Record<string, string> = {}, rail = f.rail || [];
  // حافة الذيل تتكسّر مربّعات تحت العنوان وحده: لا مربّعة فوق الرسمة، ولا صفّ ثانٍ تحت عنوان من ثلاثة أسطر
  for (let q = 1; q < (n > 2 ? 2 : 3); q++) for (let c = 0; c < 15; c++) { const h = noise(c + 17, q + 3), v = cl(1.16 - q * .42 - h * .62 - (c < 3 ? .1 : 0)); if (v < .14) continue; const g = Z * v; cell(by, rail.length ? rail[Math.floor(h * 97) % rail.length].c : f.bg, left(s, WW - (c + 1) * Z + (Z - g) / 2, g), FOOT - q * Z + (Z - g) / 2, g); }
  return R(0, 0, WW, WH, 0, hot) + clip(R(ax, 0, COVER, FOOT, 0, '#000').replace(/ fill="[^"]*"/, ''), R(0, 0, WW, WH, 0, stage) + `<g transform="translate(${ax + COVER / 2} ${FOOT / 2}) scale(${k.toFixed(4)}) translate(${-fx} ${-fy})">${bleed(room(s.art), FAR)}</g>`) + squares(by) + R(0, FOOT, WW, WH - FOOT, 0, f.bg)
    + mark(s, RIM + lw / 2, (FOOT + WH) / 2, 300, 136) + T(RIM + lw + 36, (FOOT + WH) / 2 + 16, s.url, 48, f.fg, 'start', 500) + rows(t.rows.join('\n'), {x: X(s, WW - RIM), y: 396 - (n - 1) * .57 * z + z * .32, max, z, lead: 1.14, c: s.p.on, en: s.en}).svg; }
