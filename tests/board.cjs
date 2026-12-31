/* لوحة الاستوديو. يشغّل القالب google-app/Dashboard.html في صفحة مصغّرة بلا شاشة، ثم في Chromium إن كان Playwright مثبّتاً.
   كل البيانات هنا مخترعة. لا يُقرأ أي مشروع حقيقي.   node tests/board.cjs */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),copy=x=>JSON.parse(JSON.stringify(x));
const template=read('google-app/Dashboard.html'),scriptOf=html=>html.split('<script>')[1].split('</script>')[0];

/* ── صفحة مصغّرة ── o: hash، framed داخل إطار، viewer ومعه سجلّ عارض Google، clipboard ‏('ok' أو 'denied' أو null)، store ما حفظه الجهاز من قبل، storage:false حفظ ممنوع، now ساعة الجهاز، html صفحة غير القالب */
function boot(data,o={}){
  const els={},on={},wins={},store={...o.store},log={history:[],viewer:[],copied:null,selected:'',focus:'',exec:0},timers=[];
  class El{
    constructor(id){
      Object.assign(this,{id,value:'',innerHTML:'',textContent:'',hidden:false,disabled:false,open:false,dataset:{},style:{setProperty(){}},tagName:'DIV',on:{},scrollTop:0});
      const c=this.names=new Set();this.classList={add:k=>c.add(k),remove:k=>c.delete(k),toggle:k=>c.has(k)?c.delete(k):c.add(k)}
    }
    addEventListener(k,f){this.on[k]=f} focus(){log.focus=this.id} select(){log.selected=this.value} setSelectionRange(){} click(){} scrollIntoView(){}
    close(){this.open=false;this.on.close?.()} showModal(){this.open=true}
    setAttribute(k,v){this[k]=v} removeAttribute(k){delete this[k]} getAttribute(k){return this[k]}
    querySelector(q){return q==='[data-back]'&&this.innerHTML.includes('data-back')?{}:null} querySelectorAll(){return[]} replaceChildren(){this.innerHTML=''}
  }
  const el=k=>els[k]??=new El(k);
  el('payload').textContent=typeof data==='string'?data:JSON.stringify(data);
  const document={getElementById:el,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(k,f)=>(on[k]??=[]).push(f),execCommand:()=>{log.exec++;return o.clipboard==='old'}};
  const window={addEventListener(k,f){(wins[k]??=[]).push(f)},scrollTo(_,y){window.scrollY=y},scrollY:0};window.self=window;window.top=o.framed?{}:window;
  /* سجل المتصفح وسجلّ العارض: خطوات وموضع. الرجوع يصل الصفحة بعد أن ينتهي ما ضغطه المالك، كما في المتصفح */
  const steps=[{state:null,hash:o.hash||''}],late=[];let pos=0;
  const step=how=>(state,_,url)=>{log.history.push(how);if(how==='push')steps.length=++pos;steps[pos]={state,hash:url||ctx.location.hash};history.state=state;ctx.location.hash=steps[pos].hash};
  const history={state:null,pushState:step('push'),replaceState:step('replace'),back(){history.go(-1)},
    go(n){log.history.push('go');late.push(()=>{if(!steps[pos+n]){log.left=true;return}pos+=n;history.state=steps[pos].state;ctx.location.hash=steps[pos].hash;(wins.popstate||[]).forEach(f=>f({state:history.state}))})}};
  const flush=()=>{while(late.length)late.shift()()};
  const seen=[null];let spot=0,heard=()=>{};
  if(o.viewer)window.google={script:{history:{push(state){log.viewer.push('push');seen.length=++spot;seen.push(state)},replace(state){log.viewer.push('replace');seen[spot]=state},setChangeHandler(f){heard=f}}}};
  const Clock=o.now?class extends Date{constructor(...a){a.length?super(...a):super(o.now)}static now(){return Date.parse(o.now)}}:Date;
  const navigator={clipboard:o.clipboard===null?undefined:{writeText:async t=>{if(o.clipboard&&o.clipboard!=='ok')throw Error('NotAllowedError');log.copied=t}}};
  const ctx=vm.createContext({URL,URLSearchParams,TextDecoder,document,window,history,navigator,atob,console,getSelection:()=>null,Date:Clock,location:{hash:o.hash||''},
    setTimeout:f=>timers.push(f),clearTimeout(){},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}});
  /* إطار يمنع الحفظ على الجهاز: مجرد ذكر localStorage يرمي خطأً كما في المتصفح */
  if(o.storage===false)Object.defineProperty(ctx,'localStorage',{get(){throw Error('SecurityError')}});
  const run=s=>vm.runInContext(s,ctx);
  run(scriptOf(o.html||template));
  /* عنوان النافذة يوضع نصاً، فيُقرأ هنا كما يكتبه المتصفح في الصفحة */
  const html=()=>el('page').innerHTML,card=()=>el('dtitle').textContent.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+' '+el('dtext').innerHTML+el('dfoot').innerHTML;
  return{run,el,store,log,html,card,ctx,window,
    page(r){run('go('+JSON.stringify(r)+')');flush();return html()},
    op:(k,id='')=>{const r=run('ops['+JSON.stringify(k)+']('+JSON.stringify(id)+')');flush();return r},
    /* زر الرجوع في الهاتف. left: خرج المالك من الصفحة كلها */
    back(){if(o.viewer){if(!spot){log.left=true;return}heard({state:seen[--spot]})}else{history.go(-1);log.history.pop();flush()}},
    fire:(k,ev)=>(on[k]||[]).forEach(f=>f(ev)),
    type(id,v){el(id).value=v;on.input.forEach(f=>f({target:Object.assign(el(id),{id})}));while(timers.length)timers.shift()()},
    pick(id,v){el(id).value=v;on.change.forEach(f=>f({target:Object.assign(el(id),{id})}))},
    open:body=>el('file').onchange({target:{files:[{size:body.length,text:async()=>body}]}}),
    routes:()=>['home','projects','gallery','gallery?what=pictures','gallery?state=work','gallery?state=past','studies','ops','backstage',...run('Object.keys(pages)'),...run('P.map(p=>p.id)').flatMap(id=>['project/'+id,...run('Object.keys(subs)').map(k=>'project/'+id+'/'+k)])]}
}
/* النص كما يُقرأ: بلا وسوم ولا رسوم */
const plain=s=>String(s).replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[\s\u00a0]+/g,' ').trim();
const count=(s,x)=>s.split(x).length-1;
/* كـ assert.match، لكن الخطأ يعرض موضعه وحده لا الصفحة كلها */
const has=(s,re,at='')=>{if(!re.test(s))assert.fail(at+' لا نجد '+re+' في: '+plain(s).slice(0,700))};
const lacks=(s,re,at='')=>{const m=String(s).match(re);if(m)assert.fail(at+' وجدنا '+re+' عند: '+String(s).slice(Math.max(0,m.index-120),m.index+200))};
/* كل صفحة تُرسم، وفيها كلام، ولا يتسرّب إليها فراغ برمجي ولا معرّف مكرر */
function sound(b,routes=b.routes()){
  for(const r of routes){
    const v=b.page(r),t=plain(v);
    assert.ok(t.length>30,r+' فارغة');lacks(t,/undefined|NaN|\[object|\bnull\b/,r);
    const ids=[...v.matchAll(/\sid="([^"]*)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,r+': معرّف مكرر');assert.ok(!ids.includes(''),r)
  }
  return routes.length
}

/* ── تقرير مخترع بحقول اليوم كلها ── */
const AT='2026-12-18T14:00:00+03:00',DAY=864e5,ago=d=>new Date(Date.parse(AT)-d*DAY).toISOString();
const SHOT='data:image/webp;base64,UklGRhYAAABXRUJQVlA4TAoAAAAvAAAAAEX/I/of',did=x=>('file-'+x+'-0000000000').slice(0,40);
const film=(id,title,d,o={})=>({id,title,channel:'',next:'',version:'v1',filename:id+'.mp4',owner:'المالك',note:'',stage:'ready',date:ago(d).slice(0,10),seconds:34,views:null,retention:null,
  drive:{id:did(id),status:'checksum-verified',hash:'ab'.repeat(32)},meter:{tokens:null,usd:null,partial:true,lastDelta:null},fees:[],opening:'',lang:'ar',pair:id,state:'delivered',step:'',workedAt:null,
  edition:1,delivered:true,deliveredAt:ago(d),replacedBy:'',thumb:SHOT,...o});
const making=(id,title,step,o={})=>film(id,title,0,{stage:'edit',state:'making',step,drive:null,delivered:false,deliveredAt:null,workedAt:ago(.1),thumb:'',seconds:null,...o});
const picture=(id,label,kind,d,o={})=>({id,kind,label,title:'',lang:'ar',edition:1,madeAt:ago(d),drive:{id:did(id)},thumb:SHOT,w:120,h:150,...o});
const base=(id,name,o={})=>({id,name,goal:'',market:'',dialect:'',next:'',monthlyBudget:null,videos:[],notes:[],accounts:[],competitors:[],events:[],website:'',store:'',ios:'',family:'independent',
  color:{vivid:'#0b6bd3',light:'#ffffff',ink:'#111827',on:'#ffffff',pop:'#ffc83d',soft:'#d9b23f',deep:'#111827'},folder:did('box-'+id),facts:[],avoid:[],factsAt:'',arabicOnly:false,narrators:[],logo:SHOT,logoGround:'#FFFFFF',pictures:[],...o});
function report(o={}){
  const scent=base('sham-scent','عطور الشام كوزمتكس',{market:'العراق',website:'https://scent.example/',arabicOnly:true,facts:['التوصيل خلال النهار.'],avoid:['لا وعد بنتيجة.'],factsAt:'2026-12-17',
    narrators:[{lang:'ar',name:'Nasreen - Clear',dialect:'شامية',locked:true,at:'2026-12-16'}],
    videos:[film('umbrella','المظلة نسيتها عندكم',.1),film('umbrella-en','You left your umbrella',.1,{lang:'en',pair:'umbrella',seconds:36}),film('late','وين الطلب؟',.2,{edition:2,pair:'late',seconds:103,opening:'وين صار الطلب؟'}),
      film('late-old','وين الطلب؟',3,{pair:'late',state:'replaced',stage:'hold',replacedBy:'late'}),film('stopped','فكرة موقوفة',4,{state:'stopped',stage:'hold',drive:null,next:'طلبت إيقافه'}),making('box','صندوق بلا اسم','voice')],
    pictures:[picture('scent-list-poster-ar','ملصق','poster',.1),picture('scent-list-poster-en','ملصق','poster',.1,{lang:'en'}),picture('scent-list-story-ar','ستوري','story',.1,{w:90,h:160})],
    events:[{id:'made',supersedes:'',at:ago(.1),role:'editor',mode:'agent',status:'done',title:'مونتاج المظلة',executor:'',question:'',action:'',queries:[],result:'وصلت النسخة',decision:'',next:'',limit:'',rivals:[],sources:[],video:'umbrella',research:false,channel:'',owner:''}],
    studio:{brand:{name:'عطور الشام',audience:'بنات المدينة',dialect:'شامية',fontName:'Cairo',colors:['#0b6bd3'],settings:{},voiceReason:'',voiceLocked:true,voiceAt:'2026-12-16T10:00:00+03:00',voiceProfile:{gender:'بنت',tone:'هادئة',pace:'طبيعية',pronunciation:''},voiceDialect:'شامية',voiceSample:'b',provider:'ElevenLabs',voice:'Nasreen - Clear',model:'eleven_v3',logo:true},
      shots:[],ideas:[],references:[],feedback:[],takes:[],tests:[],reviews:[],narrations:[{video:'umbrella',take:'take-01',narrator:'Nasreen - Clear',at:ago(.2),status:'ready',model:'eleven_v3',credits:300,characters:310,seconds:34}],
      runs:[{id:'cut-1',video:'umbrella',idea:'',seconds:34,opening:'نسيت المظلة؟',settings:{},why:[],engine:'local',status:'review',fps:30,timeline:[{shot:'a',title:'باب المحل',caption:'',start:0,end:300},{shot:'b',title:'المظلة في الزاوية',caption:'',start:300,end:1020}]}]}});
  const micro=base('micro-mart','مايكرو مارت',{family:'lynomia',market:'الخليج',narrators:[{lang:'ar',name:'Salman - Gulf',dialect:'خليجية',locked:true,at:'2026-12-15'},{lang:'en',name:'Oliver',dialect:'',locked:true,at:'2026-12-15'}],
    videos:Array.from({length:12},(_,i)=>film('w'+i,'حكاية رقم '+(i+1),1+i))});
  const talk=base('zenotak','زينوتاك',{family:'lynomia',market:'واتساب',videos:[making('door','مين دقّ الباب؟','rendered'),making('key','المفتاح الضايع','script')]});
  return{schema:2,demo:false,at:AT,account:{},cycle:null,activity:[],projects:[scent,micro,talk],
    waiting:[{project:'micro-mart',kind:'account',video:'',title:'حسابات التواصل',text:'حساب مستقل أم حساب الشركة؟',since:'2026-12-16'}],...o}
}
const packs=(status='ready')=>({schema:1,checked:'2026-12-18',platforms:{instagram:{name:'إنستغرام'},tiktok:{name:'تيك توك'}},projects:[{id:'sham-scent',name:'',url:'',counts:{},
  pages:{platforms:{instagram:{name:'عطور الشام',bio:'عطور توصل لبابك'}},strategy:'الزائر يفهم من أول نظرة.'},
  items:[{item:'umbrella',kind:'video',lang:'ar',asset:{fileId:did('umbrella')},message:'لا تنسَ شيئاً',cover:{title:'نسيت المظلة؟',scene:0},status,problems:[],warnings:[],platforms:{instagram:{format:'reel',caption:'نسيت المظلة عندنا',hashtags:['#عطور','#شام'],alt:'رجل ومظلة'},tiktok:{format:'video',caption:'مين نسي؟',hashtags:['#عطور']}}},
    {item:'late',kind:'video',lang:'ar',asset:{fileId:did('late')},message:'',cover:null,status:'missing',problems:[],warnings:[],platforms:{}}]}]});
module.exports={packed,boot,plain,count,has,lacks,sound,report,rich,room,packs,film,base,template,scriptOf,AT};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});

