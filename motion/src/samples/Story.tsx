/**
 * نموذج ٤ · قصة بصرية — ثلاثة فصول وانتقالات سينمائية.
 * يصلح لرحلة: مشكلة ثم تحوّل ثم نتيجة. الصورة فيه مجرّدة، فلا تُقرأ كشاشة منتج.
 * الانتقالات من @remotion/transitions (ترخيص Remotion، الأهلية مؤكَّدة).
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {wipe} from '@remotion/transitions/wipe';
import {fade} from '@remotion/transitions/fade';
import {Stage, WithFont, ar, ACCENT, SOFT, WARM} from './shared';

const Title: React.FC<{big: string; small: string; color?: string}> =
  ({big, small, color = '#fff'}) => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, 18], [34, 0],
    {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const o = interpolate(frame, [0, 14], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{...ar, alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', gap: 28, transform: `translateY(${rise}px)`, opacity: o}}>
      <div style={{fontSize: 92, color, textAlign: 'center', maxWidth: 900, lineHeight: 1.25}}>
        {big}
      </div>
      <div style={{fontSize: 44, color: SOFT, textAlign: 'center', maxWidth: 820}}>{small}</div>
    </AbsoluteFill>
  );
};

/** فصل ١: نقاط مبعثرة تهتزّ — الفوضى بلا رسم حرفي لها. */
const Scattered: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 60;
  return (
    <Stage>
      <AbsoluteFill>
        <svg width="1080" height="1920">
          {new Array(26).fill(0).map((_, i) => {
            const a = i * 2.39996;
            const r = 110 + (i % 7) * 58;
            const j = Math.sin(t * 3 + i) * 11;
            return <circle key={i} cx={540 + Math.cos(a) * r + j} cy={760 + Math.sin(a) * r - j}
              r={9 + (i % 3) * 3} fill={i % 4 === 0 ? ACCENT : SOFT} opacity={.35 + (i % 5) * .11} />;
          })}
        </svg>
      </AbsoluteFill>
      <Mark />
      <AbsoluteFill style={{top: 470}}>
        <Title big="رسائل في كل مكان" small="ولا أحد يعرف أيّها بلا رد" color="#fff" />
      </AbsoluteFill>
    </Stage>
  );
};

/** فصل ٢: النقاط تنتظم في خط. */
const Lining: React.FC = () => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [0, 40], [0, 1],
    {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return (
    <Stage>
      <AbsoluteFill>
        <svg width="1080" height="1920">
          {new Array(26).fill(0).map((_, i) => {
            const a = i * 2.39996, r = 110 + (i % 7) * 58;
            const sx = 540 + Math.cos(a) * r, sy = 760 + Math.sin(a) * r;
            const tx = 540, ty = 300 + i * 32;
            return <circle key={i} cx={sx + (tx - sx) * k} cy={sy + (ty - sy) * k}
              r={9 + (i % 3) * 3} fill={i % 4 === 0 ? ACCENT : SOFT} opacity={.4 + (i % 5) * .1} />;
          })}
        </svg>
      </AbsoluteFill>
      <Mark />
      {/* كان ٥٦٠ فنزل العنوان الفرعي إلى ١٦١٦، أي ٣٦ بكسل تحت حدّ ١٥٨٠.
          القياس بـ check_frames.py لا بالعين.
          والانجراف هنا كما في الخاتمة: الفصل كان يتجمّد ١٫١٤ث بعد استقرار النقاط. */}
      <AbsoluteFill style={{top: 470,
        transform: `translateY(${Math.sin(frame / 60 * 0.5 * Math.PI * 2) * 3}px)`}}>
        <Title big="طابور واحد" small="بترتيب تختاره أنت" color={WARM} />
      </AbsoluteFill>
    </Stage>
  );
};

/** ترويسة العلامة في كل فصل: كانت تغيب عن الفصلين الأولين وحدهما. */
const Mark: React.FC = () => (
  <div style={{...ar, position: 'absolute', top: 96, right: 80, fontSize: 34, color: SOFT}}>
    لنوميا شات
  </div>
);

const Closing: React.FC = () => {
  const frame = useCurrentFrame();
  // انجراف متبقٍّ: الذيل يبقى هادئاً ولا يصير إطاراً مكرراً بالبكسل
  const drift = Math.sin(frame / 60 * 0.5 * Math.PI * 2) * 3;
  return (
    <Stage>
      <AbsoluteFill style={{transform: `translateY(${drift}px)`}}>
        <Title big="كل قنواتك في مكان واحد" small="لنوميا شات" color="#fff" />
      </AbsoluteFill>
    </Stage>
  );
};

export const Story: React.FC = () => (
  <WithFont>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={110}><Scattered /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({direction: 'from-right'})}
        timing={linearTiming({durationInFrames: 22})} />
      <TransitionSeries.Sequence durationInFrames={130}><Lining /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()}
        timing={linearTiming({durationInFrames: 20})} />
      <TransitionSeries.Sequence durationInFrames={150}><Closing /></TransitionSeries.Sequence>
    </TransitionSeries>
  </WithFont>
);
