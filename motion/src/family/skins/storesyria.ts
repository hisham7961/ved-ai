/* هيئة ستور سيريا: الإطار كله واجهة محل. مظلّة مقلّمة تحمل تدرّج الشعار من أزرقه إلى سماويه، وتحتها لافتة كحلية
   مضاءة هي العنوان، ثم فترينة تُعرض فيها الرسمة كأنها بضاعة، ثم رصيف مدهون يردّ على خطوط المظلّة. والشعار نفسه
   كيس على عجلات، فيقف على الرصيف وبجنبه بطاقة سعر عليها الرابط. الانتقال درّابة تنزل وتُرفع على بضاعة جديدة،
   والختام درّابة عليها الشعار، واللافتة تقول: افتح متجرك، والضوء يطلع من تحتها. وفي الشرح تصير الفترينة شبّاك
   الشعار بخاناته الأربع. المظلّة واللافتة والرصيف لا تتبدّل، والحائط يُدهن مع كل درّابة: سماوي للقويّة، وفاتح
   بإطار سماوي وشعار بألوانه للمشهد الفاتح. والهواء يُقاس بالحبر: حول العنوان AIR، وبين المنطوق والتوقيع OFF. */
import {type Skin, type Shot, W, R, T, TL, TR, G, clip, uid, place, mark, mix, lum, stores} from '../skin';
import {C, D, P, cl, e, b, lerp, sin, width, fit, lead, edge} from '../kit';
const WH = '#FFFFFF', GOLD = '#F2B233', WARM = '#FFF3D2', F = 'Baloo', AIR = 23, OFF = 58, DROP = 14, night = (s: Shot) => mix(s.p.ink, '#000000', .5);
/** مقاسات الواجهة: bar حافة المظلّة وlip شراشيبها، fas أسفل اللافتة، z العنوان بسطرين وone بسطر، wy وwh الفترينة، sz المنطوق بسطرين وsy بسطر،
    base أرض الرصيف، lh الشعار، tz حرف البطاقة. وpale كم صار الحائط فاتحاً: ١ في المشهد الفاتح، ويرجع سماوياً في الختام. */
type Lay = {bar: number; lip: number; fas: number; z: number; one: number; wy: number; wh: number; sz: number; sy: number; base: number; lh: number; tz: number; pale: number};
const lay = (s: Shot): Lay => ({...(s.kind === 'story' && s.app ? {bar: 82, lip: 50, fas: 430, z: 112, one: 150, wy: 454, wh: 600, sz: 54, sy: 62, base: 1468, lh: 150, tz: 40} : s.H === 1920 ? {bar: 82, lip: 50, fas: 468, z: 118, one: 164, wy: 492, wh: 668, sz: 54, sy: 62, base: 1576, lh: 150, tz: 40}
  : s.kind === 'explainer' ? {bar: 18, lip: 44, fas: 360, z: 110, one: 140, wy: 379, wh: 649, sz: 46, sy: 50, base: 1316, lh: 118, tz: 38}
  : s.app ? {bar: 24, lip: 44, fas: 358, z: 108, one: 148, wy: 376, wh: 490, sz: 46, sy: 54, base: 1178, lh: 114, tz: 37}
  : {bar: 24, lip: 44, fas: 382, z: 114, one: 156, wy: 402, wh: 562, sz: 48, sy: 56, base: 1316, lh: 118, tz: 38}), pale: s.tone === 'light' ? 1 - e(s.off, .46, .4) : 0});

