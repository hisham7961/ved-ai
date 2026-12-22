/* سوريا كوزمتكس: مشاهد صور المنتجات (بوستر وستوري). كل مشهد يعرض عبوة حقيقية بـ c.pic، ولا يرسم أرضاً ولا شعاراً. */
import type {Ctx} from './kit';
export const GOODSSY: Record<string, (c: Ctx) => string> = {
  showerposter: (c) => c.pic('feme-hair-shampoo', 540, 1285, 640),
  foilposter: (c) => c.pic('deodorant', 540, 1285, 640),
};
