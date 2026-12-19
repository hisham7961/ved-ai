/**
 * نافذة الـ٢٤ ساعة — خطّ زمني متحرّك، لا لقطة شاشة.
 *
 * الموضوع زمن خالص: متى تُفتح النافذة، وما الذي لا يعيد فتحها، وماذا يبقى بعد
 * إغلاقها. والزمن لا تُظهره شاشة. القاعدة من واتساب لا من المنصة، فمصدرها وثيقتها.
 *
 * **اتجاه الخطّ من اليمين إلى اليسار** عمداً: الزمن يجري مع اتجاه القراءة العربية.
 * وهذا موضع الفخّ المسجَّل — كل إعداد اتجاه يُطبَّق مرتين ينقلب، فالقلب هنا
 * محسوب في الإحداثيات مباشرة لا بخاصية اتجاه مكرّرة.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {Stage, Frame, WithFont, sceneAt, ar, ACCENT, SOFT, WARM, type Cue} from './shared';

export type Window24Props = {cues: Cue[]; captions: string[]};

const ease = Easing.inOut(Easing.cubic);
const R = 430;   // الطرف الأيمن: لحظة رسالة العميل
const L = -430;  // الطرف الأيسر: انتهاء النافذة

const Bubble: React.FC<{x: number; y: number; c: string; s?: number; o?: number}> =
  ({x, y, c, s = 1, o = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x="-46" y="-30" width="92" height="60" rx="22" fill={c} />
    <path d="M -14 28 L -4 50 L 8 28 Z" fill={c} />
  </g>
);

export const Window24: React.FC<Window24Props> = ({cues, captions}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const i = sceneAt(cues, t);
  const local = t - cues[i].start;
  const span = cues[i].end - cues[i].start;
  const prog = (a: number, b: number) =>
    interpolate(local, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  /** نسبة من مدّة المشهد لا ثوانٍ ثابتة: الحركة تملأ المشهد مهما طال أو قصر.
   *  بثوانٍ ثابتة تجمّد سبعُ فترات ٦٢٪ من المقطع — قاسها motion_trace. */
  const part = (a: number, b: number) => prog(span * a, span * b);

  // الخطّ موجود من المشهد الثالث فصاعداً. امتلاؤه يأخذ المشهد كله لا جزأه.
  const fill = i < 2 ? 0 : i === 2 ? part(.08, .97) : 1;
  const closed = i >= 4;
  const headX = R + (L - R) * fill;

  return (
    <WithFont>
      <Stage>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: -190}}>
          <svg width="1080" height="1100" viewBox="-540 -550 1080 1100"
            style={{transform: `translateY(${Math.sin(t * 0.55 * Math.PI) * 4}px)`}}>

            {/* ١ · رسالة لم تخرج */}
            {i === 0 && <>
              <Bubble x={0} y={-40} c={SOFT} s={1.5} o={.5} />
              <g stroke={WARM} strokeWidth="11" strokeLinecap="round" opacity={part(.15, .7)}>
                <line x1="-78" y1="-118" x2="78" y2="38" />
                <line x1="78" y1="-118" x2="-78" y2="38" />
              </g>
            </>}

            {/* ٢ · القاعدة من واتساب لا من المنصة */}
            {i === 1 && <>
              <g opacity={1 - part(.3, .8) * .72}>
                <rect x="-380" y="-110" width="300" height="200" rx="34" fill="#22305F" />
                <text x="-230" y="10" textAnchor="middle" fill={SOFT} fontSize="46"
                  fontFamily="Studio">المنصة</text>
              </g>
              <g opacity={.28 + part(.3, .8) * .72}>
                <rect x="80" y="-110" width="300" height="200" rx="34" fill="#1E5C45"
                  stroke={part(.3, .8) > .5 ? '#2BD17E' : 'none'} strokeWidth="5" />
                <text x="230" y="10" textAnchor="middle" fill="#fff" fontSize="46"
                  fontFamily="Studio">واتساب</text>
              </g>
              <text x="0" y="190" textAnchor="middle" fill={WARM} fontSize="42"
                fontFamily="Studio" opacity={part(.55, .95)}>القاعدة من هنا</text>
            </>}

            {/* ٣ إلى ٧ · الخطّ الزمني */}
            {i >= 2 && <>
              <rect x={L} y={-34} width={R - L} height={68} rx={34}
                fill="none" stroke={SOFT} strokeWidth="4" opacity=".55" />
              <rect x={headX} y={-28} width={R - headX} height={56} rx={28}
                fill={closed ? '#3C4870' : ACCENT} opacity={closed ? .55 : 1} />
              {/* علامة رسالة العميل عند الطرف الأيمن: بداية الزمن */}
              <Bubble x={R + 6} y={-120} c={ACCENT} s={.85} />
              <text x={R + 6} y={128} textAnchor="middle" fill={SOFT} fontSize="34"
                fontFamily="Studio">رسالة العميل</text>
              <text x={L - 4} y={-96} textAnchor="middle" fill={closed ? WARM : SOFT}
                fontSize="40" fontFamily="Studio">٢٤ ساعة</text>
              {/* رأس الخطّ ينبض دائماً: لا إطار مطابق لسابقه بالبكسل */}
              <circle cx={headX} cy={0} r={closed ? 9 : 15 + Math.sin(t * 4.2) * 4}
                fill={closed ? '#6B7490' : '#fff'} opacity={closed ? .6 : .95} />

              {/* ٤ · ثلاث محاولات ترتدّ ولا تعيد الفتح */}
              {i === 3 && [['رد', .05], ['قالب', .33], ['حملة', .61]].map(([label, at], k) => {
                const p = part(at as number, (at as number) + .33);
                const drop = -300 + 230 * Math.min(1, p * 1.6);
                const back = p > .62 ? (p - .62) / .38 : 0;
                return (
                  <g key={k} opacity={p > 0 ? 1 - back * .75 : 0}>
                    <Bubble x={-190 + k * 190} y={drop - back * 170} c={SOFT} s={1.05} />
                    <text x={-190 + k * 190} y={drop - back * 170 + 74} textAnchor="middle"
                      fill={SOFT} fontSize="38" fontFamily="Studio">{label as string}</text>
                  </g>
                );
              })}

              {/* ٥ · صندوق الكتابة يتعطّل */}
              {i === 4 && (
                <g opacity={part(.1, .5)}>
                  <rect x={-300} y={190} width={600} height={96} rx={30}
                    fill="#141C33" stroke="#3C4870" strokeWidth="4" />
                  <text x={0} y={252} textAnchor="middle" fill="#6B7490" fontSize="40"
                    fontFamily="Studio">صندوق الكتابة معطّل</text>
                </g>
              )}

              {/* ٦ · القالب المعتمد وحده يعبر */}
              {i === 5 && (() => {
                const p = part(.12, .9);
                return <g>
                  <rect x={L - 30} y={-66} width={16} height={190} rx={8} fill={WARM} opacity=".9" />
                  {(() => {
                    // يقف عند البوابة لا بعدها: الخروج من الكادر كان يقتطع التسمية
                    const x = -60 + (L - 8 - -60) * p;   // يعبر البوابة قليلاً: المعنى أنه الوحيد الذي يخرج
                    return <g opacity={1}>
                      <Bubble x={x} y={-230} c={WARM} s={.9} />
                      <text x={x} y={-172} textAnchor="middle" fill={WARM} fontSize="30"
                        fontFamily="Studio">قالب معتمد</text>
                    </g>;
                  })()}
                </g>;
              })()}

              {/* ٧ · الخاتمة: قوالب جاهزة تنتظر */}
              {i === 6 && [0, 1, 2].map((k) => {
                const p = part(.08 + k * .22, .45 + k * .22);
                return <g key={k} opacity={p}>
                  <rect x={-250 + k * 180} y={190 - p * 20} width={150} height={78} rx={24}
                    fill="none" stroke={WARM} strokeWidth="4" />
                  <text x={-175 + k * 180} y={240 - p * 20} textAnchor="middle" fill={WARM}
                    fontSize="30" fontFamily="Studio">قالب</text>
                </g>;
              })}
            </>}
          </svg>
        </AbsoluteFill>
        <Frame cues={cues} captions={captions} i={i} />
      </Stage>
    </WithFont>
  );
};
