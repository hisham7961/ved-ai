/* محاكاة عارض المالك على Google دون أي اتصال به: من يقرأ، وأي ملف يُختار، ثم الصفحة نفسها داخل إطاره.  node tests/google.cjs */
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
const {boot,plain,has,lacks,count,sound,rich,packed}=require('./board.cjs');
const template=fs.readFileSync('google-app/Dashboard.html','utf8');
const manifest=JSON.parse(fs.readFileSync('google-app/appsscript.json','utf8'));
assert.equal(manifest.webapp.access,'MYSELF');
assert.deepEqual(manifest.oauthScopes,['https://www.googleapis.com/auth/drive.readonly']);
let files=[],privateFolder=true;
const flags={getSharingAccess:()=> 'PRIVATE',getEditors:()=>[],getViewers:()=>[]};
function file(time,data,extras={}){
 return {...flags,getName:()=> 'studio-20261218-aabbccdd.json',getLastUpdated:()=>new Date(time),getSize:()=>200,isTrashed:()=>false,getBlob:()=>({getDataAsString:()=>JSON.stringify(data)}),...extras}
}
const drive={Access:{PRIVATE:'PRIVATE'},getFolderById:id=>{
 assert.equal(id,'folder_id');
 return {...flags,getSharingAccess:()=>privateFolder?'PRIVATE':'PUBLIC',getFiles(){let q=files.slice();return {hasNext:()=>q.length>0,next:()=>q.shift()}}}
}};
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'folder_id'})},DriveApp:drive,HtmlService:{createHtmlOutput:html=>({html,setTitle(){return this},addMetaTag(){return this}}),createHtmlOutputFromFile:name=>({getContent:()=>template})}});
vm.runInContext(fs.readFileSync('google-app/Code.gs','utf8'),ctx);
const render=()=>ctx.doGet({parameter:{folderId:"other"}}).html;
assert.match(render(),/لم يصل/);
const one={schema:2,demo:false,at:'2026-12-18T02:00:00+03:00',projects:[]};
const newer={...one,at:'2026-12-18T03:00:00+03:00',marker:'</script><img src="evil">$&'};
files=[file(2,newer),file(1,one),file(4,one,{getName:()=> 'private.json'})];
const html=render();
assert.ok(html.includes('id="payload"'));
assert.ok(!html.includes('<img src="evil">'));
assert.deepEqual(JSON.parse(html.split('<script id="payload" type="application/json">')[1].split('</script>')[0]),newer);
/* الشكل من المجلد نفسه: الأحدث حين يطابق اسمه بصمته، والمركّب حين لا */
{const crypto=require('node:crypto'),put=(time,text,o={})=>({...flags,getName:()=>'template-'+crypto.createHash('sha256').update(o.sum||text).digest('hex').slice(0,12)+'.html',getLastUpdated:()=>new Date(time),getSize:()=>text.length,isTrashed:()=>false,getBlob:()=>({getDataAsString:()=>text}),...o});
 ctx.Utilities={DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,t)=>[...crypto.createHash('sha256').update(t).digest()].map(b=>b>127?b-256:b)};
 const fresh='<b>شكل جديد</b>__STUDIO_V2__',older='<b>أقدم</b>__STUDIO_V2__',data=file(2,one);
 files=[data,put(1,older),put(3,fresh)];assert.match(render(),/^<b>شكل جديد<\/b>\{"schema":2/);
 for(const bad of [put(3,fresh,{sum:'غيره'}),put(3,fresh,{getViewers:()=>[1]}),put(3,fresh,{getSharingAccess:()=>'PUBLIC'}),put(3,'<b>بلا موضع</b>'),put(3,fresh,{getSize:()=>4e6}),put(3,fresh,{isTrashed:()=>true})]){files=[data,bad];assert.ok(render().includes('id="payload"'))}
 files=[data]}
privateFolder=false;
assert.match(render(),/المجلد غير/);privateFolder=true;
files.push(file(6,{...one,demo:true}));
assert.match(render(),/لا يتطابق/);
files=[file(4,one,{getViewers:()=>[1]})];
assert.match(render(),/راجع صلاحيات/);
files=[file(5,one,{getSize:()=>13000000})];
assert.match(render(),/فارغ أو كبير/);

