/* الهيئة العريضة 16:9: مقاسها، ورفض ما لا هيئة له، والكلام المقروء في عموده، ولون العمود ضدّ أرضية مشهده، والغرفة التي
   تملأ المسرح، ونافذة المشهد، وذوبان المشهدين بلا حرف مقطوع، ومكانا شاشة الختام، وركن مدة الفيديو الفارغ، والغلاف. الفحص على البكسلات حيث يمكن.
   node tests/wide.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {spawnSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
import {painter, raster, sizeOf} from '../motion/fast.mjs'; import {reach, small, letters} from '../motion/reach.mjs'; import {views} from '../motion/view.mjs';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wide-')), root = fileURLToPath(new URL('../motion/src/family/', import.meta.url)), repo = fileURLToPath(new URL('..', import.meta.url));
const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', pal = {vivid: '#1F5FD6', light: '#E8F0FE', ink: '#0A2846', on: '#FFFFFF', pop: '#F58220', soft: '#9DBDF3', deep: '#123A85'};
const entry = path.join(work, 'entry.ts'), film = (o = {}) => { const {titles = ['مفاتيح على المقاس', 'رسالة بلا جواب'], says = ['أول سطر منطوق', 'كلام غيره تماماً'], arts = ['tbox', 'tball'], sign = 7, ...rest} = o, n = titles.length;
  return {shape: 'wide', skin: 'lynomia', fps: 60, frames: 60 * (4 * n + sign), sign, lang: 'ar', palette: pal, logo: dot, logoOn: dot, ratio: 1.2, brand: 'س', url: 'x.example.com', cta: 'جرّبها اليوم', app: 'التطبيق على المتجرين', cues: titles.map((_, i) => ({start: 4 * i, end: 4 * i + 4})), words: titles.map((_, i) => [{w: 'سطر', s: 4 * i + .2}]),
    phrases: says.map((t, i) => ({t, s: 4 * i, e: 4 * i + 3.98})), captions: titles, beats: arts.map((art, i) => ({art, tone: i % 2 ? 'light' : 'vivid'})), ...rest}; };
try {
  fs.writeFileSync(entry, `import * as I from ${JSON.stringify(root + 'index.ts')}; const r = (x: number, y: number, w: number, h: number, c = '#F58220') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>', floor = '<path d="M-60 1330 H1140" stroke="#0A2846" stroke-width="10"/>';
Object.assign(I.ART, {tbox: () => floor + r(300, 800, 480, 520), tball: () => floor + '<circle cx="540" cy="1060" r="250" fill="#17A64A"/>', tlamp: () => floor + r(200, 900, 300, 420) + r(1060, 900, 90, 420), trun: () => floor + r(200, 900, 300, 420) + r(900, 1000, 500, 60)});
export * from ${JSON.stringify(root + 'index.ts')}; export {wrap, room, TITLE, LINE, LEAST, BADGE} from ${JSON.stringify(root + 'wide.ts')}; export {ZONES, DURATION} from ${JSON.stringify(root + 'skins/lynomia_wide.ts')}; export {bleed} from ${JSON.stringify(root + 'skin.ts')};`);
  const plan = film(), kit = await painter(work, entry, plan, 1 / 3), {mod, svg, font} = kit, W = 1920, H = 1080, Z = 640, px = (s) => raster(svg(s), font, Z).pixels, at = (p, x, y) => (Math.round(y / 3) * Z + Math.round(x / 3)) * 4;
  /** عدد البكسلات المختلفة بين صورتين داخل مستطيل من وحدات الإطار */
  const gap = (a, b, [x, y, w, h] = [0, 0, W, H]) => { let n = 0; for (let v = y; v < y + h - 3; v += 3) for (let u = x; u < x + w - 3; u += 3) { const q = at(a, u, v); if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) > 24) n++; } return n; };
  const hue = (p, x, y) => [...p.slice(at(p, x, y), at(p, x, y) + 3)].join();
  /** الكلام والشعارات بلا الأشكال، ثم حدود حبرها: [يسار، أعلى، يمين، أسفل] */
  const signs = (s) => letters(s.replace(/<image\b/g, '<logo')).replace(/<logo\b/g, '<image'), ink = (s) => { const p = raster(svg(signs(s)), font, Z).pixels, o = [W, H, 0, 0]; for (let y = 0; y < 360; y++) for (let x = 0; x < Z; x++) if (p[(y * Z + x) * 4 + 3] > 120) { o[0] = Math.min(o[0], x * 3); o[1] = Math.min(o[1], y * 3); o[2] = Math.max(o[2], x * 3 + 3); o[3] = Math.max(o[3], y * 3 + 3); } return o; };

  // ١. المقاس، والعمودي على حاله
  assert.deepEqual(sizeOf({shape: 'wide'}), {w: 1920, h: 1080, out: 2560, tall: 1440}); assert.deepEqual(sizeOf({}), {w: 1080, h: 1920, out: 1440, tall: 2560}); assert.deepEqual(mod.sizeOf({shape: 'wide'}), [1920, 1080]);
  const tall = {...plan, shape: undefined}; assert.equal(mod.frame(tall, 1), mod.frame({...tall, view: [[-120, 1200], null]}, 1), 'نافذة العريض لا تمسّ العمودي'); assert.notEqual(mod.frame(tall, 1), mod.frame(plan, 1));

  // ٢. لا هيئة عريضة مرتجلة: رسالة تسمّي الهيئة وما هو موجود
  assert.throws(() => mod.frame({...plan, skin: 'rubik'}, 1), /لا هيئة عريضة للهيئة «rubik» بعد.*lynomia/); assert.throws(() => mod.frame({...plan, skin: undefined}, 1), /لا هيئة عريضة لفيلم بلا هيئة/); assert.throws(() => mod.frame({...plan, skin: 'nobody'}, 1), /هيئة غير معروفة: nobody/);
  assert.ok(Object.values(mod.SKINS).every((s) => s.compose), 'العريض إضافة لا بديل');

  // ٣. الكلام: لا كلمة تضيع، ولا سطر أعرض من عموده، ولا سطر ينتهي بحرف جرّ حين يوجد كسر أحسن
  for (const [text, z0, z1] of [['وين نامت رسالة عميلك أمس؟', 128, mod.TITLE], ['الموظف اختار، وتأكّد، وأرسله بنفسه', 66, mod.LINE], ['المنشورات تهبط بسلام', 128, mod.TITLE]]) { const w = mod.wrap(text, 664, z0, z1); assert.equal(w.rows.join(' '), text); assert.ok(w.z >= z1 && w.z <= z0, `${text}: ${w.z}`); }
  for (const text of ['حتى البعير عرف العنوان', 'الرد ما يضيع بين اثنين', 'رسالة وصلت على باب المحل']) { const {rows} = mod.wrap(text, 664, 128, mod.TITLE); assert.ok(rows.length > 1 && rows.slice(0, -1).every((r) => !/(^| )(في|على|من|بين|ما|حتى)$/.test(r)), 'سطر ينتهي بحرف جرّ: ' + rows.join(' / ')); } assert.deepEqual(mod.wrap('انتهى المشوار، يلا نبدأ', 664, 128, mod.TITLE).rows[0], 'انتهى المشوار،', 'الوقفة أولى بالكسر');
  const brand = 'رسائلك كلها عند لنوميا شات بمكان', cut = (t) => mod.wrap(t, 664, 128, mod.TITLE).rows.some((r) => /لنوميا$/.test(r)); assert.ok(cut(brand), 'النصّ نفسه ينكسر داخل الاسم إن لم يُلصق'); assert.ok(!cut(brand.replace('لنوميا شات', 'لنوميا\u00a0شات')), 'اسم العلامة الملصوق لا ينكسر على سطرين');

  // جملة لا تبدأ في وسط سطر، ولا أكثر من ثلاثة أسطر في الفيديو
  assert.deepEqual(mod.wrap('Something broke? You get an alert', 664, 128, mod.TITLE).rows, ['Something', 'broke?', 'You get an alert']); for (const t of ['Write down five questions you hear from customers every day', 'رسايل القنوات اللي ربطها المحل تتجمّع في صندوق واحد']) assert.ok(mod.wrap(t, 664, 66, mod.LINE).rows.length <= 3);

  // ٤. الغرفة تملأ المسرح: جدار يصعد، وأرض سميكة تنزل، وخطّ الأرض يبقى خطاً، وقصّ الشاشة كلها يصعد، وقصّ شيء مرسوم يبقى
  const wall = '<rect x="-60" y="590" width="1200" height="800" fill="#ddeeff"/>', thin = '<rect x="-60" y="1390" width="1200" height="10" fill="#112233"/>', num = (s, k) => +new RegExp(` ${k}="(-?[\\d.]+)"`).exec(s)[1];
  assert.equal(num(mod.room(wall), 'y'), 190); assert.equal(mod.room(thin), thin); assert.ok(num(mod.room('<rect x="-60" y="1300" width="1200" height="100" fill="#112233"/>'), 'height') > 400);
  assert.equal(num(mod.room('<rect x="-60" y="600" width="1200" height="800"/>'), 'y'), 200); const pane = '<rect x="200" y="600" width="600" height="700"/>'; assert.equal(mod.room(pane), pane);
  const sky = mod.room('<rect x="-10" y="1216" width="1100" height="74" rx="0" fill="#8E94E8"/>'), shelf = '<rect x="0" y="900" width="1080" height="40" rx="12" fill="#8E94E8"/>'; assert.ok(num(sky, 'x') <= -58 && num(sky, 'x') + num(sky, 'width') >= 1138, 'ما رُسم من حافة العمودي إلى حافته يكمل'); assert.equal(mod.room(shelf), shelf, 'وما له طرفان مدوّران يبقى');
  const road = mod.room('<path d="M544 994 H568 L1010 1410 H130Z" fill="#AFBCD2"/>'), rug = '<path d="M70 1300 H1010 L1064 1392 H16Z" fill="#AFBCD2"/>', [rx, ry] = /L([\d.]+) ([\d.]+)/.exec(road).slice(1).map(Number); assert.ok(ry >= 1800 && Math.abs((rx - 568) / (ry - 994) - (1010 - 568) / (1410 - 994)) < .001, 'الطريق ينزل على ميله: ' + road); assert.equal(mod.room(rug), rug, 'السجّادة ليست طريقاً');
  assert.equal(mod.bleed(wall), mod.bleed(wall, 260)); assert.equal(num(mod.bleed(wall, 560), 'x'), -620);

  // ٥. الكلام في عموده: على اليمين في العربي وعلى اليسار في الإنجليزي، وركن أسفل اليمين فارغ في أول إطار
  const ar = ink(mod.frame(plan, 1)), en = {...film({titles: ['Slept on the doorstep', 'The rest is socks'], says: ['Where did your message sleep', 'and one question']}), lang: 'en'}, le = ink(mod.frame(en, 1));
  assert.ok(ar[0] >= 1140 + 40 && ar[2] <= W - 60, 'عمود الكلام العربي: ' + ar); assert.ok(le[2] <= 780 - 40 && le[0] >= 60, 'عمود الكلام الإنجليزي: ' + le); assert.ok(ar[3] <= 1040 && le[3] <= 1040);
  /** حبر الكلام والشعار داخل ركن المدة */
  const badge = (s) => { const p = raster(svg(signs(s)), font, Z).pixels; let n = 0; for (let v = mod.BADGE[1]; v < H; v += 3) for (let u = mod.BADGE[0]; u < W; u += 3) if (p[at(p, u, v) + 3] > 60) n++; return n; };
  assert.ok(badge(mod.frame(film({cta: ''}), 1) + `<text x="1900" y="1060" font-family="IBM Plex Sans Arabic" font-size="80" text-anchor="end">10:24</text>`) > 20, 'القياس نفسه يرى ما في الركن'); assert.equal(badge(mod.frame(plan, 1)), 0, 'ركن المدة في أول إطار'); assert.equal(badge(mod.frame(en, 1)), 0);
  const b = px(mod.frame(plan, 1)), q = at(b, W - 12, H - 12); assert.equal(gap(b, b.map((_, k) => b[q + k % 4]), [...mod.BADGE, W - mod.BADGE[0], H - mod.BADGE[1]]), 0, 'وفي العربي الركن أرضية وحدها، بلا زخرفة');

  // لون العمود ضدّ أرضية مشهده: أبيض بجانب لون العلامة، ولون العلامة بجانب الفاتح وفوقه شريط الشعار الأبيض. والشريط غير الأبيض لون واحد
  const paint = (p, t, x, y) => hue(px(mod.frame(p, t)), x, y), navy = {...plan, band: {bg: '#0A2846', fg: '#FFFFFF', line: '#F58220'}}; assert.equal(paint(plan, 1, 1160, 700), '255,255,255'); assert.equal(paint(plan, 6, 1160, 700), '31,95,214', 'عمود المشهد الفاتح بلون العلامة'); assert.equal(paint(plan, 6, 1890, 20), '255,255,255', 'والشعار على شريطه الأبيض'); for (const t of [1, 6]) assert.equal(paint(navy, t, 1160, 700), '10,40,70');
  // السطر المنطوق يبدأ من ارتفاع واحد مهما طال العنوان أو طال هو
  const line = (title, say) => { const o = mod.frame(film({titles: [title, 'عنوان'], says: [say, 'سطر']}), 1), w = o.slice(o.indexOf('<!--w-->'), o.indexOf('<!--/w-->')); return /<text\b[^>]*? y="([\d.]+)"/.exec(w.slice(w.lastIndexOf('<g opacity="')))[1]; };
  assert.equal(new Set(['قصير', 'عنوان من سطرين كاملين', 'One, two three four five, and six seven eight'].flatMap((t) => ['سطر', 'سطر منطوق أطول ينكسر على سطرين أو ثلاثة هنا'].map((v) => line(t, v)))).size, 1, 'مكان السطر المنطوق ثابت');

  // ٦. المقاسات الدنيا وفراغ الرسمة: السليم يمرّ، والعنوان الطويل يُسمّى، ورسمة على الكلام أو قريبة منه تُرفض
  assert.deepEqual([...reach(kit, plan, 2)], []); assert.deepEqual(small(kit, plan), []);
  const long = small(kit, film({titles: ['كلمة طويلةجداًجداًجداًجداًجداًجداًجداً', 'عنوان'], says: ['سطر', 'سطر']})); assert.ok(long.length && long[0].least === mod.TITLE && long[0].z < mod.TITLE, 'عنوان لا يسعه العمود يُرفض');
  const own = mod.SKINS.lynomia.wide, over = (x) => { mod.SKINS.lynomia.wide = (s) => own(s) + (s.art.includes('480') ? `<rect x="${x}" y="300" width="60" height="400" fill="#F58220"/>` : ''); try { return reach(kit, plan, 1, ['0']); } finally { mod.SKINS.lynomia.wide = own; } };
  assert.ok(over(1600)[0]?.title > 14, 'رسمة فوق العنوان تُرفض'); const near = over(ar[0] - 60 - 24)[0]; assert.ok(near?.gap > 0 && near.gap < 40, 'رسمة أقرب من ٤٠ وحدة تُرفض: ' + JSON.stringify(near));

  // ٧. نافذة المشهد: ما يكتمل خارج النافذة المعتادة يوسّعها من جهته وحدها، والأرض وما يجري إلى الخارج لا يوسّعانها
  const seen = views(kit, film({titles: ['أ', 'ب', 'ج'], says: ['أ', 'ب', 'ج'], arts: ['tbox', 'tlamp', 'trun']}), 2); assert.equal(seen[0], null); assert.equal(seen[2], null, 'ما يجري إلى الخارج يبقى يجري'); assert.ok(seen[1][0] === -30 && seen[1][1] >= 1150 && seen[1][1] <= 1200, 'مصباح عند الحافة: ' + seen[1]);

  // ٨. الذوبان: المشهدان معاً في منتصفه، ونصّ السابق خرج قبل دخول التالي، وبعده لا يبقى من السابق بكسل
  const twin = film({arts: ['tball', 'tball']}), other = film({titles: ['عنوان مختلف', 'رسالة بلا جواب'], says: ['سطر مختلف', 'كلام غيره تماماً']}), F = (p, t) => px(mod.frame(p, t));
  assert.ok(gap(F(plan, 4.25), F(twin, 4.25)) > 200 && gap(F(plan, 4.25), F(plan, 5)) > 200, 'المشهدان معاً في منتصف الانتقال'); assert.ok(gap(F(plan, 3.5), F(other, 3.5)) > 200); assert.equal(gap(F(plan, 4.17), F(other, 4.17)), 0, 'نصّ السابق خرج بعد سدس ثانية'); assert.equal(gap(F(plan, 4.52), F(twin, 4.52)), 0, 'لا يبقى من السابق شيء');
  const melt = mod.SKINS.lynomia.wipe; mod.SKINS.lynomia.wipe = undefined; const bare = F(plan, 4.495); mod.SKINS.lynomia.wipe = melt; assert.ok(gap(F(plan, 4.495), bare) < 60, 'المربّعات تغطّي الإطار العريض كله قبل أن ينتهي الانتقال، بلا قفزة'); assert.ok(gap(F(plan, 4.2), bare) > 2000);

  // المربّعات تعبر تحت الكلام: لا سطر من العنوانين داخل قصّ الانتقال، والسابق حاضر أوله والتالي حاضر آخره
  const cutBy = (o) => { const st = [], rows = []; for (const m of o.matchAll(/<g\b([^>]*)>|<\/g>|<text\b[^>]*>([^<]*)/g)) if (m[0] === '</g>') st.pop(); else if (m[2] === undefined) st.push(/clip-path/.test(m[1])); else rows.push([m[2], st.some(Boolean)]); return rows; }, said = (t, title) => cutBy(mod.frame(plan, t)).filter(([w]) => w.trim() && title.includes(w));
  for (const [t, title] of [[4.05, plan.captions[0]], [4.1, plan.captions[0]], [4.2, plan.captions[1]], [4.4, plan.captions[1]]]) { const w = said(t, title); assert.ok(w.length, `العنوان حاضر عند ${t}`); assert.ok(w.every(([, cut]) => !cut), `حرف مقطوع في الانتقال عند ${t}`); }

  // ٩. الختام: مكانان بلا حرف ولا شعار، بالمقاس الذي تطلبه يوتيوب للصورة، والبطاقة ساكنة خمس ثوانٍ على الأقل
  const end = plan.frames / 60, last = px(signs(mod.frame(plan, end - .1))), box = ink(mod.frame(plan, end - .1)); for (const back of [5.2, 4.1, 2.9, 1.3]) assert.equal(gap(px(signs(mod.frame(plan, end - back))), last), 0, `الكلام والشعار ساكنان آخر خمس ثوانٍ: قبل النهاية بـ${back}`); assert.ok(box[0] >= 1140 && box[2] <= W - 60, 'الختام في عمود الكلام: ' + box);
  for (const p of [plan, {...en, cta: 'Try it today'}]) { const card = signs(mod.frame(p, end - 1)), l = raster(svg(card), font, Z).pixels; for (const [x, y, w, h] of Object.values(mod.ZONES)) { const X = p === plan ? x : W - x - w; let n = 0; for (let v = y; v < y + h; v += 3) for (let u = X; u < X + w; u += 3) if (l[at(l, u, v) + 3] > 60) n++; assert.equal(n, 0, 'كلام داخل مكان عنصر الختام'); assert.ok(w >= 300 && h >= 300 && y + h <= H - 60); } }
  const [vx, vy, vw, vh] = mod.ZONES.video, [cx, cy, cw, ch] = mod.ZONES.channel; assert.ok(vx + vw <= cx || cx + cw <= vx || vy + vh + 40 <= cy, 'المكانان لا يتداخلان'); assert.ok(gap(F(plan, end - .1), F(plan, end - .1).map(() => 0), [vx, vy, vw, vh]) > 9000, 'مكان الصورة ليس فارغاً إن لم يُستعمل');

  // آخر مشهد فاتح: عموده الملوّن يذوب في الختام، ولا يقف الشعار على لونه وهو يكبر
  for (let t = end - 7; t < end - 5.6; t += .06) { const o = mod.frame(plan, t), l = px(o.replace(/<image\b[^>]*>/g, '')), [ix, iy, iw, ih] = ['x', 'y', 'width', 'height'].map((k) => num(/<image\b[^>]*>/.exec(o)[0], k)); let n = 0; for (let v = iy; v < iy + ih; v += 3) for (let u = ix; u < ix + iw; u += 3) if (hue(l, u, v) === '31,95,214') n++; assert.ok(n < 12, `الشعار فوق لون العمود قبل النهاية بـ${(end - t).toFixed(2)}: ${n}`); }

  // ١٠. الغلاف: كلمات قليلة تُقرأ بعرض ١٦٠، وركن المدة فارغ ولو صغر، والشعار على ذيل بعرض الغلاف لا في صندوق، والعنوان الطويل يُرفض برمز خروج
  const file = path.join(work, 'plan.json'), png = path.join(work, 'c.png'), run = (title) => spawnSync(process.execPath, [path.join(repo, 'motion/thumb.mjs'), file, png, '0', '1', title], {env: {...process.env, STUDIO_ENTRY: entry, STUDIO_PROJECT: ''}, encoding: 'utf8'}); fs.writeFileSync(file, JSON.stringify(film()));
  const good = run('وين نامت رسالتك؟'); assert.equal(good.status, 0, good.stdout + good.stderr); assert.ok(fs.statSync(png).size > 5000); const bad = run('وين نامت رسالة عميلك المستعجلة ليلة أمس يا صاحب المتجر'); assert.equal(bad.status, 1); assert.match(bad.stdout, /العنوان طويل/);
  // المقاس في الغلاف أولى من قلّة الأسطر: عنوان من أربع كلمات يأخذ ثلاثة أسطر ليُقرأ، ولا يُرفض وفي الغلاف مكان
  const letter = (t) => Math.min(...[...mod.thumb(plan, 0, 1, t).matchAll(/<text\b[^>]*?font-size="([\d.]+)"[^>]*>([^<]*)</g)].filter((m) => m[2].trim() && t.includes(m[2].trim())).map((m) => +m[1])); for (const t of ['Where did it sleep?', 'The visitor got lost', 'خمسة أبواب لمتجر واحد']) assert.ok(letter(t) >= 168, `عنوان غلاف قصير لا يُقرأ: ${t} ${letter(t)}`);
  const covered = (s) => { const p = raster(svg(signs(s)), font, Z).pixels; let n = 0; for (let v = mod.DURATION[1]; v < H; v += 3) for (let u = mod.DURATION[0]; u < W; u += 3) if (p[at(p, u, v) + 3] > 60) n++; return n; };
  for (const [p, title] of [[plan, 'وين نامت رسالة عميلك؟'], [plan, 'مفتاح لكل باب'], [en, 'Where did it sleep?']]) { const s = mod.thumb(p, 0, 1, title), l = px(s); assert.equal(covered(s), 0, 'كلام تحت مدة الفيديو في الغلاف الصغير: ' + title); for (const x of [30, 700, 960, 1400, 1890]) assert.equal(hue(l, x, 1060), '255,255,255', 'الذيل بعرض الغلاف كله'); assert.equal(hue(l, p === en ? 30 : 1890, 30), '31,95,214', 'وجهة العنوان بلون العلامة'); }
  assert.equal(gap(px(mod.thumb(plan, 0, 1, 'مفتاح لكل باب')), px(mod.thumb({...plan, band: {bg: '#00C853', fg: '#0A2846', line: '#F58220'}}, 0, 1, 'مفتاح لكل باب')), [0, 0, 1020, 900]), 0, 'لا مربّعة من الذيل فوق الرسمة');
  console.log('العريض: مقاسه وكلامه وغرفته ونوافذه وذوبانه وختامه وغلافه سليمة، وما لا هيئة له يُرفض');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
