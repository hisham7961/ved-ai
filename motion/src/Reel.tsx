import React from 'react';
export type Media={file:string,w:number,h:number,clip:boolean};
type Scene={title:string,feature:string,asset:Media,second:Media|null,caption:string,focus:number[]|null,offset:number,
  start:number,end:number,cueStart:number,cueEnd:number};
export type Plan={frames:number,fps:number,width:number,prefs:Record<string,string>,lang?:string,
  brand:{name:string,colors:[string,string],font:string,logo?:string},scenes:Scene[]};
type Paint=(asset:Media,scene:Scene,frame:number)=>React.ReactNode;
const clamp=(v:number,low=0,high=1)=>Math.max(low,Math.min(v,high));
const ease=(t:number)=>1-(1-clamp(t))**3;
const num=(v:number)=>String(v).padStart(2,'0');
const abs:React.CSSProperties={position:'absolute'};
const flex:React.CSSProperties={display:'flex',alignItems:'center',justifyContent:'center'};
const text:React.CSSProperties={direction:'rtl',fontFamily:'Studio,Arial,sans-serif',fontWeight:700};
// اتجاه الكتابة يتبع لغة النسخة. أوّل نسخة إنجليزية خرجت بـrtl فانقلبت
// «131049: refused for this one person» إلى «refused :131049» — النقطتان
// تقفزان والسطران ينعكسان. فالاتجاه خاصية لغة لا ثابت محرّك.
const writing=(p:{lang?:string}):React.CSSProperties=>
  ({...text,direction:(p.lang&&p.lang!=='ar')?'ltr':'rtl'});
