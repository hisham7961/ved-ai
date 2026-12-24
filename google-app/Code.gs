// Owner-only viewer. No HTTP parameters, upload endpoint or server-side write calls.
function doGet() {
  function reply_(html) {
    return HtmlService.createHtmlOutput(html).setTitle('استوديو المحتوى')
      .addMetaTag('viewport','width=device-width, initial-scale=1');
  }
  function info_(message) {
    return reply_('<main dir="rtl" lang="ar" style="max-width:580px;margin:15vh auto;padding:28px;font:18px/1.9 Tahoma,Arial;color:#232342"><h1>استوديو المحتوى</h1><p>'+message+'</p></main>');
  }
  const folderId=PropertiesService.getScriptProperties().getProperty('STUDIO_FOLDER_ID');
  if (!folderId || !/^[-_A-Za-z0-9]{6,200}$/.test(folderId))
    return info_('اضبط خاصية STUDIO_FOLDER_ID على معرّف مجلد التقارير الخاص.');
  try {
    const folder=DriveApp.getFolderById(folderId);
    if (folder.getSharingAccess()!==DriveApp.Access.PRIVATE || folder.getEditors().length || folder.getViewers().length) {
      return info_('المجلد غير مخصّص للمالك وحده. اختَر مجلداً خاصاً غير مشترك.');
    }
    const files=folder.getFiles(), list=[], looks=[];
    while(files.hasNext()) {
      const f=files.next();
      if (/^studio-[0-9]{8}-[0-9a-f]{8}\.json$/.test(f.getName()) && !f.isTrashed())
        list.push({f:f,modified:f.getLastUpdated().getTime()});
      else if (/^template-[0-9a-f]{12}\.html$/.test(f.getName()) && !f.isTrashed())
        looks.push({f:f,modified:f.getLastUpdated().getTime()});
    }
    if (!list.length) return info_('لم يصل تقرير بعد. اطلب من مدير الاستوديو إنشاء تقرير V2 ورفع ملف JSON الأصلي إلى مجلد التقارير.');
    list.sort((a,b)=>b.modified-a.modified);
    // A broken newest export is shown as an error instead of silently showing older figures.
    const file=list[0].f;
    if(file.getSize()>12000000 || file.getSize()<2) return info_('ملف التقرير فارغ أو كبير. اطلب أرشفة السجل القديم وإعادة التصدير.');
    if(file.getSharingAccess()!==DriveApp.Access.PRIVATE || file.getEditors().length || file.getViewers().length)
      return info_('التقرير ليس خاصاً بالمالك وحده. راجع صلاحيات الملف.');
    const d=JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    if (d.schema!==2 || d.demo!==false || !Array.isArray(d.projects) || !Number.isFinite(Date.parse(d.at)) || d.projects.length>500)
      return info_('آخر ملف لا يتطابق مع تقرير V2 الفعلي. تحقّق من نوع الملف ومصدره.');
    // The newest design the studio put in this same private folder, when its name matches its own SHA-256. Otherwise the copy installed here.
    let template=HtmlService.createHtmlOutputFromFile('Dashboard').getContent();
    looks.sort((a,b)=>b.modified-a.modified);
    if(looks.length) {
      const f=looks[0].f, own=f.getSharingAccess()===DriveApp.Access.PRIVATE && !f.getEditors().length && !f.getViewers().length && f.getSize()<3000000;
      const text=own?f.getBlob().getDataAsString('UTF-8'):'';
      const sum=text&&Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('').slice(0,12);
      if(sum && f.getName()==='template-'+sum+'.html' && text.split('__STUDIO_V2__').length===2) template=text;
    }
    if(template.split('__STUDIO_V2__').length!==2) return info_('راجع قالب Dashboard الأصلي في مجلد google-app.');
    const raw=JSON.stringify(d).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
    return reply_(template.replace('__STUDIO_V2__',()=>raw));
  } catch(e) {
    return info_('تعذّرت قراءة أحدث تقرير. افحص معرّف المجلد والتفويض وصيغة الملف وقالب Dashboard.');
  }
}