/* ── ١. ملف القالب نفسه ── */
function checkFile(){
  assert.equal(count(template,'__STUDIO_V2__'),1);
  assert.ok(template.includes('<script id="payload" type="application/json">__STUDIO_V2__</script>'));
  assert.equal(count(template,'<script'),2);
  has(template,/<html dir="rtl" lang="ar">/);has(template,/name="viewport" content="width=device-width/);has(template,/name="referrer" content="no-referrer"/);
  /* لا طلب إلى أي عنوان: لا خط ولا صورة ولا برنامج من خارج الملف، ولا إرسال */
  lacks(template,/(?:src|srcset|action)\s*=\s*["']?(?:https?:)?\/\//i);lacks(template,/\burl\(\s*["']?(?!data:)/);lacks(template,/@import|<link[^>]+href="(?!data:)|<iframe|<form/i);
  lacks(template,/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|serviceWorker|new Image|\beval\(|new Function/);
  has(template,/@font-face\{[^}]*data:font\/woff2;base64/);has(template,/SIL OPEN FONT LICENSE/);has(read('motion/fonts/OFL-Beiruti.txt'),/SIL OPEN FONT LICENSE/);
  /* لون علامة المشروع الداكن يعمل حين يكون الجهاز داكناً، وحين يختاره المالك من الزر */
  assert.equal(count(template,' .book{--line:var(--ud)}'),2);has(template,/@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-theme=light\]\) \.book\{--line:var\(--ud\)\}\}/);
  lacks(template,/letter-spacing/,'الحروف العربية لا تُباعَد');has(template,/prefers-reduced-motion/);has(template,/:focus-visible/);
  lacks(template,/>\s*(انشر|جدول النشر|أرسل الآن)/,'الصفحة لا تنشر ولا ترسل');
  /* دالّة باسم موجود تلغي الأولى بلا خطأ. ولا صيغة لا يعرفها هاتف قديم: خطأ واحد في القراءة يوقف الصفحة كلها */
  const code=scriptOf(template),names=[...code.matchAll(/^(?:async )?function (\w+)/gm)].map(m=>m[1]);assert.deepEqual(names.filter((n,i)=>names.indexOf(n)!==i),[],'دالّة باسم مكرّر');lacks(code,/\(\?<[=!]/);
  /* القواميس الأربعة كما يقرؤها publish_board.py، وفيها كل دور ومرحلة تقبلها الأدوات */
  const dict=name=>{const m=template.match(new RegExp('\\bconst '+name+'=\\{([^}]*)\\}'));assert.ok(m,name);return new Set([...m[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:/g)].map(x=>x[1]))};
  const known=(file,name)=>[...read(file).match(new RegExp('\\b'+name+'\\s*=\\s*\\{([^}]*)\\}'))[1].matchAll(/"([a-z_]+)"\s*:/g)].map(x=>x[1]);
  const need={roles:known('team.py','ROLES'),stage:known('board.py','STAGES'),stat:['done','working','planned','review','blocked'],mode:['role','agent','human','job']};
  for(const [k,l] of Object.entries(need)){const d=dict(k);assert.ok(l.length>3);for(const x of l)assert.ok(d.has(x),k+' ينقصه '+x)}
}

/* ── ٢. تقرير بالصيغة القديمة: كل ما كان يعرضه القالب السابق ── */
async function checkDemo(){
  const data=JSON.parse(read('examples/studio-demo.json')),examples=read('examples/Studio-V3.html');data.projects[0].studio=JSON.parse(read('examples/production-demo.json'));{const more=JSON.parse(read('examples/hub-demo.json'));data.hub=more.hub;data.projects[0].hub=more.project}
  assert.equal(scriptOf(template),scriptOf(examples),'أعد توليد المثال: python3 examples/build_v3.py');
  assert.deepEqual(JSON.parse(examples.split('<script id="payload" type="application/json">')[1].split('</script>')[0]),data);
  const b=boot(data),{page,run,card}=b;
  has(b.html(),/منيو رقمي/);has(b.html(),/بيانات تجريبية/);
  const routes=sound(b)+sound(b,data.projects.flatMap((_,i)=>['project/'+i,'project/'+i+'/studio']));
  has(page('project/0/research'),/Foodics/);lacks(page('project/0/research'),/حسابَي اختبار/);
  has(page('project/0/accounts'),/إنستغرام/);has(page('project/0/accounts'),/@menu_demo/);has(page('project/0/work'),/تقديم شاشة الهاتف/);
  /* لا يختلط مشروع بآخر: لا سجل ولا منافس ولا فيديو من غيره في صفحاته */
  for(const [i,p] of data.projects.entries())for(const k of run('Object.keys(subs)').concat('')){
    const v=plain(page('project/'+p.id+(k&&'/'+k)).replace(/<nav class="turn"[\s\S]*?<\/nav>/,'').replace(/<a class="back"[\s\S]*?<\/a>/,''));
    for(const q of data.projects)if(q!==p)for(const x of [...q.events,...q.videos])assert.ok(!v.includes(x.title),p.id+'/'+k+' فيه «'+x.title+'» من '+q.id);
    if(i!==0)lacks(v,/سامر/)
  }
  has(page('project/1/team'),/محلل المنافسين/);has(page('project/1/rivals'),/Chatwoot/);
  /* الراوي ورمز عيّنته على بطاقة المشروع، وفي ملخّصه، وفي استوديو الصوت */
  const studio=page('project/0/studio');
  has(studio,/ElevenLabs/);has(plain(studio),/الراوي سامر \(مثال\) العيّنة المختارة B/);has(plain(studio),/عيّنة B: سامر \(مثال\) ، شامية، ٤ ث، [^.]*وهي المختارة/);assert.equal(count(studio,'وهي المختارة'),1);
  has(studio,/جرّب راوياً آخر/);has(page('project/1/studio'),/بانتظار اختيارك/);
  for(const r of ['home','projects'])has(plain(page(r)),/بصوت سامر \(مثال\) ، العيّنة B/,r);
  has(plain(page('project/0')),/سامر \(مثال\) شامية، حوارية دافئة ثُبّت الجمعة ١٨ ديسمبر، العيّنة B/);
  has(page('project/1'),/الراوي بانتظار اختيارك/);
  run('voiceDialog(P[0])');has(card(),/نوع الصوت/);has(b.el('prompt').value,/انتظروا اختياري/);has(b.el('prompt').value,/ثلاث عيّنات/);
  has(page('project/0/studio'),/هاتف ثلاثي الأبعاد/);lacks(page('project/1/studio'),/هاتف ثلاثي الأبعاد/);
  has(page('project/0/vault'),/الافتتاحية/);has(page('project/0/vault'),/الدليل/);has(page('project/0/lab'),/هل سؤال الزبون يشد الانتباه/);has(page('project/0/lab'),/لم تصل قياسات/);
  has(page('project/0'),/href="#project\/menu\/studio"[^]*غرفة الإنتاج/);
  b.op('noteRun','menu|'+data.projects[0].studio.runs[0].id);has(card(),/هذا الفيديو وحده/);has(b.el('prompt').value,/تنطبق على هذا الفيديو وحده/);
  b.op('order','menu|vault');has(b.el('prompt').value,/منافسينا/);
  assert.equal(run('E.length'),10);assert.equal(run('R.length'),5);
  run("eventInfo(E.find(e=>e.id==='qr-review'))");has(card(),/Foodics free QR setup/);has(card(),/ملف Zyda/);
  run('rivalInfo(R[0])');has(card(),/سجل الرصد/);has(plain(card()),/كيف يعرض Foodics/);
  run("open([...FX.values()].find(x=>x.vs.some(k=>k.v.id==='scan')).id)");has(card(),/تقديم شاشة الهاتف إلى أول ثانية/);lacks(card(),/أعتمده/);
  b.op('note',run("[...FX.values()].find(x=>x.vs.some(k=>k.v.id==='scan')).id"));has(card(),/أعجبني/);lacks(card(),/أعتمده/,'لا اعتماد لفيديو لم يصل');
  /* موعد مراجعة لم يحن بعد لا يُقرأ كأنه «منذ» */
  has(plain(page('home')),/موعده السبت ١٩ ديسمبر/);
  for(const bad of ['javascript:alert(1)','https://u:p@example.com','http://example.com','data:text/html,x'])assert.equal(String(run('safe('+JSON.stringify(bad)+",'a')")),'',bad);
  /* تعريف مشروع: رابط فيه رمز يُرفض، والناقص يُسأل عنه */
  run('intake()');b.type('i-name','مشروع');b.type('i-site','https://example.org/?token=test');await run('copyNow()');
  has(b.el('copyStatus').textContent,/راجع|احذفه/);assert.equal(b.log.copied,null);
  b.type('i-site','https://example.org/');await run('copyNow()');has(b.log.copied,/اسألوني عن الروابط الناقصة/);has(b.log.copied,/https:\/\/example\.org\//);
  b.type('l-tiktok','http://tiktok.com/@x');await run('copyNow()');has(b.el('copyStatus').textContent,/تيك توك/);
  assert.throws(()=>run('assign({schema:1})'));assert.throws(()=>run('assign({...D,projects:[P[0],P[0]]})'));assert.throws(()=>run("assign({...D,at:'أمس'})"));
  assert.throws(()=>run('assign({...D,at:7})'),'تاريخ مكتوب رقماً');assert.throws(()=>run('assign({...D,projects:[{...P[0],events:[{...P[0].events[0],at:7}]}]})'));
  /* فتح تقرير آخر من الجهاز: يُهرَّب نصّه، والتالف يُرفض ويبقى السابق */
  const mine=copy(data);mine.demo=false;mine.projects[0].name='<img onerror="injected">';
  await b.open(JSON.stringify(mine));lacks(b.html(),/بيانات تجريبية/);run('about()');has(card(),/تقرير خاص بك وحدك/);
  assert.ok(!b.html().includes('<img onerror'));assert.ok(b.html().includes('&lt;img onerror'));
  const old=copy(mine);delete old.projects[0].studio;await b.open(JSON.stringify(old));has(page('project/0/studio'),/لم تُسجَّل هوية/);
  mine.projects[0].studio.runs[0].opening='<svg onload=alert(1)>';await b.open(JSON.stringify(mine));assert.ok(page('project/0/studio').includes('&lt;svg onload'));assert.ok(!b.html().includes('<svg onload'));
  const torn=copy(mine);torn.projects[0].studio.references[0].motion=null;torn.projects[0].name='تالف';
  await b.open(JSON.stringify(torn));assert.ok(page('project/0/studio').includes('&lt;svg onload'));assert.ok(!page('home').includes('تالف'));has(b.el('msg').textContent,/تعذّر فتح الملف/);
  await b.open('bad');assert.equal(run('D.demo'),false);assert.equal(run('P.length'),3);
  await b.open(JSON.stringify({...mine,projects:[]}));has(b.html(),/أضف أول مشروع/);
  return routes
}

/* ── ٣. تقرير اليوم: ما وصل، وما يُصنع، وما ينتظر القرار ── */
function checkHome(){
  const b=boot(report(),{now:'2026-12-18T14:20:00+03:00'}),t=plain(b.html());
  has(t,/الجمعة ١٨ ديسمبر/);has(t,/قبل ٢٠ دقيقة/);
  /* النسختان عمل واحد: فيديوهان وصورتان، لا ثلاثة وثلاث */
  has(t,/وصل اليوم فيديوهان وصورتان \. قيد العمل ٣ فيديوهات \. قرار واحد ينتظرك: حسابات التواصل/);
  /* الرقم المضغوط ونقطته قطعة لا تنكسر، فلا تنزل النقطة وحدها إلى سطر */
  const say=b.html().match(/<p class="say">([\s\S]*?)<\/p>/)[1];
  lacks(say.replace(/<span class="nb"><button[^>]*>[^<]*<\/button>\.<\/span>/g,''),/<\/button>\s*\./);assert.equal(count(say,'class="nb"'),2);has(template,/\.nb\{[^}]*white-space:nowrap/);
  has(b.html(),/data-op="answer" data-id="0"/);b.op('answer','0');has(b.card(),/حساب مستقل أم حساب الشركة/);b.type('a-text','حساب مستقل');has(b.el('prompt').value,/ردّي على «حسابات التواصل» في مشروع مايكرو مارت\.\nحساب مستقل/);
  has(plain(boot(report({waiting:[]})).html()),/لا قرار ينتظرك/);
  /* أسئلة المدير المرقّمة: تحت أقسامها، أولها ثمانية والباقي بضغطة، ثم ما تجمعه اللوحة وحدها. وأسطر السؤال تبقى أسطراً */
  const asks=Array.from({length:10},(_,i)=>({project:i?'sham-scent':'',kind:'question-'+(i+1),video:'',title:(i+1)+'. سؤال',text:'أ) أول؟\nب) ثانٍ؟',since:'',part:i<4?'يوقف شغلاً جاهزاً':'معلومات',films:[],links:[]}));
  asks[1].films=['umbrella','umbrella-en','box'];asks[2].films=['umbrella','umbrella-en'];asks[3].links=[{title:'نصّ القرار',url:'https://example.org/a'},{title:'مكسور',url:'javascript:alert(1)'}];
  const q=boot(report({waiting:[...asks,...report().waiting]})),shown=()=>count(q.html(),'<article class="ask">');
  assert.equal(shown(),8);has(plain(q.html()),/١١ قراراً تنتظرك، أولها: 1\. سؤال/);has(plain(q.html()),/يوقف شغلاً جاهزاً 1\. سؤال/);has(plain(q.html()),/اعرض ٣ قرارات غيرها/);lacks(q.html(),/javascript:/);
  has(q.html(),/<a class="b" [^>]*href="https:\/\/example\.org\/a">نصّ القرار<\/a>/);has(plain(q.html()),/رقم السؤال وجوابه/);lacks(plain(b.html()),/رقم السؤال وجوابه/);
  /* الفيلم بلغتيه زر واحد. وحين يسمّي السؤال فيلمين يحمل كل زر اسم فيلمه */
  const cards=q.html().split('<article class="ask">').slice(1);assert.equal(count(cards[1],'data-op="film"'),2);has(plain(cards[1]),/افتح «المظلة نسيتها عندكم»/);assert.equal(count(cards[2],'data-op="film"'),1);has(plain(cards[2]),/افتح الفيديو/);
  q.op('grow','asks|8|56');assert.equal(shown(),11);has(plain(q.html()),/وغيرها حسابات التواصل/);
  q.op('answer','9');has(q.card(),/<span class="pre">أ\) أول؟\nب\) ثانٍ؟<\/span>/);q.type('a-text','نعم');has(q.el('prompt').value,/ردّي على «10\. سؤال» في مشروع عطور الشام كوزمتكس\.\nنعم/);
  /* عمر التقرير يُقرَّب إلى الأقل، وبعد يوم يُطلب تقرير أحدث */
  const late=plain(boot(report(),{now:'2026-12-22T01:00:00+03:00'}).html());has(late,/قبل ٣ أيام/);has(late,/مضى على هذا التقرير ٣ أيام\. اطلب تقريراً أحدث/);
  /* المدة كما تُقال، والنسختان في شارة */
  has(b.html(),/<span class="len">٣٤ ث<\/span><span class="len two">نسختان<\/span>/);has(b.html(),/<span class="len">١:٤٣ د<\/span>/);assert.ok(!plain(template).includes('٠:٣'));
  /* شريط المشروع كله رابط واحد، ولا زر صغيراً داخله */
  const bands=b.page('projects').match(/<a class="band"[\s\S]*?<\/a>/g);assert.equal(bands.length,3);for(const x of bands)lacks(x.slice(3),/<a |<button/);
  has(plain(bands[0]),/عطور الشام كوزمتكس/);b.op('set','fam|lynomia');assert.equal(count(b.html(),'class="band"'),2);b.op('set','fam|');
  return b
}

/* ── ٤. «منذ زيارتك السابقة»: واحد أو اثنان جديدان لا يتركان الصف ناقصاً ولا يُخفيان ما قبلهما ── */
function checkVisits(){
  const seen=d=>({'studio-desk':JSON.stringify({at:ago(d)})}),tiles=b=>[...b.html().match(/<section><div class="day[\s\S]*?<\/section>/)[0].matchAll(/<button type="button" class="shot[^>]*data-id="([^"]+)">([\s\S]*?)<\/button>/g)].map(m=>[m[1],m[2].includes('isnew')]);
  const now='2026-12-18T14:20:00+03:00',first=boot(report(),{now});has(plain(first.html()),/وصل اليوم/);assert.deepEqual(tiles(first).map(x=>x[1]),[true,true,...Array(6).fill(false)],'أول زيارة: الجديد هو ما وصل في يوم التقرير');assert.equal(JSON.parse(first.store['studio-desk']).at,AT,'الزيارة تُحفظ على الجهاز');
  const two=boot(report(),{now,store:seen(.5)}),l=tiles(two);
  has(plain(two.html()),/وصل منذ زيارتك السابقة فيديوهان/);assert.equal(l.length,8);assert.deepEqual(l.map(x=>x[1]),[true,true,false,false,false,false,false,false]);has(plain(two.html()),/آخر ما وصل/);
  const one=boot(report(),{now,store:seen(.15)});has(plain(one.html()),/وصل منذ زيارتك السابقة فيديو واحد/);assert.deepEqual(tiles(one).map(x=>x[1]),[true,...Array(7).fill(false)]);
  /* ما فُتح من قبل يتأخر، وما لم يُفتح يبقى أمامه */
  const opened=boot(report(),{now,store:{'studio-desk':JSON.stringify({at:ago(.15),opened:[did('late'),did('w0')]})}}),ids=tiles(opened).map(x=>x[0].split('/').pop());assert.equal(ids[0],'umbrella');assert.ok(!ids.includes('late')&&!ids.includes('w0'),ids.join());
  has(plain(boot(report(),{now,store:{'studio-desk':JSON.stringify({at:'2026-12-19T09:00:00+03:00'})}}).html()),/فتحتَ من قبل تقريراً أحدث من هذا/);
  /* الصف كله جديد: لا علامة على كل صورة. ولا جديد: لا علامة، ولا وعد بجديد */
  const all=boot(report(),{now,store:seen(30)});has(plain(all.html()),/وصل منذ زيارتك السابقة ١٤ فيديو/);assert.ok(tiles(all).every(x=>!x[1]));
  const none=boot(report(),{now,store:seen(.05)});has(plain(none.html()),/لم يصل جديد منذ زيارتك السابقة\./);assert.equal(tiles(none).length,8);assert.ok(tiles(none).every(x=>!x[1]));
  /* نسخة حلّت محلها أحدث منها لا تُسمّى جديدة، ولو وصلت بعد الزيارة السابقة */
  const past=boot(report(),{now,store:seen(3.5)}).page('gallery?state=past');has(past,/نسخة سابقة/);lacks(past,/isnew/);
  /* فتح التقرير نفسه مرة ثانية لا يمحو علامات الجديد */
  const twice=boot(report(),{now,store:two.store});assert.deepEqual(tiles(twice),l);has(plain(twice.html()),/وصل منذ زيارتك السابقة فيديوهان/)
}

/* ── ٥. المشروع وفصوله، والمعرض، والبحث ── */
function checkPages(b){
  const v=b.page('project/sham-scent'),toc=[...v.matchAll(/data-chapter="(\w+)"[^>]*>([^<]+)(?:<span>([^<]+)<\/span>)?/g)].map(m=>[m[1],m[2],m[3]||'']);
  assert.deepEqual(toc.map(x=>x[0]),['films','work','pics','voice','says','behind']);assert.deepEqual(toc[0],['films','الفيديوهات','٢']);
  for(const [id] of toc)assert.equal(count(v,'id="'+id+'"'),1,id);
  has(plain(v),/Nasreen - Clear شامية، هادئة ثُبّت الأربعاء ١٦ ديسمبر، العيّنة B/);has(plain(v),/هذا المشروع بالعربية فقط، كما طلبت/);has(plain(v),/نقوله التوصيل خلال النهار/);has(plain(v),/لا نقوله لا وعد بنتيجة/);
  has(v,/نسخ سابقة وموقوفة \(٢\)/);has(plain(v),/المشروع السابق|المشروع التالي/);has(plain(v),/لا أفكار ولا حسابات مسجّلة لهذا المشروع بعد/);
  has(v,/href="https:\/\/drive\.google\.com\/drive\/folders\/file-box-sham-scent/);has(b.el('hop').innerHTML,/مشروع آخر/);assert.equal(count(b.el('hop').innerHTML,'<option value="'),3);
  /* علامات المشروع الصغيرة ظاهرة على الفاتح والداكن مهما كان لونه */
  const inks=['#073524','#F6B900','#FFFFFF','#000000','#565c5f','#0b6bd3'].flatMap(vivid=>['#F4B8A8','#111111','#ffffff'].map(pop=>({vivid,pop,on:'#ffffff',ink:'#101010'}))),k=boot(report({waiting:[],projects:inks.map((color,i)=>base('c'+i,'لون '+i,{color}))}));
  for(const [c,tone] of k.run('P.map(p=>[p.color.vivid,p.tone])')){const against=(bg,v)=>k.run('ratio('+JSON.stringify(bg)+','+JSON.stringify(tone.match(new RegExp('--'+v+':([^;]*)'))[1])+')');
    assert.ok(against('#e3e5e5','u')>=3,c+' على الفاتح');assert.ok(against('#2b2b2b','ud')>=3,c+' على الداكن');assert.ok(against(c,'t')>=4.5,c+' نصّه فوقه')}
  /* بطاقة الفيديو: زر واحد أكبر للعربية، والإنجليزية والملاحظة بعده، وكلها إلى درايف */
  b.page('home');b.op('film','sham-scent/ready/umbrella');const c=b.card();
  has(c,/href="https:\/\/drive\.google\.com\/file\/d\/file-umbrella-0000000000\/view"[^>]*>[\s\S]*?شاهد النسخة العربية/);has(plain(c),/شاهد النسخة العربية شاهد النسخة الإنجليزية اكتب ملاحظة/);assert.equal(count(c,'k big'),1);
  has(plain(c),/من عطور الشام كوزمتكس أيضاً/);has(plain(c),/مونتاج المظلة/);has(plain(c),/«المظلة|عنوانه بالإنجليزية: You left your umbrella/);assert.equal(b.el('dlg').className,'hall');
  b.op('film','sham-scent/work/box');has(plain(b.card()),/فيديو قيد العمل/);has(plain(b.card()),/النص تمّ الصوت تمّ المشاهد التسليم/);lacks(b.card(),/drive\.google/);
  /* المعرض: صفوف بنسب الصور الأصلية، وتصفية، وباب إلى ما خارج الاختيار */
  const g=b.page('gallery');has(plain(g),/١٤ فيديو وصورتان/);has(g,/--r:0\.5625/);has(g,/--r:0\.8/);assert.equal(count(g,'data-op="film"'),14);
  b.pick('gw','pictures');assert.equal(count(b.el('result').innerHTML,'data-op="picture"'),2);assert.equal(b.run('here'),'gallery?what=pictures');
  b.page('gallery?q='+encodeURIComponent('صندوق'));b.run("G.q='صندوق';refound()");has(plain(b.el('result').innerHTML),/لكن وجدنا فيديو واحد قيد العمل/);b.op('door','work');has(b.el('result').innerHTML,/صندوق بلا اسم/);
  b.op('clear');has(plain(String(b.run('tell()'))),/١٤ فيديو/);
  /* البحث كما يكتب المالك: ترتيب مقلوب، وهمزة ناقصة، وحرف زائد، والاسم بالحرف الآخر */
  const names=q=>b.run('find('+JSON.stringify(q)+").filter(x=>x.kind==='project').map(x=>x.p.id)");
  for(const [q,id] of [['كوزمتك الشام','sham-scent'],['عطور شام','sham-scent'],['عطور العراق','sham-scent'],['نسرين','sham-scent'],['nasreen','sham-scent'],['ميكرو','micro-mart'],['مايكرو','micro-mart'],['سلمان','micro-mart'],['زينوتاك','zenotak'],['زنوتاك','zenotak'],['واتس اب','zenotak'],['zenotak','zenotak']])assert.ok(names(q).includes(id),q+' ← '+names(q));
  assert.equal(b.run("find('سيريا').length"),b.run("find('سوريا').length"));assert.equal(b.run("find('زرافة').length"),0);
  b.op('find');b.type('sq','مظله');has(plain(b.el('sr').innerHTML),/فيديوهات ١ .*المظلة نسيتها عندكم/);b.type('sq','زرافة');has(b.el('sr').innerHTML,/لا نتيجة/)
}

/* ── ٦. الملاحظة: نصّها أولاً، ولحظات متعددة، ومسودة لا تضيع ── */
async function checkNote(){
  const b=boot(report()),id='sham-scent/ready/umbrella';b.op('note',id);
  const c=b.card();assert.ok(c.indexOf('id="nx"')<c.indexOf('id="rail"'),'خانة النص قبل شريط اللحظة');for(const t of ['الصوت','النص على الشاشة','السرعة','الرسم'])has(c,new RegExp('data-op="topic" data-id="'+t));
  has(c,/المطلوب/);await b.run('copyNow()');has(b.el('copyStatus').textContent,/اكتب ملاحظتك أولاً/);assert.equal(b.log.copied,null);
  b.op('topic','الصوت');assert.equal(b.el('nx').value,'الصوت: ');b.type('nx','الصوت: أخفض من الموسيقى');b.op('nudge','1');b.op('nudge','11');b.run('W.t=12;syncNote()');
  assert.equal(b.el('nt').textContent,'عند ١٢ ث');assert.equal(b.el('ns').textContent,'المظلة في الزاوية','اسم المشهد تحت المؤشر');
  b.op('pin');b.run('W.t=3;syncNote()');b.type('nx','كبّروا العنوان');const text=b.el('prompt').value;
  has(text,/^ملاحظة على فيديو «المظلة نسيتها عندكم» من مشروع عطور الشام كوزمتكس، النسخة العربية\./);has(text,/عند الثانية ٣: كبّروا العنوان\nعند الثانية ١٢: الصوت: أخفض من الموسيقى/);has(text,/لا تنشروا شيئاً/);has(text,/للفريق: sham-scent \/ umbrella \/ v1$/);
  /* تُغلق الصفحة وتعود: المسودة مكانها. وبعد النسخ تُمسح */
  const again=boot(report(),{store:b.store});again.op('note',id);has(again.card(),/>كبّروا العنوان<\/textarea>/);assert.equal(again.run('W.pins.length'),1);
  await again.run('copyNow()');has(again.log.copied,/كبّروا العنوان/);has(again.el('copyStatus').textContent,/نُسخت/);assert.equal(JSON.parse(again.store['studio-desk']).drafts?.[id],undefined);
  assert.deepEqual(Object.keys(again.store),['studio-desk'],'لا يُحفظ غير هذا المفتاح');
  again.op('forget');assert.ok(!JSON.parse(again.store['studio-desk']||'{}').drafts);
  /* الاعتماد لا يُعرض إلا لنسخة طُلبت مراجعتها وطوبقت بصمتها على درايف */
  lacks(c,/أعتمده/);const asks=(stage,status)=>{const d=report();d.projects[0].videos[0].stage=stage;d.projects[0].videos[0].drive.status=status;const x=boot(d);x.op('note',id);return x};
  has(asks('review','checksum-verified').card(),/value="accept"[^<]*>أعتمده/);lacks(asks('review','uploaded').card(),/أعتمده/);lacks(asks('ready','checksum-verified').card(),/أعتمده/);
  const yes=asks('review','checksum-verified');yes.run("W.want='accept';syncNote()");has(yes.el('prompt').value,/بعد مطابقة بصمته (ab){32}\./);has(yes.el('prompt').value,/لا تنشروا شيئاً/)
}

/* ── ٧. نصوص المنشورات: تُنسخ ولا تُنشر، وبلا أثر حين لا تكون في التقرير ── */
async function checkPacks(){
  const ready=boot(report({publish:packs()}));has(plain(ready.html()),/نص واحد جاهز لتنسخه\./);has(ready.page('project/sham-scent'),/data-chapter="posts"/);
  ready.page('home');ready.op('film','sham-scent/ready/umbrella');const c=ready.card();has(plain(c),/إنستغرام تيك توك/);has(plain(c),/نسيت المظلة عندنا #عطور #شام/);has(c,/data-op="take"/);
  const id=c.match(/data-op="take" data-id="([^"]+)"/)[1];assert.ok(id);await ready.run('take('+JSON.stringify(id)+')');assert.equal(ready.log.copied,'نسيت المظلة عندنا\n\n#عطور #شام');has(ready.el('msg').textContent,/نُسخ النص/);
  ready.op('set','site|tiktok');sound(ready);
  const wait=boot(report({publish:packs('draft')}));lacks(plain(wait.html()),/لتنسخه/,'المسودة لا تُعرض كأنها جاهزة');
  /* شرط النشر بجانب نصّه، ولا أثر له حين لا يكون */
  lacks(plain(c),/قبل النشر/);const held=packs();held.projects[0].items[0].before='يُنشر مع الإطلاق <b onclick=x>لا قبله</b>.';const h=boot(report({publish:held}));h.op('film','sham-scent/ready/umbrella');has(plain(h.card()),/قبل النشر: يُنشر مع الإطلاق/);lacks(h.card(),/<b onclick/);
  const none=boot(report());lacks(none.page('project/sham-scent'),/data-chapter="posts"/);none.op('film','sham-scent/ready/umbrella');lacks(none.card(),/data-op="take"/);
  for(const x of [ready,wait,none])for(const r of x.routes())lacks(plain(x.page(r)),/(^| )(انشر|جدوِل)( |$)/,r)
}

/* ── ٧أ. أثر النشر: «تم النشر» لما تأكّد، و«أُرسل» لما مضى موعده ولم يتأكّد، و«مجدول» لما لم يأتِ. يُحسب بساعة القارئ لا بساعة البناء ── */
function checkTrail(){
  const with_=(...l)=>{const d=packs();d.projects[0].items[0].posted=l;return report({publish:d})},at=(h,d='18')=>'2026-12-'+d+'T'+h+':00+03:00',now='2026-12-18T14:20:00+03:00',post=(site,t,state='scheduled',url)=>({site,at:t,state,...(url?{url}:{})});
  const tile=b=>b.page('gallery?what=films').match(/<button[^>]*data-id="sham-scent\/ready\/umbrella"[\s\S]*?<\/button>/)[0];
  const next=boot(with_(post('instagram',at('20:30','20')),post('tiktok',at('21:00'))),{now});has(plain(tile(next)),/مجدول اليوم/,'أقرب مواعيده');lacks(tile(next),/تم النشر|أُرسل/);
  const gone=boot(with_(post('instagram',at('10:00')),post('tiktok',at('20:30','20'))),{now});has(plain(tile(gone)),/أُرسل اليوم/,'ما مضى موعده أُرسل، ولا يُقال نُشر قبل تأكيده');lacks(plain(tile(gone)),/تم النشر/);
  const url='https://www.instagram.com/p/abc/',b=boot(with_(post('instagram',at('10:00'),'published',url),post('tiktok',at('20:30','20'))),{now});has(plain(tile(b)),/تم النشر/);has(tile(b),/class="went w-out"/);
  /* الإشارة بعد الإطار لا داخله، فلا تغطي كلام الصورة */
  assert.ok(tile(b).indexOf('class="went')>tile(b).indexOf('class="fr"'));lacks(tile(b).match(/<span class="fr"[\s\S]*?<\/span><span class="went/)?.[0].slice(0,-19)||'x',/went/);
  b.op('film','sham-scent/ready/umbrella');const c=plain(b.card());has(c,/أين نُشر تم النشر إنستغرام اليوم ١٠:٠٠ ص افتح المنشور مجدول تيك توك ٢٠ ديسمبر ٨:٣٠ م/);has(b.card(),/href="https:\/\/www\.instagram\.com\/p\/abc\/"/);has(c,/هذا هو النص الذي أُرسل مع العمل/);lacks(c,/والصقها في المنصة/);sound(b);
  gone.op('film','sham-scent/ready/umbrella');has(plain(gone.card()),/يصير «تم النشر» حين تراه على الصفحة وتقول «نزل»/);
  /* الرئيسية وقسم النشر والمعرض من المصدر نفسه */
  has(plain(b.page('home')),/النشر ?: تم نشر عمل واحد\./);has(plain(next.page('home')),/النشر ?: عمل واحد بموعد\./);has(plain(b.page('project/sham-scent')),/على الصفحات: ١ تم نشره، ١ بموعد\./);has(plain(b.page('posts')),/كل ما أرسلته خدمة النشر إلى صفحاتك: ١ تم نشره، ١ بموعد\./);
  const shown=(x,s)=>count(x.page('gallery?state='+s),'data-op="film"')+count(x.html(),'data-op="picture"');
  assert.equal(shown(b,'out'),1);assert.equal(shown(b,'next'),0);assert.equal(shown(gone,'next'),1);assert.equal(shown(gone,'out'),0);assert.equal(shown(b,'idle')+1,shown(b,'ready'),'ما لم يُرسل هو الباقي');
  const bad=boot(with_(post('instagram',at('10:00'),'failed')),{now});has(plain(tile(bad)),/لم ينزل اليوم/);
  /* سطر تالف لا يُسقط الصفحة، وعنوان غير آمن لا يصير رابطاً، وبلا أثر لا إشارة */
  const odd=boot(with_(null,7,{site:'instagram'},post('instagram','غداً'),post('instagram',at('10:00'),'published','javascript:alert(1)')),{now});has(plain(tile(odd)),/تم النشر/);odd.op('film','sham-scent/ready/umbrella');lacks(odd.card(),/javascript:/);
  lacks(boot(report({publish:packs()}),{now}).page('gallery'),/class="went/)
}

/* ── ٨. ما يُسلَّم مع الفيديو، والصور المتتابعة، وما قال المالك إنه لا يُنشر، وما يغيب ── */
/* تقرير فيه الحقول التي أُضيفت بعد القالب الأول. الصور المتتابعة ثلاث، وأولاها بلا لقطة مصغّرة */
function rich(){
  const d=report(),p=d.projects[0],page=(n,title,thumb)=>({drive:{id:did('page-'+n)},title,thumb});
  Object.assign(p.videos[0],{cover:{id:did('cover-ar')},captions:{id:did('srt-ar')}});Object.assign(p.videos[1],{cover:{id:did('cover-en')},captions:null});
  p.pictures.push(picture('scent-list-carousel-ar','صور متتابعة','carousel',.1,{title:'ثلاث عادات للعطر',thumb:null,video:'umbrella',slides:[page(1,'ثلاث عادات للعطر',null),page(2,'على النبض',SHOT),page(3,'',SHOT)]}),
    picture('scent-list-carousel-en','صور متتابعة','carousel',.1,{title:'Three scent habits',lang:'en',thumb:null,video:'umbrella-en',slides:[page(4,'Three scent habits',null),page(5,'On the pulse',SHOT),page(6,'',SHOT)]}));
  p.videos[2].hold='العطر ليس عندنا بعد';p.pictures[2].hold='العطر ليس عندنا بعد';
  Object.assign(p,{mind:['الأسعار تتغيّر كل أسبوع.'],factsNote:'كلها من الموقع، ولم نجرّبها بعد.',apps:[{shop:'play',name:'Sham Scent',url:'https://play.google.com/store/apps/details?id=example.scent'}],appsMissing:['apple'],accounts:[{platform:'TikTok',handle:'',url:'',status:'unknown',samples:[]}]});
  d.publish=packs();d.publish.projects[0].items.pop();d.publish.projects[0].missing=3;return d
}
function checkKit(){
  const b=boot(rich(),{now:'2026-12-18T14:20:00+03:00'}),p=b.page('project/sham-scent'),t=plain(p),links=v=>[...v.matchAll(/href="https:\/\/drive\.google\.com\/file\/d\/([-\w]+)\/view"/g)].map(m=>m[1]);
  /* الصور تُعدّ بعددها: عملان وثلاث صور متتابعة خمس، ونسختاها العربية والإنجليزية مرة واحدة */
  has(plain(b.page('home')),/وصل اليوم فيديوهان و٥ صور/);has(plain(b.html()),/٥ صور جديدة لمشروع عطور الشام كوزمتكس/);has(t,/الصور ٥/);/* فيديو وملصق وثلاث صور متتابعة: خمس بالعربية والإنجليزية */has(plain(b.page('gallery')),/١٤ فيديو و٥ صور، منها ٥ بنسختين/);
  /* عمل بلا لقطة مصغّرة يأخذ لقطة من صوره، ولا يبقى مربعاً فارغاً */
  const tile=b.page('gallery?what=carousel');assert.equal(count(tile,'data-op="picture"'),1);has(plain(tile),/ثلاث عادات للعطر/);has(tile,/<span class="len">٣ صور<\/span>/);assert.equal(count(tile,'<option value="carousel"'),1);lacks(tile,/صور: صور/);
  b.op('picture','sham-scent/scent-list-carousel');let c=b.card();
  has(plain(c),/^صور متتابعة/);has(plain(c),/٣ صور تُنشر معاً بهذا الترتيب/);has(plain(c),/افتح أول صورة بالعربية افتح أول صورة بالإنجليزية/);has(plain(c),/العربية بالترتيب ١ ثلاث عادات للعطر ٢ على النبض ٣ صورة ٣ الإنجليزية بالترتيب ١ Three scent habits/);
  assert.deepEqual(links(c).filter(x=>x.includes('page-')),[1,2,3,4,5,6].map(n=>did('page-'+n)),'كل صورة تفتح ملفها، بترتيبها');
  has(c,/data-op="film" data-id="sham-scent\/ready\/umbrella"/);b.op('notePic','sham-scent/scent-list-carousel');has(plain(b.card()),/هذه الصور وحدها/);b.type('nx','الثالثة كلامها كثير');has(b.el('prompt').value,/^ملاحظة على الصور المتتابعة «ثلاث عادات للعطر»/);has(b.el('prompt').value,/تنطبق على هذه الصور وحدها/);b.op('close');
  /* مع الفيديو: غلافه وترجمته وصوره. وما لا يصل لا يُذكر */
  b.op('film','sham-scent/ready/umbrella');c=b.card();has(plain(c),/مع هذا الفيديو الغلاف العربي الغلاف الإنجليزي ملف الترجمة العربية ٣ صور متتابعة/);for(const x of ['cover-ar','cover-en','srt-ar'])assert.ok(links(c).includes(did(x)),x);has(plain(c),/بصمة الملف abababababab/);lacks(c,/(ab){7}/,'البصمة مختصرة');
  b.op('film','micro-mart/ready/w0');lacks(b.card(),/مع هذا الفيديو/);
  /* قرار المالك «لا يُنشر» يُقال قبل زر المشاهدة، وعلى الصورة نفسها، وفي الصف */
  b.op('film','sham-scent/ready/late');c=plain(b.card());has(c,/الأفضل ألا يُنشر\. العطر ليس عندنا بعد/);assert.ok(c.indexOf('الأفضل ألا يُنشر')<c.indexOf('شاهد الفيديو'));b.op('picture','sham-scent/scent-list-story');has(plain(b.card()),/الأفضل ألا تُنشر\. العطر ليس عندنا بعد/);b.op('film','sham-scent/ready/umbrella');lacks(plain(b.card()),/الأفضل ألا/);
  has(t,/الأفضل ألا يُنشر/);has(t,/الأفضل ألا تُنشر/);
  /* ما نقوله: مع ملاحظة دليله، وما يُنتبه له وحده. والتطبيق المعروف رابط، والناقص يُطلب */
  has(t,/كلها من الموقع، ولم نجرّبها بعد\. نقوله التوصيل خلال النهار\. لا نقوله لا وعد بنتيجة\. للانتباه الأسعار تتغيّر كل أسبوع\./);
  has(p,/href="https:\/\/play\.google\.com\/store\/apps\/details\?id=example\.scent"/);has(t,/التطبيق على Google Play Sham Scent/);has(t,/لم تصلنا روابط تيك توك، ولا صفحة التطبيق على App Store/);lacks(t,/تطبيق أندرويد|تطبيق آيفون/);
  b.op('links','sham-scent');has(b.card(),/id="l-apple"/);lacks(b.card(),/id="l-play"/);b.type('l-apple','https://apps.apple.com/app/id1');has(b.el('prompt').value,/^روابط مشروع عطور الشام كوزمتكس:\nApp Store: https:\/\/apps\.apple\.com\/app\/id1/);b.op('close');
  has(t,/نصوص المنشورات: ١ جاهز للنسخ، ٣ بلا نص بعد/);
  /* البحث يجد ما بداخل الصور المتتابعة، والحقيقة، وما يُنتبه له */
  assert.ok(b.run("find('النبض').some(x=>x.kind==='pic')"));assert.ok(b.run("find('الأسعار').some(x=>x.kind==='fact')"))
}

/* ── ٩. كلام الآلة: أسماء الملفات والبصمات والمعرّفات تُقال بمعناها أو تسقط، والاسم اللاتيني لا تقفز إشارته ── */
function checkWords(){
  const d=report(),e=d.projects[0].events[0],hash='3fa9c1d2e4b5a697'.repeat(4);
  Object.assign(e,{executor:'studio-script',result:'سُلّم umbrella-ar.mp4 على Drive، ببصمة '+hash+' وحالته passed. راجع umbrella و tools/check.py و docs/Notes.md',action:'صُدّر الملف 2026-12-17 · حجمه 11,234,567 بايت · **جاهز**',limit:'الحساب @sham.scent والمسار /menu',next:'فتح الملف 1a2B3c4D5e6F7g8H9i0JkLmNoPqRsTuVwX مرة ثانية'});
  const b=boot(d),x=JSON.parse(b.run("JSON.stringify(E.find(e=>e.id==='made'),['result','action','limit','next'])"));
  for(const v of Object.values(x))lacks(v,/\.mp4|\.py|\.md|3fa9|passed|Drive|1a2B|\*\*| · |،\s*[،.]|\(\s*\)/);
  has(x.result,/النسخة العربية على درايف/);has(x.result,/وحالته ناجح/);has(x.result,/راجع «المظلة نسيتها عندكم»/,'معرّف الفيديو يُقال بعنوانه');has(x.action,/١٧ ديسمبر/);has(x.action,/١١٫٢ ميغابايت/);has(x.next,/على درايف/);
  b.op('event',b.run("E.find(e=>e.id==='made').i"));const c=b.card();has(plain(c),/نفّذه محرّر السكربت/);lacks(c,/studio-script/);
  /* إشارة أول الاسم أو آخره تبقى ملتصقة به وسط العربية. وما يُنسخ لا يحمل شيئاً زائداً */
  has(c,/<bdi dir="ltr">@sham\.scent<\/bdi>/);has(c,/<bdi dir="ltr">\/menu<\/bdi>/);assert.equal(String(b.run("flow('سعر 5+ أو C++ و#عطور')")).includes('#عطور</bdi>'),false);
  /* الاسم القصير بالحرف الآخر، ولا يخلط كلمتين عربيتين */
  const near=boot({...report(),projects:[base('noel-shop','متجر أول',{narrators:[{lang:'en',name:'Noel',dialect:'',locked:true,at:'2026-12-15'}]}),base('noor','متجر نور')]}),names=q=>near.run('find('+JSON.stringify(q)+").filter(x=>x.kind==='project').map(x=>x.p.id)");
  assert.deepEqual([...names('نويل')],['noel-shop']);assert.deepEqual([...names('نار')],[]);
  /* لكل منافس ما يخصه: سجل يذكر اثنين لا يُكتب تحت كل واحد منهما */
  const r=report();r.projects[0].competitors=[{id:'one',name:'أول',strength:'يعرض المنتج في اليد',goal:'',channels:[]},{id:'two',name:'ثان',strength:'',goal:'نتابع أسلوبه',channels:[]}];Object.assign(r.projects[0].events[0],{rivals:['one','two'],result:'جملة تخصّ الاثنين'});
  const k=plain(boot(r).page('project/sham-scent/rivals'));has(k,/أول .*يعرض المنتج في اليد/);has(k,/ثان .*نتابع أسلوبه/);lacks(k,/جملة تخصّ الاثنين/)
}

/* ── ١٠. النوافذ طبقات، والرجوع خطوة واحدة في المتصفح وفي عارض Google، والصفحة تعود كما تُركت ── */
function checkLayers(){
  const film='sham-scent/ready/umbrella';
  for(const [how,o] of [['وحدها',{}],['في العارض',{framed:true,viewer:true}]]){
    const b=boot(report(),o),title=()=>b.el('dlg').open?b.el('dtitle').textContent:'',at=(page,win,why)=>{assert.equal(b.run('here').split('?')[0],page,how+': '+why);assert.equal(title(),win,how+': '+why)};
    b.page('gallery');b.run("G.q='المظلة';refound();ui.gal=144");b.window.scrollY=900;b.op('film',film);at('gallery','فيديو جاهز','فُتح');assert.equal(b.el('dback').hidden,true,'لا سهم رجوع في أول نافذة');
    b.op('note',film);at('gallery','ملاحظة على فيديو','نافذة فوق نافذة');assert.equal(b.el('dback').hidden,false);
    b.back();at('gallery','فيديو جاهز','الرجوع يعيد النافذة التي قبلها');b.op('note',film);b.op('under');at('gallery','فيديو جاهز','والسهم مثله');b.op('note',film);
    let kept=0;b.el('dlg').on.cancel({target:b.el('dlg'),preventDefault(){kept++}});at('gallery','فيديو جاهز','وزر الهروب مثلهما');assert.equal(kept,1);
    b.back();at('gallery','','ثم تُغلق، والصفحة مكانها');assert.equal(b.window.scrollY,900);
    /* إلى صفحة أخرى ثم رجوع: البحث، وما كُشف من القائمة، والموضع */
    b.page('project/micro-mart');assert.equal(b.window.scrollY,0);assert.equal(b.run('ui.gal'),undefined);b.back();at('gallery','','رجوع إلى المعرض');
    assert.deepEqual([b.run('G.q'),b.run('ui.gal'),b.window.scrollY],['المظلة',144,900],how+': المعرض كما تُرك');has(b.html(),/value="المظلة"/);
    /* نافذة أُغلقت من زرها لا تترك ضغطة رجوع ميتة */
    b.op('film',film);b.op('close');b.back();at('home','','ضغطة واحدة بعد الإغلاق');assert.ok(!b.log.left);
    /* من بطاقة إلى مشروعها ثم رجوع */
    b.op('film',film);b.page('project/sham-scent');at('project/sham-scent','','الرابط من داخل النافذة');b.back();at('home','','والرجوع منه');assert.ok(!b.log.left);
    /* التقليب بالسهمين داخل النافذة لا يزيد خطوات */
    b.op('film',film);b.run("ring.ids.push('sham-scent/ready/late')");b.op('hop','1');has(b.card(),/وين الطلب/);assert.equal(b.el('dpos').textContent,'٢ من ٢');b.op('note','sham-scent/ready/late');b.back();has(b.card(),/وين الطلب/,'الرجوع إلى ما قُلّب إليه');assert.equal(b.el('dpos').textContent,'٢ من ٢');b.back();at('home','','بعد التقليب');
    b.back();assert.ok(b.log.left,'ومن الأولى يخرج المالك من الصفحة')
  }
  /* العارض: لا يُمسّ سجل الإطار نفسه، وخطوة لكل صفحة ونافذة. وإطار بلا هذا السجل لا يُضاف إليه شيء */
  const v=boot(report(),{framed:true,viewer:true});v.page('projects');v.op('film',film);assert.deepEqual([v.log.history,v.log.viewer],[[],['push','push']]);v.back();v.op('film',film);assert.equal(v.log.viewer.at(-1),'push');
  assert.doesNotThrow(()=>{const x=boot(report(),{framed:true,viewer:true});x.run("viewer.push=()=>{throw Error('x')}");x.page('projects');x.op('film',film)});
  /* من يحدّد نصاً ويفلت خارج النافذة لا يفقدها. والضغط خارجها يغلقها */
  const b=boot(report()),d=b.el('dlg'),press=(from,to)=>{d.on.pointerdown({target:from});d.on.click({target:to})};b.op('note',film);press(b.el('nx'),d);assert.equal(d.open,true);press(d,d);assert.equal(d.open,false)
}

/* ── ١١. ما يُكتب في أي نافذة يبقى حتى يُنسخ، وما يشبه كلمة مرور لا يُحفظ على الجهاز ── */
async function checkLetters(){
  const b=boot(report()),kept=()=>JSON.parse(b.store['studio-desk']||'{}').letters||{},blank=(x,...ids)=>ids.forEach(i=>{x.el(i).value=''});
  b.op('intake');lacks(b.card(),/أعدنا ما كتبته/);b.type('i-name','متجر المثال');b.type('i-goal','كلمة المرور: abc12345');b.type('i-site','https://shop.example/?token=abc12345');b.op('close');
  assert.deepEqual(kept().intake.v,{'i-name':'متجر المثال'},'السرّ لا يُكتب على الجهاز');
  blank(b,'i-name','i-goal','i-site');b.op('intake');has(b.card(),/أعدنا ما كتبته هنا من قبل/);assert.equal(b.el('i-name').value,'متجر المثال');assert.equal(b.el('i-goal').value,'كلمة المرور: abc12345','ويبقى في هذه الصفحة ما دامت مفتوحة');
  await b.run('copyNow()');assert.equal(b.log.copied,null,'ولا يُنسخ');has(b.el('copyStatus').textContent,/ما يشبه كلمة مرور/);
  /* صفحة جديدة على الجهاز نفسه تعيد ما حُفظ، و«ابدأ من جديد» يمسحه */
  const c=boot(report(),{store:b.store});c.op('intake');assert.equal(c.el('i-name').value,'متجر المثال');blank(c,'i-name');c.op('fresh');assert.equal(c.el('i-name').value,'');assert.equal(JSON.parse(c.store['studio-desk']).letters.intake,undefined);
  /* الوصف ليس سرّاً: «رمز الدخول» كلمة في منتج، و«رمز الدخول: ٤٨٢١» قيمة */
  for(const [t,is] of [['إرسال رمز الدخول إلى الزبون',false],['تطبيق رموز التحقق',false],['password manager',false],['رمز الدخول: 4821',true],['كلمة السر هي salam1',true],['api_key=sk12345',true],['https://a:b@shop.example/',true]])assert.equal(b.run('secret.test('+JSON.stringify(t)+')'),is,t);
  /* الردّ والطلب كذلك: كلٌّ محفوظ وحده، ويُمسح بعد نسخه */
  b.op('answer','0');b.type('a-text','حساب الشركة');b.op('close');blank(b,'a-text');b.op('order','sham-scent');b.type('o-text','لمناسبة قريبة');b.op('close');blank(b,'o-text');b.op('order','micro-mart');assert.equal(b.el('o-text').value,'');b.op('close');
  b.op('order','sham-scent');assert.equal(b.el('o-text').value,'لمناسبة قريبة');has(b.el('prompt').value,/لمناسبة قريبة/);b.op('close');b.op('answer','0');assert.equal(b.el('a-text').value,'حساب الشركة');
  await b.run('copyNow()');has(b.log.copied,/حساب الشركة/);assert.equal(kept()['answer/micro-mart/account'],undefined);assert.ok(kept()['order/sham-scent']);
  b.op('forget');assert.ok(!kept()['order/sham-scent']);blank(b,'o-text');b.op('order','sham-scent');lacks(b.card(),/أعدنا ما كتبته/)
}

/* ── الترندات: في اليوم وفي صفحة المشروع وصفحة تجمعها. الفكرة كاملة، والمشترك مرة واحدة، وما انتهى وقته لا يظهر في اليوم ── */
function checkTrends(){
  const day=AT.slice(0,10),sign=(title,o={})=>({kind:'trend',title,text:'إشارة · خبر السوق ← فكرة المتجر',date:day,url:'https://news.example/a',...o}),long='يُرى كريم على رخام. '.repeat(40)+'وهنا آخر الفكرة',d=report();
  d.projects[0].notes=[sign('بدر الليلة',{what:'يكتمل البدر فجراً',idea:long,strength:'مؤكد',until:'2026-12-20'}),sign('مشتركة'),sign('فات وقتها',{until:'2026-12-10'}),{kind:'plan',title:'خطة الشتاء',text:'نص الخطة',date:day,url:''}];
  d.projects[1].notes=[sign('مشتركة'),sign('<img src=x onerror=alert(1)>',{idea:'<script>alert(2)</script>'}),sign('من الأمس',{date:'2026-12-17'})];
  const b=boot(d,{now:AT}),part=(html,id)=>html.split('data-part="'+id+'"')[1]?.split('<section data-part=')[0]||'';
  let h=b.html().split('class="mkt"')[1].split('class="bands"')[0],t=plain(h);
  has(t,/ترندات اليوم ٣ كل الترندات/);has(t,/بدر الليلة عطور الشام كوزمتكس يُرى كريم/);has(t,/وهنا آخر الفكرة/);has(t,/ما الجديد يكتمل البدر فجراً/);has(t,/مشتركة مشروعان فكرة المتجر/);assert.equal(count(h,'<details'),3);
  lacks(t,/فات وقتها|من الأمس|خطة الشتاء/);lacks(h,/<img src=x|<script>/);has(h,/href="https:\/\/news\.example\/a"/);
  h=part(b.page('project/sham-scent'),'trends');t=plain(h);has(t,/الترندات ٣/);has(t,/خبر السوق/);has(t,/فات وقتها/);has(t,/انتهى وقتها/);lacks(t,/خطة الشتاء|إشارة ·/);
  assert.ok(t.indexOf('فات وقتها')>t.indexOf('مشتركة'),'ما انتهى وقته آخر القائمة');
  t=plain(b.page('project/sham-scent/plan'));has(t,/خطة الشتاء/);lacks(t,/بدر الليلة/);has(plain(b.page('project/sham-scent/trends')),/بدر الليلة/);
  t=plain(b.page('trends'));has(t,/بدر الليلة/);has(t,/من الأمس/);assert.equal(count(t,'مشتركة'),1);has(plain(b.page('backstage')),/الترندات ٥ إشارات/);
  /* لا ترندات: لا قسم فارغ في اليوم ولا فصل في صفحة المشروع */
  const none=boot(report(),{now:AT});lacks(none.html(),/class="mkt"/);lacks(none.page('project/micro-mart'),/data-part="trends"|data-chapter="trends"/);lacks(plain(none.page('backstage')),/الترندات/);
}

/* ── الأبحاث والأفكار: ما يخطّط له الفريق وما يبحثه، من أول صفحة، ومن صفحة المشروع ── */
const topic=(title,n,say,heads,date=AT.slice(0,10))=>({kind:'plan',title:title+' • '+n+' من ١٠',text:say+' '+heads.map((x,i)=>(i?'• ':'')+(i+1).toLocaleString('ar-EG')+') '+x).join(' '),date,url:''});
function planned(){
  const d=report(),day=AT.slice(0,10),look=(id,title,at)=>({id,supersedes:'',at,role:'research',mode:'agent',status:'done',title,executor:'',question:'ماذا يسأل الزبون؟',action:'',queries:['سؤال'],result:'نتيجة '+title,decision:'',next:'',limit:'',rivals:[],sources:[{url:'https://news.example/s',title:'مصدر'}],video:'',research:true,channel:'',owner:''});
  d.projects[0].notes=[{kind:'plan',title:'خطة المحتوى • عطور الشام',text:'نبدأ بالموقف ثم الدليل.',date:day,url:''},topic('زجاجة على الشباك',1,'الشمس تصل الرف. أين تضعها؟',['مكانها ليس الشباك','الزجاجة | والشمس','ثلاثة رفوف • ورفّ واحد','ما الذي يتغيّر؟']),topic('هدية بلا اسم',2,'وصلت الهدية ولم يُكتب ممّن.',['ممّن وصلت؟','سطر على البطاقة','قبل أن تُغلق العلبة']),
    {kind:'plan',title:'ملاحظة مرقّمة',text:'قاعدتان فقط: ١) اسأل • ٢) انتظر',date:day,url:''},{kind:'lesson',title:'درس الافتتاح',text:'السؤال أولاً.',date:day,url:''}];
  d.projects[1].notes=[topic('رسالة بعد الدوام',1,'وصل الطلب ليلاً.',['من يردّ الآن؟','الردّ الأول','صباح بلا طابور'])];
  d.projects[0].studio.ideas=[{id:'bank-1',title:'صندوق المواسم',angle:'الهدية تُجهَّز قبل الموسم',evidence:'صفحة المتجر',market:'العراق',kind:'editorial',seen:ago(6).slice(0,10),url:'https://scent.example/box',until:'',expired:false,reference:'',rival:''}];
  d.projects[0].events.push(look('look-1','سؤال الثبات',ago(.1)),look('look-2','سؤال الشحن',ago(2)));d.projects[2].events.push(look('look-3','سؤال الردّ',ago(.2)));
  return d
}
function checkStudies(){
  const b=boot(planned(),{now:AT}),read=r=>plain(b.page(r)),order=(t,...x)=>x.reduce((at,w)=>{const i=t.indexOf(w,at);assert.ok(i>=0,'«'+w+'» ليس في مكانه: '+t.slice(0,500));return i},0);
  /* من أول صفحة: جملة وبابان، وتبويب في الشريط */
  let v=b.page('home'),t=plain(v);has(t,/الأبحاث والأفكار: ٣ أفكار وبحثان اليوم/);has(v,/data-op="goto"[^>]*data-id="studies"/);has(t,/الأبحاث والأفكار كلها الأفكار ٤ أفكار، ٣ منها اليوم الأبحاث ٣ أبحاث، ٢ منها اليوم/);has(b.el('nav').innerHTML,/href="#studies"/);
  /* الباب: فكرة من كل مشروع ثم التي تليها، والأحدث أولاً، وكل مشروع بأعداده */
  v=b.page('studies');t=plain(v);has(b.el('nav').innerHTML,/href="#studies" aria-current="page"/);order(t,'زجاجة على الشباك','رسالة بعد الدوام','هدية بلا اسم','صندوق المواسم');order(t,'سؤال الثبات','سؤال الردّ','سؤال الشحن');lacks(t,/من ١٠|درس الافتتاح|خطة المحتوى/);
  has(t,/حسب المشروع ٣/);has(t,/عطور الشام كوزمتكس ٣ أفكار، بحثان/);has(v,/href="#project\/zenotak\/research"/);
  /* الفكرة تُفتح في مكانها: موقفها ثم عناوينها كلها بترتيبها، بلا رمز بين جزأي العنوان ولا رقم متبقٍّ من النصّ */
  v=b.page('plans');t=plain(v);has(t,/الأفكار ٤/);has(t,/الفكرة الشمس تصل الرف\. أين تضعها؟ عناوين مقترحة مكانها ليس الشباك الزجاجة: والشمس ثلاثة رفوف: ورفّ واحد ما الذي يتغيّر؟/);assert.equal(count(v,'<ol>'),3);assert.equal(count(v,'<li>'),10+count(v.split('<ol>')[0],'<li>'));
  has(t,/خطط المشاريع ٢ .*قاعدتان فقط: ١\) اسأل • ٢\) انتظر/,'نصّ مرقّم ليس فكرة بعناوين');has(t,/ملاحظات ودروس ١ درس الافتتاح/);has(t,/زاويتنا الهدية تُجهَّز قبل الموسم/);
  /* البحث داخلها، والتصفية بالمشروع: خطته أولاً ثم أفكاره */
  b.type('lq','الشباك');has(plain(b.el('result').innerHTML),/الأفكار ١ زجاجة على الشباك/);b.type('lq','زرافة');has(plain(b.el('result').innerHTML),/لا فكرة بهذا الاختيار/);b.page('home');b.page('plans');b.pick('lp','sham-scent');t=plain(b.html());order(t,'نبدأ بالموقف ثم الدليل','زجاجة على الشباك');lacks(t.split('الأفكار ٣')[1],/رسالة بعد الدوام/);
  /* الصفحات الأربع بشريط واحد، ومنها إلى الباب رجوعاً، وفي صفحة المشروع بشريطه هو */
  for(const k of ['plans','research','rivals','trends']){v=b.page(k);assert.equal(count(v,'class="seg sibs"'),1,k);has(v,new RegExp('href="#'+k+'" aria-current="page"'));has(b.el('nav').innerHTML,/href="#studies" aria-current="page"/,k)}
  has(plain(boot(planned(),{now:AT,hash:'#plans'}).html()),/^الأبحاث والأفكار الأفكار والخطط/);
  v=b.page('project/sham-scent');has(v,/data-part="ideas"/);const part=v.split('data-part="ideas"')[1].split('<section data-part=')[0];has(plain(part),/الأفكار والأبحاث ٣/);has(part,/href="#project\/sham-scent\/plan"/);has(part,/href="#project\/sham-scent\/research"/);lacks(plain(part),/رسالة بعد الدوام/);
  v=b.page('project/sham-scent/plan');has(v,/class="seg sibs"/);has(v,/href="#project\/sham-scent\/plan" aria-current="page"/);order(plain(v),'الخطط ٢','نبدأ بالموقف ثم الدليل','زجاجة على الشباك','درس الافتتاح');lacks(plain(v),/رسالة بعد الدوام/);
  /* والبحث العام يجد الفكرة بعنوان من عناوينها، ويذهب إلى صفحتها */
  b.op('find');b.type('sq','ورفّ واحد');has(b.el('sr').innerHTML,/href="#project\/sham-scent\/plan"[^]*زجاجة على الشباك/);
  /* لا أفكار ولا أبحاث: لا جملة ولا قسم في أول صفحة، والباب يقول ما سيظهر */
  const none=boot(report(),{now:AT});lacks(plain(none.html()),/الأبحاث والأفكار/);has(plain(none.page('studies')),/لا أبحاث ولا أفكار مسجّلة بعد/);lacks(none.page('project/micro-mart'),/data-part="ideas"/);has(plain(none.page('plans')),/لا أفكار ولا خطط مسجّلة بعد/);
  /* تقرير آخر يُفتح على الجهاز: أفكاره هو لا أفكار الأول */
  return b.open(JSON.stringify(report())).then(()=>lacks(plain(b.page('studies')),/زجاجة على الشباك/))
}
/* ── التقرير المضغوط: ما يكتبه board_media.py يقرؤه القالب كأصله، والعادي يبقى مقروءاً ── */
function packed(d){return execFileSync('python3',['-c','import json,sys;sys.path.insert(0,".");import board_media as m;sys.stdout.write(m.line(m.pack(json.load(sys.stdin))))'],{cwd:path.join(__dirname,'..'),input:JSON.stringify(d),encoding:'utf8',maxBuffer:1e9})}
async function checkPacked(){
  const d=rich();d.projects[1].notes=planned().projects[1].notes;d.projects[2].goal='نصّ طويل يتكرّر ثم يتغيّر، '.repeat(6000)+Array.from({length:20000},(_,i)=>String.fromCharCode(33+i*7919%90)).join('');
  const text=packed(d),form=JSON.parse(text),plainly=boot(d,{now:AT}),b=boot(text,{now:AT});
  assert.deepEqual([form.schema,form.demo,form.at,form.projects],[2,false,d.at,[]]);assert.ok(text.length<JSON.stringify(d).length*.6,'لم يصغر');assert.equal(new Set(form.t).size,form.t.length,'لقطة مكرّرة تُكتب مرة');
  for(const r of ['home','projects','gallery','studies','plans','project/sham-scent'])assert.equal(b.page(r),plainly.page(r),r);assert.equal(b.run('JSON.stringify(D)'),plainly.run('JSON.stringify(D)'));sound(b);
  /* يُفتح من الجهاز أيضاً، والملف الناقص أو المقطوع كلام وزر، ولا يمحو ما كان مفتوحاً */
  const z=boot(report(),{now:AT});await z.open(text);has(plain(z.page('plans')),/رسالة بعد الدوام/);
  for(const bad of [{...form,z:form.z.slice(0,200)},{...form,z:'x'},{...form,z:Buffer.from('ليس مضغوطاً').toString('base64')}]){has(boot(JSON.stringify(bad)).html(),/تعذّرت قراءة هذا التقرير/);await z.open(JSON.stringify(bad));has(plain(z.page('plans')),/رسالة بعد الدوام/)}
}

/* ── ١٢. شريط اللحظة: التمرير فوقه لا يغيّر اللحظة، واللمسة والسحب على طوله يختارانها ── */
function checkRail(){
  const b=boot(report());b.op('note','sham-scent/ready/umbrella');
  const rail=Object.assign(b.el('rail'),{getBoundingClientRect:()=>({left:0,width:358}),setPointerCapture(){}}),ev=(x,y,o={})=>({target:{closest:q=>q==='#rail'?rail:null,id:''},clientX:x,clientY:y,pointerId:1,button:0,pointerType:'touch',preventDefault(){},...o}),at=()=>b.run('W.t'),drag=(...p)=>{b.fire('pointerdown',ev(...p[0]));p.slice(1).forEach(q=>b.fire('pointermove',ev(...q)))};
  drag([180,100],[182,140],[184,220]);b.fire('pointercancel',ev(184,220));assert.equal(at(),null,'تمرير بدأ فوق الشريط');drag([180,100],[181,160]);b.fire('pointerup',ev(181,160));assert.equal(at(),null,'وتمرير انتهى فوقه');
  drag([179,100]);b.fire('pointerup',ev(180,102));assert.equal(at(),17,'لمسة');drag([179,100],[200,103],[264,104]);b.fire('pointerup',ev(264,104));assert.equal(at(),26,'سحب على طوله');
  drag([264,104],[240,104],[100,104]);b.fire('pointercancel',ev(100,104));assert.equal(at(),26,'سحب قطعه الهاتف يعود إلى ما كان');
  b.fire('pointerdown',ev(9,100,{pointerType:'mouse'}));assert.equal(at(),0,'والفأرة من أول ضغطة');b.fire('pointerup',ev(9,100,{pointerType:'mouse'}));b.fire('pointermove',ev(300,100));assert.equal(at(),0);
  b.op('nudge','-1');assert.equal(at(),0);b.op('nudge','99');assert.equal(at(),34,'لا يتجاوز الطول');b.op('whole');assert.equal(at(),null)
}

/* ── ١٣. دورات العمل: المتوقفة يقال إنها متوقفة، والجارية بعنوان مهمتها لا برمزها ── */
function checkCycles(){
  const now='2026-12-18T14:20:00+03:00',cycle=o=>({mode:'cycles',cycles:4,stopped:false,running:null,last:{project:'micro-mart',task:'k-7',result:'سُلّمت حكاية',endedAt:'2026-12-18T10:00:00+03:00'},stale:null,queue:[{id:'k-9',task:'حكاية المظلة الثانية',project:'sham-scent',status:'queued'}],...o}),page=c=>boot(report({cycle:c}),{now});
  const stop=page(cycle({stopped:true}));has(plain(stop.html()),/العمل الذاتي متوقف بطلبك\./);has(plain(stop.page('backstage')),/العمل الذاتي متوقف بطلبك\./);lacks(plain(stop.html()),/لا دورة جارية/);
  const run=page(cycle({running:{since:'2026-12-18T13:30:00+03:00',project:'sham-scent',task:'k-9'}}));has(plain(run.html()),/دورة عمل جارية منذ اليوم ١:٣٠ م: حكاية المظلة الثانية، عطور الشام كوزمتكس/);sound(run);for(const r of run.routes())lacks(plain(run.page(r)),/k-[79]/,r);
  const old=page(cycle({running:{since:'2026-12-16T13:30:00+03:00',project:'sham-scent',task:'k-404'}}));has(plain(old.html()),/دورة عمل بدأت .*: عطور الشام كوزمتكس/);lacks(plain(old.html()),/جارية منذ|k-404/);
  has(plain(page(null).html()),/قيد العمل/)
}

/* ── ١٤. تقارير صعبة ── */
function checkHard(){
  /* كلمة لا يعرفها القالب: كلمة محايدة، ولا تتوقف الصفحة ولا يظهر المفتاح */
  const odd=report();Object.assign(odd.projects[0].events[0],{role:'newrole',status:'odd',mode:'odd'});odd.projects[0].events.push({...odd.projects[0].events[0],id:'by-publish',role:'publish',status:'done',title:'مراجعة نص المنشور'});
  Object.assign(odd.projects[0].videos[0],{stage:'weird',state:'weird'});odd.projects[0].videos[5].stage='weird';odd.projects[0].accounts=[{platform:'Threads',handle:'@x',url:'',status:'odd',samples:[]}];odd.projects[0].pictures[0].kind='banner';
  odd.projects[1].competitors=[{id:'r',name:'منافس',role:'newrole',channels:[]}];odd.waiting[0].kind='newkind';
  const o=boot(odd);sound(o);for(const r of o.routes())lacks(o.page(r),/>[^<]*(newrole|weird|newkind)[^<]*</,r);
  has(plain(o.page('project/sham-scent/work')),/مسؤول النشر/);o.run('E.forEach(eventInfo)');has(plain(o.page('project/sham-scent/team')),/الفريق/);
  /* تقرير فارغ */
  const empty=boot(report({projects:[],waiting:[]}));sound(empty);has(empty.page('home'),/أضف أول مشروع/);has(empty.html(),/data-op="intake"/);has(plain(empty.page('home')),/لا فيديو قيد العمل الآن/);
  /* تقرير قديم بلا الحقول الجديدة */
  const old=report({publish:undefined});delete old.activity;delete old.waiting;delete old.cycle;
  for(const p of old.projects){for(const k of ['family','color','folder','facts','avoid','factsAt','arabicOnly','narrators','logo','logoGround','pictures'])delete p[k];for(const v of p.videos)for(const k of ['opening','lang','pair','state','step','workedAt','edition','delivered','deliveredAt','replacedBy','thumb'])delete v[k]}
  const q=boot(old);sound(q);has(plain(q.page('project/sham-scent')),/بصوت Nasreen|Nasreen - Clear/);has(plain(q.page('gallery')),/المظلة نسيتها عندكم/);lacks(q.html(),/<img src=""/);
  /* ٢٠٠ مشروع: كلها في صفحتها، والرئيسية والمعرض لا يرسمان كل شيء دفعة واحدة */
  const big=report();big.projects=Array.from({length:200},(_,i)=>({...copy(big.projects[i%3]),id:'p-'+i,name:['عطور','مايكرو','توك'][i%3]+' '+i}));big.waiting=[];
  const g=boot(big);assert.equal(count(g.page('projects'),'class="band"'),200);assert.equal(count(g.page('home'),'class="band"'),40);has(plain(g.html()),/كل المشاريع \(٢٠٠\)/);assert.ok(count(g.page('gallery'),'data-op="film"')<=72);has(plain(g.html()),/اعرض ٧٢٨? .*غيرها|اعرض [٠-٩٬]+ .*غيرها/);
  assert.equal(g.run("find('مايكرو 199').length>0||find('مايكرو 196').length>0"),true);sound(g,['home','projects','gallery','backstage','studies','work','team','usage','plans','research','rivals','project/p-7']);
  /* تقرير تالف: كلام وزر، لا صفحة بيضاء */
  for(const bad of ['','{','{"schema":1}','null']){const x=boot(bad);has(x.html(),/تعذّرت قراءة هذا التقرير/,bad);has(x.html(),/data-op="import"/)}
}
/* نص خبيث في كل حقل: يُعرض حروفاً، ولا يصير وسماً ولا رابطاً ولا لوناً */
function checkHostile(){
  const bad='"><img src=x onerror="pwn()"><svg onload=\'pwn()\'></script><script>pwn()</script>',x=report({publish:packs()}),far='https://evil.example/';
  const soil=o=>{for(const k in o){const v=o[k];if(v&&typeof v==='object')soil(v);else if(typeof v==='string'&&!['id','platform','schema','at','role','status','stage','state','mode','lang','pair','video','kind','item','fileId','take','date','since','deliveredAt','workedAt','madeAt','step','family','provider','project','thumb','logo','shot','format'].includes(k))o[k]=bad}};
  soil(x.projects);soil(x.waiting);soil(x.publish.projects);
  for(const p of x.projects){p.name='اسم '+bad;p.website='javascript:pwn()';p.store='https://u:p@evil.example/';p.folder='../../" onclick="pwn()';p.color={vivid:'red;background:url('+far+')',light:'x',on:'"><b>',pop:'expression(1)'};p.logoGround='url('+far+')';p.logo=far+'l.png';for(const v of p.videos){v.thumb=far+'t.png';if(v.drive)v.drive.id='x" onclick="pwn()'}for(const k of p.pictures)k.thumb='data:image/svg+xml,<svg onload=pwn()>'}
  x.projects[1].logo='data:image/svg+xml;base64,PHN2Zz4=';
  const b=boot(x),clean=(v,at)=>{lacks(v,/<img src=x|<svg onload|<script|<b>"|javascript:|evil\.example|expression\(/i,at);for(const m of v.matchAll(/<[a-z][^>]*>/gi))lacks(m[0].replace(/"[^"]*"/g,'""'),/\son\w+=/i,at+' '+m[0].slice(0,120))};
  for(const r of b.routes())clean(b.page(r),r);
  for(const id of b.run('[...FX.keys()]')){b.op('film',id);clean(b.card(),id);b.op('note',id);clean(b.card(),'ملاحظة '+id)}
  for(const id of b.run('[...PX.keys()]')){b.op('picture',id);clean(b.card(),id)}
  b.run('E.forEach((e,i)=>ops.event(i))');clean(b.card(),'event');b.op('answer','0');clean(b.card(),'answer');b.op('voice','sham-scent');clean(b.card(),'voice');b.op('order','sham-scent');clean(b.card(),'order');b.op('find');b.type('sq','اسم');clean(b.card()+b.el('sr').innerHTML,'find');clean(b.el('hop').innerHTML+b.el('nav').innerHTML,'chrome')
}

/* ── ١٥. داخل إطار بلا سجلّ العارض: بلا إذن نسخ، وبلا لمس سجل المتصفح ── */
async function checkFrame(){
  const b=boot(report(),{framed:true,clipboard:'denied'}),steps=['projects','project/sham-scent','gallery'];
  for(const r of steps)b.page(r);b.op('film','sham-scent/ready/late');b.op('close');
  assert.deepEqual(b.log.history,[],'لا خطوة تُضاف إلى سجل الإطار');assert.equal(b.el('up').hidden,false,'سهم الرجوع داخل الصفحة');
  b.op('up');assert.equal(b.run('here'),'project/sham-scent');has(b.html(),/data-back/);assert.equal(b.el('up').hidden,true);b.op('up');b.op('up');assert.equal(b.run('here'),'home');assert.equal(b.run('goBack()'),false);
  b.op('note','sham-scent/ready/umbrella');b.type('nx','أبطأ قليلاً');await b.run('copyNow()');
  assert.equal(b.log.copied,null);assert.equal(b.log.exec,1);has(b.log.selected,/أبطأ قليلاً/,'النص محدّد ليُنسخ باليد');has(b.el('copyStatus').textContent,/لم يسمح المتصفح بالنسخ\. النص محدّد أمامك/);assert.ok(JSON.parse(b.store['studio-desk']).drafts,'ما لم يُنسخ لا تُمسح مسودته');
  const older=boot(report(),{framed:true,clipboard:'old'});older.op('note','sham-scent/ready/umbrella');older.type('nx','أبطأ');await older.run('copyNow()');has(older.el('copyStatus').textContent,/نُسخت/);
  /* ملفاً مستقلاً: كل صفحة خطوة، وكل نافذة خطوة، والتقليب بالسهمين داخل النافذة ليس خطوة */
  const alone=boot(report(),{hash:'#gallery'});assert.deepEqual(alone.log.history,['replace']);assert.equal(alone.run('here'),'gallery','الرابط المحفوظ يفتح صفحته');
  alone.page('projects');alone.op('film','sham-scent/ready/late');alone.run("ring.ids.push('sham-scent/ready/umbrella')");alone.op('hop','1');assert.deepEqual(alone.log.history,['replace','push','push']);
  alone.op('film','micro-mart/ready/w0');assert.deepEqual(alone.log.history,['replace','push','push','push'])
}

/* ── ١٦. بشاشة حقيقية حين يكون Playwright مثبّتاً: العرض، والنقطة، والسحب الجانبي، والشبكة ── */
async function checkScreen(){
  let chromium;for(const at of ['playwright',path.join(require('node:child_process').execSync('npm root -g',{encoding:'utf8'}).trim(),'playwright')])try{({chromium}=require(at));break}catch{}
  if(!chromium)return 'لم يُفحص على شاشة: Playwright غير مثبّت';
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'board-')),file=path.join(dir,'board.html'),data=room(Object.assign(rich(),{at:new Date(Date.now()-6e5).toISOString()}));
  data.projects[0].videos[0].deliveredAt=data.projects[0].videos[1].deliveredAt=data.at;
  data.projects[2].name='اسم طويل جداً لمشروع واحد كي نرى كيف ينكسر على شاشة ضيقة SuperLongLatinNameWithoutAnySpaceInsideIt';
  fs.writeFileSync(file,template.replace('__STUDIO_V2__',()=>JSON.stringify(data).replace(/</g,'\\u003c')));
  const browser=await chromium.launch(),wrong=[];let pages=0;
  try{
    for(const [width,height,scheme] of [[320,640,'light'],[390,844,'dark'],[430,932,'light'],[768,1024,'light'],[1280,900,'dark']]){
      const ctx=await browser.newContext({viewport:{width,height},colorScheme:scheme,locale:'ar'});await ctx.route(/^(https?|wss?):/,r=>r.abort());const p=await ctx.newPage();
      p.on('pageerror',e=>wrong.push(width+': '+e.message));p.on('request',r=>{if(!/^(file|data):/.test(r.url()))wrong.push('طلب إلى '+r.url())});
      await p.goto('file://'+file);await p.waitForSelector('h1');
      const bad=await p.evaluate(width=>{
        const out=[],d=document.documentElement;
        /* النقطة على سطر رقمها مهما كان العدد */
        for(const n of [1,2,7,11,31,100,433]){const s=document.querySelector('.say .nb');s.firstElementChild.textContent=many(n,'film');const r=document.createRange();r.setStart(s.lastChild,0);r.setEnd(s.lastChild,1);const a=r.getBoundingClientRect(),b=[...s.firstElementChild.getClientRects()].at(-1);if(Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)>14)out.push(width+': نقطة وحدها بعد '+n)}
        for(const r of ['home','projects','gallery','gallery?state=work','studies','ops','backstage',...Object.keys(pages),'kit/line-motion','kit/map-lines','staff/editor','staff/voice',...P.flatMap(p=>['project/'+p.id,...Object.keys(subs).map(k=>'project/'+p.id+'/'+k)])]){go(r);if(d.scrollWidth>d.clientWidth)out.push(width+': سحب جانبي في '+r+' '+d.scrollWidth)}
        go('home');for(const x of [...FX.values()].slice(0,4)){open(x.id);const t=document.querySelector('.db');if(t.scrollWidth>t.clientWidth)out.push(width+': سحب جانبي في بطاقة '+x.id);ops.note(x.id);if(t.scrollWidth>t.clientWidth)out.push(width+': سحب جانبي في ملاحظة '+x.id)}
        for(const id of PX.keys()){ops.close();ops.picture(id);const t=document.querySelector('.db');if(t.scrollWidth>t.clientWidth)out.push(width+': سحب جانبي في صورة '+id)}
        /* على الهاتف واللوح يصل كل صف في جدار الصور الحافة إلا الأخير، مهما اختلط القائم بالعريض */
        for(let k=1;k<=9&&width<960;k++){const n=rowsOf(Array.from({length:40},(_,i)=>({r:(i*i*k+i)%(k+4)<3?.5625:.8,vs:[]}))).slice(0,-1).filter(([,w])=>w).length;if(n)out.push(width+': '+n+' صف لا يصل الحافة، الخليط '+k)}
        /* وعلى الشاشة الواسعة لا تُصغّر لقطةٌ خفيفة واحدة صفّها كله */
        if(width>=960){go('project/sham-scent');const n=rowsOf(Array.from({length:9},(_,i)=>({r:.8,h0:i?212:156,vs:[]})))[0][0].length;if(n>6)out.push(width+': لقطة خفيفة جمعت '+n+' صور في صف واحد')}
        /* ما يُضغط بالإبهام لا يقلّ عن ٤٠ بكسل */
        ops.close();for(const r of ['home','projects','project/sham-scent','studies','plans','ops','kit','staff','memory']){go(r);for(const e of document.querySelectorAll('.nav a,.seg a,.tools button,.band,.b,.pill,.toc a,.shot,.hubs a,.tally button,.bar2,a.row,summary')){const b=e.getBoundingClientRect();if(b.width&&(b.width<40||b.height<40))out.push(width+': هدف صغير في '+r+' '+(e.className||e.textContent)+' '+Math.round(b.width)+'×'+Math.round(b.height))}}
        return out
      },width);
      wrong.push(...bad);pages++;await ctx.close()
    }
    wrong.push(...await checkHand(browser,file))
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
  assert.deepEqual(wrong,[]);
  return 'وعلى '+pages+' مقاسات في Chromium: لا سحب جانبي، ولا نقطة وحدها، ولا طلب خارجي. وباللمس: الرجوع خطوة خطوة، وإعادة التحميل، ومكان الكتابة، وتحديد النص، وشريط اللحظة، والتنقل بلوحة المفاتيح'
}

/* هاتف باللمس: ما لا تكشفه الصفحة المصغّرة، لأنه يتعلق بسجل المتصفح ومواضع العناصر على الشاشة */
async function checkHand(browser,file){
  const wrong=[],same=(a,b,why)=>{if(JSON.stringify(a)!==JSON.stringify(b))wrong.push('هاتف: '+why+' '+JSON.stringify(a)+' بدل '+JSON.stringify(b))},ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ar'}),p=await ctx.newPage();
  p.on('pageerror',e=>wrong.push('هاتف: '+e.message));
  const at=async()=>{await p.waitForTimeout(90);return p.evaluate(()=>[here.split('?')[0],$('dlg').open?$('dtitle').textContent:'',Math.round(scrollY)])};
  await p.goto('file://'+file);await p.waitForSelector('h1');
  await p.evaluate(()=>{go('gallery');scrollTo(0,500);ops.film('sham-scent/ready/umbrella');ops.note('sham-scent/ready/umbrella')});same(await at(),['gallery','ملاحظة على فيديو',500],'نافذة فوق نافذة');
  await p.goBack();same(await at(),['gallery','فيديو جاهز',500],'رجوع من الملاحظة');
  await p.reload();await p.waitForSelector('h1');same(await at(),['gallery','فيديو جاهز',500],'إعادة تحميل');
  await p.goBack();same(await at(),['gallery','',500],'رجوع بعد إعادة التحميل');await p.evaluate(()=>go('project/micro-mart'));await p.goBack();same(await at(),['gallery','',500],'رجوع إلى المعرض');await p.goBack();same((await at()).slice(0,2),['home',''],'رجوع إلى اليوم');
  /* لوحة المفاتيح تأخذ نحو نصف الشاشة: النص يبقى فوقها. والوقت يمشي من اليسار، فزر الثانية التالية على يمين السابقة */
  await p.evaluate(()=>ops.note('sham-scent/ready/umbrella'));const box=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)},q);
  const back=await box('[data-op=nudge][data-id="-1"]'),fore=await box('[data-op=nudge][data-id="1"]');if(back[0]>=fore[0])wrong.push('هاتف: زرّا الثانية معكوسان');
  await p.tap('#nx');await p.waitForTimeout(60);const nx=await box('#nx');if(nx[3]>440)wrong.push('هاتف: خانة الملاحظة تنزل تحت لوحة المفاتيح '+nx);if(nx[3]-nx[1]<80)wrong.push('هاتف: خانة الملاحظة ضيقة '+nx);
  /* تحديد نص ينتهي خارج النافذة لا يغلقها */
  await p.fill('#nx','نص طويل يُحدَّد بالسحب إلى خارج النافذة');const top=(await box('#dlg'))[1];await p.mouse.move(200,nx[1]+20);await p.mouse.down();await p.mouse.move(200,Math.max(2,top-20),{steps:4});await p.mouse.up();same((await at())[1],'ملاحظة على فيديو','تحديد انتهى خارج النافذة');
  await p.evaluate(()=>shut());
  /* ما يصل إليه مفتاح Tab لا يختبئ خلف الشريط السفلي */
  await p.evaluate(()=>go('project/sham-scent'));for(let i=0;i<45;i++){await p.keyboard.press('Tab');const e=await p.evaluate(()=>{const a=document.activeElement,r=a.getBoundingClientRect(),n=$('nav').getBoundingClientRect();return!$('nav').contains(a)&&a!==document.body&&r.height<n.top-60&&r.bottom>n.top+1?(a.className||a.textContent).slice(0,40)+' '+Math.round(r.bottom):''});if(e)wrong.push('هاتف: خلف الشريط السفلي '+e)}
  await ctx.close();return wrong
}

