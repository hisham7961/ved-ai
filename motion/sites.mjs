/* عنوان موقع مرسوم في المشهد أو الصورة وليس لصاحب الفيلم: قد يملكه غيرنا فنرسل إليه الناس.
   المسموح: موقع المشروع نفسه وما تفرّع عنه، والعناوين المحجوزة للأمثلة (example.com وexample.net وexample.org وكل ما آخره .example). */
const ENDS = 'com|net|org|info|biz|shop|store|online|site|website|app|dev|io|co|me|ai|tv|link|sa|ae|sy|iq|kw|qa|bh|om|jo|lb|eg|ps|ye|uk|us|eu|de|fr|tr';
const RX = new RegExp(`(?<![\\w@.-])(?:https?:\\/\\/)?((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:${ENDS}))(?![\\w-])`, 'gi');
/** أصل العنوان: qr.lynomia.com يعود إلى lynomia.com، وshop.com.sa إلى نفسه. */
export const root = (host) => { const p = host.toLowerCase().split('.'); return p.slice(p.length > 2 && /^(com|net|org|co)$/.test(p.at(-2)) ? -3 : -2).join('.'); };
/** عناوين غريبة في نصّ واحد. ours عناوين المشروع: رابطه، ومع فيلم المنظومة روابط خدماته. */
export const foreign = (s, ours = []) => { const mine = new Set(ours.filter(Boolean).map((u) => root(u.replace(/^https?:\/\//, '').split('/')[0])));
  return [...String(s).replace(/[\u200E\u200F\u202A-\u202E]/g, '').matchAll(RX)].map((m) => m[1].toLowerCase()).filter((h) => !mine.has(root(h)) && !/^example\.(com|net|org)$/.test(root(h))); };
/** روابط الخطة كلها: رابط الفيلم وروابط علامات فيلم المنظومة. */
export const ours = (plan) => [plan.url, ...Object.values(plan.marks || {}).map((m) => m.url)];
