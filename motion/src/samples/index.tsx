/** جذر نماذج الأشكال — منفصل عن جذر الإنتاج `src/index.tsx` فلا يمسّه. */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Channels3D} from './Channels3D';
import {KineticType} from './KineticType';
import {Agent} from './Agent';
import {Story} from './Story';
import {Character, type CharacterProps} from './Character';
import {Window24, type Window24Props} from './Window24';

const base = {width: 1080, height: 1920, fps: 60} as const;

registerRoot(() => (
  <>
    <Composition id="Channels3D" component={Channels3D} durationInFrames={300} {...base} />
    <Composition id="KineticType" component={KineticType} durationInFrames={270} {...base} />
    <Composition id="Agent" component={Agent} durationInFrames={318} {...base} />
    {/* ١١٠ + ١٣٠ + ١٥٠ ناقص انتقالين (٢٢ + ٢٠) = ٣٤٨ — قُصّت حبسة الفصل الثاني
        الطول الزائد يخرج إطارات سوداء في الذيل بلا إنذار. */}
    {/* الشخصية المقادة بالتوقيت: تقرأ cues من الصوت المقاس، فطولها يُحسب لا يُقدَّر */}
    <Composition id="Character" component={Character} {...base}
      defaultProps={{cues: [], captions: []} as CharacterProps}
      durationInFrames={60}
      calculateMetadata={({props}) => {
        const cues = (props as CharacterProps).cues;
        if (!cues?.length) throw new Error('لا توقيت: مرّر cues من timings.json');
        return {durationInFrames: Math.ceil((cues[cues.length - 1].end + 0.6) * 60)};
      }} />
    <Composition id="Window24" component={Window24} {...base}
      defaultProps={{cues: [], captions: []} as Window24Props}
      durationInFrames={60}
      calculateMetadata={({props}) => {
        const cues = (props as Window24Props).cues;
        if (!cues?.length) throw new Error('لا توقيت: مرّر cues من timings.json');
        return {durationInFrames: Math.ceil((cues[cues.length - 1].end + 0.6) * 60)};
      }} />
    <Composition id="Story" component={Story} durationInFrames={348} {...base} />
  </>
));
