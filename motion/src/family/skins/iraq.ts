/* هيئة عراق كوزمتكس: شباك بيت بغدادي على جدار، وعقده صفّ أقلام حمرة بأكمام ذهب تتدرّج من الكريمي إلى التوتي،
   فيُعرف من أول نظرة أنه بيت جمال. درفتا شناشيل بزجاج فيروزي ووردي، ودجّة حجر يقف عليها المنتج كأنها منصّة عرض
   ووراه طاقة أفتح بشكل العقد نفسه، والشعار حروف على الجدار بمحاذاة العنوان، والرابط لوحة عنوان الدار مثبّتة على
   حافة طابوق أسفل الجدار، وطابوقه درجات الأقلام نفسها كأنها عيّنات لون.
   الانتقال: تنسدّ الدرفتان على مشهد وتنفتحان على الذي بعده، فيطلع لون الجدار الجديد من الشباك.
   والختام: يضوي الشباك كله ويقف الشعار مكان المنتج. وما يتحرّك طول الفيلم شيء واحد: قلم يطلع من كمّه
   درجة بعد درجة من اليمين إلى اليسار، كأنه الدرجة المختارة. */
import {type Skin, type Shot, type Tone, W, R, T, TL, TR, G, place, clip, lum, mark, mix, stores, storesWide, width, withFont} from '../skin';
import {b as back, cl, e, io, lerp, D, fit, type Pal} from '../kit';
const TILE = '#1F7A74', ROSE = '#B5434E', CLEAR = 'Plex', f1 = (n: number) => +n.toFixed(1), rad = Math.PI / 180;
/** أقلّ فراغ بين حبرين لا علاقة بينهما: عنوان وعقد، دجّة وسطر، سطر ولوحة. */
const GAP = 40;

/* ── العقد البغدادي: أربعة مراكز، كتف مستدير ثم ذراع شبه مستقيم إلى رأس مدبّب ── */
type Bow = {a: number; h: number; r: number; th: number; q: number; R: number; cx: number; cy: number};
const made = new Map<string, Bow>();
/** a نصف الفتحة، وh ارتفاع العقد، وr استدارة الكتف، وtip ميل الذراع عند الرأس بالدرجات. */
const bow = (a: number, h: number, r: number, tip = 10): Bow => { const key = [a, h, r, tip].join(), hit = made.get(key); if (hit) return hit; let lo = 10, hi = 89, B: Bow | null = null;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, th = m * rad, c = Math.cos(th), s = Math.sin(th), q = a - r, den = 2 * (r + q * c - h * s), d = den > 0 ? (q * q + h * h - r * r) / den : 1e9, x: Bow = {a, h, r, th, q, R: r + d, cx: q - d * c, cy: -d * s}; if (den <= 0 || Math.atan2(-x.cx, h - x.cy) / rad > tip) hi = m; else { lo = m; B = x; } }
  made.set(key, B!); return B!; };
/** ارتفاع الرأس حين يُزاح العقد o إلى الخارج، وارتفاع الحافة فوق x. */
const peak = (b: Bow, o = 0) => b.cy + Math.sqrt((b.R + o) ** 2 - b.cx ** 2);
const rise = (b: Bow, x: number, o = 0) => { x = Math.abs(x); if (x >= b.a + o) return 0; return x > b.q + (b.r + o) * Math.cos(b.th) ? Math.sqrt(Math.max(0, (b.r + o) ** 2 - (x - b.q) ** 2)) : b.cy + Math.sqrt((b.R + o) ** 2 - (x - b.cx) ** 2); };
const gate = (b: Bow, x: number, ys: number, foot: number, o = 0) => { const r = b.r + o, R1 = b.R + o, jx = b.q + r * Math.cos(b.th), jy = ys - r * Math.sin(b.th); return `M${f1(x - b.a - o)} ${f1(foot)}V${f1(ys)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - jx)} ${f1(jy)}A${f1(R1)} ${f1(R1)} 0 0 1 ${f1(x)} ${f1(ys - peak(b, o))}A${f1(R1)} ${f1(R1)} 0 0 1 ${f1(x + jx)} ${f1(jy)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + b.a + o)} ${f1(ys)}V${f1(foot)}Z`; };
/** أقلام العقد من كتفه الأيمن إلى الأيسر ومفتاحه في وسطه. tip يعطي القلم j طالعاً من كمّه بقدر out: كمّه وجسمه وقصّته المائلة. */
type Ring = {n: number; tip: (j: number, out?: number) => {body: string; cut: string; cup: string; far: number}; key: string; mid: number};
const laid = new Map<string, Ring>();
const ring = (b: Bow, x: number, ys: number, o1: number, o2: number, pitch: number, gap: number, slant: number, out1 = 6, CUP = 14): Ring => { const id = [b.a, b.h, b.r, x, ys, o1, o2, pitch, gap].join(), hit = laid.get(id); if (hit) return hit; const om = (o1 + o2) / 2, L2 = (b.r + om) * b.th, phi = Math.atan2(peak(b, om) - b.cy, -b.cx), L = L2 + (b.R + om) * (phi - b.th), key = pitch * .74, n = Math.round((L - key) / pitch), p = (L - key) / n;
  const at = (s: number, o: number) => { const far = s > L2, q = far ? b.th + (s - L2) / (b.R + om) : s / (b.r + om), r = (far ? b.R : b.r) + o; return [(far ? b.cx : b.q) + r * Math.cos(q), ys - (far ? b.cy : 0) - r * Math.sin(q)]; };
  const one = (j: number, out: number) => { const m = j < n ? 1 : -1, i = m > 0 ? j : 2 * n - 1 - j, s1 = i * p + gap / 2, s2 = (i + 1) * p - gap / 2, z = (s: number, o: number) => { const [dx, y] = at(s, o); return `${f1(x + m * dx)} ${f1(y)}`; }, l = o2 + out - slant, h = o2 + out, w = s2 - s1;
    return {cup: `M${z(s1 - gap * .22, o1 - CUP)}L${z(s1 - gap * .22, o1 + CUP * .2)}L${z(s2 + gap * .22, o1 + CUP * .2)}L${z(s2 + gap * .22, o1 - CUP)}Z`, body: `M${z(s1, o1)}L${z(s1, l)}L${z(s2, h)}L${z(s2, o1)}Z`, cut: `M${z(s1, l)}Q${z(s1 + w * .4, l + slant * .95)} ${z(s2, h)}Q${z(s1 + w * .72, l - slant * .1)} ${z(s1, l)}Z`, far: Math.max(at(s1, l)[0], at(s2, h)[0])}; };
  const s0 = L - key + gap / 2, A = at(s0, o1 - CUP), B = at(s0, o2 + out1), w = out1 * .4;
  const r: Ring = {n: 2 * n, mid: ys - peak(b, om), tip: (j, out = 0) => one(j, out), key: `M${f1(x + A[0])} ${f1(A[1])}L${f1(x + B[0] + w)} ${f1(B[1])}L${x} ${f1(ys - peak(b, o2 + out1))}L${f1(x - B[0] - w)} ${f1(B[1])}L${f1(x - A[0])} ${f1(A[1])}L${x} ${f1(ys - peak(b, o1 - CUP))}Z`};
  laid.set(id, r); return r; };

/* ── الألوان ── الجدار لون العلامة وداخل الشباك أفتح منه، والنهار جدار كريمي وحروف نحاس. */
type Look = {wall: string; fg: string; wood: string; lace: string; stone: string; edge: string; shade: string; mortar: string; on: boolean};
const looks = (p: Pal, tone: Tone): Look => tone === 'light' ? {wall: p.light, fg: p.ink, wood: p.deep, lace: p.soft, stone: mix(p.light, '#FFFFFF', .6), edge: mix(p.light, p.soft, .8), shade: mix(p.light, p.soft, .5), mortar: p.light, on: false}
  : tone === 'vivid' ? {wall: p.vivid, fg: '#FFFFFF', wood: p.ink, lace: p.soft, stone: p.light, edge: p.soft, shade: mix(p.vivid, p.deep, .5), mortar: p.deep, on: true}
  : {wall: p.ink, fg: '#FFFFFF', wood: mix(p.deep, p.vivid, .6), lace: p.soft, stone: p.light, edge: p.soft, shade: mix(p.ink, '#000000', .3), mortar: mix(p.ink, '#000000', .3), on: true};
