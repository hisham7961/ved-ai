/* أرقام الاستهلاك. القسم الأول تقرير المشروع المحلي report.html، والثاني صفحة «الاستهلاك» في لوحة الاستوديو.
   node tests/dashboard.cjs [تقرير.html] */
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const css=fs.readFileSync(process.argv[2]||path.join(__dirname,'../examples/Studio-Report-Demo.html'),'utf8');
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

/* ── لوحة الاستوديو ── مجاميع معروفة سلفاً. ما لم يُقَس يُقال إنه بلا قياس، ولا يُكتب صفراً */
const {boot,plain,has,lacks,count,report,base,film,AT}=require('./board.cjs'),now='2026-12-18T14:20:00+03:00';
const say=(video,credits,take='take-01')=>({video,take,narrator:'سلمى',at:AT,status:'ready',model:'eleven_v3',credits,characters:100,seconds:20});
const voice=narrations=>({brand:{},shots:[],ideas:[],references:[],feedback:[],takes:[],tests:[],reviews:[],runs:[],narrations});
const fee=(value,unit,month='2026-12')=>({vendor:'مكتبة',value,unit,month}),tokens=n=>({tokens:n,usd:n&&n/400,partial:false,lastDelta:null});
const books=(account={})=>report({account,waiting:[],projects:[
 base('a','مشروع أول',{monthlyBudget:20,videos:[film('f1','فيلم أول',1,{meter:tokens(1200),fees:[fee(15,'USD'),fee(9,'USD'),fee(100,'USD','2026-11'),fee(400,'KWD')]}),film('f2','فيلم ثان',2),film('f3','فيلم ثالث',3,{meter:tokens(800)})],studio:voice([say('f1',300),say('f1',120,'take-02'),say('f2',null),say('f3',1000)])}),
 base('b','مشروع ثان',{monthlyBudget:50,videos:[film('g1','فيلم آخر',1,{fees:[fee(3,'USD')]})],studio:voice([say('g1',50)])}),
 base('c','مشروع بلا قياس',{monthlyBudget:5,videos:[film('h1','فيلم صامت',1)],studio:voice([say('h1',null),say('h1',null,'take-02')])}),base('d','مشروع بلا صوت')]});
const b=boot(books({week:63,session:140,at:'2026-12-18T09:00:00+03:00',weekReset:'2026-12-20T09:00:00+03:00',sessionReset:'2026-12-18T12:00:00+03:00'}),{now});
const bars=html=>[...html.matchAll(/<span class="nm t">([^<]*)<\/span><span class="track"><i style="--v:([\d.]+)"><\/i><b>([^<]*)<\/b>/g)].map(m=>[m[1],+m[2],m[3]]);
let v=b.page('usage'),t=plain(v);
/* المجموع هو مجموع التسجيلات المقيسة، ومرتّب من الأكبر، والعمود بنسبته من الأكبر */
has(t,/التعليق الصوتي ١٬٤٧٠ من الرصيد على الأقل/);has(t,/ومعها ٣ تسجيلات بلا قياس/);
assert.deepEqual(bars(v),[['مشروع أول',1,'١٬٤٢٠ على الأقل'],['مشروع ثان',.0352,'٥٠'],['مشروع بلا قياس',0,'بلا قياس']]);
lacks(t,/مشروع بلا صوت/);has(t,/مشروع بلا قياس: تسجيلان بلا قياس/);has(t,/مشروع ثان: ٥٠ من الرصيد في تسجيل واحد/);
/* رصيد كلود: النسبة كما قُرئت ووقت قراءتها، والعمود لا يتجاوز صندوقه */
has(t,/الأسبوع: ٦٣٪ قُرئت اليوم ٩:٠٠ ص، وتتجدد ٢٠ ديسمبر/);has(t,/آخر خمس ساعات: ١٤٠٪ قُرئت اليوم ٩:٠٠ ص، وكان موعد تجددها اليوم ١٢:٠٠ م/);has(v,/<i style="width:63%">/);has(v,/<i style="width:100%">/);
has(t,/استهلاك مرصود ٢٬٠٠٠ وحدة نص/);has(t,/تقدير بالدولار ٥/);has(t,/فيلم أول: ١٬٢٠٠ وحدة نص/);has(t,/فيلم آخر: بلا قياس، ٣ دولارات إلى مكتبة/);
/* السقف الشهري: دولار هذا الشهر وحده، لا شهر سابق ولا عملة أخرى */
has(t,/مشروع أول صُرف ٢٤ دولاراً هذا الشهر، والسقف ٢٠ دولاراً تجاوز السقف/);has(t,/مشروع ثان صُرف ٣ دولارات هذا الشهر، والسقف ٥٠ دولاراً/);has(t,/مشروع بلا قياس لا صرف مسجّل بالدولار هذا الشهر، والسقف ٥ دولارات/);assert.equal(count(t,'تجاوز السقف'),1);
has(t,/٤٠٠ د\.ك إلى مكتبة/);lacks(t,/USD|KWD|credits/);
/* العمود يفتح ما يعدّه: صفحة استهلاك المشروع، أو الفيديو نفسه */
has(v,/<a class="bar1" href="#project\/a\/usage">/);
/* لكل فيديو في صفحة مشروعه: لا يدخل فيها شيء من مشروع آخر */
v=b.page('project/a/usage');has(v,/<button type="button" class="bar1" data-op="film" data-id="a\/ready\/f3">/);assert.deepEqual(bars(v),[['فيلم ثالث',1,'١٬٠٠٠'],['فيلم أول',.42,'٤٢٠'],['فيلم ثان',0,'بلا قياس']]);has(plain(v),/التعليق الصوتي ١٬٤٢٠ من الرصيد على الأقل/);lacks(plain(v),/فيلم آخر|مشروع ثان صُرف/);
has(plain(b.page('project/d/usage')),/لا تسجيلات صوت مقيسة بعد/);has(plain(b.page('project/a')),/الاستهلاك ١٬٤٢٠ من الرصيد على الأقل في ٤ تسجيلات/);has(plain(b.page('project/c')),/الاستهلاك تسجيلان بلا قياس/);has(plain(b.page('backstage')),/الاستهلاك ١٬٤٧٠ من رصيد الصوت/);
/* وعلى بطاقة الفيديو نفسه */
b.op('film','a/ready/f1');has(plain(b.card()),/تسجيلات الصوت تسجيلان، ٤٢٠ من الرصيد/);has(plain(b.card()),/استهلاك كلود ١٬٢٠٠/);b.op('film','a/ready/f2');has(plain(b.card()),/تسجيل واحد، بلا قياس/);lacks(plain(b.card()),/٠ من الرصيد|استهلاك كلود/);
/* الانتقال بين تقريرين لا يترك رقماً من السابق */
const none=boot(report({account:{},waiting:[],projects:[base('z','مشروع جديد')]}),{now});has(plain(none.page('usage')),/لا تسجيلات صوت مقيسة بعد/);has(plain(none.html()),/لا قراءة مسجّلة في هذا التقرير/);lacks(plain(none.html()),/٪|سقف المصروف|٠/);
b.open(JSON.stringify(books())).then(()=>{lacks(plain(b.page('usage')),/٦٣٪/);has(plain(b.html()),/التعليق الصوتي ١٬٤٧٠/);
 console.log("OK: report totals, switch period, switch video, reset handling, missing readings; studio usage page: totals, order, partial and missing measurements, monthly cap, per project and per film.")}).catch(e=>{console.error(e);process.exitCode=1});
