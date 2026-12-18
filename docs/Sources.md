# مراجع التنفيذ والبحث

مراجعة بتاريخ ١٨ ديسمبر ٢٠٢٦ بتوقيت الكويت. هذه الروابط مراجع تشغيل. تغيّر الإصدارات والتراخيص والتكاليف والصلاحيات يستدعي إعادة التحقق قبل الاستعمال. قاعدة ١٧–٢٨ ثانية، عينة المنشورات، تقييم الأفكار والمواعيد التجريبية خيارات تحريرية قابلة للتعديل.

## كيف استُخدم الدليلان؟

من دليل Ouonex المرفق في الطلب اعتمدنا مسار Remotion وصوت الراوي واللقطات العمودية والأسماء القديمة كإعداد اختياري. ومن [دليل أدوار فريق السوشيال الستة](https://docs.google.com/document/u/0/d/1y7ILC94wtQEJr_ZY2K-hoQzA0cdbA-yfWixzSBmuiog/mobilebasic) استُخدم تسلسل البحث والمقارنة والإنتاج والمراجعة وضبط قرار النشر. أضفنا اختبار المنتج وسجل الإثبات والذاكرة متعددة المشاريع وقياس التكاليف والتعلم بعد النشر. الأدوار مهام ضمن الحوار الواحد، ولا يتطلب ذلك تشغيل ست جلسات منفصلة.

## Claude Code

| الغرض | المرجع وقرار الاستخدام |
|---|---|
| ذاكرة المشروع | [Project memory](https://code.claude.com/docs/en/memory) و[كيفية عمل Claude Code](https://code.claude.com/docs/en/how-claude-code-works). تعليمات الجذر مع ملفات قرار واستئناف مستقلة |
| الأمر المحلي | [Skills](https://code.claude.com/docs/en/skills). المجلد `.claude/skills/studio` يتيح استدعاء `/studio` من المشروع |
| فتح الجلسة واستئنافها | [CLI reference](https://code.claude.com/docs/en/cli-reference). إعداد مؤقت عبر `--settings` واختيار الجلسة عبر `--resume` |
| ما يظهر في الشريط | [Status line](https://code.claude.com/docs/en/statusline). تمييز نافذة السياق عن نافذتي الخمس ساعات والأسبوع |
| تفسير الدولار والتوكنات | [Manage costs](https://code.claude.com/docs/en/costs) و[Monitoring](https://code.claude.com/docs/en/monitoring-usage). تقدير محلي وعدادات تراكمية يُقاس فرقها |
| مراجعة خارجية اختيارية | [ccusage على GitHub](https://github.com/ccusage/ccusage). يفيد لمراجعة السجل المحلي إن قبل المالك ذلك. لا تحتاج إليه الحزمة ولا تقرأ ملفات المحادثة |

## الأدوات المفتوحة والتصوير

| الغرض | المراجع والحدود |
|---|---|
| الويب | [Microsoft Playwright](https://github.com/microsoft/playwright) و[أمان المصادقة](https://playwright.dev/docs/auth) و[حفظ فيديو السياق](https://playwright.dev/docs/videos). [Playwright MCP](https://github.com/microsoft/playwright-mcp) اختياري لاستكشاف العناصر المرئية |
| الوصول إلى التطبيق | [رابط Google Play الرسمي](https://developer.android.com/distribute/marketing-tools/linking-to-google-play) و[إعداد الجهاز الافتراضي](https://developer.android.com/studio/run/managing-avds). الوصول يتوقف على صلاحية الحساب والصورة والبلد |
| تسجيل حقيقي | [أدوات ADB](https://developer.android.com/tools/adb) و[حدود التصوير المحمي](https://developer.android.com/security/fraud-prevention/activities) و[scrcpy](https://github.com/Genymobile/scrcpy) و[التسجيل به](https://github.com/Genymobile/scrcpy/blob/master/doc/recording.md) |
| تكرار الشرح | [Maestro](https://github.com/mobile-dev-inc/Maestro) و[بدء التسجيل](https://docs.maestro.dev/reference/commands-available/startrecording) و[إنهاؤه](https://docs.maestro.dev/reference/commands-available/stoprecording) |

## الصوت والإنتاج

- [ElevenLabs MCP](https://elevenlabs.io/docs/eleven-api/resources/mcp-server) و[إعداد Claude Code](https://elevenlabs.io/docs/eleven-agents/operate/architect/external-assistants) و[المستودع الرسمي للملحق](https://github.com/elevenlabs/plugin). افحص أدوات الحساب قبل توليد أصول مدفوعة.
- [الصوت مع التوقيت](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) و[خطط الخدمة](https://elevenlabs.io/pricing) و[الشروط](https://elevenlabs.io/terms-of-use). قد تختلف الأهلية حسب الخطة والبلد ونوع الميزة.
- [مصدر edge-tts](https://github.com/rany2/edge-tts/blob/master/src/edge_tts/communicate.py) و[أسماء الأصوات في قائمة Microsoft](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support). القائمة مرجع أسماء، وتوفّر الصوت في خدمة أخرى يحتاج اختباراً.
- [مهارات Remotion](https://www.remotion.dev/docs/agents/skills) و[ملحق Claude Code](https://www.remotion.dev/docs/agents/claude-code-plugin) و[التحقق من الإصدارات](https://www.remotion.dev/docs/cli/versions) و[الرّيندر](https://www.remotion.dev/docs/cli/render) و[شروط وترخيص الاستخدام](https://www.remotion.dev/docs/license/pricing). راجع نوع الاستخدام التجاري والأتمتة.
- [HeyGen مع Claude](https://www.heygen.com/integrations/claude) لتقديم اختياري بصورة وصوت مأذونين.

## البحث والتسليم

- [شرح Google Trends](https://support.google.com/trends/answer/4365533?hl=ar) و[استخدام مؤشرات TikTok](https://ads.tiktok.com/resources/help/article/how-to-use-trends) و[مكتبة إعلانات Meta](https://www.facebook.com/ads/library/). اجمع ما تسمح به المصادر وتجنّب استنتاج المبيعات من المشاهدة.
- [Apify MCP](https://docs.apify.com/mcp) للجمع الاختياري بموافقة وحدود. راجع [مثال المنيو بمصدرين](../examples/Menu-Case.md).
- [Instagram Content Publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing) و[متطلبات ملف الريل](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media) و[Facebook Reels Publishing](https://developers.facebook.com/documentation/video-api/guides/reels-publishing). اختبر كل قناة منفردة.
- [Buffer MCP](https://developers.buffer.com/guides/integrations/mcp.html) و[ربط Claude](https://developers.buffer.com/guides/integrations/claude.html) مسار اختياري واحد للجدولة حين تطلبه.

الحزمة تحتوي تعليمات وأدوات مساعدة مكتوبة لهذا الاستوديو. لا تتضمن نسخة من كود تلك المستودعات أو ملفاتها التنفيذية، ولا مفاتيح أو صور منتجات أو بيانات حسابات. تحقّق من المصدر والإصدار والرخصة قبل تثبيت أي طرف ثالث.
