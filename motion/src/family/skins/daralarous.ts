/* هيئة دار العروس: كل مشهد بطاقة دعوة مقصوصة الحافة كالدانتيل، في رأسها تاج العروس وحولها خيط
   ذهبي، يلفّها شريط ساتان ويقفلها ختم شمع عليه الشعار. الطرحة هي الحركة: ترتاح على زاوية البطاقة،
   وتمرّ بين المشاهد فتكشف التالي. وفي الختام تدخل البطاقة مغلّفها ويكبر الختم نفسه على رأس لسانه.
   لا فستان في الإطار: الدار لا تبيعه (توجيه المالك ٢٠٢٦-١٢-٢٢). */
import {type Skin, type Shot, W, R, T, TL, TR, G, place, rows, mark, enter, noise, clip, mix, uid, withFont, stores, badge} from '../skin';
import {C, D, P, cl, e, b, io, lerp, sin, fit, lead, width, type Pal} from '../kit';
const IVORY = '#FBF3E7', FOIL = '#C4913F', WH = '#FFFFFF', E = 34, IN = 62, AIR = 40, RIM = 83;
/** ألوان الإطار لكل نغمة: ما وراء البطاقة، وخيطها، وشمع الختم، والتول. الشريط وردي وكلامه حبر دائماً. */
type Look = {out: string; line: string; wax: string; tulle: string};
const look = ({tone, p}: Shot): Look => tone === 'light' ? {out: mix(p.soft, p.vivid, .45), line: FOIL, wax: mix(p.deep, p.vivid, .25), tulle: p.soft} : tone === 'deep' ? {out: p.soft, line: p.pop, wax: p.vivid, tulle: WH} : {out: mix(p.soft, IVORY, .5), line: p.pop, wax: p.deep, tulle: WH};
const f1 = (v: number) => v.toFixed(1);
const hole = (x: number, y: number, r: number) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0z`;
/** حبر السطر عند حجم ١: كم يعلو وكم ينزل. في الرقعة تصعد الكلمة الطويلة وتعلو الشدّة فوق الطاء، فيُقاس السطر نفسه ولا يُخمَّن. */
const inks = new Map<string, [number, number]>(); let pen: CanvasRenderingContext2D | null = null;
const inkOf = (t: string, f = 'Ruqaa') => { let v = inks.get(f + t); if (!v) { pen ||= document.createElement('canvas').getContext('2d')!; pen.font = `700 100px ${f}`; const m = pen.measureText(t); inks.set(f + t, v = [m.actualBoundingBoxAscent / 100, m.actualBoundingBoxDescent / 100]); } return v; };

/* ── الورق ── */
/** ما حول البطاقة وثقوب دانتيلها، مساراً واحداً يُحسب مرة لكل ارتفاع. */
const laces = new Map<number, string>();
const lace = (H: number) => { let d = laces.get(H); if (d) return d;
  const nx = 17, px = (W - 2 * E) / nx, ny = Math.round((H - 2 * E) / px), py = (H - 2 * E) / ny, r = (p: number) => f1(p / 2);
  // كل ضلع: بدايته واتجاهه وعموده الخارج وعدد أقواسه
  const S: [number, number, number, number, number, number, number, number][] = [[E, E, 1, 0, 0, -1, nx, px], [W - E, E, 0, 1, 1, 0, ny, py], [W - E, H - E, -1, 0, 0, 1, nx, px], [E, H - E, 0, -1, -1, 0, ny, py]];
  const cusp = (i: number, k: number) => { const [x, y, dx, dy, , , , p] = S[i % 4]; return `${f1(x + dx * (k + .5) * p)} ${f1(y + dy * (k + .5) * p)}`; };
  d = `M0 0H${W}V${H}H0zM${cusp(0, 0)}`; S.forEach(([, , , , , , n, p], i) => { for (let k = 1; k < n; k++) d += `A${r(p)} ${r(p)} 0 0 1 ${cusp(i, k)}`; d += `A${r(px)} ${r(py)} 0 1 1 ${cusp(i + 1, 0)}`; }); d += 'z';
  S.forEach(([x, y, dx, dy, ox, oy, n, p], i) => { const [, , , , qx, qy] = S[(i + 3) % 4]; for (let k = 0; k < n; k++) { const cx = x + dx * k * p, cy = y + dy * k * p, m = k ? 1 : Math.SQRT1_2, ux = k ? ox : (ox + qx) * m, uy = k ? oy : (oy + qy) * m;
    d += hole(cx + ux * 4, cy + uy * 4, 9.5); const hx = cx + dx * p / 2 - ox * 11, hy = cy + dy * p / 2 - oy * 11; d += `M${f1(hx - ox * 9)} ${f1(hy - oy * 9)}q${f1(dx * 8 + ox * 9)} ${f1(dy * 8 + oy * 9)} ${f1(ox * 18)} ${f1(oy * 18)}q${f1(-dx * 8 - ox * 9)} ${f1(-dy * 8 - oy * 9)} ${f1(-ox * 18)} ${f1(-oy * 18)}z`; } });
  laces.set(H, d); return d; };
/** إطار الدعوة: مستطيل بزوايا مقعّرة، أعلاه top، وgap نصف فتحة في وسط ضلعه العلوي يجلس فيها التاج. */
const plate = (H: number, top: number, q: number, n: number, gap = 0) => (gap ? `M${540 + gap} ${top}` : `M${q + n} ${top}`) + `H${W - q - n}A${n} ${n} 0 0 0 ${W - q} ${top + n}V${H - q - n}A${n} ${n} 0 0 0 ${W - q - n} ${H - q}H${q + n}A${n} ${n} 0 0 0 ${q} ${H - q - n}V${top + n}A${n} ${n} 0 0 0 ${q + n} ${top}` + (gap ? `H${540 - gap}` : 'z');
/** تاج صغير فوق العنوان: من تاج العروس في الشعار، والمرساة أسفل وسطه. */
const tiara = (x: number, y: number, k: number, c: string, gem: string) => { const pk = (a: number, h: number, w: number) => G(+(a * 66).toFixed(1), +(-10 + 16 * a * a).toFixed(1), D(`M0 0C${w} ${-h * .3} ${w * .8} ${-h * .62} 0 ${-h}C${-w * .8} ${-h * .62} ${-w} ${-h * .3} 0 0z`, c) + C(0, -h - 6, 4.6, c), 1, a * 24);
  return G(x, y, D('M-76 8Q0 -20 76 8L73 18Q0 -8 -73 18z', c) + [-.96, -.64, -.32, 0, .32, .64, .96].map((a, i) => pk(a, [24, 36, 34, 58, 34, 36, 24][i], [7, 9, 8, 13, 8, 9, 7][i])).join('') + D('M0 -46L6 -34L0 -22L-6 -34z', gem) + [-.48, .48, -.16, .16].map((a) => C(+(a * 66).toFixed(1), +(-14 + 16 * a * a).toFixed(1), 4, c)).join(''), k); };
/** البطاقة فوق الرسمة: ما فاض عن الإطار الذهبي يُغطّى بلون الورق، ثم الدانتيل، ثم الخيطان والتاج في فتحتهما. */
const card = (s: Shot, L: Look, top: number, k: number) => D(`M0 0H${W}V${s.H}H0z` + plate(s.H, top + 11, IN + 11, 42), s.bg, 'fill-rule="evenodd"') + D(lace(s.H), L.out, 'fill-rule="evenodd"') + R(540 - 82 * k, 39, 164 * k, 22, 0, s.bg)
  + P(plate(s.H, top, IN, 42, 96 * k), L.line, 4) + P(plate(s.H, top + 11, IN + 11, 42, 96 * k), L.line, 1.8, 'stroke-opacity=".8"') + tiara(540, top + 2, k, L.line, s.tone === 'light' ? s.p.vivid : WH);

/* ── الشمع والشريط ── */
const blob = (() => { const n = 18, Q = Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI, r = 100 * (1 + .03 * Math.sin(3 * a + 1.1) + .022 * Math.sin(5 * a + .4) + .03 * (noise(i, 7) - .5)); return [r * Math.cos(a), r * Math.sin(a)]; }), q = (i: number) => Q[(i + n) % n];
  return `M${f1(Q[0][0])} ${f1(Q[0][1])}` + Q.map((p, i) => { const a = q(i - 1), z = q(i + 1), w = q(i + 2); return `C${f1(p[0] + (z[0] - a[0]) / 6)} ${f1(p[1] + (z[1] - a[1]) / 6)} ${f1(z[0] - (w[0] - p[0]) / 6)} ${f1(z[1] - (w[1] - p[1]) / 6)} ${f1(z[0])} ${f1(z[1])}`; }).join('') + 'z'; })();
/** قوس على دائرة: من زاوية إلى زاوية بالدرجات. */
const arc = (r: number, a: number, z: number) => { const p = (q: number) => `${f1(r * Math.cos(q * Math.PI / 180))} ${f1(r * Math.sin(q * Math.PI / 180))}`; return `M${p(a)}A${r} ${r} 0 ${z - a > 180 ? 1 : 0} 1 ${p(z)}`; };
/** ختم الشمع والشعار مضغوط فيه: w عرض الشعار. أصغر دائرة تحيط بحبر الشعار نصف قطرها ٠٫٥٢٤ من عرضه ومركزها أخفض من وسطه.
    في الحجم الصغير يُرسم الشعار مرتين فوق بعضه: خطوطه أرفع من بكسل، والطبقة الثانية تردّ لها بياضها دون أن تغيّر رسمها، وتذوب حين يكبر. */
const seal = (s: Shot, x: number, y: number, w: number, wax: string) => { const k = w * .524 / RIM, ink = s.p.ink, logo = (op: number) => op > 0 ? mark(s, x - w * .015, y - w * .044, w, w, true, op) : '';
  return G(x, y, D(blob, ink, 'fill-opacity=".2" transform="translate(3 7)"') + D(blob, wax) + P(arc(91, 188, 292), WH, 5, 'stroke-opacity=".34"') + P(arc(91, 304, 316), WH, 5, 'stroke-opacity=".34"') + P(arc(90, 8, 118), ink, 8, 'stroke-opacity=".22"') + C(0, 0, 82, ink, 'fill-opacity=".12"') + P(arc(82, 170, 330), ink, 2.6, 'stroke-opacity=".42"') + P(arc(82, -10, 150), WH, 2.4, 'stroke-opacity=".34"'), k) + logo(1) + logo(cl(1 - (w - 250) / 170)); };
/** شريط الساتان: يلفّ البطاقة عرضاً، وعليه الاسم والرابط على جانبي الختم. */
const sash = ({p}: Shot, y: number, h: number) => { const a = y - h / 2; return R(0, a + 7, W, h, 0, p.ink, 'fill-opacity=".12"') + R(0, a, W, h, 0, p.soft) + R(0, a, W, 6, 0, WH, 'fill-opacity=".5"') + R(0, a + h * .26, W, h * .16, 0, WH, 'fill-opacity=".2"') + R(0, a + h - 9, W, 9, 0, p.deep, 'fill-opacity=".22"'); };

/* ── الطرحة ── */
type Pt = [number, number];
const bez = (a: Pt, b: Pt, c: Pt, d: Pt) => (v: number): Pt => { const u = 1 - v; return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * v * b[i] + 3 * u * v * v * c[i] + v * v * v * d[i]) as Pt; };
const line = (q: Pt[]) => q.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('');
/** حافة دانتيل على امتداد خطّ: أقواس مثقوبة خارج شريط مخرّم. side جهة الخارج من اتجاه الخطّ. */
const trim = (q: Pt[], z: number, c: string, eye: string, side = 1) => { let left = 0, d = '', h = ''; const step = z * 1.7; for (let i = 1; i < q.length; i++) { const [x0, y0] = q[i - 1], [x1, y1] = q[i], n = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / n, uy = (y1 - y0) / n, nx = uy * side, ny = -ux * side; let k = left; for (; k < n; k += step) { const x = x0 + ux * k, y = y0 + uy * k, o = z * .78; d += hole(x + nx * z * .5, y + ny * z * .5, z); h += hole(x + nx * o, y + ny * o, z * .34);
    for (const g of [-1, 0, 1]) h += hole(x + ux * g * step / 3 - nx * z * .1, y + uy * g * step / 3 - ny * z * .1, z * (g ? .11 : .09)); } left = k - n; }
  return D(d, c) + P(line(q), c, z * 1.05) + D(h, eye); };
/** طرحة ترتاح على زاوية البطاقة وتهبّ قليلاً، وهي نفسها التي تمرّ بين المشاهد. */
const rest = (s: Shot, tulle: string, eye: string) => { const w = (i: number) => 9 * sin(s.T, .13, i * .9), H = s.H, n = 26, at = (u: number, i: number) => { const f = bez([1130, H - 342 + 280 * u], [830 + w(i) * 2, H - 278 + 220 * u + w(i + 2)], [620 - 60 * u - w(i + 1) * 2, H - 96 + 120 * u + w(i)], [40 + 240 * u, H + 60 + 30 * u]); return Array.from({length: n + 1}, (_, k) => f(k / n)); };
  const hem = at(0, 0); return D(line(hem) + `L1130 ${H + 60}z`, tulle, 'fill-opacity=".34"') + [.16, .34, .55, .8].map((u, i) => P(line(at(u, i + 1)), tulle, [7, 4, 8, 4][i], `stroke-opacity="${[.5, .75, .42, .7][i]}"`)).join('') + trim(hem, 23, tulle, eye, -1); };

/* ── الكلام ── */
/** حرف الأميري رفيع على جوال، فيُسمَّن بحدّ من لونه. */
const bold = (c: string, w: number) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;
/** عنوان بخطّ الدعوات: top أعلى حبره وbottom أسفله. سطر واحد بعرض البطاقة ما دام حرفه لا يقلّ عن least فتأخذ الرسمة ما وفّره، وإلا سطران بينهما فراغ يُقاس بالحبر، يتعاشقان في الفيلم وحده.
    كسر السطر المكتوب في الملف يُحترم إلا في الشرح: خطواته أحوج إلى الارتفاع. */
const heading = (s: Shot, top: number, one: number, two: number, least: number, max = 850) => { const flat = s.kind === 'explainer' ? s.title.replace('\n', ' ') : s.title, z1 = Math.min(one, max / width(flat, 100) * 100), solo = !flat.includes('\n') && z1 >= least, L = solo ? [flat] : s.title.includes('\n') ? s.title.split('\n') : fit(s.title, max, two, 2).rows, z = Math.min(solo ? z1 : two, ...L.map((r) => max / width(r, 100) * 100)), en = enter(s), up = inkOf(L[0])[0]; let y = top + up * z, svg = '';
  L.forEach((r, i) => { if (i) y += Math.max(lead(L[i - 1], r, z, 'center', {base: 1, gap: z * .15, most: 1.7}), s.kind === 'film' ? 0 : (inkOf(L[i - 1])[1] + inkOf(r)[0]) * z - 5); const q = en(i); if (q > 0) svg += `<g opacity="${q.toFixed(3)}">${T(540, +(y + (1 - q) * 40).toFixed(1), r, +z.toFixed(1), s.ink)}</g>`; }); return {svg, bottom: y + inkOf(L[L.length - 1])[1] * z}; };
/** السطر تحت الرسمة بالأميري. سطر واحد ما دام حرفه لا يقلّ عن least، وإلا سطران بحجم two: كل سطر يُوفَّر يذهب إلى الرسمة.
    foot أسفل حبره في الصور، وmid وسط مكانه الثابت في الفيلم فلا تقفز الرسمة بين سطر وسطرين. */
const say = (s: Shot, z: number, least: number, two: number, max: number, at: {foot?: number; mid?: number}) => { if (!s.say) return {svg: '', top: at.foot ?? 0}; const flat = s.say.replace('\n', ' '), room = (r: string) => withFont('Amiri', () => (max + 4 * r.split(' ').length) / width(r, 100) * 100), z1 = Math.min(z, room(flat)), solo = z1 >= least, t = solo ? flat : s.say, zz = solo ? z1 : Math.min(two, ...(t.includes('\n') ? t.split('\n').map(room) : []));
  const o = {x: 540, max: solo || t.includes('\n') ? 2000 : max, z: zz, lines: 2, lead: 1.26, c: s.ink, a: 'middle' as const, en: s.en, font: 'Amiri', x2: bold(s.ink, 1.5) + ' word-spacing="-4"'}, m = rows(t, {...o, y: 0}), [up, dn] = (at.mid === undefined ? inkOf(t, 'Amiri') : [.98, .42]).map((v) => v * m.z), y = at.mid === undefined ? at.foot! - m.bottom - dn : at.mid - m.bottom / 2 + (up - dn) / 2;
  return {svg: `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${rows(t, {...o, y}).svg}</g>`, top: y - up}; };

/* ── الشرح ── */
/** مفرش دانتيل تجلس عليه رسمة الخطوة، ورقمها ختم صغير على طرفه من جهة side. والمفرش الصغير لا تُقرأ فيه رسمة، فرقمه في وسطه. */
const doily = (s: Shot, L: Look, v: NonNullable<Shot['steps']>[number], x: number, y: number, r: number, side: number) => { const p = s.p, k = r / 94, light = s.tone === 'light', at = (q: number, z: number) => Array.from({length: 20}, (_, j) => hole(x + r * q * Math.cos(j * Math.PI / 10), y + r * q * Math.sin(j * Math.PI / 10), z * k)).join('');
  return D(at(1.01, 17.5) + hole(x, y, r), light ? p.vivid : IVORY) + D(at(1.07, 5.6), s.bg) + C(x, y, r * .87, p.light) + C(x, y, r * .8, 'none', `stroke="${FOIL}" stroke-width="2.4"`) + (r < 50 ? T(+x.toFixed(1), +(y + 15).toFixed(1), v.n, 46, p.deep) : v.pic(x, y, .8 * k) + G(x + side * r * .86, y - r * .74, D(blob, p.ink, 'fill-opacity=".2" transform="translate(1 3) scale(.33)"') + D(blob, light ? p.deep : L.wax, 'transform="scale(.33)"') + T(0, 12, v.n, 40, WH), Math.max(.86, k))); };
/** قياس خطوات الشرح عند حجمَي عنوانها وسطرها: soft عرض يصغر السطر قليلاً ليسعه، وwide أقصى عرضه. a وb الحجمان بعد الضبط، وwh وws العرضان.
    ومن قاعدة العنوان: up حبره فوقها، وgo نزول السطر الثاني، وlow أسفل حبره، وeye وسط الكتلة للعين (كلمة تصعد وحدها لا ترفعه). */
const cells = (s: Shot, hz: number, sz: number, wide: number, soft = 1e4) => s.steps!.map((v) => {
  const snug = (w: number, z: number) => { const c = soft / w; return c < z && c > z * .85 ? c : Math.min(z, wide / w); }, wh = width(v.h, 100) / 100, ws = withFont('Amiri', () => width(v.s, 100) / 100), a = snug(wh, hz), b = snug(ws, sz), [u, d] = inkOf(v.h), go = d * a + b, low = go + b * inkOf(v.s, 'Amiri')[1];
  return {a, b, wh: wh * a, ws: ws * b, up: u * a, go, low, eye: (low - Math.min(u, .9) * a) / 2}; });
/** برنامج الحفل: خيط ذهبي يمرّ بالخطوات واحدة واحدة وينتهي تحت الختم. المفارش تتناوب على الجانبين والكلام على محور العنوان والختم، والكتل تتباعد بحبرها فيعبر الخيط بينها وعن جانبيه AIR.
    وإن لم يتّسع الارتفاع لذلك (أربع خطوات فأكثر) اصطفّت عموداً في وسط البطاقة ينزل الخيط في مفارشه بعيداً عن الكلام، ثم صار عنوان الخطوة وسطرها على صفّ.
    B قاعدة عنوان كل خطوة، وY مركز مفرشها، وX محوره، وTX محور كلامها أو بدايته في العمود. */
const program = (s: Shot, L: Look, top: number, end: number, cy: number, R0: number) => {
  const st = s.steps!, last = st.length - 1, h = (end - top) / st.length, dir = s.en ? -1 : 1, side = (i: number) => i % 2 ? -dir : dir, half = (r: number) => r < 50 ? r * 1.2 : Math.max(r * 1.2, r * .86 + 33);
  let list = true, row = false, r = 0, c: ReturnType<typeof cells> = [], B: number[] = [], Y: number[] = [], X: number[] = [], TX: number[] = [], d = '';
  for (let z = 70; z > 56 && list && last > 0; z -= 1.5) {
    r = z * 1.2; const off = 420 - half(r), near = off - half(r) - AIR; c = cells(s, z, z * .66, near + 420, near * 2);
    const y0 = top + Math.max(c[0].up, r * 1.2 - c[0].eye), y1 = end - Math.max(c[last].low, c[last].eye + r * 1.2), free = (y1 - c[last].up - y0 - c[0].low - c.slice(1, -1).reduce((q, v) => q + v.up + v.low, 0)) / last;
    if (free < 2 * AIR + 4) continue;
    list = false; B = [y0]; for (let i = 0; i < last; i++) B.push(B[i] + c[i].low + free + c[i + 1].up);
    Y = B.map((y, i) => y + c[i].eye); X = st.map((_, i) => 540 + side(i) * off); TX = c.map((v, i) => 540 - side(i) * Math.max(0, Math.max(v.wh, v.ws) / 2 - near));
    const w = near * .86, m = w + (off - w) * .56; d = `M${f1(X[0])} ${f1(Y[0])}`;
    for (let i = 0; i < last; i++) { const q = B[i] + c[i].low + free / 2, x = (k: number) => f1(540 + side(i) * k); d += `C${x(off)} ${f1(q - (q - Y[i]) * .18)} ${x(m)} ${f1(q)} ${x(w)} ${f1(q)}H${x(-w)}C${x(-m)} ${f1(q)} ${x(-off)} ${f1(q + (Y[i + 1] - q) * .18)} ${x(-off)} ${f1(Y[i + 1])}`; }
  }
  if (list) {
    row = h < 118; r = Math.min(66, (h - 22) / 2.4); const o = half(r), wide = 840 - 2 * o - AIR; c = cells(s, row ? 50 : cl(h * .33, 44, 70), row ? 40 : cl(h * .24, 36, 44), wide);
    if (row) { const k = Math.min(1, wide / Math.max(...c.map((v) => v.wh + v.a * .6 + v.ws))); c = c.map((v) => ({...v, a: v.a * k, b: v.b * k, wh: v.wh * k, ws: v.ws * k, up: v.up * k, go: 0, eye: -v.a * k * .28})); }
    const g = o + (AIR + Math.max(...c.map((v) => row ? v.wh + v.a * .6 + v.ws : Math.max(v.wh, v.ws)))) / 2;
    Y = c.map((_, i) => top + (i + .5) * h); B = c.map((v, i) => Math.max(Y[i] - v.eye, i ? 0 : top + v.up)); X = c.map(() => 540 + dir * (g - o)); TX = c.map(() => 540 + dir * (g - 2 * o - AIR)); d = `M${f1(X[0])} ${f1(Y[0])}V${f1(Y[last])}`;
  }
  const z = X[last], q = Math.sign(z - 540); d += `C${f1(z + q * 114)} ${f1(Y[last] + r * 1.55)} ${540 + q * 420} ${f1(cy - R0 * .42)} ${f1(540 + q * R0 * .6)} ${f1(cy - R0 * .5)}`;
  const put = (x: number, y: number, t: string, z: number, x2 = '') => { const [a, b, c] = [x, y, z].map((v) => +v.toFixed(1)); return list ? (s.en ? TL : TR)(a, b, t, c, s.ink, 700, x2) : T(a, b, t, c, s.ink, 'middle', 700, x2); };
  return P(d, L.line, 4) + st.map((v, i) => doily(s, L, v, X[i], Y[i], r, dir) + put(TX[i], B[i], v.h, c[i].a) + withFont('Amiri', () => put(TX[i] - (row ? dir * (c[i].wh + c[i].a * .6) : 0), B[i] + c[i].go, v.s, c[i].b, bold(s.ink, 1)))).join(''); };

/* ── الختام ── */
/** المغلّف: جيبه بلون العلامة يطلع من تحت، ولسانه العاجي المطرّز وعليه الاسم ينطوي فوق البطاقة. */
const envelope = ({p, H, brand}: Shot, k: number) => { if (k <= 0) return ''; const up = (1 - io(k, 0, .5)) * (H + 60), dn = io(k, .2, .45), tip = 860, n = 22;
  const lf = bez([-40, 40], [150, 400], [372, 690], [540, tip]), rt = bez([540, tip], [708, 690], [930, 400], [1120, 40]), V = [...Array.from({length: n + 1}, (_, i) => lf(i / n)), ...Array.from({length: n}, (_, i) => rt((i + 1) / n))], flap = `M-40 -30V40${line(V).replace('M', 'L')}V-30z`;
  // فم الجيب مقوّس ومطرّز، فتبدو البطاقة وهي تدخله، ثم يغطّيه اللسان
  const lip = Array.from({length: 25}, (_, i): Pt => [-40 + i * 1160 / 24, 4 * 118 * (i / 24) * (1 - i / 24)]);
  return `<g transform="translate(0 ${f1(up)})">` + D(line(lip) + `V${H + 90}H-40z`, p.vivid) + (dn < 1 ? trim(lip, 27, IVORY, p.vivid) : '') + '</g>' + (dn <= 0 ? '' : `<g transform="scale(1 ${dn.toFixed(4)})">` + D(flap, p.ink, 'fill-opacity=".2" transform="translate(0 34)"') + D(flap, IVORY) + trim(V, 27, IVORY, p.vivid, -1) + P(line(V.map(([x, y]) => [x, y - 58] as Pt)), FOIL, 3) + T(540, 318, brand, 140, p.ink) + '</g>'); };

/** خطوط الصفحة: رأس الخيط وحجم التاج، ثم أعلى العنوان وحجمه سطراً وسطرين، ثم مركز الختم وعرض شعاره وسمك الشريط. بين كل جارين AIR على الأقل. */
const page = (s: Shot) => s.H === 1920 ? {top: 94, tk: .84, head: 158, one: 168, two: 140, cy: 1466, lw: 250, sh: wide(s) ? 188 : 88} : {top: 70, tk: .62, head: 124, one: s.kind === 'explainer' ? 112 : 140, two: s.kind === 'explainer' ? 94 : 118, ...(wide(s) ? {cy: 1172, lw: 216, sh: 184} : {cy: 1182, lw: 200, sh: 80})};
/** للمشروع تطبيق: يعرض الشريط في البوستر والستوري لصفّين، فيجلس تحت الرابط شارة وتحت الاسم أختها والختم بينهما. */
const wide = (s: Shot) => !!s.app && (s.kind === 'poster' || s.kind === 'story');
function compose(s: Shot) {
  const L = look(s), {H, p, off: k} = s, film = H === 1920, slim = s.kind === 'explainer', {top, tk, head, one, two, cy, lw, sh} = page(s), R0 = lw * .524 / RIM * 100, gap = R0 + AIR, seat = cy - R0;
  let o = R(0, 0, W, H, 0, s.bg);
  if (k < .75) {
    const h = heading(s, head, one, two, slim ? 84 : 112), v = s.kind === 'film' ? say(s, 64, 56, 48, 810, {mid: seat - 108}) : say(s, ...(film ? [58, 50, 58, 836] : slim ? [46, 40, 42, 690] : [48, 44, 48, 836]) as [number, number, number, number], {foot: seat - AIR}), a = h.bottom + (film ? 70 : AIR + 4), z = s.kind === 'film' ? seat - 224 : v.top - AIR, q = Math.min(.8, (z - top - 24) / 1160);
    o += slim ? card(s, L, top, tk) + (s.steps ? program(s, L, a - 4, z, cy, R0) + h.svg : `<g transform="translate(${f1(540 - 540 * q)} ${top + 16}) scale(${q.toFixed(3)})">${s.art}</g>`) : place(s, 60, a, 960, z - a, {max: .84}) + card(s, L, top, tk) + h.svg;
    o += v.svg + (film ? rest(s, L.tulle, s.tone === 'light' ? p.vivid : s.bg) : '');
  }
  // المغلّف يبلع البطاقة وطرحتها، ثم تنزل على زاويته طرحة بيضاء. وشارتا المتجرين تجلسان تحت الرابط على الشريط نفسه، فيعرض الشريط لهما
  const g = io(k, .2, .6), a2 = s.app ? 1 : 0, mid = cy - 17 * g * a2, up = wide(s) ? sh / 2 - 42 : 0;
  o += envelope(s, k) + (k > .3 && film ? `<g opacity="${io(k, .3, .4).toFixed(2)}">${rest(s, WH, p.vivid)}</g>` : '') + sash(s, mid, sh + 134 * g * a2);
  // الختم يكبر من مكانه إلى رأس اللسان، والرابط ينزاح إلى وسط الشريط الذي تركه، والاسم ينتقل مطبوعاً على اللسان
  const m = b(k, .12, .8), u = e(k, .5, .5), z = film ? 46 : 44, uz = Math.min(z, (540 - gap - 64) / width(s.url, 100) * 100), right = film ? 950 : 1016;
  o += T(lerp((64 + 540 - gap) / 2, 540, g), mid + lerp(uz, 72, g) * .3 - 59 * g * a2 - up, s.url, lerp(uz, 72, g), p.ink) + (k < .3 ? T((540 + gap + right) / 2, cy + z * .3 - up, s.brand, z * 1.14, p.ink, 'middle', 700, k ? `fill-opacity="${(1 - k / .3).toFixed(2)}"` : '') : '');
  if (k) o += T(540, 1318 - 60 * a2 + 30 * (1 - u), s.cta, 122, p.on, 'middle', 700, `fill-opacity="${u.toFixed(2)}"`);
  if (k) o += stores(s, 540, mid + 46, 84, u); else if (up) o += badge(s, !s.en, (64 + 540 - gap) / 2, cy + 34, 76) + badge(s, s.en, (540 + gap + right) / 2, cy + 34, 76);
  return o + seal(s, 540, lerp(cy, 780 - 26 * a2, m), lerp(lw, 520 - 18 * a2, m), L.wax);
}
/** الطرحة تمرّ من يمين القراءة: طرفها المطرّز يكشف البطاقة التالية وجسمها الشفّاف يغطّي السابقة. */
const wipe = (prev: string, next: string, k: number, {p, H}: Shot) => { const n = 24, q = k * k * (3 - 2 * k), l = cl(k * 1.4), X = lerp(1150, -440, q), F = lerp(1150, -1000, l * l * (3 - 2 * l)), at = (u: number, w: number): Pt[] => Array.from({length: n + 1}, (_, i) => { const v = i / n, y = -60 + v * (H + 120); return [lerp(X, F, u * (.6 + .4 * v)) + 330 * (1 - v) ** 1.25 + (14 + 26 * u) * Math.sin(v * 5.2 + w + k * 5), y]; });
  const edge = at(0, 0), lead = at(1, 1.4), id = uid('tl');
  return next + clip(`<path d="${line(edge)}L-1400 ${H + 60}V-60z"/>`, prev) + `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(X + 160)}" y1="0" x2="${f1(F + 160)}" y2="0"><stop offset="0" stop-color="${p.light}" stop-opacity=".96"/><stop offset=".45" stop-color="${p.light}" stop-opacity=".62"/><stop offset="1" stop-color="${p.light}" stop-opacity=".22"/></linearGradient></defs>`
    + D(`${line(edge)}${line([...lead].reverse()).replace('M', 'L')}z`, `url(#${id})`) + [.1, .24, .4, .58, .78].map((u, i) => P(line(at(u, i)), i % 2 ? WH : p.soft, [9, 6, 12, 5, 7][i], `stroke-opacity="${[.7, .9, .5, .8, .5][i]}"`)).join('') + P(line(lead), WH, 5, 'stroke-opacity=".7"') + trim(edge, 34, WH, p.soft); };
export default {font: 'Ruqaa', more: ['Amiri'], artFont: 'Ruqaa', compose, wipe, wipeDur: .62, ground: (p: Pal, tone) => tone === 'light' ? {bg: IVORY} : tone === 'vivid' ? {bg: mix(p.vivid, p.deep, .35)} : {}} as Skin;