/* ── النصّ بحبره لا بسطره ── */
const seen = new Map<string, [number, number]>(); let pen: CanvasRenderingContext2D | null = null;
/** أعلى حبر السطر وأسفله لحجم ١ */
const ink = (r: string, w = 800) => { const key = w + r; let v = seen.get(key); if (!v) { pen ||= document.createElement('canvas').getContext('2d')!; pen.font = `${w} 100px ${F}`; const m = pen.measureText(r); seen.set(key, v = [m.actualBoundingBoxAscent / 100, m.actualBoundingBoxDescent / 100]); } return v; };
/** نصفان متوازنان، والوقفة أولى بمكان الكسر */
const halves = (t: string) => { const ws = t.split(' '); let best = Infinity, out = [t]; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), z = ws.slice(i).join(' '), w = Math.max(width(a, 100, 800), width(z, 100, 800)) * (/[،:.؟,?!]$/.test(a) ? .76 : 1); if (w < best) { best = w; out = [a, z]; } } return out; };
/** كلام موسّط بحبره بين y0 وy1: سطر واحد يكبر إلى one ما دام لا ينزل عن least، وإلا سطران بحجم z، بينهما gap من الحرف عند أقرب تلامس ولا يتداخل حبرهما */
const sign = (t: string, x: number, y0: number, y1: number, max: number, z: number, one: number, c: string, gap = .13, least = z) => { const big = Math.min(one, max / width(t, 100, 800) * 100), rows = t.includes('\n') ? t.split('\n') : big >= least ? [t] : halves(t), z0 = rows.length > 1 ? Math.min(z, ...rows.map((r) => max / width(r, 100, 800) * 100)) : big;
  const m = rows.map((r) => ink(r)), step = rows.slice(1).map((r, i) => Math.max(m[i][1] + m[i + 1][0] - .035, lead(rows[i], r, z0, 'center', {base: 1.02, gap: gap * z0, w: 800}) / z0)), tall = m[0][0] + step.reduce((a, v) => a + v, 0) + m[m.length - 1][1], q = Math.min(z0, (y1 - y0) / tall);
  let y = (y0 + y1 - tall * q) / 2 + m[0][0] * q; return rows.map((r, i) => { if (i) y += step[i - 1] * q; return T(x, +y.toFixed(1), r, +q.toFixed(1), c, 'middle', 800); }).join(''); };

/* ── أجزاء الواجهة ── */
const flaps = (T0: number, y: number, lip: number, fill: (i: number) => string, n = 9) => { const w = W / n, r = w / 2; let o = ''; for (let i = 0; i < n; i++) { const d = 4 * sin(T0, .28, -i * .75), h = lip - r * .62 + d; o += D(`M${i * w} ${y} h${w + .6} v${h.toFixed(1)} a${r} ${(r * .62).toFixed(1)} 0 0 1 ${-w - .6} 0Z`, fill(i)); } return o; };
/** المظلّة: خطوطها البيضاء بين خطوط تتدرّج كما يتدرّج الشعار، وطرفها يرفّ */
const awning = (s: Shot, L: Lay, n = 9) => { const p = s.p, w = W / n, col = (i: number) => i % 2 ? WH : mix(p.pop, p.vivid, cl(i / (n - 1))), pre = (x: number) => 540 + (x - 540) * (1 - L.bar * .0009); let o = '';
  for (let i = -1; i <= n; i++) o += D(`M${pre(i * w)} 0 L${pre((i + 1) * w) + .6} 0 L${(i + 1) * w + .6} ${L.bar} L${i * w} ${L.bar}Z`, col(i));
  return `<g transform="translate(0 ${DROP})" opacity=".5">${flaps(s.T, L.bar, L.lip, () => night(s))}</g>` + o + flaps(s.T, L.bar, L.lip, (i) => mix(col(i), p.ink, i % 2 ? .09 : .16)) + R(0, L.bar, W, 7, 0, p.ink, 'opacity=".14"'); };
/** أسفل قضيب الدرّابة حين تكون نازلة بمقدار q */
const barAt = (L: Lay, q: number) => L.wy + 16 + (L.wh - 16) * q;
/** الدرّابة داخل إطار الفترينة: q=١ نازلة كلها، وخطوطها تنزل معها. وup نورٌ يطلع من تحتها. وcalm مكان الشعار: تهدأ الضلوع خلفه فلا تختلط بخطوط سرعته. */
const shutter = (s: Shot, L: Lay, q: number, up = 0, calm?: {x: number; y: number; rx: number; ry: number; k: number}) => { if (q <= 0) return ''; const p = s.p, x = 60, y = L.wy + 16, w = 960, h = L.wh - 16, z = barAt(L, q), st = 48; let o = R(x - 2, y - 2, w + 4, z - y + 2, 0, WH);
  for (let v = z - 34 - st; v > y - st; v -= st) o += R(x, v + st - 14, w, 14, 0, p.light) + R(x, v + st - 3, w, 3, 0, mix(p.light, p.ink, .2));
  if (calm && calm.k > 0) { const id = uid('c'); o += `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${WH}" stop-opacity=".8"/><stop offset=".68" stop-color="${WH}" stop-opacity=".76"/><stop offset="1" stop-color="${WH}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${calm.x.toFixed(1)}" cy="${calm.y.toFixed(1)}" rx="${calm.rx}" ry="${calm.ry}" fill="url(#${id})" opacity="${calm.k.toFixed(3)}"/>`; }
  o += R(x, z - 34, w, 34, 0, p.pop) + R(x, z - 34, w, 6, 0, p.soft) + R(480, z - 23, 120, 14, 7, p.ink); return clip(R(x - 2, y - 2, w + 4, h + 4, 8, '#000'), (up > 0 ? R(x, z, w, y + h - z + 4, 0, WARM) : '') + o); };
