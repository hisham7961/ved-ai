/* نافذة كل مشهد على المسرح العريض. العمودي يُظهر المشهد من ‎-120 إلى 1200، والعريض بمقاس ١:١ يُظهره من ‎-30 إلى 1110.
   فما كان كاملاً هناك وتقصّه هنا حافة المسرح (مصباح، لافتة، ظهر بعير) يوسّع نافذة مشهده وحده حتى يكمل، وتصغر رسمته
   بقدر ذلك (٠٫٨٦ في أبعد حدّ، وهي ما زالت أكبر مما في العمودي). وما كان يجري أصلاً إلى خارج الشاشة يبقى يجري.
   node motion/view.mjs plan.json [لحظات لكل مشهد=5]   ← يكتب view في الخطة، ويطبع ما وسّعه */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {painter, raster} from './fast.mjs';
export const STAGE = [-30, 1110], SEEN = [-120, 1200];
const Q = 4, Y0 = 440, HIGH = 1080, X0 = SEEN[0] - 40, WIDE = SEEN[1] + 40 - X0, GW = WIDE / Q, GH = HIGH / Q, AIR = 14, LEASTAREA = 24, LEASTREACH = 8;
const num = (a, k) => +(new RegExp(`\\b${k}="(-?[\\d.]+)"`).exec(a)?.[1] ?? NaN);
/** الجدران والأرضيات ليست ممّا يُقصّ: تُحذف قبل القياس، وتبقى أشكال القصّ مكانها. */
export const props = (art) => { const kept = []; return art.replace(/<(clipPath|mask|defs)\b[\s\S]*?<\/\1>/g, (m) => `\u0001${kept.push(m) - 1}\u0002`)
  .replace(/<rect\b[^>]*?\/>/g, (m) => { const x = num(m, 'x'), z = x + num(m, 'width'); return x <= -40 && z >= 1080 || z >= 1138 && x < 880 && num(m, 'height') > 60 && x < 300 || x <= -58 && z > 760 ? '' : m; })
  .replace(/<path\b[^>]*?\/>/g, (m) => { const d = /\bd="([^"]*)"/.exec(m)?.[1] || '', n = [...d.matchAll(/(?:^M|[MLHV]| )(-?\d+(?:\.\d+)?)(?= |$|[A-Za-z])/g)].map((x) => +x[1]); return /^M-(?:[4-9]\d|\d{3,})/.test(d) && n.some((v) => v >= 1080 && v < 1700) ? '' : m; })
  .replace(/\u0001(\d+)\u0002/g, (_, k) => kept[+k]); };
/** أقصى ما يبلغه من جهة واحدة ما يقطعه الحدّ ثم ينتهي قبل آخر ما يُرى في العمودي. */
function past(on, edge, dir) { const at = Math.round((edge - X0) / Q), stop = Math.round(((dir > 0 ? SEEN[1] : SEEN[0]) - X0) / Q), seen = new Uint8Array(GW * GH); let far = edge;
  const full = (y) => { for (let x = 4; x < GW - 4; x += 3) if (!on(x, y)) return false; return true; }, skip = Array.from({length: GH}, (_, y) => full(y));
  for (let y = 0; y < GH; y++) { if (skip[y] || seen[y * GW + at] || !on(at, y)) continue; let area = 0, end = at, out = false; const st = [[at, y]]; seen[y * GW + at] = 1;
    while (st.length) { const [a, b] = st.pop(); area++; if ((a - end) * dir > 0) end = a; if ((a - stop) * dir >= 0) out = true;
      for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (v >= 0 && v < GH && u >= 0 && u < GW && (u - at) * dir >= 0 && !skip[v] && !seen[v * GW + u] && on(u, v)) { seen[v * GW + u] = 1; st.push([u, v]); } }
    const z = end * Q + X0 + (dir > 0 ? Q : 0); if (!out && area >= LEASTAREA && (z - edge) * dir >= LEASTREACH && (z - far) * dir > 0) far = z; }
  return far; }
/** لكل مشهد [من، إلى] أو null حين تكفيه النافذة المعتادة. */
export function views({mod, svg, font}, plan, per = 5) { const end = plan.frames / plan.fps;
  return plan.cues.map((c, i) => { const z = (plan.cues[i + 1]?.start ?? end - (plan.sign || 0)) - .05; let [l, r] = STAGE;
    for (let k = 0; k < per; k++) { const L = mod.layers(plan, c.start + (z - c.start) * (k + .8) / per), p = raster(svg(props(L.art)).replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}" viewBox="${X0} ${Y0} ${WIDE} ${HIGH}">`), font, GW).pixels, on = (x, y) => p[(y * GW + x) * 4 + 3] > 140;
      l = Math.min(l, past(on, STAGE[0], -1)); r = Math.max(r, past(on, STAGE[1], 1)); }
    return l === STAGE[0] && r === STAGE[1] ? null : [l < STAGE[0] ? Math.max(SEEN[0], l - AIR) : l, r > STAGE[1] ? Math.min(SEEN[1], r + AIR) : r].map(Math.round); }); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , file, per = 5] = process.argv; if (!file) throw new Error('Use: node motion/view.mjs plan.json [per]');
  const plan = JSON.parse(fs.readFileSync(file, 'utf8')); if (plan.shape !== 'wide') { console.log('خطة عمودية: لا نوافذ لها'); process.exit(0); }
  const work = temp('view-'), kit = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, 1), v = views(kit, plan, +per); fs.rmSync(work, {recursive: true, force: true});
  // الخطة تُقرأ من جديد قبل حفظها: الرسّام بدّل صورها في الذاكرة بأرقام
  fs.writeFileSync(file, JSON.stringify({...JSON.parse(fs.readFileSync(file, 'utf8')), view: v})); const w = v.map((x, i) => x && `  المشهد ${i} ${plan.beats[i].art}: من ${x[0]} إلى ${x[1]} (مقاس ${Math.min(1, 1140 / (x[1] - x[0])).toFixed(2)})`).filter(Boolean);
  console.log(w.length ? `نوافذ وُسّعت (${w.length} من ${v.length}):\n` + w.join('\n') : `كل المشاهد (${v.length}) تكفيها النافذة المعتادة`); }
