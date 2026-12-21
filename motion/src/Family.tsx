import React from 'react';
import {Composition, registerRoot, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {frame, W, H, type FamilyPlan} from './family';
/* الرسم كله في family/ دوالّ خالصة. هذا الملف يحمّل الخطّ ثم يعرض الإطار. */
const FACES = (['arabic', 'latin'] as const).flatMap((s) => [500, 700].map((w) => ({s, w})));
const RANGE = {arabic: 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF', latin: 'U+0000-00FF,U+2000-206F,U+20AC'};
const Family: React.FC<{plan: FamilyPlan | null}> = ({plan}) => {
  const f = useCurrentFrame(); const [ok, set] = React.useState(false); const [hold] = React.useState(() => delayRender('Loading Plex'));
  React.useEffect(() => { Promise.all(FACES.map(({s, w}) => new FontFace('Plex', `url(${staticFile(`plex-${s}-${w}.woff2`)})`, {weight: String(w), unicodeRange: RANGE[s]}).load().then((x) => document.fonts.add(x)))).then(() => set(true)); }, []);
  React.useEffect(() => { if (ok) continueRender(hold); }, [ok, hold]);
  if (!plan || !ok) return null;
  return <svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} dangerouslySetInnerHTML={{__html: frame(plan, f / plan.fps)}}/>;
};
registerRoot(() => <Composition id="VedFamily" component={Family as never} defaultProps={{plan: null}} width={W} height={H} fps={60} durationInFrames={60}
  calculateMetadata={({props}: {props: {plan: FamilyPlan | null}}) => { if (!props.plan) throw new Error('Missing family plan'); return {durationInFrames: props.plan.frames, fps: props.plan.fps}; }}/>);
