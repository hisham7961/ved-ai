/* مجلد مؤقت يُمحى مع انتهاء العملية، نجحت أو تعثّرت. كان كل تصيير يترك حزمته في ‎/tmp‎: ٣١ مجلداً من أداة واحدة بـ ١٫٥ غ.ب (٢٠٢٦-١٢-٢٤) */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export const temp = (name) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), name));
  process.on('exit', () => { try { fs.rmSync(dir, {recursive: true, force: true}); } catch { /* لا يوقف نتيجةً خرجت */ } });
  for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  return dir;
};