/* ── الصفحة كما يستلمها إطار Google ── الملف يقرأه العارض، والقالب يعمل من داخله بلا إذن نسخ */
const code=fs.readFileSync('google-app/Code.gs','utf8');lacks(code,/doPost|createFile|setContent|setTrashed|UrlFetchApp|MailApp|GmailApp/);
const inside=html=>html.split('<script id="payload" type="application/json">')[1].split('</script>')[0];
const shown=(data,o={})=>{files=[file(9,data)];const html=render();assert.equal(count(html,'__STUDIO_V2__'),0);assert.equal(count(html,'<script'),2);assert.deepEqual(JSON.parse(inside(html)),JSON.parse(JSON.stringify(data)));return boot(inside(html),{html,framed:true,clipboard:'denied',...o})};
(async()=>{
 const full=rich();full.projects[0].name="اسم $& $' $` </script><b>جريء</b>";
 const b=shown(full);sound(b);assert.deepEqual(b.log.history,[]);
 /* وكما يُرفع مضغوطاً: يقبله العارض المركّب، والصفحة نفسها حرفاً حرفاً */
 const small=shown(JSON.parse(packed(full)));for(const r of ['home','projects','gallery','project/sham-scent'])assert.equal(small.page(r),b.page(r),r);
 /* المسار داخل الاسم معزول الاتجاه، فيقرؤه الفحص بمسافة حوله */
 has(plain(b.page('projects')),/اسم \$& \$' \$` < ?\/script ?><b>جريء< ?\/b ?>/);lacks(b.html(),/<b>جريء/);
 /* كل رابط إلى الخارج يفتح في نافذة مستقلة: الإطار لا يعرض درايف داخله */
 let links=0;for(const r of b.routes()){for(const m of b.page(r).matchAll(/<a [^>]*href="https:[^>]*>/g)){links++;has(m[0],/target="_blank"/,r);has(m[0],/rel="noopener noreferrer"/,r)}}
 for(const id of b.run('[...FX.keys(),...PX.keys()]')){b.op(id.includes('scent-list')?'picture':'film',id);for(const m of b.card().matchAll(/<a [^>]*href="https:[^>]*>/g)){links++;has(m[0],/href="https:\/\/drive\.google\.com\/file\/d\/[-\w]+\/view"/);has(m[0],/target="_blank"/)}}
 assert.ok(links>20,'روابط: '+links);
 /* سجلّ العارض (google.script.history): كل صفحة ونافذة خطوة، وزر الرجوع في الهاتف يرجعها واحدة واحدة. وبلاه لا يُضاف إلى السجل شيء، كما فوق */
 const g=shown(full,{viewer:true}),where=()=>[g.run('here'),g.el('dlg').open];g.page('gallery');g.page('project/sham-scent');g.op('film','sham-scent/ready/umbrella');g.op('note','sham-scent/ready/umbrella');
 for(const x of [['project/sham-scent',true],['project/sham-scent',false],['gallery',false],['home',false]]){g.back();assert.deepEqual(where(),x)}
 assert.ok(!g.log.left);assert.deepEqual(g.log.history,[]);assert.equal(g.log.viewer.filter(x=>x==='push').length,4);
 /* ما يُحفظ على الجهاز مفتاح واحد، والصفحة تعمل حين يمنع الإطار الحفظ أصلاً */
 assert.deepEqual(Object.keys(b.store),['studio-desk']);const walled=shown(full,{storage:false});assert.throws(()=>walled.run('localStorage'));has(plain(walled.html()),/وصل/);walled.op('note','sham-scent/ready/umbrella');walled.type('nx','ملاحظة');has(walled.el('prompt').value,/ملاحظة/);
 /* تقرير قديم من عارض اليوم، وتقرير بلا مشاريع */
 const old=JSON.parse(fs.readFileSync('examples/studio-demo.json','utf8'));old.demo=false;const o=shown(old);sound(o);has(o.page('home'),/منيو رقمي/);
 has(shown(one).html(),/أضف أول مشروع/);
 /* القالب بنسختين من موضع البيانات لا يُعرض */
 const twice=vm.createContext({...ctx,HtmlService:{...ctx.HtmlService,createHtmlOutputFromFile:()=>({getContent:()=>template+'__STUDIO_V2__'})}});vm.runInContext(code,twice);assert.match(twice.doGet().html,/راجع قالب Dashboard/);
 console.log('OK: simulated owner-only Apps Script, permissions, newest file, no caller override, escaping and invalid file handling; the returned page inside a frame: new, old and empty reports, outside links, viewer history, blocked clipboard and storage.')
})().catch(e=>{console.error(e);process.exitCode=1});
