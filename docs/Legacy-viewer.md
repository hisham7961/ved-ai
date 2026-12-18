# أرشيف خيار العرض السابق

هذا الخيار متوقف بقرار المالك. لا تنفذ التعليمات التالية أثناء الترقية أو العمل العادي.

احتفظ بالوسائط في `Content Studio/PROJECT/VIDEO/` على Google Drive. لتحديث رابط العرض الخاص، ارفع JSON المؤرخ فقط إلى `Content Studio/studio-overview/dashboard/` بعد مراجعة المحتوى والتأكد أن المجلد والتقرير خاصّان بالمالك وحده. لا تحوّل الملف إلى مستند Google. اتبع `docs/Drive.md` واستبدل FILE.json بالاسم الذي طبعه الأمر، وFOLDER_ID بالمجلد النهائي. لا ترفع ملف العرض التجريبي ولا توجّه اسم مشروع حقيقي إلى مجلد اللوحة.
4. راجع التحقق من Drive، ثم احفظ الإيصال في الذاكرة الخاصة. لا تتعامل مع الفشل كنجاح. افحص أحدث نسخة في مجلد الاستوديو الخاص لتجنب رفع تقرير قديم بسبب فرعين متزامنين. عند غياب وسيلة نقل محلية استخدم الملخص المحلي واذكر أن رابط الويب لن يتحدّث حتى يصل الملف الجديد.

```text
.studio-local/projects/studio-overview/videos/dashboard/export/studio-YYYYMMDD-xxxxxxxx.json
```

```bash
python3 cloud.py prepare studio-overview dashboard FILE.json
# بعد رفع الملف نفسه وقراءة بيانات Drive الحقيقية من الموصل
python3 cloud.py confirm studio-overview dashboard FILE.json --folder FOLDER_ID --metadata .studio-local/drive-response.json
```

البديل عند إعداد النقل المباشر في دليل Drive فقط هو `python3 cloud.py send studio-overview dashboard FILE.json --folder FOLDER_ID --reviewed`. لا تستخدم المسارين للنسخة نفسها. لا يُظهر الموقع نسخةً محدثة لمجرد رفع فيديو. يلزم إعادة بناء التقرير ورفع JSON أيضاً.

## رابط ثابت على حساب Google اختياري

هذا الخيار يقرأ أحدث ملف مطابق حسب آخر تعديل عند كل فتح للرابط أو إعادة تحميل الصفحة. لا يتصل الرابط التجريبي أعلاه بحساب Google. تتطلب هذه الخطوات تفويض المالك مرة واحدة وحساباً يسمح بنشر تطبيق ويب خاص. ملف HTML في Drive وحده ليس مُشغّل التطبيق.

1. جهز مجلد تقارير خاصاً في My Drive لا يشاركه أحد. انسخ معرّفه من رابط المجلد بعد `/folders/`. يقرأ التطبيق المجلد المحدد ولا يقبل من الزائر تمرير معرّف آخر.
2. من [Google Apps Script](https://script.google.com/home) بحساب المالك أنشئ مشروعاً مستقلاً خاصاً. انقل محتوى `google-app/Code.gs` إلى Code.gs. أضف ملف HTML باسم `Dashboard` والصق `google-app/Dashboard.html` الأصلي كما هو، مع موضع البيانات `__STUDIO_V2__`. لا تستخدم HTML الناتج أو ملف المثال.
3. من إعدادات المشروع فعّل ظهور ملف البيان وطبّق `google-app/appsscript.json`. في Script Properties أضف `STUDIO_FOLDER_ID` بقيمة معرّف مجلد التقارير. لا تضف كلمات مرور أو مفاتيح.
4. من Deploy ثم New deployment اختر Web app. اجعل التنفيذ بحسابك والوصول **Only myself**. لا تستخدم Anyone أو مشاركة النطاق. عند غياب خيار المالك وحده اكتف بالاستيراد اليدوي. راجع إذن `drive.readonly`، فهو يتيح للبرنامج قراءة واسعة لملفات Drive المتاحة للحساب. الكود يطلب مجلد التقارير ويقرأ ملفاً واحداً منه. عند عدم الرغبة بهذا الإذن، استخدم العرض المحلي واستيراد JSON. لا تمنح صلاحية كتابة لتشغيل العارض.
5. افتح رابط `/exec` بحسابك وتحقق من آخر تحديث ومن أن جلسة غير مخوّلة لا ترى البيانات. أضفه إلى شاشة الهاتف. جرّب رفع نسختين متعاقبتين من التقرير الفعلي بلا بيانات حساسة وافحص آخر وقت. بيانات التقرير تتجدد عند الفتح بعد وصول إصدار جديد. تعديل القالب أو كود التطبيق يتطلب إصدار نشر جديداً من إدارة عمليات النشر، دون توسيع الجمهور.

يقبل العارض ملفاً أصلياً حتى 5,000,000 بايت و500 مشروع. اختير الحد لتخفيف استهلاك الذاكرة على الهاتف. إذا تجاوز التقرير الحجم دوّن فترة الاحتفاظ واحفظ الأقدم بأمان على Drive الخاص قبل إصدار تقرير أصغر. إذا كان أحدث ملف مطابق تالفاً تظهر رسالة ويفحص المدير السبب. لا تُنشئ ملفات عرض عامة ولا GitHub Pages لبيانات العملاء.

## المراجع الرسمية

[تطبيقات الويب](https://developers.google.com/apps-script/guides/web) · [صلاحيات تطبيق الويب](https://developers.google.com/apps-script/manifest/web-app-api-executable) · [DriveApp](https://developers.google.com/apps-script/reference/drive/drive-app) · [HtmlService](https://developers.google.com/apps-script/reference/html/html-service) · [وكلاء المشروع](https://code.claude.com/docs/en/sub-agents) · [Claude Code على الويب](https://code.claude.com/docs/en/claude-code-on-the-web) · [التشغيل المجدول](https://code.claude.com/docs/en/routines)
