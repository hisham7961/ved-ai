/* حارس العناوين: node tests/sites.mjs */
import assert from 'node:assert/strict'; import {foreign, ours, root} from '../motion/sites.mjs';
assert.equal(root('qr.lynomia.com'), 'lynomia.com'); assert.equal(root('a.shop.com.sa'), 'shop.com.sa');
assert.deepEqual(foreign('shop.com/new-menu', ['qr.lynomia.com']), ['shop.com']);
assert.deepEqual(foreign('yourshop.com', ['lynomia.com']), ['yourshop.com']);
assert.deepEqual(foreign('chat.lynomia.com و https://qr.lynomia.com/x', ['lynomia.com']), []);
assert.deepEqual(foreign('متجرك على www.example.com أو shop.example.net', ['lynomia.com']), []);
assert.deepEqual(foreign('\u200Elavkoo.com\u200E', ['lavkoo.com']), []);
// ما يشبه العنوان وليس عنواناً: بريد، ورقم، ونقطة آخر جملة، واسم ملف
for (const s of ['info@shop.com', '3.5', 'Done. Come in.', 'photo.png', 'v2.0', 'الساعة ٩.٣٠', 'No.', 'Mr.Me']) assert.deepEqual(foreign(s, []), s === 'Mr.Me' ? ['mr.me'] : [], s);
assert.deepEqual(ours({url: 'a.com', marks: {x: {url: 'b.com'}}}), ['a.com', 'b.com']);
console.log('عناوين المواقع سليم');