/** إطار الفترينة ورفّها، وداخلها ما يُعطى. أبيض على الحائط السماوي، وسماوي على الفاتح. */
const frame = (s: Shot, L: Lay, inner: string) => { const p = s.p, z = L.wy + L.wh, rim = mix(WH, p.vivid, L.pale); return R(44, L.wy, 992, L.wh + 10, 20, rim) + clip(R(60, L.wy + 16, 960, L.wh - 16, 6, '#000'), inner) + R(22, z, 1036, 24, 8, rim) + R(22, z + 16, 1036, 8, 4, mix(mix(p.light, p.ink, .16), mix(p.vivid, p.ink, .26), L.pale)) + R(36, z + 24, 1008, 10, 0, p.ink, 'opacity=".12"'); };
/** الفترينة: عمق صغير، والرسمة على جدارها الخلفي المستوي */
const pane = (s: Shot, L: Lay) => { const p = s.p, x = 60, y = L.wy + 16, w = 960, z = L.wy + L.wh, fl = z - 18, room = fl - y - 20, k = Math.min(w / 1080, room / (s.span[1] - s.span[0])), hw = 540 * k, a = 540 - hw, c = 540 + hw, top = y + 20, sh = (v: number) => lum(s.bg) < .1 ? mix(s.bg, p.soft, v * .9) : mix(s.bg, p.ink, v);
  return frame(s, L, R(x, y, w, L.wh, 0, s.bg) + (a > x + 6 ? D(`M${x} ${y} L${a} ${top} V${fl} L${x} ${z}Z M${x + w} ${y} L${c} ${top} V${fl} L${x + w} ${z}Z`, sh(.09)) : '') + D(`M${x} ${y} H${x + w} L${c} ${top} H${a}Z`, sh(.16)) + D(`M${x} ${z} L${a} ${fl} H${c} L${x + w} ${z}Z`, sh(.2)) + place(s, a, y, 2 * hw, fl - y, {max: k, bleed: true})); };
