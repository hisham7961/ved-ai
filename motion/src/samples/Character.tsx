/**
 * شخصية متحركة مقادة بتوقيت الصوت المقاس — لا بمدد مقدّرة.
 *
 * الشكل: أشكال متجهة رمزية بوضوح (دائرة وقوس ومستطيلات). لا تمثّل إنساناً بعينه،
 * ولا تُعرض كأنها تسجيل. وHeyGen مستبعد لأنه مدفوع.
 *
 * يقرأ `cues` (بداية ونهاية كل مشهد بالثواني كما قيست من الصوت) و`captions`.
 * فالحركة تتبع الصوت كما يفعل محرّك الريل ومشهد Manim.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Easing} from 'remotion';
import {Stage, Frame, WithFont, ar, ACCENT, SOFT, WARM, type Cue} from './shared';

export type CharacterProps = {cues: Cue[]; captions: string[]; lang?: string};

const AR_DIGITS = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const ease = Easing.inOut(Easing.cubic);

/** موظف دعم: أشكال لا ملامح. `dim` لمن حالته غير متصل. */
const Person: React.FC<{nod: number; dim?: boolean; online?: boolean}> =
  ({nod, dim = false, online}) => {
  const o = dim ? 0.3 : 1;
  return (
    <g transform={`translate(0,${nod * 6})`} opacity={o}>
      <path d="M -86 196 C -86 126 -44 96 0 96 C 44 96 86 126 86 196 Z" fill="#2C3C6B" />
      <path d="M -86 196 C -86 150 -52 120 0 120 C 52 120 86 150 86 196 Z" fill="#3A4D85" />
      <circle cx="0" cy="34" r="56" fill="#44578F" />
      <path d="M -58 30 A 58 58 0 0 1 58 30" fill="none" stroke={ACCENT} strokeWidth="9"
        strokeLinecap="round" />
      <rect x="-70" y="22" width="18" height="34" rx="8" fill={ACCENT} />
      <rect x="52" y="22" width="18" height="34" rx="8" fill={ACCENT} />
      {online !== undefined && (
        <circle cx="62" cy="150" r="15" fill={online ? '#2BD17E' : '#6B7490'} />
      )}
    </g>
  );
};

const Bubble: React.FC<{x: number; y: number; o: number; c: string; s: number}> =
  ({x, y, o, c, s}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x="-54" y="-34" width="108" height="68" rx="26" fill={c} />
    <path d="M -16 32 L -4 56 L 10 32 Z" fill={c} />
    {[-22, 0, 22].map((cx) => <circle key={cx} cx={cx} cy="0" r="6.5" fill="#0A1733" opacity=".55" />)}
  </g>
);

