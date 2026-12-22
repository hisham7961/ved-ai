/* هيئة روبك سوريا: الإطار كله وجه مكعّب يواجهنا وجسمه كحلي. الضوء لخمس بلاطات أو ستّ: كلمات العنوان وآخرها صفراء،
   وبلاطة الرسمة، ونصفا التوقيع. وما بقي من الشبكة بلاط مطفأ يُرى ولا ينافس.
   تحت التوقيع اثنتا عشرة بلاطة أغبرت ألوانها، تنقلب واحدة واحدة إلى زرقاء تلمع، فينضف الإطار مع الفيلم.
   الانتقال طبقات المكعّب تلفّ من وجه إلى وجه، والختام الوجه وقد زبط، ثم يصعد الشعار نفسه إلى وسطه. */
import {type Skin, type Shot, W, R, T, TL, TR, G, place, rows, mark, clip, width, stores} from '../skin';
import {D, P, cl, e, edge, fit, io, lerp, sin} from '../kit';
import {place as home} from '../rubik';
const g = 14, F = W - 2 * g, PAD = 42, AIR = 18, RR = 18, WH = '#FFFFFF', SKY = '#18A6E8', CUBE = {r: '#E11D48', o: '#FF8A1F', y: '#FFCB2E', g: '#16A34A', b: '#1C50C8', w: WH} as Record<string, string>;
/** كم يبقى من كل لون تحت الغبار: أوزان مختلفة ليتساوى حضورها للعين، فلا تقفز البلاطة البيضاء قبل غيرها. */
const DUSTY: Record<string, number> = {r: .38, o: .34, y: .3, g: .36, b: .48, w: .22};
/** خانة من شبكة أعمدتها n: تبدأ من العمود i وتمتدّ k أعمدة. */
const cell = (n: number, i: number, k = 1): [number, number] => [g + i * (F + g) / n, k * (F + g) / n - g];
/** لمعة البلاطة: قوس قصير في زاويتها. */
const shine = (x: number, y: number, c = WH, op = .38, r = 24) => P(`M${(x + 17).toFixed(1)} ${(y + r + 20).toFixed(1)} V${(y + r + 16).toFixed(1)} Q${(x + 17).toFixed(1)} ${(y + 17).toFixed(1)} ${(x + r + 16).toFixed(1)} ${(y + 17).toFixed(1)} M${(x + r + 34).toFixed(1)} ${(y + 17).toFixed(1)} h.1`, c, 8, `stroke-opacity="${op}"`);
const tile = (x: number, y: number, w: number, h: number, f: string, x2 = '') => R(+x.toFixed(1), +y.toFixed(1), +w.toFixed(1), +h.toFixed(1), RR, f, x2);
/** البلاطة المطفأة: ما لا يحمل كلاماً ولا رسمة. */
const off = (s: Shot) => s.p.deep;

/** حجم سطر واحد يسعه عرض. */
const one = (t: string, z: number, max: number, w = 800) => Math.min(z, Math.floor(z * max / Math.max(1, width(t, z, w))));