/** الشرح: شبّاك الشعار نفسه بخاناته الأربع. كل خانة خطوة: رسمتها معروضة ورقمها على علّاقة وكلامها تحتها، وسطر الشرح واحد. وخمس وستّ خطوات ثلاثٌ في الصفّ، وغير ذلك رفوفٌ كلامُها بجنب رسمتها. */
const cells = (s: Shot, L: Lay) => { const p = s.p, st = s.steps!, n = st.length, g = 14, x0 = 60, y0 = L.wy + 16, foot = s.total ? 74 : 0, h0 = L.wh - 20 - foot, grid = n === 2 ? [2] : n === 4 ? [2, 2] : n === 5 ? [3, 2] : n === 6 ? [3, 3] : [], dim = mix(p.ink, p.pop, .35); let o = R(x0, y0, 960, L.wh, 0, WH);
  const num = (x: number, y: number, t: string, k: number) => G(x, y, P('M0 -4 V22', p.ink, 5) + D('M-16 14 H16 L32 32 V86 q0 8 -8 8 H-24 q-8 0 -8 -8 V32Z', p.ink) + C(0, 28, 5, WH) + T(0, 78, t, 46, WH, 'middle', 800), k);
  const show = (x: number, y: number, w: number, h: number) => R(x, y, w, h, 6, p.light) + R(x, y, w, 10, 0, p.ink, 'opacity=".08"') + R(x, y + h - 12, w, 12, 0, p.soft);
  if (grid.length) { const wide = (c: number) => (960 - g * (c - 1)) / c, at = st.map((q, i) => { const r = i < grid[0] ? 0 : 1; return {q, r, c: r ? i - grid[0] : i, w: wide(grid[r])}; }), big = grid.length < 2, one = Math.min(big ? 44 : 38, ...at.map((a) => (a.w - 8) / width(a.q.s, 100, 600) * 100)), hz = Math.min(big ? 62 : 46, ...at.map((a) => (a.w - 24) / width(a.q.h, 100, 800) * 100));
    // الكلام تحت الرسمة بحبره، وما يبقى من الخانة كلّه للرسمة. وسطر الشرح ينكسر فقط إن كان أطول من أن يُقرأ في سطر، ولا ينزل عن ٣٤
    const cut = (z: number, n: number) => at.map((a) => fit(a.q.s, a.w - 8, z, n, 600)), two = cut(36, 2), f = one >= 34 ? at.map((a) => ({z: one, rows: [a.q.s]})) : two.some((a) => a.z < 34) ? cut(35, 3) : two, v = 8, h = (h0 - v * (grid.length - 1)) / grid.length, nk = grid[0] > 2 ? .84 : 1;
    const near = (a: string, z: number, t: string, q: number) => { const A = edge(a, z, 'center', true, 800), B = edge(t, q, 'center', false, 600); let m = 0; A.forEach((y, x) => { for (let k = -5; k <= 5; k++) { const d = y - B[x + k]; if (d > m) m = d; } }); return m; };
    const t0 = 8 + hz * Math.max(.7, ...st.map((q) => ink(q.h)[0])), t1 = t0 + Math.max(48, ...st.map((q, i) => Math.max(near(q.h, hz, f[i].rows[0], f[i].z) + 4, ink(q.h)[1] * hz + ink(f[i].rows[0], 600)[0] * f[i].z - 5))), dh = h - Math.max(...f.map((a) => t1 + (a.rows.length - 1) * a.z * 1.14 + ink(a.rows[a.rows.length - 1], 600)[1] * a.z));
    at.forEach(({q, r, c, w}, i) => { const x = s.en ? x0 + c * (w + g) : x0 + 960 - w - c * (w + g), y = y0 + r * (h + v), mx = x + w / 2, e1 = s.en ? 1 : -1;
      o += show(x, y, w, dh) + q.pic(mx + e1 * 50 * (1 - nk), y + dh / 2 - 3, Math.min(1.9, (dh - 14) / 182)) + num(mx - e1 * (w / 2 - 46 * nk), y, q.n, nk) + T(mx, y + dh + t0, q.h, hz, p.ink, 'middle', 800) + f[i].rows.map((a, j) => T(mx, y + dh + t1 + j * f[i].z * 1.14, a, f[i].z, dim, 'middle', 600)).join(''); }); }
  else st.forEach((q, i) => { const w = 960, h = (h0 - g * (n - 1)) / n, x = x0, y = y0 + i * (h + g), k = Math.max(.86, Math.min(1, h / 130)), bw = Math.min(380, 110 + h * 1.3), bx = s.en ? x : x + w - bw, tx = s.en ? x + bw + 28 : x + w - bw - 28, tw = w - bw - 40, hz = Math.min(h * .4, 62, tw / width(q.h, 100, 800) * 100), f = fit(q.s, tw, Math.min(43, Math.max(35, h * .3)), h > 150 ? 2 : 1, 600), lh = f.z * 1.16, say = s.en ? TL : TR, ty = y + (h - hz * .72 - f.rows.length * lh - 8) / 2 + hz * .72;
    o += show(bx, y, bw, h) + q.pic(bx + bw / 2 + (s.en ? 1 : -1) * 30 * k, y + h / 2 - 3, Math.min(1.3, (h - 14) / 182)) + num(s.en ? bx + 48 * k : bx + bw - 48 * k, y, q.n, k * .95) + say(tx, ty, q.h, hz, p.ink, 800) + f.rows.map((r, j) => say(tx, ty + 8 + (j + 1) * lh, r, f.z, dim, 600)).join(''); });
  if (s.total) { const y = y0 + h0 + 8, [a, z] = s.total; o += R(x0, y, 960, foot, 0, p.ink) + (s.en ? TL : TR)(s.en ? 92 : 988, y + 51, a, 44, WH, 800) + (s.en ? TR : TL)(s.en ? 988 : 92, y + 51, z, 44, GOLD, 800); }
  return frame(s, L, o); };
