/** جذر نماذج الأشكال — منفصل عن جذر الإنتاج `src/index.tsx` فلا يمسّه. */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Channels3D} from './Channels3D';
import {KineticType} from './KineticType';
import {Agent} from './Agent';
import {Story} from './Story';

const base = {width: 1080, height: 1920, fps: 60} as const;

registerRoot(() => (
  <>
    <Composition id="Channels3D" component={Channels3D} durationInFrames={420} {...base} />
    <Composition id="KineticType" component={KineticType} durationInFrames={430} {...base} />
    <Composition id="Agent" component={Agent} durationInFrames={330} {...base} />
    {/* ١٥٠ + ١٦٠ + ١٣٠ ناقص انتقالين (٢٢ + ٢٠) = ٣٩٨.
        الطول الزائد يخرج إطارات سوداء في الذيل بلا إنذار. */}
    <Composition id="Story" component={Story} durationInFrames={398} {...base} />
  </>
));
