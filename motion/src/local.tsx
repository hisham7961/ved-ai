import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Reel,cover,checkLayout,loadFont,type Plan} from './Reel';
const root=createRoot(document.getElementById('root')!);
const url=(f:string)=>'./assets/'+f;
let p:Plan;
const videos=new Map<string,HTMLVideoElement>();
const once=(v:HTMLVideoElement,ev:string)=>new Promise<void>((res,rej)=>{
  const clean=()=>{v.removeEventListener(ev,done);v.removeEventListener('error',fail);clearTimeout(timer)};
  const done=()=>{clean();res()};
  const fail=()=>{clean();rej(new Error('Unreadable video or timeout'))};
  const timer=setTimeout(fail,15000);
  v.addEventListener('error',fail);v.addEventListener(ev,done);
});
Object.assign(window,{
  start:async(plan:Plan)=>{
    p=plan;
    await loadFont(url(p.brand.font));
    for(const s of p.scenes)if(s.asset.clip&&!videos.has(s.asset.file)){
      const v=document.createElement('video');
      v.muted=true;v.preload='auto';
      const ready=once(v,'loadeddata');
      v.src=url(s.asset.file);await ready;
      videos.set(s.asset.file,v);
    }
  },
  paint:async(frame:number)=>{
    flushSync(()=>root.render(<Reel frame={frame} p={p} url={url} paint={(a,s,f)=>a.clip?
      <canvas width={a.w} height={a.h} style={cover} data-file={a.file} data-time={s.offset+(f-s.start)/p.fps}/>:
      <img src={url(a.file)} style={cover}/>}/>));
    for(const canvas of document.querySelectorAll('canvas')){
      const v=videos.get(canvas.dataset.file!)!, t=Number(canvas.dataset.time);
      if(Math.abs(v.currentTime-t)>.00001){
        const wait=once(v,'seeked');v.currentTime=t;await wait;
      }
      canvas.getContext('2d')!.drawImage(v,0,0,canvas.width,canvas.height);
    }
    await Promise.all([...document.images].map(i=>i.decode()));
    checkLayout();
  }
});
