/* «الزاوية»: حرف L من شعار لنوميا مكبّراً حتى يحمل الصفحة. ضلع رأسي على جهة البداية كالجدار، وضلع أفقي كالرفّ
   يقف المشهد عليه ويحمل المنطوق على وجهه. فوق الرفّ لون هادئ واحد، وتحته أبيض وعليه الشعار بألوانه. نهاية الرفّ
   مشطوفة وكتف الجدار مدوّر كما في حرف الشعار نفسه.
   الانتقال: الرفّ يخرج بما عليه ويدخل رفّ المشهد التالي، والجدار يرتفع ثم ينزل فتتركّب الزاوية من جديد.
   الختام: الرفّ مكانه، والجدار يمشي عليه إلى الطرف الآخر فتصير الزاوية حرف L كما يُكتب، والشعار الكبير في حضنه. */
import {theme, R, G, clip, cl, io, lerp, ratio, W, type Shot} from '../theme';

const STEM = 116, AXIS = W - STEM - 40, LEFT = 56, WIDE = AXIS - LEFT;
/** الرفّ في كل شكل: وجهه الأعلى وسماكته، وأعلى الجدار. */
const SHELF = {film: {y: 1184, h: 208, top: 150}, story: {y: 1064, h: 208, top: 150}, poster: {y: 850, h: 176, top: 64}, explainer: {y: 1024, h: 132, top: 64}};
const n = (v: number) => v.toFixed(1);

/** الجدار: من x بعرض w، وكتفه وكعبه مدوّران كحرف الشعار. m من ٠ والجدار على اليمين إلى ١ وهو على اليسار، فينتقل التدوير معه. */
const stem = (x: number, y: number, w: number, y2: number, m: number, c: string) => { const a = 72 * (1 - m), b = 72 * m, d = 96 * m, e = 96 * (1 - m);
  return `<path d="M${n(x + a)} ${n(y)}H${n(x + w - b)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + b)}V${n(y2 - e)}Q${n(x + w)} ${n(y2)} ${n(x + w - e)} ${n(y2)}H${n(x + d)}Q${n(x)} ${n(y2)} ${n(x)} ${n(y2 - d)}V${n(y + a)}Q${n(x)} ${n(y)} ${n(x + a)} ${n(y)}Z" fill="${c}"/>`; };
/** الرفّ بين l وr، وcl وcr شطف طرفيه: الوجه الأعلى أقصر من الأسفل. */
const shelf = (l: number, r: number, y: number, h: number, sl: number, sr: number, c: string) => `<path d="M${n(l + sl)} ${n(y)}H${n(r - sr)}L${n(r)} ${n(y + h)}H${n(l)}Z" fill="${c}"/>`;
const lift = (s: Shot, h: number) => h ? h + 40 : 0;