/** بطاقة سعر معلّقة بمسمار: الرابط وحده، أو فوقه الفعل المطلوب. x حافتها اليسرى وy وسطها. كحلية على السماوي، وسماوية على الفاتح فلا تسبق الجملة. */
const tagW = (s: Shot, z: number, act = '') => Math.max(width(s.url, z, 800), act ? width(act, z * 1.16, 800) : 0) + z * 2.05, tagH = (z: number, act = '') => z * (act ? 2.9 : 1.86);
const tag = (s: Shot, L: Lay, x: number, y: number, z: number, act = '') => { const p = s.p, w = tagW(s, z, act), h = tagH(z, act), c = z * .67, r = 14, d = `M${c} ${-h / 2} H${w - r} q${r} 0 ${r} ${r} V${h / 2 - r} q0 ${r} ${-r} ${r} H${c} L0 ${h / 2 - c} V${c - h / 2}Z`, m = z * 1.42 + (w - z * 2.05) / 2, face = mix(p.ink, p.vivid, L.pale), day = lum(face) > .2, fg = day ? p.ink : WH;
  return G(x + z * .78, y, G(-z * .78, 0, D(d, p.ink, 'opacity=".14" transform="translate(0 9)"') + D(d, face) + (act ? T(m, -z * .18, act, z * 1.16, fg, 'middle', 800) + T(m, z * .98, s.url, z, day ? p.ink : p.soft, 'middle', 800) : T(m, z * .34, s.url, z, fg, 'middle', 800))) + C(0, 0, z * .23, mix(p.vivid, WH, L.pale)) + C(0, 0, z * .14, GOLD), 1, s.kind === 'film' ? 1.1 * sin(s.T, .22) : 0); };
/** الرصيف: حافته حجارة مدهونة كأطاريف شوارعنا على إيقاع المظلّة، وتحتها شارع داكن هادئ لا كلام فيه */
const walk = (s: Shot, y: number, n = 9) => { const p = s.p, w = W / n; let o = R(0, y - 6, W, 6, 0, p.ink, 'opacity=".12"') + R(0, y + 8, W, s.H - y - 8, 0, p.ink) + R(0, y + 12, W, 46, 0, p.pop);
  for (let i = 1; i < n; i += 2) o += R(i * w, y + 12, w, 46, 0, mix(p.pop, WH, .8));
  o += R(0, y, W, 14, 0, p.light) + R(0, y + 14, W, 6, 0, p.ink, 'opacity=".14"') + R(0, y + 58, W, 9, 0, night(s)); if (s.H > y + 100) for (let i = -1; i < 4; i++) o += D(`M${i * 330 + 60} ${y + (s.kind === 'story' && s.app ? 262 : 196)} h190 l-14 20 h-196Z`, mix(p.ink, p.soft, .26)); return o; };
/** حزم ضوء تنزل وتذوب: من تحت المظلّة على اللافتة، ومن تحت الدرّابة على الرصيف */
const beam = (d: string, c: string, op: number) => { const id = uid('g'); return op <= 0 ? '' : `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="${op.toFixed(3)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>` + D(d, `url(#${id})`); };

