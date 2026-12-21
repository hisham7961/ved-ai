import React from 'react';
import {continueRender, delayRender, interpolate, spring, staticFile,
        useCurrentFrame, useVideoConfig} from 'remotion';

/* «لوحة الإثبات» — تركيب ثانٍ على Remotion بجانب `Paper.tsx`.

   سببُ وجوده: أربعة فيديوهات متتالية خرجت بمحرّك Manim (٣٨ عدّاد · ٣٩ مقارنة ·
   ٤٠ مسرح · ٤١ تنضيد). فحصُ البصمة يمرّ لأن السطح يتغيّر، لكنّ المحرّك تكرّر
   أربعاً، و«التنويع واجب لا خيار». وحمولة هذا الفيديو **قائمةُ أدلّة تُقابَل
   بقول**، لا اقتباسٌ من وثيقة، فلا تناسبها ورقة `Paper` ولا إطار هاتف.

   ما أخذناه من `Paper.tsx` المجرَّب: تحميل الخطّ قبل الرسم عبر delayRender،
   لوحة العلامة من `STYLE.md` لا من مهارة مستوردة، اتجاه RTL، ودفعة كاميرا
   بطيئة بلا قفز.

   **حدود مقصودة:** لا صورة ولا لقطة شاشة هنا بتاتاً — كل ما يُرسم تنضيدٌ
   وأشكالٌ متجهة. فلا يمكن أن يُفهم إطارٌ منه شاشةَ منتج. */

export type Tone = 'plain' | 'show' | 'bad' | 'ask';
export type Item = {t: string; tone?: Tone; sub?: string};
export type Beat =
  | {kind: 'ask'; q: string; a: string; stamp: string}
  | {kind: 'rows'; head: string; items: Item[]}
  | {kind: 'vs'; top: {label: string; t: string}; bottom: {label: string; t: string; chip?: string}};
export type ProofPlan = {
  fps: number; frames: number; lang?: string;
  cues: {start: number; end: number}[];
  captions?: string[];
  beats: Beat[];
};

const ROOM = '#E9EEF7';
const CARD = '#FFFFFF';
const EDGE = '#D8E0EE';
const INK = '#0A1733';
const MUTE = '#6B7A99';
const ACCENT = '#DB2777';
const BLUE = '#2F6FE4';
const AR_FONT = '"IBM Plex Sans Arabic", sans-serif';
const EN_FONT = '"Manrope", sans-serif';
const AR = (s: string) => s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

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

/** ظهور عنصر: شفافية وإزاحة صغيرة. القيمة بين ٠ و١ ثم تُستعمل في كليهما. */
const appear = (local: number, at: number) =>
  interpolate(local, [at, at + 0.42], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** علامة صحّ متجهة — لا محرف، فالخطّ العربي قد لا يحمله. */
const Tick: React.FC<{size: number; p: number}> = ({size, p}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: '0 0 auto'}}>
    <circle cx="12" cy="12" r="11" fill={ACCENT} opacity={0.12 * p} />
    <path d="M6.5 12.4 L10.2 16 L17.5 8.4" fill="none" stroke={ACCENT} strokeWidth="2.6"
          strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray="20" strokeDashoffset={20 * (1 - p)} />
  </svg>
);

/** علامة الشطب الجانبية — توازن الصفّ المشطوب الذي لا أيقونة له. */
const Minus: React.FC<{size: number; p: number}> = ({size, p}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: '0 0 auto', opacity: p}}>
    <circle cx="12" cy="12" r="11" fill={MUTE} opacity={0.10} />
    <path d="M7 12 H17" fill="none" stroke={MUTE} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/** دائرة فارغة للسؤال المرقَّم. */
const Num: React.FC<{size: number; n: number; en: boolean}> = ({size, n, en}) => (
  <div style={{
    flex: '0 0 auto', width: size, height: size, borderRadius: size / 2,
    border: `3px solid ${BLUE}`, color: BLUE, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: size * 0.46, direction: 'ltr',
  }}>{en ? String(n) : AR(String(n))}</div>
);