export const Character: React.FC<CharacterProps> = ({cues, captions, lang = 'ar'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const n = cues.length;
  const i = Math.max(0, cues.findIndex((c, k) => t < c.end || k === n - 1));
  const local = t - cues[i].start;
  const nod = Math.sin(t * 2.1);

  // تقدّم داخل المشهد، يُستعمل لكل حركة فتتبع الصوت لا عدّاد الإطارات
  const prog = (a: number, b: number) =>
    interpolate(local, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

  const SCATTER = [[-330, -250], [340, -170], [-300, 40], [360, 120], [-120, -330]];
  // التسميات داخل الرسم تتبع اللغة: أول تصيير إنجليزي أبقى «غير متصل» و«تنتظر» عربيتين
  const T = lang === 'en'
    ? {offline: 'Offline', waiting: 'waiting'}
    : {offline: 'غير متصل', waiting: 'تنتظر'};

  return (
    <WithFont>
      <Stage>

        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: -170}}>
          <svg width="1080" height="1180" viewBox="-540 -590 1080 1180">
            <ellipse cx="0" cy="250" rx="300" ry="42" fill="#000" opacity=".28" />

            {/* ١ · فقاعات تصل متفرّقة بلا وجهة */}
            {i === 0 && <>
              <Person nod={nod} />
              {SCATTER.slice(0, 4).map(([x, y], k) => {
                const s = spring({frame: frame - cues[0].start * fps - k * 7, fps,
                  config: {damping: 16, mass: .7}});
                return <Bubble key={k} x={x * s} y={y * s} o={s} c={k % 2 ? SOFT : ACCENT} s={.7 + .3 * s} />;
              })}
            </>}

            {/* ٢ · تطفو بلا إطار يجمعها — تتبادل المواضع بلا استقرار */}
            {i === 1 && <>
              <Person nod={nod} />
              {SCATTER.map(([x, y], k) => {
                const w = Math.sin(local * 1.5 + k * 1.3) * 34;
                return <Bubble key={k} x={x + w} y={y + Math.cos(local * 1.2 + k) * 26}
                  o={.85} c={k % 2 ? SOFT : ACCENT} s={.95} />;
              })}
              <text x="0" y="-430" textAnchor="middle" fill={SOFT} fontSize="64"
                fontFamily="Studio" opacity={prog(.4, 1.2) * .8}>؟</text>
            </>}

            {/* ٣ · تنتظم في طابور داخل إطار، ولكل واحدة موضع */}
            {i === 2 && <>
              <Person nod={nod} />
              <rect x="110" y="-360" width="170" height="470" rx="34" fill="none"
                stroke={ACCENT} strokeWidth="4" opacity={prog(.1, .7) * .7} />
              {SCATTER.slice(0, 4).map(([x, y], k) => {
                const p = prog(.25 + k * .12, 1.1 + k * .12);
                return <Bubble key={k} x={x + (195 - x) * p} y={y + (-300 + k * 100 - y) * p}
                  o={1} c={k % 2 ? SOFT : ACCENT} s={.95 - .1 * p} />;
              })}
            </>}

            {/* ٤ · ثلاثة موظفين: الفقاعة تتخطّى غير المتصل */}
            {i === 3 && <>
              <g transform="translate(-300,40) scale(.62)"><Person nod={nod} online /></g>
              <g transform="translate(0,40) scale(.62)"><Person nod={0} dim online={false} /></g>
              <g transform="translate(300,40) scale(.62)"><Person nod={-nod} online /></g>
              {(() => {
                const p = prog(.5, 2.2);
                // المسار يمرّ فوق المطفأ ثم ينحرف إلى المتصل على اليسار
                const x = 330 - 660 * p;
                const y = -330 + Math.sin(p * Math.PI) * -90;
                return <Bubble x={x} y={y} o={1} c={ACCENT} s={1} />;
              })()}
              <text x="0" y="-250" textAnchor="middle" fill={SOFT} fontSize="40"
                fontFamily="Studio" opacity={prog(1.2, 2.0) * .85}>{T.offline}</text>
            </>}

            {/* ٥ · عدّاد خمس خانات يمتلئ ثم يتوقف، والسادسة تنتظر */}
            {i === 4 && <>
              <g transform="translate(-170,60) scale(.78)"><Person nod={nod} online /></g>
              {[0, 1, 2, 3, 4].map((k) => {
                const p = prog(.3 + k * .42, .75 + k * .42);
                return <rect key={k} x={90} y={-330 + k * 86} width={240} height={62} rx={20}
                  fill={p > .5 ? ACCENT : 'none'} stroke={ACCENT} strokeWidth="3"
                  opacity={.35 + .65 * p} />;
              })}
              {(() => {
                const wait = prog(2.5, 3.2);
                return <>
                  <Bubble x={210} y={190} o={wait} c={SOFT} s={.8 * wait} />
                  <text x="210" y="268" textAnchor="middle" fill={SOFT} fontSize="34"
                    fontFamily="Studio" opacity={wait * .9}>{T.waiting}</text>
                </>;
              })()}
            </>}

            {/* ٦ · الطابور مكتمل ولكل فقاعة صاحبها */}
            {i === 5 && <>
              <Person nod={nod} online />
              <rect x="110" y="-360" width="170" height="470" rx="34" fill="none"
                stroke={ACCENT} strokeWidth="4" opacity=".75" />
              {[0, 1, 2, 3].map((k) => (
                <Bubble key={k} x={195} y={-300 + k * 100} o={1}
                  c={k % 2 ? SOFT : ACCENT} s={.86} />
              ))}
              <circle cx="195" cy="170" r={14 + Math.sin(t * 3) * 3} fill={WARM} opacity=".8" />
            </>}
          </svg>
        </AbsoluteFill>

        <Frame cues={cues} captions={captions} i={i} lang={lang} />
      </Stage>
    </WithFont>
  );
};