/* ── العنوان ── */
/** أعلى حبر الكلمة وأدناه بوحدة حجم الحرف، مقيساً من الخطّ نفسه: شدّة اللام ونقطتا القاف عاليتان وذيل العين والياء عميق، وبلا هذا تخرج من بلاطتها. */
const reach = (r: string[], w = 800) => [false, true].map((low) => Math.max(.02, ...r.map((q) => Math.max(...edge(q, 150, 'center', low, w).map((v) => v !== v ? 0 : low ? v + 2 : -v)) / 150)));
type Word = {t: string; x: number; w: number; y: number; h: number; z: number; by: number; last: boolean};
/** كلمات العنوان على بلاطاتها: صفّان أو ثلاثة أيّها أكبر حرفاً، وكل كلمة على أعمدة المكعّب الستة إن وسعتها، وبين الحبر وحافة بلاطته AIR على الأقل. */
const lineup = (s: Shot, y: number, H: number, top = 150): Word[] => {
  const ws = (r: string) => r.split(' ').filter(Boolean), sum = (r: string[]) => r.reduce((a, q) => a + width(q, 100, 800), 0), all = ws(s.title), fixed = s.title.split('\n').map(ws); let best: {z: number; score: number; r: string[][]} = {z: 0, score: 0, r: []};
  const go = (r: string[][]) => { const h = (H - (r.length - 1) * g) / r.length, z = Math.min(all.length < 2 ? top * 1.4 : top, h * .82, ...r.map((q) => { const [u, d] = reach(q); return Math.min((h - 2 * AIR) / (u + d), (F - (q.length - 1) * g - 2 * PAD * q.length) / sum(q) * 100); })), score = z * (r.slice(0, -1).every((q) => /[،:.؟?!]$/.test(q[q.length - 1])) ? 1.12 : 1) * (r.length > 2 ? .97 : 1); if (score > best.score) best = {z, score, r}; };
  if (fixed.length > 1) go(fixed); else if (all.length < 2) go([all]); else for (let i = 1; i < all.length; i++) { go([all.slice(0, i), all.slice(i)]); for (let j = i + 1; j < all.length; j++) go([all.slice(0, i), all.slice(i, j), all.slice(j)]); }
  const h = (H - (best.r.length - 1) * g) / best.r.length, z = best.z, out: Word[] = [];
  best.r.forEach((r, i) => { const need = r.map((q) => width(q, z, 800) + 2 * PAD), u = (F + g) / 6, c = need.map((q) => Math.ceil((q + g) / u - .06)), [up, dn] = reach(r), yy = y + i * (h + g); let w: number[];
    if (c.reduce((a, q) => a + q, 0) <= 6) w = c.map((k) => k * u - g); else { const k = (F - (r.length - 1) * g - need.reduce((a, q) => a + q, 0)) / r.length; w = need.map((q) => q + k); }
    let x = s.en ? g : W - g; r.forEach((t, k) => { if (!s.en) x -= w[k]; out.push({t, x, w: w[k], y: yy, h, z, by: yy + h / 2 + (up - dn) / 2 * z, last: i === best.r.length - 1 && k === r.length - 1}); x += s.en ? w[k] + g : -g; }); });
  return out;
};
const drawn = new Map<string, string>(), title = (s: Shot, y: number, H: number, top?: number) => { const key = [s.title, s.en, s.bg, s.p.pop, y, H, top].join('|'), old = drawn.get(key); if (old) return old; const pop = s.bg === s.p.pop ? CUBE.r : s.p.pop, L = lineup(s, y, H, top), side = (q: {x: number; w: number}, r: Word[]) => s.en ? q.x > Math.max(...r.map((k) => k.x + k.w)) : q.x + q.w < Math.min(...r.map((k) => k.x));
  const rest = [...new Set(L.map((q) => q.y))].map((yy) => { const r = L.filter((q) => q.y === yy), tall = r[0].h > 260 ? 2 : 1, h = (r[0].h - (tall - 1) * g) / tall; return Array.from({length: 6 * tall}, (_, i) => { const [x, w] = cell(6, i % 6); return side({x, w}, r) ? tile(x, yy + Math.floor(i / 6) * (h + g), w, h, off(s)) : ''; }).join(''); }).join('');
  const o = rest + L.map((q) => tile(q.x, q.y, q.w, q.h, q.last ? pop : WH) + T(+(q.x + q.w / 2).toFixed(1), +q.by.toFixed(1), q.t, +q.z.toFixed(1), q.last && pop === CUBE.r ? WH : s.p.ink, 'middle', 800)).join(''); drawn.set(key, o); return o; };

/* ── نافذة الرسمة ── */
/** المدى الحقيقي لحبر رسمات تتعدّى المدى المعلن، مقيساً عبر زمنها: بلا هذا يُقصّ رأس العامل الواقف فوق المكعّب. */
const REAL: Record<string, [number, number]> = {cubeclean: [538, 1312], facebyface: [452, 1410], dontrub: [540, 1344], pressgently: [540, 1344], seepay: [560, 1396], redofree: [574, 1404], cubemess: [530, 1460]};
const view = (s0: Shot, y: number, h: number) => { const s = {...s0, span: REAL[s0.name] || s0.span}; return tile(g, y, F, h, s.bg) + clip(`<rect x="${g}" y="${y}" width="${F}" height="${h}" rx="${RR}"/>`, place(s, g, y, F, h, {max: 1, pad: 16, bleed: true})); };

