/* لافكو: مشاهد صور المنتجات (بوستر وستوري). كل مشهد يعرض عبوة حقيقية بـ c.pic، ولا يرسم أرضاً ولا شعاراً. */
import type {Ctx} from './kit';
export const GOODSLAV: Record<string, (c: Ctx) => string> = {
  extraposter: (c) => c.pic('medee-serum-extra-c-15', 540, 1285, 640),
  airposter: (c) => c.pic('tkn-cream', 540, 1285, 640),
};
