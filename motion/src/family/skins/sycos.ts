/* هيئة سوريا كوزمتكس: كرتونة عرض على كاونتر المحل. ظهرها مقصوص جناحي فراشة وعليه العنوان، والمنتج واقف في قلبها
   فيصير جسم الفراشة، وشفتها الأمامية تحمل الكلام والتوقيع ولا تتحرّك. بين مشهدين يطوي اللوح جناحيه ويكشف ما وراءه،
   وفي الختام يصعد الشعار من الشفة إلى الجناحين فيلبس ألوانه الرسمية، وينزلق الرابط إلى الوسط فيصير زرّاً. */
import {type Skin, type Shot, W, R, T, place, mark, enter, uid, width, mix, stores, storesWide} from '../skin';
import {cl, e, b, io, lerp, sin, fit, lead, TR, edge as ink, C, D, P} from '../kit';
const WH = '#FFFFFF', MAG = '#C026D3';
/** أقلّ مسافة بين حبرين متجاورين: عنوان ورسمة وكلام وشعار وخطّ إطار. */
const AIR = 40;
/** خطوط الصفحة: طرف الجناح a، وثلمة الوسط n، والخصر m، وأرض العلبة z، وشفتها lip، وقاعدتها foot، وأنصاف العرض u. */
type Geo = {a: number; n: number; m: number; z: number; lip: number; foot: number; u1: number; u2: number; u3: number; u4: number};
const FILM: Geo = {a: 28, n: 118, m: 744, z: 1176, lip: 1226, foot: 1650, u1: 512, u2: 454, u3: 506, u4: 480}, POST: Geo = {a: 14, n: 64, m: 632, z: 932, lip: 980, foot: 1500, u1: 516, u2: 452, u3: 510, u4: 484}, STEP: Geo = {...POST, n: 58, z: 1008, lip: 1052, u2: 470, u3: 514, u4: 492};
/** نصف الفراشة ستة منحنيات من الثلمة إلى الأرض، تُقاس من محور الوسط. f رفّة خفيفة. */
const curve = (g: Geo, f = 0) => { const u1 = g.u1 - 7 * f, a = g.a + 6 * f, u3 = g.u3 - 5 * f, h = g.z - a, lo = g.z - g.m, q = u1 / 512, wx = g.u2 + 6, wy = g.m - 14;
  return [[[70 * q, g.n - 54 * q], [u1 * .48, a - 2], [u1 - 104 * q, a]], [[u1 - 34 * q, a], [u1, a + 38 * q], [u1, a + 108 * q]], [[u1, a + h * .36], [u1 - 10 * q, g.m - 150 * q], [wx, wy]], [[wx + (wx - u1 + 10 * q) * .09, wy + (150 * q - 14) * .09], [g.u2 + 1, g.m + 8.8], [g.u2 + 12, g.m + 14]], [[u3 - 24, g.m + 40], [u3, g.m + lo * .3], [u3, g.m + lo * .52]], [[u3, g.m + lo * .76], [g.u4 + 2, g.z - 50], [g.u4, g.z]]]; };