/* ── بلاط البيت ── */
const MESS = 'roygwbgwbryo', TURN = [7, 2, 10, 4, 0, 9, 5, 11, 1, 8, 3, 6], STAR = [4, 7];
/** بلاطة: k من ٠ مغبرّة إلى ١ نظيفة، تنقلب بينهما. نجمتان فقط على الجدار كله، على زاوية البلاطة لا في وسطها. */
const room = (s: Shot, i: number, x: number, y: number, z: number, k: number) => { const f = k > 0 && k < 1 ? Math.max(.03, Math.abs(Math.cos(k * Math.PI))) : 1, on = k > .5;
  return `<g transform="translate(${(x + z / 2).toFixed(1)} ${(y + z / 2).toFixed(1)}) scale(${f.toFixed(3)} 1)">` + (on ? tile(-z / 2, -z / 2, z, z, s.p.vivid) + shine(-z / 2, -z / 2, WH, .3) : tile(-z / 2, -z / 2, z, z, CUBE[MESS[i]], `fill-opacity="${DUSTY[MESS[i]]}"`)) + '</g>'; };
const rooms = (s: Shot, y: number, solved: (i: number) => number) => { const at = (i: number): [number, number, number] => { const [x, z] = cell(6, 5 - i % 6); return [x, y + Math.floor(i / 6) * (z + g), z]; };
  return Array.from({length: 12}, (_, i) => { const [x, yy, z] = at(i); return room(s, i, x, yy, z, solved(i)); }).join('') + STAR.map((i, n) => { const [x, yy, z] = at(i), k = solved(i); return k < 1 ? '' : G(+(x + z - 34).toFixed(1), +(yy + 36).toFixed(1), home.star(WH), +(.62 + .06 * sin(s.T, .5, n * 2)).toFixed(3)); }).join(''); };

/* ── المنطوق ── وحده على جسم المكعّب، بين الرسمة والتوقيع. السطر الواحد على خطّ كتابة ثابت فلا يقفز بين جملة وجملة، والسطران يتوسّطان بحبرهما،
   ولا يقترب حبرهما من الشعار أقلّ من ٥٦ بكسل. */
const speak = (s: Shot, a: number, b: number) => { if (!s.say) return ''; const o = {x: 540, y: 0, max: s.kind === 'film' ? 820 : 900, z: s.H === 1920 ? 60 : s.app ? 52 : 54, lead: 1.32, c: WH, a: 'middle' as const, en: s.en, w: 800}, one = rows(s.say, {...o, z: 64, lines: 1}), q = one.z >= o.z && one.n === 1 ? one : rows(s.say, o);
  const L = q.n < 2 ? [] : s.say.includes('\n') ? s.say.split('\n') : fit(s.say, o.max, o.z, 2, 800).rows, u = L.length ? reach(L[0].split(' '))[0] : .76, d = L.length ? reach(L[L.length - 1].split(' '))[1] : .26, y = Math.min((a + b - q.top - q.bottom + (u - d) * q.z) / 2, b + INSET - 56 - q.bottom - d * q.z);
  return `<g transform="translate(0 ${(y + 14 * (1 - s.sayIn)).toFixed(1)})" opacity="${(.25 + .75 * s.sayIn).toFixed(2)}">${q.svg}</g>`; };

/* ── التوقيع ── نصفان: الشعار حيث تبدأ القراءة العربية، والرابط يساره، فلا يقع حرف منه تحت أزرار تكتوك اليمنى. */
const sign = (s: Shot, y: number, h: number) => { const [x, w] = cell(2, 1), [ux, uw] = cell(2, 0), film = s.kind === 'film', shop = s.kind === 'poster' && !!s.app, cx = ux + uw / 2, my = y + h / 2 - (shop ? 46 : 0), max = uw - 2 * PAD, blue = tile(x, y, w, h, s.p.vivid) + shine(x, y);
  return {x: x + w / 2, y: y + h / 2, svg: blue + (film ? tile(ux, y, uw, h, s.p.vivid) + shine(ux, y) + T(cx, +(my + 15).toFixed(1), s.url, one(s.url, 56, max), WH, 'middle', 800)
    : tile(ux, y, uw, h, s.p.pop) + shine(ux, y, WH, .7) + T(cx, +(my - 26).toFixed(1), s.cta || s.brand, one(s.cta || s.brand, 62, max), s.p.ink, 'middle', 800) + T(cx, +(my + 62).toFixed(1), s.url, one(s.url, 54, max), s.p.ink, 'middle', 800) + (shop ? stores(s, cx, my + 132, 64) : ''))}; };

