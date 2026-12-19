# منصّة الحركة · سجل الأدوات والتراخيص
آخر فحص: ٢٠٢٦-١٢-١٩ · كل ترخيص قُرئ من ملفه في المستودع الأصلي، لا من الذاكرة.

## القاعدة
أمر المالك: **الأدوات المجانية المسموح باستخدامها تجارياً فقط، والتحقق من تراخيص التبعيات.**
فترخيص الغلاف لا يكفي: أداة بترخيص MIT تغلّف محرّكاً مقيَّداً تبقى مقيَّدة بقيد المحرّك.

## ١. ما هو مستعمل اليوم

| الأداة | الترخيص | الحالة |
|---|---|---|
| **المحرّك المحلي** (React + Chromium عبر Playwright) | كودنا | **مستعمل** — كل الفيديوهات السبعة عشر صُيّرت به |
| **ffmpeg** | LGPL/GPL (ثنائي النظام) | مستعمل للتصدير والفحص |
| **ElevenLabs** | اشتراك المالك | **مزوّد الصوت المعتمد وحده**، لا يتغيّر |
| **Manim Community** `0.22.1` | **MIT** | **أُضيف ٢٠٢٦-١٢-١٩ ومُختبَر** — انظر `skills/manim-arabic/` |

## ٢. Remotion — مثبَّت ولم يُستعمل قط

`motion/package.json` يحمل `remotion@4.0.550`، وفي `tools/reel.py` بوابة:
`engine != 'remotion' or eligible` — أي أن المحرّك موجود ومعطَّل حتى تُؤكَّد أهلية الترخيص.
**وكل الفيديوهات صُيّرت على `engine: local`.**

نصّ ترخيص Remotion (قُرئ من `remotion-dev/remotion/LICENSE.md` في ٢٠٢٦-١٢-١٩):
> You are eligible to use Remotion for free if you are: an individual · **a for-profit
> organization with up to 3 employees** · a non-profit · evaluating whether Remotion is a good fit.

فالسؤال الحاسم واحد: **كم عدد موظفي LYNOMIA LLC؟**
ثلاثة فأقل ← مجاني تجارياً. أكثر ← يلزم ترخيص شركة مدفوع، وهو خارج التفويض.
**لا يُفعَّل محرّك Remotion ولا أي أداة مبنية عليه قبل جواب المالك.**

## ٣. المشاريع الثمانية التي طلب المالك دراستها

| المشروع | ترخيصه | يعتمد على | الحكم |
|---|---|---|---|
| ManimCommunity/manim | **MIT** | Python · Pango · Cairo · ffmpeg | ✅ **مُعتمَد ومُختبَر** |
| ahmdd4vd/MotionCraft | MIT | **Remotion** | ⏸ موقوف على سؤال الترخيص |
| givemotion/givemotion | MIT | **Remotion** + HeyGen | ⏸ موقوف · وHeyGen خدمة مدفوعة |
| Liamrjohnston/remotion-motion-graphics-skill | MIT | **Remotion** | ⏸ موقوف |
| remotion-dev/skills | **لا ملف ترخيص** على main/master | **Remotion** | ⏸ موقوف مرتين: لا ترخيص معلن، ومحرّكه مقيَّد |
| heygen-com/hyperframes | Apache-2.0 | **Remotion** + **HeyGen** | ⏸ موقوف · HeyGen خدمة مدفوعة للأفاتار |
| aykutucesai/motionforge | MIT | **Remotion** + three.js | ⏸ موقوف |
| digitalsamba/agent-video-toolkit | MIT | **Blender** (GPL، مجاني) + مفتاح Anthropic | ⏸ يحتاج تثبيت Blender ومفتاحاً؛ يُدرس بعد Manim |

**سبعة من ثمانية تقف خلف سؤال واحد.** والثامن — Manim — هو الوحيد الذي لا يقف خلف شيء،
ولذلك بدأتُ به فعلاً بدل انتظار الجواب.

## ٤. تبعيات Manim المثبَّتة
نظام: `libcairo2-dev` · `libpango1.0-dev` · `pkg-config` · `ffmpeg` (كلها حرة).
بيئة Python معزولة في `.venv-manim` حتى لا تُلامس أدوات الاستوديو القائمة.
**لا شيء من هذا يمسّ المحرّك المحلي ولا ElevenLabs ولا نظام التسليم.**