const pt = (k: number, [u, y]: number[]) => `${(540 + k * u).toFixed(1)} ${y.toFixed(1)}`;
/** حافّة نصف واحد خطاً مفتوحاً: k ١ يمين و-١ يسار. */
const edge = (g: Geo, f: number, k: number) => `M540 ${g.n}` + curve(g, f).map((c) => ' C' + c.map((q) => pt(k, q)).join(' ')).join('');
/** اللوح كله مغلقاً. base ما بين طرفيه السفليين. */
const fly = (g: Geo, f = 0, base = ` V${g.z + 60} H${540 - g.u4}`) => { const S = curve(g, f); return edge(g, f, 1) + base + ` L${pt(-1, S[5][2])}` + [5, 4, 3, 2, 1, 0].map((i) => ' C' + [S[i][1], S[i][0], i ? S[i - 1][2] : [0, g.n]].map((q) => pt(-1, q)).join(' ')).join('') + 'Z'; };
const inset = (g: Geo, d: number): Geo => ({...g, a: g.a + d, n: g.n + d * 1.27, u1: g.u1 - d, u2: g.u2 - d, u3: g.u3 - d, u4: g.u4 - d});
const flap = (t: number) => sin(t, .21);
type Stop = [number, string, number?];
const stops = (l: Stop[]) => l.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op === undefined ? '' : ` stop-opacity="${op}"`}/>`).join('');
const grad = (id: string, l: Stop[], x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(l)}</linearGradient>`;
/** ألوان الفراشة: سماوي فليلكي فماجنتا، وهي تدرّج الشعار نفسه. */
const foil = (s: Shot): Stop[] => [[0, s.p.pop], [.5, s.p.soft], [1, MAG]];
const paint = (s: Shot) => `<defs>${grad('syw', [[0, s.p.pop], [.7, s.p.soft], [1, s.p.soft]])}${grad('syb', [[0, mix(s.p.vivid, s.p.soft, .16)], [1, s.p.vivid]], 1, 1)}${grad('syr', [[0, s.p.vivid, .42], [1, s.p.vivid, 0]])}${grad('syi', [[0, mix(s.p.soft, WH, .45)], [1, WH]])}${grad('syf', foil(s), 1, 1)}<radialGradient id="sys">${stops([[0, s.p.deep, .55], [.6, s.p.deep, .28], [1, s.p.deep, 0]])}</radialGradient></defs>`;
/** وجه اللوح: لونه، وخطّ الهولوغرام داخل حافّته. */
const face = (s: Shot, g: Geo, bg: string, f: number) => { const id = uid('syh'), x = (s.T * 130) % 2160 - 540;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x.toFixed(1)}" y1="0" x2="${(x + 1080).toFixed(1)}" y2="500" spreadMethod="reflect">${stops(foil(s))}</linearGradient></defs>` + D(`M20 0H1060V${g.lip}H${490 + g.u4}V${g.z + 4}H${590 - g.u4}V${g.lip}H20Z`, bg) + P(fly(inset(g, 27), f), `url(#${id})`, 9); };
/** ما حول اللوح، ويُرسم بعد الرسمة فتنتهي عند حافّة الكرتون بلا قصّ: جدار سماوي ينزل إلى ليلكي، وكاونتر لامع، وقرنا الفراشة، وحافّتها البيضاء وظلّ جناحها الأعلى. هو نفسه في كل المشاهد فلا يقفز مع الانتقال. */
const around = (s: Shot, g: Geo, f: number) => { const y = +(g.z + (g.u4 - 452) / 43 * (g.lip - g.z)).toFixed(1), rim = [1, -1].map((k) => edge(g, f, k) + ` V${y}`).join(' '), h = g.n - g.a, S = curve(g, f), [A, B] = S[2], under = [1, -1].map((k) => `M${pt(k, S[1][2])} C${S[2].map((q) => pt(k, q)).join(' ')} l${k * 10} 24 C${pt(k, [B[0] + 15, B[1] + 14])} ${pt(k, [A[0] + 13, A[1]])} ${pt(k, S[1][2])}Z`).join(' ');
  return D(`M0 0H${W}V${s.H}H0Z ` + fly(g, f, ` V${y} L1035 ${g.lip} H45 L${540 - g.u4} ${y}`), 'url(#syw)', 'fill-rule="evenodd"') + (g.foot < s.H ? R(0, g.foot - 46, W, s.H - g.foot + 46, 0, mix(s.p.soft, WH, .62)) + R(44, g.foot, 992, 190, 0, 'url(#syr)') : '')
    + [-1, 1].map((k) => { const w = 5 * sin(s.T, .33, k), x = +(540 + k * (h * .9 + w)).toFixed(1), v = +(g.a + h * .1 + w * .6).toFixed(1); return P(`M${540 + k * 8} ${g.n} C${540 + k * 14} ${(g.n - h * .5).toFixed(1)} ${(540 + k * h * .36).toFixed(1)} ${v} ${x} ${v}`, WH, 8) + C(x, v, 7 + h * .043, WH); }).join('')
    + D(under, s.p.ink, 'fill-opacity=".2"') + P(rim, WH, 14); };
