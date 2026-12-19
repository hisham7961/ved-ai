/**
 * نموذج ١ · ثلاثي الأبعاد — Remotion + @remotion/three + three.js.
 * الموضوع: قنوات متفرّقة في الفضاء تنزلق إلى صندوق واحد وتختفي فيه.
 * يصلح للحجم والطبقات والدوران، أي لما لا تُفهم من صورة مسطّحة.
 *
 * الكتابة العربية تبقى في طبقة DOM فوق الـWebGL: الخط العربي داخل three
 * يحتاج تحويل المسارات، وهو تعقيد بلا عائد هنا.
 *
 * درس أول تصيير: الصندوق المركزي كبر حتى ابتلع الكادر. الحجم في three
 * لا يُقاس بالبكسل بل بوحدات المشهد وبُعد الكاميرا، فيُثبَّت بسقف صريح
 * ويُفحص على إطار مصيَّر لا على القيمة في الكود.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Stage, Chrome, WithFont, INK, ACCENT, SOFT} from './shared';

const COUNT = 10;

const Scene: React.FC<{t: number; pull: number; spin: number}> = ({t, pull, spin}) => (
  <>
    <ambientLight intensity={1.9} />
    <pointLight position={[6, 9, 7]} intensity={170} />
    <pointLight position={[-7, -4, 5]} intensity={80} color={ACCENT} />

    {new Array(COUNT).fill(0).map((_, i) => {
      const a = (i / COUNT) * Math.PI * 2 + t * 0.42;
      // المكعّب ينزلق إلى المركز ثم يتلاشى حجمه فيه، فلا يتكدّس خلف الصندوق
      const r = 4.6 * (1 - pull) + 0.15;
      // المدار منبسط في العمق ومزاح إلى الخلف: المكعّب القريب من العدسة يكبر
      // حتى يصير لوحاً رمادياً يعبر أمام الصندوق، وهو عكس المعنى — يدخل لا يمرّ.
      const z = Math.sin(a) * r * 0.5 - 1.15 * (1 - pull);
      const y = Math.sin(a * 1.7 + i) * 2.2 * (1 - pull);
      const s = 0.58 * (1 - pull * 0.92);
      if (s < 0.02) return null;
      return (
        <mesh key={i} position={[Math.cos(a) * r, y, z]}
              rotation={[t * 0.7 + i, t * 0.45, 0]}>
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial color={i % 3 === 0 ? ACCENT : SOFT}
            metalness={0.22} roughness={0.45} />
        </mesh>
      );
    })}

    {/* الصندوق الواحد: سقف حجمه ثابت، ويضيء قليلاً كلما امتلأ */}
    {/* الدوران يتباطأ كلما اكتمل الالتقاء، فيستقرّ المشهد للقراءة بلا تجميد تام */}
    <mesh rotation={[spin * 0.2, spin * 0.32, 0]} scale={0.62 + 0.3 * pull}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshStandardMaterial color="#33457F" metalness={0.45} roughness={0.32}
        emissive={ACCENT} emissiveIntensity={0.3 + 0.45 * pull} />
    </mesh>
    {/* قشرة واضحة الانفصال: كانت ٠٫٦٣ مقابل ٠٫٦٢ فقُرئت حافّة مزدوجة عند التصغير */}
    <mesh rotation={[spin * 0.2, spin * 0.32, 0]} scale={0.78 + 0.26 * pull}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshBasicMaterial color={ACCENT} wireframe
        transparent opacity={0.16 + 0.2 * pull} />
    </mesh>
  </>
);

export const Channels3D: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const pull = interpolate(t, [0.6, 3.6], [0, 1], {   // الذروة قبل النهاية لا عندها
  
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic),
  });
  // الزمن الدوراني يتباطأ تدريجياً بعد الالتقاء بدل أن يستمر بسرعته
  const spin = t < 3.6 ? t : 3.6 + (t - 3.6) * 0.35;
  const caption = pull < 0.5 ? 'قنوات متفرّقة' : 'صندوق واحد يجمعها';
  return (
    <WithFont>
      <Stage>
        <AbsoluteFill style={{top: -200}}>
          <ThreeCanvas linear width={width} height={height}>
            <Scene t={t} pull={pull} spin={spin} />
          </ThreeCanvas>
        </AbsoluteFill>
        <Chrome caption={caption} />
      </Stage>
    </WithFont>
  );
};