/* ── الطبقات ── الإطار فوق المنطوق ثلاث طبقات: العنوان، ونصفا الرسمة. كل طبقة تلفّ ربع لفّة حول محور المكعّب.
   الحدود من مضاعفات ٣ فتقع على بكسل كامل عند ١٤٤٠ و٢١٦٠، ولا يظهر بينها خطّ. */
const A = '<!--a-->', B = '<!--b-->', Z = '<!--z-->', LAYERS = [[0, 498], [498, 816], [816, 1131]], SAY = [1131, 1332], SIGN = [1332, 1602], cut = (svg: string, a: string, z: string) => { const i = svg.indexOf(a), j = svg.indexOf(z); return i < 0 || j < 0 ? '' : svg.slice(i + a.length, j); };
/** طبقة بين y0 وy1 تلفّ من prev إلى next: إسقاط مستقيم، فعرض الوجه الذاهب جيب تمام الزاوية والقادم جيبها، والحافة بينهما جسم المكعّب. */
const turn = (prev: string, next: string, [y0, y1]: number[], q: number, dir: number, ink: string) => { const row = R(0, y0, W, y1 - y0, 0, ink); if (q <= 0 || q >= 1) return clip(row, q <= 0 ? prev : next);
  const a = q * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), x = W / 2 * (1 - c - n), px = dir > 0 ? x + W * n : x, nx = dir > 0 ? x : x + W * c, m = 6 * Math.sin(2 * a), f = (sv: string, X: number, k: number, dim: number) => `<g transform="translate(${X.toFixed(1)} 0) scale(${Math.max(.001, k).toFixed(4)} 1)">${sv}${R(0, y0, W, y1 - y0, 0, ink, `fill-opacity="${dim.toFixed(3)}"`)}</g>`;
  return row + clip(R(0, +(y0 + m).toFixed(1), W, +(y1 - y0 - 2 * m).toFixed(1), 0, ink), f(prev, px, c, .62 * n) + f(next, nx, n, .62 * c)); };
const spin = (p: string, n: string, k: (i: number) => number, ink: string) => LAYERS.map((y, i) => turn(i ? cut(p, B, Z) : cut(p, A, B), i ? cut(n, B, Z) : cut(n, A, B), y, k(i), i % 2 ? -1 : 1, ink)).join('');

