/* هيئة لكل علامة. مفتاحها هو قيمة skin في family.json الخاص بالمشروع. */
import type {Skin} from '../skin';
import lynomia from './lynomia';
import storesyria from './storesyria';
import deliverysyria from './deliverysyria';
import rubik from './rubik';
import hydrogen from './hydrogen';
import nexora from './nexora';
import lavkoo from './lavkoo';
import daralarous from './daralarous';
import sycos from './sycos';
import iraq from './iraq';
export const skins: Record<string, Skin> = {lynomia, storesyria, deliverysyria, rubik, hydrogen, nexora, lavkoo, daralarous, sycos, iraq};
