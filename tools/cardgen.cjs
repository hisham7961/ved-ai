/* Deterministic frame capture for Arabic title cards.
   Chromium does the Arabic shaping and bidi that FFmpeg drawtext cannot.
   Usage: node tools/cardgen.cjs <page.html> <frameDir> <fps> <durationSeconds> */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const [page_, dir, fpsArg, durArg] = process.argv.slice(2);
  if (!page_ || !dir) { console.error('usage: cardgen.cjs page.html frameDir fps duration'); process.exit(2); }
  const fps = Number(fpsArg), duration = Number(durArg);
  if (!Number.isFinite(fps) || fps <= 0 || fps > 120) { console.error('bad fps'); process.exit(2); }
  if (!Number.isFinite(duration) || duration <= 0 || duration > 600) { console.error('bad duration'); process.exit(2); }
  const total = Math.round(fps * duration);

  const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const ctx = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('file://' + path.resolve(page_), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (errors.length) { console.error('page errors: ' + errors.join(' | ')); await browser.close(); process.exit(1); }

  // Confirm the Arabic font actually loaded; otherwise the text would silently fall back.
  const fontOk = await page.evaluate(() => document.fonts.check("700 104px StudioArabic"));
  if (!fontOk) { console.error('Arabic font did not load'); await browser.close(); process.exit(1); }

  for (let i = 0; i < total; i++) {
    await page.evaluate(t => window.renderAt(t), i / fps);
    await page.screenshot({
      path: path.join(dir, 'f' + String(i).padStart(5, '0') + '.png'),
      animations: 'disabled',
    });
  }
  await browser.close();
  console.log(JSON.stringify({ frames: total, fps, duration, width: 1080, height: 1920 }));
})().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