const blend = (A: Look, B: Look, a: number): Look => a <= 0 ? A : a >= 1 ? B : Object.fromEntries(Object.keys(A).map((q) => { const u = A[q as keyof Look], v = B[q as keyof Look]; return [q, typeof u === 'string' ? mix(u, v as string, a) : v]; })) as unknown as Look;
/** درجات الحمرة: ٠ كريمي ثم خوخي ثم وردي ثم توتي حتى ١ بنّي. */
const tint = (p: Pal, k: number) => { const S = [mix(p.light, '#FFFFFF', .3), p.soft, mix(p.soft, ROSE, .42), mix(p.soft, ROSE, .82), ROSE, mix(ROSE, p.ink, .45), mix(ROSE, p.ink, .75)], u = cl(k) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(u)); return mix(S[i], S[i + 1], u - i); };

/* ── الدرفتان ── خشب داكن: شمسية زجاج تحت العقد، وشبكة شناشيل، وحشوة أسفلها. تُرسم الدرفة مسطّحة من مفصلها ثم تُسقَط بمنظور. */
type Win = {b: Bow; ys: number; foot: number; x: number};
const OPEN = 99, FAR = 5200, M = 30, EDGE = 8, LIP = 12;
const cuts = new Map<string, {rim: number[][]; sun: number[][]}>();
const cut = ({b, ys}: Win) => { const key = [b.a, b.h, b.r, ys].join(), hit = cuts.get(key); if (hit) return hit; const top = (u: number, o: number) => ys - rise(b, b.a - u, o), hub = [b.a - EDGE, ys - 6];
  const rim = Array.from({length: 17}, (_, i) => { const u = b.a * (i / 16) ** 2; return [u, top(u, 0)]; }), sun = Array.from({length: 17}, (_, i) => { const q = i / 16 * Math.PI / 2; let lo = 0, hi = 900; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2, u = hub[0] - m * Math.cos(q); if (u > M && hub[1] - m * Math.sin(q) > top(u, -M)) lo = m; else hi = m; } return [hub[0] - lo * Math.cos(q), hub[1] - lo * Math.sin(q)]; });
  const r = {rim, sun}; cuts.set(key, r); return r; };
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const leaf = (g: Win, L: Look, phi: number, side: 1 | -1) => { const {b, ys} = g, foot = g.foot + LIP, c = Math.cos(phi * rad), z = Math.sin(phi * rad), thin = Math.abs(c), ye = (foot + ys) / 2 - 40, a = b.a, v0 = ys - 6, v1 = ys + 22, v2 = foot - 176, x1 = M, x2 = a - EDGE, w = x2 - x1, {rim, sun} = cut(g);
  const at = (u: number, v: number) => { const k = FAR / (FAR - u * z); return `${f1(g.x + side * (a - u * c) * k)} ${f1(ye + (v - ye) * k)}`; }, poly = (q: number[][]) => q.map(([u, v], i) => `${i ? 'L' : 'M'}${at(u, v)}`).join('') + 'Z', pane = (d: number, y1: number, y2: number) => poly([[x1 + d, y1], [x2 - d, y1], [x2 - d, y2], [x1 + d, y2]]);
  const wood = mix(L.wood, side > 0 ? '#000000' : L.lace, .12 * z), dark = mix(wood, '#000000', .3), glass = [TILE, mix(ROSE, L.lace, .45), mix(TILE, L.lace, .55), L.stone], hub = [x2, v0];
  let o = D(poly([[0, foot], ...rim, [a, foot]]), wood);
  // نصف شمس: أربع قطع زجاج مدبّبة الرأس بينها عظم خشب
  glass.forEach((h, i) => { o += D(poly([hub, ...sun.slice(i * 4, i * 4 + 5)]), mix(h, wood, .14)); }); const m = .45 - .25 * thin, near = (i: number, j: number) => [sun[i][0] + (sun[j][0] - sun[i][0]) * m, sun[i][1] + (sun[j][1] - sun[i][1]) * m]; o += D([4, 8, 12].map((i) => poly([hub, near(i, i - 1), sun[i], near(i, i + 1)])).join('') + poly([[x2 + 2, v0 + 2], [x2 - 20, v0 + 2], ...[0, 1, 2, 3, 4].map((i) => [x2 - 20 * Math.cos(i * Math.PI / 8), v0 - 20 * Math.sin(i * Math.PI / 8)]), [x2 + 2, v0 - 20]]), wood);
  // الشناشيل: معيّنات متساوية تُضبط أعدادها على اللوح، وحبر الخطّ لا يخرج عن إطاره
  const lw = 4.4 + 1.6 * thin, iu = lw / 2 / Math.max(.12, thin), nx = 5, l1 = x1 + iu, l2 = x2 - iu, sx = (l2 - l1) / nx, ny = Math.max(2, Math.round((v2 - v1) / (w / nx))), top = v1 + lw / 2, sy = (v2 - v1 - lw) / ny; let d = ''; for (let k = 1 - ny; k < nx; k++) { const i1 = Math.max(0, k), j1 = i1 - k, n = Math.min(nx - i1, ny - j1), i2 = i1 + n, j2 = j1 + n; d += `M${at(l1 + i1 * sx, top + j1 * sy)}L${at(l1 + i2 * sx, top + j2 * sy)}M${at(l2 - i1 * sx, top + j1 * sy)}L${at(l2 - i2 * sx, top + j2 * sy)}`; }
  return o + D(pane(0, v1, v2), dark) + line(d, mix(L.lace, wood, .18), f1(lw)) + D(pane(0, v2 + 22, foot - M), dark) + D(pane(20, v2 + 42, foot - M - 20), wood); };
const leaves = (g: Win, L: Look, phi: number, tone: Tone) => `<g data-l="${tone}">${leaf(g, L, phi, -1)}${leaf(g, L, phi, 1)}</g>`;

