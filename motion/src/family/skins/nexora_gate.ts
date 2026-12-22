/* نكسورا أو بي · «البوّابة»: لوحان كحليّان، وبينهما فتحة مضيئة يقف فيها المشهد. العنوان على الأعلى، والكلام والشعار على الأسفل.
   حافتا اللوحين درجة واحدة بميل طيّة حرف N (٣٣ درجة)، فإذا انغلقا ركبت الحافة على الحافة.
   الانتقال: ينغلقان على مشهد وينفتحان على الذي يليه. والختام: ينغلقان، ويجلس الشعار في الطيّة حيث التقيا. */
import {theme, cl, io, lerp, mix, D, W, type Shot, type Parts} from '../theme';

/** نزول المشهد حتى يقف خطّ أرضه على العتبة، ويملأ شريطُ أرضه ما تنزله الدرجة فلا يبقى تحته خيط فاتح. */
const SIT = 12;
/** ميل طيّة الشعار، وسماكة عتبة اللوح الأسفل، ومكان التقاء اللوحين في الختام. */
const TAN = .65, SILL = 12, MEET = 600, WH = '#FFFFFF';
/** الفتحة في كل شكل: حافتها العليا والسفلى من جهة اليسار، ونزول الدرجة إلى اليمين. */
const GATE = {film: {a: 452, f: 1188, st: 52}, story: {a: 440, f: 1116, st: 52}, poster: {a: 312, f: 888, st: 52}, explainer: {a: 300, f: 1076, st: 52}};
type P = [number, number];
/** حافة لوح عند y كما تُرى على الشاشة: الميل ميل الحرف فلا ينعكس في الإنجليزية. flip للصفحة التي سيعكسها الشاسيه. */
const edge = (y: number, st: number, flip = false): P[] => { const r = st / TAN / 2, e: P[] = [[-4, y], [W / 2 - r, y], [W / 2 + r, y + st], [W + 4, y + st]]; return flip ? e.map(([x, v]): P => [W - x, v]) : e; };
const path = (p: P[]) => 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
/** ما بين حافتين. */
const band = (y0: number, y1: number, st: number, flip = false) => path([...edge(y0, st, flip), ...edge(y1, st, flip).reverse()]);
/** اللوحان وقد تقدّما نحو y بمقدار q: ما زاد منهما على مكانهما وحده، والعتبة تركب مع الأسفل. */
const shut = (s: Shot, q: number, y: number, ink: string, sill: string, flip = false) => { const {a, f, st} = GATE[s.kind], low = lerp(f, y, q); return (q > .001 ? D(band(a - 8, lerp(a, y, q), st, flip), ink) + D(band(low, f + SILL + 2, st, flip), ink) : '') + D(band(low, low + SILL, st, flip), sill); };

