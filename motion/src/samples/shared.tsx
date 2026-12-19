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

/** الهيكل الثابت: العلامة أعلى اليمين، وحبّة التسمية فوق هامش ٣٤٠ بكسل. */
export const Chrome: React.FC<{caption: string; tag: string}> = ({caption, tag}) => (
  <>
    <div style={{...ar, position: 'absolute', top: 96, right: 80, fontSize: 34, color: SOFT}}>
      لنوميا شات
    </div>
    <div style={{...ar, position: 'absolute', top: 96, left: 80, fontSize: 30, color: ACCENT,
      letterSpacing: 1}}>{tag}</div>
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