const digits:React.CSSProperties={fontFamily:'Arial,sans-serif',direction:'ltr',fontWeight:700,fontVariantNumeric:'tabular-nums'};
export const cover:React.CSSProperties={height:'100%',width:'100%',display:'block',objectFit:'contain'};
export function checkLayout(){
  for(const el of document.querySelectorAll<HTMLElement>('[data-fit]')){
    if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)throw new Error('Text overflow: '+el.dataset.fit);
    // الهامش السفلي المعتمد ٣٤٠ بكسل، أي حدّ ١٥٨٠ لا ١٦١٠. وكان الحارس يفحص
    // التسمية وحدها ويترك شريط التقدّم بلا حراسة عند ١٦٢٢ — فخرق واحد وثلاثون
    // ملفاً مسلَّماً، كشفها check_frames.py بأثر رجعي.
    if(el.dataset.fit==='caption' && el.getBoundingClientRect().bottom > innerHeight*(1580/1920)+1)throw new Error('Caption outside safe zone');
  }
}
export async function loadFont(url:string){
  const face=new FontFace('Studio','url('+JSON.stringify(url)+')',{weight:'700'});
  document.fonts.add(await face.load());
  await document.fonts.ready;
}
function Finger({ink}:{ink:string}){
  return <svg width="84" height="100" viewBox="0 0 84 100" style={{filter:'drop-shadow(0 5px 6px #10133066)'}}>
    <path d="M28 87c-7-7-16-18-20-25-5-10 4-16 11-9l7 7V13c0-12 15-12 15 0v23c3-8 13-7 14 2 5-6 13-4 14 3 7-4 12 2 12 8v19c0 11-4 17-10 25H35Z" fill="#fff" stroke={ink} strokeWidth="4" strokeLinejoin="round"/>
  </svg>
}
function Device({asset,s,w,h,f,p,paint,active=true,bare=false}:{asset:Media,s:Scene,w:number,h:number,f:number,p:Plan,paint:Paint,active?:boolean,bare?:boolean}){
  const time=(f-s.start)/p.fps;
  const duration=(s.end-s.start)/p.fps;
  const tap=Math.min(.72,duration*.38);
  const focus=active?s.focus:null;
  const [x,y,bw,bh]=focus||[.3,.36,.4,.22];
  const [ink,accent]=p.brand.colors;
  const scale=Math.min(w/asset.w,h/asset.h);
  const iw=asset.w*scale,ih=asset.h*scale;
  const u=(w-iw)/2+(x+bw/2)*iw,v=(h-ih)/2+(y+bh/2)*ih;
  const intensity=({soft:.45,normal:.8,punch:1.12}[p.prefs.motion]??.8);
  const phase=ease((time-.13)/Math.max(.1,tap-.12))*(1-ease((time-duration*.76)/Math.max(.15,duration*.26)));
  const maxZoom=Math.min(1.72,.86*w/(bw*iw),.76*h/(bh*ih));
  const zoom=1+(focus?Math.max(0,maxZoom-1)*intensity*phase:.022*Math.sin(Math.PI*time/duration));
  const dx=clamp(w/2-u*zoom,w-w*zoom,0),dy=clamp(h/2-v*zoom,h-h*zoom,0);
  const pulse=clamp((time-tap)/.56);
  const tip=ease((time-tap+.37)/.29)*(1-ease((time-tap-.37)/.32));
  const ring=(44+100*pulse)*w/545;
  const X=u*zoom+dx,Y=v*zoom+dy;
  // هيكل الهاتف يُنصّف اللقطة داخل الكادر، فيخرج نصّ المنتج أصغر من أن يُقرأ.
  // bare يلغيه ويترك لوحاً يملأ الكادر: لِما يجب قراءته، لا لِما يُشاهَد فقط.
  // قيس قبل الاختيار: النصّ في الإطار النهائي كان ٢٠ بكسلاً داخل الهيكل.
  return <div style={bare
    ? {position:'relative',width:w+16,height:h+16,padding:8,boxSizing:'border-box',borderRadius:30,
       background:'#ffffff14',boxShadow:'0 24px 60px #02041577'}
    : {position:'relative',width:w+24,height:h+24,padding:12,boxSizing:'border-box',borderRadius:56,
       background:'linear-gradient(105deg,#bfc7d2,#4d5563 12%,#111520 34%,#3b4156 84%,#cbd1d6)',
       boxShadow:'inset 0 0 0 2px #cfd3e399,0 5px 0 #242838,0 13px 0 #151925,0 35px 80px #02041588'}}>
    <div style={{width:w,height:h,overflow:'hidden',borderRadius:bare?24:45,position:'relative',background:'#101520'}}>
      <div style={{...abs,inset:0,transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+zoom+')'}}>{paint(asset,s,f)}</div>
      {focus && p.prefs.pointer==='on'&&<>
        <div style={{...abs,left:X-ring/2,top:Y-ring/2,borderRadius:999,width:ring,height:ring,boxSizing:'border-box',border:'6px solid '+accent,opacity:1-pulse,
          boxShadow:'0 0 0 3px #14223955,0 0 28px '+accent+'aa',background:accent+'42'}}/>
        {tip>0&&<div style={{...abs,left:X-33,top:Y-9+45*(1-tip),transformOrigin:'33px 9px',opacity:tip,transform:'rotate(-22deg) scale('+(1.06-.22*Math.exp(-(((time-tap)*13)**2)))+')'}}><Finger ink={ink}/></div>}
      </>}
    </div>
  </div>
}
export function Reel({p,frame,paint,url}:{p:Plan,frame:number,paint:Paint,url:(name:string)=>string}){
  const i=p.scenes.findIndex(x=>frame>=x.start&&frame<x.end);
  if(i<0)throw new Error('Uncovered frame');
  const s=p.scenes[i],t=(frame-s.start)/p.fps,L=(s.end-s.start)/p.fps;
  const [ink,accent]=p.brand.colors;
  const speed=({calm:.77,normal:1,fast:1.34}[p.prefs.pace]??1);
  const mode=p.prefs.template,split=mode==='contrast'&&!!s.second,bare=mode==='screen';
  const list=mode==='steps',counter=mode==='counter',hero=mode==='hero-3d';
  const n=p.scenes.length;
  const intro=1-ease(t*speed/.4),outro=i===n-1?0:ease((t-L+.135)/.135);
  const tilt=({soft:.34,normal:.8,punch:1.25}[p.prefs.motion]??1);
  const turn=(i%2===0?-1:1)*tilt;
  const offset=(i?intro*130:0)-90*outro;
  const pop=1+(i===0?.13:.045)*intro*tilt-.035*outro;
  const bob=Math.sin(frame/p.fps*2.3)*9*tilt;
  const pan=hero?turn*(7*Math.cos(t*1.1)+intro*12):turn*(1.45+4*intro);
  const cap=ease((frame-s.cueStart+1)/(.18*p.fps));
  const logo=p.brand.logo;
  const bodyFont=s.caption.length>52?47:s.caption.length>33?53:61;
  const side=list?82:counter?58:0;
  return <div style={{...abs,overflow:'hidden',inset:0,width:1080,height:1920,background:ink,color:'#fff',direction:'ltr',...digits}}>
    <div style={{...abs,inset:0,background:'radial-gradient(ellipse 72% 56% at '+(45+18*Math.cos(frame/p.fps*.75))+'% 44%,'+accent+'3a,transparent 90%),linear-gradient(16deg,#04071888,transparent 75%)'}}/>
    <div style={{...abs,top:330,left:20,width:1040,height:1040,transform:'rotate('+(frame/p.fps*6)+'deg)'}}>
      {[0,1,2,3].map(j=><div key={j} style={{...abs,inset:45+j*63,border:'2px solid '+accent+(j%2?'17':'2a'),borderRadius:'45% 55% 54% 46%'}}/>)}
    </div>
    <div style={{...abs,left:87,right:121,top:110,display:'flex',alignItems:'center',justifyContent:'space-between',gap:32}}>
      <div style={{...digits,color:accent,display:'flex',alignItems:'baseline',gap:10,fontSize:41,letterSpacing:-1}}>
        {num(i+1)} <span style={{opacity:.67,fontSize:28,color:'#fff'}}>/ {num(n)}</span>
      </div>
      <div data-fit="brand" style={{...writing(p),...flex,maxWidth:665,whiteSpace:'nowrap',fontSize:34,letterSpacing:0,gap:18}}>
        {logo?<img src={url(logo)} style={{width:62,height:62,objectFit:'contain'}}/>:<span style={{width:19,height:19,background:accent,borderRadius:'6px 10px 3px 10px',transform:'rotate(20deg)'}}/>}
        {p.brand.name}
      </div>
    </div>
    <div data-fit="title" style={{...abs,...writing(p),...flex,top:201,left:77,width:890,height:147,textAlign:'center',lineHeight:1.22,
      fontSize:s.title.length>30?52:s.title.length>20?63:76,transform:'translateY('+(intro*15)+'px)',textWrap:'balance'}}>{s.title}</div>
    {counter&&<div style={{...abs,...digits,left:35,top:340,fontSize:290,letterSpacing:-20,color:accent,opacity:.86}}>{num(i+1)}</div>}
    {list&&<div style={{...abs,top:425,left:94,height:850,display:'flex',flexDirection:'column',justifyContent:'space-around',alignItems:'center'}}>
      {p.scenes.slice(Math.max(0,Math.min(i-2,n-6)),Math.max(0,Math.min(i-2,n-6))+6).map(x=>{
        const j=p.scenes.indexOf(x);
        return <div key={j} style={{...flex,...digits,width:91,height:91,fontSize:37,color:i===j?ink:'#fff',background:i===j?accent:'#ffffff13',
          borderRadius:30,opacity:j>i?.5:1,border:'2px solid '+(j===i?accent:'#ffffff14')}}>{j<i?'✓':num(j+1)}</div>
      })}
    </div>}
    <div style={{...abs,...flex,gap:32,top:368,left:side-13,width:1080,height:970,
      transform:'perspective(1200px) translate('+offset+'px,'+bob+'px) rotateY('+pan+'deg) rotateX('+(1.6*tilt*Math.sin(t))+'deg) scale('+pop+')'}}>
      {split&&s.second&&<Device s={s} asset={s.second} w={409} h={774} f={frame} p={p} paint={paint} active={false}/>}
      <Device asset={s.asset} s={s} bare={bare} w={bare?1000:(split?409:527)} h={bare?880:(split?774:937)} f={frame} p={p} paint={paint}/>
    </div>
    {/* التسمية تُزاح ١٥ بكسلاً لأسفل أثناء ظهورها (translateY)، فموضعها الثابت
        وحده لا يكفي: الحدّ يُقاس على أدنى موضع تبلغه الحركة لا على موضع السكون. */}
    {frame>=s.cueStart && frame<s.cueEnd&&<div style={{...abs,bottom:400,left:68,width:884,...flex}}>
      <div data-fit="caption" style={{...writing(p),boxSizing:'border-box',maxWidth:878,maxHeight:211,
         padding:'16px 32px 20px',background:'#070c19f2',borderRadius:37,border:'2px solid #ffffff21',boxShadow:'0 18px 34px #03051b42',
         fontSize:bodyFont,lineHeight:1.35,textAlign:'center',textWrap:'balance',transform:'translateY('+(15*(1-cap))+'px) scale('+(0.95+.05*cap)+')',opacity:.76+.24*cap}}>
        {s.caption}
      </div>
    </div>}
    <div style={{...abs,display:'flex',gap:10,left:82,right:130,bottom:352,flexDirection:'row-reverse'}}>
      {p.scenes.map((x,j)=><div key={j} style={{height:8,flex:1,borderRadius:99,background:'#ffffff2b',overflow:'hidden'}}>
        <div style={{height:'100%',width:100*clamp((frame-x.start+1)/(x.end-x.start))+'%',float:'right',background:accent}}/>
      </div>)}
    </div>
    {i>0&&intro>.01&&<div style={{...abs,top:0,bottom:0,left:0,width:160,background:accent+'96',transform:'translateX('+(1240*(1-intro)-165)+'px) skew(-9deg)'}}/>}
  </div>
}
