/**
 * نموذج ٣ · شخصية متحركة — أشكال متجهة لا أفاتار.
 *
 * مقصودة **رمزية بوضوح**: دائرة وقوس ومستطيلات. لا تمثّل إنساناً بعينه،
 * ولا تُعرض كأنها تسجيل. وHeyGen مستبعد لأنه مدفوع، فالشخصية تُبنى بالأشكال.
 * الموضوع: رسائل تصل من قنوات مختلفة، فتُرتَّب في طابور واحد.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate, Easing} from 'remotion';
import {Stage, Chrome, WithFont, ACCENT, SOFT, WARM, INK} from './shared';

const Person: React.FC<{nod: number}> = ({nod}) => (
  <g transform={`translate(0,${nod * 7})`}>
    {/* الجذع */}
    <path d="M -86 196 C -86 126 -44 96 0 96 C 44 96 86 126 86 196 Z" fill="#1B2748" />
    <path d="M -86 196 C -86 150 -52 120 0 120 C 52 120 86 150 86 196 Z" fill="#24335C" />
    {/* الرأس */}
    <circle cx="0" cy="34" r="56" fill="#2E3C66" />
    <circle cx="0" cy="34" r="56" fill="none" stroke={SOFT} strokeWidth="3" opacity=".45" />
    {/* سماعة الدعم: قوس فوق الرأس وقرصان */}
    <path d="M -58 30 A 58 58 0 0 1 58 30" fill="none" stroke={ACCENT} strokeWidth="9"
      strokeLinecap="round" />
    <rect x="-70" y="22" width="18" height="34" rx="8" fill={ACCENT} />
    <rect x="52" y="22" width="18" height="34" rx="8" fill={ACCENT} />
  </g>
);

const Bubble: React.FC<{x: number; y: number; o: number; c: string; s: number}> =
  ({x, y, o, c, s}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x="-54" y="-34" width="108" height="68" rx="26" fill={c} />
    <path d="M -16 32 L -4 56 L 10 32 Z" fill={c} />
    <circle cx="-22" cy="0" r="6.5" fill={INK} opacity=".55" />
    <circle cx="0" cy="0" r="6.5" fill={INK} opacity=".55" />
    <circle cx="22" cy="0" r="6.5" fill={INK} opacity=".55" />
  </g>
);

export const Agent: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const nod = Math.sin(t * 2.1);

  // أربع رسائل تنطلق من أماكن متفرّقة وتستقرّ في عمود واحد
  const msgs = [
    {from: [-360, -270], c: ACCENT, at: 0.5},
    {from: [370, -180], c: SOFT, at: 1.1},
    {from: [-320, 60], c: WARM, at: 1.7},
    {from: [380, 130], c: ACCENT, at: 2.3},
  ];
  const queued = interpolate(t, [3.1, 4.4], [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const caption = queued < 0.5 ? 'رسائل من كل مكان' : 'طابور واحد يتابعه فريقك';

  return (
    <WithFont>
      <Stage>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: -150}}>
          <svg width="1080" height="1100" viewBox="-540 -550 1080 1100">
            <ellipse cx="0" cy="250" rx="300" ry="42" fill={ACCENT} opacity=".09" />
            <g transform="translate(0,-10)"><Person nod={nod} /></g>
            {msgs.map((m, i) => {
              const s = spring({frame: frame - m.at * fps, fps, config: {damping: 17, mass: .7}});
              const qx = 250, qy = -300 + i * 96;
              const x = m.from[0] + (qx - m.from[0]) * queued;
              const y = m.from[1] + (qy - m.from[1]) * queued;
              return <Bubble key={i} x={x * s} y={y * s} o={s} c={m.c} s={0.72 + 0.28 * s} />;
            })}
            {/* عمود الطابور يظهر مع الترتيب */}
            <rect x="170" y="-350" width="160" height="430" rx="34" fill="none"
              stroke={ACCENT} strokeWidth="4" opacity={queued * .55}
              strokeDasharray="14 12" />
          </svg>
        </AbsoluteFill>
        <Chrome caption={caption} tag="شخصية" />
      </Stage>
    </WithFont>
  );
};
