const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const template=fs.readFileSync('google-app/Dashboard.html','utf8'), code=template.split('<script>')[1].split('</script>')[0],data=JSON.parse(fs.readFileSync('examples/studio-demo.json','utf8'));
const examples=fs.readFileSync('examples/Studio-V3.html','utf8');
data.projects[0].studio=JSON.parse(fs.readFileSync('examples/production-demo.json','utf8'));
assert.equal(code,examples.split('<script>')[1].split('</script>')[0]);
assert.deepEqual(JSON.parse(examples.split('<script id="payload" type="application/json">')[1].split('</script>')[0]),data);
const elements={},events={};
class El{
 constructor(){this.value='';this.innerHTML='';this.classList={remove(){},add(){}}}
 addEventListener(){} focus(){} select(){} close(){this.open=false} showModal(){this.open=true}
 querySelector(){return el('prepare')} replaceChildren(){this.innerHTML=''}
}
function el(k){return elements[k]??=new El()}
el('payload').textContent=JSON.stringify(data);
const document={getElementById:el,querySelector:()=>null,addEventListener(k,fn){events[k]=fn}};
const ctx=vm.createContext({URL,document,console,location:{hash:''},setTimeout(){},clearTimeout(){},window:{addEventListener(){},scrollTo(){}},history:{replaceState(){ctx.location.hash='#home'}}});
const run=s=>vm.runInContext(s,ctx);
run(code);
assert.match(el('page').innerHTML,/منيو رقمي/);
let routes=0;
function page(hash){
 ctx.location.hash='#'+hash;run("paint()");
 const view=el('page').innerHTML;
 assert.ok(view.length>80);
 assert.doesNotMatch(view,/undefined|NaN/);
 routes++;
 return view;
}
for(const k of run('Object.keys(listNav)'))page(k);
for(const i of data.projects.keys()){
 for(const k of run('Object.keys(subNav)'))page('project/'+i+'/'+k);
}
assert.match(page("project/0/research"),/Foodics/);
assert.doesNotMatch(page("project/0/research"),/حسابَي اختبار/);
assert.match(page("project/0/accounts"),/Instagram/);
assert.match(page("project/0/work"),/تقديم شاشة الهاتف/);
assert.ok(!page('project/1/work').includes('منيو رقمي ·'));
assert.match(page('project/1/team'),/Chatwoot/);
assert.match(page("project/0/studio"),/ElevenLabs/);
assert.match(page("project/0/studio"),/مثبّت لهذا المشروع/);
assert.match(page("project/1/studio"),/بانتظار اختيارك/);
assert.match(page('home'),/سامر \(مثال\) · عيّنة B/);
assert.match(page('project/0/summary'),/سامر \(مثال\) · عيّنة B · شامية · حوارية دافئة/);
assert.match(page('project/0/studio'),/B · معتمد/);
assert.match(page('project/1/summary'),/بانتظار اختيار الراوي/);
assert.doesNotMatch(page('project/1/summary'),/سامر/);
run("voiceDialog(P[0])");
assert.match(el('dtext').innerHTML,/نوع الصوت/);
run("voiceMessage(P[0])");
assert.match(el('dtext').innerHTML,/انتظر اختياري/);
assert.match(page("project/0/studio"),/استهلاك التعليق لكل فيديو/);
assert.match(page("project/0/studio"),/هاتف ثلاثي الأبعاد/);
assert.match(page("project/0/vault"),/الافتتاحية/);
assert.match(page("project/0/lab"),/الفرضية/);
assert.doesNotMatch(page("project/1/studio"),/هاتف ثلاثي الأبعاد/);
assert.match(page("project/0/summary"),/غرفة الإنتاج/);
run("note3(P[0],P[0].studio.runs[0].id)");
assert.match(el('dtext').innerHTML,/لهذا الفيديو فقط/);
run("ask3(P[0],'vault')");
assert.match(el('dtext').innerHTML,/منافسينا/);
assert.equal(run("E.length"),10);
assert.equal(run("R.length"),5);
run("eventInfo(E.find(e=>e.id==='qr-review'))");
assert.match(el('dtext').innerHTML,/Foodics free QR setup/);
assert.match(el('dtext').innerHTML,/ملف Zyda/);
run("rivalInfo(R[0])");
assert.match(el('dtext').innerHTML,/سجل الرصد/);
run("videoInfo(V[0])");
assert.match(el('dtext').innerHTML,/أعمال مرتبطة/);
assert.doesNotMatch(el('dtext').innerHTML,/data-op="accept"/);
assert.equal(run("safe('javascript:alert(1)','a')"),"");
assert.equal(run("safe('https://u:p@example.com','a')"),"");
run("intake()");
el('in-name').value="مشروع";el('in-website').value='https://example.org/?token=test';
el('prepare').onclick();
assert.match(el('in-status').textContent,/راجع/);
el('in-website').value='https://example.org/';
el('prepare').onclick();
assert.match(el('dtext').innerHTML,/اسألني عن الروابط الناقصة/);
assert.throws(()=>run("assign({schema:1})"));
assert.throws(()=>run("assign({...D,projects:[P[0],P[0]]})"));
const imp=async body=>el('file').onchange({target:{files:[{size:body.length,text:async()=>body}]}});
(async()=>{
 const privateData=JSON.parse(JSON.stringify(data));privateData.demo=false;privateData.projects[0].name='<img onerror="injected">';
 await imp(JSON.stringify(privateData));
 assert.match(el('top').innerHTML,/تقرير خاص/);
 assert.ok(!el('page').innerHTML.includes('<img onerror'));
 assert.ok(el('page').innerHTML.includes('&lt;img'));
 const old=JSON.parse(JSON.stringify(privateData)); delete old.projects[0].studio;
 await imp(JSON.stringify(old));assert.match(page('project/0/studio'),/لم تُسجل هوية/);
 privateData.projects[0].studio.runs[0].opening='<svg onload=alert(1)>';
 await imp(JSON.stringify(privateData));assert.ok(page('project/0/studio').includes('&lt;svg'));
 privateData.projects[0].studio.references[0].motion=null;
 await imp(JSON.stringify(privateData));assert.ok(page('project/0/studio').includes('&lt;svg'));
 await imp('bad');assert.equal(run('D.demo'),false);
 await imp(JSON.stringify({...privateData,projects:[]}));
 assert.match(el('page').innerHTML,/أضف أول مشروع/);
 console.log('OK: '+routes+' project and global views, project isolation, intake, research, linked work, report import, escaping and rollback.');
})().catch(e=>{console.error(e);process.exitCode=1});