export const Proof: React.FC<{plan: ProofPlan}> = ({plan}) => {
  const ready = useBrandFont();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const en = (plan.lang ?? 'ar') !== 'ar';
  const font = en ? EN_FONT : AR_FONT;

  let i = 0;
  for (let k = 0; k < plan.cues.length; k++) if (t >= plan.cues[k].start) i = k;
  const beat = plan.beats[i];
  const local = t - plan.cues[i].start;
  const rise = spring({frame: Math.max(0, frame - plan.cues[i].start * fps), fps,
                       config: {damping: 200}});

  const push = interpolate(frame, [0, plan.frames], [1, 1.035]);

  if (!ready) return null;

  const num = (n: number) => (en ? String(n).padStart(2, '0') : AR(String(n).padStart(2, '0')));

  /* ——— الأشكال الثلاثة ——— */
  let body: React.ReactNode = null;

  if (beat.kind === 'ask') {
    const qp = appear(local, 0.15);
    const ap = appear(local, 1.5);
    const sp = appear(local, 2.8);
    const bubble = (text: string, mine: boolean, p: number, big: boolean) => (
      <div style={{
        alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 820,
        background: mine ? '#EDF1F9' : CARD, color: INK,
        border: `1px solid ${EDGE}`,
        borderRadius: mine ? '28px 28px 8px 28px' : '28px 28px 28px 8px',
        padding: big ? '42px 46px' : '34px 40px',
        fontSize: big ? 72 : 54, fontWeight: big ? 700 : 500, lineHeight: 1.4,
        boxShadow: '0 12px 30px rgba(20,30,60,.08)',
        opacity: p, transform: `translateY(${(1 - p) * 26}px)`,
      }}>{text}</div>
    );
    body = (
      <div style={{display: 'flex', flexDirection: 'column', gap: 44, width: '100%'}}>
        {bubble(beat.q, false, qp, true)}
        <div style={{alignSelf: 'flex-end', display: 'flex', flexDirection: 'column',
                     alignItems: 'flex-end', gap: 22}}>
          {bubble(beat.a, true, ap, false)}
          <div style={{
            border: `4px solid ${MUTE}`, color: MUTE, borderRadius: 14,
            padding: '8px 26px', fontSize: 40, fontWeight: 800, background: ROOM,
            transform: `rotate(-7deg) scale(${0.8 + 0.2 * sp})`, opacity: sp * 0.95,
          }}>{beat.stamp}</div>
        </div>
      </div>
    );
  }

  if (beat.kind === 'rows') {
    const n = beat.items.length;
    const size = n >= 4 ? 50 : n === 3 ? 57 : 62;
    const pad = n >= 4 ? '26px 34px' : '34px 38px';
    body = (
      <div style={{display: 'flex', flexDirection: 'column', gap: n >= 4 ? 26 : 32, width: '100%'}}>
        {beat.items.map((it, k) => {
          const p = appear(local, 0.75 + k * 0.6);
          const tone = it.tone ?? 'plain';
          const strike = tone === 'bad'
            ? interpolate(local, [1.25 + k * 0.6, 1.85 + k * 0.6], [0, 1],
                          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
            : 0;
          return (
            <div key={k} style={{
              display: 'flex', alignItems: 'center', gap: 24,
              background: CARD, border: `1px solid ${EDGE}`,
              borderRadius: 22, padding: pad,
              borderInlineStartWidth: tone === 'show' ? 10 : 1,
              borderInlineStartColor: tone === 'show' ? ACCENT : EDGE,
              borderInlineStartStyle: 'solid',
              boxShadow: '0 10px 24px rgba(20,30,60,.06)',
              opacity: p, transform: `translateY(${(1 - p) * 22}px)`,
            }}>
              {tone === 'show' ? <Tick size={size * 0.86} p={p} /> : null}
              {tone === 'ask' ? <Num size={size * 0.92} n={k + 1} en={en} /> : null}
              {tone === 'bad' ? <Minus size={size * 0.86} p={p} /> : null}
              <div style={{flex: 1}}>
                {/* الشطب يُقاس على **امتداد النصّ** لا على عرض البطاقة: أول
                    تجربة مدّته عبر الصفّ كله فظهر خطّاً مستقلاً يسبق الكلمة. */}
                <span style={{position: 'relative', display: 'inline-block'}}>
                  <span style={{
                    fontSize: size, fontWeight: tone === 'show' ? 700 : 600, lineHeight: 1.38,
                    color: tone === 'bad' ? MUTE : INK, display: 'inline-block',
                  }}>{it.t}</span>
                  {strike > 0 ? (
                    <span style={{
                      position: 'absolute', insetInlineStart: 0, top: size * 0.74,
                      height: 5, background: MUTE, borderRadius: 3, width: `${strike * 100}%`,
                    }} />
                  ) : null}
                </span>
                {it.sub ? (
                  <div style={{fontSize: size * 0.62, color: MUTE, marginTop: 8, lineHeight: 1.4}}>{it.sub}</div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (beat.kind === 'vs') {
    const tp = appear(local, 0.5);
    const bp = appear(local, 1.7);
    const panel = (label: string, text: string, strong: boolean, p: number, chip?: string) => (
      <div style={{
        background: strong ? CARD : '#E3E9F4', border: `1px solid ${strong ? ACCENT + '55' : EDGE}`,
        borderRadius: 26, padding: '38px 42px',
        boxShadow: strong ? '0 16px 36px rgba(20,30,60,.10)' : 'none',
        opacity: p, transform: `translateY(${(1 - p) * 24}px) scale(${strong ? 0.98 + 0.02 * p : 1})`,
      }}>
        <div style={{fontSize: 34, fontWeight: 800, letterSpacing: 1,
                     color: strong ? ACCENT : MUTE, marginBottom: 18}}>{label}</div>
        <div style={{fontSize: strong ? 62 : 54, fontWeight: strong ? 700 : 500,
                     lineHeight: 1.4, color: strong ? INK : MUTE}}>{text}</div>
        {chip ? (
          <div style={{
            display: 'inline-block', marginTop: 24, border: `2px solid ${BLUE}`,
            color: BLUE, borderRadius: 999, padding: '8px 22px', fontSize: 34, fontWeight: 700,
          }}>{chip}</div>
        ) : null}
      </div>
    );
    body = (
      <div style={{display: 'flex', flexDirection: 'column', gap: 34, width: '100%'}}>
        {panel(beat.top.label, beat.top.t, false, tp)}
        {panel(beat.bottom.label, beat.bottom.t, true, bp, beat.bottom.chip)}
      </div>
    );
  }

  const head = beat.kind === 'rows' ? beat.head : null;
  const caption = plan.captions?.[i];

  return (
    <div style={{
      width: '100%', height: '100%', background: ROOM, fontFamily: font,
      direction: en ? 'ltr' : 'rtl', color: INK, position: 'relative', overflow: 'hidden',
    }}>
      {/* شريط علوي */}
      <div style={{
        position: 'absolute', top: 96, insetInlineStart: 86, insetInlineEnd: 86,
        display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
        color: MUTE, fontSize: 32, fontWeight: 700,
      }}>
        <span>{en ? 'Lynomia Chat' : 'لنوميا شات'}</span>
        {/* **فخّ ثنائي الاتجاه:** الرقم العربي-الهندي صنفُه AN، والمحايد بين
            رقمين يأخذ حكم R، فتنعكس «٠١ / ٠٨» إلى «٠٨ / ٠١» ولو كان الاتجاه
            ltr. العزل على الحاوية وحدها لا يكفي — كل جزء يُعزل بنفسه. */}
        <span style={{display: 'flex', gap: 10, direction: 'ltr'}}>
          <span style={{unicodeBidi: 'isolate', color: ACCENT}}>{num(i + 1)}</span>
          <span style={{unicodeBidi: 'isolate', opacity: .5, color: MUTE}}>/</span>
          <span style={{unicodeBidi: 'isolate', opacity: .5, color: MUTE}}>{num(plan.beats.length)}</span>
        </span>
      </div>

      {/* المتن */}
      <div style={{
        position: 'absolute', top: 236, insetInlineStart: 76, insetInlineEnd: 76, bottom: 560,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        transform: `scale(${push})`, transformOrigin: '50% 50%',
      }}>
        {head ? (
          <div style={{
            fontSize: 66, fontWeight: 800, lineHeight: 1.3, marginBottom: 46,
            opacity: appear(local, 0.05), transform: `translateY(${(1 - rise) * 14}px)`,
          }}>{head}</div>
        ) : null}
        {body}
      </div>

      {/* حبّة التسمية — فوق الحدّ السفلي بهامش */}
      {caption ? (
        <div style={{
          position: 'absolute', bottom: 470, insetInlineStart: 76, insetInlineEnd: 76,
          display: 'flex', justifyContent: 'center',
        }}>
          <div style={{
            background: INK, color: '#FFFFFF', borderRadius: 20,
            padding: '22px 34px', fontSize: 44, fontWeight: 700, textAlign: 'center',
            maxWidth: 900, lineHeight: 1.35,
          }}>{caption}</div>
        </div>
      ) : null}

      {/* شريط تقدّم المشاهد */}
      <div style={{
        position: 'absolute', bottom: 400, insetInlineStart: 76, insetInlineEnd: 76,
        display: 'flex', gap: 14,
      }}>
        {plan.beats.map((_, k) => (
          <div key={k} style={{
            flex: 1, height: 7, borderRadius: 4,
            background: k <= i ? ACCENT : '#C8D3E6',
          }} />
        ))}
      </div>
    </div>
  );
};
