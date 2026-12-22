/* هيئة العلامة: كيف يُركّب الإطار حول رسمة المشهد. المشهد يرسم حكايته وحدها، والهيئة تضع
   العنوان والمنطوق والتوقيع والإطار والانتقال وبطاقة الختام. لكل مشروع مستقل هيئة في skins/،
   وعائلة لنوميا تتقاسم هيئة واحدة (توجيه المالك ٢٠٢٦-١٢-٢٢، التفصيل في docs/Identity.md). */
import {W, H, R, T, TL, TR, G, cl, e, fit, lead, width, withFont, type Pal} from './kit';
import {APPLE, PLAY} from './stores';
export type Tone = 'vivid' | 'light' | 'deep';
/** كل ما تحتاجه هيئة لترسم إطاراً واحداً. الأزمنة بالثواني: T من أول الفيلم، وt من أول المشهد. */
export type Shot = {
  kind: 'film' | 'poster' | 'story' | 'explainer'; H: number; /** عرض الإطار حين يكون عريضاً، وفارغ في العمودي (١٠٨٠) */ W?: number; /** ما يُرى من المشهد على المسرح العريض: من x إلى x */ view?: [number, number]; T: number; t: number; d: number; i: number; n: number; last: boolean;
  /** مدى تقدّم الفيلم كله ٠..١ */ k: number;
  en: boolean; tone: Tone; p: Pal; bg: string; ink: string; hi: string;
  title: string;
  /** المنطوق الجاري وتقدّم دخوله، أو سطر الشرح في الصورة. فارغ بين الجمل. */ say: string; sayIn: number;
  /** سطر شرح ثانٍ في الصورة وحدها */ sub: string; /** تنبيه لازم مع المنتج (في الصور وحدها): الهيئة تكتبه داخل <g data-note> بحرف لا يقلّ عن ٣٨، وإلا رُفضت الصورة */ note?: string;
  /** عبوات حقيقية في صورة الشرح: كل واحدة ترسم نفسها، وسطها x وتقف على y بارتفاع h. الهيئة تعطيها مكان البطل */ packs?: {key: string; ratio: number; draw: (x: number, y: number, h: number) => string}[];
  url: string; brand: string; cta: string; /** للمشروع تطبيق على المتجرين: بطاقة الختام تعرض الشارتين (stores). فارغ لمن لا تطبيق له */ app?: string;
  /** الشعار بألوانه لأرضية فاتحة، ونسخته لأرضية قوية، ونسبة عرضه إلى ارتفاعه */ logo: string; logoOn: string; ratio: number;
  /** أعرض ما يُرسم به الشعار وهو حادّ: mark يقف عنده مهما طلبت الهيئة */ wide?: number;
  /** رسمة المشهد جاهزة، وأعلى حبرها وأسفله؛ عرض حبرها ٦٠–١٠٢٠ */ art: string; span: [number, number]; free: boolean; name: string; mark: string; band?: unknown;
  /** خطوات الشرح في الصورة: عنوان الخطوة وسطرها ورسمتها حول الصفر (نصف قطرها نحو ٨٠). وart في صورة الشرح جسمُ التخطيط المشترك جاهزاً من ٠ إلى ١١٦٠ لمن لا يرسم تخطيطه. */
  steps?: {n: string; h: string; s: string; pic: (x: number, y: number, k?: number, r?: number) => string}[]; total?: [string, string];
  /** بطاقة الختام: ٠ قبلها، ثم ترتفع إلى ١ */ off: number; /** المشهد يغادر: ٠ في وقته ثم ١ خلال سدس ثانية */ gone?: number};
export type Skin = {
  /** خطّ العلامة من motion/fonts/faces.mjs، وما يلزم معه */ font: string; more?: string[];
  /** خطّ الكلمات المرسومة داخل المشاهد: خطّ العلامة ما لم يُذكر غيره */ artFont?: string;
  /** ألوان الأرضية لكل نغمة حين تختلف عن لوحة المشروع */ ground?: (p: Pal, tone: Tone) => Partial<{bg: string; ink: string; hi: string}>;
  /** الإطار كاملاً: أرضية وعنوان ونافذة رسم ومنطوق وتوقيع. حين off > 0 ترسم أيضاً بطاقة الختام. */ compose: (s: Shot) => string; /** الإطار العريض 16:9 لمن صُمّم له تركيب عريض: لا يُشتقّ من العمودي */ wide?: (s: Shot) => string; /** غلاف يوتيوب 16:9: لحظة من مشهد وعنوان قصير كبير. focus = مركز الرسمة ومقاسها [x, y, k] */ thumb?: (s: Shot, focus?: [number, number, number]) => string;
  /** مشروعه عربي فقط بقرار المالك: لا نسخة إنجليزية له، فلا يُفحص بها. */ arabic?: boolean;
  /** الانتقال بين مشهدين: k من ٠ إلى ١. بدونه قطع مباشر. */ wipe?: (prev: string, next: string, k: number, s: Shot) => string; wipeDur?: number; /** انتقال يذوب: السابق يبقى حيّاً ونصّه يخرج أولاً */ melt?: boolean};
