import React,{useState,useEffect,useLayoutEffect} from 'react';
import {Composition,Img,OffthreadVideo,Sequence,registerRoot,staticFile,delayRender,continueRender,cancelRender,useCurrentFrame} from 'remotion';
import {Reel,cover,loadFont,checkLayout,type Plan} from './Reel';
type Props={plan:Plan|null};
function Clip({plan:p}:Props){
  const f=useCurrentFrame();
  const [ready,setReady]=useState(false);
  const [hold]=useState(()=>delayRender('Loading the project font'));
  useEffect(()=>{
    if(p)loadFont(staticFile(p.brand.font)).then(()=>setReady(true)).catch(cancelRender);
  },[p?.brand.font]);
  useLayoutEffect(()=>{
    if(!ready)return;
    try{checkLayout()}catch(e){cancelRender(e as Error)}
  },[ready,f]);
  useEffect(()=>{if(ready)continueRender(hold)},[ready,hold]);
  if(!p||!ready)return null;
  return <Reel frame={f} p={p} url={staticFile} paint={(a,s)=>a.clip?
    <Sequence from={s.start} durationInFrames={s.end-s.start} layout="none">
      <OffthreadVideo src={staticFile(a.file)} muted trimBefore={Math.round(s.offset*p.fps)} style={cover}/>
    </Sequence>:<Img style={cover} src={staticFile(a.file)}/>}/>;
}
function Root(){
  return <Composition id="VedReel" component={Clip} defaultProps={{plan:null} as Props}
    width={1080} height={1920} fps={60} durationInFrames={60}
    calculateMetadata={({props})=>{
      if(!props.plan)throw new Error('Missing scene plan');
      return {durationInFrames:props.plan.frames,fps:props.plan.fps};
    }}/>;
}
registerRoot(Root);
