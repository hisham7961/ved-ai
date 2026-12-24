import React from 'react';
import {continueRender, delayRender, interpolate, spring, staticFile,
        useCurrentFrame, useVideoConfig} from 'remotion';

/* «إبراز سطر من وثيقة» — مكيَّف عن `skills/vendor/remotion-mg/skills/article-highlights`
   (Liamrjohnston/remotion-motion-graphics-skill · MIT) وعن `cinematic-camera` منه.

   ما أخذناه من المهارة: ورقة تحريرية بهوامش سخيّة، وتدرّج عناوين صحفي، وقلم
   تحديد مادّي خلف الكلمات لا ضوء أمامها، وكنس يميني يساري متتابع لا كشف دفعة
   واحدة، ودفعة كاميرا بطيئة، وحظر مطلق للنيون والتوهّج والزجاجية.

   ما كيّفناه للعربية: الكنس **من اليمين** لأن القراءة من اليمين، والتفاف
   الإبراز على أكثر من سطر عبر `box-decoration-break: clone` بدل قياس موضع
   الكلمة إطاراً بإطار، والنصّ المقتبس حرفيّ من وثيقة المنتج بمصدره وتاريخ
   رصده — لا عنوان يعيد ما يقوله الصوت، كما تنصّ المهارة. */

/** مصدر لكل اقتباس، لا مصدر واحد للفيديو: شرحٌ يقتبس وثيقتين (زد وسلة مثلاً)
 *  يضع الاقتباس الثاني تحت ترويسة الأول إن بقي المصدر على مستوى الخطة، وهذا
 *  نسبةُ قولٍ إلى غير قائله. فـ`source` و`seen` و`title` تُكتب على المقطع عند
 *  اختلافه، وترجع إلى قيم الخطة حين تُترك. */
export type Beat = {
  label: string; before: string; mark: string; after: string;
  title?: string; source?: string; seen?: string;
  /** اتجاه المتن لهذا المقتطف وحده. فيديو عربي قد يقتبس مصدراً إنجليزياً
   *  حرفياً، وRTL على نصٍّ لاتيني يدفع نقطته إلى أول السطر («.Platform»).
   *  الاتجاه يتبع لغة **الاقتباس**، لا لغة الفيديو. */
  dir?: 'rtl' | 'ltr';
};
export type PaperPlan = {
  fps: number; frames: number; lang?: string; brand?: string;
  cues: {start: number; end: number}[];
  title: string; source: string; seen: string; beats: Beat[];
};

/* ألوان العلامة من `STYLE.md` لا من المهارة المستوردة. لوحة المهارة كانت
   كريمية/خردلية — هوية تحريرية أمريكية لا هويتنا. حكم المالك ٢٠٢٦-١٢-١٩:
   «الهويه البصريه الوان و و و مختلف عن المشروع».
   النِّسَب الإرشادية: أبيض/فاتح ٥٥٪ · كحلي ٢٢٪ · لون التأكيد ١٥٪ · أزرق للباقي.
   ولون المشروع **للتأكيد واللمسات لا لملء المساحات** — فهو في القلم والتسمية
   والعدّاد، لا في خلفية ولا في مساحة. */
const ROOM = '#E9EEF7';    // فاتح — الخلفية (أعمق قليلاً لتنفصل الورقة على الهاتف)
const PAPER = '#FFFFFF';   // فاتح — الورقة
const EDGE = '#E2E8F2';    // رمادي مؤسسي
const INK = '#0A1733';     // كحلي — النصّ
const MUTE = '#6B7A99';    // رمادي أزرق — الثانوي
const ACCENT = '#DB2777';  // لون المشروع الوحيد
const BLUE = '#2F6FE4';    // أزرق المؤسسة
const AR_FONT = '"IBM Plex Sans Arabic", sans-serif';
const EN_FONT = '"Manrope", sans-serif';
const EN = (p: {lang?: string}) => (p.lang ?? 'ar') !== 'ar';
const AR = (s: string) => s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
/* التاريخ ١٩-١٢-٢٠٢٦ انقلب بصريّاً داخل فقرة RTL فقُرئ ٢٠٢٦-١٢-١٩ مقلوباً:
   يُكتب بالكلمات فلا يبقى ترتيبُه رهنَ اتجاه الفقرة. */
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو',
                'أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const seenAr = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return AR(`${d} ${MONTHS[m - 1]} ${y}`);
};

