# Higgsfield · حالة الربط والدليل الفني

> فُحص في ٢٠٢٦-١٢-٢٠. الأداة `@higgsfield/cli` **1.2.2**
> (بناء `53301ead`، ٢٠٢٦-١٠-١٦)، مثبّتة عالمياً عبر npm في حاوية الجلسة.
> الثنائي الفعلي هو `vendor/hf`، برنامج Go؛ وملف `bin/higgsfield.js` غلاف له.

## الخلاصة التنفيذية

الأداة مثبّتة وتعمل، والمضيفان اللذان تحتاجهما صارا مسموحَين في بيئة
`ved-ai`. **الباقي الوحيد هو تسجيل دخول يتم في متصفّح**، ولا يمكن إتمامه
داخل حاوية بلا شاشة. لم يُنفَق أي رصيد ولم تُقرأ أي أرقام من الحساب.

## ما ثبت بالتشغيل

| السؤال | الجواب | كيف ثبت |
|---|---|---|
| أي مضيف تكلّمه الأداة؟ | `fnf-api-gw.higgsfield.ai/fnf` | `strings` على الثنائي |
| أين تسجيل الدخول؟ | `clerk.higgsfield.ai/oauth/authorize` و`/oauth/token` | نفسه + صفحة الدخول المولَّدة |
| هل `api.higgsfield.ai` مستعمل؟ | **لا** — المفتاح المحفوظ عليه لا يصل الأداة أبداً | لا ذكر له في الثنائي |
| لماذا «no response received»؟ | المضيفان كانا مرفوضَين `403` من شبكة الجلسة | `[agent-proxy] connect_rejected` |
| لماذا «No workspace selected»؟ | فحص محلي يسبق أي طلب شبكة، لا جواب من الخادم | يظهر حتى بلا شبكة |
| هل هناك مفتاح API بديل؟ | **لا** — لا علم ولا متغيّر بيئة لمفتاح | `--help` لكل الأوامر |
| هل هناك تدفّق جهاز (device code)؟ | **لا** — لا `device_code` ولا `verification_uri` | بحث في الثنائي |
| ما شكل الدخول؟ | OAuth 2.0 PKCE، ردّ على `http://localhost:PORT/callback` | صفحة `sign-in.html` المولَّدة |
| هل الدخول يدوم؟ | نعم — النطاق يشمل `offline_access`، فيُخزَّن `refresh_token` | `scope` في رابط التفويض |

### لماذا لا يُتمّ الدخول هنا

`higgsfield auth login` يفتح متصفّحاً ويستمع على `localhost` في **نفس
الجهاز**. لو فتح المالك الرابط على جهازه، لعاد الردّ إلى `localhost` عنده
لا عندنا. ولا تقبل الأداة لصق رابط العودة يدوياً. ورمز التفويض بيانُ
اعتماد، فلا يُطلب في المحادثة.

## متغيّرات البيئة التي تقرأها الأداة

`HIGGSFIELD_API_URL` · `HIGGSFIELD_APP_URL` · `HIGGSFIELD_CONFIG_PATH` ·
`HIGGSFIELD_CREDENTIALS_PATH` · `HIGGSFIELD_WORKSPACE_ID` ·
`HIGGSFIELD_OAUTH_CLIENT_ID` · `HIGGSFIELD_OAUTH_AUTHORIZATION_URL` ·
`HIGGSFIELD_OAUTH_TOKEN_URL` · `HIGGSFIELD_OAUTH_REDIRECT_URI` ·
`HIGGSFIELD_OAUTH_SCOPES` · `HIGGSFIELD_OAUTH_AUDIENCE` ·
`HIGGSFIELD_NO_UPDATE_CHECK` · `HIGGSFIELD_DISABLE_TELEMETRY`

## الخطوات فور توفّر متصفّح على جهاز المالك

```
npm i -g @higgsfield/cli
higgsfield auth login          # مرة واحدة، تدوم بـ refresh_token
higgsfield workspace list
higgsfield workspace set <workspace_id>
higgsfield account status      # البريد والخطة والرصيد
higgsfield generate cost seedance_2_5 --duration 5 --aspect_ratio 9:16
```

قراءة الرصيد وحدها لا تنفق شيئاً. و`generate cost` تقدير بلا إرسال.

## قيد المالك النافذ

**ممنوع استعمال Higgsfield في أي دورة تلقائية** حتى يرى المالك نتيجة أول
محاولة ويأذن (توجيه ٢٠٢٦-١٢-١٩). وقبل أي توليد يُعرض عليه: الرصيد،
والموديل، وأقصر مدة، وتكلفة المحاولة الواحدة — ثم يُنتظر إذنه.

## المهارات الرسمية

تسع مهارات من `higgsfield-ai/skills`، ترخيص MIT، في `.agents/skills/`
(التفاصيل والقيود في `.agents/SOURCE.md`). **مثبّتة لا معتمَدة**: لم
تُجرَّب على عمل حقيقي بعد، لأن الحساب لم يُربط.