/** أرض العلبة: لوح التثبيت الأبيض، والشقّ الذي يدخل فيه ظهرها. تُرسم قبل عبوة حقيقية تقف عليها، وبعد رسمة على اللوح. */
const sides = (g: Geo) => D(`M45 ${g.lip} L88 ${g.z} M992 ${g.z} L1035 ${g.lip}`, 'none', `stroke="${WH}" stroke-width="8"`);
const floor = (s: Shot, g: Geo) => D(`M88 ${g.z} H992 L1035 ${g.lip} v3 H45 v-3Z`, 'url(#syi)') + R(84, g.z - 4, 912, 8, 4, WH) + R(96, g.z + 3, 888, 4, 2, s.p.vivid, 'fill-opacity=".26"') + sides(g);
/** شفة العلبة: وجهها البنفسجي بحافّة كرتون بيضاء ونصف قمر الفتح. تُرسم بعد الرسمة. */
const lip = (s: Shot, g: Geo) => { const y = g.lip; return D(`M40 ${y} H1040 V${g.foot - 10} q0 10 -10 10 H50 q-10 0 -10 -10Z`, 'url(#syb)') + D(`M498 ${y} A42 16 0 0 0 582 ${y}Z`, s.p.deep) + D(`M40 ${y} H498 A42 16 0 0 0 582 ${y} H1040`, 'none', `stroke="${WH}" stroke-width="9" stroke-linejoin="round"`); };
/** العبوات الحقيقية في الرسمة، أي كل صورة غير الشعار: [يسار، أعلى، يمين، أسفل، ظهور] بعد تحويلات مجموعاتها. المشهد يستدعي c.pic في كل إطار ولو بظهور ٠، فلا يتبدّل الحامل في وسطه. */
const packs = (s: Shot) => { const out: number[][] = [], st = [[1, 0, 0, 1, 0, 0, 1]], by = (A: number[], B: number[]) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5], A[6]];
  if (s.art.includes('<image')) for (const [tag, g, im] of s.art.matchAll(/<g\b([^>]*)>|<\/g>|<image\b([^>]*)>/g)) { let M = st[st.length - 1];
    if (tag === '</g>') { if (st.length > 1) st.pop(); continue; }
    if (im === undefined) { if (tag.endsWith('/>')) continue; for (const [, k, v] of (/transform="([^"]*)"/.exec(g)?.[1] ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) { const [n, o = 0, z = 0, ...r] = v.trim().split(/[\s,]+/).map(Number), c = Math.cos(n * Math.PI / 180), i = Math.sin(n * Math.PI / 180); M = by(M, k === 'translate' ? [1, 0, 0, 1, n, o] : k === 'scale' ? [n, 0, 0, o || n, 0, 0] : k === 'rotate' ? [c, i, -i, c, o - c * o + i * z, z - i * o - c * z] : [n, o, z, ...r]); }
      st.push([...M.slice(0, 6), M[6] * +(/\bopacity="([\d.]+)/.exec(g)?.[1] ?? 1)]); continue; }
    const url = /href="([^"]*)"/.exec(im)?.[1]; if (url === s.logo || url === s.logoOn) continue; const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => +(new RegExp(`\\s${k}="(-?[\\d.]+)`).exec(im)?.[1] ?? 0)), q = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([u, v]) => [M[0] * u + M[2] * v + M[4], M[1] * u + M[3] * v + M[5]]), X = q.map((o) => o[0]), Y = q.map((o) => o[1]); out.push([Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), M[6]]); }
  return out; };
/** جناحان من كرتون ملوّن خلف العبوة الحقيقية فتصير جسمهما، يرفّان رفّة مزدوجة كل ثلاث ثوان. */
const wings = (s: Shot, g: Geo) => { const k = (g.z - (s.H === 1920 ? 578 : 436) - AIR) / 596, q: Geo = {...g, a: g.z - 596 * k, n: g.z - 476 * k, m: g.z - 238 * k, u1: 376, u2: 258, u3: 346, u4: 256}, film = s.kind === 'film', x = (s.T % 3.1) / .62, c = film ? (s.i ? lerp(.12, 1, b(s.t, .2, .5)) : 1) * (.985 + .015 * sin(s.T, .5)) * (1 - (x < 1 ? .15 * Math.sin(x * Math.PI * 2) ** 2 : 0)) : 1, d = fly(q, 0, ` V${g.z - 2} H${540 - q.u4}`);
  return `<g transform="matrix(${c.toFixed(4)} 0 0 1 ${(540 * (1 - c)).toFixed(2)} 0)">` + D(d, s.p.ink, 'transform="translate(0 12)" fill-opacity=".18"') + D(d, 'url(#syf)', `stroke="${WH}" stroke-width="12" stroke-linejoin="round"`) + P(fly(inset(q, 40), 0, ` V${g.z - 2} H${580 - q.u4}`), WH, 4, 'stroke-opacity=".6"') + '</g>'; };
/** ما على اللوح وحده، ليُطوى بلا جداره ولا شفته: قطعتان بين علامتين. */
const mine = (k: number, inner: string) => `<!--sy${k}-->${inner}<!--/sy${k}-->`;
const leaf = (svg: string) => [1, 2].map((k) => { const at = svg.indexOf(`<!--sy${k}-->`); return at < 0 ? '' : svg.slice(at, svg.indexOf(`<!--/sy${k}-->`)) + `<!--/sy${k}-->`; }).join('');
/** الجناحان يُطويان حول محور الوسط: t من ٠ مفتوح إلى ١ مطبق، يبدأ هادئاً ويُطبق بسرعة كرفّة. inner ما على اللوح.
   وقدم العبوة الحقيقية تنزل عن اللوح إلى أرض العلبة، فترتفع إليه مع أول الطيّ ولا تنقصّ فجأة. */
const fold = (s: Shot, g: Geo, inner: string, t: number, f: number) => { const id = uid('syl'), q = t * t * (1.6 - .6 * t), a = q * 1.555, c = Math.cos(a), v = .2 * Math.sin(a), toe = inner.includes('<!--syp-->') ? 36 * (1 - cl(q * 9)) : 0;
  return `<defs><g id="${id}">${inner}</g></defs>` + ([-1, 1] as const).map((k) => { const d = edge(g, f, k), z = d + ` L540 ${g.z}Z`, n = id + (k > 0 ? 'r' : 'l'), m = (c0: number) => `matrix(${c0.toFixed(4)} ${(-k * v).toFixed(4)} 0 1 ${(540 * (1 - c0)).toFixed(2)} ${(k * 540 * v).toFixed(2)})`;
    return `<defs><clipPath id="${n}"><path d="${toe ? `${d} H${540 + k * (g.u4 - 50)} V${(g.z + toe).toFixed(1)} H540Z` : z}"/></clipPath></defs>` + D(z, s.p.ink, `transform="${m(Math.min(1, c + .05))}" fill-opacity="${(.2 * cl(q * 6) * cl((1 - q) * 5)).toFixed(3)}"`) + `<g transform="${m(c)}">` + P(d, WH, 14) + `<g clip-path="url(#${n})"><use href="#${id}"/></g>` + D(z, s.p.ink, `fill-opacity="${((k > 0 ? .14 : .4) * Math.sin(a)).toFixed(3)}"`) + '</g>'; }).join(''); };
const only = (shape: string, inner: string) => { const id = uid('sh'); return `<defs><clipPath id="${id}">${shape}</clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; };
/** التوقيع: الشعار ثم الرابط، بينهما طيّة منقّطة، والاثنان في الوسط. */
const sign = (s: Shot, cy: number, lw: number, h = 0) => { const z = 46, u = width(s.url, z), col = Math.max(u, h && storesWide(h)), all = lw + 76 + col, x = 540 + all / 2, ux = x - all + col / 2, half = h ? h * .9 : 44; return {lx: x - lw / 2, ux, z, dots: P(`M${(x - lw - 38).toFixed(1)} ${cy - half} V${cy + half}`, WH, 3, 'stroke-dasharray="1 11" opacity=".75"') + (h ? stores(s, ux, cy + h * .49, h) : '')}; };
/** الرابط: في مكانه من التوقيع حين k صفر، ثم ينزلق إلى وسط الشفة عند y ويُفتح تحته زرّ من وسطه، فيصير حبراً حيث وصل الزرّ. */
const link = (s: Shot, S: {ux: number; z: number}, cy: number, y = cy, k = 0, z = 60, tall = 116) => { const w = (width(s.url, z) + z * 1.94) * k, h = tall * cl(k * 9), pill = R(+(-w / 2).toFixed(1), +(-h / 2).toFixed(1), +w.toFixed(1), +h.toFixed(1), +(Math.min(w, h) / 2).toFixed(1), s.p.pop), text = (c: string) => T(0, z * .3, s.url, z, c); return `<g transform="translate(${lerp(S.ux, 540, k).toFixed(1)} ${lerp(cy, y, k).toFixed(1)}) scale(${lerp(S.z / z, 1, k).toFixed(4)})">` + (k < 1 ? text(WH) : '') + (k > 0 ? pill + (k < 1 ? only(pill, text(s.p.ink)) : text(s.p.ink)) : '') + '</g>'; };
/** سقف اللوح: أدنى ما يصل إليه خطّه الداخلي فوق كل عمودين، من محور الوسط إلى الطرف. */
const roof = (g: Geo) => { const r = Array<number>(270).fill(0), q = curve(inset(g, 27), 1); let p = [0, g.n + 34.3]; for (const c of q.slice(0, 2)) { for (let i = 0; i <= 900; i++) { const t = i / 900, m = 1 - t, at = (j: number) => m ** 3 * p[j] + 3 * m * m * t * c[0][j] + 3 * m * t * t * c[1][j] + t ** 3 * c[2][j], u = Math.floor(at(0) / 2); if (u < 270) r[u] = Math.max(r[u], at(1) + 4.5); } p = c[2]; } return r; };
/** العنوان بحبره المقيس: أسطره كلها على محور الفراشة، ولا تضيق المسافة بينها عن حبرها، ويبعد AIR عن سقف اللوح وعن under (أعلى الرسمة) ويتوسّط ما بينهما. وإن لم يتّسع صغُر. */
type Head = {rows: string[]; z: number; ys: number[]; low: number};
const seen = new Map<string, Head>();
const block = (t: string, g: Geo, z0: number, high: number, under: number): Head => { const key = [t, g.a, g.n, z0, high, under.toFixed(0)].join('|'), old = seen.get(key); if (old) return old; const top = roof(g);
  for (let z = z0; ; z -= 3) { const L = t.split('\n'), f = L.length > 1 ? {rows: L, z: Math.min(z, ...L.map((r) => 880 / width(r, 100) * 100))} : fit(t, 880, z, 2), off = f.rows.map(() => 0); let up = 0, down = Infinity, low = 0;
    f.rows.forEach((r, j) => { if (j) off[j] = off[j - 1] + lead(f.rows[j - 1], r, f.z, 'center', {base: 1.2, gap: f.z * .2, most: 1.46}); const A = ink(r, f.z, 'center', false), B = ink(r, f.z, 'center', true); A.forEach((v, i) => { if (v !== v) return; up = Math.max(up, Math.max(high, top[Math.min(269, Math.abs(i - 270))] + AIR + 5) - v - off[j]); down = Math.min(down, under - AIR - 7 - B[i] - off[j]); low = Math.max(low, B[i] + off[j]); }); });
    if (up <= down || z <= 72) { const y = under === Infinity ? up : (up + Math.max(up, down)) / 2, out = {rows: f.rows, z: f.z, ys: off.map((v) => +(y + v).toFixed(1)), low: y + low}; seen.set(key, out); return out; } } };
/** الكلام على الشفة: الأول عريض، والثاني أخفّ حين يكسره الكاتب. خطّه ثابت، y لسطر وy2 لأول سطرين، ولا يتزحزح إلا إن اقترب حبره أقلّ من AIR من نصف القمر فوقه أو من الشعار تحته، وإن لم يتّسع بينهما صغُر. */
const speech = (s: Shot, g: Geo, cy: number, lw: number, y: number, y2: number, z0: number, max: number, lines = 2) => { if (!s.say) return ''; const key = [s.say, g.lip, cy, z0].join('|'), own = lines > 1 && s.say.includes('\n'), w = (i: number) => own && i ? 400 : 700; let h = seen.get(key);
  for (let z = z0; !h; z -= 2) { const L = s.say.split('\n'), f = own ? {rows: L, z: Math.min(z, ...L.map((r, i) => max / width(r, 100, w(i)) * 100))} : fit(L.join(' '), max, z, lines), most = (k: number, r: string, i: number) => Math.max(...ink(r, f.z, 'center', k > 0, w(i)).map((v) => v === v ? v * k : -99)), up = most(-1, f.rows[0], 0), low = Math.max(...f.rows.map((r, i) => i * f.z * 1.18 + most(1, r, i))), a = g.lip + 21 + AIR + up, c = cy - lw / s.ratio / 2 - AIR - low;
    if (a <= c || z <= 38) { const at = a <= c ? Math.max(a, Math.min(c, f.rows.length > 1 ? y2 : y)) : (a + c) / 2; h = {rows: f.rows, z: f.z, ys: f.rows.map((_, i) => +(at + i * f.z * 1.18).toFixed(1)), low: at + low}; seen.set(key, h); } }
  return h!.rows.map((r, i) => T(540, h!.ys[i], r, h!.z, WH, 'middle', w(i), s.sayIn < 1 ? `fill-opacity="${(.2 + .8 * s.sayIn).toFixed(2)}"` : '')).join(''); };
const heading = (s: Shot, h: Head, c: string) => { const go = enter(s, .16); return h.rows.map((r, i) => { const q = go(i); return q <= 0 ? '' : T(540, +(h.ys[i] + (1 - q) * 40).toFixed(1), r, h.z, c, 'middle', 700, q < 1 ? `fill-opacity="${q.toFixed(3)}"` : ''); }).join(''); };
function stage(s: Shot) {
  const film = s.kind === 'film', tall = s.H === 1920, g = tall ? FILM : POST, f = film ? flap(s.T) : 0, head = s.tone === 'light' ? s.p.vivid : s.ink, goods = packs(s), real = goods.length > 0;
  const top = tall ? 578 : 436, base = g.z + (real ? 26 : 8), [a0, z0] = s.span, k0 = Math.min(.8, (base - top) / (z0 - a0)), shop = !!s.app && !film, cy = tall ? 1510 : shop ? 1250 : 1246, lw = shop ? tall ? 300 : 262 : tall ? 250 : 224, bh = shop ? tall ? 82 : 72 : 0, S = sign(s, cy, lw, bh);
  // ظلّ كل عبوة تحت قدمها هي، ويخفّ كلما ارتفعت عن الأرض
  const under = goods.map(([l, , r, d, o]) => { const up = (z0 - d) * k0, w = (r - l) / 2 * k0; return up > 150 ? '' : `<ellipse cx="${(540 + ((l + r) / 2 - 540) * k0).toFixed(1)}" cy="${base - 3}" rx="${(w * 1.16 + 26).toFixed(1)}" ry="${(15 + w * .04).toFixed(1)}" fill="url(#sys)" fill-opacity="${(o * cl(1 - Math.max(0, up) / 150)).toFixed(3)}"/>`; }).join('');
  const back = mine(1, face(s, g, s.bg, f) + (real ? wings(s, g) : '')), front = mine(2, (real ? '<!--syp-->' + under : '') + place(s, 60, top, 960, base - top, {max: .8}) + heading(s, block(s.title, g, tall ? 126 : 108, tall ? 150 : 0, base - (z0 - a0) * k0), head));
  if (!s.off) return paint(s) + back + (real ? floor(s, g) : '') + front + around(s, g, f) + (real ? sides(g) : floor(s, g)) + lip(s, g) + (tall ? speech(s, g, cy, lw, 1360, 1330, 52, 820) : speech(s, g, cy, lw, 1108, 1080, 46, 900)) + S.dots + link(s, S, shop ? cy - bh * .6 : cy) + mark(s, S.lx, cy, lw, 400, true);
  // الختام: اللوح الأخير يطوي جناحيه عن لوح فاتح، والشعار يصعد أبيض ما دام على الشفة وبألوانه حين يعبر إلى اللوح. لكل جناحين شيء واحد: الشعار فوق والاسم تحت، والخصر بينهما خالٍ
  const q = cl(s.off / .46), up = b(s.off, .38, .62), k = up > 1 ? 1 + (up - 1) * .35 : up, x = lerp(S.lx, 540, k), y = lerp(cy, 545, k), w = lerp(lw, 560, Math.min(1, k)), half = w / s.ratio / 2, cut = g.lip - 5, u = e(s.off, .64, .36), logo = (on: boolean) => mark(s, x, y, w, 400, on), show = (y1: number, t: string | undefined, sz: number, c: string, wt = 700) => u > 0 && t ? T(540, +(y1 + 24 * (1 - u)).toFixed(1), t, sz, c, 'middle', wt, `fill-opacity="${u.toFixed(2)}"`) : '';
  return paint(s) + face(s, g, s.p.light, f) + around(s, g, f) + floor(s, g) + (q < 1 ? fold(s, g, back + front, q, f) : '') + lip(s, g) + (s.off < .2 ? `<g opacity="${(1 - s.off / .2).toFixed(2)}">${S.dots}</g>` : '')
    + show(990, s.brand, 100, s.p.vivid) + (s.app ? show(1329, s.cta, 56, WH) + stores(s, 540, 1532, 92, e(s.off, .66, .34)) : show(1354, s.cta, 66, WH)) + link(s, S, cy, s.app ? 1417 : 1487, io(s.off, .38, .44), s.app ? 52 : 60, s.app ? 88 : 116)
    + (y - half >= cut ? logo(true) : y + half <= cut ? logo(false) : only(R(0, 0, W, cut, 0, WH), logo(false)) + only(R(0, cut, W, s.H, 0, WH), logo(true)));
}
/** سطر الخطوة في صفّين على الأكثر: يُكسر حيث كسره الكاتب، ثم عند الفاصلة، ولا ينتهي صفّ بحرف معلّق. */
const wrap = (t: string, max: number, z: number) => { const w = t.split(' '), of = (l: string[]) => Math.max(...l.map((r) => width(r, z, 400))), cuts = t.includes('\n') ? [t.split('\n')] : [[t], ...w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')])], cost = (l: string[]) => l.length > 1 ? of(l) * (/[،؛:]$/.test(l[0]) ? .75 : / (من|في|عن|مع|على|إلى|ما|وما|لا|ولا|أو|شو|كل)$/.test(l[0]) ? 1.5 : 1) : of(l) > max ? 9e9 : 0;
  const rows = cuts.sort((a, c) => cost(a) - cost(c))[0], k = Math.min(1, max / of(rows)); return z * k < 34 ? fit(t, max, 34, 3, 400) : {rows, z: z * k}; };
/** الشرح: أجنحة الفراشة الأربعة خانات، وكل خطوة على جناح، بمحاذاة واحدة: الرسمة على حافّة الخانة اليمنى والرقم شارة على زاويتها، والعنوان وسطره يبدآن من x واحد بجانبها. */
function steps(s: Shot) {
  const st = s.steps!, light = s.tone === 'light', head = light ? s.p.vivid : s.ink, n = st.length, per = Math.ceil(n / 2), t = block(s.title, STEP, n > 4 ? 84 : 96, 0, Infinity), top = t.low + AIR, h = (STEP.z - 4 - top) / per, g = {...STEP, m: top + h * (per - 1)};
  const cell = `<path d="${fly(inset(g, 38), 0, ` V${g.z - 8} H${578 - g.u4}`)}"/>`, tint = [mix(s.bg, s.p.pop, light ? .26 : .2), mix(s.bg, s.p.soft, light ? .34 : .24)];
  const slim = h < 230, q = slim ? 116 : 130, half = q / 2, gap = 20, room = 388 - q - gap, drop = slim ? 29 : 34, wide = (i: number) => i === n - 1 && n % 2 === 1, hd = Math.min(slim ? 54 : 60, ...st.map((o, i) => (wide(i) ? 560 : room) / width(o.h, 100) * 100)), cap = st.map((o, i) => wrap(o.s, wide(i) ? 560 : room, 37)), z = Math.min(...cap.map((l) => l.z)), row = z * (slim ? 1.14 : 1.22);
  let cells = '', out = '';
  st.forEach((o, i) => { const r = Math.floor(i / 2), right = i % 2 === 0, y = top + r * h, cy = y + h / 2, L = cap[i].rows, tw = Math.max(width(o.h, hd), ...L.map((v) => width(v, z, 400))), xr = wide(i) ? 540 + (q + gap + tw) / 2 : right ? 957 : 500, tx = xr - q - gap, y1 = cy + (hd * .77 - drop - z * .77 - (L.length - 1) * row) / 2;
    cells += R(wide(i) ? 0 : right ? 547 : 0, +(y + 7).toFixed(1), wide(i) ? W : 533, +(h - 14).toFixed(1), 30, tint[(i + r) % 2]);
    out += D(`M${xr - q + 42} ${(cy - half).toFixed(1)} h${q - 56} a14 14 0 0 1 14 14 v${q - 56} a42 42 0 0 1 -42 42 h${56 - q} a14 14 0 0 1 -14 -14 v${56 - q} a42 42 0 0 1 42 -42Z`, WH) + o.pic(xr - half, cy, q / 196) + C(xr - 12, cy - half + 12, 26, s.p.vivid, `stroke="${WH}" stroke-width="5"`) + T(xr - 12, cy - half + 24, o.n, 34, WH)
      + TR(tx, +y1.toFixed(1), o.h, hd, head) + L.map((v, j) => TR(tx, +(y1 + drop + z * .77 + j * row).toFixed(1), v, z, s.ink, 400)).join(''); });
  const cy = 1252, lw = 208, S = sign(s, cy, lw); return paint(s) + face(s, g, s.bg, 0) + only(cell, cells) + out + heading(s, t, head) + around(s, g, 0) + floor(s, g) + lip(s, g) + speech(s, g, cy, lw, 1146, 1146, 44, 900, 1) + S.dots + link(s, S, cy) + mark(s, S.lx, cy, lw, 400, true);
}
const compose = (s: Shot) => s.kind === 'explainer' && s.steps?.length ? steps(s) : stage(s);
const wipe = (prev: string, next: string, k: number, s: Shot) => next + (k >= 1 ? '' : fold(s, FILM, leaf(prev), k, flap(s.T - s.t - .001)));
export default {font: 'Readex', compose, wipe, wipeDur: .52} as Skin;