export default theme({
  font: 'Alexandria',
  wipeDur: .64,
  // الصفحة كحليّ الشعار الرسمي دائماً. والنغمة العميقة بترولي ليلي، فالمشاهد ترسم بالكحلي
  look: (p, tone, plate) => ({page: plate?.bg ?? p.ink, sill: tone === 'vivid' ? p.light : p.vivid, ...(tone === 'deep' ? {bg: mix(p.ink, p.vivid, .34)} : {})}),

  page: (s, L, size) => {
    const tall = s.H > 1500, right = tall ? 950 : 1016, left = W - right, w = right - left, {a, f, st} = GATE[s.kind], url = {c: L.p.soft};
    if (s.kind === 'explainer') return {
      title: {x: left, y: 56, w, h: a - 56 - 36, z: 120, c: WH, v: 'mid'},
      steps: {x: left, y: a + st + 32, w, h: f - a - st - 64, way: ['grid', 'rows'], gap: 28, nz: 1.6, under: L.bg},
      say: {x: left + 250, y: f + st + 34, w: w - 250, h: 60, z: 46, lines: 1, c: WH},
      url: {x: left + 250, y: f + st + 102, w: w - 250, h: 50, z: 42, ...url},
      logo: {x: left, y: f + 88, w: 240, h: 128, a: 'end'}, note: {under: L.bg}, total: {under: L.bg},
    };
    const under = f + st + SILL, note = s.note ? size(s.note, {w, z: 42, least: 38, lines: 4}, 'soft').h + 24 : 0, art = a + st + 28;
    return {
      title: {x: left, y: tall ? 154 : 56, w, h: a - (tall ? 154 : 56) - 40, z: tall ? 150 : 128, c: WH, v: 'bottom'},
      art: {x: 60, y: art, w: 960, h: f - art - (note || -SIT), clip: band(a, f + 1, st, s.en)},
      ...(note ? {note: {x: left, y: f - note + 12, w, h: note - 24, z: 42, least: 38, lines: 4, under: L.bg}} : {}),
      say: {x: left, y: under + 24, w, h: tall ? 136 : 112, z: tall ? 56 : 46, v: 'top', c: WH},
      ...(s.kind === 'film' ? {logo: {x: left, y: 1464, w: 340, h: 114, a: 'end'}} : {
        logo: {x: left, y: under + (tall ? 216 : 192), w: 220, h: tall ? 152 : 144, a: 'end'},
        url: {x: left + 320, y: under + (tall ? 216 : 184), w: w - 320, h: 50, z: 42, ...url},
        stores: {x: left + 230, y: under + (tall ? 280 : 248), w: w - 230, h: 88},
      }),
    };
  },

  // الفتحة وحدها، بلون مستوٍ
  back: (s, L) => { const {a, f, st} = GATE[s.kind]; return D(band(a, f + 1, st, s.en), L.bg); },
  over: (s, L) => s.off ? '' : shut(s, 0, 0, L.page, L.sill, s.en),
  enter: (s, i) => { const q = io(s.t, .3 + i * .08, .4); return {o: q, y: (1 - q) * 44}; },

  sign: (s, L) => { const x = 130, w = 820; return {
    logo: {x, y: MEET - 190, w, h: 380, a: 'middle'},
    cta: {x, y: 900, w, h: 140, z: 104, a: 'middle', v: 'mid', c: WH},
    url: {x, y: 1086, w, h: 80, z: 62, a: 'middle', c: L.p.soft},
    stores: {x, y: 1240, w, h: 108, a: 'middle'}}; },
  // ينغلقان قبل أن يصل الشعار، ثم ينفتح لخطّ الالتقاء مكانُه: جهة بيضاء وجهة فيروزية كشريطي الحرف
  signBack: (s, L) => { const {st} = GATE.film, y = MEET - st / 2, q = io(s.off, 0, .34), o = io(s.off, .3, .2), m = s.en, half = (Math.min(820, 380 * s.ratio) / 2 + 60) * o, w = W / 2 - half, line = (left: boolean) => D(`M${left !== m ? 0 : W - w} ${left ? y : y + st}h${w}v${SILL}h${-w}Z`, left ? WH : L.p.vivid);
    return o > .4 ? D(band(GATE.film.a - 8, GATE.film.f + SILL + 2, st, m), L.page) + line(true) + line(false) : shut(s, q, y, L.page, L.sill, m); },

  wipe: (a: Parts, b: Parts, k, s, L) => { const {a: up, f} = GATE.film, q = k < .5 ? io(k, 0, .46) : 1 - io(k, .54, .46), now = k < .5 ? a : b, at = (v: string, o: number) => o <= 0 ? '' : `<g opacity="${cl(o).toFixed(3)}">${v}</g>`;
    return now.base + now.back + now.art + shut(s, q, (up + f) / 2, L.page, L.sill) + at(a.title, 1 - k * 3.4) + b.title.repeat(k < .4 ? 0 : 1) + at(a.say, 1 - k * 3.4) + at(b.say, k * 2.4 - 1.4) + b.logo; },
});