/* ── خطوط الصفحة ── top أعلى حبر العنوان، وroof أعلى مفتاح العقد وroom سقف ما تحت العنوان بين x1 وx2، وsay وسط المنطوق، وplate مركز لوحة العنوان، وbase أول الطابوق الظاهر أسفل الجدار. */
type Page = Win & {top: number; roof: number; room: (x1: number, x2: number) => number; say: number; sz: number; plate: number; base: number};
/** للمشروع تطبيق: يقصر شباك البوستر فيتّسع أسفله لصفّين (الكلام، ثم لوحة الرابط وبجنبها الشارتان)، ويعلو أسفل الستوري فتجلس الشارتان على لوح حجر تحت اللوحة. */
const shop = (s: Shot) => !!s.app && (s.kind === 'poster' || s.kind === 'story');
const page = (s: Shot): Page => { const g = s.H > 1500 ? {b: bow(412, 212, 172), x: 540, ys: 764, top: 150, sz: 56, ...(shop(s) ? {foot: 1180, say: 1329, plate: 1470, base: 1470} : {foot: 1246, say: 1401, plate: 1550, base: 1550})} : {b: bow(412, 182, 146, 9), x: 540, ys: 622, top: 54, sz: 50, base: 1400, ...(shop(s) ? {foot: 1008, say: 1133, plate: 1262} : {foot: 1090, say: 1234, plate: 1234})}; const roof = g.ys - peak(g.b, 87); return {...g, roof, room: (x1, x2) => x1 < 592 && x2 > 488 ? roof : g.ys - rise(g.b, Math.min(Math.abs(x1 - 540), Math.abs(x2 - 540)), 88)}; };
const LOGO = 208, SAFE = 60, WS = .12;
/** الكوفي يركّب السنّ واللام فوق الحاء وأخواتها، فتُقرأ «ريحة» رتعة و«بخور» بغور. تطويلة بينهما ترجع كل حرف إلى شكله. */
const kufi = (t: string) => t.replace(/([بتثنيپئل][\u064B-\u0652]*)(?=[جحخچ])/g, '$1ـ');
/** حبر الكلمة بحجم ١٠٠: عرضها وأعلاها وأدناها. الكوفي ينزل ذيله ويطلع رأسه أكثر من غيره، فالمسافة بين سطريه تُقاس ولا تُخمَّن. */
let pen: CanvasRenderingContext2D | null = null; const inks = new Map<string, {w: number; a: number; d: number}>();
const ink = (s: string) => { let r = inks.get(s); if (!r) { pen ||= document.createElement('canvas').getContext('2d')!; pen.font = '700 100px Kufam'; const m = pen.measureText(s); inks.set(s, r = {w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent}); } return r; };
/** كلمات السطر وبينها فراغ أوسع من فراغ الخطّ بمقدار WS، لأن فراغ الكوفي ضيّق تلتصق به الكلمات. */
const words = (row: string) => { let x = 0; return row.split(' ').map((w) => { const m = ink(w), o = {x, z: x + m.w, a: m.a, d: m.d}; x = o.z + ink(' ').w + 100 * WS; return o; }); };
const long = (row: string) => words(row).pop()!.z, high = (row: string) => Math.max(...words(row).map((q) => q.a)) / 100, low = (row: string) => Math.max(...words(row).map((q) => q.d)) / 100;
/** أقلّ مسافة لا يلمس فيها ذيل كلمة رأس كلمة تحتها. */
const lead = (a: string, b: string) => Math.max(1.02, ...words(a).flatMap((p) => words(b).filter((q) => p.x < q.z - 4 && q.x < p.z - 4).map((q) => (p.d + q.a) / 100 + .05)));
/** كلمة تطلب ما بعدها فلا يقف عندها السطر. */
const HANG = /(^| )(من|عن|في|على|إلى|عند|يم|بين|قبل|بعد|بلا|لو|إذا|يا|ما|مو|لا|أو|كل|اللي|حتى)$/;
/** العنوان: يمين الصفحة وأسطره قصيرة، فيبقى يسارها للشعار. يختار الكسر الذي يعطي أكبر حرف بسطرين متقاربين بلا كلمة يتيمة ولا كلمة معلّقة، والوقفة أولى به. يكبر حتى يبقى بين كل كلمة في سطره الأخير وما تحتها هي GAP، فالقصير ينزل على كتف العقد. */
const title = (s: Shot, g: Page, c: string) => { const max = 1016 - 64 - LOGO - SAFE, t = kufi(s.title), ws = t.split(' '), given = t.split('\n'), sets: string[][] = given.length > 1 ? [given] : [[t]];
  if (given.length < 2) for (let i = 1; i < ws.length; i++) { sets.push([ws.slice(0, i).join(' '), ws.slice(i).join(' ')]); if (ws.length > 4) for (let j = i + 1; j < ws.length; j++) sets.push([ws.slice(0, i).join(' '), ws.slice(i, j).join(' '), ws.slice(j).join(' ')]); }
  let best = {z: 0, rows: sets[0], v: -1, gaps: [0], spare: 0}; for (const L of sets) { const n = L.length, W1 = L.map(long), wide = Math.max(...W1), gaps = L.map((r, i) => i ? lead(L[i - 1], r) : 0), em = high(L[0]) + gaps.reduce((a, b) => a + b), end = words(L[n - 1]);
    const left = (z: number) => Math.min(...end.map((q) => { const a = 1016 - q.z * z / 100, b = 1016 - q.x * z / 100; return g.room(s.en ? W - b : a, s.en ? W - a : b) - GAP - q.d * z / 100; })) - g.top - em * z;
    let z = Math.min(n > 1 ? 148 : 172, max / wide * 100); if (left(z) < 0) { let lo = 40; for (let k = 0; k < 18; k++) { const m = (lo + z) / 2; if (left(m) < 0) z = m; else lo = m; } z = lo; }
    const v = z * (n === 1 ? .9 : n > 2 ? .93 : 1) * (n > 1 && /[،:.؟!]$/.test(L[0]) ? 1.12 : 1) * (n > 1 ? lerp(.7, 1, cl(Math.min(...W1) / wide / .66)) : 1) * (L.slice(0, -1).some((r) => HANG.test(r)) ? .88 : 1); if (v > best.v) best = {z, rows: L, v, gaps, spare: Math.max(0, left(z))}; }
  const {z, gaps, rows, spare} = best; let y = g.top + spare / 2 + high(rows[0]) * z;
  return rows.map((r, i) => { y += gaps[i] * z; const q = s.kind === 'film' && s.i ? e(s.t, .34 + i * .08, .42) : 1; return q <= 0 ? '' : `<g opacity="${q.toFixed(3)}">${(s.en ? TL : TR)(s.en ? 64 : 1016, f1(y + (1 - q) * 46), r, f1(z), c, 700, `word-spacing="${f1(z * WS)}"`)}</g>`; }).join(''); };
/** سطور بخطّ واضح حول وسط y: سطر واحد ما دام يُقرأ، وإلا سطران متوازنان. */
const clear = (t: string, max: number, z: number, z2 = z - 4) => withFont(CLEAR, () => { const L = t.split('\n'); if (L.length > 1) return {rows: L, z: Math.min(z2, ...L.map((r) => max / width(r, 100) * 100))}; const one = max / width(t, 100) * 100; return one >= z - 6 ? {rows: L, z: Math.min(z, one)} : fit(t, max, z2, 2); });

/* ── الجدار والشباك ── */
/** لوحة عنوان الدار: مينا فيروزي وحرف أبيض، والعنوان هو الرابط. */
const PZ = 42, plateW = (url: string) => width(url, PZ, 500) + 92, enamel = (w: number, h: number, r = 12) => R(-w / 2, -h / 2, w, h, r, TILE) + R(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, r / 2, 'none', 'stroke="#FFFFFF" stroke-width="2.5" opacity=".75"');
const plate = (x: number, y: number, url: string, k = 1) => url ? G(x, y, enamel(plateW(url), 76) + T(0, 14, url, PZ, '#FFFFFF', 'middle', 500), k) : '';
/** أسفل الجدار: طابوق ظاهر بدرجات الأقلام نفسها، مخفّفة بلون الجدار حتى لا تنافس الشباك. */
const base = (y: number, H: number, L: Look, p: Pal) => { const w = 120, h = 58; let o = R(0, y, W, H - y, 0, L.mortar); for (let r = 0; r * h < H - y; r++) for (let k = -1; k < 10; k++) { const x = k * w + (r % 2 ? w / 2 : 0); if (x < W && x + w > 0) o += R(x + 5, y + 18 + r * h, w - 10, h - 10, 8, mix(tint(p, lerp(.74, .14, cl((x + w / 2) / W))), L.wall, .42)); } return o + R(0, y, W, 10, 0, L.edge); };
/** زهرة الشعار على مفتاح العقد. */
const bud = (x: number, y: number, k: number) => G(x, y, D('M0 17C-11 6 -10 -8 0 -20C10 -8 11 6 0 17ZM-4 19C-18 18 -26 9 -26 -5C-14 -4 -7 4 -4 19ZM4 19C18 18 26 9 26 -5C14 -4 7 4 4 19Z', '#FFFFFF'), k);
const DEEP = 16, SHELF = 26, LEDGE = 44;
const shelf = (g: Win, c: string, op = 1) => D(`M${g.x - g.b.a + DEEP} ${g.foot - SHELF}H${g.x + g.b.a - DEEP}L${g.x + g.b.a + LEDGE} ${g.foot + 14}H${g.x - g.b.a - LEDGE}Z`, c, op < 1 ? `opacity="${op.toFixed(2)}"` : '');
const sill = (g: Win, L: Look) => { const x = g.x - g.b.a - LEDGE, w = 2 * (g.b.a + LEDGE), y = g.foot; return R(x + 26, y + 36, w - 52, 8, 0, mix(L.shade, L.edge, .3)) + shelf(g, L.stone) + R(x, y + 14, w, 24, 0, L.edge); };
const shades = (Q: Ring, p: Pal, a = 0, b = 1, sw = 5, out: (j: number) => number = () => 0, wide = 1e9) => Array.from({length: Q.n}, (_, j) => { const c = tint(p, lerp(a, b, j / (Q.n - 1))), {body, cut, cup, far} = Q.tip(j, out(j)); if (far > wide) return ''; const f = mix(c, p.light, .36); return D(cup, mix(p.pop, p.vivid, .3)) + D(body, c, `stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"`) + D(cut, f, `stroke="${f}" stroke-width="${sw * .5}" stroke-linejoin="round"`); }).join('');
/** الجدار وعقده وشباكه الفارغ. pop يعطي طلوع كل قلم من كمّه. */
const house = (s: Shot, g: Page, L: Look, inside: string, pop: (j: number, n: number) => number) => { const Q = ring(g.b, g.x, g.ys, 37, 80, 48, 10, 20, 6, 17);
  return (g.base < s.H ? base(g.base, s.H + 200, L, s.p) : '') + shades(Q, s.p, .06, 1, 5, (j) => pop(j, Q.n)) + D(Q.key, TILE) + bud(g.x, Q.mid + 3, 1) + D(gate(g.b, g.x, g.ys, g.foot, 20), L.wood) + D(gate(g.b, g.x, g.ys, g.foot), mix(s.bg, L.wood, .2)) + D(gate(g.b, g.x, g.ys, g.foot, -DEEP), s.bg) + sill(g, L) + clip(`<path d="${gate(g.b, g.x, g.ys, g.foot + LIP, -DEEP)}"/>`, inside); };