/* قلم تحديد غير منتظم: حافّة متموّجة قليلاً. المستطيل المتدرّج المثالي ممنوع
   في المهارة لأنه يبدو ضوءاً لا حبراً. */
const band = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='40' preserveAspectRatio='none'>` +
  `<path d='M2 9 C 60 4, 140 12, 210 6 C 258 2, 282 8, 298 5 L 297 33 ` +
  `C 240 38, 150 29, 86 35 C 44 39, 20 32, 3 36 Z' fill='${ACCENT}' opacity='0.22'/></svg>`);

const mark = (w: number, ltr: boolean): React.CSSProperties => ({
  backgroundImage: `url("data:image/svg+xml,${band}")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: ltr ? 'left center' : 'right center',
  backgroundSize: `${w * 100}% 86%`,
  WebkitBoxDecorationBreak: 'clone',
  boxDecorationBreak: 'clone',
  padding: '0 .06em',
});

/* Manrope بديل اللاتينية الذي تسمّيه الهوية نفسها (Satoshi غير متاح بترخيص
   مفتوح هنا). يُحمَّل من أصول المشروع لا من الشبكة وقت التصيير. */
const useBrandFont = () => {
  const [ready, setReady] = React.useState(false);
  const [hold] = React.useState(() => delayRender('Loading Manrope'));
  React.useEffect(() => {
    const face = new FontFace('Manrope', `url(${JSON.stringify(staticFile('fonts/Manrope.woff2'))})`,
                              {weight: '200 800'});
    face.load().then((f) => {
      document.fonts.add(f);
      return document.fonts.ready;
    }).then(() => setReady(true)).catch(() => setReady(true));
  }, []);
  React.useEffect(() => { if (ready) continueRender(hold); }, [ready, hold]);
  return ready;
};

export const Paper: React.FC<{plan: PaperPlan}> = ({plan}) => {
  const ready = useBrandFont();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  let i = 0;
  for (let k = 0; k < plan.cues.length; k++) if (t >= plan.cues[k].start) i = k;
  const beat = plan.beats[i];
  const start = plan.cues[i].start;
  const local = t - start;

  /* تركيز بصري في أول المشهد — بؤرة عدسة لا توهّج. */
  const focus = interpolate(local, [0, 0.42], [7, 0], {extrapolateRight: 'clamp'});
  const rise = spring({frame: Math.max(0, frame - start * fps), fps, config: {damping: 200}});

  /* القلم يبدأ **بعد** استقرار البؤرة، ويُكنس من اليمين. */
  const swipe = interpolate(local, [0.55, 1.5], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  /* دفعة كاميرا بطيئة على امتداد الفيديو كله — لا جمود ولا قفز. */
  const push = interpolate(frame, [0, plan.frames], [1, 1.045]);
  const tilt = interpolate(frame, [0, plan.frames], [0.5, -0.4]);

  /* حجم المتن محسوب من المساحة الباقية، لا سلّماً ثابتاً.
     السلّم القديم (٥٦ لِما فوق ٢١٠ حرفاً) يقيس المقتطف وحده ويتجاهل
     الترويسة، فمقتطفٌ متوسّط تحت عنوان من سطرين ومصدر من سطرين فاض خارج
     الورقة وقُطعت آخر كلمة. والعلاج أن تُحسب الأسطر: عرض المتن ٨٢٠ بكسل،
     ومتوسّط تقدّم الحرف العربي نحو ٠٫٤٨ من حجمه (و٠٫٥٢ للاتيني الأعرض)،
     فعدد الحروف في السطر معلوم، ومنه ارتفاع الكتلة. يُجرَّب ٧٢ نزولاً
     حتى يدخل، وأدناه ٤٠ — وما دونه مقتطفٌ طويل يُقصّ في الخطة لا هنا. */
  const chars = (beat.before + beat.mark + beat.after).length;
  const headLines = Math.ceil((beat.title ?? plan.title).length / 24)
                  + Math.ceil(((beat.source ?? plan.source).length + 18) / 46);
  const ROOM_H = 1156 - 96 - 104 - headLines * 74 - 70;
  const advance = EN(plan) ? 0.52 : 0.48;
  let body = 72, lead = 1.76;
  for (const size of [72, 67, 62, 56, 50, 45, 40]) {
    body = size;
    lead = size > 62 ? 1.76 : 1.66;
    const perLine = Math.max(1, Math.floor(820 / (size * advance)));
    if (Math.ceil(chars / perLine) * size * lead <= ROOM_H) break;
  }
  if (!ready) return null;

  return (
    <div style={{width: '100%', height: '100%', background: ROOM, position: 'relative',
                 display: 'flex', alignItems: 'center', justifyContent: 'center',
                 fontFamily: EN(plan) ? EN_FONT : AR_FONT}}>
      {/* شريط علوي: العلامة وعدّ المشاهد — خارج الورقة فلا يُقرأ جزءاً من الاقتباس */}
      <div style={{position: 'absolute', top: 104, left: 86, right: 86, direction: EN(plan) ? 'ltr' : 'rtl',
                   display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                   color: MUTE, fontSize: 32, fontWeight: 600}}>
        <span>{plan.brand ?? (EN(plan) ? 'Lynomia Chat' : 'لنوميا شات')}</span>
        {/* **فخّ ثنائي الاتجاه مرصود ٢٠٢٦-١٢-٢١ في `Proof.tsx` ومنه هنا:**
            الرقم العربي-الهندي صنفُه AN، والمحايد بين رقمين يأخذ حكم R، فتُعرض
            «٠١ / ٠٦» مقلوبةً «٠٦ / ٠١» ولو كان الاتجاه ltr. والعزل على الحاوية
            وحدها لا يكفي — كل جزء يُعزل بنفسه. (ظهر في `zatca-threshold-37`.) */}
        <span style={{display: 'flex', gap: 10, direction: 'ltr', fontWeight: 700}}>
          <span style={{unicodeBidi: 'isolate', color: ACCENT}}>
            {EN(plan) ? String(i + 1).padStart(2, '0') : AR(String(i + 1).padStart(2, '0'))}
          </span>
          <span style={{unicodeBidi: 'isolate', opacity: .55}}>/</span>
          <span style={{unicodeBidi: 'isolate', opacity: .55}}>{EN(plan)
            ? String(plan.beats.length).padStart(2, '0')
            : AR(String(plan.beats.length).padStart(2, '0'))}</span>
        </span>
      </div>
      {/* حُذف شريط التقدّم: الورقة أطول ممّا قدّرت فغطّته، وعدّاد المشاهد
          أعلى الإطار يؤدّي الغرض نفسه. والمهارة تنصّ على إسقاط الزخرفة
          غير الضرورية حين لا تُقرأ في مقاس الوجهة. */}
      <div style={{transform: `scale(${push}) rotate(${tilt}deg)`, transformOrigin: '50% 46%'}}>
        <div style={{
          width: 988, minHeight: 1156, background: PAPER, border: `1px solid ${EDGE}`, borderRadius: 10,
          boxShadow: '0 26px 60px rgba(40,34,24,.14), 0 3px 10px rgba(40,34,24,.08)',
          padding: '96px 84px 104px', direction: EN(plan) ? 'ltr' : 'rtl', display: 'flex', flexDirection: 'column',
          fontFamily: EN(plan) ? EN_FONT : AR_FONT, color: INK,
        }}>
          <div style={{fontSize: 31, letterSpacing: 1, color: MUTE, fontWeight: 600}}>
            {beat.label}
          </div>
          <div style={{fontSize: 86, fontWeight: 700, lineHeight: 1.24, margin: '26px 0 18px'}}>
            {beat.title ?? plan.title}
          </div>
          <div style={{fontSize: 29, color: MUTE, borderBottom: `2px solid ${BLUE}33`,
                       paddingBottom: 26, marginBottom: 40}}>
            {beat.source ?? plan.source} · {EN(plan)
              ? `seen ${beat.seen ?? plan.seen}`
              : `رُصدت ${seenAr(beat.seen ?? plan.seen)}`}
          </div>
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center',
            direction: beat.dir ?? (EN(plan) ? 'ltr' : 'rtl'),
            fontFamily: (beat.dir ?? (EN(plan) ? 'ltr' : 'rtl')) === 'ltr' ? EN_FONT : AR_FONT,
            textAlign: (beat.dir ?? (EN(plan) ? 'ltr' : 'rtl')) === 'ltr' ? 'left' : 'right',
            fontSize: body, lineHeight: lead, fontWeight: 500,
            filter: focus > 0.05 ? `blur(${focus}px)` : 'none',
            opacity: interpolate(rise, [0, 1], [0.35, 1]),
          }}>
            <div>
              {beat.before}
              <span style={mark(swipe, EN(plan))}>{beat.mark}</span>
              {beat.after}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
