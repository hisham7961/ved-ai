import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Proof, type ProofPlan} from './Proof';

const Root: React.FC = () => (
  <Composition id="VedProof" component={Proof as never}
    defaultProps={{plan: null as unknown as ProofPlan}}
    width={1080} height={1920} fps={60} durationInFrames={60}
    calculateMetadata={({props}: {props: {plan: ProofPlan | null}}) => {
      if (!props.plan) throw new Error('Missing proof plan');
      return {durationInFrames: props.plan.frames, fps: props.plan.fps};
    }}/>
);
registerRoot(Root);