/** رسمة المشهد على الدجّة: خطّ الأرض بعرض المشهد يُشال لأن الدجّة هي الأرض، وظلّ القدم المصمت يصير ظلاً خفيفاً على حجر فاتح، وكل صورة منتج واقفة يصير تحتها ظلّ تلامس فلا تطفو. */
const stage = (s: Shot, c: string) => { const low = s.span[1];
  return s.art.replace(/<rect x="(\d+)" y="([\d.]+)" width="(\d+)" height="(\d+)"[^>]*\/>/g, (m, x, y, w, h) => +x <= 80 && +w >= 900 && +h <= 24 && +y > low - 40 ? '' : m)
    .replace(/<ellipse cx="[\d.-]+" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#\w+"(?=\/>)/g, (m, y, rx, ry) => +y > low - 30 && +ry <= 16 && +rx > 4 * +ry ? m + ' opacity=".3"' : m)
    .replace(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) rotate\(-?0\.00\)"([^>]*)><image href="[^"]*" x="[^"]*" y="-([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, x, y, op, up, w, h) => up === h && Math.abs(+y - low) < 24 ? `<g${op}><ellipse cx="${x}" cy="${f1(+y - 5)}" rx="${f1(+w * .46)}" ry="13" fill="${c}" opacity=".24"/></g>${m}` : m); };

/* ── الشرح ── رقم كل خطوة لوحة دار من مينا فوق طاقتها، وعقودها تتقاسم درجات الحمرة من أول خطوة إلى آخرها. */
/** حدود حبر رسمة صغيرة من وسومها، فتُكبَّر إلى مقاس طاقتها وتقف قاعدتها على الدجّة مهما كان شكلها. */
const bounds = (svg: string) => { let m = [1, 0, 0, 1, 0, 0], l = 1e9, t = 1e9, r = -1e9, b = -1e9; const stack: number[][] = [], num = (s: string) => (s.match(/-?\d*\.?\d+/g) || []).map(Number), by = (A: number[], B: number[]) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]], put = (x: number, y: number) => { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); };
  for (const [, end, tag, at] of svg.matchAll(/<(\/?)(g|rect|image|circle|ellipse|path)\b([^>]*)>/g)) { if (end) { m = stack.pop() || m; continue; } const v = (k: string) => +(new RegExp(`\\s${k}="(-?[\\d.]+)`).exec(at)?.[1] ?? 0);
    if (tag === 'g') { stack.push(m); for (const [, k, z] of (/transform="([^"]*)"/.exec(at)?.[1] || '').matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)) { const [p, q] = num(z), w = p * rad; m = by(m, k === 'translate' ? [1, 0, 0, 1, p, q || 0] : k === 'scale' ? [p, 0, 0, q ?? p, 0, 0] : [Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w), 0, 0]); } continue; }
    if (tag === 'rect' || tag === 'image') { const x = v('x'), y = v('y'), w = v('width'), h = v('height'); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x + i * w, y + j * h); continue; }
    if (tag !== 'path') { const x = v('cx'), y = v('cy'), rx = v('rx') || v('r'), ry = v('ry') || v('r'); for (let i = 0; i < 8; i++) put(x + rx * Math.cos(i * Math.PI / 4), y + ry * Math.sin(i * Math.PI / 4)); continue; }
    let x = 0, y = 0, x0 = 0, y0 = 0; for (const [, c, z] of (/\sd="([^"]*)"/.exec(at)?.[1] || '').matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) { const n = num(z), u = c.toUpperCase(), k = {M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7}[u] || 0, R0 = c !== u; if (!k) { x = x0; y = y0; continue; } for (let i = 0; i + k <= n.length; i += k) { const ox = R0 ? x : 0, oy = R0 ? y : 0, px = x, py = y; if (u === 'H') x = ox + n[i]; else if (u === 'V') y = oy + n[i]; else { x = ox + n[i + k - 2]; y = oy + n[i + k - 1]; } if (u === 'M' && !i) { x0 = x; y0 = y; } if (u === 'C') put((px + 3 * (ox + n[i]) + 3 * (ox + n[i + 2]) + x) / 8, (py + 3 * (oy + n[i + 1]) + 3 * (oy + n[i + 3]) + y) / 8); if (u === 'Q') put((px + 2 * (ox + n[i]) + x) / 4, (py + 2 * (oy + n[i + 1]) + y) / 4); put(x, y); } } }
  return r > l ? {l, t, r, b} : {l: -80, t: -80, r: 80, b: 80}; };
type Step = NonNullable<Shot['steps']>[number];
/** المنتج واقفاً: مركزه x وقاعدته على y، بأكبر مقاس يدخل عرض w وارتفاع h ولا يتجاوز most. */
const stand = (q: Step, x: number, y: number, w: number, h: number, most: number, c: string, p?: Pal) => { const o = bounds(q.pic(0, 0, 1)), k = Math.min(most, w / (o.r - o.l), h / (o.b - o.t)), gone = h - (o.b - o.t) * k, n = p && gone > h * .4 ? Math.min(3, Math.round(gone * .4 / 30)) : 0;
  return `<ellipse cx="${f1(x)}" cy="${f1(y - 2)}" rx="${f1((n ? w / 2 : (o.r - o.l) * k / 2) + 6)}" ry="8" fill="${c}" opacity=".22"/>` + Array.from({length: n}, (_, r) => [0, 1, 2, 3].map((i) => { const bw = w / 3, l = Math.max(-w / 2, -w / 2 + (i - (r % 2) / 2) * bw), e2 = Math.min(w / 2, -w / 2 + (i + 1 - (r % 2) / 2) * bw); return e2 - l < 4 ? '' : R(f1(x + l + 1.5), f1(y - (r + 1) * 30 + 1.5), f1(e2 - l - 3), 27, 4, tint(p!, .14 + .075 * ((i + r) % 3))); }).join('')).join('') + q.pic(x - (o.l + o.r) / 2 * k, y - n * 30 - o.b * k, k); };
const number = (x: number, y: number, n: string, z: number) => G(f1(x), f1(y), enamel(z, z, 10) + withFont(CLEAR, () => T(0, f1(z * .225), n, f1(z * .66), '#FFFFFF')));
const bench = (x: number, y: number, a: number, L: Look) => D(`M${f1(x - a - 4)} ${f1(y - 14)}H${f1(x + a + 4)}L${f1(x + a + 20)} ${f1(y + 8)}H${f1(x - a - 20)}Z`, L.stone) + R(f1(x - a - 20), f1(y + 8), f1(2 * a + 40), 17, 0, L.edge);
const niche = (b: Bow, x: number, ys: number, foot: number, L: Look, s: Shot, from: number, to: number, wide: number, key = false) => { const Q = ring(b, x, ys, 19, 44, 26, 6, 10, 3, 9); return shades(Q, s.p, from, to, 3, undefined, wide) + (key ? D(Q.key, TILE) + bud(x, Q.mid + 2, .54) : '') + D(gate(b, x, ys, foot, 11), L.wood) + D(gate(b, x, ys, foot), mix(s.p.light, s.p.soft, .6)); };
/** رواق: كل خطوة طاقة في الجدار ومنتجها واقف فيها، واسمها وسطرها تحتها. */
const arcade = (s: Shot, L: Look, y0: number, y1: number) => { const st = s.steps!, n = st.length, pw = 976 / n, a = Math.min(pw / 2 - 28, 165), b = bow(a, a * .56, a * .44), pz = 74, hz = Math.min(...st.map((q) => fit(q.h, pw - 16, 60, 1).z)), S = st.map((q) => fit(q.s, pw - 14, 44, 2)), sz = Math.min(...S.map((q) => q.z)), most = Math.max(...S.map((q) => q.rows.length));
  const foot = y1 - 25 - 36 - hz * 1.37 - sz * (.95 + (most - 1) * 1.16 + .3), ys = y0 + pz / 2 + 28 + b.h, tall = foot - ys + b.h;
  return st.map((q, i) => { const m = 540 + ((n - 1) / 2 - i) * pw, x = s.en ? W - m : m, yh = foot + 25 + 36 + hz * .95, t = (y: number, r: string, z: number, w = 700) => T(f1(x), f1(y), r, z, L.fg, 'middle', w);
    return niche(b, x, ys, foot, L, s, lerp(.08, 1, i / n), lerp(.08, 1, (i + .85) / n), pw / 2 - 5) + bench(x, foot, a, L) + stand(q, x, foot, 2 * a * .86, tall * .8, 2.3, L.wood, s.p) + number(x, y0 + pz / 2, q.n, pz) + t(yh, q.h, hz) + S[i].rows.map((r, j) => t(yh + hz * .42 + sz * (.95 + j * 1.16), r, sz, 500)).join(''); }).join(''); };
