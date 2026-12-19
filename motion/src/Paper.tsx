import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

/* «إبراز سطر من وثيقة» — مكيَّف عن `skills/vendor/remotion-mg/skills/article-highlights`
   (Liamrjohnston/remotion-motion-graphics-skill · MIT) وعن `cinematic-camera` منه.

   ما أخذناه من المهارة: ورقة تحريرية بهوامش سخيّة، وتدرّج عناوين صحفي، وقلم
   تحديد مادّي خلف الكلمات لا ضوء أمامها، وكنس يميني يساري متتابع لا كشف دفعة
   واحدة، ودفعة كاميرا بطيئة، وحظر مطلق للنيون والتوهّج والزجاجية.

   ما كيّفناه للعربية: الكنس **من اليمين** لأن القراءة من اليمين، والتفاف
   الإبراز على أكثر من سطر عبر `box-decoration-break: clone` بدل قياس موضع
   الكلمة إطاراً بإطار، والنصّ المقتبس حرفيّ من وثيقة المنتج بمصدره وتاريخ
   رصده — لا عنوان يعيد ما يقوله الصوت، كما تنصّ المهارة. */

export type Beat = {label: string; before: string; mark: string; after: string};
export type PaperPlan = {
  fps: number; frames: number; lang?: string;
  cues: {start: number; end: number}[];
  title: string; source: string; seen: string; beats: Beat[];
};

const PAPER = '#FBF8F3', EDGE = '#DED6C9', INK = '#1B1B18', MUTE = '#7A7266';
const MARKER = '#E9C46A', ROOM = '#EFE9DF';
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
  `C 240 38, 150 29, 86 35 C 44 39, 20 32, 3 36 Z' fill='${MARKER}' opacity='0.62'/></svg>`);

const mark = (w: number, ltr: boolean): React.CSSProperties => ({
  backgroundImage: `url("data:image/svg+xml,${band}")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: ltr ? 'left center' : 'right center',
  backgroundSize: `${w * 100}% 86%`,
  WebkitBoxDecorationBreak: 'clone',
  boxDecorationBreak: 'clone',
  padding: '0 .06em',
});

export const Paper: React.FC<{plan: PaperPlan}> = ({plan}) => {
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

  const body = 72, lead = 1.76;

  return (
    <div style={{width: '100%', height: '100%', background: ROOM, position: 'relative',
                 display: 'flex', alignItems: 'center', justifyContent: 'center',
                 fontFamily: '"IBM Plex Sans Arabic","Cairo",sans-serif'}}>
      {/* شريط علوي: العلامة وعدّ المشاهد — خارج الورقة فلا يُقرأ جزءاً من الاقتباس */}
      <div style={{position: 'absolute', top: 104, left: 86, right: 86, direction: EN(plan) ? 'ltr' : 'rtl',
                   display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                   color: MUTE, fontSize: 32, fontWeight: 600}}>
        <span>{EN(plan) ? 'Lynomia Chat' : 'لنوميا شات'}</span>
        <span style={{direction: 'ltr', color: INK}}>
          {EN(plan) ? String(i + 1).padStart(2, '0') : AR(String(i + 1).padStart(2, '0'))}
          <span style={{opacity: .55}}> / {EN(plan)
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
          fontFamily: '"IBM Plex Sans Arabic","Cairo",sans-serif', color: INK,
        }}>
          <div style={{fontSize: 31, letterSpacing: 1, color: MUTE, fontWeight: 600}}>
            {beat.label}
          </div>
          <div style={{fontSize: 86, fontWeight: 700, lineHeight: 1.24, margin: '26px 0 18px'}}>
            {plan.title}
          </div>
          <div style={{fontSize: 29, color: MUTE, borderBottom: `1px solid ${EDGE}`,
                       paddingBottom: 26, marginBottom: 40}}>
            {plan.source} · {EN(plan) ? `seen ${plan.seen}` : `رُصدت ${seenAr(plan.seen)}`}
          </div>
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center',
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