/* ── غرفة العمليات ── عيّنة مخترعة بكل حقول board_hub.py: مهارة من كل حالة، وموظف ممتحَن وآخر بلا عمل، وعمل متوقف بسببه */
function room(d=report()){
  const at=new Date(Date.parse(d.at)-3*36e5).toISOString(),day=d.at.slice(0,10);
  d.cycle={mode:'cycles',cycles:3,stopped:true,running:null,last:null,stale:null,queue:[{id:'k-1',task:'كاروسيل العطر الجديد',project:'sham-scent',priority:'normal',status:'queued'},{id:'k-2',task:'حكاية المظلة الثانية',project:'micro-mart',priority:'urgent',status:'queued'}]};
  const bare=(name,state,o={})=>({name,kind:'skill',title:name,does:'وصف قصير',source:'مستودع ثانٍ',state,staff:[],fields:[],projects:[],deps:[],uses:0,last:'',works:[],tests:[],shot:'',...o});
  d.hub={
    ops:{at,stopped:true,why:'يرتّب الفريق القواعد أولاً.',doing:[{what:'اختبار حركة العناوين',who:'editor',tool:'line-motion',project:'sham-scent',since:at}],finished:[{what:'ورقة قوالب العطر',who:'designer',project:'sham-scent',at,result:'أربعة قوالب'}],
      halted:[{what:'تصوير شاشة المتجر',why:'ينتظر حساب عرض',project:'micro-mart'}],next:[{what:'حكاية المظلة الثانية',project:'micro-mart',why:'مناسبة قريبة',urgent:true},{what:'كاروسيل العطر الجديد، حسب studio-state/sham-scent/roles/plan-2026-12-17.md',project:'sham-scent',why:'بانتظار «ابدا العمل»',urgent:false}],waiting:2,closed:5,
      progress:[{project:'sham-scent',done:3,total:12},{project:'micro-mart',done:12,total:16}]},
    kit:{at,rows:[
      {name:'line-motion',kind:'skill',title:'حركة السطر',does:'سطر عربي يظهر كلمة كلمة فوق صورة معتمدة.',how:'تأخذ النص والصورة وتعيد مقطعاً قصيراً.',source:'مستودع المثال',url:'https://github.com/example/line-motion',license:'MIT',version:'2.1.0',value:'عنوان متحرك بلا تصميم جديد.',quality:'الحروف متصلة',cost:'مجانية',runs:'محلياً',overlap:'محرّك المشاهد',result:'ناجحة',reason:'دخلت فيلماً مسلّماً',tested:'سطران ومقاسان',checkedAt:day,updatedAt:day,whyNot:'',state:'production',
        log:{production:1,test:4,upkeep:0,bad:0,credits:0,last:at,seconds:75},staff:['editor','designer'],fields:['العناوين'],projects:['sham-scent'],deps:['node'],uses:2,last:at,works:[{project:'sham-scent',item:'umbrella',what:'عنوان الافتتاح',at}],tests:[{at:day,question:'هل تكسر الحروف؟',result:'works',found:'لا كسر في سطرين.',verdict:'adopt',next:'فيلم كامل',use:'عناوين'}],shot:SHOT},
      bare('paper-cut','lab',{tests:[{at:day,question:'هل تناسبنا؟',result:'partly',found:'بطيئة',verdict:'retry'}]}),bare('map-lines','unused',{does:'خرائط متحركة',whyNot:'لا مشروع يحتاج خريطة الآن.'}),bare('voice-check','setup',{kind:'tool',whyNot:'تنتظر حزمة محلية.'}),bare('scene-lab','blocked',{kind:'engine',whyNot:'يحتاج معالج رسوم.'})]},
    staff:[{id:'editor',about:'يركّب الفيلم ويضبط إيقاعه. استخدمه فقط عند التفويض.',tools:['Read','Bash'],skills:['line-motion','غير مسجّلة'],duties:['تركيب المشاهد'],limits:['لا يعتمد عمله بنفسه'],count:1,projects:1,last:at,week:1,blocked:[{title:'قصّ النسخة الطويلة',project:'micro-mart',at}],done:[{title:'مونتاج المظلة',project:'sham-scent',at}],decisions:[{text:'المشهد الأول أقصر بثانية',project:'sham-scent',at}],doing:[{what:'اختبار حركة العناوين',project:'sham-scent',since:at,tool:'line-motion'}],
        exam:{at:day,task:'اكشف خطأً مزروعاً في فيلم قصير',verdict:'ناجح',note:'وجده من أول مرة',score:8,good:['سريع'],bad:['لم يذكر الثانية']}},
      {id:'voice',about:'يكتب كيف يُقال كل سطر.',tools:[],skills:[],duties:[],limits:[],count:0,projects:0,last:'',week:0,blocked:[],done:[],decisions:[],doing:[],exam:null}],
    memory:{projects:[{project:'sham-scent',files:12,at,known:30,limits:['لا وعد بمدة ثبات'],decisions:['لا موسيقى في أفلام العطر','جاهز'],font:'Cairo',templates:['الرفّ','النافذة'],colors:['#0b6bd3','red']}],copies:[{name:'الأصوات',at,files:9,bytes:232007810}],restore:{at:day,result:'نجحت',note:'أُعيدت ثلاثة ملفات وطابقت.'}},
    notes:{total:1,guarded:1,rows:[{words:'لا تقصّوا آخر كلمة',at:day,scope:'كل المشاريع',rule:'ذيل بعد آخر كلمة',guard:'فحص الصوت',times:2}]},
    rules:[{project:'sham-scent',packs:4,refused:1,clean:3,top:[{why:'رقم بلا مصدر',n:1}]}],
    roi:[{project:'sham-scent',spent:500,wasted:120,works:2,measured:1,rows:[{item:'umbrella',credits:300,wasted:120,views:1400,clicks:12},{item:'late',credits:200,wasted:0}]},{project:'micro-mart',spent:0,wasted:0,works:1,measured:0,rows:[{item:'w0'}]}],
    bridges:[{id:'social',name:'النشر عبر خدمة المثال',state:'ready',done:['مجرّب محلياً'],need:['توثيق الواجهة']}],services:[{id:'s',service:'خدمة المثال',kind:'api',status:'planned',can:['draft'],needs:[],project:''}],
    runs:{at,since:at,total:9,modes:{production:2,test:6,upkeep:1},bad:1,credits:120,seconds:400,days:[{day,production:2,test:6,upkeep:1}],projects:[{project:'sham-scent',n:3}],rows:[{at,name:'line-motion',op:'render',who:'editor',mode:'production',result:'ok',project:'sham-scent',assumed:false,seconds:75,credits:120},{at,name:'مجهولة',who:'voice',mode:'test',result:'failed',project:'',assumed:true,seconds:.2,credits:null}]},
    life:[{project:'sham-scent',count:{'مخطَّط':5,'موقوف':1,'جاهز للنشر':2,'منشور':1,'يُحدَّث':1,'مؤرشف':3},refresh:[{title:'umbrella',why:'منشور منذ ٩٠ يوماً: راجع السعر'}]}],
    health:{at,rows:[{name:'النسخة الاحتياطية',state:'ok',note:'قبل 3 ساعات'},{name:'المساحة',state:'warn',note:'الفاضي 3.2 غ.ب'},{name:'المحرّك',state:'bad',note:'شغّل `python3 fix.py --all` ثم أعد الفحص'}]}};
  return d
}
async function checkRoom(){
  const b=boot(room(),{now:AT}),page=r=>{const v=b.page(r);return[v,plain(v)]},n=sound(b,[...b.routes(),'kit/line-motion','kit/scene-lab','kit/nothing','staff/editor','staff/voice','staff/nobody']);
  assert.ok((b.el('nav').innerHTML.match(/<a /g)||[]).length<=6,'الشريط ستة على الأكثر');
  /* العمليات: من، وبماذا، ومنذ متى، ولماذا توقف، والتالي بترتيبه، والنسبة من العدد الفعلي */
  let [v,t]=page('ops');has(b.el('nav').innerHTML,/href="#ops" aria-current="page"/);
  has(t,/حُدّثت قبل ٣ ساعات/);has(t,/الإنتاج موقوف حتى تقول «ابدا العمل» مهمتان في الطابور/);has(t,/من المونتير بماذا حركة السطر المشروع عطور الشام كوزمتكس منذ متى منذ ٣ ساعات/);has(v,/href="#staff\/editor"/);has(v,/href="#kit\/line-motion"/);
  has(t,/تصوير شاشة المتجر السبب ينتظر حساب عرض/);assert.ok(t.indexOf('حكاية المظلة الثانية')<t.indexOf('كاروسيل العطر الجديد'));has(t,/عاجلة/);lacks(t,/studio-state|\.md|ملف العمل/);has(t,/ورقة قوالب العطر/);
  has(t,/خرج ١٥ عملاً من ٢٨ \(٥٤٪\)/);has(t,/مايكرو مارت ١٢ من ١٦ ٧٥٪/);has(v,/width:75%/);has(v,/width:25%/);
  for(const x of b.run('hubs.flatMap(g=>g[1])'))assert.ok(v.includes('href="#'+x+'"'),'قسم بلا رابط: '+x);
  /* قديم أكثر من يوم: تنبيه */
  has(plain(boot(room(),{now:'2026-12-20T20:00:00+03:00',hash:'#ops'}).html()),/مضى على هذه البيانات يومين/);
  /* التحكم: كل زر ينسخ نصاً حقيقياً، ولا زر يدّعي التنفيذ */
  has(t,/هذه الصفحة للقراءة ولا تنفّذ شيئاً/);lacks(v,/<button[^>]*>(?:<svg[\s\S]*?<\/svg>)?(?:<span>)?\s*(نفّذ|شغّل|أوقف|استأنف)/);assert.equal(count(t,'المستوى المطلوب:'),4);
  await b.run("take('ask-go')");has(b.log.copied,/^استأنف\. ابدا العمل/);has(b.log.copied,/لا نشر ولا شراء/);await b.run("take('ask-stop-all')");has(b.log.copied,/^وقّف الكل/);
  b.op('raise');has(b.card(),/انسخ الطلب/);b.type('r-job','k-2');await b.run('copyNow()');has(b.log.copied,/أول الطابور: حكاية المظلة الثانية، مشروع مايكرو مارت/);has(b.log.copied,/للفريق: k-2/);b.op('close');
  b.log.copied=null;b.op('addJob');b.type('j-p','micro-mart');await b.run('copyNow()');assert.equal(b.log.copied,null,'لا يُنسخ طلب فارغ');b.type('j-text','صورة للرفّ');await b.run('copyNow()');has(b.log.copied,/طابور مايكرو مارت:\nصورة للرفّ/);b.op('close');
  const go=room();go.hub.ops.stopped=go.cycle.stopped=false;const g=boot(go,{now:AT,hash:'#ops'});lacks(plain(g.html()),/الإنتاج موقوف/);await g.run("take('ask-stop')");has(g.log.copied,/^وقّف الإنتاج/);has(g.log.copied,/راصد الترندات مرة في اليوم/);assert.ok(!g.html().includes('ask-go'));
  const all=room();all.hub.ops.scope='all';let z=boot(all,{now:AT,hash:'#ops'}).html();has(plain(z),/كله موقوف حتى تقول «استأنف»/);assert.ok(!z.includes('ask-stop-all')&&z.includes('ask-go'),'لا يُعرض إيقاف ما هو موقوف');all.hub.ops.scope='production';z=boot(all,{now:AT,hash:'#ops'}).html();has(plain(z),/راصد الترندات يعمل مرة في اليوم/);assert.ok(z.includes('ask-stop-all'));
  /* المهارات: العدّاد مرشّح، والمرشّحات تجتمع، والبحث يبقى حين يعود المالك من صفحة مهارة */
  [v,t]=page('kit');has(t,/١ مستخدمة إنتاجياً ١ مختبرة تجريبياً ١ لم تُستخدم ١ تحتاج إعداداً ١ تواجه عائقاً تقنياً/);assert.equal(count(v,'href="#kit/'),5);
  b.op('set','ks|unused');assert.equal(count(b.html(),'href="#kit/'),1);has(b.html(),/data-id="ks\|unused" aria-pressed="true"/);b.op('set','ks|unused');b.pick('kk','engine');assert.equal(count(b.html(),'href="#kit/'),1);b.pick('kk','');b.pick('kw','editor');has(b.html(),/line-motion/);assert.equal(count(b.html(),'href="#kit/'),1);b.pick('kf','مستودع ثانٍ');has(plain(b.html()),/لا مهارة بهذا الاختيار/);b.op('kitAll');
  b.type('kq','خرائط');assert.equal(count(b.el('result').innerHTML,'href="#kit/'),1);b.page('kit/map-lines');has(plain(b.html()),/لماذا لا تُستعمل في الإنتاج لا مشروع يحتاج خريطة الآن/);has(plain(b.html()),/الترخيص غير متاح/);b.back();assert.equal(b.run('K.q'),'خرائط');b.op('kitAll');
  [v,t]=page('kit/line-motion');for(const x of ['حركة السطر','كيف تعمل','الترخيص MIT','2.1.0','مجانية','سطران ومقاسان','هل تكسر الحروف؟','اعتُمدت','عنوان الافتتاح','المظلة نسيتها عندكم','المستودع على GitHub','محرّك المشاهد','العناوين','node'])assert.ok(t.includes(x),'صفحة المهارة ينقصها '+x);
  has(v,/href="https:\/\/github\.com\/example\/line-motion"/);has(v,/class="proof" src="data:image\/webp/);has(v,/href="#staff\/editor"/);lacks(v,/href="#staff\/designer"/,'لا رابط لموظف بلا صفحة');lacks(t,/لماذا لا تُستعمل/);
  /* الموظفون */
  [v,t]=page('staff');has(t,/المونتير الآن: اختبار حركة العناوين/);has(t,/لا عمل موثّق بعد/);has(v,/role="img" aria-label="سجل واحد في آخر ١٤ يوماً/);
  [v,t]=page('staff/editor');for(const x of ['تركيب المشاهد','لا يعتمد عمله بنفسه','غير مسجّلة','الدرجة ٨','الجيد سريع','الناقص لم يذكر الثانية','متوقف عنده','قصّ النسخة الطويلة','المشهد الأول أقصر بثانية','قراءة الملفات'])assert.ok(t.includes(x),'صفحة الموظف ينقصها '+x);has(v,/href="#kit\/line-motion"/);lacks(t,/استخدمه فقط/);
  has(plain(b.page('staff/voice')),/لم يُسجَّل له امتحان بعد/);has(b.page('work'),/class="rl" href="#staff\/editor"/);b.op('event','0');has(b.card(),/href="#staff\/editor"/);b.op('close');
  /* الذاكرة والعائد والمراحل والالتزام والصحة. ما لم يُقَس «غير متاح» */
  t=page('memory')[1];has(t,/الأصوات ٩ ملفات، ٢٣٢ ميغابايت قبل ٣ ساعات/);has(t,/اختبار الاستعادة نجحت أُعيدت ثلاثة ملفات/);has(t,/الخط Cairo القوالب الرفّ، النافذة/);has(t,/لا موسيقى في أفلام العطر/);has(t,/الملاحظة «لا تقصّوا آخر كلمة» القاعدة ذيل بعد آخر كلمة الفحص الذي يحرسها فحص الصوت/);lacks(b.html(),/background:red/);
  t=page('roi')[1];has(t,/المظلة نسيتها عندكم ٣٠٠ ١٬٤٠٠ ١٢ وين الطلب؟ ٢٠٠ غير متاح غير متاح غير متاح بعد: التحويل/);has(t,/مايكرو مارت غير متاح/);has(t,/حكاية رقم 1 غير متاح بعد: الرصيد، المشاهدات، النقرات، التحويل/);
  [v,t]=page('life');has(t,/يحتاج تحديثاً ١ المظلة نسيتها عندكم/);has(v,/aria-label="مخطَّط ٥، موقوف ١، جاهز للنشر ٢، منشور ١، يُحدَّث ١، مؤرشف ٣"/);has(v,/--n:5;/);
  t=page('rules')[1];has(t,/مرفوضة ١|١ مرفوضة/);{let r=page('runs')[1];has(r,/٢ إنتاج ٦ تجربة ١ صيانة/);has(r,/حركة السطر render المونتير ?، عطور الشام كوزمتكس ?، ٧٥ ثانية، ١٢٠ من الرصيد/);has(r,/انهار/);has(r,/\(صاحب الأداة\)/);b.op('set','um|production');lacks(plain(b.html()),/مجهولة/);b.op('set','um|production');has(page('kit/line-motion')[1],/تشغيلها الفعلي إنتاج ١ تجربة ٤ صيانة ٠ تعثّر ٠ آخر مرة .{4,30}، مجموع الوقت ٧٥ ثانية/);lacks(plain(b.html()),/object Object/);r=page('services')[1];has(r,/جاهزية الربط القادم النشر عبر خدمة المثال جاهز عندنا مجرّب محلياً ينتظر منك توثيق الواجهة/)};has(t,/رقم بلا مصدر/);t=page('health')[1];lacks(t,/python3|--all/);assert.ok(t.indexOf('شغّل أمر')<t.indexOf('الفاضي'),'العطل أولاً');has(t,/عمر البيانات/);
  /* البحث يشمل المهارات والموظفين، والأقسام القديمة تبقى تُفتح */
  assert.ok(b.run("find('خرائط').some(x=>x.kind==='skill')"));assert.ok(b.run("find('المونتير').some(x=>x.kind==='staff')"));b.op('find');b.type('sq','line');has(b.el('sr').innerHTML,/href="#kit\/line-motion"/);b.type('sq','المونتير');has(b.el('sr').innerHTML,/href="#staff\/editor"/);b.op('close');
  /* نص خبيث في كل حقل جديد */
  const bad='"><img src=x onerror="pwn()"><script>pwn()</script>',x=room(),soil=o=>{for(const k in o){const w=o[k];if(w&&typeof w==='object')soil(w);else if(typeof w==='string'&&!['id','project','at','since','state','who','item','last'].includes(k))o[k]=k==='url'?'javascript:pwn()':bad}};soil(x.hub);x.hub.kit.rows[0].name=bad;
  const e=boot(x,{now:AT});for(const r of [...e.routes(),'kit/'+bad,'staff/editor']){const w=e.page(r);lacks(w,/<img src=x|<script|javascript:/i,r)}
  return n
}

/* المنظومة: الوصول والخدمات والمعرفة والتقويم والأدوات والمختبر والجودة والملاحظات والتطوير. كلها اختيارية: الغائب لا يظهر، والمعطوب لا يكسر الصفحة */
function checkHub(){
  const more=JSON.parse(read('examples/hub-demo.json')),base=()=>{const d=JSON.parse(read('examples/studio-demo.json'));d.projects[0].studio=JSON.parse(read('examples/production-demo.json'));return d};
  const full=base();full.hub=copy(more.hub);full.projects[0].hub=copy(more.project);const b=boot(full);sound(b);
  const behind=b.page('ops');for(const x of ['أقسام العمليات','التقويم والحملات','الخدمات والوصول','الأدوات والمهارات','المختبر','مراجعات الجودة','ملاحظاتك وفحوصها','تطوير الاستوديو'])has(behind,new RegExp(x),'العمليات');
  has(b.page('calendar'),/بداية العام الدراسي/,'التقويم');has(b.html(),/يفوت قريباً/);has(b.html(),/كل طاولة برمزها/);has(b.html(),/مواعيد متعارضة/);
  has(b.page('services'),/بانتظار بياناتها/,'الخدمات');has(b.html(),/ما نحتاجه منك لربطها/);has(b.html(),/غير محفوظة/);lacks(b.html(),/ACCESS_|Bearer|token/i,'لا سرّ ولا اسم متغيّر');
  has(b.page('tools'),/غير متاحة هنا/,'الأدوات');has(b.html(),/لم تُجرَّب بعد/);has(b.page('labs'),/نجحت جزئياً/,'المختبر');has(b.html(),/أعمال عالمية درسناها/);has(b.html(),/حساء ينسكب/);has(b.html(),/table-qr/);has(b.page('quality'),/يُعاد/,'الجودة');has(b.page('notes'),/بلا موسيقى عالية/,'الملاحظات');has(b.html(),/لا يقيس الذوق/);
  has(b.page('growth'),/ينتظرك/,'التطوير');has(b.page('usage'),/السقف المقترح/,'الاستهلاك');has(b.html(),/اقتراح ينتظر قرارك/);
  has(b.page('project/menu/reach'),/التصوير والاختبار/,'الوصول');has(b.html(),/لا إذن بعد/);has(b.html(),/App Store/);has(b.html(),/الإصدار 1\.3\.0/);has(b.page('project/menu/know'),/طلب من الطاولة/,'المعرفة');has(b.html(),/ما لا نقوله/);has(b.page('project/menu/numbers'),/مشاهدة/,'النتائج');
  /* تقرير قديم بلا المنظومة: لا قسم فارغ ولا عطل */
  const old=boot(base());sound(old);lacks(old.page('ops'),/التقويم والحملات|المهارات والمحركات|الموظفون/,'تقرير قديم');has(plain(old.html()),/سجل العمل/);has(plain(old.html()),/هذه الصفحة للقراءة ولا تنفّذ شيئاً/);
  /* بيانات غريبة: لا تكسر صفحة */
  for(const bad of [null,'x',7,[],{services:'x',lab:7,craft:'x',tools:'x',calendar:[],notes:'x',quality:{},cost:'x',growth:7},{services:[{}],lab:[{}],craft:[{}],tools:{skills:[{}],engines:[{}],reach:[{}]},calendar:{items:[{}],campaigns:[{}]},notes:{rows:[{}]},quality:[{}],cost:{},growth:[{}]},
    {kit:'x',staff:7,ops:'x',memory:'x',rules:'x',roi:7,life:'x',health:'x'},{kit:{rows:[{},null,{name:7}]},staff:[{},null,{id:'odd'}],ops:{doing:[{}],next:[null],halted:'x',progress:[{}]},memory:{projects:[{}],copies:[{}],restore:null},rules:[{}],roi:[{}],life:[{}],health:{rows:[{}]}},
    {kit:{rows:[{name:'bare'}]},staff:[{id:'editor'}],ops:{},memory:{projects:[{project:'menu'}]},rules:[{project:'menu',packs:1}],roi:[{project:'menu'}],life:[{project:'menu',count:{}}],health:{}}]){const d=base();d.hub=copy(bad);d.projects[0].hub=copy(bad);sound(boot(d))}
  for(const bad of [{access:{},knowledge:{},performance:{}},{access:{targets:[{}],apps:[{}]},knowledge:{rows:[{}],total:1},performance:{results:[{}]}}]){const d=base();d.projects[0].hub=bad;sound(boot(d))}
}

function checkLearn(){
  const base=()=>JSON.parse(read('examples/studio-demo.json'));
  const d=base();d.hub=copy(JSON.parse(read('examples/hub-demo.json')).hub);const b=boot(d),p=plain(b.page('learn'));
  has(p,/أخطاء مكتشفة ٣ مغلقة بدليل ١ مفتوحة ٢ رجعت بعد إصلاحها ١ تكرّر منها ١/);has(p,/الوقت ١٢ ث قبل، ٧٫٥ ث بعد/);has(p,/من ٣٫٧ إلى ٤٫٧/);has(p,/عيّنة صغيرة/);has(p,/لا فرق/);has(p,/سؤال من ثلاثة بلا جواب/);has(p,/لكل المشاريع/);
  const rest=p.slice(p.indexOf('التحسينات، قبل وبعد'));assert.ok(rest.indexOf('سؤال من ثلاثة')<rest.indexOf('صفحة فيها كلمة غريبة'),'المفتوح قبل المغلق');
  has(p,/رجعت بعد إصلاحها ١/);has(p,/أخطاء رجعت بعد اعتماد إصلاحها/);has(p,/الإصلاح الذي لم يكفِ مسح الكلمة من الصفحة وحدها/);has(p,/رجعت في صفحة ثانية/);has(p,/لا محاولات مسجّلة بعد/);
  {const d=base();d.hub={learn:{errors:[],counts:{back:0,fixed:5}}};has(plain(boot(d).page('learn')),/لا خطأ رجع بعد إصلاحه حتى الآن، من ٥ أخطاء أُصلحت/)}
  for(const bad of [{},{errors:[{}],changes:[{name:'x'}],lessons:'x',rates:[{name:'editor',kind:'staff'}],guards:7,counts:null},{at:'x',errors:[{what:'a',state:'odd',kind:'odd'}]}]){const d=base();d.hub={learn:bad};lacks(plain(boot(d).page('learn')),/undefined|NaN|\[object|\bnull\b/,'learn')}
}

/* لكل فيديو: كم محاولة، ولماذا أُعيد، وأي درس طُبّق. واستهلاك كلود رقم مقيس أو «غير متاح» */
function checkTries(){
  const more=JSON.parse(read('examples/hub-demo.json')),base=()=>JSON.parse(read('examples/studio-demo.json')),d=base();d.hub=copy(more.hub);d.projects[0].hub=copy(more.project);
  const b=boot(d),p=plain(b.page('learn'));has(p,/محاولات كل فيديو ٢/);has(p,/السبب: انقطع الاتصال/,'آخر سبب وحده، والباقي على صفحة الفيديو');has(p,/طُبّق: المقدمة جملة واحدة قصيرة/);has(p,/محاولتان/,'مراجعة ثانية، ولا يُعدّ التسجيل الأول ولا الرفع إعادة إنتاج');
  const film=id=>{const k=b.run(`[...FX.values()].find(x=>x.vs.some(v=>v.v.id==='${id}')).id`);b.run(`open(${JSON.stringify(k)})`);return plain(b.card())};
  let v=film('scan');has(v,/المحاولات والدروس/);has(v,/المحاولات ٢ \(الأولى، ثم جولة مراجعة\)/);has(v,/الرفع محاولتان من الملف نفسه، بلا إعادة إنتاج/);has(v,/سبب الإعادة المقدمة طويلة/);has(v,/المقدمة جملة واحدة قصيرة ، وكيف: صارت سؤالاً من أربع كلمات/);has(v,/استهلاك كلود ٤٨ مليون وحدة نص، ٩٢٪ منها إعادة قراءة/);
  v=film('winter');has(v,/المحاولات نجح من أول مرة/);has(v,/سبب الإعادة لم يُعَد/);has(v,/لم يُسجَّل درس/);has(v,/غير متاح لهذا العمل/);v=film('faq');has(v,/لم تُسجَّل لهذا العمل/);lacks(v,/المحاولات ٠/,'غير المسجّل ليس صفراً');
  const u=plain(b.page('usage'));has(u,/في آخر ٣ أيام: ٣٧٠٫٥ مليون وحدة نص/);has(u,/نسبة اشتراكك غير متاح هنا/);has(u,/المجدوِل مرتان \(٩ نداءات، ٥ مليون\)/);has(u,/من الصفر مرتان بعد توقف طويل/);has(plain(boot(base()).page('usage')),/الاستهلاك الفعلي: غير متاح/);has(u,/ما وصل كل وكيل في أول نداء/);has(u,/التكليف ألفان|التكليف ٢٬٠٠٠/);has(u,/٩٨ ألف/);has(u,/كل فيديو معتمد، قبل البطاقات وبعدها/);has(u,/قبل البطاقات\sفيديو واحد:\s*جديد\s١٠\sمليون،\sمن الكاش\s٩٠\sمليون/);lacks(plain(boot(base()).page('usage')),/قبل البطاقات/);
  const h=plain(b.page('health'));has(h,/فحوص بلا كلود ٤٤ منها بلا شغل ٤١ مرات فتح المجدوِل كلود ٣ منها بلا شغل ١/);has(h,/كل ما سُلّم موجود ويطابق بصمته/);has(h,/يُعاد وحده/);has(h,/انقطع الاتصال بـدرايف/);lacks(h,/menu-winter-ar/,'اسم العمل لا اسم الملف');has(h,/اختبار الاستئناف والمحادثة مغلقة/);has(h,/ما الذي أيقظه مهمة مجدولة لمرة واحدة/);has(h,/التأخير ٧٠ ثانية/);
  for(const bad of [{claude:{main:{}}},{claude:7,checks:'x'},{claude:{main:{total:1},days:[{}],why:[{}]},checks:{due:{},uploads:{rows:[{}],check:{}}}},{checks:{due:{last:{}},uploads:{}}},{claude:{main:{total:1},first:[{},7,{first:9}],compare:[{},{works:[7]},{works:['menu/scan']}]},checks:{resume:[{},{way:'x'},9]}}]){const d=base();d.hub=copy(bad);d.projects[0].hub={tries:{scan:{},winter:7,faq:{tries:[{}],lessons:[{}]}}};const b=boot(d);for(const x of ['usage','health','learn'])lacks(plain(b.page(x)),/undefined|NaN|\[object|\bnull\b/,x)}
  for(const bad of ['x',[],7]){const d=base();d.projects[0].hub={tries:bad};sound(boot(d))}
  /* منصّتان: لكل عمل ما صُرف على كلٍّ منهما، وحصّة وقت المدير مكتوبة تقديراً. ونسبة الاشتراك من سجل Codex كما هي */
  v=film('scan');has(v,/استهلاك Codex ٢٫٦ مليون وحدة نص، ٥٠٪ منها إعادة قراءة/);has(v,/حصّته من وقت المدير ٥٫١ مليون وحدة نص \(تقدير:/);
  has(u,/Codex في آخر يوم: ٨ مليون وحدة نص/);has(u,/من اشتراك Codex، آخر ٥ ساعات ١٢٫٥٪ يتجدد/);has(u,/من اشتراك Codex، الأسبوع ٤٠٪/);lacks(plain(boot(base()).page('usage')),/Codex/,'بلا Codex لا يُذكر');
  {const d=base();d.projects[0].hub={tries:{scan:{tries:[],lessons:[],claude:{total:3e6,read:2e6,of:2}},'scan-en':{tries:[],lessons:[],claude:{total:3e6,read:1e6,of:2}}}};const m=boot(d).run(`(m=>[m.use.total,m.use.read,m.use.of])(madeOf(P[0],['scan','scan-en']))`);assert.deepEqual([...m],[6e6,3e6,1],'لغتا العمل الواحد يُجمع استهلاكهما، ولا يُقال إنه حصّة')}
  {const d=base();d.hub={crew:[{id:'codex-1',platform:'codex',state:'here',at:AT}]};has(plain(boot(d).page('usage')),/استهلاك Codex: غير متاح/,'منصة بلا سجل: غير متاح، لا صفر')}
  const o=plain(b.page('ops'));has(o,/من يعمل على الاستوديو ٢/);has(o,/كلود ١\s?حاضر/);has(o,/Codex ١\s?غاب/);has(o,/مهمته الآن كاروسيل المنيو الشتوي/);has(o,/أنهى ١٢ عملاً/);has(o,/يستطيع كل شيء: صور، أفلام، صوت، نشر/);has(o,/يستطيع صور\. ينقصه: أفلام، صوت، نشر/);lacks(o,/queue-time/,'اسم يُقرأ لا معرّف');lacks(plain(boot(base()).page('ops')),/من يعمل على الاستوديو/,'عامل واحد بلا شغل مشترك: لا قسم');
  {const d=base();d.projects[0].videos[0].owner='codex-2';d.hub={crew:[{id:'claude-3',platform:'claude',state:'here',at:AT,works:[{project:'menu',work:'winter-tray',title:'صينية الشتاء',what:'تسليم'},{project:'menu',work:'no-name-yet',title:'',what:''}]}]};const w=boot(d),t=plain(w.page('ops'));has(t,/صينية الشتاء/);lacks(t,/winter-tray|no-name-yet|: تسليم/,'اسم العمل لا رمزه');has(t,/عمل جديد/);assert.equal(w.run("workerName(P[0].videos[0].owner)"),'Codex ٢')}
  for(const bad of [{crew:[{}]},{crew:7},{crew:[{id:'x'}]},{crew:[{id:'codex-3',can:7}]},{crew:[{id:'codex-3',can:[]}]},{crew:[{id:'codex-2',works:[{}],job:{}}],codex:{main:{}}},{codex:{main:{calls:1},share:{windows:[{},{used:1}]},days:[{}]}}]){const d=base();d.hub=copy(bad);const b=boot(d);for(const x of ['usage','ops'])lacks(plain(b.page(x)),/undefined|NaN|\[object|\bnull\b/,x)}
}

/* نمو الحسابات: المجموع من نوع واحد، والتغيّر بين قراءتين من النوع نفسه، والغائب «غير متاح» لا صفر */
function checkFans(){
  const more=JSON.parse(read('examples/hub-demo.json')),base=()=>JSON.parse(read('examples/studio-demo.json')),d=base();d.hub=copy(more.hub);const b=boot(d);sound(b,['fans','ops','home','project/menu/accounts','project/relay/accounts']);
  let v=b.page('fans'),t=plain(v);has(t,/١٬٥٦٨/);has(t,/المتابعون زاد ٨٨/,'مجموع المتابعين وتغيّره');has(t,/من حسابين\. المشاهدات والإعجابات في آخر ٢٨ يوماً/);lacks(t,/١٧٬٠٤٨/,'مشاهدات منذ فُتح الحساب لا تُجمع مع مشاهدات شهر');
  has(t,/المتابعون زاد ٨٨ منذ ٢٦ نوفمبر/,'التغيّر من أول قراءة في الشهر وبيومها');has(t,/بلا تغيّر منذ ١٠ ديسمبر/);has(t,/نقص ٣٠٠ منذ ١٠ ديسمبر/);has(t,/هذه أول قراءة، ويظهر النمو من الثانية/);has(t,/قُرئت .{4,40} من صفحة الحساب العامة/);has(t,/بانتظار أول قراءة ١/);has(t,/غير متاح/);has(t,/كل القراءات \(٤\)/);has(t,/الإعجابات قراءة ١٠ ديسمبر ١٢٠/,'رقم أقدم من آخر قراءة يحمل يومه');
  assert.equal(count(v,'<figure class="trend">'),1,'الخط لما له ثلاث قراءات فأكثر');has(v,/aria-label="المتابعون من ١٬١٨٠ إلى ١٬٢٦٨"/);assert.equal(count(v,'<circle '),4);
  has(plain(b.page('home')),/نمو الحسابات كل الحسابات/);has(b.html(),/href="#fans"/);has(plain(b.page('ops')),/نمو الحسابات ٣ من ٤ مقروءة/);
  has(t,/بلاد المتابعين \(أكثر ٥ من ٣٨\) (?:المملكة العربية )?السعودية ٦١٠ ٥٠٪/);has(t,/أكثر المتابعين من (?:المملكة العربية )?السعودية والإمارات العربية المتحدة والكويت\. من بلاد السوق كلها ٨٠٪\./);lacks(t,/لا يقيس جمهور المشروع/);lacks(t,/على الأقل/);
  const far=base();far.hub={fans:[{project:'menu',platform:'facebook',handle:'far.demo',rows:[['2026-10-01',3100],['2026-10-27',3000],['2026-11-23',2870],['2026-11-24',2880]].map(([d,n])=>({at:d+'T12:00:00+03:00',source:'csv',followers:n,least:true})),where:{of:45,sum:2880,top:[['BR',720],['JP',360],['SB',15]],home:[['SY',null]]}}]};
  t=plain(boot(far).page('fans'));has(t,/المتابعون على الأقل نقص ١٢٠ منذ ٢٧ أكتوبر/,'القراءة اليومية لا تُخفي اتجاه الشهر');has(t,/آخر قراءة ٢٤ نوفمبر\. .*أرقام ٢٤ نوفمبر من ملف أرسلته\. عدد المتابعين مجموع أكثر الدول وحدها/);has(t,/البرازيل ٧٢٠ ٢٥٪/);has(t,/جزر سليمان ١٥ أقل من ١٪/);has(t,/سوريا ليست بين ٤٥ دولة في الملف\. فعددهم هنا لا يقيس جمهور المشروع/);
  for(const w of [7,'x',{},{sum:0,of:0,top:[]},{sum:9,top:'x'},{sum:9,top:[null,['X'],['??',9]],home:'x'}]){const d=base();d.hub={fans:[{...copy(far.hub.fans[0]),where:w}]};const z=boot(d);sound(z,['fans','project/menu/accounts'])}
  t=plain(b.page('project/relay/accounts'));has(t,/نمو الحسابات/);has(t,/relay_demo/);lacks(t,/menu_demo/,'حساب مشروع في مشروع آخر');
  /* كل الحسابات: من زاد ومن نقص وكم من السوق، والمدّة نفسها لها كلها. وصفحة المشروع بلا مقارنة بين المشاريع */
  has(plain(b.page('fans')),/زاد ٨٨ منذ ٢٦ نوفمبر .*زاد: منيو رقمي على إنستغرام \(٨٨\)\./);has(t=plain(b.page('fans')),/تغيّر المتابعين من حساب واحد، وما بدأت قراءته بعد ذلك اليوم لا يدخل فيه\./);lacks(plain(b.page('project/menu/accounts')),/زاد: منيو/);
  const two=base(),row=(project,platform,l,home)=>({project,platform,handle:project+'.demo',read:27,rows:l.map(([d,n])=>({at:d+'T00:00:00+00:00',source:'csv',followers:n})),...(home?{where:{of:45,sum:1000,top:[['BR',500]],home}}:{})});
  two.hub={fans:[row('menu','instagram',[['2026-11-01',900],['2026-11-08',860],['2026-11-29',700]]),row('menu','facebook',[['2026-11-01',1200],['2026-11-08',1150],['2026-11-29',1000]],[['SY',null]]),row('relay','facebook',[['2026-11-08',990],['2026-11-29',1000]],[['SY',120]]),row('relay','instagram',[['2026-11-25',10],['2026-11-29',60]]),row('relay','youtube',[['2026-11-20',0],['2026-11-29',0]])]};
  /* حسابان من ٢٨ يوماً وواحد من ٢١: الكل من ٨ نوفمبر (−١٦٠ −١٥٠ +١٠)، لا −٣٩٠ من مدّتين. وحساب عمره أربعة أيام لا يقصّرها ولا يدخل */
  t=plain(boot(two).page('fans'));has(t,/٢٬٧٦٠/);has(t,/نقص ٣٠٠ منذ ٨ نوفمبر/);has(t,/زاد: [^.]*على فيسبوك \(١٠\)\. ونقص حسابين\./);has(t,/تغيّر المتابعين من ٣ حسابات، وما بدأت قراءته بعد ذلك اليوم لا يدخل فيه/);has(t,/نقص ٢٠٠ منذ ١ نوفمبر/,'والبطاقة على مدة حسابها هو');has(t,/من بلد السوق نفسه ٦٪ من المتابعين، في حسابين نعرف بلاد متابعيها/);has(t,/قراءة كل أسبوع \(٢ من ٢٧\)/);
  /* لا قراءة واحدة: يُقال ما ينقص، ولا تظهر أصفار */
  const n=base();n.hub={fans:more.hub.fans.map(x=>({...x,rows:[]}))};const e=boot(n);t=plain(e.page('fans'));has(t,/لم تصل قراءة بعد/);has(t,/بانتظار أول قراءة ٤/);lacks(t,/٠/);lacks(plain(e.page('project/menu/accounts')),/لم تصل قراءة بعد/);
  lacks(plain(boot(base()).page('home')),/نمو الحسابات/,'تقرير قديم بلا القسم');
  for(const bad of ['x',7,[],[{}],[null],[{project:'menu',platform:'x',rows:'x'}],[{project:'menu',platform:'instagram',handle:'a',rows:[{},null,{at:'x',followers:3},{at:'2026-12-17',followers:'كثير'}]}],[{project:'ghost',platform:'instagram',handle:'a',rows:[]}]]){const d=base();d.hub={fans:copy(bad)};const z=boot(d);for(const r of ['fans','home','ops','project/menu/accounts'])lacks(plain(z.page(r)),/undefined|NaN|\[object|\bnull\b/,r)}
}

/* ما نجح: المشاهدات غير الإعجاب، والحكم من خمسة في كل جهة، ولا يُقال سبب */
function checkOutside(){
  const base=()=>JSON.parse(read('examples/studio-demo.json')),post=(n,metrics,title='',platform='instagram')=>({item:'',platform,at:'2026-12-20T09:00:00+00:00',source:'csv',hours:400,organic:null,metrics,post:{url:'https://www.instagram.com/p/'+n+'/',published:'2026-12-03T10:00:00+03:00',kind:'video',title}});
  const d=base();d.projects[0].hub={performance:{results:[post('a',{likes:3,comments:0},'منشور قديم'),post('b',{likes:6,comments:2},'كيف تختار القهوة؟'),post('b',{likes:9,comments:2},'كيف تختار القهوة؟')]}};d.hub={fans:[{project:'menu',platform:'instagram',handle:'a',rows:[{at:'2026-12-17T09:00:00+03:00',source:'csv',followers:3}]}]};
  const b=boot(d);sound(b,['fans','project/menu/numbers']);let t=plain(b.page('project/menu/numbers'));
  has(t,/منشورات من خارج الاستوديو ٢ الأكثر إعجاباً أولاً\. الملف بلا مشاهدات لها/);has(t,/كيف تختار القهوة؟ إعجاب ٩ تعليق ٢ إنستغرام، فيديو، نُشر .*منشور قديم إعجاب ٣ تعليق ٠/,'آخر قراءة لكل منشور، والأكثر أولاً');lacks(t,/لا أرقام بعد|مشاهدة|غير متاح/);
  t=plain(b.page('fans'));has(t,/ما الذي نجح .* كل المنشورات \(٢\) كيف تختار القهوة؟ .*٩ إعجاب .*إشارة أولى لا حكم\. لم تصل أرقام أعمال الاستوديو بعد/);lacks(t,/المعتاد/);
  d.projects[0].hub.performance.results=[post('a',{views:4,likes:0},'أول','youtube'),post('b',{views:35,likes:0,avgWatch:14},'','youtube')];const z=boot(d);t=plain(z.page('project/menu/numbers'));has(t,/الأكثر مشاهدة أولاً\. منشور بلا نصّ مشاهدة ٣٥ إعجاب ٠ متوسط المشاهدة ١٤ ثانية/);lacks(plain(z.page('fans')),/إشارة أولى/,'صفر إعجاب ليس إشارة');
  for(const bad of [{post:7},{post:{}},{post:{url:7}},{post:{url:'x',title:null},metrics:null},{post:{url:'javascript:alert(1)',title:'x'},metrics:{likes:2}}]){d.projects[0].hub.performance.results=[bad,null];const y=boot(d);for(const r of ['fans','project/menu/numbers']){const v=y.page(r);lacks(plain(v),/undefined|NaN|\[object|\bnull\b/,r);lacks(v,/href="javascript/)}}
}
function checkWorked(){
  const more=JSON.parse(read('examples/hub-demo.json')),base=()=>JSON.parse(read('examples/studio-demo.json')),d=base();d.hub=copy(more.hub);d.projects[0].hub=copy(more.project);const b=boot(d);sound(b,['fans','project/menu/numbers']);
  let t=plain(b.page('project/menu/numbers'));has(t,/ما جلب المشاهدات من الطاولة إلى المنيو بمسحة إنستغرام، بعد ٣ أيام ٤٬٢٠٠ ٣٫٥ ضعف المعتاد/);has(t,/ما أحبّه الناس الإعجابات لكل ألف مشاهدة هل يتغيّر رمز الطاولة كل مرة؟ إنستغرام، بعد ٣ أيام ٦١٫٥/,'الأحبّ غير الأوسع وصولاً، والرقم بوحدته');lacks(t,/ما حفظوه/,'مقياس بلا أرقام لا يظهر');has(t,/٣٠٫٢ مثل المعتاد/);
  has(t,/صيغة العنوان «سؤال» على إنستغرام: ٢٫٨ ضعف بقية المنشورات في المشاهدات \(٦ مقابل ٦\)/);has(t,/يتغيّر شيء واحد، صيغة العنوان: «سؤال» مقابل «جملة»\. الباقي لتكتمل: «سؤال» ١، «جملة» ٢/);has(t,/ولا تثبت السبب/);
  t=plain(b.page('fans'));has(t,/ما الذي نجح منيو رقمي كل النتائج/);has(t,/ما أحبّه الناس هل يتغيّر رمز الطاولة كل مرة؟ \(٦١٫٥ إعجاب لكل ألف مشاهدة، ٢٫٠٥ ضعف المعتاد\)/);has(b.html(),/href="#project\/menu\/numbers"/);
  /* عيّنة لا تكفي: الترتيب يظهر والحكم لا. ولا أرقام: يُقال ما سيأتي بلا صفر */
  const few=base();few.hub=copy(more.hub);few.projects[0].hub=copy(more.project);Object.assign(few.projects[0].hub.performance.learned,{found:[],enough:0});has(plain(boot(few).page('project/menu/numbers')),/لا حكم بعد: المقارنة تحتاج خمسة منشورات من كل نوع/);
  few.projects[0].hub.performance.learned.enough=3;has(plain(boot(few).page('project/menu/numbers')),/لا فرق واضح بعد بين ما قيس/);
  const none=base();none.hub=copy(more.hub);t=plain(boot(none).page('fans'));has(t,/ما الذي نجح جاهز وينتظر أول أرقام المنشورات/);lacks(t,/المعتاد/);
  for(const bad of [null,7,'x',{},{top:'x'},{top:[null,{},{measure:'views'}]},{top:[{measure:'views',value:3,item:'x'}],found:[null,{measure:'views',times:2}],next:'x'},{top:[{measure:'odd',value:1}],next:{what:'x',need:[null,'x',['a']]}}]){const d=base();d.projects[0].hub={performance:{results:[],learned:copy(bad)}};d.hub={fans:copy(more.hub.fans)};const z=boot(d);for(const r of ['fans','project/menu/numbers'])lacks(plain(z.page(r)),/undefined|NaN|\[object|\bnull\b/,r)}
}

async function main(){
  checkFile();checkHub();const routes=await checkDemo(),b=checkHome();checkVisits();checkPages(b);await checkNote();await checkPacks();await checkRoom();checkTrail();checkKit();checkWords();checkLayers();await checkLetters();checkTrends();await checkStudies();await checkPacked();checkRail();checkCycles();checkLearn();checkTries();checkFans();checkWorked();checkOutside();checkHard();checkHostile();await checkFrame();
  const screen=process.argv.includes('--no-screen')?'لم يُفحص على شاشة: --no-screen':await checkScreen();
  console.log('OK: '+routes+' project and global views of the old report, project isolation, narrator, intake, research, import and rollback; today, visits, chapters, gallery, search, notes, posts, trends, operations room, skills, staff, memory, unknown words, empty, old and 200-project reports, hostile text, frame without clipboard.\n    '+screen+'.')
}