const wall = (bg: string) => Array.from({length: 6}, (_, i) => { const [x, w] = cell(6, i); return tile(x, 136 - w, w, w, bg); }).join('');
/** خطوط الصفحة: أعلى كل صفّ وارتفاعه. بلاطتا التوقيع في الفيلم تنزلان عن ١٥٨٠ لأنهما زخرفة، والشعار والرابط فوقه. */
const FILM = {t: 150, th: 341, a: 505, ah: 616, g: 1338, gh: 256}, POST = {t: g, th: 330, a: 358, ah: 536, g: 1096, gh: 240}, /** للمشروع تطبيق: تطول بلاطتا التوقيع، والشارتان تحت الرابط على الصفراء */ SHOP = {t: g, th: 283, a: 311, ah: 516, g: 1024, gh: 312}, INSET = 28;
/** الوجه وقد زبط: بلاطة واحدة كبيرة تنتظر الشعار. */
const face = (s: Shot) => { const big = tile(g, FILM.t, F, FILM.a + FILM.ah - FILM.t, s.p.vivid) + shine(g, FILM.t, WH, .5, 60); return A + wall(s.p.vivid) + big + B + big + Z; };
function compose(s: Shot) {
  const film = s.H === 1920, ink = s.p.ink, body = R(0, 0, W, s.H, 0, ink);
  if (s.kind === 'explainer') return body + steps(s);
  const ad = s.kind === 'story' && s.app ? 126 : 0, y = film ? {...FILM, ah: FILM.ah - ad, g: FILM.g - ad} : s.app ? SHOP : POST, top = A + (film ? wall(off(s)) : '') + title(s, y.t, y.th) + B + view(s, y.a, y.ah) + Z, sg = sign(s, y.g, y.gh), end = s.k > 0 ? s.T / s.k : 1e9, say = speak(s, y.a + y.ah, y.g), lh = y.gh - 2 * INSET;
  const shops = ad ? tile(g, y.g + y.gh + g, F, ad - g, WH) + shine(g, y.g + y.gh + g, s.p.soft, .6) + stores(s, 540, y.g + y.gh + g + (ad - g) / 2, 84) : '', homes = film ? rooms(s, y.g + ad + y.gh + g, (i) => s.kind === 'film' ? cl((s.T - (end - 2.4) * (TURN[i] + .6) / 12) / .42) : +(i % 6 > 1)) : '';
  if (!s.off) return body + top + say + sg.svg + mark(s, sg.x, sg.y, 300, lh, true) + shops + homes;
  // الختام بالترتيب: الوجه ينحلّ أولاً، ثم يصعد الشعار من بلاطته إلى وسطه، ثم تلفّ بلاطتا الفعل والرابط بعد أن يغادر، والاسم آخراً
  const o = s.off, k = io(o, .34, .58), left = end - s.T, q = e(1.24 - left, 0, .32), done = o >= .56, L = FILM.a + FILM.ah;
  const act = tile(g, L + g, F, FILM.g - L - 2 * g, s.p.pop) + shine(g, L + g, WH, .7) + T(540, L + 137, s.cta || s.brand, 92, ink, 'middle', 800), go = tile(g, FILM.g, F, FILM.gh, WH) + shine(g, FILM.g, s.p.soft, .6) + T(540, FILM.g + (s.app ? 112 : 160), s.url, one(s.url, 112, 930), ink, 'middle', 800) + stores(s, 540, FILM.g + 188, 84);
  const swept = (x: number, w: number) => `M${(x + 380).toFixed(0)} ${FILM.t}h${w}l-380 ${L - FILM.t}h${-w}Z`, sx = lerp(-700, 1500, cl((1.2 - left) / .9));
  return body + (done ? cut(face(s), A, B) : spin(top, face(s), (i) => io(o, .1 - i * .05, .44), ink)) + turn(say, act, SAY, io(o, .56, .44), -1, ink) + turn(sg.svg, go, SIGN, io(o, .52, .48), 1, ink) + homes
    + (q > 0 ? T(540, +(975 + 30 * (1 - q)).toFixed(1), s.brand, 108, WH, 'middle', 800, `opacity="${q.toFixed(2)}"`) : '') + mark(s, lerp(sg.x, 540, k), lerp(sg.y, 551, k), lerp(300, 540, k), lerp(lh, 566, k), true)
    + (sx > -700 && sx < 1500 ? clip(R(g, FILM.t, F, L - FILM.t, RR, ink), D(swept(sx, 150) + swept(sx + 200, 44), WH, 'fill-opacity=".13"')) : '');
}
/* ── الشرح ── كل خطوة بلاطة، ورقمها لصاقة من ألوان المكعّب، ورسمتها لا تصغر عن ١٨٠ بكسل على عرض ١٠٨٠. ثلاثة أشكال للبلاطة:
   سطر بعرض الوجه (حتى ثلاث خطوات)، ومربّع رسمته فوق كلامه (أربع)، ونصف سطر رسمته بجنب كلامه (خمس وستّ). */