let n = 0; export const uid = (s: string) => `${s}${(n = (n + 1) % 1e6)}`;
/** يقصّ ما بداخله على شكل. shape عنصر SVG واحد أو أكثر بلا ألوان. */
export const clip = (shape: string, inner: string) => { const id = uid('k'); return `<defs><clipPath id="${id}">${shape}</clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; };
/** المشاهد رُسمت لشاشة ترى من ‎-60 إلى 1140، وما تجاوزهما طرفه مخفيّ عمداً. فإذا صغّرت الهيئةُ الرسمةَ أكثر ظهر ذلك الطرف، وbleed يمدّه بعيداً.
    وما انتهى داخل الشاشة، كخطّ أرض بطرفين أو لوح مظلّة، يبقى كما رُسم. */
const LEFT = -58, RIGHT = 1138;
export const bleed = (art: string, WIDE = 260) => art
  .replace(/(<rect\b[^>]*?\bx=")(-?[\d.]+)("[^>]*?\bwidth=")([\d.]+)(")/g, (m, a, x, b, w, c) => { const z = +x + +w, l = +x <= LEFT && z >= 1080 ? WIDE : 0, r = z >= RIGHT && +x < 880 ? WIDE : 0; return l || r ? a + (+x - l) + b + (+w + l + r) + c : m; })
  // تلّ أو أرض متعرّجة: يكمل مستوياً على ارتفاع طرفيه
  .replace(/\bd="M(-\d+) ([-\d.]+)( [^"MH]*? )(1[01]\d\d|12\d\d)( [-\d.]+) ?V([-\d.]+) ?H\1 ?Z"/g, (_, x, y, mid, x1, y1, z) => `d="M${+x - WIDE} ${y} H${x}${mid}${x1}${y1} H${+x1 + WIDE} V${z} H${+x - WIDE}Z"`)
  .replace(/\bd="([^"]*)"/g, (m, d: string) => { const L = d.match(/M(-[\d.]+) [-\d.]+ ?H(1[01]\d\d)\b/); if (!L || +L[1] > LEFT || +L[2] < RIGHT) return m; return `d="${d.replace(new RegExp(`([MH])${L[1]}(?![\\d.])`, 'g'), (_, k) => k + (+L[1] - WIDE)).replace(new RegExp(`H${L[2]}(?![\\d.])`, 'g'), 'H' + (+L[2] + WIDE))}"`; });
/** يضع رسمة المشهد في صندوق: تُملأ إليه وتُحاذى أسفله (أو وسطه) وتبقى أرضيتها لونها المستوي لأن المشاهد تعتمد عليه. bleed حين يكون الصندوق بعرض الشاشة بلا إطار حوله. */
export const place = (s: Shot, x: number, y: number, w: number, h: number, o: {mid?: boolean; max?: number; pad?: number; bleed?: boolean} = {}) => { const [a, z] = s.span, k = Math.min(o.max ?? 1.2, (w - 2 * (o.pad ?? 0)) / 960, (h - (o.pad ?? 0)) / (z - a)), by = o.mid ? y + h / 2 + (z - a) * k / 2 : y + h; return `<g transform="translate(${(x + w / 2).toFixed(1)} ${by.toFixed(1)}) scale(${k.toFixed(4)}) translate(-540 ${-z})">${o.bleed ? bleed(s.art) : s.art}</g>`; };
/** أسطر نصّ بمحاذاة واحدة، و\n يكسر السطر حيث أراد الكاتب. x حافة البداية أو المركز. enter تقدّم دخول كل سطر.
    lead أقلّ مسافة بين سطرين، وتزيد وحدها إن كان حبرهما يتلامس (gap بالوحدات): يرتفع الأول ويبقى الأخير مكانه، فلا يقترب النصّ مما تحته. */
export const rows = (t: string, o: {x: number; y: number; max: number; z: number; lines?: number; lead?: number; gap?: number; c: string; a?: 'start' | 'middle'; en: boolean; w?: number; enter?: (i: number) => number; rise?: number; font?: string; x2?: string}) => {
  const go = () => { const w = o.w ?? 700, L = t.split('\n'), f = L.length > 1 ? {rows: L, z: Math.min(o.z, ...L.map((r) => o.max / width(r, 100, w) * 100))} : fit(t, o.max, o.z, o.lines ?? 2, w), base = o.lead ?? 1.12, bottom = o.y + (f.rows.length - 1) * base * f.z, side = o.a === 'middle' ? 'center' : o.en ? 'left' : 'right';
    const ys = f.rows.map(() => bottom); for (let i = f.rows.length - 2; i >= 0; i--) ys[i] = ys[i + 1] - lead(f.rows[i], f.rows[i + 1], f.z, side, {base, gap: o.gap, w});
    return {z: f.z, n: f.rows.length, bottom, top: ys[0],
    svg: f.rows.map((r, i) => { const q = o.enter ? o.enter(i) : 1, y = ys[i] + (1 - q) * (o.rise ?? 40), s = o.a === 'middle' ? T(o.x, y, r, f.z, o.c, 'middle', w, o.x2) : (o.en ? TL : TR)(o.x, y, r, f.z, o.c, w, o.x2); return q <= 0 ? '' : q < 1 ? `<g opacity="${q.toFixed(3)}">${s}</g>` : s; }).join('')}; };
  return o.font ? withFont(o.font, go) : go();
};
/** هالة بلون الأرضية حول النصّ: لا تُرى على الأرضية، وتبقي الكلام مقروءاً إن مرّ تحته جزء من الرسمة. */
export const halo = (bg: string, w = 18) => `stroke="${bg}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"`;
/** شعار بارتفاع أو عرض أقصى، مركزه x وy. */
export const mark = (s: Shot, x: number, y: number, mw: number, mh: number, on = false, op = 1) => { const h = Math.min(mh, Math.min(mw, s.wide || mw) / s.ratio), w = h * s.ratio; return `<image href="${on ? s.logoOn : s.logo}" x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"${op < 1 ? ` opacity="${op.toFixed(3)}"` : ''}/>`; };
/** عرض الشارتين معاً عند ارتفاع h: لمن يريد محاذاتهما إلى طرف لا إلى وسط. */
export const storesWide = (h: number) => (APPLE.w / APPLE.h + PLAY.w / PLAY.h + .3) * h;
/** شارتا المتجرين جنباً إلى جنب، وسطهما x وy وارتفاعهما h. تظهران كاملتين معاً ولا يُغيَّر فيهما لون ولا نسبة. */
/** شارة واحدة مركزها x,y لمن يضع شارة على كل جانب: far للثانية باتجاه القراءة، أي Google Play. */
export const badge = (s: Shot, far: boolean, x: number, y: number, h: number) => { if (!s.app) return ''; const b = far ? PLAY : APPLE, k = h / b.h; return `<g transform="translate(${(x - b.w * k / 2).toFixed(1)} ${(y - h / 2).toFixed(1)}) scale(${k.toFixed(4)})">${b[s.en ? 'en' : 'ar']}</g>`; };
export const stores = (s: Shot, x: number, y: number, h: number, op = 1) => { if (!s.app || op <= 0) return ''; const k = s.en ? 'en' : 'ar', a = APPLE.w / APPLE.h * h, g = PLAY.w / PLAY.h * h, gap = h * .3, l = x - (a + g + gap) / 2, put = (b: typeof APPLE, at: number) => `<g transform="translate(${at.toFixed(1)} ${(y - h / 2).toFixed(1)}) scale(${(h / b.h).toFixed(4)})">${b[k]}</g>`;
  return `<g opacity="${op.toFixed(2)}">${put(APPLE, s.en ? l : l + g + gap)}${put(PLAY, s.en ? l + a + gap : l)}</g>`; };
/** دخول العنوان المعتاد: أول مشهد حاضر من أول إطار، وما بعده يصعد سطراً سطراً. */
export const enter = (s: Shot, a = .08, step = .09, dur = .45) => (i: number) => s.kind === 'film' && s.i ? e(s.t, a + i * step, dur) : 1;
export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * cl(k)).toString(16).padStart(2, '0')).join(''); };
const lin = (v: number) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const lum = (h: string) => { const [r, g, b] = hex(h); return .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b); };
/** يصبغ الرسمة على سلّم ألوان العلامة حسب سطوع كل لون، ويترك ما في keep كما هو. مثال: ليل بنفسجي كامل. */
export const grade = (svg: string, ramp: [number, string][], keep: string[] = []) => { const K = new Set(keep.map((x) => x.toUpperCase())), memo = new Map<string, string>(), full = (h: string) => h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h;
  return svg.replace(/(fill|stroke|stop-color)="(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})"/g, (m, a, h) => { const f = full(h).toUpperCase(); if (K.has(f)) return m; let r = memo.get(f);
    if (!r) { const L = Math.sqrt(lum(f)); let i = 0; while (i < ramp.length - 2 && L > ramp[i + 1][0]) i++; const [a0, c0] = ramp[i], [a1, c1] = ramp[i + 1]; r = mix(c0, c1, (L - a0) / Math.max(.001, a1 - a0)); memo.set(f, r); } return `${a}="${r}"`; }); };
/** عدد عشوائي ثابت لخانة: نفسه في كل إطار. */
export const noise = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export {W, H, R, T, TL, TR, G, width, withFont};
