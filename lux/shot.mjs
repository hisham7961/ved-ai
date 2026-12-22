/* node shot.mjs page.html out.png [w h] : يصوّر الصفحة بمقاس 1080×1350 على ضعفي الدقّة (2160×2700) */
import {createRequire} from 'node:module'; import path from 'node:path';
const {chromium} = createRequire(new URL('../', import.meta.url))('playwright');
const [, , html, out, w = 1080, h = 1350] = process.argv, b = await chromium.launch(), p = await b.newPage({viewport: {width: +w, height: +h}, deviceScaleFactor: 2});
const bad = []; p.on('requestfailed', (r) => bad.push(r.url())); await p.goto('file://' + path.resolve(html)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
const over = await p.evaluate(() => [...document.querySelectorAll('[data-t]')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 40), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), getComputedStyle(e).fontFamily.split(',')[0], [...document.fonts].filter((f) => f.status === 'loaded').length]; }));
await p.screenshot({path: out}); await b.close(); for (const o of over) console.log(o.join(' · ')); if (bad.length) console.log('لم يُحمَّل:', bad.join(' '));
