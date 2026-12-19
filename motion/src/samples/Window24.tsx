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

export type Window24Props = {cues: Cue[]; captions: string[]; lang?: string};

const ease = Easing.inOut(Easing.cubic);
// طرفا الخطّ يتبعان اتجاه القراءة: البداية حيث تبدأ العين.
// في العربية تبدأ يميناً، وفي الإنجليزية يساراً — والمبدأ واحد والتطبيق معكوس.
const EDGE = 430;

const Bubble: React.FC<{x: number; y: number; c: string; s?: number; o?: number}> =
  ({x, y, c, s = 1, o = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x="-46" y="-30" width="92" height="60" rx="22" fill={c} />
    <path d="M -14 28 L -4 50 L 8 28 Z" fill={c} />
  </g>
);

export const Window24: React.FC<Window24Props> = ({cues, captions, lang = 'ar'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const i = sceneAt(cues, t);
  const local = t - cues[i].start;
  const span = cues[i].end - cues[i].start;
  // كل نصّ على الشاشة يمرّ بجدول لغة، ولو كان كلمة واحدة في <text>.
  const T = lang === 'en'
    ? {platform: 'Platform', whatsapp: 'WhatsApp', ruleHere: 'the rule starts here',
       fromCustomer: 'from customer', hours: '24 hours', reply: 'reply',
       template: 'template', campaign: 'campaign', disabled: 'compose box disabled',
       approved: 'approved template', tmpl: 'template'}
    : {platform: 'المنصة', whatsapp: 'واتساب', ruleHere: 'القاعدة من هنا',
       fromCustomer: 'رسالة العميل', hours: '٢٤ ساعة', reply: 'رد',
       template: 'قالب', campaign: 'حملة', disabled: 'صندوق الكتابة معطّل',
       approved: 'قالب معتمد', tmpl: 'قالب'};
  const rtl = lang !== 'en';
  const R = rtl ? EDGE : -EDGE;    // البداية: لحظة رسالة العميل
  const L = rtl ? -EDGE : EDGE;    // النهاية: انقضاء أربع وعشرين ساعة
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
                  fontFamily="Studio">{T.platform}</text>
              </g>
              <g opacity={.28 + part(.3, .8) * .72}>
                <rect x="80" y="-110" width="300" height="200" rx="34" fill="#1E5C45"
                  stroke={part(.3, .8) > .5 ? '#2BD17E' : 'none'} strokeWidth="5" />
                <text x="230" y="10" textAnchor="middle" fill="#fff" fontSize="46"
                  fontFamily="Studio">{T.whatsapp}</text>
              </g>
              <text x="0" y="190" textAnchor="middle" fill={WARM} fontSize="42"
                fontFamily="Studio" opacity={part(.55, .95)}>{T.ruleHere}</text>
            </>}

            {/* ٣ إلى ٧ · الخطّ الزمني */}
            {i >= 2 && <>
              <rect x={Math.min(L, R)} y={-34} width={Math.abs(R - L)} height={68} rx={34}
                fill="none" stroke={SOFT} strokeWidth="4" opacity=".55" />
              <rect x={Math.min(headX, R)} y={-28} width={Math.abs(R - headX)} height={56} rx={28}
                fill={closed ? '#3C4870' : ACCENT} opacity={closed ? .55 : 1} />
              {/* علامة رسالة العميل عند الطرف الأيمن: بداية الزمن */}
              <Bubble x={R + (rtl ? 6 : -6)} y={-120} c={ACCENT} s={.85} />
              <text x={R + (rtl ? -70 : 70)} y={128} textAnchor="middle" fill={SOFT}
                fontSize="34" fontFamily="Studio">{T.fromCustomer}</text>
              <text x={L + (rtl ? 40 : -40)} y={-96} textAnchor="middle"
                fill={closed ? WARM : SOFT} fontSize="40" fontFamily="Studio">{T.hours}</text>
              {/* رأس الخطّ ينبض دائماً: لا إطار مطابق لسابقه بالبكسل */}
              <circle cx={headX} cy={0} r={closed ? 9 : 15 + Math.sin(t * 4.2) * 4}
                fill={closed ? '#6B7490' : '#fff'} opacity={closed ? .6 : .95} />

              {/* ٤ · ثلاث محاولات ترتدّ ولا تعيد الفتح */}
              {i === 3 && [[T.reply, .05], [T.template, .33], [T.campaign, .61]].map(([label, at], k) => {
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
                    fontFamily="Studio">{T.disabled}</text>
                </g>
              )}

              {/* ٦ · القالب المعتمد وحده يعبر */}
              {i === 5 && (() => {
                const p = part(.12, .9);
                return <g>
                  <rect x={L + (rtl ? -30 : 14)} y={-66} width={16} height={190} rx={8}
                    fill={WARM} opacity=".9" />
                  {(() => {
                    // يقف عند البوابة لا بعدها: الخروج من الكادر كان يقتطع التسمية
                    // يعبر البوابة قليلاً: المعنى أنه الوحيد الذي يخرج
                    const x = (rtl ? -60 : 60) + (L + (rtl ? -8 : 8) - (rtl ? -60 : 60)) * p;
                    return <g opacity={1}>
                      <Bubble x={x} y={-230} c={WARM} s={.9} />
                      <text x={x} y={-172} textAnchor="middle" fill={WARM} fontSize="30"
                        fontFamily="Studio">{T.approved}</text>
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
                    fontSize="30" fontFamily="Studio">{T.tmpl}</text>
                </g>;
              })}
            </>}
          </svg>
        </AbsoluteFill>
        <Frame cues={cues} captions={captions} i={i} lang={lang} />
      </Stage>
    </WithFont>
  );
};