export default theme({
  font: 'Plex',
  wipeDur: .64,
  look: (p, _tone, plate) => { const zone = plate?.bg ?? '#FFFFFF', arm = ratio(p.vivid, zone) < 1.3 ? p.deep : p.vivid; return {bg: p.light, ink: p.ink, hi: ratio(p.vivid, p.light) >= 4.5 ? p.vivid : p.ink, zone, arm}; },

  page: (s, L, size) => {
    const f = SHELF[s.kind], under = L.zone, in0 = s.H > 1500 ? 132 : LEFT + 40, say = {x: in0, w: AXIS - in0, under: L.arm};   // الكلام لا يبلغ الشطف ولا أزرار المنصّة
    if (s.kind === 'explainer') return {
      title: {x: LEFT, y: 64, w: WIDE, h: 196, z: 116},
      steps: {x: LEFT, y: 300, w: WIDE, h: f.y - 340, way: s.packs?.length ? ['rows', 'grid'] : ['rows'], gap: 28, nz: 1.3},
      say: {...say, y: f.y + 16, h: f.h - 32, z: 46},
      logo: {x: AXIS - 260, y: 1180, w: 260, h: 114, under},
      url: {x: LEFT, y: 1211, w: 560, h: 52, z: 42, a: 'end', under},
    };
    const film = s.kind === 'film', tall = s.H > 1500, warn = {w: WIDE, z: 42, least: 38, lines: 4}, up = lift(s, s.note ? size(s.note, warn, 'soft').h : 0), y = f.y - up, low = f.y + f.h, top = tall ? 504 : 344;
    return {
      title: {x: LEFT, y: f.top + (tall ? 10 : 0), w: WIDE, h: tall ? 280 : 216, z: tall ? 158 : 132},
      art: {x: LEFT, y: top, w: WIDE, h: y - top, spill: [24, 0]},
      say: {...say, y: y + 41, h: f.h - (tall ? 66 : 60), z: tall ? 60 : 46},
      ...(up ? {note: {...warn, x: LEFT, y: low - up + 28, h: up - 28, v: 'top' as const, under}} : {}),
      logo: film ? {x: AXIS - 340, y: low + 36, w: 340, h: 152, under} : {x: AXIS - 280, y: low + 48, w: 280, h: 216, under},
      ...(film ? {} : {
        url: {x: LEFT, y: low + 64, w: 560, h: 60, z: 48, a: 'end' as const, under},
        stores: {x: LEFT, y: low + 172, w: 560, h: 86, a: 'end' as const},
      }),
    };
  },

  // الأبيض يبدأ من وجه الرفّ نفسه، فلا يبقى مثلّث ملوّن عند الشطف ولا عند الكعب. وفوقه الجدار وحده، فيمرّ المشهد من ورائه
  back: (s, L, g) => { const f = SHELF[s.kind], y = g.art?.floor ?? f.y; return R(0, y, W, s.H, 0, L.zone) + (s.off ? '' : shelf(0, W - STEM + 1, y, f.h, 64, 0, L.arm)); },
  over: (s, L, g) => { const f = SHELF[s.kind], y = g.art?.floor ?? f.y; return s.off ? '' : stem(W - STEM, f.top, STEM, y + f.h, 0, L.arm); },
  enter: (s, i) => { const q = io(s.t, .22 + i * .08, .46); return {o: q, x: 0, y: 0}; },

  sign: (s, L) => { const x = s.en ? 150 : 260, w = AXIS - 260, box = {x: s.en ? AXIS - 100 - w : x, w, under: L.zone};
    return {
      logo: {...box, y: 300, h: 460},
      cta: {...box, y: 880, h: 240, z: 148, lines: 2, v: 'bottom'},
      url: {...box, y: 1208, h: 160, z: 72, under: L.arm, at: .66},
      stores: {...box, y: 1448, h: 104},
    }; },
  // الجدار يمشي ويطوي الرفّ معه ووراءه الصفحة بيضاء، فيصعد الشعار على أبيض دائماً، ثم يمتدّ الرفّ من كعب الجدار فتكتمل L.
  // وفي الإنجليزية الجدار في جهته أصلاً، فيرتفع الأبيض ويغطّي الرفّ القديم. والجدار بإيقاع الشعار نفسه فتبقى المسافة بينهما
  signBack: (s, L) => { const f = SHELF.film, en = s.en, y2 = f.y + f.h, off = s.off, walk = 1 - (1 - cl(off / .46)) ** 3, grow = 1 - (1 - cl((off - .42) / .36)) ** 3;
    const go = en ? io(off, .06, .72) : walk, w = lerp(STEM, 164, go), x = lerp(W - STEM, en ? W - 220 : 56, go), wall = stem(x, lerp(f.top, 200, go), w, y2, en ? 0 : walk, L.arm);
    const old = en ? shelf(0, x + w / 2, f.y, f.h, 64, 0, L.arm) + R(0, lerp(y2, 0, walk), W, s.H, 0, L.zone) : shelf(0, x + w / 2, f.y, f.h, 64, 0, L.arm) + R(x + w / 2, 0, W, s.H, 0, L.zone);
    const page = walk < 1 ? R(0, f.y, W, s.H, 0, L.zone) + old : R(0, 0, W, s.H, 0, L.zone), foot = en ? shelf(lerp(x + 64, 40, grow), x + w / 2, f.y, f.h, 64, 0, L.arm) : shelf(x + 104, lerp(x + w - 64, W - 40, grow), f.y, f.h, 0, 64, L.arm);
    return page + (grow > 0 ? foot : '') + wall; },

  wipe: (a, b, k, s, L) => { const q = io(k, 0, 1), d = s.en ? 1 : -1, page = (v: string) => clip(`<rect x="0" y="0" width="${W}" height="${s.H}"/>`, v), up = 1 - Math.abs(2 * k - 1), wall = -1400 * up * up * (3 - 2 * up), fade = (v: string, o: number) => o <= 0 ? '' : `<g opacity="${cl(o).toFixed(3)}">${v}</g>`;
    return b.base + R(0, SHELF.film.y, W, s.H, 0, L.zone) + G(d * W * q, 0, page(a.back + a.art + a.say)) + G(d * W * (q - 1), 0, page(b.back + b.art + b.say)) + G(0, wall, k < .5 ? a.over : b.over) + fade(a.title, 1 - k * 3.4) + b.title + b.logo; },
});
