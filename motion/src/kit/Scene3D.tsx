/**
 * مشهد ثلاثي الأبعاد — من قدرات Remotion المفتوحة بعد تأكيد أهلية الترخيص ٢٠٢٦-١٢-١٩.
 * يُستعمل حين يكون الموضوع حجماً أو طبقات أو دوراناً لا يُفهم من صورة مسطّحة.
 * القيد المطلق باقٍ: هذا رسم توضيحي ولا يُعرض أبداً كأنه شاشة المنتج.
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';

export const Scene3D: React.FC<{ink: string; accent: string; label?: string}> = ({ink, accent}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{backgroundColor: ink}}>
      <ThreeCanvas linear width={width} height={height}>
        <ambientLight intensity={1.1} />
        <pointLight position={[8, 8, 8]} intensity={120} />
        <mesh rotation={[t * 0.5, t * 0.8, 0]}>
          <boxGeometry args={[2.2, 2.2, 2.2]} />
          <meshStandardMaterial color={accent} />
        </mesh>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
