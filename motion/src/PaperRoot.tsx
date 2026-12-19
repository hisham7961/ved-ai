import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Paper, type PaperPlan} from './Paper';

const Root: React.FC = () => (
  <Composition id="VedPaper" component={Paper as never}
    defaultProps={{plan: null as unknown as PaperPlan}}
    width={1080} height={1920} fps={60} durationInFrames={60}
    calculateMetadata={({props}: {props: {plan: PaperPlan | null}}) => {
      if (!props.plan) throw new Error('Missing paper plan');
      return {durationInFrames: props.plan.frames, fps: props.plan.fps};
    }}/>
);
registerRoot(Root);