/** خزانة: شباك طويل واحد برفوف، كل رفّ منتج وكلامه بجنبه. للخطوات الكثيرة أو الجمل الطويلة. */
const cabinet = (s: Shot, L: Look, y0: number, y1: number) => { const st = s.steps!, n = st.length, a = 128, b = bow(a, 74, 58), x0 = 1024 - 40 - a, X = (x: number) => s.en ? W - x : x, x = X(x0), ys = y0 + 46 + b.h, foot = y1 - 34, h = (foot - ys + b.h * .62) / n, pz = 70, tx = x0 - a - 14 - pz / 2 - 26, wide = tx - 64;
  // الاسم وسطره كتلة، وبين كل كتلة وأختها فراغ أوسع مما بين سطورها: يصغر الحرف حتى يتحقّق ذلك
  const big = n < 4 ? 1.18 : 1, top = Math.min(...st.map((q) => fit(q.h, wide, 54 * big, 1).z)); let H1 = top, S = st.map((q) => fit(q.s, wide, 34, 2)); for (let k = 1; k > .74; k -= .04) { H1 = Math.min(top, 54 * big * k); S = st.map((q) => fit(q.s, wide, Math.max(34, 44 * big * k), 2)); if (S.every((f) => H1 * 1.2 + f.z * 1.16 * f.rows.length <= h - 30)) break; } let sz = Math.min(...S.map((q) => q.z));
  // خطوات كثيرة قصيرة: الاسم وسطره على صفّ واحد بعمودين، فيكبر الاثنان بدل أن يتزاحما فوق بعض
  const col = Math.max(...st.map((q) => width(q.h, 58))) + 32, side = sz < 42 && col + Math.max(...st.map((q) => width(q.s, 46))) <= wide; if (side) { H1 = 58; sz = 46; }
  return niche(b, x, ys, foot, L, s, .08, 1, a + 34, true) + st.map((q, i) => { const y = foot - (n - 1 - i) * h, mid = y - h / 2, rows = S[i].rows, H = H1 * 1.2 + sz * 1.16 * rows.length, y1 = mid - H / 2 + H1 * .92, t = (y: number, r: string, z: number, w = 700) => (s.en ? TL : TR)(X(tx), f1(y), r, f1(z), L.fg, w);
    return (i < n - 1 ? R(f1(x - a), f1(y - 4), 2 * a, 16, 0, L.wood) + R(f1(x - a), f1(y - 4), 2 * a, 6, 0, L.edge) : bench(x, foot, a, L)) + stand(q, x, y - (i < n - 1 ? 4 : 0), 2 * a * .74, h * .8, 1.7, L.wood) + number(X(x0 - a - 6), mid, q.n, pz) + (side ? t(mid + 19, q.h, H1) + (s.en ? TL : TR)(X(tx - col), f1(mid + 19), q.s, sz, L.fg, 500) : t(y1, q.h, H1) + rows.map((r, j) => t(y1 + H1 * .3 + sz * (.95 + j * 1.16), r, sz, 500)).join('')); }).join(''); };
/** سطر الخلاصة تحت الخطوات: لوح حجر من حجر الدجّات، اسمه من جهة القراءة وقيمته مقابله. */
const slab = (s: Shot, L: Look, y: number) => { const [a, v] = s.total!, near = s.en ? TL : TR, far = s.en ? TR : TL, X = (x: number) => s.en ? W - x : x, z = Math.min(46, 900 / width(v ? `${a}  ${v}` : a, 100) * 100); return R(44, y, 992, 70, 0, L.stone) + R(44, y + 70, 992, 10, 0, L.edge) + near(X(1016), y + 50, a, f1(z), s.p.ink) + (v ? far(X(64), y + 50, v, f1(z), s.p.deep) : ''); };
/* ── الشرح بعبوة حقيقية ── العبوة بطلة في شباكها والخطوات يمّها، أو لكل عبوة شباكها وكلامها تحتها. والتنبيه لوح حجر بزهرة الشعار قريب من الخطوات. */
type Pack = NonNullable<Shot['packs']>[number];
const SUN = '#F2B233';
/** أيقونة الخطوة إن سمّتها المواصفة، وإلا فراغ. */
const icon = (q: Step) => { try { const z = q.pic(0, 0, 1); return /<(path|rect|circle|ellipse|image)/.test(z) ? z : ''; } catch { return ''; } };
/** ليل الشباك يُطلب من المواصفة: bg غامق مع جدار فاتح. */
const night = (s: Shot) => s.tone === 'light' && lum(s.bg) < .2;
/** سطر واحد بقدر عرضه ما دام لا ينزل عن least، وإلا سطران بحرف z. */
const row1 = (t: string, max: number, z: number, w: number, least: number) => { const one = Math.min(z, max / width(t, 100, w) * 100); return one >= Math.min(z, least) ? {z: one, rows: [t]} : fit(t, max, z, 2, w); };
/** أقلّ مسافة بين خطّي سطرين قبل أن يتلامس حبرهما، مقيسة من الحبر نفسه عموداً عموداً. نقطتا الياء آخر الكلمة تنزلان كثيراً، وقد تقعان على ألف تحتهما كأنهما من حركاته. mid للموسّط، وغيره من يمينه. للصور وحدها. */
const touch = (a: string, za: number, b: string, zb: number, mid = false) => { const w = 1100, h = Math.ceil(za * 1.4), q = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); if (!q?.getImageData) return 0; q.canvas.width = w; q.canvas.height = h;
  const ink = (r: string, z: number, k: number, up: boolean) => { q.clearRect(0, 0, w, h); q.font = `${k} ${z}px ${CLEAR}`; q.direction = 'rtl'; q.textAlign = mid ? 'center' : 'right'; q.fillText(r, mid ? w / 2 : w - 20, up ? h : 0); const d = q.getImageData(0, 0, w, h).data;
    return Array.from({length: w}, (_, x) => { for (let y = 0; y < h; y++) { const v = up ? y : h - 1 - y; if (d[(v * w + x) * 4 + 3] > 90) return up ? h - v : v + 1; } return -1e3; }); };
  const low = ink(a, za, 700, false), high = ink(b, zb, 500, true); return Math.max(0, ...low.map((v, x) => v + Math.max(...high.slice(Math.max(0, x - 4), x + 5)))); };
/** كلام الخطوات بمقاس واحد: الاسم لا ينزل عن ٥٠ ولا سطره عن ٣٨ إلا في عمود لا يتّسع. H ارتفاع كتلة كل خطوة، وput ترسمها من أعلاها. */
const copy = (st: Step[], wide: number, z1: number, z2: number, mid = false) => { const A = st.map((q) => row1(q.h, wide, z1, 700, 50)), B = st.map((q) => row1(q.s, wide, z2, 500, 38)), hz = Math.min(...A.map((q) => q.z)), sz = Math.min(...B.map((q) => q.z)), need = Math.max(...st.map((_, i) => touch(A[i].rows[A[i].rows.length - 1], hz, B[i].rows[0], sz, mid))), air = Math.max(.17, (need - .92 * sz) / hz - .14), up = (i: number) => hz * (A[i].rows.length * 1.18 + air);
  return {H: st.map((_, i) => up(i) + sz * (B[i].rows.length * 1.18 + .05)), put: (i: number, top: number, t: (y: number, r: string, z: number, w?: number) => string) => A[i].rows.map((r, j) => t(f1(top + hz * (.88 + j * 1.18)), r, f1(hz))).join('') + B[i].rows.map((r, j) => t(f1(top + up(i) + sz * (.92 + j * 1.18)), r, f1(sz), 500)).join('')}; };