function compose(s: Shot) {
  const L = lay(s), p = s.p, film = s.kind === 'film', light = s.tone === 'light';
  // الحائط أول عنصر في الإطار: wipe يقرأ لونه من هنا ليدهنه مع الدرّابة
  let o = R(0, 0, W, s.H, 0, mix(p.vivid, p.light, L.pale)) + walk(s, L.base);
  // اللافتة وضوؤها: تنطفئ والدرّابة نازلة، وتشتعل باسم جديد
  const swap = s.off > .38, act = swap && !!s.cta, lit = s.off ? (swap ? e(s.off, .44, .2) : 1 - cl((s.off - .2) / .15)) : film && s.i ? cl((s.t - .16) / .1) * (s.t > .3 && s.t < .36 ? .35 : 1) : 1, top = L.bar + L.lip + 4 + DROP + AIR;
  o += R(0, 0, W, L.fas, 0, p.ink) + beam([180, 540, 900].map((x) => `M${x - 40} ${L.bar} H${x + 40} L${x + 172} ${L.fas} H${x - 172}Z`).join(''), p.soft, .22 * lit) + R(0, L.fas, W, 12, 0, p.soft) + R(0, L.fas + 12, W, 10, 0, p.ink, 'opacity=".12"');
  const id = uid('w'), face = mix(mix(p.ink, p.vivid, .3), WH, lit), edge = mix(mix(p.ink, p.pop, .4), p.pop, lit);
  o += `<g color="${edge}" transform="translate(0 8)"><use href="#${id}"/></g><g color="${face}"><g id="${id}">${sign(act ? s.cta : s.title, 540, top, L.fas - 8 - AIR, 960, L.z, act ? 190 : L.one, 'currentColor', .13, L.z * 1.12)}</g></g>`;
  o += (s.kind === 'explainer' && s.steps ? cells(s, L) : pane(s, L)) + awning(s, L);
  // التوقيع: الكيس على الرصيف وبطاقته بجنبه، والمنطوق وحده على الحائط فوقهما بمسافة لا تقلّ عن OFF
  const lw = L.lh * s.ratio, call = film ? '' : s.cta, all = lw + 30 + tagW(s, L.tz, call), x0 = 540 - all / 2, tx = x0 + lw + 30, cx = x0 + lw / 2, cy = L.base - L.lh / 2, ty = film ? cy + 6 : cy, roof = Math.min(L.base - L.lh, ty - tagH(L.tz, call) / 2);
  if (s.say && s.off < 1) { const one = s.kind === 'explainer', say = one ? s.say.replace(/\n/g, ' ') : s.say; o += `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${sign(say, 540, L.wy + L.wh + (one ? 48 : 54), roof - OFF, one ? 960 : 820, L.sz, L.sy, p.ink, .18, one ? 0 : L.sz)}</g>`; }
  if (!s.off) return o + `<ellipse cx="${(x0 + lw * .665).toFixed(1)}" cy="${L.base + 5}" rx="${(lw * .2).toFixed(1)}" ry="5" fill="${p.ink}" opacity=".24"/>` + mark(s, cx, cy, lw, L.lh, !light) + tag(s, L, tx, ty, L.tz, call) + (s.kind === 'story' ? stores(s, 540, L.base + 138, 92) : s.kind === 'poster' ? stores(s, 540, L.base + 120, 70) : '');
  // وفي الختام يصعد الكيس إلى الدرّابة ويأخذ ألوانه، ثم تتوسّط بطاقته تحته
  const q = s.off < .36 ? (s.off / .36) ** 2 : 1, k = b(s.off, .3, .6), g = light ? 1 : e(s.off, .3, .6), v = e(s.off, .44, .5), up = e(cl((1.05 - s.d + s.t) / .5), 0, 1), z = L.wy + L.wh;
  const at: [number, number, number, number] = [lerp(cx, 520, k), lerp(cy, L.wy + L.wh / 2 - 14, k) - 26 * up, lerp(lw, 560, k), lerp(L.lh, 500, k)];
  o += shutter(s, L, q - .085 * up, up, {x: at[0], y: at[1], rx: 420, ry: 350, k: e(s.off, .34, .4)}) + beam(`M60 ${z + 26} H1020 L1240 ${L.base + 130} H-160Z`, WH, .42 * up);
  return o + (g < 1 ? mark(s, ...at, true) : '') + mark(s, ...at, false, g) + tag(s, L, lerp(tx, 540 - tagW(s, 70) / 2, v), lerp(ty, s.app ? 1356 : 1398, v), lerp(L.tz, 70, v)) + stores(s, 540, 1498, 94, cl(v * 2 - 1));
}
/** الدرّابة تنزل على القديم وتُرفع عن الجديد. وإن اختلف لون الحائط يُدهن معها: الجديد ينتشر من خطّ ضربتها، ينزل سريعاً إلى الرصيف
    ويصعد مع قضيبها، والقديم بشعاره وبطاقته يبقى فوق القضيب وتحت خطّ الدهان، فلا يقف جديد على لون قديم. */
const wipe = (prev: string, next: string, k: number, s: Shot) => { const L = lay(s), q = k < .3 ? (k / .3) ** 2 : 1 - ((k - .3) / .7) ** 1.7, wall = (x: string) => /^<rect[^>]*?fill="(#\w{6})"/.exec(x)?.[1]; if (k < .3) return prev + shutter(s, L, q);
  const y = barAt(L, q), y1 = lerp(L.wy + L.wh, L.base, e(k, .3, .2)), top = L.fas + 22; return next + (wall(prev) !== wall(next) ? clip(R(0, top, W, y - top, 0, '#000') + R(0, y1, W, L.base - y1, 0, '#000'), prev) : '') + shutter(s, L, q); };
export default {font: F, compose, wipe, wipeDur: .6} as Skin;
