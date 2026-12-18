const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const css=fs.readFileSync(process.argv[2]||'examples/Studio-Report-Demo.html','utf8');
const script=css.split('<script>')[1].split('</script>')[0];
class Tag {
 constructor(){this.style={};this.content=[];this.classList={add(){},remove(){},toggle(){}};this.value='0'}
 set textContent(t){this.content=[t]} get textContent(){return this.content.map(x=>x instanceof Tag?x.textContent:x).join('')}
 add(o){this.content.push(o)} replaceChildren(){this.content=[];this.value='0'} append(...c){this.content.push(...c)}
}
const tags={}; for (const m of css.matchAll(/\bid="([^"]+)"/g)) tags[m[1]]=new Tag();
const document={getElementById:k=>tags[k],createElement:()=>new Tag()};
const scope={document,Option:class{}, console};
vm.runInNewContext(script,scope);
assert.equal(tags.tokens.textContent,"49,930");
assert.match(tags.delta.textContent,/0\.5/);
tags.s.value="0";tags.s.onchange();
assert.match(tags.delta.textContent,/1\.2/);
tags.v.value="2";tags.v.onchange();
assert.match(tags.delta.textContent,/غير متاح/);
assert.match(tags.coverage.textContent,/جزئي/);
console.log("OK: report totals, switch period, switch video, reset handling, missing readings.");