/** دجّة العبوة: وجهها أغمق درجة من حجر الجدار، فتبين عليها حافة العبوة البيضاء. وفي الليل أغمق لأن وراها غامق. */
const plinth = (s: Shot, x: number, y: number, a: number, L: Look) => bench(x, y, a, {...L, stone: mix(L.stone, L.edge, night(s) ? .45 : .2)});
/** عبوة تقف على أضيق من عرضها، كالأنبوب على غطائه: نصيب قاعدتها من عرض صورتها، مقيساً منها. وغيرها يقف على عرضه كله. */
const STAND: Record<string, number> = {'medee-hydra': .64};
/** ظلّ تلامس بعرض القاعدة ثم العبوة نفسها. */
const rest = (q: Pack, x: number, foot: number, h: number, L: Look) => `<ellipse cx="${f1(x)}" cy="${f1(foot - 4)}" rx="${f1(q.ratio * h * .485 * (STAND[q.key] || 1))}" ry="12" fill="${L.wood}" opacity=".34"/>` + q.draw(x, foot, h);
/** شباك العبوة: أقلام عقده أكبر من أقلام الرواق، وداخله فاتح سادة كالرواق، وفي الليل غامق بنجوم على جانبيها. far أبعد ما تصله الأقلام عن وسطه. والعبوة القصيرة ترتفع دجّتها على صفّ بلاط فيه زهرة الشعار. */
const vitrine = (s: Shot, L: Look, x: number, floor: number, a: number, h: number, list: Pack[], far: number) => { const all = 2 * a + 28, many = Math.round(all / 112), tz = (all + 10) / many - 10, foot = h < 500 ? floor - tz - 10 : floor, b = bow(a, a * (a > 170 ? .62 : .5), a * .44), gap = 26, wide = list.reduce((m, q) => m + q.ratio * h, gap * (list.length - 1)), ys = foot - h + Math.min(rise(b, wide / 2) - 40, b.h - 62), Q = ring(b, x, ys, 24, 62, 36, 8, 15, 4, 12), dark = night(s), sg = s.en ? 1 : -1;
  const stars = dark ? [[-1.02, .2, 5], [.98, .13, 6], [-.95, .46, 4], [1.03, .38, 4], [.96, .66, 5], [-1.03, .74, 4]].map(([u, v, r]) => `<circle cx="${f1(x + u * (a + wide / 2) / 2)}" cy="${f1(foot - h + v * h)}" r="${r}" fill="${s.p.light}" opacity=".9"/>`).join('') : '';
  const tiles = foot < floor ? Array.from({length: many}, (_, i) => G(f1(x - all / 2 + tz / 2 + i * (tz + 10)), f1(floor + 25 - tz / 2), R(f1(-tz / 2), f1(-tz / 2), f1(tz), f1(tz), 8, L.edge) + bud(0, 3, f1(tz / 70)))).join('') : '';
  let u = x - sg * wide / 2; const put = list.map((q) => { const w = q.ratio * h, at = u + sg * w / 2; u += sg * (w + gap); return rest(q, at, foot, h, L); }).join('');
  return shades(Q, s.p, .06, .94, 4, undefined, far) + D(Q.key, TILE) + bud(x, Q.mid + 2, .8) + D(gate(b, x, ys, foot, 14), L.wood) + clip(`<path d="${gate(b, x, ys, foot)}"/>`, R(f1(x - a), f1(ys - b.h - 9), 2 * a, f1(foot - ys + b.h + 9), 0, dark ? s.bg : mix(s.p.light, s.p.soft, .6)) + stars) + plinth(s, x, foot, a + 14, L) + tiles + put; };
