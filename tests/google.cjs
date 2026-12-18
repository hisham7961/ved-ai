const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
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
privateFolder=false;
assert.match(render(),/المجلد غير/);privateFolder=true;
files.push(file(6,{...one,demo:true}));
assert.match(render(),/لا يتطابق/);
files=[file(4,one,{getViewers:()=>[1]})];
assert.match(render(),/راجع صلاحيات/);
files=[file(5,one,{getSize:()=>6000000})];
assert.match(render(),/فارغ أو كبير/);
console.log('OK: simulated owner-only Apps Script, permissions, newest file, no caller override, escaping and invalid file handling.');
