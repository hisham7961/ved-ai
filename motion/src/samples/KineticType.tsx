/**
 * نموذج ٢ · نص سينمائي — كلمة كلمة بنابض، بلا صورة ولا لقطة.
 * يصلح للجملة التي تحمل المعنى وحدها: وعد العلامة، أو حكم، أو اقتباس.
 * القاعدة العربية هنا: الترتيب من اليمين، والكلمة تدخل من يمينها لا من يسارها.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {Stage, Chrome, WithFont, ar, ACCENT, SOFT} from './shared';

const LINES: {words: string[]; hi?: number}[] = [
  {words: ['كل', 'محادثات', 'عملائك'], hi: 2},
  {words: ['كل', 'قنواتك'], hi: 1},
  {words: ['وكل', 'فريقك'], hi: 1},
  {words: ['في', 'منصة', 'واحدة'], hi: 2},
];

export const KineticType: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  let idx = 0;
  return (
    <WithFont>
      <Stage>
        {/* انجراف بطيء ٢–٣ بكسل: الحبسة تبقى زمن قراءة ولا تصير تجميداً بالبكسل */}
        <AbsoluteFill style={{...ar, alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 26, paddingBottom: 60,
          transform: `translateY(${Math.sin(frame / fps * 0.5 * Math.PI * 2) * 2.5}px)`}}>
          {/* صفّ عادي: الحاوية direction:rtl تقلب ترتيبه مرة واحدة.
              row-reverse معها يقلبه مرتين فتخرج الجملة معكوسة — وهذا ما وقع في
              أول تصيير: «عملائك محادثات كل». ولا يُنذر به أي فحص. */}
          {LINES.map((line, li) => (
            <div key={li} style={{display: 'flex', flexDirection: 'row', gap: 24}}>
              {line.words.map((w, wi) => {
                const delay = idx++ * 9 + 10;   // كان ٤: كان البناء ينتهي دون ثانية ثم يسكن خمساً
                const s = spring({frame: frame - delay, fps, config: {damping: 15, mass: 0.6}});
                const out = interpolate(frame, [fps * 3.5, fps * 4.1], [1, 0],
                  {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
                return (
                  <span key={wi} style={{
                    fontSize: li === 3 ? 104 : 88,
                    color: wi === line.hi ? ACCENT : '#fff',
                    opacity: s * out,
                    transform: `translateX(${(1 - s) * 70}px) scale(${0.86 + s * 0.14})`,
                    display: 'inline-block',
                  }}>{w}</span>
                );
              })}
            </div>
          ))}
        </AbsoluteFill>
        <div style={{...ar, position: 'absolute', top: 96, right: 80, fontSize: 34, color: SOFT}}>
          لنوميا شات
        </div>
      </Stage>
    </WithFont>
  );
};