/** قمر عليه رقم خطوة الليل، وشمس عليها رقم خطوة الصبح. قطر القمر ٨٠ ومركزهما صفر. */
const moon = (p: Pal) => `<circle r="40" fill="${p.light}"/>` + [[-22, -18, 7], [24, 12, 6], [16, -26, 4]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${mix(p.light, p.soft, .6)}"/>`).join('');
const dawn = Array.from({length: 12}, (_, j) => G(0, 0, R(-4.5, -46, 9, 11, 4.5, SUN), 1, j * 30)).join('') + `<circle r="30" fill="${SUN}"/>`;
/** لوحة رقم الخطوة أو بلاطة أيقونتها: ضلعها z ووسطها cx، وعند tx يبدأ كلامها. all ارتفاع العمود. */
const badge = (s: Shot, all: number, tight = false) => { const st = s.steps!, pics = st.some((q) => icon(q)), dark = night(s), z = pics ? Math.min(140, all / st.length - 24) : tight ? 62 : dark ? 72 : 76, cx = (dark ? 1010 : 1016) - z / 2; return {z, cx, tx: cx - z / 2 - (pics ? 40 : tight ? 24 : dark ? 46 : 30)}; };
/** الخطوات عموداً يمّ الشباك بين top وend، ونصّها لا يتجاوز x1. وفي الليل لوح مينا واحد يمشي من ليل bg إلى الفجر: مينا يفتح، ثم حمرة أول الضوء، ثم ذهب الصبح. أرقامه أقمار وآخرها شمس. */
const lane = (s: Shot, L: Look, x1: number, top: number, end: number) => { const st = s.steps!, n = st.length, X = (x: number) => s.en ? W - x : x, t = s.en ? TL : TR, dark = night(s), y0 = top + (dark ? 10 : 0), all = end - top - (dark ? 20 : 0), {z: pz, cx, tx} = badge(s, all, 1016 - x1 < 470), wide = tx - x1 - (dark ? 10 : 0), art = st.map(icon);
  // أكبر حرف يترك فراغاً بين الخطوات. تتساوى الصفوف ما أمكن، وإلا أخذت الخطوة الطويلة حصّتها من غيرها
  let c = copy(st, wide, 38, 34), rows: number[] = st.map(() => all / n); for (const [z1, z2, gap] of [[60, 44, 32], [56, 42, 28], [54, 40, 24], [50, 40, 20], [50, 38, 8], [46, 38, 8], [42, 36, 6]]) { const q = copy(st, wide, z1, z2), sum = q.H.reduce((a, b) => a + b, 0); if (q.H.every((v, i) => v + (dark ? gap : 0) <= all / n && (!i || (v + q.H[i - 1]) / 2 + gap * .75 <= all / n))) { c = q; break; } if (sum + gap * n <= all) { c = q; rows = q.H.map((v) => v + (all - sum) / n); break; } }
  const at = rows.map((_, i) => y0 + rows.slice(0, i).reduce((a, b) => a + b, 0)), sky = (i: number) => i === n - 1 ? mix(s.p.pop, s.p.light, .5) : n > 2 && i === n - 2 ? mix(ROSE, s.p.light, .08) : mix(s.bg, TILE, n > 3 ? i / (n - 3) * .7 : 0), w = 1036 - x1 + 22, left = s.en ? 44 : x1 - 22;
  const pane = dark ? clip(R(left, top, w, end - top, 14, '#000'), at.map((y, i) => R(left, f1(i ? y : top), w, f1(rows[i] + 11), 0, sky(i))).join('')) + R(left + 8, top + 8, w - 16, end - top - 16, 8, 'none', 'stroke="#FFFFFF" stroke-width="2.5" opacity=".55"') : '';
  return pane + st.map((q, i) => { const m = at[i] + rows[i] / 2, x = X(cx), fg = !dark ? L.fg : lum(sky(i)) < .3 ? '#FFFFFF' : s.p.ink, tag = X(cx + pz / 2 - 6); let sign = number(x, m, q.n, pz);
    if (art[i]) { const o = bounds(art[i]), k = Math.min((pz - 40) / (o.r - o.l), (pz - 40) / (o.b - o.t)); sign = G(f1(x), f1(m), enamel(pz, pz, 16)) + q.pic(x - (o.l + o.r) / 2 * k, m - (o.t + o.b) / 2 * k, k) + `<circle cx="${f1(tag)}" cy="${f1(m - pz / 2 + 8)}" r="30" fill="${L.stone}" stroke="${TILE}" stroke-width="4"/>` + T(f1(tag), f1(m - pz / 2 + 23), q.n, 44, s.p.ink); }
    else if (dark) sign = G(f1(x), f1(m), i < n - 1 ? moon(s.p) : dawn, f1(pz * 1.25) / 100) + T(f1(x), f1(m + pz * .23), q.n, f1(pz * .66), s.p.ink);
    return sign + c.put(i, m - c.H[i] / 2 - 3, (y, r, z, b = 700) => t(X(tx), y, r, z, fg, b)); }).join(''); };
/** التنبيه: لوح حجر هادئ بعرض العمود، وزهرة الشعار على مينا بجنب كلامه. h ارتفاعه. */
const notice = (s: Shot, L: Look, x1: number, y: number) => { const X = (x: number) => s.en ? W - x : x, w = 1036 - x1, max = w - 96 - 30, one = Math.min(46, max / width(s.note!, 100) * 100), f = one >= 38 ? {rows: [s.note!], z: one} : fit(s.note!, max, 42, 2), h = f.rows.length > 1 ? 126 : 86, l = s.en ? 44 : x1;
  return {h, svg: `<g data-note="1">${R(l, y + 8, w, h, 12, L.edge)}${R(l, y, w, h, 12, L.stone)}${G(f1(X(1036 - 48)), y + h / 2, enamel(60, 60, 10) + bud(0, 3, .82))}${f.rows.map((r, i) => (s.en ? TL : TR)(X(1036 - 96), f1(y + h / 2 + f.z * (.34 + (i - (f.rows.length - 1) / 2) * 1.2)), r, f1(f.z), s.p.ink)).join('')}</g>`}; };
/** شباك لكل عبوة، والأولى يمين. خطوة واحدة لكل عبوة: رقمها على مفتاح العقد وكلامها تحت الدجّة. وأكثر من خطوة: تنزل خطواتها تحتها بأرقامها. */
const bays = (s: Shot, L: Look, y0: number, y1: number) => { const list = s.packs!, st = s.steps!, m = list.length, r = st.length / m, pw = 976 / m, a = Math.min(pw / 2 - 28, 180), b = bow(a, a * .5, a * .44), pz = r > 1 ? 60 : 74, half = pw / 2 - 14, wide = r > 1 ? pw - 28 - pz - 24 : pw - 14, head = r > 1 ? y0 + 48 : y0 + pz - 9, ys = head + b.h, roof = r > 1 ? head + 22 : y0 + pz + 20;
  // الكلام يتنازل قليلاً حتى تكبر العبوة، ولا ينزل الاسم عن ٥٠ ولا سطره عن ٣٨. والعبوات بارتفاع واحد إلا العريضة التي يضيق بها شباكها
  let c = copy(st, wide, 58, 42, r === 1), row = 0, foot = 0, H: number[] = [], air = 20; for (const [z1, z2, gap] of [[58, 42, 20], [54, 40, 20], [50, 38, 12]]) { c = copy(st, wide, z1, z2, r === 1); air = gap; row = Math.max(...c.H) + air; foot = y1 - 25 - 26 - row * r + air; H = list.map((q) => { let h = Math.min(620, foot - roof); while (h > 120 && (q.ratio * h > 2 * a - 36 || foot - h < ys - rise(b, q.ratio * h / 2) + 16)) h -= 2; return h; }); if (Math.max(...H) >= (r > 1 ? 380 : 410)) break; }
  if (Math.min(...H) > Math.max(...H) * .85) H.fill(Math.min(...H));
  return list.map((p, k) => { const mid = 540 + ((m - 1) / 2 - k) * pw, x = s.en ? W - mid : mid, X = (d: number) => f1(s.en ? x - d : x + d);
    return niche(b, x, ys, foot, L, s, lerp(.08, 1, k / m), lerp(.08, 1, (k + .85) / m), pw / 2 - 5, r > 1) + (night(s) ? D(gate(b, x, ys, foot), s.bg) : '') + plinth(s, x, foot, a, L) + rest(p, x, foot, H[k], L) + (r > 1 ? '' : number(x, y0 + pz / 2, st[k].n, pz))
      + Array.from({length: r}, (_, j) => { const i = k * r + j, top = foot + 25 + 26 + j * row; return (r > 1 ? number(X(half - pz / 2), top + (row - air) / 2, st[i].n, pz) : '') + c.put(i, top + (r > 1 ? (row - air - c.H[i]) / 2 : 0), (y, z, q, w = 700) => r > 1 ? (s.en ? TL : TR)(X(half - pz - 24), y, z, q, L.fg, w) : T(f1(x), y, z, q, L.fg, 'middle', w)); }).join(''); }).join(''); };
/** يختار الهيئة: عبوة بطلة (أو عبوات معاً) والخطوات يمّها، أو شباك لكل عبوة وتحته خطواتها. plain رواق الخطوات حين يأتي تنبيه بلا عبوة. */
const cared = (s: Shot, L: Look, y0: number, y1: number, plain: (y: number) => string) => { const list = s.packs || [], st = s.steps!, m = list.length, sum = list.reduce((k, q) => k + q.ratio, 0), dark = night(s);
  if (!m || m > 1 && st.length % m === 0) { const h = s.note ? notice(s, L, 44, 0).h : 0, y = h ? y1 - h - 28 : y1; return (m ? bays(s, L, y0, y) : plain(y)) + (h ? notice(s, L, 44, y1 - h - 8).svg : ''); }
  // العبوة ٦٠٠ وحدة، والعريضة بقدر ما يترك للكلام عموداً يُقرأ. والشباك يتّسع ما بقيت أسماء الخطوات سطراً كبيراً
  const foot = y1 - 25, broad = sum * 600 > 300, side = broad ? 34 : 65, gap = dark ? 52 : broad ? 42 : 38, room = badge(s, y1 - y0).tx - (dark ? 18 : 8) - Math.max(...st.map((q) => width(q.h, 60))), a = broad ? 214 : Math.max(sum * 300 + 37, Math.min(150, Math.max(122, (room - 44 - 2 * side - gap) / 2))), h = Math.min(600, (2 * a - 48 - 26 * (m - 1)) / sum), x0 = 44 + side + a, x1 = x0 + a + side + gap, x3 = dark ? x1 - 22 : x1, n = s.note ? notice(s, L, x3, 0).h : 0;
  return vitrine(s, L, s.en ? W - x0 : x0, foot, a, h, list, a + (broad ? 34 : 90)) + lane(s, L, x1, y0, n ? y1 - n - 28 : y1) + (n ? notice(s, L, x3, y1 - n - 8).svg : ''); };
/** جسم شرح جاهز يرسم عنوانه بنفسه: يبقى كما هو، وتحته أسفل الجدار وعليه الشعار والكلام واللوحة. */
const ready = (s: Shot, L: Look) => { const y = 1160, X = (x: number) => s.en ? W - x : x, t = s.say.replace(/\n/g, ' '), z = withFont(CLEAR, () => Math.min(42, 640 / width(t || '.', 100) * 100));
  return R(0, 0, W, s.H, 0, s.bg) + s.art + R(0, y, W, s.H - y, 0, L.wall) + R(0, y, W, 10, 0, L.edge) + mark(s, X(64 + LOGO / 2), y + 97, LOGO, 132, L.on) + (t ? withFont(CLEAR, () => (s.en ? TL : TR)(X(1016), y + 52, t, f1(z), L.fg)) : '') + plate(X(1016 - plateW(s.url) * .43), y + 132, s.url, .86); };

function compose(s: Shot) {
  const g = page(s), dusk = io(s.off, 0, .5), L = blend(looks(s.p, s.tone), looks(s.p, s.tone === 'light' ? 'vivid' : s.tone), dusk), X = (x: number) => s.en ? W - x : x, film = s.H > 1500, ly = (g.top + g.roof - GAP) / 2, off = s.off;
  const say = (y: number, max: number, mid: boolean, op = 1) => { if (!s.say) return ''; const {rows, z} = clear(s.say, max, g.sz), near = s.kind === 'film' || s.en ? 0 : Math.max(0, ...rows.slice(1).map((r, i) => touch(rows[i], z, r, z, mid))), lh = near > z * 1.14 ? near + z * .17 : z * 1.22, y1 = y - (rows.length - 1) * lh / 2 + z * .27;
    return withFont(CLEAR, () => `<g opacity="${op.toFixed(2)}">${rows.map((r, i) => { const w = i && s.kind !== 'film' ? 500 : 700, yy = f1(y1 + i * lh); return mid ? T(540, yy, r, f1(z), L.fg, 'middle', w) : (s.en ? TL : TR)(X(1016), yy, r, f1(z), L.fg, w); }).join('')}</g>`); };
  const pw = plateW(s.url) / 2, bh = 78, room = 952 - storesWide(bh) - 34, pk = Math.min(1, room / pw / 2), foot = shop(s) ? say(g.say, 952, false) + stores(s, X(64 + storesWide(bh) / 2), g.plate, bh) + plate(X(1016 - pw * pk), g.plate, s.url, pk) : say(g.say, 1016 - 64 - 2 * pw - GAP, false) + plate(X(64 + pw), g.plate, s.url), wall = R(0, 0, W, s.H, 0, L.wall);
  if (s.kind === 'explainer') { if (!s.steps?.length) return ready(s, L); const y0 = 384, y1 = s.total ? 1020 : 1134, st = s.steps, n = st.length, short = n <= 4 && withFont(CLEAR, () => st.every((q) => fit(q.h, 976 / n - 16, 60, 1).z >= 44 && fit(q.s, 976 / n - 14, 44, 2).z >= 40)), h: Page = {...g, roof: y0, room: () => y0};
    const plain = (y: number) => (short ? arcade : cabinet)(s, L, y0, y);
    return wall + withFont(CLEAR, () => (s.packs?.length || s.note ? cared(s, L, y0, y1, plain) : plain(y1)) + (s.total ? slab(s, L, 1060) : '')) + title(s, h, L.fg) + mark(s, X(64 + LOGO / 2), (g.top + y0 - GAP) / 2, LOGO, 150, L.on) + foot; }
  // للمشروع تطبيق: تعلو البطاقة ستين وحدة ليتّسع أسفلها لشارتي المتجرين
  const lift = s.app ? 210 : 150, up = off ? -lift * io(off, .05, .85) : 0;
  let art = off < .7 ? place({...s, art: stage(s, L.wood)}, g.x - g.b.a, g.ys - 150, 2 * g.b.a, g.foot + 2 - g.ys + 150, {max: .86, pad: 10}) : '';
  // صورة منتج حقيقية: وراها طاقة أفتح بشكل العقد نفسه تظهر مع ظهوره، فيقف في مكان عرضه لا في شباك فاضي
  const seen = art ? [...s.art.matchAll(/ rotate\(-?\d+\.\d\d\)"(?: opacity="([\d.]+)")?><image /g)].map((m) => +(m[1] ?? 1)) : [];
  if (seen.length) { const c = bow(248, 128, 104), top = g.ys - peak(g.b, -DEEP), y = top + (g.foot - top) * .13 + c.h; art = D(gate(c, 540, y, g.foot - 6), mix(s.bg, L.stone, s.tone === 'deep' ? .18 : .3), `opacity="${Math.max(...seen).toFixed(2)}"`) + art; }
  // الختام: يمسي الجدار الفاتح ويضوي الشباك كله دفعة واحدة، والدجّة تبقى
  if (off) art += D(gate(g.b, g.x, g.ys, g.foot + LIP, -DEEP), mix('#FFFFFF', s.p.pop, .16), `opacity="${e(off, .06, .4).toFixed(2)}"`) + shelf(g, L.stone, cl((off - .3) / .3));
  // الدرجة المختارة: يطلع قلم ويرجع حين يطلع الذي بعده. وفي الختام تمرّ الطلعة على العقد كله مرة واحدة
  const run = off >= 1 ? 1.15 - (s.d - s.t) : -1, pop = (j: number, n: number) => { if (s.kind !== 'film') return 0; if (off) return run < 0 ? 0 : 12 * Math.max(0, 1 - Math.abs(j - lerp(-3, n + 3, run)) / 3); const at = s.k * 1.06 * n - 1, i = Math.floor(at), f = at - i; return j === i ? 12 * e(f, 0, .3) : j === i - 1 ? 12 * (1 - e(f, 0, .3)) : 0; };
  let o = wall + `<g${up ? ` transform="translate(0 ${f1(up)})"` : ''}>${house(s, g, L, art, pop)}${leaves(g, L, OPEN, s.tone)}</g>`;
  if (off < .25) o += off ? `<g opacity="${(1 - off / .25).toFixed(2)}">${title(s, g, L.fg)}</g>` : title(s, g, L.fg);
  // التوقيع: الشعار ينزل من الجدار إلى مكان المنتج. ما كان منه على الجدار أبيض وما دخل الشباك المضيء نحاس
  const q = io(off, .08, .72), at = [lerp(X(64 + LOGO / 2), 540, q), lerp(ly, 934 - lift, q), lerp(LOGO, 640, q), lerp(150, 430, q)] as const;
  if (off) { o += mark(s, ...at, s.tone !== 'light' || dusk > .45) + clip(`<path d="${gate(g.b, g.x, g.ys + up, g.foot + up, -DEEP)}"/>`, mark(s, ...at, false, cl((off - .2) / .15))); } else o += mark(s, ...at, L.on);
  if (!film) return o + foot;
  const u = e(off, .5, .45); if (u && s.cta) o += `<g opacity="${u.toFixed(2)}">${T(540, f1(1412 - lift + 40 * (1 - u)), kufi(s.cta), 96, L.fg, 'middle', 700, `word-spacing="${f1(96 * WS)}"`)}</g>`;
  // الشارتان على لوح حجر سادة بعرض لوحة الرابط، فيبقى حولهما فراغهما المطلوب (ربع الارتفاع) بلا نقش، وتظهران معاً بلا حركة
  const v = s.app ? e(off, .6, .4) : 0, bw = Math.max(plateW(s.url) * 1.42, 634); if (v) o += `<g opacity="${v.toFixed(2)}">${R(f1(540 - bw / 2), 1434, f1(bw), 145, 12, L.edge)}${R(f1(540 - bw / 2), 1434, f1(bw), 134, 12, L.stone)}</g>` + stores(s, 540, 1501, 88, v);
  if (shop(s)) o += R(210, g.plate + 66, 660, 132, 12, L.edge) + R(210, g.plate + 66, 660, 122, 12, L.stone) + stores(s, 540, g.plate + 127, 84);
  return o + say(g.say, 820, true, .2 + .8 * s.sayIn) + plate(540, g.plate + up, s.url, lerp(1, 1.42, back(off, .3, .6)));
}
/** تنسدّ الدرفتان على المشهد السابق، ثم تنفتحان على التالي ويطلع جداره من الشباك بشكل العقد نفسه. ولوحة العنوان فوق الجميع لأنها ثابتة في كل المشاهد. */
const wipe = (prev: string, next: string, k: number, s: Shot) => { const g = page(s), bare = (z: string) => z.replace(/<g data-l="(\w+)">.*?<\/g>/s, ''), was = (/<g data-l="(\w+)">/.exec(prev)?.[1] || s.tone) as Tone, a = cl((k - .36) / .1), o = 780 * e(k, .38, .46);
  const phi = k < .38 ? OPEN * (1 - (k / .38) ** 1.8) : k < .5 ? 0 : OPEN * back(k, .5, .5), L = blend(looks(s.p, was), looks(s.p, s.tone), a), d = gate(g.b, g.x, g.ys, g.foot + 1.5 * o, o);
  return (k < .38 ? bare(prev) : k > .84 ? bare(next) : bare(prev) + D(gate(g.b, g.x, g.ys, g.foot + 1.5 * o + 14, o + 14), s.p.soft) + clip(`<path d="${d}"/>`, bare(next))) + leaves(g, L, phi, s.tone) + plate(540, g.plate, s.url); };
export default {font: 'Kufam', artFont: CLEAR, more: [CLEAR], compose, wipe, wipeDur: .72, ground: (p: Pal, tone: Tone) => tone === 'light' ? {bg: mix(p.light, p.soft, .5), ink: p.ink, hi: p.vivid} : tone === 'vivid' ? {bg: mix(p.vivid, p.soft, .5), ink: p.ink, hi: p.ink} : {bg: p.deep, ink: '#FFFFFF', hi: p.pop}} as Skin;
