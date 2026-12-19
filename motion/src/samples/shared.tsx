/**
 * أساس مشترك لنماذج الأشكال — تجربة قدرات لا إنتاج.
 *
 * القيد المطلق في كل نموذج: هذا **رسم توضيحي** ولا يُعرض أبداً كأنه شاشة المنتج،
 * ولا شخصية فيه تمثّل إنساناً حقيقياً. وكل ادعاء عن المنتج يبقى محتاجاً دليله منه.
 */
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender, cancelRender} from 'remotion';

export const INK = '#0A1733';
export const ACCENT = '#DB2777';
export const SOFT = '#8892B0';
export const WARM = '#F2B705';

export async function loadStudioFont() {
  const face = new FontFace('Studio', `url(${JSON.stringify(staticFile('font.ttf'))})`, {weight: '700'});
  document.fonts.add(await face.load());
  await document.fonts.ready;
}

/** يحجز التصيير حتى يجهز الخط: العربية بخط بديل تخرج مكسورة وبلا إنذار. */
export const WithFont: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ready, setReady] = React.useState(false);
  const [hold] = React.useState(() => delayRender('تحميل خط العلامة'));
  React.useEffect(() => {
    loadStudioFont().then(() => setReady(true)).catch(cancelRender);
  }, []);
  React.useEffect(() => {
    if (ready) continueRender(hold);
  }, [ready, hold]);
  if (!ready) return null;
  return <>{children}</>;
};

export const ar: React.CSSProperties = {
  fontFamily: 'Studio, sans-serif',
  direction: 'rtl',
  unicodeBidi: 'isolate',
  fontWeight: 700,
  color: '#fff',
};

/** الهيكل الثابت: العلامة أعلى اليمين، وحبّة التسمية فوق هامش ٣٤٠ بكسل.
 *  لا وسم تطوير في الزاوية: خبير الفيديو رصد أن «٣د» تُقرأ ملتبسة لترتيب
 *  ثنائي الاتجاه في سلسلة رقم+حرف، وأن الوسوم الأربعة لا تُشحن أصلاً. */
export const Chrome: React.FC<{caption: string}> = ({caption}) => (
  <>
    <div style={{...ar, position: 'absolute', top: 96, right: 80, fontSize: 34, color: SOFT}}>
      لنوميا شات
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 340, display: 'flex',
      justifyContent: 'center'}}>
      <div style={{...ar, background: '#060B1Cee', borderRadius: 34, padding: '26px 46px',
        fontSize: 52, maxWidth: 880, textAlign: 'center', lineHeight: 1.35}}>{caption}</div>
    </div>
  </>
);

export const Stage: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{backgroundColor: INK, overflow: 'hidden'}}>
    <AbsoluteFill style={{background:
      `radial-gradient(ellipse 70% 50% at 50% 42%, ${ACCENT}26, transparent 78%)`}} />
    {children}
  </AbsoluteFill>
);

export type Cue = {start: number; end: number};

/**
 * الهيكل المشترك لكل شكل مقاد بالتوقيت: العلامة، وعدّاد المشاهد، وحبّة التسمية،
 * وشريط التقدّم. المواضع هنا **مقيسة لا مقدّرة**: عند `bottom: 300` نزل الشريط
 * إلى y=١٦١٩، أي تحت حدّ ١٥٨٠ بتسعة وثلاثين بكسلاً، وأمسكه `check_frames.py`
 * في اثني عشر إطاراً. فاستُخرج الهيكل إلى هنا كي لا يُعاد كسره في كل شكل جديد.
 */
export const AR_DIGITS = (n: number) =>
  String(n).padStart(2, '0').replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

/** النسخة الإنجليزية تحمل اسم العلامة بحروف لاتينية وأرقاماً لاتينية واتجاه LTR.
 *  أول تصيير إنجليزي خرج باسم عربي وأرقام عربية-هندية: الهيكل لا يعرف لغته. */
export const digits = (n: number, lang: string) =>
  lang === 'en' ? String(n).padStart(2, '0') : AR_DIGITS(n);
export const BRAND = {ar: 'لنوميا شات', en: 'Lynomia Chat'} as const;

export const Frame: React.FC<{cues: Cue[]; captions: string[]; i: number; lang?: string}> =
  ({cues, captions, i, lang = 'ar'}) => (
  <>
    <div style={{...ar, direction: lang === 'en' ? 'ltr' : 'rtl',
      position: 'absolute', top: 96, right: 80, fontSize: 34, color: SOFT}}>
      {lang === 'en' ? BRAND.en : BRAND.ar}
    </div>
    <div style={{...ar, direction: 'ltr', position: 'absolute', top: 96, left: 80,
      fontSize: 36, color: ACCENT}}>
      {digits(i + 1, lang)}
      <span style={{fontSize: 26, color: SOFT}}> / {digits(cues.length, lang)}</span>
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 440, display: 'flex',
      justifyContent: 'center'}}>
      <div style={{...ar, direction: lang === 'en' ? 'ltr' : 'rtl',
        background: '#060B1Cee', borderRadius: 34, padding: '26px 46px',
        fontSize: captions[i].length > 30 ? 46 : 54, maxWidth: 900, textAlign: 'center',
        lineHeight: 1.35}}>{captions[i]}</div>
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 356, display: 'flex',
      justifyContent: 'center', gap: 14}}>
      {cues.map((_, k) => (
        <div key={k} style={{width: 108, height: 8, borderRadius: 4,
          background: k <= i ? ACCENT : '#3C4870'}} />
      ))}
    </div>
  </>
);

/** المشهد الجاري من التوقيت المقاس، لا من عدّاد الإطارات. */
export const sceneAt = (cues: Cue[], t: number) => {
  const i = cues.findIndex((c, k) => t < c.end || k === cues.length - 1);
  return Math.max(0, i);
};