const NUM = [[CUBE.r, WH], [CUBE.o, ''], [CUBE.y, ''], [CUBE.g, ''], [CUBE.b, WH], [SKY, '']];
/** من خطّ عنوان الخطوة إلى خطّ سطرها، بالحبر: فلا يلمس ذيلُ ياءٍ تنوينَ السطر تحته. */
const under = (a: string, za: number, b: string, zb: number, base: number) => Math.max(base, reach([a])[1] * za + reach([b], 500)[0] * zb + 9);
const steps = (s: Shot) => { const st = s.steps || [], ink = s.p.ink, X = s.en ? TL : TR, k = s.en ? -1 : 1, n = st.length, per = n > 3 ? 2 : 1, m = Math.max(1, Math.ceil(n / per)), y0 = 320, gh = 212, gy = s.H - g - gh, foot = s.total ? 92 + g : 0, h = (gy - g - foot - y0 - (m - 1) * g) / m; let o = title(s, g, 292, 112);
  st.forEach((q, i) => { const wide = per === 1 || (i === n - 1 && n % 2 === 1), [x, w] = wide ? cell(1, 0) : cell(2, s.en ? i % 2 : 1 - i % 2), y = y0 + Math.floor(i / per) * (h + g), far = s.en ? x : x + w, near = far - k * w, slim = !wide && h < 320, [f, c] = NUM[i % 6], pad = far - k * 34;
    const chip = (cx: number, cy: number, z: number) => tile(cx - z / 2, cy - z / 2, z, z, f) + T(cx, cy + z * .25, q.n, +(z * .72).toFixed(1), c || ink, 'middle', 800); o += tile(x, y, w, h, s.p.light) + shine(x, y, WH, .95);
    if (wide) { const tx = far - k * 144, max = w - 144 - 330, a = one(q.h, 60, max), b = one(q.s, 42, max, 500), gap = under(q.h, a, q.s, b, 66), hy = y + h / 2 + 25 - gap / 2; o += chip(far - k * 71, y + h / 2, 78) + q.pic(near + k * 180, y + h / 2 + 2, Math.min(1.4, (h - 24) / 200)) + X(tx, hy, q.h, a, ink, 800) + X(tx, hy + gap, q.s, b, ink, 500); }
    else if (slim) { const low = h < 240, z = low ? 46 : 58, max = w - 34 - 246, a = one(q.h, 54, max), two = rows(q.s, {x: pad, y: 0, max, z: low ? 35 : 38, lines: 2, lead: 1.12, c: ink, en: s.en, w: 500}), gap = under(q.h, a, q.s, two.z, 48), block = z + 63 + gap + two.bottom - two.top, y1 = y + (h - block) / 2;
      o += chip(far - k * (34 + z / 2), y1 + z / 2, z) + q.pic(near + k * 122, y + h / 2 + 4, Math.min(1.2, (h - 10) / 195)) + X(pad, y1 + z + 53, q.h, a, ink, 800) + `<g transform="translate(0 ${(y1 + z + 53 + gap - two.top).toFixed(1)})">${two.svg}</g>`; }
    else { const a = one(q.h, 56, w - 68), b = one(q.s, 40, w - 68, 500), hy = y + h - 30 - under(q.h, a, q.s, b, 60); o += chip(pad - k * 39, y + 69, 78) + q.pic(x + w / 2 - k * 46, y + (h - 140) / 2, Math.min(1.5, (h - 152) / 200)) + X(pad, hy, q.h, a, ink, 800) + X(pad, y + h - 30, q.s, b, ink, 500); } });
  if (s.total) { const y = gy - g - 92, [a, v] = s.total; o += tile(g, y, F, 92, s.p.deep) + X(s.en ? g + 40 : W - g - 40, y + 62, a, 48, WH, 800) + (s.en ? TR : TL)(s.en ? W - g - 40 : g + 40, y + 62, v, one(v, 48, 560), s.p.pop, 800); }
  // التوقيع بمكانه المعتاد: الشعار يميناً، وبلاطة السطر أعرض منه لأن سطر الشرح جملة
  const [lx, lw] = cell(3, 2), [ux, uw] = cell(3, 0, 2), say = s.say.replace(/\n/g, ' '), cx = ux + uw / 2;
  return o + tile(ux, gy, uw, gh, s.p.pop) + shine(ux, gy, WH, .7) + tile(lx, gy, lw, gh, s.p.vivid) + shine(lx, gy) + T(cx, gy + 88, say, one(say, 58, uw - 2 * PAD), ink, 'middle', 800) + T(cx, gy + 166, s.url, 54, ink, 'middle', 800) + mark(s, lx + lw / 2, gy + gh / 2, 260, gh - 2 * INSET, true); };
const wipe = (prev: string, next: string, k: number, s: Shot) => { const i = next.indexOf(A), j = next.indexOf(Z); return i < 0 || j < 0 ? next : next.slice(0, i) + spin(prev, next, (n) => io(k, n * .13, .74), s.p.ink) + next.slice(j + Z.length); };
export default {font: 'Rubik', compose, wipe, wipeDur: .62} as Skin;
